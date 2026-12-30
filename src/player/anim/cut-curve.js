// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE LINE OF A CUT — a cut is authored as three keys (chamber, strike, follow-through: data/poses.js). Played straight
   from key to key the hilt and the tip turned a corner at the strike, on the very frame the blade lands. Here the two
   legs are one curve: a pair of Bézier arcs round the shoulders that meet at the strike going the same way, so the blade
   sweeps in, through and out in a single line. The keys themselves are still hit exactly.
   strikeReach puts the arms OUT at the strike, the way a real cut lands, and lets them fold again into the follow-through. */

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { arcLerp, slerpDir } from './ik.js';

const V = () => new THREE.Vector3();
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _x = V(), _q = new THREE.Quaternion();

// how far a shoulder's fist gets with the arm all but straight (the fist closes on the hilt a little past the wrist)
const REACH = (DIM.upper + DIM.fore) * 0.955 + 0.055, GRIP = 0.15;
const SH_R = new THREE.Vector3(DIM.shX, DIM.shY, 0), SH_L = new THREE.Vector3(-DIM.shX, DIM.shY, 0), HEART = new THREE.Vector3(0, 0.2, 0);
/* the strike's hand carried out from the chest as far as the arms go: the one on the hilt, or both (`two`: the off hand
   closes GRIP further down). `k` is how much of that the form wants. `side`: -1 for the off hand's own cut. */
export function strikeReach(hand, blade, two, k, side = 1){
  const near = side > 0 ? SH_R : SH_L, far = side > 0 ? SH_L : SH_R;
  const fits = h => h.distanceTo(near) <= REACH && (!two || _b.copy(h).addScaledVector(blade, -GRIP).distanceTo(far) <= REACH);
  if (!(k > 0) || hand.z < 0.2 || !fits(hand)) return hand;
  const out = _a.subVectors(hand, HEART);
  if (hand.y > 0) out.y = Math.max(0, out.y);   // (a level cut stays at the chest's height as it goes out)
  out.normalize();
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 9; i++){ const m = (lo + hi) / 2; if (fits(_c.copy(hand).addScaledVector(out, m))) lo = m; else hi = m; }
  return hand.addScaledVector(out, lo * k);
}

const angle = (a, b) => Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
// (`C.via`: the side a deep chamber's blade comes round by, anim/windups.js. Laid back across behind the head it is past half
// a turn from the strike, and the shortest way there would bring the cut in from the other side. `F.via`: the side it leaves by: a
// falling cut goes on down past the hip before it swings up over the far shoulder)
// the handles for keys c → s → f; `op(a, b, t, out)` goes between two of them (round the pivot, or round the sphere)
export function cutCurve(C, S, F, pivot){
  const h = { pivot, c1: V(), s0: V(), s1: V(), f1: V(), bc1: V(), bs0: V(), bs1: V(), bf1: V() };
  // the hand: which way it is going as it passes the strike, between the way in and the way out
  const l1 = C.hand.distanceTo(S.hand), l2 = S.hand.distanceTo(F.hand);
  arcLerp(C.hand, S.hand, 0.9, pivot, _x); _d.subVectors(S.hand, _x).normalize();
  arcLerp(S.hand, F.hand, 0.1, pivot, _x); _e.subVectors(_x, S.hand).normalize();
  const go = V().addVectors(_d, _e); if (go.lengthSq() < 0.05) go.copy(_e); go.normalize();
  h.s0.copy(S.hand).addScaledVector(go, -l1 / 3); h.s1.copy(S.hand).addScaledVector(go, l2 / 3);
  arcLerp(C.hand, S.hand, 1 / 3, pivot, h.c1); arcLerp(F.hand, S.hand, 1 / 3, pivot, h.f1);
  // the blade: the same on the sphere of directions
  const t1 = C.via ? angle(C.blade, C.via) + angle(C.via, S.blade) : angle(C.blade, S.blade), t2 = F.via ? angle(S.blade, F.via) + angle(F.via, F.blade) : angle(S.blade, F.blade);
  if (C.via) slerpDir(C.via, S.blade, 0.8, _x); else slerpDir(C.blade, S.blade, 0.9, _x);
  _d.subVectors(S.blade, _x).normalize();
  slerpDir(S.blade, F.via || F.blade, F.via ? 0.2 : 0.1, _x); _e.subVectors(_x, S.blade).normalize();
  go.addVectors(_d, _e); if (go.lengthSq() < 0.05) go.copy(_e);
  go.cross(S.blade).negate().normalize();   // (the axis it turns about: blade × way)
  h.bs0.copy(S.blade).applyQuaternion(_q.setFromAxisAngle(go, -t1 / 3)); h.bs1.copy(S.blade).applyQuaternion(_q.setFromAxisAngle(go, t2 / 3));
  if (C.via) slerpDir(C.blade, C.via, Math.min(1, t1 / 3 / Math.max(0.05, angle(C.blade, C.via))), h.bc1); else slerpDir(C.blade, S.blade, 1 / 3, h.bc1);
  if (F.via) slerpDir(F.blade, F.via, Math.min(1, t2 / 3 / Math.max(0.05, angle(F.blade, F.via))), h.bf1); else slerpDir(F.blade, S.blade, 1 / 3, h.bf1);
  return h;
}
const _p0 = V(), _p1 = V(), _p2 = V();
function bez(op, a, b, c, d, t, out){
  op(a, b, t, _p0); op(b, c, t, _p1); op(c, d, t, _p2);
  op(_p0, _p1, t, _p0); op(_p1, _p2, t, _p1);
  return op(_p0, _p1, t, out);
}
// the hand and the blade `t` (and `tb`) of the way along leg 1 (chamber → strike) or leg 2 (strike → follow-through)
export function cutHand(h, a, b, leg, t, out){
  const op = (p, q, x, o) => arcLerp(p, q, x, h.pivot, o);
  return leg === 1 ? bez(op, a.hand, h.c1, h.s0, b.hand, t, out) : bez(op, a.hand, h.s1, h.f1, b.hand, t, out);
}
export const cutBlade = (h, a, b, leg, t, out) => leg === 1 ? bez(slerpDir, a.blade, h.bc1, h.bs0, b.blade, t, out) : bez(slerpDir, a.blade, h.bs1, h.bf1, b.blade, t, out);
// how far the tip goes along a leg (its travel sets the stroke's speed)
export function legLength(h, a, b, leg, tip){
  let l = 0; const was = V(), now = V();
  for (let i = 0; i <= 10; i++){
    cutHand(h, a, b, leg, i / 10, _a); cutBlade(h, a, b, leg, i / 10, _b); now.copy(_a).addScaledVector(_b, tip);
    if (i) l += now.distanceTo(was); was.copy(now);
  }
  return l;
}
