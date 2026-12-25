// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WARNINGS: every sound that says "this is about to hit you". They play on their own bus (audio/engine.js), so nothing
// muffles or dips them, and the score and the rest of the fight step back under them for a split second (focus): a big
// fight used to bury them. Each is placed where the danger is and carries further than other sounds; one from behind the
// camera comes through a little louder, since you can't see it coming.
//   windup   a melee foe commits to a swing: a rising draw, voiced by what it's swinging
//   tell     the three shared tells (fx/tells.js TELLS): parry a rising edge, dodge a falling two-note alarm, area a low drop
//   aim      a marksman's shot charging (a held loop, audio/director.js) and locking on
//   pin, fuse, order, lineLock   a grenadier's pin, a running bomb or a landed grenade, an officer's whistle, a lancer's line
//   rankUp, count   a battle droid rank levelling its rifles, and the note of the one whose turn it is to fire
//   gunOn    a gun nest has swung round onto you
//   incoming, mine   a shell on its way down, a mine under a boot (game/twists/kit.js, fx/strikes.js)
//   drawNow  the instant to draw, in a quick-draw (game/twists/draw.js)
//   nearMiss a bolt cracking past your ear (after the fact, so it's an effect like any other, not a warning)
// `you`: the attack is meant for this browser's hero. One meant for a squadmate or a co-op partner plays quietly with the
// rest of the fight, and moves nothing out of its way.

import { play, place, tooSoon, focus } from './engine.js';
import { caption } from './captions.js';
import { clamp, rand } from '../utils.js';

const WARN = {
  reach: 26,        // metres past the first five to half a warning's level (other sounds: 11)
  behind: 1.3,      // a warning from behind the camera, louder by this
  others: 0.3,      // an attack meant for someone else, by this
};

/* a set of layers for one warning at `pos`: call the result with each layer's spec */
function cue(pos, you){
  const P = you && pos ? place(pos) : null, k = you ? (P && P.back ? WARN.behind : 1) : WARN.others;
  return o => play({ ...o, pos, g: o.g * k, reach: you ? WARN.reach : undefined, bus: you ? 'cue' : 'sfx', pri: you ? 2 : 0 });
}

/* ---------- a melee foe's wind-up ---------- */
const DRAW = {
  // a blade, a baton, a pike: steel drawn back, up into its ready note
  blade(C){
    C({ type: 'sawtooth', f: 320, f2: 1500, g: 0.2, a: 0.03, d: 0.24, drive: 0.2, filt: { type: 'bandpass', f: 1500, f2: 2800, q: 1.2 }, verb: 0.1 });
    C({ src: 'noise', color: 'pink', g: 0.12, a: 0.1, d: 0.14, filt: { type: 'bandpass', f: 1400, f2: 3600, q: 1.4 } });
  },
  // an electrostaff: the arcs at its ends spitting up as it comes round
  staff(C){
    C({ type: 'square', f: 130, f2: 235, g: 0.31, a: 0.03, d: 0.26, filt: { type: 'bandpass', f: 1500, f2: 2700, q: 0.9 }, trem: { r: 38, d: 0.9, type: 'square' } });
    C({ src: 'noise', g: 0.17, a: 0.05, d: 0.2, filt: { type: 'bandpass', f: 2400, f2: 4200, q: 1.2 }, trem: { r: 53, d: 1, type: 'square' } });
  },
  // a lightsaber: its hum gathering as it's drawn back
  saber(C){
    C({ type: 'sawtooth', f: 96, f2: 188, g: 0.27, a: 0.05, d: 0.26, drive: 0.4, filt: { type: 'bandpass', f: 600, f2: 2300, q: 1 }, verb: 0.1 });
    C({ src: 'noise', color: 'pink', g: 0.08, a: 0.1, d: 0.16, filt: { type: 'bandpass', f: 1500, f2: 3400, q: 1.6 } });
  },
  // a brute's maul, a boss's overhead: a growl hauled up off the floor
  heavy(C){
    C({ type: 'sawtooth', f: 70, f2: 112, g: 0.12, a: 0.04, d: 0.32, drive: 0.5, filt: { type: 'lowpass', f: 900 } });
    C({ type: 'sawtooth', f: 141, f2: 236, g: 0.2, a: 0.05, d: 0.32, drive: 0.6, filt: { type: 'bandpass', f: 700, f2: 1700, q: 0.9 }, verb: 0.12 });
    C({ src: 'noise', color: 'brown', g: 0.1, a: 0.06, d: 0.26, filt: { type: 'lowpass', f: 700 } });
  },
};
// kind: 'blade' (default) | 'staff' | 'saber'
export function windup(pos, heavy, { you = true, kind } = {}){
  if (you) caption('windup', pos);
  if (tooSoon(you ? 'wind' : 'windX', 0.05)) return;
  if (you) focus(heavy ? 0.45 : 0.4, 0.18);
  (heavy ? DRAW.heavy : DRAW[kind] || DRAW.blade)(cue(pos, you));
}

