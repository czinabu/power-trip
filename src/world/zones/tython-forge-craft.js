// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* The First Forge: an ancient, largely collapsed ring of dressed limestone.
   All ground geometry fits the original column and hearth cylinders. The one
   surviving high arch rests on the adjacent intact columns, above the court.
   No new walkable surfaces, portals or gameplay collision are introduced. */
import * as THREE from 'three';
import { turned, rng } from '../shapes.js';

const TAU = Math.PI * 2;
const flat = { flat: true };
const cyl = (a,b,h,y,n=12) => new THREE.CylinderGeometry(a,b,h,n).translate(0,y,0);
const box = (w,h,d,x,y,z) => new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const center = [122,-106], ringR = 17, first = .3;
const ringAt = i => [center[0]+ringR*Math.cos(first+i*TAU/12),center[1]+ringR*Math.sin(first+i*TAU/12)];

/* Faceted old stone drums; broken heads terminate in genuinely uneven stone,
   not a clean horizontal cap. Use a compact mesh with outward winding. */
function shaft(r,h,fracture,seed) {
  const n=12, P=[], I=[], R=rng(seed), jitter=Array.from({length:n},()=>.96 + R()*.04);
  const rows=[[0,r*.88],[.26,r*.89],[.75,r*.76],[Math.max(1.1,h*.45),r*.74],[h-.45,r*.68],[h,r*.67]];
  rows.forEach(([y,rad],j)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n, q=rad*jitter[i], cut=fracture&&j===rows.length-1 ? .12+.62*R() : 0;
      P.push(Math.cos(a)*q,y-cut,Math.sin(a)*q);
    }
  });
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n;
    I.push(a,a+n,b,b,a+n,b+n);
  }
  const k=P.length/3, j=(rows.length-1)*n;P.push(0,h-(fracture?.43:0),0);
  for(let i=0;i<n;i++)I.push(j+i,k,j+(i+1)%n);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);
  const mesh=g.toNonIndexed();g.dispose();mesh.computeVertexNormals();return mesh;
}

/* One arch only: columns 6 and 7 are the only adjacent surviving full-height
   pair. Every voussoir is seated on its neighbour and on those two capitals.
   Keep all span geometry above y=18 of the raised court. */
function survivingArch(S,m,p) {
  const [ax,az]=ringAt(6),[bx,bz]=ringAt(7);
  if(Math.hypot(p.x-ax,p.z-az)>.08)return;
  const dx=bx-ax,dz=bz-az,half=Math.hypot(dx,dz)/2;
  const spring=18.22, inner=half, outer=half+1.25, nr=11;
  const yaw=-Math.atan2(dz,dx), at=g=>g.rotateY(yaw).translate(dx/2,0,dz/2);
  for(let i=0;i<nr;i++){
    const a=i*Math.PI/nr+.006,b=(i+1)*Math.PI/nr-.006;
    const v=(t,r)=>[Math.cos(t)*r,spring+Math.sin(t)*r*.84];
    const q=new THREE.Shape();q.moveTo(...v(a,inner));q.lineTo(...v(b,inner));q.lineTo(...v(b,outer));q.lineTo(...v(a,outer));q.closePath();
    S(at(new THREE.ExtrudeGeometry(q,{depth:1.85,bevelEnabled:false,curveSegments:1}).translate(0,0,-.925)),i%4===1?m.stoneD:m.pale);
  }
  // Uneven surviving crown stones above the curved load-bearing arch.
  for(const [x,w,y,tilt] of [[-1.4,2.05,22.8,.08],[.65,1.94,23.05,-.025],[2.05,.70,22.5,-.18]]){
    S(at(new THREE.BoxGeometry(w,.57,2.0).rotateZ(tilt).translate(x,y,0)),m.stone);
  }
}

