// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW A MISSION ENDS, when it isn't a duel (numbers and words: data/endings.js; which mission has which: data/missions.js).
//
//   EXTRACT_KIND   an objective kind: take the prize, fight back to the landing zone while the waves close up, hold it until
//                  the ship is on the ground, and get on. Somebody named may come after you: beat them, or leave them behind
//   ESCAPE_KIND    a `flee` with a `pickup`: take it and run for the ship with the ground going behind you (twists/flood.js)
//   relief         an objective's `after: 'relief'`: its clock ran out, and the gunships come in over your head and clear the field
//
// Getting on is the same for both: the ship climbs away with every hero standing in its hatch, seen from the ground, and it
// is still climbing when the mission is called won. Everything here runs on every screen from a few numbers the host sends
// (endingSnap): the ship's stage and its clock, who carries the prize, the gunships' clock. Only the host spawns, hurts foes
// and decides; each screen moves its own hero.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, player, enemies, shared, solids, heroKey } from '../state.js';
import { allies } from '../allies/squad.js';
import { V3, clamp, rand } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players, targetable } from '../player/players.js';
import { net } from '../net/session.js';
import { damageEnemy } from '../enemies/damage.js';
import { showBanner } from '../ui/banners.js';
import { burst } from '../fx/particles.js';
import { explosion, puff, groundRing, sparks } from '../fx/ink.js';
import { S } from '../audio/sfx.js';
import { engine } from '../audio/sky.js';
import { solidsChanged, segBlockedBySolids } from '../world/collision.js';
import { buildGunship } from '../world/arenas/outpost.js';
import { dropLive } from '../world/camblock.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { smallHelm } from '../world/small-helm.js';
import { animateCivilian } from '../enemies/civilian.js';
import { stepHeel } from './heel.js';
import { makeBeacon, pulseMarker, setObjectiveHud, heroIn, nearHero } from './objectives.js';
import { partyWave } from './flow.js';
import { newPace, paceTick } from './pacing.js';
import { costOf } from './lineups.js';
import { shipMesh } from './twists/gunship.js';
import { dispose } from './twists/kit.js';
import { mmss } from '../data/medals.js';
import { medalsHold } from './medals.js';
import { PICKUP, EXTRACT, RELIEF, FLOOD_LOOK, ENDING_WORDS as W } from '../data/endings.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { mopUp } from './mopup.js';
import { MOPUP_WORDS } from '../data/mopup.js';
import { squadAboard, boardingOn, squadRides, puppetsAboard, clearAboard } from './all-aboard.js';

const words = (v) => v && typeof v === 'object' && !Array.isArray(v) ? heroKey(v) : v;
// what the mission lends it (game/mission.js)
let API = { find: () => false, finding: () => false, mark: (m) => m, unmark(){}, spawn(){}, cast: (g) => g, group(){}, arc: null, named: () => null, hero: (o) => o, alive: () => 0, kick: () => '', color: () => 0xffffff };
export function bindEndings(api){ API = { ...API, ...api }; }

const FRESH = () => ({ st: 0, t: 0, ship: null, P: null, gunT: 0, shots: [], prize: null, taken: false, by: null, sea: null, seaR: null, seaAt: null, rel: null, ride: null, edge: false, boomT: 0, rider: null, kid: 0, kidT: 0 });
const E = FRESH();   // st: the ship's stage: 0 not called · 1 coming in · 2 down · 3 climbing away
export const endingState = () => E;

