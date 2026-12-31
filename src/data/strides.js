// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STRIDES: how each hero walks, runs and sprints, as key poses (player/anim/stride.js turns them into the feet's paths and
// the body's motion; player/anim/gait.js plants the feet on them). One stride is one foot's cycle: down ahead of the hips,
// back under them, off the toes, and through the air to the front again. The other foot does the same half a cycle later.
//
//   speed    m/s this stride is made for (between two strides the hero blends them; past the last he quickens it)
//   stride   m covered in one whole cycle (two steps)
//   duty     share of the cycle the foot is on the ground (below 0.5 both feet are off it for a moment: a run)
//   ahead    share of the ground contact that is out in front of the hips
//   hip      height of the hips over the standing ankle, in leg lengths (1 = a straight leg)
//   bob      how far the hips dip as the weight lands and rise as he flies (rig units each way)
//   swing    the leg through the air, [when 0..1, thigh forward°, knee bent°, toes down°]: from the toes leaving the
//            ground (0) to the foot coming down (1), whose own poses are worked out from where the foot is
//   push     toes-down angle as the foot leaves the ground (°), and `heel` when in the contact the heel starts to rise (0..1)
//   strike   toe angle as it comes down (°, - = toes up, on the heel; + = on the ball of the foot, the heel let down after)
//   narrow   how far each foot comes in under the body's middle line (rig units)
//   pelvis   { yaw: the hip going forward with its leg, roll: the free side dropping, sway: over the standing foot, tip: forward }
//   chest    { yaw: the shoulders against the hips, roll, lean: forward } (rad; yaw and roll are the chest's own, whatever the hips do)
//   arms     { pump: how far they swing, bend: elbows (rad), at: when in the left foot's cycle the right arm is furthest forward }
//
// ...and what only a run has:
//   run      1: hips, chest and arms move as recorded runners' do (data/runner.js), and he pushes off over his toes. Without it, a walk's plain swing
//   chest    { nod: the trunk folding over each landing and opening off each push, tall: how far above the lean he holds it } (rad)
//   arms     { rest: how far back the upper arms are carried, close: how much an elbow closes as its arm comes forward and opens behind } (rad)
//
// Keep a leg inside its reach: longer strides, higher hips or a later push-off soon ask for more leg than he has, and the knee snaps
// straight. A lower `hip` bends the landing to match by itself.

import { FORM_RUNS } from './form-runs.js';

/* THE SHARED STRIDES: a trained runner's. The run was measured on recorded ones (Carnegie Mellon's motion capture library) */
const WALK = {
  speed: 1.5, stride: 1.56, duty: 0.6, ahead: 0.48, hip: 0.95, bob: 0.014,
  swing: [[0.22, -4, 52, 30], [0.45, 16, 60, 8], [0.7, 28, 36, -6], [0.88, 27, 12, -12]],
  push: 48, heel: 0.55, strike: -20, narrow: 0.03,
  pelvis: { yaw: 0.09, roll: 0.045, sway: 0.03, tip: 0.02 }, chest: { yaw: 0.1, roll: 0.0, lean: 0.02 },
  arms: { pump: 0.42, bend: 0.3, at: 0.0 },
};
/* walk mode (Q) at its full pace, 3 m/s: a stalking stride, knees soft, the hips level and driving */
const PACE = {
  speed: 3.0, stride: 2.06, duty: 0.53, ahead: 0.46, hip: 0.925, bob: 0.014,
  swing: [[0.2, -8, 54, 34], [0.42, 16, 68, 14], [0.66, 36, 48, -4], [0.86, 34, 18, -12]],
  push: 52, heel: 0.5, strike: -18, narrow: 0.045,
  pelvis: { yaw: 0.13, roll: 0.035, sway: 0.022, tip: 0.05 }, chest: { yaw: 0.14, roll: 0.0, lean: 0.05 },
  arms: { pump: 0.5, bend: 0.42, at: 0.97 },
};
const JOG = {
  speed: 3.6, stride: 2.72, duty: 0.385, ahead: 0.307, hip: 0.928, bob: 0.026,
  swing: [[0.11, -21, 36, 24], [0.21, -15, 57, 22], [0.31, -3, 78, 17], [0.41, 12, 94, 10], [0.51, 26, 98, 3], [0.61, 34, 87, -2], [0.71, 36.5, 65, -5], [0.81, 31, 38, -5], [0.9, 29, 18, -4]],
  push: 58, heel: 0.45, strike: 4, narrow: 0.05,
  pelvis: { yaw: 0.08, roll: 0.06, sway: 0.012, tip: 0.07 }, chest: { yaw: 0.17, roll: 0.03, nod: 0.03, tall: 0.03, lean: 0.075 },
  arms: { pump: 0.36, rest: 0.22, bend: 1.72, close: 0.22, at: 0.78 }, run: 1,
};
const RUN = {
  speed: 6.4, stride: 4.2, duty: 0.267, ahead: 0.316, hip: 0.937, bob: 0.03,
  swing: [[0.1, -25, 42, 24], [0.2, -18, 70, 22], [0.3, -3, 95, 17], [0.4, 15, 110, 10], [0.5, 33, 112, 3], [0.6, 44, 99, -2], [0.7, 47, 76, -5], [0.8, 43.5, 54, -5], [0.9, 34.5, 24, -4], [0.96, 31.5, 16.5, -3]],
  push: 62, heel: 0.4, strike: 7, narrow: 0.06,
  pelvis: { yaw: 0.11, roll: 0.08, sway: 0.012, tip: 0.1 }, chest: { yaw: 0.2, roll: 0.035, nod: 0.032, tall: 0.05, lean: 0.12 },
  arms: { pump: 0.5, rest: 0.25, bend: 1.78, close: 0.34, at: 0.76 }, run: 1,
};
const SPRINT = {
  speed: 9.8, stride: 5.4, duty: 0.218, ahead: 0.326, hip: 0.937, bob: 0.03,
  swing: [[0.09, -26, 45, 24], [0.19, -17, 80, 22], [0.29, 0, 108, 17], [0.39, 22, 123, 10], [0.49, 43, 120, 3], [0.59, 57, 103, -2], [0.69, 61, 78, -5], [0.79, 50, 56, -5], [0.89, 37, 27, -4], [0.955, 33, 15, -3]],
  push: 66, heel: 0.34, strike: 10, narrow: 0.07,
  pelvis: { yaw: 0.15, roll: 0.085, sway: 0.01, tip: 0.13 }, chest: { yaw: 0.25, roll: 0.04, nod: 0.03, tall: 0.065, lean: 0.175 },
  arms: { pump: 0.7, rest: 0.2, bend: 1.8, close: 0.42, at: 0.73 }, run: 1,
};

