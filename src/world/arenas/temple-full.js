// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Private streamed complex: permanent physical shell, actual room detail
// ownership, first-visit collision and actor readiness before door opens.
import * as THREE from 'three';
import {shared,solids} from '../../state.js';
import {HUBS} from '../../data/hub.js';
import {linkedLayout,linkedPassages} from '../../data/temple-link.js';
import {themeFor} from '../../data/worlds.js';
import {buildTempleShell,roomDoors,setRoomShellDetailed,setPassageGate} from './temple-shell.js';
import {decorateTemplePassage} from './temple-passage-look.js';
import {buildTythonArena,buildTythonStaticSteps} from './tython.js';
import {remodel,LOOK_OLD} from '../remodel.js';
import {remodelTythonSteps} from './tython-look.js';
import {raiseRoom} from '../headroom.js';
import {withRoomBuild,installRoomRecords} from '../temple-room-owner.js';
import {solidsChanged} from '../collision.js';
import {autoSolidSteps} from '../autosolid.js';
import {nameSolids,matterOf} from '../matter.js';
import {patchNav,patchNavSteps} from '../../enemies/nav.js';
import {hubGrowth} from '../../game/hub-growth.js';
import {queueLinkedGrowth} from './growth-kit.js';
import {buildTempleHomeStatic,templeFolk,prewarmTempleFolkModels,templeFolkReady,stepTempleFolkPreparation} from './tython-folk.js';
import {renderer} from '../../engine/renderer.js';
import {createTempleSession} from '../temple-session.js';
import * as detail from '../temple-room-stream.js';

