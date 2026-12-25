// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOLDING ON — both feet dug in, leaning back, and everything on the line. player.haul = { to } asks for it (to: the
   point in the world the line runs to) and null lets it go; { to, heave: 0..1 } drops the weight into one long pull. The
   Mandalorian and the ARC trooper have a cord in both fists; a Jedi has the Force, so both hands are out, open, after what
   it holds. Laid over whatever the body was doing, after everything else has posed it (player/animation.js), the legs and
   arms solved to the rig's own lengths. (game/snatch.js: the line on the ship that has Rook.) */

import * as THREE from 'three';
import { player, isGunner } from '../../state.js';
import { DIM } from '../model/rig.js';
import { ANK, solveLeg } from './gait.js';
import { solveArm } from './ik.js';

export const HAUL = { on: 7, off: 5, drop: 0.2, back: 0.2, lean: 0.34, heave: { drop: 0.12, back: 0.14, lean: 0.2 }, feet: [[0.36, 0.1], [-0.06, 0.14]] };   // per second on and off · the hips down and back (m), the trunk back off the line (rad), and as much again at the bottom of a pull · each foot ahead of where he stood, and out
const to = (a, b, t) => a + (b - a) * t, smooth = (k) => k * k * (3 - 2 * k);
const lay = (J, x, y, z, s) => { J.rotation.x = to(J.rotation.x, x, s); J.rotation.y = to(J.rotation.y, y, s); J.rotation.z = to(J.rotation.z, z, s); };
const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _pole = new THREE.Vector3(), _qs = new THREE.Quaternion(), _qe = new THREE.Quaternion();

export const hauling = () => player._haul || 0;
// where the line leaves his hands (world)
export function haulHands(out){ const R = player.rig; if (!R) return null; R.armL.wr.updateWorldMatrix(true, false); return R.armL.wr.localToWorld(out.set(0, -0.08, 0.03)); }
export function haulPose(dt, vis, R){
  const Q = player.haul, k = player._haul = to(player._haul || 0, Q ? 1 : 0, 1 - Math.exp(-dt * (Q ? HAUL.on : HAUL.off)));
  if (Q) player._haulTo = Q.to;
  if (k < 0.004 || !player._haulTo){ player._haul = 0; return; }
  const s = smooth(k), h = player._heave = to(player._heave || 0, Q ? Q.heave || 0 : 0, 1 - Math.exp(-dt * 12)), V = HAUL.heave;
  const y = DIM.hipY - HAUL.drop - V.drop * h, z = -HAUL.back - V.back * h, lean = HAUL.lean + V.lean * h;
  R.hips.position.y = to(R.hips.position.y, y, s); R.hips.position.z = to(R.hips.position.z, z, s); R.hips.position.x *= 1 - s;
  lay(R.hips, 0, 0, 0, s); lay(vis, 0, 0, 0, s);
  // the front foot out ahead on its heel, the back one under him
  [[R.legL, 0, -1], [R.legR, 1, 1]].forEach(([leg, i, side]) => {
    const [fz, fx] = HAUL.feet[i], S = solveLeg(fz - z, -(y - 0.06 - ANK) + (i ? 0 : 0.02), side * fx, i ? 0 : -0.2);
    lay(leg.hip, S[0], 0, S[2], s); lay(leg.knee, S[1], 0, 0, s); lay(leg.ank, S[3], 0, 0, s);
  });
  lay(R.torso, -lean * 0.62, 0, 0, s); lay(R.chest, -lean * 0.38, 0, 0, s);
  // his hands on the line, one behind the other: out along it, and hauled in to the hip as he pulls
  R.chest.updateWorldMatrix(true, false);
  R.chest.worldToLocal(_d.copy(player._haulTo)); _a.set(0.02, 0.02 - 0.12 * h, 0.12); _d.sub(_a).normalize();
  const cord = isGunner(), out = cord ? 0.47 - 0.17 * h : 0.6;
  for (const [arm, side, far] of [[R.armL, -1, out], [R.armR, 1, cord ? out - 0.24 : out - 0.04]]){
    _qs.copy(arm.sh.quaternion); _qe.copy(arm.el.quaternion);
    _p.copy(_a).addScaledVector(_d, far); if (!cord) _p.x += side * 0.17;
    solveArm(arm, _p, _pole.set(side * 0.8, -0.7, 0));
    arm.sh.quaternion.slerpQuaternions(_qs, arm.sh.quaternion.clone(), s); arm.el.quaternion.slerpQuaternions(_qe, arm.el.quaternion.clone(), s);
    lay(arm.wr, cord ? 0.1 : -0.7, 0, 0, s);
  }
  // his eyes on the far end of it
  const up = Math.atan2(_d.y, Math.hypot(_d.x, _d.z)); R.head.rotation.x = to(R.head.rotation.x, -up * 0.8, s); R.head.rotation.y *= 1 - s;
}
