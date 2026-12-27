// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HIDDEN VALLEY OF TYTHON, as a PLAN (data/zones.js ZONES.tython): what lies at the foot of the temple's landing
// platform, every piece as plain data. world/zone-stream.js builds it the same way as the two cities; this one has no
// houses, only ground, water, rock and trees.
//
// THE VALLEY (north is −z; 240 m across, ringed by cliffs):
//   · the temple's face and its landing terrace stand over the south edge, a stair down from it: that is the way in and out;
//   · one old road runs north from the stair, over the river by the old bridge, up to the seeing stone's hill. Paths leave
//     it west to the greathorns' meadow and on up to the ridge, east to the lake, the field of names and the first forge;
//   · the river comes in at the north-west, down past the bridge, into the lake and out at the east. It is shallow: you
//     wade it anywhere, and so does everything else;
//   · the grove by the stair is where everyone who comes home plants a tree (game/valley.js grows them);
//   · the flat ground east of the stair (YARD) is left open on purpose: the clone battalion's yard stands there (game/clone-yard.js).
// Raised ground a beast walks on is only ever a mound or CLIMBABLE steps, as in every zone. Woods fill what is left, never
// on a path, in the water or where something happens.

import { planContext } from './plan-kit.js';
import { RIVER, OUTFLOW, LAKE, PATHS, YARD, smooth } from '../../data/zone-tython.js';

const offLine = (line, x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++){ const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };

export function planTython(Z){
  const ctx = planContext(Z.seed), { R, rr, put, keep, keepC, pieces } = ctx, life = Z.life || {};
  const water = [smooth(RIVER), smooth(OUTFLOW)], roads = PATHS.map(([p, w]) => [smooth(p), w]);
  const inLake = (x, z, pad) => Math.hypot((x - LAKE.x) / (LAKE.a + pad), (z - LAKE.z) / (LAKE.b + pad)) < 1;
  const wet = (x, z, pad = 0) => inLake(x, z, pad) || water.some(w => offLine(w, x, z) < 4.4 + pad);
  const onRoad = (x, z, pad = 0) => roads.some(([l, w]) => offLine(l, x, z) < w + pad);
  // open ground of `r` round (x, z): off the water, the roads and everything kept
  const free = (x, z, r) => !wet(x, z, r) && !onRoad(x, z, r + 0.8) && ctx.clear(x - r, z - r, x + r, z + r);

  /* ---------------- the temple's face, its terrace and the stair ---------------- */
  put({ t: 'templeface', x: 0, z: 109, sky: true }); keep(-40, 88, 40, 120);
  keep(...YARD);

  /* ---------------- the water ---------------- */
  for (const line of water) for (let i = 0; i < line.length - 1; i += 6){
    const pts = line.slice(i, i + 7), m = pts[pts.length >> 1];
    put({ t: 'river', x: m[0], z: m[1], pts, w: 3.6, from: line.slice(Math.max(0, i - 1), i)[0] || null, to: line[i + 7] || null });
  }
  put({ t: 'waterfall', x: RIVER[0][0], z: -112.4, w: 5.5, h: 19, sky: true }); keep(-44, -120, -24, -104);
  put({ t: 'lake', ...LAKE });
  put({ t: 'bridge', x: 5.4, z: -9.6, len: 13, w: 3 }); keep(0, -18, 11, -1);

  /* ---------------- every place somebody stands or something happens ---------------- */
  for (const w of Z.waystones){ keepC(w.x, w.z, 4.5); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); }
  for (const q of life.quests || []){
    keepC(q.giver.at[0], q.giver.at[1], 3.5);
    for (const st of q.steps || []){ if (st.kind === 'take') for (const [x, z] of st.at) keepC(x, z, 3.5); else if (st.at) keepC(st.at[0], st.at[1], 11); }
  }
  for (const [x, z] of [...life.herd.wild, ...life.herd.home]) keepC(x, z, 3.5);
  keep(-6, 58, 24, 80);   // (the green below the stair, where the children play)

  /* ---------------- THE YOUNG GROVE: a ring of low stones round each planting place (game/valley.js has the trees) ---------------- */
  const [gx, gz] = life.grove.at; keepC(gx, gz, 13);
  const rings = new Set(life.grove.trees.map(t => t.at.join()));
  for (const k of rings){ const [dx, dz] = k.split(',').map(Number); put({ t: 'plantring', x: gx + dx, z: gz + dz, r: 1.15 }); }
  for (let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2 + 0.3, x = gx + Math.cos(a) * 11.4, z = gz + Math.sin(a) * 11.4; if (!onRoad(x, z, 2)) put({ t: 'plantring', x, z, r: 1.15 }); }   // (room for more)
  put({ t: 'flowers', x: gx, z: gz, r: 11, n: 60 });

  /* ---------------- GREATHORN MEADOW: long grass and the standing rock a charge ends on ---------------- */
  for (const [x, z, r, h] of [[-62, 22, 1.7, 3.6], [-82, 27, 2.1, 4.4], [-78, 45, 1.6, 3.2], [-60, 47, 1.9, 4], [-90, 38, 1.8, 3.6]]){ put({ t: 'crag', x, z, r, h }); keepC(x, z, r + 1); }
  for (const [x, z] of [[-66, 58], [-94, 62], [-104, 36], [-56, 30], [-84, 20]]) put({ t: 'flowers', x, z, r: 8, n: 46 });
  keep(-108, 20, -50, 62);

  /* ---------------- HOWLING RIDGE: broken ground climbing to the ridgebacks' den ---------------- */
  put({ t: 'den', x: -82, z: -60 }); keep(-96, -72, -66, -42);
  for (const [x, z, a, b, h] of [[-98, -22, 9, 11, 4.4], [-56, -34, 6, 8, 3], [-102, -52, 7, 9, 4], [-60, -62, 7, 6, 3.4]]){ put({ t: 'knoll', x, z, a, b, h, rock: true }); keep(x - a - 1, z - b - 1, x + a + 1, z + b + 1); }
  for (const [x, z, r, h] of [[-90, -36, 2.4, 9], [-64, -44, 1.8, 7], [-94, -78, 3.2, 14], [-68, -80, 2.8, 12], [-52, -18, 1.6, 5], [-88, -6, 2, 7]]){ put({ t: 'spire', x, z, r, h }); keepC(x, z, r + 1); }

  /* ---------------- THE DROWNED LIBRARY: its walls and columns standing in the lake ---------------- */
  put({ t: 'ruin', x: 70, z: 19, w: 13, h: 11, sky: true });
  for (const [x, z, h] of [[56, 14, 9], [57, 25, 5], [62, 31, 8], [80, 12, 4], [83, 24, 9], [74, 32, 3.4], [64, 8, 6.5]]) put({ t: 'column', x, z, r: 0.9, h, broken: h < 7, cap: h >= 7 });

  /* ---------------- THE FIELD OF NAMES: rows of stones on a slope above the lake ---------------- */
  put({ t: 'knoll', x: 98, z: 84, a: 13, b: 16, h: 3 }); keep(72, 60, 112, 102);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if (R() < 0.84) put({ t: 'namestone', x: 74 + j * 3.6 + rr(-0.3, 0.3), z: 66 + i * 4.4 + rr(-0.4, 0.4), h: rr(1.1, 1.7), blank: j === 0 && i < 3 });

  /* ---------------- THE SEEING STONE: a low round stone on a bare hill, tall ones leaning in round it ---------------- */
  put({ t: 'knoll', x: 0, z: -92, a: 19, b: 15, h: 5 }); keep(-21, -109, 21, -75);
  put({ t: 'seeing', x: 0, z: -92, r: 1.7, base: 5, sky: true });

  /* ---------------- THE FIRST FORGE: a ring of broken pillars round a cold hearth ---------------- */
  keepC(76, -66, 15);
  for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2 + 0.3, h = [9, 3.4, 9, 5, 9, 2.6, 9, 4.4, 9, 6][i]; put({ t: 'column', x: 76 + Math.cos(a) * 11, z: -66 + Math.sin(a) * 11, r: 1, h, broken: h < 9, cap: h >= 9 }); }
  put({ t: 'hearth', x: 76, z: -66, r: 2.6 });

  /* ---------------- the ring of cliffs, high ground in the corners ---------------- */
  const W = 116, T = 2.4;
  for (const [nx, nz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]){
    for (let u = -W; u < W; u += 24){ const c = u + Math.min(24, W - u) / 2, len = Math.min(24, W - u); if (nz === 1 && Math.abs(c) < 36) continue; put({ t: 'cliff', x: nz ? c : nx * W, z: nz ? nz * W : c, hx: nz ? len / 2 : T, hz: nz ? T : len / 2, h: 17 + rr(-2, 4), face: [-nx, -nz] }); }
    for (let u = -W; u <= W; u += 30){ if (nz === 1 && Math.abs(u) < 40) continue; put({ t: 'spire', x: nz ? u + rr(-6, 6) : nx * W, z: nz ? nz * W : u + rr(-6, 6), r: rr(5, 7.5), h: rr(20, 34) }); }
  }
  for (const [x, z] of [[-100, -100], [102, -100], [-102, 96], [104, 4]]){ put({ t: 'knoll', x, z, a: 12, b: 11, h: 4.4, rock: true }); keep(x - 13, z - 12, x + 13, z + 12); }

  /* ---------------- low swells you walk straight over ---------------- */
  for (const [x, z, a, b, h] of [[-26, 14, 11, 8, 1.7], [24, 16, 8, 6, 1.3], [-46, -84, 7, 10, 2.2], [32, -78, 9, 7, 2], [36, -18, 9, 6, 1.6], [30, 62, 9, 6, 1.4], [-12, -44, 7, 6, 1.4], [92, -30, 9, 9, 2.4]]) put({ t: 'knoll', x, z, a, b, h });

  /* ---------------- THE WOODS: thick at the edges, open toward the middle ---------------- */
  const trees = [];
  const tree = (x, z, big) => {
    if (Math.abs(x) > 111 || Math.abs(z) > 111 || !free(x, z, 1.6) || trees.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + big)) return;
    if (pieces.some(p => (p.t === 'knoll' && Math.hypot((x - p.x) / p.a, (z - p.z) / p.b) < 1.1) || (p.t === 'spire' && Math.hypot(x - p.x, z - p.z) < p.r + 2))) return;
    trees.push([x, z, big]);
    const broad = z > 20 && x > -44 && R() < 0.45;
    put(broad ? { t: 'broadleaf', x, z, h: rr(6.5, 9.5), r: rr(2.6, 3.8) } : { t: 'pine', x, z, h: rr(9, 17), r: rr(2, 3.2) });
  };
  for (let i = 0; i < 1500 && trees.length < 250; i++){
    const x = rr(-112, 112), z = rr(-112, 112), out = Math.max(Math.abs(x), Math.abs(z)) / 112, wood = Math.sin(x * 0.055 + 1.2) * Math.cos(z * 0.048 - 0.6);
    if (R() < 0.12 + Math.pow(out, 3) * 0.7 + Math.max(0, wood) * 0.55) tree(x, z, 2.5);
  }
  for (let i = 0; i < 44; i++){ const x = rr(-108, 108), z = rr(-108, 108); if (free(x, z, 1.5) && !trees.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) put({ t: 'crag', x, z, r: rr(0.6, 1.3), h: rr(0.8, 2) }); }
  for (let i = 0; i < 26; i++){ const x = rr(-100, 100), z = rr(-100, 100); if (!wet(x, z, 6)) put({ t: 'flowers', x, z, r: rr(4, 7), n: 26 }); }
  return { pieces, roads: roads.map(([l, w]) => [l, w]), water };
}
