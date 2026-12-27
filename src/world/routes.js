// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HERO ROUTES, PLACED: the masts and cables of the Mandalorian's high line, the stones of the Jedi's Force path and the
// marked positions of the trooper's squad, laid onto whatever map was just built (data/routes.js has every number, and
// what they are). Runs after a map's own props, perches and cover (world/arena.js), in every mode that builds the map.
//
// By rule, not by hand: a map's STOPS (the places its mission sends you to, in order) are joined up. A mast stands off
// from each stop with a view of it, and a cable runs to the next one where the air between is clear; a line of stones
// leads from one stop to the next round whatever stands in between; and each stop gets two or three positions with a
// shot at it. Everything keeps off the mission's own places, the lanes its walkers and prisoners take, hazards, doors and
// the spawn. No randomness, so a map comes out the same every time and on both screens in co-op.
//
// What the game reads: shared.routes = { stops, masts: [{ i, x, z, h, stop, to: [cable…] }], cables: [{ a, b, len }],
// paths: [{ i, stones: [[x, z]…], a, b }], open(x, z): a stone may be torn up there, posts: [{ i, x, z, y, kind, stop, face, mast, low: something low in front }],
// look: the colours it's built in }

import * as THREE from 'three';
import { shared, solids } from '../state.js';
import { arenaKit } from './arenas/kit.js';
import { floorGap } from './perches.js';
import { NOT_PLACES } from './spread.js';
import { cracksAt } from './chunks.js';
import { sweepSolids, segBlockedTall, moundY } from './collision.js';
import { FRONTS } from '../data/front.js';
import { NO_ROUTES, STOPS, LINE, PATH, POST, stopsOf } from '../data/routes.js';

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const hasRoutes = (L) => !!L.layout && !L.ride && !NO_ROUTES.layouts.includes(L.layout) && !NO_ROUTES.names.test(L.layout);

