// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALUTE: a form's own way of lighting its blade (data/salutes.js), as a guard for this moment of it (anim/saber.js
// guardPose `over`). player.salute ({ form, S, t, lit }) is player/holster.js's: it starts it, runs its clock, lights the
// blade and lets go of it the moment the hero does anything else. Nothing here touches the legs, the speed or the view.

import * as THREE from 'three';
import { player } from '../../state.js';
import { SALUTE } from '../../data/salutes.js';
import { saberPose, guardSet } from './saber.js';
import { slerpDir } from './ik.js';
import { turnWorld } from './bladeclear.js';

const POLE = [0.55, -0.8, -0.25], OFF_POLE = [-0.55, -0.8, -0.25];
const arr = v => v.isVector3 ? v.toArray() : v, unit = v => { v = arr(v); const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
// a key as one row of numbers: hand, blade, elbow, the free hand and its elbow, then the body's own, then Jar'Kai's second blade
const row = (k, off) => [...arr(k.hand), ...unit(k.blade), ...unit(k.pole || POLE), ...arr(off.hand), ...unit(off.pole || OFF_POLE),
  k.twist || 0, k.gaze || 0, k.sink || 0, k.lean || 0, k.palm || 0, k.two ? 1 : 0, ...unit(k.offBlade || UP)];
const UP = [0, 1, 0], TWIST = 15, GAZE = 16, SINK = 17, LEAN = 18, PALM = 19, TWO = 20, OFFB = 21;

/* the keys with the form's ready guard after them, each with its speed as it goes by (nothing at a rest or at either end) */
const built = new Map();
function track(S, G0, fight){   // (G0: the guard it ends in, anim/saber.js guardSet)
  let B = built.get(S); if (!B) built.set(S, B = [new Map(), new Map()]);
  B = B[fight ? 1 : 0]; if (B.has(G0)) return B.get(G0);
  const at = [...S.keys.map(k => k.at), S.even ? S.keys.at(-1).at + EVEN.last : S.dur];
  const V = S.keys.map(k => row(k, k.off));
  V.push(row(G0, (fight && G0.offFight) || G0.off || S.keys.at(-1).off));
  const M = V.map((v, i) => i === 0 || i === V.length - 1 || S.keys[i].hold ? v.map(() => 0) : v.map((_, j) => (V[i + 1][j] - V[i - 1][j]) / (at[i + 1] - at[i - 1])));
  const T = { at, V, M }; B.set(G0, T);
  if (S.even) T.pace = pace(T, S.dur);
  return T;
}
/* ONE STEADY PACE (data/salutes.js `even`): how far the blade and the hand have gone at each point along the keys, so that a share
   of the way gives a place on them. EVEN: the seconds it takes to get going (the arm is still on its way from the belt) and the
   share of the time it takes to come to rest, turning steadily between; reach: rad of turning a metre of the hand's way counts for; body: how much of the shoulders' turn the blade is carried by; last: the ready guard's place after the last key. */
const EVEN = { on: 0.16, rest: 0.28, reach: 1.6, body: 1.3, last: 0.13, n: 240 };
function pace(T, dur){
  const end = T.at.at(-1), way = [0], o = new THREE.Vector3(), ow = new THREE.Vector3(), b = new THREE.Vector3(), was = new THREE.Vector3(), h = new THREE.Vector3(), hw = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= EVEN.n; i++){
    const r = sample(T, end * i / EVEN.n);
    h.set(r[0], r[1], r[2]); b.set(r[3], r[4], r[5]).normalize().applyAxisAngle(up, r[TWIST] * EVEN.body);
    o.set(r[OFFB], r[OFFB + 1], r[OFFB + 2]).normalize();   // (two blades: the one that turns further sets the pace)
    if (i) way.push(way[i - 1] + Math.max(b.angleTo(was), o.angleTo(ow)) + h.distanceTo(hw) * EVEN.reach);
    was.copy(b); hw.copy(h); ow.copy(o);
  }
  const on = Math.min(0.4, EVEN.on / dur), rest = EVEN.rest, top = 1 / (1 - on / 2 - rest / 2);
  return t => {
    const x = Math.min(1, Math.max(0, t / dur)), left = 1 - x;
    const u = x < on ? top * x * x / (2 * on) : left < rest ? 1 - top * left * left / (2 * rest) : top * (x - on / 2);
    const want = u * way.at(-1); let i = 1; while (i < EVEN.n && way[i] < want) i++;
    return end * (i - 1 + Math.min(1, (want - way[i - 1]) / Math.max(1e-6, way[i] - way[i - 1]))) / EVEN.n;
  };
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
const out = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3(), off: { hand: new THREE.Vector3(), pole: new THREE.Vector3(), sway: 0 }, offBlade: new THREE.Vector3(0, 1, 0), two: false, twist: 0, gaze: 0, sink: 0, lean: 0, palm: 0, torso: 0 };
export const SALUTE_RATE = 4;   // how closely the arms keep to it (a share of the guard's own rate)
export function saluteGuard(held, grip, fight, calm, run){   // (calm: a form with another guard out of a fight ends in that one; run: the arms of his run, if he is running: it hands over to them instead of to the ready guard)
  const L = player.salute; if (!L) return null;
  const S = L.S, t = L.t, G0 = guardSet(held, grip, L.form); if (L.calm === undefined || fight) L.calm = calm && !fight;
  const T = track(S, L.calm && G0.calm || G0.ready, fight), r = sample(T, T.pace ? T.pace(t) : t), k = run ? SALUTE.runTwist : 1;
  out.hand.set(r[0], r[1], r[2]); out.blade.set(r[3], r[4], r[5]).normalize(); out.pole.set(r[6], r[7], r[8]).normalize();
  out.off.hand.set(r[9], r[10], r[11]); out.off.pole.set(r[12], r[13], r[14]).normalize();
  out.twist = r[TWIST] * k; out.gaze = r[GAZE]; out.sink = run ? 0 : r[SINK]; out.lean = r[LEAN]; out.palm = Math.max(0, Math.min(1, r[PALM])); out.two = r[TWO] > 0.5; out.offBlade.set(r[OFFB], r[OFFB + 1], r[OFFB + 2]).normalize();
  for (const W of S.spins || []){
    const u = Math.min(1, Math.max(0, (t - W.from) / (W.to - W.from))), e = u * u * (3 - 2 * u);
    if (e > 0 && e < 1) out.blade.applyAxisAngle(_ax.set(...W.axis).normalize(), Math.PI * 2 * W.turns * e);
  }
  const last = run ? Math.min(1, Math.max(0, 1 - (S.dur - t) / (S.even ? S.dur * EVEN.rest : SALUTE.runOut))) : 0;
  if (last > 0){
    const e = last * last * (3 - 2 * last), mix = (a, b) => a + ((b || 0) - a) * e;
    out.hand.lerp(run.hand, e); slerpDir(out.blade, run.blade, e, out.blade); out.pole.lerp(run.pole, e).normalize();
    if (run.offBlade) slerpDir(out.offBlade, run.offBlade, e, out.offBlade);
    if (run.off){ out.off.hand.lerp(run.off.hand, e); out.off.pole.lerp(run.off.pole, e).normalize(); }
    out.twist = mix(out.twist, run.twist); out.gaze = mix(out.gaze, run.gaze); out.lean = mix(out.lean, run.lean); out.palm = mix(out.palm, run.palm); if (e > 0.5) out.two = !!run.two;
  }
  // the first frame of it: the arms are still at the belt (anim/ease.js has them), so the pose under them starts on the first key
  if (!L.posed){
    L.posed = true;
    saberPose.hand.copy(out.hand); saberPose.blade.copy(out.blade); saberPose.pole.copy(out.pole); saberPose.off.copy(out.off.hand); saberPose.offPole.copy(out.off.pole); saberPose.offBlade.copy(out.offBlade);
    saberPose.wasH.copy(out.hand); saberPose.wasB.copy(out.blade); saberPose.two = out.two ? 1 : 0;
  }
  return out;
}

