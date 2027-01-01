// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ZONE STREAMER: an open zone (data/zones.js) built in pieces. world/arena.js hands every zo* layout here.
//
//   · THE PLAN (world/zones/jedha-plan.js, ruins-plan.js) is rolled once per zone: every piece of the city as plain data.
//   · SOLIDS: every piece's collision goes into `solids` at once, so the whole zone collides from the first frame (foes
//     a long way from anyone, a hero fast-travelling across it: nothing ever falls through a wall that isn't built yet).
//   · CHUNKS: the zone is cut into squares (Z.chunk metres across); a chunk's meshes are built, inked and merged
//     (world/ink.js bakeArena) when a camera it serves comes within ZONE_TUNE.build of it, and thrown away when every one
//     is past ZONE_TUNE.drop: geometry freed, its camera props let go (world/camblock.js dropProps). At most
//     one is built at a time, nearest first, over as many frames as it needs (ZONE_TUNE.frameMs each). On Low quality the reach is shorter, and the fog with it.
//   · THE SKYLINE: the few landmarks you steer by (the temple's dome and minarets, the shrines' broken tower, the
//     garrison's mast) are built once with the arena and never dropped, so the city reads from anywhere.
// Each browser streams round its own camera; in co-op the host also keeps the chunks round every hero its foes fight, so
// a foe's cover is drawn where a guest can see it (the guest's own screen builds them for itself anyway).

import * as THREE from 'three';
import { shared, solids, pillars } from '../state.js';
import { camera, scene } from '../engine/renderer.js';
import { bakeArena, joinBaked } from './ink.js';
import { autoSolids } from './autosolid.js';
import { nameSolids } from './matter.js';
import { propOwner, dropProps } from './camblock.js';
import { KINDS as CITY_KINDS, zoneMats, meshKit } from './zones/zone-kit.js';
import { ZONE_LOOKS as CITY_LOOKS, lookKit } from './zones/zone-look.js';
import { WILD_KINDS } from './zones/tython-kit.js';
import { WILD_LOOKS } from './zones/tython-look.js';
import { spotsOf } from './zones/zone-spots.js';
import { planJedha } from './zones/jedha-plan.js';
import { planRuins } from './zones/ruins-plan.js';
import { layHills, farChunk } from './zones/far.js';
import { planTython } from './zones/tython-plan.js';
import { planOrvane } from './zones/orvane-plan.js';
import { ORVANE_KINDS } from './zones/orvane-kit.js';
import { ORVANE_LOOKS } from './zones/orvane-look.js';
import { buildOrvaneSets } from './zones/orvane-sets.js';
import { planKesh } from './zones/kesh-plan.js';
import { KESH_KINDS } from './zones/kesh-kit.js';
import { KESH_LOOKS } from './zones/kesh-look.js';
import { buildKeshSets } from './zones/kesh-sets.js';
import { planKheldar } from './zones/kheldar-plan.js';
import { KHELDAR_KINDS } from './zones/kheldar-kit.js';
import { KHELDAR_LOOKS } from './zones/kheldar-look.js';
import { buildKheldarSets } from './zones/kheldar-sets.js';
import { planThane } from './zones/thane-plan.js';
import { THANE_KINDS } from './zones/thane-kit.js';
import { THANE_LOOKS } from './zones/thane-look.js';
import { buildThaneSets } from './zones/thane-sets.js';
import { planTessaril } from './zones/tessaril-plan.js';
import { TESSARIL_KINDS } from './zones/tessaril-kit.js';
import { TESSARIL_LOOKS } from './zones/tessaril-look.js';
import { buildTessarilSets } from './zones/tessaril-sets.js';
import { planVell } from './zones/vell-plan.js';
import { VELL_KINDS } from './zones/vell-kit.js';
import { VELL_LOOKS } from './zones/vell-look.js';
import { buildVellSets, settleShip } from './zones/vell-sets.js';
import { planVorran } from './zones/vorran-plan.js';
import { VORRAN_KINDS } from './zones/vorran-kit.js';
import { VORRAN_LOOKS } from './zones/vorran-look.js';
import { buildVorranSets, settleBow } from './zones/vorran-sets.js';
import { planJakku } from './zones/jakku-plan.js';
import { JAKKU_KINDS } from './zones/jakku-kit.js';
import { JAKKU_LOOKS } from './zones/jakku-look.js';
import { buildJakkuSets } from './zones/jakku-sets.js';
import { planRemainder, REMAINDER_KINDS } from './zones/remainder-kit.js';
import { REMAINDER_LOOKS } from './zones/remainder-look.js';
import { buildRemainderSets } from './zones/remainder-sets.js';
import { ZONE_TUNE as T, zoneByLayout } from '../data/zones.js';
import { qualityLevel } from '../engine/quality.js';
import { sendSlowly, cardFull } from '../engine/send.js';

