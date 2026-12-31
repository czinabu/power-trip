// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ACADEMY ON MUSTAFAR, the Sith's home (data/hub-academy.js): how its five rooms and the ship are lit. The rooms are the inside of
// the mountain in data/seven.js and the gate is the end of data/ash-road.js, so both looks are taken from there (data/recuts.js, handed
// in by data/worlds.js with the forge's world and the ships'). data/worlds.js has what each key means.

export function academyWorlds(forge, night, road){
  const light = night.light, room = (o) => ({ ...forge, ...night, mist: false, outskirts: false, ground: { wear: 0x504458, drift: 0x7c6c74, foot: 0x281c30, wind: 0 },
    fogStart: 1.2, fogEnd: 3.6, backdrop: [], beats: { fog: 0x2e2030, fill: 1.0, tint: 0xffc8a0 }, sound: 'foundry', surf: { ...night.surf, kinds: { ...(night.surf && night.surf.kinds), wood: [0x5e4232, 0x432e26], cloth: [0x7a3436, 0x54404e] } }, ...o, light: { ...light, fill: 1.4, ...o.light } });
  return {
    acHall: room({ backdrop: night.backdrop, floor: { kind: 'flagstone', base: 0x64586c, seed: 19 }, ambient: { kind: 'embers', color: 0xff9a50, count: 46 }, light: { sunI: 1.75 } }),
    acFloor: room({ floor: { kind: 'flagstone', base: 0x6c6072, seed: 23 }, ambient: { kind: 'dust', color: 0xffd8b8, count: 60, size: 0.18 }, light: { dir: [18, 44, 10], sunI: 1.8 } }),
    acLong: room({ fog: 0x342430, floor: { kind: 'parquet', base: 0x7a5c4c, seed: 29 }, ambient: { kind: 'dust', color: 0xffd8a8, count: 30, size: 0.14 }, light: { sun: 0xffc890, dir: [8, 40, 22], sunI: 1.75, hemiGround: 0x84604c }, sound: 'temple' }),
    acStudy: room({ floor: { kind: 'flagstone', base: 0x5c5268, seed: 31 }, ambient: { kind: 'dust', color: 0xffd8b0, count: 50, size: 0.16 }, light: { dir: [-16, 44, 14], sunI: 1.6 }, sound: 'temple' }),
    acGate: { ...forge, ...road, floor: { kind: 'basalt', base: 0x6c5c70, glow: 0x5c4c58, seed: 9 }, sound: 'foundry' },
  };
}
/* THE WICK, the ship: a black courier, its lamps the colour of the one in the window */
export const wickWorld = (SH, light, ground) => ({ ...SH, fog: 0x1c1620, light: { ...light, sun: 0xffd8b0, hemiSky: 0xb8a8d0, hemiGround: 0x7c5448 },
  floor: { kind: 'deck', base: 0x5c5464, stripe: 0xb03028, seed: 101 }, ground,
  pal: { wall: 0x6c6478, wallD: 0x4c4458, dado: 0x5c4450, rib: 0x443c50, vault: 0x342c40, trim: 0xb08a48, accent: 0xa02c28, seat: 0x7a2c30, metal: 0x6c6c80, dark: 0x241c2c, deck: 0x5c5464, walk: 0x6a2428, lamp: 0xffc878, holo: 0xff9a50, day: 0xffc48c, crate: 0x5e4232 },
  surf: { kinds: { metal: ['wall', 'wallD', 'dado', 'accent', 'metal', 'deck', 'trim'], cloth: ['seat', 'walk'], wood: ['crate'] }, stain: { metal: 0x54404c, cloth: 0x4c2024, wood: 0x3c2824 }, dust: 0xa08c94, dustAmt: 0.06, shade: 0xa49cf0, hatch: 0.16 },
  ambient: { kind: 'dust', color: 0xffd8b0, count: 30, size: 0.14 }, beats: { fog: 0x1c1620, fill: 1.0, tint: 0xffd0a0 }, sound: 'foundry' });
