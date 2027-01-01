// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Enemy navigation: a grid over the arena and a flow field that leads every grounded foe to the player around cover.
//
// The old chase walked straight at the player and only steered around the one solid right in front of it, so a foe
// on the far side of a wall, an L-shaped ruin or a cover pod ground into it forever. Now:
//   · buildNav() lays a grid over the arena when it's built and measures each cell's CLEARANCE (distance to the
//     nearest real solid; shallow climbable steps don't count, foes walk up those);
//   · updateNav() runs a Dijkstra out from the player several times a second, once per body size (a brute needs a wider
//     gap than a trooper), so every cell knows its walking distance to the player. Hazard zones and vents cost extra
//     while they're about to fire, warning or firing, so foes walk around a lava surge instead of through it. A fill
//     stops a few metres past the farthest body that walks by it (the rest of the map is never asked), and a size
//     nobody on the field has isn't filled at all: a duel up close costs a sliver of a whole-map fill. A big fill (a
//     wave spread over a battle map) runs a slice per frame into a spare buffer and swaps in when it's done;
//   · navSteer() is what the AI asks each frame: straight at the player when the way is open, otherwise toward the
//     farthest cell down the field it can walk to in a straight line (smooth, not grid-zigzag).
//
// LEDGES: a "climbable" solid is only walked onto from within STEP_UP of its top (world/collision.js): a low step from the
// floor, a tall one only from the step below it. The hero hops onto a waist-high crate or a broken wall stub; a foe's feet
// can't. So every cell also knows the height of the ground it stands on (nav.top), no route or straight line climbs more
// than a step between cells (it may DROP off any ledge: the pursuit's stair lane ends in one), and a straight-line walk
// keeps clear of a climbable solid that rises more than a step above its own ground as it would of a wall (nav.ledge),
// nor does a route run along the foot of one. A foe used to be sent straight at a 0.9 m rubble gap in a fort wall (or a
// waist-high cot, a crate stack) and ground into it forever; now it walks round to the gate, and still walks up the
// temple's ziggurat a step at a time.

//
// A HUGE PLACE (an open zone wider than WIDE m: the salt flats of Orvane) is too big for one grid. There the grid is a WINDOW
// WIN m across round the hero, laid again a few rows a frame once they are SLIP m from its middle and somebody is about who
// walks by it. Past the window a spot is asked of the solids themselves, and a body walks straight in until it reaches it.

import { shared, player, solids, hazardZones, vents, enemies } from '../state.js';
import { allies } from '../allies/squad.js';
import { clamp } from '../utils.js';
import { hazardContains } from '../world/hazards.js';
import { STEP_UP, moundY } from '../world/collision.js';
import { FORGE_APPROACH, FORGE_COURT } from '../data/zone-tython.js';

const CS = 0.6;                         // cell size (world units)
const CLASSES = [0.62, 0.95];           // passable clearance: troopers, and big bodies (brutes, vital elites)
export const BIG_RADIUS = 0.85;         // a body radius above this paths as a big body
const REBUILD = 0.12;
const REBUILD_BIG = 0.18;               // a battle map's fill is the big one: refresh it a little less often                   // seconds between flow-field refreshes (the two sizes take turns)
const HOT_COST = 7;                     // extra cost per cell of a warning/firing hazard (avoid, but never a wall)
const IDLE_COST = 0.25;                 // a resting hazard is only mildly disliked
const LINE_PAD = 0.12;                  // straight-line moves keep this much more room than the grid needs
const INF = 1e9;
const WIDE = 500, WIN = 210, SLIP = 52, ROWS_MS = 1.2;
let CLIMB = 0.501;                      // the most the ground may rise between two neighbouring cells on a walk (STEP_UP: set in buildNav)
const BIG_RANGE = 46;                   // a battle map's flow field reaches this far (walking metres) from the hero
const BUDGET = 1.5;                     // ms of a frame a fill may take; a bigger one carries on next frame
const MARGIN = 6;                       // a fill reaches this far (walking metres) past the last body that reads it
const REACH = 3;                        // cells: navSteer's search round a body standing on a closed cell

const nav = {
  n: 0, nz: 0, half: 0, halfZ: 0, ox: 0, oz: 0,   // cells across (x) and along (z), arena half-sizes, grid origin (−half)
  clear: null,                          // Float32Array clearance per cell
  top: null,                            // Float32Array: the height of the ground at each cell (a step, a hill, a deck; 0 = floor)
  ledge: null,                          // Float32Array: clearance counting the steps too tall to mount from this cell as walls
  hz: null,                             // Int16Array: hazard index + 1 per cell (0 = none); vents come after zones
  dist: [null, null],                   // Float32Array walking distance to the player, per class
  back: [null, null],                   // the spare per class, which a fill under way writes
  t: 0, flip: 0,
  heap: null, heapN: 0,
  near: null, stamp: 0,                 // Uint16Array: cells within REACH of a body, stamped per fill
  fresh: [false, false],                // was this size's field filled for where the hero is now?
};
const wants = [[], []];                 // per size: the cells (x, z pairs) of the bodies that walk by its field

let win = null;                         // a huge place: { cx, cz } the window's middle, and `next`, the one being laid
const cellOf = v => Math.floor((v - nav.ox) / CS);
const cellOfZ = v => Math.floor((v - nav.oz) / CS);
const centre = i => nav.ox + (i + 0.5) * CS;
const centreZ = i => nav.oz + (i + 0.5) * CS;
const inGrid = (ix, iz) => ix >= 0 && iz >= 0 && ix < nav.n && iz < nav.nz;

