// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TEXTURES: the sounds of the world an oscillator can't make. Fire, running water, rain on a hull, leaves, cloth, insects, a
// crowd, a whisper: each is hundreds of tiny events (a crackle, a bubble, a drop) scattered at random over a few seconds,
// written once into a buffer and looped. Nothing here is a recording.
//
// Every one is seamless (an event that runs past the end carries on at the start) and set to the same loudness, so the
// levels in data/soundscapes.js mean the same thing whichever texture they are for. `wide` ones differ in each ear: rain
// and leaves are all round you, a brazier is one spot (audio/places.js places it).
//
// A texture takes 5 to 60 ms to write, so it is made when a place that needs it loads (engine.js warmNoise) and kept.

const TAU = Math.PI * 2;
const rnd = Math.random, R = (a, b) => a + rnd() * (b - a);
const LOUD = 0.12;   // every texture's RMS

/* one struck thing: a tone that dies away, over the seam if it has to. rise: the pitch climbs by this share as it dies (a
   bubble); air: how much of it is noise instead of tone (0..1) */
function ping(o, sr, at, f, amp, tau, rise = 0, air = 0){
  const n = o.length, len = Math.min(n, (tau * 6.5 * sr) | 0), k = Math.exp(-1 / (tau * sr)), w = TAU * f / sr, up = rise / Math.max(1, len);
  let e = amp, ph = rnd() * 0.6, i = at | 0;
  for (let j = 0; j < len; j++, i++){
    if (i >= n) i -= n;
    ph += w * (1 + up * j);
    o[i] += e * (air ? Math.sin(ph) * (1 - air) + (rnd() * 2 - 1) * air : Math.sin(ph)) * (j < 6 ? j / 6 : 1);
    e *= k;
  }
}
/* `rate` events a second at random moments */
function scatter(o, sr, rate, f){ const n = o.length, count = Math.round(rate * n / sr); for (let k = 0; k < count; k++) f(rnd() * n); }

/* a stretch of filtered noise with its own level curve, its end faded into its start: lp, hp in Hz, level(t) 0.. */
function bed(sr, secs, { lp = 20000, lp2 = 0, hp = 0, level = null, gain = 1 }){
  const n = sr * secs | 0, x = sr * 0.3 | 0, b = new Float32Array(n + x);
  const a = 1 - Math.exp(-TAU * Math.min(lp, sr * 0.45) / sr), a2 = lp2 ? 1 - Math.exp(-TAU * lp2 / sr) : 0, h = hp ? 1 - Math.exp(-TAU * hp / sr) : 0;
  let y = 0, z = 0, d = 0;
  for (let i = 0; i < n + x; i++){
    y += (rnd() * 2 - 1 - y) * a;
    let v = y; if (a2){ z += (v - z) * a2; v = z; }
    if (h){ d += (v - d) * h; v -= d; }
    b[i] = v * gain * (level ? level(i / sr) : 1);
  }
  const o = b.slice(0, n);
  for (let i = 0; i < x; i++){ const k = i / x; o[i] = b[i] * Math.sqrt(k) + b[n + i] * Math.sqrt(1 - k); }
  return o;
}
/* a level that wanders between 0 and 1, `hz` turns a second, and comes back round to where it began after `secs` */
function wander(secs, hz, pow = 1){
  const m = Math.max(3, Math.round(secs * hz)), p = Array.from({ length: m }, () => Math.pow(rnd(), pow));
  return t => { const u = (t / secs % 1) * m, i = u | 0, f = u - i, s = f * f * (3 - 2 * f); return p[i % m] * (1 - s) + p[(i + 1) % m] * s; };
}
const mix = (a, b) => { for (let i = 0; i < a.length; i++) a[i] += b[i]; return a; };

