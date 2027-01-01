// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FLYING YOUR OWN SHIP (src/flight/): every number and every world's look from space. How it hangs together: docs/flight.md.
//
// The flight model is Kiru Gate's open-space one (js/openflight.js and js/config.js there), with its numbers, so the two
// games fly alike. Distances are metres, speeds m/s, angles radians unless a name says degrees.

export const FLY = {
  max: 190, boost: 1.8, accel: 115,          // plain top speed · what boost multiplies it by · the drive's push (m/s²)
  turn: 1.85, still: 0.85, best: 1.15,       // full stick, rad/s · how much of it is left at a stop, and at the hull's best speed
  hold: 1.15, curve: 1.6,                    // a full stick brings her down to this many times her best turning speed · how late in the stick's throw it bites
  tight: [1.4, 6, 0.2],                      // a turn held over longer than [0] s tightens, all the way by [1], down to [2] of her best speed
  tightF: [1.4, 3, 0.62],                    // ...and with enemies about: that slow is easy to hit
  side: 0.42,                                // side thrusters: share of top speed (their push is each hull's own)
  weight: { small: 18, stop: 1.7, drift: 1.35, shove: [1.1, 0.4, 0.08] },   // a small correction is answered this briskly whatever she weighs · a turn is stopped this much harder than it is started · in a drift the nose is pushed this much harder · the kick as the boost lights: share on top, seconds it fades over, how soon the drive is at full push then
  match: { range: 480, cone: 0.55, gap: 170, gain: 0.35, least: 0.65 },     // hands off behind an enemy she keeps up with it, this far off, and never slower than this share of its speed
  close: { gap: 140, gain: 0.6, cone: [0.8, 0.93] },                        // the throttle held: full speed until she is near one, then no faster than it takes to close in
  snap: [0.55, 7],                           // the push out of a drift: how long, how fast the path swings onto the nose
  thr: 1.1, ease: 0.2,                       // how fast the throttle moves by itself · hands off with the stick hard over: this share slower still
  clear: { look: 420, gap: 40, brake: 0.55 },// hands off, she stops short of what she is flying at: how far ahead she looks, how far off she stops
  drift: { min: 45, drain: 24, turn: 1.35 },
  cell: { drain: 30, fill: 16, again: 25 },  // boost: spent and won back a second, and how full it must be before it lights again once run dry
  mouse: 560, dead: 0.05,                    // pixels of mouse for a full stick · the stick's still middle
};
// each hero's ship: how she handles, how far behind her the camera sits, and how wide she is to a rock.
// Her weight: nose (how hard it can be pushed round, deg/s²), roll (deg/s, deg/s²), spool (s until the drive gives its full push), retro (the brakes, as a share of the drive), side (the side thrusters' push)
export const HULLS = {
  jedi:    { spd: 1.02, acc: 1.12, turn: 1.32, best: 0.45, loss: 0.3,  grip: [5, 1.8],    keep: 0.88, nose: 310, roll: [230, 1200], spool: 0.22, retro: 0.6, side: 110, cell: 1.15, cam: [0, 9.4, 27], r: 9 },
  mando:   { spd: 1.08, acc: 1.0,  turn: 0.95, best: 0.5,  loss: 0.32, grip: [2.0, 0.5],  keep: 0.92, nose: 140, roll: [140, 450],  spool: 0.4,  retro: 0.6, side: 82,  cell: 1.0,  cam: [0, 11, 36], r: 12 },
  trooper: { spd: 1,    acc: 1,    turn: 1,    best: 0.5,  loss: 0.3,  grip: [2.5, 0.7],  keep: 0.9,  nose: 180, roll: [180, 700],  spool: 0.3,  retro: 0.6, side: 95,  cell: 1,    cam: [0, 8.5, 31], r: 11 },
};
export const VIEW = { fov: 60, speed: [-3, 7, 7], reach: 34, sway: [0.14, 0.2], lean: [0.2, 0.3, 0.42], dip: 0.03 };   // field of view: at a stop, at top speed, on top of that in a boost · dip: how far the nose may get below where the camera looks (radians), or the crosshair would sink into the ship

// the hyperdrive
export const JUMP = {
  aim: 4, hold: 0.35,          // degrees off the course that still count as lined up, and how long they must be held
  spool: 1.7, tunnel: 3.4, out: 1.15,   // seconds: winding up · in hyperspace · dropping out
};
export const SPACE = { edge: 9000, world: 1500, away: 5400, land: 2300, floor: 260 };   // how far out she may go · a world's radius, its distance on arrival, how near its ground you can set down, how low she goes

