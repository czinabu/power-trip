// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HERO'S SPEEDER: how it is steered, what it hits, and the body on it. It is a RIDE (player/ride.js), so it has his feet
   and nothing else: his blade, his guns and his powers go on as they do on foot. A and D cross the road, W and S move him up
   and back among the riders, SPACE hops, SHIFT with a direction throws the speeder sideways into whoever is there and
   without one is the boost, and F beside a rider leaps onto his (data/speeder.js DRIVE).
   x is across the road (+ his left), a is metres ahead of the middle, y the height of the bike over its hover. */

import * as THREE from 'three';
import { G, player, keys, shared, isGunner } from '../state.js';
import { DRIVE, RIDE, DARK, SKIFF } from '../data/speeder.js';
import { D, FIELD, onRoad, riding } from './state.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { ROAD, segAt, at, placeOf, runRoad, halfAt, kappa, blockIn, stopRoad } from './road.js';
import { layScenery, dropScenery } from './scenery.js';
import { makeBike, bikeOf } from './bikes.js';
import { seatBody, gripHand } from './seat.js';
import { startRide } from '../player/ride.js';
import { playerPos, fwd } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { padMove } from '../engine/gamepad.js';
import { clamp, rand, V3 } from '../utils.js';
import { burst, SWEEP } from '../fx/particles.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { rumble } from '../engine/rumble.js';
import { maxHp } from '../player/helpers.js';
import { floater } from '../fx/floaters.js';
import { S } from '../audio/sfx.js';
import { connected, net } from '../net/session.js';

export const nose = () => 1.7;

/* ---------- on and off ---------- */
function mount(){
  dropBike();
  const seat = connected() ? net.slot : 0;   // (two of you start side by side)
  Object.assign(D, { x: connected() ? [2.2, -2.2, 5.4, -5.4][seat] || 0 : 0, a: -4, vx: 0, va: 0, y: 0, vy: 0, roll: 0, yaw: 0, pitch: 0, dive: 0, slamT: 0, slamCd: 0, boostT: 0, boostCd: 0, crashT: 1, scrapeT: 0, slow: 1, leap: null, leapCd: 0, grip: 0 });
  setBike(bikeOf(G.hero));
  startRide({ kind: 'bike', keep: true, face: 0, step, jump: hop, dodge });
}
export function setBike(kind){ dropBike(); D.bike = makeBike(kind); D.bike.g.name = 'hero-speeder'; shared.arenaGroup.add(D.bike.g); }
export function dropBike(){ if (D.bike) D.bike.drop(); D.bike = null; }

/* ---------- what the hands do ---------- */
// the way the keys (or the stick) point, on the road: [across, along]. Looking back over your shoulder, your right is still your right
function steerWant(){
  let s = (keys['a'] ? 1 : 0) - (keys['d'] ? 1 : 0), f = (keys['w'] ? 1 : 0) - (keys['s'] ? 1 : 0);
  if (padMove.on){ s = -padMove.x; f = padMove.y; }
  if (player.still || player.downed || shared.handsFull) return [0, 0];
  if (Math.cos(G.yaw - (player.ride ? player.ride.face : 0)) < -0.25){ s = -s; f = -f; }
  return [s, f];
}
function hop(){
  if (player.downed || D.leap || D.y > 0.02 || D.vy > 0) return true;
  D.vy = DRIVE.hop.v; S.dash(); burst(V3(playerPos().x, 0.3, playerPos().z), 0xe8c8a0, 7, 3, 1.5, 0.9);
  return true;
}
function safe(t){ player.dashT = Math.max(player.dashT || 0, t); player.dashStartT = G.gt; player.dashSoftFrom = player.dashSoftUntil = 0; player.dodgeKind = 'dash'; }
export function slamTo(s){ D.slamT = DRIVE.slam.t; D.slamCd = DRIVE.slam.cd; D.slamDir = s; D.hit.clear(); safe(DRIVE.slam.safe); S.dash(); }
function dodge(){
  if (player.downed || D.leap || G.mode !== 'play') return;
  const s = Math.sign(Math.round(steerWant()[0] * 1.4));
  if (s){
    if (D.slamCd <= 0) slamTo(s);
  } else {
    if (D.boostCd > 0) return;
    D.boostT = DRIVE.boost.t; D.boostCd = DRIVE.boost.cd; safe(DRIVE.boost.safe); S.dash(); rumble(0.5, 0.6, 160);
  }
}

