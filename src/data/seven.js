// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SEVEN: chapter 4 of CROSSED OUT (data/campaign-six.js). One night inside the academy, and Ilsa Venn, who is Seven.
// Played by game/seven.js on its own ground (world/arenas/recuts/seven.js; the places are CUT_SPOTS.seven).
//
// One, two, wait, three (data/ilsa.js). The Jedi's story opens with that count and knows her by it under a mask. This is where it comes
// from: Six taught her the wait. In the morning she goes out to the vault, somebody down there has heard it, and Vexis wants it gone. So
// the duel is about the breath in the middle: she fights with it, then without it as she was told to, and then she puts it back.
//
// Then two people who were both waited for talk about whether anybody ever looked. It must not be said here that Vael hid Six, nor how
// long Vexis stood outside. Nobody is he or she who is Six, or one of the children.

import { CUT_SPOTS } from './recuts.js';

export const SEVEN_ID = 'seven';
const P = CUT_SPOTS.seven, VEXIS = 'DARTH VEXIS', ILSA = 'ILSA VENN', YOU = 'YOU';
const say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = { beds: 'SEE THAT THEY ARE ASLEEP', toma: 'TOMA HAS KICKED IT OFF', out: 'ONE BED IS EMPTY', hall: 'ILSA IS IN THE HALL', back: 'GO BACK TO THE LAMP' };
export const COUNTS = [27.5, 23.5, 19.5];   // how far down the room (z) each count comes through the wall
export const WORDS = {
  start: [say('SEFA', 'Is the lamp still on?'), say(YOU, 'It is. Go to sleep.')],
  count: [say(ILSA, 'One, two, three.')],
  toma: [say('TOMA', 'Is it morning?'), say(YOU, 'No.')],
  cold: { took: [say('HARL', 'Who are the four at the end for?'), say(YOU, 'They haven\'t got here yet.')], burned: [say('HARL', 'Who are the four at the end for?'), say(YOU, 'Nobody. Go to sleep.')] },
  // whoever is out of bed: the one the river left its mark on (data/ash-road.js BEX)
  up: {
    taught: [say('BEX', 'She does it the same every time. One, two, three.'), say(YOU, 'Then she is doing it wrong.'), say('BEX', 'What is she leaving out?'), say(YOU, 'Bed, Bex.')],
    carried: [say('DOV', 'My hands are hot.'), say(YOU, 'Keep them on top of the blanket.'), say('DOV', 'She keeps leaving something out. You can hear the hole in it.'), say(YOU, 'Bed, Dov.')],
  },
};
export const WHO = { taught: 'bex', carried: 'dov' };

