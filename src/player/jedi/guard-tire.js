// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Your guard tires (data/duel-tire.js TIRE_YOURS): the blows a held guard takes from duellists slow it down until you
// parry one or let it rest. Kept on the player, run on every screen for its own hero.

import { TIRE_YOURS as T } from '../../data/duel-tire.js';
import { FORM_FAMILY } from '../../data/foe-forms.js';
import { G, player, isGunner } from '../../state.js';
import { clamp } from '../../utils.js';

const fam = () => (!isGunner() && T.family[FORM_FAMILY[G.stance]]) || T.family.none;   // (the gunners' beskar and Darksaber have no form)
// how tired your guard is, 0 (fresh) to 1 (spent)
export const guardTired = () => clamp(((player.guardTire || 0) - T.from) / (1 - T.from), 0, 1);
// a duellist's blow taken on the held guard: `meet` as guardMeets has it, `edge` the form counter's weight on your guard
export function tireGuard(meet, edge = 1){
  player.guardTire = clamp((player.guardTire || 0) + T.blow * fam().build * clamp(edge, T.rate[0], T.rate[1]) * (T[meet] || 1), 0, 1);
  player.guardTireT = T.rest;
}
export function parryRests(){ player.guardTire = Math.max(0, (player.guardTire || 0) - T.parry); }
export function updateGuardTire(dt){
  if (!(player.guardTire > 0)) return;
  if (player.guardTireT > 0){ player.guardTireT -= dt; return; }
  player.guardTire = Math.max(0, player.guardTire - T.recover * (player.blockHeld ? T.holding : 1) * dt);
}
// × the breath a blow on it costs
export const tiredCost = () => 1 + fam().cost * guardTired();
// how a tired guard turns: { late: s more before it sets off, slow: × the time the turn takes }
export function tiredTurn(manual){
  const k = guardTired() * (G.diff === 'padawan' ? T.padawan : 1) * (manual ? T.manual : 1);
  return { late: manual ? 0 : T.late * k, slow: 1 + fam().slow * k };
}
