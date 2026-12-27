// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A MANDALORIAN'S GUNS AND GADGETS, IN A FOE'S HANDS (data/mando-foes.js: who has what, and every number). Between
   exchanges one of the named Mandalorians may break off to use one: its state is 'gear' while it does (enemies/ai.js), and it
   holds no guard. e.gm: the move the host is running { id, c, t, ... }. e.gv: the picture of it, { id, t, on }, which a
   co-op guest gets too (hooks.gear, net/foefire.js), so the arm that comes up, the cord, the fire and the rocket are drawn
   the same on both screens. What lands is judged as any foe's blow or bolt is: here for this browser's hero, on their own
   screen for a partner.

     tryGear(e, dt, dist, tgtPos, hero)   in the chase: break off for a move? (true: the state is 'gear')
     updateGear(e, dt, hero, tx, tz)      the 'gear' state
     gearFrame(e, dt)                     every frame, both screens, before the legs: the jets, the pictures, letting go
     gearArms(e, dt)                      every frame, both screens, after the upper body: the arm that aims */
import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, player } from '../state.js';
import { V3, rand, clamp, dampToward } from '../utils.js';
import { kitOfFoe } from '../data/mando-foes.js';
import { diffTellMul } from '../data/difficulty.js';
import { enemyDmgScale } from '../game/survival.js';
import { hooks } from '../net/run.js';
import { players } from '../player/players.js';
import { dashSafe } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { throwHero } from '../player/thrown.js';
import { segBlockedBySolids } from '../world/collision.js';
import { TELLS, tellFx } from '../fx/tells.js';
import { burst } from '../fx/particles.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { floater } from '../fx/floaters.js';
import { rope } from '../fx/rope.js';
import { S } from '../audio/sfx.js';
import { fireBolt } from './bolts.js';
import { throwGrenade } from './grenades.js';
import { updateAimLine } from './specials.js';
import { behindCamera, dropToken } from './director.js';
import { onMe } from './damage.js';

const PI = Math.PI, r2 = (n) => Math.round(n * 100) / 100;
const _a = V3(), _b = V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const at = (e, node, out, up = 1.4) => {
  const n = e.group.userData[node];
  if (!n) return out.set(e.group.position.x, e.group.position.y + up, e.group.position.z);
  n.updateWorldMatrix(true, false); return out.setFromMatrixPosition(n.matrixWorld);
};
const blow = (e) => e.t.dmg / (kitOfFoe(e).melee ?? 1) * enemyDmgScale();   // its whole blow, as the mission scales it
const show = (e, id, on, x) => { gearSeen(e, id, on, x); if (hooks.gear) hooks.gear(e, id, on, x); };
// the picture of it starts, changes or ends (a guest hears it from the host: net/foefire.js)
export function gearSeen(e, id, on, x = null){
  if (!on){ if (e.gv && e.gv.id === id) e.gv = null; return; }
  if (e.gv && e.gv.id === id){ e.gv.on = on; e.gv.x = x || e.gv.x; e.gv.at = 0; } else e.gv = { id, on, x, t: 0, at: 0 };
  if (id === 'rocket' && on === 2 && x) fly(e, x);
}

