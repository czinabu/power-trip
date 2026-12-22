// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BOUNDING (tuning: data/trooper.js TROOPER.bound): fire and move, cover to cover. Breaking from cover he held gives him
// a couple of seconds of a faster sprint that fire shakes less, and the clones near him shoot at whoever has him in
// their sights (allies/squad.js). Getting into cover he hasn't just been in dumps part of the gun's heat. Hopping in and
// out of the same crate, or back and forth between two, pays nothing.

import { G, player, isTrooper } from '../../state.js';
import { TROOPER } from '../../data/trooper.js';
import { floater } from '../../fx/floaters.js';
import { sfx } from '../../audio/sfx.js';
import { playerPos } from '../helpers.js';

const B = TROOPER.bound;
const seen = new Map();   // cover (the solid) -> when he was last in it (G.gt)
const known = (c) => { const t = seen.get(c); return t != null && G.gt - t < B.forget; };

export const bounding = () => isTrooper() && G.mode === 'play' && !player.cover && !player.downed && (player.boundT || 0) > G.gt;
export const boundSpeed = () => bounding() ? B.speed : 1;
export const boundSupp = () => bounding() ? B.supp : 1;

// out of cover `v` (trooper/cover.js leaveCover)
export function boundLeft(v){
  const now = G.gt;
  if (now - v.at >= B.hold && now - (player.boundAt ?? -99) >= B.gap){ player.boundT = now + B.time; player.boundAt = now; }
  seen.set(v.c, now);
}
// into cover on solid `c`; `moved`: straight from other cover, some way off (player/gunner-flow.js)
export function boundTaken(c, moved){
  const fresh = !known(c);
  for (const [k, t] of seen) if (G.gt - t >= B.forget) seen.delete(k);
  seen.set(c, G.gt);
  player.boundT = 0;
  if (!moved || !fresh) return;
  if ((player.heat || 0) > 0.05){
    player.heat = Math.max(0, player.heat - B.vent);   // (the twin pistols' coils follow it: mando/weapons.js syncTwin)
    floater(playerPos(), 'COILS COOLED', '#bfe8ff');
    sfx(760, 0.1, 'sine', 0.035, 300);
  }
}
export const boundAlong = (c) => { seen.set(c, G.gt); };   // shuffled onto the next crate in the row: he's been in that one too
export function resetBound(){ seen.clear(); player.boundT = 0; player.boundAt = -99; }
