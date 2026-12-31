// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The cover a form takes against a cut from a given direction (data/blocks.js), as anim/saber.js deflectPose reads a catch.

import * as THREE from 'three';
import { BLOCK_ANG, COVERS, FORM_BLOCKS, MIRROR_DIR, PAIR_BLOCKS } from '../../data/blocks.js';

const V = a => new THREE.Vector3(...a);
const DEF_POLE = [0.55, -0.8, -0.25], CARRY = 0.1;   // (how far the hands carry a caught blade on, back out the way it came: m)
const DUAL_SETS = { regular: 'up', reverse: 'reverse' };

function cover(F, dir){
  const p = F.own && F.own[dir] || F.hang && F.hang.includes(dir) && COVERS.hang[dir] || COVERS[F.set][dir];
  const hand = V(p.hand), blade = V(p.blade), a = (p.ang ?? BLOCK_ANG[dir]) * Math.PI / 180;
  hand.z *= F.far || 1; hand.y += F.lift || 0; blade.z += F.tip || 0;
  return { hand, blade: blade.normalize(), pole: V(p.pole || DEF_POLE).normalize(), twist: (p.twist || 0) * (F.turn || 1), lean: F.lean || 0,
    ...(p.off ? { one: true, off: { hand: V(p.off.hand), pole: V(p.off.pole).normalize() } } : null),   // (a staff held in one hand: where the free one goes)
    flick: dir === 'T' ? V([0.06, 0.02, 0.04]) : V([Math.cos(a) * CARRY, Math.sin(a) * CARRY * 0.7, 0.04]) };
}
// Jar'Kai's off hand for that cut
function offCover(P, F, dir, offGrip){
  const O = PAIR_BLOCKS[offGrip], own = O[dir];
  if (own) return { hand: V(own.hand), blade: V(own.blade).normalize() };
  if (!PAIR_BLOCKS.lead[dir]) return { hand: V(O.rest.hand), blade: V(O.rest.blade).normalize() };
  const m = cover({ ...F, set: DUAL_SETS[offGrip] }, MIRROR_DIR[dir]);
  m.hand.x *= -1; m.blade.x *= -1;
  return m;
}
const made = {};
/* the cover for a cut from `dir` in this grip and form; `offGrip`: the off hand's own grip when it holds a second saber */
export function blockCover(grip, form, dir, offGrip = null){
  const key = grip + form + dir + (offGrip || '');
  if (made[key]) return made[key];
  const G = FORM_BLOCKS[grip] || FORM_BLOCKS.regular, F = G[form] || G.niman, P = cover(F, dir);
  if (offGrip && F.pair){
    const L = PAIR_BLOCKS.lead[dir];
    P.off = offCover(P, F, dir, offGrip);
    if (L){ P.hand.x += L[0]; P.hand.y += L[1]; P.hand.z -= 0.08; }
  }
  return made[key] = P;
}
