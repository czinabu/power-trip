// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Camera occluders: the arena's actual prop shapes, so the follow-cam never parks inside one, and a prop standing
// between the lens and the hero fades to see-through.
//
// Every arena prop carries a back-face ink hull (world/ink.js). If the lens ends up INSIDE a prop, the prop's own
// faces are culled and the hull's back faces fill the screen solid black. The gameplay `solids` list doesn't cover
// that: it skips decoration (capitals, cap stones, gantry struts, the Exegol spire, the backdrop walls past the arena
// edge) and its walk-the-line sampling could still settle a few feet inside a wall. So the camera tests against the
// props themselves: one oriented box per mesh (its geometry's bounding box in its own frame), registered by
// bakeArena as it merges them, along with the prop's id that its merged vertices carry for the fade.

import * as THREE from 'three';

const props = [];   // { inv: Matrix4 (world → mesh local), box: Box3 (local), solid: lens may not sit inside it, c, r: world bounding sphere }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _live = new THREE.Box3();

// per-prop fade (the share of its pixels dropped: 0 solid … 1 gone), one byte per prop id, read by the baked materials' vertex shader (ink.js SEE)
export const FADE_W = 256, FADE_H = 64;
const fade = new Float32Array(FADE_W * FADE_H);
const fadeBytes = new Uint8Array(FADE_W * FADE_H);
export const fadeTex = new THREE.DataTexture(fadeBytes, FADE_W, FADE_H, THREE.RedFormat);
fadeTex.minFilter = fadeTex.magFilter = THREE.NearestFilter;
fadeTex.needsUpdate = true;

export function resetCamBlockers(){
  props.length = 0; free.length = 0; owner = null; standing.length = 0;
  fade.fill(0); fadeBytes.fill(0); fadeTex.needsUpdate = true;
}

/* register one prop mesh (bakeArena calls this for every mesh it merges) and return its id, or -1 past capacity.
   Double-sided planes (banners, window glows) still fade but never block the lens: they're flat, outline-free and
   passing through one is harmless, while their rotated boxes would make the lens shy away from columns for nothing. */
export function registerProp(o){
  if (!free.length && props.length >= FADE_W * FADE_H) return -1;
  const geo = o.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  // a world bounding sphere, so the per-frame tests can skip props nowhere near the hero (a battle map has hundreds)
  const box = geo.boundingBox.clone(), c = box.getCenter(new THREE.Vector3()), r = box.getSize(_c).length() / 2 * o.matrixWorld.getMaxScaleOnAxis();
  const lowY = box.clone().applyMatrix4(o.matrixWorld).min.y;   // its underside (the battle setup's overhead view looks past what hangs above head height)
  const pr = { inv: o.matrixWorld.clone().invert(), box, solid: o.material.side !== THREE.DoubleSide, c: c.applyMatrix4(o.matrixWorld), r, lowY, owner, wall: !!o.userData.lensWall };
  if (free.length){ const id = free.pop(); props[id] = pr; return id; }
  props.push(pr);
  return props.length - 1;
}

/* STREAMED PROPS: an open zone (world/zone-stream.js) builds a chunk's props while someone is near it and throws them away
   after. Its props are registered under that chunk (propOwner, around its bake); dropProps lets every one of them go, and
   their ids are handed out again to the next chunk built (a dropped prop blocks nothing and fades nothing meanwhile) */
const free = [];
let owner = null;
export function propOwner(o){ owner = o ?? null; }
export function dropProps(o){
  let dirty = false;
  for (let i = 0; i < props.length; i++){
    const pr = props[i];
    if (pr.owner !== o || pr.dead) continue;
    pr.dead = true; pr.solid = false; pr.r = 0; pr.c.set(1e9, -1e9, 1e9); pr.box.makeEmpty(); pr.lowY = -1e9; pr.owner = null;
    fade[i] = 0; if (fadeBytes[i]){ fadeBytes[i] = 0; dirty = true; }
    free.push(i);
  }
  if (dirty) fadeTex.needsUpdate = true;
}

/* A PROP THAT MOVES: a great pillar that comes down (world/arenas/great-pillar.js) is baked where it was modelled and lies where it
   falls. moveProps carries every prop of that owner along (m: the carrier's own matrix), or takes them out of the lens's way
   while they aren't drawn (m null) */
