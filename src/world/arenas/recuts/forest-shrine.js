// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FOREST SHRINE's own plan (data/recuts.js; the world is the old holdfast's forest): a hill to climb and hold.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { shared, solids } from '../../../state.js';
import { spawnBarrel } from '../../hazards.js';
import { skin } from '../../dress.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow } from './kit.js';

/* THE FOREST SHRINE (half-size 36). Everything goes up to one place:
     · the HILL: three square terraces of old stone (1.35, 2.7, 4.05), stairs up the south, west and east faces of each.
       You can jump or climb any edge; they have to use the stairs, so the top is held by reading three ways up;
     · the SHRINE on top: a square of pillars with its lintels, a cold fire at the back, low walls to hold from;
     · the WOODS all round, dark and close, with the three FIRES out in them: southwest, southeast and behind the hill. */
export function buildShrine(L){
  const pal = L.pal || {}, S = CUT_SPOTS.shrine;
  const stone = mat(pal.stone ?? 0x8a8a7a, 0.95, 0, { flatShading: true }), stoneD = mat(pal.stoneD ?? 0x5e604e, 0.97, 0, { flatShading: true });
  const moss = mat(pal.moss ?? 0x4a6a32, 1), bark = mat(pal.bark ?? 0x4a3424, 1), leaf = mat(pal.leaf ?? 0x2e4a2a, 1, 0, { flatShading: true }), leafL = mat(pal.leafL ?? 0x3e5e32, 1, 0, { flatShading: true });
  const wood = mat(pal.wood ?? 0x6a4e34), beskar = mat(pal.beskar ?? 0xa8b0b8, 0.35, 0.88), imp = mat(pal.imperial ?? 0x3a3e46, 0.5, 0.7), fire = glow(pal.fire ?? 0xff8a3a), ember = glow(pal.ember ?? 0xffc060);
  const { K, R, H, terrace, edging, stairs } = recutKit(L, 157);
  const at = shared.anchors = { walls: [], posts: [], fires: [], trees: [] };
  const flame = (x, y, z, s) => { for (let n = 0; n < 3; n++){
    const f = K.deco(new THREE.ConeGeometry(0.3*s, (0.8 + R()*0.5)*s, 7), n % 2 ? fire : ember, x + (n - 1)*0.35*s, y + 0.4*s, z + (R() - 0.5)*0.4*s);
    f.userData.noBake = true; f.userData.passThrough = true; f.castShadow = false; }
    spot('fire', x, y + 0.4, z, s * 1.2); };

  // ---- the HILL ----
  const [cx, cz] = S.hill;
  S.half.forEach((h, i) => {
    const top = S.tops[i], base = i ? S.tops[i - 1] : 0, w = 3.4 - i * 0.5;
    terrace(cx - h, cx + h, cz - h, cz + h, top, i % 2 ? stoneD : stone);
    edging(cx - h, cx + h, cz - h, cz + h, top, i % 2 ? stone : stoneD);
    stairs(cx, cz - h, 0, -1, w, top, base, stoneD);
    stairs(cx - h, cz, -1, 0, w - 0.5, top, base, stoneD);
    stairs(cx + h, cz, 1, 0, w - 0.5, top, base, stoneD);
    for (let k = 0; k < 5; k++){   // moss over the lip, here and there
      const s = R() < 0.5 ? -1 : 1, u = (0.35 + R() * 0.55) * h * (R() < 0.5 ? -1 : 1), l = 1 + R() * 1.6, d = 0.5 + R() * 0.7, ax = R() < 0.6;
      K.deco(new THREE.BoxGeometry(ax ? l : 0.1, d, ax ? 0.1 : l), moss, ax ? cx + u : cx + s * (h + 0.13), top - d / 2, ax ? cz + s * (h + 0.13) : cz + u).userData.passThrough = true;
    }
  });
  const on = (x, z, hx, hz, h, i, m) => K.box(x, z, hx, hz, h, m || stone, { y: S.tops[i] });
  // the first terrace: broken parapets facing the woods, a fallen pillar's stumps at its corners
  for (const s of [-1, 1]){
    on(s * 8.6, cz - 14.3, 2.6, 0.4, 1.15, 0); on(s * 14.3, cz - 7.6, 0.4, 2.2, 1.15, 0, stoneD); on(s * 14.3, cz + 8.4, 0.4, 2.6, 1.15, 0);
    on(s * 7, cz + 14.3, 3.2, 0.4, 1.15, 0, stoneD);
    on(s * 9.7, cz - 9.7, 0.55, 0.55, 2.6, 1); on(s * 9.7, cz + 9.7, 0.55, 0.55, 3.4, 1, stoneD);
    on(s * 5.6, cz - 9.9, 1.7, 0.35, 1.05, 1); on(s * 5.4, cz + 9.9, 2.2, 0.35, 1.05, 1, stoneD);
  }
  // the SHRINE: four pillars, lintels over three sides, the old fire at the back
  const P = 5.5, Y = S.tops[2], PH = 4.6;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]){
    const x = cx + sx * P, z = cz + sz * P;
    K.box(x, z, 0.75, 0.75, 0.5, stoneD, { y: Y }); K.box(x, z, 0.5, 0.5, PH, stone, { y: Y }); K.box(x, z, 0.72, 0.72, 0.4, stoneD, { y: Y + PH });
  }
  const lintel = (x, z, hx, hz) => { K.deco(new THREE.BoxGeometry(hx * 2, 0.7, hz * 2), stone, x, Y + PH + 0.75, z); K.slab(x, z, hx, hz, Y + PH + 0.4, Y + PH + 1.1); };
  lintel(cx, cz + P, P + 1.1, 0.6); lintel(cx - P, cz, 0.6, P + 0.4); lintel(cx + P, cz, 0.6, P + 0.4);
  K.box(cx, cz + 5.2, 2.6, 0.6, 1.0, stoneD, { y: Y });
  K.deco(new THREE.CylinderGeometry(1.0, 0.6, 0.5, 12), beskar, cx, Y + 1.25, cz + 5.2); solids.push({ x: cx, z: cz + 5.2, r: 0.9, h: Y + 1.5 }); flame(cx, Y + 1.4, cz + 5.2, 1.1);
  for (const s of [-1, 1]) K.banner(cx + s * 3.3, Y + 3.4, cz + P - 0.02, Math.PI, 1.3, 2.4, 0x3a3a2a, 0xa8b0b8, 0xa8b0b8);

  // ---- the three FIRES in the woods: a stone drum and a bowl, cold until they're lit ----
  for (const [x, z] of S.fires){
    K.column(x, z, 1.3, 1.3, stoneD, { seg: 8, taper: 0.85 }); K.column(x, z, 0.8, 2.3, stone, { seg: 8, taper: 0.8 });
    K.deco(new THREE.CylinderGeometry(1.0, 0.6, 0.45, 10), beskar, x, 2.5, z); solids.push({ x, z, r: 0.95, y0: 2.3, h: 2.75 });
  }
  // the foot of the stairs, lit
  for (const s of [-1, 1]){ at.fires.push(K.column(s * 5, -14.6, 0.55, 1.2, stoneD, { wallKick: false, seg: 8, taper: 1.15 })); flame(s * 5, 1.2, -14.6, 0.8); }

  // ---- RUINS in the trees: broken runs of an outer wall, cover on the way to each fire ----
  const wall = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 3)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i < n; i++){
      const t = (i + 0.5) / n, half = len / n / 2, h = i % 3 === 1 ? 2.8 + R() : 1.55;
      at.walls.push(K.box(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, ax ? half : 0.55, ax ? 0.55 : half, h, R() < 0.5 ? stone : stoneD));
    }
  };
  wall(-17, -14.5, -11, -14.5); wall(12, -20.5, 12, -26.5); wall(-13, -24, -13, -30); wall(17, -9.5, 23, -9.5);
  wall(-22, 12, -22, 21); wall(22, 13, 22, 20); wall(-13, 25, -7, 25); wall(8, 31, 15, 31); wall(-27, -9, -22, -9);
  K.rubble(-5, -24, 3.4, 0.5, stoneD, true); K.rubble(6, -28, 2.8, 0.5, stone, false); K.rubble(18, 25, 3, 0.5, stoneD, true);
  // the hunters' camp, southeast of the road
  K.box(29, -29, 2.6, 2.0, 2.3, imp); K.deco(new THREE.BoxGeometry(5.6, 0.3, 4.3), imp, 29, 2.45, -29); spot('generator', 29, 1.4, -26.8);
  K.box(23.5, -30, 0.8, 0.8, 1.0, wood, { climbable: true }); K.box(33, -24.5, 0.8, 0.8, 1.0, wood, { climbable: true });
  for (const [x, z] of [[25, -26], [-30, -25], [-18, 29]]) spawnBarrel(V3(x, 0, z));

  // ---- the WOODS ----
  const keep = [[cx, cz, 0], ...S.fires.map(([x, z]) => [x, z, 4.6]), [0, -20, 5], [29, -29, 5], [25, -26, 2], [-30, -25, 2], [-18, 29, 2]];
  const lanes = [[0, -1], [-1, 0.14], [1, 0.14]];   // the three ways up stay open to the edge
  let n = 0;
  for (let i = 0; i < 400 && n < 46; i++){
    const x = (R()*2 - 1) * (H - 1.2), z = (R()*2 - 1) * (H - 1.2);
    if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) < 18.6 || !keep.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 1.4)) continue;
    if (lanes.some(([a, b]) => { const l = Math.hypot(a, b), t = (x * a + z * b) / l; return t > 0 && Math.abs(x * b - z * a) / l < 3.2; })) continue;
    if (solids.some(c => c.h > 0.6 && (c.box ? Math.abs(x - c.x) < c.hx + 2.2 && Math.abs(z - c.z) < c.hz + 2.2 : Math.hypot(x - c.x, z - c.z) < c.r + 2.6))) continue;
    const r = 0.5 + R()*0.4, h = 17.5 + R()*5, top = h - 1.2, cr = 2.6 + R()*1.4;
    skin(K.column(x, z, r, h, bark, { seg: 8, taper: 0.7 }), 'set-trunk');
    const c = K.deco(new THREE.ConeGeometry(cr, 4.6, 8), R() < 0.5 ? leaf : leafL, x, top + 2.3, z);
    at.trees.push({ low: c, high: K.deco(new THREE.ConeGeometry(cr*0.75, 3.4, 8), leafL, x, top + 4.6, z), r: cr, y: top, h: 7.4 });
    n++; spot('tree', x, 9, z, 1.4);
  }
  for (let a = 0; a < Math.PI*2; a += 0.17){
    const d = (H + 3 + R()*3) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), x = Math.cos(a)*d, z = Math.sin(a)*d, h = 12 + R()*6, r = 3.6 + R();
    K.deco(new THREE.CylinderGeometry(0.6, 0.8, h, 7), bark, x, h/2, z);
    at.trees.push({ low: K.deco(new THREE.ConeGeometry(r, 7, 8), R() < 0.5 ? leaf : leafL, x, h + 1.5, z), r, y: h - 4, h: 10 });
  }
}
