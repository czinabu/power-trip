// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A HAND ON SOMETHING — player.touch = { at } puts his right hand to a point in the world (a gate he is knocking on:
   game/trail-marks.js), and null lets it down; { left } his other hand to one of its own (something held in both), { look }
   his eyes on one, { lean } how far he leans into it (rad), and { elbow } how far out his elbows go (0: straight down, 1: well
   out). Laid over whatever the body was doing, after everything else
   has posed it (player/animation.js), eased both ways, for any hero, on his feet or on one knee. His hands have to be empty for
   it (game/held.js). */

import * as THREE from 'three';
import { player } from '../../state.js';
import { solveArm } from './ik.js';
import { headTo } from './kneel.js';

export const TOUCH = { up: 7, down: 4, lean: 0.07 };   // per second: how fast the hand goes up, and comes down · the trunk's lean into it (rad)
const _at = new THREE.Vector3(), _left = new THREE.Vector3(), _eye = new THREE.Vector3(), _p = new THREE.Vector3(), _pole = new THREE.Vector3(), _qs = new THREE.Quaternion(), _qe = new THREE.Quaternion();
const ease = (k) => k * k * (3 - 2 * k), step = (cur, on, dt) => on ? Math.min(1, (cur || 0) + dt * TOUCH.up) : Math.max(0, (cur || 0) - dt * TOUCH.down);
let lean = 0, elbow = 1;

// (any figure's hand, to a point in the world: also game/dock.js, game/dawn.js. out: how far out the elbow goes)
export function handTo(R, side, at, s = 1, out = 0.5){ const was = elbow; elbow = out; put(R, side > 0 ? R.armR : R.armL, side, at, s); elbow = was; }
function put(R, A, side, at, s){
  R.chest.updateWorldMatrix(true, false); R.chest.worldToLocal(_p.copy(at)); _qs.copy(A.sh.quaternion); _qe.copy(A.el.quaternion);
  solveArm(A, _p, _pole.set(side * 0.8 * elbow, -0.7, 0));
  A.sh.quaternion.slerpQuaternions(_qs, A.sh.quaternion.clone(), s); A.el.quaternion.slerpQuaternions(_qe, A.el.quaternion.clone(), s);
  A.wr.rotation.x *= 1 - s; A.wr.rotation.y *= 1 - s; A.wr.rotation.z *= 1 - s;
}
export function touchPose(dt, R){
  const T = player.touch, k = player._touch = step(player._touch, !!(T && T.at), dt), l = player._touchL = step(player._touchL, !!(T && T.left), dt), e = player._touchE = step(player._touchE, !!(T && T.look), dt * 0.6);
  if (k <= 0 && l <= 0 && e <= 0) return;
  if (T){ if (T.at) _at.copy(T.at); if (T.left) _left.copy(T.left); if (T.look) _eye.copy(T.look); lean = T.lean ?? TOUCH.lean; elbow = T.elbow ?? 1; }
  R.torso.rotation.x += lean * ease(Math.max(k, l));
  if (k > 0) put(R, R.armR, 1, _at, ease(k));
  if (l > 0) put(R, R.armL, -1, _left, ease(l));
  if (e > 0) headTo(R, _eye, ease(e));
}
