// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S BODY BEHIND A FORCE POWER (data/casts.js). stepCast runs the gesture's clock before the legs are posed, so the
   hips and feet can take their share (castBody, read by anim/swing-body.js's caller); poseCast lays the trunk's share and
   the arms on after the guard. The trunk's turn is taken off again at the top of the next frame (castOff), as the turn
   lead is, so the poses that damp from their own values never see it.
   All of it is kept on the player (player._cast), so an ally or a partner posed with this code has their own. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player, isGunner, shared } from '../../state.js';
import { DIM } from '../model/rig.js';
import { CASTS } from '../../data/casts.js';
import { solveArm } from './ik.js';
import { saberPose } from './saber.js';

const BODY = ['yaw', 'lean', 'roll', 'head', 'sink', 'z', 'step'], ARM = DIM.upper + DIM.fore;
const V = () => new THREE.Vector3(), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const EASE = { snap: t => 1 - (1 - t) * (1 - t) * (1 - t), drive: t => t * (0.35 + 0.65 * t * t) };
const zero = () => ({ yaw: 0, lean: 0, roll: 0, head: 0, sink: 0, z: 0, step: 0 });
export const castHand = () => ({ h: V(), e: V(), wr: 0, tw: 0, w: 0, h0: V(), e0: V(), wr0: 0, w0: 0 });
const stateOf = () => player._cast || (player._cast = { kind: '', t: 0, dur: 0.3, last: 0, seen: -9, B: zero(), B0: zero(), L: castHand(), R: castHand(), on: null, legs: zero(), wait: 0, caught: 9, away: false, yawV: 0, wasYaw: 0 });

/* what he is casting right now, if anything: the timed gestures, the held powers, and the leap */
function kindNow(){
  const p = player;
  if (isGunner() || p.kickT > 0 || p.palmT > 0) return '';
  if (p.castT > 0 && p._cast && p.castT > p._cast.last + 1e-3) p._cast.sw = p.swing;   // (cast now: a cut begun after this has the body, one already going doesn't)
  if (p.atkT > 0 && (!(p.castT > 0) || p.swing !== (p._cast && p._cast.sw)) || p.saberLock && !(p.castT > 0)) return '';
  if (p.castT > 0) return CASTS.kinds[p.castKind] ? p.castKind : 'push';
  if (p.blockHeld || p.flinchT > 0) return '';
  if (p.judgeT > 0) return 'storm';
  if (p.mendT > 0) return 'mend';
  if (p.barrierT > 0 && !p.flip && !p._stage && !p.slamming && !(p.dashT > 0) && !p.gliding) return p.hush ? 'still' : 'ward';   // (Held Breath's: player/teachings/jedi.js)
  if (p.gliding && !p.airCut && !p.flip && !p._stage && !(saberPose.two > 0.5 && !p.holstered)) return G.gt - (p.leapAt ?? -9) < 0.2 || p.glide && p.glide.on && p.glide.t < 0.22 ? 'leap' : p.vy > 1.5 ? 'soar' : 'drift';   // (a form that flies with both hands on the hilt keeps them there)
  return '';
}

// the hand from `a` to `b`: straight there, or (`arc`) swung round its shoulder, so a long throw doesn't fold the arm up on the way past
function swing(a, b, k, arc){
  const r = mix(a.length(), b.length(), k); a.lerp(b, k);
  if (arc && a.lengthSq() > 1e-4) a.setLength(mix(a.length(), r, 0.85));
}
// the pose between key i-1 and key i (key -1: wherever he was)
function keyed(C, keys, from, H, t, body){
  let u0 = 0, i = 0;
  while (i < keys.length && t > keys[i].u) u0 = keys[i++].u;
  const back = i >= keys.length, K = keys[Math.min(i, keys.length - 1)];
  const k = back ? smooth(clamp((t - u0) / Math.max(0.01, 1 - u0), 0, 1)) : (EASE[K.go] || smooth)(clamp((t - u0) / (K.u - u0), 0, 1));
  // (a channel a key leaves out keeps the last one given)
  const at = (j, q) => { for (; j >= 0; j--) if (keys[j][q] !== undefined) return keys[j][q]; return undefined; };
  if (body) for (const q of BODY){ const a = i ? at(i - 1, q) ?? 0 : from[q], b = back ? 0 : at(i, q) ?? 0; C.B[q] = mix(a, b, k); }
  const h1 = at(back ? keys.length - 1 : i, 'h'), e1 = at(back ? keys.length - 1 : i, 'e'), w1 = at(back ? keys.length - 1 : i, 'wr') || 0;
  if (back){ H.h.fromArray(h1); H.e.fromArray(e1); H.wr = w1; H.w = 1 - k; }
  else if (!i){ swing(H.h.copy(H.h0), _t.fromArray(h1), k, K.arc); H.e.copy(H.e0).lerp(_t.fromArray(e1), k); H.wr = mix(H.wr0, w1, k); H.w = 1; }
  else { swing(H.h.fromArray(at(i - 1, 'h')), _t.fromArray(h1), k, K.arc); H.e.fromArray(at(i - 1, 'e')).lerp(_t.fromArray(e1), k); H.wr = mix(at(i - 1, 'wr') || 0, w1, k); H.w = 1; }
}
const _t = V(), _s = V(), _p = V(), _e = V(), _o = V(), _q = new THREE.Quaternion(), _inv = new THREE.Quaternion(), _sh = new THREE.Quaternion(), _el = new THREE.Quaternion(), ID = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

