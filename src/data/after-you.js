// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AFTER YOU: the clones find the Jedi (the mission: data/missions-jedi.js after-you; played by game/after-you.js; the place:
// world/arenas/sallow.js). The transport that got away from the refuge has gone quiet, and the last word from it was a ferry landing
// nobody uses. You look it over, you follow what you find to the only door, and a dozen clones are standing between you and it.
//
// THE DOORKEEPERS: clones who had the chip cut out, or cut it out of each other, and who have walked the hunted from one safe house to
// the next for eight years. One yellow line on the helmet: light down the edge of a door somebody left open (enemies/outfit.js).
//   SEXTON   their Commander. His chip came out a day after the order did, and he had already shot his General
//   HINGE    carries the children · WICK still has his chip, and gives his rifle to somebody else to sleep · NEEDLE their medic, no clone
// The trooper tells each of his men what to do. A Jedi has all of them at once, and only as a whole (data/battalion.js).
//
// Every place in a scene is in its own frame: x to the right of it, y up, z out in front. Edit freely.

import { SALLOW_SPOTS } from '../world/arenas/sallow.js';

const VAEL = 'MASTER VAEL', SEX = 'COMMANDER SEXTON', HERO = 'YOU', HINGE = 'HINGE', WICK = 'WICK', NEEDLE = 'NEEDLE';
const by = (who) => (say, o) => ({ who, say, ...o });
const vael = by(VAEL), sex = by(SEX), you = by(HERO), hinge = by(HINGE), wick = by(WICK), needle = by(NEEDLE);
const DOOR = SALLOW_SPOTS.door;

export const SEXTON = SEX;
// the Commander with his helmet still on, and the rest of them round the yard (each in the paint of the legion he left)
const paint = (cloth, o) => ({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth, door: true, ...o });
export const HELM = paint(0x8f9296, { variant: 1 });

export const SEARCH = {
  near: 2.9,                               // m from a thing you can look at it
  // what there is to find, in the order you come on it
  signs: [
    { at: SALLOW_SPOTS.ramp, word: 'knock', hud: 'THE TRANSPORT IS HERE, AND DARK', sound: 'metal',
      say: [you('It is cold. Nobody has been in it since yesterday.'), vael('No bodies?'), you('No blood, either. They walked out.')] },
    { at: [-9.4, 1.2], word: 'look', hud: 'SMALL FOOTPRINTS IN THE MUD',
      say: [you('Somebody dropped a rag tooka. There are boots next to the small feet. A dozen pairs, all the same boot.'), vael('Troopers. Behind them?'), you('Beside them.')] },
    { at: [DOOR[0], DOOR[1] + 4.2], word: 'knock', hud: 'THE FERRY HOUSE · THE TRACKS GO IN' },
  ],
  doll: [-9.1, 1.9],
  hud: { title: 'FIND THE TRANSPORT', scene: 'THE FERRY HOUSE' },
  // the way they went, for the prints: from the ramp to the door
  prints: [[0.4, 13], [-3.6, 8.6], [-8.6, 2.6], [-6.4, -4], [-1.6, -9], [-0.6, -14.5], [-0.2, -20.4]],
};

/* ---------- THE DOOR. The frame: its sill, +z out into the yard ---------- */
export const YARD = {
  at: { x: DOOR[0], z: DOOR[1], yaw: 0 },
  you: [0, null, 4.5, Math.PI], party: [[-1.8, null, 6], [1.9, null, 6.2], [0.3, null, 7.4]], out: [0, 9.6, 0], gap: 0.3,
  // the men who were there all along: [where from, where to]
  men: [
    { t: paint(0x46587c, { variant: 3, scale: 1.06 }), from: [-8.6, 1.4], to: [-4.7, 3.4] }, { t: paint(0x7c4f86), from: [8.8, 1.2], to: [4.6, 3.2] },
    { t: paint(0xa8482e, { variant: 2 }), from: [-8.4, 9.6], to: [-5.4, 7.6] }, { t: paint(0x8f7a3a), from: [8.8, 10], to: [5.6, 8] },
    { t: paint(0x3f7f86, { variant: 1 }), from: [-5, 14.4], to: [-2.9, 11.2] }, { t: paint(0x5c6066, { variant: 2 }), from: [5.6, 14.6], to: [3.4, 11.4] },
  ],
  sexton: { from: [0.1, 0.35], to: [0.1, 1.5], aside: [-1.08, 0.72], hold: [-0.62, 1.3, 0.66] },
  hinge: { from: [0.5, 0.3], to: [1.15, 1.3] },
  shots: {
    wide: { from: [6.6, 3.9, 13.4], to: [-0.4, 1.1, 2.6], fov: 44, push: 0.05 },
    ring: { from: [1.5, 2.0, 1.7], to: [-1.3, 1.45, 8.4], fov: 46, push: 0.06 },
    hero: { from: [-0.75, 1.75, 2.35], to: [0.08, 1.9, 4.5], fov: 38, push: 0.06 },
    door: { from: [0.95, 1.95, 6.2], to: [0.0, 1.75, 1.2], fov: 38, push: 0.08 },
    face: { from: [0.62, 1.95, 3.0], to: [0.1, 1.98, 1.5], fov: 34, push: 0.1 },
    child: { from: [2.5, 1.35, 4.3], to: [0.78, 1.2, 1.2], fov: 38, push: 0.08 },
    two: { from: [3.7, 1.8, 4.7], to: [-0.4, 1.6, 2.5], fov: 42, push: 0.05 },
    sky: { from: [-1.8, 1.5, 0.9], to: [1.2, 5.4, 34], fov: 46, push: 0.04 },
    last: { from: [-2.1, 1.7, 2.3], to: [0.2, 1.88, 4.5], fov: 38, push: 0.08 },
  },
  beats: [
    { shot: 'wide', act: 'lamps', for: 1.9 },
    { shot: 'ring', act: 'come', ...vael('Those are clones. Knight, get out of there. Run.') },
    { shot: 'hero', act: 'ready', ask: 'draw' },
    { shot: 'hero', act: 'lit', for: 0.7 },
    { shot: 'door', act: 'out', ...sex('Hold your fire. All of you.') },
    { shot: 'hero', ...you('Where are the children?') },
    { shot: 'door', ...sex('Asleep. Most of them.') },
    { shot: 'hero', ...you('Take the helmet off and say that again.') },
    { shot: 'face', act: 'helm', for: 0.9 },
    sex('They took the chip out of me the day after the order. I had already shot my General.'),
    { shot: 'hero', ...you('Then what are you doing here?') },
    { shot: 'face', ...sex('Somebody left a door open for me, after that. I have been holding them ever since.') },
    { shot: 'child', act: 'child', ...hinge('She heard your lightsaber, General. She wanted to see it.'), after: 0.5 },
    { shot: 'last', ask: 'lower' },
    { shot: 'last', act: 'down', for: 0.9 },
    { shot: 'two', act: 'aside', ...sex('There is a fire in there. After you, General.') },
    { shot: 'last', ...you('I am not a general.') },
    { shot: 'sky', act: 'ship', for: 1.3 },
    wick('Commander! Lights over the water!'),
    { shot: 'face', act: 'face', ...sex('They have traced the transport. Twelve of us and a wall.') },
    { shot: 'last', ...you('Thirteen.'), after: 0.6 },
  ],
};

