// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Verlet cloth for the heroes' loose fabric (the Jedi's robe panels, the hem of the Mando's cape).
//
// Each piece is a small grid of particles simulated in world space: the top row is pinned to a rig joint, the rest
// falls under gravity, keeps its weave with distance constraints, and is pushed out of the legs and hips (capsules
// on the rig). So the robe swings because the body moved, the legs kick it on a stride, it piles up and slides off
// the thighs in a crouch, and it settles by itself when the hero stops. animation.js steps it every frame after
// the pose is set (stepCloth); the model lab drapes it once over a still pose (settleCloth).
//
// It renders as a thin closed slab (front, back and edge), so the Ink outline hull works on it like any mesh.

import * as THREE from 'three';
import { windAt, windClock } from '../../fx/wind.js';
import { stepHair, settleHair } from './hair.js';

const H = 1 / 120;           // the simulation step aimed for: a frame is cut into whole steps of about this
const ITER = 6;              // constraint passes per step
const GRAVITY = -9.8;
const DAMP = 0.99;           // velocity kept per H (the weave's own losses)
/* THE AIR pushes on each patch of cloth by how squarely it meets it (fx/wind.js: a breeze, a blast, the hero's own speed
   through still air). So a cape fills and lifts at a sprint and slips edge-on through a turn. Moving air is never smooth:
   RIPPLE is the share of its speed that runs down the cloth as a travelling wave, which is what makes a hem flutter. */
const AIR = 2.6, RIPPLE = 0.3;
const _air = [0, 0, 0];
const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3();

/* opts: anchor (rig joint the top row is pinned to), W×Hn grid, rest(u, v) → [x, y, z] in the anchor's frame
   (u -1..1 across, v 0..1 down), thick (slab thickness), capsules [[jointA, jointB, radius, radius at jointB if it tapers]] in model units,
   pack: { joint, x, y, front, back } a box worn over the cloth (the jetpack), in its joint's frame: half as wide as it is,
   its underside, its near face and its far one. The cloth hangs between it and the body, and swings free below it
   sparse: pushed out of the body on every second pass only (a big cape over many capsules, for a third less)
   steady: { speed, accel, turn, spin } the most of its wearer's motion it feels (see carryAlong)
   root (vis: the mesh lives under it so it hides with the hero), passes (constraint passes a step: a wide, short cloth on a
   tight leash holds together with fewer), over: the cloth this one lies on (made first), which it never sinks into; axis:
   the joint whose upright line "out" is measured from there (the anchor, for what hangs from the belt)
   wrap: how many of the first capsules are the legs a skirt goes round. Its cloth is always put back on the OUTSIDE of them
     (see wrapOut): pushed out the short way, a fast step or a spin left some of it behind the leg and the skirt tore open
   part: the same count for a skirt that is open in front, which the legs part instead (see partLegs)
   seam: the top row runs on from a sewn piece that lies over it, so its ink line doesn't lean up out of the join
   belt: its top row stays on the joint's parent, as it stands at rest, and takes the joint's own turn and spread (a wide stance's
     flare, the tilt of a run) only on the way down (see hang): sewn to something above it, it would pull out of the seam
   firm: how much a narrow piece of heavy wool holds its width (0 to 1): without it a scarf's end rolls up into a rope in the wind
   mirrored: the model is turned inside out once it is dressed (rig.js MIRROR). C.outer comes back as the layer that faces
   out: 0 the front one, 1 the back one (which it is depends on the way `rest` runs round the body) */
