// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Shared near / far silhouettes for Tython. The plan, trunks' world origins,
// collision and quest clearances are deliberately unchanged.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../shapes.js';

const TAU = Math.PI*2, mix = THREE.MathUtils.lerp;
const geometry = (P,I) => {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
const plain = g => {
  g = g.index ? g.toNonIndexed() : g;
  for(const k of Object.keys(g.attributes)) if(k!=='position' && k!=='normal') g.deleteAttribute(k);
  return g;
};
const merge = parts => mergeGeometries(parts.map(plain));

// Interlocking whorls of tapering sprays rather than a stack of cones.
// Rotate each whorl and vary the horizontal and vertical tips. The same
// anchor, radius, whorl height and silhouette are retained at streaming LOD.
export function cedarSilhouette(r,h,seed,detail=1){
  const R=rng(seed), P=[], I=[];
  const tiers=7, turn=R()*TAU, le=(R()-.5)*r*.26, nz=(R()-.5)*r*.23,
    lean=t=>[le*t*t,nz*t*t];
  for(let j=0;j<tiers;j++){
    const u=j/(tiers-1), y=h*(.035+.76*u), q=r*(.99-.84*u)**.87;
    const a0=turn+j*2.399963, phase=R()*TAU, n=detail<0 ? 3 : detail===0 ? 4 : 5;
    if(detail===0 && [1,5].includes(j) || detail<0 && ![0,3,6].includes(j)) continue;
    for(let k=0;k<n;k++){
      const a=a0+k/n*TAU, c=Math.cos(a), s=Math.sin(a), v=Math.sin(a*3+phase);
      const L=q*(.85+.15*v+.10*Math.sin(a*5+phase)), w=L*(.31+.055*v), up=h*(.144-.077*u);
      const b=P.length/3, [cx,cz]=lean(u);
      // Upper ridge, two lateral shoulder/needle tips, forked tips, and
      // shallow underside make a volume with genuinely distinct bough edges.
      const points=[[.025,0, .55],[.32,0,1.02],[.48,-1,.30],[.91,-.37,-.08],[1.035,0,-.22],[.77,.46,-.08],[.43,1,.25],[.47,0,-.16]];
      for(const [x,z,dy] of points){P.push(cx+c*L*x-s*w*z,y+up*dy,cz+s*L*x+c*w*z);}
      for(const [x0,x1] of [[0,2],[2,3],[3,4],[4,5],[5,6],[6,0]]){
        I.push(b+1,b+x1,b+x0); if(detail>=0) I.push(b+7,b+x0,b+x1);
      }
    }
  }
  // The leader just closes the tiny gaps; no overlarge uniform cone.
  const crown=geometry(P,I);
  const [x,z]=lean(1);
  const leader=new THREE.ConeGeometry(r*.13,h*.24,7).translate(x,h*.86,z);
  return merge([crown,leader]);
}

function lobe(r,d,R,sx,sy,sz,turn){
  const g=new THREE.IcosahedronGeometry(r,d),p=g.attributes.position, phase=R()*TAU;
  for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
    const edge=1+.14*Math.sin(x/r*4.7+z/r*5.5+phase)*Math.cos(y/r*6.4-z/r*3.0+phase);
    p.setXYZ(k,x*sx*edge,y*sy*edge,z*sz*edge);
  }
  g.computeVertexNormals(); return g.rotateY(turn);
}
const bentLimb = (pts,radii,n) => {
  const P=[],I=[],axis=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  for(let j=0;j<pts.length;j++){
    axis.subVectors(pts[Math.min(j+1,pts.length-1)],pts[Math.max(0,j-1)]).normalize();
    const U=new THREE.Vector3(1,0,0); if(Math.abs(axis.y)<.96) U.crossVectors(up,axis).normalize();
    else U.addScaledVector(axis,-axis.dot(U)).normalize();
    const V=new THREE.Vector3().crossVectors(axis,U).normalize();
    for(let i=0;i<n;i++){
      const a=i/n*TAU, r=radii[j], p=pts[j].clone().addScaledVector(U,r*Math.cos(a)).addScaledVector(V,r*Math.sin(a));
      P.push(p.x,p.y,p.z);
    }
  }
  for(let j=0;j<pts.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n; I.push(a,b,a+n,b,b+n,a+n);
  }
  const g=geometry(P,I);
  // Winding is independent of the curve's cant.
  return g;
};

export function broadleafArms(p){
  const R=rng(p.s+8),base=R()*TAU;
  return Array.from({length:6},(_,i)=>{
    const a=base+i*TAU/6+(R()-.5)*.4;
    const d=p.r*(.62+R()*.18), y=p.h*(.67+R()*.16);
    return [a,d,y];
  });
}
export function broadleafSilhouette(p,detail){
  const R=rng(p.s+13), crown=[];
  for(const [i,[a,d,y]] of broadleafArms(p).entries()){
    const q=p.r*(.39+R()*.12), x=Math.cos(a)*d,z=Math.sin(a)*d;
    crown.push([lobe(q,1,R,1.18,.73,1.02,a).translate(x,y,z),i%3]);
    // Smaller clusters along the eaves leave real light gaps.
    const t=a+(i%2 ? .42:-.45),r=q*(.43+R()*.24);
    if(i%2===0 || detail===2) crown.push([lobe(r,0,R,1.23,.67,1.1,t).translate(x+Math.cos(t)*q*.73,y+q*.03,z+Math.sin(t)*q*.73),(i+1)%3]);
  }
  crown.push([lobe(p.r*.53,1,R,1,.71,1,a0(R)).translate(p.r*.08,p.h*.88,p.r*.06),1]);
  return crown;
}
const a0=R=>R()*TAU;