/* AFTER THE DUEL: she is on her knees in the circle. Its frame: her, +z toward you and the door */
export const HAND = {
  at: { x: P.duel[0], z: P.duel[1], yaw: 0 },
  you: [0.1, null, 1.5, Math.PI], party: [[2.4, null, 2.2], [-2.4, null, 2.2], [0, null, 3.6]], out: [0, 13.6, 0], gap: 0.5, clasp: [0.06, 1.12, 0.78],
  shots: {
    wide: { from: [-4.6, 1.5, 5.4], to: [0.2, 1.7, -0.6], fov: 46, push: 0.06 },
    her: { from: [1.3, 1.5, 1.3], to: [0, 1.22, 0], fov: 36, push: 0.06 },
    you: { from: [-0.75, 1.1, 0.15], to: [0.1, 1.9, 1.75], fov: 42, push: 0.05 },
    two: { from: [3.7, 1.5, 0.9], to: [0, 1.35, 0.85], fov: 42, push: 0.05 },
    up: { from: [0.95, 2.1, 2.0], to: [0, 2.02, 0], fov: 36, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.7 },
    { shot: 'her', who: ILSA, say: 'I was on two.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'You put it back.' },
    { shot: 'her', who: ILSA, say: 'I tried it his way. It is faster.' },
    { shot: 'you', who: YOU, say: 'It is.' },
    { shot: 'her', who: ILSA, say: 'It isn\'t mine.', gap: 0.8 },
    { shot: 'two', act: 'offer', ask: 'helpup' },
    { shot: 'two', act: 'up', for: 1.3 },
    { shot: 'up', who: ILSA, say: 'Come and sit down. You look worse than I do.', gap: 0.7 },
  ],
};

/* BY THE LAMP: the bench under the little window in the long room, everybody else asleep. Its frame: the window, +z into the room */
export const LAMP = {
  at: { x: 0, z: 31.2, yaw: Math.PI }, near: 3.4,
  you: [0.78, null, 0, 0], party: [[2.6, null, 1.4], [-2.6, null, 1.4], [0, null, 3]], out: [0, 2.2, 0], gap: 0.5, stand: [0.9, null, 1.5, Math.PI + 0.5],
  her: [-0.78, 0, 0.42], child: { from: [3.5, 2.7], to: [0.1, 2.25] }, masked: [-0.5, 3.4], gone: [0, 14],
  shots: {
    wide: { from: [2.7, 1.9, 4.9], to: [0, 1.25, 0], fov: 42, push: 0.06 },
    two: { from: [0, 1.62, 3.1], to: [0, 1.35, 0], fov: 44, push: 0.06 },
    her: { from: [0.62, 1.62, 1.35], to: [-0.72, 1.52, 0.05], fov: 36, push: 0.06 },
    you: { from: [-0.62, 1.62, 1.35], to: [0.72, 1.52, 0.05], fov: 36, push: 0.06 },
    lamp: { from: [0.5, 1.75, 0.75], to: [-0.02, 1.68, -1.05], fov: 34, push: 0.08 },
    kid: { from: [0.55, 1.5, 0.75], to: [0.06, 1.12, 2.25], fov: 34, push: 0.05 },
    over: { from: [-2.7, 1.8, 3.7], to: [0.9, 1.2, 1.2], fov: 46, push: 0.05 },
    mask: { from: [0.5, 2.0, 1.5], to: [-0.5, 2.36, 3.4], fov: 38, push: 0.06 },
    up: { from: [-0.4, 2.2, 3.0], to: [0.95, 1.95, 1.4], fov: 36, push: 0.05 },
    row: { from: [-1.0, 2.1, -0.3], to: [0.1, 1.5, 9], fov: 46, push: 0.05 },
  },
  open: [
    { shot: 'two', ask: 'sitby' },
    { shot: 'wide', act: 'sat', for: 1.8 },
    { shot: 'her', who: ILSA, say: 'Somebody got out of that temple. He wants me to be the one who finds them.' },
    { shot: 'you', who: YOU, say: 'Do you know who it is?' },
    { shot: 'her', who: ILSA, say: 'We used to spar. If I wait before the third one, they will know who is under the mask.' },
    { shot: 'you', who: YOU, say: 'That is why he wants it out.', gap: 0.8 },
    { shot: 'lamp', who: ILSA, say: 'Is that the same lamp? From your house?' },
    { shot: 'lamp', who: YOU, say: 'No. He finds a new one every time.', gap: 0.9 },
    { shot: 'her', who: ILSA, say: 'Did you ever go back?' },
    { shot: 'you', who: YOU, say: 'No.' },
    { shot: 'her', who: ILSA, say: 'Not even to look?' },
    { shot: 'you', who: YOU, say: 'If nobody ever came, then I was right to go.', gap: 0.9 },
    { shot: 'two', who: ILSA, say: 'And if somebody did?', gap: 1.5 },
    { shot: 'you', who: YOU, say: 'Then I left a night too soon.', gap: 1.2 },
    { shot: 'her', who: ILSA, say: 'I looked back. The whole way down the steps. I thought one of them might come after me.' },
    { shot: 'you', who: YOU, say: 'Did they?' },
    { shot: 'her', who: ILSA, say: 'I had opened the gate. There was nobody left to.', gap: 1.4 },
  ],
  mid: {
    taught: [
      { shot: 'over', act: 'come', for: 1.6 },
      { shot: 'kid', who: 'BEX', say: 'One, two. Then what?' },
      { shot: 'her', who: ILSA, say: 'Then you wait.' },
      { shot: 'kid', who: 'BEX', say: 'What for?' },
      { shot: 'her', who: ILSA, say: 'So you can still change your mind.', gap: 0.8 },
      { shot: 'kid', who: 'BEX', say: 'I don\'t want to change my mind.', gap: 1.1 },
      { shot: 'two', who: ILSA, say: 'Who did that to those eyes, Six?' },
      { shot: 'you', who: YOU, say: 'I did.', gap: 1.0 },
    ],
    carried: [
      { shot: 'over', act: 'come', for: 1.6 },
      { shot: 'kid', who: 'DOV', say: 'One, two. Then what?' },
      { shot: 'her', who: ILSA, say: 'Then you wait.' },
      { shot: 'kid', who: 'DOV', say: 'What for?' },
      { shot: 'her', who: ILSA, say: 'So you can still change your mind.', gap: 0.8 },
      { shot: 'kid', who: 'DOV', say: 'Did you?', gap: 1.2 },
      { shot: 'two', who: ILSA, say: 'What happened to those hands, Six?' },
      { shot: 'you', who: YOU, say: 'I was carrying somebody else.', gap: 1.0 },
    ],
  },
  close: [
    { shot: 'lamp', act: 'morning', for: 2.4 },
    { shot: 'up', who: VEXIS, say: 'Six. The ship is waiting for her. Is it out?', gap: 1.4 },
    { shot: 'up', who: YOU, say: 'It is out, Master.' },
    { shot: 'up', who: VEXIS, say: 'Good.', gap: 0.8 },
    { shot: 'mask', who: ILSA, say: 'You have never lied to him before.' },
    { shot: 'up', who: YOU, say: 'Somebody out there ought to know who you are.', gap: 0.9 },
    { shot: 'mask', who: ILSA, say: 'One. Two.', gap: 1.5 },
    { shot: 'row', act: 'go', for: 3.4 },
    { shot: 'lamp', who: YOU, say: 'Three.', gap: 1.6 },
  ],
};

export const SEVEN_MISSION = {
  id: SEVEN_ID, title: 'SEVEN', heroes: ['jedi'], story: 'crossed', order: 4, rank: 1, campaignOnly: true, routes: false,
  blurb: 'one night at the academy, and a duel over the breath between two and three',
  level: { name: 'CROSSED OUT — SEVEN', sub: 'The academy, Mustafar. After midnight.', arena: 72, floor: 0x5c5064, fog: 0x2e2030, sky: 0x140e18, layout: 'foundry', cut: SEVEN_ID, waves: [], hazards: {} },
  start: P.start, kit: 4,
  objectives: [
    { kind: 'sevenbeds', title: 'THE LONG ROOM', music: 'calm', task: 'See that they are all asleep' },
    { kind: 'duel', start: [0, 8.5, Math.PI], title: 'FIGHT ILSA', music: 'duel', task: 'Beat her, and listen to the count',
      say: 'She goes out in the morning. One of them has heard that count of hers, and would know her by it. You put the wait in it, Six. Take it out.',
      enter: 'Ilsa turns round from the post.', kicker: 'THE SEVENTH OF HIS STUDENTS', line: 'Don\'t go easy on me. He will be able to tell.',
      foe: 'acolyte', name: ILSA, form: 'djemso', spar: true, hp: 3.4, dmg: 0.9, scale: 1.0, tint: 0x4a7ad2, at: P.duel,
      duel: { block: 0.8, posture: 150, feint: 0.2, chain: 2, counter: 0.4 }, yields: 'sevenhand',
      // the count, three ways: as you taught her, as he wants it, and as she means to keep it
      run: { marks: [0.96, 0.64, 0.32], teach: true, waits: [1.1, 0, 1.8], words: [
        { before: [ILSA, 'One, two, wait. You remember.'], met: [YOU, 'I should. It was mine first.'], early: [YOU, 'I taught you that, and I still go early.'] },
        { before: [ILSA, 'He says to leave the wait out.'], met: [YOU, 'I heard that coming from the door.'], early: [ILSA, 'See? It is faster.'] },
        { before: [ILSA, 'No.'], met: [YOU, 'There you are.'], early: [ILSA, 'There. That is how it goes.'] } ] } },
    { kind: 'sevenlamp', start: [0, 14, 0], title: 'SIT WITH HER', music: 'calm', task: 'She is by the lamp' },
  ],
  done: 'She goes in the morning, with the wait still in it.',
};
