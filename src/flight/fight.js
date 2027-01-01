// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A FIGHT IN SPACE: an Imperial patrol comes at you, a wave at a time, while you fly your own ship (flight/flight.js, in its
   'fly' phase). Here are your guns, your shield and hull, and how the fight goes; the enemy's pilots are in fight-foes.js,
   the shots and the fire in fight-fx.js, what you read in ui/fight-hud.js, every number in data/dogfight.js.

     wait   nobody about: the next wave is on its way       won    the last of them is down: space is yours again
     on     a wave is here                                  lost   your ship is gone: again from this wave, or back to the cabin
   Landing and jumping are held back while fightOn(). Nothing here is kept in the save. */

import * as THREE from 'three';
import { G } from '../state.js';
import { FOES, PATROL, WAVE, PILOT, GUNS, SHOT, AIM, HULL, FOE_SHOT, LOST } from '../data/dogfight.js';
import { diffHpMul, diffDmgMul } from '../data/difficulty.js';
import { SPACE } from '../data/flight.js';
import { craftMesh } from '../world/craft/index.js';
import { DF } from '../audio/dogfight.js';
import { rumble } from '../engine/rumble.js';
import { space, lens, placeNow } from './space.js';
import { noseOf } from './model.js';
import { newPilot, flyPilot, takeRoles } from './fight-foes.js';
import { makeFx } from './fight-fx.js';

const V = () => new THREE.Vector3(), _a = V(), _b = V(), _c = V(), _p = V(), _n = V(), _l = V(), _w = V(), ZERO = V(), UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.random;
const NEXT = { wait: ['on'], on: ['wait', 'won', 'lost'], won: [], lost: [] };
let K = null;   // the fight, while there is one
export const fight = () => K;
export const fightOn = () => !!K && K.phase !== 'won';
export const fightLost = () => !!K && K.phase === 'lost';
function go(to){ if (!NEXT[K.phase].includes(to)) throw new Error('fight: ' + K.phase + ' does not lead to ' + to); K.phase = to; K.t = 0; G.dogfight = to === 'on' ? (K.wave === PATROL.length - 1 ? 'heavy' : 'combat') : to === 'wait' ? 'stalk' : ''; }

/* F: the flight's own state. wave: which one to begin with */
export function beginFight(F, wave = 0){
  dropFight();
  K = { F, phase: 'wait', t: 0, wave, gap: WAVE.first, foes: [], wrecks: [], fx: makeFx(), gun: GUNS[G.hero] || GUNS.jedi, shield: HULL.shield, hull: HULL.hull, hitT: -9, age: 0, heat: 0, lock: false, next: 0, barrel: 0, flash: 0,
    firing: false, lead: null, pick: null, hot: false, reach: 420, hits: [], mark: 0, markKill: false, red: 0, blue: 0, shots: 0, landed: 0, kills: 0, lowT: 0, ahead: {}, you: { pos: F.S.pos, vel: F.S.vel, fwd: V(), firing: false } };
  G.dogfight = 'stalk'; space.add(K.fx.g);
  for (const m of placeNow() ? placeNow().movers : []) if (m.kind === 'tie'){ m.g.visible = false; m.s.r = -999; }   // (the ones on station come for you)
}
export function dropFight(){ if (!K) return; for (const F of [...K.foes, ...K.wrecks]) F.g.removeFromParent(); K.fx.drop(); K = null; G.dogfight = ''; }

