// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CPU-only physical layout/cave opening regression. Actual walking, camera,
// room lifecycle and real station interaction are separate browser gates.
import * as THREE from 'three';
import { templeShellSpecs,roomDoors,roomFloorBounds,PASSAGE_HEAD } from '../../src/data/temple-shell-layout.js';
import { forgeDomeGeometry } from '../../src/world/arenas/temple-cave-cut.js';
const S=templeShellSpecs(),hits=(c,x,y,z,r=0)=>y<c.h&&y>=(c.y0||0)&&Math.abs(x-c.x)<c.hx+r&&Math.abs(z-c.z)<c.hz+r;
let cases=0,fail=[];const check=(ok,label)=>{cases++;if(!ok)fail.push(label);};
check(Object.keys(S.rooms).length===7,'seven rooms');check(S.passages.length===8,'eight physical connections');
for(const P of S.passages){const p=P.pass,a=S.rooms[p.a],b=S.rooms[p.b],point=(t,v)=>p.axis==='x'?[t,p.along+v]:[p.along+v,t];
 for(const [R,t] of [[a,p.lo],[b,p.hi]]){const floor=roomFloorBounds(R.wing,R.R,R.faces);for(const v of [-p.half+.01,0,p.half-.01]){const [x,z]=point(t,v);check(x>=floor.x0&&x<=floor.x1&&z>=floor.z0&&z<=floor.z1,P.id+' permanent floor seam '+R.wing);}}
 check(P.len>0,P.id+' positive length');check(p.half>=2.6,P.id+' clear width');
 const A=roomDoors(p.a)[p.axis==='x'?'e':'s'],B=roomDoors(p.b)[p.axis==='x'?'w':'n'];check(A.half===p.half&&B.half===p.half,P.id+' matching apertures');
 for(let t=p.lo-2;t<=p.hi+2;t+=.3)for(const v of [-p.half+.58,0,p.half-.58])for(const y of [.1,1.8,6.6]){const [x,z]=point(t,v);check(![...P.records,...a.walls,...b.walls].some(c=>hits(c,x,y,z,.55)),`${P.id} open capsule ${t},${v},${y}`);}
 for(const v of [-p.half-.25,p.half+.25]){const [x,z]=point(P.mid,v);check(P.records.some(c=>hits(c,x,1,z)),`${P.id} side containment`);}
 {const [x,z]=point(P.mid,0);check(P.records.some(c=>hits(c,x,PASSAGE_HEAD+.2,z)),`${P.id} roof`);}
 for(const c of Object.values(P.gates))for(const y of [.1,1.8,8.2])check(hits(c,c.x,y,c.z),P.id+' gate physical');
}
for(const R of Object.values(S.rooms))for(const c of R.walls)check([c.x,c.z,c.hx,c.hz,c.h].every(Number.isFinite)&&c.h>(c.y0||0),R.wing+' finite wall');
const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
for(const doors of [['n','w'],[]]){const g=forgeDomeGeometry(28,doors),m=new THREE.Mesh(g,mat);m.scale.y=.62;m.position.y=-1;m.updateMatrixWorld(true);
 for(const side of ['n','w','e','s'])for(const y of [1,2.2,5.8,8.3])for(const v of [-2.6,-1.3,0,1.3,2.6]){const N=side==='n'||side==='s',sign=side==='n'||side==='w'?-1:1,at=N?[v,y,sign*60]:[sign*60,y,v],dir=N?[0,0,-sign]:[-sign,0,0],ray=new THREE.Raycaster(new THREE.Vector3(...at),new THREE.Vector3(...dir),0,31);
  check((ray.intersectObject(m).length>0)===!doors.includes(side),`forge ${doors.join(',')} ${side} ${y},${v}`);}
 g.dispose();}
mat.dispose();
console.log(JSON.stringify({cases,failed:fail.length,rooms:Object.keys(S.rooms).length,passages:S.passages.length,walls:Object.values(S.rooms).reduce((n,r)=>n+r.walls.length,0),corridorSolids:S.passages.reduce((n,p)=>n+p.records.length,0),readinessGates:S.passages.length*2,fail:fail.slice(0,20)},null,2));if(fail.length)process.exit(1);