/* OUT OF THE BELT INTO A SPIN: while the arm is still on its way up from the hip (anim/ease.js easePose), the hilt turns in the
   fingers by the shortest way from how it hung there to where the spin has got to. Left to the arm's own joints it swings
   out across him and back. After easePose, before the blade is kept clear of the body. */
const _bw = new THREE.Vector3(), _to = new THREE.Vector3(), _inv = new THREE.Matrix4();
// how each hilt hangs at the belt, as the hand closes on it (player/holster.js startSalute): the turn starts from there
export function saluteFrom(){
  const L = player.salute, R = player.rig, O = player.offSaber; if (!L || !R) return;
  R.chest.updateWorldMatrix(true, false); _inv.copy(R.chest.matrixWorld).invert();
  for (const [key, n] of [['from', player.saberBladeRoot], ['fromO', O && O.node.visible && O.root]]) if (n){
    n.updateWorldMatrix(true, false); L[key] = new THREE.Vector3(0, 1, 0).transformDirection(n.matrixWorld).transformDirection(_inv);
  }
}
export function saluteAim(R){
  const L = player.salute;
  if (!L || !(L.S.even || L.S.aim)) return;
  const k = player._ease || 0, s = k * k * (3 - 2 * k);
  if (s < 0.002) return;
  aim(R, L, 'from', player.saberHand, player.saberBladeRoot, saberPose.blade, s);
  const O = player.offSaber; if (O && O.node.visible) aim(R, L, 'fromO', O.node, O.root, saberPose.offBlade, s);   // (Jar'Kai's second hilt, off the other hip)
}
function aim(R, L, key, m, root, dir, s){
  if (!m || !m.parent || !L[key]) return;
  const blade = root || m;   // (the root stands the other way up in the hilt in the forward grip)
  R.chest.updateWorldMatrix(true, false); blade.updateWorldMatrix(true, false);
  _bw.set(0, 1, 0).transformDirection(blade.matrixWorld);
  slerpDir(L[key], dir, 1 - s, _to).transformDirection(R.chest.matrixWorld);
  turnTo(m);
}
function turnTo(m){   // `m` turned about the fist from pointing along _bw to _to (world space)
  const ang = _bw.angleTo(_to), ax = _bw.cross(_to);
  if (ang > 1e-3 && ax.lengthSq() > 1e-8) turnWorld(m, ax.normalize(), ang);
}
/* anim/inertia.js blends the arm in from the belt joint by joint, and a wrist blended a long way swings the hilt right round
   with it for a frame. Called before it, this notes which way each hilt points; after it (`put`), turns it back to that. */
const HELD = [new THREE.Vector3(), new THREE.Vector3()];
export function saluteHeld(R, put){
  const L = player.salute;
  if (!L || !(L.S.even || L.S.aim) || !((player._ease || 0) > 0.002)) return;
  const O = player.offSaber;
  for (const [i, m] of [player.saberHand, O && O.node.visible && O.node].entries()){
    if (!m || !m.parent) continue;
    m.updateWorldMatrix(true, false); _bw.set(0, 1, 0).transformDirection(m.matrixWorld);
    if (put) turnTo(m, _to.copy(HELD[i])); else HELD[i].copy(_bw);
  }
}