/* the ground a body stands on at a point: the highest climbable top (a step, a deck, a hill) over it, 0 on the floor */
function topOf(list, x, z){
  let g = 0;
  for (const c of list){
    if (!c.climbable || c.y0) continue;
    if (c.mound){ const y = moundY(c, x, z); if (y > g) g = y; continue; }
    if (c.h > g && (c.box ? Math.abs(x - c.x) <= c.hx && Math.abs(z - c.z) <= c.hz : Math.hypot(x - c.x, z - c.z) <= c.r)) g = c.h;
  }
  return g;
}
/* distance from a point to the nearest real solid (0 inside one). The grid build asks this of every cell against every
   solid (a battle map: a hundred thousand cells), so the walls are packed flat once per build (packWalls) and compared
   squared: a wall further off along z than the best so far is passed over before any square root */
let W_N = 0, W_BOX = new Uint8Array(0), W_X = new Float64Array(0), W_Z = new Float64Array(0), W_HX = new Float64Array(0), W_HZ = new Float64Array(0);
function packWalls(){
  const list = solids.filter(c => !c.climbable && !c.y0);   // steps and hills are walked over (a tall step: nav.ledge), an overhead slab under
  W_N = list.length;
  if (W_X.length < W_N){ W_BOX = new Uint8Array(W_N); W_X = new Float64Array(W_N); W_Z = new Float64Array(W_N); W_HX = new Float64Array(W_N); W_HZ = new Float64Array(W_N); }
  list.forEach((c, i) => { W_BOX[i] = c.box ? 1 : 0; W_X[i] = c.x; W_Z[i] = c.z; W_HX[i] = c.box ? c.hx : c.r; W_HZ[i] = c.box ? c.hz : c.r; });
}
function clearanceAt(x, z){
  let best = 99, b2 = 99 * 99;
  for (let i = 0; i < W_N; i++){
    const dz = Math.max(Math.abs(z - W_Z[i]) - W_HZ[i], 0);
    if (dz * dz >= b2) continue;
    let d2;
    if (W_BOX[i]){ const dx = Math.max(Math.abs(x - W_X[i]) - W_HX[i], 0); d2 = dx * dx + dz * dz; }
    else { const ex = x - W_X[i], ez = z - W_Z[i], d = Math.max(0, Math.sqrt(ex * ex + ez * ez) - W_HX[i]); d2 = d * d; }
    if (d2 < b2){ b2 = d2; best = Math.sqrt(d2); }
  }
  return best;
}

/* distance to the nearest step too tall to mount from ground `level` (the list is short: tallSteps) */
let tallSteps = [];
function ledgeClear(list, x, z, level){
  let best = 99;
  for (const c of list){
    if (!c.climbable || c.mound || c.y0 || c.h <= level + CLIMB) continue;
    // A broad, continuous staircase has successive .4m treads: two ahead
    // are taller than STEP_UP but are not a wall across the walking lane.
    // Only the explicitly authored Tython north treads qualify, and only
    // well inside their edges. topOf and every adjacent-cell climb check
    // still read the real slabs and retain the ordinary STEP_UP threshold.
    if(c.tythonStair&&Math.abs(x-c.x)<=c.hx-CLASSES[1]&&Math.abs(z-c.z)<=c.hz+CLASSES[1]+CS)continue;
    let d;
    if (c.box){ const dx = Math.max(Math.abs(x - c.x) - c.hx, 0), dz = Math.max(Math.abs(z - c.z) - c.hz, 0); d = Math.hypot(dx, dz); }
    else d = Math.max(0, Math.hypot(x - c.x, z - c.z) - c.r);
    if (d < best) best = d;
  }
  return best;
}

/* a zone's worth of solids (an open zone holds a whole city: data/zones.js): clearance is looked up through a coarse bucket
   grid of the solids, and capped at BUCKET_CAP (nothing reads a clearance past a few metres) */
const BUCKET = 8, BUCKET_CAP = 12, BUCKET_FROM = 400;
let buckets = null;
function bucketSolids(){
  const hx = nav.half, hz = nav.halfZ, bn = Math.ceil(hx * 2 / BUCKET), bz = Math.ceil(hz * 2 / BUCKET);
  const b = { n: bn, nz: bz, cells: Array.from({ length: bn * bz }, () => []), sea: solids.find(c => c.water) };   // (sea: a country that is mostly water, and nobody walks out onto it: data/zone-vell.js)
  for (const c of solids){
    if (c.y0) continue;   // (climbable steps too: the ground's height, nav.top, is read through the buckets)
    const ex = (c.box ? c.hx : c.r) + BUCKET_CAP, ez = (c.box ? c.hz : c.r) + BUCKET_CAP;
    const i0 = Math.max(0, Math.floor((c.x - ex + hx) / BUCKET)), i1 = Math.min(bn - 1, Math.floor((c.x + ex + hx) / BUCKET));
    const j0 = Math.max(0, Math.floor((c.z - ez + hz) / BUCKET)), j1 = Math.min(bz - 1, Math.floor((c.z + ez + hz) / BUCKET));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) b.cells[j * bn + i].push(c);
  }
  return b;
}
const bucketAt = (x, z) => {
  const b = buckets, i = Math.floor((x + nav.half) / BUCKET), j = Math.floor((z + nav.halfZ) / BUCKET);
  return i < 0 || j < 0 || i >= b.n || j >= b.nz ? null : b.cells[j * b.n + i];
};
function clearanceBucketed(x, z){
  const cell = bucketAt(x, z);
  if (!cell || buckets.sea && buckets.sea.water(x, z)) return 0;
  let best = BUCKET_CAP;
  for (const c of cell){
    if (c.climbable) continue;
    let d;
    if (c.box){ const dx = Math.max(Math.abs(x - c.x) - c.hx, 0), dz = Math.max(Math.abs(z - c.z) - c.hz, 0); d = Math.hypot(dx, dz); }
    else d = Math.max(0, Math.hypot(x - c.x, z - c.z) - c.r);
    if (d < best) best = d;
  }
  return best;
}

