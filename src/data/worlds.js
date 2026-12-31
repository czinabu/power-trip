// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WORLDS: the look of each arena (sky, light, fog, floor, prop palette, backdrop landmarks, ambient particles, and
// how the mood shifts as the fight climbs). Purely visual: layouts, collision, spawns and hazards live in the arena
// builders and LEVELS and are the same in every world. Edit colours freely.
//
// Three directions were prototyped; WORLD picks the one the game uses (the world lab can show any of them).
//   siege  — one temple world across one day: dawn courtyard → Imperial foundry at dusk → the burning city at night
//   worlds — three worlds on the road to the Sith: Jedha's holy city → Mustafar's forge → Exegol's storm
//   frozen — the ice world of Ilum: crystal temple → foundry cut into the glacier → frozen battlefield under aurora

export const WORLD_DIRECTIONS = {
  siege: {
    label: 'Siege of the Temple',
    temple: {
      sky: { top: 0x2a3f6a, horizon: 0xf0c8a8, below: 0x9a8c8c, bands: 7, stars: 30,
        sun: { el: 0.12, color: 0xffe2b8, halo: 0xffc898, size: 30 },
        clouds: { color: 0xf4d2bc, under: 0xb98a8e, count: 16, lo: 0.45, hi: 0.85 },
        ridges: [{ color: 0x8a7f96, h: 0.1, rough: 0.05 }] },
      fog: 0xc6aca8, fogStart: 0.72, fogEnd: 2.9,
      light: { sun: 0xffdcb4, sunI: 1.75, dir: [15, 34, 37], hemiSky: 0xb8c6e6, hemiGround: 0x5a4a44, fill: 0.78, rim: 0xffc0a0, rimI: 0.45 },
      floor: { kind: 'flagstone', base: 0x8f8575, seed: 4 },
      outer: 0x7a7066,
      pal: { stone: 0xa89c86, stoneD: 0x7c705e, trim: 0xd8b46a, banner: 0x7a2026, brazier: 0xff9a3a, inlay: 0xb08a3a },
      backdrop: [
        { kind: 'temple', az: -2.3, r: 2.2, scale: 1.1, color: 0x9a8e86, color2: 0xb0a49a, glow: 0xffd890 },
        { kind: 'towers', count: 26, r: [1.5, 2.6], h: [14, 36], color: 0x6c6c84, color2: 0x7c7890, windows: 0xffe0a8, skip: [[-2.3, 0.35]] },
        { kind: 'destroyer', az: -1.6, r: 2.2, y: 30, scale: 0.9, color: 0x8890a0, color2: 0x737b8c, glow: 0x9ad8ff },
      ],
      ambient: { kind: 'dust', color: 0xffe4c8, count: 120, size: 0.28 },
      beats: { fog: 0xd0a080, fill: 1.08, tint: 0xffd0a0 },
    },
    foundry: {
      sky: { top: 0x2a1a30, horizon: 0xff8a3a, below: 0x5a3020, bands: 7, stars: 10,
        sun: { el: 0.08, color: 0xffb060, halo: 0xff8040, size: 46 },
        clouds: { color: 0x6a3a3a, under: 0x3a2028, count: 18, lo: 0.4, hi: 0.9 },
        ridges: [{ color: 0x4a2a2a, h: 0.08, rough: 0.04 }] },
      fog: 0x8a4a34, fogStart: 0.72, fogEnd: 2.9,
      light: { sun: 0xffb478, sunI: 1.85, dir: [25, 36, -31], hemiSky: 0xd89a7a, hemiGround: 0x3a2018, fill: 0.9, rim: 0xff8a50, rimI: 0.55 },
      floor: { kind: 'deck', base: 0x4e4a4c, stripe: 0xd9a43a, seed: 9 },
      outer: 0x3a3030,
      pal: { metal: 0x58606a, metalD: 0x30343a, rust: 0x7a4e32, stripe: 0xd9a43a, molten: 0xff7a1e, beacon: 0xff5040 },
      backdrop: [
        { kind: 'stacks', count: 6, r: [1.4, 2.0], h: [22, 34], color: 0x3a3436, band: 0xd9a43a, glow: 0xff8a2a, smoke: 0x4a3a3a },
        { kind: 'towers', count: 22, r: [1.5, 2.6], h: [12, 30], color: 0x3a2e34, color2: 0x4a3a40, windows: 0xff9a4a },
        { kind: 'destroyer', az: 2.2, r: 1.45, y: 34, scale: 1.0, color: 0x5a5a66, color2: 0x4a4a56, glow: 0x9ad8ff },
      ],
      ambient: { kind: 'embers', color: 0xff7733, count: 190 },
      beats: { fog: 0x9a3a22, fill: 1.1, tint: 0xff8060 },
    },
    plains: {
      sky: { top: 0x0a0610, horizon: 0x9a3018, below: 0x2a1010, bands: 7, stars: 60,
        sun: { el: 0.5, color: 0xd8d0c8, size: 16, kind: 'moon' },
        clouds: { color: 0x4a2622, under: 0x24121a, count: 22, lo: 0.35, hi: 0.95 },
        ridges: [{ color: 0x2a1414, h: 0.06, rough: 0.05 }] },
      fog: 0x4a2020, fogStart: 0.72, fogEnd: 2.9,
      light: { sun: 0xffb0a0, sunI: 1.75, dir: [14, 50, 40], hemiSky: 0xc07a7a, hemiGround: 0x2a1418, fill: 0.98, rim: 0xff7050, rimI: 0.6 },
      floor: { kind: 'ash', base: 0x4a3c3c, seed: 13 },
      outer: 0x2e2224,
      pal: { stone: 0x5c4a4c, stoneD: 0x3e3032, dark: 0x1e1418, voidGlow: 0x9a3bff, beacon: 0x9a3bff },
      backdrop: [
        { kind: 'temple', az: -Math.PI/2, r: 2.1, scale: 1.0, color: 0x3a2a2c, color2: 0x2a1e20, glow: 0xff5a2a },
        { kind: 'towers', count: 30, r: [1.4, 2.6], h: [12, 34], color: 0x2a2024, color2: 0x342628, windows: 0xff6a2a, skip: [[-Math.PI/2, 0.35]] },
        { kind: 'destroyer', az: 0.4, r: 1.4, y: 36, scale: 1.1, color: 0x4a4650, color2: 0x3a3640, glow: 0xff7a5a },
        { kind: 'destroyer', az: 2.6, r: 1.6, y: 44, scale: 0.7, color: 0x4a4650, color2: 0x3a3640, glow: 0xff7a5a },
      ],
      ambient: { kind: 'ash', color: 0xb8a8a8, count: 200, size: 0.26, opacity: 0.6 },
      storm: { every: [4, 9], fill: 0.9, sky: 0.5, ramp: 2, color: 0xff9a6a },   // turbolaser flashes from the fleet overhead
      beats: { fog: 0x6a1a1a, fill: 1.05, tint: 0xff5a40 },
    },
  },

  worlds: {
    label: 'Road to the Sith',
    temple: {   // JEDHA — the holy city at golden hour
      sky: { painted: true, top: 0x34509c, mid: 0xd0a4a8, horizon: 0xffd894, below: 0xc89474, bands: 16,
        sun: { el: 0.2, color: 0xfff0c4, halo: 0xffb878, size: 26 },
        streaks: { color: 0xffdcb4, count: 18 },
        cumulus: { count: 20, lit: 0xffe4bc, mid: 0xf4b498, shade: 0xb4849c, rim: 0x866a9c, lo: 0.4, hi: 0.94, size: 84, seed: 23 } },
      fog: 0xe0b098, fogStart: 0.95, fogEnd: 4.2, haze: { len: 170, max: 0.7 },
      // a warm key on rose sandstone, a blue-violet fill: figures lift off the walls and the shade is a colour
      light: { sun: 0xffdca8, sunI: 2.05, dir: [15, 34, 37], hemiSky: 0xbcccf8, hemiGround: 0xa07c64, fill: 0.96, rim: 0x9ab4e8, rimI: 0.55 },
      grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4e2ff, high: 0xfff2dc },
      floor: { kind: 'flagstone', base: 0xb89c84, seed: 4 },
      outer: 0xb89074,
      ground: { wear: 0x9c7c68, drift: 0xe0bc94, foot: 0x4c3448, wind: 0.8,
        streets: [[[-1, 0], [-0.3, 0], 4], [[0.3, 0], [1, 0], 4], [[0, -1], [0, -0.3], 4]],
        plaza: { at: [0, 0], r: 9.5, stone: 0xd8bc9c, stone2: 0xc09c84, tile: 0xa83c34, tile2: 0xd8a448 },
        way: { x: 0, z0: 0.36, z1: 1, w: 5, stone: 0xd0b494, stone2: 0xb89880, tile: 0xa83c34 } },
      pal: { stone: 0xe0bc98, stoneD: 0xcc9c84, trim: 0xe0b458, banner: 0xa8342c, brazier: 0xffa040, inlay: 0xc08a3a, door: 0x6c4030,
        tile: 0x2c7c8c, dome: 0xe0a848, domeD: 0xa86c38, recess: 0x3c2838, lamp: 0xffcc78, leaf: 0x6c8c4c, clay: 0xb4603c, wood: 0x7c4c34, cloth: [0xa8342c, 0xe0a840, 0xf0dcbc, 0x2c7c8c] },
      surf: { kinds: { plaster: ['clay', 0xd8a88c, 0xe8c8a4, 0xc88c78], stone: ['stone', 'stoneD', 'tile', 'dome', 0xb08478, 0xc89c84], cloth: ['banner', 'cloth'], leaf: ['leaf'], wood: ['wood', 'door'], rock: [0xc07c64, 0xa86858], metal: [0xa8a4b4, 0x9088a0] },
        stain: { plaster: 0xb0604c, stone: 0x94605c, cloth: 0xe8c088, leaf: 0xa8b060, wood: 0x502c20, rock: 0xe0a880, metal: 0x9c6048 },
        dust: 0xe0b88c, dustAmt: 0.45, shade: 0xa8a4f0, hatch: 0.22 },
      backdrop: [
        // the holy city closes in round the courtyard: rose sandstone houses, gold domes and wind towers
        { kind: 'souk', h: [10, 20], w: [10, 15], gap: 9, streets: 24, rows: 2, domes: 0.34, towers: 0.3, colors: [0xd8a88c, 0xe8c8a4, 0xc88c78], domeColors: [0xe0a848, 0x2c7c8c, 0xe8c8a4], doors: [0xa8342c, 0x2c7c8c], recess: 0x3c2838, beam: 0x7c4c34 },
        // NiJedha's great wall, out past the houses
        { kind: 'ramparts', r: 2.6, segments: 30, h: 13, color: 0xc89c84, color2: 0xb08478, roof: 0xa8342c, gaps: [-2.4] },
        { kind: 'buttes', count: 9, r: [4.2, 6.5], h: [50, 95], w: [40, 70], slim: [0, 0.3], spur: 0.4, colors: [0xc07c64, 0xa86858], seed: 12 },
        { kind: 'dunes', seed: 0x36009d51, count: 10, r: [1.75, 2.0], h: 4, color: 0xd8b08c },
        // the Empire is already here: a Star Destroyer hangs over the holy city (the threat the campaign walks toward)
        { kind: 'destroyer', az: -1.8, r: 2.6, y: 26, scale: 1.2, color: 0xa8a4b4, color2: 0x9088a0, glow: 0x9ad8ff },
        // TOWERING (world/towering.js): the holy city's guardians, standing over the rooftops: you fight at their feet
        { kind: 'colossi', az: [0.7, 2.05, -0.55], r: 1.95, h: [82, 96], color: 0xc89c84, color2: 0xb08478, dark: 0x4a3440, metal: 0xe0a848 },
      ],
      hazards: { vent: 0x5a4430, ventIdle: 0x2a1e12, barrel: 0xa33820 },
      ambient: { kind: 'dust', color: 0xffe2b0, count: 130, size: 0.3 },
      // the occupation: TIE patrols over the holy city, the partisans hitting the garrison street by street (Rogue One)
      warfront: { flyers: [{ kind: 'tie', count: 2, wing: 2, alt: [35, 70], speed: [70, 100], every: [5, 10], fire: 0x5aff6a }],
        blasts: 0.45, tracers: { rate: 0.8, colors: [0xff3a2a, 0xff7a3a] }, columns: 3, smoke: 0x6a5460 },
      beats: { fog: 0xd88868, fill: 1.06, tint: 0xff9a68 },
    },
    foundry: {   // MUSTAFAR: the forge on the lava flats, violet basalt under an ash sky, everything lit from below by the melt
      sky: { painted: true, top: 0x1c1430, mid: 0x74304c, horizon: 0xff9448, below: 0x5c2830, bands: 16,
        streaks: { color: 0xc85c48, count: 24 },
        cumulus: { count: 30, lit: 0xe87c50, mid: 0x8c4050, shade: 0x482c4c, rim: 0x281c38, lo: 0.3, hi: 0.96, size: 96, seed: 19 } },
      fog: 0x843c44, fogStart: 0.72, fogEnd: 3.2, haze: { len: 210, max: 0.72 },
      // a cool rim from the ash sky against the lava's key, so troopers and the hero cut out of the red
      light: { sun: 0xffc090, sunI: 2.0, dir: [30, 38, -27], hemiSky: 0xb8a4dc, hemiGround: 0xa85c48, fill: 1.0, rim: 0x8ca4f0, rimI: 0.65 },
      grade: { sat: 1.1, contrast: 1.07, shadow: 0xe2dcff, high: 0xffeed8 },
      floor: { kind: 'basalt', base: 0x6c5c70, glow: 0xff7a1e, seed: 9 },
      outer: 0x4c3c50, outskirts: false,   // (the basalt walls and the lava flats are its land)
      ground: { wear: 0x504458, drift: 0x947c84, foot: 0x281c30, wind: 0.4,
        streets: [[[0, 1], [0, 0.45], [0, 0.18], 3], [[0, -1], [0, -0.18], 3], [[-1, 0], [-0.2, 0], 3], [[1, 0], [0.2, 0], 3]] },
      pal: { metal: 0x8088a0, metalD: 0x545870, rust: 0xa4583c, stripe: 0xe4a040, molten: 0xff7a1e, hot: 0xffd070, beacon: 0xff5040,
             iron: 0x4c4860, basalt: 0x78688a, basaltD: 0x5c5070, cloth: 0xa82c2c },
      surf: { kinds: { metal: ['metal', 'metalD', 'rust', 'stripe', 'iron'], rock: ['basalt', 'basaltD', 0x6c5c7c, 0x54486a], cloth: ['cloth'] },
        stain: { metal: 0xa8583c, rock: 0xb47c7c, cloth: 0xe0a070 },
        dust: 0x9c848c, dustAmt: 0.35, shade: 0xa898f0, hatch: 0.22 },
      backdrop: [
        { kind: 'volcano', az: 2.4, r: 2.6, scale: 0.75, size: 3000,   // a real Mustafar peak: kilometres across, kilometres off
          color: 0x54486a, lava: 0xff6a1a },
        { kind: 'buttes', count: 13, r: [2.4, 3.2], h: [44, 84], w: [16, 28], slim: [0.3, 0.8], spur: 0.5, colors: [0x6c5c7c, 0x54486a], seed: 6, skip: [[2.4, 0.4]] },
        { kind: 'stacks', count: 5, r: [2.0, 2.3], h: [34, 48], color: 0x545870, band: 0xe4a040, glow: 0xff8a2a, smoke: 0x6c4454, skip: [[2.4, 0.5]] },
        { kind: 'lavaflows', count: 9, lava: 0xff6a1a, crust: 0x3c2c3c, w: 1.6, reach: 3.2 },
        // TOWERING (world/towering.js): the crane spanning the floor
        { kind: 'gantry', axis: 'x', at: 0.25, y: 34, color: 0x545870, color2: 0x4c4860, stripe: 0xe4a040, lamp: 0xff5040 },
      ],
      // vents are lava geysers here: dark crust → amber warning → a molten burst
      hazards: { vent: 0x2e2626, ventIdle: 0x2a0e06, ventActive: 0xff8a2a, barrel: 0x8a3020 },
      ambient: { kind: 'embers', color: 0xff7733, count: 220 },
      // the mining works: shuttles ferrying ore, TIE escorts, the odd eruption out on the flats; no one fights here
      warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [45, 90], speed: [25, 40], every: [6, 14] }, { kind: 'tie', count: 1, wing: 2, alt: [50, 90], speed: [70, 100], every: [10, 18] }],
        blasts: 0.2, blastSize: 1.6, flash: 0xff5a1a, columns: 5, smoke: 0x2a2220 },
      beats: { fog: 0x7a2210, fill: 1.12, tint: 0xff6a40 },
    },
    plains: {   // EXEGOL — the Sith wastes under a lightning storm
      sky: { painted: true, top: 0x0a0f1a, mid: 0x26344a, horizon: 0x587088, below: 0x3a4a5e, bands: 16,
        streaks: { color: 0x4a5e76, count: 26 },
        cumulus: { count: 32, lit: 0x4a5e76, mid: 0x3c4e66, shade: 0x2c3c52, rim: 0x26344a, lo: 0.24, hi: 0.96, size: 100, seed: 19 } },
      // thick blue storm fog, as on the road to the Citadel (MISSION_WORLDS.approach): what's near reads clear, the rest is a shape
      fog: 0x50667e, fogStart: 0.06, fogEnd: 0.88, haze: { len: 50, max: 0.89 },
      light: { sun: 0xc8d8f0, sunI: 1.55, dir: [14, 50, 40], hemiSky: 0x8ca4c4, hemiGround: 0x484c5c, fill: 0.92, rim: 0xb4ccf4, rimI: 0.65 },
      grade: { sat: 0.9, contrast: 1.06, shadow: 0xe0e6fc, high: 0xf0f6ff },
      floor: { kind: 'ash', base: 0x5a6472, seed: 13 },
      outer: 0x505c6a, outskirts: false,   // (the monoliths and the wastes are its land)
      ground: { wear: 0x465262, drift: 0x78868e, foot: 0x222c3c, wind: 0.6,
        streets: [[[-0.62, 0.62], [0, 0], [0.62, -0.62], 3], [[0.62, 0.62], [0, 0], [-0.62, -0.62], 3]],
        plaza: { at: [0, 0], r: 9.4, stone: 0x666f7c, stone2: 0x4c5664, tile: 0x90302a, tile2: 0x2c3448 },
        way: { x: 0, z0: -0.86, z1: 0.95, w: 5, stone: 0x646c7a, stone2: 0x505a68, tile: 0x98342e } },
      pal: { stone: 0x747e8e, stoneD: 0x505a6c, dark: 0x343850, metal: 0x78828e, voidGlow: 0x8ae4f4, beacon: 0xff4a38, cloth: 0xac2c30, bone: 0xd4d8d4, eyes: 0xff4a3a },
      surf: { kinds: { stone: ['stone', 'stoneD', 'dark', 0x343c54, 0x404a62], metal: ['metal'], cloth: ['cloth'], rock: [0x4a586c, 0x3c4a5e] },
        stain: { stone: 0x4c5c68, metal: 0x905848, cloth: 0x5c4450, rock: 0xa8b4b8 },
        dust: 0x94a4ac, dustAmt: 0.38, shade: 0x94a4f4, hatch: 0.22 },
      backdrop: [
        { kind: 'pyramid', az: -Math.PI/2, r: 2.2, scale: 1.0, size: 1500, color: 0x343c54, color2: 0x404a62, glow: 0xa8f0f0 },   // the Sith Citadel: a mountain of a building
        { kind: 'buttes', count: 16, r: [2.1, 3.2], h: [40, 90], w: [8, 14], slim: [0.85, 1], spur: 0.5, colors: [0x4a586c, 0x3c4a5e], seed: 14, skip: [[-Math.PI/2, 0.4]] },
        // TOWERING (world/towering.js): Sith colossi over the wastes
        { kind: 'colossi', az: [0.35, 2.75], r: 1.85, h: [80, 95], color: 0x343c54, color2: 0x404a62, dark: 0x141828, metal: 0x586478, blade: 0xff4a3a, eyes: 0xff4a3a },
      ],
      // vents are Sith vents: cold blue when they fire
      hazards: { vent: 0x343850, ventIdle: 0x1a2438, ventActive: 0x8ae4f4, barrel: 0x8a2a30 },
      ambient: { kind: 'ash', color: 0xa0aac0, count: 120, size: 0.22, opacity: 0.45 },
      mist: { color: 0x7a90ac, count: 44, size: 14, opacity: 0.28 },
      // the last battle: Resistance X-wings diving through the Sith fleet's TIEs (red X-wing bolts, green TIE fire), the ground forces below
      warfront: { flyers: [{ kind: 'tie', count: 2, wing: 3, alt: [40, 110], speed: [80, 120], every: [3, 7], color2: 0x4a1218, fire: 0x5aff6a },
        { kind: 'xwing', count: 2, wing: 2, alt: [40, 110], speed: [80, 120], every: [3, 7], fire: 0xff3a2a }],
        blasts: 0.55, flash: 0xc8d4ff, tracers: { rate: 1, colors: [0xff3a2a, 0x5aff6a] }, columns: 2, smoke: 0x1e1a24 },
      storm: { every: [2.5, 6], fill: 1.9, sky: 1.4, ramp: 2, fogFlash: 0.55, color: 0xdce6ff },
      beats: { fog: 0x232a40, fill: 1.08, tint: 0x8fa0e0 },
    },
  },

  frozen: {
    label: 'The Frozen Front',
    temple: {   // ILUM — the crystal temple in the glacier
      sky: { top: 0x3c6a9c, horizon: 0xdcecf6, below: 0xb8ccdc, bands: 7, stars: 0,
        sun: { el: 0.25, color: 0xffffff, halo: 0xd8ecff, size: 22 },
        clouds: { color: 0xf0f6fc, under: 0xb4c8dc, count: 14, lo: 0.45, hi: 0.9 },
        ridges: [{ color: 0xb4c8dc, h: 0.16, rough: 0.1, spiky: 0.5, seed: 2 }, { color: 0x94aec8, h: 0.08, rough: 0.08, seed: 6 }] },
      fog: 0xb8cadb, fogStart: 0.72, fogEnd: 2.9,
      light: { sun: 0xf4f8ff, sunI: 1.65, dir: [-38, 40, 12], hemiSky: 0xc8dcf4, hemiGround: 0x5a6a80, fill: 0.72, rim: 0x8ad8ff, rimI: 0.5 },
      floor: { kind: 'ice', base: 0x8ea2b6, seed: 4 },   // blue-grey, not white: white troopers must still read on it
      outer: 0xc4d4e2,
      pal: { stone: 0xa8b8c8, stoneD: 0x7c8ea2, trim: 0x7ad0ff, banner: 0x2a4a7a, brazier: 0x6ad8ff, inlay: 0x4aa8d8 },
      backdrop: [
        { kind: 'cliffs', count: 16, r: [1.5, 2.2], h: [12, 24], w: 0.32, color: 0xb4c8dc, color2: 0x9ab2ca },
        { kind: 'crystals', count: 9, r: [1.08, 1.25], h: [5, 10], color: 0x8ad8ff, glow: 0x3aa8ff },
        { kind: 'dunes', count: 12, r: [1.1, 1.3], h: 3, color: 0xdce8f2 },
      ],
      ambient: { kind: 'snow', color: 0xffffff, count: 220, size: 0.22, opacity: 0.8 },
      beats: { fog: 0x9ab0c8, fill: 0.95, tint: 0xb0d0ff },
    },
    foundry: {   // the Imperial foundry cut into the ice
      sky: { top: 0x4a5a70, horizon: 0xa8b8c8, below: 0x8a98a8, bands: 6, stars: 0,
        clouds: { color: 0xb8c4d0, under: 0x7a8898, count: 28, lo: 0.2, hi: 0.95 },
        ridges: [{ color: 0x8a9cb0, h: 0.14, rough: 0.1, spiky: 0.4, seed: 7 }] },
      fog: 0x8c9aac, fogStart: 0.72, fogEnd: 2.9,
      light: { sun: 0xe8f0ff, sunI: 1.7, dir: [-34, 46, 14], hemiSky: 0xb8c8e0, hemiGround: 0x3a3a44, fill: 0.85, rim: 0xff8a40, rimI: 0.5 },
      floor: { kind: 'deck', base: 0x5a6470, stripe: 0xd9a43a, seed: 9 },
      outer: 0xb8c6d4,
      pal: { metal: 0x606c78, metalD: 0x353c46, rust: 0x6b5a4a, stripe: 0xd9a43a, molten: 0xff7a1e, beacon: 0xff5040 },
      backdrop: [
        { kind: 'cliffs', count: 18, r: [1.5, 2.2], h: [14, 26], w: 0.3, color: 0xa8bccf, color2: 0x8aa2b8 },
        { kind: 'stacks', count: 5, r: [1.15, 1.3], h: [16, 24], color: 0x3a4048, band: 0xd9a43a, glow: 0xff8a2a, smoke: 0x8a9098 },
        // TOWERING (world/towering.js): the glacier walls the foundry is cut into, and its crane
        { kind: 'bluffs', count: 8, r: [1.35, 1.6], h: [60, 100], w: 0.32, color: 0xa8bccf, color2: 0x8aa2b8, cap: 0xe8f0f8 },
        { kind: 'gantry', axis: 'x', at: 0.25, y: 32, color: 0x3a4048, color2: 0x30363e, stripe: 0xd9a43a, lamp: 0xff5040 },
      ],
      ambient: { kind: 'snow', color: 0xffffff, count: 240, size: 0.22, opacity: 0.75 },
      beats: { fog: 0x7a7a8a, fill: 1.05, tint: 0xffb090 },
    },
    plains: {   // the frozen battlefield at night, under the aurora
      sky: { top: 0x040814, horizon: 0x1c3456, below: 0x14202e, bands: 6, stars: 90,
        sun: { el: 0.55, color: 0xe8f0ff, size: 15, kind: 'moon' },
        aurora: { colors: [0x2affa0, 0x8a5aff] },
        ridges: [{ color: 0x14243a, h: 0.12, rough: 0.1, spiky: 0.5, seed: 12 }] },
      fog: 0x1e2e44, fogStart: 0.72, fogEnd: 2.9,
      light: { sun: 0xc8d8ff, sunI: 1.7, dir: [14, 50, 40], hemiSky: 0x90a8d0, hemiGround: 0x1a2030, fill: 0.98, rim: 0x6ae8c0, rimI: 0.6 },
      floor: { kind: 'snow', base: 0x6a7c92, seed: 13 },
      outer: 0x5a6a80,
      pal: { stone: 0x5e6a7c, stoneD: 0x3e4858, dark: 0x141a26, voidGlow: 0x9a3bff, beacon: 0x9a3bff },
      backdrop: [
        { kind: 'pyramid', az: -Math.PI/2, r: 2.2, scale: 0.9, color: 0x161c28, color2: 0x202836, glow: 0xb050ff },
        { kind: 'walker', az: -1.0, r: 1.45, scale: 1.2, color: 0x7a8494, color2: 0x5e6878, glow: 0xff5a3a },
        { kind: 'cliffs', count: 14, r: [1.6, 2.3], h: [12, 22], w: 0.32, color: 0x3e4c60, color2: 0x324054, skip: [[-Math.PI/2, 0.45]] },
      ],
      ambient: { kind: 'snow', color: 0xe8f0ff, count: 260, size: 0.22, opacity: 0.8 },
      beats: { fog: 0x2a1630, fill: 1.05, tint: 0xd060ff },
    },
  },
};

export let WORLD = 'worlds';
export function setWorld(name){ if (WORLD_DIRECTIONS[name]) WORLD = name; }
// preview another direction without editing code: open the game with ?world=siege (or worlds / frozen)
try { const q = new URLSearchParams(location.search).get('world'); if (q) setWorld(q); } catch(e){}

