// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
import * as THREE from 'three';
import { nearSteps, smoothSteps } from '../engine/weld.js';

/* The outline of a static shape (world/ink.js hullGeo), for a room that is baked while you play: it uses only position and
   (optional) the lens-fade prop id, and may stop between batches. No scene state is touched. */
export function* staticHullSteps(geo, every = 24576){   // (a whole number of triangles)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', geo.attributes.position);
  if (geo.attributes.aProp) g.setAttribute('aProp', geo.attributes.aProp);
  if (geo.index) g.setIndex(geo.index);
  return yield* smoothSteps(yield* nearSteps(g, 1e-3, every), every);
}
