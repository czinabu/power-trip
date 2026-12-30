// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HOLD — how the arms carry a cut. A cut is drawn as a hilt's path and a blade's (data/poses.js); left to themselves the arms
   chase the hilt wherever that goes: out past the far hip the sword arm went dead straight with the blade in one line with
   it, and the second hand, out of reach, let go in the middle of the stroke. Here the arms have a say:
     · holdIn     every frame: the hilt is kept where BOTH hands that are on it reach it with their elbows bent (HOLD.far:
                  long at the strike, folded before and after it), so a hold taken for a cut is kept for the whole of it.
     · holdPoles  once a cut: which way each elbow hangs at the chamber, the strike and the follow-through. Of all the elbows that
                  reach the hilt it takes the one that hangs lowest and still leaves the wrist a turn it can make: a hilt lies
                  across the palm, so the blade can stand from about 40 to 110 degrees off the forearm (WRIST), never on along it.
   Chest space, as the poses are. */

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { bodyCost } from './ik.js';

const V = () => new THREE.Vector3(), clamp = THREE.MathUtils.clamp;
export const HOLD = {
  far: { load: 0.6, strike: 0.672, out: 0.625 },   // m from shoulder to wrist, at most: at the chamber, the strike and after it (0.695 is an arm dead straight)
  off: 0.02,          // …and how much further the second hand's arm may go
  near: 0.33,         // m: the least (folded further, the arm is shut)
  passes: 5,
};
const HAND = 0.138, GRIP = 0.15;   // m from the wrist to the middle of the fist; from the sword hand down the hilt to the second one
const _w = V(), _g = V(), _v = V();
/* the hilt `h` (blade `d`) brought to where the arms hold it. SR, SL: the shoulders · oR, oL: each fist from its wrist (chest
   space) · far: the most of HOLD.far this moment · two: how much of the second hand is on it (0..1) */
export function holdIn(h, d, two, SR, SL, oR, oL, far){
  for (let i = 0; i < HOLD.passes; i++){
    let moved = 0;
    _w.copy(h).sub(oR).sub(SR);
    const r = _w.length(), m = far;
    if (r > m){ h.addScaledVector(_w, (m - r) / r); moved = r - m; }
    if (two > 0.01){
      _w.copy(h).addScaledVector(d, -GRIP).sub(oL).sub(SL);
      const l = _w.length(), n = far + HOLD.off;
      if (l > n){ h.addScaledVector(_w, (n - l) / l * two); moved = Math.max(moved, l - n); }
    }
    if (moved < 1e-3) break;
  }
  return h;
}

/* --- the elbows --- */
const DEG = Math.PI / 180;
const WRIST = { sword: [42 * DEG, 108 * DEG], second: [36 * DEG, 122 * DEG], soft: 14 * DEG, rest: 76 * DEG, side: 34 * DEG };
const LOOK = { wrist: 1, hang: 1, ease: 25 * DEG, give: 32 * DEG, body: 26, up: 42, keep: 0.25 };
const HANG = V().set(0.55, -0.8, -0.25).normalize(), _n0 = V();   // the way an elbow hangs by itself: down, a little out and back
const _dn = V(), _u = V(), _x = V(), _C = V(), _E = V(), _f = V(), _hd = V(), _W = V(), _best = V();
// the hand's own line, for a forearm along `f` holding a blade along `d`: the wrist bends in their plane as far as it can to lie square to it
function handLine(f, d, out){
  const a = Math.acos(clamp(f.dot(d), -1, 1)), turn = clamp(a - WRIST.rest, -WRIST.side, WRIST.side);
  out.copy(d).addScaledVector(f, -f.dot(d));
  if (out.lengthSq() < 1e-8) return out.copy(f);
  out.normalize();
  return out.multiplyScalar(Math.sin(turn)).addScaledVector(f, Math.cos(turn));
}
/* the elbow for shoulder S (side s: 1 the sword arm, -1 the other), fist on `h`, blade along `d`; `was`: the last key's elbow direction.
   Writes the way the elbow points off the arm's line (a pole for ik.js solveArm) into `out` and returns what the wrist is left short (rad) */
export function bestPole(S, s, h, d, out, was = null){
  const a = DIM.upper, b = DIM.fore; let lo = Infinity, short = 0;
  for (let i = 0; i < 36; i++){
    const q = i * Math.PI / 18;
    _hd.subVectors(h, S).normalize();
    let ok = true, wr = 0;
    for (let k = 0; k < 3; k++){
      _W.copy(h).addScaledVector(_hd, -HAND);
      _dn.subVectors(_W, S); const dist = clamp(_dn.length(), 0.08, a + b - 0.004); _dn.normalize();
      const ca = clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1), r = a * Math.sqrt(1 - ca * ca);
      _u.set(0, -1, 0).addScaledVector(_dn, _dn.y); if (_u.lengthSq() < 1e-6) _u.set(0, 0, -1).addScaledVector(_dn, _dn.z); _u.normalize();
      _x.crossVectors(_dn, _u);
      _u.multiplyScalar(Math.cos(q)).addScaledVector(_x, Math.sin(q));
      _E.copy(S).addScaledVector(_dn, a * ca).addScaledVector(_u, r);
      _f.copy(S).addScaledVector(_dn, dist).sub(_E).normalize();
      handLine(_f, d, _hd);
    }
    const L = s > 0 ? WRIST.sword : WRIST.second, ang = Math.acos(clamp(_f.dot(d), -1, 1)), miss = Math.max(0, L[0] - ang, ang - L[1]);
    const T = _v.copy(_E).addScaledVector(_f, b);
    let c = LOOK.wrist * (miss / WRIST.soft) ** 2;
    _n0.set(HANG.x * s, HANG.y, HANG.z).addScaledVector(_dn, -(HANG.x * s * _dn.x + HANG.y * _dn.y + HANG.z * _dn.z)).normalize();
    c += LOOK.hang * (Math.max(0, Math.acos(clamp(_u.dot(_n0), -1, 1)) - LOOK.ease) / LOOK.give) ** 2;   // hangs
    c += LOOK.up * Math.max(0, _E.y - Math.max(S.y + 0.02, T.y - 0.04));              // never over both its shoulder and its wrist
    _g.copy(_E); c += LOOK.body * bodyCost(_g, 0.05); _g.lerpVectors(_E, T, 0.5); c += LOOK.body * bodyCost(_g, 0.045); _g.lerpVectors(S, _E, 0.65); c += LOOK.body * bodyCost(_g, 0.05); c += LOOK.body * bodyCost(T, 0.035);
    if (was) c += LOOK.keep * (1 - _u.dot(was));
    if (c < lo){ lo = c; short = miss; _best.copy(_u); bestPole.cost = c; bestPole.bend = ang; bestPole.elbow = (bestPole.elbow || V()).copy(_E); bestPole.wrist = (bestPole.wrist || V()).copy(T); }
  }
  out.copy(_best);
  return short;
}
