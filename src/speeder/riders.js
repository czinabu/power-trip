// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE RIDERS AFTER YOU. Each is one of the game's own foes with a speeder under him (e.saddle), so everything a hero can do to
   a foe on foot he can do to one of these; what he does himself is here, in place of his walking about (enemies/ai.js calls
   riderStep before any of that). What takes him out of the saddle finishes him: his speeder goes end over end and up in
   flames, and he is left lying on the road, falling behind at the speed of it.
     gun   rides ahead and shoots back over his shoulder, a burst at a time
     ram   comes up alongside, swings out wide (the tell) and throws himself at you. Swing into him first, hop, drop back, or guard
     mine  far ahead, laying charges on the road
   Somewhere on the road means x across it and a metres ahead of its middle, as the hero's own (drive.js). */

import * as THREE from 'three';
import { G, player, shared, enemies } from '../state.js';
import { RIDERS, RIDER, DRIVE, RIDE, COURIER } from '../data/speeder.js';
import { ROAD, at, placeOf, halfAt, kappa, blockIn } from './road.js';
import { makeBike } from './bikes.js';
import { D, FIELD, onRoad, riding } from './state.js';
import { leapTo } from './drive.js';
import { seatLegs } from './seat.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { damageEnemy, telegraphWindup, easeWeaponHome, hostileTargetFor } from '../enemies/damage.js';
import { fireAt } from '../enemies/fire.js';
import { heroFor } from '../enemies/targets.js';
import { updateUpper } from '../enemies/upper.js';
import { LEG_E } from '../enemies/mesh.js';
import { hurtPlayer } from '../player/damage.js';
import { playerPos } from '../player/helpers.js';
import { clamp, rand, V3 } from '../utils.js';
import { burst } from '../fx/particles.js';
import { explosion } from '../fx/ink.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { tellFx } from '../fx/tells.js';
import { S } from '../audio/sfx.js';

export const FIELD_OF = { slots: {}, wrecks: [], n: 0 };
const _p = { x: 0, y: 0, z: 0, yaw: 0 }, _q = {}, _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
export const mounted = e => !!(e && e.saddle && !e.dead);

/* ---------- getting on ---------- */
const roleOf = t => t.grenade ? 'mine' : t.ranged ? 'gun' : 'ram';
/* a foe just made becomes one of them (enemies/spawn.js, on the road). o: { role, x, a, bike } */
export function mountFoe(e, o = {}){
  if (!onRoad() || e.t.beast || e.saddle) return e;
  const role = o.role || roleOf(e.t), K = RIDERS[role] || RIDERS.gun, ahead = role !== 'ram', half = halfAt(ROAD.d) - 1.4;
  const S0 = e.saddle = { role, x: o.x ?? rand(-half, half), a: o.a ?? (ahead ? RIDER.from + rand(0, 8) : RIDER.late - rand(0, 6)), vx: 0, va: 0, y: 0, roll: 0, yaw: 0, slot: -1, cd: rand(0.4, 1.4), shoved: 0, tell: 0, hit: 0, touched: 0, side: Math.random() < 0.5 ? -1 : 1, dodge: 0, miss: new Set(), t: rand(0, 9), bike: null };
  S0.kind = o.bike || (e.t.heavy ? 'courier' : K.bike || 'scout');
  if (role !== 'hand'){ S0.bike = makeBike(S0.kind); shared.arenaGroup.add(S0.bike.g); }
  e.state = 'chase'; e.st = 0; e.way = ''; e.wayBusy = false; e.home = null; e.group.rotation.order = 'YXZ';
  if (S0.bike) placeRider(e, 0);
  return e;
}
export function sendRider(role, o = {}){
  const K = RIDERS[role];
  spawnEnemy(o.type || K.type, V3(0, 0, 60), { plain: true, quiet: true, foot: true, named: !!o.named, dress: o.dress });
  return mountFoe(enemies[enemies.length - 1], { ...o, role });
}
const takeSlot = (e, S0, K) => { if (S0.slot >= 0 || !K.slots) return; const used = new Set(enemies.filter(o => o !== e && mounted(o) && o.saddle.role === S0.role).map(o => o.saddle.slot)); let best = -1; K.slots.forEach((s, i) => { if (best < 0 && !used.has(i)) best = i; }); S0.slot = best < 0 ? Math.floor(rand(0, K.slots.length)) : best; };
const busyNow = () => enemies.reduce((n, o) => n + (mounted(o) && (o.state === 'windup' || o.state === 'strike' || o.saddle.left > 0) ? 1 : 0), 0);

