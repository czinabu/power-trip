// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KHEL DAR BY NIGHT, as a PLAN (data/zones.js ZONES.kheldar; the streets, the line and the great things are data/zone-kheldar.js). The towers,
// their windows and every sign are set down whole (kheldar-sets.js); here is where each building stands and what is in the street:
//   · the landing, the canal and the bridge over it; the avenue; the night market under the ship;
//   · six quarters round it: the low town under water (west), the docks (east), the old sandstone town (north-west), the Long Odds
//     (north-east), the stacks (south-west) and the Guild's row (south-east); the governor's tower at the north end;
//   · every block between the streets cut into lots and built on, with alleys between.
// A building's front is whichever side has a street in front of it, and that is where its door, its light and its signs go.

import { planContext } from './plan-kit.js';
import { offLine } from './orvane-plan.js';
import { BEATS, BAYS, CANAL, HILLS, LINE, MARKET, ODDS, PUMP, ROADS, SIGHTS, FOLK, TOWER, WATER, landY } from '../../data/zone-kheldar.js';

/* how each quarter is built: [widest lot, share with an alley beside it, lowest, tallest, share of towers over that, what stands there] */
const STYLE = {
  landing: [17, 0.35, 9, 17, 0.06, 'block'], avenue: [17, 0.3, 15, 34, 0.3, 'block'], market: [16, 0.3, 14, 30, 0.35, 'block'], sinks: [10.5, 0.75, 4.2, 9, 0, 'shanty'],
  docks: [22, 0.4, 7, 13, 0, 'shed'], old: [13, 0.6, 5, 10.5, 0, 'house'], stacks: [14, 0.55, 5, 13, 0, 'stack'], guild: [16, 0.45, 10, 24, 0.14, 'block'],
  odds: [19, 0.3, 18, 46, 0.32, 'block'], seat: [20, 0.3, 24, 52, 0.4, 'block'],
};
export const onRoad = (x, z, pad = 0) => ROADS.some(([l, w]) => offLine(l, x, z) < w + pad);
/* a soldier's beat, kept clear of anything loose for two abreast */
const onBeat = (x, z, pad = 0) => BEATS.some(b => offLine(b.path, x, z) < 1.75 + pad);
/* the line's middle: [x, z] and the way it runs, s metres along it */
export const lineLen = () => { const L = LINE, w = 2 * (L.x - L.r), d = L.z1 - L.z0 - 2 * L.r; return 2 * w + 2 * d + 2 * Math.PI * L.r; };
export function lineAt(s){
  const L = LINE, w = 2 * (L.x - L.r), d = L.z1 - L.z0 - 2 * L.r, c = Math.PI / 2 * L.r; s = ((s % lineLen()) + lineLen()) % lineLen();
  // clockwise from the west end of the south side, seen from above: east along the south, north up the east…
  const legs = [[-L.x + L.r, L.z1, 1, 0, w], [L.x, L.z1 - L.r, 0, -1, d], [L.x - L.r, L.z0, -1, 0, w], [-L.x, L.z0 + L.r, 0, 1, d]];
  for (const [x, z, dx, dz, len] of legs){
    if (s < len) return [x + dx * s, z + dz * s, dx, dz]; s -= len;
    if (s < c){ const a = s / L.r, ex = x + dx * len, ez = z + dz * len, nx = dz, nz = -dx, S = Math.sin(a), C = 1 - Math.cos(a); return [ex + dx * L.r * S + nx * L.r * C, ez + dz * L.r * S + nz * L.r * C, dx * Math.cos(a) + nx * Math.sin(a), dz * Math.cos(a) + nz * Math.sin(a)]; } s -= c;
  }
  return [legs[0][0], legs[0][1], 1, 0];
}

