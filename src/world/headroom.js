// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HEADROOM: a room's outer walls and the frames over it drawn taller (numbers: data/map-scale.js HEADROOM). The last thing done to a map
// before it is baked, after its look (world/remodel.js), so walls, light bars and trusses all go up together: every point of them over
// `from` metres is moved up in proportion, and what is below stays. Only to look at: no collision changes, and nothing a hero stands on,
// hides behind or hangs from is touched. The same in every mode that builds the map.

import * as THREE from 'three';
import { HEADROOM } from '../data/map-scale.js';

const _b = new THREE.Box3(), _i = new THREE.Matrix4();

export function raiseRoom(group, layout){
  const k = HEADROOM.by[layout], H = HEADROOM;
  if (!k) return 0;
  group.updateMatrixWorld(true);
  const room = [];
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position || o.userData.nearFade || o.userData.far) return;   // (nearFade: the high line's cable)
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    const long = Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z);
    if (_b.max.y <= H.from || _b.max.y > 60 || long > 200) return;   // (the sky, and the world past the edge)
    if (long >= H.wide || _b.max.y >= H.tall) room.push(o);
  });
  for (const o of room){
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), p = g.attributes.position;   // (a clone: pieces can share one)
    for (let i = 0; i < p.count; i++){ const y = p.getY(i); if (y > H.from) p.setY(i, H.from + (y - H.from) * k); }
    g.applyMatrix4(_i.copy(o.matrixWorld).invert()); g.computeBoundingBox(); g.computeBoundingSphere();
    o.geometry = g;
  }
  return room.length;
}
