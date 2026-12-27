// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NAMES COME BACK: two of the children you read about in the Ledger (data/pages.js), and what happens when somebody calls
// them by it (game/roll-call.js). The Jedi's story only: anybody else who plays these missions finds a child, not a name.
//
//   PELL   the pens on Tessaril, the last child out. She hums when she is frightened, so you hear her before you see her, and
//          she comes to nobody but the one who knows what she is called
//   JOSS   the Citadel, while the rest of them run for the gate. He was told he is a number, and he stays where a number is put
//
// Both turn up again a year later, in the class on the temple steps (data/dawn.js), which is why their looks are kept here.
// Edit freely.

const VAEL = 'MASTER VAEL', HERO = 'YOU', PELL_ = 'PELL', JOSS_ = 'JOSS';

// seed: which youngling she is among a mission's people (enemies/civilian.js CIV_LOOKS) · look: the same child on the heroes' body
// (player/model/appearance.js), a year older · size: against the others in the class
const clothes = { robe: 0x8c7656, tabard: 0xb39d78, tunic: 0xe6e2d8 };
export const CHILDREN = {
  pell: { who: PELL_, seed: 2, size: 0.92, look: { parts: { robe: 'none', hair: 'braid' }, palette: { skin: 0xe2bea0, hair: 0x7a3a1e, ...clothes }, build: { head: 1.12 } } },
  joss: { who: JOSS_, seed: 0, size: 1.04, look: { parts: { robe: 'none', hair: 'short' }, palette: { skin: 0xb88a6a, hair: 0x6a4a2c, ...clothes }, build: { head: 1.12 } } },
};

export const PELL = {
  prize: 'pell',      // (the mission's prize with this `name`: data/missions.js pens)
  /* her tune: notes (semitones above `f` Hz), how long each is (s), and the rest before it starts again. near: m you hear it from */
  hum: { f: 523, notes: [[0, 0.42], [3, 0.42], [5, 0.62], [3, 0.3], [0, 0.42], [-2, 0.42], [0, 0.95]], rest: 1.5, near: 30, g: 0.075 },
  heard: { r: 19, lines: [[HERO, 'Somebody is humming.']] },
  listen: 'FOLLOW THE HUMMING', call: 'CALL HER NAME', guards: 'CLEAR THE BLOCK',   // the objective's line, on the way to it
  r: 4.6, clear: 13,  // m: how near to call her from · no foe nearer to her than this first
  nag: 9,             // s of standing with her before the hero says it by himself
  // she stands at the middle of it, looking out along +z
  scene: {
    you: [0.1, null, 1.45, Math.PI], party: [[-1.9, null, 2.3], [2.1, null, 2.4], [0.9, null, 3.4]], out: [0.1, 1.45, 0], gap: 0.4,
    shots: {
      wide: { from: [2.9, 1.4, 2.0], to: [0.05, 1.12, 0.75], fov: 46, push: 0.08 },
      her: { from: [0.98, 1.3, 1.12], to: [-0.03, 1.13, 0], fov: 36, push: 0.1 },
      you: { from: [-0.55, 1.36, -0.5], to: [0.12, 1.62, 1.45], fov: 38, push: 0.05 },
    },
    beats: [
      { shot: 'wide', act: 'kneel', for: 1.4 },
      { shot: 'her', who: HERO, say: 'Pell? Pell Andry, from Garel?', act: 'up' },
      { shot: 'her', who: PELL_, say: '...How do you know my name?', gap: 0.5 },
      { shot: 'you', who: HERO, say: 'Somebody wrote it down.', gap: 0.6 },
      { shot: 'wide', act: 'come', for: 1.5 },
    ],
  },
};

export const JOSS = {
  on: ['chains', 'chains-alone'], i: 1,       // (which missions, and which of their objectives)
  at: [5.6, -15.2, -0.5],                     // where he sits: x, z, and which way he looks
  path: [[2.4, -9], [0.8, -1], [0, 8], [0, 15]], speed: 4.2,
  from: 0.1, last: 0.62,                      // how far through the hold Vael points him out, and when Vael does it for you
  r: 3.4, near: 7,                            // m: to call him from · to hear him from
  color: 0x8fd0ff,
  seen: [[VAEL, 'The boy by the stands will not move. I have called him twice.']],
  number: [[JOSS_, 'I am Fourteen. Fourteen stays where he is put.']],
  yours: [[HERO, 'You are Joss Tarrin, from Corvath. Run, Joss.']],
  his: [[VAEL, 'Joss Tarrin! I wrote that name down myself. Now run!']],
  runs: [[JOSS_, 'I was not scared!']],
};
