// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW EACH FORM LEAPS AND DASHES — the second jump (SPACE in the air), the dash (SHIFT) and the duel step (`roll`: SHIFT in a
   fight) of every lightsaber form, each a whole-body move of its own (drawn by player/anim/acro.js). Shown only: how far he
   goes, how long it takes and when he is safe are data/config.js and data/mobility.js, and nothing here changes them. The rest of what he does off the ground is data/leaps.js, in the same words.

   A move is a few keys on its own clock (`u`, 0..1). A key names only what it means to change: every channel runs smoothly
   through the keys that name it, starts from the pose he was in, and goes home at the end.
   THE BODY turns about its middle. + is always toward his right, and a sideways move is written going right (it is
   mirrored going left; the saber stays in its hand):
     somer  somersaults, forward + · roll cartwheels · spin turns round his own length (all in whole turns by the end)
     pitch  the whole body tipped forward (rad) · bank tipped to the side: the line he spins or somersaults about
     lift   off the ground (m) · foot 0..1 his lower boot held on the floor · hug 0..1 whatever is lowest rolls along it
   THE TRUNK on the hips: lean (+ curled forward, − arched) · twist · side · nod (+ chin down) · look (rad)
   legs   a LEGS name, or [left hip, left knee, right hip, right knee, spread (, right leg's own spread)] (− hip = thigh
          forward, + knee = bent)
   arm    an ARMS name: where the hands and the blade are · wheel the blade whirled in the fingers (turns) about `axis`
   A leg or arm key that is left out carries on to the next one that isn't.
   Beside its keys a step may say `hips`: how low his hip joints may come for the boot that reaches out (m; DASH_FEET.least if it
   doesn't). Any lower in a lunge, and the knee of the leg that is brought through under him is on the floor. */

const OFF = [-0.55, -0.8, -0.25], DOWN = [0.6, -0.75, -0.25], OUT = [0.8, -0.5, -0.3];

/* Chest space, as data/poses.js: +x the weapon side, +y up, +z ahead. h/b the saber hand and its blade, p its elbow; o/op the
   free hand and its elbow; two: both hands on the hilt; ob the off blade (Jar'Kai; else the main one mirrored). `rb`: the
   blade in a reverse grip; without one it lies back along the forearm. */
export const ARMS = {
  low:    { h: [0.5, -0.24, -0.08], b: [0.66, -0.12, -0.74], p: OUT, o: [-0.36, -0.02, 0.36] },                 // drawn back low and wide, the free hand ahead
  wide:   { h: [0.7, 0.16, 0.12], b: [0.97, 0.06, 0.22], rb: [0.6, 0.05, -0.8], p: [0.4, -0.85, -0.3], o: [-0.68, 0.18, 0.1] },   // both arms flung out level
  across: { h: [-0.06, 0.1, 0.46], b: [-0.86, 0.14, 0.48], rb: [0.7, 0.1, 0.7], p: DOWN, o: [-0.5, -0.12, 0.02] },           // the sweep carried through to the far side
  front:  { h: [0.16, -0.06, 0.44], b: [0.05, 0.62, 0.78], p: DOWN, o: [-0.42, -0.1, 0.16] },
  tuck:   { h: [0.22, -0.02, 0.26], b: [0.45, 0.5, -0.74], p: DOWN, o: [-0.2, -0.06, 0.28] },                    // hugged in, the blade clear behind the shoulder
  sword:  { h: [0.24, 0.27, 0.58], b: [-0.02, 0.04, 1], p: [0.5, -0.85, 0], o: [-0.2, -0.06, -0.26], op: [-1, 0, -0.1] },   // Makashi: the arm out, the point on the line, the free hand in the small of the back
  salute: { h: [0.12, 0.2, 0.32], b: [0, 1, 0.06], p: [0.7, -0.7, 0], o: [-0.2, -0.06, -0.26], op: [-1, 0, -0.1] },         // the hilt before the lips
  trailS: { h: [0.46, -0.2, 0], b: [0.3, -0.72, -0.62], p: OUT, o: [-0.2, -0.06, -0.26], op: [-1, 0, -0.1] },               // ...swept down and away, in one line with the body
  loaded: { h: [0.46, 0.1, 0.06], b: [-0.12, 0.12, 0.98], p: [0.7, -0.3, -0.6], o: [-0.2, -0.06, -0.26], op: [-1, 0, -0.1] },   // the thrust drawn back
  shield: { h: [0.14, 0.02, 0.4], b: [-0.12, 0.97, 0.16], p: DOWN, two: 1 },                                     // Soresu: the blade upright before him
  shieldR:{ h: [0.36, 0.02, 0.32], b: [0.2, 0.96, 0.1], p: OUT, o: [-0.24, 0.0, 0.36] },
  obi:    { h: [0.36, 0.56, 0.04], b: [-0.16, 0.12, 0.98], p: [0.85, -0.1, -0.5], o: [-0.2, 0.2, 0.62], op: [-0.5, -0.85, 0] },   // Obi-Wan's: the blade level over his head, two fingers at the foe
  spike:  { h: [0.12, 0.74, 0.1], b: [0.05, 0.98, 0.1], rb: [0.2, -0.7, -0.7], p: [0.85, -0.3, -0.3], o: [-0.26, -0.3, 0.1] },     // straight up over his head in one hand
  spike2: { h: [0.05, 0.72, 0.16], b: [0, 1, 0.04], rb: [0.2, -0.7, -0.7], p: [0.85, -0.3, -0.3], two: 1 },
  wings:  { h: [0.68, 0.22, -0.02], b: [0.78, 0.38, -0.5], p: [0.4, -0.8, -0.4], o: [-0.68, 0.24, -0.02], palm: 1 },   // thrown open and back
  press:  { h: [0.44, 0.04, -0.06], b: [0.6, 0.5, -0.62], p: OUT, o: [-0.3, -0.3, 0.22], palm: 1 },              // Niman: the free palm thrust down at the air
  lead:   { h: [0.42, -0.24, -0.12], b: [0.36, -0.2, -0.91], p: OUT, o: [-0.14, 0.4, 0.62], op: [-0.7, -0.6, 0], palm: 1 },     // the palm leading him, the saber left behind
  shove:  { h: [0.46, 0.04, 0], b: [0.62, 0.56, -0.55], p: OUT, o: [-0.12, 0.2, 0.68], op: [-0.7, -0.7, 0], palm: 1 },
  behind: { h: [0.06, 0.66, -0.02], b: [0.06, 0.04, -1], rb: [0.2, -0.6, -0.78], p: [0.8, -0.1, -0.4], two: 1 },   // Djem So: hauled back over his head in both hands
  high:   { h: [0.08, 0.5, 0.24], b: [0.06, 0.92, -0.38], rb: [0.2, -0.5, -0.84], p: [0.8, -0.4, -0.3], two: 1 },
  chop:   { h: [0.08, 0.1, 0.5], b: [0, 0.42, 0.91], rb: [0.5, -0.3, 0.8], p: DOWN, two: 1 },
  drag:   { h: [0.42, -0.16, 0.06], b: [0.5, -0.3, -0.81], p: OUT, two: 1 },                                      // the blade dragged behind the shoulder that leads
  over:   { h: [0.34, 0.26, 0.2], b: [0.36, 0.62, -0.7], p: OUT, two: 1 },                                        // carried on the weapon shoulder
  brace:  { h: [0.12, -0.04, 0.44], b: [-0.42, 0.72, 0.55], p: DOWN, two: 1 },
  swept:  { h: [0.46, -0.2, -0.22], b: [0.36, 0.2, -0.91], rb: [0.34, 0.34, -0.88], p: OUT, o: [-0.48, -0.18, -0.22], op: [-0.8, -0.3, -0.5] },   // both arms back like folded wings
  hand:   { h: [0.62, 0.26, -0.04], b: [0.5, 0.5, -0.7], rb: [0.34, 0.62, -0.7], p: OUT, o: [-0.3, -0.36, 0.44], palm: 1 },   // three points: the free hand to the floor, the blade up behind
  saw:    { h: [0.14, 0.64, 0.3], b: [0.04, 0.6, 0.8], p: [0.85, -0.3, -0.2], o: [-0.2, 0.0, 0.3] },             // Juyo: the blade out over his head, edge first round the somersault
  claw:   { h: [0.5, -0.22, -0.16], b: [0.5, -0.36, -0.79], p: OUT, o: [-0.22, 0.16, 0.6], palm: 1 },
  rip:    { h: [0.3, 0.36, 0.44], b: [0.3, 0.86, 0.4], p: OUT, o: [-0.5, -0.1, -0.04] },
  mace:   { h: [0.32, 0.08, 0.28], b: [0.05, 0.99, 0.1], p: OUT, two: 1 },                                        // Vaapad: dead upright at the weapon shoulder
  loadedM:{ h: [0.4, 0.2, 0.12], b: [0.16, 0.78, -0.6], p: OUT, two: 1 },                                      // ...laid back over the shoulder for the cut
  maceL:  { h: [-0.02, 0.1, 0.4], b: [-0.3, 0.94, 0.12], p: DOWN, two: 1 },
  vault:  { h: [0.3, 0.6, 0.22], b: [0.98, 0.08, 0.1], p: [0.5, -0.5, -0.7], two: 1 },                            // the staff: level over his head, a bar
  bar:    { h: [0.3, -0.04, 0.42], b: [0.98, 0.1, 0.1], p: DOWN, two: 1 },
  prop:   { h: [0.52, 0.0, 0.16], b: [0, 1, 0], p: [0.9, -0.4, -0.1], o: [-0.6, 0.16, 0.08] },                   // whirled beside him
  fan:    { h: [0.28, 0.04, 0.54], b: [0, 1, 0.05], p: DOWN, o: [-0.5, -0.02, -0.05] },                           // whirled before him, a wall
  maul:   { h: [0.5, -0.2, 0.1], b: [0.8, -0.22, 0.56], p: OUT, o: [-0.46, 0.06, 0.2] },
  hug:    { h: [0.2, -0.08, 0.28], b: [0.7, 0.7, 0.1], p: DOWN, two: 1 },
  cross:  { h: [0.12, 0.06, 0.36], b: [-0.56, 0.74, 0.36], rb: [0.6, -0.1, -0.78], p: DOWN, o: [-0.12, 0.0, 0.32] },   // Jar'Kai: the blades crossed before him
  spread: { h: [0.62, 0.3, 0.04], b: [0.8, 0.58, 0.1], rb: [0.8, 0.2, -0.56], p: [0.4, -0.85, -0.3], o: [-0.62, 0.3, 0.04] },
  // coming down: the blade driven, swept or grounded (data/leaps.js)
  stab:   { h: [0.1, 0.52, 0.3], b: [0.02, -1, 0.12], rb: [0.02, -1, 0.12], p: [0.85, -0.3, -0.3], two: 1 },          // turned point down over the fall, both fists on it
  stuck:  { h: [0.1, -0.02, 0.46], b: [0.02, -0.96, 0.28], rb: [0.02, -0.96, 0.28], p: [0.8, -0.5, -0.2], two: 1 },    // ...and driven in
  stuck1: { h: [0.2, 0.04, 0.44], b: [0.04, -0.96, 0.24], rb: [0.04, -0.96, 0.24], p: [0.85, -0.4, -0.3], o: [-0.62, 0.22, -0.1] },   // in one hand, the other thrown up behind
  smash:  { h: [0.06, -0.2, 0.5], b: [0, -0.5, 0.87], rb: [0.1, -0.9, 0.42], p: [0.6, -0.8, 0], two: 1 },
  reap:   { h: [0.5, -0.22, 0.32], b: [0.96, -0.14, 0.24], rb: [0.8, -0.1, -0.6], p: OUT, o: [-0.52, -0.02, 0.0] },     // swept out level and low
  reap2:  { h: [0.5, -0.2, 0.34], b: [0.8, -0.34, 0.5], rb: [0.72, -0.2, -0.66], p: OUT, o: [-0.5, -0.2, 0.34], op: [-0.8, -0.5, -0.3] },   // Jar'Kai: both of them, one to a side
  point:  { h: [0.26, 0.02, 0.56], b: [0, -0.52, 0.85], p: [0.5, -0.85, 0], o: [-0.2, -0.06, -0.26], op: [-1, 0, -0.1] },   // Makashi: the point laid on the fallen
  palmG:  { h: [0.5, 0.08, -0.12], b: [0.55, 0.6, -0.58], rb: [0.42, 0.3, -0.86], p: [0.85, 0.1, -0.5], o: [-0.14, -0.42, 0.5], palm: 1 },              // the free palm put to the floor, the saber held up behind
  fold:   { h: [0.42, -0.2, -0.2], b: [0.56, -0.1, -0.82], rb: [0.4, 0.4, -0.82], p: OUT, o: [-0.42, -0.2, -0.2], op: [-0.8, -0.5, -0.3] },
};

export const LEGS = {
  tuck:   [-1.95, 2.3, -1.8, 2.3, 0.08],
  coil:   [-1.05, 1.6, -0.6, 1.45, 0.08],
  pike:   [-1.6, 0.1, -1.5, 0.1, 0.04],
  line:   [0.1, 0.08, 0.16, 0.14, 0.01],
  cross:  [0.02, 0.1, 0.16, 0.3, -0.06],       // straight, one ankle over the other
  arch:   [0.42, 0.55, 0.3, 0.75, 0.05],
  bow:    [0.35, 1.7, 0.18, 1.5, 0.12],        // heels up behind an arched back
  reach:  [-0.42, 0.5, -0.12, 0.28, 0.08],
  knee:   [-1.6, 1.75, 0.2, 0.25, 0.03],       // one knee driven up, the other leg long under him
  kneeR:  [0.2, 0.25, -1.6, 1.75, 0.03],
  bound:  [-1.25, 0.95, 0.75, 0.3, 0.05],      // a long bound, left leg leading
  boundR: [0.75, 0.3, -1.25, 0.95, 0.05],
  split:  [-1.45, 0.12, 0.95, 0.22, 0.1],
  splitR: [0.95, 0.22, -1.45, 0.12, 0.1],
  star:   [-0.25, 0.3, 0.1, 0.4, 0.55],
  plant:  [-1.1, 1.0, 0.6, 0.35, 0.08],        // down on the left, deep, the right leg long behind
  plantR: [0.6, 0.35, -1.1, 1.0, 0.08],
  step:   [-0.5, 0.55, 0.35, 0.4, 0.06],
  stepR:  [0.35, 0.4, -0.5, 0.55, 0.06],
  sit:    [-1.35, 1.75, -0.95, 1.7, 0.28],
  wideR:  [-0.35, 0.3, -1.0, 1.45, 0.55, 0.25],   // his weight dropped on the right leg, the left one long out to its side
  wideL:  [-1.0, 1.45, -0.35, 0.3, 0.25, 0.55],
  pivot:  [-0.95, 1.6, 0.08, 0.25, 0.04],
  sweepR: [-1.5, 2.25, -0.95, 0.08, 0.2, 0.5],     // right down on the left heel, the right leg long along the floor
  back:   [-0.85, 0.2, 0.25, 1.0, 0.1],         // sat back over the right leg, the left one long ahead
  backR:  [0.25, 1.0, -0.85, 0.2, 0.1],
  trail:  [-1.0, 0.3, -0.75, 0.45, 0.1],        // both legs left out ahead of him, flying backward
};

/* the ground turn a few of them share: low on one foot, all the way round */
const whirl = (way, arm, o = {}) => ({ keys: [
  { u: 0.14, spin: 0.06 * way, lean: 0.22, twist: -0.4 * way, foot: 1, legs: o.in || 'step', arm: o.from || 'low' },
  { u: 0.4, spin: 0.45 * way, bank: o.bank || 0, pitch: o.pitch || 0, lean: o.lean ?? 0.12, twist: 0.25 * way, legs: 'pivot', arm },
  { u: 0.66, spin: 0.86 * way, foot: 1, twist: 0.3 * way, legs: o.out || 'plantR', arm: o.through || arm },
  { u: 0.84, spin: way, lean: 0.14, bank: 0, pitch: 0, twist: 0.1 * way, arm: o.to || 'front' } ] });

export const ACROBATICS = {
  /* FORM I SHII-CHO (Kit Fisto): broad and open, nothing fancy, everything at arm's length */
  shiicho: {
    // THE WIDE TURN: thrown open like a star and once round, the blade drawing a ring about him
    double: { keys: [
      { u: 0.13, spin: 0.05, pitch: 0.1, lean: 0.28, twist: 0.5, legs: 'coil', arm: 'low' },
      { u: 0.32, spin: -0.14, lift: 0.12, pitch: 0.04, lean: -0.16, twist: 0.3, legs: [-0.7, 0.35, 0.45, 0.6, 0.4], arm: 'wide' },
      { u: 0.55, spin: -0.62, lift: 0.22, lean: -0.24, twist: -0.12, legs: [-0.3, 0.3, 0.5, 0.55, 0.45], arm: 'wide' },
      { u: 0.74, spin: -0.95, lean: 0.05, twist: -0.42, legs: [-0.9, 0.9, 0.2, 0.7, 0.24], arm: 'across' },
      { u: 0.88, spin: -1, lean: 0.14, twist: -0.1, legs: 'reach', arm: 'front' } ] },
    dash: {
      fwd: { keys: [   // a long driving bound, the sweep carried through as he lands
        { u: 0.14, pitch: 0.34, lean: 0.2, twist: 0.5, foot: 0.8, legs: [-0.9, 1.3, 0.6, 0.1, 0.05], arm: 'low' },
        { u: 0.42, pitch: 0.28, lift: 0.24, foot: 0, lean: 0.02, twist: 0.42, legs: 'split', arm: 'wide' },
        { u: 0.72, pitch: 0.16, lift: 0, foot: 1, lean: 0.24, twist: -0.35, legs: 'plant', arm: 'across' },
        { u: 0.9, lean: 0.12, twist: -0.12, legs: 'step', arm: 'front' } ] },
      side: { keys: [   // a leap to the side with both arms and both legs thrown open
        { u: 0.14, bank: 0.3, foot: 0.8, lean: 0.2, legs: [-0.55, 0.95, -0.9, 1.3, 0.35, 0.05], arm: 'front' },
        { u: 0.44, bank: 0.12, lift: 0.26, foot: 0, side: -0.12, lean: -0.05, legs: 'star', arm: 'wide' },
        { u: 0.74, bank: -0.16, lift: 0, foot: 1, side: 0.26, lean: 0.24, legs: 'wideR', arm: 'wide' },
        { u: 0.92, bank: 0, legs: [-0.3, 0.6, -0.35, 0.75, 0.22], arm: 'front' } ] },
      back: { keys: [   // back out of it, and the ground before him swept clear
        { u: 0.14, pitch: -0.1, lean: 0.3, foot: 0.8, twist: -0.45, legs: 'coil', arm: 'across' },
        { u: 0.44, pitch: -0.24, lift: 0.22, foot: 0, lean: 0.16, twist: 0.1, legs: 'trail', arm: 'front' },
        { u: 0.74, pitch: 0.02, lift: 0, foot: 1, lean: 0.3, twist: 0.45, legs: 'back', arm: 'wide' },
        { u: 0.92, twist: 0.1, legs: 'step', arm: 'front' } ] },
    },
    // THE CLEARING STEP: right round on one foot with the blade out level
    roll: { fwd: whirl(-1, 'wide', { through: 'across' }), side: whirl(-1, 'wide', { bank: 0.12, through: 'across', out: 'wideR' }), back: whirl(-1, 'wide', { pitch: -0.1, through: 'across', out: 'back' }) },
  },

  /* FORM II MAKASHI (Dooku): a fencer. Upright, unhurried, the free hand never leaves the small of his back */
  makashi: {
    // THE COUNT'S LEAP (over the rail on the Invisible Hand): one slow somersault, straight as a blade, out to the point
    double: { keys: [
      { u: 0.13, somer: 0, lean: -0.06, legs: [-0.7, 1.0, 0.1, 0.4, 0.02], arm: 'salute' },
      { u: 0.3, somer: 0.14, lift: 0.26, lean: -0.2, nod: -0.15, legs: 'line', arm: 'trailS' },
      { u: 0.52, somer: 0.53, lift: 0.5, lean: -0.16, legs: 'cross', arm: 'trailS' },
      { u: 0.74, somer: 0.93, lift: 0.3, lean: 0.02, nod: 0.1, legs: [-0.35, 0.15, 0.1, 0.25, 0.02], arm: 'salute' },
      { u: 0.86, somer: 1, lean: 0.04, twist: -0.4, legs: [0.1, 0.5, -0.4, 0.3, 0.05], arm: 'sword' } ] },
    dash: {
      fwd: { keys: [   // THE FLECHE: the point goes first and he runs after it, the back leg crossing through
        { u: 0.13, pitch: 0.2, twist: -0.5, foot: 0.9, legs: [0.5, 0.2, -0.75, 0.9, 0.04], arm: 'sword' },
        { u: 0.42, pitch: 0.52, twist: -0.62, look: 0.45, lift: 0.12, foot: 0, nod: -0.3, legs: [-0.7, 0.7, 0.55, 0.12, 0.02], arm: 'sword' },
        { u: 0.7, pitch: 0.26, twist: -0.4, look: 0.3, lift: 0, foot: 1, legs: 'plant', arm: 'sword' },
        { u: 0.9, pitch: 0.02, nod: 0, twist: -0.25, legs: 'step', arm: 'salute' } ] },
      side: { keys: [   // THE INQUARTATA: off the line with the back leg crossed behind, side on, the point still in his face
        { u: 0.14, spin: -0.06, bank: 0.12, foot: 1, legs: [-0.2, 0.5, -0.35, 0.65, 0.12, 0.2], arm: 'sword' },
        { u: 0.42, spin: -0.17, bank: 0.14, lift: 0.1, foot: 0, look: 0.6, side: -0.1, legs: [0.5, 0.35, -0.3, 0.45, -0.34, 0.2], arm: 'sword' },
        { u: 0.7, spin: -0.13, bank: -0.04, lift: 0, foot: 1, look: 0.5, side: 0.06, legs: [0.4, 0.35, -0.65, 0.85, 0.12, 0.22], arm: 'sword' },
        { u: 0.92, spin: -0.03, legs: 'stepR' } ] },
      back: { keys: [   // the retreat: one light spring, dead upright, giving ground and nothing else
        { u: 0.14, pitch: -0.05, foot: 1, twist: -0.4, look: 0.3, legs: [-0.1, 0.5, -0.65, 0.65, 0.05], arm: 'sword' },
        { u: 0.42, pitch: -0.12, lift: 0.16, foot: 0, twist: -0.5, look: 0.4, legs: [0.25, 0.3, -0.55, 0.12, 0.02], arm: 'sword' },
        { u: 0.7, pitch: 0, lift: 0, foot: 1, twist: -0.45, look: 0.35, legs: 'backR', arm: 'sword' },
        { u: 0.92, twist: -0.2, legs: 'stepR', arm: 'sword' } ] },
    },
    roll: {
      fwd: { hips: 0.82, keys: [   // the lunge: front knee over the foot, back leg straight, the arm already there
        { u: 0.16, pitch: 0.08, foot: 1, twist: -0.35, legs: [0.3, 0.2, -1.0, 0.7, 0.04], arm: 'sword' },
        { u: 0.45, pitch: 0.2, foot: 1, twist: -0.6, look: 0.4, legs: [0.95, 0.1, -1.2, 1.05, 0.05], arm: 'sword' },
        { u: 0.7, pitch: 0.14, twist: -0.5, look: 0.35, legs: [0.8, 0.2, -1.05, 0.95, 0.05], arm: 'sword' },
        { u: 0.92, twist: -0.2, foot: 1, legs: 'stepR' } ] },
      side: { keys: [   // THE VOID: the rear foot slipped across behind, the body out of the way, and the point never off the line
        { u: 0.2, foot: 1, bank: 0.1, twist: -0.35, look: 0.25, legs: [-0.3, 0.3, -0.5, 0.75, 0.32, 0.1], arm: 'sword' },
        { u: 0.5, foot: 1, bank: -0.06, side: 0.14, twist: -0.62, look: 0.45, legs: [0.2, 0.25, -0.7, 0.95, 0.12, 0.2], arm: 'sword' },
        { u: 0.88, foot: 1, bank: 0, side: 0, twist: -0.35, look: 0.25, legs: 'stepR', arm: 'sword' } ] },
      back: { keys: [   // the half step that loads the thrust
        { u: 0.2, foot: 1, pitch: -0.06, twist: 0.1, legs: 'stepR', arm: 'sword' },
        { u: 0.5, foot: 1, pitch: -0.12, lean: 0.1, twist: 0.4, look: -0.35, legs: [0.3, 1.15, -0.95, 0.25, 0.06], arm: 'loaded' },
        { u: 0.82, foot: 1, pitch: -0.08, twist: 0.35, look: -0.3, legs: [0.25, 1.0, -0.85, 0.3, 0.06], arm: 'loaded' } ] },
    },
  },

  /* FORM III SORESU (Obi-Wan): small, tidy, always behind the blade, and always ending in that guard */
  soresu: {
    // a tight front tuck with the blade wheeled round him like a shell, over early, and down in his guard
    double: { keys: [
      { u: 0.12, somer: 0.02, lean: 0.3, legs: 'coil', arm: 'shield' },
      { u: 0.3, somer: 0.3, lift: 0.26, lean: 0.5, nod: 0.3, wheel: 0.35, legs: 'tuck', arm: 'shieldR' },
      { u: 0.5, somer: 0.74, lift: 0.3, lean: 0.45, wheel: 1, legs: 'tuck', arm: 'shieldR' },
      { u: 0.68, somer: 0.98, lift: 0.18, lean: -0.08, nod: 0, wheel: 1, twist: 0.3, legs: [-1.0, 1.2, 0.1, 0.5, 0.1], arm: 'obi' },
      { u: 0.76, somer: 1 },
      { u: 0.9, twist: 0.3, look: -0.2, legs: 'reach', arm: 'obi' } ] },
    dash: {
      fwd: { keys: [   // low and level behind the blade, one circle of it clearing the way
        { u: 0.14, pitch: 0.12, foot: 1, lean: 0.12, legs: [-0.75, 1.1, 0.5, 0.2, 0.08], arm: 'shieldR' },
        { u: 0.42, pitch: 0.18, foot: 0.2, lift: 0.1, wheel: 0.55, legs: [-1.3, 0.75, 0.9, 0.3, 0.08], arm: 'shieldR' },
        { u: 0.7, pitch: 0.08, foot: 1, wheel: 1, lean: 0.16, legs: 'plant', arm: 'shield' },
        { u: 0.92, wheel: 1, legs: 'step', arm: 'shield' } ] },
      side: { keys: [   // the shoulder slipped out of the way and the blade left where he was
        { u: 0.14, bank: 0.2, foot: 1, twist: 0.2, legs: [-0.4, 0.6, -0.7, 1.0, 0.35, 0.1], arm: 'shieldR' },
        { u: 0.44, bank: 0.12, foot: 0.2, lift: 0.1, spin: 0.1, wheel: 0.6, twist: 0.35, look: -0.5, legs: [-0.1, 0.35, -0.7, 0.75, 0.42, 0.5], arm: 'shieldR' },
        { u: 0.72, bank: -0.1, foot: 1, spin: 0.07, wheel: 1, side: 0.12, look: -0.35, legs: 'wideR', arm: 'shield' },
        { u: 0.92, wheel: 1, look: 0, legs: [-0.4, 0.7, -0.35, 0.75, 0.15] } ] },
      back: { keys: [   // back along the floor and up into the guard, two fingers at the foe
        { u: 0.14, pitch: -0.06, foot: 1, lean: 0.18, legs: 'sit', arm: 'shield' },
        { u: 0.42, pitch: -0.18, foot: 0.2, lift: 0.1, lean: 0.12, twist: 0.2, legs: [-0.95, 0.35, 0.3, 0.8, 0.12], arm: 'shieldR', wheel: 0.6 },
        { u: 0.68, pitch: -0.12, foot: 1, twist: 0.5, look: -0.4, wheel: 1, legs: 'back', arm: 'obi' },
        { u: 0.94, wheel: 1, twist: 0.45, look: -0.35, foot: 1, legs: 'back', arm: 'obi' } ] },
    },
    roll: {
      // (his guard is really up all through these, so the block holds the blade: anim/saber.js. The step is the move)
      fwd: { keys: [
        { u: 0.2, pitch: 0.1, foot: 1, lean: 0.14, legs: [-0.9, 1.15, 0.45, 0.3, 0.1], arm: 'shield' },
        { u: 0.42, pitch: 0.12, foot: 1, lean: 0.16, twist: -0.15, legs: 'plant', arm: 'shield' },
        { u: 0.68, pitch: 0.06, foot: 1, lean: 0.1, legs: [-0.9, 0.8, 0.5, 0.4, 0.08], arm: 'shield' },
        { u: 0.92, foot: 1, legs: 'step', arm: 'shield' } ] },
      side: { keys: [
        { u: 0.16, bank: 0.14, foot: 1, lean: 0.2, legs: [-0.55, 1.0, -0.85, 1.3, 0.3, 0.05], arm: 'shield' },
        { u: 0.38, bank: 0.12, foot: 0.8, lift: 0.03, twist: 0.25, look: -0.25, legs: [-0.05, 0.15, -0.8, 0.9, 0.5, 0.3], arm: 'shield' },
        { u: 0.66, bank: -0.08, foot: 1, side: 0.18, lean: 0.24, look: 0, legs: 'wideR', arm: 'shield' },
        { u: 0.9, foot: 1, legs: [-0.4, 0.7, -0.35, 0.75, 0.15], arm: 'shield' } ] },
      back: { keys: [
        { u: 0.2, pitch: -0.1, foot: 1, lean: 0.16, legs: 'back', arm: 'shield' },
        { u: 0.55, pitch: -0.1, foot: 1, twist: 0.45, look: -0.35, legs: [-0.95, 0.25, 0.15, 1.25, 0.12], arm: 'obi' },
        { u: 0.92, foot: 1, twist: 0.4, look: -0.3, legs: 'back', arm: 'obi' } ] },
    },
  },

  /* FORM IV ATARU (Yoda, Qui-Gon): never on the ground, never facing one way for long */
  ataru: {
    // THE CORKSCREW: a somersault laid out long with two full twists in it, opening at the bottom
    double: { keys: [
      { u: 0.1, somer: 0.02, lean: 0.25, twist: 0.35, legs: 'coil', arm: 'low' },
      { u: 0.27, somer: 0.2, spin: -0.15, lift: 0.4, lean: -0.1, legs: [-0.35, 0.3, -0.1, 0.35, 0.03], arm: 'tuck' },
      { u: 0.5, somer: 0.55, spin: -1.05, lift: 0.6, lean: -0.06, legs: 'cross', arm: 'tuck' },
      { u: 0.7, somer: 0.9, spin: -1.88, lift: 0.36, lean: 0.12, legs: [-1.2, 1.4, -0.5, 1.1, 0.12], arm: 'wide' },
      { u: 0.82, somer: 1, spin: -2, lean: -0.08, legs: [-0.95, 0.9, 0.35, 0.8, 0.12], arm: 'wide' },
      { u: 0.93, lean: 0.1, legs: 'reach', arm: 'low' } ] },
    dash: {
      fwd: { keys: [   // THE FRONT AERIAL: dived over one leg, the other whipping up and over first, and down on that one with the first still high before him
        { u: 0.12, somer: 0.05, foot: 0.6, lean: 0.4, legs: [-0.8, 0.9, 0.5, 0.2, 0.05], arm: 'low' },
        { u: 0.36, somer: 0.36, lift: 0.5, foot: 0, lean: 0.15, legs: 'split', arm: 'tuck' },
        { u: 0.58, somer: 0.7, lift: 0.52, lean: -0.3, legs: [-1.2, 0.16, 0.8, 0.4, 0.08], arm: 'wide' },
        { u: 0.76, somer: 0.98, foot: 0.6, lift: 0.06, lean: -0.12, legs: [-1.3, 0.3, 0.22, 0.4, 0.08], arm: 'wide' },
        { u: 0.93, somer: 1, foot: 1, lean: 0.08, legs: 'step', arm: 'low' } ] },
      side: { keys: [   // THE BUTTERFLY: laid out flat and turned over once, legs opening behind him like a fan
        { u: 0.12, bank: 0.3, spin: 0.02, foot: 0.6, lean: 0.35, twist: -0.5, legs: [-0.5, 0.8, -0.8, 1.2, 0.35, 0.1], arm: 'across' },
        { u: 0.34, bank: 1.15, spin: 0.24, lift: 0.42, foot: 0, lean: -0.1, twist: 0.2, legs: [0.5, 0.15, -0.6, 0.3, 0.7, 0.3], arm: 'wide' },
        { u: 0.56, bank: 1.25, spin: 0.62, lift: 0.52, lean: -0.32, legs: [-0.5, 0.25, 0.6, 0.2, 0.4, 0.7], arm: 'wide' },
        { u: 0.8, bank: 0.3, spin: 0.97, lift: 0.1, lean: 0.12, legs: [0.25, 0.6, -0.8, 0.7, 0.25, 0.2], arm: 'low' },
        { u: 0.93, bank: 0, spin: 1, foot: 1, legs: 'stepR', arm: 'low' } ] },
      back: { keys: [   // a back layout, long and arched, the blade drawing the circle
        { u: 0.12, somer: -0.03, foot: 0.6, lean: -0.1, nod: -0.3, legs: 'sit', arm: 'front' },
        { u: 0.36, somer: -0.3, lift: 0.55, foot: 0, lean: -0.5, nod: -0.4, legs: 'arch', arm: 'wide' },
        { u: 0.58, somer: -0.68, lift: 0.55, lean: -0.1, nod: 0, legs: [-0.8, 0.3, -0.6, 0.35, 0.05], arm: 'wide' },
        { u: 0.8, somer: -1, lift: 0.28, lean: 0.35, legs: [-0.9, 0.9, -0.4, 1.0, 0.1], arm: 'low' },
        { u: 0.93, somer: -1, foot: 1, legs: 'sit', arm: 'low' } ] },
    },
    roll: {
      fwd: { keys: [   // over the shoulder, along the floor, and up already moving
        { u: 0.14, somer: 0.12, hug: 1, lean: 0.55, nod: 0.5, twist: 0.4, legs: [-1.1, 1.4, 0.1, 0.5, 0.08], arm: 'tuck' },
        { u: 0.42, somer: 0.5, hug: 1, lean: 0.75, nod: 0.6, legs: 'tuck', arm: 'tuck' },
        { u: 0.7, somer: 0.9, hug: 1, lean: 0.5, nod: 0.1, legs: [-1.9, 2.3, -1.2, 1.9, 0.12], arm: 'tuck' },
        { u: 0.88, somer: 1, hug: 0, foot: 1, lean: 0.25, legs: 'plant', arm: 'low' } ] },
      side: { keys: [   // a cartwheel with no hands in it, no higher than his hip
        { u: 0.14, roll: 0.06, foot: 0.6, side: 0.3, legs: [-0.3, 0.3, -0.6, 1.0, 0.5, 0.1], arm: 'low' },
        { u: 0.4, roll: 0.42, lift: 0.3, foot: 0, side: 0.1, legs: [-0.25, 0.12, 0.2, 0.15, 0.85], arm: 'wide' },
        { u: 0.64, roll: 0.78, lift: 0.26, side: -0.2, legs: [-0.5, 0.3, 0.1, 0.2, 0.75, 0.6], arm: 'wide' },
        { u: 0.86, roll: 1, lift: 0, foot: 1, side: 0, legs: 'wideL', arm: 'low' } ] },
      back: { keys: [   // a spring back that turns once in the air, one knee up
        { u: 0.14, spin: 0.03, foot: 0.8, lean: 0.25, twist: -0.4, legs: 'coil', arm: 'across' },
        { u: 0.42, spin: 0.45, pitch: -0.12, lift: 0.28, foot: 0, lean: -0.08, legs: [-1.3, 1.9, 0.1, 0.15, 0.04], arm: 'wide' },
        { u: 0.7, spin: 0.95, lift: 0.06, pitch: 0, lean: 0.2, legs: 'coil', arm: 'wide' },
        { u: 0.86, spin: 1, lift: 0, foot: 1, legs: 'back', arm: 'low' } ] },
    },
  },

  /* FORM VI NIMAN (the Jedi of Geonosis): half of it is the saber, the other half is the open hand */
  niman: {
    // THE SWAN: the air pressed away under his palm, up into a long open arch, then folded over the top and out
    double: { keys: [
      { u: 0.12, pitch: 0.05, lean: 0.2, legs: 'knee', arm: 'press' },
      { u: 0.34, somer: 0.13, lift: 0.4, lean: -0.42, nod: -0.25, legs: 'arch', arm: 'wings' },
      { u: 0.52, somer: 0.42, lift: 0.52, lean: 0.35, nod: 0.2, legs: 'pike', arm: 'wings' },
      { u: 0.7, somer: 0.85, lift: 0.34, lean: 0.3, legs: [-1.5, 0.9, -1.2, 1.0, 0.06], arm: 'wings' },
      { u: 0.83, somer: 1, lean: -0.06, nod: 0, legs: [-0.9, 1.0, -0.1, 0.5, 0.08], arm: 'press' },
      { u: 0.95, legs: 'reach', arm: 'press' } ] },
    dash: {
      fwd: { keys: [   // THE GLIDE: laid out along the ground behind his own hand
        { u: 0.12, pitch: 0.35, foot: 0.8, twist: 0.3, legs: [-0.9, 1.1, 0.6, 0.1, 0.04], arm: 'lead' },
        { u: 0.36, pitch: 1.0, lift: 0.1, foot: 0, lean: -0.22, nod: -0.5, twist: 0.35, legs: [0.2, 0.15, 0.45, 0.6, 0.04], arm: 'lead' },
        { u: 0.6, pitch: 0.9, lift: 0.08, lean: -0.2, nod: -0.45, twist: 0.3, legs: [-0.7, 1.0, 0.4, 0.4, 0.05], arm: 'lead' },
        { u: 0.82, pitch: 0.24, lift: 0, foot: 1, lean: 0.12, nod: 0, legs: 'plant', arm: 'press' },
        { u: 0.94, legs: 'step', arm: 'press' } ] },
      side: { keys: [   // turned right round the blow with his arms open, the palm coming through last
        { u: 0.14, spin: 0.04, bank: 0.25, foot: 0.8, twist: -0.4, legs: [-0.4, 0.7, -0.7, 1.0, 0.3, 0.1], arm: 'tuck' },
        { u: 0.42, spin: 0.45, bank: 0.35, lift: 0.18, foot: 0, lean: -0.1, twist: 0.1, legs: 'pivot', arm: 'wings' },
        { u: 0.68, spin: 0.9, bank: 0.05, lift: 0.02, foot: 0.8, twist: 0.35, legs: [0.3, 0.4, -0.85, 0.85, 0.2], arm: 'press' },
        { u: 0.84, spin: 1, bank: 0, foot: 1, lean: 0.12, twist: 0.3, legs: 'wideR', arm: 'shove' } ] },
      back: { keys: [   // THE SHOVE: a Force push at nothing, and it is he who goes
        { u: 0.12, foot: 0.8, twist: 0.35, lean: 0.12, legs: 'sit', arm: 'shove' },
        { u: 0.36, pitch: -0.12, lift: 0.2, foot: 0, lean: 0.5, nod: -0.3, twist: 0.4, legs: 'trail', arm: 'shove' },
        { u: 0.66, pitch: -0.1, lift: 0.03, foot: 0.8, lean: 0.4, twist: 0.35, legs: [-0.9, 0.35, -0.3, 0.9, 0.14], arm: 'shove' },
        { u: 0.88, pitch: 0, lift: 0, foot: 1, lean: 0.18, legs: 'back', arm: 'press' } ] },
    },
    roll: {
      fwd: { keys: [   // in behind the open hand, the saber kept back
        { u: 0.18, pitch: 0.12, foot: 1, lean: 0.14, twist: 0.25, legs: [-0.85, 1.05, 0.4, 0.3, 0.08], arm: 'shove' },
        { u: 0.5, pitch: 0.16, foot: 1, lean: 0.18, twist: 0.35, look: -0.25, legs: 'plant', arm: 'shove' },
        { u: 0.9, pitch: 0, foot: 1, twist: 0.1, look: 0, legs: 'step', arm: 'front' } ] },
      side: { keys: [   // off the line on a bent knee, the palm left where the blow is coming
        { u: 0.18, bank: 0.16, foot: 1, lean: 0.16, legs: [-0.35, 0.4, -0.8, 1.15, 0.4, 0.1], arm: 'front' },
        { u: 0.5, bank: -0.08, foot: 1, side: 0.14, lean: 0.22, twist: 0.25, look: -0.25, legs: 'wideR', arm: 'shove' },
        { u: 0.9, bank: 0, foot: 1, side: 0, lean: 0.12, twist: 0.05, look: 0, legs: [-0.4, 0.7, -0.4, 0.8, 0.16], arm: 'front' } ] },
      back: { keys: [
        { u: 0.16, foot: 1, twist: 0.35, lean: 0.12, legs: 'sit', arm: 'shove' },
        { u: 0.48, pitch: -0.08, lift: 0.08, foot: 0.3, lean: 0.36, twist: 0.38, nod: -0.2, legs: [-0.85, 0.3, -0.35, 0.7, 0.1], arm: 'shove' },
        { u: 0.76, pitch: 0, lift: 0, foot: 1, lean: 0.24, twist: 0.2, legs: 'back', arm: 'press' } ] },
    },
  },

  /* THE SABER STAFF (Darth Maul): a tumbler, and the staff never stops turning */
  staff: {
    // over the top in a full split with the staff whirling beside him, and down wide with it held out low
    double: { keys: [
      { u: 0.11, somer: 0.03, lean: 0.3, legs: 'knee', arm: 'bar', wheel: 0 },
      { u: 0.3, somer: 0.26, lift: 0.4, lean: 0.12, legs: 'split', arm: 'prop', wheel: -0.6 },
      { u: 0.52, somer: 0.62, lift: 0.55, lean: -0.25, legs: [-0.9, 0.12, 1.0, 0.2, 0.2], arm: 'prop', wheel: -1.7 },
      { u: 0.74, somer: 0.95, lift: 0.3, lean: 0.05, legs: [-1.1, 0.3, 0.45, 0.45, 0.24], arm: 'prop', wheel: -2.7 },
      { u: 0.84, somer: 1, lean: 0.12, wheel: -3, legs: [-0.5, 0.9, -0.7, 0.8, 0.3] },
      { u: 0.94, wheel: -3, lean: 0.1, legs: [-0.5, 0.6, -0.3, 0.5, 0.3], arm: 'maul' } ] },
    dash: {
      fwd: { keys: [   // a front handspring: hands, back, feet, the staff a bar over his head
        { u: 0.12, somer: 0.07, foot: 0.7, lean: 0.4, legs: [-0.8, 0.9, 0.5, 0.15, 0.05], arm: 'bar' },
        { u: 0.38, somer: 0.42, lift: 0.16, foot: 0, lean: -0.12, nod: -0.4, legs: 'split', arm: 'vault' },
        { u: 0.6, somer: 0.74, lift: 0.34, lean: -0.5, nod: -0.4, legs: [-0.75, 0.22, 0.32, 0.72, 0.07], arm: 'vault' },   // (over in the split still: the leg he sprang from follows the other one round, it isn't whipped after it)
        { u: 0.82, somer: 0.98, lift: 0.06, lean: -0.1, nod: 0, legs: [-0.72, 0.6, -0.2, 0.6, 0.16], arm: 'vault' },
        { u: 0.93, somer: 1, foot: 1, lean: 0.12, legs: [-0.7, 0.9, 0.1, 0.8, 0.2], arm: 'maul' } ] },
      side: { keys: [   // the aerial: a cartwheel on nothing at all, legs wide, staff whirling
        { u: 0.12, roll: 0.05, foot: 0.6, side: 0.3, legs: [-0.3, 0.3, -0.7, 1.1, 0.45, 0.1], arm: 'bar', wheel: 0 },
        { u: 0.36, roll: 0.36, lift: 0.5, foot: 0, side: 0.1, legs: [-0.3, 0.08, 0.3, 0.12, 0.95], arm: 'prop', wheel: -0.7 },
        { u: 0.6, roll: 0.74, lift: 0.48, side: -0.2, legs: [-0.4, 0.15, 0.2, 0.12, 0.9], arm: 'prop', wheel: -1.4 },
        { u: 0.82, roll: 0.99, lift: 0.06, side: 0, wheel: -2, legs: [-0.7, 0.7, -0.2, 0.3, 0.4], arm: 'prop' },
        { u: 0.93, roll: 1, wheel: -2, foot: 1, legs: 'wideL', arm: 'maul' } ] },
      back: { keys: [   // a back handspring, whipped
        { u: 0.12, somer: -0.05, foot: 0.7, lean: -0.05, nod: -0.4, legs: 'sit', arm: 'bar' },
        { u: 0.36, somer: -0.36, lift: 0.28, foot: 0, lean: -0.55, nod: -0.5, legs: 'arch', arm: 'vault' },
        { u: 0.58, somer: -0.68, lift: 0.38, lean: -0.15, legs: [-0.5, 0.1, -0.35, 0.15, 0.08], arm: 'vault' },
        { u: 0.8, somer: -1, lift: 0.24, lean: 0.4, nod: 0, legs: [-0.9, 0.8, -0.6, 0.8, 0.2], arm: 'vault' },
        { u: 0.93, somer: -1, foot: 1, lean: 0.2, legs: 'sit', arm: 'maul' } ] },
    },
    roll: {
      fwd: { keys: [   // straight in behind the bar, one end coming over
        { u: 0.18, pitch: 0.14, foot: 1, lean: 0.2, twist: 0.35, legs: [-0.9, 1.2, 0.4, 0.3, 0.12], arm: 'bar', wheel: 0 },
        { u: 0.5, pitch: 0.18, foot: 1, lean: 0.24, twist: -0.3, look: 0.2, legs: 'plant', arm: 'bar', wheel: -0.5 },
        { u: 0.9, pitch: 0, foot: 1, lean: 0.14, twist: 0, look: 0, legs: 'step', arm: 'bar', wheel: -0.5 } ] },
      side: { keys: [   // low and wide, the staff left standing between them
        { u: 0.18, bank: 0.2, foot: 1, lean: 0.24, legs: [-0.4, 0.35, -0.95, 1.35, 0.5, 0.15], arm: 'bar', wheel: 0 },
        { u: 0.5, bank: -0.08, foot: 1, side: 0.16, lean: 0.3, twist: 0.25, look: -0.2, legs: [-0.45, 0.3, -1.2, 1.7, 0.62, 0.25], arm: 'prop', wheel: -0.5 },
        { u: 0.9, bank: 0, foot: 1, side: 0, lean: 0.14, twist: 0, look: 0, legs: [-0.45, 0.75, -0.45, 0.85, 0.22], arm: 'bar', wheel: -1 } ] },
      back: { keys: [   // back behind a wall of it
        { u: 0.14, foot: 1, lean: 0.2, legs: 'sit', arm: 'fan', wheel: 0.1, axis: [0, 0, 1] },
        { u: 0.45, pitch: -0.12, lift: 0.14, foot: 0, lean: 0.18, wheel: 0.9, legs: [-0.9, 0.5, -0.35, 0.9, 0.2], arm: 'fan' },
        { u: 0.76, pitch: 0, lift: 0, foot: 1, lean: 0.16, wheel: 1.9, legs: 'back', arm: 'fan' },
        { u: 0.9, wheel: 2, foot: 1, legs: 'back', arm: 'maul' } ] },
    },
  },

  /* FORM V DJEM SO (Anakin, Vader, Luke): no tricks. Weight, and what he is about to do with it */
  djemso: {
    // THE HAMMER: bent back like a bow with the blade down his spine, and everything thrown forward over it on the way down
    double: { keys: [
      { u: 0.12, lean: 0.35, pitch: 0.06, nod: 0.15, legs: [-1.3, 1.7, -0.8, 1.6, 0.14], arm: 'brace' },
      { u: 0.36, lean: -0.46, pitch: -0.14, lift: 0.18, nod: 0.12, legs: 'bow', arm: 'behind' },
      { u: 0.58, lean: -0.54, pitch: -0.18, lift: 0.22, nod: 0.2, legs: [0.42, 1.85, 0.22, 1.65, 0.16], arm: 'behind' },
      { u: 0.78, lean: 0.24, pitch: 0.12, lift: 0.06, legs: [-1.25, 1.35, -0.7, 1.3, 0.2], arm: 'high' },
      { u: 0.93, lean: 0.3, legs: [-0.7, 0.8, -0.3, 0.6, 0.22], arm: 'chop' } ] },
    dash: {
      fwd: { keys: [   // THE CHARGE: shoulder down, the blade dragged behind it
        { u: 0.14, pitch: 0.34, foot: 1, twist: 0.45, lean: 0.16, legs: [-1.0, 1.4, 0.6, 0.1, 0.1], arm: 'drag' },
        { u: 0.4, pitch: 0.58, foot: 0.4, lift: 0.03, twist: 0.8, lean: 0.14, nod: -0.4, look: -0.5, legs: [-1.5, 1.35, 0.6, 0.35, 0.1], arm: 'drag' },
        { u: 0.68, pitch: 0.34, foot: 1, twist: 0.6, lean: 0.22, look: -0.4, nod: -0.2, legs: [-1.45, 1.35, 0.5, 0.45, 0.16], arm: 'drag' },
        { u: 0.9, pitch: 0.05, look: 0, twist: 0.05, nod: 0, legs: 'step', arm: 'over' } ] },
      side: { keys: [   // one heavy bound, and the ground knows about it
        { u: 0.14, bank: 0.32, foot: 1, lean: 0.24, legs: [-0.65, 1.0, -1.1, 1.6, 0.4, 0.1], arm: 'over' },
        { u: 0.42, bank: 0.2, lift: 0.14, foot: 0, side: -0.1, lean: 0.1, legs: [-0.3, 0.45, -0.9, 1.15, 0.5, 0.2], arm: 'over' },
        { u: 0.68, bank: -0.14, lift: 0, foot: 1, side: 0.24, lean: 0.36, legs: [-0.45, 0.35, -1.3, 1.85, 0.62, 0.28], arm: 'over' },
        { u: 0.92, bank: 0, foot: 1, lean: 0.14, legs: [-0.5, 0.8, -0.5, 0.95, 0.25], arm: 'over' } ] },
      back: { keys: [   // heels dug in, skidding back behind both hands
        { u: 0.14, pitch: -0.08, foot: 1, lean: 0.32, legs: 'sit', arm: 'brace' },
        { u: 0.38, pitch: -0.16, foot: 1, lean: 0.5, nod: -0.3, twist: -0.3, look: 0.2, legs: [-1.05, 0.35, 0.1, 1.55, 0.26], arm: 'brace' },
        { u: 0.7, pitch: 0.04, foot: 1, lean: 0.36, nod: -0.2, twist: 0.35, look: -0.25, legs: [-1.35, 1.5, 0.35, 0.95, 0.24], arm: 'over' },
        { u: 0.93, foot: 1, twist: 0, look: 0, legs: 'step', arm: 'over' } ] },
    },
    roll: {
      fwd: { keys: [   // THE SHOULDER DRIVE
        { u: 0.16, pitch: 0.26, foot: 1, twist: 0.5, lean: 0.2, legs: [-0.9, 1.3, 0.55, 0.15, 0.12], arm: 'drag' },
        { u: 0.45, pitch: 0.42, foot: 1, twist: 0.85, lean: 0.24, nod: -0.3, look: -0.5, legs: [-1.5, 1.3, 0.55, 0.4, 0.14], arm: 'drag' },
        { u: 0.72, pitch: 0.24, foot: 1, twist: 0.6, look: -0.35, legs: [-1.3, 1.25, 0.45, 0.5, 0.18], arm: 'drag' },
        { u: 0.92, look: 0, nod: 0, foot: 1, legs: 'step', arm: 'over' } ] },
      side: { keys: [
        { u: 0.18, bank: 0.24, foot: 1, lean: 0.22, legs: [-0.4, 0.4, -0.95, 1.35, 0.5, 0.15], arm: 'over' },
        { u: 0.4, bank: 0.06, foot: 1, side: 0.05, lean: 0.12, twist: 0.3, legs: [-0.35, 0.3, -1.1, 1.5, 0.55, 0.22], arm: 'behind' },
        { u: 0.66, bank: -0.12, foot: 1, side: 0.22, lean: 0.38, twist: -0.25, legs: [-0.45, 0.35, -1.3, 1.9, 0.62, 0.28], arm: 'brace' },
        { u: 0.92, bank: 0, foot: 1, lean: 0.14, legs: [-0.5, 0.8, -0.5, 0.95, 0.25], arm: 'over' } ] },
      back: { keys: [
        { u: 0.18, pitch: -0.08, foot: 1, lean: 0.3, legs: 'back', arm: 'brace' },
        { u: 0.55, pitch: -0.1, foot: 1, lean: 0.4, nod: -0.2, legs: [-1.05, 0.6, 0.18, 1.3, 0.26], arm: 'brace' },
        { u: 0.92, foot: 1, legs: 'step', arm: 'over' } ] },
    },
  },

  /* FORM VII JUYO (Maul, and Vader's temper): goes for the throat */
  juyo: {
    // THE SAW: two somersaults on the end of his own blade
    double: { keys: [
      { u: 0.11, somer: 0.02, lean: -0.2, nod: -0.1, legs: 'arch', arm: 'rip' },
      { u: 0.28, somer: 0.34, lift: 0.36, lean: 0.4, nod: 0.35, legs: 'tuck', arm: 'saw' },
      { u: 0.5, somer: 1.08, lift: 0.5, lean: 0.55, legs: 'tuck', arm: 'saw' },
      { u: 0.72, somer: 1.86, lift: 0.3, lean: 0.3, nod: 0.1, legs: [-1.5, 1.9, -0.9, 1.7, 0.16], arm: 'saw' },
      { u: 0.82, somer: 2, lean: 0.05, legs: [-1.0, 1.2, 0.2, 1.0, 0.16], arm: 'high' },
      { u: 0.95, lean: 0.36, legs: 'reach', arm: 'chop' } ] },
    dash: {
      fwd: { keys: [   // all but on all fours, then the blade ripped up out of the floor
        { u: 0.13, pitch: 0.6, foot: 0.8, lean: 0.3, nod: -0.4, legs: [-1.3, 1.7, 0.4, 0.2, 0.1], arm: 'claw' },
        { u: 0.38, pitch: 1.0, lift: 0.04, foot: 0, lean: 0.1, nod: -0.75, legs: 'split', arm: 'claw' },
        { u: 0.64, pitch: 0.62, foot: 1, lean: 0.24, nod: -0.5, twist: 0.35, legs: [-1.9, 1.75, 0.3, 0.5, 0.14], arm: 'claw' },
        { u: 0.86, pitch: 0.12, foot: 1, lean: -0.05, nod: 0, twist: -0.3, legs: 'plant', arm: 'rip' } ] },
      side: { keys: [   // thrown sideways off his axis, one leg whipping round after the other
        { u: 0.12, bank: 0.35, spin: -0.02, foot: 0.7, lean: 0.4, twist: 0.5, legs: [-0.7, 1.1, -1.0, 1.5, 0.35, 0.1], arm: 'claw' },
        { u: 0.34, bank: 0.85, spin: -0.28, lift: 0.36, foot: 0, lean: 0.1, twist: 0.3, legs: [-1.2, 0.2, 0.5, 1.2, 0.4], arm: 'wide' },
        { u: 0.56, bank: 0.7, spin: -0.68, lift: 0.36, lean: 0.15, legs: [0.3, 1.2, -1.2, 0.2, 0.4], arm: 'wide' },
        { u: 0.8, bank: 0.05, spin: -0.98, lift: 0.04, foot: 0.8, lean: 0.35, twist: -0.35, legs: 'sit', arm: 'across' },
        { u: 0.92, bank: 0, spin: -1, foot: 1, legs: 'wideR', arm: 'front' } ] },
      back: { keys: [   // a back tuck snatched over one shoulder, down in a crouch
        { u: 0.12, somer: -0.04, foot: 0.7, lean: 0.1, nod: -0.3, legs: 'sit', arm: 'rip' },
        { u: 0.34, somer: -0.32, bank: 0.35, lift: 0.5, foot: 0, lean: 0.25, legs: 'tuck', arm: 'tuck' },
        { u: 0.56, somer: -0.76, bank: 0.3, lift: 0.46, lean: 0.4, nod: 0, legs: 'tuck', arm: 'tuck' },
        { u: 0.76, somer: -1, bank: 0, lift: 0.06, foot: 0.6, lean: 0.45, nod: -0.3, legs: 'sit', arm: 'claw' },
        { u: 0.93, foot: 1, lean: 0.36, nod: -0.25, legs: 'sit', arm: 'claw' } ] },
    },
    roll: {
      fwd: { keys: [   // one long prowling stride, the blade hauled up as he comes
        { u: 0.16, pitch: 0.2, foot: 1, lean: 0.35, twist: 0.4, nod: -0.2, legs: [-1.1, 1.4, 0.5, 0.3, 0.12], arm: 'claw' },
        { u: 0.48, pitch: 0.26, foot: 1, lean: 0.4, twist: 0.2, nod: -0.35, legs: [-1.35, 1.2, 0.75, 0.45, 0.12], arm: 'claw' },
        { u: 0.9, pitch: 0.06, foot: 1, lean: 0.25, twist: 0, nod: -0.1, legs: 'plant', arm: 'high' } ] },
      side: { keys: [   // a sideways pounce, low, eyes on the throat
        { u: 0.16, bank: 0.24, foot: 1, lean: 0.4, twist: 0.3, nod: -0.2, legs: 'sit', arm: 'claw' },
        { u: 0.5, bank: -0.08, foot: 1, side: 0.18, lean: 0.48, twist: -0.25, look: 0.2, nod: -0.35, legs: [-0.55, 0.25, -1.3, 1.95, 0.7, 0.25], arm: 'wide' },
        { u: 0.9, bank: 0, foot: 1, side: 0, lean: 0.28, twist: 0, look: 0, nod: -0.1, legs: 'wideR', arm: 'front' } ] },
      back: { keys: [   // a coiled slide, blade held out at whoever follows
        { u: 0.16, pitch: -0.06, foot: 1, lean: 0.4, nod: -0.25, legs: 'sit', arm: 'across' },
        { u: 0.48, pitch: -0.08, foot: 1, lean: 0.6, nod: -0.45, twist: 0.35, legs: [-1.0, 0.4, -0.35, 1.9, 0.3], arm: 'wide' },
        { u: 0.88, foot: 1, lean: 0.4, nod: -0.3, twist: 0.1, legs: 'sit', arm: 'claw' } ] },
    },
  },

  /* FORM VII VAAPAD (Mace Windu): not one movement he doesn't need, and that one all at once */
  vaapad: {
    // THE SPIRE: one knee, then straight as a spear with the blade over his head, twice round like a drill
    double: { keys: [
      { u: 0.13, lean: 0.12, twist: 0.35, legs: 'kneeR', arm: 'mace' },
      { u: 0.3, spin: -0.1, lift: 0.34, lean: -0.08, twist: 0.1, nod: -0.15, legs: 'line', arm: 'spike2' },
      { u: 0.5, spin: -1, lift: 0.5, lean: -0.06, legs: 'cross', arm: 'spike2' },
      { u: 0.7, spin: -1.9, lift: 0.34, legs: 'line', arm: 'spike2' },
      { u: 0.8, spin: -2, lean: 0.1, nod: 0.05, legs: [-1.0, 1.2, 0.1, 0.4, 0.08], arm: 'high' },
      { u: 0.93, lean: 0.24, legs: 'reach', arm: 'chop' } ] },
    dash: {
      fwd: { keys: [   // one stride, knee first, and the foot comes down like a door
        { u: 0.13, pitch: 0.18, foot: 0.8, twist: 0.3, legs: [0.55, 0.15, -1.1, 1.5, 0.05], arm: 'mace' },
        { u: 0.42, pitch: 0.26, lift: 0.2, foot: 0, lean: -0.05, twist: 0.35, legs: [0.65, 0.4, -1.65, 1.5, 0.05], arm: 'mace' },
        { u: 0.68, pitch: 0.12, lift: 0, foot: 1, lean: 0.22, twist: -0.2, legs: 'plantR', arm: 'chop' },
        { u: 0.9, twist: 0, foot: 1, legs: 'stepR', arm: 'mace' } ] },
      side: { keys: [   // the head goes first, the feet cross under it, and the blade is already on the other side
        { u: 0.14, bank: 0.36, foot: 1, side: 0.16, lean: 0.1, legs: [-0.35, 0.5, -0.7, 1.0, 0.35, 0.1], arm: 'maceL' },
        { u: 0.42, bank: 0.3, lift: 0.08, foot: 0, side: 0.1, legs: [-0.55, 0.6, 0.2, 0.3, -0.22, 0.3], arm: 'maceL' },
        { u: 0.7, bank: -0.12, lift: 0, foot: 1, side: -0.1, lean: 0.16, legs: 'wideR', arm: 'mace' },
        { u: 0.92, foot: 1, legs: [-0.35, 0.6, -0.35, 0.65, 0.16], arm: 'mace' } ] },
      back: { keys: [   // straight back, and a turn of the wrist to say he meant to
        { u: 0.14, pitch: -0.05, foot: 1, lean: 0.08, legs: 'coil', arm: 'mace' },
        { u: 0.42, pitch: -0.14, lift: 0.08, foot: 0.3, wheel: -0.5, legs: [-0.7, 0.2, 0.3, 0.6, 0.06], arm: 'shieldR' },
        { u: 0.7, pitch: -0.04, lift: 0, foot: 1, wheel: -1, legs: 'back', arm: 'shieldR' },
        { u: 0.92, wheel: -1, foot: 1, legs: 'step', arm: 'mace' } ] },
    },
    roll: {
      fwd: { keys: [   // THE WEAVE: down under the blow and up on the other side of it
        { u: 0.16, pitch: 0.12, foot: 1, lean: 0.3, side: -0.2, legs: [-1.0, 1.4, 0.2, 0.6, 0.1], arm: 'mace' },
        { u: 0.42, pitch: 0.14, foot: 1, lean: 0.75, side: 0.05, twist: 0.35, nod: -0.5, legs: [-1.6, 1.95, -0.05, 1.45, 0.16], arm: 'drag' },
        { u: 0.7, pitch: 0.1, foot: 1, lean: 0.25, side: 0.2, twist: -0.1, nod: -0.1, legs: 'plantR', arm: 'high' },
        { u: 0.92, foot: 1, side: 0, nod: 0, legs: 'stepR', arm: 'mace' } ] },
      side: { keys: [   // the blow let by a hand's breadth off, the blade never leaving the upright
        { u: 0.18, bank: 0.12, foot: 1, lean: 0.14, twist: -0.2, legs: [-0.35, 0.45, -0.7, 1.0, 0.34, 0.1], arm: 'mace' },
        { u: 0.48, bank: -0.12, foot: 1, side: 0.2, lean: 0.12, twist: 0.4, look: -0.3, legs: 'wideR', arm: 'mace' },
        { u: 0.9, bank: 0, foot: 1, side: 0, twist: 0.05, look: 0, legs: [-0.35, 0.6, -0.35, 0.65, 0.16], arm: 'mace' } ] },
      back: { keys: [
        { u: 0.18, pitch: -0.08, foot: 1, lean: 0.12, legs: 'back', arm: 'mace' },
        { u: 0.5, pitch: -0.1, foot: 1, twist: 0.4, look: -0.35, legs: [-0.95, 0.3, 0.15, 1.15, 0.1], arm: 'loadedM' },
        { u: 0.74, pitch: 0.02, foot: 1, twist: -0.15, look: 0.1, lean: 0.16, legs: [-0.95, 0.75, 0.3, 0.8, 0.1], arm: 'chop' },
        { u: 0.92, foot: 1, legs: 'step', arm: 'mace' } ] },
    },
  },

  /* FORM V SHIEN (Ahsoka, Starkiller): the reverse grip, low to the ground and always turning */
  shien: {
    // THE BARREL ROLL: laid flat along his flight and rolled over twice, the blade held along the arm
    double: { keys: [
      { u: 0.11, pitch: 0.3, lean: 0.2, twist: 0.4, legs: 'coil', arm: 'low' },
      { u: 0.29, pitch: 1.2, spin: -0.12, lift: 0.34, lean: -0.15, nod: -0.3, legs: [0.15, 0.3, 0.35, 0.6, 0.05], arm: 'wide' },
      { u: 0.5, pitch: 1.3, spin: -1.05, lift: 0.44, lean: -0.12, nod: -0.3, legs: 'cross', arm: 'tuck' },
      { u: 0.7, pitch: 0.95, spin: -1.92, lift: 0.3, lean: 0.1, nod: -0.2, legs: [-1.0, 1.3, -0.4, 1.0, 0.12], arm: 'wide' },
      { u: 0.8, spin: -2 },
      { u: 0.87, pitch: 0.15, lean: 0.24, nod: 0, legs: [-1.1, 1.2, -0.3, 0.9, 0.16], arm: 'hand' } ] },
    dash: {
      fwd: { keys: [   // THE DRILL: in low, and over once along the way
        { u: 0.12, pitch: 0.45, spin: 0.02, foot: 0.8, lean: 0.25, twist: 0.4, legs: [-1.0, 1.4, 0.5, 0.15, 0.08], arm: 'low' },
        { u: 0.36, pitch: 1.05, spin: -0.3, lift: 0.14, foot: 0, lean: 0, nod: -0.35, legs: [0.2, 0.4, 0.5, 0.7, 0.06], arm: 'tuck' },
        { u: 0.6, pitch: 0.9, spin: -0.86, lift: 0.14, nod: -0.35, legs: [-0.8, 1.2, 0.35, 0.6, 0.1], arm: 'tuck' },
        { u: 0.78, pitch: 0.4, spin: -1, lift: 0, foot: 1, lean: 0.2, nod: -0.2, legs: 'plant', arm: 'wide' },
        { u: 0.93, foot: 1, legs: 'step', arm: 'low' } ] },
      side: { keys: [   // right down on one heel and round, the other leg skimming the floor
        { u: 0.14, bank: 0.15, spin: 0.03, foot: 1, lean: 0.4, twist: -0.4, legs: 'sit', arm: 'across' },
        { u: 0.4, bank: -0.1, spin: 0.42, foot: 1, lean: 0.42, side: 0.1, nod: -0.2, legs: 'sweepR', arm: 'wide' },
        { u: 0.66, bank: 0, spin: 0.9, foot: 1, lean: 0.4, nod: -0.25, legs: 'sweepR', arm: 'wide' },
        { u: 0.84, spin: 1, foot: 1, lean: 0.24, legs: 'wideR', arm: 'low' } ] },
      back: { keys: [   // THREE POINTS: skidding back on his toes and one hand, the blade up behind him
        { u: 0.14, pitch: 0, foot: 1, lean: 0.4, legs: 'sit', arm: 'tuck' },
        { u: 0.38, pitch: 0.12, foot: 1, lean: 0.8, nod: -0.7, twist: 0.36, legs: [-1.0, 1.75, -1.15, 0.5, 0.15, 0.6], arm: 'hand' },
        { u: 0.6, pitch: 0.16, foot: 1, lean: 0.9, nod: -0.8, twist: 0.26, legs: [-1.05, 2.05, -1.3, 0.85, 0.16, 0.6], arm: 'hand' },
        { u: 0.78, pitch: 0.08, foot: 1, lean: 0.6, nod: -0.5, twist: 0.12, legs: [-1.1, 1.8, -1.05, 1.1, 0.18, 0.42], arm: 'hand' },
        { u: 0.94, pitch: 0, foot: 1, lean: 0.3, nod: -0.2, legs: 'sit', arm: 'low' } ] },
    },
    roll: {
      fwd: { hips: 0.82, keys: [   // THE SPIN ADVANCE: right round on the ball of one foot, a wheel no bolt gets through
        { u: 0.12, spin: -0.04, foot: 1, lean: 0.24, twist: 0.45, legs: 'step', arm: 'wide' },
        { u: 0.38, spin: -0.42, pitch: 0.12, foot: 1, lean: 0.14, twist: 0.1, legs: 'pivot', arm: 'wide' },
        { u: 0.64, spin: -0.88, pitch: 0.08, foot: 1, lean: 0.2, twist: -0.35, legs: [-0.6, 1.0, -0.35, 1.1, 0.1], arm: 'wide' },
        { u: 0.82, spin: -1, pitch: 0, foot: 1, lean: 0.18, twist: -0.1, legs: 'plant', arm: 'wide' },
        { u: 0.94, foot: 1, legs: 'step', arm: 'low' } ] },
      side: { keys: [
        { u: 0.16, bank: 0.24, foot: 1, lean: 0.35, twist: 0.35, legs: [-0.4, 0.4, -1.0, 1.5, 0.5, 0.15], arm: 'across' },
        { u: 0.5, bank: -0.06, foot: 1, side: 0.2, lean: 0.55, nod: -0.45, twist: -0.4, look: 0.3, legs: [-0.55, 0.2, -1.4, 2.15, 0.75, 0.25], arm: 'wide' },
        { u: 0.9, bank: 0, foot: 1, lean: 0.2, legs: [-0.4, 0.7, -0.45, 0.9, 0.2], arm: 'low' } ] },
      back: { keys: [
        { u: 0.16, foot: 1, lean: 0.4, legs: 'sit', arm: 'tuck' },
        { u: 0.42, pitch: 0.1, foot: 1, lean: 0.72, nod: -0.6, twist: 0.36, legs: [-1.0, 1.7, -1.1, 0.6, 0.15, 0.55], arm: 'hand' },
        { u: 0.64, pitch: 0.12, foot: 1, lean: 0.8, nod: -0.7, twist: 0.22, legs: [-1.05, 1.95, -1.2, 0.95, 0.16, 0.5], arm: 'hand' },
        { u: 0.94, pitch: 0, foot: 1, lean: 0.25, nod: -0.1, legs: 'sit', arm: 'low' } ] },
    },
  },

  /* JAR'KAI (Ahsoka, Ventress): two blades, crossed or thrown open, never anything between */
  jarkai: {
    // THE WINGS: over in a ball behind crossed blades, and burst open at the top of it
    double: { keys: [
      { u: 0.11, somer: 0.03, lean: 0.35, legs: 'coil', arm: 'cross' },
      { u: 0.27, somer: 0.34, lift: 0.36, lean: 0.55, nod: 0.35, legs: 'tuck', arm: 'cross' },
      { u: 0.44, somer: 0.84, lift: 0.46, lean: 0.4, legs: 'tuck', arm: 'cross' },
      { u: 0.58, somer: 1, lift: 0.4, lean: -0.36, nod: -0.12, legs: [-0.5, 0.9, 0.55, 0.9, 0.22], arm: 'spread' },
      { u: 0.76, somer: 1, lift: 0.2, lean: -0.4, nod: 0, legs: [-0.7, 1.05, 0.6, 1.0, 0.2], arm: 'spread' },
      { u: 0.93, lean: 0.24, legs: 'reach', arm: 'fold' } ] },
    dash: {
      fwd: { keys: [   // THE DART: nose down, arms folded back, two quick strides that hardly touch
        { u: 0.12, pitch: 0.4, foot: 0.8, lean: 0.24, legs: [-1.2, 1.5, 0.6, 0.15, 0.04], arm: 'fold' },
        { u: 0.34, pitch: 0.78, lift: 0.06, foot: 0, lean: 0.08, nod: -0.6, legs: [-1.7, 1.0, 0.5, 0.5, 0.04], arm: 'fold' },
        { u: 0.6, pitch: 0.7, lift: 0.06, lean: 0.08, nod: -0.55, legs: [0.4, 0.6, -1.65, 1.0, 0.04], arm: 'fold' },
        { u: 0.82, pitch: 0.24, lift: 0, foot: 1, lean: 0.12, nod: -0.1, legs: 'plantR', arm: 'spread' },
        { u: 0.94, foot: 1, legs: 'stepR', arm: 'fold' } ] },
      side: { keys: [   // a flat whirl with a blade at either end of it
        { u: 0.12, bank: 0.3, spin: 0.03, foot: 0.8, lean: 0.35, twist: -0.4, legs: [-0.5, 0.8, -0.8, 1.2, 0.3, 0.1], arm: 'cross' },
        { u: 0.36, bank: 0.62, spin: 0.35, lift: 0.26, foot: 0, lean: 0.02, legs: [-0.9, 1.5, 0.35, 0.3, 0.12], arm: 'spread' },
        { u: 0.6, bank: 0.42, spin: 0.82, lift: 0.22, lean: 0.05, legs: [0.3, 0.4, -0.9, 1.4, 0.14], arm: 'spread' },
        { u: 0.82, bank: 0, spin: 1, lift: 0, foot: 1, lean: 0.25, legs: 'wideR', arm: 'spread' },
        { u: 0.94, foot: 1, legs: 'stepR', arm: 'fold' } ] },
      back: { keys: [   // a back flip with the blades spread
        { u: 0.12, somer: -0.04, foot: 0.7, lean: 0.1, nod: -0.3, legs: 'sit', arm: 'cross' },
        { u: 0.36, somer: -0.34, lift: 0.52, foot: 0, lean: -0.3, nod: -0.3, legs: [-0.9, 1.4, 0.3, 0.9, 0.08], arm: 'spread' },
        { u: 0.58, somer: -0.74, lift: 0.48, lean: 0.1, nod: 0, legs: [-1.5, 1.9, -0.8, 1.5, 0.1], arm: 'spread' },
        { u: 0.8, somer: -1, lift: 0.05, foot: 0.6, lean: 0.38, legs: 'sit', arm: 'fold' },
        { u: 0.94, foot: 1, legs: 'sit', arm: 'fold' } ] },
    },
    roll: {
      fwd: { keys: [   // in behind an X, and it opens as he plants
        { u: 0.18, pitch: 0.14, foot: 1, lean: 0.25, legs: [-0.9, 1.15, 0.4, 0.3, 0.1], arm: 'cross' },
        { u: 0.5, pitch: 0.18, foot: 1, lean: 0.28, nod: -0.15, legs: 'plant', arm: 'cross' },
        { u: 0.9, pitch: 0, foot: 1, lean: 0.14, nod: 0, legs: 'step', arm: 'spread' } ] },
      side: { keys: [   // ducked under it with both blades swept over his back
        { u: 0.16, bank: 0.2, foot: 1, lean: 0.4, legs: [-0.45, 0.5, -1.0, 1.4, 0.45, 0.12], arm: 'fold' },
        { u: 0.46, bank: 0, foot: 1, side: 0.12, lean: 0.72, nod: -0.6, legs: [-0.55, 0.25, -1.35, 2.05, 0.7, 0.25], arm: 'fold' },
        { u: 0.76, foot: 1, lean: 0.2, side: 0, nod: -0.1, legs: 'wideR', arm: 'spread' },
        { u: 0.94, foot: 1, legs: 'stepR', arm: 'fold' } ] },
      back: { keys: [   // back behind an X
        { u: 0.16, foot: 1, lean: 0.25, legs: 'sit', arm: 'spread' },
        { u: 0.46, pitch: -0.1, lift: 0.12, foot: 0, lean: 0.25, legs: 'trail', arm: 'cross' },
        { u: 0.76, pitch: 0, lift: 0, foot: 1, lean: 0.26, legs: 'back', arm: 'cross' },
        { u: 0.94, foot: 1, legs: 'back', arm: 'cross' } ] },
    },
  },
};

/* JUYO'S PASSING STEP (jedi/form-dodge.js): round the foe on the ball of his foot, shoulder to shoulder */
export const PASS_STEP = whirl(1, 'low', { from: 'claw', to: 'front', pitch: 0.16, lean: 0.35, out: 'plant' });
