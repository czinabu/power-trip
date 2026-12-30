// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VAEL'S THREE TRIALS AND THE KNIGHTING: the second half of THE LAST LESSON, the Jedi's prologue (data/missions.js; played by
// game/knighting.js). Ilsa has yielded and gone, and Vael keeps you on the mat: turn the remotes' bolts (the last of them with the
// lamps out), raise the stones (the last with him on it), and stand still under his blade. Then he puts the lamps out and makes a
// Knight of you, with the lightsabers of twelve dead friends lit round the mat where the Council should be. It is the scene you give
// Tavi one day (data/tavi-scenes.js `knight`): the same words, said by you. Edit freely; plain data, no imports.

const VAEL = 'MASTER VAEL', ILSA = 'ILSA VENN', HERO = 'YOU';
const vael = (say, more) => ({ who: VAEL, say, ...more }), you = (say, more) => ({ who: HERO, say, ...more }), ilsa = (say, more) => ({ who: ILSA, say, ...more });

// she gets up and goes, on her way out through the door in the north wall. pace: m/s · by: s after which she goes, whatever is still being said
export const LEAVE = { knee: 1.1, door: [10, 29.9], pace: 3.1, by: 9 };
// where he stands to watch, and how he walks (m/s)
export const VAEL_AT = { watch: [0, 11], pace: 2.6 };
// the lamps out: the whole room, for the last remotes and for the knighting (world/atmosphere.js setMood). remotes, scene: how far down · glow: what the twelve blades
// give back, all of them lit, so there are faces to see (face: a light on yours)
export const LAMPS_OUT = { mood: { fill: 0.34, sun: 0.1, rim: 0.75, sky: 0.3, lamps: 0.1, blade: 1.5, fog: 0x07060c }, remotes: 0.72, scene: 0.95, ease: 1.3,
  glow: { fill: 1.15, sky: 0.75, rim: 1.1 }, face: { at: [-1.3, 2.0, -0.2], color: 0xcfe0ff, I: 4.2, reach: 6 } };

export const TRIALS = {
  // the remotes. waves: how many come at once (a guard only held stops a bolt; one raised as it comes, or a cut, sends it back) · dark: from which one on the lamps are out · by: s before he calls a wave off
  skill: { waves: [1, 3], dark: 1, every: 2.0, tell: 0.7, dmg: 3, spd: 15, by: 40, first: 1.2,
    how: 'SEND THEIR BOLTS BACK', key: 'TAP RIGHT MOUSE AS THEY COME',
    open: [ilsa('Fine. That one is yours. Do not get used to it.'), vael('Enough for tonight. Ilsa, a word.'), ilsa('Not tonight, Master. I have somewhere to be.'),
           vael('Then you. Stay on the mat.'), you('Did I do something wrong?'), vael('No. Three small things, and then you can sleep.')],
    next: [vael('Now without the lamps.')], late: [vael('Enough. They are more tired than you are.')],
    done: [vael('Good. You listened for them.')] },
  // the stones: where each stands, its size (m across and high) and s to raise it. The last is the one he sits on: `his`
  weight: { stones: [{ at: [-4.2, 4.4], r: 0.5, h: 0.62, time: 1.3 }, { at: [4.2, 4.4], r: 0.68, h: 0.8, time: 1.9 }, { at: [0, 6.2], r: 0.95, h: 0.6, time: 2.7, his: true }],
    lift: 1.7, reach: 3.4, fetch: 1.7, from: [0, 27], by: 40, hang: 2.6,
    how: 'RAISE THE STONES', key: 'HOLD F BESIDE ONE',
    open: [vael('These were here before the temple was. Ask them to get up.')],
    his: [vael('This one is mine. I am heavier than I look.')], late: [vael('Leave it. The stone has made its point.')],
    done: [vael('Very good. Now put me down. Gently.')] },
  // his blade, three times: in front, from the side, and from behind. stops: m from you it is made from · still: m you may move
  still: { cuts: [0, 1.7, Math.PI], stops: 2.45, still: 0.45, wait: [0.9, 1.7], by: 80,
    how: 'BLADE OUT, AND DO NOT MOVE', key: 'PRESS Z', on: 'STAND STILL',
    open: [vael('The last one is the hardest. Put your blade out, and do not move.'), you('That is all?'), vael('Everybody says that.')],
    behind: [vael('And the one you cannot see.')], bad: [vael('You moved. So would I have. Again.')], late: [vael('That will do. Nobody stands still for me twice.')],
    done: [you('I knew you would stop.'), vael('No. You decided I would. That is the whole of it.')] },
};

