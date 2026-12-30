// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OTHER DOOR: chapter 2 of CROSSED OUT (data/campaign-six.js). The night the temple on Jedha falls, from underneath it. Ilsa Venn
// has opened the front. You are there for the old Sith gate, and nobody on either side may know you were: you set the three seals the
// Jedi's story breaks in RETURN TO JEDHA. Then the last of the archive's stacks, a lamp somebody keeps, and a book with your name in it.
// Played by game/other-door.js on its own plan (world/arenas/recuts/other-door.js; the places are CUT_SPOTS.other).
//
// What nobody may say in it: that it was Vael who hid Six. The book is in his hand, and that is all anyone lets on.

import { CUT_SPOTS } from './recuts.js';

export const OTHER_ID = 'other-door';
const P = CUT_SPOTS.other, VEXIS = 'DARTH VEXIS', YOU = 'YOU', ILSA = 'ILSA VENN', LAMP = 'THE LAMPLIGHTER', VAEL = 'MASTER VAEL';
const say = (who, line, o) => ({ who, say: line, ...o });

/* THE WAY IN: what comes down through the grates, each once you have come this far north. boom: how hard the roof shakes with it */
export const ABOVE = [
  { z: 32.5, boom: 0.35, lines: [say(VAEL, 'Hold the steps, Knight. Everything inside depends on it.', { from: 'here' })] },
  { z: 26.5, boom: 0.5, lines: [say(VAEL, 'Has anybody seen Ilsa?', { from: 'here' }), say(YOU, 'He is asking for you, Seven.'), say(ILSA, 'I know. I can hear him.', { from: 'comm' })] },
  { z: 19.5, boom: 0.8, lines: [say(YOU, 'Is it open?'), say(ILSA, 'It\'s open.', { from: 'comm' })] },
];
export const HUD = { under: 'THE GATE IS NORTH OF YOU', book: 'THERE IS A LAMP LIT', back: 'BACK TO THE GATE' };
export const WORDS = {
  lamp: [say(YOU, 'There is a light on down here.'), say(VEXIS, 'Leave it. The fire will see to that room.')],
};

/* THE BOOK. Whoever wrote it hid children along a road, eight years ago, and went back for the ones he could */
export const BOOK = {
  front: { title: ['The road,', 'and who is on it'], note: 'Do not copy this.', sign: '' },
  one: { head: 'as far as the river', list: [['Mott', 'the mill. Fetched'], ['Ines and Tam', 'the ferry house. Fetched'], ['Corin', 'the salt house', 'lost']] },
  two: { head: 'past the river', list: [['Hanne', 'with the shepherd. Fetched'], ['Lio', 'the dry well', 'lost'], ['Bram', 'the toll house. Fetched']] },
  three: { head: 'the hills', list: [['Yuna', 'the chapel', 'lost'], ['Sorrel', 'the kiln. Fetched'], ['Perrin', 'the kiln', 'lost']] },
  four: { head: 'the last house', own: 'Someone', list: [['Someone', 'told to keep the lamp lit', 'lost']] },
};
/* at the desk. Its frame: the desk, +z toward you. h: how high the book lies on it */
export const DESK = {
  at: { x: P.desk[0], z: P.desk[1], yaw: 0 }, h: 1.13, scale: 1.45,
  you: [0.1, null, 1.45, Math.PI], party: [[-1.7, null, 1.6], [1.8, null, 1.6], [0.6, null, 2.6]], out: [0.1, 2.2, 0], gap: 0.45,
  spreads: [['front', 'one'], ['two', 'three'], ['four', 'none']],
  lamplighter: [0.5, null, 11.5, Math.PI],
  shots: {
    wide: { from: [2.7, 2.35, 2.3], to: [-0.1, 1.35, 0.4], fov: 46, push: 0.08 },
    book: { from: [0.0, 2.45, 0.85], to: [0, 1.15, 0.02], fov: 40, push: 0.05 },
    mine: { from: [-0.22, 1.98, 0.55], to: [-0.26, 1.15, -0.08], fov: 36, push: 0.12 },
    you: { from: [-0.75, 1.72, -0.5], to: [0.12, 2.0, 1.35], fov: 34, push: 0.06 },
    door: { from: [-1.35, 2.2, -0.9], to: [0.45, 1.7, 6], fov: 38, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.7 },
    { shot: 'book', ask: 'openbook', for: 12 },
    { act: 'turn', for: 2.0 },
    { shot: 'book', ask: 'page', for: 10 },
    { act: 'turn', for: 1.3 },
    { shot: 'mine', for: 2.6 },
    { shot: 'you', who: YOU, say: 'There is a line through it.', gap: 0.9 },
    { shot: 'door', act: 'come', who: LAMP, say: 'Put that back, please. And mind the lamp.' },
    { shot: 'you', act: 'turned', who: YOU, say: 'Who keeps it lit?' },
    { shot: 'door', who: LAMP, say: 'I do. It is for the ones who have not come back.' },
    { shot: 'you', who: YOU, say: 'Does it work?', gap: 0.7 },
  ],
};

