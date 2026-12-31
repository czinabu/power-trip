// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HAIR that hangs loose on a hero (long hair, waves, locs, the Padawan's braid): a row of strands, each a short chain of
// points simulated in world space like the cloth (cloth.js) and blown by the same air (fx/wind.js). A strand's first point
// is pinned to the head; the rest swing, trail and lift as he moves, keep off his neck, shoulders and back, and are drawn
// back toward the way the hair was combed, so it always settles into the style as modelled.
// RELAXED: it goes with the head, so standing, breathing or a steady run leave it at rest; a start, a stop, a turn, a jump
// or a blast swings it, and the swing dies at once.
//
// Each stretch of a strand is a BONE (a plain group on the head), so the hair stays part of the merged outfit
// (merge.js) and costs no draw of its own. hangStrands() reads the strands off a Blender hairpiece and gives the weights
// that skin it to them; makeStrands() takes them as points. cloth.js steps and settles them with the cloth, so every
// mode, menu and co-op partner that moves a cape moves the hair too.

import * as THREE from 'three';
import { windAt, windClock } from '../../fx/wind.js';
import { poseShell, offShell } from './shell.js';
import { through } from '../../engine/slowly.js';

const H = 1 / 120, ITER = 3, GRAVITY = 4;   // (light: it leans with a tipped head, it doesn't drop off it)
const SETTLE = 1.7;    // how soon a swing dies: 2 would stop it with no swing back at all
const HELD = 0.45;     // the share of the head's own movement the hair just goes along with (so each stride's bob isn't a whip)
const CALM = 2.5;      // the air's speed (m/s) that hair doesn't feel: a light breeze, a stroll
const EASE = 1.5;      // how fast the shape lifted onto the clothes eases back down (per second)
const RIPPLE = 0.1;    // the share of the air's speed past that which shakes the strands
/* how each kind hangs. pull: how fast it is drawn back to its combed shape (per second², the root end firmer) · drag: how
   hard the air takes it · bend: the most a stretch may turn from its combed line (radians) · bind: how much neighbouring
   strands hold together · n, levels: strands across the back, stretches down each */
export const HAIR = {
  long:  { n: 11, levels: 6, pull: 70, drag: 1.5, bend: 1.05, bind: 0.35 },
  waves: { n: 11, levels: 5, pull: 90, drag: 1.7, bend: 0.9,  bind: 0.35 },
  locs:  { n: 13, levels: 6, pull: 60, drag: 0.9, bend: 1.05, bind: 0.1 },
  braid: { pull: 60, drag: 0.8, bend: 0.95, bind: 0 },
  // an NPC's tail (enemies/detail.js) and the braids of the saber cast
  tail:  { pull: 70, drag: 1.0, bend: 0.8, bind: 0 },
};
const LOOSE_FROM = 0.055;   // how far over the head joint hair stops lying on the skull and hangs (just under the ears)

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _inv = new THREE.Matrix4(), _air = [0, 0, 0];
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

/* strands: [[Vector3, …], …] in `joint`'s frame, root first, all the same count. group(parent, p) makes a bone. shown: the
   object that is hidden with this hero's head. capsules: [[jointA, jointB, radius]], what the hair lies on */
