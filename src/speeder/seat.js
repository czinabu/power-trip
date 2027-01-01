// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* IN THE SADDLE: a hero's body on a speeder. The hips go where the seat is and face the way the bike does; the legs are
   solved to the footrests, knees in against the hull; the trunk stays free, so every cut, shot and power the hero has works
   from here as it does on foot. The left hand goes to the handlebar whenever nothing else wants it. Laid over the pose
   once the legs are done, so the arms are aimed from the seat, and again at the end, over whatever moved the hips since
   (player/animation.js, net/partner.js). */

import * as THREE from 'three';
import { DIM } from '../player/model/rig.js';
import { solveArm } from '../player/anim/ik.js';
import { clamp } from '../utils.js';

const _h = new THREE.Vector3(), _f = new THREE.Vector3(), _o = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _k = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

/* one leg to a footrest: `to` where the ankle goes and `out` the way the knee points, in the hips' own frame; foot: how the
   foot lies there */
export function legTo(L, to, out, foot, w, a = DIM.thigh, b = DIM.shin){
  _p.subVectors(to, L.hip.position);
  const d = clamp(_p.length(), (a + b) * 0.3, a + b - 0.01); _p.normalize();
  const bend = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)), lead = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  // the thigh: its -y down the line to the foot, tipped up toward the knee's side by `lead`
  _k.copy(out).addScaledVector(_p, -out.dot(_p)).normalize();
  _y.copy(_p).multiplyScalar(-Math.cos(lead)).addScaledVector(_k, -Math.sin(lead));          // the thigh's own +y
  _z.copy(_k).multiplyScalar(Math.cos(lead)).addScaledVector(_p, -Math.sin(lead));            // ...and +z, the way the knee points
  _n.crossVectors(_y, _z); _m.makeBasis(_n, _y, _z); _q.setFromRotationMatrix(_m);
  L.hip.quaternion.slerp(_q, w);
  _q2.setFromAxisAngle(_n.set(1, 0, 0), bend); L.knee.quaternion.slerp(_q2, w);
  _qi.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert().multiply(foot); L.ank.quaternion.slerp(_qi, w);
}
const _to = new THREE.Vector3(), _out = new THREE.Vector3(), _foot = new THREE.Quaternion(), _lean = new THREE.Quaternion();
/* p: { rig, vis } · bike: makeBike's · w: how much of it (0 off, 1 seated) · lean: { x, z } the trunk's, over the bike's */
export function seatBody(p, bike, w = 1, lean = null){
  const R = p.rig, vis = p.vis;
  if (!(w > 0) || !R || !R.hips) return;
  bike.g.updateWorldMatrix(true, false); vis.updateWorldMatrix(true, false);
  const M = bike.g.matrixWorld, S = bike.seat;
  vis.worldToLocal(_h.set(S[0], S[1], S[2]).applyMatrix4(M));
  vis.worldToLocal(_f.set(S[0], S[1], S[2] + 1).applyMatrix4(M)).sub(_h).normalize();
  vis.worldToLocal(_o.set(S[0], S[1] + 1, S[2]).applyMatrix4(M)).sub(_h).normalize();
  // the hips: on the seat, square to the bike, sat back a little
  _n.crossVectors(_o, _f).normalize(); _o.crossVectors(_f, _n); _m.makeBasis(_n, _o, _f); _q.setFromRotationMatrix(_m); _q2.setFromAxisAngle(_n.set(1, 0, 0), -0.22); _q.multiply(_q2);
  R.hips.position.lerp(_h, w); R.hips.quaternion.slerp(_q, w);
  // the waist takes all of that off again: the trunk is the pose's own, bent a little over the bars and into the turn
  _qi.copy(R.hips.quaternion).invert(); if (lean) _qi.multiply(_lean.setFromEuler(new THREE.Euler(lean.x, 0, lean.z)));
  R.waist.quaternion.slerp(_qi, w);
  R.hips.updateMatrix(); _m.multiplyMatrices(vis.matrixWorld, R.hips.matrix); const inv = _inv.copy(_m).invert();
  const P = bike.peg;
  for (const L of [R.legL, R.legR]) for (const s of [1, -1]){
    _to.set(P[0] * s, P[1] + 0.1, P[2]).applyMatrix4(M).applyMatrix4(inv);
    if (Math.sign(_to.x) !== Math.sign(L.hip.position.x)) continue;
    _out.set(P[0] * s * 1.6, P[1] + 0.9, P[2] + 1.5).applyMatrix4(M).applyMatrix4(inv).sub(L.hip.position).normalize();
    _f.set(0, 0, 1).transformDirection(M).transformDirection(inv); _o.set(0, 1, 0).transformDirection(M).transformDirection(inv); _n.crossVectors(_o, _f).normalize(); _o.crossVectors(_f, _n);
    _foot.setFromRotationMatrix(_k2.makeBasis(_n, _o, _f));
    legTo(L, _to, _out, _foot, w);
  }
}
const _k2 = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _s0 = new THREE.Quaternion(), _e0 = new THREE.Quaternion(), _w0 = new THREE.Quaternion(), _pole = new THREE.Vector3();
const _r = { hip: null, knee: null, ank: null };
/* the same for one of theirs (enemies/mesh.js): the pelvis is the body's own root, so the whole man is stood on the seat and
   only his legs are laid. hipH: how high his hips are off his feet, legs: [[thigh, shin, foot] …], a and b their lengths */
