// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THANE, THE HIGH FOREST, as a PLAN (data/zones.js ZONES.thane; the high road, the roads and the great things are data/zone-thane.js):
//   · the landing and the hollow giant you walk in through; the roads; the stream;
//   · six places round the forest: the old holdfast (west), the hill farm (north-west), the cutting (north), the trappers' camp (north-east),
//     the fall (east), the glade (south-east) and the dark roots (south-west);
//   · THE FOREST: `trees`, some two hundred cedars kept off everything above. They, the great cedars and the rope roads are drawn whole
//     (thane-sets.js); `ferns` too.

import { planContext } from './plan-kit.js';
import { offLine } from './orvane-plan.js';
import { bridgeLay, hoistLay, ropeLay, stairLay } from './thane-kit.js';
import { BEATS, CAMP, CUT, DECKS, FALL, FARM, FOLK, FORT, GLADE, HOLLOW, OPEN, POOL, ROADS, ROOTS, SIGHTS, STREAM } from '../../data/zone-thane.js';

const PI = Math.PI;
const inCut = (x, z, pad = 0) => x > CUT.x0 - pad && x < CUT.x1 + pad && z < CUT.z1 + pad;
export const onRoad = (x, z, pad = 0) => ROADS.some(([l, w]) => offLine(l, x, z) < w + pad);
const onBeat = (x, z, pad) => BEATS.some(b => offLine(b.path, x, z) < 1.8 + pad);