/* TRAINING GROUNDS — the two tutorial arenas (data/tutorial.js) keep one look whatever WORLD is picked */
export const TRAINING_WORLDS = {
  hall: {   // the Jedi training hall: an open terrace high on the temple mountain, ivory and gold in the first light
    sky: { painted: true, top: 0x3c7cc0, mid: 0x9cc8dc, horizon: 0xffe0b0, below: 0xe8d0c4, bands: 16,
      sun: { el: 0.16, color: 0xfff4d8, halo: 0xffd090, size: 26 },
      streaks: { color: 0xfff0dc, count: 20 },
      cumulus: { count: 34, lit: 0xfff4e4, mid: 0xf4d0c0, shade: 0xb0a0c0, rim: 0x9088b4, lo: 0.02, hi: 0.8, size: 96, seed: 31 } },
    fog: 0xd8c8cc, fogStart: 1.0, fogEnd: 4.6, haze: { len: 170, max: 0.66 },
    light: { sun: 0xffecc8, sunI: 1.95, dir: [-20, 34, 30], hemiSky: 0xb8d0f0, hemiGround: 0x7c7478, fill: 0.85, rim: 0x9ad8ff, rimI: 0.5 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4ecff, high: 0xfff4e2 },
    floor: { kind: 'flagstone', base: 0xa09c98, seed: 6 },   // (a value under the ivory, so white troopers don't sink into it)
    outer: 0xb0a8ac,
    ground: { wear: 0x8c8688, drift: 0xc8bcb4, foot: 0x4c4c6c, wind: 0.2,
      streets: [[[0, 0.8], [0, 0.3], [0, -0.3], [0, -0.75], 3]] },
    pal: { stone: 0xd4ccbc, stoneD: 0x9c9490, ivory: 0xf0e8d8, trim: 0xd8ac4c, kyber: 0x64dcff, pale: 0xe8fcff, blue: 0x3c6498, recess: 0x5c6080, wood: 0x7c5440, rock: 0x8c88a4, rockD: 0x747490,
      leaf: 0x7ca46c, blossom: 0xf0a4b4, blossomL: 0xfcd0d0, water: 0x4c9cb8, waterL: 0xb4ecf0, sun: 0xffe0a0 },
    surf: { kinds: { stone: ['stone', 'stoneD', 'ivory', 0xcfc8ba, 0xb0aaa4, 0xc4beb6], rock: ['rock', 'rockD'], metal: ['trim'], plaster: ['blue'], cloth: [0x2a3e6a], wood: ['wood', 0x6a4630], leaf: ['leaf', 'blossom', 'blossomL'] },
      stain: { stone: 0xc4b498, rock: 0xc4b0b4, metal: 0x8c6430, plaster: 0x5c88b8, cloth: 0x90b0d8, wood: 0x4c3028, leaf: 0xd87c98 },
      dust: 0xe0d0c0, dustAmt: 0.24, shade: 0xa4b4f0, hatch: 0.16 },
    backdrop: [
      { kind: 'cliffs', count: 16, r: [1.5, 2.3], h: [10, 22], w: 0.32, color: 0x8c88a4, color2: 0x747490, skip: [[-1.6, 0.4]] },
      { kind: 'temple', az: -1.6, r: 2.3, scale: 1.2, size: 600,   // the Jedi Temple's ziggurat, its tallest spire ~800 m up
      color: 0xb0aaa4, color2: 0xc4beb6, glow: 0x9ad8ff },
      { kind: 'crystals', count: 7, r: [1.15, 1.3], h: [3, 6], color: 0x8ad8ff, glow: 0x3aa8ff, skip: [[-1.6, 0.5]] },
      // TOWERING (world/towering.js): the temple mountain's peaks, snow on their shoulders, high over the terrace
      { kind: 'bluffs', count: 7, r: [1.4, 1.7], h: [80, 125], w: 0.34, color: 0x8c88a4, color2: 0x747490, cap: 0xf4f0f8, skip: [[-1.6, 0.55]] },
    ],
    ambient: { kind: 'dust', color: 0xfff0d8, count: 110, size: 0.26 },
    // peacetime above the clouds: only a cruiser passing high over the temple now and then
    warfront: { flyers: [{ kind: 'dropship', count: 1, alt: [110, 160], speed: [30, 45], every: [18, 30], color: 0xd8d4cc, color2: 0xa83a2a }], epic: false },   // (a calm training terrace: no sky battle)
    beats: { fog: 0xd8b8b0, fill: 1.0, tint: 0xffe0c0 },
    sound: 'temple',
  },
  forge: {   // the Armorer's forge: the covert's yard in a moonlit canyon, warm round the hearth
    sky: { painted: true, top: 0x141c44, mid: 0x3c4478, horizon: 0xc88074, below: 0x54405c, bands: 16, stars: 160,
      sun: { el: 0.5, color: 0xf4ecdc, halo: 0x6c74b0, size: 14, kind: 'moon' },
      streaks: { color: 0x6c6ca0, count: 22 },
      cumulus: { count: 22, lit: 0xb898b0, mid: 0x74689c, shade: 0x44447c, rim: 0x30346c, lo: 0.24, hi: 0.94, size: 90, seed: 41 } },
    fog: 0x745c78, fogStart: 0.9, fogEnd: 4.0, haze: { len: 160, max: 0.6 },
    light: { sun: 0xffe4d0, sunI: 1.8, dir: [22, 40, -26], hemiSky: 0xa8acd4, hemiGround: 0x6c5458, fill: 0.95, rim: 0xffa050, rimI: 0.7 },
    grade: { sat: 1.08, contrast: 1.06, shadow: 0xe8e8ff, high: 0xfff2e4 },
    floor: { kind: 'deck', base: 0x787480, stripe: 0xe0a440, seed: 12 },
    outer: 0x584858,
    ground: { wear: 0x645e6c, drift: 0x94848c, foot: 0x28243c, wind: 0.2,
      streets: [[[0, 0.8], [0, 0.2], [0, -0.35], 3]] },
    pal: { metal: 0x8c94a4, metalD: 0x545a6c, beskar: 0xc4ccd4, sand: 0xb09470, sandL: 0xc8b08c, stripe: 0xe0a440, molten: 0xff8428, hot: 0xffe090, beacon: 0xffa04c, rock: 0x8c6464, rockD: 0x6c4c5c, brick: 0x7c6464, paint: 0x9c3c34, plate: 0xa8acb4, recess: 0x24243c, water: 0x3c7c94, waterL: 0x9cd8e0 },
    surf: { kinds: { metal: ['metal', 'metalD', 'beskar', 'stripe', 'paint', 'plate'], rock: ['rock', 'rockD'], stone: ['brick'], plaster: ['sand', 'sandL'], cloth: [0x5a2a20] },
      stain: { metal: 0x84584c, rock: 0xc0886c, stone: 0x5c4c54, plaster: 0x8c7050, cloth: 0xc89858 },
      dust: 0xa88c84, dustAmt: 0.24, shade: 0xa4a8ec, hatch: 0.18 },
    backdrop: [
      { kind: 'cliffs', count: 18, r: [1.4, 2.1], h: [14, 26], w: 0.34, color: 0x8c6464, color2: 0x6c4c5c },
      { kind: 'stacks', count: 3, r: [1.5, 1.7], h: [16, 22], color: 0x545a6c, band: 0xe0a440, glow: 0xff8a2a, smoke: 0x7c6c80 },
      // TOWERING (world/towering.js): the canyon's walls, sheer, closing over the yard
      { kind: 'bluffs', count: 10, r: [1.25, 1.45], h: [60, 90], w: 0.32, color: 0x8c6464, color2: 0x6c4c5c, glow: 0xff8a3a, glows: 0.25 },
    ],
    ambient: { kind: 'embers', color: 0xff9a4a, count: 150 },
    beats: { fog: 0x7c4c50, fill: 1.05, tint: 0xff9a68 },
    sound: 'foundry',
  },
  dojo: {   // the training room inside the temple on Jedha, by night: lantern gold on warm wood, moonlight blue in the windows
    mist: false,   // indoors
    sky: { top: 0x1a1220, horizon: 0x3a2430, below: 0x2a1c24, bands: 5, stars: 0 },
    fog: 0x3a2834, fogStart: 1.4, fogEnd: 4.4, clear: 0x1a1220,
    light: { sun: 0xffe0b4, sunI: 1.55, dir: [-12, 40, 18], hemiSky: 0xc8b8f0, hemiGround: 0x7a4c3c, fill: 0.95, rim: 0x9cc0f4, rimI: 0.5 },
    grade: { sat: 1.08, contrast: 1.05, shadow: 0xe4e0ff, high: 0xfff0dc },
    floor: { kind: 'parquet', base: 0x7a4634, seed: 8 },
    glow: 0.6,   // the pale duelling mat, not the dark parquet, fills the view: ease the bloom and blade light for it
    outer: 0x3a2420,
    ground: { wear: 0x5c3228, drift: 0x9c6448, foot: 0x2c1828, wind: 0.4 },
    pal: { wood: 0x8a5038, woodD: 0x54302c, panel: 0xd4bc9c, metal: 0xa4a4b0, crest: 0x2a140e, boards: 0x3c2220, mat: 0xba9a68, matHi: 0xc4a878, matLo: 0xa8895a, inlay: 0x8c2c28,   // mat: sanded tan, not near-white (a lit blade blew cream out)
      gold: 0xd8a44c, blue: 0x2c5484, moon: 0x7c9ce0, city: 0x5470b4, cityD: 0x384c88, paper: 0xe8b070, lamp: 0xffd490 },
    surf: { kinds: { wood: ['wood', 'woodD'], plaster: ['panel'], metal: ['gold', 'metal'] },
      stain: { wood: 0x40201c, plaster: 0xc4a888, metal: 0x8c5c34 },
      dust: 0xb08c70, dustAmt: 0.12, shade: 0xa8a0f0, hatch: 0.2 },
    backdrop: [],
    ambient: { kind: 'dust', color: 0xfff0d8, count: 70, size: 0.2 },
    beats: { fog: 0x3a2834, fill: 1.0, tint: 0xffe0c0 },
    sound: 'temple',
  },
  throne: {   // the Mandalorian's sandbox: the palace throne room at Sundari, a gold afternoon through tall windows onto the domed city
    mist: false,   // indoors
    sky: { painted: true, top: 0x4c98a8, mid: 0x9cd0c4, horizon: 0xffe4b0, below: 0x90b0a4, bands: 14, stars: 0 },
    fog: 0x7ca498, fogStart: 1.6, fogEnd: 6.0, clear: 0x4c98a8, haze: { len: 200, max: 0.4 },
    light: { sun: 0xffecc8, sunI: 2.0, dir: [26, 30, -14], hemiSky: 0xc4d4d4, hemiGround: 0x7c8078, fill: 0.95, rim: 0xffd090, rimI: 0.5 },
    grade: { sat: 1.0, contrast: 1.06, shadow: 0xe4f4f4, high: 0xfff6e4 },
    floor: { kind: 'deck', base: 0x8c9c94, line: 0x50645f, seed: 19 },
    outer: 0x3c544c, outskirts: false,
    ground: { wear: 0x748880, drift: 0xa8b4a4, foot: 0x243c3c, wind: 0 },
    pal: { green: 0x7c9890, greenD: 0x50706c, frame: 0x2c4844, throne: 0xa03c34, cushion: 0xc85c40, brass: 0xd4a850, recess: 0x1c3434, cloth: 0xa83830, clothB: 0x2c6c84, glass: 0x9aaab2, lamp: 0xffdc7c, glow: 0xf08838, hot: 0xffe8b0, sun: 0xfff0c0,
      day: [0xffe8bc, 0xfce4c0, 0xe0e0c8, 0xb8d8cc, 0x94ccc8], city: [0xb4ccbc, 0x80aca8, 0x4c8088] },
    surf: { kinds: { stone: ['green', 'greenD'], metal: ['frame', 'brass'], plaster: ['throne'], cloth: ['cushion', 'cloth', 'clothB'] },
      stain: { stone: 0x94a8a0, metal: 0x7c6434, plaster: 0x6c2420, cloth: 0xecc078 },
      dust: 0xb0c8b0, dustAmt: 0.06, shade: 0xa8c4e4, hatch: 0.16 },
    backdrop: [],
    ambient: { kind: 'dust', color: 0xfff0d0, count: 70, size: 0.18 },
    beats: { fog: 0x5c7c78, fill: 0.95, tint: 0xd0e8e0 },
    sound: 'temple',
  },
};