export function moveProps(o, m){
  for (let i = 0; i < props.length; i++){
    const pr = props[i];
    if (pr.owner !== o || pr.dead) continue;
    const H = pr.home || (pr.home = { inv: pr.inv.clone(), c: pr.c.clone(), lowY: pr.lowY, r: pr.r, solid: pr.solid });
    if (m){ pr.inv.copy(m).invert().premultiply(H.inv); pr.c.copy(H.c).applyMatrix4(m); pr.lowY = H.lowY + m.elements[13]; pr.r = H.r; pr.solid = H.solid; }
    else { pr.r = 0; pr.solid = false; pr.c.set(1e9, -1e9, 1e9); fade[i] = 0; if (fadeBytes[i]){ fadeBytes[i] = 0; fadeTex.needsUpdate = true; } }
  }
}

/* WHAT LEAVES OR OPENS — a parked ship, a blast door, a duel's cover is never baked, so it is no prop here. Whoever builds
   one says so (liveProp): what is drawn, its collision shapes, and the parts that stay solid whatever happens (the ramp you
   may be standing on). The play view passes through it and it turns see-through, like a prop (liveInWay, for
   world/charfade.js); any other lens keeps out of it (cameraClearance) */
const standing = [];   // { g, shapes, keep, at: where it stood when they were laid, way: how much of it is in the way now }
export function liveProp(g, shapes, keep = null){ standing.push({ g, shapes, keep, at: g.position.clone(), way: 0 }); }
export function dropLive(g){ const i = standing.findIndex(b => b.g === g); if (i >= 0) standing.splice(i, 1); }   // (cleared off the floor for good)
export function liveMoved(){ for (const b of standing) b.at.copy(b.g.position); }   // (the map was pulled wider: each went with its shapes, world/spread.js)
export const liveProps = () => standing;
const isUp = (b) => b.g.visible && b.g.parent;
// one of its shapes where the thing is now (it may be in the air), grown by m
function liveBox(b, s, m){
  const p = b.g.position, x = s.x + p.x - b.at.x, y = p.y - b.at.y, z = s.z + p.z - b.at.z, hx = (s.hx ?? s.r) + m, hz = (s.hz ?? s.r) + m;
  _live.min.set(x - hx, y + (s.y0 || 0) - m, z - hz); _live.max.set(x + hx, y + s.h + m, z + hz);
  return _live;
}
/* how much of each is in the way of a look from the lens at (hx, hy, hz): 1 with the lens inside it (it goes altogether),
   coming on over the last BY metres as the lens backs up to it, and THIN when the look passes right through */
const THIN = 0.62, BY = 1.2;
export function liveInWay(cam, hx, hy, hz, spare = 0.3){
  if (!standing.length) return standing;
  const dx = cam.x - hx, dy = cam.y - hy, dz = cam.z - hz, len = Math.hypot(dx, dy, dz) || 1e-4, end = len + BY;
  _a.set(hx + dx * spare / len, hy + dy * spare / len, hz + dz * spare / len); _b.set(hx + dx * end / len, hy + dy * end / len, hz + dz * end / len);   // (from the hero out through the lens, and a step past it)
  for (const b of standing){
    b.way = 0;
    if (!isUp(b)) continue;
    for (const s of b.shapes){
      if (s.climbable || !segHitsBox(_a, _b, liveBox(b, s, 0))) continue;
      const into = spare + T[0] * (end - spare), out = spare + T[1] * (end - spare);   // (where the line goes in and comes out, m from the hero)
      b.way = Math.max(b.way, into > len ? 1 - (into - len) / BY : out >= len ? 1 : Math.max(THIN, 1 - (len - out) / BY));
    }
  }
  return standing;
}

/* CAMERA CLEARANCE — how far along the line from the hero's head (a) to the wanted camera spot (b) the lens may sit
   (1 = all the way). Props merely BETWEEN the hero and the lens don't count: they fade (updatePropFade), so the
   camera keeps its distance instead of lurching in past them. Only a prop the lens would end up INSIDE pulls it in, to
   just short of where the line enters that prop (backed off by `margin` so the near plane stays clear). Pulling in
   can land inside an overlapping prop, so it checks again from there. A prop that already contains the head (rare
   decoration the hero can stand in) is ignored: there is no spot along the line that would be outside it.
   A `wall` (userData.lensWall: the canyon rock of Kesh, too big to turn see-through) counts between them too.
   `live`: the lens stays on the hero's side of a parked ship or a blast door too, where nothing will turn it see-through. */
