// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// How foes take a Force power (numbers: data/force-foes.js): skilled blades dig in against repeated shoves, bat a thrown
// saber home and catch Judgement on the blade; brutes reel without falling; bodies a Repulse hurls hit what they meet.

import { G, enemies } from '../state.js';
import { V3 } from '../utils.js';
import { S } from '../audio/sfx.js';
import { FORCE_FOES as F } from '../data/force-foes.js';
import { resisted } from '../data/foe-force.js';
import { sparks } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { skilled, isGuarding, guardImpact } from './duel.js';
import { damageEnemy, hitReact, staggerEnemy, easeWeaponHome } from './damage.js';
import { slumpAt } from './flung.js';
import { FLUNG } from '../data/room-react.js';
import { solidAt } from '../world/collision.js';
import { scorch } from '../fx/scorch.js';
import { matterAt } from '../world/matter.js';

/* a shove meets a foe: 0 it works in full · 1 it only skids · 2 it is braced. Only a skilled blade learns */
export function digIn(e, power, knock = 99){
  if (!skilled(e) || e.sparring || e.state === 'stasis' || e.state === 'grasped') return 0;
  if (resisted(power, knock)) return power === 'repulse' ? 1 : 2;   // as strong in the Force as you, or stronger (data/foe-force.js)
  if (e.state === 'stagger') e.digN = 0;   // broken open: nothing to brace with
  e.digN = G.gt - (e.digAt ?? -99) < F.brace.memory ? (e.digN || 0) + 1 : 1; e.digAt = G.gt;
  return Math.min(e.digN - 1, power === 'repulse' ? 1 : 2);
}
// it sets its feet and gets the blade across: the lean (enemies/upper.js), the guard up high, the shove breaking on it
export function showBrace(e, dir, full){
  const p = e.group.position, k = e.group.scale.x || 1;
  e.digT = full ? F.brace.hold : F.brace.reel * 0.6;
  e.blockLine = 'H'; e.blockAt = G.gt + (full ? 0.3 : 0);   // (held a beat longer than a blocked cut)
  if (!full) return;
  const cp = V3(p.x - dir.x * 0.7 * k, p.y + 1.5 * k, p.z - dir.z * 0.7 * k);
  spawnHitSpark(cp, 0x9fdcff, 1.1);
  sparks(cp, 0x9fdcff, 10, 9, { dir: V3(-dir.z, 0.25, dir.x), cone: 0.5, life: 0.25 });   // the wave splits round the blade
  sparks(cp, 0x9fdcff, 10, 9, { dir: V3(dir.z, 0.25, -dir.x), cone: 0.5, life: 0.25 });
  S.deflect(cp);
}
/* a brute rocked by a power it is too heavy to fall to: the arm drops and a wind-up is lost, then not again for a while */
export function reelBrute(e, dir){
  const B = F.brute;
  hitReact(e, dir, 1);
  if (e.champion || e.warbringer || e.hyper || e.sparring) return;
  if (G.gt - (e.reelAt ?? -99) < B.poise) return;
  if (!(e.state === 'chase' || e.state === 'recover' || e.state === 'windup')) return;   // (a swing already coming down comes down)
  e.reelAt = G.gt; e.dropT = B.reel;
  e.volley = false; if (e.aimLine) e.aimLine.visible = false;
  easeWeaponHome(e.group, 0.016);
  if (e.group.userData.bodyMat) e.group.userData.bodyMat.emissiveIntensity = 0;
  e.state = 'recover'; e.st = B.reel;
}

const _t = V3(0, 0, 0);
const readyFor = (e, dx, dz) => skilled(e) && isGuarding(e) && !(e.stunT > 0) && !e.winded && !(G.gt < (e.openUntil || 0)) &&
  dx * Math.sin(e.group.rotation.y) + dz * Math.cos(e.group.rotation.y) < -0.3 * (Math.hypot(dx, dz) || 1);
// a thrown saber flying (dx, dz) reaches a foe: true when a ready guard bats it home
export function batsThrow(e, dx, dz){
  if (e.sparring || !readyFor(e, dx, dz)) return false;
  const p = e.group.position, l = Math.hypot(dx, dz) || 1, cp = V3(p.x - dx / l * 0.7, p.y + 1.5, p.z - dz / l * 0.7);
  e.blockLine = 'H'; e.blockAt = G.gt;
  guardImpact(e, F.bat * (e.dp.posture || 1));
  spawnHitSpark(cp, 0xffe9b0, 1.2); sparks(cp, 0xffe9b0, 10, 9, { life: 0.25 });
  S.clash(cp, false, e.form);
  G.shake = Math.max(G.shake, 0.25);
  return true;
}
// a tick of Judgement from (px, pz) reaches a foe: true while its guard is catching it (and paying for it)
export function catchesStorm(e, px, pz){
  const p = e.group.position;
  if (e.sparring || !readyFor(e, p.x - px, p.z - pz)) return false;
  e.blockLine = 'H'; e.blockAt = G.gt; e.digT = Math.max(e.digT || 0, 0.25);
  _t.set(p.x - px, 0, p.z - pz).normalize();
  sparks(V3(p.x - _t.x * 0.7, p.y + 1.6, p.z - _t.z * 0.7), 0xbfe0ff, 3, 7, { life: 0.18 });
  return !guardImpact(e, F.judge.strain * (e.dp.posture || 1));
}
// where Judgement lands it locks a foe up: not a brute (it only shudders), nor a blade still catching it
export function stormLock(e){
  if (e.t.heavy){ e.dropT = Math.max(e.dropT || 0, 0.25); return; }
  if (e.state === 'ragdoll' || e.state === 'grasped' || e.state === 'stagger' || e.state === 'knockdown' || e.state === 'getup' || skilled(e) && isGuarding(e)) return;
  e.state = 'recover'; e.st = 0.3;
}

