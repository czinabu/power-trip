// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SQUAD POSITIONS: the ARC trooper's way through a map (data/routes.js POST has the numbers, world/routes.js puts them on
// it, allies/stations.js is the squad's end of it). Round the place he's fighting over, a blue figure kneels wherever a
// clone would do the most good: up a mast, on the gun line, out on the flank. He looks at one and taps the orders key, and
// the likeliest man for it goes (allies/squad.js squadOrder). The figure dims while he's on his way, and he takes its place.

import * as THREE from 'three';
import { G, player, shared, isTrooper } from '../../state.js';
import { POST, ARRIVE } from '../../data/routes.js';
import { scene, camera, MARKS } from '../../engine/renderer.js';
import { HOLO, holoMaterial } from '../../fx/holo.js';
import { groundAt, sweepSolids } from '../../world/collision.js';
import { lookFrom } from '../../world/routes.js';
import { INK } from '../../world/ink.js';
import { buildEnemyMesh } from '../../enemies/mesh.js';
import { updateLegs } from '../../enemies/gait.js';
import { updateUpper } from '../../enemies/upper.js';
import { lastAim } from '../../player/aim.js';
import { playerPos } from '../../player/helpers.js';
import { gainCP } from '../../player/trooper/command.js';
import { allies } from '../../allies/squad.js';
import { aimed, bestFor, posts, postOf, onPost } from '../../allies/stations.js';
import { profileOf, saveProfile } from '../profile.js';
import { S, sfx } from '../../audio/sfx.js';
import { tutEvent } from '../tutor-bus.js';
import { arrive } from './arrive.js';

export const POST_COLOR = '#6ab8ff';
const H = { stop: -1, figs: [], on: new Set(), sent: new Set(), paid: new Set(), t: 0, look: 0, cross: 0 };
const _v = new THREE.Vector3(), clock = { value: 0 };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const spare = () => allies.some(a => a.state !== 'down' && !a.role.melee && !a.role.noFire);

// the stop he's fighting over: the nearest, and he has to be clearly nearer another for it to change
function nearStop(p){
  let best = -1, bd = POST.show;
  const off = (i) => { const s = shared.routes.stops[i]; return flat(s, p) - s.r; };
  for (const i of new Set(posts().map(q => q.stop))){ const d = off(i) - (i === H.stop ? 4 : 0); if (d < bd){ bd = d; best = i; } }
  return best;
}
// how far off the crosshair a position is, as a share of the screen's height (0: on it), or null when it isn't in view
function offCross(f){
  _v.set(f.p.x, f.y + 0.75, f.p.z);
  const d = _v.distanceTo(camera.position);
  _v.project(camera);
  if (_v.z > 1) return null;
  const w = innerWidth, h = innerHeight, size = 0.6 / (d * 2 * Math.tan(camera.fov * Math.PI / 360));
  return Math.max(0, Math.hypot(_v.x * w / 2 - player.aimOff.x, -_v.y * h / 2 - player.aimOff.y) / h - size);
}
// is there a clear look at it from the lens? (a mast's own deck doesn't count: he's stood on the edge of it)
function inSight(f){
  const c = camera.position, w = sweepSolids(c.x, c.y, c.z, f.p.x, f.y + 1, f.p.z);
  return !w || !!w.route;
}

export const squadposts = {
  color: POST_COLOR,
  told: { title: 'SQUAD POSITIONS', text: (key) => 'Look at a blue figure and tap ' + key('MMB') + ': a clone goes there.' },
  first: () => H.figs.some(f => f.p && !f.man && f.show > 0.9),
  // looking at one with a man free to go
  offer(){
    const p = aimed.post, K = p && POST.kinds[p.kind];
    if (!K || !aimed.man || shared.handsFull || shared.heldPace) return null;
    return { key: 'MMB', words: aimed.man.name + ' · ' + K.name + ((told()[p.kind] || 0) < POST.named ? ' · ' + K.does : '') };
  },
  update(dt){
    H.t += dt; clock.value = H.t;
    const p = playerPos(), mine = isTrooper() && G.mode === 'play' && !G.hub && !player.downed && !shared.heldPace && spare();
    H.stop = mine ? nearStop(p) : -1;
    const list = H.stop < 0 ? [] : posts().filter(q => q.stop === H.stop);
    for (const f of H.figs) if (f.p && !list.includes(f.p)) f.p = null;
    for (const q of list) if (!H.figs.some(f => f.p === q)) put(H.figs.find(f => !f.p) || makeFig(), q);
    look(dt);
    for (const f of H.figs) stepFig(f, dt);
    arrivals();
  },
  // where a lesson on it starts: by the place with the most of them round it, looking at it
  lesson(){
    const R = shared.routes, n = (i) => R.posts.filter(q => q.stop === i).length, i = R.stops.map((s, k) => k).sort((a, b) => n(b) - n(a))[0], s = R.stops[i];
    return n(i) ? lookFrom(s.x, s.z, 9) : null;
  },
  reset(){
    H.stop = -1; aimed.post = aimed.man = null;
    H.on.clear(); H.sent.clear(); H.paid.clear();
    for (const f of H.figs){ f.p = null; f.show = 0; f.g.visible = false; }
  },
};
const told = () => { const p = profileOf(); return p.postsTold || (p.postsTold = {}); };

