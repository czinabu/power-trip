// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THANE'S PIECES (world/zones/thane-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS, and the shapes of
// the HIGH ROAD (data/zone-thane.js): where each step of a stair and each slab of a rope bridge is, so what you walk on and what you see are
// one list. The painted look of the pieces is zones/thane-look.js; the great cedars and the roads are zones/thane-sets.js.

import { box, col } from './zone-kit.js';
import { BRIDGE, BRIDGES, DECK, DECKS, HOISTS, HOLLOW, HUTS, ROPE, ROPES, STAIRS } from '../../data/zone-thane.js';

const PI = Math.PI;
/* a rope bridge from deck a to deck b, laid out: { a, b, ang (the way it leaves a), len, slabs: [[x, y, z]…] } */
export const bridgeLay = BRIDGES.map(([p, q]) => {
  const a = DECK[p], b = DECK[q], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, s0 = a.R - 0.7, len = l - a.R - b.R + 1.4, n = Math.round(len / BRIDGE.step), slabs = [];
  for (let i = 0; i <= n; i++){ const k = i / n, s = s0 + len * k; slabs.push([a.x + ux * s, a.y + (b.y - a.y) * k - BRIDGE.sag * len * 4 * k * (1 - k), a.z + uz * s]); }
  return { a, b, ang: Math.atan2(dx, dz), ux, uz, len, slabs };
});
/* a stair up round a tree: { d, steps: [[x, top, z, way round, how far out]…], top: the way round it arrives } */
export const stairLay = STAIRS.map(([id, a0, dir]) => {
  const d = DECK[id], n = Math.ceil(d.y / 0.43), r0 = d.r * 1.5 + 1.6, r1 = d.R + 0.95, steps = []; let a = a0;
  for (let i = 0; i < n; i++){ const k = Math.min(1, i / (n * 0.72)), r = r0 + (r1 - r0) * k * k * (3 - 2 * k); steps.push([d.x + Math.sin(a) * r, d.y * (i + 1) / n, d.z + Math.cos(a) * r, a, r]); a += dir * 1.12 / r; }
  return { d, dir, steps, top: a };
});
/* a hoist: where you stand at the foot of it, and where it puts you */
export const hoistLay = HOISTS.map(([id, a]) => { const d = DECK[id], s = Math.sin(a), c = Math.cos(a); return { d, a, foot: [d.x + s * (d.R + 1.2), d.z + c * (d.R + 1.2)], top: [d.x + s * (d.R - 1.5), d.z + c * (d.R - 1.5)] }; });
/* a long rope: from its post on one deck to its post on the other. at(k): the rope itself, k 0…1 */
export const ropeLay = ROPES.map(([p, q]) => {
  const a = DECK[p], b = DECK[q], l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, A = [a.x + ux * (a.R - 1.7), a.y + ROPE.over, a.z + uz * (a.R - 1.7)], B = [b.x - ux * (b.R - 1.7), b.y + ROPE.over, b.z - uz * (b.R - 1.7)], len = l - a.R - b.R + 3.4;
  return { a, b, A, B, ux, uz, len, ang: Math.atan2(ux, uz), at: (k, v) => v.set(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k - ROPE.sag * len * 4 * k * (1 - k), A[2] + (B[2] - A[2]) * k) };
});
export const hutLay = HUTS.map(([id, a, o, r]) => { const d = DECK[id]; return { d, a, r, x: d.x + Math.sin(a) * o, z: d.z + Math.cos(a) * o, h: r * 0.95 + 0.6 }; });
/* the gaps in a deck's rail: [way round, half as wide as the gap in radians] */
export const gapsOf = (d) => [...bridgeLay.filter(b => b.a === d).map(b => [b.ang, 1.7]), ...bridgeLay.filter(b => b.b === d).map(b => [b.ang + PI, 1.7]), ...stairLay.filter(s => s.d === d).map(s => [s.top - s.dir * 0.12, 2]), ...hoistLay.filter(h => h.d === d).map(h => [h.a, 1.6]),
  ...ropeLay.filter(r => r.a === d).map(r => [r.ang, 1.5]), ...ropeLay.filter(r => r.b === d).map(r => [r.ang + PI, 1.5])].map(([a, w]) => [a, w / d.R]);

/* everything of it that can be stood on or walked into */
export function highSolids(){
  const out = [];
  for (const d of DECKS){ out.push({ x: d.x, z: d.z, r: d.R, y0: d.y - 0.5, h: d.y }); }
  for (const b of bridgeLay) for (const [x, y, z] of b.slabs) out.push({ x, z, r: BRIDGE.w, y0: y - 0.35, h: y });
  for (const s of stairLay) s.steps.forEach(([x, y, z]) => out.push(y < 1.3 ? { x, z, r: 1.15, h: y, climbable: y < 0.5 } : { x, z, r: 1.15, y0: y - 0.8, h: y }));
  for (const h of hutLay) out.push({ x: h.x, z: h.z, r: h.r, y0: h.d.y, h: h.d.y + h.h + h.r * 0.7 });
  for (const s of out) s.matter = 'wood';   // (what a boot or a blade on it sounds like: world/matter.js)
  return out;
}