/* call after an arena is built (solids, hazard zones and vents are all in place) */
export function buildNav(){
  nav.half = shared.arenaHalf; nav.halfZ = shared.arenaHalfZ || shared.arenaHalf;   // a long arena (the pursuit route) is deeper than it is wide
  const wide = nav.half * 2 > WIDE;
  win = wide ? { ...middle(playerAt()), next: null } : null;
  nav.ox = wide ? win.cx - WIN / 2 : -nav.half; nav.oz = wide ? win.cz - WIN / 2 : -nav.halfZ;
  CLIMB = STEP_UP + 1e-3;   // (read here, not at load: collision.js and the enemies import each other)
  nav.n = Math.ceil((wide ? WIN : nav.half * 2) / CS); nav.nz = Math.ceil((wide ? WIN : nav.halfZ * 2) / CS);
  const N = nav.n * nav.nz;
  nav.clear = new Float32Array(N);
  nav.top = new Float32Array(N);
  nav.ledge = new Float32Array(N);
  nav.hz = new Int16Array(N);
  nav.dist = [new Float32Array(N).fill(INF), new Float32Array(N).fill(INF)];
  nav.back = [new Float32Array(N), new Float32Array(N)];   // the field a fill is writing (swapped in when it's done)
  job.on = false;
  nav.done = new Uint8Array(N);
  nav.heap = new Int32Array(N * 9 + 64);   // room for every relaxation (stale entries stay queued)
  nav.near = new Uint16Array(N); nav.stamp = 0;
  buckets = wide || (solids.length >= BUCKET_FROM && nav.half >= 100) ? bucketSolids() : null;   // (only an open zone: every other map keeps the exact scan)
  readCells(0, 0, nav.n - 1, nav.nz - 1);
  if (!wide) buckets = null;   // (a huge place goes on asking them)
  // a long route (the pursuit) is mostly far behind or far ahead: fill only this far out, so a refresh stays cheap
  // and so is a battle map (shared.arenaBig): only the fight around the hero needs routing; foes further out walk
  // straight in until they reach the filled stretch
  nav.range = nav.halfZ > nav.half * 1.5 ? 70 : shared.arenaBig ? BIG_RANGE : INF;
  nav.t = 0; nav.primed = false; nav.fresh = [false, false];
}

const playerAt = () => player.group ? player.group.position : { x: 0, z: 0 };
// a window's middle for a hero at p: on the cell grid, so a cell keeps its place from one window to the next
const middle = p => ({ cx: Math.round(p.x / CS) * CS, cz: Math.round(p.z / CS) * CS });
/* the window follows the hero: the next one is laid beside the one in use, ROWS_MS of rows a frame, and swapped in whole */
function slideWindow(pp){
  const W = win;
  if (!W.next){
    const off = Math.max(Math.abs(pp.x - W.cx), Math.abs(pp.z - W.cz));
    if (off < SLIP || !(enemies.length || allies.length || shared.templeRooms?.stream==='full')) return;
    const N = nav.n * nav.nz, m = middle(pp);
    W.next = { ...m, row: 0, g: { ox: m.cx - WIN / 2, oz: m.cz - WIN / 2, clear: new Float32Array(N), top: new Float32Array(N), ledge: new Float32Array(N), hz: new Int16Array(N) } };
    if (off > WIN / 2) finishWindow(Infinity);   // (they were set down somewhere else: at once)
    return;
  }
  finishWindow(ROWS_MS);
}
function finishWindow(ms){
  const X = win.next, was = {}, t0 = performance.now(); for (const k in X.g){ was[k] = nav[k]; nav[k] = X.g[k]; }
  while (X.row < nav.nz && performance.now() - t0 < ms){ readCells(0, X.row, nav.n - 1, Math.min(nav.nz - 1, X.row + 5)); X.row += 6; }
  if (X.row < nav.nz){ Object.assign(nav, was); return; }
  win.cx = X.cx; win.cz = X.cz; win.next = null; job.on = false; nav.primed = false; nav.t = 0; nav.fresh = [false, false];
  for (const d of nav.dist) d.fill(INF);
}