/* ---------- THE SHIP ---------- */
// where its ramp's lip is, and the way the ramp faces (its tail: -z as it's built, turned round by yaw: Math.PI)
const facing = (P) => (P.yaw ? 1 : -1);
export function footOf(o){ const P = o.pickup; return { x: P.at[0], z: P.at[1] + facing(P) * PICKUP.foot }; }
const zoneOf = (o) => { const P = o.pickup; return { x: P.at[0], z: P.at[1] + facing(P) * (PICKUP.foot + PICKUP.zone) }; };
function callShip(P, t = 0){
  if (E.ship && E.P === P) return;
  if (E.ship) dropShip();
  const n0 = solids.length, sh = buildGunship(P.at[0], P.at[1], P.look || {});
  solids.length = n0; solidsChanged();   // (nothing to bump into until it is down)
  if (sh.group.parent) sh.group.parent.remove(sh.group);
  scene.add(engine(sh.group, 'gunship', { size: 1.1, bus: 'sfx' }));
  sh.group.rotation.y = P.yaw ? Math.PI : 0;
  if (P.yaw) for (const s of sh.solids) s.z = 2 * P.at[1] - s.z;
  E.ship = sh; E.P = P; E.st = 1; E.t = t; E.solid = false;
}
function solidShip(on){
  if (!E.ship || E.solid === on) return;
  E.solid = on;
  if (on) solids.push(...E.ship.solids); else for (const s of E.ship.solids){ const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); }
  solidsChanged();
}
function dropShip(){ if (!E.ship) return; solidShip(false); dropLive(E.ship.group); scene.remove(E.ship.group); dispose(E.ship.group); E.ship = null; E.P = null; E.st = 0; }
const ease = (x) => { x = clamp(x, 0, 1); return 1 - (1 - x) ** 3; };
// anyone under it as it sets down is blown out toward the ramp's side
function wash(p, dt, k = 1){
  const P = E.P, dx = p.x - P.at[0], dz = p.z - P.at[1];
  if (Math.abs(dx) > 3.6 || Math.abs(dz) > 6.6) return false;
  p.z += facing(P) * 13 * k * dt; if (Math.abs(dx) > 0.2) p.x += Math.sign(dx) * 3 * dt;
  return true;
}
function flyShip(dt, host){
  const sh = E.ship, P = E.P, g = sh.group, f = facing(P);
  E.t += dt;
  sh.glow.color.setHex(E.t % 0.2 < 0.1 ? 0xbfe8ff : 0x8ad0ff);
  if (E.st === 1){
    // it comes over from behind its nose, flares, and settles
    const u = ease(E.t / PICKUP.come), far = 1 - u;
    g.position.set(P.at[0] + Math.sin(u * 2.4) * far * 16, PICKUP.high * far ** 1.5, P.at[1] - f * PICKUP.away * far);
    g.rotation.x = 0.22 * Math.sin(Math.min(1, far * 1.4) * Math.PI) * 1; g.rotation.z = Math.sin(u * 5) * far * 0.35;
    sh.ramp.rotation.x = 1.3 - 1.66 * clamp((E.t - PICKUP.come * 0.72) / (PICKUP.come * 0.28), 0, 1);
    if (g.position.y < 9){
      G.shake = Math.max(G.shake, 0.18);
      if (Math.random() < dt * 40){ const a = rand(0, Math.PI * 2); puff(V3(P.at[0] + Math.cos(a) * 5, 0.4, P.at[1] + Math.sin(a) * 6), 0xcfc0a8, rand(1.4, 2.4), 0.8, V3(Math.cos(a) * 9, 1, Math.sin(a) * 9)); }
      if (g.position.y < 5){ wash(playerPos(), dt); if (host) for (const e of enemies) if (!e.dead) wash(e.group.position, dt); for (const a of allies) if (!a.net) wash(a.group.position, dt); }
    }
    if (E.t >= PICKUP.come && host) land();
    return;
  }
  if (E.st === 2){
    g.position.set(P.at[0], 0, P.at[1]); g.rotation.x = g.rotation.z = 0; sh.ramp.rotation.x = -0.36;
    if (!E.solid) touchDown(host);
    cover(dt, host);
    return;
  }
  // away: straight up, then off along its nose
  const t = E.t, L = PICKUP.lift, top = L.top / L.climb;
  solidShip(false);
  g.position.y = t < top ? 0.5 * L.climb * t * t : 0.5 * L.climb * top * top + L.top * (t - top);
  const go = Math.max(0, t - 2.4);   // (well up first: some of these places have cliffs round them)
  g.position.z = P.at[1] - f * 0.5 * L.go * go * go; g.position.x = P.at[0] + go * go * 0.8;
  g.rotation.x = -Math.min(0.3, go * 0.14); g.rotation.z = -Math.min(0.2, go * 0.07);
  // in the story the chapter's last words come next: cut to it holding over the field while they are said
  if (t > L.over){
    // whoever is still down there has lost you, and so has anyone who turns up after: the chapter's close waits for the fight to be
    // over (net/foes.js holdPopups), and nobody up here can end it
    if (host && (enemies.length || G.spawnQueue.length)){ for (const e of enemies) removeEnemy(e); enemies.length = 0; G.spawnQueue.length = 0; }
    const u = t - L.over, [hx, hy, hz] = P.hang || [P.at[0], L.hang, P.at[1] - f * 2]; g.position.set(hx, hy + Math.sin(u * 0.9) * 0.4, hz); g.rotation.x = 0; g.rotation.z = Math.sin(u * 0.6) * 0.03; }
  sh.ramp.rotation.x = -0.36 + clamp((t - 0.4) / 1.4, 0, 1) * 0.3;
  if (E.t < 1.6 && Math.random() < dt * 30) burst(V3(P.at[0] + rand(-4, 4), 0.3, P.at[1] + rand(-5, 5)), 0xcfc0a8, 2, 6, 2, 0.8);
}
function land(){ E.st = 2; E.t = 0; }
function touchDown(host){
  const P = E.P, at = V3(P.at[0], 0, P.at[1]);
  // whoever is still under it steps out by the ramp
  const out = (p) => { if (Math.abs(p.x - P.at[0]) < 2.9 && Math.abs(p.z - P.at[1]) < 6.4) p.z = P.at[1] + facing(P) * (PICKUP.foot + 0.6); };
  out(playerPos()); for (const a of allies) if (!a.net) out(a.group.position); if (host) for (const e of enemies) if (!e.dead) out(e.group.position);
  solidShip(true);
  groundRing(at, 0xe0d0b0, 11, 0.6); S.boom(at, 0.7); G.shake = Math.max(G.shake, 0.6);
  if (host){
    for (const e of [...enemies]){ const p = e.group.position, d = Math.hypot(p.x - at.x, p.z - at.z); if (!e.dead && !e.converted && d < PICKUP.wash) damageEnemy(e, 20, V3(p.x - at.x, 0, p.z - at.z).normalize(), 12, false, false, { launch: true }); }
    showBanner(W.landed[0], W.landed[1], 2.2);
  }
}
// its guns keep the ramp clear while it stands there (a guest draws its own shots, at the foes it is shown)
function cover(dt, host){
  for (const s of [...E.shots]){ s.t -= dt; s.m.material.opacity = Math.max(0, s.t / 0.12); if (s.t <= 0){ scene.remove(s.m); dispose(s.m); E.shots.splice(E.shots.indexOf(s), 1); } }
  if ((E.gunT -= dt) > 0) return;
  const P = E.P, Gn = PICKUP.guns;
  let best = null, bd = Gn.range;
  for (const e of enemies){ if (e.dead || e.t.beast || e.converted) continue; const p = e.group.position, d = Math.hypot(p.x - P.at[0], p.z - P.at[1]); if (d < bd){ bd = d; best = e; } }
  E.gunT = best ? Gn.every : 0.2;
  if (!best) return;
  const p = best.group.position, from = new THREE.Vector3(P.at[0] + (p.x > P.at[0] ? 2 : -2), 3.4, P.at[1]), to = new THREE.Vector3(p.x, p.y + 1, p.z), len = from.distanceTo(to);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 1, toneMapped: false, depthWrite: false }));
  m.position.copy(from).add(to).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); m.scale.y = len; m.userData.noBake = true;
  scene.add(m); E.shots.push({ m, t: 0.12 });
  sparks(to, 0x9fe8ff, 5, 8); S.gun('allyScout', { pos: from });
  if (host) damageEnemy(best, Gn.dmg, V3(to.x - from.x, 0, to.z - from.z).normalize(), 6);
}

