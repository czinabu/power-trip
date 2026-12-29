// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Actual built-game duelist response to a real Padawan's shared flank.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import fs from 'node:fs';
const errors=[], browser=await launchSimBrowser(), path=process.argv[2]||'pressure-baseline.json';
try{
const page=await steppedPage(browser,'jedi',errors);
const results=await page.evaluate(({filter,seedBase,attack})=>{
 const {G,player,enemies,solids}=GAME,now=()=>GAME.APPRENTICE.apprenticeNow();let apprentice=null;const a=()=>apprentice||now().ally;
 const profile=GAME.PROFILE.profileOf('jedi');profile.sides={...(profile.sides||{}),'side:ledger-child':1};
 GAME.APPRENTICE.apprenticeMet('jedi');T.need(GAME.APPRENTICE.takeApprentice('jedi'),'could not take Tavi');
 GAME.startSandbox();G.mode='play';G.paused=false;T.step(60);T.need(T.until(a,300),'Tavi never came');apprentice=a();
 const original=solids.slice(),squad=GAME.squad.allies;
 for(let i=squad.length-1;i>=0;i--)if(squad[i]!==a()){const m=squad[i];m.group.parent?.remove(m.group);m.tag?.parent?.remove(m.tag);m.bar?.parent?.remove(m.bar);squad.splice(i,1)}
 const reset=(walls=[],solo=false)=>{
  T.clear();G.spawnQueue.length=0;T.step(100);
  solids.splice(0,solids.length,...original,...walls);GAME.nav.buildNav();
  T.put(0,3.2);G.yaw=Math.PI;player.lockTarget=null;player.lockLoose=false;G.squadFocus=null;
  const A=a(); if(!squad.includes(A))squad.push(A);if(!A.group.parent)GAME.gfx.scene.add(A.group);
  Object.assign(A,{mark:null,target:null,seekT:0,rush:null,padawanFlank:null,padawanShared:null});
  A.group.position.set(2.7,0,0);A.mv.x=A.mv.z=0;A.hp=A.maxHp;
  const F=GAME.padawanNow();Object.assign(F,{foe:null,other:null,callFoe:null,callAt:-99,coverAt:G.gt+999,coverT:0,nextAt:0});
  if(solo){squad.splice(squad.indexOf(A),1);A.group.parent?.remove(A.group)}
  let seed=seedBase;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296};
 };
 const spawn=(type,x=0,z=0)=>{GAME.spawnEnemy(type,T.P().clone().set(x,0,z),{});const e=enemies.at(-1);e.hp=e.maxHp=25000;return e;};
 const wall=(x,z,hx,hz)=>({x,z,hx,hz,h:3.4,box:true});
 const cases=[['two-on-one',[],false,false],['wall',[wall(-2.2,-.8,.8,3)],false,false],['corridor',[wall(2.1,0,1.15,6),wall(-2.1,0,1.15,6)],false,false],['two-on-two',[],false,true],['one-on-one',[],true,false]];
 const out=[];
 for(const [name,walls,solo,two] of cases){
  if(filter&&!new RegExp(filter).test(name))continue;
  reset(walls,solo);const e=spawn('acolyte'),other=two?spawn('acolyte',4,2):null;
  T.need(T.until(()=>e.state!=='spawn'&&(!other||other.state!=='spawn'),300),'not spawned');
  e.group.position.set(0,0,0);player.lockTarget=e;player.lockLoose=false;G.squadFocus=e;G.squadFocusT=G.gt;
  if(!solo){a().group.position.set(walls.length>1?0:2.5,0,walls.length>1?-2.2:0);a().mv.x=a().mv.z=0;a().seekT=0;}
  let last=e.state,prev=e.group.position.clone(),wind=0,strike=0,open=0,pressureFrames=0,back=0,adjust=0,wallFrames=0,sharedFrames=0,split=0,impact=0,previousHP=player.hp,turnDuring=0,dyLast=0;
  const rows=[];
  for(let i=0;i<900;i++){
    T.put(0,3.2);G.yaw=Math.atan2(e.group.position.x-T.P().x,e.group.position.z-T.P().z);
    player.hp=100; if(!solo)a().hp=a().maxHp;
    if(attack&&i%180===90)T.down();if(attack&&i%180===93)T.up();
    T.step(1);const p=e.group.position,h=T.P(),b=a().group.position,
       hx=h.x-p.x,hz=h.z-p.z,ax=b.x-p.x,az=b.z-p.z,hd=Math.hypot(hx,hz),ad=Math.hypot(ax,az),
       theta=Math.acos(Math.max(-1,Math.min(1,(hx*ax+hz*az)/Math.max(.001,hd*ad))))*180/Math.PI,
       yaw=Math.atan2(Math.sin(e.group.rotation.y-Math.atan2(hx,hz)),Math.cos(e.group.rotation.y-Math.atan2(hx,hz)))*180/Math.PI;
    if(e.state!==last){wind+=e.state==='windup'?1:0;strike+=e.state==='strike'?1:0;last=e.state;}
    if(i>=120){
      const shared=!solo&&a().target===e;sharedFrames+=shared?1:0;split+=two&&a().target===other?1:0;
      if(shared&&theta>=65&&hd<4.3&&ad<4.3){
       pressureFrames++;adjust+=Math.abs(yaw)>=12&&Math.abs(yaw)<=50&&e.state==='chase'?1:0;
       const dx=p.x-prev.x,dz=p.z-prev.z,away=-(dx*(hx/hd+ax/ad)+dz*(hz/hd+az/ad));back+=away>0.005?away:0;
      }
      if(e.state==='recover'&&e.openUntil>G.gt)open++;
      wallFrames+=walls.some(w=>Math.abs(p.x-w.x)<w.hx&&Math.abs(p.z-w.z)<w.hz)?1:0;
      if(player.hp<100)impact++;
    }
    const P=e.flankDefense;
    if(i%10===0)rows.push({i,st:e.state,x:p.x,z:p.z,hd,ad,theta,yaw,shared:a().target===e,hp:e.hp,pressure:P?{count:P.count,until:P.until,reason:P.reason,active:P.until>G.gt,since:P.since}:null,onAlly:e.onAlly,ready:a().padawanFlank?.ready,open:e.openUntil>G.gt});
    prev.copy(p);
  }
  T.up();out.push({name,wind,strike,open,pressureFrames,back,adjust,wallFrames,sharedFrames,split,impact,damage:25000-e.hp,reactions:e.flankDefense?.count||0,rows});
 }
 solids.splice(0,solids.length,...original);GAME.nav.buildNav();return out;
},{filter:process.env.CASES||'',seedBase:+(process.env.SEED||779),attack:process.env.ATTACK==='1'});
fs.writeFileSync(path,JSON.stringify(results,null,2));
console.log(results.map(({rows,...r})=>JSON.stringify(r)).join('\n'));console.log('errors',errors);if(errors.length)process.exitCode=1;
}finally{await browser.close()}