// the clearance, the ground and the hazard of the cells from (i0, j0) to (i1, j1), off the solids as they stand
function readCells(i0, j0, i1, j1){
  const edge = nav.half - 1, edgeZ = nav.halfZ - 1;   // clampToArena keeps bodies inside this rectangle
  if (!buckets) packWalls();
  const clearOf = buckets ? clearanceBucketed : clearanceAt;
  tallSteps = solids.filter(c => c.climbable && !c.mound && !c.y0 && c.h > CLIMB);   // the only steps that can wall a cell
  const steps = solids.filter(c => c.climbable && !c.y0);   // (only climbables and hills are ground: the rest are walls)
  const groundOf = buckets ? (x, z) => { const cell = bucketAt(x, z); return cell ? topOf(cell, x, z) : 0; } : (x, z) => steps.length ? topOf(steps, x, z) : 0;
  for (let iz = j0; iz <= j1; iz++) for (let ix = i0; ix <= i1; ix++){
    const x = centre(ix), z = centreZ(iz), k = iz * nav.n + ix;
    const level = nav.top[k] = groundOf(x, z);
    nav.clear[k] = (Math.abs(x) > edge || Math.abs(z) > edgeZ) ? 0 : clearOf(x, z);
    nav.ledge[k] = nav.clear[k] > 0 && tallSteps.length ? Math.min(nav.clear[k], ledgeClear(buckets ? bucketAt(x, z) || [] : tallSteps, x, z, level)) : nav.clear[k];
    let h = 0;
    for (let i = 0; i < hazardZones.length && !h; i++) if (hazardContains(hazardZones[i], x, z) && !(hazardZones[i].top && level >= hazardZones[i].top)) h = i + 1;   // (`top`: a bridge over it is clear of it)
    for (let i = 0; i < vents.length && !h; i++){
      const p = vents[i].group.position;
      if (Math.hypot(x - p.x, z - p.z) < 2.6) h = hazardZones.length + i + 1;
    }
    nav.hz[k] = h;
  }
}
/* STONE CAME DOWN HERE, or went (boss/vexis-room.js): the cells within r m of (x, z) are read again, and the way round it is
   worked out afresh next frame. The whole grid takes long enough to be felt in the middle of a fight, and nothing further
   off than that ever looked this far for a wall */
export function patchNav(x, z, r = 5){
  if (!nav.n || nav.half !== shared.arenaHalf) return;
  if (win) buckets = bucketSolids();
  const i0 = clamp(cellOf(x - r), 0, nav.n - 1), i1 = clamp(cellOf(x + r), 0, nav.n - 1), j0 = clamp(cellOfZ(z - r), 0, nav.nz - 1), j1 = clamp(cellOfZ(z + r), 0, nav.nz - 1);
  readCells(i0, j0, i1, j1);
  nav.t = 0; nav.still = 99;
}

/* …and round each of `list`: solids that have just come or gone (a door, a ship that lifted, a duel's cover, a find's boulders) */
export function patchSolids(list, r = 5){ for (const c of list) patchNav(c.x, c.z, r + (c.box ? Math.max(c.hx, c.hz) : c.r)); }

// Cold-room collider publication: refresh a bounded number of rows before
// the room readiness gate opens. If the wide window shifts, the new window
// sees the already-published colliders; restart only the overlapping patch.
export function* patchNavSteps(x,z,r=5){
 if(!nav.n||nav.half!==shared.arenaHalf)return;
 let origin=null,row=0;
 for(;;){
   const key=nav.ox+':'+nav.oz;
   const i0=clamp(cellOf(x-r),0,nav.n-1),i1=clamp(cellOf(x+r),0,nav.n-1),j0=clamp(cellOfZ(z-r),0,nav.nz-1),j1=clamp(cellOfZ(z+r),0,nav.nz-1);
   if(origin!==key){origin=key;row=j0;if(win)buckets=bucketSolids();}
   if(row>j1)break;
   readCells(i0,row,i1,Math.min(j1,row+1));row+=2;
   yield;
 }
 nav.t=0;nav.still=99;
}

/* is hazard h (index + 1) about to warn, warning or firing? The lead time stops a foe stepping onto a vent or
   channel that will flare before it's across (a vent runs a 3s cycle: 1.5 idle, 0.5 warning, 1.0 firing) */
const LEAD = 0.8;
function hazardHot(h){
  if (h <= hazardZones.length){
    const z = hazardZones[h - 1], cyc = z.t % z.period;
    return cyc >= z.period - z.activeDur - z.warnDur - LEAD;
  }
  const v = vents[h - hazardZones.length - 1];
  return !!v && v.cycle > 1.5 - LEAD;
}

// ---- binary min-heap of cell indices keyed by the dist array being filled ----
function push(d, k){
  const H = nav.heap; let i = nav.heapN++;
  H[i] = k;
  while (i > 0){ const p = (i - 1) >> 1; if (d[H[p]] <= d[k]) break; H[i] = H[p]; H[p] = k; i = p; }
}
function pop(d){
  const H = nav.heap, top = H[0], last = H[--nav.heapN];
  let i = 0;
  if (nav.heapN > 0){
    H[0] = last;
    for (;;){
      const l = i*2 + 1, r = l + 1; let m = i;
      if (l < nav.heapN && d[H[l]] < d[H[m]]) m = l;
      if (r < nav.heapN && d[H[r]] < d[H[m]]) m = r;
      if (m === i) break;
      const tmp = H[i]; H[i] = H[m]; H[m] = tmp; i = m;
    }
  }
  return top;
}

const NBX = [1, -1, 0, 0, 1, 1, -1, -1], NBZ = [0, 0, 1, -1, 1, -1, 1, -1];   // 4 straight, then 4 diagonal
const NB = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[-1,-1,Math.SQRT2]];

/* A fill runs as a JOB: it writes into a spare buffer a slice per frame (BUDGET ms), and the finished field swaps in
   whole, so what the foes read is always a complete field and no frame pays for a whole one. */
