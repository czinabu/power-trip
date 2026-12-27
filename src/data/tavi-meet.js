// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MEETING TAVI, long before Tavi is your Padawan (game/tavi-meet.js plays two of these, the third is a quiet scene in data/quiet.js):
//
//   ramp    Act I, the refuge: the last child in the line for the transport turns round and asks what you are called. You put
//           Tavi on that ship yourself, and say you will come
//   (pipe)  Act II, after Sera Quill's trial: the ship was stopped, and Tavi went with them so that nobody else had to. You can
//           hear each other, and no more than that (data/quiet.js trial-acrobat)
//   cell    A NAME IN THE LEDGER (data/side-quests.js): you come back
//
// and the first day in the temple picks it up from there (data/tavi-scenes.js take): the name Tavi still hasn't thought of.
// An objective with `tavi: <id>` ends with that scene (data/missions.js refuge, data/side-quests.js ledger-child).
//
// Tavi stands at the middle of the frame, +z toward you, +x to the right of whoever faces them. Edit freely.

const tavi = (say, o) => ({ who: 'TAVI', say, ...o }), you = (say, o) => ({ who: 'YOU', say, ...o });

export const TAVI_MEET = {
  ramp: {
    at: [0, 11.4, Math.PI], story: true,   // (x, z, yaw of the frame · story: only as the Jedi's chapter)
    squad: [[-3.6, 4.2], [3.8, 4.6], [-5.0, 5.4], [5.2, 6.0]],   // (whoever fights beside you: behind you, and out of the lenses)
    go: { to: [0, -6.2], secs: 3.2 },      // up the ramp, in the frame
    you: [0, null, 1.35, Math.PI], party: [[-1.9, null, 2.4], [2.0, null, 2.5], [0.9, null, 3.4]], out: [0, 2.2, Math.PI], gap: 0.4,
    shots: {
      wide: { from: [3.4, 1.7, 2.9], to: [0, 1.5, 0.2], fov: 44, push: 0.06 },
      them: { from: [0.8, 1.62, 1.4], to: [0, 1.45, 0], fov: 34, push: 0.06 },
      you: { from: [-0.75, 1.6, -0.45], to: [0.05, 1.8, 1.35], fov: 40, push: 0.05 },
      hands: { from: [-2.0, 1.45, 0.75], to: [0, 1.25, 0.65], fov: 42, push: 0.06 },
      off: { from: [1.7, 2.1, 3.9], to: [0, 1.7, -3.2], fov: 42, push: 0.05 },
    },
    beats: [
      { shot: 'wide', act: 'turn', for: 1.3 },
      tavi('What are you called?', { shot: 'them' }),
      you('Knight, mostly.', { shot: 'you', act: 'kneel' }),
      tavi('That\'s a job.', { shot: 'them', gap: 0.5 }),
      you('What are you called, then?', { shot: 'you' }),
      tavi('Tavi. There isn\'t any more of it.', { shot: 'them' }),
      tavi('Are you coming with us?', { shot: 'them' }),
      you('Not on this one. I will come and find you.', { shot: 'you', act: 'offer', gap: 0.3 }),
      { shot: 'hands', ask: 'promise' }, { shot: 'hands', act: 'shake', for: 1.1 },
      tavi('Then I\'ll think of a better name for you.', { shot: 'them', act: 'loose', gap: 0.3 }),
      { shot: 'off', act: 'go', for: 3.0 },
    ],
  },

  cell: {
    at: [8, -26.9, 0], sit: 0.36, door: true,   // (sit: m up what Tavi sits on · door: the cell stands open behind them)
    squad: [[-3.4, 4.6], [3.8, 4.8], [-5.0, 6.0], [5.2, 6.2]],
    you: [0, null, 1.6, Math.PI], party: [[-2.0, null, 2.5], [2.1, null, 2.6], [1.0, null, 3.6]], out: [0, 2.4, 0], gap: 0.45,
    shots: {
      wide: { from: [3.0, 1.9, 3.6], to: [0, 1.15, 0.2], fov: 44, push: 0.07 },
      low: { from: [0.95, 1.3, 1.5], to: [0, 1.12, 0], fov: 36, push: 0.06 },
      them: { from: [0.8, 1.72, 1.4], to: [0, 1.5, 0.1], fov: 36, push: 0.06 },
      you: { from: [-0.8, 1.35, -0.3], to: [0.05, 1.85, 1.6], fov: 40, push: 0.05 },
      hands: { from: [2.0, 1.4, 0.9], to: [0, 1.15, 0.7], fov: 42, push: 0.06 },
      end: { from: [-2.4, 1.5, 3.4], to: [0, 1.5, 0.5], fov: 42, push: -0.06 },
    },
    beats: [
      { shot: 'wide', for: 1.5 },
      tavi('You\'re not the one who brings the food.', { shot: 'low', gap: 0.5 }),
      you('No.', { shot: 'you', act: 'kneel', gap: 0.6 }),
      tavi('...You came back.', { shot: 'low', act: 'see', gap: 0.7 }),
      you('I said I would.', { shot: 'you' }),
      tavi('You said it twice.', { shot: 'low', gap: 0.6 }),
      { shot: 'hands', act: 'offer', for: 0.7 }, { ask: 'takehand' }, { act: 'up', for: 1.2 },
      you('It is a long way out. Stay behind me.', { shot: 'you', act: 'loose' }),
      tavi('Can\'t I stay next to you?', { shot: 'them', gap: 0.8 }),
      you('Next to me, then.', { shot: 'end', gap: 0.5 }),
      { shot: 'end', for: 0.8 },
    ],
  },
};
