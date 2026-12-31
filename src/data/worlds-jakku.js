// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JAKKU as open country (data/zones.js ZONES.jakku): the Starship Graveyard of the stories (data/worlds.js MISSION_WORLDS.graveyard, handed in here,
// so the sand, the sky and the red rock are the ones you know) an hour after noon. The sun is where the graveyard has it, high in the south-east:
// the cruiser's shadow and every bar of light inside her go by it (world/zones/jakku-sets.js SUN). data/worlds.js has what each key means.

import { ROADS, SIZE } from './zone-jakku.js';

export const jakkuGraves = (graves, town) => ({
  ...graves,
  fog: 0xe8ccae, fogStart: 0.34, fogEnd: 2.4, haze: { len: 900, max: 0.5 },
  light: { sun: 0xffeac0, sunI: 2.2, dir: [22, 38, 24], hemiSky: 0xc4dcfc, hemiGround: 0xb08a62, fill: 1.02, rim: 0xffd8a0, rimI: 0.4 },
  floor: { kind: 'sand', base: 0xcaa070, seed: 33 }, outer: 0xc49868,
  ground: { wear: 0xac8460, drift: 0xe6c89a, foot: 0x6c4c44, wind: 0.9, streets: ROADS.map(([l, w]) => [...l.map(([x, z]) => [x * 2 / SIZE, z * 2 / SIZE]), w * 1.3]) },
  backdrop: [
    { kind: 'hulk', az: -2.2, r: 1.62, len: 230, color: 0xa0a4a4, color2: 0x84888c, dark: 0x4a4450, mark: 0x9c4a40, sand: 0xc49868 }, { kind: 'hulk', az: 0.6, r: 1.7, len: 170, flip: true, color: 0xa0a4a4, color2: 0x84888c, dark: 0x4a4450, mark: 0x9c4a40, sand: 0xc49868 }, { kind: 'hulk', az: 1.9, r: 1.9, len: 200, color: 0x8c949c, color2: 0x74808c, dark: 0x4a4450, mark: 0x5c7894, sand: 0xc49868 },
    { kind: 'buttes', az: [-1.3, -0.95, -0.2, 1.05, 1.5, 2.6, 3.05], r: [1.3, 1.9], h: [40, 110], w: [24, 50], slim: [0.15, 0.7], spur: 0.5, colors: [0xc87850, 0xb46444, 0xd89464], seed: 8 },
    { kind: 'dunes', count: 30, r: [1.42, 1.9], h: 8, color: 0xc49868, seed: 0xca839227 },
  ],
  horizon: 1900, warfront: { flyers: [{ kind: 'freighter', count: 1, alt: [120, 190], speed: [30, 55], every: [14, 26] }], epic: false },
  beats: undefined, hazards: undefined, outskirts: undefined, shafts: undefined, mist: false, storm: undefined,
  pal: { ...town.pal, ...graves.pal,
    skin: 0xc2beb2, skinD: 0xaaa69c, mark: 0x9a4638, scorch: 0x7a6e68, inner: 0xa09a90, innerD: 0x74706c, deckA: 0x9c9488, deckB: 0x887f76, dead: 0xd8dcd0, blanket: 0x5c6c80, shade: 0x4c4478, glow: 0x7ce8f0, chart: 0x8adcff, glass: 0xbcd8dc,
    skin2: 0xa8a498, skin3: 0x7c7e80, innerC: 0x8a8078, innerE: 0x5c5654, droid: 0x8a7c62, courier: 0xa8362c, innerR: 0xb0a08c, stormL: 0xd09858, stormD: 0x7a4c30, rope: 0xd8c49c,
    newplate: 0xb8b6ac, old1: 0x9a4638, old2: 0xa8a498, old3: 0x84786c, clay1: 0xe0c49a, clay2: 0xd0ac80, clay3: 0xb8906a, wall: 0xe0c49a, wallD: 0xb8906a, stone: 0xc4a07c, stoneD: 0x94765e, pale: 0xeadcc0, statue: 0xc4a07c, statueD: 0x94765e, trim: 0x6a4c3a, tile: 0x3c8c94, teal: 0x3c8c94, roof: 0x9c6444,
    rock: 0xc07450, rockD: 0x9c5c44, metal: 0x9c9890, metalD: 0x5a5654, hull: 0xb8b6ac, hullD: 0x80807e, imp: 0xa4a49c, impM: 0x8a8a86, impD: 0x5c5c5e, stripe: 0xe0a040, red: 0xb0442f, gold: 0xc88c3c, goldD: 0x8c6230, recess: 0x241e24, rust: 0xa65c38, crate: 0x9c7850,
    wood: 0x9a7850, woodD: 0x6a5038, bark: 0x6a5038, leaf: 0x7c8850, cloth: 0xb8503c, cloth1: 0xb8503c, cloth2: 0x3c8c94, cloth3: 0xe0a848, cloth4: 0xf0e0bc, canvas: 0xd8c49c, canvasD: 0xb8a07c, spice: [0xd8642c, 0xdf9a2e, 0x8a5a3c],
    lamp: 0xffca78, window: 0xffca78, fire: 0xff9a44, hot: 0xff6a30, gate: 0xffd088, crystal: 0x7ce8f0, kyber: 0x7ce8f0, beacon: 0xff5040 },
  surf: { ...graves.surf, kinds: {
    metal: ['skin', 'skinD', 'skin2', 'skin3', 'mark', 'scorch', 'inner', 'innerD', 'innerC', 'innerE', 'innerR', 'deckA', 'deckB', 'courier', 'metal', 'metalD', 'hull', 'hullD', 'imp', 'impM', 'impD', 'stripe', 'red', 'gold', 'goldD', 'trim', 'rust', 'recess', 'newplate', 'old1', 'old2', 'old3'],
    stone: ['stone', 'stoneD', 'pale', 'statue', 'statueD', 'tile', 'roof'], plaster: ['clay1', 'clay2', 'clay3', 'wall', 'wallD'], rock: ['rock', 'rockD'], wood: ['crate', 'wood', 'woodD', 'bark'], cloth: ['cloth', 'cloth1', 'cloth2', 'cloth3', 'cloth4', 'canvas', 'canvasD', 'blanket', 'rope'], leaf: ['leaf'] },
    stain: { metal: 0x84644c, stone: 0x9c6c4c, plaster: 0x9c6c4c, rock: 0xecb080, wood: 0x54402c, cloth: 0xe8c48c }, dust: 0xdcb484, dustAmt: 0.42, shade: 0xa0a0e8, hatch: 0.18 },
  ambient: { kind: 'dust', color: 0xffe8c0, count: 180, size: 0.16, opacity: 0.5 },
  sound: 'plains',
});