export function buildFullTemple(L,roomFloor){
 const root=shared.arenaGroup,layout=linkedLayout({templeStream:'full'}),passages=linkedPassages({templeStream:'full'}),active=layout[L.entryWing]?L.entryWing:'hall';
 const contexts={},S=shared.templeRooms={root,rooms:contexts,active,stream:'full',layout,passages,corridor:null,roomFloor};
 if(shared.floorMesh)shared.floorMesh.position.y=-.055;
 S.shell=buildTempleShell(root,layout,passages,decorateTemplePassage);
 for(const [wing,R] of Object.entries(layout)){
   const W=HUBS.temple.wings[wing],T=themeFor(W.level),container=new THREE.Group(),local=new THREE.Group(),actors=new THREE.Group();
   container.name='Temple wing: '+wing;local.name='Authored '+wing;actors.name='Stable actors '+wing;actors.userData.noBake=true;actors.userData.templePersistent=true;
   local.position.set(R.x,0,R.z);actors.position.copy(local.position);container.add(local,actors);root.add(container);
   const owner=contexts[wing]={wing,container,local,actors,theme:T,bakeTheme:T,half:R.half,level:W.level,origin:R,stageTimes:{},records:{solids:[],pillars:[],spots:[],anims:[]},anims:[],solidCount:0,initialBuild:wing!==active,detailReleased:wing!==active};
   if(wing!==active){container.visible=false;container.userData.noBake=true;continue;}
   local.position.set(0,0,0);
   const stage=(name,fn)=>{const t=performance.now();try{return fn();}finally{owner.stageTimes[name]=performance.now()-t;}};
   const records=withRoomBuild(owner,()=>{
     const LP={...W.level,pal:T.pal,linkedRoom:true,linkedDoors:Object.keys(roomDoors(wing,passages)),linkOrigin:{x:R.x,z:R.z},linkAppend:false,linkStage:stage};
     buildTythonArena(LP);
     if(!shared.auditBuild){stage('remodel',()=>remodel(LP,T));stage('raiseRoom',()=>raiseRoom(local,LP.layout));}
     stage('roomFloor',()=>roomFloor(wing,R,T,local));
   });
   installRoomRecords(owner,records,R);
   local.position.set(R.x,0,R.z);local.updateMatrixWorld(true);
 }
 S.growth=hubGrowth('temple');
 S.prewarm=prewarmTempleFolkModels(S.growth,Object.keys(layout).filter(w=>w!==active));
 shared.anchors=shared.groundPools=null;shared.hubAnim=S.rooms[active].anims;solidsChanged();
 return S;
}
function roomRecipe(S,wing,R){
 R.makeRaw=function*(ctx){
   const LP={...R.level,pal:R.theme.pal,linkedRoom:true,linkedDoors:Object.keys(roomDoors(wing,S.passages)),linkOrigin:{x:R.origin.x,z:R.origin.z},linkAppend:true,staticGrowth:S.growth};
   if(R.initialBuild)LP.staticDeeds=(jobs,dim)=>{ctx.deeds={jobs,dim};};
   yield* buildTythonStaticSteps(LP,(key,st)=>{ctx.homeData=buildTempleHomeStatic(key,st);});
   if(!shared.auditBuild&&!LOOK_OLD)yield* remodelTythonSteps(ctx.local,shared.anchors||{},R.theme);
   if(!shared.auditBuild)raiseRoom(ctx.local,LP.layout);yield;
   // The floor's picture goes to the graphics card in a step of its own, not in the frame the room is first seen.
   if(R.initialBuild){const sheet=S.roomFloor(wing,R.origin,R.theme,ctx.local);if(sheet){yield;renderer.initTexture(sheet);}}
 };
 R.finishRawSteps=function*(ctx){
   // Local copies stand in for permanent walls during the coverage pass.
   // They are removed before the room records are installed.
   const localShell=S.shell.rooms[wing].records.map(c=>({...c,x:c.x-R.origin.x,z:c.z-R.origin.z}));
   solids.push(...localShell);solidsChanged();
   const generated=yield* autoSolidSteps(ctx.local,{list:solids,hx:R.half+3,hz:R.half+3});
   const gone=new Set(localShell);
   for(let i=solids.length-1;i>=0;i--)if(gone.has(solids[i]))solids.splice(i,1);
   nameSolids(ctx.local,solids);
   const auto=new Set(generated);let detached=0;
   for(let i=0;i<solids.length;i++)if(auto.has(solids[i])){
     const c=solids[i];solids[i]={...c,matter:matterOf(c)};detached++;
   }
   ctx.detachedAuto=detached;solidsChanged();yield;
 };
 R.publishCold=ctx=>{
   // Commit stable numeric physics only once, before gate opens. Live
   // actors retain the actual cached body and original logical identity.
   const records={solids:ctx.solids,pillars:ctx.pillars,spots:ctx.spots,anims:ctx.anims||[]};
   installRoomRecords(R,records,R.origin);
   for(const c of records.solids)if(c.auto&&!c.live){Object.freeze(c);shared.autoSolids.push(c);}
   S.detachedAuto=(S.detachedAuto||0)+(ctx.detachedAuto||0);
   templeFolk(wing,'temple',S.growth,{append:true,origin:R.origin,room:wing,actorParent:R.actors,deferFolk:true,homeData:ctx.homeData||[]});
   if(ctx.deeds)queueLinkedGrowth(R,ctx.deeds.jobs,ctx.deeds.dim);
   R.navJob=patchNavSteps(R.origin.x,R.origin.z,R.half+5);
 };
}
export function setupFullStream(S){
 const failures=new Set(),{layout,passages}=S;
 let inputs={};
 for(const [wing,R] of Object.entries(S.rooms))roomRecipe(S,wing,R);
 S.streamInfo={lastRelease:null,failures:[],get statuses(){return Object.fromEntries(Object.entries(S.rooms).map(([w,r])=>[w,detail.streamStats(r)]));}};
 const adapter={
   status(w){const R=S.rooms[w];if(failures.has(w))return 'failed';if(detail.ready(R))return templeFolkReady(w)&&!R.navJob?'ready':'building';return detail.streamPhase(R)==='released'?'cold':'building';},
   acquire(w){detail.acquire(S.rooms[w]);},
   step(w,deadline){const R=S.rooms[w];try{
     if(!detail.ready(R)){detail.step(R,deadline);return 'pending';}
     if(R.navJob){do{const r=R.navJob.next();if(r.done){R.navJob=null;break;}}while(performance.now()<deadline);return 'pending';}
     if(!templeFolkReady(w))stepTempleFolkPreparation(w,deadline);
     return this.status(w)==='ready'?'ready':'pending';
   }catch(e){failures.add(w);S.streamInfo.failures.push({wing:w,error:String(e)});return 'failed';}},
   cancel(w){const R=S.rooms[w];if(!detail.ready(R))detail.cancel(R);},
   release(w){const R=S.rooms[w],out=detail.release(R);if(!out)return false;R.container.visible=false;setRoomShellDetailed(S.shell,w,false);S.streamInfo.lastRelease={wing:w,...out};return true;},
   gate(w,open){
     const R=S.rooms[w],links=passages.filter(c=>c.a===w||c.b===w);
     if(!open)for(const c of links){
       const edge=c.a===w?c.lo:c.hi;
       for(const p of [inputs.pos,...(inputs.peers||[])])if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)){
         const t=c.axis==='x'?p.x:p.z,v=c.axis==='x'?p.z:p.x;
         if(Math.abs(t-edge)<2&&Math.abs(v-c.along)<c.half+1.2)return false;
       }
     }
     for(const c of links){const edge=c.a===w?c.lo:c.hi;
       setPassageGate(S.shell,c,w,open);patchNav(c.axis==='x'?edge:c.along,c.axis==='x'?c.along:edge,c.half+2);
     }
     if(open){R.container.visible=true;setRoomShellDetailed(S.shell,w,true);}return true;
   }
 };
 S.session=createTempleSession({layout,passages,active:S.active,adapter,portApproach:44,portRetain:52,budgetMs:6});
 const raw=S.session.tick;S.session.tick=input=>{inputs=input;return raw(input);};
}
export function tickFullStream(S,dt,p,input){
 // Once a cold room's static/physics has published, finish its actor/nav
 // preparation rather than cancel and lose a prewarmed identity halfway.
 const unfinished=Object.entries(S.rooms).filter(([w,r])=>!r.initialBuild&&detail.ready(r)&&(!templeFolkReady(w)||r.navJob)).map(([w])=>w);
 const next=S.session?.tick({pos:p,...input,pins:[...(input.pins||[]),...unfinished]});
 const active=[S.active];
 for(const c of S.passages){const w=c.a===S.active?c.b:c.b===S.active?c.a:null;
   if(!w||!S.session?.ready(w))continue;
   const t=c.axis==='x'?p.x:p.z,v=c.axis==='x'?p.z:p.x;
   if(Math.abs(t-(c.lo+c.hi)/2)<35&&Math.abs(v-c.along)<20)active.push(w);
 }
 const key=active.map(w=>w+':'+S.rooms[w].anims.length).join('|');
 if(S.animKey!==key){S.animKey=key;shared.hubAnim=active.flatMap(w=>S.rooms[w].anims);}
 return next;
}