export function planThane(Z){
  const ctx = planContext(Z.seed), { R, rr, put } = ctx, held = [];   // held: [x, z, r] nothing loose stands on
  const hold = (x, z, r) => held.push([x, z, r]), off = (x, z, r) => held.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c);
  const wet = (x, z, pad) => offLine(STREAM.pts, x, z) < STREAM.w + pad || ((x - POOL.x) / (POOL.a + pad)) ** 2 + ((z - POOL.z) / (POOL.b + pad)) ** 2 < 1;
  const set = (p, r) => { put(p); hold(p.x, p.z, r); return p; };
  /* is there room for something r wide here, off every road, beat, stair, person and water? */
  const room = (x, z, r, pad = 0.8) => Math.max(Math.abs(x), Math.abs(z)) < 237 && off(x, z, r) && !onRoad(x, z, r + pad) && !onBeat(x, z, r) && !wet(x, z, r + pad);

  for (const d of DECKS) hold(d.x, d.z, d.r * 1.6 + 2.5);
  for (const s of stairLay) for (const [x, y, z] of s.steps) if (y < 6) hold(x, z, 2.6);
  for (const h of hoistLay) hold(...h.foot, 3);
  for (const s of [...SIGHTS, ...FOLK]) if (!s.y) hold(s.at[0], s.at[1], 3.4);
  for (const w of Z.waystones){ hold(w.x, w.z, 4.6); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); }
  for (const s of Z.life.secrets) hold(s.at[0], s.at[1], 3.6);

  /* ---------------- the landing, and the way in through the hollow giant ---------------- */
  put({ t: 'pad', x: 0, z: 216, r: 10 }); put({ t: 'shuttle', x: 0, z: 221, yaw: 0 }); hold(0, 216, 17); for (const [x, z] of [[-15, 208], [16, 206]]) set({ t: 'crates', x, z, n: 2, yaw: 0 }, 2.4);
  put({ t: 'hollow', x: HOLLOW.x, z: HOLLOW.z, sky: true }); for (let z = -18; z <= 18; z += 6) for (const s of [-1, 1]) hold(HOLLOW.x + s * 5, HOLLOW.z + z, 5.5);

  /* ---------------- water ---------------- */
  put({ t: 'lake', x: POOL.x, z: POOL.z, a: POOL.a, b: POOL.b });
  { const fine = []; for (let i = 1; i < STREAM.pts.length; i++){ const [a, b] = STREAM.pts[i - 1], [c, d] = STREAM.pts[i], n = Math.ceil(Math.hypot(c - a, d - b) / 4); for (let k = 0; k < n; k++) fine.push([a + (c - a) * k / n + Math.sin((i + k / n) * 2.1) * 1.4, b + (d - b) * k / n]); } fine.push(STREAM.pts.at(-1));
    for (let i = 0; i < fine.length - 1; i += 8){ const pts = fine.slice(i, i + 9), m = pts[pts.length >> 1]; put({ t: 'river', x: m[0], z: m[1], pts, w: STREAM.w, from: fine[i - 1] || null, to: fine[i + 9] || null }); } }

  /* ---------------- THE OLD HOLDFAST: four walls and what is left of them, a gate to the east, the keep ---------------- */
  { const [x, z] = FORT, w = 23, wall = (dx, dz, hx, hz, h) => set({ t: 'fort', x: x + dx, z: z + dz, hx, hz, h }, 0), run = (n, f) => { for (let i = 0; i < n; i++) f(-w + (i + 0.5) * 2 * w / n, w / n, i); };
    run(6, (t, h, i) => { if (i !== 4) wall(t, -w, h, 1.1, [5.4, 6.4, 4.2, 6.6, 0, 3.4][i]); if (i !== 1) wall(t, w, h, 1.1, [6.2, 0, 2.8, 5.8, 6.4, 5][i]); wall(-w, t, 1.1, h, [5, 6.6, 6.2, 3.6, 6.4, 5.6][i]); if (i < 2 || i > 3) wall(w, t, 1.1, h, [4.6, 6.8, 0, 0, 6.8, 5][i]); });
    put({ t: 'arch', x: x + w, z, span: 6.2, h: 8.4, alongX: false }); set({ t: 'keep', x: x - 9, z: z - 8, r: 5.6, h: 17, sky: true }, 7); for (const [a, b] of [[-14, 12], [13, -13], [30, -14], [30, 16]]) set({ t: 'cairn', x: x + a, z: z + b }, 2); hold(x, z, w + 3);
    for (const [a, b] of [[8, 8], [-4, 15]]) put({ t: 'boulder', x: x + a, z: z + b, r: 1.2 }); }

  /* ---------------- THE HILL FARM ---------------- */
  { const [x, z] = FARM; set({ t: 'cabin', x, z: z + 1, hx: 6.4, hz: 4.6, h: 3.6, face: 1, porch: true, lit: false, roof: 0 }, 8); set({ t: 'cabin', x: x - 19, z: z - 6, hx: 4.6, hz: 7, h: 4.6, face: 1, roof: 1 }, 8); set({ t: 'well', x: x + 11, z: z + 8, r: 1.1 }, 3);
    for (let i = 0; i < 9; i++) put({ t: 'furrow', x: x + 4, z: z - 11 - i * 2.4, len: 34, k: i }); for (let i = 0; i < 6; i++) put({ t: 'furrow', x: x - 14, z: z + 12 + i * 2.4, len: 22, k: i + 3 });
    for (const [dx, dz, hx, hz] of [[4, -34, 18, 0.12], [22.6, -22, 0.12, 12], [-15, 27.6, 11, 0.12], [-26.4, 19, 0.12, 8]]) put({ t: 'fence', x: x + dx, z: z + dz, hx, hz }); hold(x, z, 35); }

  /* ---------------- THE TRAPPERS' CAMP ---------------- */
  { const [x, z] = CAMP; put({ t: 'campfire', x, z }); hold(x, z, 34);
    for (const [dx, dz, hx, hz] of [[-15, 11, 3, 4], [13, 14, 3, 4], [17, -2, 4, 3], [-20, -3, 3.4, 4]]) put({ t: 'pavilion', x: x + dx, z: z + dz, hx, hz, h: 3.5 });
    [[-15, -17, 2.4], [-7, -21, 2.4], [2, -22, 2.4], [12, -19, 3.4], [23, -14, 2.4]].forEach(([dx, dz, s], i) => put({ t: 'cage', x: x + dx, z: z + dz, hx: s, hz: s * 0.86, h: s * 1.36, k: i }));
    for (const [dx, dz, hx] of [[-7, 9, 2.4], [6, 8, 2.4], [25, 9, 2]]) put({ t: 'rack', x: x + dx, z: z + dz, hx }); put({ t: 'crates', x: x + 8, z: z - 5, n: 3, yaw: 0 }); put({ t: 'crates', x: x - 9, z: z + 2, n: 2, yaw: 0 }); }

  /* ---------------- THE CUTTING: stumps, trunks on their sides, the machine ---------------- */
  { const [x, z] = CUT.feller; set({ t: 'feller', x, z, sky: true }, 20); hold(x - 20, z + 3, 11); set({ t: 'stump', x: -30, z: -214, r: 8.2, h: 1.9 }, 10);
    for (const [a, b, n] of [[16, -224, 3], [84, -204, 3], [-74, -222, 2]]) for (let i = 0; i < n; i++) set({ t: 'log', x: a, z: b + i * 5, r: 2.2, len: 24, yaw: PI / 2 }, i ? 0 : 13);
    for (let i = 0, n = 0; i < 700 && n < 48; i++){ const r = rr(1.5, 4.6), a = rr(CUT.x0, CUT.x1), b = rr(-237, CUT.z1 - 2); if (!room(a, b, r * 1.35 + 1.4)) continue; set({ t: 'stump', x: a, z: b, r, h: rr(0.9, 2.3) }, r * 1.35 + 1.2); n++; }
    for (let i = 0, n = 0; i < 300 && n < 9; i++){ const r = rr(1.1, 1.8), len = rr(11, 18), a = rr(CUT.x0 + 8, CUT.x1 - 8), b = rr(-232, CUT.z1 - 6); if (!room(a, b, len / 2)) continue; set({ t: 'log', x: a, z: b, r, len, yaw: R() < 0.5 ? 0 : PI / 2 }, len / 2); n++; } }

  /* ---------------- THE GLADE, THE DARK ROOTS ---------------- */
  put({ t: 'saltstone', x: GLADE[0] + 6, z: GLADE[1] - 9, r: 1.6 }); for (let i = 0; i < 16; i++){ const a = rr(0, 2 * PI), d = 34 * Math.sqrt(R()); put({ t: 'flowers', x: GLADE[0] + Math.sin(a) * d, z: GLADE[1] + Math.cos(a) * d, r: 5, n: 26 }); }
  { const [x, z] = ROOTS, arcs = []; for (let i = 0, n = 0; i < 400 && n < 15; i++){ const a = rr(0, 2 * PI), d = 6 + 46 * Math.sqrt(R()), p = { t: 'rootarch', x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, R: rr(6, 13), r: rr(0.9, 1.7), yaw: rr(0, PI), sky: true }, f = [-1, 1].map(s => [p.x + Math.sin(p.yaw) * p.R * s, p.z + Math.cos(p.yaw) * p.R * s]);
      if (f.some(([a, b]) => !room(a, b, p.r * 1.2 + 0.6, 0.6)) || arcs.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 6)) continue; arcs.push(p); put(p); for (const [a, b] of f) hold(a, b, p.r * 1.2 + 0.4); n++; } }

  /* ---------------- THE FOREST ---------------- */
  const spans = [...bridgeLay, ...ropeLay], underRope = (x, z, r) => spans.some(b => offLine([[b.a.x, b.a.z], [b.b.x, b.b.z]], x, z) < r + 3.6), open = (x, z, r) => OPEN.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r) || inCut(x, z, r + 2) || (x > FALL.x - 8 && z > FALL.z0 - 4 && z < FALL.z1 + 4);
  const trees = [], dark = 40;   // (the first of them, close together and old, round the dark roots)
  for (let i = 0; i < 9000 && trees.length < 230; i++){ const deep = i < 700 && trees.length < dark; const big = R() < (deep ? 0.6 : 0.35), r = big ? rr(2.2, 3.4) : rr(1.1, 2), x = deep ? Math.max(-236, ROOTS[0] + rr(-66, 72)) : rr(-236, 236), z = deep ? Math.min(236, ROOTS[1] + rr(-70, 68)) : rr(-236, 236); if (open(x, z, r) || !room(x, z, r * 1.5, 1.4) || underRope(x, z, r) || trees.some(t => Math.hypot(t.x - x, t.z - z) < (t.r + r) * 1.5 + 5.5)) continue; trees.push({ x, z, r, h: rr(24, 32) * r ** 0.75 + 34, s: R() * 1e6 | 0 }); }
  for (const t of trees) hold(t.x, t.z, t.r * 1.5 + 0.3);
  const loose = (n, f) => { for (let i = 0, k = 0; i < n * 14 && k < n; i++) if (f(rr(-234, 234), rr(-234, 234))) k++; };
  loose(26, (x, z) => { const r = rr(0.8, 1.4), len = rr(9, 17); if (open(x, z, 4) || !room(x, z, len / 2)) return false; set({ t: 'log', x, z, r, len, yaw: R() < 0.5 ? 0 : PI / 2, old: true }, len / 2); return true; });
  loose(60, (x, z) => { const r = rr(0.7, 2.2); if (inCut(x, z, 4) || !room(x, z, r)) return false; set({ t: 'boulder', x, z, r }, r); return true; });
  // the low growth: only a picture, so it may stand anywhere but a road, the water and the farm
  const ferns = [], caps = []; for (let i = 0; i < 15000 && ferns.length < 2100; i++){ const x = rr(-236, 236), z = rr(-236, 236), n = Math.sin(x * 0.07 + 2) * Math.sin(z * 0.06) + Math.sin(x * 0.19 + z * 0.13) * 0.5; if (n < 0.05 + R() * 0.3 || onRoad(x, z, 0.6) || onBeat(x, z, 0.2) || wet(x, z, 0.6) || inCut(x, z, 0) || OPEN.some(([a, b, c], j) => j < 4 && Math.hypot(a - x, b - z) < c) || trees.some(t => Math.hypot(t.x - x, t.z - z) < t.r * 1.5)) continue; ferns.push([x, z, rr(0.7, 1.7), R() * 6.28]); }
  for (let i = 0; i < 4000 && caps.length < 230; i++){ const a = rr(0, 2 * PI), d = 62 * Math.sqrt(R()), x = ROOTS[0] + Math.sin(a) * d, z = ROOTS[1] + Math.cos(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > 236 || onRoad(x, z, 0.3) || !room(x, z, 0.1, 0)) continue; caps.push([x, z, rr(0.25, 0.9)]); }
  return { pieces: ctx.pieces, trees, ferns, caps, roads: ROADS.map(([l, w]) => [l, w]), marks: [{ t: 'highroad' }], water: [STREAM.pts] };
}
