// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY HOME, AS DATA: how the Mandalorian's story ends, after the last fight (data/campaign-mando.js `exegol`). None of it
// is told over a picture: you walk to the boy yourself, and the two things that matter are done with your own hands, by
// holding F. game/homecoming.js runs it. Edit the words and the numbers freely. Metres and seconds.
//
// THE IDEA. The Magistrate never looked at who was inside. So this is about being seen. The loudest boy in the galaxy stands
// there and doesn't move until you have knelt down in front of him; you take off a helmet that isn't his, and a season later
// you put on one that is. Every line of it answers one from the day you found him and the day you lost him
// (data/missions-finding.js, data/rook-taken.js, data/trail.js).
//
//   walk      from the last blow to him: `kneel` is where you go down · by: s it waits for you, and s in a party · knock: he
//             knocks on what he has on his head, s after it has begun and every so many s after that
//   throne    in front of him · forge: at the Armorer's anvil. Each has
//     beats   what happens, in order (game/beats.js): who says what, `shot` the lens, `act` something of the place's own
//             (game/homecoming-throne.js, game/homecoming-forge.js), `ask` your hand on F: a word of data/handwork.js
//             HAND_WORDS, and `hold` when it is held down
//     shots   { from, to, fov, push } in the place's own frame, [x, height, z]: +z out of it toward the lens, +x to its right
//   cut       from the one to the other: s from the last picture to the first, and when her hammer is heard in between
// The two pictures either side of the cut are the same picture: a helmet close to the lens, and the two of them behind it.

import { ROOK } from './rook.js';

const YOU = 'YOU', A = 'THE ARMORER';
const rook = (say, o) => ({ who: ROOK, say, ...o }), you = (say, o) => ({ who: YOU, say, ...o }), her = (say, o) => ({ who: A, say, ...o });

// a helmet standing on something, off to the left in the picture, and the lens in front of it, a little over it and looking up
// past it: `at` is the middle of the helmet
const SIDE = 0.53, OVER = 0.1, OFF = 1.6, UP = 0.12;   // m the lens is to the right of it · m over it · m in front of it · how steeply it looks up
const match = ([x, y, z], o) => ({ from: [x + SIDE, y + OVER, z + OFF], to: [x + SIDE, y + OVER + UP * 4, z + OFF - 4], fov: 50, push: 0, ...o });
export const REST = [-0.9, 0.162, 4.2], ANVIL_TOP = [-0.3, 1.432, -0.22];   // where the one rolls to a stop, and where the other stands on the anvil

