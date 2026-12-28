// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MERGE: a hero's outfit drawn in one draw call (two, when some parts cast no shadow) instead of one per part.
//
// A hero is built from well over a hundred styled parts (model/index.js dress): rigid pieces riding the rig's joints,
// skinned chains and Blender's skinned body and gear, each with its own ink hull. Drawn as they are, one Jedi costs
// some 70 draws, and three times that once the shadow and ambient-occlusion passes draw them again.
//
// mergeHero bakes every opaque Ink part of one hero's outfit into ONE skinned mesh, whose material reads each part's
// colour and surface per vertex (styles.js inkMergedMaterial), and every part's ink hull into one more. Nothing else
// changes: every original part stays exactly where it was in the tree, still moved by whatever moves it (a joint, a
// spring, the blink scaling a lid), only no longer drawn (HIDDEN_LAYER). It is the BONE its own vertices follow, so
// the merged mesh bends, swings and blinks as the parts did.
//
// Left as they were: what the game reaches for by name (every Object3D the target names, and all under it: the
// saber hand, the guns, the jetpack's glow and its missile, the fuel gauge…), the skirt joint (hidden for the gunners),
// cloth (its vertices move), see-through and self-lit parts, and anything not drawn in the Ink style.

import * as THREE from 'three';
import { inkMergedMaterial } from './styles.js';

export const HIDDEN_LAYER = 31;
// ?nomerge in the address draws every part on its own again (a check that the merged figure looks the same)
export const MERGE = { on: !(typeof location !== 'undefined' && /[?&]nomerge\b/.test(location.search)) };   // a layer no camera draws: the merged parts stay in the tree, driving the bones

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _t = new THREE.Vector3(), _acc = new THREE.Vector3();

// everything the target names (as slim.js keeps it): the game's own code reaches for these, so they stay as they are
export function namedByTarget(T, { skirt = true } = {}){
  const keep = new Set();
  const mark = o => o.traverse(c => keep.add(c));
  const look = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 2) return;
    if (v.isObject3D){ if (v !== T.group && v !== T.vis) mark(v); return; }
    for (const x of Array.isArray(v) ? v : Object.values(v)) look(x, depth + 1);
  };
  for (const [k, v] of Object.entries(T)) if (!['rig', 'group', 'vis', 'headBare', 'cloth', 'hair', 'mandoParts', 'trooperParts', 'look', 'wearU', 'auraU', 'auraVisor'].includes(k)) look(v, 0);
  for (const C of T.cloth || []) if (C.mesh) mark(C.mesh);
  if (skirt && T.rig && T.rig.skirt) mark(T.rig.skirt);   // (hidden for the gunners, hero.js setHero: merged on its own, under it)
  return keep;
}

const inkSurface = m => m && !Array.isArray(m) && m.userData && m.userData.inkSurf;
const isHull = o => o.isMesh && !Array.isArray(o.material) && o.material.side === THREE.BackSide && o.material.isMeshBasicMaterial;
const lit = m => m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0;

/* one part's vertices, laid into the merged mesh's space at rest. src: the part's mesh (or its hull); M: its matrix
   into merged space for a rigid part, or for a skinned one per-bone matrices A[i] with the skin attributes to blend them.
   bone: the merged skeleton's index for each of the part's bones (or the one bone of a rigid part). hull: an ink hull,
   whose own width at each vertex goes with it (inkWide: styles.js inkMaterial draws it) */