/* STORY MISSIONS — the mission arenas (data/missions.js) keep one look whatever WORLD is picked */
import { recutOf } from './recuts.js';   // the calls for aid's own plans
import { RUN_WORLDS } from './worlds-run.js';   // the speeder chase's road
import { FARM_WORLDS } from './worlds-farm.js';   // the empty farmhouse of Six's prologue
import { PATHS, HALF, smooth } from './zone-tython.js';   // (the hidden valley's paths, worn into its ground)
import { ORVANE_TOWN } from './lands.js';   // the country past the edge
import { grow } from './scale.js';
import { orvaneFlats } from './worlds-orvane.js';
import { academyWorlds, wickWorld } from './worlds-academy.js';
import { keshCanyons } from './worlds-kesh.js';
import { kheldarNight } from './worlds-kheldar.js';
import { thaneForest } from './worlds-thane.js';
import { tessarilWell } from './worlds-tessaril.js';
import { vellSea } from './worlds-vell.js';
import { remainderHall } from './worlds-remainder.js';
import { vorranYard } from './worlds-vorran.js';
import { jakkuGraves } from './worlds-jakku.js';
import { FLATS_WORLDS } from './worlds-flats.js';   // the salt flats of Orvane: the Mandalorian's prologue
export const MISSION_WORLDS = {
  ...FLATS_WORLDS,
  ...RUN_WORLDS,
  ...FARM_WORLDS,
  refuge: {   // the hidden refuge: an alpine meadow under snow peaks at dusk, the transport's lights on the pad
    sky: { painted: true, top: 0x3c4a94, mid: 0xb088b0, horizon: 0xffc08c, below: 0x9a7c8c, bands: 16, stars: 50,
      sun: { el: 0.12, color: 0xffecc0, halo: 0xff9a78, size: 26 },
      streaks: { color: 0xffb8a0, count: 18 },
      cumulus: { count: 20, lit: 0xffc8a4, mid: 0xe08c94, shade: 0x8c6498, rim: 0x5a4a88, lo: 0.42, hi: 0.95, size: 84, seed: 13 } },
    fog: 0xb494ac, fogStart: 0.95, fogEnd: 4.4, haze: { len: 190, max: 0.72 },
    light: { sun: 0xffd0a0, sunI: 2.0, dir: [-24, 30, 30], hemiSky: 0xb4bcf4, hemiGround: 0x74786c, fill: 0.96, rim: 0x9aaee8, rimI: 0.6 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe2e2ff, high: 0xfff0dc },
    floor: { kind: 'grass', base: 0x72804c, hi: 0x909a58, line: 0x546840, seed: 9 },
    outer: 0x667448, outskirts: false,   // (the pines and the peaks are its land)
    ground: { wear: 0xa08c70, drift: 0xa4a860, foot: 0x343c40, wind: 0.6,
      streets: [[[0, -0.95], [0, -0.3], [0, 0.35], 4.4], [[-0.72, -0.19], [-0.3, -0.1], [0, 0], 2.4], [[0.72, -0.06], [0.3, -0.05], [0, 0], 2.4], [[0.16, -0.72], [0, -0.5], 2.4], [[-0.62, 0.33], [-0.2, 0.33], [0, 0.38], 2.6]] },
    pal: { stone: 0xb4aca4, stoneD: 0x908a90, metal: 0x808a9a, imperial: 0x545c70, stripe: 0xe0a640, crate: 0xa87850, lamp: 0xffc878,
      moss: 0x7c9444, leaf: 0x5c844c, wood: 0x84583c, recess: 0x2c2838, clay: 0xb4603c, pad: 0x6c7688, cloth: [0xb03c34, 0xe8b048, 0x34809c, 0xf0e4cc] },
    surf: { kinds: { stone: ['stone', 'stoneD'], metal: ['metal', 'imperial', 'stripe', 'pad', 0xa8a4b8, 0x9088a4], wood: ['crate', 'wood'], leaf: ['moss', 'leaf', 0x3c6454, 0x4c7458], cloth: ['cloth'], rock: [0x746c94, 0x82749a], bark: [0x6c5048], plaster: ['clay'] },
      stain: { stone: 0x7c8c58, metal: 0x945c44, wood: 0x502c20, leaf: 0x98ac58, cloth: 0xf0dcb8, rock: 0xa890a8, bark: 0x483430, plaster: 0x8a4438 },
      dust: 0xa4a070, dustAmt: 0.4, shade: 0xa0a4f4, hatch: 0.2 },
    backdrop: [
      { kind: 'pines', count: 74, h: [9, 19], deep: 0.7, bark: 0x6c5048, colors: [0x3c6454, 0x4c7458] },
      // the peaks the valley hides under, range behind range
      { kind: 'peaks', count: 9, r: [2.6, 3.2], h: [70, 110], w: [34, 46], colors: [0x746c94, 0x82749a], snow: 0xf8e4e4, line: 0.55, seed: 6 },
      { kind: 'peaks', count: 9, r: [4.6, 6.2], h: [130, 190], w: [60, 84], colors: [0x82749a, 0x746c94], snow: 0xf8e4e4, line: 0.42, seed: 31 },
      { kind: 'destroyer', az: -1.2, r: 3.4, y: 44, scale: 1.0, color: 0xa8a4b8, color2: 0x9088a4, glow: 0x9ad8ff },
    ],
    ambient: { kind: 'dust', color: 0xffe0c8, count: 110, size: 0.26 },
    // the Empire has found the refuge: TIEs strafing the valley, landers coming down, the defenders firing back
    warfront: { flyers: [{ kind: 'tie', count: 3, wing: 2, alt: [30, 70], speed: [70, 100], every: [4, 8], fire: 0x5aff6a }, { kind: 'dropship', count: 1, alt: [45, 70], speed: [22, 32], every: [8, 14] }],
      blasts: 0.65, tracers: { rate: 1, colors: [0xff3a2a, 0xff7a3a] }, columns: 3, smoke: 0x3a3234 },
    beats: { fog: 0xc08870, fill: 1.05, tint: 0xffc8a0 },
    sound: 'temple',
  },
  jungle: {   // the jungle firebase on the night of the order (the ARC trooper's prologue): moonlight through the canopy, fireflies
    sky: { painted: true, top: 0x0c1c40, mid: 0x1e4c68, horizon: 0x5ca8a0, below: 0x1e3c3c, bands: 16, stars: 140,
      sun: { el: 0.42, az: -2.0, color: 0xe4f0f8, halo: 0x4c98a4, size: 15, kind: 'moon' },
      streaks: { color: 0x4c8c98, count: 14 },
      cumulus: { count: 18, lit: 0x74b0b0, mid: 0x3c7080, shade: 0x244c60, rim: 0x183448, lo: 0.34, hi: 0.94, size: 84, seed: 41 } },
    fog: 0x2c5c60, fogStart: 0.3, fogEnd: 2.0, haze: { len: 110, max: 0.72 },
    // night, but the troopers must read: a strong cool moon, a teal rim, and a fill that keeps the floor well off black
    light: { sun: 0xcce0ff, sunI: 1.9, dir: [-20, 40, 18], hemiSky: 0x84b0c8, hemiGround: 0x44584c, fill: 1.0, rim: 0x7af0d0, rimI: 0.6 },
    grade: { sat: 1.08, contrast: 1.05, shadow: 0xdcecfc, high: 0xf4fcf0 },
    floor: { kind: 'grass', base: 0x486448, hi: 0x5c7c50, line: 0x34503c, seed: 41 },
    outer: 0x34504a,
    ground: { wear: 0x5c5c4c, drift: 0x6c8858, foot: 0x142c30, wind: 0.6,
      streets: [[[-0.36, 0.16], [-0.36, 0.38], [-0.14, 0.52], [0.05, 0.58], [0.18, 0.68], 2.6], [[-0.3, 0.02], [-0.2, -0.2], [0, -0.44], [0, -0.7], 3], [[-0.6, -0.6], [0, -0.58], [0.56, -0.62], 2.8]],
      puddles: { n: 9, color: 0x1c4450, lit: 0x6cb8b4 } },
    pal: { bark: 0x745c50, barkD: 0x54463f, leaf: 0x3c7c54, leafD: 0x2c6050, leafL: 0x68a058, stone: 0x90a094, stoneD: 0x6c7e78, moss: 0x5c9448, tile: 0x2c7c84, recess: 0x1c2c30,
           metal: 0x808c84, metalD: 0x505e5c, bag: 0xa09468, crate: 0x90784c, lamp: 0xffc070, fungus: 0x5affd0, red: 0xff3a2a, stripe: 0xd8a03c },
    surf: { kinds: { bark: ['bark', 'barkD', 0x5c5048], leaf: ['leaf', 'leafD', 'leafL', 'moss', 0x2c5c50, 0x3c7058], stone: ['stone', 'stoneD', 'bag'], metal: ['metal', 'metalD', 'stripe'], wood: ['crate'], rock: [0x2c5450, 0x244848] },
      stain: { bark: 0x4c7848, leaf: 0x8cb85c, stone: 0x4c7850, metal: 0x7c5840, wood: 0x4c3828, rock: 0x3c7058 },
      dust: 0x587c54, dustAmt: 0.4, shade: 0x90b4f0, hatch: 0.2 },
    backdrop: [
      { kind: 'cliffs', count: 22, r: [1.4, 2.0], h: [20, 34], w: 0.3, color: 0x2c5450, color2: 0x244848 },
      { kind: 'spires', count: 26, r: [1.2, 1.8], h: [22, 40], w: [1.5, 3], color: 0x2c5450, color2: 0x244848 },   // the jungle's giants, as silhouettes
      // TOWERING (world/towering.js): the jungle's real giants: trunks wider than a gunship, the canopy reaching out over the firebase
      { kind: 'giants', count: 10, r: [1.15, 1.35], h: [65, 95], trunk: [2.6, 4.2], crown: [13, 18], reach: [0.15, 0.32], bark: 0x5c5048, leaf: 0x2c5c50, leaf2: 0x3c7058, vines: 0x3c7058 },
    ],
    ambient: { kind: 'dust', color: 0xc8ff7a, count: 140, size: 0.2, opacity: 0.7 },   // fireflies
    mist: { color: 0x7cc4b8, count: 42, size: 12, opacity: 0.18 },
    // the company's gunships hunting over the canopy, blue bolts in the trees
    warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [30, 55], speed: [20, 30], every: [7, 12] }],
      blasts: 0.35, tracers: { rate: 0.7, colors: [0x3a8aff, 0x6ab0ff] }, columns: 2, smoke: 0x1a2420 },
    beats: { fog: 0x24403a, fill: 1.05, tint: 0xa0e0d0 },
    hazards: { barrel: 0x6a5a2a },
    sound: 'plains',
  },
  // ---- the ARC trooper's own story (data/campaign-trooper.js) ----
  shipyard: {   // the Vorran yards at dusk in the rain: sodium lamps on wet deck plate, a freighter under the crane
    sky: { painted: true, top: 0x0c1c34, mid: 0x245064, horizon: 0xe8a06c, below: 0x2c4450, bands: 16,
      streaks: { color: 0x7c8480, count: 26 },
      cumulus: { count: 32, lit: 0x94a09c, mid: 0x4c6c78, shade: 0x2c4858, rim: 0x182c40, lo: 0.24, hi: 0.96, size: 104, seed: 23 } },
    fog: 0x3c5c68, fogStart: 0.55, fogEnd: 2.8, haze: { len: 150, max: 0.72 },
    // wet teal dusk with sodium lamps: a cool key, a warm rim
    light: { sun: 0xdce8f4, sunI: 1.75, dir: [-24, 40, -18], hemiSky: 0x90b8c8, hemiGround: 0x585c60, fill: 0.95, rim: 0xffb870, rimI: 0.65 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe0f0f8, high: 0xfff2dc },
    floor: { kind: 'deck', base: 0x607078, stripe: 0xe0a840, seed: 23 },
    outer: 0x30444c,
    ground: { wear: 0x4c5c64, drift: 0x7c9098, foot: 0x182c38, wind: 0.4,
      streets: [[[0, -0.95], [0, -0.3], [0, -0.05], 5], [[-0.7, -0.2], [0, -0.2], [0.7, -0.2], 3.5]],
      puddles: { n: 40, color: 0x2c505c, lit: 0xf0bc84 } },
    pal: { hull: 0xb4bcbc, hullD: 0x647480, metal: 0x8c9ca4, metalD: 0x485864, yellow: 0xe4a83c, paint: 0xc05838, crate: 0x987450, lamp: 0xffd890, red: 0xff4a38, glow: 0x6ad0ff, hot: 0xe0f8ff, recess: 0x1c2c38 },
    surf: { kinds: { metal: ['hull', 'hullD', 'metal', 'metalD', 'yellow', 'paint', 0xb8643c, 0x3c7898, 0x98904c, 0xa84440, 0x4c8c68, 0x4c6470, 0x3c5460], wood: ['crate'] },
      stain: { metal: 0x945840, wood: 0x54402c },
      dust: 0x7c949c, dustAmt: 0.25, shade: 0x94b8f0, hatch: 0.2 },
    backdrop: [
      { kind: 'towers', count: 20, r: [1.4, 2.4], h: [14, 34], color: 0x3c5460, color2: 0x4c6470, windows: 0xffc070 },
      { kind: 'stacks', count: 5, r: [1.3, 1.6], h: [20, 30], color: 0x4c6470, band: 0xd0a030, glow: 0xff8a2a, smoke: 0x607880 },
      // TOWERING (world/towering.js): the yard's cranes, spanning the whole deck far overhead
      { kind: 'gantry', axis: 'x', at: [-0.4, 0.45], y: [38, 46], color: 0x4c6470, color2: 0x3c5460, stripe: 0xd0a030, lamp: 0xff3a2a },
      { kind: 'gantry', axis: 'z', at: 0.1, y: 54, color: 0x4c6470, color2: 0x3c5460, stripe: 0xd0a030, lamp: 0xff3a2a },
      // the dry dock's control tower past the yard, lit
      { kind: 'tower', az: -Math.PI / 2 - 0.4, r: 1.7, h: 120, w: 40, sides: 3, tiers: 3, taper: 0.55, color: 0x4c6470, color2: 0x3c5460, glow: 0x6ac8ff, windows: 0xffd890, beacon: 0xff3a2a },
    ],
    ambient: { kind: 'rain', color: 0xb8c8d8, count: 420, size: 0.12, opacity: 0.55 },
    mist: { color: 0x6a7a8a, count: 30, size: 10, opacity: 0.1 },
    warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [25, 45], speed: [18, 26], every: [8, 14] }], blasts: 0, tracers: { rate: 0.25, colors: [0xff3a2a] }, columns: 0, smoke: 0x2a3038 },
    beats: { fog: 0x48606c, fill: 1.05, tint: 0xc8d8ff },
    hazards: { barrel: 0x8a5a2a },
    sound: 'plains',
  },
  garrison: {   // the Imperial garrison block at the yards, at night in the rain: floodlights and red lamps
    sky: { painted: true, top: 0x0a1024, mid: 0x1e2c4c, horizon: 0x506484, below: 0x202c40, bands: 16,
      streaks: { color: 0x445878, count: 24 },
      cumulus: { count: 34, lit: 0x445878, mid: 0x30425f, shade: 0x202e48, rim: 0x121c32, lo: 0.24, hi: 0.96, size: 100, seed: 27 } },
    fog: 0x30405c, fogStart: 0.45, fogEnd: 2.4, haze: { len: 130, max: 0.72 },
    // a cold floodlit night: the red of the alarms only on the edges, so the white armour stays white
    light: { sun: 0xdce6ff, sunI: 1.75, dir: [18, 42, -22], hemiSky: 0x94acd0, hemiGround: 0x485260, fill: 0.95, rim: 0xff7a64, rimI: 0.6 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4e8ff, high: 0xfff6ec },
    floor: { kind: 'flagstone', base: 0x606c80, seed: 27 },
    outer: 0x303c50,
    ground: { wear: 0x4c546c, drift: 0x7c86a0, foot: 0x1c2240, wind: 0.4,
      streets: [[[0, -0.95], [0, -0.5], [-0.2, -0.1], 4], [[-0.7, -0.05], [0, -0.05], [0.7, -0.05], 3]],
      puddles: { n: 30, color: 0x344870, lit: 0xa8bce8 } },
    pal: { wall: 0xa8b0c0, wallD: 0x586078, metal: 0x8c96ac, metalD: 0x484e68, door: 0x6c7488, crate: 0x747c70, stripe: 0xe0a83c, red: 0xff4a38, lamp: 0xe8f0ff, screen: 0x5ad8ff, cloth: 0xa02c34, paint: 0xc84440, recess: 0x20243c },
    surf: { kinds: { stone: ['wall', 0x5c6888, 0x4a5474], metal: ['wallD', 'metal', 'metalD', 'door', 'stripe', 'paint'], wood: ['crate'], cloth: ['cloth'] },
      stain: { stone: 0x8c9cac, metal: 0x6c6c74, wood: 0x50564c, cloth: 0x842430 },
      dust: 0x7888a0, dustAmt: 0.2, shade: 0xa4bcec, hatch: 0.2 },
    backdrop: [
      { kind: 'towers', count: 22, r: [1.4, 2.4], h: [12, 28], color: 0x4a5474, color2: 0x5c6888, windows: 0xff5a4a },
      // TOWERING (world/towering.js): the garrison's keep looming over the cell block, the yards' crane over the gate road
      { kind: 'tower', az: Math.PI / 2 + 0.35, r: 1.55, h: 170, w: 30, sides: 4, tiers: 4, color: 0x5c6888, color2: 0x4a5474, glow: 0xff4a3a, windows: 0xffa080, beacon: 0xff3a2a },
      { kind: 'gantry', axis: 'z', at: -0.55, y: 40, color: 0x4a5474, color2: 0x484e68, stripe: 0xc8a03a, lamp: 0xff3a2a },
    ],
    ambient: { kind: 'rain', color: 0xb8c8d8, count: 400, size: 0.12, opacity: 0.5 },
    mist: { color: 0x8c9cc4, count: 34, size: 11, opacity: 0.14 },
    storm: { every: [6, 14], fill: 1.4, sky: 1.2, ramp: 2, fogFlash: 0.4, color: 0xdce6ff },
    beats: { fog: 0x3c3450, fill: 1.05, tint: 0xffb0a0 },
    hazards: { barrel: 0x8a5a2a },
    sound: 'plains',
  },
  destroyer: {   // THE WARSHIP over Jedha: pale plated decks under hard white light, the stars and the gold planet past the hangar's shield
    mist: false,   // aboard ship
    sky: { painted: true, top: 0x05070f, mid: 0x101a34, horizon: 0x2c3c64, below: 0x0c1224, bands: 16, stars: 280,
      sun: { el: 0.22, az: -1.5, color: 0xa46c44, halo: 0x4c3440, size: 20, kind: 'moon' },
      streaks: { color: 0x2c3c64, count: 26 } },
    fog: 0x566480, fogStart: 0.9, fogEnd: 3.8, haze: { len: 180, max: 0.5 },
    light: { sun: 0xfcfcff, sunI: 1.85, dir: [-12, 44, -20], hemiSky: 0xbcc8dc, hemiGround: 0x6c7484, fill: 0.95, rim: 0x8cc4ff, rimI: 0.5 },
    grade: { sat: 1.08, contrast: 1.07, shadow: 0xe8f0ff, high: 0xfcfcff },
    floor: { kind: 'deck', base: 0x7c8694, stripe: 0xd8a840, seed: 71 },
    outer: 0x10162a,
    ground: { wear: 0x646e7e, drift: 0x9ca6b8, foot: 0x283048, wind: 0.1,
      streets: [[[0, -0.95], [0, -0.3], [0, 0.1], 4]] },
    backdrop: [
      { kind: 'gantry', axis: 'x', at: [-0.7, -0.25, 0.2, 0.65], y: [26, 30], depth: 4, color: 0x7c8698, color2: 0x4c5468, stripe: 0x4c5468, lamp: 0xe8f0ff },
    ],
    pal: { wall: 0xc0c8d4, wallD: 0x78828f, metal: 0x98a2b0, metalD: 0x485062, crate: 0x7c8490, stripe: 0xe0ac40, paint: 0xb43c38, recess: 0x202638, lamp: 0xf4f8ff, screen: 0x6ad0ff, warn: 0xff5a44, shield: 0x6aa8ff, core: 0x9ae4ff, seal: 0xa87aff },
    surf: { kinds: { metal: ['wall', 'crate', 'wallD', 'metal', 'metalD', 'stripe', 'paint', 0x7c8698, 0x4c5468] },
      stain: { metal: 0x808a9c },
      dust: 0xa8b0c0, dustAmt: 0.06, shade: 0xb0c4ec, hatch: 0.14 },
    ambient: { kind: 'dust', color: 0xd8e0e8, count: 60, size: 0.14, opacity: 0.3 },
    beats: { fog: 0x5a4c64, fill: 1.1, tint: 0xffb0a0 },
    hazards: { barrel: 0xa84c3c },
    sound: 'hall',
  },
  frigate: {   // the HALCYON: a dead Republic medical frigate, white decks in red emergency light, stars past the hangar's mouth
    mist: false,   // aboard ship
    sky: { painted: true, top: 0x04060f, mid: 0x0e1838, horizon: 0x34508c, below: 0x101830, bands: 16, stars: 260,
      sun: { el: 0.3, color: 0xd8e4ff, halo: 0x24407c, size: 10, kind: 'moon' },
      streaks: { color: 0x3c3c7c, count: 30 } },
    fog: 0x4c5880, fogStart: 0.8, fogEnd: 3.6, haze: { len: 170, max: 0.55 },
    light: { sun: 0xfff6f0, sunI: 1.75, dir: [-10, 44, 20], hemiSky: 0xb4c8e4, hemiGround: 0x687080, fill: 0.95, rim: 0xffb8a4, rimI: 0.4 },
    grade: { sat: 1.08, contrast: 1.06, shadow: 0xecf2fc, high: 0xfff8f0 },
    floor: { kind: 'deck', base: 0x8490a0, stripe: 0xb03c38, seed: 37 },
    outer: 0x3c4460, outskirts: false,
    ground: { wear: 0x6c7490, drift: 0xa4acc0, foot: 0x282c4c, wind: 0.1,
      streets: [[[0, -0.95], [0, -0.3], [0, 0.3], 4]] },
    backdrop: [
      // TOWERING (world/towering.js): the frigate's great frames arching over the deck, far overhead
      { kind: 'gantry', axis: 'x', at: [-0.7, -0.25, 0.2, 0.65], y: [28, 32], depth: 4, color: 0x98a2b8, color2: 0x505874, stripe: 0xb83834, lamp: 0xff6a4a },
    ],
    pal: { wall: 0xdce2e8, wallD: 0xa0acbc, metal: 0xacb6c4, metalD: 0x505874, redPaint: 0xb83834, glass: 0x7ad8c8, bacta: 0x4cd8a8, crate: 0x7c8478, lamp: 0xff6a4a, screen: 0x6ac8ff,
           pale: 0xd8fff0, work: 0xfff0d8, linen: 0xf0f0ec, recess: 0x1c2040 },
    surf: { kinds: { stone: ['wall', 'linen'], metal: ['wallD', 'metal', 'metalD', 'redPaint'], wood: ['crate'] },
      stain: { stone: 0xd4dce2, metal: 0x909cac, wood: 0x586058 },
      dust: 0xa8b0c4, dustAmt: 0.08, shade: 0xacc4e8, hatch: 0.14 },
    ambient: { kind: 'dust', color: 0xd8e0e8, count: 90, size: 0.16, opacity: 0.4 },
    beats: { fog: 0x5c4860, fill: 1.1, tint: 0xff9a8a },
    hazards: { barrel: 0x8a2a24 },
    sound: 'hall',
  },
  kamino: {   // Tipoca's drowned lower levels in the storm: white halls, grey sea light, rain driving in off the ocean
    sky: { painted: true, top: 0x101c2c, mid: 0x24405c, horizon: 0x7c9cb4, below: 0x2c465c, bands: 16,
      streaks: { color: 0x7ca8b4, count: 24 },
      cumulus: { count: 34, lit: 0x587690, mid: 0x385270, shade: 0x243850, rim: 0x162234, lo: 0.2, hi: 0.96, size: 96, seed: 12 } },
    fog: 0x48647e, fogStart: 0.4, fogEnd: 2.3, haze: { len: 130, max: 0.7 },
    light: { sun: 0xe8f4fc, sunI: 1.75, dir: [20, 44, -16], hemiSky: 0xb0c8e4, hemiGround: 0x5c6878, fill: 1.0, rim: 0x8ae8ff, rimI: 0.55 },
    grade: { sat: 1.08, contrast: 1.06, shadow: 0xecf0fc, high: 0xfcf8f4 },
    floor: { kind: 'deck', base: 0x8092a2, stripe: 0x4c84ac, seed: 41 },   // (a wet blue-grey, well under the white halls and the white troopers)
    outer: 0x2c4c5c,
    ground: { wear: 0x68788a, drift: 0x9cb0be, foot: 0x243448, wind: 0.3,
      streets: [[[0, -0.9], [0, -0.4], [0, 0], [0, 0.6], 4]],
      puddles: { n: 26, color: 0x30647c, lit: 0xa8dce4 } },
    backdrop: [
      // TOWERING (world/towering.js): Tipoca City over the drowned levels: domed pods on stilts out of the sea, the biggest high overhead
      { kind: 'pods', count: 6, r: [1.6, 2.15], h: [38, 62], size: [12, 20], color: 0xd4dede, color2: 0x98b0bc, glow: 0xd8f0ff },
    ],
    pal: { wall: 0xe0e6ec, wallD: 0x94a8bc, metal: 0x98acb8, metalD: 0x44586c, glass: 0x9ad8f0, crate: 0x7088a0, gold: 0xd4a850,
           lamp: 0xe0f8ff, screen: 0x6ad8ff, red: 0xff4a3a, sea: 0x2c6078, stripe: 0x2c7ca8, fluid: 0x6cd0f0, drill: 0xc4503c, recess: 0x20303e },
    surf: { kinds: { metal: ['wallD', 'metal', 'metalD', 'gold', 'crate', 'stripe', 'drill', 0x98b0bc], stone: ['wall', 0xd4dede] },
      stain: { metal: 0x7c94a4, stone: 0xd2dce2 },
      dust: 0xa8bccc, dustAmt: 0.06, shade: 0xa4bce4, hatch: 0.12 },
    ambient: { kind: 'rain', color: 0xc8d8e8, count: 460, size: 0.12, opacity: 0.55 },
    mist: { color: 0xa4c8d0, count: 30, size: 11, opacity: 0.14 },
    storm: { every: [5, 12], fill: 1.2, sky: 1.0, ramp: 2, fogFlash: 0.35, color: 0xe4f4ff },
    beats: { fog: 0x2a3a48, fill: 1.05, tint: 0xb8d8ff },
    hazards: { barrel: 0x5a6a7a },
    sound: 'plains',
  },
  chipworks: {   // the chip foundry in a dead volcano's shadow: black rock, an ash sky, slag glowing in the channels
    sky: { painted: true, top: 0x241838, mid: 0x7c3850, horizon: 0xffa05c, below: 0x603440, bands: 16,
      sun: { el: 0.12, az: -1.1, color: 0xffd8a0, halo: 0xff8048, size: 26 },
      streaks: { color: 0xd46c54, count: 24 },
      cumulus: { count: 28, lit: 0xec8c60, mid: 0x984c5c, shade: 0x543454, rim: 0x302040, lo: 0.3, hi: 0.96, size: 96, seed: 53 } },
    fog: 0x8c4c54, fogStart: 0.6, fogEnd: 3.0, haze: { len: 190, max: 0.72 },
    // the melt's warm key against a violet sky, with a cool rim to cut the white armour out
    light: { sun: 0xffd4ac, sunI: 1.95, dir: [-18, 40, -22], hemiSky: 0xbcacdc, hemiGround: 0x945c54, fill: 0.98, rim: 0x94b0f4, rimI: 0.65 },
    grade: { sat: 1.1, contrast: 1.07, shadow: 0xe6e0ff, high: 0xfff0dc },
    floor: { kind: 'deck', base: 0x746878, stripe: 0xe0a440, seed: 53 },
    outer: 0x54424c, outskirts: false,
    ground: { wear: 0x584c60, drift: 0x9c8c90, foot: 0x2c2038, wind: 0.6,
      streets: [[[0, -0.95], [0, -0.4], [0, 0.05], 4.5], [[-0.6, -0.12], [0, -0.16], [0.6, -0.12], 3]] },
    pal: { rock: 0x786880, rockD: 0x5c4c68, metal: 0x9498ac, metalD: 0x50506c, imperial: 0x6c6c88, crate: 0xa07c5c, belt: 0x343044, stripe: 0xe8a840,
           glow: 0xff7a2a, hot: 0xffd078, red: 0xff4a38, screen: 0x5ad8ff, chip: 0x8aff8a, recess: 0x241c34 },
    surf: { kinds: { rock: ['rock', 'rockD', 0x6c5870, 0x54445c], metal: ['metal', 'metalD', 'imperial', 'stripe', 0x5c5870], wood: ['crate'] },
      stain: { rock: 0xb07c7c, metal: 0x945c4c, wood: 0x604438 },
      dust: 0xa08c90, dustAmt: 0.32, shade: 0xa49cf4, hatch: 0.22 },
    backdrop: [
      { kind: 'volcano', az: Math.PI / 2, r: 2.6, scale: 0.75, size: 3000, color: 0x54445c, lava: 0xff6a1a },   // the dead volcano, not so dead
      { kind: 'stacks', count: 6, r: [1.3, 1.8], h: [18, 32], color: 0x5c5870, band: 0xe8a840, glow: 0xff7a2a, smoke: 0x745060, skip: [[Math.PI / 2, 0.5]] },
      // TOWERING (world/towering.js): the dead volcano's caldera walls, black and high round the floor
      { kind: 'bluffs', count: 9, r: [1.3, 1.55], h: [70, 110], w: 0.32, color: 0x6c5870, color2: 0x54445c, glow: 0xff7a2a, glows: 0.5, skip: [[Math.PI / 2, 0.6]] },
    ],
    ambient: { kind: 'ash', color: 0xa8a098, count: 160, size: 0.14, opacity: 0.5 },
    beats: { fog: 0x843c3c, fill: 1.1, tint: 0xffb08a },
    hazards: { barrel: 0x8a5a2a },
    sound: 'plains',
  },
  warcamp: {   // the Marshal's war camp on a cold plateau at dusk: grey rock, his red banners, snow on the wind
    sky: { painted: true, top: 0x24346c, mid: 0x7c6498, horizon: 0xffb890, below: 0x6c7090, bands: 16, stars: 40,
      sun: { el: 0.1, az: 2.2, color: 0xffe0bc, halo: 0xff9870, size: 24 },
      streaks: { color: 0xe09890, count: 22 },
      cumulus: { count: 24, lit: 0xf8b0a0, mid: 0xa87ca0, shade: 0x5c5c90, rim: 0x3c4478, lo: 0.32, hi: 0.95, size: 92, seed: 61 } },
    fog: 0x8c88b0, fogStart: 0.6, fogEnd: 3.0, haze: { len: 180, max: 0.7 },
    // the last sun warm on the plates against blue snow light
    light: { sun: 0xffd8bc, sunI: 1.9, dir: [-26, 32, -18], hemiSky: 0xa4b8f0, hemiGround: 0x6c6c88, fill: 0.92, rim: 0xffa07c, rimI: 0.6 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe0e6ff, high: 0xfff0e0 },
    floor: { kind: 'snow', base: 0x8490b4, seed: 61 },   // blue evening snow, well under the white armour
    outer: 0x9ca8cc,
    ground: { wear: 0x645c70, drift: 0xc8d0e8, foot: 0x343c60, wind: 0.6,
      streets: [[[0, -0.95], [0, -0.32], [0, 0], [0, 0.4], 4.5], [[-0.72, -0.05], [0, -0.1], [0.72, -0.05], 3]] },
    backdrop: [
      // TOWERING (world/towering.js): the mountains round the plateau, snow on their tops
      // two passes stay open: the road the hero climbs up by (south, behind the start) and the way down off the
      // plateau past the camp (north, through the gate), so the ranges and the valley show beyond the mountains' ring
      { kind: 'bluffs', count: 7, r: [1.35, 1.65], h: [75, 120], w: 0.32, color: 0x68709c, color2: 0x545c84, cap: 0xe8ecf0, skip: [[Math.PI/2, 0.42], [-Math.PI/2, 0.34]] },
    ],
    pal: { wall: 0x8890a4, wallD: 0x565e78, metal: 0x949cb0, metalD: 0x484e68, sand: 0xa89880, crate: 0x8c7458, rock: 0x70789c, snow: 0xdce4f4, stripe: 0xe0a040, recess: 0x20243c,
           red: 0xff4a38, lamp: 0xffd088, screen: 0x5ad8ff, cloth: 0xac2c30 },
    surf: { kinds: { metal: ['wall', 'wallD', 'metal', 'metalD', 'stripe'], rock: ['rock', 0x68709c, 0x545c84], wood: ['crate'], stone: ['sand'], cloth: ['cloth'] },
      stain: { metal: 0x8c5c50, rock: 0xc4d0ec, wood: 0x54402c, stone: 0x74684c, cloth: 0x842028 },
      dust: 0xd4dcf0, dustAmt: 0.5, shade: 0x94a8f4, hatch: 0.2 },
    ambient: { kind: 'snow', color: 0xe8ecf0, count: 220, size: 0.14, opacity: 0.6 },
    warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [25, 45], speed: [18, 26], every: [9, 15] }], blasts: 0, tracers: { rate: 0.2, colors: [0xff3a2a] }, columns: 0, smoke: 0x3a3a40 },
    mist: { color: 0xc0c8e8, count: 34, size: 12, opacity: 0.16 },
    beats: { fog: 0x805c84, fill: 1.05, tint: 0xffb0a0 },
    hazards: { barrel: 0x8a5a2a },
    sound: 'plains',
  },
  canyon: {   // the Marshal's trail: a red rock canyon at noon, dust on a hot wind
    sky: { painted: true, top: 0x2470bc, mid: 0x6cb4dc, horizon: 0xfce8c4, below: 0xd8a47c, bands: 16,
      sun: { el: 0.5, color: 0xfff6e0, halo: 0xffe4b0, size: 20 },
      streaks: { color: 0xf8ecd8, count: 16 },
      cumulus: { count: 16, lit: 0xfffaf0, mid: 0xf4dcc8, shade: 0xb4a4c0, rim: 0x8c88b4, lo: 0.3, hi: 0.9, size: 84, seed: 113 } },
    fog: 0xecc09c, fogStart: 0.9, fogEnd: 4.2, haze: { len: 220, max: 0.62 },
    light: { sun: 0xfff0d4, sunI: 2.1, dir: [16, 40, -18], hemiSky: 0xacc8f8, hemiGround: 0xb07858, fill: 0.86, rim: 0xffd8a0, rimI: 0.5 },
    grade: { sat: 1.08, contrast: 1.05, shadow: 0xe4e4ff, high: 0xfff4e0 },
    floor: { kind: 'sand', base: 0xcc9468, seed: 71 },
    outer: 0xc88c64,
    ground: { wear: 0xb47c58, drift: 0xecc498, foot: 0x74443c, wind: 0.9,
      streets: [[[0.03, -1], [0.08, -0.6], [-0.05, -0.15], [0.1, 0.4], [0.02, 0.95], 6.5]] },
    backdrop: [
      // TOWERING (world/towering.js): the canyon walls going up and up past the rock spurs (open up and down the riverbed)
      { kind: 'bluffs', count: 12, r: [1.15, 1.35], h: [70, 110], w: 0.3, color: 0xc87450, color2: 0xa45c48, skip: [[Math.PI/2, 0.5], [-Math.PI/2, 0.5]] },
    ],
    pal: { rock: 0xd07c54, rockD: 0xa85c48, sand: 0xe8bc8c, crate: 0x9c7450, metalD: 0x5c4c48, wood: 0x7c5840, tarp: 0xa43430, ember: 0xff8a3a, hot: 0xffe08a, leaf: 0x7c9458, clay: 0xc89c74, ash: 0x584848 },
    surf: { kinds: { rock: ['rock', 'rockD', 0xc87450, 0xa45c48], wood: ['crate', 'wood'], cloth: ['tarp'], stone: ['clay'], leaf: ['leaf'], metal: ['metalD'] },
      stain: { rock: 0xf0b888, wood: 0x5c4030, cloth: 0xe0a878, stone: 0x9c6c50, leaf: 0xb0a860, metal: 0x945c40 },
      dust: 0xecc498, dustAmt: 0.45, shade: 0x9c94f0, hatch: 0.18 },
    ambient: { kind: 'dust', color: 0xe8c8a0, count: 200, size: 0.16, opacity: 0.45 },
    beats: { fog: 0xe0a47c, fill: 1.0, tint: 0xffd0a0 },
    hazards: { barrel: 0x8a5a2a },
    sound: 'plains',
  },
  relay: {   // the relay spire on a black headland in a lightning storm, its rings lit, something old glowing under it
    sky: { painted: true, top: 0x0e1226, mid: 0x2a3654, horizon: 0x7888a8, below: 0x282e44, bands: 16,
      streaks: { color: 0x5c6c8c, count: 26 },
      cumulus: { count: 34, lit: 0x687898, mid: 0x445270, shade: 0x2c364e, rim: 0x181e34, lo: 0.24, hi: 0.96, size: 110, seed: 83 } },
    fog: 0x404c68, fogStart: 0.45, fogEnd: 2.6, haze: { len: 140, max: 0.72 },
    light: { sun: 0xd4dcff, sunI: 1.75, dir: [20, 42, 26], hemiSky: 0xb4bac8, hemiGround: 0x605e64, fill: 1.0, rim: 0xa4a4f0, rimI: 0.55 },
    grade: { sat: 0.94, contrast: 1.06, shadow: 0xeeeefc, high: 0xf6f6ff },
    floor: { kind: 'flagstone', base: 0x626674, seed: 83 },
    outer: 0x343a4c,
    ground: { wear: 0x4c505e, drift: 0x8088a0, foot: 0x1e2034, wind: 0.5,
      streets: [[[0, -0.95], [0, -0.35], [0.12, 0], [0, 0.28], 4]],
      puddles: { n: 30, color: 0x343c74, lit: 0xa0acf0 } },
    backdrop: [
      // TOWERING (world/towering.js): the black headland's sea stacks, high in the storm
      { kind: 'bluffs', count: 6, r: [1.45, 1.8], h: [80, 125], w: 0.24, color: 0x50545f, color2: 0x64666f, skip: [[Math.PI/2, 0.5]] },
    ],
    pal: { rock: 0x50545f, rockD: 0x64666f, stone: 0x7c8090, stoneD: 0x585c6c, metal: 0x949cac, metalD: 0x525868, sand: 0x9c9484, stripe: 0xe0a440, recess: 0x1c1c38, glow: 0x7ad4ff, pale: 0xe0f6ff, red: 0xff4a38, old: 0xa884ff },
    surf: { kinds: { stone: ['stone', 'stoneD', 'sand'], metal: ['metal', 'metalD', 'stripe'], rock: ['rock', 'rockD'] },
      stain: { stone: 0x606c7c, metal: 0x786060, rock: 0x7c88a0 },
      dust: 0x808aa0, dustAmt: 0.25, shade: 0xc4d2de, hatch: 0.12 },
    ambient: { kind: 'rain', color: 0xb8c0d8, count: 460, size: 0.12, opacity: 0.55 },
    mist: { color: 0x8c94cc, count: 26, size: 10, opacity: 0.1 },
    warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [30, 50], speed: [18, 26], every: [8, 13] }], blasts: 0, tracers: { rate: 0.3, colors: [0xff3a2a, 0x4aa8ff] }, columns: 0, smoke: 0x2a2a34 },
    storm: { every: [3, 7], fill: 1.6, sky: 1.4, ramp: 2, fogFlash: 0.45, color: 0xdce0ff },
    beats: { fog: 0x483878, fill: 1.1, tint: 0xc8b0ff },
    hazards: { barrel: 0x5a5a6a },
    sound: 'plains',
  },
  pursuit: {   // the spaceport at Khel Dar: a sandstone port town in the late-afternoon sun, a Star Destroyer over the docks
    sky: { painted: true, top: 0x2a5aa4, mid: 0x6cb4cc, horizon: 0xffd89c, below: 0xd0a07c, bands: 16,
      sun: { el: 0.2, color: 0xfff0c0, halo: 0xffc880, size: 24 },
      streaks: { color: 0xffeccc, count: 16 },
      cumulus: { count: 20, lit: 0xfff0d4, mid: 0xf6c8a0, shade: 0xc09aac, rim: 0x9880a4, lo: 0.38, hi: 0.94, size: 88, seed: 31 } },
    fog: 0xe8c0a0, fogStart: 1.3, fogEnd: 5.2, haze: { len: 200, max: 0.66 },
    light: { sun: 0xffe0ac, sunI: 2.1, dir: [-22, 36, 14], hemiSky: 0xc4dcfc, hemiGround: 0xb08464, fill: 1.0, rim: 0xffc890, rimI: 0.45 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4e4ff, high: 0xfff2dc },
    floor: { kind: 'flagstone', base: 0xc4a484, seed: 17 },
    outer: 0xc09a78,
    ground: { wear: 0xa88468, drift: 0xe4c49c, foot: 0x543848, wind: 0.8,
      streets: [[[0, -0.99], [0, -0.6], 4.4], [[0.1, -0.59], [-0.68, -0.58], 4], [[-0.68, -0.58], [-0.68, -0.3], 2.6], [[-0.7, -0.275], [0.72, -0.275], 3.4], [[0.64, -0.24], [0.64, -0.03], 3], [[0.5, 0.0], [-0.6, 0.17], 4], [[-0.45, 0.19], [-0.45, 0.48], 3], [[-0.8, 0.52], [0.8, 0.52], 4.4], [[0.62, 0.56], [0.62, 0.77], 2.4], [[0.6, 0.8], [0, 0.86], 4]],
      plaza: { at: [7, 18], r: 8.5, stone: 0xdcc4a4, stone2: 0xc4a488, tile: 0x2c8c94, tile2: 0xc45c40 } },
    pal: { wall: 0xecccaa, wallD: 0xd8a486, rose: 0xd48c78, trim: 0x96583c, roof: 0x2f949c, teal: 0x2f949c, tealD: 0x226c7c, metal: 0x8c94a0, imperial: 0x5c6474, stripe: 0xe0a040,
           crate: 0xa87850, cloth: [0xc4483a, 0x2c84a0, 0xe4a83c, 0x6c9448], lamp: 0xffcc78, glass: 0x2a4a6a, recess: 0x3a2838, leaf: 0x5c9050, bark: 0x9a7050, clay: 0xc0694a },
    surf: { kinds: { plaster: ['wall', 'wallD', 'rose', 'clay'], wood: ['trim', 'crate'], metal: ['metal', 'imperial', 'stripe', 0xa8acb8, 0x9094a4], cloth: ['cloth'], leaf: ['leaf'], bark: ['bark'], stone: ['teal', 'tealD'] },
      stain: { plaster: 0xb8684a, wood: 0x64402c, metal: 0xa05c38, cloth: 0xf0dcb8, leaf: 0xa8c060, bark: 0x6c4c34, stone: 0x54b0b0 },
      dust: 0xe0bc90, dustAmt: 0.45, shade: 0xa4a4f0, hatch: 0.22 },
    backdrop: [
      // the Empire's ship hangs over the docks at the end of the run: the place the quarry is running for
      // the town runs on past the route: more sandstone blocks, domes and towers
      { kind: 'souk', h: [9, 19], w: [10, 15], gap: 6, streets: 0, rows: 2, domes: 0.3, towers: 0.25, colors: [0xecccaa, 0xd8a486, 0xd48c78], domeColors: [0x2f949c, 0xecccaa], doors: [0x2f949c, 0xc0694a], recess: 0x3a2838, beam: 0x96583c },
      { kind: 'destroyer', az: Math.PI/2, r: 5.2, y: 34, scale: 1.1, color: 0xa8acb8, color2: 0x9094a4, glow: 0x9ad8ff },
    ],
    ambient: { kind: 'dust', color: 0xffe2b0, count: 220, size: 0.26 },
    // a working port under occupation: freighters lifting off, a TIE pair on patrol, trouble in a few streets
    warfront: { flyers: [{ kind: 'freighter', count: 2, alt: [40, 120], speed: [30, 55], every: [8, 16] }, { kind: 'tie', count: 1, wing: 2, alt: [40, 80], speed: [70, 100], every: [8, 14] }],
      blasts: 0.15, tracers: { rate: 0.4, colors: [0xff3a2a, 0xff7a3a] }, columns: 2, smoke: 0x6a5860 },
    beats: { fog: 0xdc9c7c, fill: 1.06, tint: 0xffa070 },
    sound: 'temple',
  },
  archive: {   // the temple archive on Jedha, burning: a smoke-violet sky over the holy city, the stacks alight
    sky: { painted: true, top: 0x38305c, mid: 0xb4606c, horizon: 0xffb070, below: 0x8a5c58, bands: 16,
      sun: { el: 0.16, color: 0xffe0a0, halo: 0xff9050, size: 24 },
      streaks: { color: 0xffa080, count: 16 },
      cumulus: { count: 24, lit: 0xf4a07c, mid: 0xb4606c, shade: 0x6a4468, rim: 0x3c3058, lo: 0.3, hi: 0.94, size: 90, seed: 9 } },
    fog: 0x7c4a5c, fogStart: 0.95, fogEnd: 4.0, haze: { len: 150, max: 0.62 },
    // firelight against cool smoke shadow: pale rose stone, dark walnut stacks, the data cards the one blue thing in it
    light: { sun: 0xffd0a0, sunI: 1.8, dir: [18, 34, 30], hemiSky: 0xa8a0e0, hemiGround: 0x8a605c, fill: 0.8, rim: 0x8ea4dc, rimI: 0.55 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4e0ff, high: 0xfff0dc },
    floor: { kind: 'flagstone', base: 0x866e70, seed: 23 },
    outer: 0x6c5054,
    ground: { wear: 0x64505a, drift: 0x9c8480, foot: 0x34243c, wind: 0.8,
      streets: [[[-0.9, -0.5], [0, -0.35], [0.9, -0.5], 3], [[-0.9, 0.5], [0, 0.6], 3]],
      plaza: { at: [0, 0], r: 8.5, stone: 0xa88c88, stone2: 0x8a7078, tile: 0x2c6c8c, tile2: 0xd8a448 },
      way: { x: 0, z0: 0.3, z1: 1, w: 5, stone: 0x9c8280, stone2: 0x846c74, tile: 0x9c3430 } },
    pal: { stone: 0xbc9480, stoneD: 0x80606c, trim: 0xe0b458, wood: 0x7c4c38, woodD: 0x583430, char: 0x44303c, scroll: 0xe8d8b0,
           fire: 0xff8a2a, ember: 0xffc860, holo: 0x7ad8ff, sky: 0x6a4a3a, roof: 0x5c4664, rib: 0x94727c, banner: 0xa02c30, window: 0xffb878, door: 0x8a5444,
           recess: 0x2c1e30, lamp: 0xffd080, cloth: [0xa02c30, 0x2c6c8c] },
    surf: { kinds: { stone: ['stone', 'stoneD', 'roof', 'rib', 0xb08474, 0x946c6c], wood: ['wood', 'woodD', 'char'], cloth: ['banner', 'cloth'], plaster: [0xb88470, 0xa07068], metal: [0x9c90a4, 0x847890] },
      stain: { stone: 0x8c5c60, wood: 0x40201c, cloth: 0xe0a860, plaster: 0x90504c, metal: 0x8c5444 },
      dust: 0xb89c94, dustAmt: 0.3, shade: 0xaaa0f0, hatch: 0.22 },
    // seen through the hall's open windows and the burned-out vault (world/sanctum.js)
    backdrop: [
      { kind: 'souk', h: [14, 26], w: [10, 15], gap: 20, streets: 0, rows: 2, domes: 0.34, towers: 0.3, colors: [0xb88470, 0xa07068], domeColors: [0xe0a848, 0xb88470], doors: [0x9c3430], recess: 0x34243c, beam: 0x583430 },
      { kind: 'destroyer', az: -1.8, r: 2.3, y: 24, scale: 1.2, color: 0x9c90a4, color2: 0x847890, glow: 0x9ad8ff },
      // TOWERING (world/towering.js): the guardians standing over the holy city, seen through the hall's windows
      { kind: 'colossi', az: [0.7, 2.2], r: 1.95, h: [80, 92], color: 0xb08474, color2: 0x946c6c, dark: 0x3c2838, metal: 0xe0a848 },
    ],
    ambient: { kind: 'embers', color: 0xff9a40, count: 180 },
    warfront: { flyers: [{ kind: 'tie', count: 2, wing: 2, alt: [35, 70], speed: [70, 100], every: [5, 10], fire: 0x5aff6a }],
      columns: 4, smoke: 0x3a3030 },   // (the fighting in the streets is behind the hall's walls now: only the TIEs and the smoke show)
    beats: { fog: 0xa0502a, fill: 1.08, tint: 0xff8a50 },
    hazards: { barrel: 0xa33820 },
    sound: 'temple',
  },
  prison: {   // the prison outpost on Lothal: a steel-blue Imperial yard under the Grass Sea's teal afternoon sky
    sky: { painted: true, top: 0x1f6c9c, mid: 0x62bcc4, horizon: 0xffe2ac, below: 0xb0a878, bands: 16,
      sun: { el: 0.24, color: 0xfff4cc, halo: 0xffdc94, size: 24 },
      streaks: { color: 0xfff0d0, count: 20 },
      cumulus: { count: 20, lit: 0xfff4dc, mid: 0xf4d4b4, shade: 0xa8a8c0, rim: 0x7c90b0, lo: 0.36, hi: 0.95, size: 86, seed: 8 } },
    fog: 0xc4d0c0, fogStart: 0.85, fogEnd: 3.8, haze: { len: 230, max: 0.68 },
    light: { sun: 0xffe8bc, sunI: 2.05, dir: [-24, 36, 26], hemiSky: 0xbcd8f4, hemiGround: 0x84867c, fill: 1.0, rim: 0xffd8a0, rimI: 0.5 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xdfe4ff, high: 0xfff4da },
    floor: { kind: 'deck', base: 0x7c8898, stripe: 0xe0a440, seed: 31 },
    outer: 0x8c8c48,
    ground: { wear: 0x5e687c, drift: 0xb4a878, foot: 0x343c50, wind: 0.4,
      streets: [[[0, 0.95], [0, 0.5], [0, 0.2], 3.6], [[-0.8, -0.6], [-0.3, -0.3], [0, 0], 2.6], [[0.85, 0], [0.4, 0], [0, 0], 2.6]] },
    pal: { wall: 0xa0acb8, wallD: 0x74829a, imperial: 0x4c566c, stripe: 0xe0a440, containers: [0x4c8478, 0xc0703c, 0x4870a4], crate: 0xa87c50,
           red: 0xff4a34, lamp: 0xffd08a, slit: 0xffdc9c, shock: 0x6ad8ff, paint: 0xe8dcc0, cloth: 0xb03830, bone: 0xe8dcc8, recess: 0x232838 },
    surf: { kinds: { metal: ['wall', 'wallD', 'imperial', 'stripe', 'containers', 0xa0a8b4, 0x848c9c], rock: [0xb48c74, 0x987468, 0xc49a78], cloth: ['cloth'] },
      stain: { metal: 0xa0684c, rock: 0xe4c094, cloth: 0xe4c8a0 },
      dust: 0xb8ac80, dustAmt: 0.35, shade: 0x9ca8f0, hatch: 0.2 },
    backdrop: [
      { kind: 'buttes', count: 18, r: [1.9, 2.8], h: [26, 60], w: [8, 14], slim: [0.85, 1], spur: 0.5, colors: [0xb48c74, 0x987468, 0xc49a78], seed: 14 },
      { kind: 'dunes', count: 12, r: [1.3, 1.6], h: 4, color: 0x8c8c48, seed: 0x2b516752 },
      { kind: 'destroyer', az: -1.3, r: 2.2, y: 40, scale: 1.1, color: 0xa0a8b4, color2: 0x848c9c, glow: 0x9ad8ff },
      // TOWERING (world/towering.js): the outpost's command tower; and Lothal's great cones, close in
      { kind: 'tower', az: -0.5, r: 1.6, h: 140, w: 22, sides: 4, tiers: 4, color: 0x74829a, color2: 0x4c566c, glow: 0xff4a34, windows: 0xffdc9c, beacon: 0xff4a34 },
      { kind: 'buttes', count: 6, r: [2.9, 3.8], h: [90, 150], w: [20, 30], slim: [0.8, 1], spur: 0.4, colors: [0xb48c74, 0x987468], seed: 32, skip: [[-0.5, 0.3], [-1.3, 0.3]] },
    ],
    ambient: { kind: 'dust', color: 0xfff0c8, count: 120, size: 0.26 },
    warfront: { flyers: [{ kind: 'tie', count: 1, wing: 2, alt: [40, 90], speed: [70, 100], every: [8, 14], fire: 0x5aff6a }, { kind: 'dropship', count: 1, alt: [45, 70], speed: [22, 32], every: [12, 20] }] },
    beats: { fog: 0xd0b088, fill: 1.05, tint: 0xffd0a0 },
    hazards: { barrel: 0xa33820 },
    sound: 'temple',
  },
  hangar: {   // the rebel hangar on Hoth: a blue ice cave with warm work lamps, the sunrise on the snow outside the shield
    mist: false,   // indoors
    sky: { painted: true, top: 0x3468a8, mid: 0x8cc0dc, horizon: 0xffd8bc, below: 0xc0cce0, bands: 16,
      sun: { el: 0.16, az: 1.2, color: 0xfff2dc, halo: 0xffc8a0, size: 24 },
      streaks: { color: 0xf8ecec, count: 18 },
      cumulus: { count: 22, lit: 0xfff0e6, mid: 0xe8ccd4, shade: 0x98a8cc, rim: 0x7488b4, lo: 0.34, hi: 0.95, size: 88, seed: 14 } },
    fog: 0x6c84ac, fogStart: 1.3, fogEnd: 5.5, haze: { len: 200, max: 0.55 },
    light: { sun: 0xffe8d0, sunI: 1.95, dir: [-14, 40, 24], hemiSky: 0xb0d0fc, hemiGround: 0x68789c, fill: 0.95, rim: 0xffb070, rimI: 0.6 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xdce6ff, high: 0xfff2e4 },
    floor: { kind: 'snow', base: 0x7c94b8, seed: 37 },   // packed, trodden snow, a value below the white troopers
    outer: 0xb0c4e0,
    ground: { wear: 0x64789c, drift: 0xd4e4f4, foot: 0x303c60, wind: 0.2,
      streets: [[[0, 0.95], [0, 0.4], [0, 0], [0, -0.4], [0, -0.95], 5], [[-0.6, -0.1], [0, 0], [0.6, 0.05], 2.8]] },
    pal: { ice: 0x9ccce4, iceD: 0x7cacd4, rock: 0x7088b0, metal: 0xb0b8c0, metalD: 0x64708c, stripe: 0xe07c34, pod: 0xd8ccb0, crate: 0xa87c54,
           lamp: 0xffc870, shield: 0x7ad8ff, outside: 0xdce8f4, dusk: 0xf0d8cc, mark: 0xe07c34, shed: 0xbfe8ff, snow: 0xe4eef8, cloth: 0xd46c30, glass: 0x34587c, recess: 0x2c3450 },
    surf: { kinds: { rock: ['ice', 'iceD', 'rock', 0x9ccce4, 0x84b4d8], metal: ['metal', 'metalD', 'stripe', 'pod'], wood: ['crate'], cloth: ['cloth'] },
      stain: { rock: 0xe8f6fc, metal: 0xa0684c, wood: 0x64442c, cloth: 0xf4dcb8 },
      dust: 0xe4eef8, dustAmt: 0.4, shade: 0x94b0f4, hatch: 0.18 },
    backdrop: [
      { kind: 'buttes', az: [0.95, 1.25, 1.62, 1.95, 2.3], r: [5, 7], h: [16, 40], w: [20, 34], slim: [0.1, 0.5], colors: [0x9ccce4, 0x84b4d8], seed: 6 },   // the glaciers across the snowfield, out through the shield
    ],
    ambient: { kind: 'snow', color: 0xf4f8ff, count: 140, size: 0.2, opacity: 0.6 },
    beats: { fog: 0x4a5468, fill: 1.0, tint: 0xd8e0ff },
    hazards: { barrel: 0xa33820 },
    sound: 'plains',
  },
  longwater: {   // Longwater, the Path's last port, at first light (the Jedi's The Open Door): a plain of silver grass, a lake, and the sun just up behind the hills
    sky: { painted: true, top: 0x34609c, mid: 0x8cb8cc, horizon: 0xffd6a0, below: 0xb0ac90, bands: 16,
      sun: { el: 0.13, az: -0.5, color: 0xfff2cc, halo: 0xffc884, size: 30 },
      streaks: { color: 0xffe4bc, count: 26 },
      cumulus: { count: 16, lit: 0xffe6c4, mid: 0xe4bca8, shade: 0x8c94b4, rim: 0x6c7ca4, lo: 0.22, hi: 0.7, size: 96, seed: 29 } },
    fog: 0xd0c4ac, fogStart: 0.6, fogEnd: 2.4, haze: { len: 300, max: 0.68 },
    light: { sun: 0xffe2b0, sunI: 2.1, dir: [40, 27, -20], hemiSky: 0xb4cce4, hemiGround: 0x74705c, fill: 0.95, rim: 0xffd098, rimI: 0.55 },
    grade: { sat: 1.08, contrast: 1.06, shadow: 0xe0e6fc, high: 0xfff2dc },
    floor: { kind: 'grass', base: 0x868a54, hi: 0xa8a468, line: 0x626c42, seed: 37 },
    outer: 0x848854, outskirts: false,
    ground: { wear: 0xa09070, drift: 0xaca66c, foot: 0x3c4434, wind: 0.6,
      streets: [[[0, 0.66], [0.02, 0.3], [-0.02, 0], [0.03, -0.36], [0, -0.8], 3.4], [[-0.56, 0.66], [-0.54, 0.3], [-0.5, -0.02], 2.4], [[0.56, 0.66], [0.55, 0.3], [0.5, -0.02], 2.4]] },
    pal: { turf: 0x7c8a50, turfD: 0x68723e, stone: 0xaaa496, stoneD: 0x7e7a74, timber: 0x94785a, timberD: 0x5e4e40, roof: 0x4c6470, plate: 0x949eae, imperial: 0x566074, stripe: 0xf0bc3c, crate: 0x94784e, hull: 0x6c8c84, scorch: 0x443e34, blast: 0xff7a30,
           water: 0x7cb0b8, waterD: 0x34687c, lamp: 0xffd48c, red: 0xff4a38, cloth: 0xe8b83c },
    surf: { kinds: { stone: ['stone', 'stoneD'], metal: ['imperial', 'plate', 'stripe', 'hull', 'roof'], wood: ['crate', 'timber', 'timberD'], cloth: ['cloth'], leaf: ['turf', 'turfD'] },
      stain: { stone: 0x787c5c, metal: 0x946048, wood: 0x483c30, cloth: 0xc89c50 },
      dust: 0xb0a474, dustAmt: 0.3, shade: 0xa0b0ec, hatch: 0.18 },
    backdrop: [
      { kind: 'dunes', count: 16, r: [1.1, 1.36], h: 5, color: 0x808450, seed: 27, skip: [[Math.PI/2, 1.5]] },
      { kind: 'buttes', count: 10, r: [2.4, 3.4], h: [22, 50], w: [40, 70], slim: [0.05, 0.3], colors: [0x7c8468, 0x6c7864], seed: 31, skip: [[Math.PI/2, 1.35]] },
      { kind: 'destroyer', az: -1.95, r: 2.1, y: 62, scale: 1.3, color: 0xa4a8b8, color2: 0x848c9c, glow: 0x9ad8ff },
    ],
    ambient: { kind: 'dust', color: 0xfff0c8, count: 150, size: 0.24 },
    grass: { root: 0x5c683c, tip: 0xc4be84, dry: 0xf0d89c, height: [0.32, 0.8], cover: 0.5, density: 1.5, reach: 1.4, wind: 0.5, sway: 0.6, speed: 1, sheen: 0.45 },
    // the rest of the Empire's landing: ships coming down past the hills, fire trading out on the flanks, smoke standing in the sun
    warfront: { walkers: 0,
      troops: { fronts: [{ x: 112, z: 4, len: 14, ax: 1, gap: 26, n: 9 }, { x: -112, z: 4, len: 14, ax: 1, gap: 26, n: 9 }], colors: [0xe4e8ee, 0xe8ecf2], fire: [0x4aa8ff, 0xff3a2a], rate: 1, drop: 0.08 },
      flyers: [{ kind: 'tie', count: 2, wing: 2, alt: [50, 120], speed: [80, 120], every: [5, 11], fire: 0x5aff6a }, { kind: 'dropship', count: 1, alt: [50, 80], speed: [22, 32], every: [10, 18] }],
      blasts: 0.6, tracers: { rate: 1, colors: [0xff3a2a, 0x4aa8ff] }, columns: 4, smoke: { color: 0x8c8480, opacity: 0.4 }, wind: [5, 1.5] },
    beats: { fog: 0xd8b48c, fill: 1.05, tint: 0xffd4a4 },
    hazards: { barrel: 0xa33820 },
    sound: 'plains',
  },
  marrowmere: {   // Marrowmere, just after sunset (THE LAST FERRY): plum-coloured hills, a band of fire on the water, lamps coming on over the mere
    sky: { painted: true, top: 0x1c2250, mid: 0x6a5488, horizon: 0xff9c6c, below: 0x5a4658, bands: 16, stars: 70,
      sun: { el: 0.05, az: 0.95, color: 0xffe0a8, halo: 0xff8a58, size: 34 },
      streaks: { color: 0xffb088, count: 30 },
      cumulus: { count: 15, lit: 0xffb48c, mid: 0xb4748c, shade: 0x5c4c78, rim: 0x3c3460, lo: 0.16, hi: 0.62, size: 94, seed: 41 } },
    fog: 0x8a6c84, fogStart: 0.65, fogEnd: 2.8, haze: { len: 260, max: 0.66 },
    light: { sun: 0xffc49a, sunI: 1.95, dir: [30, 25, 34], hemiSky: 0x9c98cc, hemiGround: 0x6a5a58, fill: 1.0, rim: 0xffa878, rimI: 0.6 },
    grade: { sat: 1.06, contrast: 1.06, shadow: 0xe0dcfa, high: 0xfff0e0 },
    floor: { kind: 'grass', base: 0x6a6c4c, hi: 0x8c865c, line: 0x4c4e3e, seed: 53 },
    outer: 0x666848, outskirts: false,
    ground: { wear: 0x857468, drift: 0x8c845c, foot: 0x34303c, wind: 0.5,
      streets: [[[0, 0.7], [0.01, 0.3], [-0.01, 0], [0.02, -0.4], [0, -0.85], 3.6], [[-0.62, 0.6], [-0.4, 0.62], [0, 0.6], 2.6], [[0.62, 0.6], [0.4, 0.62], [0, 0.6], 2.6]] },
    pal: { turf: 0x666c48, turfD: 0x545a3c, stone: 0x989098, stoneD: 0x6a6270, timber: 0x8c6c50, timberD: 0x503e38, roof: 0x5a4a68, plate: 0x848aa0, imperial: 0x4e5468, stripe: 0xf0bc3c, crate: 0x8e6e4a, hull: 0x6c7c84, hay: 0xbc9c58, rope: 0xc0a478, scorch: 0x302a34, blast: 0xff7a30,
           water: 0x9a7890, waterD: 0x34305c, lamp: 0xffc878, red: 0xff4a38, cloth: 0xe8b83c, farland: 0x443f58, farwall: 0x645a74 },
    surf: { kinds: { stone: ['stone', 'stoneD'], metal: ['imperial', 'plate', 'stripe', 'hull', 'roof'], wood: ['crate', 'timber', 'timberD'], cloth: ['cloth', 'rope'], leaf: ['turf', 'turfD', 'hay'] },
      stain: { stone: 0x5c6050, metal: 0x8a5a48, wood: 0x40322c, cloth: 0xa88050 },
      dust: 0x9c8870, dustAmt: 0.28, shade: 0xa8a0e0, hatch: 0.17 },
    backdrop: [
      { kind: 'dunes', count: 14, r: [1.1, 1.4], h: 6, color: 0x5c5c4c, seed: 33, skip: [[Math.PI/2, 1.5]] },
      { kind: 'buttes', count: 10, r: [2.4, 3.4], h: [24, 54], w: [40, 70], slim: [0.05, 0.35], colors: [0x5a5070, 0x4c4866], seed: 37, skip: [[Math.PI/2, 1.35]] },
      { kind: 'destroyer', az: -1.3, r: 2.3, y: 66, scale: 1.2, color: 0x7c7490, color2: 0x5c5878, glow: 0x9ad8ff },
    ],
    ambient: { kind: 'dust', color: 0xffd8b0, count: 120, size: 0.2 },
    grass: { root: 0x454a34, tip: 0xa89468, dry: 0xd8a878, height: [0.28, 0.7], cover: 0.46, density: 1.4, reach: 1.4, wind: 0.45, sway: 0.55, speed: 0.9, sheen: 0.4 },
    warfront: { walkers: 0,
      troops: { fronts: [{ x: 112, z: 0, len: 14, ax: 1, gap: 26, n: 8 }, { x: -112, z: 0, len: 14, ax: 1, gap: 26, n: 8 }], colors: [0xe4e8ee, 0xe8ecf2], fire: [0x4aa8ff, 0xff3a2a], rate: 1, drop: 0.08 },
      flyers: [{ kind: 'dropship', count: 1, alt: [50, 80], speed: [22, 32], every: [10, 18] }],
      blasts: 0.5, tracers: { rate: 0.9, colors: [0xff3a2a, 0x4aa8ff] }, columns: 3, smoke: { color: 0x5c4c5c, opacity: 0.4 }, wind: [4, 1.5], epic: false },
    beats: { fog: 0x9a6c74, fill: 1.05, tint: 0xffc49c },
    hazards: { barrel: 0xa33820 },
    sound: 'plains',
  },
  sallow: {   // Sallow Reach, a ferry landing nobody uses (the Jedi's After You): the tide out for miles, a full moon in every pool of it
    sky: { painted: true, top: 0x0c1a34, mid: 0x28486c, horizon: 0x7ea2ac, below: 0x2a3c48, bands: 16, stars: 170,
      sun: { el: 0.3, az: 1.15, color: 0xf2f0dc, halo: 0x8fb4bc, size: 30, kind: 'moon' },
      streaks: { color: 0x7fa0ac, count: 22 },
      cumulus: { count: 12, lit: 0x86a4b4, mid: 0x4c6a84, shade: 0x2e4660, rim: 0x1c2e46, lo: 0.2, hi: 0.6, size: 90, seed: 17 } },
    fog: 0x50707e, fogStart: 0.7, fogEnd: 3.4, haze: { len: 150, max: 0.7 },
    light: { sun: 0xdce8f4, sunI: 1.75, dir: [18, 34, 30], hemiSky: 0x9ab6cc, hemiGround: 0x5e6058, fill: 0.98, rim: 0xffc27a, rimI: 0.5 },
    grade: { sat: 1.04, contrast: 1.06, shadow: 0xe2ecf8, high: 0xfcf6ea },
    floor: { kind: 'sand', base: 0x6f7468, hi: 0x868a7a, line: 0x545a54, seed: 47 },
    outer: 0x5e675c, outskirts: false,
    ground: { wear: 0x565c54, drift: 0x8a8e7e, foot: 0x263034, wind: 0.5,
      streets: [[[0, -0.62], [0, -0.1], [0.02, 0.36], 4], [[0.62, 0.42], [0.3, 0.4], [0.05, 0.36], 2.6], [[-0.7, -0.1], [-0.3, -0.18], [0, -0.3], 2.4]],
      puddles: { n: 46, color: 0x2c4a5c, lit: 0xbcd4d8 } },
    pal: { stone: 0x8f948c, stoneD: 0x666e6e, timber: 0x7c6a56, timberD: 0x54483e, roof: 0x3f5560, metal: 0x7e8a92, metalD: 0x48525a, imperial: 0x3c4450, stripe: 0xe0a83c, crate: 0x8a7050, rope: 0xb09a72, rust: 0x9a5a3c, hull: 0x5a8078, lamp: 0xffd08a, unlit: 0x3a3a34, weed: 0x54624a, recess: 0x161c24, red: 0xff4a38 },
    surf: { kinds: { stone: ['stone', 'stoneD'], metal: ['metal', 'metalD', 'imperial', 'stripe', 'hull', 'roof'], wood: ['crate', 'timber', 'timberD'], cloth: ['rope'] },
      stain: { stone: 0x5c6e58, metal: 0x8c5a40, wood: 0x40362c, cloth: 0x6a5c44 },
      dust: 0x8a8e7c, dustAmt: 0.25, shade: 0x9cc0dc, hatch: 0.16 },
    backdrop: [   // low islands a long way out, and nothing between here and them but wet mud
      { kind: 'dunes', count: 12, r: [1.75, 2.4], h: 3, color: 0x55625e, seed: 19 },
      { kind: 'buttes', count: 8, r: [5.4, 7.6], h: [12, 26], w: [30, 64], slim: [0.05, 0.3], colors: [0x43545c, 0x4c5e66], seed: 23, skip: [[Math.PI/2, 0.7]] },
    ],
    ambient: { kind: 'dust', color: 0xc8dce0, count: 70, size: 0.16 },
    mist: { color: 0x9ab8c0, count: 34, size: 11, opacity: 0.1 },
    hazards: { barrel: 0x8a4a34 },
    beats: { fog: 0x5a5a62, fill: 1.05, tint: 0xffd0a0 },
    sound: 'plains',
  },
  jedhaNight: {   // the temple on Jedha, burned and empty at night (Return to Jedha): moonlit indigo stone, a few candles, the gate's violet
    sky: { painted: true, top: 0x141a4c, mid: 0x3a4488, horizon: 0x8a74b4, below: 0x342c54, bands: 16, stars: 160,
      sun: { el: 0.5, az: -2.0, color: 0xeef0ff, halo: 0x8a90d0, size: 18, kind: 'moon' },
      streaks: { color: 0x7a78b8, count: 12 },
      cumulus: { count: 16, lit: 0x8c90cc, mid: 0x5c5c9c, shade: 0x3a3a70, rim: 0x282850, lo: 0.4, hi: 0.94, size: 80, seed: 23 } },
    fog: 0x423c5c, fogStart: 0.8, fogEnd: 3.6, haze: { len: 130, max: 0.6 },
    light: { sun: 0xe4e6f8, sunI: 1.85, dir: [-18, 40, 30], hemiSky: 0x9898bc, hemiGround: 0x64505c, fill: 0.86, rim: 0xb494ff, rimI: 0.65 },
    grade: { sat: 1.04, contrast: 1.08, shadow: 0xe4e0fa, high: 0xf6f0ff },
    floor: { kind: 'flagstone', base: 0x6c6470, seed: 4 },
    outer: 0x4a4256,
    ground: { wear: 0x544c5c, drift: 0x847a88, foot: 0x1e1830, wind: 0.8, streets: [[[-1, 0], [-0.3, 0], 4], [[0.3, 0], [1, 0], 4]],
      plaza: { at: [0, 0], r: 9.5, stone: 0x8a808c, stone2: 0x706676, tile: 0x5c4494, tile2: 0xa88c6c },
      way: { x: 0, z0: 0.36, z1: 1, w: 5, stone: 0x827886, stone2: 0x6a6072, tile: 0x5c4494 } },
    pal: { stone: 0xa0949c, stoneD: 0x786c7a, trim: 0xb8a078, banner: 0x6a3a8c, brazier: 0x9a6aff, inlay: 0x6a4aa8, gate: 0x9a6aff, seal: 0xff3a2a, door: 0x4a3c58,
      hallStone: 0x8a7e8a, hallStoneD: 0x645a6c, roof: 0x4a4258, hallTrim: 0xb8a078, hallBanner: 0x6a3a8c,
      ruin: true, tile: 0x4c5c9c, dome: 0xb8a078, domeD: 0x6a5a8c, recess: 0x1e1834, lamp: 0xffc070, leaf: 0x4a5c68, clay: 0x745c80, wood: 0x4c3c58, cloth: [0x6a3a8c, 0x8c7cb4, 0xe0d0b4, 0x4c5c9c] },
    surf: { kinds: { stone: ['stone', 'stoneD', 'hallStone', 'hallStoneD', 'roof', 'tile', 0x544c74, 0x484068], cloth: ['banner', 'cloth'], leaf: ['leaf'], wood: ['wood', 'door'], plaster: ['clay', 0x504868, 0x443c5c] },
      stain: { stone: 0x4c3c70, cloth: 0xa898c8, leaf: 0x6c8078, wood: 0x2c2038, plaster: 0x3c3058 },
      dust: 0x8c8294, dustAmt: 0.35, shade: 0xa8a4e4, hatch: 0.2 },
    // seen through the great hall's open windows and its broken roof (world/sanctum.js)
    backdrop: [
      // the holy city, dark: the same streets and walls as the siege
      { kind: 'souk', h: [14, 26], w: [10, 15], gap: 22, streets: 0, rows: 2, domes: 0.34, towers: 0.3, colors: [0x504868, 0x443c5c], domeColors: [0x6a5a8c, 0x504868], doors: [0xffc070, 0x2c2448], recess: 0x241c3c, beam: 0x2c2038 },
      { kind: 'ramparts', r: 2.6, segments: 30, h: 13, color: 0x544c74, color2: 0x484068, roof: 0x34305a, gaps: [-2.4] },
      // TOWERING (world/towering.js): the guardians, dark against the moon
      { kind: 'colossi', az: [0.7, 2.05, -0.55], r: 1.95, h: [82, 96], color: 0x544c74, color2: 0x484068, dark: 0x1e1834, metal: 0x6a5a8c },
    ],
    hazards: { vent: 0x3a2a4a, ventIdle: 0x1a1222, barrel: 0x8a2a30 },
    ambient: { kind: 'ash', color: 0xb8a8d8, count: 110, size: 0.22, opacity: 0.4 },
      mist: { color: 0x4a3a6a, count: 30, size: 9, opacity: 0.14 },
    beats: { fog: 0x2a2440, fill: 1.06, tint: 0xb090ff },
    sound: 'plains',
  },
  pens: {   // the Inquisitor prison moon Tessaril: wet blue rock at night under a violet gas giant, rain in the searchlights
    sky: { painted: true, top: 0x141c48, mid: 0x3c4c8c, horizon: 0x8c7cb8, below: 0x2c3050, bands: 16, stars: 90,
      sun: { el: 0.42, az: 2.2, color: 0xc8a4dc, halo: 0x7c64b0, size: 70, kind: 'moon' },   // the gas giant Tessaril circles
      streaks: { color: 0x7c78b4, count: 16 },
      cumulus: { count: 26, lit: 0x8c8cc4, mid: 0x545c94, shade: 0x343c6c, rim: 0x20284c, lo: 0.3, hi: 0.95, size: 96, seed: 29 } },
    fog: 0x3c4870, fogStart: 0.6, fogEnd: 2.9, haze: { len: 150, max: 0.66 },
    light: { sun: 0xd0dcff, sunI: 1.95, dir: [22, 38, 30], hemiSky: 0xa2aed4, hemiGround: 0x645c70, fill: 0.95, rim: 0xff8068, rimI: 0.6 },
    grade: { sat: 1.08, contrast: 1.07, shadow: 0xe6e2fa, high: 0xf8f4fa },
    floor: { kind: 'basalt', base: 0x606a84, seed: 53 },
    outer: 0x48506c, outskirts: false,   // (the crater's rim is its land)
    ground: { wear: 0x44506c, drift: 0x7484a4, foot: 0x20283c, wind: 0.4, puddles: 0.4,
      streets: [[[0, 0.64], [-0.33, 0.48], [-0.57, 0.17], [-0.43, -0.1], [0, -0.14], 3.4], [[0, -0.2], [0, -0.55], 4], [[0, -0.5], [0.62, -0.62], 2.6], [[0, -0.5], [-0.62, -0.62], 2.6]] },
    pal: { rock: 0x6c7898, rockD: 0x545e80, wall: 0x7c88a4, wallD: 0x505a78, spire: 0x343450, stripe: 0xbc4434, crate: 0x8c7460,
           red: 0xff4a38, lamp: 0xffd8a0, guide: 0x7ad8ff, cell: 0xffc880, puddle: 0x3c5480, shock: 0x9a7aff, beam: 0xc8d8ff, cloth: 0xa42c34, bone: 0xd8d4dc, recess: 0x1c2038 },
    surf: { kinds: { rock: ['rock', 'rockD', 0x5c6488, 0x4c5478], metal: ['wall', 'wallD', 'spire', 'stripe'], cloth: ['cloth'], wood: ['crate'] },
      stain: { rock: 0x8c94b8, metal: 0x84584c, cloth: 0xc48c84, wood: 0x503c34 },
      dust: 0x8494b4, dustAmt: 0.25, shade: 0x8c90f4, hatch: 0.2 },
    backdrop: [   // the crater's rim stands right at the edge and towers over the prison, the far peaks behind it
      { kind: 'buttes', count: 15, r: [1.5, 1.75], h: [40, 68], w: [14, 20], slim: [0.3, 0.8], spur: 0.5, colors: [0x5c6488, 0x4c5478], seed: 11, skip: [[-Math.PI/2, 0.55]] },
      { kind: 'buttes', count: 12, r: [2.4, 3.2], h: [80, 130], w: [22, 34], slim: [0.4, 0.9], spur: 0.4, colors: [0x4c5478, 0x5c6488], seed: 27, skip: [[-Math.PI/2, 0.4]] },
    ],
    ambient: { kind: 'rain', color: 0xa8b8d8, count: 420, size: 0.14, opacity: 0.55 },
      mist: { color: 0x4a5470, count: 36, size: 10, opacity: 0.14 },
    // the prison's traffic overhead: TIE patrols over the crater, and a transport dropping in for the next load
    warfront: { flyers: [{ kind: 'tie', count: 3, wing: 2, alt: [45, 110], speed: [70, 100], every: [6, 11], fire: 0x5aff6a },
      { kind: 'dropship', count: 1, alt: [60, 90], speed: [26, 36], every: [16, 26] }] },
    storm: { every: [4, 9], fill: 1.6, sky: 1.2, ramp: 2, fogFlash: 0.45, color: 0xd8e0ff },
    hazards: { barrel: 0x8a2a30 },
    beats: { fog: 0x343a52, fill: 1.06, tint: 0xa0a8e0 },
    sound: 'plains',
  },
  sith: {   // the Sith amphitheatre on Exegol: a duelling floor in the Citadel, the hall looming out of blue storm fog, as in the films
    sky: { painted: true, top: 0x0a0f1a, mid: 0x26344a, horizon: 0x587088, below: 0x3a4a5e, bands: 16,
      streaks: { color: 0x4a5e76, count: 26 },
      cumulus: { count: 30, lit: 0x4a5e76, mid: 0x3c4e66, shade: 0x2c3c52, rim: 0x26344a, lo: 0.24, hi: 0.96, size: 100, seed: 12 } },
    fog: 0x4e647c, fogStart: 0.06, fogEnd: 1.12, haze: { len: 45, max: 0.88 },
    light: { sun: 0xc8d8f0, sunI: 1.55, dir: [16, 40, 32], hemiSky: 0x8ca4c4, hemiGround: 0x484c5c, fill: 0.92, rim: 0xb4ccf4, rimI: 0.65 },
    grade: { sat: 0.9, contrast: 1.06, shadow: 0xe0e6fc, high: 0xf0f6ff },
    floor: { kind: 'flagstone', base: 0x545e6c, seed: 41 },
    outer: 0x48525e, outskirts: false,   // (the stands and the colonnade are its land)
    ground: { wear: 0x505c68, drift: 0x8c989c, foot: 0x242e3c, wind: 0.4, plaza: { at: [0, 0], r: 9.2, stone: 0x666f7c, stone2: 0x4c5664, tile: 0x90302a, tile2: 0x2c3448 },
      way: { x: 0, z0: -0.8, z1: 0.95, w: 5, stone: 0x606a78, stone2: 0x4c5664, tile: 0x90302a } },
    pal: { stone: 0x747e8a, stoneD: 0x505a6c, dark: 0x343850, robe: 0x2c2c40, metal: 0x78828e, voidGlow: 0x8ae4f4, cloth: 0xac2c30, face: 0x10121e, eyes: 0xff4a3a, bone: 0xd4d8d4 },
    surf: { kinds: { stone: ['stone', 'stoneD', 'dark', 0x343c54, 0x404a62], metal: ['metal'], cloth: ['cloth', 'robe'], rock: [0x4a586c, 0x3c4a5e] },
      stain: { stone: 0x4c5c68, metal: 0x905848, cloth: 0x5c4450, rock: 0xa8b4b8 },
      dust: 0x90a0a8, dustAmt: 0.32, shade: 0x90a0f4, hatch: 0.22 },
    backdrop: [
      { kind: 'pyramid', az: -Math.PI/2, r: 2.4, scale: 1.0, size: 1500, color: 0x343c54, color2: 0x404a62, glow: 0xa8f0f0 },
      { kind: 'buttes', count: 12, r: [2.4, 3.2], h: [50, 100], w: [12, 20], slim: [0.85, 1], spur: 0.4, colors: [0x4a586c, 0x3c4a5e], seed: 16, skip: [[-Math.PI/2, 0.45]] },
      // TOWERING (world/towering.js): the amphitheatre's colossal columns, and two Sith colossi either side of the Citadel
      { kind: 'colonnade', count: 16, r: [1.42, 1.5], h: [42, 60], radius: [2.2, 3], broken: 0.25, lintel: 0.4, glow: 0x8ae4f4, color: 0x404a62, color2: 0x343c54 },
      { kind: 'colossi', az: [-0.85, -2.3], r: 2.1, h: [80, 90], color: 0x343c54, color2: 0x404a62, dark: 0x141828, metal: 0x586478, blade: 0xff4a3a, eyes: 0xff4a3a },
    ],
    ambient: { kind: 'ash', color: 0xa0aac0, count: 120, size: 0.22, opacity: 0.45 },
      mist: { color: 0x7a90ac, count: 44, size: 13, opacity: 0.26 },
    warfront: { flyers: [{ kind: 'tie', count: 2, wing: 3, alt: [50, 110], speed: [80, 120], every: [3, 7], color2: 0x4a1218, fire: 0x5aff6a },
      { kind: 'xwing', count: 2, wing: 2, alt: [50, 110], speed: [80, 120], every: [3, 7], fire: 0xff3a2a }],
      blasts: 0.3, flash: 0xc8d4ff, tracers: { rate: 0.8, colors: [0xff3a2a, 0x5aff6a] }, columns: 1, smoke: 0x1e1a24 },
    storm: { every: [2.5, 6], fill: 1.9, sky: 1.4, ramp: 2, fogFlash: 0.55, color: 0xdce6ff },
    hazards: { barrel: 0x8a2a30 },
    beats: { fog: 0x232a40, fill: 1.08, tint: 0x8fa0e0 },
    sound: 'plains',
  },
  // ---- the Mandalorian's own story (data/campaign-mando.js) ----
  outpost: {   // Salt Hollow on Orvane: an adobe town with teal domes on a cracked salt pan, afternoon sun, red buttes going blue with distance
    sky: { painted: true, top: 0x1c4f94, mid: 0x5fb4d0, horizon: 0xf7dfba, below: 0xd2b49c, bands: 16,
      sun: { el: 0.5, color: 0xfff0c8, halo: 0xffe0a0, size: 22 },
      streaks: { color: 0xd8ecf2, count: 16 },
      cumulus: { count: 24, lit: 0xfff3dc, mid: 0xe9c9b4, shade: 0xa9a2c4, rim: 0x7c86b8, lo: 0.5, hi: 0.97, size: 84, seed: 23 },
      // the ringed giant Orvane goes round, and a small moon
      worlds: [{ az: 1.66, el: 0.4, r: 52, color: 0xe8d6cc, color2: 0xb99ab0, tilt: -0.38, ring: 0xf4e6d8, a: 0.78, seed: 5 }, { az: 1.08, el: 0.66, r: 13, color: 0xe4e0ec, color2: 0xc4c0d4, a: 0.6, seed: 2 }],
      ridges: [{ color: 0xe6d0c4, h: 0.045, seed: 13 }, { color: 0xe8cab6, h: 0.022, seed: 4 }] },
    fog: 0x9fa4cc, fogStart: 0.8, fogEnd: 4.2, haze: { len: 190, max: 0.74 },
    // a warm key from the side and a blue fill: the shade is a colour, not a darker beige. The floor stays a value under the
    // whitewash so the troopers' armour still reads
    light: { sun: 0xffe0b2, sunI: 2.1, dir: [-34, 34, 20], hemiSky: 0xa9c4f6, hemiGround: 0x9a6a58, fill: 0.72, rim: 0xffc890, rimI: 0.35 },
    grade: { sat: 1.14, contrast: 1.08, shadow: 0xe4e6ff, high: 0xfff2de },
    glow: 0.8,
    floor: { kind: 'salt', base: 0xc6b6aa, hi: 0xf2ebe4, line: 0x94483c, seed: 31 },   // (a crust of salt over red earth: every crack shows it)
    outer: 0xd8c8bc, land: ORVANE_TOWN,
    ground: { wear: 0x9c5e4e, drift: 0xeae0d8, foot: 0x5a2c34, wind: 0.5,
      streets: [[[0, 1], [0, 0.1], [0, -0.42], 6], [[-1, -0.04], [0, 0], [1, 0.06], 5], [[-0.5, 0.95], [-0.3, 0.35], [0, 0], 3], [[0, 0], [0.42, -0.5], [0.5, -1], 3.4], [[0, 0], [-0.42, -0.52], [-0.5, -1], 3], [[0.42, -0.62], [0, -1], [-0.42, -0.62], 3.4]],
      plaza: { at: [0, 0], r: 7.4, stone: 0xb99a80, stone2: 0xa58068, tile: 0x2f8d8c, tile2: 0xb4503a } },
    pal: { adobe: 0xe6d2b4, adobeD: 0xc4a180, trim: 0x74452c, metal: 0x7a8a92, rust: 0xa3512e, hull: 0x9aa09a, hullD: 0x4a4e58,
           stripe: 0xe0a233, crate: 0x94663e, glass: 0x2a3a4a, lamp: 0xffc070, engine: 0x7ad0ff,
           stone: 0xc2a88e, stoneD: 0x957a6c, rose: 0xd39a7e, teal: 0x2a8f8d, tealD: 0x1c6470, dome: 0xc87a4e, clay: 0xb8683f, recess: 0x33222e, leaf: 0x5f8a45, aqua: 0x6fe6dc, mesa: 0xa4523c,
           cloth: [0xb93a2c, 0x23808a, 0xdf9a2e, 0x6b7a35], mural: [0xdf9a2f, 0xc75a33, 0xf0cf8a, 0x8a3432] },
    surf: { kinds: { plaster: ['adobe', 'adobeD', 'rose', 'dome', 'mural', 0xc8a67c, 0xa8845c, 0xdcb896, 0xcf8e74], rock: ['mesa', 0xb87a5a, 0xa06848, 0x94463a, 0xb26048], wood: ['trim', 'crate', 0x7a5236], metal: ['metal', 'rust', 'hull', 'hullD', 'teal', 'tealD'], cloth: ['cloth'], stone: ['clay', 'stone', 'stoneD'] },
      stain: { plaster: 0xb0623c, rock: 0xd09a78, wood: 0x4a2a1e, metal: 0x9a5430, cloth: 0xf0dfc0, stone: 0x8a4a30 },
      dust: 0xd9b894, dustAmt: 0.55, shade: 0x93a4f0, hatch: 0.22 },
    backdrop: [
      { kind: 'souk', open: ['w'], h: [3.5, 7], w: [6, 10], gap: 7, rows: 2, colors: [0xe6d2b4, 0xdcb896, 0xcf8e74, 0xc4a180], domeColors: [0x2a8f8d, 0xc87a4e, 0xe6d2b4], domes: 0.42, towers: 0.24, doors: [0x2a8f8d, 0xb93a2c, 0x23808a], roof: 0xc4a180, beam: 0x74452c, recess: 0x4a2f38 },
      { kind: 'palms', az: [0.55, 1.25, 2.3, -0.5, -1.2, -2.2], r: 1.16, h: [9, 14], bark: 0x7a5236, leaf: 0x5f8a45 },
      // TOWERING: red buttes close behind the town, each its own shape, with a natural arch in the gap to the south
      // the saltworks, out west: ponds that turn as they dry, cones of raked salt, windmills to lift the brine
      { kind: 'saltworks', side: 'w', cols: 4, rows: 3, pond: [18, 11], heap: 45, cones: 20, colors: [0x3fa8a4, 0xd97a8c, 0x7cc4b4, 0xc4566c, 0xe8a49c], salt: 0xf2eae4, earth: 0xc48a78, wood: 0x74452c, wall: 0xe6d2b4, cap: 0xc87a4e, door: 0x2a8f8d, mills: [[-24, 90, 1.25], [17, 92, 1.1], [47, 34, 1]], sheds: [[52, 20], [-51, 20]] },
      { kind: 'waymarks', cloth: [0xb93a2c, 0x23808a, 0xdf9a2e, 0xf0e2c8], wood: 0x74452c, stone: 0xb08a78, rope: 0xc8a67c },
      { kind: 'litter', n: 190, keep: ['w'], rock: [0xa4523c, 0x94463a, 0xb87a5a], salt: 0xf2eae4, leaf: 0x7c8a5a, clay: 0xb8683f, metal: 0x7a8a92, masts: 9 },
      { kind: 'buttes', az: [0.5, 1.25, 2.3, -0.35, -2.25], r: [2.3, 2.6], h: [58, 96], w: [15, 23], slim: [0.2, 0.75], spur: 0.7, colors: [0xa4523c, 0x94463a, 0xb26048], seed: 5 },
      { kind: 'arch', az: -1.35, r: 2.9, span: 62, h: 62, thick: 11, color: 0xa4523c, seed: 9 },
      { kind: 'buttes', count: 11, r: [4.5, 9], h: [50, 120], w: [40, 85], slim: [0, 0.3], spur: 0.4, colors: [0x94463a, 0xa4523c], seed: 31 },
    ],
    ambient: { kind: 'dust', color: 0xfff8ec, count: 160, size: 0.24 },
    // a trade town's own sky: freighters coming and going, no fleets and no war on the horizon
    warfront: { flyers: [{ kind: 'freighter', count: 2, alt: [60, 120], speed: [26, 44], every: [9, 18] }], blasts: 0, columns: 0, smoke: 0x5a5048, epic: false },
    beats: { fog: 0xe8c8a0, fill: 1.05, tint: 0xffd8a8 },
    hazards: { barrel: 0xa33820 },
    sound: 'temple',
  },
  covert: {   // the clan's covert on Orvane: a red canyon at dusk, the dwellings burning, the hangar lit at the canyon's head
    sky: { painted: true, top: 0x2c2c6a, mid: 0xb45a80, horizon: 0xffb87e, below: 0x84505a, bands: 16, stars: 90,
      sun: { el: 0.13, color: 0xffe6b0, halo: 0xff9e62, size: 26 },
      streaks: { color: 0xffb49a, count: 18 },
      worlds: [{ az: 1.66, el: 0.44, r: 52, color: 0xffc8a8, color2: 0xb87a98, tilt: -0.38, ring: 0xffdcc0, a: 0.6, seed: 5 }],   // (the giant Orvane goes round)
      cumulus: { count: 20, lit: 0xffbf92, mid: 0xdc7686, shade: 0x7e4e8c, rim: 0x4c3a7c, lo: 0.45, hi: 0.95, size: 80, seed: 17 },
      ridges: [{ color: 0x8c5a8a, h: 0.12, seed: 17 }, { color: 0x7a4668, h: 0.07, seed: 6 }] },
    fog: 0x94648c, fogStart: 0.8, fogEnd: 4.0, haze: { len: 170, max: 0.72 },
    // dusk and fire: a low orange key and a violet fill, so the shade is a colour and the armour separates from the red rock
    light: { sun: 0xffd0a4, sunI: 1.9, dir: [-26, 26, -30], hemiSky: 0xa8b0f4, hemiGround: 0x7c5c5c, fill: 0.95, rim: 0x9eb0ff, rimI: 0.6 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe6e0ff, high: 0xfff0dc },
    floor: { kind: 'sand', base: 0xa89482, hi: 0xc8b49c, line: 0x7a6462, seed: 27 },
    outer: 0x9c8070,
    ground: { wear: 0x7e6a64, drift: 0xd4bca0, foot: 0x40304a, wind: 0.8,
      streets: [[[0, 1], [0, 0.4], [0, -0.2], 6], [[-0.7, 0.44], [-0.35, 0.36], [0, 0.42], 2.6], [[0, -0.1], [-0.5, -0.42], [-0.9, -0.5], 3.4], [[0, -0.1], [0.45, -0.35], [0.9, -0.4], 3.4], [[0, -0.2], [0.05, -0.7], [0, -1], 4]] },
    pal: { rock: 0xa8684e, rockD: 0x8e5650, clay: 0xe2c49e, clayD: 0xbc9270, char: 0x574248, beskar: 0xb4bcc6, metal: 0x76808c, metalD: 0x4a4e5c,
           imperial: 0x565c6a, stripe: 0xe0a640, crate: 0x8c6c50, glass: 0x1a2430, lamp: 0xffc67c, fire: 0xff8a3a, ember: 0xffd070,
           molten: 0xff8a2e, engine: 0x7ad0ff, hull: 0x7e9082, wood: 0x6a4436, blue: 0x3c7c8c, recess: 0x33222e, leaf: 0x6a8a52, bone: 0xf0dfc0,
           cloth: [0x9c2f34, 0x2f7484, 0xe0a640] },
    surf: { kinds: { plaster: ['clay', 'clayD', 'char'], rock: ['rock', 'rockD', 0x9a5444, 0xa85c44, 0x8a4a48], wood: ['crate', 'wood'], metal: ['metal', 'metalD', 'imperial', 'beskar', 'blue'], cloth: ['cloth'] },
      stain: { plaster: 0xa85c3e, rock: 0xd0967a, wood: 0x4a2a1e, metal: 0x9a5430, cloth: 0xf0dfc0 },
      dust: 0xc8a890, dustAmt: 0.6, shade: 0xa4a4f0, hatch: 0.22 },
    backdrop: [
      // the red canyon: its walls close behind the yard, then range on range of buttes in the violet haze
      { kind: 'buttes', count: 13, r: [1.55, 1.8], h: [44, 84], w: [16, 24], slim: [0.05, 0.5], spur: 0.6, colors: [0xa85c44, 0x9a5444, 0x8a4a48], seed: 8 },
      { kind: 'arch', az: -1.4, r: 3.2, span: 58, h: 60, thick: 11, color: 0xa85c44, seed: 4 },
      { kind: 'buttes', count: 11, r: [4, 8], h: [60, 130], w: [40, 80], slim: [0, 0.3], spur: 0.4, colors: [0x9a5444, 0x8a4a48], seed: 44 },
    ],
    ambient: { kind: 'embers', color: 0xff8a3a, count: 200 },
    mist: { color: 0xa8708a, count: 30, size: 10, opacity: 0.14 },
    // the raid: dropships over the rim, smoke columns from the burning dwellings
    warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [40, 70], speed: [20, 32], every: [7, 12] }, { kind: 'tie', count: 1, wing: 2, alt: [45, 80], speed: [70, 100], every: [7, 12], fire: 0x5aff6a }],
      blasts: 0.45, tracers: { rate: 0.7, colors: [0xff3a2a, 0xff7a3a] }, columns: 4, smoke: 0x2e2422 },
    beats: { fog: 0xb0604e, fill: 1.08, tint: 0xff9a60 },
    hazards: { barrel: 0xa33820 },
    sound: 'foundry',
  },
  barge: {   // the Gallows, the Magistrate's prison barge on the storm sea of Vell: night, rain, floodlights on a wet deck
    sky: { painted: true, top: 0x0c1430, mid: 0x1c3c5c, horizon: 0x4a7a88, below: 0x142c3c, bands: 16,
      sun: { el: 0.42, color: 0xd0e0f0, halo: 0x5c8cb0, size: 12 },
      streaks: { color: 0x4a7490, count: 26 },
      cumulus: { count: 34, lit: 0x55788e, mid: 0x36566f, shade: 0x22384f, rim: 0x142440, lo: 0.25, hi: 0.96, size: 118, seed: 5 } },
    fog: 0x2c4a60, fogStart: 0.75, fogEnd: 3.4, haze: { len: 150, max: 0.76 },
    // a cold key from the moon and the floodlights, warm lamps and a warm rim, so the armour reads against the steel
    light: { sun: 0xc8e0ff, sunI: 1.6, dir: [16, 40, 28], hemiSky: 0x7ca4d4, hemiGround: 0x3a4a5c, fill: 0.86, rim: 0xffa070, rimI: 0.6 },
    grade: { sat: 1.12, contrast: 1.06, shadow: 0xdfe8ff, high: 0xfff4e4 },
    floor: { kind: 'deck', base: 0x62747e, stripe: 0xe0a640, seed: 23 },
    outer: 0x1e4254,
    ground: { wear: 0x4a5a66, drift: 0x7e9298, foot: 0x1c2a40, wind: 0.5,
      streets: [[[0, 1], [0, 0.2], [0, -0.7], 5], [[-0.6, 0.1], [0, 0.15], [0.6, 0], 4]],
      puddles: { n: 54, color: 0x3c6880, lit: 0xb4dce4 } },
    pal: { metal: 0x82949e, metalD: 0x4c5a68, rust: 0xac6040, hullM: 0x50687a, stripe: 0xe0a640, crate: 0x4a7f7c, bar: 0x2c3444,
           lamp: 0xffe2a8, alarm: 0xff4a34, cell: 0x86c0d8, lane: 0xe0a640, hull: 0xa87c50, skye: 0x3aa8d8 },
    surf: { kinds: { metal: ['metal', 'metalD', 'rust', 'hullM', 'crate', 0x5a6e7a, 0x46586a], rock: [0x3e566a, 0x34495e] },
      stain: { metal: 0xa8593a, rock: 0x4e6c80 },
      dust: 0x6c8c98, dustAmt: 0.3, shade: 0x8ca4f0, hatch: 0.2 },
    backdrop: [
      { kind: 'dunes', count: 22, r: [1.15, 1.6], h: 3, color: 0x2a5468 },   // the swell
      { kind: 'buttes', count: 7, r: [2.6, 4], h: [30, 70], w: [9, 18], slim: [0.3, 0.9], spur: 0.8, colors: [0x3e566a, 0x34495e], seed: 12 },   // sea stacks, high as the storm
      { kind: 'stacks', count: 2, r: [1.6, 1.9], h: [14, 18], color: 0x5a6e7a, band: 0xe0a640, glow: 0xff4a34, smoke: 0x466070 },   // the barge's own funnels
      { kind: 'tower', az: -Math.PI / 2 + 0.5, r: 1.7, h: 160, w: 26, sides: 6, tiers: 4, color: 0x5a6e7a, color2: 0x46586a, glow: 0xff4a34, windows: 0xffe2a8, beacon: 0xff3a2a },
    ],
    ambient: { kind: 'snow', color: 0xb8c8d8, count: 320, size: 0.16, opacity: 0.6 },   // rain and spray
    mist: { color: 0x5a6a7a, count: 40, size: 12, opacity: 0.15 },
    warfront: { flyers: [{ kind: 'dropship', count: 1, alt: [35, 60], speed: [20, 30], every: [9, 15] }],
      blasts: 0.15, tracers: { rate: 0.3, colors: [0xff3a2a, 0xff7a3a] }, columns: 0, smoke: 0x2a3038 },
    storm: { every: [4, 9], fill: 1.7, sky: 1.4, ramp: 2, fogFlash: 0.5, color: 0xdce6ff },
    beats: { fog: 0x24405a, fill: 1.06, tint: 0x9ab8e0 },
    hazards: { barrel: 0xa33820 },
    sound: 'foundry',
  },
  holdfast: {   // the old holdfast in the cedar forest of Thane: a misty dawn, gold light through the trees
    sky: { painted: true, top: 0x3c7cba, mid: 0x93cbd0, horizon: 0xffeabc, below: 0xb4c49a, bands: 16,
      sun: { el: 0.24, color: 0xfff2c8, halo: 0xffdc98, size: 26 },
      streaks: { color: 0xf4f4e4, count: 14 },
      cumulus: { count: 20, lit: 0xfff6de, mid: 0xf2d4b2, shade: 0xa9b6cc, rim: 0x86a0bc, lo: 0.4, hi: 0.95, size: 84, seed: 9 },
      ridges: [{ color: 0x9dbcb8, h: 0.12, seed: 9 }, { color: 0x86aa98, h: 0.07, seed: 3 }] },
    fog: 0xb0cdc4, fogStart: 0.75, fogEnd: 3.4, haze: { len: 120, max: 0.8 },
    light: { sun: 0xffe2ac, sunI: 2.1, dir: [-30, 30, 30], hemiSky: 0xc4dcf4, hemiGround: 0x7c8a60, fill: 1.12, rim: 0xffdca0, rimI: 0.45 },
    grade: { sat: 1.08, contrast: 1.05, shadow: 0xe2ecff, high: 0xfff4dc },
    floor: { kind: 'grass', base: 0x74883f, hi: 0x90a250, line: 0x56703a, seed: 33 },
    outer: 0x6a8246,
    ground: { wear: 0xa08a62, drift: 0xa8b462, foot: 0x3a4a34, wind: 0.6,
      streets: [[[0, -1], [0, -0.38], [0, 0.1], [0, 0.6], 4.2], [[-0.66, -0.56], [-0.3, -0.5], [0, -0.42], 2], [[0.66, -0.5], [0.3, -0.48], [0, -0.42], 2]],
      plaza: { at: [0, 5], r: 6.2, stone: 0xb0aa94, stone2: 0x98947e, tile: 0x8a9670, tile2: 0xa09a84 } },
    pal: { stone: 0xbcb49e, stoneD: 0x96927e, moss: 0x7c9c42, bark: 0x8e705c, leaf: 0x3e7450, leafL: 0x64944e, wood: 0x9c7048,
           beskar: 0xb4bcc6, imperial: 0x5c6472, fire: 0xff9a48, ember: 0xffd078, water: 0x3c8088, recess: 0x2c3030, bone: 0xf0e8d0, cloth: [0x9c3a34, 0xe0a640] },
    surf: { kinds: { stone: ['stone', 'stoneD', 0x8ca094, 0x7c9088], bark: ['bark'], leaf: ['leaf', 'leafL', 'moss', 0x3e6c50, 0x4c7c54], wood: ['wood'], metal: ['imperial', 'beskar'], cloth: ['cloth'] },
      stain: { stone: 0x7c9450, bark: 0x7c8c4c, leaf: 0x9cb458, wood: 0x5c3c28, metal: 0x8a5a3c, cloth: 0xe0a640 },
      dust: 0x8ca050, dustAmt: 0.42, shade: 0x92b0f0, hatch: 0.2 },
    backdrop: [
      { kind: 'spires', count: 40, r: [1.25, 1.9], h: [14, 26], w: [2, 3.5], color: 0x3e6c50, color2: 0x4c7c54 },   // the cedars past the clearing
      { kind: 'cliffs', count: 10, r: [2.0, 2.6], h: [18, 30], w: 0.3, color: 0x8ca094, color2: 0x7c9088 },
      // TOWERING (world/towering.js): Thane's great cedars, a hundred metres tall round the clearing
      { kind: 'giants', shape: 'cedar', count: 14, r: [1.15, 1.45], h: [70, 110], trunk: [2.2, 3.4], crown: [10, 14], tiers: 7, bark: 0x8e705c, leaf: 0x3e6c50, leaf2: 0x4c7c54 },
    ],
    ambient: { kind: 'dust', color: 0xfff0c0, count: 140, size: 0.2 },
    mist: { color: 0xd8dcc8, count: 50, size: 12, opacity: 0.2 },
    warfront: { flyers: [{ kind: 'dropship', count: 1, alt: [40, 70], speed: [18, 28], every: [10, 16] }],
      blasts: 0.1, tracers: { rate: 0.3, colors: [0xff3a2a, 0xff7a3a] }, columns: 1, smoke: 0x6a6a5a },
    beats: { fog: 0xb8a888, fill: 1.05, tint: 0xffe0a8 },
    hazards: { barrel: 0xa33820 },
    sound: 'plains',
  },
  citadel: {   // the Iron Citadel on Duren: an iron yard under a sky of foundry smoke, the furnace glowing behind the throne
    sky: { painted: true, top: 0x282040, mid: 0x94443e, horizon: 0xffa65a, below: 0x5a343a, bands: 16,
      sun: { el: 0.14, color: 0xffe0a0, halo: 0xff8a4a, size: 28 },
      streaks: { color: 0xd8705a, count: 20 },
      cumulus: { count: 30, lit: 0xe88862, mid: 0x9c4e56, shade: 0x54345a, rim: 0x30244a, lo: 0.3, hi: 0.96, size: 104, seed: 15 } },
    fog: 0x7a4c5c, fogStart: 0.75, fogEnd: 3.6, haze: { len: 160, max: 0.74 },
    light: { sun: 0xffbc88, sunI: 2.1, dir: [-20, 30, 34], hemiSky: 0xbcb0d8, hemiGround: 0x7c5850, fill: 0.98, rim: 0x9eb0ff, rimI: 0.6 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe2e2ff, high: 0xfff0dc },
    floor: { kind: 'flagstone', base: 0x7c7276, seed: 37 },
    outer: 0x5c4c54,
    ground: { wear: 0x62565e, drift: 0x9c8480, foot: 0x2c2238, wind: 0.5,
      streets: [[[-1, 0.1], [0, 0.05], [1, 0.1], 5]],
      way: { x: 0, z0: -0.8, z1: 0.98, w: 5, stone: 0x948a90, stone2: 0x7a7078, tile: 0xa83c30 } },
    pal: { iron: 0x86868e, ironD: 0x5c5a66, rivet: 0xa4acba, beskar: 0xb4bcc6, rust: 0xa45c3c, cloth: 0xa42c28, gold: 0xd09a44, stripe: 0xd09a44,
           fire: 0xff8a3a, ember: 0xffd070, molten: 0xff7a2a },
    surf: { kinds: { metal: ['iron', 'ironD', 'rivet', 'beskar', 'rust', 'gold', 0x5c5868, 0x6c6070], cloth: ['cloth'] },
      stain: { metal: 0x9c4e34, cloth: 0x7a1e24 },
      dust: 0x8c7478, dustAmt: 0.35, shade: 0xb0a8e8, hatch: 0.2 },
    backdrop: [
      { kind: 'stacks', count: 8, r: [1.4, 2.0], h: [24, 38], color: 0x5c5868, band: 0xa4acba, glow: 0xff8a3a, smoke: 0x7a5460 },
      { kind: 'towers', count: 24, r: [1.6, 2.6], h: [14, 34], color: 0x5c5868, color2: 0x6c6070, windows: 0xff7a3a },
      // TOWERING (world/towering.js): the Citadel's keep itself, an iron mountain behind the throne
      { kind: 'tower', az: -Math.PI/2, r: 1.5, h: 210, w: 34, sides: 4, tiers: 5, color: 0x5c5868, color2: 0x6c6070, glow: 0xff7a2a, windows: 0xff7a3a, beacon: 0xff3a2a },
    ],
    ambient: { kind: 'ash', color: 0xc8a898, count: 160, size: 0.22, opacity: 0.5 },
    warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [45, 80], speed: [20, 32], every: [7, 12] }],
      blasts: 0.35, tracers: { rate: 0.6, colors: [0xff3a2a, 0x5ab0ff] }, columns: 3, smoke: 0x2a2220 },
    beats: { fog: 0x94504a, fill: 1.08, tint: 0xff9a60 },
    hazards: { barrel: 0xa33820 },
    sound: 'foundry',
  },
};
// the Burning Archive as the mission plays it: the same burning night, the court and the vault laid out round the hall
MISSION_WORLDS.archiveRoute = { ...MISSION_WORLDS.archive, ground: { ...MISSION_WORLDS.archive.ground, streets: [], way: null } };
// THE MELTWORKS on Caldus (the Mando's story): the foundry's plan cut into a frozen moon. Blue ice all round, the furnace the one warm thing in it
MISSION_WORLDS.meltworks = {
  sky: { painted: true, top: 0x2c5c96, mid: 0x7cbcd8, horizon: 0xffe6cc, below: 0xa4c4d4, bands: 16,
    sun: { el: 0.2, color: 0xfff4dc, halo: 0xffd8b0, size: 24 },
    streaks: { color: 0xeaf6fa, count: 18 },
    cumulus: { count: 22, lit: 0xfdf6f0, mid: 0xd4dcec, shade: 0x8ea8cc, rim: 0x6c8cb8, lo: 0.36, hi: 0.95, size: 92, seed: 21 } },
  fog: 0xa4c8d8, fogStart: 0.8, fogEnd: 3.8, haze: { len: 150, max: 0.72 },
  light: { sun: 0xffeed4, sunI: 2.0, dir: [-34, 34, 20], hemiSky: 0xbcdcf8, hemiGround: 0x7a7480, fill: 1.0, rim: 0xffa060, rimI: 0.55 },
  grade: { sat: 1.1, contrast: 1.06, shadow: 0xdceaff, high: 0xfff4e4 },
  floor: { kind: 'deck', base: 0x7a8694, stripe: 0xe0a040, seed: 9 },
  outer: 0xc4dcea,
  ground: { wear: 0x5e6878, drift: 0xdcecf4, foot: 0x2a3450, wind: 0.5,
    streets: [[[0, 1], [0, 0.45], [0, 0.18], 3], [[0, -1], [0, -0.18], 3], [[-1, 0], [-0.2, 0], 3], [[1, 0], [0.2, 0], 3]] },
  pal: { metal: 0x8494a4, metalD: 0x586478, rust: 0xa8603e, stripe: 0xe0a040, molten: 0xff8428, beacon: 0xff5040,
         snow: 0xeaf4fa, ice: 0xa4d4e8, iron: 0x7c5a50, beskar: 0xb8c4d0 },
  surf: { kinds: { metal: ['metal', 'metalD', 'rust', 'stripe', 'iron', 'beskar', 0x6a7484], rock: [0x9ccce0, 0xb8dcea, 0x84b4d4] },
    stain: { metal: 0x9c5a3c, rock: 0xe8f6fc },
    dust: 0xe0eef6, dustAmt: 0.42, shade: 0x94b8f4, hatch: 0.18 },
  backdrop: [
    { kind: 'buttes', count: 15, r: [1.4, 1.75], h: [22, 44], w: [13, 21], slim: [0.1, 0.4], colors: [0x9ccce0, 0xb8dcea, 0x84b4d4], seed: 5 },
    { kind: 'buttes', count: 9, r: [2.1, 2.7], h: [60, 100], w: [22, 36], slim: [0.2, 0.6], colors: [0xb8dcea, 0x9ccce0], seed: 12 },
    { kind: 'stacks', count: 5, r: [1.15, 1.3], h: [16, 24], color: 0x6a7484, band: 0xe0a040, glow: 0xff8a2a, smoke: 0xa8a8b8 },
    // TOWERING (world/towering.js): the crane over the pit
    { kind: 'gantry', axis: 'x', at: 0.25, y: 32, color: 0x6a7484, color2: 0x586478, stripe: 0xe0a040, lamp: 0xff5040 },
  ],
  ambient: { kind: 'snow', color: 0xffffff, count: 240, size: 0.2, opacity: 0.8 },
  beats: { fog: 0xc89c94, fill: 1.05, tint: 0xffb890 },
  sound: 'foundry', hazards: { barrel: 0xa33820 },
};

