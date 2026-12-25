// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOK IS TAKEN (places, times and words: data/rook-taken.js). An objective kind of its own, SNATCH_KIND: the duel it
// follows ends with VX-7 breaking off (game/mission.js escapeDuel hands it over here), and from there it is
//
//   1 GRAB   the breath between the two objectives: it goes up the wall and has him, and for that second and a half the lens
//            is up there with them
//   2 RUN    leg by leg across the yard with him on its shoulder, facing you; it leaves charges where it stood
//   3 RAMP   up into its ship. F throws your line
//   4 LINE   he has the other end. The ship climbs, you hold, F in time drags it back down. It is cut in the end
//   5 GONE   the ramp shuts on him, the ship goes up over the rim, and three knocks come out of it, further and further off
//   6 BUCKET what he left on the pad. F picks it up, and that is the objective
//
// The hero is never taken off you for longer than that. For the line, and the two seconds after it, the lens is (shared.endCam) and
// both hands are full (shared.handsFull: engine/input.js), but the pulling is yours.
//
// It all plays on every screen out of the part it is in and that part's clock, which the host sends (snatchSnap); each
// screen judges its own hero under the shells and puts its own hero on the end of a line. Only the host decides and speaks.

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { G, player, shared, keys } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { net } from '../net/session.js';
import { groundAt } from '../world/collision.js';
import { buildHunterShip, onRamp, HOLD } from '../world/huntership.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { hunter, hunterAt, hunterLeap, hunterUp, hunterCrouch, hunterStand, hunterFace, hunterEyes, hunterReach, hunterCarry, hunterFrom, hunterStaff, updateHunter, clearHunter, hunterPos } from './hunter.js';
import { rook, rookAt, rookPose, rookWear, rookGrip, rookCheer, knock, bucketMesh, clearRook } from './rook.js';
import { rope } from '../fx/rope.js';
import { haulHands } from '../player/anim/haul.js';
import { cancelSwing } from '../player/jedi/combat.js';
import { freeHands, handsBack } from '../player/holster.js';
import { endRide } from '../player/ride.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { offerWork, takeWork, takeCall } from './handwork.js';
import { comms } from './story.js';
import { lensTo } from './beats.js';
import { holdHero, freeHero } from './held.js';
import { resetCameraRig } from '../engine/camera.js';
import { dispose, ringMesh, discMesh, beamMesh, layBeam, meIn, hurtMe, shoveMe } from './twists/kit.js';
import { explosion, puff, sparks, groundRing } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { engine } from '../audio/sky.js';
import { HAND } from '../data/handwork.js';
import { KNOCK } from '../data/rook.js';
import { updateKeepsake, keepsakeSpot, keepsakeTaken } from './keepsake.js';
import { TAKEN as D, ROOK, MAGISTRATE } from '../data/rook-taken.js';

export const GRAB = 1, RUN = 2, RAMP = 3, LINE = 4, GONE = 5, BUCKET = 6;
// what the mission lends it (game/mission.js)
let API = { mark: (m) => m, kick: () => '', color: () => 0xffffff, voice: () => '' };
export function bindSnatch(api){ API = { ...API, ...api }; }

const FRESH = () => ({ st: 0, i: 0, t: 0, ship: -1, pull: 0, got: 0, did: new Set(), S: null, holo: null, L: null, B: null, shells: [], door: null, me: null, cam: null, eyes: false, at: null, hop: 0, mark: null, taken: 0, spoke: false, was: 0 });
const N = FRESH();
export const snatchState = () => N;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, r2 = (n) => Math.round(n * 100) / 100;
const once = (key) => N.did.has(key) ? false : (N.did.add(key), true);
// true the one time this part's clock passes t
const at = (t, key) => N.t >= t && once(N.st + ':' + N.i + ':' + key);
function go(st, i = 0){ N.st = st; N.i = i; N.t = 0; }
const say = (l) => comms([{ who: l.who, say: l.say, rival: !!l.rival }], { now: true, brisk: true });
function words(list){ if (!list || net.role === 'guest') return; list.forEach((l, k) => { if (at(l.t, 'say' + k)) say(l); }); }

/* ---------- it begins: the duel's foe breaks off, and this is it ---------- */
export function snatchStart(p, yaw){
  keepsakeTaken(false); hunterAt(p.x, p.z, yaw); if (!rook()) seatRook();
  go(GRAB); N.at = [r2(p.x), r2(p.z), r2(yaw)]; setObjectiveHud({ kicker: API.kick(), title: D.hud.title, status: D.hud.grab, warn: true });
}
function seatRook(){ const [x, z, yaw] = D.seat.at; rookAt(x, z, yaw, { y: D.seat.y, up: D.seat.up, pose: 'sit' }); rookWear(true, true); }
// (from further along, a retry or a guest who has only just got here: it is on the wall and it has him)
function onWall(){
  if (!rook()) seatRook(); if (!hunter()) hunterAt(D.wall[0], D.wall[1], -Math.PI / 2, D.wall[2]);
  hunterCarry(1); rookWear(true, true);
}

