// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Built-game group exchanges: real AI, positions and hit windows, not a mock director.
import fs from 'node:fs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
const browser=await launchSimBrowser(),errors=[],out=[];
const cases=[['solo',['acolyte']],['pair',['acolyte','acolyte']],['three',['acolyte','acolyte','acolyte']],['four',['acolyte','duelist','acolyte','duelist']],['mixed',['acolyte','duelist','grunt','grunt']],['corridor',['acolyte','acolyte','duelist']],['story',['acolyte','duelist','grunt']],['guard-three',['acolyte','acolyte','acolyte']],['guard-four',['acolyte','duelist','acolyte','duelist']],['tavi',['acolyte','duelist']]];
try{
 const page=await steppedPage(browser,'jedi',errors);
 for(const [name,types] of cases){
  if(process.env.CASES&&!new RegExp(process.env.CASES).test(name))continue;
  const result=await page.evaluate(({name,types,seed,frames})=>{
   const {G,player,enemies,solids}=GAME,allys=GAME.squad.allies;
   window.__packSolids ||= solids.slice();solids.splice(0,solids.length,...window.__packSolids);GAME.nav.buildNav();
   G.diff='knight';
   for(const e of T.live()){e.hp=1;e.hpFloor=0;e.champion=false;}T.clear();G.spawnQueue.length=0;T.step(160);T.need(T.live().length===0,'previous fixture still live');
   if(name==='tavi'){
    const profile=GAME.PROFILE.profileOf('jedi');profile.sides={...(profile.sides||{}),'side:ledger-child':1};
    GAME.APPRENTICE.apprenticeMet('jedi');T.need(GAME.APPRENTICE.takeApprentice('jedi'),'take Tavi failed');
    GAME.startSandbox();G.mode='play';G.paused=false;T.step(60);T.need(T.until(()=>GAME.APPRENTICE.apprenticeNow().ally,300),'Tavi never appeared');
    for(const e of T.live()){e.hp=1;e.hpFloor=0;e.champion=false;}T.clear();G.spawnQueue.length=0;T.step(160);T.need(T.live().length===0,'previous fixture still live');
   }
   const a=name==='tavi'?GAME.APPRENTICE.apprenticeNow().ally:null;
   for(let i=allys.length-1;i>=0;i--)if(allys[i]!==a){const m=allys[i];m.group.parent?.remove(m.group);m.tag?.parent?.remove(m.tag);m.bar?.parent?.remove(m.bar);allys.splice(i,1)}
   Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296};
   const obstacles=name==='corridor'?[{x:-3,z:0,hx:1.4,hz:8,h:3.4,box:true},{x:3,z:0,hx:1.4,hz:8,h:3.4,box:true}]:[];
   solids.push(...obstacles);GAME.nav.buildNav();
   T.put(0,0);G.yaw=0;player.lockTarget=null;player.lockLoose=false;
   const spots=name==='corridor'?[[0,4],[-.4,6],[.4,8.5]]:[[0,4],[-1.6,4.8],[1.8,5.3],[3.4,6.2]];
   const foes=types.map((type,i)=>{GAME.spawnEnemy(type,T.P().clone().set(spots[i][0],0,spots[i][1]),{});const e=enemies.at(-1);e.hp=e.maxHp=25000;if(name==='story'&&i===0)e.champion=true;return e;});
   T.need(T.until(()=>foes.every(e=>e.state!=='spawn'),300),'spawn incomplete');
   foes.forEach((e,i)=>{e.group.position.set(spots[i][0],0,spots[i][1]);e.mv={x:0,z:0};});
   if(a){a.group.position.set(-3,0,3.5);a.seekT=0;player.lockTarget=foes[0];player.lockLoose=false;G.squadFocus=foes[0];G.squadFocusT=G.gt;}
   const W=foes.map(()=>({wind:0,strike:0,tokenFrames:0,supportFrames:0,waitFrames:0,idleWait:0,move:0,open:0,nearFrames:0,blocked:0}));
   let guard=false,guardUntil=0,parries=0,blocks=0,attempts=0;const guarding=name.startsWith('guard-'),guardMouse=on=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:2,bubbles:true}));
   let previous=foes.map(e=>({x:e.group.position.x,z:e.group.position.z,state:e.state,struck:e.struck})),angleN=0,angleSum=0,closePairs=0,pairN=0,fullActive=0,maxActive=0,activeFrames=0,wallFrames=0,hit=0,damage=0,allIdle=0,split=0,coverN=0,coverGap=0,trace=[];
   const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
   for(let i=0;i<frames;i++){
    // Standing for a clean comparison, then a modest lateral player walk.
    const x=name==='corridor'?0:i<360?0:Math.sin((i-360)/90)*1.6,z=i<360?0:Math.sin((i-360)/140)*1.25;
    T.put(x,z);G.yaw=0;player.hp=100;if(a)a.hp=a.maxHp;
    if(guarding){const threat=foes.find(e=>!e.onAlly&&(e.state==='windup'&&e.st<=.08||e.state==='strike'&&!e.struck));
      if(threat){const p=threat.group.position;G.yaw=Math.atan2(p.x-x,p.z-z);if(!guard){guard=true;guardUntil=i+15;attempts++;guardMouse(true);}}
      if(guard&&(!threat||i>=guardUntil)){guard=false;guardMouse(false);}
    }
    for(const e of foes)if(e.state==='strike'&&!e.struck)e.cutRes=null;
    T.step(1);const h=T.P();if(player.hp<100){hit++;damage+=100-player.hp;}
    if(i<120){previous=foes.map(e=>({x:e.group.position.x,z:e.group.position.z,state:e.state,struck:e.struck}));continue;}
    let active=0,moved=0;
    const angles=foes.map(e=>Math.atan2(e.group.position.x-h.x,e.group.position.z-h.z));
    foes.forEach((e,k)=>{const p=e.group.position,r=W[k],old=previous[k],v=Math.hypot(p.x-old.x,p.z-old.z),dist=Math.hypot(p.x-h.x,p.z-h.z);
     if(e.state!==old.state){r.wind+=e.state==='windup';r.strike+=e.state==='strike';}
     if(e.struck&&!old.struck){parries+=e.cutRes==='parried';blocks+=e.cutRes==='blocked';}
     if(e.state==='windup'||e.state==='strike')active++;
     if(e.token)r.tokenFrames++;
     if(e.packSupport)r.supportFrames++;
     if(e.state==='chase'&&!e.token&&!e.onAlly){r.waitFrames++;r.idleWait+=v<.004;r.move+=v;}
     if(e.openUntil>G.gt||e.wideUntil>G.gt)r.open++;
     if(dist<e.t.range+0.7)r.nearFrames++;
     if(obstacles.some(w=>Math.abs(p.x-w.x)<w.hx&&Math.abs(p.z-w.z)<w.hz))wallFrames++;
     if(v>.004)moved++;
     for(let j=0;j<k;j++){const q=foes[j].group.position,d=Math.hypot(p.x-q.x,p.z-q.z);pairN++;closePairs+=d<1.35;angleN++;angleSum+=Math.abs(wrap(angles[k]-angles[j]));}
     if(e.packSupport){const leader=foes.find(o=>o===e.packSupport.lead);if(leader){const j=foes.indexOf(leader);coverN++;coverGap+=Math.abs(wrap(angles[k]-angles[j]));}}
    });
    if(a&&a.target===foes[1]&&foes[0].jediEngagement!==a&&foes[1].jediEngagement===a)split++;
    activeFrames+=active>0;fullActive+=active>1;maxActive=Math.max(maxActive,active);allIdle+=moved===0&&active===0;
    if(i%30===0)trace.push({i,hero:[h.x,h.z],foes:foes.map(e=>({x:e.group.position.x,z:e.group.position.z,st:e.state,token:!!e.token,role:e.packSupport?'cover':e.token?'press':'other',angle:e.packSupport?.angle,alive:!e.dead}))});
    previous=foes.map(e=>({x:e.group.position.x,z:e.group.position.z,state:e.state,struck:e.struck}));
   }
   if(guard)guardMouse(false);
   return {name,frames:frames-120,foes:W,maxActive,fullActive,activeFrames,allIdle,wallFrames,closePairs,pairN,avgAngle:angleSum/Math.max(1,angleN)*180/Math.PI,avgCoverGap:coverGap/Math.max(1,coverN)*180/Math.PI,hit,damage,split,attempts,parries,blocks,trace};
  },{name,types,seed:+(process.env.SEED||417),frames:+(process.env.FRAMES||((['three','four','mixed'].includes(name)||name.startsWith('guard-'))?900:600))});
  out.push(result);console.log(JSON.stringify({...result,trace:undefined}));fs.writeFileSync(process.argv[2]||'group-pressure.json',JSON.stringify(out,null,2));
 }
 fs.writeFileSync(process.argv[2]||'group-pressure.json',JSON.stringify(out,null,2));
 console.log('browser errors:',errors);if(errors.some(e=>!e.includes('Failed to load resource: net::ERR_EMPTY_RESPONSE')))process.exitCode=1;
}finally{await browser.close()}
