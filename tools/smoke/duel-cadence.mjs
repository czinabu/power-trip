// Actual built sandbox game, fixed virtual clock. Compare runs with same seed/input schedule.
// Optional BASE_DIR selects an already-built baseline checkout for an A/B.
import { launchSimBrowser } from '../sim-browser.mjs';
import { cadenceOf, cadenceDraw, retreatChance } from '../../src/data/duel-cadence.js';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const { steppedPage } = await import(process.env.BASE_DIR ? pathToFileURL(resolve(process.env.BASE_DIR,'tools/stepped-page.mjs')).href : '../stepped-page.mjs');
const errors=[], browser=await launchSimBrowser(), report={};
assert.equal(cadenceOf({ff:'juyo',packCadence:true}),null);
const styles=['pressure','patient','counter','deceptive',null];
const vals=Array.from({length:1000},(_,i)=>(i+.5)/1000);
const mean=a=>a.reduce((s,n)=>s+n,0)/Math.max(1,a.length);
for (const key of ['measure','string','hold']){
  for (const s of styles) for (const u of vals){
    const v=cadenceDraw(s,key,u); assert.ok(v>=0&&v<1);
  }
}
assert(mean(vals.map(u=>cadenceDraw('pressure','measure',u)))<.4);
assert(mean(vals.map(u=>cadenceDraw('patient','measure',u)))>.6);
assert(mean(vals.map(u=>cadenceDraw('pressure','string',u)))>.6);
assert(mean(vals.map(u=>cadenceDraw('patient','string',u)))<.4);
assert(retreatChance('pressure')<retreatChance(null)&&retreatChance('patient')>retreatChance(null));
for (const k of ['net','converted','champion','boss','warbringer','named','sparring','elite','dummy','aiHold']) assert.equal(cadenceOf({ff:'juyo',[k]:true}),null);
try{
 const page=await steppedPage(browser,'jedi',errors);
 Object.assign(report,await page.evaluate(({forms,seeds,frames})=>{
  const {G,player:h,enemies}=GAME;
  G.cutMouse=false; G.saberAssist='off'; G.sandboxGod=true; G.finSlow=false; G.finCam=false; G.killCam=false;
  GAME.setLoadout(['niman',null,null]);GAME.switchStance('niman',true);G.diff='knight';
  const mouse=(b,on)=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:b,bubbles:true}));
  const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
  const originalRandom=Math.random, out={};
  for(const form of forms)for(const seed of seeds){
   mouse(2,false);key('a',false);key('d',false);
   GAME.sandboxClear(); G.spawnQueue.length=0;T.step(100); T.put(0,0); h.moveVel.set(0,0,0);h.vy=0;
   G.hitstop=0;G.slowmo=1;G.slowmoT=0;h.lastHurt=G.gt;G.lastMeleeWindupT=-99;G.siegeAt=-99;
   let rnd=seed>>>0; Math.random=()=>((rnd=Math.imul(rnd,1664525)+1013904223>>>0)/4294967296);
   G.sbFoeForm=form;G.sbFoeRank='knight';
   GAME.spawnEnemy(form==='staff'?'duelist':'acolyte',T.P().clone().set(0,0,3.3),{plain:true});
   const e=enemies.at(-1); e.hp=e.maxHp=9999;
   T.until(()=>e.state!=='spawn',200); if(e.ff!==form)throw Error('Wrong form '+form+': '+e.ff);
   const n={seed,form,rank:e.rank,measure:[],starts:[],chains:[],skips:0,feints:0,holds:0,strikes:0,recover:[],res:{},bad:0,largestTurn:0,poseFrames:0,changingFrames:0,time:0};
   let prevState=e.state,prevMeasure=e.measT,prevSkip=e.skipT||0,prevSide=null,prevN=0,prevFeinted=false,prevPose=null,prevStruck=false;
   const t0=G.gt;
   for(let f=0;f<frames;f++){
    // Repeat ordinary guard pulses and short strafes, no forced enemy attack
    // state or cut results. Hold the hero's starting area between exchanges.
    if(f%120===42)mouse(2,true);
    if(f%120===82)mouse(2,false);
    if(f%180===100)key((Math.floor(f/180)%2?'a':'d'),true);
    if(f%180===114){key('a',false);key('d',false);}
    if(f%180<100||f%180>114)T.put(0,0);
    G.yaw=Math.atan2(e.group.position.x-T.P().x,e.group.position.z-T.P().z);
    h.stam=100; h.force=100; h.hp=100;
    T.step();
    if(e.measT>0&&(prevMeasure==null||prevMeasure<=0||e.measT>prevMeasure+.03))n.measure.push(+e.measT.toFixed(3));
    if(e.skipT>0&&!(prevSkip>0))n.skips++;
    const pl=e.plan;
    const newW=e.state==='windup'&&(prevState!=='windup'||pl?.n!==prevN||pl?.side!==prevSide);
    if(newW&&pl){
      const row={at:+(G.gt-t0).toFixed(3),wu:e.wu,base:e.wuBase,side:pl.side,cut:pl.cut,n:pl.n,chain:pl.chain,feint:!!pl.feint,hold:pl.hold,fin:pl.fin,thrust:!!pl.thrust};
      n.starts.push(row);if(pl.n===1&&prevState!=='windup')n.chains.push(pl.chain);if(pl.hold>0)n.holds++;
    }
    if(pl?.feinted&&!prevFeinted)n.feints++;
    if(e.state==='strike'&&prevState!=='strike')n.strikes++;
    if(e.state==='recover'&&prevState!=='recover')n.recover.push({st:e.st,open:Math.max(0,(e.openUntil||0)-G.gt)});
    if(e.cutRes&&e.struck&&!prevStruck)n.res[e.cutRes]=(n.res[e.cutRes]||0)+1;
    const u=e.group.userData;
    const pose=[u.head,u.chest,u.offArm,u.weaponArm,u.weaponElbow,u.weapon,u.hand,u.staff].filter(o=>o?.quaternion).map(o=>o.quaternion.toArray());
    if((f%3===0)||e.state==='windup'||e.state==='strike'){
      if(![...e.group.position.toArray(),...e.group.quaternion.toArray(),e.st,...pose.flat()].every(Number.isFinite))n.bad++;
      if(prevPose&&pose.length===prevPose.length&&(e.state==='windup'||e.state==='strike')){
        n.poseFrames++; const angle=Math.max(0,...pose.map((a,i)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((sum,v,j)=>sum+v*prevPose[i][j],0))))));
        if(angle>.0001)n.changingFrames++;
        n.largestTurn=Math.max(n.largestTurn,angle);
      }
      prevPose=pose;
    }
    prevState=e.state;prevMeasure=e.measT;prevSkip=e.skipT||0;prevN=pl?.n;prevSide=pl?.side;prevFeinted=!!pl?.feinted;prevStruck=!!e.struck;
   }
   n.time=G.gt-t0; out[form+':'+seed]=n;
   mouse(2,false);key('a',false);key('d',false);Math.random=originalRandom;
  }
  return out;
 },{forms:(process.env.FORMS||'juyo,soresu,makashi,djemso,staff').split(','),seeds:(process.env.SEEDS||'113,311').split(',').map(Number),frames:+(process.env.FRAMES||1200)}));
 writeFileSync(process.argv[2]||'duel-cadence.json',JSON.stringify({report,errors},null,2));
 for(const [id,n] of Object.entries(report)){
  console.log(id,JSON.stringify({time:+n.time.toFixed(1),measure:n.measure.length,averageMeasure:+mean(n.measure).toFixed(3),strings:n.chains.length,averageChain:+mean(n.chains).toFixed(2),strikes:n.strikes,skips:n.skips,feints:n.feints,holds:n.holds,minTell:Math.min(...n.starts.map(s=>s.base)),maxTell:Math.max(...n.starts.map(s=>s.wu)),res:n.res,bad:n.bad,poseFrames:n.poseFrames,changingFrames:n.changingFrames,largestTurn:+n.largestTurn.toFixed(3)}));
  assert.equal(n.bad,0,id+' nonfinite pose');
  assert.ok(n.strikes>1,id+' no ongoing exchange');
  assert.ok(n.changingFrames>0,id+' frozen sampled pose');
 }

 const faults=errors.filter(e=>!e.startsWith('Failed to load resource:'));
 assert.equal(faults.length,0,faults.join('\n'));
}finally{await browser.close()}
