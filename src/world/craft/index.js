// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CRAFT that fly past, by name: what each is painted, the materials they share, and one ready to hang in the sky.
   Built once a colouring and shared by every ship in it. Look at them all side by side in /tools/craft-lab.html. */

import * as THREE from 'three';
import { farHaze, inkHull, toonUnique } from '../ink.js';
import { tie, interceptor, xwing } from './fighters.js';
import { gunship, dropship, freighter, lighter } from './transports.js';
import { racer, cab, hauler, PAINT } from './traffic.js';

// each kind: how it's built, the glow of its burners, and its paint from the two colours a world gives it (data/worlds.js)
const KINDS = {
  tie:       { make: tie, glow: 0xff6a4a, paint: (a = 0x7c838c, b = 0x23262e) => ({ hull: a, trim: lift(a, 1.25), dark: lift(a, 0.55), panel: b, rib: lift(b, 1.7), glass: 0x14181e }) },
  interceptor: { make: interceptor, glow: 0xff6a4a, paint: (a = 0x7c838c, b = 0x23262e) => ({ hull: a, trim: lift(a, 1.25), dark: lift(a, 0.55), panel: b, rib: lift(b, 1.7), glass: 0x14181e }) },
  xwing:     { make: xwing, glow: 0xff7a5a, paint: (a = 0xd0ccc4, b = 0xb0402a) => ({ hull: a, trim: lift(a, 0.8), dark: lift(a, 0.42), mark: b, droid: 0x4a7ab8, glass: 0x1c2834, deep: 0x1a1c20 }) },
  gunship:   { make: gunship, glow: 0x9ad8ff, paint: (a = 0xd6d2c8, b = 0x9a3a2a) => ({ hull: a, trim: lift(a, 0.8), dark: 0x4a4e56, mark: b, glass: 0x24343c, deep: 0x1c1e24, lamp: 0xffc878, crew: 0xe8e8e4 }) },
  dropship:  { make: dropship, glow: 0x9ad8ff, paint: (a = 0x9ca0a8, b = 0x5c6068) => ({ hull: a, trim: lift(a, 0.8), dark: b, mark: lift(b, 0.7), glass: 0x1c2630, deep: 0x1c1e24, lamp: 0xffd8a0 }) },
  freighter: { make: freighter, glow: 0x9ad8ff, paint: (a = 0xb8b2a6, b = 0x7a766e) => ({ hull: a, trim: lift(a, 0.88), dark: b, mark: 0xa0503a, glass: 0x24303a, deep: 0x24262a, lamp: 0xffd8a0 }) },
  lighter:   { make: lighter, glow: 0xffb070, paint: (a = 0xb0a894, b = 0x5e5c5a) => ({ hull: a, trim: 0x6c8078, dark: b, mark: 0xb4683a, box: lift(a, 0.8), glass: 0x24303a, deep: 0x24262a }) },
};
const _l = new THREE.Color();
function lift(c, k){ return _l.set(c).multiplyScalar(k).getHex(); }

const cache = new Map();
/* { geo, ink, eng } for a kind in its colours (o: color, color2, glow) */
export function craftGeo(kind, o = {}){
  const id = [kind, o.color, o.color2, o.glow].join('|');
  if (!cache.has(id)){ const K = KINDS[kind]; cache.set(id, K.make().bake(K.paint(o.color, o.color2), o.glow ?? K.glow)); }
  return cache.get(id);
}
export const isCraft = kind => kind in KINDS;

// hazed as the far country is, and one close by that isn't (a gunship over your own head)
const hull = toonUnique(0xffffff); hull.vertexColors = true;
export const craftMat = farHaze(hull);
export const nearMat = toonUnique(0xffffff, { emissive: 0x1c2430 }); nearMat.vertexColors = true;
const inkFar = farHaze(inkHull(0.05, 45)), inkNear = inkHull(0.06, 30);
export const flameMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true });

/* a ship ready to fly: a group whose first child is its hull (world/skywar.js makes the wreck from it), then its line and
   its fires. near: lit as part of the fight, casting a shadow */
export function craftMesh(kind, o = {}, near = false){
  const s = craftGeo(kind, o), g = new THREE.Group(), body = new THREE.Mesh(s.geo, near ? nearMat : craftMat);
  body.castShadow = near; g.add(body, new THREE.Mesh(s.ink, near ? inkNear : inkFar));
  if (s.eng){ const f = new THREE.Mesh(s.eng, flameMat); f.renderOrder = 1; g.add(f); g.userData.fire = f; }
  return g;
}

let lanes = null;
/* the skylanes' craft (white, tinted as they're drawn): { racer, cab, hauler } */
export function trafficGeo(){ return lanes ||= Object.fromEntries(Object.entries({ racer, cab, hauler }).map(([k, f]) => [k, f().bake(PAINT).geo])); }
