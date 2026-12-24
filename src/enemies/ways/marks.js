// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAYS' MARKS: the rings, strips and threads that show what a side is up to. Inked like everything else on the field
   (fx/friend.js: a squadmate's ring): one strong colour over a near-black edge, so they read on snow and sand as well as in
   the dark, where a glow alone washes out.
   They are drawn afresh every frame: call one for as long as it should be there, and what nobody called for is put away
   (endMarks, enemies/ways.js drawWays). Nothing here belongs to a foe, so there is nothing to clean up after one. */

import * as THREE from 'three';
import { scene } from '../../engine/renderer.js';

const INK = 0x07060a, UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
const flat = (geo) => geo.rotateX(-Math.PI / 2);
const RING = [flat(new THREE.RingGeometry(0.79, 1.06, 40)), flat(new THREE.RingGeometry(0.85, 1, 40))];
const DISC = flat(new THREE.CircleGeometry(1, 32)), STRIP = flat(new THREE.PlaneGeometry(1, 1));
const TUBE = [new THREE.CylinderGeometry(1.9, 1.9, 1, 8, 1, true), new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.CylinderGeometry(0.34, 0.34, 1, 6, 1, true)];
const mat = (color, side, o = -2) => new THREE.MeshBasicMaterial({ color, transparent: true, side, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: o, polygonOffsetUnits: o });
const mesh = (geo, m, order) => { const o = new THREE.Mesh(geo, m); o.renderOrder = order; o.frustumCulled = false; o.userData.noBake = true; return o; };

const MAKE = {
  ring: () => [mesh(RING[0], mat(INK, THREE.FrontSide, -1), 2), mesh(RING[1], mat(INK, THREE.FrontSide), 3)],
  disc: () => [mesh(DISC, mat(INK, THREE.FrontSide), 3)],
  strip: () => [mesh(STRIP, mat(INK, THREE.FrontSide, -1), 2), mesh(STRIP, mat(INK, THREE.FrontSide), 3)],
  thread: () => [mesh(TUBE[0], mat(INK, THREE.BackSide), 3), mesh(TUBE[1], mat(INK, THREE.FrontSide), 4), mesh(TUBE[2], mat(0xffffff, THREE.FrontSide), 5)],
};
const pool = {}, used = {};
for (const k in MAKE){ pool[k] = []; used[k] = 0; }
function next(kind){
  const L = pool[kind], M = L[used[kind]] || (L[used[kind]] = MAKE[kind]());
  used[kind]++;
  for (const m of M){ if (m.parent !== scene) scene.add(m); m.visible = true; }
  return M;
}
export function endMarks(){
  for (const k in pool){ const L = pool[k]; for (let i = used[k]; i < L.length; i++) for (const m of L[i]) m.visible = false; used[k] = 0; }
}

// a ring on the floor round p, r metres across its middle
export function ringMark(p, r, color, op = 0.9){
  const [ink, ring] = next('ring');
  for (const m of [ink, ring]){ m.position.set(p.x, p.y + 0.06, p.z); m.scale.setScalar(r); }
  ink.material.opacity = op * 0.66; ring.material.opacity = op; ring.material.color.setHex(color);
}
// ...filled
export function discMark(p, r, color, op = 0.35){
  const [d] = next('disc');
  d.position.set(p.x, p.y + 0.055, p.z); d.scale.setScalar(Math.max(0.01, r)); d.material.opacity = op; d.material.color.setHex(color);
}
// a strip on the floor between two points, w metres wide
export function stripMark(a, b, w, color, op = 0.8){
  const M = next('strip'), dx = b.x - a.x, dz = b.z - a.z, y = Math.max(a.y, b.y) + 0.065, len = Math.hypot(dx, dz) || 0.01, turn = Math.atan2(dx, dz);
  M.forEach((m, i) => { m.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2); m.rotation.y = turn; m.scale.set(i ? w : w + 0.12, 1, i ? len : len + 0.12); });
  M[0].material.opacity = op * 0.66; M[1].material.opacity = op; M[1].material.color.setHex(color);
}
// a thread in the air between two points, r metres thick from its middle
export function threadMark(a, b, r, color, op = 0.9){
  const M = next('thread');
  _d.set(b.x - a.x, b.y - a.y, b.z - a.z);
  const len = _d.length() || 1e-3;
  _d.multiplyScalar(1 / len);
  for (const m of M){ m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(UP, _d); m.scale.set(r, len, r); }
  M[0].material.opacity = op * 0.5; M[1].material.opacity = op; M[1].material.color.setHex(color); M[2].material.opacity = op;
}
