// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE REMAINDER'S LOOSE PIECES, drawn (as zones/zone-look.js ZONE_LOOKS): boxes of files on her dock, waiting for somebody to find them a shelf. */
import { B } from './zone-look.js';
import { rng } from '../shapes.js';

export const REMAINDER_LOOKS = {
  boxes(p, L){
    const R = rng(p.s || 1), { m } = L, tone = [m.wood, m.woodD, L.K.M(L.pal.paperD)], nx = Math.max(1, Math.round(p.hx * 2 / 1.25)), nz = Math.max(1, Math.round(p.hz * 2 / 1.1)), ny = Math.max(1, Math.round(p.h / 0.9)), w = p.hx * 2 / nx, d = p.hz * 2 / nz, h = p.h / ny;
    L.body(B(p.hx * 2 - 0.3, 0.14, p.hz * 2 - 0.3, 0, 0.07, 0), m.woodD, p.x, 0, p.z); const S = L.S;
    for (let k = 0; k < ny; k++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++){ if (k < ny - 1 && i && j && i < nx - 1 && j < nz - 1) continue; if (k === ny - 1 && R() < 0.3 && ny > 1) continue; const x = -p.hx + (i + 0.5) * w, z = -p.hz + (j + 0.5) * d; S(B(w - 0.07, h - 0.05, d - 0.07, x, k * h + h / 2, z), tone[R() * 3 | 0]); S(B(w - 0.03, 0.12, d - 0.03, x, k * h + h - 0.09, z), m.woodD, { flat: true }); S(B(0.34, 0.2, d + 0.02 - 0.07, x, k * h + h * 0.45, z), L.K.M(L.pal.paper), { flat: true }); }
  },
};