/* BATTLE MAPS — the large open fields for big squad battles (data/battlemaps.js) keep one look whatever WORLD is picked.
   They are two to three times the size of a campaign arena, so fog starts nearer (as a share of the arena) and the
   backdrop sits further out; the sky dome and the sun's shadow box ride along with the hero (world/atmosphere.js). */
export const BATTLE_WORLDS = {
  grassland: {   // the Grass Sea of Lothal: gold and green grass under a teal afternoon sky, banded cones of rock to the horizon
    sky: { painted: true, top: 0x1f6c9c, mid: 0x62bcc4, horizon: 0xffe2ac, below: 0xb0a878, bands: 16,
      sun: { el: 0.24, color: 0xfff4cc, halo: 0xffdc94, size: 24 },
      streaks: { color: 0xfff0d0, count: 20 },
      cumulus: { count: 24, lit: 0xfff4dc, mid: 0xf4d4b4, shade: 0xa8a8c0, rim: 0x7c90b0, lo: 0.36, hi: 0.95, size: 96, seed: 17 } },
    fog: 0xc8d0b8, fogStart: 0.5, fogEnd: 2.3, haze: { len: 260, max: 0.7 },
    light: { sun: 0xffecc0, sunI: 2.05, dir: [-26, 36, 30], hemiSky: 0xbcdcf4, hemiGround: 0x7c7c5c, fill: 0.95, rim: 0xffdca8, rimI: 0.45 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe2e6ff, high: 0xfff4da },
    floor: { kind: 'grass', base: 0x8c8e48, hi: 0xb4a858, line: 0x64743c, seed: 21 },
    outer: 0x8c8c48,
    ground: { wear: 0xb09468, drift: 0xb4aa5c, foot: 0x3c4434, wind: 0.6,
      streets: [[[0, 0.62], [-0.02, 0.4], [0.06, 0.18], [0.02, -0.12], [0, -0.4], [0, -0.66], 3.6], [[-0.7, 0.3], [-0.3, 0.22], [0.06, 0.18], 2.4], [[0.02, -0.12], [0.42, -0.1], [0.8, -0.02], 2.4], [[-0.5, -0.66], [0, -0.66], [0.5, -0.66], 3]] },
    pal: { stone: 0xc49a78, stoneD: 0xa07868, turf: 0x8c8c48, bag: 0xc0a478, metal: 0x8894a4, imperial: 0x5c6880, plate: 0x8c98ac, crate: 0xa87c50,
           stripe: 0xe0a440, lamp: 0xffcc80, scorch: 0x4a4038, blast: 0xff7a30, beacon: 0xff5040, ship: 0xe4dcc8, shipMark: 0xc05c34, glass: 0x34607c, tie: 0x808c9c, cloth: 0xb03830, strip: 0xbcecff },
    surf: { kinds: { metal: ['metal', 'imperial', 'plate', 'stripe', 'ship', 'shipMark', 'tie', 0xa0a8b4, 0x848c9c], rock: ['stone', 'stoneD', 0xb48c74, 0x987468], stone: ['bag'], cloth: ['cloth'] },
      stain: { metal: 0x9c5c40, rock: 0xe4c094, stone: 0x94784c, cloth: 0xe4c8a0 },
      dust: 0xb8a868, dustAmt: 0.38, shade: 0xa0a8f0, hatch: 0.2 },
    backdrop: [
      { kind: 'buttes', count: 22, r: [1.5, 2.3], h: [30, 82], w: [8, 14], slim: [0.85, 1], spur: 0.5, colors: [0xb48c74, 0x987468, 0xc49a78], seed: 9 },
      { kind: 'buttes', count: 12, r: [2.6, 3.4], h: [90, 150], w: [18, 28], slim: [0.8, 1], spur: 0.4, colors: [0xb48c74, 0x987468], seed: 23 },
      { kind: 'dunes', count: 14, r: [1.08, 1.3], h: 4, color: 0x8c8c48, seed: 0x420493d3 },
      { kind: 'walker', az: -1.9, r: 1.7, scale: 1.4, color: 0xa0a8b4, color2: 0x848c9c, glow: 0xff5a3a },
      { kind: 'destroyer', az: -1.3, r: 2.0, y: 46, scale: 1.3, color: 0xa0a8b4, color2: 0x848c9c, glow: 0x9ad8ff },
    ],
    ambient: { kind: 'dust', color: 0xfff0c8, count: 160, size: 0.28 },
    // the GRASS SEA itself: waist-high grass in patches, green going gold, rippling under a steady westerly (world/grass.js)
    grass: { root: 0x5c6430, tip: 0xb8b054, dry: 0xe8bc64, height: [0.6, 1.5], cover: 0.5, density: 1.5, reach: 1.45,
             wind: 0.5, sway: 0.6, speed: 1, sheen: 0.4 },
    // the liberation of Lothal: X-wings and TIEs dogfighting over the grass, rebel and Imperial lines trading fire out
    // on both flanks (in the gaps the rolling hills leave east and west), two walkers grinding in behind the outpost,
    // and soft grey smoke the evening light comes through
    warfront: { walkers: 2, walkerAz: -Math.PI/2, walkerSpread: 0.5, walkerRing: [2.4, 1.55], walkerSpeed: 1, walkerStride: 0.7,
      walker: { color: 0x8a909a, color2: 0x6a7078, scale: 1.1 },
      troops: { fronts: [{ x: 96, z: 2, len: 14, ax: 1, gap: 24, n: 9 }, { x: -96, z: -4, len: 14, ax: 1, gap: 24, n: 9 },
                         { x: 128, z: 14, len: 18, ax: 1, gap: 28, n: 8 }, { x: -128, z: 10, len: 18, ax: 1, gap: 28, n: 8 }],
                colors: [0xc8b48a, 0xe8ecf2], fire: [0xff7a3a, 0xff3a2a], rate: 1, drop: 0.08 },
      flyers: [{ kind: 'tie', count: 2, wing: 2, alt: [40, 120], speed: [80, 120], every: [3, 7], fire: 0x5aff6a }, { kind: 'xwing', count: 2, wing: 2, alt: [40, 120], speed: [80, 120], every: [3, 7], fire: 0xff3a2a },
      { kind: 'dropship', count: 1, alt: [50, 80], speed: [22, 32], every: [10, 18] }],
      blasts: 0.7, tracers: { rate: 1.2, colors: [0xff3a2a, 0xff7a3a] }, columns: 4, smoke: { color: 0x8a8678, opacity: 0.4 }, wind: [5, 1.5] },
    beats: { fog: 0xd0b088, fill: 1.06, tint: 0xffd0a0 },
    hazards: { barrel: 0xa33820 },
    sound: 'temple',
  },
  icefront: {   // the Ice Front on Hoth: a blue snowfield at sunup, peach light on the ice, snow on the wind
    sky: { painted: true, top: 0x3468a8, mid: 0x8cc0dc, horizon: 0xffdcc4, below: 0xa8bcd4, bands: 16,
      sun: { el: 0.15, color: 0xfff2dc, halo: 0xffc8a0, size: 24 },
      streaks: { color: 0xf8ecec, count: 22 },
      cumulus: { count: 24, lit: 0xfff0e6, mid: 0xe8ccd4, shade: 0x98a8cc, rim: 0x7488b4, lo: 0.34, hi: 0.95, size: 92, seed: 14 } },
    // the floor stays a middle blue and the sun warm: the white troopers have to read against it
    fog: 0xb4c8e0, fogStart: 0.5, fogEnd: 2.2, haze: { len: 240, max: 0.72 },
    light: { sun: 0xffe6cc, sunI: 2.0, dir: [28, 34, 30], hemiSky: 0xb8d4fc, hemiGround: 0x7080a4, fill: 0.95, rim: 0xffb080, rimI: 0.5 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xdce8ff, high: 0xfff2e4 },
    floor: { kind: 'snow', base: 0x849cc0, seed: 27 },   // a middle blue, never white: the troopers must read against it
    outer: 0x9cb0d0,
    ground: { wear: 0x6c84ac, drift: 0xe0ecf8, foot: 0x34446c, wind: 0.4,
      streets: [[[0, 0.62], [0.02, 0.42], [-0.13, 0.12], [-0.1, -0.2], [0, -0.7], 4], [[-0.9, 0.36], [0, 0.4], [0.9, 0.36], 2.4], [[-0.9, 0.05], [0, 0.05], [0.9, 0.05], 2.4], [[-0.6, -0.84], [0.6, -0.84], 3]] },
    pal: { snow: 0xd4e2f2, snowD: 0xa4b8d6, bag: 0xb49a74, ice: 0x8cc4e0, rock: 0x707c98, plank: 0x9c7450, metal: 0xa8b0bc, metalD: 0x687488, imperial: 0x5c6478,
           stripe: 0xe0a040, lamp: 0xffcc78, shield: 0x7ad8ff, scorch: 0x3a4468, blast: 0xff7a40, beacon: 0xff5040, glacier: 0x9ccce4, glacierD: 0x84b4d8, glacierCap: 0xe4eef8, paint: 0xc4583c },
    surf: { kinds: { rock: ['ice', 'glacier', 'glacierD'], stone: ['rock', 'bag'], metal: ['metal', 'metalD', 'imperial', 'stripe', 'paint', 0x98a4b8, 0x808ca4], wood: ['plank'] },
      stain: { rock: 0xe8f6fc, stone: 0x8c98b0, metal: 0x9c6448, wood: 0x64442c },
      dust: 0xe4eef8, dustAmt: 0.5, shade: 0x94b0f4, hatch: 0.18 },
    backdrop: [
      // the cliffs leave the south open: that's where the walkers come from, and the far ones stand in the gap
      { kind: 'buttes', az: [-0.55, -0.2, 0.2, 0.62, 1.0, 2.1, 2.5, 2.95, 3.35, 3.7], r: [1.7, 2.3], h: [24, 50], w: [16, 28], slim: [0.1, 0.5], colors: [0x9ccce4, 0x84b4d8], seed: 6 },
      { kind: 'dunes', count: 16, r: [1.06, 1.3], h: 4, color: 0xa8bcd8, seed: 0x74e4e1a5, skip: [[-0.3, 0.3], [Math.PI + 0.3, 0.3]] },   // (the flanks' soldier lines stand clear)
      { kind: 'walker', az: -0.95, r: 2.5, scale: 1.6, color: 0x98a4b8, color2: 0x808ca4, glow: 0xff5a3a, stand: true },   // the far layer: more of them coming
      { kind: 'walker', az: -2.3, r: 2.8, scale: 1.4, color: 0x98a4b8, color2: 0x808ca4, glow: 0xff5a3a, stand: true },
      { kind: 'walker', az: -1.75, r: 3.4, scale: 1.3, color: 0x98a4b8, color2: 0x808ca4, glow: 0xff5a3a, stand: true },
    ],
    ambient: { kind: 'snow', color: 0xf4f8ff, count: 420, size: 0.24, opacity: 0.8 },
    // the Battle of Hoth: AT-ATs marching on the shield generator from the south, snowspeeders circling their legs
    // Three walkers stride in from the south and halt just past the edge, close enough to fill the sky: every footfall
    // shakes the ground, and their cannons fire the crater strikes on the field. Rebel and Imperial lines fight it out on
    // both flanks, speeders scream low over the trenches, and the smoke is soft grey that the light comes through.
    warfront: { walkers: 3, walkerAz: -Math.PI/2, walkerSpread: 0.42, walkerRing: [2.6, 1.4], walkerSpeed: 1.3, walkerStride: 0.75,
      stomp: true, walkerStrikes: true, speedersPer: 2, walker: { color: 0x98a4b8, color2: 0x808ca4, scale: 1.2 },
      flyers: [{ kind: 'speeder', count: 2, wing: 2, alt: [14, 26], speed: [48, 64], every: [5, 10], far: 3, spread: 0.9, fire: 0xff5a3a }],
      troops: { fronts: [{ x: 92, z: -26, len: 16, ax: 1, gap: 26, n: 10 }, { x: -92, z: -26, len: 16, ax: 1, gap: 26, n: 10 },
                         { x: 130, z: -44, len: 20, ax: 1, gap: 30, n: 9 }, { x: -130, z: -44, len: 20, ax: 1, gap: 30, n: 9 }],
                colors: [0xa89a7a, 0xe8ecf2], fire: [0xff7a3a, 0xff3a2a], rate: 1, drop: 0.08 },
      blasts: 0.75, tracers: { rate: 1.4, colors: [0xff3a2a, 0xff7a3a] }, columns: 4, smoke: { color: 0x737b88, opacity: 0.42 }, wind: [5, 0] },
    beats: { fog: 0xb8b0c8, fill: 1.04, tint: 0xd8e0ff },
    hazards: { barrel: 0xa33820 },
    sound: 'plains',
  },
  graveyard: {   // the Starship Graveyard on Jakku: gold sand and red buttes under a hard blue sky, a dead Republic cruiser on the horizon
    sky: { painted: true, top: 0x1e5cac, mid: 0x4ca4d4, horizon: 0xfce0c0, below: 0xd0a47c, bands: 16,
      sun: { el: 0.34, color: 0xfff6d8, halo: 0xffe0a0, size: 22 },
      streaks: { color: 0xfff4e0, count: 16 },
      cumulus: { count: 14, lit: 0xfff6e4, mid: 0xf6d8b8, shade: 0xc4a8b0, rim: 0x9c8ca8, lo: 0.42, hi: 0.9, size: 84, seed: 4 } },
    fog: 0xe4c8b0, fogStart: 0.6, fogEnd: 2.8, haze: { len: 330, max: 0.62 },
    light: { sun: 0xffecc4, sunI: 2.15, dir: [22, 38, 24], hemiSky: 0xc4dcfc, hemiGround: 0xa87c54, fill: 0.98, rim: 0xffd8a0, rimI: 0.4 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4e6ff, high: 0xfff4dc },
    floor: { kind: 'sand', base: 0xc49868, seed: 33 },
    outer: 0xc49868,
    ground: { wear: 0xa47a58, drift: 0xe4c496, foot: 0x54384a, wind: 0.7,
      streets: [[[0.05, 0.62], [0, 0.36], [0.02, 0.1], [-0.02, -0.2], [0, -0.56], [0, -0.8], 4], [[-0.8, 0.3], [-0.28, 0.12], [0.02, 0.1], 2.6], [[0.02, 0.1], [0.52, 0.22], [0.9, 0.05], 2.6], [[-0.6, -0.72], [0, -0.72], [0.6, -0.72], 3]] },
    pal: { hull: 0xb4b8b4, hullD: 0x7e8288, rust: 0xa85c38, sand: 0xd4a878, cloth: 0xb8503c, imperial: 0x5c6474, stripe: 0xe0a040,
           dark: 0x3a2c38, lamp: 0xffc870, plasma: 0x6ad8ff, beacon: 0xff5040, paint: 0xa8483c, flag: [0xc4503a, 0xf0d8a4, 0x3c8c94] },
    surf: { kinds: { metal: ['hull', 'hullD', 'rust', 'imperial', 'paint', 0xa0a4a4, 0x84888c], cloth: ['cloth'], rock: [0xc87850, 0xb46444, 0xd89464] },
      stain: { metal: 0xa05c38, cloth: 0xe8c48c, rock: 0xecb080 },
      dust: 0xdcb484, dustAmt: 0.5, shade: 0xa0a4f0, hatch: 0.22 },
    backdrop: [
      { kind: 'hulk', az: -2.2, r: 2.7, len: 230, color: 0xa0a4a4, color2: 0x84888c, dark: 0x4a4450, mark: 0x9c4a40, sand: 0xc49868 },   // a whole Republic cruiser from the Clone Wars, half buried
      { kind: 'hulk', az: 0.6, r: 2.4, len: 130, flip: true, color: 0xa0a4a4, color2: 0x84888c, dark: 0x4a4450, mark: 0x9c4a40, sand: 0xc49868 },
      { kind: 'buttes', az: [-1.3, -0.95, -0.2, 1.05, 1.5, 1.95, 2.6, 3.05], r: [1.6, 2.3], h: [22, 58], w: [12, 24], slim: [0.15, 0.7], spur: 0.5, colors: [0xc87850, 0xb46444, 0xd89464], seed: 8 },
      { kind: 'arch', az: -1.72, r: 1.75, span: 40, h: 36, thick: 8, color: 0xc87850 },
      { kind: 'dunes', count: 18, r: [1.05, 1.35], h: 5, color: 0xc49868, seed: 0xca839227 },
    ],
    ambient: { kind: 'dust', color: 0xffe8c0, count: 180, size: 0.26 },
    // after the war: scavengers picking over the wrecks, a freighter lifting off, the odd salvage fight in the dunes
    warfront: { flyers: [{ kind: 'freighter', count: 1, alt: [40, 110], speed: [30, 55], every: [12, 22] }],
      blasts: 0.12, tracers: { rate: 0.3, colors: [0xff3a2a, 0xff7a3a] }, columns: 2, smoke: 0x5a4a50 },
    beats: { fog: 0xe0a884, fill: 1.05, tint: 0xffc890 },
    hazards: { barrel: 0xa33820, vent: 0x4a4a54, ventIdle: 0x1a3a4a, ventActive: 0x6ad8ff },
    sound: 'temple',
  },
  approach: {   // the road to the Citadel on Exegol: the Grass Sea's battle plan laid on Sith ash, everything a shape in blue storm fog, as in the films
    sky: { painted: true, top: 0x0a0f1a, mid: 0x26344a, horizon: 0x587088, below: 0x3a4a5e, bands: 16,
      streaks: { color: 0x4a5e76, count: 26 },
      cumulus: { count: 34, lit: 0x4a5e76, mid: 0x3c4e66, shade: 0x2c3c52, rim: 0x26344a, lo: 0.24, hi: 0.96, size: 100, seed: 31 } },
    fog: 0x526880, fogStart: 0.05, fogEnd: 0.72, haze: { len: 75, max: 0.9 },
    light: { sun: 0xc8d8f0, sunI: 1.55, dir: [18, 40, 36], hemiSky: 0x8ca4c4, hemiGround: 0x484c5c, fill: 0.92, rim: 0xb4ccf4, rimI: 0.6 },
    grade: { sat: 0.9, contrast: 1.06, shadow: 0xe0e6fc, high: 0xf0f6ff },
    floor: { kind: 'ash', base: 0x5a6472, seed: 29 },
    outer: 0x505c6a,
    ground: { wear: 0x465262, drift: 0x78868e, foot: 0x222c3c, wind: 0.6,
      streets: [[[-0.7, 0.3], [-0.3, 0.2], [0, 0.12], [0.42, 0.05], [0.8, -0.1], 2.8], [[-0.6, -0.68], [0, -0.68], [0.6, -0.68], 3]],
      way: { x: 0, z0: -0.92, z1: 0.62, w: 6, stone: 0x646c7a, stone2: 0x505a68, tile: 0x98342e } },
    pal: { stone: 0x747e8e, stoneD: 0x5a6476, turf: 0x505c6a, bag: 0xa09480, metal: 0x8c98a4, imperial: 0x44485c, plate: 0x646c80, crate: 0x94745c,
           stripe: 0xb4443c, lamp: 0xa8f0f0, scorch: 0x28303c, blast: 0xa8ecf0, beacon: 0xff4a38, ship: 0xc8ccc8, shipMark: 0xb0543c, glass: 0x34607c, tie: 0x707c8c, cloth: 0xac2c30, strip: 0xff5a44, monolith: 0x343850 },
    surf: { kinds: { metal: ['metal', 'imperial', 'plate', 'stripe', 'ship', 'shipMark', 'tie'], rock: ['stone', 'stoneD', 0x4a586c, 0x3c4a5e], stone: ['bag', 'monolith', 0x343c54, 0x404a62], cloth: ['cloth'] },
      stain: { metal: 0x905848, rock: 0xa8b4b8, stone: 0x64707c, cloth: 0xd49880 },
      dust: 0x94a4ac, dustAmt: 0.42, shade: 0x94a4f4, hatch: 0.22 },
    backdrop: [
      { kind: 'pyramid', az: -Math.PI/2, r: 2.2, scale: 1.0, size: 1500, color: 0x343c54, color2: 0x404a62, glow: 0xa8f0f0 },
      { kind: 'buttes', count: 20, r: [1.5, 2.3], h: [24, 70], w: [7, 13], slim: [0.85, 1], spur: 0.5, colors: [0x4a586c, 0x3c4a5e], seed: 9, skip: [[-Math.PI/2, 0.4]] },
      { kind: 'dunes', count: 14, r: [1.08, 1.3], h: 4, color: 0x505c6a, seed: 0x1ab36e01 },
      // TOWERING (world/towering.js): Sith colossi flanking the road
      { kind: 'colossi', az: [-1.15, -2.0], r: 1.3, h: [120, 140], color: 0x343c54, color2: 0x404a62, dark: 0x141828, metal: 0x586478, blade: 0xff4a3a, eyes: 0xff4a3a },
      { kind: 'buttes', count: 9, r: [2.5, 3.3], h: [100, 160], w: [16, 26], slim: [0.85, 1], spur: 0.4, colors: [0x3c4a5e, 0x4a586c], seed: 23, skip: [[-Math.PI/2, 0.6]] },
    ],
    ambient: { kind: 'ash', color: 0xa0aac0, count: 130, size: 0.24, opacity: 0.45 },
    mist: { color: 0x7a90ac, count: 44, size: 16, opacity: 0.3 },
    warfront: { flyers: [{ kind: 'tie', count: 2, wing: 3, alt: [40, 120], speed: [80, 120], every: [3, 7], color2: 0x4a1218, fire: 0x5aff6a },
      { kind: 'xwing', count: 2, wing: 2, alt: [40, 120], speed: [80, 120], every: [3, 7], fire: 0xff3a2a }],
      blasts: 0.7, flash: 0xc8d4ff, tracers: { rate: 1.2, colors: [0xff3a2a, 0x5aff6a] }, columns: 4, smoke: 0x1e1a24 },
    storm: { every: [2.5, 6], fill: 1.9, sky: 1.4, ramp: 2, fogFlash: 0.55, color: 0xdce6ff },
    beats: { fog: 0x232a40, fill: 1.08, tint: 0x8fa0e0 },
    hazards: { barrel: 0x8a2a30 },
    sound: 'plains',
  },
  ironroad: {   // the iron road on Duren (the Mando's story): the Grass Sea's battle plan on a slag plain at sundown, a laid road
                // running under the smoke to the Iron Citadel's keep
    sky: { painted: true, top: 0x2c2448, mid: 0xa04c4c, horizon: 0xffb464, below: 0x6a4040, bands: 16,
      sun: { el: 0.12, color: 0xffe4a8, halo: 0xff9450, size: 32 },
      streaks: { color: 0xe07c60, count: 22 },
      cumulus: { count: 28, lit: 0xf09468, mid: 0xa85460, shade: 0x5c3c64, rim: 0x382850, lo: 0.3, hi: 0.96, size: 100, seed: 27 } },
    fog: 0x8c5460, fogStart: 0.45, fogEnd: 2.0, haze: { len: 230, max: 0.76 },
    light: { sun: 0xffc490, sunI: 2.15, dir: [-24, 34, 34], hemiSky: 0xc0b4dc, hemiGround: 0x84605c, fill: 1.0, rim: 0x9eb0ff, rimI: 0.55 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe2e2ff, high: 0xfff0dc },
    floor: { kind: 'ash', base: 0x86747a, seed: 41 },
    outer: 0x70606a,
    ground: { wear: 0x6c5c66, drift: 0xb09a98, foot: 0x34283e, wind: 0.6,
      streets: [[[-0.7, 0.3], [-0.2, 0.16], [0, 0.1], [0.4, 0.05], [0.8, -0.2], 3.2], [[-0.6, -0.68], [0, -0.68], [0.6, -0.68], 3]],
      way: { x: 0, z0: -0.7, z1: 0.68, w: 6, stone: 0x9a8e92, stone2: 0x80747c, tile: 0xb06038 } },
    pal: { stone: 0x9c7c74, stoneD: 0x7c6468, turf: 0x86747a, bag: 0xb09a7c, metal: 0x8c8c98, imperial: 0x5e5c6c, crate: 0x9c7050,
           stripe: 0xd89a44, lamp: 0xffc880, scorch: 0x3c2c38, blast: 0xffb080, beacon: 0xff7a2a, ship: 0xc4bcb0, glass: 0x34405c, fire: 0xff8a3a, cloth: 0xac3028 },
    surf: { kinds: { metal: ['metal', 'imperial', 'stripe', 'ship', 0x33383e, 0x5c5868, 0x6c6070], rock: ['stone', 'stoneD'], cloth: [], wood: [], stone: ['bag'] },
      stain: { metal: 0x9c4e34, rock: 0xc49478, stone: 0x8c7458 },
      dust: 0xa89090, dustAmt: 0.45, shade: 0xb0a8ec, hatch: 0.22 },
    backdrop: [
      { kind: 'stacks', count: 7, r: [1.8, 2.4], h: [26, 44], color: 0x5c5868, band: 0xa4acba, glow: 0xff7a2a, smoke: 0x7a5460 },
      { kind: 'ramparts', r: 2.4, segments: 26, h: 12, color: 0x6c6070, color2: 0x5c5868, roof: 0x4a4458, gaps: [] },
      { kind: 'dunes', count: 14, r: [1.08, 1.3], h: 4, color: 0x70606a },
      // TOWERING (world/towering.js): the Iron Citadel's keep at the end of the road
      { kind: 'tower', az: -Math.PI/2, r: 1.45, h: 280, w: 54, sides: 4, tiers: 5, color: 0x5c5868, color2: 0x6c6070, glow: 0xff7a2a, windows: 0xff7a3a, beacon: 0xff3a2a },
    ],
    ambient: { kind: 'ash', color: 0xd8c4c0, count: 180, size: 0.22, opacity: 0.55 },
    mist: { color: 0xc09490, count: 40, size: 12, opacity: 0.12 },
    warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [40, 90], speed: [20, 32], every: [5, 9] },
      { kind: 'tie', count: 1, wing: 2, alt: [40, 110], speed: [80, 120], every: [4, 8], fire: 0x5aff6a }],
      blasts: 0.7, flash: 0xffd0a0, tracers: { rate: 1.2, colors: [0xff3a2a, 0x5ab0ff] }, columns: 4, smoke: 0x4a3440 },
    beats: { fog: 0x9c5450, fill: 1.08, tint: 0xffa070 },
    hazards: { barrel: 0x8a2a30 },
    sound: 'plains',
  },
};

