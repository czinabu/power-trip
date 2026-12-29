// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Tython's exterior-only carved monuments. All geometry is in the original
// painted bodies or their sheaf: the zone plan, collision and station routes
// are unchanged. A sculpted silhouette first; use no additional mesh bodies.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { archPanel } from '../shapes.js';
const PI=Math.PI, TAU=PI*2, thin={thin:true}, flat={flat:true};
const box=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const sphere=(x,y,z,sx,sy,sz,n=12)=>new THREE.SphereGeometry(1,n,8).scale(sx,sy,sz).translate(x,y,z);
// Share ring vertices to give carved cloth broad, shaded planes instead of a
// stack of individual cone primitives. The folds slowly drift across the robe.
function rings(rows, n, point, zFacing=false){
  const P=[], I=[];
  for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++)P.push(...point(rows[j],i*TAU/n,j));
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n;
    if(zFacing)I.push(a,b,a+n,b,b+n,a+n);else I.push(a,a+n,b,b,a+n,b+n);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;
}
const robe=(rows,n,phase=0)=>rings(rows,n,([y,rx,rz,fold=0,z=0],a,j)=>{
  const pleat=1+fold*(.62*Math.cos(a*7+.32*j+phase)+.24*Math.cos(a*11-.21*j)+.14*Math.sin(a*3+.42*j));
  return [Math.cos(a)*rx*pleat,y,Math.sin(a)*rz*pleat+z];
});
function sleeve(points,n){
  const centres=points.map(p=>new THREE.Vector3(...p.slice(0,3))), up=new THREE.Vector3(0,1,0);
  return rings(points,n,([x,y,z,r,depth],a,j)=>{
    const tangent=centres[Math.min(j+1,centres.length-1)].clone().sub(centres[Math.max(j-1,0)]).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(up,tangent);
    return new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*depth).applyQuaternion(q).add(centres[j]).toArray();
  });
}
function merged(parts,s){
  const gs=parts.map(g=>{const q=g.index?g.toNonIndexed():g;for(const a of Object.keys(q.attributes))if(a!=='position'&&a!=='normal')q.deleteAttribute(a);if(q!==g)g.dispose();return q;});
  const out=mergeGeometries(gs).scale(s,s*.978,s);for(const g of gs)g.dispose();return out;
}
/* The two great witnesses. Faceted face under a rimmed hood, hands carved as
   real grasping shapes, folded mantle, weighted hem and carved blade relief.
   Height 6.2 units so full-size figure remains within its original 26m column. */
