// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* RAIDERS: foes on speeders in open country (data/raiders.js has every number). Each is one of the game's own foes with a speeder under him
   (e.raid), so whatever a hero can do to a foe on foot he can do to one of these; riding, he does this instead of walking about
   (enemies/ai.js calls raiderStep first). Killed, his speeder goes on without him and blows up. Only thrown (a push, a pull, a hard enough
   blow), he gets up again and fights on foot. They leave trails as you do (fx/trails.js).
   Two players: the host rides them, and a guest is sent where they are; each screen judges its own hero in the way of one. */

import * as THREE from 'three';
import { G, player, shared, enemies } from '../state.js';
import { RAIDER as LAND } from '../data/raiders.js';
import { SEA_RAIDER } from '../data/sea-ride.js';
import { afloat, rideSolids, rideY } from './water.js';
import { FREE } from '../data/free-ride.js';
import { DRIVE } from '../data/speeder.js';
import { D } from './state.js';
import { freeOn } from './free.js';
import { makeBike } from './bikes.js';
import { seatFoe } from './riders.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { damageEnemy } from '../enemies/damage.js';
import { fireAt } from '../enemies/fire.js';
import { heroFor } from '../enemies/targets.js';
import { hurtPlayer } from '../player/damage.js';
import { playerPos } from '../player/helpers.js';
import { collideSolids, groundAt, segBlockedBySolids } from '../world/collision.js';
import { layTrail as cut, breakTrail } from '../fx/trails.js';
import { layWake } from '../fx/wake.js';
import { clamp, rand, V3, wrapAngle } from '../utils.js';
import { burst } from '../fx/particles.js';
import { explosion } from '../fx/ink.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { tellFx } from '../fx/tells.js';
import { S } from '../audio/sfx.js';
import { sendSkiff, handStep, updateSkiffs, handSaid, handHeard, handPuppet } from './war-skiff.js';

const ROLES = ['gun', 'ram', 'boss'], wrecks = [], _b = { x: 0, y: 0, z: 0 }, _v = new THREE.Vector3(), r2 = n => Math.round(n * 100) / 100;
const OFF = { ragdoll: 1, knockdown: 1, grasped: 1, fade: 1, getup: 1, yield: 1, spared: 1, held: 1 };
let RAIDER = LAND; const tune = () => { RAIDER = afloat() ? SEA_RAIDER : LAND; }, lift = () => afloat() ? 0 : DRIVE.hover;
const layTrail = (who, x, y, z, k, R) => { if (!RAIDER.sea) cut(who, x, y, z, k); else if (y - rideY(x, z) < 0.3) layWake(who, x, z, R.yaw, Math.hypot(R.vx, R.vz), 1.4); };
export const raiding = e => !!(e && e.raid && !e.dead);

/* ---------- getting on ---------- */
function mount(e, role, x, z, yaw){
  tune();
  const K = RAIDER[role], R = e.raid = { role, b: makeBike(K.bike), who: 'raid' + e.nid, x, y: rideY(x, z, 6), z, yaw, vx: Math.sin(yaw) * 20, vz: Math.cos(yaw) * 20, vy: 0, roll: 0, t: rand(0, 9), cd: rand(1, 2.4), side: Math.random() < 0.5 ? -1 : 1,
    tell: 0, striking: false, hit: 0, touched: 0, left: 0, gapT: 0, bored: 0, away: false };
  shared.arenaGroup.add(R.b.g); e.group.rotation.order = 'YXZ'; e.home = null; e.wayBusy = false;
  e.state = 'chase'; e.st = 0; place(e, R, 0, null); return e;
}
/* one of them, at (x, z), as whichever troops this arena sends. role: gun, ram or boss */
export function sendRaider(role, x, z, yaw){
  tune(); spawnEnemy(RAIDER[role].type, V3(x, 0, z), { plain: true, quiet: true });
  return mount(enemies[enemies.length - 1], role, x, z, yaw);
}
/* a band of them, from [x, z], riding toward (tx, tz) */
export function sendRaid(roles, x, z, tx, tz){
  const yaw = Math.atan2(tx - x, tz - z);
  return roles.flatMap((r, i) => { const o = (i - (roles.length - 1) / 2) * 4.5, b = -Math.abs(o) * 0.6; const X = x + Math.cos(yaw) * o * (roles.includes('skiff') ? 2 : 1) + Math.sin(yaw) * b, Z = z - Math.sin(yaw) * o * (roles.includes('skiff') ? 2 : 1) + Math.cos(yaw) * b; return r === 'skiff' ? sendSkiff(X, Z, yaw) : sendRaider(r, X, Z, yaw); });
}
const busyNow = () => enemies.reduce((n, o) => n + (raiding(o) && (o.raid.tell || o.raid.striking || o.raid.left > 0) ? 1 : 0), 0);
const paceOf = h => h.local ? freeOn() ? { x: D.free.vx, z: D.free.vz } : { x: player.moveVel.x + player.vel.x, z: player.moveVel.z + player.vel.z } : h.vel || { x: 0, z: 0 };

