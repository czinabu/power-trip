// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARDEN'S CLERK: chapter 5 of CROSSED OUT (data/campaign-six.js). Tessaril, months before the Jedi's story empties it. Children go
// missing off it and none of them come to Vexis, and he wants whoever is that good at it. It is a clerk: he writes the ones who have gone
// down as in, and had soup, and they leave by the drain. Played by game/wardens-clerk.js on its own ground
// (world/arenas/recuts/wardens-clerk.js; the places are CUT_SPOTS.clerk).
//
// The story has three people in it who could go and don't. Sera Quill could walk out of an open door and stays, for two children who are not
// where the sheet says. The clerk stays at his desk until it kills him. And Six was sent to bring somebody home who has not asked.
// What must stay true for the Jedi's story (data/campaign-jedi.js `lothal`): Sera is still in her cell afterwards, the Warden is alive and
// was never seen, and the Empire has not heard of Six. Nobody is he or she who is Six, or one of the children.

import { CUT_SPOTS } from './recuts.js';

export const CLERK_ID = 'wardens-clerk';
const P = CUT_SPOTS.clerk, VEXIS = 'DARTH VEXIS', YOU = 'YOU', CLERK = 'THE CLERK', SERA = 'SERA QUILL', CHILD = 'A CHILD', TURNKEY = 'THE TURNKEY';
const say = (who, line, o) => ({ who, say: line, ...o });

/* THE COUNT. Five doors to look in at. The sheet by every one of them says the same thing (P.doors: [side, z]) */
export const SHEET = (n) => 'CELL ' + n + ' · IN · HAD SOUP';
export const DOORS = [
  { lines: [say('CELL TWO', 'You are not the soup.')] },
  { empty: true },
  { lines: [say('CELL SIX', 'Is it the count? He never looks in. He asks if we are all here, and we say yes.')] },
  { empty: true },
  { empty: true },
];
// (the empty ones, in whatever order you come to them)
export const EMPTY = [
  [say(YOU, 'In, it says. Had soup. There is nobody here.')],
  [say(YOU, 'Another one. The bowl has never been used.')],
  [say(YOU, 'Three gone, and all three had soup.'), say(VEXIS, 'Somebody in there is very bad at counting. Or very good.')],
];
export const HUD = { count: 'LOOKED IN', sera: 'SOMEBODY IN THE LAST CELL', desk: 'THE LIGHT IS ON IN THE OFFICE' };
export const WORDS = {
  start: [say(VEXIS, 'Eleven children this year, and not one of them came to me. Look in the cells.')],
  sera: [say(SERA, 'You walk too quietly to be the soup.')],
  after: [say(VEXIS, 'That one saw your face.'), say(YOU, 'I know.')],
  child: [say(CHILD, 'We are in. We had soup.'), say(YOU, 'I can see that. Keep going.')],
};

