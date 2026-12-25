// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Story arena: THE BURNING ARCHIVE as the mission plays it (data/missions.js vault), a journey south to north through
// five places. The great hall in the middle is a map of its own too (world/arenas/archive.js); the rest is
// only here. What moves on it (the doors, the floor, a shelf coming down, the Ledger) is game/journey.js's.
//
//      z  138 … 116   the FORECOURT: a terrace over the holy city, where the hero came in from
//      z  116 … 112   the court's own gate, its doors standing open
//      z  112 …  71   THE COURT: open sky, broken walls and pyres of burning books, the archive's front ahead
//      z   71 …  67   the front, and the great doors (door 0)
//      z   67 …  35   THE FALLEN STACKS: shelves to the ceiling, five of them across the way, a gap at one end of each. You
//                     never see further than the next one, and never the hall
//      z   30 … -30   THE GREAT HALL, forty metres tall: the reading dais in the middle, over the vault
//      z  -39 … -78   THE DARK VAULT, under the hall in the story (beside it on the map: the way down is a fall, and the
//                     screen goes dark on the way). Light through the hole you fell by, the Ledger at the far end
//      z  -82 … -128  THE WAY OUT: a passage climbing in flights, a beam to vault, a gap to jump (the vault's door, door 1)
//      z -128 … -138  the terrace over the holy city: daylight
//
// A long arena (arenaZ), so no perches, landmarks or co-op room growth: every solid is where it is written.

import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { V3 } from '../../utils.js';
import { spawnBarrel } from '../hazards.js';
import { addDoor } from '../doors.js';
import { liveProp } from '../camblock.js';
import { arenaKit, seeded } from './kit.js';
import { buildArchiveArena } from './archive.js';
import { shelfFaces, lightShaft } from '../sanctum.js';
import { archPanel, archFrame, guardianStatue, sunburst } from '../shapes.js';
import { ROUTE } from '../../data/journey.js';
import { spot } from '../spots.js';

const PI = Math.PI;

