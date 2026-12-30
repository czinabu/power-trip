// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAMP: the prologue of CROSSED OUT, the story from the Sith side (played by game/the-lamp.js in world/arenas/farmhouse.js).
//
// The night the temple burned, a Jedi put a child in an empty farmhouse, with a lamp for the window and a promise that somebody
// would come. You are the child. There is nobody to fight: you light the lamp, mark the wall and go to sleep, and you do it again.
//
// NIGHTS is the whole of it, in order. A night is
//   n        which one it is (and how many strokes are on the wall at the end of it) · where: the words over the black before it
//   scene    a scene in your hands it begins with, `after` one it ends with (SCENES below)
//   count    instead of a night: strokes going up on the wall from the first number to the second, with what you said on the way
//   lit      the lamp is burning already · glow: how high it burns when it does · gate: somebody is standing at the gate
//   steps    what there is to do, one after another: { at (SPOTS), kind 'call' | 'hold', what (data/handwork.js), time, hud, act, say }
//            wait: s before it is asked of you · act: game/the-lamp.js ACTS, as it is done · from: ...and one as it is first asked of you
// x runs to the left as you face the window, y up, z toward it. Edit the words freely.
//
// WHAT THE PLAYER ISN'T TOLD HERE, and mustn't be: who the Jedi was, and that whoever comes on the thirtieth night has stood at
// that gate since the third. It is there to be seen (gate: true), and he knows how many nights without looking round at the wall.

import { FARM, HOUSE, U } from '../world/arenas/farmhouse.js';

const HERO = 'YOU', JEDI = 'A JEDI', HIM = 'THE STRANGER';
const by = (who) => (say, o) => ({ who, say, ...o }), you = by(HERO), jedi = by(JEDI), him = by(HIM);
export const LAMP_WHO = { jedi: JEDI, him: HIM };

export const LAMP_ID = 'the-lamp';
export const LAMP_CFG = { out: 0.9, up: 1.3, card: 2.6, gap: 0.45, near: 1.5, pace: 0.62, light: { color: 0xffb060, I: 17, reach: 18 }, moon: { color: 0x86a8e0, I: 15 }, end: 4.6 };

// where you stand to do each thing: [x, z], and how near is near enough (m)
export const SPOTS = {
  lamp: { at: [FARM.lamp[0], FARM.lamp[2] - 1.15], r: 1.5, eye: [FARM.lamp[0] - 0.05, FARM.lamp[1] + 0.3, FARM.lamp[2] - 0.1] },
  wall: { at: [FARM.chalk.x + 0.3, -FARM.hz + 0.95], r: 1.9, eye: [FARM.chalk.x + 0.4, 1.7, -FARM.hz] },
  bed: { at: [FARM.bed.x - 1.35, FARM.bed.z + 0.5], r: 1.5, eye: [FARM.bed.x, 0.8, FARM.bed.z] },
};
const LIGHT = { at: 'lamp', kind: 'hold', what: 'lightlamp', time: 1.7, hud: 'LIGHT THE LAMP', act: 'lit' };
const MARK = { at: 'wall', kind: 'hold', what: 'markwall', time: 0.9, hud: 'MARK THE WALL', act: 'marked' };
const SLEEP = { at: 'bed', kind: 'call', what: 'gosleep', hud: 'GO TO SLEEP', act: 'sleep' };
const s = (step, o) => ({ ...step, ...o });

export const NIGHTS = [
  { n: 1, where: ['EIGHT YEARS AGO', 'THE NIGHT THE TEMPLE BURNED'], scene: 'lamp-left', from: [2.6, 3.2, 0],
    steps: [LIGHT, s(MARK, { say: [you('One.')] }), SLEEP] },
  { n: 3, where: ['THE THIRD NIGHT'], gate: true,
    steps: [LIGHT, MARK, { at: 'lamp', kind: 'call', what: 'lookout', hud: 'SOMETHING MOVED OUTSIDE', from: 'steps', wait: 1.4, act: 'look', scene: 'lamp-look' }, SLEEP] },
  { count: [3, 11], say: [you('Five. It rained.'), you('Eight. I had the last of the bread.')] },
  { n: 12, where: ['THE TWELFTH NIGHT'], lit: true,
    steps: [MARK, { at: 'lamp', kind: 'hold', what: 'coverlamp', time: 4.2, hud: 'COVER THE LAMP', from: 'patrol', act: 'covered', say: [you('They were looking for somebody. It wasn\'t for me.')] }, SLEEP] },
  { count: [12, 28], say: [you('Fifteen. Sixteen.'), you('Twenty-two. I stopped saying it out loud.')] },
  { n: 29, where: ['THE TWENTY-NINTH NIGHT'], glow: 0.45,
    steps: [s(LIGHT, { say: [you('That\'s the bottom of the oil.')] }), MARK, s(SLEEP, { say: [you('Nobody is coming.')] })] },
  { n: 30, where: ['THE THIRTIETH NIGHT'], steps: [s(LIGHT, { act: 'dies' }), s(LIGHT, { act: 'dead', time: 2.4, hud: 'LIGHT THE LAMP AGAIN', say: [you('Please.')] })], after: 'lamp-thirty' },
];
export const LAMP_HUD = 'KEEP THE LAMP LIT';
export const LAMP_TITLE = ['CROSSED OUT', 'To be continued'];

