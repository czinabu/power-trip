// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TESSARIL'S PIECES (world/zones/tessaril-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS, and the
// FACES of the well (data/zone-tessaril.js): where every run of wall between two steps starts and stops, so that what you walk into and what
// you see are one list. Every piece builds on y = 0 and is raised to its own step afterwards (zone-stream.js `gy`). The painted look is
// zones/tessaril-look.js; the well, the tower and the sea are zones/tessaril-sets.js.

import { box, col } from './zone-kit.js';
import { CELLS, EDGES, FACE, LEVELS, RAMP, SIDES, TOWER, WALK, WALKS, landY, liftLay, rampLay, sideAt, slideK } from '../../data/zone-tessaril.js';


/* a run of a face, or anything else that lies along one: [side, from, to, how far out its inner edge is, how thick, …] → a box's middle and half sizes */
export const along = (s, a, b, u, d) => { const [x, z] = sideAt(s, u + d / 2, (a + b) / 2), l = (b - a) / 2; return SIDES[s][0] ? { x, z, hx: d / 2, hz: l } : { x, z, hx: l, hz: d / 2 }; };

/* THE FACES: { i (the floor at its foot), s, a, b, top, low }: every face cut where a ramp goes through it, and in short steps where the corner has fallen on it */
export const faceLay = (() => {
  const out = [];
  EDGES.forEach((E, i) => { for (const s of ['n', 's', 'e', 'w']){
    const full = s === 'n' || s === 's' ? E + FACE : E, cuts = rampLay.filter(r => r.i === i && r.s === s).map(r => [r.t - RAMP.w, r.t + RAMP.w]).sort((p, q) => p[0] - q[0]);
    let a = -full; const run = (p, q) => { if (q - p > 0.05) out.push({ i, s, a: p, b: q, top: LEVELS[i + 1], low: LEVELS[i] }); };
    // (the slide: only the north and west faces, and only near their shared corner)
    const hit = (t) => { const [x, z] = sideAt(s, E + FACE / 2, t); return slideK(x, z); };
    if (hit(-E + 1) > 0){ let t = -E; while (hit(t) > 0) t += 0.5; for (let p = t; p > -E; p -= 1.5){ const [x, z] = sideAt(s, E + FACE + 0.1, p - 0.75), [q, w] = sideAt(s, E - 0.1, p - 0.75), up = landY(x, z), dn = landY(q, w); if (up - dn < 0.5) break; out.push({ i, s, a: p - 1.5, b: p, top: up, low: dn, broken: true }); } a = t; }
    for (const [p, q] of cuts){ run(a, p); a = q; } run(a, full);
  } });
  return out;
})();
/* EVERY DOOR along the foot of a face: { i, s, t, top, low, x, z (its middle, on the face), dead (its lamp has failed) }, `f` the run of face it is in */
export const doorLay = faceLay.filter(f => !f.broken).flatMap(f => { const n = Math.floor((f.b - f.a - 1.2) / 4), t0 = (f.a + f.b) / 2 - (n - 1) * 2; return Array.from({ length: n }, (_, k) => { const t = t0 + k * 4, [x, z] = sideAt(f.s, EDGES[f.i], t); return { f, k, i: f.i, s: f.s, t, x, z, low: f.low, top: f.top, dead: (k * 7 + f.i * 3 + n) % 23 === 0 }; }).filter(d => !liftLay.some(l => l.i === f.i && l.s === f.s && Math.abs(l.t - d.t) < 2.6)); });
/* …and the ones somebody opens (data/zone-tessaril.js CELLS): each the nearest door to where it is written */
export const cellLay = CELLS.map(([i, s, t, n]) => { const d = doorLay.filter(d => d.i === i && d.s === s).reduce((b, d) => Math.abs(d.t - t) < Math.abs(b.t - t) ? d : b), [sx, sz] = sideAt(s, EDGES[i] - 1.5, d.t); d.cell = true; return { ...d, n, spot: [sx, sz] }; });
/* the two walls a ramp runs up between */
export const rampWalls = rampLay.flatMap(r => [-1, 1].map(k => { const t = r.t + k * (RAMP.w + FACE / 2), p = along(r.s, t - FACE / 2, t + FACE / 2, EDGES[r.i] + FACE, RAMP.len - FACE); return { ...p, top: r.y1, low: r.y0, r, k }; }));
/* the covered walks: a slab over the foot of a face, and the posts it stands on */
export const walkLay = WALKS.map(([i, s, a, b]) => ({ i, s, a, b, y: LEVELS[i] + WALK.y, ...along(s, a, b, EDGES[i] - WALK.deep, WALK.deep) }));
/* …and their screens, panel by panel */
export const panelLay = walkLay.flatMap(w => { const n = Math.max(1, Math.round((w.b - w.a) / WALK.every)), l = (w.b - w.a) / n; return Array.from({ length: n }, (_, k) => ({ i: w.i, s: w.s, a: w.a + k * l + WALK.gap / 2, b: w.a + (k + 1) * l - WALK.gap / 2, ...along(w.s, w.a + k * l + WALK.gap / 2, w.a + (k + 1) * l - WALK.gap / 2, EDGES[w.i] - WALK.deep, 0.24) })); });