const job = { on: false, cls: 0, d: null, W: [], hot: new Uint8Array(64), left: 0, limit: 0, seedR: 0 };
let gotScratch = new Uint8Array(64);
function beginFill(cls, px, pz, hot){
  const d = nav.back[cls], need = CLASSES[cls], n = nav.n, C = nav.clear;
  d.fill(INF);
  nav.heapN = 0;
  // seed every open cell near the player (they may be on a crate or the gantry, whose own cells are closed)
  const pcx = cellOf(px), pcz = cellOfZ(pz);
  for (const R of [1.6, 4, 8]){
    const rc = Math.ceil(R / CS);
    for (let dz = -rc; dz <= rc; dz++) for (let dx = -rc; dx <= rc; dx++){
      const ix = pcx + dx, iz = pcz + dz;
      if (!inGrid(ix, iz)) continue;
      const k = iz*n + ix;
      if (C[k] < need) continue;
      const g = Math.hypot(centre(ix) - px, centreZ(iz) - pz);
      if (g > R || g >= d[k]) continue;
      d[k] = g; push(d, k);
    }
    if (nav.heapN){ job.seedR = R; break; }
  }
  nav.done.fill(0);
  // the bodies that will read this field (copied: the live list is gathered afresh while the job runs): once the
  // fill has reached every one, it goes MARGIN further and stops
  const W = job.W; W.length = 0; for (const v of wants[cls]) W.push(v);
  if (gotScratch.length < W.length / 2) gotScratch = new Uint8Array(W.length);
  if (job.hot.length < hot.length) job.hot = new Uint8Array(hot.length);
  job.hot.set(hot);
  const near = nav.near;
  if (++nav.stamp > 65000){ nav.stamp = 1; near.fill(0); }
  // a body is reached when its own cell is; one on a closed cell (pressed into cover) when a cell navSteer would
  // look to from there is
  for (let w = 0; w < W.length; w += 2){
    gotScratch[w >> 1] = 0;
    if (C[W[w+1]*n + W[w]] >= need){ near[W[w+1]*n + W[w]] = nav.stamp; continue; }
    for (let jz = Math.max(0, W[w+1] - REACH); jz <= Math.min(nav.nz - 1, W[w+1] + REACH); jz++)
      for (let jx = Math.max(0, W[w] - REACH); jx <= Math.min(n - 1, W[w] + REACH); jx++) near[jz*n + jx] = nav.stamp;
  }
  job.on = true; job.cls = cls; job.d = d;
  job.left = W.length >> 1; job.limit = job.left ? nav.range : -1;
}
// work the job for up to `budget` ms; true once the field is finished and in use
function runFill(budget){
  const cls = job.cls, d = job.d, need = CLASSES[cls], n = nav.n, C = nav.clear, W = job.W, got = gotScratch, hot = job.hot;
  const done = nav.done, near = nav.near, stamp = nav.stamp, hzc = nav.hz, D1 = CS, D2 = CS * Math.SQRT2, T = nav.top, LG = nav.ledge;
  const closed = w => C[W[w+1]*n + W[w]] < need;
  const t0 = performance.now();
  let pops = 0;
  while (nav.heapN){
    if ((++pops & 255) === 0 && performance.now() - t0 > budget) return false;   // the rest next frame
    const k = pop(d);
    if (done[k]) continue;   // a stale queue entry
    done[k] = 1;
    const ix = k % n, iz = (k - ix) / n, dk = d[k];
    if (dk > job.limit) break;   // past everyone who walks by it, or (a long arena) past the stretch around the player
    if (job.left && near[k] === stamp){
      for (let w = 0; w < W.length; w += 2){
        if (got[w >> 1]) continue;
        if (closed(w) ? Math.abs(W[w] - ix) <= REACH && Math.abs(W[w+1] - iz) <= REACH : W[w] === ix && W[w+1] === iz){ got[w >> 1] = 1; job.left--; }
      }
      if (!job.left) job.limit = Math.min(nav.range, dk + MARGIN);
    }
    // a cell at the foot of a step too tall to mount (a waist-high crate, a wall stub) is somewhere a foe ends up (it
    // dropped off the top, or was knocked there) and walks out of, never a lane to walk along: it leads on only to the
    // tops a foe drops from. (Round the hero it's the end of the walk: no rule there.)
    const foot = LG[k] < need && dk > job.seedR;
    for (let q = 0; q < 8; q++){
      const ox = NBX[q], oz = NBZ[q], jx = ix + ox, jz = iz + oz;
      if (jx < 0 || jz < 0 || jx >= n || jz >= nav.nz) continue;
      const j = k + oz*n + ox;
      if (C[j] < need || done[j]) continue;
      if (q >= 4 && (C[k + ox] < need || C[k + oz*n] < need)) continue;   // no cutting a corner
      if (T[k] - T[j] > CLIMB) continue;   // a foe walks j → k: never up more than a step (it drops down any ledge)
      if (foot && T[j] - T[k] <= CLIMB) continue;
      let step = q < 4 ? D1 : D2;
      const h = hzc[j];
      if (h) step += (hot[h] ? HOT_COST : IDLE_COST) * CS;
      const nd = dk + step;
      if (nd < d[j]){ d[j] = nd; push(d, j); }
    }
  }
  nav.back[cls] = nav.dist[cls]; nav.dist[cls] = d;   // swap the finished field in
  job.on = false; nav.fresh[cls] = true;
  return true;
}

// who walks by which field: the grounded foes (by body size, as ai.js and director.js ask) and the squad (troopers' size)
function gatherWants(){
  wants[0].length = 0; wants[1].length = 0;
  for (const e of enemies){
    if (e.dead || e.t.fly || !e.group) continue;
    const p = e.group.position;
    wants[navClass(0.7 * (e.t.scale || 1))].push(clamp(cellOf(p.x), 0, nav.n - 1), clamp(cellOfZ(p.z), 0, nav.nz - 1));
  }
  for (const a of allies) if (a.group){ const p = a.group.position; wants[0].push(clamp(cellOf(p.x), 0, nav.n - 1), clamp(cellOfZ(p.z), 0, nav.nz - 1)); }
}
// does this size's field still reach everyone who reads it? (a body on a closed cell, pressed into cover, is never reached)
function covers(cls){
  const W = wants[cls], d = nav.dist[cls], need = CLASSES[cls];
  for (let w = 0; w < W.length; w += 2){ const k = W[w+1]*nav.n + W[w]; if (d[k] >= INF && nav.clear[k] >= need) return false; }
  return true;
}
// start a size's fill (and its first slice); `now`: finish it on the spot (the first fills, under the load)
function fill(cls, pp, now){
  if (!wants[cls].length){ nav.fresh[cls] = false; return; }   // nobody this size on the field: skip it
  beginFill(cls, pp.x, pp.z, nav.hotNow);
  runFill(now ? Infinity : BUDGET);
}