/* ---------- GETTING ON (both endings) ---------- */
// host, while the ship is down: true once it's time to go
function boarding(o, s, dt){
  const foot = footOf(o), up = players.filter(h => h.local ? player.hp > 0 && !player.downed : targetable(h));
  const on = up.filter(h => Math.hypot(h.pos.x - foot.x, h.pos.z - foot.z) < PICKUP.board || aboard(h.pos)).length;
  s.mark.position.set(foot.x, 0, foot.z);
  s.wait = on ? (s.wait || 0) + dt : 0; if (E.t < 0.7) return false;   // (it settles first)
  if (E.st === 2 && !kidIn(s, foot, dt, on)){ setObjectiveHud({ kicker: API.kick(), title: o.title, frac: 1, status: MOPUP_WORDS.first }); return false; }
  if (E.st === 2 && (on || boardingOn()) && !squadAboard(E.P, dt, beside(o)) && on){ setObjectiveHud({ kicker: API.kick(), title: o.title, frac: 1, status: MOPUP_WORDS.squad }); return false; }   // (and then your own: game/all-aboard.js)
  setObjectiveHud({ kicker: API.kick(), title: o.title, frac: 1, warn: !on, status: on && on < up.length ? W.wait + ' ' + mmss(Math.max(0, PICKUP.wait - s.wait)) : W.down });
  return on > 0 && (on >= up.length || s.wait > PICKUP.wait);
}
// the child you went back for goes up the ramp ahead of you (one who flies in the hatch beside you, `ride`, comes with you): true once in
const KID = { near: 9, pace: 3.4, top: 4.7, most: 7 };   // m from the ramp's foot · m/s · how far in, from the ship's middle · s, at the latest
const goesFirst = () => E.taken && E.prize && E.prize.o.prize.kind === 'child' && !E.prize.o.prize.ride;
function kidIn(s, foot, dt, on){
  if (!goesFirst() || E.kid === 2) return true;
  if (!E.kid){ const p = E.prize.m.position; if (Math.hypot(p.x - foot.x, p.z - foot.z) > KID.near) return !on || (s.kidWait = (s.kidWait || 0) + dt) > PICKUP.wait; E.kid = 1; E.kidT = 0; }   // (not here yet: the ship waits, if any of you are)
  if (E.prize.in || (E.kidT += dt) > KID.most) E.kid = 2;
  return E.kid === 2;
}
function kidWalks(m, dt){
  const P = E.P, f = facing(P), foot = P.at[1] + f * PICKUP.foot, up = (m.position.z - P.at[1]) * f < PICKUP.foot + 0.3 && Math.abs(m.position.x - P.at[0]) < 0.7;
  const tx = P.at[0], tz = up ? P.at[1] + f * KID.top : foot, dx = tx - m.position.x, dz = tz - m.position.z, d = Math.hypot(dx, dz), v = Math.min(d, KID.pace * dt);
  if (d > 0.01){ m.position.x += dx / d * v; m.position.z += dz / d * v; m.rotation.y = turn(m.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 12)); }
  m.position.y = up ? 1.2 * clamp((PICKUP.foot - (m.position.z - P.at[1]) * f) / (PICKUP.foot - KID.top - 0.8), 0, 1) : 0;
  if (up && d < 0.1){ E.prize.in = true; m.visible = false; }
}
// a child who rides in the hatch beside you has a place of their own there
const beside = (o) => !!(o && (o.pickup && o.pickup.rider || o.prize && o.prize.ride && E.taken));
const aboard = (p) => Math.abs(p.x - E.P.at[0]) < 1.3 && Math.abs(p.z - (E.P.at[1] + facing(E.P) * 5.8)) < 2.2;   // (up on the ramp)
function lift(o, s){
  E.st = 3; E.t = 0; s.phase = 'lift';
  showBanner(o.doneLine || 'AWAY', words(o.doneSub) || '', 3);
  S.boom(V3(E.P.at[0], 0, E.P.at[1]), 0.6);
  for (const e of enemies) e.goal = null;
}
// already up there (host): a mission whose own scene walked them aboard (game/last-ship.js) goes straight to the ship holding over the field
export function liftAway(o){ if (E.ship || !o.pickup) return; callShip(o.pickup); E.st = 3; E.t = PICKUP.lift.over + 0.01; }
function lifting(o, s){
  s.mark.visible = false;
  setObjectiveHud({ kicker: API.kick(), title: o.title, frac: 1, status: W.away });
  return E.t > PICKUP.lift.hold;
}
// where each of a party stands on the ramp while it flies, in the ship's own frame: in the hatch, or out at the lip of it,
// looking down (E.edge: game/trail.js)
const HATCH = [[0, 1.2, -4.9], [-0.7, 1.2, -4.9], [0.7, 1.2, -4.9], [-0.7, 1.2, -5.7]], EDGE = [[0.1, 1.06, -6.75], [0.85, 1.12, -5.7], [0.2, 1.16, -5.1], [-0.75, 1.16, -5.0]];
// this screen's hero, in the hatch: held there, out of reach, and seen from where the ship stood
function ride(dt, o){
  const sh = E.ship, P = E.P, f = facing(P);
  if (!E.ride){
    E.ride = { side: clearSide(), t: 0 };
    shared.riding = true;
    shared.endCam = lens;
  }
  E.ride.t += dt;
  squadRides(sh, P, dt, beside(o));
  const k = net.role === 'guest' ? clamp(net.slot || 1, 1, 3) : 0, v = new THREE.Vector3(...(E.edge ? EDGE : HATCH)[k]);
  sh.group.updateMatrixWorld(); sh.group.localToWorld(v);
  playerPos().copy(v); player.vel.set(0, 0, 0); if (player.moveVel) player.moveVel.set(0, 0, 0);
  player.vy = 0; player.grounded = true;
  player.group.rotation.y = player.faceYaw = f > 0 ? 0 : Math.PI;   // (looking back at what they left)
}
// something else had the lens for a while (what Rook left is told from up here: game/trail.js): it is the ship's again
export function rideAgain(){ E.edge = false; if (E.st === 3 && E.ship){ E.ride = null; ride(0); } }
// the side of the ramp with a clear view of the ship (a girder, a wall: the other one)
function clearSide(){
  const P = E.P, f = facing(P), z = P.at[1] + f * (PICKUP.foot + 7);
  return [1, -1, 0.35, -0.35].find(k => !segBlockedBySolids(P.at[0] + k * SIDE, z, P.at[0], P.at[1] + f * 4)) ?? 1;
}
const SIDE = 6.5;
const _to = new THREE.Vector3(), _at = new THREE.Vector3();
function lens(camera, dt){
  const R = E.ride; if (!R || !E.ship) return;
  const P = E.P, f = facing(P), foot = P.at[1] + f * PICKUP.foot;
  // low by the ramp, a little to the side, turning up after it
  _to.set(P.at[0] + R.side * SIDE, 2 + Math.min(4, R.t * 0.6), foot + f * (7 + R.t * 1.4));
  if (!R.set){ R.set = true; R.pos = camera.position.clone(); R.look = new THREE.Vector3(P.at[0], 2, P.at[1]); }
  const u = 1 - Math.exp(-4.5 * dt), up = E.t > PICKUP.lift.over;
  _at.copy(E.ship.group.position); _at.y = _at.y * 0.82 + 2;
  if (up){   // up there with it: off its ramp, who is stood on it, and what they left below
    const a = (0.75 + Math.sin((E.t - PICKUP.lift.over) * 0.15) * 0.2) * R.side;
    _to.set(Math.sin(a) * 9, 5.6, -4.9 - Math.cos(a) * 9); E.ship.group.localToWorld(_to); _at.copy(playerPos()); _at.y += 0.4;
    if (!R.up){ R.up = true; R.pos.copy(_to); R.look.copy(_at); }   // (a cut)
  }
  R.pos.lerp(_to, u);
  R.look.lerp(_at, 1 - Math.exp(-7 * dt));
  camera.position.copy(R.pos); camera.up.set(0, 1, 0); camera.lookAt(R.look);
  if (Math.abs(camera.fov - 58) > 0.1){ camera.fov += (58 - camera.fov) * u; camera.updateProjectionMatrix(); }
}

