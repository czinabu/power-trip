// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KHEL DAR'S PIECES (zones/kheldar-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS. The painted look of
// each is zones/kheldar-look.js; the towers over the streets, their windows and the signs are zones/kheldar-sets.js.

import { box, col } from './zone-kit.js';
import { LINE } from '../../data/zone-kheldar.js';

const PI = Math.PI;
/* a stack of freight containers people live in: rows of them, each floor a little off the one below. [dx, y, dz, hx, hz, tone] */
export const BOXH = 2.7;
export function stackBoxes(p){
  const out = [], al = p.hx > p.hz, l = al ? p.hx : p.hz, w = al ? p.hz : p.hx, rows = Math.max(1, Math.round(w / 1.5)), cols = Math.max(1, Math.round(l / 3.2)); let s = p.s % 9973;
  const r = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  for (let k = 0; k < p.n; k++) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++){
    if (k > 1 && r() < 0.22) continue; const a = -l + (j + 0.5) * l * 2 / cols, b = -w + (i + 0.5) * w * 2 / rows, hl = l / cols - 0.06, hw = w / rows - 0.06;
    out.push(al ? [a, k * BOXH, b, hl, hw, r() * 6 | 0] : [b, k * BOXH, a, hw, hl, r() * 6 | 0]);
  }
  return out;
}
/* the wall round a landing bay, as posts of it: [x, z] each, a gap left at the way in */
export const bayWall = (p) => { const n = Math.round(p.r * 1.5), out = []; for (let i = 0; i < n; i++){ const a = (i + 0.5) / n * PI * 2, d = Math.atan2(Math.sin(a - p.gate), Math.cos(a - p.gate)); if (Math.abs(d) * p.r < 5) continue; out.push([p.x + Math.sin(a) * p.r, p.z + Math.cos(a) * p.r, a]); } return out; };

export const KHELDAR_KINDS = {
  block: {   // a building; `up`: a tower stood on its roof
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); if (p.up) box(out, p.x, p.z, p.up.hx, p.up.hz, p.up.h); },
    mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wall); if (p.up) K.box(p.x, p.h, p.z, p.up.hx, p.up.h - p.h, p.up.hz, K.M.wall); },
  },
  shanty: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wood); } },   // a house of the low town: boards and sheet, on legs in the water
  shed: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.metal); } },
  stack: {
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, Math.min(2, p.n) * BOXH); for (const [x, y, z, hx, hz] of stackBoxes(p)) if (y > BOXH * 1.5) box(out, p.x + x, p.z + z, hx, hz, y + BOXH, { y0: y - 0.05 }); },
    mesh(p, K){ for (const [x, y, z, hx, hz] of stackBoxes(p)) K.box(p.x + x, y, p.z + z, hx, BOXH, hz, K.M.metal); },
  },
  pylon: { solids(p, out){ col(out, p.x, p.z, 0.85, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.8, p.h, K.M.metal, 8); } },   // a leg of the line
  bay: {   // a landing bay: a ring of wall you go into, a ship in the middle of it
    solids(p, out){ for (const [x, z] of bayWall(p)) col(out, x, z, 1.25, p.h); const r = p.r * 0.36; for (const s of [-1, 1]) box(out, p.x, p.z + s * r * 0.62, r * 0.6, r * 0.55, 4.4); },
    mesh(p, K){ for (const [x, z] of bayWall(p)) K.cyl(x, 0, z, 1.2, p.h, K.M.wall, 8); K.box(p.x, 1, p.z, p.r * 0.21, 3.2, p.r * 0.4, K.M.hull); },
  },
  crane: { solids(p, out){ for (const s of [-1, 1]) box(out, p.x + s * p.hx, p.z, 0.8, 0.8, p.h); box(out, p.x, p.z, p.hx + 5, 0.9, p.h + 1.6, { y0: p.h }); }, mesh(p, K){ for (const s of [-1, 1]) K.box(p.x + s * p.hx, 0, p.z, 0.7, p.h, 0.7, K.M.metal); K.box(p.x, p.h, p.z, p.hx + 5, 1.5, 0.8, K.M.metal); } },
  pump: { solids(p, out){ col(out, p.x, p.z, p.r, p.h); for (const [a, r] of [[0.8, 2.2], [2.5, 2.2], [4.1, 2.2], [5.4, 2.2]]) col(out, p.x + Math.sin(a) * (p.r + 1.2), p.z + Math.cos(a) * (p.r + 1.2), r, 5.4); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.97, p.h, K.M.metal, 18); for (const a of [0.8, 2.5, 4.1, 5.4]) K.cyl(p.x + Math.sin(a) * (p.r + 1.2), 0, p.z + Math.cos(a) * (p.r + 1.2), 2.1, 5.2, K.M.metal, 10); } },
  odds: { solids(p, out){ col(out, p.x, p.z, p.r, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.99, p.h, K.M.wall, 28); } },
  holo: { solids(p, out){ col(out, p.x, p.z, p.r, 1.1, { climbable: true }); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, 1.1, K.M.metal, 24); } },   // the projector in the middle of the market
  lampmast: { solids(p, out){ col(out, p.x, p.z, 0.4, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.3, p.h, K.M.metal, 6); } },
  floodmast: { solids(p, out){ col(out, p.x, p.z, 0.5, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.4, p.h, K.M.metal, 6); } },
  parapet: { solids(p, out){ box(out, p.x, p.z, 0.35, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, 0.32, p.h, p.hz, K.M.stoneD); } },
  punt: { solids(p, out){ for (const s of [-1, 0, 1]) col(out, p.x + Math.sin(p.yaw) * s * 1.5, p.z + Math.cos(p.yaw) * s * 1.5, 0.7, 0.55, { climbable: true }); }, mesh(p, K){ const m = K.box(p.x, 0, p.z, 0.65, 0.5, 2.3, K.M.wood); m.rotation.y = p.yaw; } },
};
export const DECK = LINE.y;
