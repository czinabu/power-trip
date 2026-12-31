// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* DOWN ON ONE KNEE — how somebody very large talks to somebody very small. player.kneel = {} asks for it and null lets it
   go (a scene of the Mandalorian's story: game/film-found.js; a word with Rook in play: game/finding.js); { reach: 1 } has
   the weapon hand held out, palm up, for a small one to take, { hand } his other hand up at a point in the world (knocking
   on what the first is holding: game/snatch.js), { look } his eyes on one, and { lean } leans him over what is in front of
   him (rad). The pose is laid over whatever the body was doing, after
   everything else has posed it (player/animation.js), eased both ways, and any hero can: the legs are solved to the rig's
   own lengths. A step, a jump or a blow gets him straight up again. */

import * as THREE from 'three';
import { G, player, isGunner } from '../../state.js';
import { clamp } from '../../utils.js';
import { DIM } from '../model/rig.js';
import { ANK, solveLeg } from './gait.js';
import { solveArm } from './ik.js';

export const KNEEL = { down: 1.5, up: 2.4, reach: 2.6, lean: 0.13 };   // per second: how fast down, back up, and the hand out · the trunk's lean over the knee (rad)
const LOOK = { rate: 4.5, turn: 0.75, down: 0.62, up: -0.35, eyes: 0.17 };   // how quickly his head comes round · how far it goes (rad) · how high his eyes are over his neck (m)
const KNEE = 0.085, TIP = 0.1, HEEL = 0.17;   // the back knee's height off the floor, its thigh's tilt, and that heel's height behind it
const HIP = KNEE + DIM.thigh * Math.cos(TIP);   // so the hips stand here
const FRONT = solveLeg(0.47, -(HIP - ANK), -0.03, 0);   // the front foot flat, its shin upright
const BACK = Math.PI / 2 + Math.asin((HEEL - KNEE) / DIM.shin);
const smooth = (k) => k * k * (3 - 2 * k), to = (a, b, t) => a + (b - a) * t;
const lay = (J, x, y, z, s) => { J.rotation.x = to(J.rotation.x, x, s); J.rotation.y = to(J.rotation.y, y, s); J.rotation.z = to(J.rotation.z, z, s); };

const _at = new THREE.Vector3(), _eye = new THREE.Vector3(), _p = new THREE.Vector3(), _pole = new THREE.Vector3(), _qs = new THREE.Quaternion(), _qe = new THREE.Quaternion();

// the hips and legs of it, on any rig, s of the way down
function kneelLegs(R, vis, s){
  R.hips.position.y = to(R.hips.position.y, HIP + 0.06, s); R.hips.position.x *= 1 - s; R.hips.position.z *= 1 - s;
  lay(R.hips, 0, 0, 0, s); lay(vis, vis.rotation.x * (1 - s), vis.rotation.y, vis.rotation.z * (1 - s), 1);
  lay(R.legL.hip, FRONT[0], 0, FRONT[2], s); lay(R.legL.knee, FRONT[1], 0, 0, s); lay(R.legL.ank, FRONT[3], 0, 0, s);
  lay(R.legR.hip, -TIP, 0, 0.1, s); lay(R.legR.knee, BACK + TIP, 0, 0, s); lay(R.legR.ank, -0.55, 0, 0, s);
}
// somebody else on one knee (a figure's `lay`: game/cast.js), beaten: leaning on it, the head low
export function kneelRig(R, vis, k, low = 0.3){
  const s = smooth(k); if (s <= 0) return; kneelLegs(R, vis, s); lay(R.torso, KNEEL.lean + low, 0, 0, s); lay(R.chest, 0.05, 0, 0, s);
  lay(R.armL.sh, -0.62, -0.1, 0.02, s); lay(R.armL.el, -0.62, 0, 0, s); lay(R.armL.wr, 0.25, 0, 0, s); lay(R.armR.sh, -0.35, 0.05, -0.1, s); lay(R.armR.el, -0.4, 0, 0, s); lay(R.armR.wr, 0.1, 0, 0, s);
}
export const kneeling = () => player._kneel || 0;
export function kneelPose(dt, vis, R){
  const Q = player.kneel, still = G.cutscene || player.grounded && Math.hypot(player.moveVel.x, player.moveVel.z) < 0.6 && !(player.atkT > 0) && !player.firing && !player.blockHeld;
  if (Q && !still) player.kneel = null;
  const want = player.kneel ? 1 : 0, cur = player._kneel || 0;
  const k = player._kneel = want > cur ? Math.min(1, cur + dt * KNEEL.down) : Math.max(0, cur - dt * KNEEL.up * (still ? 1 : 3));
  const h = player._kneelHand = to(player._kneelHand || 0, want && player.kneel.reach ? 1 : 0, Math.min(1, dt * KNEEL.reach));
  if (k <= 0) return;
  const s = smooth(k), free = !isGunner() || player.weapon === 'fists' || player.weapon === 'darksaber' || player.bare;
  kneelLegs(R, vis, s);
  const over = player._kneelLean = to(player._kneelLean || 0, want && player.kneel.lean || 0, Math.min(1, dt * 3)); lay(R.torso, KNEEL.lean + 0.1 * h + over, 0, 0, s); lay(R.chest, 0.05, 0, 0, s); R.head.rotation.x = to(R.head.rotation.x, 0.16, s);
  // one forearm on the knee; the other hand hanging, or held out
  lay(R.armL.sh, -0.62, -0.1, 0.02, s); lay(R.armL.el, -0.62, 0, 0, s); lay(R.armL.wr, 0.25, 0, 0, s);
  if (free){ lay(R.armR.sh, to(-0.1, -0.86, h), 0.05, to(-0.1, -0.02, h), s); lay(R.armR.el, to(-0.35, -0.55, h), 0, 0, s); lay(R.armR.wr, to(0.1, 0.3, h), to(0, 1.3, h), 0, s); }
  const Q2 = player.kneel, n = player._kneelTo = to(player._kneelTo || 0, Q2 && Q2.hand ? 1 : 0, Math.min(1, dt * 7)) * s;
  if (Q2 && Q2.hand) _at.copy(Q2.hand);
  if (n > 0.01){
    R.chest.updateWorldMatrix(true, false); R.chest.worldToLocal(_p.copy(_at)); _qs.copy(R.armL.sh.quaternion); _qe.copy(R.armL.el.quaternion);
    solveArm(R.armL, _p, _pole.set(-0.9, -0.5, 0)); R.armL.sh.quaternion.slerpQuaternions(_qs, R.armL.sh.quaternion.clone(), n); R.armL.el.quaternion.slerpQuaternions(_qe, R.armL.el.quaternion.clone(), n); lay(R.armL.wr, 0, 0, 0, n);
  }
  // his head last, from wherever the trunk has left it
  const e = player._kneelLook = to(player._kneelLook || 0, Q2 && Q2.look ? 1 : 0, Math.min(1, dt * LOOK.rate)); if (Q2 && Q2.look) _eye.copy(Q2.look);
  if (e > 0.01) headTo(R, _eye, e * s);
}
// his head turned to a point in the world, k of the way (as far as a neck goes)
export function headTo(R, at, k){
  R.chest.updateWorldMatrix(true, false); R.chest.worldToLocal(_p.copy(at)); _p.y -= DIM.headY + LOOK.eyes;
  R.head.rotation.y = to(R.head.rotation.y, clamp(Math.atan2(_p.x, _p.z), -LOOK.turn, LOOK.turn), k);
  R.head.rotation.x = to(R.head.rotation.x, clamp(-Math.atan2(_p.y, Math.hypot(_p.x, _p.z)), LOOK.up, LOOK.down), k);
}
