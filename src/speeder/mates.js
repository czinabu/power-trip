// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHOEVER RIDES WITH YOU: the Padawan, the foundling or the trooper's second (allies/apprentice.js) on a speeder of their own, and
   anybody else of the squad who is there when the sandbox turns into the road. They are the squad's as ever (their health, their
   blade, their aim: allies/squad.js); on the road this has their feet, in place of the squad's walking. They keep a place beside you,
   steer round what stands in the way, hop what is low, and a blade goes alongside a rider to use it. Hurt, they hang on behind you
   until they are up. Alone only: an apprentice stays home in a party. Numbers in data/speeder.js MATE. */

import * as THREE from 'three';
import { G, player, shared, enemies } from '../state.js';
import { MATE, DRIVE, RIDE } from '../data/speeder.js';
import { ROAD, at, halfAt, kappa, blockIn } from './road.js';
import { D, FIELD, onRoad } from './state.js';
import { freeOn } from './free.js';
import { FREE, FREE_MATE } from '../data/free-ride.js';
import { collideSolids, groundAt, findClearSpawn } from '../world/collision.js';
import { layTrail, breakTrail } from '../fx/trails.js';
import { layWake } from '../fx/wake.js';
import { SEA_RIDE } from '../data/sea-ride.js';
import { dryY } from '../data/zone-vell.js';
import { afloat, clearSea, rideSolids, rideY } from './water.js';
import { makeBike, bikeOf } from './bikes.js';
import { seatBody, gripHand, seatLegs } from './seat.js';
import { LEG_E } from '../enemies/mesh.js';
import { squadRide, allies, isFodder } from '../allies/squad.js';
import { clamp, rand } from '../utils.js';

const _p = { x: 0, y: 0, z: 0, yaw: 0 }, _s = new THREE.Vector3(), _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _lean = { x: 0, z: 0 };
const M = { on: new Map() }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function mountMate(a){
  const n = allies.filter(o => o.seat).length, slot = MATE.slots[n % MATE.slots.length], sc = a.group.scale.x || 1;
  const b = makeBike(afloat() ? 'pilotskiff' : bikeOf(a.def.hero || G.hero)), k = clamp(sc, ...MATE.bike), tint = new THREE.Color(MATE.tint[G.hero] || 0xffffff);
  b.g.scale.setScalar(k); b.g.name = 'mate-speeder'; b.body.children[0].material = b.paint = Object.assign(b.body.children[0].material.clone(), { color: tint }); shared.arenaGroup.add(b.g);
  a.seat = { b, slot, x: clamp(D.x + slot[0], -halfAt(ROAD.d) + 1.2, halfAt(ROAD.d) - 1.2), a: D.a + slot[1] - 6, vx: 0, va: 0, y: 0, vy: 0, roll: 0, yaw: 0, t: rand(0, 9), foe: null, rest: rand(0.5, 1.5), stay: 0, grip: 1, home: shared.arenaGroup };
  a.mv.x = a.mv.z = 0; M.on.set(a, a.seat); return a.seat;
}
function dismount(a, stay){ const q = M.on.get(a); if (q && stay && q.free){ leaveBike(a, q); } else if (q){ q.b.drop(); q.b.paint.dispose(); } M.on.delete(a); a.seat = null; if (a.group.userData.friendRing) a.group.userData.friendRing.visible = true; }

/* OPEN COUNTRY: they ride when you do, each in a place behind you, round what stands in the way; you step off and so do they, and their
   speeders stand where they left them till you ride again. Numbers in data/free-ride.js FREE_MATE */
