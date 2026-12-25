// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PHOTO MODE'S CAMERA: free of the hero, on real time while the fight stands still. It starts from the very view the game was
// paused on and hands that view back when it is done (engine/camera.js keeps it). It passes through walls and people, since the
// best spot is often behind one, but it stays out of the ground and on a long leash from the hero.

import * as THREE from 'three';
import { shared } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { PHOTO_CAM as C } from '../data/photo.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const L = { on: false, pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, fov: 60, vel: new THREE.Vector3(), leash: C.leash, last: 0 };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), from = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 60 };
export const lens = L;
// what is asked of it this frame: x right, y up, z ahead (-1..1 each), and held fast
export const go = { x: 0, y: 0, z: 0, fast: false };

export function openLens(){ L.on = false; L.vel.set(0, 0, 0); go.x = go.y = go.z = 0; shared.photoCam = step; }
export function closeLens(){ L.on = false; shared.photoCam = null; }
function begin(view){
  from.pos.copy(view.pos); from.quat.copy(view.quat); from.fov = view.fov;
  L.on = true; L.last = performance.now(); L.leash = Math.max(C.leash, view.pos.distanceTo(playerPos()) + 10);
  resetLens();
}
export function resetLens(){
  _e.setFromQuaternion(from.quat, 'YXZ');
  L.pos.copy(from.pos); L.pitch = _e.x; L.yaw = _e.y; L.roll = _e.z; L.fov = clamp(from.fov, C.fov[0], C.fov[1]); L.vel.set(0, 0, 0);
}
export function turnLens(yaw, pitch){   // (a long lens turns slower, so the picture moves by as much)
  const c = Math.cos(L.roll), s = Math.sin(L.roll), y = yaw * c - pitch * s, p = pitch * c + yaw * s;   // (with the camera on its side, along its own sides)
  L.yaw += y / Math.max(0.25, Math.cos(L.pitch)); L.pitch = clamp(L.pitch + p, -C.pitch, C.pitch);
}
export const tiltLens = (r) => { L.roll = clamp(r, -C.roll, C.roll); };
export const zoomLens = (k) => { L.fov = clamp(L.fov * k, C.fov[0], C.fov[1]); };
// the zoom as the panel's slider has it: 0 the widest, 100 the longest, even steps of the same strength
export const zoomShare = () => 100 * Math.log(C.fov[1] / L.fov) / Math.log(C.fov[1] / C.fov[0]);
export const zoomTo = (s) => { L.fov = C.fov[1] * Math.pow(C.fov[0] / C.fov[1], clamp(s, 0, 100) / 100); };

function step(camera, view){
  if (!L.on) begin(view);
  const now = performance.now(), dt = clamp((now - L.last) / 1000, 0, 0.05); L.last = now;
  _e.set(L.pitch, L.yaw, L.roll, 'YXZ'); camera.quaternion.setFromEuler(_e);
  // ahead is where it looks, right is level, up is straight up
  const near = clamp(L.fov / 60, 0.35, 1), k = C.speed * near * (go.fast ? C.fast : 1), cp = Math.cos(L.pitch);
  _v.set(-Math.sin(L.yaw) * cp * go.z + Math.cos(L.yaw) * go.x, Math.sin(L.pitch) * go.z, -Math.cos(L.yaw) * cp * go.z - Math.sin(L.yaw) * go.x);
  if (_v.lengthSq() > 1) _v.normalize();
  _v.multiplyScalar(k); _v.y += go.y * C.climb * near * (go.fast ? C.fast : 1);
  L.vel.lerp(_v, 1 - Math.exp(-C.ease * dt));
  if (L.vel.lengthSq() < 1e-5) L.vel.set(0, 0, 0);
  L.pos.addScaledVector(L.vel, dt);
  const pp = playerPos();
  _v.copy(L.pos).sub(pp); if (_v.length() > L.leash) L.pos.copy(pp).add(_v.setLength(L.leash));
  L.pos.y = Math.max(L.pos.y, Math.min(from.pos.y, groundAt(L.pos.x, L.pos.z, L.pos.y) + C.floor));
  camera.position.copy(L.pos);
  if (camera.fov !== L.fov){ camera.fov = L.fov; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
}