/* THE LAST CELL. Its frame: the bars, +z out into the row, toward you */
export const CELL = {
  at: { x: P.sera[0] * P.row, z: P.sera[1], yaw: -P.sera[0] * Math.PI / 2 }, near: 3.2,
  you: [0.1, null, 1.45, Math.PI], party: [[-1.9, null, 2.2], [1.9, null, 2.2], [0, null, 3.6]], out: [0, 2.6, 0], gap: 0.5, her: [0, null, -1.0],
  shots: {
    wide: { from: [3.4, 2.2, 5.2], to: [0, 1.5, 0], fov: 44, push: 0.06 },
    her: { from: [0.24, 2.16, 0.42], to: [0, 2.12, -1.0], fov: 48, push: 0.03 },
    you: { from: [-0.24, 2.02, -0.5], to: [0.1, 2.0, 1.45], fov: 40, push: 0.03 },
    two: { from: [3.3, 1.9, 1.7], to: [0, 1.7, 0.3], fov: 42, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.3 },
    { shot: 'you', who: YOU, say: 'Three of your neighbours are gone.' },
    { shot: 'her', who: SERA, say: 'They were here at supper. It is written down.' },
    { shot: 'you', who: YOU, say: 'You are a Jedi.' },
    { shot: 'her', who: SERA, say: 'I was. Now I am Ten. And you are?' },
    { shot: 'you', who: YOU, say: 'Six.' },
    { shot: 'her', who: SERA, say: 'Six is two doors down. She snores.', gap: 0.8 },
    { shot: 'two', who: YOU, say: 'I could open this.' },
    { shot: 'two', who: SERA, say: 'I know. Please don\'t.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'Why not?' },
    { shot: 'her', who: SERA, say: 'If I am gone in the morning, they turn out every cell to see who else is. There are two small ones going tonight.' },
    { shot: 'you', who: YOU, say: 'So you stay in there. For them.' },
    { shot: 'her', who: SERA, say: 'It is only a door.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'Nobody is coming for you. You know that.' },
    { shot: 'her', who: SERA, say: 'They might. I don\'t hold them to it.', gap: 1.3 },
    { shot: 'you', who: YOU, say: 'I would.', gap: 0.9 },
    { shot: 'her', who: SERA, say: 'There are three grates in the yard. They only open from out there, and he can\'t lift them.' },
    { shot: 'you', who: YOU, say: 'Why would you tell me?' },
    { shot: 'her', who: SERA, say: 'You looked in the cells. Nobody looks in the cells.', gap: 1.0 },
  ],
};

/* THE DESK, and whoever is behind it. Its frame: the desk, +z toward you and the door. The answer is given with your hands: a press drags
   him out, F held leaves him (ui/two-ways.js) */
export const DESK = {
  at: { x: P.desk[0], z: P.desk[1], yaw: 0 }, h: 1.08, near: 3.4, choice: 'clerk', ways: { strike: 'dragged', spare: 'left' },
  you: [0.15, null, 1.75, Math.PI], party: [[-2.2, null, 2.2], [2.3, null, 2.2], [0.5, null, 3.4]], out: [0.1, 3, 0], gap: 0.45,
  him: [0, null, -1.1], stool: 0.56, risen: [2.15, null, 0.35], door: [1.2, null, 8.2],
  shots: {
    wide: { from: [3.4, 2.5, 3.9], to: [-0.1, 1.3, 0], fov: 46, push: 0.08 },
    him: { from: [0.45, 1.85, 0.95], to: [0, 1.58, -1.1], fov: 36, push: 0.06 },
    you: { from: [-0.95, 1.7, -1.35], to: [0.15, 2.0, 1.75], fov: 38, push: 0.05 },
    page: { from: [0.2, 2.15, 0.55], to: [0.02, 1.08, -0.35], fov: 40, push: 0.06 },
    two: { from: [-3.3, 1.9, 1.1], to: [0, 1.5, 0.3], fov: 44, push: 0.05 },
    up: { from: [0.55, 2.0, 2.9], to: [2.05, 1.85, 0.3], fov: 40, push: 0.05 },
    go: { from: [-1.5, 2.2, -1.9], to: [0.7, 1.5, 4], fov: 46, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.4 },
    { shot: 'him', who: CLERK, say: 'One moment. I have forty to put to bed.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'Three of your cells are empty.' },
    { shot: 'him', who: CLERK, say: 'They are in. They had soup. It says so here.' },
    { shot: 'you', who: YOU, say: 'How many have you written that for?' },
    { shot: 'him', who: CLERK, say: 'Eleven. Thirteen, if somebody has seen to the grates.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'Where do they go?' },
    { shot: 'him', who: CLERK, say: 'I never asked. If I knew, I could be made to say.' },
    { shot: 'you', who: VEXIS, say: 'That is the one. Bring him to me, Six.' },
    { shot: 'two', who: YOU, say: 'Somebody wants to meet you. You would be safe there.' },
    { shot: 'him', who: CLERK, say: 'And who does the count tomorrow?' },
    { shot: 'you', who: YOU, say: 'Somebody else.' },
    { shot: 'him', who: CLERK, say: 'Somebody who can count.', gap: 1.1 },
    { shot: 'you', who: YOU, say: 'They will find you out. There is a man lying in your yard.' },
    { shot: 'him', who: CLERK, say: 'He is in. I expect he had soup.', gap: 0.9 },
    { shot: 'him', who: CLERK, say: 'Leave me at my desk. Please. I am asking you.' },
    { shot: 'two', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    dragged: [
      { shot: 'you', who: YOU, say: 'Get up.' },
      { shot: 'him', who: CLERK, say: 'There are twenty-six still in there.' },
      { shot: 'you', who: YOU, say: 'I was sent for one.' },
      { shot: 'him', who: CLERK, say: 'Then let me finish the line.', gap: 0.4 },
      { shot: 'page', act: 'write', for: 2.6 },
      { shot: 'up', act: 'take', who: YOU, say: 'What did you put?' },
      { shot: 'up', who: CLERK, say: 'That I am in. It should hold until the soup comes round.', gap: 0.7 },
      { shot: 'go', act: 'go', for: 1.4 },
      { shot: 'go', who: VEXIS, say: 'Well done. We have books of our own that need a careful hand.', gap: 1.3 },
    ],
    left: [
      { shot: 'you', who: YOU, say: 'Write it neatly, then.' },
      { shot: 'him', who: CLERK, say: 'I always do.', gap: 0.6 },
      { shot: 'you', who: VEXIS, say: 'Six. Is he with you?' },
      { shot: 'you', who: YOU, say: 'He would rather stay.', gap: 0.5 },
      { shot: 'you', who: VEXIS, say: 'I did not send you to ask him.', gap: 1.4 },
      { shot: 'him', who: CLERK, say: 'I need a name. Whoever is in here tonight has to go on the sheet.' },
      { shot: 'you', who: YOU, say: 'Put me down as lost.', gap: 1.0 },
      { shot: 'him', who: CLERK, say: 'I don\'t have a column for that.', gap: 0.5 },
      { shot: 'page', act: 'write', for: 2.6 },
      { shot: 'him', who: CLERK, say: 'There. You are in.', gap: 1.5 },
    ],
  },
};

export const CLERK_MISSION = {
  id: CLERK_ID, title: 'THE WARDEN\'S CLERK', heroes: ['jedi'], story: 'crossed', order: 5, rank: 2, campaignOnly: true, routes: false,
  blurb: 'a prison where the sheets say everybody is in, and some of the cells are empty',
  level: { name: 'CROSSED OUT — THE WARDEN\'S CLERK', sub: 'The pens, Tessaril. After supper.', arena: 84, floor: 0x606a84, fog: 0x3c4870, sky: 0x141c48, layout: 'pens', cut: CLERK_ID, waves: [], hazards: {} },
  start: P.start, kit: 5,
  objectives: [
    { kind: 'clerkcount', title: 'DO THE COUNT AGAIN', music: 'infiltrate', task: 'Look in at the cells' },
    { kind: 'infiltrate', start: [0, 12.4, Math.PI], title: 'OPEN THE GRATES', markName: 'GRATE', markDone: 'OPEN', time: 3, r: 2.6,
      doneLine: 'THE WAY OUT IS OPEN', quiet: ['THE WAY OUT IS OPEN', 'Nobody saw who did it.'],
      say: 'She has told you how to meet whoever it is. So do it. The guards out there must not see you, Six, and nor must their Warden.',
      task: 'Lift the three grates without being seen',
      marks: P.grates.map(at => ({ at })),
      guards: [ { type: 'blaster', path: [[-12.5, 6.5], [-12.5, -9.5]] }, { type: 'blaster', path: [[12.5, -11], [12.5, 6]], pause: 2 }, { type: 'grunt', path: [[2, -12.8], [-14, -12.8]] }, { type: 'lancer', at: [22.5, -10.5], face: -0.5, sweep: 0.9, period: 8 } ],
      lights: [ { from: [0, 13, -17], c: [0, -2.5], a: [15, 5], period: 21, r: 3 } ],
      alarm: { group: { grunt: 2, blaster: 2 }, at: [[-23, -13], [23, 7]], line: 'They have seen you. Then none of them can be left to say so.', trickle: { every: 13, cap: 6, group: { grunt: 1, blaster: 1 } } } },
    { kind: 'duel', start: [0, 5.5, Math.PI], title: 'STOP THE TURNKEY', music: 'duel', task: 'Win the duel',
      say: 'One of them has been counting the bowls. That one has seen your face.',
      enter: 'Somebody has come out to look at the grates.',
      foe: 'duelist', name: TURNKEY, kicker: 'WHO WASHES THE BOWLS', line: 'Three bowls came back clean tonight. Nobody in here leaves soup.', hp: 3.0, dmg: 0.95, scale: 1.06, tint: 0xd89a3a, at: P.duel,
      duel: { block: 0.78, posture: 150, feint: 0.2, chain: 3, counter: 0.4 }, rage: 0.4, rageDuel: { chain: 4, counter: 0.5 } },
    { kind: 'clerkdesk', start: [0, -4, Math.PI], title: 'MEET WHOEVER WRITES IT DOWN', music: 'calm', task: 'There is a light on in the office' },
  ],
  done: 'Everybody is in, and everybody had soup.',
};
