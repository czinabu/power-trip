// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A BLOCK FOR EVERY DIRECTION — where a saber's cut can come from, and the cover each form takes against it. The blade
   always stands ACROSS the cut, between it and the body (a bar over the brow for one straight down, a wall on the side for
   a flat one, a slant for the diagonals), and the block that is played is the one for the direction the cut is really coming
   from (player/jedi/blockdir.js, player/anim/blocks.js). Bolts keep their own catches (data/poses.js SABER_DEFLECTS).

   Directions are as YOU see them, like every line in a duel (R: from the right of your screen, your weapon side):
        HL  H  HR
        L   T   R        T: a thrust, straight at the chest
        LL  Lo LR        (LL, LR: rising from low on that side · Lo: a sweep at the legs)

   A pose is as in data/poses.js: the fist and the way the blade points, in chest space (+x the weapon side, +y up, +z ahead),
   the chest's turn (`twist`, + toward the weapon side) and which way the elbow goes (`pole`).
   To check a change: node tools/shots/block-dirs.mjs <out> measures every form, grip and direction on the real body, films
   them, and fails if a blade isn't across the cut. */

export const BLOCK_ANG = { R: 0, HR: 45, H: 90, HL: 135, L: 180, LL: 225, Lo: 270, LR: 315 };   // on the clock face you see
export const BLOCK_DIRS = [...Object.keys(BLOCK_ANG), 'T'];
// the line (data/duel.js GUARD_LINE) each direction belongs to: the lines decide whether a guard holds, these only how it looks
export const DIR_LINE = { R: 'R', HR: 'R', LR: 'R', L: 'L', HL: 'L', LL: 'L', H: 'H', Lo: 'Lo', T: 'T' };
export const MIRROR_DIR = { R: 'L', HR: 'HL', LR: 'LL', L: 'R', HL: 'HR', LL: 'LR', H: 'H', Lo: 'Lo', T: 'T' };
// where each of a duellist's cuts comes from (data/duel.js FOE_CUTS)
export const CUT_FROM = { flatR: 'R', flatL: 'L', diagR: 'HR', diagL: 'HL', overhead: 'H', riseR: 'LR', riseL: 'LL', sweepLo: 'Lo', thrust: 'T', spin: 'L', slam: 'H' };

/* THE WAY A FOE'S CUT REALLY COMES IN, and how high up you it lands (m): what the strike mark is drawn from (jedi/guardline.js).
   Measured on every foe and form by tools/shots/foe-swings.mjs ("way", "high"), so it lies on the weapon's own path: a flat
   cut falls a little, and a sweep at the legs comes along the floor from your right. After a change to a cut, run it again. */
export const BLOW_WAY = {
  R: { ang: 16, high: 1.72 }, HR: { ang: 47, high: 1.72 }, H: { ang: 88, high: 2.04 }, HL: { ang: 132, high: 1.95 }, L: { ang: 165, high: 1.72 },
  LL: { ang: 219, high: 1.77 }, LR: { ang: 323, high: 1.95 }, Lo: { ang: 355, high: 0.45 }, T: { ang: 0, high: 1.58 },
};