/* ---------- THE PRIZE ---------- */
const PRIZES = {
  child(o){ const m = makeEvacuee(o.prize.who || 'youngling', o.prize.seed ?? 3); m.rotation.order = 'YXZ'; return m; },
  core(){ const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 10), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, toneMapped: false })), b = new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.6, metalness: 0.6 });
    g.add(a); for (const y of [-0.34, 0.34]){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.14, 10), b); c.position.y = y; g.add(c); } for (let i = 0; i < 3; i++){ const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 0.07), b), q = i * 2.09; r.position.set(Math.cos(q) * 0.25, 0, Math.sin(q) * 0.25); g.add(r); } return g; },
  list(){ const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.16), new THREE.MeshStandardMaterial({ color: 0x4a4640, roughness: 0.7, metalness: 0.4 })), b = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false })); b.position.z = -0.085; b.rotation.y = Math.PI; g.add(a, b); return g; },
  // five of the small ones on a cord (game/trail-marks.js has the shelf they come off): over the pack, their faces to whoever is behind you
  helms(){ const g = new THREE.Group(); [[-0.24, 0.2, -0.28, 0.35], [0.22, 0.25, -0.28, -0.3], [-0.2, -0.16, -0.33, 0.2], [0.25, -0.12, -0.32, -0.16], [0.02, -0.48, -0.3, 0.08]].forEach(([x, y, z, a]) => { const h = smallHelm(); h.position.set(x, y, z); h.rotation.set(0.12, Math.PI + a, a * 0.4); h.scale.setScalar(0.94); g.add(h); });
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.014, 5, 20), new THREE.MeshStandardMaterial({ color: 0x4a3222 })); c.position.set(0, 0.12, -0.12); c.scale.set(1, 1.15, 1); g.add(c); return g; },
  beskar(){ const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xc4ccd4, roughness: 0.3, metalness: 0.85, emissive: 0x2a3440 }); for (let i = 0; i < 3; i++){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.52, 0.12), m); b.position.set((i - 1) * 0.23, 0, 0); b.rotation.z = (i - 1) * 0.06; g.add(b); } return g; },
};
function showPrize(o){
  const p = o.prize; if (!p || E.prize) return;
  const m = (PRIZES[p.kind] || PRIZES.core)(o);
  m.traverse(q => { if (q.isMesh) q.castShadow = true; }); m.userData.noBake = true;
  m.position.set(p.at[0], p.kind === 'child' ? 0 : 1.15, p.at[1]);
  if (p.at[2] != null) m.rotation.y = p.at[2];   // (which way it faces)
  scene.add(m); E.prize = { m, o, st: {}, yaw: 0, look: p.at.slice(0, 2), cower: 1 };
}
function dropPrize(){ if (E.prize){ scene.remove(E.prize.m); if (E.prize.o.prize.kind !== 'child') dispose(E.prize.m); E.prize = null; } }
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function carryPrize(dt){
  const Q = E.prize, m = Q.m, child = Q.o.prize.kind === 'child';
  if (!E.taken){ if (child) animateCivilian(m, Q.st, dt, false, Q.cower); else { m.rotation.y += dt * 1.2; m.position.y = 1.15 + Math.sin(G.gt * 2) * 0.08; } return; }
  if (E.st === 3){
    m.visible = child && !!Q.o.prize.ride; if (!m.visible) return;   // (ride: a child who goes up in the hatch beside you)
    m.position.set(0.72, 1.2, -4.75); E.ship.group.updateMatrixWorld(); E.ship.group.localToWorld(m.position); m.rotation.y = facing(E.P) > 0 ? 0 : Math.PI;
    animateCivilian(m, Q.st, dt, false, 0); return;
  }
  if (E.kid && child){ m.userData.ghost = false; if (!Q.in){ kidWalks(m, dt); animateCivilian(m, Q.st, dt, false, 0); } return; }
  const h = E.by ? nearHero(E.by[0], E.by[1]) : players[0], c = h.pos, dx = c.x - Q.look[0], dz = c.z - Q.look[1];
  if (Math.hypot(dx, dz) > 0.25){ Q.yaw = turn(Q.yaw, Math.atan2(dx, dz), 0.6); Q.look = [c.x, c.z]; }
  if (child && dt > 0 && stepHeel(Q.heel || (Q.heel = {}), m, h, dt)) animateCivilian(m, Q.st, dt, false, Q.heel.cower);   // (a fight: behind you, out of it)
  else if (child){   // at your heels, as fast as it takes
    const tx = c.x - Math.sin(Q.yaw) * 1.25 - m.position.x, tz = c.z - Math.cos(Q.yaw) * 1.25 - m.position.z, d = Math.hypot(tx, tz), v = Math.min(d, clamp(d * 5, 0, 13) * dt);
    if (d > 0.12){ m.position.x += tx / d * v; m.position.z += tz / d * v; m.rotation.y = turn(m.rotation.y, Math.atan2(tx, tz), Math.min(1, dt * 12)); }
    m.position.y += (Math.max(0, c.y > 3.5 ? 0 : c.y) - m.position.y) * Math.min(1, dt * 9);
    animateCivilian(m, Q.st, dt, false, 0);
  } else {   // on their back
    const y = h.local ? player.group.rotation.y : Q.yaw;
    m.position.set(c.x - Math.sin(y) * 0.42, c.y + 1.45, c.z - Math.cos(y) * 0.42); m.rotation.set(0, y, 0.12);
  }
}
function takePrize(o){
  E.taken = true; showPrize(o);
  const p = o.prize ? o.prize.at : o.take, h = nearHero(p[0], p[1]); E.by = [h.pos.x, h.pos.z];
  S.reward(2); burst(V3(p[0], 1.3, p[1]), 0x9fe8ff, 22, 6, 4, 0.8);
}
// what has to happen before somebody can be taken along, by the prize's kind: fn(o, s, dt, its figure) → the objective's line while it
// waits · true: now, without standing there for it · nothing: as ever (game/roll-call.js: a child who comes only to her name)
export const BEFORE_TAKE = {};
const taking = (o, s, dt, at) => {
  const f = o.prize && BEFORE_TAKE[o.prize.kind], first = f && E.prize ? f(o, s, dt, E.prize) : null; if (first === true) return true;
  if (first){ s.at = 0; pulseMarker(s.mark, dt, G.gt); setObjectiveHud({ kicker: API.kick(), title: o.title, status: first, frac: 0 }); return false; }
  s.at = heroIn(at[0], at[1], 2.6) ? s.at + dt : 0;
  pulseMarker(s.mark, dt, G.gt);
  setObjectiveHud({ kicker: API.kick(), title: o.title, status: o.takeStatus || W.take, frac: clamp(s.at / EXTRACT.grab, 0, 1) });
  return s.at >= EXTRACT.grab;
};

