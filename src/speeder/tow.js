// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A SPEEDER TOWS on the salt (speeder/free.js towing): a sled stacked with salt blocks, or a brush of thorn as wide as a trail

import * as THREE from 'three';
import { toonUnique } from '../world/ink.js';

const mats = {}, M = (c) => mats[c] || (mats[c] = toonUnique(c)), box = (g, w, h, d, x, y, z, c, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
export function towMesh(kind){
  const g = new THREE.Group(); g.name = 'tow-' + kind;
  const rope = (x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 5), M(0x8a6a48)); m.position.set(x * 0.55, 0.42, 2.2); m.rotation.set(Math.PI / 2 - 0.1, 0, x * 0.16); g.add(m); };
  rope(-0.6); rope(0.6);
  if (kind === 'sled'){
    for (const s of [-0.5, 0.5]) box(g, 0.14, 0.16, 2.7, s, 0.08, -0.1, 0x553422); box(g, 1.35, 0.1, 2.3, 0, 0.22, -0.2, 0x7a5236);
    for (const [x, y, z, r] of [[-0.33, 0.52, 0.45, 0.05], [0.33, 0.52, 0.42, -0.06], [-0.32, 0.52, -0.32, 0], [0.34, 0.52, -0.36, 0.08], [0, 0.52, -1.02, 0.04], [0, 1.02, 0.02, 0.2]]) box(g, 0.58, 0.5, 0.66, x, y, z, 0xf2eae4, r);
    box(g, 1.3, 0.05, 0.1, 0, 0.8, 0.45, 0xb93a2c); box(g, 1.3, 0.05, 0.1, 0, 0.8, -0.35, 0xb93a2c);
  } else {
    box(g, 2.5, 0.14, 0.18, 0, 0.32, 0.7, 0x553422);
    for (let i = 0; i < 17; i++){ const m = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.7, 5), M(i % 3 ? 0x8c8a58 : 0x6e6a44)); m.position.set(-1.2 + i * 0.15, 0.2, -0.05); m.rotation.set(-Math.PI / 2 + 0.16, 0, Math.sin(i * 2.3) * 0.2); m.castShadow = true; g.add(m); }
  }
  return g;
}
