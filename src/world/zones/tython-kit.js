// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// OPEN COUNTRY'S PIECES (world/zones/tython-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js
// KINDS (world/zone-stream.js puts the two lists together). The painted look of each is zones/tython-look.js.
//   · WATER is a picture lying on flat ground: you wade it, and so does everything else. Nothing here digs into the floor.
//   · A TREE is solid at its trunk only; the crown is overhead and never collides.
//   · THE TEMPLE'S FACE is one list of parts (templeFront), so the stair you climb and the stair you see are the same.

import * as THREE from 'three';
import { box, col } from './zone-kit.js';

const PI = Math.PI;
const hill = (out, x, z, a, b, h) => out.push({ mound: true, climbable: true, x, z, a, b, cos: 1, sin: 0, base: 0, h });

/* THE TEMPLE FROM OUTSIDE, looking north over the valley: the stair (nine low steps), the landing terrace at its top, the
   portico and the great door. { k, x, z, hx, hz, h } a box, { k, x, z, r, h } a column; `o` its solid's options */
export const FRONT = { top: 3.6, stair: { z0: 91, z1: 102, hw: 6 }, terrace: { hx: 20, z0: 101, z1: 117.5 }, wall: { z: 118.7, h: 24 }, door: { w: 9, h: 12 }, cols: [-16.5, -10.8, 10.8, 16.5], colZ: 111.5 };
export function templeFront(){
  const F = FRONT, out = [], add = (k, x, z0, z1, hx, h, o) => out.push({ k, x, z: (z0 + z1) / 2, hx, hz: (z1 - z0) / 2, h, o }), { z0, z1, hw } = F.stair;
  for (let i = 0; i < 9; i++) add('step', 0, z0 + i * (z1 - z0 - 1) / 9, z1, hw, (i + 1) * 0.4, { climbable: true });
  for (const s of [-1, 1]){
    add('cheek', s * (hw + 1.5), z0 + 0.6, F.terrace.z0, 1.5, 4.1);
    add('rail', s * (F.terrace.hx + hw + 3) / 2, F.terrace.z0, F.terrace.z0 + 0.7, (F.terrace.hx - hw - 3) / 2, F.top + 1.1);
    add('rail', s * (F.terrace.hx - 0.35), F.terrace.z0, F.terrace.z1, 0.35, F.top + 1.1);
    add('wing', s * 32, 110, 121, 12, 15);
  }
  add('terrace', 0, F.terrace.z0, F.terrace.z1, F.terrace.hx, F.top);
  add('wall', 0, 117.4, 120, F.terrace.hx, F.wall.h);
  for (const x of F.cols) out.push({ k: 'column', x, z: F.colZ, r: 0.95, h: 15 });
  return out;
}

