// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The local flank planner, with simple walls and a walking timestep. The
// browser smoke uses the real navigation/collision and genuine apprentice.
import assert from 'node:assert/strict';
import { sharedTargetSpot } from '../../src/allies/padawan-flank.js';
const q={x:0,z:0}, h={x:0,z:4}, body=.6,reach=2.5;
const angle=(p,hero=h)=>Math.acos(Math.max(-1,Math.min(1,(p.x*hero.x+p.z*hero.z)/(Math.hypot(p.x,p.z)*Math.hypot(hero.x,hero.z)))))*180/Math.PI;
const wallOpen=(walls,v)=>!walls.some(w=>Math.abs(v.x-w.x)<w.hx+.5&&Math.abs(v.z-w.z)<w.hz+.5);
const clearLine=(walls,p,g,short=0)=>{
 const d=Math.hypot(g.x-p.x,g.z-p.z);if(d<1e-6)return true;
 for(let t=.08;t<=1-short/d;t+=.08)if(!wallOpen(walls,{x:p.x+(g.x-p.x)*t,z:p.z+(g.z-p.z)*t}))return false;
 return true;
};
function walk(walls=[],release=false,rotate=false){
 let p={x:.3,z:6},side=0,w,ready=0,toggles=0, min=99;
 for(let i=0;i<300;i++){
   const hero=rotate&&i>80?{x:Math.sin(Math.min(2,(i-80)/60))*4,z:Math.cos(Math.min(2,(i-80)/60))*4}:h;
   const live=release&&i>100?[]:walls;
   w=sharedTargetSpot({p,q,hero,body,reach,side,previous:w,open:v=>wallOpen(live,v),clear:(x,y,s)=>clearLine(live,x,y,s)});
   if(side&&side!==w.side)toggles++;side=w.side;
   if(w.ready)ready++;
   const d=Math.hypot(w.x-p.x,w.z-p.z);
   if(d>w.r){const k=Math.min(1,.085/d);p={x:p.x+(w.x-p.x)*k,z:p.z+(w.z-p.z)*k};}
   min=Math.min(min,Math.hypot(p.x-hero.x,p.z-hero.z));assert(wallOpen(live,p),'entered wall');
 }
 return {p,w,ready,toggles,min};
}
const open=walk();assert(open.ready>150&&angle(open.p)>70&&open.min>1.35);
const wall=[{x:2.1,z:-.4,hx:.8,hz:2.4}];
const side=walk(wall);assert(side.ready>130&&side.p.x<0&&angle(side.p)>70&&side.min>1.35);
const narrow=[{x:2.1,z:0,hx:1.15,hz:7},{x:-2.1,z:0,hx:1.15,hz:7}];
const hold=walk(narrow);assert(!hold.ready&&hold.p.z>5.5&&hold.min>1.35);
const reopen=walk(narrow,true);assert(reopen.ready>80&&angle(reopen.p)>70);
const moving=walk([],false,true);assert(moving.ready>100&&moving.min>1.35);
const p={x:1.8,z:0},w=sharedTargetSpot({p,q,hero:h,body,reach,cutting:true,open:()=>true,clear:()=>true});
assert.equal(w.r,99);assert(w.ready&&w.x===p.x&&w.z===p.z,'committed cut moved its feet');
console.log('Padawan flank planner: open, blocked side, narrow yield, reopened route, moving master, committed swing passed.');