/* ---------- the objective (host) ---------- */
export const SNATCH_KIND = {
  cue: 'chase',
  music: () => ({ urgency: N.st === LINE ? 0.95 : 0.5, danger: false, focus: N.st === LINE }),
  begin(o, s){ s.on = 1; o.music = 'chase'; if (N.st === GRAB) N.t = 9; if (N.st < RUN){ onWall(); go(RUN); } },
  update(o, s, dt){
    const foot = footAt(), kick = API.kick(), hud = (status, frac = null, title = D.hud.title) => setObjectiveHud({ kicker: kick, title, status, frac, warn: true });
    if (N.st === RUN){
      const leg = D.legs[N.i], p = hunterPos(), h = p && nearHero(p.x, p.z), d = h ? Math.hypot(h.pos.x - p.x, h.pos.z - p.z) : 99, there = legTime(leg), last = N.i === D.legs.length - 1;
      hud(D.hud.run + ' · ' + Math.round(d) + ' M');
      if (d < 13 && N.t > there - 0.4 && once('near' + N.i)) say(D.near[N.i][0]);
      if (N.t < there + leg.rest || last && N.ship < D.ship.come + 0.35) return;
      if (d < leg.near || N.t > there + leg.wait){ if (last) go(RAMP); else go(RUN, N.i + 1); }
      return;
    }
    if (N.st === RAMP){
      const h = nearHero(foot.x, foot.z), d = Math.hypot(h.pos.x - foot.x, h.pos.z - foot.z), id = 'line';
      hud(D.hud.ramp);
      if (N.t < D.ramp.climb * 0.6) return;
      offerWork({ id, x: foot.x, z: foot.z, r: D.ramp.reach, kind: 'call', what: 'line' });
      if (takeCall(id) || N.t > D.ramp.auto && d < D.ramp.reach) go(LINE);
      else if (N.t > D.ramp.leave) go(GONE);
      return;
    }
    if (N.st === LINE){
      const id = 'pull', L = D.line; hud(D.hud.line, N.pull);
      if (N.t > L.throw + 0.5 && N.t < L.cut - 0.35) offerWork({ id, x: foot.x, z: foot.z, r: 40, kind: 'beat', what: 'hold' });
      const w = takeWork(id); if (w > 0){ N.pull += w >= HAND.givePerfect ? L.clean : L.good; N.got++; } else if (w < 0) N.pull -= L.slip;
      N.pull = clamp(N.pull - L.bleed * dt, 0, L.max);
      if (N.t >= L.cut) go(GONE);
      return;
    }
    if (N.st === GONE){ o.music = 'calm'; setObjectiveHud({ kicker: kick, title: D.gone.title, as: D.gone.title, status: '', warn: true }); if (N.t > D.gone.end) go(BUCKET); return; }
    if (N.st === BUCKET){
      const [x, z] = D.bucket.rest, id = 'bucket';
      setObjectiveHud({ kicker: kick, title: D.bucket.title, as: D.bucket.title, status: N.taken ? '' : D.bucket.status });
      if (N.taken) return (N.taken += dt) > D.bucket.hold;
      if (N.t > D.bucket.mark && !N.mark) N.mark = API.mark(makeBeacon(x, z, 0, API.color(), 1.2));
      if (N.mark) pulseMarker(N.mark, dt, G.gt);
      offerWork({ id, x, z, r: 2.3, kind: 'call', what: 'bucket', own: true });
      if (takeCall(id)){ N.taken = 0.001; if (N.mark) N.mark.visible = false; }
    }
  },
};
export const snatchFrac = () => N.st < RUN ? 0 : N.st === RUN ? 0.1 + N.i * 0.2 : N.st === RAMP ? 0.45 : N.st === LINE ? 0.5 + 0.3 * N.t / D.line.cut : N.st === GONE ? 0.85 : 0.95;
const legTime = (leg) => leg.crouch + leg.hops.reduce((s, q) => s + q[2], 0) + (leg.hops.length - 1) * (leg.touch || 0);
const footAt = () => ({ x: D.ship.at[0], z: D.ship.at[2] + HOLD.z - HOLD.ramp + 0.2 });   // the lip of the ramp, lowered

/* ---------- 1 · THE GRAB ---------- */
function grab(dt){
  const Q = D.grab, R = rook();
  words(Q.say);
  if (N.t < Q.jump){ hunterEyes(R && N.t > Q.look ? { x: R.x, y: R.y, z: R.z } : nearHero(D.wall[0], D.wall[1]).pos); hunterCrouch(smooth((N.t - 0.18) / 0.25)); }
  if (at(Q.look, 'look')) sfx(1250, 0.12, 'square', 0.04, 1900);
  if (at(Q.jump - 0.12, 'up') && R){ rookPose('stand'); }
  if (at(Q.jump, 'jump')) hunterLeap(D.wall, { dur: Q.fly, h: Q.h, yaw: -Math.PI / 2 });
  if (at(Q.jump + Q.fly, 'on') && R) hunterFrom(R.yaw);
  const g = N.t - Q.grab; if (g > -0.28 && g < Q.over * 0.5 && R) hunterReach({ x: R.F.g.position.x, y: R.F.g.position.y + 1.1, z: R.F.g.position.z }); else hunterReach(null);
  if (g > 0 && !hunterUp()){ hunterCarry(clamp(g / Q.over, 0.001, 1)); if (at(Q.grab, 'got')){ SFX.impact(V3(D.wall[0], D.wall[2] + 1, D.wall[1]), 0.6); sfx(150, 0.2, 'square', 0.06, 70); } }
}

// it leaps out of your sight, and he is behind you: so the lens is up there before it lands, whichever way you were looking, and
// you have your own eyes back on the two of them as it goes
const WALL = { x: 17.35, y: D.wall[2], z: 6.54, yaw: Math.PI };
function eyes(){
  const Q = D.grab, on = N.st === GRAB && N.t >= Q.see && N.t < Q.see + 3 && player.hp > 0 && !player.downed; if (on === !!N.eyes) return;
  N.eyes = on; if (on) return holdHero((camera) => lensTo(camera, WALL, Q.shot, { t: N.t, shotT: Q.see, shotD: 2 }), { ride: true });
  const p = playerPos(); freeHero(); G.yaw = Math.atan2(D.wall[0] - p.x, D.wall[1] - p.z); G.pitch = 0.02; resetCameraRig();
}