/* the clearest place to look at (x, z) from, d off it, with room for the camera behind: { x, z, yaw } */
export function lookFrom(x, z, d){
  let best = null, bs = -1e9;
  for (let i = 0; i < 16; i++){
    const a = i * Math.PI / 8, ux = Math.cos(a), uz = Math.sin(a), px = x + ux * d, pz = z + uz * d, room = (k) => Math.min(floorGap(px + ux * k, pz + uz * k, solids), shared.arenaHalf - Math.abs(px + ux * k), shared.arenaHalfZ - Math.abs(pz + uz * k), 2.5);
    const sc = Math.min(room(0), room(2), room(4)) * 2 + room(0) - (segBlockedTall(px, pz, x + ux * 1.2, z + uz * 1.2, 1.2) ? 6 : 0);
    if (sc > bs + 0.01){ bs = sc; best = { x: px, z: pz, yaw: Math.atan2(-ux, -uz) }; }
  }
  return best;
}
/* the cable from mast a to mast b, at share t of the way: where the hands are */
export function cableAt(a, b, t, out = new THREE.Vector3()){
  const len = Math.hypot(b.x - a.x, b.h - a.h, b.z - a.z);
  return out.set(a.x + (b.x - a.x) * t, a.h + (b.h - a.h) * t + LINE.cable - len * LINE.sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
}

/* ---------- a mission, as its routes see it ---------- */
/* the places it sends you to in order, where it starts, every spot it uses ([x, z, r]) and the lanes its people walk
   ([ax, az, bx, bz, half width a mast keeps off it, a stone does]). Plain numbers as laid out, handed to the map with its
   level (game/mission.js startMission); buildRoutes moves them with the map. shut: doors that are there to be breached ·
   none: a mission that is only a duel, or says `routes: false` (the story has the floor) · a mission's own `clear`, a list
   of [ax, az, bx, bz, half width]: ground that has to be seen whole from the air, so no mast and no stone stands on it and
   no cable crosses over it · only: one hero's own way and no other (a training room: roomPlan) */
export function routePlan(def){
  const keep = [], lanes = [];
  const pair = (v) => Array.isArray(v) && v.length >= 2 && typeof v[0] === 'number' && typeof v[1] === 'number' && Math.abs(v[0]) < 200 && Math.abs(v[1]) < 400;
  const isLine = (v) => Array.isArray(v) && v.length > 1 && v.every(pair);
  const lane = (line, mast, stone) => { for (let i = 1; i < line.length; i++) lanes.push([line[i - 1][0], line[i - 1][1], line[i][0], line[i][1], mast, stone]); };
  const walk = (o, r, w) => {
    if (!o || typeof o !== 'object') return;
    if (pair(o)){ keep.push([o[0], o[1], r]); return; }
    if (Array.isArray(o)){ for (const v of o) walk(v, r, w); return; }
    const rr = typeof o.r === 'number' ? o.r : r;
    const ww = o.kind === 'walker' ? [6, 3.5] : o.kind === 'escort' || o.kind === 'extract' || o.kind === 'hold' ? [2.8, 2] : w;
    for (const k in o){
      const v = o[k];
      if (NOT_PLACES.includes(k)) continue;
      if (k === 'route'){ for (const leg of isLine(v) ? [v] : v || []) if (isLine(leg)) lane(leg, 3.5, 0); }   // (a quarry's run: the stones are flush with the floor until you tear them up)
      else if ((k === 'path' || k === 'walk') && isLine(v)) lane(v, ...ww);
      else if (k === 'start' && pair(v)) keep.push([v[0], v[1], 1]);
      else walk(v, k === 'spots' || k === 'from' ? 0 : rr, ww);
    }
  };
  walk({ start: def.start, route: def.route, objectives: def.objectives }, 0, [1.5, 0]);
  for (const o of def.objectives || []) if (o.kind === 'front') walk([FRONTS[o.map].back.flat().map(b => b.at), FRONTS[o.map].garrison], 3.4, [1.5, 0]);   // (what holds their line, and where your men kneel after it)
  for (const [ax, az, bx, bz, w] of def.clear || []) lanes.push([ax, az, bx, bz, w, w, true]);
  return { stops: stopsOf(def), start: def.start ? [def.start[0], def.start[1]] : null, keep, lanes, shut: (def.objectives || []).filter(o => o.kind === 'breach').map(o => o.door),
           none: def.routes === false || (def.objectives || []).every(o => o.kind === 'duel') };
}

/* a training room's: its own hero's way round the room, off every spot his lessons use (data/tutorial.js) */
export function roomPlan(hero, lessons){
  const keep = [[0, 12, 2], [0, 7, 2]], put = (v, r) => { if (Array.isArray(v) && typeof v[0] === 'number') keep.push([v[0], v[1], r]); };
  for (const L of lessons){
    put(L.start, 2);
    for (const s of L.steps){ put(s.reach, 1); put(s.mark, 1); for (const c of s.course || []) put(c.at, 1); for (const f of Array.isArray(s.spawn) ? s.spawn : []) put(f.at, 0.5); }
  }
  return { only: hero, stops: [], start: [0, 12], keep, lanes: [] };
}

/* ---------- what everything keeps off ---------- */
const segDist = (x, z, [ax, az, bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return dist(x, z, ax + dx * t, az + dz * t);
};
/* the floor as a grid of cells, each with its gap to the nearest solid thing (`MOST` m is as far as anybody asks): the
   masts, the stones and the positions are all fitted on it. The solids are laid onto the grid, never looked up cell by
   cell: a big map has ten thousand cells and a thousand solids */
const MOST = 4.2;
function floorGrid(hx, hz){
  const S = Math.max(hx, hz) > 60 ? 1.5 : 1, nx = Math.floor((hx * 2 - 4) / S), nz = Math.floor((hz * 2 - 4) / S);
  const G = { S, nx, nz, x0: -(nx - 1) * S / 2, z0: -(nz - 1) * S / 2, gap: new Float32Array(nx * nz) };
  G.at = (x, z) => { const i = Math.round((x - G.x0) / S), j = Math.round((z - G.z0) / S); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
  G.x = (k) => G.x0 + (k % nx) * S; G.z = (k) => G.z0 + Math.floor(k / nx) * S;
  // fn(k, x, z) for every cell nearer than r to solid c's square
  G.by = (c, r, fn) => {
    const ex = r + (c.mound ? Math.max(c.a, c.b) : c.box ? c.hx : c.r), ez = r + (c.mound ? Math.max(c.a, c.b) : c.box ? c.hz : c.r);
    const i1 = Math.min(nx - 1, Math.floor((c.x + ex - G.x0) / S)), j1 = Math.min(nz - 1, Math.floor((c.z + ez - G.z0) / S));
    for (let j = Math.max(0, Math.ceil((c.z - ez - G.z0) / S)); j <= j1; j++) for (let i = Math.max(0, Math.ceil((c.x - ex - G.x0) / S)); i <= i1; i++){
      const x = G.x0 + i * S, z = G.z0 + j * S;
      if (Math.abs(x - c.x) < ex && Math.abs(z - c.z) < ez) fn(j * nx + i, x, z);
    }
  };
  for (let k = 0; k < G.gap.length; k++){ const x = G.x(k), z = G.z(k); G.gap[k] = Math.min(MOST, floorGap(x, z, []), hx - Math.abs(x), hz - Math.abs(z)); }   // (no solids: the hazards, vents and drums)
  for (const c of shared.openGround ? solids.concat(shared.openGround) : solids){
    if (c.mound) G.by(c, 0, (k, x, z) => { if (moundY(c, x, z) > 0.05) G.gap[k] = Math.min(G.gap[k], 0); });
    else if (!(c.y0 > 3)) G.by(c, MOST, (k, x, z) => {
      const d = c.box ? Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hx), Math.max(0, Math.abs(z - c.z) - c.hz)) : Math.hypot(x - c.x, z - c.z) - c.r;
      if (d < G.gap[k]) G.gap[k] = d;
    });
  }
  return G;
}

/* only floor you can walk to from `spawn`: a room behind a door that is still to be breached has no way in but the door */
function shutRooms(G, spawn, shut){
  if (!shut || !shut.length) return;
  const { nx, nz } = G, seen = new Uint8Array(nx * nz), q = [G.at(spawn.x, spawn.z)];
  if (q[0] < 0) return;
  seen[q[0]] = 1;
  while (q.length){
    const k = q.pop(), i = k % nx, j = Math.floor(k / nx);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
      const x = i + di, z = j + dj, n = z * nx + x;
      if (x < 0 || z < 0 || x >= nx || z >= nz || seen[n] || G.gap[n] < 0.35) continue;
      seen[n] = 1; q.push(n);
    }
  }
  for (let k = 0; k < seen.length; k++) if (!seen[k]) G.gap[k] = 0;
}