export function castOff(R){
  const C = player._cast, on = C && C.on;
  if (!on || on.R !== R) return;
  R.torso.rotation.x -= on.lean; R.torso.rotation.y -= on.yaw; R.torso.rotation.z -= on.roll; R.head.rotation.x -= on.hx; R.head.rotation.y -= on.hy;
  C.on = null;
}

// the hand as it stands, in the terms of the keys: from its shoulder, in arms, square to the hips
export function readHand(R, A, side, H){
  if (H.w > 0.9){ H.h0.copy(H.h); H.e0.copy(H.e); H.wr0 = H.wr; return; }   // (already this code's: one power straight into the next)
  frame(R);
  _p.copy(A.el.position).applyQuaternion(A.sh.quaternion); _e.copy(_p);
  _p.add(_t.copy(A.wr.position).applyQuaternion(A.el.quaternion).applyQuaternion(A.sh.quaternion));
  _e.addScaledVector(_p, -0.5).applyQuaternion(_q); if (_e.lengthSq() < 0.004) _e.set(0.5 * side, -0.85, -0.1);   // (a straight arm's elbow points nowhere: hang it)
  H.h0.copy(_p).applyQuaternion(_q).multiplyScalar(1 / ARM); H.h0.x *= side; H.e0.copy(_e.normalize()); H.e0.x *= side; H.wr0 = 0;
}
function frame(R){ _q.copy(R.torso.quaternion).multiply(R.chest.quaternion); }