// a stride with some of it changed (`swing` bends the shared keys: [thigh ×, knee ×]). A leg only reaches so far, so one made longer
// is longer in the air, not on the ground: unless it says otherwise the foot is down for as much floor as before
const like = (S, o = {}) => ({ ...S, ...(o.hip && { keyed: S.keyed || S.hip }), ...(o.stride && { duty: S.duty * S.stride / o.stride }), ...o, pelvis: { ...S.pelvis, ...o.pelvis }, chest: { ...S.chest, ...o.chest }, arms: { ...S.arms, ...o.arms },
  swing: Array.isArray(o.swing) && typeof o.swing[0] === 'number' ? S.swing.map(([u, t, k, a]) => [u, t > 0 ? t * o.swing[0] : t, k * o.swing[1], a]) : o.swing || S.swing });

export const STRIDES = {
  // THE JEDI flows: light on the balls of his feet, the heels high, long floating steps, the shoulders loose over quiet hips
  // (each form shapes it on top: data/stances.js gait)
  jedi: {
    walk: [WALK, PACE],
    go: [WALK, JOG, RUN, SPRINT],
  },
  // THE MANDO carries weight: plate and a pack on his back. The shoulders roll over each step, the feet land wider and
  // stay down longer, the knees come up less, and all of him drops onto the leading foot
  mando: {
    walk: [like(WALK, { narrow: 0.0, bob: 0.02, pelvis: { roll: 0.05, sway: 0.04 }, chest: { yaw: 0.13, roll: 0.03 } }),
           like(PACE, { narrow: 0.01, bob: 0.02, pelvis: { roll: 0.05, sway: 0.034 }, chest: { yaw: 0.18, roll: 0.035 } })],
    go: [like(WALK, { narrow: 0.0, bob: 0.02, pelvis: { sway: 0.036 }, chest: { yaw: 0.13, roll: 0.03 } }),
         like(JOG, { narrow: 0.02, bob: 0.032, pelvis: { sway: 0.02 }, chest: { yaw: 0.2, roll: 0.045, nod: 0.012 } }),
         like(RUN, { narrow: 0.03, stride: 4.05, hip: 0.927, bob: 0.036, swing: [0.92, 0.95], pelvis: { sway: 0.02 }, chest: { yaw: 0.24, roll: 0.055, nod: 0.012, lean: 0.17 } }),
         like(SPRINT, { narrow: 0.04, stride: 5.25, hip: 0.927, bob: 0.036, swing: [0.94, 0.96], pelvis: { sway: 0.018 }, chest: { yaw: 0.285, roll: 0.06, nod: 0.012, lean: 0.25 } })],
  },
  // THE TROOPER is drilled: low and level with a rifle up, quick even steps and hardly any bounce, so the gun stays still.
  // Let go into a sprint he is all drive: the knees up, the arms punching, the whole line of him tipped at the next cover
  trooper: {
    walk: [like(WALK, { hip: 0.94, bob: 0.01, pelvis: { roll: 0.03, sway: 0.02 }, chest: { yaw: 0.07 } }),
           like(PACE, { hip: 0.915, bob: 0.01, pelvis: { roll: 0.025, sway: 0.016 }, chest: { yaw: 0.1, lean: 0.08 } })],
    go: [like(WALK, { hip: 0.94, bob: 0.01, pelvis: { roll: 0.03 }, chest: { yaw: 0.07 } }),
         like(JOG, { stride: 2.5, hip: 0.92, bob: 0.018, chest: { yaw: 0.11, nod: 0.015, lean: 0.09 } }),
         like(RUN, { stride: 3.85, hip: 0.925, bob: 0.02, chest: { yaw: 0.14, nod: 0.016, lean: 0.14 } }),
         like(SPRINT, { speed: 10.2, stride: 5.5, chest: { yaw: 0.285, roll: 0.03, lean: 0.225 } })],
  },
};

