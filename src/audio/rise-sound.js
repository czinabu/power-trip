// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RISE, HEARD (game/rise.js): the world falls away to a heartbeat; under it something low comes up as F is held, air first,
// then a tone with a fifth on it; and it all goes out at once. No drums: the only beat in it is his own heart.
import { AE, play, loop } from './engine.js';
import { shared } from '../state.js';

const HEARTS = { jedi: 55, mando: 49, trooper: 46 };
let L = null;
export function riseUp(k, dt, hero){   // every frame of the hold, k: how far up he is
  if (!AE.ready || !shared.AC) return;
  if (!L) L = { t: 0, air: loop({ base: 1, filt: { type: 'bandpass', f: 240, q: 0.9 }, verb: 0.4, layers: [{ noise: 'pink', g: 0.9, bend: true }] }),
    low: loop({ base: 55, filt: { type: 'lowpass', f: 160, q: 0.8 }, verb: 0.35, lfo: { r: 5.5, d: 30 }, layers: [{ type: 'sawtooth', f: 55, g: 0.5 }, { type: 'sawtooth', f: 55, det: 9, g: 0.5 }, { type: 'sine', f: 27.5, g: 1 }, { type: 'triangle', f: 82.4, g: 0.35 }] }) };
  L.air && L.air.set(0.02 + 0.17 * k * k, 240 + 2100 * k * k, 0.7 + 0.7 * k, 0.12);
  L.low && L.low.set(0.03 + 0.2 * k, 150 + 900 * k * k, HEARTS[hero] * (1 + 0.5 * k * k), 0.12);
  if ((L.t -= dt) <= 0){ L.t = 0.95 - 0.42 * k; heart(0.5 + 0.5 * k); }
}
function heart(k){ for (const [at, g] of [[0, 0.3], [0.17, 0.2]]) play({ at, bus: 'ui', type: 'sine', f: 58, f2: 34, g: g * k, a: 0.008, d: 0.17, pri: 2 }); }
export const heartOnce = heart;
export function riseOff(){ if (!L) return; for (const v of [L.air, L.low]) if (v) v.stop(); L = null; }
// the breath he takes with his head coming up
export function breathIn(){ play({ src: 'noise', color: 'pink', bus: 'ui', g: 0.05, a: 0.42, d: 0.12, filt: { type: 'bandpass', f: 700, f2: 1900, q: 1.6 } }); }