/* ---------------- choosing one ---------------- */
export function tryGear(e, dt, dist, pos, hero){
  const K = kitOfFoe(e);
  if (!K || e.converted) return false;
  if (e.gearCd == null) e.gearCd = rand(K.first[0], K.first[1]);
  if ((e.gearCd -= dt) > 0 || hero.down || e.disarm || e.winded || e.counterQueued) return false;
  const p = e.group.position;
  if (hero.local && behindCamera(p) || Math.abs(pos.y - p.y) > 6) return false;
  let sum = 0; const can = [];
  for (const id in K.moves){ const c = K.moves[id]; if (dist >= c.near && dist <= c.far && !(id === 'cord' && pos.y - p.y > 1.5)){ const w = id === e.gearLast ? c.w * 0.5 : c.w; can.push([id, w]); sum += w; } }
  if (!can.length) return false;
  if (segBlockedBySolids(p.x, p.z, pos.x, pos.z)){ e.gearCd = 0.4; return false; }
  let r = Math.random() * sum, id = can[0][0];
  for (const [n, w] of can){ if ((r -= w) <= 0){ id = n; break; } }
  startGear(e, id);
  return true;
}
// (a mission's twist or a test can call for one by name)
export function startGear(e, id){
  const K = kitOfFoe(e), c = K && K.moves[id];
  if (!c) return false;
  if (e.token) dropToken(e, true);
  e.state = 'gear'; e.st = 99; e.plan = null; e.troop = null; e.gearLast = id;
  e.gm = { id, c, t: 0, wind: c.wind * diffTellMul(), n: 0, next: 0, side: Math.random() < 0.5 ? 1 : -1 };
  e.gearCd = rand(K.cd[0], K.cd[1]);
  show(e, id, 1);
  const p = e.group.position;
  if (id === 'cord' || id === 'flame') tellFx('dodge', p, 2.2, e.gm.wind);
  else if (id !== 'shot') S.windup(p, true, { you: onMe(e) });   // (the aimed shot has its own whine: enemies/specials.js)
  return true;
}
const endGear = (e, rest) => { e.state = 'recover'; e.st = rest; e.openUntil = G.gt + rest; };

/* ---------------- running it ---------------- */
function turn(e, tx, tz, rate, dt){ const g = e.group, d = wrap(Math.atan2(tx, tz) - g.rotation.y); g.rotation.y += clamp(d, -rate * dt, rate * dt); }
// one bolt out of a muzzle at (x, y, z)
function shootAt(e, node, x, y, z, speed, dmg, spread){
  at(e, node, _a);
  // (a muzzle past the hero's own body, or poked through a wall: from over the gunman's own feet instead)
  const p = e.group.position;
  if (segBlockedBySolids(p.x, p.z, _a.x, _a.z) || Math.hypot(x - p.x, z - p.z) < Math.hypot(_a.x - p.x, _a.z - p.z) + 0.6) _a.set(p.x, p.y + 1.45, p.z);
  const d = V3(x, y, z).sub(_a).normalize();
  if (spread){ d.x += rand(-spread, spread); d.y += rand(-spread, spread) * 0.5; d.z += rand(-spread, spread); d.normalize(); }
  burst(_a, 0xffc060, 2, 3, 1, 0.35);
  e.kick = 1;
  fireBolt(_a.clone(), d, speed, dmg, false, false, e);
}
/* the ace on her jets (game/twists/tag.js strafe): a shot from one hand, then the other. False: not a pair of blasters */
export function pairShot(e, hp, speed, dmg){
  if (!e.group.userData.muzzleL || !e.group.userData.muzzleR) return false;
  e.pairN = (e.pairN || 0) + 1;
  shootAt(e, e.pairN % 2 ? 'muzzleR' : 'muzzleL', hp.x, hp.y + 1.1, hp.z, speed, dmg, 0);
  return true;
}
// a foe's strike with one of these on hero `p`: here, or on their own screen
function strike(e, p, dmg, from, o = {}){
  if (!p.local){ if (hooks.hurt) hooks.hurt(e, dmg, from, o.pull ? 'shove' : 'zap', !!o.unblockable, o.pull ? o.pull[0] : 0, o.pull ? o.pull[1] : 0, p); return 'sent'; }
  const res = hurtPlayer(dmg, from, false, false, false, { by: e, ...o });
  if (o.pull && res === 'hit') throwHero(o.pull[0], o.pull[1], Math.hypot(o.pull[0], o.pull[1]), 0.38, 2.5);
  return res;
}