/* everything of the well that can be stood on or walked into */
export function wellSolids(){
  const out = [{ mound: true, climbable: true, land: landY, x: 0, z: 0, a: 240, b: 240, r: 340, cos: 1, sin: 0, base: 0, h: 30 }];
  for (const f of faceLay){ const p = along(f.s, f.a, f.b, EDGES[f.i], FACE); out.push({ ...p, h: f.top, box: true, matter: 'metal' }); }
  for (const w of rampWalls) out.push({ x: w.x, z: w.z, hx: w.hx, hz: w.hz, h: w.top, box: true, matter: 'metal' });
  for (const w of walkLay) out.push({ x: w.x, z: w.z, hx: w.hx, hz: w.hz, y0: w.y, h: w.y + WALK.t, box: true, matter: 'metal' });
  for (const p of panelLay) out.push({ x: p.x, z: p.z, hx: p.hx, hz: p.hz, h: LEVELS[p.i] + WALK.panel, box: true, matter: 'metal' });
  const T = TOWER; out.push({ x: 0, z: 0, hx: T.base, hz: T.base, h: 0.5, box: true, climbable: true }, { x: 0, z: 0, hx: T.base - 1.6, hz: T.base - 1.6, h: 1, box: true, climbable: true }, { x: 0, z: 0, r: T.r, h: T.h, matter: 'metal' }, { x: 0, z: 0, r: T.deckR, y0: T.deck - 0.6, h: T.deck, matter: 'metal' });
  for (const l of liftLay) if (!l.tower){ const [ox, oz] = SIDES[l.s], n = ox ? [0, 1] : [1, 0]; for (const k of [-1, 1]) out.push({ x: l.top[0] - ox * 0.7 + n[0] * k * 1.5, z: l.top[1] - oz * 0.7 + n[1] * k * 1.5, r: 0.16, h: l.y1 + 3.4, thin: true, matter: 'metal' }); }
  return out;
}

