// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST SHIP'S HANGAR, on the edge of the forge floor (a foundry whose level has `lastShip`: data/missions-jedi.js): a bay cut
// into the rock with a transport in it, its ramp down, and a blast door hung over the way in. Bright and cold inside, so it
// is somewhere to run to. Nobody can walk past the sill in play; the scene in it is game/last-ship.js's.
//
//   buildLastDoor(K)      by world/arenas/foundry.js · doorAt(y)   how far off the sill the door hangs (m) · lastDoor()   it, or null

import * as THREE from 'three';
import { shared, solids } from '../state.js';
import { solidsChanged } from './collision.js';
import { buildGunship } from './arenas/outpost.js';
import { makeEvacuee } from './arenas/refuge.js';
import { spot } from './spots.js';
import { DOOR as D } from '../data/last-ship.js';

const DEEP = 17, HIGH = 6.6, WIDE = 13;
let L = null;
export const lastDoor = () => L && L.room === shared.arenaGroup ? L : null;
// is a spot in the bay's own footprint (the rock past the edge keeps out of it: world/arenas/foundry-look.js)
export const inBay = (px, pz, r = 0) => { const l = lastDoor(); return !!l && Math.abs(px - l.x) < WIDE / 2 + r && pz > l.z - 2 && pz < l.z + DEEP + r; };
export function doorAt(y){ const l = lastDoor(); if (l){ l.y = y; l.slab.position.y = y; } }
export function buildLastDoor(K){
  const [x, z] = D.at, dark = new THREE.MeshStandardMaterial({ color: 0x4c5563, roughness: 0.8, metalness: 0.2, emissive: 0x10141a, emissiveIntensity: 1 }), steel = new THREE.MeshStandardMaterial({ color: 0x7b8594, roughness: 0.7, metalness: 0.25, emissive: 0x161b22, emissiveIntensity: 1 }),
    pale = new THREE.MeshStandardMaterial({ color: 0x8d97a5, roughness: 0.7, metalness: 0.3, emissive: 0x56697f, emissiveIntensity: 1 }), floor = new THREE.MeshStandardMaterial({ color: 0x6f7986, roughness: 0.8, emissive: 0x3c4c60, emissiveIntensity: 1 }),
    warn = new THREE.MeshStandardMaterial({ color: 0xd9a43a, roughness: 0.6 }), cold = new THREE.MeshBasicMaterial({ color: 0xcfe8ff }), red = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  const d = (geo, m, px, y, pz, rx, ry, rz) => { const o = K.deco(geo, m, x + px, y, z + pz, rx, ry, rz); o.userData.passThrough = true; return o; }, box = (w, h, dd) => new THREE.BoxGeometry(w, h, dd);
  const live = (o) => { o.userData.noBake = true; o.castShadow = false; return o; };
  // the front: two piers, a lintel, hazard stripes round the way in, and the rock's own dark either side
  const side = (WIDE - D.w) / 2;
  for (const s of [-1, 1]){
    d(box(side, HIGH, 1.5), dark, s * (D.w / 2 + side / 2), HIGH / 2, 0.1); d(box(0.5, D.h + 0.3, 1.9), steel, s * (D.w / 2 + 0.25), (D.h + 0.3) / 2, 0); d(box(0.16, D.h, 0.1), warn, s * (D.w / 2 + 0.25), D.h / 2, -0.98);
    d(box(0.7, 0.24, 0.3), red, s * (D.w / 2 + 1.5), 3.4, -0.72).userData.noBake = true;
  }
  d(box(WIDE, HIGH - D.h + 1.0, 1.7), dark, 0, D.h + (HIGH - D.h + 1.0) / 2, 0.15); d(box(D.w + 1, 0.4, 2.1), steel, 0, D.h + 0.2, 0); d(box(D.w, 0.14, 0.1), warn, 0, D.h + 0.2, -1.08);
  d(box(D.w, 0.06, 1.7), warn, 0, 0.02, 0);
  // the bay
  live(d(box(WIDE, 0.06, DEEP), floor, 0, -0.01, DEEP / 2)); live(d(box(WIDE, 0.3, DEEP), dark, 0, HIGH + 0.15, DEEP / 2)); live(d(box(WIDE, HIGH, 0.4), pale, 0, HIGH / 2, DEEP));
  for (const s of [-1, 1]){
    live(d(box(0.4, HIGH, DEEP), pale, s * WIDE / 2, HIGH / 2, DEEP / 2));
    for (let k = 0; k < 4; k++){ live(d(box(0.5, HIGH, 0.5), steel, s * (WIDE / 2 - 0.35), HIGH / 2, 2 + k * 4.2)); live(d(box(0.12, 0.3, 2.6), cold, s * (WIDE / 2 - 0.28), 4.3, 4.1 + k * 4.2)); }
  }
  for (let k = 0; k < 4; k++) live(d(box(WIDE * 0.6, 0.1, 0.35), cold, 0, HIGH - 0.06, 2.4 + k * 4));
  const lamp = new THREE.PointLight(0xd8eaff, 34, 16, 1.6); lamp.position.set(x, 5.2, z + 3.2); shared.arenaGroup.add(lamp);
  // the ship, its ramp toward the door; and who is waiting in it. (Its own solids stay out of the field)
  const n0 = solids.length, ship = buildGunship(x, z + 11.6, { hull: 0xb8bcc4, dark: 0x3a404c, stripe: 0x5ad2ff }); solids.length = n0; solidsChanged();
  if (ship.group.parent !== shared.arenaGroup) shared.arenaGroup.add(ship.group);
  const kids = [[-0.55, 5.1, 0.35], [0.45, 5.5, -0.15], [-0.15, 6.2, 0.1], [0.7, 6.7, -0.2], [-0.6, 7.0, 0.2], [-1.75, 4.7, 0.5], [1.7, 5.6, -0.3]].map(([kx, kz, a], i) => {
    const m = makeEvacuee('youngling', 11 + i * 3); m.position.set(x + kx, Math.abs(kx) < 1.1 ? 0.1 + 1.15 * Math.max(0, 1 - (7.4 - kz) / 3) : 0, z + kz); m.rotation.order = 'YXZ'; m.rotation.y = Math.PI + a; m.userData.noBake = true; shared.arenaGroup.add(m); return { m, st: {}, cower: i % 3 ? 0.55 : 0 };
  });
  // the door
  const slab = live(new THREE.Group()), add = (geo, m, px, y, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, y, pz); o.userData.passThrough = true; slab.add(o); };
  add(box(D.w + 0.2, D.h, 0.5), steel, 0, D.h / 2, 0); for (const y of [0.7, 1.9, 3.1]) add(box(D.w + 0.1, 0.18, 0.64), dark, 0, y, 0); for (let k = -4; k <= 4; k++) add(box(0.34, 0.26, 0.56), k % 2 ? dark : warn, k * 0.64, 0.14, 0);
  add(box(0.9, 0.9, 0.62), dark, 0, 2.5, 0); add(box(0.3, 0.3, 0.68), red, 0, 2.5, 0);
  slab.position.set(x, D.h, z); shared.arenaGroup.add(slab);
  L = { room: shared.arenaGroup, slab, ship, kids, y: D.h, x, z };
}
