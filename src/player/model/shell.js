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
  const at = new THREE.Vector3().applyMatrix4(_m.copy(inv[bones.indexOf(head)]).invert()), off = bones.map(b => !!skip && skip(b));
  // the points kept, in plain numbers (a body has thousands of faces near its neck, most of them smaller than a cell, so
  // nearly every point asked about is in a cell already taken: that is found out first, the joints read only for a new one)
  const cells = new Set(), at3 = [], out3 = [], by = [], w3 = wide * wide, ax = at.x, ay = at.y, az = at.z;
  const pt = new Float64Array(9), nm = new Float64Array(9), sb = new Int32Array(12), sw = new Float64Array(12);
  let t0 = 0, t1 = 0, t2 = 0, J = null, W = null;   // the face at hand, and its mesh's joints
  const add = (a, b, c) => {   // a point of a face: its corners' blend
    const x = pt[0] * a + pt[3] * b + pt[6] * c, y = pt[1] * a + pt[4] * b + pt[7] * c, z = pt[2] * a + pt[5] * b + pt[8] * c;
    const h = y - ay, zz = z - az, rr = x * x + zz * zz;
    if (h < low || h > high || rr > w3 || zz > 0.28) return;
    let nx = nm[0] * a + nm[3] * b + nm[6] * c, ny = nm[1] * a + nm[4] * b + nm[7] * c, nz = nm[2] * a + nm[5] * b + nm[8] * c;
    const ll = nx * nx + ny * ny + nz * nz;
    if (!(ll > 0.05)) return;
    const l = Math.sqrt(ll); ny /= l;
    const id = (((Math.round(x / CELL) + 512) * 1024 + Math.round(y / CELL) + 512) * 1024 + Math.round(z / CELL) + 512) * 2 + (ny > 0.7 ? 1 : 0);
    if (cells.has(id)) return;
    nx /= l; nz /= l;
    if ((nx * x + nz * zz) / Math.max(Math.sqrt(rr), 1e-4) < -0.25 || ny < -0.6) return;   // (a collar's inside, the underside of a fold)
    let n = 0, away = 0;
    for (let k = 0; k < 12; k++){
      const i = k < 4 ? t0 : k < 8 ? t1 : t2, s = W.getComponent(i, k & 3) * (k < 4 ? a : k < 8 ? b : c); if (!(s > 0.02)) continue;
      const bone = J.getComponent(i, k & 3);
      let q = 0; while (q < n && sb[q] !== bone) q++;
      if (q === n){ sb[n] = bone; sw[n++] = s; } else sw[q] += s;
    }
    for (let q = 0; q < n; q++) if (off[sb[q]]) away += sw[q];
    if (away > 0.5) return;
    cells.add(id);
    const m = Math.min(3, n), w = []; let sum = 0;   // (its three strongest joints, the first met first among equals)
    for (let t = 0; t < m; t++){ let best = -1; for (let q = 0; q < n; q++) if (sw[q] >= 0 && (best < 0 || sw[q] > sw[best])) best = q; w.push([sb[best], sw[best]]); sum += sw[best]; sw[best] = -1; }
    for (const e of w) e[1] /= sum;
    at3.push(x, y, z); out3.push(nx, ny, nz); by.push(w);
  };
  for (const mesh of meshes){
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal;
    J = g.attributes.skinIndex; W = g.attributes.skinWeight;
    const ix = g.index && g.index.array, tris = (ix ? g.index.count : P.count) / 3, rim = (wide + 0.1) ** 2, seen = new Uint8Array(P.count);
    for (let t = 0; t < tris; t++){
      const o = t * 3; t0 = ix ? ix[o] : o; t1 = ix ? ix[o + 1] : o + 1; t2 = ix ? ix[o + 2] : o + 2;
      const y = P.getY(t0) - ay; if (y < low - 0.1 || y > high + 0.1) continue;
      const dx = P.getX(t0) - ax, dz = P.getZ(t0) - az; if (dx * dx + dz * dz > rim) continue;
      if (skip && off[J.getX(t0)] && W.getX(t0) > 0.9 && off[J.getX(t1)] && W.getX(t1) > 0.9) continue;   // (the face, the hair)
      for (let k = 0; k < 9; k += 3){
        const i = k ? k === 3 ? t1 : t2 : t0;
        pt[k] = P.getX(i); pt[k+1] = P.getY(i); pt[k+2] = P.getZ(i); nm[k] = N.getX(i); nm[k+1] = N.getY(i); nm[k+2] = N.getZ(i);
      }
      let long = 0;
      for (let k = 0; k < 9; k += 3){ const b = (k + 3) % 9, x = pt[k] - pt[b], v = pt[k+1] - pt[b+1], z = pt[k+2] - pt[b+2]; long = Math.max(long, x * x + v * v + z * z); }
      const n = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(long) / CELL)));   // (a big face gets points across it)
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++){
        const corner = i === n ? t0 : i ? -1 : j === n ? t1 : j ? -1 : t2;
        if (corner >= 0){ if (seen[corner]) continue; seen[corner] = 1; }   // (the faces beside it share it: once is enough)
        add(i / n, j / n, (n - i - j) / n);
      }
    }
  }
  // what another layer covers is left out: only the outside counts
  const many = by.length, X = Float64Array.from(at3), Y = Float64Array.from(out3), S = [];
  for (let i = 0; i < many; i++){
    const a = i * 3, x = X[a], y = X[a+1], z = X[a+2], nx = Y[a], ny = Y[a+1], nz = Y[a+2]; let under = false;
    for (let j = 0, b = 0; j < many; j++, b += 3){
      const dx = X[b] - x, dy = X[b+1] - y, dz = X[b+2] - z, up = dx * nx + dy * ny + dz * nz;
      if (up > 0.006 && up < 0.12 && dx*dx + dy*dy + dz*dz - up*up < 0.0003 && Y[b] * nx + Y[b+1] * ny + Y[b+2] * nz > 0.2){ under = true; break; }
    }
    if (!under) S.push(i);
  }
  const n = S.length, loc = [], from = new Uint16Array(n + 1);
  S.forEach((i, k) => {
    from[k+1] = from[k] + by[i].length;
    for (const [b, w] of by[i]) loc.push(b, w, ..._v.fromArray(at3, i * 3).applyMatrix4(inv[b]).toArray(), ..._n.fromArray(out3, i * 3).transformDirection(inv[b]).toArray());
  });
  return { bones, from, loc: new Float32Array(loc), n, pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3) };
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
