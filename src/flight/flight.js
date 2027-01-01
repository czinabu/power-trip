// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* FLYING YOUR OWN SHIP (docs/flight.md). From the helm (ui/galaxy-ui.js) you take her out: the hub stands still, and the
   space round the world she is at (flight/space.js) is drawn in its place, with her in it. The map plots a course; the course
   is a point far off; you bring the crosshair onto it and punch it, and she comes out over that world.

   The phases, and what may follow each (PHASES). Only go() changes it:
     lift    on the ground of the world she is at: off the pad and up into the cloud (flight/ground.js)
     rise    out of the cloud over that world, and on into space
     fly     she is in your hands
     spool   the hyperdrive winds up: the nose swings the last of the way, the stars draw out
     tunnel  in hyperspace: the next world is built under the flash that opens it
     out     dropping out: the stars fall back to points and the world rushes up
   G.flying is up from the moment you take the stick until you are back in the cabin (game/run-state.js HOLDS). Leaving the
   hub any way at all (a run launched, the title screen, the party called away) ends it by itself. */

import * as THREE from 'three';
import { G, keys } from '../state.js';
import { FLY, HULLS, VIEW, JUMP, SPACE, LIFT } from '../data/flight.js';
import { SHIP_WING } from '../data/hero-ships.js';
import { shipAt, shipCourse, arriveAt } from '../game/ship-nav.js';
import { composer, renderPass, scene, camera, bloomPass, standPost, renderer } from '../engine/renderer.js';
import { inkRim } from '../player/model/styles.js';
import { S as SFX } from '../audio/sfx.js';
import { flightSound, FS } from '../audio/flight.js';
import { hudUp, veilUp, flash, showName, drawHud } from '../ui/flight-hud.js';
import { readHands, dropHands, flown } from './keys.js';
import { takePad, givePad } from './pad.js';
import { newShip, stepShip, noseOf, top } from './model.js';
import { fight, fightOn, fightLost, fightAgain, beginFight, dropFight, stepFight, fightCrash, fightAhead, pickFoe } from './fight.js';
import { PATROL, HULL } from '../data/dogfight.js';
import { drawFight } from '../ui/fight-hud.js';
import { space, lens, stretch, dust, tunnelOn, buildShip, thinAir, buildPlace, dropPlace, placeNow, stepPlace, hidePlace, clearAhead } from './space.js';
import { ground, standsOn, buildGround, dropGround, groundNow, stepGround, dressGround, groundLook, withGround, LIFTED } from './ground.js';

const PHASES = { lift: ['rise', 'fly'], rise: ['fly'], fly: ['spool'], spool: ['tunnel'], tunnel: ['out'], out: ['fly'] };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _n = V(), _d = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), UP = V(0, 1, 0), O = V();
const _c = new THREE.Color();
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLIP = 260;   // m
const F = { on: false, phase: 'fly', t: 0, age: 0, ship: null, S: null, H: null, way: new THREE.Vector3(), camQ: new THREE.Quaternion(), camBack: 0, fov: VIEW.fov, shake: 0, lined: 0, ready: false, to: null, dir: V(), wait: 0, then: null, warm: 0, note: '', noteT: 0, far: 0, jumps: 0, byHand: false };
export const flightOn = () => F.on;
export const flightState = F; F.place = placeNow;

function go(to){
  if (!PHASES[F.phase].includes(to)) throw new Error('flight: ' + F.phase + ' does not lead to ' + to);
  F.phase = to; F.t = 0;
}
/* the way to a world from another: the map's own directions, laid flat, each a little above or below the last */
export function wayTo(from, to, out){
  const h = ((to.x * 7 + to.y * 13) % 17) / 17 - 0.5, dx = to.x - from.x, dy = (to.y - from.y) * 0.62, l = Math.hypot(dx, dy) || 1;
  return out.set(dx / l, h * 0.16, dy / l).normalize();
}
const face = (q, dir) => q.setFromRotationMatrix(_m.lookAt(O, dir, UP));   // (nose along -z, the way a camera looks)
const canFly = () => G.hub && G.mode === 'play' && G.hubWing === SHIP_WING;
const live = () => F.on && !F.wait && canFly() && !G.paused && !G.skillSelect && !G.cutscene && !G.cardUp;

