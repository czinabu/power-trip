// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// OPEN COUNTRY'S PIECES (world/zones/tython-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js
// KINDS (world/zone-stream.js puts the two lists together). The painted look of each is zones/tython-look.js.
//   · WATER is a picture lying on flat ground: you wade it, and so does everything else. Nothing here digs into the floor.
//   · A TREE is solid at its trunk only; the crown is overhead and never collides.
//   · THE TEMPLE'S FACE is one list of parts (templeFront), so the stair you climb and the stair you see are the same.

import * as THREE from 'three';
import { box, col } from './zone-kit.js';
import { landY, SEEING } from '../../data/zone-tython.js';

const PI = Math.PI;
const hill = (out, x, z, a, b, h) => out.push({ mound: true, climbable: true, x, z, a, b, cos: 1, sin: 0, base: 0, h });

/* THE TEMPLE FROM OUTSIDE, looking north over the valley: a stair of forty-five low steps, the landing terrace eighteen metres up at its
   top, the portico and the great door, and two guardians standing taller than the terrace either side of the stair's foot.
   { k, x, z, hx, hz, h } a box, { k, x, z, r, h } a column; `o` its solid's options */
export const FRONT = { top: 18, n: 45, stair: { z0: 136, z1: 174, hw: 9 }, terrace: { hx: 27, z0: 173, z1: 189.6 }, wall: { z: 190.8, h: 58 }, door: { w: 13, h: 20 }, cols: [-22.5, -14.5, 14.5, 22.5], colZ: 184, guards: { x: 27, z: 149, r: 6.2, h: 5, k: 4.2 } };
export function templeFront(){
  const F = FRONT, out = [], add = (k, x, z0, z1, hx, h, o) => out.push({ k, x, z: (z0 + z1) / 2, hx, hz: (z1 - z0) / 2, h, o }), { z0, z1, hw } = F.stair, T = F.terrace;
  for (let i = 0; i < F.n; i++) add('step', 0, z0 + i * (z1 - z0 - 1) / F.n, z1, hw, (i + 1) * F.top / F.n, { climbable: true });
  for (const s of [-1, 1]){
    for (let i = 0; i < 4; i++) add('cheek', s * (hw + 1.6), z0 + 1.6 + i * 8.9, T.z0, 1.6, 5.2 + i * 4.55);
    add('guard', s * F.guards.x, F.guards.z - F.guards.r, F.guards.z + F.guards.r, F.guards.r, F.guards.h); out.push({ k: 'statue', x: s * F.guards.x, z: F.guards.z, r: 4.6, h: F.guards.h + 26 });
    add('rail', s * (T.hx + hw + 3.2) / 2, T.z0, T.z0 + 0.8, (T.hx - hw - 3.2) / 2, F.top + 1.2);
    add('rail', s * (T.hx - 0.4), T.z0, T.z1, 0.4, F.top + 1.2);
    add('wing', s * 45, 179, 192, 18, 38);
  }
  add('terrace', 0, T.z0, T.z1, T.hx, F.top);
  add('wall', 0, 189.4, 192, T.hx, F.wall.h);
  for (const x of F.cols) out.push({ k: 'column', x, z: F.colZ, r: 1.5, h: F.top + 21 });
  return out;
}
/* THE CLIFFS ROUND THE VALLEY: how high the rock stands on the side facing in along (fx, fz), `u` along it. One line all the way, so
   a piece meets the next; lowest in the north, where the old ship hangs over the gap */
export const RIM = 188;
export function cliffTop(fx, fz, u){
  const w = Math.sin(u * 0.043 + fx * 2.1 + fz) * 0.6 + Math.sin(u * 0.11 + fz * 3.7 + fx) * 0.4, base = fz > 0 ? 26 + 30 * Math.min(1, Math.abs(u - 46) / 110) ** 1.4 : fz < 0 ? 56 : fx > 0 ? 58 : 48;
  return base + w * (fz > 0 ? 6 : 10);
}
export const FALLS = { x: -64, w: 11 };

