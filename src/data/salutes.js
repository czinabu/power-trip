// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SALUTES: how each lightsaber form lights its blade when it has a moment to itself, on the way into its own ready guard.
// A form with none here lights with the plain spin of the hilt (anim/ease.js FLOURISH), as every form does in another grip than its own (SALUTE_GRIP).
//
//   dur    s from the hilt in the hand to the ready guard          light  s into it the blade lights
//   keys   the hand on its way there, in chest space (data/poses.js has the words: hand, blade, pole, off, two, twist, gaze,
//          sink, lean, palm). `at` is s; `hold` comes to rest there instead of passing through. The last key, the form's own
//          ready guard, is added by itself, so a guard redrawn in data/poses.js is met wherever it goes
//   spins  whole turns of the blade laid over the keys: { from, to, turns, axis }
//   air    s at which the blade is heard cutting the air
//   aim    the hilt turns straight from how it hung at the belt into the first key (`even` ones always do)
//   light2 (Jar'Kai) s into it the second blade lights; a key's `offBlade` is where that one points
//   even   for a spin drawn as keys: `at` only spaces the keys, and the blade goes along them at one steady pace over `dur`, slowing
//          only as it comes into the guard (anim/salute.js). Not with `spins` or `hold`
// player/anim/salute.js draws them, player/holster.js says when. docs/animation-guidelines.md, "Lighting the blade".

export const SALUTE = {
  again: 120,      // s of play after one before the next comes by itself (your own press of the key always plays one)
  near: 4,         // m: a foe this close, and there is no time for it
  aimed: 16,       // m: ...or one this close with a blow or a shot already on its way
  calm: 2,         // s since you were last hurt
  settle: 0.26,    // s the arms take from the belt into the first key
  runOut: 0.4,     // s: running, its last stretch goes over into the form's run instead
  runTwist: 0.35,  // the share of the body's turn kept on the run
};

// the grip a form's are drawn in, where it isn't the plain one (Jar'Kai: both hands in the plain one)
export const SALUTE_GRIP = { shien: 'reverse' };