/* ---------- the shared tells ---------- */
const TELL = {
  parry(C){   // a thrust: a bright edge sliding up, clean enough to cut through anything
    C({ src: 'noise', g: 0.12, a: 0.0008, d: 0.022, filt: { type: 'highpass', f: 3400 } });
    C({ type: 'sawtooth', f: 1300, f2: 2900, ft: 0.2, g: 0.165, a: 0.006, d: 0.24, filt: { type: 'bandpass', f: 1700, f2: 3200, q: 1 }, verb: 0.12 });
    C({ type: 'sine', f: 1300, f2: 2900, ft: 0.2, g: 0.055, a: 0.006, d: 0.22 });
  },
  dodge(C){   // unblockable: two notes falling, hard and sour
    for (const [f, at, d] of [[640, 0, 0.1], [440, 0.1, 0.2]]){
      C({ at, type: 'square', f, f2: f * 0.8, g: 0.12, a: 0.004, d, filt: { type: 'lowpass', f: 3400 }, verb: 0.08 });
      C({ at, type: 'sawtooth', f: f * 2.83, f2: f * 2.2, g: 0.055, a: 0.004, d, filt: { type: 'bandpass', f: 2200, q: 0.8 } });
    }
    C({ type: 'sine', f: 130, f2: 58, g: 0.12, a: 0.004, d: 0.26 });
  },
  area(C){   // a blast or a zone: a low note dropping onto the ground it marks
    C({ type: 'sine', f: 330, f2: 196, g: 0.1, a: 0.006, d: 0.36, verb: 0.2 });
    C({ type: 'triangle', f: 990, f2: 590, g: 0.055, a: 0.006, d: 0.26 });
    C({ type: 'sawtooth', f: 165, f2: 98, g: 0.07, a: 0.01, d: 0.3, filt: { type: 'lowpass', f: 1300, f2: 500 } });
  },
};
const TELL_DIP = { parry: [0.5, 0.2], dodge: [0.5, 0.28], area: [0.35, 0.2] };
export function tell(kind, pos, you = true){
  if (!TELL[kind] || tooSoon((you ? 'tell' : 'tellX') + kind, 0.09)) return;
  if (you) focus(...TELL_DIP[kind]);
  TELL[kind](cue(pos, you));
}