/* ---------- 2 · THE RUN ---------- */
function run(dt){
  const leg = D.legs[N.i]; let t = leg.crouch;
  words(leg.say);
  hunterCarry(1); hunterReach(null); if (N.t < leg.crouch) hunterCrouch(smooth(N.t / leg.crouch)); else hunterCrouch(0);
  leg.hops.forEach(([x, z, dur, h], k) => { if (at(t, 'hop' + k)) hunterLeap([x, z], { dur, h }); t += dur + (leg.touch || 0); });
  const there = legTime(leg);
  // stood there: its back to you, its staff going round behind it, and both eyes on you
  if (N.t > there){ hunterStaff('guard'); if (at(there + 0.35, 'turn')) hunterFace(leg.face); } else hunterStaff('rest');
  leg.shells.forEach((q, k) => { if (at(q.t, 'shell' + k)) shell(q); });
  if (N.i === 0){
    if (N.t > D.door.shut - 0.3) shutDoor(dt);
    if (at(D.ship.call, 'ship')) N.ship = Math.max(N.ship, 0);
  }
  noShot();
}
// you can't fire on it with him over its shoulder, and it knows that
function noShot(){
  if (N.told || !(player.firing || player.trigHeld || player.atkT > 0)) return;
  const p = hunterPos(), me = playerPos(), a = Math.atan2(p.x - me.x, p.z - me.z) - G.yaw;
  if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.4) return;
  N.told = true; floater(V3(p.x, p.y + 3.2, p.z), D.noShot.floater, '#ffb08a', 'key'); if (net.role !== 'guest') comms([D.noShot.line], { brisk: true });
}
function shutDoor(dt){
  if (!N.door){
    const [x, z] = D.door.at, m = N.door = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 2.9), new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.4, metalness: 0.8 }));
    m.position.set(x, 1.4, z + 3); m.userData.noBake = true; m.castShadow = true; scene.add(m); N.doorT = 0;
  }
  if (N.doorT >= 1) return;
  const was = N.doorT; N.doorT = Math.min(1, was + dt / 0.3); N.door.position.z = D.door.at[1] + 3 * (1 - N.doorT * N.doorT);
  if (N.doorT >= 1){ const p = N.door.position; SFX.boom(p, 0.5); sfx(120, 0.4, 'square', 0.1, 50); sparks(V3(p.x + 0.2, 1.4, p.z - 1.4), 0xffc070, 16, 8); G.shake = Math.max(G.shake, 0.25); }
}

/* ---------- what lands on you on the way ---------- */
function shell(q){
  const [x, z] = q.at, col = 0xff5a2a, ring = ringMesh(col, 0.1, 0.85), disc = discMesh(col, 0.22);
  for (const m of [ring, disc]){ m.position.x = x; m.position.z = z; scene.add(m); } ring.scale.setScalar(q.r); disc.scale.setScalar(0.01);
  N.shells.push({ q, x, z, t: 0, ring, disc, beam: null });
  if (!q.gun) sfx(980, 0.08, 'square', 0.05, 1400);
}
function shells(dt){
  for (let i = N.shells.length - 1; i >= 0; i--){
    const s = N.shells[i], q = s.q; s.t += dt;
    if (!s.hit){
      const k = clamp(s.t / q.fuse, 0, 1); s.disc.scale.setScalar(Math.max(0.01, q.r * k)); s.ring.material.opacity = 0.5 + 0.45 * Math.abs(Math.sin(s.t * (6 + k * 18)));
      if (s.t < q.fuse) continue;
      s.hit = true; const p = V3(s.x, 0.3, s.z); explosion(p, q.r * 0.8, true); SFX.boom(p, 0.9);
      const me = playerPos(), d = Math.hypot(me.x - s.x, me.z - s.z); G.shake = Math.max(G.shake, clamp(1 - d / 24, 0, 1) * 0.7);
      if (q.gun && N.S){ s.beam = beamMesh(0xff7a3a, 0.09, 0.95); scene.add(s.beam); const j = N.S.group.localToWorld(new THREE.Vector3(1.2 * (i % 2 ? 1 : -1), 1.6, 5.2)); layBeam(s.beam, j, p); }
      if (meIn(s.x, s.z, q.r)){ hurtMe(D.shell.dmg, s.x, s.z); shoveMe(6, s.x, s.z, 4); }
      drop(s.ring); drop(s.disc); continue;
    }
    if (s.beam){ s.beam.material.opacity *= 0.72; if (s.t < q.fuse + 0.22) continue; drop(s.beam); }
    N.shells.splice(i, 1);
  }
}
const drop = (m) => { scene.remove(m); dispose(m); };

/* ---------- ITS SHIP ----------
   N.ship is its own clock: below 0 it isn't here. It comes in over your head, sets down with its tail to the yard, and stands */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
