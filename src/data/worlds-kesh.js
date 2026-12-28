// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RED CANYONS OF KESH as open country (data/zones.js ZONES.kesh): the trooper's canyon (data/worlds.js MISSION_WORLDS.canyon, handed in here,
// so the rock is the rock you know) an hour after the sun has gone behind the spire. The sky does the work: orange low in the north-west, violet
// overhead, and the fires warmer than all of it. data/worlds.js has what each key means.

export const keshCanyons = (canyon, town) => ({
  ...canyon,
  sky: { painted: true, top: 0x1c2458, mid: 0x684a8c, horizon: 0xff9258, below: 0x5c4468, bands: 16, stars: 130,
    sun: { el: 0.07, az: 3.75, color: 0xffd0a0, halo: 0xff7a48, size: 26 },
    streaks: { color: 0xf08a78, count: 24 },
    cumulus: { count: 18, lit: 0xf49a84, mid: 0x9a6694, shade: 0x54487c, rim: 0x342f5c, lo: 0.2, hi: 0.8, size: 96, seed: 29 } },
  fog: 0x7c5c84, fogStart: 0.3, fogEnd: 2.4, haze: { len: 520, max: 0.6 },
  light: { sun: 0xffa87c, sunI: 1.3, dir: [-26, 22, -34], hemiSky: 0x9890f0, hemiGround: 0x7c5468, fill: 1.2, rim: 0xff9c6c, rimI: 0.65 },
  grade: { sat: 1.1, contrast: 1.05, shadow: 0xe4e0ff, high: 0xfff0dc },
  floor: { kind: 'sand', base: 0xa46e5c, seed: 77 }, outer: 0xa46a50,
  ground: { wear: 0x9a644c, drift: 0xd8a47c, foot: 0x5c3438, wind: 0.8 },
  backdrop: [],   // (the rock is the country: world/zones/kesh-walls.js. What stands past it: data/scale.js)
  pal: { ...town.pal, ...canyon.pal, rock: 0xc06a48, rockD: 0x9a5240, ledge: 0xc88a64, mesa: 0xb0603f, sea: 0x8a6c94, seaD: 0x34305c, spire: 0x5a5660, spireD: 0x3a3844, recess: 0x221c2a,
    canvas: 0xc4b498, canvasD: 0xa08c70, clay1: 0xd8b894, clay2: 0xc89c74, clay3: 0xb08660, adobe: 0xd8b48c, adobeD: 0xb48c68, rose: 0xc88a68, stone: 0xb4947c, stoneD: 0x8a6c60, pale: 0xe0ccb0, trim: 0x6a4030, tile: 0x2a7a80, teal: 0x2a7a80, red: 0x9c3a2c, gold: 0xd09030, goldD: 0x986830,
    wood: 0x7a5640, woodD: 0x543828, bark: 0x7a5640, leaf: 0x6c8850, statue: 0xb4947c, statueD: 0x8a6c60, metal: 0x848088, metalD: 0x4c4850, hull: 0xb4b0ac, imp: 0xcfc8bc, impM: 0xa8a096, impD: 0x625c60, crate: 0x8c6a4c,
    cloth: 0xa43430, cloth1: 0xa43430, cloth2: 0x4c5a70, cloth3: 0xc88a34, cloth4: 0xd8c8a8, spice: [0xd8642c, 0xdf9a2e, 0xb93a2c], lamp: 0xffb060, window: 0xffb060, fire: 0xff9a40, hot: 0xff6a3a, gate: 0xffd088, crystal: 0x8ad8ff, kyber: 0x8ad8ff, beacon: 0xff5a40,
    bank: 0x8a5a44, foam: 0xd8c4b8, water: 0x3f8c94, waterD: 0x24586c, fall: 0xcfe8ec, wall: 0xd8b894, wallD: 0xb08660, roof: 0x8a4c38 },
  surf: { ...canyon.surf, kinds: {
    rock: ['rock', 'rockD', 'mesa', 'ledge', 'bank'], plaster: ['clay1', 'clay2', 'clay3', 'adobe', 'adobeD', 'rose'], stone: ['stone', 'stoneD', 'pale', 'statue', 'statueD', 'clay'], wood: ['crate', 'wood', 'woodD', 'bark', 'trim'], cloth: ['cloth', 'cloth1', 'cloth2', 'cloth3', 'cloth4', 'canvas', 'canvasD', 'tarp'], leaf: ['leaf'],
    metal: ['metal', 'metalD', 'hull', 'imp', 'impM', 'impD', 'red', 'gold', 'goldD', 'spire', 'spireD'] },
    stain: { ...canyon.surf.stain, plaster: 0x9c5c40, metal: 0x9a5838 }, dust: 0xc88a64, dustAmt: 0.4, shade: 0x8478d8 },
  ambient: { kind: 'dust', color: 0xffb080, count: 170, size: 0.14, opacity: 0.4 },
  sound: 'plains',
});
