// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LIGHTS GOING OUT (boss/vexis-dark.js): the lamps stutter on their last power, and the room drops into silence.

import { play } from './engine.js';

const N = o => play({ src: 'noise', ...o }), T = play;

export const DREAD = {
  // the lamps: a tired hum that sags twice and dies, `dur` s from start to dark
  gutter: (dur = 1.2) => {
    for (const [at, f, g] of [[0, 118, 0.07], [dur * 0.34, 104, 0.06], [dur * 0.66, 88, 0.06]]) T({ type: 'sawtooth', at, f, f2: f * 0.42, g, d: dur * 0.3, filt: { type: 'lowpass', f: 900, f2: 180 }, pri: 2 });
    for (let i = 0; i < 5; i++) N({ at: dur * (0.1 + i * 0.17) + Math.random() * 0.04, g: 0.05, d: 0.03, filt: { type: 'highpass', f: 2600 } });
    // ...and out: the thump of it, and the air going still
    T({ at: dur * 0.94, type: 'sine', f: 58, f2: 24, g: 0.32, d: 1.1, pri: 2 });
    N({ at: dur * 0.94, color: 'brown', g: 0.16, d: 1.4, filt: { type: 'lowpass', f: 420, f2: 60 }, pri: 2 });
  },
  // his last storm gathering between his hands: a whine that climbs, `dur` s of it, and the crackle under it
  gather: (pos, dur = 1.5) => {
    T({ pos, type: 'sawtooth', f: 70, f2: 420, g: 0.12, a: dur * 0.7, hold: dur * 0.2, d: 0.15, drive: 0.4, filt: { type: 'lowpass', f: 500, f2: 2600 }, vib: { r: 19, d: 90 }, pri: 2 });
    N({ pos, g: 0.13, a: dur * 0.8, hold: dur * 0.1, d: 0.12, filt: { type: 'bandpass', f: 1200, f2: 3400, q: 0.9 }, pri: 2 });
    for (let i = 0; i < 9; i++) N({ pos, at: dur * (0.15 + i * 0.09) + Math.random() * 0.05, g: 0.05 + i * 0.012, d: 0.03, filt: { type: 'highpass', f: 3000 } });
  },
  // ...and it goes back into him: the crack of it, and a long low fall under it
  back: (pos) => {
    N({ pos, g: 0.4, d: 0.09, filt: { type: 'highpass', f: 1600 }, drive: 0.6, verb: 0.5, pri: 2 });
    T({ pos, type: 'sawtooth', f: 520, f2: 46, g: 0.2, d: 1.0, drive: 0.5, filt: { type: 'lowpass', f: 3000, f2: 200 }, pri: 2 });
    T({ pos, type: 'sine', f: 80, f2: 24, g: 0.4, d: 1.2, pri: 2 });
  },
};
