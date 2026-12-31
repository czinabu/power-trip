// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WELD: triangles that share their corners. An edge is made to shade hard by splitting it (toCreasedNormals gives every triangle
// three corners of its own), and most of those come out the same again. Here a corner that is the same in everything it carries,
// bit for bit, is held once, and the triangles name it by its number. It draws the same to the last pixel, with a fraction to hold
// in memory, to send to the graphics card the first time somebody is seen, and for the card to work out in every pass.
//   weld(g)            corners the same bit for bit
//   weldNear(g, tol)   corners within `tol` of each other: three.js's mergeVertices, with the same result, in a small part of the
//                      time (it names every corner by a text; an outline was most of what a street streamed in cost)
//   smoothNormals(g)   three.js's computeVertexNormals for a shape with an index, the same way
//   creased(g, angle)  three.js's toCreasedNormals: an edge sharper than that shades hard. The same numbers, without a text for every corner
//   nearSteps, smoothSteps(…, every)   those two as generators that stop after every so many corners (engine/slowly.js)

import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { through } from './slowly.js';

export function weld(g){
  const A = g.attributes, names = Object.keys(A), n = A.position.count, W = [], K = [];
  for (const k of names){   // (each one's numbers as whole 32-bit words, K of them a corner)
    const { array: a, itemSize } = A[k], bytes = a && a.BYTES_PER_ELEMENT * itemSize;
    if (A[k].isInterleavedBufferAttribute || bytes % 4 || a.byteOffset % 4) return numbered(g);
    W.push(new Uint32Array(a.buffer, a.byteOffset, n * bytes >> 2)); K.push(bytes >> 2);
  }
  const size = 1 << (33 - Math.clz32(n)), slots = new Int32Array(size).fill(-1), from = new Uint32Array(n), to = new Uint32Array(n);
  const same = (a, b) => { for (let q = 0; q < W.length; q++){ const w = W[q], k = K[q]; for (let j = 0, x = a * k, y = b * k; j < k; j++) if (w[x + j] !== w[y + j]) return false; } return true; };
  let m = 0;
  for (let i = 0; i < n; i++){
    let h = 0x811c9dc5;
    for (let q = 0; q < W.length; q++) for (let w = W[q], j = i * K[q], end = j + K[q]; j < end; j++) h = Math.imul(h ^ w[j], 0x01000193);
    h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h ^= h >>> 12;
    for (h &= size - 1; ; h = h + 1 & size - 1){
      const s = slots[h];
      if (s < 0){ slots[h] = m; from[m] = i; to[i] = m++; break; }
      if (same(from[s], i)){ to[i] = s; break; }
    }
  }
  const out = new THREE.BufferGeometry(), I = g.index && g.index.array, N = I ? I.length : n, index = new (m > 65535 ? Uint32Array : Uint16Array)(N);
  for (const k of names){
    const { array: a, itemSize: s, normalized } = A[k], d = new a.constructor(m * s);
    for (let i = 0, p = 0; i < m; i++) for (let j = 0, x = from[i] * s; j < s; j++) d[p++] = a[x + j];
    out.setAttribute(k, new THREE.BufferAttribute(d, s, normalized));
  }
  for (let t = 0; t < N; t++) index[t] = to[I ? I[t] : t];
  return out.setIndex(new THREE.BufferAttribute(index, 1));
}
// the same, with nothing shared: for a geometry to merge with welded ones
function numbered(g){
  if (!g.index){ const n = g.attributes.position.count, index = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) index[i] = i; g.setIndex(new THREE.BufferAttribute(index, 1)); }
  return g;
}