/* ---------- the smaller ones ---------- */
// a marksman's beam turns white: it's about to fire
export function aimLock(pos, you = true){
  if (tooSoon(you ? 'alock' : 'alockX', 0.1)) return;
  const C = cue(pos, you);
  if (you) focus(0.45, 0.14);
  for (const at of [0, 0.07]) C({ at, type: 'square', f: 2350, g: 0.13, a: 0.002, d: 0.05, filt: { type: 'lowpass', f: 6000 }, jit: 0 });
}
// a grenadier's pin: a sharp double click at its hand, before the throw
export function pin(pos, you = true){
  const C = cue(pos, you);
  for (const [at, f] of [[0, 2200], [0.075, 2750]]){
    C({ at, src: 'noise', g: 0.2, a: 0.0006, d: 0.014, filt: { type: 'highpass', f: 2600 } });
    C({ at, type: 'square', f, f2: f * 0.85, g: 0.1, a: 0.001, d: 0.032, filt: { type: 'lowpass', f: 7000 } });
  }
}
// a saboteur running at you, armed, or a grenade at your feet: `burn` 0..1 is how far the fuse has gone (whoever holds it
// calls this quicker as it does: enemies/ai.js, enemies/grenades.js)
export function fuse(pos, burn, you = true){
  const C = cue(pos, you), f = 1300 + burn * 1100;
  C({ type: 'square', f, f2: f * 0.96, g: 0.1 + burn * 0.03, a: 0.002, d: 0.055, filt: { type: 'lowpass', f: 7000 }, jit: 0.005 });
  C({ type: 'sine', f: f * 0.5, g: 0.06, a: 0.002, d: 0.05, jit: 0.005 });
}
// an officer's whistle: a volley or a flank is about to be called (enemies/tactics.js)
export function order(pos){
  const C = cue(pos, true);
  focus(0.25, 0.25);
  for (const [at, f, f2, d] of [[0, 1250, 1600, 0.11], [0.13, 1600, 1220, 0.18]]){
    C({ at, type: 'triangle', f, f2, g: 0.13, a: 0.008, d, verb: 0.2, jit: 0.005 });
    C({ at, src: 'noise', g: 0.05, a: 0.008, d, filt: { type: 'bandpass', f: f * 1.5, q: 5 } });   // the breath through it
  }
}
// a lancer's line stops following you: it comes down that line now
export function lineLock(pos, you = true){
  cue(pos, you)({ type: 'sawtooth', f: 1700, f2: 2500, g: 0.3, a: 0.004, d: 0.14, filt: { type: 'bandpass', f: 2300, q: 0.8 } });
}

