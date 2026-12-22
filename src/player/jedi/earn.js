// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The Jedi's Force in a fight: a slower refill, and Force paid for fighting well (numbers: data/force-economy.js).

import { G, player, isGunner } from '../../state.js';
import { CFG } from '../../data/config.js';
import { FORCE_EARN } from '../../data/force-economy.js';
import { stance } from '../helpers.js';
import { inCombat } from '../mobility.js';
import { focusRegenMul, cutFocus } from './focus.js';

const earning = () => !isGunner() && !player.holstered && !G.duel && G.mode === 'play';
// × on the passive refill (player/update.js)
export const passiveForce = () => earning() && inCombat() ? FORCE_EARN.passive : 1;
export function earnForce(what, mul = 1){
  if (!earning()) return;
  const n = FORCE_EARN[what] * mul * (stance().forceRegen || 1) * player.up.forceRegen * focusRegenMul();
  player.force = Math.min(CFG.player.maxForce, player.force + n);
}
// a swing met something: a landed one pays more than one a guard turned, and either pays once
export function earnSwing(sw, landed, finisher){
  if (!sw || sw.earned === 2 || (sw.earned && !landed)) return;
  sw.earned = landed ? 2 : 1;
  earnForce(landed ? (finisher ? 'finisher' : 'hit') : 'turned', landed ? cutFocus(sw) : 1);
}
