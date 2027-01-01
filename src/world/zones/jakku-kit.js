// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JAKKU'S PIECES (world/zones/jakku-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS, and everything of the
// WRECKS that can be stood on or walked into (data/zone-jakku.js), so what you walk on and what you see are one list. The painted look of the
// pieces is zones/jakku-look.js; the wrecks, the sand and the storm are zones/jakku-sets.js.

import { box, col } from './zone-kit.js';
import { BELLS, BRIDGE, CORE, FLIGHTS, FLOOR, FLOORS, HALF, HER, HOLD, OPEN, RED, RIBS, THICK, WALKWAY, WALKER, deep, holesIn, landY, midX, wide } from '../../data/zone-jakku.js';

const PI = Math.PI;
/* a rectangle [x0, z0, x1, z1] less whatever is cut in it, as rectangles { x, z, hx, hz } */
export function less([X0, Z0, X1, Z1], holes){
  const zs = [...new Set([Z0, Z1, ...holes.flatMap(h => [h[1], h[3]])])].filter(z => z >= Z0 && z <= Z1).sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < zs.length; i++){ const a = zs[i], b = zs[i + 1]; if (b - a < 0.05) continue; let runs = [[X0, X1]];
    for (const [x0, z0, x1, z1] of holes) if (z0 < b - 0.01 && z1 > a + 0.01) runs = runs.flatMap(([l, r]) => x1 <= l || x0 >= r ? [[l, r]] : [[l, x0], [x1, r]].filter(([p, q]) => q - p > 0.1));
    for (const [l, r] of runs) out.push({ x: (l + r) / 2, z: (a + b) / 2, hx: (r - l) / 2, hz: (b - a) / 2 }); }
  return out;
}
/* her floors as pieces: { f, x, z, hx, hz } */
export const floorLay = FLOORS.filter(f => f.y > 0).flatMap(f => f.walk ? WALKWAY.map(([a, b, c, d]) => ({ f, x: midX(f.y) + (a + c) / 2, z: HER.z + (b + d) / 2, hx: (c - a) / 2, hz: (d - b) / 2 })) :
  less([midX(f.y) - wide(f.y) + 0.4, HER.z - deep(f.y) + 0.4, midX(f.y) + wide(f.y) - 0.4, HER.z + deep(f.y) - 0.4], holesIn(f)).map(r => ({ f, ...r })));
/* a flight as steps: { x, z, hx, hz, y } */
export const RISE = 0.44;
export const stepsOf = (s) => { const n = Math.round((s.yb - s.ya) / RISE), dx = (s.x1 - s.x0) / n, dz = (s.z1 - s.z0) / n, al = Math.abs(s.x1 - s.x0) > Math.abs(s.z1 - s.z0); return Array.from({ length: n }, (_, i) => ({ al, x: s.x0 + dx * (i + 0.5), z: s.z0 + dz * (i + 0.5), hx: al ? Math.abs(dx) / 2 + 0.02 : s.w, hz: al ? s.w : Math.abs(dz) / 2 + 0.02, y: s.ya + (s.yb - s.ya) * (i + 1) / n })); };
/* HER SIDES in bands no higher than BAND, less what is open: { side, x, z, hx, hz, y0, y1, a, b } */
const BAND = 7.2;
export const WALL = 0.9;
export const bandsY = (() => { const c = new Set([0, HER.top, ...FLOORS.map(f => f.y), ...OPEN.flatMap(o => [o[1], o[2]])]), ys = [...c].sort((a, b) => a - b), out = []; for (let i = 0; i + 1 < ys.length; i++){ const h = ys[i + 1] - ys[i]; if (h < 0.1) continue; const n = Math.ceil(h / BAND); for (let k = 0; k < n; k++) out.push([ys[i] + h * k / n, ys[i] + h * (k + 1) / n]); } return out; })();
export const wallLay = bandsY.flatMap(([y0, y1]) => { const m = (y0 + y1) / 2, w = wide(m), d = deep(m), cx = midX(m), out = [];
  for (const s of ['s', 'n', 'e', 'w']){ const al = s === 's' || s === 'n', L = al ? w : d; let runs = [[-L, L]]; for (const o of OPEN) if (o[0] === s && o[1] < m && o[2] > m) runs = runs.flatMap(([l, r]) => [[l, o[3]], [o[4], r]].filter(([p, q]) => q - p > 0.1));
    for (const [a, b] of runs) out.push(al ? { side: s, a, b, x: cx + (a + b) / 2, z: HER.z + (s === 's' ? 1 : -1) * (d - WALL / 2), hx: (b - a) / 2, hz: WALL / 2, y0, y1 } : { side: s, a, b, x: cx + (s === 'e' ? 1 : -1) * (w - WALL / 2), z: HER.z + (a + b) / 2, hx: WALL / 2, hz: (b - a) / 2, y0, y1 }); }
  return out; });