const BACK = { hand: [-0.2, -0.02, -0.27], pole: [-1, 0, -0.1] };      // Makashi's free hand, at the small of the back
const LOOSE = { hand: [-0.42, -0.3, 0.12], pole: [-0.5, -0.8, -0.3] };
const OPEN = { hand: [-0.58, 0.02, 0.3], pole: [-0.7, -0.7, -0.2] };   // ...held out ahead of him, out of a turning blade's way
const IN = { hand: [-0.46, -0.04, 0.4], pole: [-0.6, -0.8, -0.1] };      // ...and drawn in as the blade comes down past the front
const REACH = { hand: [-0.56, 0.12, 0.36], pole: [-0.7, -0.7, 0] };      // ...and on its way to the two fingers at the foe
const DOWN = [0.6, -0.75, -0.2], OUT = [0.9, -0.5, -0.2], BEHIND = [0.85, 0.1, -0.5];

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
  // III SORESU: Obi-Wan's. The Obi-Ani: off the belt into a low turn round behind the waist, the arm lifts as the blade comes up over
  // the shoulder, a high turn round behind the head, and the end of that is the guard, two fingers at the foe. The blade only ever turns
  // the one way, at one pace. The wrist is what it turns about: it keeps its place beside the hip through the low turn and beside the
  // head through the high one, and the hand goes round it (so the hand's keys make a small circle; tools/shots/salutes.mjs TURNS=1
  // prints where the wrist is). Behind him, seen from the back: right, down, left, up, and steeply up past the head
  soresu: [
    { dur: 0.96, light: 0.11, air: [0.24, 0.42, 0.7], even: true, keys: [
      { at: 0,    hand: [0.42, -0.16, 0.24],  blade: [0.14, -0.72, -0.68],  pole: DOWN, off: OPEN },
      { at: 0.1,  hand: [0.45, -0.11, 0.06],   blade: [0.16, 0.98, 0.0],     pole: OUT, off: OPEN },
      { at: 0.2,  hand: [0.38, -0.12, 0.09],   blade: [0.4, 0.3, 0.87],      pole: OUT, off: IN },
      { at: 0.29, hand: [0.39, -0.06, 0.09],   blade: [0.9, -0.42, 0.12],    pole: OUT, off: IN, twist: 0.06 },
      { at: 0.37, hand: [0.43, -0.08, 0.12],   blade: [0.2, -0.4, -0.9],     pole: BEHIND, off: OPEN, twist: 0.12 },
      { at: 0.45, hand: [0.46, -0.13, 0.08],   blade: [-0.76, 0.02, -0.65],  pole: BEHIND, off: OPEN, twist: 0.16 },
      { at: 0.53, hand: [0.5, -0.06, 0.08],    blade: [-0.4, 0.8, -0.45],    pole: BEHIND, off: OPEN, twist: 0.1 },
      { at: 0.62, hand: [0.5, 0.25, 0.09],     blade: [0.2, 0.97, 0.1],      pole: OUT, off: OPEN, twist: 0.02 },
      { at: 0.7,  hand: [0.41, 0.49, 0.06],    blade: [0.55, 0.35, 0.75],    pole: OUT, off: IN, twist: 0.02 },
      { at: 0.78, hand: [0.4, 0.59, 0.03],     blade: [0.95, -0.25, 0.1],    pole: OUT, off: IN, twist: 0.1, gaze: 0.1 },
      { at: 0.86, hand: [0.4, 0.65, -0.05],    blade: [0.25, -0.76, -0.6],   pole: OUT, off: OPEN, twist: 0.26, gaze: 0.2, palm: 0.2 },
      { at: 0.94, hand: [0.33, 0.63, -0.07],   blade: [-0.62, 0.1, -0.78],  pole: OUT, off: REACH, twist: 0.42, gaze: 0.35, palm: 0.5 },
      { at: 1.02, hand: [0.31, 0.6, 0.06],     blade: [-0.25, 0.96, -0.12],    pole: OUT, off: REACH, twist: 0.6, gaze: 0.5, palm: 0.8 },
    ] },
    // ...or quick: one flip off the wrist beside him, and the end of the flip is the guard itself
    { dur: 0.54, light: 0.11, air: [0.17, 0.37], even: true, keys: [
      { at: 0,    hand: [0.4, -0.18, 0.28],   blade: [0.14, -0.72, -0.68],  pole: DOWN, off: OPEN },
      { at: 0.1,  hand: [0.46, 0.0, 0.28],     blade: [0.16, 0.98, 0.0],     pole: OUT, off: OPEN },
      { at: 0.2,  hand: [0.45, -0.02, 0.34],  blade: [0.2, -0.05, 0.97],    pole: OUT, off: OPEN, twist: 0.04, gaze: 0.2 },
      { at: 0.3,  hand: [0.48, 0.0, 0.24],    blade: [0.22, -0.97, 0.0],    pole: OUT, off: REACH, twist: 0.2, gaze: 0.35, palm: 0.4 },
      { at: 0.4,  hand: [0.5, 0.14, 0.13],    blade: [0.26, -0.06, -0.96],  pole: OUT, off: REACH, twist: 0.38, gaze: 0.5, palm: 0.7 },
      { at: 0.5,  hand: [0.47, 0.36, 0.1],    blade: [0.2, 0.9, -0.38],     pole: OUT, off: REACH, twist: 0.56, gaze: 0.6, palm: 1 },
      { at: 0.6,  hand: [0.36, 0.52, 0.15],   blade: [-0.4, 0.78, 0.48],    pole: [1, -0.3, -0.1], off: REACH, twist: 0.72, gaze: 0.7, palm: 1 },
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
  // V DJEM SO: weight. Lit low behind him with the shoulders wound up, a beat, and one great swing up past the front and over the shoulder,
  // the second hand closing on the hilt as it comes to rest cocked beside his ear
  djemso: [
    { dur: 0.94, light: 0.12, air: [0.37], aim: true, keys: [
      { at: 0,    hand: [0.44, -0.16, 0.12],  blade: [0.3, -0.6, -0.74],    pole: DOWN, off: OPEN, twist: 0.2 },
      { at: 0.22, hand: [0.46, -0.14, -0.06], blade: [0.42, -0.36, -0.83],  pole: BEHIND, off: OPEN, twist: 0.46, sink: -0.05 },
      { at: 0.3,  hand: [0.47, -0.15, -0.06], blade: [0.5, -0.38, -0.78],   pole: BEHIND, off: OPEN, twist: 0.5, sink: -0.06, hold: true },
      { at: 0.42, hand: [0.48, -0.1, 0.16],   blade: [0.88, -0.38, 0.28],   pole: OUT, off: IN, twist: 0.22, sink: -0.04 },
      { at: 0.51, hand: [0.38, 0.02, 0.34],   blade: [0.42, 0.2, 0.88],     pole: OUT, off: IN, twist: -0.02 },
      { at: 0.6,  hand: [0.26, 0.18, 0.36],   blade: [0.12, 0.92, 0.38],    pole: [0.8, -0.55, -0.2], two: true, off: IN, twist: 0.0 },
      { at: 0.72, hand: [0.17, 0.24, 0.27],   blade: [0.2, 0.84, -0.5],     pole: [0.8, -0.55, -0.2], two: true, off: IN, twist: 0.16 },
    ] },
    // ...or one full, heavy wheel of the blade beside him that comes up behind into the same place
    { dur: 0.9, light: 0.11, air: [0.3, 0.52], even: true, keys: [
      { at: 0,    hand: [0.42, -0.16, 0.24],  blade: [0.14, -0.72, -0.68],  pole: DOWN, off: OPEN },
      { at: 0.1,  hand: [0.44, 0.02, 0.2],    blade: [0.16, 0.98, 0.0],     pole: OUT, off: OPEN, twist: 0.06 },
      { at: 0.2,  hand: [0.42, 0.06, 0.24],   blade: [0.3, 0.3, 0.9],       pole: OUT, off: IN, twist: -0.04 },
      { at: 0.3,  hand: [0.42, 0.0, 0.2],     blade: [0.92, -0.32, 0.12],   pole: OUT, off: IN, twist: 0.04 },
      { at: 0.4,  hand: [0.44, 0.0, 0.12],    blade: [0.52, -0.2, -0.83],   pole: OUT, off: IN, twist: 0.26 },
      { at: 0.5,  hand: [0.34, 0.12, 0.16],   blade: [0.3, 0.36, -0.88],    pole: [0.8, -0.55, -0.2], off: IN, two: true, twist: 0.3 },
    ] },
  ],
  // V SHIEN, in its reversed grip: the same weight the other way about. Lit trailing behind him, a beat, and the blade swung up past the
  // front and over the shoulder to where it came from: raked down and back, the free hand out ahead
  shien: [
    { dur: 0.92, light: 0.12, air: [0.38], aim: true, keys: [
      { at: 0,    hand: [0.42, -0.2, 0.18],   blade: [0.3, -0.3, -0.9],     pole: DOWN, off: OPEN },
      { at: 0.22, hand: [0.44, -0.2, 0.04],   blade: [0.5, -0.36, -0.79],   pole: BEHIND, off: OPEN, twist: 0.3 },
      { at: 0.3,  hand: [0.44, -0.2, 0.04],   blade: [0.54, -0.38, -0.75],  pole: BEHIND, off: OPEN, twist: 0.32, hold: true },
      { at: 0.41, hand: [0.46, -0.04, 0.22],  blade: [0.88, -0.38, 0.28],   pole: OUT, off: IN, twist: 0.1 },
      { at: 0.5,  hand: [0.4, 0.14, 0.34],    blade: [0.4, 0.24, 0.88],     pole: OUT, off: IN, twist: -0.12 },
      { at: 0.59, hand: [0.38, 0.22, 0.3],    blade: [0.2, 0.96, 0.18],     pole: OUT, off: IN, twist: -0.2 },
      { at: 0.69, hand: [0.4, 0.08, 0.22],    blade: [0.44, 0.44, -0.78],   pole: OUT, off: { hand: [-0.52, 0.08, 0.42], pole: [-0.7, -0.5, -0.3] }, twist: -0.2 },
    ] },
    // ...or quick: one turn off the wrist, over and down, that ends trailing
    { dur: 0.62, light: 0.13, air: [0.2, 0.4], even: true, keys: [
      { at: 0,    hand: [0.42, -0.16, 0.24],  blade: [0.44, -0.3, -0.85],     pole: DOWN, off: OPEN },
      { at: 0.1,  hand: [0.44, -0.04, 0.22],  blade: [0.2, 0.9, -0.38],     pole: OUT, off: OPEN },
      { at: 0.2,  hand: [0.44, -0.04, 0.24],  blade: [0.3, 0.3, 0.9],       pole: OUT, off: IN, twist: -0.04 },
      { at: 0.3,  hand: [0.44, -0.12, 0.2],   blade: [0.86, -0.44, 0.2],    pole: OUT, off: { hand: [-0.52, 0.08, 0.42], pole: [-0.7, -0.5, -0.3] }, twist: -0.1 },
    ] },
  ],
  // VI NIMAN: calm. Straight up to the centre and lit there, a still breath behind the blade, and the free hand opens
  niman: [
    { dur: 1.0, light: 0.24, aim: true, keys: [
      { at: 0,    hand: [0.26, -0.18, 0.32],  blade: [0.08, 0.6, 0.6],      pole: DOWN, off: { hand: [-0.3, -0.24, 0.26], pole: [-0.5, -0.85, 0] } },
      { at: 0.28, hand: [0.03, 0.02, 0.42],   blade: [0, 1, 0.04],          pole: [0.7, -0.7, -0.1], off: { hand: [-0.12, -0.1, 0.36], pole: [-0.6, -0.8, 0] }, hold: true },
      { at: 0.58, hand: [0.03, 0.04, 0.42],   blade: [0, 1, 0.03],          pole: [0.7, -0.7, -0.1], off: { hand: [-0.13, -0.06, 0.38], pole: [-0.6, -0.8, 0] }, hold: true },
    ] },
    // ...or one easy turn off the wrist on the way there
    { dur: 0.8, light: 0.11, air: [0.24], even: true, keys: [
      { at: 0,    hand: [0.42, -0.16, 0.24],  blade: [0.14, -0.72, -0.68],  pole: DOWN, off: LOOSE },
      { at: 0.1,  hand: [0.44, -0.06, 0.22],  blade: [0.16, 0.98, 0.0],     pole: OUT, off: LOOSE },
      { at: 0.2,  hand: [0.4, -0.08, 0.26],   blade: [0.24, 0.1, 0.97],     pole: OUT, off: LOOSE },
      { at: 0.3,  hand: [0.42, -0.06, 0.22],  blade: [0.86, -0.5, 0.1],     pole: OUT, off: LOOSE, twist: 0.06 },
      { at: 0.4,  hand: [0.42, -0.04, 0.16],  blade: [0.5, -0.14, -0.86],   pole: OUT, off: IN, twist: 0.14 },
      { at: 0.5,  hand: [0.32, -0.02, 0.28],  blade: [0.16, 0.96, -0.2],    pole: [0.8, -0.6, -0.2], off: IN, twist: 0.16, palm: 0.6 },
    ] },
  ],
  // VII JUYO: no ceremony. Wound back like a spring, and the blade is lit by the snap forward itself
  juyo: [
    { dur: 0.72, light: 0.24, air: [0.27], aim: true, keys: [
      { at: 0,    hand: [0.42, -0.1, 0.12],   blade: [0.3, 0.3, -0.9],      pole: DOWN, off: { hand: [-0.4, 0.1, 0.36], pole: [-0.6, -0.6, -0.3] }, twist: 0.2 },
      { at: 0.25, hand: [0.44, 0.16, -0.06],  blade: [0.42, 0.42, -0.8],    pole: [0.9, -0.2, -0.4], off: { hand: [-0.3, 0.2, 0.48], pole: [-0.6, -0.6, -0.3] }, twist: 0.5, sink: -0.05, hold: true },
      { at: 0.32, hand: [0.46, 0.16, 0.2],    blade: [0.5, 0.8, 0.34],      pole: [0.9, -0.3, -0.3], off: { hand: [-0.36, 0.24, 0.4], pole: [-0.6, -0.6, -0.3] }, twist: 0.1, lean: 0.06 },
      { at: 0.4,  hand: [0.28, -0.04, 0.54],  blade: [0.1, 0.08, 0.99],     pole: [0.8, -0.4, -0.4], off: { hand: [-0.46, 0.3, 0.2], pole: [-0.6, -0.6, -0.3] }, twist: -0.14, lean: 0.2, hold: true },
    ] },
    // ...or two savage turns, one on the heels of the other, that stop dead
    { dur: 0.62, light: 0.08, air: [0.12, 0.26, 0.4], even: true, keys: [
      { at: 0,    hand: [0.42, -0.16, 0.24],  blade: [0.14, -0.72, -0.68],  pole: DOWN, off: OPEN },
      { at: 0.1,  hand: [0.44, -0.02, 0.2],   blade: [0.16, 0.98, 0.0],     pole: OUT, off: OPEN },
      { at: 0.2,  hand: [0.42, -0.02, 0.24],  blade: [0.3, 0.1, 0.95],      pole: OUT, off: OPEN, lean: 0.04 },
      { at: 0.3,  hand: [0.44, -0.02, 0.18],  blade: [0.86, -0.5, 0.1],     pole: OUT, off: OPEN, twist: 0.1, lean: 0.06 },
      { at: 0.4,  hand: [0.46, 0.0, 0.1],     blade: [0.4, -0.1, -0.9],     pole: OUT, off: OPEN, twist: 0.3, lean: 0.06 },
      { at: 0.5,  hand: [0.46, 0.04, 0.16],   blade: [0.24, 0.96, -0.1],    pole: OUT, off: { hand: [-0.42, 0.24, 0.36], pole: [-0.6, -0.6, -0.3] }, twist: 0.2, lean: 0.12 },
    ] },
  ],
  // JAR'KAI: the lead blade first, laid across him; a beat; and the second lights as it comes up to cross it. Then the two part
  jarkai: [
    { dur: 1.2, light: 0.16, light2: 0.46, air: [0.8, 0.88], aim: true, keys: [
      { at: 0,    hand: [0.3, -0.16, 0.34],   blade: [-0.1, 0.8, 0.5],      pole: DOWN, off: { hand: [-0.36, -0.36, 0.2], pole: [-0.5, -0.4, -0.7] }, offBlade: [-0.2, -0.6, 0.76] },
      { at: 0.26, hand: [0.2, 0.06, 0.48],    blade: [-0.6, 0.78, 0.12],    pole: [0.7, -0.75, -0.1], off: { hand: [-0.36, -0.32, 0.26], pole: [-0.5, -0.5, -0.6] }, offBlade: [-0.2, -0.3, 0.93], gaze: 1, hold: true },
      { at: 0.44, hand: [0.2, 0.06, 0.48],    blade: [-0.6, 0.78, 0.12],    pole: [0.7, -0.75, -0.1], off: { hand: [-0.36, -0.2, 0.36], pole: [-0.6, -0.7, -0.3] }, offBlade: [-0.1, 0.3, 0.94], gaze: 1, hold: true },
      { at: 0.62, hand: [0.2, 0.08, 0.48],    blade: [-0.6, 0.78, 0.12],    pole: [0.7, -0.75, -0.1], off: { hand: [-0.2, 0.08, 0.54], pole: [-0.7, -0.75, -0.1] }, offBlade: [0.6, 0.78, 0.18], gaze: 1, hold: true },
      { at: 0.78, hand: [0.2, 0.1, 0.48],     blade: [-0.62, 0.77, 0.12],   pole: [0.7, -0.75, -0.1], off: { hand: [-0.2, 0.1, 0.54], pole: [-0.7, -0.75, -0.1] }, offBlade: [0.62, 0.77, 0.18], gaze: 1, hold: true },
      { at: 0.93, hand: [0.42, 0.1, 0.44],    blade: [0.4, 0.62, 0.68],     pole: [0.7, -0.7, -0.2], off: { hand: [-0.42, 0.1, 0.46], pole: [-0.7, -0.7, -0.2] }, offBlade: [-0.46, 0.6, 0.66], gaze: 1 },
    ] },
    // ...or a flip off each wrist, one and then the other, down into the guard
    { dur: 1.0, light: 0.11, light2: 0.46, air: [0.24, 0.62], even: true, keys: [
      { at: 0,    hand: [0.42, -0.16, 0.24],  blade: [0.14, -0.72, -0.68],  pole: DOWN, off: { hand: [-0.42, -0.36, 0.14], pole: [-0.5, -0.4, -0.7] }, offBlade: [-0.14, -0.72, -0.68] },
      { at: 0.1,  hand: [0.45, -0.06, 0.22],  blade: [0.16, 0.98, 0.0],     pole: OUT, off: { hand: [-0.42, -0.34, 0.16], pole: [-0.5, -0.4, -0.7] }, offBlade: [-0.14, -0.74, -0.66] },
      { at: 0.2,  hand: [0.42, -0.08, 0.26],  blade: [0.24, 0.12, 0.96],     pole: OUT, off: { hand: [-0.42, -0.32, 0.18], pole: [-0.5, -0.4, -0.7] }, offBlade: [-0.14, -0.76, -0.64], gaze: 0.6 },
      { at: 0.3,  hand: [0.44, -0.06, 0.2],   blade: [0.91, -0.38, 0.0],    pole: OUT, off: { hand: [-0.42, -0.28, 0.2], pole: [-0.5, -0.5, -0.6] }, offBlade: [-0.14, -0.76, -0.64], gaze: 0.6, twist: 0.1 },
      { at: 0.4,  hand: [0.45, -0.04, 0.16],  blade: [0.36, 0.0, -0.93],    pole: OUT, off: { hand: [-0.43, -0.2, 0.22], pole: [-0.6, -0.6, -0.4] }, offBlade: [-0.16, -0.4, -0.9], gaze: 0.6, twist: 0.16 },
      { at: 0.5,  hand: [0.46, 0.0, 0.2],     blade: [0.26, 0.96, 0.06],    pole: OUT, off: { hand: [-0.45, -0.06, 0.22], pole: [-0.7, -0.6, -0.3] }, offBlade: [-0.16, 0.98, 0.0], gaze: 0.8, twist: 0.1 },
      { at: 0.6,  hand: [0.45, -0.02, 0.26],  blade: [0.24, 0.72, 0.65],    pole: OUT, off: { hand: [-0.42, -0.08, 0.26], pole: [-0.7, -0.6, -0.3] }, offBlade: [-0.2, 0.0, 0.98], gaze: 1, twist: 0.0 },
      { at: 0.7,  hand: [0.44, -0.06, 0.28],  blade: [0.26, 0.5, 0.82],     pole: OUT, off: { hand: [-0.44, -0.06, 0.2], pole: [-0.7, -0.6, -0.3] }, offBlade: [-0.9, -0.4, 0.0], gaze: 1, twist: -0.1 },
      { at: 0.8,  hand: [0.43, -0.12, 0.28],  blade: [0.3, 0.26, 0.9],      pole: OUT, off: { hand: [-0.45, -0.04, 0.16], pole: [-0.7, -0.6, -0.3] }, offBlade: [-0.36, 0.0, -0.93], gaze: 1, twist: -0.12 },
      { at: 0.9,  hand: [0.42, -0.2, 0.26],   blade: [0.36, 0.16, 0.92],    pole: OUT, off: { hand: [-0.46, 0.0, 0.2], pole: [-0.7, -0.6, -0.3] }, offBlade: [-0.26, 0.96, 0.06], gaze: 1, twist: -0.06 },
      { at: 1.0,  hand: [0.4, -0.34, 0.22],   blade: [0.42, -0.08, 0.9],    pole: OUT, off: { hand: [-0.43, -0.16, 0.22], pole: [-0.6, -0.6, -0.4] }, offBlade: [-0.36, 0.4, 0.84], gaze: 0.8, twist: 0.02 },
    ] },
  ],
};
