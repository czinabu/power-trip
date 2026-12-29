// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
import * as THREE from 'three';

/* The static ink hull weld uses only position and (optional) the lens-fade
   prop id. Preserve Three's 1e-3 quantization, first-seen vertex order,
   exact positions and triangle order without allocating per-vertex arrays.
   Detached room baking may stop between batches; no scene state is touched. */
export function* staticHullSteps(geo, chunk=2048){
  const pos=geo.attributes.position, prop=geo.attributes.aProp,index=geo.index;
  const length=index?.count??pos.count, count=pos.count;
  const xyz=new Float32Array(count*3), ids=prop?new Float32Array(count):null;
  const indices=new Uint32Array(length), seen=new Map();
  let next=0;
  for(let i=0;i<length;i++){
    const j=index?index.getX(i):i,a=pos.getX(j),b=pos.getY(j),c=pos.getZ(j),p=prop?.getX(j);
    // Same signed truncation and half-tolerance bias as mergeVertices(1e-3).
    const key=~~(a*1000+.5)+','+~~(b*1000+.5)+','+~~(c*1000+.5)+(prop?','+~~(p*1000+.5):'');
    let v=seen.get(key);
    if(v===undefined){
      v=next++;seen.set(key,v);
      xyz[v*3]=a;xyz[v*3+1]=b;xyz[v*3+2]=c;if(ids)ids[v]=p;
    }
    indices[i]=v;
    if((i+1)%chunk===0)yield 'outlineWeld';
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(xyz.slice(0,next*3),3));
  if(ids)g.setAttribute('aProp',new THREE.BufferAttribute(ids.slice(0,next),1));
  // BufferGeometry.setIndex(array) uses UInt32 whenever an index >=65535.
  g.setIndex(new THREE.BufferAttribute(next>65535?indices:new Uint16Array(indices),1));
  g.computeVertexNormals();
  return g;
}
