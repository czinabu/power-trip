// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WRIST IN A CUT — a hand can lay a blade along one line in many ways: it may turn right round the hilt. This takes the one a real
   wrist would: the forearm rolls (thumb up at rest, palm up or palm down at its ends), the hand leans toward the little finger, as it
   does to bring a point forward, a good deal less toward the thumb, and bends a little to the palm or the back. Left to keep the
   hand in line with the forearm alone (ik.js holdAim's own way), every cut had the forearm rolled as far as it would go, and
   flipped from one end to the other in the middle of the stroke.
   In the elbow's frame: -y runs on along the forearm, +z is the inside of the elbow (where the thumb points at rest). */
import * as THREE from 'three';

const D = Math.PI / 180;
export const WRIST = {
  roll: 72 * D, out: 27 * D, in: 16 * D, bend: 46 * D,   // what each of them costs: the forearm's roll, the lean to the little finger and to the thumb, the bend
  most: { roll: 110 * D, out: 40 * D, in: 26 * D, bend: 64 * D },   // …and the furthest it goes: past that the hilt turns in the fingers
  keep: 0.5,          // how much the way it was rolled last frame counts
  plan: 30,          // …and the roll the cut has planned for this moment (anim/arm-plan.js)
  step: 11 * D,
};
const S = { cost: 0, bx: 0, bz: 0 };
/* the hand rolled by `ta`, leant and bent so that `g` (the blade in the hand) lies along `w`: what that costs. `loose` (rad): a hand that holds the hilt loosely, the
   second one at the end of it: the hilt lies aslant in the fingers by up to about that much, and the wrist turns the less for it */
function at(g, w, ta, loose = 0){
  const c = Math.cos(ta), s = Math.sin(ta), x = g.x * c + g.z * s, y = g.y, z = -g.x * s + g.z * c;
  let ax = w.z - z, az = x - w.x; const n = Math.sqrt(ax * ax + az * az);
  if (n < 1e-6){ S.bx = S.bz = 0; S.cost = (ta / WRIST.roll) ** 2; return S; }
  ax /= n; az /= n;
  const m = ax * x + az * z, px = x - m * ax, pz = z - m * az, k = ax * w.x + az * w.z, qx = w.x - k * ax, qz = w.z - k * az;
  let t = Math.atan2(ax * (y * qz - pz * w.y) + az * (px * w.y - y * qx), px * qx + y * w.y + pz * qz);
  if (loose > 0) t = Math.sign(t) * (Math.sqrt(t * t + loose * loose) - loose);
  S.bx = ax * t; S.bz = az * t;
  S.cost = (ta / WRIST.roll) ** 2 + (S.bx / (S.bx > 0 ? WRIST.out : WRIST.in)) ** 2 + (S.bz / WRIST.bend) ** 2;
  return S;
}
export const wristAt = at;
const _t = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3();
/* the turn itself, into `out` (the wrist's own quaternion). `was`: a roll to stay near (or null), `k` how much that counts. Returns what it costs a wrist
   (about 1: as far as it goes with ease; 3 and up: it can't); wristTurn.roll is the roll it took */
export function wristTurn(g, want, was, out, k = WRIST.keep, loose = 0){
  const M = WRIST.most, cost = ta => at(g, want, ta, loose).cost + (was == null ? 0 : k * ((ta - was) / WRIST.roll) ** 2);
  let ta = 0, lo = Infinity;
  for (let q = -M.roll; q <= M.roll + 1e-6; q += WRIST.step){ const c = cost(q); if (c < lo){ lo = c; ta = q; } }
  let x0 = Math.max(-M.roll, ta - WRIST.step), x1 = Math.min(M.roll, ta + WRIST.step);
  for (let i = 0; i < 9; i++){ const a = x0 + (x1 - x0) * 0.382, b = x1 - (x1 - x0) * 0.382; if (cost(a) < cost(b)) x1 = b; else x0 = a; }
  ta = (x0 + x1) / 2;
  at(g, want, ta, loose);
  const c = S.cost;
  if (out) wristSet(ta, S.bx, S.bz, out);
  wristTurn.roll = ta; wristTurn.lean = S.bx; wristTurn.bend = S.bz;
  return c;
}
// the wrist rolled, leant and bent by that much, as far as it goes
export function wristSet(ta, lean, bend, out){
  const M = WRIST.most, bx = THREE.MathUtils.clamp(lean, -M.in, M.out), bz = THREE.MathUtils.clamp(bend, -M.bend, M.bend), t = Math.hypot(bx, bz);
  out.setFromAxisAngle(_y, ta);
  if (t > 1e-6) out.premultiply(_t.setFromAxisAngle(_a.set(bx / t, 0, bz / t), t));
  return out;
}
