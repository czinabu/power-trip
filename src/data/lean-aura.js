// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SIDE YOU LEAN TO, ON THE HERO, in numbers (game/lean-aura.js drives it; player/model/styles.js and wear.js draw it).
// It grows with the meter (data/alignment.js ALIGN: 0..100 either way) and is faint in play; a power or a finishing move makes it flare.
export const LEAN_AURA = {
  from: 12, curve: 0.75,         // the meter where the first of it shows, and how it builds from there (1 evenly, under 1 sooner)
  level: [0.8, 1.2],             // ×, by the Jedi's Force Level, from the first to the last
  // the Jedi: the ink line and the light along the edges. Light falls from the head down, dark climbs from the feet up
  light: { color: [0.5, 0.82, 1.12], rest: 0.82, flare: 0.45 },
  dark:  { color: [1.0, 0.13, 0.06], rest: 1.0, flare: 1.1 },
  // the Mandalorian and the trooper have no Force: it is their armour. Kept word: clean plates, and a gleam that crosses them.
  // Ruthless: soot that never comes off, its edges still smouldering, and a red light behind the visor
  gleam: { color: [0.8, 0.93, 1.0], rest: 0.75, flare: 0.8, clean: 0.8 },   // clean: how much of a fight's soot stays off
  ember: { rest: 0.65, flare: 0.8, soot: 1.05, visor: 0.2 },
  fade: 1.1,                     // how fast a flare goes, a second
  streak: 3,                     // the gunners' flare: every so many kills in a run of them
};
