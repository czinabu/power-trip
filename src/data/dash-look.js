// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW A STEP, A DASH, A FLIP AND A LANDING LOOK (drawn by fx/dash-fx.js, out of fx/billows.js and fx/airflow.js). Looks only: how far,
   how fast and when he is safe are data/config.js and data/mobility.js. Every puff comes off the boot that does the work, at the moment
   it does it (player/anim/dash-feet.js), in the floor's own colour. The Force is never drawn as a shape: what shows is the air it moves.

   A puff: n how many · speed [least, most] and up, m/s · spread how wide they fan, rad to either side · size [from, to], m · life s ·
 op how solid · every: one for so many metres of the way · vary: how much they differ in size */
export const DASH_LOOK = {
  // SHIFT in a fight: two boots on a floor, and no more than that
  step: {
    push: { n: 5, speed: [2, 5], up: 1.2, spread: 0.7, size: [0.45, 1.5], life: 0.65, op: 0.9 },
    land: { n: 5, speed: [1.4, 3.8], up: 0.9, spread: 1.4, size: [0.42, 1.35], life: 0.65, op: 0.92 },
    skid: { every: 0.3, speed: [0.4, 1.5], up: 0.7, spread: 0.7, size: [0.34, 1.05], life: 0.5, op: 0.75 },
  },
  // the Force dash: it throws the floor back, bends the air where he stood, tears past him and drags the dust along after him
  dash: {
    push: { n: 13, speed: [2.5, 9], up: 2.6, spread: 1.1, size: [0.95, 2.7], life: 0.9, op: 1 }, stones: 3,
    bend: { r: [0.3, 3], life: 0.26, push: 0.065, flat: 0.45 }, gust: [3.6, 15], glow: 0.55,
    lines: 30, smear: 1,   // (smear: the picture run past him, as film would be)
    wake: { every: 0.52, within: 1.6, speed: [0.6, 2.2], up: 1, spread: 1.5, size: [0.9, 2.5], vary: [0.55, 1.35], life: 0.7, op: 0.72 },
    land: { n: 7, speed: [2.2, 6.4], up: 1.3, spread: 1.2, size: [0.6, 2], life: 0.75, op: 1 },
    skid: { every: 0.3, speed: [0.8, 2.6], up: 1, spread: 0.6, size: [0.45, 1.5], life: 0.6, op: 0.85 },
    // begun with nothing under him: the air itself gives way behind his back
    air: { n: 7, speed: [0.8, 4.6], size: [0.55, 2.1], life: 0.42, op: 0.2, lines: 8 },
  },
  // the flip out of a raised guard, or over somebody's head: up off both boots, and down on one and then the other
  flip: {
    push: { n: 9, speed: [1.8, 5], up: 1.4, spread: 1.8, size: [0.6, 2], life: 0.8, op: 0.95 },
    lines: 9,
    land: { n: 7, speed: [1.8, 4.8], up: 1.1, spread: 2.7, size: [0.55, 1.75], life: 0.75, op: 0.95 },
    skid: { every: 0.32, speed: [0.6, 1.8], up: 0.8, spread: 0.6, size: [0.38, 1.2], life: 0.55, op: 0.8 },
  },
  // the second jump: he stands on nothing for a moment, and it holds. from: how near the floor feels it (m)
  spring: { lines: 9, mist: 7, speed: [0.6, 4], size: [0.5, 1.9], life: 0.4, op: 0.2, bend: { r: [0.25, 2.8], life: 0.28, push: 0.075, flat: 0.85 }, from: 4.5,
            wash: { n: 10, speed: 4.4, size: [0.7, 2.1], life: 0.8, op: 0.65 } },
  // off a wall: its own dust and a few chips where the boots were
  wall: { n: 6, speed: [1, 2.8], size: [0.35, 1.3], life: 0.65, op: 0.8, chips: 5, bend: { r: [0.2, 1.9], life: 0.22, push: 0.05, flat: 0 } },
  // down off a jump or a drop (k: how hard, 0-1)
  down: { n: [6, 13], speed: [2.4, 7.5], from: 0.45, to: [1.25, 2.3], life: [0.65, 1], op: [0.6, 0.95] },   // (from, to: how large each puff starts and ends)
  // along the floor on a hip, a knee or a plate
  slide: { every: 0.36, speed: [0.8, 2.6], up: 1, spread: 0.7, size: [0.4, 1.4], life: 0.65, op: 0.8 },
};
