import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {staticHullSteps} from '../../src/world/ink-hull.js';

function reference(g) {
  const c=new THREE.BufferGeometry();
  c.setAttribute('position',g.attributes.position);
  if(g.attributes.aProp)c.setAttribute('aProp',g.attributes.aProp);
  if(g.index)c.setIndex(g.index);
  const h=mergeVertices(c,1e-3);h.computeVertexNormals();return h;
}
let checks=0;
for(const indexed of [true,false])for(const prop of [true,false])for(const repeats of [1,100,2500,8500]){
  const geos=[];
  for(let i=0;i<repeats;i++){
    const g=new THREE.BoxGeometry(1,2,3,1,1,1).translate((i%23)*.001,-i%41*.05,i*.25);
    if(prop)g.setAttribute('aProp',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i%19-2),1));
    geos.push(indexed?g:g.toNonIndexed());
  }
  const g=mergeGeometries(geos),start=performance.now(),a=reference(g),base=performance.now()-start;
  const it=staticHullSteps(g),t=performance.now();let r,steps=0,max=0;do{const ts=performance.now();r=it.next();max=Math.max(max,performance.now()-ts);steps++;}while(!r.done);
  const b=r.value,candidate=performance.now()-t;
  assert.equal(b.index.array.constructor,a.index.array.constructor);checks++;
  assert.deepEqual(b.index.array,a.index.array);checks++;
  for(const k of Object.keys(a.attributes)){assert.deepEqual(b.attributes[k].array,a.attributes[k].array);checks++;}
  console.log({indexed,prop,repeats,checks,base:+base.toFixed(2),candidate:+candidate.toFixed(2),steps,max:+max.toFixed(2)});
}
console.log('Exact weld parity checks:',checks);