const RUN = {
  // THE AIMED SHOT: the line follows you, goes white, holds still, and the bolt comes down it
  shot(e, M, c, dt, hero, tx, tz){
    const k = clamp(M.t / M.wind, 0, 1), hp = hero.pos;
    if (k < c.lock || !M.aim){ turn(e, tx, tz, 9, dt); M.aim = (M.aim || V3()).set(hp.x, hp.y + 1.25, hp.z); }
    at(e, 'muzzleR', _a);
    _b.subVectors(M.aim, _a).normalize().multiplyScalar(40).add(_a);
    if (M.t < M.wind){ updateAimLine(e, _a, M.t / M.wind < c.lock ? M.aim : _b, k); return false; }
    shootAt(e, 'muzzleR', M.aim.x, M.aim.y, M.aim.z, c.speed, blow(e) * c.dmg, 0);
    return true;
  },
  // THE CORD: out in a straight line, and whoever it finds is hauled in
  cord(e, M, c, dt, hero, tx, tz){
    if (M.t < M.wind){ turn(e, tx, tz, M.t < M.wind * 0.75 ? 8 : 0, dt); return false; }
    const g = e.group;
    if (!M.dir){
      const y = g.rotation.y, a = at(e, 'handL', V3());
      M.dir = V3(Math.sin(y), 0, Math.cos(y)); M.from = a; M.far = 0;
      S.whoosh(g.position, false, onMe(e));
      show(e, 'cord', 2, [r2(M.dir.x), r2(M.dir.z), c.speed, c.far + 1]);
    }
    const was = M.far; M.far += c.speed * dt;
    const wall = segBlockedBySolids(M.from.x, M.from.z, M.from.x + M.dir.x * M.far, M.from.z + M.dir.z * M.far);
    if (!wall) for (const p of players){
      if (!p.here || p.down) continue;
      const dx = p.pos.x - M.from.x, dz = p.pos.z - M.from.z, along = dx * M.dir.x + dz * M.dir.z, off = Math.abs(dx * M.dir.z - dz * M.dir.x);
      if (along < was - 0.4 || along > M.far + 0.4 || off > c.r || p.pos.y - g.position.y > 1.8 || p.local && dashSafe()) continue;
      const d = Math.hypot(p.pos.x - g.position.x, p.pos.z - g.position.z), pull = Math.max(0, d - c.pull);
      const res = strike(e, p, blow(e) * c.dmg, g.position, { unblockable: true, pull: [-M.dir.x * pull, -M.dir.z * pull] });
      if (res === 'none') continue;
      const got = res === 'hit' || res === 'sent';
      if (got) floater(V3(p.pos.x, p.pos.y + 2.1, p.pos.z), 'CAUGHT ON THE CORD', '#ff8a6a', 'key');
      show(e, 'cord', 3, [r2(p.pos.x), r2(p.pos.z)]);
      M.rest = got ? c.rest : c.miss;
      return true;
    }
    if (!wall && M.far < c.far + 1) return false;
    M.rest = c.miss;
    return true;
  },
  // A PISTOL IN EACH HAND: on the move, one and then the other
  burst(e, M, c, dt, hero, tx, tz){
    const g = e.group, hp = hero.pos;
    turn(e, tx, tz, 10, dt);
    g.position.x += tz * M.side * c.strafe * dt; g.position.z -= tx * M.side * c.strafe * dt; e.walking = false;
    if (M.t < M.wind) return false;
    if (M.t - M.wind < M.n * c.gap) return false;
    shootAt(e, M.n % 2 ? 'muzzleL' : 'muzzleR', hp.x, hp.y + 1.15, hp.z, c.speed, blow(e) * c.dmg, c.spread);
    return ++M.n >= c.shots;
  },
  // THE REPEATER: the barrels turn, then it all comes at once, and the aim drags behind anyone who keeps moving
  spray(e, M, c, dt, hero, tx, tz){
    const g = e.group, hp = hero.pos;
    turn(e, tx, tz, M.t < M.wind ? 6 : c.turn, dt);
    if (M.t < M.wind){
      if ((M.next -= dt) <= 0){ M.next = 0.09; burst(at(e, 'muzzleL', _b), 0xff8a4a, 1, 1.5, 1, 0.3 + M.t / M.wind * 0.4); }
      return false;
    }
    if (M.t - M.wind < M.n * c.gap) return false;
    const y = g.rotation.y, d = Math.max(2, Math.hypot(hp.x - g.position.x, hp.z - g.position.z));
    shootAt(e, 'muzzleL', g.position.x + Math.sin(y) * d, hp.y + 1.1, g.position.z + Math.cos(y) * d, c.speed, blow(e) * c.dmg, c.spread);
    return ++M.n >= c.shots;
  },
  // A THERMAL DETONATOR, off the belt
  det(e, M, c, dt, hero, tx, tz){
    turn(e, tx, tz, 8, dt);
    if (M.t < M.wind) return false;
    const g = e.group.position, hp = hero.pos, v = hero.vel;
    const from = V3(g.x + tx * 0.4, g.y + 2.1, g.z + tz * 0.4), to = V3(hp.x + (v ? v.x * 0.3 : 0) + rand(-0.6, 0.6), 0, hp.z + (v ? v.z * 0.3 : 0) + rand(-0.6, 0.6));
    throwGrenade({ nid: e.nid, group: e.group, t: { blastR: c.r, fuse: c.fuse, dmg: blow(e) * c.dmg } }, from, to, false);
    return true;
  },
  // FIRE off the vambrace: a red fan on the floor, then the flame, slower to turn than you are
  flame(e, M, c, dt, hero, tx, tz){
    const g = e.group;
    turn(e, tx, tz, M.t < M.wind ? 6 : c.turn, dt);
    if (M.t < M.wind) return false;
    if (M.n === 0){ M.n = 1; show(e, 'flame', 2); S.whoosh(g.position, true, onMe(e)); }
    const s = M.t - M.wind;
    if (s >= c.dur) return true;
    if ((M.next -= dt) > 0) return false;
    M.next = c.tick;
    const from = V3(g.position.x, g.position.y + 1.3, g.position.z), y = g.rotation.y;
    for (const p of players){
      if (!p.here || p.down) continue;
      const dx = p.pos.x - from.x, dz = p.pos.z - from.z, d = Math.hypot(dx, dz);
      if (d > c.range || p.pos.y - g.position.y > 2.2 || p.local && dashSafe()) continue;
      if (d > 0.6 && Math.abs(wrap(Math.atan2(dx, dz) - y)) > c.arc + 0.1) continue;
      if (segBlockedBySolids(from.x, from.z, p.pos.x, p.pos.z)) continue;
      strike(e, p, blow(e) * c.dmg, from);
    }
    return false;
  },
  // THE ROCKET off the jetpack: up, over, and down in the ring
  rocket(e, M, c, dt, hero, tx, tz){
    turn(e, tx, tz, 7, dt);
    if (M.t < M.wind) return false;
    const hp = hero.pos, v = hero.vel, p = e.group.position;
    const x = hp.x + (v ? v.x * c.lead : 0), z = hp.z + (v ? v.z * c.lead : 0);
    const fly = c.fly * diffTellMul();
    tellFx('area', V3(x, 0, z), c.r, fly);
    show(e, 'rocket', 2, [r2(x), r2(z), fly, c.r, 1]);
    landing.push({ e, x, z, t: fly, r: c.r, dmg: blow(e) * c.dmg });
    burst(V3(p.x, p.y + 2, p.z), 0x9a9a9a, 6, 3, 2, 1);
    return true;
  },
};
export function updateGear(e, dt, hero, tx, tz){
  const M = e.gm, g = e.group, u = g.userData;
  if (!M || !hero || hero.down){ endGear(e, 0.3); return; }
  M.t += dt;
  const k = clamp(M.t / M.wind, 0, 1), gun = M.id === 'shot' || M.id === 'burst' || M.id === 'spray';
  // it glows as anything about to hurt you does; the lean of somebody behind a gun, or loading up to throw
  u.bodyMat.emissive.setHex(M.id === 'det' || M.id === 'rocket' ? TELLS.area.accent : 0xff2a18); u.bodyMat.emissiveIntensity = M.t < M.wind ? 0.25 + k * k * 1.2 : 0.3;
  g.rotation.x = dampToward(g.rotation.x, gun || M.id === 'flame' ? 0.06 : M.id === 'rocket' ? 0.3 : -0.12, dt, 10);
  if (u.staff){   // the long gun shouldered, or the spear drawn upright out of the way
    const lvl = M.id === 'shot';
    const dy = lvl && M.aim ? Math.atan2(M.aim.y - (g.position.y + 1.5 * g.scale.y), Math.max(1, Math.hypot(M.aim.x - g.position.x, M.aim.z - g.position.z))) : 0;
    u.staff.rotation.x = dampToward(u.staff.rotation.x, lvl ? PI / 2 - dy : 0.15, dt, 13); u.staff.rotation.z = dampToward(u.staff.rotation.z, lvl ? 0 : -0.25, dt, 13);
  } else if (u.weaponArm){
    const up = M.id === 'burst' ? -1.42 : M.id === 'det' ? (M.t < M.wind ? -2.7 : -0.6) : -0.5;
    u.weaponArm.rotation.x = dampToward(u.weaponArm.rotation.x, up, dt, 14); u.weaponArm.rotation.z = dampToward(u.weaponArm.rotation.z, M.id === 'burst' ? -0.06 : 0.1, dt, 14);
  }
  if (e.state !== 'gear' || !RUN[M.id](e, M, M.c, dt, hero, tx, tz) || e.state !== 'gear') return;   // (a bolt batted straight back can knock it out of it)
  if (e.dead) return;
  if (M.id === 'det' && u.weaponArm) u.weaponArm.rotation.x = 0.4;   // the arm follows through
  endGear(e, M.rest ?? M.c.rest);
}

