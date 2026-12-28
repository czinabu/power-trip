// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RED CANYONS OF KESH, as a PLAN (data/zones.js ZONES.kesh; the lines the canyons run on are data/zone-kesh.js). The rock, the sea, the
// spire and the thousand fires are set down whole (kesh-sets.js); here is everything people put on the canyon floor:
//   · the landing in the south, and the pass over which you first see it all;
//   · the garrison in the bowl: tents drawn up round each fire, huts and a command post under the west wall, a lookout at each way out;
//   · the last camp (west), the Narrows, the cliff houses (east), the well (south-east), the motor pool (north-west), the stockade (north-east);
// Nothing stands in the way through (ROADS), and nothing is ever put where there is rock.

import { planContext } from './plan-kit.js';
import { offLine } from './orvane-plan.js';
import { rockY } from './kesh-walls.js';
import { HEARTHS, HILLS, POND, ROADS, SPIRE, rockIn } from '../../data/zone-kesh.js';

const PI = Math.PI;
export function planKesh(Z){
  const ctx = planContext(Z.seed), { R, rr, put, keepC, keep } = ctx, open = (x, z, r) => rockIn(x, z) < -r - 0.6;
  const onRoad = (x, z, pad) => ROADS.some(([l, w]) => offLine(l, x, z) < w + pad), free = (x, z, r) => open(x, z, r) && !onRoad(x, z, r + 0.8) && ctx.clear(x - r, z - r, x + r, z + r);
  const set = (p, r) => { put(p); keepC(p.x, p.z, r); return p; }, maybe = (p, r) => free(p.x, p.z, r) ? set(p, r) : null;

  for (const [x, z, a, b, h] of HILLS){ put({ t: 'hill', x, z, a, b, h, sky: true }); keep(x - a, z - b * 0.8, x + a, z + b * 0.8); }
  for (const w of Z.waystones){ keepC(w.x, w.z, 5); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); }

  /* ---------------- THE LANDING ---------------- */
  put({ t: 'pad', x: 4, z: 204, r: 9 }); put({ t: 'shuttle', x: 4, z: 210, yaw: 0 }); keepC(4, 206, 11);
  for (const [x, z] of [[-6, 188], [12, 187]]) maybe({ t: 'crates', x, z, n: 3, yaw: 0 }, 1.6);

  /* ---------------- THE GARRISON ---------------- */
  set({ t: 'command', x: -28, z: -48, sky: true }, 11);
  for (const [x, z, hx, hz] of [[-76, -4, 3.4, 7], [-70, 27, 3.4, 7], [-66, -26, 7, 3.4], [66, 22, 3.4, 7], [54, 34, 7, 3.4], [34, -48, 7, 3.4], [-50, 36, 7, 3.4]]) if (open(x, z, 5.5)) set({ t: 'barrack', x, z, hx, hz, h: 4.6 }, 8);
  for (const [x, z] of [[-9, 58], [10, -58], [70, -14], [-68, 6]]) maybe({ t: 'watch', x, z, h: 7.5, sky: true }, 2.6);
  for (const [x, z, sit] of HEARTHS){
    const a = R() * 6.28; put({ t: 'campfire', x, z, sit, a }); keepC(x, z, 3.6);
    for (let i = 0; i < 7; i++){ const b = a + i * 0.9, d = rr(7, 8.6), tx = x + Math.sin(b) * d, tz = z + Math.cos(b) * d; maybe({ t: 'ridgetent', x: tx, z: tz, yaw: b + PI + rr(-0.16, 0.16) }, 2.3); }
  }
  // (more of them in the gaps, in no order: they stopped dressing the lines years ago)
  for (let i = 0; i < 260; i++){ const x = rr(-88, 88), z = rr(-60, 58), k = R(); if (k < 0.62) maybe({ t: 'ridgetent', x, z, yaw: R() * 6.28 }, 2.5); else if (k < 0.86) maybe({ t: 'crates', x, z, n: 2 + (R() * 2 | 0), yaw: 0 }, 1.8); else maybe({ t: 'campfire', x, z, sit: 0 }, 1.6); }
  for (const [x, z, yaw, c] of [[-7, 47, 0, 0], [7, 47, 0, 0], [-19, -40, 0, 0], [-37, -40, 0, 0], [66, -8, 1.6, 0], [66, 4, 1.6, 0]]) if (open(x, z, 0.4)) put({ t: 'standard', x, z, yaw, c, h: 7 });
  maybe({ t: 'helmets', x: -28, z: -37, hx: 5 }, 5) || put({ t: 'helmets', x: -28, z: -38, hx: 4 });

  /* ---------------- THE LAST CAMP: where the Marshal's trail ran out ---------------- */
  for (const [x, z, yaw] of [[-196, 142, 1.2], [-190, 156, 2.6], [-176, 158, -2.4]]) if (open(x, z, 2)) set({ t: 'ridgetent', x, z, yaw }, 2.6);
  set({ t: 'campfire', x: -184, z: 148, sit: 0, cold: true }, 2); set({ t: 'standard', x: -198, z: 150, yaw: 1, c: 0, h: 6 }, 1); for (const [x, z] of [[-172, 146], [-194, 132]]) maybe({ t: 'crates', x, z, n: 3, yaw: 0 }, 1.8);

  /* ---------------- THE CLIFF HOUSES: the people who were here before anybody's army, up under the overhang ---------------- */
  for (const [x, z, hx, hz, h, f] of [[196, -14, 4, 5, 8.6, [-1, 0]], [197, -2, 3.6, 4.4, 6.4, [-1, 0]], [192, -25, 4.4, 3.6, 5.4, [-1, 0]], [186, 6, 4.4, 3, 5, [0, -1]], [182, -30, 4, 3, 7, [0, 1]]]) if (rockIn(x, z) < 2) set({ t: 'dwelling', x, z, hx, hz, h, f }, Math.max(hx, hz) + 1);
  for (const [x, z] of [[181, -14], [172, -26], [170, 0]]) maybe({ t: 'planter', x, z, r: 1.5 }, 1.8);
  maybe({ t: 'well', x: 168, z: -11, r: 1.8 }, 2.6); for (const [x, z] of [[176, -20], [178, -4]]) maybe({ t: 'brazier', x, z }, 1);
  put({ t: 'brazier', x: -97.4, z: 141.6 }); put({ t: 'lamp', x: -44.6, z: 151.6, h: 2.6 }); put({ t: 'lamp', x: -128, z: 116, h: 2.6 });   // (the Narrows: somebody still brings a light to the hands)
  // …and the ones up on the ledges, which only ladders and their own grandchildren reach
  for (let i = 0; i < 420; i++){ const a = -1.5 + R() * 3, d = rr(20, 42), x = 176 + Math.cos(a) * d, z = -12 + Math.sin(a) * d, k = rockIn(x, z), up = R() < 0.55; if (up ? k < 2.2 || k > 3.6 : k < 7.8 || k > 9.6) continue;
    const e = 1.2, gx = rockIn(x + e, z) - rockIn(x - e, z), gz = rockIn(x, z + e) - rockIn(x, z - e), l = Math.hypot(gx, gz) || 1, r = rr(1.6, 2.5); if (!ctx.clear(x - r, z - r, x + r, z + r)) continue; keepC(x, z, r); put({ t: 'dwelling', x, z, hx: r, hz: r * 0.8, h: rr(3, 6), f: [-gx / l, -gz / l], y: rockY(x, z) - 0.3 }); }

  /* ---------------- THE WELL ---------------- */
  put({ t: 'lake', x: POND.x, z: POND.z, a: POND.a, b: POND.b }); keepC(POND.x, POND.z, 11);
  for (const [x, z, h] of [[138, 124, 11], [141, 138, 13], [170, 126, 12], [167, 138, 10], [150, 117, 9], [128, 116, 10], [160, 144, 12]]) maybe({ t: 'palm', x, z, h }, 0.8);
  maybe({ t: 'tent', x: 132, z: 128, hx: 3.4, hz: 2.8, h: 3 }, 3.6); maybe({ t: 'crates', x: 128, z: 122, n: 2, yaw: 0 }, 1.6);

  /* ---------------- THE MOTOR POOL: what the war left behind, in a row ---------------- */
  for (const [x, z, yaw] of [[-146, -112, 0.5], [-166, -100, 0.9], [-150, -88, 0.7]]) if (open(x, z, 3)) set({ t: 'atte', x, z, yaw, sky: true }, 7);
  for (const [x, z, yaw] of [[-137, -81, 2.2], [-172, -116, -0.6], [-122, -106, 2.4]]) if (open(x, z, 3)) set({ t: 'larty', x, z, yaw }, 8);
  for (let i = 0; i < 24; i++) maybe({ t: 'crates', x: rr(-184, -112), z: rr(-126, -80), n: 3, yaw: 0 }, 2);

  /* ---------------- THE STOCKADE ---------------- */
  set({ t: 'pen', x: 150, z: -122, hx: 9, hz: 7, gate: 2, sky: true }, 11);
  for (const [x, z] of [[146, -124], [153, -120], [148, -118]]) put({ t: 'crates', x, z, n: 1, yaw: 0 });
  for (const [x, z, h] of [[163, -112, 7], [136, -114, 7]]) maybe({ t: 'watch', x, z, h, sky: true }, 2.4); if (open(134, -128, 3)) set({ t: 'barrack', x: 134, z: -128, hx: 3.2, hz: 6, h: 4.2 }, 7);

  /* ---------------- stone arches, boulders at the foot of the walls, dry trees ---------------- */
  for (const [x, z, w, h, yaw] of [[3, 86, 15, 27, 0.1], [9, -108, 16, 30, -0.1], [-140, 46, 12, 24, -0.85], [122, -21, 12, 25, 1.4], [-98, -69, 13, 23, 0.89]]) put({ t: 'rockarch', x, z, w, h, yaw, sky: true });
  for (let i = 0; i < 1500; i++){
    const x = rr(-238, 238), z = rr(-232, 236), d = rockIn(x, z), r = rr(0.8, 2.6), beach = z < -186; if (d > -r * 0.5 || d < -r - (beach ? 30 : 2.6) || onRoad(x, z, r + 1.4) || !ctx.clear(x - r, z - r, x + r, z + r) || Math.hypot(x - SPIRE.x, z - SPIRE.z) < 24 || (beach && R() < 0.7)) continue;
    if (offLine(ROADS[ROADS.length - 1][0], x, z) < 6) continue;   // (the Narrows stay clean: there is hardly room for you)
    keepC(x, z, r + 2.4); if (R() < 0.8) put({ t: 'crag', x, z, r, h: r * rr(0.7, 1.7) }); else put({ t: 'palm', x, z, h: rr(4, 7) });
  }
  // the map's rock: a picture of the canyons themselves (ui/zone-map-art.js)
  return { pieces: ctx.pieces, marks: [{ t: 'canyons' }], roads: ROADS.map(([l, w]) => [l, w]), water: [] };
}