const hotSig = a => { let h = 0; for (let i = 1; i < a.length; i++) h = (h * 3 + a[i]) | 0; return h; };   // which hazards are hot, as one number
const hotScratch = { a: new Uint8Array(64) };
function hotTable(){
  const m = hazardZones.length + vents.length + 1;
  if (hotScratch.a.length < m) hotScratch.a = new Uint8Array(m * 2);
  const a = hotScratch.a;
  for (let h = 1; h < m; h++) a[h] = hazardHot(h) ? 1 : 0;
  return a;
}

/* once per frame from updateEnemies: a fill under way gets its slice; otherwise refresh one size's field on a short
   timer (the two sizes take turns, so each is at most ~0.25s old, plus the few frames a big fill is spread over) */
export function updateNav(dt, pp){
  if (!nav.n || nav.half !== shared.arenaHalf || nav.halfZ !== (shared.arenaHalfZ || shared.arenaHalf)) buildNav();
  if (win) slideWindow(pp);
  nav.t -= dt;
  if (job.on){ runFill(BUDGET); return; }
  if (nav.t > 0) return;
  nav.t = shared.arenaBig ? REBUILD_BIG : REBUILD;
  nav.hotNow = hotTable();
  gatherWants();
  if (!nav.primed){ fill(0, pp, true); fill(1, pp, true); nav.primed = true; nav.at = [cellOf(pp.x), cellOfZ(pp.z)]; nav.hotSig = hotSig(nav.hotNow); nav.still = 0; nav.pending = -1; return; }
  // standing still with no hazard changing: the field is already right, so don't pay for a re-fill (up to 2 s, to be
  // safe), unless a body has walked (or spawned) past where the last fill stopped
  const cx = cellOf(pp.x), cz = cellOfZ(pp.z), sig = hotSig(nav.hotNow);
  if (cx === nav.at[0] && cz === nav.at[1] && sig === nav.hotSig && nav.still < 16){
    nav.still++;
    if (nav.pending >= 0){ fill(nav.pending, pp); nav.pending = -1; }   // the other size catches up with where we stopped
    else for (let c = 0; c < 2; c++) if (wants[c].length && (!nav.fresh[c] || !covers(c))){ fill(c, pp); break; }
    return;
  }
  nav.at[0] = cx; nav.at[1] = cz; nav.hotSig = sig; nav.still = 0;
  nav.flip ^= 1;
  if (!wants[nav.flip].length) nav.flip ^= 1;   // a size nobody has: the other one refreshes in its turn
  fill(nav.flip, pp);
  nav.pending = wants[nav.flip ^ 1].length ? nav.flip ^ 1 : -1;
  if (nav.pending < 0) nav.fresh[nav.flip ^ 1] = false;
}

export const navClass = radius => radius > BIG_RADIUS ? 1 : 0;

/* is this exact point open for a body of this class (and not on a live hazard)? Clearance is stored at cell centres,
   so take off the distance to the centre: a straight line then never grazes a corner the cell grid rounds away */
function openPoint(cls, x, z){
  const ix = cellOf(x), iz = cellOfZ(z);
  if (!inGrid(ix, iz)) return !!win && clearanceBucketed(x, z) >= CLASSES[cls] + LINE_PAD;
  const k = iz*nav.n + ix;
  if (nav.ledge[k] - Math.hypot(x - centre(ix), z - centreZ(iz)) < CLASSES[cls] + LINE_PAD) return false;   // (a tall step is a wall here)
  return !(nav.hz[k] && nav.hotNow && nav.hotNow[nav.hz[k]]);
}

/* can a body of this class walk the straight line a → b (open ground, no live hazard)? The last `short` units are
   not checked: the player's own spot may be tight against cover, and that must not count as a blocked approach. */
export function navLineClear(ax, az, bx, bz, cls, short = 0){
  if (!nav.n) return true;
  const L = Math.hypot(bx - ax, bz - az), steps = Math.ceil(L / (CS * 0.5)), end = L > 0 ? 1 - short / L : 0;
  let level = groundAt(ax, az);
  for (let s = 1; s <= steps; s++){
    const t = s / steps;
    if (t > end) break;
    const x = ax + (bx - ax)*t, z = az + (bz - az)*t;
    if (!openPoint(cls, x, z)) return false;
    const g = groundAt(x, z);
    if (g - level > CLIMB) return false;   // a ledge too tall to step up
    level = g;
  }
  return true;
}

/* the ground height the grid holds at a point (0 off the grid) */
function groundAt(x, z){
  const ix = cellOf(x), iz = cellOfZ(z);
  return inGrid(ix, iz) ? nav.top[iz*nav.n + ix] : 0;
}

/* walking distance to the player from here (falls back to Infinity off the field) */
export function navDist(x, z, cls){
  if (!nav.n) return Infinity;
  const ix = clamp(cellOf(x), 0, nav.n - 1), iz = clamp(cellOfZ(z), 0, nav.nz - 1);
  const d = nav.dist[cls][iz*nav.n + ix];
  return d >= INF ? Infinity : d;
}