export function carvedGuardian(scale=1, mirror=1, low=false){
  const n=low?24:32, neck=mirror*.035;
  const stone=[robe([[0,1.04,.76,.025],[.18,1.03,.75,.055],[.52,.97,.76,.11],[1.65,.86,.69,.13],[2.72,.72,.59,.15],[3.47,.69,.52,.08],[4.08,.78,.52,.06],[4.63,1.01,.61,.045],[4.93,.81,.49,.04],[5.19,.38,.32,0],[5.25,.12,.19,0]],n,mirror*.4),
    robe([[3.83,.87,.56,.075],[4.29,1.01,.69,.105],[4.62,1.12,.64,.055],[4.89,.86,.48,.045],[5.07,.49,.38,.03],[5.23,.30,.29,0]],n,mirror*.8),
    // Head's outer hood closes behind the face, then turns inward over the
    // thick chamfered opening; an actual recessed cowl, not dark sphere.
    rings([[.02,.03,-.57],[.33,.47,-.49],[.51,.62,-.30],[.54,.65,.06],[.52,.61,.37],[.47,.56,.55],[.40,.49,.568],[.37,.47,.42]],n,([rx,ry,z],a)=>[neck+Math.cos(a)*rx,5.62+Math.sin(a)*ry*(1+.08*Math.max(0,Math.sin(a)))+(.025*mirror*Math.cos(a)),z],true),
    sphere(neck,5.62,-.566,.026,.038,.014,8), // close only the rear hood tip; clear cowl aperture
    // Human face planes: cheek and brow geometry blended into one sculpted
    // oval, with a modest nose profile instead of a separate floating mask.
    robe([[5.22,.14,.16,0,.19],[5.31,.25,.21,0,.20],[5.44,.30,.23,0,.21],[5.59,.33,.25,0,.19],[5.72,.32,.23,0,.19],[5.87,.29,.21,0,.17],[5.96,.15,.13,0,.15],[5.99,.015,.015,0,.14]],24).translate(neck,0,0),
    new THREE.SphereGeometry(.13,10,7).scale(.58,1.1,1.02).translate(neck,5.55,.435),
    sphere(neck,5.42,.438,.13,.035,.035,10)];
  const shaded=[rings([[.38,.47,.422],[.36,.45,.31],[.29,.36,.23]],n,([rx,ry,z],a)=>[neck+Math.cos(a)*rx,5.62+Math.sin(a)*ry,z],true)];
  for(const side of [-1,1]){
    stone.push(sleeve([[side*.77,4.53,.06,.27,.34],[side*1.0,4.22,.17,.28,.31],[side*.92,3.80,.45,.29,.3],[side*.64,3.53,.78,.27,.24],[side*.38,3.58+side*.13,1.02,.15,.17]],low?12:16),
      sphere(side*.19,3.58+side*.13,1.02,.23,.17,.17),
      sphere(side*.12,3.67+side*.13,1.13,.13,.055,.085));
    // Four gently graduated finger ridges touch the palm and the hilt.
    for(let j=0;j<4;j++)stone.push(sphere(side*(.14-j*.026),3.51+side*.13+j*.047,1.13,.115,.035,.068,8));
    shaded.push(sphere(neck+side*.145,5.64,.412,.09,.035,.027,8));
    stone.push(sphere(neck+side*.14,5.685,.409,.14,.055,.045,10));
  }
  const gold=[robe([[.04,1.047,.768,.025],[.145,1.047,.764,.04],[.19,1.02,.75,.055]],n),
    robe([[3.28,.726,.565,.075],[3.43,.728,.565,.055],[3.49,.7,.53,.035]],n),
    new THREE.CylinderGeometry(.082,.083,.83,10).translate(0,3.63,1.13),
    new THREE.OctahedronGeometry(.12).scale(.8,1.15,.8).translate(0,4.09,1.13),
    box(.64,.105,.21,0,3.145,1.13),box(.16,.17,.18,0,3.08,1.13)];
  // Blade silhouette is a carved stone relief with a defined shoulder and
  // taper, not a rectangle. It reaches the figure's actual plinth surface.
  const bladeShape=new THREE.Shape([new THREE.Vector2(-.108,3.06),new THREE.Vector2(.108,3.06),new THREE.Vector2(.10,.17),new THREE.Vector2(0,.035),new THREE.Vector2(-.10,.17)]);
  const blade=[new THREE.ExtrudeGeometry(bladeShape,{depth:.085,bevelEnabled:true,bevelSize:.018,bevelThickness:.015,bevelSegments:1,curveSegments:1}).translate(0,0,1.075),
    box(.031,2.64,.012,0,1.63,1.18)];
  // A folded carved stole starts beneath each side of hood, follows the
  // mantle and fades at the belt. Discrete thin reliefs are integral to cloth.
  for(const side of [-1,1])gold.push(sleeve([[side*.28,5.12,.38,.046,.023],[side*.46,4.84,.53,.044,.021],[side*.39,4.43,.61,.041,.019],[side*.28,4.04,.54,.031,.016]],8));
  return {stone:merged(stone,scale),dark:merged(shaded,scale),gold:merged(gold,scale),blade:merged(blade,scale)};
}
/* Chisel-cut temple masonry: broad ashlar joints, a few intentionally placed
   narrow recesses. These stay flush against the existing stone support. */
