// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A CHILD HUMMING to herself, under her breath, somewhere you can't see yet (game/roll-call.js): one voice, a little
// unsteady, near enough to walk toward. The tune is data (data/roll-call.js hum).
import { play } from './engine.js';
import { caption } from './captions.js';

// once through the tune from `pos`; how long it takes (s)
export function humTune(pos, D){
  let at = 0; caption('hum', pos);
  for (const [n, d] of D.notes){
    const f = D.f * 2 ** (n / 12), o = { pos, far: D.near, verb: 0.7, at, a: 0.07, d: d * 1.05, jit: 0.006 };
    play({ ...o, f, g: D.g, vib: { r: 5.2, d: 16 }, pri: 2 });
    play({ ...o, f: f * 2, g: D.g * 0.16 });
    play({ ...o, src: 'noise', color: 'pink', g: D.g * 0.2, filt: { type: 'bandpass', f: f * 1.5, q: 2 } });
    at += d;
  }
  return at;
}