/* ---------- voices: a vowel is two resonances of the throat. Pulses through them are talk, breath through them a whisper ---------- */
const VOWELS = [[300, 870], [390, 1990], [530, 1840], [660, 1720], [730, 1090], [570, 840], [440, 1020], [490, 1350]];
function talker(o, sr, { f0 = 120, amp = 1, breath = 0, pace = 4.6, rest = 0.3, up = 1 }){
  const n = o.length, x = [0, 0], y = [0, 0], q = breath ? 0.985 : 0.978;
  let i = rnd() * n | 0, done = 0, V = VOWELS[0];
  while (done < n){
    const len = Math.min(n - done, sr / pace * R(0.55, 1.5) | 0);
    if (rnd() < rest){ const gap = Math.min(n - done, len * R(0.8, 3) | 0); i = (i + gap) % n; done += gap; continue; }   // (between words)
    const N = VOWELS[rnd() * VOWELS.length | 0], a = amp * R(0.4, 1), p0 = f0 * R(0.88, 1.2), p1 = p0 * R(0.8, 1.08);
    let ph = 0;
    for (let j = 0; j < len; j++){
      const k = j / len, g = Math.sin(Math.PI * Math.pow(k, 0.7)), m = Math.min(1, k * 4);
      ph += (p0 + (p1 - p0) * k) / sr;
      let src = 0; if (ph >= 1){ ph -= 1; src = 1; }
      src = breath ? (rnd() * 2 - 1) * 0.2 : src * 4 + (rnd() * 2 - 1) * 0.02;
      let s = 0;
      for (let r = 0; r < 2; r++){
        const F = (V[r] + (N[r] - V[r]) * m) * up, c = 2 * q * Math.cos(TAU * F / sr), v = src * (1 - q) + c * x[r] - q * q * y[r];
        y[r] = x[r]; x[r] = v; s += v * (r ? 0.6 : 1);
      }
      o[i] += s * g * a; if (++i >= n) i = 0;
    }
    V = N; done += len;
  }
}