/* ---------- the enemy ---------- */
function comeIn(){
  const W = PATROL[K.wave], S = K.F.S, n = W.foes.length; noseOf(S, _n); _a.copy(_n).setY(_n.y * 0.3).normalize(); _b.crossVectors(_a, UP).normalize();
  const turn = (R() - 0.5) * 0.9; _a.applyAxisAngle(UP, turn); _b.applyAxisAngle(UP, turn);
  W.foes.forEach((kind, i) => {
    const T = FOES[kind], o = i - (n - 1) / 2; _p.copy(S.pos).addScaledVector(_a, WAVE.ahead + Math.abs(o) * 40).addScaledVector(_b, o * WAVE.apart).addScaledVector(UP, 60 + (i % 2) * 34); clearOf(_p, 40);
    const F = newPilot(T, kind, _p, _c.copy(S.pos).sub(_p).setLength(T.speed), Math.max(1, T.hp * W.hp * diffHpMul()));
    F.g = craftMesh(kind === 'interceptor' ? 'interceptor' : 'tie', { color: T.paint[0], color2: T.paint[1] }, true); F.g.traverse(m => { m.castShadow = false; m.frustumCulled = false; }); F.g.scale.setScalar(T.size); F.glow = 0; F.wakeT = 0;
    space.add(F.g); pose(F); K.foes.push(F);
  });
  go('on'); DF.wave();
}
const pose = (F) => { _l.copy(F.vel).normalize(); F.g.position.copy(F.pos); F.g.quaternion.setFromRotationMatrix(_m.lookAt(_l, ZERO, F.up)); };
// what is solid: the nearest face to a point, as a distance, with the way out of it in `out`
function nearest(p, out){
  let best = 1e9; const P = placeNow(); if (!P) return best;
  const see = (c, r) => { const d = c.distanceTo(p) - r; if (d < best){ best = d; out.copy(p).sub(c).normalize(); } };
  for (const s of P.solids) if (s.r > 0) see(s.p, s.r); if (P.world) see(P.centre, P.radius + SPACE.floor); return best;
}
function clearOf(p, r){ for (let i = 0; i < 6; i++){ const d = nearest(p, _w); if (d > r) return; p.addScaledVector(_w, r - d + 5); } }
function avoid(pos, hdg, spd, r, des){
  const clr = r + 34; let worst = 0;
  for (const s of [0.3, 0.7, 1.2]){
    _a.copy(pos).addScaledVector(hdg, Math.max(s * 40, spd * s)); const d = nearest(_a, _b); if (d >= clr) continue;
    const w = Math.min(1, 1 - Math.max(d, 0) / clr); _c.copy(_b).addScaledVector(hdg, -_b.dot(hdg)); if (_c.lengthSq() < 0.04){ _c.crossVectors(hdg, UP); if (_c.lengthSq() < 1e-4) _c.set(1, 0, 0); }
    des.addScaledVector(_c.normalize(), w * 2.2).addScaledVector(_b, w * 0.6); worst = Math.max(worst, w);
  }
  return worst;
}
/* how a sound out there reaches you */
const ear = (p) => { _w.copy(p).sub(lens.position); const d = _w.length() || 1, e = lens.matrixWorld.elements; return { pan: clamp((_w.x * e[0] + _w.y * e[1] + _w.z * e[2]) / d, -1, 1) * 0.8, g: 1 / (1 + d / 190) }; };
function foeFires(F, dist){
  const W = PATROL[K.wave], T = F.T, you = K.you, spd = T.boltSpd * W.bolt; F.gun++;
  _p.set((F.gun % 2 ? 0.45 : -0.45) * T.size, -0.95 * T.size, 2.2 * T.size).applyQuaternion(F.g.quaternion).add(F.pos);
  _a.copy(you.pos).addScaledVector(you.vel, dist / spd).sub(_p);
  const wide = PILOT.miss[T.ace ? 1 : 0] * clamp((you.vel.length() - PILOT.miss[2]) / (PILOT.miss[3] - PILOT.miss[2]), 0, 1) * dist;   // (at speed you are hard to hit)
  if (wide > 0){ const a = R() * 6.2832, r = Math.sqrt(R()) * wide; _n.copy(_a).normalize(); _b.crossVectors(_n, UP); if (_b.lengthSq() < 1e-4) _b.set(1, 0, 0); _b.normalize(); _a.addScaledVector(_b, Math.cos(a) * r).addScaledVector(_c.crossVectors(_b, _n), Math.sin(a) * r); }
  K.fx.fire(_p, _a.normalize(), spd, 2.6, FOE_SHOT, false, HULL.bolt); K.fx.flash(_p, FOE_SHOT, 6, 0.09, F.vel); DF.foeShot(ear(_p));
}
function hitFoe(F, dmg, at){
  F.hp -= dmg; F.glow = 1; K.landed++; K.mark = 1; K.markKill = false; K.fx.spark(at, 0xffc070, 7, 42, F.vel); K.fx.flash(at, 0xffb060, 7, 0.1, F.vel); DF.hit();
  if (F.hp > 0){ if (F.hp < F.max * 0.5) K.fx.puff(F.pos, F.vel, 3, 0.9, true); return; }
  F.dead = true; K.kills++; K.markKill = true; DF.kill(); K.foes.splice(K.foes.indexOf(F), 1); if (K.pick === F) K.pick = null; if (K.lead === F) K.lead = null;
  if (F.T.ace || R() < 0.55){ F.fall = 0.55 + R() * 0.9; F.spin = (R() < 0.5 ? -1 : 1) * (5 + R() * 6); F.tip = V().set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.6); K.wrecks.push(F); K.fx.blast(F.pos, F.vel, 0.35); } else blow(F);   // some go at once, some go round and round first
}
function blow(F){ F.g.removeFromParent(); const k = F.T.ace ? 1.5 : 1, d = F.pos.distanceTo(K.you.pos); K.fx.blast(F.pos, F.vel, k); DF.blast(ear(F.pos), k); K.F.shake = Math.min(1.2, K.F.shake + 0.5 * clamp(1 - d / 320, 0, 1)); }