/* ---------- the stops ---------- */
const at = (x, z) => shared.spreadAt ? shared.spreadAt(x, z) : [x, z];   // (a map built wider than it was laid out moves its places with it: world/spread.js)
function missionStops(plan){
  const out = [];
  for (const s of plan.stops){
    const d = s.door != null && (shared.doors || [])[s.door];
    if (s.door != null && !(d && d.at)) continue;
    const [x, z] = d ? d.at : at(s[0], s[1]);   // (a door already stands where the built map has it)
    if (!out.some(o => dist(o.x, o.z, x, z) < STOPS.merge)) out.push({ x, z, r: d ? 2 : Math.min(s[2] || 4, 7) });
  }
  return out.slice(0, STOPS.max);
}
function ringStops(hx, hz){
  const out = [], k = Math.min(STOPS.ring, STOPS.far / Math.min(hx, hz));   // (wide both ways: the White Field. A long hall keeps its share)
  for (let i = 0; i < STOPS.count; i++){
    const a = Math.PI / 4 + i / STOPS.count * Math.PI * 2;
    out.push({ x: Math.cos(a) * hx * k * Math.SQRT2, z: Math.sin(a) * hz * k * Math.SQRT2, r: 3, ring: true });
  }
  out.ring = true;
  return out;
}

