// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIGHT'S MARKS ON A CUTSCENE FIGURE. A foe drawn as its figure (game/foe-figure.js) still takes every saber cut, scorch and
// dent on the body underneath (enemies/scars.js, marks.js). Each is copied here onto the figure: out of the body's rest pose
// into the world, onto the figure's skin there, and into the figure's own rest pose, so it rides that plate or fold from then on.
// The two bodies aren't the same shape, so a mark is laid on like a decal: it has a facing, and a little depth along it.

import * as THREE from 'three';
import { SCARS, HITS, MARK_PARS, drawMarks } from './kit.js';
import { fromRest } from './marks.js';
import { inkMergedMaterial, makeStyle } from '../player/model/styles.js';
import { heroWear } from '../player/model/wear.js';

/* deep: how far under and over the mark's own spot it still shows (a tabard over a tunic) · near: how far round the spot
   the figure's surface is looked for, and out: how far outside the body it may stand */
const DECAL = { deep: 0.05, near: 0.05, out: 0.16 };

const vec4s = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0)) });
const vec3s = n => ({ value: Array.from({ length: n }, () => new THREE.Vector3(0, 0, 1)) });
const uniforms = () => ({ uNow: { value: 0 }, uScar: vec4s(SCARS), uScarDir: vec4s(SCARS), uScarN: vec3s(SCARS), uHit: vec4s(HITS), uHitK: vec4s(HITS), uHitN: vec3s(HITS) });

const LAST = 'outgoingLight = clamp(outgoingLight, 0.0, 64.0);';   // (styles.js inkSurface: its last line)
// a hero's surface (player/model/merge.js, or a robe's skirts and a cape: cloth.js) that shows the marks in U. Skin, hair and glass take none
// (own: its vertices aren't where they lie at rest, as cloth's never are: they carry that themselves, as `markRest`, or the new man's as `still`: newman/clothes.js)
function wearMarks(m, U, own = false){
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = (own && own !== 'still' ? 'attribute vec3 markRest;\n' : '') + 'attribute float markOff;\nvarying vec3 vMark;\nvarying float vMarkOff;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n  vMark = ${own === 'still' ? own : own ? 'markRest' : 'position'}; vMarkOff = markOff;`);
    sh.fragmentShader = `varying vec3 vMark;
      varying float vMarkOff;
      uniform vec3 uScarN[${SCARS}], uHitN[${HITS}];
      ${MARK_PARS}
      vec3 markFrom(vec3 r, vec3 n){ float k = dot(r, n); return r - n * clamp(k, -${DECAL.deep}, ${DECAL.deep}); }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      float scarHot = 0.0;
      if (uBeskar > 0.5 && vMarkOff < 0.5){${drawMarks('vMark', (at, n) => `markFrom(vMark - ${at}, ${n})`)}
      }`)
      // the heat goes on last, over the surface's own limits: a hero's cloth is held to its own colour and never blooms (styles.js),
      // which turned a cut in a robe cream
      .replace(LAST, `outgoingLight = mix(outgoingLight, vec3(1.3, 0.29, 0.045), clamp(scarHot, 0.0, 1.0));\n        ${LAST}`);
  };
  m.customProgramCacheKey = () => key + (own ? '-marksown' + (own === true ? '' : own) : '-marks');
  m.needsUpdate = true;
}
// one of each program a marked figure draws with, for the warm-up (engine/prewarm.js)
export function markedSurfaces(){
  const m = inkMergedMaterial({ hero: true }), S = makeStyle('ink'), cloth = [S.mat('robe'), S.mat('cloth')];
  heroWear([m, ...cloth].map(x => new THREE.Mesh(new THREE.BufferGeometry(), x)));
  wearMarks(m, uniforms());
  for (const c of cloth) wearMarks(c, uniforms(), true);
  return [m, ...cloth];
}

