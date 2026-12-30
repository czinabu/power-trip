// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SALUTES: how each lightsaber form lights its blade when it has a moment to itself, on the way into its own ready guard.
// A form with none here lights with the plain spin of the hilt (anim/ease.js FLOURISH), as every form does in the reverse grip.
//
//   dur    s from the hilt in the hand to the ready guard          light  s into it the blade lights
//   keys   the hand on its way there, in chest space (data/poses.js has the words: hand, blade, pole, off, two, twist, gaze,
//          sink, lean, palm). `at` is s; `hold` comes to rest there instead of passing through. The last key, the form's own
//          ready guard, is added by itself, so a guard redrawn in data/poses.js is met wherever it goes
//   spins  whole turns of the blade laid over the keys: { from, to, turns, axis }
//   air    s at which the blade is heard cutting the air
// player/anim/salute.js draws them, player/holster.js says when. docs/animation-guidelines.md, "Lighting the blade".

export const SALUTE = {
  again: 120,      // s of play after one before the next comes by itself (holding the key still asks for one)
  near: 4,         // m: a foe this close, and there is no time for it
  aimed: 16,       // m: ...or one this close with a blow or a shot already on its way
  calm: 2,         // s since you were last hurt
  settle: 0.26,    // s the arms take from the belt into the first key
  runOut: 0.4,     // s: running, its last stretch goes over into the form's run instead
  runTwist: 0.35,  // the share of the body's turn kept on the run
};

const BACK = { hand: [-0.2, -0.02, -0.27], pole: [-1, 0, -0.1] };      // Makashi's free hand, at the small of the back
const LOOSE = { hand: [-0.42, -0.3, 0.12], pole: [-0.5, -0.8, -0.3] };
const AHEAD = { hand: [-0.36, -0.14, 0.34], pole: [-0.6, -0.8, -0.1] };   // ...held off ahead of him, out of a turning blade's way
const DOWN = [0.6, -0.75, -0.2], OUT = [0.9, -0.5, -0.2];

