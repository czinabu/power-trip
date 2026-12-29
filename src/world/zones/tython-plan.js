// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HIDDEN VALLEY OF TYTHON, as a PLAN (data/zones.js ZONES.tython): what lies at the foot of the temple's landing
// platform, every piece as plain data. world/zone-stream.js builds it the same way as the two cities; this one has no
// houses, only ground, water, rock and trees.
//
// THE VALLEY (north is −z; 384 m across, ringed by cliffs thirty to sixty metres high):
//   · the temple's face and its landing terrace stand eighteen metres over the south edge, a long stair down from it: that is the way in and out;
//   · one old road runs north from the stair, over the river by the old bridge, up to the seeing stone's hill. Paths leave
//     it west to the greathorns' meadow and on up to the ridge, east to the lake, the field of names and the first forge;
//   · the river comes in at the north-west, down past the bridge, into the lake and out at the east. It is shallow: you
//     wade it anywhere, and so does everything else;
//   · the grove by the stair is where everyone who comes home plants a tree (game/valley.js grows them);
//   · the flat ground east of the stair (YARD) is left open on purpose: the clone battalion's yard stands there (game/clone-yard.js).
// Raised ground a beast walks on is only ever a mound or CLIMBABLE steps, as in every zone. Woods fill what is left, never
// on a path, in the water or where something happens.

import { planContext } from './plan-kit.js';
import { RIVER, OUTFLOW, LAKE, PATHS, YARD, SEEING, HALF, PILGRIM, FORGE_COURT, pilgrimSteps, smooth, landY } from '../../data/zone-tython.js';
import { NAMES } from '../../data/tython-places.js';
import { RIM, FALLS, cliffTop } from './tython-kit.js';

const offLine = (line, x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++){ const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };

export function planTython(Z){
  const ctx = planContext(Z.seed), { R, rr, put, keep, keepC, pieces } = ctx, life = Z.life || {};
  const water = [smooth(RIVER), smooth(OUTFLOW)], roads = PATHS.map(([p, w]) => [smooth(p), w]);
  const inLake = (x, z, pad) => Math.hypot((x - LAKE.x) / (LAKE.a + pad), (z - LAKE.z) / (LAKE.b + pad)) < 1;
  const wet = (x, z, pad = 0) => inLake(x, z, pad) || water.some(w => offLine(w, x, z) < 6.6 + pad);
  const onRoad = (x, z, pad = 0) => roads.some(([l, w]) => offLine(l, x, z) < w + pad);
  // open ground of `r` round (x, z): off the water, the roads and everything kept
  const free = (x, z, r) => !wet(x, z, r) && !onRoad(x, z, r + 0.8) && ctx.clear(x - r, z - r, x + r, z + r);

  /* ---------------- the land ---------------- */
  put({t:'tythonterrain',x:0,z:0,a:HALF,b:HALF,h:26,sky:true});
  // Leave the full path and its carved banks free of trees and scenery.
  keep(-13,-148,13,-87);
  for(const step of pilgrimSteps())put(step);

  /* ---------------- the temple's face, its terrace and the stair ---------------- */
  put({ t: 'templeface', x: 0, z: 182, sky: true }); keep(-66, 168, 66, 192); keep(-35, 130, 35, 172);
  keep(...YARD);

  /* ---------------- the water ---------------- */
  for (const line of water) for (let i = 0; i < line.length - 1; i += 6){
    const pts = line.slice(i, i + 7), m = pts[pts.length >> 1];
    put({ t: 'river', x: m[0], z: m[1], pts, w: 5.4, from: line.slice(Math.max(0, i - 1), i)[0] || null, to: line[i + 7] || null });
  }
  put({ t: 'waterfall', x: FALLS.x, z: -185.2, w: FALLS.w, h: cliffTop(0, 1, FALLS.x), sky: true }); put({ t: 'lake', x: FALLS.x, z: -178, a: 17, b: 9 }); keep(FALLS.x - 24, -192, FALLS.x + 24, -150);
  put({ t: 'lake', ...LAKE, own: true });   // (this one moves: game/valley-library.js draws it)
  keep(98, 64, 128, 92);   // (the shore before the drowned library: the ring that lifts the lake)
  put({ t: 'bridge', x: 8.6, z: -18.2, len: 20, w: 3.6 }); keep(2, -31, 16, -5);
  // Aged physical-looking paving is conformal visual detail only. Skip the
  // actual bridge, shallow water and the new stone ascent already modelled.
  for(const n of [0,3]){const [pts,w]=roads[n];let run=[];const flush=()=>{if(run.length>1){const m=run[run.length>>1];put({t:'pilgrimroad',x:m[0],z:m[1],pts:run,w:Math.min(w*.69,2)});}run=[];};for(const p of pts){const [x,z]=p;if(wet(x,z,2)||z<=PILGRIM.z0&&Math.abs(x)<6||n===3&&Math.hypot(x-FORGE_COURT.x,z-FORGE_COURT.z)<23){flush();continue;}run.push(p);if(run.length>=6){const last=run.at(-1);flush();run=[last];}}flush();}

  /* ---------------- every place somebody stands or something happens ---------------- */
  for (const w of Z.waystones){ keepC(w.x, w.z, 4.5); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); }
  for (const q of life.quests || []){
    keepC(q.giver.at[0], q.giver.at[1], 3.5);
    for (const st of q.steps || []){ if (st.kind === 'take') for (const [x, z] of st.at) keepC(x, z, 3.5); else if (st.kind === 'work') continue; else if (st.at) keepC(st.at[0], st.at[1], 15); }
  }
  for (const [x, z] of [...life.herd.wild, ...life.herd.home]) keepC(x, z, 3.5);
  keep(-8, 104, 26, 132);   // (the green below the stair, where the children play)

  /* ---------------- THE YOUNG GROVE: a ring of low stones round each planting place (game/valley.js has the trees) ---------------- */
  const [gx, gz] = life.grove.at; keepC(gx, gz, 13); keep(gx - 32, gz - 14, gx, gz + 13);   // (and nothing tall to the west of it: young trees want the morning)
  const rings = new Set(life.grove.trees.map(t => t.at.join()));
  for (const k of rings){ const [dx, dz] = k.split(',').map(Number); put({ t: 'plantring', x: gx + dx, z: gz + dz, r: 1.15 }); }
  for (let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2 + 0.3, x = gx + Math.cos(a) * 11.4, z = gz + Math.sin(a) * 11.4; if (!onRoad(x, z, 2)) put({ t: 'plantring', x, z, r: 1.15 }); }   // (room for more)
  put({ t: 'flowers', x: gx, z: gz, r: 11, n: 60 });

  /* ---------------- GREATHORN MEADOW: long grass and the standing rock a charge ends on ---------------- */
  for (const [x, z, r, h] of [[-108, 46, 2.4, 8.4], [-132, 51, 3, 11], [-127, 73, 2.2, 7], [-106, 75, 2.6, 9.5], [-142, 65, 2.5, 8]]){ put({ t: 'crag', x, z, r, h }); keepC(x, z, r + 1); }
  for (const [x, z] of [[-112, 86], [-150, 92], [-166, 58], [-96, 54], [-134, 40], [-122, 64], [-158, 76]]) put({ t: 'flowers', x, z, r: 11, n: 60 });
  keep(-172, 36, -88, 98);

  /* ---------------- HOWLING RIDGE: broken ground climbing to the ridgebacks' den ---------------- */
  put({ t: 'den', x: -132, z: -103 }); keep(-158, -122, -106, -72);
  for (const [x, z, a, b, h] of [[-148, -52, 9, 13, 5.4], [-94, -58, 8, 10, 4], [-168, -86, 11, 14, 7], [-90, -100, 10, 9, 5]]){ put({ t: 'knoll', x, z, a, b, h, rock: true }); keep(x - a - 1, z - b - 1, x + a + 1, z + b + 1); }
  for (const [x, z, r, h] of [[-138, -44, 3.6, 21], [-102, -72, 2.8, 16], [-160, -108, 5.4, 38], [-104, -118, 4.6, 32], [-84, -20, 2.4, 11], [-134, -4, 3, 15], [-152, -70, 3.8, 26], [-96, -34, 2.2, 10]]){ put({ t: 'tythonspire', x, z, y:landY(x,z)-.2, r, h }); keepC(x, z, r + 1); }

  /* ---------------- THE DROWNED LIBRARY: its walls and columns standing in the lake ---------------- */
  put({ t: 'ruin', x: 117, z: 33, w: 23, h: 19, sky: true });
  for (const [x, z, h] of [[94, 24, 17], [95, 43, 9], [104, 53, 15], [134, 21, 7], [139, 42, 17], [124, 54, 6], [107, 14, 12], [84, 34, 17], [147, 32, 10]]) put({ t: 'column', x, z, r: 1.5, h, broken: h < 13, cap: h >= 13 });

  /* ---------------- THE FIELD OF NAMES: rows of stones on a slope above the lake, and a clearing for your own (game/valley-names.js) ---------------- */
  keep(112, 92, 176, 178);
  for (let j = 0; j < 11; j++) for (let i = 0; i < 14; i++) if (R() < 0.86){ const x = 118 + j * 4.6 + rr(-0.3, 0.3), z = 98 + i * 5.4 + rr(-0.4, 0.4), y = landY(x, z), h = rr(1.2, 2.1); if (Math.hypot(x - NAMES.at[0], z - NAMES.at[1]) < NAMES.r + 3.2) continue; put({ t: 'namestone', x, z, y, h }); }

  /* ---------------- THE SEEING STONE: a low round stone on a bare hill, tall ones leaning in round it ---------------- */
  keep(-24, -170, 24, -124);
  put({ t: 'seeing', x: SEEING[0], z: SEEING[1], r: 3, base: SEEING[4] - 0.1, sky: true });

  /* ---------------- THE FIRST FORGE: a ring of broken pillars round a cold hearth ---------------- */
  keepC(122, -106, 23);
  for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2 + 0.3, h = [19, 6, 19, 11, 19, 4.6, 19, 19, 8, 19, 13, 5][i]; put({ t: 'forgecolumn', x: 122 + Math.cos(a) * 17, z: -106 + Math.sin(a) * 17, y:FORGE_COURT.y, r: 1.7, h, broken: h < 19, cap: h >= 19 }); }
  put({ t: 'forgehearth', x: 122, z: -106, y:FORGE_COURT.y, r: 3.6 });

  /* ---------------- the ring of cliffs, pillars of rock standing off them ---------------- */
  for (const [nx, nz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]){
    for (let c = -RIM + 12; c < RIM; c += 24){ const w = Math.min(12, RIM - c); if (nz === 1 && Math.abs(c) < 60) continue; put({ t: 'scarp', x: nz ? c : nx * RIM, z: nz ? nz * RIM : c, hx: nz ? w + 0.4 : 2.4, hz: nz ? 2.4 : w + 0.4, h: cliffTop(-nx, -nz, c), face: [-nx, -nz], sky: true }); }
    for (let u = -RIM + 8; u <= RIM; u += 47){ if (nz === 1 && Math.abs(u) < 80 || nz === -1 && Math.abs(u - 20) < 105) continue; const x = nz ? u + rr(-8, 8) : nx * (RIM - 3), z = nz ? nz * (RIM - 3) : u + rr(-8, 8); if (wet(x, z, 12)) continue; put({ t: 'spire', x, z, r: rr(8, 12), h: cliffTop(-nx, -nz, u) * rr(0.72, 1.3), sky: true }); }
  }
  /* ---------------- THE ELDERS: a few trees older than the temple, standing alone where the eye needs something to measure by ---------------- */
  for (const [x, z, h] of [[-68, 150, 50], [44, 112, 42], [-44, 48, 47], [-34, -46, 52], [46, -38, 42], [96, 72, 48], [-88, 104, 42], [70, -112, 50], [-86, 4, 46], [54, -6, 38], [160, 6, 46], [-24, -112, 44], [-176, 20, 50]]){ const r = h * 0.045; if (Math.max(Math.abs(landY(x+2,z)-landY(x-2,z)),Math.abs(landY(x,z+2)-landY(x,z-2)))>2.8 || wet(x, z, r * 2) || onRoad(x, z, r * 2)) continue; put({ t: 'elder', x, z, y: landY(x, z) - 0.2, h, r }); keepC(x, z, r * 3.4); }

  /* ---------------- THE WOODS: thick at the edges, open toward the middle ---------------- */
  const trees = [];
  const tree = (x, z, big) => {
    if (Math.abs(x) > 180 || Math.abs(z) > 180 || Math.max(Math.abs(landY(x+1.5,z)-landY(x-1.5,z)),Math.abs(landY(x,z+1.5)-landY(x,z-1.5)))>1.7 || !free(x, z, 1.6) || trees.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + big)) return;
    if (pieces.some(p => (p.t === 'elder' && Math.hypot(x - p.x, z - p.z) < p.r * 5) || (p.t === 'knoll' && Math.hypot((x - p.x) / p.a, (z - p.z) / p.b) < 1.1) || ((p.t === 'spire'||p.t==='tythonspire') && Math.hypot(x - p.x, z - p.z) < p.r + 2))) return;
    trees.push([x, z, big]);
    const broad = z > 30 && x > -70 && R() < 0.45, y = landY(x, z) - 0.15, h = broad ? rr(9, 14) : 12 + 14 * R() ** 1.4;
    put(broad ? { t: 'broadleaf', x, z, y, h, r: h * rr(0.36, 0.42) } : { t: 'pine', x, z, y, h, r: h * rr(0.18, 0.215) });
  };
  for (let i = 0; i < 4600 && trees.length < 620; i++){
    const x = rr(-181, 181), z = rr(-181, 181), open = z > -90 ? 1 - 0.93 * Math.exp(-(((x - 4) / 58) ** 2)) : 1, out = Math.max(Math.abs(x), Math.abs(z)) / 181, wood = Math.sin(x * 0.036 + 1.2) * Math.cos(z * 0.031 - 0.6);
    if (R() < 0.05 + Math.pow(out, 4) * 0.6 + Math.max(0, wood) * 0.8 && R() < open) tree(x, z, 2.9);
  }
  for (let i = 0; i < 90; i++){ const x = rr(-176, 176), z = rr(-176, 176); if (free(x, z, 1.5) && !trees.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) put({ t: 'crag', x, z, y: landY(x, z) - 0.2, r: rr(0.7, 1.8), h: rr(0.9, 3) }); }
  for (let i = 0; i < 60; i++){ const x = rr(-170, 170), z = rr(-170, 170); if (!wet(x, z, 6)) put({ t: 'flowers', x, z, r: rr(4, 7), n: 26 }); }
  return { pieces, roads: roads.map(([l, w]) => [l, w]), water, tythonTerrain:true };
}