export function planKheldar(Z){
  const ctx = planContext(Z.seed), { R, rr, put, keep, keepC, reserved } = ctx;
  const style = (x, z) => { for (const d of Z.districts) if (x >= d.x0 && x < d.x1 && z >= d.z0 && z < d.z1) return d.id; return 'avenue'; };
  const free = (x, z, r) => ctx.clear(x - r, z - r, x + r, z + r), set = (p, r) => { put(p); keepC(p.x, p.z, r); return p; }, maybe = (p, r) => free(p.x, p.z, r) ? set(p, r) : null;

  /* ---------------- ground nothing is built on ---------------- */
  for (const [l, w] of ROADS) for (let i = 1; i < l.length; i++) keep(Math.min(l[i - 1][0], l[i][0]) - w, Math.min(l[i - 1][1], l[i][1]) - w, Math.max(l[i - 1][0], l[i][0]) + w, Math.max(l[i - 1][1], l[i][1]) + w);
  keep(MARKET.x - MARKET.a, MARKET.z - MARKET.b, MARKET.x + MARKET.a, MARKET.z + MARKET.b);
  keep(-22, 186, 22, 240); keep(-240, CANAL.z - CANAL.w, 240, CANAL.z + CANAL.w); for (const [x, z, a, b, h] of HILLS){ put({ t: 'hill', x, z, a, b, h, sky: true }); keep(x - a, z - b, x + a, z + b); }
  { const L = LINE, w = 5; keep(-L.x - w, L.z0 - w, -L.x + w, L.z1 + w); keep(L.x - w, L.z0 - w, L.x + w, L.z1 + w); keep(-L.x, L.z0 - w, L.x, L.z0 + w); keep(-L.x, L.z1 - w, L.x, L.z1 + w); }
  keep(-34, -240, 34, -182); keepC(ODDS.x, ODDS.z, ODDS.r + 7); for (const [x, z, r] of BAYS) keepC(x, z, r + 5); keepC(PUMP.x, PUMP.z, PUMP.r + 7);
  for (const s of [...SIGHTS, ...FOLK]) keepC(s.at[0], s.at[1], 3.4);
  for (const w of Z.waystones){ keepC(w.x, w.z, 5); put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate }); }
  for (const s of Z.life.secrets) keepC(s.at[0], s.at[1], 4);

  /* ---------------- THE LANDING ---------------- */
  put({ t: 'pad', x: 0, z: 214, r: 10 }); put({ t: 'shuttle', x: 0, z: 219, yaw: 0 }); for (const [x, z] of [[-15, 206], [16, 204], [-16, 226]]) put({ t: 'crates', x, z, n: 3, yaw: 0 });

  for (const s of [-1, 1]) for (let z = 117; z < 176; z += 2.6) put({ t: 'parapet', x: s * 10.4, z, hz: 1.32, h: landY(s * 10.4, z) + 1.15 });   // the bridge's sides

  /* ---------------- THE MARKET: rings of stalls round an open middle, everybody's back to somebody else's ---------------- */
  for (const [k, n] of [[0.42, 10], [0.66, 18], [0.88, 24]]) for (let i = 0; i < n; i++){
    const a = (i + (k > 0.6 ? 0.5 : 0)) / n * Math.PI * 2, x = MARKET.x + Math.sin(a) * MARKET.a * k, z = MARKET.z + Math.cos(a) * MARKET.b * k;
    if (Math.abs(x) < 7.5 || Math.abs(z + 6) < 5 || onBeat(x, z, 2.2) || [...SIGHTS, ...FOLK, ...Z.waystones.map(w => ({ at: [w.x, w.z] }))].some(s => Math.hypot(s.at[0] - x, s.at[1] - z) < 5)) continue;
    put({ t: 'stall', x, z, hx: rr(1.8, 2.5), hz: 1.3, face: Math.cos(a) * (k > 0.6 ? -1 : 1) > 0 ? 1 : -1, cloth: R() * 4 | 0 });
  }
  put({ t: 'holo', x: MARKET.x, z: MARKET.z - 2, r: 4.2, sky: true });
  for (const [x, z] of [[-48, 24], [48, 24], [-48, -32], [48, -32], [-30, 38], [30, 38], [-26, -45], [26, -45]]) put({ t: 'lampmast', x, z, h: 15, sky: true });

  /* ---------------- THE LINE ---------------- */
  for (let s = 0, n = Math.round(lineLen() / 15); s < n; s++){
    const [x, z, dx, dz] = lineAt((s + 0.5) * lineLen() / n); if (onRoad(x, z, 0.4) || onBeat(x, z, 0.8)) { for (const e of [-1, 1]){ const px = x + dx * 7.5 * e, pz = z + dz * 7.5 * e; if (!onRoad(px, pz, 1.2) && !onBeat(px, pz, 0.8)){ put({ t: 'pylon', x: px, z: pz, h: LINE.y - 0.6, dx, dz }); break; } } continue; } put({ t: 'pylon', x, z, h: LINE.y - 0.6, dx, dz });
  }

  /* ---------------- THE GOVERNOR'S FORECOURT ---------------- */
  for (const s of [-1, 1]){ put({ t: 'barricade', x: s * 17, z: -183, hx: 5, hz: 0.5 }); put({ t: 'barricade', x: s * 11.5, z: -160, hx: 2, hz: 0.45 }); put({ t: 'floodmast', x: s * 25, z: -184, h: 13, sky: true }); }

  /* ---------------- THE LOW TOWN ---------------- */
  keepC(PUMP.x, PUMP.z + 13, 3); put({ t: 'pump', x: PUMP.x, z: PUMP.z, r: PUMP.r, h: PUMP.h, sky: true });
  for (let i = 0; i < 60; i++){ const x = rr(WATER.x0 + 8, WATER.x1 - 4), z = rr(WATER.z0 + 4, WATER.z1 - 4); if (onRoad(x, z, -0.6) && !onRoad(x, z, -2.4) && [...FOLK, ...SIGHTS, ...Z.waystones.map(w => ({ at: [w.x, w.z] }))].every(s => Math.hypot(s.at[0] - x, s.at[1] - z) > 6)) put({ t: 'punt', x, z, yaw: Math.round(R() * 2) * Math.PI / 2 + rr(-0.2, 0.2) }); }

  /* ---------------- THE DOCKS ---------------- */
  BAYS.forEach(([x, z, r], i) => put({ t: 'bay', x, z, r, h: 6.5, ship: ['freighter', 'lighter', 'freighter'][i], gate: Math.PI * 1.5, sky: true }));   // (each open to the west, where the road is)
  for (const [x, z, h] of [[194, 24, 22], [194, -34, 24]]) if (free(x, z, 6)) set({ t: 'crane', x, z, hx: 9, h, alongX: true, sky: true }, 6);
  for (const [x, z, hx, hz] of [[214, 40, 9, 11], [216, -56, 9, 13]]) set({ t: 'shed', x, z, hx, hz, h: 10, f: 1 }, Math.max(hx, hz) + 1);

  /* ---------------- THE LONG ODDS ---------------- */
  put({ t: 'odds', x: ODDS.x, z: ODDS.z, r: ODDS.r, h: ODDS.h, sky: true });

  /* ---------------- every block between the streets ---------------- */
  // which side of a building has open street in front of it (bits: 1 east, 2 west, 4 south, 8 north)
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], open = (x, z) => onRoad(x, z, 0.2) || (Math.abs(x) < 22.5 && z > 185) || Math.abs(z - CANAL.z) < CANAL.w || ((x - MARKET.x) / (MARKET.a + 2)) ** 2 + ((z - MARKET.z) / (MARKET.b + 2)) ** 2 < 1.7 && Math.abs(x) < MARKET.a && Math.abs(z - MARKET.z) < MARKET.b;
  const fronts = (cx, cz, hx, hz) => SIDES.reduce((f, [nx, nz], i) => open(cx + nx * (hx + 2.2), cz + nz * (hz + 2.2)) ? f | 1 << i : f, 0);
  const build = (x0, z0, x1, z1) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, id = style(cx, cz), [, , lo, hi, tall, t] = STYLE[id], inset = t === 'house' || t === 'shanty' ? 0.7 : 0.3, hx = (x1 - x0) / 2 - inset, hz = (z1 - z0) / 2 - inset, thin = Math.min(hx, hz);
    if (thin < 1.7) return; const f = fronts(cx, cz, hx, hz), tone = R() * 6 | 0, h = rr(lo, hi);
    if (t === 'house'){ const p = put({ t, x: cx, z: cz, hx, hz, h, tone: tone % 3 }); if (R() < 0.3 && thin > 3) p.dome = thin * rr(0.5, 0.72); else if (R() < 0.1 && thin > 3) p.bits = [[0, 0, 0.9, 1.1]]; return; }
    if (t === 'shanty'){ put({ t, x: cx, z: cz, hx, hz, h: R() < 0.5 ? h : h * 0.6, tone, f }); return; }
    if (t === 'stack'){ if (thin < 2.4) return; put({ t, x: cx, z: cz, hx, hz, n: 2 + (R() * 4 | 0), tone, f }); return; }
    if (t === 'shed'){ put({ t, x: cx, z: cz, hx, hz, h, tone, f }); return; }
    const p = put({ t: 'block', x: cx, z: cz, hx, hz, h: Math.max(6.5, thin < 3 ? h * 0.55 : h), tone, f, d: id });
    if (thin > 4.6 && R() < tall) p.up = { hx: hx * rr(0.62, 0.8), hz: hz * rr(0.62, 0.8), h: h * rr(1.7, 3) };   // a tower standing on it
  };
  const lots = (x0, z0, x1, z1, depth) => {
    const w = x1 - x0, d = z1 - z0; if (w < 4.2 || d < 4.2) return; const S = STYLE[style((x0 + x1) / 2, (z0 + z1) / 2)], m = S[0];
    if ((w > m || d > m) && depth < 9){ const gap = R() < S[1] ? rr(3, 4.2) : 0, k = rr(0.4, 0.6);
      if (w >= d){ const c = x0 + w * k; lots(x0, z0, c - gap / 2, z1, depth + 1); lots(c + gap / 2, z0, x1, z1, depth + 1); } else { const c = z0 + d * k; lots(x0, z0, x1, c - gap / 2, depth + 1); lots(x0, c + gap / 2, x1, z1, depth + 1); } return; }
    build(x0, z0, x1, z1);
  };
  // cut the ground kept clear out of the whole square, a rectangle at a time, and build on what is left
  const list = [...reserved], carve = (x0, z0, x1, z1, i) => {
    if (x1 - x0 < 4.2 || z1 - z0 < 4.2) return;
    for (; i < list.length; i++){ const k = list[i]; if (x0 >= k.x1 || x1 <= k.x0 || z0 >= k.z1 || z1 <= k.z0) continue;
      const a = Math.max(x0, k.x0), b = Math.min(x1, k.x1), c = Math.max(z0, k.z0), d = Math.min(z1, k.z1);
      // (a small thing kept clear inside a block takes a yard out of it, open to the nearest street)
      carve(x0, z0, x1, c, i + 1); carve(x0, d, x1, z1, i + 1); carve(x0, c, a, d, i + 1); carve(b, c, x1, d, i + 1); return; }
    lots(x0, z0, x1, z1, 0);
  };
  // (quarter by quarter, so no lot is half one thing and half another)
  const E = SIZE / 2 - 3, cutX = [-E, -118, -58, 0, 60, 118, E], cutZ = [-E, -112, -6, 104, E];
  for (let i = 1; i < cutX.length; i++) for (let j = 1; j < cutZ.length; j++) carve(cutX[i - 1], cutZ[j - 1], cutX[i], cutZ[j], 0);
  const built = ctx.pieces.filter(p => p.hx && ['block', 'house', 'shanty', 'stack', 'shed'].includes(p.t)).map(p => [p.x - p.hx, p.z - p.hz, p.x + p.hx, p.z + p.hz]);
  const clearOf = (x, z, r) => !built.some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);

  /* ---------------- what is in the street: lamps down both sides, crates and bins in the corners ---------------- */
  for (const [l, w] of ROADS) for (let i = 1; i < l.length; i++){ const [ax, az] = l[i - 1], [bx, bz] = l[i], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let s = 9, k = 0; s < len - 6; s += 19, k++){ const e = k % 2 ? 1 : -1, x = ax + ux * s - uz * e * (w - 0.7), z = az + uz * s + ux * e * (w - 0.7); const road = ROADS.filter(([q, v]) => offLine(q, x, z) < v + 0.6).length; if (road > 1 || onBeat(x, z, 0.3) || Math.abs(z - HILLS[0][1]) < 34 && Math.abs(x) < 30 || Math.hypot((x - MARKET.x) / MARKET.a, (z - MARKET.z) / MARKET.b) < 1 || !clearOf(x, z, 0.4) || Z.waystones.some(q => Math.hypot(q.x - x, q.z - z) < 4) || [...FOLK, ...SIGHTS].some(q => Math.hypot(q.at[0] - x, q.at[1] - z) < 2.4)) continue; put({ t: 'lamp', x, z, h: 5.2 }); }
  }
  for (let i = 0; i < 900; i++){ const x = rr(-232, 232), z = rr(-232, 232); if (onRoad(x, z, -1.6) || !clearOf(x, z, 1.3) || clearOf(x, z, 2.6) || Math.hypot((x - MARKET.x) / MARKET.a, (z - MARKET.z) / MARKET.b) < 1.05 || !free2(x, z)) continue; if (onBeat(x, z, 1.4)) continue; if (R() < 0.4) put({ t: 'crates', x, z, n: 1 + (R() * 2 | 0), yaw: 0 }); }
  function free2(x, z){ return !ctx.pieces.some(p => (p.t === 'crates' || p.t === 'lamp' || p.t === 'pylon' || p.t === 'waystone') && Math.hypot(p.x - x, p.z - z) < 5) && [...FOLK, ...SIGHTS].every(q => Math.hypot(q.at[0] - x, q.at[1] - z) > 4) && BAYS.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + 5) && Math.hypot(ODDS.x - x, ODDS.z - z) > ODDS.r + 5 && Math.hypot(PUMP.x - x, PUMP.z - z) > PUMP.r + 4 && !(Math.abs(x) < 36 && z < -180) && !(Math.abs(x) < 30 && Math.abs(z - 146) < 34); }
  return { pieces: ctx.pieces, roads: ROADS.map(([l, w]) => [l, w]), marks: [{ t: 'brine', ...WATER }, { t: 'brine', x0: -240, x1: -20, z0: CANAL.z - CANAL.w, z1: CANAL.z + CANAL.w }, { t: 'brine', x0: 20, x1: 240, z0: CANAL.z - CANAL.w, z1: CANAL.z + CANAL.w }], water: [] };
}
const SIZE = 480;
