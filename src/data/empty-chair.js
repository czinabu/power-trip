// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE EMPTY CHAIR: chapter 16 of CROSSED OUT (data/campaign-six.js), for a Six who went back (`wall: back`), and the last of them. Played by
// game/empty-chair.js on the floor of the Citadel, in the morning (world/arenas/recuts/empty-chair.js). The duel's twist is game/twists/chair.js.
//
// There is nobody in the chair, and something under it is whispering to anybody who would sit there. What it says is kind. It says it to the
// people of the Citadel, who get up and walk to it in their sleep; it says it to One, who only wants there to be enough hands; and it says it to
// Six. Then One is on the steps, and the chair is still there, and Six is asked what to do about it (`chair`).
//
// Neither answer is the good one. HOLD ON: they stay together, and nobody is lost, and it has somebody to talk to. LET GO: nobody
// sits over them again, and some of them won't get far. Must stay true: nobody finds out whose voice it is (that is Act IV's), or
// what became of Vexis (the Jedi's story says: data/choices.js 'vexis'); One is alive in both; and why One is One: there were two of them at
// the river, and he had two hands, and the lamp was in one of them.

import { CUT_SPOTS } from './recuts.js';

export const CHAIR_ID = 'empty-chair';
const P = CUT_SPOTS.chair, YOU = 'YOU', ONE = 'THE FIRST BLADE', VOICE = 'A VOICE';
const say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = {
  chains: 'LOOK AT THE CHAINS', floor: 'LOOK AT THE FLOOR',
  wake: 'THEY CAN HEAR IT · WAKE THEM', held: 'IT HAS ONE OF THEM · JUMP OVER THE RINGS', left: 'WOKEN',
};
/* THE OIL, as Sefa has it: what the lamp on the ship has left */
export const WORDS = {
  start: [say('SEFA', 'Six? It\'s Sefa. There\'s three quarters left.'), say(YOU, 'Good. Keep the wick down.')],
  chains: [say(YOU, 'They\'ve been cut. He\'s not here.')],
  floor: [say(YOU, 'There\'s nobody. Whatever happened, somebody has carried it out.')],
  hush: [say(VOICE, 'You have been on your feet for eight years. Sit down.'), say(YOU, 'Who\'s there?')],
  // what it says, each time more of them come · what each of them says when you wake them
  voice: [
    [say(VOICE, 'They aren\'t hurt. They\'re only tired of waiting.')],
    [say(VOICE, 'You could have all of them in one room, and shut the door.')],
    [say(VOICE, 'He would never listen to me. He used to sleep down there on the steps, sooner than sit.')],
  ],
  woken: ['I was asleep.', 'It knew my name.', 'It said that my mother was up here.', 'Where is everybody going?', 'Is he back?', 'It said that there was room.', 'I don\'t remember coming down.', 'Is it morning?', 'I could hear somebody crying.', 'Don\'t tell One.'],
  held: [say(YOU, 'It\'s got hold of that one!')],
  oil: [say('SEFA', 'It\'s half. Toma says to tell you it\'s half.')],
};
/* THE ONES WHO CAN HEAR IT. `waves`: how many come, and from which way · pace: m/s · r: how near wakes one · hold: s to get one off the
   steps · beat: s between what goes out from the chair while it has somebody */
export const WAKE = {
  waves: [['south'], ['west', 'east'], ['south', 'west', 'far'], ['east', 'far', 'west', 'south']], gap: 1.6, stagger: 2.2, pace: 1.75, r: 2.0, hold: 1.1, beat: 2.7, dmg: 7,
  ways: { south: [[1.4, 29.5], [1.2, 6], [0.8, -25.9]], far: [[-1.5, 29.5], [-1.2, 6], [-0.9, -25.9]], west: [[-29.5, -10], [-18, -10.4], [-5, -17], [-2.4, -25.9]], east: [[29.5, -12.4], [18, -12.4], [5, -17.4], [2.4, -25.9]] },
  after: [[-7.5, -20], [7.5, -20], [-9.5, -14], [9.5, -14], [-8.5, -8], [8.5, -8], [-10, 1], [10, 1], [-8.5, 14], [8, 5]],   // (where they go, once they are awake)
};
// what goes out over the floor from the chair: m/s, how far, how wide the band, and how high off the ground is over it
export const RING = { speed: 12.5, far: 34, w: 0.55, over: 0.55 };