/* ---------- the high line ---------- */
const clearSpan = (a, b, lanes) => {
  const len = dist(a.x, a.z, b.x, b.z);
  if (len < LINE.span[0] || len > LINE.span[1]) return false;
  if (lanes.some(l => l[6] && [1, 2, 3, 4, 5, 6, 7].some(i => segDist(a.x + (b.x - a.x) * i / 8, a.z + (b.z - a.z) * i / 8, l) < l[4]))) return false;   // (over ground that has to be seen whole)
  const n = 6, p = cableAt(a, b, 0), q = new THREE.Vector3();
  for (let i = 1; i <= n; i++){   // the rider's feet and their hands, all the way along
    cableAt(a, b, i / n, q);
    if (sweepSolids(p.x, p.y - LINE.hang, p.z, q.x, q.y - LINE.hang, q.z, 0.6) || sweepSolids(p.x, p.y - 0.6, p.z, q.x, q.y - 0.6, q.z, 0.6)) return false;
    p.copy(q);
  }
  return true;
};
function mastSites(L, G, keep, lanes, spawn){
  const H = LINE.low[L.layout] ?? LINE.deck, out = [], shut = new Uint8Array(G.gap.length);
  for (const c of solids) if (!c.mound && c.h > 0.2 && !(c.y0 >= H + LINE.cable + 0.5)) G.by(c, LINE.half + 0.9, (k) => { shut[k] = 1; });   // (something solid in the air a mast takes)
  for (let k = 0; k < G.gap.length; k++){
    if (shut[k] || G.gap[k] < LINE.gap) continue;
    const x = G.x(k), z = G.z(k);
    if (keep.some(([px, pz, r]) => dist(x, z, px, pz) < (r || 0) + LINE.keep) || lanes.some(l => segDist(x, z, l) < l[4])) continue;
    if (dist(x, z, spawn.x, spawn.z) < 6) continue;
    out.push({ x, z, h: H, gap: Math.min(4, G.gap[k]) });
  }
  return out;
}
/* what stands between the deck's rider and the middle of a stop (short of it: a console stands there itself) */
function mastSees(m, s){
  const d = dist(m.x, m.z, s.x, s.z) || 1, k = Math.max(0, 1 - 1.8 / d);
  return !sweepSolids(m.x, m.h + 1.5, m.z, m.x + (s.x - m.x) * k, m.h + 1.5 + (1.2 - m.h - 1.5) * k, m.z + (s.z - m.z) * k, 0.05);
}
function planLine(L, G, stops, keep, lanes, spawn){
  const sites = mastSites(L, G, keep, lanes, spawn), masts = [], cables = [];
  if (!sites.length) return { masts, cables };
  const most = LINE.max.find(([w]) => shared.arenaHalf < w)[1];
  const joined = (a, b) => cables.some(c => (c.a === a && c.b === b) || (c.a === b && c.b === a));
  const join = (a, b) => { if (!joined(a, b)) cables.push({ a, b, len: dist(a.x, a.z, b.x, b.z) }); };
  const apart = (s) => masts.every(m => dist(m.x, m.z, s.x, s.z) >= LINE.apart);
  let last = null;
  const from = [spawn, ...stops];
  stops.forEach((s, i) => {
    const near = LINE.near[0] + s.r, far = LINE.near[1] + s.r, prev = from[i];
    // a mast already standing that looks over this one too does for both
    const has = masts.find(m => dist(m.x, m.z, s.x, s.z) < far + 2 && mastSees(m, s));
    if (has){ last = has; return; }
    if (masts.length >= most) return;
    let best = null, bs = -1e9;
    for (const m of sites){
      const d = dist(m.x, m.z, s.x, s.z);
      if (d < near || d > far || !apart(m)) continue;
      // on the way in from the last place, off the straight line there
      const back = dist(m.x, m.z, prev.x, prev.z), straight = segDist(m.x, m.z, [prev.x, prev.z, s.x, s.z]);
      let sc = m.gap * 0.5 - Math.abs(d - (near + 3)) * 0.3 - back * 0.06 - (straight < 2.5 ? 2 : 0);
      if (sc + 7 <= bs) continue;
      if (mastSees(m, s)) sc += 3;
      if (last && clearSpan(last, m, lanes)) sc += 4;
      if (sc > bs){ bs = sc; best = m; }
    }
    if (!best) return;
    const m = { ...best, stop: i };
    masts.push(m);
    if (last){
      if (clearSpan(last, m, lanes)) join(last, m);
      else {   // too far, or something in the way: a mast in between, if there's room for one
        let mid = null, ms = 1e9;
        for (const r of sites){ const d = dist(r.x, r.z, last.x, last.z) + dist(r.x, r.z, m.x, m.z); if (d < ms && apart(r) && clearSpan(last, r, lanes) && clearSpan(r, m, lanes)){ ms = d; mid = r; } }
        if (mid && masts.length < most){ const r = { ...mid, stop: -1 }; masts.push(r); join(last, r); join(r, m); }
      }
    }
    last = m;
  });
  // one more to ride to where there's only the one, and any two left standing close enough are joined up
  if (masts.length === 1){
    let two = null, ts = -1e9;
    for (const r of sites){ const d = dist(r.x, r.z, masts[0].x, masts[0].z), sc = r.gap - Math.abs(d - 24) * 0.2 - dist(r.x, r.z, spawn.x, spawn.z) * 0.05; if (sc > ts && clearSpan(masts[0], r, lanes)){ ts = sc; two = r; } }
    if (two){ const r = { ...two, stop: -1 }; masts.push(r); join(masts[0], r); }
  }
  const ties = (m) => cables.filter(c => c.a === m || c.b === m).length;
  for (const a of masts) for (const b of masts) if (a !== b && !joined(a, b) && ties(a) < 2 && ties(b) < 2 && clearSpan(a, b, lanes)) join(a, b);
  const kept = masts.filter(m => ties(m) > 0);   // (a mast nothing runs to is only a post in the way)
  kept.forEach((m, i) => { m.i = i; });
  return { masts: kept, cables };
}

/* ---------- the Force path ---------- */
/* the shortest way over the grid from stop a to stop b through cells `cell` lets it through (0 no, 1 only leapt over, 2 a
   stone fits): the cells' middles, or null */