// a battle droid rank (enemies/ways/drill.js): its rifles come up together, one hard clack...
export function rankUp(pos, you = true){
  if (tooSoon(you ? 'rank' : 'rankX', 0.2)) return;
  const C = cue(pos, you);
  if (you) focus(0.3, 0.2);
  for (const at of [0, 0.06]){
    C({ at, src: 'noise', g: 0.16, a: 0.0008, d: 0.03, filt: { type: 'bandpass', f: 2100, q: 0.9 }, drive: 0.4 });
    C({ at, type: 'square', f: 240, f2: 120, g: 0.12, a: 0.002, d: 0.08, filt: { type: 'lowpass', f: 2400 }, jit: 0.005 });
  }
}
// ...then a note as each one's turn comes, a step higher every time (n: 1, 2, 3...). It sounds from the droid about to fire
export function count(pos, n, you = true){
  const C = cue(pos, you), f = 520 + 70 * n;
  if (you) focus(0.25, 0.1);
  C({ type: 'square', f, g: 0.12, a: 0.002, d: 0.09, filt: { type: 'lowpass', f: 5200 }, jit: 0 });
  C({ type: 'sine', f: f * 2, g: 0.055, a: 0.002, d: 0.07, jit: 0 });
}
// a gun nest (enemies/line.js) has come round onto you: its ring stops with a clank, and the barrels wind up for `secs`
export function gunOn(pos, secs = 0.7, you = true){
  if (tooSoon(you ? 'gun' : 'gunX', 0.3)) return;
  const C = cue(pos, you);
  if (you){ caption('gun', pos); focus(0.4, 0.3); }
  C({ src: 'noise', g: 0.24, a: 0.0008, d: 0.03, filt: { type: 'bandpass', f: 1500, q: 0.9 }, drive: 0.4 });
  C({ type: 'square', f: 200, f2: 98, g: 0.13, a: 0.002, d: 0.09, filt: { type: 'lowpass', f: 2200 }, jit: 0.005 });
  C({ at: 0.05, type: 'sawtooth', f: 260, f2: 980, g: 0.17, a: secs * 0.72, d: secs * 0.24, filt: { type: 'bandpass', f: 760, f2: 2300, q: 1 }, trem: { r: 26, d: 0.5, type: 'square' } });
}
// a shell on its way down to `pos`, `secs` off: it falls in pitch and climbs in level the whole way, and stops as it lands
export function incoming(pos, secs, you = true){
  if (tooSoon(you ? 'inc' : 'incX', 0.07)) return;
  const C = cue(pos, you), T = clamp(secs, 0.25, 1.4), at = Math.max(0, secs - T), up = { a: T * 0.94, d: T * 0.06, ft: T, jit: 0.04 };
  if (you){ caption('incoming', pos); focus(0.3, Math.min(0.5, T)); }
  C({ ...up, at, type: 'sine', f: 2050, f2: 610, g: 0.11 });
  C({ ...up, at, type: 'sawtooth', f: 1025, f2: 305, g: 0.09, filt: { type: 'bandpass', f: 1500, f2: 600, q: 1.2 } });
  C({ ...up, at, src: 'noise', g: 0.2, filt: { type: 'bandpass', f: 2700, f2: 900, q: 1.4 } });
}
// a mine trodden on: the click under the boot, and the whine of it making up its mind
export function mine(pos, secs, you = true){
  const C = cue(pos, you);
  if (you){ caption('mine', pos); focus(0.45, secs); }
  C({ src: 'noise', g: 0.4, a: 0.0005, d: 0.012, filt: { type: 'highpass', f: 2100 } });
  C({ at: 0.035, src: 'noise', g: 0.5, a: 0.0005, d: 0.02, filt: { type: 'bandpass', f: 1300, q: 1.6 } });
  C({ at: 0.06, type: 'sawtooth', f: 480, f2: 2300, g: 0.2, a: secs * 0.7, d: secs * 0.2, filt: { type: 'bandpass', f: 800, f2: 2600, q: 1 } });
}
// DRAW: a hammer going back, and the air going tight
export function drawNow(pos){
  const C = cue(pos, true);
  focus(0.6, 0.35);
  for (const [at, f, g] of [[0, 2500, 0.5], [0.045, 1500, 0.6]]) C({ at, src: 'noise', g, a: 0.0006, d: 0.018, filt: { type: 'bandpass', f, q: 1.4 }, jit: 0 });
  C({ at: 0.045, type: 'sawtooth', f: 1180, f2: 1240, g: 0.24, a: 0.003, d: 0.26, filt: { type: 'bandpass', f: 2100, q: 0.9 }, verb: 0.15, jit: 0 });
  C({ at: 0.045, type: 'sine', f: 590, g: 0.09, a: 0.003, d: 0.24, jit: 0 });
}

/* a bolt tearing past without hitting, at the moment it goes by: the snap of it, then the air closing behind it, falling
   in pitch and sliding off to the side it passed. The closer it came, the harder it cracks. */
export function nearMiss(pos){
  if (tooSoon('whiz', 0.07)) return;
  const P = place(pos), side = P && Math.abs(P.pan) > 0.02 ? Math.sign(P.pan) : Math.random() < 0.5 ? -1 : 1;
  const k = P ? clamp(1.3 - P.d / 3.2, 0.3, 1) : 1, V = o => play({ pan: side * 0.45, pdrift: side * 0.5, ...o, g: o.g * k });
  V({ src: 'noise', g: 0.4, a: 0.0005, d: 0.018, filt: { type: 'highpass', f: 2300 }, drive: 0.7, pri: 2 });
  V({ type: 'sawtooth', f: rand(1750, 2150), f2: 480, g: 0.25, a: 0.006, d: 0.17, filt: { type: 'bandpass', f: 2700, f2: 850, q: 1 }, verb: 0.14 });
  V({ src: 'noise', g: 0.22, a: 0.008, d: 0.2, filt: { type: 'bandpass', f: 3900, f2: 1000, q: 0.9 }, verb: 0.1 });
}