/* the theme for a level (by its layout), or null for unthemed/procedural arenas */
/* THE HIDDEN TEMPLE ON TYTHON (the hub: data/hub.js, world/arenas/tython.js) — one look per wing, all of a piece: pale
   limestone and gold under a clear Deep Core morning, Tython's green mountains and waterfalls outside the open arches,
   blue kyber light inside. Every wing is its own build (a wing loads when you walk through its door) */
export let TYTHON_DOJO = null;
const TY_SKY = { painted: true, top: 0x4d78a8, mid: 0x9ebdd7, horizon: 0xc3d2db, below: 0xb0c2c6, bands: 16,
  sun: { el: 0.3, color: 0xfff2db, halo: 0xf0c998, size: 19 },
  streaks: { color: 0xeae4d7, count: 11 },
  cumulus: { count: 20, lit: 0xf2eee9, mid: 0xd2dbe6, shade: 0x9daec3, rim: 0x8e9eb6, lo: 0.06, hi: 0.85, size: 102, seed: 23 } };
const TY_VIEW = [   // a window's nearby trees stand against Tython's same distant ranges
  { kind: 'pines', count: 52, r: [1.2, 1.5], h: [10, 18], bark: 0x6c4c3c, colors: [0x3c7c5c, 0x5c9c5c, 0x2c6858], deep: 0.7 },
  { kind: 'cliffs', count: 7, r: [2.1, 2.7], h: [12, 20], w: 0.3, color: 0x7c9484, color2: 0x64847c },
  { kind: 'tythonVistas', scale: 0.46 },
];
const TY_LIGHT = { sun: 0xffecd0, sunI: 1.9, dir: [-22, 44, 26], hemiSky: 0xbcd4f4, hemiGround: 0x7c7068, fill: 0.88, rim: 0x8ad8ff, rimI: 0.45 };
const TY_GRADE = { sat: 1.02, contrast: 1.06, shadow: 0xe4edfc, high: 0xfffaf5 };
const TY_PAL = { stone: 0xdccfb8, stoneD: 0xa8988c, wall: 0xc4b4a0, rib: 0xece2ce, roof: 0xc8bcac, coffer: 0x3c6c98, tile: 0x2c6490, recess: 0x3c4464, trim: 0xd8a84c, kyber: 0x64d8ff, leaf: 0x5c9c5c, leafD: 0x3c7c5c, leafL: 0xa8c46c, water: 0x5cb8d8,
  wood: 0x8c5c40, woodD: 0x5c3c38, cloth: 0x2c5c94, red: 0x9c3c34, mat: 0xb89c74, bronze: 0xa8783c, lamp: 0xffd48c, hall: 0xb8a080, rock: 0x746c84, rockD: 0x58506c, rockL: 0x908898 };