const LOOK_OLD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') === 'old';   // (as world/remodel.js)

const KINDS = { ...CITY_KINDS, ...WILD_KINDS, ...ORVANE_KINDS, ...KESH_KINDS, ...KHELDAR_KINDS, ...THANE_KINDS, ...TESSARIL_KINDS, ...VELL_KINDS, ...VORRAN_KINDS, ...JAKKU_KINDS, ...REMAINDER_KINDS }, ZONE_LOOKS = { ...CITY_LOOKS, ...WILD_LOOKS, ...ORVANE_LOOKS, ...KESH_LOOKS, ...KHELDAR_LOOKS, ...THANE_LOOKS, ...TESSARIL_LOOKS, ...VELL_LOOKS, ...VORRAN_LOOKS, ...JAKKU_LOOKS, ...REMAINDER_LOOKS };
const PLANS = { zoJedha: planJedha, zoRuins: planRuins, zoTython: planTython, zoOrvane: planOrvane, zoKesh: planKesh, zoKheldar: planKheldar, zoThane: planThane, zoTessaril: planTessaril, zoVell: planVell, zoVorran: planVorran, zoJakku: planJakku, zoRemainder: planRemainder };
const SETS = { zoOrvane: buildOrvaneSets, zoKesh: buildKeshSets, zoKheldar: buildKheldarSets, zoThane: buildThaneSets, zoTessaril: buildTessarilSets, zoVell: buildVellSets, zoVorran: buildVorranSets, zoJakku: buildJakkuSets, zoRemainder: buildRemainderSets };   // what a zone puts down whole before its pieces
const SETTLE = { zoVell: settleShip, zoVorran: settleBow };   // …and what may have to be moved once all of it is there
const planCache = new Map();
/* A PIECE ON HIGH GROUND (`up`: how high its foot stands, for a zone cut in steps: zones/tessaril-plan.js): every kind builds on y = 0, and
   what it put down, its solids, its sounds and its meshes, is raised afterwards. Everything in `list` from the n-th on is this piece's */
const raise = (list, n, up) => { if (up) for (let i = n; i < list.length; i++){ const c = list[i]; if (c.h != null) c.h += up; else c.y += up; if (c.y0 != null) c.y0 += up; if (c.base != null) c.base += up; } };
/* …and one that stands on a `deck`, with open air under the floor it is on: solid from its own foot up, and not all the way down */
const footed = (n, up) => { for (let i = n; i < solids.length; i++) if (solids[i].y0 == null) solids[i].y0 = up; };
const lift = (g, n, up) => { if (up) for (let i = n; i < g.children.length; i++) g.children[i].position.y += up; };
let RAW = false;   // the collision audit (tools/collision-audit.js): every chunk built at once, unbaked, so each prop is its own mesh
const ZS = { on: false, Z: null, n: 0, size: 0, chunk: 0, chunks: [], root: null, M: null, ink: 0.045, built: 0, job: null, extra: [], stats: { builds: 0, drops: 0, ms: 0 } };

export const zoneStream = () => ZS;
export const zoneStreaming = () => ZS.on;

/* world/arena.js: build an open zone's arena (its floor, sky and backdrop are the world's, built by buildWorld already).
   opts.raw (the collision audit): every chunk, unbaked */
