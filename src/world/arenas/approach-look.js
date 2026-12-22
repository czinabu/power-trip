// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ROAD TO THE CITADEL (world/remodel.js runs it over the finished layout of world/arenas/grassland.js, on Exegol): the
   Grass Sea's redrawn pieces in Sith black and red, and the road carried on past the edge between two rows of monoliths. */

import * as THREE from 'three';
import { remodelKit } from '../remodel-kit.js';
import { roundBlock } from '../shapes.js';
import { remodelGrassSea } from './grassland-look.js';

export function remodelApproach(group, at, T){
  remodelGrassSea(group, at, T);
  const pal = T.pal, K = remodelKit(group, pal), S = K.sheaf(), black = K.M(pal.monolith), red = K.G(pal.strip), flat = { flat: true };
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]){   // (out of reach: the edge is at 75)
    const x = s * (13 + k * 1.5), z = -81 - k * 9, h = 17 + k * 3;
    S(roundBlock(2.6, 1.6, 2.6, { r: 0.2, batter: 0.2, lip: 0.1, seg: 1 }).translate(x, 0.7, z), black);
    S(roundBlock(1.7, h, 1.4, { r: 0.15, batter: 0.55, lip: 0.1, seg: 1 }).translate(x, h / 2 + 1, z), black);
    S(new THREE.ConeGeometry(1.35, 3.4, 4).rotateY(Math.PI / 4).translate(x, h + 2.6, z), black);
    S(new THREE.BoxGeometry(0.28, h * 0.6, 0.1).translate(x, h * 0.55, z + 1.46), red, flat);
    for (const y of [0.32, 0.55, 0.78]) S(new THREE.BoxGeometry(1.3, 0.18, 0.1).translate(x, h * y, z + 1.46), red, flat);
  }
  S.done();
}
