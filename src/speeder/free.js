// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A SPEEDER OF YOUR OWN, ridden anywhere (docs/level-design.md, "A speeder you ride freely"). In the chase the road goes by under a speeder
   that only crosses it (drive.js); out here the speeder goes over the ground. It has the same seat, the same bikes and the same hero on it:
   his blade, guns and powers work as they do on foot.
     W and S throttle and brake · A and D steer, and the view comes round with the nose · SHIFT the boost, with A or D a slam sideways ·
     SPACE a hop · F on, and off once it is slow.
   It waits where you left it, comes when it is called, and is beside you at a waystone or after a fall. Numbers in data/free-ride.js.
   D.free is it while a zone has one: { kind, x, y, z, yaw, vx, vy, vz, … }, with y how high over the zone's floor. */

import { G, player, keys, shared, enemies, solids } from '../state.js';
import { FREE, FREE_SAY } from '../data/free-ride.js';
import { DRIVE } from '../data/speeder.js';
import { MIRROR } from '../data/zone-orvane.js';
import { D, FIELD, riding } from './state.js';
import { makeBike, bikeOf } from './bikes.js';
import { startRide, endRide } from '../player/ride.js';
import { playerPos } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { damageEnemy } from '../enemies/damage.js';
import { padMove } from '../engine/gamepad.js';
import { carryView } from '../engine/camera.js';
import { collideSolids, groundAt, findClearSpawn } from '../world/collision.js';
import { clamp, V3, wrapAngle, rand } from '../utils.js';
import { burst } from '../fx/particles.js';
import { puff as cloud } from '../fx/ink.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { layTrail, breakTrail } from '../fx/trails.js';
import { rumble } from '../engine/rumble.js';
import { showBanner } from '../ui/banners.js';
import { popupHooks } from '../ui/popups.js';
import { inputKeys } from '../engine/gamepad.js';
import { profileOf, saveProfile } from '../game/profile.js';
import { S } from '../audio/sfx.js';
import { towMesh } from './tow.js';
import { net, connected } from '../net/session.js';

const F = FREE, _b = { x: 0, y: 0, z: 0 };
export const freeOn = () => !!D.free && riding();
export const freeSpeed = () => freeOn() ? Math.hypot(D.free.vx, D.free.vz) : 0;

/* ---------- a zone has one, or it doesn't (game/zone.js) ---------- */
export function layFree(at){
  dropFree();
  if (!at) return;
  const seat = connected() ? net.slot : 0;   // (the party's stand in a row)
  const [x, z, yaw] = at, s = findClearSpawn(x + Math.cos(yaw) * seat * -2.8, z + Math.sin(yaw) * seat * 2.8, F.r);
  D.free = { kind: bikeOf(G.hero), x: s.x, y: 0, z: s.z, yaw, vx: 0, vy: 0, vz: 0, turn: 0, fly: 0, on: 0, hand: 0, seen: G.yaw, t: rand(0, 9), come: null, dust: 0, edge: 0, home: shared.arenaGroup };
  Object.assign(D, { x: 0, a: 0, vx: 0, va: 0, y: 0, vy: 0, roll: 0, yaw: 0, pitch: 0, dive: 0, slamT: 0, slamCd: 0, boostT: 0, boostCd: 0, crashT: 0, scrapeT: 0, slow: 1, leap: null, leapCd: 0, grip: 0 });
  stand(true);
}
export function dropFree(){ if (!D.free) return; if (D.free.tow) D.free.tow.g.removeFromParent(); if (riding()) player.ride = null; if (D.bike) D.bike.drop(); D.bike = null; D.free = null; shared.rideView = null; breakTrail('me'); }
// the bike itself: silent while it only stands there
function stand(quiet){
  if (D.bike) D.bike.drop();
  D.bike = makeBike(D.free.kind, { quiet }); D.bike.g.name = 'hero-speeder'; shared.arenaGroup.add(D.bike.g); D.free.home = shared.arenaGroup; show(0);
}

