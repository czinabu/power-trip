// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A group of ordinary hostile melee fighters should divide a nearby group of
// Jedi, not all crowd the same one. Runtime supplies real reach/visibility,
// eligibility and explicit targets; this policy never changes damage/timing.
export const committedJediAttack = state => ['windup','strike','gear','cast','lungewind','lunge','leapwind','leap','fuse','lock','order','sig'].includes(state);
export function ordinaryJediThreat(e, fodder, boss, finale){
  return !!e?.group && !e.dead && !e.converted && e.hp > 0 && e.state !== 'spawn'
    && e.state !== 'yield' && e.state !== 'spared' && e.state !== 'lock' && e.state !== 'stasis' && e.state !== 'grasped' && !e.clinched && !e.yielding && !e.dummy
    && e.wm !== 'd' && e.wm !== 'l' && (fodder || e.type === 'acolyte' || e.type === 'duelist')
    && !e.t?.ranged && !e.t?.fly && !e.t?.beast && !e.t?.bomber
    && !e.champion && !e.warbringer && !e.fin && e !== boss && e !== finale
    && !e.pick && !e.aiHold && !e.wanted && !e.sparring && !e.hpFloor && !e.rails
    && !e.dmgRule && e.ward == null && !e.goal && !e.civHunt && !e.line
    && !e.wayBusy && !e.wayHold && !e.raid && !e.saddle && !e.swept;
}
// Entries are stable fighter/foe identities for this recomputation. Fixed
// commitments occupy a slot but keep their existing explicit/attack behavior.
// Scarce reachable candidates go first, then player reservations. Remaining
// choices spread by workload first, with intent and continuity as tiebreakers.
export function divideJediThreats({ foes, fighters, eligible, distance, current, fixed, preference }){
  const pairs = foes.map((e, i) => ({e,i,candidates:fighters.filter(f=>eligible(e,f))})).filter(x=>x.candidates.length);
  const reachable = new Set(pairs.flatMap(x=>x.candidates));
  const plan = new Map();
  if (pairs.length < 2 || reachable.size < 2) return plan;
  const count = new Map(fighters.map(f=>[f,0]));
  const assign = (e, f) => {plan.set(e,f); count.set(f,(count.get(f)||0)+1);};
  const locked = new Set();
  for (const {e} of pairs){
    const f = fixed(e);
    if (f){ locked.add(e); if(count.has(f)) assign(e,f); }
  }
  // If a fighter explicitly reserved a foe, it should get first choice before
  // a flexible nearby opponent consumes the same slot. Cost still balances load.
  const priority = x => Math.max(...x.candidates.map(f=>preference(x.e,f)));
  pairs.sort((a,b)=>a.candidates.length-b.candidates.length || priority(b)-priority(a) || a.i-b.i);
  for (const {e,candidates} of pairs){
    if (locked.has(e)) continue;
    const cur=current(e);
    let best=null, load=Infinity, cost=Infinity;
    for (const f of candidates){
      const n=count.get(f)||0, s=distance(e,f)-preference(e,f)-(f===cur?4:0);
      if(n<load || (n===load && s<cost)){best=f;load=n;cost=s;}
    }
    if(best) assign(e,best);
  }
  return plan;
}
