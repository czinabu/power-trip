// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE REMAINDER, Auditor Marrow's own ship (data/zones.js ZONES.remainder; data/remainder.js has where everything stands). Every other ship of theirs is
// grey and lit from everywhere. Hers is a reading room: green enamel and brass, lamps with shades on them, cream paper up every wall, and a roof made of
// glass, because somebody told her once that starlight does not fade the ink. Built on the warship of Act IV (data/worlds.js MISSION_WORLDS.destroyer).

export const remainderHall = (ship) => ({
  ...ship,
  sky: { painted: true, seed: 19, top: 0x03050c, mid: 0x070d1c, horizon: 0x122238, below: 0x04060e, bands: 18, stars: 2200,
    sun: { el: 0.16, az: Math.PI, color: 0xd8c8a0, halo: 0x48405c, size: 150, kind: 'moon' }, streaks: { color: 0x2a4468, count: 30 } },
  fog: 0x1c2c30, fogStart: 0.35, fogEnd: 2.6, haze: { len: 420, max: 0.5 },
  light: { sun: 0xffe8c0, sunI: 1.5, dir: [-16, 40, 13], hemiSky: 0xc8d4d0, hemiGround: 0x7a6a48, fill: 0.95, rim: 0x9cd8c8, rimI: 0.55 },
  grade: { sat: 1.1, contrast: 1.08, shadow: 0xd8f0e8, high: 0xfff4dc },
  floor: { kind: 'deck', base: 0x2c3a38, stripe: 0xb08c48, seed: 19 }, outer: 0x05080c,
  ground: { wear: 0x2c3a38, drift: 0x3a4844, foot: 0x141c1c, wind: 0 },
  backdrop: [], horizon: 1500, warfront: undefined, beats: undefined, hazards: undefined, outskirts: undefined, shafts: undefined, mist: false, storm: undefined,
  pal: { ...ship.pal,
    enamel: 0x4c7466, enamelD: 0x2f4c46, enamelL: 0x7ca08c, rib: 0x24383a, brass: 0xc49a4a, brassD: 0x8a6830, floor: 0x40504c, floorD: 0x35433f, runner: 0x8c3a34, runnerD: 0x6a2a2a, paper: 0xe8dcbc, paperD: 0xc8b890, board: 0x6c4a30, boardD: 0x4a3222,
    lamp: 0xffe0a0, shade: 0x3c8468, shield: 0x7ab8e8, warn: 0xff5a44, glass: 0x8cc8d8, chalk: 0xf4ead8, crate: 0x8a7450, stripe: 0xc49a4a, wall: 0x4c7466, wallD: 0x2f4c46, metal: 0x8a9490, metalD: 0x48545a, hull: 0xb8beb8, dark: 0x1c2624, red: 0x8c3a34, stone: 0x5a6a64, stoneD: 0x3c4a46, roof: 0x2f4c46, trim: 0xc49a4a, gold: 0xc49a4a, water: 0x284048, rock: 0x3c4a46, impD: 0x48545a, gate: 0xffd088, crystal: 0x7ce8d0, beacon: 0xff4a34, wood: 0x6c4a30, woodD: 0x4a3222, canvas: 0xc8b890, cloth: 0x8c3a34, cloth1: 0x8c3a34, cloth2: 0x3c8468, cloth3: 0xc49a4a, cloth4: 0xc8b890, fire: 0xff9a44, spice: [0x9a8a70, 0x7c705c, 0x686050] },
  surf: { kinds: { metal: ['enamel', 'enamelD', 'enamelL', 'rib', 'brass', 'brassD', 'metal', 'metalD', 'floor', 'floorD', 'wall', 'wallD', 'hull', 'stripe', 'gold', 'trim'], wood: ['board', 'boardD', 'crate', 'wood', 'woodD'], cloth: ['runner', 'runnerD', 'cloth', 'canvas', 'red'], stone: ['stone', 'stoneD', 'paper', 'paperD'] },
    stain: { metal: 0x3c4c44, wood: 0x3c2a1c, cloth: 0x4a2422, stone: 0xa08c60 }, dust: 0xb0a888, dustAmt: 0.05, shade: 0x9cc4c0, hatch: 0.14 },
  ambient: { kind: 'dust', color: 0xffe8b8, count: 200, size: 0.1, opacity: 0.5 },
});