export function cameraClearance(ax, ay, az, bx, by, bz, margin = 0.35, live = true){
  const len = Math.hypot(bx - ax, by - ay, bz - az);
  if (len < 1e-4) return 1;
  let k = 1;
  _a.set(ax, ay, az); _b.set(bx, by, bz);
  if (live) for (const b of standing) if (isUp(b)) for (const s of b.shapes){
    // (the box grown by the margin: the lens slides to a stop on it. Backed off from the box itself, a line that only
    // grazes its edge would jump a margin in, ease out, touch again and jump in again)
    let t = segEnterBox(_a, _b, liveBox(b, s, margin));
    if (t < 0 && (t = segEnterBox(_a, _b, liveBox(b, s, 0))) >= 0) t = Math.max(0, t - margin / len);   // (the hero right up against it)
    if (t >= 0) k = Math.min(k, t);
  }
  for (let pass = 0; pass < 4; pass++){
    const px = ax + (bx - ax)*k, py = ay + (by - ay)*k, pz = az + (bz - az)*k;
    let best = k;
    for (const pr of props){
      if (!pr.solid) continue;
      const dx = px - pr.c.x, dy = py - pr.c.y, dz = pz - pr.c.z, reach = pr.wall ? pr.r + len * k : pr.r;
      if (dx*dx + dy*dy + dz*dz > reach*reach) continue;   // the lens spot is nowhere near this prop
      _b.set(px, py, pz).applyMatrix4(pr.inv);
      if (!pr.wall && !pr.box.containsPoint(_b)) continue;
      // transform the segment into the prop's frame; the parameter t along it is unchanged by an affine map
      _a.set(ax, ay, az).applyMatrix4(pr.inv); _b.set(bx, by, bz).applyMatrix4(pr.inv);
      const t = segEnterBox(_a, _b, pr.box);
      if (t >= 0) best = Math.min(best, Math.max(0, t - margin / len));
    }
    if (best >= k) break;
    k = best;
  }
  return k;
}

/* SEE-THROUGH — every prop that cuts a sight line from the lens to the hero (feet, chest, head) eases toward faded,
   the rest ease back to solid. A prop the hero stands inside or right against is left alone (the line only counts
   up to `spare` short of the hero), so the wall at their back never flickers, and so is one whose box holds the hero's chest (an archway they walk under). */
const LINES = [0.5, 1.1, 1.8];
/* how much of a faded prop goes, as a share of its pixels (ink.js SEE drops that many). A prop hanging clear over the
   hero's head (an awning, a gantry deck) goes entirely: the lens looks down THROUGH it, so half a cloth would lie
   over half the screen for as long as they stand under it. */
export const FADE_TO = 0.55, FADE_OVER = 1, OVER_HEAD = 2.1;
export function updatePropFade(cam, px, py, pz, dt, spare = 0.3){
  const ease = Math.min(1, dt * 8);
  const reach = Math.hypot(px - cam.x, py + 1 - cam.y, pz - cam.z) + 2;   // a prop that can cut a sight line is within this of the hero
  let dirty = false;
  for (let i = 0; i < props.length; i++){
    const pr = props[i];
    if (fade[i] === 0){ const dx = px - pr.c.x, dz = pz - pr.c.z, m = reach + pr.r; if (dx*dx + dz*dz > m*m) continue; }   // far off and already solid
    let hit = 0;
    _a.set(px, py + LINES[1], pz).applyMatrix4(pr.inv);
    if (!pr.box.containsPoint(_a)){
      _a.copy(cam).applyMatrix4(pr.inv);
      for (let li = 0; li < LINES.length; li++){
        const h = LINES[li], len = Math.hypot(px - cam.x, py + h - cam.y, pz - cam.z);
        if (len <= spare) continue;
        const k = 1 - spare / len;
        _b.set(cam.x + (px - cam.x)*k, cam.y + (py + h - cam.y)*k, cam.z + (pz - cam.z)*k).applyMatrix4(pr.inv);
        if (segHitsBox(_a, _b, pr.box)){ hit = pr.lowY > py + OVER_HEAD ? FADE_OVER : FADE_TO; break; }
      }
    }
    const v = fade[i], nv = Math.abs(hit - v) < 0.01 ? hit : v + (hit - v) * ease;
    if (nv === v) continue;
    fade[i] = nv;
    const byte = Math.round(nv * 255);
    if (byte !== fadeBytes[i]){ fadeBytes[i] = byte; dirty = true; }
  }
  if (dirty) fadeTex.needsUpdate = true;
}

