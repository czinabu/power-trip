// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAR SKIFF OVER OPEN GROUND (data/raiders.js WARSKIFF has every number; the chase's keeps to its road, speeder/skiff.js). Each man on it
   is one of the game's own foes (e.raid, role 'hand', with the skiff as his `deck`), so whatever finishes a foe takes a gun off it: shoot
   them, send their bolts back, pull them off, or throw your speeder into its side. With nobody left aboard it goes down.
     A FLEET is skiffs with a `route`: they run down a trail one after another, and out onto the thin salt after whoever is there
     (game/salt-crust.js). Their wheelmen hang on till then.
   Two players: the host flies them; a guest is told where with each man aboard, and puts the skiff under them. */

import * as THREE from 'three';
import { G, player, shared, enemies } from '../state.js';
import { WARSKIFF, RAIDER as LAND } from '../data/raiders.js';
import { SEA_RAIDER, SEA_RIDE, SEA_SKIFF } from '../data/sea-ride.js';
import { afloat, rideSolids, rideY } from './water.js';
import { FREE } from '../data/free-ride.js';
import { DRIVE } from '../data/speeder.js';
import { D, riding } from './state.js';
import { makeBike } from './bikes.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { damageEnemy } from '../enemies/damage.js';
import { fireAt } from '../enemies/fire.js';
import { heroFor } from '../enemies/targets.js';
import { updateUpper } from '../enemies/upper.js';
import { hurtPlayer } from '../player/damage.js';
import { playerPos } from '../player/helpers.js';
import { heroesHere } from '../player/players.js';
import { collideSolids, groundAt, segBlockedBySolids } from '../world/collision.js';
import { layTrail, breakTrail } from '../fx/trails.js';
import { layWake } from '../fx/wake.js';
import { clamp, rand, V3, wrapAngle } from '../utils.js';
import { burst } from '../fx/particles.js';
import { explosion, groundRing } from '../fx/ink.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { S } from '../audio/sfx.js';

const decks = new Map(), _b = { x: 0, y: 0, z: 0 }, _v = new THREE.Vector3(), r2 = n => Math.round(n * 100) / 100;
const OFF = { ragdoll: 1, knockdown: 1, grasped: 1, fade: 1, getup: 1, yield: 1, spared: 1, held: 1 };
let ids = 0, K = WARSKIFF, RAIDER = LAND; const tune = () => { const w = afloat(); K = w ? SEA_SKIFF : WARSKIFF; RAIDER = w ? SEA_RAIDER : LAND; };   // (on Vell it is a patrol boat)
function newDeck(id, x, z, yaw, net = false){
  tune();
  const W = { id, net, b: makeBike(K.bike || 'skiff'), home: shared.arenaGroup, x, y: rideY(x, z, 6), z, yaw, vx: Math.sin(yaw) * 15, vz: Math.cos(yaw) * 15, vy: 0, roll: 0, rock: 0, side: Math.random() < 0.5 ? -1 : 1, t: rand(0, 9),
    crew: [], gunT: rand(3, 5), shot: null, shots: 0, route: null, at: 0, gone: false, sunk: false, fall: 0, boom: 0, k: 0, who: 'skiff' + id, away: false, bored: 0, bumped: 0 };
  shared.arenaGroup.add(W.b.g); decks.set(id, W); show(W, 0); return W;
}
function aboard(e, W, i){
  e.raid = { role: 'hand', deck: W, spot: i, b: null, who: W.who, x: W.x, y: W.y, z: W.z, yaw: W.yaw, vx: 0, vz: 0, cd: rand(0.8, 3), tell: 0, left: 0, gapT: 0, wait: 0, hit: 0, touched: 0, striking: false, get away(){ return W.away; } };
  e.group.rotation.order = 'YXZ'; e.home = null; e.wayBusy = false; e.state = 'chase'; e.st = 0; W.crew.push(e); stand(e, W, 0, null); return e;
}
/* one of them, at (x, z). Gives back its men. route: a trail to run down, as one of a fleet */
export function sendSkiff(x, z, yaw, { route = null, men = WARSKIFF.crew.length } = {}){
  const W = newDeck(++ids, x, z, yaw), out = []; W.route = route;
  for (let i = 0; i < men; i++){
    spawnEnemy(i ? 'blaster' : 'officer', V3(x, 0, z), { plain: true, quiet: true, foot: true }); const e = enemies[enemies.length - 1];
    e.hp = e.maxHp = e.maxHp * K.hp * (1 + (heroesHere() - 1) * 0.35); aboard(e, W, i); if (route && !i) e.hpFloor = 1; out.push(e);
  }
  return out;
}
export const deckOf = e => e.raid && e.raid.deck;
export const skiffsUp = () => [...decks.values()].filter(W => !W.gone);
const manned = W => W.crew.filter(e => !e.dead && e.raid && e.raid.deck === W && enemies.includes(e));
const leave = e => { const W = e.raid.deck; e.raid = null; W.crew = W.crew.filter(o => o !== e); };

