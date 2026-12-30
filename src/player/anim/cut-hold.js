// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HOLD — how the arms carry a cut. A cut is drawn as a hilt's path and a blade's (data/poses.js); left to themselves the arms
   chase the hilt wherever that goes: out past the far hip the sword arm went dead straight with the blade in one line with
   it, and the second hand, out of reach, let go in the middle of the stroke. Here the arms have a say:
     · holdIn     every frame: the hilt is kept where BOTH hands that are on it reach it with their elbows bent (HOLD.far:
                  long at the strike, folded before and after it), so a hold taken for a cut is kept for the whole of it.
     · bestPole   once a cut: which way each elbow hangs at the chamber, the strike and the follow-through. Of all the elbows that
                  reach the hilt it takes the one that hangs lowest and still leaves the wrist a turn it can make (anim/wrist.js).
   Chest space, as the poses are. */

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { saberFistAt, hiltTurn } from '../model/weapons.js';
import { armCost } from './ik.js';
import { WRIST, wristTurn } from './wrist.js';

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
export const LOOK = { wrist: 1, easy: 0.5, hang: 1, ease: 25 * DEG, give: 32 * DEG, body: 60, up: 42, turn: 0.12, way: 3 };
const HANG = V().set(0.55, -0.8, -0.25).normalize(), _n0 = V();   // the way an elbow hangs by itself: down, a little out and back
const _dn = V(), _u = V(), _x = V(), _E = V(), _f = V(), _W = V(), _best = V(), _ix = V(), _iz = V(), _wn = V(), _off = V(), _q = new THREE.Quaternion();
// each hand's fist, and the blade as it lies in that hand, in the wrist's frame (model/weapons.js): the forward grip, the reverse one
const FIST = {}, LIES = {};
for (const s of [1, -1]){
  FIST[s] = V().set(...saberFistAt(s));
  const rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(...hiltTurn(s)));
  LIES[s] = [V().set(0, -1, 0).applyQuaternion(rest), V().set(0, 1, 0).applyQuaternion(rest)];
}
/* the elbow for shoulder S (side s: 1 the sword arm, -1 the other), fist on `h`, blade along `d` (rev: in the reverse grip), kept near the elbow
   direction `was` and the forearm's roll `roll` (null: wherever they lie best), `turn` of the way. Writes the way the elbow points off the
   arm's line (a pole for ik.js solveArm) into `out` and returns the forearm's roll */
export function bestPole(S, s, h, d, out, rev = false, was = null, roll = null, turn = LOOK.turn){
  const a = DIM.upper, b = DIM.fore, g = LIES[s][rev ? 1 : 0], fist = FIST[s]; let lo = Infinity, took = 0;
  for (let i = 0; i < 36; i++){
    const q = i * Math.PI / 18; let wr = 0, ta = 0;
    _off.subVectors(h, S).setLength(HAND);
    for (let k = 0; k < 3; k++){
      _W.copy(h).sub(_off);
      _dn.subVectors(_W, S); const dist = clamp(_dn.length(), 0.08, a + b - 0.004); _dn.normalize();
      const ca = clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1), r = a * Math.sqrt(1 - ca * ca);
      _u.set(0, -1, 0).addScaledVector(_dn, _dn.y); if (_u.lengthSq() < 1e-6) _u.set(0, 0, -1).addScaledVector(_dn, _dn.z); _u.normalize();
      _x.crossVectors(_dn, _u);
      _u.multiplyScalar(Math.cos(q)).addScaledVector(_x, Math.sin(q));
      _E.copy(S).addScaledVector(_dn, a * ca).addScaledVector(_u, r);
      _f.copy(S).addScaledVector(_dn, dist).sub(_E).normalize();
      // the elbow's own frame: the forearm's line, the inside of the elbow, and across
      _iz.subVectors(S, _E); _iz.addScaledVector(_f, -_iz.dot(_f)).normalize(); _ix.crossVectors(_iz, _f);
      wr = wristTurn(g, _wn.set(d.dot(_ix), -d.dot(_f), d.dot(_iz)), roll, _q, turn); ta = wristTurn.roll;
      _wn.copy(fist).applyQuaternion(_q); _off.set(0, 0, 0).addScaledVector(_ix, _wn.x).addScaledVector(_f, -_wn.y).addScaledVector(_iz, _wn.z);
    }
    const T = _v.copy(_E).addScaledVector(_f, b);
    let c = LOOK.wrist * Math.max(0, wr - LOOK.easy) + (roll == null ? 0 : turn * ((ta - roll) / WRIST.roll) ** 2);
    _n0.set(HANG.x * s, HANG.y, HANG.z).addScaledVector(_dn, -(HANG.x * s * _dn.x + HANG.y * _dn.y + HANG.z * _dn.z)).normalize();
    c += LOOK.hang * (Math.max(0, Math.acos(clamp(_u.dot(_n0), -1, 1)) - LOOK.ease) / LOOK.give) ** 2;   // hangs
    c += LOOK.up * Math.max(0, _E.y - Math.max(S.y + 0.02, T.y - 0.04));              // never over both its shoulder and its wrist
    c += LOOK.body * armCost(S, _E, T);                                               // clear of the chest, as the arm is solved
    if (was) c += 2 * turn * (1 - _u.dot(was));
    if (c < lo){
      lo = c; took = ta; _best.copy(_u);
      if (bestPole.log) bestPole.see = { s, cost: c, wrist: wr, roll: wristTurn.roll / DEG, lean: wristTurn.lean / DEG, bend: wristTurn.bend / DEG, off: Math.acos(clamp(_f.dot(d), -1, 1)) / DEG, E: _E.clone(), T: T.clone(), h: h.clone(), d: d.clone(), S: S.clone() };
    }
  }
  if (bestPole.log) bestPole.log.push(bestPole.see);
  out.copy(_best);
  return took;
}