/* what it tows, for a quest: a loaded sled, which cuts deep and holds it back, or a brush, which leaves nothing (game/salt-trail.js) */
export function towing(kind){
  const V = D.free; if (!V || (V.tow && V.tow.kind) === kind) return; if (V.tow) V.tow.g.removeFromParent(); V.tow = null;
  if (kind){ V.tow = { kind, g: towMesh(kind), x: V.x - Math.sin(V.yaw) * 4, z: V.z - Math.cos(V.yaw) * 4 }; shared.arenaGroup.add(V.tow.g); }
}
/* ---------- on and off ---------- */
export function mountFree(){
  const V = D.free; if (!V || riding()) return false;
  const p = playerPos(); V.come = null; V.on = 0; V.from = [p.x, p.y, p.z]; V.vx = V.vz = V.vy = V.turn = 0; V.seen = G.yaw; V.hand = 0; D.boostCd = D.boostT = D.slamT = D.slamCd = D.crashT = 0; D.grip = 0;
  stand(false); startRide({ kind: 'bike', keep: true, free: true, face: V.yaw, step, jump: hop, dodge, off: left }); S.dash(); breakTrail('me');
  const me = profileOf(); if (!me.freeTold && !popupHooks.bannerUp()){ me.freeTold = 1; saveProfile(); const T = FREE_SAY.told; showBanner(T.title, T.text(inputKeys), 6, { kicker: T.kicker }); }
  return true;
}
// however the ride ended, he is on his feet beside it
function left(r, why){
  const V = D.free; shared.rideView = null; breakTrail('me'); if (!V) return;
  const p = playerPos(), lx = Math.cos(V.yaw), lz = -Math.sin(V.yaw);
  V.vx = V.vz = V.turn = 0; D.boostT = D.slamT = 0; stand(true);
  if (why === 'moved') return;
  _b.x = V.x + lx * 1.5; _b.y = V.y; _b.z = V.z + lz * 1.5; collideSolids(_b, 0.5, true); p.set(_b.x, V.y, _b.z); player.vy = 0; player.grounded = V.y < 0.05;
}
export function stepOff(){ if (freeOn()) endRide('done'); }
/* it is beside you: at a waystone, after a fall (game/zone.js land) */
export function bringFree(x, z, yaw){
  const V = D.free; if (!V) return;
  if (riding()) endRide('moved');
  const s = findClearSpawn(x + Math.cos(yaw) * 4.2, z - Math.sin(yaw) * 4.2, F.r + 0.3); V.x = s.x; V.z = s.z; V.y = groundAt(s.x, s.z, 6); V.yaw = yaw; V.come = null; D.roll = D.pitch = 0; breakTrail('me'); show(0);
}
// called from far off: in from behind you, and round to your side
function call(){
  const V = D.free, p = playerPos(), a = G.yaw + 0.5, s = findClearSpawn(p.x + Math.cos(G.yaw) * 2.6, p.z - Math.sin(G.yaw) * 2.6, F.r + 0.2);
  V.come = { t: 0, x: s.x - Math.sin(a) * 60, z: s.z - Math.cos(a) * 60, to: [s.x, s.z], yaw: a }; S.uiHover && S.uiHover(); S.dash();
}

