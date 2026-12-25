// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BEASTS' VOICES, feet and blows (S.beast). Each voice is a throat, not a recording: two reeds a hair apart, rattled by a
// slow flutter, through the two bands that make a mouth open or shut. The hound's is small and quick, the greathorn's comes up
// from the ground, the longarm's opens out as it stands up.
//
// SAYS[body][what](A, k): A(spec) is play() at the beast. A sound that means GET OUT OF THE WAY goes on the warnings' bus (cue).

import { play, tooSoon } from './engine.js';
import { rand } from '../utils.js';

const lo = (f, f2) => ({ type: 'lowpass', f, f2 }), bp = (f, q = 1, f2) => ({ type: 'bandpass', f, q, f2 }), hi = (f, f2) => ({ type: 'highpass', f, f2 });
/* a throat: f the reed (to f2), d how long, r the flutter a second, m the two bands of the mouth (and where they go), breath */
function throat(A, { at = 0, f, f2 = f, d, g, r = 27, depth = 0.7, m, m2 = m, breath = 0.35, a = 0.04, hold = 0, drive = 0.5, cue }){
  const o = { at, a, hold, d, drive, bus: cue ? 'cue' : 'sfx', pri: cue ? 2 : 1, jit: 0.04, reach: 14 };
  for (const [k, x] of [[1, 1], [1.013, 0.8]]) for (let i = 0; i < 2; i++)
    A({ ...o, type: 'sawtooth', f: f * k, f2: f2 * k, g: g * x * (i ? 0.6 : 1), filt: bp(m[i], i ? 2 : 1.3, m2[i]), trem: { r: r * rand(0.92, 1.08), d: depth, type: 'sine' } });
  A({ ...o, src: 'noise', color: 'pink', g: g * breath, filt: bp(m[1], 1, m2[1]), trem: { r, d: depth * 0.8, type: 'sine' } });
}
const thump = (A, f, f2, g, d, o) => A({ type: 'sine', f, f2, g, a: 0.003, d, pri: 1, reach: 16, ...o });
const grit = (A, g, d, f, o) => A({ src: 'noise', color: 'brown', g, a: 0.004, d, filt: lo(f, f * 0.4), reach: 14, ...o });
const swish = (A, g, d, f, f2) => A({ src: 'noise', color: 'pink', g, a: d * 0.4, d: d * 0.6, filt: bp(f, 0.8, f2) });

