// HER HAIR UNDER A HOOD AND ON A COLLAR. Her figure's rest (../../head/stage.js: metres, y up, facing z) and her clothes' are the same from the chest up, so both are worked out there, once for each thing she puts on.
import * as THREE from 'three';
const v = new THREE.Vector3();
/* under a raised hood her hair is pressed flat, as the man's is (the game's newman/head.js pressing): kept as far inside the cloth as `gap` says, at the crown and at her ears, and gently (`soft`). `cell`: how finely the hood is looked up (radians), `near`: how far around a spot it counts, `low`: how far below the middle of her skull */
const HOOD = { c: [0, 1.655, .046], low: .10, cell: .14, near: .06, gap: [.004, .013], soft: .006 };
/* drawn: the hood as it hangs on her at rest, places in metres. parts: her figure's meshes, whose shapes are given back (their numbers are everybody's: a copy is changed) */
export function press(parts, drawn){
  const c = new THREE.Vector3(...HOOD.c), { cell, near, gap, soft } = HOOD, cells = new Map(), key = (x, y, z) => (x + 9) * 400 + (y + 9) * 20 + z + 9;
  for (let i = 0; i < drawn.length; i += 3){ v.fromArray(drawn, i).sub(c); const r = v.length(); if (v.y < -HOOD.low || r > .32) continue; v.divideScalar(r); const k = key(Math.round(v.x / cell), Math.round(v.y / cell), Math.round(v.z / cell)); (cells.get(k) || cells.set(k, []).get(k)).push([v.x, v.y, v.z, r]); }
  let most = 0; for (const m of parts){
    const was = m.geometry.attributes.position, now = new THREE.BufferAttribute(was.array.slice(), 3);
    for (let i = 0; i < now.count; i++){
      v.fromBufferAttribute(now, i).sub(c); const r = v.length(); v.divideScalar(r); const x = Math.round(v.x / cell), y = Math.round(v.y / cell), z = Math.round(v.z / cell); let far = 0, all = 0;
      for (let q = 0; q < 27; q++) for (const h of cells.get(key(x + q % 3 - 1, y + Math.floor(q / 3) % 3 - 1, z + Math.floor(q / 9) - 1)) || []){ const w = Math.exp(-2 * (1 - h[0] * v.x - h[1] * v.y - h[2] * v.z) / near ** 2); far += h[3] * w; all += w; }
      if (all < 1e-3) continue; const top = far / all - gap[1] - (gap[0] - gap[1]) * Math.max(0, v.y), from = top - soft; if (r > from){ const to = top - soft * Math.exp((from - r) / soft); most = Math.max(most, r - to); v.multiplyScalar(to).add(c); now.setXYZ(i, v.x, v.y, v.z); }
    }
    m.geometry.setAttribute('position', now); for (const h of m.children) if (h.isMesh) h.geometry = m.geometry;
  } return most;
}
/* what lies behind her neck and back, for the tail of her hair to hang on (stage.js BACK): at each height how far back the outermost of it is, in the middle. all: { P, T }, places in metres and the triangles between them */
const ROWS = [[1.50, .037, 0], [1.47, .053, .044], [1.44, .068, .075], [1.40, .079, .085], [1.36, .082, .085], [1.32, .078, .08], [1.27, .062, .075], [1.23, .052, .06]];
export const behind = all => ROWS.map(([h, bare, wide]) => {
  let far = bare; for (const { P, T } of all) for (let t = 0; t < T.length; t += 3){          // (each triangle cut through at that height: plates have few points of their own)
    const hits = []; for (let e = 0; e < 3; e++){ const p = T[t + e] * 3, q = T[t + (e + 1) % 3] * 3, y0 = P[p + 1] - h, y1 = P[q + 1] - h; if (y0 * y1 > 0 || y0 === y1) continue; const f = y0 / (y0 - y1); hits.push([P[p] + (P[q] - P[p]) * f, P[p + 2] + (P[q + 2] - P[p + 2]) * f]); }
    for (const [x, z] of hits) if (Math.abs(x) < .03) far = Math.max(far, -z); if (hits.length > 1 && hits[0][0] * hits[1][0] < 0){ const f = hits[0][0] / (hits[0][0] - hits[1][0]); far = Math.max(far, -(hits[0][1] + (hits[1][1] - hits[0][1]) * f)); }
  } return [h, far, wide]; });
