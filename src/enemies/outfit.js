// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE NPCS' BLENDER OUTFITS (npc.glb, made by tools/blender/npc.py): the heroes' own armour thinned for a crowd and
   refitted onto the trooper body. wear() dresses a design in a set's pieces: each is skinned to the joints the game
   already drives (enemies/mesh.js legBones, upper, arm, helmet) and bakes into the unit's own meshes (enemies/kit.js
   k.piece), so a dressed unit costs no more draw calls than one built in code. Without the file the code-built one draws. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import npcUrl from './npc.glb?url';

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
      const joints = o.skeleton.bones.map(b => b.name), rest = o.skeleton.bones.map(b => b.getWorldPosition(new THREE.Vector3()));
      const src = o.geometry.clone(); src.applyMatrix4(o.matrixWorld);
      (SETS[set] || (SETS[set] = [])).push({ key, name, part, src, joints, rest, soft: ['man', 'woman', 'hand'].includes(set) });
    });
  } catch (e){ console.warn('npc.glb did not load; NPCs keep the outfits built in code', e); }
}
await load();
export const dressed = set => !!SETS[set];

// a piece's two geometries, worked out the first time a unit wears it: the plate, and its ink hull (smooth all over, so
// the line never splits at an edge)
function ready(P){
  if (P.geo) return P;
  const n = P.src.attributes.position.count, c = P.src.attributes.color, sh = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = c ? c.getX(i) * 2 : 1; sh[i] = P.key === 'lip' ? 0.4 + 0.6 * v : v; }   // (a lip's own colour is dark already)
  const base = new THREE.BufferGeometry();
  for (const a of ['position', 'skinIndex', 'skinWeight']) base.setAttribute(a, P.src.attributes[a]);
  base.setAttribute('shade', new THREE.BufferAttribute(sh, 1)); base.setIndex(P.src.index);
  // (the crease pass works to a centimetre: at 100x small parts keep their edges, as player/model/styles.js prep)
  P.geo = toCreasedNormals(base.clone().scale(100, 100, 100), P.soft ? SOFT : CREASE).scale(0.01, 0.01, 0.01);
  const N = P.geo.attributes.normal;
  for (let i = 0; i < N.count; i++) if (!(N.getX(i) ** 2 + N.getY(i) ** 2 + N.getZ(i) ** 2 > 1e-6)) N.setXYZ(i, 0, 1, 0);
  if (!P.name.endsWith('film') && !BARE.has(P.key) && !/^(lid|brow|throat)/.test(P.name)){ base.computeVertexNormals(); P.hull = base.toNonIndexed(); }   // (paint has no line of its own)
  P.src = null;
  return P;
}
const pieces = (set, parts) => SETS[set].filter(P => parts.includes(P.part)).map(ready);

/* dress a design: the set's pieces of these parts, hung on `joints` ({ body, chest, head, thighL … handR }: design
   groups). recolour(key, piece) can change a piece's colour key, or drop the piece (false). A part whose joints aren't all given is an error.
   (A joint's group may be scaled: what hangs from it is broader or slighter for it, enemies/mesh.js dress) */
export function wear(k, set, parts, joints, recolour = null){
  for (let P of pieces(set, parts)){
    if (joints.hair0 && LONG.has(P.part)) P = loosen(P);
    const key = recolour ? recolour(P.key, P) : null;
    if (key !== false) k.piece(key || P.key, P, joints);
  }
}
/* LONG HAIR hangs from two bands of its own ('hair0' under the ears, 'hair1' below it, enemies/upper.js hairSwing): the
   piece again, its weights eased from the head down into them. HANG: where the bands pivot, from the head joint */
export const LONG = new Set(['long', 'waves', 'locs']), HANG = [[0, 0.1, -0.05], [0, 0.01, -0.07]];
function loosen(P){
  if (P.loose) return P.loose;
  const head = P.rest[P.joints.indexOf('head')], n0 = P.joints.length, ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const again = src => {
    const g = src.clone(), pos = g.attributes.position, idx = new Uint16Array(pos.count * 4), wt = new Float32Array(pos.count * 4), h = P.joints.indexOf('head');
    for (let i = 0; i < pos.count; i++){
      const y = pos.getY(i) - head.y, a = ease((HANG[0][1] + 0.04 - y) / 0.08), b = a * ease((HANG[1][1] + 0.05 - y) / 0.1);
      idx.set([h, n0, n0 + 1, 0], i * 4); wt.set([1 - a, a - b, b, 0], i * 4);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
    return g;
  };
  return (P.loose = { ...P, joints: [...P.joints, 'hair0', 'hair1'], rest: [...P.rest, ...HANG.map(p => head.clone().add(new THREE.Vector3(...p)))], geo: again(P.geo), hull: P.hull && again(P.hull) });
}
// the same pieces as one hard prop on a group whose origin is the head joint (a helmet hung on a belt)
export const hang = (k, set, part, g) => wear(k, set, [part], { head: g });

/* a lens as a glow of its own (the visor: it swells on a wind-up): the piece's shape about its own middle, and where that
   middle sits from the head joint */
const _lens = {};
export function lens(set, name){
  if (_lens[set + name]) return _lens[set + name];
  const P = ready(SETS[set].find(p => p.name === name)), g = new THREE.BufferGeometry(), at = new THREE.Vector3();
  g.setAttribute('position', P.geo.attributes.position.clone()); g.computeBoundingBox(); g.boundingBox.getCenter(at);
  g.translate(-at.x, -at.y, -at.z); g.userData.lens = true;   // (enemies/ai.js: it swells less than an eye slit)
  const head = P.rest[P.joints.indexOf('head')];
  return (_lens[set + name] = { geo: g, at: at.sub(head).toArray() });
}
