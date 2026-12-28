// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAVI'S FAMILY. Tavi has always hummed a tune with no end to it (you hear about it as you tie the braid: data/tavi-scenes.js). One
// night it comes out of the call stone, sung by somebody, with the end. In order:
//
//   the tune     a day at Tavi's post (data/tavi-scenes.js `tune`): Tavi asks you to come
//   this         a hill farm in the forest of Thane, played like any side mission (data/side-quests.js) on ground of its own
//                (data/recuts.js 'tavi-home'). On no list: it starts at Tavi's post, alone, and Tavi always comes
//   HOME_DOOR    the door, once the Collector is beaten: a scene in your hands (game/tavi-home.js)
//   the answer   the next day at Tavi's post (data/tavi-scenes.js `answer`), and a transmitter that stays there
//
// Edit the words freely.

import { CUT_SPOTS as AT } from './recuts.js';

const TAVI = 'TAVI', SORREL = 'SORREL WREN', JOSS = 'JOSS WREN';
export const HOME_ID = 'side:tavi-home';
const H = AT.home;

export const TAVI_HOME = {
  slug: 'tavi-home', title: 'THE REST OF THE TUNE', place: 'A HILL FARM ON THANE', threat: 3, rank: 0, squad: 0, after: 'trial-knight', from: 'holdfast', family: true, voice: TAVI,
  blurb: 'follow the song Tavi has always known to whoever is singing it',
  ask: 'Somebody on Thane sings the same song on the open channel every night. Tavi knows it, and has never known why.',
  start: H.start,
  take: [
    { i: 1, title: 'SILENCE THE MASTS', postName: 'MAST', doneLine: 'ONE SONG LEFT', doneSub: 'It comes from the house at the top of the hill.', time: 6, start: undefined,
      posts: [ { at: H.masts[0], guards: { grunt: 2, blaster: 1 } }, { at: H.masts[1], guards: { grunt: 2, blaster: 1, lancer: 1 } }, { at: H.masts[2], guards: { grunt: 2, officer: 1, blaster: 1 } } ],
      trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [0.5, Math.PI - 0.5],
      say: 'Three masts, all playing it at once, so nobody can tell which house it comes from. Somebody built that on purpose. Help me turn them off.',
      task: 'Take the three masts' },
    { i: 0, title: 'HOLD THE FARMYARD', start: [0, -11, Math.PI], at: H.yard, y: H.tops[1], r: 6, time: 45, cap: 7, overrun: 'RETAKE THE YARD', unguarded: 'YARD UNGUARDED',
      doneLine: 'THE YARD HOLDS', doneSub: 'Behind the door, somebody has stopped singing.',
      from: [0.4, Math.PI - 0.4], lanes: [[1.35, 1.8], [2.5, 2.9], [0.25, 0.65]],
      say: 'They won\'t open the door. They think we are with the hunters. And here come the hunters.',
      task: 'Hold the yard in front of the house' },
    { i: 2, title: 'FACE THE COLLECTOR', start: [0, -20, 0], at: [0, -17.5], tavi: 'home', twist: undefined,
      foe: 'acolyte', name: 'THE COLLECTOR', kicker: 'HE TOOK TAVI FIRST', hp: 3.4, dmg: 1.05, scale: undefined, tint: undefined,
      duel: { posture: 125, feint: 0.35, chain: 3, counter: 0.4 },
      line: 'Eight years I let her sing. You would be surprised who comes to it.',
      say: 'I was too small to know anything. I know that voice.',
      task: 'Win the duel',
      trickle: undefined, doneLine: 'NOBODY IS LISTENING NOW', doneSub: 'The door opens.' },
  ],
  done: 'There was more of the name after all.',
  choice: { title: 'WHERE TAVI BELONGS', lines: ['She has put out a plate for me. There were only two, so Joss is eating out of the pan.', 'I don\'t know if I\'m supposed to stay. Am I?'],
    options: [ { key: 'theirs', side: 'light', label: 'THAT IS YOURS TO CHOOSE', line: 'Tavi stays for supper, and is waiting at the ship before you are.' },
               { key: 'order', side: 'dark', label: 'THE ORDER NEEDS YOU', line: 'Tavi comes when you say. And looks back, the whole way down the hill.' } ] },
};

// what is said on the hill, by whom. start: as you land · mast: as each of the first two goes quiet · hold: through the door, a little way in
export const HOME_WORDS = {
  start: [[TAVI, 'It\'s louder here. Can you hear it?'], ['YOU', 'I hear it. Stay close.']],
  mast: [[[TAVI, 'That one was only a recording. She sounds tired on it.']], [[TAVI, 'I know what comes next. I always stop there. She doesn\'t.']]],
  hold: [[JOSS, 'Go away! You\'ve had everything we\'ve got!'], [TAVI, 'We\'re not with them! ...I wouldn\'t believe me either.']],
};
export const HOME_HUM = { every: [9, 13], first: 3, far: 46 };   // s between one time through and the next, off the mast that still plays · m it carries

/* THE DOOR. Sorrel stands at the middle of the frame, in the doorway, +z out into the yard. `then`: how it goes on, by whether Tavi is a
   Knight yet, and so has settled what to call you (data/tavi-scenes.js knight). `up`: a lens on Tavi's face goes up as Tavi does. close: where Tavi goes to, and beside: where they turn round · by: where you are for the hand on the shoulder */
