// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALT FLATS OF ORVANE as open country (data/zones.js ZONES.orvane): the look of the whole flats, nine hundred metres of them. It is the
// Mandalorian's Salt Hollow in the same afternoon (data/worlds.js MISSION_WORLDS.outpost, handed in here), so the town in the middle is the
// town you know. What is its own: the land's numbers for a place you cross instead of look at, and the colours of the zone's pieces
// (world/zones/orvane-look.js). data/worlds.js has what each key means.

import { ORVANE_TOWN } from './lands.js';
import { ROADS } from './zone-orvane.js';

export const orvaneFlats = (town, wreck) => ({
  ...town,
  fog: 0xb4b4d4, fogStart: 0.16, fogEnd: 1.5, haze: { len: 900, max: 0.8 },   // (of the zone's width: a clear afternoon, and the far tables go blue)
  // the town's own land starts past its last house, not past the edge of the map (`inner`: how wide the town's own ground is); its roads are the zone's
  land: { ...ORVANE_TOWN, inner: 78, plan: 80, road: { ...ORVANE_TOWN.road, web: ROADS }, reach: [6, 90], open: null,
    folk: { ...ORVANE_TOWN.folk, n: 20 }, herd: { ...ORVANE_TOWN.herd, ring: [-14, -206, 118, 52] }, skiffs: { ...ORVANE_TOWN.skiffs, n: 3 }, devils: { ...ORVANE_TOWN.devils, n: 4 } },
  outskirts: false,
  pal: { ...town.pal, clay1: 0xe6d2b4, clay2: 0xdcb896, clay3: 0xc4a180, stone: 0xc2a88e, stoneD: 0x957a6c, pale: 0xeee2cc, tile: 0x2a8f8d, red: 0xb93a2c, gold: 0xdf9a2e, goldD: 0xa3712e, wood: 0x7a5236, woodD: 0x553422, bark: 0x7a5236,
    rock: 0xa4523c, rockD: 0x94463a, statue: 0xc2a88e, statueD: 0x957a6c, metalD: 0x4a4e58, imp: 0xc8ccd2, impM: 0xa8acbc, impD: 0x5a606a, cloth1: 0xb93a2c, cloth2: 0x23808a, cloth3: 0xdf9a2e, cloth4: 0xf0e2c8, spice: [0xd8642c, 0xdf9a2e, 0xb93a2c],
    kyber: 0x8ad8ff, beacon: 0xff5a40, water: 0x3fa8a4, wall: 0xe6d2b4, wallD: 0xc4a180, roof: 0xc4a180 },
  surf: { ...town.surf, kinds: {
    plaster: [...town.surf.kinds.plaster, 0xdcb896, 0xf2eae4, 0xc48a78], rock: [...town.surf.kinds.rock, 0xa4523c, 0x94463a, ...['rock', 'salt'].map(k => wreck.pal[k])], wood: [...town.surf.kinds.wood, 'wood', 'woodD', 'bark', wreck.pal.crate], cloth: ['cloth', 'cloth1', 'cloth2', 'cloth3', 'cloth4'],
    metal: [...town.surf.kinds.metal, 'metalD', 'gold', 'goldD', ...['hull', 'hullD', 'rust', 'band', 'stripe', 'inside'].map(k => wreck.pal[k])], stone: [...town.surf.kinds.stone, 'pale', 0xcdb698] } },
  backdrop: [],   // (what stands past the edge: data/scale.js)
  ambient: { kind: 'dust', color: 0xfff8ec, count: 150, size: 0.24 },
});
