// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW BIG A POSED BODY IS, IN NO TIME. To know if a skinned body is in view three.js poses every one of its corners once,
// the first time it is looked at: 5 to 30 ms a body, and a wave that comes in together paid for all of them in one frame.
// Here each bone's own part of the body is boxed once per shape (a cheap pass, shared by everyone who wears it), and a body
// is measured by its bones' boxes, posed. A corner pulled by several bones lies between where each would put it, so nothing
// of the body can be outside: the ball is a little roomier than three.js's own, never too small.

import * as THREE from 'three';

const boxes = new WeakMap();   // a shape → [bone, x0, y0, z0, x1, y1, z1, ...]
function bonesOf(geo){
  const P = geo.attributes.position, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight;
  let B = boxes.get(geo);
  if (B && B.of === P && B.v === P.version) return B;
  const by = [];
  for (let i = 0, n = P.count; i < n; i++){
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    for (let k = 0; k < 4; k++){
      if (!W.getComponent(i, k)) continue;
      const j = J.getComponent(i, k), b = by[j];
      if (!b){ by[j] = [x, y, z, x, y, z]; continue; }
      if (x < b[0]) b[0] = x; else if (x > b[3]) b[3] = x;
      if (y < b[1]) b[1] = y; else if (y > b[4]) b[4] = y;
      if (z < b[2]) b[2] = z; else if (z > b[5]) b[5] = z;
    }
  }
  B = { of: P, v: P.version, by: [] };
  by.forEach((b, j) => { if (b) B.by.push([j, b]); });
  boxes.set(geo, B);
  return B;
}

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _box = new THREE.Box3(), pts = [];
const whole = THREE.SkinnedMesh.prototype.computeBoundingSphere;
THREE.SkinnedMesh.prototype.computeBoundingSphere = function(){
  const geo = this.geometry, S = this.skeleton;
  if (!S || !geo.attributes.skinIndex || !geo.attributes.skinWeight || geo.morphAttributes.position) return whole.call(this);
  const { by } = bonesOf(geo);
  let n = 0;
  _box.makeEmpty();
  for (const [j, b] of by){
    if (!S.bones[j]) return whole.call(this);
    _m.multiplyMatrices(S.bones[j].matrixWorld, S.boneInverses[j]).multiply(this.bindMatrix).premultiply(this.bindMatrixInverse);
    for (let c = 0; c < 8; c++){
      const p = pts[n] || (pts[n] = new THREE.Vector3()); n++;
      p.set(b[c & 1 ? 3 : 0], b[c & 2 ? 4 : 1], b[c & 4 ? 5 : 2]).applyMatrix4(_m); _box.expandByPoint(p);
    }
  }
  if (!n) return whole.call(this);
  if (this.boundingSphere === null) this.boundingSphere = new THREE.Sphere();
  const C = _box.getCenter(this.boundingSphere.center); let r = 0;
  for (let i = 0; i < n; i++) r = Math.max(r, _v.subVectors(pts[i], C).lengthSq());
  this.boundingSphere.radius = Math.sqrt(r);
};