/* THE WALLS ACROSS HER, inside, with doors in them: [floor, along x?, at, from, to, the doors' middles, half a door] (u, v) */
export const INNER = [
  ['stores', false, 8.4, -11, 11, [3.4], 1.7], ['guns', false, -4, -12, 12, [-6], 1.8], ['bunks', false, -14.6, -13, -4.5, [-8.4], 1.8], ['bunks', false, 14.6, -13, -4.5, [-8.4], 1.8], ['mess', false, 15.6, -14, -4.5, [-9], 1.8], ['cells', true, 1.4, 14.8, 34, [18, 30], 1.5], ['cells', false, -15.4, -14.6, -4.5, [-9.6], 2],
  ['maps', false, -16, -15.4, -4.5, [-9.6], 1.8], ['maps', false, 17, -15.4, -4.5, [-9.6], 1.8], ['sick', false, 15.4, -16, -4.5, [-9.4], 1.8], ['sick', false, -15.4, -16, -4.5, [-9.4], 1.8], ['engines', false, -14, -18, 3, [-11], 2.2], ['engines', false, 26, -18, 18, [0], 2.4],
];
const NEXT = Object.fromEntries(FLOORS.map((f, i) => [f.id, FLOORS.slice(i + 1).find(q => !q.walk)]));
export const roofOf = (id) => NEXT[id] ? NEXT[id].y - THICK : 200;
export const innerLay = INNER.flatMap(([id, al, at, from, to, doors, h]) => { const f = FLOOR[id], e = [from, ...doors.flatMap(d => [d - h, d + h]), to], y1 = roofOf(id), cx = midX(f.y), out = []; for (let i = 0; i < e.length; i += 2){ const a = e[i], b = e[i + 1], c = (a + b) / 2; if (b - a > 0.2) out.push(al ? { al, x: cx + c, z: HER.z + at, hx: (b - a) / 2, hz: 0.24, y0: f.y, y1 } : { al, x: cx + at, z: HER.z + c, hx: 0.24, hz: (b - a) / 2, y0: f.y, y1 }); }
  for (const d of doors) out.push(al ? { al, over: 1, x: cx + d, z: HER.z + at, hx: h, hz: 0.24, y0: f.y + 4, y1 } : { al, over: 1, x: cx + at, z: HER.z + d, hx: 0.24, hz: h, y0: f.y + 4, y1 }); return out; });
