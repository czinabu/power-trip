// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FALLEN — a felled foe leaves the fight (and the enemy list) as soon as it is down, but its body stays where it fell, on every
// screen in co-op. Only a body: nothing aims at it, counts it or walks round it, and while it lies still it costs its drawing and no more.
// The oldest go when there are too many, out of sight if they can. A new place, a cutscene or a cleared field takes them all.
// Tunables: data/ragdoll.js FALLEN.

import { G } from '../state.js';
import { camera, scene } from '../engine/renderer.js';
import { qualityLevel } from '../engine/quality.js';
import { farShadow } from '../engine/far-shadow.js';
import * as THREE from 'three';
import { FALLEN } from '../data/ragdoll.js';
import { ragAwake, ragStep, ragPose, ragLoose } from './ragdoll.js';
import { stripEnemy } from './cleanup.js';

export const FALLEN_NOW = [];
// one that lies there by its own weight, or was left sitting against a wall
export const lies = e => !!e.dead && !G.cutscene && !!(e.rag || e.slump) && !(e.rag && e.rag.p[0].y < -3);

export function layDown(e){
  const u = e.group.userData;
  stripEnemy(e);
  if (u.eliteRing) u.eliteRing.visible = false;
  ragLoose(e);
  FALLEN_NOW.push({ e, group: e.group, t: 0, sink: e.swept ? 1e-6 : 0 });   // (swept off the field, not felled: it goes as soon as it is down)
}
function drop(i){ const [F] = FALLEN_NOW.splice(i, 1); scene.remove(F.group); }
export function clearFallen(){ while (FALLEN_NOW.length) drop(FALLEN_NOW.length - 1); }

const _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _s = new THREE.Sphere(new THREE.Vector3(), 2.2);
export const mostFallen = () => FALLEN.most[qualityLevel()] || 8;
export function updateFallen(dt){
  if (!FALLEN_NOW.length) return;
  if (G.cutscene || G.hub){ clearFallen(); return; }   // (a scene's people stand where they need to)
  _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const unseen = F => { _s.center.copy(F.group.position); return !_f.intersectsSphere(_s) || F.group.position.distanceToSquared(camera.position) > FALLEN.far ** 2; };
  const most = mostFallen();
  let over = FALLEN_NOW.reduce((n, F) => n + (F.sink ? 0 : 1), 0) - most;
  for (let i = 0; i < FALLEN_NOW.length; i++){   // (oldest first)
    const F = FALLEN_NOW[i], e = F.e;
    F.t += dt;
    if (ragAwake(e)){ ragStep(e, dt); ragPose(e); }   // (a Force power caught it)
    farShadow(e, F.group);
    if (!F.sink && (over > 0 || F.t > FALLEN.time)){
      over--;
      if (unseen(F)){ drop(i--); continue; }
      F.sink = 1e-6;
    }
    if (F.sink && !ragAwake(e)){
      F.sink += dt; F.group.position.y -= 0.5 * (F.group.scale.x || 1) / FALLEN.sink * dt; 
      if (F.sink > FALLEN.sink || unseen(F)) drop(i--);
    }
  }
}
/* a Force power over the floor (world/loose.js): whoever lies in its way is thrown with the rest. way(x, z) → [dx, dz, speed] or null */
export function tossLying(way){
  for (const F of FALLEN_NOW){
    const S = F.e.rag; if (!S || F.sink) continue;
    const w = way(F.group.position.x, F.group.position.z); if (!w) continue;
    S.still = S.posed = false; S.quiet = 0; S.t = Math.min(S.t, 0.5);
    for (let i = 0; i < S.p.length; i++){ const v = S.v[i]; v.x += w[0] * w[2] * (0.8 + Math.random() * 0.4); v.z += w[1] * w[2] * (0.8 + Math.random() * 0.4); v.y += FALLEN.toss * Math.abs(w[2]) * 0.3; }
  }
}