/* ---------- EXTRACT ---------- */
const lerp = (r, k) => r[0] + (r[1] - r[0]) * k;
export const EXTRACT_KIND = {
  cue: 'chase',
  music: (o, s) => s.phase === 'take' ? { urgency: 0.2, focus: true } : { urgency: 0.45 + 0.55 * clamp(s.t / o.time, 0, 1), danger: s.phase === 'board' || API.alive() > 6, focus: s.inZone },
  begin(o, s){
    s.phase = 'take'; s.at = 0; s.t = 0; s.k = 0; s.trick = newPace(8, costOf((o.pulses || [{ grunt: 2 }])[0]));
    const p = o.prize.at;
    showPrize(o);
    s.mark = API.mark(makeBeacon(p[0], p[1], 0, API.color(), 2.6));
    if (o.guards) for (const t of partyWave(listOf(API.cast(o.guards)))) API.spawn(t, p[0] + rand(-4, 4), p[1] + rand(-4, 4));
  },
  update(o, s, dt){
    const from = o.from && (() => API.arc(o.from[0], o.from[1]));
    if (s.phase === 'take'){
      if (o.trickle && !s.hush && paceTick(s.trick, dt, { every: o.trickle.every, cap: o.trickle.cap, alive: API.alive() })) API.group(o.trickle.group, { pace: s.trick, at: from });
      if (!taking(o, s, dt, o.prize.at)) return;
      s.phase = 'run'; takePrize(o);
      const z = zoneOf(o); API.unmark(s.mark); s.mark = API.mark(makeBeacon(z.x, z.z, 0, API.color(), (o.r || PICKUP.r) / 0.9)); s.zone = z;
      s.pace = newPace(EXTRACT.first, o.pulses.reduce((a, g) => a + costOf(g), 0) / o.pulses.length);
      showBanner(o.takenLine || 'THEY KNOW', words(o.takenSub) || 'Get to the landing zone.', 2.6, { kicker: 'GO' });
      return;
    }
    if (s.phase === 'lift') return lifting(o, s);
    s.t += dt;
    const k = clamp(s.t / o.time, 0, 1), left = Math.max(0, o.time - s.t);
    // everyone comes: quicker, and more of them at once, the nearer the ship is
    const clearing = o.clear && E.st === 2;   // (it is down, and it stays down until the field is yours: game/mopup.js)
    if (!clearing && paceTick(s.pace, dt, { every: lerp(o.every || EXTRACT.every, k), cap: Math.round(lerp(o.cap || EXTRACT.cap, k)), alive: API.alive(), last: k > 0.55 })) API.group(o.pulses[s.k++ % o.pulses.length], { pace: s.pace, at: from });
    // and someone comes for it in person
    if (o.hunter && !s.hunter && s.t >= (o.hunter.when ?? o.time * 0.3)){ const H = API.hero(o.hunter); s.hunter = API.named(H) || true; }
    if (!E.st && s.t >= o.time - PICKUP.come) callShip(o.pickup);
    if (s.phase === 'run' && E.st === 2) s.phase = 'board';
    if (clearing && !s.cleared){
      const n = E.t < 0.7 ? 1 : mopUp(dt); pulseMarker(s.mark, dt, G.gt); s.mark.visible = !n; s.cleared = !n; medalsHold(dt);
      if (n){ if (E.t >= 0.7) setObjectiveHud({ kicker: API.kick(), title: o.title, as: MOPUP_WORDS.as, frac: null, status: MOPUP_WORDS.left(n) }); return; }
    }
    if (s.phase === 'board'){ pulseMarker(s.mark, dt, G.gt); if (boarding(o, s, dt)) lift(o, s); return; }
    s.inZone = heroIn(s.zone.x, s.zone.z, o.r || PICKUP.r);
    pulseMarker(s.mark, dt, G.gt); s.mark.userData.beam.visible = !s.inZone;
    const n = API.alive();
    setObjectiveHud({ kicker: API.kick(), title: o.title, frac: k, warn: !s.inZone || left < 6, status: (s.inZone ? W.hold : W.go) + ' · ' + W.inbound + ' ' + mmss(left) + (n ? ' · ' + n + ' HOSTILE' + (n === 1 ? '' : 'S') : '') });
  },
};
const listOf = (g) => { const l = []; for (const t in g) for (let n = 0; n < g[t]; n++) l.push(t); return l; };

