// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VOLLEYS: the fire two rows of soldiers trade across a field (game/front.js). A real bolt is three meshes that everything in the
// fight has to be tested against (enemies/bolts.js); these are only to be seen, so all of them are one instanced mesh. What one
// of them does when it gets there is up to whoever fired it. Any shot at a hero is a real bolt.
//
//   volley(from, to, color, speed, done)     from, to: { x, y, z } · done(x, y, z) as it lands · updateVolleys(dt) once a frame

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { shared } from '../state.js';

const N = 128, LEN = 1.5;
let im = null, live = 0;
const S = [];   // { x, y, z, dx, dy, dz, left, v, done, on, t }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
function make(){
  im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.075, LEN, 2, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.userData.noAO = im.userData.noBake = true;
  _m.makeScale(0, 0, 0);
  for (let i = 0; i < N; i++){ im.setMatrixAt(i, _m); im.setColorAt(i, _c.setHex(0xffffff)); S.push({ on: false }); }
}
export function volley(from, to, color, speed, done){
  if (!im) make();
  if (!im.parent) scene.add(im);
  const i = S.findIndex(s => !s.on);
  if (i < 0) return;
  const s = S[i];
  _d.set(to.x - from.x, to.y - from.y, to.z - from.z);
  const l = _d.length();
  if (l < 1) return;
  _d.multiplyScalar(1 / l);
  Object.assign(s, { on: true, x: from.x, y: from.y, z: from.z, dx: _d.x, dy: _d.y, dz: _d.z, left: l, v: speed, done, t: 0 });
  _c.setHex(color); _c.multiplyScalar(1.6); im.setColorAt(i, _c); im.instanceColor.needsUpdate = true;
  live++;
}
export function updateVolleys(dt){
  if (!live) return;
  for (let i = 0; i < N; i++){
    const s = S[i];
    if (!s.on) continue;
    const step = Math.min(s.left, s.v * dt);
    s.x += s.dx * step; s.y += s.dy * step; s.z += s.dz * step; s.left -= step; s.t += dt;
    if (s.left <= 0){ s.on = false; live--; im.setMatrixAt(i, _m.makeScale(0, 0, 0)); if (s.done) s.done(s.x, s.y, s.z); continue; }
    _q.setFromUnitVectors(UP, _d.set(s.dx, s.dy, s.dz)); _p.set(s.x, s.y, s.z);
    im.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(shared.endCam && _p.distanceToSquared(camera.position) < 36 ? 0 : 1)));   // (a scene has the lens: none of them across it)
  }
  im.instanceMatrix.needsUpdate = true;
}
export function clearVolleys(){
  if (!im) return;
  _m.makeScale(0, 0, 0);
  for (let i = 0; i < N; i++){ S[i].on = false; im.setMatrixAt(i, _m); }
  im.instanceMatrix.needsUpdate = true; live = 0; scene.remove(im);
}
export const volleysLive = () => live;
