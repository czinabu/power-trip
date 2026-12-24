// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAKES: one blow on one kind of stuff, written into a short buffer and played as it is. A bolt into sandstone, a boot on a
// deck, a body dropping in snow: each is dozens of tiny events (the snap, the tones of the thing struck, the grit coming
// away), far more than a handful of oscillators could carry in the middle of a fight, and one take costs one voice. Nothing
// here is a recording.
//
// What each stuff is like is data/matter.js. This file is the blows: what a bolt, a fist, a foot, a blade and the rest do
// to it. A few of each are written and one is picked at random, so no two hits in a row are the same. A take is 0.2 to
// 1.3 s long and takes about 2 ms to write: audio/hits.js has them written ahead for the place being loaded, and keeps them.

import { MATTER } from '../data/matter.js';

export const TAKE_SR = 32000;
const SR = TAKE_SR, TAU = Math.PI * 2;
const rnd = Math.random, R = (a, b) => a + rnd() * (b - a), LOG = (a, b) => a * Math.pow(b / a, rnd());

/* one tone that dies away: Hz, level, seconds to fall to a third */
function ping(o, at, f, amp, tau){
  if (f > SR * 0.45 || amp < 1e-4) return;
  const w = TAU * f / SR, r = Math.exp(-1 / (tau * SR)), c = 2 * r * Math.cos(w), q = r * r;
  let i = at * SR | 0, y2 = 0, y1 = amp * r * Math.sin(w);
  const end = Math.min(o.length, i + (tau * 7 * SR | 0) + 2);
  for (; i < end; i++){ const y = c * y1 - q * y2; o[i] += y1; y2 = y1; y1 = y; }
}
/* A THING STRUCK: its tones, together. How fast each dies is the stuff's damping (`dead`: 0.005 rings, 0.05 is a dull knock),
   higher ones sooner. press: how long the blow leans on it, in ms: a short tap is bright, a boot is not */
function strike(o, at, M, amp, press, f0 = R(...M.f), dead = M.dead){
  for (const [k, a] of M.tones){
    const f = f0 * k * R(0.96, 1.04), x = f * press / 1000, d = 1 - 4 * x * x;
    const lean = Math.abs(d) < 0.02 ? 0.785 : Math.abs(Math.cos(Math.PI * x) / d);
    ping(o, at, f, amp * a * lean * R(0.45, 1), Math.min(0.14, 1 / (Math.PI * f * dead)));
  }
}
/* a puff of noise between lo and hi Hz (hi may close down to hi2 as it goes): a = how it comes on, tau = how it goes, s */
function puff(o, at, amp, lo, hi, a, tau, hi2 = hi, hot = 0){
  let i = Math.max(0, at * SR | 0), y = 0, z = 0, h = 0, h2 = 0;
  const n = (a + tau * 6) * SR | 0, end = Math.min(o.length, i + n), kh = lo > 0 ? 1 - Math.exp(-TAU * lo / SR) : 0, na = Math.max(1, a * SR);
  const fall = Math.exp(-1 / (tau * SR)); let e = 1, c = 1 - Math.exp(-TAU * Math.min(hi, SR * 0.46) / SR); const c2 = 1 - Math.exp(-TAU * hi2 / SR), ck = Math.exp(-3 / n);
  for (let j = 0; i < end; i++, j++){
    y += (rnd() * 2 - 1 - y) * c; z += (y - z) * c; c = c2 + (c - c2) * ck;
    let v = z; if (kh){ h += (v - h) * kh; v -= h; h2 += (v - h2) * kh; v -= h2; }
    if (j > na) e *= fall;
    v *= (j < na ? j / na : e);
    o[i] += amp * (hot ? Math.tanh(v * hot) : v);
  }
}
/* a tone sliding from f to f2 as it dies: a thump, or the pop of a bolt bursting */
function drop(o, at, f, f2, amp, tau, slide = tau){
  let i = at * SR | 0, ph = 0, e = amp; const end = Math.min(o.length, i + tau * 7 * SR | 0), k = Math.exp(-1 / (tau * SR));
  for (let j = 0; i < end; i++, j++){ const u = Math.min(1, j / SR / slide / 1.6); ph += TAU * f * Math.pow(f2 / f, u) / SR; o[i] += Math.sin(ph) * e * Math.min(1, j / 24); e *= k; }
}
/* BITS coming away: `n` small knocks, thick at first and thinning out over `secs`. air: how much of each is dust rather than tone */
function bits(o, at, B, amp, n = B.n, secs = B.secs){
  for (let k = 0; k < n; k++){
    const t = at + secs * -Math.log(1 - rnd() * 0.982) / 4, a = amp * (0.12 + Math.pow(rnd(), 2.4)), f = LOG(...B.f), tau = LOG(...B.tau);
    if (B.air) puff(o, t, a * B.air * 2.2, f * 0.5, Math.min(14000, f * 1.8), 0.0002, tau);
    if (B.air < 1) ping(o, t, f, a * (1 - B.air), tau);
    if (B.tone && rnd() < B.tone) ping(o, t, f * R(1.4, 1.9), a * 0.5 * (1 - B.air), tau * 0.7);
  }
}
/* an electric arc: a buzz of sharp little pulses at about f Hz, each its own height, that dies in tau */
function arc(o, at, f, amp, tau){
  for (let t = 0, e = 1; t < tau * 5; t += R(0.6, 1.4) / f, e = Math.exp(-t / tau)){
    const i = (at + t) * SR | 0, a = amp * e * R(0.3, 1) * (rnd() < 0.5 ? -1 : 1);
    for (let j = 0; j < 26 && i + j < o.length; j++) o[i + j] += a * Math.exp(-j / 6) * (j & 1 ? -0.4 : 1);
  }
}
/* loose grains pouring: a hiss with a grain to it, that thins out */
function pour(o, at, P, amp, secs = P.secs){
  puff(o, at, amp * 0.5, P.lo, P.hi, secs * 0.12, secs * 0.32, P.hi * 0.7);
  bits(o, at, { f: [P.lo * 1.1, P.hi * 0.7], tau: [0.0004, 0.0014], air: 0.7 }, amp * 0.7, P.n * secs / P.secs | 0, secs);
}