/* the neck and the room of her bridge, in the world: the floor's rectangles and the walls */
const BX = midX(BRIDGE.y), R0 = HER.z + BRIDGE.room[1], R1 = HER.z + BRIDGE.room[2], RW = BRIDGE.room[0], NW = BRIDGE.neck[0], BY = BRIDGE.y;
export const bridgeLay = { x: BX, z0: R0 + 3, z1: R1, w: RW, neck: { x: BX, z: (HER.z + deep(BY) - 1.2 + R0 + 3) / 2, hx: NW, hz: (R0 + 4.2 - HER.z - deep(BY)) / 2 } };
/* the round hall's wall as posts, and the walk round it */
export const coreRing = Array.from({ length: 28 }, (_, i) => i / 28 * PI * 2).filter(a => CORE.doors.every(d => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))) > 0.27)).map(a => ({ a, x: CORE.x + Math.sin(a) * 30, z: CORE.z + Math.cos(a) * 30 }));
export const ringLay = (() => { const { ring: g } = CORE, n = 26, out = []; for (let i = 0; i < n; i++){ const a = g.from + (g.to - g.from) * (i + 0.5) / n, r = (g.r0 + g.r1) / 2; out.push({ a, x: CORE.x + Math.sin(a) * r, z: CORE.z + Math.cos(a) * r }); } return out; })();
export const RING_R = (CORE.ring.r1 - CORE.ring.r0) / 2 + 0.2;
/* THE LOOSE FLIGHTS of the other wrecks */
export const EXTRA = [
  { w: 1.6, ya: 0, yb: HOLD.gallery.y, x0: HOLD.gallery.x1 + 9, z0: HOLD.z - HOLD.hz + 3, x1: HOLD.gallery.x1 - 0.2, z1: HOLD.z - HOLD.hz + 3 },
  { w: 1.8, ya: 0, yb: CORE.ring.y, x0: CORE.x - 3.4, z0: CORE.z + 20.6, x1: CORE.x + 11.7, z1: CORE.z + 16 },
  { w: 1.6, ya: 0, yb: RIBS.h, x0: RIBS.x, z0: RIBS.z1 + 34, x1: RIBS.x, z1: RIBS.z1 },
];

