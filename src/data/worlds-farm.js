// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE EMPTY FARMHOUSE (world/arenas/farmhouse.js, data/worlds.js has the keys a look can use): one room in the middle of fields
// nobody has cut, always at night. Cold and blue out there, and whatever is warm in here comes from the lamp.

export const FARM_WORLDS = {
  farmhouse: {
    sky: { painted: true, top: 0x070d22, mid: 0x142644, horizon: 0x30485e, below: 0x141e28, bands: 16, stars: 220,
      sun: { el: 0.42, az: 1.35, color: 0xeef0e0, halo: 0x7f9cb4, size: 20, kind: 'moon' },
      streaks: { color: 0x5c7c90, count: 12 },
      cumulus: { count: 8, lit: 0x3c5268, mid: 0x24384e, shade: 0x182838, rim: 0x16243a, lo: 0.12, hi: 0.4, size: 80, seed: 31 } },
    fog: 0x223448, fogStart: 0.9, fogEnd: 4.2, haze: { len: 170, max: 0.7 },
    light: { sun: 0xb8cdf0, sunI: 1.25, dir: [16, 30, 40], hemiSky: 0x7c98c4, hemiGround: 0x4a4236, fill: 0.85, rim: 0x9cc0f0, rimI: 0.35 },
    grade: { sat: 1.03, contrast: 1.06, shadow: 0xdfe8f8, high: 0xfff4e4 },
    floor: { kind: 'sand', base: 0x5c5a40, hi: 0x6c6a4a, line: 0x46462f, seed: 23 },
    outer: 0x4c4c38, outskirts: false,
    ground: { wear: 0x4a4634, drift: 0x70694c, foot: 0x2c2a20, wind: 0.6, streets: [[[-0.16, 0.24], [-0.16, 0.5], [-0.1, 1], 2.4]] },
    pal: { plaster: 0xb8ab90, plasterD: 0x8f8268, timber: 0x6e5238, timberD: 0x46331f, board: 0x7c6146, boardD: 0x67503a, stone: 0x7c7a74, stoneD: 0x5a5954, thatch: 0x6a5c3a, cloth: 0x7a4a3c, sheet: 0xb0a890, tin: 0x8a8f94, lamp: 0xffc070, straw: 0xa89058 },
    surf: { kinds: { stone: ['stone', 'stoneD', 'plaster', 'plasterD'], metal: ['tin'], wood: ['timber', 'timberD', 'board', 'boardD'], cloth: ['cloth', 'sheet', 'thatch'] },
      stain: { stone: 0x6a5c44, metal: 0x6a4a34, wood: 0x30241a, cloth: 0x5a4a34 },
      dust: 0x9a9078, dustAmt: 0.2, shade: 0x8aa8d0, hatch: 0.14 },
    backdrop: [ { kind: 'dunes', count: 14, r: [1.9, 2.8], h: 3, color: 0x33402f, seed: 7 } ],
    ambient: { kind: 'dust', color: 0xffe0b0, count: 30, size: 0.07, opacity: 0.35 },
    mist: false,
    hazards: { barrel: 0x6a4a2a },
    beats: { fog: 0x223448, fill: 0.85, tint: 0xffd0a0 },
    sound: 'plains',
  },
};