export function makeCloth({ anchor, W, Hn, rest, thick, capsules, root, material, outlineMaterial, slack = 0.5, loose = 0, pull = 0.004, pack = null, paint = null, passes = ITER, sparse = false, over = null, axis = anchor, mirrored = false, steady = null, wrap = 0, part = 0, seam = false, belt = false, firm = 0 }){
  const n = W * Hn;
  const local = [];
  for (let r = 0; r < Hn; r++) for (let c = 0; c < W; c++)
    local.push(new THREE.Vector3(...rest(c / (W - 1) * 2 - 1, r / (Hn - 1))));
  const pos = new Float32Array(n * 3), prev = new Float32Array(n * 3);

  // constraints from the rest shape (model units; scaled to world on reset): weave, shear, and a tether to the
  // pinned top of each column so the cloth can't stretch out of shape however hard it's whipped
  const links = [];
  const link = (a, b, k) => links.push([a, b, local[a].distanceTo(local[b]), k]);
  for (let r = 0; r < Hn; r++) for (let c = 0; c < W; c++){
    const i = r * W + c;
    if (c < W - 1) link(i, i + 1, 1);
    if (r < Hn - 1) link(i, i + W, 1);
    if (c < W - 1 && r < Hn - 1){ link(i, i + W + 1, 0.5); link(i + 1, i + W, 0.5); }
    if (r < Hn - 2) link(i, i + 2 * W, 0.3);   // bend: a little body, so it folds rather than crumples
    if (firm){ for (const d of [2, 4, W - 1]) if (c + d < W) link(i, i + d, firm); if (r < Hn - 4) link(i, i + 4 * W, firm * 0.4); }
  }
  // flat copies for the solver (step runs a few thousand times a second: no arrays unpacked, nothing allocated)
  const lk = new Int32Array(links.length * 2), ll = new Float32Array(links.length), lw = new Float32Array(links.length);
  links.forEach(([a, b, len, k], j) => { lk[j*2] = a; lk[j*2+1] = b; ll[j] = len; lw[j] = k; });
  const tether = local.map((p, i) => p.distanceTo(local[i % W]));
  // how far each particle may stray from where the animated body would carry it: a little at the belt, more at the
  // hem. A heavy robe swings and flares but never flies out flat like a flag.
  // (`loose`: how much further the hem may go than the shoulders, for a piece that must stay close at the top)
  const longest = Math.max(...tether, 1e-6);
  const reach = tether.map(t => t * slack * (1 + loose * Math.max(0, t / longest - 0.4) / 0.6) + 0.01);

  // slab geometry: front layer, back layer, then the edge walls between them
  const geo = new THREE.BufferGeometry();
  const vpos = new Float32Array(n * 2 * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(vpos, 3).setUsage(THREE.DynamicDrawUsage));
  const idx = [];
  for (let r = 0; r < Hn - 1; r++) for (let c = 0; c < W - 1; c++){
    const a = r * W + c, b = a + 1, d = a + W, e = d + 1;
    idx.push(a, b, d, b, e, d);                       // front faces +normal
    idx.push(n + a, n + d, n + b, n + b, n + d, n + e);   // back faces −normal
  }
  const outer = outside(local, W, Hn) * (mirrored ? -1 : 1) < 0 ? 1 : 0;
  if (paint){   // light and shadow painted on for its folds, as Blender's pieces carry (body.js): paint(u, v), the inside darker
    const col = new Float32Array(n * 2 * 3);
    for (let r = 0; r < Hn; r++) for (let c = 0; c < W; c++){ const s = paint(c / (W - 1) * 2 - 1, r / (Hn - 1)); for (const side of [0, 1]){ const i = (r * W + c + side * n) * 3; col.fill(side === outer ? s : s * 0.6, i, i + 3); } }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const ring = [];   // the boundary, walked once round the grid
  for (let c = 0; c < W; c++) ring.push(c);
  for (let r = 1; r < Hn; r++) ring.push(r * W + W - 1);
  for (let c = W - 2; c >= 0; c--) ring.push((Hn - 1) * W + c);
  for (let r = Hn - 2; r > 0; r--) ring.push(r * W);
  for (let k = 0; k < ring.length; k++){
    const u = ring[k], v = ring[(k + 1) % ring.length];
    idx.push(u, n + u, v, v, n + u, n + v);
  }
  geo.setIndex(idx);

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true; mesh.frustumCulled = false;
  root.add(mesh);
  if (outlineMaterial){ const hull = new THREE.Mesh(geo, outlineMaterial); hull.frustumCulled = false; mesh.add(hull); }

  const C = { mesh, anchor, axis, root, W, Hn, n, outer, local, pos, prev, links, lk, ll, lw, tether, reach, pull, passes, thick, capsules, pack, sparse, over, h: H, live: false, wound: null, scale: 1,
              pin: new Float32Array(n * 3), pin0: new Float32Array(n * 3), pin1: new Float32Array(n * 3),
              segs: new Float32Array(capsules.length * 8), segs0: new Float32Array(capsules.length * 8), segs1: new Float32Array(capsules.length * 8) };
  C.near = new Uint16Array(capsules.length); C.nears = 0; C.road = 0; C.steady = steady; C.wrap = wrap; C.part = part; C.seam = seam; C.belt = belt ? new THREE.Matrix4().setPosition(anchor.position) : null;
  resetCloth(C);
  return C;
}

// does the cloth's front (across × down) face away from the body it hangs round, all its squares taken together? above 0: yes
function outside(local, W, Hn){
  let sum = 0;
  for (let r = 0; r < Hn - 1; r++) for (let c = 0; c < W - 1; c++){
    const p = local[r * W + c], a = _a.subVectors(local[r * W + c + 1], p), b = _b.subVectors(local[(r + 1) * W + c], p);
    a.cross(b); sum += a.x * p.x + a.z * p.z;
  }
  return sum;
}

/* the frame row r hangs in: the anchor's, or for a cloth on a belt, from the still belt at the top to the anchor's own halfway down */
const _hang = new THREE.Matrix4(), BELT_EASE = 0.5;
function hang(C, r){
  const M = C.anchor.matrixWorld;
  if (!C.belt) return M;
  const t = Math.min(1, r / (C.Hn - 1) / BELT_EASE), k = t * t * (3 - 2 * t);
  if (k === 1) return M;
  const e = _hang.multiplyMatrices(C.anchor.parent.matrixWorld, C.belt).elements, m = M.elements;
  for (let j = 0; j < 16; j++) e[j] += (m[j] - e[j]) * k;
  return _hang;
}
function pinned(C, i, out){ return out.copy(C.local[i]).applyMatrix4(hang(C, Math.floor(i / C.W))); }
// where the animated body carries every particle this frame
function pinAll(C, T = C.pin){
  for (let r = 0, i = 0; r < C.Hn; r++){
    const M = hang(C, r);
    for (let c = 0; c < C.W; c++, i++){ _p.copy(C.local[i]).applyMatrix4(M); T[i*3] = _p.x; T[i*3+1] = _p.y; T[i*3+2] = _p.z; }
  }
}

// put every particle back on its rest shape, at rest (spawn, hero switch, a teleport)
export function resetCloth(C){
  C.root.updateWorldMatrix(true, true);
  C.scale = new THREE.Vector3().setFromMatrixScale(C.anchor.matrixWorld).y;
  for (let i = 0; i < C.n; i++){
    pinned(C, i, _p);
    C.pos[i*3] = C.prev[i*3] = _p.x; C.pos[i*3+1] = C.prev[i*3+1] = _p.y; C.pos[i*3+2] = C.prev[i*3+2] = _p.z;
  }
  C.h = H;
  C.feel = C.lain = null;   // (its wearer's motion is read afresh)
  pinAll(C, C.pin1); capsules(C, C.segs1);
  writeMesh(C);
}

/* a skirt round the legs: seen from the middle of him, nothing of it may lie nearer than the far side of a leg. Each particle
   goes straight out, the way it hangs, until it is past every leg in its way: over the heel too, when a run kicks it up behind.
   (each limb as a row of balls, on past the ankle for the boot). It takes no speed from being moved */
const BALLS = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.22];
// how far out along (dx, dz) a point has to go to be past every leg in its way
function pastLegs(C, segs, x, y, z, dx, dz){
  let out = 0;
  for (let s = 0; s < C.wrap * 8; s += 8){
    const r0 = segs[s+6], dr = segs[s+7] - r0, r = Math.max(r0, r0 + dr), ax = segs[s] - x, ay = segs[s+1] - y, az = segs[s+2] - z, ex = segs[s+3] - segs[s], ey = segs[s+4] - segs[s+1], ez = segs[s+5] - segs[s+2];
    if (Math.min(ay, ay + ey * 1.22) > r || Math.max(ay, ay + ey * 1.22) < -r) continue;
    for (let b = 0; b < (s % 16 ? 7 : 6); b++){
      const t = BALLS[b], qx = ax + ex * t, qy = ay + ey * t, qz = az + ez * t, along = qx * dx + qz * dz, rt = r0 + dr * Math.min(1, t), k = rt * rt - (qx*qx + qy*qy + qz*qz - along*along);
      if (k > 0) out = Math.max(out, along + Math.sqrt(k));
    }
  }
  return out;
}
function wrapOut(C, segs){
  const P = C.pos, Q = C.prev, T = C.pin, W = C.W, m = C.anchor.matrixWorld.elements, most = 0.6 * C.scale;
  for (let i = W; i < C.n; i++){
    let dx = T[i*3] - m[12], dz = T[i*3+2] - m[14]; const l = Math.sqrt(dx*dx + dz*dz); if (l < 1e-4) continue;
    dx /= l; dz /= l;
    const out = Math.min(most, pastLegs(C, segs, P[i*3], P[i*3+1], P[i*3+2], dx, dz));
    if (out > 0){ P[i*3] += dx * out; P[i*3+2] += dz * out; Q[i*3] += dx * out; Q[i*3+2] += dz * out; }
  }
}
/* a skirt open in front (`part`: how many of the first capsules are the legs that part it): where the middle of a square has sunk into
   a leg, its threads clear to either side, the square is eased out the short way, a little a pass, so it slides off round it */
