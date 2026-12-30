// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TESSARIL, THE WELL, as a PLAN (data/zones.js ZONES.tessaril; the steps, the ramps, the walks and the tower are data/zone-tessaril.js):
//   · up on the rim, going round from where you land: the visitors' dock and the gate, the families who wait (south-west), the numbered stones
//     (west), the fallen corner (north-west), the old pens (north), the landing deck (north-east), the sea pumps (east), the heap (south-east);
//   · on the steps: BLINDS, set so that from any one of them the next is a run you can make while the lamp is looking the other way, and
//     whatever else a prison leaves out in the rain.
// Every piece stands on its own ground: `gy` is how high that is (world/zone-stream.js).

import { planContext } from './plan-kit.js';
import { BEATS, DECK, DOCK, FOLK, GRAVES, HEAP, MARCH, PENS, PUMPS, RAMP, SHELTERS, SIDES, SIGHTS, STONES, TOWER, WAITING, landY, levelAt, liftLay, rampLay, sideAt, slideK } from '../../data/zone-tessaril.js';

const toLine = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

export function planTessaril(Z){
  const ctx = planContext(Z.seed), { R, rr } = ctx, held = [];   // held: [x, z, r] nothing loose stands on
  const put = (p) => ctx.put({ gy: landY(p.x, p.z), ...p }), hold = (x, z, r) => held.push([x, z, r]), set = (p, r) => { put(p); hold(p.x, p.z, r); return p; };
  const off = (x, z, r) => held.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c);
  const onRamp = (x, z, r) => rampLay.some(q => toLine(x, z, q.foot, q.head) < RAMP.w + r + 1.4), onBeat = (x, z, r) => BEATS.some(b => toLine(x, z, ...b.path) < 1.7 + r);
  // the same floor under the whole of it, and off every ramp, round, lift, person and place
  const level = (x, z, r) => { const i = levelAt(x, z); return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => levelAt(x + a, z + b) === i); };
  const room = (x, z, r) => Math.max(Math.abs(x), Math.abs(z)) < 236 - r && level(x, z, r + 1.6) && off(x, z, r) && !onRamp(x, z, r) && !onBeat(x, z, r);

  for (const l of liftLay){ hold(...l.foot, 3.4); if (!l.tower) hold(...l.top, 3.4); }
  for (const s of [...SIGHTS, ...FOLK]) if (!s.y) hold(s.at[0], s.at[1], 3.2);
  for (const r of rampLay){ hold(...r.foot, 6); hold(...r.head, 6); }
  for (const w of Z.waystones){ hold(w.x, w.z, 4.6); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); }
  for (const s of Z.life.secrets) hold(s.at[0], s.at[1], 3.6);
  { const p = MARCH.pts; for (let i = 0; i < p.length; i++){ const [a, b] = p[i], [c, d] = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(c - a, d - b) / 3); for (let k = 0; k < n; k++) hold(a + (c - a) * k / n, b + (d - b) * k / n, 1.8); } }

  /* ---------------- THE DOCK, and the gate that visitors do not go through ---------------- */
  { const [x, z] = DOCK; put({ t: 'pad', x, z: z + 3, r: 10 }); put({ t: 'shuttle', x, z: z + 8, yaw: 0 }); hold(x, z + 3, 13); for (const s of [-1, 1]){ set({ t: 'lampmast', x: x + s * 14, z: z + 8, h: 9, lit: true }, 2); set({ t: 'crates', x: x + s * 17, z: z - 2, n: 2, yaw: 0 }, 2.4); }
    put({ t: 'arch', x: 0, z: 193, span: 5.4, h: 7.2, alongX: true }); for (const s of [-1, 1]) set({ t: 'slab', x: s * 21, z: 193, hx: 13.6, hz: 0.7, h: 4.4 }, 0); for (let i = -4; i <= 4; i++) if (i) hold(i * 8, 193, 5);
    set({ t: 'bunker', x: -26, z: 200, hx: 4.4, hz: 3.4, h: 4.2, door: 's', hatch: true }, 6); hold(-26, 206, 4); }

  /* ---------------- THE WAITING ---------------- */
  { const [x, z] = WAITING; for (const [a, b, hx, hz] of SHELTERS) set({ t: 'shelter', x: a, z: b, hx, hz }, Math.max(hx, hz) + 1); set({ t: 'campfire', x, z: z - 1 }, 3.4); set({ t: 'campfire', x: x + 26, z: z + 6 }, 2.6); set({ t: 'well', x: x - 14, z: z + 1, r: 1 }, 2.6); for (const [a, b] of [[8, 7], [-22, -14]]) set({ t: 'crates', x: x + a, z: z + b, n: 2, yaw: 0 }, 2); hold(x, z, 24); }

  /* ---------------- THE NUMBERED STONES ---------------- */
  { const [x, z] = STONES, { rows, cols, dx, dz } = GRAVES; for (let i = 0; i < cols; i++){ const b = z - 27 + i * dz * 1.2; if (Math.abs(b - z) < 3) continue; put({ t: 'grave', x, z: b, n: rows, dx }); } hold(x, z, 34); set({ t: 'slab', x: x + 22, z: z - 30, hx: 0.6, hz: 6, h: 2.2 }, 0); set({ t: 'slab', x: x + 22, z: z + 30, hx: 0.6, hz: 6, h: 2.2 }, 0); }

  /* ---------------- THE OLD PENS: the wall you came through once, and what was behind it ---------------- */
  { const [x, z] = PENS; for (const s of [-1, 1]) set({ t: 'slab', x: x + s * 27, z: z + 14, hx: 18, hz: 0.9, h: 11, stripe: true }, 0); for (let i = -5; i <= 5; i++) hold(x + i * 9, z + 14, 5);
    for (const [a, b, h] of [[-34, -14, 21], [34, -14, 21], [-15, -25, 17]]) set({ t: 'cells', x: x + a, z: z + b, hx: 5, hz: 5, h, sky: true }, 7.5); hold(x, z - 18, 11); for (const [a, b] of [[-12, 2], [14, 0], [22, -26]]) set({ t: 'crates', x: x + a, z: z + b, n: 2, yaw: 0 }, 2.2); hold(x, z + 6, 8); }

  /* ---------------- THE LANDING DECK: where the pods come in ---------------- */
  { const [x, z] = DECK; put({ t: 'pad', x: x + 18, z: z - 18, r: 13 }); hold(x + 18, z - 18, 14); [[-26, 20], [-26, 6], [-14, 22], [18, 14], [30, 14]].forEach(([a, b], i) => set({ t: 'pod', x: x + a, z: z + b, hx: 2.6, hz: 4.6, k: i }, 5.4)); set({ t: 'gantry', x: x + 2, z: z - 34, h: 24, sky: true }, 3.4); set({ t: 'gantry', x: x + 38, z: z + 2, h: 20, sky: true, turn: 2.2 }, 3.4);
    set({ t: 'bunker', x: x - 22, z: z - 30, hx: 8, hz: 4.6, h: 5, door: 's', lit: true, top: [3, 0, 3, 2.6, 3.4] }, 9.4); for (const [a, b] of [[2, 8], [-8, -14]]) set({ t: 'crates', x: x + a, z: z + b, n: 3, yaw: 0 }, 2.4); }

  /* ---------------- THE SEA PUMPS ---------------- */
  { const [x, z] = PUMPS; set({ t: 'bunker', x: x + 16, z: z - 14, hx: 9, hz: 11, h: 9, door: 'w', lit: true, top: [0, -4, 5, 4, 5] }, 14); set({ t: 'bunker', x: x + 16, z: z + 24, hx: 9, hz: 8, h: 7, door: 'w', lit: true }, 12); for (const b of [-22, -4, 18]) set({ t: 'wheel', x: x - 4, z: z + b, r: 3.4 }, 4.4);
    for (const b of [-32, 6, 36]) set({ t: 'pipe', x: x - 18, z: z + b, r: 0.9, len: 34, al: true }, 0); for (const b of [-32, 6, 36]) for (let i = -4; i <= 4; i++) hold(x - 18 + i * 4, z + b, 1.6); set({ t: 'vat', x: x + 2, z: z + 34, r: 4, h: 7 }, 5); set({ t: 'vat', x: x - 10, z: z + 46, r: 3.2, h: 6 }, 4.2); }

  /* ---------------- WHERE THE PARCELS GO ---------------- */
  { const [x, z] = HEAP; for (const [a, b, r] of [[0, 4, 4.6], [-7, 0, 3], [6, -3, 3.4], [-4, 9, 3]]) set({ t: 'heap', x: x + a, z: z + b, r }, r + 0.6); set({ t: 'slab', x: x - 2, z: z + 13, hx: 12, hz: 0.6, h: 2.6 }, 0); hold(x, z, 14); }

  /* ---------------- THE KITCHEN, and the office by the yard ---------------- */
  set({ t: 'bunker', x: 153, z: -40, hx: 6, hz: 8, h: 5.4, door: 'w', lit: true, chimney: true, top: [1.4, 4, 3, 2.4, 1.6] }, 10); set({ t: 'tank', x: 153, z: -56, r: 2.6, y: 4.2, h: 3.4 }, 3.4); set({ t: 'crates', x: 142, z: -56, n: 3, yaw: 0 }, 2.4);
  set({ t: 'bunker', x: 66, z: 108, hx: 4.4, hz: 3.6, h: 4, door: 'w', lit: true }, 6); for (const [x, z] of [[-60, 99], [30, 98]]) set({ t: 'lampmast', x, z, h: 7, lit: true }, 2);

  /* ---------------- ROUND THE TOWER: the black water, and three ways over it ---------------- */
  hold(0, 0, TOWER.base + 2); for (const [x, z] of [[-27, -27], [27, -25], [26, 28]]) set({ t: 'tank', x, z, r: 2.6, y: 5, h: 4 }, 3.4); for (const [x, z] of [[-34, 4], [34, 6], [10, -33], [-8, 33]]) set({ t: 'blind', x, z, hx: Math.abs(x) > 30 ? 0.6 : 3.2, hz: Math.abs(x) > 30 ? 3.2 : 0.6, h: 3 }, 4);

  /* ---------------- THE FALLEN CORNER ---------------- */
  { const bits = []; for (let i = 0; i < 900 && bits.length < 34; i++){ const u = rr(100, 206), v = rr(-34, 34), x = -u + (v < 0 ? 0 : v), z = -u + (v < 0 ? -v : 0); if (slideK(x, z) < 0.25 && !(u > 196)) continue; const big = bits.length < 12, r = big ? rr(2.4, 3.8) : rr(0.8, 2); if (!off(x, z, r + (big ? 2 : 0.8)) || onBeat(x, z, r)) continue;
      const k = R(); set(big ? k < 0.55 ? { t: 'slab', x, z, hx: k < 0.28 ? r : 0.8, hz: k < 0.28 ? 0.8 : r, h: rr(2, 4.4), fell: true } : { t: 'rock', x, z, r } : { t: 'rock', x, z, r }, r + 0.4); bits.push(1); }
    put({ t: 'campfire', x: -157, z: -149 }); }

  /* ---------------- THE STEPS: blinds, a run apart, and what is left out in the rain ---------------- */
  for (const [i, u, gap] of [[1, 57, 21], [2, 97, 24], [3, 137, 25], [3, 152, 34]]) for (const s of ['s', 'e', 'n', 'w']) for (let t = -u + gap / 2; t < u; t += gap){
    for (let k = 0; k < 10; k++){ const [x, z] = sideAt(s, u + rr(-6, 6) * (k ? 1 : 0.4), t + rr(-5, 5)), l = rr(2.8, 4.4), al = !SIDES[s][0]; if (levelAt(x, z) !== i || !room(x, z, l) || slideK(x, z) > 0) continue; const q = R();
      if (q < 0.6) set({ t: 'blind', x, z, hx: al ? l : 0.55, hz: al ? 0.55 : l, h: rr(2.7, 3.5) }, l + 0.6); else if (q < 0.76) set({ t: 'vat', x, z, r: rr(1.8, 2.6), h: rr(3, 4.6) }, 3); else if (q < 0.9) set({ t: 'bunker', x, z, hx: rr(2.4, 3), hz: rr(2.4, 3), h: rr(2.8, 3.6), door: 'nsew'['snwe'.indexOf(s)], lit: R() < 0.6 }, 4); else set({ t: 'pod', x, z, hx: al ? 4.2 : 2.4, hz: al ? 2.4 : 4.2, k: R() * 5 | 0 }, 5); break; } }
  /* …and up on the rim, rock and more of the same */
  for (let i = 0, n = 0; i < 4000 && n < 44; i++){ const x = rr(-232, 232), z = rr(-232, 232), r = rr(1.2, 3.2); if (levelAt(x, z) < 4 || !room(x, z, r) || slideK(x, z) > 0 || (z > 188 && x < 60 && x > -170)) continue; const q = R(); set(q < 0.62 ? { t: 'rock', x, z, r } : { t: 'blind', x, z, hx: q < 0.8 ? 3.6 : 0.55, hz: q < 0.8 ? 0.55 : 3.6, h: 3 }, r + 0.8); n++; }
  for (let i = 0, n = 0; i < 1500 && n < 26; i++){ const x = rr(-160, 160), z = rr(-160, 160); if (levelAt(x, z) < 1 || slideK(x, z) > 0 || !room(x, z, 1.4)) continue; set({ t: 'crates', x, z, n: 1 + (R() * 3 | 0), yaw: 0 }, 2); n++; }

  return { pieces: ctx.pieces, roads: [], marks: [{ t: 'thewell' }], water: [] };
}