export function buildZoneArena(L, opts = {}){
  RAW = !!opts.raw || !!shared.auditBuild;
  const Z = zoneByLayout(L.layout), plan = Z && planOf(L.layout, Z);
  if (!plan) return;
  ZS.on = true; ZS.job = null; ZS.Z = Z; ZS.size = Z.size; ZS.chunk = Z.chunk; ZS.n = Math.ceil(Z.size / Z.chunk);
  ZS.M = zoneMats(L.pal || {}); ZS.ink = L.ink ?? 0.045; ZS.built = 0; ZS.extra = []; ZS.stats = { builds: 0, drops: 0, ms: 0, autoMs: 0 };
  // every chunk's list of pieces (a piece belongs to the chunk its middle stands in)
  const half = Z.size / 2;
  ZS.chunks = [];
  for (let j = 0; j < ZS.n; j++) for (let i = 0; i < ZS.n; i++){
    const x0 = -half + i * Z.chunk, z0 = -half + j * Z.chunk;
    ZS.chunks.push({ i, j, x0, z0, x1: x0 + Z.chunk, z1: z0 + Z.chunk, pieces: [], grp: null, key: { chunk: i + ',' + j } });
  }
  ZS.look = L.painted && !RAW && !LOOK_OLD ? L.pal : null;   // (a world with painted surfaces draws its pieces with zones/zone-look.js)
  if (SETS[L.layout]){ const n = solids.length; SETS[L.layout](L, plan); plan.set = solids.slice(n).map(c => ({ ...c })); }
  const sky = new THREE.Group();
  sky.name = 'zone-skyline';
  const KS = meshKit(sky, ZS.M);   // (always the plain meshes here: the arena's auto colliders are read off them. paintSkyline puts the painted ones in after)
  for (const p of plan.pieces){
    const K = KINDS[p.t], from = solids.length; if (!K) continue;
    { const n = solids.length, m = (shared.spots ||= []).length; K.solids(p, solids); spotsOf(p); raise(solids, n, p.gy); if (p.deck) footed(n, p.gy); raise(shared.spots, m, p.gy); }
    if (p.t === 'column' || p.t === 'tower' || p.t === 'minaret') pillars.push({ x: p.x, z: p.z, r: p.r, h: p.h + (p.gy || 0) });   // (wall-kick posts)
    if (p.own) for (const c of solids.slice(from)) c.ship = p.own;   // (drawn by the zone's own SETS, on something that moves: zones/vell-sets.js)
    if (p.own) continue;
    if (p.sky){ const n = sky.children.length; K.mesh(p, KS); lift(sky, n, p.gy); continue; }
    chunkAt(p.x, p.z).pieces.push(p);
  }
  if (SETTLE[L.layout]) SETTLE[L.layout]();
  // the auto colliders (world/autosolid.js) for the whole zone, worked out now from each chunk's meshes (built, read and
  // thrown away), so the city collides and paths everywhere from the first frame, like its own solids
  if (!shared.noAutoSolids){
    const t0 = performance.now();
    for (const c of ZS.chunks){
      if (!c.pieces.length) continue;
      const g = new THREE.Group(), K = meshKit(g, ZS.M);
      for (const p of c.pieces){ const n = g.children.length; KINDS[p.t].mesh(p, K); lift(g, n, p.gy); }
      c.auto = autoSolids(g);
      if (shared.autoSolids) shared.autoSolids.push(...c.auto);
      nameSolids(g, solids.filter(q => q.x >= c.x0 && q.x < c.x1 && q.z >= c.z0 && q.z < c.z1));
      g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
    ZS.stats.autoMs = performance.now() - t0;
  }
  // open country (data/worlds.js `grass`): grass keeps off the roads and out of the water, and grows up the swells
  if (L.grass || plan.roads){
    const clear = shared.grassClear = [];
    for (const [line, w] of [...(plan.roads || []), ...(plan.water || []).map(l => [l, 4])]) for (const [x, z] of line) clear.push([x - w, z - w, x + w, z + w]);
    for (const p of plan.pieces) if (p.t === 'lake') for (let z = -p.b; z <= p.b; z += 2){ const hw = p.a * Math.sqrt(1 - (z / p.b) ** 2); clear.push([p.x - hw, p.z + z - 1, p.x + hw, p.z + z + 1]); }
    shared.grassMounds = plan.pieces.filter(p => p.t === 'hill' || (p.t === 'knoll' && !p.rock)).map(p => ({ x: p.x, z: p.z, rx: p.a, rz: p.b, h: p.h, bell: p.t === 'hill' }));
  }
  shared.arenaGroup.add(sky);   // (baked with the arena: it never leaves)
  ZS.root = new THREE.Group(); ZS.root.name = 'zone-chunks'; ZS.root.userData.noBake = true;   // (each chunk bakes itself as it's built)
  shared.arenaGroup.add(ZS.root);
  if (!RAW){ layHills(plan, ZS.root); if (Z.far) for (const c of ZS.chunks) farChunk(c, L.pal, ZS.root); }   // (open country: zones/far.js)
  // the streets round where everyone lands are in before the first frame
  const [sx, sz] = Z.spawn;
  for (const c of ZS.chunks) if (RAW || rectDist(c, sx, sz) <= T.warm) buildChunk(c);
}
/* the skyline in its painted look: world/remodel.js, once the collision is worked out and before the arena is baked */
export function paintSkyline(){
  const sky = ZS.look && shared.arenaGroup.getObjectByName('zone-skyline'); if (!sky) return;
  for (const o of [...sky.children]){ sky.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); }
  const draw = drawer(sky); for (const p of zonePlan().pieces) if (p.sky && KINDS[p.t]) draw(p);
}
export function clearZoneStream(){ ZS.on = false; ZS.job = null; ZS.Z = null; ZS.chunks = []; ZS.root = null; ZS.extra = []; }