const tree = r => ({ solids(p, out){ col(out, p.x, p.z, r, p.h * 0.8); } });
export const WILD_KINDS = {
  templeface: {
    solids(p, out){ for (const s of templeFront()) if (s.r) col(out, s.x, s.z, s.r, s.h); else box(out, s.x, s.z, s.hx, s.hz, s.h, s.o); },
    mesh(p, K){ const M = K.M; for (const s of templeFront()) if (s.r) K.cyl(s.x, 0, s.z, s.r, s.h, M.stone[2], 14); else K.box(s.x, 0, s.z, s.hx, s.h, s.hz, s.k === 'step' ? M.stone[0] : M.stoneD); },
  },
  river: { solids(){}, mesh(p, K){ for (const [x, z] of p.pts) K.flat(K.add(new THREE.CircleGeometry(p.w, 10), K.M.water, x, 0.08, z, -PI / 2)); } },
  lake: { solids(){}, mesh(p, K){ const m = K.flat(K.add(new THREE.CircleGeometry(1, 40), K.M.water, p.x, 0.08, p.z, -PI / 2)); m.scale.set(p.a, p.b, 1); } },
  /* a low stone BRIDGE along z: five slabs you walk up and over */
  bridge: {
    solids(p, out){ for (const [f, h] of BRIDGE) box(out, p.x, p.z, p.w, p.len / 2 * f, h, { climbable: true }); },
    mesh(p, K){ for (const [f, h] of BRIDGE) K.box(p.x, 0, p.z, p.w, h, p.len / 2 * f, K.M.stone[0]); },
  },
  pine: { ...tree(0.42), mesh(p, K){ K.cyl(p.x, 0, p.z, 0.42, p.h * 0.8, K.M.wood, 6, 0.5); K.pic(K.add(new THREE.ConeGeometry(p.r, p.h * 0.8, 7), K.M.leaf, p.x, p.h * 0.6, p.z)); } },
  broadleaf: { ...tree(0.5), mesh(p, K){ K.cyl(p.x, 0, p.z, 0.5, p.h * 0.8, K.M.wood, 6, 0.6); K.pic(K.add(new THREE.IcosahedronGeometry(p.r, 1), K.M.leaf, p.x, p.h * 0.75, p.z)); } },
  /* a standing ROCK: tall enough to climb onto, and to stop a charge */
  crag: { solids(p, out){ col(out, p.x, p.z, p.r, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, p.h, K.M.rock, 8, 0.85); } },
  /* a KNOLL: a grassy swell, or with `rock` a bare one: ground you walk up and over */
  knoll: { solids(p, out){ hill(out, p.x, p.z, p.a, p.b, p.h); }, mesh(p, K){ const m = K.add(new THREE.SphereGeometry(1, 18, 6, 0, PI * 2, 0, PI / 2), p.rock ? K.M.rock : K.M.grass, p.x, 0, p.z); m.scale.set(p.a, p.h, p.b); } },
  /* the ridgebacks' DEN: a cave mouth in the rock, facing south */
  den: {
    solids(p, out){ for (const [dx, dz, r, h] of DEN) col(out, p.x + dx, p.z + dz, r, h); box(out, p.x, p.z - 5, 6, 3, 9); box(out, p.x, p.z + 0.5, 4, 2.4, 9.4, { y0: 5.4 }); },
    mesh(p, K){ for (const [dx, dz, r, h] of DEN) K.cyl(p.x + dx, 0, p.z + dz, r, h, K.M.rock, 9, 0.8); K.box(p.x, 0, p.z - 5, 6, 9, 3, K.M.rockD); K.box(p.x, 5.4, p.z + 0.5, 4, 4, 2.4, K.M.rock); },
  },
  namestone: { solids(p, out){ box(out, p.x, p.z, 0.16, 0.42, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, 0.14, p.h, 0.4, K.M.stone[1]); } },
  seeing: {
    solids(p, out){ col(out, p.x, p.z, p.r, p.base + 0.9); for (const [x, z, y, h] of HENGE) col(out, p.x + x, p.z + z, 0.8, y + h * 0.8); },
    mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, p.base + 0.9, K.M.stoneD, 14); for (const [x, z, y, h] of HENGE) K.cyl(p.x + x, 0, p.z + z, 0.8, y + h * 0.8, K.M.stone[2], 6, 0.7); },
  },
  waterfall: { solids(){}, mesh(p, K){ K.pic(K.box(p.x, 0, p.z, p.w, p.h, 0.3, K.M.water)); } },
  hearth: { solids(p, out){ col(out, p.x, p.z, p.r, 0.5, { climbable: true }); col(out, p.x, p.z, p.r * 0.55, 1.2); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, 0.5, K.M.stoneD, 18); K.cyl(p.x, 0, p.z, p.r * 0.55, 1.2, K.M.stone[1], 12); } },
  plantring: { solids(){}, mesh(p, K){ K.flat(K.add(new THREE.RingGeometry(p.r - 0.2, p.r, 18), K.M.stoneD, p.x, 0.05, p.z, -PI / 2)); } },
  flowers: { solids(){}, mesh(){} },
};
// the seeing stone's ring: [x, z, the hill's height there, the stone's own height] (the plan's hill is 19 x 15, 5 tall)
export const HENGE = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2 + PI / 8, x = Math.cos(a) * 8.4, z = Math.sin(a) * 7.4; return [x, z, 5 * Math.sqrt(1 - (x / 19) ** 2 - (z / 15) ** 2), 6.4 + (i * 5 % 3) * 0.7]; });
export const BRIDGE = [[1, 0.3], [0.78, 0.55], [0.5, 0.75]];
export const DEN = [[-8.6, -1, 4.6, 10], [8.6, -1.4, 4.4, 8.6], [-13.5, -5, 3.6, 7], [13, -5.6, 3.8, 12]];
