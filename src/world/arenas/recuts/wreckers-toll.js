// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WRECKERS' TOLL's own plan (data/recuts.js; the world is the starship graveyard of Jakku): inside a broken warship.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { shared, solids } from '../../../state.js';
import { spawnBarrel, spawnVent } from '../../hazards.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THE BROKEN HULL (half-size 48). Not a yard of scrap round you: one warship on its back, and you are in it.
     · the SPINE: a hall 24 m wide and 90 long down the middle, north to south, under the ship's bare RIBS. The crawler
       goes down it, round what fell from the roof;
     · the SIDES: plated walls between the ribs, torn open in three bays on the west and three on the east, never
       opposite, so every core is a different way in and out;
     · the HOLDS past them: two long decks of wreckage, two cores in each;
     · the camp at the north end, in the mouth of the wreck. */
export function buildBrokenHull(L){
  const pal = L.pal || {}, S = CUT_SPOTS.toll;
  const hull = mat(pal.hull ?? 0x8a8a84), hullD = mat(pal.hullD ?? 0x5e5e5a), rust = mat(pal.rust ?? 0x7a5236), sand = mat(pal.sand ?? 0xb0905e, 1), cloth = mat(pal.cloth ?? 0x9a6a46, 1, 0, { side: THREE.DoubleSide }), imp = mat(pal.imperial ?? 0x3a3e46), dark = mat(pal.dark ?? 0x2a2622);
  const lamp = glow(pal.lamp ?? 0xffc070), plasma = glow(pal.plasma ?? 0x6ad8ff);
  const { K, R, F } = recutKit(L, 229);
  const at = shared.anchors = { field: [], tents: [], ship: null, shipTop: null, bell: null };
  const X = 12.5, BAY = 9;

  // ---- the RIBS and what's left of the roof ----
  const arch = (z, whole) => {
    const n = 12, pts = [];
    for (let i = 0; i <= n; i++){ const u = Math.PI - i / n * Math.PI; pts.push(new THREE.Vector3(Math.cos(u) * X, 9 + Math.sin(u) * 8.5, z + Math.sin(u) * 0.8)); }
    const parts = whole ? [pts] : [pts.slice(0, 5), pts.slice(8 + (z & 1))];
    for (const p of parts) if (p.length > 1){ const m = K.deco(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), p.length * 2, 0.55, 6), hullD, 0, 0, 0); m.userData.passThrough = true; }
  };
  for (let i = 0; i <= 9; i++){
    const z = -40.5 + i * BAY;
    for (const s of [-1, 1]){ K.box(s * X, z, 0.75, 0.75, 9.6, hullD); K.box(s * (X + 0.1), z, 1.3, 1.1, 0.9, rust); }
    arch(z, i % 3 !== 1);
  }
  for (const [x, y, z0, z1] of [[0, 17.6, -36, 6], [0, 17.6, 18, 41], [-8.6, 15.2, -41, -8], [8.6, 15.2, 2, 41], [-8.6, 15.2, 12, 32]]) K.deco(new THREE.BoxGeometry(0.6, 0.6, z1 - z0), hullD, x, y, (z0 + z1) / 2).userData.passThrough = true;   // the keel and the stringers
  for (const [x, z, w, d, r] of [[-9.2, -31, 6, 7, 0.75], [9.4, -14, 6, 8, -0.72], [9.2, 31, 6, 7, -0.75], [-9.4, 5, 6, 8, 0.7]]) picture(K.deco(new THREE.BoxGeometry(w, 0.22, d), hull, x, 14.4, z, 0, 0, r));   // plates still hanging
  for (const [x, z, l] of [[-4, -26, 5], [5, 14, 6.5], [-2, 32, 4], [6, -36, 5.5]]) picture(K.deco(new THREE.CylinderGeometry(0.05, 0.05, l, 4), dark, x, 16.5 - l / 2, z, 0.06, 0, 0.08));   // cables

  // ---- the SIDES: plate between the ribs, torn open in three bays each ----
  const torn = { '-1': [18, -18, -36], 1: [0, -27, 27] };
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++){
    const z = -36 + i * BAY;
    if (torn[s].includes(z)){ F.wall([s * (X + 0.2), z - 3.1, 0.8, 1.55, 0], { body: hullD, cap: rust }, { jag: true }); continue; }
    F.wall([s * X, z, 3.7, 5.2 + R() * 2, 0], { body: i % 3 ? hull : rust, cap: hullD }, { plate: true });
  }

  // ---- in the SPINE: what fell, always to one side of the crawler's way ----
  for (const w of [[6.6, -33, 2.6, 1.55, 1], [-8, -26.5, 2, 1.55, 1], [5.2, -19.5, 2.2, 1.55, 1], [-5, -8, 2.4, 1.55, 1], [-6, 2.5, 2, 1.55, 1], [6.4, 10.5, 2.4, 1.55, 1], [-7.4, 24, 2.2, 1.55, 1], [6, 24.6, 2.4, 1.55, 1], [6.6, 35, 2, 1.55, 1], [-6.6, 34, 2, 1.55, 1]]) F.wall(w, { body: hullD, cap: rust }, { jag: true });
  K.rubble(9, -8, 5, 0.42, hullD, false); K.rubble(-9.2, 14, 5, 0.42, rust, false);
  for (const [x, z, hx, hz] of [[-8, -37, 2.6, 2], [8, 2, 2.6, 2.2], [-8, 9, 2.4, 1.8], [8.4, 18.6, 2.4, 2]]) F.drift(x, z, hx, hz, sand);

  // ---- the HOLDS: a wreck round each core, plates and freight between ----
  for (const [x, z, hl, h, ax] of [[-24, 31, 3.4, 4.4, 1], [-38, 17, 3, 4.6, 0], [-25, 8, 3.2, 4.2, 1], [-39, 1, 3, 4.8, 0], [-22, -5, 2.6, 4.2, 1], [-28, -24, 3.4, 4.6, 1], [-40, -28, 3, 4.6, 0], [24, 14, 3.2, 4.6, 1], [39, 13, 3, 4.6, 0], [26, -8, 3.2, 4.4, 1], [40, -12, 3, 4.6, 0], [23, -20, 2.6, 4.2, 1], [38, -25, 3, 4.6, 0], [27, 34, 3.2, 4.4, 1], [39, 30, 3, 4.4, 0]])
    F.wall([x, z, hl, h, ax], { body: R() < 0.3 ? rust : hull, cap: hullD }, { plate: true });
  for (const [x, z, hl, ax] of [[-27, 19, 2.2, 1], [-20, 24, 1.8, 0], [-33, 9, 2, 1], [-26, -11, 2.2, 1], [-20, -17, 1.8, 0], [-34, -18, 2, 1], [-22, -34, 2.4, 1], [-35, -38, 2.2, 1], [26, 2, 1.8, 0], [33, 9, 2.2, 1], [20, 5.5, 2, 1], [31, -15, 2.2, 1], [21, -29, 1.8, 0], [30, -37, 2.4, 1], [20, 24, 2.2, 1], [33, 24, 2, 1]]) F.wall([x, z, hl, 1.55, ax], { body: hullD, cap: rust }, { jag: true });
  for (const [x, z] of S.cores){   // the machine each core sits in: a burst drum, its light still on
    const s = Math.sign(x), bx = x + s * 2.9;
    K.column(bx, z, 1.5, 3.4, hullD, { seg: 12, taper: 0.92 }); for (const y of [0.9, 1.9, 2.9]) picture(K.deco(new THREE.TorusGeometry(1.52, 0.1, 6, 20), rust, bx, y, z, Math.PI / 2));
    picture(K.deco(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 16), plasma, bx, 3.42, z)); picture(K.deco(new THREE.BoxGeometry(0.1, 1.2, 0.5), plasma, bx - s * 1.5, 1.6, z)); spot('generator', bx, 2, z);
  }
  F.crates(22, 30, rust, hullD, 1); F.crates(-20, 36, rust, hullD, -1); F.crates(-44, -12, rust, hullD, 1); F.crates(43, -34, rust, hullD, -1); F.crates(35, -3, rust, hullD, 1);
  for (const [x, z, hx, hz] of [[-42, 26, 3, 2.4], [42, 22, 3, 2.2], [-31, -1, 2.6, 2], [34, -20, 2.6, 2], [-43, -40, 3, 2.2], [40, -42, 3, 2.2]]) F.drift(x, z, hx, hz, sand);
  for (const [x, z] of [[-29, 2], [35, -9]]) spawnVent(V3(x, 0, z));
  for (const [x, z] of [[-24, 15], [22, -13], [-30, -30], [26, 27], [9.6, -23]]) spawnBarrel(V3(x, 0, z));

  // ---- the CAMP in the mouth of the wreck ----
  for (const [x, z, hx, hz, h] of [[-20, 44, 2.6, 2.0, 2.3], [20, 44, 2.6, 2.0, 2.3]]){
    K.box(x, z, hx, hz, h, rust); at.tents.push(K.deco(new THREE.ConeGeometry(Math.hypot(hx, hz) * 1.08, 1.4, 4, 1, true), cloth, x, h + 0.62, z, 0, Math.PI / 4, 0));
    for (const [f, up] of [[0.5, 0.62], [0.2, 1.05]]) solids.push({ x, z, r: Math.min(hx, hz) * f * 1.4, h: h + up }); { const e = Math.hypot(hx, hz) * 0.76; K.slab(x, z, e, e, h - 0.15, h + 0.15, { soft: true }); } spot('flag', x, h, z);
  }
  K.box(-9, 44, 1.2, 0.8, 1.1, imp); K.box(9, 45, 0.8, 1.2, 1.1, imp);
  for (const [x, z] of [[-10.6, 38.5], [10.6, 20], [-10.6, -3], [10.6, -30]]){ K.column(x, z, 0.1, 3, dark, { wallKick: false, seg: 6 }); picture(K.deco(new THREE.SphereGeometry(0.22, 8, 6), lamp, x, 3.1, z)); }
}
