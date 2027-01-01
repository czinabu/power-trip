// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HIS BOOTS ON THE WALL as he kicks off it (player/movement.js). The game throws him off the face in one frame, so the keys alone
   had him push off the air half a metre out from it. Here the boots go to the face and stay where they were put while the legs
   go long, the heels rolling up last, and his body comes away a moment behind where he is (anim/dash-weight.js): bent against the
   wall, and driven off it. Facing the wall both boots push, one above the other; off a wall-run it is the one that has the face.
   Laid over the finished pose and taken off first thing in the next frame, like anim/glide-catch.js. Shown only. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { player } from '../../state.js';
import { DIM } from '../model/rig.js';
import { legTo } from './jedi-feet.js';

/* in / out s a boot takes to the face and off it again · sole, ball m from the ankle down to the sole and along to the ball of the foot ·
   long m the leg goes before the boot has to leave · high m under the hip joint a boot is put, no higher and no lower · step m the one is over the other */
const C = { in: 0.036, out: 0.13, sole: 0.142, ball: 0.19, long: 1.19, heel: 0.95, high: [0.28, 0.75], step: 0.2, last: 0.42 };
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const _m = new THREE.Matrix4(), _j = new THREE.Vector3(), _a = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), _s = new THREE.Vector3();
const _hq = new THREE.Quaternion(), _q = new THREE.Quaternion(), _leg = new THREE.Quaternion(), _b = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0);

export function wallPushOff(R){
  const on = player._wallOn; if (!on) return;
  player._wallOn = null; if (on.R !== R) return;
  [R.legL, R.legR].forEach((L, i) => { const k = on.k[i]; if (!k) return; L.hip.quaternion.copy(k.hip); L.knee.rotation.x = k.knee; L.ank.quaternion.copy(k.ank); });
}

// where a boot goes: on the face, under its hip; off a wall-run where it already is
function place(W, R){
  const hips = [R.legL, R.legR].map(L => L.hip.getWorldPosition(new THREE.Vector3())), feet = [R.legL, R.legR].map(L => L.ank.getWorldPosition(new THREE.Vector3()));
  const off = p => p.x * W.x + p.z * W.z - W.at, near = off(feet[0]) < off(feet[1]) ? 0 : 1, up = feet[0].y > feet[1].y ? 0 : 1;
  return hips.map((J, i) => {
    if (!W.both && i !== near) return null;
    const from = W.both ? J : feet[i], p = new THREE.Vector3(from.x, 0, from.z), d = off(p); p.x -= W.x * d; p.z -= W.z * d;
    p.y = J.y - clamp(J.y - feet[i].y, C.high[0], C.high[1]) + (W.both && i === up ? C.step : 0);
    return { p, off: -1 };
  });
}

export function wallPush(dt, R, vis){
  const fl = player.flip, W = fl && fl.wall; if (!W || !fl.acro || !(dt > 0) && !W.feet) return;
  W.t = (W.t || 0) + dt; if (W.t > C.last || player.grounded) return;
  vis.updateWorldMatrix(true, true);
  if (!W.feet) W.feet = place(W, R);
  R.hips.matrixWorld.decompose(_j, _hq, _s); _hq.invert(); _m.copy(R.hips.matrixWorld).invert();
  const on = { R, k: [null, null] }; let any = false;
  [R.legL, R.legR].forEach((L, i) => {
    const f = W.feet[i]; if (!f) return;
    // how far the hip has gone from it: the heel comes up for the last of it, and then the boot has to go
    L.hip.getWorldPosition(_j); const d = Math.hypot(_j.x - f.p.x - W.x * C.sole, _j.y - f.p.y, _j.z - f.p.z - W.z * C.sole), q = C.heel * smooth((d - C.long + 0.16) / 0.3);
    if (f.off < 0 && d > C.long + C.ball * 0.8) f.off = W.t;
    const w = smooth(W.t / C.in) * (f.off < 0 ? 1 : 1 - smooth((W.t - f.off) / C.out)); if (w < 0.004) return;
    // the sole against the face, the toes up it, turned about the ball of the foot
    const c = Math.cos(q), s = Math.sin(q), out = C.ball * s + C.sole * c;
    _a.set(f.p.x + W.x * out, f.p.y + C.ball * (1 - c) + C.sole * s, f.p.z + W.z * out).applyMatrix4(_m);
    _y.set(W.x * c, s, W.z * c); _z.set(-W.x * s, c, -W.z * s); _x.crossVectors(_y, _z);
    _q.setFromRotationMatrix(_b.makeBasis(_x, _y, _z)).premultiply(_hq); if (vis.scale.x < 0){ _q.y = -_q.y; _q.z = -_q.z; }   // (the rig is drawn mirrored)
    const knee = legTo(_a.set(_a.x - DIM.hipX * (i ? 1 : -1), _a.y + 0.06, _a.z), 0, _leg, _q);
    on.k[i] = { hip: L.hip.quaternion.clone(), knee: L.knee.rotation.x, ank: L.ank.quaternion.clone() }; any = true;
    L.hip.quaternion.slerp(_leg, w); L.knee.rotation.x += (knee - L.knee.rotation.x) * w;
    L.ank.quaternion.slerp(_leg.multiply(_hqk.setFromAxisAngle(X, knee)).invert().multiply(_q), w);
  });
  if (any) player._wallOn = on;
}
const _hqk = new THREE.Quaternion();
