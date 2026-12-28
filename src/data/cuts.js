// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A KILLING LIGHTSABER CUT TAKES OFF, and how the pieces go (enemies/scars.js). Looks only.
// Metres are a trooper's, and grow with the body. Seconds are the world's own time.
export const CUTS = {
  // the odds a killing cut goes clean through, rather than burning a deep line in
  odds: { light: 0.6, heavy: 0.8, finisher: 1, off: 0.6, thrown: 0.75, sweep: 0.75, dark: 0.75, air: 0.9 },
  through: 0.7,        // from these odds up a blow carries on through everything its blade reaches; under it, the first part it meets
  most: 3,             // parts one blow may take
  // how much of its plane a blade cuts: along the blade past its ends, and behind where it first touched
  reach: { ends: 0.14, behind: 0.22, ahead: 1.1 },
  // where along each part a cut may fall (0 the joint, 1 the next one), so none runs through the joint itself, and how square to
  // it the plane must be (1 square, 0 along it: a blade running down an arm slants through it instead)
  along: { arm: [0.12, 0.88], fore: [0.12, 0.86], head: [0.24, 0.34], waist: [0.1, 0.72], leg: [0.16, 0.88], shin: [0.12, 0.88] },
  square: { arm: 0.5, fore: 0.5, head: 0.86, waist: 0.55, leg: 0.6, shin: 0.55 },
  // how a piece leaves: m/s along the blade's way and up, and rad/s it turns over that way (a loose part of its own: `stray`)
  fly: {
    small: { go: [2.2, 3.6], up: [1.6, 3], turn: [5, 9], stray: 2.5 },
    head:  { go: [1.6, 2.6], up: [2.4, 3.4], turn: [4, 7], stray: 2 },
    waist: { go: [1.3, 2], up: [0.7, 1.4], turn: [1.6, 2.6], stray: 0.5 },
  },
  // the wound: how hot it starts (over 1 the bloom catches it), how long it glows and smokes
  heat: 2.6, cool: 2.6, smoke: 1.8,
};
