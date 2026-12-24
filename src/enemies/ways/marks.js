// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAYS' MARKS: the rings, strips and threads that show what a side is up to. Inked like everything else on the field
   (fx/friend.js: a squadmate's ring): one strong colour over a near-black edge, so they read on snow and sand as well as in
   the dark, where a glow alone washes out.
   They are drawn afresh every frame: call one for as long as it should be there, and what nobody called for is put away
   (endMarks, enemies/ways.js drawWays). Nothing here belongs to a foe, so there is nothing to clean up after one.
   The ones on the floor lean with it: half a flat ring is under the ground on a hillside. */

import * as THREE from 'three';
import { scene } from '../../engine/renderer.js';
import { groundAt } from '../../world/collision.js';

const INK = 0x07060a, UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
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

// how the floor leans under p, r metres round it: as far as it goes up on the one side and down on the other (beside a step,
// a ledge or the foot of a hill that is no lean at all, and half a tilted ring would be under the floor)
const both = (up, down) => up * down > 0 ? Math.sign(up) * Math.min(Math.abs(up), Math.abs(down)) : 0;
function lean(p, r){
  const h = (x, z) => groundAt(p.x + x, p.z + z, p.y + 0.8) - p.y;
  return _q.setFromUnitVectors(UP, _d.set(-both(h(r, 0), -h(-r, 0)) / r, 1, -both(h(0, r), -h(0, -r)) / r).normalize());
}
// a ring on the floor round p, r metres from its middle
export function ringMark(p, r, color, op = 0.9){
  const [ink, ring] = next('ring'), q = lean(p, r);
  for (const m of [ink, ring]){ m.position.set(p.x, p.y + 0.06, p.z); m.quaternion.copy(q); m.scale.setScalar(r); }
  ink.material.opacity = op * 0.66; ring.material.opacity = op; ring.material.color.setHex(color);
}
// ...filled
export function discMark(p, r, color, op = 0.35){
  const [d] = next('disc');
  d.position.set(p.x, p.y + 0.055, p.z); d.quaternion.copy(lean(p, Math.max(0.3, r))); d.scale.setScalar(Math.max(0.01, r)); d.material.opacity = op; d.material.color.setHex(color);
}
// a strip on the floor between two points, w metres wide: laid a length at a time, so it goes up and down with the ground
const LAY = 2.5, EDGE = 0.06;
export function stripMark(a, b, w, color, op = 0.8){
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 0.01, n = Math.ceil(len / LAY), turn = Math.atan2(dx, dz), top = Math.max(a.y, b.y) + 0.8;
  let y = groundAt(a.x, a.z, top);
  for (let i = 1; i <= n; i++){
    const Y = groundAt(a.x + dx * i / n, a.z + dz * i / n, top), k = (i - 0.5) / n, run = len / n, l = Math.hypot(run, Y - y), M = next('strip');
    const from = i === 1 ? EDGE : 0, to = i === n ? EDGE : 0, off = (to - from) / 2 / len;   // (the ink shows past its two ends, not at the joins)
    M.forEach((m, c) => { m.position.set(a.x + dx * (c ? k : k + off), (y + Y) / 2 + 0.065, a.z + dz * (c ? k : k + off)); m.rotation.set(-Math.atan2(Y - y, run), turn, 0, 'YXZ'); m.scale.set(c ? w : w + EDGE * 2, 1, c ? l : l + from + to); });
    M[0].material.opacity = op * 0.66; M[1].material.opacity = op; M[1].material.color.setHex(color);
    y = Y;
  }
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