export function seatLegs(root, legs, bike, a, b){
  bike.g.updateWorldMatrix(true, false); root.updateWorldMatrix(true, false);
  const M = bike.g.matrixWorld, inv = _inv.copy(root.matrixWorld).invert(), P = bike.peg;
  _f.set(0, 0, 1).transformDirection(M).transformDirection(inv); _o.set(0, 1, 0).transformDirection(M).transformDirection(inv); _n.crossVectors(_o, _f).normalize(); _o.crossVectors(_f, _n);
  _foot.setFromRotationMatrix(_k2.makeBasis(_n, _o, _f));
  // each leg takes the footrest on its own side, whichever way he is turned
  const s0 = legs[0][0].position.x > legs[1][0].position.x ? 1 : -1;
  legs.forEach(([hip, knee, ank], i) => {
    const s = i ? -s0 : s0; _r.hip = hip; _r.knee = knee; _r.ank = ank;
    _to.set(P[0] * s, P[1] + 0.1, P[2]).applyMatrix4(M).applyMatrix4(inv);
    _out.set(P[0] * s * 1.6, P[1] + 0.9, P[2] + 1.5).applyMatrix4(M).applyMatrix4(inv).sub(hip.position).normalize();
    legTo(_r, _to, _out, _foot, 1, a, b);
  });
}
/* the left hand on its grip, w of the way there. Nothing when it's out of his reach */
export function gripHand(p, bike, w){
  p._gripL = 0; if (!(w > 0.01)) return;
  const R = p.rig, G = bike.grip, A = R.armL;
  bike.g.updateWorldMatrix(true, false); R.chest.updateWorldMatrix(true, false);
  let best = null, bd = 9;
  for (const s of [1, -1]){ _p.set(G[0] * s, G[1] + 0.02, G[2] - 0.02).applyMatrix4(bike.g.matrixWorld); R.chest.worldToLocal(_p); const d = _p.distanceTo(A.sh.position); if (d < bd){ bd = d; best = _to.copy(_p); } }
  const far = DIM.upper + DIM.fore; w *= clamp((far + 0.16 - bd) / 0.16, 0, 1) * clamp((best.z + 0.05) / 0.2, 0, 1);
  if (!(w > 0.01)) return; p._gripL = w;
  _s0.copy(A.sh.quaternion); _e0.copy(A.el.quaternion); _w0.copy(A.wr.quaternion);
  solveArm(A, best, _pole.set(-0.8, -0.8, -0.2));
  _q.copy(A.sh.quaternion); _q2.copy(A.el.quaternion);
  A.sh.quaternion.slerpQuaternions(_s0, _q, w); A.el.quaternion.slerpQuaternions(_e0, _q2, w); A.wr.quaternion.slerp(_qi.set(0, 0, 0, 1), w);
}
