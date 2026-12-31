// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VORRAN'S PIECES (world/zones/vorran-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS, and everything of
// the SHIP, her staging, the gantries and the cranes that can be stood on or walked into (data/zone-vorran.js), so what you walk on and what you
// see are one list. The painted look of the pieces is zones/vorran-look.js; the ship and what holds her are zones/vorran-sets.js.

import { box, col } from './zone-kit.js';
import { BRIDGE, BULKHEADS, CRANES, CUT, DECK, DECKS, FLATS, FULL, GANTRY, HOUSE, LIFT, OLD, STAIRS, THICK, taper } from '../../data/zone-vorran.js';

const BAY = 8;
/* one deck as strips: { x, z, hx, hz }: a bay at a time, as wide as she is there, less whatever is cut in it */
export function deckStrips(d){
  const cuts = new Set([d.z0, d.z1]); for (let z = Math.ceil(d.z0 / BAY) * BAY; z < d.z1; z += BAY) cuts.add(z); for (const h of d.holes){ cuts.add(h[1]); cuts.add(h[3]); }
  const zs = [...cuts].filter(z => z >= d.z0 && z <= d.z1).sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < zs.length; i++){ const a = zs[i], b = zs[i + 1], w = d.w * taper((a + b) / 2); let runs = [[-w, w]];
    for (const [x0, z0, x1, z1] of d.holes) if (z0 < b - 0.01 && z1 > a + 0.01) runs = runs.flatMap(([l, r]) => x1 <= l || x0 >= r ? [[l, r]] : [[l, x0], [x1, r]].filter(([p, q]) => q - p > 0.1));
    for (const [l, r] of runs) out.push({ x: (l + r) / 2, z: (a + b) / 2, hx: (r - l) / 2, hz: (b - a) / 2 }); }
  return out;
}
/* a flight as steps: { x, z, hx, hz, y } */
export const RISE = 0.42;
export const stepsOf = (s) => { const n = Math.round((s.yb - s.ya) / RISE), d = (s.zb - s.za) / n; return Array.from({ length: n }, (_, i) => ({ x: s.x, z: s.za + d * (i + 0.5), hx: s.w, hz: Math.abs(d) / 2 + 0.02, y: s.ya + (s.yb - s.ya) * (i + 1) / n })); };
/* a wall across a deck as the stretches between its doors: { x, hx, z, y0, y1 } */
const NEXT = { a: 'b', b: 'c', c: 't' };
export const roofOf = (id) => DECK[NEXT[id]].y - THICK;
export const bulkLay = BULKHEADS.flatMap(([id, z, doors, h]) => { const d = DECK[id], w = d.w * taper(z) - 0.2, e = [-w, ...doors.flatMap(x => [x - h, x + h]), w], out = []; for (let i = 0; i < e.length; i += 2) if (e[i + 1] - e[i] > 0.2) out.push({ id, z, x: (e[i] + e[i + 1]) / 2, hx: (e[i + 1] - e[i]) / 2, y0: d.y, y1: roofOf(id) }); return out; });

