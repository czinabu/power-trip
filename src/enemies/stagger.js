// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A duellist's side of the heavy blow (numbers and rules: data/heavy-stagger.js): the one it strikes, and its guard jarred by yours.
// The host keeps its foes; a co-op guest judges its own cuts on its own screen and sends the stagger (net/foefire.js 'grd' rock).

import { STAGGER } from '../data/heavy-stagger.js';
import { G, enemies } from '../state.js';
import { hooks } from '../net/run.js';
import { knockWeapon } from '../player/jedi/clash.js';
import { V3 } from '../utils.js';
import { floater } from '../fx/floaters.js';

// how heavy the blow it is making is: 0 light, 1 heavy, 2 its string's finisher
export const blowTier = e => { const p = e && e.plan; return !p || p.side === 'T' ? 0 : p.fin ? 2 : p.heavy ? 1 : 0; };
const crowded = e => enemies.filter(o => !o.dead && !o.converted && o.dp && o.hero === e.hero).length >= STAGGER.foe.crowd;
// does this attack go in as one heavy cut? (enemies/duel.js planAttack, on an honest turn) `held`: s the hero has hidden behind his guard
export function goesHeavy(e, held = 0){
  const F = STAGGER.foe;
  if (!e.ff || e.fin || e.sparring || e.dummy || G.training || !(G.gt >= (e.heavyNext || 0) || e.heavyNext > G.gt + F.rest + 1)) return false;
  const k = F.rank[e.rank] ?? (e.champion ? 1 : 0);
  if (!(Math.random() < (F.chance[e.ff] || 0.15) * k * (F.diff[G.diff] ?? 1) * (held > F.held[0] ? F.held[1] : 1)) || crowded(e)) return false;
  e.heavyNext = G.gt + F.rest;
  return true;
}
const free = e => !(e.rockFree > G.gt && e.rockFree < G.gt + 3);
/* its guard turned a blow that jars it for `t` s: no answer and no attack until it is over. (A guest's puppet: the host is told.)
   Returns true if it did */
export function rockFoe(e, t){
  if (!(t > 0) || e.dead || !free(e)) return false;
  e.rockFree = G.gt + t + STAGGER.immune;
  if (e.net){ if (hooks.guard) hooks.guard(e, 'rock', t, 'H'); }
  else rocked(e, t);
  knockWeapon(e, 0.9);
  const p = e.group.position;
  floater(V3(p.x, p.y + 1.35, p.z), 'STAGGERED', '#ffcf7a');
  return true;
}
// host: the stagger itself
export function rocked(e, t){
  e.counterQueued = false; e.riposteNext = false; e.exchWind = 0; e.rockFree = G.gt + t + STAGGER.immune;
  if (e.state === 'chase' || e.state === 'recover'){ e.st = Math.max(e.state === 'recover' ? e.st || 0 : 0, t); e.state = 'recover'; e.measT = null; }
}
