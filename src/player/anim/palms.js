// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE UNARMED JEDI'S BODY (data/palms.js) — his guard, ward, blows, kicks and takedowns with the saber on his belt, as one
   body that goes from wherever it is to wherever the move wants it, so a string flows from blow to blow and nothing has
   to be blended in after. Three stages a frame, called by player/animation.js:
     stepPalms   the clock, before the hips are placed: which move, how far through, and every channel's value now
     palmHips    the hips' height and place under a blow, before the legs are solved · palmLegs the feet and the kick
     posePalms   the trunk and the arms, in place of the saber's guard
   A blow's feet are placed by the move, but a foot the move doesn't lift stays where it stands on the floor and is only
   dragged once he has left it behind. All of it is kept on the player (player._palms), so a stand-in has its own. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player, isGunner } from '../../state.js';
import { PALMS } from '../../data/palms.js';
import { DIM, MIRROR } from '../model/rig.js';
import { chargeFrac } from '../jedi/palm.js';
import { inCombat } from '../mobility.js';
import { solveLeg, floorAt } from './gait.js';
import { releaseFooting } from './footing.js';
import { castHand, layArm, readHand } from './cast.js';

const TRUNK = ['yaw', 'lean', 'roll', 'head'], HIPS = ['sink', 'z', 'x', 'turn'], ALL = [...TRUNK, ...HIPS];
const FEET = { slack: 0.16, lift: 0.075, step: 0.1, heel: 0.13 };   // m a planted foot may be left behind, a step's height, the least move that is a step; how far a raised heel lifts the ankle (m a rad)
const V = () => new THREE.Vector3(), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const EASE = { snap: t => 1 - (1 - t) * (1 - t) * (1 - t), drive: t => t * (0.5 + 0.5 * t), lin: t => t };
const foot = () => ({ f: [0, 0, 0, 0], g: [0, 0, 0, 0], at: V(), off: V(), step: false });
const stateOf = () => player._palms || (player._palms = { name: '', id: null, seen: -9, seg: -1, u: 0, B: {}, B0: {}, L: castHand(), R: castHand(), F: [foot(), foot()], kick: [0, 0, 0, 0], kick0: [0, 0, 0, 0], kicking: false, legs: 0, own: false, hold: 'calm', grip: [0.2, 0.2], live: false });
const _v = V(), _t = V(), _m = new THREE.Matrix4();

/* the blow he is throwing: { name, id (a new one is a new blow), k 0..1, c when it lands, hand } */
function moveNow(){
  const p = player, P = p.palm, k = (t, max) => 1 - clamp(t / (max || 0.4), 0, 1);
  if (p.kickT > 0){ const kind = PALMS.moves[p.kickKind] ? p.kickKind : 'front', m = PALMS.moves[kind]; return { name: kind, k: k(p.kickT, p.kickMax), c: m.at, hand: m.arm }; }
  if (p.palmT > 0 && P && PALMS.moves[P.B.kind]){ const m = PALMS.moves[P.B.kind]; return { name: P.B.kind, id: P, k: k(p.palmT, p.palmMax), c: P.B.contact, hand: P.hand === 'both' ? m.arm : P.hand }; }
  if (p.stompLandT > 0 && p.grounded && !p.blockHeld && !p.palmHold) return { name: 'stompLand', k: k(p.stompLandT, PALMS.stompLand), c: PALMS.moves.stompLand.at, hand: 'R' };
  return null;
}
function holdNow(){
  const p = player;
  if (p.stomp) return 'stomp';
  if (chargeFrac() >= 0) return 'gather';
  if (p.blockHeld || p.wardHit) return 'ward';
  if (!p.grounded) return 'air';
  return inCombat() || G.gt - p.lastPalmEnd < 3 ? 'guard' : 'calm';
}
export const unarmedCalm = () => !isGunner() && player.holstered && player.grounded && !moveNow() && holdNow() === 'calm';
export const gathering = () => !isGunner() && player.holstered && player.grounded && !moveNow() && holdNow() === 'gather';
export const palmGrip = () => { const Q = player._palms; return Q && Q.live ? Q.grip : null; };

// a channel's value at key j: its own, or the last one given (a trailing [side, ...] is the same for hands and feet)
const at = (keys, j, q, sub) => { for (; j >= 0; j--){ const v = sub ? keys[j][q] && keys[j][q][sub] : keys[j][q]; if (v !== undefined) return v; } return undefined; };
const mirrorFoot = f => [-f[0], f[1], -f[2], f[3]];

