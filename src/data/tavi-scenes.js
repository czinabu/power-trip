// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DAYS TAVI REMEMBERS: scenes in your hands on the mat of the temple's training wing (game/tavi-scenes.js plays them,
// game/in-hand.js is how). Each is waiting at Tavi's post when its day comes, and Tavi looks the way it leaves them from then on:
//
//   take     the day you take them on: a practice blade       braid    a Padawan now, and somebody has to tie it
//   blade    the fourth try                                   knight   after the trial (data/tavi-trial.js): you cut the braid
//   tune     somebody else knows the song (data/tavi-home.js)  answer   the day after: Tavi sings it back
//
// The last two come whenever they come, so Tavi is in whatever they wear by then (from, to: none), and the lenses marked `up` rise with them.
//
// Tavi stands at the middle of the frame, +z toward you, +x to the right of whoever faces them. from, to: the look they come in
// with and go out with (data/apprentices.js stages). `ask` is F, by the names in data/handwork.js HAND_WORDS. Edit freely.

const TAVI = 'TAVI', VAEL = 'MASTER VAEL', HERO = 'YOU';
const tavi = (say, o) => ({ who: TAVI, say, ...o }), you = (say, o) => ({ who: HERO, say, ...o }), vael = (say, o) => ({ who: VAEL, say, ...o });

