// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SIM WATCH — four listeners for the headless combat sims (tools/duel-sim, trooper-sim, mando-sim), so a bot can see what a
// player sees and a report can say who did the work. All are null in play; nothing in the game reads them.
//   tell(kind, pos, radius, dur)   every attack tell as it flashes (fx/tells.js tellFx): the duel bot dodges the red ones
//   hit(e, dmg, opts)              every blow that lands on a foe (enemies/damage.js damageEnemy): opts.ally marks a squadmate's
//   guard(e, res, state, met)      every cut a duellist's guard had a say in (enemies/duel.js duelDefend's answer): where its blade
//                                  met yours (met), or at its body without having met it (player/jedi/clash.js, combat.js)
//   blades(e, sw, at, state)       your swing met its weapon, at this point, while it was in this state (player/jedi/clash.js)
// (window.GAME.simWatch)
export const SIM_WATCH = { tell: null, hit: null, guard: null, blades: null };
