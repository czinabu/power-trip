// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WALKER TAKEDOWN: a set piece, run as the mission objective kind `walker` (data/missions.js has the fields, data/walker.js
// the numbers and words). A full-size walker strides along its path toward the line, shelling whoever it can see with
// its chin guns and letting troops down from its belly. Its feet are solid and plant where they land: under one as it
// comes down, you're stomped.
//
//   · TANGLE ITS LEGS: a tow point rides beside three of its feet, each a STYLED LOCK (game/locks.js) one hero hooks
//     fastest and anyone can. Hooked, the cable is in that hero's hands: run it round the leg, heave as the foot comes up,
//     and pull it tight. Then carry it on to the next leg and run it round them all: the feet are dragged together
//     (game/walker-cable.js). The walker feels each one: a heave cuts its step short, a leg caught makes
//     it stumble, and from then on it lists to that side and drags the foot. Reaching the end of its path fails the
//     objective (it starts again from where it came in).
//   · DOWN: three legs tangled, it trips on its own feet: the front goes, then the back, and its crew bails out. Set the charge on its
//     neck (a high lock again) before it tears the cables and gets back up (a couple of tow points to work again).
//   · DOWN FOR GOOD: the charge blows, it topples to one side (its shadow on the snow shows where: don't be under it)
//     and lies there as a wreck for the rest of the mission.
//
// Its body is game/walker-mesh.js. It's drawn the same on every screen. Its legs are planned by each screen from where its body is (each foot plants and
// stays put while the body walks over it, then swings ahead), with a two-bone reach from hip to foot. CO-OP: the host
// runs it (where it is, its phase, the tow points and their markers, the shells); a guest is sent walkerSnap in the
// mission's snapshot and poses its own copy from it. Each screen takes its own hero's hits (a shell, a stomp, the fall).

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { punchIn } from '../engine/camera.js';
import { G, player, solids, enemies } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players, targetable } from '../player/players.js';
import { showBanner } from '../ui/banners.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { explosion, sparks, puff, groundRing } from '../fx/ink.js';
import { S } from '../audio/sfx.js';
import { engine } from '../audio/sky.js';
import { footfall, legLift } from '../audio/stride.js';
import { eventAll, event } from '../audio/events.js';
import { blastAllies } from '../allies/squad.js';
import { makeBeacon, setMarkerColor, pulseMarker, setObjectiveHud, hostilesAlive, mmss } from './objectives.js';
import { LOCK, lockRate } from './locks.js';
import { ringMesh, discMesh, beamMesh, laneMesh, layBeam, layLane, hurtMe, shoveMe, meIn, hurtFoe, dispose } from './twists/kit.js';
import { WALKER, WALKER_TEXT as TXT } from '../data/walker.js';
import { newPace, paceTick } from './pacing.js';
import { costOf } from './lineups.js';
import { heroIn } from './objectives.js';
import { offerWork, takeWork, driveWork } from './handwork.js';
import { giveRoom, roomOf } from '../enemies/bubble.js';
import { ROOM } from '../data/duel-bubble.js';
import { BODY as B, LEGS, buildMesh, seeLegs } from './walker-mesh.js';
import { hookCable, workCable, dropCable, wayRound, holder, cableSnap, cableLook, drawCables, clearCables } from './walker-cable.js';
import { HAND, CABLE, CABLE_WORDS } from '../data/handwork.js';

const GREEN = 0x7bffae, RED = 0xff4a3a;
const PHASES = ['march', 'trip', 'down', 'rise', 'fuse', 'fall', 'wreck'];
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const SWING = 0.22;   // the share of a step's cycle a foot spends in the air

// the one live walker (one at a time: an objective's)
const W = { on: false, root: null, body: null, head: null, legs: [], T: WALKER, was: 0, lx: 0, lz: 0, ly: 0, stum: null, kick: 0, hold: 0, o: null, host: false,
  x: 0, z: 0, yaw: 0, gp: 0, v: 0, kn: 0, fk: 0, side: 1, hy: 0, phase: 'march', pt: 0, d: 0, P: null,
  bound: 0, shells: [], shellId: 0, seen: new Set(), solids: [], wreck: null, net: null, gunT: 3, dropT: 0, trickT: 0,
  anchors: [], neck: null, told: {}, crewOut: false, fallHit: false, shadow: null, fuseLamp: null, said: false };
// what the mission lends it (game/mission.js bindWalker): put up a marker it keeps, fail the objective, its kicker, troops
let API = { mark: (m) => m, unmark(){}, fail(){}, kick: () => '', group(){}, arc: () => null, index: () => -1 };
export function bindWalker(api){ API = { ...API, ...api }; }

/* ============================================================
   WHERE IT IS: its path, its feet, its pose
   ============================================================ */
function pathOf(pts){
  const P = { pts, seg: [], len: 0 };
  for (let i = 1; i < pts.length; i++){ const l = Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]); P.seg.push(l); P.len += l; }
  return P;
}
function pathAt(P, d){
  d = clamp(d, 0, P.len);
  for (let i = 0; i < P.seg.length; i++){
    if (d <= P.seg[i] || i === P.seg.length - 1){
      const [ax, az] = P.pts[i], [bx, bz] = P.pts[i + 1], k = P.seg[i] ? clamp(d / P.seg[i], 0, 1) : 0;
      return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, yaw: Math.atan2(bx - ax, bz - az) };
    }
    d -= P.seg[i];
  }
  return { x: P.pts[0][0], z: P.pts[0][1], yaw: 0 };
}
const sc = () => W.T.scale || 1;
const fwdX = () => Math.sin(W.yaw), fwdZ = () => Math.cos(W.yaw);
// a leg's hip, straight down on the floor, pushed `ahead` metres along its heading
function hipGround(L, ahead, out){
  const s = sc(), hx = L.sx * B.hipX * s, hz = L.sz * B.hipZ * s + ahead;
  const c = Math.cos(W.yaw), sn = Math.sin(W.yaw);
  return out.set(W.x + hx * c + hz * sn, 0, W.z - hx * sn + hz * c).add(W.legs[LEGS.indexOf(L)].inn);
}
/* CAUGHT LEGS ARE DRAGGED TOGETHER: each caught foot stands in toward the middle of them all, and a loop being wound on
   takes them (and the leg it is going round) further with every turn. Each screen works it out from the legs caught */
