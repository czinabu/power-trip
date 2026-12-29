// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Experimental pure residency planner. Geometry and physics are owned by
// a separate adapter; a selection never itself removes collision or actors.
import { TEMPLE_LAYOUT, TEMPLE_PASSAGES, distanceToPort } from '../data/temple-layout.js';
const known=(room,layout)=>Object.prototype.hasOwnProperty.call(layout,room);
export function planTempleResidency({
 active,pos,resident=[],inFlight=[],visible=[],pinned=[],portApproach=26,portRetain=44,maxDetailed=2,
 layout=TEMPLE_LAYOUT,passages=TEMPLE_PASSAGES
}){
 if(!known(active,layout))throw new Error('Unknown active temple wing');
 if(maxDetailed<1||portApproach<0||portRetain<portApproach)throw new Error('Invalid detail budget');
 const filter=list=>Array.from(new Set(list.filter(k=>known(k,layout))));
 // Only visible, occupied/story-pinned, or local-current room is protected.
 // A co-op caller may mark remote-authoritative activity pinned. Do not
 // evict such rooms merely to fit a memory number: report budget debt.
 const needed=filter([active,...pinned,...visible]), protectedRooms=new Set(needed);
 const loaded=new Set(filter(resident)), building=new Set(filter(inFlight));
 const approaches=passages.filter(c=>c.a===active||c.b===active).map(c=>{
   const room=c.a===active?c.b:c.a;
   return {room,dist:distanceToPort(pos,active,c),held:loaded.has(room)||building.has(room)};
 }).filter(v=>!protectedRooms.has(v.room)&&(v.dist<=portApproach||(v.held&&v.dist<=portRetain)))
 .sort((a,b)=>a.dist-b.dist||Number(b.held)-Number(a.held)||a.room.localeCompare(b.room));
 const want=new Set(needed);
 // One nearest optional room; if two doors compete do not retain an old
 // neighbor indefinitely. Required rooms cannot be starved by prewarming.
 for(const a of approaches)if(want.size<maxDetailed)want.add(a.room);
 const acquire=[...want].filter(k=>!loaded.has(k)&&!building.has(k));
 const release=[...loaded].filter(k=>!want.has(k));
 const cancel=[...building].filter(k=>!want.has(k));
 return {keep:[...want],protected:needed,acquire,release,cancel,overBudget:Math.max(0,needed.length-maxDetailed)};
}
// Run a geometry adapter's incremental work only with a measured frame
// budget. Each step() is responsible for a bounded atomic piece; the
// scheduler detects an oversized job but cannot preempt synchronous JS.
// Shell/essential collider/room-state retention is an adapter invariant.
// A required room not ready must retain a credible shell and real collision;
// any physically closed streaming door needs explicit shared authority.
export function stepResidenceJobs(plan,adapter,{budgetMs=3,now=()=>performance.now(),maxSteps=128}={}){
 const started=now(), samples=[];
 for(const room of plan.cancel)adapter.cancel(room);
 for(const room of plan.release)adapter.release(room);
 for(const room of plan.acquire)adapter.acquire(room);
 let steps=0;
 for(const room of plan.keep){
   while(!adapter.ready(room)&&steps<maxSteps&&now()-started<budgetMs){
     const before=now(), state=adapter.step(room); const cost=now()-before;
     samples.push({room,cost});steps++;
     if(state==='waiting'||state==='failed'||state==='ready')break;
   }
   if(now()-started>=budgetMs||steps>=maxSteps)break;
 }
 const elapsed=now()-started;
 return {elapsed,samples,overrun:elapsed>budgetMs,ready:plan.keep.filter(k=>adapter.ready(k)),pending:plan.keep.filter(k=>!adapter.ready(k))};
}