/* ---------- one of them, one frame ---------- */
export function raiderStep(e, dt){
  const R = e.raid; if (R.deck) return handStep(e, dt);   // (one of a skiff's crew: war-skiff.js)
  if (e.dead || e.converted || OFF[e.state]){ thrown(e); return false; }
  R.t += dt; R.cd -= dt; if (e.flinch > 0) e.flinch -= dt; if (e.stunT > 0){ e.stunT -= dt; R.cd = Math.max(R.cd, 0.4); }
  // what a blow would have moved him on foot throws his speeder about instead
  if (e.nudge){ R.vx += e.nudge.x * 7; R.vz += e.nudge.z * 7; e.nudge = null; }
  if (e.skid){ R.vx += e.skid.x * 1.5; R.vz += e.skid.z * 1.5; e.skid = null; }
  if (e.hr){ R.roll += clamp(e.hr.vz * 0.012, -0.2, 0.2); e.hr.x = e.hr.z = e.hr.y = e.hr.vx = e.hr.vz = e.hr.vy = 0; }
  const K = RAIDER[R.role], hero = heroFor(e), hp = hero.pos, hv = paceOf(hero), frozen = e.state === 'stasis' || e.dummy || e.aiHold;
  if (frozen && e.state === 'stasis' && e.st <= 0) e.state = 'chase';
  if ((e.state === 'stagger' || e.state === 'recover') && e.st <= 0) e.state = 'chase';
  if (e.state === 'stagger' || frozen){ R.tell = 0; R.striking = false; R.left = 0; R.cd = Math.max(R.cd, 0.6); }
  let tx = hp.x, tz = hp.z;
  // you are in among the houses: they hold off at the edge of town, and after a while go home
  const T = RAIDER.town, inTown = Math.max(Math.abs(tx), Math.abs(tz)) < T && shared.arenaLevel.layout === 'zoOrvane';
  if (inTown){ const l = Math.max(Math.abs(R.x), Math.abs(R.z), 1), k = (T + 26) / l; tx = R.x * k; tz = R.z * k; if (!e.zq && (R.bored += dt) > RAIDER.bored) R.away = true; } else R.bored = 0;
  const dx = tx - R.x, dz = tz - R.z, d = Math.hypot(dx, dz) || 0.01, ux = dx / d, uz = dz / d, going = Math.hypot(hv.x, hv.z), go = going > RAIDER.fast && !inTown;
  let wx, wz, ease = RAIDER.ease;
  if (R.striking){
    const s = Math.sign(wrapAngle(Math.atan2(ux, uz) - R.line)); if (R.dist > K.past) R.line += s * Math.min(K.turn * dt, Math.abs(wrapAngle(Math.atan2(ux, uz) - R.line)));   // (he can bend his line a little, and no more)
    wx = Math.sin(R.line) * K.v; wz = Math.cos(R.line) * K.v; ease = 7; R.dist -= Math.hypot(R.vx, R.vz) * dt; touch(e);
    if (R.dist <= 0 || (R.strikeT -= dt) <= 0){ R.striking = false; R.cd = rand(...K.rest); }
  } else if (R.away){ wx = -ux * RAIDER.top * 0.8; wz = -uz * RAIDER.top * 0.8; }
  else if (R.tell && R.role === 'ram'){   // turned in on you, all but stood still, his lamp up
    wx = hv.x + ux * 3; wz = hv.z + uz * 3; ease = 4;
    if ((R.wait -= dt) <= 0){ const lead = Math.min(1, d / K.v) * 0.75; R.line = Math.atan2(hp.x + hv.x * lead - R.x, hp.z + hv.z * lead - R.z); R.dist = d + K.past; R.strikeT = 2.4; R.tell = 0; R.striking = true; R.hit++; S.whoosh(e.group.position, true, true); }
  } else if (frozen){ wx = wz = 0; }
  else if (go && d < 90){   // beside you, and a little ahead
    const fx = hv.x / going, fz = hv.z / going, sd = (K.side || 14) * R.side, a = K.ahead ?? 4; wx = hv.x + (hp.x + fz * sd + fx * a - R.x) * 1.1; wz = hv.z + (hp.z - fx * sd + fz * a - R.z) * 1.1;
  } else if (d > (K.ring + 22)){ wx = ux * RAIDER.top; wz = uz * RAIDER.top; }
  else { const s = R.side, r = clamp((d - K.ring) * 0.09, -1, 1), v = RAIDER.circle; wx = (uz * s * (1 - Math.abs(r) * 0.6) + ux * r) * v; wz = (-ux * s * (1 - Math.abs(r) * 0.6) + uz * r) * v; }
  // room between them
  for (const o of enemies) if (o !== e && raiding(o) && !(o.raid.deck && o.raid.spot)){ const ox = R.x - o.raid.x, oz = R.z - o.raid.z, q = Math.hypot(ox, oz); if (q < 4.5 && q > 0.01){ wx += ox / q * (4.5 - q) * 5; wz += oz / q * (4.5 - q) * 5; } }
  const w = Math.hypot(wx, wz), top = R.striking ? K.v : go ? Math.max(RAIDER.top, going + 5) : RAIDER.top; if (w > top){ wx *= top / w; wz *= top / w; }
  // rock ahead: round it, whichever side is clear
  if (!R.striking && w > 6){
    const l = Math.max(9, Math.min(w, top) * RAIDER.look), a = Math.atan2(wx, wz), hit = o => segBlockedBySolids(R.x, R.z, R.x + Math.sin(a + o) * l, R.z + Math.cos(a + o) * l);
    if (hit(0)){ const o = [0.4, -0.4, 0.8, -0.8, 1.3, -1.3].sort((p, q) => Math.abs(p - (R.turned || 0)) - Math.abs(q - (R.turned || 0))).find(q => !hit(q)); if (o != null){ R.turned = o; const v = Math.min(w, top) * 0.85; wx = Math.sin(a + o) * v; wz = Math.cos(a + o) * v; ease = 5; } } else R.turned = 0;
  }
  const k = 1 - Math.exp(-ease * dt); R.vx += (wx - R.vx) * k; R.vz += (wz - R.vz) * k;
  if (!move(e, R, dt)){ damageEnemy(e, 9999, V3(-R.vx, 2, -R.vz).normalize(), 12, true); if (e.raid) thrown(e, true); return false; }
  // and what he does to you
  const p = inTown || R.away || e.stunT > 0 || e.state !== 'chase' && e.state !== 'windup' && e.state !== 'strike' ? null : hp;
  if (R.role === 'ram'){ if (p && !R.tell && !R.striking && R.cd <= 0 && d > K.band[0] && d < K.band[1] && busyNow() < RAIDER.busy && !segBlockedBySolids(R.x, R.z, hp.x + ux * K.past, hp.z + uz * K.past)){   // (he likes a clear run past you. Put a rock there while he is winding up, and he finds it)
    R.tell = 1; R.wait = K.tell; S.pin(e.group.position); tellFx('dodge', hp, 3, K.tell); } }
  else shoot(e, R, K, p, d, dt);
  place(e, R, dt, R.away ? null : hp, R.tell && R.role === 'ram' ? Math.atan2(ux, uz) : null);
  layTrail(R.who, R.x, R.y, R.z, clamp(Math.hypot(R.vx, R.vz) / 14, 0.25, 0.8), R);
  return true;
}
function shoot(e, R, K, hp, d, dt){
  if (!hp){ R.left = 0; R.tell = 0; return; }
  if (R.left > 0){ if ((R.gapT -= dt) <= 0){ R.left--; R.gapT = K.gap; fireAt(e, hp, K.spread, false, K.dmg); if (!R.left){ R.cd = rand(...K.rest); R.tell = 0; } } return; }
  if (R.tell){ if (Math.random() < dt * 24) burst(_v.set(e.group.position.x, e.group.position.y + 1.5, e.group.position.z), 0xff6a3a, 1, 1, 1, 0.5); if ((R.wait -= dt) <= 0){ R.left = K.burst; R.gapT = 0; } return; }
  if (R.cd <= 0 && d < K.from && busyNow() < RAIDER.busy && !segBlockedBySolids(R.x, R.z, hp.x, hp.z)){ R.tell = 1; R.wait = K.tell; S.pin(e.group.position); }
}
/* over the ground, a short step at a time. False: into a rock, and that was that */
function move(e, R, dt){
  const n = Math.max(1, Math.ceil(Math.hypot(R.vx, R.vz) * dt / 0.8)), h = dt / n, H = shared.arenaHalf - 4, HZ = shared.arenaHalfZ - 4;
  for (let i = 0; i < n; i++){
    _b.x = clamp(R.x + R.vx * h, -H, H); _b.y = R.y; _b.z = clamp(R.z + R.vz * h, -HZ, HZ); const x = _b.x, z = _b.z, g = rideSolids(_b, RAIDER.sea ? 1.3 : FREE.r, RAIDER.sea ? 0.3 : FREE.step, R.x, R.z), px = _b.x - x, pz = _b.z - z, d = Math.hypot(px, pz);
    if (d > 1e-4){
      const nx = px / d, nz = pz / d, into = -(R.vx * nx + R.vz * nz), s = Math.sign(R.vx * -nz + R.vz * nx) || 1;
      if (into > RAIDER.wreck && R.striking) return false;   // (only one who has thrown himself at you: the rest see it coming)
      if (into > 0){ R.vx += nx * into - nz * s * into * 0.8; R.vz += nz * into + nx * s * into * 0.8; R.striking = false; }
    }
    R.x = _b.x; R.z = _b.z; R.vy -= FREE.g * h; R.y += R.vy * h; if (R.y <= g){ R.vy = 0; R.y = g; }
  }
  return true;
}
/* his speeder and you, on the screen whose hero it is */
function touch(e){
  const R = e.raid, K = RAIDER.ram, p = playerPos(), dx = p.x - R.x, dz = p.z - R.z; if (R.touched === R.hit || Math.hypot(dx, dz) > K.r) return;
  if (p.y - R.y > 1.1) return;   // over the top of him
  R.touched = R.hit; const v = Math.hypot(R.vx, R.vz) || 1, nx = R.vz / v, nz = -R.vx / v, s = Math.sign(dx * nx + dz * nz) || 1, at = V3((p.x + R.x) / 2, 1.1, (p.z + R.z) / 2);
  const r = hurtPlayer(K.dmg, e.group.position, false, true, false, { by: e });
  if (r === 'parried' || r === 'blocked'){ spawnHitSpark(at, 0xffe0a0, 1.6); if (!e.net) damageEnemy(e, 30, V3(-nx * s, 0.4, -nz * s), 14); return; }   // (into a blade that was ready for him)
  if (r === 'none') return;
  S.heavy(); G.shake = Math.max(G.shake, 0.5); spawnHitSpark(at, 0xffc080, 1.5);
  if (freeOn()){ D.free.vx += nx * s * K.shove; D.free.vz += nz * s * K.shove; } else { player.vel.x += nx * s * K.shove * 0.7; player.vel.z += nz * s * K.shove * 0.7; }
}