function bez(P, k, out){ const u = 1 - k; return out.set(0, 0, 0).addScaledVector(_c.set(...P[0]), u * u * u).addScaledVector(_c.set(...P[1]), 3 * u * u * k).addScaledVector(_c.set(...P[2]), 3 * u * k * k).addScaledVector(_c.set(...P[3]), k * k * k); }
function flyShip(dt){
  if (N.ship < 0) return;
  if (!N.S){ N.S = buildHunterShip(); scene.add(engine(N.S.group, 'dropship', { size: 1.4, bus: 'sfx', power: () => N.st === LINE ? 0.75 + 0.25 * (N.hang ?? 0) : N.did.has('down') && N.st < GONE ? 0.5 : 1 })); }   // (it strains against the line)
  const S = N.S, g = S.group, [X, Y, Z] = D.ship.at, C = D.ship.come; N.ship += dt;
  S.glow.color.setHex(G.gt % 0.16 < 0.08 ? 0xffa05a : 0xff7a3a);
  let ramp = HOLD.down;
  if (N.ship < C && N.st < RAMP){
    const k = 1 - (1 - clamp(N.ship / C, 0, 1)) ** 2.4, P = [...D.ship.path, D.ship.at];
    bez(P, k, g.position); bez(P, Math.min(1, k + 0.02), _a).sub(g.position); if (k < 0.97) g.rotation.y = Math.atan2(_a.x, _a.z);
    g.rotation.y *= clamp((1 - k) * 6, 0, 1); g.rotation.x = Math.sin(k * Math.PI) * 0.16 - smooth((k - 0.7) / 0.2) * (1 - smooth((k - 0.93) / 0.07)) * 0.2; g.rotation.z = Math.sin(k * 5) * (1 - k) * 0.4;
    ramp = mix(HOLD.shut, HOLD.down, smooth((N.ship - C * 0.7) / (C * 0.3)));
    const me = playerPos(), over = Math.hypot(me.x - g.position.x, me.z - g.position.z); if (over < 16) G.shake = Math.max(G.shake, 0.3 * (1 - over / 16) + 0.06);
    if (g.position.y < 10) dust(dt, 34);
    if (g.position.y < 5){ const p = playerPos(); if (Math.abs(p.x - X) < 4 && Math.abs(p.z - Z) < 8 && !shared.riding) p.z -= 13 * dt; }   // (nobody is left under it)
  } else {
    if (N.st < LINE && once('down')){ SFX.boom(V3(X, 0, Z), 0.7); groundRing(V3(X, 0.2, Z), 0xe0b090, 11, 0.6); G.shake = Math.max(G.shake, 0.6); }
    g.position.set(X, Y, Z); g.rotation.set(0, 0, 0);
    if (N.st === LINE){
      // it wants to be gone. What is on the end of the line keeps it from it
      const u = smooth(N.t / 2.2), w = Math.sin(N.t * 2.1) * 0.16 + Math.sin(N.t * 5.3) * 0.05; N.hang = mix(N.hang ?? N.pull, N.pull, 1 - Math.exp(-5 * dt));
      g.position.y = Y + (mix(D.line.high[0], D.line.high[1], N.hang) + w) * u; g.rotation.x = -(0.1 + 0.13 * N.hang) * u; g.rotation.z = Math.sin(N.t * 1.7) * 0.05 * u; g.position.x = X + Math.sin(N.t * 0.9) * 0.35 * u;
      ramp = HOLD.down - 0.1 * u; dust(dt, 26);
    }
    if (N.st >= GONE){
      // let go of all at once, it goes up like a cork; then over the rim, nose first
      const t = N.st === GONE ? N.t : 99, h = Y + D.line.high[0], go = Math.max(0, t - 2.6), y = h + 1.6 * (1 - Math.exp(-t * 3)) + 1.15 * t * t; g.position.set(X, y, Z + go * go * 5.5); g.rotation.x = 0.1 * Math.exp(-t * 2) - Math.min(0.34, go * 0.2); g.rotation.z = Math.sin(t * 1.3) * 0.08; g.visible = t < 7.4;
      ramp = mix(HOLD.down - 0.1, HOLD.shut, smooth((t - D.gone.shut[0]) / (D.gone.shut[1] - D.gone.shut[0]))); if (t < 1.8) dust(dt, 30);
    }
  }
  S.ramp.rotation.x = ramp; g.updateMatrixWorld(true);
  // the light in its hold falls on whoever is standing in it, and down the ramp
  if (N.lamp === undefined) N.lamp = holdPoolLight(0xff6a3a, 0, 7) || null;
  if (N.lamp){ N.lamp.position.set(0, HOLD.y + 2.7, HOLD.z + 2.6); g.localToWorld(N.lamp.position); N.lamp.intensity = g.visible ? 2.4 * smooth((ramp - HOLD.shut) / (HOLD.down - HOLD.shut)) : 0; }
}
const _u = new THREE.Vector3();
function dust(dt, n){   // (thrown out from under it, and never into the lens)
  if (Math.random() >= dt * n) return; const a = Math.random() * Math.PI * (N.me ? 1 : 2), [X, , Z] = D.ship.at; _u.set(X + Math.cos(a) * 4.5, 0.3, Z - 1 + Math.sin(a) * 5.5);
  if (_u.distanceTo(camera.position) > 7) puff(_u.clone(), 0xc8a088, 0.6 + Math.random() * 0.6, 0.7, V3(Math.cos(a) * 7, 0.8, Math.sin(a) * 7));
}