const OUT = [0.9, -0.1, -0.3], ACROSS = [0.7, -0.4, -0.5], UNDER = [0.6, -0.75, -0.25];
const BACK_HAND = { hand: [-0.26, 0.2, 0.56], pole: [-0.8, -0.6, 0] }, BACK_LOW = { hand: [-0.42, -0.12, 0.38], pole: [-0.9, -0.4, -0.2] };
export const COVERS = {
  // THE FENCE: the blade standing up from the fist (regular grip)
  up: {
    R:  { hand: [0.3, -0.17, 0.46],  blade: [0.12, 0.97, 0.2],   twist: 0.3 },
    HR: { hand: [0.38, 0.16, 0.36],  blade: [-0.6, 0.75, 0.26],  twist: 0.2 },
    H:  { hand: [0.32, 0.5, 0.34],   blade: [-0.95, 0.14, 0.26], twist: 0.05, pole: [0.8, -0.3, -0.3] },
    HL: { hand: [-0.14, 0.02, 0.42], blade: [0.52, 0.82, 0.22],  twist: -0.38, pole: ACROSS },
    L:  { hand: [-0.1, -0.2, 0.48], blade: [-0.1, 0.97, 0.2],  twist: -0.38, pole: ACROSS },
    LL: { hand: [0.08, -0.38, 0.5], blade: [-0.72, 0.64, 0.26], twist: -0.34, pole: UNDER },
    Lo: { hand: [0.36, -0.14, 0.44], blade: [-0.72, -0.62, 0.3], twist: 0.1, pole: OUT },
    LR: { hand: [-0.14, -0.44, 0.5], blade: [0.74, 0.62, 0.26], twist: 0.24, pole: UNDER },
    T:  { hand: [0.06, 0.28, 0.46],  blade: [-0.34, -0.9, 0.26], twist: 0.1, pole: OUT },   // swept down across it
  },
  // THE HANGING GUARDS: the fist high and the tip down, in the regular grip (a form takes some of its covers from here)
  hang: {
    R:  { hand: [0.38, 0.42, 0.36],  blade: [0.1, -0.95, 0.28],  twist: 0.22, pole: OUT },
    HL: { hand: [0.12, 0.56, 0.36],  blade: [-0.72, -0.6, 0.32], twist: -0.2, pole: [0.8, 0.1, -0.5] },
    L:  { hand: [-0.08, 0.4, 0.4],   blade: [-0.16, -0.94, 0.28], twist: -0.36, pole: [0.9, 0.1, -0.4] },
    LR: { hand: [0.42, 0.18, 0.4],   blade: [-0.56, -0.76, 0.32], twist: 0.34, pole: OUT },
  },
  // THE REVERSE GRIP: the blade out of the heel of the hand, hung down or laid back along the forearm
  reverse: {
    R:  { hand: [0.4, 0.32, 0.36],   blade: [0.1, -0.96, 0.22],  twist: 0.25, pole: OUT },
    HR: { hand: [0.08, 0.54, 0.38],  blade: [0.72, -0.62, 0.3],  twist: 0.12, pole: [0.9, 0.2, -0.4] },
    H:  { hand: [-0.16, 0.54, 0.38], blade: [0.94, -0.12, 0.3],  twist: 0.05, pole: [0.9, 0.3, -0.4] },
    HL: { hand: [0.1, 0.56, 0.38],   blade: [-0.68, -0.66, 0.3], twist: -0.25, pole: [0.9, 0.2, -0.4] },
    L:  { hand: [-0.1, 0.34, 0.42],  blade: [-0.14, -0.96, 0.24], twist: -0.38, pole: [0.9, 0.1, -0.4] },
    LL: { hand: [-0.2, 0.1, 0.44],   blade: [0.58, -0.77, 0.26], twist: -0.38, pole: [0.9, -0.1, -0.4] },
    Lo: { hand: [0.36, -0.06, 0.46], blade: [-0.76, -0.58, 0.3], twist: 0.0, pole: [0.9, 0.2, -0.3] },
    LR: { hand: [0.44, 0.16, 0.4],   blade: [-0.54, -0.78, 0.3], twist: 0.34, pole: OUT },
    T:  { hand: [0.12, 0.26, 0.46],  blade: [-0.3, -0.92, 0.24], twist: 0, pole: OUT },
  },
  // THE SABER STAFF: a bar with a blade at each end, turned to stand across the cut
  staff: {
    R:  { hand: [0.4, 0.2, 0.44],    blade: [0.1, 0.97, 0.2],    twist: 0.25, pole: UNDER },
    HR: { hand: [0.34, 0.3, 0.44],   blade: [0.74, -0.6, 0.28],  twist: 0.2, pole: UNDER },
    H:  { hand: [0.24, 0.54, 0.4],   blade: [0.96, 0.04, 0.26],  twist: 0.05, pole: UNDER },
    HL: { hand: [0.1, 0.42, 0.44],   blade: [0.72, 0.62, 0.3],   twist: -0.35, pole: UNDER },
    L:  { hand: [0.0, 0.2, 0.46],    blade: [0.1, 0.97, 0.2],    twist: -0.4, pole: UNDER },
    LL: { hand: [0.1, -0.34, 0.44],  blade: [0.72, -0.62, 0.3],  twist: -0.35, pole: UNDER },
    Lo: { hand: [0.02, -0.46, 0.44], blade: [0.9, -0.34, 0.26],  twist: 0.05, pole: UNDER },
    LR: { hand: [0.36, -0.12, 0.46], blade: [0.7, 0.66, 0.28],   twist: 0.28, pole: UNDER },
    T:  { hand: [0.2, 0.2, 0.46],    blade: [0.5, 0.82, 0.28],   twist: 0.1, pole: UNDER },
    // behind him (data/two-blades.js BACK_GUARD): laid back over the shoulder on that side, the near blade ahead and the far one across
    // his back; low, back past the hip. One hand holds it there, the other goes out open to whoever is in front. `ang`: where the blow comes from
    BR: { hand: [0.42, 0.26, 0.24],  blade: [0.12, -0.3, 0.95],  twist: 0.5, pole: [0.95, -0.35, 0.1], ang: 0, off: BACK_HAND },
    BL: { hand: [-0.12, 0.34, 0.42], blade: [0.2, -0.36, 0.91],  twist: -0.55, pole: [0.8, 0.1, 0.5], ang: 180, off: BACK_LOW },
    BLo: { hand: [0.44, -0.2, 0.2],  blade: [-0.06, 0.4, 0.91],  twist: 0.45, pole: OUT, ang: 270, off: BACK_HAND },
  },
};

