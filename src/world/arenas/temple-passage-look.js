// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The seven-wing temple's permanent gallery dress. The shell owns every
// collider, real floor and closed readiness gate. These shallow stone inlays
// live on those faces; there is no doorway, prop, shadow caster, new light,
// texture or moving material here. Static diffuse fill is baked per vertex.
// Group's local +X points from a to b.
import * as THREE from 'three';

const WARM={ash:0xdccfb8,stone:0xb9ac9c,deep:0x918376,shadow:0x514b4b,
  tile:0x486a84,trim:0xbd9148,lamp:0xffd9a3};
const CAVE={ash:0xa49caf,stone:0x79768c,deep:0x59596e,shadow:0x343541,
  tile:0x465774,trim:0xa18b71,lamp:0xafdff4};
const mix=(a,b,k)=>new THREE.Color(a).lerp(new THREE.Color(b),k).getHex();
const palette=(wing,T)=>wing==='forge'?CAVE:{...WARM,
  ash:T?.pal?.stone??WARM.ash,stone:T?.pal?.wall??WARM.stone,
  deep:T?.pal?.stoneD??WARM.deep,tile:T?.pal?.tile??WARM.tile,
  trim:mix(T?.pal?.trim??WARM.trim,WARM.deep,.24)};
const cross=(a,b,c)=>[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),
  (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),
  (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];

// Convex stone relief faces, at most two indexed vertex-colour batches. The
// permanent shell stays live (no world-space bake); the inlay is already
// merged in its local frame, including per-face stone colours. Explicit
// face normals and winding keep all inward faces visible on both corridor axes.
function batch(group,bounce){
  const buckets=new Map();
  function poly(points,n,c,lit=false){
    if(points.length<3)return;
    const key=lit?1:0;
    let b=buckets.get(key);
    if(!b)buckets.set(key,b={lit,pos:[],norm:[],col:[],fill:[],idx:[]});
    const color=new THREE.Color(c);
    const base=b.pos.length/3, test=cross(points[0],points[1],points[2]);
    if(test[0]*n[0]+test[1]*n[1]+test[2]*n[2]<0)points=[...points].reverse();
    for(const v of points){b.pos.push(...v);b.norm.push(...n);b.col.push(color.r,color.g,color.b);b.fill.push(bounce(v,n));}
    for(let i=1;i<points.length-1;i++)b.idx.push(base,base+i,base+i+1);
  }
  function finish(){
    let triangles=0;
    for(const b of buckets.values()){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(b.norm,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(b.col,3));
      g.setAttribute('aGalleryFill',new THREE.Float32BufferAttribute(b.fill,1));
      g.setIndex(b.idx);g.computeBoundingSphere();g.computeBoundingBox();
      const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.93,metalness:0,
        ...(b.lit?{emissive:0xfff0cf,emissiveIntensity:.18}: undefined)});
      // A single interpolated, authored diffuse-bounce coefficient lifts the
      // shadowed stone from black without adding a live light, texture, pass,
      // or per-pixel distance calculation. Inlays still receive real shadows.
      material.onBeforeCompile=sh=>{
        sh.vertexShader='attribute float aGalleryFill; varying float vGalleryFill;\n'+sh.vertexShader
          .replace('#include <color_vertex>','#include <color_vertex>\n vGalleryFill=aGalleryFill;');
        sh.fragmentShader='varying float vGalleryFill;\n'+sh.fragmentShader
          .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGalleryFill;');
      };
      material.customProgramCacheKey=()=> 'temple-gallery-bounce-v1';
      const m=new THREE.Mesh(g,material);
      m.name='Temple passage inlay';m.castShadow=false;m.receiveShadow=true;
      m.userData.passThrough=true;m.userData.noBake=true;m.userData.noLens=true;m.userData.noOutline=true;
      group.add(m);triangles+=b.idx.length/3;
    }
    return {batches:buckets.size,triangles};
  }
  return {poly,finish};
}