/* ---------- one frame of riding ---------- */
function step(r, dt, pp){
  // (whatever a move on foot would have started, there is no ground here to do it on)
  player.slamming = false; player.airCut = player.flip = player.mantle = player.hang = player.wallRun = player.cover = null; player.gliding = player.jetActive = player.hovering = player.boosting = player.sprinting = false; player.slideT = 0;
  let [ws, wf] = steerWant(); const half = halfAt(ROAD.d + D.a) - DRIVE.body, k = kappa(ROAD.d + D.a), a0 = D.a;
  D.slamCd = Math.max(0, D.slamCd - dt); D.leapCd = Math.max(0, D.leapCd - dt); D.boostCd = Math.max(0, D.boostCd - dt); D.boostT = Math.max(0, D.boostT - dt); D.crashT = Math.max(0, D.crashT - dt); D.scrapeT = Math.max(0, D.scrapeT - dt);
  D.slow += (1 - D.slow) * Math.min(1, dt * 1.4);
  if (D.leap) return leapStep(r, dt, pp);
  // a blade wants to be close: swing at a rider beside you and the speeder closes with him
  if (!ws && player.atkT > 0 && FIELD.beside){ const s = FIELD.beside(DRIVE.cut.from); if (s && Math.abs(s) > DRIVE.cut.to) ws = Math.sign(s) * DRIVE.cut.pull; }
  // across
  if (D.slamT > 0){ D.slamT -= dt; D.vx = D.slamDir * DRIVE.slam.v * (0.35 + 0.65 * D.slamT / DRIVE.slam.t); slamHit(); }
  else D.vx += (ws * DRIVE.side - D.vx) * (1 - Math.exp(-DRIVE.sideEase * dt));
  D.x += (D.vx - k * 100 * RIDE.drift * (ROAD.v / RIDE.speed)) * dt;
  // along
  const home = wf || D.boostT > 0 ? 0 : (0 - D.a) * DRIVE.home;
  let va = wf * DRIVE.fore + home + (D.boostT > 0 ? DRIVE.boost.v : 0);
  if (player.downed) va = (-5 - D.a) * 0.8;
  D.va += (va - D.va) * (1 - Math.exp(-DRIVE.foreEase * dt));
  D.a = clamp(D.a + D.va * dt, DRIVE.z[0], DRIVE.z[1]);
  if ((D.a <= DRIVE.z[0] && D.va < 0) || (D.a >= DRIVE.z[1] && D.va > 0)) D.va = 0;
  // up
  if (D.y > 0 || D.vy > 0){ D.y += D.vy * dt; D.vy -= DRIVE.hop.g * dt; if (D.y <= 0){ D.y = 0; if (D.vy < -5) S.land(0.2); D.vy = 0; D.dive = 0.18; burst(V3(pp.x, 0.2, pp.z), 0xe8c8a0, 6, 3, 1, 0.9); } }
  D.dive = Math.max(0, D.dive - dt * 0.8);
  // the edge of the road
  if (Math.abs(D.x) > half){
    const s = Math.sign(D.x); D.x = s * half; if (D.vx * s > 0) D.vx = -s * DRIVE.scrape.push * (D.slamT > 0 ? 1.6 : 1); D.slamT = 0;
    if (D.scrapeT <= 0){ D.scrapeT = DRIVE.scrape.every; hurt(DRIVE.scrape.dmg, s, true); at(D.x + s * 0.9, D.a, 0.8, _p); burst(_p, 0xffc070, 9, 5, 3, 0.6); S.dash(); G.shake = Math.max(G.shake, 0.25); rumble(0.5, 0.3, 90); }
  }
  // what is in the way
  const o = D.crashT <= 0 && !player.downed && blockIn(D.x, ROAD.d + a0 - 0.4, ROAD.d + D.a + nose(), DRIVE.body * 0.8, D.y);
  if (o && !(o.mine && !o.hot)){ const m = FIELD.hitBlock && FIELD.hitBlock(o); if (m){ D.crashT = 0.6; D.vy = 4.5; D.y = Math.max(D.y, 0.02); hurt(m, 0); rumble(1, 0.8, 240); } else crash(o); }
  place(r, dt, pp);
  return false;
}
const _p = { x: 0, y: 0, z: 0, yaw: 0 };
function hurt(dmg, side, silent){ const p = playerPos(); return hurtPlayer(dmg, V3(p.x + side * 2, 1, p.z), !!silent, false, true, { unblockable: true }); }
function crash(o){
  const s = Math.sign(D.x - o.x) || 1;
  D.crashT = DRIVE.crash.safe; D.va = -DRIVE.crash.back; D.vx = s * DRIVE.crash.side; D.slamT = D.boostT = 0; D.slow = DRIVE.crash.slow; D.dive = 0.4;
  at(D.x, D.a + 1.6, 0.9, _p); burst(_p, 0xffb060, 16, 8, 5, 1); burst(_p, 0xc8885c, 14, 6, 4, 1.6); spawnHitSpark(V3(_p.x, 0.9, _p.z), 0xffd090, 1.8);
  S.heavy(); G.shake = Math.max(G.shake, 0.8); G.hitstop = Math.max(G.hitstop, 0.05); rumble(1, 0.7, 260);
  if (o.h < 2.2){ o.gone = true; }   // (a boulder, a cart: it goes to pieces under you)
  hurt(DRIVE.crash.dmg, -s);
}
function slamHit(){ const q = FIELD.slam && FIELD.slam(D.x, D.a, D.slamDir, D.hit); if (q){ D.vx = -D.slamDir * 3; D.slamT = 0; G.shake = Math.max(G.shake, 0.5); G.hitstop = Math.max(G.hitstop, 0.05); rumble(0.9, 0.5, 160); } }