/* ---------- taking the stick, and giving it back ---------- */
let panels = null;   // ui/hub-ui.js: { map(), land(), shut(), open() }
export const setFlightPanels = (p) => { panels = p; };
let aloft = false;   // she was left up in space: the helm finds her there, until you walk off the ship
export const ashore = (now) => { if (now || !G.hub || G.hubWing !== SHIP_WING) aloft = false; };
/* toFight: straight into open space, with a patrol on its way (flight/fight.js) */
export function startFlight(toFight = false){
  if (F.on || !canFly()) return false;
  const lift = !toFight && !aloft && standsOn(shipAt().id);
  F.on = G.flying = true; F.phase = lift ? 'lift' : 'fly'; F.t = F.age = 0; F.note = ''; F.noteT = 0; F.lined = 0; F.ready = false; F.shake = 0; F.jumps = 0; F.sung = 0; F.v = F.power = 0; F.leaving = false;
  for (const k in keys) keys[k] = false;
  veilUp(true); behind(() => {
    const at = shipAt(), c = shipCourse();
    F.H = HULLS[G.hero] || HULLS.jedi; F.S = newShip(); F.ship = buildShip();
    if (c) wayTo(at, c, _d); else _d.set(0.3, 0, -1);
    _d.applyAxisAngle(UP, 0.5).setY(0).normalize();   // (a course already plotted starts a little off the nose: there to be lined up)
    buildPlace(at.id, _d, lift ? LIFT.to : 0); face(F.S.q, _d); F.S.vel.copy(_d).multiplyScalar(top(F.H) * 0.4); F.way.copy(_d);
    if (lift){ F.cloud = '#' + buildGround(at.id, F.ship).cloudC.getHexString(); stepGround(0, 0); ground.add(F.ship.hold); groundLook(true); } aloft = true;
    settle(); hudUp(true); stretch(0, 1, _d); tunnelOn(0, 0); hidePlace(false); showName(at.name); if (toFight) beginFight(F);
    Object.assign(flown, { on: true, stick: F.S.stick, canvas: renderer.domElement, live, act }); takePad(); dropHands();
  });
  return true;
}
export function endFlight(){ if (F.on && !F.then){ veilUp(true); behind(drop); } }
function drop(){
  if (!F.on) return;
  F.on = G.flying = false; F.then = null; F.wait = 0; flown.on = false; givePad(); dropHands();
  dropFight(); dropGround(); thinAir(0); groundLook(false); if (F.ship) F.ship.drop(); F.ship = null; dropPlace(); hudUp(false); flash(0); veilUp(false);
  flightSound({ on: false, speed: 0, push: 0, boost: 0, spool: 0, tunnel: 0 });
}
const behind = (fn) => { F.then = fn; F.wait = 0.24; };   // once the dark is all the way up
function settle(){ F.camQ.copy(F.S.q); F.camBack = 0; F.fov = VIEW.fov; }

/* ---------- a press ---------- */
function act(name){
  if (name === 'unmap'){ if (panels && panels.open()){ panels.shut(); return true; } return false; }
  if (up()){ if (name === 'leave') endFlight(); else if (name === 'go') skipLift(); return true; }
  if (F.phase !== 'fly') return true;
  if (name === 'pick'){ pickFoe(); return true; }
  if (fightOn() && name !== 'leave'){   // (no map, no landing and no jump with a patrol on you)
    if (name === 'go' && fightAgain()){ const wave = fight().wave; veilUp(true); behind(() => { const S = F.S; buildPlace(shipAt().id, F.way); Object.assign(S, { cell: 100, spent: false, braked: false }); freeHer(true); F.ship.hold.visible = true; beginFight(F, wave); }); }
    return true;
  }
  if (name === 'map'){ SFX.uiHover(); dropHands(); panels.map(); }
  else if (name === 'leave') endFlight();
  else if (name === 'go'){
    const c = shipCourse();
    if (F.ready && c) punch(c);
    else if (nearWorld()){ dropHands(); panels.land(); }
    else { FS.no(); say(!c ? '' : F.blocked ? shipAt().name + ' is in the way' : 'Line up with the course first'); }
  }
  return true;
}
const say = (t) => { F.note = t; F.noteT = 2.2; };
const up = () => F.phase === 'lift' || F.phase === 'rise';
/* past the take-off, to where the stick is yours */
export function skipLift(){ if (F.on && up() && !F.then){ veilUp(true); behind(() => { if (F.phase === 'lift') toSpace(); freeHer(); }); } }
function toSpace(){ space.add(F.ship.hold); dropGround(); groundLook(false); }
function freeHer(again = false){
  const S = F.S; S.pos.set(0, 0, 0); face(S.q, F.way); S.vel.copy(F.way).multiplyScalar(top(F.H) * 0.55); S.throttle = 0.5; S.stick.x = S.stick.y = 0; thinAir(0); settle(); F.leaving = true; F.age = 0; F.to = null; if (!again) go('fly');
}
const nearWorld = () => { const P = placeNow(); return !!P && P.radius > 0 && F.S.pos.distanceTo(P.centre) < P.radius + SPACE.land; };
function punch(w){ F.to = w; wayTo(shipAt(), w, F.dir); F.ready = false; F.lined = 0; go('spool'); }