export function jakkuSolids(){
  const out = [{ mound: true, climbable: true, land: landY, x: 0, z: 0, a: HALF, b: HALF, r: HALF * 1.42, cos: 1, sin: 0, base: 0, h: 14 }], B = (x, z, hx, hz, y0, h, o) => out.push({ x, z, hx, hz, box: true, y0, h, matter: 'metal', ...o });
  // ---- the Steadfast ----
  for (const p of floorLay) B(p.x, p.z, p.hx, p.hz, p.f.y - THICK, p.f.y); for (const s of [...FLIGHTS, ...EXTRA]) for (const q of stepsOf(s)) q.y < 1.3 ? B(q.x, q.z, q.hx, q.hz, undefined, q.y, { climbable: q.y < 0.5 }) : B(q.x, q.z, q.hx, q.hz, q.y - 0.7, q.y);
  for (const w of wallLay) B(w.x, w.z, w.hx, w.hz, w.y0 || undefined, w.y1); for (const w of innerLay) B(w.x, w.z, w.hx, w.hz, w.y0, w.y1);
  // the thin edges of her, down either side, and what her nose went through
  for (const [y0, y1] of bandsY){ const m = (y0 + y1) / 2, e = 2 + 7 * m / HER.top; for (const s of [-1, 1]) if (!OPEN.some(o => o[0] === (s > 0 ? 'e' : 'w') && o[1] < m && o[2] > m)) B(midX(m) + s * (wide(m) + e / 2), HER.z, e / 2, 3.4, y0 || undefined, y1); }
  out.push({ x: midX(140), z: HER.z, r: 6.4, y0: 132.6, h: 146, matter: 'metal' }); for (const s of [-1, 1]) B(midX(140) + s * 9, HER.z, 4, 1.4, 138, 141);
  for (const [u, v, r, h] of BELLS) out.push({ x: midX(HER.top) + u, z: HER.z + v, r, h: HER.top + h, y0: HER.top, matter: 'metal' });
  { const y = HER.top, w = wide(y), d = deep(y), cx = midX(y); for (const s of [-1, 1]){ B(cx + s * (w - 0.5), HER.z, 0.5, d, y, y + 1.1); if (s < 0) B(cx, HER.z - d + 0.5, w, 0.5, y, y + 1.1); else for (const [a, b] of [[-w, 1], [7, w]]) B(cx + (a + b) / 2, HER.z + d - 0.5, (b - a) / 2, 0.5, y, y + 1.1); } }
  // her bridge, and its neck
  const L = bridgeLay, Y = BRIDGE.y, H = Y + BRIDGE.h, hz = (L.z1 - L.z0) / 2, mz = (L.z0 + L.z1) / 2, t = 0.4; B(L.x, mz, L.w, hz, Y - 0.8, Y); B(L.neck.x, L.neck.z, L.neck.hx, L.neck.hz, Y - 0.8, Y); B(L.neck.x, L.neck.z, L.neck.hx + t, L.neck.hz, Y + 5, Y + 6); for (const s of [-1, 1]) B(L.x + s * (L.neck.hx + t), L.neck.z, t, L.neck.hz, Y - 0.8, Y + 5);
  for (const s of [-1, 1]){ B(L.x + s * (L.w - t), mz, t, hz, Y, H); B(L.x + s * (L.w + L.neck.hx) / 2, L.z0 + t, (L.w - L.neck.hx) / 2, t, Y, H); } B(L.x, L.z1 - t, L.w, t, Y, H); B(L.x, mz, L.w, hz, H, H + 1); B(L.x, L.z0 + t, L.neck.hx, t, Y + 5, H);
  // ---- the long hold ----
  { const { x, z, hx, hz, h, mouth: m, side: [a, b], gallery: g } = HOLD, d = 0.8; B(x, z, hx, hz, h, h + 1.6); B(x, z - hz + d, hx, d, undefined, h); B(x - hx + d, z, d, hz, undefined, h); for (const [p, q] of [[x - hx, a], [b, x + hx]]) B((p + q) / 2, z + hz - d, (q - p) / 2, d, undefined, h); B((a + b) / 2, z + hz - d, (b - a) / 2, d, 4.4, h);
    for (const s of [-1, 1]) B(x + hx - d, z + s * (hz + m) / 2, d, (hz - m) / 2, undefined, h); B(x + hx - d, z, d, m, 6.2, h); B((g.x0 + g.x1) / 2, z - hz + 1.6 + g.d / 2, (g.x1 - g.x0) / 2, g.d / 2, g.y - 0.4, g.y); for (let q = g.x0 + 4; q < g.x1; q += 16) B(q, z - hz + 1.6 + g.d - 0.3, 0.3, 0.3, undefined, g.y);
    for (const q of [-30, -6, 18]) for (const s of [-1, 1]) B(x + q, z + s * 9.6 + 1.2, 0.6, s < 0 ? 1.8 : 2.4, undefined, h); }
  // ---- the core ----
  { const c = CORE; for (const p of coreRing) out.push({ x: p.x, z: p.z, r: 6.1, h: c.h, matter: 'metal' }); for (const d of c.doors){ const s = Math.sin(d), k = Math.cos(d), al = Math.abs(s) > 0.5; for (const q of [-1, 1]) for (const r of [24.8, 28.4, 32, 35]) out.push({ x: c.x + s * r + k * q * (c.door + 1.9), z: c.z + k * r - s * q * (c.door + 1.9), r: 1.9, h: c.h, matter: 'metal' }); B(c.x + s * 30, c.z + k * 30, al ? 6.2 : c.door, al ? c.door : 6.2, 4.8, c.h); }
    out.push({ x: c.x, z: c.z, r: 3.2, h: c.h, matter: 'metal' }); for (const [y, r] of [[c.h, 32], [c.h + 5, 28], [c.h + 9.6, 21], [c.h + 13, 13]]) for (let i = 0; i < 12; i++){ const a = i / 12 * PI * 2, k = Math.max(r * 0.36, (r - 7) / 2); if (y === c.h || r > 14) out.push({ x: c.x + Math.sin(a) * (7 + (r - 7) / 2), z: c.z + Math.cos(a) * (7 + (r - 7) / 2), r: Math.min(k, (r - 7) / 2), y0: y - 0.2, h: y + (y === c.h ? 5 : 4.4), matter: 'metal' }); }
    for (const p of ringLay) out.push({ x: p.x, z: p.z, r: RING_R, y0: c.ring.y - 0.5, h: c.ring.y, matter: 'metal' }); }
  // ---- the ribs ----
  { const r = RIBS, l = (r.z1 - r.z0) / 2, mz = (r.z0 + r.z1) / 2; B(r.x, mz, r.spine, l, r.h - 1.2, r.h); for (let i = 0; i < r.n; i++){ const z = r.z0 + 4 + i * (r.z1 - r.z0 - 8) / (r.n - 1); for (const s of [-1, 1]){ B(r.x + s * r.w, z, 1, 0.8, undefined, 12); B(r.x + s * (r.w - 2.4), z, 2, 0.7, 11, 17); } } }
  // ---- the one under the sand ----
  { const { x, z, hx, hz, h, mouth: m } = RED, d = 0.5, n = out.length; for (const s of [-1, 1]){ B(x + s * (hx - d), z, d, hz, undefined, h); B(x + s * (hx + m) / 2, z + hz - d, (hx - m) / 2, d, undefined, h); } B(x, z - hz + d, hx, d, undefined, h); B(x, z + hz - d, m, d, 3.4, h); B(x, z, hx, hz, h - 0.6, h); for (const s of out.slice(n)) s.buried = true; }   // (off the map while the sand is over it)
  // ---- the walker on her side, with somebody's kitchen in it ----
  { const [x, z] = WALKER; B(x, z - 3, 8.6, 0.5, undefined, 5.4); for (const s of [-1, 1]) B(x + s * 8.1, z, 0.5, 3.4, undefined, 5.4); for (const [a, b] of [[-8.6, -1.6], [1.6, 8.6]]) B(x + (a + b) / 2, z + 3, (b - a) / 2, 0.5, undefined, 5.4); B(x, z, 8.6, 3.5, 4.6, 5.4); }
  return out;
}