const left = new Map();
const clearLeft = (a) => { const b = left.get(a); if (b){ b.drop(); b.paint.dispose(); } left.delete(a); };
function leaveBike(a, q){ clearLeft(a); if (afloat()) return ashore(a, q); q.b.g.position.y = q.y + DRIVE.hover * 0.62; q.b.g.rotation.set(0, q.yaw, -0.05); q.b.step(0, 0.04); q.b.home = q.home; left.set(a, q.b); _at.x = q.x + Math.cos(q.yaw) * 1.4; _at.y = q.y; _at.z = q.z - Math.sin(q.yaw) * 1.4; collideSolids(_at, 0.5, true); a.group.position.set(_at.x, groundAt(_at.x, _at.z, q.y + 0.6), _at.z); a.group.rotation.set(0, q.yaw, 0); }
const _at = { x: 0, y: 0, z: 0 };
// at sea they tie up astern of you, and stand on the quay by you
function ashore(a, q){
  const V = D.free, n = [...M.on.keys()].indexOf(a) + 1; let x = V.x - Math.sin(V.yaw) * 6.4 * n, z = V.z - Math.cos(V.yaw) * 6.4 * n; if (!clearSea(x, z, 1.6)){ x = V.x + Math.sin(V.yaw) * 6.4 * n; z = V.z + Math.cos(V.yaw) * 6.4 * n; }
  if (clearSea(x, z, 1.6)){ q.b.g.rotation.set(0, V.yaw, 0); q.b.home = q.home; q.b.sea = [x, z]; q.b.g.position.set(x, rideY(x, z), z); left.set(a, q.b); } else { q.b.drop(); q.b.paint.dispose(); }
  const p = player.group.position; for (let i = 0; i < 24; i++){ const t = i * 2.4 + n, r = 1.7 + i * 0.12, sx = p.x + Math.sin(t) * r, sz = p.z + Math.cos(t) * r, y = dryY(sx, sz); if (y < 0 || Math.abs(y - p.y) > 0.8) continue; a.group.position.set(sx, y, sz); break; }
  a.group.rotation.set(0, q.yaw, 0);
}
function mountFree(a){
  clearLeft(a); mountMate(a); const q = a.seat, V = D.free, p = a.group.position; q.free = true; q.x = p.x; q.z = p.z; q.y = p.y; q.yaw = V.yaw; q.vx = q.vz = q.vy = 0; q.slot = FREE_MATE.slots[(M.on.size - 1) % FREE_MATE.slots.length]; q.was = V.yaw;
  if (Math.hypot(q.x - V.x, q.z - V.z) > 25) behind(q, V); return q;
}
function behind(q, V){ const s = findClearSpawn(V.x - Math.sin(V.yaw) * 14 + Math.cos(V.yaw) * q.slot[0], V.z - Math.cos(V.yaw) * 14 - Math.sin(V.yaw) * q.slot[0], 1.1); q.x = s.x; q.z = s.z; if (afloat() && !clearSea(q.x, q.z, 1.6)){ q.x = V.x; q.z = V.z; } q.y = rideY(q.x, q.z, 6); q.vx = V.vx; q.vz = V.vz; q.vy = 0; breakTrail(q); }
function roam(a, q, up, dt){
  const V = D.free, T = FREE_MATE, e = 1 - Math.exp(-9 * dt); q.t += dt;
  if (dt > 0){
    if (Math.hypot(V.x - q.x, V.z - q.z) > T.lost) behind(q, V);
    const fx = Math.sin(V.yaw), fz = Math.cos(V.yaw), dx = V.x + fz * q.slot[0] + fx * q.slot[1] - q.x, dz = V.z - fx * q.slot[0] + fz * q.slot[1] - q.z;
    let wx = V.vx + dx * T.pull, wz = V.vz + dz * T.pull; const v = Math.hypot(wx, wz), sea = afloat(), top = Math.max(10, (sea ? SEA_RIDE : FREE).cruise * T.most, Math.hypot(V.vx, V.vz) * T.most); if (v > top){ wx *= top / v; wz *= top / v; }
    for (const o of [V, ...allies.filter(b => b !== a && b.seat).map(b => b.seat)]){ const ox = q.x - o.x, oz = q.z - o.z, d = Math.hypot(ox, oz); if (d < 3.2 && d > 0.01){ wx += ox / d * (3.2 - d) * 6; wz += oz / d * (3.2 - d) * 6; } }
    const k = 1 - Math.exp(-T.ease * dt); q.vx += (wx - q.vx) * k; q.vz += (wz - q.vz) * k;
    const n = Math.max(1, Math.ceil(Math.hypot(q.vx, q.vz) * dt / 0.9)), h = dt / n;
    for (let i = 0; i < n; i++){
      _at.x = q.x + q.vx * h; _at.y = q.y; _at.z = q.z + q.vz * h; const x = _at.x, z = _at.z, g = rideSolids(_at, sea ? SEA_RIDE.r : FREE.r, FREE.step, q.x, q.z), px = _at.x - x, pz = _at.z - z, d = Math.hypot(px, pz);
      if (d > 1e-4){ const nx = px / d, nz = pz / d, into = -(q.vx * nx + q.vz * nz), sv = Math.sign(q.vx * -nz + q.vz * nx) || 1; if (into > 0){ q.vx += nx * into - nz * sv * into * 0.8; q.vz += nz * into + nx * sv * into * 0.8; } }   // (round it, not against it)
      q.x = _at.x; q.z = _at.z; q.vy -= FREE.g * h; q.y += q.vy * h; if (q.y <= g){ q.vy = 0; q.y = g; }
    }
    const v2 = Math.hypot(q.vx, q.vz), to = v2 > 3 ? Math.atan2(q.vx, q.vz) : V.yaw, off = wrap(to - q.yaw), turn = off * (1 - Math.exp(-5 * dt)); q.yaw = wrap(q.yaw + turn);
    q.roll += (clamp(-turn / dt * 0.5, -0.7, 0.7) * clamp(v2 / 16, 0, 1) + (up ? 0 : Math.sin(q.t * 3) * 0.1) - q.roll) * e; if (sea) layWake(q, q.x, q.z, q.yaw, v2, 1.4); else layTrail(q, q.x, q.y, q.z, clamp(v2 / 14, 0.25, 1));
    q.pow = clamp(0.3 + v2 / FREE.boost.v * 0.5, 0.3, 1.2);
  }
  a.group.position.set(q.x, q.y, q.z); const b = q.b; b.g.position.set(q.x, (afloat() ? 0 : DRIVE.hover) + q.y + Math.sin(q.t * 5.3) * DRIVE.bob, q.z); b.g.rotation.set(-q.vy * 0.02, q.yaw, q.roll); b.step(q.t, q.pow || 0.4); return q.yaw;
}
// a gun turns on whoever is near; a blade waits for you to step off
function foeBy(a){ if (a.role.melee) return null; const p = a.group.position; let best = null, bd = MATE.guns; for (const e of enemies){ if (e.dead || e.converted || e.dummy || e.state === 'spawn') continue; const d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z); if (d < bd){ bd = d; best = e; } } return best; }

