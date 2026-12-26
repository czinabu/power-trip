// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CONVOY'S HOVER TRUCK (game/twists/convoy.js), facing +z: a plated hull 7.2 m long on four lift pods, a cab, and a bed
   whose floor is 1.46 up. i picks its load and its colours. Its fires (pods, burners, lamps) are a mesh of their own, unlit,
   which goes dark when it's wrecked. */

import * as THREE from 'three';
import { band, bar, box, lathe, loft, rod, yard } from './kit.js';
import { worn } from './crawler.js';
import { inkHull } from '../ink.js';

const PI = Math.PI;
export function buildTruck(i, bare){
  const Y = yard(37 + i), L = yard(3), g = new THREE.Group();
  const B = [{ z: -3.6, w: 1.2, h: 0.24, y: 1.2, c: 0.3 }, { z: -3.4, w: 1.36, h: 0.27, y: 1.18, c: 0.3 }, { z: 2.9, w: 1.36, h: 0.27, y: 1.18, c: 0.3 }, { z: 3.7, w: 1.2, h: 0.24, y: 1.16, c: 0.4 }, { z: 4.2, w: 0.95, h: 0.13, y: 1.08, c: 0.5 }];
  Y.add(loft(B), 'hull'); Y.add(box(2.5, 0.24, 7.0), 'dark', 0, 0.86, 0); for (const z of [-2.0, -0.6, 0.9]) Y.fine(band(B, z, z + 0.05, 0.015), 'dark'); Y.fine(band(B, 3.1, 3.3, 0.015), 'mark');
  const K = [{ z: 1.55, w: 1.14, h: 0.68, y: 2.08, t: 0.86, c: 0.16 }, { z: 2.95, w: 1.18, h: 0.68, y: 2.08, t: 0.86, c: 0.16 }, { z: 3.75, w: 1.06, h: 0.32, y: 1.7, t: 0.9, c: 0.2 }];   // the cab
  Y.add(loft(K), 'hull'); Y.fine(band(K, 1.7, 1.9, 0.015), 'mark'); Y.add(box(2.1, 0.1, 1.5), 'dark', 0, 2.78, 2.2); Y.add(box(1.0, 0.16, 0.5), 'steel', -0.3, 2.88, 1.95);
  Y.fine(bar([0, 2.62, 3.12], [0, 2.1, 3.72], 1.9, 0.06), 'dark'); Y.fine(bar([0, 2.57, 3.2], [0, 2.15, 3.69], 1.7, 0.06), 'glass'); for (const x of [-0.42, 0.42]) Y.fine(bar([x, 2.64, 3.16], [x, 2.1, 3.78], 0.08, 0.08), 'hull');
  for (const s of [-1, 1]){
    Y.fine(box(0.06, 0.5, 0.8), 'dark', s * 1.08, 2.36, 2.5, { rz: s * 0.12 }); Y.fine(box(0.06, 0.38, 0.64), 'glass', s * 1.1, 2.36, 2.5, { rz: s * 0.12 });
    Y.add(box(0.16, 0.3, 2.6), 'mark', s * 1.36, 1.3, -1.6); Y.fine(box(0.05, 0.08, 6.0), 'steel', s * 1.39, 1.06, -0.3);
    for (const y of [1.66, 1.9]) Y.fine(rod(0.03, 0.03, 4.6, 6), 'steel', s * 1.26, y, -1.1); for (let k = 0; k < 6; k++) Y.add(box(0.07, 0.56, 0.07), 'dark', s * 1.26, 1.68, -3.35 + k * 0.92);   // the bed's rails
    L.add(rod(0.13, 0.13, 0.04, 12), 'lamp', s * 0.8, 1.5, 3.98); Y.add(rod(0.13, 0.17, 0.16, 12), 'steel', s * 0.8, 1.5, 3.88); L.add(box(0.2, 0.09, 0.04), 'tail', s * 1.0, 1.3, -3.62);
    Y.add(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), 'steel', s * 1.02, 2.3, 1.42); Y.fine(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 8), 'dark', s * 1.02, 2.2, 1.42);
    for (const z of [-2.4, 2.4]){   // a lift pod on its arm, its fan alight underneath
      Y.add(lathe([[-0.24, 0.36], [-0.2, 0.5], [0.1, 0.6], [0.2, 0.54], [0.26, 0.3]], 16), 'steel', s * 1.2, 0.74, z, { rx: -PI / 2 }); Y.fine(new THREE.TorusGeometry(0.56, 0.045, 5, 18).rotateX(PI / 2), 'mark', s * 1.2, 0.8, z);
      L.add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16), 'fire', s * 1.2, 0.5, z); for (let k = 0; k < 3; k++) Y.fine(box(0.86, 0.05, 0.07), 'dark', s * 1.2, 0.47, z, { ry: k * PI / 3 }); }
    Y.add(lathe([[-0.34, 0.3], [-0.2, 0.33], [0.3, 0.26]], 14), 'steel', s * 0.7, 1.2, -3.72); L.add(rod(0.22, 0.22, 0.05, 14), 'fire', s * 0.7, 1.2, -4.02);
  }
  for (let k = 0; k < 7; k++) Y.fine(box(0.3, 0.36, 0.1), k % 2 ? 'mark' : 'dark', -1.08 + k * 0.36, 1.62, -3.47, { k: 1 }); for (let k = 0; k < 4; k++) Y.fine(box(1.1, 0.035, 0.04), 'dark', 0, 1.62 - k * 0.07, 3.86 + k * 0.01);
  if (!bare){   // its load: a ribbed container under straps, a crate, two drums
    Y.add(box(1.9, 1.15, 1.8), 'load', -0.1, 2.04, 0.2); for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) Y.fine(box(0.06, 1.0, 0.12), 'load', -0.1 + s * 0.96, 2.04, 0.2 + k * 0.25, { k: 0.72 }); for (const z of [-0.68, 1.08]) Y.fine(box(1.98, 1.22, 0.1), 'steel', -0.1, 2.04, z);
    for (const z of [-0.2, 0.6]) Y.fine(box(2.0, 1.22, 0.09), 'dark', -0.1, 2.06, z); Y.add(box(1.0, 0.8, 1.3), 'hull', -0.45, 1.86, -1.7); Y.fine(box(1.04, 0.1, 1.34), 'steel', -0.45, 2.1, -1.7);
    for (const z of [-1.3, -2.15]){ Y.add(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 14), 'load', 0.62, 1.93, z, { k: 0.85 }); for (const y of [1.68, 1.93, 2.18]) Y.fine(new THREE.TorusGeometry(0.345, 0.025, 4, 16).rotateX(PI / 2), 'steel', 0.62, y, z); }
  }
  const P = { hull: 0x9a7a58, dark: 0x4a4a4c, steel: 0x8a9098, mark: [0xc89a34, 0xb06a2c, 0x5c7a86][i % 3], load: [0xc89a34, 0xb06a2c, 0x5c7a86][i % 3], glass: 0x2a3a46, fire: 0xffa050, lamp: 0xffe0b0, tail: 0xff3a24 };
  const b = Y.bake(P), hull = new THREE.Mesh(b.geo, worn(0xffffff)); hull.castShadow = hull.receiveShadow = true;
  const fires = new THREE.Mesh(L.bake(P).geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); fires.userData.fires = true;
  g.add(hull, new THREE.Mesh(b.ink, inkHull(0.025, 11)), fires);
  return g;
}