// where the feet and the legs are as he begins (the ankles in the body's own frame, the way it was last drawn)
function readLegs(Q, R, vis){
  vis.updateWorldMatrix(true, true); _m.copy(vis.matrixWorld).invert();
  [R.legL, R.legR].forEach((L, i) => {
    const F = Q.F[i]; F.at.setFromMatrixPosition(L.ank.matrixWorld); _v.copy(F.at).applyMatrix4(_m);
    F.f[0] = _v.x; F.f[1] = _v.z; F.f[2] = L.ank.rotation.y; F.f[3] = 0;
    F.g = F.f.slice();
  });
  const L = R.legR; Q.kick0 = [L.hip.rotation.x, L.hip.rotation.z, L.knee.rotation.x, L.ank.rotation.x];
}

export function stepPalms(dt, R, vis){
  const p = player, Q = stateOf(), on = !isGunner() && p.holstered && !(p.atkT > 0);
  if (p.stompLandT > 0) p.stompLandT -= dt;
  Q.live = on;
  if (!on){ if (Q.legs > 0){ Q.legs = 0; vis.rotation.y = 0; releaseFooting(); } Q.name = ''; return; }
  const stale = G.gt - Q.seen > 0.2;
  if (stale){   // he wasn't being posed by this (the blade has just gone on the belt, a scene): from how he stands
    for (const q of ALL) Q.B[q] = 0;
    Q.B.yaw = R.torso.rotation.y; Q.B.lean = R.torso.rotation.x; Q.B.roll = R.torso.rotation.z; Q.B.head = 0; Q.legs = 0;
  }
  if (stale || Q.lent || !Q.posed){ for (const [H, A, s] of [[Q.L, R.armL, -1], [Q.R, R.armR, 1]]){ H.w = 0; readHand(R, A, s, H); H.h.copy(H.h0); H.e.copy(H.e0); H.wr = 0; } Q.lent = false; }
  Q.posed = false;
  Q.seen = G.gt;
  const N = moveNow();
  if (!N){ endMove(Q, vis); holdStep(dt, Q); return; }
  const M = PALMS.moves[N.name], fresh = N.name !== Q.name || N.id !== Q.id || N.k < Q.k - 0.05, flip = N.hand !== M.arm;
  if (fresh){
    if (Q.B.turn){ Q.B.turn -= Math.round(Q.B.turn); }
    Object.assign(Q.B0, Q.B);
    for (const H of [Q.L, Q.R]){ H.h0.copy(H.h); H.e0.copy(H.e); H.wr0 = H.wr; }
    readLegs(Q, R, vis); Q.B0.sink = DIM.hipY - R.hips.position.y; Q.B0.x = R.hips.position.x; Q.B0.z = R.hips.position.z;
    Q.seg = -1; Q.name = N.name; Q.id = N.id;
  }
  Q.k = N.k; Q.own = !!M.own;
  const u = Q.u = N.k < N.c ? N.k / N.c : 1 + (N.k - N.c) / (1 - N.c), K = M.keys;
  let i = 0; while (i < K.length - 1 && u > K[i].u) i++;
  const u0 = i ? K[i - 1].u : 0, k = (EASE[K[i].go] || smooth)(clamp((u - u0) / Math.max(0.01, K[i].u - u0), 0, 1)), s = flip ? -1 : 1;
  const SIGN = { yaw: s, roll: s, x: s, turn: s };
  for (const q of ALL){ const a = i ? (at(K, i - 1, q) ?? 0) * (SIGN[q] || 1) : Q.B0[q], b = (at(K, i, q) ?? 0) * (SIGN[q] || 1); Q.B[q] = mix(a, b, k); }
  for (const [name, H] of N.hand === 'L' ? [['A', Q.L], ['O', Q.R]] : [['A', Q.R], ['O', Q.L]]){
    const h = at(K, i, name, 'h'), e = at(K, i, name, 'e'), w = at(K, i, name, 'wr') || 0;
    if (i){ H.h.fromArray(at(K, i - 1, name, 'h')); H.e.fromArray(at(K, i - 1, name, 'e')); H.wr = at(K, i - 1, name, 'wr') || 0; }
    else { H.h.copy(H.h0); H.e.copy(H.e0); H.wr = H.wr0; }
    _t.fromArray(h); const r = mix(H.h.length(), _t.length(), k);
    H.h.lerp(_t, k); if (K[i].arc && name === 'A') H.h.setLength(mix(H.h.length(), r, 0.85));
    H.e.lerp(_t.fromArray(e), k); H.wr = mix(H.wr, w, k); H.w = 1;
  }
  const arm = N.hand === 'L' ? 0 : 1; Q.grip[arm] = M.grip[0]; Q.grip[1 - arm] = M.grip[1];
  // the feet: from where they stood at the last key to this one's
  const newSeg = i !== Q.seg; Q.seg = i; Q.kk = k; Q.kicking = !!at(K, i, 'kick');
  for (let j = 0; j < 2; j++){
    const F = Q.F[j], key = (j === 0) !== flip ? 'fl' : 'fr', g = at(K, i, key);
    if (newSeg){ F.f = F.now ? F.now.slice() : F.f; if (fresh) F.f = F.g.slice(); if (g) F.g = flip ? mirrorFoot(g) : g.slice(); F.step = Math.hypot(F.g[0] - F.f[0], F.g[1] - F.f[1]) > FEET.step; F.fresh = true; }
    F.now = F.f.map((a, n) => mix(a, F.g[n], k));
  }
  if (Q.kicking){ const a = i ? at(K, i - 1, 'kick') || Q.kick0 : Q.kick0, b = at(K, i, 'kick'); for (let n = 0; n < 4; n++) Q.kick[n] = mix(a[n], b[n], k); }
  // on the run a light blow leaves him his stride
  const run = clamp((Math.hypot(p.moveVel.x, p.moveVel.z) - 1.5) / 3, 0, 1);
  Q.legs = p.grounded && !p.flip ? (Q.own ? 1 : 1 - run) : 0; Q.hips = 1;
}
function endMove(Q, vis){
  if (!Q.name) return;
  Q.name = ''; Q.id = null; Q.k = 0;
  if (Q.legs > 0) releaseFooting();   // (the stance steps them in from where the blow left them)
  Q.legs = 0; Q.B.turn = 0; Q.F[0].now = Q.F[1].now = null; vis.rotation.y = 0;
}
function holdStep(dt, Q){
  const name = holdNow(), H = PALMS.holds[name], w = player.wardHit, k = 1 - Math.exp(-H.rate * dt), n = G.gt;
  const hit = w ? Math.sin(clamp(w.t / w.dur, 0, 1) * Math.PI) : 0, side = w ? clamp(w.side, -1, 1) : 0, X = PALMS.bat;
  Q.hold = name; Q.grip[0] = Q.grip[1] = H.grip;
  const fr = Math.max(0, chargeFrac()), breath = Math.sin(n * 1.9), slow = Math.sin(n * 0.83);
  const F = H.full, T = { yaw: H.yaw - side * X.yaw * hit + (F ? (F.yaw - H.yaw) * fr : 0) + slow * 0.03, lean: H.lean + X.lean * hit + (F ? (F.lean - H.lean) * fr : 0) + breath * 0.008, roll: 0, head: H.head };
  for (const q of TRUNK) Q.B[q] += (T[q] - Q.B[q]) * (hit ? Math.min(1, dt * 26) : k);
  for (const [A, D, s] of [[Q.L, H.L, -1], [Q.R, H.R, 1]]){
    _t.fromArray(D.h); if (F) _t.lerp(_v.fromArray((s < 0 ? F.L : F.R).h), fr);
    if (hit && (side >= 0 ? 1 : -1) === s) _t.lerp(_v.fromArray(X.h), hit);
    _t.y += breath * 0.014 + slow * 0.012 * s; _t.x += Math.sin(n * 1.1 + s) * 0.012;   // (never quite still)
    if (H.shake){ const q = H.shake * (0.3 + fr); _t.x += Math.sin(n * 47 + s) * q; _t.y += Math.sin(n * 61) * q; }
    const kk = hit ? Math.min(1, dt * 34) : k;
    A.h.lerp(_t, kk); A.e.lerp(_t.fromArray(D.e), kk); A.wr += (D.wr - A.wr) * kk; A.w = 1;
  }
  Q.hips = Math.max(0, (Q.hips || 0) - dt * 5.5);   // (the hips handed back over a beat)
}

