// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A FREE ARM KEEPS OUT OF THE BODY. The guard and the swings solve their arms round the trunk (anim/ik.js solveArmClear), but an
   arm that is only carried along (a tuck in a roll, a stride, a hand let hang) had nothing to stop it at the thighs, the hips
   or the chest. Once the whole pose is done, a forearm or hand that has sunk into one of the body's solids
   (model/bodyshape.js) is swung out about its shoulder, just far enough, eased in and out so nothing snaps. An arm with work
   to do is left alone: one on a hilt or a gun, or in a blow, a block or a cast, is where the pose wants it. */

import * as THREE from 'three';
import { player, isGunner, G } from '../../state.js';
import { saberPose } from './saber.js';

const AGAINST = ['chest', 'ribs', 'waist', 'hips', 'thighL', 'thighR'];
const FLESH = 0.7, MOST = 0.6, RATE = 16, AT = [0.35, 0.6, 0.85, 1.1, 1.3];   // how much of the forearm's own thickness counts, the most it is swung (rad), how fast (/s), and where along it (past 1: the hand)
const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _W = new THREE.Vector3(), _q = new THREE.Vector3(), _a = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _best = new THREE.Vector3(), _bn = new THREE.Vector3(), _v = new THREE.Vector3();
const _m = new THREE.Matrix4(), _r = new THREE.Quaternion(), _k = new THREE.Quaternion(), _I = new THREE.Quaternion();
const held = new WeakMap();   // the swing each arm carries, in its shoulder's parent's frame, and what the joint was before it

function freeArm(s){
  const p = player;
  if (G.cutscene || p.pose || p.downed || p.atkT > 0 || p.meleeT > 0 || p.castT > 0 || p.palmT > 0 || p.judgeT > 0 || p.blockHeld || p.slamming || p.ride || p._touch > 0 || p._touchL > 0 || p._kneel > 0 || p._haul > 0) return false;
  if (isGunner()) return false;   // (both his hands are on his guns)
  if (p.holstered) return true;
  return s === 'L' && saberPose.two < 0.05 && !p.offSaber?.node.visible;
}
/* before the pose is worked out: the arms back as the pose left them */
export function armClearOff(R){
  for (const A of [R.armL, R.armR]){ const H = held.get(A); if (H && H.on){ A.sh.quaternion.copy(H.was); H.on = false; } }
}
export function armClear(R, dt){
  const solids = player.solids && player.solids[G.hero]; if (!solids) return;
  let fresh = false;
  for (const s of ['L', 'R']){
    const A = R['arm' + s], L = solids['fore' + s]; if (!L) continue;
    let H = held.get(A); if (!H) held.set(A, H = { k: new THREE.Quaternion(), was: new THREE.Quaternion(), on: false });
    const free = freeArm(s), still = 1 - Math.abs(H.k.w) < 1e-7;
    if (!free && still) continue;
    if (!fresh){ player.vis.updateWorldMatrix(true, true); fresh = true; }
    _k.identity();
    if (free) wayOut(A, L, solids);
    H.k.slerp(_k, 1 - Math.exp(-RATE * dt));
    if (1 - Math.abs(H.k.w) < 1e-7) continue;
    H.was.copy(A.sh.quaternion); H.on = true;
    A.sh.quaternion.premultiply(H.k);
  }
}
/* the turn about the shoulder that takes the forearm and hand clear, into _k (worked in the chest's frame, where the arm hangs) */
function wayOut(A, L, solids){
  _m.copy(A.sh.parent.matrixWorld).invert();
  const local = (o, out) => out.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_m);
  local(A.sh, _S); local(A.el, _E); local(A.wr, _W);
  for (let it = 0; it < 4; it++){
    let deep = 0.004;
    for (const name of AGAINST){
      const C = solids[name]; if (!C) continue;
      local(C[0], _a); local(C[1], _d).sub(_a); const len = Math.max(1e-6, _d.lengthSq());
      for (const t of AT){
        _q.copy(_E).lerp(_W, t);
        const u = Math.max(0, Math.min(1, _v.copy(_q).sub(_a).dot(_d) / len));
        _n.copy(_q).sub(_a).addScaledVector(_d, -u); const d = _n.length(), into = C[2] + (C[3] - C[2]) * u + L[3] * FLESH - d;
        if (into > deep && d > 1e-5){ deep = into; _best.copy(_q); _bn.copy(_n).divideScalar(d); }
      }
    }
    if (deep <= 0.004) break;
    _q.copy(_best).sub(_S); _v.copy(_q).cross(_bn); const arm = _v.length(); if (arm < 0.05) break;   // (straight along the arm: no swing takes it out)
    _r.setFromAxisAngle(_v.divideScalar(arm), Math.min(0.35, deep / arm));
    _k.premultiply(_r); _E.sub(_S).applyQuaternion(_r).add(_S); _W.sub(_S).applyQuaternion(_r).add(_S);
  }
  const turn = 2 * Math.acos(Math.min(1, Math.abs(_k.w)));
  if (turn > MOST) _k.slerp(_I, 1 - MOST / turn);
}