/* what F would do about it from here (game/routes.js puts the prompt up and answers the press) */
export function freeOffer(){
  const V = D.free; if (!V || V.come) return null;
  const p = playerPos(); if (shared.atStone) return null;   // (F is the waystone's there: game/zone.js)
  if (riding()) return V.on >= 1 && freeSpeed() < F.slow && !up(V) ? { words: FREE_SAY.off, act: stepOff, ride: true } : null;
  if (shared.questNear) return null;   // (nor while there is somebody to talk to, or something to pick up: game/zone-quests.js)
  const d = Math.hypot(V.x - p.x, V.z - p.z);
  if (d < F.reach && Math.abs(V.y - p.y) < 1.5 && player.grounded) return { words: FREE_SAY.on, act: mountFree };
  if (d > F.call.far && Math.max(Math.abs(p.x), Math.abs(p.z)) > F.call.from && player.grounded && !enemies.some(e => !e.dead && !e.converted && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < 45)) return { words: FREE_SAY.call, act: call };
  return null;
}
export const freeMark = () => { const V = D.free; if (!V || riding()) return null; const p = playerPos(); return Math.hypot(V.x - p.x, V.z - p.z) > F.mark ? { x: V.x, z: V.z, kind: 'spot', label: FREE_SAY.mark } : null; };

/* ---------- what the hands do ---------- */
const idle = () => player.still || player.downed || shared.handsFull || G.mode !== 'play';
function want(){
  if (idle()) return [0, 0];
  return padMove.on ? [-padMove.x, padMove.y] : [(keys['a'] ? 1 : 0) - (keys['d'] ? 1 : 0), (keys['w'] ? 1 : 0) - (keys['s'] ? 1 : 0)];
}
const safe = t => { player.dashT = Math.max(player.dashT || 0, t); player.dashStartT = G.gt; player.dashSoftFrom = player.dashSoftUntil = 0; player.dodgeKind = 'dash'; };
function hop(){ const V = D.free; if (!idle() && V.on >= 1 && !up(V)){ V.vy = Math.max(V.vy, 0) + F.hop; V.fly = 0.01; S.dash(); puff(7, 3); } return true; }
function dodge(){
  const V = D.free; if (idle() || V.on < 1) return;
  const s = Math.sign(Math.round(want()[0] * 1.4));
  if (s && D.slamCd <= 0 && (D.boostCd > 0 || Math.hypot(V.vx, V.vz) > 8 && Math.abs(V.turn) < 0.9)){ D.slamT = F.slam.t; D.slamCd = F.slam.cd; D.slamDir = s; safe(DRIVE.slam.safe); S.dash(); rumble(0.4, 0.4, 110); return; }
  if (D.boostCd > 0) return;
  D.boostT = F.boost.t; D.boostCd = F.boost.cd; safe(DRIVE.boost.safe); S.dash(); rumble(0.5, 0.6, 160); puff(12, 5);
}
const DUST = 0xead6c4, SALT = 0xf2e6da, BRINE = 0xd8f4f4;
const onBrine = (x, z) => shared.arenaLevel && shared.arenaLevel.layout === 'zoOrvane' && ((x - MIRROR.x) / MIRROR.a) ** 2 + ((z - MIRROR.z) / MIRROR.b) ** 2 < 0.92;
function puff(n, v){ const V = D.free, b = onBrine(V.x, V.z); burst(V3(V.x - Math.sin(V.yaw) * 1.5, V.y + 0.2, V.z - Math.cos(V.yaw) * 1.5), b ? BRINE : SALT, n, v, b ? 3.4 : 1.6, 0.5); }

