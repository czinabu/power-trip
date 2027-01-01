// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HER HAIR WOUND INTO A KNOT at the back of her head, where the tail of it is tied otherwise (head.js): one thick lock coiled round itself. The cast's alone
// (game/cast-bodies.js), for those who wore a topknot before; the customizer doesn't offer it. It is turned here, in the shape her file's own pieces have.

/* metres, as she stands at rest. at: its middle; r: how big; flat: how deep beside that; up: how far its back is turned up (rad); winds: how often the lock goes round; cut: how deep the line between two of its turns is */
const BUN = { at: [0, 1.682, -0.094], r: 0.041, flat: 0.78, up: 0.35, winds: 2.6, cut: 0.15, ink: 1, grey: 0.9 }, AROUND = 64, DOWN = 40;

let made = null;
/* unit: metres to one of her units; on: which joint is her head; like: her tied hair, whose strands and ink it takes after */
export function bunOf(unit, on, like){
  if (made) return made;
  const n = (AROUND + 1) * (DOWN + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), grey = new Float32Array(n), inkWide = new Float32Array(n), i = new Uint16Array(n * 4), w = new Float32Array(n * 4), T = new Uint32Array(AROUND * DOWN * 6), [cu, su] = [Math.cos(BUN.up), Math.sin(BUN.up)];
  const wide = Math.max(...like.inkWide.subarray(0, 4000));
  for (let a = 0, v = 0; a <= DOWN; a++) for (let b = 0; b <= AROUND; b++, v++){
    const down = a / DOWN * Math.PI, round = b / AROUND * 2 * Math.PI, s = a / DOWN * BUN.winds + b / AROUND, f = s - Math.floor(s), lock = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), edge = Math.min(1, Math.sin(down) * 4);
    const r = BUN.r * (1 - BUN.cut * (1 - lock) * edge), x = Math.sin(down) * Math.cos(round) * r, y = Math.sin(down) * Math.sin(round) * r, z = -Math.cos(down) * r * BUN.flat;
    P.set([(BUN.at[0] + x) / unit, (BUN.at[1] + y * cu - z * su) / unit, (BUN.at[2] + y * su + z * cu) / unit], v * 3);
    uv.set([s * 0.16, b / AROUND * 0.9], v * 2); grey[v] = BUN.grey * (0.5 + 0.5 * lock); inkWide[v] = wide; i[v * 4] = on; w[v * 4] = 1;
  }
  for (let a = 0, t = 0; a < DOWN; a++) for (let b = 0; b < AROUND; b++){ const p = a * (AROUND + 1) + b, q = p + AROUND + 1; T.set([p, p + 1, q, p + 1, q + 1, q], t); t += 6; }
  // (which way it faces: summed over the triangles at each place, the seam's two edges as one)
  const e = (p, q) => [0, 1, 2].map(k => P[q * 3 + k] - P[p * 3 + k]);
  for (let t = 0; t < T.length; t += 3){ const [p, q, r] = T.subarray(t, t + 3), a = e(p, q), b = e(p, r), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; for (const v of [p, q, r]) for (let k = 0; k < 3; k++) N[v * 3 + k] += c[k]; }
  for (let a = 0; a <= DOWN; a++){ const p = a * (AROUND + 1), q = p + AROUND; for (let k = 0; k < 3; k++) N[p * 3 + k] = N[q * 3 + k] = N[p * 3 + k] + N[q * 3 + k]; }
  for (const a of [0, DOWN]){ const d = a ? 1 : -1; for (let b = 0; b <= AROUND; b++) N.set([0, -d * su, d * cu], (a * (AROUND + 1) + b) * 3); }
  for (let v = 0; v < n; v++){ const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[v * 3 + k] /= l; }
  return made = { name: 'bun', look: 'strand', two: false, P, N, T, i, w, grey, uv, inkWide };
}
