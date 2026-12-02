// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE NEW HERO BODY (trial, off unless ?body=new): a real human body modelled in Blender (tools/blender/body.py, from
   MakeHuman's CC0 base mesh), fitted joint for joint onto the rig and skinned to its joints there. It replaces the
   code-built suit/skin chains of an outfit; the outfit's armour, helmets and gear still go on top.
   heroBody() gives the geometry (in the rig's frame, rest pose), the rig joint each skin index means, and a weigh()
   that answers by position, which is what styles.js addSkinned asks of a skinned part (its ink hull re-indexes). */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import bodyUrl from './hero-body.glb?url';

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const BODY = { on: Q.get('body') === 'new' || Q.get('body') === 'bare', bare: Q.get('body') === 'bare', data: null };   // bare: the body alone, no outfit (pose checks)

const key = (x, y, z) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);

async function load(){
  if (!BODY.on) return;
  try {
    const gl = await new GLTFLoader().loadAsync(bodyUrl);
    const meshes = [];
    gl.scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
    const body = meshes.find(m => m.name === 'body') || meshes[0];
    if (!body) throw new Error('no skinned mesh');
    const joints = body.skeleton.bones.map(b => b.name);
    // a skinned mesh's vertices in the rig's frame, its skin weights filed by position (see bodyWeigh)
    const take = mesh => {
      mesh.updateWorldMatrix(true, false);
      const src = mesh.geometry, geo = new THREE.BufferGeometry();
      geo.setAttribute('position', src.attributes.position.clone().applyMatrix4(mesh.matrixWorld));
      geo.setIndex(src.index); geo.computeVertexNormals();
      const p = geo.attributes.position, si = src.attributes.skinIndex, sw = src.attributes.skinWeight, W = new Map();
      // (each mesh's skin indices are into its own joint list: mapped onto the body's)
      const map = mesh.skeleton.bones.map(b => joints.indexOf(b.name));
      const wOf = (i, jn) => { for (let j = 0; j < 4; j++) if (map[si.getComponent(i, j)] === jn) return sw.getComponent(i, j); return 0; };
      for (let i = 0; i < p.count; i++){
        const w = [];
        for (let j = 0; j < 4; j++){ const v = sw.getComponent(i, j); if (v > 1e-4) w.push([map[si.getComponent(i, j)], v]); }
        W.set(key(p.getX(i), p.getY(i), p.getZ(i)), w);
      }
      return { geo, W, wOf };
    };
    const B = take(body);
    // the body as a hero wears it: no hands or feet (gloves and boots are the outfit's), and without the head and neck
    // under a helmet. A triangle goes when the dropped joints carry all three of its corners
    const without = names => {
      const js = names.map(n => joints.indexOf(n)), ix = B.geo.index.array, keep = [];
      const gone = i => js.reduce((a, j) => a + B.wOf(i, j), 0) > 0.5;
      for (let t = 0; t < ix.length; t += 3) if (!(gone(ix[t]) && gone(ix[t+1]) && gone(ix[t+2]))) keep.push(ix[t], ix[t+1], ix[t+2]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', B.geo.attributes.position); g.setIndex(keep); g.computeVertexNormals();
      return g;
    };
    const ends = ['armL.wr', 'armR.wr', 'legL.ank', 'legR.ank'].map(n => joints.find(j => j.replace(/[.\s]/g, '') === n.replace('.', '')));
    const head = joints.find(j => j === 'head');
    // the armour cut from the body in Blender: named hero__material__piece
    const gear = meshes.filter(m => m !== body).map(m => { const [hero, mat, piece] = m.name.split('__'); return { hero, mat, piece, ...take(m) }; });
    BODY.data = { geo: without(ends), headless: without([...ends, head]), joints, W: B.W, gear };
  } catch (e){
    console.warn('hero-body.glb did not load; heroes keep their code-built bodies', e);
    BODY.on = false;
  }
}
await load();

// the rig joint a skin bone stands for (bone names as GLTFLoader sanitizes them: 'legL.hip' → 'legLhip')
export function bodyBones(R){
  const by = { hips: R.hips, torso: R.torso, chest: R.chest, head: R.head };
  for (const s of ['L', 'R']){
    const L = R['leg' + s], A = R['arm' + s];
    Object.assign(by, { ['leg' + s + 'hip']: L.hip, ['leg' + s + 'knee']: L.knee, ['leg' + s + 'ank']: L.ank, ['arm' + s + 'sh']: A.sh, ['arm' + s + 'el']: A.el, ['arm' + s + 'wr']: A.wr });
  }
  return BODY.data.joints.map(n => by[n.replace(/[.\s]/g, '')] || R.hips);
}
export const bodyWeigh = (x, y, z) => BODY.data.W.get(key(x, y, z)) || [[0, 1]];
export const weighOf = W => (x, y, z) => W.get(key(x, y, z)) || [[0, 1]];
