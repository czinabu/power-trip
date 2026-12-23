// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OUTFIT'S SURFACE, for loose hair to lie on (hair.js): a few hundred points spread over the outside of whatever is worn
// round the neck, shoulders and upper back (a collar, a tabard, armour, a robe and the hood lying on it), each with the
// way it faces. They are skinned by the same joints as the cloth they were read from, so the surface is where the outfit
// is drawn in every pose, a raised arm's shoulder included. Any new outfit is covered with nothing to set up.

import * as THREE from 'three';

const CELL = 0.032;        // how far apart the points are
const REACH = 0.055;       // how far a point's say carries: the surface is a blend of those near
const SLIP = 0.03;         // how far hair shifts over the surface before it looks again for what is near it
const DEEP = 0.16;         // the furthest under the cloth that hair is still brought out from
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4();

/* meshes: the outfit's skinned pieces, all on one skeleton and in one frame. head: the joint the region is measured from; it
   runs from `low` to `high` over it, out to `wide`. skip(bone): what follows that joint is no part of the outfit (an NPC's
   face and hair, in one mesh with its clothes) */
export function makeShell(meshes, head, { low = -0.36, high = 0.06, wide = 0.34, skip = null } = {}){
  const { bones, boneInverses } = meshes[0].skeleton, bind = meshes[0].bindMatrix;
  const inv = boneInverses.map(m => m.clone().multiply(bind));   // the pieces' frame → each joint's
  const at = new THREE.Vector3().applyMatrix4(_m.copy(inv[bones.indexOf(head)]).invert()), cells = new Map(), off = bones.map(b => !!skip && skip(b));
  for (const mesh of meshes){
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
    const add = (ids, ws) => {   // a point of a face: the corners' blend
      _v.set(0, 0, 0); _n.set(0, 0, 0);
      ids.forEach((i, k) => { _v.x += P.getX(i) * ws[k]; _v.y += P.getY(i) * ws[k]; _v.z += P.getZ(i) * ws[k]; _n.x += N.getX(i) * ws[k]; _n.y += N.getY(i) * ws[k]; _n.z += N.getZ(i) * ws[k]; });
      const y = _v.y - at.y, r = Math.hypot(_v.x, _v.z - at.z);
      if (y < low || y > high || r > wide || _v.z - at.z > 0.28 || !(_n.lengthSq() > 0.05)) return;
      _n.normalize();
      const out = (_n.x * _v.x + _n.z * (_v.z - at.z)) / Math.max(r, 1e-4);
      if (out < -0.25 || _n.y < -0.6) return;   // (a collar's inside, the underside of a fold)
      const id = Math.round(_v.x / CELL) + ',' + Math.round(_v.y / CELL) + ',' + Math.round(_v.z / CELL) + (_n.y > 0.7 ? 't' : '');
      if (cells.has(id)) return;
      const w = new Map();
      ids.forEach((i, k) => { for (let j = 0; j < 4; j++){ const s = W.getComponent(i, j) * ws[k]; if (s > 0.02){ const b = I.getComponent(i, j); w.set(b, (w.get(b) || 0) + s); } } });
      let away = 0; for (const [b, s] of w) if (off[b]) away += s;
      if (away > 0.5) return;
      const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 3), sum = top.reduce((s, e) => s + e[1], 0);
      cells.set(id, { p: _v.clone(), n: _n.clone(), w: top.map(([b, s]) => [b, s / sum]) });
    };
    const ix = g.index, tris = (ix ? ix.count : P.count) / 3;
    for (let t = 0; t < tris; t++){
      const T = [0, 1, 2].map(k => ix ? ix.getX(t * 3 + k) : t * 3 + k), y = P.getY(T[0]) - at.y;
      if (y < low - 0.1 || y > high + 0.1 || Math.hypot(P.getX(T[0]) - at.x, P.getZ(T[0]) - at.z) > wide + 0.1) continue;
      if (skip && off[I.getX(T[0])] && W.getX(T[0]) > 0.9 && off[I.getX(T[1])] && W.getX(T[1]) > 0.9) continue;   // (the face, the hair)
      let long = 0;
      for (let k = 0; k < 3; k++){ const a = T[k], b = T[(k + 1) % 3]; long = Math.max(long, Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b))); }
      const n = Math.min(8, Math.max(1, Math.ceil(long / CELL)));   // (a big face gets points across it)
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) add(T, [i / n, j / n, (n - i - j) / n]);
    }
  }
  // what another layer covers is left out: only the outside counts
  const all = [...cells.values()], S = all.filter(({ p, n }) => {
    for (let i = 0; i < all.length; i++){
      const q = all[i].p, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, up = dx * n.x + dy * n.y + dz * n.z;
      if (up > 0.006 && up < 0.12 && dx*dx + dy*dy + dz*dz - up*up < 0.0003 && all[i].n.dot(n) > 0.2) return false;
    }
    return true;
  });
  const n = S.length, loc = [];
  for (const s of S) for (const [b, w] of s.w) loc.push([b, w, ...s.p.clone().applyMatrix4(inv[b]).toArray(), ...s.n.clone().transformDirection(inv[b]).toArray()]);
  const from = new Uint16Array(n + 1); S.forEach((s, i) => { from[i+1] = from[i] + s.w.length; });
  return { bones, from, loc: new Float32Array(loc.flat()), n, pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3) };
}
// the same outfit on another figure
export const sameShell = (S, bones) => ({ ...S, bones, pos: new Float32Array(S.n * 3), nrm: new Float32Array(S.n * 3) });