/* F beside a rider: up off the one saddle and down onto the other. target: { x, a, kind, taken() } kept up to date by riders.js */
export function leapTo(q){
  D.leap = { q, t: 0, x: D.x, a: D.a, y: D.y, from: D.bike, bx: D.x, ba: D.a }; safe(DRIVE.leap.time + DRIVE.leap.safe); S.jump(); D.slamT = D.boostT = 0;
}
function leapStep(r, dt, pp){
  const L = D.leap, q = L.q, u = Math.min(1, (L.t += dt) / DRIVE.leap.time), e = u * u * (3 - 2 * u);
  // the empty speeder he left: it runs wide and falls behind
  L.ba -= (4 + L.t * 26) * dt; at(L.bx, L.ba, 0, _p); L.from.g.position.set(_p.x, DRIVE.hover - L.t * 0.5, _p.z); L.from.g.rotation.set(0.1 * L.t, _p.yaw, L.t * 1.6 * (L.x > q.x ? -1 : 1));
  D.x = L.x + (q.x - L.x) * e; D.a = L.a + (q.a - L.a) * e; D.y = L.y * (1 - u) + DRIVE.leap.high * 4 * u * (1 - u);
  at(D.x, D.a, 0, _p); pp.set(_p.x, D.y, _p.z); player.group.rotation.y = r.face = _p.yaw;
  if (u >= 1){
    const kind = q.kind; D.leap = null; D.leapCd = DRIVE.leap.cd; D.vx = D.va = 0; D.y = D.vy = 0; D.boostCd = 0; D.crashT = 0.5; D.dive = 0.3; setBike(kind);
    if (q.taken) q.taken();
    player.hp = Math.min(maxHp(), player.hp + DRIVE.leap.heal); floater(V3(pp.x, 1, pp.z), '+' + DRIVE.leap.heal, '#7bffae'); G.shake = Math.max(G.shake, 0.35); S.land(0.5); rumble(0.7, 0.4, 120);
    place(r, 0, pp);
  }
  return false;
}
// the bike under him, and him over the bike
function place(r, dt, pp){
  const e = 1 - Math.exp(-9 * dt), k = kappa(ROAD.d + D.a), t = G.gt;
  D.roll += (-D.vx / DRIVE.side * DRIVE.lean - k * RIDE.bank - (player.downed ? 0.12 : 0) - D.roll) * e;
  D.yaw += (D.vx / DRIVE.side * DRIVE.yaw - D.yaw) * e;
  D.pitch += (-D.va * 0.008 - D.vy * 0.03 + D.dive * 0.5 - (D.boostT > 0 ? 0.07 : 0) - D.pitch) * e;
  at(D.x, D.a, 0, _p);
  const wob = D.crashT > 0 ? Math.sin(t * 24) * 0.12 * Math.min(1, D.crashT) : 0;
  pp.set(_p.x, D.y, _p.z); r.face = _p.yaw + D.yaw; r.ground = 0;
  D.bike.g.position.set(_p.x, DRIVE.hover + D.y + Math.sin(t * 5.3) * DRIVE.bob + Math.sin(t * 13.7) * DRIVE.bob * 0.35 - D.dive * 0.5, _p.z);
  D.bike.g.rotation.set(D.pitch + wob * 0.5, r.face, D.roll + wob);
  D.bike.step(t, clamp(0.35 + ROAD.v / RIDE.boostSpeed * 0.25 + (D.boostT > 0 ? 0.55 : 0) + Math.max(0, D.va) * 0.02, 0, 1.3));
}