/* ---------- where he is, and how he sits ---------- */
function place(e, R, dt, tgt, face = null){
  const v = Math.hypot(R.vx, R.vz), to = face ?? (v > 2 ? Math.atan2(R.vx, R.vz) : R.yaw), off = wrapAngle(to - R.yaw), turn = off * (1 - Math.exp(-RAIDER.yaw * dt)), b = R.b;
  R.yaw = wrapAngle(R.yaw + turn); if (dt > 0) R.roll += (clamp(-turn / dt * 0.4, -0.7, 0.7) * clamp(v / 16, 0, 1) - R.roll) * (1 - Math.exp(-7 * dt));
  sit(e, R, dt, tgt, v);
}
// (a boat noses up a sea and down the back of it)
function pitchOf(R, dt){ const s = Math.sin(R.yaw) * 2.4, c = Math.cos(R.yaw) * 2.4; R.pit = (R.pit || 0) + (Math.atan2(rideY(R.x - s, R.z - c) - rideY(R.x + s, R.z + c), 4.8) - (R.pit || 0)) * (1 - Math.exp(-9 * dt)); return R.pit; }
function sit(e, R, dt, tgt, v){
  const b = R.b; b.g.position.set(R.x, R.y + lift() + Math.sin(R.t * 5.1) * DRIVE.bob, R.z); b.g.rotation.set(RAIDER.sea ? pitchOf(R, dt) : -R.vy * 0.02, R.yaw, R.roll); b.step(R.t, R.tell || R.striking ? 1.2 : clamp(0.25 + v / 50, 0.25, 0.9));
  if (R.tell && Math.random() < dt * 20) burst(_v.set(R.x + Math.sin(R.yaw) * 1.6, R.y + 1, R.z + Math.cos(R.yaw) * 1.6), 0xff6a3a, 1, 1, 1, 0.5);
  seatFoe(e, R, b, R.yaw, dt, tgt);
}