/* the hips under a blow: how low and where, whatever the stance has them at */
export function palmHips(R, vis){
  const Q = player._palms;
  if (!Q || !Q.live) return;
  const w = Q.name ? Q.legs : smooth(Q.hips || 0) * (player.grounded && !player.flip ? 1 : 0), B = Q.B;
  if (Q.name && Q.legs > 0) vis.rotation.y = wrap(B.turn * Math.PI * 2);
  if (w < 1e-3) return;
  const P = R.hips.position, r = R.hips.rotation;
  P.y = mix(P.y, DIM.hipY - B.sink, w); P.x = mix(P.x, B.x, w); P.z = mix(P.z, B.z, w);
  r.x *= 1 - w; r.y *= 1 - w; r.z *= 1 - w; R.waist.rotation.set(0, -r.y, R.waist.rotation.z * (1 - w));
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* the legs under a blow, over the stance's and the stride's */
export function palmLegs(dt, R, vis){
  const Q = player._palms;
  if (!Q || !Q.live) return;
  if (player.stomp && !player.flip){   // coming down on the right boot
    const S = PALMS.holds.stomp.legs, k = Math.min(1, dt * 22);
    [R.legL, R.legR].forEach((L, i) => { const o = i * 3; L.hip.rotation.x += (S[o] - L.hip.rotation.x) * k; L.knee.rotation.x += (S[o + 1] - L.knee.rotation.x) * k; L.hip.rotation.z += (S[o + 2] - L.hip.rotation.z) * k; });
    return;
  }
  const w = Q.name ? Q.legs : 0;
  if (w < 1e-3) return;
  vis.updateWorldMatrix(true, false); _m.copy(vis.matrixWorld).invert();
  const spin = Math.abs(Q.B.turn) > 0.02, gy = player.group.position.y;
  [R.legL, R.legR].forEach((L, i) => {
    let a;
    if (i === 1 && Q.kicking) a = [Q.kick[0], Q.kick[2], Q.kick[1], Q.kick[3], 0];
    else {
      const F = Q.F[i], n = F.now, k = Q.kk;
      _v.set(n[0], 0, n[1]).applyMatrix4(vis.matrixWorld);
      if (F.fresh){ F.off.subVectors(F.at, _v); F.fresh = false; if (F.off.lengthSq() > 0.25) F.off.set(0, 0, 0); }
      if (spin) F.at.copy(_v);
      else if (F.step) F.at.set(_v.x + F.off.x * (1 - k), 0, _v.z + F.off.z * (1 - k));
      else { const dx = F.at.x - _v.x, dz = F.at.z - _v.z, d = Math.hypot(dx, dz), m = d > FEET.slack ? FEET.slack / d : 1; F.at.set(_v.x + dx * m, 0, _v.z + dz * m); }
      const up = F.step && !spin ? Math.sin(Math.PI * k) * FEET.lift : 0, heel = n[3] + (up ? 0.3 * Math.sin(Math.PI * k) : 0);
      _t.copy(F.at); _t.y = floorAt(F.at.x, F.at.z, i) + up + n[3] * FEET.heel;
      if (_t.y < gy - 0.3) _t.y = gy - 0.3;
      _t.applyMatrix4(_m).sub(R.hips.position);
      const s = solveLeg(_t.z, _t.y + 0.06, _t.x - DIM.hipX * L.side, heel - vis.rotation.x);
      a = [s[0], s[1], s[2], s[3], n[2]];
    }
    const h = L.hip.rotation;
    h.x = mix(h.x, a[0], w); L.knee.rotation.x = mix(L.knee.rotation.x, a[1], w); h.z = mix(h.z, a[2], w);
    L.ank.rotation.x = mix(L.ank.rotation.x, a[3], w); L.ank.rotation.y = mix(L.ank.rotation.y, a[4], w);
  });
}

/* the trunk and the arms. `lend`: his arms are the stride's this frame (running, empty-handed), only the trunk is posed */
export function posePalms(dt, R, vis, lend){
  const Q = player._palms;
  if (!Q || !Q.live) return;
  const B = Q.B, T = R.torso.rotation;
  if (lend){ const k = Math.min(1, dt * 10); B.yaw *= 1 - k; B.lean *= 1 - k; B.roll *= 1 - k; B.head *= 1 - k; }
  T.set(B.lean, B.yaw, B.roll);
  Q.posed = true;
  Q.look = (Q.look || 0) + (clamp(wrap(G.yaw - player.faceYaw), -0.7, 0.7) * MIRROR - (Q.look || 0)) * Math.min(1, dt * 10);
  R.chest.rotation.y *= 1 - Math.min(1, dt * 14);
  // his eyes stay on the foe while the shoulders turn under them
  R.head.rotation.x = B.head - B.lean * 0.6; R.head.rotation.y = clamp(Q.look - B.yaw * 0.85, -1.1, 1.1); R.head.rotation.z = -B.roll * 0.6;
  if (!Q.name) vis.rotation.y += -vis.rotation.y * Math.min(1, dt * 14);
  if (lend){ Q.lent = true; return; }
  layArm(R, R.armL, Q.L, -1, 0); layArm(R, R.armR, Q.R, 1, 0);
  if (Q.name) player._blowPose = true;   // (it starts where the hands were: nothing for anim/inertia.js to soften)
}
