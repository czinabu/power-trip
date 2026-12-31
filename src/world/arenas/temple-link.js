// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The continuous Hall / Training section uses the authored wings as local
// room builds. They share one physical arena, collision registry and clock.
import * as THREE from 'three';
import { G, shared, solids, pillars } from '../../state.js';
import { HUBS, SIDE_OUT } from '../../data/hub.js';
import { LINK, LINK_CORRIDOR, linkedLayout, linkedPassages } from '../../data/temple-link.js';
import { themeFor } from '../../data/worlds.js';
import { buildTythonArena, buildTythonStaticSteps } from './tython.js';
import { remodel, LOOK_OLD } from '../remodel.js';
import { raiseRoom } from '../headroom.js';
import { arenaKit } from './kit.js';
import { solidsChanged } from '../collision.js';
import { paintFloor } from '../paint.js';
import { groundPlanSlowly } from '../groundplan.js';
import { qualityLevel } from '../../engine/quality.js';
import { through } from '../../engine/slowly.js';
import { toonGround, bakeArena } from '../ink.js';
import { buildTempleHomeStatic, templeFolkReady, stepTempleFolkPreparation, setFolkRoomResident, cancelTempleFolkPreparation, templeFolkStats } from './tython-folk.js';
import { remodelTythonSteps } from './tython-look.js';
import { createTempleSession } from '../temple-session.js';
import * as detail from '../temple-room-stream.js';
import {buildFullTemple,setupFullStream,tickFullStream} from './temple-full.js';
import {templeFolkMemory} from './tython-folk.js';
import {setSurfaces} from '../surface.js';
import {DRESS,dressKind} from '../dress.js';
import { withRoomBuild, installRoomRecords, detachRoomAutoSources, bakeForRoom, ownerStats, releaseInactiveStaticProof } from '../temple-room-owner.js';

