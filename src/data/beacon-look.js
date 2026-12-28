// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOOK OF A BEACON, in numbers: the ring on the floor and the light over a spot to reach, in every mode. Close by it is a
// thin ring and a low glow that thins out by head height; from far off a fine thread of light stands over it, so it can be
// found across an open world. Drawn by fx/beacon.js; put up by makeBeacon (game/objectives.js).
export const BEACON_LOOK = {
  ring: {
    line: 0.045,       // half the width of the ring's line (m)...
    px: 0.9,           // ...and never under this many pixels, so it doesn't break up in the distance
    inner: 0.85,       // how far the glow runs in from the line (m)...
    glow: 0.2,         // ...and how strong it is at the line
    edge: 0.3,         // the dark edge outside the line, which keeps it readable on snow and pale stone
    sweep: 0.35,       // how much of the line dims as the light goes round it
    turn: 0.5,         // how fast that goes round (radians a second)
    pulse: [0.85, 0.08, 1.8],   // its strength, how much that breathes, and how fast
  },
  glow: {
    high: 2.4,         // where the light over the spot has thinned out to nothing (m)
    wide: 0.75,        // half its width (m)
    level: 0.36,       // its strength at the floor
    near: [2.5, 8],    // gone by the first of these from the camera, whole by the second (m)
  },
  thread: {
    from: [12, 40],    // starts to show at the first of these from the camera, whole by the second (m)
    alone: [6, 16],    // ...and the same where no mark on the screen points at the spot (a hub, the training grounds)
    level: 0.8,        // its strength at the foot, thinning out to nothing at the top
    high: [10, 70], over: [40, 220],   // its height close by and far off, and the distances those are for (m)
    wide: 0.05, px: [1.6, 2.6],               // half its width (m), and the fewest pixels that may come to, close by and far off
    edge: 0.45,        // the dark edge it takes on far off, which keeps it readable on a bright sky
  },
};