const TY_SURF = { kinds: { stone: ['stone', 'stoneD', 'rib', 'roof'], plaster: ['tile', 'coffer', 'mat', 'cloth'], metal: ['trim', 'bronze', 0xb4ad9c], wood: ['wood', 'woodD'], cloth: ['red'], leaf: ['leaf', 'leafD', 'leafL', 0x3c7c5c, 0x5c9c5c, 0x2c6858], bark: [0x6c4c3c], rock: ['rock', 'rockD', 'rockL', 0x7c9484, 0x64847c, 0x7088a4, 0x7c94ac] },
  stain: { stone: 0xc8b090, plaster: 0x4c94b4, metal: 0x8c5c2c, wood: 0x4c2c28, cloth: 0xd8b468, leaf: 0xc4cc6c, bark: 0x7c8c5c, rock: 0xa4b4a4 },
  dust: 0xe0d4bc, dustAmt: 0.2, shade: 0xa4b4f0, hatch: 0.16 };
const TY = { outskirts: false, sky: TY_SKY, haze: { len: 200, max: 0.6 }, grade: TY_GRADE, pal: TY_PAL, surf: TY_SURF, backdrop: TY_VIEW };
const TY_GROUND = { wear: 0x8c8480, drift: 0xc4b8a4, foot: 0x4c4c6c, wind: 0.1 };
/* THE CLONE CITADEL ON KAMINO, the ARC trooper's hub (data/hub-kamino.js, world/arenas/clone-citadel.js): white halls on
   stilts over a grey storm ocean. Lightning off the sea lights every window; the pods of the city stand out of the rain */
