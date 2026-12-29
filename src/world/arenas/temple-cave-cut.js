// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The authored forge's enclosing rock dome protrudes ~16m beyond its local
// arch. Cut the real low tunnel slots, rather than putting daylight pictures
// through the cave. Unlinked caves retain the original dome and decoration.
import * as THREE from 'three';
const HALL_SLOT=6.4,LOW=12;
export function linkedRockConflict(x,z,reach,H,doors){return !!(doors?.includes('n')&&z<-(H-5)&&Math.abs(x)<HALL_SLOT+reach||doors?.includes('w')&&x<-(H-5)&&Math.abs(z)<HALL_SLOT+reach);}
export function forgeDomeGeometry(H,doors){
 if(!doors?.length)return new THREE.SphereGeometry(H*1.7,24,12,0,Math.PI*2,0,Math.PI/2);
 const base=new THREE.SphereGeometry(H*1.7,64,24,0,Math.PI*2,0,Math.PI/2),g=base.toNonIndexed();base.dispose();
 const pos=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,P=[],A=[],V=[];
 for(let i=0;i<pos.count;i+=3){let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,y=Infinity;
  for(let j=i;j<i+3;j++){const x=pos.getX(j),z=pos.getZ(j);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);y=Math.min(y,pos.getY(j)*.62-1);}
  const north=doors.includes('n')&&minZ<-(H+1)&&minX<HALL_SLOT&&maxX>-HALL_SLOT,west=doors.includes('w')&&minX<-(H+1)&&minZ<HALL_SLOT&&maxZ>-HALL_SLOT;
  if(y<LOW&&(north||west))continue;
  for(let j=i;j<i+3;j++){P.push(pos.getX(j),pos.getY(j),pos.getZ(j));A.push(N.getX(j),N.getY(j),N.getZ(j));V.push(U.getX(j),U.getY(j));}
 }
 g.dispose();const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(P,3));out.setAttribute('normal',new THREE.Float32BufferAttribute(A,3));out.setAttribute('uv',new THREE.Float32BufferAttribute(V,2));out.computeBoundingSphere();return out;
}