/* ---------- 3, 4 · THE RAMP, AND THE LINE ---------- */
// where it stands on the ramp: backing up it, then dragged down it again by whoever is on the other end
function onBoard(dt){
  const S = N.S; if (!S || !hunter()) return;
  const L = D.line, F = D.gone, in0 = smooth((N.t - 0.1) / F.shut[0]), in1 = smooth((N.t - F.shut[0]) / 0.8);
  const k = N.st === RAMP ? mix(HOLD.ramp + 0.6, D.ramp.k, smooth(N.t / D.ramp.climb)) : N.st === LINE ? mix(L.out[0], L.out[1], N.hang ?? 0) + Math.sin(N.t * 6.1) * 0.03
    : mix(mix(mix(L.out[0], L.out[1], N.hang ?? 0), 0.1, in0), -1.35, in1);   // (dragged down it; then up at the sill with him, and in, ducking, as it shuts)
  hunterCrouch(N.st === GONE ? in1 : 0);
  onRamp(S, k, 0.1, _a); S.group.localToWorld(_a); const g = hunter().F.g; g.position.x = _a.x; g.position.z = _a.z; hunterStand(_a.y); g.position.y = _a.y; hunter().leap = null;
  hunterFace(S.group.rotation.y); hunterCarry(1);
}
function line(dt){
  const L = D.line, R = rook(); words(L.say);
  if (N.st === LINE && !N.L){ N.L = rope({ n: 26, r: 0.022 }); }
  if (at(0, 'throw')){ SFX.dash(); sfx(900, 0.1, 'square', 0.06, 320); G.hitstop = Math.max(G.hitstop, 0.03); }
  if (at(L.throw, 'caught')){ sfx(160, 0.2, 'sawtooth', 0.09, 70); SFX.land(0.7); G.shake = Math.max(G.shake, 0.3); }
  hunterStaff(N.t > L.cut - 0.07 ? 'cut' : N.t > L.raise ? 'raise' : 'rest');
  // his end of it
  if (R){ const J = R.F.target.rig; J.chest.getWorldPosition(_a); lineFrom(_b); _d.subVectors(_b, _a).normalize(); _e.copy(_a).addScaledVector(_d, 0.62); _e.y -= 0.06;
    if (N.t > L.throw - 0.05) rookGrip(_e.clone(), _d.clone().negate()); N.end = (N.end || new THREE.Vector3()).copy(_e); }
  // it goes out, and from then on it is as tight as a line gets
  const out = clamp(N.t / L.throw, 0, 1); lineFrom(_b);
  if (N.end){ if (out < 1) N.L.lay(_b, _c.lerpVectors(_b, N.end, out).setY(mix(_b.y, N.end.y, out) + Math.sin(out * Math.PI) * 0.7)); else N.L.step(dt, _b, N.end, _b.distanceTo(N.end) * 0.99); }
  if (at(L.bucket, 'bucket')) dropBucket();
  // the Magistrate, on the ramp between the two of you, no more there than he ever is
  if (N.t > L.holo && N.t < L.raise && !N.holo){ N.holo = makeFigure(MAGISTRATE, 0, 0, Math.PI, { holo: true }); if (N.holo) N.holo.g.userData.noBake = true; sfx(320, 0.4, 'sine', 0.06, 760); }
  if (N.t > L.raise + 0.35 && at(L.cut - 0.05, 'swing')) SFX.whoosh(hunterPos(), true);
}
function standHolo(dt){
  if (!N.holo || !N.S) return;
  onRamp(N.S, 2.5, 0.95, _a); N.S.group.localToWorld(_a); const g = N.holo.g; N.holo.talk = N.st === LINE && N.t > D.line.holo + 0.2; N.holo.look = playerPos(); g.position.set(_a.x, _a.y, _a.z); stepFigure(N.holo, dt); g.position.y = _a.y; if (N.holo.base) N.holo.base.position.copy(g.position);
  if (N.st === GONE || N.t > D.line.raise){ dropFigure(N.holo); N.holo = null; }   // (he has said it. He isn't there to watch)
}
// where this screen's own line starts: its hero's hands
const lineFrom = (out) => haulHands(out) || out.copy(playerPos()).setY(playerPos().y + 1.4);

/* ---------- this screen's hero, on the end of it ---------- */
const SPOTS = [[0.5, 0], [-1.7, -0.7], [2.6, -0.8], [-3.6, -1.6]];   // four of them, side by side (m off the first one's)
const mySpot = () => SPOTS[net.role === 'guest' ? clamp(net.slot || 1, 1, 3) : 0];
function holdOn(){
  endRide('cut'); const p = playerPos(); N.me = { from: p.clone(), t: 0, hands: freeHands(), y0: G.yaw };
  shared.riding = shared.handsFull = true; shared.endCam = lens; document.body.classList.add('handsfull'); player.firing = player.trigHeld = player.blockHeld = false; player.zoom = false; player.kneel = null; cancelSwing(); player.vel.set(0, 0, 0);
}
function letGo(){
  if (!N.me) return; handsBack(N.me.hands); N.me = null; shared.riding = shared.handsFull = false; shared.endCam = null; player.haul = player.kneel = null; N.cam = null; document.body.classList.remove('handsfull');
}
function hero(dt){
  if (N.st === LINE && !N.me && player.hp > 0 && !player.downed) holdOn();
  const Q = N.me; if (!Q) return;
  Q.t += dt; const [dx, dz] = mySpot(), foot = footAt(), p = playerPos(), z0 = foot.z - 4.7 + dz, x0 = foot.x + dx;
  player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; player.grounded = true;
  if (N.st === LINE){
    // dragged in as it climbs, a step back for every step he wins; his boots plough the sand
    const drag = mix(1.7, -0.9, N.hang ?? N.pull) * smooth((N.t - 0.5) / 2.4), k = smooth(Q.t / 0.35), x = mix(Q.from.x, x0, k), z = mix(Q.from.z, z0 + drag, k), v = Math.abs(z - p.z) / Math.max(dt, 1e-3);
    p.set(x, groundAt(x, z, p.y + 0.6), z);
    if (N.end){ player.haul = { to: N.end, heave: N.t - (Q.pulled ?? -9) < 0.42 ? 1 : 0 }; player.faceYaw = player.group.rotation.y = Math.atan2(N.end.x - x, N.end.z - z); }
    if (N.got !== Q.got){ if (Q.got != null){ Q.pulled = N.t; sfx(120, 0.18, 'sawtooth', 0.06, 60); G.shake = Math.max(G.shake, 0.16); } Q.got = N.got; }
    if (Q.t > 0.4 && v > 0.12 && Math.random() < dt * 30) puff(V3(x + (Math.random() - 0.5) * 0.6, p.y + 0.1, z + 0.4), 0xc89a80, 0.7, 0.45, V3((Math.random() - 0.5) * 2, 0.8, 1.5));
    G.yaw = 0; G.pitch = -0.05; return;
  }
  // it goes slack all at once, and he goes over backwards
  const F = D.gone, t = N.t, u = clamp(t / F.fall, 0, 1); player.haul = null;
  if (Q.off == null) Q.off = { x: p.x, z: p.z };
  const z = Q.off.z - F.back * (1 - (1 - u) ** 2), y = groundAt(p.x, z, 1); p.set(Q.off.x, y + Math.sin(u * Math.PI) * 0.75, z); player.group.rotation.x = 0;
  if (at(F.fall, 'down')){ SFX.land(1); groundRing(V3(p.x, y + 0.05, p.z), 0xe0b090, 2.4, 0.4); G.shake = Math.max(G.shake, 0.35); player.kneel = {}; }
  if (t < F.free){ player.faceYaw = player.group.rotation.y = 0; G.yaw = 0; G.pitch = -0.28; } else letGo();
}

