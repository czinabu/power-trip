// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Tavi's bounded traversal, separate from the cosmetic combat flip. Feet travel
// through the world on a real, sampled capsule-safe arc, never a ground offset.
import { landY as tythonLandY } from '../data/zone-tython.js';
export const TAVI_JUMP={rise:4.2,drop:4.5,span:8.0,minRise:.85,retry:.45,cooldown:1.4,landingPad:.13};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const smooth=t=>t*t*(3-2*t);
const footprint=(c,x,z,r)=>c.box?Math.hypot(Math.max(0,Math.abs(x-c.x)-c.hx),Math.max(0,Math.abs(z-c.z)-c.hz))<r:Math.hypot(x-c.x,z-c.z)<(c.r||0)+r;
const samples=(x,z,r)=>[{x,z},...Array.from({length:8},(_,i)=>({x:x+Math.cos(i*Math.PI/4)*r,z:z+Math.sin(i*Math.PI/4)*r}))];
const inPit=(p,pit)=>pit&&flat(p,pit)<pit.r;
const floor=(q,y,world)=>{const g=world.ground(q.x,q.z,y);return inPit(q,world.pit)&&g<.25?-60:g;};
export function bodyClear(p,world){
  const {radius:r,height:h,solids}=world;
  if(Math.abs(p.x)+r>world.halfX||Math.abs(p.z)+r>world.halfZ)return false;
  // A closed mission barrier stays a barrier even if its visible collider is
  // low enough to vault. Live props/doors are not valid jump shortcuts.
  for(const c of solids){
    if(c.mound){
      if(c.terrain==='tython'){if(samples(p.x,p.z,r*.8).some(q=>p.y<tythonLandY(q.x,q.z)-.06))return false;continue;}
      for(const q of samples(p.x,p.z,r*.8)){const dx=q.x-c.x,dz=q.z-c.z,u=(dx*c.cos+dz*c.sin)/c.a,v=(dz*c.cos-dx*c.sin)/c.b,k=u*u+v*v;
        if(k<1&&p.y<(c.bell?c.h*(1-k)**2:Math.max(0,c.base+(c.h-c.base)*Math.sqrt(1-k)))-.06)return false;}
      continue;
    }
    if(!footprint(c,p.x,p.z,r))continue;
    if(world.closed?.has(c)||c.live||c.gate||c.door)return false;
    if(p.y<c.h-.045&&p.y+h>(c.y0??-Infinity)+.025)return false;
  }
  // Mounds are ground, never an invisible wall. Respect their height under
  // the entire footprint (including the landing's toes).
  for(const q of samples(p.x,p.z,r*.8))if(floor(q,p.y+.12,world)>p.y+.09)return false;
  return !world.bodyBlocked?.(p);
}
export function landingAt(x,z,maxY,world,wantedY=null){
  const r=world.radius+TAVI_JUMP.landingPad,p={x,z,y:floor({x,z},maxY,world)};
  if(p.y<-.1||wantedY!=null&&Math.abs(p.y-wantedY)>.30||world.landingBlocked?.(p))return null;
  if(samples(x,z,r).some(q=>Math.abs(floor(q,p.y+.13,world)-p.y)>.22))return null;
  return bodyClear(p,world)?p:null;
}
export function jumpPoint(plan,t){
  t=clamp(t,0,1);const k=smooth(clamp((t-.10)/.80,0,1));
  return {x:plan.from.x+(plan.to.x-plan.from.x)*k,z:plan.from.z+(plan.to.z-plan.from.z)*k,y:plan.from.y+(plan.to.y-plan.from.y)*t+4*plan.lift*t*(1-t)};
}
export const jumpVy=(plan,t)=>(plan.to.y-plan.from.y+4*plan.lift*(1-2*t))/plan.duration;
// Sample finely enough that even a narrow pole lies within overlapping body
// footprints. At runtime the same interval check prevents tunnelling on a slow frame.
export function arcClear(plan,world,a=0,b=1){
  const n=Math.max(1,Math.ceil(Math.abs(b-a)*Math.max(64,flat(plan.from,plan.to)*32,(Math.abs(plan.to.y-plan.from.y)+4*plan.lift)*24)));
  for(let i=0;i<=n;i++)if(!bodyClear(jumpPoint(plan,a+(b-a)*i/n),world))return false;
  return true;
}
// Can its *feet* follow the straight slope/stairs to the other height? A
// nav cell is only 2D; this guards normal ramps and same-floor walking.
function walkable(from,to,world){
  let y=from.y;const n=Math.max(1,Math.ceil(flat(from,to)/.35));
  for(let i=1;i<=n;i++){const k=i/n,p={x:from.x+(to.x-from.x)*k,z:from.z+(to.z-from.z)*k};const h=floor(p,y+.70,world);if(h<y-.75||!bodyClear({...p,y:h},world))return false;y=h;}
  return Math.abs(y-to.y)<.45;
}
function crossesPit(from,to,pit){if(!pit)return false;for(let i=1;i<16;i++){const k=i/16;if(inPit({x:from.x+(to.x-from.x)*k,z:from.z+(to.z-from.z)*k},pit))return true;}return false;}
export function nearbyLanding(owner,want,from,world){
  const candidates=[];const base=Math.atan2(from.x-owner.x,from.z-owner.z);
  const consider=(x,z)=>{const q=landingAt(x,z,owner.y+.34,world,owner.y);if(!q||flat(q,owner)<1.65||flat(q,owner)>3.85)return;candidates.push(q);};
  if(want)consider(want.x,want.z);
  for(const r of [1.85,2.55,3.35])for(let i=0;i<8;i++){const a=base+i*Math.PI/4;consider(owner.x+Math.sin(a)*r,owner.z+Math.cos(a)*r);}
  candidates.sort((a,b)=>flat(a,from)-flat(b,from)+.25*(want?flat(a,want)-flat(b,want):0));return candidates;
}
export function planPadawanJump(from,owner,want,world){
  const J=TAVI_JUMP,d=owner.y-from.y;
  if(d>J.rise+.3||d<-J.drop-.3||flat(from,owner)>J.span+3.1)return null;
  if(Math.abs(d)<J.minRise&&!crossesPit(from,owner,world.pit))return null;
  // A safe take-off is supported; don't repeatedly launch from an existing fall.
  if(!landingAt(from.x,from.z,from.y+.15,{...world,landingBlocked:null},from.y))return null;
  for(const to of nearbyLanding(owner,want,from,world)){
    const rise=to.y-from.y,dist=flat(from,to);if(dist<.3||dist>J.span||rise>J.rise||rise<-J.drop)continue;
    if(Math.abs(rise)<J.minRise&&!crossesPit(from,to,world.pit))continue;
    if(walkable(from,to,world))continue;
    for(const lift of [1.15,1.7,2.35,2.95]){
      const plan={from:{...from},to,lift,duration:clamp(.82+dist*.11+Math.abs(rise)*.12,.95,2.0),t:0};
      if(arcClear(plan,{...world,radius:world.radius+.10,height:world.height+.06}))return plan;
    }
  }
  return null;
}

// A landed Tavi must not immediately walk off a shelf because the old 2D
// formation grid says its desired floor slot is on the ground below.
export function levelWalk(from,to,world){
  const n=Math.max(1,Math.ceil(flat(from,to)/.35));
  for(let i=1;i<=n;i++){const k=i/n,q=landingAt(from.x+(to.x-from.x)*k,from.z+(to.z-from.z)*k,from.y+.32,{...world,landingBlocked:null,bodyBlocked:null},from.y);if(!q)return false;}
  return true;
}

// Ground-follow fallback may use ordinary steps/slopes, but never drop a
// whole body-height instantly or put a foot into an unsupported pit.
export function supportedStep(from,to,world){
  return samples(to.x,to.z,world.radius+TAVI_JUMP.landingPad).every(q=>floor(q,from.y+.70,world)>=from.y-.75);
}