/* ---------- one frame of riding ---------- */
function step(r, dt, pp){
  player.slamming = false; player.airCut = player.flip = player.mantle = player.hang = player.wallRun = player.cover = null; player.gliding = player.jetActive = player.hovering = player.boosting = player.sprinting = false; player.slideT = 0;
  const V = D.free; if (!V || !D.bike || player.downed){ endRide('down'); return true; }   // (hurt too badly to ride: off it, where the squad or a partner can get him up)
  for (const k of ['slamCd', 'boostCd', 'crashT', 'scrapeT']) D[k] = Math.max(0, D[k] - dt);
  if (V.on < 1){ V.on = Math.min(1, V.on + dt / F.on); const u = V.on, e = u * u * (3 - 2 * u); drive(V, 0, 0, dt); pp.set(V.from[0] + (V.x - V.from[0]) * e, V.from[1] + (V.y - V.from[1]) * e + Math.sin(u * Math.PI) * 0.55, V.from[2] + (V.z - V.from[2]) * e); r.face = V.yaw; r.ground = V.y; show(dt); return false; }
  const x = V.x, y = V.y, z = V.z, yaw = V.yaw, [s, f] = want();
  drive(V, s, f, dt); ram(V);
  pp.set(V.x, V.y, V.z); r.face = V.yaw + D.yaw; r.ground = V.y - (V.fly ? V.y - groundAt(V.x, V.z, V.y + 0.4) : 0);
  // the view goes with it, comes round with the nose, and settles behind it once the hand is off the mouse
  carryView(V.x - x, V.y - y, V.z - z);
  const v = Math.hypot(V.vx, V.vz), hot = player.aiming > 0 || player.zoom || player.firing || player.atkT > 0 || player.lockTarget;
  V.hand = Math.abs(wrapAngle(G.yaw - V.seen)) > 0.0015 || hot ? F.look.wait : Math.max(0, V.hand - dt);
  G.yaw += wrapAngle(V.yaw - yaw);
  if (V.hand <= 0 && v > 6 && Math.cos(G.yaw - V.yaw) > -0.4) G.yaw += wrapAngle(V.yaw - G.yaw) * (1 - Math.exp(-F.look.rate * dt));
  V.seen = G.yaw;
  shared.rideView = V.view || (V.view = { k: 0, boost: 0 }); V.view.k = clamp(v / F.boost.v, 0, 1); V.view.boost = D.boostT > 0 ? 1 : 0;
  show(dt); wake(V, v, dt);
  return false;
}
const up = V => V.fly > 0.14;   // (off the ground long enough to say so: over any rise it skips a little)
/* the speeder over the ground: s steers (+ left), f throttles */
function drive(V, s, f, dt){
  const fx = Math.sin(V.yaw), fz = Math.cos(V.yaw), ahead = V.vx * fx + V.vz * fz, boost = D.boostT > 0;
  D.boostT = Math.max(0, D.boostT - dt); if (boost && f < 0) D.boostT = 0;
  // the map's edge: it comes round by itself
  const H = shared.arenaHalf, HZ = shared.arenaHalfZ, ox = Math.max(0, Math.abs(V.x) - (H - F.edge)) / F.edge, oz = Math.max(0, Math.abs(V.z) - (HZ - F.edge)) / F.edge, out = Math.max(ox, oz);
  if (out > 0 && (ox > 0 && fx * Math.sign(V.x) > -0.3 || oz > 0 && fz * Math.sign(V.z) > -0.3)){
    const home = wrapAngle(Math.atan2(-V.x, -V.z) - V.yaw); s += Math.sign(home) * (0.35 + out * 2.4); s = clamp(s, -1.6, 1.6); D.boostT = 0;
    if (G.gt - V.edge > 25 && out > 0.25 && !popupHooks.bannerUp()){ V.edge = G.gt; showBanner(FREE_SAY.edge.title, FREE_SAY.edge.text, 2.4); }
  }
  // the nose
  const v = Math.abs(ahead), k = clamp(v / F.turnAt, 0, 1), rate = (F.turn[0] + (F.turn[1] - F.turn[0]) * k) * clamp(v / 5 + 0.25, 0, 1) * (up(V) ? 0.45 : 1) * (f < 0 && ahead > 8 ? 1.35 : 1);
  V.turn += (s * (ahead < -0.5 ? -1 : 1) * rate - V.turn) * (1 - Math.exp(-F.turnEase * dt)); V.yaw = wrapAngle(V.yaw + V.turn * dt);
  // the throttle, along the nose; and how much of what goes sideways is let go
  const nx = Math.sin(V.yaw), nz = Math.cos(V.yaw), sx = nz, sz = -nx; let a = V.vx * nx + V.vz * nz, c = V.vx * sx + V.vz * sz;
  const heavy = V.tow ? V.tow.kind === 'sled' ? F.tow.sled : F.tow.brush : 1, top = boost ? F.boost.v * heavy : F.cruise * heavy * Math.max(0, f), ease = (n, to, d) => n < to ? Math.min(to, n + d) : Math.max(to, n - d);
  if (!up(V) || boost){
    if (boost) a = ease(a, top, F.boost.push * dt);
    else if (f > 0) a = ease(a, top, (a > top ? F.coast * 2.4 : F.push * (1.25 - 0.8 * a / F.cruise)) * dt);
    else if (f < 0) a = ease(a, F.back * -f, (a > 0 ? F.brake : F.push * 0.6) * dt);
    else a = ease(a, 0, (F.coast + Math.abs(a) * 0.12 + (player.downed ? 14 : 0)) * dt);
  }
  if (D.slamT > 0){ D.slamT -= dt; c = D.slamDir * F.slam.v * (0.35 + 0.65 * Math.max(0, D.slamT) / F.slam.t); }
  else c *= Math.exp(-(up(V) ? 0.5 : f < 0 && a > 8 ? F.slide : F.grip) * dt);
  V.vx = nx * a + sx * c; V.vz = nz * a + sz * c; V.side = c; V.ahead = a;
  // over the ground, a short step at a time: nothing is thin enough to go through
  const n = Math.max(1, Math.ceil(Math.hypot(V.vx, V.vz) * dt / 0.7)), h = dt / n;
  for (let i = 0; i < n; i++) if (!inch(V, h)) break;
}
function inch(V, dt){
  const y0 = V.y; V.x += V.vx * dt; V.z += V.vz * dt;
  const H = shared.arenaHalf - 3, HZ = shared.arenaHalfZ - 3; if (Math.abs(V.x) > H){ V.x = clamp(V.x, -H, H); V.vx = 0; } if (Math.abs(V.z) > HZ){ V.z = clamp(V.z, -HZ, HZ); V.vz = 0; }
  V.vy -= F.g * dt; const y = V.y + V.vy * dt;
  _b.x = V.x; _b.y = Math.max(y, V.fly ? y : y0); _b.z = V.z; const g = collideSolids(_b, F.r, true, F.step), px = _b.x - V.x, pz = _b.z - V.z, d = Math.hypot(px, pz);
  if (y > g + 0.001 || V.y > g + F.stick){ V.y = Math.max(y, g); V.fly += dt; }
  else {
    if (V.fly > 0.25){ const hard = clamp(-V.vy / 14, 0, 1); D.dive = 0.1 + hard * 0.25; S.land(0.2 + hard * 0.5); rumble(0.3 + hard * 0.5, 0.3, 110); puff(6 + Math.round(hard * 14), 3 + hard * 4); }
    // (what the ground gives it going up a swell, it keeps at the top: that is how it leaves the ground)
    const rise = (g - y0) / dt, kerb = g - y0 > 0.2; V.vy = up(V) || kerb ? 0 : clamp(rise, -11, 11); V.y = g; V.fly = 0;
  }
  if (!(d > 1e-4)) return true;
  if (slim(V, d)) return true;
  V.x = _b.x; V.z = _b.z; const nx = px / d, nz = pz / d, into = -(V.vx * nx + V.vz * nz); if (into <= 0) return true;
  if (into > F.crash.from && D.crashT <= 0){ crash(V, nx, nz, into); return false; }
  V.vx += nx * into * 1.05; V.vz += nz * into * 1.05;
  if (into > 3 && D.scrapeT <= 0){ D.scrapeT = 0.22; burst(V3(V.x - nx, V.y + 0.7, V.z - nz), 0xffc070, 7, 5, 2, 0.5); G.shake = Math.max(G.shake, 0.18); rumble(0.4, 0.3, 80); }
  return true;
}
// a post is nothing to a speeder: it is brushed by, not run into
function slim(V, d){
  let any = false;
  for (const c of solids){ if (c.mound || c.climbable || c.h <= V.y + F.step || c.y0 > V.y + 1.8) continue; const hx = c.box ? c.hx : c.r, hz = c.box ? c.hz : c.r; if (Math.abs(V.x - c.x) > hx + F.r || Math.abs(V.z - c.z) > hz + F.r) continue; if (Math.max(hx, hz) > 0.34) return false; any = true; }
  if (any && D.scrapeT <= 0 && d > 0.2){ D.scrapeT = 0.3; S.dash(); G.shake = Math.max(G.shake, 0.12); rumble(0.3, 0.2, 60); }
  return any;
}
function crash(V, nx, nz, into){
  D.crashT = F.crash.safe; D.boostT = D.slamT = 0; D.dive = 0.4; V.vx = V.vx * F.crash.keep + nx * F.crash.back; V.vz = V.vz * F.crash.keep + nz * F.crash.back;
  const at = V3(V.x - nx * 1.1, V.y + 0.9, V.z - nz * 1.1); burst(at, 0xffb060, 16, 8, 5, 1); burst(at, 0xc8885c, 12, 6, 4, 1.5); spawnHitSpark(at, 0xffd090, 1.6); S.heavy(); G.shake = Math.max(G.shake, 0.75); G.hitstop = Math.max(G.hitstop, 0.05); rumble(1, 0.7, 260);
  // (it hurts, but a rock is never what kills you out here)
  const dmg = Math.min(F.crash.dmg * clamp(into / 30, 0.5, 1.4), Math.max(0, player.hp - 12)); if (dmg > 0 && !player.downed) hurtPlayer(dmg, V3(at.x, 1, at.z), false, false, true, { unblockable: true });
}
// through somebody who is no friend
function ram(V){
  const v = Math.hypot(V.vx, V.vz); if (v < F.ram.from || player.downed) return;
  for (const e of enemies){
    if (e.dead || e.converted || e.dummy || e.state === 'spawn' || G.gt - (e.ranOver || -9) < 0.8) continue;
    const q = e.group.position, dx = q.x - V.x, dz = q.z - V.z; if (dx * dx + dz * dz > F.ram.r ** 2 || Math.abs(q.y - V.y) > 1.8) continue;
    e.ranOver = G.gt; damageEnemy(e, F.ram.dmg + v * F.ram.per, V3(V.vx / v, 0.35, V.vz / v), F.ram.shove); spawnHitSpark(V3(q.x, 1, q.z), 0xffd090, 1.3); S.heavy(); G.shake = Math.max(G.shake, 0.4); G.hitstop = Math.max(G.hitstop, 0.04); rumble(0.8, 0.5, 140);
  }
}
// what it throws up behind it, and the line it leaves in the salt
function wake(V, v, dt){
  if (!(dt > 0)) return;
  const wet = onBrine(V.x, V.z);
  if (wet || V.tow && V.tow.kind === 'brush') breakTrail('me'); else layTrail('me', V.x, V.y, V.z, V.tow ? 1 : clamp(v / 14, 0.25, 0.8));
  if (up(V) || v < 7) return;
  if ((V.dust -= dt * (v / 26 + Math.abs(V.side) * 0.12)) > 0) return; V.dust = 0.07;
  const s = rand(-0.5, 0.5), at = V3(V.x - Math.sin(V.yaw) * 1.7 + Math.cos(V.yaw) * s, V.y + 0.12, V.z - Math.cos(V.yaw) * 1.7 - Math.sin(V.yaw) * s);
  cloud(at, wet ? 0xe4f6f4 : DUST, 0.55 + v * 0.02, 0.5 + v * 0.006, V3(V.vx * 0.3 + rand(-1, 1), wet ? 2 : 0.7, V.vz * 0.3 + rand(-1, 1)), { drag: 3, grow0: 0.3, shade: 0.2, op: wet ? 0.45 : 0.4, inkW: 0 });
}
// the bike where it is, and how it leans
function show(dt){
  const V = D.free, B = D.bike; if (!V || !B) return;
  const e = dt > 0 ? 1 - Math.exp(-9 * dt) : 0, on = riding(), v = Math.hypot(V.vx, V.vz), t = V.t += dt || 0, w = 1.5, nx = Math.sin(V.yaw), nz = Math.cos(V.yaw);
  const slope = up(V) ? clamp(-V.vy * 0.035, -0.4, 0.35) : Math.atan2(groundAt(V.x - nx * w, V.z - nz * w, V.y + 0.7) - groundAt(V.x + nx * w, V.z + nz * w, V.y + 0.7), w * 2);
  D.dive = Math.max(0, D.dive - dt * 0.8); const side = V.side || 0;
  D.roll += (clamp(-V.turn / F.turn[1] * F.lean * clamp(v / 16, 0, 1) - side * F.bank * 0.25, -0.9, 0.9) - (on ? 0 : 0.05) - (player.downed && on ? 0.12 : 0) - D.roll) * e;
  D.yaw += ((D.slamT > 0 ? -D.slamDir * 0.16 : V.turn * 0.1) - D.yaw) * e; D.pitch += (slope + D.dive * 0.5 - (D.boostT > 0 ? 0.08 : 0) - D.pitch) * e;
  const wob = D.crashT > 0 ? Math.sin(t * 24) * 0.12 * Math.min(1, D.crashT) : 0, low = on || V.come ? 1 : 0.62;   // (nobody on it: it sinks a little, and only just breathes)
  B.g.position.set(V.x, V.y + DRIVE.hover * low + Math.sin(t * (on ? 5.3 : 1.7)) * DRIVE.bob - D.dive * 0.5, V.z); B.g.rotation.set(D.pitch + wob * 0.5, V.yaw + D.yaw, D.roll + wob);
  if (V.tow){   // it follows on its rope
    const T = V.tow, bx = V.x - nx * 1.6, bz = V.z - nz * 1.6, dx = T.x - bx, dz = T.z - bz, d = Math.hypot(dx, dz) || 1, l = 3.4; if (d > l){ T.x = bx + dx / d * l; T.z = bz + dz / d * l; }
    T.g.position.set(T.x, groundAt(T.x, T.z, V.y + 1) + 0.02, T.z); T.g.rotation.y = Math.atan2(bx - T.x, bz - T.z);
  }
  B.step(t, on || V.come ? clamp(0.3 + v / F.boost.v * 0.45 + (D.boostT > 0 ? 0.5 : 0), 0, 1.3) : 0.04);
}
/* once a frame, whether or not he is on it (main.js) */
export function updateFree(dt){
  const V = D.free; if (!V) return;
  if (!G.zone || V.home !== shared.arenaGroup || !D.bike){ dropFree(); return; }
  if (FIELD.sweep) FIELD.sweep();
  if (riding()){ if (G.mode !== 'play' || G.cutscene) show(dt); return; }
  const C = V.come;
  if (C && dt > 0){
    const u = Math.min(1, (C.t += dt) / F.call.time), e = 1 - (1 - u) ** 2.2, x = C.x + (C.to[0] - C.x) * e, z = C.z + (C.to[1] - C.z) * e; V.vx = (x - V.x) / dt; V.vz = (z - V.z) / dt; if (C.t <= dt) V.vx = V.vz = 0; V.x = x; V.z = z; V.y = groundAt(x, z, 5.5); V.yaw = C.yaw;
    if (!onBrine(x, z)) layTrail('me', x, V.y, z, 0.8); if (Math.random() < dt * 20) puff(2, 3);
    if (u >= 1){ V.come = null; V.vx = V.vz = 0; breakTrail('me'); S.land(0.2); }
  }
  show(dt);
}
