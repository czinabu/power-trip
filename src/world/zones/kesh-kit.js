// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GARRISON'S PIECES (zones/kesh-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS. The painted look
// of each is zones/kesh-look.js. The canyon's rock is not here: zones/kesh-walls.js.

import { box, col } from './zone-kit.js';

const PI = Math.PI;
const turn = (yaw, x, z) => [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
const rounds = (out, p, len, r, h, o) => { const n = Math.max(2, Math.ceil(len / r)); for (let i = 0; i < n; i++){ const [x, z] = turn(p.yaw, 0, -len / 2 + r * 0.6 + i * (len - r * 1.2) / (n - 1)); col(out, p.x + x, p.z + z, r, h, o); } };
const slab = (K, p, hx, y, h, hz, m) => { const q = K.box(p.x, y, p.z, hx, h, hz, m); q.rotation.y = p.yaw; return q; };
/* a six-legged walker's feet: [x, z] each, its nose on +z */
export const FEET = [[2.3, 4.6], [2.3, 0], [2.3, -4.6]].flatMap(([x, z]) => [[x, z], [-x, z]]);

export const KESH_KINDS = {
  ridgetent: { solids(p, out){ rounds(out, p, 4, 1.3, 2); }, mesh(p, K){ slab(K, p, 1.1, 0, 2, 1.8, K.M.cloth[0]); } },
  campfire: { solids(p, out){ col(out, p.x, p.z, 0.75, 0.5); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.7, 0.4, K.M.rock, 8); } },
  barrack: {   // a prefab hut: a half-round shell on a low wall, a door in one end
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); },
    mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.metal); },
  },
  command: {   // the command post: a block with a bridge deck over its door, and the mast
    solids(p, out){ box(out, p.x, p.z, 8, 5, 6.4); box(out, p.x - 3.4, p.z, 4, 4, 9.4); col(out, p.x - 3.4, p.z, 0.6, 22); },
    mesh(p, K){ K.box(p.x, 0, p.z, 8, 6.4, 5, K.M.metal); K.box(p.x - 3.4, 6.4, p.z, 4, 3, 4, K.M.metal); K.cyl(p.x - 3.4, 9.4, p.z, 0.4, 12, K.M.metal, 6); },
  },
  watch: {   // a lookout: four legs, a deck you can walk under, a roof
    solids(p, out){ for (const a of [-1, 1]) for (const b of [-1, 1]) col(out, p.x + a * 1.5, p.z + b * 1.5, 0.28, p.h); box(out, p.x, p.z, 1.9, 1.9, p.h + 0.3, { y0: p.h - 0.1 }); },
    mesh(p, K){ for (const a of [-1, 1]) for (const b of [-1, 1]) K.cyl(p.x + a * 1.5, 0, p.z + b * 1.5, 0.2, p.h, K.M.metal, 5); K.box(p.x, p.h, p.z, 1.9, 0.3, 1.9, K.M.metal); },
  },
  atte: {   // a six-legged walker of the clone war, stood where it was left. You can walk in under it between the legs
    solids(p, out){ for (const [fx, fz] of FEET){ const [x, z] = turn(p.yaw, fx, fz); col(out, p.x + x, p.z + z, 0.85, 3); } rounds(out, p, 12.4, 2, 5.4, { y0: 2.3 }); },
    mesh(p, K){ for (const [fx, fz] of FEET){ const [x, z] = turn(p.yaw, fx, fz); K.cyl(p.x + x, 0, p.z + z, 0.6, 3, K.M.metal, 6); } slab(K, p, 1.6, 2.6, 2.4, 6, K.M.metal); },
  },
  larty: { solids(p, out){ rounds(out, p, 14, 1.9, 5); }, mesh(p, K){ slab(K, p, 1.7, 0.4, 4, 6.6, K.M.metal); } },   // a gunship of the clone war
  pen: {   // a stockade: posts, bars of light between them, a way out on one side (`gate`: 0 east, 1 west, 2 south, 3 north)
    solids(p, out){ [[p.hx, 0, 0.18, p.hz], [-p.hx, 0, 0.18, p.hz], [0, p.hz, p.hx, 0.18], [0, -p.hz, p.hx, 0.18]].forEach(([x, z, hx, hz], i) => {
      if (i !== p.gate) return box(out, p.x + x, p.z + z, hx, hz, 3.2); const al = hx > hz, h = (al ? hx : hz) - 2, m = h / 2 + 2; for (const s of [-1, 1]) al ? box(out, p.x + s * m, p.z + z, h / 2, 0.18, 3.2) : box(out, p.x + x, p.z + s * m, 0.18, h / 2, 3.2); }); },
    mesh(p, K){ for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(p.x + a * p.hx, 0, p.z + b * p.hz, 0.2, 3.4, 0.2, K.M.metal); },
  },
  dwelling: { solids(p, out){ if (!p.y) box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ if (!p.y) K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wall); } },   // a cliff house. `y`: up on a ledge, out of reach
  standard: { solids(p, out){ col(out, p.x, p.z, 0.2, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.12, p.h, K.M.metal, 5); } },
  helmets: { solids(p, out){ box(out, p.x, p.z, p.hx, 0.3, 1.2); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, 1, 0.2, K.M.wood); } },   // a rail with a row of helmets on it: the ones who aren't coming back
};
