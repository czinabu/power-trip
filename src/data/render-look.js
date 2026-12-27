// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOOK, in numbers: how the ink is drawn, how the light falls, what the air and the floors do with it, and the final
// colour of the picture. One set for the whole game; engine/render-look.js hands it to every surface. (docs/world-guidelines.md, "The look")

export const INK_LINE = {
  color: 0x2a1a20,   // never black: a dark warm brown the eye takes for the thing's own shade
  lit: 0.22,         // the line's width on the side facing the sun, and...
  dark: 0.72,        // ...on the side turned from it (× the width a model or a prop asks for)
  far: 0.8,          // how much of a prop's line goes with distance, over...
  fade: 0.03,        // ...about this rate a metre, so the background is painted and only what's near is drawn
};
export const LIGHT = {
  soft: 0.1,         // half the width of the turn from lit to dark (in the dot of surface and light)
  floor: 0.12,       // what a side turned right away from a light still gets of it
  sun: [1.16, 1.26], // the sun, × a world's own: [in a dark world, in a bright one]
  fill: [0.88, 0.68], // ...and the light out of the sky and off everything, which is what the shadows are filled with
  bounce: 1.1,       // sunlight thrown back up off the ground into the shadows, and open sky down into them
  sheen: 0.8,        // a sunny glint and the sky's edge on hard surfaces
  cast: 1.6,         // ...and × this on a figure, so whoever you fight still reads in the dark
  rim: 0.65,         // light catching the edge of a figure
};
export const AIR = {
  haze: 0.2,         // how much of the distance the air takes, at most, before a world's own fog starts
  from: 7, rate: 0.011,
  sun: 0.4,          // how far the air leans to the sun's colour as you look toward it
};
/* FLOORS that throw the picture back (HIGH only: engine/reflections.js): 0 none, 1 a wet deck. By what the floor is made of;
   sand and dust settled on it dull it, and a world can say for itself with `gloss` */
export const GLOSS = { deck: 0.8, parquet: 0.6, ice: 0.65, flagstone: 0.45 };
export const DUST_DULLS = 1.1;
export const PICTURE = {
  sat: 1.0, contrast: 1.1, toe: 0.32, exposure: 0.98,
  cool: [0.86, 0.98, 1.13], warm: [1.04, 1.0, 0.94], split: 0.7,   // the darks lean cool and the lights warm, by this much
  edges: 0.2,        // the corners of the frame, darkened
  bloom: 0.92, spread: 0.9,   // the glow: × its strength, and how wide it goes
};