/* ---------- the textures: { sr, wide, make(sr) → samples } ---------- */
export const TEXTURES = {
  // plain noise for the wide beds: long enough that you never hear it come round again
  windWide:  { sr: 24000, wide: true, make: sr => { let a = 0, b = 0, c = 0; const o = bed(sr, 9, {}); for (let i = 0; i < o.length; i++){ const w = o[i]; a = 0.997 * a + w * 0.03; b = 0.965 * b + w * 0.09; c = 0.7 * c + w * 0.3; o[i] = a * 1.3 + b + c * 0.35; } return o; } },
  rumbleWide:{ sr: 8000, wide: true, make: sr => bed(sr, 11, { lp: 90, lp2: 160, hp: 18 }) },

  // FIRE: the flames' low lapping, a breath of hiss, and wood crackling: mostly small, now and then a pop
  fire: { sr: 32000, make: sr => {
    const w = wander(7, 6, 1.2), o = bed(sr, 7, { lp: 260, lp2: 520, hp: 50, level: t => 0.4 + 0.6 * w(t), gain: 1.1 });
    mix(o, bed(sr, 7, { lp: 9000, hp: 1800, level: t => 0.4 + 0.6 * w(t + 0.03), gain: 0.045 }));
    scatter(o, sr, 26, at => ping(o, sr, at, R(1100, 5200), 0.9 * Math.pow(rnd(), 3.4) + 0.03, R(0.0006, 0.003), 0, 0.5));
    scatter(o, sr, 1.5, at => { const a = R(0.5, 1.2); ping(o, sr, at, R(420, 1100), a, R(0.003, 0.008), 0, 0.35); for (let k = 0; k < 4; k++) ping(o, sr, at + R(0.004, 0.06) * sr, R(1500, 4200), a * R(0.1, 0.5), 0.0015, 0, 0.6); });
    return o;
  } },
  // A BLAZE: the same fire grown to a building: a roar that heaves, thicker crackle, timbers cracking
  blaze: { sr: 32000, make: sr => {
    const w = wander(8, 2.6, 0.8), v = wander(8, 7), o = bed(sr, 8, { lp: 190, lp2: 420, hp: 28, level: t => 0.4 + 0.7 * w(t), gain: 2 });
    mix(o, bed(sr, 8, { lp: 2200, hp: 380, level: t => 0.35 + 0.65 * w(t) * v(t), gain: 0.3 }));
    scatter(o, sr, 48, at => ping(o, sr, at, R(700, 4200), 0.9 * Math.pow(rnd(), 3.2) + 0.03, R(0.0008, 0.004), 0, 0.5));
    scatter(o, sr, 1.2, at => { const a = R(0.6, 1.3); ping(o, sr, at, R(170, 420), a, R(0.008, 0.02), 0, 0.3); for (let k = 0; k < 7; k++) ping(o, sr, at + R(0, 0.14) * sr, R(900, 3000), a * R(0.1, 0.5), 0.002, 0, 0.6); });
    return o;
  } },
  // RUNNING WATER is bubbles: each rings at a pitch set by its size and climbs a little as it closes (van den Doel's model)
  stream: { sr: 24000, wide: true, make: sr => {
    const w = wander(6, 4), o = bed(sr, 6, { lp: 2600, hp: 300, level: t => 0.6 + 0.4 * w(t), gain: 0.14 });
    scatter(o, sr, 250, at => { const r = 0.0009 + 0.0039 * Math.pow(rnd(), 2.6), f = 3 / r, a = rnd(); ping(o, sr, at, f, 0.16 * a * a * Math.pow(f / 1000, 0.45), 1 / (0.043 * f + 0.0014 * Math.pow(f, 1.5)), R(0, 0.25)); });
    return o;
  } },
  // big slow bubbles through something thick: a growth pod, a bacta tank, a quench trough
  gurgle: { sr: 16000, make: sr => {
    const o = bed(sr, 8, { lp: 300, hp: 60, gain: 0.25 });
    for (let k = 0; k < 9; k++){ let at = rnd() * o.length; const f = R(170, 420); for (let j = 0, m = 3 + rnd() * 6 | 0; j < m; j++){ ping(o, sr, at % o.length, f * (1 + j * 0.05) * R(0.9, 1.12), R(0.2, 0.6), R(0.018, 0.05), R(0.25, 0.6)); at += R(0.05, 0.2) * sr; } }
    return o;
  } },
  // LAVA: the same again, slower and far heavier, the skin tearing as each one breaks
  lava: { sr: 16000, make: sr => {
    const o = bed(sr, 9, { lp: 120, lp2: 220, hp: 24, level: wander(9, 1.6), gain: 3 });
    mix(o, bed(sr, 9, { lp: 5000, hp: 1700, level: wander(9, 2, 2.2), gain: 0.05 }));
    scatter(o, sr, 3.6, at => { const f = R(58, 170), a = R(0.25, 0.8); ping(o, sr, at, f, a, R(0.04, 0.09), R(0.4, 0.9)); ping(o, sr, at + 0.05 * sr, f * 5, a * 0.16, 0.02, 0, 0.8); });
    return o;
  } },
  // RAIN on open ground, and on metal, where every drop finds a plate to ring (dull, short, never a note)
  rain: { sr: 32000, wide: true, make: sr => {
    const o = bed(sr, 5, { lp: 6500, hp: 900, level: wander(5, 2, 0.6), gain: 0.3 });
    scatter(o, sr, 420, at => ping(o, sr, at, R(1300, 6000), 0.55 * Math.pow(rnd(), 4.5) + 0.01, R(0.0008, 0.003), 0, 0.6));
    scatter(o, sr, 16, at => ping(o, sr, at, R(650, 1900), R(0.05, 0.2), R(0.004, 0.012), 0.3));
    return o;
  } },
  rainMetal: { sr: 32000, wide: true, make: sr => {
    const o = bed(sr, 6, { lp: 3600, hp: 300, level: wander(6, 2, 0.6), gain: 0.16 }), P = [212, 337, 468, 705, 931, 1270, 1710, 2260];
    scatter(o, sr, 150, at => { const a = 0.4 * Math.pow(rnd(), 3.2) + 0.012, f = P[rnd() * P.length | 0] * R(0.88, 1.13); ping(o, sr, at, f, a, R(0.004, 0.012), 0, 0.25); ping(o, sr, at, f * R(2.3, 3.1), a * 0.6, 0.003, 0, 0.4); });
    return o;
  } },
  // LEAVES: thousands of small dry touches, coming and going together
  leaves: { sr: 24000, wide: true, make: sr => {
    const w = wander(8, 1.1, 1.2), o = bed(sr, 8, { lp: 7000, hp: 1500, level: t => 0.3 + w(t), gain: 0.5 });
    scatter(o, sr, 90, at => ping(o, sr, at, R(1800, 5200), 0.2 * w(at / sr) * rnd(), R(0.002, 0.007), 0, 0.85));
    return o;
  } },
  // CLOTH in a wind: each fold a soft push of air (no thump in it), and the edge cracking when one snaps full
  cloth: { sr: 16000, make: sr => {
    const secs = 9, w = wander(secs, 0.5), F = [];
    for (let t = 0; t < secs - 0.3; t += R(0.13, 0.42)) F.push([t, (0.2 + 0.8 * w(t)) * R(0.4, 1), R(0.018, 0.05), R(0.05, 0.13)]);
    const env = new Float32Array(sr * secs);
    for (const [t, a, up, down] of F) for (let j = 0, i = t * sr | 0, m = (up + down * 4) * sr | 0; j < m && i < env.length; j++, i++){ const k = j / sr; env[i] += a * (k < up ? k / up : Math.exp(-(k - up) / down)); }
    const o = mix(bed(sr, secs, { lp: 520, lp2: 900, hp: 90, level: t => env[(t * sr | 0) % env.length], gain: 1 }), bed(sr, secs, { lp: 3600, hp: 900, level: t => Math.pow(env[(t * sr | 0) % env.length], 2.4), gain: 0.22 }));
    for (const [t, a, up] of F) if (a > 0.55 && rnd() < 0.5) ping(o, sr, (t + up) * sr, R(700, 1500), a * 0.3, R(0.004, 0.011), 0, 0.9);
    return o;
  } },
  // INSECTS after dark: a handful of singers, each on its own beat, soft and blurred (never one thin whine)
  insects: { sr: 16000, wide: true, make: sr => {
    const n = sr * 9, o = bed(sr, 9, { lp: 5200, hp: 2200, gain: 0.035 });
    for (let k = 0; k < 8; k++){
      const f = R(2100, 3600), beats = Math.round(9 * R(0.8, 2.3)), amp = R(0.05, 0.2), off = rnd(), m = 3 + rnd() * 3 | 0, gap = R(0.024, 0.038);
      for (let b = 0; b < beats; b++) if (rnd() < 0.84) for (let j = 0; j < m; j++) ping(o, sr, ((b + off) / beats * n + j * gap * sr) % n, f * R(0.98, 1.02), amp * R(0.6, 1), 0.0055, -0.03, 0.25);
    }
    return o;
  } },
  // A CROWD a way off: a dozen people talking at once, no words in it
  crowd: { sr: 16000, wide: true, make: sr => {
    const o = bed(sr, 8, { lp: 700, hp: 160, level: wander(8, 2), gain: 0.05 });
    for (let k = 0; k < 9; k++) talker(o, sr, { f0: k % 3 ? R(95, 150) : R(170, 225), amp: R(0.35, 1), rest: 0.4, up: k % 3 ? 1 : 1.14 });
    return o;
  } },
  // WHISPERS: breath through a throat, several at once, nothing you could swear was a word
  whisper: { sr: 16000, wide: true, make: sr => {
    const o = bed(sr, 9, { lp: 900, hp: 200, level: wander(9, 0.7), gain: 0.03 });
    for (let k = 0; k < 4; k++) talker(o, sr, { breath: 1, amp: R(0.5, 1), pace: R(3.4, 5.4), rest: 0.34, up: R(1.05, 1.4) });
    return o;
  } },
  // MACHINERY heard through a wall: a shaft turning over, something loose on it
  works: { sr: 16000, wide: true, make: sr => {
    const w = wander(9, 2), o = bed(sr, 9, { lp: 240, lp2: 500, hp: 40, level: t => 0.6 + 0.4 * w(t), gain: 1.3 });
    for (let b = 0; b < 5; b++) for (const [u, f, a, tau, air] of [[0, 66, 0.4, 0.05, 0.2], [0.31, 430, 0.14, 0.012, 0.6], [0.74, 58, 0.22, 0.05, 0.3], [0.83, 900, 0.1, 0.01, 0.6], [1.27, 380, 0.09, 0.014, 0.6]])
      ping(o, sr, ((b * 1.8 + u + R(-0.02, 0.02)) * sr + o.length) % o.length, f * R(0.96, 1.04), a * R(0.7, 1), tau, 0, air);
    return o;
  } },
};

