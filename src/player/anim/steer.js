// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STEERING A CUT (anim/saber.js steerCut): how far the hilt moves and the blade turns, in chest space, for a cut's strike key
// to run through a point.

import * as THREE from 'three';
import { cutHand, cutBlade } from './cut-curve.js';

const MOST = 0.6;                       // m: the furthest a cut is brought over
const SHARE = { regular: 0.45, reverse: 0.75, rail: 0.45 };   // how much of it the hilt does (a reversed blade stands square off the forearm: the fist has to climb)
const TIP = 0.9;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Vector3();
const tipAt = (A, leg, t, out) => { const [, S, F] = A.keys, a = leg === 1 ? A.load : S, b = leg === 1 ? S : F; cutHand(A.curve, a, b, leg, t, out); cutBlade(A.curve, a, b, leg, t, _w); return out.addScaledVector(_w, TIP); };

export function steerSolve(A, P, reverse, out, most){
  out = out || { hand: new THREE.Vector3(), turn: new THREE.Quaternion() };
  const S = A.keys[1];
  out.hand.set(0, 0, 0); out.turn.identity();
  const s = _e.subVectors(P, S.hand).dot(S.blade);
  if (s < 0.3) return out;              // beside or behind the hilt: nothing a turn of the blade could reach
  _e.addScaledVector(S.blade, -s);      // straight across from the blade's line to the point
  // which way the tip is going as it strikes; what lies along that is only a matter of when, so it is left alone
  _v.subVectors(tipAt(A, 2, 0.12, _b), tipAt(A, 1, 0.88, _a)); _v.addScaledVector(S.blade, -_v.dot(S.blade));
  // (a finisher's, `most`: the blade is to be IN him on the strike's own frame, so that counts too)
  if (!most && _v.lengthSq() > 1e-4){ _v.normalize(); _e.addScaledVector(_v, -_e.dot(_v)); }
  _e.clampLength(0, most || MOST);
  out.hand.copy(_e).multiplyScalar(most ? SHARE.rail : reverse ? SHARE.reverse : SHARE.regular);
  _q.copy(S.hand).addScaledVector(S.blade, s).add(_e).sub(S.hand).sub(out.hand).normalize();
  out.turn.setFromUnitVectors(S.blade, _q);
  return out;
}
