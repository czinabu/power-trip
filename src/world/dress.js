// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WORLD DRESSING PASS. The arenas are laid out in code from plain boxes and cylinders (walls, cover, crates,
   buildings, columns), and that layout is the game: collision, cover and climbing read it. This pass leaves every one
   of those where it is and only finishes the look, just before world/ink.js bakes the props:

   - every box gets CHAMFERED edges (a few centimetres, by its size), so the cel bands and the rim light catch an edge
     instead of a razor corner, and a wall reads as cut stone or pressed metal rather than a grey box;
   - stone worlds: a plinth course at the foot of the bigger blocks, a moulding just under the top (never above it: what
     you stand on stays at the same height), rubble at the foot of some walls, a base and capital on the columns;
   - metal worlds (decks: ships, hangars, foundries): a kick plate at the foot, a lip under the top, and vents, pipe
     runs and hatch panels on the big faces; a footing and bolted collars on the pillars.

   The pieces past the plain bands are Blender-modelled (tools/blender/world/build.py → dress.glb), in the host prop's
   own colour (host) or a value either side of it (dark, lit), so every world's palette still paints them. Nothing here
   touches a solid: the dressing hugs the faces (a few centimetres proud at most, rubble lies against the foot) and it
   is placed by a hash of the prop's position, so a map dresses the same way every time. Off with ?dress=0. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import dressUrl from './dress.glb?url';

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const DRESS = { on: Q.get('dress') !== '0', kind: 'stone', count: 0 };
const KIT = new Map();   // piece id -> [{ geo, tone }]

// the dressing family of a world's floor (data/worlds.js floor.kind): decks are metal, everything else stone
export const dressKind = (floorKind) => floorKind === 'deck' ? 'metal' : 'stone';

/* ---------- materials: the host's colour, a value darker, a value lighter (bake turns each into its toon) ---------- */
const MATS = new Map();
function toneMat(host, tone){
  // only the dark tone is a material of its own: the host's colour (and 'lit', which the toon ramp and the painted edges
  // already lift) bake into the host's own bucket, so dressing a world adds one bucket per host colour at most
  if (tone !== 'dark') return host;
  const c = host.color.clone().multiplyScalar(0.7);
  const id = c.getHex() + '|' + (host.side || 0);
  if (!MATS.has(id)) MATS.set(id, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: host.side }));
  return MATS.get(id);
}

/* ---------- a hash per prop, so the dressing is the same every build ---------- */
function hash(x, y, z){
  let h = Math.imul(Math.round(x * 100) | 0, 73856093) ^ Math.imul(Math.round(y * 100) | 0, 19349663) ^ Math.imul(Math.round(z * 100) | 0, 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const rng = (seed) => { let s = (seed * 4294967296) >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 100000) / 100000; };

/* ---------- the chamfered box, in the box's own (scaled) frame ---------- */
const CHAMFERED = new Map();
function chamferedBox(w, h, d, bx, by, bz){
  const key = [w, h, d, bx, by, bz].map(v => v.toFixed(4)).join(',');
  if (CHAMFERED.has(key)) return CHAMFERED.get(key);
  const x = w / 2, y = h / 2, z = d / 2, pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]){
    pts.push(new THREE.Vector3(sx * x, sy * (y - by), sz * (z - bz)));
    pts.push(new THREE.Vector3(sx * (x - bx), sy * y, sz * (z - bz)));
    pts.push(new THREE.Vector3(sx * (x - bx), sy * (y - by), sz * z));
  }
  let g = new ConvexGeometry(pts);
  g.deleteAttribute('uv');
  g.userData.boxLike = true;   // (world/ink.js paints its edges and panels as a box's)
  CHAMFERED.set(key, g);
  return g;
}

/* ---------- placing pieces in a prop's frame ---------- */
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = new THREE.Vector3();
function frameOf(o, group){
  o.matrixWorld.decompose(_p, _q, _s);
  const f = new THREE.Group();
  f.matrixAutoUpdate = false;
  f.matrix.copy(group.matrixWorld).invert().multiply(new THREE.Matrix4().compose(_p, _q, new THREE.Vector3(1, 1, 1)));
  f.userData.dressing = true; f.userData.cast = o.castShadow;   // (the dressing shares its prop's shadow flag, and so its bucket)
  group.add(f);
  return f;
}
function slab(f, host, tone, w, h, d, x, y, z){
  const m = new THREE.Mesh(chamferedBox(w, h, d, Math.min(0.03, h * 0.3), Math.min(0.03, h * 0.3), Math.min(0.03, h * 0.3)), toneMat(host, tone));
  m.position.set(x, y, z); m.castShadow = f.userData.cast; m.receiveShadow = true; m.userData.noDetail = true;
  f.add(m); return m;
}
function piece(f, host, id, pos, scale, ry = 0){
  const parts = KIT.get(id); if (!parts) return;
  for (const p of parts){
    const m = new THREE.Mesh(p.geo, toneMat(host, p.tone));
    m.position.set(...pos); m.rotation.y = ry;
    Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale);
    m.castShadow = f.userData.cast; m.receiveShadow = true; m.userData.noDetail = true; m.userData.noEdge = true;
    f.add(m);
  }
}

