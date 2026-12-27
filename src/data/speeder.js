// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SPEEDER CHASE (docs/level-design.md, "A speeder chase"): every number, place and word of it. The code is in
   src/speeder/ (the road, the speeders, the riders) and game/ride.js (the mission's objectives). Metres and seconds. */

export const RIDE = {
  speed: 44,            // how fast the road goes by at a cruise (m/s)
  boostSpeed: 58,       // ...and while a hero is on the boost
  ease: 1.6,            // how quickly the one becomes the other
  view: 320,            // how far ahead the road is drawn
  behind: 60,           // ...and behind
  bank: 26,             // the lean a bend gives everybody, × its curve × 1 (rad per 1/m)
  drift: 2.4,           // how hard a bend pulls outward (m/s per 1/100 m of curve)
};

export const RUN_LEVEL = { name: 'MISSION — HARD RIDE', sub: 'One road out, and they are all on it.',
  arena: 90, floor: 0xd8a070, fog: 0xf0c49c, sky: 0x5cb0cc, layout: 'run', ride: true, waves: [], hazards: {} };

/* the stretches of road. half: how far from the middle you can ride · bend: how hard it turns (1/m) · sorts: what stands in the way, and
   how often (a row about every 76 m: speeder/road.js) */
export const STRETCH = {
  canyon: { half: 8.6, bend: 1 / 150, sorts: { spire: 4, pair: 3, boulder: 2, ledge: 3, arch: 2 } },
  flats:  { half: 15, bend: 1 / 420, sorts: { spire: 2, boulder: 4, wreck: 3, ledge: 3, pair: 1 } },
  mine:   { half: 7.8, bend: 1 / 210, sorts: { cart: 4, prop: 3, gate: 4, pair: 2 } },
  out:    { half: 12, bend: 1 / 900, sorts: { boulder: 1 } },
};
// inside the old mine: how the light goes (world/atmosphere.js MOOD), and how quickly
export const DARK = { mood: { fill: 0.8, sun: 0.35, rim: 1.1, sky: 0.25, near: 0.5, far: 0.55, blade: 1.5, fog: 0x2a1a2c }, ease: 2.2 };
// what stands in the road. r: how wide it is to hit (half) · h: how tall (you can hop what is under `hop`) · long: half its depth
export const BLOCKS = {
  spire:   { r: 1.7, h: 14, long: 1.6 },
  boulder: { r: 1.6, h: 1.25, long: 1.2 },
  ledge:   { r: 4.2, h: 0.95, long: 0.7 },
  arch:    { r: 1.9, h: 9, long: 1.7 },      // (one leg of it: the way through is between)
  wreck:   { r: 2.3, h: 1.9, long: 2.6 },
  cart:    { r: 1.35, h: 2.0, long: 1.9 },
  prop:    { r: 0.8, h: 9, long: 0.8 },
  gate:    { r: 4.0, h: 1.0, long: 0.4 },
};

/* the hero in the seat */
export const DRIVE = {
  side: 14, sideEase: 6.5,          // how fast you cross the road, and how quickly that takes
  fore: 9, foreEase: 3.2,           // forward and back among the riders
  z: [-7, 17], home: 0.5,           // how far ahead and behind you can go, and how gently you settle back when you let go
  lean: 0.55, yaw: 0.2,             // the bike's lean and turn at full steer
  hover: 0.55, bob: 0.045,          // how high it floats, and how much it breathes
  hop: { v: 8.6, g: 21 },           // SPACE
  slam: { v: 21, t: 0.34, cd: 0.75, safe: 0.3, dmg: 42, shove: 17, reach: 1.9 },   // SHIFT with a direction: thrown sideways into whoever is there
  boost: { t: 1.5, cd: 3.4, v: 17, safe: 0.2 },                                     // SHIFT without one: a burst ahead
  crash: { dmg: 22, safe: 1.4, back: 13, side: 9, slow: 0.55 },                       // into a rock, head on
  scrape: { dmg: 3, every: 0.35, push: 5 },                                           // along the wall
  cut: { from: 5.6, to: 1.95, pull: 1.15 },                                           // a swing at a rider this near pulls you in to this near
  leap: { r: 7, reach: { jedi: 9, mando: 8 }, cd: 8, time: 0.62, high: 2.1, heal: 14, safe: 0.5 },                       // F beside a rider: onto his speeder
  body: 0.95,                       // half a speeder's width, for hitting things
};

/* the riders after you. hp and damage are their own type's (data/enemies.js); this is how each one rides */
export const RIDERS = {
  gun:  { type: 'blaster', bike: 'scout', slots: [[5, 15], [-5, 15], [6.5, 9], [-6.5, 9], [2.5, 22], [-2.5, 24]], burst: 3, gap: 0.16, rest: [1.7, 3.0], tell: 0.55, spread: 0.035 },
  ram:  { type: 'grunt', bike: 'scout', slots: [[4.4, 0.5], [-4.4, 0.5]], rest: [1.2, 2.4], tell: 0.62, dmg: 15, shove: 11 },
  mine: { type: 'grenadier', bike: 'scout', slots: [[2, 27], [-2, 27]], rest: [2.0, 3.2], tell: 0.5 },
  courier: { type: 'officer', bike: 'courier', rest: [2, 3], tell: 0.5 },
  hand: { type: 'blaster', burst: 4, gap: 0.14, rest: [1.5, 2.6], tell: 0.6, spread: 0.04 },          // a gunner on the skiff's deck
};
export const RIDER = {
  side: 9, fore: 11, ease: 3.0,      // how quickly they move about among each other
  look: 46,                          // how far ahead they see a rock coming
  miss: 0.93,                        // the share of rocks they steer round (the rest is what makes a wreck)
  apart: 2.7,                        // room they leave each other
  busy: 2,                           // how many may be attacking at once
  from: 46, late: -34,               // where they come in from: ahead, or up from behind
  off: 0.9,                          // a rider thrown off is dead when he hits the road
  mine: { r: 2.6, dmg: 24, foe: 90, arm: 0.35, col: 0xff5a2a },
};
export const SKIFF = {
  half: 2.4, long: 5.2, deck: 1.5,          // the war skiff: how big it is, and how high its deck rides over its hover
  ahead: 25, abreast: [7.6, 1.5],           // where it rides: ahead of you, or beside
  stay: { ahead: 7, beside: 8.5 },          // how long for each
  side: 7, ease: 1.7,                       // it is slow to answer
  roll: { first: 1.6, every: 1.5, n: 3 },   // ahead: charges rolled off its stern, so many across the road
  crew: [[-1.1, 1.5], [1.1, 0.1], [-0.9, -1.5]], waves: 3, hp: 1.5,   // who stands on it (across, along); as many again come up from below each time the deck is cleared
  bump: 14,                                 // what a slam into its side does to everybody aboard
};
export const COURIER = {
  type: 'officer', hp: 800,
  gap: 58, min: 8, close: 0.9, boost: 5.5,   // how far ahead he starts · as near as he lets you · how fast you gain on him, and on the boost
  hit: 0.03, slip: 7,                          // metres a point of damage costs him · what a crash costs you
  second: { under: 15, back: 24 },             // the first time you are nearly on him he finds some more
  leap: 10.5,                                  // from how far you can jump for his saddle
  side: 5.2, turn: 1.5,                        // he weaves this wide, and this often
  mines: [2.4, 3.8],
};
/* THE MISSION's words (data/missions-ride.js has the rest). waves: who comes, [role…], once so far into the leg (0..1) */
export const LEGS = {
  narrows: { road: 'canyon', dist: 2500, waves: [
    { at: 0, who: ['gun', 'gun'] }, { at: 0.16, who: ['ram'] }, { at: 0.34, who: ['gun', 'ram'] }, { at: 0.55, who: ['mine', 'gun'] }, { at: 0.74, who: ['ram', 'ram', 'gun'] } ], busy: 5, calm: 2.2, more: [['gun', 'ram'], ['ram', 'mine']] },   // calm: nobody about for this long and the next come early (more: once the waves are spent)
  skiff:   { road: 'flats', from: 260, wing: { every: 9, cap: 2, who: ['ram', 'gun'] } },
  courier: { road: 'mine', wing: { every: 8, cap: 3, who: ['ram', 'mine', 'ram', 'gun'] } },
};

/* somebody at your side: your Padawan, the foundling or your second, on a speeder of their own (speeder/mates.js) */
export const MATE = {
  slots: [[3.6, -1.6], [-3.6, -1.6], [6.4, -4.5], [-6.4, -4.5], [0, -7]],   // where each rides, from you: across, along
  side: 13, fore: 12, ease: 5,       // how quickly they cross the road and move along it
  look: 40, room: 1.5,               // how far ahead they see a rock, and how wide of it they go
  apart: 2.7,                        // the room they leave you and each other
  chase: { r: 15, near: 1.95, rest: [1.6, 3.0], long: 4.5 },   // a blade goes alongside a rider this near: how close, how long they rest between, how long they stay on one
  guns: 30,                          // how far a gun reaches from the saddle
  down: -4.6,                        // hurt: how far behind you they hang on till they are up (drop back beside them to help)
  bike: [0.84, 1], tint: { jedi: 0xd6e8c4, mando: 0xf0dcb8, trooper: 0xd8e2f0 },   // (a smaller speeder for a smaller rider, and its own shade of yours)
};
