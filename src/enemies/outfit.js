// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE NPCS' BLENDER OUTFITS (npc.glb, made by tools/blender/npc.py): the heroes' own armour thinned for a crowd and
   refitted onto the trooper body. wear() dresses a design in a set's pieces: each is skinned to the joints the game
   already drives (enemies/mesh.js legBones, upper, arm, helmet) and bakes into the unit's own meshes (enemies/kit.js
   k.piece), so a dressed unit costs no more draw calls than one built in code. Without the file the code-built one draws. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import npcUrl from './npc.glb?url';
import { readStrands } from '../player/model/hair.js';
import { childFace } from '../player/model/child.js';
import { weld } from '../player/model/weld.js';

// how wide the dressed body stands (tools/blender/npc.py SHX, HIPX): the shoulder joints and the hips, out from the spine
export const FIT = { shx: 0.29, hipx: 0.125 };
const CREASE = 0.7, SOFT = 1.3;   // the angle (radians) past which an edge shades hard, on a plate and on a face

const BARE = new Set(['visor', 'eyew', 'iris', 'lip']);   // no ink line round these
const SETS = {};   // set → [{ key, name, part, geo, hull, rest, joints }]
async function load(){
  try {
    const gl = await new GLTFLoader().loadAsync(npcUrl);
    gl.scene.updateMatrixWorld(true);
    gl.scene.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const [set, key, name, part] = o.name.split('__');
      const joints = o.skeleton.bones.map(b => set === 'heavy' ? (b.name.startsWith('G_') ? b.name.slice(2) : '-' + b.name) : b.name), rest = o.skeleton.bones.map(b => b.getWorldPosition(new THREE.Vector3()));
      const src = o.geometry.clone(); src.applyMatrix4(o.matrixWorld);
      (SETS[set] || (SETS[set] = [])).push({ key, name, part, src, joints, rest, soft: ['man', 'woman', 'hand'].includes(set) || key === 'skin' });
    });
  } catch (e){ console.warn('npc.glb did not load; NPCs keep the outfits built in code', e); }
}
await load();
export const dressed = set => !!SETS[set];

// a piece's two geometries, worked out the first time a unit wears it: the plate, and its ink hull (smooth all over, so
// the line never splits at an edge)
export function ready(P){
  if (P.geo) return P;
  const n = P.src.attributes.position.count, c = P.src.attributes.color, sh = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = c ? c.getX(i) * 2 : 1; sh[i] = P.key === 'lip' ? 0.4 + 0.6 * v : v; }   // (a lip's own colour is dark already)
  const base = new THREE.BufferGeometry();
  for (const a of ['position', 'skinIndex', 'skinWeight']) base.setAttribute(a, P.src.attributes[a]);
  base.setAttribute('shade', new THREE.BufferAttribute(sh, 1)); base.setIndex(P.src.index);
  const calm = P.src.attributes._nrm;
  // (a face brings its own normals, calmer than its few triangles: tools/blender/npc.py calm. The rest: the crease pass works to a centimetre: at 100x small parts keep their edges, as player/model/styles.js prep)
  let geo;
  if (calm){ const g = base.clone(); g.setAttribute('normal', calm.clone()); geo = g.toNonIndexed(); P.calm = true; }
  else geo = toCreasedNormals(base.clone().scale(100, 100, 100), P.soft ? SOFT : CREASE).scale(0.01, 0.01, 0.01);
  const N = geo.attributes.normal;
  for (let i = 0; i < N.count; i++) if (!(N.getX(i) ** 2 + N.getY(i) ** 2 + N.getZ(i) ** 2 > 1e-6)) N.setXYZ(i, 0, 1, 0);
  P.geo = weld(geo);
  if (!P.name.endsWith('film') && !BARE.has(P.key) && !/^(lid|brow|throat|maw)/.test(P.name)){
    base.computeVertexNormals();
    if (c && P.soft){ const ix = base.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (c.getY(ix[i]) + c.getY(ix[i+1]) + c.getY(ix[i+2]) > 0.01) keep.push(ix[i], ix[i+1], ix[i+2]); base.setIndex(keep); }   // (none round the eyes)
    P.hull = weld(base.toNonIndexed());
  }   // (paint has no line of its own)
  P.src = null;
  return P;
}
const pieces = (set, parts) => SETS[set].filter(P => parts.includes(P.part)).map(ready);

