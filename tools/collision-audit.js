// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Collision audit (dev only, run by tools/smoke/collision.mjs: `npm run smoke:collision`).
// Builds every arena layout the way the game does (world/arena.js buildArena: the builder, the spread, the landmarks, the
// perches, the cover pass, the outskirts and the auto colliders, world/autosolid.js), only without baking it, and checks
// each prop the player can reach against the collision solids:
// anything you can see standing in the play space that you would walk (or sink) through is listed, worst first.
// A prop is sampled on a 0.4 m grid over its footprint inside the playable rectangle. At each sample a ray down finds
// the prop's visible top and a ray up its underside; the sample is a MISS when the collision there (the highest solid
// top under it, as groundAt sees it) sits well under the visible top while the underside is low enough to walk into.
// Overhead props (underside above head height) are listed apart as LEDGES: you pass under them, but anything you can
// fly or jump onto should hold you.

import * as THREE from 'three';
import { shared, solids } from '../src/state.js';
import { moundY } from '../src/world/collision.js';
import { matterKnown } from '../src/world/matter.js';
import { LEVELS } from '../src/data/levels.js';
import { BATTLE_MAPS } from '../src/data/battlemaps.js';
import { MISSIONS } from '../src/data/missions.js';
import { GATE_MISSIONS } from '../src/data/missions-gate.js';
import { SANDBOX_LEVELS } from '../src/data/sandbox.js';
import { TRAINING_LEVELS } from '../src/data/tutorial.js';
import { CHAPTERS } from '../src/data/campaign.js';
import { TROOPER_CHAPTERS } from '../src/data/campaign-trooper.js';
import { RECUTS } from '../src/data/recuts.js';
import { SIDE_PREFIX, sideQuest } from '../src/data/side-quests.js';
import { MANDO_CHAPTERS } from '../src/data/campaign-mando.js';
import { HUBS } from '../src/data/hub.js';
import { ZONES } from '../src/data/zones.js';
import { buildArena } from '../src/world/arena.js';
import { autoStats } from '../src/world/autosolid.js';

const STEP = 0.4;          // sample spacing
const SINK = 0.45;         // a visible top this far over the collision top is a miss (thin caps and trims sit under it)
const HEAD = 1.9;          // an underside above this is overhead: you walk under it
const REACH = 16;          // overhead props higher than this are out of anyone's reach
const MIN_AREA = 0.35;     // m² of missed footprint before a prop is listed (unless &all=1)


/* every level config in the game, one per layout (a layout is built the same way in every mode that uses it) */
function levelsByLayout(){
  const out = {};
  const walk = (o, depth = 0) => {
    if (!o || typeof o !== 'object' || depth > 5) return;
    if (o.layout && typeof o.layout === 'string' && o.arena && !out[o.layout]) out[o.layout] = o;
    for (const v of Object.values(o)) walk(v, depth + 1);
  };
  walk({ ZONES, LEVELS, BATTLE_MAPS, MISSIONS, GATE_MISSIONS, SANDBOX_LEVELS, TRAINING_LEVELS, CHAPTERS, MANDO_CHAPTERS, TROOPER_CHAPTERS, HUBS });   // (a chapter can stage its level on its own arena)
  for (const id in RECUTS) out[id] = sideQuest(SIDE_PREFIX + id).level;   // (a call for aid's own plan of a world that is in here already: its id is the plan's)
  return out;
}

/* the collision top under a point, the way a body standing there meets it (its radius reaches past the point) */
function solidTop(x, z, pad){
  let g = 0;
  for (const c of solids){
    if (c.mound){ g = Math.max(g, moundY(c, x, z)); continue; }
    if (c.h <= g) continue;
    const inside = c.box ? Math.abs(x - c.x) <= c.hx + pad && Math.abs(z - c.z) <= c.hz + pad : Math.hypot(x - c.x, z - c.z) <= c.r + pad;
    if (inside && (c.y0 ?? 0) <= g + 0.01) g = c.h;   // a raised slab (y0) only counts once you're on something under it
  }
  return g;
}
/* the raised slabs (solids with y0): the top of one whose footprint holds (x, z) and whose underside sits near `under` */
function slabTop(x, z, pad, under){
  let g = -1;
  for (const c of solids){
    if (!c.y0 || c.y0 > under + 0.6) continue;
    const inside = c.box ? Math.abs(x - c.x) <= c.hx + pad && Math.abs(z - c.z) <= c.hz + pad : Math.hypot(x - c.x, z - c.z) <= c.r + pad;
    if (inside && c.h > g) g = c.h;
  }
  return g;
}

