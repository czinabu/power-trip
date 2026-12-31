// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE THIRTIETH NIGHT: chapter 11 of CROSSED OUT (data/campaign-six.js), and the middle of it. Played by game/thirtieth-night.js in two
// places on one ground (world/arenas/farmhouse.js with `later`): the cell under the academy (world/arenas/vael-cell.js), and the farmhouse
// of The Lamp, eight years on.
//
// Here it is said at last who hid Six, and why he didn't come back: fourteen more children and men behind them. It is his to say, and he
// doesn't ask for anything. What Vexis did is not said by anybody. It is on the outside of the wall, too high for a child: twenty-seven
// marks, from the third night to the thirtieth. Neither of the two makes up for the other, and nobody in here may say that one does.
//
// Must agree: the names lost from the daybook are four and Six's (data/other-door.js), so ten of the fifteen lived; Vael is alive and in
// chains when it ends (data/last-ship.js on, the Jedi's story); nobody says he or she of Six or of a child. Neither answer is marked good.
// x runs to your left as you face the window, z toward the gate.

import { FARM, HOUSE, U } from '../world/arenas/farmhouse.js';
import { CELL } from '../world/arenas/vael-cell.js';

export const THIRTY_ID = 'thirtieth-night';
const VEXIS = 'DARTH VEXIS', YOU = 'YOU', VAEL = 'MASTER VAEL';
const say = (who, line, o) => ({ who, say: line, ...o });
const comm = (line) => say(VEXIS, line, { from: 'comm' });

export const HUD = {
  lamp: 'LIGHT THE LAMP', cup: 'TAKE HIM SOME WATER', sit: 'SIT DOWN', guard: 'NOBODY COMES IN', last: 'LISTEN',
  door: 'GO UP TO THE HOUSE', force: 'OPEN THE DOOR', relight: 'LIGHT THE LAMP', wall: 'LOOK AT THE WALL', round: 'GO ROUND THE BACK', count: 'COUNT THEM',
};
export const WORDS = {
  start: [comm('He will not eat, and he will not sleep. Sit with him, Six. I have to tell the Empire something, and I would like it to be the same thing twice.')],
  lamp: [say(VAEL, 'You lit that before you looked at me.'), say(YOU, 'It has to be lit before it\'s dark.'), say(VAEL, 'Yes. I told you that.')],
  cup: [say(VAEL, 'Thank you.')],
  dark: [say(VAEL, 'That isn\'t him. He\'d have knocked.')],
  over: [say(VAEL, 'That\'s all of them.'), say(YOU, 'You can hear that?'), say(VAEL, 'You learn to, on a road, with children.'), comm('Six? The lights went out.'), say(YOU, 'They came for him. The Empire did.'), comm('Without asking me. That is new.'),
    say(YOU, 'I\'m going out for a while.'), comm('It is dark.'), say(YOU, 'I know. I\'ll take a lamp.')],
  road: [say(YOU, 'I thought that it was bigger.')],
  inside: [say(YOU, 'He left it on the table. Nobody has been here since.')],
  relight: [say(YOU, 'There\'s always a little left at the bottom.')],
  wall: [say(YOU, 'Thirty. The last one is crooked. I\'d stopped looking.'), say(YOU, 'I know what\'s on this side.')],
  counts: [[say(YOU, 'They\'re high up. I couldn\'t have reached that. I was twelve.')], [say(YOU, 'Fives. He counts in fives, like me.'), say(YOU, 'I started on the first night. This starts later.')], [say(YOU, 'Twenty-five. Twenty-six.'), say(YOU, 'Twenty-seven.')]],
};
// the two cards over the black
export const WHERE = { road: ['THE FARMHOUSE', 'EIGHT YEARS LATER'], secs: 2.8 };

/* THE CELL: what there is to do, one after another ({ at, r, kind, what, time, hud, act, say }) */
const L = CELL.lamp, J = CELL.jug, C = CELL.crate;
export const WATCH = [
  { at: [L[0] + 0.2, L[2] + 1.0], r: 1.4, kind: 'hold', what: 'lightlamp', time: 1.7, hud: HUD.lamp, act: 'lit', say: WORDS.lamp },
  { at: [J[0] - 0.9, J[2] - 0.3], r: 1.4, kind: 'call', what: 'fillcup', hud: HUD.cup, act: 'cup' },
  { at: [CELL.bench.x + 0.3, CELL.bench.z + 1.35], r: 1.3, kind: 'call', what: 'givecup', hud: HUD.cup, act: 'give', say: WORDS.cup },
  { at: [C.x + 0.6, C.z + 0.9], r: 1.6, kind: 'call', what: 'sitwith', hud: HUD.sit, act: 'sit' },
];

