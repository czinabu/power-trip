// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MIDDLE OF THE ROAD's own plan (data/recuts.js CUT_SPOTS.middle), chapter 15 of CROSSED OUT: the road behind the Citadel on Exegol.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { spot } from '../../spots.js';
import { buildHunterShip, HOLD } from '../../huntership.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THE ROAD (half-size 64), straight, from the foot of the Citadel at −z to the old field at +z:
     · five pieces of a ship's hull lying across it, open at both ends, with a wall to either side: where the nine can be;
     · a DITCH down each side of it behind a bank, `lip` metres out, with somebody's army in it (game/middle-road.js puts them there);
     · nothing at all on the last 20 m, then Vexis's ship with its ramp down. */
export function buildMiddleRoad(L){
  const pal = L.pal || {}, S = CUT_SPOTS.middle, PI = Math.PI;
  const rock = mat(0x4a586c), rockD = mat(0x3c4a5e, 0.95), wall = mat(pal.stoneD ?? 0x505a6c, 0.95), dark = mat(pal.dark ?? 0x343850), hull = mat(0x78828e, 0.6, 0.45), hullD = mat(0x444c5a, 0.65, 0.45), rib = mat(0x343a46, 0.6, 0.5), bank = mat(0x5a626e, 0.96), lamp = glow(0x8ae4f4, { fog: false });
  const { K, R, land } = recutKit(L, 733), H = 64, B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  shared.anchors = { done: true };

  // ---- the rock either side, stepped back over the ditches ----
  land((x, z) => Math.abs(x) < 26 && z > -57, (x0, x1, z0, z1, f) => {
    const h = (f ? 7 : 12) + R() * 6 + Math.max(0, (Math.abs((x0 + x1) / 2) - 26) * 0.35), hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, m = K.box(x0 + hx, z0 + hz, hx, hz, h, R() < 0.5 ? rock : rockD); m.userData.noWindows = true; m.castShadow = !!f;
    if (f) for (let i = 0; i < 3; i++){ const a = f.includes('w') ? [x0 - 0.2, z0 + R() * hz * 2] : f.includes('e') ? [x1 + 0.2, z0 + R() * hz * 2] : [x0 + R() * hx * 2, f.includes('n') ? z0 - 0.2 : z1 + 0.2], s = h * (0.3 + R() * 0.5); picture(K.deco(new THREE.CylinderGeometry(0.7, 1.0, s, 6), R() < 0.5 ? rock : dark, a[0], s / 2, a[1], 0, R() * 3, 0)).castShadow = true; }
  }, { max: 12 });
  // the way out of the Citadel: a plain door in the foot of it
  K.box(0, -58, 9, 2.4, 15, wall).userData.noWindows = true; picture(K.deco(B(4.4, 5.4, 0.2), dark, 0, 2.7, -55.5)); picture(K.deco(B(6.4, 1, 1), rock, 0, 5.8, -55.4)); for (const s of [-1, 1]){ picture(K.deco(B(1, 5.6, 1), rock, s * 2.7, 2.8, -55.4)); picture(K.deco(B(0.12, 2.2, 0.12), lamp, s * 3.6, 3, -55.3)); }

  // ---- the ditches: a bank of earth and broken plate, and what is behind it a little higher than the road ----
  for (const s of [-1, 1]){
    solids.push({ x: s * (S.lip + 0.6), z: 4, hx: 0.5, hz: 60, h: 7, box: true });   // (nobody goes over it)
    picture(K.deco(B(9, S.top, 112), bank, s * (S.lip + 5.4), S.top / 2, 0));
    for (let z = -54; z < 62; z += 1.9){ const w = 1.9 + R() * 0.7, h = 0.95 + R() * 0.45, m = picture(K.deco(R() < 0.22 ? B(0.25, h * 1.2, w) : new THREE.DodecahedronGeometry(1, 0), R() < 0.22 ? hullD : bank, s * (S.lip + 0.3 + R() * 0.4), h * 0.34, z, R() * 0.5, R() * 3, R() * 0.4)); if (m.geometry.type !== 'BoxGeometry') m.scale.set(0.95, h * 0.95, w * 0.6); m.castShadow = true; }
    for (let z = -44; z < 50; z += 15){ picture(K.deco(B(0.3, 2.6, 0.3), rib, s * (S.lip + 4.6), 1.3 + S.top, z)); picture(K.deco(B(0.16, 0.16, 2.4), glow(s < 0 ? 0xff5a3a : 0xffd08a, { fog: false }), s * (S.lip + 4.6), 2.6 + S.top, z)); }
  }

  // ---- the wrecks ----
  S.wrecks.forEach((z, i) => {
    const [w, d] = S.wreck; for (const s of [-1, 1]){
      solids.push({ x: s * w, z, hx: 0.28, hz: d, h: 3.0, box: true });
      for (let k = -1; k <= 1; k++){ const h = 2.7 + R() * 0.6, m = picture(K.deco(B(0.3, h, d * 0.68), k ? hull : hullD, s * (w + 0.03 * k), h / 2, z + k * d * 0.665, 0, 0, s * 0.02)); m.userData.noLens = true; m.castShadow = true; m.receiveShadow = true; picture(K.deco(B(0.42, 0.1, d * 0.6), rib, s * w, 0.9 + R() * 0.9, z + k * d * 0.665)).userData.noLens = true; }
      for (let k = -2; k <= 2; k++){ const a = picture(K.deco(B(0.34, 3.4 + R() * 0.8, 0.3), rib, s * (w + 0.05), 1.7, z + k * d / 2.2, 0, 0, s * 0.05)); a.userData.noLens = true; a.castShadow = true; }
      const lean = picture(K.deco(B(2.4, 0.16, d * 2 - 0.6 - R()), i % 2 ? hull : hullD, s * (w - 0.95), 3.5, z + (R() - 0.5) * 0.4, 0, 0, -s * 0.5)); lean.userData.noLens = true; lean.castShadow = true;
      picture(K.deco(new THREE.DodecahedronGeometry(0.6 + R() * 0.4, 0), hullD, s * (w + 1.1), 0.2, z + (R() - 0.5) * d * 1.6, R() * 3, R() * 3, 0)).castShadow = true;
    }
    for (const k of [-0.75, 0.1, 0.8]){ const a = picture(K.deco(new THREE.TorusGeometry(w - 0.1, 0.13, 6, 14, PI), rib, 0, 2.6, z + k * d, 0, 0, (R() - 0.5) * 0.1)); a.scale.y = 0.62; a.userData.noLens = true; a.castShadow = true; }
  });
  // what has come off them, small enough to step over, and pits where something landed
  for (let i = 0; i < 26; i++){ const x = (R() < 0.5 ? -1 : 1) * (5 + R() * 8), z = -46 + R() * 88, m = picture(K.deco(R() < 0.5 ? B(0.5 + R(), 0.1, 0.4 + R()) : new THREE.DodecahedronGeometry(0.25 + R() * 0.3, 0), R() < 0.5 ? hullD : rockD, x, 0.07, z, R() * 0.3, R() * 3, R() * 0.3)); m.castShadow = true; }
  for (let i = 0; i < 9; i++) picture(K.deco(new THREE.RingGeometry(0.5 + R() * 0.3, 1.5 + R(), 14), dark, (R() - 0.5) * 18, 0.03 + i * 0.002, 22 + R() * 16, -PI / 2, 0, R()));

  // ---- the old field: a round of cracked slabs, dead lamps, and one ship ----
  const [rx, rz] = S.ramp; picture(K.deco(new THREE.CircleGeometry(12, 8), rockD, 0, 0.035, 53, -PI / 2, 0, PI / 8)); picture(K.deco(new THREE.RingGeometry(11.2, 11.6, 8), hullD, 0, 0.05, 53, -PI / 2, 0, PI / 8));
  for (const [x, z] of [[-11.5, 47], [11.5, 47], [-12.5, 58], [12.5, 58]]){ picture(K.deco(new THREE.CylinderGeometry(0.16, 0.24, 3.4, 8), rib, x, 1.7, z)); picture(K.deco(B(0.7, 0.3, 0.7), hullD, x, 3.5, z)); solids.push({ x, z, r: 0.3, h: 3.4 }); }
  const ship = buildHunterShip({ hull: 0x2b2d36, dark: 0x17181e, plate: 0x3a3d48, trim: 0x8e1c1c }), k = 1.1; ship.group.scale.setScalar(k); ship.group.position.set(rx, 0, rz + (HOLD.ramp - HOLD.z - 0.25) * k); ship.ramp.rotation.x = HOLD.down; ship.group.userData.noBake = true; ship.group.traverse(m => { m.userData.passThrough = true; }); shared.arenaGroup.add(ship.group);
  for (const s of [-1, 1]) solids.push({ x: rx + s * 3.3, z: rz + 5, hx: 1.7, hz: 2.6, h: 4.2, box: true }); solids.push({ x: rx, z: rz + 5.4, hx: 2, hz: 1.4, h: 4.6, box: true }); for (let i = 0; i < 4; i++) solids.push({ x: rx, z: rz + 0.8 + i * 0.9, hx: 1.45, hz: 0.45, h: 0.3 * (i + 1), box: true, climbable: true, step: true });
  spot('gate', 0, 2, -55);
}
