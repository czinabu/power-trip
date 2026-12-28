// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CURIOSITIES ON THE MAPS (data/curios.js has what and where, world/curio-models.js the shapes, game/curios.js the looking). Put down
// as the arena is built, after its walls, perches, cover and routes and before the last colliders, the pathing and the bake, so one is
// scenery like any other: solid, walked round, and drawn in the same merged pieces.
//
// IT FITS OR IT STAYS AWAY: from its hint the search goes out ring by ring to the first level ground where the whole of it stands a
// lane clear of every wall and off every mission point, road, door, drum, vent and hazard. Its front turns toward the middle of the map.
// No room within `reach`: it isn't there (shared.curios.dropped says so; npm run smoke:curios fails on it).

import { shared, solids, vents, barrels, hazardZones } from '../state.js';
import { curiosOn } from '../data/curios.js';
import { keepPoints } from './coverfill.js';
import { moundY } from './collision.js';
import { zoneStreaming, zonePlan } from './zone-stream.js';
import { curioKit, MAKE } from './curio-models.js';

const LANE = 2.4, EDGE = 2.2, KEEP = 3.2, REACH = 26;   // m: clear all round, in from the map's edge, off a mission point, how far from its hint

const gap = (c, x0, x1, z0, z1) => { const hx = c.box ? c.hx : c.r, hz = c.box ? c.hz : c.r; return Math.hypot(Math.max(0, x0 - c.x - hx, c.x - hx - x1), Math.max(0, z0 - c.z - hz, c.z - hz - z1)); };
const segGap = ([ax, az], [bx, bz], x, z) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const inWay = (c) => !c.mound && (c.y0 || 0) < 4 && !(c.climbable && c.h <= 0.3);
function ground(x, z){
  let y = 0;
  for (const c of solids){
    if (c.mound){ const h = moundY(c, x, z); if (h > y) y = h; }
    else if (c.climbable && !c.y0 && c.h <= 0.3 && (c.box ? Math.abs(x - c.x) <= c.hx && Math.abs(z - c.z) <= c.hz : Math.hypot(x - c.x, z - c.z) <= c.r)) y = Math.max(y, c.h);
  }
  return y;
}

export function buildCurios(L){
  shared.curios = { placed: [], dropped: [] };
  if (L.cut || L.ride || L.quiet) return;
  for (const E of curiosOn(L.layout)){
    const K = curioKit(), step = MAKE[E.make](K), H = shared.arenaHalf, HZ = shared.arenaHalfZ || H;
    const S = K.solids, b = { x0: Math.min(...S.map(s => s.x - s.hx)), x1: Math.max(...S.map(s => s.x + s.hx)), z0: Math.min(...S.map(s => s.z - s.hz)), z1: Math.max(...S.map(s => s.z + s.hz)) };
    const spot = Array.isArray(E.spot) ? E.spot : E.spot && E.spot[L.layout], hint = spot ? (shared.spreadAt || ((x, z) => [x, z]))(...spot) : [E.at[0] * H, E.at[1] * HZ];
    const at = findRoom(L, hint, b, H, HZ);
    if (!at){ shared.curios.dropped.push(E.id); continue; }
    const [x, z, q, y] = at, c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q];
    K.root.position.set(x, y, z); K.root.rotation.y = q * Math.PI / 2; K.root.userData.passThrough = true;   // (its colliders are its own, below)
    shared.arenaGroup.add(K.root);
    for (const o of S){ const { x: ox, z: oz, hx, hz, h, ...more } = o; solids.push({ ...more, x: x + ox * c + oz * s, z: z - ox * s + oz * c, hx: q % 2 ? hz : hx, hz: q % 2 ? hx : hz, h: y + h }); }
    // the box it stands in (for how near you are), and its front
    const r = [[b.x0, b.z0], [b.x1, b.z1]].map(([ox, oz]) => [x + ox * c + oz * s, z - ox * s + oz * c]);
    shared.curios.placed.push({ E, x, z, y, q, c, s, step, root: K.root, x0: Math.min(r[0][0], r[1][0]), x1: Math.max(r[0][0], r[1][0]), z0: Math.min(r[0][1], r[1][1]), z1: Math.max(r[0][1], r[1][1]) });
  }
}

function findRoom(L, [hx, hz], b, H, HZ){
  const keeps = keepPoints(L.layout).map(([x, z, r]) => [x, z, Math.min(r || 0, 2) + KEEP]);
  keeps.push([0, HZ * 0.5, 6]);   // (where you start)
  for (const h of hazardZones) keeps.push([h.cx, h.cz, (h.r || 2) + 2]);
  for (const v of vents) keeps.push([v.group.position.x, v.group.position.z, 3.5]);
  for (const d of barrels) keeps.push([d.mesh.position.x, d.mesh.position.z, 3]);
  for (const d of shared.doors || []) if (d.at) keeps.push([d.at[0], d.at[1], 5]);
  const roads = zoneStreaming() ? (zonePlan().roads || []) : [];   // (an open zone's: foes, walkers and speeders keep to them)
  const near = solids.filter(c => inWay(c) && Math.hypot(c.x - hx, c.z - hz) < REACH + 12 + Math.max(c.r || 0, c.hx || 0, c.hz || 0));
  for (let r = 0; r <= REACH; r += 1){
    const n = Math.max(1, Math.round(r * 5));
    for (let i = 0; i < n; i++){
      const a = i / n * Math.PI * 2 + r, x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r;
      // the front to the middle, along whichever side is further out
      const q = Math.abs(x) / H > Math.abs(z) / HZ ? (x > 0 ? 3 : 1) : (z > 0 ? 2 : 0);
      const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], p = [[b.x0, b.z0], [b.x1, b.z1]].map(([ox, oz]) => [x + ox * c + oz * s, z - ox * s + oz * c]);
      const x0 = Math.min(p[0][0], p[1][0]), x1 = Math.max(p[0][0], p[1][0]), z0 = Math.min(p[0][1], p[1][1]), z1 = Math.max(p[0][1], p[1][1]);
      if (x0 < -H + EDGE || x1 > H - EDGE || z0 < -HZ + EDGE || z1 > HZ - EDGE) continue;
      if (keeps.some(([kx, kz, kr]) => Math.hypot(Math.max(0, x0 - kx, kx - x1), Math.max(0, z0 - kz, kz - z1)) < kr)) continue;
      if (roads.some(([line, w]) => line.some((e, k) => k && segGap(line[k - 1], e, x, z) < w + Math.hypot(x1 - x0, z1 - z0) / 2 + 1))) continue;
      if (near.some(o => gap(o, x0, x1, z0, z1) < LANE)) continue;
      const y = ground(x, z);
      if ([[x0, z0], [x1, z0], [x0, z1], [x1, z1]].some(([gx, gz]) => Math.abs(ground(gx, gz) - y) > 0.2)) continue;
      return [x, z, q, y];
    }
  }
  return null;
}