/* ---------- one of them, one frame ---------- */
const OFF = { ragdoll: 1, knockdown: 1, grasped: 1, fade: 1, getup: 1, yield: 1, spared: 1, held: 1 };
export function riderStep(e, dt){
  const S0 = e.saddle;
  if (e.swept) return sweepBody(e, dt);
  if (!S0) return false;
  if (e.dead || OFF[e.state]){ unhorse(e); return e.dead ? sweepBody(e, dt) : false; }
  const K = RIDERS[S0.role] || {};
  S0.t += dt; S0.cd -= dt; S0.shoved = Math.max(0, S0.shoved - dt);
  if (e.flinch > 0) e.flinch -= dt;
  if (e.stunT > 0) S0.cd = Math.max(S0.cd, 0.3);
  // what a blow or a shove would have moved him on foot throws his speeder about instead
  if (e.nudge){ S0.vx += e.nudge.x * 7; S0.va += e.nudge.z * 7; e.nudge = null; }
  if (e.skid){ S0.vx += e.skid.x * 1.5; S0.va += e.skid.z * 1.2; S0.shoved = 0.8; e.skid = null; }
  if (e.hr){ S0.roll += clamp(e.hr.vz * 0.012, -0.2, 0.2); e.hr.x = e.hr.z = e.hr.y = e.hr.vx = e.hr.vz = e.hr.vy = 0; }
  const hero = heroFor(e), foe = e.converted ? hostileTargetFor(e) : null, tgt = foe ? foe.pos : e.converted ? null : hero.pos;
  const T = hero.local ? (_q.x = D.x, _q.ahead = D.a, _q) : placeOf(hero.pos.x, hero.pos.z, _q), hx = T.x, ha = T.ahead;
  const frozen = e.state === 'stasis' || e.dummy;
  if (e.state === 'stasis' && e.st <= 0) e.state = 'chase';
  if (e.state === 'stagger' || e.state === 'recover'){ easeWeaponHome(e.group, dt); if (e.st <= 0) e.state = 'chase'; }
  let tx = S0.x, ta = S0.a, side = RIDER.side, ease = RIDER.ease;
  if (S0.role === 'hand') return handStep(e, S0, K, tgt, dt);
  if (FIELD.role && FIELD.role[S0.role]){ const w = FIELD.role[S0.role](e, S0, dt, tgt); if (w){ tx = w.x; ta = w.a; if (w.side) side = w.side; } }
  else if (frozen){ ta = S0.a - 6; }
  else if (S0.role === 'ram'){ const w = ramStep(e, S0, K, hx, ha, dt); tx = w.x; ta = w.a; if (w.side){ side = w.side; ease = 12; } }
  else {
    takeSlot(e, S0, K);
    const s = K.slots[S0.slot]; tx = s[0] + hx * 0.3 + Math.sin(S0.t * 0.7) * 1.2; ta = s[1] + Math.max(-2, ha * 0.5);
    const there = Math.abs(S0.a - ta) < 9;
    if (S0.role === 'gun') shoot(e, S0, K, tgt, dt, there);
    else if (there && e.state === 'chase' && S0.cd <= 0 && !e.converted && busyNow() < RIDER.busy){ e.state = 'windup'; e.wu = e.st = K.tell; S0.tell = 1; S.pin(e.group.position); }
    else if (e.state === 'windup' && e.st <= 0){ layMine(S0.x, ROAD.d + S0.a - 2.4); e.state = 'recover'; e.st = 0.4; S0.cd = rand(...K.rest); S0.tell = 0; }
    if (S0.role === 'mine' && e.state === 'windup') tx = hx;   // (he lines you up first)
  }
  // rocks: most of them he sees coming
  if (!frozen && !(S0.shoved > 0)){
    const o = blockIn(tx, ROAD.d + S0.a, ROAD.d + S0.a + RIDER.look, 1.5) || blockIn(S0.x, ROAD.d + S0.a, ROAD.d + S0.a + RIDER.look * 0.7, 1.4);
    if (o && !S0.miss.has(o.id)){
      if (!('r' + o.id in S0)) S0['r' + o.id] = S0.sure || Math.random() < RIDER.miss;
      if (S0['r' + o.id]){ const h = halfAt(o.s) - 1.3, l = o.x + o.r + 1.7, r = o.x - o.r - 1.7; tx = l > h ? r : r < -h ? l : Math.abs(l - S0.x) < Math.abs(r - S0.x) ? l : r; side = Math.max(side, 13); }
    }
  }
  // each other, and you
  if (!frozen) for (const o of enemies){ if (o === e || !mounted(o) || !o.saddle.bike) continue; const dx = S0.x - o.saddle.x, da = S0.a - o.saddle.a; if (Math.abs(da) < 4.6 && Math.abs(dx) < RIDER.apart){ tx += (Math.sign(dx) || (e.nid > o.nid ? 1 : -1)) * (RIDER.apart - Math.abs(dx)) * 1.6; } }
  if (e.state !== 'strike' && hero.local && !D.leap && Math.abs(S0.a - D.a) < 4 && Math.abs(S0.x - D.x) < 2.1 && !(D.slamT > 0)) tx += (Math.sign(S0.x - D.x) || 1) * 2.4;
  const half = halfAt(ROAD.d + S0.a) - 1.05;
  if (!(S0.shoved > 0)) tx = clamp(tx, -half, half);
  const wx = S0.shoved > 0 ? 0 : clamp((tx - S0.x) * 3, -side, side), wa = frozen && e.state === 'stasis' ? -5 : clamp((ta - S0.a) * 1.4, -RIDER.fore - (S0.a > 30 ? 14 : 0), RIDER.fore + (S0.a < -8 ? 14 : 0));
  S0.vx += (wx - S0.vx) * (1 - Math.exp(-(S0.shoved > 0 ? 1.6 : ease) * dt)); S0.va += (wa - S0.va) * (1 - Math.exp(-RIDER.ease * dt));
  const a0 = S0.a; S0.x += S0.vx * dt; S0.a += S0.va * dt;
  // into the wall, or a rock
  if (Math.abs(S0.x) > half){
    const s = Math.sign(S0.x), hard = S0.shoved > 0 && S0.vx * s > 5; S0.x = s * half;
    if (hard && !S0.sure){ wreckRider(e, s); return sweepBody(e, dt); }
    S0.vx = -s * 2; burst(e.group.position, 0xffc070, 3, 4, 2, 0.5);
  }
  const o = blockIn(S0.x, ROAD.d + a0 - 0.4, ROAD.d + S0.a + 1.6, 0.75, S0.y);
  if (o && !S0.sure && !(o.mine && !o.hot)){ if (o.h < 2.2 || o.mine) o.gone = true; if (o.mine) mineGoes(o, false); wreckRider(e, Math.sign(S0.x - o.x) || 1); return sweepBody(e, dt); }
  if (S0.shoved > 0) for (const q of enemies) if (q !== e && mounted(q) && q.saddle.bike && Math.abs(q.saddle.a - S0.a) < 3 && Math.abs(q.saddle.x - S0.x) < 1.7 && (q.saddle.x - S0.x) * S0.vx > 0 && !(q.saddle.shoved > 0)){ q.saddle.vx = S0.vx * 0.9; q.saddle.shoved = 0.6; S0.vx *= 0.3; S.heavy(); damageEnemy(q, 26, V3(Math.sign(S0.vx || 1), 0, 0), 2, false, false, { launch: false }); }
  if (e.dead) { unhorse(e); return sweepBody(e, dt); }
  placeRider(e, dt, tgt);
  return true;
}
/* the gunner's bursts: a lamp on the gun first, then the shots */
function shoot(e, S0, K, tgt, dt, there){
  if (S0.left > 0){ if ((S0.gapT -= dt) <= 0 && tgt){ S0.left--; S0.gapT = K.gap; fireAt(e, tgt, K.spread, false, 0.75); if (!S0.left){ e.state = 'recover'; e.st = 0.4; S0.cd = rand(...K.rest); S0.tell = 0; } } return; }
  if (e.state === 'windup'){ S0.tell = 1; if (Math.random() < dt * 24) burst(_v.set(e.group.position.x, e.group.position.y + 1.5, e.group.position.z), 0xff6a3a, 1, 1, 1, 0.5); if (e.st <= 0){ S0.left = K.burst; S0.gapT = 0; e.state = 'strike'; } return; }
  if (e.state === 'chase' && there && tgt && S0.cd <= 0 && !(e.stunT > 0) && (e.converted || busyNow() < RIDER.busy)){ e.state = 'windup'; e.wu = e.st = K.tell; S.pin(e.group.position); }
}
/* alongside: hold off, swing out, and in */
const _w = { x: 0, a: 0, side: 0 };
function ramStep(e, S0, K, hx, ha, dt){
  _w.side = 0; const s = S0.side;
  if (e.state === 'windup'){   // out wide, his lamp on you
    _w.x = hx + s * 5.6; _w.a = ha + 0.4; _w.side = 8; S0.tell = 1;
    if (e.st <= 0){ e.state = 'strike'; e.st = 0.5; S0.struck = false; e.struck = false; S0.hit++; S.whoosh(e.group.position, true, true); }
  } else if (e.state === 'strike'){
    _w.x = hx - s * 3; _w.a = ha; _w.side = 21; S0.tell = 1; ramTouch(e);
    if (e.st <= 0 || S0.struck){ e.state = 'recover'; e.st = 0.7; S0.tell = 0; S0.cd = rand(...K.rest); S0.side = Math.sign(S0.x - hx) || s; }
  } else {
    S0.tell = 0; const h = halfAt(ROAD.d + S0.a) - 1.2; if (Math.abs(hx + s * 4.4) > h && Math.abs(hx - s * 4.4) < h) S0.side = -s;
    const mates = enemies.filter(o => o !== e && mounted(o) && o.saddle.role === 'ram' && o.saddle.side === S0.side && o.nid < e.nid).length;
    _w.x = hx + S0.side * (4.4 + mates * 2.6); _w.a = ha + 0.5 - mates * 3.5;
    if (e.state === 'chase' && !e.dummy && !(e.stunT > 0) && S0.cd <= 0 && !e.converted && !mates && Math.abs(S0.a - ha) < 2.5 && Math.abs(S0.x - _w.x) < 2 && busyNow() < RIDER.busy){ e.state = 'windup'; e.wu = e.st = K.tell; telegraphWindup(e); tellFx('parry', e.group.position, 2.4, K.tell); }
  }
  return _w;
}
/* his speeder into yours, on the screen whose hero it is */
export function ramTouch(e){
  const S0 = e.saddle; if (S0.touched === S0.hit || !riding() || D.leap || Math.abs(S0.x - D.x) > 2.05 || Math.abs(S0.a - D.a) > 3.4) return;
  if (D.y > 0.85) return;   // over the top of him
  const K = RIDERS.ram, dir = Math.sign(D.x - S0.x) || 1;
  S0.touched = S0.hit; S0.struck = true; if (e.net && NET_RIDE.send) NET_RIDE.send('hit', e);
  if (D.slamT > 0 && D.slamDir === -dir){ slamInto(e, D.slamDir); return; }   // you were on your way into him
  const r = hurtPlayer(K.dmg * (e.t.heavy ? 1.6 : 1), e.group.position, false, true, false, { by: e });
  if (r === 'parried' || r === 'blocked'){ S0.vx = -dir * 15; S0.shoved = 0.7; spawnHitSpark(V3((D.x + S0.x) / 2, 1.3, playerPos().z), 0xffe0a0, 1.4); return; }
  if (r === 'none' && player.dashT > 0) return;
  D.vx = dir * K.shove; S0.vx = -dir * 7; S.heavy(); G.shake = Math.max(G.shake, 0.5);
  spawnHitSpark(V3(playerPos().x - dir * 0.9, 1, playerPos().z), 0xffc080, 1.5);
}
function thrown(e, dir){
  const S0 = e.saddle, A = DRIVE.slam; S0.vx = dir * A.shove; S0.shoved = 0.9; e.state = 'stagger'; e.st = 0.9; S0.left = 0; S0.tell = 0;
  S.heavy(); spawnHitSpark(V3(e.group.position.x - dir * 0.8, 1, e.group.position.z), 0xffd090, 1.7); burst(e.group.position, 0xffb060, 10, 7, 3, 0.7);
  damageEnemy(e, A.dmg, V3(dir, 0, 0), 2, false, false, { launch: false });
}
// your speeder thrown sideways into whoever is there (drive.js)
FIELD.slam = (x, a, dir, hit) => {
  let n = 0;
  for (const e of enemies){ if (!mounted(e) || !e.saddle.bike || hit.has(e)) continue; const dx = (e.saddle.x - x) * dir; if (dx < -0.4 || dx > DRIVE.slam.reach || Math.abs(e.saddle.a - a) > 3.5) continue; hit.add(e); slamInto(e, dir); n++; }
  if (FIELD.skiff) n += FIELD.skiff(x, a, dir) || 0;
  return n;
};
const slamInto = (e, dir) => { if (!e.net) return thrown(e, dir); if (NET_RIDE.send) NET_RIDE.send('slam', e, dir); S.heavy(); spawnHitSpark(V3(e.group.position.x - dir * 0.8, 1, e.group.position.z), 0xffd090, 1.7); };
/* a co-op guest's own doing, judged on their screen and told to the host (net/foefire.js 'twt'), whose riders they are */
export const NET_RIDE = { send: null, heard(a){
  const [, what, nid, dir] = a, e = enemies.find(q => q.nid === nid); if (!e || !e.saddle) return;
  if (what === 'slam') thrown(e, dir < 0 ? -1 : 1); else if (what === 'hit') e.saddle.struck = true;
  else if (what === 'leap'){ const w = e.saddle.onLeap; if (w && w(e) === false) return; e.stole = true; if (e.saddle.bike){ e.saddle.bike.drop(); e.saddle.bike = null; } damageEnemy(e, 9999, V3(1, 0, -0.4), 13, true); }
} };
FIELD.beside = within => { let b = 0, bd = within; for (const e of enemies) if (mounted(e) && e.saddle.bike && !e.converted && Math.abs(e.saddle.a - D.a) < 4){ const dx = e.saddle.x - D.x; if (Math.abs(dx) < bd){ bd = Math.abs(dx); b = dx; } } return b; };
// F: the rider he would leap to
export function leapTarget(){
  if (!riding() || D.leap || player.downed || player.atkT > 0) return null;
  const r = DRIVE.leap.reach[G.hero] || DRIVE.leap.r; let best = null, bd = 9;
  for (const e of enemies){ if (!mounted(e) || !e.saddle.bike || e.converted || D.leapCd > 0 && !e.saddle.leapR) continue; const S0 = e.saddle, dx = S0.x - D.x, da = S0.a - D.a, far = S0.leapR || r, d = Math.hypot(dx, da * (S0.leapR ? 1 : 0.75)) / far; if (d < 1 && da > -3 && d < bd){ bd = d; best = e; } }
  return best;
}
export function leapOffer(){
  const e = leapTarget(); if (!e) return null;
  return { ride: true, words: e.saddle.words || 'LEAP', act: () => leapOn(e) };
}
export function leapOn(e){
  const S0 = e.saddle, q = { get x(){ return S0.x; }, get a(){ return S0.a; }, kind: S0.kind, taken(){
    if (e.net){ if (S0.bike){ S0.bike.drop(); S0.bike = null; } if (NET_RIDE.send) NET_RIDE.send('leap', e); return; }
    const w = S0.onLeap; if (w && w(e) === false) return;
    if (e.dead || !e.saddle){ return; }
    const b = S0.bike; S0.bike = null; if (b) b.drop();   // (his is yours now)
    e.stole = true;
    damageEnemy(e, 9999, V3(D.x > 0 ? -1 : 1, 0, -0.4), 13, true);
  } };
  e.saddle.held = G.gt + DRIVE.leap.time + 0.1; leapTo(q);
}

