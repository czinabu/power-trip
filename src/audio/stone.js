// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GREAT STONE GIVING WAY (boss/vexis-room.js): a pillar cracks, groans as it goes over, and comes down. `pos` places it.

import { play } from './engine.js';
import { hit } from './hits.js';

const N = o => play({ src: 'noise', ...o }), T = play;

export const STONE = {
  // it gives: a sharp report, then grit running down
  crack: (pos) => {
    N({ pos, g: 0.34, d: 0.07, filt: { type: 'bandpass', f: 1500, q: 0.8 }, drive: 0.5, verb: 0.35, pri: 2 });
    N({ pos, color: 'brown', g: 0.3, d: 0.22, filt: { type: 'lowpass', f: 900, f2: 200 }, drive: 0.4, pri: 2 });
    for (let i = 0; i < 4; i++) N({ pos, at: 0.09 + i * 0.07 + Math.random() * 0.03, g: 0.09, d: 0.05, filt: { type: 'bandpass', f: 900 + Math.random() * 1600, q: 2 } });
  },
  // it goes over: a long low groan under a rush of air, rising toward the crash
  groan: (pos, dur = 1) => {
    T({ pos, type: 'sawtooth', f: 46, f2: 74, g: 0.13, a: 0.12, hold: dur * 0.6, d: dur * 0.3, drive: 0.5, filt: { type: 'lowpass', f: 340 }, vib: { r: 7, d: 70 }, pri: 2 });
    N({ pos, color: 'brown', g: 0.26, a: dur * 0.8, d: 0.18, filt: { type: 'lowpass', f: 260, f2: 1100 }, pri: 2 });
  },
  // it lands: the weight of it, the slabs breaking, and stones still rolling after
  fall: (pos) => {
    T({ pos, type: 'sine', f: 62, f2: 19, g: 0.46, d: 1.0, pri: 2 });
    N({ pos, color: 'brown', g: 0.5, d: 0.9, filt: { type: 'lowpass', f: 1700, f2: 90 }, drive: 0.5, verb: 0.5, pri: 2 });
    N({ pos, g: 0.17, at: 0.03, d: 0.4, filt: { type: 'bandpass', f: 850, q: 0.8 }, pri: 2 });
    hit('rubble', 'stone', { pos, at: 0.06, k: 1.4, rate: 0.7, verb: 0.2 }); hit('rubble', 'stone', { pos, at: 0.5, k: 0.8, rate: 0.85 });
  },
  // one coming up out of the floor, `dur` s of grinding
  grind: (pos, dur = 1.4) => {
    N({ pos, color: 'brown', g: 0.24, a: 0.15, hold: dur * 0.7, d: 0.3, filt: { type: 'lowpass', f: 420 }, drive: 0.4, pri: 2 });
    N({ pos, g: 0.06, a: 0.2, hold: dur * 0.6, d: 0.3, filt: { type: 'bandpass', f: 620, q: 1.2 } });
  },
};
