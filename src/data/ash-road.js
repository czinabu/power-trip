// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ASH ROAD: chapter 3 of CROSSED OUT (data/campaign-six.js). The nine off the quiet ship, on foot, across Mustafar to the academy.
// Played by game/ash-road.js on its own ground (world/arenas/recuts/ash-road.js; the places are CUT_SPOTS.ash).
//
// On the ship the blade was what they ran from. Out here the ash comes down until nobody can see a hand, and the blade is the only light
// there is: put it out and they stop where they are. Nothing on the road can hurt them until the river, and they are never stuck.
// Everybody Vexis ever brought home walked this road, and Six is walking somebody else down it for the first time.

import { CUT_SPOTS } from './recuts.js';

export const ASH_ID = 'ash-road';
const P = CUT_SPOTS.ash, VEXIS = 'DARTH VEXIS', YOU = 'YOU';
const say = (who, line, o) => ({ who, say: line, ...o });

export const ROAD = {
  speed: 3.4, gap: 1.35, side: 0.6,     // m/s they walk, m between one pair and the next, and off to a side
  ahead: 2.6, leash: 26,                // m behind you the first of them keeps, and how far you may get before they stop and wait
  see: 15, foe: 14,                     // m: how far a lit blade can be seen in the ash · how near a foe gets them down
  nag: 20,                              // s lost in the ash until they come on by themselves
  ash: [[24, 52], [80, 106], [130, 152]],   // where on the road it comes down: from, to, in metres
  ambush: [ { d: 62, group: { grunt: 3, blaster: 1 } }, { d: 112, group: { grunt: 2, blaster: 2, lancer: 1 } } ],
  huddle: [[1.4, -34.8], [0.6, -35.6], [2.2, -35.7], [-1.3, -35.9], [-2.3, -34.7], [-1.3, -34.2], [1.5, -37], [-0.4, -33.5], [0.7, -33.9]],   // where each of them waits over the river (in the order they walk; Dov nearest the edge)
  mood: { fill: 1.05, sun: 0.35, rim: 0.7, sky: 0.4, nearTo: 2, farTo: 16, fog: 0x4e363c, blade: 1.9 },
};
export const HUD = {
  road: 'WALK THEM NORTH', far: 'THEY CAN\'T KEEP UP', foes: 'THEY ARE DOWN · DEAL WITH THE PATROL', lost: 'THEY CAN\'T SEE YOU · LIGHT YOUR BLADE', lit: 'THEY ARE FOLLOWING THE LIGHT',
  stones: 'RAISE THE STONES', cross: 'LET THEM GO OVER', bex: 'GO BACK FOR BEX',
  tell: ['THEY CAN\'T SEE YOU', 'Light your blade'],
};
export const WORDS = {
  start: [say('SEFA', 'Is it far?'), say(YOU, 'Stay on the black. Nothing else out here is ground.')],
  ash: [[say('HARL', 'I can\'t see you!')], [say('RUA', 'Is it out?'), say('TOMA', 'No. There it is. Hold my sleeve.')], [say('ONA', 'Don\'t let it go out.')]],
  seen: [say('ONA', 'There. The red one. Follow the red one.')],
  down: [say(YOU, 'Down. All of you.')],
  // between the first ash and the second
  walked: [say('IVO', 'Did somebody walk you?'), say(YOU, 'Yes.'), say('IVO', 'Did he hold your hand?'), say(YOU, 'He walked in front. He looked back.')],
  bank: [say('DOV', 'There isn\'t any more road.'), say(YOU, 'There will be.')],
  over: [say(YOU, 'One at a time. Don\'t stop on it.')],
  frozen: [say('WEN', 'Where is Bex?'), say('HARL', 'Bex stopped.')],
};

