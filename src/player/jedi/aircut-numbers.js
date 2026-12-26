// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The AERIAL CUT's numbers (jedi/aerial.js flies it; jedi/leap.js reads its price for the DIVE STRIKE out of a Force leap).

/* wind: the beat with the blade drawn back (longer if a flip has to finish first) · dash: the flight in (homes on the
   foe), reaching full speed over `ramp`, skimming in at `level` above the foe's feet · range/cone: who it picks ·
   reach: contact distance · stamCost: × the form's swing cost
   COST — forceCost and a cooldown, plus `recover`: after the landing the blade is slow to swing again, so a whiffed or
   spammed cut leaves you open. dmgMul × the finisher's damage: a strong opener, not a one-shot (a grunt survives it).
   minFwd: it only fires carrying forward momentum (W held and moving that way); a standing hop is a plain air swing.
   fling: the struck foe is thrown for this long, and anyone it crashes into (within flingR) takes flingDmg × the cut */
export const AIR_CUT = { wind: 0.1, dash: 0.26, speed: 19, ramp: 0.12, level: 0.5, range: 7, cone: 0.6, reach: 1.9,
                         dmgMul: 0.75, knock: 18, stamCost: 1.5, forceCost: 14, cd: 3, recover: 0.4, minFwd: 3,
                         minHeight: 0.25, fling: 0.35, flingR: 1.4, flingDmg: 0.3 };