/* which way should a foe at (x, z) walk to reach the player at (px, pz)? Writes a unit vector into out and returns
   true when the straight line is open (the AI keeps its own approach, stalking and circling then), false when it is
   following the field around something. */
export function navSteer(x, z, px, pz, cls, out){
  if (!nav.n || navLineClear(x, z, px, pz, cls, 1.3)){
    const dx = px - x, dz = pz - z, l = Math.hypot(dx, dz) || 1;
    out.x = dx / l; out.z = dz / l;
    return true;
  }
  const d = nav.dist[cls], n = nav.n;
  let ix = clamp(cellOf(x), 0, n - 1), iz = clamp(cellOfZ(z), 0, nav.nz - 1);
  // standing in a closed cell (pressed against cover, or knocked onto a crate)? start from the best open neighbour
  if (d[iz*n + ix] >= INF){
    let best = INF, bx = ix, bz = iz;
    for (let r = 1; r <= 3 && best >= INF; r++)
      for (let oz = -r; oz <= r; oz++) for (let ox = -r; ox <= r; ox++){
        const jx = ix + ox, jz = iz + oz;
        if (!inGrid(jx, jz) || nav.top[jz*n + jx] - nav.top[iz*n + ix] > CLIMB) continue;
        const v = d[jz*n + jx] + Math.hypot(ox, oz) * CS;
        if (v < best){ best = v; bx = jx; bz = jz; }
      }
    if (best >= INF){   // nowhere to go (sealed in): head straight for the player and let collision sort it out
      const dx = px - x, dz = pz - z, l = Math.hypot(dx, dz) || 1;
      out.x = dx / l; out.z = dz / l;
      return true;
    }
    const tx = centre(bx) - x, tz = centreZ(bz) - z, l = Math.hypot(tx, tz) || 1;
    out.x = tx / l; out.z = tz / l;
    return false;
  }
  // walk downhill up to 10 cells, then aim at the farthest one still reachable in a straight line
  const need = CLASSES[cls];
  let cx = ix, cz = iz, aimX = centre(ix), aimZ = centreZ(iz);
  for (let s = 0; s < 10; s++){
    let best = d[cz*n + cx], nx = -1, nz = -1;
    for (const [ox, oz] of NB){
      const jx = cx + ox, jz = cz + oz;
      if (!inGrid(jx, jz)) continue;
      const dh = nav.top[jz*n + jx] - nav.top[cz*n + cx];
      if (dh > CLIMB) continue;   // nearer the hero, but up a ledge it can't step
      if (nav.ledge[jz*n + jx] < need && dh >= -CLIMB) continue;   // nor along the foot of one (only a drop lands there)
      const v = d[jz*n + jx];
      if (v < best){ best = v; nx = jx; nz = jz; }
    }
    if (nx < 0) break;
    cx = nx; cz = nz;
    const wx = centre(cx), wz = centreZ(cz);
    if (s > 0 && !navLineClear(x, z, wx, wz, cls)) break;
    aimX = wx; aimZ = wz;
  }
  const tx = aimX - x, tz = aimZ - z, l = Math.hypot(tx, tz);
  if (l < 0.05){ const dx = px - x, dz = pz - z, m = Math.hypot(dx, dz) || 1; out.x = dx / m; out.z = dz / m; return true; }
  out.x = tx / l; out.z = tz / l;
  return false;
}

/* open space around a point (for picking which way to sidestep) */
export function navClearance(x, z){
  if (!nav.n) return 99;
  const ix = cellOf(x), iz = cellOfZ(z);
  return inGrid(ix, iz) ? nav.clear[iz*nav.n + ix] : win ? clearanceBucketed(x, z) : 0;
}

export const NAV = nav;   // debug handle (window.GAME.nav)

/* ============================================================
   ROUTES TO ANY SPOT — the flow field only leads to the player; a squadmate making for its own spot (a formation
   slot, a hold or cover spot, a MOVE THERE beacon) asks for a route there instead. A* over the same clearance grid,
   capped at `budget` cells, then pulled taut into the few corners a body has to turn (allies/squad.js)
   ============================================================ */
