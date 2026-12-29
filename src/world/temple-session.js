// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Room residency orchestration. Rendering/build adapters each own their
// resources and collision; no global arena context survives a scheduler tick.
import { planTempleResidency } from './temple-residency.js';
import { linkedRoomAtPosition } from '../data/temple-layout.js';
const known=(layout,wing)=>wing!=null&&Object.prototype.hasOwnProperty.call(layout,wing);
const abs=Math.abs;
function adjacentRoom(p,w){return p.a===w?p.b:p.b===w?p.a:null;}
function inPassage(p,q,pad=2){
 const t=p.axis==='x'?q.x:q.z, along=p.axis==='x'?q.z:q.x;
 return t>=p.lo-pad&&t<=p.hi+pad&&abs(along-p.along)<=p.half+pad;
}
function closeToRoom(layout,w,p,pad=2){const r=layout[w];return !!r&&abs(p.x-r.x)<=r.half+3+pad&&abs(p.z-r.z)<=r.half+3+pad;}
export function protectedTempleRooms({layout,passages,active,pos,peers=[],pins=[],view=null,resident=[]}){
 const safe=new Set([active,...pins.filter(w=>known(layout,w))]);
 const protectPoint=(p,room)=>{
   if(known(layout,room))safe.add(room);
   if(!p||![p.x,p.z].every(Number.isFinite))return;
   for(const [w] of Object.entries(layout))if(closeToRoom(layout,w,p))safe.add(w);
   for(const c of passages)if(inPassage(c,p)){safe.add(c.a);safe.add(c.b);}
 };
 protectPoint(pos,active);
 for(const p of peers)protectPoint(p,p.room);
 // Conservative visibility guard for already resident neighbors. Only retain
 // distant detail when the camera faces its actual portal aperture. Opposite
 // closed corridors and rooms outside the current sight cone may go cold.
 if(view&&[view.x,view.z,view.dx,view.dz].every(Number.isFinite)){
   const len=Math.hypot(view.dx,view.dz)||1;
   for(const c of passages){
     const w=adjacentRoom(c,active);
     if(!w||!resident.includes(w))continue;
     const edge=c.a===active?c.lo:c.hi;
     const x=c.axis==='x'?edge:c.along,z=c.axis==='x'?c.along:edge;
     const dx=x-view.x,dz=z-view.z,d=Math.hypot(dx,dz);
     if(d<4||(d>0&&(dx*view.dx+dz*view.dz)/(d*len)>Math.cos(Math.PI/3+Math.atan2(c.half,d))))safe.add(w);
   }
 }
 return [...safe];
}
// Adapter interface: status(wing) -> 'cold'|'building'|'ready'|'failed';
// acquire/step/cancel/release are explicit owner operations. Gate open only
// after complete render+collision+actor readiness; gate close may refuse
// when occupied. The scheduler never teleports or writes game state.
export function createTempleSession({layout,passages,active,adapter,maxDetailed=2,portApproach=36,portRetain=48,budgetMs=3,now=()=>performance.now()}){
 if(!known(layout,active))throw Error('Unknown active temple room');
 let requested=null, destroyed=false,lastPlan=null;
 const stats={ticks:0,overruns:0,maxMs:0,maxStepMs:0,releases:0,requests:0,cancelled:0,failures:0,lastMs:0};
 const names=Object.keys(layout), open=new Set();
 const ready=w=>known(layout,w)&&adapter.status(w)==='ready';
 const syncGate=(w,want)=>{
   if(want===open.has(w))return true;
   if(adapter.gate(w,want)===false)return false;
   if(want)open.add(w);else open.delete(w);return true;
 };
 const acquire=w=>{
   if(adapter.status(w)!=='cold')return;
   adapter.acquire(w);stats.requests++;
 };
 // Entry room is built synchronously by the normal initial arena load. Its
 // existing ready detail is adopted, not discarded/rebuilt.
 for(const w of names)if(ready(w))syncGate(w,true);
 function tick({pos,peers=[],pins=[],view=null,allowTransition=true}){
   if(destroyed)return {active,ready:false,plan:lastPlan};
   const t0=now(), residents=names.filter(ready), building=names.filter(w=>adapter.status(w)==='building');
   const protectedRooms=protectedTempleRooms({layout,passages,active,pos,peers,pins:requested?[...pins,requested]:pins,view,resident:residents});
   const plan=lastPlan=planTempleResidency({active,pos,layout,passages,resident:residents,inFlight:building,pinned:protectedRooms,maxDetailed,portApproach,portRetain});
   // Never revoke a protected or occupied room. Gate close is an actual
   // physical/visual adapter operation, which can refuse if blocked.
   for(const w of plan.cancel)if(now()-t0<budgetMs){adapter.cancel(w);stats.cancelled++;}
   for(const w of plan.release){
     if(now()-t0>=budgetMs)break;
     if(!syncGate(w,false))continue;
     if(adapter.release(w)!==false)stats.releases++;
     else if(ready(w))syncGate(w,true);
   }
   // Avoid temporarily exceeding optional detail cap when an old neighbor
   // refused to unload; required occupied/action/visible rooms may exceed
   // it, reported by overBudget instead of deleting live state.
   for(const w of plan.acquire){
     if(now()-t0>=budgetMs)break;
     const occupied=names.filter(x=>ready(x)||adapter.status(x)==='building').length;
     if(occupied>=maxDetailed&&!plan.protected.includes(w))continue;
     acquire(w);
   }
   // Current room, explicit travel and occupied/visible rooms first.
   const order=[active,requested,...plan.protected,...plan.keep].filter((w,i,a)=>known(layout,w)&&a.indexOf(w)===i);
   for(const w of order){
     if(now()-t0>=budgetMs)break;
     if(adapter.status(w)!=='building')continue;
     const before=now(), result=adapter.step(w,t0+budgetMs), spent=now()-before;
     stats.maxStepMs=Math.max(stats.maxStepMs,spent);
     if(result==='failed')stats.failures++;
     if(ready(w))syncGate(w,true);
   }
   if(allowTransition&&pos){
     const to=linkedRoomAtPosition(pos,active,passages);
     if(to!==active&&ready(to)&&open.has(to))active=to;
   }
   const ms=now()-t0;stats.ticks++;stats.lastMs=ms;stats.maxMs=Math.max(stats.maxMs,ms);if(ms>budgetMs)stats.overruns++;
   return {active,ready:ready(active),plan,travelReady:!!requested&&ready(requested)&&open.has(requested)};
 }
 return {
   tick,ready,
   requestRoom(w){if(!known(layout,w))return false;requested=w;return true;},
   cancelTravel(){requested=null;},
   activate(w){if(!ready(w)||!open.has(w))return false;active=w;requested=null;return true;},
   get active(){return active;},
   get requested(){return requested;},
   stats(){return {...stats,active,requested,resident:names.filter(ready),inFlight:names.filter(w=>adapter.status(w)==='building'),failed:names.filter(w=>adapter.status(w)==='failed'),open:[...open],plan:lastPlan};},
   destroy(){destroyed=true;requested=null;for(const w of names)if(adapter.status(w)==='building')adapter.cancel(w);}
 };
}
