// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE OF THE NINE (data/the-nine.js), stood on the field: the same child in every chapter of CROSSED OUT that has them in it.

import * as THREE from 'three';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { facePoint } from '../enemies/outfit.js';
import { EYE_AT } from '../enemies/detail.js';

export function nineChild(K){
  const m = makeEvacuee('youngling', K.seed); m.userData.noBake = true; m.rotation.order = 'YXZ'; m.traverse(o => { if (o.isMesh) o.castShadow = true; }); return m;
}
// what is left in the eyes of one who was taught to be angry (data/ash-road.js)
let mat = null;
export function nineEyes(m){
  const hd = m.userData.head; if (!hd || m.userData.sith) return; m.userData.sith = true; mat = mat || new THREE.MeshBasicMaterial({ color: 0xffb818, toneMapped: false });
  for (const s of [-1, 1]){ const [x, y, z] = facePoint([EYE_AT[0] * s, EYE_AT[1], EYE_AT[2]]), e = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 8).scale(1, 0.8, 0.4), mat);
    e.position.set(x * 1.42, y * 1.42 - 0.055, z * 1.42); e.userData.noBake = true; hd.add(e); }   // (a child's head: enemies/civilian.js)
}
// ...and on the hands of one who held the others back from the fire: bound up to the wrist
let cloth = null;
export function nineHands(m){
  const u = m.userData; if (u.bound) return; u.bound = true; cloth = cloth || new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.96 });
  for (const a of [u.offArm, u.offArmR]){ const f = a && a.children.find(o => o.name && o.name.startsWith('fore:')); if (!f) continue;
    for (const [y, r, h, t] of [[-0.24, 0.074, 0.16, 0.1], [-0.35, 0.082, 0.13, -0.12], [-0.44, 0.07, 0.1, 0.05]]){ const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, h, 10), cloth); q.position.set(0, y, 0.01); q.rotation.z = t; q.userData.noBake = true; f.add(q); } }
}
