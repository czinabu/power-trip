// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SHAPES ON THE GRAPHICS CARD BEFORE THEY ARE SEEN. three.js hands a shape's numbers over the first time it is drawn. For a whole
// new person that is some 10 MB in the one frame they come into sight, on top of everything else that frame does. sendSlowly(o)
// hands them over a list at a time, by a draw of one triangle nobody sees: a generator (engine/slowly.js), stopped after each.
// Pictures go the same way: sendPicture and sendPictures, below.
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

const STRIP = 128;   // (rows of a painted picture that go over at a time: about 1 ms for one 2048 dots wide)
/* A PAINTED PICTURE, from the paper it was drawn on (engine/paper.js), a strip at a time. A generator; returns the texture. */
export function* sendPicture(c){
  const { width: w, height: h } = c.canvas, tex = new THREE.FramebufferTexture(w, h), at = new THREE.Vector2();   // (three's one kind of texture that starts out empty)
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
  for (let y = 0; y < h; y += STRIP){
    const n = Math.min(STRIP, h - y); tex.generateMipmaps = y + n === h;   // (its smaller sizes are made once, from the whole)
    renderer.copyTextureToTexture(at.set(0, h - y - n), new THREE.DataTexture(c.getImageData(0, y, w, n).data, w, n), tex);
    yield;
  }
  return tex;
}
/* THE PICTURES THAT THINGS WEAR (signs, tiles), one at a time, before they are seen. A generator. */
export function* sendPictures(root){
  const looks = new Set(), worn = new Set();
  root.traverse(o => { if (Array.isArray(o.material)) o.material.forEach(m => looks.add(m)); else if (o.material) looks.add(o.material); });
  for (const m of looks) for (const v of Object.values(m)) if (v && v.isTexture && v.version && v.image && v.image.complete !== false && !v.isRenderTargetTexture) worn.add(v);
  for (const t of worn) if (renderer.properties.get(t).__version !== t.version){ renderer.initTexture(t); yield; }
}
