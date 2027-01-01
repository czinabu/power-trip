// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE RISE, the body of it (drawn by player/anim/rise.js; the scene: game/rise.js). One performance, keyed by hand, in the
   hero's own space: x to his right hand, y up from the snow, z the way he faces, in rig units (his hips stand at 1.225, a
   shoulder at 1.87, an arm is 0.695 long). Every channel is one smooth curve through its keys.

   t      where the key is on the performance's own clock: 0..FALL is the fall, FALL..FALL+1 is the getting up (it goes as far
          as F has been held), and after that it is seconds again
   hip    the middle of him   ·  hr, to, ch, he   the turn of his hips, waist, chest and head: [forward, round, over] (rad)
   fl fr  his ankles [x, y, z, toe] (toe: rad, + is up on the toes)
   hl hr  his wrists [x, y, z]  ·  pl pr  which way that elbow goes  ·  wl wr  the turn of that wrist (rad) */
export const FALL = 2.2, UP = FALL + 1;
const down = { x: 0.17, y: 0.15, z: -0.56 };
export const RISE_KEYS = [
  { t: 0,    hip: [0.03, 1.08, -0.06], hr: [0.08, 0.1, 0.04],  to: [0.2, 0.1, 0.06],  ch: [0.18, 0.1, 0],   he: [0.1, -0.1, 0.1],
    fl: [-0.16, 0.12, 0.26, 0], fr: [0.18, 0.13, -0.26, 0.35], hl: [-0.34, 1.12, 0.42], ha: [0.5, 0.92, 0.12], wl: [0, 0, 0], wr: [0.2, 0, 0] },
  { t: 0.4,  hip: [0, 0.66, -0.1],     hr: [0.02, 0.05, 0],    to: [0.12, 0.05, 0.04], ch: [0.05, 0.05, 0],  he: [-0.18, -0.05, 0.06],
    fl: [-0.18, down.y, down.z, 1.15], fr: [down.x, down.y, down.z, 1.15], hl: [-0.5, 1.0, 0.3], ha: [0.58, 0.82, 0.16], wl: [-0.3, 0, 0], wr: [0.1, 0, 0] },
  { t: 0.78, hip: [0, 0.52, -0.24],    hr: [0.42, 0, 0],       to: [0.6, 0, -0.03],   ch: [0.42, 0, 0],     he: [0.6, 0, 0],
    fl: [-0.19, down.y, down.z - 0.06, 1.1], fr: [0.18, down.y, down.z - 0.06, 1.1], hl: [-0.27, 0.07, 0.5], ha: [0.38, 0.1, 0.44], wl: [-1.35, 0, 0], wr: [-0.4, 0, 0] },
  { t: 1.1,  hip: [0, 0.545, -0.23],     hr: [0.42, 0, 0],       to: [0.6, 0, 0],      ch: [0.42, 0, 0],     he: [0.7, 0, 0.03],
    fl: [-0.19, down.y, down.z - 0.04, 1.1], fr: [0.18, down.y, down.z - 0.04, 1.1], hl: [-0.27, 0.07, 0.5], ha: [0.38, 0.1, 0.44], wl: [-1.35, 0, 0], wr: [-0.4, 0, 0] },
  { t: FALL, hip: [0, 0.53, -0.23],     hr: [0.43, 0, 0],       to: [0.62, 0, 0],      ch: [0.42, 0, 0],     he: [0.62, 0, 0.02],
    fl: [-0.19, down.y, down.z - 0.04, 1.1], fr: [0.18, down.y, down.z - 0.04, 1.1], hl: [-0.27, 0.07, 0.5], ha: [0.38, 0.1, 0.44], wl: [-1.35, 0, 0], wr: [-0.4, 0, 0] },
  // his head comes up first
  { t: FALL + 0.22, hip: [0, 0.54, -0.22], hr: [0.42, 0, 0],    to: [0.6, 0, 0],      ch: [0.36, 0, 0],     he: [-0.42, 0.04, 0],
    fl: [-0.19, down.y, down.z - 0.04, 1.1], fr: [0.18, down.y, down.z - 0.04, 1.1], hl: [-0.27, 0.07, 0.5], ha: [0.38, 0.1, 0.44], wl: [-1.35, 0, 0], wr: [-0.4, 0, 0] },
  // the left foot comes through under him, the weight over the other hand
  { t: FALL + 0.38, hip: [0.05, 0.6, -0.17], hr: [0.38, 0.12, 0.06], to: [0.56, 0, 0.05], ch: [0.34, 0, 0], he: [-0.36, 0, 0],
    fl: [-0.22, 0.24, -0.08, 0.5], fr: [0.18, down.y, down.z, 1.1], hl: [-0.36, 0.38, 0.5], ha: [0.38, 0.1, 0.44], wl: [-0.7, 0, 0], wr: [-0.4, 0, 0] },
  { t: FALL + 0.52, hip: [0.02, 0.62, -0.12], hr: [0.3, 0.1, 0], to: [0.54, 0.06, 0],     ch: [0.32, 0.1, 0],      he: [-0.22, 0, 0],
    fl: [-0.21, 0.115, 0.4, 0], fr: [0.17, down.y, down.z + 0.02, 1.1], hl: [-0.24, 0.72, 0.42], ha: [0.38, 0.12, 0.44], wl: [0.35, 0, 0], wr: [-0.4, 0, 0] },
  // and he pushes
  { t: FALL + 0.78, hip: [0, 0.76, -0.02], hr: [0.16, 0, 0],   to: [0.4, 0, 0],       ch: [0.22, 0, 0],     he: [-0.1, 0, 0],
    fl: [-0.21, 0.115, 0.36, 0], fr: [0.18, 0.16, -0.46, 0.85], hl: [-0.25, 0.84, 0.44], ha: [0.42, 0.7, 0.34], wl: [0.3, 0, 0], wr: [0, 0, 0] },
  { t: UP,   hip: [0, 0.86, 0.02],     hr: [0.12, 0, 0],       to: [0.42, 0, 0],      ch: [0.34, 0, 0],     he: [0.22, 0, 0],
    fl: [-0.23, 0.115, 0.32, 0], fr: [0.2, 0.15, -0.4, 0.6], hl: [-0.24, 0.98, 0.46], ha: [0.3, 0.98, 0.44], wl: [0.2, 0, 0], wr: [0, 0, 0] },
  // it all comes out of him at once
  { t: UP + 0.12, hip: [0, 1.12, 0.05], hr: [-0.06, 0, 0],     to: [-0.06, 0, 0],     ch: [-0.2, 0, 0],     he: [-0.02, 0, 0],
    fl: [-0.3, 0.12, 0.3, 0], fr: [0.31, 0.15, -0.32, 0.45], hl: [-0.74, 1.42, 0.14], ha: [0.76, 1.38, 0.12], wl: [-0.5, 0, 0], wr: [0, 0, 0] },
  { t: UP + 0.3, hip: [0, 1.15, 0.04], hr: [-0.08, 0, 0],      to: [-0.1, 0, 0],      ch: [-0.28, 0, 0],    he: [-0.2, 0, 0],
    fl: [-0.31, 0.12, 0.29, 0], fr: [0.32, 0.14, -0.32, 0.35], hl: [-0.88, 1.4, -0.1], ha: [0.9, 1.34, -0.08], wl: [-0.6, 0, 0], wr: [0.1, 0, 0] },
  { t: UP + 0.75, hip: [0, 1.12, 0.02], hr: [-0.05, 0, 0],     to: [-0.08, 0, 0],     ch: [-0.2, 0, 0],     he: [-0.12, 0, 0],
    fl: [-0.31, 0.115, 0.28, 0], fr: [0.31, 0.12, -0.3, 0.15], hl: [-0.84, 1.28, -0.1], ha: [0.86, 1.22, -0.06], wl: [-0.4, 0, 0], wr: [0.1, 0, 0] },
  // chin down, eyes on them
  { t: UP + 1.5, hip: [0, 1.13, 0],    hr: [0, -0.06, 0],      to: [0.05, 0, 0],      ch: [-0.02, 0, 0],    he: [0.14, 0.06, 0],
    fl: [-0.29, 0.115, 0.2, 0], fr: [0.29, 0.115, -0.2, 0], hl: [-0.5, 1.08, 0.06], ha: [0.56, 1.04, 0.12], wl: [0, 0, 0], wr: [0.1, 0, 0] },
  { t: UP + 2.6, hip: [0, 1.15, 0],    hr: [0, -0.06, 0],      to: [0.04, 0, 0],      ch: [0, 0, 0],        he: [0.1, 0.06, 0],
    fl: [-0.27, 0.115, 0.17, 0], fr: [0.27, 0.115, -0.17, 0], hl: [-0.47, 1.05, 0.08], ha: [0.54, 1.02, 0.14], wl: [0, 0, 0], wr: [0.1, 0, 0] },
];