const KM_SKY = { painted: true, top: 0x101c2c, mid: 0x24405c, horizon: 0x7c9cb4, below: 0x2c465c, bands: 16, streaks: { color: 0x7ca8b4, count: 24 },
  cumulus: { count: 34, lit: 0x587690, mid: 0x385270, shade: 0x243850, rim: 0x162234, lo: 0.1, hi: 0.96, size: 96, seed: 12 } };
const KM_VIEW = [
  { kind: 'pods', count: 7, r: [1.5, 2.2], h: [34, 64], size: [12, 22], color: 0xd4dede, color2: 0x98b0bc, glow: 0xffe4b0 },
];
const KM_LIGHT = { sun: 0xfff0dc, sunI: 1.75, dir: [24, 44, -18], hemiSky: 0xb4ccec, hemiGround: 0x6c7084, fill: 1.0, rim: 0x8ae8ff, rimI: 0.55 };
const KM_STORM = { every: [5, 11], fill: 0.7, sky: 1.1, ramp: 1, fogFlash: 0.3, color: 0xdce8ff };
const KM_PAL = { wall: 0xe4e8ec, wallD: 0x98aec4, panel: 0xccd8e4, trim: 0x7490ac, metal: 0x94a8b8, metalD: 0x3e5068, glass: 0x9ad8f0, dome: 0x7898b8,
  glow: 0xdcf6ff, lamp: 0xffdca0, hall: 0xc4e0ec, holo: 0x6ad8ff, red: 0xd04c3c, blue: 0x2c78b8, gold: 0xe0a848, crate: 0x7088a0, sea: 0x2c6078, pod: 0xf09034, podFluid: 0x5ad0c0, rack: 0x4a5c70, mat: 0x5a6672,
  armour: 0xf0f0ec, under: 0x2c3444, recess: 0x18222e };
const KM_SURF = { kinds: { metal: ['wallD', 'trim', 'metal', 'metalD', 'gold', 'crate', 'blue', 'red', 0xb8bec4] },   // (the shells stay smooth: bare porcelain)
  stain: { metal: 0x7c94a4 }, dust: 0xa8bccc, dustAmt: 0.05, shade: 0xa4bce4, hatch: 0.12 };
const KM = { haze: { len: 260, max: 0.45 }, grade: { sat: 1.08, contrast: 1.06, shadow: 0xecf0fc, high: 0xfff8ee }, pal: KM_PAL, surf: KM_SURF };
const KM_GROUND = { wear: 0x64748a, drift: 0x98acbc, foot: 0x243448, wind: 0.2 };
const KM_BEATS = { fog: 0x4a5a68, fill: 1.0, tint: 0xd8ecff };
/* the White Field on Hoth: the Ice Front's snow, late in the day. A low gold sun over the glaciers and long blue shadows, so an army
   on open ground reads from one end to the other. The fog stands well back: you should see the base you're walking to */
{ const I = BATTLE_WORLDS.icefront;
  BATTLE_WORLDS.whitefield = { ...I,
    sky: { ...I.sky, top: 0x2c5a9c, mid: 0x7cb0d4, horizon: 0xffc89c, sun: { el: 0.2, color: 0xffe8c0, halo: 0xffb070, size: 28 }, cumulus: { ...I.sky.cumulus, count: 18, lo: 0.5, seed: 31 } },
    fog: 0xb8c4dc, fogStart: 0.75, fogEnd: 2.6, haze: { len: 420, max: 0.62 },
    light: { ...I.light, sun: 0xffdcb0, sunI: 2.1, dir: [34, 30, 22] },
    floor: { ...I.floor, seed: 61 },
    ground: { ...I.ground, streets: [[[-0.02, 0.8], [0.02, 0.4], [-0.02, 0], [0, -0.62], 3], [[-0.5, 0.74], [-0.5, 0.2], [-0.42, -0.5], 2.4]] },
    pal: { ...I.pal, lake: 0x86b8d8 },
    warfront: { ...I.warfront, walkers: 2, walkerRing: [2.0, 1.5], walkerStrikes: false,
      troops: { ...I.warfront.troops, fronts: [{ x: 134, z: -10, len: 18, ax: 1, gap: 26, n: 9 }, { x: -134, z: -10, len: 18, ax: 1, gap: 26, n: 9 }] } } };
}
// THE TEMPLE DOJO ON TYTHON (the sandbox's room, off the training wing: data/sandbox.js): the dojo on Jedha's timber and mat, on
// the training wing's morning, with the mountains in its windows (`peaks`: world/arenas/dojo-look.js) instead of the city by night
{ const D = TRAINING_WORLDS.dojo;
  TYTHON_DOJO = { ...D, sky: { top: 0x84c4e0, horizon: 0xfff0cc, below: 0xc4d8c8, bands: 5, stars: 0 }, clear: 0xc8d8dc, fog: 0xc8bca8, fogStart: 1.6, fogEnd: 5.0,
    light: { ...D.light, sun: 0xffeccc, sunI: 1.8, dir: [22, 40, -26], hemiSky: 0xc4d4ec, hemiGround: 0x84685c, fill: 0.95, rim: 0x8ad8ff }, grade: TY_GRADE,
    floor: { ...D.floor, base: 0x8c5a42 },
    pal: { ...D.pal, wood: TY_PAL.wood, woodD: TY_PAL.woodD, panel: 0xdccdb4, blue: TY_PAL.cloth, moon: 0x9ccce4, sunlit: 0xffe4b0, lamp: TY_PAL.lamp, peaks: [0x98b4cc, 0x7090ac, 0x4c8468], snow: 0xf4f4f4 },
    beats: { fog: 0xc8bca8, fill: 1.0, tint: 0xffe8c8 } };
}
export const HUB_WORLDS = {
  tyHall: { ...TY, backdrop: TY_VIEW.map(v => v.kind === 'pines' ? { ...v, skip: [[-Math.PI / 2, 0.17]] } : v),   // (no pines before the great door: the peaks, past the stair)
    fog: 0xc8dce4, fogStart: 1.0, fogEnd: 3.4, light: TY_LIGHT,
    floor: { kind: 'flagstone', base: 0xa49a90, seed: 17 }, outer: 0x8a8476, ground: TY_GROUND,
    ambient: { kind: 'dust', color: 0xfff4dc, count: 120, size: 0.24 },
    warfront: { flyers: [{ kind: 'freighter', count: 1, alt: [140, 200], speed: [20, 30], every: [30, 50] }], epic: false },
    beats: { fog: 0xc8dce4, fill: 1.0, tint: 0xfff0d8 }, sound: 'temple' },
  tyCouncil: { ...TY, fog: 0xc8dce4, fogStart: 1.0, fogEnd: 3.4, light: { ...TY_LIGHT, dir: [10, 40, 30] },
    floor: { kind: 'flagstone', base: 0xa0968c, seed: 23 }, outer: 0x8a8476, ground: TY_GROUND,
    ambient: { kind: 'dust', color: 0xfff4dc, count: 70, size: 0.22 }, beats: { fog: 0xc8dce4, fill: 1.0, tint: 0xfff0d8 }, sound: 'temple' },
  // the landing platform: the terrace behind the council chamber, out under the sky, a shuttle on its pad, ships passing over
  tyLanding: { ...TY, backdrop: TY_VIEW, fog: 0xc8dce4, fogStart: 1.0, fogEnd: 3.4, light: { ...TY_LIGHT, dir: [-34, 40, 8] },
    floor: { kind: 'flagstone', base: 0xa89e90, seed: 29 }, outer: 0x8a8476, ground: TY_GROUND,
    ambient: { kind: 'dust', color: 0xfff4dc, count: 60, size: 0.22 },
    warfront: { flyers: [{ kind: 'freighter', count: 2, alt: [90, 160], speed: [18, 28], every: [18, 34] }], epic: false },
    beats: { fog: 0xc8dce4, fill: 1.0, tint: 0xfff0d8 }, sound: 'temple' },
  tyTraining: { mist: false, ...TY, backdrop: TY_VIEW.map(v => v.kind === 'pines' ? { ...v, skip: [[-Math.PI / 2, 0.6]] } : v),   // (no pines through the dojo's roof, north)
    fog: 0xc8d8dc, fogStart: 1.1, fogEnd: 3.6, light: { ...TY_LIGHT, dir: [30, 42, 14] },
    floor: { kind: 'parquet', base: 0x946044, seed: 31 }, outer: 0x5a3a22, ground: TY_GROUND, glow: 0.7,
    ambient: { kind: 'dust', color: 0xfff0d8, count: 80, size: 0.2 }, beats: { fog: 0xc8d8dc, fill: 1.0, tint: 0xffe8c8 }, sound: 'temple' },
  tyArchive: { mist: false, ...TY, fog: 0x9cb0c8, fogStart: 1.1, fogEnd: 3.6,
    light: { ...TY_LIGHT, sunI: 1.75, fill: 0.86, dir: [-14, 46, 20] },
    floor: { kind: 'flagstone', base: 0x8c8484, seed: 41 }, outer: 0x5a5650, ground: TY_GROUND,
    ambient: { kind: 'dust', color: 0xd8f0ff, count: 90, size: 0.2 }, beats: { fog: 0x9cb0c8, fill: 1.0, tint: 0xd8ecff }, sound: 'temple' },
  // the trophy hall by the archives: warm lamplight on pale stone, a little dust in the air
  tyTrophy: { mist: false, ...TY, fog: 0xc8bcb0, fogStart: 1.1, fogEnd: 3.6,
    light: { ...TY_LIGHT, sunI: 1.75, fill: 0.88, dir: [16, 46, 18] },
    floor: { kind: 'flagstone', base: 0x9c9088, seed: 43 }, outer: 0x5a5650, ground: TY_GROUND,
    ambient: { kind: 'dust', color: 0xfff0d0, count: 70, size: 0.2 }, beats: { fog: 0xc8bcb0, fill: 1.0, tint: 0xfff0d8 }, sound: 'temple' },
  tyForge: { mist: false, sky: { top: 0x24285c, horizon: 0x3c5c94, below: 0x24285c, bands: 5, stars: 0 }, clear: 0x24285c, grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4e4ff, high: 0xf0f8ff }, haze: { len: 130, max: 0.5 },
    fog: 0x44507c, fogStart: 1.2, fogEnd: 3.8,
    light: { sun: 0xd0e8ff, sunI: 1.7, dir: [-10, 44, 18], hemiSky: 0xa4b4e0, hemiGround: 0x745c74, fill: 1.0, rim: 0x5ad2ff, rimI: 0.7 },
    floor: { kind: 'basalt', base: 0x706c84, seed: 47 }, outer: 0x4c485c, ground: { wear: 0x605c74, drift: 0x8c88a0, foot: 0x24244c, wind: 0.1 }, pal: TY_PAL, surf: TY_SURF, backdrop: [],
    ambient: { kind: 'embers', color: 0x8ae0ff, count: 110 }, beats: { fog: 0x1a2a3e, fill: 1.0, tint: 0xb8e8ff }, sound: 'temple' },
  // the clone citadel (KM_*: see above)
  // (art pass: the hangar was all one pale value, white walls on a near-white deck under a strong fill, so nothing had
  // depth. Less fill and a harder sun so the shadows read, a deck a step darker than the walls, a touch more contrast)
  kmDeck: { mist: false, ...KM, sky: KM_SKY, fog: 0x56687a, fogStart: 0.9, fogEnd: 3.0, light: KM_LIGHT, storm: KM_STORM,
    floor: { kind: 'deck', base: 0x7c8ea0, stripe: 0x5a8aa8, seed: 61 }, outer: 0x2a3a46, ground: { ...KM_GROUND, puddles: { n: 22, color: 0x30647c, lit: 0xa8dce4 } }, backdrop: KM_VIEW,
    ambient: { kind: 'dust', color: 0xd8e8f8, count: 90, size: 0.18 },
    warfront: { flyers: [{ kind: 'gunship', count: 2, alt: [60, 120], speed: [26, 40], every: [14, 26] }], epic: false },
    beats: KM_BEATS, sound: 'plains' },
  kmWar: { mist: false, ...KM, sky: KM_SKY, fog: 0x4a5a68, fogStart: 1.0, fogEnd: 3.4, light: { ...KM_LIGHT, dir: [-10, 40, -30] }, storm: KM_STORM,
    floor: { kind: 'deck', base: 0x70829a, stripe: 0x4a7aa0, seed: 67 }, outer: 0x2a3a46, ground: KM_GROUND, backdrop: KM_VIEW,
    ambient: { kind: 'dust', color: 0xb8e0ff, count: 60, size: 0.18 }, beats: KM_BEATS, sound: 'plains' },
  kmRange: { mist: false, ...KM, sky: KM_SKY, fog: 0x4a5a68, fogStart: 1.1, fogEnd: 3.6, light: { ...KM_LIGHT, dir: [30, 42, 14] }, storm: KM_STORM,
    floor: { kind: 'deck', base: 0x8092a2, stripe: 0xc89a3a, seed: 71 }, outer: 0x2a3a46, ground: KM_GROUND, backdrop: KM_VIEW, glow: 0.8,
    ambient: { kind: 'dust', color: 0xd8e8f8, count: 60, size: 0.18 }, beats: KM_BEATS, sound: 'plains' },
  kmHalls: { mist: false, ...KM, sky: KM_SKY, fog: 0x3a4e5a, fogStart: 0.8, fogEnd: 2.8, light: { ...KM_LIGHT, sunI: 1.4, dir: [-14, 46, 20] }, storm: KM_STORM,
    floor: { kind: 'deck', base: 0x6c8090, stripe: 0x5ad0c0, seed: 73 }, outer: 0x22323e, ground: KM_GROUND, backdrop: KM_VIEW,
    ambient: { kind: 'dust', color: 0xffd8a0, count: 110, size: 0.18 }, beats: { ...KM_BEATS, tint: 0xffe8c8 }, sound: 'plains' },
  kmArmory: { mist: false, ...KM, sky: KM_SKY, fog: 0x4a5a68, fogStart: 1.1, fogEnd: 3.6, light: { ...KM_LIGHT, dir: [-12, 44, 18] }, storm: KM_STORM,
    floor: { kind: 'deck', base: 0x788894, stripe: 0xc23a30, seed: 79 }, outer: 0x2a3a46, ground: KM_GROUND, backdrop: KM_VIEW,
    ambient: { kind: 'dust', color: 0xd8e8f8, count: 50, size: 0.16 }, beats: KM_BEATS, sound: 'plains' },
};

// THE HIDDEN COVERT, the Mando's hub (data/hub-covert.js, world/arenas/covert-hub.js): halls hewn in dark rock under a
// ruined city, lit warm by the forge and by braziers, a little daylight falling in through the roofs. Floors stay a value
// above the walls and below white armour, so everyone reads against them.
const MF_SKY = { top: 0x1c1828, horizon: 0x4c3440, below: 0x1c1420, bands: 5, stars: 0 };
const MF_PAL = { rock: 0x64546c, rockD: 0x4c4058, rockL: 0x7c6a80, stone: 0xb08c74, stoneD: 0x7c6464, beskar: 0xb4bcd0,
  metal: 0x6c7488, metalD: 0x444458, trim: 0xe0a040, wood: 0x84503c, molten: 0xff7a1e, hot: 0xffc860, fire: 0xff7c24, lamp: 0xffc070, hall: 0xe89c58,
  cloth: 0xb0342c, clothD: 0x3c2840, recess: 0x20182c, ring: 0xffb35a, sand: 0xc4986c, hull: 0x7c8c88, stripe: 0xe0a040, ruin: 0xb08478, ruinD: 0x8c6474 };
const MF_LIGHT = { sun: 0xffd4a0, sunI: 1.75, dir: [14, 44, 20], hemiSky: 0xa49cd8, hemiGround: 0x744c50, fill: 1.15, rim: 0xff9a50, rimI: 0.6 };
const MF_SURF = { kinds: { rock: ['rock', 'rockD', 'rockL'], stone: ['stone', 'stoneD'], metal: ['metal', 'metalD', 'beskar', 'trim', 'hull'], wood: ['wood'], plaster: ['sand', 'ruin', 'ruinD', 0x6a5a40] },
  stain: { rock: 0x8c6070, stone: 0x8c5c54, metal: 0x6c4c54, wood: 0x4c2c30, plaster: 0x7c4c50 }, dust: 0xc8a080, dustAmt: 0.25, shade: 0x9c98ec, hatch: 0.2 };
const MF = { outskirts: false, haze: { len: 160, max: 0.45 }, grade: { sat: 1.12, contrast: 1.06, shadow: 0xe6e0ff, high: 0xfff4e0 }, pal: MF_PAL, surf: MF_SURF };
const MF_GROUND = { wear: 0x7c6c70, drift: 0xb08c74, foot: 0x342840, wind: 0.1 };
export const COVERT_WORLDS = {
  mfForge: { mist: false, ...MF, sky: MF_SKY, clear: 0x1c1828, fog: 0x5c3c48, fogStart: 1.2, fogEnd: 3.6, light: { ...MF_LIGHT, sunI: 1.6 },
    floor: { kind: 'flagstone', base: 0x8c7874, seed: 53 }, outer: 0x4c4058, ground: MF_GROUND, backdrop: [],
    ambient: { kind: 'embers', color: 0xff9a40, count: 160 }, beats: { fog: 0x5c3c48, fill: 1.0, tint: 0xffc890 }, sound: 'foundry' },
  mfClan: { mist: false, ...MF, sky: MF_SKY, clear: 0x1c1828, fog: 0x543c4c, fogStart: 1.2, fogEnd: 3.6, light: { ...MF_LIGHT, dir: [-10, 44, 24] },
    floor: { kind: 'flagstone', base: 0x947c70, seed: 59 }, outer: 0x4c4058, ground: MF_GROUND, backdrop: [],
    ambient: { kind: 'embers', color: 0xffa050, count: 70 }, beats: { fog: 0x543c4c, fill: 1.0, tint: 0xffc890 }, sound: 'temple' },
  mfPit: { mist: false, ...MF, sky: MF_SKY, clear: 0x1c1828, fog: 0x543c4c, fogStart: 1.2, fogEnd: 3.6, light: { ...MF_LIGHT, dir: [24, 44, 10] },
    floor: { kind: 'flagstone', base: 0x988068, seed: 61 }, outer: 0x4c4058, ground: MF_GROUND, backdrop: [],
    ambient: { kind: 'dust', color: 0xffe0b8, count: 80, size: 0.2 }, beats: { fog: 0x543c4c, fill: 1.0, tint: 0xffd0a0 }, sound: 'temple' },
  mfVault: { mist: false, ...MF, sky: MF_SKY, clear: 0x1c1828, fog: 0x44384c, fogStart: 1.2, fogEnd: 3.6, light: { ...MF_LIGHT, sunI: 1.4, dir: [-16, 46, 14] },
    floor: { kind: 'flagstone', base: 0x807880, seed: 67 }, outer: 0x4c4058, ground: MF_GROUND, backdrop: [],
    ambient: { kind: 'dust', color: 0xffe0b8, count: 60, size: 0.18 }, beats: { fog: 0x44384c, fill: 1.0, tint: 0xffd8b0 }, sound: 'temple' },
  mfHangar: { mist: false, ...MF, haze: { len: 260, max: 0.6 },
    sky: { top: 0x3c3c74, horizon: 0xf49c74, below: 0x5c3c4c, bands: 6, stars: 30, sun: { el: 0.6, color: 0xffd8a8, halo: 0xffb070, size: 18 },
      clouds: { color: 0xf4b49c, under: 0xa4647c, count: 10, lo: 0.4, hi: 0.85 } },
    fog: 0x946070, fogStart: 1.3, fogEnd: 3.8, light: { ...MF_LIGHT, sun: 0xffd8b0, sunI: 2.0, dir: [-18, 46, 22], hemiSky: 0xb8a4dc },
    floor: { kind: 'deck', base: 0x8c8890, stripe: 0xd9a43a, seed: 71 }, outer: 0x4c4058, ground: MF_GROUND, backdrop: [],
    warfront: { flyers: [{ kind: 'freighter', count: 1, alt: [120, 180], speed: [18, 28], every: [30, 50] }], epic: false },
    ambient: { kind: 'dust', color: 0xffe0c0, count: 90, size: 0.22 }, beats: { fog: 0x946070, fill: 1.0, tint: 0xffd0a0 }, sound: 'foundry' },
};