const tree = r => ({ solids(p, out){ col(out, p.x, p.z, r, (p.y || 0) + p.h * 0.8); } });
export const WILD_KINDS = {
  tythonterrain:{solids(p,out){out.push({mound:true,terrain:'tython',climbable:true,x:0,z:0,a:p.a,b:p.b,r:Math.hypot(p.a,p.b),cos:1,sin:0,base:0,h:p.h});},mesh(){}},
  pilgrimstep:{solids(p,out){box(out,p.x,p.z,p.hx,p.hz,p.h,{climbable:true,tythonStair:true});},mesh(p,K){K.box(p.x,p.base,p.z,p.hx,p.h-p.base,p.hz,K.M.stone[0]);}},
  pilgrimlanding:{solids(p,out){box(out,p.x,p.z,p.hx,p.hz,p.h,{climbable:true,tythonStair:true});},mesh(p,K){K.box(p.x,p.base,p.z,p.hx,p.h-p.base,p.hz,K.M.stone[1]);}},
  pilgrimroad:{solids(){},mesh(){}},
  tythonspire:{solids(p,out){col(out,p.x,p.z,p.r,(p.y||0)+p.h);},mesh(p,K){K.cyl(p.x,p.y||0,p.z,p.r,p.h,K.M.rock,11,.86);}},
  forgecolumn:{solids(p,out){col(out,p.x,p.z,p.r,(p.y||0)+p.h);},mesh(p,K){K.cyl(p.x,p.y||0,p.z,p.r,p.h,K.M.stone[2],14);}},
  forgehearth:{solids(p,out){col(out,p.x,p.z,p.r,(p.y||0)+.5,{climbable:true});col(out,p.x,p.z,p.r*.55,(p.y||0)+1.2);},mesh(p,K){K.cyl(p.x,p.y||0,p.z,p.r,.5,K.M.stoneD,18);K.cyl(p.x,p.y||0,p.z,p.r*.55,1.2,K.M.stone[1],12);}},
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
  pine: { ...tree(0.5), mesh(p, K){ K.cyl(p.x, p.y || 0, p.z, 0.42, p.h * 0.8, K.M.wood, 6, 0.5); K.pic(K.add(new THREE.ConeGeometry(p.r, p.h * 0.8, 7), K.M.leaf, p.x, (p.y || 0) + p.h * 0.6, p.z)); } },
  broadleaf: { ...tree(0.6), mesh(p, K){ K.cyl(p.x, p.y || 0, p.z, 0.5, p.h * 0.8, K.M.wood, 6, 0.6); K.pic(K.add(new THREE.IcosahedronGeometry(p.r, 1), K.M.leaf, p.x, (p.y || 0) + p.h * 0.75, p.z)); } },
  /* one of the ELDERS: trees that were old when the temple was built, a trunk you could stand a gunship behind */
  elder: { solids(p, out){ col(out, p.x, p.z, p.r * 0.92, (p.y || 0) + p.h * 0.7); }, mesh(p, K){ K.cyl(p.x, p.y || 0, p.z, p.r * 0.92, p.h * 0.8, K.M.wood, 10, 0.5); } },
  /* a HILL: ground itself, drawn with the floor's own surface (zones/far.js layHills) */
  hill: { solids(p, out){ out.push({ mound: true, bell: true, climbable: true, x: p.x, z: p.z, a: p.a, b: p.b, cos: 1, sin: 0, base: 0, h: p.h }); }, mesh(){} },
  /* a length of the valley's CLIFF: solid at its foot, stepping back as it climbs */
  scarp: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.rock); } },
  /* a standing ROCK: tall enough to climb onto, and to stop a charge */
  crag: { solids(p, out){ col(out, p.x, p.z, p.r, (p.y || 0) + p.h); }, mesh(p, K){ K.cyl(p.x, p.y || 0, p.z, p.r, p.h, K.M.rock, 8, 0.85); } },
  /* a KNOLL: a grassy swell, or with `rock` a bare one: ground you walk up and over */
  knoll: { solids(p, out){ hill(out, p.x, p.z, p.a, p.b, p.h); }, mesh(p, K){ const m = K.add(new THREE.SphereGeometry(1, 18, 6, 0, PI * 2, 0, PI / 2), p.rock ? K.M.rock : K.M.grass, p.x, 0, p.z); m.scale.set(p.a, p.h, p.b); } },
  /* the ridgebacks' DEN: a cave mouth in the rock, facing south */
  den: {
    solids(p, out){ const k = DEN_K; for (const [dx, dz, r, h] of DEN) col(out, p.x + dx * k, p.z + dz * k, r * k, h * k); box(out, p.x, p.z - 5 * k, 6 * k, 3 * k, 9 * k); box(out, p.x, p.z + 0.5 * k, 4 * k, 2.4 * k, 9.4 * k, { y0: 5.4 * k }); },
    mesh(p, K){ const k = DEN_K; for (const [dx, dz, r, h] of DEN) K.cyl(p.x + dx * k, 0, p.z + dz * k, r * k, h * k, K.M.rock, 9, 0.8); K.box(p.x, 0, p.z - 5 * k, 6 * k, 9 * k, 3 * k, K.M.rockD); K.box(p.x, 5.4 * k, p.z + 0.5 * k, 4 * k, 4 * k, 2.4 * k, K.M.rock); },
  },
  namestone: { solids(p, out){ box(out, p.x, p.z, 0.16, 0.42, (p.y || 0) + p.h); }, mesh(p, K){ K.box(p.x, p.y || 0, p.z, 0.14, p.h, 0.4, K.M.stone[1]); } },
  seeing: {
    solids(p, out){ col(out, p.x, p.z, p.r, p.base + 0.9); for (const [x, z, y, h] of HENGE) col(out, p.x + x, p.z + z, 1.7, y + h * 0.8); },
    mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, p.base + 0.9, K.M.stoneD, 14); for (const [x, z, y, h] of HENGE) K.cyl(p.x + x, 0, p.z + z, 1.7, y + h * 0.8, K.M.stone[2], 6, 0.7); },
  },
  waterfall: { solids(){}, mesh(p, K){ K.pic(K.box(p.x, 0, p.z, p.w, p.h, 0.3, K.M.water)); } },
  hearth: { solids(p, out){ col(out, p.x, p.z, p.r, 0.5, { climbable: true }); col(out, p.x, p.z, p.r * 0.55, 1.2); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, 0.5, K.M.stoneD, 18); K.cyl(p.x, 0, p.z, p.r * 0.55, 1.2, K.M.stone[1], 12); } },
  plantring: { solids(){}, mesh(p, K){ K.flat(K.add(new THREE.RingGeometry(p.r - 0.2, p.r, 18), K.M.stoneD, p.x, 0.05, p.z, -PI / 2)); } },
  flowers: { solids(){}, mesh(){} },
};
// the seeing stone's ring: [x, z, the hill's height there, the stone's own height]
export const HENGE = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2 + PI / 8, x = Math.cos(a) * 14.5, z = Math.sin(a) * 13.5; const row=[x,z,0,12.6+(i*5%3)*1.5];Object.defineProperty(row,2,{enumerable:true,get:()=>landY(SEEING[0]+x,SEEING[1]+z)});return row; });
export const BRIDGE = [[1, 0.4], [0.86, 0.8], [0.7, 1.15], [0.5, 1.45]];
export const DEN = [[-8.6, -1, 4.6, 10], [8.6, -1.4, 4.4, 8.6], [-13.5, -5, 3.6, 7], [13, -5.6, 3.8, 12]], DEN_K = 1.6;   // (DEN_K: how many times that the den stands)