/* ---------------- a rocket on its way down (the host's; where it lands is the same place on both screens) ---------------- */
const landing = [];
let landedAt = 0;
function tickLanding(){
  if (G.gt === landedAt) return;   // (once a frame, whoever asks)
  const dt = clamp(G.gt - landedAt, 0, 0.1); landedAt = G.gt;
  for (let i = landing.length - 1; i >= 0; i--){
    const L = landing[i];
    if ((L.t -= dt) > 0) continue;
    landing.splice(i, 1);
    for (const p of players){
      if (!p.here || p.down || Math.hypot(p.pos.x - L.x, p.pos.z - L.z) > L.r || p.pos.y > 1.6 && p.local || p.local && dashSafe()) continue;
      strike(L.e, p, L.dmg, V3(L.x, 0.4, L.z), { blast: true, unblockable: true });
    }
  }
  for (let i = rockets.length - 1; i >= 0; i--) if (!fallRocket(rockets[i], dt)) rockets.splice(i, 1);
}
const rockets = [];
let rocketGeo = null, rocketMat = null, plume = null, plumeMat = null;
function fly(e, [x, z, dur, r]){
  if (!rocketGeo){
    rocketGeo = new THREE.CylinderGeometry(0.03, 0.08, 0.5, 8).rotateX(PI / 2); rocketMat = new THREE.MeshStandardMaterial({ color: 0x6a6e76, metalness: 0.7, roughness: 0.4 });
    plume = new THREE.ConeGeometry(0.1, 0.5, 6).rotateX(-PI / 2).translate(0, 0, -0.45); plumeMat = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  const p = e.group.position, m = new THREE.Mesh(rocketGeo, rocketMat);
  m.add(new THREE.Mesh(plume, plumeMat)); m.position.set(p.x, p.y + 2.1, p.z); scene.add(m);
  rockets.push({ m, a: m.position.clone(), b: V3(x, 0.2, z), t: 0, dur, r });
  S.rocket(p);
}
function fallRocket(R, dt){
  R.t += dt;
  const k = Math.min(1, R.t / R.dur);
  _b.copy(R.m.position);
  R.m.position.lerpVectors(R.a, R.b, k); R.m.position.y += 4.2 * 4 * k * (1 - k);
  _a.subVectors(R.m.position, _b); if (_a.lengthSq() > 1e-6) R.m.lookAt(_a.add(R.m.position));
  if (Math.random() < 0.7) burst(_b, 0x7a7a7a, 1, 1, 0.5, 0.7);
  if (k < 1) return true;
  scene.remove(R.m);
  spawnGroundShock(V3(R.b.x, 0.1, R.b.z), TELLS.area.color, R.r, 0.4, 0.95);
  burst(V3(R.b.x, 0.6, R.b.z), 0xff8a2a, 14, 9, 6, 0.9); burst(V3(R.b.x, 0.8, R.b.z), 0x3a3a3a, 8, 4, 4, 1.4);
  S.boom(V3(R.b.x, 0.5, R.b.z), 0.6); G.shake = Math.max(G.shake, 0.25);
  return false;
}

/* ---------------- the pictures ---------------- */
let coneGeo = null, coneMat = null, fanGeo = null, fanMat = null;
function fireOf(e, c){
  if (e.gearFire) return e.gearFire;
  if (!coneGeo){
    coneGeo = new THREE.ConeGeometry(Math.tan(c.arc) * c.range * 0.8, c.range, 24, 1, true).rotateX(-PI / 2).translate(0, 0, c.range / 2);
    fanGeo = new THREE.CircleGeometry(c.range, 18, -PI / 2 - c.arc, c.arc * 2).rotateX(-PI / 2);
    coneMat = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    fanMat = new THREE.MeshBasicMaterial({ color: TELLS.dodge.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  const F = e.gearFire = { cone: new THREE.Mesh(coneGeo, coneMat), fan: new THREE.Mesh(fanGeo, fanMat) };
  F.cone.frustumCulled = false; F.fan.renderOrder = 4; scene.add(F.cone, F.fan);
  return F;
}
function dropFire(e){ if (e.gearFire){ scene.remove(e.gearFire.cone, e.gearFire.fan); e.gearFire = null; } }
function dropCord(e){ if (e.gearCord){ e.gearCord.L.dispose(); e.gearCord = null; } }
export function cleanupGear(e){ dropFire(e); dropCord(e); e.gv = null; e.gm = null; }
function jetsOn(e, dt, k = 1){
  const p = e.group.position, y = e.group.rotation.y;
  for (const s of [-1, 1]) if (Math.random() < dt * 45 * k) burst(V3(p.x - Math.sin(y) * 0.3 + Math.cos(y) * 0.14 * s, p.y + 1.15, p.z - Math.cos(y) * 0.3 - Math.sin(y) * 0.14 * s), Math.random() < 0.5 ? 0xffb050 : 0xffe0a0, 1, 1.2, -4, 0.55);
}
// every frame, on both screens
export function gearFrame(e, dt){
  if (landing.length || rockets.length) tickLanding(); else landedAt = G.gt;
  const K = kitOfFoe(e);
  if (!K) return;
  if (e.state !== 'gear' && !e.net && e.gm){   // done with it, or knocked out of it
    const { id } = e.gm; e.gm = null; show(e, id, 0); e.group.userData.bodyMat.emissiveIntensity = 0;
  }
  const V = e.gv, g = e.group, p = g.position;
  if (V){ V.t += dt; V.at += dt; if (e.dead || V.at > 4) e.gv = null; }   // (4 s: a guest who never heard the end of it)
  // the jets under a lunge: she comes at you a hand's breadth off the floor (enemies/tactics.js runs the lunge itself)
  if (K.jets && !e.dead){
    if (e.state === 'lunge'){ if (!e.gearJet) S.jetIgnite(); e.gearJet = true; jetsOn(e, dt, 2); if (!e.net) e.flipY = dampToward(e.flipY || 0, 0.45, dt, 18); e.legMode = 'air'; }
    else if (e.gearJet){ e.gearJet = false; e.legMode = null; if (!e.net) e.flipY = 0; }
    else if (e.state === 'lungewind') jetsOn(e, dt, 0.7);
  }
  if (V && V.id === 'flame' && e.gv){
    const c = K.moves.flame, F = fireOf(e, c), on = V.on > 1, y = g.rotation.y, tip = at(e, 'flameTip', _a, 1.3);
    F.cone.position.set(tip.x, Math.max(p.y + 0.9, tip.y - 0.1), tip.z); F.cone.rotation.set(0.1, y, 0);
    const k = on ? clamp(V.at / 0.2, 0, 1) : 0;
    F.cone.scale.set(0.8 + Math.random() * 0.3, 0.8 + Math.random() * 0.3, Math.max(0.01, k)); coneMat.opacity = k * (0.1 + Math.random() * 0.08); F.cone.visible = on;
    F.fan.position.set(p.x, p.y + 0.07, p.z); F.fan.rotation.y = y; fanMat.opacity = on ? 0.3 : 0.1 + 0.3 * clamp(V.t / c.wind, 0, 1);
    if (on) for (let i = 0; i < 6; i++){ const d = Math.random() * c.range * 0.9 * k, a = y + rand(-1, 1) * c.arc * 0.7; burst(V3(tip.x + Math.sin(a) * d, tip.y - 0.1, tip.z + Math.cos(a) * d), [0xffd24a, 0xff7a1a, 0x4a3a34][i % 3], 1, 1.6, 1.6, 0.5 + d * 0.14); }
  } else dropFire(e);
  cordFrame(e, V && V.id === 'cord' && e.gv ? V : null, dt);
}
function cordFrame(e, V, dt){
  if (V && V.on === 2 && !e.gearCord) e.gearCord = { L: rope({ n: 16, r: 0.018, color: 0x8a8f98 }), far: 0, back: 0 };
  const C = e.gearCord;
  if (!C) return;
  const a = at(e, 'handL', _a);
  if (V && V.on === 2){ const [dx, dz, sp, most] = V.x; C.far = Math.min(most, C.far + sp * dt); C.end = (C.end || V3()).set(a.x + dx * C.far, a.y, a.z + dz * C.far); }
  else { C.back += dt * 3.2; if (C.back >= 1 || e.dead){ dropCord(e); return; } if (C.end) C.end.lerp(a, Math.min(1, C.back * 0.35)); }   // (reeled back in, and whoever is on it with it)
  if (C.end) C.L.lay(a, C.end);
}

/* ---------------- the arm that aims: the left one comes up off whatever it was doing (after enemies/upper.js) ---------------- */
// [how far the shoulder lifts, the elbow's bend], for what is in that hand or on that wrist
const RAISE = { cord: [-1.5, -0.05], flame: [-1.45, -0.1], burst: [-1.42, -0.12], spray: [-0.5, -1.0] };
export function gearArms(e, dt){
  const u = e.group.userData, sh = u.offArm;
  if (!sh || !kitOfFoe(e)) return;
  const R = e.gv && !(e.gv.id === 'cord' && e.gv.on > 2) ? RAISE[e.gv.id] : e.gunsUp ? RAISE.burst : null;
  if (R) e.armTo = R;
  e.gunsUp = false;
  const k = e.armK = dampToward(e.armK || 0, R && !e.dead ? 1 : 0, dt, R ? 14 : 9);
  if (k < 0.01 || !e.armTo) return;
  sh.quaternion.slerp(_q.setFromEuler(_e.set(e.armTo[0], 0, -0.04)), k);
  const el = u.elbowL || u['fore:offArm'];
  if (el){ if (el.userData.rest0 == null) el.userData.rest0 = el.rotation.x; el.rotation.x = (u.elbowL ? el.rotation.x : el.userData.rest0) * (1 - k) + e.armTo[1] * k; }
  if (u.elbowL && u.handL) u.handL.quaternion.slerp(_q.identity(), k);
}
// both guns up for this frame, from code that moves her itself (game/twists/tag.js)
export function gunsUp(e, dt){
  const u = e.group.userData;
  if (!u.muzzleL || !u.weaponArm) return;
  e.gunsUp = true; u.weaponArm.rotation.x = dampToward(u.weaponArm.rotation.x, -1.3, dt, 10); u.weaponArm.rotation.z = dampToward(u.weaponArm.rotation.z, -0.05, dt, 10);
}