const EASE_OUT = 0.03;
function partLegs(C, segs){
  const P = C.pos, W = C.W, most = EASE_OUT * C.scale;
  for (let r = 1; r < C.Hn; r++) for (let c = 0; c < W - 1; c++){
    const a = (r * W + c) * 3, b = a + 3, u = a - W * 3, v = u + 3;
    const x = (P[a] + P[b] + P[u] + P[v]) / 4, y = (P[a+1] + P[b+1] + P[u+1] + P[v+1]) / 4, z = (P[a+2] + P[b+2] + P[u+2] + P[v+2]) / 4;
    for (let s = 0; s < C.part * 8; s += 8){
      const ax = segs[s], ay = segs[s+1], az = segs[s+2], ex = segs[s+3] - ax, ey = segs[s+4] - ay, ez = segs[s+5] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / Math.max(1e-6, ex*ex + ey*ey + ez*ez)));
      const dx = x - ax - ex * t, dy = y - ay - ey * t, dz = z - az - ez * t, d = Math.sqrt(dx*dx + dy*dy + dz*dz), rad = segs[s+6] + (segs[s+7] - segs[s+6]) * t;
      if (d >= rad || d < 1e-6) continue;
      const k = Math.min(most, rad - d) / d;
      for (const i of r > 1 ? [a, b, u, v] : [a, b]){ P[i] += dx * k; P[i+1] += dy * k; P[i+2] += dz * k; }
    }
  }
}

