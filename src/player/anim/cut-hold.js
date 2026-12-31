// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HOLD — a cut is drawn as a hilt's path and a blade's (data/poses.js); left to themselves the arms chase the hilt wherever that
   goes: out past the far hip the sword arm went dead straight with the blade in one line with it, and the second hand, out of
   reach, let go in the middle of the stroke. Here the hilt is kept, every frame, where BOTH hands that are on it reach it with their
   elbows bent (HOLD.far: long at the strike, folded before and after it), so a hold taken for a cut is kept for the whole of
   it. (Where each elbow goes is anim/arm-plan.js.) Chest space, as the poses are. */

import * as THREE from 'three';

export const HOLD = {
  far: { load: 0.6, strike: 0.672, out: 0.625 },   // m from shoulder to wrist, at most: at the chamber, the strike and after it (0.695 is an arm dead straight)
  off: 0.02,          // …and how much further the second hand's arm may go
  near: 0.33,         // m: the least (folded further, the arm is shut)
  passes: 5,
};
const _w = new THREE.Vector3(), _one = new THREE.Vector3();
// `h` brought to no more than `far` from the shoulder to the wrist; how much it was out
function reachIn(h, S, o, far){
  const r = _w.copy(h).sub(o).sub(S).length();
  if (r > far) h.addScaledVector(_w, (far - r) / r);
  return Math.max(0, r - far);
}
/* the hilt `h` (blade `d`) brought to where the arms hold it. SR, SL: the shoulders · oR, oL: each fist from its wrist (chest
   space) · far: the most of HOLD.far this moment · two: how much of the second hand is on it (0..1), `down` the hilt from the first (m).
   While the second hand is on its way onto it the hilt is as far on its way to where both hold it (asked to be there at once, it leapt) */
export function holdIn(h, d, two, SR, SL, oR, oL, far, down){
  if (two < 1) reachIn(_one.copy(h), SR, oR, far);
  if (two <= 0.01) return h.copy(_one);
  for (let i = 0; i < HOLD.passes; i++){
    const r = reachIn(h, SR, oR, far);
    h.addScaledVector(d, -down); const l = reachIn(h, SL, oL, far + HOLD.off); h.addScaledVector(d, down);
    if (Math.max(r, l) < 1e-3) break;
  }
  return two < 1 ? h.lerp(_one, 1 - two) : h;
}
