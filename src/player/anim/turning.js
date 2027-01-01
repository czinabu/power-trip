// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW A BODY TURNS IN THE AIR (the keyed moves of anim/acro.js). Off the floor there is nothing to push against, and two things
   follow that anybody sees when they are missing, without being able to say what is wrong:

   HE TURNS ABOUT HIS WEIGHT, and his weight flies on one plain arc whatever his arms and legs do. Curled up it sits by his
   belt, laid out it is higher up his back, so as he opens for the floor his legs go down and his chest comes up, and neither
   end of him hangs still in the air. `weightAt` is where it is, off the joints as they are posed.

   HE TURNS FAST CURLED UP AND SLOWLY LAID OUT. A move's keys say how far round he is when; `turnClock` keeps the shapes where
   they are and runs the turn itself off the push he left the floor with, so it speeds up as he folds and slows as he opens. */

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { curve, at } from './curves.js';

/* How his weight is shared out (de Leva 1996), the saber in with the forearms */
const W = { pelvis: 0.112, chest: 0.323, head: 0.069, thigh: 0.142, shin: 0.043, foot: 0.014, upper: 0.027, fore: 0.03 };
const ALL = W.pelvis + W.chest + W.head + 2 * (W.thigh + W.shin + W.foot + W.upper + W.fore);
const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const put = (out, v, w) => out.addScaledVector(v, w / ALL);

/* where his weight is, in the world, off the joints as they stand (their matrices up to date) */
export function weightAt(R, out){
  out.set(0, 0, 0);
  put(out, _p.setFromMatrixPosition(R.hips.matrixWorld), W.pelvis);
  put(out, _p.set(0, 0.1, 0).applyMatrix4(R.chest.matrixWorld), W.chest);
  put(out, _p.set(0, 0.08, 0.02).applyMatrix4(R.head.matrixWorld), W.head);
  for (const l of [R.legL, R.legR]){
    _a.setFromMatrixPosition(l.hip.matrixWorld); _b.setFromMatrixPosition(l.knee.matrixWorld); _c.setFromMatrixPosition(l.ank.matrixWorld);
    put(out, _p.lerpVectors(_a, _b, 0.41), W.thigh); put(out, _p.lerpVectors(_b, _c, 0.44), W.shin); put(out, _c, W.foot);
  }
  for (const m of [R.armL, R.armR]){
    _a.setFromMatrixPosition(m.sh.matrixWorld); _b.setFromMatrixPosition(m.el.matrixWorld); _c.setFromMatrixPosition(m.wr.matrixWorld);
    put(out, _p.lerpVectors(_a, _b, 0.45), W.upper); put(out, _p.lerpVectors(_b, _c, 0.7), W.fore);
  }
  return out;
}

/* ---------------- the turn's own clock ---------------- */
const X = new THREE.Vector3(1, 0, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler();
/* the parts of him about his weight in the shape the keys give him: `s` = { legs: [6], hand, off, lean, twist, side } */
function partsIn(s){
  const P = [], add = (v, w) => P.push([v, w / ALL]);
  for (const i of [0, 1]){
    const J = new THREE.Vector3(DIM.hipX * (i ? 1 : -1), DIM.hipY - 0.06, 0); _q.setFromEuler(_e.set(s.legs[i * 2], 0, i ? s.legs[5] : -s.legs[4]));
    const K = new THREE.Vector3(0, -DIM.thigh, 0).applyQuaternion(_q).add(J), A = new THREE.Vector3(0, -DIM.shin, 0).applyAxisAngle(X, s.legs[i * 2 + 1]).applyQuaternion(_q).add(K);
    add(J.clone().lerp(K, 0.41), W.thigh); add(K.clone().lerp(A, 0.44), W.shin); add(A, W.foot);
  }
  _q.setFromEuler(_e.set(s.lean, s.twist, -s.side));
  const up = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(_q).add(_a.set(0, DIM.hipY + DIM.torsoY, 0));
  add(new THREE.Vector3(0, DIM.hipY, 0), W.pelvis); add(up(0, DIM.chestY + 0.1, 0), W.chest); add(up(0, DIM.chestY + DIM.headY + 0.08, 0.02), W.head);
  for (const [h, x] of [[s.hand, 1], [s.off, -1]]){
    const sh = [DIM.shX * x, DIM.shY, 0], el = [0, 1, 2].map(k => (sh[k] + h[k]) / 2 + [0.12 * x, -0.1, -0.05][k]);
    add(up((sh[0] + el[0]) / 2, DIM.chestY + (sh[1] + el[1]) / 2, (sh[2] + el[2]) / 2), W.upper); add(up((el[0] + h[0]) / 2, DIM.chestY + (el[1] + h[1]) / 2, (el[2] + h[2]) / 2), W.fore);
  }
  const c = new THREE.Vector3(); for (const [v, w] of P) c.addScaledVector(v, w); for (const [v] of P) v.sub(c);
  return P;
}

const smooth = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
/* For a turn keyed as `key` (a curve, in whole turns, `axis`: 'x' end over end, 'z' over sideways, 'y' round his own length) in the
   shape `shape(p)`, over by `end`: at each moment of the move, the moment of the keys whose turn he is at. `up`: how long the push
   takes to have him turning, `down`: how long it takes to be stopped. What a part of him does by itself (the legs thrown up into
   a pike) the rest of him pays for, so the turn hurries or waits there. */
export function turnClock(key, shape, axis, end, up, down){
  const N = 48, all = key.y[key.y.length - 1] * Math.PI * 2 * (axis === 'y' ? -1 : 1), [i, j] = axis === 'x' ? ['y', 'z'] : axis === 'z' ? ['x', 'y'] : ['z', 'x'], h = end / N;
  const P = []; for (let n = 0; n <= N; n++) P.push(partsIn(shape(n * h)));
  const hold = P.map((_, n) => smooth(n * h / up) * (1 - smooth((n * h - end + down) / down)));
  const heft = P.map(p => p.reduce((s, [v, w]) => s + w * (v[i] ** 2 + v[j] ** 2), 0.012));   // (and what each part takes to turn by itself)
  const own = P.map((p, n) => { const a = P[Math.max(0, n - 1)], b = P[Math.min(N, n + 1)], d = h * (Math.min(N, n + 1) - Math.max(0, n - 1)); return p.reduce((s, [v, w], k) => s + w * (v[i] * (b[k][0][j] - a[k][0][j]) - v[j] * (b[k][0][i] - a[k][0][i])) / d, 0); });
  let A = 0, B = 0; hold.forEach((r, n) => { A += r / heft[n] * h; B += r * own[n] / heft[n] * h; });
  const push = (all + B) / A, sg = Math.sign(all), least = 0.15 * Math.abs(all) / end;
  const rate = hold.map((r, n) => Math.max(sg * r * (push - own[n]) / heft[n], least * r)), sum = [0], u = [0], w = [0];
  for (let n = 1; n <= N; n++) sum.push(sum[n - 1] + (rate[n - 1] + rate[n]) / 2);
  for (let n = 1; n <= N; n++){   // the keys' own moment for this much of the turn
    const want = sum[n] / sum[N] * Math.abs(key.y[key.y.length - 1]); let a = 0, b = 1;
    for (let k = 0; k < 18; k++){ const m = (a + b) / 2; if (Math.abs(at(key, m)) < want - 1e-6) a = m; else b = m; }
    u.push(n * h); w.push(n === N ? 1 : (a + b) / 2);
  }
  if (end < 1){ u.push(1); w.push(1); }
  return curve(u, w);
}