/* ---------- engines (data/engines.js says which craft has which) ----------
   A string of clicks and a hiss, sent through bands that ring: the same way a throat works, which is why a fighter can
   howl. Everything is fed in as a loop and run round it twice, so the filters end where they began. */
const hiss = n => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = rnd() * 2 - 1; return o; };
const STEP = 64;   // (samples between looks at anything that wanders)
/* clicks at f Hz (a number, or a function of seconds), `rough` of each one's strength at random: a motor turning over */
function clicks(sr, secs, f, rough = 0){
  const n = sr * secs | 0, o = new Float32Array(n), m = Math.ceil(n / STEP), F = new Float32Array(m);
  let sum = 0; for (let j = 0; j < m; j++){ F[j] = typeof f === 'number' ? f : f(j * STEP / sr); sum += F[j] * Math.min(STEP, n - j * STEP) / sr; }
  const k = Math.max(1, Math.round(sum)) / sum / sr;   // (a whole number of turns: the end meets the start)
  let ph = 0;
  for (let i = 0; i < n; i++){ const d = F[(i / STEP) | 0] * k; ph += d; if (ph >= 1){ ph -= 1; const u = ph / d, a = 1 - rough * rnd(); o[i] += a * (1 - u); o[i ? i - 1 : n - 1] += a * u; } }
  return o;
}
/* a steady whine: [Hz, how loud] each, leaning a little sharp and flat with w */
function tones(sr, secs, list, w = null, by = 0){
  const n = sr * secs | 0, o = new Float32Array(n);
  for (const [f, g] of list){
    const d = TAU * Math.round(f * secs) / secs / sr; let sway = 0, to = 0;
    for (let i = 0; i < n; i++){ if (w && !(i % STEP)){ sway = by * w(i / sr); to = (by * w((i + STEP) / sr) - sway) / STEP; } o[i] += g * Math.sin(d * i + sway); sway += to; }
  }
  return o;
}
/* add to o what x makes ring at f (Hz, or a function of seconds), narrower the higher q; g: how loud, whatever went in */
function rings(o, x, sr, f, q, g, level = null){
  const n = x.length, y = new Float32Array(n), F = typeof f === 'number' ? null : f, k = 1 / q; let a = 0, b = 0, c = 0, d = 0, e = 0, p = 0;
  const tune = hz => { const h = Math.tan(Math.PI * Math.min(hz, sr * 0.45) / sr); c = 1 / (1 + h * (h + k)); d = h * c; e = h * d; };
  if (!F) tune(f);
  for (let turn = 0; turn < 2; turn++) for (let i = 0; i < n; i++){
    if (F && !(i % STEP)) tune(F(i / sr));
    const v3 = x[i] - b, v1 = c * a + d * v3, v2 = b + d * a + e * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    if (turn){ y[i] = v1; p += v1 * v1; }
  }
  const m = g / Math.sqrt(p / n || 1); let l = 1;
  for (let i = 0; i < n; i++){ if (level && !(i % STEP)) l = level(i / sr); o[i] += y[i] * m * l; }
  return o;
}
/* its level beating `hz` times a second (made to fit the loop): something holding itself up */
function beats(o, sr, hz, depth, sharp = 1){
  const secs = o.length / sr, d = TAU * Math.round(hz * secs) / secs / sr; let g = 1, to = 0; const at = i => 1 - depth + depth * Math.pow(0.5 + 0.5 * Math.cos(d * i), sharp);
  for (let i = 0; i < o.length; i++){ if (!(i % STEP)){ g = at(i); to = (at(i + STEP) - g) / STEP; } o[i] *= g; g += to; }
  return o;
}
const bite = (o, k) => { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) / k; return o; };
const zero = (sr, secs) => new Float32Array(sr * secs | 0);

