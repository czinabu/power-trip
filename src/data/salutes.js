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
const DOWN = [0.6, -0.75, -0.2];

export const SALUTES = {
  // II MAKASHI: a fencer's salute. The hilt to the lips, the blade straight up, a still beat, then away and onto the line
  makashi: [
    { dur: 1.05, light: 0.2, air: [0.62], keys: [
      { at: 0,    hand: [0.2, -0.1, 0.34], blade: [0.1, 0.8, 0.5], pole: DOWN, off: BACK },
      { at: 0.24, hand: [0.05, 0.3, 0.35], blade: [0, 1, 0.06], pole: DOWN, off: BACK, hold: true },
      { at: 0.5,  hand: [0.05, 0.32, 0.35], blade: [0, 1, 0.04], pole: DOWN, off: BACK, hold: true },
      { at: 0.76, hand: [0.56, -0.16, 0.28], blade: [0.66, -0.42, 0.62], pole: [0.8, -0.6, -0.2], off: BACK, twist: 0.2 },
    ] },
    // ...the same, and a small circle of the point before it settles
    { dur: 1.1, light: 0.2, air: [0.6], spins: [{ from: 0.56, to: 0.96, turns: 1, axis: [0.1, 0.1, 1] }], keys: [
      { at: 0,    hand: [0.2, -0.1, 0.34], blade: [0.1, 0.8, 0.5], pole: DOWN, off: BACK },
      { at: 0.24, hand: [0.05, 0.3, 0.35], blade: [0, 1, 0.06], pole: DOWN, off: BACK, hold: true },
      { at: 0.48, hand: [0.05, 0.32, 0.35], blade: [0, 1, 0.04], pole: DOWN, off: BACK, hold: true },
      { at: 0.7,  hand: [0.34, 0.06, 0.46], blade: [0.3, 0.42, 0.86], pole: [0.6, -0.8, -0.1], off: BACK },
    ] },
    // ...or curt: lit at arm's length with the point at the floor, and brought up to the line
    { dur: 0.85, light: 0.14, air: [0.46], keys: [
      { at: 0,    hand: [0.46, -0.24, 0.22], blade: [0.3, -0.7, 0.5], pole: DOWN, off: BACK },
      { at: 0.38, hand: [0.5, -0.2, 0.26], blade: [0.42, -0.66, 0.62], pole: DOWN, off: BACK, twist: 0.16, hold: true },
    ] },
  ],
  // III SORESU: Obi-Wan's. Lit low, one slow circle in front of him, and up into the guard with two fingers at the foe
  soresu: [
    { dur: 1.2, light: 0.1, air: [0.34, 0.8], keys: [
      { at: 0,    hand: [0.22, -0.26, 0.34], blade: [-0.3, -0.6, 0.74], pole: DOWN, off: LOOSE, sink: -0.05 },
      { at: 0.24, hand: [0.1, -0.2, 0.42], blade: [-0.84, -0.24, 0.48], pole: DOWN, off: LOOSE, twist: -0.1 },
      { at: 0.46, hand: [0.1, 0.06, 0.44], blade: [-0.6, 0.72, 0.36], pole: DOWN, off: LOOSE, twist: 0 },
      { at: 0.64, hand: [0.26, 0.14, 0.42], blade: [0.5, 0.8, 0.34], pole: [0.8, -0.6, -0.2], off: LOOSE, twist: 0.2, gaze: 0.4 },
      { at: 0.82, hand: [0.44, 0.06, 0.32], blade: [0.88, 0.02, 0.48], pole: [0.9, -0.5, -0.2], off: { hand: [-0.4, 0.0, 0.32], pole: [-0.6, -0.8, 0] }, twist: 0.44, gaze: 0.6, palm: 0.5 },
      { at: 1.0,  hand: [0.4, 0.42, 0.24], blade: [0.2, 0.3, 0.92], pole: [1, -0.3, -0.1], off: { hand: [-0.56, 0.18, 0.34], pole: [-0.7, -0.7, 0] }, twist: 0.7, gaze: 0.7, palm: 1 },
    ] },
    // ...or the wall first: the blade upright in both hands, and opened out from there
    { dur: 1.1, light: 0.16, air: [0.6], keys: [
      { at: 0,    hand: [0.2, -0.14, 0.36], blade: [0.05, 0.85, 0.5], pole: DOWN, off: LOOSE },
      { at: 0.32, hand: [0.06, 0.02, 0.42], blade: [-0.08, 1, 0.12], pole: DOWN, two: true, off: LOOSE, hold: true },
      { at: 0.52, hand: [0.06, 0.04, 0.42], blade: [-0.06, 1, 0.12], pole: DOWN, two: true, off: LOOSE, hold: true },
      { at: 0.82, hand: [0.36, 0.4, 0.3], blade: [0.3, 0.72, 0.62], pole: [1, -0.4, -0.1], off: { hand: [-0.44, 0.1, 0.42], pole: [-0.7, -0.7, 0] }, twist: 0.5, gaze: 0.6, palm: 1 },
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
