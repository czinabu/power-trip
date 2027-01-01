// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HER HAIR UNDER A HOOD AND ON A COLLAR (head.js): worked out on her as she stands at rest, once for each thing she puts on. Her own units, y up, facing z.

import * as THREE from 'three';

const v = new THREE.Vector3();
/* Under a raised hood her hair is pressed flat, as the man's is (newman/head.js pressing): kept as far inside the cloth as `gap` says, at the crown and at her ears, and gently (`soft`). at: the middle of her skull; cell: how finely
   the hood is looked up (radians), near: how far around a spot it counts, low: how far below the middle of her skull, far: and no further from it (metres) */
const HOOD = { at: [0, 1.655, 0.046], low: 0.10, far: 0.32, cell: 0.14, near: 0.06, gap: [0.004, 0.013], soft: 0.006 };
const kept = new WeakMap();      // a hood as it hangs on her → what it does to a spot, and each shape it has been done to
/* P: where the points of a shape are; drawn: that hood (clothes.js). Gives back where they go: everybody's own are left as they are */
export function pressed(P, drawn, unit){
  let by = kept.get(drawn.first); if (!by) kept.set(drawn.first, by = { done: new WeakMap(), press: pressing(new Float32Array(drawn.first, 0, drawn.nv * 3), unit) });
  let out = by.done.get(P); if (!out){ by.done.set(P, out = P.slice()); for (let i = 0; i < out.length; i += 3) by.press(out, i); } return out;
}
function pressing(hood, unit){
  const c = new THREE.Vector3(...HOOD.at).divideScalar(unit), { cell, near } = HOOD, soft = HOOD.soft / unit, gap = HOOD.gap.map(g => g / unit), cells = new Map(), key = (x, y, z) => (x + 9) * 400 + (y + 9) * 20 + z + 9;
  for (let i = 0; i < hood.length; i += 3){ v.fromArray(hood, i).sub(c); const r = v.length(); if (v.y < -HOOD.low / unit || r > HOOD.far / unit) continue; v.divideScalar(r); const k = key(Math.round(v.x / cell), Math.round(v.y / cell), Math.round(v.z / cell)); (cells.get(k) || cells.set(k, []).get(k)).push([v.x, v.y, v.z, r]); }
  return (P, i) => {
    v.fromArray(P, i).sub(c); const r = v.length(); v.divideScalar(r); const x = Math.round(v.x / cell), y = Math.round(v.y / cell), z = Math.round(v.z / cell); let far = 0, all = 0;
    for (let q = 0; q < 27; q++) for (const h of cells.get(key(x + q % 3 - 1, y + Math.floor(q / 3) % 3 - 1, z + Math.floor(q / 9) - 1)) || []){ const w = Math.exp(-2 * (1 - h[0] * v.x - h[1] * v.y - h[2] * v.z) / near ** 2); far += h[3] * w; all += w; }
    if (all < 1e-3) return; const most = far / all - gap[1] - (gap[0] - gap[1]) * Math.max(0, v.y), from = most - soft; if (r > from) v.multiplyScalar(most - soft * Math.exp((from - r) / soft)).add(c).toArray(P, i);
  };
}

/* what is behind her neck and her back, for the tail of her hair to hang on (tail.js). Bare, and how wide: at each height how far back, and to how far on either side of the middle (metres) */
const ROWS = [[1.50, 0.037, 0], [1.47, 0.053, 0.044], [1.44, 0.068, 0.075], [1.40, 0.079, 0.085], [1.36, 0.082, 0.085], [1.32, 0.078, 0.08], [1.27, 0.062, 0.075], [1.23, 0.052, 0.06]], MIDDLE = 0.03;
const wearing = new Map();
/* name: what she has on, in one word, so that it is worked out once; worn: each piece of that { P, T }. The same rows with it on: the outermost in the middle, in her units */
export function behind(name, worn, unit){
  if (!wearing.has(name)) wearing.set(name, ROWS.map(([y, bare, wide]) => {
    const h = y / unit, mid = MIDDLE / unit, x = [0, 0, 0], z = [0, 0, 0]; let far = bare / unit;
    for (const { P, T } of worn) for (let t = 0; t < T.length; t += 3){          // (each triangle cut through at that height: plates have few points of their own)
      let n = 0; for (let e = 0; e < 3; e++){ const p = T[t + e] * 3, q = T[t + (e + 1) % 3] * 3, y0 = P[p + 1] - h, y1 = P[q + 1] - h; if (y0 * y1 > 0 || y0 === y1) continue; const f = y0 / (y0 - y1); x[n] = P[p] + (P[q] - P[p]) * f; z[n++] = P[p + 2] + (P[q + 2] - P[p + 2]) * f; }
      for (let i = 0; i < n; i++) if (Math.abs(x[i]) < mid) far = Math.max(far, -z[i]); if (n > 1 && x[0] * x[1] < 0){ const f = x[0] / (x[0] - x[1]); far = Math.max(far, -(z[0] + (z[1] - z[0]) * f)); }
    } return [h, far, wide / unit];
  }));
  return wearing.get(name);
}
