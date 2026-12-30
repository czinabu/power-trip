// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A FOE'S ARM GOES ROUND ITS OWN BODY — a cut that starts from the far side carries the sword hand across the chest, and the free hand
   follows the hilt the other way. The poses only say where the hand is and which way the elbow would like to point, and for a hand
   that far across, that elbow lies in the ribs: the arm went through the body. Here the elbow swings out to the front, only as far as
   it takes, and a hand that would still be in the chest is held out in front of it. (The heroes' own is player/anim/ik.js solveArmClear.)
   It is asked anew each frame, and swings out no faster than an arm does (`ease`).
   Everything is in the chest's space: its own middle, + x the weapon side, + z the way it faces. */

import * as THREE from 'three';
import { TRUNK } from '../data/foe-trunk.js';
import { reachPose } from './mesh.js';
import { G } from '../state.js';

const UPPER = 0.41, FORE = 0.38, DOWN = new THREE.Vector3(0, -1, 0);
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const D = v(), U = v(), E = v(), S = v(), W = v(), F = v(), P0 = v(), T0 = v(), HP = v(), HT = v(), Q = q(), A = q(), B = q(), out = { b: 0 }, B3 = { x: 0, z: 0 };
const smooth = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// half its width and how far its front stands out at height y (m over the waist), a limb's thickness on; `wide`: this one's build
function trunk(y, wide, pad){
  const K = TRUNK.at; if (y < K[0][0] || y > K[K.length - 1][0]) return null;
  let i = 1; while (i < K.length - 1 && y > K[i][0]) i++;
  const a = K[i - 1], b = K[i], t = (y - a[0]) / (b[0] - a[0]);
  B3.x = (a[1] + (b[1] - a[1]) * t) * wide + pad; B3.z = (a[2] + (b[2] - a[2]) * t) * (1 + (wide - 1) * TRUNK.deep) + pad;
  return B3;
}
// how far in a point is (m, 0 outside it)
function within(p, wide, pad){
  const K = trunk(p.y, wide, pad); if (!K) return 0;
  const k = Math.pow(Math.pow(Math.abs(p.x) / K.x, TRUNK.square) + Math.pow(Math.abs(p.z) / K.z, TRUNK.square), 1 / TRUNK.square);
  return k < 1 ? (1 - k) * K.z : 0;
}
// where the elbow is, for a hand on T and an elbow that points along `pole` (enemies/mesh.js reachPose's own triangle)
function elbow(sp, T, pole, to){
  D.subVectors(T, sp); const d = Math.min(Math.max(D.length(), 0.08), UPPER + FORE - 0.01); D.normalize();
  const c = Math.min(1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d));
  U.copy(pole).addScaledVector(D, -pole.dot(D)); if (U.lengthSq() < 1e-6) U.set(0, 0, 1).addScaledVector(D, -D.z); U.normalize();
  return to.copy(sp).addScaledVector(D, UPPER * c).addScaledVector(U, UPPER * Math.sqrt(Math.max(0, 1 - c * c)));
}
function depth(sp, T, pole, wide){
  elbow(sp, T, pole, E); let w = 0;
  for (let i = 0; i <= 4; i++) w = Math.max(w, within(S.lerpVectors(sp, E, TRUNK.from + (1 - TRUNK.from) * i / 4), wide, TRUNK.arm));
  for (let i = 1; i <= 6; i++) w = Math.max(w, within(S.lerpVectors(E, T, i / 6), wide, TRUNK.arm));
  return w;
}
/* the elbow's own way and the way out to the front, both square to the arm's line (an elbow only goes round that). An arm that reaches
   straight ahead has no front to it: there the way out is to its own side */