/* OVERHEAD — the sandbox's battle setup looks down on the whole floor (game/battlesim.js): every prop hanging clear above
   head height (rafters, roofs, gantries) fades out of the way. Play's own fade (updatePropFade) eases them back after */
export function fadeOverhead(above = 3.2){
  for (let i = 0; i < props.length; i++) if (props[i].lowY > above){ fade[i] = FADE_TO; fadeBytes[i] = Math.round(FADE_TO * 255); }
  fadeTex.needsUpdate = true;
}

/* ...and photo mode's own camera (ui/photo-mode.js), which goes where it likes, wants every one of them whole */
export function propsSolid(){
  let was = false;
  for (let i = 0; i < props.length; i++) if (fade[i] || fadeBytes[i]){ fade[i] = 0; fadeBytes[i] = 0; was = true; }
  if (was) fadeTex.needsUpdate = true;
}

/* slab test: does segment a→b pass through box at all (starting inside counts). Axis by axis, by name: no list of the
   axes made per call (this runs for every prop near the camera's sight lines, every frame) */
const T = new Float64Array(2);   // the stretch [T[0], T[1]] of the segment still inside every slab so far
function clipAxis(o, d, lo, hi){
  if (Math.abs(d) < 1e-9) return !(o < lo || o > hi);
  let n = (lo - o) / d, f = (hi - o) / d;
  if (n > f){ const s = n; n = f; f = s; }
  if (n > T[0]) T[0] = n;
  if (f < T[1]) T[1] = f;
  return T[0] <= T[1];
}
function segHitsBox(a, b, box){
  T[0] = 0; T[1] = 1;
  return clipAxis(a.x, b.x - a.x, box.min.x, box.max.x) && clipAxis(a.y, b.y - a.y, box.min.y, box.max.y) && clipAxis(a.z, b.z - a.z, box.min.z, box.max.z);
}

/* slab test: the t in [0,1] where segment a→b first enters box, or -1 if it never does (or starts inside) */
/* LINE OF SIGHT — how far along the line from a to b the view runs before it first enters a prop (1 = nothing in the way).
   Unlike cameraClearance, props merely between count: a cutscene (game/cutscene.js) uses it to pick a shot with a clear
   view, before anything can fade. Only called when a shot is chosen, so it walks every prop near the line (`among`: just
   these, for someone about to ask it a thousand times over the same ground: propsNear). */
export const propsNear = (x, z, r) => props.filter(pr => pr.solid && Math.hypot(pr.c.x - x, pr.c.z - z) < r + pr.r);
export function sightClear(ax, ay, az, bx, by, bz, among = props){
  const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2, half = Math.hypot(bx - ax, by - ay, bz - az) / 2;
  let k = 1;
  for (const pr of among){
    if (!pr.solid) continue;
    const dx = mx - pr.c.x, dy = my - pr.c.y, dz = mz - pr.c.z, m = half + pr.r;
    if (dx*dx + dy*dy + dz*dz > m*m) continue;
    _a.set(ax, ay, az).applyMatrix4(pr.inv); _b.set(bx, by, bz).applyMatrix4(pr.inv);
    const t = segEnterBox(_a, _b, pr.box);
    if (t >= 0 && t < k) k = t;
  }
  return k;
}

function segEnterBox(a, b, box){
  if (!segHitsBox(a, b, box)) return -1;
  // T[0] === 0 means the head starts inside this box: no entry point to stop at
  return T[0] > 0 ? T[0] : -1;
}