/* ---------- where he is, and how he sits ---------- */
export function placeRider(e, dt, tgt){
  const S0 = e.saddle, b = S0.bike, k = kappa(ROAD.d + S0.a), q = 1 - Math.exp(-8 * dt);
  S0.roll += (-S0.vx / DRIVE.side * DRIVE.lean - k * RIDE.bank + (S0.shoved > 0 ? Math.sin(S0.t * 26) * 0.2 : 0) - S0.roll) * q;
  S0.yaw += (S0.vx / DRIVE.side * DRIVE.yaw - S0.yaw) * q;
  at(S0.x, S0.a, 0, _p); const yaw = _p.yaw + S0.yaw;
  b.g.position.set(_p.x, DRIVE.hover + S0.y + Math.sin(S0.t * 5.1) * DRIVE.bob, _p.z); b.g.rotation.set(-S0.va * 0.006, yaw, S0.roll); b.step(S0.t, S0.tell ? 1 : 0.5);
  // the man: his hips on the seat, turned as far toward you as a man in a saddle goes
  seatFoe(e, S0, b, yaw, dt, tgt);
}
/* a foe in the seat of the speeder b, which stands where it stands: facing yaw, leaning S0.roll (raiders.js has them in open country) */
export function seatFoe(e, S0, b, yaw, dt, tgt){
  const g = e.group, u = g.userData, q = 1 - Math.exp(-8 * dt), sc = g.scale.x, x = b.g.position.x, z = b.g.position.z;
  let off = 0; if (tgt) off = Math.atan2(Math.sin(Math.atan2(tgt.x - x, tgt.z - z) - yaw), Math.cos(Math.atan2(tgt.x - x, tgt.z - z) - yaw));
  const hip = clamp(off, -0.6, 0.6); S0.hip = (S0.hip || 0) + (hip - (S0.hip || 0)) * q;
  _v.set(0, 1, 0).applyEuler(_e.set(0, yaw, S0.roll * 0.6)); const seat = b.seat, sy = seat[1], sz = seat[2];
  g.rotation.set(0.12, yaw + S0.hip, S0.roll * 0.6);
  const top = _s.set(0, sy + 0.04, sz).applyEuler(b.g.rotation).add(b.g.position), H = LEG_E.hipY * sc;
  g.position.set(top.x - _v.x * H, top.y - _v.y * H, top.z - _v.z * H);
  if (u.vis){ u.vis.position.set(0, u.vis.userData.y0 || 0, 0); }
  updateUpper(e, g, dt, tgt, 'on');
  const rest = clamp(off - S0.hip, -1.25, 1.25), far = Math.max(0, Math.abs(rest) - 0.5) * Math.sign(rest); S0.twist = (S0.twist || 0) + (far - (S0.twist || 0)) * q;
  if (u.chest && dt > 0) u.chest.rotation.y += S0.twist;
  if (u.thighL) seatLegs(u.thighL.parent, [[u.thighL, u.shinL, u.footL], [u.thighR, u.shinR, u.footR]], b, LEG_E.hipY - LEG_E.kneeY, LEG_E.kneeY - LEG_E.ankY);
}
const _s = new THREE.Vector3();
const frozenHand = e => e.state === 'stasis' || e.dummy;
/* a man on the skiff's deck (skiff.js moves the skiff): he stands, and shoots */
function handStep(e, S0, K, tgt, dt){
  const q = FIELD.deck; if (e.net && !q) return true;
  if (!q || q.gone){ damageEnemy(e, 9999, V3(0, 0, -1), 10); unhorse(e); return sweepBody(e, dt); }
  q.spot(S0, _p); e.group.position.set(_p.x, _p.y, _p.z);
  if (!e.net && !frozenHand(e)) shoot(e, S0, K, tgt, dt, q.fires);
  let to = _p.yaw; if (tgt) to = Math.atan2(tgt.x - _p.x, tgt.z - _p.z); const d = Math.atan2(Math.sin(to - e.group.rotation.y), Math.cos(to - e.group.rotation.y));
  e.group.rotation.set(0, e.group.rotation.y + d * Math.min(1, dt * 7), S0.roll || 0); updateUpper(e, e.group, dt, tgt, 'on');
  return true;
}

