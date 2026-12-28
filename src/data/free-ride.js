// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A SPEEDER OF YOUR OWN in open country (docs/level-design.md, "A speeder you ride freely"): every number and word of it. The code
   is speeder/free.js, a zone has one when it says where it waits (data/zones.js `speeder`). Metres and seconds. The chase's own
   numbers are data/speeder.js: this one steers, that one follows a road. */

export const FREE = {
  cruise: 34, back: -7,                 // flat out with W held, and as fast as it goes backwards
  push: 15, brake: 30, coast: 5,        // how hard it pulls away, how hard it stops, and what it loses when you let go
  boost: { v: 54, t: 2.4, cd: 4.2, push: 46 },   // SHIFT
  turn: [2.1, 1.12], turnAt: 40,        // how fast it comes round (rad/s): crawling, and at turnAt m/s and over
  turnEase: 5.5,                        // how quickly the bars answer
  grip: 4.6, slide: 2.1,                // how quickly the way it goes follows the way it points; and thrown sideways, or on the brake in a bend
  slam: { v: 17, t: 0.32, cd: 0.8 },    // SHIFT with A or D: thrown sideways
  hop: 8.8, g: 20, stick: 0.12,         // SPACE; how it falls; how far the ground may drop away before it is flying
  r: 0.95, step: 0.62,                  // how wide it is against a wall, and the kerb it floats over
  crash: { from: 13, dmg: 16, safe: 1, keep: 0.25, back: 6 },   // into something this hard and it is a crash: what it costs, and how much speed is left
  ram: { from: 14, r: 1.9, dmg: 16, per: 1.1, shove: 14 },      // riding into somebody: from this speed, this much and so much more for every m/s
  lean: 0.62, bank: 0.14,               // into a turn, and into a slide
  reach: 3.4, slow: 7,                  // how near it you get on from, and how slow it has to be going to step off
  on: 0.34,                             // the swing up into the seat
  edge: 60,                             // how far inside the map's edge it begins to come round by itself
  look: { wait: 1.1, rate: 1.7 },       // let go of the mouse and the view comes round behind it again
  call: { far: 45, time: 1.9, from: 52 },   // F, out in the open with it further off than this: it comes to you
  tow: { sled: 0.8, brush: 0.92 },      // × how fast it goes with a loaded sled behind it, or a brush
  mark: 14,                             // further off than this it is on the compass
};
/* somebody riding with you out here (speeder/mates.js has the chase's) */
export const FREE_MATE = { slots: [[4.4, -3.4], [-4.4, -3.4], [8, -7], [-8, -7], [0, -10]], pull: 1.9, most: 1.25, ease: 3.4, lost: 85 };

/* THE TRAIL a speeder leaves, which lasts as long as you are there (fx/trails.js). wide: half of it · every: a new piece each so many metres ·
   max: how many pieces in all, by quality */
export const TRAIL = { wide: 0.62, every: 2.6, max: { low: 1400, medium: 3200, high: 5000 } };

export const FREE_SAY = { on: 'YOUR SPEEDER', off: 'STEP OFF', call: 'CALL YOUR SPEEDER', mark: 'YOUR SPEEDER',
  told: { kicker: 'YOUR SPEEDER', title: 'OPEN COUNTRY', text: (key) => key('W') + ' and ' + key('S') + ' for speed, ' + key('A') + ' and ' + key('D') + ' to steer. ' + key('SHIFT') + ' is the boost, ' + key('SPACE') + ' hops.' },
  edge: { title: 'NOTHING OUT THERE', text: 'Only salt, all the way to the sky.' } };
