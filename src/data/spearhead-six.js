// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SPEARHEAD, FOR SOMEBODY WHO WALKED AWAY: chapter 14 of CROSSED OUT for a Six who left Vexis (data/campaign-six.js). The Jedi's own battle on
// the road to the Citadel (data/missions.js strike-exegol) with two parts of its own round it (game/crossed.js):
//
//   THE LIST       the hour before. Six has only ever been on lists that people were crossed out of
//   ...            the line, the gate and the rise, as they are
//   THE RED BLADE  the gate is theirs, and Six is asked about the only thing they brought with them (`blade`)
//
// Must stay true: the Jedi crossed Six out once, and Commander Sexton puts everybody on his list so that he can count them back; the nine
// followed that blade through the ash (chapter 3), so there is a good reason to leave it red; neither answer is the good one.

import { SEXTON } from './open-door.js';

export const SPEAR_ID = 'spearhead-six';
const YOU = 'YOU', KAST = 'GENERAL KAST', KNIGHT = 'THE KNIGHT', ILSA = 'ILSA VENN', say = (who, line, o) => ({ who, say: line, ...o });

/* BEFORE IT IS LIGHT. Its frame: on the landing field, +z on toward the Citadel */
export const LIST = {
  hud: 'FIND GENERAL KAST', first: [say(SEXTON, 'Sound off by stretches. If I don\'t hear you, I\'ll come and look for you.')],
  at: { x: 0, y: 0, z: 45, yaw: Math.PI }, near: 3.2, you: [0, null, 0, 0], party: [[2, null, -3.6], [4.4, null, 0], [4.6, null, -2.2]], out: [0, 1.0, 0], gap: 0.6,
  who: { kast: [KAST, 0.85, 1.9, Math.PI], knight: [KNIGHT, -1.15, 1.65, Math.PI], ilsa: [ILSA, -2.15, 0.35, Math.PI / 2] },
  shots: {
    wide: { from: [4.4, 2.0, -3.2], to: [-0.4, 1.8, 1.2], fov: 50, push: 0.07 },
    kast: { from: [-0.45, 2.12, 0.2], to: [0.85, 2.02, 1.9], fov: 36, push: 0.05 },
    you: { from: [0.75, 2.15, 1.95], to: [0, 2.08, 0], fov: 36, push: 0.05 },
    knight: { from: [0.35, 2.12, 0.1], to: [-1.15, 2.06, 1.65], fov: 36, push: 0.05 },
    ilsa: { from: [-0.5, 2.05, -0.9], to: [-2.15, 2.0, 0.4], fov: 40, push: 0.05 },
    road: { from: [0.4, 2.7, -4.0], to: [0, 4.4, 14], fov: 48, push: 0.07 },
  },
  beats: [
    { shot: 'wide', for: 1.7 },
    { shot: 'kast', ...say(KAST, 'You stood where the Knight could see you.') },
    { shot: 'you', ...say(YOU, 'You said that you\'d nobody to spare for chasing me.') },
    { shot: 'kast', ...say(KAST, 'I hadn\'t.', { gap: 0.8 }) },
    { shot: 'kast', ...say(KAST, 'The Commander has you on his list. Between Sera and Tarn.') },
    { shot: 'you', ...say(YOU, 'I\'ve been on a list.', { gap: 1.2 }) },
    { shot: 'kast', ...say(KAST, 'I know. This one\'s so that he can count you back.', { gap: 1.8 }) },
    { shot: 'wide', ...say(KNIGHT, 'They\'ll see that blade of yours from the Citadel.') },
    { shot: 'you', ...say(YOU, 'Good.') },
    { shot: 'knight', ...say(KNIGHT, 'You want him looking at you?') },
    { shot: 'you', ...say(YOU, 'I want nine other people looking at me. They followed it out of a storm once.', { gap: 1.2 }) },
    { shot: 'ilsa', ...say(ILSA, 'Harl will be at the window. Harl\'s always at the window.', { gap: 0.8 }) },
    { shot: 'road', ...say(KAST, 'Then let\'s be somewhere that Harl can see.', { gap: 1.4 }) },
  ],
};

