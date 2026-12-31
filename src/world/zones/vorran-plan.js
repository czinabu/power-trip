// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VORRAN, THE SHIPYARD, as a PLAN (data/zones.js ZONES.vorran; the ship, the staging, the cranes and the lifts are data/zone-vorran.js). What
// stands where, going round from where you land: the freight apron (south), the Row (south-west), the plate yard (west), the slip under her
// (middle), the breaking ground (south-east), the melt shop (east), the garrison block (north-west) and the sea quay (north). What stands on
// one of her decks has `deck: true` and `gy`, how high that is.

import { planContext } from './plan-kit.js';
import { BELL, CAGES, CRANES, CUT, DECK, FOLK, FORGE, LIFTS, OLD, ROADS, SIGHTS, TOWER, pickOf } from '../../data/zone-vorran.js';

const distSeg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export function planVorran(Z){
  const ctx = planContext(Z.seed), { R, rr, put } = ctx, held = [], hold = (x, z, r) => held.push([x, z, r]);
  const off = (x, z, r) => held.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c) && Math.max(Math.abs(x), Math.abs(z)) + r < 236 && ROADS.every(([l, w]) => l.every((p, i) => !i || distSeg(x, z, l[i - 1], p) > w + r)) && !(Math.abs(x) < 72 + r && z > -192 - r && z < 62 + r);
  const set = (p, r) => { put(p); hold(p.x, p.z, r); return p; }, tryset = (p, r) => off(p.x, p.z, r) && set(p, r), deck = (id, p) => put({ gy: DECK[id].y, deck: true, ...p, ...(p.z < CUT ? { own: 'bow' } : null) });   // (own: drawn with the front of her, and it goes where she goes)
  for (const s of [...FOLK, ...SIGHTS]) if (!s.y) hold(s.at[0], s.at[1], 2); for (const c of LIFTS) hold(...pickOf(c), 6.4); for (const c of CRANES) hold(c.x, c.z, 5.6); for (const c of CAGES) if (!c.y0) hold(...c.foot, 3);
  for (const w of Z.waystones){ hold(w.x, w.z, 4); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); } for (const s of Z.life.secrets) hold(s.at[0], s.at[1], 3.4); hold(Z.spawn[0], Z.spawn[1], 7);
  const box = (x0, z0, x1, z1) => { for (let x = x0; x <= x1; x += 4) for (let z = z0; z <= z1; z += 4) hold(x, z, 2.6); }; box(OLD.x - 15, OLD.z - 32, OLD.x + 15, OLD.z + 48); box(TOWER.x0, TOWER.z0, TOWER.x1, TOWER.z1);
  const tin = (x, z, along, n = 1 + (R() * 3 | 0)) => tryset({ t: 'tin', x, z, al: along, n, tone: R() * 5 | 0 }, along ? 3.3 : 3.3), lamp = (x, z, h = 13, face = 0) => tryset({ t: 'sodium', x, z, h, yaw: face }, 1);

  /* ---------------- THE FREIGHT APRON: where you come in ---------------- */
  put({ t: 'pad', x: 27, z: 136, r: 9 }); put({ t: 'shuttle', x: 27, z: 136, yaw: -Math.PI / 2 }); hold(27, 136, 12);
  for (const [x, z] of [[-14, 178], [14, 164], [-13, 222], [44, 190], [-46, 176], [-15, 104], [15, 92]]) lamp(x, z);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++){ tin(-76 + i * 7.4 - (j % 2) * 1.2, 226 - j * 5.4, true); if (j < 3) tin(44 + i * 7.4, 228 - j * 5.4, true); }
  for (const [x, z] of [[26, 170], [34, 166], [-22, 166], [-30, 170], [-38, 164], [-28, 106], [-34, 110], [34, 104]]) tryset({ t: 'drumreel', x, z, al: R() < 0.5 }, 2.2); for (const [x, z, n] of [[-9, 172, 2], [10, 112, 3], [30, 184, 2], [-20, 196, 3], [-16, 116, 2], [-19, 118, 3]]) tryset({ t: 'crates', x, z, n, yaw: 0 }, 1.9);

  /* ---------------- THE ROW: where everybody lives ---------------- */
  hold(...BELL, 13.4); put({ t: 'enginebell', x: BELL[0], z: BELL[1], r: 9 }); for (const [x, z] of [[-153.4, 173.4], [-146.8, 172.8]]) put({ t: 'galley', x, z, al: false }); set({ t: 'galley', x: -156, z: 192.6, al: true, bench: true }, 2.6); set({ t: 'galley', x: -143, z: 195.4, al: true, bench: true }, 2.6); set({ t: 'galley', x: -156.6, z: 197, al: true, bench: true }, 2.6); set({ t: 'campfire', x: -149.6, z: 201 }, 1.8);
  for (let j = 0; j < 6; j++) for (let i = 0; i < 17; i++){ const x = -226 + i * 8.6 + (j % 2) * 2, z = 134 + j * 17 + (j > 1 ? 3 : 0), n = 2 + (R() * 3 | 0); if (x > -84) continue; tryset({ t: 'tinhouse', x, z, al: true, n, o: Array.from({ length: n }, (_, k) => k ? rr(-0.9, 0.9) : 0), f: j % 2 ? -1 : 1, tone: R() * 5 | 0, wash: R() < 0.4 }, 3.5); }
  for (const [x, z] of [[-112, 158], [-176, 162], [-128, 182], [-184, 210], [-100, 214]]) lamp(x, z, 8);

  /* ---------------- THE PLATE YARD ---------------- */
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++){ const x = -122 - i * 11.4, z = 104 - j * 17 + (i % 2) * 3; if (R() < 0.86) tryset({ t: 'platerack', x, z, al: true, tone: R() * 4 | 0 }, 4.6); else tryset({ t: 'plateheap', x, z, hx: rr(3, 4.2), hz: rr(2, 2.8), h: rr(0.7, 1.6), tone: R() * 4 | 0 }, 4.6); }
  for (const [x, z] of [[-78, 40], [-102, 70], [-80, -16], [-106, -30], [-168, 20], [-168, 74]]) lamp(x, z); for (const [x, z] of [[-80, 58], [-79, 12], [-106, 20], [-104, -4]]) tryset({ t: 'plateheap', x, z, hx: 3.6, hz: 2.6, h: rr(0.6, 1.4), tone: R() * 4 | 0 }, 4.2);
  for (let i = 0; i < 9; i++) for (const x of [-182, -190, -198]) tin(x, 108 - i * 13, false); set({ t: 'bigtank', x: -214, z: 40, r: 9, h: 15 }, 10); set({ t: 'bigtank', x: -214, z: 64, r: 9, h: 13 }, 10); set({ t: 'bigtank', x: -214, z: 16, r: 9, h: 15 }, 10);

  /* ---------------- THE BREAKING GROUND ---------------- */
  for (const [z, h] of [[52, 23], [61, 26], [70, 21], [79, 17], [88, 24]]) put({ t: 'hulkrib', x: OLD.x, z, w: 15, h, sky: true }); for (const z of [52, 61, 70, 79, 88]) for (const s of [-1, 1]) hold(OLD.x + s * 15, z, 1.6);
  for (const [x, z] of [[127, 118], [130, 144], [172, 104], [171, 150], [144, 78], [158, 62], [128, 92]]) tryset({ t: 'cutrig', x, z }, 1.4);
  for (let i = 0; i < 26; i++) tryset({ t: 'plateheap', x: rr(88, 222), z: rr(40, 214), hx: rr(1.8, 3.8), hz: rr(1.6, 3), h: rr(0.3, 1.8), tone: 1 + (R() * 3 | 0), wreck: true }, 4.2);
  for (const [x, z] of [[122, 108], [176, 128], [128, 170], [174, 80], [196, 150]]) lamp(x, z); for (let i = 0; i < 9; i++) tin(218, 196 - i * 9, false);

  /* ---------------- THE MELT SHOP ---------------- */
  set({ t: 'meltshop', x: FORGE[0], z: FORGE[1], hx: 34, hz: 24, h: 19, sky: true }, 1); box(FORGE[0] - 34, FORGE[1] - 26, FORGE[0] + 38, FORGE[1] + 26); for (const [x, z] of [[128, -31], [128, -57], [140, -30]]) put({ t: 'ladle', x, z }); hold(128, -31, 3); hold(128, -57, 3);
  for (const [x, z] of [[126, -8], [104, -8], [126, -82], [98, -58], [140, 2], [160, 8], [182, 4]]) tryset({ t: 'plateheap', x, z, hx: 3.4, hz: 2.4, h: rr(0.6, 1.7), tone: 0, hot: R() < 0.5 }, 4.2); for (const [x, z] of [[104, -24], [130, -92], [132, 14], [98, -106]]) lamp(x, z);
  for (const [x, z] of [[204, 16], [204, 34], [222, 25], [214, -92], [214, -112]]) tryset({ t: 'bigtank', x, z, r: 7.4, h: rr(9, 13) }, 8.4); for (let i = 0; i < 7; i++) tin(146 + i * 8, -84, true); for (let i = 0; i < 6; i++) tin(148 + i * 8, -92, true);

  /* ---------------- THE GARRISON BLOCK ---------------- */
  const H = (x, z, hx, hz, h, door, o = {}) => set({ t: 'steelhouse', x, z, hx, hz, h, door, lit: true, ...o }, 1) && box(x - hx, z - hz, x + hx, z + hz);
  H(-186, -122, 16, 7, 8, 's', { top: [4, 0, 6, 4, 4] }); H(-150, -118, 11, 6, 6.4, 's'); H(-148, -168, 9, 14, 9, 'e', { top: [0, 4, 5, 6, 3.6] }); H(-196, -202, 26, 9, 7, 's', { lit: false }); H(-118, -192, 7, 10, 6, 'w'); for (const [x, z, y] of [[-206, -134, 0.7], [-130, -132, -0.7], [-132, -214, -2.2], [-168, -180, 0.4]]) set({ t: 'flood', x, z, h: 14, yaw: y }, 1.6);
  for (const [x, z, n] of [[-172, -140, 3], [-140, -140, 2], [-176, -176, 3], [-212, -160, 3], [-130, -176, 2]]) tryset({ t: 'crates', x, z, n, yaw: 0 }, 1.9); for (let i = 0; i < 7; i++) tin(-224, -110 + i * 9 - 20, false, 2);

  /* ---------------- THE SEA QUAY ---------------- */
  for (const [x, z, y] of [[-60, -212, 2.6], [70, -214, -2.6], [190, -206, 2.9]]) tryset({ t: 'jib', x, z, h: 19, yaw: y }, 2); H(150, -168, 9, 9, 24, 's', { top: [0, 0, 7, 7, 5] }); for (const x of [-90, -48, 48, 96, 130, 210]) lamp(x, -226, 11);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const x = -100 + i * 11 + (i > 4 ? 95 : 0); if (R() < 0.8) tin(x, -224 + j * 6, true); } for (let i = 0; i < 5; i++) tryset({ t: 'drumreel', x: 80 + i * 9, z: -190, al: true }, 2.2);

  /* ---------------- UNDER HER ---------------- */
  for (const z of [44, 14, -22, -78, -100, -134]) for (const s of [-1, 1]) put({ t: 'sodium', x: s * 56, z, h: 12, yaw: -s * Math.PI / 2 }); for (const [x, z] of [[-52, -84], [52, -26], [-54, -116], [54, -120], [50, 34]]) put({ t: 'plateheap', x, z, hx: 3, hz: 3.6, h: rr(0.6, 1.4), tone: 0 }); for (const [x, z] of [[-56, -2], [54, -52], [-54, -60], [53, -96]]) put({ t: 'drumreel', x, z, al: false });

  /* ---------------- ON HER DECKS ---------------- */
  for (const [x, z, n] of [[-14, 30, 2], [13, 26, 3], [-15, -44, 2], [14, -76, 3]]) deck('a', { t: 'crates', x, z, n, yaw: 0 });
  for (const [x, z, h] of [[-30, -8, 3], [30, 4, 3], [-28, -32, 2.4], [-26, -88, 3.4], [26, -62, 3.4], [10, -96, 3], [-8, -88, 3]]) deck('b', { t: 'shellrack', x, z, hx: h }); for (const [x, z, n] of [[30, 28, 3], [-24, 34, 2]]) deck('b', { t: 'crates', x, z, n, yaw: 0 });
  for (const x of [-29, -20, -11, 11, 20, 29]) deck('c', { t: 'bunkrow', x: x * 0.95, z: -90, hz: 8.6 }); for (const [x, z] of [[-26, -8], [-26, -26], [28, -20], [27, -30]]) deck('c', { t: 'bunkrow', x, z, hz: 4 }); for (const [x, z, n] of [[8, 22, 3], [-14, 8, 2], [-28, -62, 2], [28, -44, 3]]) deck('c', { t: 'crates', x, z, n, yaw: 0 });
  for (const z of [-34, -78]) deck('t', { t: 'gunhead', x: 0, z, yaw: Math.PI }); deck('t', { t: 'gunhead', x: 0, z: -146, yaw: Math.PI }); for (const [x, z, n] of [[14, 8, 3], [-6, 14, 2], [18, -30, 2], [-19, -58, 3], [14, -90, 2]]) deck('t', { t: 'crates', x, z, n, yaw: 0 });
  put({ t: 'wrapchair', x: 0, z: -116, gy: 67, deck: true, own: 'bow' }); for (const [x, z, along] of [[-5, -121.6, 1], [0, -121.6, 1], [5, -121.6, 1], [-8.4, -115, 0], [8.4, -115, 0]]) put({ t: 'consoles', x, z, al: !!along, gy: 67, deck: true, own: 'bow' }); put({ t: 'drivercab', x: 19.8, z: -54, gy: 92, deck: true });
  for (const [x, z] of [[142, 128], [159, 140]]) put({ t: 'crates', x, z, n: 2, yaw: 0, gy: 11, deck: true });

  /* ---------------- AFTERWARDS: who has moved in (own: 'home': not there until she has broken) ---------------- */
  const home = (id, p) => put({ gy: DECK[id].y, deck: true, own: 'home', ...p }), house = (id, x, z, n, f = 1) => home(id, { t: 'tinhouse', x, z, al: true, n, o: Array.from({ length: n }, (_, k) => k ? rr(-0.9, 0.9) : 0), f, tone: R() * 5 | 0, wash: true });
  for (const [x, z, n, f] of [[-31, 14, 2, 1], [-31, 5, 3, 1], [31, -8, 2, 1], [20, -33, 2, 1], [-15, -33, 3, 1], [9, 33, 2, -1]]) house('b', x, z, n, f); for (const [x, z] of [[2, 22], [6, 26]]) home('b', { t: 'galley', x, z, al: true, bench: true });
  for (const [x, z, n, f] of [[-29, 14, 2, 1], [28, 24, 3, -1], [11, -33, 2, 1], [6, 14, 2, 1]]) house('c', x, z, n, f); for (const [x, z] of [[-4, -31], [-8, 24]]) home('c', { t: 'galley', x, z, al: true, bench: true });
  for (const [x, z, n, f] of [[15, 20, 2, 1], [14, -16, 2, 1], [-15, 20, 1, 1]]) house('t', x, z, n, f); home('t', { t: 'campfire', x: 0, z: -14 }); home('t', { t: 'galley', x: 3, z: 6, al: true, bench: true });

  return { pieces: ctx.pieces, roads: [], marks: [{ t: 'shipyard' }], water: [] };
}
