// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KEEPER: chapter 8 of CROSSED OUT (data/campaign-six.js). The next evening at the Quiet House (data/quiet-house.js), with its gate torn
// open. Played by game/keeper.js on the same ground, near dark (data/recuts.js 'keeper'); the duel's twist is game/twists/stillness.js.
//
// The Keeper gave the order to sit still while the village knocked, and she is the only one there who still hears it. She takes up the blade
// she put away eight years ago and offers an end to it: if she wins, the gate is mended and the three go back down. She never strikes first.
// She is beaten by somebody who can stand still and listen, because then she has to listen too.
//
// She was asked once before. Eight years ago a Jedi came up the hill in the dark with fifteen children and asked the House to keep one of
// them. She said no, and he said that he would find an empty house. Nobody here says who he was, or which child, and Vexis does not answer
// when he is told. He may only go quiet. Six is never he or she.
//
// Then the Empire comes, and the House stands in its own gate. It costs them the House, and it costs the nine children the only place that
// nobody had ever found. Both are true, and nobody may say that one of them pays for the other.

import { CUT_SPOTS } from './recuts.js';

export const KEEPER_ID = 'keeper';
const P = CUT_SPOTS.house, VEXIS = 'DARTH VEXIS', YOU = 'YOU', MIREN = 'MIREN', KEEPER = 'THE KEEPER', OLLA = 'OLLA', BRANT = 'BRANT', PIP = 'PIP';
const say = (who, line, o) => ({ who, say: line, ...o });

export const KEEPER_FIGHTS = { name: KEEPER, role: 'elder', aide: true, mum: true, hero: 'jedi', cast: KEEPER, stance: 'soresu', blade: 0x8fe8b0, heroScale: 1.06, model: 'acolyte', color: 0xcfc8b6, eye: 0x8fe8b0, cloth: 0x857c6c, joins: { at: 2, from: [-1.5, -8.6] } };

/* THE HANDS on the gate's two leaves, and whoever they belong to. `at`: where you stand to look, `who`: where they stand */
export const HANDS = [
  { id: 'olla', at: [-1.0, -10.9], stand: [-3.4, -12.6], lines: [say(OLLA, 'That\'s me. The big one is Joren. We did it side by side, so they\'d know that there were two of us.')] },
  { id: 'brant', at: [1.0, -10.9], stand: [3.6, -12.8], lines: [say(BRANT, 'You can see who was carrying somebody. They\'ve only the one hand.')] },
  { id: 'pip', at: [0.1, -12.6], stand: [0.9, -14.6], lines: [say(PIP, 'That one\'s mine. And that\'s Nan. Hers is low down because she was sitting by then.')] },
];
/* THE GATE: who comes up the hill for the three of them, and when the House puts its hands up */
export const STAND = {
  waves: [{ grunt: 4, blaster: 1 }, { grunt: 4, blaster: 2, lancer: 1 }, { grunt: 5, blaster: 2, lancer: 2 }], gap: 4, left: 2,
  push: { wave: 2, after: 5, wait: 12, hold: 0.9, range: 17, dmg: 9, knock: 17 },   // with the last of them (counted from 0), s in · s until they do it without you · m · what it does
};
export const HUD = { hands: 'LOOK AT THE HANDS', ring: 'SHE IS WAITING IN THE RING', gate: 'HOLD THE GATE', push: 'THEY HAVE THEIR HANDS UP', still: 'STAND STILL AND LISTEN' };
export const WORDS = {
  start: [say(MIREN, 'She wants you in the ring. She said there was no hurry. She said to read the gate first.')],
  ring: [say(YOU, 'Forty-three.')],
  stand: [say(KEEPER, 'I will take the left. I used to be quite good on the left.'), say(YOU, 'How long ago?'), say(KEEPER, 'Do not ask me that now.')],
  more: [say(OLLA, 'Those are the same ones. Those are the ones who came in the winter.')],
  hands: [say(MIREN, 'Keeper. What do we do?'), say(KEEPER, 'What you like. I am not going to tell anybody to sit down.')],
  pushed: [say(MIREN, 'Oh.')],
};