function walkGrid(G, cell, a, b){
  const { nx, nz } = G, cost = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1);
  const span = dist(a.x, a.z, b.x, b.z);
  const end = (s, o) => {   // where an end stone goes: about PATH.near off the stop, on the side that faces the other one (nearer in a small room with nothing to keep clear)
    const off = PATH.near + (s.r || 0) * 0.4, want = s.ring ? Math.min(off, Math.max(0, (span - PATH.step * (PATH.count[0] - 1)) / 2)) : off;
    const R = Math.ceil((want + 5) / G.S), ci = Math.round((s.x - G.x0) / G.S), cj = Math.round((s.z - G.z0) / G.S);
    let best = -1, bs = 1e9;
    for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++){
      if (i < 0 || j < 0 || i >= nx || j >= nz || cell(j * nx + i) !== 2) continue;
      const x = G.x0 + i * G.S, z = G.z0 + j * G.S, sc = Math.abs(dist(x, z, s.x, s.z) - want) + dist(x, z, o.x, o.z) * 0.5;
      if (sc < bs){ bs = sc; best = j * nx + i; }
    }
    return best;
  };
  const s = end(a, b), e = end(b, a);
  if (s < 0 || e < 0 || s === e) return null;
  const ex = e % nx, ez = Math.floor(e / nx), h = (k) => Math.hypot(k % nx - ex, Math.floor(k / nx) - ez);
  const heap = [[h(s), s]]; cost[s] = 0;
  const push = (v) => { let i = heap.length; heap.push(v); while (i){ const p = (i - 1) >> 1; if (heap[p][0] <= v[0]) break; heap[i] = heap[p]; i = p; } heap[i] = v; };
  const pop = () => {
    const top = heap[0], v = heap.pop();
    if (heap.length){ let i = 0; for (;;){ let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= v[0]) break; heap[i] = heap[c]; i = c; } heap[i] = v; }
    return top;
  };
  while (heap.length){
    const [f, k] = pop();
    if (k === e) break;
    if (f > cost[k] + h(k) + 1e-3) continue;
    const i = k % nx, j = Math.floor(k / nx);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++){
      const x = i + di, z = j + dj; if ((!di && !dj) || x < 0 || z < 0 || x >= nx || z >= nz) continue;
      const n = z * nx + x, c0 = cell(n); if (!c0) continue;
      const c = cost[k] + (di && dj ? 1.414 : 1) * (c0 === 2 ? 1 : 1.8);
      if (c < cost[n] - 1e-4){ cost[n] = c; from[n] = k; push([c + h(n), n]); }
    }
  }
  if (cost[e] >= 1e9) return null;
  const way = []; for (let k = e; k >= 0; k = from[k]) way.push([G.x(k), G.z(k)]);
  return way.reverse();
}
/* stones along a way: as few turns as it can be walked in, then one about every PATH.step, each where one fits */
function stonesOn(G, way, cell){
  const clear = (p, q) => { const n = Math.ceil(dist(...p, ...q) / (G.S * 0.5)); for (let i = 0; i <= n; i++){ const k = G.at(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n); if (k < 0 || !cell(k)) return false; } return true; };
  const pts = [way[0]];
  for (let i = 0; i < way.length - 1;){ let j = way.length - 1; while (j > i + 1 && !clear(way[i], way[j])) j--; pts.push(way[j]); i = j; }
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + dist(...pts[i - 1], ...pts[i]));
  const len = run[run.length - 1], along = (d) => { let i = 1; while (i < pts.length - 1 && run[i] < d) i++; const t = Math.min(1, (d - run[i - 1]) / (run[i] - run[i - 1] || 1)); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
  const n = Math.max(PATH.count[0] - 1, Math.round(len / PATH.step)), step = Math.min(len / n, PATH.step * 1.12), out = [pts[0]];
  if (step < PATH.step * 0.75) return null;
  for (let i = 1; i <= Math.min(n, PATH.count[1] - 1); i++){
    const [x, z] = along(step * i), prev = out[i - 1], R = Math.ceil(1.8 / G.S), k0 = G.at(x, z);
    let best = null, bd = 1e9;
    if (k0 >= 0 && cell(k0) === 2 && dist(x, z, ...prev) > 3.2) best = [x, z];
    else for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++){
      const cx = x + di * G.S, cz = z + dj * G.S, k = G.at(cx, cz), d = Math.hypot(di, dj), g = dist(cx, cz, ...prev);
      if (k >= 0 && cell(k) === 2 && d < bd && g > 3.4 && g < 5.8){ bd = d; best = [G.x(k), G.z(k)]; }
    }
    if (!best) return null;
    out.push(best);
  }
  return out;
}
export const stoneTop = (i, top) => Math.min(top, PATH.rise[Math.min(i, PATH.rise.length - 1)]);
/* nothing in the way of a leap from the top of a stone at a, `ha` up, to one at b: over the higher of the two by PATH.arc at
   the middle, the feet and then the head */
export function clearHop(ax, az, ha, bx, bz, hb){
  const mx = (ax + bx) / 2, mz = (az + bz) / 2, my = Math.max(ha, hb) + PATH.arc;
  for (const y of [0.35, 1.7]) if (sweepSolids(ax, ha + y, az, mx, my + y, mz, 0.42, true) || sweepSolids(mx, my + y, mz, bx, hb + y, bz, 0.42, true)) return false;
  return true;
}
/* could a stone come up out of the floor at (x, z), as the map stands now? { y: the ground there, roof: the lowest thing
   overhead }, or null: too near something solid, a hazard, a way out that isn't there, or a place the mission needs clear */
