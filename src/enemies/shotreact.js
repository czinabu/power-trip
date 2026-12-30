// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SHOT ON A BODY: where the ARC trooper's bolt struck and what it does there. A shoulder hit turns that shoulder, a
// head hit snaps the head back, a leg hit buckles the knee (damage.js zoneReact); and a foe falls the way the gun that
// killed it hits (data/gun-weight.js SHOT_HIT). `shotOpts` is handed to damageEnemy by enemies/bolts.js.

import * as THREE from 'three';
import { partsOf } from './bodyshape.js';
import { SHOT_HIT, SHOT_FALLS, THROW } from '../data/gun-weight.js';
import { rand } from '../utils.js';
import { reelMaybe } from './ragdoll.js';

const _l = new THREE.Vector3();
export function shotOpts(e, b, hit){
  const g = e.group, p = b.mesh.position, d = b.dir, S = SHOT_HIT[b.gun] || SHOT_HIT.burst;
  const zone = hit.head ? 2 : hit.part === partsOf(e)[0] ? 0 : 1;
  // how far off his middle it struck, across the shot: that side of him is driven back
  const rx = -d.z, rz = d.x, l = Math.hypot(rx, rz) || 1;
  const off = Math.max(-1, Math.min(1, ((p.x - g.position.x) * rx + (p.z - g.position.z) * rz) / l / 0.32));
  const front = d.x * Math.sin(g.rotation.y) + d.z * Math.cos(g.rotation.y) > 0 ? -1 : 1;
  const side = off * front, along = Math.sqrt(Math.max(0, 1 - side * side));
  const cut = _l.set(rx / l * side + d.x * along, 0, rz / l * side + d.z * along).clone();
  return { deflected: !!b.deflected, shot: true, at: p.clone(), zone, cut, fall: S.fall };
}
export const shotFlinch = (b) => (SHOT_HIT[b.gun] || SHOT_HIT.burst).flinch;

/* the killing shot (damage.js, where a body is given its fall): true when it has taken the fall over. `d` is the flat
   way the shot flew */
export function shotFall(e, d, fall){
  if (!fall || !e.group || e.t.fly) return false;
  const g = e.group, n = Math.hypot(d.x, d.z) || 1, x = d.x / n, z = d.z / n;
  const back = x * Math.sin(g.rotation.y) + z * Math.cos(g.rotation.y) > 0;   // shot from behind
  if (fall === 'throw'){
    const k = e.t.heavy ? 0.45 : 1;
    e.vel.set(x * THROW.speed * k, THROW.up * k, z * THROW.speed * k);
    e.fallYaw = rand(-0.5, 0.5);
    return true;
  }
  e.crumple = back ? 'front' : 'back';
  if (fall === 'drop') reelMaybe(e, x, z);   // (now and then a step or two back first: enemies/ragdoll.js)
  const s = fall === 'jerk' ? 2.4 : 1.5;
  e.vel.set(x * s, 1, z * s);
  e.crumpleYaw = fall === 'jerk' ? rand(1.4, 2.4) * (Math.random() < 0.5 ? -1 : 1) : rand(-0.4, 0.4);
  return true;
}
export const fallCode = (fall) => Math.max(0, SHOT_FALLS.indexOf(fall || ''));
export const fallOf = (code) => SHOT_FALLS[code] || undefined;