const s = (who) => (say, o) => ({ who, say, ...o }), tavi = s(TAVI), sorrel = s(SORREL), joss = s(JOSS);
export const HOME_DOOR = {
  at: [H.door[0], H.door[1], 0], tavi: [0, 2.5], joss: [-1.35, 0.35], close: [0.09, 0.4], beside: [0.62, 0.32], by: [-0.5, 3.02, Math.PI - 0.6],
  squad: [[-5.0, 6.5], [5.0, 6.5], [-6.4, 7.6], [6.4, 7.6]],
  you: [1.5, null, 3.6, Math.PI + 0.35], party: [[2.6, null, 4.2]], out: [1.2, 5.0, Math.PI], gap: 0.5,
  shots: {
    wide: { from: [-4.6, 1.9, 6.6], to: [0, 1.5, 0.8], fov: 42, push: 0.07 },
    joss: { from: [-0.35, 2.15, 2.0], to: [-1.35, 2.06, 0.35], fov: 36, push: 0.05 },
    tavi: { from: [-0.8, 2.2, 1.05], to: [0.03, 2.08, 2.5], fov: 36, push: 0.06, up: 1 },
    her: { from: [0.8, 2.2, 1.5], to: [0, 2.12, 0], fov: 36, push: 0.07 },
    hand: { from: [-2.1, 2.1, 1.35], to: [0.15, 1.88, 2.95], fov: 46, push: 0.06 },
    both: { from: [2.4, 1.9, 1.3], to: [0, 1.75, 0.3], fov: 40, push: 0.08 },
    pair: { from: [1.0, 2.1, 3.3], to: [0.3, 1.92, 0.15], fov: 34, push: 0.06 },
    you: { from: [0.55, 2.05, 1.15], to: [-0.5, 2.2, 3.0], fov: 38, push: 0.05 },
    end: { from: [-3.4, 1.7, 5.4], to: [0, 1.5, 0.6], fov: 42, push: -0.08 },
  },
  beats: [
    { shot: 'wide', act: 'open', for: 1.0 }, { act: 'first', for: 1.9 },
    joss('That\'s far enough. Beating him doesn\'t make you friends.', { shot: 'joss', act: 'out' }),
    { shot: 'tavi', act: 'hum', for: 3.7 },
    tavi('That\'s as far as I ever get.', { gap: 0.7 }),
    { shot: 'her', act: 'answer', for: 3.4 },
    sorrel('...Tavi?', { gap: 0.9 }),
    tavi('Just Tavi. There isn\'t any more of it.', { shot: 'tavi', gap: 0.5 }),   // (data/tavi-meet.js ramp)
    sorrel('Yes, there is. It\'s Wren. You are Tavi Wren.', { shot: 'her', gap: 1.0 }),
    { shot: 'hand', act: 'stuck', for: 0.9 }, { ask: 'goon' }, { act: 'nudge', for: 1.0 },
    { shot: 'both', act: 'go', for: 3.2 },
    sorrel('Every night. I thought, wherever they have you, somebody might leave it on.', { gap: 0.6 }),
    tavi('Somebody did.', { gap: 0.8 }),
    joss('You were this big. You bit me.', { shot: 'joss', gap: 0.6, act: 'beside' }),
    tavi('Good.', { shot: 'pair', gap: 0.7 }),
    sorrel('And who is this?', { shot: 'pair', gap: 0.5, act: 'who' }),
  ],
  then: {
    still: [ tavi('That\'s who came back for me. I\'m still working on the name.', { shot: 'you', gap: 0.7 }), { shot: 'end', for: 3.0 } ],
    knight: [ tavi('That\'s family too.', { shot: 'you', gap: 0.9 }), { shot: 'end', for: 3.0 } ],
  },
};

/* THE TUNE, in notes: [Hz, s after the one before, s it lasts]. `first` is all Tavi ever had of it; `rest` is how it ends */
export const TUNE = {
  first: [[440, 0, 0.5], [523.25, 0.42, 0.45], [587.33, 0.36, 0.7], [523.25, 0.6, 0.4], [440, 0.38, 0.45], [392, 0.42, 1.2]],
  rest: [[392, 0, 0.45], [440, 0.4, 0.45], [523.25, 0.38, 0.6], [440, 0.55, 0.45], [349.23, 0.42, 0.5], [392, 0.45, 0.5], [293.66, 0.5, 1.6]],
};
// whose voice: src the tone under it, g how loud, mul how high (a horn on a mast is thin and cracked; a mouth is soft)
export const HUM = { tavi: { mul: 1, g: 0.085, type: 'triangle', f: 1500 }, sorrel: { mul: 0.5, g: 0.13, type: 'triangle', f: 1100 }, mast: { mul: 0.5, g: 0.05, type: 'square', f: 1700, band: true }, set: { mul: 0.5, g: 0.06, type: 'square', f: 1500, band: true } };

// what Tavi has to say at the post once you have been to Thane (allies/apprentice.js apprenticeLines), by what you told them there
export const HOME_TALK = {
  all: ['She sings it at sundown there. That\'s breakfast here. I eat with the set on.', 'Joss wants to know if I can lift a cart. I can lift a cart.', 'Tavi Wren. It\'s a bird, a wren. A very small one. Don\'t laugh.'],
  theirs: ['You let me pick. So I picked. I\'m still here, aren\'t I?'],
  order: ['You said the Order needs me. I didn\'t ask what I need. I should have.'],
};
// the transmitter Tavi builds, at the post from then on: where, in the training wing · how near (m) you hear it, and how often (s)
export const HOME_SET = { at: [-20.1, -19.4], face: 0.95, near: 9, every: [22, 34] };
