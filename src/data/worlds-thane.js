// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THANE as open country (data/zones.js ZONES.thane): the holdfast's cedar forest (data/worlds.js MISSION_WORLDS.holdfast, handed in here, so the
// bark and the stone are the ones you know) an hour after dawn. Under the trees it is green and dim, and the sun comes in ahead of you in long
// bars between trunks as wide as houses. data/worlds.js has what each key means.

import { ROADS, SIZE } from './zone-thane.js';

export const thaneForest = (fort, town) => ({
  ...fort,
  sky: { painted: true, top: 0x3f86b4, mid: 0x9ccfc4, horizon: 0xf6dca8, below: 0x8ca888, bands: 16,
    sun: { el: 0.42, color: 0xfff4d0, halo: 0xffd690, size: 20 }, streaks: { color: 0xf4f4e4, count: 14 },
    cumulus: { count: 20, lit: 0xfff6de, mid: 0xf2d4b2, shade: 0xa9b6cc, rim: 0x86a0bc, lo: 0.4, hi: 0.95, size: 96, seed: 9 } },
  fog: 0xa4c2a8, fogStart: 0.12, fogEnd: 1.55, haze: { len: 380, max: 0.78 },
  light: { sun: 0xffe0a4, sunI: 2.0, dir: [-26, 40, -34], hemiSky: 0xb4d4d0, hemiGround: 0x8a9060, fill: 1.75, rim: 0xffdc9c, rimI: 0.7 },
  grade: { sat: 1.1, contrast: 1.05, shadow: 0xdcecee, high: 0xfff2d4 },
  floor: { kind: 'grass', base: 0x5c7038, hi: 0x68793e, line: 0x40562e, seed: 33 }, outer: 0x4c6238,
  ground: { wear: 0x8c7650, drift: 0x8c9a50, foot: 0x34402c, wind: 0.5, streets: ROADS.map(([l, w]) => [...l.map(([x, z]) => [x * 2 / SIZE, z * 2 / SIZE]), w * 1.7]).concat([[[-0.44, -0.84], [0.45, -0.85], 30], [[-0.4, -0.95], [0.4, -0.94], 24]]) },
  backdrop: [], warfront: undefined, beats: undefined, mist: { color: 0xd8e4c4, count: 60, size: 16, opacity: 0.12 },   // (the forest goes on past the edge by itself: world/zones/thane-sets.js)
  grass: { root: 0x44582c, tip: 0x92a850, dry: 0xb8b058, height: [0.28, 0.72], cover: 0.42, density: 1.0, reach: 1.02, wind: 0.5, sway: 0.4, speed: 0.8, sheen: 0.3 },
  pal: { ...town.pal, ...fort.pal,
    bark: 0x84664e, barkD: 0x72563f, heart: 0xd0a874, heartD: 0xb08654, leaf: 0x3e7450, leafL: 0x64944e, leafD: 0x2c5a44, fern: 0x5c9048, moss: 0x7c9c42, crop: 0x90a848,
    wood: 0x9c7048, woodD: 0x6c4a34, rope: 0xc8b088, thatch: 0xb09858, thatchD: 0x8a7444, hide: 0x9a7450, hideD: 0x70503a,
    clay1: 0xc8b89c, clay2: 0xb8a486, clay3: 0xa08c70, stone: 0xbcb49e, stoneD: 0x96927e, pale: 0xdcd4bc, trim: 0x6c4a34, tile: 0x3c7c74, teal: 0x3c7c74, red: 0x9c3a34, gold: 0xd09a3a, goldD: 0x966a30, recess: 0x20241e,
    rock: 0x748478, rockD: 0x5a6a60, statue: 0xbcb49e, statueD: 0x96927e, metal: 0x747c80, metalD: 0x444c50, hull: 0xb4b8b4, imp: 0x9ca2a4, impM: 0x7c8488, impD: 0x4a5256, crate: 0x9c7048,
    cloth: [0x9c3a34, 0xe0a640], cloth1: 0x9c3a34, cloth2: 0x3c7c74, cloth3: 0xd8a040, cloth4: 0xdcd0b0, canvas: 0x9a7450, spice: [0xd8642c, 0xdf9a2e, 0xb93a2c],
    lamp: 0xffc060, window: 0xffc060, fire: 0xff9a48, hot: 0xff7a3a, gate: 0xffd088, crystal: 0x7af0d0, kyber: 0x8ad8ff, beacon: 0xff5a40, glow: 0x6cf0d0,
    bank: 0x6a6444, foam: 0xdcece0, water: 0x4c9a94, waterD: 0x2c6c70, fall: 0xe4f4f0, flower1: 0xf0e6c0, flower2: 0xe8a84c, flower3: 0xc08ad0, grass: 0x7c8c44, wall: 0x96927e, wallD: 0x7c7a68, roof: 0x8a7444 },
  surf: { ...fort.surf, kinds: {
    stone: ['stone', 'stoneD', 'pale', 'statue', 'statueD', 'clay1', 'clay2', 'clay3', 'rock', 'rockD', 'wall', 'wallD'], bark: ['bark', 'barkD'], leaf: ['leaf', 'leafL', 'leafD', 'moss', 'fern', 'crop', 'thatch', 'thatchD'], wood: ['wood', 'woodD', 'heart', 'heartD', 'trim', 'crate'],
    metal: ['imperial', 'beskar', 'metal', 'metalD', 'hull', 'imp', 'impM', 'impD', 'red', 'gold', 'goldD'], cloth: ['cloth', 'cloth1', 'cloth2', 'cloth3', 'cloth4', 'canvas', 'hide', 'hideD'] },
    stain: { stone: 0x7c9450, bark: 0x7c8c4c, leaf: 0x9cb458, wood: 0x5c3c28, metal: 0x8a5a3c, cloth: 0x5c4030 }, dust: 0x7c9048, dustAmt: 0.4, shade: 0x84a8c8 },
  ambient: { kind: 'dust', color: 0xfff0b8, count: 220, size: 0.17, opacity: 0.6 },
  sound: 'plains',
});
