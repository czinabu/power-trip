// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT FLYING SOUNDS LIKE (flight/flight.js): your own ship's drive from inside her, the boost, the hyperdrive winding up,
   the jump and the tunnel. The held voices are steered every frame; the rest are one-shots. */

import { loop, play } from './engine.js';

let V = null, n = 0;
export function flightSound(k){
  if (!V || !V.drive){   // (built once the audio is awake; the voices are kept, and cost nothing turned down)
    V = { drive: loop({ base: 52, filt: { type: 'lowpass', f: 300, q: 0.8 }, layers: [{ type: 'sawtooth', f: 52, g: 0.5 }, { type: 'sawtooth', f: 52, det: 9, g: 0.45 }, { type: 'sine', f: 26, g: 0.8 }, { noise: 'brown', g: 0.7, bend: true }], lfo: { r: 0.4, d: 26 } }),
      burn: loop({ base: 90, filt: { type: 'bandpass', f: 700, q: 0.6 }, layers: [{ noise: 'pink', g: 1, bend: true }] }),
      wind: loop({ base: 110, filt: { type: 'lowpass', f: 900, q: 2 }, layers: [{ type: 'sawtooth', f: 110, g: 0.4 }, { type: 'triangle', f: 165, g: 0.6 }, { type: 'sine', f: 220, g: 0.5 }] }),
      deep: loop({ base: 40, filt: { type: 'lowpass', f: 420, q: 0.7 }, layers: [{ noise: 'brown', g: 1.2 }, { type: 'sine', f: 40, g: 0.6 }, { type: 'sine', f: 61, g: 0.3 }], lfo: { r: 0.23, d: 160 } }) };
    if (!V.drive) return;
  }
  n = k.speed;
  V.drive.set(k.on ? 0.035 + 0.05 * Math.min(1, n) + 0.02 * k.push : 0, 190 + 420 * n + 260 * k.push, 40 + 34 * n + 8 * k.push, 0.12);
  V.burn.set(k.on ? 0.012 * n + 0.075 * k.boost : 0, 520 + 900 * k.boost + 300 * n, 80 + 40 * n, 0.09);
  V.wind.set(k.on ? 0.05 * k.spool : 0, 500 + 2600 * k.spool * k.spool, 90 + 330 * k.spool * k.spool, 0.05);
  V.deep.set(k.on ? 0.13 * k.tunnel : 0, 380 + 200 * k.tunnel, 40, 0.15);
}
export const FS = {
  set(){ play({ f: 660, d: 0.16, g: 0.05, type: 'triangle', bus: 'cue' }); play({ f: 990, d: 0.22, g: 0.045, type: 'triangle', at: 0.09, bus: 'cue' }); },   // the course is lined up
  no(){ play({ f: 190, f2: 140, d: 0.16, g: 0.06, type: 'square', filt: { f: 900 }, bus: 'cue' }); },
  punch(){
    play({ src: 'noise', color: 'brown', a: 0.01, d: 1.6, g: 0.42, filt: { f: 1600, f2: 90 }, verb: 0.3, pri: 2 });
    play({ f: 130, f2: 28, d: 1.3, g: 0.4, pri: 2 });
    play({ f: 300, f2: 2400, ft: 0.28, d: 0.42, g: 0.07, type: 'sawtooth', filt: { f: 700, f2: 5200, t: 0.3 }, pri: 2 });
  },
  arrive(){
    play({ src: 'noise', color: 'pink', a: 0.02, d: 0.9, g: 0.22, filt: { f: 4200, f2: 160 }, verb: 0.3, pri: 2 });
    play({ f: 96, f2: 34, d: 0.9, g: 0.36, pri: 2 });
  },
  lift(){   // the engines take her weight
    play({ src: 'noise', color: 'brown', a: 0.5, d: 3.2, g: 0.4, filt: { f: 240, f2: 1100 }, verb: 0.3, pri: 2 });
    play({ f: 34, f2: 58, d: 2.6, a: 0.3, g: 0.3, pri: 2 });
  },
  touch(){   // her feet on the pad, and the weight coming onto them
    play({ src: 'noise', color: 'brown', d: 0.5, g: 0.34, filt: { f: 700, f2: 90 }, verb: 0.25, pri: 2 }); play({ f: 62, f2: 34, d: 0.45, g: 0.3, pri: 2 });
    play({ src: 'noise', color: 'pink', a: 0.08, d: 1.3, g: 0.12, at: 0.35, filt: { f: 2600, f2: 500 }, verb: 0.3 });   // (the steam let go)
  },
  cloud(){ play({ src: 'noise', color: 'pink', a: 0.25, d: 1.5, g: 0.26, filt: { f: 700, f2: 3200 }, verb: 0.35, pri: 2 }); },
  bump(){ play({ src: 'noise', color: 'brown', d: 0.35, g: 0.34, filt: { f: 900, f2: 120 }, pri: 2 }); play({ f: 82, f2: 40, d: 0.3, g: 0.26, pri: 2 }); },
};