/* NOBODY COMES IN: the lights are out, and he can hear which door it is before you can see it. left is yours, with the cell behind you */
export const GUARD = { from: { left: CELL.ends - 0.9, right: -CELL.ends + 0.9 }, lead: 1.5, first: 3.2,   // · s between his word and the door · before the first
  waves: [
    { call: 'Left.', left: { grunt: 2 } },
    { call: 'Right. Two, and one behind them.', right: { grunt: 2, blaster: 1 } },
    { call: 'Left again. He\'s heavier.', left: { lancer: 1, grunt: 1 } },
    { call: 'Both doors. I\'m sorry.', left: { grunt: 2 }, right: { grunt: 1, blaster: 1 } },
  ] };

/* THE FARMHOUSE */
const mk = [FARM.marks.x, FARM.marks.y, -(HOUSE.hz + 0.32) * U];
export const MARKS = mk;
export const STEPS = {
  road: { from: [FARM.door.x, 20.5, Math.PI], door: [FARM.door.x, FARM.hz + 1.7], r: 1.6 },
  down: [0.72 * U, FARM.table.h, 0.2 * U],   // (where he put the lamp, that night: data/the-lamp.js thirty.down)
  lamp: { at: [2.55, 0.35], r: 1.7 }, wall: { at: [FARM.chalk.x + 0.3, -FARM.hz + 1.1], r: 1.9 },
  round: [mk[0], mk[2] - 1.5],
  counts: [{ x: mk[0] + 1.4, from: 0, to: 10 }, { x: mk[0] - 0.2, from: 10, to: 20 }, { x: mk[0] - 1.4, from: 20, to: 27 }], time: 2.6, off: 0.95,
};

/* THE TWO OF THEM, sat down with the lamp between them. No frame of its own: it is where it is */
export const TELLS = {
  you: [C.x, null, C.z, -2.42], out: [C.x + 0.7, C.z + 0.9, -2.4], gap: 0.6,
  shots: {
    wide: { from: [3.3, 2.3, -20.4], to: [-0.4, 1.15, -24.4], fov: 50, push: 0.06 },
    vael: { from: [0.35, 1.7, -23.75], to: [-1.3, 1.55, -25.3], fov: 34, push: 0.07 },
    close: { from: [-0.35, 1.68, -24.3], to: [-1.3, 1.6, -25.3], fov: 34, push: 0.05 },
    you: { from: [-0.75, 1.7, -24.75], to: [0.72, 1.62, -23.05], fov: 34, push: 0.06 },
    lamp: { from: [0.0, 1.35, -23.8], to: [0.95, 0.98, -25.2], fov: 36, push: 0.06 },
    two: { from: [3.45, 1.55, -24.6], to: [-0.4, 1.3, -24.2], fov: 46, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'you', ...say(YOU, 'You said that somebody would come.') },
    { shot: 'vael', ...say(VAEL, 'You had hold of my sleeve. I said it so that you would let go.', { gap: 0.9 }) },
    { shot: 'you', ...say(YOU, 'Were you going to?') },
    { shot: 'vael', ...say(VAEL, 'There were fifteen of you. There were men behind us who could follow fifteen, and not one. So it was one house, and one child, and then the next house.') },
    { shot: 'vael', ...say(VAEL, 'I meant to be back in ten nights. On the tenth night I was carrying two of them through a river.') },
    { shot: 'you', ...say(YOU, 'And the eleventh?') },
    { shot: 'close', ...say(VAEL, 'There was a reason on the eleventh. I have all of them by heart. They\'re good reasons.', { gap: 1.0 }) },
    { shot: 'two', ...say(YOU, 'How many lived?') },
    { shot: 'two', ...say(VAEL, 'Ten. You\'ve read the other five.', { gap: 1.1 }) },
    { shot: 'you', ...say(YOU, 'You wrote "lost". You didn\'t know that. You didn\'t come and look.') },
    { shot: 'vael', ...say(VAEL, 'I did. Three years late. I got as far as the yard.', { gap: 0.8 }) },
    { shot: 'you', ...say(YOU, 'And you didn\'t come in?') },
    { shot: 'close', ...say(VAEL, 'I came at it from the back, across the fields. I saw the wall first.', { gap: 0.7 }) },
    { shot: 'you', ...say(YOU, 'I know what\'s on the wall. I wrote it.') },
    { shot: 'close', ...say(VAEL, 'That\'s the inside.', { gap: 1.4 }) },
    { shot: 'lamp', for: 1.5 },
    { shot: 'vael', ...say(VAEL, 'I won\'t tell you what it means. I\'ve no right to tell you anything about who came. But go and look at it.') },
    { shot: 'you', ...say(YOU, 'Is this so that I\'ll open the door?') },
    { shot: 'close', ...say(VAEL, 'No. I\'d only like one of us to have told you.', { gap: 1.0 }) },
    { shot: 'lamp', act: 'dark', for: 1.8 },
  ],
};