/* ---------- each man, each frame ---------- */
export function handStep(e, dt){
  const R = e.raid, W = R.deck, wheel = !!e.hpFloor;
  if (e.dead || e.converted || !wheel && OFF[e.state] || W.gone){ if (!e.dead && W.gone){ leave(e); e.hpFloor = 0; damageEnemy(e, 9999, V3(rand(-1, 1), 1, rand(-1, 1)).normalize(), 9, true); } else leave(e); return false; }
  if (wheel && OFF[e.state]) e.state = 'chase';
  if (e.stunT > 0) e.stunT -= dt; if (e.flinch > 0) e.flinch -= dt; e.nudge = e.skid = null; if (e.hr) e.hr.x = e.hr.y = e.hr.z = e.hr.vx = e.hr.vy = e.hr.vz = 0;
  if (['stagger', 'recover', 'stasis'].includes(e.state) && e.st <= 0) e.state = 'chase';
  Object.assign(R, { x: W.x, y: W.y, z: W.z, vx: W.vx, vz: W.vz, yaw: W.yaw }); R.cd -= dt;
  const hero = heroFor(e), hp = hero.pos, d = Math.hypot(hp.x - W.x, hp.z - W.z);
  if (e.state === 'chase' && !e.aiHold && !e.dummy && !(e.stunT > 0) && !W.away && R.spot) shoot(e, R, hp, d, dt); else { R.left = 0; R.tell = 0; }
  stand(e, W, dt, W.away ? null : hp); return true;
}
function shoot(e, R, hp, d, dt){
  if (R.left > 0){ if ((R.gapT -= dt) <= 0){ R.left--; R.gapT = K.gap; fireAt(e, hp, K.spread, false, K.dmg); if (!R.left){ R.cd = rand(...K.rest); R.tell = 0; } } return; }
  if (R.tell){ if (Math.random() < dt * 24) burst(_v.set(e.group.position.x, e.group.position.y + 1.5, e.group.position.z), 0xff6a3a, 1, 1, 1, 0.5); if ((R.wait -= dt) <= 0){ R.left = K.burst; R.gapT = 0; } return; }
  const busy = enemies.reduce((n, o) => n + (o.raid && !o.dead && (o.raid.tell || o.raid.striking || o.raid.left > 0) ? 1 : 0), 0);
  if (R.cd <= 0 && d < K.from && busy < RAIDER.busy && !segBlockedBySolids(R.x, R.z, hp.x, hp.z)){ R.tell = 1; R.wait = K.tell; S.pin(e.group.position); }
}
function stand(e, W, dt, tgt){
  const [x, a] = K.crew[e.raid.spot] || K.crew[0], g = e.group; _v.set(x, K.deck, a).applyEuler(W.b.g.rotation).add(W.b.g.position); g.position.copy(_v);
  const to = tgt && e.raid.spot ? Math.atan2(tgt.x - _v.x, tgt.z - _v.z) : W.yaw; g.rotation.set(0, dt > 0 ? wrapAngle(g.rotation.y + wrapAngle(to - g.rotation.y) * Math.min(1, dt * 7)) : to, W.roll);
  if (dt > 0) updateUpper(e, g, dt, e.raid.spot ? tgt : null, 'on');
}

