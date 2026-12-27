// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STANDING ABOUT, on the heroes' body: the story's cast, the people of the temple and the covert, a zone's townsfolk
// (game/cast.js pose lays it over a body at ease; data/idles.js has the stands and the small moves, player/anim/idling.js the
// clock). Everyone has a way to stand of their own (arms folded, hands in the sleeves, a hand on the belt), keeps their weight
// on one leg and then the other with both feet planted, and now and then does something small.
//   F.stand  a name from STANDS, or none: CAST_STAND by who they are, else STANDS_OF by what they are (F.sort), picked by F.seed
//   F.sort   a word from STANDS_OF · F.child · F.busy (a drill, kneeling: whoever poses them has the whole body)
// In a scene they only stand (G.cutscene, F.film): a hand to the chin in the back of a shot would pull the eye.

import * as THREE from 'three';
import { G } from '../state.js';
import { WEIGHT, STANDS, STANDS_OF, CAST_STAND, CAST_MOVES, CAST_EVERY } from '../data/idles.js';
import { newIdle, stepWeight, stepMoves, dropMove } from '../player/anim/idling.js';
import { solveArm } from '../player/anim/ik.js';
import { solveLeg } from '../player/anim/gait.js';
import { DIM, MIRROR } from '../player/model/rig.js';

const FOOT = [{ x: -0.035, z: 0.05 }, { x: 0.04, z: -0.035 }];   // where the feet stand off straight under the hips (m): a little apart, one ahead
const SINK = 0.014;   // the hips stand this much lower than straight legs would have them, so there's give in the knees

export function standOf(F){
  const of = STANDS_OF[F.sort] || STANDS_OF.town, n = F.stand || CAST_STAND[F.name] || of[Math.floor(Math.abs(F.seed ?? Math.random() * 97)) % of.length];
  return STANDS[n] || STANDS.easy;
}
function begin(F){
  const R = F.target.rig, I = F.idling = { ...newIdle(), S: standOf(F), k: 1, tags: new Set() };
  const lead = (F.seed ?? Math.floor(Math.random() * 9)) % 2 ? 1 : -1;
  I.foot = [0, 1].map(i => ({ x: FOOT[i].x, z: FOOT[lead > 0 ? i : 1 - i].z }));
  I.y = R.hips.position.y;
  const helmet = F.helmet ?? (F.sort === 'mando' || F.sort === 'clan');
  if (F.child) I.tags.add('child'); else I.tags.add('person');
  if (helmet) I.tags.add('helmet'); else I.tags.add('face');
  if (F.sort === 'mando' || F.sort === 'clan') I.tags.add('mando');
  return I;
}
const can = (I) => (m) => (!m.by || m.by.some(t => I.tags.has(t))) && !(m.not && m.not.some(t => I.tags.has(t)));

const _t = new THREE.Vector3(), _pole = new THREE.Vector3(), _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), MOVE_POLE = [0.75, -0.7, -0.05];
function hand(arm, side, at, pole, k, lift = 0){
  if (!(k > 1e-3)) return;
  _a.copy(arm.sh.quaternion); _b.copy(arm.el.quaternion);
  solveArm(arm, _t.set(at[0], at[1] + lift, at[2]), _pole.set(side * pole[0], pole[1], pole[2]));
  if (k < 0.999){ arm.sh.quaternion.slerpQuaternions(_a, _b2.copy(arm.sh.quaternion), k); arm.el.quaternion.slerpQuaternions(_b, _b2.copy(arm.el.quaternion), k); }
}
const _b2 = new THREE.Quaternion();

/* over a body posed at ease (game/cast.js pose). walk: 0 standing .. 1 striding · g: how far into talking · breath -1..1 */
export function idleFigure(F, dt, walk, g, breath){
  const R = F.target.rig, I = F.idling || begin(F), on = 1 - walk;
  if (F.busy){ R.hips.position.x = 0; R.hips.position.y = I.y; for (const L of [R.legL, R.legR]) L.ank.rotation.x = 0; return; }
  if (dt > 0) stepWeight(I, dt);
  const P = stepMoves(I, dt, CAST_MOVES, can(I), CAST_EVERY, dt > 0 && walk < 0.05 && !F.talk && !F.film && !G.cutscene);
  if (!(dt > 0)) dropMove(I);
  // the hips over one leg, the feet planted: each leg is solved back to where its foot stands
  const s = I.s * on, x = s * WEIGHT.x, roll = s * WEIGHT.roll, y = -(SINK + Math.abs(s) * 0.006 + P.dip) * on, c = Math.cos(roll), sn = Math.sin(roll);
  R.hips.position.x = x; R.hips.position.y = I.y + y; R.hips.rotation.z = roll;
  [R.legL, R.legR].forEach((L, i) => {
    const J = L.hip.position, fx = J.x + I.foot[i].x - x, fy = J.y - (DIM.thigh + DIM.shin) - y, fz = I.foot[i].z;
    const px = fx * c + fy * sn - J.x, py = -fx * sn + fy * c - J.y;   // (into the tipped hips' own frame)
    const [hip, knee, out, ank] = solveLeg(fz, py, px, 0), h = L.hip.rotation, w = on;
    h.set(h.x + (hip - h.x) * w, 0, h.z + (out - h.z) * w); L.knee.rotation.x += (knee - L.knee.rotation.x) * w; L.ank.rotation.x = ank * w;
  });
  // the trunk stands up out of them, the shoulders tipping back the other way, and the head stays level
  R.torso.rotation.z = -roll * 1.35; R.head.rotation.z = -roll * 0.1;
  const S = I.S;
  R.torso.rotation.x += (S.lean || 0) * on;
  R.chest.rotation.x += P.chest[0]; R.chest.rotation.y += P.chest[1]; R.chest.rotation.z += P.chest[2];
  R.head.rotation.x += P.head[0]; R.head.rotation.y += P.head[1]; R.head.rotation.z += P.head[2];
  // the arms: the stand's, let go of by whichever is talking or walking, and a small move's over that
  for (const [n, arm, side] of [['L', R.armL, -1], ['R', R.armR, 1]]){
    if (S[n]) hand(arm, side, S[n], S.pole, on * (1 - (S.talk.includes(n) ? Math.min(1, g * 1.3) : 0)), breath * 0.004);
    if (P[n].k) hand(arm, side, P[n].at, (I.m && I.m.pole) || MOVE_POLE, P[n].k * on);
  }
}