// taking off (flight/ground.js, then over the world): seconds for each part, and how it goes
export const LIFT = {
  start: 1.4, lift: 2.3, climb: 3.1, rise: 4.6,   // the engines wake · off the pad, legs up · nose up and away into the cloud · out over the world and into space
  hover: 11, nose: 46, speed: [18, 330],          // how high she stands off the pad before she goes, m · how steeply she climbs, degrees · how fast, from and to
  cloud: [185, 330],                              // the cloud she goes through, m up
  from: 210, to: 1600, lean: 0.16,                // over the world: how high she comes out of the cloud, where the stick is yours, and how far round it she runs meanwhile
};
// landing (the take-off's own way, flown backwards): seconds for each part
export const LAND = {
  down: 2.3,                          // from open space to the cloud
  come: 4.4, settle: 2.5, rest: 1.5,  // out of the cloud and down the way · onto the pad, legs out · the engines stop
  dip: 15, flare: 7,                  // the nose: how far down it points on the way in, and how far up as she slows, degrees
};
/* WHERE SHE STANDS ON EACH WORLD: the layout whose sky, ground and horizon the shot is made of (data/worlds.js themeFor),
   and the way she goes (degrees, 0 is north): picked so nothing tall is in the way:
   GAME.flight.clear() measures it).   w: how wide a clearing she stands in, m (90)   bare: without the rocks and houses close round it.   city: she stands in Khel Dar's own streets, at that spot of them. A world not here (a wreck, deep space)
   has nowhere to stand: she is in space already */
export const STANDS = {
  tython: ['tyLanding', 30], jedha: ['zoJedha', 90], refuge: ['refuge', 60], sallow: ['sallow', 150], longwater: ['longwater', 150], marrowmere: ['marrowmere', 150],
  lothal: ['grassland', 300, { bare: 1 }], tessaril: ['pens', 0, { w: 120 }], hoth: ['icefront', 300, { bare: 1 }], jakku: ['graveyard', 300, { bare: 1 }], mustafar: ['foundry', 0], kheldar: ['zoKheldar', 330, { w: 60, city: [214, -6] }], exegol: ['approach', 270, { bare: 1, w: 120 }],
  orvane: ['outpost', 240], vell: ['barge', 150, { w: 120 }], thane: ['holdfast', 150, { bare: 1, w: 170 }], kamino: ['kmDeck', 60, { w: 150 }], vorran: ['shipyard', 90, { w: 140 }], kesh: ['canyon', 330, { bare: 1, w: 120 }],
};

/* EVERY WORLD FROM SPACE, by its id on the galaxy map (data/hero-ships.js GALAXY).
     kind   how its ground is laid out (flight/worlds.js): sea | land | ice | dust | fire | storm | rock
     c      [the lowest ground or the sea, low land, high land, peaks]
     cloud  [colour, how much of the sky it covers 0..1]
     air    the light at its edge
     sky    [the nebula's two colours]
     near   what is out there: rocks (how many) · traffic (freighters on the lanes) · empire (a Star Destroyer and its
            fighters) · wreck (a dead ship to fly round) · small: a smaller world · none: no world at all */