/* ---------- the blows: write(o, M) ---------- */
export const BLOWS = {
  // A BOLT: it bursts (a crack, a falling pop, a fizz of sparks), and whatever it hit answers
  bolt: { n: 4, secs: 0.55, write(o, M){
    puff(o, 0, 0.62, 1500, 12000, 0.0004, 0.009, 5000, 2.4);
    drop(o, 0, R(820, 1050), 190, 0.3, 0.026);
    strike(o, 0.0006, M, 0.9, 0.12);
    if (M.crack) puff(o, 0.0005, M.crack[3] * 1.1, M.crack[0], M.crack[1], 0.0004, M.crack[2] * 1.2, M.crack[1] * 0.5, 1.6);
    if (M.thud) drop(o, 0, M.thud[0] * 1.6, M.thud[0], M.thud[1] * 0.5, M.thud[2]);
    if (M.give) puff(o, 0.002, M.give[3] * 0.9, M.give[0], M.give[1], M.give[4] * 0.6, M.give[2], M.give[1] * 0.4);
    if (M.bits) bits(o, 0.012, M.bits, M.bits.amp);
    if (M.pour) pour(o, 0.015, M.pour, M.pour.amp);
    if (M.arc) arc(o, 0.002, M.arc[0], M.arc[1], M.arc[2]);
    puff(o, 0.006, 0.05, 4200, 11000, 0.004, 0.06); bits(o, 0.02, { f: [3800, 9000], tau: [0.0003, 0.0012], air: 0.6 }, 0.12, 9, 0.24);
  } },
  // A BLUNT BLOW: a fist, a boot, a rifle butt, a body thrown against it. Slow and heavy, more of the thud than the crack
  blunt: { n: 3, secs: 0.45, write(o, M){
    strike(o, 0.001, M, 0.85, 0.7, undefined, M.dead * 1.3);
    if (M.thud) drop(o, 0, M.thud[0] * 1.5, M.thud[0] * 0.8, M.thud[1], M.thud[2] * 1.3);
    if (M.crack) puff(o, 0.0008, M.crack[3] * 0.4, M.crack[0] * 0.6, M.crack[1] * 0.45, 0.001, M.crack[2] * 1.5);
    if (M.give) puff(o, 0, M.give[3], M.give[0] * 0.8, M.give[1] * 0.8, M.give[4], M.give[2], M.give[1] * 0.4);
    if (M.bits) bits(o, 0.02, M.bits, M.bits.amp * 0.4, M.bits.n * 0.6 | 0);
    if (M.pour) pour(o, 0.02, M.pour, M.pour.amp * 0.6);
    if (M.arc) arc(o, 0.002, M.arc[0] * 0.8, M.arc[1] * 0.8, M.arc[2] * 1.3);
    if (M.loose) for (let k = 0, t = 0; k < M.loose; k++){ t += R(0.014, 0.045); strike(o, t, M, 0.34 / (k + 1), 0.25, R(...M.f) * R(1.1, 1.6)); }
  } },
  // A FOOT: heel, then toe. A boot deadens what it stands on, so nothing here rings
  step: { n: 6, secs: 0.3, write(o, M){
    const toe = R(0.045, 0.075), dead = M.dead * (M.foot ?? 3);
    for (const [t, k] of [[0, 1], [toe, R(0.35, 0.6)]]){
      strike(o, t, M, 0.8 * k, 0.6, undefined, dead);
      if (M.thud) drop(o, t, M.thud[0] * 1.4, M.thud[0] * 0.8, M.thud[1] * 0.34 * k, M.thud[2]);
      if (M.crack) puff(o, t, M.crack[3] * 0.3 * k, M.crack[0], M.crack[1] * 0.6, 0.0008, M.crack[2]);
      if (M.give) puff(o, t, M.give[3] * k, M.give[0], M.give[1], M.give[4] * R(0.9, 1.4), M.give[2] * R(0.7, 1), M.give[1] * 0.5);
      if (M.bits) bits(o, t + 0.004, M.bits, M.bits.amp * 0.3 * k, M.bits.n * 0.4 | 0, 0.07);
      if (M.pour) pour(o, t + 0.01, M.pour, M.pour.amp * 0.34 * k, M.pour.secs * 0.45);
    }
  } },
  // A BODY FALLING ON IT: the weight, a limb or two after it
  fall: { n: 3, secs: 0.6, write(o, M){
    for (const [t, k] of [[0, 1], [R(0.08, 0.13), 0.5], [R(0.2, 0.28), 0.22]]){
      drop(o, t, 125, 62, 0.3 * k, 0.04);
      strike(o, t, M, 0.5 * k, 0.9, undefined, M.dead * 2);
      if (M.give) puff(o, t, M.give[3] * 1.2 * k, M.give[0] * 0.7, M.give[1] * 0.8, M.give[4], M.give[2] * 1.5, M.give[1] * 0.3);
      else puff(o, t, 0.9 * k, 130, 1500, 0.002, 0.026, 400);
      if (M.bits) bits(o, t + 0.01, M.bits, M.bits.amp * 0.22 * k, M.bits.n * 0.5 | 0, 0.16);
      if (M.pour) pour(o, t + 0.015, M.pour, M.pour.amp * 0.8 * k);
    }
  } },
  // WHAT A FIGHTER WEARS, GOING DOWN IN IT: plates knocking together, a droid coming apart, a robe
  clatter: { n: 4, secs: 0.6, write(o, M){
    const n = M.loose ? 3 + M.loose * 2 : M.tones.length ? 5 : 0;
    for (let k = 0; k < n; k++){ const t = 0.42 * Math.pow(rnd(), 1.2), a = R(0.25, 1) * (1 - t); strike(o, t, M, a, R(0.2, 0.7), R(...M.f) * R(0.85, 1.7), M.dead * 1.2); if (M.crack) puff(o, t, M.crack[3] * 0.4 * a, M.crack[0], M.crack[1], 0.0005, M.crack[2]); }
    for (let k = 0; k < 3; k++){ const t = R(0, 0.3), G = M.give || [200, 1400, 0.03, 0.5, 0.004]; puff(o, t, G[3] * (n ? 0.16 : 0.5), G[0] * 1.5, G[1] * 1.4, 0.02, G[2] * 1.6, G[1] * 0.6); }   // (what's under the plates, or all there is)
    if (M.bits) bits(o, 0.03, M.bits, M.bits.amp * 0.6, M.bits.n * 1.5 | 0, 0.45);
  } },
  // A BLADE BURNING INTO IT: the hiss of the stuff going, and the spits it throws
  burn: { n: 4, secs: 0.34, write(o, M){
    const B = M.burn; puff(o, 0, 0.5, B.lo, B.hi, 0.004, 0.045, B.hi * 0.5, 1.8); puff(o, 0.02, 0.2, B.lo * 0.7, B.hi * 0.7, 0.02, 0.06);
    bits(o, 0.004, { f: B.f, tau: B.tau, air: B.air, tone: 0.3 }, 0.62, B.n, 0.26);
    strike(o, 0.002, M, 0.22, 0.4, undefined, M.dead * 2);
  } },
  // WHAT A BLAST THROWS UP COMING DOWN: pieces of the place, big ones first
  rubble: { n: 3, secs: 1.3, write(o, M){
    const n = M.pieces ?? 16;
    for (let k = 0; k < n; k++){
      const t = 1.05 * Math.pow(rnd(), 0.8), big = Math.pow(rnd(), 2.2), a = (0.2 + 0.8 * big) * (1 - t * 0.55), f = R(...M.f) * (1.9 - big * 1.1);
      strike(o, t, M, 0.5 * a, 0.3, f, M.dead * 1.4);
      if (M.crack) puff(o, t, M.crack[3] * 0.22 * a, M.crack[0], M.crack[1] * 0.7, 0.0005, M.crack[2]);
      if (big > 0.5 && M.thud) drop(o, t, M.thud[0] * 1.4, M.thud[0], M.thud[1] * 0.4 * a, M.thud[2]);
      if (rnd() < 0.4) strike(o, t + R(0.05, 0.12), M, 0.2 * a, 0.3, f * 1.05, M.dead * 1.4);   // (it bounces)
    }
    if (M.bits) bits(o, 0.02, M.bits, M.bits.amp * 0.5, M.bits.n * 2, 1.1);
    if (M.pour){ pour(o, 0.05, M.pour, M.pour.amp * 1.1, 1.1); pour(o, R(0.2, 0.35), M.pour, M.pour.amp * 0.6, 0.8); }
    if (M.give) for (let k = 0; k < 4; k++) puff(o, R(0.05, 0.9), M.give[3] * R(0.2, 0.6), M.give[0], M.give[1], M.give[4], M.give[2], M.give[1] * 0.4);
  } },
  // SOMETHING DRAGGED ALONG IT: a slide, a skid. Grit against the stuff, its own colour in it
  scrape: { n: 3, secs: 0.42, write(o, M){
    const G = M.give || [300, 2600, 0.03, 0.4, 0.002], top = M.crack ? M.crack[1] * 0.55 : G[1] * 1.3;
    puff(o, 0, 0.42, G[0], top, 0.05, 0.075, top * 0.6);
    bits(o, 0.01, { f: [M.f[0] * 1.2, M.f[1] * 4], tau: [0.0008, 0.003], air: 0.55 }, 0.3, 60, 0.34);
    for (let k = 0; k < 7; k++) strike(o, R(0, 0.24), M, 0.12, 0.8, undefined, M.dead * 2.5);
    if (M.pour) pour(o, 0.02, M.pour, M.pour.amp * 0.7);
  } },
};