/* ---------- a box ---------- */
function dressBox(o, group, kind){
  const P = o.geometry.parameters;
  if ((P.widthSegments || 1) > 1 || (P.heightSegments || 1) > 1 || (P.depthSegments || 1) > 1) return;
  o.getWorldScale(_s);
  const sx = Math.abs(_s.x), sy = Math.abs(_s.y), sz = Math.abs(_s.z);
  const W = P.width * sx, H = P.height * sy, D = P.depth * sz, min = Math.min(W, H, D);
  if (min < 0.06) return;   // (a slat, a sliver of trim: left as it is)
  // the chamfer: a few centimetres, a little more on big blocks
  // (only prop-sized blocks: a chamfer is invisible on a 40 m tower or a far wall, and each one quadruples its triangles)
  const b = Math.min(0.08, Math.max(0.015, min * 0.1));
  const host = o.material;
  if (Math.max(W, H, D) <= 12) o.geometry = chamferedBox(P.width, P.height, P.depth, b / sx, b / sy, b / sz);
  // only upright props standing on the ground get the courses and the dressing
  o.getWorldQuaternion(_q); _up.set(0, 1, 0).applyQuaternion(_q);
  if (_up.y < 0.995) return;
  o.getWorldPosition(_p);
  const foot = _p.y - H / 2;
  if (foot > 0.35 || o.userData.noDress) return;
  const r = rng(hash(_p.x, _p.y, _p.z)), f = frameOf(o, group);
  const hw = W / 2, hd = D / 2, top = H / 2, bot = -H / 2;
  if (kind === 'stone'){
    if (H >= 1.4 && Math.max(W, D) >= 1.2){
      const ph = Math.min(0.3, H * 0.09);
      slab(f, host, 'dark', W + 0.1, ph, D + 0.1, 0, bot + ph / 2, 0);   // the plinth course
      if (H >= 2.2) slab(f, host, 'lit', W + 0.08, 0.14, D + 0.08, 0, top - 0.24, 0);   // the moulding, under the top
    }
    if (H >= 0.7 && H < 8 && r() < 0.55){   // rubble against one face's foot
      const n = 1 + Math.floor(r() * 3), face = Math.floor(r() * 4);
      for (let i = 0; i < n; i++){
        const along = (r() - 0.5) * 0.8, s = 0.22 + r() * 0.3;
        const [x, z] = face === 0 ? [along * W, hd + s * 0.35] : face === 1 ? [along * W, -hd - s * 0.35] : face === 2 ? [hw + s * 0.35, along * D] : [-hw - s * 0.35, along * D];
        piece(f, host, 'rubble' + Math.floor(r() * 6), [x, bot, z], s, r() * 6.28);
      }
    }
  } else {
    slab(f, host, 'dark', W + 0.06, Math.min(0.2, H * 0.12), D + 0.06, 0, bot + Math.min(0.1, H * 0.06), 0);   // the kick plate
    if (H >= 1.6) slab(f, host, 'lit', W + 0.05, 0.08, D + 0.05, 0, top - 0.16, 0);   // the lip
    if (H >= 2.2){
      // the big faces: a vent, a pipe run or a hatch on each wide face, picked by the hash
      const faces = [[0, hd, W, 0], [0, -hd, W, Math.PI], [hw, 0, D, Math.PI / 2], [-hw, 0, D, -Math.PI / 2]];
      for (const [x, z, span, ry] of faces){
        if (span < 1.6 || r() < 0.35) continue;
        const k = r(), off = (r() - 0.5) * (span - 1.4) * 0.6, ox = Math.cos(ry) * off, oz = -Math.sin(ry) * off;
        if (k < 0.4) piece(f, host, 'vent', [x + ox, bot + Math.min(1.1, H * 0.3), z + oz], [Math.min(1.1, span * 0.35), Math.min(0.8, H * 0.25), 1], ry);
        else if (k < 0.7) piece(f, host, 'pipes', [x + ox, bot + 0.2, z + oz], [Math.min(0.9, span * 0.3), H - 0.5, 1], ry);
        else piece(f, host, 'panel', [x + ox, bot + 0.5, z + oz], [Math.min(1.2, span * 0.35), Math.min(1.6, H * 0.5), 1], ry);
      }
    }
  }
}