/* ---------- ESCAPE ---------- */
export const ESCAPE_KIND = {
  cue: 'chase',
  music: (o, s) => ({ urgency: s.phase === 'take' ? 0.3 : 0.95, danger: s.phase !== 'take', focus: true }),
  begin(o, s){ s.phase = 'take'; s.at = 0; showPrize(o); s.mark = API.mark(makeBeacon(o.take[0], o.take[1], 0, API.color(), 2.6)); },
  update(o, s, dt){
    const foot = footOf(o);
    if (s.phase === 'take' || s.phase === 'find'){
      // (something of the story's may be told over it first, with everything standing still: game/trail.js)
      if (s.phase === 'take'){ if (!taking(o, s, dt, o.take)) return; if (API.find()){ s.phase = 'find'; s.mark.visible = false; o.music = 'calm'; } }
      if (s.phase === 'find'){ if (API.finding()) return; s.mark.visible = true; o.music = null; }
      s.phase = 'run'; takePrize(o); s.mark.position.set(foot.x, 0, foot.z); s.d0 = Math.hypot(o.take[0] - foot.x, o.take[1] - foot.z);
      for (const g of o.groups || []) partyWave(listOf(API.cast(g.group))).forEach((t, n) => { const [x, z] = g.spots[n % g.spots.length]; API.spawn(t, x + rand(-0.8, 0.8), z + rand(-0.8, 0.8)); });
      if (o.hunter) s.hunter = API.named(API.hero(o.hunter)) || true;
      callShip(o.pickup);
      return;
    }
    if (s.phase === 'lift') return lifting(o, s);
    pulseMarker(s.mark, dt, G.gt);
    if (E.st === 2 && boarding(o, s, dt)) return void lift(o, s);
    const up = players.filter(h => h.local ? player.hp > 0 && !player.downed : targetable(h)), last = up.reduce((m, h) => Math.max(m, Math.hypot(h.pos.x - foot.x, h.pos.z - foot.z)), 0);
    if (s.wait) return;   // (someone is on the ramp: its own line is up)
    const gap = s.front != null ? Math.max(0, Math.round(s.front - last)) : null;
    setObjectiveHud({ kicker: API.kick(), title: o.title, frac: clamp(1 - last / s.d0, 0, 1), warn: gap != null && gap < 6, status: (o.runStatus || 'GET TO THE SHIP') + (gap != null ? ' · ' + gap + ' M BEHIND YOU' : '') });
  },
};

