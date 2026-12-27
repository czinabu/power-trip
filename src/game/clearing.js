// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOM FOR A SCENE: where near a hero a scene in the frame's own words (game/beats.js inFrame) can be played, wherever they happen
// to be stood when it comes. On the floor they are on, or a few steps up or down from it, if that has the room: a terrace, a deck
// or a bridge is as good as the ground (world/collision.js findClearSpawn takes every raised floor for something in the way, and
// looks past its edge). Down from whatever they have climbed, if it hasn't. And null when there is nowhere at all: the caller
// goes on without its scene.

import * as THREE from 'three';
import { shared } from '../state.js';
import { groundAt, solidAt } from '../world/collision.js';
import { sightClear } from '../world/camblock.js';
import { inFrame } from './beats.js';

const _p = new THREE.Vector3(), _q = new THREE.Vector3(), TURN = Math.PI / 4, STEP = 0.3, NEAR = 1.5;
const inside = (x, z, r) => Math.abs(x) < shared.arenaHalf - r && Math.abs(z) < (shared.arenaHalfZ || shared.arenaHalf) - r;
// the floor at (x, z), if it is level with y and nobody would be stood in a wall there
const level = (x, y, z) => Math.abs(groundAt(x, z, y + 1) - y) < STEP && !solidAt(x, y + 1, z);
// is there room for r round (x, z), all of it on the one floor
export function roomAt(x, y, z, r){
  if (!inside(x, z, r) || !level(x, y, z)) return false;
  for (let k = 0; k < 8; k++) if (!level(x + Math.sin(k * TURN) * r, y, z + Math.cos(k * TURN) * r)) return false;
  return true;
}

/* D: the scene's data (shots, and you and party: who stands where). me: the hero. yaw: the way it is turned first. r: the room
   it needs round its middle, from: what its lenses look at. → [x, y, z, yaw], the nearest that every lens sees and everyone
   can stand in, or the best there is */
export function roomFor(D, me, yaw, { r = 1.4, from = [0, 0.8, 0.5] } = {}){
  const shots = Object.values(D.shots), marks = [D.you, ...D.party || []].filter(Boolean), all = shots.length + marks.length; let best = null, most = -1;
  const tryAt = (x, y, z) => {
    for (let k = 0; k < 8 && most < all; k++){
      const A = { x, y, z, yaw: yaw + k * TURN }; let n = 0; inFrame(A, ...from, _q);
      for (const s of shots){ inFrame(A, ...s.from, _p); if (sightClear(_q.x, _q.y, _q.z, _p.x, _p.y, _p.z) >= 0.98) n++; }
      for (const [i, m] of marks.entries()){ inFrame(A, m[0], 0, m[2], _p); if (level(_p.x, y, _p.z)) n++; else if (!i) n = -99; }   // (you have to have somewhere to be)
      if (n > most){ most = n; best = A; }
    }
  };
  // the floor they are over, or one a step or a flight from it; and then whatever floor is below
  const y0 = groundAt(me.x, me.z, me.y + 0.5);
  for (const drop of [NEAR, 99]) for (let d = 0; d <= 8 && most < all && !(best && drop > NEAR); d += 1.6) for (let k = 0; k < (d ? 8 : 1) && most < all; k++){
    const x = me.x + Math.sin(yaw + k * TURN) * d, z = me.z + Math.cos(yaw + k * TURN) * d, y = groundAt(x, z, y0 + NEAR); if (y0 - y < drop && roomAt(x, y, z, r)) tryAt(x, y, z);
  }
  return best && [best.x, best.y, best.z, best.yaw].map(v => Math.round(v * 1000) / 1000);
}