export function makeStrands({ joint, strands, kind, group, shown, capsules, root }){
  const P = strands[0].length, S = strands.length, n = S * P;
  const rest = strands.flat(), dir = [], bones = [], turn = [];
  for (let s = 0; s < S; s++) for (let i = 0; i < P - 1; i++){
    const a = rest[s * P + i];
    dir.push(rest[s * P + i + 1].clone().sub(a).normalize());
    const b = group(joint, a.toArray());
    bones.push(b); turn.push(b.quaternion.clone());   // (an NPC's band may rest turned)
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
  return { ...HAIR[kind], joint, rest, dir, bones, turn, shown, capsules, root, keep, len, across, P, S, count: n, scale, h: H, live: false,
           pos: buf(), prev: buf(), pin: buf(), was: buf(), lift: buf(), pin0: buf(), pin1: buf(), moved: buf(), gap: new Float32Array(n).fill(kind === 'braid' ? 0.02 : 0.014), shell: null, seen: Array.from({ length: n * 2 }, () => ({})), segs, segs0: segs.slice(), segs1: segs.slice() };
}

/* the strands of a Blender hairpiece: geo in the rig's rest frame. Below the ears it is sorted round the back of the head,
   and each strand runs down the middle of the hair that hangs there. at: the head joint in that frame. Returns the strands'
   points from the head joint, `gaps` (how far off the outfit each has to stay) and weigh(x, y, z), a vertex's weights:
   0 the head, then every strand's stretches in turn */
export function readStrands(geo, kind, at, { n, levels, from = LOOSE_FROM } = HAIR[kind]){
  const pos = geo.attributes.position, N = pos.count;
  const top = at.y + from, round = (x, z) => Math.atan2(x, -(z - at.z));   // 0 straight behind him
  let low = Infinity, wide = 0;
  // (each corner's height, how far round and how far out it is, once: every strand asks all of them)
  const Y = new Float64Array(N), A = new Float64Array(N), D = new Float64Array(N);
  for (let i = 0; i < N; i++){ const x = pos.getX(i), z = pos.getZ(i); Y[i] = pos.getY(i); A[i] = round(x, z); D[i] = Math.hypot(x, z - at.z); }
  for (let i = 0; i < N; i++) if (Y[i] < top - 0.02){ low = Math.min(low, Y[i]); wide = Math.max(wide, Math.abs(A[i])); }
  wide = Math.min(wide, 2);
  const step = (top - low) / levels, strands = [];
  for (let s = 0; s < n; s++){
    const a = (s / (n - 1) * 2 - 1) * wide, line = [];
    for (let l = 0; l <= levels; l++){
      const y = top - step * l;
      let r = 0, k = 0;
      for (let i = 0; i < N; i++){
        const h = 1 - Math.abs(Y[i] - y) / step; if (!(h > 0)) continue;
        const w = h * Math.max(0, 1 - Math.abs(A[i] - a) / (wide / n * 2.5));
        r += D[i] * w; k += w;
      }
      r = k > 0 ? r / k : line.length ? Math.hypot(line[l - 1].x, line[l - 1].z) : 0.1;
      line.push(new THREE.Vector3(Math.sin(a) * r, y - at.y, -Math.cos(a) * r));
    }
    strands.push(line);
  }
  // how thick the hair is on a strand's inner side: how far off the outfit its middle has to stay
  const gaps = strands.flatMap((line, s) => line.map(p => {
    let thick = 0.008;
    for (let i = 0; i < N; i++) if (Math.abs(Y[i] - at.y - p.y) < step * 0.5 && Math.abs(A[i] - (s / (n - 1) * 2 - 1) * wide) < wide / (n - 1)) thick = Math.max(thick, Math.hypot(p.x, p.z) - D[i]);
    return Math.min(0.03, thick + 0.004);
  }));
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
  return { strands, gaps, weigh };
}
// a hero's hairpiece on strands: { H, weigh } for styles.js addSkinned, whose bones are [joint, ...H.bones]
export function hangStrands(geo, kind, o){
  const { strands, gaps, weigh } = readStrands(geo, kind, o.root.worldToLocal(o.joint.getWorldPosition(new THREE.Vector3()))), H = makeStrands({ ...o, strands, kind });
  H.gap.set(gaps);
  return { H, weigh };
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
  for (let i = 0, L = A.lift; i < A.count; i++) _p.set(A.rest[i].x + L[i*3], A.rest[i].y + L[i*3+1], A.rest[i].z + L[i*3+2]).applyMatrix4(A.joint.matrixWorld).toArray(T, i * 3);
}
function reset(A){
  A.scale = _e.setFromMatrixScale(A.joint.matrixWorld).y;
  A.lift.fill(0); pinAll(A, A.pin1); A.pin.set(A.pin1); A.was.set(A.pin1); A.pos.set(A.pin1); A.prev.set(A.pin1);
  measure(A.capsules, A.scale, A.segs1); A.segs.set(A.segs1); A.h = H;
}

function step(A, floor, h, air){
  const { pos: X, prev: Q, pin: T, was: V, P, count: n, scale: s, segs } = A, C = A.capsules.length, t = windClock();
  const keep = Math.exp(-SETTLE * Math.sqrt(A.pull) * h), push = Math.min(0.5, A.drag * h), e = A.joint.matrixWorld.elements, was = Math.min(2, h / A.h);
  A.h = h;
  // the style as combed already hangs: his weight of hair only shows as the head tips (the world's down, less the head's own)
  const G = GRAVITY * h * h, gx = e[4] / s * G, gy = (e[5] / s - 1) * G, gz = e[6] / s * G;
  for (let i = 0; i < n; i++){
    const j = i * 3, l = i % P;
    if (!l){ for (let k = 0; k < 3; k++){ Q[j+k] = X[j+k]; X[j+k] = T[j+k]; } continue; }
    // what the head itself moved, and the hair's own swing over it, dying
    const mx = T[j] - V[j], my = T[j+1] - V[j+1], mz = T[j+2] - V[j+2], hx = mx * (1 - HELD), hy = my * (1 - HELD), hz = mz * (1 - HELD);
    let vx = hx + ((X[j] - Q[j]) * was - hx) * keep, vy = hy + ((X[j+1] - Q[j+1]) * was - hy) * keep, vz = hz + ((X[j+2] - Q[j+2]) * was - hz) * keep;
    if (air){
      windAt(X[j], X[j+1], X[j+2], _air);
      let rx = _air[0] - (vx + mx * HELD) / h, ry = _air[1] - (vy + my * HELD) / h, rz = _air[2] - (vz + mz * HELD) / h;
      const sp = Math.sqrt(rx*rx + ry*ry + rz*rz), f = sp > CALM ? (sp - CALM) / sp : 0;
      if (f){
        rx *= f; ry *= f; rz *= f;
        const w = sp * f * RIPPLE, k = (i - l) / P, a = Math.sin(t * 9 - l * 1.2 + k * 1.9), b = Math.sin(t * 6.1 - l * 0.9 + k * 2.7);
        vx += (rx + w * a) * push * h; vy += (ry + w * a * b) * push * h; vz += (rz + w * b) * push * h;
      }
    }
    const pull = Math.min(0.5, A.pull * (1.6 - l / (P - 1)) * h * h);
    Q[j] = X[j] += mx * HELD; Q[j+1] = X[j+1] += my * HELD; Q[j+2] = X[j+2] += mz * HELD;
    X[j] += vx + (T[j] - X[j]) * pull + gx; X[j+1] += vy + (T[j+1] - X[j+1]) * pull + gy; X[j+2] += vz + (T[j+2] - X[j+2]) * pull + gz;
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

/* ALWAYS OUTSIDE WHAT HE WEARS (shell.js): once the steps are done, every point under the outfit, or nearer it than the hair
   round it is thick, comes out through the way the cloth faces, root to tip, each stretch keeping its length. Where it
   rests it goes with the head, so lying on cloth never sets it swinging. And the shape it is drawn back to is LIFTED onto
   the cloth with it (easing down again as the cloth moves off), so the two never pull against each other */
const _out = [0, 0, 0];
function layOut(A, dt){
  if (!A.shell) return;
  const { pos: X, prev: Q, P, count: n, scale: s, shell } = A;
  poseShell(shell);
  const e = _inv.copy(A.joint.matrixWorld).invert().elements, fall = Math.exp(-EASE * dt);
  for (let i = 0; i < n; i++){
    if (!(i % P)) continue;
    const j = i * 3, x0 = X[j], y0 = X[j+1], z0 = X[j+2], L = A.len[i] * s, gap = A.gap[i] * s;
    // (carried along with the point above it, if that was moved)
    let x = x0 + A.moved[j-3], y = y0 + A.moved[j-2], z = z0 + A.moved[j-1];
    for (let k = 0; k < 5; k++){
      let off = offShell(shell, s, x, y, z, _out, A.seen[i]), d = gap - off;
      if (off >= gap && L > 0.07 * s){   // (a long stretch: its middle too, which the end lifts by half of what it moves)
        off = offShell(shell, s, (x + X[j-3]) / 2, (y + X[j-2]) / 2, (z + X[j-1]) / 2, _out, A.seen[n + i]); d = Math.min(L, (gap - off) * 2);
      }
      if (off < gap){ d += 0.001 * s; x += _out[0] * d; y += _out[1] * d; z += _out[2] * d; }
      let dx = x - X[j-3], dy = y - X[j-2], dz = z - X[j-1]; const l = L / (Math.sqrt(dx*dx + dy*dy + dz*dz) || 1e-6);
      x = X[j-3] + dx * l; y = X[j-2] + dy * l; z = X[j-1] + dz * l;
      if (off > gap - 0.0015 * s) break;
    }
    const px = x - x0, py = y - y0, pz = z - z0, F = A.lift;
    F[j] = F[j] * fall + (e[0]*px + e[4]*py + e[8]*pz) * 0.3; F[j+1] = F[j+1] * fall + (e[1]*px + e[5]*py + e[9]*pz) * 0.3; F[j+2] = F[j+2] * fall + (e[2]*px + e[6]*py + e[10]*pz) * 0.3;
    X[j] = x; X[j+1] = y; X[j+2] = z;
    A.moved[j] = x - x0; A.moved[j+1] = y - y0; A.moved[j+2] = z - z0;
    if (x !== x0 || y !== y0 || z !== z0) for (let k = 0; k < 3; k++) Q[j+k] = X[j+k] - (A.pin[j+k] - A.was[j+k]) * (1 - HELD);
  }
}

// each bone to its stretch of the strand, in the head's frame
function pose(A){
  _inv.copy(A.joint.matrixWorld).invert();
  const X = A.pos, P = A.P;
  for (let s = 0, b = 0; s < A.S; s++) for (let i = 0; i < P - 1; i++, b++){
    const j = (s * P + i) * 3, g = A.bones[b];
    g.position.set(X[j], X[j+1], X[j+2]).applyMatrix4(_inv);
    g.quaternion.multiplyQuaternions(_q.setFromUnitVectors(A.dir[b], _d.set(X[j+3], X[j+4], X[j+5]).applyMatrix4(_inv).sub(g.position).normalize()), A.turn[b]);
  }
}

/* advance a hero's hair by dt (cloth.js stepCloth, which has the pose's matrices up to date). near: false for a figure too
   far off or off screen to be worth it */
export function stepHair(target, dt, floor, near = true){
  for (const A of target.hair){
    if (!near || !A.shown.visible){ A.live = false; continue; }
    const jump = _p.copy(A.rest[0]).applyMatrix4(A.joint.matrixWorld).distanceTo(_d.fromArray(A.pos));
    if (!A.live || jump > 1.5){ lay(A, 0.4); pose(A); A.live = true; continue; }
    if (dt <= 0) continue;
    [A.pin0, A.pin1] = [A.pin1, A.pin0]; [A.segs0, A.segs1] = [A.segs1, A.segs0];
    pinAll(A, A.pin1); measure(A.capsules, A.scale, A.segs1);
    const n = Math.max(1, Math.min(4, Math.round(dt / H))), h = Math.min(dt, 4 * H) / n;
    for (let j = 1; j <= n; j++){   // (the head carried from last frame's pose to this one's, as the cloth's pins are)
      const f = j / n, g = 1 - f;
      A.was.set(A.pin);
      for (let i = 0; i < A.pin.length; i++) A.pin[i] = A.pin0[i] * g + A.pin1[i] * f;
      for (let i = 0; i < A.segs.length; i++) A.segs[i] = A.segs0[i] * g + A.segs1[i] * f;
      step(A, floor, h, true);
    }
    layOut(A, dt); pose(A);
  }
}
// at rest from nothing, over a still pose
function* laySlowly(A, seconds){
  reset(A); layOut(A, 0);
  for (let t = 0; t < seconds; t += 4 * H){
    pinAll(A, A.pin1); A.pin.set(A.pin1); A.was.set(A.pin1);
    for (let j = 0; j < 4; j++) step(A, -Infinity, H, false);
    layOut(A, 4 * H);
    yield;
  }
}
const lay = (A, seconds) => through(laySlowly(A, seconds));
// let it hang over a still pose, a few steps at a time (cloth.js settleSlowly)
export function* settleHair(target, seconds){
  for (const A of target.hair){
    if (!A.shown.visible) continue;
    yield* laySlowly(A, seconds); pose(A); A.live = true;
  }
}