/* BEX, on the middle stone. Its frame: the stone, +z back the way you came. The answer is given with your hands: a press teaches, F held carries */
export const BEX = {
  at: { x: P.stones[1][0], z: P.stones[1][1], yaw: 0 }, choice: 'bex', ways: { strike: 'taught', spare: 'carried' },
  you: [0.35, null, -1.15, 0], party: [[1.4, null, -1.2], [-1.4, null, -1.2], [0, null, 1.2]], out: [2.2, -9.4, Math.PI], gap: 0.45, bex: [-0.1, 0.35, 3.05],
  over: [1.7, -7.2, -1.9],              // where you are, with Bex, by the time anybody looks round
  shots: {
    wide: { from: [6.2, 3.0, 4.4], to: [0, 1.0, -0.6], fov: 46, push: 0.06 },
    bex: { from: [0.85, 1.5, -0.95], to: [-0.1, 1.16, 0.4], fov: 36, push: 0.07 },
    you: { from: [-0.75, 1.3, 1.15], to: [0.35, 1.85, -1.1], fov: 38, push: 0.05 },
    bank: { from: [-0.6, 1.9, -3.2], to: [-0.5, 0.9, -8.6], fov: 34, push: 0.05 },
    two: { from: [4.3, 1.75, 0.5], to: [0.1, 1.42, -0.45], fov: 42, push: 0.04 },
    eyes: { from: [0.32, 1.3, -0.62], to: [-0.1, 1.24, 0.35], fov: 26, push: 0.05 },
    walk: { from: [-3.4, 1.4, -5.6], to: [0.2, 1.1, -0.4], fov: 42, push: 0.05, follow: true },
    dov: { from: [0.9, 1.5, -5.2], to: [-0.4, 0.85, -7.5], fov: 34, push: 0.06 },
  },
  beats: [
    { shot: 'wide', for: 1.5 },
    { shot: 'bex', who: 'BEX', say: 'I can\'t.' },
    { shot: 'you', who: YOU, say: 'It is eleven steps.' },
    { shot: 'bex', who: 'BEX', say: 'My legs won\'t.' },
    { shot: 'you', who: YOU, say: 'Look at me. Not at it.' },
    { shot: 'bex', who: 'BEX', say: 'You\'re worse.', gap: 0.9 },
    { shot: 'bank', who: 'DOV', say: 'It\'s burning our feet! Please!' },
    { shot: 'you', who: VEXIS, say: 'You stopped there too, Six. On that stone.' },
    { shot: 'you', who: YOU, say: 'I remember.', gap: 0.7 },
    { shot: 'two', who: VEXIS, say: 'Then say what I said to you.', gap: 0.6 },
    { shot: 'two', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    taught: [
      { shot: 'you', who: YOU, say: 'Who shut the door on you, the first day?' },
      { shot: 'bex', who: 'BEX', say: 'The man with the list.' },
      { shot: 'you', who: YOU, say: 'What did he say?' },
      { shot: 'bex', who: 'BEX', say: 'That nobody would notice.', gap: 0.8 },
      { shot: 'you', who: YOU, say: 'Are you frightened of him?', gap: 0.9 },
      { shot: 'eyes', act: 'eyes', for: 1.7 },
      { shot: 'eyes', who: 'BEX', say: 'No.', gap: 0.6 },
      { shot: 'you', who: YOU, say: 'Then walk.' },
      { shot: 'walk', act: 'walk', for: 2.6 },
      { shot: 'bank', who: 'WEN', say: 'Bex? What happened to your eyes?', gap: 1.0 },
    ],
    carried: [
      { shot: 'you', who: YOU, say: 'Put your arms round my neck.' },
      { shot: 'two', act: 'lift', for: 1.3 },
      { shot: 'two', who: 'BEX', say: 'You\'re shaking.' },
      { shot: 'two', who: YOU, say: 'It is hot.', gap: 0.5 },
      { shot: 'dov', act: 'spit', for: 0.8 },
      { shot: 'dov', who: 'DOV', say: 'My hands! My hands!' },
      { shot: 'bank', who: 'WEN', say: 'Dov was holding the rest of us back from it.', gap: 1.1 },
    ],
  },
};

/* THE GATE: who is standing there. Its frame: the threshold, +z back to the yard */
export const GATE = {
  at: { x: P.gate[0], z: P.gate[1], yaw: 0 }, near: 6,
  you: [0.9, null, 3.3, Math.PI + 0.2], party: [[2.6, null, 3.4], [-2.8, null, 3.6], [0, null, 5]], out: [0.4, 4.4, Math.PI], gap: 0.5,
  vexis: [-0.15, null, 0.4, 0], kids: { wen: [-0.75, 2.5], bex: [-1.6, 2.9], dov: [1.95, 2.5], ivo: [-2.4, 3.6], ona: [2.9, 3.5], harl: [-3.1, 2.9] },
  shots: {
    wide: { from: [5.6, 2.2, 7.4], to: [-0.2, 1.95, 1.2], fov: 46, push: 0.06 },
    vexis: { from: [0.75, 2.0, 3.0], to: [-0.12, 2.68, 0.4], fov: 38, push: 0.06 },
    you: { from: [-1.35, 2.05, 1.75], to: [0.95, 1.95, 3.3], fov: 36, push: 0.05 },
    wen: { from: [-0.5, 1.32, 1.32], to: [-0.86, 1.14, 2.5], fov: 42, push: 0.06 },
    bex: { from: [-0.9, 1.4, 1.3], to: [-1.62, 1.14, 2.9], fov: 32, push: 0.06 },
    dov: { from: [1.0, 1.45, 1.1], to: [1.95, 1.08, 2.5], fov: 36, push: 0.06 },
    lamp: { from: [-1.6, 2.6, 6.6], to: [-3.9, 3.2, 0], fov: 38, push: 0.07 },
    two: { from: [5.6, 1.7, 2.6], to: [0.35, 1.95, 1.7], fov: 42, push: 0.05 },
    last: { from: [-2.4, 1.8, 8.4], to: [0.1, 1.9, 1.0], fov: 44, push: 0.05 },
  },
  open: [
    { shot: 'wide', for: 1.5 },
    { shot: 'vexis', who: VEXIS, say: 'Nine.' },
    { shot: 'you', who: YOU, say: 'Nine.', gap: 0.6 },
    { shot: 'wen', who: 'WEN', say: 'Do we get numbers?' },
    { shot: 'vexis', who: VEXIS, say: 'Not until you ask me for one.', gap: 0.8 },
  ],
  mid: {
    taught: [
      { shot: 'bex', for: 1.3 },
      { shot: 'vexis', who: VEXIS, say: 'Who taught you that?' },
      { shot: 'bex', who: 'BEX', say: 'Six did.' },
      { shot: 'vexis', who: VEXIS, say: 'Then nobody will ever leave you on a stone again.', gap: 0.6 },
      { shot: 'you', who: YOU, say: 'How long does it last?' },
      { shot: 'vexis', who: VEXIS, say: 'Have yours ever gone back?', gap: 1.0 },
    ],
    carried: [
      { shot: 'dov', for: 1.2 },
      { shot: 'vexis', who: VEXIS, say: 'Show me your hands, Dov.' },
      { shot: 'dov', who: 'DOV', say: 'It wasn\'t anybody\'s fault.' },
      { shot: 'you', who: YOU, say: 'I carried one. The others waited.' },
      { shot: 'vexis', who: VEXIS, say: 'You will want to say it was worth it. Say it to Dov.', gap: 1.0 },
    ],
  },
  beds: {
    took: [
      { shot: 'vexis', who: VEXIS, say: 'I have made up thirteen beds.' },
      { shot: 'you', who: YOU, say: 'There are nine of them.' },
      { shot: 'vexis', who: VEXIS, say: 'You brought me a list.', gap: 0.9 },
    ],
    burned: [
      { shot: 'vexis', who: VEXIS, say: 'I had made up thirteen beds.' },
      { shot: 'you', who: YOU, say: 'There are nine of them.' },
      { shot: 'vexis', who: VEXIS, say: 'Yes. Four will have to stay cold.', gap: 0.9 },
    ],
  },
  close: [
    { shot: 'lamp', act: 'lamp', for: 2.0 },
    { shot: 'wen', who: 'WEN', say: 'Who is that for?' },
    { shot: 'vexis', who: VEXIS, say: 'Whoever is still out there.', gap: 0.8 },
    { shot: 'last', act: 'in', for: 1.6 },
    { shot: 'two', who: VEXIS, say: 'You looked back, on the road.' },
    { shot: 'two', who: YOU, say: 'You always did.' },
    { shot: 'two', who: VEXIS, say: 'I was counting.', gap: 1.4 },
  ],
};

export const ASH_MISSION = {
  id: ASH_ID, title: 'THE ASH ROAD', heroes: ['jedi'], story: 'crossed', order: 3, rank: 1, campaignOnly: true, routes: false,
  blurb: 'nine children to walk across the lava, and the only light they can follow is the one they are afraid of',
  level: { name: 'CROSSED OUT — THE ASH ROAD', sub: 'Mustafar, on foot', arena: 112, floor: 0x6c5c70, fog: 0x843c44, sky: 0x1c1430, layout: 'foundry', cut: ASH_ID, waves: [], hazards: {} },
  start: P.start, kit: 3,
  objectives: [
    { kind: 'ashroad', title: 'WALK THEM TO THE RIVER', music: 'infiltrate', task: 'Lead the nine north along the black rock' },
    { kind: 'ashriver', start: [2, -15.5, Math.PI], title: 'GET THEM OVER', music: 'calm', task: 'Raise the stones and bring them across' },
    { kind: 'hold', title: 'NOBODY FOLLOWS THEM', trouble: false, music: 'defend', holding: 'THEY ARE CLIMBING TO THE GATE', at: P.yard, r: 8, time: 38, awayRate: 0.35, start: [0, -37, Math.PI],
      say: 'You were followed from the ship. Nobody who has seen this road may leave it.', task: 'Hold the yard until the children are up at the gate',
      overrun: 'CLEAR THE YARD', unguarded: 'GET BACK TO THE YARD', doneLine: 'THEY ARE AT THE GATE', doneSub: 'All nine.',
      pulses: [ { grunt: 3, blaster: 1 }, { grunt: 2, blaster: 1, lancer: 1 }, { grunt: 2, blaster: 2, officer: 1 } ], every: [9, 12], cap: 8, from: [-0.12, 0.12], aggro: 9 },
    { kind: 'ashgate', start: [0, -38, Math.PI], title: 'GO UP TO THE GATE', music: 'calm', task: 'Somebody is waiting for them' },
  ],
  done: 'Nine across, and every one of them counted.',
};
