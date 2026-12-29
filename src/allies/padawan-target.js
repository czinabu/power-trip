// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Tavi divides an ordinary fight with the player before doubling up on their
// opponent. This is a selection policy only; squad movement and damage rules
// remain the caller's responsibility.

const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
export const livePadawanOpponent = e => !!e?.group && !e.dead && !e.converted && e.hp > 0 &&
  e.state !== 'spawn' && e.state !== 'yield' && !e.yielding && e.state !== 'spared' &&
  e.wm !== 'd' && e.wm !== 'l' && !e.dummy;

export const isPadawanFighter = (a, hero) => hero === 'jedi' && !!a &&
  !!(a.apprentice || a.def?.apprentice) && a.def?.hero === 'jedi' && !!a.role?.melee;

// One reservation for the player's current opponent, not all recently struck
// enemies. An intentional lock or current cut overrides stale recent damage.
export function playerOpponent({ foes, boss, finale, lock, swing, focus, focusAge,
    focusFor = 4, duel, aim, pos, yaw }){
  const valid = e => livePadawanOpponent(e) && (foes.includes(e) || e === boss || e === finale);
  for (const e of [lock, swing, focusAge >= 0 && focusAge < focusFor ? focus : null, duel])
    if (valid(e)) return e;
  const near = e => flat(e.group.position, pos) <= 6.5;
  const facing = e => {
    const p=e.group.position, dx=p.x-pos.x, dz=p.z-pos.z;
    return (dx*Math.sin(yaw)+dz*Math.cos(yaw))/Math.max(0.01,Math.hypot(dx,dz));
  };
  if (valid(aim) && near(aim) && facing(aim) >= 0.45) return aim;
  // No lock/hit yet: a nearby foe the hero is facing is a stronger signal
  // than a distant crosshair or another opponent behind the player.
  let best = null, score = Infinity;
  for (const e of foes){
    if (!valid(e) || !near(e)) continue;
    const p = e.group.position, dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz);
    if (!(d > 0.01)) continue;
    const dot = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d;
    if (dot < 0.45) continue;
    const s = d + (1 - dot) * 2;
    if (s < score){ best = e; score = s; }
  }
  return best;
}

// Eligible alternate foes are provided by the game's real range/visibility,
// protected-story and health-floor checks. Prefer an unclaimed one first;
// within that class keep an existing viable engagement unless substantially
// better (the usual squad stickiness also contributes to score).
export function chooseOtherOpponent({ foes, primary, current, eligible, score, claimed }){
  if (!primary) return null;
  let best = null, bestClaimed = true, bestScore = Infinity;
  for (const e of foes){
    if (e === primary || !eligible(e)) continue;
    const occupied = !!claimed(e), s = score(e) - (e === current ? 2 : 0);
    if ((!occupied && bestClaimed) || (occupied === bestClaimed && s < bestScore)){
      best = e; bestClaimed = occupied; bestScore = s;
    }
  }
  return best;
}

// Never use the Padawan-only ordinary-duellist exception on a named fight,
// a story's scripted/warded NPC, a captive, sparring partner, beast or boss.
export function ordinaryPadawanDuel(e, boss, finale){
  return livePadawanOpponent(e) && (e.type === 'acolyte' || e.type === 'duelist') &&
    e !== boss && e !== finale && !e.champion && !e.warbringer && !e.fin &&
    !e.t?.beast && !e.wanted && !e.aiHold && !e.sparring && !e.hpFloor &&
    !e.rails && !e.dmgRule && e.ward == null && e.state !== 'lock' && e.state !== 'grasped';
}
