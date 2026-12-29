// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A guarded duellist that has two nearby blades on different lines can give
// ground to bring both closer to one facing. This picks a *single* short,
 // reachable defensive step; it does not change the enemy's target, defense
// probability, attack timing, recovery opening or collision.
const norm=(x,z)=>{const d=Math.hypot(x,z);return d>1e-4?{x:x/d,z:z/d}:null};
const spread=(p,h,a)=>{
 const u=norm(h.x-p.x,h.z-p.z),v=norm(a.x-p.x,a.z-p.z);
 if(!u||!v)return 0;
 return Math.acos(Math.max(-1,Math.min(1,u.x*v.x+u.z*v.z)));
};
const angle=(v)=>Math.atan2(v.x,v.z);
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
export const FLANK_DEFENSE={
  angle:75*Math.PI/180, near:.7, secondNear:1.05, space:.88,
  duration:.56, pace:1.75, gap:3.45, read:.23, yaw:.56, turn:5.6, retry:.95
};
export const threatSpread=spread;
export function pressureFacing(p,h,a,side=0){
 const u=norm(h.x-p.x,h.z-p.z),v=norm(a.x-p.x,a.z-p.z);
 if(!u||!v)return null;
 const yaw=angle(u);let delta=wrap(angle(v)-yaw);
 if(side&&Math.abs(delta)>2.6)delta=Math.abs(delta)*side;
 return yaw+Math.max(-FLANK_DEFENSE.yaw,Math.min(FLANK_DEFENSE.yaw,delta*.43));
}
export function choosePressureStep({p,hero,ally,range,room,clear}){
 const F=FLANK_DEFENSE, u=norm(hero.x-p.x,hero.z-p.z),v=norm(ally.x-p.x,ally.z-p.z);
 if(!u||!v)return null;
 const d0=Math.hypot(hero.x-p.x,hero.z-p.z),d1=Math.hypot(ally.x-p.x,ally.z-p.z),theta=spread(p,hero,ally);
 if(d0>range+F.near||d1>range+F.secondNear||theta<F.angle)return null;
 // Away from their shared bearing first; if they are almost opposed, sample
 // both lateral escapes rather than retreat straight into the second blade.
 const bis=norm(-u.x-v.x,-u.z-v.z),candidates=[];
 if(bis)candidates.push(bis);
 const back=angle(u)+Math.PI;
 for(const d of [0,.5,-.5,1,-1,1.55,-1.55])candidates.push({x:Math.sin(back+d),z:Math.cos(back+d)});
 let best=null,score=-Infinity;
 for(const v of candidates){
  const q={x:p.x+v.x*F.space,z:p.z+v.z*F.space};
  const h=Math.hypot(hero.x-q.x,hero.z-q.z),a=Math.hypot(ally.x-q.x,ally.z-q.z);
  // No endless disengagement, nor a step through either person.
  if(h>range+1.10||a>range+1.55||h<Math.min(d0,1.6)-.04||a<Math.min(d1,1.6)-.04)continue;
  if(!room(q)||!clear(p,q))continue;
  const improvement=theta-spread(q,hero,ally);
  if(improvement<.075)continue;
  const cost=improvement+(Math.min(h-d0,.5)+Math.min(a-d1,.5))*.11;
  if(cost>score){score=cost;best={x:v.x,z:v.z,kind:h>d0+.22?'give-ground':'angle',score:cost};}
 }
 return best;
}
