// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SIDE YOU LEAN TO, ON THE HERO, in numbers (game/lean-aura.js drives it; player/model/styles.js and wear.js draw it).
// It grows with the meter (data/alignment.js ALIGN: 0..100 either way) and is quieter in play than in a flare: a power or a finishing move.
export const LEAN_AURA = {
  from: 12, curve: 0.75,         // the meter where the first of it shows, and how it builds from there (1 evenly, under 1 sooner)
  level: [0.8, 1.2],             // ×, by the Jedi's Force Level, from the first to the last
  // the Jedi: an aurora, light that hangs and drifts in the air round them (fx/lean-aurora.js). low, top: its colours, from its foot up.
  // color: what falls on their own clothes, `worn` of it
  light: { low: [0.2, 0.85, 0.95], top: [0.26, 0.36, 1.0], color: [0.55, 0.85, 1.0], rest: 0.8, flare: 0.6 },
  dark:  { low: [1.0, 0.07, 0.03], top: [0.5, 0.01, 0.12], color: [1.0, 0.13, 0.06], rest: 1.0, flare: 0.8 },
  aurora: {
    near: 0.56, gap: 0.2, high: 2.75,   // m: how far out the first curtain hangs, how far apart the three are, how high they reach
    curtain: 0.36, front: 0.08,          // how bright they are, and how much of that is left between the lens and the hero
    halo: [1.75, 3.3, 0.19],            // the soft light behind the body: half its width, its height, how bright
    floor: [1.7, 0.16],                 // and on the floor: how far out, how bright
    swell: 0.35,                       // how much it all grows in a flare
    trail: 0.11, trailMax: 0.75,       // how far it hangs behind as they move: seconds, and at most, m
    cover: 0.12,                       // how much of what is behind it it hides: a haze you see through
    motes: { n: 64, reach: 1.2, size: [0.009, 0.024], glow: 1.9 },   // points of light: how many, how far out, m, how big, m, how bright
    wisps: { n: 3, wide: 0.055, glow: 1.0, front: 0.3 },            // threads of light winding round the body (5 at most), and how much of one is left as it crosses in front
    worn: 0.25,
  },
  // the Mandalorian and the trooper have no Force: it is their armour. Kept word: clean plates, and a gleam that crosses them.
  // Ruthless: soot that never comes off, its edges still smouldering, and a red light behind the visor
  gleam: { color: [0.8, 0.93, 1.0], rest: 0.75, flare: 0.8, clean: 0.8 },   // clean: how much of a fight's soot stays off
  ember: { rest: 0.65, flare: 0.8, soot: 1.05, visor: 0.2 },
  fade: 1.1,                     // how fast a flare goes, a second
  streak: 3,                     // the gunners' flare: every so many kills in a run of them
};
