// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALT FLATS OF ORVANE, as a PLAN (data/zones.js ZONES.orvane; where everything stands is data/zone-orvane.js). Nine hundred metres
// of open salt with six places on it, laid out for a speeder: long clear runs, something tall to steer by from anywhere, and things to
// ride through, round and over.
//   · Salt Hollow, the wreck, the salt works, the mirror and the long bones are set down whole (orvane-sets.js), not chunk by chunk;
//   · the houses that ring the town, the yard, the mine and the covert are pieces here (kinds in orvane-kit.js, looks in orvane-look.js);
//   · the salt itself is flat, but for its swells: a swell is ground, and a ramp.
// Nothing solid stands on a road, and nothing small and solid stands in the open: at a hundred and twenty kilometres an hour you only
// ever hit what you saw coming.

import { planContext } from './plan-kit.js';
import { onThinSalt, ORVANE_LIFE, ROADS, TOWN, MESAS, ARCHES, HILLS, WRECK, MIRROR, BONES, WORKS } from '../../data/zone-orvane.js';

export const offLine = (line, x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++){ const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };

export function planOrvane(Z){
  const ctx = planContext(Z.seed), { R, rr, put, keep, keepC, pieces } = ctx;
  const onRoad = (x, z, pad = 0) => ROADS.some(([l, w]) => offLine(l, x, z) < w + pad);
  const free = (x, z, r) => !onRoad(x, z, r + 1.5) && ctx.clear(x - r, z - r, x + r, z + r);

  /* ---------------- the land ---------------- */
  for (const [x, z, a, b, h] of HILLS){ put({ t: 'hill', x, z, a, b, h, sky: true }); keep(x - a, z - b, x + a, z + b); }
  for (const [x, z, r, h] of MESAS){ put({ t: 'mesa', x, z, r, h, sky: true }); keepC(x, z, r * 1.35); }
  for (const [x, z, w, h, yaw] of ARCHES){ put({ t: 'rockarch', x, z, w, h, yaw, sky: true }); keepC(x, z, w + 12); }

  /* ---------------- what is set down whole ---------------- */
  keepC(0, 0, TOWN + 2); keep(-190, -88, -40, 88); keepC(WRECK.at[0], WRECK.at[1], WRECK.half + 14);
  keep(MIRROR.x - MIRROR.a - 6, MIRROR.z - MIRROR.b - 6, MIRROR.x + MIRROR.a + 6, MIRROR.z + MIRROR.b + 6); keep(BONES.x - 160, BONES.z - 46, BONES.x + 170, BONES.z + 46);
  for (const w of Z.waystones){ keepC(w.x, w.z, 5); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); }

  /* ---------------- SALT HOLLOW'S OUTER HOUSES: two loose rows on the three sides that are not salt works ---------------- */
  for (const [nx, nz] of [[0, -1], [1, 0], [0, 1]]) for (const [d, gap] of [[49, 12.5], [62, 15], [76, 21]]) for (let u = -d; u <= d; u += gap){
    const t = u + rr(-2, 2), o = d + rr(-1.6, 1.6), hx = rr(3, 4.6), hz = rr(3, 4.4), x = nx ? nx * o : t, z = nz ? nz * o : t, r = Math.max(hx, hz) + 0.8;
    if (x < -44 && Math.abs(z) < 92) continue;
    if (Math.abs(x) < 10 || Math.abs(z) < 10 || R() < 0.14 || !free(x, z, r)) continue;
    const k = R(); put({ t: 'adobe', x, z, hx, hz, h: rr(3.4, 5.4), tone: R() * 4 | 0, dome: k < 0.36, tower: k > 0.8 ? rr(3, 4.6) : 0, f: Math.abs(x) > Math.abs(z) ? [-Math.sign(x), 0] : [0, -Math.sign(z)], lit: R() < 0.5 }); keepC(x, z, r + 1);
    if (R() < 0.3){ const cx = x + (nz ? hx + 1.6 : 0), cz = z + (nx ? hz + 1.6 : 0); if (free(cx, cz, 1.3)){ put({ t: 'crates', x: cx, z: cz, n: 2, yaw: 0 }); keepC(cx, cz, 1.4); } }
  }
  for (const [x, z, h] of [[46, 14, 11], [44, -15, 13], [-14, 47, 12], [15, 55, 10], [-46, 48, 14], [-18, -56, 12], [70, 20, 11]]) if (free(x, z, 0.6)){ put({ t: 'palm', x, z, h }); keepC(x, z, 1); }

  /* ---------------- THE WIDOW'S HOUSE, at the far end of her salt works ---------------- */
  put({ t: 'adobe', x: -222, z: -16, hx: 7, hz: 5.4, h: 5.4, tone: 0, dome: true, tower: 0, f: [0, 1], lit: true, big: true });
  put({ t: 'adobe', x: -236, z: -20, hx: 3.6, hz: 6, h: 3.6, tone: 2, dome: false, tower: 0, f: [1, 0], lit: false }); put({ t: 'adobe', x: -206, z: -24, hx: 4, hz: 4, h: 3.8, tone: 1, dome: false, tower: 4, f: [0, 1], lit: true });
  for (const [x, z] of [[-214, -8.4], [-229, -9]]) put({ t: 'crates', x, z, n: 2, yaw: 0 }); put({ t: 'palm', x: -231, z: -5, h: 12 }); put({ t: 'palm', x: -212, z: 26, h: 10 }); keep(-246, -34, -196, 30);

  /* ---------------- THE SKIFF YARD: hulls in rows, two long sheds, a gantry ---------------- */
  keep(-392, -270, -300, -196);
  for (const [x, z, yaw, k] of [[-352, -214, 0.2, 0], [-342, -214, 0.2, 1], [-332, -215, 0.2, 2], [-352, -238, 0.2, 1], [-341, -239, 0.2, 0], [-318, -254, 1.7, 2]]) put({ t: 'warskiff', x, z, yaw, k, bare: k === 1 });
  put({ t: 'longshed', x: -372, z: -226, hx: 7, hz: 15, h: 6.4 }); put({ t: 'longshed', x: -346, z: -262, hx: 15, hz: 6, h: 5.6 });
  put({ t: 'gantry', x: -330, z: -238, w: 7, h: 10 });
  for (const [x, z] of [[-361, -206], [-338, -214], [-362, -246], [-326, -262], [-308, -232]]) put({ t: 'crates', x, z, n: 3, yaw: 0 });
  for (const [x, z] of [[-312, -246], [-364, -250]]) put({ t: 'spoil', x, z, r: 3.4, h: 2.4, scrap: true });

  /* ---------------- THE RED MINE: a timbered mouth in the foot of the table, the track out, what they dug heaped beside it ---------------- */
  keep(296, 176, 366, 232); keep(318, 150, 340, 180);
  put({ t: 'minehead', x: 334, z: 218 }); put({ t: 'rails', x: 334, z: 189, len: 46, alongX: false });
  for (const [x, z] of [[334, 176], [334, 196.5]]) put({ t: 'orecart', x, z });
  for (const [x, z, r, h] of [[352, 196, 8, 6.4], [362, 184, 6, 4.6], [350, 180, 4.6, 3.4], [306, 212, 7, 5.4]]) put({ t: 'spoil', x, z, r, h });
  put({ t: 'gantry', x: 344, z: 168, w: 6, h: 9, wheel: true }); put({ t: 'adobe', x: 304, z: 190, hx: 3.6, hz: 5, h: 3.8, tone: 2, dome: false, tower: 0, f: [1, 0], lit: false });
  for (const [x, z] of [[326.5, 210], [341.5, 210], [327, 186], [341, 172]]) put({ t: 'lamp', x, z, h: 3.4 });
  for (const [x, z] of [[322, 178], [316, 206]]) put({ t: 'crates', x, z, n: 3, yaw: 0 });

  /* ---------------- THE BURNED COVERT: what is left of a clan's houses between three tables, and a row of names somebody keeps ---------------- */
  keep(-322, 262, -220, 336);
  for (const [x, z, r, a] of [[-268, 282, 5.4, 0.9], [-286, 300, 6, 2.2], [-262, 306, 5, -0.6], [-284, 326, 5.2, 2.8], [-246, 318, 4.6, -1.4], [-300, 268, 5, 1.4]]) put({ t: 'husk', x, z, r: r + 0.8, h: 5, a });
  for (let i = 0; i < 9; i++) put({ t: 'namestone', x: -338 + Math.cos(-1.03 + i * 0.055) * 54.5, z: 330 + Math.sin(-1.03 + i * 0.055) * 54.5, h: 1.5 + (i * 5 % 4) * 0.2 });
  put({ t: 'brazier', x: -292.3, z: 294.3 }); for (const [x, z] of [[-272, 296], [-254, 292]]) put({ t: 'crates', x, z, n: 2, yaw: 0 });

  /* ---------------- WAYMARKS down both sides of every road ---------------- */
  for (const [line, w] of ROADS){
    let left = 34, side = 1;
    for (let i = 1; i < line.length; i++){
      const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; let d = left;
      for (; d < l; d += 27){ side = -side; const x = ax + dx * d - dz * side * (w + 3), z = az + dz * d + dx * side * (w + 3); if (Math.max(Math.abs(x), Math.abs(z)) > 50 && !onRoad(x, z, 1.4) && !(x > -188 && x < -40 && Math.abs(z) < 60) && ctx.clear(x - 0.3, z - 0.3, x + 0.3, z + 0.3)) put({ t: 'waymark', x, z, h: rr(3.4, 4.2), yaw: Math.atan2(dx, dz), c: R() * 4 | 0 }); }
      left = d - l;
    }
  }
  /* ---------------- standing stones and moisture masts out in the open: big enough to see from the far side of the flats ---------------- */
  for (let i = 0; i < 300 && i >= 0; i++){
    const x = rr(-455, 455), z = rr(-455, 455), mast = R() < 0.3, r = mast ? 0.8 : rr(1.6, 4.6); if (!free(x, z, r + 6) || Math.hypot(x, z) < 96) continue;
    keepC(x, z, r + 12);
    if (mast) put({ t: 'mast', x, z, h: rr(8, 12) }); else { put({ t: 'crag', x, z, r, h: r * rr(1.1, 2.6) }); if (R() < 0.5) put({ t: 'crag', x: x + r * 1.7, z: z + r * rr(-0.8, 0.8), r: r * 0.6, h: r * rr(0.7, 1.2) }); }
  }
  // (nothing stands on the thin salt: it would have gone through. Nor on a trail somebody rode: they went round it)
  const ridden = ORVANE_LIFE.quests.flatMap(q => (q.steps || []).flatMap(s => s.line ? [s.line, ...(s.others || []).map(o => o.line)] : []));
  for (let i = pieces.length; i--;) if ((pieces[i].t === 'crag' || pieces[i].t === 'mast') && (onThinSalt(pieces[i].x, pieces[i].z, 12) || ridden.some(l => offLine(l, pieces[i].x, pieces[i].z) < pieces[i].r + 7 || pieces[i].t === 'mast' && offLine(l, pieces[i].x, pieces[i].z) < 8))) pieces.splice(i, 1);
  // (for the map alone: the salt works' ponds and the mirror)
  const marks = [{ t: 'lake', x: MIRROR.x, z: MIRROR.z, a: MIRROR.a, b: MIRROR.b }];
  for (let c = 0; c < WORKS.cols; c++) for (const s of [-1, 1]) for (let r = 0; r < WORKS.rows; r++){ const x1 = -TOWN - 5.5 - c * 20.2, z = s * (6 + r * 13.2); marks.push({ t: 'brine', x0: x1 - 18, x1, z0: Math.min(z, z + s * 11), z1: Math.max(z, z + s * 11), col: ['#3fa8a4', '#d97a8c', '#7cc4b4', '#c4566c', '#e8a49c'][(c + r * 2) % 5] }); }
  return { pieces, marks, roads: ROADS.map(([l, w]) => [l, w]), water: [] };
}
