// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TESSARIL as open country (data/zones.js ZONES.tessaril): the prison moon of the Jedi's rescue (data/worlds.js MISSION_WORLDS.pens, handed in here,
// so the wet blue rock and the violet giant over it are the ones you know), all of it, in the rain. No sun has ever come up here: what light there is
// is the giant's, and the prison's own, and the prison's is white. data/worlds.js has what each key means.

export const tessarilWell = (pens, town) => ({
  ...pens,
  sky: { ...pens.sky, top: 0x0c101e, mid: 0x262e4a, horizon: 0x6a688c, below: 0x1a2032, stars: 60,
    sun: undefined, worlds: [{ az: 2.5, el: 0.34, r: 118, color: 0x7c6c98, color2: 0x5a4c7c, tilt: 0.42, ring: 0x9088a8, a: 0.92, seed: 6 }, { az: 1.15, el: 0.62, r: 17, color: 0xb0b0c4, color2: 0x8a8aa4, tilt: 0, a: 0.9, seed: 11 }],
    cumulus: { count: 30, lit: 0x6c7090, mid: 0x404862, shade: 0x282e44, rim: 0x1a2034, lo: 0.2, hi: 0.95, size: 104, seed: 29 } },
  fog: 0x343c54, fogStart: 0.2, fogEnd: 2.2, haze: { len: 520, max: 0.74 },
  light: { sun: 0xc8d2ea, sunI: 1.1, dir: [26, 40, 30], hemiSky: 0x98a4c0, hemiGround: 0x66626c, fill: 1.3, rim: 0xc8c4ec, rimI: 0.7 },
  grade: { sat: 0.88, contrast: 1.08, shadow: 0xe6e8f4, high: 0xf8f8fc },
  floor: { kind: 'basalt', base: 0x565c6c, seed: 53 }, outer: 0x3e4456,
  ground: { wear: 0x464c5c, drift: 0x6a7286, foot: 0x20242f, wind: 0.3 },
  backdrop: [], warfront: undefined, beats: undefined, mist: undefined, hazards: undefined, outskirts: undefined,   // (nothing past the edge but the sea: world/zones/tessaril-sets.js)
  pal: { ...town.pal, ...pens.pal,
    rock: 0x6a7084, rockD: 0x505668, wall: 0x7c8394, wallD: 0x525869, spire: 0x2a2b38, stripe: 0xa84434, cell: 0xeef4ff, sea: 0x26324a, seaD: 0x101728, water: 0x1a2134, waterD: 0x080a11,
    clay1: 0x7c8394, clay2: 0x6a7084, clay3: 0x5c6274, stone: 0x868c9c, stoneD: 0x585e70, pale: 0xb0b4c0, trim: 0x484e60, tile: 0x566c80, teal: 0x566c80, gold: 0x9c9cac, goldD: 0x66687a, recess: 0x14171f,
    statue: 0x868c9c, statueD: 0x585e70, wood: 0x74645a, woodD: 0x4a4242, bark: 0x504a48, leaf: 0x546860, metal: 0x767e8e, metalD: 0x424856, hull: 0xa8adb8, imp: 0x969ca8, impM: 0x767e8e, impD: 0x4a5060, crate: 0x74645a, parcel: 0xa08464, parcelD: 0x80684e,
    cloth: 0x8c3a40, cloth1: 0x84504e, cloth2: 0x4e6a80, cloth3: 0xac8a58, cloth4: 0x9498a2, canvas: 0x9498a2, spice: [0x8c6a54, 0x7a6048, 0x6c5c54],
    lamp: 0xe8f2ff, window: 0xe8f2ff, fire: 0xffb060, hot: 0xff7a4a, gate: 0xd8e4ff, crystal: 0x8ad8ff, kyber: 0x8ad8ff, beacon: 0xff4a38, guide: 0x9ae0ff },
  surf: { ...pens.surf, kinds: {
    rock: ['rock', 'rockD', 'statue', 'statueD'], stone: ['wall', 'wallD', 'stone', 'stoneD', 'pale', 'clay1', 'clay2', 'clay3', 'tile', 'teal'], metal: ['spire', 'stripe', 'metal', 'metalD', 'hull', 'imp', 'impM', 'impD', 'red', 'gold', 'goldD', 'trim'],
    cloth: ['cloth', 'cloth1', 'cloth2', 'cloth3', 'cloth4', 'canvas'], wood: ['parcel', 'parcelD', 'crate', 'wood', 'woodD', 'bark'], leaf: ['leaf'] },
    stain: { ...pens.surf.stain, stone: 0x444a5a, metal: 0x6a4c44 }, dust: 0x5c647a, dustAmt: 0.25, shade: 0xaab0cc },
  // (the rain you see is its own, so the lamp can shine in it: world/zones/tessaril-sets.js. This keeps the ground wet and the sound of it)
  ambient: { kind: 'rain', color: 0xa8b8e8, count: 12, size: 0.1, opacity: 0.4 },
  storm: undefined, sound: 'plains',
});