// which solids reach the cloth's own box this step, so an arm held clear of a skirt costs it nothing
const SPARE = 0.06;
function reaching(C, segs){
  const P = C.pos, near = C.near; let count = 0;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = C.W * 3; i < C.n * 3; i += 3){
    const x = P[i], y = P[i+1], z = P[i+2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  for (let s = 0; s < segs.length; s += 8){
    const r = Math.max(segs[s+6], segs[s+7]) + SPARE * C.scale;
    if (Math.min(segs[s], segs[s+3]) - r < x1 && Math.max(segs[s], segs[s+3]) + r > x0 && Math.min(segs[s+1], segs[s+4]) - r < y1 && Math.max(segs[s+1], segs[s+4]) + r > y0
      && Math.min(segs[s+2], segs[s+5]) - r < z1 && Math.max(segs[s+2], segs[s+5]) + r > z0) near[count++] = s;
  }
  C.nears = count;
}
// push each particle out of the capsules (segs: ax, ay, az, bx, by, bz, r at a, r at b per capsule)
function collide(C, segs){
  const P = C.pos, near = C.near, count = C.nears;
  for (let i = C.W; i < C.n; i++){
    let px = P[i*3], py = P[i*3+1], pz = P[i*3+2];
    for (let j = 0; j < count; j++){
      const s = near[j];
      // closest point on the capsule's bone
      const ax = segs[s], ay = segs[s+1], az = segs[s+2], ex = segs[s+3] - ax, ey = segs[s+4] - ay, ez = segs[s+5] - az;
      const t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey + (pz - az) * ez) / Math.max(1e-6, ex*ex + ey*ey + ez*ez)));
      const r = segs[s+6] + (segs[s+7] - segs[s+6]) * t, cx = ax + ex * t, cy = ay + ey * t, cz = az + ez * t;
      const dx = px - cx, dy = py - cy, dz = pz - cz, d = Math.sqrt(dx*dx + dy*dy + dz*dz);
      if (d < r && d > 1e-6){ const k = r / d; px = cx + dx * k; py = cy + dy * k; pz = cz + dz * k; }
    }
    P[i*3] = px; P[i*3+1] = py; P[i*3+2] = pz;
  }
}

/* the jetpack: cloth that swings into it goes back the short way, to its near face or out under it */
const _pk = new THREE.Matrix4();
function packOut(C){
  const K = C.pack, P = C.pos, m = K.joint.matrixWorld;
  _pk.copy(m).invert();
  for (let i = C.W; i < C.n; i++){
    _p.set(P[i*3], P[i*3+1], P[i*3+2]).applyMatrix4(_pk);
    if (_p.y < K.y || _p.y > K.y + 0.6 || _p.z > K.front || _p.z < K.back || Math.abs(_p.x) > K.x) continue;
    if (K.front - _p.z < _p.y - K.y || C.tether[i] < 0.6) _p.z = K.front; else _p.y = K.y;
    _p.applyMatrix4(m); P[i*3] = _p.x; P[i*3+1] = _p.y; P[i*3+2] = _p.z;
  }
}

