// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LONG TRENCH's own plan (data/recuts.js; the world is the ice front on Hoth): one gorge through the glacier, three lines.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { shared } from '../../../state.js';
import { spawnBarrel } from '../../hazards.js';
import { spot } from '../../spots.js';
import { rockArch } from '../../shapes.js';
import { trenchRows } from '../field.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, toLine, mat, glow, picture } from './kit.js';

/* THE GORGE (half-size 54). No open field and no flanks: a crack through the glacier 22 m wide, that they come up from the
   south and you give up a stretch at a time:
     · the WALLS: ice 10 to 16 m high, both sides, all the way;
     · three TRENCH LINES of packed snow and sandbags right across it (z −20, 2, 27), two gaps in each that never line up;
     · an ICE SHELF at each line, high enough to shoot over everyone from, and to be seen on;
     · it BENDS between the lines, so nobody shoots from one to the next. */
export function buildIceGorge(L){
  const pal = L.pal || {}, S = CUT_SPOTS.trench;
  const snow = mat(pal.snow ?? 0x9aa8ba), snowD = mat(pal.snowD ?? 0x76859a), bag = mat(pal.bag ?? 0x8a7a5e), ice = mat(pal.ice ?? 0x7e96b0, 0.5), rock = mat(pal.rock ?? 0x5a6474), plank = mat(pal.plank ?? 0x6a5a48);
  const metal = mat(pal.metal ?? 0x8a929c, 0.6, 0.4), metalD = mat(pal.metalD ?? 0x4a525c, 0.6, 0.4), glac = mat(pal.glacier ?? 0x8aa2bc, 0.6), glacD = mat(pal.glacierD ?? 0x7690ae, 0.6), cap = mat(pal.glacierCap ?? 0xc2cedc), lamp = glow(pal.lamp ?? 0xffc070);
  const { K, R, F, land } = recutKit(L, 223);
  shared.anchors = { field: [], needles: [], hulks: [], glacier: [], gen: null, cannon: null, blast: null };
  const open = (x, z) => toLine(S.gorge, x, z) < S.half || S.holds.some(([a, b]) => Math.hypot(x - a, z - b) < S.half + 2.5);

  // ---- the WALLS ----
  land(open, (x0, x1, z0, z1, f) => {
    const h = (f ? 10 : 13) + R() * 5, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, cx = x0 + hx, cz = z0 + hz;
    K.box(cx, cz, hx, hz, h, R() < 0.5 ? glac : glacD).castShadow = !!f;
    picture(K.deco(new THREE.BoxGeometry(hx * 2 + 0.7, 0.9, hz * 2 + 0.7), cap, cx, h + 0.3, cz));
    const face = (a, b, fixed, ax, out) => { for (let t = a + 0.9; t < b; t += 1.7 + R() * 0.8){   // leaning slabs down the face, snow banked at the foot
      const s = h * (0.5 + R() * 0.45), m = picture(K.deco(new THREE.CylinderGeometry(0.4, 1.15, s, 5), R() < 0.5 ? glac : R() < 0.5 ? ice : glacD, ax ? t : fixed, s / 2, ax ? fixed : t, 0, R() * 3, 0));
      if (ax) m.scale.z = 0.5; else m.scale.x = 0.5;
      if (R() < 0.6){ const d = picture(K.deco(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), snow, ax ? t : fixed + out * 0.1, 0, ax ? fixed + out * 0.1 : t)); d.scale.set(ax ? 1.4 : 0.7, 0.5, ax ? 0.7 : 1.4); } } };
    if (f.includes('n')) face(x0, x1, z0, true, -1); if (f.includes('s')) face(x0, x1, z1, true, 1); if (f.includes('w')) face(z0, z1, x0, false, -1); if (f.includes('e')) face(z0, z1, x1, false, 1);
  }, { max: 12 });
  // ice bridges, high over the bends
  for (const [x, z, ry] of [[-10, -32, 0.5], [12, -4, 1.2], [-7, 19, -0.4]]){ const m = picture(K.deco(rockArch(44, 10, 2.8, 5 + Math.round(z)), glac, x, 8.5, z, 0, ry, 0)); m.castShadow = true; }

  // ---- the three TRENCH LINES, a firing step behind each ----
  const lines = [
    trenchRows([[-20, -20], [-9, -20], null, [-4.5, -21.5], [5.5, -21.5], null, [10, -19], [20, -19]], 1.3),
    trenchRows([[-12, 3], [-4, 3], null, [0.5, 1], [10, 1], null, [14.5, 3], [24, 3]], 1.3),
    trenchRows([[-22, 26], [-12, 26], null, [-7.5, 27.5], [2.5, 27.5], null, [7, 25.5], [16, 25.5]], 1.3),
  ];
  for (const rows of lines) for (const w of rows){ if (!open(w[0], w[1])) continue; F.wall(w, { body: snowD, cap: bag }, { bags: true }); if (w[4]) K.box(w[0], w[1] + 1.15, w[2] - 0.15, 0.6, 0.3, plank, { climbable: true, step: true }); }

  // ---- an ICE SHELF by each line: two hops up, out from the wall ----
  const shelf = (x, z, hx, hz, sx, sz) => { K.box(x, z, hx, hz, 2.3, ice, { climbable: true, step: true }); K.box(x + sx, z + sz, 1.2, 1.2, 1.15, snowD, { climbable: true, step: true }); picture(K.deco(new THREE.BoxGeometry(hx * 2 + 0.2, 0.2, hz * 2 + 0.2), cap, x, 2.24, z)); };
  shelf(14, -13, 2.2, 2.6, -3.4, 0.6); shelf(-8.5, 9.5, 2.2, 2.6, 3.4, 0.4); shelf(9, 35, 2.2, 2.6, -3.4, 0.6);

  // ---- what they come up through ----
  for (const [x, z, r, h] of [[-13, -37, 1.5, 2.1], [-4, -31, 1.4, 1.9], [4, -44, 1.5, 2.0], [16, -8, 1.3, 1.8], [-14, 15, 1.4, 1.9], [-2, 17.5, 1.2, 1.7]]) F.rock(x, z, r, h, rock, ice);
  for (const [x, z, hx, hz] of [[-8, -40, 3, 2], [8, -6, 2.6, 1.8], [-9, 21, 2.6, 1.8], [6, 44, 3, 2]]) F.drift(x, z, hx, hz, snow);
  for (const [x, z, ax] of [[-7, -26.5, 1], [9, -27.5, 1], [6, -34, 0], [12.5, -4.5, 1], [2.5, -7, 1], [-5, 14, 1], [-13, 20.5, 1]]) if (open(x, z)) F.wall([x, z, 1.8, 1.55, ax], { body: metalD, cap: metal }, { jag: true });
  // the LISTENING POST, by the way out: dishes, a hut, lights on the snow
  K.box(-7, 43, 2.4, 1.8, 2.6, metalD); picture(K.deco(new THREE.BoxGeometry(1.6, 0.7, 0.05), lamp, -7, 1.7, 41.17)); K.deco(new THREE.SphereGeometry(1.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), metal, -7, 4.0, 43, 1.0, 0, 0).userData.passThrough = true; spot('radio', -7, 2, 41);
  F.crates(9, 47, plank, metalD, -1); F.crates(-4, 48.5, plank, metalD, 1);
  for (const [x, z] of [[5, 41], [-14.5, 31], [12, 9], [16, -16]]) if (open(x, z)){ K.column(x, z, 0.14, 4, metalD, { wallKick: false, seg: 6 }); picture(K.deco(new THREE.SphereGeometry(0.24, 8, 6), lamp, x, 4.1, z)); }
  for (const [x, z] of [[-2, -27], [15, -24], [-3, -3]]) if (open(x, z)) spawnBarrel(V3(x, 0, z));
}