/* ---------- a frame ---------- */
export function updateFlight(rawDt, paint = true){
  if (F.byHand && paint !== null) return; const seen = paint !== false && paint !== null;   // (byHand: the smoke tests run the clock themselves, below)
  if (!canFly() && !F.then){ drop(); return; }
  if (F.wait > 0){ F.wait -= rawDt; if (F.wait > 0 || !F.then) return; const fn = F.then; F.then = null; F.wait = 0; if (!canFly()){ drop(); return; } fn(); if (!F.on) return; F.warm = groundNow() ? 3 : 2; }
  const held = G.paused || G.skillSelect || G.cutscene || G.cardUp, dt = held ? 0 : rawDt, S = F.S, H = F.H;
  if (held) dropHands();
  if (F.warm && !--F.warm) veilUp(false);   // (the first picture is drawn under the dark, with whatever the card has to build for it)
  F.t += dt; F.age += dt; F.noteT = Math.max(0, F.noteT - dt);
  const calm = still(), P = placeNow(); let s = 0, spool = 0, tun = 0, white = 0, fov = 0;
  if (up()){ dropHands(); S.stick.x = S.stick.y = 0; [white, fov] = takeOff(dt, calm); }
  else if (F.phase === 'fly'){
    const I = readHands(); if (fightLost()) S.pos.addScaledVector(S.vel, dt); else { if (fightOn()) slipPast(I, H); stepShip(S, H, I, dt, (p, d) => clearAhead(p.pos, d, FLY.clear.look, H.r), fightAhead()); solidness(H); }
    aim(dt); if (fight()){ fight().px = renderer.getPixelRatio(); const was = fight().phase; stepFight(dt, I.fire); const K = fight(); if (K.phase !== was && K.phase === 'won') showName('Patrol destroyed'); if (K.phase === 'won' && K.t > 6) dropFight(); }
  } else if (F.phase === 'spool'){
    const k = F.t / JUMP.spool; face(_q, F.dir); S.q.slerp(_q, 1 - Math.exp(-5 * dt)); S.turnX *= 0.9; S.turnY *= 0.9; S.stick.x *= 0.9; S.stick.y *= 0.9;
    noseOf(S, _n); S.vel.lerp(_b.copy(_n).multiplyScalar(top(H) * (0.4 + 0.5 * k)), 1 - Math.exp(-3 * dt)); S.pos.addScaledVector(S.vel, dt);
    const last = smooth((k - 0.8) / 0.2); spool = Math.min(1, k); s = 0.05 * smooth(k) + (calm ? 0.3 : 1.5) * last * last; fov = -9 * smooth(k / 0.8) + (calm ? 0 : 52) * last * last; white = smooth((k - 0.93) / 0.07); F.shake = Math.max(F.shake, 0.35 * k * k);
    if (!F.fired && k > 0.8){ F.fired = true; FS.punch(); }
    if (k >= 1) enterTunnel();
  }
  if (F.phase === 'tunnel'){
    const k = F.t / JUMP.tunnel; tun = 1; white = 1 - smooth(F.t / 0.45); white = Math.max(white, smooth((k - 0.96) / 0.04)); fov = 16; F.shake = Math.max(F.shake, 0.12);
    S.q.copy(face(_q, F.dir)); S.pos.set(0, 0, 0); S.vel.copy(F.dir).multiplyScalar(top(H));
    tunnelOn(smooth(F.t / 0.3), F.age * (calm ? 0.25 : 1), S.pos, S.q);
    if (k >= 1){ tunnelOn(0, 0); hidePlace(false); FS.arrive(); F.shake = 1; go('out'); showName(F.to.name); }
  }
  if (F.phase === 'out'){
    const k = F.t / JUMP.out, e = Math.pow(1 - Math.min(1, k), 3); s = (calm ? 0.2 : 1.1) * e; fov = (calm ? 0 : 40) * e; white = Math.pow(1 - Math.min(1, k * 2.4), 2);
    noseOf(S, _n); placeNow().group.position.copy(_n).multiplyScalar(26000 * e); S.vel.copy(_n).multiplyScalar(top(H) * (0.5 + 0.8 * e)); S.pos.addScaledVector(S.vel, dt * 0.5);
    if (k >= 1){ placeNow().group.position.set(0, 0, 0); S.throttle = 0.5; go('fly'); }
  }
  if (up()) lookOn(dt, calm); else stage(dt, fov);
  const v = up() ? F.v : S.vel.length() / top(H);
  stretch(s, 1 + s * 0.4, F.phase === 'fly' ? noseOf(S, _n) : up() ? F.way : F.dir); dust(S.pos, S.vel, F.phase === 'rise' ? v * smooth(F.t / LIFT.rise * 1.6 - 0.6) - 0.36 * (1 - smooth(F.t / LIFT.rise * 1.6 - 0.6)) : v); flash(calm ? white * 0.6 : white, up() ? F.cloud : '');
  stepPlace(dt, renderer.getPixelRatio() * Math.max(1, innerHeight / 900));
  flightSound({ on: !G.paused, speed: Math.min(1.6, v), push: up() ? Math.min(1, F.power) : Math.max(0, S.throttle), boost: up() ? Math.max(0, F.power - 0.3) : S.boost ? 1 : 0, spool: F.phase === 'spool' ? spool : 0, tunnel: tun });
  hud(v, P); F.warmSpace = F.warm === 2 && !!groundNow(); if (seen) draw(); F.warmSpace = false;
}
/* the tests: so many seconds gone by at 60 a second, and one picture at the end if it is wanted; each(): before every step */
export function flightRun(secs, picture = false, each = null){
  F.byHand = true; for (let i = Math.round(secs * 60); i > 0 && F.on; i--){ if (each) each(F); updateFlight(1 / 60, null); }
  if (picture && F.on && F.ship) draw();
}
function enterTunnel(){
  const S = F.S; F.fired = false; go('tunnel'); arriveAt(F.to.id); F.jumps++;
  F.dir.y = 0; F.dir.normalize(); buildPlace(F.to.id, F.dir); hidePlace(true); placeNow().group.position.set(0, 0, 0);
  S.pos.set(0, 0, 0); face(S.q, F.dir); S.stick.x = S.stick.y = S.turnX = S.turnY = 0; S.cell = 100; S.spent = false; settle(); F.shake = 0.5;
}

