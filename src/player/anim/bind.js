// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HERO'S HANDS IN A BIND WITH TWO BLADES IN IT (data/binds.js): both Jar'Kai sabers closed on the foe's, or his one held up
// between a foe's two. Written into the catch that anim/saber.js deflectPose holds through a saber lock, every frame, onto the very
// points the foe's blades are laid on (enemies/bind.js).

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { fistFor } from '../../enemies/bind.js';

const REACH = DIM.upper + DIM.fore - 0.03, NEAR = 0.3;
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Vector3(), _f = new THREE.Vector3();
/* P: the pose (hand, blade, pole, twist, lean, off: chest space, player/anim/saber.js). d: the catch: d.bind is his hold (data/binds.js) and
   d.spots where its fists are and the blades meet (enemies/bind.js bindPoints); two: both his hands are on the one hilt */
export function bindHands(R, P, d, two){
  const B = d.bind, S = d.spots, ch = R.chest;
  if (!P.bound){ P.bound = true; P.pole = P.pole.clone(); P.off = null; }   // (his own from here on, not the cover's it began as)
  P.twist = B.twist; P.lean = B.lean;
  ch.parent.updateWorldMatrix(true, false);
  _e.copy(ch.rotation); _e.y = B.twist; _q.setFromEuler(_e).invert();   // (the chest as this pose will have it)
  _m.copy(ch.parent.matrixWorld).invert();
  const into = (v, out) => out.copy(v).applyMatrix4(_m).sub(ch.position).applyQuaternion(_q);
  const put = (A, at, fist, sh, hand, blade, pole) => { fistFor(sh, REACH, into(at, _c), into(fist, _f), NEAR, hand, blade); pole.fromArray(A[1]).normalize(); };
  put(B.main, S.at, S.hero, R.armR.sh.position, P.hand, P.blade, P.pole);
  const A = B.off || !two && B.free; if (!A) return;
  const O = P.off || (P.off = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3() });
  if (B.off) put(A, S.off, S.heroOff, R.armL.sh.position, O.hand, O.blade, O.pole);
  else { into(S.heroOff, O.hand); O.pole.fromArray(A[1]).normalize(); }   // (a free hand)
}