/* ---------- you ---------- */
function hurt(n, from, rammed){
  if (K.phase === 'lost' || K.phase === 'won') return;
  n *= diffDmgMul(); K.hitT = K.age; const up = K.shield > 0; let left = n; if (up){ left = Math.max(0, n - K.shield); K.shield = Math.max(0, K.shield - n); if (!K.shield) DF.bare(); }
  K.hull = Math.max(0, K.hull - left); K.F.shake = Math.min(1.3, K.F.shake + n / 26); if (left) K.red = Math.min(1, K.red + 0.35 + left / 30); else K.blue = Math.min(1, K.blue + 0.5);
  if (from){ K.hits.push({ from: from.clone(), t: 1 }); if (K.hits.length > 3) K.hits.shift(); }
  if (up && !left) DF.shield(); else if (!rammed) DF.hurt(); rumble(Math.min(1, 0.25 + n / 40), 0.4, left ? 160 : 90);
  _a.set(R() - 0.5, R() - 0.5, -R()).multiplyScalar(6).applyQuaternion(K.F.S.q).add(K.you.pos); K.fx.spark(_a, left ? 0xffa050 : 0x6ac8ff, left ? 12 : 7, 30, K.you.vel); if (left) K.fx.puff(_a, K.you.vel, 3, 0.8, true);
  if (K.hull <= 0) fall();
}
function fall(){ const S = K.F.S; go('lost'); K.fx.blast(S.pos, S.vel, 1.5); DF.blast({ pan: 0, g: 1 }, 1.5); K.F.shake = 1.4; K.F.ship.hold.visible = false; S.vel.multiplyScalar(0.25); S.throttle = 0; S.boost = S.drift = false; K.firing = false; for (const F of K.foes) F.burst = 0; }
/* she ran into something solid, this hard (m/s) */
export function fightCrash(into, at){ if (!fightOn()) return; const [a, b, most] = HULL.crash; if (into > a) hurt(4 + (most - 4) * clamp((into - a) / (b - a), 0, 1), at, true); }
const leadOn = (F, out) => { let t = F.pos.distanceTo(K.you.pos) / SHOT.speed; out.copy(F.pos).addScaledVector(F.vel, t); t = out.distanceTo(K.you.pos) / SHOT.speed; return out.copy(F.pos).addScaledVector(F.vel, t); };
/* the one your guns are for: by the crosshair counts for more than near, and the one you were on keeps a head start. One picked with R stays it */
function choose(){
  const you = K.you, A = K.ahead; let best = null, least = 1e9; A.d = 0;
  for (const F of K.foes){
    _a.copy(F.pos).sub(you.pos); const d = _a.length() || 1, c = _a.dot(you.fwd) / d; let s = d * (1 + AIM.off * Math.acos(clamp(c, -1, 1))) * (F === K.lead ? AIM.keep : 1);
    _b.copy(F.pos).project(lens); F.sx = _b.x; F.sy = _b.y; F.seen = _b.z < 1 && Math.abs(_b.x) < 1 && Math.abs(_b.y) < 1; F.d = d; if (!F.seen) s *= AIM.unseen; if (c > 0.3 && s < least){ least = s; best = F; }
  }
  K.lead = K.pick && K.foes.includes(K.pick) ? K.pick : best; const F = K.lead;
  if (F){ _a.copy(F.pos).sub(you.pos).multiplyScalar(1 / F.d); A.d = F.d; A.c = _a.dot(you.fwd); A.v = Math.max(0, F.vel.dot(_a)); A.spd = F.vel.length(); if (A.c < 0.3) A.d = 0;
    leadOn(F, K.leadAt ||= V()); K.hot = _a.copy(K.leadAt).sub(you.pos).normalize().dot(you.fwd) > Math.cos(AIM.cone * Math.PI / 180) && F.d < SHOT.speed * SHOT.life; } else { A.d = 0; K.hot = false; }
}
/* who flies ahead of you, for the throttle (flight/model.js); null out of a fight */
export const fightAhead = () => fightOn() ? K.ahead : null;
export function pickFoe(){
  if (!K || !K.foes.length) return; const L = K.foes.filter(F => F.seen).sort((a, b) => Math.hypot(a.sx, a.sy) - Math.hypot(b.sx, b.sy)), all = L.length ? L : K.foes.slice().sort((a, b) => a.d - b.d);
  K.pick = all[0] === K.pick ? all[1] || null : all[0]; DF.pick();
}
function guns(dt, want){
  const Q = K.gun, S = K.F.S, you = K.you; K.firing = want && !K.lock && K.phase !== 'lost'; you.firing = K.firing; K.next -= dt;
  const was = K.lock; if (K.firing || K.next > 0) K.heat = Math.min(1, K.heat + dt / Q.heat[0]); else K.heat = Math.max(0, K.heat - dt / Q.heat[1]);
  if (K.heat >= 1 && !K.lock){ K.lock = true; DF.hot(); } if (K.lock && K.heat <= SHOT.free) K.lock = false; if (was && !K.lock) DF.cool();
  if (!K.firing){ K.next = Math.max(0, K.next); return; }
  while (K.next <= 0){
    K.next += Q.rof; const at = Q.at[K.barrel = (K.barrel + 1) % Q.at.length]; _p.set(at[0], at[1], at[2]).applyQuaternion(K.F.ship.hull.quaternion).applyQuaternion(S.q).add(S.pos);
    if (K.hot && K.lead) _a.copy(K.leadAt).sub(_p); else _a.copy(you.pos).addScaledVector(you.fwd, K.reach).sub(_p);
    _a.normalize(); _a.x += (R() - 0.5) * SHOT.spread; _a.y += (R() - 0.5) * SHOT.spread; _a.z += (R() - 0.5) * SHOT.spread;
    K.fx.fire(_p, _a.normalize(), SHOT.speed, SHOT.life, Q.col, true, Q.dmg); K.fx.flash(_p, Q.col, 5.5, 0.07, S.vel); DF.shot(); K.shots++; K.F.shake = Math.max(K.F.shake, 0.07);
  }
}