/* a figure fresh from its build (still in its rest pose) made ready to be marked: what copyMarks needs, or null */
export function markable(target){
  const man = target.man, R = target.rig, U = uniforms(), skins = [], worn = new Set();
  target.vis.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(target.vis.matrixWorld).invert(), rest = new Map();
  for (const j of [R.head, R.chest, R.torso, R.hips, R.legL.hip, R.legL.knee, R.legL.ank, R.legR.hip, R.legR.knee, R.legR.ank]) rest.set(j, new THREE.Matrix4().multiplyMatrices(inv, j.matrixWorld));
  // each surface: where its vertices lie at rest (at), and which take no marks (off)
  const surface = (mesh, at, off, own) => {
    const g = mesh.geometry;
    g.setAttribute('markOff', new THREE.BufferAttribute(off, 1));
    if (own === true) g.setAttribute('markRest', new THREE.BufferAttribute(at, 3));
    if (!worn.has(mesh.material)){ worn.add(mesh.material); wearMarks(mesh.material, U, own); }
    skins.push({ at, off });
  };
  if (man){
    // the players' new body (newman/man.js): his surfaces lie at rest in his own frame, on joints of his own that hang there unturned
    const J = man.rig.joints, of = J.map(() => new THREE.Vector3()), limb = J.map(j => /^(upperarm|hand)/.test(j.n));
    J.forEach((j, i) => { of[i].fromArray(j.t); if (j.p >= 0){ of[i].add(of[j.p]); limb[i] ||= limb[j.p]; } rest.set(man.bones[i], new THREE.Matrix4().makeTranslation(of[i])); });
    const off = g => { const I = g.attributes.skinIndex.array; return new Uint8Array(g.attributes.position.count).map((_, i) => limb[I[i * 4]] ? 1 : 0); };
    for (const o of man.clothes.meshes) surface(o, o.geometry.attributes.still.array, o.geometry.attributes.markOff ? o.geometry.attributes.markOff.array : off(o.geometry), 'still');
    for (const o of man.parts) if (o.isSkinnedMesh && o.material.userData.plate && o.skeleton.bones[0] === man.bones[0]) surface(o, o.geometry.attributes.position.array, off(o.geometry), false);
    return { U, rest, skins, scars: [], hits: [], joints: Object.fromEntries(J.map((j, i) => [j.n, man.bones[i]])) };
  }
  // the arms hang against the sides at rest: a mark on the ribs is neither looked for on them nor drawn on them
  const arm = b => { for (let p = b; p; p = p.parent) if (p === R.armL.sh || p === R.armR.sh) return 1; return 0; };
  target.vis.traverse(o => {
    if (!o.isSkinnedMesh || o.parent !== target.vis || !o.material.userData.plate) return;
    const P = o.geometry.attributes.position, I = o.geometry.attributes.skinIndex.array, arms = o.skeleton.bones.map(arm);
    surface(o, P.array, new Uint8Array(P.count).map((_, i) => arms[I[i * 4]]), false);
  });
  // cloth: a front and a back layer over the one grid (player/model/cloth.js)
  for (const C of target.cloth || []){
    if (!C.mesh.material.userData.inkSurf) continue;
    const at = new Float32Array(C.n * 6), M = _to.multiplyMatrices(inv, C.anchor.matrixWorld);
    C.local.forEach((p, i) => { _v.copy(p).applyMatrix4(M).toArray(at, i * 3); _v.toArray(at, (C.n + i) * 3); });
    surface(C.mesh, at, new Uint8Array(C.n * 2).fill(arm(C.anchor)), true);
  }
  return skins.length ? { U, rest, skins, scars: [], hits: [] } : null;
}
export function clearMarks(M){
  if (!M) return;
  for (const v of [...M.U.uScarDir.value, ...M.U.uHitK.value]) v.set(0, 0, 0, 0);
  M.scars.length = M.hits.length = 0;
}

