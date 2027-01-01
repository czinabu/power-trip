// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RISE: beaten to your knees in front of everybody, and up again (data/rise.js has the performance, the lens and the numbers;
// player/anim/rise.js the body; fx/rise-fx.js what it looks like; audio/rise-sound.js and MUSIC.rise what it sounds like).
//
//   DOWN    a shell takes his legs from under him. Their ring closes in. Nobody else is left standing near him
//   UP      HOLD F, and he comes up as far as it has been held (let go and he sinks). The Jedi: their shots stop in the air round him.
//           The Mandalorian: they break on the beskar, and the jetpack coughs and catches. The trooper: he is calling it in on himself
//   OUT     it all goes at once, and the lens goes with it: thrown back, round him, and down onto your own shoulder in one move.
//           The Force; the pack's wash and a flock of birds; the guns of the whole line, danger close
//   AFTER   the line gets up behind you. For a while you are more than you were (`power`)
//
// A scene in your hands (game/in-hand.js), so a party gets the same one: everybody is down, the host's hands bring everybody up.
//   riseAt(x, z, yaw, { line, done, said, stay })   the host (or alone) plays it there · said: whose words (data/rise.js) · stay: the
//   Jedi keeps the strength of it (the Citadel road, game/twists/getup.js)

import * as THREE from 'three';
import { G, player, enemies, shared, isGunner } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { camera } from '../engine/renderer.js';
import { updateCamera, resetCameraRig } from '../engine/camera.js';
import { playerPos, maxHp } from '../player/helpers.js';
import { CFG } from '../data/config.js';
import { stowForScene, wakeBlade, syncHolster } from '../player/holster.js';
import { sceneBook, playInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { sweepAway } from '../enemies/damage.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { inLine } from '../enemies/line.js';
import { frontRally } from './front.js';
import { dread } from './aura.js';
import { riseInForce } from './flow.js';
import { storyWords } from './choices.js';
import { allies } from '../allies/squad.js';
import { standMate } from '../allies/company.js';
import { groundAt } from '../world/collision.js';
import { curve, at as along } from '../player/anim/curves.js';
import { makeRiseFx } from '../fx/rise-fx.js';
import { sparks, thrust, jetIgnite } from '../fx/ink.js';
import { strikeFx } from '../fx/strikes.js';
import { flashLight } from '../fx/lights.js';
import { gust } from '../fx/wind.js';
import { mood, heroBladeAt, heroBladeHex } from '../fx/mood-light.js';
import { S as SFX } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { MUSIC } from '../audio/music.js';
import { riseUp, riseOff, breathIn, heartOnce } from '../audio/rise-sound.js';
import { RISE as D, RISE_LENS, FALL, UP } from '../data/rise.js';

const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Quaternion(), _m = new THREE.Matrix4(), UPW = new THREE.Vector3(0, 1, 0);
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/* ---------- the lens: every leg one curve through its marks ---------- */
const LEG = Object.fromEntries(Object.entries(RISE_LENS).map(([n, L]) => { const K = L.filter(k => k[1]), u = K.map(k => k[0]), c = (f) => curve(u, K.map(f)); return [n, { end: L.at(-1)[1] ? null : L.at(-1)[0], last: u.at(-1), p: [0, 1, 2].map(i => c(k => k[1][i])), l: [0, 1, 2].map(i => c(k => k[2][i])), f: c(k => k[3]) }]; }));
const home = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 60, set: false };
// where your own camera would be if it had you back now
function findHome(){
  const was = [camera.position.clone(), camera.quaternion.clone(), camera.fov, shared.endCam, shared.lensCut, G.shake]; G.shake = 0; shared.endCam = null; resetCameraRig();
  try { updateCamera(1 / 60); home.p.copy(camera.position); home.q.copy(camera.quaternion); home.fov = camera.fov; home.set = true; }
  finally { camera.position.copy(was[0]); camera.quaternion.copy(was[1]); camera.fov = was[2]; shared.endCam = was[3]; shared.lensCut = was[4]; G.shake = was[5]; camera.updateProjectionMatrix(); }
}
function lensAt(A, name, t, shake){
  const L = LEG[name]; inFrame(A, ...L.p.map(c => along(c, t)), _p); inFrame(A, ...L.l.map(c => along(c, t)), _q); let fov = along(L.f, t);
  _p.y = Math.max(_p.y, groundAt(_p.x, _p.z, A.y + 6) + 0.22);
  _u.setFromRotationMatrix(_m.lookAt(_p, _q, UPW));
  if (L.end && home.set){ const k = ss(L.last - 0.75, L.end, t); _p.lerp(home.p, k); _u.slerp(home.q, k); fov += (home.fov - fov) * k; }
  if (shake > 0){ const c = performance.now() / 1000, n = (a) => (Math.sin(c * 31 + a) + Math.sin(c * 47 + a * 2.7) * 0.6) * shake; _p.x += n(1) * 0.02; _p.y += n(4) * 0.02; _d.set(n(2) * 0.003, n(5) * 0.003, 1); }
  camera.position.copy(_p); camera.quaternion.copy(_u); camera.up.copy(UPW);
  if (Math.abs(camera.fov - fov) > 0.02){ camera.fov = fov; camera.updateProjectionMatrix(); }
}