// (x and z in the house's own plan, HOUSE in world/arenas/farmhouse.js, laid out on the ground by fit(); heights are what they are.
// A grown face is about 2.35 up and Six's 1.95; sat down, his is 1.9 and theirs 1.6)
const spot = (p) => p.length === 2 ? [p[0] * U, p[1] * U] : [p[0] * U, p[1], p[2] * U, ...p.slice(3)];
const fit = (S) => ({ ...S, you: spot(S.you), out: [S.out[0] * U, S.out[1] * U, S.out[2]], shots: Object.fromEntries(Object.entries(S.shots).map(([k, s]) => [k, { ...s, from: spot(s.from), to: spot(s.to) }])), ...(S.marks ? { marks: Object.fromEntries(Object.entries(S.marks).map(([k, p]) => [k, spot(p)])) } : {}) });
export const LAMP_SCENES = {
  /* THE JEDI, going. He is in a hurry and he says so; what he doesn't say is who will come */
  left: fit({
    you: [2.3, null, 2.6, -Math.PI / 2], out: [2.1, 2.6, 0], gap: 0.45,
    marks: { him: [0.9, 2.6], way: [-1.4, 2.9], door: [HOUSE.door.x, 3.9], out: [HOUSE.door.x, 6.4], away: [HOUSE.door.x - 0.4, 11] }, pace: 2.3,
    shots: {
      wide: { from: [-3.4, 2.6, -2.2], to: [1.6, 1.5, 2.9], fov: 44, push: 0.08 },
      him: { from: [2.8, 1.9, 1.4], to: [0.95, 2.25, 2.6], fov: 36, push: 0.05 },
      you: { from: [0.45, 2.2, 1.2], to: [2.25, 1.88, 2.6], fov: 34, push: 0.06 },
      lamp: { from: [3.7, 2.0, 2.9], to: [2.4, 1.3, 4.35], fov: 40, push: 0.06 },
      door: { from: [3.4, 2.1, 1.3], to: [-2.6, 1.6, 4.2], fov: 40, push: 0.05 },
    },
    beats: [
      { shot: 'wide', for: 1.6 },
      jedi('You will be safe here. Nobody has lived in this house for years.', { shot: 'him' }),
      jedi('Keep this in the window, and light it when it gets dark.', { shot: 'lamp', act: 'lamp' }),
      you('Who is it for?', { shot: 'you' }),
      jedi('Somebody will come for you. They will look for the light.', { shot: 'him' }),
      you('Will it be you?', { shot: 'you', gap: 0.9 }),
      jedi('Somebody will come.', { shot: 'him', gap: 0.6 }),
      { shot: 'door', act: 'go', for: 4.2 },
      { shot: 'you', act: 'gone', for: 1.8 },
    ],
  }),
  /* THE THIRD NIGHT, out of the window */
  look: fit({
    you: [2.4, null, 3.6, 0], out: [2.3, 3.2, Math.PI], gap: 0.4,
    shots: { out: { from: [1.9, 1.95, 4.05], to: [3.85, 1.6, 15], fov: 30, push: 0.02 }, you: { from: [3.3, 2.0, 4.6], to: [2.4, 1.9, 3.6], fov: 40, push: 0.05 } },
    beats: [ you('Hello?', { shot: 'you', gap: 0.7 }), { shot: 'out', for: 3.4 }, you('Nobody.', { shot: 'you', gap: 0.6 }) ],
  }),
  /* THE THIRTIETH NIGHT. He takes the lamp out of the window and puts it on the table: nobody else is coming. And he takes the chair
     with its back to the wall you wrote on */
  thirty: fit({
    you: [1.7, null, 3.1, -1.1], out: [1.6, 2.4, Math.PI], gap: 0.55,
    marks: { door: [HOUSE.door.x, 5.7], in: [-2.9, 3.0], near: [0.3, 3.3], lamp: [1.5, 3.85], aside: [3.4, 3.0], byTable: [1.3, 2.1], down: [0.72, 0.2] }, seat: 0, yourSeat: 1, pace: 1.6,
    shots: {
      dark: { from: [-1.8, 2.0, -2.6], to: [1.4, 1.4, 3.2], fov: 42, push: 0.06 },
      door: { from: [-2.3, 1.7, -0.6], to: [-3.35, 1.8, 5.0], fov: 40, push: 0.08 },
      you: { from: [-0.3, 2.0, 4.2], to: [1.7, 1.88, 3.05], fov: 34, push: 0.06 },
      stand: { from: [0.9, 1.6, 1.2], to: [-2.9, 2.4, 3.0], fov: 34, push: 0.06 },
      lamp: { from: [2.6, 2.0, 1.4], to: [1.95, 1.75, 4.1], fov: 40, push: 0.08 },
      table: { from: [3.7, 2.1, 0.6], to: [-0.2, 1.35, 0.1], fov: 44, push: 0.06 },
      wall: { from: [1.1, 1.95, 2.2], to: [-0.9, 1.7, -1.9], fov: 42, push: 0.07 },   // (him, and what is behind him)
      his: { from: [0.45, 1.8, 0.95], to: [-0.2, 1.95, -1.0], fov: 32, push: 0.08 },
      mine: { from: [-1.0, 1.7, -0.6], to: [-0.2, 1.68, 1.2], fov: 34, push: 0.08 },
    },
    beats: [
      { shot: 'dark', for: 1.8 },
      { shot: 'dark', act: 'steps', for: 1.6 },
      { shot: 'door', act: 'open', for: 2.8 },
      you('Are you the one who was coming?', { shot: 'you' }),
      him('No.', { shot: 'stand', act: 'in', gap: 1.0 }),
      him('But I saw your light.', { shot: 'stand', gap: 0.5 }),
      you('It went out.', { shot: 'you', gap: 0.6 }),
      { shot: 'lamp', act: 'tolamp', for: 1.6 },
      him('There is always a little left at the bottom. You have to hold on to it.', { shot: 'lamp', act: 'relight', gap: 0.7 }),
      him('Sit, if you like. It is your house.', { shot: 'table', act: 'sit' }),
      { shot: 'table', ask: 'sitdown' }, { shot: 'table', act: 'both', for: 1.0 },
      him('Thirty nights is a long time to look after a lamp.', { shot: 'wall', gap: 0.7 }),
      you('How do you know it was thirty?', { shot: 'mine', gap: 0.7 }),
      him('It is written on your wall.', { shot: 'wall', gap: 0.9 }),
      you('He said somebody would come.', { shot: 'mine' }),
      him('Did he say who?', { shot: 'his' }),
      you('No.', { shot: 'mine', gap: 0.5 }),
      him('No. They never do.', { shot: 'his', gap: 0.9 }),
      him('What is your name?', { shot: 'his', gap: 0.5 }),
      { shot: 'mine', ask: 'tellname' },
      { shot: 'mine', act: 'black', for: 0.5 },
    ],
  }),
};

export const LAMP_MISSION = {
  id: LAMP_ID, title: 'THE LAMP', heroes: ['jedi'], story: 'crossed', order: 0, rank: 1,
  campaignOnly: true, onPage: true, open: true, tale: true, alone: true,   // (a story of its own on the Missions page, open to everybody: no medals, no foes, no arcade, never in a party)
  blurb: 'the night the temple burned, a Jedi left a child in an empty farmhouse and said that somebody would come. You are the child',
  level: { name: 'CROSSED OUT — AN EMPTY FARMHOUSE', sub: 'Keep the lamp lit', arena: 56, floor: 0x5c5a40, fog: 0x2c4258, sky: 0x203a60, layout: 'farmhouse', waves: [], hazards: {}, quiet: true, bare: true, story: true, as: 'six' },
  start: [2.6, 3.2, 0], kit: 0, routes: false,
  objectives: [{ kind: 'lamp', title: LAMP_HUD, music: 'calm', task: 'Light the lamp, mark the wall, and wait' }],
  done: 'Thirty nights.',
};
