// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HILL FARM's own plan (data/recuts.js; the world is the old holdfast's forest, on Thane): Tavi's family (data/tavi-home.js).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shared, solids } from '../../../state.js';
import { skin } from '../../dress.js';
import { spot } from '../../spots.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture, toLine } from './kit.js';

/* THE HILL FARM (half-size 36). One walk, uphill, to one door:
     · the FIELDS at the foot: grain either side of a cart lane, dry stone walls, and the hunters' three MASTS stood in the middle of it;
     · the GARDEN step (1.35): bean rows and hives, stairs up its face and both ends;
     · the YARD (2.7): a well, a cart, a woodpile, and the HOUSE at the back of it with one lit window.
   You can jump or climb either step anywhere; they have to use the stairs */
export function buildHillFarm(L){
  const pal = L.pal || {}, S = CUT_SPOTS.home;
  const stone = mat(pal.stone ?? 0xbcb49e, 0.95, 0, { flatShading: true }), stoneD = mat(pal.stoneD ?? 0x96927e, 0.97, 0, { flatShading: true });
  const bark = mat(pal.bark ?? 0x8e705c, 1), leaf = mat(pal.leaf ?? 0x3e7450, 1, 0, { flatShading: true }), leafL = mat(pal.leafL ?? 0x64944e, 1, 0, { flatShading: true });
  const wood = mat(pal.wood ?? 0x9c7048), imp = mat(pal.imperial ?? 0x5c6472, 0.5, 0.7), plaster = mat(0xe6dcc2, 0.95), thatch = mat(0xb8934c, 1, 0, { flatShading: true }), corn = mat(0xd2ac4e, 1, 0, { flatShading: true });
  const lamp = glow(pal.ember ?? 0xffd078), dark = glow(0x2a1c12), red = glow(0xff4a34), cloth = mat((pal.cloth || [])[0] ?? 0x9c3a34, 0.95);
  const { K, R, H, terrace, edging, stairs } = recutKit(L, 311);
  const at = shared.anchors = { walls: [], posts: [], fires: [], trees: [] };
  const way = lanesOf(S);

  // ---- the two steps of the hill, and the stairs up them ----
  S.steps.forEach(([hw, z], i) => {
    const top = S.tops[i], base = i ? S.tops[i - 1] : 0;
    terrace(-hw, hw, -H, z, top, i ? stoneD : stone);
    edging(-hw, hw, -H, z, top, i ? stone : stoneD, { sides: 'swe' });
    stairs(0, z, 0, 1, 2.6, top, base, stoneD);
    for (const s of [-1, 1]) stairs(s * hw * 0.62, z, 0, 1, 1.7, top, base, stoneD);
  });
  // earth on top of each, so it is ground and not a stone floor
  const turf = mat(0x7f9246, 1), dirt = mat(0xa08a62, 1);
  const lay = (x0, x1, z0, z1, y, m) => { const p = picture(K.deco(new THREE.BoxGeometry(x1 - x0, 0.04, z1 - z0), m, (x0 + x1) / 2, y + 0.012, (z0 + z1) / 2)); p.receiveShadow = true; };
  lay(-S.steps[0][0] + 0.6, S.steps[0][0] - 0.6, -H, S.steps[0][1] - 0.6, S.tops[0], turf);
  lay(-S.steps[1][0] + 0.6, S.steps[1][0] - 0.6, -H, S.steps[1][1] - 0.6, S.tops[1], dirt);

  const on = (x, z, hx, hz, h, i, m, o) => K.box(x, z, hx, hz, h, m || stone, { y: i < 0 ? 0 : S.tops[i], ...o });
  // ---- the HOUSE: one room and a loft, a deep porch, and a light in one window ----
  const [hx, hz] = S.house, Y = S.tops[1], front = hz + 4.4;
  for (const s of [-1, 1]) K.box(hx + s * 3.55, hz, 2.65, 4.4, 3.3, plaster, { y: Y });
  K.box(hx, hz - 1.3, 0.9, 3.1, 3.3, plaster, { y: Y }); K.box(hx, front - 1.3, 0.9, 1.3, 0.5, plaster, { y: Y + 2.8 });
  // inside the door, as much as anybody sees of it: the back wall by firelight, a shelf, the end of a table
  const inn = front - 2.56, deep = (w, h, d, m, x, y, z) => { const p = picture(K.deco(new THREE.BoxGeometry(w, h, d), m, hx + x, Y + y, z)); p.receiveShadow = false; return p; };
  deep(1.8, 2.8, 0.04, glow(0x6e4728), 0, 1.4, inn); deep(1.5, 1.5, 0.02, glow(0x8a5a30), 0.1, 1.0, inn + 0.03); deep(0.85, 0.85, 0.02, glow(0xb8742e), 0.3, 0.78, inn + 0.05); deep(0.4, 0.42, 0.02, lamp, 0.42, 0.6, inn + 0.07);
  for (const s of [-1, 1]) deep(0.04, 2.8, 2.5, glow(0x7a5230), s * 0.88, 1.4, front - 1.3); deep(1.8, 0.04, 2.5, glow(0x5a4228), 0, 0.05, front - 1.3); deep(1.8, 0.04, 2.5, glow(0x24160d), 0, 2.76, front - 1.3);
  deep(1.7, 0.07, 0.24, wood, 0, 1.9, inn + 0.14); [-0.6, -0.32, 0.05, 0.5].forEach((x, i) => deep(0.17, 0.2 + (i % 2) * 0.1, 0.17, i % 2 ? cloth : stoneD, x, 2.03 + (i % 2) * 0.05, inn + 0.15)); deep(0.7, 0.08, 0.9, wood, -0.52, 0.95, inn + 0.6);
  for (const s of [-1, 1]){ picture(K.deco(new THREE.BoxGeometry(0.4, 3.3, 0.3), wood, hx + s * 6.0, Y + 1.65, front + 0.05)); picture(K.deco(new THREE.BoxGeometry(0.28, 3.3, 0.24), wood, hx + s * 2.5, Y + 1.65, front + 0.05)); }
  picture(K.deco(new THREE.BoxGeometry(12.6, 0.32, 0.3), wood, hx, Y + 3.2, front + 0.06));
  const roof = new THREE.Shape(); roof.moveTo(-5.9, 0); roof.lineTo(0, 3.7); roof.lineTo(5.9, 0); roof.closePath();
  const rg = new THREE.ExtrudeGeometry(roof, { depth: 14, bevelEnabled: false }); rg.translate(0, 0, -7);
  K.deco(rg, thatch, hx, Y + 3.25, hz + 0.3, 0, Math.PI / 2, 0); K.slab(hx, hz + 0.3, 7, 5.2, Y + 3.3, Y + 5.2);
  // the door: shut and barred until the scene at it (game/tavi-home.js) swings it in
  const leafD = K.deco(new THREE.BoxGeometry(1.74, 2.74, 0.12).translate(0.87, 0, 0), wood, hx - 0.87, Y + 1.38, front - 0.1); leafD.userData.noBake = true;
  const shut = { x: hx, z: front - 0.1, hx: 0.9, hz: 0.12, y0: Y, h: Y + 2.8, box: true }; solids.push(shut); shared.arenaGroup.userData.door = { leaf: leafD, open(k){ leafD.rotation.y = 1.54 * k; leafD.updateMatrix(); leafD.updateMatrixWorld(true); const i = solids.indexOf(shut); if (k > 0 && i >= 0) solids.splice(i, 1); } };
  for (const s of [-1, 1]) picture(K.deco(new THREE.BoxGeometry(0.2, 2.9, 0.34), wood, hx + s * 0.98, Y + 1.45, front + 0.1));
  picture(K.deco(new THREE.BoxGeometry(2.4, 0.24, 0.4), wood, hx, Y + 2.95, front + 0.12));
  picture(K.deco(new THREE.BoxGeometry(1.3, 1.0, 0.08), lamp, hx + 4.2, Y + 1.9, front + 0.03)); picture(K.deco(new THREE.BoxGeometry(1.1, 0.9, 0.08), dark, hx - 4.2, Y + 1.9, front + 0.03));
  for (const s of [-1, 1]){ picture(K.deco(new THREE.BoxGeometry(1.5, 0.12, 0.2), wood, hx + s * 4.2, Y + 1.32, front + 0.1)); picture(K.deco(new THREE.BoxGeometry(0.09, 1.0, 0.14), wood, hx + s * 4.2, Y + 1.9, front + 0.06)); }
  spot('fire', hx + 4.2, Y + 1.9, front + 0.7, 0.9);
  K.box(hx - 4.6, hz - 1.6, 0.7, 0.7, 7.6, stoneD, { y: Y });   // the chimney
  // her aerial, up on the roof, that has sung every night for eight years
  picture(K.deco(new THREE.CylinderGeometry(0.09, 0.12, 3.8, 6), imp, hx + 3.6, Y + 8.0, hz)); for (let i = 0; i < 3; i++) picture(K.deco(new THREE.BoxGeometry(1.9 - i * 0.4, 0.11, 0.11), imp, hx + 3.6, Y + 8.6 + i * 0.42, hz));
  picture(K.deco(new THREE.SphereGeometry(0.17, 8, 6), lamp, hx + 3.6, Y + 9.95, hz));

  // ---- the YARD: things to fight round, all of it off the middle ----
  for (const s of [-1, 1]){ at.walls.push(on(s * 8.4, -15.7, 3.4, 0.4, 1.1, 1)); at.walls.push(on(s * 22.3, -25, 0.4, 5, 1.1, 1, stoneD)); }
  K.column(-13, -22, 1.15, Y + 0.95, stoneD, { seg: 10, taper: 1, wallKick: false }); picture(K.deco(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 10), dark, -13, Y + 0.96, -22));   // the well
  for (const s of [-1, 1]) picture(K.deco(new THREE.BoxGeometry(0.14, 2.1, 0.14), wood, -13 + s * 1.05, Y + 1.6, -22)); picture(K.deco(new THREE.ConeGeometry(1.6, 0.9, 4), thatch, -13, Y + 3.0, -22, 0, Math.PI / 4, 0));
  on(12.5, -21.5, 1.9, 1.0, 1.05, 1, wood, { climbable: true }); for (const s of [-1, 1]) picture(K.deco(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 12), wood, 12.5 + s * 1.1, Y + 0.62, -20.4, Math.PI / 2, 0, 0)); picture(K.deco(new THREE.BoxGeometry(3.4, 0.5, 1.7), corn, 12.5, Y + 1.2, -21.5));   // the cart, half loaded
  on(-9.4, -28.6, 1.8, 0.8, 1.3, 1, wood); on(10, -29.5, 2.0, 1.6, 2.3, 1, wood); picture(K.deco(new THREE.BoxGeometry(4.6, 0.25, 3.9), thatch, 10, Y + 2.45, -29.5, 0.12, 0, 0));   // woodpile, and a shed
  // washing on a line, by the west end of the house
  for (const x of [-19.4, -14.6]) K.column(x, -29, 0.1, Y + 2.3, wood, { wallKick: false, seg: 6, taper: 1 });
  picture(K.deco(new THREE.BoxGeometry(4.8, 0.03, 0.03), wood, -17, Y + 2.2, -29)); for (let i = 0; i < 4; i++) picture(K.deco(new THREE.BoxGeometry(0.8, 0.9 + (i % 2) * 0.35, 0.04), i % 2 ? plaster : cloth, -18.7 + i * 1.12, Y + 1.7 - (i % 2) * 0.17, -29));

  // ---- the GARDEN: bean rows on poles, and the hives ----
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++){
    const x0 = s * 7.2, x1 = s * 13.2, z = -7 - r * 1.9;
    for (let i = 0; i < 7; i++){ const x = x0 + (x1 - x0) * i / 6; picture(K.deco(new THREE.CylinderGeometry(0.03, 0.04, 1.9, 5), wood, x, S.tops[0] + 0.95, z)); for (let k = 0; k < 3; k++) picture(K.deco(new THREE.IcosahedronGeometry(0.34 - k * 0.07 + R() * 0.06, 0), R() < 0.5 ? leaf : leafL, x + (R() - 0.5) * 0.24, S.tops[0] + 0.3 + k * 0.5, z + (R() - 0.5) * 0.24, R() * 3, R() * 3, 0)); }
  }
  for (const x of [-27, -25.4, 26, 27.8]){ on(x, -21, 0.5, 0.5, 0.95, 0, wood, { climbable: true }); picture(K.deco(new THREE.SphereGeometry(0.62, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), thatch, x, S.tops[0] + 0.95, -21)); }

  // ---- the FIELDS: grain in rows, thinned to nothing at the lanes and round the masts ----
  const open = (x, z) => way.some(([pts, w]) => toLine(pts, x, z) < w) || S.masts.some(([a, b]) => Math.hypot(x - a, z - b) < 4.4);
  const field = (x0, x1, z0, z1) => {
    const tufts = [], one = new THREE.ConeGeometry(0.09, 1, 4, 1, true); one.translate(0, 0.5, 0); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let z = z0; z <= z1; z += 1.15) for (let x = x0; x <= x1; x += 0.42){
      if (open(x, z)) continue;
      for (let k = 0; k < 2; k++){ e.set((R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4); q.setFromEuler(e); const h = 0.85 + R() * 0.35; M.compose(new THREE.Vector3(x + (R() - 0.5) * 0.3, 0, z + (R() - 0.5) * 0.3), q, new THREE.Vector3(1.2, h, 1.2)); tufts.push(one.clone().applyMatrix4(M)); }
    }
    if (tufts.length){ const m = picture(K.deco(mergeGeometries(tufts), corn, 0, 0, 0)); m.receiveShadow = true; }
    for (const t of tufts) t.dispose();
  };
  field(-31, -6, 9, 17); field(-31, -14, 25.5, 32); field(7, 31, 18.5, 31); field(8, 18, 5, 9.5); field(-31, -13, 3, 7.5);

  // ---- dry stone walls between them, and hay: cover on the way to each mast ----
  const wall = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2.6)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i < n; i++){ const t = (i + 0.5) / n, half = len / n / 2, h = 1.05 + R() * 0.25; at.walls.push(K.box(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, ax ? half : 0.4, ax ? 0.4 : half, h, R() < 0.5 ? stone : stoneD)); } };
  wall(-19, 18, -9, 18); wall(-27.6, 24, -27.6, 30); wall(8, 17.4, 17, 17.4); wall(28.6, 9, 28.6, 16); wall(-12, 1.6, -12, 7); wall(6.4, 4, 6.4, 9); wall(5, 26, 5, 31.6);
  for (const [x, z] of [[-17, 26.5], [-24.5, 14.5], [19.2, 9.4], [17.6, 20.6], [-8, 9], [5.4, -0.2], [-20, -1], [22, 0.5]]) K.column(x, z, 0.95, 1.25, corn, { wallKick: false, seg: 10, taper: 1 });

  // ---- the hunters' three MASTS: bolted down in somebody else's field, each with a horn turned on the hill ----
  for (const [x, z] of S.masts){
    K.column(x, z, 0.75, 0.55, imp, { wallKick: false, seg: 8, taper: 0.9 }); K.column(x, z, 0.2, 7.2, imp, { wallKick: false, seg: 6, taper: 0.5 });
    for (let i = 0; i < 3; i++){ const a = i * Math.PI * 2 / 3 + 0.4; picture(K.deco(new THREE.CylinderGeometry(0.05, 0.05, 5.0, 5), imp, x + Math.cos(a) * 0.85, 2.3, z + Math.sin(a) * 0.85, Math.sin(a) * -0.36, 0, Math.cos(a) * 0.36)); }
    picture(K.deco(new THREE.CylinderGeometry(0.12, 0.62, 1.1, 12, 1, true), mat(pal.imperial ?? 0x5c6472, 0.5, 0.6, { side: THREE.DoubleSide }), x, 5.4, z - 0.6, Math.PI / 2, 0, 0));
    picture(K.deco(new THREE.SphereGeometry(0.16, 8, 6), red, x, 7.35, z));
  }
  // their camp, at the edge of the wood
  K.box(-31, -1, 2.2, 1.8, 2.2, imp); spot('generator', -31, 1.2, 1.2);

  // ---- the WOODS round it all ----
  let n = 0;
  for (let i = 0; i < 260 && n < 20; i++){
    const x = (R() * 2 - 1) * (H - 1.4), z = 1 + R() * (H - 2.4); if (Math.abs(x) < 29 && z < 32.4 || open(x, z) || Math.abs(x) < 6) continue;
    if (solids.some(c => c.h > 0.6 && (c.box ? Math.abs(x - c.x) < c.hx + 1.8 && Math.abs(z - c.z) < c.hz + 1.8 : Math.hypot(x - c.x, z - c.z) < c.r + 2.4))) continue;
    const r = 0.45 + R() * 0.3, h = 13 + R() * 5, top = h - 1.2, cr = 2.2 + R();
    skin(K.column(x, z, r, h, bark, { seg: 8, taper: 0.7 }), 'set-trunk');
    at.trees.push({ low: K.deco(new THREE.ConeGeometry(cr, 4.6, 8), R() < 0.5 ? leaf : leafL, x, top + 2.3, z), high: K.deco(new THREE.ConeGeometry(cr * 0.75, 3.4, 8), leafL, x, top + 4.6, z), r: cr, y: top, h: 7.4 });
    n++; spot('tree', x, 8, z, 1.4);
  }
  for (let a = 0; a < Math.PI * 2; a += 0.17){
    const d = (H + 3 + R() * 3) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 11 + R() * 6, r = 3.4 + R();
    K.deco(new THREE.CylinderGeometry(0.6, 0.8, h, 7), bark, x, h / 2, z);
    at.trees.push({ low: K.deco(new THREE.ConeGeometry(r, 7, 8), R() < 0.5 ? leaf : leafL, x, h + 1.5, z), r, y: h - 4, h: 10 });
  }
}
// the cart lane and the two tracks off it, kept clear: [points, half width] (the ground is painted along the same: data/recuts.js)
const lanesOf = (S) => [ [[[0, 33], [0, 24], [-3, 14], [0, 4], [0, -3]], 3.6], [[[0, 24], [-12, 23], S.masts[0]], 2.6], [[[-3, 14], [12, 14], S.masts[1]], 2.6] ];
