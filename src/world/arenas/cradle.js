// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CRADLE at the end of the warship's reactor deck (world/arenas/destroyer.js): the block of dark metal the vessel was carried in,
// stood on its end with its clamps thrown open, and the shape of a very tall man cut out of it. Nobody is in it.
//
// It stands at the frame's origin and faces +z of it. The walls of the hollow glow: cradleGlow(k, warm) is how much (0 dead, 0.2 as
// you find it, 1 as he speaks: game/warship.js).

import * as THREE from 'three';
import { shared, solids } from '../../state.js';

export const BIG = 1.32;   // times the size below: 3.9 m from his feet to his crown. Nobody's hand is that size
// half of him, from the crown of his head round to between his feet
const HALF = [[0, 2.98], [0.11, 2.95], [0.165, 2.84], [0.15, 2.7], [0.1, 2.62], [0.12, 2.55], [0.36, 2.49], [0.49, 2.38], [0.6, 2.06], [0.76, 1.74], [0.84, 1.6],
  [0.94, 1.47], [1.0, 1.24], [0.95, 1.22], [0.9, 1.35], [0.92, 1.14], [0.865, 1.13], [0.845, 1.33], [0.83, 1.13], [0.775, 1.14], [0.785, 1.35], [0.74, 1.4], [0.68, 1.29], [0.64, 1.32], [0.69, 1.52],
  [0.7, 1.62], [0.6, 1.76], [0.47, 2.02], [0.36, 2.18], [0.3, 1.9], [0.32, 1.6], [0.31, 1.28], [0.25, 0.92], [0.27, 0.74], [0.19, 0.42], [0.27, 0.31], [0.26, 0.26], [0.08, 0.26], [0.07, 0.42], [0.06, 0.9], [0.03, 1.46], [0, 1.5]];
const DEAD = new THREE.Color(0x0c0a12), DIM = new THREE.Color(0x7a4ad8), HOT = new THREE.Color(0xd8b8ff);

export function buildCradle(K, [x, z], yaw, { plate, dark, metal, picture }){
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; g.scale.setScalar(BIG); shared.arenaGroup.add(g);
  const add = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; m.userData.passThrough = true; g.add(m); return m; };
  const box = (w, h, d, mat, ...at) => add(new THREE.BoxGeometry(w, h, d), mat, ...at);
  // the block, with him cut out of it
  const s = new THREE.Shape([[-1.2, 0.14], [1.2, 0.14], [1.3, 0.5], [1.3, 2.7], [0.75, 3.42], [-0.75, 3.42], [-1.3, 2.7], [-1.3, 0.5]].map(p => new THREE.Vector2(...p)));
  s.holes.push(new THREE.Path([...HALF, ...HALF.slice(1, -1).reverse().map(([a, b]) => [-a, b])].map(p => new THREE.Vector2(...p))));
  // the light is at the bottom of it: brightest in the crease where its walls meet its back, and gone by the time it is out
  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false }), D = 0.42, ext = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 1, steps: 5 });
  { const p = ext.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(0.05 + 0.95 * Math.pow(1 - p.getZ(i) / D, 1.7), i * 3, i * 3 + 3); ext.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const face = plate.clone(); const block = add(ext, [face, glow], 0, 0, -D); block.userData.noBake = block.userData.noDetail = true;
  { const back = new THREE.PlaneGeometry(2.5, 3.2, 10, 14), p = back.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(0.08 + 0.2 * Math.max(0, 1 - Math.hypot(p.getX(i) / 0.9, (p.getY(i) - 0.55) / 1.5)), i * 3, i * 3 + 3); back.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = add(back, glow, 0, 1.78, -0.4); m.castShadow = false; m.userData.noBake = true; }
  // what holds it up: a frame whose sides hide the block's own, and its foot
  for (const e of [-1, 1]){ box(0.34, 3.7, 0.9, dark, e * 1.46, 1.85, -0.34); box(0.12, 3.3, 0.12, metal, e * 1.36, 1.85, 0.1); box(1.02, 0.24, 0.84, dark, e * 1.05, 3.12, -0.36, 0, 0, -e * 0.92); }
  box(1.9, 0.34, 0.9, dark, 0, 3.58, -0.34); box(3.3, 0.16, 1.0, dark, 0, 0.08, -0.36); box(3.3, 3.7, 0.2, dark, 0, 1.85, -0.72);
  // the clamps that held him, thrown open
  for (const e of [-1, 1]) for (const [y, w] of [[2.32, 0.62], [1.05, 0.5]]){ box(0.2, 0.3, 0.3, metal, e * 1.56, y, 0.16); box(0.16, 0.22, w, metal, e * 1.72, y, 0.3 + w * 0.42, 0, e * 0.62, 0); box(0.3, 0.26, 0.12, plate, e * (1.72 + w * 0.52), y, 0.34 + w * 0.82, 0, e * 0.62 + 0.5 * e, 0); }
  // cables up into the dark over it, and the ends of two that were cut
  for (const [px, r] of [[-0.6, 0.07], [-0.2, 0.1], [0.24, 0.1], [0.62, 0.07]]) add(new THREE.CylinderGeometry(r, r, 5.2, 7), dark, px, 6.2, -0.5, 0.05, 0, px * 0.12);
  for (const e of [-1, 1]) add(new THREE.TorusGeometry(0.42, 0.05, 6, 12, 2.4), dark, e * 1.5, 0.42, 0.34, 0, e * 0.8, e > 0 ? 0.2 : 0.6);
  picture(g); g.traverse(m => { m.userData.passThrough = true; });
  const c = Math.cos(yaw), t = Math.sin(yaw); solids.push({ x: x - 0.36 * BIG * t, z: z - 0.36 * BIG * c, hx: 1.66 * BIG, hz: 0.48 * BIG, h: 3.7 * BIG, box: true });
  shared.cradle = { g, glow, k: 0.2 }; cradleGlow(0.2);
}
const _c = new THREE.Color();
export function cradleGlow(k, hot = 0){ const C = shared.cradle; if (!C) return; C.k = k; C.glow.color.copy(_c.copy(DEAD).lerp(DIM, Math.min(1, k)).lerp(HOT, hot)); }