export const THANE_KINDS = {
  stump: { solids(p, out){ col(out, p.x, p.z, p.r * 1.3, p.h * 0.45, { climbable: p.h * 0.45 < 0.5 }); col(out, p.x, p.z, p.r, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, p.h, K.M.wood, 16); } },
  log: {   // a felled trunk on its side, `yaw` 0 along z or a quarter turn along x
    solids(p, out){ const al = Math.abs(Math.sin(p.yaw)) > 0.5; box(out, p.x, p.z, al ? p.len / 2 : p.r * 0.86, al ? p.r * 0.86 : p.len / 2, p.r * 1.92); },
    mesh(p, K){ const al = Math.abs(Math.sin(p.yaw)) > 0.5; K.box(p.x, 0, p.z, al ? p.len / 2 : p.r * 0.84, p.r * 1.85, al ? p.r * 0.84 : p.len / 2, K.M.wood); },
  },
  boulder: { solids(p, out){ col(out, p.x, p.z, p.r * 0.92, p.r * 1.1); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.9, p.r * 1.05, K.M.rock, 8); } },
  fort: {   // a run of the old holdfast's wall, `h` tall and broken along the top
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.stoneD); },
  },
  keep: { solids(p, out){ col(out, p.x, p.z, p.r, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.98, p.h, K.M.stoneD, 18); } },
  cairn: { solids(p, out){ col(out, p.x, p.z, 1.3, 1.4); col(out, p.x, p.z, 0.85, 2.8); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 1.25, 1.4, K.M.stoneD, 8, 0.8); K.cyl(p.x, 1.4, p.z, 0.8, 1.4, K.M.stoneD, 8, 0.8); } },
  cabin: {   // a timber house under a steep roof, its ridge along its longer side, its door on `face` (+1 south, -1 north)
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h + 0.4); const al = p.hx > p.hz, w = al ? p.hz : p.hx; for (const k of [0.66, 0.33]) box(out, p.x, p.z, al ? p.hx : w * k, al ? w * k : p.hz, p.h + w * (1 - k) * 0.95); if (p.porch) box(out, p.x, p.z + p.face * (p.hz + 1.3), p.hx, 1.3, 0.3, { climbable: true }); },
    mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wood); },
  },
  fence: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, 1.15); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, 1.1, p.hz, K.M.wood); } },
  furrow: { solids(){}, mesh(){} },   // a row of something green, waist high: a picture
  cage: {   // a trapper's cage: hoops and bars on a sledge, big enough for what is in it
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.metal); },
  },
  pavilion: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wood); } },   // a trappers' tent: hides over a frame, shut
  rack: { solids(p, out){ box(out, p.x, p.z, p.hx, 0.3, 2.6); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, 2.5, 0.2, K.M.wood); } },   // hides drying
  campfire: { solids(p, out){ col(out, p.x, p.z, 0.9, 0.4, { climbable: true }); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.85, 0.35, K.M.stoneD, 8); } },
  feller: { solids(p, out){ for (const [x, y, z, hx, h, hz] of FELLER) box(out, p.x + x, p.z + z, hx, hz, y + h, y > 2 ? { y0: y } : {}); }, mesh(p, K){ for (const [x, y, z, hx, h, hz] of FELLER) K.box(p.x + x, y, p.z + z, hx, h, hz, K.M.metal); } },
  rootarch: {   // a root as thick as a house, over and back into the ground
    solids(p, out){ for (const s of [-1, 1]) col(out, p.x + Math.sin(p.yaw) * p.R * s, p.z + Math.cos(p.yaw) * p.R * s, p.r * 1.15, p.R * 0.8); },
    mesh(p, K){ for (const s of [-1, 1]) K.cyl(p.x + Math.sin(p.yaw) * p.R * s, 0, p.z + Math.cos(p.yaw) * p.R * s, p.r, p.R * 0.6, K.M.wood, 8); },
  },
  glowcap: { solids(){}, mesh(){} },
  saltstone: { solids(p, out){ col(out, p.x, p.z, p.r, 1.1); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.95, 1.05, K.M.stoneD, 12); } },
  hollow: {   // the hollow giant: two walls and a roof, and you walk down the middle
    solids(p, out){ const H = HOLLOW, t = (H.r - H.in) / 2; for (const s of [-1, 1]) box(out, p.x + s * (H.in + t), p.z, t, H.len / 2, H.r * 1.5); box(out, p.x, p.z, H.r * 0.86, H.len / 2, H.r * 1.72, { y0: H.r * 1.3 }); },
    mesh(p, K){ const H = HOLLOW, t = (H.r - H.in) / 2; for (const s of [-1, 1]) K.box(p.x + s * (H.in + t), 0, p.z, t, H.r * 1.4, H.len / 2, K.M.wood); K.box(p.x, H.r * 1.32, p.z, H.r * 0.8, H.r * 0.38, H.len / 2, K.M.wood); },
  },
};
/* the machine: [dx, y, dz, half x, height, half z] */
export const FELLER = [[-5.4, 0, 0, 1.7, 3.4, 9], [5.4, 0, 0, 1.7, 3.4, 9], [0, 2.4, 0, 5.6, 5.4, 7.4], [0, 7.8, 3, 4.2, 4.6, 3.6], [-3.2, 7.8, -4, 1.1, 9, 1.1], [0, 13.6, -12, 1.2, 2.2, 10]];
