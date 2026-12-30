// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALUTE: a form's own way of lighting its blade (data/salutes.js), as a guard for this moment of it (anim/saber.js
// guardPose `over`). player.salute ({ form, S, t, lit }) is player/holster.js's: it starts it, runs its clock, lights the
// blade and lets go of it the moment the hero does anything else. Nothing here touches the legs, the speed or the view.

import * as THREE from 'three';
import { player } from '../../state.js';
import { SABER_GUARDS } from '../../data/poses.js';
import { SALUTE } from '../../data/salutes.js';
import { saberPose } from './saber.js';
import { slerpDir } from './ik.js';

const POLE = [0.55, -0.8, -0.25], OFF_POLE = [-0.55, -0.8, -0.25];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
// a key as one row of numbers: hand, blade, elbow, the free hand and its elbow, then the body's own
const row = (k, off) => [...k.hand, ...unit(k.blade), ...unit(k.pole || POLE), ...off.hand, ...unit(off.pole || OFF_POLE),
  k.twist || 0, k.gaze || 0, k.sink || 0, k.lean || 0, k.palm || 0, k.two ? 1 : 0];
const TWIST = 15, GAZE = 16, SINK = 17, LEAN = 18, PALM = 19, TWO = 20;

/* the keys with the form's ready guard after them, each with its speed as it goes by (nothing at a rest or at either end) */
const built = new Map();
function track(form, S, fight){
  const id = fight ? 1 : 0; let B = built.get(S); if (!B) built.set(S, B = []);
  if (B[id]) return B[id];
  const G0 = SABER_GUARDS.regular[form].ready, at = [...S.keys.map(k => k.at), S.dur];
  const V = S.keys.map(k => row(k, k.off));
  V.push(row(G0, (fight && G0.offFight) || G0.off || S.keys.at(-1).off));
  const M = V.map((v, i) => i === 0 || i === V.length - 1 || S.keys[i].hold ? v.map(() => 0) : v.map((_, j) => (V[i + 1][j] - V[i - 1][j]) / (at[i + 1] - at[i - 1])));
  return (B[id] = { at, V, M });
}
const _r = [];
function sample(T, t){
  let i = 0; while (i < T.at.length - 2 && t >= T.at[i + 1]) i++;
  const h = T.at[i + 1] - T.at[i], u = Math.min(1, Math.max(0, (t - T.at[i]) / h)), u2 = u * u, u3 = u2 * u;
  const a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = 3 * u2 - 2 * u3, d = u3 - u2;
  for (let j = 0; j < T.V[i].length; j++) _r[j] = a * T.V[i][j] + b * h * T.M[i][j] + c * T.V[i + 1][j] + d * h * T.M[i + 1][j];
  return _r;
}

const _ax = new THREE.Vector3();
const out = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3(), off: { hand: new THREE.Vector3(), pole: new THREE.Vector3(), sway: 0 }, two: false, twist: 0, gaze: 0, sink: 0, lean: 0, palm: 0, torso: 0 };
export const SALUTE_RATE = 4;   // how closely the arms keep to it (a share of the guard's own rate)
export function saluteGuard(fight, run){   // (run: the arms of his run, if he is running: it hands over to them instead of to the ready guard)
  const L = player.salute; if (!L) return null;
  const S = L.S, t = L.t, r = sample(track(L.form, S, fight), t), k = run ? SALUTE.runTwist : 1;
  out.hand.set(r[0], r[1], r[2]); out.blade.set(r[3], r[4], r[5]).normalize(); out.pole.set(r[6], r[7], r[8]).normalize();
  out.off.hand.set(r[9], r[10], r[11]); out.off.pole.set(r[12], r[13], r[14]).normalize();
  out.twist = r[TWIST] * k; out.gaze = r[GAZE]; out.sink = run ? 0 : r[SINK]; out.lean = r[LEAN]; out.palm = Math.max(0, Math.min(1, r[PALM])); out.two = r[TWO] > 0.5;
  for (const W of S.spins || []){
    const u = Math.min(1, Math.max(0, (t - W.from) / (W.to - W.from))), e = u * u * (3 - 2 * u);
    if (e > 0 && e < 1) out.blade.applyAxisAngle(_ax.set(...W.axis).normalize(), Math.PI * 2 * W.turns * e);
  }
  const last = run ? Math.min(1, Math.max(0, 1 - (S.dur - t) / SALUTE.runOut)) : 0;
  if (last > 0){
    const e = last * last * (3 - 2 * last), mix = (a, b) => a + ((b || 0) - a) * e;
    out.hand.lerp(run.hand, e); slerpDir(out.blade, run.blade, e, out.blade); out.pole.lerp(run.pole, e).normalize();
    if (run.off){ out.off.hand.lerp(run.off.hand, e); out.off.pole.lerp(run.off.pole, e).normalize(); }
    out.twist = mix(out.twist, run.twist); out.gaze = mix(out.gaze, run.gaze); out.lean = mix(out.lean, run.lean); out.palm = mix(out.palm, run.palm); if (e > 0.5) out.two = !!run.two;
  }
  // the first frame of it: the arms are still at the belt (anim/ease.js has them), so the pose under them starts on the first key
  if (!L.posed){
    L.posed = true;
    saberPose.hand.copy(out.hand); saberPose.blade.copy(out.blade); saberPose.pole.copy(out.pole); saberPose.off.copy(out.off.hand); saberPose.offPole.copy(out.off.pole);
    saberPose.wasH.copy(out.hand); saberPose.wasB.copy(out.blade); saberPose.two = out.two ? 1 : 0;
  }
  return out;
}