export const FROM_SPACE = {
  tython:     { kind: 'land',  c: [0x24506e, 0x4c7a4a, 0x7f8a5c, 0xe6ebe8], cloud: [0xffffff, 0.46], air: 0x8fd0ff, sky: [0x5a6cc8, 0xd8a878], near: { rocks: 26 } },
  jedha:      { kind: 'dust',  c: [0x8a5c40, 0xb8835a, 0xd6a878, 0xe8d8c8], cloud: [0xf4e2d0, 0.2],  air: 0xffc896, sky: [0x7a4a5a, 0x3a4a80], near: { rocks: 30, empire: 1 }, small: 0.8 },
  refuge:     { kind: 'land',  c: [0x1e4a4c, 0x2f5a38, 0x55784a, 0x98a48a], cloud: [0xf0f6f0, 0.42], air: 0xa8e8c0, sky: [0x2c5a58, 0x4a5a90], near: { rocks: 34 }, small: 0.7 },
  sallow:     { kind: 'sea',   c: [0x4a5a54, 0x6e7a62, 0x8a8a70, 0xa8a890], cloud: [0xc8d0c8, 0.62], air: 0xb8ccc0, sky: [0x3a4a50, 0x5a5a48], near: { rocks: 14, traffic: 1 }, small: 0.8 },
  longwater:  { kind: 'sea',   c: [0x2c5a70, 0x7a7e4c, 0xa09a68, 0xc8c0a0], cloud: [0xfaf4e8, 0.4],  air: 0xd8e0b8, sky: [0x6a6a48, 0x3a5070], near: { rocks: 12, traffic: 3 } },
  marrowmere: { kind: 'land',  c: [0x2e2c4a, 0x5a4a62, 0x86708a, 0xc0b0c8], cloud: [0xe8dcf0, 0.5],  air: 0xd0a8e0, sky: [0x5a3a70, 0x2c3a60], near: { rocks: 20, traffic: 1 }, small: 0.75 },
  lothal:     { kind: 'land',  c: [0x3a7a90, 0x8c9a48, 0xb8b460, 0xd8d0a0], cloud: [0xffffff, 0.34], air: 0xd0f0a8, sky: [0x4a7060, 0x5a5a98], near: { rocks: 10, traffic: 2, empire: 1 } },
  tessaril:   { kind: 'storm', c: [0x3a4658, 0x5a6a80, 0x8494a8, 0xc0ccd8], cloud: [0xaab8c8, 0.75], air: 0x98b0d0, sky: [0x34445c, 0x4a4060], near: { rocks: 12, empire: 1 } },
  hoth:       { kind: 'ice',   c: [0x8cb4cc, 0xc8dce8, 0xe6f0f6, 0xffffff], cloud: [0xffffff, 0.36], air: 0xc8ecff, sky: [0x3a5a88, 0x5a7098], near: { rocks: 70 } },
  jakku:      { kind: 'dust',  c: [0xa07848, 0xc8a068, 0xdcb880, 0xeed8b0], cloud: [0xfff0d8, 0.1],  air: 0xffe0a8, sky: [0x7a5a40, 0x40486a], near: { rocks: 16, wreck: 1 } },
  mustafar:   { kind: 'fire',  c: [0xff6a1c, 0x2a1a1a, 0x3e2a26, 0x5a403a], cloud: [0x3a2c2c, 0.5],  air: 0xff7a3a, sky: [0x7a2a1c, 0x3a2030], near: { rocks: 44, empire: 1 }, small: 0.9 },
  kheldar:    { kind: 'storm', c: [0x16263a, 0x3a3450, 0x5c5274, 0x9c90b4], cloud: [0x5e5684, 0.6],  air: 0xb47ae0, sky: [0x5a2e6c, 0x2c3a70], near: { rocks: 10, traffic: 5 } },
  exegol:     { kind: 'storm', c: [0x141020, 0x2a2440, 0x443a66, 0x8a7ac0], cloud: [0x5a4c88, 0.8],  air: 0x9a7aff, sky: [0x3a2470, 0x1c2c58], near: { rocks: 40, empire: 2 }, flash: 1 },
  orvane:     { kind: 'dust',  c: [0xc8b8a8, 0xb8683c, 0xd08850, 0xe8c090], cloud: [0xffe8d0, 0.16], air: 0xffb888, sky: [0x7a4430, 0x3a4470], near: { rocks: 22, traffic: 1 } },
  vell:       { kind: 'storm', c: [0x123248, 0x24506c, 0x4a7c98, 0xa8ccd8], cloud: [0xb8ccd8, 0.7],  air: 0x7ac0f0, sky: [0x1c4468, 0x403a68], near: { rocks: 12, empire: 1 }, flash: 1 },
  thane:      { kind: 'land',  c: [0x244a5a, 0x2c5a3a, 0x4a7a4c, 0xa8b4a0], cloud: [0xffffff, 0.44], air: 0xa0f0c0, sky: [0x2c6a5a, 0x4a5490], near: { rocks: 16, traffic: 1 } },
  kamino:     { kind: 'storm', c: [0x1c4c5c, 0x2c6a7a, 0x5a98a4, 0xc8e0e4], cloud: [0xd0e0e8, 0.72], air: 0x8ae0f0, sky: [0x245a70, 0x3a3a68], near: { rocks: 6, empire: 1 } },
  vorran:     { kind: 'rock',  c: [0x50565e, 0x767c84, 0x989ea4, 0xc0c4c8], cloud: [0xd8dce0, 0.12], air: 0xb8c8d8, sky: [0x40506a, 0x6a5a50], near: { rocks: 20, traffic: 4, empire: 1 }, small: 0.85 },
  halcyon:    { kind: 'none',  c: [0x606870, 0x808890, 0xa0a8b0, 0xc0c8d0], cloud: [0xffffff, 0],    air: 0xc0d0e0, sky: [0x3a5070, 0x5a4a70], near: { rocks: 60, wreck: 2 } },
  kesh:       { kind: 'dust',  c: [0x6a2a20, 0xa04a30, 0xc87048, 0xe0a888], cloud: [0xf8d8c0, 0.22], air: 0xff9a70, sky: [0x702c34, 0x34406c], near: { rocks: 26, empire: 1 } },
  deep:       { kind: 'rock',  c: [0x2a3040, 0x444c60, 0x646e84, 0x98a4b8], cloud: [0xffffff, 0],    air: 0x6a7ca0, sky: [0x24305a, 0x3a2a58], near: { rocks: 80 }, small: 0.4 },
};
