// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FORM RUNS: how the Jedi runs with the saber lit, one run a form: the legs and body (`stride`) and the arms (`arms`).
// Pictures only: his speed is data/stances.js and data/movement.js.
//
//   stride  { run, sprint }: what this form changes in the shared strides (data/strides.js, same words; `swing` [knee
//           lift ×, knee bend ×]). Forward he always sprints; `run` is what he strafes and backs away on
//   arms    by grip (regular, reverse; 'main/off' for two sabers held differently). Each is the two ends of the arm swing,
//           `f` with the saber hand forward (left knee up) and `b` with it back, in chest space (+x weapon side, +y up,
//           +z ahead): hand, blade direction, and `off`, the free hand (or `offBlade` too, for a second saber)
//   drag    how far the blade trails its hand through the swing (share of a stride): a loose wrist has more, a set one none
//   beat    how far the hands ride up and down with each step (chest units)
// player/anim/runs.js swings between the ends; docs/animation-guidelines.md says what each should look like.

const PUMP = [-0.6, -0.75, -0.3];                      // a free arm's elbow: out and down behind
const wing = v => [-v[0], v[1], v[2]];
// a free arm pumping against the saber arm, `k` how hard
const free = (k = 1) => [{ hand: [-0.36, -0.27, -0.24 * k], pole: PUMP }, { hand: [-0.2, -0.02 + 0.08 * k, 0.24 + 0.14 * k], pole: PUMP }];
const swing = (f, b, off, more = {}) => ({ f: { pole: [0.8, -0.5, -0.3], ...f, off: off[0], ...more }, b: { pole: [0.8, -0.5, -0.3], ...b, off: off[1], ...more } });
// two sabers, the arms swinging against each other: the off hand is always where the main one was half a stride ago
const pair = (f, b, pole) => ({ f: { ...f, pole, off: { hand: wing(b.hand), pole: wing(pole) }, offBlade: wing(b.blade) }, b: { ...b, pole, off: { hand: wing(f.hand), pole: wing(pole) }, offBlade: wing(f.blade) } });

const REV = [0.8, -0.3, -0.5];
const PALM = [{ hand: [-0.27, -0.04, 0.34], pole: [-0.5, -0.85, 0.15] }, { hand: [-0.2, 0.1, 0.5], pole: [-0.5, -0.85, 0.15] }];
// the reversed blade laid back along the forearm, for any form that turns its grip and has no run of its own for it
const SWEPT = swing({ hand: [0.28, 0.04, 0.36], blade: [0.26, 0.08, -0.96], pole: REV }, { hand: [0.42, -0.26, -0.24], blade: [0.3, 0.42, -0.86], pole: REV }, free(1), { twist: -0.06 });