/* ---------- taking off ---------- */
const swing = (a, b, k) => a + (b - a) * smooth(k);
function takeOff(dt, calm){
  const S = F.S, H = F.H; let white = 0;
  if (F.phase === 'lift'){
    const P = stepGround(F.t, dt); S.pos.copy(P.pos); S.q.copy(P.q); noseOf(S, _n); S.vel.copy(_n).multiplyScalar(P.speed); F.power = P.power; F.v = Math.min(1.6, P.speed / top(H));
    if (F.sung < 1 && P.u > 0){ F.sung = 1; FS.lift(); } if (F.sung < 2 && P.w > 0.02){ F.sung = 2; FS.punch(); } if (F.sung < 3 && P.w > 0.72){ F.sung = 3; FS.cloud(); }
    F.shake = Math.max(F.shake, 0.1 * P.wake + 0.3 * Math.sin(Math.PI * P.u) + (P.w > 0 ? 0.25 + 0.35 * P.w : 0)); white = smooth((P.w - 0.8) / 0.18);
    if (F.t >= LIFTED){ toSpace(); go('rise'); white = 1; }
  }
  if (F.phase === 'rise'){
    const P = placeNow(), k = Math.min(1, F.t / LIFT.rise), at = (k, o) => { const a = -LIFT.lean * (1 - k), r = P.radius + LIFT.from + (LIFT.to - LIFT.from) * (1 - Math.pow(1 - k, 1.9)); return o.copy(P.centre).addScaledVector(F.way, Math.sin(a) * r).addScaledVector(UP, Math.cos(a) * r); };
    at(k, S.pos); if (k < 0.995) at(k + 0.004, _b).sub(S.pos).normalize(); else _b.copy(F.way); face(S.q, _b);
    F.v = 1.5 - 0.9 * k; F.power = 1 - 0.6 * k; S.vel.copy(_b).multiplyScalar(top(H) * F.v); white = 1 - smooth(F.t / 0.9); F.shake = Math.max(F.shake, 0.3 * (1 - k));
    const A = P.F; thinAir(Math.pow(1 - k, 3.2) * 0.98, A.air, new THREE.Color(A.air).lerp(_c.set(0x24406e), 0.75).getHex());
    if (k >= 1) freeHer();
  }
  return [white, 0];
}
/* the camera on her as she goes: a turn round her, level with the ground, that ends in the seat behind her */
function lookOn(dt, calm){
  const S = F.S, H = F.H, off = Math.hypot(H.cam[1], H.cam[2]), seat = Math.atan2(H.cam[1], H.cam[2]), sz = H.cam[2] / 27; let a, e, d, ahead = 0, low = -1e9, y = 1;
  if (F.phase === 'lift'){
    const P = groundNow(), w = P.w, k = Math.min(1, F.t / (LIFT.start + LIFT.lift));
    a = calm ? 0.5 : swing(swing(2.5, 1.75, k), 0.3, w / 0.62); e = swing(0.05, 0.3, w / 0.55); d = swing(swing(34, 30, k), 46, w) * sz; y = swing(0.32, 1, w / 0.3); low = 2.2; F.way2 = -P.yaw; ahead = 26 * smooth((w - 0.2) / 0.6);
  } else {
    const k = F.t / LIFT.rise, j = (k - 0.3) / 0.7; F.way2 = Math.atan2(F.way.x, -F.way.z);
    a = calm ? 0 : swing(2.75, 0, j); e = swing(0.98, seat, (k - 0.12) / 0.85); d = swing(50 * sz, off, j); ahead = 160 * smooth((k - 0.7) / 0.3);
  }
  F.ship.hold.position.copy(S.pos); F.ship.hold.quaternion.copy(S.q); F.ship.hull.quaternion.identity(); F.ship.step(F.age); F.shake *= Math.exp(-3.2 * dt);
  const f = _d.set(Math.sin(F.way2), 0, -Math.cos(F.way2)), ca = Math.cos(a) * Math.cos(e) * d, sa = Math.sin(a) * Math.cos(e) * d;   // (a: 0 is right behind her)
  lens.position.copy(S.pos); if (y < 1) lens.position.y = groundNow().rest + (S.pos.y - groundNow().rest) * y;
  lens.position.addScaledVector(f, -ca); lens.position.x += -f.z * sa; lens.position.z += f.x * sa; lens.position.y = Math.max(low, lens.position.y + Math.sin(e) * d);
  const sh = calm ? 0 : F.shake, r = () => (Math.random() - 0.5) * sh; lens.position.x += r() * 0.4; lens.position.y += r() * 0.4;
  _a.copy(S.pos).addScaledVector(f, ahead); _a.y += H.cam[1] * 0.55 * smooth(ahead / 160); if (F.phase === 'rise') _a.y -= 7 * sz * (1 - smooth(F.t / LIFT.rise / 0.6));
  lens.up.copy(UP); lens.quaternion.setFromRotationMatrix(_m.lookAt(lens.position, _a, UP)); if (dt) lens.quaternion.multiply(_q.setFromEuler(new THREE.Euler(r() * 0.012, r() * 0.012, r() * 0.018)));
  lens.fov = VIEW.fov + VIEW.speed[0] + (F.phase === 'lift' ? 10 * groundNow().w : 10 * (1 - smooth(F.t / LIFT.rise))); lens.aspect = innerWidth / innerHeight; lens.updateProjectionMatrix(); lens.updateMatrixWorld();
  if (groundNow()) dressGround(lens);
}