/* ---------- a step ---------- */
const seg = (a, b, c, r) => { _a.copy(b).sub(a); _b.copy(c).sub(a); const l = _a.lengthSq(), t = l > 0 ? clamp(_b.dot(_a) / l, 0, 1) : 0; return _b.addScaledVector(_a, -t).lengthSq() < r * r; };
export function stepFight(dt, fire){
  if (!K) return; const W = PATROL[K.wave], you = K.you, fx = K.fx, S = K.F.S; if (dt <= 0){ K.firing = false; return; }
  K.t += dt; K.age += dt; noseOf(S, you.fwd); K.was ||= you.pos.clone();
  if (K.phase === 'wait' && K.t > K.gap) comeIn();
  // the enemy
  takeRoles(K.foes, W, dt); const lost = K.phase === 'lost';
  for (const F of K.foes){
    const d = flyPilot(F, you, W, dt, avoid, lost ? () => {} : foeFires); const gone = nearest(F.pos, _w) - F.T.r; if (gone < 0) F.pos.addScaledVector(_w, -gone);
    for (const E of K.foes) if (E !== F){ _a.copy(F.pos).sub(E.pos); const q = _a.length(); if (q < 30 && q > 0.01) F.pos.addScaledVector(_a, (30 - q) / q * dt * 2); }
    if (!lost && d < F.T.r + HULL.r){ _a.copy(F.pos).sub(you.pos).normalize(); S.vel.addScaledVector(_a, -50); hurt(HULL.ram, F.pos, true); hitFoe(F, F.max, F.pos); break; }
    pose(F); F.glow = Math.max(0, F.glow - dt * 5); if (d < 75 && !F.flyby){ F.flyby = true; if (_a.copy(F.vel).sub(you.vel).length() > 70) DF.howl(ear(F.pos)); } else if (d > 170) F.flyby = false;
    F.wakeT -= dt; if (F.wakeT <= 0){ F.wakeT = 0.045; _p.set(0, 0, -2.4 * F.T.size).applyQuaternion(F.g.quaternion).add(F.pos); fx.wake(_p, F.T.ace ? 0xc08a30 : 0xa03c28, 2.6); if (F.hp < F.max * 0.5 && R() < 0.5) fx.puff(_p, _a.copy(F.vel).multiplyScalar(0.3), 3, 1.1, R() < 0.35); }
  }
  for (let i = K.wrecks.length - 1; i >= 0; i--){ const F = K.wrecks[i]; F.fall -= dt; F.pos.addScaledVector(F.vel, dt); F.vel.addScaledVector(F.tip, 22 * dt); F.g.position.copy(F.pos); F.g.rotateZ(F.spin * dt); F.g.rotateX(F.tip.x * 2 * dt);
    fx.puff(F.pos, _a.copy(F.vel).multiplyScalar(0.25), 5, 0.8, R() < 0.6); if (F.fall <= 0 || nearest(F.pos, _w) < 3){ blow(F); K.wrecks.splice(i, 1); } }
  // you
  lens.updateMatrixWorld(); choose(); K.reach += ((K.lead && K.lead.seen ? clamp(K.lead.d, 130, 700) : 420) - K.reach) * (1 - Math.exp(-5 * dt)); guns(dt, fire);
  if (!lost && K.age - K.hitT > HULL.wait) K.shield = Math.min(HULL.shield, K.shield + HULL.fill * dt);
  if (!lost && K.hull < 35 && (K.lowT -= dt) <= 0){ K.lowT = 1.5; DF.low(); }
  // the shots
  const P = placeNow();
  for (const B of fx.shots){
    if (!B.on) continue; B.was.copy(B.pos); B.pos.addScaledVector(B.vel, dt); B.life -= dt; let end = B.life <= 0;
    if (!end && B.mine){ for (const F of K.foes) if (seg(_l.copy(B.was).addScaledVector(F.vel, dt), B.pos, F.pos, F.T.r)){ hitFoe(F, B.dmg, _p.copy(F.pos).addScaledVector(_c.copy(B.vel).normalize(), -F.T.r * 0.5)); end = true; break; } }
    else if (!end && !lost){ _l.copy(B.was).sub(K.was).add(you.pos);   // (its path as seen from her: both are moving)
      if (seg(_l, B.pos, you.pos, HULL.r)){ end = true; _p.copy(B.vel).setLength(-90).add(you.pos); hurt(B.dmg, _p); } else if (!B.near && seg(_l, B.pos, you.pos, 16)){ B.near = true; DF.whiz(ear(B.pos)); } }
    if (!end && P){ for (const s of P.solids) if (s.r > 0 && seg(B.was, B.pos, s.p, s.r)){ end = true; fx.spark(_p.copy(B.pos).sub(s.p).setLength(s.r).add(s.p), B.mine ? K.gun.col : FOE_SHOT, 5, 26); break; } if (!end && P.world && B.pos.distanceTo(P.centre) < P.radius) end = true; }
    if (end) fx.end(B);
  }
  K.was.copy(you.pos);
  fx.step(dt, innerHeight * lens.zoom / (2 * Math.tan(lens.fov * Math.PI / 360)) * (K.px || 1));
  for (const h of K.hits) h.t -= dt * 1.1; K.hits = K.hits.filter(h => h.t > 0); K.mark = Math.max(0, K.mark - dt * (K.markKill ? 2.2 : 6)); K.red = Math.max(0, K.red - dt * 1.6); K.blue = Math.max(0, K.blue - dt * 3);
  if (K.phase === 'on' && !K.foes.length){ if (K.wave >= PATROL.length - 1){ if (!K.wrecks.length){ go('won'); DF.won(); } } else { go('wait'); K.wave++; K.gap = WAVE.gap; K.hull = Math.min(HULL.hull, K.hull + WAVE.mend); } }
}
export const fightAgain = () => K && K.phase === 'lost' && K.t > LOST.show;