/* ---------- 5 · GONE ---------- */
function gone(dt){
  const F = D.gone; words(F.say);
  if (at(0, 'cut')){
    if (N.L){ N.L.cut(0.86); const q = N.L.P[N.L.P.length - 1]; sparks(q, 0xffe0b0, 26, 13); burst(q, 0xffd08a, 14, 7, 4, 0.5); }
    SFX.clash(hunterPos(), true); sfx(1500, 0.3, 'square', 0.07, 210); G.hitstop = Math.max(G.hitstop, 0.09); G.shake = Math.max(G.shake, 0.55);
  }
  hunterStaff('rest');
  if (N.L){ lineFrom(_b); const R = rook(); if (R) R.F.target.rig.chest.getWorldPosition(_a), _a.y -= 0.12; N.L.step(dt, N.t < F.fall ? _b : null, R ? _a : null, N.L.len); if (N.L.far) N.L.far.mesh.visible = N.L.far.rim.visible = N.t < F.shut[1]; if (R && N.t < F.shut[1]) rookGrip(_a.clone(), _d.set(0, 1, 0).clone(), N.t > 0.75); }
  if (at(F.shut[1], 'shut')){ const p = N.S ? N.S.group.position : V3(0, 6, 28); SFX.boom(p, 0.45); sfx(110, 0.5, 'square', 0.1, 44); clearHunter(); clearRook(); }
  for (const [t, k] of F.knocks) if (at(t, 'knock' + t) && N.S) knock('hull', N.S.group.position, { k });
}

/* ---------- 6 · THE BUCKET ----------
   It comes off him as he looks up at you, hits the ramp, and is where it fell when everything else has gone */
