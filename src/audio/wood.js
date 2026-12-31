// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WOODEN SABERS, the sound (the switch: game/wood.js): what a practice blade makes in place of every sound in audio/saber.js. No hum,
// no hiss, no blaster "pyew": two sticks of hard wood knocking together, the air one moves, and the thump of it on a robe
// or a plate. saber.js hands over to these, so whoever plays a blade's sound need not know what it is made of.

import { AE, play, tooSoon, duck } from './engine.js';
import { bank } from './bank.js';
import { WOOD_CLASH_SR, woodEchoProfile } from './wood-clash-take.js';
import { spaceInfo } from './space.js';
import { hit } from './hits.js';
import { rand } from '../utils.js';

const C = (o) => play(Object.assign({ bus: 'clash' }, o));
const N = (o) => C(Object.assign({ src: 'noise' }, o));

/* THE KNOCK of hardwood on hardwood: a dry click, the stick's own few notes (a free bar's, so not a chord) dying in a few hundredths of a
   second, and a little weight under it. p: pitch · k: how hard */
const BAR = [[1, 0.15, 0.062], [2.76, 0.1, 0.034], [5.4, 0.045, 0.018]];
function knock(pos, k, p = 1, at = 0){
  const f = rand(470, 560) * p;
  N({ pos, at, g: 0.2 * k, a: 0.0004, d: 0.009, filt: { type: 'bandpass', f: rand(2300, 3100), q: 0.9 }, pri: 2 });
  for (const [m, g, d] of BAR) C({ pos, at, type: 'sine', f: f * m, f2: f * m * 0.985, g: g * k, a: 0.0005, d: d * rand(0.85, 1.2), pri: m === 1 ? 2 : 1 });
  // the other stick, a shade off the first
  C({ pos, at: at + 0.002, type: 'triangle', f: f * 1.31, g: 0.07 * k, a: 0.0005, d: 0.04 });
  C({ pos, at, type: 'sine', f: 190 * p, f2: 95, ft: 0.05, g: 0.16 * k, a: 0.001, d: 0.07, panK: 0.3, pri: 1 });
}
// Blade-on-blade only. A banked take is one voice per contact, with six natural variations per strength.
// The old knock stays for hand, body and wall sounds, so sparring contacts are distinct from those.
const CLASH_TAKES = bank('wood', WOOD_CLASH_SR, () => 6);
const knockOf = (hard, spec) => CLASH_TAKES.play(hard ? 'hard' : 'tap', [hard], { bus: 'clash', jit: 0.025, ...spec });
/* have them ready (audio/director.js, while there is wood in anybody's hand) */
let warmed = false;
export function warmWood(){ if (warmed) return; warmed = true; CLASH_TAKES.want([['tap', [false]], ['hard', [true]]]); }
export function clash(pos, big, v, ring = 1){
  if (!AE.ready) return;
  const k = (big ? 1.32 : 1) * rand(0.92, 1.07);
  // Forms retain a little colour, but a wooden rod does not slide into an electronic, high-pitched ring as posture rises.
  const p = (big ? 0.95 : 1) * (0.8 + 0.2 * v.ring) * Math.max(0.92, Math.min(1.12, ring)) * rand(0.97, 1.04);
  if (!tooSoon('clashduck', 0.12)) duck(big ? 0.25 : 0.14, big ? 0.07 : 0.03);
  const woodEcho = woodEchoProfile(spaceInfo(), AE.wet);
  knockOf(!!big, { pos, g: 0.53 * k, rate: p, pri: 2, woodEcho });
  // A hard bind sometimes rebounds. A restrained, quieter second tap, not a compulsory double strike on every hit.
  if (big && !tooSoon('woodbody', 0.04) && Math.random() < 0.45)
    knockOf(false, { pos, at: rand(0.028, 0.042), g: 0.095 * k, rate: p * 1.07, pri: 1, woodEcho });
}
// it lands on a body: a thwack
export function cut(pos, big, stuff){
  const k = (big ? 1.3 : 1) * rand(0.9, 1.06);
  if (!tooSoon('cutduck', 0.12)) duck(big ? 0.18 : 0.08, big ? 0.05 : 0.02);
  hit('blunt', stuff || 'robe', { pos, bus: 'clash', k: 1.1 * k, rate: big ? 0.9 : 1.05, pri: 2 });
  knock(pos, 0.42 * k, big ? 0.72 : 0.82);
  C({ pos, type: 'sine', f: 150, f2: 58, ft: 0.06, g: 0.15 * k, a: 0.001, d: 0.09, panK: 0.3 });
}
// the air it moves: a stick has a thin, quick whistle to it
export function swing(p, len, o = {}){
  const at = o.at || 0, d = 0.2 * len * rand(0.9, 1.12), g = (o.g ?? 1) * (o.air ?? 1), mid = d * 0.5;
  const A = (x) => play(Object.assign({ src: 'noise', bus: 'saber', pos: o.pos, at }, x));
  A({ color: 'pink', g: 0.17 * g, a: mid, d: d * 0.75, filt: { type: 'bandpass', f: 420 * p, f2: 1500 * p, q: 1.5, t: mid } });
  A({ g: 0.035 * g, a: mid, d: d * 0.5, filt: { type: 'bandpass', f: 1500 * p, f2: 2900 * p, q: 5, t: mid } });
}
// taken up, or put away: a hand closing on wood, and wood sliding on cloth
export function draw(pos, out, at = 0){
  const f = out ? [700, 1900] : [1700, 600];
  play({ src: 'noise', color: 'pink', bus: 'saber', pos, at, g: 0.06, a: 0.05, d: 0.13, filt: { type: 'bandpass', f: f[0], f2: f[1], q: 1.2, t: 0.16 } });
  knock(pos, 0.2, out ? 0.9 : 0.75, at + (out ? 0.02 : 0.16));
}
// against a wall or a post (stuff: what it is made of)
export function wall(pos, first, stuff){
  if (!first){ if (!tooSoon('woodrub', 0.2)) hit('scrape', stuff || 'stone', { pos, bus: 'saber', k: 0.4, pri: 0 }); return; }
  knock(pos, 0.7, 0.85); hit('blunt', stuff || 'stone', { pos, bus: 'clash', k: 0.6 });
}
// two blades pressed hard together: they creak
export function creak(pos, big){
  const k = big ? 1.5 : 1, f = rand(150, 260), d = rand(0.08, 0.16) * k;
  C({ pos, type: 'sawtooth', f, f2: f * rand(1.1, 1.4), g: 0.035 * k, a: 0.012, d, trem: { r: rand(28, 46), d: 0.9, type: 'square' }, filt: { type: 'bandpass', f: rand(600, 1000), q: 3 }, pri: big ? 1 : 0 });
  if (big) knock(pos, 0.5, 0.8);
}
export function snap(pos){ knock(pos, 1.1, 0.9); knock(pos, 0.7, 1.15, 0.05); }
