// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALT FLATS OF ORVANE AS OPEN COUNTRY (data/zones.js ZONES.orvane): where everything stands, in metres, north −z. Salt Hollow
// itself is in the middle, the very town of the Mandalorian's story (world/arenas/outpost.js), and the freighter of his prologue
// lies out to the north-east (world/arenas/saltflats.js). World/zones/orvane-plan.js lays the pieces out from this.
// Drawn from Crait (a white crust over red mineral), Mos Eisley and Mos Pelgo, and real salt country: Uyuni's mirror, Maras, Trapani.

export const SIZE = 960, TOWN = 40;   // (TOWN: half the town's own width. The land past it runs on as it does past the edge of its mission)

// roads out of town: [points, half width]
export const ROADS = [
  [[[-34, 0], [-150, 0], [-214, 6]], 3],
  [[[-214, 6], [-243, 1], [-254, -44], [-262, -70], [-296, -160], [-330, -232]], 2.6],
  [[[34, 0], [128, 0], [176, 14], [262, 40], [306, 100], [322, 200]], 3],
  [[[128, 0], [162, -66], [206, -132], [250, -190]], 2.6],
  [[[0, -34], [0, -128], [-4, -190], [10, -262], [28, -318]], 2.6],
  [[[0, 34], [0, 124], [10, 170], [18, 250]], 2.6],
  [[[0, 124], [-80, 160], [-166, 208], [-246, 276]], 2.4],
];

/* THE BUILT PLACES set down whole: the builder's own middle goes to `at` (world/zones/orvane-sets.js) */
export const WRECK = { at: [262, -240], half: 42 };
/* THE SALT WORKS: brine ponds in rows either side of the west road, running on from the ones the town looks out over; [z, metres out from the
   town, how big] for the windmills */
export const WORKS = { cols: 7, rows: 3, mills: [[72, 88, 1.25], [62, 156, 1.05], [-74, 110, 1.15], [-66, 48, 1]], sheds: [[-58, 78], [58, 118]] };
/* THE MIRROR: a hand of brine over half the southern flats. Ride across it and you ride across the sky */
export const MIRROR = { x: 30, z: 332, a: 118, b: 66 };
/* THE LONG BONES: something that crossed the flats when they were a sea, lying across the north road. The ribs are far enough apart to ride between */
export const BONES = { x: 6, z: -346, len: 260, h: 54, seed: 3, turn: 0.12 };

// tables of red rock: [x, z, half width, height]
export const MESAS = [
  [345, 272, 44, 104], [262, 272, 26, 62], [396, 196, 22, 48],                       // the old mine's
  [-338, 330, 46, 118], [-262, 372, 30, 78], [-356, 232, 26, 66], [-190, 334, 17, 40],   // round the covert's canyon
  [-400, -296, 34, 86], [-350, -360, 22, 54],                                         // behind the skiff yard
  [404, -376, 40, 96], [338, -404, 22, 50], [420, -60, 30, 74], [196, -424, 24, 58],
  [-420, 40, 36, 92], [-190, -290, 20, 46], [-216, -420, 34, 84], [184, 424, 28, 70], [-76, 440, 22, 48], [424, 400, 34, 88], [-430, 440, 26, 76],
  [214, 130, 13, 30], [-116, -160, 12, 27], [120, 214, 11, 25],
];
/* rock ARCHES to ride through: [x, z, half the gap, height, turned (the way through, rad from +z)] */
export const ARCHES = [[176, 14, 12, 34, Math.PI / 2 - 0.28], [-262, -70, 10, 27, 0.45]];
/* SWELLS of drifted salt: take one at speed and you leave the ground. [x, z, half width, half depth, height] */
export const HILLS = [
  [66, 104, 26, 18, 3.4], [-60, 236, 30, 20, 4], [112, -120, 24, 18, 3.4], [-110, -120, 28, 18, 3.8], [206, 206, 30, 22, 4.2], [-300, 90, 32, 24, 4.6], [344, 46, 30, 20, 4],
  [70, -200, 26, 22, 3.8], [-70, -250, 34, 22, 4.6], [-250, -250, 24, 20, 4.2], [330, -120, 34, 22, 4.6], [300, 380, 30, 20, 4], [-130, 390, 34, 24, 4.6], [-390, 150, 26, 22, 4], [-200, 130, 24, 18, 3.4], [400, 310, 26, 20, 3.8],
];
// how high the salt stands at (x, z): the flats are flat, but for the swells
export function saltY(x, z){ let y = 0; for (const [hx, hz, a, b, h] of HILLS){ const q = ((x - hx) / a) ** 2 + ((z - hz) / b) ** 2; if (q < 1) y = Math.max(y, h * (1 - q) ** 2); } return y; }

// nobody patrols here yet: the pirates come with the next part of the plan
export const ORVANE_LIFE = { threat: {}, cap: { low: 6, medium: 8, high: 9 }, quests: [], secrets: [] };

/* YOUR SPEEDER, where it waits as you land: [x, z, yaw] */
export const SPEEDER_AT = [12.4, 17, Math.PI];
