// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT IT'S MADE OF: the stuff of any wall, crate or patch of ground, so what strikes it sounds right (audio/hits.js).
// Nothing is written down by the arena builders. A thing's stuff is read off its colour, the same way its painted surface
// is (world/surface.js): data/matter.js says which paint, floor and palette name is which stuff. A collider an auto pass
// laid knows its mesh already; one placed by hand is matched to the mesh it stands for while they are all still separate
// (nameSolids), before the arena is baked into one.

import * as THREE from 'three';
import { shared, solids } from '../state.js';
import { SURFACE, FLOOR, NAMED, NAMED_HERE, PLAIN, FLOOR_HERE, WALLS_HERE } from '../data/matter.js';

let byColour = new Map(), floorIs = 'stone', wallIs = 'stone', wetness = 0, laid = [];
const named = new WeakMap();   // a hand-placed collider → its stuff

/* a new world (world/arena.js): which colour is which stuff in it, and what its ground is */
export function setMatter(T, L){
  byColour = new Map(); laid = []; shared.puddles = [];
  const at = L.layout || 'temple', here = NAMED_HERE[at] || {}, pal = (T && T.pal) || {}, kinds = (T && T.surf && T.surf.kinds) || {}, kind = T && T.floor && T.floor.kind;
  const put = (v, m, over) => { for (const c of [].concat(v)) if (typeof c === 'number' && (over || !byColour.has(c))) byColour.set(c, m); };
  for (const k in pal){ const m = here[k] || NAMED[k]; if (m) put(pal[k], m, true); }
  for (const k in kinds) for (const c of kinds[k]) put(typeof c === 'string' ? pal[c] : c, SURFACE[k]);
  for (const k in pal) if (PLAIN[k]) put(pal[k], PLAIN[k]);
  floorIs = FLOOR_HERE[at] || FLOOR[kind] || 'stone';
  wallIs = WALLS_HERE[at] || (kind === 'deck' ? 'metal' : 'stone');   // (whatever has no colour of its own: a warship's is plate, anywhere else's stone)
  wetness = T && T.ambient && T.ambient.kind === 'rain' ? 1 : 0;
  // slabs laid over the ground (world/groundplan.js): the plaza and the way up to it
  const G = (T && T.ground) || {}, D = L.arenaZ || L.arena;
  if (floorIs !== 'metal' && G.plaza) laid.push((x, z) => Math.hypot(x - G.plaza.at[0], z - G.plaza.at[1]) < G.plaza.r);
  if (floorIs !== 'metal' && G.way) laid.push((x, z) => Math.abs(x - G.way.x) < G.way.w / 2 + 0.6 && z > G.way.z0 * D / 2 && z < G.way.z1 * D / 2);
}

const ofMesh = o => { const m = o.material; return !m || !m.color ? null : SURFACE[m.userData.surf] || byColour.get(m.color.getHex()) || (m.metalness > 0.3 ? 'metal' : null); };

/* the hand-placed colliders in `list`, each named after the mesh under `root` that fills its shape best */
const CELL = 8, _b = new THREE.Box3(), _m = new THREE.Matrix4();
export function nameSolids(root, list = solids){
  const want = list.filter(c => !c.mesh && !c.mound && !named.has(c));
  if (!want.length) return;
  root.updateMatrixWorld(true);
  const grid = new Map(), key = (i, j) => i * 100003 + j;
  const add = (o, m, world) => {
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const b = _b.copy(g.boundingBox).applyMatrix4(world);
    if (b.max.y < 0.15 || b.max.x - b.min.x > 90 || b.max.z - b.min.z > 90) return;   // (the floor, the sky)
    const e = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, m];
    for (let i = Math.floor(e[0] / CELL); i <= Math.floor(e[3] / CELL); i++) for (let j = Math.floor(e[2] / CELL); j <= Math.floor(e[5] / CELL); j++){
      const k = key(i, j); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e);
    }
  };
  root.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const m = o.material && !Array.isArray(o.material) && !(o.material.transparent && o.material.opacity < 0.9) ? ofMesh(o) : null;
    if (!m) return;
    if (!o.isInstancedMesh) return add(o, m, o.matrixWorld);
    for (let i = 0; i < o.count; i++){ o.getMatrixAt(i, _m); add(o, m, _m.premultiply(o.matrixWorld)); }
  });
  for (const c of want){
    const hx = c.box ? c.hx : c.r, hz = c.box ? c.hz : c.r, y0 = c.y0 || 0, vol = 4 * hx * hz * (c.h - y0), seen = new Set();
    let best = null, most = 0.06;
    for (let i = Math.floor((c.x - hx) / CELL); i <= Math.floor((c.x + hx) / CELL); i++) for (let j = Math.floor((c.z - hz) / CELL); j <= Math.floor((c.z + hz) / CELL); j++)
      for (const e of grid.get(key(i, j)) || []){
        if (seen.has(e)) continue; seen.add(e);
        const x = Math.min(e[3], c.x + hx) - Math.max(e[0], c.x - hx), y = Math.min(e[4], c.h) - Math.max(e[1], y0), z = Math.min(e[5], c.z + hz) - Math.max(e[2], c.z - hz);
        if (x <= 0 || y <= 0 || z <= 0) continue;
        const both = x * y * z, k = both / (vol + (e[3] - e[0]) * (e[4] - e[1]) * (e[5] - e[2]) - both);   // how much of the two together they share
        if (k > most){ most = k; best = e[6]; }
      }
    if (best) named.set(c, best);
  }
}

