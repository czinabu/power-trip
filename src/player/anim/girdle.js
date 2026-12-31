// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SHOULDERS MOVE — a real shoulder is not bolted to the ribs: the blade and collarbone carry it forward and in as the
   arm reaches across the chest, and up as it reaches overhead. The rig's shoulder joint is a child of the chest that the
   poses only ever turn, so an arm reaching for the far hip had nowhere to go but through the chest, or up and over with
   the elbow in the air. This moves the joint itself with the hand, before the arm is solved (anim/ik.js solves from
   wherever the joint stands, so the hand still lands where the pose asked).
     · girdle(arm, hand, dt): called by the saber poses for each arm they solve; `hand` in chest space.
     · girdleRest(R, dt): both shoulders ease home when something else poses the arms (anim/inertia.js).
   The skin's helper joints follow it (model/body.js), and a co-op partner is sent it (net/pose.js). */

import * as THREE from 'three';
import { DIM } from '../model/rig.js';

const ss = THREE.MathUtils.smoothstep;
export const GIRDLE = { fwd: 0.085, in: 0.05, up: 0.05, rate: 26 };   // how far a shoulder goes forward and in (reaching across), and up (reaching overhead) (m); how fast (/s)
const _g = new THREE.Vector3();
const sideOf = A => A.sh.position.x < 0 ? -1 : 1;

// where the shoulder of side s (1 the weapon arm's) stands once it has gone with the hand
export function shoulderFor(s, hand, out){
  const x = hand.x * s, over = 1 - ss(x, -0.3, 0.2), lift = ss(hand.y, 0.3, 0.75);
  return out.set((DIM.shX - GIRDLE.in * over - 0.02 * lift) * s, DIM.shY + GIRDLE.up * lift, GIRDLE.fwd * over);
}
export function girdle(A, hand, dt){
  A.sh.position.lerp(shoulderFor(sideOf(A), hand, _g), 1 - Math.exp(-GIRDLE.rate * dt));
}
export function girdleRest(R, dt){
  for (const A of [R.armL, R.armR]){
    if (!A) continue;
    _g.set(DIM.shX * sideOf(A), DIM.shY, 0);
    if (A.sh.position.distanceToSquared(_g) < 1e-8) A.sh.position.copy(_g);
    else A.sh.position.lerp(_g, 1 - Math.exp(-GIRDLE.rate * 0.6 * dt));
  }
}