/* ---------- off it ---------- */
function thrown(e, now = false){
  const R = e.raid; if (!R) return; e.raid = null; if (R.deck) return; breakTrail(R.who); e.group.position.y = Math.max(R.y, e.group.position.y); if (!e.dead) e.group.rotation.x = e.group.rotation.z = 0;
  e.hr = e.hr || null; wrecks.push({ b: R.b, home: shared.arenaGroup, x: R.x, y: R.y, z: R.z, vx: R.vx, vz: R.vz, vy: rand(3, 5), yaw: R.yaw, roll: R.roll, spin: rand(4, 8) * (Math.random() < 0.5 ? -1 : 1), t: 0, boom: now ? 0.05 : rand(0.6, 1) });
}
/* once a frame (main.js): the speeders with nobody on them */
export function updateRaids(dt){
  tune(); updateSkiffs(dt);
  for (let i = wrecks.length - 1; i >= 0; i--){
    const w = wrecks[i]; if (w.home !== shared.arenaGroup){ w.b.drop(); wrecks.splice(i, 1); continue; }
    w.t += dt; const f = Math.exp(-0.9 * dt); w.vx *= f; w.vz *= f; w.x += w.vx * dt; w.z += w.vz * dt; w.vy -= 20 * dt; w.y += w.vy * dt; const g = rideY(w.x, w.z, w.y + 1);
    if (w.y < g){ w.y = g; w.vy = Math.abs(w.vy) * (RAIDER.sea ? 0.2 : 0.42); burst(w.b.g.position, RAIDER.sea ? 0xe6eeee : 0xffb060, 3, 5, 3, 0.6); }
    w.roll += w.spin * dt; w.b.g.position.set(w.x, w.y + (RAIDER.sea ? 0 : 0.45), w.z); w.b.g.rotation.set(-w.t * 1.6, w.yaw, w.roll); if (Math.random() < dt * 30) burst(w.b.g.position, 0x3a3436, 1, 1, 2, 1.4);
    if (w.t < w.boom) continue;
    const p = V3(w.x, w.y + 0.6, w.z), q = playerPos(); explosion(p, 3, false); S.boom(p, 0.75); burst(p, 0xff9a40, 12, 9, 6, 1.1); G.shake = Math.max(G.shake, clamp(0.5 - Math.hypot(q.x - p.x, q.z - p.z) * 0.015, 0, 0.45));
    w.b.drop(); wrecks.splice(i, 1);
  }
}

