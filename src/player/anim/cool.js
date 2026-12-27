// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT HIS HANDS DO WITH THE FIGHT OVER (game/aura.js): the Mandalorian turns his pistol over on his finger on its way down;
   the trooper flicks a charge back over his shoulder without looking round. player.cool = { kind, t } asks for it; the timings
   are data/aura.js HANDS. Laid over whatever the arms were doing, and gone the moment he fires, aims or strikes.
   Everything is in chest space (+x his right, +y up, +z ahead), like the gadgets (anim/gadgetpose.js). */

import * as THREE from 'three';
import { player } from '../../state.js';
import { AURA } from '../../data/aura.js';
import { solveArm } from './ik.js';
import { curve, at } from './curves.js';

const keyed = (K) => { const T = K.map(k => k[0]); return [1, 2, 3].map(i => curve(T, K.map(k => k[i]))); };
const get = (C, t, out) => out.set(at(C[0], t), at(C[1], t), at(C[2], t));
// [s, x, y, z] of the fist: down at the belt, up past the ear and let go behind it, and the arm falling back
const TOSS = keyed([[0, -0.24, -0.22, 0.26], [0.14, -0.27, -0.12, 0.4], [0.28, -0.32, 0.42, 0.34], [0.38, -0.36, 0.72, -0.06], [0.52, -0.42, 0.6, -0.16], [0.8, -0.36, 0.05, 0.16], [1.05, -0.3, -0.3, 0.12]]);
// the gun hand, off the target, up by the ribs for the turn, and down to the holster
const TWIRL = keyed([[0, 0.24, 0.1, 0.56], [0.16, 0.3, 0.02, 0.46], [0.5, 0.33, -0.08, 0.4], [0.8, 0.32, -0.3, 0.16], [1.05, 0.31, -0.36, 0.08]]);
// [s, chest turn, lean, head turn]: he looks a little toward the shoulder it goes over, and never behind him
const T_BODY = keyed([[0, 0, 0, 0], [0.16, -0.14, 0.05, 0], [0.38, 0.2, -0.06, -0.14], [0.6, 0.12, -0.02, -0.08], [1.05, 0, 0, 0]]);
const _h = new THREE.Vector3(), _b = new THREE.Vector3(), _pole = new THREE.Vector3(), _s = new THREE.Quaternion(), _e = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0), _q = new THREE.Quaternion();
const ss = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

let spun = null;   // the gun turned last frame, and how it lay before: put back before the pose aims it again
export function coolReset(){ if (spun){ spun[0].quaternion.copy(spun[1]); spun = null; } }
export function coolPose(dt, R){
  const Q = player.cool; if (!Q) return;
  const D = AURA.hands[Q.kind]; Q.t += dt;
  if (Q.t >= D.time || player.firing || player.zoom || player.aiming > 0 && Q.kind === 'twirl' && Q.t > 0.05 || player.meleeT > 0 || player.dashT > 0 || player.flip){ player.cool = null; return; }
  const t = Q.t, k = ss(0, 0.12, t) * (1 - ss(D.time - 0.28, D.time, t)), toss = Q.kind === 'toss', A = toss ? R.armL : R.armR;
  if (toss){ get(T_BODY, t, _b); R.chest.rotation.y += _b.x * k; R.torso.rotation.x += _b.y * k; R.head.rotation.y += _b.z * k; }
  get(toss ? TOSS : TWIRL, t, _h); _s.copy(A.sh.quaternion); _e.copy(A.el.quaternion);
  solveArm(A, _h, _pole.set(toss ? -0.8 : 0.7, -0.6, -0.35).normalize());
  A.sh.quaternion.copy(_s.slerp(A.sh.quaternion, k)); A.el.quaternion.copy(_e.slerp(A.el.quaternion, k));
  const gun = toss ? null : player.pistols && player.pistols.R;
  if (gun && gun.visible){ spun = [gun, gun.quaternion.clone()]; const u = ss(D.spin[0], D.spin[1], t); gun.quaternion.multiply(_q.setFromAxisAngle(_x, -Math.PI * 2 * D.turns * u)); }
}
