// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// UNDER THE TEMPLE: THE OTHER DOOR's own plan (data/recuts.js CUT_SPOTS.other), chapter 2 of CROSSED OUT.

import * as THREE from 'three';
import { shared } from '../../../state.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';
import { shelfFaces, lightShaft } from '../../sanctum.js';
import { archFrame, flame } from '../../shapes.js';

/* THREE ROOMS IN A ROW (half-size 42), south to north.
     · the UNDERCROFT (z 40…13), 36 m wide and low: three rows of fat pillars with arches from one to the next, and grates in its roof
       with the fire of the siege coming down through them;
     · the CHAMBER OF THE GATE (z 13…−17), 60 m wide and high: the old Sith gate let flat into its floor, under the foot of the temple's
       own dais, and three seal stones round it;
     · the LAST STACKS (z −17…−40), 44 m wide: shelves down both sides, an open floor between, and a desk at the far end with a lamp on it.
   What the mission moves is handed over as shared.other: { seals: [mark …], gate: { runes, heart }, fires: [group …], lamp, book }. */
const W1 = 18, W2 = 30, W3 = 22, Z0 = 40, Z1 = 13, Z2 = -17, Z3 = -40, LOW = 7.6, HIGH = 14, T = 0.6;
export function buildOtherDoor(L){
  const S = CUT_SPOTS.other, { K, R } = recutKit(L, 523), PI = Math.PI;
  const stone = mat(0x92827c, 0.95), stoneD = mat(0x74666a, 0.96), old = mat(0x54485a, 0.9, 0.1), black = mat(0x17131e, 0.55, 0.25), wood = mat(0x5a3a2a, 0.85), woodD = mat(0x3e281e, 0.9), roof = mat(0x5a5058, 1), brass = mat(0xb08a4a, 0.45, 0.6), paper = mat(0xcdbb94, 1);
  const violet = glow(0x8a5aff), heart = glow(0x5a34b0, { transparent: true, opacity: 0.55, depthWrite: false }), embers = glow(0xff8a3a), lampM = glow(0xffd890), red = 0xff3426;
  shared.anchors = { done: true };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), pic = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => picture(K.deco(geo, m, x, y, z, rx, ry, rz));
  const loose = (m) => { m.userData.noBake = true; m.castShadow = m.receiveShadow = false; return m; };
  const blind = (m) => { m.userData.noWindows = true; return m; };   // (nothing down here looks out on anything: world/ink.js)
  // a wall along x or z, floor to roof, a footing under it and piers up it
  const wallX = (x0, x1, z, h) => { const c = (x0 + x1) / 2, w = (x1 - x0) / 2; blind(K.box(c, z, w, T, h, stone)); pic(B(w * 2, 0.7, T * 2 + 0.5), stoneD, c, 0.35, z); for (let x = x0 + 2.4; x < x1 - 1.6; x += 5.2) pic(B(1, h, T * 2 + 0.5), stoneD, x, h / 2, z); };
  const wallZ = (z0, z1, x, h) => { const c = (z0 + z1) / 2, w = (z1 - z0) / 2; blind(K.box(x, c, T, w, h, stone)); pic(B(T * 2 + 0.5, 0.7, w * 2), stoneD, x, 0.35, c); for (let z = z0 + 2.4; z < z1 - 1.6; z += 5.2) pic(B(T * 2 + 0.5, h, 1), stoneD, x, h / 2, z); };
  // a doorway in one along x: what is over it, and an arch of old stone round it on both sides
  const door = (x, z, hw, h, top) => { pic(B(hw * 2 + 0.2, top - h, T * 2), stone, x, (top + h) / 2, z); K.slab(x, z, hw + 0.1, T, h, top + 1); for (const s of [-1, 1]) pic(archFrame(hw * 2, h, 0.7, 0.4, 12), old, x, 0, z + s * (T + 0.12), 0, s > 0 ? 0 : PI, 0); };
  // a roof, seen from under it and from nowhere else, with ribs across it
  const lid = (x0, x1, z0, z1, y, step) => { pic(new THREE.PlaneGeometry(x1 - x0, z1 - z0), roof, (x0 + x1) / 2, y, (z0 + z1) / 2, PI / 2); for (let z = z0 + step / 2; z < z1; z += step) pic(B(x1 - x0, 0.55, 0.7), old, (x0 + x1) / 2, y - 0.27, z); };

  // ---- the UNDERCROFT ----
  wallX(-W1, W1, Z0, LOW); wallZ(Z1, Z0, -W1, LOW); wallZ(Z1, Z0, W1, LOW); lid(-W1, W1, Z1, Z0, LOW, 6.6);
  for (const x of [-12.2, -4.6, 4.6, 12.2]) for (const z of [33.4, 26.6, 19.8]){
    K.column(x, z, 0.95, LOW, stoneD, { seg: 10, taper: 1 }); pic(B(2.4, 0.5, 2.4), old, x, 0.25, z); pic(B(2.5, 0.6, 2.5), old, x, LOW - 1.5, z);
  }
  for (const z of [33.4, 26.6, 19.8]) for (const [x, w] of [[-8.4, 5.6], [0, 7.2], [8.4, 5.6]]) pic(archFrame(w, LOW - 0.6, 0.5, 0.9, 10), stoneD, x, 0, z - 0.45);
  for (const [x, z] of [[-1.6, 30.2], [8.4, 23.2], [-8.6, 16.6]]){   // the grates, and what comes through them
    pic(new THREE.PlaneGeometry(2.6, 2.6), embers, x, LOW - 0.02, z, PI / 2); for (let i = -2; i <= 2; i++){ pic(B(0.12, 0.16, 2.7), black, x + i * 0.52, LOW - 0.1, z); pic(B(2.7, 0.16, 0.12), black, x, LOW - 0.1, z + i * 0.52); }
    lightShaft(new THREE.Vector3(x, LOW, z), new THREE.Vector3(x + 0.7, 0, z - 0.5), 2.4, 2.4, 0xff9a50, 0.42); spot('fire', x, LOW - 0.4, z);
  }
  for (const [x, z, a, b, h] of [[-15.6, 36.6, 1.5, 1.3, 1.3], [15.4, 30, 1.4, 1.6, 1.1], [-15.8, 22.8, 1.2, 1.9, 1.3], [15.8, 16.4, 1.3, 1.4, 1.2]]) K.box(x, z, a, b, h, old);

  // ---- the CHAMBER OF THE GATE ----
  wallX(-W2, -3.3, Z1, HIGH); wallX(3.3, W2, Z1, HIGH); door(0, Z1, 3.3, 5.8, HIGH); wallZ(Z2, Z1, -W2, HIGH); wallZ(Z2, Z1, W2, HIGH); lid(-W2, W2, Z2, Z1, HIGH, 7.5);
  { const [gx, gz] = S.gate;
    // the foot of the dais, hanging out of the roof over it: whoever built the temple put it on top of this and never said so
    pic(new THREE.CylinderGeometry(8.4, 5.4, 3.6, 16), stoneD, gx, HIGH - 1.7, gz); pic(new THREE.CylinderGeometry(5.6, 4.2, 1.2, 16), old, gx, HIGH - 4, gz);
    pic(new THREE.CircleGeometry(6.3, 40), black, gx, 0.03, gz, -PI / 2);
    const ring = pic(new THREE.TorusGeometry(6.7, 0.36, 8, 48), black, gx, 0.02, gz, PI / 2); ring.scale.z = 0.45; const runes = [];
    for (let i = 0; i < 18; i++){ const a = i / 18 * PI * 2, q = loose(pic(B(0.62, 0.05, 0.26), violet, gx + Math.cos(a) * 6.7, 0.19, gz + Math.sin(a) * 6.7, 0, -a + PI / 2, 0)); runes.push(q); }
    const well = loose(pic(new THREE.RingGeometry(0.25, 4.6, 40), heart, gx, 0.05, gz, -PI / 2));
    for (let i = 0; i < 7; i++){ let a = i / 7 * PI * 2 + R() * 0.5, x = gx + Math.cos(a) * 1.2, z = gz + Math.sin(a) * 1.2; for (let k = 0; k < 4; k++){ a += (R() - 0.5) * 0.9; const l = 1 + R() * 0.7, nx = x + Math.cos(a) * l, nz = z + Math.sin(a) * l; if (Math.hypot(nx - gx, nz - gz) > 6) break; K.strip(x, z, nx, nz, 0.09, 0x8a5aff, 0.7 - k * 0.1); x = nx; z = nz; } }
    lightShaft(new THREE.Vector3(gx, HIGH - 4.4, gz), new THREE.Vector3(gx, 0, gz), 3.4, 3.4, 0x7a50e0, 0.3); spot('gate', gx, 1, gz);
    shared.other = { gate: { runes, well, violet, heart }, seals: [], fires: [], lamp: null, book: null };
  }
  // the seal stones: waist high, and a mark on top of each that nobody has set yet
  for (const [x, z] of S.seals){ K.box(x, z, 0.62, 0.62, 1.25, old, { climbable: true }); pic(B(1.5, 0.28, 1.5), stoneD, x, 0.14, z); pic(B(0.98, 0.12, 0.98), black, x, 1.29, z);
    const m = new THREE.Group(), g = glow(red); for (const r of [0, PI / 4]){ const q = new THREE.Mesh(B(0.56, 0.05, 0.56), g); q.rotation.y = r; m.add(q); } const band = new THREE.Mesh(B(1.3, 0.1, 1.3), g); band.position.y = -0.55; m.add(band); m.position.set(x, 1.38, z); m.visible = false; m.traverse(q => { q.userData.passThrough = q.userData.noBake = true; }); shared.arenaGroup.add(m); shared.other.seals.push(m); }
  for (const s of [-1, 1]) for (const z of [-11, 6.4]){ K.column(s * 13.4, z, 1.15, HIGH, stoneD, { seg: 10, taper: 0.94 }); pic(B(3, 0.6, 3), old, s * 13.4, 0.3, z); }
  for (const [x, z, a, b, h] of [[-26, -5, 1.4, 2, 1.4], [26, -4, 1.4, 2, 1.4], [-15.5, -2.4, 1.6, 0.8, 1.25], [15.5, -2.4, 1.6, 0.8, 1.25], [-7.6, 9.6, 1.5, 0.8, 1.2], [8.6, 9.8, 1.2, 0.9, 1.25], [23.6, -13.2, 2, 1.4, 1.6], [-25.6, 10, 1.5, 1.2, 1.5]]) K.box(x, z, a, b, h, R() < 0.5 ? stoneD : old);
  // (soldiers' lamps, stood about by whoever is searching down here)
  for (const [x, z] of [[-24.5, 3], [24.5, -1], [4.8, -14.6]]){ pic(B(0.4, 0.5, 0.4), black, x, 0.25, z); loose(pic(B(0.3, 0.3, 0.3), glow(0xcfe4ff), x, 0.66, z)); }

  // ---- the LAST STACKS ----
  const dx = S.stacks[0]; wallX(-W2, dx - 2.7, Z2, HIGH); wallX(dx + 2.7, W2, Z2, HIGH); door(dx, Z2, 2.7, 5.4, HIGH); wallZ(Z3, Z2, -W3, LOW + 1); wallZ(Z3, Z2, W3, LOW + 1); wallX(-W3, W3, Z3, LOW + 1); lid(-W3, W3, Z3, Z2, LOW + 1, 5.7);
  { const F = shelfFaces(), stack = (x, z, hx, hz, h) => { K.box(x, z, hx, hz, h, wood); pic(B(hx * 2 + 0.24, 0.24, hz * 2 + 0.24), woodD, x, h, z); pic(B(hx * 2 + 0.2, 0.4, hz * 2 + 0.2), woodD, x, 0.2, z);
      F.add(hx * 2 - 0.3, h - 0.9, x, h / 2 + 0.1, z + hz + 0.02, 0); F.add(hx * 2 - 0.3, h - 0.9, x, h / 2 + 0.1, z - hz - 0.02, PI); if (hz > 0.9){ F.add(hz * 2 - 0.3, h - 0.9, x + hx + 0.02, h / 2 + 0.1, z, PI / 2); F.add(hz * 2 - 0.3, h - 0.9, x - hx - 0.02, h / 2 + 0.1, z, -PI / 2); } };
    for (const s of [-1, 1]){ for (const z of [-24.4, -29.4, -34.4]) if (!(s > 0 && z > -25)) stack(s * 16.4, z, 4.4, 0.75, 5.2); stack(s * 9.4, -38.4, 6.2, 0.8, 5.6); }
    F.done(0xcdb8a8);
    for (const [x, z, n] of [[-9.6, -30.6, 5], [9.8, -26.4, 4], [-10.2, -21.4, 6], [2.6, -37.6, 5]]) for (let i = 0; i < n; i++) pic(B(0.62, 0.13, 0.46), i % 3 ? paper : woodD, x + (R() - 0.5) * 0.24, 0.07 + i * 0.13, z + (R() - 0.5) * 0.2, 0, R() * 3, 0); }
  // the desk, and the lamp on it
  { const [x, z] = S.desk; K.box(x, z, 1.25, 0.55, 1.08, woodD, { climbable: true }); pic(B(2.7, 0.1, 1.3), wood, x, 1.06, z);
    const lamp = new THREE.Group(); for (const [g, m, y, tall] of [[[0.17, 0.2, 0.08, 10], brass, 0.04], [[0.035, 0.035, 0.34, 6], brass, 0.2], [[0.1, 0.13, 0.1, 10], brass, 0.4], [null, lampM, 0.53, 1.35], [[0.05, 0.12, 0.08, 10], brass, 0.7]]){
      const q = new THREE.Mesh(g ? new THREE.CylinderGeometry(...g) : new THREE.SphereGeometry(0.11, 10, 8), m); q.position.y = y; if (tall) q.scale.y = tall; q.userData.passThrough = q.userData.noBake = true; lamp.add(q); }
    lamp.position.set(x + 0.95, 1.11, z - 0.2); shared.arenaGroup.add(lamp);
    const book = new THREE.Group(); for (const [w, h, d, m, y] of [[0.52, 0.09, 0.7, paper, 0], [0.56, 0.03, 0.74, woodD, 0.06], [0.56, 0.03, 0.74, woodD, -0.06]]){ const q = new THREE.Mesh(B(w, h, d), m); q.position.y = y; q.userData.passThrough = q.userData.noBake = true; book.add(q); } book.position.set(x, 1.19, z); book.rotation.y = 0.1; shared.arenaGroup.add(book);
    shared.other.lamp = { g: lamp, x: x + 0.95, y: 1.7, z: z - 0.2 }; shared.other.book = book; }
  // where the fire gets in, when it does: nothing of it is there until then
  for (const [x, z, y, k] of [[-14.5, -29.4, 5.3, 1.3], [-18, -34.4, 5.3, 1.1], [-9.4, -38.4, 5.7, 1.4], [16.4, -34.4, 5.3, 1.2], [11, -38.3, 5.7, 1], [-13, -24.6, 5.3, 1]]){
    const g = new THREE.Group(); for (let i = 0; i < 4; i++){ const q = new THREE.Mesh(flame(0.34 * k, 1.5 * k * (0.8 + R() * 0.5), i + 3), i % 2 ? embers : lampM); q.position.set((i - 1.5) * 0.85 * k, 0.6 * k, (R() - 0.5) * 0.5); q.userData.passThrough = q.userData.noBake = true; q.userData.ph = R() * 6; g.add(q); }
    g.position.set(x, y, z); g.visible = false; shared.arenaGroup.add(g); shared.other.fires.push(g); spot('blaze', x, y, z).on = g;
  }
}
