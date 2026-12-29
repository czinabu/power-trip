// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Permanent temple shell & connector geometry, independent of each wing's
// heavy authored detail. No room builder global state is held across a yield.
import * as THREE from 'three';
import { shared,solids } from '../../state.js';
import { HUBS,SIDE_OUT } from '../../data/hub.js';
import { themeFor } from '../../data/worlds.js';
import { TEMPLE_LAYOUT,TEMPLE_PASSAGES } from '../../data/temple-layout.js';
import { templeShellSpecs,roomDoors,roomFloorBounds,passageId,PASSAGE_HEAD } from '../../data/temple-shell-layout.js';
import { solidsChanged } from '../collision.js';
import { registerProp,liveProp } from '../camblock.js';
export {roomDoors};
const theme=wing=>themeFor(HUBS.temple.wings[wing].level)||{pal:{}};
const stone=(c,e=.055)=>new THREE.MeshStandardMaterial({color:c,roughness:.94,metalness:.025,emissive:c,emissiveIntensity:e});
const panel=(col=0x90c3e0)=>new THREE.MeshStandardMaterial({color:col,roughness:.35,metalness:.12,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide,emissive:col,emissiveIntensity:.07});
const group=(root,name)=>{const g=new THREE.Group();g.name=name;g.userData.noBake=true;g.userData.passThrough=true;root.add(g);return g;};
function mesh(g,geo,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.userData.passThrough=true;m.userData.noBake=true;m.receiveShadow=true;m.castShadow=false;g.add(m);return m;}
function solidPicture(g,c,mat){const y0=c.y0||0;return mesh(g,new THREE.BoxGeometry(c.hx*2,c.h-y0,c.hz*2),mat,c.x,(c.h+y0)/2,c.z);}
function roomFloor(root,S,T){const {x0,x1,z0,z1}=roomFloorBounds(S.wing,S.R,S.faces);
 // A permanent floor below the active wing's own painted floor. It also
 // covers the original Landing terrace corners, where two ledges meet.
 return mesh(root,new THREE.BoxGeometry(x1-x0,.2,z1-z0),stone(T.pal.wall??T.pal.stone??0xc4b7a0),(x0+x1)/2,-.135,(z0+z1)/2);
}
function roomJambs(root,S,T){const {R,faces,form,doors,wing}=S,p=T.pal,ivory=stone(p.stone??0xd6cfbe),gold=stone(p.trim??0xc8a660),dark=stone(p.wall??p.stoneD??0xa89f8c);
 // Fit the original large central arch to the connector's exact common width.
 // No piece lies inside the clear aperture below the ceiling.
 for(const [side,D] of Object.entries(doors)){
  const [dx,dz]=SIDE_OUT[side],thick=wing==='landing'&&side==='n'?3:2,inner=faces[side],face=inner+thick/2,width=(form.aperture*.5)-D.half;
  const size=(a,h,b)=>new THREE.BoxGeometry(dx?b:a,h,dz?b:a),at=(along,y,depth,geo,mat)=>mesh(root,geo,mat,R.x+dx*depth+dz*along,y,R.z+dz*depth+dx*along);
  if(width>.016)for(const s of [-1,1]){const a=s*(D.half+width/2);at(a,form.doorH/2,face,size(width,form.doorH,thick),ivory);}
  if(form.doorH>PASSAGE_HEAD+.02)at(0,(form.doorH+PASSAGE_HEAD)/2,face,size(D.half*2,form.doorH-PASSAGE_HEAD,thick),dark);
  at(0,PASSAGE_HEAD+.18,face,size(D.half*2+.12,.24,thick+.08),gold);
 }
 // Arcade windows traditionally overlooked the exterior and could never be
 // crossed (the old arena clamp did that). In the composite map their real
 // boundary is shown as a lightly glazed screen within each exact arch bay.
 if(form.arcades.length){const h=R.half+3,bay=form.bay,pil=[];for(let a=bay/2;a<h-1;a+=bay)pil.push(a,-a);pil.sort((a,b)=>a-b);const glass=panel(p.kyber??0x90c3e0);
  for(const side of form.arcades){const [dx,dz]=SIDE_OUT[side];for(let i=1;i<pil.length;i++){const a=pil[i-1],b=pil[i],c=(a+b)/2,w=b-a-1.8;if(Math.abs(c)<.1||w<2)continue;const hi=Math.min(13.1,form.arcadeTop),H=hi-1.1;if(H<=.1)continue;
    const m=mesh(root,new THREE.PlaneGeometry(w*.8,H),glass,R.x+dx*(h-.015)+dz*c,1.1+H/2,R.z+dz*(h-.015)+dx*c,0,dx?Math.PI/2:0);m.userData.noLens=true;
  }}
 }
 // Landing is intentionally open to the mountains. Its actual balcony
 // balustrade and a translucent safety field denote the former world edge.
 if(wing==='landing')for(const side of ['s','e','w']){const [dx,dz]=SIDE_OUT[side],d=faces[side],span=dx?faces.n+faces.s:faces.e+faces.w,across=dx?(faces.s-faces.n)/2:0;
   mesh(root,new THREE.PlaneGeometry(span,12),panel(p.kyber??0x90c3e0),R.x+dx*d+dz*across,7.1,R.z+dz*d+dx*across,0,dx?Math.PI/2:0).userData.noLens=true;
   // A continuous low stone rail fills corner gaps in the old picture.
   mesh(root,new THREE.BoxGeometry(dx?.6:span+.6,1.15,dz?.6:span+.6),ivory,R.x+dx*d+dz*across,.575,R.z+dz*d+dx*across);
   mesh(root,new THREE.BoxGeometry(dx?.7:span+.7,.16,dz?.7:span+.7),gold,R.x+dx*d+dz*across,1.22,R.z+dz*d+dx*across);
 }
}
function buildRoom(root,S,T){const {wing,form,walls,R,faces}=S,p=T.pal,coarse=group(root,'Temple shell: '+wing),permanent=group(root,'Temple thresholds: '+wing),base=group(root,'Temple floor: '+wing);
 roomFloor(base,S,T);roomJambs(permanent,S,T);
 const wall=stone(wing==='forge'?(p.rockD??0x292735):(p.wall??p.stoneD??0xa89f8c)),stoneD=stone(wing==='forge'?(p.rock??0x46445a):(p.stone??0xd6cfbe));
 for(const c of walls){if(wing==='landing'&&c.side!=='n')continue;const m=solidPicture(coarse,c,wall);m.userData.templePhysical=true;
   // The forge's real rock boundary remains when detailed cave art is present,
   // so the shape its collision holds is never an empty/invisible cave floor.
   if(wing==='forge'&&!c.openingBand){const long=c.hx>c.hz,span=(long?c.hx:c.hz)*2,steps=Math.max(1,Math.floor(span/8));for(let i=0;i<steps;i++){const u=(i+.5)/steps*span-span/2,H=3.1+(i%3)*.5;const lob=mesh(coarse,new THREE.DodecahedronGeometry(1,0).scale(long?span/steps*.46:.63,H,long?.63:span/steps*.46),stoneD,c.x+(long?u:0),H*.7,c.z+(long?0:u));lob.userData.noLens=true;}}
 }
 // A cheap ceiling silhouette over inactive interiors, invisible when their
 // actual roof and coffers are present. Landing deliberately has no roof.
 if(wing!=='landing'&&wing!=='forge')mesh(coarse,new THREE.BoxGeometry(faces.e+faces.w,0.8,faces.n+faces.s),stoneD,R.x,form.height+.3,R.z);
 solids.push(...walls);return {...S,theme:T,coarse,permanent,base,ready:false,records:walls};
}
function buildPassage(root,S,rooms,decorate){const p=S.pass,T0=rooms[p.a].theme,T1=rooms[p.b].theme,rootG=group(root,'Temple gallery: '+S.id);rootG.position.set(S.x,0,S.z);rootG.rotation.y=S.yaw;const len=S.len,h=p.half,pa=T0.pal,pb=T1.pal;
 const face=(w,pal)=>stone(w==='forge'?(pal.rock??0x46445a):(pal.stone??0xd6cfbe)), lower=(w,pal)=>stone(w==='forge'?(pal.rockD??0x2a2a34):(pal.wall??0xa89f8c));
 const a=face(p.a,pa),b=face(p.b,pb),floorA=lower(p.a,pa),floorB=lower(p.b,pb);
 for(const [k,mat,lower] of [[-1,a,floorA],[1,b,floorB]]){
   const x=k*(len/4+.02),L=len/2+.04;
   mesh(rootG,new THREE.BoxGeometry(L,.26,h*2+2.6),lower,x,-.13,0);
   for(const s of [-1,1])mesh(rootG,new THREE.BoxGeometry(L,10.5,1.3),mat,x,5.25,s*(h+.65)).userData.templePhysical=true;
   mesh(rootG,new THREE.BoxGeometry(L,.8,h*2+2.6),mat,x,PASSAGE_HEAD+.4,0).userData.templePhysical=true;
 }
 if(typeof decorate==='function')decorate(rootG,p,T0,T1);
 solids.push(...S.records);
 const gates={};
 for(const [w,c] of Object.entries(S.gates)){const G=group(root,'Preparing '+w+' • '+S.id),mat=stone(rooms[w].theme.pal.wall??0xa89f8c),trim=stone(rooms[w].theme.pal.trim??0xc8a660),axis=p.axis;
   const leaf=solidPicture(G,c,mat),t=p.half*2;
   for(const y of [1.25,4.1,7.35])mesh(G,new THREE.BoxGeometry(axis==='x'?.39:t-.16,.17,axis==='x'?t-.16:.39),trim,c.x,y,c.z);
   // Both visible leaf and physical collider use the same thickness/height.
   // A room's scheduler may open this endpoint once real detail is ready.
   solids.push(c);gates[w]={group:G,leaf,record:c,open:false};
 }
 return {...S,group:rootG,gates};
}
export function buildTempleShell(root,layout=TEMPLE_LAYOUT,passages=TEMPLE_PASSAGES,decorate=null){const spec=templeShellSpecs(layout,passages),rooms={};for(const S of Object.values(spec.rooms))rooms[S.wing]=buildRoom(root,S,theme(S.wing));const links=Object.fromEntries(spec.passages.map(S=>[S.id,buildPassage(root,S,rooms,decorate)]));
 root.updateMatrixWorld(true);
 // Camera sees the real structural corridors/faces even while decorative
 // rooms are replaced. Dynamic gate camera bounds disappear on open.
 for(const R of Object.values(rooms))R.coarse.traverse(o=>{if(o.userData.templePhysical)registerProp(o);});
 for(const P of Object.values(links)){P.group.traverse(o=>{if(o.userData.templePhysical)registerProp(o);});for(const G of Object.values(P.gates))liveProp(G.group,[G.record]);}
 solidsChanged();return {root,rooms,passages:links};
}
export function setRoomShellDetailed(S,wing,ready){const R=S?.rooms[wing];if(!R)return false;R.ready=!!ready;R.coarse.visible=wing==='forge'||!ready;return true;}
export function setPassageGate(S,pass,wing,open){const id=typeof pass==='string'?pass:passageId(pass),G=S?.passages[id]?.gates[wing];if(!G)return false;open=!!open;if(G.open===open)return true;
 G.open=open;G.group.visible=!open;
 const at=solids.indexOf(G.record);if(open&&at>=0)solids.splice(at,1);else if(!open&&at<0)solids.push(G.record);solidsChanged();return true;
}
