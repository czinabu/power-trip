// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SHAPES ON THE GRAPHICS CARD BEFORE THEY ARE SEEN. three.js hands a shape's numbers over the first time it is drawn. For a whole
// new person that is some 10 MB in the one frame they come into sight, on top of everything else that frame does. sendSlowly(o)
// hands them over a few lists at a time, by a draw of one triangle nobody sees: a generator (engine/slowly.js), stopped after each.
// Behind the loader it is run through in one go. Pictures go the same way: sendPicture and sendPictures, below.
//
// HOW MUCH IN ONE FRAME: no clock in the page sees what a list costs the card (on Caleb's PC about 1.1 ms a megabyte, and 0.04 ms
// a list however short), so a step that only watched the time gave it a whole person at once: 15 ms. Whoever steps one of
// these stops for the frame when cardFull(), too.
import * as THREE from 'three';
import { renderer, scene, beforeDraw, frameOnce, compileRest } from './renderer.js';
import { through } from './slowly.js';
import { shared } from '../state.js';

const MOST = 1e6, LIST = 36000;   // bytes a frame, about a millisecond of the card's · what a list counts for besides its own
let given = 0;   // (since the last picture was drawn)
export const cardFull = () => given > MOST;
// the lists the card has: those sent here, and whatever the game has drawn (the codex and the portraits draw with a card's memory of their own)
const there = new WeakSet(), take = list => { if (there.has(list)) return false; there.add(list); given += list.array.byteLength + LIST; return true; };
THREE.BufferAttribute.prototype.onUploadCallback = THREE.InterleavedBuffer.prototype.onUploadCallback = function(){ if (frameOnce.on) take(this); };

const room = new THREE.Scene(), eye = new THREE.Camera(), corner = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), black = new THREE.MeshBasicMaterial({ color: 0, fog: false });
room.matrixWorldAutoUpdate = false;
const SMALL = 200000, NONE = {};   // (bytes: a step hands over this much, or as many lists as there are sheets)
const sheets = Array.from({ length: 8 }, () => {   // (their shapes are kept for good and the lists in them swapped: letting go of a shape lets go of its lists)
  const o = new THREE.Mesh(new THREE.BufferGeometry(), black); o.geometry.setDrawRange(0, 3); o.geometry.boundingSphere = new THREE.Sphere(); o.frustumCulled = false; room.add(o); return o;   // (a sphere: three.js would measure one, off whatever list came first)
});
// lists: [the list, the order of its corners or null]
function hand(lists){
  sheets.forEach((o, i) => { const l = lists[i]; o.visible = !!l; if (l){ o.geometry.attributes = { position: l[0] }; o.geometry.index = l[1]; } });
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(corner);
  try { renderer.render(room, eye); } finally { renderer.setRenderTarget(was); for (const { geometry } of sheets){ geometry.attributes = NONE; geometry.index = null; } }
}
/* ONE SHAPE IN SEVERAL LOTS (the tiles of a field of grass, the ferns of a forest): three.js writes down where a shape's lists lie once for each shape, and the
   places of an InstancedMesh with them, so lots that share one shape each wrote it all down afresh at every draw. Each gets a twin: the same lists, on
   the card once, and a record of its own */
export function twin(geo){
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const t = new THREE.BufferGeometry(); Object.assign(t.attributes, geo.attributes); t.index = geo.index; t.groups = geo.groups; t.boundingBox = geo.boundingBox; t.boundingSphere = geo.boundingSphere;
  return t;
}
/* the program they are drawn with, waited for behind the loader (engine/prewarm.js): the first person met used to wait for it */
export function readySend(){ hand([[new THREE.BufferAttribute(new Float32Array(9), 3), null]]); }

export function shapesOf(root, into = new Set()){
  const look = (o) => { if (!o.visible && o !== root) return; if (o.isMesh && !o.isInstancedMesh && o.layers.mask & 1 && o.geometry.attributes.position) into.add(o.geometry); for (const c of o.children) look(c); };
  look(root); return into;
}
// of: whoever or whatever it is, or its shapes
export function* sendSlowly(of){
  let lists = [], n = 0;
  for (const g of of instanceof Set ? of : shapesOf(of)){
    const at = g.attributes.position;
    for (const [list, index] of [...Object.values(g.attributes).map(a => [a, null]), ...(g.index ? [[at, g.index]] : [])]){
      const key = index || list.data || list; if (key.count < 3 || !take(key)) continue;   // (data: several lists woven into one)
      lists.push([list, index]); n += key.array.byteLength;
      if (n > SMALL || lists.length === sheets.length){ hand(lists); lists = []; n = 0; yield; }
    }
  }
  if (lists.length) hand(lists);
}

const STRIP = 128;   // (rows of a painted picture that go over at a time: about 1 ms for one 2048 dots wide)
/* A PAINTED PICTURE, from the paper it was drawn on (engine/paper.js), a strip at a time. A generator; returns the texture. */
export function* sendPicture(c){
  const { width: w, height: h } = c.canvas, tex = new THREE.FramebufferTexture(w, h), at = new THREE.Vector2();   // (three's one kind of texture that starts out empty)
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
  for (let y = 0; y < h; y += STRIP){
    const n = Math.min(STRIP, h - y); tex.generateMipmaps = y + n === h;   // (its smaller sizes are made once, from the whole)
    renderer.copyTextureToTexture(at.set(0, h - y - n), new THREE.DataTexture(c.getImageData(0, y, w, n).data, w, n), tex); given += w * n * 4;
    yield;
  }
  return tex;
}
/* THE PICTURES THAT THINGS WEAR (signs, tiles), one at a time, before they are seen. A generator. */
export function* sendPictures(root){
  const looks = new Set(), worn = new Set();
  root.traverse(o => { if (Array.isArray(o.material)) o.material.forEach(m => looks.add(m)); else if (o.material) looks.add(o.material); });
  for (const m of looks) for (const v of Object.values(m)) if (v && v.isTexture && v.version && v.image && v.image.complete !== false && !v.isRenderTargetTexture) worn.add(v);
  for (const t of worn) if (renderer.properties.get(t).__version !== t.version){ renderer.initTexture(t); given += (t.image.width * t.image.height || 0) * 4; yield; }
}
/* THE FIRST PICTURE OF A PLACE is drawn under something: the loading screen, or the last place's picture (world/doorway.js). Whatever stands
   there goes over just before it, seen from where the hero lands or not, and its programs are asked for together (one at a time at the first
   draw the load took longer, and left out of that draw, engine/links.js, they came in late) */
let drawn = null;   // the arena there has been a picture of
export const unseen = () => drawn !== shared.arenaGroup;
export function newPlace(){ drawn = null; }   // (the same arena, but elsewhere in it: a waystone. ui/loading.js)
beforeDraw.push(() => {
  given = 0; if (!unseen()) return;
  drawn = shared.arenaGroup;
  try { compileRest(); through(sendSlowly(scene)); through(sendPictures(scene)); } catch(e){ console.warn('send', e); }
});
