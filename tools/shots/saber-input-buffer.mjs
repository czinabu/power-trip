// POWER TRIP (testing only). A click queues its own directional intention, not later input.
// DIST=<index.html> node tools/shots/saber-input-buffer.mjs <out.json> [forms]
// GATE=1 checks the expected queued angle, diagonal and neutral intent, expiry and timing.
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=process.argv[2]||'saber-input-buffer.json',forms=(process.argv[3]||'niman,djemso').split(',');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
const p=await browser.newPage({viewport:{width:340,height:420}});
p.on('pageerror',e=>console.error(e.message));
await p.addInitScript(()=>{
 let vt=0,q=[];performance.now=()=>vt;requestAnimationFrame=f=>{q.push(f);return q.length;};cancelAnimationFrame=()=>{};
 const frame=ms=>{vt+=ms;const run=q;q=[];for(const cb of run)cb(vt);return run.length;};
 const pump=setInterval(()=>frame(1000/60),16);window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
 for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_sandbox_map:'room'}))localStorage.setItem(k,v);
 Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
});
await p.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href+'?jedi');
await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
await p.evaluate(()=>{const {G}=GAME;G.hero='jedi';GAME.setHero('jedi');GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;});
for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){
 await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});
 await p.waitForTimeout(500);
}
await p.waitForTimeout(1500);
const data=await p.evaluate(forms=>{
 const {G,player:h,gfx}=GAME;gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();GAME.shared.lockFallback=true;G.saberAssist='off';G.cutMouse=false;
 const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
 const mouse=on=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:0,bubbles:true}));
 let frame=0;const step=()=>{h.lastHurt=G.gt;h.stam=999;h.force=999;h.hp=Math.max(h.hp,999);if(!window.__step())throw Error('no game frame queued');frame++;};
 const keys=(ks,on)=>{for(const k of ks)key(k,on);};
 const reset=()=>{keys(['w','a','s','d','Shift'],false);mouse(false);GAME.sandboxClear();GAME.solids.length=0;G.sandboxGod=true;h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=.2;h.queuedAtk=false;h.cutStr=null;h.lastCut=null;h.lastAtkEnd=-99;h._spinT=1e9;h.atkBuf=null;h.atkBufCut=null;h.swingLock=0;for(let i=0;i<75;i++)step();frame=0;};
 const click=ks=>{keys(ks,true);mouse(true);step();mouse(false);};
 const record=sw=>({id:sw.pat.id,ang:sw.pat.ang??null,h:sw.h,dir:sw.dir,flowCut:sw.flowCut,dur:sw.dur,ts:sw.anim?.ts??null,at:sw.at,frame,applied:null});
 const observe=sw=>{const out=record(sw);for(let n=0;n<60&&h.swing===sw&&h.atkT>0;n++){if(sw.applied&&out.applied===null)out.applied=frame-out.frame;step();}return out;};
 const res={};
 for(const form of forms){
  GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;res[form]={};
  const C=[['held-left',['a'],['a']],['release-left',['a'],[]],['change-left-to-right',['a'],['d']],['down-diagonal',['w','a'],[]],['up-diagonal',['s','a'],[]],['neutral-kept',[],[]],['neutral-then-left',[],['a']]];
  for(const [name,intent,later] of C){
   reset();click(['d']);keys(['d'],false);const first=h.swing;if(!first||first.pat.ang!==180)throw Error(form+' first D did not start');
   for(let i=0;i<30&&first.t/first.dur<.48;i++)step();
   if(h.swing!==first||!(h.atkT>0))throw Error('first cut did not progress');
   const qf=frame;click(intent);if(!h.queuedAtk)throw Error(form+' '+name+' click was not queued');
   keys(intent,false);keys(later,true);
   for(let i=0;i<40&&h.swing===first;i++)step();
   if(h.swing===first||!h.swing||!(h.atkT>0))throw Error(form+' '+name+' queued cut did not launch');
   const second=h.swing;keys(later,false);res[form][name]={pressed:qf,second:observe(second)};
  }
  for(const [name,lock] of [['short-lock',.12],['expired-lock',.38]]){
   reset();h.swingLock=lock;click(['a']);keys(['a'],false);
   const buffered=h.atkBuf!=null;
   if(!buffered)throw Error(name+' was not buffered');
   for(let i=0;i<42&&!(h.atkT>0);i++)step();
   res[form][name]={buffered,remaining:h.atkBuf!=null,second:h.atkT>0?observe(h.swing):null};
  }
 }
 return res;
},forms);
writeFileSync(out,JSON.stringify(data,null,2));
for(const [form,C] of Object.entries(data)){
 console.log(form,JSON.stringify(Object.fromEntries(Object.entries(C).map(([k,v])=>[k,v.second?{ang:v.second.ang,h:v.second.h,dir:v.second.dir,launch:v.second.frame,apply:v.second.applied,dur:v.second.dur,flow:v.second.flowCut}:null]))));
 if(process.env.GATE==='1'){
  const a=n=>C[n].second;
  for(const [name,angle] of [['held-left',0],['release-left',0],['change-left-to-right',0],['down-diagonal',45],['up-diagonal',315],['short-lock',0]])if(a(name)?.ang!==angle)throw Error(form+' '+name+' expected '+angle+' got '+a(name)?.ang);
  if(a('expired-lock')||C['expired-lock'].remaining)throw Error('expired input launched or remained');
  const sig=r=>[r.ang,r.h,r.dir,r.frame,r.applied,r.dur,r.flowCut];
  for(const n of ['release-left','change-left-to-right'])if(JSON.stringify(sig(a(n)))!==JSON.stringify(sig(a('held-left'))))throw Error(form+' '+n+' timing differed from held intent');
  if(JSON.stringify(sig(a('neutral-then-left')))!==JSON.stringify(sig(a('neutral-kept'))))throw Error(form+' neutral intent changed');
 }
}
}finally{await browser.close();}