export function stoneSpot(x, z){
  const room = PATH.half + PATH.gap, hx = shared.arenaHalf - room, hz = shared.arenaHalfZ - room, pit = shared.pit;
  if (Math.abs(x) > hx || Math.abs(z) > hz || !shared.routes || !shared.routes.open(x, z)) return null;
  if (pit && dist(x, z, pit.x, pit.z) < pit.r + room || floorGap(x, z, []) < room) return null;   // (no solids: the hazards, vents and drums)
  let y = 0, roof = 99;
  for (const c of shared.openGround ? solids.concat(shared.openGround) : solids){
    if (c.stone) continue;   // (one of the path's own: whoever raises it looks to those)
    if (c.mound){ y = Math.max(y, moundY(c, x, z)); continue; }
    const d = c.box ? Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hx), Math.max(0, Math.abs(z - c.z) - c.hz)) : Math.hypot(x - c.x, z - c.z) - c.r;
    if (d >= room) continue;
    if (!(c.y0 >= 2)) return null;
    roof = Math.min(roof, c.y0);
  }
  return { y, roof };
}
/* the longest stretch of `stones` that can be leapt along both ways, or null */
function leapable(stones, top){
  const n = stones.length;
  const hop = (i, j, hi, hj) => clearHop(...stones[i], hi, ...stones[j], hj);
  let best = null, a = 0;
  for (let i = 1; i <= n; i++){
    if (i < n && hop(i - 1, i, stoneTop(i - 1 - a, top), stoneTop(i - a, top)) && hop(i - 1, i, stoneTop(n - i, top), stoneTop(n - 1 - i, top))) continue;
    if (i - a >= PATH.count[0] && (!best || i - a > best.length)) best = stones.slice(a, i);
    a = i;
  }
  return best;
}
function planPaths(G, stops, keep, lanes, spawn, masts){
  const paths = [], used = [], n = G.gap.length, fits = new Uint8Array(n), roof = new Float32Array(n).fill(99), room = PATH.half + PATH.gap;
  const tall = new Float64Array(n);   // the tallest thing on the floor under a stone here, and (roof) the lowest overhead
  for (const c of solids) if (!c.mound) G.by(c, PATH.half + 0.15, (k) => { if (c.y0 >= 2) roof[k] = Math.min(roof[k], c.y0); else tall[k] = Math.max(tall[k], c.h); });
  for (let k = 0; k < n; k++){
    const x = G.x(k), z = G.z(k);
    if (roof[k] < PATH.low + PATH.head || tall[k] > PATH.over || masts.some(m => dist(x, z, m.x, m.z) < 2.4)) continue;
    fits[k] = G.gap[k] >= room && !keep.some(([px, pz, r]) => dist(x, z, px, pz) < Math.min(r || 0, 3) + PATH.keep) && !lanes.some(l => l[5] && segDist(x, z, l) < l[5]) ? 2 : 1;
  }
  const cell = (k) => fits[k] && used.some(([x, z]) => dist(G.x(k), G.z(k), x, z) < 3.4) ? 0 : fits[k];   // (one path never crosses another)
  const lay = (a, b) => {
    const d = dist(a.x, a.z, b.x, b.z);
    if (paths.length >= PATH.max || d < PATH.step * 3) return;
    const way = walkGrid(G, cell, a, b);
    const all = way && way.length > 2 && stonesOn(G, way, cell);
    if (!all) return;
    const top = Math.min(PATH.rise[PATH.rise.length - 1], ...all.map(([x, z]) => roof[G.at(x, z)] - PATH.head));
    const stones = leapable(all, top);
    if (!stones) return;
    paths.push({ i: paths.length, stones, top, a: stops.indexOf(a), b: stops.indexOf(b) });
    used.push(...stones);
  };
  const run = stops.ring ? [...stops, stops[0]] : [spawn, ...stops];
  for (let i = 1; i < run.length; i++) lay(run[i - 1], run[i]);
  if (!paths.length) for (let i = 0; i < run.length; i++) for (let j = i + 2; j < run.length; j++) lay(run[i], run[j]);
  return paths;
}

/* ---------- the squad's positions ---------- */
function planPosts(G, stops, masts, paths, keep, lanes){
  const posts = [], angle = (s, x, z) => Math.atan2(z - s.z, x - s.x), turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const low = solids.filter(c => !c.mound && !c.y0 && !c.climbable && c.h >= POST.low[0] && c.h <= POST.low[1] && c.box && Math.max(c.hx, c.hz) >= 0.9);
  const taken = (x, z) => posts.some(p => dist(p.x, p.z, x, z) < 4) || paths.some(p => p.stones.some(([a, b]) => dist(a, b, x, z) < 2)) || masts.some(m => dist(m.x, m.z, x, z) < 2.2);
  stops.forEach((s, i) => {
    const mine = [];
    const add = (p) => { p.stop = i; p.face = Math.atan2(s.x - p.x, s.z - p.z); mine.push(p); posts.push(p); };
    // the deck that looks over it
    const m = masts.find(m => dist(m.x, m.z, s.x, s.z) < LINE.view + s.r && mastSees(m, s) && !posts.some(p => p.mast === m.i));
    if (m){ const d = dist(m.x, m.z, s.x, s.z); add({ x: m.x + (s.x - m.x) / d * POST.edge, z: m.z + (s.z - m.z) / d * POST.edge, y: m.h, kind: 'high', mast: m.i }); }
    // on the floor: behind something low that faces it, else anywhere with a shot, each on a side of its own
    const near = POST.near[0] + s.r * 0.6, far = POST.near[1] + s.r * 0.6, R = Math.ceil(far / G.S);
    const ci = Math.round((s.x - G.x0) / G.S), cj = Math.round((s.z - G.z0) / G.S), cand = [];
    for (let j = cj - R; j <= cj + R; j++) for (let k = ci - R; k <= ci + R; k++){
      if (k < 0 || j < 0 || k >= G.nx || j >= G.nz) continue;
      const g = G.gap[j * G.nx + k], x = G.x0 + k * G.S, z = G.z0 + j * G.S, d = dist(x, z, s.x, s.z);
      if (g < 0.55 || d < near || d > far) continue;
      if (keep.some(([px, pz, r]) => dist(x, z, px, pz) < Math.min(r || 0, 3) + 1.4) || lanes.some(l => segDist(x, z, l) < l[4])) continue;
      const ux = (s.x - x) / d, uz = (s.z - z) / d;
      if (segBlockedTall(x, z, s.x - ux * 1.8, s.z - uz * 1.8, 1.7)) continue;   // (over low cover, not through a wall)
      let c = 0;
      for (const w of low){   // how squarely something low stands between them and it
        const wx = Math.max(w.x - w.hx, Math.min(w.x + w.hx, x + ux * 1.1)), wz = Math.max(w.z - w.hz, Math.min(w.z + w.hz, z + uz * 1.1)), e = dist(wx, wz, x + ux * 1.1, z + uz * 1.1);
        if (e < 0.5){ c = POST.cover * 2; break; }
      }
      cand.push({ x, z, low: c > 0, a: angle(s, x, z), sc: c + Math.min(g, 2) * 0.4 - Math.abs(d - (near + far) / 2) * 0.15 });
    }
    cand.sort((p, q) => q.sc - p.sc || p.a - q.a);
    for (const kind of ['lane', 'flank']){
      if (mine.length >= POST.per || posts.length >= POST.max) break;
      const c = cand.find(c => !taken(c.x, c.z) && mine.every(p => p.kind === 'high' || turn(c.a, angle(s, p.x, p.z)) > POST.apart));
      if (c) add({ x: c.x, z: c.z, y: 0, kind, low: c.low });
    }
  });
  posts.forEach((p, i) => { p.i = i; });
  return posts;
}