export function buildArchiveRouteArena(L){
  buildArchiveArena({ ...L, route: true });
  const at = shared.anchors, A = shared.archive, pal = L.pal || {}, K = arenaKit(), R = seeded(83), g = shared.arenaGroup;
  const std = (c, r = 0.92, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), glow = (c) => new THREE.MeshBasicMaterial({ color: c });
  const stone = std(pal.stone ?? 0xb89a70), stoneD = std(pal.stoneD ?? 0x8e7250), trim = std(pal.trim ?? 0xd8b46a, 0.5, 0.5), wood = std(pal.wood ?? 0x5a3a24, 0.85),
    woodD = std(pal.woodD ?? 0x3a2416, 0.9), char = std(pal.char ?? 0x241a14, 1), scroll = std(pal.scroll ?? 0xd8c8a0, 0.8), dark = std(pal.recess ?? 0x2c1e30, 1), rib = std(pal.rib ?? 0xa88a62),
    fire = glow(pal.fire ?? 0xff8a2a), ember = glow(pal.ember ?? 0xffc060), holo = glow(pal.holo ?? 0x7ad8ff), black = glow(0x0a0608);
  // the stacks have no light but the fire: their burnt wood keeps a little of its own, so a scorched run reads as shelves, not as a hole
  const burnt = new THREE.MeshStandardMaterial({ color: 0x6a4030, roughness: 1, emissive: 0x3a1608 }), soot = new THREE.MeshStandardMaterial({ color: 0x4a3230, roughness: 1, emissive: 0x1e0e0c });
  const pic = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = K.deco(geo, mat, x, y, z, rx, ry, rz); m.userData.passThrough = true; m.castShadow = false; return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // a MASS of building: a block you can't get on top of, however you climb
  const mass = (x0, x1, z0, z1, h, mat = stoneD) => { const m = K.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, h, mat, { solid: false });
    solids.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, h: Math.max(h, 40), box: true }); return m; };
  // a ROOF over a stretch of the route: nothing stands on it, and a head stops at its underside
  const roof = (x0, x1, z0, z1, y, mat = char, solid = true) => { K.deco(B(x1 - x0, 0.7, z1 - z0), mat, (x0 + x1) / 2, y + 0.35, (z0 + z1) / 2).userData.passThrough = true;
    if (solid) K.slab((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y, 40); };
  // tongues of flame (archive-look.js redraws every one of these cones as a real flame)
  const burn = (x, y, z, r, h) => { const f = pic(new THREE.ConeGeometry(r, h, 7), R() < 0.5 ? fire : ember, x, y + h / 2, z); f.userData.noBake = true; };

  // ================= THE COURT =================
  const C = ROUTE.court;
  for (const s of [-1, 1]){
    mass(s > 0 ? C.half : -31, s > 0 ? 31 : -C.half, 71, C.south, 12);
    for (let z = 76; z < C.south - 1; z += 7.5){   // the cloister's piers, an arch between each two
      pic(B(0.7, 12.4, 1.5), stone, s * (C.half - 0.2), 6.2, z); pic(B(0.9, 0.7, 1.9), trim, s * (C.half - 0.25), 11.2, z);
      if (z + 7.5 < C.south){ const lit = R() < 0.45; pic(archPanel(3.6, 7), lit ? fire : dark, s * (C.half - 0.05), 0.2, z + 3.75, 0, -s * PI / 2, 0); pic(archFrame(3.6, 7, 0.3, 0.3), trim, s * (C.half - 0.02), 0.2, z + 3.75, 0, -s * PI / 2, 0); }
    }
    pic(B(1.4, 0.7, C.south - 71), stone, s * (C.half - 0.1), 12.2, (71 + C.south) / 2);
  }
  // the gate behind you: a way out to the forecourt, its two doors swung back into the court
  { const z0 = C.south, z1 = z0 + 4, zm = (z0 + z1) / 2, hw = 2.7, h = 6.6, side = 14;
    for (const s of [-1, 1]){ mass(s > 0 ? hw : -31, s > 0 ? 31 : -hw, z0, z1, 13); mass(s > 0 ? side : -31, s > 0 ? 31 : -side, z1, 138, 9, stone); }
    K.deco(B(hw * 2 + 0.2, 13 - h, z1 - z0 - 0.1), stoneD, 0, (13 + h) / 2, zm); K.slab(0, zm, hw + 0.1, (z1 - z0) / 2, h, 40);
    pic(archFrame(hw * 2, 9.3, 0.9, 0.7, 14), trim, 0, 0, z0 - 0.1, 0, PI, 0); pic(archFrame(hw * 2, 9.3, 0.9, 0.7, 14), trim, 0, 0, z1 + 0.1);
    pic(B(62, 0.6, 5), trim, 0, 13.2, zm);
    for (const s of [-1, 1]){   // a leaf: hinged on the jamb, leaning back toward the wall so its face shows from the court
      const d = new THREE.Group(), add = (geo, m, x, y, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(s * x, y, z); q.castShadow = q.receiveShadow = q.userData.passThrough = true; d.add(q); };
      add(B(hw - 0.06, h, 0.4), wood, hw / 2, h / 2); for (const y of [0.5, h * 0.36, h * 0.7, h - 0.4]) add(B(hw - 0.1, 0.24, 0.52), trim, hw / 2, y); add(new THREE.TorusGeometry(0.34, 0.07, 6, 18), trim, hw - 0.55, h * 0.3, -0.32);
      d.position.set(s * (hw + 0.1), 0, z0 - 0.3); d.rotation.y = s * 0.6; d.userData.noBake = true; g.add(d);
      const c = { x: s * (hw + 1.2), z: z0 - 0.95, hx: 1.15, hz: 0.95, h, box: true }; solids.push(c); liveProp(d, [c]);
    }
    // outside: a guardian either side of the gate, fires on the corners, a balustrade and the city past it
    const G = guardianStatue(0.9);
    for (const s of [-1, 1]){ const x = s * 7.6, z = z1 + 2.2; K.box(x, z, 1.5, 1.5, 1.1, stoneD); pic(B(3.3, 0.2, 3.3), trim, x, 1.1, z);
      for (const [k, m] of [['stone', stone], ['dark', dark], ['gold', trim], ['blade', trim]]) if (G[k]) pic(G[k], m, x, 1.15, z); solids.push({ x, z, r: 1.2, h: 7 });
      K.column(s * 12.2, 134.8, 0.6, 1.5, stoneD, { seg: 8, wallKick: false }); burn(s * 12.2, 1.5, 134.8, 0.5, 1.5); spot('fire', s * 12.2, 2, 134.8); }
    for (let x = -13; x <= 13; x += 2) K.box(x, 136.8, 0.3, 0.3, 1.05, stone);
    pic(B(side * 2, 0.22, 0.8), trim, 0, 1.12, 136.8); solids.push({ x: 0, z: 137.1, hx: side, hz: 0.55, h: 40, box: true });
  }
  // the archive's front: a cliff of dressed stone, the great doors in the middle of it, fire in every window
  for (const s of [-1, 1]) mass(s > 0 ? 2.7 : -31, s > 0 ? 31 : -2.7, 67, 71, C.front, stone);
  K.deco(B(5.6, C.front - 6.6, 3.9), stone, 0, 6.6 + (C.front - 6.6) / 2, 69); K.slab(0, 69, 2.8, 2, 6.6, 40);
  for (const x of [-15.5, -9.6, -4.4, 4.4, 9.6, 15.5]){ pic(B(1.5, C.front - 1, 0.9), stoneD, x, (C.front - 1) / 2, 71.3); pic(B(2, 0.9, 1.3), trim, x, C.front - 2.2, 71.4); pic(B(2, 1.1, 1.4), stoneD, x, 0.55, 71.4); }
  for (const x of [-12.5, -7, 7, 12.5]) for (const y of [4.5, 13]){ pic(archPanel(2.4, 6), y > 10 || R() < 0.6 ? fire : dark, x, y, 71.06); pic(archFrame(2.4, 6, 0.24, 0.35), trim, x, y, 71.05); pic(B(0.16, 6, 0.2), char, x, y + 3, 71.2); if (y > 10) burn(x + 0.3, y + 4.6, 71.6, 0.9, 3); }
  pic(B(40, 1, 1.6), trim, 0, C.front - 0.6, 71.3); pic(B(40, 0.5, 1.2), stone, 0, 11.6, 71.4);
  pic(archFrame(5.4, 9.3, 0.9, 0.7, 14), trim, 0, 0, 71.1);
  { const s = sunburst(2.6); for (const [geo, m] of [[s.rays, trim], [s.disc, dark], [s.gem, holo]]) pic(geo, m, 0, 14.6, 71.5); }
  K.banner(-8.3 + 2.2, 9.6, 71.9, 0, 1.5, 6.5, pal.banner ?? 0x8a2a20, pal.trim ?? 0xd8b46a, pal.trim ?? 0xd8b46a); K.banner(8.3 - 2.2, 9.6, 71.9, 0, 1.5, 6.5, pal.banner ?? 0x8a2a20, pal.trim ?? 0xd8b46a, pal.trim ?? 0xd8b46a);
  // two guardians of the Order either side of the way in
  const G = guardianStatue(1.05);
  for (const x of [-7.6, 7.6]){ K.box(x, 76, 1.7, 1.7, 1.3, stoneD); pic(B(3.7, 0.2, 3.7), trim, x, 1.3, 76);
    for (const [k, m] of [['stone', stone], ['dark', dark], ['gold', trim], ['blade', trim]]) if (G[k]) pic(G[k], m, x, 1.35, 76); solids.push({ x, z: 76, r: 1.35, h: 8 }); }
  K.box(0, 73, 5, 1.6, 0.3, stoneD, { climbable: true });   // the threshold
  // the way up it: a dry basin, broken walls to fight round, the pyres the Empire made of the shelves by the door
  K.column(0, 91, 2.6, 0.9, stone, { seg: 16, taper: 1, wallKick: false }); pic(new THREE.CylinderGeometry(2.2, 2.2, 0.06, 16), dark, 0, 0.92, 91); K.column(0, 91, 0.6, 3.2, stoneD, { seg: 8 });
  for (const [x, z, hx, hz, h] of [[-9, 99, 2.4, 0.4, 1.1], [8.5, 101, 2.2, 0.4, 1.1], [-13.5, 88, 0.4, 2.2, 1.6], [13.5, 90, 0.4, 2.4, 1.6], [-5.5, 84, 2.2, 0.4, 1.1], [5.5, 82.5, 2.2, 0.4, 1.1]]){ K.box(x, z, hx, hz, h, stone); pic(B(hx * 2 + 0.15, 0.16, hz * 2 + 0.15), trim, x, h, z); }
  for (const [x, z, r] of [[-11.5, 80, 1.5], [12, 96, 1.3], [-15.5, 96, 1.2], [15, 80, 1.4]]){   // a pyre: a heap of shelves and scrolls, alight
    K.column(x, z, r, 0.9, char, { seg: 9, wallKick: false });
    for (let k = 0; k < 6; k++) pic(B(0.16, 0.12, 1.5 + R()), k % 2 ? woodD : char, x + (R() - 0.5) * r, 0.9 + R() * 0.3, z + (R() - 0.5) * r, (R() - 0.5) * 0.8, R() * PI, 0);
    burn(x, 0.9, z, r * 0.7, 2.6); burn(x + r * 0.5, 0.8, z + 0.4, r * 0.4, 1.6); spot('blaze', x, 1.6, z);
  }
  for (const [x, z] of [[-3.4, 104], [10.5, 86], [-16, 83]]) K.rubble(x, z, 1.6, 0.28, stoneD, R() < 0.5);
  spawnBarrel(V3(9.5, 0, 78.5)); spawnBarrel(V3(-14.5, 0, 92));
  door(0, 69, 2.7, 6.6, wood, trim, fire, ember);

  // ================= THE FALLEN STACKS =================
  const S = ROUTE.stacks;
  for (const s of [-1, 1]) mass(s > 0 ? S.half : -31, s > 0 ? 31 : -S.half, 35, 67, S.top, stoneD);
  // the ceiling, burned through at one place, a lattice of beams under it
  { const [hx, hz, hr] = S.hole; roof(-S.half, S.half, 35, hz - hr, S.top, soot, false); roof(-S.half, S.half, hz + hr, 67, S.top, soot, false); roof(-S.half, hx - hr, hz - hr, hz + hr, S.top, soot, false); roof(hx + hr, S.half, hz - hr, hz + hr, S.top, soot, false);
    K.slab(0, 51, S.half, 16, S.top, 40);
    lightShaft(V3(hx + 5, 16, hz + 7), V3(hx, 0, hz), hr * 1.5, hr * 1.4, 0xffc080, 0.24); }
  for (let z = 38; z < 67; z += 4.6) pic(B(S.half * 2, 0.45, 0.4), woodD, 0, S.top - 0.2, z);
  const faces = shelfFaces();
  const shelf = (x0, x1, z, alight) => {   // a run of shelves across the way, floor to ceiling
    if (x1 - x0 < 0.3) return;
    const w = x1 - x0, x = (x0 + x1) / 2, t = 0.5;
    K.box(x, z, w / 2, t, S.top, alight ? burnt : wood);
    for (const d of [-1, 1]){
      if (!alight) faces.add(w - 0.2, S.top - 0.6, x, S.top / 2, z + d * (t + 0.02), d > 0 ? 0 : PI);
      for (let y = 0.5; y < S.top; y += 1.25) pic(B(w, 0.09, 0.16), alight ? soot : woodD, x, y, z + d * (t + 0.03));
      for (let a = x0 + 0.1; a <= x1; a += 2.6) pic(B(0.18, S.top, 0.2), alight ? soot : trim, Math.min(a, x1 - 0.1), S.top / 2, z + d * (t + 0.05));
      if (alight && w > 2) spot('blaze', x, 2, z, Math.min(1.4, w / 8));
      if (alight) for (let a = x0 + 1; a < x1 - 0.6; a += 1.5 + R()){ const y = 0.55 + Math.floor(R() * 4) * 1.25; pic(B(0.8, 0.07, 0.1), ember, a, y, z + d * (t + 0.1)); if (R() < 0.45) burn(a, y, z + d * (t + 0.12), 0.32, 0.9); }
    }
  };
  for (const { z, gap: [a, b], alight } of S.rows){ shelf(-S.half, a, z, alight); shelf(b, S.half, z, alight);
    // the gap: posts either side, and what's left of the run leaning over it
    for (const x of [a, b]) if (Math.abs(x) < S.half - 0.2) K.box(x, z, 0.14, 0.62, S.top, trim);
    const lean = K.deco(B(b - a + 0.2, 3.2, 0.7), alight ? burnt : woodD, (a + b) / 2, 5.4, z, 0.22, 0, 0.05); lean.userData.passThrough = true; K.slab((a + b) / 2, z, (b - a) / 2, 0.8, 3.9, S.top);
  }
  faces.done(pal.cards ?? 0xffffff);
  // a run on its back across the middle lane (vault it), scrolls and cases everywhere else
  for (const [x, z, hx, hz] of S.fallen){ K.box(x, z, hx, hz, 1.05, woodD); for (let k = 0; k < 4; k++) pic(B(0.3, 0.1, 0.9), k % 2 ? scroll : trim, x + (R() - 0.5) * hx * 2, 1.09, z + (R() - 0.5) * hz * 2, 0, R() * 3, 0); }
  for (let k = 0; k < 46; k++){ const x = (R() - 0.5) * 27, z = 37 + R() * 29; pic(k % 3 ? B(0.18, 0.05, 0.42) : new THREE.CylinderGeometry(0.07, 0.07, 0.5, 6), k % 4 ? scroll : holo, x, 0.05, z, k % 3 ? 0 : PI / 2, 0, R() * 3).rotation.y = R() * 6; }
  // the shelf that comes down as you pass (game/journey.js swings it): it hangs over the lane when it lands, and you walk under it
  { const [x, z, lean] = S.topple, h = new THREE.Group(), w = 2.4; h.position.set(x, 0, z);
    const add = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); q.castShadow = true; q.receiveShadow = true; h.add(q); };
    add(B(w, 7, 0.5), wood, 0, 3.5, 0); for (let y = 0.4; y < 7; y += 1.1) add(B(w + 0.1, 0.1, 0.7), woodD, 0, y, 0); for (const s of [-1, 1]) add(B(0.16, 7, 0.74), trim, s * w / 2, 3.5, 0);
    for (let y = 0.9; y < 6.5; y += 1.1) for (let a = -w / 2 + 0.3; a < w / 2 - 0.2; a += 0.35) if (R() < 0.7) add(B(0.2, 0.6, 0.56), R() < 0.5 ? holo : scroll, a, y, 0);
    h.userData.noBake = true; g.add(h); const c = { x, z, hx: w / 2 + 0.06, hz: 0.37, h: 7, box: true }; solids.push(c); A.topple = { g: h, lean, c }; }   // (solid while it stands; once it leans, only its foot is: game/journey.js)

  // ================= THE GREAT HALL's walls: solid here, because there is something past them =================
  for (const s of [-1, 1]) solids.push({ x: s * 16.6, z: 32.5, hx: 14.4, hz: 2.9, h: 40, box: true });
  K.slab(0, 32.5, 2.3, 2.9, 7.9, 40);
  solids.push({ x: 0, z: -33.5, hx: 31, hz: 3.9, h: 40, box: true });

  // ================= THE DARK VAULT =================
  const V = ROUTE.vault, [hx, hz, hr] = V.hole;
  for (const s of [-1, 1]) mass(s > 0 ? V.half : -31, s > 0 ? 31 : -V.half, -82, -39, V.top + 1);
  mass(-31, 31, -39.2, -37.4, V.top + 1);
  for (const s of [-1, 1]) mass(s > 0 ? 2.3 : -V.half, s > 0 ? V.half : -2.3, -82, -78, V.top + 1, stone);
  K.deco(B(4.8, V.top + 1 - 5, 3.9), stone, 0, 5 + (V.top - 4) / 2, -80); K.slab(0, -80, 2.4, 2, 5, 40);
  for (const [x0, x1, z0, z1] of [[-V.half, V.half, -78, hz - hr], [-V.half, V.half, hz + hr, -39], [-V.half, hx - hr, hz - hr, hz + hr], [hx + hr, V.half, hz - hr, hz + hr]]) roof(x0, x1, z0, z1, V.top, stoneD, false);
  // the hole you came by: torn edges, and the hall's firelight standing in it
  for (let k = 0; k < 14; k++){ const a = k / 14 * PI * 2, r = hr * (0.98 + R() * 0.2); K.deco(new THREE.DodecahedronGeometry(1 + R() * 0.8, 0), k % 3 ? stoneD : char, hx + Math.cos(a) * r, V.top + 0.1 + R() * 0.5, hz + Math.sin(a) * r, R() * 3, R() * 3, 0).userData.passThrough = true; }
  for (const [x, z, w, d] of [[hx, hz - hr, hr * 2, 0.4], [hx, hz + hr, hr * 2, 0.4], [hx - hr, hz, 0.4, hr * 2], [hx + hr, hz, 0.4, hr * 2]]) pic(B(w, 9, d), char, x, V.top + 5, z);
  pic(B(hr * 2, 0.2, hr * 2), glow(0x7a4630), hx, V.top + 9.5, hz);
  lightShaft(V3(hx + 1.6, V.top + 2, hz + 2.4), V3(hx, 0, hz), hr * 1.5, hr * 1.5, 0xffc890, 0.3);
  // the heap under it: what the floor was
  for (const [x, z, r, h] of [[1.9, -44.4, 1.3, 0.42], [-2.2, -47.6, 1.1, 0.4], [2.6, -48.4, 0.9, 0.35], [-1.8, -43.7, 0.9, 0.38]]){ const m = K.column(x, z, r, h, stoneD, { seg: 7, wallKick: false }); solids[solids.length - 1].climbable = true; m.rotation.y = R() * 3; }
  for (let k = 0; k < 16; k++){ const a = R() * PI * 2, r = 3 + R() * 3.6; pic(new THREE.DodecahedronGeometry(0.18 + R() * 0.24, 0), k % 2 ? stone : stoneD, hx + Math.cos(a) * r, 0.12, hz + Math.sin(a) * r, R() * 3, R() * 3, 0); }
  // the pillars: two rows down the vault, a ring of trim high and low, a cold lamp on each
  for (const x of [-9.5, 9.5]) for (const z of [-52, -61, -70]){ K.column(x, z, 1.05, V.top, stone, { seg: 10, taper: 1 }); for (const y of [0.4, V.top - 1.2]) pic(new THREE.CylinderGeometry(1.35, 1.35, 0.8, 10), trim, x, y, z); pic(new THREE.CylinderGeometry(1.09, 1.09, 0.5, 10), holo, x, 3.6, z); }
  for (const z of [-52, -61, -70]) pic(B(V.half * 2, 1, 1.1), rib, 0, V.top - 0.5, z);
  // the walls: the oldest records, behind bronze
  const old = shelfFaces();
  for (const s of [-1, 1]) for (let z = -43; z > -77; z -= 6.8){ const X = s * (V.half - 0.06); old.add(5, 5.4, X, 3.5, z, -s * PI / 2); pic(B(0.4, 0.3, 5.6), trim, X, 6.4, z); pic(B(0.4, 0.4, 5.6), stone, X, 0.6, z); pic(B(0.7, V.top, 0.9), stone, X, V.top / 2, z - 3.4); for (let k = -2; k <= 2; k++) pic(B(0.14, 5.4, 0.12), trim, X - s * 0.12, 3.5, z + k * 1.2); }
  for (const s of [-1, 1]){ old.add(8, 5.4, s * 9, 3.5, -77.94, 0); pic(B(8.4, 0.3, 0.4), trim, s * 9, 6.4, -77.9); }
  old.done(0x8fb4d8);
  // the Ledger's stand, on two low steps before the far door
  { const [x, z] = V.ledger; K.box(x, z, 2.6, 2.2, 0.3, stoneD, { climbable: true }); K.box(x, z, 1.7, 1.4, 0.6, stone, { climbable: true }); pic(B(5.3, 0.08, 4.5), trim, x, 0.29, z);
    K.box(x, z, 0.42, 0.42, 1.65, stoneD); pic(B(1.1, 0.12, 1.1), trim, x, 1.68, z);
    const b = new THREE.Group(), add = (geo, m, y, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.rotation.z = rz; b.add(q); };
    add(B(0.62, 0.14, 0.8), trim, 0); add(B(0.54, 0.16, 0.72), scroll, 0.03); add(new THREE.OctahedronGeometry(0.14), holo, 0.42); add(new THREE.TorusGeometry(0.42, 0.02, 5, 26).rotateX(PI / 2), holo, 0.2);
    b.position.set(x, 1.95, z); b.userData.noBake = true; g.add(b); A.ledger = b; spot('holo', x, 2, z); }
  door(1, -80, 2.3, 5, stoneD, trim, holo, holo);
  A.dust = [hx, hz];

  // ================= THE WAY OUT =================
  const E = ROUTE.out;
  for (const s of [-1, 1]){ mass(s > 0 ? E.half : -31, s > 0 ? 31 : -E.half, -128, -82, 22); for (let z = -85; z > -127; z -= 5.4){ pic(B(0.6, 16, 0.9), stone, s * (E.half - 0.1), 8, z); } }
  const flight = (z, y) => { for (let k = 0; k < 3; k++) K.box(0, z - k, E.half, 0.5, y + 0.45 * (k + 1), k % 2 ? stoneD : stone, { climbable: true }); };
  const floor = (z0, z1, y, hw = E.half) => { K.box(0, (z0 + z1) / 2, hw, (z0 - z1) / 2, y, stoneD, { climbable: true }); pic(B(hw * 2, 0.05, 0.3), trim, 0, y + 0.01, z1 + 0.2); };
  flight(-90.5, 0); floor(-93, -104, 1.35);
  K.box(0, -98.5, E.half, 0.5, 1.0, woodD, { y: 1.35 }); solids[solids.length - 1].h = 2.35; pic(B(E.half * 2, 0.12, 1.1), trim, 0, 2.36, -98.5);   // a beam across: vault it
  flight(-104.5, 1.35); floor(-107, -111.6, 2.7);
  K.box(2.6, -114.6, 1.1, 0.7, 1.4, stoneD); K.box(-3.2, -112.6, 1, 0.7, 1.4, stoneD);   // the gap's floor: a block at each side to climb back by
  floor(-115.2, -121, 2.7); flight(-121.5, 2.7); floor(-124, -138, 4.05, 14);
  for (const [z0, z1, y] of [[-82, -93, 7.4], [-93, -107, 8.6], [-107, -121.5, 9.6], [-121.5, -128, 10.6]]) roof(-E.half, E.half, z1, z0, y, stoneD);
  for (let z = -86; z > -127; z -= 5.4) pic(B(E.half * 2, 0.6, 0.8), rib, 0, (z > -93 ? 7.2 : z > -107 ? 8.4 : z > -121 ? 9.4 : 10.4), z);
  for (let z = -88; z > -126; z -= 10.8) for (const s of [-1, 1]) pic(new THREE.SphereGeometry(0.2, 8, 6), ember, s * (E.half - 0.6), z > -93 ? 3.2 : z > -107 ? 4.6 : 6, z);
  // the mouth and the terrace: the cliff the temple is cut into, daylight past it
  mass(-31, -14, -138, -128, 9, stone); mass(14, 31, -138, -128, 9, stone);
  K.deco(B(62, 18, 3), stone, 0, 10.6 + 9, -127).userData.passThrough = true;
  pic(archFrame(E.half * 2, 6.4, 0.8, 0.8, 14), trim, 0, 4.05, -128.7, 0, PI, 0);
  for (let x = -12; x <= 12; x += 3) K.box(x, -137.2, 0.35, 0.35, 5.1, stone);
  K.box(0, -137.2, 13, 0.25, 5.0, trim, { solid: false }).visible = false; solids.push({ x: 0, z: -137.4, hx: 14, hz: 0.5, h: 5.1, box: true });
  pic(B(26, 0.2, 0.6), trim, 0, 5.15, -137.2);

  /* a pair of tall doors in their frame (one live piece: world/doors.js opens it) */
  function door(k, z, hw, h, leaf, metal, seam, lamp){
    const d = new THREE.Group(), side = z > 0 ? 1 : -1, add = (geo, m, x, y, zz) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, zz); q.castShadow = true; q.receiveShadow = true; d.add(q); };
    for (const s of [-1, 1]){ add(B(hw - 0.06, h, 0.6), leaf, s * hw / 2, h / 2, 0); for (const y of [0.5, h * 0.36, h * 0.7, h - 0.4]) add(B(hw - 0.1, 0.24, 0.72), metal, s * hw / 2, y, 0); add(new THREE.TorusGeometry(0.34, 0.07, 6, 18), metal, s * 0.55, h * 0.3, side * 0.42); }
    add(B(0.1, h - 0.3, 0.5), seam, 0, h / 2, 0); add(new THREE.OctahedronGeometry(0.22), lamp, 0, h * 0.53, side * 0.42);
    d.position.set(0, 0, z); d.userData.noBake = true; g.add(d);
    const solid = { x: 0, z, hx: hw, hz: 0.5, h, box: true }; solids.push(solid);
    addDoor(d, solid, [0, z]);
  }
}