function step(C, segs, floor, iters = ITER, h = H, air = true){
  const P = C.pos, Q = C.prev, W = C.W, T = C.pin, n = C.n;
  // (the steps vary a little in length with the frame: the speed carried over is scaled to match)
  const carry = Math.min(2, h / C.h) * Math.pow(DAMP, h / H), fall = GRAVITY * h * h, t = windClock(), push = Math.min(0.5, AIR * h);
  C.h = h;
  for (let i = 0; i < C.n; i++){
    if (i < W){ Q[i*3] = P[i*3]; Q[i*3+1] = P[i*3+1]; Q[i*3+2] = P[i*3+2]; P[i*3] = T[i*3]; P[i*3+1] = T[i*3+1]; P[i*3+2] = T[i*3+2]; continue; }
    let vx = (P[i*3] - Q[i*3]) * carry, vy = (P[i*3+1] - Q[i*3+1]) * carry, vz = (P[i*3+2] - Q[i*3+2]) * carry;
    if (air){
      // the patch's facing, off its neighbours
      const c = i % W, l = (c ? i - 1 : i) * 3, r = (c < W - 1 ? i + 1 : i) * 3, u = (i - W) * 3, d = (i + W < n ? i + W : i) * 3;
      const ax = P[r] - P[l], ay = P[r+1] - P[l+1], az = P[r+2] - P[l+2], bx = P[d] - P[u], by = P[d+1] - P[u+1], bz = P[d+2] - P[u+2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nl = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      windAt(P[i*3], P[i*3+1], P[i*3+2], _air); if (C.road) _air[2] -= C.road;   // (the world running back under its wearer, on the road of the speeder chase: newman/man.js)
      const rx = _air[0] - vx / h, ry = _air[1] - vy / h, rz = _air[2] - vz / h, sp = Math.sqrt(rx*rx + ry*ry + rz*rz);
      const row = (i - c) / W, wave = Math.sin(t * 17 - row * 1.1 + c * 0.7) * Math.sin(t * 6.3 + c * 0.9 + row * 0.4);
      const f = (rx * nx + ry * ny + rz * nz + sp * RIPPLE * wave) * push * h;
      vx += nx * f; vy += ny * f; vz += nz * f;
    }
    Q[i*3] = P[i*3]; Q[i*3+1] = P[i*3+1]; Q[i*3+2] = P[i*3+2];
    P[i*3] += vx; P[i*3+1] += vy + fall; P[i*3+2] += vz;
  }
  reaching(C, segs);
  const s = C.scale, lk = C.lk, ll = C.ll, lw = C.lw, L = ll.length;
  for (let it = 0; it < iters; it++){
    for (let j = 0; j < L; j++){
      const a = lk[j*2], b = lk[j*2+1];
      const dx = P[b*3] - P[a*3], dy = P[b*3+1] - P[a*3+1], dz = P[b*3+2] - P[a*3+2];
      const d = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1e-6, diff = (d - ll[j] * s) / d * lw[j];
      const wa = a < W ? 0 : (b < W ? 1 : 0.5), wb = b < W ? 0 : (a < W ? 1 : 0.5);
      P[a*3] += dx * diff * wa; P[a*3+1] += dy * diff * wa; P[a*3+2] += dz * diff * wa;
      P[b*3] -= dx * diff * wb; P[b*3+1] -= dy * diff * wb; P[b*3+2] -= dz * diff * wb;
    }
    for (let i = W; i < C.n; i++){
      const t = i % W, max = C.tether[i] * s * 1.03;
      const dx = P[i*3] - P[t*3], dy = P[i*3+1] - P[t*3+1], dz = P[i*3+2] - P[t*3+2], d = Math.sqrt(dx*dx + dy*dy + dz*dz);
      if (d > max){ const k = max / d; P[i*3] = P[t*3] + dx * k; P[i*3+1] = P[t*3+1] + dy * k; P[i*3+2] = P[t*3+2] + dz * k; }
    }
    for (let i = W; i < C.n; i++){
      const ax = T[i*3], ay = T[i*3+1], az = T[i*3+2];
      if (it === 0){ const k = C.pull; P[i*3] += (ax - P[i*3]) * k; P[i*3+1] += (ay - P[i*3+1]) * k; P[i*3+2] += (az - P[i*3+2]) * k; }
      const dx = P[i*3] - ax, dy = P[i*3+1] - ay, dz = P[i*3+2] - az, d = Math.sqrt(dx*dx + dy*dy + dz*dz), max = C.reach[i] * s;
      if (d > max){ const k = max / d; P[i*3] = ax + dx * k; P[i*3+1] = ay + dy * k; P[i*3+2] = az + dz * k; }
    }
    if (it === iters - 1 || (iters === ITER && (!C.sparse || it % 2))){ collide(C, segs); if (C.wrap && it >= iters - 2) wrapOut(C, segs);
      if (C.part) partLegs(C, segs); }
    if (C.pack && it >= iters - 2) packOut(C);
  }
  for (let i = W; i < C.n; i++) if (P[i*3+1] < floor) P[i*3+1] = floor;
}

/* A STEADY CLOTH (C.steady): a boss turns on his heel at 15 radians a second, is thrown into a charge in a single frame and
   straightens out of a cut in another. Cloth that felt all of that would be cracked like a whip and never settle, so it feels
   only so much of its wearer's motion: speed (m/s), accel (m/s²), turn (rad/s, about any axis), spin (rad/s²). The rest carries
   it along bodily, where it was and last frame's body with it, so that adds no speed to the cloth */
const _way = new THREE.Vector3(), _spin = new THREE.Vector3(), _q = new THREE.Quaternion(), _dq = new THREE.Quaternion();
const feelMore = (felt, now, most, gain) => { now.clampLength(0, most).sub(felt).clampLength(0, gain); felt.add(now); };
function carryAlong(C, dt){
  const F = C.feel, S = C.steady, i0 = (C.W >> 1) * 3, T = C.pin1;
  _p.set(T[i0], T[i0+1], T[i0+2]); C.root.matrixWorld.decompose(_a, _q, _b);
  if (!F){ C.feel = { at: _p.clone(), q: _q.clone(), v: new THREE.Vector3(), w: new THREE.Vector3() }; return; }
  // how it moved this frame, and how much of that the cloth feels
  feelMore(F.v, _way.subVectors(_p, F.at).divideScalar(dt), S.speed, S.accel * dt);
  _way.subVectors(_p, F.at).addScaledVector(F.v, -dt);
  _dq.copy(F.q).invert().premultiply(_q); if (_dq.w < 0) _dq.set(-_dq.x, -_dq.y, -_dq.z, -_dq.w);
  _spin.set(_dq.x, _dq.y, _dq.z); const half = _spin.length();
  _spin.multiplyScalar(half > 1e-7 ? 2 * Math.atan2(half, _dq.w) / half / dt : 0);
  feelMore(F.w, _spin, S.turn, S.spin * dt);
  // the rest of it, about where it hangs: turned there, then taken along
  const w = F.w.length(), at = F.at; F.q.copy(_q);
  if (w > 1e-6) _dq.multiply(_q.setFromAxisAngle(_spin.copy(F.w).divideScalar(-w), w * dt));
  const along = (A, i) => { _a.set(A[i], A[i+1], A[i+2]).sub(at).applyQuaternion(_dq).add(at).add(_way); A[i] = _a.x; A[i+1] = _a.y; A[i+2] = _a.z; };
  for (let i = 0; i < C.n * 3; i += 3){ along(C.pos, i); along(C.prev, i); along(C.pin0, i); }
  for (let i = 0; i < C.segs0.length; i += 8){ along(C.segs0, i); along(C.segs0, i + 3); }
  if (C.lain) for (let i = 0; i < C.lain.length; i += 3) along(C.lain, i);
  at.copy(_p);
}

/* a cloth laid over another (the tabard's tails on the tunic's skirt): each particle is kept on the outer side of the
   nearest point of the one below. The push moves where it was as well, so it adds no speed */
const LAY = 0.022, LAY_MOST = 0.08;   // how far proud it lies, and the most it is moved in a frame
function layOver(C){
  const U = C.over, P = C.pos, Q = C.prev, S = U.pos, W = U.W, n = U.n, gap = LAY * C.scale, far = 0.2 * C.scale, m = C.axis.matrixWorld.elements;
  for (let i = C.W * 3; i < C.n * 3; i += 3){
    const x = P[i], y = P[i+1], z = P[i+2];
    let near = far * far, k = -1;
    for (let j = 0; j < n; j++){ const dx = x - S[j*3], dy = y - S[j*3+1], dz = z - S[j*3+2], d = dx*dx + dy*dy + dz*dz; if (d < near){ near = d; k = j; } }
    if (k < 0) continue;
    // straight out from the body's axis, so neighbours move together and the strip never crumples
    let nx = x - m[12], nz = z - m[14]; const rad = Math.sqrt(nx*nx + nz*nz);
    if (rad < 1e-4) continue;
    nx /= rad; nz /= rad;
    // the furthest out of that point and its neighbours: between the points the skirt's folds stand prouder than any one
    let reach = -1e9;
    const c = k % W;
    for (let j = 0; j < 5; j++){
      const q = j === 0 ? k : j === 1 ? (c ? k - 1 : k) : j === 2 ? (c < W - 1 ? k + 1 : k) : j === 3 ? (k >= W ? k - W : k) : k + W < n ? k + W : k;
      reach = Math.max(reach, (S[q*3] - m[12]) * nx + (S[q*3+2] - m[14]) * nz);
    }
    const out = Math.min(LAY_MOST * C.scale, gap + reach - rad);
    if (out <= 0) continue;
    P[i] += nx * out; P[i+2] += nz * out; Q[i] += nx * out; Q[i+2] += nz * out;
  }
}

/* the slab: each particle's normal from its neighbours, front and back layers half a thickness either side. The mesh's own
   normals come from the same sums (out of the slab's face, and leaning outward round its edge, so the ink hull wraps the
   edge too). Plain numbers throughout: this runs for every cloth every frame */
function writeMesh(C){
  const P = C.pos, W = C.W, Hn = C.Hn, n = C.n, g = C.mesh.geometry, V = g.attributes.position.array;
  if (!g.attributes.normal) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
  const O = g.attributes.normal.array;
  C.root.updateWorldMatrix(true, false);
  const e = _inv.copy(C.root.matrixWorld).invert().elements;
  const e0 = e[0], e1 = e[1], e2 = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], e12 = e[12], e13 = e[13], e14 = e[14];
  const half = C.thick * 0.5 * C.scale, n3 = n * 3;
  for (let r = 0; r < Hn; r++) for (let c = 0; c < W; c++){
    const i = (r * W + c) * 3, l = c > 0 ? i - 3 : i, q = c < W - 1 ? i + 3 : i, u = r > 0 ? i - W * 3 : i, d = r < Hn - 1 ? i + W * 3 : i;
    const ax = P[q] - P[l], ay = P[q+1] - P[l+1], az = P[q+2] - P[l+2], bx = P[d] - P[u], by = P[d+1] - P[u+1], bz = P[d+2] - P[u+2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    let k = 1 / (Math.sqrt(nx*nx + ny*ny + nz*nz) || 1); nx *= k; ny *= k; nz *= k;
    const x = P[i], y = P[i+1], z = P[i+2];
    let fx = x + nx * half, fy = y + ny * half, fz = z + nz * half;
    V[i] = e0 * fx + e4 * fy + e8 * fz + e12; V[i+1] = e1 * fx + e5 * fy + e9 * fz + e13; V[i+2] = e2 * fx + e6 * fy + e10 * fz + e14;
    fx = x - nx * half; fy = y - ny * half; fz = z - nz * half;
    V[n3+i] = e0 * fx + e4 * fy + e8 * fz + e12; V[n3+i+1] = e1 * fx + e5 * fy + e9 * fz + e13; V[n3+i+2] = e2 * fx + e6 * fy + e10 * fz + e14;
    // outward from the cloth's edge
    let ox = 0, oy = 0, oz = 0; const ci = c === 0 ? -1 : c === W - 1 ? 1 : 0, ri = r === 0 ? (C.seam ? 0 : -1) : r === Hn - 1 ? 1 : 0;
    if (ci){ k = 0.8 * ci / (Math.sqrt(ax*ax + ay*ay + az*az) || 1); ox += ax * k; oy += ay * k; oz += az * k; }
    if (ri){ k = 0.8 * ri / (Math.sqrt(bx*bx + by*by + bz*bz) || 1); ox += bx * k; oy += by * k; oz += bz * k; }
    for (let s = 1, o = i; s >= -1; s -= 2, o += n3){
      const mx = ox + nx * s, my = oy + ny * s, mz = oz + nz * s;
      const lx = e0 * mx + e4 * my + e8 * mz, ly = e1 * mx + e5 * my + e9 * mz, lz = e2 * mx + e6 * my + e10 * mz;
      k = 1 / (Math.sqrt(lx*lx + ly*ly + lz*lz) || 1); O[o] = lx * k; O[o+1] = ly * k; O[o+2] = lz * k;
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  const sign = Math.sign(C.root.matrixWorld.determinant());
  if (C.wound !== sign){
    // the faces were wound for the world; the model is mirrored (after it's dressed), so whenever the mirroring
    // changes, check which way they face in its frame: the middle square's front face against the normal there
    const ix = g.index.array, m = ((Hn - 1 >> 1) * (W - 1) + (W - 1 >> 1)) * 12, A = ix[m] * 3, B = ix[m+1] * 3, D = ix[m+2] * 3;
    _a.set(V[B] - V[A], V[B+1] - V[A+1], V[B+2] - V[A+2]); _b.set(V[D] - V[A], V[D+1] - V[A+1], V[D+2] - V[A+2]);
    if (_a.cross(_b).dot(_b.set(O[A], O[A+1], O[A+2])) < 0){
      for (let k = 0; k < ix.length; k += 3){ const t = ix[k+1]; ix[k+1] = ix[k+2]; ix[k+2] = t; }
      g.index.needsUpdate = true;
    }
    C.wound = sign;
  }
}

// shown = the mesh and the joint it hangs from are both visible (the Jedi's robe hides with the skirt)
function shown(C){
  if (!C.mesh.visible) return false;
  for (let o = C.anchor; o && o !== C.root; o = o.parent) if (!o.visible) return false;
  return true;
}

// the legs and hips this frame, in world space (into the cloth's own buffer)
function capsules(C, S = C.segs){
  C.capsules.forEach(([a, b, r, rb = r], j) => {
    const e = a.matrixWorld.elements, f = b.matrixWorld.elements;
    S[j*8] = e[12]; S[j*8+1] = e[13]; S[j*8+2] = e[14]; S[j*8+3] = f[12]; S[j*8+4] = f[13]; S[j*8+5] = f[14]; S[j*8+6] = r * C.scale; S[j*8+7] = rb * C.scale;
  });
  return S;
}

/* DETAIL BY DISTANCE, for figures other than the player's own hero (the temple's people, a cutscene's cast, co-op
   partners: pass the camera as `view`). A crowded hall steps a dozen robes at 120 Hz, a good part of a phone's frame, so:
   off screen or past FAR, a cloth rests (and drapes afresh when it comes back); past NEAR, half the constraint passes
   (the swing reads the same at that size). `lean`: half of them up close too (a co-op partner on the LOW tier, which
   weak machines end up on: net/partner.js). For the player's own hero, every pass as before. */
const NEAR = 16, FAR = 45;
const _frustum = new THREE.Frustum(), _pv = new THREE.Matrix4(), _sphere = new THREE.Sphere(new THREE.Vector3(), 2.2), _w = new THREE.Vector3();
let _fCam = null, _fAt = -1;
function viewDetail(target, view, lean){
  if (!view) return ITER;
  const now = performance.now();
  if (_fCam !== view || now - _fAt > 8){ _fCam = view; _fAt = now; _frustum.setFromProjectionMatrix(_pv.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)); }
  const e = target.vis.matrixWorld.elements;
  _w.set(e[12], e[13] + 1, e[14]);
  const d = _w.distanceTo(view.position);
  if (d > FAR) return 0;
  _sphere.center.copy(_w);
  if (!_frustum.intersectsSphere(_sphere)) return 0;
  return d > NEAR || lean ? ITER >> 1 : ITER;
}

/* advance every visible cloth on `target` (player) by dt; `floor` = world height the hem can't sink under; `view`: the
   camera, for detail by distance (above), and `lean` for fewer passes up close */
export function stepCloth(target, dt, floor = -Infinity, view = null, lean = false){
  if (!target.cloth) return;
  let updated = false;
  const iters = target.vis ? viewDetail(target, view, lean) : ITER;
  if (target.man && iters) target.man.tick(dt, floor, target);   // (the new man's clothes have a program of their own: newman/clothes.js)
  for (const g of target.gunners || []) if (iters) g.tick(dt, target);   // (the new man as the Mandalorian or the trooper: newman/gunner.js)
  if (target.hair && target.hair.length){ if (iters){ target.vis.updateWorldMatrix(true, true); updated = true; } stepHair(target, dt, floor, iters > 0); }   // (his loose hair, in the same air)
  for (const C of target.cloth){
    if (!shown(C) || !iters){ C.live = false; continue; }
    if (!updated){ target.vis.updateWorldMatrix(true, true); updated = true; }
    pinned(C, 0, _p);
    const jump = Math.hypot(_p.x - C.pos[0], _p.y - C.pos[1], _p.z - C.pos[2]);
    if (!C.live || jump > 1.5){ resetCloth(C); C.live = true; continue; }   // shown again, or teleported
    if (dt <= 0) continue;
    /* the frame is cut into whole steps, and the body carried from last frame's pose to this one's across them: the cloth
       always ends the frame exactly where the body is, at any frame rate (a fixed clock left over a step here and there,
       and at 144 Hz the cape's collar trailed the shoulders on the frames it skipped) */
    [C.pin0, C.pin1] = [C.pin1, C.pin0]; [C.segs0, C.segs1] = [C.segs1, C.segs0];
    pinAll(C, C.pin1); capsules(C, C.segs1);
    if (C.steady) carryAlong(C, dt);
    const n = Math.max(1, Math.min(4, Math.round(dt / H))), h = Math.min(dt, 4 * H) / n;
    for (let j = 1; j <= n; j++){
      const f = j / n, g = 1 - f;
      for (let i = 0; i < C.pin.length; i++) C.pin[i] = C.pin0[i] * g + C.pin1[i] * f;
      for (let i = 0; i < C.segs.length; i++) C.segs[i] = C.segs0[i] * g + C.segs1[i] * f;
      step(C, C.segs, floor, Math.min(iters, C.passes), h);
    }
    if (C.over && shown(C.over)) layOver(C);
    if (C.lies) C.lies(dt);   // (on what the new man wears, which is cloth of its own, and lay where C.lain has it: newman/ends.js)
    writeMesh(C);
  }
}

/* drape every visible cloth over the current (still) pose: the model lab's posed figures */
export function settleCloth(target, seconds = 1.5){ const it = settleSlowly(target, seconds); while (!it.next().done); }
/* the same, a step at a time: a robe takes tens of milliseconds to hang, a freeze if it is done in the middle of play.
   The pose must hold still until it is through */
export function* settleSlowly(target, seconds = 1.5){
  if (!target.cloth) return;
  target.vis.updateWorldMatrix(true, true);
  if (target.hair){ if (target.man) target.man.placed(); yield* settleHair(target, seconds); }
  for (const C of target.cloth){
    if (!shown(C)) continue;
    resetCloth(C);
    const segs = capsules(C);
    pinAll(C);
    for (let t = 0; t < seconds; t += H){ step(C, segs, -Infinity, ITER, H, false); yield; }
    if (C.over && shown(C.over)) layOver(C);
    if (C.lies) C.lies(0);
    writeMesh(C);
    C.live = true;
  }
}
/* a figure put down somewhere else in one go, its robe as it hung: every cloth taken along from where its group stood (`was`,
   its world matrix then) to where it stands now. One that wasn't hanging yet starts from its rest shape */
export function carryCloth(target, group, was){
  if (!target.cloth) return;
  group.updateWorldMatrix(true, true);
  _m.copy(was).invert().premultiply(group.matrixWorld);
  for (const C of target.cloth){
    if (!C.live){ resetCloth(C); C.live = shown(C); continue; }
    for (const A of [C.pos, C.prev]) for (let i = 0; i < A.length; i += 3){ _p.fromArray(A, i).applyMatrix4(_m).toArray(A, i); }
    C.feel = null;
    pinAll(C, C.pin1); capsules(C, C.segs1); writeMesh(C);
  }
}
