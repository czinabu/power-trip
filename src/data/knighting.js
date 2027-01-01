// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VAEL'S THREE TRIALS AND THE KNIGHTING (played by game/knighting.js). The trials are the second half of THE LAST LESSON, the Jedi's
// prologue (data/missions.js): Ilsa has yielded and gone, and Vael keeps you on the mat to turn the remotes' bolts (the last of them
// with the lamps out), raise the stones (the last with him on it), and stand still under his blade. He means to knight the two of you
// there the night after. There is no night after: THE KNIGHTING comes at the close of THE BURNING ARCHIVE, once you have met the
// Inquisitor in the vault, on the terrace with the temple on fire behind you and the lightsabers of seven dead friends lit where the
// twelve of the Council should be. He found them after the Purge, and they have hung in the dojo since (WALL, which you ask him about the
// night before); he goes back for them while you are down in the vault, and climbs out to you with them on his back. What becomes of the Ledger is the first thing you decide as a Knight (game/pages.js).
// It is the scene you give Tavi one day (data/tavi-scenes.js `knight`): the same words, said by you. Edit freely; plain data, no imports.

const VAEL = 'MASTER VAEL', ILSA = 'ILSA VENN', HERO = 'YOU';
const vael = (say, more) => ({ who: VAEL, say, ...more }), you = (say, more) => ({ who: HERO, say, ...more }), ilsa = (say, more) => ({ who: ILSA, say, ...more });
// (only to a Jedi with no lightsaber of their own yet, game/first-blade.js; `own`: only to one who has)
const lent = (line) => ({ ...line, lent: 1 });

// she gets up and goes, on her way out through the door in the north wall. pace: m/s · by: s after which she goes, whatever is still being said
export const LEAVE = { knee: 1.1, door: [10, 29.9], pace: 3.1, by: 9 };
// where he stands to watch, and how he walks (m/s)
export const VAEL_AT = { watch: [0, 11], pace: 2.6 };
// the lamps out, for the last remotes (world/atmosphere.js setMood). remotes: how far down
export const LAMPS_OUT = { mood: { fill: 0.34, sun: 0.1, rim: 0.75, sky: 0.3, lamps: 0.1, blade: 1.5, fog: 0x07060c }, remotes: 0.72, ease: 1.3 };

// the seven on the dojo's north wall, by the door Ilsa goes out of: a board of twelve pegs in two rows. at: its middle · gap: m between two pegs
export const WALL = { at: [6.35, 2.3, 29.75], gap: 0.36, row: 0.62, size: 1.4 };

export const TRIALS = {
  // the remotes. waves: how many come at once (a guard only held stops a bolt; one raised as it comes, or a cut, sends it back) · dark: from which one on the lamps are out · by: s before he calls a wave off
  skill: { waves: [1, 3], dark: 1, every: 2.0, tell: 0.7, dmg: 3, spd: 15, by: 40, first: 1.2,
    how: 'SEND THEIR BOLTS BACK', key: 'TAP RIGHT MOUSE AS THEY COME',
    open: [ilsa('Fine. That one is yours. Do not get used to it.'), vael('Enough for tonight. Ilsa, a word.'), ilsa('Not tonight, Master. I have somewhere to be.'),
           vael('Then you. Stay on the mat.'), you('Did I do something wrong?'), vael('No. Three small things, and then you can sleep.'),
           lent(vael('Wood will not do for the first. Here. Take mine.')), lent(you('Your lightsaber?')), lent(vael('I expect it back.'))],
    next: [vael('Now without the lamps.')], late: [vael('Enough. They are more tired than you are.')],
    done: [vael('Good. You listened for them.'), lent(you('It weighs nothing.')), lent(vael('The blade is light. The rest you will find out. Give it here.'))] },
  // the stones: where each stands, its size (m across and high) and s to raise it. The last is the one he sits on: `his`
  weight: { stones: [{ at: [-4.2, 4.4], r: 0.5, h: 0.62, time: 1.3 }, { at: [4.2, 4.4], r: 0.68, h: 0.8, time: 1.9 }, { at: [0, 6.2], r: 0.95, h: 0.6, time: 2.7, his: true }],
    lift: 1.7, reach: 3.4, fetch: 1.7, from: [0, 27], by: 40, hang: 2.6,
    how: 'RAISE THE STONES', key: 'HOLD F BESIDE ONE',
    open: [vael('These were here before the temple was. Ask them to get up.')],
    his: [vael('This one is mine. I am heavier than I look.')], late: [vael('Leave it. The stone has made its point.')],
    done: [vael('Very good. Now put me down. Gently.'), you('Those lightsabers by the door. Whose were they?', { gap: 0.6 }), vael('Friends. After the Purge I went looking for them. That is all I found.')] },
  // his blade, three times: in front, from the side, and from behind. stops: m from you it is made from · still: m you may move
  still: { cuts: [0, 1.7, Math.PI], stops: 2.45, still: 0.45, wait: [0.9, 1.7], by: 80,
    how: 'BLADE OUT, AND DO NOT MOVE', bare: 'DO NOT MOVE', key: 'PRESS Z', on: 'STAND STILL',
    open: [{ ...vael('The last one is the hardest. Put your blade out, and do not move.'), own: 1 }, lent(vael('The last one is the hardest. Empty hands, and do not move.')), you('That is all?'), vael('Everybody says that.')],
    behind: [vael('And the one you cannot see.')], bad: [vael('You moved. So would I have. Again.')], late: [vael('That will do. Nobody stands still for me twice.')],
    done: [you('I knew you would stop.'), vael('No. You decided I would. That is the whole of it.'),
           you('So am I a Knight?'), vael('Tomorrow night. Both of you, on this mat.'), you('Ilsa will be here?'), vael('I have asked her to be.')] },
};