const rows = (p, n) => Array.from({ length: n }, (_, i) => i);
export const TESSARIL_KINDS = {
  /* A BLIND: a slab of the old rock left standing when the step was cut, or a wall put up to stop the wind. It stops the light as well. `al`: it runs along x */
  blind: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); box(out, p.x, p.z, p.hx + 0.3, p.hz + 0.3, 0.4, { climbable: true }); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wall); K.box(p.x, 0, p.z, p.hx + 0.3, 0.4, p.hz + 0.3, K.M.wallD); } },
  bunker: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h + 0.3); if (p.top) box(out, p.x + p.top[0], p.z + p.top[1], p.top[2], p.top[3], p.h + p.top[4]); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h + 0.3, p.hz, K.M.wall); if (p.top) K.box(p.x + p.top[0], p.h, p.z + p.top[1], p.top[2], p.top[4], p.top[3], K.M.wallD); } },
  vat: { solids(p, out){ col(out, p.x, p.z, p.r, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, p.h, K.M.metal, 16); } },
  /* a PIPE as thick as a person is tall, on cradles, along x or z */
  pipe: { solids(p, out){ box(out, p.x, p.z, p.al ? p.len / 2 : p.r, p.al ? p.r : p.len / 2, p.r * 2 + 0.4); }, mesh(p, K){ K.box(p.x, 0, p.z, p.al ? p.len / 2 : p.r * 0.9, p.r * 2 + 0.3, p.al ? p.r * 0.9 : p.len / 2, K.M.metal); } },
  lampmast: { solids(p, out){ box(out, p.x, p.z, 1.1, 1.1, 1); col(out, p.x, p.z, 0.4, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, 1.1, 1, 1.1, K.M.wallD); K.cyl(p.x, 1, p.z, 0.4, p.h - 1, K.M.metal, 6, 0.4); } },
  grave: { solids(p, out){ for (const i of rows(p, p.n)) box(out, p.x + (i - (p.n - 1) / 2) * p.dx, p.z, 0.36, 0.16, 1.05); }, mesh(p, K){ for (const i of rows(p, p.n)) K.box(p.x + (i - (p.n - 1) / 2) * p.dx, 0, p.z, 0.36, 1.05, 0.16, K.M.stoneD); } },
  /* a SHELTER of the people who wait: poles, a sheet, whatever they had. You can stand under it */
  shelter: { solids(p, out){ for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) col(out, p.x + a * p.hx, p.z + b * p.hz, 0.12, 2.5, { thin: true }); box(out, p.x, p.z - p.hz * 0.5, p.hx * 0.7, 0.45, 0.5); }, mesh(p, K){ K.pic(K.box(p.x, 2.5, p.z, p.hx + 0.3, 0.1, p.hz + 0.3, K.M.cloth[p.s % 4])); K.box(p.x, 0, p.z - p.hz * 0.5, p.hx * 0.7, 0.5, 0.45, K.M.wood); } },
  /* a TRANSPORT POD: a cell for forty, with a hook on top */
  pod: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, 4.2); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, 4.1, p.hz, K.M.impD); } },
  gantry: { solids(p, out){ box(out, p.x, p.z, 2.2, 2.2, 1.4); box(out, p.x, p.z, 1.1, 1.1, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, 2.2, 1.4, 2.2, K.M.wallD); K.box(p.x, 1.4, p.z, 1.1, p.h - 1.4, 1.1, K.M.metal); } },
  /* a STACK of the old pens: a tower of children's cells, every door open */
  cells: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wallD); } },
  heap: { solids(p, out){ col(out, p.x, p.z, p.r * 0.9, 0.9); col(out, p.x, p.z, p.r * 0.55, 1.7); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.9, 0.9, K.M.wood, 9, 0.7); K.cyl(p.x, 0.9, p.z, p.r * 0.5, 0.8, K.M.wood, 8, 0.5); } },
  tank: { solids(p, out){ for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) col(out, p.x + a * p.r * 0.7, p.z + b * p.r * 0.7, 0.2, p.y, { thin: true }); col(out, p.x, p.z, p.r, p.y + p.h, { y0: p.y }); }, mesh(p, K){ for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.cyl(p.x + a * p.r * 0.7, 0, p.z + b * p.r * 0.7, 0.2, p.y, K.M.metal, 5); K.cyl(p.x, p.y, p.z, p.r, p.h, K.M.metal, 14); } },
  slab: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wall); } },   // a piece of a cell block, lying where it fell
  rock: { solids(p, out){ col(out, p.x, p.z, p.r * 0.92, p.r * 1.15); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.9, p.r * 1.1, K.M.rock, 8); } },
  wheel: { solids(p, out){ box(out, p.x, p.z, 1.2, p.r, p.r * 2 + 0.8); }, mesh(p, K){ K.box(p.x, 0, p.z, 0.9, p.r * 2 + 0.6, p.r * 0.8, K.M.metal); } },   // a pump's great wheel, on its edge
  rail: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, 1.1, { thin: true }); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, 1.05, p.hz, K.M.metal); } },
};

