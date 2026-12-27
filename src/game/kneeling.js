// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FIGURE ON ITS KNEES (game/cast.js, on the heroes' body): the temple's people at their meditation (world/arenas/tython-folk.js),
// and somebody beaten (game/dock.js). Laid over whatever pose it was in, every frame it is down (F.busy keeps the idle off it).

import * as THREE from 'three';

/* kneeling in meditation: legs folded under, hands on the knees, the head a little bowed */
export function kneel(F){
  const R = F.target.rig;
  R.legL.hip.rotation.set(-1.45, 0, -0.12); R.legL.knee.rotation.set(2.4, 0, 0);
  R.legR.hip.rotation.set(-1.45, 0, 0.12); R.legR.knee.rotation.set(2.4, 0, 0);
  R.armL.sh.rotation.set(-0.55, 0, 0.2); R.armL.el.rotation.set(-0.7, 0, 0);
  R.armR.sh.rotation.set(-0.55, 0, -0.2); R.armR.el.rotation.set(-0.7, 0, 0);
  R.head.rotation.x = 0.25;
  F.target.vis.position.y = -0.55;   // (down onto the knees)
  if (!R.skirt.visible) onHeels(F);
}
/* no robe to hide the legs (a flight suit): right down on the heels, shins and feet flat along the floor */
const _k = new THREE.Vector3(), KNEEL_CLEAR = 0.09;   // (KNEEL_CLEAR: m from the floor to the middle of a shin)
export function onHeels(F){
  const R = F.target.rig, vis = F.target.vis;
  for (const L of [R.legL, R.legR]){ L.hip.rotation.x = -1.32; L.knee.rotation.x = 2.86; L.ank.rotation.x = 1.15; }
  if (F.kneelY == null){
    vis.position.y = 0; F.g.updateWorldMatrix(true, true);
    const low = Math.min(...[R.legL.knee, R.legL.ank].map(j => F.g.worldToLocal(j.getWorldPosition(_k)).y));
    F.kneelY = KNEEL_CLEAR - low;
  }
  vis.position.y = F.kneelY;
}
