// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A VIBROSWORD'S SOUND (the switch: game/wood.js vibroOn): a steel blade with a motor in its hilt, so it rings where a lightsaber sears,
// and a thin, fast buzz runs along every cut. saber.js hands over to these for the blade in your own hand, and for a partner's.

import { play, tooSoon, duck } from './engine.js';
import { hit } from './hits.js';
import { rand } from '../utils.js';

const C = (o) => play(Object.assign({ bus: 'clash' }, o)), N = (o) => C(Object.assign({ src: 'noise' }, o));
// a free bar's notes, which is what a struck blade is: not a chord
const BAR = [[1, 0.055, 0.34], [2.76, 0.04, 0.24], [5.4, 0.024, 0.15], [8.93, 0.012, 0.08]];
function ring(pos, k, p = 1, long = 1, at = 0){
  const f = rand(560, 640) * p;
  for (const [m, g, d] of BAR) C({ pos, at, type: 'sine', f: f * m, f2: f * m * 0.995, g: g * k, a: 0.0006, d: d * long * rand(0.85, 1.15), verb: 0.15, pri: m === 1 ? 2 : 1 });
}
const buzz = (pos, k, d, at = 0) => play({ bus: 'saber', pos, at, type: 'sawtooth', f: rand(205, 225), f2: 190, g: 0.02 * k, a: d * 0.35, d: d * 0.7, trem: { r: 62, d: 0.7, type: 'square' }, filt: { type: 'bandpass', f: 1700, q: 1.6 }, drive: 0.3 });
export function clash(pos, big){
  const k = (big ? 1.35 : 1) * rand(0.9, 1.08); if (!tooSoon('clashduck', 0.12)) duck(big ? 0.28 : 0.15, big ? 0.08 : 0.03);
  N({ pos, g: 0.2 * k, a: 0.0004, d: 0.02, filt: { type: 'bandpass', f: rand(3000, 4200), q: 0.8 }, drive: 0.8, pri: 2 });
  C({ pos, type: 'sine', f: rand(190, 230), f2: 80, ft: 0.05, g: 0.17 * k, a: 0.0005, d: 0.07, drive: 0.4, panK: 0.3, pri: 2 });
  ring(pos, k, big ? 0.82 : rand(0.95, 1.1), big ? 1.4 : 1);
  N({ pos, at: 0.01, g: 0.03 * k, a: 0.003, d: big ? 0.3 : 0.18, trem: { r: rand(55, 75), d: 0.8, type: 'square' }, filt: { type: 'bandpass', f: 3600, f2: 2000, q: 1, t: 0.2 }, drive: 0.5 });
}
// it goes in: a hard, quick slice and the thump of the body, no burn
export function cut(pos, big, stuff){
  const k = (big ? 1.3 : 1) * rand(0.9, 1.06); if (!tooSoon('cutduck', 0.12)) duck(big ? 0.2 : 0.1, big ? 0.06 : 0.02);
  N({ pos, g: 0.13 * k, a: 0.001, d: 0.07, filt: { type: 'bandpass', f: rand(4200, 5200), f2: 1500, q: 1.2, t: 0.07 }, drive: 0.4, pri: 2 });
  C({ pos, type: 'sine', f: 160, f2: 55, ft: 0.07, g: 0.18 * k, a: 0.001, d: big ? 0.12 : 0.08, drive: 0.3, pri: 2 });
  hit('blunt', stuff || 'robe', { pos, bus: 'clash', k: 0.95 * k, rate: big ? 0.9 : 1.1, pri: 2 }); ring(pos, 0.25 * k, 1.3, 0.5);
}
export function swing(p, len, o = {}){
  const at = o.at || 0, d = 0.2 * len * rand(0.9, 1.1), g = (o.g ?? 1) * (o.air ?? 1), mid = d * 0.5, A = (x) => play(Object.assign({ src: 'noise', bus: 'saber', pos: o.pos, at }, x));
  A({ color: 'pink', g: 0.15 * g, a: mid, d: d * 0.75, filt: { type: 'bandpass', f: 520 * p, f2: 2100 * p, q: 1.4, t: mid } });
  A({ g: 0.045 * g, a: mid, d: d * 0.5, filt: { type: 'bandpass', f: 2400 * p, f2: 4600 * p, q: 5, t: mid } });
  buzz(o.pos, g, d, at);
}
export function draw(pos, out, at = 0){
  N({ pos, at, g: 0.05, a: 0.05, d: 0.16, filt: { type: 'bandpass', f: out ? 2400 : 4200, f2: out ? 5200 : 2200, q: 2.5, t: 0.18 } }); ring(pos, 0.3, out ? 1.5 : 1.1, 0.8, at + (out ? 0.1 : 0.16)); if (out) buzz(pos, 1.4, 0.4, at + 0.1);
}
export function wall(pos, first, stuff){
  if (!first){ if (!tooSoon('woodrub', 0.16)) hit('scrape', stuff || 'stone', { pos, bus: 'saber', k: 0.6, pri: 0 }); return; }
  ring(pos, 0.7, 1.15, 0.7); hit('blunt', stuff || 'stone', { pos, bus: 'clash', k: 0.5 });
}
export function grind(pos, big){ N({ pos, g: big ? 0.09 : 0.05, a: 0.004, d: big ? 0.16 : 0.07, filt: { type: 'bandpass', f: rand(2600, 4600), q: 2 }, drive: 0.6, pri: big ? 2 : 0 }); if (big) ring(pos, 0.5, 0.9, 0.6); }
// it gives: one hard crack, the ring of it cut short, and the motor dying
export function snap(pos){
  duck(0.45, 0.25); N({ pos, g: 0.26, a: 0.0003, d: 0.03, filt: { type: 'highpass', f: 1600 }, drive: 0.9, pri: 2 }); C({ pos, type: 'sine', f: 240, f2: 50, ft: 0.08, g: 0.26, a: 0.0005, d: 0.14, drive: 0.5, pri: 2 });
  ring(pos, 1.5, 0.74, 0.5); ring(pos, 0.9, 1.6, 0.9, 0.03); C({ pos, at: 0.05, type: 'sawtooth', f: 210, f2: 40, ft: 0.5, g: 0.05, a: 0.01, d: 0.5, trem: { r: 30, d: 0.9, type: 'square' }, filt: { type: 'lowpass', f: 1500, f2: 300, t: 0.5 } });
}
export const drop = (pos) => { ring(pos, 0.45, rand(1.3, 2), 0.7); ring(pos, 0.2, rand(1.6, 2.2), 0.5, 0.11); };
