// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HAIR that hangs loose on a hero (long hair, waves, locs, the Padawan's braid): a row of strands, each a short chain of
// points simulated in world space like the cloth (cloth.js) and blown by the same air (fx/wind.js). A strand's first point
// is pinned to the head; the rest swing, trail and lift as he moves, keep off his neck, shoulders and back, and are drawn
// back toward the way the hair was combed, so it always settles into the style as modelled.
//
// Each stretch of a strand is a BONE (a plain group on the head), so the hair stays part of the merged outfit
// (merge.js) and costs no draw of its own. hangStrands() reads the strands off a Blender hairpiece and gives the weights
// that skin it to them; makeStrands() takes them as points. cloth.js steps and settles them with the cloth, so every
// mode, menu and co-op partner that moves a cape moves the hair too.

import * as THREE from 'three';
import { windAt, windClock } from '../../fx/wind.js';

const H = 1 / 120, ITER = 3, GRAVITY = -9.8, DAMP = 0.985;
const RIPPLE = 0.35;   // the share of the air's speed that shakes the strands (moving air is never smooth)
/* how each kind hangs. pull: how fast it is drawn back to its combed shape (per second², the root end firmer) · drag: how
   hard the air takes it · bend: the most a stretch may turn from its combed line (radians) · bind: how much neighbouring
   strands hold together · n, levels: strands across the back, stretches down each */
export const HAIR = {
  long:  { n: 9,  levels: 4, pull: 26, drag: 1.5, bend: 1.05, bind: 0.35 },
  waves: { n: 9,  levels: 3, pull: 40, drag: 1.7, bend: 0.9,  bind: 0.35 },
  locs:  { n: 11, levels: 4, pull: 18, drag: 0.9, bend: 1.05, bind: 0.1 },
  braid: { pull: 14, drag: 0.8, bend: 0.95, bind: 0 },
  tucked: { pull: 60, drag: 0, bend: 0.2, bind: 0 },   // (the braid inside a raised hood)
};
const LOOSE_FROM = 0.055;   // how far over the head joint hair stops lying on the skull and hangs (just under the ears)

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _inv = new THREE.Matrix4(), _air = [0, 0, 0];
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

/* strands: [[Vector3, …], …] in `joint`'s frame, root first, all the same count. group(parent, p) makes a bone. shown: the
   object that is hidden with this hero's head. capsules: [[jointA, jointB, radius]], what the hair lies on */
export function makeStrands({ joint, strands, kind, group, shown, capsules, root }){
  const P = strands[0].length, S = strands.length, n = S * P;
  const rest = strands.flat(), dir = [], bones = [];
  for (let s = 0; s < S; s++) for (let i = 0; i < P - 1; i++){
    const a = rest[s * P + i];
    dir.push(rest[s * P + i + 1].clone().sub(a).normalize());
    bones.push(group(joint, a.toArray()));
  }
  root.updateWorldMatrix(true, true);
  // the style as modelled may lie closer than a capsule's radius: each point keeps off by what it does at rest,
  // the ends a centimetre more (they lay in the collar)
  const keep = new Float32Array(n * capsules.length), scale = _e.setFromMatrixScale(joint.matrixWorld).y;
  const segs = measure(capsules, scale);
  rest.forEach((r, i) => { _p.copy(r).applyMatrix4(joint.matrixWorld); for (let c = 0; c < capsules.length; c++) keep[i * capsules.length + c] = Math.min(capsules[c][2], away(segs, c * 6, _p) / scale + 0.014 * (i % P) / (P - 1)); });
  const len = new Float32Array(n), across = new Float32Array(n);
  for (let i = 0; i < n; i++){ if (i % P) len[i] = rest[i].distanceTo(rest[i - 1]); if (i >= P) across[i] = rest[i].distanceTo(rest[i - P]); }
  const buf = () => new Float32Array(n * 3);
  return { ...HAIR[kind], joint, rest, dir, bones, shown, capsules, root, keep, len, across, P, S, count: n, scale, h: H, live: false,
           pos: buf(), prev: buf(), pin: buf(), pin0: buf(), pin1: buf(), segs, segs0: segs.slice(), segs1: segs.slice() };
}

/* the strands of a Blender hairpiece: geo in the rig's rest frame. Below the ears it is sorted round the back of the head,
   and each strand runs down the middle of the hair that hangs there. Returns { H, weigh } for styles.js addSkinned,
   whose bones are [joint, ...H.bones] */