export const HOME = {
  chapter: 'exegol', story: 'mando',
  color: 0xffc070,      // (the colour his knocks are drawn in: data/rook.js KNOCK)
  gap: 0.35,            // s between two lines
  hud: { title: 'BRING ROOK HOME', to: 'GO TO HIM' },
  walk: { kneel: [0, 1.2], reach: 2.4, by: [180, 45], knock: [12, 14], looks: 7.5 },
  ask: { hold: [60, 20], call: [60, 12], self: 1.4 },   // s it waits for your hand (alone, in a party), and then does it by itself in so many s
  lost: 15,             // s a co-op partner waits on a host who has gone quiet, before it goes on without him
  cut: { secs: 1.95, blows: [0.75, 1.5], frames: 5 },

  /* AT THE THRONE. Its frame: he is at the middle of it, against where the shield was, and its height is off the ground. He
     stands on the second step (0.8), you kneel on the lowest (0.4) */
  throne: {
    aside: [-6.5, 6.4],   // where a Magistrate who was let live kneels meanwhile: out of every picture, with his back to it
    rook: 0.8, you: [0, 0.4, 1.2], stand: { rook: [-0.45, 0.4, 0.88], you: [0.55, 0.4, 0.82] },
    party: [[2.7, 0.4, 1.9], [3.6, 0, 2.7], [-3.4, 0, 3.4]],
    beats: [
      { for: 1.5, shot: 'near', act: 'kneel' },
      rook('It doesn\'t come off. I tried.', { gap: 0.5 }),
      you('Hold still.', { act: 'hands' }),
      rook('I AM holding still.', { gap: 0.5 }),
      { shot: 'lift', ask: 'helmoff', hold: true },
      { for: 2.1, shot: 'face', act: 'off' },
      rook('You came and got me.', { gap: 0.6 }),
      you('You said to.', { shot: 'you', gap: 0.7 }),
      rook('You missed my finding day.', { shot: 'face' }),
      you('I saw your line.', { shot: 'you' }),
      rook('...You SAW it?', { shot: 'face', gap: 0.2 }),
      you('I saw all of them.', { shot: 'near', act: 'bucket', gap: 0.6 }),
      rook('You KEPT it!', { gap: 0.1 }),
      { for: 1.6, act: 'wear' },
      { for: 3.4, shot: 'hug', act: 'hug' },
      { for: 0.9, shot: 'low', act: 'stand' },
      rook('Can I fly the ship?', { gap: 0.2 }),
      you('No.', { gap: 0.6 }),
      rook('Can I sit in the front?', { gap: 0.4 }),
      you('...Yes.', { gap: 0.3 }),
      { for: 0.9 },
    ],
    shots: {
      near: { from: [-3.1, 2.05, 0.95], to: [0, 1.92, 0.68], fov: 37 },
      lift: { from: [-2.25, 2.3, 1.0], to: [0, 2.22, 0.55], fov: 37 },
      face: { from: [-0.75, 2.35, 1.9], to: [0, 2.2, 0.25], fov: 30 },
      you: { from: [-0.7, 2.5, -0.6], to: [0.05, 2.0, 1.2], fov: 32 },
      hug: { from: [-2.55, 2.2, 1.25], to: [0, 2.05, 0.85], fov: 34 },
      low: match(REST),
    },
    /* the way the helmet goes once it is off him: out in the right hand, let go of, and down the steps. t: s to get there · h: m
       it hops on the way · k: how loud it lands (none: it rolls) */
    fall: [
      { t: 0.36, to: [0.78, 1.7, 1.3], h: 0 },
      { t: 0.44, to: [0.74, 0.58, 1.5], h: 0.1, k: 1 },
      { t: 0.36, to: [0.5, 0.18, 2.2], h: 0.24, k: 0.75 },
      { t: 0.3, to: [0.12, 0.18, 2.9], h: 0.13, k: 0.45 },
      { t: 0.24, to: [-0.24, 0.17, 3.42], h: 0.05, k: 0.25 },
      { t: 0.8, to: REST, h: 0, k: 0.12 },
    ],
  },

  /* AT THE ANVIL, ONE SEASON LATER (the covert's Great Forge: world/arenas/covert-hub.js). Its frame: the anvil is at the
     middle of it with the furnace behind, and its height is off the step the anvil stands on */
  forge: {
    at: [-8, 20], y: 0.35, yaw: -0.519,
    where: ['THE NEW COVERT, ORVANE', 'ONE SEASON LATER'],
    /* where the two of them are. Rook: `gaze` with both hands on the edge of the anvil, looking at it · `rook` behind it, to pick
       it up · `face` turned to you with it. You: `you` (and which way, `turn`). stand: both of them at the end of it, side by
       side with their backs to the anvil, and the clan in front of them */
    gaze: [-0.92, -0.54], rook: [-0.42, -0.72], face: [-0.52, -1.3], you: [0.6, 0, -1.35], turn: -0.5,
    stand: { rook: [-0.34, -1.45], you: [0.4, 0, -1.5] },
    party: [[1.75, 0, -1.4], [-1.95, 0, -1.45], [2.45, 0, -1.0]],
    /* who is there. look: one of data/temple-folk.js FOLK_LOOKS · seed: which of them · wears: his bucket, now somebody else's ·
       more: left out on the low graphics tier. They stand round the two of them, with a way left open to the fire */
    folk: [
      { who: A, at: [-1.95, -0.5], hammer: true },
      { who: 'SKYE', at: [-2.8, -3.2] },
      { who: 'BRAKKA', at: [2.75, -3.3] },
      { who: 'KAEL VARR', at: [3.3, -2.0] },
      { look: 'foundling', seed: 0, at: [-1.6, -3.25], wears: true },
      { look: 'foundling', seed: 1, at: [1.55, -3.3] },
      { look: 'foundling', seed: 2, at: [2.2, -2.4], more: true },
      { look: 'foundling', seed: 3, at: [-2.25, -2.3], more: true },
      { look: 'clan', seed: 0, at: [-3.3, -2.0] },
      { look: 'clan', seed: 2, at: [-1.15, -4.55] },
      { look: 'clan', seed: 3, at: [1.2, -4.5], more: true },
      { look: 'clan', seed: 1, at: [3.3, -0.6], more: true },
    ],
    beats: [
      { for: 2.4, shot: 'match', act: 'spark' },
      her('That was his breastplate. It makes a better helmet.', { gap: 0.5 }),
      her('I told you both. When you can lift it.', { shot: 'smith', gap: 0.4 }),
      { for: 1.9, shot: 'boy', act: 'lift' },
      rook('I can lift it.', { gap: 0.5 }),
      you('I see that.', { shot: 'you', gap: 0.7 }),
      rook('...You do it.', { shot: 'two', act: 'give', gap: 0.7 }),
      { shot: 'eyes', act: 'eyes', ask: 'helmon', hold: true },
      { for: 0.9, act: 'on' },
      rook('It\'s heavy.', { gap: 0.6 }),
      you('It\'s supposed to be.', { gap: 0.9 }),
      { shot: 'two', act: 'out', ask: 'knock' },
      { for: 1.4, act: 'knock' },
      rook('Who is it?', { gap: 0.4 }),
      you('A Mandalorian.', { gap: 0.5 }),
      rook('Me too.', { shot: 'his', gap: 0.9 }),
      { for: 3.0, shot: 'clan', act: 'clan' },
      { for: 2.6, shot: 'whole', act: 'whole' },
    ],
    shots: {
      match: match(ANVIL_TOP, { push: 0.02 }),
      smith: { from: [0.5, 1.95, 1.9], to: [-1.15, 1.85, -0.35], fov: 42 },
      boy: { from: [-0.5, 1.62, 1.55], to: [-0.22, 1.82, -1], fov: 44 },
      you: { from: [-0.1, 1.55, 0.35], to: [0.6, 2.35, -1.35], fov: 40 },
      two: { from: [0.06, 1.75, 0.9], to: [0.06, 1.62, -1.3], fov: 40 },
      eyes: { from: [-0.5, 1.47, -1.3], to: [0.6, 1.8, -1.35], fov: 62, push: 0 },
      his: { from: [1.25, 1.98, -0.4], to: [-0.2, 1.54, -1.22], fov: 32 },
      clan: { from: [0.03, 2.25, 1.6], to: [0.03, 1.8, -2], fov: 44 },
      whole: { from: [0.1, 1.7, -5.9], to: [0.03, 1.62, -1.5], fov: 32 },
    },
  },
};