export function stairDetail(S,m,s,i){
  const z=-s.hz+.29, y=s.h+.014;
  for(const x of i%2?[-6,-3,0,3,6]:[-7.5,-4.5,-1.5,1.5,4.5,7.5])S(box(.026,.012,.54,x,y,z),m.stoneD,flat);
  if(i%6===0)for(const x of [-7.9,7.9])S(box(.82,.017,.06,x,y+.006,z+.09),m.pale,flat);
}
export function guardianPlinth(L,s){
  const {m}=L;
  L.sides(s.hx,s.hz,(i,W,half)=>{
    for(const y of [1.10,3.70])W(box(half*2-.25,.13,.11),m.stoneD,0,y,.035);
    for(const x of [-half*.78,half*.78])W(box(.16,2.45,.08),m.stoneD,x,2.42,.048);
    // Story in low relief: two flanking channels and restrained, non-luminous
    // inscriptions (invented abstract marks), not a floating glowing emblem.
    if(i!==3)return;
    for(const t of [-half*.48,half*.48]){
      W(box(2.08,2.2,.07),m.stoneD,t,2.18,.07); W(box(1.9,2.02,.09),m.pale,t,2.18,.10);
      for(const [x,y,q] of [[-.52,.57,.24],[-.18,.57,.48],[.35,.57,.30],[-.43,.06,.4],[.18,.06,.54],[-.52,-.46,.28],[-.05,-.46,.34],[.42,-.46,.24]]){
        W(box(q,.065,.05),m.stoneD,t+x,2.18+y,.17); W(box(.06,.20,.05),m.stoneD,t+x-q*.42,2.18+y-.08,.17);
      }
    }
  });
}
export function masonryCrown(W,m,half,s,wing){
  const y0=wing?27.3:50.1, y1=s.h-5.45;
  if(y1<y0+.8)return;
  const band=(h,y,d)=>{if(wing)W(box(half*2-.20,h,d),m.stoneD,0,y,.08);else for(const side of [-1,1])W(box(half-4.35,h,d),m.stoneD,side*(half+4.35)/2,y,.08);};
  for(const y of [y0,y1])band(.24,y,.18);
  const n=Math.max(3,Math.floor(half*2/5.8)), gap=(half*2-.9)/n;
  for(let i=0;i<n;i++){
    const x=-half+.45+(i+.5)*gap;
    if(!wing&&Math.abs(x)<5)continue;
    // Two shallow horizontal bands of varied-sized masonry instead of a
    // thick outline on every block. Split joints stagger and catch sunlight.
    W(box(.10,(y1-y0)*.48,.08),m.stoneD,x,(y0*3+y1)/4,.10);
    if(i<n-1)W(box(.10,(y1-y0)*.48,.08),m.stoneD,x+gap*.44,(y0+y1*3)/4,.10);
  }
  band(.09,(y0+y1)/2,.12);
}
// Tuscan-size carved stone portals use actual voussoir wedges and a layered
// threshold. The amber edge remains as the old temple's visual beacon.
export function portalRelief(S,m,D,at,top){
  const put=(g,mat,out=0,opt=thin)=>S(g.rotateY(PI).translate(0,top,at-out),mat,opt);
  put(archPanel(D.w-.58,D.h-.33,24),m.stoneD,.16,flat);
  put(archPanel(D.w-1.2,D.h-.68,24),m.stone,.20,flat);
  const r=D.w*.5+.83,y=D.h-D.w*.5, outer=r+1.08;
  for(let i=0;i<19;i++){
    const a=PI*i/19+.009,b=PI*(i+1)/19-.009, v=(q,R)=>new THREE.Vector2(Math.cos(q)*R,y+Math.sin(q)*R);
    const sh=new THREE.Shape([v(a,r),v(b,r),v(b,outer),v(a,outer)]);
    put(new THREE.ExtrudeGeometry(sh,{depth:.18,bevelEnabled:true,bevelSize:.045,bevelThickness:.035,bevelSegments:1,curveSegments:1}),i%6===3?m.stone:m.pale,1.18);
  }
  for(const side of [-1,1]){
    for(let j=0;j<6;j++)put(box(.9,Math.max(.1,y/6-.048),.24,side*(r+.5),y*(j+.5)/6),j===1?m.stone:m.pale,1.18);
    // On the bronze-stone doors, three recessed inlays and fine vertical
    // pilasters support the arch; open entry interactions remain unchanged.
    put(box(.10,y-.9,.06,side*4.8,(y-.9)/2),m.goldD,.26,flat);
    for(const h of [2.1,5.1,8.4,11.7]){
      put(box(3.8,2.26,.07,side*2.6,h),m.stoneD,.26,flat);
      put(box(3.44,1.96,.09,side*2.6,h),m.stone,.30,flat);
      put(box(2.86,.08,.05,side*2.6,h+.81),m.goldD,.38,flat);
    }
    for(const k of [-1,1])put(box(.13,.72,.08,side*2.6+k*.36,7.87),m.trim,.40,flat);
    const a=side*.95;
    put(new THREE.BoxGeometry(.105,4.8,.10).rotateZ(a).translate(side*1.64,15.35,0),m.goldD,.36,flat);
  }
  put(box(.075,y-.1,.12,0,y/2),m.dark,.32,flat);
  put(box(12.8,.24,.36,0,.34),m.pale,.41);
  put(new THREE.RingGeometry(1.23,1.34,28).translate(0,15.9,0),m.goldD,.40,flat);
  put(new THREE.CircleGeometry(.53,4).translate(0,15.9,0),m.tile,.41,flat);
}