function dropBucket(){
  const R = rook(), m = bucketMesh(), p = new THREE.Vector3(); if (R) R.F.target.rig.head.getWorldPosition(p); else p.set(0, 4, 23);
  rookWear(false); m.scale.setScalar(R ? R.F.scale * 1.42 : 1.4); scene.add(m); N.B = { m, t: 0, from: p, dings: 0 };
}
const HOPS = [[0, 0.62, 0], [0.62, 1.02, 0.9], [1.02, 1.3, 0.35], [1.3, 1.45, 0.12]];   // from his head to the ramp, and three bounces [from, to, how high]
function bucket(dt){
  if (!N.B && N.st >= BUCKET){ N.B = { m: bucketMesh(), t: 99, from: V3(0, 4, 23), dings: 9 }; N.B.m.scale.setScalar(1.4); scene.add(N.B.m); }   // (nobody ever got a line on him: it came off all the same)
  const B = N.B; if (!B) return;
  const [x, z, yaw] = D.bucket.rest; B.t += dt; const t = B.t, m = B.m;
  if (N.taken){ inHand(dt); return; }
  const k = clamp(t / 1.45, 0, 1), y = groundAt(x, z, 1) + 0.29; let h = 0;
  const [a, b, up] = HOPS.find(q => t < q[1]) || [1.45, 9e9, 0], u = clamp((t - a) / (b - a), 0, 1);
  h = a === 0 ? mix(B.from.y, y, u * u) : y + 4 * up * u * (1 - u);
  m.position.set(mix(B.from.x, x, smooth(k)), h, mix(B.from.z, z, k));
  const roll = t < 1.45 ? 0 : Math.sin((t - 1.45) * 5) * 0.5 * Math.exp(-(t - 1.45) * 0.9);   // (on its side it rocks, and rocks, and stops)
  m.rotation.set(Math.PI / 2 * smooth(t / 1.3) * 1.0 + (1 - k) * t * 5, yaw, roll, 'YXZ');
  const n = HOPS.filter(q => t >= q[1]).length; if (n > B.dings && B.dings < 4){ B.dings = n; sfx(620 - n * 40, 0.16, 'triangle', 0.09 / n, 480); puff(V3(m.position.x, y - 0.2, m.position.z), 0xc8a088, 0.6, 0.4, V3(0, 0.6, 0)); }
}
// down on a knee with it in his hand, its two holes looking up at him. He knocks on it, three times. Then it goes on his belt
const _spot = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, _q0 = new THREE.Quaternion(), _e0 = new THREE.Euler(0, 0, 0, 'YXZ');
function inHand(dt){
  const F = D.bucket, B = N.B, m = B.m, mine = net.role !== 'guest'; let t = B.up = (B.up || 0) + dt;
  if (!B.k){ B.k = true; B.s0 = m.scale.x; B.p0 = m.position.clone(); B.q0 = m.quaternion.clone();
    if (mine){ player.kneel = { reach: 1 }; B.hands = freeHands(); const p = playerPos(); player.faceYaw = player.group.rotation.y = Math.atan2(m.position.x - p.x, m.position.z - p.z); shared.handsFull = true; shared.endCam = lens; document.body.classList.add('handsfull'); } }
  if (B.done) return;
  // (he has seen enough of it: a step and he's up)
  if (mine && t > F.lift[1] && t < F.up && 'wasd'.split('').some(k => keys[k])){ N.taken += F.up - t; t = B.up = F.up; }
  const h = mine ? playerPos() : nearHero(F.rest[0], F.rest[1]).pos, y = mine ? player.group.rotation.y : Math.atan2(F.rest[0] - h.x, F.rest[1] - h.z);
  if (mine){ const R = player.rig; R.armR.wr.updateWorldMatrix(true, false); _a.set(0, -0.1, 0.04); R.armR.wr.localToWorld(_a); _a.y += 0.2; } else _a.set(h.x + Math.sin(y) * 0.6, (h.y || 0) + 1.1, h.z + Math.cos(y) * 0.6);
  const k = smooth((t - F.lift[0]) / (F.lift[1] - F.lift[0])), tapping = t - F.tap;
  if (k > 0 && once('lift')) sfx(520, 0.12, 'triangle', 0.05, 700);
  _q0.setFromEuler(_e0.set(-0.42, y + Math.PI, Math.sin(t * 1.3) * 0.03)); m.position.lerpVectors(B.p0, _a, k); m.quaternion.slerpQuaternions(B.q0, _q0, k); m.scale.setScalar(B.s0 * (1 - 0.2 * k));
  if (tapping > -0.5 && t < F.up - 0.2){   // his fist against the side of it
    const u = tapping / KNOCK.gap, hit = u > -0.5 && u < KNOCK.n ? Math.max(0, 1 - Math.abs((u + 0.5) % 1 - 0.5) * 2.6) : 0;
    if (mine) player.kneel = { reach: 1, hand: (B.fist || (B.fist = new THREE.Vector3())).set(m.position.x + Math.cos(y) * (0.5 - hit * 0.14), m.position.y + 0.1, m.position.z - Math.sin(y) * (0.5 - hit * 0.14)) };
    if (tapping >= 0 && once('tap')) knock('tin', m.position, { k: 0.9, size: 0.42 });
    m.position.x -= Math.cos(y) * hit * 0.015; m.position.z += Math.sin(y) * hit * 0.015;
  } else if (mine && player.kneel && player.kneel.hand) player.kneel = { reach: 1 };
  if (t >= F.up && once('up') && mine){ player.kneel = null; free(); }
  if (t >= F.belt[0]){
    updateKeepsake(0, false); const u = smooth((t - F.belt[0]) / (F.belt[1] - F.belt[0])); if (!B.p1){ B.p1 = m.position.clone(); B.q1 = m.quaternion.clone(); }
    if (keepsakeSpot(_spot)){ m.position.lerpVectors(_a, _spot.p, u); m.quaternion.slerpQuaternions(B.q1, _spot.q, u); m.scale.setScalar(mix(B.s0 * 0.8, Math.abs(_spot.s.x), u)); }
    if (u >= 1){ B.done = true; m.visible = false; keepsakeTaken(); SFX.land(0.2); sfx(700, 0.06, 'square', 0.04, 900); if (B.hands){ handsBack(B.hands); B.hands = null; } }
  }
}
function free(){ if (N.me) return; shared.handsFull = false; shared.endCam = null; N.cam = null; document.body.classList.remove('handsfull'); }

/* ---------- THE LENS ----------
   While the line holds: over your shoulder up it; him; the two of them and the ramp between; and from up there, down at you */
