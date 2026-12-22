// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FLOW: never the same move twice. Parkour, dodges, dashes and leaps that follow each other in a short window chain; the
// chain keeps a Jedi's pace up and every third different move hands a Force dash back (data/movement.js MOVE.flow).

import { MOVE } from '../data/movement.js';
import { MOBILITY } from '../data/mobility.js';
import { floater } from '../fx/floaters.js';
import { G, player, isGunner } from '../state.js';
import { playerPos } from './helpers.js';
import { tutEvent } from '../game/tutor-bus.js';

/* One move of a chain. Returns its place in it (1 = it starts one), or 0 when the same move was made too recently: that
   pays nothing and doesn't move the chain on. */
export function flowStep(kind, showFrom = 2){
  const F = MOVE.flow, last = player.flowLast || (player.flowLast = {});
  const fresh = G.gt - (last[kind] ?? -99) >= F.sameCd;
  if (!fresh){ last[kind] = G.gt; return 0; }
  last[kind] = G.gt;
  player.flowN = G.gt - (player.flowT ?? -99) < F.window && player.flowKind !== kind ? (player.flowN || 0) + 1 : 1;
  player.flowT = G.gt; player.flowKind = kind;
  const n = player.flowN, dashBack = !isGunner() && n % F.dashEvery === 0 && player.dashCharges != null;
  if (dashBack) player.dashCharges++;   // (held to the form's most by updateDashCharges, player/mobility.js)
  if (n >= showFrom) floater(playerPos(), 'FLOW ×' + n + (dashBack ? ' · DASH BACK' : ''), '#9fe0c8');
  if (!isGunner() && n >= 3) tutEvent('flow');
  return n;
}
// a Jedi's dodge, dash or second jump: it links the chain, with none of parkour's Force refund or stronger cut
// (true when it closes a set of three: that hands the dash back, and in a fight earns a little Focus)
export function flowMove(kind){ const n = isGunner() ? 0 : flowStep(kind, 3); return n > 0 && n % MOVE.flow.dashEvery === 0; }
// the pace a chain keeps (× top speed on the ground, player/locomotion.js)
export function flowPace(){
  const F = MOVE.flow, n = player.flowN || 0;
  if (isGunner() || n < 2 || G.gt - (player.flowT ?? -99) > F.window) return 1;
  return 1 + Math.min(F.paceMax, F.pace * (n - 1));
}

/* DODGING OVER AND OVER: how much of its safe time this roll or dash has (1 = all of it; data/mobility.js roll.tired).
   Call it once as each one begins. */
export function dodgeFreshness(){
  const T = MOBILITY.roll.tired;
  player.dodgeRun = G.gt - (player.dodgeRunAt ?? -99) < T.gap ? (player.dodgeRun || 0) + 1 : 1;
  player.dodgeRunAt = G.gt;
  return player.dodgeRun > T.free ? T.iframes : 1;
}