export function hangStrands(geo, kind, o){
  const { n, levels } = HAIR[kind], pos = geo.attributes.position, at = o.root.worldToLocal(o.joint.getWorldPosition(new THREE.Vector3()));
  const top = at.y + LOOSE_FROM, round = (x, z) => Math.atan2(x, -(z - at.z));   // 0 straight behind him
  let low = Infinity, wide = 0;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < top - 0.02){ low = Math.min(low, pos.getY(i)); wide = Math.max(wide, Math.abs(round(pos.getX(i), pos.getZ(i)))); }
  wide = Math.min(wide, 2);
  const step = (top - low) / levels, strands = [];
  for (let s = 0; s < n; s++){
    const a = (s / (n - 1) * 2 - 1) * wide, line = [];
    for (let l = 0; l <= levels; l++){
      const y = top - step * l;
      let r = 0, k = 0;
      for (let i = 0; i < pos.count; i++){
        const x = pos.getX(i), z = pos.getZ(i) - at.z, w = Math.max(0, 1 - Math.abs(pos.getY(i) - y) / step) * Math.max(0, 1 - Math.abs(round(x, z + at.z) - a) / (wide / n * 2.5));
        r += Math.hypot(x, z) * w; k += w;
      }
      r = k > 0 ? r / k : line.length ? Math.hypot(line[l - 1].x, line[l - 1].z) : 0.1;
      line.push(new THREE.Vector3(Math.sin(a) * r, y - at.y, -Math.cos(a) * r));
    }
    strands.push(line);
  }
  const A = makeStrands({ ...o, strands, kind });
  // a vertex goes with the two strands either side of it, and the two stretches it lies between (the head's, at the top)
  const weigh = (x, y, z) => {
    const d = (top - y) / step - 0.5;
    if (d <= -1) return [[0, 1]];
    const l = Math.floor(d), f = smooth(d - l), u = Math.max(0, Math.min(n - 1, (round(x, z) / wide + 1) / 2 * (n - 1))), s = Math.min(n - 2, Math.floor(u)), g = u - s;
    const out = [], bone = (s, l) => l < 0 ? 0 : 1 + s * levels + Math.min(levels - 1, l);
    for (const [st, a] of [[s, 1 - g], [s + 1, g]]) for (const [lv, b] of [[l, 1 - f], [l + 1, f]]){
      const w = a * b, i = bone(st, lv), had = out.find(e => e[0] === i);
      if (had) had[1] += w; else if (w > 1e-4) out.push([i, w]);
    }
    return out;
  };
  return { H: A, weigh };
}

// the capsules' ends in world space (ax ay az bx by bz each)
function measure(capsules, scale, out = new Float32Array(capsules.length * 6)){
  capsules.forEach(([a, b], c) => { const e = a.matrixWorld.elements, f = b.matrixWorld.elements; for (let j = 0; j < 3; j++){ out[c*6+j] = e[12+j]; out[c*6+3+j] = f[12+j]; } });
  return out;
}
let _cx = 0, _cy = 0, _cz = 0;   // the nearest point on the last capsule measured
function away(S, c, p){
  const ax = S[c], ay = S[c+1], az = S[c+2], ex = S[c+3] - ax, ey = S[c+4] - ay, ez = S[c+5] - az;
  const t = Math.max(0, Math.min(1, ((p.x - ax) * ex + (p.y - ay) * ey + (p.z - az) * ez) / Math.max(1e-6, ex*ex + ey*ey + ez*ez)));
  _cx = ax + ex * t; _cy = ay + ey * t; _cz = az + ez * t;
  return Math.hypot(p.x - _cx, p.y - _cy, p.z - _cz);
}
function pinAll(A, T){
  for (let i = 0; i < A.count; i++) _p.copy(A.rest[i]).applyMatrix4(A.joint.matrixWorld).toArray(T, i * 3);
}
function reset(A){
  A.scale = _e.setFromMatrixScale(A.joint.matrixWorld).y;
  pinAll(A, A.pin1); A.pin.set(A.pin1); A.pos.set(A.pin1); A.prev.set(A.pin1);
  measure(A.capsules, A.scale, A.segs1); A.segs.set(A.segs1); A.h = H;
}