function ways(sp, T, pole){
  const s = Math.sign(sp.x); D.subVectors(T, sp).normalize();
  P0.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
  F.set(s * TRUNK.elbow[0], TRUNK.elbow[1], TRUNK.elbow[2]).normalize(); F.addScaledVector(D, -F.dot(D));
  const short = Math.max(0, 0.6 - F.length()); W.set(s, -0.5, 0); F.addScaledVector(W.addScaledVector(D, -W.dot(D)), short).normalize();
}
const toward = (k, to) => to.copy(P0).multiplyScalar(1 - k).addScaledVector(F, k).normalize();
/* how far an answer has got: the elbow (0..1 of the way round) and the hand (m out), each going no faster than TRUNK.rate. However often
   one frame asks, it sets off from where the last frame left it */
export const memory = () => ({ at: -9, dt: 0, k: 0, z: 0, k0: 0, z0: 0 });
function ease(M, k, z){
  if (M.at !== G.gt){ M.dt = G.gt - M.at; M.at = G.gt; M.k0 = M.k; M.z0 = M.z; }
  if (M.dt < 0 || M.dt > 0.2){ M.k = k; M.z = z; return; }   // (not asked lately: it starts right)
  const a = TRUNK.rate[0] * M.dt, b = TRUNK.rate[1] * M.dt;
  M.k = M.k0 + Math.min(a, Math.max(-a, k - M.k0)); M.z = M.z0 + Math.min(b, Math.max(-b, z - M.z0));
}
/* the hand `T` and the elbow's `pole` of the arm from the shoulder at `sp`, moved until the arm is clear. `hold`: the hand stays where it
   is (it has hold of something) · `M`: its memory(). true: something moved */
export function clearArm(sp, T, pole, hold, M){
  const wide = Math.abs(sp.x) / TRUNK.shoulder; const z0 = T.z; let k = 0;
  if (!hold){   // the wrist, out in front of it (one behind its back is where it was meant to be)
    const K = trunk(T.y, wide, TRUNK.arm), x = K && Math.abs(T.x) / K.x;
    if (K && x < 1){ const z = K.z * Math.pow(1 - Math.pow(x, TRUNK.square), 1 / TRUNK.square), w = smooth(T.z, -K.z, -K.z + 0.1); if (T.z < z) T.z += (z - T.z) * w; }
  }
  ways(sp, T, pole);
  if (depth(sp, T, P0, wide) > TRUNK.graze){
    let best = 9, prev = 0, hit = false; k = 1;
    for (let i = 1; i <= 8; i++){
      const w = depth(sp, T, toward(i / 8, W), wide);
      if (w <= TRUNK.graze){ let a = prev, b = i / 8; for (let j = 0; j < 5; j++){ const m = (a + b) / 2; if (depth(sp, T, toward(m, W), wide) <= TRUNK.graze) b = m; else a = m; } k = b; hit = true; break; }
      if (w < best - 1e-4){ best = w; k = i / 8; } prev = i / 8;
    }
    if (!hit && !hold) T.z += Math.min(TRUNK.reach, best - TRUNK.graze);
  }
  k *= smooth(z0, -0.22, -0.08);   // (a hand held up behind it, a fencer's, has its elbow behind it too)
  ease(M, k, T.z - z0); T.z = z0 + M.z;
  if (M.k > 0) pole.copy(toward(M.k, W));
  return M.k > 0 || M.z > 0;
}
// how deep (m) an arm from `sp` to a hand on T goes at the least, its elbow pointing along `pole` or brought round to the front
export function leastDeep(sp, T, pole){
  const wide = Math.abs(sp.x) / TRUNK.shoulder; let w = 9;
  ways(sp, T, pole);
  for (let i = 0; i <= 4 && w > 0; i++) w = Math.min(w, depth(sp, T, toward(i / 4, W), wide));
  return w;
}
// the turn of an arm (reachPose's `twist`) that sends its elbow the way `pole` points
export function twistOf(sp, T, pole){
  Q.setFromUnitVectors(DOWN, D.subVectors(T, sp).normalize()).invert(); U.copy(pole).applyQuaternion(Q);
  return Math.atan2(-U.x, -U.z);
}