/* ---------- the skiff itself ---------- */
function fly(W, men, dt){
  const hero = heroFor(men[0]), hp = hero.pos, hv = hero.local ? riding() && D.free ? { x: D.free.vx, z: D.free.vz } : { x: player.moveVel.x + player.vel.x, z: player.moveVel.z + player.vel.z } : hero.vel || { x: 0, z: 0 };
  let wx, wz, top = K.top, ease = K.ease; const T = RAIDER.town, inTown = shared.arenaLevel.layout === 'zoOrvane' && Math.max(Math.abs(hp.x), Math.abs(hp.z)) < T;
  if (W.route){ const [x, z, v] = W.route(W, hp, dt); const d = Math.hypot(x - W.x, z - W.z) || 1; wx = (x - W.x) / d * v; wz = (z - W.z) / d * v; top = v; ease = 2.4; }
  else {
    let tx = hp.x, tz = hp.z; if (inTown){ const l = Math.max(Math.abs(W.x), Math.abs(W.z), 1), k = (T + 32) / l; tx = W.x * k; tz = W.z * k; if ((W.bored += dt) > RAIDER.bored && !men[0].zq) W.away = true; } else W.bored = 0;
    const dx = tx - W.x, dz = tz - W.z, d = Math.hypot(dx, dz) || 0.01, ux = dx / d, uz = dz / d, going = Math.hypot(hv.x, hv.z);
    if (W.away){ wx = -ux * top * 0.8; wz = -uz * top * 0.8; }
    else if (going > RAIDER.fast && !inTown && d < 90){ const fx = hv.x / going, fz = hv.z / going, s = K.side * W.side; wx = hv.x + (hp.x + fz * s + fx * K.ahead - W.x) * 0.9; wz = hv.z + (hp.z - fx * s + fz * K.ahead - W.z) * 0.9; }
    else if (d > K.ring + 24){ wx = ux * top; wz = uz * top; }
    else { const r = clamp((d - K.ring) * 0.09, -1, 1), t = W.side * (1 - Math.abs(r) * 0.6); wx = (uz * t + ux * r) * K.circle; wz = (-ux * t + uz * r) * K.circle; }
    for (const o of decks.values()) if (o !== W && !o.gone){ const ox = W.x - o.x, oz = W.z - o.z, q = Math.hypot(ox, oz); if (q < 13 && q > 0.01){ wx += ox / q * (13 - q) * 3; wz += oz / q * (13 - q) * 3; } }
  }
  const w = Math.hypot(wx, wz); if (w > top){ wx *= top / w; wz *= top / w; }
  // rock ahead: it is wide, so both its sides are looked down
  if (w > 5){ const l = Math.max(14, Math.min(w, top) * 1.3), a = Math.atan2(wx, wz), hit = o => [-K.r, K.r].some(s => { const c = Math.cos(a + o) * s, n = -Math.sin(a + o) * s; return segBlockedBySolids(W.x + c, W.z + n, W.x + c + Math.sin(a + o) * l, W.z + n + Math.cos(a + o) * l); });
    if (hit(0)){ const o = [0.4, -0.4, 0.8, -0.8, 1.3, -1.3].sort((p, q) => Math.abs(p - (W.turned || 0)) - Math.abs(q - (W.turned || 0))).find(q => !hit(q)); if (o != null){ W.turned = o; const v = Math.min(w, top) * 0.8; wx = Math.sin(a + o) * v; wz = Math.cos(a + o) * v; ease = 3; } } else W.turned = 0; }
  const k = 1 - Math.exp(-ease * dt); W.vx += (wx - W.vx) * k; W.vz += (wz - W.vz) * k;
  const n = Math.max(1, Math.ceil(Math.hypot(W.vx, W.vz) * dt / 1)), h = dt / n, H = shared.arenaHalf - 7, HZ = shared.arenaHalfZ - 7;
  for (let i = 0; i < n; i++){
    _b.x = clamp(W.x + W.vx * h, -H, H); _b.y = W.y; _b.z = clamp(W.z + W.vz * h, -HZ, HZ); const x = _b.x, z = _b.z, g = rideSolids(_b, K.r, FREE.step, W.x, W.z), px = _b.x - x, pz = _b.z - z, d = Math.hypot(px, pz);
    if (d > 1e-4){ const nx = px / d, nz = pz / d, into = -(W.vx * nx + W.vz * nz); if (into > 0){ W.vx += nx * into; W.vz += nz * into; } }
    W.x = _b.x; W.z = _b.z; W.vy -= FREE.g * h; W.y += W.vy * h; if (W.y <= g){ W.vy = 0; W.y = g; }
  }
  // the gun on the bow
  const G0 = K.gun, d = Math.hypot(hp.x - W.x, hp.z - W.z);
  if (!W.away && !inTown && !men[0].aiHold && (W.gunT -= dt) <= 0 && d < G0.from && d > 9){ W.gunT = rand(...G0.every); W.shots++; W.aim = [hp.x + hv.x * G0.tell * G0.lead, hp.z + hv.z * G0.tell * G0.lead]; lob(W); }
}
function lob(W){ const [x, z] = W.aim, y = rideY(x, z, 6); W.shot = { x, y, z, t: K.gun.tell }; groundRing(V3(x, y, z), 0xff5a3a, K.gun.r, K.gun.tell, 1, { r0: K.gun.r * 2 }); S.pin(W.b.g.position); }
function shell(W, dt){
  const s = W.shot; if (!s) return; if (s.t > 0.35 && s.t - dt <= 0.35) S.boom(W.b.g.position, 0.6);
  if ((s.t -= dt) > 0){ if (Math.random() < dt * 40) burst(_v.set(s.x + rand(-1, 1) * K.gun.r, s.y + 0.2, s.z + rand(-1, 1) * K.gun.r), 0xff7a4a, 1, 1, 2, 0.5); return; }
  W.shot = null; const p = V3(s.x, s.y + 0.5, s.z), q = playerPos(), d = Math.hypot(q.x - s.x, q.z - s.z); explosion(p, K.gun.r, false); burst(p, 0xc85a3c, 22, 9, 8, 1.3); S.boom(p, 0.9); G.shake = Math.max(G.shake, clamp(0.55 - d * 0.02, 0, 0.5));
  if (d < K.gun.r && q.y - s.y < 2.2) hurtPlayer(K.gun.dmg, p, false, false, false, { blast: true });
}
// hull to hull: it is the heavier, and it rocks (on the screen whose hero it is)
function hull(W){
  const V = D.free; if (!V || !riding() || Math.abs(V.y - W.y) > (afloat() ? 3 : 1.6)) return;
  const s = Math.sin(W.yaw), c = Math.cos(W.yaw), dx = V.x - W.x, dz = V.z - W.z, a = dx * s + dz * c, x = dx * c - dz * s, need = K.half + (afloat() ? SEA_RIDE.r : FREE.r); if (Math.abs(a) > K.long || Math.abs(x) > need) return;
  const side = Math.sign(x) || 1, into = -((V.vx - W.vx) * c - (V.vz - W.vz) * s) * side; V.x += c * side * (need - Math.abs(x)); V.z -= s * side * (need - Math.abs(x));
  if (into > 0){ V.vx += c * side * (into + 3); V.vz -= s * side * (into + 3); }
  if (into < 7 || G.gt - W.bumped < 0.8) return;
  W.bumped = G.gt; W.rock = -side * K.rock; if (!W.net){ W.vx -= c * side * 7; W.vz += s * side * 7; } S.heavy(); G.shake = Math.max(G.shake, 0.5); spawnHitSpark(V3(V.x - c * side, 1.2, V.z + s * side), 0xffd090, 2);
  for (const e of manned(W)){ damageEnemy(e, K.bump, V3(-c * side, 0, s * side), 0, false, false, { launch: false }); if (!e.net && !e.dead){ e.state = 'stagger'; e.st = 1; e.raid.left = e.raid.tell = 0; } }
}
function show(W, dt){
  const v = Math.hypot(W.vx, W.vz), to = v > 2 ? Math.atan2(W.vx, W.vz) : W.yaw, turn = W.net ? 0 : wrapAngle(to - W.yaw) * (1 - Math.exp(-K.yaw * dt)); W.yaw = wrapAngle(W.yaw + turn);
  if (!W.net && dt > 0) W.roll += (clamp(-turn / dt * 0.22, -0.24, 0.24) + W.rock - W.roll) * (1 - Math.exp(-4 * dt)); W.rock *= Math.exp(-2.4 * dt);
  const g = W.b.g; const sea = afloat(); if (sea){ const s = Math.sin(W.yaw) * 5, c = Math.cos(W.yaw) * 5; W.pit = (W.pit || 0) + (Math.atan2(rideY(W.x - s, W.z - c) - rideY(W.x + s, W.z + c), 10) - (W.pit || 0)) * (1 - Math.exp(-6 * dt)); }
  g.position.set(W.x, W.y + (sea ? 0 : DRIVE.hover + 0.35) + Math.sin(W.t * 1.7) * 0.12 - W.fall, W.z); g.rotation.set((W.tip || 0) + (sea ? W.pit : 0), W.yaw, W.roll); W.b.step(W.t, W.gone ? 0.1 : 0.35 + v / 60);
}
/* it goes down: into the red under the salt (`sunk`: game/salt-crust.js holds the hole), or with nobody at the wheel */
export function loseSkiff(W, sunk = false){ if (W.gone) return; W.gone = true; W.sunk = sunk; W.boom = sunk ? 1.1 : 0.2; W.k = 0; W.t0 = 0; W.shot = null; breakTrail(W.who); S.boom(W.b.g.position, 1); }
function lost(W, dt){
  W.t0 += dt; const f = Math.exp(-(W.sunk ? 1.8 : 0.7) * dt); W.vx *= f; W.vz *= f; W.x += W.vx * dt; W.z += W.vz * dt;
  W.fall = W.sunk ? Math.min(15, W.t0 * W.t0 * 5) : Math.min(1.1, W.fall + dt * 0.8); W.tip = Math.min(W.sunk ? 0.9 : 0.14, (W.tip || 0) + dt * (W.sunk ? 0.8 : 0.2)); W.roll += dt * W.side * (W.sunk ? 0.35 : 0.2);
  if ((W.boom -= dt) <= 0 && W.k < 4){ W.k++; W.boom = 0.3; const last = W.k === 4, p = V3(W.x + rand(-1.6, 1.6), W.y + 1.4 - W.fall, W.z + rand(-3, 3)); explosion(p, last ? 6 : 3, last); S.boom(p, last ? 1.3 : 0.8); burst(p, 0xff9a40, 16, 10, 7, 1.2); G.shake = Math.max(G.shake, clamp((last ? 1 : 0.5) - Math.hypot(p.x - playerPos().x, p.z - playerPos().z) * 0.012, 0, 0.9)); if (last && !W.sunk) W.b.body.visible = false; }
  if (W.k >= 4 && W.t0 > 3){ W.b.drop(); decks.delete(W.id); }
}
/* once a frame (speeder/raiders.js updateRaids) */
export function updateSkiffs(dt){
  tune();
  for (const W of [...decks.values()]){
    if (W.home !== shared.arenaGroup){ W.b.drop(); decks.delete(W.id); continue; }
    if (!(dt > 0)) continue; W.t += dt;
    if (W.gone){ lost(W, dt); if (decks.has(W.id)) show(W, dt); continue; }
    const men = manned(W); if (!men.length){ W.none = (W.none || 0) + dt; if (W.none > (W.net ? 0.4 : 0)){ if (W.crew.length && W.crew.every(e => e.let)) { W.b.drop(); breakTrail(W.who); decks.delete(W.id); } else loseSkiff(W); } else if (W.net) show(W, dt); continue; } W.none = 0;
    if (W.net) follow(W, dt); else fly(W, men, dt);
    shell(W, dt); hull(W); show(W, dt); if (afloat()) layWake(W.who, W.x, W.z, W.yaw, Math.hypot(W.vx, W.vz), 3); else layTrail(W.who, W.x, W.y, W.z, 1);
  }
}
// let go, a long way off (enemies/cleanup.js): not a wreck
export function manGone(e){ e.let = true; }