/* THE OUTSIDE OF THE WALL, and what you do about it. The answer is given with your hands (ui/two-ways.js): a press goes back, F held walks away */
const gate = [FARM.door.x, FARM.gate - 1.6];
export const WALL = {
  choice: 'wall', ways: { strike: 'back', spare: 'away' },
  you: [mk[0] + 0.5, null, mk[2] - 2.1, 0], out: [mk[0] + 0.5, mk[2] - 2.4, 0], gap: 0.6, gate: [gate[0], null, gate[1], 0], sill: [FARM.lamp[0] - 0.5, FARM.lamp[1] + 0.02, FARM.lamp[2]],
  shots: {
    wide: { from: [2.7, 2.0, -12.6], to: [-1.9, 1.75, -6.9], fov: 46, push: 0.07 },
    marks: { from: [0.3, 1.75, -9.2], to: [-2.3, 2.45, -6.7], fov: 44, push: 0.08 },
    you: { from: [0.2, 2.1, -7.55], to: [-1.5, 2.3, -8.75], fov: 38, push: 0.05 },
    side: { from: [1.1, 1.75, -8.0], to: [-1.5, 2.0, -8.7], fov: 38, push: 0.05 },
    road: { from: [gate[0] - 1.5, 1.75, gate[1] + 2.6], to: [gate[0] + 0.7, 1.85, gate[1]], fov: 44, push: 0.05 },
    house: { from: [gate[0] + 2.2, 1.6, gate[1] - 4.6], to: [FARM.lamp[0], 1.7, FARM.hz], fov: 36, push: 0.09 },
    gone: { from: [1.8, 1.7, 11.5], to: [gate[0], 1.3, gate[1] + 2], fov: 44, push: 0.04 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'marks', ...say(YOU, 'Something moved, out by the gate. That was the third night. I said that it was nobody.', { gap: 1.0 }) },
    { shot: 'you', ...say(YOU, 'I had the last of the bread on the eighth.', { gap: 0.9 }) },
    { shot: 'marks', ...say(YOU, 'That one. He was standing here.', { gap: 1.3 }) },
    { shot: 'side', ...comm('Six? You have been gone a long time.', ) },
    { shot: 'you', ...comm('I have put the lamp in the window, so that you can see the house.'), gap: 1.6 },
    { shot: 'side', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    back: [
      { shot: 'you', ...say(YOU, 'I can see it from here.', { gap: 0.8 }) },
      { shot: 'side', ...comm('Did you find what you went for?') },
      { shot: 'you', ...say(YOU, 'Yes.', { gap: 1.4 }) },
      { shot: 'side', ...comm('Then come home, and walk slowly. The road is bad.', { gap: 0.8 }) },
      { shot: 'road', act: 'gate', for: 1.6 },
      { shot: 'road', ...say(YOU, 'Bex. Ivo. Rua. Toma. Wen. Sefa. Dov. Harl. Ona.', { gap: 0.9 }) },
      { shot: 'road', ...say(YOU, 'He won\'t make them wait. Not while I\'m in the house.', { gap: 1.6 }) },
      { shot: 'house', act: 'out', for: 2.6 },
    ],
    away: [
      { shot: 'you', ...say(YOU, 'You can take it out of the window.', { gap: 1.2 }) },
      { shot: 'side', ...comm('Is something the matter?') },
      { shot: 'you', ...say(YOU, 'Twenty-seven.', { gap: 2.0 }) },
      { shot: 'side', ...comm('Six. Let me explain it to you.', { gap: 0.9 }) },
      { shot: 'house', act: 'sill', for: 1.4 },
      { shot: 'house', ...comm('Six?', { gap: 1.2 }) },
      { shot: 'road', act: 'gate', for: 1.6 },
      { shot: 'road', ...say(YOU, 'Somebody will come for them. This time it\'ll be me.', { gap: 1.2 }) },
      { shot: 'gone', act: 'go', for: 3.0 },
    ],
  },
};

export const THIRTY_MISSION = {
  id: THIRTY_ID, title: 'THE THIRTIETH NIGHT', heroes: ['jedi'], story: 'crossed', order: 11, rank: 2, campaignOnly: true, routes: false,
  blurb: 'you sit up with Master Vael, and he tells you to go and look at the outside of a wall',
  level: { name: 'CROSSED OUT — THE THIRTIETH NIGHT', sub: 'A cell, a lamp, and an old man', arena: 56, floor: 0x5c5a40, fog: 0x2c4258, sky: 0x203a60, layout: 'farmhouse', later: true, waves: [], hazards: {}, quiet: true, bare: true, story: true, finds: false },
  start: [0, -17, Math.PI], kit: 6,
  objectives: [
    { kind: 'sitwith', start: [0, -17, Math.PI], title: 'SIT UP WITH HIM', music: 'calm', task: 'Light the lamp, take him some water, and sit down' },
    { kind: 'guardhim', start: [0, -17.4, 0], title: 'NOBODY COMES IN', music: 'battle', task: 'They have come for him in the dark. He can hear them' },
    { kind: 'farmdoor', start: STEPS.road.from, title: 'THE FARMHOUSE', music: 'calm', task: 'Go in' },
    { kind: 'farmwall', start: [mk[0], mk[2] - 5, 0], title: 'THE OUTSIDE OF THE WALL', music: 'calm', task: 'Go round the back, and count' },
  ],
  done: 'Thirty on the inside. Twenty-seven on the outside.',
};
