// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIRST OF ITS KIND IS SLOW. A browser runs what it has never run before several times slower than what it knows. So the first cut of
// a fight (its arms planned: player/anim/practise.js) and the first body parted (enemies/slice.js) each held a frame up, just as the
// fight began. Behind the loader both are done a few times over for nobody, and nothing is left of them.
// (The first man to fall was tried here too: enemies/ragdoll.js costs next to nothing the first time.)

import { ENEMY_TYPES } from '../data/enemies.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { practiseCuts } from '../enemies/scars.js';
import { practiseSwings } from '../player/anim/practise.js';

let known = false;
export function rehearse(){
  practiseSwings(known ? 1 : 2); known = true;
  for (let i = 0; i < 2; i++){
    const g = buildEnemyMesh(ENEMY_TYPES.grunt); g.position.y = -80;   // (far under the ground: a cut throws sparks)
    practiseCuts({ group: g, type: 'grunt' });
  }
}