export const TAVI_AT = { x: -6, z: -19, yaw: 0 };
export const TAVI_DAYS = {
  take: { name: 'TAKE TAVI ON', from: 0, to: 0, note: 'There is a practice blade to hand over.',
    you: [0, null, 1.55, Math.PI], party: [[2.4, null, 2.6]], out: [0.4, 1.9, Math.PI], gap: 0.45,
    shots: {
      wide: { from: [3.3, 1.7, 2.6], to: [0, 1.35, 0.7], fov: 42, push: 0.07 },
      her: { from: [0.75, 1.9, 1.5], to: [0, 1.82, 0], fov: 36, push: 0.06 },
      you: { from: [-0.75, 1.7, -0.35], to: [0.05, 2.25, 1.55], fov: 40, push: 0.05 },
      hands: { from: [2.0, 1.75, 0.75], to: [0, 1.5, 0.7], fov: 44, push: 0.06 },
      end: { from: [-2.9, 1.3, 2.9], to: [0, 1.4, 0.6], fov: 42, push: -0.08 },
    },
    beats: [
      { shot: 'wide', for: 1.4 },
      tavi('Master Vael says I may have a teacher now. If somebody asks.', { shot: 'her' }),
      you('I am asking.', { shot: 'you', gap: 0.7 }),
      tavi('Do I have to call you Master?', { shot: 'her' }),
      you('You were going to think of something better.', { shot: 'you' }),   // (data/tavi-meet.js: on the ramp, and through the pipe)
      tavi('I\'m still thinking.', { shot: 'her', gap: 0.6 }),
      you('Here. It will not cut anybody.', { shot: 'hands', act: 'offer' }),
      { ask: 'giveblade' }, { act: 'give', for: 1.3 },
      tavi('It\'s heavier than it looks.', { shot: 'her', gap: 0.5 }),
      you('It always will be. Feet apart.', { shot: 'you', gap: 0.3 }),
      { shot: 'end', act: 'light', for: 2.8 },
    ] },

  braid: { name: 'THE BRAID', from: 0, to: 1, note: 'Tavi is a Padawan now. There is a braid to be tied.',
    you: [0, null, 1.5, Math.PI], party: [[2.4, null, 2.6]], out: [0.4, 1.9, Math.PI], gap: 0.45,
    shots: {
      wide: { from: [3.2, 1.7, 2.3], to: [0, 1.4, 0.6], fov: 42, push: 0.07 },
      her: { from: [0.75, 2.05, 1.45], to: [0, 1.97, 0], fov: 36, push: 0.06 },
      you: { from: [-0.75, 1.7, -0.35], to: [0.05, 2.25, 1.5], fov: 40, push: 0.05 },
      both: { from: [0.95, 2.05, -2.0], to: [0, 2.05, 0.3], fov: 38, push: 0.08 },   // (from in front of the two of them, once Tavi has turned round)
      face: { from: [-0.6, 2.05, -1.35], to: [0, 1.98, 0], fov: 36, push: 0.05 },
      end: { from: [-2.6, 1.5, -2.6], to: [0, 1.6, 0.4], fov: 42, push: -0.08 },
    },
    beats: [
      { shot: 'wide', for: 1.2 },
      tavi('They said it has to be you who ties it.', { shot: 'her' }),
      you('They are right. Turn round.', { shot: 'you' }),
      { shot: 'both', act: 'turn', for: 1.4 },
      you('Hold still.', { gap: 0.4 }), tavi('I am holding still.', { shot: 'face', gap: 0.4 }), you('You are humming.', { shot: 'both', gap: 0.4 }),
      { ask: 'braidit', hold: true, time: 2.6 },
      { act: 'tied', for: 0.8 },
      tavi('Is it even?', { shot: 'face', gap: 0.7 }),
      you('No.', { shot: 'both', gap: 0.7 }),
      tavi('Good.', { shot: 'face', gap: 0.8 }),
      you('I knew somebody whose was never even.', { shot: 'both', gap: 0.7 }),
      tavi('Were they any good?', { shot: 'face', gap: 0.5 }),
      you('Better than me.', { shot: 'both', gap: 0.7 }),
      { shot: 'end', for: 2.4 },
    ] },

  blade: { name: 'THE FOURTH TRY', from: 1, to: 2, note: 'Tavi has built a lightsaber, and wants you there when it is lit.',
    you: [0, null, 1.7, Math.PI], party: [[2.4, null, 2.6]], out: [0.4, 2.0, Math.PI], gap: 0.45, armed: true,
    shots: {
      wide: { from: [3.4, 1.8, 2.5], to: [0, 1.45, 0.8], fov: 42, push: 0.07 },
      her: { from: [0.85, 2.2, 1.5], to: [0, 2.12, 0], fov: 36, push: 0.06 },
      you: { from: [-0.75, 1.95, -0.4], to: [0.05, 2.25, 1.7], fov: 40, push: 0.05 },
      lit: { from: [-1.6, 1.7, 2.0], to: [0.05, 1.75, 0.2], fov: 44, push: 0.08 },
      cross: { from: [3.1, 1.6, 0.85], to: [0, 1.6, 0.85], fov: 42, push: 0.05 },
      end: { from: [-3.4, 1.4, 2.9], to: [0, 1.6, 0.8], fov: 42, push: -0.08 },
    },
    beats: [
      { shot: 'wide', for: 1.2 },
      tavi('This is the fourth one. Don\'t ask about the first three.', { shot: 'her' }),
      you('What happened to the first three?', { shot: 'you', gap: 0.5 }),
      tavi('You asked.', { shot: 'her', gap: 0.7 }),
      { shot: 'lit', ask: 'lightit' }, { act: 'light', for: 1.9 },
      tavi('It hums lower than yours.', { shot: 'her', gap: 0.5 }),
      you('It is yours. It isn\'t supposed to sound like mine.', { shot: 'you', gap: 0.4 }),
      { shot: 'cross', act: 'guard', for: 0.9 }, { ask: 'crossit' }, { act: 'cross', for: 1.4 },
      tavi('Did you hear that? It didn\'t even flicker!', { shot: 'her', gap: 0.5 }),
      you('Again.', { shot: 'end', act: 'again', for: 3.2 }),
    ] },

  knight: { name: 'THE KNIGHTING', from: 2, to: 3, note: 'Tavi went in alone, and came out with somebody. The Council is waiting on the mat.',
    you: [0, null, 1.5, Math.PI], party: [[2.4, null, 2.6]], out: [0.4, 1.9, Math.PI], gap: 0.55, vael: [-1.9, -0.35],
    shots: {
      wide: { from: [3.7, 2.1, 3.1], to: [-0.4, 1.4, 0.4], fov: 44, push: 0.07 },
      her: { from: [0.85, 1.85, 1.45], to: [0, 1.75, 0.1], fov: 38, push: 0.06 },
      you: { from: [-0.95, 1.75, -0.55], to: [0.05, 2.25, 1.5], fov: 42, push: 0.05 },
      vael: { from: [-0.9, 2.05, 1.6], to: [-1.9, 2.15, -0.35], fov: 36, push: 0.05 },
      cut: { from: [1.95, 2.0, 0.55], to: [0, 1.85, 0.5], fov: 42, push: 0.08 },
      up: { from: [-1.15, 2.4, -0.75], to: [0.15, 2.22, 1.3], fov: 44, push: 0.05 },
      stood: { from: [1.1, 2.35, 1.45], to: [0, 2.22, 0], fov: 38, push: 0.06 },
      end: { from: [-3.6, 1.7, 3.4], to: [0, 1.7, 0.6], fov: 44, push: -0.1 },
    },
    beats: [
      { shot: 'wide', act: 'kneel', for: 1.9 },
      vael('You went into the dark alone. Who went with you?', { shot: 'vael' }),
      tavi('Nobody.', { shot: 'her', gap: 0.9 }), tavi('Everybody.', { gap: 0.8 }),
      vael('That is the only answer there is.', { shot: 'vael', gap: 0.6 }),
      you('By the right of the Council. By the will of the Force.', { shot: 'you', gap: 0.5 }),
      { shot: 'cut', act: 'reach', for: 0.8 }, { ask: 'cutbraid', hold: true, time: 1.8 }, { act: 'cut', for: 1.2 },
      you('Rise, Tavi. Knight of the Order.', { shot: 'you', gap: 0.4 }),
      { shot: 'up', act: 'rise', for: 1.7 },
      tavi('Can I keep it?', { shot: 'stood', gap: 0.5 }),
      you('No. This one is mine.', { shot: 'up', gap: 0.9 }),
      tavi('I decided, by the way. What to call you.', { shot: 'stood', gap: 0.6 }),
      tavi('Family.', { gap: 1.0 }),
      { shot: 'end', for: 3.4 },
    ] },

  tune: { name: 'THE REST OF THE TUNE', note: 'Tavi has been sitting by the call stone all night, and wants to ask you something.',
    you: [0, null, 1.5, Math.PI], party: [[2.4, null, 2.6]], out: [0.4, 1.9, Math.PI], gap: 0.5,
    shots: {
      wide: { from: [3.2, 1.7, 2.3], to: [0, 1.4, 0.6], fov: 42, push: 0.07 },
      her: { from: [0.75, 2.05, 1.45], to: [0, 1.97, 0], fov: 36, push: 0.06, up: 1 },
      you: { from: [-1.05, 1.8, 0.05], to: [0.05, 2.25, 1.5], fov: 40, push: 0.05 },
      set: { from: [-1.15, 2.0, 1.45], to: [0.04, 1.72, 0.3], fov: 42, push: 0.08, up: 1 },
      hands: { from: [2.0, 1.75, 0.75], to: [0, 1.5, 0.7], fov: 44, push: 0.06 },
      end: { from: [-2.9, 1.5, 2.9], to: [0, 1.5, 0.6], fov: 42, push: -0.08 },
    },
    beats: [
      { shot: 'wide', for: 1.2 },
      tavi('You said I was humming. The day you tied my braid.', { shot: 'her' }),
      you('You were. You always are.', { shot: 'you' }),
      { shot: 'her', act: 'hum', for: 3.8 },
      tavi('It just stops there. I never knew where I got it.', { gap: 0.5 }),
      tavi('Last night this came through the call stone.', { shot: 'set', act: 'set', gap: 0.3 }),
      { act: 'play', for: 7.2 },
      tavi('It has an end.', { shot: 'her', gap: 0.8 }),
      you('Where is it coming from?', { shot: 'you' }),
      tavi('A farm on Thane. Every night. It could be a trap.', { shot: 'her' }),
      you('It probably is.', { shot: 'you', gap: 0.5 }),
      tavi('Will you come anyway?', { shot: 'her', gap: 0.5 }),
      { shot: 'hands', act: 'hand', for: 0.8 }, { ask: 'promise' }, { act: 'shake', for: 1.5 },
      tavi('You kept the last one.', { shot: 'end', gap: 1.6 }),   // (the promise on the ramp, and the cell: data/tavi-meet.js)
    ] },

  answer: { name: 'SINGING BACK', note: 'Tavi has built something, and won\'t switch it on without you.',
    you: [0.55, null, 1.7, Math.PI + 0.3], party: [[2.6, null, 2.6]], out: [0.6, 2.0, Math.PI], gap: 0.5,
    shots: {
      wide: { from: [-3.6, 1.8, 3.0], to: [-0.1, 1.35, 0.6], fov: 42, push: 0.07 },
      her: { from: [0.75, 2.05, 1.45], to: [0, 1.97, 0], fov: 36, push: 0.06, up: 1 },
      you: { from: [-1.1, 1.9, -0.05], to: [0.5, 2.25, 1.7], fov: 40, push: 0.05 },
      set: { from: [-2.35, 1.95, 2.1], to: [-0.3, 1.4, 0.45], fov: 44, push: 0.1 },
      end: { from: [3.3, 1.7, 2.6], to: [-0.2, 1.45, 0.5], fov: 44, push: -0.08 },
    },
    beats: [
      { shot: 'wide', act: 'bench', for: 1.4 },
      tavi('It only listens, the call stone. So I built one that talks.', { shot: 'her' }),
      you('How many tries?', { shot: 'you', gap: 0.5 }),
      tavi('We don\'t have to count everything.', { shot: 'her', gap: 0.6 }),
      { shot: 'set', ask: 'switchon' }, { act: 'on', for: 0.9 },
      { act: 'hum', for: 4.6 },
      { shot: 'her', for: 1.6 },
      { shot: 'set', act: 'back', for: 4.6 },
      tavi('That\'s her. That\'s right now.', { shot: 'her', gap: 0.8 }),
      you('What will you tell her?', { shot: 'you', gap: 0.5, act: 'way' }),
    ],
    then: {
      theirs: [ tavi('That I\'m staying. And that I get to come home for supper.', { shot: 'her', gap: 0.9 }), { shot: 'end', for: 3.2 } ],
      order: [ tavi('That I\'m needed here. That\'s what you said.', { shot: 'her', gap: 1.2 }), { shot: 'end', for: 3.2 } ],
    } },
};
