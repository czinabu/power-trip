// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ARMPIT OF A SLEEVED TUNIC, smoothed as the Blender file loads (model/body.js). Where sleeve and side meet, the
   modelled folds run through each other: small slits and white shards behind the arm. The cloth there is relaxed toward
   its neighbours, and its skin weights with it, fading out to the tunic as modelled a hand's breadth away. */

const AT = [0.215, 1.7, 0], SIZE = [0.11, 0.15, 0.2], ROUNDS = 22;   // where the armpits are on the model (rig.js BUILT), how far the ease reaches
export const EASED = new Set(['tunic']);   // the pieces that need it

/* p: the piece's positions, index: its triangles, w: per point [[joint, weight]], all in place, before the figure's
   proportions go on. Returns how much each point was eased (0..1), or null where the piece has no armpit */
export function easeArmpit(p, index, w){
  const n = p.count, share = new Float32Array(n), id = new Int32Array(n), at = new Map();
  for (let i = 0; i < n; i++){   // (points that lie on each other are one: a seam must not open)
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e5)).join();
    if (!at.has(key)) at.set(key, i);
    id[i] = at.get(key);
    const d = ((Math.abs(p.getX(i)) - AT[0]) / SIZE[0]) ** 2 + ((p.getY(i) - AT[1]) / SIZE[1]) ** 2 + ((p.getZ(i) - AT[2]) / SIZE[2]) ** 2;
    share[i] = d < 1 ? Math.min(1, 2 * (1 - d)) : 0;
  }
  const near = new Map();
  for (let i = 0; i < n; i++) if (share[i] && id[i] === i) near.set(i, new Set());
  if (!near.size) return null;
  for (let t = 0; t < index.count; t += 3) for (let k = 0; k < 3; k++){
    const a = id[index.getX(t + k)], b = id[index.getX(t + (k + 1) % 3)];
    if (near.has(a)) near.get(a).add(b);
    if (near.has(b)) near.get(b).add(a);
  }
  const skin = new Map(), skinOf = i => skin.get(i) || w[i];
  for (let r = 0; r < ROUNDS; r++){
    const next = [];
    for (const [i, all] of near) if (all.size){
      const k = share[i] * 0.6, q = [0, 0, 0], sum = new Map(skinOf(i).map(([j, v]) => [j, v * (1 - k)]));
      for (const j of all){
        q[0] += p.getX(j) / all.size; q[1] += p.getY(j) / all.size; q[2] += p.getZ(j) / all.size;
        for (const [b, v] of skinOf(j)) sum.set(b, (sum.get(b) || 0) + v * k / all.size);
      }
      next.push([i, p.getX(i) + (q[0] - p.getX(i)) * k, p.getY(i) + (q[1] - p.getY(i)) * k, p.getZ(i) + (q[2] - p.getZ(i)) * k, [...sum]]);
    }
    for (const [i, x, y, z, s] of next){ p.setXYZ(i, x, y, z); skin.set(i, s); }
  }
  for (const [i, s] of skin){   // (four joints a point is all a skin carries)
    const top = s.sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, e) => a + e[1], 0);
    w[i] = top.map(([j, v]) => [j, v / all]);
  }
  for (let i = 0; i < n; i++) if (id[i] !== i){ const a = id[i]; p.setXYZ(i, p.getX(a), p.getY(a), p.getZ(a)); if (share[a]) w[i] = w[a].map(e => [...e]); }
  return share;
}