/* ---------- two players: the host's riders on the other's screen ---------- */
const ROLES = ['gun', 'ram', 'mine', 'hand', 'courier'], BIKES = ['scout', 'courier', ''], r2 = n => Math.round(n * 100) / 100;
export const ridersSnap = () => enemies.filter(mounted).map(e => { const q = e.saddle; return [e.nid, ROLES.indexOf(q.role), BIKES.indexOf(q.bike ? q.kind : ''), r2(q.x), r2(q.a), q.tell ? 1 : 0, e.state === 'strike' ? 1 : 0, q.hit, q.words ? 1 : 0]; });
export function ridersSync(list){
  const on = new Map((list || []).map(r => [r[0], r]));
  for (const e of enemies){
    if (!e.net) continue;
    const r = on.get(e.nid), q = e.saddle;
    if (!r){ if (q){ unhorse(e); e.swept = false; } continue; }
    if (!q){ if (e.dead) continue; mountFoe(e, { role: ROLES[r[1]], x: r[3], a: r[4], bike: BIKES[r[2]] || undefined }); e.saddle.touched = r[7]; }
    const n = e.saddle; n.want = [r[3], r[4]]; n.tell = r[5]; n.striking = !!r[6]; n.hit = r[7]; n.words = r[8] ? 'TAKE HIS SPEEDER' : undefined; if (r[8]) n.leapR = COURIER.leap;
  }
}
// net/foes.js, for each of them, each frame: true when he is riding
export function riderPuppet(e, dt){
  const q = e.saddle; if (!q) return false;
  if (e.dead){ unhorse(e); e.swept = false; return false; }
  q.t += dt; if (q.want){ const k = 1 - Math.exp(-12 * dt), x0 = q.x, a0 = q.a; q.x += (q.want[0] - q.x) * k; q.a += (q.want[1] - q.a) * k; if (dt > 0){ q.vx += ((q.x - x0) / dt - q.vx) * k; q.va += ((q.a - a0) / dt - q.va) * k; } }
  if (q.striking) ramTouch(e);
  const p = heroFor(e); if (q.role === 'hand') return handStep(e, q, RIDERS.hand, null, dt);
  if (q.bike) placeRider(e, dt, p && p.pos);   // (none: taken from under him here, and the host is yet to say so)
  return true;
}

