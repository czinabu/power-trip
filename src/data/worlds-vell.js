// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VELL as open water (data/zones.js ZONES.vell): the storm sea of the Mandalorian's prison barge (data/worlds.js MISSION_WORLDS.barge, handed in here,
// so the steel, the rust and the lamps are the ones you know), by day. The weather never lifts, but far off in the north, under the edge of it, there
// is a strip of clear gold sky, and every wave that comes at you comes with the light behind it. data/worlds.js has what each key means.

import { SUN } from './zone-vell.js';

export const vellSea = (barge, town) => ({
  ...barge,
  sky: { painted: true, seed: 41, top: 0x141b24, mid: 0x28333d, horizon: 0x56646a, below: 0x2c4248, bands: 18,
    sun: { az: -1.42, el: 0.12, color: 0xfff0cc, halo: 0xffd08a, size: 17 }, streaks: { color: 0x1c262f, count: 60 },
    cumulus: { count: 40, lit: 0x5c6466, mid: 0x36424b, shade: 0x222d36, rim: 0x161e27, lo: 0.1, hi: 0.9, size: 150, seed: 19 } },
  fog: 0x64747a, fogStart: 0.14, fogEnd: 1.6, haze: { len: 900, max: 0.8 },
  light: { sun: 0xffe6bc, sunI: 1.9, dir: SUN, hemiSky: 0xb4ccd8, hemiGround: 0x8a9490, fill: 1.95, rim: 0xffd290, rimI: 0.9 },
  grade: { sat: 1.04, contrast: 1.08, shadow: 0xe2ecec, high: 0xfff4e0 },
  floor: { kind: 'deck', base: 0x62747e, stripe: 0xe0a640, seed: 23 }, outer: 0x1e4254, ground: { wear: 0x4a5a66, drift: 0x7e9298, foot: 0x1c2a40, wind: 0.6 },
  backdrop: [], warfront: undefined, beats: undefined, mist: undefined, hazards: undefined, outskirts: undefined, shafts: undefined,
  pal: { ...town.pal, ...barge.pal,
    sea: 0x1f5552, seaD: 0x0b2530, seaG: 0x5fc59a, foam: 0xe8f0ea, gold: 0xffc46a, skyLow: 0x7f8a86, skyHigh: 0x2c3a44, weed: 0x34443a, globe: 0x10262e,
    wash1: 0xd8d4c4, wash2: 0xc09478, wash3: 0x9cb0ac, wash4: 0xd0b878, turf: 0x66704c, tar: 0x343a40, net: 0x7c8a74, sand: 0x6a6656, deck: 0x4a5358, quay: 0x6a6d64, plate: 0x646d72,
    rock: 0x545c5c, rockD: 0x424a4e, stone: 0x868880, stoneD: 0x5e645f, pale: 0xd8d6ca, statue: 0x868880, statueD: 0x5e645f, clay1: 0xd8d4c4, clay2: 0xc09478, clay3: 0x9cb0ac, wall: 0x868880, wallD: 0x5e645f, trim: 0x5e645f, tile: 0x3c7c8a, teal: 0x3c7c8a, roof: 0x343a40,
    metal: 0x84908f, metalD: 0x4a545a, rust: 0x94563a, hull: 0x76807e, hullB: 0x39464c, hullD: 0x4e3a34, imp: 0xa2a8a8, impM: 0x84908f, impD: 0x565e64, stripe: 0xd89a34, red: 0xb04330, goldD: 0xa07838, recess: 0x182026, crate: 0x6c7a70,
    wood: 0x8a7258, woodD: 0x54483c, bark: 0x54483c, leaf: 0x66704c, cloth: 0xb04330, cloth1: 0xb04330, cloth2: 0x3c7c8a, cloth3: 0xd8a040, cloth4: 0xc8c4b4, canvas: 0xc8c4b4, spice: [0x9a8a70, 0x7c705c, 0x686050],
    lamp: 0xffdf9c, window: 0xffdf9c, fire: 0xffb060, hot: 0xff7a4a, gate: 0xffe0a0, crystal: 0x8ad8ff, kyber: 0x8ad8ff, beacon: 0xff4a34, cell: 0x86c0d8 },
  surf: { ...barge.surf, kinds: {
    rock: ['rock', 'rockD', 'sand', 'quay'], stone: ['wall', 'wallD', 'stone', 'stoneD', 'pale', 'statue', 'statueD', 'clay1', 'clay2', 'clay3', 'wash1', 'wash2', 'wash3', 'wash4', 'tile', 'teal', 'weed'], metal: ['metal', 'metalD', 'rust', 'hull', 'hullB', 'hullD', 'deck', 'plate', 'imp', 'impM', 'impD', 'red', 'goldD', 'trim', 'globe', 'stripe'],
    cloth: ['cloth', 'cloth1', 'cloth2', 'cloth3', 'cloth4', 'canvas'], wood: ['crate', 'wood', 'woodD', 'bark', 'tar', 'net'], leaf: ['leaf', 'turf'] },
    stain: { metal: 0x94563a, rock: 0x34443a, stone: 0x4c5c50 }, dust: 0x9aa8a0, dustAmt: 0.14, shade: 0x9ab4c8, hatch: 0.12 },
  ambient: { kind: 'snow', color: 0xe4ece8, count: 260, size: 0.11, opacity: 0.4 },   // (spray in the wind)
  storm: { every: [14, 30], fill: 1.7, sky: 1.15, ramp: 2, fogFlash: 0.3, color: 0xe6ecff }, sound: 'plains',
});
