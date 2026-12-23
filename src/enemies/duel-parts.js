// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PARTS OF A NAMED DUEL at runtime (data/duel-parts.js): after its first big hit a named duellist changes how it
// fights. Host only: its form and its part go out in the snapshot (enemies/duel.js duelRec), and the duel plate says it
// on every screen (ui/duel-plate.js).

import { G } from '../state.js';
import { DUEL_PARTS, PART_PLANS } from '../data/duel-parts.js';
import { formEdge } from '../data/foe-forms.js';
import { changeForm } from './foeform.js';

const BUSY = { stagger: 1, stasis: 1, lock: 1, strike: 1, spawn: 1, dead: 1 };
// a named duellist's duel begins. o: its mission's duel entry (name, form, rage)
export function startParts(e, o){
  if (!e.dp || !e.ff || e.fin || e.dmgRule) return;
  e.parts = { name: o.name, keeps: !!o.form, rage: o.rage || 0, changed: false };
  e.part = 1; e.partPlan = -1;
}
// its rage: the last part, whatever came before
export function lastPart(e){ if (e.parts) e.part = 3; }

// the form it moves to for the rest of the duel (null: it keeps the one it has)
function nextForm(e){
  const P = e.parts;
  if (P.keeps) return null;
  const rep = (e.ffRep || []).filter(f => f !== e.ff);
  const to = rep.length ? rep.find(f => formEdge(f, G.stance) >= 0) || rep[0] : DUEL_PARTS.forms[P.name];
  return to && to !== e.ff ? to : null;
}
/* each frame for a duellist that fights in parts. True as it changes (the caller gives it its beat: enemies/duel.js).
   A blow big enough to take it past its rage as well still changes its form; one that would only have changed plan goes
   straight to the rage. */
export function updateParts(e){
  const P = e.parts;
  if (P.changed || e.hp > e.maxHp * DUEL_PARTS.at || e.woundT != null || BUSY[e.state]) return false;
  P.changed = true;
  const raging = e.part === 3 || e.hp <= e.maxHp * P.rage, to = nextForm(e);
  if (to) changeForm(e, to);
  else if (raging) return false;
  else {
    const id = DUEL_PARTS.byForm[e.ff] || 'tricks', plan = DUEL_PARTS.plans[id], dp = { ...e.dp };
    for (const k in plan.add) dp[k] = (dp[k] || 0) + plan.add[k];
    for (const k in plan.mul) if (dp[k]) dp[k] *= plan.mul[k];
    e.dp = dp; e.partPlan = PART_PLANS.indexOf(id); e.strI = null;
  }
  if (!raging) e.part = 2;
  return true;
}