export function broadleafTrunk(p){
  const R=rng(p.s+13), h=p.h,r=p.r, parts=[];
  const a=R()*TAU, dx=Math.cos(a)*r*.15,dz=Math.sin(a)*r*.15;
  parts.push(bentLimb([[-.03,0,0],[dx*.2,h*.2,dz*.2],[dx*.75,h*.48,dz*.75],[dx,h*.73,dz]].map(v=>new THREE.Vector3(...v)),[.61,.43,.31,.09],8));
  for(const [a,d,y] of broadleafArms(p)){
    const x=Math.cos(a)*d,z=Math.sin(a)*d;
    parts.push(bentLimb([[dx*.6,h*.42,dz*.6],[x*.48,y*.82,z*.48],[x*.95,y,z*.95]].map(v=>new THREE.Vector3(...v)),[.26,.15,.045],6));
  }
  return merge(parts);
}

// A centuries-old specimen's gnarled taper, low root buttresses and balanced
// boughs; the central root footprint remains quite compact and anchored.
export function elderTrunk(p,arms){
  const R=rng(p.s+29),h=p.h,r=p.r,parts=[],a=R()*TAU,dx=Math.cos(a)*r*.43,dz=Math.sin(a)*r*.43;
  const P=[],I=[],n=13, profile=[[0,1.52,0],[.035,1.15,.08],[.10,1,.17],[.24,.84,.27],[.42,.71,.57],[.58,.56,.72],[.75,.36,.94],[.87,.12,1]];
  for(let j=0;j<profile.length;j++){
    const [u,k,v]=profile[j];
    for(let i=0;i<n;i++){
      const t=i/n*TAU, f=1+.17*Math.sin(t*5+a)*(1-u)*(.6+Math.exp(-u*16))+.09*Math.sin(t*3+a+u*5);
      P.push(dx*v+Math.cos(t)*r*k*f,h*u-.14,dz*v+Math.sin(t)*r*k*f);
    }
  }
  // Rings are counterclockwise looking down; forward strip winds outward.
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n);
  }
  parts.push(geometry(P,I));
  for(const [b,y,l] of arms){
    const x=Math.sin(b)*l*.88,z=Math.cos(b)*l*.88;
    parts.push(bentLimb([[dx*.4,y,dz*.4],[x*.35+dx*.55,y+l*.23,z*.35+dz*.55],[x*.95,y+l*.53,z*.95]].map(v=>new THREE.Vector3(...v)),[r*.34,r*.235,r*.075],8));
    const e=b+(R()-.5)*.8;
    parts.push(bentLimb([[x*.49,y+l*.31,z*.49],[x*.72+Math.sin(e)*l*.18,y+l*.6,z*.72+Math.cos(e)*l*.18],[x*.82+Math.sin(e)*l*.36,y+l*.75,z*.82+Math.cos(e)*l*.36]].map(v=>new THREE.Vector3(...v)),[r*.17,r*.11,r*.04],6));
  }
  return merge(parts);
}

export function elderSilhouette(p,arms,detail){
  const R=rng(p.s+2), h=p.h,out=[];
  for(const [i,[a,y,l]] of arms.entries()){
    const d=l*(.9+R()*.18), k=h*(.092+R()*.04);
    const x=Math.sin(a)*d,z=Math.cos(a)*d, yy=y+l*(.70+R()*.12);
    out.push(lobe(k,detail,R,1.19,.63,1.12,-a).translate(x,yy,z));
    // Each branch gets two smaller, offset leafy masses. Their outline
    // suggests a grown canopy instead of a spherical green cloud.
    for(const side of [-1,1]){
      const t=a+side*(.59+R()*.26), v=k*(.55+R()*.22), d2=d*.8;
      out.push(lobe(v,detail>1?1:0,R,1.14,.60,1.05,t).translate(Math.sin(t)*d2,yy+k*(.04+R()*.28),Math.cos(t)*d2));
    }
  }
  out.push(lobe(h*.112,detail,R,1.18,.65,1.01,.25).translate(-h*.026,h*.89,h*.018));
  out.push(lobe(h*.079,detail>1?1:0,R,1.15,.65,1.12,-1.1).translate(h*.055,h*.94,-h*.032));
  return out;
}

// Fractured rock with a sloping bed and alternating hard, erosion-cut strata.
// Uses broad faces with some bevel-like faceting for differently sized pieces.
export function gneiss(r,h,seed,detail,slim=.0){
  const R=rng(seed), P=[], I=[], n=detail>0?14:10, rows=[[0,1.10],[.065,1.06],[.22,.94],[.31,.96],[.36,.74],[.58,.77],[.64,.66],[.82,.58],[.94,.50],[1,.27]];
  const ph=R()*TAU, fold=R()*TAU, drift=(R()-.5)*.28;
  for(let j=0;j<rows.length;j++){
    const [v,q]=rows[j];
    for(let i=0;i<n;i++){
      const a=i/n*TAU, fac=1+.13*Math.sin(a*3+ph)+.085*Math.sin(a*5-fold)+.07*Math.cos(a*8+j*.34);
      const l=r*q*fac*(1-slim*v*.27);
      const y=(v+Math.sin(a+fold)*(.037+.025*v)*Math.sin(v*Math.PI))*h;
      P.push(Math.cos(a+v*.1)*l+drift*r*v,y,Math.sin(a+v*.1)*l*.91);
    }
  }
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n);
  }
  const at=P.length/3; P.push(drift*r,h,0);
  for(let i=0;i<n;i++)I.push(at,(rows.length-1)*n+(i+1)%n,(rows.length-1)*n+i);
  const g=geometry(P,I).toNonIndexed();g.computeVertexNormals();
  return g;
}
