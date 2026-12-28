// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A JEDI ON THE MISSION'S OWN PATH: someone the mission walks across the field (Master Vael behind the last of the
// children, game/twists/vael.js; the wounded General Kast, game/mission.js `escort`) who fights all the way, instead of
// strolling through a battle with an empty hand. The mission still says where they are, every frame. This gives them the
// hero's own body (allies/hero-ally.js, as a hero-class squadmate's), the blade lit, and what they do from where they stand:
//   · turn to the nearest foe within sight, walking on backwards or sideways if that is the way out
//   · cut down the rank and file who come within the blade's reach, and throw a crowd back with a Force push
//   · catch every bolt that would have gone through them, and send some of them home
// The champions and the bosses stay yours, as they are with the squad. They are no squadmate: they take no orders, don't
// get you up, and don't count as one of the squad in a zone. Every number: data/hero-allies.js GUARDIAN.
// CO-OP: the host's runs; its last move goes over the wire (guardianWire) and the guest's copy plays the same one.

import { scene } from '../engine/renderer.js';
import { G, enemies, player } from '../state.js';
import { V3, rand } from '../utils.js';
import { damageEnemy } from '../enemies/damage.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { burst } from '../fx/particles.js';
import { S } from '../audio/sfx.js';
import { SQUAD } from '../data/allies.js';
import { GUARDIAN, GUARDIANS } from '../data/hero-allies.js';
import { groundAt, segBlockedBySolids } from '../world/collision.js';
import { isFodder } from './squad.js';
import { boltHome } from './minds.js';
import { buildHeroAlly, attachHeroAlly, dropHeroAlly, stepHeroAlly, stepHeroPuppet, heroCut, heroDeflect } from './hero-ally.js';
import { heroAllyWire } from './hero-ally-visual.js';

export const isGuardian = (name) => !!GUARDIANS[name];
export const guardians = [];   // whoever is on the field now
export function makeGuardian(name, x, z, yaw){
  const def = GUARDIANS[name], hs = buildHeroAlly(def), g = hs.group;
  g.position.set(x, groundAt(x, z, 3.2), z); g.rotation.y = yaw;
  scene.add(g);
  const a = { guardian: true, def, name, group: g, mv: { x: 0, z: 0 }, t: { scale: 1, eye: def.eye }, target: null, wantYaw: yaw,
              cutAt: 0, seekT: 0, bolts: 0, cuts: 0, px: x, pz: z };
  attachHeroAlly(a, hs, () => strike(a));
  // (the foes give them room as they do anyone being walked out, but nobody is sent to shoot at them: game/civilians.js)
  a.civ = { m: g, r: 0.45, h: 2.1, guard: true, hit: (by, kind) => caught(a, by, kind) };
  guardians.push(a);
  return a;
}
export function dropGuardian(a){ if (a && a.hb){ const i = guardians.indexOf(a); if (i >= 0) guardians.splice(i, 1); scene.remove(a.group); dropHeroAlly(a); } }
export const guardianWire = heroAllyWire;

const live = (e) => !e.dead && !e.converted && e.state !== 'spawn' && !e.t.beast && !e.dummy;
// who they are on: the nearest foe in sight. A cut only ever goes at the rank and file, so those count as nearer
function nearest(a){
  const p = a.group.position;
  let best = null, bd = GUARDIAN.see;
  for (const e of enemies){
    if (!live(e)) continue;
    const q = e.group.position, d = Math.hypot(q.x - p.x, q.z - p.z) + (isFodder(e) ? 0 : 2);
    if (d >= bd || Math.abs(q.y - p.y) > 1.6 || segBlockedBySolids(p.x, p.z, q.x, q.z)) continue;
    bd = d; best = e;
  }
  return best;
}
const power = (dmg) => dmg * (SQUAD.dmg[G.diff] || 1);
// the blade strikes: the rank and file in front of it (the squad's hit: half XP, no streak)
function strike(a){
  const g = a.group, p = g.position, fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y);
  let hit = null;
  for (const e of [...enemies]){
    if (!live(e) || !isFodder(e)) continue;
    const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d - bodyRadius(e) > GUARDIAN.reach || (d > 0.3 && (dx * fx + dz * fz) / d < 0.2)) continue;
    damageEnemy(e, power(a.def.dmg || GUARDIAN.dmg), V3(dx / d, 0, dz / d), 4, false, false, { ally: true, by: a });
    hit = e;
  }
  a.cuts++;
  const at = V3(p.x + fx * 1.2, p.y + 1.2, p.z + fz * 1.2);
  burst(at, a.t.eye, hit ? 8 : 3, hit ? 7 : 4, 3, 0.6);
  if (hit) S.saberCut(at, 0.8, null, hit); else S.whoosh(at);
}
function throwBack(a, list, Pu){
  const p = a.group.position;
  for (const e of list){
    const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, d = Math.hypot(dx, dz) || 1;
    damageEnemy(e, power(Pu.dmg), V3(dx / d, 0.25, dz / d), Pu.knock, false, false, { ally: true, by: a });
  }
}
// a bolt met the blade (game/civilians.js civSweep, enemies/bolts.js). A blast only breaks over them: they are out of the fight's sums
function caught(a, by, kind){
  if (kind !== 'bolt' || !a.hb) return;
  const p = a.group.position, from = by.mesh.position;
  a.bolts++;
  heroDeflect(a, from);
  const d = Math.hypot(from.x - p.x, from.z - p.z) || 1, at = V3(p.x + (from.x - p.x) / d * 0.6, p.y + 1.4, p.z + (from.z - p.z) / d * 0.6);
  burst(at, a.t.eye, 5, 6, 3, 0.6); S.deflect(at);
  boltHome(a, by.src, at);
}

/* once a frame, after whoever owns them has set group.position.x/z. face: the way they'd look with nobody about.
   wire: on a co-op guest, the host's last move (guardianWire); undefined on the host */
export function stepGuardian(a, dt, face, guest, wire){
  if (!a.hb || !(dt > 0)) return;
  const g = a.group, p = g.position;
  const y = groundAt(p.x, p.z, (a.y ?? p.y) + 0.6); a.y = a.y == null ? y : a.y + (y - a.y) * Math.min(1, dt * 12); p.y = a.y;
  a.wantYaw = face;
  if ((a.seekT -= dt) <= 0 || (a.target && !live(a.target))){ a.seekT = 0.2; a.target = nearest(a); }
  if (guest){ stepHeroPuppet(a, dt, wire, false); return; }
  const k = Math.min(1, dt * 10);
  a.mv.x += ((p.x - a.px) / dt - a.mv.x) * k; a.mv.z += ((p.z - a.pz) / dt - a.mv.z) * k; a.px = p.x; a.pz = p.z;
  if (Math.hypot(a.mv.x, a.mv.z) > 8) a.mv.x = a.mv.z = 0;   // (put somewhere else: a retry, not a stride)
  const e = a.target, P = a.hb.S.state;
  if (e && isFodder(e) && G.gt > a.cutAt && !(P.atkT > 0) && !player.saberLock && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) - bodyRadius(e) < GUARDIAN.reach - 0.2){
    const ev = a.def.every || GUARDIAN.every;
    a.cutAt = G.gt + rand(ev[0], ev[1]);
    heroCut(a);
  }
  stepHeroAlly(a, dt, { e, face, moving: true, down: false, still: false, fodder: isFodder, push: (list, Pu) => throwBack(a, list, Pu) });
}
