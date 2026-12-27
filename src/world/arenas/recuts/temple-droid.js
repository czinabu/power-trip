// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KEEPER'S DROID's own plan (data/recuts.js; the world is Lothal's east flank): a walk along the bed of a dry river.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { shared } from '../../../state.js';
import { spawnBarrel } from '../../hazards.js';
import { spot } from '../../spots.js';
import { roundBlock } from '../../shapes.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, toLine, mat, glow, picture } from './kit.js';

/* THE SUNKEN ROAD (half-size 48). The plain stands 2.7 m over the bed of a river that dried up long ago, and K-1 can only
   walk the bed:
     · the BED: 12 m wide, it winds from the southwest corner to the landing field in the north;
     · the BANKS: open grass either side, on the level of your enemies' feet. They come to the edge and shoot down, or
       drop in on you. Six ramps go up, and a jump from anywhere does;
     · two old BRIDGES cross it, high enough to walk under;
     · the HOMESTEAD half way, where the bed widens: ruined walls round the cache's marker stone;
     · the LANDING FIELD at the end, down in the river's old pool. */
export function buildSunkenRoad(L){
  const pal = L.pal || {}, S = CUT_SPOTS.droid, Y = S.top;
  const stone = mat(pal.stone ?? 0x8a7e66), stoneD = mat(pal.stoneD ?? 0x665c4a), turf = mat(pal.turf ?? L.floor ?? 0x7e8448, 1), metal = mat(pal.metal ?? 0x6a727e, 0.6, 0.4), imp = mat(pal.imperial ?? 0x3a3e46, 0.5, 0.6);
  const crate = mat(pal.crate ?? 0x7a6a52), lamp = glow(pal.lamp ?? 0xffc070), rune = glow(0x7bffae); crate.userData.dressSet = 'cargo';
  const { K, R, F, terrace, stairs, land } = recutKit(L, 181);
  shared.anchors = { field: [], needles: [], hulks: [], bunker: null, ship: null };
  const open = (x, z) => toLine(S.bed, x, z) < 6.2 || Math.hypot(x - S.home[0], z - S.home[1]) < S.homeR || Math.hypot(x - S.field[0], z - S.field[1]) < S.fieldR;

  // ---- the BANKS: grass on top, a rough face of stone and earth down to the bed ----
  land(open, (x0, x1, z0, z1, f) => {
    terrace(x0, x1, z0, z1, Y, turf);
    const face = (a, b, fixed, alongX) => {   // broken ledges of stone up the face, a big course at the foot and a smaller one over it
      for (const [y, lo, hi, d] of [[-0.1, 1.0, 1.7, 0.42], [1.2, 0.6, 1.2, 0.26]]) for (let t = a + R() * 0.6; t < b - 0.5;){
        const w = Math.min(b - t, 1.1 + R() * 1.9), h = lo + R() * (hi - lo);
        if (R() < (y > 0 ? 0.62 : 0.86)) picture(K.deco(roundBlock(alongX ? w * 0.49 : d, h, alongX ? d : w * 0.49, { r: 0.22, batter: 0.08, lip: 0.06, seg: 2 }), R() < 0.55 ? stone : stoneD, alongX ? t + w / 2 : fixed, y, alongX ? fixed : t + w / 2)).castShadow = true;
        t += w;
      } };
    if (f.includes('n')) face(x0, x1, z0, true); if (f.includes('s')) face(x0, x1, z1, true);
    if (f.includes('w')) face(z0, z1, x0, false); if (f.includes('e')) face(z0, z1, x1, false);
  });
  // the RAMPS up, each cut from a real edge of the bank: [x, z, dx, dz] looks from the edge into the bed
  const edge = (x, z, dx, dz) => { let k = 0; while (k < 16 && !open(x + dx * (k + 0.5), z + dz * (k + 0.5))) k++; return [x + dx * k, z + dz * k]; };
  for (const [x, z, dx, dz] of [[-40, -38, 1, 0], [-14, 3, 1, 0], [10, -18, 0, 1], [30, 22, -1, 0], [-28, 36, 1, 0], [-10, -31, 0, 1]]){
    const [ex, ez] = edge(x, z, dx, dz); stairs(ex, ez, dx, dz, 1.9, Y, 0, stoneD, { back: 2.4, depth: 1.2 });
  }

  // ---- the BRIDGES ----
  const bridge = (x, z, hx, hz) => {
    K.deco(new THREE.BoxGeometry(hx * 2, 0.36, hz * 2), stone, x, Y + 0.12, z); K.slab(x, z, hx, hz, Y - 0.06, Y + 0.3, { climbable: true });
    for (const s of [-1, 1]) K.deco(new THREE.BoxGeometry(hx > hz ? hx * 2 : 0.3, 0.5, hx > hz ? 0.3 : hz * 2), stoneD, x + (hx > hz ? 0 : s * (hx - 0.15)), Y + 0.5, z + (hx > hz ? s * (hz - 0.15) : 0)).userData.passThrough = true;
  };
  bridge(-26, -33, 8.6, 1.7); bridge(18, 23, 8.6, 1.7);

  // ---- the HOMESTEAD: two rooms' worth of broken wall, the marker stone in the yard ----
  const [hx, hz] = S.home;
  for (const w of [[hx - 6.6, hz + 4.6, 2.4, 2.9, 0], [hx - 4, hz + 7.4, 2.4, 1.55, 1], [hx + 7.4, hz - 5.4, 2.2, 2.7, 1], [hx + 9.4, hz - 2.6, 2.2, 1.55, 0], [hx - 7.6, hz - 4.2, 1.8, 1.55, 1]]) F.wall(w, { body: stone, cap: stoneD }, { jag: true });
  K.box(hx, hz + 3.6, 1.5, 1.5, 0.4, stoneD, { climbable: true }); K.box(hx, hz + 3.6, 0.7, 0.45, 4.6, stone);
  for (const y of [1.6, 2.3, 3.0, 3.7]) picture(K.deco(new THREE.BoxGeometry(0.7, 0.1, 0.04), rune, hx, y, hz + 3.13));
  spot('gate', hx, 2, hz + 3); F.crates(hx + 4.6, hz + 6.6, crate, stoneD, 1);

  // ---- cover down in the bed, always leaving K-1's side clear ----
  for (const w of [[-30, -36.5, 1.5, 1.55, 1], [-22, -30.5, 1.4, 1.55, 1], [-15.5, -25.6, 1.4, 1.55, 1], [-11, -15.6, 1.5, 1.55, 1], [15.5, 7.6, 1.5, 1.55, 1], [21.6, 19, 1.5, 1.55, 0], [14.6, 26, 1.4, 1.55, 0], [9, 38.4, 1.5, 1.55, 1]]) F.wall(w, { body: stone, cap: stoneD }, { jag: true });
  for (const [x, z, r, h] of [[-29.8, -22.6, 1.1, 1.5], [1.6, -14.5, 0.9, 1.2], [21.8, 32, 1.1, 1.5]]) F.rock(x, z, r, h, stone, stoneD);

  // ---- the LANDING FIELD ----
  { const [x, z] = S.field;
    K.box(x, z, 5.4, 5.4, 0.2, metal, { climbable: true });
    for (const a of [-1, 1]) for (const b of [-1, 1]) picture(K.deco(new THREE.SphereGeometry(0.18, 8, 6), lamp, x + a * 5, 0.34, z + b * 5));
    F.crates(x - 8.4, z - 4.6, crate, stoneD, 1); K.column(x - 7.6, z + 5.6, 0.3, 8, metal, { wallKick: false, seg: 6, taper: 0.5 }); picture(K.deco(new THREE.SphereGeometry(0.2, 8, 6), lamp, x - 7.6, 8.3, z + 5.6)); spot('mast', x - 7.6, 4, z + 5.6, 1.2); }

  // ---- up on the PLAIN: needles, boulders, low walls near the edge, a downed walker's hull to the east ----
  for (const [x, z, r, h] of [[-40, -14, 2.2, 15], [-34, 8, 1.6, 10], [34, -32, 2.6, 18], [38, 4, 1.8, 12], [-20, 14, 1.8, 12], [0, 24, 1.5, 9], [34, 40, 2.4, 16], [-40, 40, 2.0, 13], [8, -38, 1.7, 11]]) if (!open(x, z)) F.spire(x, z, r, h + Y, R() < 0.4 ? stoneD : stone, stoneD);
  for (const [x, z, r, h] of [[-12, -42, 1.4, 1.9], [20, -20, 1.5, 2.0], [28, -6, 1.3, 1.7], [-24, 2, 1.4, 1.8], [-8, 18, 1.2, 1.6], [36, 26, 1.5, 2.0], [-32, 24, 1.3, 1.7], [24, -40, 1.5, 2.0], [-14, -4, 1.1, 1.5]]) if (!open(x, z)) F.rock(x, z, r, h, stone, stoneD, Y);
  for (const [x, z, ax] of [[-12, -33, 1], [12, -24, 1], [26, 4, 0], [30, 14, 0], [2, 21, 1], [-24, -10, 1], [-16, 20, 0], [8, 26, 0]]) if (!open(x, z)) K.box(x, z, ax ? 2.2 : 0.4, ax ? 0.4 : 2.2, 1.3, stone, { y: Y });
  for (const [x, z] of [[-34, -28], [14, -30], [28, 30]]) K.box(x, z, 1.4, 0.7, 1.1, imp, { y: Y });
  for (const [x, z] of [[-21.5, -40], [12.5, -3.5], [13.6, 31]]) spawnBarrel(V3(x, 0, z));
}