/* THE RED BLADE. Its frame: inside the gate, with the fighting behind you */
export const RED = {
  hud: 'CATCH YOUR BREATH', choice: 'blade', ways: { strike: 'white', spare: 'red' }, default: 'red',
  at: { x: -2, y: 0, z: -30, yaw: Math.PI }, near: 4, you: [0, null, 0, 0], party: [[-2.8, null, -3.2], [4.8, null, -0.4], [-4.8, null, -3.2]], out: [0, -1.4, 0], gap: 0.6,
  who: { ilsa: [ILSA, 1.25, 1.35, Math.PI + 0.7], knight: [KNIGHT, -3.4, 4.2, Math.PI] },
  held: [0.16, 1.5, 0.62],
  shots: {
    wide: { from: [4.0, 2.0, -3.4], to: [-0.2, 1.7, 0.8], fov: 48, push: 0.07 },
    you: { from: [-0.35, 2.1, 1.85], to: [0, 2.05, 0], fov: 36, push: 0.05 },
    ilsa: { from: [-0.5, 2.08, 0.15], to: [1.25, 1.98, 1.35], fov: 36, push: 0.05 },
    hand: { from: [-1.0, 1.85, 2.3], to: [0.05, 1.6, 0.2], fov: 40, push: 0.06 },
    far: { from: [-1.5, 1.6, -4.2], to: [0.4, 2.6, 5], fov: 52, push: 0.08 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'ilsa', ...say(ILSA, 'The Commander counted. It came out right.') },
    { shot: 'you', ...say(YOU, 'With me in it?') },
    { shot: 'ilsa', ...say(ILSA, 'With you in it.', { gap: 1.2 }) },
    { shot: 'hand', act: 'out', for: 1.2 },
    { shot: 'you', ...say(YOU, 'It was blue. It took me a month to make it go like this.') },
    { shot: 'ilsa', ...say(ILSA, 'It took me two. I cried the whole time, and he sat with me.', { gap: 1.0 }) },
    { shot: 'ilsa', ...say(ILSA, 'You can undo it. Nobody tells you that. You hold on to it the same way, and you let it have everything back.') },
    { shot: 'you', ...say(YOU, 'What colour is it afterwards?') },
    { shot: 'ilsa', ...say(ILSA, 'It isn\'t.', { gap: 1.0 }) },
    { shot: 'hand', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    red: [
      { shot: 'you', ...say(YOU, 'They know it like this. They\'ll be looking for it.', { gap: 0.9 }) },
      { shot: 'ilsa', ...say(ILSA, 'Then go and be found.') },
      { shot: 'you', ...say(YOU, 'I did this to it. I don\'t want to look as if I didn\'t.', { gap: 1.4 }) },
      { shot: 'far', act: 'away', for: 2.4 },
    ],
    white: [
      { shot: 'hand', act: 'heal', for: 3.6 },
      { shot: 'you', ...say(YOU, 'That hurt.', { gap: 0.8 }) },
      { shot: 'ilsa', ...say(ILSA, 'It isn\'t supposed to be a present.', { gap: 1.0 }) },
      { shot: 'you', ...say(YOU, 'They won\'t know that it\'s me.') },
      { shot: 'ilsa', ...say(ILSA, 'Then you\'ll have to say something.', { gap: 1.4 }) },
      { shot: 'far', act: 'away', for: 2.4 },
    ],
  },
};

export function spearSix(MISSIONS){
  const J = MISSIONS['strike-exegol'], [line, gate, rise] = J.objectives;
  return { ...J, id: SPEAR_ID, title: 'SPEARHEAD', story: 'crossed', order: 14, rank: 2, ahead: 1, squadFrom: 1, heroes: ['jedi'],
    blurb: 'the road to the Citadel, with your name on the Commander\'s list',
    level: { ...J.level, name: 'CROSSED OUT — SPEARHEAD' },
    objectives: [
      { kind: 'spearlist', start: J.start, title: 'THE LIST', music: 'calm', task: 'Find General Kast' },
      { ...line, start: J.start, say: 'Everybody is here, and you are in the middle of them. Something holds each stretch of their line together. Break it, and they\'ll take the ground.' },
      { ...gate, start: [0, -28, Math.PI], say: 'The gate is open, and his army is coming out of it. Hold it. If a blade comes for you, meet it, and we\'ll hold the rest.' },
      { ...rise, twist: { ...rise.twist, words: 'crossed' }, say: 'He\'s emptying the Citadel at us. The gunships are close. Get up on the rise with everybody, and hold it.' },
      { kind: 'spearblade', start: [-2, -25, Math.PI], title: 'THE RED BLADE', music: 'calm', task: 'Go to Ilsa' },
    ],
    done: 'The road is open. The Commander has counted twice, and it comes out right.' };
}