/* IN THE RING. Its frame: the middle of it, +z back toward the gate */
const R = { x: P.ring[0], y: P.top, z: P.ring[1], yaw: 0 };
export const TERMS = {
  at: R, you: [0.2, null, 2.3, Math.PI], party: [[2.6, null, 3], [-2.6, null, 3], [0, null, 4.4]], out: [0.2, 3.6, Math.PI], gap: 0.5, keeper: [0, -1.9, 0], miren: [-5.4, -1.2, 1.3],
  three: [[8.6, 6.6], [10.0, 6.9], [9.3, 5.9]],
  shots: {
    wide: { from: [6.2, 2.4, 6.0], to: [0, 1.5, -0.2], fov: 46, push: 0.06 },
    her: { from: [1.0, 2.15, 1.0], to: [0, 2.0, -1.9], fov: 34, push: 0.06 },
    you: { from: [-0.95, 2.1, -0.7], to: [0.2, 1.95, 2.3], fov: 36, push: 0.05 },
    hilt: { from: [1.7, 1.75, -0.1], to: [0.1, 1.35, -1.9], fov: 38, push: 0.06 },
    three: { from: [4.4, 2.3, 3.0], to: [9.4, 1.35, 6.5], fov: 36, push: 0.05 },
    two: { from: [4.9, 1.9, 0.6], to: [0, 1.65, 0.2], fov: 42, push: 0.06 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'her', who: KEEPER, say: 'Did you read it?' },
    { shot: 'you', who: YOU, say: 'They wanted you to know how many there were.' },
    { shot: 'her', who: KEEPER, say: 'I knew how many there were.', gap: 1.0 },
    { shot: 'hilt', who: KEEPER, say: 'I wore this every day until eight years ago. Then I put it on a shelf, because there was always somebody on the other end of it.' },
    { shot: 'you', who: YOU, say: 'There was somebody on the other end of the door.' },
    { shot: 'her', who: KEEPER, say: 'Yes.', gap: 1.1 },
    { shot: 'three', who: KEEPER, say: 'There are thirty of us. If those three stay, they are followed here, and then there are none of us.' },
    { shot: 'her', who: KEEPER, say: 'So, an end to it. If you go down, the gate is mended tonight, and they are asked to leave. If I do, it stays as you left it.', gap: 0.5 },
    { shot: 'you', who: YOU, say: 'You don\'t want to win.' },
    { shot: 'her', who: KEEPER, say: 'I want it to be quiet.', gap: 1.0 },
    { shot: 'two', who: KEEPER, say: 'I will not come to you. I never strike first. It is the one thing that I have left.', gap: 0.8 },
  ],
};
/* ON HER KNEES, where the duel left her. The same frame */
export const KNEES = {
  at: R, you: [0.25, null, 1.95, Math.PI], party: [[2.4, null, 2.6], [-2.4, null, 2.6], [0, null, 3.8]], out: [0.6, 4.4, 0], gap: 0.55, keeper: [0, 0, 0], risen: [-0.5, 0.1], miren: [4.6, 8.4], go: [6.5, 9.0],
  shots: {
    wide: { from: [4.3, 1.9, 5.0], to: [0, 1.4, -0.4], fov: 46, push: 0.06 },
    her: { from: [0.95, 1.6, 1.4], to: [0, 1.24, 0], fov: 36, push: 0.06 },
    near: { from: [0.6, 1.5, 1.15], to: [0, 1.28, 0], fov: 30, push: 0.09 },
    you: { from: [-0.9, 1.3, 0.1], to: [0.25, 1.95, 2.0], fov: 40, push: 0.05 },
    two: { from: [3.9, 1.6, 1.1], to: [0.1, 1.4, 0.9], fov: 42, push: 0.05 },
    blade: { from: [-2.6, 1.7, 0.7], to: [0.2, 1.5, 1.3], fov: 42, push: 0.06 },
    miren: { from: [2.2, 2.2, 5.2], to: [4.6, 1.8, 8.2], fov: 42, push: 0.05 },
    up: { from: [1.4, 2.1, 1.7], to: [-0.5, 2.0, 0.1], fov: 36, push: 0.05 },
    upyou: { from: [-1.6, 2.15, -0.8], to: [0.25, 1.95, 1.95], fov: 40, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'her', who: KEEPER, say: 'It has not stopped.' },
    { shot: 'you', who: YOU, say: 'No.' },
    { shot: 'her', who: KEEPER, say: 'I thought that it might, if somebody beat me.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'Why did you tell them to sit?' },
    { shot: 'her', who: KEEPER, say: 'Because I had said it before. It is easier the second time.', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'When was the first?' },
    { shot: 'two', who: KEEPER, say: 'Eight years ago. A Jedi came up the hill in the dark. He had left fifteen children at the hedge.' },
    { shot: 'near', who: KEEPER, say: 'He didn\'t ask us to take them all. He asked for one. About twelve years old. He couldn\'t get that one any further, he said.', gap: 1.4 },
    { shot: 'you', who: YOU, say: 'What did you say?' },
    { shot: 'near', who: KEEPER, say: 'That we do not take sides. He was very polite about it. He said that he would find an empty house.', gap: 1.8 },
    { shot: 'you', who: YOU, say: 'Which house?', gap: 0.7 },
    { shot: 'near', who: KEEPER, say: 'I didn\'t ask. I sat, and I listened to them going down the hill. One of them was counting the others. Over and over, to be sure.', gap: 2.2 },
    { shot: 'two', who: KEEPER, say: 'Well. You have a blade, and I have not slept since the winter. Go on.', gap: 0.6 },
    { shot: 'blade', act: 'ask', ask: 'lowerblade' },
    { shot: 'blade', act: 'lower', for: 1.5 },
    { shot: 'you', who: YOU, say: 'No. You don\'t get to sleep yet.' },
    { shot: 'her', who: KEEPER, say: 'What else is there?' },
    { shot: 'you', who: YOU, say: 'There is a gate that doesn\'t shut.', gap: 1.0 },
    { shot: 'miren', act: 'lights', who: MIREN, say: 'Keeper. There are lights on the road. A lot of them.', gap: 0.8 },
    { shot: 'up', act: 'up', for: 1.4 },
    { shot: 'up', who: KEEPER, say: 'Then somebody had better go and stand in it.', gap: 0.5 },
    { shot: 'upyou', act: 'go', who: YOU, say: 'I\'ll take the side that you don\'t want.', gap: 0.8 },
  ],
};
/* AND AFTER IT, in the gateway. Its frame: the middle of the gate, +z out onto the path */
export const AFTER = {
  at: { x: P.gate[0], y: P.top, z: P.gate[1], yaw: 0 }, you: [0.1, null, 2.5, Math.PI], party: [[2.8, null, 4.2], [-2.6, null, 3.8], [0.4, null, 5]], out: [0.1, 3.8, Math.PI], gap: 0.6,
  keeper: [2.0, 1.0, -0.25], miren: [-0.7, 0.1, 0.3], olla: [3.7, 1.9, -1.9], brant: [-2.9, -2.4], pip: [-2.0, -2.9], folk: [[-4.0, -3.4], [3.4, -3.2], [2.3, -4.4], [-3.0, -5.0], [4.6, -4.4]],
  shots: {
    wide: { from: [-4.6, 2.3, 6.4], to: [0.4, 1.4, 0.2], fov: 48, push: 0.06 },
    miren: { from: [0.85, 2.15, 2.7], to: [-0.65, 1.95, 0.1], fov: 36, push: 0.05 },
    you: { from: [0.75, 2.1, 0.35], to: [0.05, 1.95, 2.5], fov: 40, push: 0.05 },
    in: { from: [1.0, 2.4, 2.1], to: [-1.3, 1.3, -3.6], fov: 46, push: 0.06 },
    her: { from: [1.25, 1.5, 3.0], to: [2.0, 1.14, 1.0], fov: 36, push: 0.06 },
    olla: { from: [1.0, 1.95, 4.3], to: [2.9, 1.5, 1.4], fov: 42, push: 0.05 },
    out: { from: [0.75, 2.7, -4.0], to: [0.2, 1.5, 3.0], fov: 50, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 2.0 },
    { shot: 'miren', who: MIREN, say: 'They know where we are now.' },
    { shot: 'you', who: YOU, say: 'Yes.' },
    { shot: 'miren', who: MIREN, say: 'Then we have to go. All thirty. Nobody here has ever packed anything.', gap: 0.9 },
    { shot: 'miren', who: MIREN, say: 'I was going to ask her, you know. This morning. About your nine. I think that she would have had them.' },
    { shot: 'you', who: YOU, say: 'For a day.' },
    { shot: 'miren', who: MIREN, say: 'For as long as they liked. Nobody had ever found it. I\'m not angry. I only think that you should know what it was.', gap: 1.6 },
    { shot: 'you', who: YOU, say: 'Would you shut the gate again?', gap: 0.6 },
    { shot: 'in', for: 1.6 },
    { shot: 'miren', who: MIREN, say: 'No.', gap: 1.0 },
    { shot: 'her', who: KEEPER, say: 'Listen.' },
    { shot: 'you', who: YOU, say: 'I can\'t hear anything.' },
    { shot: 'her', who: KEEPER, say: 'No.', gap: 0.8 },
    { shot: 'her', act: 'sleep', for: 2.6 },
    { shot: 'olla', who: OLLA, say: 'Leave her be. I\'ll do the gate. I know what knocking sounds like.', gap: 1.2 },
    { shot: 'out', who: VEXIS, say: 'It has gone quiet, Six. Did she say anything to you?' },
    { shot: 'you', who: YOU, say: 'She said that a Jedi came here once, in the dark. With fifteen children.', gap: 2.8 },
    { shot: 'you', who: VEXIS, say: 'Come home. It is late.', gap: 1.8 },
  ],
};

export const KEEPER_MISSION = {
  id: KEEPER_ID, title: 'THE KEEPER', heroes: ['jedi'], story: 'crossed', order: 8, rank: 2, campaignOnly: true, routes: false,
  blurb: 'a duel with somebody who will not strike first, and a gate that does not shut',
  level: { name: 'CROSSED OUT — THE KEEPER', sub: 'The high cedars, Thane. The next evening, and the light is going.', arena: 96, floor: 0x7a7c62, fog: 0xa89a9c, sky: 0x4a5a80, layout: 'holdfast', cut: KEEPER_ID, waves: [], hazards: {} },
  start: [0.6, -8.4, Math.PI], kit: 6, guests: [KEEPER_FIGHTS],
  objectives: [
    { kind: 'keeperhands', title: 'READ THE GATE', music: 'calm', task: 'Look at the hands, then go to the ring' },
    { kind: 'duel', start: [P.ring[0], P.ring[1] + 4.2, Math.PI], title: 'FIGHT THE KEEPER', music: 'duel', task: 'Stand still, and wait for the knocking',
      say: 'She was the best guard of her generation, Six. You will not get through it. Let her listen.',
      enter: 'She puts her foot where the raked lines meet, and waits.',
      foe: 'acolyte', name: KEEPER, form: 'soresu', kicker: 'OF THE HOUSE THAT TAKES NO SIDE', line: 'Whenever you like. I have nowhere to be.', hp: 3.2, dmg: 0.95, scale: 1.06, tint: 0xcfc8b6, at: [P.ring[0], P.ring[1] - 2.4],
      duel: { block: 0.86, posture: 170, feint: 0.05, chain: 2, counter: 0.6 }, rage: 0.35, rageDuel: { chain: 3, counter: 0.65 }, yields: 'keeperknees',
      twist: { kind: 'stillness', need: [3.2, 4.2, 3.4], stir: 0.2, ward: 0.16, rageWard: 0.4, tell: 1.2, open: 3.6, gate: P.gate, named: 'SHE WILL NOT STRIKE FIRST', kicker: 'THE KEEPER', line: { jedi: 'Stand still, and she has to listen. When it knocks, she is open.' } } },
    { kind: 'keeperstand', start: [1.6, -7.4, 0], title: 'STAND IN THE GATE', music: 'battle', task: 'Hold the gate with the Keeper' },
  ],
  done: 'She slept for two days. Nobody knocked.',
};
