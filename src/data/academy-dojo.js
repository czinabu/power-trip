// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PRACTICE FLOOR: Six's sandbox (data/sandbox.js), a room of the academy on Mustafar. The dojo's own build (world/arenas/dojo.js) in
// black stone and iron, with the lava's red in its windows and the lamps burning low.
import { TYTHON_DOJO as D } from './worlds.js';

export const ACADEMY_DOJO = { ...D,
  sky: { top: 0x180a12, horizon: 0x8a2c18, below: 0x5a1a10, bands: 5, stars: 0 }, clear: 0x180a12, fog: 0x34181c, fogStart: 1.4, fogEnd: 4.6,
  light: { ...D.light, sun: 0xffd4b8, sunI: 2.0, dir: [-12, 40, 18], hemiSky: 0xb4b8d8, hemiGround: 0x8a5848, fill: 1.15, rim: 0xff6a4a, rimI: 0.6 },
  grade: { sat: 1.05, contrast: 1.07, shadow: 0xf0dcec, high: 0xffece0 },
  floor: { ...D.floor, base: 0x6c5c60 }, outer: 0x2a1a1c, ground: { ...D.ground, wear: 0x3a2628, drift: 0x6c4c48, foot: 0x1c1014 },
  pal: { ...D.pal, wood: 0x5c4c54, woodD: 0x2c2228, panel: 0x9c8c8c, crest: 0x1c0c0c, boards: 0x2a1e22, mat: 0x9c8a84, matHi: 0xa8968e, matLo: 0x8a7872, inlay: 0x9c2420,
    gold: 0x9c7a54, metal: 0x807880, blue: 0x7c2420, moon: 0xff7a4c, sunlit: 0xff8c5c, city: 0x8c3420, cityD: 0x4c1c18, paper: 0xc8703c, lamp: 0xffb060, peaks: [0x6c2c28, 0x481c20, 0x301418], snow: 0xff8c4c },
  beats: { fog: 0x34181c, fill: 1.0, tint: 0xffc8a8 } };