/* the lens, in the scene's own frame (+z the way he faces, at them; +x to his left on the picture's right): each leg is one move, never
   still: [when, from, to, fov]. `fall` and `ring` run on seconds since their cut, `up` on how far F has been held, `go` on seconds
   since it all came out of him: one move with no cut in it, back with the blast, round him, and down onto your own shoulder */
export const RISE_LENS = {
  fall: [[0, [2.5, 0.7, 3.1], [0, 1.6, 0], 42], [0.5, [2.2, 0.46, 2.9], [0, 1.1, 0.2], 40], [0.9, [2.05, 0.36, 2.75], [0, 0.72, 0.3], 38], [2.6, [1.75, 0.42, 2.5], [0, 0.78, 0.3], 34]],
  ring: [[0, [-2.6, 5.4, -6.4], [0, 0.6, 1.2], 42], [2.2, [-1.7, 3.6, -4.9], [0.1, 0.8, 1.9], 42]],
  up:   [[0, [1.95, 0.44, 2.35], [0.02, 0.84, 0.3], 34], [0.35, [1.6, 0.52, 2.85], [0, 1.06, 0.25], 34], [0.7, [1.05, 0.62, 3.3], [0, 1.28, 0.1], 33], [1, [0.55, 0.72, 3.5], [0, 1.42, 0], 32]],
  go:   [[0, [0.55, 0.72, 3.5], [0, 1.42, 0], 32], [0.16, [0.6, 0.66, 4.7], [0, 1.7, 0], 35], [0.6, [1.3, 0.6, 6.4], [0, 1.95, 0], 37], [1.3, [3.6, 0.8, 5.7], [0, 1.9, 0], 38], [2.1, [5.6, 1.5, 1.2], [0, 1.9, 0.4], 42],
         [2.8, [3.9, 2.2, -3.2], [0, 1.9, 1.6], 47], [3.5, null, null, null]],
};
const CLONE = { by: 'sexton', lost: 'HINGE', else: 'COMMANDER SEXTON' };   // (who speaks for the Jedi's army with General Kast dead)
export const RISE = {
  kneel: 2.6, ring: 2.2, hold: 3.2, go: 3.5,     // s of each part of it (hold: with F down all the way)
  slow: 0.22, slowFor: 1.25,                     // the world as it comes out of him, and s of that
  foes: 15, near: 3.6, far: 8.4, walk: 0.62,     // how many stand round him, how close they come, where they start, and how fast (m/s)
  bolts: 14, stop: [1.1, 1.95],                   // shots that never reach him, and m from him they hang at
  color: { jedi: 0x7fc4ff, mando: 0xffa050, trooper: 0xff7a3a },
  lamp: { jedi: 0xcfe8ff, mando: 0xffd9b0, trooper: 0xffd2bc },   // what falls on his face as it gathers
  at: [15, -36],                                 // where on the White Field, facing their last line
  men: [[-3.4, -8], [3.1, -8.6], [-6.2, -9.5], [5.6, -10.4], [1.9, -11.6], [-2.2, -12], [8.4, -9.2], [-9, -11], [4.4, -13.6], [-5, -14], [11, -12], [-12, -13]],   // where your own line has got to behind him, in the powder: they run on past him
  power: 14,                                     // s he is more than he was, after
  words: {
    fall: { who: 'GENERAL KAST', say: 'The line is gone. Fall back!' },
    up: { who: 'CORPORAL DUNN', say: 'They\'re up! On your feet! GO!' },
  },
  // the same scene somewhere else, in its own words
  said: {
    citadel: {
      fall: { by: 'general', struck: { who: CLONE, say: 'They have the General! Somebody get to that hill!' }, else: { who: 'GENERAL KAST', say: 'They have the Knight! Somebody get to that hill!' } },
      up: { by: 'tarn', struck: { by: 'sera', struck: { who: { by: 'general', struck: CLONE, else: 'GENERAL KAST' }, say: 'There. That is what Vexis is afraid of.' }, else: { who: 'SERA QUILL', say: 'There. That is what Vexis is afraid of.' } }, else: { who: 'TARN ODO', say: 'There. That is what Vexis is afraid of.' } },   // (by whether he is alive: game/choices.js)
    },
    crossed: {   // (somebody who walked away from him: data/spearhead-six.js)
      fall: { who: 'GENERAL KAST', say: 'They\'ve got Six! Somebody get to that hill!' },
      up: { who: 'THE KNIGHT', say: 'Harl will have seen that.' },
    },
  },
};
