// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JAKKU, THE GRAVEYARD OF SHIPS, as a PLAN (data/zones.js ZONES.jakku; the wrecks, the sand and the storm are data/zone-jakku.js). What stands
// where: the pilgrims' end (south), the town in her shadow (north-west of her), the long hold (west), the core (east), the ribs and the crews'
// camp (north-west), the hermits (west), the plateau and its door (north-east), and what is left lying about on the sand between. On the dunes a
// thing's foot is at 0 and the sand goes up and down it. What stands on one of her floors has `deck: true` and `gy`, how high that is.

import { planContext } from './plan-kit.js';
import { FINS, HORN_AT, SLED } from '../../data/jakku-quests.js';
import { CELLS, CORE, DOOR, FLOOR, FOLK, HER, HOLD, RED, RIBS, ROADS, ROPES, SIGHTS, TOWN, WALKER, midX, sandLeast, sandMost } from '../../data/zone-jakku.js';

const distSeg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export function planJakku(Z){
  const ctx = planContext(Z.seed), { R, rr, put } = ctx, held = [], hold = (x, z, r) => held.push([x, z, r]);
  const off = (x, z, r) => held.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c) && Math.max(Math.abs(x), Math.abs(z)) + r < 350 && ROADS.every(([l, w]) => l.every((p, i) => !i || distSeg(x, z, l[i - 1], p) > w + r));
  const set = (p, r) => { put(p); hold(p.x, p.z, r); return p; }, tryset = (p, r) => off(p.x, p.z, r) && set(p, r), deck = (id, u, v, p) => put({ gy: FLOOR[id].y, deck: true, x: midX(FLOOR[id].y) + u, z: HER.z + v, ...p });
  const box = (x0, z0, x1, z1) => { for (let x = x0; x <= x1; x += 6) for (let z = z0; z <= z1; z += 6) hold(x, z, 4.4); };
  for (const s of [...FOLK, ...SIGHTS]) if (!s.y) hold(s.at[0], s.at[1], 2.2); for (const w of Z.waystones){ hold(w.x, w.z, 4); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); } for (const s of Z.life.secrets) hold(s.at[0], s.at[1], 3.4); for (const r of ROPES) hold(...r.foot, 3); hold(Z.spawn[0], Z.spawn[1], 7); hold(Z.speeder[0], Z.speeder[1], 5);
  box(-40, -68, 44, 4); box(HOLD.x - 54, HOLD.z - 20, HOLD.x + 66, HOLD.z + 20); hold(CORE.x, CORE.z, 46); box(RIBS.x - 24, RIBS.z0 - 6, RIBS.x + 24, RIBS.z1 + 38); box(RED.x - 12, RED.z - 26, RED.x + 12, RED.z + 36); box(WALKER[0] - 12, WALKER[1] - 14, WALKER[0] + 12, WALKER[1] + 10); box(-5, 0, 5, 40);

  // the way that the sled goes, kept clear but for a few plates to go round (data/jakku-quests.js)
  SLED.lane.forEach(([x, z], i) => { if (!i) return; const [a, b] = SLED.lane[i - 1], n = Math.ceil(Math.hypot(x - a, z - b) / 6); for (let k = 0; k <= n; k++) hold(a + (x - a) * k / n, b + (z - b) * k / n, SLED.half + 1); }); hold(HORN_AT.x, HORN_AT.z, 2.6); for (const [x, z, yaw] of FINS) put({ t: 'hullfin', x, z, w: 2.6, h: 11, yaw, lean: 0.06, tone: 3 });

  /* ---------------- THE PILGRIMS' END: where you come in ---------------- */
  put({ t: 'pad', x: 22, z: 306, r: 9 }); put({ t: 'shuttle', x: 22, z: 306, yaw: -Math.PI / 2 }); hold(22, 306, 12);
  for (const [x, z, n] of [[-14, 304, 2], [-18, 299, 3], [30, 286, 2], [10, 318, 2]]) tryset({ t: 'crates', x, z, n, yaw: 0 }, 1.9); set({ t: 'campfire', x: -14, z: 286, sit: 4 }, 3); for (const [x, z] of [[-20, 279], [-22, 291]]) set({ t: 'sledhouse', x, z, hx: 2, hz: 1.7, h: 2.7, tone: R() * 9 | 0 }, 3);
  for (let z = 254; z > 40; z -= 23) for (const s of [-1, 1]) if (R() < 0.66) tryset({ t: 'pilgrimstone', x: s * rr(6.4, 7.6), z: z + rr(-4, 4), h: rr(1.6, 2.6) }, 1); for (const [x, z] of [[-50, 265], [-34, 251], [70, 262]]) tryset({ t: 'pilgrimstone', x, z, h: 2.2 }, 1);
  set({ t: 'washbench', x: -60, z: 252, al: true, roof: true }, 2.6); set({ t: 'crates', x: -52.4, z: 247, n: 2, yaw: 0 }, 1.9); set({ t: 'campfire', x: -66, z: 247.6, sit: 3 }, 3);

  /* ---------------- THE SHADE: the town that walks ---------------- */
  const [tx, tz] = TOWN; hold(tx, tz, 7); put({ t: 'campfire', x: tx, z: tz, sit: 6 }); set({ t: 'galley', x: tx - 9, z: tz - 7, al: true, bench: true }, 2.8); set({ t: 'galley', x: tx - 14, z: tz - 3, al: true, bench: true }, 2.8);
  set({ t: 'washbench', x: -60.6, z: -132, al: false, roof: true }, 2.6); set({ t: 'washbench', x: -71, z: -139, al: true, roof: true }, 2.8); set({ t: 'chairpile', x: -57, z: -140, h: 1.7 }, 2.4); set({ t: 'chairpile', x: -52.6, z: -136, h: 1.7 }, 2.2); set({ t: 'winchpost', x: -46, z: -100, h: 6, yaw: 1.2 }, 2);
  for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 9 + ring * 5; i++){ const a = (i + (ring % 2) * 0.5) / (9 + ring * 5) * Math.PI * 2, d = 13 + ring * 8.4, x = tx + Math.sin(a) * d * 1.1 + rr(-1, 1), z = tz + Math.cos(a) * d * 0.92 + rr(-1, 1); if (sandMost(x, z) > 0.3 || x > -36) continue; if (R() < 0.86) tryset({ t: 'sledhouse', x, z, hx: rr(1.9, 2.8), hz: rr(1.6, 2.1), h: rr(2.6, 3.1), tone: R() * 9 | 0 }, 3.2); else tryset({ t: 'crates', x, z, n: 2, yaw: 0 }, 1.9); }

  /* ---------------- AT HER FOOT, AND IN HER ---------------- */
  set({ t: 'campfire', x: 13.6, z: 10.4, sit: 3 }, 3); set({ t: 'winchpost', x: -9, z: 6, h: 7, yaw: 0.4 }, 2); for (const [x, z, n] of [[18, 5, 3], [-13, 10, 2]]) set({ t: 'crates', x, z, n, yaw: 0 }, 1.9); set({ t: 'washbench', x: 16, z: 15, al: true, roof: true }, 2.4);
  for (const [id, u, v, n] of [['stores', -9, 2.4, 3], ['stores', -5, -4, 2], ['stores', 2, 3, 3], ['stores', 14, -5, 2], ['guns', -12, -2, 2], ['guns', 14, 5, 3], ['hangar', -24, -7, 2], ['hangar', -12, 10, 3], ['mess', 24, 2, 2], ['cells', -26, 3, 2], ['heart', -36, 0, 3], ['heart', 22, 13, 2], ['engines', -28, -12, 3], ['engines', 14, -12, 2], ['bunks', 26, -4, 2]]) deck(id, u, v, { t: 'crates', n, yaw: 0 });
  deck('hangar', 18.4, 3.6, { t: 'campfire' }); deck('hangar', 22, 7.4, { t: 'galley', al: true }); deck('hangar', 10, 9, { t: 'chairpile', h: 1.7 }); deck('maps', -26, 3, { t: 'chairpile', h: 1.7 }); deck('top', 20, 10, { t: 'washbench', al: true, roof: true }); deck('top', 28, -13, { t: 'winchpost', h: 6, yaw: 0.6 });

  /* ---------------- THE LONG HOLD, THE CORE ---------------- */
  for (const [x, z, n] of [[-202, 114, 2], [-226, 126, 3], [-238, 118, 2], [-190, 128, 2], [-254, 114, 3]]) put({ t: 'crates', x, z, n, yaw: 0 }); put({ t: 'campfire', x: -216, z: 124.6 }); put({ t: 'washbench', x: -240, z: 127, al: true }); set({ t: 'winchpost', x: -150, z: 128, h: 7, yaw: -1.4 }, 2);
  put({ t: 'campfire', x: CORE.x - 15, z: CORE.z + 11 }); put({ t: 'crates', x: CORE.x - 16, z: CORE.z + 15, n: 2, yaw: 0 }); put({ t: 'washbench', x: CORE.x + 12, z: CORE.z - 13, al: true }); for (const [x, z] of [[236, 104], [176, 26], [186, 98]]) tryset({ t: 'drumreel', x, z, al: R() < 0.5 }, 2.2);

  /* ---------------- THE RIBS: the crews' own ground ---------------- */
  for (const [x, z] of [[-206, -128], [-222, -146], [-207, -176], [-223, -206], [-208, -236], [-222, -262]]) put({ t: 'shelter', x, z, hx: 2.6, hz: 2 }); for (const [x, z] of [[-215, -136], [-216, -190], [-214, -250]]) put({ t: 'campfire', x, z }); for (const [x, z, n] of [[-226, -132, 3], [-203, -152, 2], [-227, -172, 2], [-204, -200, 3], [-227, -230, 3], [-203, -258, 2], [-220, -280, 3]]) put({ t: 'crates', x, z, n, yaw: 0 });
  for (const [x, z] of [[-206, -216], [-224, -158], [-209, -274]]) put({ t: 'cutrig', x, z }); for (const [x, z, y] of [[-186, -140, 1.6], [-243, -200, -1.6], [-188, -250, 1.2]]) set({ t: 'winchpost', x, z, h: 8, yaw: y }, 2); for (let i = 0; i < 10; i++) tryset({ t: 'plateheap', x: rr(-190, -170), z: rr(-290, -110), hx: rr(2, 3.4), hz: rr(1.8, 2.8), h: rr(3, 5), tone: R() * 4 | 0, wreck: true }, 4);

  /* ---------------- THE HERMITS, AND THE DOOR ---------------- */
  for (const [dx, dz, r, y] of [[0, 0, 3.4, 0.9], [-10, 6, 2.6, 1.4], [-13, -6, 2.8, 1.6], [-4, -13, 2.5, 0.4], [9, -14, 2.7, 0], [16, 13, 2.4, -2.4], [-2, 15, 2.6, 2.4]]) set({ t: 'beehive', x: CELLS[0] + dx, z: CELLS[1] + dz, r, yaw: y }, r + 1); set({ t: 'campfire', x: CELLS[0] + 8, z: CELLS[1] + 1, sit: 4 }, 3); for (let i = 0; i < 7; i++) tryset({ t: 'pilgrimstone', x: CELLS[0] + 26 + i * 9, z: CELLS[1] + 6 + Math.sin(i) * 3, h: 2.2 }, 1);
  box(DOOR[0] - 20, DOOR[1] - 16, DOOR[0] + 20, DOOR[1] + 8); put({ t: 'blackdoor', x: DOOR[0], z: DOOR[1] }); for (const [x, z, r, h] of [[222, -318, 12, 34], [306, -322, 13, 42], [318, -276, 9, 24], [206, -290, 8, 21], [330, -236, 8, 26], [252, -336, 10, 28]]) set({ t: 'spire', x, z, r, h }, r + 1); for (const [x, z, n] of [[240, -258, 2], [246, -254, 3]]) set({ t: 'crates', x, z, n, yaw: 0 }, 1.9); set({ t: 'shelter', x: 232, z: -256, hx: 2.6, hz: 2 }, 3.4);

  /* ---------------- THE SAND BETWEEN ---------------- */
  for (const [x, z, r, h] of [[-332, 214, 12, 40], [-318, -330, 14, 46], [336, 156, 12, 38], [338, -96, 10, 32], [-336, -140, 10, 30], [300, 330, 13, 36], [-120, 336, 9, 26], [96, -334, 11, 34], [-60, -330, 9, 28]]) set({ t: 'spire', x, z, r, h }, r + 2);
  for (const [x, z, r] of [[92, 132, 8], [-120, 26, 7], [148, -150, 9], [-128, 196, 6.4], [280, 236, 9], [40, -218, 8]]) set({ t: 'enginebell', x, z, r }, r + 3);
  for (let i = 0; i < 260; i++){ const x = rr(-340, 340), z = rr(-340, 340), m = sandMost(x, z), h = rr(7, 17); if (h < m + 3.4) continue; tryset({ t: 'hullfin', x, z, w: rr(2.6, 6), h, yaw: R() * 6.28, lean: rr(-0.16, 0.16), tone: R() * 30 | 0 }, 15); }
  for (let i = 0; i < 70; i++){ const x = rr(-340, 340), z = rr(-340, 340), r = rr(2, 4.4); if (r < sandMost(x, z) * 0.9 + 0.8 || sandLeast(x, z) > 2.6) continue; tryset({ t: 'rock', x, z, r }, r + 3); }
  return { pieces: ctx.pieces, roads: ROADS, marks: [{ t: 'graves' }], water: [] };
}
