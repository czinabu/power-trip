// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE MOVES THE ROOM — what a shove does to a body (enemies/flung.js) and to the loose things lying about
   (world/loose.js). Speeds in m/s, angles in radians. */
export const FLUNG = {
  from: 3, full: 10,        // a body in the air bends from this speed, fully at that one
  skid: 3.2, skidFull: 8,   // ...and one still on its feet braces against the slide
  slump: { skilled: 0.45, dead: 1, up: 0.55, wall: 1.1 },   // how far down a wall a foe sinks (1: sat on the floor) · seconds it takes to get back up · how tall the wall must be
  corpse: { speed: 8, lift: 4.5 },   // the fallen are thrown too
};
export const LOOSE = {
  count: { low: 8, medium: 14, high: 18 },
  radius: 0.2, near: 0.55,          // its half height, and how far off the wall it lies
  push: 15, pull: 11, blast: 13, lift: 4.2, spread: 0.22,
  dmg: 9, hot: 6, reach: 0.95,      // a thing the Force threw hits a foe above `hot` m/s
  kick: 2.5, kickMul: 0.55,         // a runner's foot, a flung body
};
