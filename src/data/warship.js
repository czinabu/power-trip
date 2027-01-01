// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARSHIP, as a chapter of Act IV (data/campaign-gate.js `gate-warship`; the mission: data/missions-boarding.js; played by
// game/warship.js). Three pieces of it, words and lenses. Edit freely.
//
//   OPENING   the ship over Jedha, and you on the way up to it (game/film-warship.js)
//   GUNS      while you cut the couplings it fires on the temple, and Kast is under it. One coupling less, one gun less
//   CRADLE    the hold is empty. What the clans' beskar was cast in stands open at the end of the reactor deck, in the shape of a
//             very tall man, and you put your hand where its hand was. That is how DARTH KHAREL first speaks to you
//
// THE IDEA. Until here he is a name on a contract. The last chapter is a fight with him, so this one is where you meet, and
// what he says is what he would say to you: a scene for each hero. What he tells you at the end (somebody near you hums his
// tune) is answered in the same chapter's close: data/quiet.js `gate`, where it is Kast, and she hands you her lightsaber.
// That comes back at the last choice and in the ending (data/campaign-gate.js, `by: 'kast'`).

import { GUARD } from './after-kast.js';
import { storyWords } from '../game/choices.js';
import { DESTROYER_SPOTS } from '../world/arenas/destroyer.js';

const KHAREL = 'DARTH KHAREL';
const you = (say, o) => ({ who: 'YOU', say, ...o }), kast = (say, o) => ({ who: storyWords(GUARD), say, ...o }), him = (say, o) => ({ who: KHAREL, say, rival: true, ...o });

export const GUNS = {
  first: 7, every: [15, 21, 30],       // s before the first, and between two of them with 0, 1 and 2 couplings cut
  charge: 1.5,                          // s of the reactor drawing breath before it
  shots: [3, 2, 1],                     // how many go off together, by couplings cut
  lines: [                              // said after the first shot with that many cut, once each
    'That was the east wall. Everybody is out of it. Keep going.',
    'Two of them that time. You are doing it.',
    'One gun left, and it has found the steps.',
  ],
};

export const CRADLE = {
  at: { x: DESTROYER_SPOTS.cradle[0], z: DESTROYER_SPOTS.cradle[1], yaw: Math.PI },   // +z out of it, down the deck
  near: 3.2, mark: 3.0,                 // m: close enough to begin · how far out in front of it the beacon stands
  hand: [1.1, 1.86, -0.12],              // the hollow of its hand, in the frame
  hud: { title: 'SEARCH THE HOLD', status: 'WHAT DID IT CARRY?' },
  tune: [[0, 146.8], [0.62, 174.6], [1.24, 138.6]],   // three notes: [s, Hz]. The ones she hums
  you: [0.66, null, 0.6, Math.PI], party: [[-1.7, null, 2.2], [2.3, null, 2.1], [-0.6, null, 3.2]], out: [0.3, 2.2, 0],
  gap: 0.35,
  shots: {
    wide: { from: [-1.9, 1.7, 5.6], to: [0.15, 2.3, 0], fov: 48, push: 0.08 },
    hand: { from: [1.95, 2.2, 1.25], to: [1.0, 1.84, 0], fov: 38, push: 0.06 },
    face: { from: [0.02, 2.95, 0.02], to: [0.68, 2.12, 0.72], fov: 54, push: 0.03 },
    him: { from: [-0.95, 1.5, 2.5], to: [0.02, 3.2, 0], fov: 44, push: 0.07 },
    dark: { from: [-2.6, 1.9, 4.6], to: [0.35, 2.0, 0.2], fov: 46, push: 0.06 },
  },
  // a different thing to say to each of them (it is the party's host he talks to)
  says: {
    jedi: [him('You shut your dark away behind a door. So did they, with me. Doors get tired.'), you('Not this one.')],
    mando: [him('They melted your dead to make my hands. Come down and take them back.'), you('I will.')],
    trooper: [him('You were built to hear a voice in the dark, and do as it said.'), you('I stopped listening.')],
  },
};
export const cradleBeats = (hero) => { const [his, yours] = CRADLE.says[hero] || CRADLE.says.jedi; return [
  { shot: 'wide', for: 1.6 },
  { ...you('It is empty.') },
  { shot: 'hand', ask: 'hollow', hold: true, time: 1.1 },
  { act: 'wake', for: 2.5 },
  { shot: 'face', for: 0.9 },
  { shot: 'him', ...him('There you are.', { gap: 0.7 }) },
  { shot: 'him', ...his },
  { shot: 'face', ...yours },
  { shot: 'him', ...him('One of yours is humming already.', { gap: 0.5 }) },
  { shot: 'dark', act: 'out', for: 1.7 },
  { ...kast('The guns have stopped. What is in the hold?') },
  { shot: 'face', ...you('Nothing. It is already down there with you.') },
  { shot: 'dark', ...kast('Then get off that ship.') },
]; };
