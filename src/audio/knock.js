// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE KNOCK: a fist on the inside of a ship's hull, on a tin bucket, on a beskar helmet. Three of them in a row are Rook,
// wherever he is (game/rook.js knock() spaces them out; data/rook.js KNOCK), so they are all built the same way: the thud
// of the hand, then whatever it landed on ringing after it. Only what rings changes.
import { play } from './engine.js';
import { caption } from './captions.js';

// f: the thud (Hz) · ring: what rings after it · d: for how long (s) · g: how loud · fc: how bright the hand itself is ·
// verb: how much of the room answers
const ON = {
  hull: { f: 112, ring: [196, 322, 517], d: 0.46, g: 0.32, fc: 520, verb: 0.55 },   // plate, with a hold behind it
  tin: { f: 230, ring: [596, 1105, 1820], d: 0.2, g: 0.2, fc: 1700, verb: 0.16 },     // a bucket
  helm: { f: 300, ring: [870, 1395, 2480], d: 0.55, g: 0.18, fc: 2100, verb: 0.32 },  // beskar
  comm: { f: 340, ring: [910, 1240], d: 0.06, g: 0.14, fc: 1500, verb: 0.02 },        // whatever he has it against, the other end of a comm
  gate: { f: 64, ring: [118, 203, 331], d: 0.95, g: 0.42, fc: 420, verb: 0.75 },      // a hand's breadth of iron, with a hall behind it
};
// on: what it lands on · pos: where · k: how hard (0..1) · n: which of the three it is
export function knockSound(on, pos, k = 1, n = 0){
  const K = ON[on] || ON.hull;
  if (!n) caption('knock', pos);
  play({ src: 'noise', color: 'brown', g: K.g * 1.4 * k, a: 0.001, d: 0.06, filt: { type: 'lowpass', f: K.fc, f2: K.fc * 0.4 }, pos, verb: K.verb, pri: 2 });
  play({ f: K.f, f2: K.f * 0.72, g: K.g * 1.5 * k, a: 0.002, d: 0.15, pos, verb: K.verb, pri: 2 });
  K.ring.forEach((f, i) => play({ type: 'triangle', f, g: K.g * 0.36 * k / (i + 1), a: 0.002, d: K.d / (1 + i * 0.45), jit: 0.012, pos, verb: K.verb }));
}
// a comm's own noise: the click as somebody opens it, the breath of it while they talk, and what is left when they're gone
// (long: s of it)
export function squelch(pos, long = 0.09, k = 1){
  play({ src: 'noise', color: 'white', g: 0.07 * k, a: 0.001, d: long, filt: { type: 'bandpass', f: 2300, f2: 1500, q: 1.2 }, pos, pri: 2 });
  play({ type: 'square', f: 1150, f2: 760, g: 0.022 * k, a: 0.001, d: 0.045, pos });
}
// a door as thick as a hand is wide, going down into the ground: iron on stone for d s, and the thump of it at the bottom
export function grind(pos, d = 2.4){
  play({ src: 'noise', color: 'brown', g: 0.5, a: 0.12, d, filt: { type: 'lowpass', f: 420, f2: 170 }, pos, verb: 0.6, pri: 2 });
  play({ type: 'sawtooth', f: 58, f2: 41, g: 0.1, a: 0.15, d, pos, verb: 0.5 });
  play({ f: 72, f2: 38, g: 0.6, a: 0.002, d: 0.5, at: d - 0.12, pos, verb: 0.8, pri: 2 });
}
// steel let fall on stone, k: how hard. It rings for a while, and longer for a big fall than a small one (a helmet rolling off
// down the steps: game/homecoming-throne.js)
const CLANG = [612, 988, 1571, 2533, 3480];
export function clang(pos, k = 1){
  play({ src: 'noise', color: 'white', g: 0.2 * k, a: 0.001, d: 0.05, filt: { type: 'bandpass', f: 3200, f2: 1900, q: 0.8 }, pos, verb: 0.6, pri: 2 });
  play({ f: 210, f2: 150, g: 0.3 * k, a: 0.001, d: 0.12, pos, verb: 0.5, pri: 2 });
  CLANG.forEach((f, i) => play({ type: 'triangle', f, g: 0.13 * k / (1 + i * 0.7), a: 0.001, d: (0.3 + 0.8 * k) / (1 + i * 0.5), jit: 0.02, pos, verb: 0.65 }));
}
// a hammer on an anvil, `at` s from now
const ANVIL = [1180, 1874, 2790, 4120];
export function anvil(pos, k = 1, at = 0){
  play({ src: 'noise', color: 'white', g: 0.16 * k, a: 0.001, d: 0.03, at, filt: { type: 'bandpass', f: 2600, f2: 1800, q: 0.9 }, pos, verb: 0.45, pri: 2 });
  play({ f: 148, f2: 92, g: 0.42 * k, a: 0.001, d: 0.16, at, pos, verb: 0.4, pri: 2 });
  ANVIL.forEach((f, i) => play({ f, g: 0.1 * k / (1 + i * 0.8), a: 0.001, d: 0.95 / (1 + i * 0.55), jit: 0.004, at, pos, verb: 0.5 }));
}
