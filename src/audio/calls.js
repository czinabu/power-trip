// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CALLS: the single things you hear in a place now and then. A bird over the valley, a hull plate easing, the smith two
// halls away, a pipe spitting steam. data/soundscapes.js says which a place has and how often; audio/places.js plays
// them, far off on one side or the other, or at the spot in the arena that makes them.
//
// Each is call(A, k): A(spec) is play() with where it is already filled in, k is how loud (1 as written). Everything here
// gives up its voice first in a big fight (pri 0). Two rules: nothing rings on like a bell, and nothing is a word.

import { play } from './engine.js';
import { rand } from '../utils.js';

const lo = (f, f2) => ({ type: 'lowpass', f, f2 }), bp = (f, q = 1, f2) => ({ type: 'bandpass', f, q, f2 }), hi = (f, f2) => ({ type: 'highpass', f, f2 });
const times = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const some = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/* one bird's note: a sweep with a little throat in it */
const note = (A, at, f, f2, d, g) => A({ at, type: 'sine', f, f2, fc: 'lin', g, a: 0.012, d, fm: { r: 1.01, i: 0.02, i2: 0.05 }, jit: 0.015 });

export const CALLS = {
  /* ---------- the air ---------- */
  gust(A, k){ A({ src: 'noise', color: 'pink', g: 0.112 * k, a: 0.9, hold: 0.3, d: 1.4, filt: bp(420, 0.9, 700) }); },
  // a breath of wind that finds a gap to sing in
  moan(A, k){ const f = rand(300, 420); A({ src: 'noise', color: 'pink', g: 0.358 * k, a: 1.1, hold: 0.4, d: 1.8, filt: bp(f, 14, f * rand(1.25, 1.5)) }); A({ src: 'noise', color: 'pink', g: 0.067 * k, a: 0.9, d: 1.8, filt: bp(f * 1.6, 1) }); },
  rumble(A, k){ A({ src: 'noise', color: 'brown', g: 0.127 * k, a: 0.6, d: 2.6, filt: lo(240, 90) }); },
  pebbles(A, k){ let t = 0; times(some(5, 10), i => { A({ at: t, src: 'noise', g: rand(0.089, 0.268) * k * (1 - i * 0.06), a: 0.001, d: 0.014, filt: bp(rand(1500, 3200), 2.4) }); t += rand(0.05, 0.17); }); },
  drip(A, k){ times(some(1, 3), i => { const f = rand(620, 1300), t = i * rand(0.3, 0.6); A({ at: t, src: 'noise', g: 0.02 * k, a: 0.001, d: 0.008, filt: hi(2600) }); A({ at: t + 0.012, type: 'sine', f, f2: f * rand(1.3, 1.6), g: 0.045 * k, a: 0.002, d: 0.045 }); }); },
  wave(A, k){
    A({ src: 'noise', color: 'brown', g: 0.112 * k, a: 0.35, hold: 0.05, d: 1.1, filt: lo(260, 110) });
    A({ at: 0.32, src: 'noise', color: 'pink', g: 0.051 * k, a: 0.12, d: 1.5, filt: bp(1700, 0.6, 700) });
    A({ at: 0.5, src: 'noise', g: 0.012 * k, a: 0.3, d: 1.5, filt: hi(3000) });
  },

  /* ---------- beasts ---------- */
  songbird(A, k){ const f = rand(2300, 3000), up = Math.random() < 0.5; let t = 0; times(some(3, 5), i => { const a = f * (1 + (up ? 0.07 : -0.06) * i); note(A, t, a, a * rand(0.8, 1.2), rand(0.06, 0.12), 0.022 * k); t += rand(0.13, 0.23); }); },
  lark(A, k){ let f = rand(2500, 2900), t = 0; times(some(9, 16), () => { note(A, t, f, f * rand(1.06, 1.18), 0.035, 0.02 * k); f *= rand(0.985, 1.03); t += rand(0.055, 0.075); }); },
  raptor(A, k){ const f = rand(2100, 2600); A({ type: 'sine', f, f2: f * 0.62, fc: 'lin', g: 0.0095 * k, a: 0.05, hold: 0.1, d: 0.75, fm: { r: 0.5, i: 0.05, i2: 0.12 }, vib: { r: 27, d: 45 } }); A({ src: 'noise', g: 0.0063 * k, a: 0.06, d: 0.7, filt: bp(f, 5, f * 0.62) }); },
  whoop(A, k){ const f = rand(330, 520); let t = 0; times(some(2, 5), i => { A({ at: t, type: 'triangle', f: f * (1 + i * 0.05), f2: f * (1.5 + i * 0.06), fc: 'lin', g: 0.032 * k, a: 0.05, d: 0.17, filt: lo(1400) }); t += rand(0.26, 0.34); }); },
  frog(A, k){ const f = rand(92, 150); let t = 0; times(some(1, 4), () => { A({ at: t, type: 'sawtooth', f, f2: f * 1.12, g: 0.18 * k, a: 0.03, d: 0.16, filt: bp(rand(520, 760), 3), trem: { r: 41, d: 0.8, type: 'sine' } }); t += rand(0.34, 0.6); }); },
  // something enormous out over the sea, a long way off: Kamino's own
  leviathan(A, k){ const f = rand(150, 190); A({ type: 'sine', f, f2: f * 1.6, fc: 'lin', ft: 1.1, g: 0.025 * k, a: 0.7, hold: 0.3, d: 1.5, fm: { r: 2, i: 0.18, i2: 0.05 }, vib: { r: 4.2, d: 28 } }); A({ at: 1.5, type: 'sine', f: f * 1.55, f2: f * 0.9, fc: 'lin', g: 0.019 * k, a: 0.3, d: 1.9, vib: { r: 4.6, d: 34 } }); },

  /* ---------- wood, stone, ice, fire ---------- */
  // a board or a trunk taking a load: it sticks and slips, faster as it gives
  creak(A, k){ const f = rand(19, 27), b = rand(480, 760); A({ type: 'sawtooth', f, f2: f * rand(1.7, 2.6), fc: 'lin', g: 0.269 * k, a: 0.12, d: rand(0.45, 0.9), filt: bp(b, 5, b * 1.25) }); },
  twig(A, k){ A({ src: 'noise', g: 0.09 * k, a: 0.001, d: 0.016, filt: bp(rand(1300, 2000), 1.4) }); A({ at: 0.04, src: 'noise', color: 'leaves', g: 0.16 * k, a: 0.05, d: 0.35, filt: bp(3000, 0.6) }); },
  stone(A, k){ A({ src: 'noise', color: 'brown', g: 0.17 * k, a: 0.35, hold: 0.3, d: 1.2, filt: bp(rand(110, 170), 2), trem: { r: rand(13, 19), d: 0.7, type: 'sine' } }); A({ at: 0.5, src: 'noise', g: 0.014 * k, a: 0.2, d: 0.9, filt: bp(1500, 1), trem: { r: 21, d: 0.9 } }); },
  timber(A, k){
    A({ src: 'noise', g: 0.285 * k, a: 0.001, d: 0.05, filt: lo(1500, 500) });
    times(some(4, 8), () => A({ at: rand(0.01, 0.3), src: 'noise', g: rand(0.032, 0.111) * k, a: 0.001, d: 0.012, filt: bp(rand(1000, 2600), 1.6) }));
  },
  // a stack comes down somewhere past the smoke
  collapse(A, k){ CALLS.timber(A, 0.4 * k); A({ at: 0.18, src: 'noise', color: 'brown', g: 0.119 * k, a: 0.08, hold: 0.1, d: 1.3, filt: lo(420, 90) }); times(8, i => A({ at: 0.2 + i * rand(0.05, 0.13), src: 'noise', g: rand(0.012, 0.032) * k, a: 0.001, d: 0.03, filt: bp(rand(500, 1500), 1) })); CALLS.embers((s) => A({ ...s, at: 0.4 + (s.at || 0) }), 0.6 * k); },
  embers(A, k){ A({ src: 'noise', color: 'pink', g: 0.089 * k, a: 0.22, d: 0.8, filt: bp(900, 0.7, 2600) }); times(5, () => A({ at: rand(0.1, 0.7), src: 'noise', g: rand(0.018, 0.071) * k, a: 0.001, d: 0.004, filt: hi(2200) })); },
  icecrack(A, k){ A({ src: 'noise', g: 0.056 * k, a: 0.001, d: 0.03, filt: bp(rand(1700, 2600), 1) }); A({ type: 'sine', f: 120, f2: 52, g: 0.048 * k, a: 0.002, d: 0.5 }); times(some(2, 5), i => A({ at: 0.05 + i * rand(0.03, 0.12), src: 'noise', g: 0.02 * k, a: 0.001, d: 0.012, filt: bp(rand(2200, 4000), 2) })); },
  icefall(A, k){ times(some(6, 12), i => A({ at: i * rand(0.03, 0.09), src: 'noise', g: rand(0.02, 0.07) * k, a: 0.001, d: rand(0.012, 0.04), filt: bp(rand(900, 3600), 1.6) })); A({ at: 0.12, src: 'noise', color: 'brown', g: 0.12 * k, a: 0.02, d: 0.35, filt: lo(380, 120) }); },

  /* ---------- hulls, pipes and machines ---------- */
  // a long groan down the spine of a ship
  groan(A, k){ const f = rand(52, 74); A({ type: 'sawtooth', f, f2: f * rand(0.78, 1.15), g: 0.042 * k, a: 0.7, hold: 0.3, d: 1.7, fm: { r: 1.52, i: 0.7, i2: 0.2 }, vib: { r: 3.1, d: 40 }, filt: lo(520, 260) }); A({ src: 'noise', color: 'brown', g: 0.034 * k, a: 0.6, d: 1.6, filt: bp(240, 1.2) }); },
  plates(A, k){ let t = 0; times(4, () => { A({ at: t, src: 'noise', g: rand(0.177, 0.355) * k, a: 0.001, d: 0.022, filt: bp(rand(1300, 2100), 2) }); t += rand(0.12, 0.5); }); },
  spit(A, k){ A({ src: 'noise', g: 0.033 * k, a: 0.004, d: 0.3, filt: hi(2600), trem: { r: rand(24, 40), d: 1, type: 'square' } }); A({ type: 'square', f: 100, g: 0.013 * k, a: 0.004, d: 0.26, filt: bp(1500, 0.8), trem: { r: 31, d: 1, type: 'square' } }); },
  // somebody welding, the arc catching and dropping
  weld(A, k){ let t = 0; times(some(2, 4), () => { const d = rand(0.18, 0.6); A({ at: t, src: 'noise', g: 0.035 * k, a: 0.01, hold: d, d: 0.06, filt: bp(3400, 0.7), trem: { r: 100, d: 0.9, type: 'square' } }); A({ at: t, type: 'sawtooth', f: 100, g: 0.018 * k, a: 0.01, hold: d, d: 0.05, filt: bp(900, 0.8) }); t += d + rand(0.1, 0.4); }); },
  pipe(A, k){ let t = 0; times(some(2, 4), () => { const f = rand(190, 290); A({ at: t, type: 'triangle', f, f2: f * 0.92, g: 0.063 * k, a: 0.002, d: 0.08, filt: lo(900) }); A({ at: t, src: 'noise', g: 0.038 * k, a: 0.001, d: 0.02, filt: bp(1100, 1.2) }); t += rand(0.14, 0.4); }); },
  steam(A, k){ A({ src: 'noise', g: 0.013 * k, a: 0.05, hold: rand(0.2, 0.7), d: 0.7, filt: hi(2100, 3400) }); A({ src: 'noise', color: 'pink', g: 0.0085 * k, a: 0.03, d: 0.5, filt: bp(900, 0.8) }); },
  // the smith, two halls away: a hammer on hot plate. A dull strike and no ring after it
  hammer(A, k){ const n = some(2, 5); times(n, i => { const t = i * 0.62 + rand(-0.02, 0.02), g = (i === n - 1 ? 1.15 : rand(0.75, 1)) * k; A({ at: t, src: 'noise', g: 0.09 * g, a: 0.001, d: 0.022, filt: bp(2100, 0.9) }); A({ at: t, type: 'triangle', f: 410, f2: 372, g: 0.05 * g, a: 0.001, d: 0.055 }); A({ at: t, type: 'sine', f: 1180, f2: 1140, g: 0.016 * g, a: 0.001, d: 0.05 }); A({ at: t, type: 'sine', f: 105, f2: 62, g: 0.07 * g, a: 0.002, d: 0.09 }); }); },
  chain(A, k){ let t = 0; times(some(4, 9), () => { const g = rand(0.3, 1) * k; A({ at: t, src: 'noise', g: 0.276 * g, a: 0.001, d: 0.014, filt: bp(rand(1500, 2600), 3) }); A({ at: t, type: 'triangle', f: rand(880, 1300), g: 0.06 * g, a: 0.001, d: 0.018 }); t += rand(0.03, 0.15); }); },
  // a press coming down on its bed, and the steam let out after it
  press(A, k){ A({ type: 'sine', f: 66, f2: 38, g: 0.095 * k, a: 0.003, d: 0.24 }); A({ src: 'noise', color: 'brown', g: 0.076 * k, a: 0.002, d: 0.12, filt: lo(900, 260) }); A({ src: 'noise', g: 0.05 * k, a: 0.001, d: 0.045, filt: bp(1300, 0.9) }); A({ at: 0.22, src: 'noise', g: 0.011 * k, a: 0.04, d: 0.5, filt: hi(2400) }); },
  ratchet(A, k){ const n = some(6, 13); times(n, i => A({ at: i * 0.046, src: 'noise', g: 0.18 * k, a: 0.001, d: 0.009, filt: bp(2300, 2.4) })); A({ at: n * 0.046 + 0.09, src: 'noise', g: 0.281 * k, a: 0.001, d: 0.03, filt: bp(700, 1.2) }); },
  puff(A, k){ A({ src: 'noise', color: 'pink', g: 0.079 * k, a: 0.06, d: 0.5, filt: bp(1500, 0.6, 700) }); },
  // a blast door: air, then its weight
  door(A, k){ A({ src: 'noise', g: 0.046 * k, a: 0.02, d: 0.38, filt: bp(3400, 0.8, 900) }); A({ at: 0.34, type: 'sine', f: 90, f2: 45, g: 0.071 * k, d: 0.22 }); A({ at: 0.34, src: 'noise', g: 0.018 * k, d: 0.06, filt: bp(1500, 1.2) }); },
  // a console answering
  blips(A, k){ const f = rand(900, 1500); for (const [i, m] of [1, 1.26, 0.84].entries()) if (i < 2 || Math.random() < 0.6) A({ at: i * 0.1, type: 'sine', f: f * m, g: 0.03 * k, a: 0.003, d: 0.05 }); },
  // a relay passing data: a short run of tones, a breath of carrier under it
  data(A, k){ const n = some(5, 11), f = rand(700, 1000); A({ src: 'noise', g: 0.017 * k, a: 0.02, hold: n * 0.05, d: 0.06, filt: bp(2200, 1.2) }); times(n, i => A({ at: i * 0.052, type: 'square', f: f * (Math.random() < 0.5 ? 1 : 1.34), g: 0.011 * k, a: 0.002, d: 0.032, filt: lo(2600) })); },
  // a radio keyed, a voice in the static you can't make out, and let go
  squelch(A, k){ const d = rand(0.4, 1); A({ src: 'noise', g: 0.0027 * k, a: 0.002, d: 0.03, filt: hi(1800) }); A({ at: 0.05, src: 'noise', color: 'crowd', g: 0.023 * k, a: 0.02, hold: d, d: 0.05, filt: bp(1500, 1.6), drive: 0.6 }); A({ at: 0.05, src: 'noise', g: 0.0007 * k, a: 0.02, hold: d, d: 0.04, filt: bp(2400, 1) }); A({ at: 0.1 + d, src: 'noise', g: 0.0031 * k, a: 0.002, d: 0.05, filt: hi(1500) }); },

  /* ---------- people and ships about their business ---------- */
  boots(A, k){ const way = Math.random() < 0.5 ? -1 : 1, n = some(5, 9); times(n, i => { const pan = way * (-0.8 + 1.6 * i / n); A({ at: i * 0.43, src: 'noise', color: 'brown', g: 0.16 * k, a: 0.002, d: 0.07, filt: lo(900), pan }); A({ at: i * 0.43, src: 'noise', g: 0.036 * k, a: 0.001, d: 0.02, filt: bp(2400), pan }); }); },
  page(A, k){ times(some(1, 2), i => A({ at: i * rand(0.4, 0.7), src: 'noise', color: 'leaves', g: 0.113 * k, a: 0.05, d: 0.16, filt: bp(3200, 0.8, 4600) })); },
  // a skiff crossing the city, a hauler labouring over it, a patrol ship on its round
  skiff(A, k){ const w = Math.random() < 0.5 ? -1 : 1; A({ src: 'noise', color: 'pink', g: 0.111 * k, a: 0.9, hold: 0.3, d: 1.5, filt: bp(1100, 1.3, 620), pan: -0.6 * w, pdrift: 1.2 * w }); A({ type: 'sawtooth', f: 118, f2: 92, g: 0.038 * k, a: 0.9, hold: 0.3, d: 1.4, filt: bp(500, 0.9), pan: -0.6 * w, pdrift: 1.2 * w }); },
  hauler(A, k){ const w = Math.random() < 0.5 ? -1 : 1; A({ src: 'noise', color: 'brown', g: 0.12 * k, a: 1.8, hold: 1, d: 2.6, filt: lo(210, 130), pan: -0.4 * w, pdrift: 0.8 * w }); A({ type: 'sawtooth', f: 47, f2: 41, g: 0.021 * k, a: 1.8, hold: 1, d: 2.4, filt: lo(260), trem: { r: 6.5, d: 0.35, type: 'sine' }, pan: -0.4 * w, pdrift: 0.8 * w }); },
  patrol(A, k){ const w = Math.random() < 0.5 ? -1 : 1; A({ src: 'noise', color: 'pink', g: 0.126 * k, a: 1.4, hold: 0.5, d: 2, filt: bp(760, 1.4, 400), pan: -0.7 * w, pdrift: 1.4 * w }); A({ type: 'sawtooth', f: 196, f2: 150, g: 0.025 * k, a: 1.3, hold: 0.5, d: 1.8, filt: bp(620, 1.2), trem: { r: 17, d: 0.4, type: 'sine' }, pan: -0.7 * w, pdrift: 1.4 * w }); },

  /* ---------- the dark side ---------- */
  whisper(A, k){ const w = Math.random() < 0.5 ? -1 : 1; A({ src: 'noise', color: 'whisper', g: 0.05 * k, a: 0.8, hold: 0.6, d: 1.4, filt: hi(500), pan: -0.6 * w, pdrift: 1.2 * w }); },
  // the thing under the floor turning over in its sleep
  pulse(A, k){ A({ type: 'sine', f: 46, f2: 36, g: 0.057 * k, a: 0.12, d: 1.5 }); A({ at: 0.5, type: 'sine', f: 43, f2: 34, g: 0.035 * k, a: 0.12, d: 1.6 }); },
};

const none = () => {};
/* play one: where it is (`at`: spec fields every voice of it gets, a pan or a position) and how loud */
export function call(name, at, k = 1){ (CALLS[name] || none)(o => play({ bus: 'amb', pri: 0, ...at, ...o }), k); }