/* rock, hull and the world's air: she is put back outside and slides along it */
/* in a fight, a rock in her way doesn't leave her parked behind it: with your hands off the side thrusters she slides out round it */
function slipPast(I, H){
  const S = F.S, v = S.vel.length(); if (I.x || I.y || I.brake) return;
  _n.set(0, 0, 0); let near = clearAhead(S.pos, noseOf(S, _b), SLIP, H.r + 6, _n);   // (where she points, not only where she drifts: or she would hang there, sliding out and turning back in)
  if (near >= SLIP && v > 6) near = clearAhead(S.pos, _b.copy(S.vel).multiplyScalar(1 / v), SLIP, H.r + 6, _n);
  if (near >= SLIP) return;
  if (_n.lengthSq() < 1) _n.set(0, 1, 0); _n.normalize().applyQuaternion(_q.copy(S.q).invert()); I.x = _n.x; I.y = _n.y;
}
function solidness(H){
  const S = F.S, P = placeNow(); if (!P) return;
  const push = (c, r, hard) => {
    _a.copy(S.pos).sub(c); const d = _a.length(), R = r + H.r; if (d >= R || d < 1e-3) return;
    _a.multiplyScalar(1 / d); S.pos.copy(c).addScaledVector(_a, R); const into = S.vel.dot(_a);
    if (into < 0){ if (hard) fightCrash(-into, c); S.vel.addScaledVector(_a, -into * (hard ? 1.35 : 1)); if (hard && into < -14){ FS.bump(); F.shake = Math.min(1.4, F.shake + 0.4 + -into / 160); S.throttle = Math.min(S.throttle, 0.3); } }
  };
  for (const s of P.solids) push(s.p, s.r, true);
  if (P.world) push(P.centre, P.radius + SPACE.floor, false);
  const d = S.pos.length(); if (d > SPACE.edge){ S.pos.multiplyScalar(SPACE.edge / d); if (F.noteT <= 0) say('Nothing out here. Jump, or turn back'); }
}
/* the course: how far off the nose it is, whether the way there is open, and whether it has been held long enough */
function aim(dt){
  const c = shipCourse(), P = placeNow(), S = F.S; F.course = c; F.blocked = false;
  if (!c){ F.lined = 0; F.ready = false; return; }
  wayTo(shipAt(), c, F.dir); noseOf(S, _n);
  if (P && P.world){ _a.copy(P.centre).sub(S.pos); const b = _a.dot(F.dir); F.blocked = b > 0 && _a.lengthSq() - b * b < P.radius * P.radius * 1.08; }
  F.off = _n.angleTo(F.dir) * 180 / Math.PI;
  const on = F.off < JUMP.aim * (F.ready ? 1.5 : 1) && !F.blocked, was = F.ready;
  F.lined = on ? Math.min(JUMP.hold, F.lined + dt) : 0; F.ready = F.lined >= JUMP.hold; if (F.ready && !was) FS.set();
}

