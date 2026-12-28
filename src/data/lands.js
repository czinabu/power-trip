// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE LAND PAST THE EDGE: what makes a map one corner of a planet instead of a stage set down on a flat colour. A world in
   data/worlds.js turns it on with `land`. It is all to look at: nothing here is collision and nothing gives a sound of its own.

   land: {
     // THE GROUND (world/beyond.js): the arena's own floor runs on, with no seam and no line at the edge
     far: colour, reach: [from, to],     // what it turns to with distance (m past the edge)
     crust: { cell, color, amt },        // great plates tens of metres across, and the colour that wells up between them
     bleed: { color, amt },              // where the earth under it shows through, in patches
     road: { wear, rut, width },         // roads run on from the middle of each side (or `roads`: [x, z, dx, dz, width] from the edge)
     clouds: 0..1,                       // how dark the shadows of clouds are that drift over the land and the town
     // THE TOWN (world/backdrop.js, world/land.js): the sides with no houses, so you see out
     open: ['w', …], fill: 0..1,         // how much of the outskirts is built up
     tracks: { color, life },            // what a foot leaves in it, and for how many s (fx/tracks.js)
     // WHO IS OUT THERE (world/folk.js)
     folk: { … }, herd: { …, ring: [x, z, half width, half depth] to walk }, skiffs: { … }, devils: { … },
     // A COUNTRY YOU CAN CROSS (an open zone: data/worlds-orvane.js), where all this starts at the town's edge and not at the map's
     inner: how wide the town's own ground is, plan: how wide its painted ground plan (world/groundplan.js),
     road.web: [[points, half width]…], roads that bend
   }
   A backdrop kind that goes with it: saltworks, waymarks, litter (world/salt.js). */

/* ORVANE. A white crust of salt over red earth: break the crust and it bleeds. The people cut the salt, rake it into cones,
   and grow brine in ponds that go pink and turquoise as they dry, with windmills to lift the water. Drawn from Crait (salt over
   red mineral), Mos Eisley and Mos Pelgo (adobe and moisture towers), and real salt country: Uyuni, Maras, Trapani. */
export const ORVANE_TOWN = {
  far: 0xfaf4f0, reach: [6, 110],
  crust: { cell: 15, color: 0xb0503f, amt: 0.5 },
  bleed: { color: 0xa9564a, amt: 0.5 },
  road: { wear: 0x9c5446, rut: 0x5a2c34, width: 6 },
  tracks: { color: 0x84342e },
  clouds: 0.34,
  open: ['w'], fill: 0.34,
  folk: { looks: ['raker', 'porter', 'trader', 'elder'], n: 16 },
  herd: { n: 7, hide: 0x8a6248, hair: 0x5c3c30, load: [0xf0e6dc, 0xb93a2c, 0x23808a] },
  skiffs: { n: 3, hull: [0xd8c8b0, 0x2a8f8d, 0xb4503a], plume: 0xb8604c },
  devils: { n: 3, color: 0xf0ddd0 },
};
export const ORVANE_FLATS = { ...ORVANE_TOWN, reach: [2, 90], road: null, open: null, folk: null,
  skiffs: { n: 3, hull: [0xd8c8b0, 0xb4503a], plume: 0xb8604c } };
export const ORVANE_NIGHT = { ...ORVANE_FLATS, far: 0x9a94bc, crust: { cell: 15, color: 0x3c2844, amt: 0.5 }, bleed: { color: 0x4c3048, amt: 0.5 },
  tracks: { color: 0x33203c }, clouds: 0, herd: null, skiffs: null, devils: null };
