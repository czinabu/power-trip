import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try {
const p=await browser.newPage({viewport:{width:340,height:420}}),errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{
 let vt=0,q=[];performance.now=()=>vt;requestAnimationFrame=f=>{q.push(f);return q.length};cancelAnimationFrame=()=>{};
 const frame=ms=>{vt+=ms;const r=q;q=[];for(const f of r)f(vt);return r.length};const pump=setInterval(()=>frame(1000/60),16);window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
 navigator.getGamepads=()=>[];
 for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_sandbox_map:'room',sw_wood:'0'}))localStorage.setItem(k,v);
 Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
});
await p.goto(pathToFileURL(process.env.DIST||process.cwd()+'/dist/index.html').href+'?jedi');
await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
await p.evaluate(()=>{const {G}=GAME;GAME.setHero('jedi');GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;GAME.shared.lockFallback=true;});
for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});await p.waitForTimeout(300);}
const data=await p.evaluate(()=>{
 const {G,player:h,gfx}=GAME,V=h.group.position.constructor;
 gfx.renderer.render=()=>{};gfx.composer.render=()=>{};window.__hold();
 if(G.mode!=='play'||G.sbMenu||G.paused||G.skillSelect)throw Error('sandbox not running');
 const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));const btn=(b,on)=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:b,bubbles:true}));
 const step=()=>{h.lastHurt=G.gt;h.stam=1000;h.force=1000;h.hp=Math.max(h.hp,999);if(!window.__step())throw Error('no queued frame');};
 G.finSlow=false;G.finCam=false;G.killCam=false;G.cutMouse=false;G.saberAssist='off';G.sbWood=false;G.wood=false;G.sandboxGod=true;
 const reset=(form)=>{btn(0,false);btn(2,false);for(const k of ['w','a','s','d','Shift'])key(k,false);GAME.sandboxClear();GAME.solids.length=0;G.hitstop=0;G.slowmo=1;G.slowmoT=0;h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=.24;h.queuedAtk=false;h.cutStr=null;h.lastCut=null;h.lastAtkEnd=-99;h._spinT=1e9;GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;for(let j=0;j<90;j++)step();};
 const attack=(k)=>{key(k,true);btn(0,true);step();key(k,false);btn(0,false);};
 const getFrame=(tag,f)=>{
   const R=h.rig, legs=[R.legL,R.legR], tracks=h._inertia.tracks,nodes=new Set([h.vis,R.hips,...legs.flatMap(l=>[l.hip,l.knee,l.ank])]);h.group.updateMatrixWorld(true);
   const shown=legs.map(l=>l.ank.getWorldPosition(new V()));
   const before=tracks.filter(t=>nodes.has(t.node)&&t.has).map(t=>({t,q:t.node.quaternion.clone(),p:t.node.position.clone()}));
   for(const {t} of before){t.node.rotation.copy(t.raw);if(t.pos)t.node.position.copy(t.rawP);}h.group.updateMatrixWorld(true);
   const raw=legs.map(l=>l.ank.getWorldPosition(new V()));
   for(const {t,q,p} of before){t.node.quaternion.copy(q);t.node.position.copy(p);}h.group.updateMatrixWorld(true);
   const foot=legs.map((l,i)=>({lock:!!h._legIK&&!!h._footing&&!h._footing.feet[i].step&&(h._gait?.w||0)<.1&&!h.flip&&h.grounded,raw:raw[i].toArray(),shown:shown[i].toArray(),err:raw[i].distanceTo(shown[i])}));
   return {tag,f,gt:G.gt,state:h.atkT>0?'attack':h.flip?'evade':h.deflectAnim?'parry':h.blockHeld?'guard':'idle',phase:h.atkT>0?h.swing.t/h.swing.dur:null,guard:!!h.blockHeld,foot,q:[h.vis,R.hips,R.waist,R.torso,R.chest,R.head,R.armR.sh,R.armR.el,R.armR.wr].map(n=>n.quaternion.toArray()), offsets:before.map(({t})=>[t.node===h.vis?'vis':t.node===R.hips?'hips':'leg',t.ang,t.off.length()]),hipY:R.hips.getWorldPosition(new V()).y};
 };
 const out={};
 for(const form of ['niman','makashi','ataru','djemso','staff','jarkai']){
  reset(form);const F=[];let i=0;const run=(n,tag)=>{for(let j=0;j<n;j++){step();F.push(getFrame(tag,i++));}};
  run(8,'idle');attack('a');run(4,'A windup');btn(2,true);run(15,'A→guard');btn(2,false);attack('d');run(20,'guard→D');btn(2,true);run(16,'D→guard');btn(2,false);attack('w');run(12,'guard→W');key('a',true);key('Shift',true);run(1,'W→evade');key('Shift',false);key('a',false);run(47,'evade settle');attack('d');run(45,'evade→D');out[form]=F;
 }
 return out;
});
writeFileSync(process.argv[2]||'body-flow.json',JSON.stringify(data));if(errors.length)throw Error(errors.join('\n'));
for(const [form,f] of Object.entries(data)){const feet=f.flatMap(x=>x.foot.filter(y=>y.lock));console.log(form,'lock frames',feet.length,'visual foot diff mean/max cm',...(feet.length?[feet.reduce((n,y)=>n+y.err,0)/feet.length*100,Math.max(...feet.map(y=>y.err))*100]:[0,0]),'states',[...new Set(f.map(x=>x.state))]);}
}finally{await browser.close();}
