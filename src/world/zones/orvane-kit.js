// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALT FLATS' PIECES (zones/orvane-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS. The painted
// look of each is zones/orvane-look.js. A speeder meets these at speed, so a solid follows the shape you see, foot and all: a table of rock
// is a ring of columns along its own outline, never one great circle.

import * as THREE from 'three';
import { box, col } from './zone-kit.js';
import { rng } from '../shapes.js';

const PI = Math.PI;
/* how far a table of rock's foot reaches on bearing `a` (as shapes.js butte draws it, `flat` 1): × its half width */
export const mesaSeed = p => Math.abs(Math.round(p.x * 7 + p.z * 3)) % 991 + 1;
export const MESA = { slim: 0.25, flat: 1, skirt: 0.14, seg: 34 };
export function mesaFoot(seed){ const R = rng(seed), ph = Array.from({ length: 6 }, () => R() * PI * 2); return a => 1 + 0.12 * Math.sin(a * 2 + ph[0]) + 0.09 * Math.sin(a * 3 + ph[1]) + 0.05 * Math.sin(a * 5 + ph[2]); }
// the two legs of a rock arch and the span over them, as rounds down its line (shapes.js rockArch): [dx along the span, y, r]
export const archLine = p => { const out = [], span = p.w * 2 + 9; for (let i = 0; i <= 14; i++){ const a = i / 14 * PI, foot = Math.abs(Math.cos(a)) ** 3; out.push([Math.cos(a) * span / 2, Math.sin(a) ** 0.75 * (p.h - 3), 5 * (0.72 + foot * 0.95) * 0.86]); } return out; };
const turn = (yaw, x, z) => [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
// a line of rounds along a piece's own length, for something long that stands at an angle
const rounds = (out, p, len, r, h, o) => { const n = Math.max(2, Math.ceil(len / r)); for (let i = 0; i < n; i++){ const [x, z] = turn(p.yaw, 0, -len / 2 + r * 0.6 + i * (len - r * 1.2) / (n - 1)); col(out, p.x + x, p.z + z, r, h, o); } };
// a burned house's ring of wall: arcs of it still standing, a gap where the door was
export const HUSK = [[0.5, 1.5, 1], [1.7, 2.7, 0.62], [3.0, 4.1, 0.9], [4.4, 5.6, 0.45]];   // [from, to (rad round from its door), how much of its height]
export const huskAt = (p, a) => [p.x + Math.sin(p.a + a) * p.r, p.z + Math.cos(p.a + a) * p.r];

export const ORVANE_KINDS = {
  mesa: {
    solids(p, out){ const f = mesaFoot(mesaSeed(p)), n = Math.max(12, Math.round(p.r * 0.6)); for (let i = 0; i < n; i++){ const a = i / n * PI * 2, R = p.r * f(a) * (1 + MESA.skirt * 0.86), c = Math.max(2.4, R * 5 / n); col(out, p.x + Math.cos(a) * (R - c), p.z + Math.sin(a) * (R - c), c, p.h * 0.86); } col(out, p.x, p.z, p.r * 0.7, p.h * 0.95); },
    mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.86, p.h * 0.95, K.M.rock, 12, 0.8); },
  },
  rockarch: {
    solids(p, out){ for (const [d, y, r] of archLine(p)){ const [x, z] = turn(p.yaw, d, 0), y0 = y - r; col(out, p.x + x, p.z + z, r, y + r * 0.8, y0 > 3 ? { y0 } : undefined); } },
    mesh(p, K){ for (const [d, y, r] of archLine(p)) if (y - r <= 3){ const [x, z] = turn(p.yaw, d, 0); K.cyl(p.x + x, 0, p.z + z, r * 0.8, y + r * 0.7, K.M.rock, 8); } },
  },
  adobe: {
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); if (p.dome){ const r = Math.min(p.hx, p.hz) * 0.78; col(out, p.x, p.z, r, p.h + r * 0.55, { y0: p.h - 0.2 }); } if (p.tower) box(out, p.x + p.hx * 0.45, p.z + p.hz * 0.4, 1.2, 1.2, p.h + p.tower); },
    mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wall); if (p.tower) K.box(p.x + p.hx * 0.45, p.h, p.z + p.hz * 0.4, 1.2, p.tower, 1.2, K.M.wallD); },
  },
  palm: { solids(p, out){ col(out, p.x, p.z, 0.3, p.h * 0.8); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.28, p.h * 0.8, K.M.wood, 6, 0.6); } },
  longshed: {   // open at both ends, along its length: two walls and a round roof you can walk (or ride) under
    solids(p, out){ const al = p.hx > p.hz; for (const s of [-1, 1]) al ? box(out, p.x, p.z + s * (p.hz - 0.4), p.hx, 0.4, p.h * 0.6) : box(out, p.x + s * (p.hx - 0.4), p.z, 0.4, p.hz, p.h * 0.6); box(out, p.x, p.z, p.hx, p.hz, p.h * 0.85, { y0: p.h * 0.58 }); },
    mesh(p, K){ const al = p.hx > p.hz; for (const s of [-1, 1]) al ? K.box(p.x, 0, p.z + s * (p.hz - 0.4), p.hx, p.h * 0.6, 0.4, K.M.wall) : K.box(p.x + s * (p.hx - 0.4), 0, p.z, 0.4, p.h * 0.6, p.hz, K.M.wall); K.box(p.x, p.h * 0.6, p.z, p.hx, p.h * 0.24, p.hz, K.M.wood); },
  },
  gantry: {   // two legs and a beam: a yard's crane, or a pit's winding wheel
    solids(p, out){ for (const s of [-1, 1]) col(out, p.x + s * p.w, p.z, 0.45, p.h); box(out, p.x, p.z, p.w + 1, 0.4, p.h + 0.8, { y0: p.h - 0.1 }); },
    mesh(p, K){ for (const s of [-1, 1]) K.cyl(p.x + s * p.w, 0, p.z, 0.4, p.h, K.M.wood, 6); K.box(p.x, p.h, p.z, p.w + 1, 0.7, 0.35, K.M.wood); },
  },
  warskiff: { solids(p, out){ rounds(out, p, 10.4, 1.5, 1.9); }, mesh(p, K){ const m = K.box(p.x, 0.5, p.z, 1.3, 1.2, 4.8, K.M.wood); m.rotation.y = p.yaw; } },
  spoil: { solids(p, out){ out.push({ mound: true, climbable: true, x: p.x, z: p.z, a: p.r, b: p.r, cos: 1, sin: 0, base: 0, h: p.h }); }, mesh(p, K){ const m = K.add(new THREE.SphereGeometry(1, 14, 5, 0, PI * 2, 0, PI / 2), K.M.rockD, p.x, 0, p.z); m.scale.set(p.r, p.h, p.r); } },
  orecart: { solids(p, out){ box(out, p.x, p.z, 0.8, 1.2, 1.5); }, mesh(p, K){ K.box(p.x, 0.3, p.z, 0.75, 1.1, 1.15, K.M.metal); } },
  minehead: {   // a block of the table's own rock with a timbered mouth cut in its north face. It goes in six metres, to a fall of stone
    solids(p, out){ for (const s of [-1, 1]) box(out, p.x + s * 6, p.z, 3, 7, 9.5); box(out, p.x, p.z + 4.6, 3.2, 2.4, 9.5); box(out, p.x, p.z, 3.2, 7, 10, { y0: 5.4 }); },
    mesh(p, K){ for (const s of [-1, 1]) K.box(p.x + s * 6, 0, p.z, 3, 9.5, 7, K.M.rock); K.box(p.x, 0, p.z + 4.6, 3.2, 9.5, 2.4, K.M.dark); K.box(p.x, 5.4, p.z, 3.2, 4.4, 7, K.M.rock); },
  },
  husk: {
    solids(p, out){ for (const [a0, a1, k] of HUSK) for (let a = a0; a <= a1 + 0.01; a += 0.6 / p.r * 1.4){ const [x, z] = huskAt(p, Math.min(a, a1)); col(out, x, z, 0.55, p.h * k); } },
    mesh(p, K){ for (const [a0, a1, k] of HUSK) for (let a = a0; a <= a1 + 0.01; a += 0.6 / p.r * 1.4){ const [x, z] = huskAt(p, Math.min(a, a1)); K.cyl(x, 0, z, 0.5, p.h * k, K.M.wallD, 6); } },
  },
  waymark: { solids(p, out){ col(out, p.x, p.z, 0.2, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.16, p.h, K.M.wood, 5); } },
  mast: { solids(p, out){ col(out, p.x, p.z, 0.85, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.7, p.h, K.M.metal, 8, 0.4); } },
};