/* ---------- the one he means ---------- */
function look(dt){
  let best = null, bd = POST.look;
  H.look -= dt;
  for (const f of H.figs){
    if (!f.p) continue;
    f.man = allies.find(a => postOf(a) === f.p && a.state !== 'down') || null;
    if (H.look <= 0) f.clear = inSight(f);
    if (f.man || !f.clear) continue;
    const d = offCross(f);
    if (d != null && d - (aimed.post === f.p ? 0.015 : 0) < bd){ bd = d; best = f; }
  }
  if (lastAim.target && !lastAim.target.dead) best = null;   // (a foe under the crosshair: the tap is his)
  const p = best ? best.p : null;
  if (p !== aimed.post || H.look <= 0 || (aimed.man && !allies.includes(aimed.man))){ aimed.post = p; aimed.man = p ? bestFor(p, allies) : null; }
  if (H.look <= 0) H.look = 0.2;
}
// a man told to go to one, or come to it: this trooper's squad's (a partner's he sees, but it's no business of his)
function arrivals(){
  for (const p of posts()){
    const a = allies.find(o => postOf(o) === p), on = !!a && onPost(a);
    if (a && !H.sent.has(p.i)){ H.sent.add(p.i); if (isTrooper() && (told()[p.kind] || 0) < POST.named){ told()[p.kind] = (told()[p.kind] || 0) + 1; saveProfile(); } }
    else if (!a) H.sent.delete(p.i);
    if (on && !H.on.has(p.i)){
      H.on.add(p.i);
      if (!isTrooper()) continue;
      tutEvent('post', { type: p.kind });
      sfx(1180, 0.05, 'square', 0.035, 1180); sfx(1560, 0.06, 'square', 0.03, 1560);
      if (!H.paid.has(p.i)){ H.paid.add(p.i); gainCP('post'); }
    } else if (!on) H.on.delete(p.i);
  }
  // two of them on one place: whoever is there, or walks into it, is caught between them (once an objective or wave)
  if (!isTrooper() || H.t < H.cross) return;
  H.cross = H.t + 0.4;
  const n = {};
  for (const i of H.on){ const s = posts()[i].stop; if ((n[s] = (n[s] || 0) + 1) === 2){ const at = shared.routes.stops[s]; arrive(at.x, at.z, POST_COLOR, { say: ARRIVE.cross, least: 2 }); } }
}

