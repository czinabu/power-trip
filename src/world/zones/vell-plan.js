// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VELL, THE STORM SEA, as a PLAN (data/zones.js ZONES.vell; the floors, the ramps, the moorings and the sea are data/zone-vell.js). What stands on
// each place, going round from where you land: Tull's Landing (south), the Dark Light (west), the Teeth (north-west), the breakwater and the prison
// ship behind it (middle), the Glass (north-east) and the Crown (east). Every piece stands on its own floor: `gy` is how high that is.

import { planContext } from './plan-kit.js';
import { COTTAGES, FOLK, LADDERS, MOORINGS, RAMPS, SIGHTS, dryY } from '../../data/zone-vell.js';

export function planVell(Z){
  const ctx = planContext(Z.seed), { R, rr } = ctx, held = [], put = (p) => ctx.put({ gy: dryY(p.x, p.z), ...p }), hold = (x, z, r) => held.push([x, z, r]);
  const off = (x, z, r) => held.every(([a, b, c]) => Math.hypot(a - x, b - z) > r + c), set = (p, r) => { put(p); hold(p.x, p.z, r); return p; };
  for (const s of [...FOLK, ...SIGHTS]) if (!s.y) hold(s.at[0], s.at[1], 1.8); for (const l of LADDERS){ hold(...l.foot, 2); hold(...l.top, 2.2); } for (const m of MOORINGS) hold(...m.stand, 2.2);
  for (const r of RAMPS) for (let k = 0; k <= 1; k += 0.25) hold(r.x0 + (r.x1 - r.x0) * (r.d === 'e' || r.d === 'w' ? k : 0.5), r.z0 + (r.z1 - r.z0) * (r.d === 'e' || r.d === 'w' ? 0.5 : k), 5);
  for (const w of Z.waystones){ hold(w.x, w.z, 4); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); } for (const s of Z.life.secrets) hold(s.at[0], s.at[1], 2.6); hold(-60, 348, 5);

  /* ---------------- TULL'S LANDING ---------------- */
  COTTAGES.forEach(([x, z, hx, hz], i) => set({ t: 'cottage', x, z, hx, hz, f: z < 370 ? 1 : -1, k: i }, Math.max(hx, hz) + 0.6));
  put({ t: 'pad', x: -78, z: 344, r: 9 }); put({ t: 'shuttle', x: -78, z: 344, yaw: Math.PI / 2 }); hold(-78, 344, 12); set({ t: 'bellpost', x: -33.4, z: 328.2 }, 1.4);
  for (const [x, z] of [[-58, 354], [-30, 354], [-91, 329], [-29, 329]]) set({ t: 'stormlamp', x, z, h: 3.4, dead: true }, 1); for (const [x, z] of [[-110, 370], [-58, 372], [-8.6, 371]]) set({ t: 'stormlamp', x, z, h: 3.4, lit: true }, 1);
  for (const [x, z, al] of [[-68, 398, 1], [-52, 399, 1], [-104, 396, 0], [-16, 396, 0]]) set({ t: 'nets', x, z, al: !!al }, 2.2); for (const [x, z, al] of [[-112, 397, 0], [-88, 400.6, 1], [-46, 329.6, 1], [-8, 399, 0]]) set({ t: 'hulk', x, z, al: !!al }, 2.6);
  for (const [x, z] of [[-114, 390], [-70.6, 389.6], [-34, 390], [-6, 391], [-103, 372], [-56, 366.4], [-90, 353]]) if (off(x, z, 1)) set({ t: 'crates', x, z, n: 1 + (R() * 3 | 0), yaw: 0 }, 1.8); set({ t: 'campfire', x: -72, z: 372 }, 1.6);
  for (const x of [-83.2, -36.8]) put({ t: 'stormlamp', x, z: 425.4, h: 2.6, lit: true });

  /* ---------------- THE GALLOWS: her deck ---------------- */
  for (const [x, z, y] of [[-14.6, -75, 0], [14.6, -75, 0], [-14.8, -13, 0], [14.8, 0.2, 0]]) put({ own: true, t: 'flood', x, z, h: 13, yaw: Math.atan2(-x, -40 - z) }); for (const s of [-1, 1]) put({ own: true, t: 'capstan', x: s * 5.6, z: -86, chain: s }); put({ own: true, t: 'jib', x: 0, z: -10, h: 17, yaw: 1.2 });
  for (const [x, z, n] of [[-6, -13, 3], [6.6, -6.4, 2], [11, -13.6, 3], [-3, -79, 2]]) put({ own: true, t: 'crates', x, z, n, yaw: 0 }); put({ own: true, t: 'steelhouse', x: 0, z: -96.4, hx: 1.6, hz: 1.6, h: 2.4, door: 's', small: true }); for (const s of [-1, 1]) put({ own: true, t: 'seagun', x: s * 11.6, z: -74.6 + 0.2, yaw: s * 1.9 });

  /* ---------------- THE BREAKWATER, and the slips behind it ---------------- */
  put({ t: 'steelhouse', x: 0, z: -181.6, hx: 11, hz: 4.6, h: 8, door: 's', lit: true, top: [5, 0, 4, 3, 4.4], chains: true }); for (const x of [-92, -58, 58, 92]) put({ t: 'seagun', x, z: -178, yaw: Math.PI + (x > 0 ? -0.2 : 0.2) }); for (const s of [-1, 1]){ put({ t: 'flood', x: s * 30, z: -176, h: 15, yaw: s * 0.5 }); put({ t: 'flood', x: s * 95.6, z: -168.6, h: 15, yaw: -s * 0.9 }); }
  put({ t: 'steelhouse', x: -72, z: -171, hx: 5, hz: 2.6, h: 4.4, door: 'n', lit: true }); put({ t: 'steelhouse', x: 76, z: -157.4, hx: 2.8, hz: 2.4, h: 4, door: 'n', lit: true }); for (const [x, z, n] of [[-50, -169, 3], [46, -179, 2], [6, -170, 3], [38, -171, 2], [84, -169, 3]]) put({ t: 'crates', x, z, n, yaw: 0 }); put({ t: 'jib', x: 5, z: -166.6, h: 15, yaw: 0.5 });

  /* ---------------- THE GLASS ---------------- */
  put({ t: 'orrery', x: 315, z: -280.6 }); put({ t: 'vanes', x: 322, z: -290, h: 34, sky: true }); put({ t: 'steelhouse', x: 303, z: -290.6, hx: 6, hz: 2.8, h: 4.4, door: 's', lit: true, top: [-2, 0, 3, 2, 2.6] });
  put({ t: 'steelhouse', x: 328, z: -290, hx: 0, hz: 0, h: 0, none: true }); put({ t: 'steelhouse', x: 331, z: -282, hx: 3.4, hz: 5, h: 5, door: 'w', lit: true }); for (const [x, z] of [[286.6, -295.4], [333.6, -295.4], [286.6, -254.6], [324, -254.6]]) put({ t: 'flood', x, z, h: 10, yaw: Math.atan2(310 - x, -275 - z) });
  for (const [x, z, n] of [[312, -257, 3], [292, -270, 2], [289.6, -284, 3], [292, -245, 2]]) put({ t: 'crates', x, z, n, yaw: 0 }); put({ t: 'vanes', x: 289, z: -276, h: 14 });

  /* ---------------- THE DARK LIGHT ---------------- */
  put({ t: 'cottage', x: -326.6, z: 77, hx: 4, hz: 3.4, f: 1, k: 3 }); hold(-326.6, 77, 5); put({ t: 'cottage', x: -356, z: 103, hx: 3.8, hz: 3.6, f: -1, k: 7, gone: true }); hold(-356, 103, 5); set({ t: 'hulk', x: -349, z: 118.6, al: true }, 2.6); for (const [x, z] of [[-343, 107], [-318, 90]]) set({ t: 'crates', x, z, n: 2, yaw: 0 }, 1.6); set({ t: 'nets', x: -319, z: 104, al: false }, 2);

  /* ---------------- THE TEETH: what is left standing on the Meridian Honour ---------------- */
  put({ t: 'cabins', x: -324, z: -303.4, hx: 6.4, hz: 3, h: 6.4, k: 0 }); put({ t: 'cabins', x: -284, z: -300, hx: 6, hz: 2.6, h: 3.4, k: 1 }); put({ t: 'cabins', x: -242, z: -294.4, hx: 4.4, hz: 4, h: 9, k: 2 }); for (const [x, z, n] of [[-306, -292.6, 3], [-276, -290, 2], [-254, -285, 3], [-298, -277, 2]]) put({ t: 'crates', x, z, n, yaw: 0 }); put({ t: 'jib', x: -274, z: -300, h: 14, yaw: 2.4 }); put({ t: 'campfire', x: -314, z: -293.6 });

  /* ---------------- THE CROWN: the beach, and the pilots ---------------- */
  { let n = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++){ const x = 228 + i * 2.9, z = 279 - j * 2.6; if (!off(x, z, 0.1) || (j && x > 246)) continue; put({ t: 'pilotstone', x, z, k: n++ }); hold(x, z, 0.8); } }
  put({ t: 'cottage', x: 257, z: 263.6, hx: 3.6, hz: 3.2, f: -1, k: 5 }); for (const [x, z, al] of [[222, 262, 0], [229, 257, 1]]) set({ t: 'hulk', x, z, al: !!al }, 2.6); put({ t: 'campfire', x: 247, z: 260 }); put({ t: 'crates', x: 252, z: 266, n: 2, yaw: 0 });
  for (let i = 0; i < 9; i++){ const s = i % 2 ? 1 : -1, r = rr(1.4, 2.4); put({ t: 'shorerock', x: 240 + s * (21.4 + rr(0, 1.4)), z: 253 + i * 1.9, r, h: rr(2.4, 5) }); }

  return { pieces: ctx.pieces.filter(p => !p.none), roads: [], marks: [{ t: 'stormsea' }], water: [] };
}