/* THE FIRST BLADE, by the chair. Its frame: the foot of the steps, +z up them */
const FRAME = { x: 0, y: 0, z: P.foot, yaw: Math.PI };
export const MEET = {
  at: FRAME, you: [0, null, 0, 0], party: [[-3.4, null, -1.4], [3.4, null, -1.4], [0, null, -3.4]], out: [0, -1.2, 0], gap: 0.6,
  one: { from: [-6.4, 1.0], to: [-1.5, 3.1] },
  shots: {
    wide: { from: [4.4, 1.7, -5.4], to: [-0.4, 2.5, 5.2], fov: 52, push: 0.06 },
    one: { from: [0.85, 1.9, 0.35], to: [-1.5, 1.92, 3.1], fov: 40, push: 0.05 },
    you: { from: [-1.25, 2.0, 2.3], to: [0, 1.84, 0], fov: 38, push: 0.05 },
    side: { from: [-5.6, 1.9, -0.6], to: [-0.6, 1.7, 1.7], fov: 42, push: 0.05 },
    chair: { from: [1.7, 1.5, 1.2], to: [0, 3.5, 7.4], fov: 50, push: 0.09 },
  },
  beats: [
    { shot: 'wide', act: 'come', who: ONE, say: 'You left them on the field.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'With the lamp.' },
    { shot: 'one', who: ONE, say: 'It has been talking since he got up. Have you heard it?' },
    { shot: 'you', who: YOU, say: 'All the way in.' },
    { shot: 'one', who: ONE, say: 'It says that nobody need ever be left again.', gap: 1.0 },
    { shot: 'chair', who: ONE, say: 'There are sixty of us on this rock. The Jedi are on one side of it, and the Empire is on its way to the other. When nobody is sitting there, everybody is by themselves.' },
    { shot: 'you', who: YOU, say: 'He sat there. I was still by myself.' },
    { shot: 'one', who: ONE, say: 'He waited, Six. I would have knocked.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'I know. And at the river, you\'d have gone straight over, and got all of us across but the slow ones.' },
    { shot: 'side', who: ONE, say: 'Two was slow.', gap: 1.2 },
    { shot: 'you', who: YOU, say: 'You told us that you were carried.' },
    { shot: 'one', who: ONE, say: 'There were two of us, and he had two hands. The lamp was in one of them.', gap: 2.0 },
    { shot: 'side', who: YOU, say: 'One...' },
    { shot: 'one', who: ONE, say: 'I have thought about it every night since. If I sit in that, there will be enough hands.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'And if somebody wants to let go?' },
    { shot: 'one', act: 'draw', who: ONE, say: 'Then I shall hold on harder. Get out of the way.', gap: 0.6 },
  ],
};

/* WHAT IS SAID, each time One is got off it (game/twists/chair.js) · `missed`: when nobody comes */
export const ANSWERS = {
  off: [
    [say(ONE, 'It says that they\'ll be safe.'), say(YOU, 'It says that to everybody.')],
    [say(YOU, 'What does it want?'), say(ONE, 'Somebody to talk to. Is that so terrible?')],
    [say(ONE, 'I was so nearly not on my own.'), say(YOU, 'I know.')],
  ],
  missed: [say(VOICE, 'Good. Stay a little longer.')],
};

/* AND AFTER IT. The same frame */
const comm = (line, o) => ({ who: 'SEFA', say: line, ...o });
export const ASK = {
  choice: 'chair', ways: { strike: 'broke', spare: 'sat' },
  at: FRAME, you: [0.3, null, 0.9, 0], party: MEET.party, out: [0, -2.4, 0], gap: 0.6, one: [-1.7, 1.9, 0.9], seat: [0, 6.05], stand: [0, null, 4.6, 0], down: [0.4, null, -1.6, Math.PI], leave: [-6, -26], step: [-1.5, 2.95],
  shots: {
    wide: { from: [5.0, 2.2, -4.6], to: [-0.6, 2.0, 3.6], fov: 50, push: 0.06 },
    one: { from: [-0.75, 1.45, -0.5], to: [-1.7, 1.25, 1.9], fov: 40, push: 0.05 },
    you: { from: [-0.6, 1.75, 3.5], to: [0.3, 1.9, 0.9], fov: 38, push: 0.05 },
    chair: { from: [1.6, 1.6, 0.2], to: [0, 3.3, 7.4], fov: 46, push: 0.09 },
    close: { from: [-0.5, 1.95, 2.55], to: [0.3, 1.95, 0.9], fov: 36, push: 0.04 },
    sat: { from: [0.9, 2.3, 1.2], to: [0, 3.0, 6.6], fov: 44, push: 0.07 },
    satclose: { from: [-0.7, 3.2, 3.6], to: [0, 3.15, 6.1], fov: 36, push: 0.05 },
    hall: { from: [3.4, 4.2, 6.2], to: [-1.8, 1.0, -6], fov: 58, push: 0.05 },
    far: { from: [0, 1.9, -13.5], to: [0, 3.4, 7.4], fov: 40, push: 0.1 },
    before: { from: [2.7, 2.4, 1.6], to: [-0.1, 2.9, 6.2], fov: 50, push: 0.04 },
    down: { from: [-1.6, 1.7, -4.0], to: [0.1, 1.8, -0.4], fov: 44, push: 0.05 },
    onestand: { from: [1.5, 1.8, -1.5], to: [-1.7, 1.9, 1.9], fov: 40, push: 0.05 },
    mask: { from: [-0.4, 1.35, 1.3], to: [-1.5, 0.75, 2.75], fov: 38, push: 0.09 },
    going: { from: [1.4, 1.7, 2.6], to: [-2.6, 1.3, -14], fov: 48, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'one', who: ONE, say: 'Go on, then. One of us has to.', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'Did he ever tell you that it talked?' },
    { shot: 'one', who: ONE, say: 'He never told me why he slept on the steps. I thought that he was being modest.', gap: 1.4 },
    { shot: 'chair', who: VOICE, say: 'You kept the lamp lit. Nobody ever thanked you for it.', gap: 0.9 },
    { shot: 'close', who: YOU, say: 'Who are you?' },
    { shot: 'chair', who: VOICE, say: 'Somebody else who was left.', gap: 1.6 },
    { shot: 'one', who: ONE, say: 'What did it say to you?' },
    { shot: 'you', who: YOU, say: 'That it was left as well.' },
    { shot: 'one', who: ONE, say: 'It told me that it never would.', gap: 1.6 },
    { shot: 'chair', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    sat: [
      { shot: 'you', who: YOU, say: 'If it\'s going to talk to somebody, it can talk to me.', gap: 0.7 },
      { shot: 'before', act: 'up', for: 1.5 },
      { shot: 'sat', act: 'sit', for: 2.2 },
      { shot: 'satclose', who: VOICE, say: 'There you are.', gap: 1.6 },
      { shot: 'hall', act: 'kneel', for: 2.4 },
      { shot: 'hall', who: ONE, say: 'There isn\'t one of them who is frightened. I have never seen that before.', gap: 0.7 },
      { shot: 'satclose', who: YOU, say: 'Get up, One. Nobody waits any more. If somebody\'s at a door, you open it.' },
      { shot: 'hall', who: ONE, say: 'And if somebody wants to go out of it?', gap: 1.2 },
      { shot: 'satclose', who: YOU, say: 'Then I want to be told.', gap: 1.4 },
      { shot: 'sat', ...comm('Six? There\'s still a bit left.', { gap: 0.6 }) },
      { shot: 'satclose', who: YOU, say: 'Leave it lit, Sefa. I\'m sending somebody down for you.' },
      { shot: 'satclose', ...comm('You said that you\'d come.', { gap: 1.6 }) },
      { shot: 'satclose', who: YOU, say: 'Somebody\'s coming.', gap: 1.4 },
      { shot: 'far', for: 3.4 },
    ],
    broke: [
      { shot: 'you', who: YOU, say: 'Everybody says that, the first night.', gap: 0.8 },
      { shot: 'before', act: 'up', for: 1.0 },
      { shot: 'before', who: VOICE, say: 'Then they will all be alone.', gap: 0.2 },
      { shot: 'before', act: 'cut', for: 2.6 },
      { shot: 'onestand', act: 'stood', who: ONE, say: 'Do you know what you\'ve done? None of them has ever been anywhere without being sent.' },
      { shot: 'down', act: 'down', who: YOU, say: 'I know. Nor have I.', gap: 0.8 },
      { shot: 'onestand', who: ONE, say: 'Some of them won\'t get as far as the next world.' },
      { shot: 'down', who: YOU, say: 'No.', gap: 1.4 },
      { shot: 'onestand', who: ONE, say: 'Then what do I tell them?' },
      { shot: 'down', who: YOU, say: 'That nobody\'s coming. And that there\'ll be a lamp in a window, somewhere on a road, and the door won\'t be locked.', gap: 1.0 },
      { shot: 'going', act: 'leave', for: 2.6 },
      { shot: 'down', who: YOU, say: 'What\'s your name?', gap: 1.4 },
      { shot: 'onestand', who: ONE, say: 'I would have to think.', gap: 1.0 },
      { shot: 'mask', act: 'mask', for: 2.6 },
      { shot: 'down', ...comm('Six? It\'s nearly gone.', { gap: 0.6 }) },
      { shot: 'down', who: YOU, say: 'I\'m coming down.', gap: 1.6 },
      { shot: 'far', for: 2.8 },
    ],
  },
};

export const CHAIR_MISSION = {
  id: CHAIR_ID, title: 'THE EMPTY CHAIR', heroes: ['jedi'], story: 'crossed', order: 16, rank: 3, campaignOnly: true, routes: false,
  blurb: 'nobody is sitting in it, and it is whispering',
  level: { name: 'CROSSED OUT — THE EMPTY CHAIR', sub: 'The Citadel, Exegol. The storm has stopped.', arena: 64, floor: 0x3b3f4a, fog: 0x2a3448, sky: 0x0e1420, layout: 'sith', cut: CHAIR_ID, finds: false, waves: [], hazards: {} },
  start: P.start, kit: 7,
  objectives: [
    { kind: 'chairhall', title: 'NOBODY THERE', music: 'calm', task: 'See what is left of last night' },
    { kind: 'chairwake', start: [0, -12, 0], title: 'THEY CAN HEAR IT', music: 'defend', task: 'They are walking to it in their sleep. Wake them before they get there' },
    { kind: 'duel', start: [0, P.foot + 1.2, Math.PI], title: 'KEEP ONE OUT OF IT', music: 'duel', task: 'Every time One goes to sit in it, get One off',
      foe: 'acolyte', name: ONE, form: 'djemso', kicker: 'THE OLDEST OF HIS STUDENTS', line: 'Somebody has to, Six. It may as well be somebody who has practised.', hp: 4.4, dmg: 1.12, scale: 1.08, tint: 0xd8cfc0, at: [0, P.foot - 1.8],
      duel: { block: 0.86, posture: 190, feint: 0.3, chain: 3, counter: 0.55 }, rage: 0.4, rageDuel: { chain: 4, counter: 0.62 }, yields: 'chairask',
      twist: { kind: 'chair', seat: P.seat, foot: P.foot, marks: [0.78, 0.54, 0.28], speed: 4.6, catch: 2.1, near: 4.2, secs: 17, beat: [2.6, 2.1, 1.75], dmg: 10, open: [2.6, 4.2], mend: 0.05, named: 'ONE WANTS THE CHAIR', kicker: 'THE EMPTY CHAIR', line: { jedi: 'Jump what comes out of it, go up the steps, and get One off.' } } },
  ],
  done: 'The storm has stopped, and it is quiet under the floor.',
};
