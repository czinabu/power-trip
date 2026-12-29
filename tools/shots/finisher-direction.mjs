// POWER TRIP: real WASD finisher input regression against the built game.
// DIST=<html> node tools/shots/finisher-direction.mjs <output.json> [forms]
// BASELINE=<json> GATE=1 compares authored beat timing and outcomes; CAPTURE=<directory> saves real strike stills.
import { chromium } from 'playwright';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),out=process.argv[2]||'finisher-direction.json';
const hero=process.env.HERO||'jedi'; const forms=(process.argv[3]||'niman,djemso,makashi,soresu,shien,ataru,staff,jarkai,shiicho,juyo,vaapad').split(',');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try {
 const p=await browser.newPage({viewport:{width:560,height:420}}),errors=[];
 p.on('pageerror',e=>errors.push(e.stack||e.message));
 await p.addInitScript(()=>{
  let vt=0,q=[];performance.now=()=>vt;requestAnimationFrame=f=>{q.push(f);return q.length};cancelAnimationFrame=()=>{};
  const frame=ms=>{vt+=ms;const run=q;q=[];for(const cb of run)cb(vt);return run.length};const pump=setInterval(()=>frame(1000/60),16);window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
  for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_camp_mando:'1',sw_trained_mando:'1',sw_sandbox_map:'room'}))localStorage.setItem(k,v);
  Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
 });
 await p.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href+'?'+hero);
 await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
 await p.evaluate(hero=>{const {G}=GAME;GAME.setHero(hero);GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;},hero);
 for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){
  await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});
  await p.waitForTimeout(500);
 }
 await p.waitForTimeout(1000);
 const data=await p.evaluate(([forms,capture,hero])=>{
  const {G,player:h,gfx,enemies}=GAME,V=h.group.position.constructor;
  const render=gfx.renderer.render.bind(gfx.renderer),draw=gfx.composer.render.bind(gfx.composer);gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();GAME.shared.lockFallback=true;
  G.saberAssist='off';G.finSlow=false;G.finCam=false;G.killCam=false;G.cutMouse=false;G.swingMirror=false;
  if(G.mode!=='play'||G.sbMenu||G.paused||G.skillSelect)throw Error('sandbox not active');
  const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
  const mouse=on=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:0,bubbles:true}));
  const step=()=>{h.lastHurt=G.gt;h.stam=999;h.force=999;h.hp=Math.max(h.hp,999);if(!window.__step())throw Error('no game frame queued');};
  const shot=()=>{gfx.renderer.render=render;draw();gfx.renderer.render=()=>{};return gfx.renderer.domElement.toDataURL('image/jpeg',.94)};
  const reset=(pitch,flip=false)=>{for(const k of ['w','a','s','d','Shift'])key(k,false);mouse(false);GAME.sandboxClear();GAME.solids.length=0;G.sandboxGod=true;G.hitstop=0;G.slowmo=1;G.slowmoT=0;h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=pitch;G.swingMirror=flip;h.queuedAtk=false;h.cutStr=null;h.lastCut=null;h.lastAtkEnd=-99;h._spinT=1e9;for(let i=0;i<80;i++)step();};
  const foe=()=>{const p=h.group.position;GAME.spawnEnemy('grunt',new V(p.x,0,p.z+2.2));const e=enemies.at(-1);for(let i=0;i<200&&e.state==='spawn';i++)step();e.group.position.set(p.x,0,p.z+2.2);e.state='stagger';e.st=4;e.finUntil=0;return e;};
  const sample=(e,f)=>{
   const sw=h.atkT>0?h.swing:null;if(!sw?.anim)return null;
   const B=new V(),T=new V();h.group.updateMatrixWorld(true);if(!GAME.duel.bladeSegment(B,T))throw Error('no live blade segment');
   const base=B.clone(),tip=T.clone(),pos=h.group.position,center=e.group.position;
   const s=h._inertia,save=[];for(const t of s?.tracks||[]){if(!t.has)continue;save.push([t.node,t.node.quaternion.clone(),t.pos?t.node.position.clone():null]);t.node.rotation.copy(t.raw);if(t.pos)t.node.position.copy(t.rawP)}
   h.group.updateMatrixWorld(true);if(!GAME.duel.bladeSegment(B,T))throw Error('no live blade segment');const rawBase=B.toArray(),rawTip=T.toArray();for(const [j,q,v] of save){j.quaternion.copy(q);if(v)j.position.copy(v)}h.group.updateMatrixWorld(true);
   return {f,i:sw.fin?.i??-1,last:!!sw.finLast,directed:!!sw.finDirection,pat:sw.pat.id,ang:sw.pat.ang??null,dir:sw.dir,h:sw.h,k:sw.t/sw.dur,dur:sw.dur,app:!!sw.applied,struck:!!sw.finStruck,original:sw.finBeat?.pat??null,spin:sw.anim.spin,hop:sw.anim.hop,edge:sw.finBeat?.edge??null,ts:sw.anim.ts,wind:sw.anim.wind,tf:sw.anim.tf,base:base.toArray(),tip:tip.toArray(),rawBase,rawTip,p:pos.toArray(),foe:center.toArray(),hp:e.hp,dead:e.dead,keys:sw.anim.keys.map(k=>[k.hand.toArray(),k.blade.toArray()])};
  };
  const results={};let seed=7;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const form of forms){if(hero==='mando'){h.up.darksaber=true;GAME.switchWeapon('darksaber');for(let i=0;i<90;i++)step();if(h.weapon!=='darksaber')throw Error('Darksaber unavailable');}else{GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;}results[form]={};
   const cases=['niman','djemso'].includes(form)?[['neutral',[],.2],['left',['a'],.2],['right',['d'],.2],['down-left',['w','a'],.2],['up-left',['s','a'],.2],['forward',['w'],.2],['rear',['s'],.2],['left-mirror',['a'],.2,true],['high-left',['a'],-.08],['low-left',['a'],.58],['queued-left',['a'],.2,false,'queue'],['locked-left',['a'],.2,false,'lock']]:[['neutral',[],.2],['left',['a'],.2],['right',['d'],.2]];
   for(const [name,keys,pitch,mirror,buffer] of cases){reset(pitch,mirror);if(h.atkT>0||h.fin)throw Error(form+' reset failed');let e;
    e=foe(); if(buffer==='queue'){e.group.position.z=h.group.position.z+12;e.state='move';mouse(true);step();mouse(false);for(let i=0;i<100&&!(h.swing?.t/h.swing?.dur>.5);i++)step();e.group.position.set(h.group.position.x,0,h.group.position.z+2.2);e.state='stagger';e.st=4;}
    if(buffer==='queue'){/* spawn settle can advance the previous cut; ensure genuinely queued if necessary */ if(!h.atkT)throw Error(form+' queued case prior swing ended');}
    if(buffer==='lock')h.swingLock=.11;
    for(const k of keys)key(k,true);mouse(true);step();mouse(false);for(const k of keys)key(k,false);if(buffer)key('d',true);
    const rows=[];let dead=null,img=null,started=false;for(let f=0;f<180;f++){step();if(f===12&&buffer)key('d',false);const r=sample(e,f);if(r){if(r.i>=0)started=true;rows.push(r);if(capture&&['niman','djemso'].includes(form)&&['neutral','left','right'].includes(name)&&r.last&&!img&&r.k>=r.ts+.08)img=shot();}if(e.dead&&dead===null)dead=f;if(started&&!h.fin&&!h.atkT)break;}
    results[form][name]={rows,dead,started,hp:e.hp,img};
   }
  }
  return results;
 },[forms,!!process.env.CAPTURE,hero]);
 if(process.env.CAPTURE){mkdirSync(process.env.CAPTURE,{recursive:true});for(const [form,C] of Object.entries(data))for(const [name,r] of Object.entries(C)){if(r.img)writeFileSync(path.join(process.env.CAPTURE,form+'-'+name+'.jpg'),Buffer.from(r.img.split(',')[1],'base64'));delete r.img;}}
 writeFileSync(out,JSON.stringify(data,null,2));if(errors.length)throw Error(errors.join('\n'));
 const all=(d)=>Object.fromEntries(Object.entries(d).map(([form,C])=>[form,Object.fromEntries(Object.entries(C).map(([name,r])=>{const last=r.rows.filter(x=>x.last),first=last[0],t=last.filter(x=>x.k>=x.wind&&x.k<=x.tf);const dx=t.length?t.at(-1).tip[0]-t[0].tip[0]:0,dy=t.length?t.at(-1).tip[1]-t[0].tip[1]:0;const strikes=r.rows.filter((x,i)=>x.struck&&!r.rows[i-1]?.struck||x.struck&&r.rows[i-1]?.i!==x.i).map(x=>[x.i,x.f,x.original,x.edge]);return [name,{started:r.started,dead:r.dead,ang:first?.ang,dir:first?.dir,h:first?.h,dur:first?.dur,spin:first?.spin,hop:first?.hop,dx,dy,strikes,frames:last.length}];}))]));
 const m=all(data);writeFileSync(out.replace(/\.json$/i,'')+'-metrics.json',JSON.stringify(m,null,2));const prior=process.env.BASELINE?JSON.parse(readFileSync(process.env.BASELINE,'utf8')):null, old=prior?all(prior):null;
 for(const [form,C] of Object.entries(m))for(const [name,r] of Object.entries(C)){
  console.log(form,name,JSON.stringify(r));if(process.env.GATE!=='1')continue;const b=old?.[form]?.[name];
  if(name==='rear'){if(r.started)throw Error(form+' rear input used a frontal finisher');continue;}
  if(!r.started||r.dead==null||r.frames<5)throw Error(form+' '+name+' no completed actual finisher');
  if(b&&(JSON.stringify(r.strikes)!==JSON.stringify(b.strikes)||r.dead!==b.dead||r.dur!==b.dur||r.spin!==b.spin||r.hop!==b.hop))throw Error(form+' '+name+' changed beat/strike timeline');
  const wanted={left:0,right:180,'down-left':45,'up-left':315,forward:90,'left-mirror':180,'high-left':0,'low-left':0,'queued-left':0,'locked-left':0}[name];
  if(wanted!==undefined&&r.ang!==wanted)throw Error(form+' '+name+' lost direction: '+r.ang);
  if(name==='neutral'&&r.ang!==null)throw Error(form+' neutral became directional');
  if(['left','high-left','low-left','queued-left','locked-left','down-left','up-left'].includes(name)&&r.dx<1)throw Error(form+' '+name+' did not actually move left');
  if(['right','left-mirror'].includes(name)&&r.dx>-1)throw Error(form+' '+name+' did not actually move right');
  if(name==='down-left'&&r.dy>-1||name==='up-left'&&r.dy<1)throw Error(form+' '+name+' lost vertical diagonal component');
  if(prior){const keys=v=>v.rows.filter(x=>x.i>=0&&(!x.last||name==='neutral')).map(x=>x.keys);if(JSON.stringify(keys(prior[form][name]))!==JSON.stringify(keys(data[form][name])))throw Error(form+' '+name+' changed authored lead-in or neutral pose');}
 }
}finally{await browser.close()}
