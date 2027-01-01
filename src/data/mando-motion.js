// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MANDALORIAN IN MOTION: how his arms and trunk ride the stride, and how his whole body hangs under the pack
// (player/anim/mando-motion.js draws it; his legs on the ground are data/strides.js). Shown only: speeds, thrust, fuel and
// timings are data/mando.js and data/mobility.js, and nothing here touches them.
//
// Most of it is springs: [how quick (rad/s), how damped (1 = no overshoot)]. A limb with a slower spring than its neighbour
// arrives after it, which is what makes one move run into the next.
//
// Arm poses are [shoulder: + back, turned in, out from the body · elbow bend · wrist] (rad), the same for either arm.
// Leg poses are [left hip, left knee, right hip, right knee, spread, left toes, right toes]: a hip − is the thigh forward, toes + pointed.

export const MANDO_MOTION = {
  /* ON THE GROUND: each arm swings from the shoulder with the stride whenever its own hand is free, so firing the pistol
     stops one arm and a gadget the other, and never both */
  arms: {
    on: [10, 1], off: [30, 1],      // the swing coming back to a freed arm, and leaving one that has work
    free: { swing: 0.98, bend: 1, out: 0.13, wrist: 0 },
    gun: { swing: 0.8, bend: 1, out: 0.15, wrist: 0.35 },   // the hand with a blaster in it: a little stiffer
    base: 0.10, back: 0.82, close: 0.62, open: 0.34, inward: 0.3, outBack: 0.1,   // hangs a touch behind; armour and pack limit the backswing; the elbow closes in front, opens behind; the hand crosses in front, the elbow leaves the ribs behind
    fore: [34, 0.75],               // the forearm trails the upper arm
    busy: 0.72,                     // how much of the swing is left in one arm while the other shoots or works a gadget
  },
  trunk: { nod: 0.05, late: 0.09, head: 0.7 },   // the plate coming down on each footfall: how far the trunk gives (rad), how late in the cycle, and how much of it the helmet takes back out
  // A LONG GUN on the run comes up across the chest, clear of the knees, and rides the shoulders' swing a beat late
  port: { from: 2.5, full: 6, hand: [0.15, -0.12, 0.25], dir: [-0.7, 0.56, 0.44], sway: 0.055, dip: 0.04, tilt: 0.2, spring: [20, 0.6] },

  /* IN THE AIR */
  air: {
    lean: [8.5, 0.62], steady: [12, 1],      // the body under the pack; with a gun up it holds still
    pitch: 0.3, roll: 0.3, push: 0.013, shove: 0.017, most: 0.55,   // lean at full speed, and per m/s² of speeding up (or slowing: he sits back on the jets) and of going sideways
    aiming: 0.5,
    wander: { hover: 0.05, fly: 0.02 },      // the pack hunting for its balance (rad)
    bob: 0.035,                              // ...and the hover riding up and down (m)
    legs: [[11, 0.62], [9, 0.6]],            // left, right: the right one follows
    knees: [[13, 0.62], [10.5, 0.6]],
    swing: 0.014, swingMost: 0.34,            // the legs left behind when he speeds up, thrown forward when he slows (rad per m/s²)
    side: 0.014, sideMost: 0.3,
    tread: { hover: 0.13, fall: 0.2, fly: 0.05, rate: 2.5 },
    light: 0.13,                             // s after ignition the knees are still coming up before the legs are shot straight
    tap: 0.1,                                // s the pack is lit before a jump becomes a flight
    fallFrom: 0.8, fallFull: 1.3,            // s of a plain fall before it stops being a jump
    kick: 0.5,                               // how far an air dodge gathers him up
    thrown: { lean: 0.72, legs: 0.42, hold: 0.09, gone: 0.2, spring: [19, 0.72], ebb: 0.72 },   // ...and throws him over the way he dodges (rad), his legs left behind (rad): for how long (s), and how quickly he goes · how much less he leans on the speed dying away after it
  },
  legs: {
    light:  [-0.62, 1.15, -0.4, 1.0, 0.06, 0.2, 0.2],
    climb:  [-0.1, 0.24, 0.1, 0.18, 0.03, 0.75, 0.85],
    cruise: [-0.4, 0.95, 0.12, 0.5, 0.05, 0.45, 0.75],
    hover:  [-0.32, 0.68, 0.0, 0.42, 0.08, 0.4, 0.6],
    fall:   [-0.62, 1.0, -0.12, 0.78, 0.13, 0.2, 0.4],
    gather: [-1.15, 1.7, -0.85, 1.6, 0.05, 0.4, 0.5],
    boost:  [0.0, 0.12, 0.05, 0.26, 0.04, 0.8, 0.9],
    brake:  [-0.6, 0.8, -0.3, 0.6, 0.1, -0.1, 0.1],
    land:   [-0.5, 0.5, -0.18, 0.46, 0.09, -0.05, 0.05],
    step:   [-0.66, 0.42, 0.36, 0.85, 0.05, -0.1, 0.55],   // coming down with way on: the left boot out to run on from (anim/gait.js takes the stride up from it)
  },
  airArms: {
    spring: [[10, 0.6], [8.5, 0.58]],        // the gun arm, the free arm
    climb:  { gun: [0.16, 0, 0.2, 0.4, 0.1], free: [0.3, 0, 0.3, 0.35, 0] },
    cruise: { gun: [0.2, 0, 0.3, 0.55, 0.1], free: [0.42, 0, 0.46, 0.6, 0] },
    hover:  { gun: [0.02, 0, 0.3, 0.6, 0.1], free: [0.05, 0, 0.5, 0.7, 0] },
    fall:   { gun: [-0.25, 0, 0.46, 0.95, 0.25], free: [-0.42, 0, 0.6, 1.0, 0] },
    boostGun: [0.42, 0, 0.2, 0.16, 0],       // laid out on the boost: the gun arm back along his side, the other fist leading
    roll: 0.5,                               // the arm on the low side of a bank comes out further (per rad)
    float: 0.009,                            // arms up as the pack lets go, pressed down as it lights (rad per m/s²)
    long: { side: 0.12, up: 0.0022, most: 0.06 },   // a long gun in both hands drifts instead (m per rad of roll; per m/s²)
  },
  join: { time: 0.16, pace: 15, lead: 1.7, quick: 30 },   // the legs handed back to the stride: for this long no joint turns faster than `pace` (rad/s; the leg he lands on × lead), and what was held back then fades
  boost: { bank: 0.02, bankMost: 0.5, scissor: 0.09, rate: 6.5, spring: [8, 0.72], twist: 0.35 },

  /* CHANGING GUNS: the hand goes to where the gun is kept and comes up with it. s: down to it, and all of it */
  draw: { at: 0.09, time: 0.36,
    pistol: { hand: [0.29, -0.42, -0.03], dir: [0.04, -0.98, 0.18], up: [0, 0.2, 1] },
    long:   { hand: [0.3, 0.42, 0.04], dir: [-0.25, 0.95, -0.15], up: [0, 0.2, 1] } },
  // VENTING a blaster: up before him and tipped over, the coils to the air, then flicked shut
  vent: { hand: [0.2, 0.0, 0.36], dir: [0.12, 0.5, 0.86], up: [0.85, 0.5, -0.2] },
};
