// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WELD: triangles that share their corners. An edge is made to shade hard by splitting it (toCreasedNormals gives every triangle
// three corners of its own), and most of those come out the same again. Here a corner that is the same in everything it carries,
// bit for bit, is held once, and the triangles name it by its number. It draws the same to the last pixel, with a fraction to hold
// in memory, to send to the graphics card the first time somebody is seen, and for the card to work out in every pass.

import * as THREE from 'three';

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