function step(A, floor, h, air){
  const { pos: X, prev: Q, pin: T, P, count: n, scale: s, segs } = A, C = A.capsules.length, t = windClock();
  const carry = Math.min(2, h / A.h) * Math.pow(DAMP, h / H), push = Math.min(0.5, A.drag * h);
  A.h = h;
  for (let i = 0; i < n; i++){
    const j = i * 3, l = i % P;
    if (!l){ for (let k = 0; k < 3; k++){ Q[j+k] = X[j+k]; X[j+k] = T[j+k]; } continue; }
    let vx = (X[j] - Q[j]) * carry, vy = (X[j+1] - Q[j+1]) * carry, vz = (X[j+2] - Q[j+2]) * carry;
    if (air){
      windAt(X[j], X[j+1], X[j+2], _air);
      const rx = _air[0] - vx / h, ry = _air[1] - vy / h, rz = _air[2] - vz / h, sp = Math.sqrt(rx*rx + ry*ry + rz*rz) * RIPPLE;
      const k = (i - l) / P, a = Math.sin(t * 13 - l * 1.2 + k * 1.9), b = Math.sin(t * 9.1 - l * 0.9 + k * 2.7);
      vx += (rx + sp * a) * push * h; vy += (ry + sp * a * b) * push * h; vz += (rz + sp * b) * push * h;
    }
    const pull = Math.min(0.5, A.pull * (1.6 - l / (P - 1)) * h * h);
    Q[j] = X[j]; Q[j+1] = X[j+1]; Q[j+2] = X[j+2];
    X[j] += vx + (T[j] - X[j]) * pull; X[j+1] += vy + (T[j+1] - X[j+1]) * pull + GRAVITY * h * h; X[j+2] += vz + (T[j+2] - X[j+2]) * pull;
  }
  const cos = Math.cos(A.bend), sin = Math.sin(A.bend);
  for (let it = 0; it < ITER; it++){
    if (A.bind) for (let i = P; i < n; i++){
      if (!(i % P)) continue;
      const a = (i - P) * 3, b = i * 3, dx = X[b] - X[a], dy = X[b+1] - X[a+1], dz = X[b+2] - X[a+2], d = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1e-6;
      const k = (d - A.across[i] * s) / d * 0.5 * A.bind;
      X[a] += dx * k; X[a+1] += dy * k; X[a+2] += dz * k; X[b] -= dx * k; X[b+1] -= dy * k; X[b+2] -= dz * k;
    }
    for (let i = 0; i < n; i++){
      if (!(i % P)) continue;
      const j = i * 3;
      _p.set(X[j], X[j+1], X[j+2]);
      for (let c = 0; c < C; c++){
        const r = A.keep[i * C + c] * s, d = away(segs, c * 6, _p);
        if (d < r && d > 1e-6){ const k = r / d; _p.set(_cx + (_p.x - _cx) * k, _cy + (_p.y - _cy) * k, _cz + (_p.z - _cz) * k); }
      }
      if (_p.y < floor) _p.y = floor;
      // from the point above it: its own length, and never turned further from its combed line than `bend`
      _d.set(_p.x - X[j-3], _p.y - X[j-2], _p.z - X[j-1]).normalize();
      _e.set(T[j] - T[j-3], T[j+1] - T[j-2], T[j+2] - T[j-1]).normalize();
      const dot = _d.dot(_e);
      if (dot < cos){ _d.addScaledVector(_e, -dot); if (_d.lengthSq() < 1e-8) _d.set(_e.y, _e.z, _e.x).addScaledVector(_e, -_d.dot(_e)); _d.normalize().multiplyScalar(sin).addScaledVector(_e, cos); }
      const L = A.len[i] * s;
      X[j] = X[j-3] + _d.x * L; X[j+1] = X[j-2] + _d.y * L; X[j+2] = X[j-1] + _d.z * L;
    }
  }
}

// each bone to its stretch of the strand, in the head's frame
function pose(A){
  _inv.copy(A.joint.matrixWorld).invert();
  const X = A.pos, P = A.P;
  for (let s = 0, b = 0; s < A.S; s++) for (let i = 0; i < P - 1; i++, b++){
    const j = (s * P + i) * 3, g = A.bones[b];
    g.position.set(X[j], X[j+1], X[j+2]).applyMatrix4(_inv);
    g.quaternion.copy(_q.setFromUnitVectors(A.dir[b], _d.set(X[j+3], X[j+4], X[j+5]).applyMatrix4(_inv).sub(g.position).normalize()));
  }
}

/* advance a hero's hair by dt (cloth.js stepCloth, which has the pose's matrices up to date). near: false for a figure too
   far off or off screen to be worth it */
export function stepHair(target, dt, floor, near = true){
  for (const A of target.hair){
    if (!near || !A.shown.visible){ A.live = false; continue; }
    const jump = _p.copy(A.rest[0]).applyMatrix4(A.joint.matrixWorld).distanceTo(_d.fromArray(A.pos));
    if (!A.live || jump > 1.5){ reset(A); pose(A); A.live = true; continue; }
    if (dt <= 0) continue;
    [A.pin0, A.pin1] = [A.pin1, A.pin0]; [A.segs0, A.segs1] = [A.segs1, A.segs0];
    pinAll(A, A.pin1); measure(A.capsules, A.scale, A.segs1);
    const n = Math.max(1, Math.min(4, Math.round(dt / H))), h = Math.min(dt, 4 * H) / n;
    for (let j = 1; j <= n; j++){   // (the head carried from last frame's pose to this one's, as the cloth's pins are)
      const f = j / n, g = 1 - f;
      for (let i = 0; i < A.pin.length; i++) A.pin[i] = A.pin0[i] * g + A.pin1[i] * f;
      for (let i = 0; i < A.segs.length; i++) A.segs[i] = A.segs0[i] * g + A.segs1[i] * f;
      step(A, floor, h, true);
    }
    pose(A);
  }
}
// let it hang over a still pose
export function settleHair(target, seconds){
  for (const A of target.hair){
    if (!A.shown.visible) continue;
    reset(A);
    for (let t = 0; t < seconds; t += H) step(A, -Infinity, H, false);
    pose(A); A.live = true;
  }
}
