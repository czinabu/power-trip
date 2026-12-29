// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Ordinary shared engagements only. Keep the master's approach lane open;
// choose a safe reachable arc instead of chasing the enemy down our old radial
// line. No target selection, damage, animation or scripted-duel policy here.
const PI = Math.PI, RAD = PI / 180;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const dist = (a, b) => Math.hypot(a.x-b.x, a.z-b.z);
const bearing = (q, p) => Math.atan2(p.x-q.x, p.z-q.z);
const on = (q, a, r) => ({ x:q.x + Math.sin(a)*r, z:q.z + Math.cos(a)*r });
const nearSegment = (a,b,p) => {
  const dx=b.x-a.x,dz=b.z-a.z;
  const k=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(0.001,dx*dx+dz*dz),0,1);
  return Math.hypot(p.x-a.x-dx*k,p.z-a.z-dz*k);
};
const lineGap = (q,h,p) => {
  const dx=h.x-q.x,dz=h.z-q.z,l=dx*dx+dz*dz;
  const k=((p.x-q.x)*dx+(p.z-q.z)*dz)/Math.max(.001,l);
  return k>0&&k<1.12 ? Math.hypot(p.x-q.x-dx*k,p.z-q.z-dz*k) : 99;
};
const targetAngle = 112*RAD, safeAngle = 70*RAD, laneWidth=1.12, masterGap=1.65;
const hold = (p,s,ready,mode) => ({x:p.x,z:p.z,r:99,chase:true,flank:true,side:s,ready,mode});
const move = (p,s,ready,mode) => ({x:p.x,z:p.z,r:.34,chase:true,flank:true,side:s,ready,mode});
export function sharedTargetSpot({p,q,hero,body,reach,side=0,previous=null,cutting=false,open,clear}){
  const hd=dist(hero,q), d=dist(p,q), sep=dist(p,hero);
  // The master's bearing is undefined while overlapping the target. Wait out
  // of the way instead of choosing a random side every frame.
  if(hd<.25)return hold(p,side,false,'wait');
  const you=bearing(q,hero), now=bearing(q,p), rel=wrap(now-you);
  const low=body+.7, radius=body+Math.max(.9,reach*.69), max=body+reach;
  const lane=lineGap(q,hero,p);
  const safe=Math.abs(rel)>=safeAngle && sep>=masterGap && lane>=laneWidth;
  const ready=safe&&d<=max+.025&&d>=low-.1&&clear(p,q,body+.15);
  let prefer=Math.abs(rel)>.60?Math.sign(rel):side||Math.sign(rel)||1;
  const sideOpen=s=>{const g=on(q,you+s*targetAngle,radius);return open(g)&&clear(g,q,body+.15)};
  // A solid on our preferred flank makes the other side a better choice.
  // Hold a remembered side if both are usable; don't flip every few frames.
  if(!safe&&!sideOpen(prefer)&&sideOpen(-prefer))prefer=-prefer;
  // A swing already in flight gets its own beat. The next swing will only
  // start once the apprentice is off the master's line.
  if(cutting)return hold(p,side||prefer,ready,'strike');
  if(ready&&d>=radius-.43&&d<=radius+.36)return hold(p,prefer,true,'flank');
  const pathOkay=(g,flank=true)=>{
    if(!open(g)||!clear(p,g,0)||!clear(g,q,body+.15))return false;
    // Don't send a shared-target ally behind cover and lose the target during
    // the next targeting tick. The alternate side or a safe waiting spot wins.
    const mid={x:(p.x+g.x)*.5,z:(p.z+g.z)*.5};
    if(!clear(mid,q,body+.15))return false;
    if(nearSegment(p,g,hero)<Math.min(masterGap,sep)-.08)return false;
    if(nearSegment(p,g,q)<Math.min(low,d)-.05)return false;
    // If initially on the attack lane, allow only an escape from it, never a
    // route that cuts into it from a safe position. This is separate from walls.
    let last=lane;
    for(let i=1;i<=5;i++){
      const t=i/5,v={x:p.x+(g.x-p.x)*t,z:p.z+(g.z-p.z)*t},gap=lineGap(q,hero,v);
      if(gap<laneWidth&&gap<Math.min(last,laneWidth)-.08)return false;
      if(lane>=laneWidth&&gap<laneWidth)return false;
      last=gap;
    }
    return !flank||Math.abs(wrap(bearing(q,g)-you))>=safeAngle&&dist(g,hero)>=masterGap;
  };
  // Direct radial closure if already on a useful side. A slightly moving foe
  // doesn't make us run around to a mathematically perfect nominal angle.
  if(safe){
    const g=on(q,now,radius);
    if(pathOkay(g))return move(g,prefer,ready,'close');
  }
  // Keep our present side. Search standable endpoints and approach them either
  // directly or one short arc at a time. No route through the foe or the master.
  for(const s of [prefer,-prefer]){
    for(const angle of [targetAngle,90*RAD,138*RAD,160*RAD]){
      const end=on(q,you+s*angle,radius);
      if(!open(end)||!clear(end,q,body+.15))continue;
      if(pathOkay(end))return move(end,s,ready,'flank');
      let turn=wrap(you+s*angle-now);
      if(Math.sign(turn)!==s&&Math.abs(rel)<safeAngle)continue;
      const arc=Math.min(radius+1.15,Math.max(radius,d)), step=clamp(turn,-.58,.58);
      for(const r of [arc,radius,radius+.55]){
        const g=on(q,now+step,r);
        if(dist(p,g)>.28&&pathOkay(g,false))return move(g,s,ready,'arc');
      }
    }
  }
  // If we need a local escape waypoint, keep that choice until close or
  // newly blocked. Otherwise a moving goal makes the motor reverse each tick.
  if(previous?.mode==='yield'&&dist(p,previous)>.45&&pathOkay(previous,false))
    return move(previous,previous.side,false,'yield');
  // A doorway might physically fit only one blade. Stay out of the approach
  // lane and re-enter from a side when it opens, never force through the hero.
  if(safe&&sep>=masterGap+.15)return hold(p,prefer,ready,'wait');
  for(const s of [prefer,-prefer]){
    for(const r of [1.9,2.6]){
      const g=on(hero,you+s*PI/2,r);
      if(pathOkay(g,false)&&lineGap(q,hero,g)>=laneWidth)return move(g,s,false,'yield');
    }
  }
  // Step sideways from our current position to leave the master's lane
  // without first walking towards them. Useful when we start directly behind.
  if(sep<3.4 || lane<laneWidth){
    for(const s of [prefer,-prefer]){
      const g=on(p,you+s*PI/2,1.45);
      if(pathOkay(g,false)&&dist(g,hero)>=Math.min(sep+.1,masterGap))return move(g,s,false,'yield');
    }
  }
  // A wall corner may prevent the direct arc even though the other flank
  // itself is open. Take one short local step toward that open anchor, with
  // the same lane, line of sight and body clearance checks. Do not do this
  // when both flanks are closed: waiting beats wandering down a corridor.
  if(sideOpen(prefer)||sideOpen(-prefer)){
    let best=null, score=Infinity;
    for(const s of [prefer,-prefer]){
      if(!sideOpen(s))continue;
      const anchor=on(q,you+s*targetAngle,radius);
      for(let j=0;j<12;j++){
        const g=on(p,you+(j-6)*PI/6,1.05);
        const progress=dist(p,anchor)-dist(g,anchor);
        if(progress<.05||!pathOkay(g,false))continue;
        const cost=dist(g,anchor)+(s===prefer?0:.8);
        if(cost<score){score=cost;best=move(g,s,false,'yield');}
      }
    }
    if(best)return best;
  }
  // Last resort: behind the master, separated from them. No new swings there.
  const back=on(hero,you,2.25);
  if(pathOkay(back,false)&&dist(p,back)>.4)return move(back,prefer,false,'yield');
  return hold(p,prefer,false,'wait');
}