export const FORM_RUNS = {
  // I SHII-CHO (Cal Kestis, Kit Fisto): an honest athlete's run, big and open: both arms thrown, the blade streaming out wide
  shiicho: {
    stride: { run: { bob: 0.034 }, sprint: { bob: 0.036, swing: [1.06, 1.0], chest: { yaw: 0.3 } } },
    arms: { regular: swing({ hand: [0.36, -0.12, 0.3], blade: [0.93, 0.34, 0.1], pole: [0.5, -0.8, -0.3] }, { hand: [0.48, -0.26, -0.2], blade: [0.8, 0.02, -0.58], pole: [0.5, -0.8, -0.3] }, free(1.15)) },
    drag: 0.08, beat: 0.02,
  },
  // II MAKASHI (Dooku): he doesn't hurry, he advances: upright and side-on, quick small steps under a head that stays
  // level, the point out on the line and the free hand at the small of his back
  makashi: {
    stride: { run: { stride: 3.6, hip: 0.95, bob: 0.014, narrow: 0.08, swing: [0.78, 0.84], pelvis: { yaw: 0.08, roll: 0.04, tip: 0.03 }, chest: { yaw: 0.06, roll: 0, nod: 0.01, lean: 0.035 } },
              sprint: { stride: 4.7, hip: 0.945, bob: 0.015, narrow: 0.09, swing: [0.82, 0.86], pelvis: { yaw: 0.1, roll: 0.045, tip: 0.04 }, chest: { yaw: 0.07, roll: 0, nod: 0.01, lean: 0.05 } } },
    arms: { regular: swing({ hand: [0.24, 0.02, 0.42], blade: [-0.04, 0.24, 0.97], pole: [0.55, -0.8, -0.15] }, { hand: [0.27, -0.02, 0.36], blade: [0.0, 0.32, 0.95], pole: [0.55, -0.8, -0.15] },
      [{ hand: [-0.2, -0.02, -0.27], pole: [-1, 0, -0.1] }, { hand: [-0.2, 0, -0.27], pole: [-1, 0, -0.1] }], { twist: 0.24 }) },
    drag: -0.04, beat: -0.01,
  },
  // III SORESU (Obi-Wan): his opening guard, on the move: the blade cocked beside the head and pointing the way, two
  // fingers out ahead, everything above the belt still while short low steps carry it
  soresu: {
    stride: { run: { stride: 3.7, hip: 0.912, bob: 0.012, swing: [0.86, 0.9], pelvis: { roll: 0.045 }, chest: { yaw: 0.085, roll: 0.01, nod: 0.01, lean: 0.09 } },
              sprint: { stride: 4.8, hip: 0.907, bob: 0.013, swing: [0.9, 0.92], pelvis: { roll: 0.045 }, chest: { yaw: 0.1, roll: 0.01, nod: 0.01, lean: 0.145 } } },
    arms: { regular: swing({ hand: [0.36, 0.46, 0.06], blade: [-0.1, 0.1, 0.99], pole: [0.9, 0.05, -0.4] }, { hand: [0.38, 0.44, -0.02], blade: [-0.08, 0.16, 0.98], pole: [0.9, 0.05, -0.4] },
      [{ hand: [-0.14, 0.16, 0.48], pole: [-0.6, -0.8, 0] }, { hand: [-0.12, 0.2, 0.54], pole: [-0.6, -0.8, 0] }], { twist: 0.1 }) },
    drag: 0, beat: -0.012,
  },
  // IV ATARU (Yoda, Qui-Gon): he bounds: long in the air, knees high, the blade whipping back past the hip with every stride
  ataru: {
    stride: { run: { stride: 4.55, bob: 0.044, swing: [1.12, 1.04], chest: { yaw: 0.235 } },
              sprint: { stride: 6.05, bob: 0.05, push: 70, swing: [1.14, 1.04], chest: { yaw: 0.315, lean: 0.195 } } },
    arms: { regular: swing({ hand: [0.34, 0.08, 0.25], blade: [0.5, 0.84, -0.18], pole: [0.5, -0.8, -0.3] }, { hand: [0.46, -0.22, -0.26], blade: [0.68, 0.12, -0.72], pole: [0.5, -0.8, -0.3] }, free(1.4)) },
    drag: 0.12, beat: 0.035,
  },
  // V DJEM SO (Vader, Anakin): a charge that isn't going to stop: both hands on the hilt at the weapon shoulder, the blow
  // already raised, the shoulders rolling over heavy, wide, driving steps
  djemso: {
    stride: { run: { duty: 0.283, hip: 0.917, bob: 0.04, narrow: 0.02, swing: [0.94, 0.92], pelvis: { roll: 0.1, sway: 0.028 }, chest: { yaw: 0.235, roll: 0.075, lean: 0.17 } },
              sprint: { duty: 0.232, hip: 0.907, bob: 0.042, narrow: 0.02, swing: [0.95, 0.92], pelvis: { roll: 0.105, sway: 0.026 }, chest: { yaw: 0.3, roll: 0.09, lean: 0.295 } } },
    arms: { regular: swing({ hand: [0.2, 0.16, 0.34], blade: [0.34, 0.78, -0.52], pole: [0.7, -0.6, -0.2] }, { hand: [0.3, 0.26, 0.2], blade: [0.35, 0.72, -0.6], pole: [0.5, -0.8, -0.3] }, free(0.6), { two: true, twist: 0.1 }) },
    drag: 0.06, beat: 0.04,
  },
  // V SHIEN (Ahsoka): a hunting cat's sprint, long and low, the reversed blade laid back along the arm and cutting the air
  shien: {
    stride: { run: { hip: 0.907, bob: 0.026, chest: { yaw: 0.25, lean: 0.18 } },
              sprint: { stride: 5.65, hip: 0.897, bob: 0.025, swing: [1.06, 1.05], chest: { yaw: 0.335, lean: 0.315 } } },
    arms: { reverse: swing({ hand: [0.27, 0.02, 0.38], blade: [0.24, 0.02, -0.97], pole: REV }, { hand: [0.44, -0.22, -0.28], blade: [0.5, 0.42, -0.76], pole: REV }, free(1.3), { twist: -0.06 }) },
    drag: 0.05, beat: 0.02,
  },
  // VI NIMAN: an even, floating run with the Force out in front of him: the open palm leads, the saber rides back over the shoulder
  niman: {
    stride: { run: { stride: 4.35, bob: 0.023, chest: { yaw: 0.145 } }, sprint: { stride: 5.7, bob: 0.023, swing: [0.97, 0.98], chest: { yaw: 0.17, roll: 0.025 } } },
    arms: { regular: swing({ hand: [0.31, 0.06, 0.3], blade: [0.36, 0.91, -0.2], pole: [0.5, -0.8, -0.3] }, { hand: [0.36, -0.02, 0.16], blade: [0.34, 0.9, -0.24], pole: [0.5, -0.8, -0.3] }, PALM, { palm: 1, twist: 0.08 }),
            // Starkiller (The Force Unleashed): the blade laid back past the elbow
            reverse: swing({ hand: [0.32, 0.06, 0.32], blade: [0.3, 0.04, -0.95], pole: REV }, { hand: [0.42, -0.2, -0.2], blade: [0.3, 0.34, -0.89], pole: REV }, PALM, { palm: 1, twist: -0.02 }) },
    drag: 0.06, beat: 0.015,
  },
  // VII JUYO: thrown forward, barely in balance, shoulders thrashing: the blade held out wide like a scythe and raked
  // round with every step, the other hand clawing at the air
  juyo: {
    stride: { run: { hip: 0.902, bob: 0.036, chest: { yaw: 0.285, roll: 0.06, lean: 0.19 } },
              sprint: { stride: 5.5, hip: 0.892, bob: 0.037, swing: [1.08, 1.05], pelvis: { yaw: 0.18 }, chest: { yaw: 0.385, roll: 0.09, lean: 0.335 } } },
    arms: { regular: swing({ hand: [0.44, -0.08, 0.3], blade: [0.84, -0.12, 0.52] }, { hand: [0.52, -0.16, -0.26], blade: [0.76, 0.06, -0.65] }, [{ hand: [-0.46, -0.14, -0.3], pole: [-0.8, -0.3, -0.5] }, { hand: [-0.28, 0.1, 0.44], pole: [-0.85, -0.4, -0.1] }]) },
    drag: 0.1, beat: 0.03,
  },
  // VII VAAPAD (Mace Windu): a sprinter with a straight back: knees punching up, nothing wasted, the fist at the shoulder
  // and the blade standing over it, the free hand chopping flat past the hip
  vaapad: {
    stride: { run: { stride: 4.05, hip: 0.945, bob: 0.026, swing: [1.12, 1.0], chest: { yaw: 0.1, roll: 0.01, lean: 0.045 } },
              sprint: { stride: 5.15, hip: 0.943, bob: 0.027, swing: [1.18, 0.98], pelvis: { tip: 0.09 }, chest: { yaw: 0.135, roll: 0.01, lean: 0.09 } } },
    arms: { regular: swing({ hand: [0.33, 0.3, 0.32], blade: [0.04, 0.92, 0.38], pole: [0.8, -0.55, -0.1] }, { hand: [0.37, 0.24, 0.18], blade: [0.08, 0.99, 0.08], pole: [0.8, -0.55, -0.1] }, free(1.1), { twist: 0.04 }) },
    drag: 0, beat: -0.012,
  },
  // THE SABER STAFF (Maul on Naboo): held by the middle at his side and tipped end over end with the stride, one blade
  // rising ahead of him as the other falls, the whole trunk turning with it
  staff: {
    stride: { run: { chest: { yaw: 0.25 } }, sprint: { stride: 5.55, pelvis: { yaw: 0.18 }, chest: { yaw: 0.335, lean: 0.195 } } },
    arms: { regular: swing({ hand: [0.44, -0.04, 0.26], blade: [0.14, 0.46, 0.88], pole: [0.9, -0.4, -0.1] }, { hand: [0.5, -0.14, -0.08], blade: [0.2, -0.34, 0.92], pole: [0.9, -0.4, -0.1] }, free(1.2), { twist: 0.04 }) },
    drag: 0.06, beat: 0.015,
  },
  // JAR'KAI (Ahsoka, Starkiller): folded down over quick, low steps, both arms swept back like wings, the blades trailing
  jarkai: {
    stride: { run: { stride: 3.8, hip: 0.897, bob: 0.02, chest: { yaw: 0.115, lean: 0.21 } },
              sprint: { stride: 5.0, hip: 0.884, bob: 0.02, swing: [1.0, 1.08], chest: { yaw: 0.15, roll: 0.035, lean: 0.405 } } },
    arms: {
      regular: pair({ hand: [0.44, -0.18, -0.14], blade: [0.52, -0.12, -0.85] }, { hand: [0.5, -0.16, -0.24], blade: [0.62, 0.12, -0.78] }, [0.8, 0.1, -0.6]),
      reverse: pair({ hand: [0.38, -0.2, -0.1], blade: [0.34, 0.36, -0.87] }, { hand: [0.46, -0.16, -0.24], blade: [0.52, 0.5, -0.7] }, [0.8, 0.1, -0.6]),
      // mixed: the forward blade out on the line ahead, the reversed one swept back past the other hip
      'regular/reverse': swing({ hand: [0.34, 0.02, 0.36], blade: [0.14, 0.4, 0.9] }, { hand: [0.38, -0.04, 0.24], blade: [0.2, 0.52, 0.83] },
        [{ hand: [-0.42, -0.12, -0.32], pole: [-0.8, -0.3, -0.5] }, { hand: [-0.4, -0.2, -0.14], pole: [-0.8, -0.3, -0.5] }], { offBlade: [-0.38, 0.3, -0.87], twist: 0.06 }),
    },
    drag: 0.05, beat: 0.015,
  },
};
export const RUN_SWEPT = SWEPT;
