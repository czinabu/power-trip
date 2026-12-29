// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A cut's chamber laid back behind the head (data/windups.js BEHIND): the key it winds up to, the rest of the cut untouched.

import * as THREE from 'three';
import { BEHIND } from '../../data/windups.js';
import { slerpDir } from './ik.js';

const _to = new THREE.Vector3();
/* `keys`: chamber, strike, follow-through · `ang`: the clock angle it comes from (data/stances.js CUT_ANGLE). Returns the
   same keys when this cut doesn't load up there. */
export function behindHead(keys, form, grip, ang, h){
  const D = BEHIND.depth[form], G = BEHIND[grip];
  if (!D || !G || ang == null || ang > 180) return keys;
  const over = Math.abs(ang - 90) < 20;
  if (h === 'low' && !over) return keys;
  const C = keys[0], side = over ? 1 : ang < 90 ? 1 : -1, at = over ? 'over' : side > 0 ? 'near' : 'far', P = G[at], depth = D[at] ?? D;
  if (!depth) return keys;
  const hand = C.hand.clone();
  hand.y += Math.max(0, P.up - hand.y) * depth;
  hand.x += side * Math.max(0, P.out - hand.x * side) * depth;
  const blade = slerpDir(C.blade.clone().normalize(), _to.set(...P.blade).normalize(), depth, new THREE.Vector3());
  // …and out of there the blade comes round by the side it was asked for (anim/cut-curve.js)
  const a = ang * Math.PI / 180, via = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
  return [{ ...C, hand, blade, via }, keys[1], keys[2]];
}