/* ---------- off it ---------- */
function unhorse(e){
  const S0 = e.saddle; if (!S0) return;
  e.saddle = null; e.swept = true; e.sweptAt = G.gt; e.hr = null; if (e.aimLine) e.aimLine.visible = false;
  if (S0.bike) FIELD_OF.wrecks.push({ b: S0.bike, x: S0.x, a: S0.a, y: S0.y, vx: S0.vx + rand(-3, 3), va: S0.va - 3, vy: rand(3, 6), roll: S0.roll, spin: rand(4, 8) * (Math.random() < 0.5 ? -1 : 1), t: 0, boom: rand(0.55, 0.95) });
  if (FIELD.fell) FIELD.fell(e, S0);
}
// into a rock or a wall: man and machine
function wreckRider(e, s){
  const p = e.group.position; S.heavy(); burst(p, 0xffb060, 14, 8, 5, 1);
  damageEnemy(e, 9999, V3(-s * 0.4, 0, -1), 16, true); if (e.saddle) unhorse(e);
  const w = FIELD_OF.wrecks[FIELD_OF.wrecks.length - 1]; if (w) w.boom = 0.05;
}
/* the road takes whatever isn't riding: he falls behind at the speed of it (his own fall is enemies/ai.js's) */
function sweepBody(e, dt){
  if (!onRoad()){ e.swept = false; return false; }
  const g = e.group, held = e.state === 'grasped';
  if (!held){ placeOf(g.position.x, g.position.z, _q); at(_q.x, _q.ahead, 0, _p); const v = ROAD.v * (g.position.y > 0.1 ? 0.62 : 1) * dt; g.position.x -= Math.sin(_p.yaw) * v; g.position.z -= Math.cos(_p.yaw) * v; }
  if (!e.dead && !held && (g.position.y <= 0.05 && G.gt - e.sweptAt > 0.15 || G.gt - e.sweptAt > 2.5)) damageEnemy(e, 9999, V3(0, 0, -1), 9, false);
  if (g.position.z < -70 || Math.abs(g.position.x) > 60){ if (!e.dead) damageEnemy(e, 9999, V3(0, 0, -1), 0); e.state = 'fade'; e.st = Math.min(e.st, 0); }
  return false;
}
/* charges on the road: they stand in it like any rock does (road.js), and go off under whoever rides over one */
export function layMine(x, s, id){ const o = { sort: 'mine', kind: 'mine', x, s, r: 0.75, h: 0.6, long: 0.6, mine: true, hot: false, at: G.gt, id: id || 1e6 + (++FIELD_OF.n) }; ROAD.rows.push(o); S.pin(V3(x, 0.4, s - ROAD.d)); return o; }
export function mineGoes(o, mine = true){
  o.gone = true; at(o.x, o.s - ROAD.d, 0.5, _p); const p = V3(_p.x, 0.5, _p.z); explosion(p, 2.6, false); S.boom(p, 0.8);
  if (!mine) return; G.shake = Math.max(G.shake, 0.7);
}
FIELD.hitBlock = o => { if (!o.mine) return false; mineGoes(o); return RIDER.mine.dmg; };

