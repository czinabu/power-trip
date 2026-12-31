// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SHAPES ON THE GRAPHICS CARD BEFORE THEY ARE SEEN. three.js hands a shape's numbers over the first time it is drawn. For a whole
// new person that is some 10 MB in the one frame they come into sight, on top of everything else that frame does. sendSlowly(o)
// hands them over a list at a time, by a draw of one triangle nobody sees: a generator (engine/slowly.js), stopped after each.
import * as THREE from 'three';
import { renderer } from './renderer.js';

const room = new THREE.Scene(), eye = new THREE.Camera(), corner = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
const shape = new THREE.BufferGeometry(); shape.setDrawRange(0, 3);   // (one shape for good, its lists swapped: letting go of a shape lets go of its lists)
const sheet = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: 0, fog: false })); sheet.frustumCulled = false; room.add(sheet);
room.matrixWorldAutoUpdate = false;
const sent = new WeakSet(), SMALL = 200000;   // (bytes: less than this goes with whatever is next)

function hand(list, index){
  shape.attributes = { position: list }; shape.index = index;
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(corner);
  try { renderer.render(room, eye); } finally { renderer.setRenderTarget(was); shape.index = null; }
}
export function* sendSlowly(root){
  const shapes = new Set(), look = (o) => { if (!o.visible && o !== root) return; if (o.isMesh && !o.isInstancedMesh && o.layers.mask & 1 && o.geometry.attributes.position) shapes.add(o.geometry); for (const c of o.children) look(c); };
  look(root); let n = 0;
  for (const g of shapes){
    const at = g.attributes.position;
    for (const [list, index] of [...Object.values(g.attributes).map(a => [a, null]), ...(g.index ? [[at, g.index]] : [])]){
      const key = index || list; if (sent.has(key) || key.count < 3 || !key.array) continue;   // (what lies woven into one list is sent at its first draw, as ever)
      sent.add(key); hand(list, index);
      if ((n += key.array.byteLength) > SMALL){ n = 0; yield; }
    }
  }
}
