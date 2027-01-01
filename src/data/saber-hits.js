// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A LIGHTSABER DOES WHERE IT LANDS: every number of the contact effects (drawn in fx/ink.js, fx/saber-marks.js). Sizes in
// metres, times in seconds. Looks only: nothing here touches damage or timing.
export const HIT = {
  pull: 0.35,          // how far toward the camera a flare is drawn, so it isn't half inside the body it is on
  // a blade through a body
  cut: {
    len: 0.75, perPower: 0.3,      // the line of light, and how much a harder blow adds
    aspect: 0.15, life: 0.17, kill: 1.45,
    molten: 0xff7a22, hot: 0xffc070,   // what it cools to · the melt it throws
    glow: 0.42, glowOp: 0.6,
    sparks: 5, sparksPerPower: 5, speed: 7, cone: 0.45, sparkLife: 0.38,
    embers: 7,                     // drops that fall from a killing cut
    light: 1.3,
    // by what it goes through (enemies/armor.js): × the sparks, and s the cut's edges glow after the blade
    wear: { soft: { sparks: 0.6, edge: 0 }, plate: { sparks: 1.5, edge: 0.4 }, heavy: { sparks: 2, edge: 0.55 }, beskar: { sparks: 1.6, edge: 0 } },
  },
  // blade on blade (and blade on bolt: small)
  clash: {
    hot: 0xffd9a0,
    big:   { core: 0.17, halo: 0.8, haloOp: 0.4, life: 0.14, flares: 2, len: 0.85, aspect: 0.055, sparks: 10, speed: 7.5, sparkLife: 0.5, light: 1.6 },
    small: { core: 0.12, halo: 0.45, haloOp: 0.35, life: 0.1, flares: 1, len: 0.5, aspect: 0.07, sparks: 6, speed: 6.5, sparkLife: 0.38, light: 0.9 },
    air:   { core: 0.2, halo: 1, haloOp: 0.45, life: 0.13, flares: 2, len: 1.15, aspect: 0.05, sparks: 9, speed: 6, sparkLife: 0.6, light: 2 },   // a bolt met in the glide (fx/leap-fx.js)
  },
  // a blade dragged through a wall or the floor
  wall: {
    every: 0.028,                  // s between sparks while it is in
    step: 0.12, width: 0.11,       // m of travel before the groove grows, and how wide it burns
    least: 0.35, bend: 0.93,       // the shortest one worth leaving (m), and how far a piece may turn before the next begins (cos)
    hold: 7,                       // s before a groove fades
    floorSpeed: 7,                 // m/s of tip speed before a swing's low end bites the floor
  },
  lod: { full: 26, far: 55, perFrame: 34 },   // m from the camera: everything up to the first, half the sparks up to the second, only the flash past it
};