const plainList = (a) => a && !a.isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array;
export const weldNear = (g, tol) => through(nearSteps(g, tol));
export function* nearSteps(g, tol = 1e-4, every = Infinity){
  const names = Object.keys(g.attributes), I = g.index, src = g.attributes.position.count, N = I ? I.count : src;
  if (Object.keys(g.morphAttributes).length || (I && I.isInterleavedBufferAttribute) || names.some(k => !plainList(g.attributes[k]))) return mergeVertices(g, tol);
  const mul = Math.pow(10, Math.log10(1 / tol)), add = tol * 0.5 * mul;   // (rounded as three.js rounds them)
  let K = 0; for (const k of names) K += g.attributes[k].itemSize;
  const R = new Int32Array(src * K);
  { let o = 0; for (const k of names){ const { array: a, itemSize: s } = g.attributes[k]; for (let j = 0; j < s; j++, o++) for (let i = 0, p = j, q = o; i < src; i++, p += s, q += K) R[q] = ~~(a[p] * mul + add); if (src > every) yield; } }
  const size = 1 << (33 - Math.clz32(src)), slots = new Int32Array(size).fill(-1), from = new Uint32Array(src), to = new Int32Array(src).fill(-1), ix = I && I.array, index = new Uint32Array(N);
  let m = 0;
  for (let t = 0; t < N; t++){   // (numbered in the order the triangles come to them)
    const i = ix ? ix[t] : t; let to_ = to[i];
    if (to_ < 0){
      const at = i * K; let h = 0x811c9dc5;
      for (let j = 0; j < K; j++) h = Math.imul(h ^ R[at + j], 0x01000193);
      h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h ^= h >>> 12;
      for (h &= size - 1; ; h = h + 1 & size - 1){
        const s = slots[h];
        if (s < 0){ slots[h] = m; from[m] = i; to_ = m++; break; }
        const b = from[s] * K; let j = 0; while (j < K && R[at + j] === R[b + j]) j++;
        if (j === K){ to_ = s; break; }
      }
      to[i] = to_;
    }
    index[t] = to_;
    if ((t + 1) % every === 0) yield;
  }
  const out = new THREE.BufferGeometry(); out.name = g.name;
  for (const k of names){
    const { array: a, itemSize: s } = g.attributes[k], d = new Float32Array(m * s);
    for (let i = 0, p = 0; i < m; i++) for (let j = 0, x = from[i] * s; j < s; j++) d[p++] = a[x + j];
    out.setAttribute(k, new THREE.BufferAttribute(d, s));
  }
  for (const q of g.groups) out.addGroup(q.start, q.count, q.materialIndex);
  if (g.boundingBox) out.boundingBox = g.boundingBox.clone(); if (g.boundingSphere) out.boundingSphere = g.boundingSphere.clone();
  out.drawRange.start = g.drawRange.start; out.drawRange.count = g.drawRange.count; out.userData = g.userData;
  return out.setIndex(new THREE.BufferAttribute(m > 65535 ? index : new Uint16Array(index), 1));
}
export const smoothNormals = (g) => through(smoothSteps(g));
export function* smoothSteps(g, every = Infinity){
  const at = g.attributes.position, I = g.index;
  if (!I || !plainList(at) || g.attributes.normal){ g.computeVertexNormals(); return g; }
  const P = at.array, X = I.array, n = new Float32Array(at.count * 3);
  for (let t = 0; t < I.count; t += 3){
    const a = X[t] * 3, b = X[t + 1] * 3, c = X[t + 2] * 3, bx = P[b], by = P[b + 1], bz = P[b + 2];
    const ex = P[c] - bx, ey = P[c + 1] - by, ez = P[c + 2] - bz, fx = P[a] - bx, fy = P[a + 1] - by, fz = P[a + 2] - bz, x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx;
    // (each corner's sum is read before any is written, as three.js does: it only matters to a triangle that uses one twice)
    const ax = n[a] + x, ay = n[a + 1] + y, az = n[a + 2] + z, qx = n[b] + x, qy = n[b + 1] + y, qz = n[b + 2] + z, cx = n[c] + x, cy = n[c + 1] + y, cz = n[c + 2] + z;
    n[a] = ax; n[a + 1] = ay; n[a + 2] = az; n[b] = qx; n[b + 1] = qy; n[b + 2] = qz; n[c] = cx; n[c + 1] = cy; n[c + 2] = cz;
    if ((t + 3) % every === 0) yield;
  }
  for (let i = 0; i < n.length; i += 3){ const k = 1 / (Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1); n[i] *= k; n[i + 1] *= k; n[i + 2] *= k; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}
export function creased(g, angle = Math.PI / 3){
  if (!plainList(g.attributes.position)) return toCreasedNormals(g, angle);
  const out = g.index ? g.toNonIndexed() : g, P = out.attributes.position.array, n = out.attributes.position.count, faces = Math.floor(n / 3), limit = Math.cos(angle), mul = (1 + 1e-10) * 1e2;
  // each corner's place in whole hundredths, and which of those places it is (numbered as they come)
  const size = 1 << (33 - Math.clz32(n || 1)), slots = new Int32Array(size).fill(-1), at = new Int32Array(n), X = new Int32Array(n), Y = new Int32Array(n), Z = new Int32Array(n), many = new Uint32Array(n + 1);
  let m = 0;
  for (let i = 0; i < faces * 3; i++){
    const x = ~~(P[i * 3] * mul), y = ~~(P[i * 3 + 1] * mul), z = ~~(P[i * 3 + 2] * mul);
    let h = Math.imul(Math.imul(Math.imul(0x811c9dc5 ^ x, 0x01000193) ^ y, 0x01000193) ^ z, 0x01000193); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h ^= h >>> 12;
    for (h &= size - 1; ; h = h + 1 & size - 1){
      const s = slots[h];
      if (s < 0){ slots[h] = m; X[m] = x; Y[m] = y; Z[m] = z; at[i] = m++; break; }
      if (X[s] === x && Y[s] === y && Z[s] === z){ at[i] = s; break; }
    }
    many[at[i] + 1]++;
  }
  // every face's own normal, and the faces that meet at each place, in order
  const F = new Float64Array(faces * 3), start = many, fill = new Uint32Array(m), meet = new Uint32Array(faces * 3);
  for (let i = 0; i < m; i++) start[i + 1] += start[i];
  for (let f = 0; f < faces; f++){
    const a = f * 9, bx = P[a + 3], by = P[a + 4], bz = P[a + 5], ex = P[a + 6] - bx, ey = P[a + 7] - by, ez = P[a + 8] - bz, fx = P[a] - bx, fy = P[a + 1] - by, fz = P[a + 2] - bz;
    const x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx, k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    F[f * 3] = x * k; F[f * 3 + 1] = y * k; F[f * 3 + 2] = z * k;
    for (let c = f * 3; c < f * 3 + 3; c++){ const p = at[c]; meet[start[p] + fill[p]++] = f * 3; }
  }
  // a corner's normal: the sum of those at its place that lie within the angle of its own face
  const N = new Float32Array(n * 3);
  for (let i = 0; i < faces * 3; i++){
    const f = Math.floor(i / 3) * 3, nx = F[f], ny = F[f + 1], nz = F[f + 2]; let x = 0, y = 0, z = 0;
    for (let q = start[at[i]], end = start[at[i] + 1]; q < end; q++){ const o = meet[q], ox = F[o], oy = F[o + 1], oz = F[o + 2]; if (nx * ox + ny * oy + nz * oz > limit){ x += ox; y += oy; z += oz; } }
    const k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    N[i * 3] = x * k; N[i * 3 + 1] = y * k; N[i * 3 + 2] = z * k;
  }
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return out;
}
