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
