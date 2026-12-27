// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALT FLATS OF ORVANE, the two looks of the Mandalorian's prologue (world/arenas/saltflats.js; data/worlds.js has the keys
// a look can use). One place, twice: the night the freighter fell, lit by what is burning, and a clear morning five years
// on, the wreck rusted through and the salt washed pink by the sun coming up.

import { ORVANE_FLATS, ORVANE_NIGHT } from './lands.js';   // the country past the edge

const SURF = { kinds: { metal: ['hull', 'hullD', 'rust', 'band', 'stripe', 'inside'], rock: ['rock', 'salt', 0x5c4a68, 0x4c3e5c, 0xa85c44, 0x94504a], wood: ['crate'] } };

export const FLATS_WORLDS = {
  crashnight: {   // the night it fell: a violet sky full of stars, the wreck the only warm thing for a hundred kilometres
    sky: { painted: true, top: 0x0c1034, mid: 0x2c2c62, horizon: 0x8c5a78, below: 0x34304c, bands: 16, stars: 420,
      sun: { el: 0.42, color: 0xf0f0ff, halo: 0x8c9cdc, size: 15 },
      streaks: { color: 0x5c5490, count: 14 },
      worlds: [{ az: 2.7, el: 0.4, r: 52, color: 0xc8c0e4, color2: 0x8c7cb0, tilt: -0.38, ring: 0xd8d0f0, a: 0.75, seed: 5 }],
      cumulus: { count: 14, lit: 0x5c5890, mid: 0x443e74, shade: 0x2c2a58, rim: 0x1c1c42, lo: 0.3, hi: 0.8, size: 84, seed: 31 },
      ridges: [{ color: 0x4c4274, h: 0.06, seed: 9 }, { color: 0x383260, h: 0.035, seed: 3 }] },
    fog: 0x3c3a68, fogStart: 0.7, fogEnd: 3.4, haze: { len: 190, max: 0.76 },
    // moonlight from over the wreck's shoulder and firelight along the rims, so armour separates from the salt
    light: { sun: 0xc4ccff, sunI: 1.75, dir: [22, 38, 26], hemiSky: 0x8c94e4, hemiGround: 0x6c4c58, fill: 0.92, rim: 0xff9a58, rimI: 0.72 },
    grade: { sat: 1.12, contrast: 1.07, shadow: 0xe2e2ff, high: 0xfff0e0 },
    glow: 1.0,
    floor: { kind: 'salt', base: 0x6e6a88, hi: 0x9a96b8, line: 0x3e2a48, seed: 47 },
    outer: 0x7a7698, land: ORVANE_NIGHT, outskirts: false,   // (nothing but salt, all the way out)
    ground: { wear: 0x3c3444, drift: 0x9490b0, foot: 0x201a30, wind: 0.5,   // (wear: the furrow it ploughed, scorched)
      streets: [[[0.02, 1], [-0.04, 0.6], [0.04, 0.2], 11], [[0.04, 0.2], [0, -0.2], [0.02, -0.56], 13], [[-0.5, -0.5], [0, -0.52], [0.7, -0.5], 6]] },
    pal: { hull: 0x7c8494, hullD: 0x464a5c, rust: 0x6c4444, band: 0xb85a34, stripe: 0xe0a640, salt: 0x8c88a8, crate: 0x6c5c5c, rock: 0x5c4a68, inside: 0x4c4c60, recess: 0x140f1e, hot: 0xff7a2e, lamp: 0xffc070, fire: 0xff7a2a, ember: 0xffd27a, chalk: 0xe4e0f0, shaft: 0xffb070, metal: 0x7c8494 },
    surf: { ...SURF, stain: { metal: 0x3c2c3c, rock: 0x443c5c, wood: 0x342430 }, dust: 0x8c88ac, dustAmt: 0.42, shade: 0x8c8cf0, hatch: 0.24 },
    backdrop: [
      { kind: 'buttes', az: [0.7, 2.3, 3.6, -1.15, -2.1], r: [2.6, 3.4], h: [40, 74], w: [16, 26], slim: [0.2, 0.7], spur: 0.6, colors: [0x5c4a68, 0x4c3e5c], seed: 15 },
      { kind: 'arch', az: -1.62, r: 4.2, span: 60, h: 58, thick: 10, color: 0x5c4a68, seed: 9 },
      { kind: 'litter', n: 150, rock: [0x5c4a68, 0x4c3e5c], salt: 0x9a96b8, leaf: 0x4c4a60, clay: 0x5c4a5c, metal: 0x5c6078 },
      { kind: 'buttes', count: 9, r: [5.5, 9], h: [46, 110], w: [40, 85], slim: [0, 0.3], spur: 0.4, colors: [0x4c3e5c, 0x5c4a68], seed: 62 },
    ],
    ambient: { kind: 'embers', color: 0xff9a50, count: 150 },
    mist: { color: 0x6c6090, count: 34, size: 11, opacity: 0.16 },
    // whoever shot it down, still in the sky, and the burning trail it left across the flats
    warfront: { flyers: [{ kind: 'dropship', count: 1, alt: [44, 70], speed: [20, 30], every: [8, 13] }], blasts: 0.12, columns: 3, smoke: 0x241e30 },
    beats: { fog: 0x5c3c5c, fill: 1.06, tint: 0xffb080 },
    hazards: { barrel: 0xa33820 },
    sound: 'plains',
  },
  saltflats: {   // five years on, the morning of his finding day: long light over pale salt, the wreck gone to rust
    sky: { painted: true, top: 0x2c6cb0, mid: 0x7cc4d8, horizon: 0xffd6b4, below: 0xd8b8a8, bands: 16,
      sun: { el: 0.26, color: 0xfff4d0, halo: 0xffd090, size: 25 },
      streaks: { color: 0xfff0e0, count: 18 },
      worlds: [{ az: -1.5, el: 0.4, r: 52, color: 0xe8d6cc, color2: 0xb99ab0, tilt: -0.38, ring: 0xf4e6d8, a: 0.78, seed: 5 }, { az: -2.0, el: 0.55, r: 13, color: 0xe4e0ec, color2: 0xc4c0d4, a: 0.6, seed: 2 }],
      cumulus: { count: 16, lit: 0xfff6e6, mid: 0xf4cfc0, shade: 0xb0acd4, rim: 0x8494c8, lo: 0.4, hi: 0.9, size: 78, seed: 8 },
      ridges: [{ color: 0xe2c4c4, h: 0.045, seed: 13 }, { color: 0xe6c0ac, h: 0.022, seed: 4 }] },
    fog: 0xb8b0d0, fogStart: 0.9, fogEnd: 4.4, haze: { len: 210, max: 0.72 },
    light: { sun: 0xffdcae, sunI: 2.1, dir: [30, 26, 22], hemiSky: 0xacccfa, hemiGround: 0xa87c70, fill: 0.76, rim: 0xffd0a0, rimI: 0.4 },
    grade: { sat: 1.12, contrast: 1.07, shadow: 0xe6e8ff, high: 0xfff4e2 },
    glow: 0.7,
    floor: { kind: 'salt', base: 0xc4b6ae, hi: 0xf2ebe6, line: 0x94483c, seed: 47 },
    outer: 0xd8ccc4, land: ORVANE_FLATS, outskirts: false,
    ground: { wear: 0x94847c, drift: 0xe0d0c0, foot: 0x503c4c, wind: 0.9,
      streets: [[[0.02, 1], [-0.04, 0.6], [0.04, 0.2], 9], [[0.04, 0.2], [0, -0.2], [0.02, -0.56], 11], [[-0.31, 0.36], [-0.2, 0], [0, -0.5], 2.4]] },
    pal: { hull: 0xa89c90, hullD: 0x6c5850, rust: 0xb0562e, band: 0xc46a3e, stripe: 0xd8a040, salt: 0xe4d8c8, crate: 0x9c7450, rock: 0xa85c44, inside: 0x6c5c58, recess: 0x2c1e28, hot: 0xb0562e, lamp: 0xffc070, fire: 0xff8a3a, ember: 0xffd070, chalk: 0xfff8ec, shaft: 0xfff0d0, skye: 0xb0583a, metal: 0xa89c90 },
    surf: { ...SURF, stain: { metal: 0x94482c, rock: 0xd09a78, wood: 0x5c3420 }, dust: 0xe4ccb4, dustAmt: 0.62, shade: 0x9cacf4, hatch: 0.2 },
    backdrop: [
      { kind: 'buttes', az: [0.7, 2.3, 3.6, -1.15, -2.1], r: [2.6, 3.4], h: [40, 74], w: [16, 26], slim: [0.2, 0.7], spur: 0.6, colors: [0xa85c44, 0x94504a], seed: 15 },
      { kind: 'arch', az: -1.62, r: 4.2, span: 60, h: 58, thick: 10, color: 0xa85c44, seed: 9 },
      { kind: 'litter', n: 190, rock: [0xa85c44, 0x94504a, 0xb87a5a], salt: 0xf2eae4, leaf: 0x7c8a5a, clay: 0xb8683f, metal: 0x7a8a92 },
      { kind: 'buttes', count: 9, r: [5.5, 9], h: [46, 110], w: [40, 85], slim: [0, 0.3], spur: 0.4, colors: [0x94504a, 0xa85c44], seed: 62 },
    ],
    ambient: { kind: 'dust', color: 0xfff8ee, count: 170, size: 0.22 },
    warfront: { flyers: [{ kind: 'freighter', count: 1, alt: [80, 140], speed: [30, 50], every: [14, 22] }], blasts: 0, columns: 0, smoke: 0x6a5c54, epic: false },
    beats: { fog: 0xe8c8b0, fill: 1.03, tint: 0xffdcb4 },
    hazards: { barrel: 0xa33820 },
    sound: 'temple',
  },
};
