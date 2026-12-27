// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Story arena: the old tunnels under the ice on Hoth, where somebody is still tapping (data/missions-hoth.js, NEVER UP).

import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { addDoor } from '../doors.js';
import { arenaKit, seeded } from './kit.js';
import { fieldKit } from './field.js';
import { spot } from '../spots.js';

/* UNDER THE ICE (52 wide, 120 deep). A crack in the glacier the enclave made its cellars in. You walk it from +z to −z:
     · THE CRACK (z 56 to 30): where you climbed down. Narrow, high, a slit of day far overhead;
     · THE NECK (z 30 to 18): eight metres wide, off to the west, so the room beyond is a surprise;
     · THE STORES (z 18 to −14): the cellars. Crates, a fallen arch, a patrol going through them;
     · THE DOOR (z −16): a blast door as thick as a wall, half down on its track. It takes somebody's strength to raise it
       and somebody else on the far side to lock it (game/heavy-door.js);
     · THE SHELTER (z −18 to −54): cots, lamps, the transmitter in the middle, and two old shafts in the back corners that the
       Empire comes down once the call goes out.
   The roof is ice with a crack down it: what light there is falls in a line along the middle. */
export const UNDERICE_SPOTS = {
  start: [0, 51, Math.PI],
  door: [0, -16], lift: [0, -12.4], lock: [6.6, -21.5],
  relay: [0, -36],
  shafts: [[-15, -51], [15, -51], [-15.4, -28], [15.4, -28]],
  teacher: [2.6, -29.5, 0],
  cots: [[-12, -34], [-12, -39], [-12, -44], [12, -36], [12, -42]],
  patrol: [[-5, 27], [-7, 22], [-4, 23]],
  stores: [[-8, 6], [8, 8], [0, 1], [-13, -4], [13, -6], [4, -8], [-5, -9]],
};
const S = UNDERICE_SPOTS, HIGH = 13;
export const DOOR = { w: 4.2, h: 5, gap: 0.55 };   // half-width, height, and the crack under it as you find it (m)

// the ice between the rooms: [x0, x1, z0, z1], solid from floor to roof
const ICE = [
  [-26, -13, 30, 60], [13, 26, 30, 60], [-13, 13, 56, 60],            // the crack
  [-26, -10, 18, 30], [-2, 26, 18, 30],                              // the neck
  [-26, -20, -14, 18], [20, 26, -14, 18],                            // the stores
  [-26, -DOOR.w, -18, -14], [DOOR.w, 26, -18, -14],                  // the wall the door is in
  [-26, -18, -60, -18], [18, 26, -60, -18], [-18, 18, -60, -54],     // the shelter
];
// the crates and fallen ice in the stores and the shelter: [x, z, half-length, height, alongX]
const LOW = [[-7, 11, 2.2, 1.15, 1], [9, 5, 2.4, 1.2, 1], [-11, -1, 2, 1.15, 1], [1, -4, 2.2, 1.1, 1], [13, -9, 1.8, 1.2, 0], [-8, -48, 2, 1.1, 1], [8, -48, 2, 1.1, 1]];

