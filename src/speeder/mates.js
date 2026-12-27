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
import { makeBike, bikeOf } from './bikes.js';
import { seatBody, gripHand, seatLegs } from './seat.js';
import { LEG_E } from '../enemies/mesh.js';
import { squadRide, allies, isFodder } from '../allies/squad.js';
import { clamp, rand } from '../utils.js';

const _p = { x: 0, y: 0, z: 0, yaw: 0 }, _s = new THREE.Vector3(), _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _lean = { x: 0, z: 0 };
const M = { on: new Map() }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function mountMate(a){
  const n = allies.filter(o => o.seat).length, slot = MATE.slots[n % MATE.slots.length], sc = a.group.scale.x || 1;
  const b = makeBike(bikeOf(a.def.hero || G.hero)), k = clamp(sc, ...MATE.bike), tint = new THREE.Color(MATE.tint[G.hero] || 0xffffff);
  b.g.scale.setScalar(k); b.g.name = 'mate-speeder'; b.body.children[0].material = b.paint = Object.assign(b.body.children[0].material.clone(), { color: tint }); shared.arenaGroup.add(b.g);
  a.seat = { b, slot, x: clamp(D.x + slot[0], -halfAt(ROAD.d) + 1.2, halfAt(ROAD.d) - 1.2), a: D.a + slot[1] - 6, vx: 0, va: 0, y: 0, vy: 0, roll: 0, yaw: 0, t: rand(0, 9), foe: null, rest: rand(0.5, 1.5), stay: 0, grip: 1, home: shared.arenaGroup };
  a.mv.x = a.mv.z = 0; M.on.set(a, a.seat); return a.seat;
}
function dismount(a){ const q = M.on.get(a); if (q){ q.b.drop(); q.b.paint.dispose(); } M.on.delete(a); a.seat = null; if (a.group.userData.friendRing) a.group.userData.friendRing.visible = true; }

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
  if (!onRoad() || a.net){ if (a.seat) dismount(a); return false; }
  const q = a.seat && a.seat.home === shared.arenaGroup ? a.seat : (dismount(a), mountMate(a)), up = a.state !== 'down', g = a.group, p = g.position;
  if (dt > 0) steer(a, q, up, dt);
  const face = place(a, q, up, dt); a.mv.x = a.mv.z = 0; a.eng = null; a.throwAt = null;
  if (a.tag) a.tag.position.y = p.y + 0.55 + 2.75 * a.t.scale; if (g.userData.friendRing) g.userData.friendRing.visible = false;   // (a ring on the ground is no use at forty metres a second)
  // who they fight, turned to them as far as somebody in a saddle goes
  const e = up && !player.downed ? a.target = a.role.melee && q.foe && rideable(q.foe) ? q.foe : foeOf(a, q) : (a.target = null);
  const off = e ? clamp(wrap(Math.atan2(e.group.position.x - p.x, e.group.position.z - p.z) - face), -1.5, 1.5) : 0;
  q.turn = (q.turn || 0) + (off - (q.turn || 0)) * (1 - Math.exp(-9 * dt)); g.rotation.set(0, face + q.turn, 0);
  if (e && a.role.melee) T.cut(a, e, dt);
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
const clean = (all) => { for (const a of [...M.on.keys()]) if (all || !allies.includes(a)) dismount(a); };
FIELD.steps.push(() => clean(false));
FIELD.leave = () => clean(true);   // (another place: speeder/drive.js roadBuilt)
export const mateSeats = () => [...M.on.values()];