// a body meeting a wall (or, thrown, another body): the blow, and the wall taking it
function intoWall(e, nx, nz){
  const p = e.group.position; S.punch(p, 1, e);
  const at = V3(p.x - nx * 0.6, p.y + 1, p.z - nz * 0.6), on = matterAt(at, 0.8);
  if (on) S.knock(at, on, 0.9, 0.85);
}
/* DRIVEN INTO A WALL by a Push (armed in damage.js, met in ai.js by a skidding or thrown body): it hangs there, open */
export function armWall(e){ e.wallT = G.gt + F.wall.time; }
export function hitsWall(e, nx, nz, speed){   // (nx, nz: out of the wall)
  if (!(G.gt < (e.wallT || 0)) || speed < F.wall.speed || e.dead) return;
  e.wallT = 0; e.skid = null;
  const p = e.group.position;
  burst(V3(p.x - nx * 0.5, p.y + 1.2, p.z - nz * 0.5), 0xb8c2c8, 10, 6, 4); intoWall(e, nx, nz); G.shake = Math.max(G.shake, 0.4);
  damageEnemy(e, F.wall.dmg, V3(nx, 0, nz), 0);
  if (e.dead || e.noFloor || e.warbringer || e.yielding || e.state === 'yield') return;
  if (skilled(e)){ if (G.gt - (e.wallAt ?? -99) < F.wall.again) return; e.wallAt = G.gt; }
  e.vel.set(0, 0, 0); e.group.rotation.x = 0; e.group.rotation.z = 0;
  staggerEnemy(e, nx, nz, 'AGAINST THE WALL'); e.stumble = 0;
  e.st = F.wall.stun;
  slumpAt(e, nx, nz, skilled(e) ? FLUNG.slump.skilled : 1);
  wallMark(p, nx, nz);
}

/* THROWN INTO THINGS — armed by a Repulse (damage.js), run for a floored or felled body by ai.js */
export function armHurl(e, dmg){ e.hurlT = G.gt + F.hurl.time; e.hurlD = dmg * F.hurl.dmg; e.hurlHit = null; }
export const hurlFlying = e => G.gt < (e.hurlT || 0) && (e.state === 'ragdoll' || e.state === 'knockdown') && Math.hypot(e.vel.x, e.vel.z) > F.hurl.speed;
// where a body struck, the wall keeps a scuff
const wallMark = (p, nx, nz) => { for (const d of [0.4, 0.6, 0.8, 1.05]) if (solidAt(p.x - nx * d, p.y + 1.2, p.z - nz * d)) return scorch(V3(p.x - nx * (d - 0.17), p.y + 1.2, p.z - nz * (d - 0.17)), 1.3, V3(nx, 0, nz), { heat: 0, strength: 0.5 }); };
function smack(e, nx, nz){
  const p = e.group.position;
  burst(V3(p.x, p.y + 1, p.z), 0xb8c2c8, 8, 6, 4); intoWall(e, nx, nz); G.shake = Math.max(G.shake, 0.3);
  if (!e.dead) damageEnemy(e, e.hurlD, V3(nx, 0, nz), 0);
}
export function hurlWall(e, nx, nz, sure){   // (nx, nz: out of the face it hit · sure: the caller already knows it was flying)
  if (!sure && !hurlFlying(e)) return;
  smack(e, nx, nz); e.hurlT = 0; wallMark(e.group.position, nx, nz);
}
export function hurlBodies(e){
  if (!hurlFlying(e)) return;
  const p = e.group.position;
  for (const o of enemies){
    if (o === e || o.dead || o.converted || o.net || G.gt < (o.hurlT || 0) || o.state === 'spawn' || o.state === 'ragdoll' || o.state === 'knockdown' || o.state === 'grasped') continue;
    if (e.hurlHit && e.hurlHit.includes(o) || p.distanceTo(o.group.position) > F.hurl.reach * (o.t.scale || 1)) continue;
    (e.hurlHit || (e.hurlHit = [])).push(o);
    _t.set(e.vel.x, 0, e.vel.z).normalize();
    const dx = _t.x, dz = _t.z;
    damageEnemy(o, e.hurlD, V3(dx, 0, dz), 0);
    if (!o.dead){ if (o.t.heavy) reelBrute(o, V3(dx, 0, dz)); else if (!skilled(o)) staggerEnemy(o, dx, dz, 'BOWLED'); }
    if (e.hurlHit.length === 1) smack(e, -dx, -dz);
    e.vel.x *= 0.6; e.vel.z *= 0.6;
    return;
  }
}
