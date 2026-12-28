// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SEE-THROUGH SURFACE WITH TWO SIDES, DRAWN ONCE. three.js draws a transparent two-sided mesh twice, its back and then its
// front, and works out the material's shader program afresh for each of the two, every frame: in a battle with a front line's
// rings, smoke and beams that was fifty such look-ups and as many extra draws a frame. The two passes are only there so the
// far side is laid down before the near one. Where the order can't show, once is the same picture:
//   · light added to the picture (additive blending): a sum comes out the same in any order
//   · one flat, unlit colour that leaves no depth behind (a ring, a beam, a haze): laid over itself, either way round
// Anything else keeps its two passes, unless it asks (material.forceSinglePass = true, as in three.js).
// Imported before any material is made (engine/renderer.js).

import * as THREE from 'three';

Object.defineProperty(THREE.Material.prototype, 'forceSinglePass', {
  configurable: true,
  get(){ return this._onePass === true || this.blending === THREE.AdditiveBlending || (this.isMeshBasicMaterial === true && !this.depthWrite && !this.map && !this.vertexColors); },
  set(v){ this._onePass = v; },
});