const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _o = new THREE.Vector3(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _t = new THREE.Vector3();
const _to = new THREE.Matrix4();
const HIS = { head: 'head', chest: 'chest', thighL: 'thigh.L', thighR: 'thigh.R', shinL: 'shin.L', shinR: 'shin.R', footL: 'foot.L', footR: 'foot.R' };
const jointFor = (R, name) => ({ head: R.head, chest: R.chest, thighL: R.legL.hip, thighR: R.legR.hip, shinL: R.legL.knee, shinR: R.legR.knee, footL: R.legL.ank, footR: R.legR.ank })[name] || R.torso;

// the mark at `at` (the body's rest pose, on its bone bi) on the figure: its spot into _p, its facing into _n. Returns the sizes' ratio
function place(M, sm, bi, at, target){
  const name = sm.skeleton.bones[bi].name, J = M.joints ? M.joints[HIS[name] || 'spine'] : jointFor(target.rig, name), rest = M.rest.get(J);
  J.updateWorldMatrix(true, false);
  _to.copy(J.matrixWorld).invert().premultiply(rest);
  fromRest(sm, bi, at, _p).applyMatrix4(_to);
  _o.setFromMatrixPosition(rest);
  _n.set(_p.x - _o.x, 0, _p.z - _o.z);
  if (_n.lengthSq() < 1e-6) _n.set(0, 0, 1); else _n.normalize();
  // out to the figure's own surface there
  let top = -Infinity;
  for (const { at: P, off } of M.skins) for (let i = 0, j = 0; i < P.length; i += 3, j++){
    const x = P[i] - _p.x, y = P[i+1] - _p.y, z = P[i+2] - _p.z, k = x * _n.x + z * _n.z;
    if (k > top && k < DECAL.out && k > -DECAL.out && x * x + y * y + z * z - k * k < DECAL.near * DECAL.near && !off[j]) top = k;
  }
  if (top > -Infinity) _p.addScaledVector(_n, top - DECAL.deep * 0.5);
  return _s.setFromMatrixScale(sm.matrixWorld).y / _t.setFromMatrixScale(target.vis.matrixWorld).y;
}

/* every frame: whatever the body u has been marked with since the last (enemies/scars.js), onto its figure */
export function copyMarks(M, u, target){
  const sm = u.bodySkin, W = u.bodyMat && u.bodyMat.userData.wear, U = M.U;
  if (!sm || !W) return;
  U.uNow.value = W.uNow.value;
  for (let k = 0; k < SCARS; k++){
    const s = W.uScar.value[k], d = W.uScarDir.value[k];
    if (d.w <= 0 || (M.scars[k] && M.scars[k].equals(s))) continue;
    (M.scars[k] || (M.scars[k] = new THREE.Vector4())).copy(s);
    const bi = (W.scarBone || [])[k] || 0, size = place(M, sm, bi, s, target);
    fromRest(sm, bi, _v.copy(d), _d, true).transformDirection(_to);
    _d.addScaledVector(_n, -_d.dot(_n)); if (_d.lengthSq() < 1e-4) _d.set(0, 1, 0); _d.normalize();
    U.uScar.value[k].set(_p.x, _p.y, _p.z, s.w); U.uScarDir.value[k].set(_d.x, _d.y, _d.z, d.w * size); U.uScarN.value[k].copy(_n);
  }
  for (let k = 0; k < HITS; k++){
    const h = W.uHit.value[k], hk = W.uHitK.value[k];
    if (hk.x <= 0 || (M.hits[k] && M.hits[k].equals(h))) continue;
    (M.hits[k] || (M.hits[k] = new THREE.Vector4())).copy(h);
    const size = place(M, sm, (W.hitBone || [])[k] || 0, h, target);
    U.uHit.value[k].set(_p.x, _p.y, _p.z, h.w); U.uHitK.value[k].set(hk.x * size, hk.y, hk.z, 0); U.uHitN.value[k].copy(_n);
  }
}