export function vorranSolids(){
  const out = [], B = (x, z, hx, hz, y0, h, o) => out.push({ x, z, hx, hz, box: true, y0, h, matter: 'metal', ...o });
  for (const d of DECKS) for (const s of deckStrips(d)) B(s.x, s.z, s.hx, s.hz, d.y - THICK, d.y);
  for (const s of STAIRS) for (const q of stepsOf(s)) q.y < 1.5 ? B(q.x, q.z, q.hx, q.hz, undefined, q.y, { climbable: q.y < 0.5 }) : B(q.x, q.z, q.hx, q.hz, q.y - 0.8, q.y);
  for (const f of FLATS) B((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, (f.x1 - f.x0) / 2, (f.z1 - f.z0) / 2, f.y - 0.4, f.y);
  for (const w of bulkLay) B(w.x, w.z, w.hx, 0.4, w.y0, w.y1);
  // her sides, where she has her plates on; the slope of her shoulders over the crew deck; the turn of her belly under the gun deck
  for (let z = FULL - BAY / 2; z > -104; z -= BAY){ const k = taper(z); for (const s of [-1, 1]){
    B(s * (38 * k - 0.4), z, 0.5, BAY / 2, 37, 47); if (z > -84) B(s * (20 * k - 0.3), z, 0.4, BAY / 2, 27, 37); else B(s * 10 * k, z, 10 * k, BAY / 2, 27, 36.4);
    for (let i = 0; i < 3; i++) B(s * (26 + i * 4) * k, z, 2 * k, BAY / 2, 53.7 - i * 3.3, 57 - i * 3.3); B(s * 25 * k, z, 4.6 * k, BAY / 2, 30, 36.4); B(s * 33.5 * k, z, 4 * k, BAY / 2, 33.6, 36.4); } }
  B(0, -84, 20, 0.5, 27, 36.4); B(0, -104, 37 * taper(-104), 0.5, 37, 56.4);
  for (let z = -108; z > -188; z -= BAY){ const k = taper(z); B(0, z, 38 * k, BAY / 2, 33, 48); B(0, z, 30 * k, BAY / 2, 47.8, 52.5); B(0, z, 22 * k, BAY / 2, 28, 33); }
  out.push({ x: 0, z: -17, r: 3.2, y0: 27, h: 56.4, matter: 'metal' });   // (her heart, standing in the well)
  // the house, and the bridge on it
  const H = HOUSE, W = BRIDGE, hz = (W.z1 - W.z0) / 2, mz = (W.z0 + W.z1) / 2, t = 0.35; B(0, (H.z0 + H.z1) / 2, H.x, (H.z1 - H.z0) / 2, 57, H.y);
  for (const s of [-1, 1]){ B(s * (W.x - t), mz, t, hz, W.y, W.y + W.h); B(s * (W.x + W.door) / 2, W.z1 - t, (W.x - W.door) / 2, t, W.y, W.y + W.h); } B(0, W.z0 + t, W.x, t, W.y, W.y + W.h); B(0, mz, W.x + 0.6, hz + 0.6, W.y + W.h, W.y + W.h + 0.7);
  for (const c of out) if (c.z < CUT && !(c.y0 > 80)) c.ship = 'bow';   // (all of this goes when she does: zones/vorran-sets.js berthBow)
  // what holds her
  const G = GANTRY; for (const z of G.at){ for (const s of [-1, 1]) B(s * G.x, z, G.leg, G.leg, undefined, G.y); B(0, z, G.x + G.leg, 2.2, G.y, G.y + G.h); }
  for (const c of CRANES) B(c.x, c.z, 3.4, 3.4, undefined, 3.2), B(c.x, c.z, 1.7, 1.7, undefined, 90);
  // the old one
  B(OLD.x, OLD.z, OLD.hx, OLD.hz, undefined, OLD.y); B(OLD.x, 104.6, 9, 4.4, OLD.y, OLD.y + 6); for (const s of [-1, 1]) B(OLD.x + s * 8.5, 111.4, 0.5, 2.6, OLD.y, OLD.y + 6); B(OLD.x, 111.4, 9, 2.8, OLD.y + 5.4, OLD.y + 6);
  return out;
}
/* the plates and the winch's floor: solids that move (game/vorran.js), the chain's block over each */
export const liftSolid = (c) => ({ x: 0, z: 0, hx: c.hx || LIFT.hx, hz: c.hz || LIFT.hz, box: true, y0: 0.05, h: LIFT.floor, matter: 'metal', lift: c.id });

const al = (p, a, b) => p.al ? [a, b] : [b, a];
export const VORRAN_KINDS = {
  tin: {   // freight boxes, `n` high, long along x where `al`
    solids(p, out){ const [hx, hz] = al(p, 3.05, 1.25); box(out, p.x, p.z, hx, hz, 2.6 * p.n); }, mesh(p, K){ const [hx, hz] = al(p, 3.05, 1.25); K.box(p.x, 0, p.z, hx, 2.6 * p.n, hz, K.M.metal); },
  },
  tinhouse: {   // freight boxes that people live in: `n` high, the upper ones a step out of line
    solids(p, out){ for (let i = 0; i < p.n; i++){ const [hx, hz] = al(p, 3.05, 1.25), o = p.o[i]; box(out, p.x + (p.al ? o : 0), p.z + (p.al ? 0 : o), hx, hz, 2.6 * (i + 1), i ? { y0: 2.6 * i } : {}); } },
    mesh(p, K){ for (let i = 0; i < p.n; i++){ const [hx, hz] = al(p, 3, 1.2), o = p.o[i]; K.box(p.x + (p.al ? o : 0), 2.6 * i, p.z + (p.al ? 0 : o), hx, 2.6, hz, K.M.metal); } },
  },
  platerack: { solids(p, out){ const [hx, hz] = al(p, 4.4, 1.5); box(out, p.x, p.z, hx, hz, 3.6); }, mesh(p, K){ const [hx, hz] = al(p, 4.2, 1.3); K.box(p.x, 0, p.z, hx, 3.5, hz, K.M.metal); } },
  plateheap: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h, { climbable: p.h < 0.5 }); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.metal); } },   // hull plates lying one on another
  meltshop: {   // the long hall where the old ships go in and the plate comes out; its mouth is on the west side
    solids(p, out){ const { x, z, hx, hz, h } = p; box(out, x + hx - 1, z, 1, hz, h); for (const s of [-1, 1]) box(out, x, z + s * (hz - 1), hx, 1, h); box(out, x, z, hx + 0.6, hz + 0.6, h + 2, { y0: h }); box(out, x + hx * 0.42, z, hx * 0.42, hz * 0.62, 6); for (const s of [-1, 1]) col(out, x + hx * 0.5, z + s * hz * 0.6, 2.4, h + 26, { y0: h }); },
    mesh(p, K){ const { x, z, hx, hz, h } = p; K.box(x + hx - 1, 0, z, 1, h, hz, K.M.impD); for (const s of [-1, 1]) K.box(x, 0, z + s * (hz - 1), hx, h, 0.95, K.M.impD); K.box(x, h, z, hx, 1.8, hz, K.M.impD); K.box(x + hx * 0.42, 0, z, hx * 0.4, 6, hz * 0.6, K.M.metal); },
  },
  ladle: { solids(p, out){ col(out, p.x, p.z, 1.9, 3.4); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 1.8, 3.3, K.M.metal, 14); } },
  enginebell: {   // an engine off something enormous, set down on its rim: a doorway cut in the south side
    solids(p, out){ const n = 18; for (let i = 0; i < n; i++){ const a = (i + 0.5) / n * Math.PI * 2; if (Math.cos(a) > 0.93) continue; col(out, p.x + Math.sin(a) * p.r, p.z + Math.cos(a) * p.r, 1.45, 7); } box(out, p.x, p.z, p.r * 0.8, p.r * 0.8, 17, { y0: 7 }); },
    mesh(p, K){ const n = 18; for (let i = 0; i < n; i++){ const a = (i + 0.5) / n * Math.PI * 2; if (Math.cos(a) > 0.93) continue; K.cyl(p.x + Math.sin(a) * p.r, 0, p.z + Math.cos(a) * p.r, 1.4, 6.9, K.M.metal, 8); } K.box(p.x, 7, p.z, p.r * 0.75, 9, p.r * 0.75, K.M.metal); },
  },
  galley: { solids(p, out){ const [hx, hz] = al(p, 1.8, 0.6); box(out, p.x, p.z, hx, hz, 1.05); }, mesh(p, K){ const [hx, hz] = al(p, 1.75, 0.55); K.box(p.x, 0, p.z, hx, 1, hz, K.M.metal); } },   // a long table, or a hot one
  hulkrib: {   // one frame of a dead ship, still standing on the slab: two posts and what is left of the top
    solids(p, out){ for (const s of [-1, 1]) box(out, p.x + s * p.w, p.z, 0.6, 0.6, p.h, { thin: true }); }, mesh(p, K){ for (const s of [-1, 1]) K.box(p.x + s * p.w, 0, p.z, 0.5, p.h, 0.5, K.M.metal); },
  },
  cutrig: { solids(p, out){ col(out, p.x, p.z, 0.8, 2.4); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.7, 2.3, K.M.metal, 6); } },   // a cutter's stand: bottles, hoses, a lamp
  sodium: { solids(p, out){ col(out, p.x, p.z, 0.45, p.h, { thin: true }); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.4, p.h, K.M.metal, 8); } },
  drumreel: { solids(p, out){ const [hx, hz] = al(p, 1.5, 0.9); box(out, p.x, p.z, hx, hz, 2.9); }, mesh(p, K){ const [hx, hz] = al(p, 1.45, 0.85); K.box(p.x, 0, p.z, hx, 2.8, hz, K.M.metal); } },
  bigtank: { solids(p, out){ col(out, p.x, p.z, p.r, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.98, p.h, K.M.metal, 18); } },
  gunhead: { solids(p, out){ col(out, p.x, p.z, 4.2, 1.3); box(out, p.x, p.z, 2.7, 3.1, 3.8); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 4.1, 1.25, K.M.metal, 16); K.box(p.x, 0, p.z, 2.6, 3.7, 3, K.M.metal); } },   // one of her guns, on its ring, with a cover on it
  bunkrow: { solids(p, out){ box(out, p.x, p.z, 1, p.hz, 2.6); }, mesh(p, K){ K.box(p.x, 0, p.z, 0.95, 2.5, p.hz, K.M.metal); } },   // beds, three high, all the way along
  shellrack: { solids(p, out){ box(out, p.x, p.z, p.hx, 0.8, 2.4); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, 2.3, 0.75, K.M.metal); } },
  wrapchair: { solids(p, out){ col(out, p.x, p.z, 0.7, 1.5); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.65, 1.4, K.M.metal, 8); } },
  consoles: { solids(p, out){ const [hx, hz] = al(p, 1.7, 0.55); box(out, p.x, p.z, hx, hz, 1.15); }, mesh(p, K){ const [hx, hz] = al(p, 1.65, 0.5); K.box(p.x, 0, p.z, hx, 1.1, hz, K.M.metal); } },
  drivercab: { solids(p, out){ box(out, p.x, p.z, 1.9, 1.6, 2.7); }, mesh(p, K){ K.box(p.x, 0, p.z, 1.85, 2.6, 1.55, K.M.metal); } },
};
