// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TEN MINUTES BEFORE MIDNIGHT (the ARC trooper's prologue, played by game/midnight.js): the Marshal, when he was still your
// brother. Two nests cleared side by side, him in front as always; then he gives you the front, puts his hand on your
// shoulder, and the order comes in the middle of his sentence. Edit freely.
//
// THE HAND ON THE SHOULDER is what the whole story keeps coming back to: in a stack the man behind has his hand on the man in
// front, so nobody has to look round. It is there at the war camp (data/ramp.js), at the lift (data/lift-door.js), when the
// order reaches you (data/order-reach.js) and on the docks (data/docks.js). So is the sentence he never got to the end of.
//
// A shot's and a beat's fields: game/beats.js. The frame: the man in front stands at 0, 0 and looks down -z, with the tree he is
// behind on his right (x 0.3 to 3.5, z -3 to 0), so every lens is on the left.
import { BROTHER } from './allies.js';
import { DRILL } from './factions.js';

export const BRO = 'YOUR BROTHER', MARSHAL = 'THE MARSHAL';
const VANT = 'SGT. VANT', BRISK = 'BRISK', KAST = 'GENERAL KAST', CAPT = 'THE CAPTAIN', YOU = 'YOU', ALL = 'ALL CHANNELS';
const bro = (say, o) => ({ who: BRO, say, ...o }), you = (say, o) => ({ who: YOU, say, ...o });

// him, that night: his own armour, white and gold, his visor blue like yours
export const BROTHER_FIGHTS = { name: BRO, role: 'rifle', scale: 1.12, ...BROTHER };
// what is left of the droid army in the trees: the same machines the squad trains against, painted for war, and with none of the drill's manners
export const DROIDS = { ...DRILL, way: undefined, any: { ...DRILL.any, color: 0x8a7a5c, eye: 0xffb84a } };