export function decorateTemplePassage(group,pass,themeA,themeB){
  const h=pass.half,L=pass.hi-pass.lo,A=palette(pass.a,themeA),B=palette(pass.b,themeB);
  if(!Number.isFinite(L)||L<4||!Number.isFinite(h)||h<1)throw Error('Invalid temple passage');
  const left=-L/2,roof=8.5,n=Math.max(2,Math.round(L/5.8)),bay=L/n;
  const daylightAt=i=>(pass.a==='landing'&&i===0)||(pass.b==='landing'&&i===n-1);
  const sconceAt=i=>!daylightAt(i)&&(i%2===0||i===n-1);
  const lamps=Array.from({length:n},(_,i)=>i).filter(sconceAt).map(i=>left+(i+.5)*bay);
  const landingX=pass.a==='landing'?-L/2:pass.b==='landing'?L/2:null;
  const bounce=([x,y],N)=>{
    // Broad pools from the built-in sconces and soft daylight at the actual
    // terrace mouth. Evaluate the small field only while generating geometry.
    const roof=N[1]<-.5, floor=N[1]>.5;
    const wall=N[2]!==0;
    const lamp=lamps.reduce((a,c)=>Math.max(a,Math.exp(-(((x-c)/(bay*.57))**2+((y-4.15)/4.5)**2))),0);
    const day=landingX===null?0:Math.max(0,1-Math.abs(x-landingX)/(bay*2));
    const shape=roof?.31:floor?.025:wall?.19:.09;
    return shape+lamp*(roof?.26:floor?.045:wall?.21:.07)+day*(roof?.21:floor?.045:.16);
  };
  const {poly,finish}=batch(group,bounce);
  // Fine tessellation is only for broad faces carrying the gentle fill;
  // all inlays remain flush. Every vertex is still in one of two batches.
  const grid=(a,b,c,d,cols,rows,emit)=>{
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
      emit(a+(b-a)*i/cols,a+(b-a)*(i+1)/cols,c+(d-c)*j/rows,c+(d-c)*(j+1)/rows);
  };
  // These are visual mortar/stone faces no more than 20mm from the
  // physical surface. Never place volumetric relief inside walking headroom.
  const panel=(s,x0,x1,y0,y1,c,layer=0,lit=false)=>{
    const z=s*(h-.003-layer*.002);
    poly([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,-s],c,lit);
  };
  const wallShape=(s,pts,c,layer=1,lit=false)=>{
    poly(pts.map(([x,y])=>[x,y,s*(h-.003-layer*.002)]),[0,0,-s],c,lit);
  };
  const floorShape=(pts,c,layer=0)=>poly(pts.map(([x,z])=>[x,.010+layer*.002,z]),[0,1,0],c);
  const floor=(x0,x1,z0,z1,c,layer=0)=>floorShape([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],c,layer);
  const ceiling=(x0,x1,z0,z1,c,layer=0)=>poly([[x0,roof-.003-layer*.002,z0],[x1,roof-.003-layer*.002,z0],
    [x1,roof-.003-layer*.002,z1],[x0,roof-.003-layer*.002,z1]],[0,-1,0],c);
  const front=(s,z0,z1,y0,y1,c,layer=0)=>{
    const x=s*(L/2+.003+layer*.002);
    poly([[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]],[s,0,0],c);
  };
  // The shared temple language is pale limestone, charcoal/lapis and a quiet
  // bronze reveal. Ease between the wing palettes over multiple masonry
  // bays, especially where limestone yields to the crystal cave's stone.
  // A different tint belongs to the next physical bay, not a world swap.
  const at=u=>{
    const t=THREE.MathUtils.smoothstep(u,.18,.82);
    return t===0?A:t===1?B:Object.fromEntries(Object.keys(A).map(k=>[k,mix(A[k],B[k],t)]));
  };
  for(let i=0;i<n;i++){
    const x0=left+i*bay,x1=x0+bay,cx=(x0+x1)*.5,P=at((i+.5)/n);
    const inset=.26,width=bay-inset*2,side=h-.08;
    const daylight=daylightAt(i);
    // Quieter flagstones visually connect the room floors. Staggered fine
    // grout and narrow edging create scale and rhythm without a raised seam.
    const paving=mix(P.stone,P.deep,.36),grout=mix(paving,P.deep,.62);
    grid(x0,x1,-h+.405,h-.405,2,2,(a,b,c,d)=>floor(a,b,c,d,paving));
    const seam=(a,b,c,d)=>floor(a,b,c,d,grout,1);
    const j=.018;
    seam(cx-j,cx+j,-h+.405,h-.405);
    seam(x0+.01,x0+.01+j,-h+.405,h-.405);
    seam(x0+.02,cx-.02,-.61,-.61+j);
    seam(cx+.02,x1-.02,.61,.61+j);
    // Wide stone footway stays open; thin, tactile mosaic runners line the
    // walls. Bay joints and lanes continue the temple's processional rhythm.
    for(const s of [-1,1]){
      const band=(a,b,c,layer=0)=>floor(x0+.04,x1-.04,s<0?-b:a,s<0?-a:b,c,layer);
      band(h-.38,side,P.deep);
      band(h-.405,h-.37,P.trim,1);
    }
    const rr=Math.min(.36,h*.14);
    if(i%2===0){
      floorShape([[cx-.57,0],[cx,rr],[cx+.57,0],[cx,-rr]],P.trim,2);
      floorShape([[cx-.38,0],[cx,rr*.61],[cx+.38,0],[cx,-rr*.61]],P.tile,3);
    }
    for(const s of [-1,1]){
      // A subtly darker plinth with recessed masonry joints, engaged piers
      // and a daylight-coloured upper course. Nothing protrudes into the
      // physics corridor; bevel tones are small face insets, not fake boxes.
      panel(s,x0+.025,x1-.025,.025,.67,P.deep);
      panel(s,x0+.025,x1-.025,.67,.77,P.trim,1);
      grid(x0+inset,x1-inset,.82,7.52,4,4,(a,b,c,d)=>panel(s,a,b,c,d,P.stone));
      panel(s,x0+.05,x0+inset-.025,.78,7.53,P.ash,1);
      panel(s,x1-inset+.025,x1-.05,.78,7.53,P.ash,1);
      panel(s,x0+.03,x1-.03,7.54,8.49,P.deep);
      panel(s,x0+.03,x1-.03,7.57,7.68,P.trim,1);
      // Narrow arched recess, articulated lower sill and bronze arch jamb.
      // Every other bay has the carved lamp; alternate bays keep masonry
      // quiet, rather than plastering the gallery with identical glows.
      if(sconceAt(i)){
        const r=Math.min(.9,width*.23),base=2.65,spring=5.1;
        const arch=(radius,bottom)=>[[cx-radius,bottom],[cx+radius,bottom],
          ...Array.from({length:9},(_,k)=>[cx+radius*Math.cos(Math.PI*k/8),spring+radius*Math.sin(Math.PI*k/8)])];
        wallShape(s,arch(r,base),P.trim,1);
        wallShape(s,arch(r-.095,base+.095),P.shadow,2);
        panel(s,cx-.20,cx+.20,3.16,4.6,P.lamp,3,true);
        panel(s,cx-.31,cx+.31,2.92,3.08,P.deep,3);
      }else{
        const w=Math.min(width*.20,1.1);
        for(const y of [2.3,4.0,5.7])panel(s,cx-w,cx+w,y,y+.022,P.deep,1);
        // Staggered shallow lintel courses rather than an empty flat box.
        panel(s,cx-.013,cx+.013,2.32,3.99,P.deep,1);
        panel(s,cx+w*.48-.013,cx+w*.48+.013,4.02,5.69,P.deep,1);
      }
    }
    // Ceiling coffers are shallow inset blue stone, bounded by the actual
    // roof. At the Landing end the last coffer is unpainted pale stone
    // and the lamp omitted, so the sheltered gallery gives way to the sky.
    // No hanging obstruction and no volumetric effect.
    ceiling(x0+.21,x1-.21,-h+.36,h-.36,P.deep);
    const coffer=daylight?P.ash:mix(P.tile,P.ash,.29);
    grid(x0+.42,x1-.42,-h+.60,h-.60,4,2,(a,b,c,d)=>ceiling(a,b,c,d,coffer,1));
    ceiling(x0+.49,x1-.49,-h+.64,-h+.72,mix(P.trim,P.ash,.23),2);
    ceiling(x0+.49,x1-.49,h-.72,h-.64,mix(P.trim,P.ash,.23),2);
    ceiling(x0+.53,x0+.66,-h+.72,h-.72,P.trim,2);
    ceiling(x1-.66,x1-.53,-h+.72,h-.72,P.trim,2);
  }
  // Each threshold is a thick-wall jamb and lintel read from the room.
  // All vertical frame pieces sit on the wall *outside* the aperture; the
  // lintel begins at actual roof height. The flat bevel courses stay inside
  // the existing 1.3m wall depth and don't imply a step or hidden route.
  for(const [s,P] of [[-1,A],[1,B]]){
    for(const t of [-1,1]){
      const zz=(a,b)=>t<0?[-h-b,-h-a]:[h+a,h+b];
      const jamb=(a,b,y0,y1,c,layer=0)=>front(s,...zz(a,b),y0,y1,c,layer);
      jamb(.016,.65,.02,8.50,P.deep);
      jamb(.075,.55,.70,7.68,P.ash,1);
      jamb(.085,.16,.73,7.52,P.trim,2);
      jamb(.018,.65,.10,.63,P.stone,1);
      jamb(.018,.65,7.70,8.48,P.stone,1);
      jamb(.018,.65,7.76,7.88,P.trim,2);
    }
    front(s,-h-.65,h+.65,8.50,9.18,P.deep);
    front(s,-h-.59,h+.59,8.58,9.00,P.ash,1);
    front(s,-h-.58,h+.58,8.64,8.75,P.trim,2);
    // Thin crosswise sill and compass inset; no raised threshold and no
    // new texture/sign atlas. Original named room signs remain authoritative.
    const x=s*(L/2-.40);
    floor(x-.10,x+.10,-h+.13,h-.13,P.deep,2);
    floor(x-.035,x+.035,-h+.15,h-.15,P.trim,3);
    const m=s*(L/2-1.45),r=.36;
    floorShape([[m-.50,0],[m,-r],[m+.50,0],[m,r]],P.trim,4);
    floorShape([[m-.32,0],[m,-r*.61],[m+.32,0],[m,r*.61]],P.tile,5);
  }
  return finish();
}
