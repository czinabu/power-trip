// POWER TRIP (testing only). Measures visible vs solved saber contact at 60 Hz in the actual sandbox.
// DIST=<index.html> node tools/shots/saber-contact.mjs <out.json> [forms]
// GATE=1 rejects added visual contact gap above 2 cm; BASELINE=<prior.json> requires identical attack timeline.
// CAPTURE=<dir> records matching Djem So/staff transition stills at frames 23,24,25,27,30,34.
// No gameplay hooks or altered poses: pose inspection is temporary and all transforms are restored before the next tick.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=process.argv[2]||'saber-contact.json', forms=(process.argv[3]||'djemso,soresu,staff,jarkai').split(',');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:340,height:420}});
 page.on('pageerror',e=>console.error(e.message));
 await page.addInitScript(()=>{
  // Keep RAF queued from the very first request; switching from the host RAF can strand a scheduled game frame.
  let vt=0,q=[];
  performance.now=()=>vt; window.requestAnimationFrame=f=>{q.push(f);return q.length;};
  window.cancelAnimationFrame=()=>{};
  const frame=ms=>{vt+=ms;const run=q;q=[];for(const f of run)f(vt);return run.length;};
  const pump=setInterval(()=>frame(1000/60),16);
  window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
  try{for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_sandbox_map:'grassland',sw_camp_jedi:'1',sw_trained_jedi:'1'}))localStorage.setItem(k,v);}catch(e){}
  Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
 });
 await page.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href+'?jedi');
 await page.waitForFunction(()=>window.GAME&&GAME.G&&document.getElementById('hero-jedi'),null,{timeout:90000});
 await page.evaluate(()=>{const {G}=GAME;G.hero='jedi';GAME.setHero('jedi');GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;});
 for(let i=0;i<60&&!(await page.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){
  await page.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});
  await page.waitForTimeout(500);
 }
 await page.waitForTimeout(3000);
 if(!await page.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect))throw Error('sandbox is not active');
 const res=await page.evaluate(([forms,capture])=>{
  const {G,player:p,solids,gfx,camera}=GAME,R=p.rig,V=p.group.position.constructor;
  const draw=gfx.composer.render.bind(gfx.composer),render=gfx.renderer.render.bind(gfx.renderer);
  gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();
  const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
  const guard=on=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:2,bubbles:true}));
  const step=()=>{p.lastHurt=G.gt;p.stam=999;p.force=999;p.hp=Math.max(p.hp,999);if(!window.__step())throw Error('no game frame queued');};
  const hit=()=>{p.atkHeld=false;GAME.tryAttack();};
  const reset=()=>{for(const k of ['w','a','s','d','Shift'])key(k,false);guard(false);GAME.sandboxClear();solids.length=0;G.sandboxGod=true;G.yaw=0;G.pitch=.12;p.queuedAtk=false;p.group.position.set(0,0,0);p.vel.set(0,0,0);p.moveVel.set(0,0,0);p.vy=0;p.flow=0;p.cutStr=null;p.lastCut=null;p.lastAtkEnd=-99;for(let i=0;i<90;i++)step();};
  const sample=()=>{
   const node=p.saberHand,root=p.saberBladeRoot||node;
   if(!node||node.parent!==R.sockets.handR)return null;
   const offLocal=node.position.clone();offLocal.x*=-1;
   const isStaff=!!root.userData.staff, measure=()=>{
    const left=R.armL.wr.localToWorld(offLocal.clone());
    const at=root.localToWorld(new V(0,isStaff?-.34:-.15,0));
    const tip=root.localToWorld(new V(0,1.65,0));
    return {gap:left.distanceTo(at),tip:tip.toArray(),left:left.toArray(),at:at.toArray()};
   };
   p.group.updateMatrixWorld(true);const shown=measure(),S=p._inertia;
   const save=[];
   if(S&&S.rig===R)for(const t of S.tracks){if(!t.has)continue;save.push([t.node,t.node.quaternion.clone(),t.pos?t.node.position.clone():null]);t.node.rotation.copy(t.raw);if(t.pos)t.node.position.copy(t.rawP);}
   p.group.updateMatrixWorld(true);const raw=measure();
   for(const [j,q,v] of save){j.quaternion.copy(q);if(v)j.position.copy(v);}
   p.group.updateMatrixWorld(true);
   const sw=p.atkT>0?p.swing:null;
   return {shown,raw,k:sw?sw.t/sw.dur:null,at:sw?.at??null,app:!!sw?.applied,pat:sw?.pat?.id||null,two:!!sw?.anim?.two,guard:p.blockHeld};
  };
  const results={};
  const shot=()=>{const q=camera.quaternion.clone(),x=camera.position.clone(),fov=camera.fov;const pos=p.group.position;camera.position.set(pos.x+1.35,pos.y+1.75,pos.z+2.8);camera.lookAt(pos.x,pos.y+1.28,pos.z);camera.fov=27;camera.updateProjectionMatrix();camera.updateMatrixWorld();gfx.renderer.render=render;draw();gfx.renderer.render=()=>{};const data=gfx.renderer.domElement.toDataURL('image/jpeg',.94);camera.position.copy(x);camera.quaternion.copy(q);camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();return data;};
  let seed=7;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const form of forms){
   GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;reset();
   const rows=[];
   for(let f=0;f<180;f++){
    if(f===8)guard(true);
    if(f===23)guard(false);
    if(f===24||f===46||f===68||f===90)hit();
    if(f===104)key('w',true);
    if(f===117)hit();
    if(f===120)key('w',false);
    if(f===147)guard(true);
    if(f===168)guard(false);
    step();const a=sample();if(a){const img=capture&&['staff','djemso'].includes(form)&&[23,24,25,27,30,34].includes(f)?shot():null;rows.push({...a,f,img});}
   }
   results[form]=rows;
  }
  return results;
 },[forms,!!process.env.CAPTURE]);
 if(process.env.CAPTURE){mkdirSync(process.env.CAPTURE,{recursive:true});for(const [form,rows] of Object.entries(res))for(const r of rows){if(r.img)writeFileSync(path.join(process.env.CAPTURE,form+'-'+String(r.f).padStart(3,'0')+'.jpg'),Buffer.from(r.img.split(',')[1],'base64'));delete r.img;}}
 writeFileSync(out,JSON.stringify(res,null,2));
 if(process.env.BASELINE){
  const baseline=JSON.parse(readFileSync(process.env.BASELINE,'utf8'));
  const timeline=rows=>JSON.stringify(rows.map(r=>[r.f,r.k==null?null:+r.k.toFixed(5),r.app,r.pat,r.two,r.guard]));
  for(const [form,rows] of Object.entries(res)){
   if(!baseline[form]||timeline(rows)!==timeline(baseline[form]))throw Error(form+' attack timeline changed');
   console.log(form,'attack timeline unchanged from baseline');
  }
 }
 for(const [form,rows] of Object.entries(res)){
  const swingFrames=rows.filter(r=>r.k!=null), distinct=new Set(swingFrames.map(r=>r.at)); if(swingFrames.length<20||distinct.size<2||new Set(swingFrames.map(r=>r.k)).size<10||!swingFrames.some(r=>r.app))throw Error(form+' attacks did not actually run: '+swingFrames.length+'/'+distinct.size);
  console.log(form,'active attack frames',swingFrames.length,'distinct swings',distinct.size,'strike frames',swingFrames.filter(r=>r.app).length);
  const locked=rows.filter(r=>r.raw.gap<.05&&r.two); if(['djemso','soresu','staff'].includes(form)&&locked.length<30)throw Error(form+' did not exercise two-handed contact');
  const added=locked.map(r=>({f:r.f,k:r.k,raw:r.raw.gap,shown:r.shown.gap,extra:r.shown.gap-r.raw.gap})).sort((a,b)=>b.extra-a.extra);
  const worst=added[0];
  console.log(form,'firm contact frames',locked.length,'max added gap cm',worst?+(worst.extra*100).toFixed(2):null,'frame',worst?.f,'raw/shown',worst?[(worst.raw*100).toFixed(2),(worst.shown*100).toFixed(2)]:null);
  if(process.env.GATE==='1'&&worst&&worst.extra>.02)throw Error(form+' visible blend added more than 2 cm to firm hilt contact');
 }
}finally{await browser.close();}
