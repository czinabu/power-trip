// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* BLENDER-MODELLED GEAR. The heroes' weapons and gadgets are modelled in Blender (tools/blender/gear/, one script per
   family) and ship as one .glb (gear.glb, inlined into the single-file build). Each gear is built in its mount's own
   frame, its origin on the grip point the procedural model used (weapons.js FIST), so it drops into the same socket,
   the same grip and the same hand pose; the procedural build still makes every hook the game drives (the blade, the
   lit emitters, glows, the repeater's spinner, the DC-15's modules), and only its styled shell comes from here.

   A mesh in the file is named  <gear id>~<material>~<outline 1|0|2> : the material is a styles.js key ('gunDark'), or a
   role the build passes in (a hilt's 'metal', 'dark', 'band', or a pistol's 'brass'). A gear the file lacks draws its
   procedural shape, so nothing can go missing. Off with ?gear=0 (a quick before/after).
   A part carved with grooves (outline 2) is not wrapped in its own ink hull: the hull pushed out of a groove's walls
   would streak across its face. The gear's <id>~hull~1 mesh, its parts' shapes from before the carving, draws the
   outline for all of them. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import gearUrl from './gear.glb?url';
import prizesUrl from './gear-prizes.glb?url';   // (the long ladders' hilts, packs and stocks: tools/blender/gear/prizes.py)
import keepsUrl from './gear-keepsakes.glb?url';   // (what the stories leave behind: tools/blender/gear/keepsakes.py)

const GEAR = new Map();   // gear id -> [{ geo, mat, outline }]
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const GEAR_ON = { on: Q.get('gear') !== '0', count: 0 };

/* draw gear `id` into `parent` in the style S: roles maps a part's material name to a material (or a styles.js key);
   any other name is a styles.js key. False when the file has no such gear (the caller builds its procedural shape).
   `add` places each part (default S.add; an outfit passes its kit's add, model/index.js dress, so the outfit's own
   rules still apply to its gadgets). */
export function addGear(S, id, parent, roles = {}, add = S.add){
  const parts = GEAR_ON.on && GEAR.get(id);
  if (!parts) return false;
  const ink = S.outline();
  for (const p of parts){
    if (p.hull){ if (ink){ const h = new THREE.Mesh(p.geo, ink); h.castShadow = false; parent.add(h); } continue; }
    const m = add(p.geo, roles[p.mat] ?? p.mat, parent, [0, 0, 0], [0, 0, 0], p.outline ? {} : { outline: false });
    if (p.outline === 2 && m && ink) for (const c of [...m.children]) if (c.material === ink) m.remove(c);   // (the shell's hull draws it)
  }
  return true;
}
// gear `id`'s parts, for a kit that lays them its own way (enemies/mesh.js gearIn); null when the file has none
export const gearParts = (id) => GEAR_ON.on && GEAR.get(id) || null;
export const hasGear = (id) => GEAR_ON.on && GEAR.has(id);

/* the triangles worth keeping: a boolean cut leaves slivers (three points nearly in a line), and the crease pass
   (styles.js prep) gives a sliver no normal, which draws as a dark streak across the face it lies in. A sliver covers
   no area, so dropping it leaves no hole you can see. */
function solid(pos, index){
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), keep = [];
  for (let i = 0; i < index.count; i += 3){
    const i0 = index.getX(i), i1 = index.getX(i + 1), i2 = index.getX(i + 2);
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1).sub(a); c.fromBufferAttribute(pos, i2).sub(a);
    const area2 = b.clone().cross(c).length(), longest = Math.max(b.lengthSq(), c.lengthSq(), b.distanceToSquared(c));
    if (area2 > 1e-10 && area2 * area2 > longest * longest * 1e-6) keep.push(i0, i1, i2);   // (its height at least 0.1% of its longest side)
  }
  return keep;
}

async function load(){
  if (!GEAR_ON.on) return;
  await Promise.all([gearUrl, prizesUrl, keepsUrl].map(url => loadFile(url).catch(e => console.warn('a gear file did not load; its weapons draw their procedural shapes', url.slice(0, 80), e))));
  GEAR_ON.count = GEAR.size;
}
async function loadFile(url){
  const gltf = await new GLTFLoader().loadAsync(url);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const [id, mat, ol] = o.name.split('~');
    if (!mat) return;
    let g = new THREE.BufferGeometry(), pos = o.geometry.attributes.position;
    g.setAttribute('position', pos);
    g.setIndex(solid(pos, o.geometry.index));
    if (mat === 'hull') g = mergeVertices(g, 1e-4);   // (an ink hull: welded, so its normals smooth round the corners)
    g.computeVertexNormals();
    if (!GEAR.has(id)) GEAR.set(id, []);
    GEAR.get(id).push({ geo: g, mat, outline: +ol, hull: mat === 'hull' });
  });
}
await load();   // (top-level: heroes are built as their modules load, so the gear must be in first)