/* HOW EACH FORM TAKES THEM. set: which covers · hang: the directions it meets with the tip down instead · far: how far the
   fists go out to the cut (× ahead) · lift: carried higher or lower (m) · tip: the blade leans at the foe by this much ·
   turn: × the chest's turn · lean: the body's pitch behind it · own: a cover that is only this form's. (Whether both hands
   are on the hilt, and where a free one goes, is the form's block in data/poses.js.) */
export const FORM_BLOCKS = {
  regular: {
    shiicho: { set: 'up', far: 1.08, lean: 0.1 },                                          // broad and plain, arms well out
    makashi: { set: 'up', far: 1.1,  tip: 0.22, turn: 0.8, lean: 0.02,                      // a fencer's parries: the arm out, the point never far off the foe
               own: { H: { hand: [0.42, 0.46, 0.38], blade: [-0.9, 0.2, 0.38], twist: 0.05, pole: [0.8, -0.3, -0.3] } } },
    soresu:  { set: 'up', far: 0.96, turn: 0.85, lean: 0.05, hang: ['HL'], own: { LR: { hand: [-0.2, -0.5, 0.52], blade: [0.7, 0.66, 0.26], twist: 0.02, pole: UNDER } } },   // the turtle: close in, nothing wasted
    ataru:   { set: 'up', far: 1, lift: 0.03, turn: 1.25, lean: 0.02, hang: ['R', 'HL', 'LR'] },   // whirling covers, the fists high
    niman:   { set: 'up', lean: 0.06 },
    juyo:    { set: 'up', far: 1.12, tip: 0.1, turn: 1.15, lean: 0.18, hang: ['LR'] },      // thrown out at the blow, already coming back
    vaapad:  { set: 'up', far: 1.02, turn: 0.9, lean: 0.1, hang: ['L'] },                   // taken on the forte and turned
    djemso:  { set: 'up', far: 1.04, lift: 0.03, lean: 0.22,                                // Vader's wall: square behind it, weight into the hit
               own: { H: { hand: [0.28, 0.46, 0.4], blade: [-0.97, 0.12, 0.2], twist: 0.03, pole: [0.7, -0.5, -0.2] } } },
    shien:   { set: 'up', far: 1.05, lean: 0.1, hang: ['R', 'L'] },
    darksaber: { set: 'up', far: 1.02, lean: 0.24 },
    staff:   { set: 'staff', lean: 0.08 },
    jarkai:  { set: 'up', far: 1.1, lean: 0.06, pair: true },
  },
  reverse: {
    niman:   { set: 'reverse', lean: 0.06 },
    shien:   { set: 'reverse', far: 1.08, turn: 1.1, lean: 0.1 },
    ataru:   { set: 'reverse', lift: 0.03, turn: 1.2, lean: 0.04 },
    djemso:  { set: 'reverse', far: 1.04, lean: 0.2 },
    darksaber: { set: 'up', far: 1.02, lean: 0.24 },
    jarkai:  { set: 'reverse', far: 1.1, lean: 0.06, pair: true },
  },
};

/* JAR'KAI'S OTHER HAND. A cut on its own side it meets as the lead hand meets one on the other, mirrored, with the lead blade
   brought in behind it (`lead`); over the head and at the legs the two blades cross; a cut on the lead's side leaves it
   standing before the body, ready to answer. Keyed by the off hand's own grip. */
export const PAIR_BLOCKS = {
  lead: { L: [0.16, 0], HL: [0.16, 0.02], LL: [0.14, 0] },   // how far the lead fist stays back from the off one (x, y)
  regular: {
    H:  { hand: [-0.34, 0.4, 0.44], blade: [0.86, 0.42, 0.28] },
    Lo: { hand: [-0.32, -0.02, 0.5], blade: [0.52, -0.78, 0.34] },
    T:  { hand: [-0.24, 0.24, 0.5], blade: [0.4, -0.86, 0.3] },
    rest: { hand: [-0.26, 0.0, 0.46], blade: [0.14, 0.93, 0.34] },
  },
  reverse: {
    H:  { hand: [-0.2, 0.42, 0.46], blade: [-0.94, -0.16, 0.28] },
    Lo: { hand: [-0.32, 0.04, 0.5], blade: [0.42, -0.86, 0.3] },
    T:  { hand: [-0.22, 0.2, 0.5], blade: [0.2, -0.94, 0.26] },
    rest: { hand: [-0.24, 0.22, 0.48], blade: [-0.3, -0.92, 0.26] },
  },
};