// where every point is now, in world space
export function poseShell(S){
  const M = S.bones, L = S.loc, X = S.pos, N = S.nrm;
  for (let i = 0; i < S.n; i++){
    let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0;
    for (let k = S.from[i] * 8, end = S.from[i+1] * 8; k < end; k += 8){
      const e = M[L[k]].matrixWorld.elements, w = L[k+1], px = L[k+2], py = L[k+3], pz = L[k+4], nx = L[k+5], ny = L[k+6], nz = L[k+7];
      x += (e[0]*px + e[4]*py + e[8]*pz + e[12]) * w; y += (e[1]*px + e[5]*py + e[9]*pz + e[13]) * w; z += (e[2]*px + e[6]*py + e[10]*pz + e[14]) * w;
      a += (e[0]*nx + e[4]*ny + e[8]*nz) * w; b += (e[1]*nx + e[5]*ny + e[9]*nz) * w; c += (e[2]*nx + e[6]*ny + e[10]*nz) * w;
    }
    const l = 1 / (Math.sqrt(a*a + b*b + c*c) || 1), j = i * 3;
    X[j] = x; X[j+1] = y; X[j+2] = z; N[j] = a * l; N[j+1] = b * l; N[j+2] = c * l;
  }
}

/* how far (x, y, z) stands off the outfit (below 0: under it), and into `out` the way out of it. Infinity where nothing is
   near. `seen` ({} to start) is what this one point of hair keeps between calls: the few points of the surface round it,
   looked up again only once it has shifted over them, so a crowd's hair doesn't search the whole outfit every frame */
export function offShell(S, scale, x, y, z, out, seen){
  const X = S.pos, N = S.nrm, far = DEEP * scale, slip = SLIP * scale;
  let j = seen.at;
  if (j == null || Math.abs(x - X[j] - seen.x) + Math.abs(y - X[j+1] - seen.y) + Math.abs(z - X[j+2] - seen.z) > slip){
    let best = Infinity;
    for (let i = 0; i < X.length; i += 3){ const dx = x - X[i], dy = y - X[i+1], dz = z - X[i+2], d = dx*dx + dy*dy + dz*dz; if (d < best){ best = d; j = i; } }
    if (best === Infinity) return Infinity;
    seen.at = j; seen.x = x - X[j]; seen.y = y - X[j+1]; seen.z = z - X[j+2];
    const ids = seen.ids || (seen.ids = []), reach = Math.sqrt(best) + REACH * scale + slip * 1.5;
    ids.length = 0;
    if (Math.sqrt(best) < far + slip) for (let i = 0; i < X.length; i += 3){ const dx = x - X[i], dy = y - X[i+1], dz = z - X[i+2]; if (dx*dx + dy*dy + dz*dz < reach * reach) ids.push(i); }
  }
  const ids = seen.ids, n = ids.length;
  let near = far * far;
  for (let k = 0; k < n; k++){ const i = ids[k], dx = x - X[i], dy = y - X[i+1], dz = z - X[i+2], d = dx*dx + dy*dy + dz*dz; if (d < near) near = d; }
  if (near >= far * far) return Infinity;
  // the points about as near as the nearest, blended: a smooth surface, with no step from one to the next
  const s2 = REACH * REACH * scale * scale * 0.5, cut = near + s2;
  let W = 0, h = 0, a = 0, b = 0, c = 0;
  for (let k = 0; k < n; k++){
    const i = ids[k], dx = x - X[i], dy = y - X[i+1], dz = z - X[i+2], d = dx*dx + dy*dy + dz*dz;
    if (d > cut) continue;
    const e = (cut - d) / s2, w = e * e * e;
    W += w; h += (dx * N[i] + dy * N[i+1] + dz * N[i+2]) * w; a += N[i] * w; b += N[i+1] * w; c += N[i+2] * w;
  }
  const l = 1 / (Math.sqrt(a*a + b*b + c*c) || 1);
  out[0] = a * l; out[1] = b * l; out[2] = c * l;
  return h / W;
}