export const SALUTES = {
  // II MAKASHI: a fencer's salute. The hilt to the lips, the blade straight up, a still beat, then away and onto the line
  makashi: [
    { dur: 1.05, light: 0.2, air: [0.62], keys: [
      { at: 0,    hand: [0.2, -0.1, 0.34], blade: [0.1, 0.8, 0.5], pole: DOWN, off: BACK },
      { at: 0.24, hand: [0.05, 0.3, 0.35], blade: [0, 1, 0.06], pole: DOWN, off: BACK, hold: true },
      { at: 0.5,  hand: [0.05, 0.32, 0.35], blade: [0, 1, 0.04], pole: DOWN, off: BACK, hold: true },
      { at: 0.76, hand: [0.56, -0.16, 0.28], blade: [0.66, -0.42, 0.62], pole: [0.8, -0.6, -0.2], off: BACK, twist: 0.2 },
    ] },
    // ...the same, and one easy turn of the blade off the wrist, down beside him, before it finds the line
    { dur: 1.1, light: 0.2, air: [0.62], spins: [{ from: 0.46, to: 0.92, turns: 1, axis: [1, 0, 0.08] }], keys: [
      { at: 0,    hand: [0.2, -0.1, 0.34], blade: [0.1, 0.8, 0.5], pole: DOWN, off: BACK },
      { at: 0.24, hand: [0.05, 0.3, 0.35], blade: [0, 1, 0.06], pole: DOWN, off: BACK, hold: true },
      { at: 0.44, hand: [0.05, 0.32, 0.35], blade: [0, 1, 0.04], pole: DOWN, off: BACK, hold: true },
      { at: 0.68, hand: [0.48, 0.0, 0.32], blade: [0.14, 0.8, 0.58], pole: [0.8, -0.6, -0.2], off: BACK, twist: 0.12 },
    ] },
    // ...or curt: lit at arm's length with the point at the floor, and brought up to the line
    { dur: 0.85, light: 0.14, air: [0.46], keys: [
      { at: 0,    hand: [0.46, -0.24, 0.22], blade: [0.3, -0.7, 0.5], pole: DOWN, off: BACK },
      { at: 0.38, hand: [0.5, -0.2, 0.26], blade: [0.42, -0.66, 0.62], pole: DOWN, off: BACK, twist: 0.16, hold: true },
    ] },
  ],
  // III SORESU: Obi-Wan's. The Obi-Ani: one turn beside him, the blade whipped round behind the head, then low behind the back and out
  // past the hip, up into the guard with two fingers at the foe. (The keys go round him: the blade is never through the head or the body)
  soresu: [
    { dur: 1.5, light: 0.1, air: [0.24, 0.58, 0.9], spins: [{ from: 0.03, to: 0.46, turns: 1, axis: [1, 0, 0] }], keys: [
      { at: 0,    hand: [0.44, -0.24, 0.26], blade: [0.3, -0.45, 0.84], pole: DOWN, off: LOOSE },
      { at: 0.4,  hand: [0.44, 0.16, 0.24], blade: [0.12, 0.94, -0.3], pole: OUT, off: AHEAD, twist: 0.1 },
      { at: 0.52, hand: [0.4, 0.42, 0.06], blade: [0.1, 0.36, -0.93], pole: OUT, off: AHEAD, twist: 0.16 },
      { at: 0.6,  hand: [0.34, 0.6, -0.04], blade: [-0.74, 0.44, -0.5], pole: OUT, off: AHEAD, twist: 0.1 },
      { at: 0.67, hand: [0.36, 0.64, 0.1], blade: [-0.4, 0.9, 0.1], pole: OUT, off: AHEAD, twist: 0.06 },
      { at: 0.74, hand: [0.38, 0.44, 0.28], blade: [0.2, 0.6, 0.78], pole: OUT, off: AHEAD, twist: 0.04 },
      { at: 0.81, hand: [0.44, 0.12, 0.34], blade: [0.72, 0.1, 0.68], pole: OUT, off: AHEAD, twist: 0.1 },
      { at: 0.91, hand: [0.46, -0.24, 0.06], blade: [0.6, -0.36, -0.7], pole: OUT, off: AHEAD, twist: 0.2 },
      { at: 1.01, hand: [0.36, -0.32, -0.16], blade: [-0.72, -0.2, -0.66], pole: [0.9, -0.1, -0.4], off: AHEAD, twist: 0.26 },
      { at: 1.13, hand: [0.46, -0.3, -0.02], blade: [0.46, -0.4, -0.8], pole: OUT, off: AHEAD, twist: 0.36, gaze: 0.3 },
      { at: 1.26, hand: [0.54, -0.04, 0.2], blade: [0.86, 0.06, 0.5], pole: OUT, off: { hand: [-0.5, 0.1, 0.34], pole: [-0.6, -0.8, 0] }, twist: 0.5, gaze: 0.6, palm: 0.6 },
    ] },
    // ...or the wall first: the blade upright in both hands, and one easy turn off the wrist as he opens out from there
    { dur: 1.15, light: 0.14, air: [0.56], spins: [{ from: 0.4, to: 0.86, turns: 1, axis: [1, 0, 0.1] }], keys: [
      { at: 0,    hand: [0.2, -0.14, 0.36], blade: [0.05, 0.85, 0.5], pole: DOWN, off: LOOSE },
      { at: 0.26, hand: [0.06, 0.02, 0.42], blade: [-0.08, 1, 0.12], pole: DOWN, two: true, off: LOOSE, hold: true },
      { at: 0.4,  hand: [0.08, 0.04, 0.42], blade: [-0.06, 1, 0.12], pole: DOWN, two: true, off: LOOSE },
      { at: 0.62, hand: [0.46, 0.0, 0.34], blade: [0.1, 0.9, 0.36], pole: OUT, off: { hand: [-0.36, -0.06, 0.36], pole: [-0.7, -0.7, 0] }, twist: 0.3, gaze: 0.4 },
      { at: 0.88, hand: [0.46, 0.3, 0.28], blade: [0.26, 0.6, 0.74], pole: [1, -0.4, -0.1], off: { hand: [-0.5, 0.12, 0.38], pole: [-0.7, -0.7, 0] }, twist: 0.56, gaze: 0.65, palm: 1 },
    ] },
  ],
  // IV ATARU: quick. The blade whirled off the wrist beside him, caught in both hands as he drops into the crouch
  ataru: [
    { dur: 0.95, light: 0.08, air: [0.16, 0.42], spins: [{ from: 0.06, to: 0.62, turns: 2, axis: [1, 0, 0.12] }], keys: [
      { at: 0,    hand: [0.42, -0.2, 0.26], blade: [0.12, 0.5, 0.86], pole: DOWN, off: LOOSE, sink: -0.06 },
      { at: 0.34, hand: [0.5, 0.0, 0.32], blade: [0.1, 0.6, 0.8], pole: DOWN, off: { hand: [-0.46, -0.1, 0.2], pole: [-0.5, -0.8, -0.3] }, twist: 0.16, sink: -0.08 },
      { at: 0.64, hand: [0.3, 0.02, 0.38], blade: [0.06, 0.78, 0.62], pole: [0.8, -0.6, -0.2], off: { hand: [-0.16, -0.1, 0.34], pole: [-0.5, -0.8, -0.2] }, twist: -0.1 },
      { at: 0.78, hand: [0.12, -0.14, 0.34], blade: [-0.24, 0.72, 0.65], pole: [0.85, -0.5, -0.2], two: true, off: LOOSE, twist: -0.36, sink: 0.07 },
    ] },
    // ...or the other way round, under and up
    { dur: 0.95, light: 0.08, air: [0.16, 0.42], spins: [{ from: 0.06, to: 0.62, turns: -2, axis: [1, 0, -0.12] }], keys: [
      { at: 0,    hand: [0.42, -0.2, 0.26], blade: [0.12, 0.5, 0.86], pole: DOWN, off: LOOSE, sink: -0.06 },
      { at: 0.36, hand: [0.52, 0.1, 0.28], blade: [0.12, 0.6, 0.8], pole: [0.8, -0.6, -0.2], off: { hand: [-0.5, 0.0, 0.2], pole: [-0.5, -0.8, -0.3] }, twist: 0.2, sink: -0.08 },
      { at: 0.64, hand: [0.3, 0.06, 0.38], blade: [0.06, 0.78, 0.62], pole: [0.8, -0.6, -0.2], off: { hand: [-0.16, -0.1, 0.34], pole: [-0.5, -0.8, -0.2] }, twist: -0.1 },
      { at: 0.78, hand: [0.12, -0.14, 0.34], blade: [-0.24, 0.72, 0.65], pole: [0.85, -0.5, -0.2], two: true, off: LOOSE, twist: -0.36, sink: 0.07 },
    ] },
  ],
};
