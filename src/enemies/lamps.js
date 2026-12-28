// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TROOPS' LITTLE LIGHTS IN ONE DRAW — every enemy has a few small glowing boxes of its own (an eye, a chest light, the
// cell on its rifle), each with its own material because the game dims or recolours them one by one. In a crowd that was dozens
// of draws, each with a material change, for a few pixels. So for the length of a frame's draw the plain ones stand aside and
// one instanced box is drawn in all their places, sizes and colours, read off the lights themselves: whatever the game
// does to one (its colour, its place, hiding it, a dropped rifle) shows as before. One that isn't plain at the moment
// (fading out, another material) is left to draw itself.

import * as THREE from 'three';
import { enemies } from '../state.js';
import { scene, beforeDraw } from '../engine/renderer.js';

let room = 128, all = null;
function build(n){
  if (all){ scene.remove(all); all.dispose(); }
  room = n;
  all = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), all ? all.material : new THREE.MeshBasicMaterial({ toneMapped: false }), n);
  all.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  all.instanceMatrix.setUsage(THREE.DynamicDrawUsage); all.instanceColor.setUsage(THREE.DynamicDrawUsage);
  all.count = 0; all.frustumCulled = false; all.matrixAutoUpdate = false;
  all.userData.noBake = all.userData.noAO = all.userData.passThrough = true;
  scene.add(all);
}
build(room);

const found = new WeakMap();   // each enemy's boxes, looked for once
const lampsOf = (g) => {
  let L = found.get(g);
  if (!L){
    L = [];
    g.traverse(o => { if (o.isMesh && o.userData.live && o.geometry.type === 'BoxGeometry' && !o.children.length && !o.castShadow && !o.renderOrder && o.material.isMeshBasicMaterial) L.push(o); });
    found.set(g, L);
  }
  return L;
};
const plain = (m) => m.isMeshBasicMaterial && !m.transparent && m.toneMapped === false && m.fog && m.visible && !m.map && !m.vertexColors && m.side === THREE.FrontSide && m.depthTest && m.depthWrite;
// (a saber through one leaves it no longer a whole box, or gone with the piece: enemies/slice.js)
const whole = (o) => o.layers.mask !== 0 && o.geometry.type === 'BoxGeometry';
const seen = (o) => { for (; o; o = o.parent){ if (!o.visible) return false; if (o === scene) return true; } return false; };

const aside = [];
const back = () => { for (const o of aside) o.visible = true; aside.length = 0; };
beforeDraw.push(() => {
  for (const e of enemies) if (e.group) for (const o of lampsOf(e.group)) if (whole(o) && plain(o.material) && seen(o)) aside.push(o);
  if (aside.length > room) build(aside.length * 2);
  const M = all.instanceMatrix.array, C = all.instanceColor.array;
  for (let i = 0; i < aside.length; i++){
    const o = aside[i], p = o.geometry.parameters, e = o.matrixWorld.elements, c = o.material.color, k = i * 16;
    for (let j = 0; j < 4; j++){ M[k + j] = e[j] * p.width; M[k + 4 + j] = e[4 + j] * p.height; M[k + 8 + j] = e[8 + j] * p.depth; M[k + 12 + j] = e[12 + j]; }
    C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b;
    o.visible = false;
  }
  all.count = aside.length; all.instanceMatrix.needsUpdate = all.instanceColor.needsUpdate = true;
  return back;
});
