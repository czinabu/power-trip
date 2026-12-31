// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BODY BEHIND A CUT, per form (anim/swing-body.js): where the hips, the feet and the shoulders are at the chamber (c),
// as the blade lands (s) and at the end of the follow-through (f). The blade's own path is data/poses.js SABER_SWINGS.
//   sink   how far the hips drop (metres; negative rises)
//   step   how far the lead foot reaches out in front, the back leg stretching behind it (radians at the hip)
//   lean   the body pitching forward over the cut (radians; negative leans away)
//   roll   the shoulders tipping over toward the side the blade ends on
//   x, z   the weight: across toward that side, and forward (metres)
//   keep   how much of the stance's own crouch, width and stagger (FOOTWORK) the feet hold through the cut
export const SWING_BODY = {
  // Shii-Cho: big, plain and honest. A wide step into every cut, the shoulders carried right round after the blade
  shiicho: { keep: 0.8, c: { sink: 0.03, step: 0.04, lean: -0.07, roll: -0.09, x: -0.05, z: -0.07 },
             s: { sink: 0.1, step: 0.34, lean: 0.08, roll: 0.09, x: 0.03, z: 0.08 },
             f: { sink: 0.13, step: 0.38, lean: 0.13, roll: 0.15, x: 0.06, z: 0.09 } },
  // Makashi: a fencer's lunge, long and level, the trunk upright over it
  makashi: { keep: 0.9, c: { sink: 0.0, step: -0.05, lean: -0.06, roll: 0, x: 0, z: -0.09 },
             s: { sink: 0.14, step: 0.5, lean: 0.05, roll: 0.02, x: 0, z: 0.15 },
             f: { sink: 0.12, step: 0.46, lean: 0.03, roll: 0.03, x: 0, z: 0.12 } },
  // Soresu: gives nothing away. Low and wide, turning on the spot behind the blade
  soresu:  { keep: 1.0, c: { sink: 0.03, step: 0, lean: -0.03, roll: -0.05, x: -0.05, z: -0.03 },
             s: { sink: 0.09, step: 0.12, lean: 0.03, roll: 0.06, x: 0.04, z: 0.03 },
             f: { sink: 0.1, step: 0.12, lean: 0.03, roll: 0.07, x: 0.05, z: 0.03 } },
  // Ataru: coils down, then springs up tall through the cut
  ataru:   { keep: 0.6, c: { sink: 0.12, step: 0.05, lean: 0.12, roll: -0.1, x: -0.04, z: -0.04 },
             s: { sink: -0.03, step: 0.3, lean: 0.02, roll: 0.1, x: 0.03, z: 0.1 },
             f: { sink: 0.0, step: 0.24, lean: -0.04, roll: 0.16, x: 0.05, z: 0.08 } },
  // Niman: even and measured, a little of everything
  niman:   { keep: 0.8, c: { sink: 0.03, step: 0.02, lean: -0.04, roll: -0.06, x: -0.05, z: -0.05 },
             s: { sink: 0.09, step: 0.28, lean: 0.06, roll: 0.07, x: 0.03, z: 0.07 },
             f: { sink: 0.1, step: 0.28, lean: 0.08, roll: 0.1, x: 0.05, z: 0.07 } },
  // Djem So already steps deep (its own drop): it only keeps its wide base
  djemso:  { keep: 0.8, c: { sink: 0, step: 0, lean: -0.05, roll: -0.05, x: -0.03, z: -0.04 },
             s: { sink: 0.03, step: 0.05, lean: 0.03, roll: 0.05, x: 0, z: 0.03 },
             f: { sink: 0.04, step: 0.02, lean: 0.06, roll: 0.07, x: 0, z: 0 } },   // (the front leg out of the blade's way as it comes down)
  // Shien: wound up low, then a hard turn of the whole body
  shien:   { keep: 0.8, c: { sink: 0.07, step: 0.04, lean: 0.03, roll: -0.1, x: -0.06, z: -0.05 },
             s: { sink: 0.08, step: 0.26, lean: 0.07, roll: 0.1, x: 0.04, z: 0.07 },
             f: { sink: 0.1, step: 0.28, lean: 0.08, roll: 0.14, x: 0.06, z: 0.06 } },
  // Juyo: pitched forward and overcommitted, low all the way
  juyo:    { keep: 0.8, c: { sink: 0.06, step: 0.06, lean: 0.06, roll: -0.1, x: -0.05, z: -0.05 },
             s: { sink: 0.09, step: 0.3, lean: 0.14, roll: 0.1, x: 0.03, z: 0.1 },
             f: { sink: 0.12, step: 0.34, lean: 0.18, roll: 0.16, x: 0.06, z: 0.11 } },
  // Vaapad: stands dead still through the draw, then the whole body goes at once and stops
  vaapad:  { keep: 1.0, c: { sink: 0, step: 0, lean: -0.02, roll: 0, x: 0, z: -0.03 },
             s: { sink: 0.13, step: 0.3, lean: 0.1, roll: 0.09, x: 0.04, z: 0.1 },
             f: { sink: 0.14, step: 0.3, lean: 0.1, roll: 0.1, x: 0.05, z: 0.1 } },
  // the saber staff: a wide base under a wheeling hilt
  staff:   { keep: 0.9, c: { sink: 0.04, step: 0.02, lean: -0.03, roll: -0.08, x: -0.06, z: -0.03 },
             s: { sink: 0.09, step: 0.2, lean: 0.04, roll: 0.09, x: 0.04, z: 0.05 },
             f: { sink: 0.1, step: 0.2, lean: 0.04, roll: 0.12, x: 0.07, z: 0.05 } },
  // Jar'Kai: light on the feet, swaying from one blade's side to the other's
  jarkai:  { keep: 0.7, c: { sink: 0.03, step: 0.04, lean: 0, roll: -0.09, x: -0.07, z: -0.03 },
             s: { sink: 0.07, step: 0.26, lean: 0.07, roll: 0.09, x: 0.05, z: 0.07 },
             f: { sink: 0.09, step: 0.24, lean: 0.07, roll: 0.13, x: 0.07, z: 0.05 } },
};
// how a cut's own shape changes it: an overhead bows straight down over the blade, a thrust is all lunge, a cut at someone
// behind stays over its feet, and a cut on the run keeps to its stride
export const SWING_BODY_CUT = {
  forward: { sink: 1.25, lean: 1.5, roll: 0, x: 0 },
  thrust:  { step: 1.15, roll: 0, x: 0 },
  back:    { step: 0.4, lean: 0, z: 0 },
  spin:    { sink: 0.8, step: 0.4, lean: 0.3, roll: 0.4, x: 0, z: 0.3 },
  run:     { sink: 0.4, step: 0, x: 0.5, z: 0.5 },
  ease: 24,    // how closely the body follows its keys (per second), so linked cuts run together
  out: 9,      // and how it settles back into the guard afterwards
};
