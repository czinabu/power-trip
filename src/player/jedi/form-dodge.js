// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FORM DODGES: what a form's duel dodge (SHIFT on the ground in a fight, player/mobility.js duelStep) does besides
// getting out of the way. Tuning: data/mobility.js MOBILITY.forms[form].dodge. (Ataru, Shien, Niman, the staff and
// Jar'Kai have theirs in the cut, the bolt, the cast and the slide that come out of the move.)
//   sweep  Shii-Cho   a wide turning step, the blade swept round: what stands close is pushed back
//   load   Makashi    the half step back that loads a longer thrust
//   guard  Soresu     a short step that never lowers the guard, button held or not
//   drive  Djem So    forward: the shoulder shoves what it meets
//   pass   Juyo       forward at a foe: past it, and round to its back
//   store  Vaapad     timed late (a perfect dodge): the blow is kept, as a parry keeps it (the Shatterpoint)

import { V3 } from '../../utils.js';
import { G, enemies, player, isGunner } from '../../state.js';
import { playerPos, fwd, stance } from '../helpers.js';
import { groundAt, solidAt } from '../../world/collision.js';
import { damageEnemy } from '../../enemies/damage.js';
import { burst } from '../../fx/particles.js';
import { floater } from '../../fx/floaters.js';
import { S } from '../../audio/sfx.js';
import { driveInto, finishDrive } from './step.js';
import { tutEvent } from '../../game/tutor-bus.js';

const live = e => !e.dead && !e.converted && e.state !== 'spawn' && e.state !== 'yield';

/* The dodge begins (D: the form's entry, dd: side / fwd / back). Returns true when it carries the body itself. */
export function startFormDodge(D, dir, dd){
  player.formDodge = null; player.stepGuardUntil = 0;
  if (!D || isGunner() || player.holstered) return false;
  if (D.kind === 'guard'){ player.stepGuardUntil = G.gt + D.time; player.formDodge = null; return false; }
  if (D.kind === 'load'){
    if (dd !== 'back') return false;
    player.momentum = { kind: 'thrust', until: G.gt + D.time };
    return false;
  }
  if (D.kind === 'store' || (D.kind !== 'sweep' && dd !== 'fwd')) return false;
  if (G.gt - (player.formDodgeAt ?? -99) < D.cd) return false;   // too soon for another: a plain dodge
  if (D.kind === 'pass') return tryPass(D);
  player.formDodge = { D, t: 0, dx: dir.x, dz: dir.z, hit: new Set() };
  if (D.kind === 'sweep') player.formDodgeAt = G.gt;
  return false;
}

/* Each frame of a sweep or a drive: who it reaches is shoved once. No damage: it makes room. */
export function updateFormDodge(dt){
  const d = player.formDodge;
  if (!d) return;
  d.t += dt;
  const D = d.D, pp = playerPos(), sweep = D.kind === 'sweep';
  if (d.t > D.to || player.atkT > 0){ player.formDodge = null; return; }
  if (d.t < D.from) return;
  for (const e of enemies){
    if (!live(e) || d.hit.has(e) || (e.t && e.t.fly)) continue;
    const ox = e.group.position.x - pp.x, oz = e.group.position.z - pp.z, dist = Math.hypot(ox, oz) || 0.01;
    if (dist > D.r + ((e.t && e.t.scale) || 1) - 1 || Math.abs(e.group.position.y - pp.y) > 1.6) continue;
    if (!sweep && (ox * d.dx + oz * d.dz) / dist < 0.45) continue;
    d.hit.add(e);
    const way = sweep ? V3(ox / dist, 0, oz / dist) : V3(d.dx * 0.8 + ox / dist * 0.4, 0, d.dz * 0.8 + oz / dist * 0.4).normalize();
    const met = !sweep && driveInto(e);   // (its blow was on the way: the clean step of a form that goes in, jedi/step.js)
    damageEnemy(e, 0, way, D.knock, false, false, { slide: true });
    if (met) finishDrive(e);
    burst(V3(e.group.position.x, 1.2, e.group.position.z), sweep ? stance().blade : 0xd8c8a8, 5, 4, 2, 0.6);
    if (d.hit.size === 1){
      player.formDodgeAt = G.gt;
      if (!sweep) player.vel.multiplyScalar(D.stop);   // the weight goes into them: you don't run on through
      floater(pp, sweep ? 'CLEARING STEP' : 'SHOULDER DRIVE', sweep ? '#8fb4ff' : '#c9a0ff');
      G.shake = Math.max(G.shake, sweep ? 0.12 : 0.28);
      S.land(sweep ? 0.3 : 0.8);
      tutEvent('formDodge');
    }
  }
}

// JUYO: past the foe in front and round to its back, the view turning with it (jedi/overflip.js steps the arc)
function tryPass(D){
  const pp = playerPos(), f = fwd();
  let e = null, bd = D.range;
  for (const x of enemies){
    if (!live(x) || (x.t && x.t.fly)) continue;
    const dx = x.group.position.x - pp.x, dz = x.group.position.z - pp.z, d = Math.hypot(dx, dz);
    if (d < D.near || d > bd || Math.abs(x.group.position.y - pp.y) > 0.8 || (dx * f.x + dz * f.z) / d < D.cone) continue;
    bd = d; e = x;
  }
  if (!e) return false;
  const p = e.group.position, d = bd, ux = (p.x - pp.x) / d, uz = (p.z - pp.z) / d;
  const wide = D.wide + 0.5 * (((e.t && e.t.scale) || 1) - 1), x1 = p.x + ux * D.behind, z1 = p.z + uz * D.behind, y1 = groundAt(x1, z1, pp.y + 0.6);
  if (Math.abs(y1 - pp.y) > 0.6 || solidAt(x1, y1 + 0.9, z1)) return false;
  // the side with room to go by on, the foe's off-weapon side first
  const side = [1, -1].find(s => !solidAt(p.x + uz * s * wide, pp.y + 0.9, p.z - ux * s * wide));
  if (!side) return false;
  player.formDodgeAt = G.gt;
  player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0;
  player.mantle = { t: 0, dur: D.dur, x0: pp.x, y0: pp.y, z0: pp.z, x1, y1, z1, keep: 0,
                    over: { peak: 0, yaw0: G.yaw, yaw1: Math.atan2(p.x - x1, p.z - z1), foe: e, sx: uz * side * wide, sz: -ux * side * wide } };
  player.momentum = { kind: 'pass', until: G.gt + D.dur + D.window };
  floater(pp, 'PASSING STEP', '#ff8a7a');
  S.dash();
  tutEvent('formDodge');
  return true;
}

/* VAAPAD: a blow slipped at the last instant is kept, exactly as a parried one is: its thrower's Shatterpoint shows. */
export function storeBlow(fromPos){
  const st = stance();
  if (isGunner() || !st.shatter || !fromPos) return false;
  let best = null, bd = 2.5;
  for (const e of enemies){ if (!live(e)) continue; const d = Math.hypot(e.group.position.x - fromPos.x, e.group.position.z - fromPos.z); if (d < bd){ bd = d; best = e; } }
  if (!best) return false;
  best.shatterUntil = G.gt + 4;
  burst(V3(best.group.position.x, 1.6, best.group.position.z), 0xd08bff, 10, 3, 2);
  floater(playerPos(), 'BLOW STORED', '#d08bff');
  tutEvent('formDodge');
  return true;
}