// ...and with the saber in hand he runs the way his form does (data/form-runs.js): 'jedi/<form>'
for (const f in FORM_RUNS){ const R = FORM_RUNS[f].stride; STRIDES['jedi/' + f] = { walk: STRIDES.jedi.walk, go: [WALK, JOG, like(RUN, R.run), like(SPRINT, R.sprint)] }; }


/* STRIDE_FEEL: the weight in setting off, stopping and turning (player/anim/stride.js stepWeight), all of it shown only:
   how fast the hero really starts, stops and turns is data/movement.js and is not touched by any of this */
export const STRIDE_FEEL = {
  // STOPPING: he is stood still in a few hundredths of a second, so the body does the braking after it: sat back against the
  // way he was going, hips down over the leading foot, then up into the stance
  // m/s shed for any of it and for all of it; how fast it comes on and goes (/s) and how long it holds (s); the hips down (rig
  // units), the lean back (rad); the leading foot thrown out ahead to catch him and the other left behind (m), and how quick that step is (s, or as long as a foot far behind needs at `swing` m/s)
  brake: { from: 3.2, full: 7, hit: 30, ease: 5, hold: 0.1, sit: 0.15, back: 0.27, ahead: 0.36, behind: 0.2, step: 0.1, swing: 8 },
  // SETTING OFF: pitched out over the driving leg, low, and up into the stride as he reaches his speed
  start: { from: 3, full: 7, hit: 18, ease: 4.2, sit: 0.07, lean: 0.17 },
  // TURNING: leant into the curve by the pull of it (m/s² across him)
  bank: { per: 0.0105, most: 0.3, rate: 9 },
  // SIDEWAYS: the hips turn to the way he is going and the chest stays on the target; past `turn` he goes backwards instead
  hips: { most: 0.92, back: 0.7, flip: 1.92, slack: 0.12, rate: 11 },
  aimLean: 0.4,   // share of the run's lean kept with a gun up
};

/* JUMPS: a plain jump or fall (player/anim/air.js). Each shape is [leading hip, its knee, trailing hip, its knee, leading toes,
   trailing toes]: a hip − is the thigh forward, a knee + is bent, toes + are pointed (rad). */
export const JUMPS = {
  // off a run: the leading knee punched up and the other leg driven out straight behind; carried through the air in a long
  // stride; then the leading foot reaching out for the ground, which it lands on running
  run:   { from: 0.12, push: [-1.3, 1.5, 0.5, 0.1, 0.1, 0.75], top: [-1.3, 1.1, 0.42, 1.1, 0.1, 0.6], hang: [-1.0, 0.85, 0.25, 0.95, 0.1, 0.5], reach: [-0.66, 0.2, 0.28, 1.0, -0.2, 0.5] },
  // off both feet: long through the legs and the toes, the knees up one a little over the other, then both feet out under him
  stand: { from: 0.05, push: [-0.02, 0.06, 0.16, 0.08, 0.8, 0.8], top: [-1.25, 1.75, -0.75, 1.5, 0.35, 0.45], hang: [-0.55, 0.95, -0.12, 0.7, 0.3, 0.4], reach: [-0.44, 0.42, -0.2, 0.4, -0.02, 0.06] },
  spread: 0.07,
  tip: { push: -0.06, top: 0.1, reach: 0.17 },   // the pelvis tipped forward (rad): opened off the push, folded over the feet to land
  turn: 0.24,            // ...and turned with the leading leg (rad)
  reachFrom: 0.24,       // s from the ground the feet start going out for it
  land: { from: 4, full: 20, least: 0.45, onRun: 0.5, give: 0.24, time: 0.42, drop: 0.36, tip: 0.42 },   // m/s of the softest and the hardest; the least of it; how much less running on; the share of `time` (s) spent going down; hips down (rig units) and tipped (rad) at the deepest
};
