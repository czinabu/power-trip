// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Solid hardwood slap: the crisp meeting of a ruler edge and a rigid desk, without hollow modal ringing.
// Short asymmetric contact pulses and broad damped grain; no pitched bars, metallic ring or electronic chirp.
// Original procedural SFX, deliberately no samples or score. Pure so the take can be measured without the game/browser.
export const WOOD_CLASH_SR = 32000;
const SR = WOOD_CLASH_SR, TAU = Math.PI * 2;
export function writeWoodClash(hard = false, random = Math.random){
  const range = (lo, hi) => lo + (hi - lo) * random();
  const n = Math.round(SR * (hard ? 0.112 : 0.086)), out = new Float32Array(n);
  // Hard, solid surfaces share a compact contact impulse (its bipolar pressure waveform has no DC).
  // A ruler edge touches first, then its adjacent flat surface. No stable sine modes: those sounded like a hollow bar.
  const pulse = (t, width) => { const u = Math.max(0, t) / width; return t < 0 ? 0 : u * (1 - u * 0.5) * Math.exp(-u); };
  const crackWidth = range(0.000125, 0.0002), flatWidth = range(0.00036, 0.00065) * (hard ? 1.12 : 1);
  const next = range(0.0002, 0.0005), polarity = random() < 0.5 ? -1 : 1;
  // Broadband wood grain, with low-mid body and high definition responding at different rates.
  // Cascaded smooth one-poles have no ringing resonance; each band dies before it becomes hiss or tone.
  const k = f => 1 - Math.exp(-TAU * f / SR);
  const fast = k(range(6200, 7400)), middle = k(range(1850, 2350)), low = k(range(650, 890)), deep = k(range(145, 220));
  const grainDecay = Math.exp(-1 / (SR * range(0.0009, 0.00135) * (hard ? 1.19 : 1)));
  const flatDecay = Math.exp(-1 / (SR * range(0.0015, 0.0022) * (hard ? 1.18 : 1)));
  const bodyDecay = Math.exp(-1 / (SR * range(0.0041, 0.0052) * (hard ? 1.23 : 1)));
  let hi = 0, mid = 0, lo = 0, sub = 0, grain = 1, flat = 1, body = 1;
  for (let i = 0; i < n; i++){
    const t = i / SR, noise = random() * 2 - 1;
    hi += (noise - hi) * fast;
    mid += (hi - mid) * middle;
    lo += (mid - lo) * low;
    sub += (lo - sub) * deep;
    const snap = 1.18 * pulse(t, crackWidth) + 0.42 * pulse(t - next, crackWidth * 1.35);
    const plank = (hard ? 0.79 : 0.66) * pulse(t, flatWidth);
    const texture = (hi - mid) * 1.05 * grain + (mid - lo) * 1.7 * flat + (lo - sub) * (hard ? 3.9 : 3.4) * body;
    out[i] = polarity * (snap + plank) + texture * Math.min(1, i / 4);
    grain *= grainDecay; flat *= flatDecay; body *= bodyDecay;
  }
  // Match the first five milliseconds, not a long resonant average. Softly tame only the strongest peaks.
  // This keeps the solid contact present without raising the existing bus gain.
  const front = Math.round(SR * 0.005);
  let sq = 0;
  for (let i = 0; i < front; i++) sq += out[i] * out[i];
  const gain = 0.32 / (Math.sqrt(sq / front) || 1);
  for (let i = 0; i < n; i++){
    const v = out[i] * gain, m = Math.abs(v);
    out[i] = (m > 0.66 ? Math.sign(v) * (0.66 + 0.2 * Math.tanh((m - 0.66) / 0.2)) : v)
      * Math.min(1, (n - i - 1) / (SR * 0.006));
  }
  return out;
}
// Wood-clash echo is a reading of the game's existing space measurement, not part of the recorded take.
export function woodEchoProfile(space, roomWet){
  const tight = Math.max(0, Math.min(1, space.tight || 0));
  const open = Math.max(0, Math.min(1, space.open || 0));
  const wet = Math.max(0, Math.min(1, roomWet ?? 0.45));
  return space.roof
    ? { room: (0.54 + 0.46 * wet) * (1 - 0.33 * tight), near: 0.17 + 0.09 * tight, far: 0.12 - 0.07 * tight }
    : { room: 0.10 + 0.14 * (1 - open), near: 0.025 + 0.04 * tight, far: 0.025 + 0.035 * (1 - open) };
}