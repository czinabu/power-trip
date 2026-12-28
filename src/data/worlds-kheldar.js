// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KHEL DAR BY NIGHT as open country (data/zones.js ZONES.kheldar): the port of the Mandalorian's chase (data/worlds.js MISSION_WORLDS.pursuit,
// handed in here, so its old quarter is the town you know) at two in the morning in the rain. There is no sun: a cold sea-green sky with the city's
// amber on the underside of it, and everything warm is a lamp. data/worlds.js has what each key means.

export const kheldarNight = (port, town) => ({
  ...port,
  sky: { painted: true, top: 0x071419, mid: 0x123038, horizon: 0x4c5048, below: 0x16282c, bands: 16,
    streaks: { color: 0x2c4a50, count: 26 },
    cumulus: { count: 34, lit: 0x6a5648, mid: 0x3a4a4c, shade: 0x203a40, rim: 0x0e2026, lo: 0.16, hi: 0.9, size: 104, seed: 41 } },
  fog: 0x1f4148, fogStart: 0.16, fogEnd: 1.7, haze: { len: 420, max: 0.82 },
  light: { sun: 0xb8d8e0, sunI: 0.95, dir: [18, 40, 16], hemiSky: 0x6ca4ac, hemiGround: 0xb0704c, fill: 2.3, rim: 0xffa860, rimI: 0.85 },
  grade: { sat: 1.12, contrast: 1.07, shadow: 0xd8f0f4, high: 0xffeed8 },
  floor: { kind: 'flagstone', base: 0x3c474b, seed: 17 }, outer: 0x1c2a2e,
  ground: { wear: 0x2c363a, drift: 0x4c5a5c, foot: 0x141c20, wind: 0.2 },
  backdrop: [], warfront: undefined, beats: undefined,   // (the city past the edge is the city: world/zones/kheldar-sets.js)
  pal: { ...town.pal, ...port.pal,
    wallA: 0x6e5e52, wallB: 0x74827f, wallC: 0x74564a, wallD: 0x8a5048, tower: 0x20282e, towerD: 0x12181c, holo: 0x58d8e8, sea: 0x0a1a1e, seaL: 0x2c5a5c,
    shop1: 0xffb45c, shop2: 0x86ccc0, shop3: 0xff6a48,
    clay1: 0xa88a70, clay2: 0x987258, clay3: 0x8a6a5c, stone: 0x6c7270, stoneD: 0x3e484a, pale: 0xb8a890, trim: 0x40383a, tile: 0x24707a, teal: 0x24707a, red: 0x9a3c30, gold: 0xc08a38, goldD: 0x7c5a30, recess: 0x12181c,
    rock: 0x6c665e, rockD: 0x4a4a48, statue: 0x8a7c6c, statueD: 0x5c564e, wood: 0x6a5240, woodD: 0x3e3230, bark: 0x5c4838, leaf: 0x3c6450, metal: 0x64727a, metalD: 0x36424a, hull: 0xa0a4a0, imp: 0xa4a8a8, impM: 0x7c8688, impD: 0x343e46, crate: 0x7a5e48,
    cloth: 0xa83c30, cloth1: 0xa83c30, cloth2: 0x24707a, cloth3: 0xc88a34, cloth4: 0x9c9484, canvas: 0x9c9484, spice: [0xd8642c, 0xdf9a2e, 0xb93a2c], lamp: 0xffb868, window: 0xffb868, fire: 0xff9a40, hot: 0xff6a3a, gate: 0xffd088, crystal: 0x8ad8ff, kyber: 0x8ad8ff, beacon: 0xff5a40,
    water: 0x1c4a50, waterD: 0x0c2428, wall: 0x7a6858, roof: 0x3c4c50 },
  surf: { ...port.surf, kinds: {
    plaster: ['clay1', 'clay2', 'clay3', 'wall', 'wallA', 'wallB', 'wallC', 'wallD', 'rose'], stone: ['stone', 'stoneD', 'pale', 'statue', 'statueD', 'rock', 'rockD', 'teal', 'tile'], wood: ['crate', 'wood', 'woodD', 'bark', 'trim'], cloth: ['cloth1', 'cloth2', 'cloth3', 'cloth4', 'canvas'], leaf: ['leaf'],
    metal: ['metal', 'metalD', 'hull', 'imp', 'impM', 'impD', 'red', 'gold', 'goldD', 'tower', 'towerD'] },
    stain: { ...port.surf.stain, plaster: 0x2c3a3c, metal: 0x6a4030, stone: 0x243436 }, dust: 0x24383c, dustAmt: 0.3, shade: 0xc4d2ce },
  // (the rain you see is its own, so it can stop under the ship: world/zones/kheldar-sets.js. This keeps the ground wet and the sound of it)
  ambient: { kind: 'rain', color: 0xa8d0d4, count: 12, size: 0.1, opacity: 0.4 },
  sound: 'temple',
});