/* the loudest moment of a take as the ear weighs it (the low end counts for less): every take is set to the same */
const LOUD = 0.16;
function level(o){
  const w = SR * 0.045 | 0, k = 1 - Math.exp(-TAU * 100 / SR); let h = 0, h2 = 0, s = 0, m = 0;
  const q = new Float32Array(o.length);
  for (let i = 0; i < o.length; i++){ h += (o[i] - h) * k; let v = o[i] - h; h2 += (v - h2) * k; v -= h2; q[i] = v * v; s += q[i]; if (i >= w) s -= q[i - w]; if (s > m) m = s; }
  return Math.sqrt(m / w);
}
/* write one: the samples, at TAKE_SR, cut where it has died away */
export function writeTake(matter, blow){
  const M = MATTER[matter], B = BLOWS[blow], o = new Float32Array(B.secs * SR | 0);
  B.write(o, M);
  const k = LOUD / (level(o) || 1); let top = 0, n = o.length;
  for (let i = 0; i < n; i++){ const v = o[i] * k, m = Math.abs(v); o[i] = m > 0.8 ? Math.sign(v) * (0.8 + 0.2 * Math.tanh((m - 0.8) / 0.2)) : v; if (m > top) top = m; }
  while (n > SR * 0.08 && Math.abs(o[n - 1]) < Math.min(top, 1) * 0.004) n--;
  const f = SR * 0.02 | 0; for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f;
  return o.slice(0, n);
}
