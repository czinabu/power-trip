// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW GRAND A FORCE POWER LOOKS (drawn by fx/force-grand.js). The Force Level that makes a power stronger
   (data/force-level.js) also makes it a bigger sight. Looks only: nothing here touches damage, reach or timing.
     every level   wider rings, more light and a harder shake
     `stones` on   the floor comes with it: stones torn up and thrown, dragged or held
     `front` on    the air itself shows: a wall of it runs out as far as the power reaches
     `cracks` on   the floor splits, lit from below
     `storm` on    the wall crackles, and a second one follows it
   Level 1 is each power as it always looked. */
import { G, isGunner } from '../state.js';
import { FORCE_MAX, forceLevel } from './force-level.js';

export const GRAND = {
  stones: { at: 3, n: [5, 24] },   // how many, from the level they come in at to the top one
  front:  { at: 5, op: [0.42, 0.72], h: [1.3, 2.5] },
  cracks: { at: 7, life: [0.8, 1.4] },
  storm:  { at: 10 },
  duel: 5,                         // two players' duel is level (game/duel-mode.js): both look like this
};
// the level the hero's powers are drawn at (1 for anyone without the Force)
export const lookLevel = () => isGunner() ? 1 : G.duel ? GRAND.duel : forceLevel() || 1;
// that level as 0 (the first) to 1 (the top)
export const grandOf = (lv) => Math.max(0, Math.min(1, ((lv || 1) - 1) / (FORCE_MAX - 1)));
// has a piece of the show come in at this level, and how far has it grown since? null if not yet
export const pieceAt = (k, lv) => { const at = GRAND[k].at; return lv >= at ? (at >= FORCE_MAX ? 1 : Math.min(1, (lv - at) / (FORCE_MAX - at))) : null; };