/* THE KNIGHTING. Its frame is the middle of the mat, turned so the crest on the north wall is behind him.
   ring: how far out the twelve stand, how high their hilts hang (m), and s between one lighting and the next */
export const KNIGHTING = {
  at: { x: 0, z: 0, yaw: Math.PI },
  ring: { n: 12, r: 4.9, y: 1.02, each: 0.24, fly: 2.0, from: [27, 1.2], colors: [0x59a8ff, 0x62e06a, 0x4a86ff, 0x59a8ff, 0xffd86a, 0x62e06a, 0x59a8ff, 0xa878ff, 0x62e06a, 0x4a86ff, 0x59a8ff, 0x62e06a] },
  scene: {
    you: [0, null, 1.35, Math.PI], party: [[-2.3, null, 2.7, 2.6], [2.3, null, 2.7, -2.6], [0, null, 3.6, Math.PI]], out: [0, 1.6, Math.PI], gap: 0.5,
    shots: {
      dark: { from: [3.6, 1.7, 4.4], to: [-0.2, 1.65, 0.2], fov: 42, push: 0.06 },
      vael: { from: [0.95, 1.95, 1.75], to: [0, 2.12, -0.1], fov: 36, push: 0.06 },
      ring: { from: [0.4, 3.3, 9.6], to: [0, 1.5, -1.6], fov: 50, push: 0.1 },
      you: { from: [-0.95, 1.95, -0.35], to: [0.04, 2.12, 1.35], fov: 38, push: 0.05 },
      wide: { from: [-3.4, 1.35, 3.6], to: [0.1, 1.35, 0.4], fov: 44, push: 0.08 },
      blade: { from: [2.5, 1.55, 1.7], to: [0, 1.38, 0.95], fov: 40, push: 0.06 },
      over: { from: [-1.35, 1.25, -0.55], to: [0.02, 1.5, 1.35], fov: 40, push: 0.06 },
      rise: { from: [-2.0, 1.25, -0.5], to: [0.05, 1.62, 1.35], fov: 46, push: 0.05 },
      gone: { from: [-3.2, 1.7, 0.2], to: [-9.9, 2.3, -29], fov: 32, push: 0.02 },
      end: { from: [0.3, 2.4, 8.2], to: [0, 2.1, -4], fov: 46, push: -0.08 },
    },
    beats: [
      { shot: 'dark', act: 'dim', for: 1.5 },
      vael('There should be twelve of them standing round you for this.', { shot: 'vael' }),
      vael('I kept what I could.', { shot: 'ring', act: 'ring', for: 5.6, gap: 0.3 }),
      you('Whose are they?', { shot: 'you' }),
      vael('Friends. They would have liked you.', { shot: 'vael', gap: 0.7 }),
      { shot: 'wide', ask: 'kneel' }, { act: 'kneel', for: 1.7 },
      vael('By the right of the Council.', { shot: 'blade', act: 'right', for: 3.0 }),
      vael('By the will of the Force.', { shot: 'over', act: 'left', for: 3.2, gap: 0.6 }),
      vael('Rise, Knight of the Order.', { shot: 'vael', act: 'lift', gap: 0.4 }),
      { shot: 'rise', ask: 'standup' }, { act: 'rise', for: 1.8 },
      { shot: 'ring', act: 'salute', for: 3.0 },
      you('Ilsa should be here.', { shot: 'you', gap: 0.6 }),
      vael('I asked her to be.', { shot: 'vael', gap: 0.8 }),
      { shot: 'gone', for: 2.2 },
      { shot: 'end', act: 'out', for: 3.6 },
    ],
  },
};
