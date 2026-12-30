// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FORMS' RUNS (data/form-runs.js): the saber arm and the free one swung through the stride between a form's two ends,
// the hands with the shoulders and the blade a little behind them, so it streams instead of being carried.

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player, isGunner } from '../../state.js';
import { FORM_RUNS, RUN_SWEPT } from '../../data/form-runs.js';
import { offGripIn, shiftToMid } from './saber.js';
import { strideArm } from './stride.js';

const TAU = Math.PI * 2, V = (a, d) => new THREE.Vector3(...(a || d));
const BEAT = 0.89;          // when in the left foot's cycle the hands are at the top of their ride (and again half a cycle later)
const FULL = 7.5;           // m/s the arms swing all the way at
const RATE = { from: 1.2, to: 6, on: 5 };   // how closely the arms follow the swing: loosely as he sets off, then tight, and how fast that comes (/s)

const ends = P => { const E = p => ({ hand: V(p.hand), blade: V(p.blade).normalize(), pole: V(p.pole, [0.55, -0.8, -0.25]).normalize(),
  off: V(p.off.hand), offPole: V(p.off.pole, [-0.55, -0.8, -0.25]).normalize(), offBlade: p.offBlade && V(p.offBlade).normalize() });
  return { f: E(P.f), b: E(P.b), two: !!P.f.two, twist: P.f.twist || 0, palm: P.f.palm || 0 }; };
const RUNS = {}, SWEPT = ends(RUN_SWEPT);
for (const f in FORM_RUNS){ RUNS[f] = {}; for (const g in FORM_RUNS[f].arms) RUNS[f][g] = ends(FORM_RUNS[f].arms[g]); }

/* which strides he runs on: his form's own with the saber in hand, the shared ones with empty hands (anim/gait.js) */
export const strideName = () => G.hero === 'jedi' && !isGunner() && !player.holstered && FORM_RUNS[G.stance] ? 'jedi/' + G.stance : G.hero;

const _hb = new THREE.Vector3();
const out = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3(), offBlade: null, off: { hand: new THREE.Vector3(), pole: new THREE.Vector3(), sway: 0 }, two: false, twist: 0, palm: 0 };
const _ob = new THREE.Vector3();
/* The arms for this moment of the stride, as a guard (anim/saber.js guardPose `over`). `still` holds the middle of the
   swing: a power that leaves the saber carried. */
export function runArmsOf(held, grip, still = false){
  const F = FORM_RUNS[G.stance] || FORM_RUNS.niman, S = RUNS[G.stance] || RUNS.niman, og = offGripIn(held, grip);
  const P = (og !== grip && S[grip + '/' + og]) || S[grip] || (grip === 'reverse' ? SWEPT : S.regular || SWEPT);
  const g = player._gait || { cyc: 0, w: 0 }, amp = still ? 0 : clamp(Math.hypot(player.moveVel.x, player.moveVel.z) / FULL, 0.4, 1);
  const at = lag => 0.5 - 0.5 * amp * (g.mc ? strideArm(g.mc, g.cyc - lag) : 0);   // 0 with the saber hand forward, 1 back: in time with the free arm and the legs
  const t = at(0), tb = at(F.drag || 0), up = (F.beat || 0) * amp * Math.cos(2 * TAU * (g.cyc - BEAT));
  out.hand.lerpVectors(P.f.hand, P.b.hand, t); out.hand.y += up;
  out.blade.lerpVectors(P.f.blade, P.b.blade, tb).normalize();
  if (held && held.root && held.root.userData.staff){ _hb.lerpVectors(P.f.blade, P.b.blade, 0.5).normalize(); shiftToMid(out.hand, _hb, out.blade); }   // (it tips about the middle of the hilt)
  out.pole.lerpVectors(P.f.pole, P.b.pole, t).normalize();
  out.off.hand.lerpVectors(P.f.off, P.b.off, t); out.off.hand.y += up;
  out.off.pole.lerpVectors(P.f.offPole, P.b.offPole, t).normalize();
  out.offBlade = P.f.offBlade ? _ob.lerpVectors(P.f.offBlade, P.b.offBlade, tb).normalize() : null;
  out.two = P.two; out.twist = P.twist; out.palm = P.palm;
  return out;
}
/* how tightly the arms keep to it (a share of the guard's own rate) */
export function runRate(dt, running){
  player._runK = clamp((player._runK || 0) + (running ? RATE.on : -RATE.on * 2) * dt, 0, 1);
  return RATE.from + (RATE.to - RATE.from) * player._runK * player._runK;
}