/* THE KNIGHTING. Its frame is the middle of the terrace over the holy city (world/arenas/archive-route.js), turned so the city is behind
   him and the way out of the burning temple behind you. y: the terrace's floor
   come: he climbs out after you, from there, round you by `by`, at `pace` m/s · smoke: the light while it plays (world/atmosphere.js
   setMood) · glow: what the blades give back of it, all of them lit · face: a light on yours
   ring: how many places there are and which of them are filled, how far out they stand, how high their hilts hang (m), s between one
   lighting and the next · roll: where he has laid the cloth he carried them in, and how he wore it on the way */
export const KNIGHTING = {
  at: { x: 0, y: 4.05, z: -132.7, yaw: 0 },
  come: { from: [-1.2, 7.4], by: [-2.0, 1.5], pace: 3.2 },
  smoke: { fill: 0.4, sun: 0.16, rim: 0.8, sky: 0.3, blade: 1.5, fog: 0x1a0e0c }, dark: 0.78, ease: 0.8, glow: { fill: 1.0, sky: 0.6, rim: 1.1 },
  face: { at: [-1.3, 2.0, -0.2], color: 0xcfe0ff, I: 4.2, reach: 6 },
  roll: { at: [1.15, 0.35], yaw: 0.5, back: [0, 1.5, -0.3], tilt: 0.75 },
  ring: { places: 12, filled: [0, 2, 3, 5, 7, 8, 10], r: 4.1, y: 1.02, each: 0.36, fly: 2.0, colors: [0x59a8ff, 0x62e06a, 0x4a86ff, 0x59a8ff, 0xffd86a, 0x62e06a, 0x59a8ff, 0xa878ff, 0x62e06a, 0x4a86ff, 0x59a8ff, 0x62e06a] },
  scene: {
    you: [0, null, 1.35, Math.PI], party: [[-2.3, null, 2.7, 2.6], [2.3, null, 2.7, -2.6], [0, null, 3.6, Math.PI]], out: [0, 1.6, Math.PI], gap: 0.5,
    shots: {
      come: { from: [2.5, 1.75, -2.3], to: [-0.5, 1.6, 3.4], fov: 46, push: 0.05 },
      vael: { from: [0.95, 1.95, 1.75], to: [0, 2.12, -0.1], fov: 36, push: 0.06 },
      cloth: { from: [2.5, 1.15, 1.75], to: [1.05, 0.12, 0.25], fov: 40, push: 0.08 },
      ring: { from: [0.4, 3.3, 9.6], to: [0, 1.5, -1.6], fov: 50, push: 0.1 },
      you: { from: [-0.95, 1.95, -0.35], to: [0.04, 2.12, 1.35], fov: 38, push: 0.05 },
      wide: { from: [-2.7, 1.4, 2.7], to: [0.1, 1.35, 0.4], fov: 44, push: 0.08 },
      blade: { from: [2.5, 1.55, 1.7], to: [0, 1.38, 0.95], fov: 40, push: 0.06 },
      over: { from: [-1.35, 1.25, -0.55], to: [0.02, 1.5, 1.35], fov: 40, push: 0.06 },
      rise: { from: [-2.0, 1.25, -0.5], to: [0.05, 1.62, 1.35], fov: 46, push: 0.05 },
      gone: { from: [1.4, 1.9, 0.4], to: [-0.6, 2.6, 7], fov: 44, push: 0.06 },
      end: { from: [0.3, 2.4, 8.2], to: [0, 2.1, -4], fov: 46, push: -0.08 },
    },
    // he climbs out to you. own: what he says next to a hero who has no lightsaber of their own yet, and builds it then (game/ceremony.js)
    meet: [
      { shot: 'come', act: 'come', for: 3.6 },
      vael('You met her alone, in the dark, and you came back up.', { shot: 'vael' }),
      vael('I have no test harder than that one.', { gap: 0.8 }),
    ],
    own: [
      you('She broke the sword.'), vael('It was only ever a sword.'),
      vael('But a Knight carries a lightsaber of their own. Kneel down here, and build it.', { gap: 0.8 }),
    ],
    // new: the line after `friends`, for the saber that has just been built
    new: vael('There is a little of each of them in yours.', { gap: 0.7 }),
    beats: [
      vael('There should be twelve of them standing round you for this.', { shot: 'vael' }),
      vael('I found seven.', { shot: 'cloth', gap: 0.5 }),
      { shot: 'ring', act: 'ring', for: 5.4 },
      you('You went back into the fire for them.', { shot: 'you' }),
      vael('They are friends. They would have liked you.', { shot: 'vael', gap: 0.7, friends: true }),
      { shot: 'wide', ask: 'kneel' }, { act: 'kneel', for: 1.7 },
      vael('By the right of the Council.', { shot: 'blade', act: 'right', for: 3.0 }),
      vael('By the will of the Force.', { shot: 'over', act: 'left', for: 3.2, gap: 0.6 }),
      vael('Rise, Knight of the Order.', { shot: 'vael', act: 'lift', gap: 0.4 }),
      { shot: 'rise', ask: 'standup' }, { act: 'rise', for: 1.8 },
      { shot: 'ring', act: 'salute', for: 3.0 },
      you('You were going to do this for both of us.', { shot: 'you', gap: 0.6 }),
      vael('Tonight. On the same mat.', { shot: 'vael', gap: 0.8 }),
      { shot: 'gone', for: 2.4 },
      { shot: 'end', act: 'out', for: 3.6 },
    ],
  },
};
