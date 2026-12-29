// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Real pilgrim road stones and the authored north stair's surface. The
// terrain sampler and physical step/landing definitions belong to the plan.
// Every stone is a shallow picture over the existing registered floor.
import * as THREE from 'three';
import { rng } from '../shapes.js';
import { B } from './zone-look.js';
import { landY } from '../../data/zone-tython.js';

const flat={flat:true}, thin={thin:true};
const PI=Math.PI;
const rock = (x, z, ux, uz, len, wid, origin, R) => {
  const P=[],I=[],corners=[[-.90,-.61],[-.58,-.94],[.60,-.96],[.94,-.59],[.96,.55],[.58,.96],[-.57,.95],[-.93,.50]];
  const y=landY(x,z), nx=-uz, nz=ux;
  for(const ring of [0,1]){
    const shrink=ring===0?1:.90, lift=ring===0?.018:.055;
    for(const [a,b] of corners){
      const px=x+ux*a*len*shrink+nx*b*wid*shrink,pz=z+uz*a*len*shrink+nz*b*wid*shrink;
      P.push(px-origin[0],landY(px,pz)+lift,pz-origin[1]);
    }
  }
  P.push(x-origin[0],y+.062,z-origin[1]);
  for(let i=0;i<corners.length;i++){
    const j=(i+1)%corners.length;
    // Top is clockwise from above; the shallow bevel shares the terrain
    // sample rather than floating on an arbitrary planar road.
    I.push(16,8+j,8+i,8+i,8+j,i,8+j,j,i);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  return g;
};

export function pilgrimPavers(S,m,p){
  const R=rng(p.s || 201), pts=p.pts||[], w=p.w||2.6, origin=[p.x,p.z];
  const n=Math.max(3,Math.min(5, Math.round(w*1.7)));
  for(let j=1;j<pts.length;j++){
    const [x,z]=pts[j-1],[x1,z1]=pts[j],len=Math.hypot(x1-x,z1-z);
    if(len<.8) continue;
    const ux=(x1-x)/len,uz=(z1-z)/len;
    const count=Math.max(1,Math.round(len/1.55)), step=len/count;
    for(let i=0;i<count;i++){
      const a=(i+.5)*step, cx=x+ux*a, cz=z+uz*a;
      if (R()<.1) continue; // some complete courses have worn away
      for(let k=0;k<n;k++){
        const side=k===0||k===n-1;
        if(R()<(side?.36:.085))continue;
        const w0=w*1.86/n, u=(k-(n-1)/2)*w0+(R()-.5)*w0*.11;
        const px=cx-uz*u,pz=cz+ux*u;
        const l=step*(.40+R()*.047),width=w0*(.42+R()*.031);
        const pick=R();
        S(rock(px,pz,ux,uz,l,width,origin,R),pick<.13?m.pale:pick>.93?m.stoneD:m.stone,flat);
      }
    }
  }
}

// The actual tread and landing meshes are anchored to authored collision
// top heights h and dimensions, not separate step arithmetic. Shallow inlay
// courses, no raised impediments or invisible walls, preserve the climb.
export function northStair(p,L,landing=false){
  const {m}=L,h=p.h, hx=p.hx,hz=p.hz;
  const slab=Math.max(.04,h-(p.base??Math.max(0,h-(landing?.46:.42))));
  L.body(B(hx*2,slab,hz*2,0,h-slab*.5,0),m.stone,p.x,0,p.z,thin);
  const S=L.S, n=Math.round(hx*2/1.35), k=Math.round(h*2.5);
  for(let i=1;i<n;i++){
    const x=(i/n*2-1)*hx + ((i+k)%2 ? .08:-.08);
    S(B(.031,.010,hz*2-.045,x,h+.018,0),m.stoneD,flat);
  }
  // Smaller inset stones along the weathered margin.
  for(const d of [-1,1]){
    S(B(.24,.012,hz*2-.045,d*(hx-.21),h+.018,0),m.stoneD,flat);
    S(B(hx*2-.12,.018,.071,0,h+.012,d*(hz-.058)),m.pale,flat);
  }
  if(landing){
    const r=Math.min(1.1,hz*.6);
    S(new THREE.RingGeometry(r*.86,r,32).rotateX(-PI/2).translate(0,h+.021,0),m.goldD,flat);
    S(new THREE.RingGeometry(r*.45,r*.55,24).rotateX(-PI/2).translate(0,h+.022,0),m.tile,flat);
    for(const a of [0,PI/2,PI,PI*1.5])S(new THREE.CircleGeometry(.21,4).rotateX(-PI/2).translate(Math.sin(a)*r*.70,h+.024,Math.cos(a)*r*.70),m.pale,flat);
  }
}
