// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A JOURNEY: a mission that goes through several places instead of filling one room (game/journey.js runs its set pieces).
// The first is the Burning Archive (data/missions.js vault, world/arenas/archive-route.js). Where its places stand, and the
// numbers and words of what happens in them. Edit freely; distances in metres, times in seconds.

/* THE BURNING ARCHIVE's places, south to north (the builder's header has the map) */
export const ROUTE = {
  court:  { half: 20, south: 112, front: 25 },
  // the shelves across the way: z, the gap in each (x from, to), and whether it's alight. hole: where the ceiling has gone
  stacks: { half: 14.5, top: 7.6, hole: [3, 48.2, 2.2],
            rows: [ { z: 61.5, gap: [7.6, 10.8] }, { z: 56, gap: [-11, -7.8], alight: true }, { z: 50.8, gap: [1.4, 4.6] }, { z: 45.6, gap: [-12.4, -9.2] }, { z: 40.4, gap: [5.4, 8.6], alight: true } ],
            fallen: [[-1.5, 53.4, 0.5, 2.05], [-4, 43, 0.5, 2]],
            topple: [-3.4, 49.9, 0.56] },   // the shelf that comes down: where it stands, how far it leans when it has (radians: onto the run across the lane)
  vault:  { half: 17, top: 14, hole: [0, -46, 4.2], ledger: [0, -73.4] },
  out:    { half: 5.2 },
};

/* HOW DARK each place is (world/atmosphere.js MOOD, by where this screen's hero is standing) */
export const DIM = {
  stacks: { fill: 0.95, sun: 0.4, rim: 0.8, sky: 0.5, near: 0.4, far: 0.5, blade: 1.4, fog: 0x3a1c18 },
  vault:  { fill: 0.62, sun: 0.7, rim: 0.7, sky: 0.3, near: 0.45, far: 0.6, blade: 1.5, fog: 0x10101c },
  out:    { fill: 1.15, sun: 0.7, rim: 0.8, sky: 0.8, near: 0.5, far: 0.8, blade: 1.3, fog: 0x3a2a28 },
};

/* THE FLOOR GIVES WAY: the last seal cut, the dais goes. crack: the warning (the floor splits, everything shakes) ·
   open: when it drops · r: how wide the hole gets · dark: how long after you go the screen fades · late: the longest
   anyone is left up there · land: where the party comes down, how high from · done: when the next objective may begin */
export const FALL = { crack: 1.5, open: 1.5, r: 7.2, dark: 0.42, late: 1.5, fade: 0.3, back: 0.7, high: 17, spread: 1.7, done: 2.2,
  at: [0, -46.5, Math.PI],
  warn: { title: 'THE FLOOR IS GOING', sub: 'The fire has eaten through the vault\'s roof.' }, land: { title: 'THE VAULT', sub: 'Under the archive.', kicker: 'BELOW' } };

/* THE WAY OUT FALLS IN behind you once the Ledger is off its stand (game/twists/collapse.js).
   wait: before it starts · spd: the pace it comes at · lead: how far ahead of it is comfortable (further, it hurries; nearer
   than `mercy`, it eases off) · dps: what being under it costs · every, ahead: a piece of the roof on the way in front of you */
export const COLLAPSE = { from: -68, wait: 1.4, spd: 5.0, lead: 13, hurry: 1.5, mercy: 3.5, ease: 0.72, dps: 26, step: 2.6,
  every: [1.15, 1.7], ahead: [6, 10], r: 1.9, fuse: 1.15, dmg: 11 };

export const ADVANCE = { near: 2, rest: 1.6 };   // a place's next group steps in when this many of the last are left, this long after