export const MIDNIGHT = {
  clock: ['23:50', '23:54', '23:58', '00:00'],
  walk: 4.6, lead: 9,          // m/s he goes at · how far he gets ahead of you before he waits (m)
  near: 1.9,                   // m from your place behind him that will do
  behind: 1.0,                 // m: how close a stack stands
  stun: 3.6, popR: 5.5,        // s and m of the popper he throws
  slow: 26,                    // s of nobody coming to his shoulder before he says something, and again after as long
  status: { go: 'FOLLOW YOUR BROTHER', stack: 'STACK UP BEHIND HIM', fight: 'CLEAR THE NEST', front: 'TAKE THE FRONT', ruin: 'STAND WITH THE GENERAL' },
  open: [bro('You had your head looked at last night. All three of you. I stood the watch.'), { who: BRISK, say: 'And mine still hurts.' },
         { who: KAST, say: 'Two nests between us and a night\'s sleep. I want them quiet by midnight.' }, bro('You heard her. On me, brother. Try to keep up.')],
  slowSay: ['Any time tonight, brother.', 'I can hold this tree up all night. Come on.'],
  early: 'Or that. That works too.',
  after: [
    [bro('Always a step behind me, brother.'), you('Somebody has to watch your back.'), { who: KAST, say: 'He is the only reason you still have one.' }],
    [bro('That is both. One look past the General\'s ruin, and we sleep.'), bro('You take the front this time. Go when you feel my hand.')],
  ],
  // the three stacks. `you`, `party`: where whoever is not in front stands
  first: {
    gap: 0.3, you: [0.1, null, 1.0, Math.PI], party: [[0.2, null, 1.95, Math.PI], [0.05, null, 2.9, Math.PI], [0.25, null, 3.85, Math.PI]], out: [0.35, 1.1, Math.PI],
    shots: {
      hand: { from: [-1.7, 2.1, -1.15], to: [0.02, 1.8, 0.45], fov: 40 },
      nest: { from: [-1.15, 2.4, 2.5], to: [0.1, 1.45, -5], fov: 44, push: 0.03 },
    },
    beats: [
      { shot: 'hand', act: 'hand', for: 0.7 },
      bro('There you are. Hand on my shoulder, and I never have to look round.'),
      { shot: 'nest', act: 'arm', ...bro('Popper. Then we both go.', { gap: 0 }) },
      { act: 'throw', for: 0.75 },
    ],
  },
  second: {
    gap: 0.25, you: [0.1, null, 1.0, Math.PI], party: [[0.2, null, 1.95, Math.PI], [0.05, null, 2.9, Math.PI], [0.25, null, 3.85, Math.PI]], out: [0.35, 1.1, Math.PI],
    shots: {
      two: { from: [-2.3, 1.65, -1.2], to: [0, 1.65, 0.5], fov: 42 },
      nest: { from: [-1.1, 2.35, 2.5], to: [0, 1.5, -5], fov: 46, push: 0.03 },
    },
    beats: [
      { shot: 'two', act: 'hand', for: 0.6 },
      bro('Last man through the door buys.'),
      { shot: 'nest', act: 'arm', ...you('You have never once paid.', { gap: 0 }) },
      { act: 'throw', for: 0.75 },
    ],
  },
  // midnight. You are in front; the ruin and the General are ahead of you, and he is behind
  midnight: {
    gap: 0.3, you: [0, null, 0, Math.PI], him: [0.12, 1.02], party: [[-1.25, null, 0.9, Math.PI], [-1.5, null, 2.0, Math.PI], [-1.1, null, 3.0, Math.PI]], out: [0, 0, Math.PI],
    past: [[-0.95, 0.35], [-0.7, -2.5]],   // where he walks to: past you, and in front, as ever
    shots: {
      two: { from: [-2.45, 1.8, -0.75], to: [0.0, 1.74, 0.5], fov: 44 },
      hand: { from: [1.12, 2.28, -0.66], to: [0.14, 2.02, 0.16], fov: 43 },
      grip: { from: [1.0, 2.3, -0.6], to: [0.33, 2.02, 0.24], fov: 34, push: 0.12 },
      his: { from: [-0.12, 2.2, 0.3], to: [0.12, 2.17, 1.02], fov: 58, push: 0.06 },
      walk: { from: [-2.1, 1.75, 2.2], to: [-0.4, 1.5, -1.8], fov: 44, push: 0.04 },
      aim: { from: [-1.55, 2.12, -1.2], to: [-0.1, 1.5, -9], fov: 36, push: 0.03 },
    },
    beats: [
      { shot: 'two', ...bro('When this is over, you and I are sleeping for a week.') },
      you('You snore.'),
      bro('We have the same nose, brother. So do you.'),
      { shot: 'hand', act: 'hand', for: 0.9 },
      bro('Go. I will be right behi—', { gap: -0.75, act: 'word' }),
      { act: 'order', who: ALL, say: 'Execute Order 66.', gap: 0.5 },
      { shot: 'grip', act: 'close', for: 2.2 },
      { act: 'still', ask: 'turnround' },
      { shot: 'his', act: 'turn', for: 1.5 },
      { act: 'name', who: MARSHAL, say: 'Good soldiers follow orders.', rival: true, gap: 0.5 },
      { shot: 'walk', act: 'past', for: 2.3 },
      { shot: 'aim', act: 'raise', for: 1.1 },
      you('Brother?', { gap: 0.1 }),
      { act: 'fire', for: 0.12 },
      { act: 'black', for: 1.5 },
    ],
  },
  // and what the three of you did. The frame: the General at 0, 0, the guns out past -z
  ruin: {
    gap: 0.3, you: [-2.2, null, 1.3, 2.6], vant: [1.95, 0.7, -2.6], brisk: [0.95, 1.95, Math.PI], stand: [-1.35, -0.7], line: [[1.45, -0.5], [2.5, 0.5]], party: [[-3.1, null, 2.4, 2.6], [-1.9, null, 2.9, Math.PI], [-3.4, null, 0.9, 2.2]], out: [-1.35, 1.2, Math.PI],
    shots: {
      blade: { from: [2.2, 1.35, -4.2], to: [0, 1.5, 0.2], fov: 44, push: 0.05 },
      boys: { from: [-1.2, 1.95, 2.0], to: [1.45, 1.8, 1.15], fov: 42 },
      you: { from: [-1.35, 1.95, -0.85], to: [-2.2, 1.98, 1.3], fov: 36 },
      line: { from: [2.9, 1.95, -4.7], to: [-0.1, 1.35, 0.4], fov: 44, push: 0.05 },
      ear: { from: [-2.6, 2.0, -2.6], to: [-1.3, 1.98, -0.6], fov: 34, push: 0.08 },
    },
    beats: [
      { shot: 'blade', act: 'light', for: 2.4 },
      { shot: 'boys', who: VANT, say: 'They are shooting at the General. Why are they shooting at the General?', act: 'vant' },
      { who: BRISK, say: 'What do we do? Somebody tell me what we do!', act: 'brisk' },
      { shot: 'you', act: 'think', ask: 'standwith' },
      { shot: 'line', act: 'stand', ...you('We stand with her.') },
      { who: KAST, say: 'Then stand behind me. All three of you.', act: 'kast' },
      { shot: 'ear', act: 'call', ...you('Captain. Captain, answer me.', { gap: 1.9 }) },
      { who: CAPT, say: 'I am here. I am with you. Give me a moment.', gap: 0.6 },
    ],
  },
};