// the view stays between the walls, and out of the war skiff's hull (engine/camera.js)
const _l = {};
shared.rideLens = v => {
  if (!onRoad()) return;
  placeOf(v.x, v.z, _l); const h = halfAt(ROAD.d + _l.ahead) + 0.35, Q = FIELD.deck; let x = _l.x;
  if (Q && Math.abs(_l.ahead - Q.a) < SKIFF.long + 1.6 && Math.abs(x - Q.x) < SKIFF.half + 0.9 && v.y < SKIFF.deck + 2.4) x = Q.x + (D.x < Q.x ? -1 : 1) * (SKIFF.half + 0.9);
  x = clamp(x, -h, h); if (x === _l.x) return;
  at(x, _l.ahead, 0, _p); v.x = _p.x; v.z = _p.z;
};

/* ---------- his body (player/animation.js) ---------- */
const BUSY = () => player.atkT > 0 || player.castT > 0 || player.palmT > 0 || player.judgeT > 0 || player.blockHeld || player.mendT > 0 || player.barrierT > 0 && !isGunner() || player.flaming || player.cueT > 0;
const _lean = { x: 0, z: 0 };
const seated = () => D.free ? Math.max(0, Math.min(1, D.free.on * 1.6 - 0.6)) : 1;   // (swinging up onto his own: free.js)
export function saddle(){   // once the legs are done: the arms aim from here
  if (!D.bike || !riding()) return;
  if (D.leap) return;
  const w = seated();
  const calm = !BUSY() && !(player.aiming > 0) && !player.firing && !player.zoom;
  D.sway += ((calm ? 0.34 : 0.1) - D.sway) * 0.1;
  const turn = Math.cos(player.faceYaw - player.ride.face);
  _lean.x = D.sway * Math.max(0, turn); _lean.z = -D.roll * 0.45 * turn * -1;   // (the rig is mirrored on x)
  if (player.downed){ _lean.x = 0.9; _lean.z = 0; }
  seatBody(player, D.bike, w, _lean);
}
export function saddleLast(dt){
  if (!D.bike || !riding() || D.leap) return;
  seatBody(player, D.bike, seated(), _lean); if (seated() < 1) return;
  const two = isGunner() && (player.aiming > 0 || player.firing || player.zoom || player.blockHeld), off = !isGunner() && player.offSaber && player.offSaber.visible;
  D.grip += ((BUSY() || two || off ? 0 : 1) - D.grip) * Math.min(1, dt * 11);
  gripHand(player, D.bike, player.downed ? 1 : D.grip);
}

/* the dark of the mine, let down as the riders go in and up again as they come out */
let dark = false;
function gloom(dt){
  const inside = onRoad() && segAt(ROAD.d + 4).kind === 'mine' && segAt(ROAD.d - 30).kind === 'mine' || onRoad() && dark && segAt(ROAD.d + 26).kind === 'mine' && segAt(ROAD.d).kind === 'mine';
  if (inside && !dark){ dark = true; setMood(DARK.mood); }
  if (!dark) return;
  MOOD.k = clamp(MOOD.k + (inside ? dt : -dt) * DARK.ease, 0, 1);
  if (!inside && MOOD.k <= 0){ dark = false; setMood(null); }
}

/* ---------- once a frame, before the hero moves (main.js) ---------- */
export function updateRide(dt, live = true){
  SWEEP.ground = onRoad() ? ROAD.v : 0; SWEEP.v = SWEEP.ground * 0.6;
  if (!onRoad()){ if (D.bike && !D.free) dropBike(); if (dark){ dark = false; setMood(null); } return; }
  if (dt > 0){
    const want = FIELD.want != null ? FIELD.want : D.boostT > 0 ? RIDE.boostSpeed : RIDE.speed;
    const pace = FIELD.pace && FIELD.pace();
    runRoad(dt, pace ?? want * D.slow, pace != null);
    layScenery();
    if (shared.rideSky) shared.rideSky.rotation.y = -ROAD.turn;
    for (const f of FIELD.steps) f(dt);
    gloom(dt);
  }
  if (live && G.mode === 'play' && !player.ride && player.group.visible) mount();
  else if (dt > 0 && G.mode !== 'play' && riding()) place(player.ride, dt, playerPos());
}
// a new place (main.js, world/arena.js arenaBuilt): the old road goes with the old one. Its own is laid by its builder, before this
export function roadBuilt(){
  if (riding()) player.ride = null;
  if (FIELD.leave) FIELD.leave();
  dropBike(); D.free = null; shared.rideView = null;
  if (shared.arenaLevel && shared.arenaLevel.ride) return;
  if (ROAD.on){ stopRoad(); dropScenery(); }
  shared.rideSky = null;
}
