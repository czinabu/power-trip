// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The hero's guard jarred by a heavy blow (numbers and rules: data/heavy-stagger.js). Kept on the player: reelT (s left), reelMax,
// reelFree (when he can be staggered again), reelDir (which way the blow drives him).

import { STAGGER, TIER, staggerTime } from '../../data/heavy-stagger.js';
import { G, player, isGunner } from '../../state.js';
import { stance } from '../helpers.js';
import { sfx } from '../../audio/sfx.js';

const formNow = () => isGunner() ? 'darksaber' : stance().form || G.stance;
// how heavy this hero's own cut is: 0 light or plain, 1 heavy, 2 the string's last one struck heavy
export const cutTier = sw => sw && sw.heavy ? (sw.step === 2 ? 2 : 1) : 0;
// how long this hero's cut holds a guard of `form`
export const myStagger = (tier, form) => staggerTime(tier, formNow(), form);
// a guard held against a blow of `tier` from a blade of form `by`. (x, z): away from it. Returns the seconds it holds him, 0: none
export function heroStaggered(tier, by, clean, x, z){
  if (!TIER[tier] || (player.reelFree > G.gt && player.reelFree < G.gt + 3)) return 0;   // (the second half: a new run's clock)
  const t = staggerTime(tier, by, formNow()) * (clean ? STAGGER.clean : 1), l = Math.hypot(x, z) || 1;
  player.reelT = player.reelMax = t; player.reelFree = G.gt + t + STAGGER.immune;
  player.reelDir = { x: x / l, z: z / l };
  player.queuedAtk = false;
  if (player.riposteT > 0) player.riposteT += t;   // (an answer already won keeps)
  sfx(tier === 2 ? 70 : 90, 0.18, 'sawtooth', 0.06, 45);
  return t;
}
export const staggered = () => player.reelT > 0;
export const endStagger = () => { player.reelT = 0; };
// 1 as the blow lands, easing to 0
export const staggerK = () => player.reelT > 0 ? Math.min(1, player.reelT / (player.reelMax || 0.2)) : 0;
