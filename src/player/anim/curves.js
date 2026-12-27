// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* ONE SMOOTH CURVE THROUGH A CHANNEL'S KEYS (anim/acro.js, anim/rise.js): a monotone cubic, so it never goes past a key. */

// the slopes of a monotone cubic through (u, y): level at a turning point, the harmonic mean of its neighbours elsewhere
function slopes(u, y){
  const n = u.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i + 1 < n; i++) d.push((y[i + 1] - y[i]) / (u[i + 1] - u[i]));
  for (let i = 1; i + 1 < n; i++){
    if (d[i - 1] * d[i] <= 0) continue;
    const a = 2 * (u[i + 1] - u[i]) + (u[i] - u[i - 1]), b = (u[i + 1] - u[i]) + 2 * (u[i] - u[i - 1]);
    m[i] = (a + b) / (a / d[i - 1] + b / d[i]);
  }
  return m;
}
export function curve(u, y){ return { u, y, m: slopes(u, y) }; }
export function at(C, p){
  const { u, y, m } = C, n = u.length;
  if (p <= u[0]) return y[0];
  if (p >= u[n - 1]) return y[n - 1];
  let i = 0; while (p > u[i + 1]) i++;
  const h = u[i + 1] - u[i], t = (p - u[i]) / h, s = 1 - t;
  return y[i] * (1 + 2 * t) * s * s + m[i] * h * t * s * s + y[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * s;
}
