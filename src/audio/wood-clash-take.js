// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A dry hardwood-on-hardwood contact take. Two rods answer the same short contact, but not at the same pitch.
// Inharmonic, heavily damped bending modes and a broadband grain click, not a metal ring, electronic chirp or rumble.
// Original procedural SFX, deliberately no samples or score. Pure so the take can be measured without the game/browser.
export const WOOD_CLASH_SR = 32000;
const SR = WOOD_CLASH_SR, TAU = Math.PI * 2;
export function writeWoodClash(hard = false, random = Math.random){
  const range = (lo, hi) => lo + (hi - lo) * random();
  const n = Math.round(SR * (hard ? 0.112 : 0.086)), out = new Float32Array(n);
  function bar(f, amp, delay){
    // Low mode has the stick's body. Upper modes vanish much faster (no long pitched tail).
    for (const [ratio, gain, decay] of [[1, 1, 0.0093], [2.76, 0.66, 0.0034], [5.4, 0.28, 0.0015], [8.93, 0.12, 0.0008]]){
      const w = TAU * f * ratio * range(0.97, 1.03) / SR;
      const fall = Math.exp(-1 / (SR * decay * range(0.82, 1.16) * (hard ? 1.22 : 1)));
      let env = amp * gain * range(0.86, 1.14), j = 0;
      for (let i = delay; i < n; i++, j++){
        out[i] += Math.sin(w * j) * env * Math.min(1, j / 5);
        env *= fall;
      }
    }
  }
  const fundamental = range(650, 790) * (hard ? 0.94 : 1);
  bar(fundamental, 0.34, 0);
  bar(fundamental * range(1.10, 1.26), 0.19, Math.round(SR * range(0.00035, 0.0008)));
  // The contact is an impulse whose bright, textured front lasts only a few ms. Low body is a short rigid impact, not a bass sweep.
  let lo = 0, hi = 0, contact = 1;
  const tau = hard ? 0.00155 : 0.00115, fall = Math.exp(-1 / (SR * tau));
  const slow = 1 - Math.exp(-TAU * 560 / SR), fast = 1 - Math.exp(-TAU * range(4900, 6000) / SR);
  const bodyHz = range(265, 345), bodyDecay = Math.exp(-1 / (SR * (hard ? 0.0084 : 0.0065)));
  let body = hard ? 0.27 : 0.21;
  for (let i = 0; i < n; i++){
    hi += (random() * 2 - 1 - hi) * fast;
    lo += (hi - lo) * slow;
    out[i] += (hi - lo) * 0.87 * contact * Math.min(1, i / 4) + Math.sin(TAU * bodyHz * i / SR) * body * Math.min(1, i / 8);
    contact *= fall; body *= bodyDecay;
  }
  // Consistent front energy, but the different impact positions/timbres remain. Leave headroom for the existing clash bus.
  let sq = 0, peak = 0; const window = Math.round(SR * 0.018);
  for (let i = 0; i < n; i++){ if (i < window) sq += out[i] * out[i]; peak = Math.max(peak, Math.abs(out[i])); }
  const gain = Math.min(0.20 / (Math.sqrt(sq / window) || 1), 0.86 / (peak || 1));
  for (let i = 0; i < n; i++) out[i] *= gain * Math.min(1, (n - i - 1) / (SR * 0.006));
  return out;
}
