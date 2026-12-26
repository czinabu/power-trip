// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LONG ROAD (world/arenas/run.js, data/worlds.js has the keys a look can use): red rock, white flats and a mountain with a
// mine through it, an hour before the sun goes down. Its ground and its rocks are the road's own (speeder/scenery.js).

export const RUN_WORLDS = {
  run: {
    sky: { painted: true, top: 0x1c4c98, mid: 0x5cb0cc, horizon: 0xffdca0, below: 0xe8b484, bands: 16,
      sun: { el: 0.24, az: 1.05, color: 0xfff4d0, halo: 0xffcc80, size: 26 },
      streaks: { color: 0xffeccc, count: 20 },
      cumulus: { count: 22, lit: 0xfff4dc, mid: 0xf8ccA0, shade: 0xbc94a8, rim: 0x8c7ca8, lo: 0.32, hi: 0.94, size: 92, seed: 57 } },
    fog: 0xf0c49c, fogStart: 1.0, fogEnd: 4.6, haze: { len: 620, max: 0.66 },
    light: { sun: 0xffe8bc, sunI: 2.15, dir: [20, 40, 22], hemiSky: 0xb4d0fc, hemiGround: 0xb47c5c, fill: 0.98, rim: 0xffc484, rimI: 0.6 },
    grade: { sat: 1.12, contrast: 1.07, shadow: 0xe2e2ff, high: 0xfff2dc },
    floor: { kind: 'sand', base: 0xd8a070, seed: 57 },
    outer: 0xd89c68,
    mist: false,
    pal: { rock: 0xd87c50, rockD: 0xb85a3e, sand: 0xe6b482, metal: 0x5a5464, metalD: 0x38343f, cloth: 0xb0342c, lamp: 0xffc878 },
    ambient: { kind: 'dust', color: 0xffe2b0, count: 90, size: 0.14, opacity: 0.5 },
    beats: { fog: 0xf0a878, fill: 1.0, tint: 0xffd0a0 },
    hazards: { barrel: 0x8a5a2a },
    sound: 'plains',
  },
};