/* dress a design: the set's pieces of these parts, hung on `joints` ({ body, chest, head, thighL … handR }: design
   groups). recolour(key, piece) can change a piece's colour key, or drop the piece (false). A part whose joints aren't all given is an error.
   (A joint's group may be scaled: what hangs from it is broader or slighter for it, enemies/mesh.js dress)
   child: the head's pieces are a child's (player/model/child.js), its face joints standing where facePoint puts them */
export function wear(k, set, parts, joints, recolour = null, child = false){
  for (let P of pieces(set, parts)){
    let on = joints;
    if (child) P = young(P);
    if (P.key === 'hair' && LONG.has(P.part)){ P = loosen(P); on = { ...joints, ...hairBands(k, joints.head, P.lines, P.part, P.gaps) }; }   // (loose: enemies/loosehair.js. A Sith's skirts are a 'long' part too, and no hair)
    const key = recolour ? recolour(P.key, P) : null;
    if (key !== false) k.piece(key || P.key, P, on);
  }
}
function young(P){
  if (P.young) return P.young;
  const head = P.rest[P.joints.indexOf('head')], v = new THREE.Vector3();
  const again = src => { const g = src.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++){ childFace(v.fromBufferAttribute(p, i).sub(head)).add(head); p.setXYZ(i, v.x, v.y, v.z); } return g; };
  const geo = P.calm ? again(P.geo) : weld(toCreasedNormals(again(P.geo).scale(100, 100, 100), 2.6).scale(0.01, 0.01, 0.01));   // (no hard line on it but the ink; a calm face keeps the light it had, rounder than a child's cheeks would take it)
  return (P.young = { ...P, geo, hull: P.hull && again(P.hull), rest: P.rest.map((r, i) => /^(jaw|lids)$/.test(P.joints[i]) ? new THREE.Vector3(...facePoint(r.clone().sub(head).toArray())).add(head) : r) });
}
// where a face's own joint stands on a child's head (the lids go with the eyes, out to either side of their joint)
export function facePoint([x, y, z]){ const v = childFace({ x: y > 0.14 ? 0.0405 : x, y, z }); return [x, v.y, v.z]; }
/* LONG HAIR hangs from strands of its own (enemies/loosehair.js), fewer than a hero's: the piece again, skinned to them */
const LONG = new Set(['long', 'waves', 'locs']), STRANDS = { n: 9, levels: 5, from: 0.115 };   // (from: hanging from over the ears, so it can go over a collar that stands high)
function loosen(P){
  if (P.loose) return P.loose;
  const head = P.rest[P.joints.indexOf('head')], n0 = P.joints.length, h = P.joints.indexOf('head'), { strands, gaps, weigh } = readStrands(P.geo.toNonIndexed(), P.part, head, STRANDS);   // (a corner counts once for every triangle it is in)
  const again = src => {
    const g = src.clone(), pos = g.attributes.position, idx = new Uint16Array(pos.count * 4), wt = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) weigh(pos.getX(i), pos.getY(i), pos.getZ(i)).slice(0, 4).forEach(([b, w], j) => { idx[i*4+j] = b ? n0 + b - 1 : h; wt[i*4+j] = w; });
    g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
    return g;
  };
  const lines = strands.map(l => l.map(p => p.toArray())), at = strands.flatMap(l => l.slice(0, -1));
  return (P.loose = { ...P, lines, gaps: gaps.map(x => x + 0.007), joints: [...P.joints, ...at.map((_, i) => 'hair' + i)], rest: [...P.rest, ...at.map(p => head.clone().add(p))], geo: again(P.geo), hull: P.hull && again(P.hull) });
}
/* the bones of a design's loose hair: lines of points in group h's frame, a bone at each but a line's last, all straight on
   the head. Noted on the design for enemies/loosehair.js to bring to life. Returns { hair0, hair1, … } */