const ENGINES = {
  // a black fighter: a howl. A ragged note and a hiss through three bands that never hold still, torn at the edges
  tie: { sr: 22050, make: sr => {
    const T = 4.6, a = wander(T, 1.7), b = wander(T, 2.9), c = wander(T, 5), o = zero(sr, T), h = hiss(o.length), x = clicks(sr, T, t => 186 + 40 * a(t) + 14 * c(t), 0.6);
    for (let i = 0; i < x.length; i++) x[i] += h[i] * 0.05;
    rings(o, x, sr, t => 620 + 300 * a(t), 6, 1); rings(o, x, sr, t => 1220 + 460 * b(t), 8, 0.9); rings(o, x, sr, t => 2350 + 600 * a(t + 1.1), 8, 0.5);
    bite(o, 1.3); rings(o, h, sr, 3600, 0.8, 0.2, t => 0.5 + c(t)); rings(o, x, sr, 210, 1.5, 0.45);
    return rings(o, h, sr, 170, 0.8, 0.35);
  } },
  // a four-engined fighter: a turbine's whine, clean and steady, on a warm roar
  xwing: { sr: 22050, make: sr => {
    const T = 4.2, w = wander(T, 2.2), v = wander(T, 7), o = tones(sr, T, [[1186, 0.34], [1193, 0.34], [1781, 0.2], [2372, 0.14], [593, 0.24]], w, 5), h = hiss(o.length);
    rings(o, h, sr, 180, 0.7, 0.8, t => 0.7 + 0.5 * v(t)); rings(o, h, sr, 560, 0.9, 0.5, t => 0.6 + 0.6 * v(t + 1)); rings(o, h, sr, 2600, 0.8, 0.13);
    return rings(o, clicks(sr, T, 98, 0.35), sr, 240, 1.2, 0.45);
  } },
  // a speeder: a light motor buzzing on its cushion of air
  speeder: { sr: 22050, make: sr => {
    const T = 3.8, w = wander(T, 3), o = zero(sr, T), x = clicks(sr, T, t => 131 + 7 * w(t), 0.25), y = clicks(sr, T, t => 134.6 + 8 * w(t + 0.6), 0.25);
    for (let i = 0; i < x.length; i++) x[i] += y[i] * 0.6;
    rings(o, x, sr, 280, 2, 0.8); rings(o, x, sr, t => 760 + 200 * w(t), 4, 0.75); rings(o, x, sr, 1750, 4, 0.35); rings(o, hiss(o.length), sr, 2300, 0.6, 0.25, t => 0.7 + 0.4 * w(t));
    return beats(o, sr, 7.4, 0.3);
  } },
  // a gunship: the slow heavy beat of the thing holding itself up, with a turbine over it
  gunship: { sr: 22050, make: sr => {
    const T = 4.4, w = wander(T, 2), v = wander(T, 6), o = zero(sr, T), h = hiss(o.length), x = clicks(sr, T, 61, 0.4);
    rings(o, x, sr, 122, 1.4, 0.9); rings(o, x, sr, 305, 2, 0.6); rings(o, h, sr, 330, 0.8, 0.75, t => 0.7 + 0.5 * v(t)); beats(o, sr, 9.1, 0.55, 1.6);
    mix(o, tones(sr, T, [[438, 0.2], [441, 0.2], [657, 0.15], [1322, 0.11]], w, 4));
    return rings(o, h, sr, 1100, 0.7, 0.34, t => 0.6 + 0.6 * v(t + 2));
  } },
  // a dropship, a shuttle: heavier and smoother, three low notes leaning on each other
  shuttle: { sr: 16000, make: sr => {
    const T = 5, w = wander(T, 1.6), v = wander(T, 5), o = tones(sr, T, [[73.4, 0.45], [74.2, 0.35], [110.2, 0.35], [147, 0.28], [294, 0.2], [295.2, 0.2], [441, 0.12], [882, 0.05]], w, 3), h = hiss(o.length);
    rings(o, h, sr, 170, 0.7, 0.9, t => 0.7 + 0.5 * v(t)); rings(o, h, sr, 520, 0.8, 0.55, t => 0.6 + 0.6 * v(t + 1.7));
    return rings(o, h, sr, 1900, 0.7, 0.17);
  } },
  // a freighter: old engines, out of true, something loose in the housing
  freighter: { sr: 16000, make: sr => {
    const T = 5.4, w = wander(T, 1.3), v = wander(T, 5), o = zero(sr, T), h = hiss(o.length), x = clicks(sr, T, t => 47 + 2 * w(t), 0.6);
    rings(o, x, sr, 94, 2, 0.8); rings(o, x, sr, 235, 3, 0.65); rings(o, x, sr, 520, 4, 0.5); rings(o, x, sr, 1180, 6, 0.3, t => 0.4 + v(t));
    rings(o, h, sr, 260, 0.7, 0.75, t => 0.6 + 0.6 * v(t + 1));
    return rings(o, h, sr, 1500, 0.7, 0.22);
  } },
  // a hover truck, a hauler: a big slow motor working under a load
  hauler: { sr: 16000, make: sr => {
    const T = 4.8, w = wander(T, 2), o = zero(sr, T), x = clicks(sr, T, t => 34 + 1.6 * w(t), 0.55);
    rings(o, x, sr, 84, 2, 0.7); rings(o, x, sr, 190, 3, 0.75); rings(o, x, sr, 440, 4, 0.55); rings(o, x, sr, 980, 5, 0.25); rings(o, hiss(o.length), sr, 800, 0.6, 0.35);
    return beats(o, sr, 5.6, 0.25);
  } },
  // a jetpack: a small hard flame held down to a hover, spitting
  jet: { sr: 22050, make: sr => {
    const T = 3.4, v = wander(T, 11), w = wander(T, 3), o = zero(sr, T), h = hiss(o.length);
    rings(o, h, sr, 250, 0.8, 0.9, t => 0.6 + 0.6 * v(t)); rings(o, h, sr, t => 780 + 260 * w(t), 1.5, 0.65, t => 0.6 + 0.5 * v(t + 0.3)); rings(o, h, sr, 3000, 0.8, 0.24, t => 0.5 + v(t + 0.7));
    return bite(rings(o, clicks(sr, T, t => 58 + 9 * w(t), 0.8), sr, 190, 1.5, 0.55), 1.2);
  } },
  // a walker's body: a reactor's hum, and the hydraulics never quite still
  walker: { sr: 16000, make: sr => {
    const T = 6, w = wander(T, 1.4, 1.6), o = tones(sr, T, [[55, 0.35], [55.7, 0.3], [110, 0.4], [165.3, 0.32], [221, 0.24], [331, 0.12]]);
    rings(o, clicks(sr, T, 27.5, 0.35), sr, 190, 2, 0.55); rings(o, hiss(o.length), sr, t => 420 + 500 * w(t), 5, 0.36, t => 0.2 + w(t));
    return o;
  } },
};
Object.assign(TEXTURES, ENGINES);

/* the texture's channels, LOUD. A wide one's right ear is its left some seconds later: nothing lines up, for one writing */
export function writeTexture(name){
  const T = TEXTURES[name], o = T.make(T.sr), n = o.length;
  let s = 0;
  for (let i = 0; i < n; i++) s += o[i] * o[i];
  const k = LOUD / Math.sqrt(s / n || 1);
  for (let i = 0; i < n; i++){ const v = o[i] * k; o[i] = v > 0.9 ? 0.9 + Math.tanh(v - 0.9) * 0.1 : v < -0.9 ? -0.9 + Math.tanh(v + 0.9) * 0.1 : v; }
  if (!T.wide) return [o];
  const r = new Float32Array(n), cut = n * 0.43 | 0;
  r.set(o.subarray(cut)); r.set(o.subarray(0, cut), n - cut);
  return [o, r];
}