/* ---------- a column ---------- */
function dressColumn(o, group, kind){
  const P = o.geometry.parameters;
  o.getWorldScale(_s);
  const r = Math.max(P.radiusTop, P.radiusBottom) * Math.abs(_s.x), rb = P.radiusBottom * Math.abs(_s.x), rt = P.radiusTop * Math.abs(_s.x), H = P.height * Math.abs(_s.y);
  // (straight shafts only: tapered trunks, low-poly posts and wide tanks are not columns)
  if (r < 0.15 || r > 2.5 || H < 1.4 || P.openEnded || Math.abs(_s.x - _s.z) > 1e-3) return;
  if (P.radialSegments < 8 || Math.min(rt, rb) < Math.max(rt, rb) * 0.8) return;
  o.getWorldQuaternion(_q); _up.set(0, 1, 0).applyQuaternion(_q);
  if (_up.y < 0.995) return;
  o.getWorldPosition(_p);
  if (_p.y - H / 2 > 0.35 || o.userData.noDress) return;
  const f = frameOf(o, group), host = o.material, bot = -H / 2, top = H / 2;
  if (kind === 'stone'){
    piece(f, host, 'col-base-stone', [0, bot, 0], rb);
    piece(f, host, 'col-cap-stone', [0, top - 0.5 * rt, 0], rt);
  } else {
    piece(f, host, 'col-foot-metal', [0, bot, 0], rb);
    for (const t of [0.3, 0.75]) piece(f, host, 'col-band-metal', [0, bot + H * t, 0], rb + (rt - rb) * t);
  }
}

/* dress every static prop of `group` (called by world/ink.js bakeArena before it merges them) */
export function dressArena(group, kind = DRESS.kind){
  if (!DRESS.on || !KIT.size) return 0;
  group.updateMatrixWorld(true);
  const list = [];
  group.traverse(o => {
    if (!o.isMesh || o.userData.noBake || o.userData.baked || o.userData.passThrough || o.userData.dressed) return;
    for (let p = o.parent; p && p !== group; p = p.parent) if (p.userData.noBake || p.userData.dressing || !p.visible) return;
    const m = o.material;
    if (!o.visible || !m || Array.isArray(m) || !(m.isMeshStandardMaterial || m.isMeshToonMaterial) || m.map || m.transparent) return;
    const t = o.geometry.type;
    if (t === 'BoxGeometry' || t === 'CylinderGeometry') list.push(o);
  });
  const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  for (const o of list){
    o.userData.dressed = true;
    const before = tri(o.geometry), n0 = group.children.length;
    const box = o.geometry.type === 'BoxGeometry';
    if (box) dressBox(o, group, kind); else dressColumn(o, group, kind);
    const st = DRESS.stats || (DRESS.stats = {});
    st.chamfer = (st.chamfer || 0) + tri(o.geometry) - before;
    for (const f of group.children.slice(n0)) f.traverse(m => { if (m.isMesh){ const k = m.geometry.userData.boxLike ? 'slab' : (m.geometry.userData.kit || 'kit'); st[k] = (st[k] || 0) + tri(m.geometry); } });
  }
  globalThis.__dress = DRESS;
  group.updateMatrixWorld(true);
  DRESS.count = list.length;
  return list.length;
}

async function load(){
  if (!DRESS.on) return;
  try {
    const gltf = await new GLTFLoader().loadAsync(dressUrl);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const [id, tone] = o.name.split('~');
      if (!tone || tone === 'hull') return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', o.geometry.attributes.position);
      g.setIndex(o.geometry.index);
      const flat = g.toNonIndexed(); flat.computeVertexNormals(); flat.userData.kit = id.replace(/[0-9]+$/, '');   // (flat facets, as the rest of the arena's props)
      if (!KIT.has(id)) KIT.set(id, []);
      KIT.get(id).push({ geo: flat, tone });
    });
  } catch (e){
    console.warn('dress.glb did not load; the arenas bake undressed', e);
  }
}
await load();