export function hairBands(k, h, lines, kind, gaps){
  const all = k.body.userData.hair || (k.body.userData.hair = []), n0 = all.reduce((s, H) => s + H.bones.flat().length, 0), out = {}, H = { kind, bones: [], ends: [], gaps };
  let i = 0;
  for (const line of lines){
    H.bones.push(line.slice(0, -1).map(p => { const name = 'hair' + (n0 + i); out['hair' + i++] = k.bone(name, h, p); return name; }));
    H.ends.push(line[line.length - 1].map((v, j) => v - line[line.length - 2][j]));   // (the tip, from the last bone)
  }
  all.push(H);
  return out;
}
// the same pieces as one hard prop on a group whose origin is the head joint (a helmet hung on a belt)
export const hang = (k, set, part, g) => wear(k, set, [part], { head: g });

/* a lens as a glow of its own (the visor: it swells on a wind-up): the piece's shape about its own middle, and where that
   middle sits from the head joint */
const _lens = {};
export function lens(set, name){
  if (_lens[set + name]) return _lens[set + name];
  const P = ready(SETS[set].find(p => p.name === name)), g = new THREE.BufferGeometry(), at = new THREE.Vector3();
  g.setAttribute('position', P.geo.attributes.position.clone()); g.setIndex(P.geo.index); g.computeBoundingBox(); g.boundingBox.getCenter(at);
  g.translate(-at.x, -at.y, -at.z); g.userData.lens = true;   // (enemies/ai.js: it swells less than an eye slit)
  const head = P.rest[P.joints.indexOf('head')];
  return (_lens[set + name] = { geo: g, at: at.sub(head).toArray() });
}

/* THE DOORKEEPERS' LINE (data/battalion.js): light down the edge of a door that has been left open, painted on a clone's
   helmet from the chin up over the crown, one side of the middle. It is laid on the helmet's own plates: from inside the
   head outward, the last thing each step meets. In the head joint's frame */
const DOOR = { x: 0.056, w: 0.0135, y: 2.1, from: -0.92, to: 2.75, steps: 46, lens: [1.99, 2.176], off: 0.0022 };
let _line = null;
export function doorLine(){
  if (_line) return _line;
  const L = pieces('clone', ['helmet']).filter(P => ['shell', 'brow', 'breathers'].includes(P.name)), head = L[0].rest[L[0].joints.indexOf('head')], ray = new THREE.Ray(), hit = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const at = (x, ang) => { let far = 0, out = null; ray.origin.set(x, DOOR.y, 0); ray.direction.set(0, Math.sin(ang), Math.cos(ang));
    for (const P of L){ const p = P.geo.attributes.position, I = P.geo.index.array; for (let i = 0; i < I.length; i += 3) if (ray.intersectTriangle(a.fromBufferAttribute(p, I[i]), b.fromBufferAttribute(p, I[i + 1]), c.fromBufferAttribute(p, I[i + 2]), false, hit)){ const d = hit.distanceTo(ray.origin); if (d > far){ far = d; out = hit.clone(); } } }
    return out && out.addScaledVector(ray.direction, DOOR.off); };
  const pos = []; let was = null;
  for (let i = 0; i <= DOOR.steps; i++){
    const ang = DOOR.from + (DOOR.to - DOOR.from) * i / DOOR.steps, l = at(DOOR.x - DOOR.w, ang), r = at(DOOR.x + DOOR.w, ang), now = l && r && !(l.z > 0 && l.y > DOOR.lens[0] && l.y < DOOR.lens[1]) ? [l, r] : null;   // (broken where the visor is)
    if (was && now) pos.push(...[was[0], was[1], now[1], was[0], now[1], now[0]].flatMap(v => [v.x - head.x, v.y - head.y, v.z - head.z]));
    was = now;
  }
  _line = new THREE.BufferGeometry(); _line.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); _line.computeVertexNormals();
  return _line;
}