// Relief pilasters break the very large front into believable structural bays.
// Wider corner piers and a chamfered cornice give the exterior a roofline
// hierarchy without changing the builders' original support bodies.
export function facadePiers(W,m,half,y0,h,n,wing){
  const stride=(half*2-7)/n, positions=[];
  for(let j=0;j<n;j++){
    const x=-half+3.5+(j+.5)*stride;
    if(!wing&&Math.abs(x)<11.8)continue;
    // Not each bay receives the same decoration: alternate a broad stone
    // pier with a quiet wall joint, allowing the old arched recesses to read.
    if(j===0||j===n-1||j%2===1)positions.push([x,j===0||j===n-1?1.42:1.06]);
  }
  for(const [x,w] of positions){
    W(box(w*1.38,.76,.40),m.stoneD,x,y0+.38,.05,thin);
    W(box(w*1.17,.42,.34),m.pale,x,y0+.97,.07,thin);
    W(box(w,h-2.1,.26),m.stone,x,y0+h*.5,.08,thin);
    W(box(w*.50,h-2.65,.07),m.pale,x,y0+h*.5,.22,flat);
    W(box(w*1.28,.42,.34),m.pale,x,y0+h-.78,.06,thin);
    W(box(w*1.46,.24,.4),m.stoneD,x,y0+h-.41,.05,thin);
  }
}
// Upper tier cornices are visible far across the valley: a shallow stone crown
// with angled lower bed, broad cap and a readable shadow line. No protruding
// slate roof block repeated on the small windows below.
export function tierCornice(S,m,hx,hz,h){
  const at=h-.78;
  const rows=[[at-1.05,hx,hz],[at-.60,hx+.44,hz+.44],[at-.13,hx+.85,hz+.85],[at+.20,hx+.85,hz+.85],[h-.07,hx+.45,hz+.45]],
    P=[], I=[];
  for(const [y,x,z] of rows)P.push(-x,y,-z,-x,y,z,x,y,z,x,y,-z);
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<4;j++){
    const a=i*4+j,b=i*4+(j+1)%4;I.push(a,b,a+4,b,b+4,a+4);
  }
  // Cap closes the top of the molding so it reads from the approach and from
  // above. The middle of the tier remains the same original stone body.
  const k=(rows.length-1)*4;I.push(k,k+1,k+2,k,k+2,k+3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);const q=g.toNonIndexed();q.computeVertexNormals();g.dispose();S(q,m.pale,thin);
  S(box(hx*2+.5,.18,hz*2+.5,0,at-.89),m.stoneD,thin);
}
