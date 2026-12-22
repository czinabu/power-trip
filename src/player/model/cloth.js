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

const H = 1 / 120;           // fixed simulation step
const ITER = 6;              // constraint passes per step
const GRAVITY = -9.8;
const DAMP = 0.985;          // velocity kept per step (air drag)
const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3();

/* opts: anchor (rig joint the top row is pinned to), W×Hn grid, rest(u, v) → [x, y, z] in the anchor's frame
   (u -1..1 across, v 0..1 down), thick (slab thickness), capsules [[jointA, jointB, radius]] in model units,
   root (vis: the mesh lives under it so it hides with the hero), passes (constraint passes a step: a wide, short cloth on a
   tight leash holds together with fewer) */
export function makeCloth({ anchor, W, Hn, rest, thick, capsules, root, material, outlineMaterial, slack = 0.5, pull = 0.004, paint = null, passes = ITER }){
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
  }
  // flat copies for the solver (step runs a few thousand times a second: no arrays unpacked, nothing allocated)
  const lk = new Int32Array(links.length * 2), ll = new Float32Array(links.length), lw = new Float32Array(links.length);
  links.forEach(([a, b, len, k], j) => { lk[j*2] = a; lk[j*2+1] = b; ll[j] = len; lw[j] = k; });
  const tether = local.map((p, i) => p.distanceTo(local[i % W]));
  // how far each particle may stray from where the animated body would carry it: a little at the belt, more at the
  // hem. A heavy robe swings and flares but never flies out flat like a flag.
  const reach = tether.map(t => t * slack + 0.01);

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
  if (paint){   // light and shadow painted on for its folds, as Blender's pieces carry (body.js): paint(u, v), the inside darker
    const col = new Float32Array(n * 2 * 3);
    for (let r = 0; r < Hn; r++) for (let c = 0; c < W; c++){ const i = r * W + c, s = paint(c / (W - 1) * 2 - 1, r / (Hn - 1)); col.fill(s, i * 3, i * 3 + 3); col.fill(s * 0.6, (n + i) * 3, (n + i) * 3 + 3); }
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

  const C = { mesh, anchor, root, W, Hn, n, local, pos, prev, links, lk, ll, lw, tether, reach, pull, passes, thick, capsules, acc: 0, live: false, wound: null, scale: 1,
              pin: new Float32Array(n * 3), segs: new Float32Array(capsules.length * 7) };
  resetCloth(C);
  return C;
}

function pinned(C, i, out){ return out.copy(C.local[i]).applyMatrix4(C.anchor.matrixWorld); }
// where the animated body carries every particle this frame (the anchor doesn't move between the frame's steps)
function pinAll(C){
  const T = C.pin;
  for (let i = 0; i < C.n; i++){ pinned(C, i, _p); T[i*3] = _p.x; T[i*3+1] = _p.y; T[i*3+2] = _p.z; }
}

// put every particle back on its rest shape, at rest (spawn, hero switch, a teleport)
export function resetCloth(C){
  C.root.updateWorldMatrix(true, true);
  C.scale = new THREE.Vector3().setFromMatrixScale(C.anchor.matrixWorld).y;
  for (let i = 0; i < C.n; i++){
    pinned(C, i, _p);
    C.pos[i*3] = C.prev[i*3] = _p.x; C.pos[i*3+1] = C.prev[i*3+1] = _p.y; C.pos[i*3+2] = C.prev[i*3+2] = _p.z;
  }
  C.acc = 0;
  writeMesh(C);
}

// push each particle out of the capsules (segs: ax, ay, az, bx, by, bz, r per capsule)
function collide(C, segs){
  const P = C.pos;
  for (let i = C.W; i < C.n; i++){
    let px = P[i*3], py = P[i*3+1], pz = P[i*3+2];
    for (let s = 0; s < segs.length; s += 7){
      // closest point on the capsule's bone
      const ax = segs[s], ay = segs[s+1], az = segs[s+2], ex = segs[s+3] - ax, ey = segs[s+4] - ay, ez = segs[s+5] - az, r = segs[s+6];
      const t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey + (pz - az) * ez) / Math.max(1e-6, ex*ex + ey*ey + ez*ez)));
      const cx = ax + ex * t, cy = ay + ey * t, cz = az + ez * t;
      const dx = px - cx, dy = py - cy, dz = pz - cz, d = Math.sqrt(dx*dx + dy*dy + dz*dz);
      if (d < r && d > 1e-6){ const k = r / d; px = cx + dx * k; py = cy + dy * k; pz = cz + dz * k; }
    }
    P[i*3] = px; P[i*3+1] = py; P[i*3+2] = pz;
  }
}

function step(C, segs, floor, iters = ITER){
  const P = C.pos, Q = C.prev, W = C.W, T = C.pin;
  for (let i = 0; i < C.n; i++){
    if (i < W){ Q[i*3] = P[i*3]; Q[i*3+1] = P[i*3+1]; Q[i*3+2] = P[i*3+2]; P[i*3] = T[i*3]; P[i*3+1] = T[i*3+1]; P[i*3+2] = T[i*3+2]; continue; }
    for (let k = 0; k < 3; k++){
      const v = (P[i*3+k] - Q[i*3+k]) * DAMP;
      Q[i*3+k] = P[i*3+k];
      P[i*3+k] += v + (k === 1 ? GRAVITY * H * H : 0);
    }
  }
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
    if (iters === ITER || it === iters - 1) collide(C, segs);
  }
  for (let i = W; i < C.n; i++) if (P[i*3+1] < floor) P[i*3+1] = floor;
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
    let ox = 0, oy = 0, oz = 0; const ci = c === 0 ? -1 : c === W - 1 ? 1 : 0, ri = r === 0 ? -1 : r === Hn - 1 ? 1 : 0;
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
function capsules(C){
  const S = C.segs;
  C.capsules.forEach(([a, b, r], j) => {
    const e = a.matrixWorld.elements, f = b.matrixWorld.elements;
    S[j*7] = e[12]; S[j*7+1] = e[13]; S[j*7+2] = e[14]; S[j*7+3] = f[12]; S[j*7+4] = f[13]; S[j*7+5] = f[14]; S[j*7+6] = r * C.scale;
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
  for (const C of target.cloth){
    if (!shown(C) || !iters){ C.live = false; continue; }
    if (!updated){ target.vis.updateWorldMatrix(true, true); updated = true; }
    pinned(C, 0, _p);
    const jump = Math.hypot(_p.x - C.pos[0], _p.y - C.pos[1], _p.z - C.pos[2]);
    if (!C.live || jump > 1.5){ resetCloth(C); C.live = true; continue; }   // shown again, or teleported
    const segs = capsules(C);
    pinAll(C);
    C.acc = Math.min(C.acc + dt, 4 * H);
    while (C.acc >= H){ step(C, segs, floor, Math.min(iters, C.passes)); C.acc -= H; }
    writeMesh(C);
  }
}

/* drape every visible cloth over the current (still) pose: the model lab's posed figures */
export function settleCloth(target, seconds = 1.5){
  if (!target.cloth) return;
  target.vis.updateWorldMatrix(true, true);
  for (const C of target.cloth){
    if (!shown(C)) continue;
    resetCloth(C);
    const segs = capsules(C);
    pinAll(C);
    for (let t = 0; t < seconds; t += H) step(C, segs, -Infinity);
    writeMesh(C);
    C.live = true;
  }
}