/* ---------- the camera and the hull ---------- */
function stage(dt, fov){
  const S = F.S, H = F.H, k = Math.min(1.8, S.vel.length() / top(H)), fly = F.phase === 'fly', calm = still();
  F.ship.hold.position.copy(S.pos); F.ship.hold.quaternion.copy(S.q); F.ship.step(F.age);
  _q.setFromEuler(new THREE.Euler(-S.turnY * VIEW.lean[0], -S.turnX * VIEW.lean[1], -S.turnX * VIEW.lean[2] - S.sideX / top(H) * 0.5)); F.ship.hull.quaternion.slerp(_q, 1 - Math.exp(-5 * dt));
  F.camQ.slerp(S.q, 1 - Math.exp(-(F.phase === 'spool' ? 9 : 6.5) * dt));
  // the nose never dips far below the view: the crosshair keeps clear of her
  noseOf(S, _n).applyQuaternion(_q.copy(F.camQ).invert()); const dip = Math.atan2(-_n.y, Math.hypot(_n.x, _n.z)) - VIEW.dip; if (fly && dip > 0) F.camQ.multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), -dip));
  F.camBack += ((S.boost ? 7 : 0) + k * 3 - F.camBack) * (1 - Math.exp(-3 * dt)); F.shake *= Math.exp(-3.2 * dt);
  const want = VIEW.fov + VIEW.speed[0] + (VIEW.speed[1] - VIEW.speed[0]) * Math.min(1, k) + (S.boost && fly ? VIEW.speed[2] : 0); F.fov += (want - F.fov) * (1 - Math.exp(-4 * dt));
  const sh = calm ? 0 : F.shake, r = () => (Math.random() - 0.5) * sh;
  lens.position.set(H.cam[0] + S.stick.x * 1.6 + r() * 0.5, H.cam[1] + Math.abs(S.stick.y) * 0.8 + r() * 0.5, H.cam[2] + F.camBack).applyQuaternion(F.camQ).add(S.pos);
  // she looks at a point out ahead of the nose, so the ship sits low and the crosshair near the middle
  _a.set(0, H.cam[1] * 0.55, -160).applyQuaternion(F.camQ).add(S.pos); _b.copy(UP).applyQuaternion(F.camQ);
  lens.quaternion.setFromRotationMatrix(_m.lookAt(lens.position, _a, _b)); if (dt) lens.quaternion.multiply(_q.setFromEuler(new THREE.Euler(r() * 0.012, r() * 0.012, r() * 0.02)));
  lens.fov = Math.min(125, F.fov + fov); lens.aspect = innerWidth / innerHeight; lens.updateProjectionMatrix(); lens.updateMatrixWorld();
}
// where a direction falls on the screen (or a place out there, `to`): px, and whether it is in front
function onScreen(dir, o, to = null){
  (to ? _a.copy(to) : _a.copy(lens.position).addScaledVector(dir, 5000)).applyMatrix4(lens.matrixWorldInverse); o.front = _a.z < 0;
  _a.applyMatrix4(lens.projectionMatrix); o.x = (_a.x * 0.5 + 0.5) * innerWidth; o.y = (0.5 - _a.y * 0.5) * innerHeight; if (!o.front){ o.x = innerWidth - o.x; o.y = innerHeight - o.y; } return o;
}
/* is anything `r` px round a spot on the screen over her? Her skin is put on the screen once a frame */
const skin = { at: -1, n: 0, x: [], y: [], r: 0 };
function overShip(x, y, r){
  if (skin.at !== F.age){ skin.at = F.age; const P = F.ship.skin, h = F.ship.hull; h.updateWorldMatrix(true, false); skin.n = P.length; _m.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse).multiply(h.matrixWorld);
    P.forEach((p, i) => { _a.copy(p).applyMatrix4(_m); skin.x[i] = (_a.x + 1) / 2 * innerWidth; skin.y[i] = (1 - _a.y) / 2 * innerHeight; }); skin.r = innerHeight / 2 / Math.tan(lens.fov * Math.PI / 360) / Math.max(5, lens.position.distanceTo(F.S.pos) - 6) * 0.75; }
  const q = (r + skin.r) * (r + skin.r); for (let i = 0; i < skin.n; i++){ const a = skin.x[i] - x, b = skin.y[i] - y; if (a * a + b * b < q) return true; } return false;
}
const inCorner = (rows) => { overShip(-999, -999, 0); const top = innerHeight - 30 - rows * 29; for (let i = 0; i < skin.n; i++) if (skin.x[i] < 190 + skin.r && skin.y[i] > top - skin.r && skin.y[i] < innerHeight) return true; return false; };   // (where the keys are listed)
const sN = {}, sC = {};
function hud(v){
  const S = F.S; if (F.phase !== 'fly' || F.warm || F.then){ drawFight(null); drawHud({ quiet: true, say: up() && !F.warm && !F.then ? { key: 'F', pad: 'A', t: 'Skip' } : null }); return; }
  noseOf(S, _n); const K = fight(), on = fightOn(); if (on) onScreen(_n, sN, _b.copy(S.pos).addScaledVector(_n, K.reach)); else onScreen(_n, sN);
  drawFight(on ? fightHud(K) : null);
  if (on){ const lost = fightLost(); drawHud({ nose: sN, stick: S.stick, speed: v, ms: S.vel.length(), boost: S.cell / 100, spent: S.spent, course: null, fight: true, keys: K.age < 22 && !lost, corner: inCorner(K.age < 22 ? 8 : 2),
    say: lost ? (fightAgain() ? { key: 'F', pad: 'A', t: 'Shot down. Try again' } : null) : K.lock ? { t: 'Guns too hot' } : F.noteT > 0 && F.note ? { t: F.note } : null }); return; }
  const c = F.course; let C = null;
  if (c){
    onScreen(F.dir, sC); const m = 70, w = innerWidth, h = innerHeight, on = sC.front && sC.x > m && sC.x < w - m && sC.y > m && sC.y < h - m && !overShip(sC.x, sC.y + 8, 34);
    C = { x: sC.x, y: sC.y, on, ang: 0, name: c.name, col: c.col, ready: F.ready };
    if (!on){ const dx = sC.x - w / 2, dy = sC.y - h / 2, k = Math.min((w / 2 - m) / Math.max(1, Math.abs(dx)), (h / 2 - m) / Math.max(1, Math.abs(dy))); C.x = w / 2 + dx * k; C.y = h / 2 + dy * k; C.ang = Math.atan2(dy, dx);
      for (let i = 0, go = dx < 0 ? -1 : 1; i < 40 && overShip(C.x, C.y + 8, 44) && C.x > m && C.x < w - m; i++) C.x += go * 24; }   // (along the edge until it is past her)
  }
  const at = shipAt(); let near = nearWorld(); if (!near) F.leaving = false; else if (F.leaving && (F.age < 12 || c)) near = false;   // (fresh off the ground: where to go comes before setting down again)
  const line = F.noteT > 0 && F.note ? { t: F.note } : F.ready ? { key: 'F', pad: 'A', t: 'Punch it' } : near ? { key: 'F', pad: 'A', t: 'Land on ' + title(at.name) } : c && F.blocked ? { t: title(at.name) + ' is in the way. Fly clear of it' } : !c ? { key: 'M', pad: 'Y', t: 'Set a course' } : null;
  drawHud({ nose: sN, stick: S.stick, speed: v, ms: S.vel.length(), boost: S.cell / 100, spent: S.spent, course: C, say: line, keys: F.age < 25 && !F.jumps, corner: inCorner(F.age < 25 && !F.jumps ? 8 : 2) });
}
/* what the fight shows (ui/fight-hud.js), in pixels */
const sF = {}, sL = {};
const bearing = (p) => { _a.copy(p).sub(lens.position).applyQuaternion(_q.copy(lens.quaternion).invert()); return Math.atan2(-_a.y, _a.x); };
function fightHud(K){
  if (fightLost()) return { shield: 0, hull: 0, heat: 0, left: '', foes: [], lead: null, hits: [], mark: 0, red: K.red, blue: 0 };
  const px = innerHeight / 2 / Math.tan(lens.fov * Math.PI / 360), n = K.foes.length; let L = null;
  const foes = K.foes.map(E => {   // (one behind her, as you see it, is shown as an arrow: no mark is drawn over her)
    onScreen(null, sF, E.pos); const m = 12, main = E === K.lead, r = Math.max(11, Math.min(90, E.T.r * 1.05 * px / Math.max(20, E.d || 400)));
    const on = sF.front && sF.x > m && sF.x < innerWidth - m && sF.y > m && sF.y < innerHeight - m && !overShip(sF.x, sF.y, r * 1.42 + (E.hid ? 10 : 2)); E.hid = !on;
    if (main && K.leadAt){ onScreen(null, sL, K.leadAt); if (on && sL.front && !overShip(sL.x, sL.y, 16)) L = { x: sL.x, y: sL.y, hot: K.hot, fx: sF.x, fy: sF.y, fr: r }; }
    return { x: sF.x, y: sF.y, r, on, main, ace: !!E.T.ace, hp: E.hp / E.max, d: E.d || 0, ang: on ? 0 : bearing(E.pos) }; });
  return { shield: K.shield / HULL.shield, hull: K.hull / HULL.hull, heat: K.heat, lock: K.lock, left: n ? 'Wave ' + (K.wave + 1) + ' of ' + PATROL.length + ', ' + n + ' left' : K.t > 1 ? 'Another patrol is coming in' : '', foes, lead: L, hits: K.hits.map(h => ({ ang: bearing(h.from), t: h.t })), mark: K.mark, kill: K.markKill, red: K.red, blue: K.blue };
}
const title = (n) => n.toLowerCase().replace(/(^|\s)\w/g, (m) => m.toUpperCase());

function draw(){
  if (F.warmSpace){ lens.position.set(0, 0, 0); lens.lookAt(_a.copy(placeNow().centre).setX(900)); }   // (the world she will come out over, got ready under the dark)
  else if (groundNow()){ withGround(() => paintScene(ground)); return; }
  paintScene(space);
}
function paintScene(what){
  renderPass.scene = what; renderPass.camera = lens;
  const th = bloomPass.threshold, st = bloomPass.strength, rim = inkRim.value; bloomPass.threshold = 1; bloomPass.strength = 0.42; inkRim.value = 0.75;
  standPost(true); composer.render(); standPost(false);
  inkRim.value = rim; bloomPass.threshold = th; bloomPass.strength = st; renderPass.scene = scene; renderPass.camera = camera;
}

