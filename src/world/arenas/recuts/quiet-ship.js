// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET SHIP's own plan (data/recuts.js CUT_SPOTS.quiet; the world is the frigate's): a prison ship, in CROSSED OUT.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { shared, solids } from '../../../state.js';
import { spawnBarrel } from '../../hazards.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { buildHunterShip, HOLD } from '../../huntership.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THREE DECKS IN A ROW (half-size 42), south to north.
     · the DOCK (z −42…−19), 44 m wide: your own ship at the south end with its ramp down, freight along the sides;
     · the GUARD HALL (z −19…−2): through one wide door, desks and lockers, out by two doors either side of the lift;
     · the CELL FLOOR (z −2…40): one open floor round a watch post, and a block of three cells on its west, east and north
       sides, each shut by a red field until its lock is thrown. The children are in the middle cell of each.
   What the mission moves is handed over as shared.quiet: { fields: [{ meshes, solids }], alarm }. */
const OUT = 41, DOCK = 22, B1 = -19, B2 = -2, WALL = 5.4;
export function buildQuietShip(L){
  const S = CUT_SPOTS.quiet;
  const wall = mat(0x59606c, 0.62, 0.35), wallD = mat(0x4c5360, 0.62, 0.42), metal = mat(0x79828f, 0.5, 0.5), dark = mat(0x262a33, 0.65, 0.4), grime = mat(0x4a4640, 0.85, 0.15), crate = mat(0x5a5f58, 0.6, 0.4);
  const red = glow(0xff3426), field = glow(0xff3a2a, { transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide }), lamp = glow(0xffd9a8), screen = glow(0xff7a5a);
  const { K, R, F } = recutKit(L, 311);
  shared.anchors = { bulk: [], frame: [], shuttle: [], lift: null, tanks: [], cots: [], core: [], desks: [], breakers: [], gallery: [], side: [], ribs: [] };
  const alarm = [], fields = [], T = 0.5;
  const strip = (x, y, z, w, h, d, m = red) => { const q = picture(K.deco(new THREE.BoxGeometry(w, h, d), m, x, y, z)); if (m === red) alarm.push(q); return q; };
  // a wall along x or z, capped and footed, with ribs up it
  const wallX = (x0, x1, z, h = WALL) => { const c = (x0 + x1) / 2, w = (x1 - x0) / 2; K.box(c, z, w, T, h, wall); picture(K.deco(new THREE.BoxGeometry(w * 2, 0.5, T * 2 + 0.24), wallD, c, h - 0.1, z)); picture(K.deco(new THREE.BoxGeometry(w * 2, 0.42, T * 2 + 0.2), dark, c, 0.21, z));
    for (let x = x0 + 1.6; x < x1 - 0.8; x += 3.2) picture(K.deco(new THREE.BoxGeometry(0.34, h - 0.5, T * 2 + 0.3), wallD, x, h / 2, z)); };
  const wallZ = (z0, z1, x, h = WALL) => { const c = (z0 + z1) / 2, w = (z1 - z0) / 2; K.box(x, c, T, w, h, wall); picture(K.deco(new THREE.BoxGeometry(T * 2 + 0.24, 0.5, w * 2), wallD, x, h - 0.1, c)); picture(K.deco(new THREE.BoxGeometry(T * 2 + 0.2, 0.42, w * 2), dark, x, 0.21, c));
    for (let z = z0 + 1.6; z < z1 - 0.8; z += 3.2) picture(K.deco(new THREE.BoxGeometry(T * 2 + 0.3, h - 0.5, 0.34), wallD, x, h / 2, z)); };
  // a doorway in a wall along x: two posts, a lintel you walk under, and its light
  const door = (x, z, hw) => { for (const s of [-1, 1]) K.box(x + s * (hw + 0.35), z, 0.35, 0.8, WALL + 0.3, wallD); picture(K.deco(new THREE.BoxGeometry(hw * 2 + 1.4, 0.9, 1.5), wallD, x, WALL - 0.1, z)); K.slab(x, z, hw + 0.7, 0.75, WALL - 0.55, WALL + 0.35, { soft: true });
    for (const s of [-1, 1]) strip(x, WALL - 0.62, z + s * 0.78, hw * 1.5, 0.14, 0.06); };

  // ---- the ROOF, and what stands between the walls and it: seen from inside only, so nobody who leaps through it is shut out ----
  { const roof = mat(0x3a3d49, 0.9, 0.1), beam = mat(0x4a4f5c, 0.8, 0.2), Y = 9.2;
    picture(K.deco(new THREE.PlaneGeometry(OUT * 2, OUT * 2), roof, 0, Y, 0, Math.PI / 2));
    for (const [x, z, ry] of [[0, OUT - 0.6, Math.PI], [OUT - 0.6, 0, -Math.PI / 2], [-OUT + 0.6, 0, Math.PI / 2]]) picture(K.deco(new THREE.PlaneGeometry(OUT * 2, Y - WALL + 0.4), wallD, x, (Y + WALL - 0.4) / 2, z, 0, ry));
    for (let z = -36; z <= 36; z += 9) picture(K.deco(new THREE.BoxGeometry(OUT * 2, 0.7, 0.6), beam, 0, Y - 0.35, z));
    for (const x of [-26, 0, 26]) picture(K.deco(new THREE.BoxGeometry(1, 0.5, OUT * 2), beam, x, Y - 0.6, 0));
    for (const s of [-1, 1]) for (let z = 1; z < 40; z += 6.4) picture(K.deco(new THREE.BoxGeometry(0.1, 0.24, 2.6), lamp, s * (OUT - 0.7), 5.9, z));
    for (const x of [-34, -13, 13, 34]) for (let z = Math.abs(x) > 20 ? 4.5 : -31.5; z < 40; z += 9) picture(K.deco(new THREE.BoxGeometry(3.4, 0.08, 0.5), lamp, x, Y - 0.3, z)); }

  // ---- the DOCK, and your ship ----
  // (its south end is open to space, behind a field: a frame, a line of light round it, and the stars)
  { const air = glow(0x5a86d8, { transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }), edge = glow(0x8ab4ff);
    for (const s of [-1, 1]){ K.box(s * 18.5, -OUT, 3.5, 0.6, WALL, wall); picture(K.deco(new THREE.BoxGeometry(0.16, 7.2, 0.16), edge, s * 14.9, 3.6, -OUT + 0.3)); }
    picture(K.deco(new THREE.BoxGeometry(44, 2.2, 1.4), wallD, 0, 8.2, -OUT)); picture(K.deco(new THREE.BoxGeometry(29.8, 0.16, 0.16), edge, 0, 7.1, -OUT + 0.3));
    for (const s of [-1, 1]) picture(K.deco(new THREE.BoxGeometry(7, 4, 1.2), wallD, s * 18.5, 7.2, -OUT));
    // (in three pieces, round the ship that stands in it)
    for (const [w, h, x, y] of [[13, 7, -8.4, 3.6], [13, 7, 8.4, 3.6], [3.8, 1.8, 0, 6.2]]){ const f = picture(K.deco(new THREE.PlaneGeometry(w, h), air, x, y, -OUT)); f.userData.noBake = true; f.castShadow = false; }
    solids.push({ x: 0, z: -OUT - 0.4, hx: 15, hz: 0.3, h: 9, box: true }); }
  wallZ(-OUT, B1, -DOCK); wallZ(-OUT, B1, DOCK);
  wallX(-DOCK, -4.4, B1); wallX(4.4, DOCK, B1); door(0, B1, 3.7);
  { const ship = buildHunterShip({ hull: 0x2b2d36, dark: 0x17181e, plate: 0x3a3d48, trim: 0x8e1c1c }), k = 1.12;   // (yours, or his)
    ship.group.rotation.y = Math.PI; ship.group.scale.setScalar(k); ship.group.position.set(0, 0, S.ramp[1] + (HOLD.z - HOLD.ramp + 0.25) * k); ship.ramp.rotation.x = HOLD.down; ship.group.userData.noBake = true; shared.arenaGroup.add(ship.group);
    { const back = new THREE.Mesh(new THREE.BoxGeometry(HOLD.w + 0.4, HOLD.h + 0.3, 0.1), wallD); back.position.set(0, HOLD.y + HOLD.h / 2, HOLD.z + 4.6); ship.group.add(back); }   // (the way through to the cockpit is shut: no stars at the end of the hold)
    ship.group.traverse(m => { m.userData.passThrough = true; });
    for (const s of [-1, 1]) solids.push({ x: s * 3.4, z: -41.2, hx: 1.7, hz: 2.6, h: 4.2, box: true }); solids.push({ x: 0, z: -43, hx: 2, hz: 1, h: 4.6, box: true });
    for (let i = 0; i < 4; i++) solids.push({ x: 0, z: S.ramp[1] - 0.8 - i * 0.9, hx: 1.45, hz: 0.45, h: 0.3 * (i + 1), box: true, climbable: true, step: true }); }
  for (const [x, z, a, b, h] of [[-18.5, -36, 2.2, 1.6, 2.2], [-19, -31.6, 1.6, 1.4, 1.3], [18.6, -34, 2, 2.2, 2.4], [17.4, -28.6, 1.3, 1.3, 1.2], [-12, -23.4, 2.2, 1.1, 1.3], [12.6, -23.8, 1.8, 1.2, 1.3], [-18.8, -22.4, 1.6, 1.8, 2.2]]) K.box(x, z, a, b, h, crate);
  spawnBarrel(V3(15, 0, -36)); spawnBarrel(V3(-14.8, 0, -28));
  for (const x of [-16, 16]) for (const z of [-38, -26]) strip(x + Math.sign(x) * 5.4, 3.7, z, 0.1, 0.3, 3, lamp);

  // ---- the GUARD HALL ----
  wallZ(B1, B2, -DOCK); wallZ(B1, B2, DOCK);
  wallX(-DOCK, -14.4, B2); wallX(-7.6, 7.6, B2); wallX(14.4, DOCK, B2); door(-11, B2, 2.7); door(11, B2, 2.7);
  for (const s of [-1, 1]){
    K.box(s * 14.5, -9.5, 2.6, 0.9, 1.15, metal); picture(K.deco(new THREE.BoxGeometry(4.6, 0.08, 1.2), screen, s * 14.5, 1.2, -9.5, 0.12)); spot('console', s * 14.5, 1.2, -9.5);
    for (let i = 0; i < 4; i++){ K.box(s * 20.6, -16.4 + i * 1.9, 0.8, 0.85, 2.7, i % 2 ? wallD : dark); strip(s * 19.78, 2.1, -16.4 + i * 1.9, 0.05, 0.1, 0.9, screen); }
  }
  // (the lift the keeper comes down in: its shaft stands out from the wall between the two doors)
  K.box(0, -3.6, 2.9, 1.1, WALL + 0.6, wallD); picture(K.deco(new THREE.BoxGeometry(3.6, 3.8, 0.1), dark, 0, 1.9, -4.74)); strip(0, 4.15, -4.76, 3.2, 0.22, 0.08); strip(0, 1.9, -4.8, 0.06, 3.7, 0.05, screen);

  // ---- the CELL FLOOR: walls out to its corners, the watch post, three blocks ----
  wallX(-OUT, -DOCK, B2); wallX(DOCK, OUT, B2); wallZ(B2, OUT, -OUT); wallZ(B2, OUT, OUT); wallX(-OUT, OUT, OUT);
  K.column(0, 9, 2.6, 1.2, metal, { seg: 12, taper: 1 }); K.column(0, 9, 1.1, 5, wallD, { seg: 12, taper: 0.9 }); picture(K.deco(new THREE.CylinderGeometry(2.1, 1.3, 0.9, 12), wallD, 0, 5.2, 9)); { const q = picture(K.deco(new THREE.TorusGeometry(1.75, 0.14, 6, 24), red, 0, 4.7, 9, Math.PI / 2)); alarm.push(q); }
  for (const [x, z, a, b, h] of [[-14, 20, 1.8, 1.1, 1.3], [14.6, 19, 1.8, 1.1, 1.3], [-17, 1.6, 1.1, 1.7, 1.3], [17, 1.6, 1.1, 1.7, 1.3], [-24, 30, 2.2, 2.2, 2.6], [24, 30, 2.2, 2.2, 2.6], [30, 24, 1.4, 1.4, 1.3], [-30, 24, 1.4, 1.4, 1.3]]) K.box(x, z, a, b, h, h > 2 ? grime : metal);
  spawnBarrel(V3(-20, 0, 22)); spawnBarrel(V3(21, 0, 25.5));
  /* A BLOCK: three cells side by side, each 5.4 wide and 7 deep, open to the floor but for the field. at: the middle cell's
     middle · ry: which way its front looks */
  S.blocks.forEach(([bx, bz, ry], b) => {
    const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)), W = 5.4, D = 3.5, to = (x, z) => [bx + x * c + z * s, bz - x * s + z * c];   // (x along the front, z out of it)
    const slab = (x, z, hx, hz, h, m, o) => { const [px, pz] = to(x, z); return K.box(px, pz, c ? hx : hz, c ? hz : hx, h, m, o); };
    const pic = (x, y, z, w, h, d, m) => { const [px, pz] = to(x, z); return picture(K.deco(new THREE.BoxGeometry(c ? w : d, h, c ? d : w), m, px, y, pz)); };
    for (const i of [-1.5, -0.5, 0.5, 1.5]) slab(i * W, 0, 0.35, D, 4, wall);
    slab(0, -D - 0.2, W * 1.5 + 0.35, 0.35, 4, wall); pic(0, 4.25, 0, W * 3 + 1.2, 0.5, D * 2 + 1, wallD); { const [px, pz] = to(0, 0); K.slab(px, pz, c ? W * 1.5 + 0.6 : D + 0.5, c ? D + 0.5 : W * 1.5 + 0.6, 4, 4.5, { soft: true }); }
    const f = { meshes: [], solids: [] };
    for (const i of [-1, 0, 1]){
      pic(i * W, 3.86, D - 0.1, W - 0.7, 0.3, 0.5, dark); alarm.push(pic(i * W, 3.62, D + 0.16, W - 1.4, 0.13, 0.08, red));
      slab(i * W - 1.5, -D + 1, 0.95, 0.55, 0.5, dark, { climbable: true });   // a bench to sleep on
      const n = solids.length; const m = slab(i * W, D - 0.1, W / 2 - 0.35, 0.09, 3.7, field); m.castShadow = false; m.userData.noBake = m.userData.passThrough = true; f.meshes.push(m); f.solids.push(...solids.slice(n));
      const lit = pic(i * W, 3.7, -0.4, 0.5, 0.08, 2.4, lamp); lit.userData.noBake = true;
    }
    fields.push(f);
  });
  shared.quiet = { fields, alarm };
}
