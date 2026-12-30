// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WIND-UPS BEHIND THE HEAD — a cut that comes from the side, from a shoulder or from overhead is loaded with the fists up beside the
   head and the blade laid back behind it, so the side it comes from reads before it goes (Jedi Academy's way). Only the
   chamber moves: the strike, the follow-through and every time in SWING_STYLE stay as they are. The rising cuts and the
   cuts at the legs load low, by the hip, as before. anim/windups.js lays this over a cut's first key.
     depth   how far each form goes from its own chamber to the one here (1 all the way): the heavy forms load deep, the
             precise ones keep it short. One number, or one for each chamber below
             (Jar'Kai's lone hand can't reach as far across, and the staff's other end has nowhere to go overhead)
     side / over   the chamber for a cut from the weapon side ('near'), the off side ('far') and overhead, per grip:
             up: the least the fist's height is · out: the least it stands off to that side · blade: where the blade points
             (chest space: +x the weapon side, +y up, +z ahead) */
export const BEHIND = {
  depth: { shiicho: 1, djemso: 1, darksaber: 1, shien: 1, juyo: 0.95, vaapad: 0.9, niman: 0.9, ataru: 0.8, jarkai: { near: 0.6, far: 0.45, over: 0.5 }, staff: { near: 0.6, far: 0.6, over: 0 }, soresu: 0.7, makashi: 0.55 },
  regular: {
    near: { up: 0.44, out: 0.38, blade: [0, -0.03, -1] },
    far:  { up: 0.46, out: 0.32, blade: [-0.14, 0.05, -0.99] },
    over: { up: 0.62, out: 0.1,  blade: [-0.05, -0.12, -0.99] },
  },
  // (both hands on the hilt: by the shoulder with the elbows down, as a batter holds it, where the second arm reaches it under the chin)
  two: {
    near: { up: 0.58, out: 0.2,  blade: [0.03, 0.02, -1] },
    far:  { up: 0.66, out: 0.17, blade: [-0.1, 0.15, -0.98] },
    over: { up: 0.87, out: 0.05, blade: [0.02, -0.1, -0.99] },
  },
  // (one hand on it: up by the ear with the elbow hanging, the blade laid over the shoulder)
  one: {
    near: { up: 0.5,  out: 0.4,  blade: [0.12, 0.12, -0.98] },
    far:  { up: 0.46, out: 0.13, blade: [-0.32, 0.26, -0.91] },
    over: { up: 0.64, out: 0.19, blade: [0.05, 0.02, -1] },
  },
  // (the saber staff, laid back over the shoulder with the far blade slanting down in front of him: any flatter and it is in him, any steeper and it is in the floor)
  staff: {
    near: { up: 0.5, out: 0.22, blade: [0.44, 0.59, -0.68] },
    far:  { up: 0.5, out: 0.3, blade: [-0.39, 0.62, -0.68] },
    over: { up: 0.62, out: 0.1,  blade: [-0.05, -0.12, -0.99] },
  },
  reverse: {
    near: { up: 0.51, out: 0.47, blade: [0.32, 0.02, -0.95] },
    far:  { up: 0.62, out: 0.29, blade: [-0.59, -0.5, -0.63] },   // (held in reverse it can only hang there, down behind that shoulder)
    over: { up: 0.71, out: 0.38, blade: [0.1, 0.15, -0.98] },
  },
};