export function stepCast(dt, R){
  const p = player, C = stateOf(), kind = kindNow(), K = CASTS.kinds[kind];
  const fresh = kind !== C.kind || (K && !K.hold && p.castT > C.last + 1e-3);
  // a stale start: he wasn't being posed (a scene, a respawn)
  if (G.gt - C.seen > 0.2){ Object.assign(C.B, zero()); C.L.w = C.R.w = 0; C.wait = 0; C.caught = 9; C.away = !!p.mainAway; }
  C.seen = G.gt;
  if (fresh){
    Object.assign(C.B0, C.B); C.t = 0; C.dur = Math.max(0.12, p.castMax || 0.3);
    readHand(R, R.armL, -1, C.L); readHand(R, R.armR, 1, C.R); C.L.w0 = C.L.w; C.R.w0 = C.R.w;
  }
  C.kind = kind; C.last = p.castT;
  if (p.castT > 0) p.castT -= dt;
  C.t += dt; C.snap = false; C.bladeKey = null;
  const yv = dt > 0 ? clamp(Math.atan2(Math.sin(p.faceYaw - C.wasYaw), Math.cos(p.faceYaw - C.wasYaw)) / dt, -8, 8) : 0; C.wasYaw = p.faceYaw;
  C.yawV += (yv - C.yawV) * Math.min(1, dt * 10);
  if (K) C.two = p.holstered && !K.weapon && !K.one;   // (nothing in his hands: both of them throw it)
  let rightOn = false;
  // THE BLADE CIRCLING HIM: which hands are out keeping it turning, and where it is round him (0 dead ahead, + his right)
  const off = p.offSaber && p.offSaber.node.visible, mine = !p.holstered && !(p.atkT > 0) && !(p.kickT > 0);
  const ringR = mine && p.mainAway && shared.saberProj && shared.saberProj.orbit, ringL = mine && !K && p.offAway && shared.offProj && shared.offProj.orbit;
  if (!K){
    const o = Math.min(1, dt * 11);
    for (const q of BODY) C.B[q] += (0 - C.B[q]) * o;
    const S = CASTS.await.rest;
    if (ringL) guide(C.L, ringL, -1, dt);
    else if (p.mainAway && !p.holstered && !(p.atkT > 0) && !off && !(ringR && p._gait && p._gait.w > 0.3)){
      if (C.L.w < 0.01){ C.L.h.copy(C.L.h0); C.L.e.copy(C.L.e0); }
      C.L.w = 1; C.L.wr *= 1 - o; C.L.h.lerp(_t.fromArray(S.h), o * 0.7); C.L.e.lerp(_t.fromArray(S.e), o * 0.7);
    } else C.L.w = Math.max(0, C.L.w - dt * 7);
  } else if (K.hold){
    C.bladeKey = K.blade || null;
    const k = smooth(clamp(C.t / K.t, 0, 1)), T = K.to;
    for (const q of BODY) C.B[q] = mix(C.B0[q], T[q] || 0, k);
    C.L.h.copy(C.L.h0).lerp(_t.fromArray(T.h), k); C.L.e.copy(C.L.e0).lerp(_t.fromArray(T.e), k); C.L.wr = mix(C.L.wr0, T.wr, k); C.L.w = 1;
    const n = G.gt, sh = (K.shake || 0) / ARM * k, bob = (K.bob || 0) / ARM * k;
    C.L.h.x += Math.sin(n * 47) * sh * 0.6 + Math.sin(n * 1.7) * bob; C.L.h.y += Math.sin(n * 61 + 1) * sh + Math.sin(n * 2.3) * bob; C.L.h.z += Math.sin(n * 53 + 2) * sh * 0.5;
    if (K.kick) { const j = Math.max(0, Math.sin(n * 24)) * K.kick; C.B.lean -= j; C.B.yaw += j * 0.8; }   // the current bucking in his hands
    if (K.sway){ C.L.h.x -= C.yawV * 0.035; C.B.roll += clamp(C.yawV * 0.03, -0.16, 0.16); C.B.lean += Math.sin(n * 2.1) * 0.02; }   // the weight on the end of it dragging behind his turn
  } else {
    const u = clamp(C.t / C.dur, 0, 1);
    keyed(C, K.keys, C.B0, C.L, u, true);
    C.snap = u < (K.keys[Math.min(1, K.keys.length - 1)].u + 0.02);
    if (K.weapon && p.mainAway){ keyed(C, K.weapon.keys, null, C.R, u, false); rightOn = true; }
    if (K.blade) for (const [key, a, b] of K.blade) if (u >= a && u < b) C.bladeKey = key;
  }
  if (C.two){ const S = C.L, D = C.R; D.h.copy(S.h); D.e.copy(S.e); D.wr = S.wr; D.w = S.w; rightOn = true; C.B.yaw *= 0.2; }
  // THE SABER AWAY: his empty hand out for it, and the give as it comes home
  const W = CASTS.await;
  if (C.away && !p.mainAway) C.caught = 0;
  C.away = !!p.mainAway; C.caught += dt;
  if (!rightOn && !p.holstered && !isGunner()){
    const D = C.R, back = C.caught < W.catch.time ? Math.sin(Math.PI * C.caught / W.catch.time) : 0;
    if (ringR){ guide(D, ringR, 1, dt); C.wait = Math.min(1, C.wait + dt / W.t); }
    else if (p.mainAway && !(p.kickT > 0)){
      D.w = 1; const k = Math.min(1, dt * 14);
      D.h.lerp(_t.fromArray(W.h), k); D.e.lerp(_t.fromArray(W.e), k); D.wr += (W.wr - D.wr) * k;
      C.wait = Math.min(1, C.wait + dt / W.t);
    } else { D.w = Math.max(0, D.w - dt * 5.5); C.wait = Math.max(0, C.wait - dt * 6); }
    if (back && !(p.atkT > 0)){ D.h.z = W.h[2] - W.catch.back * back; }
    C.catchYaw = back * W.catch.yaw * -1;
  } else if (!rightOn) C.R.w = Math.max(0, C.R.w - dt * 7);
  else C.catchYaw = 0;
  if (!ringL) C.L.tw *= 1 - Math.min(1, dt * 12);
  if (!ringR) C.R.tw *= 1 - Math.min(1, dt * 12);
  // the hips and feet: only off the ground's push, and less of it on the run
  const g = p._gait ? p._gait.w || 0 : 0, k = p.grounded && !p.flip && !p.slamming && !(p.atkT > 0) ? mix(1, CASTS.run, g) : 0;
  C.legs.sink = C.B.sink * k; C.legs.z = C.B.z * k; C.legs.step = C.B.step * k;
  C.keep = K && k > 0 && p.grounded ? 1 - g : 0;
}
// a hand held out, palm up, for a blade going round him (CASTS.guide), from wherever it was
function guide(H, O, side, dt){
  const T = CASTS.guide, k = Math.min(1, dt * 11), a = O.a - player.faceYaw;
  if (H.w < 0.01){ H.h.copy(H.h0); H.e.copy(H.e0); }
  _t.fromArray(T.h); _t.x += Math.sin(a) * side * T.follow; _t.y += Math.sin(G.gt * 2.1) * T.bob;
  H.w = 1; H.h.lerp(_t, k); H.e.lerp(_t.fromArray(T.e), k); H.wr += (T.wr - H.wr) * k; H.tw += (T.turn - H.tw) * k;
}
// the hips' and feet's share, on top of a cut's own (anim/swing-body.js)
const _b = {};
export function withCast(B){
  const C = player._cast;
  if (!C || !(C.legs.sink || C.legs.z || C.legs.step || C.keep)) return B;
  Object.assign(_b, B); _b.sink += C.legs.sink; _b.z += C.legs.z; _b.step += C.legs.step; _b.keep = Math.max(B.keep, C.keep);
  return _b;
}
// how closed the casting fingers are (0 open, 1 a fist), or null when he isn't casting
export function castGrip(){
  const C = player._cast, K = C && CASTS.kinds[C.kind], g = K && K.grip;
  return g === undefined || g === null ? null : typeof g === 'number' ? g : C.t / C.dur < g[1] ? g[0] : g[2];
}
// the guard the saber hand takes through a cast (an AIR_GUARDS key), or null
export const castBlade = () => { const C = player._cast; return C && C.bladeKey ? { key: C.bladeKey, rate: 5 } : null; };