export const JAKKU_KINDS = {
  hullfin: {   // a plate of somebody's hull, on its edge in the sand, as tall as a house
    solids(p, out){ const s = Math.abs(Math.sin(p.yaw)), k = Math.abs(Math.cos(p.yaw)); box(out, p.x, p.z, p.w * k + 0.5 * s, p.w * s + 0.5 * k, p.h * 0.8); }, mesh(p, K){ const s = Math.abs(Math.sin(p.yaw)), k = Math.abs(Math.cos(p.yaw)); K.box(p.x, 0, p.z, p.w * k + 0.5 * s, p.h * 0.8, p.w * s + 0.5 * k, K.M.hull); },
  },
  sledhouse: {   // a house on runners: four poles, a wall or two of somebody's wing, a roof, and handles
    solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.cloth[p.tone % 4]); },
  },
  beehive: { solids(p, out){ col(out, p.x, p.z, p.r, p.r * 1.3); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r, p.r * 1.3, K.M.stone[0], 12, p.r * 0.3); } },   // a hermit's cell
  pilgrimstone: { solids(p, out){ col(out, p.x, p.z, 0.7, p.h, { thin: true }); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.6, p.h, K.M.stoneD, 7); } },   // a pilgrims' marker
  chairpile: { solids(p, out){ box(out, p.x, p.z, 1.6, 1.2, 1.7); }, mesh(p, K){ K.box(p.x, 0, p.z, 1.6, 1.7, 1.2, K.M.metal); } },
  washbench: { solids(p, out){ const [hx, hz] = p.al ? [2.2, 0.7] : [0.7, 2.2]; box(out, p.x, p.z, hx, hz, 1); }, mesh(p, K){ const [hx, hz] = p.al ? [2.2, 0.7] : [0.7, 2.2]; K.box(p.x, 0, p.z, hx, 1, hz, K.M.wood); } },
  winchpost: { solids(p, out){ col(out, p.x, p.z, 0.5, p.h, { thin: true }); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.4, p.h, K.M.metal, 7); } },
  blackdoor: {   // …and the rock it is in
    solids(p, out){ box(out, p.x, p.z - 6, 19, 8, 21); for (const s of [-1, 1]) box(out, p.x + s * 13, p.z + 3.4, 6, 3, 17); }, mesh(p, K){ K.box(p.x, 0, p.z - 6, 19, 21, 8, K.M.rock); for (const s of [-1, 1]) K.box(p.x + s * 13, 0, p.z + 3.4, 6, 17, 3, K.M.rock); },
  },
};
