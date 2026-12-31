// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VORRAN as an open yard (data/zones.js ZONES.vorran): the shipyard of the ARC trooper's story (data/worlds.js MISSION_WORLDS.shipyard, handed in
// here, so the deck plate, the lamps and the five colours of freight box are the ones you know) at the end of a long working day. A low copper sun
// comes in off the sea from the west and goes straight through her ribs; everything it does not reach is blue. data/worlds.js has what each key means.

import { ROADS, SIZE } from './zone-vorran.js';

export const vorranYard = (yard, town) => ({
  ...yard,
  sky: { painted: true, seed: 57, top: 0x2c5c90, mid: 0x88a4c0, horizon: 0xf6c090, below: 0x8c8078, bands: 18,
    sun: { el: 0.2, color: 0xfff0c8, halo: 0xffa858, size: 26 }, streaks: { color: 0xffd8a8, count: 34 },
    cumulus: { count: 26, lit: 0xffdcb4, mid: 0xc89c94, shade: 0x6c7898, rim: 0x4c6088, lo: 0.1, hi: 0.8, size: 118, seed: 57 } },
  fog: 0xc0a8a0, fogStart: 0.35, fogEnd: 3.4, haze: { len: 1100, max: 0.66 },
  light: { sun: 0xffd4a0, sunI: 2.1, dir: [-36, 22, 15], hemiSky: 0x9cb8e4, hemiGround: 0x7c8088, fill: 1.4, rim: 0xffbc78, rimI: 0.8 },
  grade: { sat: 1.1, contrast: 1.06, shadow: 0xd8e4fc, high: 0xfff6e8 },
  floor: { kind: 'deck', base: 0x767c80, stripe: 0xe0a640, seed: 57 }, outer: 0x5c6870,
  ground: { wear: 0x5c6064, drift: 0x80807c, foot: 0x2c3038, wind: 0.4, streets: ROADS.map(([l, w]) => [...l.map(([x, z]) => [x * 2 / SIZE, z * 2 / SIZE]), w * 1.5]), puddles: { n: 70, color: 0x54708c, lit: 0xffc890 } },
  backdrop: [], horizon: 1900, warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [70, 120], speed: [16, 26], every: [9, 18], color: 0x9ca4ac, color2: 0xb8643c }], epic: false }, beats: undefined, hazards: undefined, outskirts: undefined, shafts: undefined,
  mist: { color: 0xe0c8b8, count: 30, size: 15, opacity: 0.09 }, storm: undefined,
  pal: { ...town.pal, ...yard.pal,
    skin: 0xa8b0b4, skinD: 0x8c969c, rib: 0x8a5a44, ribD: 0x6c4438, inner: 0x9a9ea0, innerD: 0x6a7278, deckA: 0x7c8488, deckB: 0x888e90, glow: 0x7ce8f0, blanket: 0x5c6c80, wrap: 0xd8dcd8, scorch: 0x7a6c68, brick: 0x8c5a48,
    old1: 0x9c4434, old2: 0xb8b0a0, old3: 0x8a7a6c, newplate: 0x9ca8b0, gantry: 0x5a6a76, gantryD: 0x4a5862, crane: 0xd89a34, far: 0x6c7488, sea: 0x4c7484, seaD: 0x24404e,
    tin1: 0xb8643c, tin2: 0x3c7898, tin3: 0x98904c, tin4: 0xa84440, tin5: 0x4c8c68,
    clay1: 0xb0aca0, clay2: 0x9c988c, clay3: 0x88867c, wall: 0x9a9890, wallD: 0x74746e, stone: 0x94948c, stoneD: 0x6c6e6c, pale: 0xd8d4c4, statue: 0x94948c, statueD: 0x6c6e6c, trim: 0x5c6468, tile: 0x3c7898, teal: 0x3c7898, roof: 0x5c6468,
    metal: 0x8c949a, metalD: 0x505a62, hull: 0xb4b8b4, hullD: 0x647480, imp: 0xa4aaac, impM: 0x848c92, impD: 0x545c66, stripe: 0xe0a030, red: 0xb04834, gold: 0xc08a3c, goldD: 0x8c6230, recess: 0x20262e, crate: 0x9c7850, rust: 0x9a5a3c,
    wood: 0x9a7850, woodD: 0x6a5038, bark: 0x6a5038, leaf: 0x6c7c50, rock: 0x74746e, rockD: 0x5c5e5c, cloth: 0xb0502c, cloth1: 0xb8562c, cloth2: 0x3c7c84, cloth3: 0xd8a040, cloth4: 0xd0c8b4, canvas: 0xc0b498, spice: [0x9a8a70, 0x7c705c, 0x686050],
    lamp: 0xffd890, window: 0xffd890, fire: 0xff9a44, hot: 0xff6a30, gate: 0xffd088, crystal: 0x7ce8f0, kyber: 0x7ce8f0, beacon: 0xff4a34 },
  surf: { ...yard.surf, kinds: {
    metal: ['skin', 'skinD', 'rib', 'ribD', 'inner', 'innerD', 'deckA', 'deckB', 'scorch', 'old1', 'old2', 'old3', 'newplate', 'gantry', 'gantryD', 'crane', 'tin1', 'tin2', 'tin3', 'tin4', 'tin5', 'metal', 'metalD', 'hull', 'hullD', 'imp', 'impM', 'impD', 'stripe', 'red', 'gold', 'goldD', 'trim', 'rust', 'recess'],
    stone: ['stone', 'stoneD', 'pale', 'statue', 'statueD', 'clay1', 'clay2', 'clay3', 'wall', 'wallD', 'tile', 'teal', 'roof', 'brick'], rock: ['rock', 'rockD'], wood: ['crate', 'wood', 'woodD', 'bark'], cloth: ['cloth', 'cloth1', 'cloth2', 'cloth3', 'cloth4', 'canvas', 'blanket', 'wrap'], leaf: ['leaf'] },
    stain: { metal: 0x945840, stone: 0x6c5c4c, rock: 0x5c4c40, wood: 0x54402c, cloth: 0x5c4838 }, dust: 0x8c8884, dustAmt: 0.14, shade: 0x94a8d0, hatch: 0.16 },
  ambient: { kind: 'dust', color: 0xffd8a0, count: 220, size: 0.14, opacity: 0.55 },
  sound: 'plains',
});