// the plan of the zone being played (or of `Z`): every piece as plain data (the map draws its streets from it: ui/zone-map-art.js)
export const zonePlan = (Z = ZS.Z) => Z ? planOf(Z.level.layout, Z) : null;
function planOf(layout, Z){
  if (!planCache.has(layout)){ const f = PLANS[layout]; planCache.set(layout, f ? f(Z) : null); }
  return planCache.get(layout);
}
function chunkAt(x, z){
  const half = ZS.size / 2, i = Math.max(0, Math.min(ZS.n - 1, Math.floor((x + half) / ZS.chunk))), j = Math.max(0, Math.min(ZS.n - 1, Math.floor((z + half) / ZS.chunk)));
  return ZS.chunks[j * ZS.n + i];
}
const rectDist = (c, x, z) => Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1));

// how a piece is drawn into `g`: its painted look where the world has one, else its plain mesh
function drawer(g){
  const K = meshKit(g, ZS.M), L = ZS.look && lookKit(g, ZS.look);
  if (L){ L.group = g; L.raw = ZS.M; }
  // over(): true once this frame's time is up. False back: a great compound stopped part way, call again with the same piece
  let part = null, from = 0;
  return (p, over) => {
    if (!part) from = g.children.length;
    if (!L || !ZONE_LOOKS[p.t]){ KINDS[p.t].mesh(p, K); lift(g, from, p.gy); return true; }
    const it = part || ZONE_LOOKS[p.t](p, L); part = null;
    if (it) while (!it.next().done) if (over && over()){ part = it; return false; }
    L.end(); lift(g, from, p.gy); return true;
  };
}
/* pieces drawn all at once into `g`, which bakes by itself and may then be moved (`owner`: whose they are to the lens: world/camblock.js moveProps) */
export function drawPieces(list, g, owner){
  const draw = drawer(g); for (const p of list) draw(p); if (RAW) return; propOwner(owner); try { bakeArena(g, ZS.ink); } finally { propOwner(null); } for (const j of joinBaked(g)) j();
}
// build a chunk. ms: how long this frame may spend drawing its pieces; one that runs over goes on in the next frame
// (ZS.job) and only appears once it's baked. Left out, the chunk is finished here and now
function buildChunk(c, ms = Infinity){
  if (c.grp || !ZS.root) return;
  const t0 = performance.now();
  let job = ZS.job && ZS.job.c === c ? ZS.job : null;
  if (!job){ const g = new THREE.Group(); g.name = 'zone-chunk-' + c.key.chunk; job = { c, g, draw: drawer(g), i: 0 }; }
  const over = () => performance.now() - t0 > ms;
  while (job.i < c.pieces.length){
    if (over() || !job.draw(c.pieces[job.i], over)){ ZS.job = job; return; }
    job.i++;
  }
  // the bake, a share of the chunk's meshes at a time (BAKE_VERTS), each in a frame of its own when this frame is timed
  if (!job.lots) job.lots = RAW ? [] : bakeLots(job.g);
  while (job.lots.length){
    if (ms < Infinity && performance.now() - t0 > ms / 2){ ZS.job = job; return; }
    const lot = job.lots.shift();
    propOwner(c.key); try { bakeArena(lot, ZS.ink); } finally { propOwner(null); }
  }
  // the shares' meshes joined, one per material, a material at a time
  if (!job.joins) job.joins = RAW ? [] : joinBaked(job.g);
  while (job.joins.length){
    if (over()){ ZS.job = job; return; }
    job.joins.shift()();
  }
  // how far each reaches, which the first draw would otherwise work out for all of them in one frame
  if (!job.reach){ job.reach = []; job.g.traverse(o => { if (o.isMesh && !o.geometry.boundingSphere) job.reach.push(o.geometry); }); }
  while (job.reach.length){
    if (over()){ ZS.job = job; return; }
    job.reach.pop().computeBoundingSphere();
  }
  // and all of it to the graphics card, a little a frame: left to its first sight, a street was 14 MB in that one
  if (!RAW){
    if (!job.send) job.send = sendSlowly(job.g);
    while (!job.send.next().done) if (ms < Infinity && (over() || cardFull())){ ZS.job = job; return; }
  }
  if (ZS.job === job) ZS.job = null;
  ZS.root.add(job.g);
  c.grp = job.g; if (c.far) c.far.visible = false; ZS.built++; ZS.stats.builds++; ZS.stats.ms = performance.now() - t0;
}
/* a chunk's meshes parted into groups of about BAKE_VERTS corners. A detail stays with the body it hangs on (userData.propOf),
   which is always drawn just before it: a lot only ever starts at a mesh of its own */