/* a solid's stuff, and whether that was read off what it looks like. A builder whose collider matches no mesh of its own
   (a ship's hull, worked out from its plan) says so on it: c.matter */
const known = c => c.matter || named.get(c) || (c.mesh && ofMesh(c.mesh)) || null;
export const matterOf = c => (c && known(c)) || (c && c.climbable ? floorIs : wallIs);   // (a low step nobody can place is more of the ground)
export const matterKnown = c => !!known(c);

/* the ground at a spot: standing water, laid slabs, or the floor of the place */
export function groundIs(x, z){
  for (const p of shared.puddles || []) if (((x - p.x) / p.rx) ** 2 + ((z - p.z) / p.rz) ** 2 < 1) return 'water';
  for (const on of laid) if (on(x, z)) return 'stone';
  return floorIs;
}
/* what a body at (x, y, z) stands on: the solid whose top is at its feet, or the ground */
export function underfoot(p){
  if (p.y > 0.12){
    let best = null, near = 0.4;
    for (const c of solids){
      if (c.mound || Math.abs(c.h - p.y) >= near) continue;
      if (c.box ? Math.abs(p.x - c.x) <= c.hx + 0.3 && Math.abs(p.z - c.z) <= c.hz + 0.3 : Math.hypot(p.x - c.x, p.z - c.z) <= c.r + 0.3){ best = c; near = Math.abs(c.h - p.y); }
    }
    if (best) return matterOf(best);
  }
  return groundIs(p.x, p.z);
}
/* the stuff of the solid at a point (a blade in a wall), or of the nearest one within r of it (boots running along it).
   Null with nothing there */
export function matterAt(p, r = 0.1){
  let best = null, near = r;
  for (const c of solids){
    if (c.mound || p.y > c.h + 0.2 || p.y < (c.y0 || 0) - 0.2) continue;
    const d = c.box ? Math.hypot(Math.max(0, Math.abs(p.x - c.x) - c.hx), Math.max(0, Math.abs(p.z - c.z) - c.hz)) : Math.max(0, Math.hypot(p.x - c.x, p.z - c.z) - c.r);
    if (d <= near){ near = d; best = c; if (!d) break; }
  }
  return best && matterOf(best);
}
/* the nearest thing standing within r of a spot, if there is one: what a blast there throws pieces of */
export function solidNear(p, r){
  let best = null, near = r;
  for (const c of solids){
    if (c.mound || c.h < 0.6 || c.y0 > p.y + 1.5) continue;
    const d = c.box ? Math.hypot(Math.max(0, Math.abs(p.x - c.x) - c.hx), Math.max(0, Math.abs(p.z - c.z) - c.hz)) : Math.max(0, Math.hypot(p.x - c.x, p.z - c.z) - c.r);
    if (d < near){ near = d; best = c; }
  }
  return best;
}
export const isWet = () => wetness;
/* every stuff in the place as it stands (audio/hits.js writes their sounds ahead of time): { ground, walls } */
export function matterHere(){
  const ground = new Set([floorIs]), walls = new Set();
  if (laid.length) ground.add('stone');
  if (wetness || (shared.puddles && shared.puddles.length)) ground.add('water');
  for (const c of solids){ if (c.mound) continue; walls.add(matterOf(c)); if (c.climbable || c.h < 1.4) ground.add(matterOf(c)); }
  return { ground, walls };
}
