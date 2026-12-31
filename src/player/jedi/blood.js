// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT SIX PAYS WITH. A Jedi who is short of the Force waits for it. Six doesn't have to: what the Force can't cover comes out of their
// own health, down to a floor it never takes them under. And the more hurt they are, the harder their powers hit. So the way Six is
// played is close to the edge on purpose, with Drain (sith.js) to climb back from it. In every mode, except a duel between two players,
// whose rules are even (game/pvp-rules.js). The numbers: data/six.js BLOOD.

import { BLOOD } from '../../data/six.js';
import { CFG } from '../../data/config.js';
import { G, player, asSix } from '../../state.js';
import { SITH_RED } from '../../data/force-sides.js';
import { stance } from '../helpers.js';
import { clamp } from '../../utils.js';
import { pvpOn } from '../../game/pvp-rules.js';
import { floater, screenFlash } from '../../fx/floaters.js';

const paysInBlood = () => asSix() && !pvpOn();
const most = () => CFG.player.maxHp + (player.up.hpMax || 0);   // (helpers.js maxHp: that file asks this one)

export const inBlood = (cost) => paysInBlood() ? Math.max(0, cost - Math.max(0, player.force)) * BLOOD.per * most() : 0;   // how much of `cost` would be health
export function canPay(cost){
  if (player.force >= cost) return true;
  return paysInBlood() && player.hp - inBlood(cost) >= most() * BLOOD.floor;
}
let told = 0;   // (the first few say what it was)
export function payForce(cost){
  const hp = inBlood(cost);
  player.force = hp > 0 ? 0 : player.force - cost;
  if (!(hp > 0)) return;
  player.hp -= hp; player.lastHurt = G.gt;
  floater(player.group.position, '-' + Math.max(1, Math.round(hp)) + (told++ < 3 ? ' · PAID IN HEALTH' : ''), '#ff5a48');
  screenFlash('radial-gradient(ellipse at center, transparent 55%, rgba(150,8,10,.5) 100%)', 0.6, 0.35);
}
// how much harder a power hits for how hurt Six is: nothing near full health, all of BLOOD.rage at the floor
export const rageMul = () => paysInBlood() ? 1 + BLOOD.rage * clamp((BLOOD.from - player.hp / Math.max(1, most())) / (BLOOD.from - BLOOD.floor), 0, 1) : 1;
// the colour the powers both sides share are drawn in: the form's, and always red for Six
export const forceCol = () => asSix() ? SITH_RED : stance().blade;