/* ---------- the figure: a clone down on one knee, one skin, drawn as a hologram ---------- */
let parts = null;
function figure(){
  if (parts) return parts;
  const g = buildEnemyMesh({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f7fd6, scale: 1, ranged: true }), o = { kneelOne: 1, idle: false };
  for (let i = 0; i < 30; i++){ updateLegs(o, g, 0.08, 'off'); updateUpper(o, g, 0.08, null); }   // (settled onto it)
  g.updateMatrixWorld(true);
  // its parts as one mesh on a grid of `cell` m: about a fifth of the triangles, and each keeps its own light and dark
  const cell = 0.03, pos = [], col = [], idx = [], at = new Map(), c = new THREE.Color(), dark = new THREE.Color(HOLO.dark), light = new THREE.Color(HOLO.light);
  const lum = (r, gr, b) => Math.sqrt(0.21 * r + 0.72 * gr + 0.07 * b);
  g.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material, geo = m.geometry, P = geo.attributes.position, K = geo.attributes.inkCol, Z = geo.attributes.inkSel;
    if (mat.transparent || mat.side === THREE.BackSide) return;
    const own = lum(mat.color.r, mat.color.g, mat.color.b), trim = mat.userData.plate && mat.userData.plate.isColor ? lum(...mat.userData.plate.toArray()) : own;
    const to = new Int32Array(P.count);
    for (let i = 0; i < P.count; i++){
      _v.fromBufferAttribute(P, i);
      if (m.isSkinnedMesh) m.applyBoneTransform(i, _v);
      _v.applyMatrix4(m.matrixWorld);
      const x = Math.round(_v.x / cell), y = Math.round(_v.y / cell), z = Math.round(_v.z / cell), key = ((x + 512) * 1024 + y + 512) * 1024 + z + 512;
      let k = at.get(key);
      if (k == null){
        k = pos.length / 3; at.set(key, k); pos.push(_v.x, _v.y, _v.z);
        const s = Z ? Z.getX(i) : 1, b = !K || s === 1 ? own : s === 2 ? trim : lum(K.getX(i), K.getY(i), K.getZ(i));
        c.copy(dark).lerp(light, b); col.push(c.r, c.g, c.b);
      }
      to[i] = k;
    }
    const I = geo.index, n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3){ const [a, b, d] = [0, 1, 2].map(q => to[I ? I.getX(i + q) : i + q]); if (a !== b && b !== d && a !== d) idx.push(a, b, d); }
  });
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); body.setIndex(idx);
  body.computeVertexNormals();
  return parts = { body, ring: new THREE.RingGeometry(0.62, 0.7, 32).rotateX(-Math.PI / 2), edge: new THREE.RingGeometry(0.58, 0.74, 32).rotateX(-Math.PI / 2) };
}
// the ink round it: a finger's width up close and wider the further off he is, so he holds his shape against snow
function outline(){
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, transparent: true });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.02 * max(1.0, distance((modelMatrix * vec4(position, 1.0)).xyz, cameraPosition) / 9.0);'); };
  m.customProgramCacheKey = () => 'postink';
  return m;
}
function makeFig(){
  const K = figure(), g = new THREE.Group(), skin = holoMaterial(1, clock), ink = outline();
  skin.vertexColors = true; skin.color.set(0xffffff);
  const flatMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const body = new THREE.Mesh(K.body, skin), hull = new THREE.Mesh(K.body, ink), edge = new THREE.Mesh(K.edge, flatMat(INK)), ring = new THREE.Mesh(K.ring, flatMat(POST_COLOR));
  hull.renderOrder = 1; edge.renderOrder = 1; ring.renderOrder = 2;
  edge.position.y = 0.1; ring.position.y = 0.105;
  g.add(body, hull, edge, ring); g.visible = false;
  g.traverse(m => { m.layers.set(MARKS); m.castShadow = false; m.userData.passThrough = m.userData.noBake = true; });
  scene.add(g);
  const f = { g, skin, ink, edge, ring, p: null, man: null, clear: false, show: 0, y: 0 };
  H.figs.push(f);
  return f;
}
function put(f, p){
  f.p = p; f.show = 0; f.man = null; f.clear = false;
  f.y = p.kind === 'high' ? p.y : groundAt(p.x, p.z, 1.3);
  f.g.position.set(p.x, f.y, p.z); f.g.rotation.y = p.face;
}
// it comes up in steps, bright while it's the one he means, dim once somebody is on his way, and gone once he's there
function stepFig(f, dt){
  const there = f.man && onPost(f.man), want = !f.p || there ? 0 : f.man ? 0.4 : aimed.post === f.p ? 1.2 : 0.8;
  f.show += Math.sign(want - f.show) * Math.min(Math.abs(want - f.show), dt * 5);
  const k = Math.round(f.show * 10) / 10;
  f.g.visible = k > 0;
  if (!f.g.visible) return;
  f.skin.opacity = Math.min(1, HOLO.opacity * k); f.ink.opacity = Math.min(1, k); f.ring.material.opacity = f.edge.material.opacity = Math.min(1, k);
  const s = aimed.post === f.p && f.p ? 1.12 + 0.05 * (Math.floor(H.t * 6) % 2) : 1;
  f.ring.scale.set(s, 1, s); f.edge.scale.set(s, 1, s);
}
// (built with the map, so the first one to show doesn't hitch: engine/prewarm.js)
export function ensurePosts(){
  if (!isTrooper() || !posts().length) return [];
  while (H.figs.length < POST.per) makeFig();
  return H.figs.slice(0, 1).flatMap(f => [f.g]);
}
export const postsInfo = () => ({ stop: H.stop, aimed: aimed.post && aimed.post.i, man: aimed.man && aimed.man.name, figs: H.figs.map(f => ({ p: f.p && f.p.i, show: +f.show.toFixed(2), man: f.man && f.man.name, clear: f.clear })), tris: parts && parts.body.index.count / 3 });   // (tests)
