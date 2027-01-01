// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT A FIGHT IN SPACE SOUNDS LIKE (flight/fight.js). Nothing here is placed from the hero, who is standing at the helm
   indoors: each sound out there is given where it is as e = { pan -1..1, g 0..1 }, worked out from the camera. */

import { play, tooSoon } from './engine.js';
import { G } from '../state.js';

const SHOT = { jedi: [1500, 320, 'sawtooth', 0.14], mando: [880, 150, 'square', 0.22], trooper: [1250, 240, 'sawtooth', 0.16] };
export const DF = {
  shot(){ const [f, f2, type, d] = SHOT[G.hero] || SHOT.jedi;
    play({ f, f2, d, g: 0.085, type, filt: { f: 5200, f2: 900 }, jit: 0.05 }); play({ f: f * 0.26, f2: 60, d: d * 0.9, g: 0.14, jit: 0.05 }); play({ src: 'noise', color: 'white', d: 0.05, g: 0.05, filt: { type: 'highpass', f: 2600 }, pri: 0 }); },
  foeShot(e){ if (e.g < 0.04 || tooSoon('df-foe', 0.04)) return; play({ f: 980, f2: 190, d: 0.2, g: 0.13 * e.g, type: 'sawtooth', filt: { f: 3400, f2: 700 }, pan: e.pan, jit: 0.07, pri: 0 }); },
  hit(){ play({ f: 2100, f2: 900, d: 0.07, g: 0.06, type: 'triangle', bus: 'cue', jit: 0.04 }); play({ src: 'noise', color: 'pink', d: 0.09, g: 0.09, filt: { type: 'bandpass', f: 1900, q: 1.2 } }); },
  kill(){ play({ f: 620, d: 0.1, g: 0.06, type: 'triangle', bus: 'cue' }); play({ f: 930, d: 0.2, g: 0.06, type: 'triangle', at: 0.07, bus: 'cue' }); },
  blast(e, k = 1){ const g = 0.3 + 0.7 * e.g;
    play({ src: 'noise', color: 'brown', d: 1.5 * k, g: 0.55 * g, filt: { f: 2600 * (0.3 + 0.7 * e.g), f2: 70 }, drive: 0.35, verb: 0.25, pan: e.pan, pri: 2 }); play({ f: 105, f2: 26, d: 1.0 * k, g: 0.42 * g, panK: 0.3, pan: e.pan, pri: 2 });
    play({ src: 'noise', color: 'pink', d: 0.4, g: 0.22 * e.g, filt: { f: 5200, f2: 500 }, pan: e.pan }); },
  /* the TIE's howl, as one goes by */
  howl(e){ if (tooSoon('df-howl', 0.5)) return; const g = Math.max(0.25, e.g), by = { pan: e.pan, pdrift: e.pan > 0 ? -1.1 : 1.1 };
    play({ f: 640, f2: 270, a: 0.28, d: 1.0, g: 0.14 * g, type: 'sawtooth', filt: { type: 'bandpass', f: 1500, f2: 620, q: 1.6 }, trem: { r: 43, d: 0.55 }, drive: 0.5, ...by, pri: 2 });
    play({ f: 957, f2: 390, a: 0.24, d: 0.95, g: 0.09 * g, type: 'sawtooth', filt: { type: 'bandpass', f: 2100, f2: 800, q: 2.2 }, vib: { r: 17, d: 60 }, ...by });
    play({ src: 'noise', color: 'pink', a: 0.3, d: 0.9, g: 0.16 * g, filt: { type: 'bandpass', f: 1300, f2: 420, q: 0.8 }, ...by }); },
  whiz(e){ if (tooSoon('df-whiz', 0.09)) return; play({ src: 'noise', color: 'white', a: 0.03, d: 0.16, g: 0.1, filt: { type: 'bandpass', f: 3600, f2: 900, q: 2.5 }, pan: e.pan, pdrift: -e.pan }); },
  shield(){ play({ f: 420, f2: 170, d: 0.3, g: 0.14, type: 'triangle', fm: { r: 2.4, i: 2 }, pri: 2 }); play({ src: 'noise', color: 'pink', d: 0.2, g: 0.14, filt: { type: 'bandpass', f: 1700, f2: 600 } }); },
  hurt(){ play({ src: 'noise', color: 'brown', d: 0.45, g: 0.5, filt: { f: 1500, f2: 110 }, drive: 0.4, pri: 2 }); play({ f: 92, f2: 38, d: 0.35, g: 0.34, pri: 2 }); play({ f: 1900, f2: 1100, d: 0.12, g: 0.05, type: 'square', filt: { f: 3000 } }); },
  bare(){ play({ f: 880, f2: 220, d: 0.5, g: 0.1, type: 'sawtooth', filt: { f: 2400, f2: 400 }, bus: 'cue', pri: 2 }); },   // the shield is gone
  low(){ for (const at of [0, 0.16]) play({ f: 740, d: 0.1, g: 0.05, type: 'square', filt: { f: 1800 }, at, bus: 'cue' }); },
  hot(){ play({ f: 300, f2: 150, d: 0.35, g: 0.1, type: 'sawtooth', filt: { f: 1400, f2: 300 }, pri: 2 }); play({ src: 'noise', color: 'white', a: 0.05, d: 0.9, g: 0.06, filt: { type: 'highpass', f: 2800 } }); },   // the guns lock
  cool(){ play({ f: 520, f2: 780, d: 0.12, g: 0.05, type: 'triangle', bus: 'cue' }); },
  pick(){ play({ f: 1180, d: 0.06, g: 0.045, type: 'triangle', bus: 'cue' }); },
  wave(){ play({ f: 330, d: 0.24, g: 0.07, type: 'triangle', bus: 'cue' }); play({ f: 440, d: 0.34, g: 0.07, type: 'triangle', at: 0.17, bus: 'cue' }); },
  won(){ [392, 523, 659].forEach((f, i) => play({ f, d: 0.5, g: 0.07, type: 'triangle', at: i * 0.13, bus: 'cue' })); },
};