/* ---------- every frame, before the riders are moved (drive.js updateRide) ---------- */
FIELD.steps.push(dt => {
  for (const o of ROAD.rows) if (o.mine && !o.hot && G.gt - o.at > RIDER.mine.arm) o.hot = true;
  const L = FIELD_OF.wrecks;
  for (let i = L.length - 1; i >= 0; i--){
    const w = L[i]; w.t += dt; w.vy -= 20 * dt; w.y += w.vy * dt; if (w.y < -0.25){ w.y = -0.25; w.vy = Math.abs(w.vy) * 0.45; burst(w.b.g.position, 0xffb060, 3, 5, 3, 0.6); }
    w.x += w.vx * dt; w.va -= (w.boomed ? ROAD.v * 1.4 : 26) * dt; w.a += w.va * dt; w.roll += w.spin * dt;
    at(w.x, w.a, 0, _p); w.b.g.position.set(_p.x, DRIVE.hover + w.y, _p.z); w.b.g.rotation.set(Math.sin(w.t * 5) * 0.5 - w.t * 0.8, _p.yaw + w.t * w.spin * 0.25, w.roll);
    if (Math.random() < dt * 30) burst(w.b.g.position, 0x3a3436, 1, 1, 2, 1.4);
    if (!w.boomed && w.t > w.boom){ w.boomed = true; const p = w.b.g.position.clone(); explosion(p, 3, false); S.boom(p, 0.75); burst(p, 0xff9a40, 12, 9, 6, 1.1); G.shake = Math.max(G.shake, clamp(0.6 - Math.abs(w.a - D.a) * 0.02, 0, 0.5)); w.b.body.visible = false; }
    if (w.a < -60 || w.t > 3){ w.b.drop(); L.splice(i, 1); }
  }
});
export function clearRiders(){ for (const w of FIELD_OF.wrecks) w.b.drop(); FIELD_OF.wrecks.length = 0; for (const e of enemies) dropSaddle(e); }
export function dropSaddle(e){ if (e.saddle && e.saddle.bike) e.saddle.bike.drop(); e.saddle = null; }