const _pos = new THREE.Vector3(), _look = new THREE.Vector3();
const SHOTS = {
  // the two ends of it, and everything between
  both(p, face, S){ _pos.set(p.x + 3.1, p.y + 1.15, p.z - 1.9); _look.set(mix(p.x, face.x, 0.5), mix(p.y + 1.35, face.y, 0.46), mix(p.z, face.z, 0.36)); return 50; },
  // him, from halfway down the ramp
  him(p, face, S){ S.group.localToWorld(onRamp(S, 3.6, -1.7, _pos)); _pos.y += 1.6; _look.copy(face); _look.y -= 0.12; return 38; },
  // whoever sent it, with the line running through him
  sent(p, face, S){ _pos.set(p.x - 2.0, p.y + 1.5, p.z - 2.5); _look.set(mix(p.x, face.x, 0.6) + 0.5, mix(p.y + 1.5, face.y, 0.5), mix(p.z, face.z, 0.7)); return 46; },
  // the staff coming round
  staff(p, face, S){ const h = hunterPos(); _pos.set(h.x - 2.5, h.y + 0.75, h.z - 3.7); _look.set(mix(h.x, face.x, 0.45) + 0.1, h.y + 2.15, h.z); return 46; },
  // let go of, he is still looking at you. It goes up with him, and shuts
  face(p, face, S){ S.group.localToWorld(_pos.set(-0.75, HOLD.y + 2.15, HOLD.z - 4.5)); S.group.localToWorld(_look.set(-0.12, HOLD.y + 1.95, HOLD.z)).lerp(face, 0.55); _look.y -= 0.2; return 42 - 9 * smooth(N.t / 1.6); },
  // what he left, and him looking at it
  over(p){ const y = player.group.rotation.y, fx = Math.sin(y), fz = Math.cos(y), at = (f, r, h, out) => out.set(p.x + fx * f - fz * r, p.y + h, p.z + fz * f + fx * r); at(-0.45, 1.08, 1.8, _pos); at(0.42, 0.12, 1.43, _look); return 50; },
  // and you on the ground, and it going up
  left(p, face, S){ _pos.set(p.x + 1.7, p.y + 0.6, p.z - 3.3); _look.copy(S.group.position).setY(S.group.position.y + 1.6).sub(_pos).normalize(); _look.lerp(_b.set(p.x, p.y + 1.0, p.z + 0.4).sub(_pos).normalize(), 0.5).add(_pos); return 62; },
};
const CUTS = [[3.9, 'both'], [7.45, 'him'], [10.95, 'sent'], [99, 'staff']], RATE = { face: 40 };
function lens(camera, dt){
  const left = N.st === BUCKET; if (left ? !N.B : !N.me || !N.S) return; const p = playerPos(), R = rook(), C = N.cam || (N.cam = { shot: '', pos: camera.position.clone(), look: new THREE.Vector3(), fov: camera.fov });
  if (R) R.F.target.rig.head.getWorldPosition(_d); else if (N.S) _d.copy(N.S.group.position).setY(N.S.group.position.y + 3);
  const shot = left ? 'over' : N.st === LINE ? CUTS.find(q => N.t < q[0])[1] : N.t < D.gone.cut ? 'staff' : N.t < D.gone.face ? 'face' : 'left', fov = SHOTS[shot](p, _d, N.S);
  // the first of them is come to from wherever you were looking; the rest are cuts
  if (C.shot === ''){ camera.getWorldDirection(C.look).multiplyScalar(6).add(camera.position); C.shot = shot; C.in = 0.55; }
  if (shot !== C.shot){ C.shot = shot; C.pos.copy(_pos); C.look.copy(_look); C.fov = fov; }
  else { C.in = Math.max(0, C.in - dt); const u = 1 - Math.exp(-(RATE[shot] || 6) * dt); C.pos.lerp(_pos, u); C.look.lerp(_look, u); C.fov += (fov - C.fov) * u; }
  // (the play camera's own shake is standing down: engine/camera.js)
  G.shake = Math.max(0, G.shake - dt * 2.2); const j = (0.006 + 0.012 * (N.st === LINE ? N.pull : 0) + Math.min(1, G.shake) ** 2 * 0.09) * G.shakeScale;
  camera.position.copy(C.pos).add(_b.set(Math.sin(N.t * 31) * j, Math.sin(N.t * 37 + 1) * j, 0)); camera.up.set(0, 1, 0); camera.lookAt(C.look);
  if (Math.abs(camera.fov - C.fov) > 0.05){ camera.fov = C.fov; camera.updateProjectionMatrix(); }
}

/* ---------- every frame, every screen ---------- */
export function updateSnatch(dt, guest){
  if (!N.st || !(dt > 0)) return;
  N.t += dt; const st = N.st;
  if (!N.taken) shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);   // (no notes and no rewards until you have his bucket: ui/popups.js, force-toast.js)
  if (st !== N.was){ if (st > GRAB && st < GONE && !hunter()) onWall(); if (st > RUN && N.ship < D.ship.come) N.ship = D.ship.come; N.was = st; }
  if (st >= RUN && st < GONE) hunterEyes(nearHero(hunterPos().x, hunterPos().z).pos);
  if (st === GRAB) grab(dt); else if (st === RUN) run(dt); eyes();
  flyShip(dt);
  if (st >= RAMP && st <= GONE && hunter()) onBoard(dt);
  if (st === RAMP) hunterStaff('rest');
  updateHunter(dt);
  if (st === LINE) line(dt); else if (st === GONE) gone(dt);
  standHolo(dt); hero(dt); shells(dt); bucket(dt);
}
export const snatchSnap = () => N.st ? [N.st, N.i, r2(N.t), r2(N.ship), r2(N.pull), N.got, N.taken ? 1 : 0, N.st === GRAB ? N.at : 0] : undefined;
export function snatchSync(w){
  if (!w){ if (N.st) clearSnatch(); return; }
  if (N.st !== w[0] || N.i !== w[1] || Math.abs(N.t - w[2]) > 0.4) N.t = w[2];
  if (!N.st && w[0] === GRAB && !hunter()){ const [x, z, yaw] = w[7] || [0, 0, 0]; hunterAt(x, z, yaw); }
  N.st = w[0]; N.i = w[1]; if (N.ship < 0 && w[3] >= 0 || Math.abs(N.ship - w[3]) > 0.6) N.ship = w[3]; N.pull = w[4]; N.got = w[5]; if (w[6] && !N.taken) N.taken = 0.001;
}
export function clearSnatch(){
  if (N.eyes) freeHero(); letGo(); free(); if (player.haul) player.haul = null; if (N.B && N.B.k && player.kneel) player.kneel = null;
  keepsakeTaken(false);
  if (N.L) N.L.dispose(); if (N.holo) dropFigure(N.holo); if (N.S){ scene.remove(N.S.group); dispose(N.S.group); } if (N.door){ scene.remove(N.door); dispose(N.door); }
  if (N.B){ N.B.m.removeFromParent(); if (N.B.hands) handsBack(N.B.hands); }
  for (const s of N.shells) for (const m of [s.ring, s.disc, s.beam]) if (m && m.parent) drop(m);
  if (N.lamp) releasePoolLight(N.lamp);
  clearHunter(); Object.assign(N, FRESH()); delete N.lamp; delete N.hang; delete N.end; delete N.told;
}
// tests and pictures (window.GAME.snatch)
export const snatchApi = { state: snatchState, start: snatchStart, snap: () => snatchSnap(), go, hunter };
