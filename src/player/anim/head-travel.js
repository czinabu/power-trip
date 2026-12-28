// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A visual-only gaze stabilizer for grounded travel. Keep the intentional
// horizontal gaze, but counter the inherited upper-body pitch and roll in world
// space. Leave a little movement for the weight of each step; never level a
// recoil, cut, dodge, authored scene or reticle pose.

import * as THREE from 'three';

const _up = new THREE.Vector3(0, 1, 0), _forward = new THREE.Vector3(), _right = new THREE.Vector3(), _vertical = new THREE.Vector3();
const _inverse = new THREE.Matrix4(), _basis = new THREE.Matrix4(), _target = new THREE.Quaternion(), _identity = new THREE.Quaternion();
const state = new WeakMap();
const STABILIZE = 0.72, MAX_CORRECTION = 0.36, MAX_LOCAL = 1.45; // rad; do not pull the neck through its usual looking limits

// Exported for a small offline rig test. Work with axes (not a quaternion
// extracted from matrixWorld): the hero rig intentionally has a negative X
// scale, and the same algorithm must also work for the unmirrored stand-ins.
export function horizonTarget(head, out){
  if (!head.parent) return false;
  head.updateWorldMatrix(true, false);
  _forward.set(0, 0, 1).transformDirection(head.matrixWorld);
  _forward.y = 0;
  if (_forward.lengthSq() < 1e-6) return false; // looking vertically; nothing meaningful to project
  _forward.normalize();
  _inverse.copy(head.parent.matrixWorld).invert();
  _forward.transformDirection(_inverse);
  _vertical.copy(_up).transformDirection(_inverse);
  _right.crossVectors(_vertical, _forward).normalize();
  _vertical.crossVectors(_forward, _right).normalize();
  out.setFromRotationMatrix(_basis.makeBasis(_right, _vertical, _forward));
  return true;
}

// Undo the layer before older animation layers (e.g. recoil) are reset. Keep
// the original Euler as well as the shown quaternion so damping resumes from
// the exact authored value, not one we've re-expressed through a new Euler.
export function headTravelOff(R){
  const s = state.get(R);
  if (!s || !s.applied) return;
  s.applied = false;
  if (Math.abs(R.head.quaternion.dot(s.shown)) > 0.999999) R.head.rotation.copy(s.raw);
}

export function headTravelOn(R, p, scene, dt){
  if (!R?.head || !(dt > 0)) return;
  let s = state.get(R);
  if (!s) state.set(R, s = { raw: new THREE.Euler(), shown: new THREE.Quaternion(), offset: new THREE.Quaternion(), weight: 0, applied: false });
  const groundedTravel = scene.mode === 'play' && !scene.cutscene && p.grounded && !(p.flip || p.ride || p.slamming || p.airCut || p.airDive || p.wallRun || p.hang || p.mantle || p._wall?.w > 0.01 ||
    p.atkT > 0 || p.meleeT > 0 || p.dashT > 0 || p.castT > 0 || p.judgeT > 0 || p.kickT > 0 || p.palmT > 0 || p.darkT > 0 || p.slideT > 0 || p.flinchT > 0 || p.landT > 0 || p.slamLandT > 0 ||
    p.backRun || p.cover || p.downed || p.fin || p.saberLock || p.clinch ||
    p.flaming || p.missileT > 0 || p.gadget || p.leash || p.grappleActive || p.mendT > 0 || p.deflectAnim ||
    p.acting || p.pose || p.rise || p.sit || p.kneel || p.haul || p.touch || p._sit > 0.01 || p._kneel > 0.01 || p._haul > 0.01 || p._touchE > 0.01);
  const aiming = p.blockHeld || p.zoom || p.aiming > 0 || p.firing;
  if (!groundedTravel){ s.weight = 0; s.offset.identity(); return; }
  if (aiming){
    // The weapon pose owns the next frame, but a runner's neck cannot lose
    // its old compensation in a single shot frame. Release only the last
    // visual offset over a short beat; never recompute it while aiming.
    s.weight = 0;
    s.offset.slerp(_identity, 1 - Math.exp(-20 * dt));
    if (s.offset.angleTo(_identity) < 1e-4){ s.offset.identity(); return; }
    s.raw.copy(R.head.rotation); R.head.quaternion.multiply(s.offset);
    s.shown.copy(R.head.quaternion); s.applied = true;
    return;
  }
  const gait = Math.max(0, Math.min(1, p._gait?.w || 0));
  s.weight += (gait - s.weight) * (1 - Math.exp(-12 * dt));
  if (s.weight < 1e-3 || !horizonTarget(R.head, _target)){ s.offset.identity(); return; }
  const h = R.head, correction = h.quaternion.angleTo(_target);
  if (correction < 1e-5){ s.offset.identity(); return; }
  // Preserve a little head movement, and bound the correction in neck space.
  // Beyond this guard, an unusual authored pose owns the head instead.
  const neck = Math.max(h.quaternion.angleTo(_identity), _target.angleTo(_identity));
  const range = Math.max(0, Math.min(1, (MAX_LOCAL - neck) / 0.25));
  if (!range){ s.offset.identity(); return; }
  s.raw.copy(h.rotation); s.offset.copy(h.quaternion).invert();
  h.quaternion.slerp(_target, s.weight * STABILIZE * range * Math.min(1, MAX_CORRECTION / correction));
  s.offset.multiply(h.quaternion); s.shown.copy(h.quaternion); s.applied = true;
}
