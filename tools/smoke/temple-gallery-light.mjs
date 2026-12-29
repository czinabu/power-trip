// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CPU-only test of decorative lighting contract; browser stills exercise shader compilation.
import * as THREE from 'three';
import {HUBS} from '../../src/data/hub.js';
import {themeFor} from '../../src/data/worlds.js';
import {TEMPLE_PASSAGES} from '../../src/data/temple-layout.js';
import {decorateTemplePassage} from '../../src/world/arenas/temple-passage-look.js';
const theme=w=>themeFor(HUBS.temple.wings[w].level);
let checks=0,triangles=0,bytes=0,meshes=0,failed=0;
const check=(ok,label)=>{checks++;if(!ok){failed++;if(failed<15)console.error(label);}};
for(const p of TEMPLE_PASSAGES){
 const g=new THREE.Group(),L=p.hi-p.lo,h=p.half,label=p.a+':'+p.b;
 const stats=decorateTemplePassage(g,p,theme(p.a),theme(p.b));
 check(g.children.length===2&&stats.batches===2,label+' two batches');
 let t=0,roof=[],wall=[];
 for(const m of g.children){
  meshes++;
  check(m.isMesh&&!m.castShadow&&m.receiveShadow&&m.material.vertexColors,label+' meshes only');
  check(m.userData.noBake&&m.userData.passThrough&&m.userData.noLens&&m.userData.noOutline,label+' no new collision/shadow/ink');
  for(const k of ['map','normalMap','emissiveMap','lightMap','aoMap'])check(!m.material[k],label+' texture free '+k);
  const geo=m.geometry,fill=geo.getAttribute('aGalleryFill'),pos=geo.getAttribute('position'),norm=geo.getAttribute('normal'),index=geo.index;
  t+=index.count/3;bytes+=index.array.byteLength;
  for(const a of Object.values(geo.attributes))bytes+=a.array.byteLength;
  check(fill.count===pos.count,label+' fill count');
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nx=norm.getX(i),ny=norm.getY(i),nz=norm.getZ(i),f=fill.getX(i);
   check([x,y,z,nx,ny,nz,f].every(Number.isFinite)&&f>=0&&f<=.8,label+' finite bounded fill');
   // No trough, trim or light can encroach into the open capsule. All
   // decoration is flush on the floor, walls, ceiling or outside the jamb.
   check(y<=.02001||y>=8.48||Math.abs(z)>=h-.016||Math.abs(x)>=L/2-.002,label+' clear interior');
   if(ny<-.5)roof.push(f);
   if(nz!==0&&y>1&&y<7)wall.push(f);
  }
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<index.count;i+=3){
   const j=index.getX(i),k=index.getX(i+1),l=index.getX(i+2);
   a.fromBufferAttribute(pos,j);b.fromBufferAttribute(pos,k).sub(a);c.fromBufferAttribute(pos,l).sub(a);n.fromBufferAttribute(norm,j);
   check(b.cross(c).dot(n)>1e-8,label+' nondegenerate inward triangle');
  }
  geo.dispose();m.material.dispose();
 }
 check(t===stats.triangles,label+' triangle count');
 check(Math.min(...roof)>.30&&Math.max(...roof)-Math.min(...roof)>.01,label+' readable coffer variation');
 check(Math.min(...wall)>=.18&&Math.max(...wall)-Math.min(...wall)>.08,label+' broad wall light variation');
 triangles+=t;
}
check(meshes===16,'all eight links exactly two draw-ready meshes');
check(triangles<13000,'all gallery inlays remain low triangle budget');
console.log(JSON.stringify({checks,failed,meshes,triangles,bytes},null,2));
if(failed)process.exit(1);
