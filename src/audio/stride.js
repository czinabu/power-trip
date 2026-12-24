// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A WALKER'S STRIDE: a machine as tall as a tower putting a foot down. What carries is the deep of it, hundreds of metres, so
// you hear one coming long before it is over the rise, each step a beat behind the foot you see land (sound takes its
// time). Close to there is the rest of it: the slab of the foot on whatever the ground is (data/matter.js), the leg's
// plates shaking, grit coming down, and the hydraulics hauling the next leg up. The hum of its body is an engine
// (audio/sky.js). Used by the one you take down (game/walker.js) and by those marching out past the edge (world/warfront.js).

import { AE, duck, play } from './engine.js';
import { hit } from './hits.js';
import { camera } from '../engine/renderer.js';
import { groundIs } from '../world/matter.js';
import { clamp } from '../utils.js';

/* from the lens: how far off, which side, how late, and how bright the air has left it */
function heardFrom(p){
  const c = camera.position, e = camera.matrixWorld.elements, x = p.x - c.x, y = (p.y || 0) - c.y, z = p.z - c.z, d = Math.hypot(x, y, z) || 1;
  return { d, pan: clamp((x * e[0] + y * e[1] + z * e[2]) / d, -1, 1) * 0.75 * clamp(d / 8, 0, 1), at: Math.min(1.6, d / 343), hz: 14000 / (1 + Math.pow(d / 40, 1.25)) };
}

/* a foot comes down at p. size: 1 is the one you take down, 23 m to the top of its back. k: how loud, under 1 for one that
   is only scenery. The score flinches at each one you should be minding: a battle's drums are as deep as it is */
export function footfall(p, size = 1, k = 1){
  if (!AE.ready) return;
  const { d, pan, at, hz } = heardFrom(p), far = 0.85 * k * Math.sqrt(size) / (1 + Math.max(0, d - 14 * size) / (70 * size)), near = 0.75 * k / (1 + Math.max(0, d - 12) / 13);
  if (k === 1) duck(Math.min(0.32, far * 0.4), 0.1);
  // the deep of it, and a knock over that for small speakers
  play({ type: 'sine', f: 76, f2: 27, ft: 0.45, g: 0.21 * far, a: 0.007, hold: 0.04, d: 0.62, at, panK: 0.4, pan, verb: 0.2, pri: 2, jit: 0.06 });
  play({ src: 'noise', color: 'brown', g: 0.22 * far, a: 0.008, hold: 0.07, d: 0.85, filt: { type: 'lowpass', f: Math.min(460, hz * 0.3), f2: 60 }, drive: 0.4, at, pan, verb: 0.4, pri: 1 });
  play({ type: 'triangle', f: 172, f2: 66, g: 0.09 * far, a: 0.004, d: 0.24, filt: { type: 'lowpass', f: Math.min(1400, hz) }, at, pan, verb: 0.35, jit: 0.08, pri: 1 });
  if (near < 0.065) return;
  const ground = groundIs(p.x, p.z);
  hit('fall', ground, { k: 2.1 * near, rate: 0.46, at, pan, verb: 0.2 });
  hit('rubble', ground, { k: 1 * near, rate: 0.7, at: at + 0.07, pan, verb: 0.2, pri: 0 });
  hit('blunt', 'metal', { k: 0.9 * near, rate: 0.36, at: at + 0.015, pan, verb: 0.3 });
  hit('clatter', 'plate', { k: 0.8 * near, rate: 0.5, at: at + 0.14, pan, verb: 0.3, pri: 0 });
}

/* a leg comes up: the pumps take the load, the knee groans round, a valve lets go */
export function legLift(p, size = 1){
  if (!AE.ready) return;
  const { d, pan, at, hz } = heardFrom(p), g = Math.sqrt(size) / (1 + Math.max(0, d - 12) / 15); if (g < 0.1) return;
  play({ type: 'sawtooth', f: 61, f2: 104, fc: 'lin', g: 0.1 * g, a: 0.14, hold: 0.22, d: 0.55, fm: { r: 1.5, i: 0.4, i2: 0.25 }, filt: { type: 'bandpass', f: 300, f2: 680, q: 1.8 }, drive: 0.4, at, pan, verb: 0.2, pri: 0 });
  play({ type: 'square', f: 236, f2: 168, g: 0.014 * g, a: 0.05, hold: 0.1, d: 0.3, vib: { r: 23, d: 60 }, filt: { type: 'lowpass', f: Math.min(1500, hz) }, at: at + 0.1, pan, verb: 0.25, pri: 0 });
  play({ src: 'noise', color: 'white', g: 0.044 * g, a: 0.015, hold: 0.05, d: 0.36, filt: { type: 'bandpass', f: Math.min(2800, hz), f2: 1300, q: 1 }, at: at + 0.02, pan, verb: 0.2, pri: 0 });
}