/* ---------- two players ---------- */
export const raidSaid = e => { const R = e.raid; return R && R.deck ? handSaid(e) : R ? [ROLES.indexOf(R.role), r2(R.x), r2(R.y), r2(R.z), r2(R.yaw), r2(R.roll), R.tell ? 1 : 0, R.striking ? 1 : 0, R.hit] : 0; };
export function raidHeard(e, r){
  if (!r){ if (e.raid) thrown(e); return; }
  if (e.dead) return; if (r[0] === 3) return handHeard(e, r); if (!e.raid){ mount(e, ROLES[r[0]], r[1], r[3], r[4]); e.raid.touched = r[8]; }
  const R = e.raid; R.want = r; R.tell = r[6]; R.striking = !!r[7]; R.hit = r[8];
}
// net/foes.js, for each of them, each frame: true when he is riding
export function raidPuppet(e, dt){
  if (e.raid.deck) return handPuppet(e, dt);
  const R = e.raid, w = R.want; if (e.dead){ thrown(e); return false; } if (!w) return true;
  R.t += dt; const k = 1 - Math.exp(-14 * dt), x = R.x, z = R.z; R.x += (w[1] - R.x) * k; R.y += (w[2] - R.y) * k; R.z += (w[3] - R.z) * k; R.yaw = wrapAngle(R.yaw + wrapAngle(w[4] - R.yaw) * k); R.roll += (w[5] - R.roll) * k;
  if (dt > 0){ R.vx += ((R.x - x) / dt - R.vx) * k; R.vz += ((R.z - z) / dt - R.vz) * k; }
  if (R.striking) touch(e);
  const h = heroFor(e); sit(e, R, dt, h && h.pos, Math.hypot(R.vx, R.vz)); layTrail(R.who, R.x, R.y, R.z, clamp(Math.hypot(R.vx, R.vz) / 14, 0.25, 0.8), R); return true;
}