/* ---------- two players ---------- */
export const handSaid = e => { const R = e.raid, W = R.deck; return [3, r2(W.x), r2(W.y), r2(W.z), r2(W.yaw), r2(W.roll), R.tell ? 1 : 0, R.spot, W.id, W.shots, W.aim ? r2(W.aim[0]) : 0, W.aim ? r2(W.aim[1]) : 0]; };
export function handHeard(e, r){
  const id = 'h' + r[8]; let W = decks.get(id); if (!W){ W = newDeck(id, r[1], r[3], r[4], true); W.shots = r[9]; } if (W.gone) return;
  if (!e.raid) aboard(e, W, r[7]); e.raid.tell = r[6]; W.want = r; if (r[9] !== W.shots){ W.shots = r[9]; W.aim = [r[10], r[11]]; lob(W); }
}
function follow(W, dt){
  const w = W.want; if (!w) return; const k = 1 - Math.exp(-12 * dt), x = W.x, z = W.z; W.x += (w[1] - W.x) * k; W.y += (w[2] - W.y) * k; W.z += (w[3] - W.z) * k; W.yaw = wrapAngle(W.yaw + wrapAngle(w[4] - W.yaw) * k); W.roll += (w[5] + W.rock - W.roll) * k; W.vx += ((W.x - x) / dt - W.vx) * k; W.vz += ((W.z - z) / dt - W.vz) * k;
}
export function handPuppet(e, dt){
  const R = e.raid, W = R.deck; if (e.dead || W.gone){ leave(e); return false; } Object.assign(R, { x: W.x, y: W.y, z: W.z });
  if (R.tell && Math.random() < dt * 24) burst(_v.set(e.group.position.x, e.group.position.y + 1.5, e.group.position.z), 0xff6a3a, 1, 1, 1, 0.5);
  const h = heroFor(e); stand(e, W, dt, h && h.pos); return true;
}
