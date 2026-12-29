// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Built-game positioning check; VERIFY=0 records an untouched comparison.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import fs from 'node:fs';
const errors=[],browser=await launchSimBrowser(),out=process.argv[2]||'flank-baseline.json';
try{
const page=await steppedPage(browser,'jedi',errors);
const result=await page.evaluate(({filter,seedBase})=>{
 const {G,player,enemies,solids}=GAME,now=()=>GAME.APPRENTICE.apprenticeNow(),a=()=>now().ally;
 const profile=GAME.PROFILE.profileOf('jedi');profile.sides={...(profile.sides||{}),'side:ledger-child':1};
 GAME.APPRENTICE.apprenticeMet('jedi');T.need(GAME.APPRENTICE.takeApprentice('jedi'),'could not take Tavi');
 GAME.startSandbox();G.mode='play';G.paused=false;T.step(60);T.need(T.until(a,300),'Tavi never came');
 // The room can include extra sandbox squadmates. This fixture is actually
 // 2v1: only the real apprentice and the master remain; no invisible colliders.
 const squad=GAME.squad.allies;
 for(let i=squad.length-1;i>=0;i--)if(squad[i]!==a()){
   const mate=squad[i];mate.group.parent?.remove(mate.group);mate.tag?.parent?.remove(mate.tag);mate.bar?.parent?.remove(mate.bar);squad.splice(i,1);
 }
 T.need(squad.length===1&&squad[0]===a(),'fixture is not a genuine two-Jedi engagement');
 const original=solids.slice();let seed=1;
 const reset=(walls=[])=>{
  T.clear();G.spawnQueue.length=0;T.step(120);T.need(T.until(a,300),'Tavi gone');
  solids.splice(0,solids.length,...original,...walls);GAME.nav.buildNav();
  T.put(0,4);G.yaw=Math.PI;player.lockTarget=null;player.lockLoose=false;G.squadFocus=null;
  Object.assign(a(),{mark:null,target:null,seekT:0,rush:null,padawanFlank:null,padawanShared:null});
  a().group.position.set(.55,0,6);a().mv.x=a().mv.z=0;a().hp=a().maxHp;
  const F=GAME.padawanNow();Object.assign(F,{foe:null,other:null,callFoe:null,callAt:-99,coverAt:G.gt+999,coverT:0,nextAt:0});
  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296};
 };
 const spawn=(type,x=0,z=0)=>{GAME.spawnEnemy(type,T.P().clone().set(x,0,z),{});const e=enemies.at(-1);e.hp=e.maxHp=5000;return e;};
 const start=(e)=>{T.need(T.until(()=>e.state!=='spawn',300),'not spawned');e.group.position.set(0,0,0);player.lockTarget=e;player.lockLoose=false;G.squadFocus=e;G.squadFocusT=G.gt;a().seekT=0;};
 const wall=(x,z,hx,hz)=>({x,z,hx,hz,h:3.4,box:true});
 const cases=[['open','grunt',[],false],['rotating','acolyte',[],true],['side-wall','grunt',[wall(2.1,-.4,.8,2.4)],false],['narrow','grunt',[wall(2.1,0,1.15,7),wall(-2.1,0,1.15,7)],false],['reopen','grunt',[wall(2.1,0,1.15,7),wall(-2.1,0,1.15,7)],false],['live','grunt',[],false]];
 const results=[];
 for(const [name,type,walls,rotate] of cases){
  if(filter&&!new RegExp(filter).test(name))continue;
  seed=seedBase;reset(walls);const e=spawn(type);start(e);a().group.position.set(.55,0,6);a().target=null;a().seekT=0;
  const rows=[];let min=99,hit=0,lane=0,near=0,inRange=0,shared=0,wallFrames=0;
  for(let i=0;i<720;i++){
    if(name==='reopen'&&i===360){solids.splice(0,solids.length,...original);GAME.nav.buildNav()}
    const theta=rotate&&i>180?Math.min(Math.PI*0.85,(i-180)/300*Math.PI*.85):0;
    T.put(Math.sin(theta)*4,Math.cos(theta)*4);G.yaw=Math.atan2(-T.P().x,-T.P().z);
    a().hp=a().maxHp;player.hp=player.maxHp||100;
    if(name!=='live'){e.group.position.set(0,0,0);e.state='chase';e.stunT=0;e.token=null;}
    T.step(1);const p=a().group.position,q=e.group.position,h=T.P(),ux=p.x-q.x,uz=p.z-q.z,vx=h.x-q.x,vz=h.z-q.z,d=Math.hypot(ux,uz),hd=Math.hypot(vx,vz),sep=Math.hypot(p.x-h.x,p.z-h.z);
    const angle=Math.acos(Math.max(-1,Math.min(1,(ux*vx+uz*vz)/Math.max(.001,d*hd))))*180/Math.PI;
    const frac=(ux*vx+uz*vz)/Math.max(.001,hd*hd),laneDist=Math.hypot(ux-vx*Math.max(0,Math.min(1,frac)),uz-vz*Math.max(0,Math.min(1,frac)));
    if(i>=150){min=Math.min(min,sep);lane+=frac>0&&frac<1.1&&laneDist<1.15?1:0;near+=angle<60?1:0;inRange+=d<3.2?1:0;shared+=a().target===e?1:0;wallFrames+=(name==='reopen'&&i>=360?[]:walls).some(w=>Math.abs(p.x-w.x)<w.hx&&Math.abs(p.z-w.z)<w.hz)?1:0;}
    if(i%15===0)rows.push({i,angle,sep,d,x:p.x,z:p.z,atk:a().hb?.S.state.atkT||0,health:e.hp,target:a().target===e,flank:a().padawanFlank,mv:{x:a().mv.x,z:a().mv.z},route:a().rt?.pts,clearance:GAME.navClearance(p.x,p.z)});
  }
  results.push({name,min,lane,near,inRange,shared,wallFrames,hp:e.hp,rows});
 }
 solids.splice(0,solids.length,...original);GAME.nav.buildNav();
 return results;
},{filter:process.env.CASES||'',seedBase:+(process.env.SEED||447)});
fs.writeFileSync(out,JSON.stringify(result,null,2));console.log(result.map(({rows,...r})=>JSON.stringify(r)).join('\n'));console.log('errors',errors);
if(errors.length)process.exitCode=1;
if(process.env.VERIFY!=='0'){
 const fail=[];
 for(const r of result){
  if(r.wallFrames)fail.push(r.name+' entered a wall');
  if(r.lane>25)fail.push(r.name+' occupied attack lane '+r.lane+' frames');
  if(r.min<1.35)fail.push(r.name+' crowded master');
  if(['open','rotating','side-wall'].includes(r.name)&& (r.shared<540||r.inRange<500||r.near>60||r.hp>=5000))fail.push(r.name+' lost angle, range, target, or contact');
  if(r.name==='narrow'&&(r.hp<5000||r.shared<540))fail.push('narrow corridor did not wait safely on shared target');
  if(r.name==='reopen'&&(r.hp>=5000||!r.rows.slice(-10).every(x=>x.target&&x.angle>60)))fail.push('did not reclaim flank when corridor opened');
  if(r.name==='live'&&r.hp>=5000)fail.push('no live duel damage');
 }
 if(fail.length){console.error(fail.join('\n'));process.exitCode=1;}
}
}finally{await browser.close()}
