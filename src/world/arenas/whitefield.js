// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Battle map: the White Field on Hoth, open snow in front of the enclave's old base, laid out for one very large attack.

import * as THREE from 'three';
import { hazardZones, shared, solids } from '../../state.js';
import { moundY } from '../collision.js';
import { arenaKit, seeded } from './kit.js';
import { fieldKit, strike } from './field.js';
import { craftMesh } from '../craft/index.js';
import { spot } from '../spots.js';

/* THE WHITE FIELD (230 across, half 115). The other Hoth battle holds a trench; this one attacks over open ground, so there is
   next to nothing on it. +z is yours: the attack runs from z +90 to the old base at z −70 and past it.
     · KAST'S SHIPS on the near edge (z +97), and between them the TUNNEL MOUTH you came up out of;
     · three stretches side by side, each its own kind of ground:
         THE RIDGE (x −90…−32)   a long smooth hill, a big gun dug in on the back of it
         THE OPEN SNOW (−26…26)  craters with a lip to lie behind, smoke, nothing else
         THE FROZEN LAKE (34…88) flat ice, quick underfoot (game/thin-ice.js), that shells break open;
     · a SHAFT in each stretch (z +22): the top of a stair out of the tunnels, where one group of the wounded waits;
     · THE OLD BASE (z −64 and beyond): a rise in three terraces, the gate wall, two gun posts, the broken generator (the one
       landmark, seen from everywhere) and a yard in front of it with room for a duel;
     · glaciers behind the base and down both flanks, past the edge.
   Kept bare on purpose: no crates, barrels or barricades in the middle. The low cover there is snow. */
const PLAN = {
  // the hill: a smooth one, 4 m at the top (half a ball most of which is under the snow, so its foot is a slope and not a step)
  ridge: { x: -61, z: 2, along: 60, across: 33, base: -4, top: 4 },
  teeth: [[-46, 30, 1.6, 2.4], [-76, 17, 1.8, 2.8], [-45, -9, 1.5, 2.2], [-81, -20, 1.9, 2.8], [-73, 47, 1.6, 2.4]],
  // craters: [x, z, radius]. Each has a lip of thrown snow, broken in four
  craters: [[-13, 44, 4.6], [12, 34, 5.4], [-10, 12, 5.2], [15, 4, 4.4], [-16, -16, 4.6], [8, -26, 5.6], [-4, -42, 4.4]],
  // low snow berms, [x, z, half-length, height, alongX]: the few on the hill and at the lake's shore
  berms: [[-70, 37, 4, 1.15, 1], [-50, 11, 3.6, 1.15, 1], [-70, 9, 3.6, 1.15, 1], [-58, -19, 4, 1.15, 1], [-74, -19, 3, 1.15, 1],
          [40, 37, 3.4, 1.15, 1], [80, 35, 3.6, 1.15, 1], [44, 9, 3.2, 1.15, 1], [82, 9, 3, 1.15, 1], [42, -19, 3.4, 1.15, 1], [78, -19, 3.4, 1.15, 1],
          [-60, 63, 4, 1.15, 1], [0, 63, 4, 1.15, 1], [60, 63, 4, 1.15, 1]],
  // slabs of lake ice heaved up on edge: [x, z, half-length, height, alongX]
  slabs: [[58, 26, 2.6, 1.3, 1], [70, -4, 2.8, 1.3, 1], [54, -30, 2.4, 1.3, 1], [68, 48, 2.2, 1.2, 1]],
  lake: { x: 61, z: 6, rx: 27, rz: 50 },
  shafts: [[-58, 24], [3, 22], [62, 22]],
  gun: [-66, -10],
  rise: { x0: -78, x1: 78, z0: -116, z1: -64, tiers: 3 },   // (tops 0.45, 0.9, 1.35, climbing away from you)
  wall: [[-48, -74, 13, 2.6, 1], [-22, -74, 6, 2.6, 1], [22, -74, 6, 2.6, 1], [48, -74, 13, 2.6, 1]],   // the gate wall: three ways through
  posts: [[-34, -83], [34, -83]],
  gen: [0, -108],
  glaciers: [[-126, -132, 126, -132, 44, 70], [-128, -120, -126, 40, 26, 46], [128, -120, 126, 40, 26, 46]],
  ships: [[-27, 98], [27, 98]],
  mouth: [0, 98],
};
export const WHITEFIELD_LAKE = PLAN.lake;
// (written out, not made with collision.js mound(): this file is read before that one is ready)
const Q = PLAN.ridge, HILL = { mound: true, climbable: true, x: Q.x, z: Q.z, a: Q.along, b: Q.across, cos: 0, sin: 1, base: Q.base, h: Q.top };
const hill = (x, z) => Math.max(0, moundY(HILL, x, z));   // how high the ridge is there