// how far a power's casting arm tips off level toward the aim (player.aimPitch: + up), kept to what a shoulder can do
const aimLift = () => clamp(player.aimPitch || 0, -0.9, 1.2);

export function layArm(R, A, H, side, tip){
  if (H.w < 0.004) return;
  frame(R); _inv.copy(_q).invert();
  _p.copy(H.h); _p.x *= side; if (tip) _p.applyAxisAngle(X, -tip);
  const far = _p.length(); if (far > 0.985) _p.multiplyScalar(0.985 / far);
  _p.multiplyScalar(ARM).applyQuaternion(_inv).add(A.sh.position);
  _e.copy(H.e); _e.x *= side; _e.applyQuaternion(_inv).normalize();
  _sh.copy(A.sh.quaternion); _el.copy(A.el.quaternion);
  solveArm(A, _p, _e);
  if (H.w < 0.999){ A.sh.quaternion.copy(_sh.slerp(A.sh.quaternion, H.w)); A.el.quaternion.copy(_el.slerp(A.el.quaternion, H.w)); }
  _el.setFromAxisAngle(X, H.wr); if (Math.abs(H.tw) > 1e-3) _el.premultiply(_sh.setFromAxisAngle(Y, H.tw * side));
  A.wr.quaternion.slerp(_el, H.w);
}

export function poseCast(dt, R){
  if (isGunner()) return;
  const C = player._cast; if (!C) return;
  C.free = (C.free ?? 1) + ((player.atkT > 0 ? 0.3 : 1) - (C.free ?? 1)) * Math.min(1, dt * 14);   // (thrown in the middle of a cut: the cut keeps most of the trunk)
  const B = C.B, wy = CASTS.await.yaw * C.wait * (C.kind ? 0 : 1) + (C.catchYaw || 0), yaw = (B.yaw + wy) * C.free, head = -yaw * 0.85;
  if (Math.abs(yaw) + Math.abs(B.lean) + Math.abs(B.roll) + Math.abs(B.head) > 1e-4){
    C.on = { R, lean: B.lean, yaw, roll: B.roll, hx: B.head - B.lean * 0.6, hy: head };
    R.torso.rotation.x += B.lean; R.torso.rotation.y += yaw; R.torso.rotation.z += B.roll; R.head.rotation.x += C.on.hx; R.head.rotation.y += head;   // (the eyes stay on the foe while the shoulders turn under them)
  }
  const K = CASTS.kinds[C.kind], tip = K && K.aim ? aimLift() : 0;
  C.tip = (C.tip || 0) + (tip - (C.tip || 0)) * Math.min(1, dt * 20);
  layArm(R, R.armL, C.L, -1, C.tip);
  if (!player.holstered || C.two || C.R.w > 0) layArm(R, R.armR, C.R, 1, C.two ? C.tip : 0);
  if (C.snap) player._blowPose = true;   // (thrown from where the hand already was: nothing for anim/inertia.js to blend, and it mustn't soften the hit)
}