/* AFTER THE FIGHT: the same desk, and whoever kept the lamp on one knee in front of it. The answer about the book is given with your hands:
   a press takes it, F held leaves it (ui/two-ways.js) */
export const AFTER = {
  at: DESK.at, choice: 'daybook', ways: { strike: 'took', spare: 'burned' },
  lamplighter: [1.55, null, 2.7, -2.5], stair: [6, 12],
  you: [-0.15, null, 1.55, 0.75], party: DESK.party, out: [0.1, 2.4, 0], gap: 0.4,
  shots: {
    down: { from: [-2.7, 2.2, 0.2], to: [0.9, 1.2, 2.4], fov: 46, push: 0.07 },
    lamp: { from: [0.75, 1.8, 1.5], to: [1.55, 1.3, 2.72], fov: 38, push: 0.06 },
    you: { from: [1.7, 1.6, 3.8], to: [-0.12, 1.95, 1.55], fov: 36, push: 0.05 },
    fire: { from: [2.4, 1.5, 4.6], to: [-3.2, 2.1, -0.6], fov: 52, push: 0.06 },
    book: { from: [0.95, 2.15, 1.0], to: [0, 1.15, 0.05], fov: 40, push: 0.05 },
    two: { from: [-3.0, 1.9, 2.7], to: [0.4, 1.35, 1.4], fov: 44, push: 0.04 },
    burn: { from: [0.8, 1.75, 1.0], to: [0, 1.15, 0.0], fov: 36, push: 0.08 },
    go: { from: [-1.5, 2.3, -0.6], to: [2.2, 1.5, 4.6], fov: 46, push: 0.04 },
  },
  beats: [
    { shot: 'down', act: 'down', for: 1.6 },
    { shot: 'lamp', who: LAMP, say: 'You fight like one of ours.' },
    { shot: 'you', who: YOU, say: 'What does the line mean?' },
    { shot: 'lamp', who: LAMP, say: 'It means lost.' },
    { shot: 'you', who: YOU, say: 'Who went to look?', gap: 1.3 },
    { shot: 'lamp', who: LAMP, say: 'I keep the lamp.' },
    { shot: 'you', who: YOU, say: 'That isn\'t what I asked.', gap: 0.6 },
    { shot: 'fire', act: 'fire', for: 1.9 },
    { shot: 'you', who: VEXIS, say: 'What have you found?' },
    { shot: 'book', who: YOU, say: 'Names. Four more with a line through them.', gap: 0.6 },
    { shot: 'you', who: VEXIS, say: 'Then nobody has gone for them. Bring it, and somebody will.' },
    { shot: 'lamp', who: LAMP, say: 'And whose will they be then?' },
    { shot: 'two', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    took: [
      { shot: 'book', act: 'take', for: 1.4 },
      { shot: 'you', who: YOU, say: 'Somebody is going to knock on those doors.' },
      { shot: 'lamp', who: LAMP, say: 'I know who.', gap: 0.7 },
      { shot: 'you', who: YOU, say: 'Take your lamp and go up. There is still a stair.' },
      { shot: 'lamp', who: LAMP, say: 'You are not supposed to let me.' },
      { shot: 'go', act: 'go', for: 2.8 },
    ],
    burned: [
      { shot: 'burn', act: 'burn', for: 2.4 },
      { shot: 'you', who: YOU, say: 'There was nothing in it. It burned.' },
      { shot: 'you', who: VEXIS, say: 'A pity.', gap: 0.7 },
      { shot: 'lamp', who: LAMP, say: 'He won\'t find them now. Neither will we.', gap: 0.6 },
      { shot: 'you', who: YOU, say: 'You weren\'t looking. Take your lamp and go up.' },
      { shot: 'go', act: 'go', for: 2.8 },
    ],
  },
};

/* SEVEN: at the gate, where she has come to stand watch. Its frame: her, +z toward you */
export const SEVEN = {
  at: { x: 3.4, z: 9.2, yaw: Math.PI }, near: 7,
  you: [0.2, null, 2.3, Math.PI], party: [[-1.8, null, 2.6], [2.0, null, 2.6], [0.8, null, 3.6]], out: [0.2, 3, Math.PI], gap: 0.45, her: [0, 0, 0.12],
  shots: {
    wide: { from: [4.6, 2.3, 3.8], to: [0, 1.5, 0.8], fov: 46, push: 0.07 },
    her: { from: [0.95, 2.2, 1.75], to: [0, 2.12, 0.05], fov: 36, push: 0.07 },
    you: { from: [-0.85, 1.95, 0.35], to: [0.2, 2.02, 2.25], fov: 38, push: 0.05 },
    two: { from: [3.9, 1.9, 1.15], to: [0, 1.7, 1.15], fov: 40, push: 0.05 },
    last: { from: [-2.6, 2.3, 4.9], to: [0.1, 1.5, 0], fov: 42, push: 0.05 },
  },
  open: [
    { shot: 'wide', for: 1.4 },
    { shot: 'her', who: ILSA, say: 'They are all inside.' },
    { shot: 'you', who: YOU, say: 'I heard.' },
    { shot: 'her', who: ILSA, say: 'There were eleven on the door. I keep counting them.' },
    { shot: 'you', who: YOU, say: 'Then count something else.', gap: 0.8 },
    { shot: 'two', who: ILSA, say: 'One. Two.', gap: 0.3 },
    { shot: 'two', who: YOU, say: 'Wait.', gap: 1.1 },
    { shot: 'two', who: ILSA, say: 'Three.', gap: 0.5 },
    { shot: 'you', who: YOU, say: 'Better.', gap: 0.6 },
  ],
  mid: {
    took: [
      { shot: 'her', who: ILSA, say: 'What is that?' },
      { shot: 'you', who: YOU, say: 'Some people nobody went back for.' },
      { shot: 'her', who: ILSA, say: 'Are we in it?', gap: 1.1 },
      { shot: 'you', who: YOU, say: 'You aren\'t.', gap: 0.9 },
    ],
    burned: [
      { shot: 'her', who: ILSA, say: 'There is ash on your hands.' },
      { shot: 'you', who: YOU, say: 'I let something burn.' },
      { shot: 'her', who: ILSA, say: 'Does he know?' },
      { shot: 'you', who: YOU, say: 'He knows I was slow.', gap: 0.9 },
    ],
  },
  close: [
    { shot: 'her', who: ILSA, say: 'He asked me to see that the bar was down. I said yes, Master.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'Watch the gate, Seven. I was never here.' },
    { shot: 'last', who: ILSA, say: 'You never are.', gap: 1.4 },
  ],
};

export const OTHER_MISSION = {
  id: OTHER_ID, title: 'THE OTHER DOOR', heroes: ['jedi'], story: 'crossed', order: 2, rank: 1, campaignOnly: true, routes: false,
  blurb: 'the night the temple falls, from underneath: an old gate to seal, and a book somebody left your name in',
  level: { name: 'CROSSED OUT — THE OTHER DOOR', sub: 'Under the temple, the night it falls', arena: 84, floor: 0x6e6262, fog: 0x3a3040, sky: 0x08070f, layout: 'archive', cut: OTHER_ID, waves: [], hazards: {} },
  start: P.start, kit: 2,
  objectives: [
    { kind: 'under', title: 'FIND THE OLD GATE', music: 'infiltrate', task: 'Go north, under the temple' },
    { kind: 'infiltrate', title: 'SEAL THE GATE', markName: 'SEAL', markDone: 'SET', time: 3.2, r: 2.4,
      doneLine: 'THE GATE IS SEALED', quiet: ['THE GATE IS SEALED', 'Nobody knows who set them.'],
      say: 'The Empire has men down here already. They don\'t know what they are standing on, and they don\'t know about you. Keep both.',
      task: 'Set the three seals without being seen',
      marks: P.seals.map(at => ({ at })),
      guards: [ { type: 'blaster', path: [[-22, -8], [-22, 9]] }, { type: 'blaster', path: [[22, 9], [22, -8]], pause: 2 }, { type: 'grunt', path: [[-11, -9.5], [9, -9.5]] }, { type: 'lancer', at: [0, 8.5], face: 0, sweep: 1.1, period: 7 } ],
      alarm: { group: { grunt: 2, blaster: 2 }, at: [[-27, 11], [27, 11]], line: 'They have seen you. Then none of them can go back up.', trickle: { every: 13, cap: 6, group: { grunt: 1, blaster: 1 } } } },
    { kind: 'daybook', title: 'THE LAST OF THE STACKS', music: 'calm', task: 'See who left a lamp lit' },
    { kind: 'duel', title: 'GET PAST THE LAMPLIGHTER', music: 'duel', task: 'Win the duel',
      foe: 'acolyte', name: LAMP, kicker: 'KEEPER OF THE LAST STACKS', line: 'Not yet.', hp: 3.4, dmg: 0.95, scale: 1.02, tint: 0xc89a4a, at: P.duel,
      duel: { block: 0.82, posture: 150, feint: 0.2, chain: 2, counter: 0.45 }, rage: 0.4, rageDuel: { chain: 3, counter: 0.5 }, yields: 'lamplight' },
    { kind: 'seven', title: 'GO BACK TO THE GATE', music: 'calm', task: 'Somebody has come to stand watch' },
  ],
  done: 'Three seals on the gate, and nobody who can say who set them.',
};