const OPEN={hall:'e',training:'w'}, HEIGHT={hall:44,training:28}, APERTURE={hall:9.6,training:6.6}, DOOR_HEIGHT={hall:14,training:10};
const FLOOR_ART=new Map();
const stone=c=>new THREE.MeshStandardMaterial({color:c,roughness:.91,metalness:.04});
function* roomFloor(wing,R,T,group){
  // Keep the original room's tile, authored ground plan and warm lamplight,
  // not a stretched 344m hall texture over the Training parquet.
  // Its picture is painted from where things stand, so the one from the last
  // visit still holds while nothing has moved. A new one is painted and sent
  // to the graphics card a piece at a time (a generator: engine/slowly.js).
  let A=FLOOR_ART.get(wing);
  const W=R.half*2, extent=W+6;
  if(!A){
    A={map:paintFloor(T.floor),plan:{key:'temple-link:'+wing,tex:{value:null},size:{value:new THREE.Vector2(W,W)},origin:{value:new THREE.Vector2(R.x,R.z)}}};
    FLOOR_ART.set(wing,A);yield;
  }
  const stands=[qualityLevel(),...solids.map(s=>[s.x,s.z,s.r,s.hx,s.hz,s.h,s.y0,s.box,s.mound]),...(shared.groundPools||[]).map(p=>[p.x,p.z,p.r,p.a,p.color])].join();
  if(A.T!==T||A.stands!==stands){
    const {tex,puddles}=yield* groundPlanSlowly(T,W,W);
    A.plan.tex.value?.dispose();A.plan.tex.value=tex;A.T=T;A.stands=stands;A.puddles=puddles;
  }
  shared.puddles=A.puddles;
  A.map.repeat.set(extent/9,extent/9);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(extent,extent,8,8),toonGround(0xffffff,{map:A.map,surf:T.surf,plan:A.plan}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.userData.noBake=true;floor.userData.passThrough=true;group.add(floor);
}
function roomBoundary(wing,R,T){
  const H=R.half+3, h=HEIGHT[wing], K=arenaKit(), p=T.pal;
  // The original sanctum stood beyond a movement clamp. Its drawn walls are
  // decoration in ordinary arenas, so explicit colliders take over here.
  for(const [side,[dx,dz]] of Object.entries(SIDE_OUT)){
    const open=side===OPEN[wing], half=open?LINK_CORRIDOR.half:0;
    const add=(v0,v1)=>{if(v1<=v0)return;const c=(v0+v1)/2, r=(v1-v0)/2;
      solids.push({x:dx*(H+1)+(dz?c:0),z:dz*(H+1)+(dx?c:0),hx:dx?1:r,hz:dz?1:r,h,box:true,templeWall:true});};
    if(open){add(-H-2,-half);add(half,H+2);
      // The two original openings differ slightly in width. Real ivory
      // jambs neck each doorway down to the common corridor aperture.
      const width=APERTURE[wing]/2-half, gh=DOOR_HEIGHT[wing];
      for(const s of [-1,1]) if(width>0.01){const c=s*(half+width/2);
        const m=K.deco(new THREE.BoxGeometry(dx?2:width,gh,dz?2:width),stone(p.wall??0xa89f8c),dx*(H+1)+(dz?c:0),gh/2,dz*(H+1)+(dx?c:0));m.userData.passThrough=true;}
      // Close the upper part of the original taller arch with a real lintel
      // above the connector's roof. The pathway stays 8.5m high.
      const lintel=K.deco(new THREE.BoxGeometry(dx?2:half*2,gh-8.5,dz?2:half*2),stone(p.wall??0xa89f8c),dx*(H+1),(gh+8.5)/2,dz*(H+1));lintel.userData.passThrough=true;
      const band=K.deco(new THREE.BoxGeometry(dx?2.1:half*2+.1,.24,dz?2.1:half*2+.1),stone(p.trim??0xd8b860),dx*(H+1),8.65,dz*(H+1));band.userData.passThrough=true;
      K.slab(dx*(H+1),dz*(H+1),dx?1:half,dz?1:half,8.5,h,{templeWall:true});
    } else add(-H-2,H+2);
  }
}
function corridor(root,T){
  const C=LINK_CORRIDOR, x0=C.x0, x1=C.x1, len=x1-x0, z=C.z, h=C.half, cx=(x0+x1)/2;
  const group=new THREE.Group();group.name='Temple connecting gallery';root.add(group);
  const old=shared.arenaGroup;shared.arenaGroup=group;
  try{
    const K=arenaKit(), p=T.pal, ivory=stone(p.stone??0xd6cfbe), dark=stone(p.wall??0xa89f8c), gold=stone(p.trim??0xd8b860), blue=stone(p.tile??0x41677f);
    const flat=(w,d,x,z,mat,y=.006)=>{const m=K.deco(new THREE.PlaneGeometry(w,d),mat,x,y,z,-Math.PI/2);m.userData.passThrough=true;return m;};
    // Faces meet at the same y=0 walking datum as both original floors.
    const floor=K.deco(new THREE.BoxGeometry(len+.12,.26,h*2+2),dark,cx,-.13,z);floor.userData.passThrough=true;
    for(let i=0;i<Math.ceil(len/2);i++){
      const a=x0+(i+.5)*len/Math.ceil(len/2); flat(len/Math.ceil(len/2)-.035,h*2,a,z,ivory);
      if(i%3===1){const m=K.deco(new THREE.PlaneGeometry(.55,.55),blue,a,.011,z,-Math.PI/2,0,Math.PI/4);m.userData.passThrough=true;}
    }
    for(const s of [-1,1]){
      K.box(cx,z+s*(h+.65),len/2+.06,.65,10.5,dark);
      flat(len,.12,cx,z+s*(h-.2),gold,.016);
      for(let x=x0+2.7;x<x1-2.5;x+=6){
        const col=K.deco(new THREE.BoxGeometry(.48,8.5,.43),ivory,x,4.25,z+s*(h+.03));col.userData.passThrough=true;
        const band=K.deco(new THREE.BoxGeometry(.6,.18,.48),gold,x,2.2,z+s*(h-.02));band.userData.passThrough=true;
        const light=K.deco(new THREE.BoxGeometry(.25,1.05,.12),new THREE.MeshStandardMaterial({color:0xe4bf80,emissive:0xd6aa62,emissiveIntensity:.62,roughness:.5}),x,4.1,z+s*(h-.25));light.userData.passThrough=true;
      }
    }
    const roof=K.deco(new THREE.BoxGeometry(len+.18,.8,h*2+2.6),ivory,cx,8.9,z);roof.userData.passThrough=true;
    K.slab(cx,z,len/2+.09,h+1.3,8.5,9.3,{templeWall:true});
    for(let x=x0+2.7;x<x1-2.5;x+=6){const rib=K.deco(new THREE.BoxGeometry(.55,.45,h*2),gold,x,8.35,z);rib.userData.passThrough=true;}
  } finally {shared.arenaGroup=old;}
  return group;
}
export function buildLinkedTemple(L){
  if(L.templeStream==='full')return buildFullTemple(L,roomFloor);
  const root=shared.arenaGroup, globalHalf=shared.arenaHalf, globalHalfZ=shared.arenaHalfZ, globalLevel=shared.arenaLevel;
  const contexts={}, hallT=themeFor(HUBS.temple.wings.hall.level);
  const rooms=shared.templeRooms={root,rooms:contexts,active:L.entryWing||'hall',corridor:null,stream:L.templeStream||null};
  // The broad base remains below the local room floors (outside views still
  // see ground), but never fights their authored floor textures or heights.
  if(shared.floorMesh) shared.floorMesh.position.y=-.055;
  let append=false;
  for(const [wing,R] of Object.entries(LINK)){
    const W=HUBS.temple.wings[wing], T=themeFor(W.level), container=new THREE.Group(), local=new THREE.Group();
    container.name='Temple wing: '+wing;local.name='Authored '+wing;container.add(local);root.add(container);
    const room=contexts[wing]={container,local,theme:T,half:R.half,level:W.level,stageTimes:{}};
    const stage=(name,fn)=>{const start=performance.now();try{return fn();}finally{room.stageTimes[name]=performance.now()-start;}};
    const records=withRoomBuild(room,()=>{
      const LP={...W.level,pal:T.pal,linkedRoom:true,linkedDoors:[OPEN[wing]],linkOrigin:{x:R.x,z:R.z},linkAppend:append,linkStage:stage};
      buildTythonArena(LP);stage('boundary',()=>roomBoundary(wing,R,T));
      if(!shared.auditBuild){stage('remodel',()=>remodel(LP,T));stage('raiseRoom',()=>raiseRoom(local,LP.layout));}
      stage('roomFloor',()=>through(roomFloor(wing,R,T,local)));
    });
    installRoomRecords(room,records,R);
    local.position.set(R.x,0,R.z);local.updateMatrixWorld(true);append=true;
  }
  shared.arenaGroup=root;shared.arenaHalf=globalHalf;shared.arenaHalfZ=globalHalfZ;shared.arenaLevel=globalLevel;
  shared.anchors=shared.groundPools=null;rooms.corridor=corridor(root,hallT);solidsChanged();setLinkedRoom(rooms.active);
}
// Bake each wing in a world-identity container, after its authored child has
// been translated. This preserves camera prop positions, grouping and the
// live local animation transforms without double translation.
export function finishLinkedTemple(T){
  const S=shared.templeRooms;if(!S)return null;
  let meshes=0,calls=0;
  for(const R of [...Object.values(S.rooms).filter(r=>!r.initialBuild).map(r=>({group:r.container,T:r.theme,owner:r})),...(S.corridor?[{group:S.corridor,T}]:[])]){
    const t0=performance.now(),oldDress=DRESS.kind;let b;
    try{if(S.stream==='full'&&R.owner){setSurfaces(R.T);DRESS.kind=dressKind(R.T.floor?.kind,R.owner.level.layout);}
      b=R.owner?bakeForRoom(R.owner,()=>bakeArena(R.group,R.T.ink??.045,false,!!R.T.surf)):bakeArena(R.group,R.T.ink??.045,false,!!R.T.surf);
    }finally{if(S.stream==='full'){setSurfaces(T);DRESS.kind=oldDress;}}
    if(R.owner)R.owner.stageTimes.bake=performance.now()-t0;meshes+=b.meshes;calls+=b.calls;R.group.userData.noBake=true;
  }
  const b=bakeArena(S.root,T.ink??.045,false,!!T.surf);
  if(S.stream==='pair')setupPairStream(S);else if(S.stream==='full')setupFullStream(S);
  return {meshes:meshes+b.meshes,calls:calls+b.calls};
}
export function setLinkedRoom(wing){const S=shared.templeRooms;if(!S||!S.rooms[wing])return;if(S.session&&!S.session.activate(wing))return;S.active=wing;S.animKey=null;shared.hubAnim=S.rooms[wing].anims;}
export function updateLinkedRooms(dt,p,input={}){
 const S=shared.templeRooms;if(!S)return null;
 if(S.stream==='full')return tickFullStream(S,dt,p,input);
 const next=S.session?.tick({pos:p,...input});

  const near=Math.abs(p.x-LINK_CORRIDOR.split)<35&&Math.abs(p.z)<20, key=near?'both':S.active;
  if(S.animKey!==key){S.animKey=key;shared.hubAnim=near?Object.values(S.rooms).flatMap(r=>r.anims):S.rooms[S.active].anims;}
  return next;
}
export const linkedStreamReady=wing=>shared.templeRooms?.session?shared.templeRooms.session.ready(wing):!!shared.templeRooms?.rooms[wing];
export const requestLinkedStream=wing=>!!shared.templeRooms?.session?.requestRoom(wing);
export const cancelLinkedStream=()=>shared.templeRooms?.session?.cancelTravel();
function pairProxy(S,wing,R){
 const shell=new THREE.Group();shell.name='Room cold shell: '+wing;shell.userData.noBake=true;shell.userData.passThrough=true;
 const mat=stone(R.theme.pal.wall??0xa89f8c);
 for(const c of R.records.solids.filter(s=>s.templeWall&&s.box)){
   const y0=c.y0||0,h=c.h-y0;if(h<=0)continue;
   const m=new THREE.Mesh(new THREE.BoxGeometry(c.hx*2,h,c.hz*2),mat);m.position.set(c.x,y0+h/2,c.z);shell.add(m);
 }
 shell.visible=false;S.root.add(shell);
 const x=wing==='hall'?LINK_CORRIDOR.x0:LINK_CORRIDOR.x1;
 const gate=new THREE.Mesh(new THREE.BoxGeometry(.52,8.5,LINK_CORRIDOR.half*2),stone(R.theme.pal.stoneD??0xb2a99a));gate.name=wing+' physical readiness gate';gate.position.set(x,4.25,0);gate.userData.noBake=true;gate.userData.passThrough=true;gate.visible=false;S.root.add(gate);
 // Permanent record is above the flight ceiling when open, low collision
 // slab matching the displayed door when closed. Never add/remove identity.
 const gateSolid={x,z:0,hx:.26,hz:LINK_CORRIDOR.half,h:110,y0:100,box:true,live:true,templeGate:true,matter:'stone'};
 solids.push(gateSolid);solidsChanged();return {shell,gate,gateSolid};
}
function setupPairStream(S){
 const layout=LINK,passages=linkedPassages({templeStream:'pair'}),failures=new Set();
 for(const [wing,R] of Object.entries(S.rooms)){
   R.detailReleased=false;R.bakeTheme=S.rooms.hall.theme;R.portal=pairProxy(S,wing,R);
   R.makeRaw=function*(ctx){
     const LP={...R.level,pal:R.theme.pal,linkedRoom:true,linkedDoors:[OPEN[wing]],linkOrigin:{x:layout[wing].x,z:layout[wing].z},linkAppend:true};
     yield* buildTythonStaticSteps(LP,buildTempleHomeStatic);
     roomBoundary(wing,layout[wing],R.theme);yield;
     if(!shared.auditBuild&&!LOOK_OLD)yield* remodelTythonSteps(ctx.local,shared.anchors||{},R.theme);
     if(!shared.auditBuild)raiseRoom(ctx.local,LP.layout);
   };
 }
 let activeInputs={};
 S.streamInfo={lastRelease:null,failures:[],get statuses(){return Object.fromEntries(Object.entries(S.rooms).map(([w,r])=>[w,detail.streamStats(r)]));}};
 const adapter={
   status(w){const R=S.rooms[w];return failures.has(w)?'failed':detail.ready(R)?'ready':detail.streamPhase(R)==='released'?'cold':'building';},
   acquire(w){detail.acquire(S.rooms[w]);},
   step(w,deadline){try{return detail.step(S.rooms[w],deadline)?'ready':'pending';}catch(e){failures.add(w);S.streamInfo.failures.push({wing:w,error:String(e)});return 'failed';}},
   cancel(w){detail.cancel(S.rooms[w]);},
   release(w){const R=S.rooms[w],out=detail.release(R);if(!out)return false;R.portal.shell.visible=true;S.streamInfo.lastRelease={wing:w,...out};return true;},
   gate(w,open){const R=S.rooms[w],{shell,gate,gateSolid}=R.portal;
     if(!open){
       const p=activeInputs.pos,peers=activeInputs.peers||[];
       if([p,...peers].some(q=>q&&Number.isFinite(q.x)&&Math.abs(q.x-gate.position.x)<1.5&&Math.abs(q.z)<LINK_CORRIDOR.half+1.2))return false;
     }
     gate.visible=!open;gateSolid.y0=open?100:0;gateSolid.h=open?110:8.5;solidsChanged();
     if(open)shell.visible=false;return true;
   }
 };
 S.session=createTempleSession({layout,passages,active:S.active,adapter,portApproach:40,portRetain:48,budgetMs:3});
 // Keep inputs available to the physical gate interlock for this same tick.
 const raw=S.session.tick;S.session.tick=input=>{activeInputs=input;return raw(input);};
}


// The owner proof is available only to the explicit private diagnostic URL.
export function captureLinkedAutoOwners(){const S=shared.templeRooms;if(!S||shared.auditBuild)return;S.detachedAuto=detachRoomAutoSources(S.rooms);}
export function templeOwnerProof(){const S=shared.templeRooms;if(!S)return null;return {active:S.active,detachedAuto:S.detachedAuto||0,stream:S.session?.stats(),streamInfo:S.streamInfo,folk:templeFolkStats(),folkMemory:S.stream==='full'?templeFolkMemory():null,prewarm:S.prewarm,rooms:Object.fromEntries(Object.entries(S.rooms).map(([k,r])=>[k,{...ownerStats(r),stageTimes:r.stageTimes}]))};}
if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('templeLifecycleProof')==='1'){
 Object.defineProperty(window,'TEMPLE_OWNER_PROOF',{value:Object.freeze({stats:templeOwnerProof,release:releaseInactiveStaticProof})});
}
