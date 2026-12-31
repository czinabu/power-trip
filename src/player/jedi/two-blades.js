// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TWO BLADES ON GUARD (data/two-blades.js): the staff's guard behind you, and Jar'Kai's split guard. Who each one is held against, whether
   it takes a blow, and which of your blades that blow meets. The poses: anim/blocks.js (the staff's covers), anim/split-guard.js. */

import { BACK_GUARD, SPLIT_GUARD } from '../../data/two-blades.js';
import { shared, G, enemies, player, isGunner } from '../../state.js';
import { playerPos, fwd, stance } from '../helpers.js';
import { bladeSegment, farBladeSegment, offBladeSegment } from './bladehit.js';
import { comingFrom } from './blockdir.js';
import { contactPoint } from './clash.js';
import { airGuardLost } from '../mobility.js';
import { saberIsDual, saberIsStaff } from '../model/weapons.js';
import { localPlayer } from '../players.js';
import { net } from '../../net/session.js';
import { strikeEta, netStrikeSeat, netStrikeLine } from '../../enemies/duel.js';
import { assistTarget, comboRange } from './saberassist.js';
import { nearestEnemyInCone } from '../../enemies/damage.js';

const armed = () => !isGunner() && !player.holstered && !player.unlit && !player.saberLock && !player.fin && !shared.saberProj;
/* where a spot is, from you: how far (d), how much ahead (on: 1 dead ahead, -1 behind) and to your right (side) */
export function bearing(p){
  const pp = playerPos(), f = fwd(), dx = p.x - pp.x, dz = p.z - pp.z, d = Math.hypot(dx, dz) || 1e-3;
  return { d, on: (dx * f.x + dz * f.z) / d, side: (dz * f.x - dx * f.z) / d };
}
/* s until a foe's blow lands on you, and the line it is on; null while none is coming (or it is meant for somebody else) */
export function blowDue(e){
  if (e.dead || e.converted) return null;
  const striking = e.state === 'strike' && !e.struck;
  if (e.net && e.ng){
    const seat = netStrikeSeat(e), line = seat == null || seat === net.slot ? netStrikeLine(e) : null;
    return line ? { eta: strikeEta(e) ?? 0.2, line } : null;
  }
  if (!striking && e.state !== 'windup') return null;
  if (e.onAlly || (e.hero && e.hero !== localPlayer) || (e.t.ranged && !e.dp)) return null;
  return { eta: strikeEta(e) ?? Math.max(e.st, 0), line: e.dp && e.plan ? e.plan.side : null };
}

/* ---------------- THE STAFF: THE GUARD BEHIND YOU ---------------- */
export const backGuardUp = () => armed() && !!stance().backGuard && saberIsStaff(player) && player.blockHeld && !(player.atkT > 0) && player.stam > 0 && !airGuardLost();
// which cover: over the shoulder on the side it comes from, or low (`was`: one dead behind you doesn't send the staff from side to side)
function coverFor(b, line, was){
  if (line === 'Lo') return 'BLo';
  return Math.abs(b.side) < 0.3 && (was === 'BR' || was === 'BL') ? was : b.side < 0 ? 'BL' : 'BR';
}
const rearNow = () => { const d = player.deflectAnim; return d && d.rear ? d : null; };
// the soonest blow on its way at your back that the staff can take: { e, eta, dir }, or null
export function behindYou(){
  if (!backGuardUp()) return null;
  let best = null; const now = rearNow();
  for (const e of enemies){
    const due = blowDue(e); if (!due || due.line === 'T' || due.eta > BACK_GUARD.lead || (best && due.eta >= best.eta)) continue;
    const b = bearing(e.group.position);
    if (b.on <= BACK_GUARD.arc && b.d < BACK_GUARD.range + (e.t.heavy ? 1 : 0)) best = { e, eta: due.eta, dir: coverFor(b, due.line, now && now.dir) };
  }
  return best;
}
export function layBack(e, dir){ return player.deflectAnim = { t: 0, dur: 99, pose: null, side: 0, h: 0, hold: true, line: null, dir, rear: e, time: BACK_GUARD.time, until: 0, hitAt: -9 }; }
/* a blow has come from behind onto the staff: it is there (however late it saw it coming), and gives */
export function caughtBehind(by, from, line){
  const d = rearNow() || layBack(by, coverFor(bearing(from), line, null));
  d.rear = by || d.rear; d.hitAt = G.gt; d.until = G.gt + BACK_GUARD.keep;
}
// how far he looks round at what is behind him (rad, + to his right), 0 while nothing is
export function lookBehind(){
  const d = rearNow(); if (!d) return 0;
  const e = d.rear, b = e && e.group && bearing(e.group.position), side = b && Math.abs(b.side) > 0.3 ? Math.sign(b.side) : d.dir === 'BL' ? -1 : 1;
  return side * Math.min(BACK_GUARD.look, b ? Math.acos(Math.max(-1, Math.min(1, b.on))) : BACK_GUARD.look);
}

/* ---------------- JAR'KAI: THE SPLIT GUARD ---------------- */
const near = e => !e.dead && !e.converted && e.state !== 'spawn' && !(e.t.ranged && !e.dp) && bearing(e.group.position).d < SPLIT_GUARD.range;
/* a cut asked for with the guard held: who it is for, who the other saber is held against and which saber that is; null when there
   aren't two of them (or no second saber) */
export function splitPlan(){
  if (!armed() || !stance().splitGuard || !saberIsDual(player) || player.offAway || !player.blockHeld || !player.grounded || player.exhausted) return null;
  const round = enemies.filter(near), boss = shared.boss && shared.boss.hp > 0 && bearing(shared.boss.group.position).d < SPLIT_GUARD.range + 1 ? shared.boss : null;
  if (round.length + (boss ? 1 : 0) < 2) return null;
  const target = assistTarget(comboRange(stance())) || nearestEnemyInCone(comboRange(stance()), 0.6);
  if (!target) return null;
  // held against whoever is about to strike, or the nearest that is not behind you
  let held = null, least = Infinity;
  for (const e of boss ? [...round, boss] : round){
    if (e === target) continue;
    const b = bearing(e.group.position), due = e !== boss && blowDue(e), k = b.d + (b.on < SPLIT_GUARD.arc ? 6 : 0) + (due ? due.eta * 2 - 3 : 0);
    if (k < least){ least = k; held = e; }
  }
  if (!held) return null;
  // the saber on its side of the one you cut at
  const t = bearing(target.group.position), h = bearing(held.group.position), turn = Math.atan2(h.side, h.on) - Math.atan2(t.side, t.on);
  return { target, held, hand: Math.sin(turn) >= 0 ? 'main' : 'off', hitAt: -9 };
}
const splitNow = () => { const sw = player.atkT > 0 && player.swing; return sw && sw.split && player.blockHeld ? sw.split : null; };
export const splitting = () => !!splitNow();
/* each frame ahead of the pose: the way to whoever it is held against and the way their blow comes (drawn by anim/split-guard.js) */
export function splitWatch(){
  const s = splitNow(), e = s && s.held; if (!e || !e.group || e.dead) return;
  const b = bearing(e.group.position), due = e.t && e.state !== 'spawn' ? blowDue(e) : null;
  s.due = !!due && due.eta < 0.5 && !e.struck;
  s.to = Math.atan2(b.side, b.on);
  if (due && due.line === 'T'){ s.contact = null; return; }   // (no guard holds a thrust: jedi/guardline.js)
  if (due && due.eta < 0.45) s.from = comingFrom(e, due.line);
  // (the last of the way it goes to meet the weapon itself, and stays on it a moment)
  s.contact = due && due.eta < SPLIT_GUARD.meet || G.gt - s.hitAt < 0.1 ? contactPoint(e) : null;
}
/* does the saber on guard take a blow from `by` (at `from`)? Not one from whoever the cut is for: that is met by the cut */
export function splitHolds(by, from){
  const s = splitNow();
  if (!s || player.stam <= 0 || airGuardLost() || (by && by === s.target)) return false;
  const p = by && by.group ? by.group.position : from;
  return !!p && bearing(p).on > SPLIT_GUARD.arc;
}
export function splitCaught(by){ const s = splitNow(); if (s){ s.hitAt = G.gt; if (by && by.group) s.held = by; } }

/* ---------------- which of your blades a foe's meets while you guard (base, tip; false: none in hand) ---------------- */
export function guardBlade(e, outB, outT){
  if (e && e.group){
    if (rearNow() && bearing(e.group.position).on <= BACK_GUARD.arc) return farBladeSegment(outB, outT) || bladeSegment(outB, outT);
    const s = splitNow();
    if (s && s.hand === 'off' && e !== s.target) return offBladeSegment(outB, outT) || bladeSegment(outB, outT);
  }
  return bladeSegment(outB, outT);
}