const rideable = (e) => !e.dead && !e.converted && e.saddle && e.state !== 'spawn' && isFodder(e);
function foeOf(a, q){
  let best = null, bd = 1e9; const melee = a.role.melee, r = melee ? MATE.chase.r : MATE.guns;
  for (const e of enemies){ if (!rideable(e) || melee && !e.saddle.bike) continue; const d = Math.hypot(e.saddle.x - q.x, e.saddle.a - q.a) + (melee && Math.abs(e.saddle.a - D.a) > MATE.chase.r ? 99 : 0); if (d < r && d < bd){ bd = d; best = e; } }
  return best;
}
// where they mean to be: beside you, beside a rider, or at your side to get you up
function wanted(a, q, up, dt){
  const s = q.slot; let x = D.x + s[0], z = D.a + s[1], h = halfAt(ROAD.d + q.a) - 1.2;
  if (Math.abs(x) > h) x = D.x - s[0];   // (no room on that side: your other)
  if (!up){ q.foe = null; return [x, D.a + MATE.down]; }
  if (player.downed) return [D.x + Math.sign(q.x - D.x || 1) * 2, D.a];
  if (a.role.melee){
    const C = MATE.chase; q.rest -= dt;
    if (q.foe && (!rideable(q.foe) || !q.foe.saddle.bike || (q.stay -= dt) <= 0)){ q.foe = null; q.rest = rand(...C.rest); }
    if (!q.foe && q.rest <= 0){ q.foe = foeOf(a, q); q.stay = C.long; if (!q.foe) q.rest = 0.4; }
    if (q.foe){ const f = q.foe.saddle, side = Math.sign(q.x - f.x) || 1; return [f.x + side * C.near, f.a]; }
  }
  return [x, z];
}
function steer(a, q, up, dt){
  let [tx, ta] = wanted(a, q, up, dt); const s0 = ROAD.d + q.a;
  const o = blockIn(tx, s0, s0 + MATE.look, MATE.room) || blockIn(q.x, s0, s0 + MATE.look * 0.7, MATE.room);
  if (o && !(o.h < 1.3 && o.r > 3)){ const h = halfAt(o.s) - 1.2, l = o.x + o.r + MATE.room + 0.2, r = o.x - o.r - MATE.room - 0.2; tx = l > h ? r : r < -h ? l : Math.abs(l - q.x) < Math.abs(r - q.x) ? l : r; }
  // you, the riders and each other: room between
  const off = (x, z, room) => { const dx = q.x - x; if (Math.abs(q.a - z) < 4 && Math.abs(dx) < room) tx += (Math.sign(dx) || 1) * (room - Math.abs(dx)) * 1.6; };
  if (!player.downed) off(D.x, D.a, MATE.apart); for (const b of allies) if (b !== a && b.seat) off(b.seat.x, b.seat.a, MATE.apart); for (const e of enemies) if (e.saddle && e.saddle.bike && !e.dead) off(e.saddle.x, e.saddle.a, 1.8);
  const half = halfAt(s0) - 1.05; tx = clamp(tx, -half, half); ta = clamp(ta, DRIVE.z[0] - 4, DRIVE.z[1]);
  const wx = clamp((tx - q.x) * 3.2, -MATE.side, MATE.side), wa = clamp((ta - q.a) * 1.6, -MATE.fore, MATE.fore), k = 1 - Math.exp(-MATE.ease * dt);
  q.vx += (wx - q.vx) * k; q.va += (wa - q.va) * k; q.x = clamp(q.x + q.vx * dt, -half, half); q.a += q.va * dt;
  // what is low they hop; what isn't, and is on them all the same, they squeeze past
  const low = blockIn(q.x, s0, s0 + 13, 0.9, q.y); if (low && low.h < DRIVE.hop.v * 0.17 && q.y === 0 && q.vy === 0) q.vy = DRIVE.hop.v;
  const hard = blockIn(q.x, s0 - 0.4, s0 + 2.4, 0.8, q.y); if (hard) q.x += (Math.sign(q.x - hard.x) || 1) * Math.min(22 * dt, hard.r + 0.8);
  // ...and never through you: out to the side they are on, and back behind you when there is no room there
  const dx = q.x - D.x; if (Math.abs(dx) < 2 && Math.abs(q.a - D.a) < 5 && !D.leap){ const n = q.x + (Math.sign(dx) || Math.sign(q.slot[0]) || 1) * Math.min(2 - Math.abs(dx), 20 * dt); if (Math.abs(n) < half && !blockIn(n, s0 - 1, s0 + 5, 0.8, q.y)) q.x = n; else if (Math.abs(q.a - D.a) > 3.4 || q.a < D.a) q.a = Math.min(q.a, D.a - 5); else q.a -= 26 * dt; }
  if (q.y > 0 || q.vy > 0){ q.y += q.vy * dt; q.vy -= DRIVE.hop.g * dt; if (q.y <= 0) q.y = q.vy = 0; }
}
function place(a, q, up, dt){
  const e = 1 - Math.exp(-9 * dt), k = kappa(ROAD.d + q.a), b = q.b; q.t += dt;
  q.roll += (-q.vx / DRIVE.side * DRIVE.lean - k * RIDE.bank + (up ? 0 : Math.sin(q.t * 3) * 0.1) - q.roll) * e; q.yaw += (q.vx / DRIVE.side * DRIVE.yaw - q.yaw) * e;
  at(q.x, q.a, 0, _p); a.group.position.set(_p.x, q.y, _p.z);
  b.g.position.set(_p.x, DRIVE.hover + q.y + Math.sin(q.t * 5.3) * DRIVE.bob, _p.z); b.g.rotation.set(-q.va * 0.008 - q.vy * 0.03, _p.yaw + q.yaw, q.roll); b.step(q.t, clamp(0.55 + q.va * 0.03, 0.3, 1.2)); return _p.yaw + q.yaw;
}
// one of them, one frame. T: what the squad lends (allies/squad.js): shoot, cut, body. True: nothing else moves them
squadRide.step = (a, dt, T) => {
  const own = !a.net && freeOn();   // (off the road, beside a hero on a speeder of his own: speeder/free.js)
  if (!own && (!onRoad() || a.net)){ if (a.seat) dismount(a, true); return false; }
  if (own && a.state === 'down' && !a.seat) return false;
  const q = a.seat && a.seat.home === shared.arenaGroup ? a.seat : (dismount(a), own ? mountFree(a) : mountMate(a)), up = a.state !== 'down', g = a.group, p = g.position;
  if (dt > 0 && !own) steer(a, q, up, dt);
  const face = own ? roam(a, q, up, dt) : place(a, q, up, dt); a.mv.x = a.mv.z = 0; a.eng = null; a.throwAt = null;
  if (a.tag) a.tag.position.y = p.y + 0.55 + 2.75 * a.t.scale; if (g.userData.friendRing) g.userData.friendRing.visible = false;   // (a ring on the ground is no use at forty metres a second)
  // who they fight, turned to them as far as somebody in a saddle goes
  const e = up && !player.downed ? a.target = own ? foeBy(a) : a.role.melee && q.foe && rideable(q.foe) ? q.foe : foeOf(a, q) : (a.target = null);
  const off = e ? clamp(wrap(Math.atan2(e.group.position.x - p.x, e.group.position.z - p.z) - face), -1.5, 1.5) : 0;
  q.turn = (q.turn || 0) + (off - (q.turn || 0)) * (1 - Math.exp(-9 * dt)); g.rotation.set(0, face + q.turn, 0);
  if (e && a.role.melee && own) ; else if (e && a.role.melee) T.cut(a, e, dt);
  else if (e && !a.role.noFire && (a.fireT -= dt) <= 0 && Math.abs(q.turn - off) < 0.35){ a.fireT = rand(a.role.every[0], a.role.every[1]); T.shoot(a, e); }
  if (a.hb){
    T.body(a, g, dt, 'off', null, undefined, { e, face: g.rotation.y, still: true, down: false });
    const P = a.hb.S.state; _lean.x = up ? 0.12 : 0.85; _lean.z = q.roll * 0.4;
    seatBody(P, q.b, 1, _lean); q.grip += ((up && (P.atkT > 0 || P.castT > 0 || P.blockHeld || P.firing) ? 0 : 1) - q.grip) * Math.min(1, dt * 10); if (P.rig.armL) gripHand(P, q.b, q.grip);
  } else {   // a trooper of the crowd's own build: stood on the seat by the hips, and only the legs laid (speeder/riders.js placeRider)
    T.body(a, g, dt, 'off', e ? e.group.position : null, up ? 'on' : 'off', null);
    const u = g.userData, H = LEG_E.hipY * g.scale.x, seat = q.b.seat, k = q.b.g.scale.x; g.rotation.set(up ? 0.12 : 0.6, face + clamp(q.turn, -0.6, 0.6), q.roll * 0.6); if (u.chest) u.chest.rotation.y += clamp(q.turn - clamp(q.turn, -0.6, 0.6), -0.7, 0.7);
    _v.set(0, 1, 0).applyEuler(_e.copy(g.rotation)); _s.set(0, seat[1] + 0.04, seat[2]).multiplyScalar(k).applyEuler(q.b.g.rotation).add(q.b.g.position); p.set(_s.x - _v.x * H, _s.y - _v.y * H, _s.z - _v.z * H);
    if (u.thighL) seatLegs(u.thighL.parent, [[u.thighL, u.shinL, u.footL], [u.thighR, u.shinR, u.footR]], q.b, LEG_E.hipY - LEG_E.kneeY, LEG_E.kneeY - LEG_E.ankY);
  }
  return true;
};
const clean = (all) => { for (const a of [...left.keys()]) if (all || !allies.includes(a)) clearLeft(a); for (const a of [...M.on.keys()]) if (all || !allies.includes(a)) dismount(a); };
FIELD.steps.push(() => clean(false));
FIELD.sweep = () => { clean(false); for (const b of left.values()) if (b.sea) b.g.position.y = rideY(...b.sea); };   // (off the road: speeder/free.js)
FIELD.leave = () => clean(true);   // (another place: speeder/drive.js roadBuilt)
export const mateSeats = () => [...M.on.values()];
