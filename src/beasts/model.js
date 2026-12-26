// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BEASTS' BODIES (beasts.glb, sculpted by tools/blender/beasts.py): one skin over a set of bones, and its horns, claws
   and teeth, baked by the NPC kit (enemies/kit.js) into one draw, its ink line and two eyes, like any other foe. The bones'
   places are read from the file, so a beast resized in Blender needs nothing changed here. beasts/pose.js moves them. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import url from './beasts.glb?url';
import { bakeDesign, instantiate } from '../enemies/kit.js';
import { ready } from '../enemies/outfit.js';
import { BEAST_KIT } from '../data/beasts.js';

const SETS = {};   // body → { pieces, bones: { name: { at, up } }, order }
async function load(){ try {
  const gl = await new GLTFLoader().loadAsync(url);
  gl.scene.updateMatrixWorld(true);
  gl.scene.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const [set, key, name] = o.name.split('__'), cut = set.length + 1, S = SETS[set] || (SETS[set] = { pieces: [], bones: {} });
    const joints = o.skeleton.bones.map(b => b.name.slice(cut)), rest = o.skeleton.bones.map(b => b.getWorldPosition(new THREE.Vector3()));
    o.skeleton.bones.forEach((b, i) => { S.bones[joints[i]] = { at: rest[i], up: b.parent && b.parent.isBone ? b.parent.name.slice(cut) : null }; });
    const src = o.geometry.clone(); src.applyMatrix4(o.matrixWorld);
    S.pieces.push({ key, name, part: 'base', src, joints, rest, soft: key === 'armor' || /^(hank|arm|hip|rump|tuft)/.test(name) });
  });
} catch (e){ BEAST_KIT.in = false; console.warn('beasts.glb did not load; there are no wild animals about', e); } }
await load();

const COAT = {   // what the parts are made of, over the kit's own (enemies/kit.js NPC_MATERIALS); the hide takes the beast's colour
  armor: { r: 0.95, m: 0 }, horn: { r: 0.6, m: 0 }, gum: { c: 0x6a2226, r: 0.5 }, black: { c: 0x120f10, r: 0.35, m: 0 }, mane: { r: 1, m: 0 }, tooth: { c: 0xe6dcc4, r: 0.45, m: 0 },
};
/* a beast's mesh: t is its row in data/beasts.js (body, color, horn, mane, eye). The group's userData is what every foe
   carries (bodyMat, vis, eye…) and its bones by name (hips, chest, fLup …) */
export function buildBeast(t, { size = 1 } = {}){
  const S = SETS[t.body];
  const baked = bakeDesign('beast:' + t.body + ':' + t.color.toString(16), k => {
    const J = {}, put = n => {
      if (J[n]) return J[n];
      const { at, up } = S.bones[n], from = up ? S.bones[up].at : null, parent = up ? put(up) : k.root;
      return (J[n] = k.bone(n, parent, from ? [at.x - from.x, at.y - from.y, at.z - from.z] : at.toArray()));
    };
    for (const n in S.bones) put(n);
    for (const P of S.pieces) k.piece(P.key, ready(P), J);
    const eyes = new THREE.MeshBasicMaterial({ color: t.eye, toneMapped: false });
    for (const s of ['L', 'R']) k.live(new THREE.Mesh(new THREE.SphereGeometry(t.eyeR, 8, 6), eyes), J['eye' + s], 'eyes[]');
  }, { armor: { c: t.color, ...COAT.armor }, armor2: { c: t.color, ...COAT.armor }, horn: { c: t.horn, ...COAT.horn }, mane: { c: t.mane ?? t.color, ...COAT.mane }, gum: COAT.gum, tooth: COAT.tooth, black: COAT.black });
  const vis = instantiate(baked, { seed: Math.random() * 97, wear: -2 }), g = new THREE.Group();   // (no chipped paint on a living hide)
  vis.userData.bodyMat.color.multiplyScalar(0.92 + Math.random() * 0.14);
  vis.scale.setScalar(size);
  g.rotation.order = 'YXZ';
  g.add(vis);
  const u = g.userData = vis.userData;
  u.vis = vis; u.model = t.model; u.soft = true; u.rest = S.bones;
  u.eye = u.eyes[0]; u.eyeMat = u.eye.material = u.eye.material.clone(); u.eyes[1].material = u.eyeMat;
  u.eyeBase = u.eye.scale.clone();
  return g;
}
export const bodyBones = body => SETS[body].bones;
