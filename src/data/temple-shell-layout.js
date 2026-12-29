// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Permanent, pure-data physical contract for the linked Hidden Temple. World
// origins are the approved layout; only the room art may be streamed/replaced.
import { TEMPLE_LAYOUT,TEMPLE_PASSAGES } from './temple-layout.js';
const SIDES={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]};
export const PASSAGE_HEAD=8.5;
export const ROOM_FORM=Object.freeze({hall:{height:44,aperture:9.6,doorH:14,bay:12,arcades:['e','w'],arcadeTop:28},training:{height:28,aperture:6.6,doorH:10,bay:9,arcades:['n','s'],arcadeTop:20},council:{height:32,aperture:6.6,doorH:12,bay:9,arcades:['e','w'],arcadeTop:24},archives:{height:32,aperture:5.6,doorH:10,bay:8,arcades:[]},trophies:{height:28,aperture:5.6,doorH:10,bay:8,arcades:['n'],arcadeTop:20},forge:{height:22,aperture:10,doorH:13.6,arcades:[]},landing:{height:22,aperture:9,doorH:13,arcades:[]}});
export const passageId=p=>p.a+':'+p.b;
export function roomDoors(wing,passages=TEMPLE_PASSAGES){const out={};for(const p of passages){if(p.a!==wing&&p.b!==wing)continue;const plus=p.a===wing,side=p.axis==='x'?(plus?'e':'w'):(plus?'s':'n');out[side]={side,half:p.half,passage:p,plus,face:plus?p.lo:p.hi};}return out;}
export function roomFaces(wing,R){const f=R.half+3;if(wing==='landing')return {n:R.half,s:R.half+8.6,e:R.half+8.6,w:R.half+8.6};return {n:f,s:f,e:f,w:f};}
// The permanent floor includes the threshold overlap at Landing's thick
// north doorway. Its connector endpoint is centered in that slab.
export function roomFloorBounds(wing,R,faces=roomFaces(wing,R)){return {x0:R.x-faces.w-.04,x1:R.x+faces.e+.04,z0:R.z-faces.n-(wing==='landing'?3:0)-.04,z1:R.z+faces.s+.04};}
const box=(x,z,hx,hz,h,y0=0,more={})=>({x,z,hx,hz,h,box:true,...(y0?{y0}:{}),...more});
// Exact visible room boundary. The landing north wall is a three-metre slab
// centered 1.5m outside its inner face. Elsewhere sanctum wall inner face=H+3.
export function roomWallSpecs(wing,R,passages=TEMPLE_PASSAGES){const form=ROOM_FORM[wing],faces=roomFaces(wing,R),doors=roomDoors(wing,passages),walls=[];
 for(const [side,[dx,dz]] of Object.entries(SIDES)){
  const thick=wing==='landing'?(side==='n'?3:.6):2,inner=faces[side],c=inner+(wing==='landing'&&side!=='n'?0:thick/2),height=wing==='landing'&&side!=='n'?13.1:form.height;
  const min=dx?-faces.n-1.6:-faces.w-1.6,max=dx?faces.s+1.6:faces.e+1.6,port=doors[side];
  const make=(a,b,h,y0=0,top=false)=>{if(b-a<=.001||h<=y0)return;const t=(a+b)/2,r=(b-a)/2;
   walls.push(box(R.x+dx*c+(dz?t:0),R.z+dz*c+(dx?t:0),dx?thick/2:r,dz?thick/2:r,h,y0,{templeWall:true,shellOwner:wing,side,openingBand:top}));};
  if(port){make(min,-port.half,height);make(port.half,max,height);make(-port.half,port.half,height,PASSAGE_HEAD,true);}
  else make(min,max,height);
 }
 return {wing,R,form,faces,doors,walls};
}
export function passageSpecs(p){const len=p.hi-p.lo,mid=(p.lo+p.hi)/2, isX=p.axis==='x',X=isX?mid:p.along,Z=isX?p.along:mid,h=p.half,records=[];
 const span=(along,cross,hx,hz,top,y0,more)=>box(isX?along:cross,isX?cross:along,isX?hx:hz,isX?hz:hx,top,y0,more);
 for(const s of [-1,1])records.push(span(mid,p.along+s*(h+.65),len/2+.06,.65,10.5,0,{templeWall:true,passage:passageId(p),corridorSide:s}));
 records.push(span(mid,p.along,len/2+.09,h+1.3,9.3,PASSAGE_HEAD,{templeWall:true,passage:passageId(p),corridorRoof:true}));
 const gateA=span(p.lo+.55,p.along,.18,h,PASSAGE_HEAD,0,{templeGate:true,passage:passageId(p),endpoint:p.a}),gateB=span(p.hi-.55,p.along,.18,h,PASSAGE_HEAD,0,{templeGate:true,passage:passageId(p),endpoint:p.b});
 return {pass:p,id:passageId(p),len,mid,x:X,z:Z,yaw:isX?0:-Math.PI/2,records,gates:{[p.a]:gateA,[p.b]:gateB}};
}
export function templeShellSpecs(layout=TEMPLE_LAYOUT,passages=TEMPLE_PASSAGES){return {rooms:Object.fromEntries(Object.entries(layout).map(([w,R])=>[w,roomWallSpecs(w,R,passages)])),passages:passages.map(passageSpecs)};}
