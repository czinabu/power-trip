// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ECHOES: what a room answers with, written sample by sample (a convolver's impulse response). Each gives [left, right].

/* its channels, in place, at a set loudness: what goes in comes out as strong, spread over its tail. So a room's `wet` is how
   loud its echo is next to what was sent to it, whatever its length */
function evenOut(ir){
  let sum = 0; for (const d of ir) for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
  const k = 1 / Math.sqrt(sum / ir.length || 1);
  for (const d of ir) for (let i = 0; i < d.length; i++) d[i] *= k;
  return ir;
}
const both = f => evenOut([f(0), f(1)]);

/* a synthetic room: exponentially-decaying noise, darkened over its tail */
export const writeRoom = (sr, secs, damp, pre) => both(() => {
  const n = Math.floor(sr * secs), preN = Math.floor(sr * (pre || 0.01)), d = new Float32Array(n); let lp = 0;
  for (let i = preN; i < n; i++){
    const t = (i - preN) / (n - preN), k = 1 - t * damp * 0.95;   // the tail loses its highs as it dies
    lp = lp * (1 - k) + (Math.random() * 2 - 1) * k;
    d[i] = lp * Math.pow(1 - t, 3.2);
  }
  return d;
});

/* a bright, smooth room for the Force: slow to bloom, losing little of its top as it dies (a shimmer, not a cave) */
export const writeBloom = (sr, secs, damp) => both(() => {
  const n = Math.floor(sr * secs), pre = Math.floor(sr * 0.018), d = new Float32Array(n); let lp = 0;
  for (let i = pre; i < n; i++){
    const t = (i - pre) / (n - pre), k = 1 - t * damp, swell = Math.min(1, t * 22);
    lp = lp * (1 - k) + (Math.random() * 2 - 1) * k;
    d[i] = lp * swell * Math.pow(1 - t, 2.6);
  }
  return d;
});

/* a small hard room's answer: a flutter of close echoes and a tail gone in a third of a second */
export const writeClose = sr => both(c => {
  const n = sr * 0.38 | 0, d = new Float32Array(n); let lp = 0;
  for (let i = 0; i < n; i++){ const t = i / n, k = 0.9 - 0.6 * t; lp = lp * (1 - k) + (Math.random() * 2 - 1) * k; d[i] = lp * Math.pow(1 - t, 4) * 0.05; }
  for (const [ms, g] of [[4.3, 0.9], [7.9, -0.7], [11.2, 0.62], [16.7, -0.5], [23.1, 0.42], [31.7, -0.3]]){ const i = (ms * (c ? 1.13 : 1) / 1000 * sr) | 0; d[i] += g; d[i + 1] += g * 0.6; d[i + 2] += g * 0.25; }
  return d;
});