export const WHITEFIELD_SPOTS = {
  allyStart: [0, 80, Math.PI],
  enemyStart: [[0, -62], [-56, -60], [56, -60], [-30, -56], [30, -56]],
  fronts: [[0, 62], [0, 36], [0, 10], [0, -18], [0, -50], [0, -74]],
  points: { gun: PLAN.gun, west: PLAN.posts[0], east: PLAN.posts[1], yard: [0, -90], shaftWest: PLAN.shafts[0], shaftMid: PLAN.shafts[1], shaftEast: PLAN.shafts[2] },
  shafts: PLAN.shafts, posts: PLAN.posts, ships: PLAN.ships, gun: PLAN.gun, yard: [0, -90],
  cover: PLAN.berms.map(([x, z]) => [x, z + 1.4, Math.PI]),
  enemyCover: PLAN.berms.map(([x, z]) => [x, z - 1.4, 0]),
  craters: PLAN.craters.map(([x, z]) => [x, z]),
};

export function buildWhitefieldArena(L){
  const pal = L.pal || {}, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, ...o });
  const snow = std(pal.snow ?? 0xd4e2f2), snowD = std(pal.snowD ?? 0xa4b8d6), ice = std(pal.ice ?? 0x8cc4e0), rock = std(pal.rock ?? 0x707c98);
  const metal = std(pal.metal ?? 0xa8b0bc), metalD = std(pal.metalD ?? 0x687488), imp = std(pal.imperial ?? 0x5c6478), stripe = std(pal.stripe ?? 0xe0a040);
  const scorch = new THREE.MeshBasicMaterial({ color: pal.scorch ?? 0x3a4468, transparent: true, opacity: 0.6, depthWrite: false });
  const dark = new THREE.MeshBasicMaterial({ color: 0x101a30 }), lamp = new THREE.MeshBasicMaterial({ color: pal.lamp ?? 0xffcc78 }), red = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  const K = arenaKit(), R = seeded(119), F = fieldKit(K, R);
  const at = shared.anchors = { field: [], needles: [], hulks: [], glacier: [], gen: null };   // the pieces redrawn once the layout stands (icefront-look.js)
  const flat = (m) => { m.castShadow = false; m.userData.passThrough = true; return m; };
  const berm = (w, body = snowD) => F.wall(w, { body, cap: snow });

  // ---- THE RIDGE: a hill you walk up from any side, and the big gun on the back of it ----
  solids.push({ ...HILL });
  { const m = K.deco(new THREE.SphereGeometry(1, 56, 18, 0, Math.PI * 2, 0, Math.PI / 2), snowD, Q.x, Q.base, Q.z); m.scale.set(Q.across, Q.top - Q.base, Q.along); m.castShadow = false; m.userData.noSolid = m.userData.passThrough = true; }
  for (const [x, z, r, h] of PLAN.teeth) F.rock(x, z, r, h, rock, ice, hill(x, z) - 0.3);
  { const [x, z] = PLAN.gun, y = hill(x, z) - 0.15;   // a siege gun: a drum, a housing and a barrel as long as a house
    K.box(x, z, 2.6, 2.6, 1.0, metalD, { y });
    K.box(x, z - 0.4, 1.7, 2.1, 1.9, imp, { y: y + 1.0 });
    K.deco(new THREE.CylinderGeometry(0.34, 0.5, 11, 10), metal, x, y + 4.6, z + 4.6, Math.PI / 2 - 0.42, 0, 0);
    K.deco(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 10), metalD, x, y + 6.75, z + 9.4, Math.PI / 2 - 0.42, 0, 0);
    solids.push({ x, z: z + 3.4, hx: 0.6, hz: 2.6, y0: y + 2.5, h: y + 5, box: true });
    for (const s of [-1, 1]){ K.box(x + s * 3.6, z, 0.5, 2.2, 1.3, imp, { y }); K.deco(new THREE.BoxGeometry(0.2, 0.2, 3.4), stripe, x + s * 1.75, y + 2.9, z - 0.4); }
    K.deco(new THREE.SphereGeometry(0.22, 8, 6), red, x, y + 3.15, z - 1.6); spot('generator', x, y + 2, z, 1.6); }

  // ---- THE OPEN SNOW: craters, each with a broken lip to lie behind ----
  PLAN.craters.forEach(([x, z, r], i) => {
    F.crater(x, z, r, scorch);
    const g = r + 0.4;
    for (const [dx, dz, ax] of [[0, g, 1], [0, -g, 1], [g, 0, 0], [-g, 0, 0]]){
      if ((i * 7 + dx * 3 + dz) % 5 > 3.4) continue;   // (a side blown out here and there)
      berm([x + dx + (ax ? (R() - 0.5) * 1.4 : 0), z + dz + (ax ? 0 : (R() - 0.5) * 1.4), r * (ax ? 0.52 : 0.4), 0.95 + R() * 0.25, ax]);
    }
    if (i % 2) hazardZones.push(strike(x, z, r * 0.8, 3 + i * 2.6, pal.blast ?? 0xff7a40, { period: 14, walker: true }));
  });

  // ---- THE FROZEN LAKE: a sheet of clear ice, cracked, with slabs of it heaved up on edge ----
  { const { x, z, rx, rz } = PLAN.lake, sheet = new THREE.MeshStandardMaterial({ color: pal.lake ?? 0x86b8d8, roughness: 0.25 }), shore = new THREE.MeshBasicMaterial({ color: pal.snow ?? 0xe4eef8, transparent: true, opacity: 0.55, depthWrite: false });
    const lake = flat(K.deco(new THREE.CircleGeometry(1, 56), sheet, x, 0.03, z, -Math.PI / 2)); lake.scale.set(rx, rz, 1); lake.receiveShadow = true;
    const rim = flat(K.deco(new THREE.RingGeometry(0.965, 1.03, 56), shore, x, 0.045, z, -Math.PI / 2)); rim.scale.set(rx, rz, 1);
    const crack = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.5, depthWrite: false }), pts = [];
    for (let i = 0; i < 26; i++){   // long white cracks, forking
      let a = R() * Math.PI * 2, q = Math.sqrt(R()) * 0.8, px = x + Math.cos(a) * q * rx, pz = z + Math.sin(a) * q * rz, d = R() * Math.PI * 2;
      for (let k = 0; k < 5; k++){
        const l = 1.6 + R() * 4, w = 0.05 + R() * 0.07, nx = px + Math.sin(d) * l, nz = pz + Math.cos(d) * l, sx = Math.cos(d) * w, sz = -Math.sin(d) * w;
        if (((nx - x) / rx) ** 2 + ((nz - z) / rz) ** 2 > 0.88) break;
        pts.push(px - sx, 0, pz - sz, px + sx, 0, pz + sz, nx + sx, 0, nz + sz, px - sx, 0, pz - sz, nx + sx, 0, nz + sz, nx - sx, 0, nz - sz);
        px = nx; pz = nz; d += (R() - 0.5) * 1.5;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    crack.side = THREE.DoubleSide; flat(K.deco(g, crack, 0, 0.055, 0)); }
  for (const w of PLAN.slabs) berm(w, ice);

  for (const [x, z, hl, h, ax] of PLAN.berms) berm([x, z, hl, h + hill(x, z), ax]);   // (on the hill they stand on its slope)

  // ---- A SHAFT in each stretch: a ring of cut ice blocks round a stair going down, a lamp on a pole ----
  for (const [x, z] of PLAN.shafts){
    const y = hill(x, z);
    flat(K.deco(new THREE.CircleGeometry(2.1, 18), dark, x, y + 0.16, z, -Math.PI / 2));
    for (const s of [-1, 1]) K.box(x + s * 2.5, z, 0.45, 2.4, 1.2 + y, ice);
    K.box(x, z - 2.5, 2.9, 0.45, 1.5 + y, ice);
    K.deco(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 6), metalD, x + 2.5, y + 2.6, z - 2.4); K.deco(new THREE.SphereGeometry(0.24, 8, 6), lamp, x + 2.5, y + 4.35, z - 2.4);
  }

  // ---- THE OLD BASE: the rise, the gate wall, the gun posts, the yard, the broken generator ----
  const P = PLAN.rise, n0 = solids.length, Y = F.rise(P.x0, P.x1, P.z0, P.z1, P.tiers, { body: snowD, cap: snow }, { inset: 5, dir: -1 });
  for (const s of solids.slice(n0)) s.step = true;   // (ground a body can stand on, or be put down on: world/collision.js spotBlocked)
  for (const w of PLAN.wall) F.wall(w, { body: imp, cap: stripe });
  for (const [x, z] of [[-9, -74], [9, -74], [-33, -74], [33, -74]]){ K.box(x, z, 1.1, 1.1, 5.2, metalD); K.deco(new THREE.BoxGeometry(0.5, 0.3, 0.14), red, x, 4.4, z + 1.15); }
  K.banner(-9, 3.1, -72.8, 0, 1.3, 2.6, 0x2a2e38, 0x5c6478, 0xd8dce4); K.banner(9, 3.1, -72.8, 0, 1.3, 2.6, 0x2a2e38, 0x5c6478, 0xd8dce4);
  for (const [x, z] of PLAN.posts){ K.box(x, z - 3.6, 3.2, 0.5, 1.2 + 0.9, imp); K.box(x + (x < 0 ? -3.6 : 3.6), z, 0.5, 2.6, 1.2 + 0.9, imp); }
  { const [gx, gz] = PLAN.gen;
    at.gen = K.column(gx, gz, 5.2, 12 + Y, metalD, { wallKick: false, seg: 14, taper: 0.8 });
    K.deco(new THREE.SphereGeometry(5, 16, 9, 0.7, Math.PI * 1.5, 0, Math.PI / 2), metal, gx, 12 + Y, gz);   // (its dome is broken open on one side)
    solids.push({ x: gx, z: gz, r: 4.6, h: 15 + Y });
    K.deco(new THREE.CylinderGeometry(0.4, 0.7, 11, 8), metalD, gx + 1.6, 19 + Y, gz, 0, 0, -0.24);
    for (const s of [-1, 1]){ K.box(gx + s * 10, gz + 2, 2.2, 3.4, 3.4 + Y, rock); K.box(gx + s * 16, gz + 4, 2.6, 2.2, 2.2 + Y, metalD); }
    spot('generator', gx, 5, gz, 3); }
  for (const [x, z, r, h] of [[-66, -96, 2.6, 4], [62, -98, 2.8, 4.4], [-60, -84, 1.8, 2.6]]) F.rock(x, z, r, h, rock, ice, 0.9);

  // ---- your edge: Kast's ships, down on the snow, and the tunnel mouth between them ----
  PLAN.ships.forEach(([x, z], i) => { const g = craftMesh('gunship', { color: 0xd6d2c8, color2: 0x2f6fd0 }, true); g.position.set(x, 1.6, z); g.rotation.y = Math.PI + (i ? -0.16 : 0.16); g.userData.noBake = g.userData.noSolid = true; shared.arenaGroup.add(g);
    solids.push({ x, z, hx: 2.6, hz: 7, h: 5.2, box: true }); });
  { const [x, z] = PLAN.mouth;
    for (const s of [-1, 1]) F.rock(x + s * 5.4, z + 1, 3.2, 6.4, ice, snow);
    F.rock(x, z + 4.6, 4.6, 8, ice, snow);
    K.box(x, z + 1.2, 2.6, 0.4, 3.6, dark); K.deco(new THREE.SphereGeometry(0.24, 8, 6), lamp, x + 2.7, 3.2, z - 0.4); }

  const glac = { body: std(pal.glacier ?? 0x9ccce4), body2: std(pal.glacierD ?? 0x84b4d8), cap: std(pal.glacierCap ?? 0xe4eef8) };
  for (const [x0, z0, x1, z1, h0, h1] of PLAN.glaciers) F.glacier(x0, z0, x1, z1, [h0, h1], glac, { every: 12 });
}
