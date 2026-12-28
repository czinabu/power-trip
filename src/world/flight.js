// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HERO'S SHIP IN THE AIR: the ship parked in each hub (world/arenas/tython.js, clone-citadel.js, parked-ships-look.js),
   built again with its legs and ramp up, merged to one mesh a colour and inked, its engines burning, for the shots that
   follow it down onto a chapter's field (game/ship-shots.js). A picture: nothing here is solid. */

import * as THREE from 'three';
import { shared, isGunner, isTrooper } from '../state.js';
import { inkify, ARENA_INK_GROW, inkHull } from './ink.js';
import { remodelKit } from './remodel-kit.js';
import { std } from './arenas/hub-kit.js';
import { shuttle } from './arenas/tython.js';
import { gunship, mergeGroup } from './arenas/clone-citadel.js';
import { remodelHuntersShip } from './arenas/parked-ships-look.js';
import { engine } from '../audio/sky.js';

// each ship's middle (y) and its burners [x, y, z, radius] as built; `nose`: which way along z it points; `engine`: how it sounds (data/engines.js)
const SHIPS = {
  jedi: { engine: 'jediShip', nose: -1, mid: 3.0, stand: { belly: 1.5, feet: [[0, 5.6], [-1.9, -2.4], [1.9, -2.4]] }, burn: [[3.05, 2.45, 6.95, 0.62], [-3.05, 2.45, 6.95, 0.62]],
    build: g => shuttle(null, { cloth: 0x2c5c94, trim: 0xd8a84c }, 0, 0, 0, g) },
  trooper: { engine: 'trooperShip', nose: -1, mid: 3.4, stand: { belly: 1.1, feet: [[-1.3, 3.2], [1.3, 3.2], [-1.3, -3.2], [1.3, -3.2]] }, burn: [[6.42, 3.68, 2.95, 0.42], [-6.42, 3.68, 2.95, 0.42]],
    build: g => gunship(null, { red: std(0xc23a30, 0.6, 0.1), metalD: std(0x3e4852, 0.55, 0.45) }, null, 0, 0, 0, { fly: g }) },
  mando: { engine: 'huntersShip', nose: 1, mid: 3.8, stand: { belly: 1.7, feet: [[0, 7.5], [-2.4, -6], [2.4, -6]] }, burn: [[8.3, 2.93, -7.95, 0.76], [-8.3, 2.93, -7.95, 0.76], [0, 3.4, -12.35, 0.48], [1.25, 3.4, -12.35, 0.48], [-1.25, 3.4, -12.35, 0.48]],
    build: g => remodelHuntersShip(remodelKit(g, {}), { fly: true, x: 0, z: 0, ry: 0 }, { hull: 0x7c8c88, metal: 0x6c7488, metalD: 0x444458, beskar: 0xb4bcd0, trim: 0xe0a040, cloth: 0xb0342c, lamp: 0xffc070 }) },
};

/* the ship this hero flies: { g (nose along +z, its middle at the origin), step(t): the burners flicker, drop() } */
export function flyingShip(){
  const S = SHIPS[isTrooper() ? 'trooper' : isGunner() ? 'mando' : 'jedi'], g = new THREE.Group(), body = new THREE.Group();
  const anims = shared.hubAnim, pools = shared.groundPools;   // (what the parked one hands its hub to run: not wanted here)
  shared.hubAnim = []; shared.groundPools = [];
  try { S.build(body); } finally { shared.hubAnim = anims; shared.groundPools = pools; }
  mergeGroup(body);
  for (const m of [...body.children]){ m.castShadow = false; m.frustumCulled = false; if (!m.material.isMeshBasicMaterial){ inkify(m, 0.045); m.children[0].material = inkHull(0.045, ARENA_INK_GROW); } }
  const flame = new THREE.MeshBasicMaterial({ color: 0x7ad0ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
  const core = new THREE.MeshBasicMaterial({ color: 0xe8faff, toneMapped: false, fog: false }), jets = [];
  for (const [x, y, z, r] of S.burn){
    const cone = (rr, l, mat) => { const m = new THREE.Mesh(new THREE.ConeGeometry(rr, l, 14, 1, true).translate(0, l / 2, 0).rotateX(-S.nose * Math.PI / 2), mat); m.position.set(x, y, z); body.add(m); return m; };
    jets.push(cone(r, r * 7, flame), cone(r * 0.55, r * 3.4, core));
  }
  body.rotation.y = S.nose < 0 ? Math.PI : 0; body.position.y = -S.mid;
  g.add(body); g.rotation.order = 'YXZ';
  engine(g, S.engine, { size: 1.2, bus: 'sfx' });
  return { g, mid: S.mid,
    // on its legs: [x, z] of each foot, and the belly they come out of
    stand: S.stand,
    step(t){ jets.forEach((m, i) => { m.scale.z = 1 + Math.sin(t * 47 + i * 2.1) * 0.12 + Math.sin(t * 29 + i) * 0.08; }); },
    drop(){ g.removeFromParent(); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); flame.dispose(); core.dispose(); } };
}
