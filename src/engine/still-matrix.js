// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STILL THINGS COST NOTHING — three.js rebuilds every object's matrix from its position, rotation and scale each frame,
// then multiplies it into its parent's for its place in the world: the frame's biggest single job, over two thousand
// objects in a hub, a zone or a battle map. Nine in ten of them never move (walls, crates, banners, a character's
// pieces on its own body). Here an object's matrix is rebuilt only when its position, rotation or scale has actually
// changed since the last rebuild (a check of ten numbers), and an object that hasn't changed, under a parent that
// hasn't either, keeps last frame's world matrix as three.js already allows. Anything that moves still moves the same
// frame, however it was moved (position, rotation, lookAt, quaternion, scale), and an object put under a new parent
// (add, attach) is always placed afresh.
//   The arena bake's merged meshes go further: they never move at all (engine: world/ink.js), so they are marked
//   static there (matrixAutoUpdate off) and skip even the check.

import * as THREE from 'three';

const O = THREE.Object3D.prototype;
const _updateMatrix = O.updateMatrix;
O.updateMatrix = function(){
  const p = this.position, q = this.quaternion, s = this.scale;
  let c = this._still;
  if (c === undefined) c = this._still = new Float64Array(10).fill(NaN);
  else if (c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w
           && c[7] === s.x && c[8] === s.y && c[9] === s.z) return;
  c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
  _updateMatrix.call(this);
};
// (a NaN anywhere never equals itself: such an object rebuilds every frame, as before)

// a new parent, or the same one again after a spell out of the scene: its world place is worked out afresh
const _add = O.add;
O.add = function(...objs){
  for (const o of objs) if (o && o._still) { o._still[0] = NaN; o.matrixWorldNeedsUpdate = true; }
  return _add.apply(this, objs);
};

// whether the check is on (for tests and the console)
export const stillMatrix = true;
