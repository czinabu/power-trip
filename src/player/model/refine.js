// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* BLENDER-REFINED HERO PARTS. The heroes are still built in code (jedi.js, mando.js, trooper.js), and every part keeps
   its joint, material, ink hull and skin weights. What Blender adds is the SHAPE: tools/blender/ exports each part's
   procedural geometry, refine.py smooths and creases it (subdivided curves, held hard edges), and the result ships as
   one .glb (hero-refine.glb, inlined into the single-file build). At build time a part whose procedural shape has a
   refined twin in that file draws the twin instead; anything without one (a new variant, a body-shape knob that
   reshapes a part) draws as it always did, so nothing can go missing.

   A part is matched by the hash of its procedural positions (the same shape always hashes the same), so the file
   only has to be regenerated when an outfit's code changes: `npm run blender:capture` + refine.py (see
   tools/blender/README.md). Off with ?refine=0 (a quick before/after). */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import refineUrl from './hero-refine.glb?url';

const REFINED = new Map();
export const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const REFINE = { on: Q.get('refine') !== '0' && Q.get('refine') !== 'capture', count: 0 };

// the key a procedural part is filed under: its vertex count plus an FNV-style hash of its positions
export function refineKey(g){
  const a = g.attributes.position.array, v = new Uint32Array(a.buffer, a.byteOffset, a.length);
  let h1 = 0x811c9dc5, h2 = 0x9747b28c;
  for (let i = 0; i < v.length; i++){ const x = v[i]; h1 = Math.imul(h1 ^ x, 0x01000193); h2 = Math.imul(h2 + x, 0x5bd1e995) ^ (h2 >>> 15); }
  return 'p' + (g.attributes.position.count) + '_' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}

// tools/blender/export.mjs listens here: every hero part the build makes, with its key
export const CAPTURE = { on: Q.get('refine') === 'capture', parts: new Map(), slot: '' };
if (typeof window !== 'undefined') window.__heroRefine = { REFINE, CAPTURE };

/* the refined twin of a procedural part (a fresh copy: a rebuilt hero disposes its old geometry), or the part itself */
export function refined(g, mat = '', skinned = false){
  if (!g || !g.attributes || !g.attributes.position) return g;
  if (!REFINE.on && !CAPTURE.on) return g;
  const key = refineKey(g);
  if (CAPTURE.on && !CAPTURE.parts.has(key)) CAPTURE.parts.set(key, { geo: g.clone(), slot: CAPTURE.slot, mat: typeof mat === 'string' ? mat : (mat?.userData?.ink?.key || ''), skinned });
  if (!REFINE.on) return g;
  const r = REFINED.get(key);
  return r ? r.clone() : g;
}

async function load(){
  if (!REFINE.on) return;
  try {
    const gltf = await new GLTFLoader().loadAsync(refineUrl);
    gltf.scene.traverse(o => {
      if (!o.isMesh || !o.name.startsWith('p')) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', o.geometry.attributes.position);
      g.setIndex(o.geometry.index);
      g.computeVertexNormals();
      REFINED.set(o.name.replace(/\.\d+$/, ''), g);
    });
    REFINE.count = REFINED.size;
  } catch (e){
    console.warn('hero-refine.glb did not load; heroes draw their procedural shapes', e);
  }
}
await load();   // (top-level: the player is built as its module loads, so the refined parts must be in first)