/* ---------- building it ---------- */
const pick = (pal, keys, fb) => { for (const k of keys) if (pal[k] != null) return pal[k]; return fb; };
function drawMast(K, m, cables, M){
  const { x, z, h } = m, H = LINE.half, pass = (o) => { o.userData.passThrough = true; return o; };
  K.box(x, z, 0.62, 0.62, 0.34, M.body, { climbable: true });
  K.column(x, z, 0.24, h - 0.3, M.body, { taper: 0.85, seg: 8, wallKick: false });
  for (const y of [2.6, 5.2]) if (y < h - 1.5) pass(K.deco(new THREE.CylinderGeometry(0.29, 0.29, 0.14, 8), M.trim, x, y, z));
  // the winch at hand height
  pass(K.deco(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 8), M.trim, x, 1.15, z, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) pass(K.deco(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 8), M.dark, x + s * 0.32, 1.15, z, 0, 0, Math.PI / 2));
  // the deck, its struts and corner rails
  K.slab(x, z, H, H, h - 0.3, h);
  K.deco(new THREE.BoxGeometry(H * 2, 0.3, H * 2), M.top, x, h - 0.15, z);
  pass(K.deco(new THREE.BoxGeometry(H * 2 + 0.1, 0.1, H * 2 + 0.1), M.trim, x, h - 0.28, z));
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){
    const s = pass(K.deco(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 5), M.dark, x + a * 0.55, h - 1.05, z + b * 0.55));
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a * 0.95, 1.55, b * 0.95).normalize());
    pass(K.deco(new THREE.BoxGeometry(0.09, 0.62, 0.09), M.trim, x + a * (H - 0.06), h + 0.31, z + b * (H - 0.06)));
  }
  // the head the cables run to: an arm in over the middle from the corner furthest off every cable, so a rider comes and
  // goes over the deck with nothing in the way; a lamp on the corner
  const out = cables.filter(c => c.a === m || c.b === m).map(c => { const o = c.a === m ? c.b : c.a; return Math.atan2(o.z - z, o.x - x); });
  let ca = Math.PI / 4, cs = -1;
  for (let i = 0; i < 4; i++){
    const a = Math.PI / 4 + i * Math.PI / 2, near = Math.min(...out.map(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))));
    if (near > cs + 0.01){ cs = near; ca = a; }
  }
  const qx = Math.sign(Math.cos(ca)) * (H - 0.12), qz = Math.sign(Math.sin(ca)) * (H - 0.12), top = h + LINE.cable + 0.22, arm = Math.hypot(qx, qz);
  pass(K.deco(new THREE.CylinderGeometry(0.075, 0.1, top - h, 6), M.body, x + qx, (h + top) / 2, z + qz));
  const bar = pass(K.deco(new THREE.BoxGeometry(arm + 0.2, 0.12, 0.12), M.body, x + qx / 2, top - 0.04, z + qz / 2)); bar.rotation.y = -ca;
  const tie = pass(K.deco(new THREE.BoxGeometry(0.95, 0.07, 0.07), M.dark, x + qx * 0.74, top - 0.4, z + qz * 0.74)); tie.rotation.set(0, -ca, -Math.PI / 4, 'YXZ');
  pass(K.deco(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 9), M.dark, x, h + LINE.cable, z));
  const lamp = pass(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb648 })));
  lamp.position.set(x + qx, top + 0.14, z + qz); shared.arenaGroup.add(lamp);
}
function drawCable(c, M){
  const pts = []; for (let i = 0; i <= 12; i++) pts.push(cableAt(c.a, c.b, i / 12).clone());
  const add = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.userData.passThrough = o.userData.noLens = o.userData.nearFade = true; o.castShadow = true; shared.arenaGroup.add(o); return o; };
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.03, 5, false), M.dark);
  const n = Math.max(1, Math.round(c.len / 6));   // tags along it, so its height and its run read from below
  for (let i = 1; i < n; i++){ const p = cableAt(c.a, c.b, i / n); add(new THREE.OctahedronGeometry(0.12, 0), M.trim).position.copy(p); }
}
/* the ground a stone comes out of (data/worlds.js floor) */
export const floorOf = (look) => shared.floorLook ? shared.floorLook.floor : { kind: 'flagstone', base: look.top };
function drawStones(paths, look){
  if (!paths.length) return;   // (cracked ground at either end of a path, and nothing else: the rest of it is only floor until he tears it up)
  const m = new THREE.Mesh(cracksAt(floorOf(look), PATH.half, paths.flatMap(p => [p.stones[0], p.stones[p.stones.length - 1]])), new THREE.MeshBasicMaterial({ color: 0x0b090d, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.position.y = 0.02; m.renderOrder = -1;
  m.userData.passThrough = m.userData.noBake = m.userData.noOutline = m.userData.noLens = true;
  shared.arenaGroup.add(m);
}

/* the routes of the map just built. L: its level, with `plan` (routePlan) where a mission is played on it */
export function buildRoutes(L){
  shared.routes = null;
  if (!hasRoutes(L)) return;
  const hx = shared.arenaHalf, hz = shared.arenaHalfZ, plan = L.plan;
  if (plan && plan.none) return;
  const [sx, sz] = plan && plan.start ? at(...plan.start) : [0, hx * 0.5], spawn = { x: sx, z: sz, r: 0 };
  const ring = ringStops(hx, hz), told = plan ? missionStops(plan) : [], stops = told.length ? told : ring;
  const keep = [[0, hx * 0.5, 2]], lanes = [];
  if (plan){
    for (const [x, z, r] of plan.keep) keep.push([...at(x, z), r]);
    for (const [ax, az, bx, bz, ...w] of plan.lanes) lanes.push([...at(ax, az), ...at(bx, bz), ...w]);
  }
  for (const d of shared.doors || []) if (d.at) keep.push([d.at[0], d.at[1], 2.5]);
  const G = floorGrid(hx, hz);
  shutRooms(G, spawn, plan && plan.shut);
  const only = plan && plan.only, forHim = (h) => !only || only === h;
  let line = { masts: [], cables: [] }, paths = [];
  if (forHim('mando') || forHim('trooper')) line = planLine(L, G, stops, keep, lanes, spawn);
  if (!line.cables.length && stops !== ring) line = planLine(L, G, ring, keep, lanes, spawn);   // (no room by the mission's own places: round the map instead)
  const { masts, cables } = line;
  if (forHim('jedi')) paths = planPaths(G, stops, keep, lanes, spawn, masts);
  if (!paths.length && stops !== ring) paths = planPaths(G, ring, keep, lanes, spawn, masts);
  const posts = forHim('trooper') ? planPosts(G, stops, masts, paths, keep, lanes) : [];
  const pal = L.pal || {}, mat = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const look = { body: pick(pal, ['metalD', 'stoneD', 'wallD', 'hullD', 'rockD', 'woodD'], 0x4a4a50), top: pick(pal, ['stone', 'metal', 'wall', 'hull', 'rock', 'wood'], 0x6a6a70) };
  const M = { body: mat(look.body, 0.8, 0.3), top: mat(look.top, 0.9, 0.1), trim: mat(pick(pal, ['trim', 'stripe', 'yellow', 'beskar', 'inlay'], 0xc8a03a), 0.5, 0.5), dark: mat(0x23262b, 0.6, 0.4) };
  const K = arenaKit(), n0 = solids.length;
  for (const m of masts) drawMast(K, m, cables, M);
  for (const c of cables) drawCable(c, M);
  drawStones(paths, look);
  for (let i = n0; i < solids.length; i++){
    solids[i].route = true;   // (nothing the jetpack's ceiling is measured from: world/arena.js)
    if (!solids[i].box) solids[i].thin = true;   // (a mast's post hides nobody: whoever stands on its deck is in plain view)
  }
  // floor a stone may be torn out of in play: not on top of a place the mission needs, nor in the way of its people
  const open = (x, z) => !keep.some(([px, pz, r]) => dist(x, z, px, pz) < Math.min(r || 0, 3) * 0.4 + 1.1) && !lanes.some(l => l[5] && segDist(x, z, l) < l[5]) && !masts.some(m => dist(x, z, m.x, m.z) < 2.4);
  shared.routes = { stops, masts, cables, paths, posts, look, open };
}