const _to = new THREE.Vector3(), _mid = new THREE.Vector3();
function hipsMid(mask, out){
  let n = 0; out.set(0, 0, 0);
  for (const g of W.legs) if (mask & (1 << g.i)){ out.x += g.L.sx * B.hipX; out.z += g.L.sz * B.hipZ; n++; }
  return n > 1 ? out.multiplyScalar(1 / n) : null;
}
function drawIn(looks, dt){
  const s = sc() * CABLE.draw, c = Math.cos(W.yaw), sn = Math.sin(W.yaw);
  for (const g of W.legs){
    const bit = 1 << g.i, hx = g.L.sx * B.hipX, hz = g.L.sz * B.hipZ; let x = 0, z = 0;
    if (W.bound & bit && hipsMid(W.bound, _mid)){ x = _mid.x - hx; z = _mid.z - hz; }
    for (const [leg, l] of looks){
      const mask = W.bound | (1 << leg); if (!(mask & bit) || !hipsMid(mask, _mid)) continue;
      const u = l.u * CABLE.drawn; x += (_mid.x - hx - x) * u; z += (_mid.z - hz - z) * u;
    }
    _to.set((x * c + z * sn) * s, 0, (z * c - x * sn) * s).sub(g.inn).multiplyScalar(Math.min(1, dt * 5));
    g.inn.add(_to); g.pos.add(_to); g.from.add(_to); g.to.add(_to);
    if (!g.swing && _to.length() > dt * 1.2 && Math.random() < dt * 22) puff(V3(g.pos.x + rand(-1.5, 1.5), 0.3, g.pos.z + rand(-1.5, 1.5)), 0xe6edf5, 1.5, 0.6, V3(rand(-1, 1), 0.8, rand(-1, 1)), { op: 0.7, inkW: 0.03 });   // (it ploughs across)
  }
}
// feet down where they would stand mid-stride, as it first appears
function plantFeet(){
  const st = W.T.stride * sc();
  for (const g of W.legs){
    const c = ((W.gp - g.L.off) % 1 + 1) % 1;
    const rel = c < SWING ? 0.45 : 0.45 - (c - SWING) / (1 - SWING) * (1 - SWING);
    hipGround(g.L, st * rel, g.pos); g.swing = false;
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const DOWN = new THREE.Vector3(0, -1, 0);
// a bone from a to b (both in the root's space), the bone's group hanging down from a
function bone(g, a, b){
  _u.subVectors(b, a); const l = _u.length() || 1e-3; _u.multiplyScalar(1 / l);
  g.position.copy(a); g.quaternion.setFromUnitVectors(DOWN, _u);
}
// the feet: each one planted until its turn in the walk, then swung ahead to where its hip will be when it lands
function stepFeet(dt){
  const T = W.T, s = sc(), st = T.stride * s, moving = W.v > 0.05 && W.phase === 'march';
  const was = W.gpWas ?? W.gp; W.gpWas = W.gp;
  for (const g of W.legs){
    if (g.swing){
      g.t += dt;
      const u = clamp(g.t / g.dur, 0, 1), e = smooth(u), tied = W.bound & (1 << g.i);
      g.pos.lerpVectors(g.from, g.to, e); g.pos.y = Math.sin(Math.PI * u) * T.lift * s * (tied ? T.drag : 1);
      if (tied && Math.random() < dt * 14) puff(V3(g.pos.x, 0.3, g.pos.z), 0xe6edf5, 1.6, 0.6, V3(rand(-1, 1), 0.8, rand(-1, 1)), { op: 0.7, inkW: 0.03 });   // (it can only drag that one)
      if (u >= 1){ g.swing = false; g.pos.y = 0; plant(g); }
      continue;
    }
    if (!moving || W.gp - was > 0.5) continue;   // (a guest whose phase jumped on a snapshot doesn't kick off every step at once)
    const c0 = ((was - g.L.off) % 1 + 1) % 1, c1 = ((W.gp - g.L.off) % 1 + 1) % 1;
    if (c1 < c0){   // its turn: lift and swing ahead
      g.swing = true; g.t = 0; g.dur = SWING * st / Math.max(0.4, W.v);
      g.from.copy(g.pos);
      hipGround(g.L, st * 0.45 + W.v * g.dur, g.to);
      legLift(g.pos, s);
    }
  }
}
// a foot comes down: dust, a thud, and anyone under it is stomped
function plant(g){
  const T = W.T, s = sc(), r = (T.foot || 1.9) * s, p = g.pos;
  for (let k = 0; k < 4; k++){ const a = rand(0, Math.PI * 2); burst(V3(p.x + Math.cos(a) * r, 0.3, p.z + Math.sin(a) * r), 0xdfe6ee, 3, 4, 2.5, 1.1); }
  const me = playerPos(), d = Math.hypot(me.x - p.x, me.z - p.z);
  footfall(p, s);
  if (d < 60){ groundRing(p, 0xf2f7ff, r + 2.6, 0.45, 0.6); for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2 + rand(-0.3, 0.3); puff(V3(p.x + Math.cos(a) * r, 0.4, p.z + Math.sin(a) * r), 0xe6edf5, rand(1.4, 2.2), rand(0.5, 0.8), V3(Math.cos(a) * 5, rand(0.6, 1.6), Math.sin(a) * 5), { op: 0.75, inkW: 0.03 }); } }
  G.shake = Math.max(G.shake, clamp(0.5 - d / 60, 0, 0.5));
  if (W.phase === 'march' && meIn(p.x, p.z, r + 0.6, 2.2)){
    if (hurtMe(T.stomp.dmg, p.x, p.z) !== 'none') shoveMe(T.stomp.shove, p.x, p.z, 4);
    floater(V3(me.x, 2, me.z), 'STOMPED', '#ff9a7a');
  }
  if (W.host) for (const e of enemies){
    if (e.dead || e.converted) continue;
    const q = e.group.position;
    if (Math.hypot(q.x - p.x, q.z - p.z) < r + 0.5 && q.y < 2) hurtFoe(e, 60, p.x, p.z, 10);
  }
}
// its pose this frame, from where it is (x, z, yaw), how far through its walk (gp), how far down (kn) and fallen (fk)
function pose(dt){
  const T = W.T, s = sc(), root = W.root, body = W.body;
  root.position.set(W.x, 0, W.z); root.rotation.set(0, W.yaw, 0);
  const moving = W.phase === 'march' && W.v > 0.05;
  W.bob = (W.bob || 0) + ((moving ? 1 : 0) - (W.bob || 0)) * Math.min(1, dt * 1.5);
  // caught legs: it lists toward them, a little lower for each, for as long as they are
  let tx = 0, tz = 0, ty = 0;
  if (W.phase === 'march' || W.phase === 'trip') for (const g of W.legs) if (W.bound & (1 << g.i)){ tx += g.L.sz * T.list; tz -= g.L.sx * T.list; ty += T.sag; }
  const ease = Math.min(1, dt * 2.2); W.lx += (tx - W.lx) * ease; W.lz += (tz - W.lz) * ease; W.ly += (ty - W.ly) * ease;
  // the stumble as one is caught: down onto that corner, and back up
  let sx = 0, sz = 0, sy = 0, hx = 0;
  if (W.stum){
    const q = W.stum, L = LEGS[q.leg]; q.t += dt; const u = q.t / T.stumble.time;
    if (u >= 1) W.stum = null;
    else { const k = Math.sin(Math.PI * Math.pow(u, 0.55)) * (1 - u * 0.3) + Math.sin(u * 22) * 0.07 * (1 - u); sx = L.sz * T.stumble.pitch * k; sz = -L.sx * T.stumble.roll * k; sy = T.stumble.drop * k; hx = 0.25 * k; }
  }
  // the trip: it steps into its own cables, the front folds under it, and the back comes down after
  let fold = 0, step = 0;
  if (W.phase === 'trip'){ const u = clamp(W.pt / T.trip, 0, 1); step = Math.sin(Math.min(1, u / 0.45) * Math.PI) ; fold = Math.sin(clamp((u - 0.25) / 0.75, 0, 1) * Math.PI); }
  W.shudder = Math.max(0, (W.shudder || 0) - dt * 2.4);   // (a heave on a leg goes through all of it)
  const kn = smooth(W.kn), jolt = Math.sin(W.shudder * 30) * W.shudder * 0.02;
  body.position.set(0, B.bodyY + (B.kneelY - B.bodyY) * W.kn - (W.ly + sy) * (1 - kn) + Math.sin(W.gp * Math.PI * 4) * 0.22 * W.bob, step * 1.8);
  body.rotation.set(0.15 * kn + (W.lx + sx) * (1 - kn) + step * 0.05 + fold * T.fold, 0, Math.sin(W.gp * Math.PI * 2) * 0.02 * W.bob + (W.lz + sz) * (1 - kn) + jolt);
  // the head looks for its mark (and hangs low once it's down; its neck is gone once the charge has blown)
  W.head.rotation.y += (W.hy - W.head.rotation.y) * Math.min(1, dt * 2);
  const slump = W.phase === 'fall' || W.wreck ? 0.5 : 0; W.slump = (W.slump || 0) + (slump - (W.slump || 0)) * (W.wreck ? 1 : Math.min(1, dt * 5));
  W.head.rotation.x = 0.1 + 0.12 * kn + hx + W.slump; W.head.position.y = B.headY - W.slump * 1.6;
  // its guns kick back as they fire
  W.kick = Math.max(0, W.kick - dt * 3); for (const g of W.guns) g.position.z = 2.9 - W.kick * 0.8;
  // the topple: the whole of it rolls onto one side (the legs with it)
  if (W.fk > 0){
    const f = smooth(W.fk) ** 1.6;
    root.rotation.z = -W.side * 1.42 * f; root.position.y = 2.6 * s * f;
  }
  root.updateMatrixWorld(true); body.updateMatrix();
  // the legs: a two-bone reach from each hip to its foot (once it has fallen, they lie as they were)
  for (const g of W.legs){
    _a.set(g.L.sx * B.hipX, -B.hipDrop, g.L.sz * B.hipZ).applyMatrix4(body.matrix);   // the hip, in the root's space
    if (W.fk <= 0){
      _m.copy(root.matrixWorld).invert();
      g.footL.copy(g.pos).applyMatrix4(_m);
    }
    const a = B.upper, b = B.lower;
    _u.subVectors(g.footL, _a); let L = _u.length() || 1e-3; _u.multiplyScalar(1 / L);
    L = clamp(L, Math.abs(a - b) + 0.3, a + b - 0.02);
    _p.set(0, 0, g.L.knee).addScaledVector(_u, -g.L.knee * _u.z);   // the knee's side: forward (or back), square to the bone
    if (_p.lengthSq() < 1e-4) _p.set(0, 0, g.L.knee); _p.normalize();
    const cosA = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    g.kneeL.copy(_a).addScaledVector(_u, a * cosA).addScaledVector(_p, a * sinA);
    _b.copy(_a).addScaledVector(_u, L);   // the foot (where the leg reaches: on the floor where it stands)
    bone(g.up, _a, g.kneeL); bone(g.low, g.kneeL, _b);
    g.knee.position.copy(g.kneeL);
    g.foot.position.copy(_b); g.foot.quaternion.identity();
    // its foot is solid where it stands (a slab while it's up in the air: you can walk under it, and get stomped)
    const c = g.solid;
    if (c){
      const off = W.fk > 0 || W.wreck;
      c.x = g.pos.x; c.z = g.pos.z; c.y0 = off ? 99 : g.pos.y > 0.3 ? g.pos.y : undefined; c.h = off ? 99.1 : g.pos.y + 6.5 * s;
      if (c.y0 === undefined) delete c.y0;
    }
  }
  // the chin guns' muzzle (where its shells are fired from)
  W.tips[0].getWorldPosition(_a); W.tips[1].getWorldPosition(_b);
  W.muzzle = [(_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2];
  // the head, straight down on the floor (where the neck charge is set once it's down)
  W.head.getWorldPosition(_a); W.headAt = [_a.x, _a.y, _a.z];
}

/* ============================================================
   ITS GUNS: a shell on a spot, a ring drawn where it will land filling as its fuse burns (both screens)
   ============================================================ */
function addShell(id, p, age = 0){
  if (W.seen.has(id)) return;
  W.seen.add(id);
  const ring = ringMesh(0xff5a2a, 0.1, 0.85), disc = discMesh(0xff5a2a, 0.22);
  ring.position.x = disc.position.x = p.x; ring.position.z = disc.position.z = p.z; ring.scale.setScalar(p.r); disc.scale.setScalar(0.01);
  scene.add(ring, disc); W.kick = 1;
  W.shells.push({ id, ...p, age, ring, disc, tracer: null });
}
function updateShells(dt){
  for (let i = W.shells.length - 1; i >= 0; i--){
    const h = W.shells[i];
    h.age += dt;
    if (!h.hit){
      const k = clamp(h.age / h.fuse, 0, 1);
      h.disc.scale.setScalar(Math.max(0.01, h.r * k));
      h.ring.material.opacity = 0.5 + 0.45 * Math.abs(Math.sin(h.age * (6 + k * 18)));
      if (h.age < h.fuse) continue;
      h.hit = true;
      for (const m of [h.ring, h.disc]){ scene.remove(m); dispose(m); }
      const at = V3(h.x, 0.3, h.z);
      explosion(at, h.r * 0.8, false); S.boom(at, 0.9);
      const pp = playerPos(), d = Math.hypot(pp.x - h.x, pp.z - h.z);
      G.shake = Math.max(G.shake, clamp(1 - d / 26, 0, 1) * 0.6);
      h.tracer = beamMesh(0xff6a3a, 0.14, 0.95); scene.add(h.tracer);
      layBeam(h.tracer, { x: h.fx, y: h.fy, z: h.fz }, at);
      if (meIn(h.x, h.z, h.r)){ hurtMe(h.dmg, h.x, h.z); shoveMe(7, h.x, h.z, 4); }
      if (W.host) blastAllies(at, h.r, h.dmg * 0.6);
      continue;
    }
    h.tracer.material.opacity *= 0.7;
    if (h.age > h.fuse + 0.3){ scene.remove(h.tracer); dispose(h.tracer); W.shells.splice(i, 1); }
  }
}
// the host: a volley from the chin guns at a hero it can see (not one right under its head)
function fireGuns(){
  const T = W.T.guns, hs = players.filter(h => h.local ? player.hp > 0 && !player.downed : targetable(h));
  const hx = W.headAt[0], hz = W.headAt[2];
  const able = hs.filter(h => { const d = Math.hypot(h.pos.x - hx, h.pos.z - hz); return d > T.near && d < T.range; });
  if (!able.length) return false;
  const h = able[Math.floor(Math.random() * able.length)], p = h.pos, first = !W.fired;
  W.fired = true;
  W.hy = clamp(ang(W.yaw, Math.atan2(p.x - hx, p.z - hz)), -0.7, 0.7);
  // the first volley lands short, between the hero and the walker: it shows you what's coming
  const k = first ? 0.35 : 0; let x0 = p.x + (hx - p.x) * k, z0 = p.z + (hz - p.z) * k;
  // a hero at work on it: they come down off to the side, away from what he is working on
  const R = roomOf(h), ox = R ? p.x - R.x : 0, oz = R ? p.z - R.z : 0, ol = (Math.hypot(ox, oz) || 1) / ROOM.shell;
  if (R){ x0 = p.x + ox / ol; z0 = p.z + oz / ol; }
  const lead = first || R ? 0 : 0.6, vx = (h.vel && h.vel.x) || 0, vz = (h.vel && h.vel.z) || 0;
  for (const s of [-1, 1]){
    const x = x0 + vx * lead + rand(-1.6, 1.6) + s * 1.2, z = z0 + vz * lead + rand(-1.6, 1.6);
    addShell(++W.shellId, { x, z, r: T.r, fuse: T.fuse + (s > 0 ? 0.25 : 0), dmg: T.dmg, fx: W.muzzle[0], fy: W.muzzle[1], fz: W.muzzle[2] });
  }
  W.kick = 1;
  eventAll('cannon', V3(...W.muzzle));
  for (let k2 = 0; k2 < 3; k2++) sparks(V3(...W.muzzle), 0xff5a2a, 3, 10, { life: 0.25 });
  if (first) showBanner('ITS GUNS ARE ON YOU', 'Where the ring is drawn, a shell lands. Keep moving.', 3, { kicker: TXT.name });
  return true;
}

/* ============================================================
   THE LIFE OF IT
   ============================================================ */
const tuneFor = (o) => ({ ...WALKER, ...o, guns: { ...WALKER.guns, ...(o.guns || {}) }, stomp: { ...WALKER.stomp, ...(o.stomp || {}) },
  anchor: { ...WALKER.anchor, ...(o.anchor || {}) }, neck: { ...WALKER.neck, ...(o.neck || {}) }, stumble: { ...WALKER.stumble, ...(o.stumble || {}) }, drop: { ...WALKER.drop, ...(o.drop || {}) } });

function build(o, host){
  clearWalker();
  W.T = tuneFor(o); W.o = o; W.host = host; W.on = true;
  const m = buildMesh(sc());
  scene.add(engine(m.root, 'walker', { size: sc(), bus: 'sfx', power: () => W.fk > 0 || W.wreck ? 0 : W.phase === 'down' ? 0.5 : 1 }));
  Object.assign(W, { root: m.root, body: m.body, head: m.head, guns: m.guns, tips: m.tips, lamp: m.lamp, eye: m.eye, legs: m.legs, free: m.free, was: 0, lx: 0, lz: 0, ly: 0, stum: null, kick: 0, shudder: 0, hold: 0, slump: 0, van: false,
    P: pathOf(o.path), d: 0, v: 0, gp: 0.1, gpWas: undefined, kn: 0, fk: 0, phase: 'march', pt: 0, bound: 0, hy: 0, bob: 0,
    shells: [], seen: new Set(), shellId: 0, gunT: 3.5, dropT: (W.T.drop.every || 16) * 0.6, pace: null,
    anchors: [], lead: null, tied: null, neck: null, told: {}, crewOut: false, fallHit: false, wreck: null, fired: false, net: null, downT: 0, said: false });
  const p = pathAt(W.P, 0); W.x = p.x; W.z = p.z; W.yaw = p.yaw;
  // its feet are solid (each a column standing on the floor; lifted, a slab you can walk under)
  for (const g of W.legs){ g.solid = { x: 0, z: 0, r: W.T.foot * sc(), h: 6.5 * sc() }; solids.push(g.solid); W.solids.push(g.solid); }
  plantFeet(); pose(0);
  // the shadow it falls into, shown from the moment the charge is set
  W.shadow = laneMesh(RED, 0.2); W.shadow.visible = false; scene.add(W.shadow);
}
export function clearWalker(){
  for (const h of W.shells){ for (const m of [h.ring, h.disc, h.tracer]) if (m && m.parent){ scene.remove(m); dispose(m); } }
  W.shells = [];
  for (const c of W.solids){ const i = solids.indexOf(c); if (i >= 0) solids.splice(i, 1); }
  W.solids = [];
  if (W.root){ scene.remove(W.root); W.free(); }
  clearCables();
  if (W.shadow){ scene.remove(W.shadow); dispose(W.shadow); }
  Object.assign(W, { on: false, root: null, body: null, head: null, legs: [], anchors: [], neck: null, wreck: null, shadow: null, net: null });
}
export const walkerState = () => W.on ? { phase: W.phase, d: W.d, len: W.P && W.P.len, v: W.v, x: W.x, z: W.z, yaw: W.yaw, kn: W.kn, fk: W.fk, bound: W.bound,
  anchors: W.anchors.map(a => ({ style: a.style, leg: a.leg, hooked: !!a.hooked, tight: !!a.tight, heaves: a.heaves || 0, prog: a.prog, done: a.done, x: a.x, z: a.z, way: around(a.leg) })), lead: W.lead && { leg: W.lead.leg, seat: W.lead.seat }, neck: W.neck && { prog: W.neck.prog, x: W.neck.x, z: W.neck.z },
  shells: W.shells.length, host: W.host, lifts: W.legs.map(g => g.swing ? g.t / g.dur : null), feet: W.legs.map(g => [g.pos.x, g.pos.y, g.pos.z]) } : null;

function setPhase(p){ W.phase = p; W.pt = 0; }
// a tow point rides beside its foot, out from the walker's side
function anchorSpot(a){
  const g = W.legs[a.leg], s = sc(), out = (W.T.foot + W.T.anchor.out) * s;
  const c = Math.cos(W.yaw), sn = Math.sin(W.yaw), sx = g.L.sx;
  a.x = g.pos.x + sx * c * out; a.z = g.pos.z - sx * sn * out;
}

/* IT IS COMING: over the last of the objective before it (frac: how far that is along) its steps are heard, from out past
   where it walks in, each one nearer. Every screen works it out for itself (game/mission.js) */
const COME = { from: 0.5, far: 190, every: 1.04, t: 0, n: 0 };   // the share of the objective it starts at · m short of its path then · s between feet (its own pace)
export function walkerComing(o, frac, dt){
  if (!o || o.kind !== 'walker' || W.on || !(frac > COME.from)){ COME.t = 0; return; }
  if ((COME.t -= dt) > 0) return;
  COME.t = COME.every; COME.n++;
  const [[x, z], [x1, z1]] = o.path, l = Math.hypot(x - x1, z - z1) || 1, away = COME.far * (1 - clamp((frac - COME.from) / (1 - COME.from), 0, 1)) + 6;
  const at = V3(x + (x - x1) / l * away, 0, z + (z - z1) / l * away), pp = playerPos();
  footfall(at, (o.scale || WALKER.scale) * (COME.n % 2 ? 1 : 0.8) * (1 + away / 400));   // (front foot, back foot; the ground carries it further than the air, or a battle would drown it out)
  G.shake = Math.max(G.shake, 0.16 * (1 - clamp(Math.hypot(at.x - pp.x, at.z - pp.z) / 170, 0, 1)));
}

/* ---------- the host: the objective kind (game/mission.js KINDS.walker) ---------- */
export const WALKER_KIND = {
  cue: 'battle',
  music: (o, s) => ({ cue: 'walker', urgency: W.phase === 'march' ? 0.4 + 0.15 * W.bound.toString(2).replace(/0/g, '').length : 1, danger: W.phase === 'march' && W.P && (W.P.len - W.d) / Math.max(0.3, W.v) < 15, focus: !!s.at }),
  begin(o, s){
    build(o, true); W.idx = API.index();
    const list = o.anchors || [{ leg: 0, style: 'seal' }, { leg: 1, style: 'sky' }, { leg: 3, style: 'line' }];
    W.anchors = list.map(a => ({ leg: a.leg, style: a.style, prog: 0, done: false, x: 0, z: 0, m: null }));
    for (const a of W.anchors){ anchorSpot(a); a.m = API.mark(makeBeacon(a.x, a.z, 0, LOCK.color[a.style], W.T.anchor.r / 0.9)); }
    s.at = null;
  },
  update(o, s, dt){ return hostUpdate(o, s, dt); },
};

function hostUpdate(o, s, dt){
  const T = W.T, n = W.anchors.length;
  W.pt += dt;
  let at = null, status = '', frac = 0, warn = false;
  switch (W.phase){
    case 'march': {
      W.hold = Math.max(0, W.hold - dt);   // (it stands where it is while it finds its feet)
      W.v += ((W.hold > 0 ? 0 : T.speed * Math.max(0.2, 1 - T.slow * W.anchors.filter(a => a.done).length)) - W.v) * Math.min(1, dt * (W.hold > 0 ? 6 : 0.8));
      W.d += W.v * dt;
      if (W.d >= W.P.len){ W.d = W.P.len; const F = o.fail || TXT.fail; API.fail(F[0], F[1]); return false; }
      // the tow points: each worked by whoever is on it, faster in its own way; left alone, it slips back
      leadOn(dt);
      for (const a of W.anchors){
        if (a.done) continue;
        const id = 'w' + a.leg, rate = lockRate(a.x, a.z, T.anchor.r, a.style);
        if (a.hooked){ if (carry(a, dt)) at = a; }
        else if (rate > 0){
          // the hook is set by hand (game/handwork.js); a squad alone on a line point winches the whole of it
          const hero = heroIn(a.x, a.z, T.anchor.r);
          offerWork({ id, x: a.x, z: a.z, r: T.anchor.r, kind: 'beat', what: 'cable' });
          a.prog = Math.max(0, a.prog + rate * dt * (hero ? HAND.idle : 1) + takeWork(id)); a.pace = rate; at = a;
          if (hero && a.prog >= T.anchor.time * CABLE.hook){
            hookCable(a, around(a.leg));
            floater(V3(a.x, 2.2, a.z), W.bound ? CABLE_WORDS.tied : CABLE_WORDS.hooked, '#ffd27a'); eventAll('hook', V3(W.legs[a.leg].pos.x, 1.6, W.legs[a.leg].pos.z));
            showBanner('', W.bound ? CABLE_WORDS.tied : CABLE_WORDS.hooked, 1.8);
          }
          if (!W.told[a.style]){ W.told[a.style] = true; showBanner(LOCK.name[a.style], TXT.hint[a.style] || LOCK.hint[a.style], 3.4, { kicker: 'EVERY HERO HAS A WAY' }); }
          if (Math.random() < dt * 8) burst(V3(a.x, 0.6, a.z), LOCK.color[a.style], 2, 3, 3, 0.6);
        } else {
          offerWork({ id, x: a.x, z: a.z, r: T.anchor.r, kind: 'beat', what: 'cable' });
          a.prog = Math.max(0, a.prog - T.anchor.decay * dt);
        }
        if (!a.done && !a.hooked && a.prog >= T.anchor.time) tangle(a);
      }
      const done = W.anchors.filter(a => a.done).length;
      frac = (done + W.anchors.reduce((t, a) => t + (a.done ? 0 : a.prog / T.anchor.time), 0)) / Math.max(1, n);
      const eta = (W.P.len - W.d) / Math.max(0.3, W.v);
      warn = eta < 15 || !!(at && at.hooked && at.out > CABLE.taut);
      status = at && at.hooked ? (at.out > CABLE.taut ? CABLE_WORDS.taut : at.tight ? CABLE_WORDS.cinch : W.bound ? CABLE_WORDS.loop : CABLE_WORDS.run) : at ? LOCK.name[at.style] + ' · ' + TXT.hud.working + (at.pace > 1.01 ? ' ×' + at.pace.toFixed(1) : '')
                  : (W.lead ? CABLE_WORDS.carry : TXT.hud.march) + ' · ' + done + ' / ' + n + ' · ' + TXT.hud.eta + ' ' + mmss(eta);
      if (done >= n && !(W.stum && W.stum.t < 0.5)){ setPhase('trip'); showBanner(TXT.trip[0], TXT.trip[1], 2.6, { kicker: TXT.name }); }
      // troops let down from its belly, and the trickle from the edge
      if ((W.dropT -= dt) <= 0 && !W.anchors.some(a => a.hooked)){   // (not on the head of somebody running a cable round under it)
        W.dropT = T.drop.every;
        if (o.drop && o.drop.group && hostilesAlive() < T.drop.cap) API.group(o.drop.group, () => V3(W.x + rand(-3, 3), 0, W.z + rand(-4, 4)));
      }
      // the troops who came on ahead of it: a fight from the first step
      if (o.van && !W.van){ W.van = true; let k = 0; API.group(o.van.group, () => { const [x, z] = o.van.spots[k++ % o.van.spots.length]; return V3(x + rand(-1, 1), 0, z + rand(-1, 1)); }); }
      if (o.trickle){
        W.pace ||= newPace(o.trickle.every, costOf(o.trickle.group));   // (game/pacing.js)
        if (paceTick(W.pace, dt, { every: o.trickle.every, cap: o.trickle.cap, alive: hostilesAlive() + G.spawnQueue.length })) API.group(o.trickle.group, o.from ? () => API.arc(o.from) : null, W.pace);
      }
      gunsUp(dt, T.guns.every[0]);
      break;
    }
    case 'trip': {
      W.v = Math.max(0, W.v - dt * 2);
      W.kn = Math.pow(clamp((W.pt - T.trip * 0.38) / (T.trip * 0.62), 0, 1), 2);   // (it falls: faster all the way)
      status = TXT.hud.trip; frac = 1;
      if (W.pt >= T.trip){
        setPhase('down'); W.kn = 1; W.downT = T.down;
        showBanner(TXT.down[0], TXT.down[1], 3, { kicker: TXT.name });
        landed();
        W.neck = { prog: 0, x: 0, z: 0, m: null };
        neckSpot(); W.neck.m = API.mark(makeBeacon(W.neck.x, W.neck.z, 0, LOCK.color.sky, T.neck.r / 0.9));
        if (o.crew && !W.crewOut){ W.crewOut = true; API.group(o.crew, () => V3(W.neck.x + rand(-4, 4), 0, W.neck.z + rand(-4, 4))); }
      }
      break;
    }
    case 'down': {
      W.downT -= dt;
      neckSpot();
      const rate = lockRate(W.neck.x, W.neck.z, T.neck.r, 'sky');
      if (rate > 0){
        offerWork({ id: 'neck', x: W.neck.x, z: W.neck.z, r: T.neck.r, kind: 'beat', what: 'charge' });
        W.neck.prog = Math.max(0, W.neck.prog + rate * dt * HAND.idle + takeWork('neck')); at = W.neck; W.neck.pace = rate;
        if (Math.random() < dt * 10) burst(V3(W.neck.x, 1, W.neck.z), LOCK.color.sky, 2, 3, 3, 0.6);
      }
      frac = W.neck.prog / T.neck.time;
      status = (at ? TXT.neckName + ' · ' + TXT.hud.working + (rate > 1.01 ? ' ×' + rate.toFixed(1) : '') : TXT.hud.down) + ' · ' + TXT.hud.up + ' ' + mmss(W.downT);
      warn = W.downT < 10;
      if (W.neck.prog >= T.neck.time){
        setPhase('fuse'); W.lamp.visible = true;
        neckDone();
        showBanner(TXT.fuse[0], TXT.fuse[1], 2.4, { kicker: TXT.name });
        W.side = pickSide();
      } else if (W.downT <= 0) getUp();
      gunsUp(dt, T.guns.every[1]);
      break;
    }
    case 'rise': {
      W.kn = 1 - smooth(W.pt / T.rise);
      status = TXT.rise[0]; frac = 0; warn = true;
      if (W.pt >= T.rise){ W.kn = 0; setPhase('march'); }
      break;
    }
    case 'fuse': {
      status = TXT.hud.fuse; frac = 1; warn = true; fuseHeard(dt);
      if (W.pt >= T.fuse){
        setPhase('fall');
        const [x, y, z] = W.headAt;
        explosion(V3(x, y, z), 7, true); S.boom(V3(x, y, z), 1.6); G.shake = Math.max(G.shake, 1.1);
        W.lamp.visible = false;
      }
      break;
    }
    case 'fall': {
      W.fk = clamp(W.pt / T.fall, 0, 1);
      status = TXT.hud.fall; frac = 1;
      fallFx(dt);
      if (W.pt >= T.fall + 0.6){ toWreck(); showBanner(o.doneLine || 'THE WALKER FALLS', o.doneSub || '', 2.4); return true; }
      break;
    }
  }
  roomToWork();
  if (W.phase === 'march') pathStep(dt);
  W.gp += W.v * dt / (T.stride * sc());
  for (const a of W.anchors){ anchorSpot(a); if (a.m){ a.m.position.set(a.x, 0, a.z); a.m.visible = !a.hooked && !a.done; if (!a.done) pulseMarker(a.m, dt, G.gt); } }
  if (W.neck && W.neck.m){ W.neck.m.position.set(W.neck.x, 0, W.neck.z); pulseMarker(W.neck.m, dt, G.gt); }
  live(dt);
  s.at = at;
  setObjectiveHud({ kicker: API.kick(), title: o.title, frac, status, warn });
  return false;
}
// along its path: where it stands, turning toward the next leg of it at its own slow rate
function pathStep(dt){
  const p = pathAt(W.P, W.d);
  W.x = p.x; W.z = p.z;
  const want = pathAt(W.P, W.d + 6).yaw;
  W.yaw += clamp(ang(W.yaw, want), -W.T.turn * dt, W.T.turn * dt);
}
function gunsUp(dt, every){
  if ((W.gunT -= dt) > 0) return;
  W.gunT = fireGuns() ? every * rand(0.85, 1.15) : 1;
}
function neckSpot(){
  if (!W.neck) return;
  const [x, , z] = W.headAt, c = Math.sin(W.yaw), d = Math.cos(W.yaw);
  W.neck.x = x - c * 1.2; W.neck.z = z - d * 1.2;   // (just under the neck, behind the head's chin)
}
/* ROOM TO WORK (data/duel-bubble.js ROOM): whoever is at a tow point, has the cable round a leg or is setting the charge can
   watch what he is doing, and for a while on the way from one leg to the next */
function roomToWork(){
  const able = (h) => h.local ? player.hp > 0 && !player.downed : targetable(h);
  const at = (x, z, r, way, clear) => { for (const h of players) if (able(h) && Math.hypot(h.pos.x - x, h.pos.z - z) < r && (!clear || roomOf(h) || !crowdAt(h.pos))) giveRoom(h, way); };
  if (W.phase === 'march'){
    for (const a of W.anchors){
      if (a.done) continue;
      if (a.hooked){ const h = holder(a.seat); if (h) giveRoom(h, around(a.leg)); } else at(a.x, a.z, W.T.anchor.r, around(a.leg));
    }
    const l = W.lead, h = l && (l.age || 0) < ROOM.carry && holder(l.seat);
    if (h) giveRoom(h, { x: h.pos.x, z: h.pos.z, ring: ROOM.carryR });
  } else if (W.phase === 'down' && W.neck) at(W.neck.x, W.neck.z, W.T.neck.r, { x: W.neck.x, z: W.neck.z, ring: W.T.neck.r }, true);   // (its crew has just come out of it: them first)
}
const crowdAt = (p) => enemies.some(e => !e.dead && !e.converted && !(e.stunT > 0) && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < HAND.crowd);
// the way round a leg and every leg already caught
const around = (leg) => wayRound(W.legs.filter(g => (W.bound | (1 << leg)) & (1 << g.i)).map(g => g.pos));
/* THE CABLE BETWEEN LEGS: it pays out from the last one caught, and goes on the next by itself as its bearer comes up to it */
function leadOn(dt){
  const l = W.lead; if (!l) return;
  const h = holder(l.seat), f = W.legs[l.leg].pos, left = W.anchors.filter(a => !a.done && !a.hooked);
  if (!left.length || !(W.bound & (1 << l.leg))){ W.lead = null; return; }
  if (!h || Math.hypot(h.pos.x - f.x, h.pos.z - f.z) > CABLE.lead * sc()){
    W.lead = null;
    if (h) floater(V3(h.pos.x, 2.2, h.pos.z), CABLE_WORDS.lost, '#ff9a8a'); eventAll('snap', V3(f.x, 1.6, f.z), { k: 0.8 });
    return;
  }
  l.end = [h.pos.x, h.pos.y, h.pos.z]; l.age = (l.age || 0) + dt;
  if ((l.t -= dt) > 0) return;   // (a moment to see the last one bite)
  let a = null, bd = CABLE.grab * sc();
  for (const b of left){ const p = W.legs[b.leg].pos, d = Math.hypot(h.pos.x - p.x, h.pos.z - p.z); if (d < bd){ bd = d; a = b; } }
  if (!a) return;
  W.lead = null; hookCable(a, around(a.leg), l.seat); a.prog = Math.max(a.prog, W.T.anchor.time * CABLE.hook);
  const p = W.legs[a.leg].pos; floater(V3(h.pos.x, 2.2, h.pos.z), CABLE_WORDS.tied, '#ffd27a'); eventAll('hook', V3(p.x, 1.6, p.z));
}
/* THE CABLE, hooked and in somebody's hands (game/walker-cable.js): what it does to the walker */
function carry(a, dt){
  const g = W.legs[a.leg], f = g.pos, out = workCable(a, around(a.leg), !!W.bound, W.T.anchor.time, dt);
  if (out === 'slip'){
    dropCable(a, W.T.anchor.time);
    floater(V3(a.x, 2.2, a.z), CABLE_WORDS.drop, '#ff9a8a'); eventAll('snap', V3(f.x, 1.6, f.z), { k: 0.8 });
    // (it is still fast to the legs already caught: he has the end of it, to try again)
    if (W.tied != null && W.bound & (1 << W.tied) && holder(a.seat) && !W.lead) W.lead = { leg: W.tied, seat: a.seat, t: 1, end: [a.x, 0, a.z] };
    return false;
  }
  if (out === 'tight'){
    tangle(a);
    // what is left of the cable is still in his hands: on to the next leg with it
    if (W.anchors.some(b => !b.done && !b.hooked)){ W.lead = { leg: a.leg, seat: a.seat, t: 0.5, end: [a.x, 0, a.z] }; showBanner('', CABLE_WORDS.carry, 2.2); }
  }
  else if (out && !out.missed) W.v *= CABLE.stagger[out.clean ? 1 : 0];   // (its step is cut short)
  return true;
}
// how far up that foot is on its way (what the needle of a heave is): every screen from its own walker
driveWork((id) => { const g = W.on && W.phase === 'march' && id[0] === 'h' ? W.legs[+id.slice(1)] : null; return g && g.swing ? clamp(g.t / g.dur, 0, 1) : null; });
/* what every screen makes of its cables: a leg jerked, a leg caught */
function cables(dt){
  const looks = new Map();
  if (W.phase === 'march') for (const a of W.anchors){ const l = cableLook(a); if (l) looks.set(a.leg, l); }
  drawIn(looks, dt);
  for (const i of drawCables(W.legs, looks, W.bound, W.phase === 'march' ? W.lead : null, dt, sc(), !W.wreck && W.phase !== 'fall')){
    const f = W.legs[i].pos; W.shudder = 1;
    sparks(V3(f.x, f.y + 3, f.z), CABLE.color, 12, 11, { life: 0.35 }); eventAll('buckle', V3(f.x, 3, f.z), { k: 0.5 });
    G.shake = Math.max(G.shake, 0.22);
  }
  const fresh = W.bound & ~W.was; W.was = W.bound;
  if (fresh && W.phase !== 'down') for (const g of W.legs) if (fresh & (1 << g.i)) stumble(g);
}
function stumble(g){
  const f = g.pos, p = playerPos(), near = Math.hypot(p.x - f.x, p.z - f.z) < 22;
  W.stum = { leg: g.i, t: 0 }; W.hold = W.T.stumble.time * 0.8;
  W.hy = g.L.sx * 0.5;
  for (let k = 0; k < 10; k++){ const a = rand(0, Math.PI * 2); puff(V3(f.x + Math.cos(a) * 2, 0.5, f.z + Math.sin(a) * 2), 0xe6edf5, rand(1.8, 3), rand(0.7, 1.1), V3(Math.cos(a) * 7, rand(1, 3), Math.sin(a) * 7), { op: 0.8, inkW: 0.03 }); }
  sparks(V3(f.x, f.y + 4, f.z), CABLE.color, 22, 14, { life: 0.5 });
  G.shake = Math.max(G.shake, near ? 0.6 : 0.3);
  if (near && player.hp > 0 && !player.downed){ punchIn({ x: W.x, y: 0, z: W.z }, 10 * sc(), 1.2); G.slowmo = Math.min(G.slowmo, 0.55); G.slowmoT = Math.max(G.slowmoT, 0.3); }
}
// down on its knees: the whole field feels it
function landed(){
  G.shake = Math.max(G.shake, 1); S.boom(V3(W.x, 0.5, W.z), 1.5);
  groundRing(V3(W.x, 0, W.z), 0xf2f7ff, 17 * sc(), 0.8, 0.9); groundRing(V3(W.x, 0, W.z), 0xdfe8f4, 24 * sc(), 1.1, 0.6, { delay: 0.08 });
  const c = Math.cos(W.yaw), n = Math.sin(W.yaw);
  for (let k = 0; k < 26; k++){
    const a = k / 26 * Math.PI * 2, x = Math.sin(a) * 5.5 * sc(), z = Math.cos(a) * 10.5 * sc(), ux = Math.sin(a), uz = Math.cos(a);
    puff(V3(W.x + x * c + z * n, 0.6, W.z - x * n + z * c), 0xe6edf5, rand(2.6, 4.4), rand(0.9, 1.5), V3((ux * c + uz * n) * rand(7, 12), rand(1, 4), (uz * c - ux * n) * rand(7, 12)), { op: 0.85, inkW: 0.03, drag: 2 });
  }
}

function tangle(a){
  a.hooked = a.tight = false; a.line = null;
  a.done = true; a.prog = W.T.anchor.time;
  W.bound |= 1 << a.leg; W.tied = a.leg;
  if (a.m){ setMarkerColor(a.m, GREEN); a.m.userData.done = true; a.m.visible = false; }
  burst(V3(a.x, 1.2, a.z), LOCK.color[a.style], 20, 7, 5, 0.9); S.reward(1);
  floater(V3(a.x, 2.2, a.z), W.bound & (W.bound - 1) ? TXT.tied : TXT.tangled, '#7bffae');
  const f = W.legs[a.leg].pos; eventAll('buckle', V3(f.x, 3, f.z), { k: 1.2 });
}
function neckDone(){
  const n = W.neck;
  if (n.m){ setMarkerColor(n.m, GREEN); n.m.userData.done = true; n.m.userData.beam.visible = false; }
  burst(V3(n.x, 2, n.z), GREEN, 20, 6, 5, 0.9); S.reward(1);
  eventAll('charge', V3(n.x, 2, n.z), { k: 1.2 });
}
// it gets up: the cables tear on a couple of legs (those tow points to work again)
function getUp(){
  setPhase('rise'); W.lead = null;
  showBanner(TXT.rise[0], TXT.rise[1], 2.8, { kicker: TXT.name });
  S.uiDeny && S.uiDeny();
  const torn = W.anchors.filter(a => a.done).sort(() => Math.random() - 0.5).slice(0, W.T.snap);
  for (const a of torn){
    a.done = false; a.prog = 0; W.bound &= ~(1 << a.leg);
    if (a.m){ setMarkerColor(a.m, LOCK.color[a.style]); a.m.userData.done = false; a.m.visible = true; }
    burst(V3(a.x, 2, a.z), CABLE.color, 14, 8, 6, 0.7); eventAll('snap', V3(a.x, 2, a.z), { k: 1.1 });
  }
  if (W.neck && W.neck.m) API.unmark(W.neck.m);
  W.neck = null;
}
// which way it falls: away from the most heroes (it doesn't come down on a party standing at its neck)
function pickSide(){
  const c = Math.cos(W.yaw), sn = Math.sin(W.yaw);
  let l = 0;
  for (const h of players){ if (!h.local && !targetable(h)) continue; const dx = h.pos.x - W.x, dz = h.pos.z - W.z; l += Math.sign(dx * c - dz * sn); }
  return l > 0 ? -1 : 1;
}
// the charge on its neck ticking down, quicker and quicker: then nothing, and then the blast (every screen)
function fuseHeard(dt){
  if (!W.headAt) return;
  const left = W.T.fuse - W.pt, at = V3(...W.headAt);
  if (left < 0.4){ if (!W.held && left > 0){ W.held = true; event('breath', at, { secs: left }); } return; }
  W.held = false;
  if ((W.tickT = (W.tickT || 0) - dt) <= 0){ W.tickT = clamp(left * 0.16, 0.09, 0.5); event('tick', at, { u: 1 - left / W.T.fuse, k: 1.6 }); }
}
// the fall: its own blasts down the hull, and anyone under it as it lands is crushed
function fallFx(dt){
  const still = W.fk > 0.85 - 0.3 / W.T.fall;
  if (still && !W.fallHit && !W.stilled){ W.stilled = true; event('breath', V3(W.x, 0.5, W.z), { secs: 0.3 }); }   // (and a breath before it's down)
  if (!still) W.stilled = false;
  if (!still && Math.random() < dt * 6){
    const t = rand(-0.5, 0.5), p = V3(W.x + Math.sin(W.yaw) * t * 14 * sc(), rand(4, 12), W.z + Math.cos(W.yaw) * t * 14 * sc());
    explosion(p, 3.5, false); S.boom(p, 0.8);
  }
  if (!W.fallHit && W.fk >= 0.85){
    W.fallHit = true;
    G.shake = Math.max(G.shake, 1.2); S.boom(V3(W.x, 0.5, W.z), 1.8);
    const L = fallLane();
    for (let k = 0; k < 14; k++){ const u = rand(0, 1); burst(V3(L.x0 + (L.x1 - L.x0) * u + rand(-3, 3), 0.5, L.z0 + (L.z1 - L.z0) * u + rand(-3, 3)), 0xdfe6ee, 5, 7, 5, 1.6); }
    crushLane(L);
  }
}
// where it comes down: a strip from its feet out to the side it falls to, as long as its hull
function fallLane(){
  const s = sc(), c = Math.cos(W.yaw), sn = Math.sin(W.yaw), side = W.side, out = 10 * s;
  const mx = W.x + side * c * out, mz = W.z - side * sn * out, half = (B.len / 2 + 4) * s;
  return { x0: mx - Math.sin(W.yaw) * half, z0: mz - Math.cos(W.yaw) * half, x1: mx + Math.sin(W.yaw) * half, z1: mz + Math.cos(W.yaw) * half, w: 9 * s, mx, mz };
}
function inLane(L, x, z){
  const dx = L.x1 - L.x0, dz = L.z1 - L.z0, l2 = dx * dx + dz * dz || 1, t = clamp(((x - L.x0) * dx + (z - L.z0) * dz) / l2, 0, 1);
  return Math.hypot(x - (L.x0 + dx * t), z - (L.z0 + dz * t)) < L.w / 2;
}
function crushLane(L){
  const me = playerPos();
  if (player.hp > 0 && !player.downed && inLane(L, me.x, me.z)){ hurtMe(W.T.crush, L.mx, L.mz); shoveMe(10, L.mx, L.mz, 5); }
  if (W.host) for (const e of enemies){ if (!e.dead && !e.converted && inLane(L, e.group.position.x, e.group.position.z)) hurtFoe(e, 400, L.mx, L.mz, 14); }
}
// down for good: a wreck you can climb on, for the rest of the mission
function toWreck(){
  setPhase('wreck'); W.fk = 1; W.v = 0; W.wreck = true; W.eye.color.setHex(0x1a1012); W.lamp.visible = false;
  pose(0); clearCables();
  for (const g of W.legs){ g.thin.value = 0; for (const m of g.coil) m.visible = !!(W.bound & (1 << g.i)) || !W.bound; }   // (what brought it down is still on it)
  const L = fallLane(), s = sc();
  for (const c of W.solids){ const i = solids.indexOf(c); if (i >= 0) solids.splice(i, 1); }
  const hull = { x: L.mx - Math.cos(W.yaw) * W.side * 2 * s, z: L.mz + Math.sin(W.yaw) * W.side * 2 * s, r: 3.6 * s, h: 6.4 * s };
  W.solids = [hull]; solids.push(hull);
  for (const k of [-1, 1]){   // (the hull lies along its heading: two more columns down its length)
    const c = { x: hull.x + Math.sin(W.yaw) * k * 5 * s, z: hull.z + Math.cos(W.yaw) * k * 5 * s, r: 3.4 * s, h: 6.2 * s };
    W.solids.push(c); solids.push(c);
  }
  if (W.shadow) W.shadow.visible = false;
}

/* ---------- every screen: the shadow, the feet, the guns ---------- */
function live(dt){
  stepFeet(dt);
  pose(dt);
  cables(dt);
  seeLegs(W.legs, camera.position, playerPos(), dt, W.fk > 0 || !!G.cutscene);
  updateShells(dt);
  // its shadow where it will fall, from the moment the charge is set
  if (W.shadow){
    const show = W.phase === 'fuse' || (W.phase === 'fall' && W.fk < 0.85);
    W.shadow.visible = show;
    if (show){ const L = fallLane(); layLane(W.shadow, L.x0, L.z0, L.x1, L.z1, L.w); W.shadow.material.opacity = 0.12 + 0.14 * Math.abs(Math.sin(G.gt * 7)); }
  }
  if (W.lamp && W.lamp.visible) W.lamp.material.color.setHex(Math.sin(G.gt * (W.phase === 'fuse' ? 6 + W.pt * 6 : 4)) > 0 ? 0xff3a2a : 0x401010);
}

/* ============================================================
   CO-OP: the host's walker, sent with the mission's snapshot
   ============================================================ */
const r2 = (n) => Math.round(n * 100) / 100;
export function walkerSnap(){
  if (!W.on || !W.host) return undefined;
  return { i: W.idx, x: r2(W.x), z: r2(W.z), y: r2(W.yaw), g: r2(W.gp), v: r2(W.v), p: PHASES.indexOf(W.phase), t: r2(W.pt), k: r2(W.kn), f: r2(W.fk),
    cb: W.phase === 'march' && W.anchors.some(a => a.hooked) ? W.anchors.map(cableSnap) : undefined, ld: W.phase === 'march' && W.lead ? [W.lead.leg, W.lead.seat, ...W.lead.end.map(r2)] : undefined, s: W.side, h: r2(W.hy), b: W.bound, an: W.anchors.map(a => a.style + ':' + a.leg), sh: W.shells.filter(h => !h.hit).map(h => [h.id, r2(h.x), r2(h.z), h.r, h.fuse, r2(h.age), h.dmg, r2(h.fx), r2(h.fy), r2(h.fz)]) };
}
// a guest: the objective it belongs to (its data: the path, the size) and the host's latest
export function walkerSync(o, w){
  if (!w || !o){ if (W.on && !W.host && !W.wreck) clearWalker(); return; }
  if (!W.on || W.host){
    build(o, false);
    W.x = w.x; W.z = w.z; W.yaw = w.y; W.gp = w.g; plantFeet();
  }
  W.anchors = (w.an || []).map((s, k) => { const [style, leg] = s.split(':'); return { style, leg: +leg, w: w.cb && w.cb[k] }; });
  W.lead = w.ld ? { leg: w.ld[0], seat: w.ld[1], end: w.ld.slice(2) } : null;
  W.net = w;
  for (const h of w.sh || []) addShell(h[0], { x: h[1], z: h[2], r: h[3], fuse: h[4], dmg: h[6], fx: h[7], fy: h[8], fz: h[9] }, h[5]);
}
export function updateWalkerGuest(dt){
  if (!W.on || W.host || !W.net) return;
  const w = W.net, k = 1 - Math.exp(-10 * dt);
  W.x += (w.x - W.x) * k; W.z += (w.z - W.z) * k; W.yaw += ang(W.yaw, w.y) * k;
  W.v = w.v; W.gp = Math.abs(w.g - W.gp) > 0.6 ? w.g : W.gp + W.v * dt / (W.T.stride * sc()) + (w.g - W.gp) * k * 0.5;
  const ph = PHASES[w.p] || 'march';
  if (ph !== W.phase){
    const was = W.phase; setPhase(ph); W.pt = w.t;
    if (ph === 'down' && was === 'trip') landed();
    if (ph === 'fall' && was !== 'fall' && W.headAt){ const [x, y, z] = W.headAt; explosion(V3(x, y, z), 7, true); S.boom(V3(x, y, z), 1.6); }
  } else W.pt += dt;
  W.kn += (w.k - W.kn) * k; W.fk = ph === 'fall' || ph === 'wreck' ? Math.max(W.fk, Math.min(w.f, W.fk + dt / W.T.fall * 1.5)) : 0;
  W.side = w.s; W.hy = w.h; W.bound = w.b;
  W.lamp.visible = ph === 'fuse';
  if (ph === 'fall') fallFx(dt); else if (ph === 'fuse') fuseHeard(dt);
  if (ph === 'wreck' && !W.wreck){ W.fk = 1; W.fallHit = true; toWreck(); }
  if (!W.wreck) live(dt); else updateShells(dt);
}

/* a mission retried past its walker: the wreck already lies where it fell (on the way along its path) */
export function walkerWreck(o, idx){
  if (!o || !o.path) return;
  build(o, true); W.idx = idx;
  W.d = W.P.len * 0.62; pathStep(0); W.yaw = pathAt(W.P, W.d).yaw;
  plantFeet(); W.kn = 1; pose(0);
  W.side = 1; W.fallHit = true;
  toWreck();
}
// dev console / tests: tangle every leg (or set the charge) at once
export function walkerSkipStep(){
  if (!W.on || !W.host) return false;
  if (W.phase === 'march'){ for (const a of W.anchors) if (!a.done) tangle(a); }
  else if (W.phase === 'down' && W.neck) W.neck.prog = W.T.neck.time;
  return true;
}
// the objective skipped (dev console, the smoke tests): straight to the wreck
export function walkerSkip(){
  if (!W.on || !W.host || W.wreck) return;
  W.kn = 1; W.side = pickSide(); W.fallHit = true;
  toWreck();
}