/* ---------- THE FLOOD'S SHEET (twists/flood.js moves it; it stays up while the ship climbs away) ---------- */
export function setSea(at, r, look){
  if (!E.sea){
    const c = (h) => new THREE.Color(h);
    const mat = new THREE.ShaderMaterial({ uniforms: { uR: { value: r }, uT: { value: 0 }, uC: { value: new THREE.Vector2(at.x, at.z) }, deep: { value: c(look.deep) }, mid: { value: c(look.mid) }, hot: { value: c(look.hot) } },
      vertexShader: 'varying vec2 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }',
      // toon plates of crust on a slow boil, a hard bright lip at the front
      fragmentShader: `varying vec2 w; uniform float uR, uT; uniform vec2 uC; uniform vec3 deep, mid, hot;
        vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
        float cells(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), o = h2(i + g); o = 0.5 + 0.42 * sin(uT * 0.7 + 6.28 * o); float d = length(g + o - f); if (d < a){ b = a; a = d; } else b = min(b, d); } return b - a; }
        void main(){ vec2 q = w - uC; float d = length(q), a = atan(q.y, q.x);
          float edge = d - uR - 0.5 * sin(a * 23.0 + uT * 1.3) - 0.35 * sin(a * 51.0 - uT * 2.1);
          if (edge < 0.0) discard;
          float c = cells(w * 0.42 + vec2(uT * 0.05, 0.0));
          vec3 col = c < 0.07 ? hot : c < 0.2 ? mid : mix(deep, mid, 0.18 + 0.1 * sin(uT + w.x * 0.3));
          if (edge < 0.45) col = hot; else if (edge < 1.1) col = mid;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mat);
    m.position.set(at.x, 0.14, at.z); m.userData.noBake = true; m.frustumCulled = false; m.renderOrder = 1;
    scene.add(m); E.sea = m; E.seaR = r; E.seaAt = at; E.seaLook = look;
  }
  E.seaWant = r;
}

/* ---------- THE GUNSHIPS (a last stand's relief) ---------- */
const startRelief = (o) => { if (E.rel) return; E.rel = { t: 0, o, hit: new Set(), ships: o.relief.runs.map((r, i) => { const m = shipMesh({ hull: 0xc8c4b8, dark: 0x4a4e58, mark: 0xc0522a }); m.visible = false; m.scale.setScalar(1.15); scene.add(engine(m, 'gunship', { size: 1.2, bus: 'sfx' })); return { m, r, i }; }) }; };
function flyRelief(dt, host){
  const R = E.rel, V = RELIEF; R.t += dt;
  for (const s of R.ships){
    const [x, z, yaw] = s.r, dx = Math.sin(yaw), dz = Math.cos(yaw), d = (R.t - 0.3 - s.i * V.each) * V.spd - V.reach;   // (it crosses its mark at d = 0)
    s.m.visible = d > -V.reach && d < 190;
    if (!s.m.visible) continue;
    const climb = Math.max(0, d - 30);
    s.m.position.set(x + dx * d, V.high + climb * climb * 0.006, z + dz * d); s.m.rotation.set(-Math.min(0.4, climb * 0.006), yaw, Math.sin(R.t * 2 + s.i) * 0.1);
    // its bolts, walking down the ground ahead of it
    for (let q = -4; q <= 4; q++){
      const at = q * V.step, key = s.i + '.' + q; if (R.hit.has(key) || d < at - 9) continue;
      R.hit.add(key);
      const p = V3(x + dx * at + rand(-1, 1), 0.3, z + dz * at + rand(-1, 1)); explosion(p, 3, q % 2 === 0); S.boom(p, 0.4); G.shake = Math.max(G.shake, 0.4);
      if (host) for (const e of [...enemies]){ const g = e.group.position; if (!e.dead && !e.converted && Math.hypot(g.x - p.x, g.z - p.z) < V.r) damageEnemy(e, V.dmg, V3(g.x - p.x, 0, g.z - p.z).normalize(), 12, false, false, { launch: true }); }
    }
  }
  // what the runs missed goes with the last of them
  if (host && !R.swept && R.t > V.over - 1.8){ R.swept = true; for (const e of [...enemies]) if (!e.dead && !e.converted){ explosion(V3(e.group.position.x, 0.4, e.group.position.z), 2.4); damageEnemy(e, 99999, V3(0, 0, 1), 10, false, false, { launch: true }); } G.spawnQueue.length = 0; }
}
// an objective's `after`, once it is done (host): true when the mission may go on (game/journey.js has its own)
export function endingAfter(o){
  if (o.after !== 'relief') return true;
  if (!E.rel){ startRelief(o); G.spawnQueue.length = 0; setObjectiveHud({ kicker: API.kick(), title: o.title, frac: 1, status: words(o.relief.status) || 'THE GUNSHIPS ARE HERE' }); }
  return E.rel.t > RELIEF.over;
}

// somebody who was got out of there, stood in the hatch beside you (a pickup's rider: { who, seed })
function rider(o, dt){
  const w = o && o.pickup && o.pickup.rider; if (!w || !E.ship) return;
  if (!E.rider){ const m = makeEvacuee(w.who || 'youngling', w.seed ?? 3); m.rotation.order = 'YXZ'; m.userData.noBake = true; m.traverse(q => { if (q.isMesh) q.castShadow = true; }); scene.add(m); E.rider = { m, st: {} }; }
  const m = E.rider.m; m.position.set(...(players.length > 2 ? [0.1, 1.12, -5.9] : [0.74, 1.2, -4.75])); E.ship.group.updateMatrixWorld(); E.ship.group.localToWorld(m.position); m.rotation.y = (facing(E.P) > 0 ? 0 : Math.PI) + 0.35;
  animateCivilian(m, E.rider.st, dt, false, 0);
}

/* ---------- every frame, every screen ---------- */
export function updateEndings(dt, o, guest){
  if (o && o.kind !== 'duel' && o.prize && !E.prize && !E.st) showPrize(o);
  if (E.prize) carryPrize(dt);
  if (!guest && E.taken){ const h = E.by && nearHero(E.by[0], E.by[1]); if (h) E.by = [h.pos.x, h.pos.z]; }
  if (E.ship) flyShip(dt, !guest);
  if (E.st === 3 && E.ship && (G.mode === 'play' || G.mode === 'victory')) ride(dt, o);
  if (E.st === 2 && E.ship && guest) puppetsAboard(E.P);
  if (E.st >= 2 && E.ship) rider(o, dt);   // (already up there as the ramp comes down: they were got aboard first)
  if (E.sea){
    if (E.st === 3) E.seaWant = Math.max(0, E.seaWant - dt * 5);   // (it has the landing zone too, now)
    E.seaR += (E.seaWant - E.seaR) * Math.min(1, dt * 8);
    E.sea.material.uniforms.uR.value = E.seaR; E.sea.material.uniforms.uT.value += dt;
    if (E.st === 3 && E.t < PICKUP.lift.over && (E.boomT -= dt) <= 0){   // and the place blows under you
      E.boomT = rand(0.16, 0.38); const a = rand(0, Math.PI * 2), r = rand(9, 42), p = V3(E.seaAt.x + Math.cos(a) * r, 0.5, E.seaAt.z + Math.sin(a) * r);
      explosion(p, rand(3, 6), true); burst(p, E.seaLook.spit, 16, 12, 12, 1.2); if (Math.random() < 0.5) S.boom(p, 0.8); G.shake = Math.max(G.shake, 0.4);
    }
  }
  if (E.rel) flyRelief(dt, !guest);
}
export const aloft = () => E.st === 3 && !!E.ship;   // (up in the hatch: a chapter won there goes on from the dark, game/aftermath.js)
const r1 = (n) => Math.round(n * 10) / 10;
export const endingSnap = () => E.st || E.taken || E.rel ? [E.st, r1(E.t), E.taken ? 1 : 0, E.by ? r1(E.by[0]) : 0, E.by ? r1(E.by[1]) : 0, E.rel ? r1(E.rel.t) : -1, E.kid] : undefined;
export function endingSync(w, o){
  if (!w || !o) return;
  if (w[2]){ if (!E.taken) takePrize(o); E.by = [w[3], w[4]]; }
  E.kid = w[6] || 0;
  if (w[0] && o.pickup){
    if (!E.ship) callShip(o.pickup, w[1]);
    if (E.st !== w[0]){ E.st = w[0]; E.t = w[1]; } else if (Math.abs(E.t - w[1]) > 0.5) E.t = w[1];
  }
  if (w[5] >= 0 && o.relief){ startRelief(o); if (Math.abs(E.rel.t - w[5]) > 0.5) E.rel.t = w[5]; }
}
export function clearEndings(){
  for (const s of E.shots){ scene.remove(s.m); dispose(s.m); }
  if (E.ride){ shared.riding = false; shared.endCam = null; }
  clearAboard();
  if (E.rider) scene.remove(E.rider.m);
  dropShip(); dropPrize();
  if (E.sea){ scene.remove(E.sea); dispose(E.sea); }
  if (E.rel) for (const s of E.rel.ships){ scene.remove(s.m); dispose(s.m); }
  Object.assign(E, FRESH());
}
// where the objective is, before its marker is up (game/mission.js nextSpot)
export const endingSpot = (o) => o.prize ? o.prize.at : o.take;