const R = { g: null, came: null, seen: null, gen: 0, f: null, heap: null, n: 0 };
function rPush(k){
  const H = R.heap, f = R.f; let i = R.n++;
  H[i] = k;
  while (i > 0){ const p = (i - 1) >> 1; if (f[H[p]] <= f[k]) break; H[i] = H[p]; H[p] = k; i = p; }
}
function rPop(){
  const H = R.heap, f = R.f, top = H[0], last = H[--R.n];
  let i = 0;
  if (R.n > 0){
    H[0] = last;
    for (;;){
      const l = i*2 + 1, r = l + 1; let m = i;
      if (l < R.n && f[H[l]] < f[H[m]]) m = l;
      if (r < R.n && f[H[r]] < f[H[m]]) m = r;
      if (m === i) break;
      const tmp = H[i]; H[i] = H[m]; H[m] = tmp; i = m;
    }
  }
  return top;
}
const cellOpen = (cls, k) => nav.clear[k] >= CLASSES[cls];
/* is (x, z) open ground for a body of this class? */
export const navOpenAt = (x, z, cls = 0) => !nav.n || openPoint(cls, x, z);
/* the nearest open ground to (x, z) within `reach` m (itself when it is open), written into out; false if none */
export function navNearestOpen(x, z, cls, reach, out){
  if (!nav.n || openPoint(cls, x, z)){ out.x = x; out.z = z; return true; }
  for (let r = 0.6; r <= reach; r += 0.6){
    let best = -1, bx = 0, bz = 0;
    const steps = Math.max(8, Math.round(r * 6));
    for (let s = 0; s < steps; s++){
      const a = s / steps * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      if (!openPoint(cls, px, pz)) continue;
      const c = navClearance(px, pz);
      if (c > best){ best = c; bx = px; bz = pz; }
    }
    if (best >= 0){ out.x = bx; out.z = bz; return true; }
  }
  return false;
}
/* a walking route a → b: an array of [x, z] corners ending at b, or null (no grid, or no way there in budget) */
export function navRoute(ax, az, bx, bz, cls = 0, budget = 5000){
  // On Tython the raised Forge court has a carved, genuine long switchback
  // from its Cold Hearth waystone. From the far valley an octile heuristic
  // points straight at the steep bank and can spend most of the search
  // exploring it: use the known approach as a routing landmark instead.
  // Both legs still use the same A*, collision, clearance and climb tests;
  // their combined expansions never exceed the caller's original budget.
  if(budget>=12000&&shared.arenaLevel?.layout==='zoTython'&&Math.hypot(bx-FORGE_COURT.x,bz-FORGE_COURT.z)<=FORGE_COURT.r+5){
    const [wx,wz0]=FORGE_APPROACH[0],wz=wz0+3;
    if(Math.hypot(ax-wx,az-wz)>100){
      const used={spent:0},first=searchRoute(ax,az,wx,wz,cls,Math.floor(budget*.88),used);
      if(!first)return null;
      const second=searchRoute(wx,wz,bx,bz,cls,Math.max(0,budget-used.spent));
      return second?first.concat(second):null;
    }
  }
  return searchRoute(ax,az,bx,bz,cls,budget);
}
function searchRoute(ax, az, bx, bz, cls, budget, meter=null){
  if (!nav.n) return null;
  const n = nav.n, N = n * nav.nz;
  if (!R.g || R.g.length !== N){ R.g = new Float32Array(N); R.f = new Float32Array(N); R.came = new Int32Array(N); R.seen = new Uint32Array(N); R.heap = new Int32Array(N * 9 + 64); R.gen = 0; }
  const gen = ++R.gen;
  // start and goal: the nearest open cells (a body pressed to cover stands in a closed one)
  const near = (x, z) => {
    const ix = clamp(cellOf(x), 0, n - 1), iz = clamp(cellOfZ(z), 0, nav.nz - 1);
    if (cellOpen(cls, iz*n + ix)) return iz*n + ix;
    for (let r = 1; r <= 4; r++) for (let oz = -r; oz <= r; oz++) for (let ox = -r; ox <= r; ox++){
      const jx = ix + ox, jz = iz + oz;
      if (inGrid(jx, jz) && cellOpen(cls, jz*n + jx)) return jz*n + jx;
    }
    return -1;
  };
  const s = near(ax, az), t = near(bx, bz);
  if (s < 0 || t < 0) return null;
  const tx = t % n, tz = (t - tx) / n;
  const h = k => { const ix = k % n, iz = (k - ix) / n, dx = Math.abs(ix - tx), dz = Math.abs(iz - tz); return CS * (Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz)); };
  R.n = 0; R.g[s] = 0; R.f[s] = h(s); R.came[s] = -1; R.seen[s] = gen * 2; rPush(s);
  let found = false, spent = 0;
  while (R.n && spent++ < budget){
    const k = rPop();
    if (R.seen[k] === gen * 2 + 1) continue;   // already closed
    R.seen[k] = gen * 2 + 1;
    if (k === t){ found = true; break; }
    const ix = k % n, iz = (k - ix) / n, gk = R.g[k];
    for (let q = 0; q < 8; q++){
      const ox = NBX[q], oz = NBZ[q], jx = ix + ox, jz = iz + oz;
      if (jx < 0 || jz < 0 || jx >= n || jz >= nav.nz) continue;
      const j = k + oz*n + ox;
      if (!cellOpen(cls, j) || R.seen[j] === gen * 2 + 1) continue;
      if (q >= 4 && (!cellOpen(cls, k + ox) || !cellOpen(cls, k + oz*n))) continue;   // no cutting a corner
      if (nav.top[j] - nav.top[k] > CLIMB) continue;   // nor climbing a ledge
      if (nav.ledge[j] < CLASSES[cls] && nav.top[k] - nav.top[j] <= CLIMB && j !== t) continue;   // nor along the foot of one (only dropping into it)
      let ng = gk + (q < 4 ? CS : CS * Math.SQRT2);
      if (nav.hz[j] && nav.hotNow && nav.hotNow[nav.hz[j]]) ng += HOT_COST * CS;
      if (R.seen[j] >= gen * 2 && ng >= R.g[j]) continue;
      R.g[j] = ng; R.f[j] = ng + h(j); R.came[j] = k; R.seen[j] = gen * 2; rPush(j);
    }
  }
  if(meter)meter.spent=Math.min(spent,budget);
  if (!found) return null;
  // the cells back to the start, then pulled taut: keep only the corners a straight walk can't cut
  const cells = [];
  for (let k = t; k >= 0; k = R.came[k]) cells.push(k);
  cells.reverse();
  const pts = [];
  let fx = ax, fz = az, i = 0;
  while (i < cells.length - 1){
    let j = cells.length - 1;
    for (; j > i + 1; j--){ const c = cells[j], cx = c % n; if (navLineClear(fx, fz, centre(cx), centreZ((c - cx) / n), cls)) break; }
    const c = cells[j], cx = c % n;
    fx = centre(cx); fz = centreZ((c - cx) / n);
    pts.push([fx, fz]);
    i = j;
  }
  pts.push([bx, bz]);
  return pts;
}
