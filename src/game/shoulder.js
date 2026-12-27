// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A HAND ON A SHOULDER: what the ARC trooper's story keeps coming back to (data/midnight.js says what it means: in a stack, the
// man behind has his hand on the man in front, and "go when you feel my hand"). Whoever is on set can do it to whoever else is:
//
//   shoulderOf(who, side, out)   the top of somebody's shoulder in the world. who: 'you', or a body (a squadmate's or a figure's group). side: -1 left, 1 right
//   reachFor(g, side, at, k)     a trooper-model body's hand to a point in the world, k 0 → where it was, 1 → on it. Call it after the body has been
//                                posed for the frame (a scene's step is); his other hand keeps the rifle. k 0 lets go
//   youReach(at, o)              the hero's own hand (player.touch: player/anim/touch.js), or null to let it down

import * as THREE from 'three';
import { player } from '../state.js';
import { reachPose } from '../enemies/mesh.js';

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), out = { b: 0 }, REST = new WeakMap();
const armOf = (u, side) => { const n = side < 0 ? (u['arm:L'] ? 'arm:L' : 'offArm') : u['arm:R'] ? 'arm:R' : u.offArmR ? 'offArmR' : 'weaponArm'; const el = u['fore:' + n] || side < 0 && u.elbowOff; return u[n] && el ? [u[n], el] : null; };   // (elbowOff: a duellist's free arm)
const OVER = 0.13;   // m from the joint up to the top of the plate on it

export function shoulderOf(who, side, to = new THREE.Vector3()){
  if (who === 'you'){ const R = player.rig, A = R && (side < 0 ? R.armL : R.armR); if (!A) return to.copy(player.group.position).setY(player.group.position.y + 1.9); A.sh.updateWorldMatrix(true, false); A.sh.getWorldPosition(to); to.y += OVER; return to; }
  const u = who.userData, a = armOf(u, side), s = who.scale.y || 1;
  if (a){ a[0].updateWorldMatrix(true, false); a[0].getWorldPosition(to); to.y += OVER * s; return to; }
  return who.localToWorld(to.set(0.33 * side, 1.87, 0));
}
export function reachFor(g, side, at, k){
  const a = armOf(g.userData, side); if (!a) return;
  const [sh, el] = a; let r = REST.get(sh);
  if (!r){ if (!(k > 0)) return; REST.set(sh, r = { q: sh.quaternion.clone(), x: el.rotation.x }); }
  sh.quaternion.copy(r.q); el.rotation.x = r.x;
  if (!(k > 0) || !at){ REST.delete(sh); return; }
  sh.parent.updateWorldMatrix(true, false); sh.parent.worldToLocal(_p.copy(at));
  reachPose(sh.position, _p, -0.7 * side, out, _q);
  const e = k * k * (3 - 2 * k); sh.quaternion.slerp(_q, e); el.rotation.x += (-out.b - el.rotation.x) * e;
}
export function youReach(at, o){ player.touch = at || o ? { ...(at ? { at: at.clone() } : {}), lean: 0.05, elbow: 0.35, ...o } : null; }