/* ---------- the scene ---------- */
// how fast the world goes, s after it all came out of him: one frame of full speed, then nearly still, then back
const pace = (t) => t < 0.07 ? 1 : t < D.slowFor ? D.slow : D.slow + (1 - D.slow) * ss(D.slowFor, D.slowFor + 0.55, t);

sceneBook('rise', (arg, S) => {
  const A = { x: arg[0], y: groundAt(arg[0], arg[1], arg[2] ?? 6), z: arg[1], yaw: arg[3] }, hero = G.hero, W = storyWords(D.said[arg[5]] || D.words), jedi = hero === 'jedi', host = !S.follows;
  let foes = [], fx = null, st = 'fall', tOut = 0, body = 0, up = 0, shotT = 0, coughT = 0.4, breath = 0.6, shot = '', shotAt = 0; const sent = [];
  const setK = (k) => { player.rise = { t: body, k, shake: 0, puff: 0, pace: 3.4 }; };
  const ringOf = () => { const n = D.foes; for (let i = 0; i < n; i++){ const a = -2.55 + 5.1 * i / (n - 1), r = D.far + (i % 3) * 0.9 + rand(-0.2, 0.2); S.at(Math.sin(a) * r, 0, Math.cos(a) * r, _p); const c = enemies.length; spawnEnemy(i % 4 === 3 ? 'blaster' : 'grunt', _p.clone(), { keep: true });
      const e = enemies.length > c ? enemies.at(-1) : null; if (e) foes.push(Object.assign(e, { state: 'chase', aiHold: true, home: _p.clone(), ra: a, rr: r, rs: D.near + (i % 3) * 0.75, ward: 0, noXpText: true })); } };
  return {
    armed: jedi, noSkip: false, A,
    D: { gap: 0.2, you: [0, null, 0, 0], party: [[2.3, null, -1.5, 0], [-2.3, null, -1.5, 0], [0.4, null, -3, 0]], shots: { fall: {}, ring: {}, up: {}, go: {} },
      beats: [
        { shot: 'fall', act: 'fall', for: D.kneel },
        { shot: 'ring', ...W.fall, for: D.ring },
        { shot: 'up', act: 'up', ask: 'rise', hold: true, time: D.hold, for: 12 },
        { shot: 'go', act: 'go', for: 0.9 },
        { act: 'line', ...W.up, for: D.go - 0.9 },
      ] },
    begin(){
      G.calm = true; if (jedi) stowInHand(); setK(1); home.set = false;
      fx = makeRiseFx({ x: A.x, y: A.y, z: A.z, color: D.color[hero], shots: jedi ? D.bolts : 0, cracks: jedi, stop: D.stop }); fx.flash();
      SFX.boom(V3(A.x, A.y, A.z), 1.1); hush(D.kneel + D.ring - 0.2, 0.2, true, 0.35); MUSIC.quiet(D.kneel + D.ring + 1);
      if (host){ for (const e of [...enemies]) if (!inLine(e) && !e.boss && Math.hypot(e.group.position.x - A.x, e.group.position.z - A.z) < 24){ const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); removeEnemy(e); } ringOf(); away(); }
    },
    act(w, late){
      if (late > 0.6 && w !== 'line') return;   // (gone past: only what it leaves behind)
      if (w === 'up'){ st = 'up'; breathIn(); }
      if (w === 'go'){
        st = 'go'; tOut = 0; up = 1; body = UP; riseOff(); hush(0); fx.go(); findHome(); frontRally(D.men.map(([x, z]) => { S.at(x, 0, z, _p); return [_p.x, _p.z]; })); G.shake = Math.max(G.shake, 0.9); MUSIC.rise(); SFX.chargeRelease && jedi && SFX.chargeRelease(G.stance, 1); SFX.repulse(null, true);
        gust(V3(A.x, A.y + 1, A.z), 26, 42, 1.1); flashLight(D.color[hero], 14, 22, V3(A.x, A.y + 1.4, A.z), 0.5);
        if (jedi) wakeBlade(); else if (hero === 'mando'){ SFX.jetIgnite(); jetIgnite(playerPos()); flock(); } else guns();
      }
      if (w === 'line' && host){ back(); if (LINE) LINE(); }
    },
    lens(cam, dt){
      const n = S.shot || 'fall'; if (n !== shot){ shot = n; shotAt = S.t; } const shake = st === 'up' ? up * up * 1.1 : st === 'go' ? Math.max(0, 2.4 - tOut * 2.6) : 0;
      lensAt(A, n, n === 'up' ? up : n === 'go' ? tOut : S.t - shotAt, shake);
    },
    step(dt){
      const w = st === 'go' ? pace(tOut += dt) : 1, wd = dt * w;
      if (st === 'go' && tOut < D.slowFor + 0.55){ G.slowmo = w; G.slowmoT = 0.05; }
      // his body: the fall on its own clock, the getting up as far as his hands have got it, and what comes out of him
      if (st === 'fall') body = Math.min(FALL, S.t);
      else if (st === 'up'){ up += (S.fill - up) * Math.min(1, dt * 7); body = FALL + up; }
      else body = UP + (tOut < 0.1 ? tOut * 1.2 : 0.12 + (tOut - 0.1) * 0.55 + Math.max(0, tOut - 1.3) * 0.45);
      const Q = player.rise || (setK(1), player.rise); Q.t = body; Q.k = st === 'go' ? 1 - ss(D.go - 0.6, D.go, tOut) : 1; Q.shake = st === 'up' ? 0.25 + 1.1 * up * up : 0; Q.puff = st === 'go' ? 0.5 : 1; Q.pace = st === 'up' ? 3.4 + 2.4 * up : 3.6;
      const f = st === 'go' ? 1 : up;
      if (st === 'up'){ riseUp(up, dt, hero); MUSIC.quiet(0.6); G.shake = Math.max(G.shake, 0.02 + 0.1 * up * up); if ((shotT -= dt) <= 0 && up > 0.1 && up < 0.97) fire(); if (hero === 'mando') cough(dt); }
      else if (st === 'fall' && S.t > 1 && (breath -= dt) < -0.4){ heartOnce(0.6); breath = 0.7; }
      // his breath in the cold
      if (st !== 'go' && player.rig && player.rig.head && (coughT -= dt) <= 0 && !isGunner()){ coughT = 1.15 - 0.4 * up; player.rig.head.getWorldPosition(_p); inFrame({ ...A, x: 0, y: 0, z: 0 }, -0.45, -0.5, 1, _d); fx.breathe(_p.addScaledVector(_d, 0.2), _d, 0.5 * (1 - 0.6 * up)); }
      // the light: down round him as it gathers, and his own after
      const m = st === 'go' ? 1 - ss(0.9, 2.2, tOut) : 0.4 * ss(1.6, 4, S.t) + 0.55 * up; if (st === 'go' && heroBladeAt(_p)) mood(0.75 * m, _p, heroBladeHex(), 1); else mood(0.8 * m, S.at(0.35, 0.9 + 0.8 * f, 0.8, _p), D.lamp[hero], 0.35 + 0.65 * f);
      fx.step(wd, dt, camera, jedi ? up : up * 0.55, st === 'go' ? 0.6 * m : m * 0.85, (p) => SFX.boltHold(p.clone()));
      if (st === 'go' && hero === 'mando' && tOut < 1.1) thrust(dt, 1.3 * (1 - tOut / 1.1));
      if (st === 'go' && hero === 'mando' && S.me){ const u = tOut; playerPos().y = A.y + 0.62 * ss(0, 0.45, u) * (1 - ss(1.1, 1.9, u)); }
      if (host) ringStep(dt, wd);
    },
    end(){ riseOff(); if (host) back(); if (S.me) playerPos().y = groundAt(playerPos().x, playerPos().z, A.y + 1); fx && fx.dispose(); fx = null; player.rise = null; G.slowmo = 1; G.slowmoT = 0; if (jedi) wakeBlade(); if (host) for (const e of foes) if (!e.dead){ e.aiHold = false; e.ward = null; sweepAway(e, _d.subVectors(e.group.position, _p.set(A.x, A.y, A.z)).setY(0).normalize().multiplyScalar(13).setY(6).clone()); } resetCameraRig(); },
    after(){ power(); if (arg[6] && jedi) riseInForce(); },
    done(){ if (DONE) DONE(); DONE = LINE = null; },
  };

  // whoever came with him has been thrown back to the line; they come running once he is up
  function away(){ allies.forEach((a, i) => { if (a.net) return; const n = (i % 2 ? 1 : -1) * (4 + 2.2 * (i >> 1)); S.at(n, 0, -15, _p); standMate(a, _p.x, _p.z, A.yaw); sent.push([a, a.ord]); a.ord = { kind: 'hold', at: _p.clone() }; }); }
  function back(){ for (const [a, ord] of sent.splice(0)) a.ord = ord; }
  // their fire, on its way to somebody on his knees
  function fire(){
    shotT = 0.34 - 0.16 * up; const a = 0.2 + (Math.random() < 0.5 ? -1 : 1) * rand(1.15, 2.2), h = rand(0.7, 2.15);
    if (jedi) fx.shoot(A.yaw + a, h);
    else { S.at(Math.sin(a) * 6, h, Math.cos(a) * 6, _q); SFX.foeShot && SFX.foeShot(_q.clone(), 'e11', true);
      if (hero === 'mando' && player.rig){ player.rig.chest.getWorldPosition(_p); _p.add(_d.subVectors(_q, _p).normalize().multiplyScalar(0.34)); _p.y += rand(-0.25, 0.3); sparks(_p.clone(), 0xffc27a, 7, 9, { dir: _d.clone(), cone: 0.7, life: 0.3, size: 0.4 }); flashLight(0xffb060, 3, 4, _p.clone(), 0.09); SFX.deflect(_p.clone()); }
      else { S.at(rand(-1.6, 1.6), 0.05, rand(0.9, 2.4), _p); sparks(_p.clone(), 0xff7a4a, 5, 7, { life: 0.28, up: 0.8, size: 0.35 }); SFX.boltImpact(_p.clone()); } }
  }
  // the pack, trying: a cough, another, and then it holds
  function cough(dt){ const on = up > 0.75 ? 1 : Math.sin(S.t * 9.7) * Math.sin(S.t * 3.1 + 1) > 0.45 - up * 0.5 ? 0.7 : 0; if (on && up > 0.2) thrust(dt, on * (0.25 + 0.75 * up)); }
  // the birds, for whoever the pack's wash doesn't reach
  function flock(){ SFX.zap(); foes.forEach((e, i) => { if (i % 2) return; e.bird = 1; const g = e.group.position; player.group.updateWorldMatrix(true, true); S.at(0.7, 1.7, 0.1, _p); fx.bird(_p, V3(g.x, g.y + 1.2, g.z), 0.24 + 0.012 * i, (p) => { sparks(p, 0xbfe8ff, 8, 11, { life: 0.35, size: 0.5 }); flashLight(0xbfe8ff, 4, 5, p, 0.12); }); e.go = 0.24 + 0.012 * i; }); }
  // everything the line behind him has, on the ground he is standing on (and none of it on the lens)
  function guns(){ const s = []; for (let i = 0; i < 11; i++){ const a = -2.5 + 5 * i / 10; let r = 5.4 + (i % 3) * 1.5; for (let q = 0; q < 6 && RISE_LENS.go.some(k => k[1] && Math.hypot(k[1][0] - Math.sin(a) * r, k[1][2] - Math.cos(a) * r) < 4.2); q++) r += 1.6; S.at(Math.sin(a) * r, 0, Math.cos(a) * r, _p); s.push([_p.x, _p.z, 0.02 + (i * 7 % 11) * 0.035]); } strikeFx({ k: 'art', s, r: 2.1 }); }
  // no two of them in one place: the ring opens in the middle for the lens, and closes up at the sides of it
  function ringApart(dt){ for (let i = 1; i < foes.length; i++) for (let j = 0; j < i; j++){ const a = foes[i], b = foes[j]; if (a.dead || b.dead) continue; const p = a.group.position, q = b.group.position, x = p.x - q.x, z = p.z - q.z, d = Math.hypot(x, z) || 0.01; if (d >= 1.05) continue; const m = (1.05 - d) / 2 * Math.min(1, dt * 14) / d; p.x += x * m; p.z += z * m; q.x -= x * m; q.z -= z * m; } }
  // the ring: walking in while he is down, then leaning into what is coming off him, then not there
  function ringStep(dt, wd){
    if (st !== 'go') ringApart(dt);
    for (const e of foes){
      if (e.dead) continue; const g = e.group.position;
      if (st !== 'go'){ const hold = up > 0.18, v = hold ? 0 : D.walk * (0.8 + (e.ra * 7 % 1) * 0.2); e.rr = Math.max(e.rs, e.rr - v * dt); if (up > 0.45) e.rr = Math.min(D.near + 3.4, e.rr + (up - 0.45) * 1.3 * dt);
        const a = Math.abs(e.ra - 0.42) < 0.42 && S.shot === 'up' ? e.ra + (e.ra < 0.42 ? -1 : 1) * 0.5 : e.ra; S.at(Math.sin(a) * e.rr, 0, Math.cos(a) * e.rr, _p); e.home.copy(_p); g.x += (_p.x - g.x) * Math.min(1, dt * 5); g.z += (_p.z - g.z) * Math.min(1, dt * 5); e.group.rotation.y = Math.atan2(A.x - g.x, A.z - g.z); e.vel.set(0, 0, 0); e.stunT = 0.3; continue; }
      if (e.go == null) e.go = hero === 'jedi' ? (e.rr - 3) * 0.012 : hero === 'mando' ? (e.bird ? 0.3 : 0.02) : 0.03 + Math.random() * 0.3;
      if ((e.go -= wd) > 0) continue;
      e.aiHold = false; _d.set(g.x - A.x, 0, g.z - A.z).normalize(); sweepAway(e, _d.multiplyScalar(rand(14, 21)).setY(rand(5, 10)).clone());
    }
  }
});
// the hilt stays in his fist, dead, until it matters
function stowInHand(){ if (stowForScene()){ player.stowed = false; player.manualDraw = true; syncHolster(); } }
// what it leaves him with: everything back, quicker on his feet, and the nearest of them not so sure
function power(){
  player.hp = maxHp(); player.force = CFG.player.maxForce; player.momentumStacks = 5; player.momentumT = D.power;
  dread(playerPos());
}

let DONE = null, LINE = null;
export function riseAt(x, z, yaw, { line = null, done = null, said = null, stay = false } = {}){
  DONE = done; LINE = line; if (playInHand('rise', [x, z, null, yaw, line ? 1 : 0, said, stay ? 1 : 0])) return true;
  DONE = LINE = null; return false;
}
export const riseApi = { at: riseAt };
