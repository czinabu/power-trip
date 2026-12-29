// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The attack-token director owns who can swing. This only gives the others
// reachable support angles and a small waiting-time tiebreaker in a true pack.
export const PACK={near:13,recheck:.30,spread:Math.PI*50/180,reachPad:4.3,waitCap:4.15,waitRate:.78};
export const wrapBearing=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const bearing=(p,h)=>Math.atan2(p.x-h.x,p.z-h.z);
const gap=(a,b)=>Math.abs(wrapBearing(a-b));
// A full ring-to-contact distance is the maximum aging credit. Only
// locally reachable candidates get it; a foe behind a wall remains a poor pick.
export function waitScore(d,age,range){return d-(d<=range+PACK.reachPad?Math.min(PACK.waitCap,Math.max(0,age)*PACK.waitRate):0);}
// Prefer the nearest usable support flank, leaving room for both pressure
// holders and earlier support assignments. Preserve the side of the last
// assignment as a tiebreaker, even as the lead moves or hands off the turn.
export function assignSupportAngles({lead,anchors,support,reachable,prior=()=>null}){
 const used=[...anchors],out=new Map();
 const offsets=[55,-55,105,-105,150,-150].map(x=>x*Math.PI/180);
 for(const row of support){
  let winner=null,bs=Infinity;
  const old=prior(row.e);
  for(const offset of offsets){
   const a=wrapBearing(lead+offset),clear=used.length?Math.min(...used.map(b=>gap(a,b))):Math.PI;
   if(clear<PACK.spread*.70||!reachable(row,a))continue;
   const score=gap(a,row.b)*.9+(Math.abs(offset)>2?0.50:Math.abs(offset)>1.3?.16:0)
     +Math.max(0,PACK.spread-clear)*3+(old==null?0:gap(a,old)*.72);
   if(score<bs){winner=a;bs=score;}
  }
  if(winner!=null){out.set(row.e,winner);used.push(winner);}
 }
 return out;
}
export function supportHeading({angle,current,time,phase=0}){
 // Slight movement in guard, rather than a dead stop or perpetual orbit.
 const desired=angle+.12*Math.sin(time*1.8+phase);
 const error=wrapBearing(desired-current);
 return Math.max(-.85,Math.min(.85,error*1.75));
}