const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3();

function isBackdrop(o){ for (let p = o.parent; p; p = p.parent) if (p.userData.backdrop) return true; return false; }
function propsOf(group){
  const list = [];
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!o.isMesh || !o.visible || o.userData.passThrough) return;
    for (let p = o.parent; p; p = p.parent) if (p.userData.noSolid || p.userData.passThrough || !p.visible) return;   // (the traffic overhead; pictures)
    const m = o.material;
    if (!m || Array.isArray(m) || m.side === THREE.BackSide || (m.transparent && m.opacity < 0.9)) return;
    const b = new THREE.Box3().setFromObject(o);
    if (b.max.y < 0.15) return;                                         // floor, decals, flat inlays
    if (b.min.y > REACH) return;                                        // a dome on a far tower, the sky's own: out of anyone's reach
    if (b.max.x - b.min.x < 0.2 || b.max.z - b.min.z < 0.2) return;     // poles, wires, thin rails: nothing to stand on
    list.push({ o, b });
  });
  return list;
}

const _w = new THREE.Vector3();
function name(o){
  const g = o.geometry.type.replace('Geometry', ''), p = o.getWorldPosition(_w);
  return `${g} @ ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
}

function auditLayout(id, L, opt){
  // opt.raw: without the auto colliders, to see what the builders alone leave out
  shared.auditBuild = true; shared.noAutoSolids = !!opt.raw; autoStats.ms = 0;
  try { buildArena(L); } finally { shared.auditBuild = false; shared.noAutoSolids = false; }
  const auto = shared.autoSolids || [];
  // (unnamed: colliders whose stuff can't be read off anything, so a hit on them sounds like the place's walls: world/matter.js)
  return { id, solids: solids.length, unnamed: solids.filter(c => !c.mound && !matterKnown(c)).length, auto: auto.length, autoMs: +autoStats.ms.toFixed(1), autoProps: autoReport(auto), ...auditBuilt(opt) };
}

/* the props that needed auto colliders, most covered first: [{ prop, boxes (colliders), area }] */
function autoReport(auto){
  const by = new Map();
  for (const c of auto){
    const k = c.mesh ? name(c.mesh) : '?', e = by.get(k) || { prop: k, boxes: 0, area: 0 };
    e.boxes++; e.area += c.box ? c.hx * c.hz * 4 : Math.PI * c.r * c.r; by.set(k, e);
  }
  return [...by.values()].map(e => ({ ...e, area: +e.area.toFixed(2) })).sort((a, b) => b.area - a.area);
}

/* A PROP'S TRIANGLES BY COLUMN — most of an arena is a few big meshes, and a ray down one of them asks every triangle it
   has. Each sample is straight up and down, so only the triangles over that spot can be hit: they are sorted by sample
   column first, and three.js then gets the prop with just that column's (the same vertices, the same test, the same
   answer). Returns at(i, j) (false: nothing over it) and done(), which gives the prop its own shape back. */
const _v = new THREE.Vector3(), EDGE = 1e-3;
function columns(o, x0, z0, nx, nz){
  const geo = o.geometry, pos = geo.attributes.position, idx = geo.index;
  if (o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || geo.morphAttributes.position) return { at: () => true, done(){} };
  const X = new Float64Array(pos.count), Z = new Float64Array(pos.count), cells = new Map(), from = Math.max(0, geo.drawRange.start), to = Math.min(idx ? idx.count : pos.count, from + geo.drawRange.count);
  for (let i = 0; i < pos.count; i++){ _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); X[i] = (_v.x - x0) / STEP - 0.5; Z[i] = (_v.z - z0) / STEP - 0.5; }
  for (let i = from; i + 2 < to; i += 3){
    const [a, b, c] = idx ? [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] : [i, i + 1, i + 2];
    const i1 = Math.min(nx - 1, Math.floor(Math.max(X[a], X[b], X[c]) + EDGE)), j1 = Math.min(nz - 1, Math.floor(Math.max(Z[a], Z[b], Z[c]) + EDGE)), j0 = Math.max(0, Math.ceil(Math.min(Z[a], Z[b], Z[c]) - EDGE));
    for (let m = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]) - EDGE)); m <= i1; m++) for (let n = j0; n <= j1; n++){
      const k = m * nz + n, l = cells.get(k); if (l) l.push(a, b, c); else cells.set(k, [a, b, c]);
    }
  }
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const part = new THREE.BufferGeometry(); part.attributes = geo.attributes; part.boundingSphere = geo.boundingSphere; part.boundingBox = geo.boundingBox;
  return { at(i, j){ const l = cells.get(i * nz + j); if (!l) return false; part.index = new THREE.BufferAttribute(new Uint32Array(l), 1); o.geometry = part; return true; }, done(){ o.geometry = geo; } };
}

/* audit whatever is built right now (the arena a mode or mission just put up, its props and its outskirts) */
export function auditBuilt(opt = {}){
  const hx = shared.arenaHalf - 1, hz = shared.arenaHalfZ - 1;   // clampToArena's rectangle
  const misses = [], ledges = [];
  for (const { o, b } of propsOf(shared.arenaGroup)){
    const x0 = Math.max(b.min.x, -hx), x1 = Math.min(b.max.x, hx), z0 = Math.max(b.min.z, -hz), z1 = Math.min(b.max.z, hz);
    if (x0 >= x1 || z0 >= z1) continue;                                  // wholly outside the play space
    let miss = 0, ledge = 0, worst = 0, ledgeY = 0, at = null;
    const over = columns(o, x0, z0, Math.ceil((x1 - x0) / STEP) + 1, Math.ceil((z1 - z0) / STEP) + 1);
    for (let x = x0 + STEP/2, i = 0; x < x1; x += STEP, i++) for (let z = z0 + STEP/2, j = 0; z < z1; z += STEP, j++){
      if (!over.at(i, j)) continue;                                       // the prop doesn't cover this sample
      O.set(x, b.max.y + 1, z); ray.set(O, DOWN); ray.far = b.max.y + 2;
      const hd = ray.intersectObject(o, false)[0];
      if (!hd) continue;                                                  // the prop doesn't cover this sample
      const top = hd.point.y;
      O.set(x, -0.5, z); ray.set(O, UP); ray.far = b.max.y + 2;
      const hu = ray.intersectObject(o, false)[0];
      const under = hu ? Math.max(0, hu.point.y) : 0;
      if (top < 0.25) continue;
      if (under > HEAD){                                                  // overhead: does it hold you once you're up there?
        if (under > REACH) continue;
        const held = Math.max(slabTop(x, z, 0.25, under), solidTop(x, z, 0.25));
        if (held < top - SINK - 0.3){ ledge++; ledgeY = Math.max(ledgeY, top); }
        continue;
      }
      const sink = top - solidTop(x, z, opt.pad ?? 0.25);
      if (sink > (opt.sink ?? SINK)){ miss++; if (sink > worst){ worst = sink; at = [+x.toFixed(1), +z.toFixed(1), +top.toFixed(1)]; } }
    }
    over.done();
    const area = miss * STEP * STEP, larea = ledge * STEP * STEP;
    if (area >= (opt.minArea ?? MIN_AREA) || (opt.all && area > 0)) misses.push({ prop: name(o), area: +area.toFixed(2), sink: +worst.toFixed(2), at, backdrop: isBackdrop(o) });
    if (larea >= MIN_AREA * 2) ledges.push({ prop: name(o), area: +larea.toFixed(2), top: +ledgeY.toFixed(1) });
  }
  misses.sort((a, b) => b.area * b.sink - a.area * a.sink);
  ledges.sort((a, b) => b.area - a.area);
  return { misses, ledges };
}

/* the level config a layout is built from (the first one in the game that uses it) */
export const levelFor = id => levelsByLayout()[id];

/* audit every layout (or the ones named): [{ id, solids, misses: [...], ledges: [...] }]. The game must be loaded (the
   arena builders lean on its scene and data), so this runs inside the game page: `await import('/tools/collision-audit.js')`. */
export function auditMaps(o = {}){
  const all = levelsByLayout();
  const ids = o.maps || Object.keys(all).filter(id => !all[id].ride), result = [];   // (ride: the speeder chase's road. Nobody stands on it, and what is in the way there is in its rows: speeder/road.js)
  for (const id of ids){
    if (!all[id]){ result.push({ id, error: 'no level uses this layout' }); continue; }
    try { result.push(auditLayout(id, all[id], o)); } catch (e){ result.push({ id, error: String(e && e.stack || e) }); }
  }
  return result;   // (the last layout stays built: the page is a test bench from here on)
}