// THE OPEN ZONES (data/zones.js, world/zone-stream.js): the old city of Jedha in the late afternoon, its sandstone streets
// in long warm light, the dust haze closing over the far end of each street (the fog is near enough that the streets
// you can't see aren't built), the skyline's dome and minarets and the colossi past the walls standing out of it
export const ZONE_WORLDS = {
  // the holy city at golden hour, as its story maps have it (temple): rose sandstone, gold domes, blue-violet shade
  zoJedha: {
    sky: { painted: true, top: 0x34509c, mid: 0xd0a4a8, horizon: 0xffd894, below: 0xc89474, bands: 16,
      sun: { el: 0.24, color: 0xfff0c4, halo: 0xffb878, size: 26 },
      streaks: { color: 0xffdcb4, count: 18 },
      cumulus: { count: 20, lit: 0xffe4bc, mid: 0xf4b498, shade: 0xb4849c, rim: 0x866a9c, lo: 0.4, hi: 0.94, size: 84, seed: 29 } },
    fog: 0xe4b898, fogStart: 0.2, fogEnd: 0.52,
    haze: { len: 520, max: 0.72 },
    light: { sun: 0xffdca8, sunI: 2.0, dir: [22, 36, 30], hemiSky: 0xbcccf8, hemiGround: 0xa07c64, fill: 0.96, rim: 0x9ab4e8, rimI: 0.55 },
    grade: { sat: 1.1, contrast: 1.06, shadow: 0xe4e2ff, high: 0xfff2dc },
    floor: { kind: 'flagstone', base: 0xb89c84, seed: 5 },
    outer: 0xb89074, outskirts: false,
    ground: { wear: 0xb08c74, drift: 0xe0bc94, foot: 0x4c3448, wind: 0.8,
      streets: [[[-0.98, 0], [-0.2, 0], 5], [[0.2, 0], [0.46, 0], 5], [[-0.335, -0.98], [-0.335, 0.98], 4], [[0.335, -0.98], [0.335, 0.98], 4], [[-0.98, -0.335], [0.98, -0.335], 4], [[-0.98, 0.335], [0.98, 0.335], 4]],
      plaza: { at: [0, 0], r: 25, stone: 0xd8bc9c, stone2: 0xc09c84, tile: 0xb8685a, tile2: 0xcca470 },
      way: { x: 0, z0: 0.22, z1: 0.72, w: 9, stone: 0xd0b494, stone2: 0xb89880, tile: 0xb8604c } },
    pal: { clay1: 0xe0b088, clay2: 0xe8c8a4, clay3: 0xcc9478, stone: 0xdcb48c, stoneD: 0xb88c74, pale: 0xecd4b0, trim: 0xb47c54, tile: 0x2c7c8c, red: 0xa83c34, gold: 0xe0a848, goldD: 0xa86c38, recess: 0x3c2838,
      wood: 0x7c4c34, woodD: 0x542f28, rock: 0xc07c64, rockD: 0x9c6058, leaf: 0x6c8c4c, bark: 0x8c5c44, statue: 0xc89c84, statueD: 0xa87c70, metal: 0x948ca4, metalD: 0x4c4458, imp: 0xd4d4dc, impM: 0xa8acbc, impD: 0x545468, hull: 0xf0e8d4,
      cloth1: 0xa8342c, cloth2: 0xe0a840, cloth3: 0x2c7c8c, cloth4: 0xf0dcbc, spice: [0xd8642c, 0xe0a840, 0xa8342c, 0x6c8c4c, 0x8c4c74], lamp: 0xffcc78, kyber: 0x8ad8ff, beacon: 0xff5a40, water: 0x3c94a4 },
    surf: { kinds: { plaster: ['clay1', 'clay2', 'clay3', 0xd8a88c, 0xe8c8a6, 0xc88c78], stone: ['stone', 'stoneD', 'pale', 'tile', 'statue', 'statueD'], metal: ['gold', 'imp', 'impM', 'impD', 'metal'], cloth: ['cloth1', 'cloth2', 'cloth4'], leaf: ['leaf'], wood: ['wood', 'woodD', 'bark'], rock: ['rock', 'rockD', 0xc07c66, 0xa86858] },
      stain: { plaster: 0xb0604c, stone: 0x94605c, cloth: 0xe8c088, leaf: 0xa8b060, wood: 0x502c20, rock: 0xe0a880, metal: 0x9c6048 },
      dust: 0xe0b88c, dustAmt: 0.4, shade: 0xa8a4f0, hatch: 0.22 },
    backdrop: [
      // the holy city goes on past the old walls: houses, gold domes and wind towers packed round every side
      { kind: 'souk', h: [17, 27], w: [11, 17], gap: 7, streets: 12, rows: 2, backs: true, domes: 0.4, towers: 0.14, colors: [0xd8a88c, 0xe8c8a6, 0xc88c78], domeColors: [0xe0a848, 0x2c7c8c, 0xe8c8a6], doors: [0xa8342c, 0x2c7c8c], recess: 0x3c2838, beam: 0x7c4c34 },
      { kind: 'buttes', count: 10, r: [2.2, 3.2], h: [50, 95], w: [40, 70], slim: [0, 0.3], spur: 0.4, colors: [0xc07c66, 0xa86858], seed: 12 },
      { kind: 'destroyer', az: -1.2, r: 2.4, y: 26, scale: 1.1, color: 0xa8a4b4, color2: 0x9088a0, glow: 0x9ad8ff },
      // the city's guardians, standing over its rooftops: the one in the square is the one that fell
      { kind: 'colossi', az: [0.9, 2.3, -0.4, -2.6], r: 1.8, h: [84, 98], color: 0xc89c84, color2: 0xb08478, dark: 0x4a3440, metal: 0xe0a848 },
    ],
    ambient: { kind: 'dust', color: 0xffe2b0, count: 140, size: 0.28 },
    warfront: { flyers: [{ kind: 'tie', count: 1, wing: 2, alt: [60, 110], speed: [60, 90], every: [16, 30], fire: 0x5aff6a }], epic: false },
    beats: { fog: 0xd88868, fill: 1.06, tint: 0xff9a68 },
    sound: 'temple',
  },
  // THE RUINS OF THE SITH GATE: the dead city on the gate's far side, under a violet storm-dusk that isn't quite a sky,
  // a pale rift where a sun should be. Black-violet stone lit cool and bright enough to read every street; the haze
  // closes in violet over the far ends, the obelisks, the gate's ring and the Sith colossi past the cliffs standing out
  // under the violet storm of the gate, as its heart has it (world/arenas/sith-gate.js): ash-grey stone, crimson crystal
  zoRuins: {
    sky: { painted: true, top: 0x100c2c, mid: 0x3c2668, horizon: 0xa868c4, below: 0x2c1c48, bands: 18, stars: 200,
      sun: { el: 0.3, az: -2.2, color: 0xe4d4f0, halo: 0x8a54c0, size: 15, kind: 'moon' },
      streaks: { color: 0x7c48b0, count: 26 },
      cumulus: { count: 24, lit: 0xa874c8, mid: 0x704898, shade: 0x40306c, rim: 0x241c48, lo: 0.3, hi: 0.92, size: 90, seed: 44 } },
    fog: 0x6c5088, fogStart: 0.2, fogEnd: 0.52,
    haze: { len: 520, max: 0.72 },
    light: { sun: 0xfcf0f8, sunI: 1.75, dir: [-20, 40, 26], hemiSky: 0xb0a8c8, hemiGround: 0x685c68, fill: 0.98, rim: 0xd48cff, rimI: 0.75 },
    grade: { sat: 0.94, contrast: 1.07, shadow: 0xeee6ff, high: 0xfff4f4 },
    floor: { kind: 'flagstone', base: 0x7c7680, seed: 23 },
    outer: 0x584a60,
    ground: { wear: 0x685f6c, drift: 0x9c92a0, foot: 0x281e38, wind: 0.6,
      way: { x: 0, z0: -0.44, z1: 0.8, w: 9, stone: 0x8c8490, stone2: 0x746c7c, tile: 0x7c3450 },
      plaza: { at: [0, 0], r: 25, stone: 0x948a98, stone2: 0x7c7284, tile: 0x7c3c5c, tile2: 0x5c4880 } },
    pal: { dead: true, clay1: 0x8c8290, clay2: 0x9c929c, clay3: 0x786e80, stone: 0x8c8490, stoneD: 0x645c6c, pale: 0xa89ca8, trim: 0x6c5c74, tile: 0x5c4088, red: 0x8c2c4c, gold: 0x94785c, goldD: 0x6c5848, recess: 0x201630,
      wood: 0x5c4444, woodD: 0x3c2c38, rock: 0x685870, rockD: 0x50445c, leaf: 0x3c2c48, bark: 0x4c3c44, statue: 0x645c70, statueD: 0x4c4458, metal: 0x787088, metalD: 0x3c3448, imp: 0x68607c, impM: 0x544c68, impD: 0x30283c, hull: 0xc4c4cc,
      cloth1: 0x8c2c44, cloth2: 0x5c3c84, cloth3: 0x6c3464, cloth4: 0xb0a0b4, spice: [0x8c5c44, 0x9c8c74, 0x5c3c84], lamp: 0xffd49c, window: 0xc890ff, kyber: 0xc07cff, beacon: 0xff3a5a, crystal: 0xff4058, gate: 0xb468ff, fire: 0xb060ff, hot: 0xf0d0ff, void: 0x7434bc, deep: 0x2c1460, water: 0x2c1c48,
      stone2: 0x7c7482, stone3: 0x948c98, roof: 0x4c4454, dome: 0x5c4088, wall: 0x7c7482, wallD: 0x645c6c },
    surf: { kinds: { stone: ['clay1', 'clay2', 'clay3', 'stone', 'stoneD', 'pale', 'tile', 'statue', 'statueD'], metal: ['gold', 'imp', 'impM', 'impD', 'metal', 'hull'], cloth: ['cloth1', 'cloth2', 'cloth4'], wood: ['wood', 'woodD', 'bark'], rock: ['rock', 'rockD', 0x54486c, 0x605078] },
      stain: { stone: 0x6c5478, cloth: 0x4c3058, wood: 0x382430, rock: 0x84689c, metal: 0x5c4840 },
      dust: 0xa094ac, dustAmt: 0.28, shade: 0xb4acec, hatch: 0.2 },
    backdrop: [
      // the black rock rises on past the cliffs, broken columns of the dead city standing among it
      { kind: 'buttes', count: 13, r: [1.7, 2.6], h: [44, 80], w: [30, 52], slim: [0, 0.4], spur: 0.4, colors: [0x605078, 0x54486c], seed: 31 },
      { kind: 'colonnade', count: 12, r: [1.2, 1.3], h: [40, 56], radius: [2.4, 3], broken: 0.4, lintel: 0.3, glow: 0xb46bff, color: 0x54486c, color2: 0x605078 },
      // TOWERING (world/towering.js): Kharel's colossi, standing over the cliffs, blades point-down and eyes lit
      { kind: 'colossi', az: [-0.7, -2.4, 1.2], r: 1.9, h: [82, 96], color: 0x50446c, color2: 0x605078, dark: 0x241c38, metal: 0x64587c, blade: 0xff4058, eyes: 0xd48cff },
    ],
    ambient: { kind: 'ash', color: 0xc8b0f0, count: 130, size: 0.24, opacity: 0.45 },
    mist: { color: 0x8c6cb0, count: 24, size: 10, opacity: 0.12 },
    beats: { fog: 0x3a3048, fill: 1.04, tint: 0xd0b8f0 },
    sound: 'plains',
  },
  // THE HIDDEN VALLEY OF TYTHON (world/zones/tython-plan.js): the hub's own morning, seen from outside its walls. Green
  // ground, pines and pale rock under the same snow peaks the temple's arches look out on
  zoTython: {
    // One local morning look, not a change to TY_SKY / TY_LIGHT in the temple interiors.
    // Sun at the right of the stair view and in front of the south-facing temple;
    // the painted disc and directional light share azimuth and elevation.
    sky: { ...TY_SKY, top: 0x376ea1, mid: 0x779fbf, horizon: 0xb4c8d3, below: 0x98b4c3,
      sun: { ...TY_SKY.sun, el: Math.atan2(30, Math.hypot(45, 32)), color: 0xfff2d5, halo: 0xeed3a0, size: 7 },
      streaks: { color: 0xd9e1e5, count: 11 },
      cumulus: { ...TY_SKY.cumulus, count: 10, size: 51, lit: 0xd9e2e4, mid: 0xc1d0db, shade: 0xa6bed2, rim: 0xa8c4d5, lo: 0.23, hi: 0.90 } },
    backdrop: [{ kind: 'tythonVistas', aqueduct: true }],
    // Keep traversable middle distance crisp; the high ranges retain separate
    // silhouettes rather than bleaching into one grey wall. No extra render pass.
    fog: 0x9cb8c7, fogStart: 0.42, fogEnd: 2.35,
    haze: { len: 1810, max: 0.54 },
    light: { ...TY_LIGHT, sun: 0xffe2b7, sunI: 1.86, dir: [45, 30, -32], hemiSky: 0xb5cbe0, hemiGround: 0x827666, fill: 0.76, rim: 0xaccae4, rimI: 0.32 },
    grade: { sat: 1.01, contrast: 1.1, shadow: 0xe1eaf7, high: 0xfffaf2 },
    mist: { color: 0xc1cdd0, count: 22, opacity: 0.16, height: 1.45 },
    floor: { kind: 'grass', meadow: true, base: 0x778b55, hi: 0x91a96c, line: 0x567249, seed: 19 },
    outer: 0x557052, outskirts: false,
    ground: { pilgrimage: true, terrain: { rock: 0x859187, bed: 0x516a71, moss: 0x7e8d57 }, macro: 0.29, wear: 0xc3aa82, drift: 0x829364, foot: 0x495a44, wind: 0.2, streets: PATHS.map(([p, w]) => [...smooth(p, 5).map(([x, z]) => [x / HALF, z / HALF]), w]) },
    grass: { root: 0x486746, tip: 0x90a973, dry: 0xb0a171, height: [0.3, 0.75], cover: 0.46, density: 0.8, reach: 1.06, wind: 0.5, sway: 0.4, sheen: 0.19 },
    pal: { clay1: 0xd1c1a8, clay2: 0xe5d7be, clay3: 0xbaa98f, stone: 0xd1c1a8, stoneD: 0xa39584, stone2: 0xc8bcac, stone3: 0xe4d8c4, pale: 0xe5d7be, trim: 0xc2a064, tile: 0x3c6078, red: 0x814941, gold: 0xc2a064, goldD: 0x92724c, recess: 0x3c4464,
      wood: 0x8c5c40, woodD: 0x5c3c38, bark: 0x6c4c3c, rock: 0x86968b, rockD: 0x5b6d68, leaf: 0x5c9c5c, pine: 0x3c7c5c, pineD: 0x2c6858, leafL: 0x88b05c, blossom: 0xe8b8c0, grass: 0x74883f, soil: 0x6c5038, bank: 0xa09470, water: 0x759eae, waterD: 0x4b8195, foam: 0xe0e8e2, fall: 0xacdce0,
      flower1: 0xfff4e4, flower2: 0xf0c04c, flower3: 0x9c7cc8, kyberD: 0x4c94b4, statue: 0xc4b8a4, statueD: 0x8c8078, metal: 0xb4ad9c, metalD: 0x6c6868, imp: 0xd4d4dc, impM: 0xa8acbc, impD: 0x545468, hull: 0xf0e8d4, roof: 0xc8bcac, dome: 0x2c6490, wall: 0xc4b4a0, wallD: 0xa8988c,
      cloth1: 0x2c5c94, cloth2: 0xd8a84c, cloth3: 0x71534a, cloth4: 0xd7c6a8, moss: 0x738454, spice: [0xd8a84c, 0x5c9c5c, 0x9c3c34], lamp: 0xffd48c, kyber: 0x64d8ff, beacon: 0x64d8ff, print: 0x4c3c2c, storm: 0x778492, stormD: 0x454d65, stormL: 0xbfc4cd, burnt: 0x2c2628, amber: 0xe2ac44, towerRock: 0x8498a4, shipStone: 0x98a4bc, shipStoneD: 0x7c8cac, shipLight: 0xffb05c },
    surf: { kinds: { stone: ['stone', 'stoneD', 'pale', 'statue', 'statueD', 'clay3', 'moss'], plaster: ['tile', 'soil', 'bank'], metal: ['gold', 'goldD', 'metal'], wood: ['wood', 'woodD'], bark: ['bark'], leaf: ['leaf', 'pine', 'pineD', 'leafL', 'blossom'], cloth: ['cloth3', 'cloth4'], rock: ['rock', 'rockD', 0x7c9484, 0x64847c, 0x7088a4, 0x7c94ac] },
      stain: { stone: 0xc4b494, cloth: 0x978169, plaster: 0x8c9464, metal: 0x8c5c2c, wood: 0x4c2c28, leaf: 0x7cac5c, bark: 0x7c8c5c, rock: 0x9aa490 },
      tileSize: { leaf: 2.9, bark: 3.3 }, valueScale: { leaf: .52, bark: .63, rock: .76, stone: .64 }, ink: { leaf: .25, bark: .43, rock: .55, stone: .42 },
      dust: 0x9da078, dustAmt: 0.18, shade: 0xc8ceda, hatch: 0.095 },
    ambient: { kind: 'dust', color: 0xfff8d8, count: 90, size: 0.2 },
    beats: { fog: 0x9fbac8, fill: 1.03, tint: 0xf0f3ff },
    sound: 'temple',
  },
};

// THE HERO SHIPS (data/hero-ships.js, world/arenas/hero-ship.js): a cabin in orbit. Deep space past the canopy (the world
// itself is a mesh the cabin builds), the cabin lit cool and even from overhead, its floor a value under the hull
const SH_SKY = { top: 0x02030a, horizon: 0x0c1430, below: 0x02030a, bands: 5, stars: 700,
  sun: { az: 0.9, el: 0.35, color: 0xfff4e0, halo: 0xffe0b0, size: 9 } };
const SH_LIGHT = { sun: 0xfff0dc, sunI: 1.6, dir: [10, 44, 14], hemiSky: 0xd0d8f4, hemiGround: 0x8c8078, fill: 1.15, rim: 0x9ad8ff, rimI: 0.5 };
const SH = { mist: false, sky: SH_SKY, clear: 0x02030a, fogStart: 3, fogEnd: 9, outer: 0x02030a, outskirts: false, backdrop: [], grade: { sat: 1.1, contrast: 1.06, shadow: 0xeae6ff, high: 0xfff6e8 } };
const SH_GROUND = { wear: 0x6c6470, drift: 0xa09890, foot: 0x282438, wind: 0 };
export const SHIP_WORLDS = {
  // the Jedi's: ivory and carved wood under a night-blue vault, gold on every rib
  shJedi: { ...SH, fog: 0x1a2030, light: { ...SH_LIGHT, hemiSky: 0xe0d8e8 },
    floor: { kind: 'deck', base: 0x947658, stripe: 0xd8b860, seed: 83 }, ground: SH_GROUND,
    pal: { wall: 0xe8dcc4, wallD: 0xb49c80, dado: 0x8c5838, rib: 0xf0e8d4, vault: 0x34588c, trim: 0xe0b050, accent: 0x2c6ca4, seat: 0x2c6ca4, metal: 0x94887c, dark: 0x2c2430, deck: 0x9c7854, walk: 0x2c5c90, lamp: 0xffe0a0, holo: 0x6fc8ff, day: 0xfff0d0, crate: 0x8c5838 },
    surf: { kinds: { wood: ['dado', 'deck'], metal: ['trim', 'metal'], cloth: ['walk', 'seat'] }, stain: { wood: 0x5c3428, metal: 0xa07c4c, cloth: 0x244c7c }, dust: 0xd8c4a0, dustAmt: 0.04, shade: 0xa8a4e8, hatch: 0.14 },
    ambient: { kind: 'dust', color: 0xfff4dc, count: 40, size: 0.16 }, beats: { fog: 0x1a2030, fill: 1.0, tint: 0xfff0d8 }, sound: 'temple' },
  // the trooper's: the citadel's white shells, with the unit's red
  shTrooper: { ...SH, fog: 0x1a2030, light: SH_LIGHT,
    floor: { kind: 'deck', base: 0x7c8ca0, stripe: 0xd04c3c, seed: 89 }, ground: SH_GROUND,
    pal: { wall: 0xe4e8ec, wallD: 0x98aec4, dado: 0x7c92aa, rib: 0xeef0f0, vault: 0x7c9cbc, trim: 0x98aec4, accent: 0xd04c3c, seat: 0x44566e, metal: 0x94a8b8, dark: 0x2c3a4e, deck: 0x7c8ea2, walk: 0x54687e, lamp: 0xe4f6ff, holo: 0x6ad8ff, day: 0xd8f0fc, crate: 0x7088a0 },
    surf: { kinds: { metal: ['wallD', 'dado', 'accent', 'metal', 'deck', 'walk', 'crate'], cloth: ['seat'] }, stain: { metal: 0x7c94a4, cloth: 0x34445c }, dust: 0xa8bccc, dustAmt: 0.03, shade: 0xa4bce4, hatch: 0.12 },
    ambient: { kind: 'dust', color: 0xd8e8f8, count: 30, size: 0.14 }, beats: { fog: 0x1a2030, fill: 1.0, tint: 0xd8ecff }, sound: 'plains' },
  // the Mando's: patched plate and rust, warm caged lamps, the clan's gold
  shMando: { ...SH, fog: 0x2c2028, light: { ...SH_LIGHT, sun: 0xffd8a8, hemiSky: 0xc8a8c0, hemiGround: 0x90604c },
    floor: { kind: 'deck', base: 0x74686c, stripe: 0xe0a040, seed: 97 }, ground: SH_GROUND,
    pal: { wall: 0x8c8c88, wallD: 0x64606c, dado: 0x7c4438, rib: 0x5c5868, vault: 0x54485c, trim: 0xe0a040, accent: 0xb0402c, seat: 0x8c5838, metal: 0x7c8090, dark: 0x342c3c, deck: 0x74686c, walk: 0x4c4450, lamp: 0xffc878, holo: 0xffb35a, day: 0xffc48c, crate: 0x9c6c48 },
    surf: { kinds: { metal: ['wall', 'wallD', 'dado', 'trim', 'accent', 'metal', 'deck', 'walk'], wood: ['crate'], cloth: ['seat'] }, stain: { metal: 0x84584c, wood: 0x5c3428, cloth: 0x5c3428 }, dust: 0xc8a080, dustAmt: 0.12, shade: 0xa49cf0, hatch: 0.2 },
    ambient: { kind: 'embers', color: 0xffb060, count: 30 }, beats: { fog: 0x2c2028, fill: 1.0, tint: 0xffd0a0 }, sound: 'foundry' },
};

const cutThemes = new Map();
export function themeFor(L){
  const T = placeTheme(L);
  if (!T || !L.cut) return T;
  // a call for aid's own plan of the place (data/recuts.js): the same world, its paths laid where this plan has them
  const key = L.cut + ' ' + L.layout;
  if (!cutThemes.has(key)){
    const C = recutOf(L), W = T.warfront, t = { ...T, ...C.look, pal: { ...T.pal, ...(C.look || {}).pal }, ground: { ...T.ground, streets: [], plaza: undefined, way: undefined, ...C.ground } };
    if (W && W.troops && !C.troops) t.warfront = { ...W, troops: undefined };   // (the soldier lines past the edge stand where the big map's edge is)
    cutThemes.set(key, t);
  }
  return cutThemes.get(key);
}
function placeTheme(L){
  if (L.theme) return L.theme;   // (a place the story comes back to, on another day: data/dawn.js)
  if (ZONE_WORLDS[L.layout]) return ZONE_WORLDS[L.layout];
  if (SHIP_WORLDS[L.layout]) return SHIP_WORLDS[L.layout];
  if (HUB_WORLDS[L.layout]) return HUB_WORLDS[L.layout];
  if (COVERT_WORLDS[L.layout]) return COVERT_WORLDS[L.layout];
  if (ACADEMY_WORLDS[L.layout]) return ACADEMY_WORLDS[L.layout];
  if (TRAINING_WORLDS[L.layout]) return TRAINING_WORLDS[L.layout];
  if (MISSION_WORLDS[L.layout]) return MISSION_WORLDS[L.layout];
  if (BATTLE_WORLDS[L.layout]) return BATTLE_WORLDS[L.layout];
  const d = WORLD_DIRECTIONS[WORLD];
  return (d && L.layout && d[L.layout]) || null;
}
// UNDER THE ICE ON HOTH (data/missions-hoth.js): the enclave's old cellars. The hangar's light with the sun taken out of it
{ const H = MISSION_WORLDS.hangar, I = BATTLE_WORLDS.icefront;
  MISSION_WORLDS.underice = { ...H, warfront: undefined, outskirts: false,
    sky: { painted: true, top: 0x101c34, mid: 0x1c3050, horizon: 0x2c4468, below: 0x182840, bands: 12 },
    fog: 0x24385c, fogStart: 0.5, fogEnd: 2.4, haze: { len: 90, max: 0.6 },
    light: { ...H.light, sun: 0xa8c8f4, sunI: 1.15, dir: [-10, 44, 12], hemiSky: 0x7c9cd0, hemiGround: 0x3c4c70, fill: 0.85, rim: 0xffb070, rimI: 0.7 },
    floor: { ...H.floor, base: 0x7c8ca8, seed: 73 }, outer: 0x2c4470,
    ground: { ...H.ground, streets: [[[0, 0.95], [0, 0.4], [0, 0], [0, -0.4], [0, -0.8], 4]] },
    pal: { ...I.pal, ...H.pal }, surf: H.surf, backdrop: [], ambient: { kind: 'snow', color: 0xd4e4ff, count: 60, size: 0.14, opacity: 0.5 } };
}
// THE ACADEMY ON MUSTAFAR, the Sith's home, and the Wick on its pad (data/worlds-academy.js)
const ACADEMY_WORLDS = academyWorlds(WORLD_DIRECTIONS.worlds.foundry, recutOf({ cut: 'seven' }).look, recutOf({ cut: 'ash-road' }).look);
SHIP_WORLDS.shSith = wickWorld(SH, SH_LIGHT, SH_GROUND);
ZONE_WORLDS.zoOrvane = orvaneFlats(MISSION_WORLDS.outpost, MISSION_WORLDS.saltflats);   // (the open flats: the town's own afternoon, over all of it)
ZONE_WORLDS.zoKesh = keshCanyons(MISSION_WORLDS.canyon, MISSION_WORLDS.outpost);   // (the trooper's canyon at dusk, all of it)
ZONE_WORLDS.zoKheldar = kheldarNight(MISSION_WORLDS.pursuit, MISSION_WORLDS.outpost);   // (the port at two in the morning, all of it)
ZONE_WORLDS.zoThane = thaneForest(MISSION_WORLDS.holdfast, MISSION_WORLDS.outpost);   // (the holdfast's cedars, all the way up)
ZONE_WORLDS.zoTessaril = tessarilWell(MISSION_WORLDS.pens, MISSION_WORLDS.outpost);   // (the prison moon, all of it)
ZONE_WORLDS.zoRemainder = remainderHall(MISSION_WORLDS.destroyer);   // (Auditor Marrow's own ship: green enamel, brass, and a glass roof)
ZONE_WORLDS.zoVorran = vorranYard(MISSION_WORLDS.shipyard, MISSION_WORLDS.outpost);   // (the yard of the ARC trooper's story, at the end of the day)
ZONE_WORLDS.zoJakku = jakkuGraves(BATTLE_WORLDS.graveyard, MISSION_WORLDS.outpost);   // (the starship graveyard of the stories, all of it)
ZONE_WORLDS.zoVell = vellSea(MISSION_WORLDS.barge, MISSION_WORLDS.outpost);   // (the storm sea round the prison barge, by day)
// how big each world is: the land past its edge, in metres (data/scale.js)
for (const W of [WORLD_DIRECTIONS.worlds, TRAINING_WORLDS, MISSION_WORLDS, BATTLE_WORLDS, HUB_WORLDS, COVERT_WORLDS, ACADEMY_WORLDS, ZONE_WORLDS]) grow(W);