const BAKE_VERTS = 24000;
function bakeLots(g){
  const lots = []; let lot = null, n = 0;
  for (const o of [...g.children]){
    if (!lot || (n > BAKE_VERTS && !o.userData.propOf)){ lot = new THREE.Group(); lots.push(lot); n = 0; }
    lot.add(o); o.traverse(q => { if (q.geometry && q.geometry.attributes.position) n += q.geometry.index ? q.geometry.index.count : q.geometry.attributes.position.count; });
  }
  for (const l of lots) g.add(l);
  return lots;
}
// give up the chunk in hand: what it has baked already is let go, its camera props with it
function dropJob(){
  const job = ZS.job; ZS.job = null; if (!job) return;
  job.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); dropProps(job.c.key);
}
function dropChunk(c){
  if (!c.grp) return;
  c.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  c.grp.parent && c.grp.parent.remove(c.grp);
  dropProps(c.key);
  c.grp = null; if (c.far) c.far.visible = true; ZS.built--; ZS.stats.drops++;
}

/* more cameras to stream for (co-op host: the other heroes, so their fights stand in a built street): [{ x, z }] */
export function zoneStreamExtra(list){ ZS.extra = list || []; }

/* once a frame (game/zone.js): build what's come near, drop what's gone far. force: build everything in reach now (a
   landing: x, z is where the hero is about to stand, so the camera that hasn't caught up yet doesn't decide) */
const _p = new THREE.Vector3();
export function updateZoneStream(force, x, z){
  if (!ZS.on || !ZS.root || RAW) return;
  const low = qualityLevel() === 'low', build = low ? T.buildLow : T.build, drop = low ? T.dropLow : T.drop;
  const eyes = [x != null ? { x, z } : camera.getWorldPosition(_p).clone()];
  for (const e of ZS.extra) eyes.push({ x: e.x, z: e.z });
  if (force) dropJob();
  let want = null, wd = Infinity, n = 0;
  for (const c of ZS.chunks){
    let d = Infinity;
    for (const e of eyes){ const v = rectDist(c, e.x, e.z); if (v < d) d = v; }
    if (c.grp){ if (d > drop) dropChunk(c); continue; }
    if (d <= build){
      if (force){ buildChunk(c); n++; continue; }
      if (d < wd){ wd = d; want = c; }
    }
  }
  if (!force && want){
    if (wd <= T.rush) buildChunk(want);   // (right on top of someone: whole, now)
    else buildChunk(ZS.job ? ZS.job.c : want, T.frameMs);
  }
  return n;
}
/* every chunk at once (tests and the collision audit) */
export function buildAllChunks(){ for (const c of ZS.chunks) buildChunk(c); }
export const zoneStreamInfo = () => ({ on: ZS.on, chunks: ZS.chunks.length, built: ZS.built, builds: ZS.stats.builds, drops: ZS.stats.drops, lastMs: +ZS.stats.ms.toFixed(1), autoMs: +(ZS.stats.autoMs || 0).toFixed(1), pieces: ZS.chunks.reduce((a, c) => a + c.pieces.length, 0) });