function piece(geo, { M, A, bone, hull = false, ink = null, flip = false }){
  const pos = geo.attributes.position, nrm = geo.attributes.normal, n = pos.count, wide = hull ? geo.attributes.inkWide : null, L = hull ? new Float32Array(n).fill(1) : null;
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  const nm = M ? new THREE.Matrix3().getNormalMatrix(M) : null;
  const nms = A ? A.map(a => new THREE.Matrix3().getNormalMatrix(a)) : null;
  for (let i = 0; i < n; i++){
    _v.fromBufferAttribute(pos, i);
    if (nrm){ _w.fromBufferAttribute(nrm, i); if (wide) L[i] = wide.getX(i); } else _w.set(0, 1, 0);
    if (M){
      _v.applyMatrix4(M); _w.applyMatrix3(nm);
      I[i*4] = bone; W[i*4] = 1;
    } else {
      _acc.set(0, 0, 0);
      const nx = _w.x, ny = _w.y, nz = _w.z; let ax = 0, ay = 0, az = 0;
      for (let j = 0; j < 4; j++){
        const b = si.getComponent(i, j), wt = sw.getComponent(i, j);
        I[i*4+j] = bone[b]; W[i*4+j] = wt;
        if (!wt) continue;
        _acc.addScaledVector(_t.copy(_v).applyMatrix4(A[b]), wt);
        const e = nms[b].elements;
        ax += (e[0]*nx + e[3]*ny + e[6]*nz) * wt; ay += (e[1]*nx + e[4]*ny + e[7]*nz) * wt; az += (e[2]*nx + e[5]*ny + e[8]*nz) * wt;
      }
      _v.copy(_acc); _w.set(ax, ay, az);
    }
    _w.normalize();
    P[i*3] = _v.x; P[i*3+1] = _v.y; P[i*3+2] = _v.z;
    N[i*3] = _w.x; N[i*3+1] = _w.y; N[i*3+2] = _w.z;
  }
  let index = geo.index ? Uint32Array.from(geo.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  if (flip) for (let t = 0; t + 2 < index.length; t += 3){ const x = index[t+1]; index[t+1] = index[t+2]; index[t+2] = x; }
  return { P, N, I, W, index, n, ink, wide: L, shade: ink ? geo.attributes.color : null, bias: ink ? geo.attributes.inkBias : null };
}
// a two-sided part: the same vertices again with their normals turned round, every triangle wound the other way
function backOf(p){
  const N = p.N.map(x => -x), index = p.index.slice();
  for (let t = 0; t + 2 < index.length; t += 3){ const x = index[t+1]; index[t+1] = index[t+2]; index[t+2] = x; }
  return { ...p, N, index };
}

function build(pieces, withInk){
  let nv = 0, ni = 0;
  for (const p of pieces){ nv += p.n; ni += p.index.length; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = new Uint16Array(nv * 4), W = new Float32Array(nv * 4);
  const index = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  const col = withInk ? new Float32Array(nv * 3) : null, surf = withInk ? new Float32Array(nv * 4) : null, sel = withInk ? new Float32Array(nv) : null, bias = withInk ? new Float32Array(nv) : null;
  const wide = withInk ? null : new Float32Array(nv);
  let v = 0, k = 0;
  for (const p of pieces){
    P.set(p.P, v * 3); N.set(p.N, v * 3); I.set(p.I, v * 4); W.set(p.W, v * 4);
    for (let i = 0; i < p.index.length; i++) index[k + i] = p.index[i] + v;
    if (wide) wide.set(p.wide, v);
    if (withInk){
      const c = p.ink.color, s = p.ink.surf;
      for (let i = v; i < v + p.n; i++){
        const q = p.shade, j = i - v;   // (light and shadow painted on in Blender, and the blood in his face: model/body.js)
        col[i*3] = c.r * (q ? q.getX(j) : 1); col[i*3+1] = c.g * (q ? q.getY(j) : 1); col[i*3+2] = c.b * (q ? q.getZ(j) : 1);
        surf[i*4] = s.metal; surf[i*4+1] = s.rough; surf[i*4+2] = s.rimK; surf[i*4+3] = s.kind;
        bias[i] = p.bias ? p.bias.getX(i - v) : 0.5;
      }
    }
    v += p.n; k += p.index.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  if (!withInk) g.setAttribute('inkWide', new THREE.BufferAttribute(wide, 1));
  if (withInk){
    g.setAttribute('inkCol', new THREE.BufferAttribute(col, 3));
    g.setAttribute('inkSurf', new THREE.BufferAttribute(surf, 4));
    g.setAttribute('inkSel', new THREE.BufferAttribute(sel, 1));
    g.setAttribute('inkBias', new THREE.BufferAttribute(bias, 1));   // (a Blender piece's shadow bias, 0.5: none; model/body.js)
  }
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return g;
}

/* merge one hero's outfit (parts: dress()'s list for that hero). The merged meshes join `parts`, so whatever shows and
   hides the hero (hero.js setHero, slim.js) shows and hides them with it. root: the model's root (R.vis), which they
   hang from. Returns the number of parts merged. */
export function mergeHero(T, root, parts, keep = namedByTarget(T)){
  root.updateMatrixWorld(true);
  const inParts = new Set(parts);
  const toMerged = new THREE.Matrix4().copy(root.matrixWorld).invert();   // the merged meshes sit on the root, untransformed
  const bones = [], boneOf = new Map();
  const boneIdx = o => { if (!boneOf.has(o)){ boneOf.set(o, bones.length); bones.push(o); } return boneOf.get(o); };
  const shown = o => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible && !inParts.has(p)) return false; return true; };
  const buckets = { cast: { body: [], hull: [] }, still: { body: [], hull: [] } };
  let hullMat = null, merged = 0;
  const seen = new Set();
  const take = o => {
    if (seen.has(o)) return; seen.add(o);
    if (!o.isMesh || keep.has(o) || isHull(o) || !(o.layers.mask & 1)) return;
    const m = o.material, S = inkSurface(m);
    if (!S || m.transparent || lit(m) || o.morphTargetInfluences || !o.geometry.attributes.normal || !shown(o)) return;
    if (o.isSkinnedMesh && o.bindMode !== 'attached') return;
    const B = buckets[o.castShadow ? 'cast' : 'still'];
    const ink = { color: m.color, surf: S };
    // where the part goes: rigid, through its own matrix; skinned, through each of its bones at rest
    const place = src => {
      if (!src.isSkinnedMesh){
        const M = new THREE.Matrix4().multiplyMatrices(toMerged, src.matrixWorld);
        return { M, bone: boneIdx(o), flip: M.determinant() < 0 };   // (a rigid part's hull rides the part)
      }
      const sk = src.skeleton;
      const A = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(toMerged, b.matrixWorld).multiply(sk.boneInverses[i]).multiply(src.bindMatrix));
      return { A, bone: sk.bones.map(boneIdx), flip: A[0].determinant() < 0 };
    };
    const body = piece(o.geometry, { ...place(o), ink });
    B.body.push(body);
    if (m.side === THREE.DoubleSide) B.body.push(backOf(body));
    for (const h of o.children) if (isHull(h) && h.visible){
      hullMat = hullMat || (h.material.userData.wide ? h.material.userData.wide() : h.material);
      B.hull.push(piece(h.geometry, { ...place(h), hull: true }));
      h.layers.set(HIDDEN_LAYER);
    }
    o.layers.set(HIDDEN_LAYER);
    merged++;
  };
  for (const p of parts) p.traverse(take);
  if (!merged) return 0;
  const skeleton = new THREE.Skeleton(bones);
  const add = (geo, mat, cast) => {
    const sm = new THREE.SkinnedMesh(geo, mat);
    sm.castShadow = cast;
    sm.boundingSphere = geo.boundingSphere.clone(); sm.boundingSphere.radius += 0.8;   // the rest pose's, with room for a swing
    root.add(sm); sm.updateMatrixWorld(true);
    sm.bind(skeleton, sm.matrixWorld);
    sm.userData.mergedHero = true;
    parts.push(sm);
    return sm;
  };
  const mat = inkMergedMaterial({ hero: true });
  for (const [k, B] of Object.entries(buckets)){
    if (B.body.length) add(build(B.body, true), mat, k === 'cast');
    if (B.hull.length && hullMat) add(build(B.hull, false), hullMat, false);
  }
  return merged;
}