const HOUND = {
  growl: A => throat(A, { f: 92, f2: 104, d: 0.3, hold: 0.22, g: 0.2, r: 34, m: [520, 1300], m2: [600, 1500], cue: true }),
  leap: A => { throat(A, { f: 150, f2: 230, d: 0.22, g: 0.2, r: 41, m: [700, 1900], m2: [900, 2300], a: 0.01 }); swish(A, 0.1, 0.3, 700, 1500); },
  bite: A => { A({ src: 'noise', g: 0.16, a: 0.001, d: 0.022, filt: bp(1900, 1.4) }); thump(A, 210, 110, 0.12, 0.05); throat(A, { f: 170, f2: 130, d: 0.1, g: 0.12, r: 45, m: [800, 2000], a: 0.006 }); },
  hurt: A => throat(A, { f: 330, f2: 210, d: 0.14, g: 0.1, r: 60, depth: 0.3, m: [900, 2300], a: 0.008, breath: 0.2, drive: 0.2 }),
  yelp: A => { for (const [at, f] of [[0, 520], [0.15, 470]]) A({ at, type: 'triangle', f: f * 0.8, f2: f * 1.25, fc: 'lin', ft: 0.05, g: 0.1, a: 0.008, d: 0.12, filt: bp(1300, 1.2), jit: 0.06, reach: 14 }); },
  howl: A => { const f = rand(300, 340); A({ type: 'triangle', f: f * 0.8, f2: f * 1.3, fc: 'lin', ft: 0.35, g: 0.075, a: 0.16, hold: 0.5, d: 0.7, vib: { r: 5, d: 14 }, filt: bp(900, 0.9, 1400), reach: 26, far: 90, verb: 0.3 }); A({ src: 'noise', color: 'pink', g: 0.03, a: 0.2, hold: 0.4, d: 0.6, filt: bp(1300, 1.4), reach: 24 }); },
  die: A => { throat(A, { f: 260, f2: 90, d: 0.5, g: 0.13, r: 30, m: [800, 1900], m2: [420, 1000], a: 0.01, drive: 0.3 }); grit(A, 0.16, 0.22, 500, { at: 0.25 }); },
  calm: A => throat(A, { f: 84, f2: 72, d: 0.6, hold: 0.2, g: 0.08, r: 20, m: [380, 800], a: 0.1, drive: 0.2 }),
};
const HORN = {
  snort: A => { A({ src: 'noise', color: 'pink', g: 0.3, a: 0.02, hold: 0.08, d: 0.24, filt: bp(640, 0.9, 380), reach: 16 }); throat(A, { at: 0.06, f: 52, f2: 44, d: 0.4, g: 0.24, r: 19, m: [240, 620], cue: true }); },
  paw: A => { A({ src: 'noise', color: 'brown', g: 0.3, a: 0.03, d: 0.16, filt: bp(420, 0.8, 900), reach: 15, bus: 'cue' }); thump(A, 82, 48, 0.2, 0.12, { bus: 'cue' }); },
  charge: A => { throat(A, { f: 58, f2: 74, d: 0.7, hold: 0.35, g: 0.36, r: 23, m: [300, 820], m2: [420, 1100], a: 0.05, drive: 0.7, cue: true }); thump(A, 60, 34, 0.24, 0.5, { bus: 'cue' }); },
  step: A => { if (tooSoon('hornstep', 0.12)) return; thump(A, 66, 38, 0.12, 0.13); grit(A, 0.07, 0.09, 420); },
  gallop: A => { if (tooSoon('horngallop', 0.05)) return; thump(A, 74, 36, 0.24, 0.16); grit(A, 0.16, 0.12, 620); },
  swing: A => { swish(A, 0.22, 0.4, 300, 800); throat(A, { f: 66, f2: 82, d: 0.25, g: 0.2, r: 25, m: [330, 900], a: 0.02 }); },
  crash: A => { thump(A, 90, 26, 0.5, 0.5, { pri: 2 }); grit(A, 0.5, 0.6, 1600, { pri: 2, verb: 0.2 }); A({ src: 'noise', g: 0.2, a: 0.001, d: 0.05, filt: bp(900, 0.8) }); throat(A, { at: 0.12, f: 60, f2: 40, d: 0.6, g: 0.22, r: 16, m: [300, 700], m2: [200, 500] }); },
  hurt: A => throat(A, { f: 70, f2: 56, d: 0.25, g: 0.16, r: 24, m: [320, 820], a: 0.015 }),
  yelp: A => throat(A, { f: 92, f2: 64, d: 0.6, g: 0.26, r: 21, m: [480, 1200], m2: [300, 800], a: 0.02 }),
  die: A => { throat(A, { f: 66, f2: 28, d: 1.3, hold: 0.2, g: 0.3, r: 17, m: [340, 860], m2: [160, 420], a: 0.04 }); thump(A, 58, 24, 0.5, 0.6, { at: 0.55, pri: 2 }); grit(A, 0.35, 0.5, 700, { at: 0.55 }); },
  calm: A => throat(A, { f: 40, f2: 36, d: 0.9, hold: 0.3, g: 0.14, r: 11, m: [180, 420], a: 0.15, drive: 0.2 }),
};
const LONG = {
  growl: A => throat(A, { f: 74, f2: 86, d: 0.35, hold: 0.25, g: 0.26, r: 29, m: [380, 1050], m2: [460, 1250], cue: true }),
  roar: A => { throat(A, { f: 86, f2: 118, d: 0.7, hold: 0.5, g: 0.36, r: 33, m: [420, 1100], m2: [820, 1900], a: 0.12, drive: 0.8, cue: true }); A({ type: 'sine', f: 62, f2: 48, g: 0.16, a: 0.12, hold: 0.4, d: 0.6, reach: 20 }); },
  swing: A => { swish(A, 0.24, 0.36, 420, 1200); throat(A, { f: 110, f2: 90, d: 0.16, g: 0.16, r: 34, m: [560, 1400], a: 0.015 }); },
  slam: A => { thump(A, 78, 25, 0.5, 0.45, { pri: 2 }); grit(A, 0.42, 0.5, 1200, { pri: 2, verb: 0.15 }); },
  step: A => { if (tooSoon('longstep', 0.12)) return; thump(A, 84, 48, 0.09, 0.1); grit(A, 0.05, 0.08, 500); },
  gallop: A => { if (tooSoon('longgallop', 0.08)) return; thump(A, 86, 44, 0.16, 0.13); grit(A, 0.1, 0.1, 640); },
  hurt: A => throat(A, { f: 104, f2: 78, d: 0.22, g: 0.15, r: 32, m: [520, 1300], a: 0.012 }),
  yelp: A => throat(A, { f: 150, f2: 96, d: 0.5, g: 0.2, r: 30, m: [700, 1700], m2: [420, 1100], a: 0.015 }),
  die: A => { throat(A, { f: 100, f2: 40, d: 1, hold: 0.15, g: 0.26, r: 22, m: [560, 1400], m2: [220, 600], a: 0.03 }); thump(A, 64, 28, 0.36, 0.5, { at: 0.5, pri: 2 }); grit(A, 0.24, 0.4, 700, { at: 0.5 }); },
  calm: A => throat(A, { f: 58, f2: 50, d: 0.8, hold: 0.2, g: 0.12, r: 14, m: [260, 600], a: 0.12, drive: 0.2 }),
};
export const SAYS = { hound: HOUND, horn: HORN, longarm: LONG };
const OFTEN = { hurt: 0.16, growl: 0.2, howl: 1 };
/* e: the beast (or anything with its row and a group) */
export function beastSound(e, what){
  const f = (SAYS[e.t.body] || {})[what]; if (!f || (OFTEN[what] && tooSoon('beast ' + e.t.body + what, OFTEN[what]))) return;
  const p = e.group.position, pos = { x: p.x, y: p.y + (e.t.tall || 1.5) * 0.6, z: p.z };
  f(s => play({ pos, ...s }));
}