// light with no edge to it: a pool on the floor, or a sheet of day that thins out sideways and as it falls
function fade(sheet){
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){
    const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n, r = Math.min(1, Math.hypot(u, v * 2 - 1)), a = sheet ? (1 - u * u) ** 2 * v ** 1.4 : (1 - r * r) ** 1.6, i = (y * n + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = a * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function buildUndericeArena(L){
  const pal = L.pal || {}, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, ...o });
  const ice = std(pal.ice), iceD = std(pal.iceD), snow = std(pal.snow), rock = std(pal.rock), metal = std(pal.metal), metalD = std(pal.metalD), stripe = std(pal.stripe), crate = std(pal.crate), cloth = std(pal.cloth);
  crate.userData.dressSet = 'cargo';
  const lamp = new THREE.MeshBasicMaterial({ color: pal.lamp }), holo = new THREE.MeshBasicMaterial({ color: pal.shield });
  const pool = new THREE.MeshBasicMaterial({ color: pal.lamp, transparent: true, opacity: 0.4, alphaMap: fade(false), depthWrite: false, blending: THREE.AdditiveBlending });
  const day = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.3, alphaMap: fade(true), depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const K = arenaKit(), R = seeded(83), F = fieldKit(K, R);
  shared.anchors = { field: [], needles: [], hulks: [], glacier: [], gen: null };
  const see = (m) => { m.castShadow = false; m.userData.passThrough = m.userData.noSolid = true; return m; };
  const light = (x, y, z, r = 5) => { see(K.deco(new THREE.SphereGeometry(0.2, 8, 6), lamp, x, y, z)); see(K.deco(new THREE.CircleGeometry(r * 1.3, 24), pool, x, 0.05, z, -Math.PI / 2)); };

  // ---- THE ICE: a solid block, and columns of it standing out along every face a room looks at ----
  const open = (x, z) => Math.abs(x) < 26 && Math.abs(z) < 60 && !ICE.some(([a, b, c, d]) => x > a - 0.01 && x < b + 0.01 && z > c - 0.01 && z < d + 0.01);
  const column = (x, z, nx, nz) => {
    const n0 = F.mark(), r = 1.9 + R() * 1.1, w = 2 + R() * 1.2, h = HIGH + 2 + R() * 3, ry = nx ? Math.PI / 2 * (nx > 0 ? 1 : -1) : nz > 0 ? 0 : Math.PI, out = 0.35 + R() * 0.5;
    const m = see(K.deco(new THREE.CylinderGeometry(0.8, 1, 1, 6), R() < 0.5 ? ice : iceD, x - nx * (r - out), h / 2 - 1, z - nz * (r - out), 0, ry, 0)); m.scale.set(w, h, r);
    F.log('glacier', n0, { r: w, w: r, h, ry });
  };
  for (const [x0, x1, z0, z1] of ICE){
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const m = K.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, HIGH + 3, iceD); m.castShadow = false;
    for (let a = x0 + 1.4; a < x1 - 0.4; a += 2.9) for (const [e, n] of [[z0, -1], [z1, 1]]) if (open(a, e + n * 1.5)) column(a, e, 0, n);
    for (let a = z0 + 1.4; a < z1 - 0.4; a += 2.9) for (const [e, n] of [[x0, -1], [x1, 1]]) if (open(e + n * 1.5, a)) column(e, a, n, 0);
  }
  // ---- THE ROOF: slabs of ice reaching out from either side, and the crack between them with the day coming down it ----
  for (let z = -57; z < 58; z += 6.4){
    const g = 1 + R() * 1.6, off = (R() - 0.5) * 3;
    for (const s of [-1, 1]) see(K.deco(new THREE.BoxGeometry(27, 2.4, 6.9), R() < 0.5 ? ice : iceD, off + s * (13.5 + g), HIGH + 1.2 + R() * 1.4, z, 0, 0, s * (0.05 + R() * 0.06)));
    for (let k = 0; k < 3; k++){ const a = (R() * 2 - 1) * 15, h = 1 + R() * 2.4; see(K.deco(new THREE.ConeGeometry(0.16 + h * 0.07, h, 5), ice, a, HIGH - h / 2 + 0.5, z + R() * 6, Math.PI)); }
    if (R() < 0.65) see(K.deco(new THREE.PlaneGeometry(g * 2.4, HIGH + 1), day, off, HIGH / 2 + 0.6, z, 0, R() * 3, 0.05));
  }

  // ---- what the enclave left: steel arches holding the stores up (one of them down), crates, a rail ----
  for (const z of [14, 4, -6]) for (const s of [-1, 1]){ K.box(s * 18.8, z, 0.4, 0.4, 10, metalD); see(K.deco(new THREE.BoxGeometry(0.4, 9, 0.4), metalD, s * 16, 11.4, z, 0, 0, s * 0.9)); see(K.deco(new THREE.BoxGeometry(0.1, 3, 0.5), stripe, s * 18.3, 4, z)); }
  for (const w of LOW) F.wall(w, { body: iceD, cap: snow });
  for (const [x, z, s] of [[-16, 12, 1.2], [-16.4, 9, 0.9], [16, 14, 1.3], [16.6, 0, 1], [-17, -8, 1.2], [-14.6, -9.4, 0.8]]) K.box(x, z, s, s, s * 1.7, crate);
  F.rock(4.6, 13.4, 1.7, 2.4, rock, ice); F.rock(-15.6, 3.6, 1.6, 2.2, rock, ice); F.rock(10, 38, 1.8, 2.6, rock, ice); F.rock(-10.4, 45, 1.6, 2.4, rock, ice);
  light(-11.4, 3.2, 34); light(-8.8, 3, 20, 4); light(17.8, 4, 9, 6); light(-17.8, 4, -3, 6); light(6, 4.4, -13.4, 5);

  // ---- THE DOOR: a steel slab on its track, down to a hand's width off the floor ----
  { const g = new THREE.Group(), [dx, dz] = S.door, slab = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w * 2, DOOR.h, 1.1), metal); slab.position.y = DOOR.h / 2; g.add(slab);
    for (const s of [-1, 1]){
      for (let k = -1; k <= 1; k++){ const rib = new THREE.Mesh(new THREE.BoxGeometry(0.5, DOOR.h, 0.24), metalD); rib.position.set(k * 2.6, DOOR.h / 2, s * 0.62); g.add(rib); }
      const lip = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w * 2, 0.45, 0.3), stripe); lip.position.set(0, 0.3, s * 0.64); g.add(lip);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    g.position.set(dx, DOOR.gap, dz); g.userData.noSolid = true; shared.arenaGroup.add(g);
    addDoor(g, { x: dx, z: dz, hx: DOOR.w, hz: 0.6, h: DOOR.h + 0.6, box: true }, S.door);
    shared.heavyDoor = { g, x: dx, z: dz };
    for (const s of [-1, 1]) K.box(s * (DOOR.w + 0.5), dz, 0.6, 1.7, 11, metalD);
    see(K.deco(new THREE.BoxGeometry(DOOR.w * 2 + 2.6, 4, 2.6), metalD, 0, DOOR.h * 2 + 2.6, dz));   // (up in the roof: the slab under it is what stops you)
    K.slab(0, dz, DOOR.w, 1, DOOR.h + 0.7, HIGH);
    see(K.deco(new THREE.BoxGeometry(DOOR.w * 2 - 0.2, DOOR.h + 1, 0.8), metalD, 0, DOOR.h * 1.5 + 0.7, dz)); }
  // the pin that locks it, on the far side
  { const [x, z] = S.lock; K.box(x, z, 0.5, 0.4, 1.3, metalD); K.deco(new THREE.BoxGeometry(0.8, 0.3, 0.1), lamp, x, 1.1, z - 0.42); }

  // ---- THE SHELTER: cots, blankets, lamps, eight years of it; the transmitter in the middle; the two shafts ----
  for (const [x, z] of S.cots){ K.box(x, z, 0.62, 1.15, 0.5, metalD, { climbable: true }); see(K.deco(new THREE.BoxGeometry(1.16, 0.1, 2.2), cloth, x, 0.55, z)); }
  for (const [x, z] of [[-14.6, -36.4], [14.6, -39], [-14.8, -47], [5, -52.4], [-5, -52.4]]) K.box(x, z, 0.8, 0.7, 1.1, crate);
  { const [x, z] = S.relay; K.box(x, z, 0.9, 0.7, 1.2, metalD); see(K.deco(new THREE.BoxGeometry(1.2, 0.5, 0.06), holo, x, 1.5, z + 0.2, -0.5));
    K.deco(new THREE.CylinderGeometry(0.08, 0.14, 7, 6), metal, x, 4.4, z - 0.3).userData.noSolid = true; for (const h of [5, 6, 7]) see(K.deco(new THREE.BoxGeometry(2.4 - (h - 5) * 0.6, 0.07, 0.07), metal, x, h, z - 0.3)); spot('radio', x, 1.4, z, 0.5); }
  for (const [x, z] of S.shafts.slice(0, 2)){ see(K.deco(new THREE.CircleGeometry(1.9, 20), new THREE.MeshBasicMaterial({ color: 0x0a1224 }), x, 0.04, z, -Math.PI / 2)); see(K.deco(new THREE.TorusGeometry(1.9, 0.16, 6, 20), metalD, x, 0.1, z, Math.PI / 2)); }
  light(-16.6, 3, -37, 6); light(16.6, 3, -39, 6); light(2.6, 3.4, -21, 5); light(0, 3.2, -52, 6);
  solids.push({ x: 0, z: 0, hx: 26, hz: 60, y0: HIGH, h: HIGH + 4, box: true });   // (nobody flies out through the roof)
}