/* ---------- THE RAMP, once the landing is yours. The frame: in front of it, +z up into the ship ---------- */
export const RAMP = {
  at: { x: SALLOW_SPOTS.ramp[0], z: SALLOW_SPOTS.ramp[1] - 1.4, yaw: 0 }, near: 5,
  hud: { title: 'GET THE CHILDREN ABOARD', status: 'BACK TO THE RAMP' },
  you: [-2.0, null, 1.5, 1.35], party: [[-3.4, null, 0.4], [-3.1, null, 2.6], [-4.4, null, 1.6]], out: [-2.6, -2.4, 0.5], gap: 0.3,
  sexton: [1.95, 1.9], wick: [3.6, -0.7], needle: [4.7, -0.2], hinge: [-0.55, 2.0],
  hands: { you: [0.15, null, 0.0, 1.571], sexton: [1.32, 0.0] },   // where the two of you stand for the end of it
  kids: { n: 5, first: 3.4, gap: 1.15, speed: 1.25, lip: 2.7, top: 5.25, y: [0.3, 1.2] },   // z of the first of the file, and down from it · m/s · the ramp's foot and its top
  shots: {
    file: { from: [-3.6, 1.7, -2.4], to: [0.6, 1.15, 3.4], fov: 42, push: 0.06 },
    count: { from: [0.3, 1.95, 0.3], to: [1.95, 1.98, 1.9], fov: 38, push: 0.06 },
    last: { from: [1.5, 1.75, 4.3], to: [-0.6, 1.3, 1.1], fov: 44, push: 0.05 },
    wick: { from: [2.3, 1.75, 1.7], to: [4.1, 1.55, -0.6], fov: 42, push: 0.06 },
    you: { from: [-0.35, 2.05, 0.9], to: [-2.0, 2.12, 1.5], fov: 38, push: 0.06 },
    both: { from: [1.5, 1.85, 3.2], to: [0.72, 1.6, 0], fov: 41, push: 0.08 },
    his: { from: [0.1, 1.95, 1.25], to: [1.32, 1.95, 0.0], fov: 38, push: 0.06 },
    mine: { from: [1.45, 1.98, 1.35], to: [0.15, 2.06, 0.0], fov: 38, push: 0.06 },
    lift: { from: [-6.5, 1.3, -8.5], to: [0.4, 4.6, 9], fov: 50, push: 0.02 },
  },
  beats: [
    { shot: 'file', act: 'file', for: 1.6 },
    { shot: 'count', ...sex('Thirteen. Fourteen. Fifteen.') },
    { shot: 'last', act: 'sixteen', ...hinge('And one who would not leave without her tooka.') },
    { shot: 'count', ...sex('Sixteen. That is all of them.') },
    { shot: 'wick', act: 'rifle', ...wick('It is nearly morning, Needle. Your turn to mind this.') },
    { shot: 'wick', ...needle('Give it here. Go and sleep.') },
    { shot: 'you', ...you('Why does he hand over his rifle?') },
    { shot: 'count', ...sex('His chip is still in. She could not reach it. So he never sleeps armed, and he never sleeps near them.') },
    { shot: 'you', ...you('How did you find this ship?') },
    { shot: 'count', ...sex('A brother of ours shut its ramp from the outside, back at your refuge. Latch. We came to see it got where he was sending it.') },
    { shot: 'both', act: 'close', ...sex('There are sixty of us, in holes like this one. Say where you want us, General, and we go in ahead of you.') },
    { shot: 'mine', ...you('No. Beside me.') },
    { shot: 'both', act: 'offer', ask: 'hishand' },
    { shot: 'both', act: 'taken', for: 1.1 },
    { shot: 'his', ...sex('After you, then.') },
    { shot: 'lift', act: 'lift', for: 2.2 },
    vael('I told you to run from them. I would have been wrong for the rest of my life.'),
    { for: 1.4 },
  ],
};