/* AN ARM AS IT STANDS, brought clear `k` of the way: whatever laid it there (a held guard, a blend from one pose to the next, a hand
   following a hilt). `held`: what is in the hand keeps pointing the way it did */
function settle(arm, el, held, k, hold, M){
  const sp = arm.position;
  E.set(0, -UPPER, 0).applyQuaternion(arm.quaternion);
  HT.set(0, -FORE, 0).applyQuaternion(el.quaternion).applyQuaternion(arm.quaternion).add(E).add(sp); T0.copy(HT);
  HP.set(0, 0, -1).applyQuaternion(arm.quaternion);   // (the way its elbow is folded, which a straight arm has too)
  D.subVectors(HT, sp).normalize(); HP.addScaledVector(D, -HP.dot(D)).normalize();
  if (!clearArm(sp, HT, HP, hold, M)) return false;
  A.copy(arm.quaternion).multiply(el.quaternion);
  HT.lerpVectors(T0, HT, k);
  reachPose(sp, HT, twistOf(sp, HT, HP), out, B);
  arm.quaternion.slerp(B, k); el.rotation.x += (-out.b - el.rotation.x) * k;
  if (held){
    B.identity(); for (let p = held.parent; p && p !== el; p = p.parent) B.premultiply(p.quaternion);
    A.multiply(B); B.premultiply(el.quaternion).premultiply(arm.quaternion).invert();
    held.quaternion.premultiply(B.multiply(A));
  }
  return true;
}
/* how much of it is on: all of it in a fight, from the wind-up until its guard is back up (the way home is an arm's longest way across
   its body), eased in and out. At rest its arms hang as they were posed */
export function fighting(e, on, dt){
  const want = (on || e.state === 'windup' || e.state === 'strike' || e.state === 'recover') && !e.dead && e.state !== 'lock' ? 1 : 0;
  e.clearK = (e.clearK || 0) + (want - (e.clearK || 0)) * (1 - Math.exp(-TRUNK.onset * dt)); if (e.clearK < 0.002) e.clearK = 0; else if (e.clearK > 0.98) e.clearK = 1;
  return e.clearK;
}
const whole = (u, arm, el) => arm && el && arm.parent === u.chest && !arm.userData.cut && el.parent === arm;
const inHand = (n, el) => { for (let p = n && n.parent; p; p = p.parent) if (p === el) return true; return false; };
// the weapon arm, `k` of the way (enemies/upper.js, once its cut or its guard is on). It comes off again before anything eases from it
export function clearSword(u, k){
  const arm = u.weaponArm, el = u['fore:weaponArm']; if (!(k > 0) || u.staff || !whole(u, arm, el)) return;
  const n = u.saber || u.wrist; if (!n) return;   // (a blade on the forearm points where the arm does)
  const held = inHand(n, el) ? n : null, L = u.armClear || (u.armClear = { on: false, was: [new THREE.Euler(), new THREE.Euler(), new THREE.Euler()], put: q(), held: null, M: memory() });
  if (L.on) liftSword(u);
  L.was[0].copy(arm.rotation); L.was[1].copy(el.rotation); if (held) L.was[2].copy(held.rotation);   // (as angles: the AI eases them one by one)
  if (settle(arm, el, held, k, false, L.M)){ L.on = true; L.held = held; L.put.copy(arm.quaternion); }
}
export function liftSword(u){
  const L = u && u.armClear; if (!L || !L.on) return; L.on = false;
  const arm = u.weaponArm, el = u['fore:weaponArm']; if (!whole(u, arm, el) || Math.abs(L.put.dot(arm.quaternion)) < 0.9999999) return;   // (something has moved it since: it leaves from there)
  arm.rotation.copy(L.was[0]); el.rotation.copy(L.was[1]); if (L.held) L.held.rotation.copy(L.was[2]);
}
// the free arm (it is set afresh every frame). `hold`: it has the hilt
export const clearFree = (u, arm, el, k, hold) => k > 0 && settle(arm, el, null, k, hold, u.freeClear || (u.freeClear = memory()));