export function forgeColumn(p,L) {
  const {m}=L, r=p.r,h=p.h, y=p.y??0, R=rng(p.s??1);
  L.body(shaft(r,h,p.broken,p.s??1),m.stone,p.x,y,p.z);
  const S=L.S;
  // Base diameter leaves the collider unchanged; thick old ashlar plinth and
  // weathered dark seams give monumental craft a human-readable scale.
  S(turned([[r*.99,0],[r*.99,.22],[r*.91,.36],[r*.91,.64],[r*.84,.8]],12),m.stoneD);
  S(cyl(r*.86,r*.88,.12,.87),m.pale);
  const shaftEnd = h-(p.broken?1.2:1.8);
  for(let y1=2.9;y1<shaftEnd;y1+=2.65) {
    const radius=r*(.76-.08*y1/h)*1.014;
    S(cyl(radius,radius,.065,y1),m.stoneD,flat);
  }
  // Quiet relief on only four flanks, shaded stone rather than luminous glyphs.
  if(h>=11)for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/12, off=r*.745, cy=2.25;
    S(box(.56,.82,.045,0,cy,off).rotateY(a),m.stoneD,flat);
    S(new THREE.RingGeometry(.18,.235,10).translate(0,cy+.06,off+.03).rotateY(a),m.goldD,flat);
    S(box(.10,.42,.035,0,cy-.07,off+.04).rotateY(a),m.pale,flat);
  }
  if(p.cap){
    S(turned([[r*.68,h-1.75],[r*.70,h-1.39],[r*.91,h-.92],[r*.95,h-.65],[r*.95,h-.48]],12),m.pale);
    S(cyl(r*.98,r*.98,.42,h-.27,12),m.stone);
    S(cyl(r*.965,r*.965,.08,h-.045,12),m.stoneD,flat);
    survivingArch(S,m,p);
  }else{
    // Small chipped facets remain on the broken drum itself, inside its old
    // footprint. Nothing rests or appears newly traversable near the base.
    for(let i=0;i<3;i++){
      const a=R()*TAU,k=.24+R()*.2;
      S(new THREE.DodecahedronGeometry(k,0).scale(1.2,.6,.75).rotateY(a).translate(Math.cos(a)*r*.46,h-.29,Math.sin(a)*r*.46),m.stoneD);
    }
  }
}

export function forgeHearth(p,L) {
  const {m}=L,r=p.r,y=p.y??0,n=20;
  L.body(cyl(r*.98,r,.5,.25,n),m.stoneD,p.x,y,p.z);
  const S=L.S, b=r*.55;
  S(new THREE.RingGeometry(b*1.08,r*.94,n).rotateX(-Math.PI/2).translate(0,.505,0),m.stone,flat);
  S(new THREE.RingGeometry(r*.79,r*.806,n).rotateX(-Math.PI/2).translate(0,.512,0),m.goldD,flat);
  // Twelve paving joints and a few eroded inlays echo the outer colonnade.
  for(let i=0;i<12;i++){
    const a=first+i*TAU/12;
    S(box(.042,.007,r*.33,0,.517,r*.735).rotateY(a),m.stoneD,flat);
    if(i%3===0)S(new THREE.CircleGeometry(.19,4).rotateX(-Math.PI/2).translate(0,.518,r*.866).rotateY(a),m.pale,flat);
  }
  // Real recessed cold bowl, no emissive portal. Lip and ash remain within
  // former hearth cylinder and height; the walkable .5m deck is unchanged.
  S(turned([[b*.96,.5],[b*.91,.62],[b*.87,.82],[b,.98],[b,1.19],[b*.84,1.19],[b*.76,.91],[b*.60,.75],[0,.75]],20),m.stone);
  S(new THREE.RingGeometry(b*.86,b*.978,20).rotateX(-Math.PI/2).translate(0,1.194,0),m.goldD,flat);
  S(new THREE.CircleGeometry(b*.68,18).rotateX(-Math.PI/2).translate(0,.785,0),m.dark,flat);
  const R=rng(p.s??3);
  for(let i=0;i<8;i++){
    const a=R()*TAU,d=b*.5*Math.sqrt(R()), k=.15+R()*.16;
    S(new THREE.DodecahedronGeometry(k,0).scale(1.3,.55,.9).rotateY(a).translate(Math.cos(a)*d,.8+k*.3,Math.sin(a)*d),i%3?m.dark:m.stoneD,flat);
  }
}
