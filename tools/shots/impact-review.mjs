// POWER TRIP: real directional strikes, guard break and crowd interaction in the built game.
import {chromium} from 'playwright';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),out=process.argv[2]||'crowd-focus.json';
const hero=process.env.HERO||'jedi';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 const p=await browser.newPage({viewport:{width:640,height:420}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  let vt=0,q=[];performance.now=()=>vt;requestAnimationFrame=f=>{q.push(f);return q.length};cancelAnimationFrame=()=>{};
  const frame=ms=>{vt+=ms;const run=q;q=[];for(const cb of run)cb(vt);return run.length};const pump=setInterval(()=>frame(1000/60),16);window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
  for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_camp_mando:'1',sw_trained_mando:'1',sw_sandbox_map:'room',sw_wood:'0'}))localStorage.setItem(k,v);
  Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
 });
 await p.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href+'?'+hero);await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
 await p.evaluate(hero=>{const {G}=GAME;GAME.setHero(hero);GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;},hero);
 for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});await p.waitForTimeout(500);}
 await p.waitForTimeout(1000);
 const result=await p.evaluate(({capture,only,sideView,hero})=>{
  const {G,player:h,enemies,gfx}=GAME,V=h.group.position.constructor;
  const render=gfx.renderer.render.bind(gfx.renderer),draw=gfx.composer.render.bind(gfx.composer);gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();GAME.shared.lockFallback=true;
  if(G.mode!=='play'||G.sbMenu||G.paused||G.skillSelect)throw Error('sandbox not active');
  G.finSlow=false;G.finCam=false;G.killCam=false;G.cutMouse=false;G.saberAssist='off';G.sbWood=false;G.wood=false;
  const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
  const mouse=on=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:0,bubbles:true}));
  let seen=new WeakSet(),events=[],f=0,records=new Map(),foes=[],snapshots={}, frames=[];
  const ringScan=()=>{for(const m of gfx.scene.children){const o=m.userData?.o;if(!m.userData?.active||!o||seen.has(o)||o.shape!=='ring'||!o.normal||Math.abs(o.normal.y)<.9)continue;seen.add(o);events.push({f,radius:o.size[1]/2,color:o.color,at:h.swing?.at??null,step:h.swing?.step??null});}};
  const step=()=>{h.lastHurt=G.gt;h.hp=Math.max(h.hp,999);h.stam=1000;h.force=1000;if(!window.__step())throw Error('no queued game frame');f++;ringScan();const sw=h.atkT>0?h.swing:null;if(sw?.anim){const r=records.get(sw.at)||{at:sw.at,step:sw.step,dir:sw.dir,heavy:false,applied:false,fin:!!sw.finBeat,beats:[],contacts:new Set(),tiers:new Set(),k:[],stomp:!!sw.stomp};r.heavy ||= !!sw.heavy;r.applied ||= !!sw.applied;r.tiers.add(GAME.focusTier());r.k.push(+((sw.t/sw.dur).toFixed(5)));if(sw.finStruck&&!r.beats.includes(sw.fin?.i))r.beats.push(sw.fin?.i);for(const e of sw.cutSet||[])if(foes.includes(e))r.contacts.add(foes.indexOf(e));records.set(sw.at,r);}
    frames.push({f,gt:G.gt,stop:G.hitstop,slow:G.slowmo,sw:sw?.at??null,phase:sw?.anim?sw.t/sw.dur:null,cut:sw?.pat?.ang??null,paid:sw?.impactPaid??false,finI:sw?.fin?.i??null,stomp:!!sw?.stomp,pose:foes.map(e=>({hp:e.hp,state:e.state,st:e.st,flinch:e.flinch||0,nudge:e.nudge?.toArray?.()??(e.nudge?[e.nudge.x,e.nudge.z]:null),pos:e.group.position.toArray(),posture:e.posture??null,guard:e.guardReel||0,reel:e.cutReel?{...e.cutReel}:null,root:e.group.rotation.toArray().slice(0,3),chest:e.group.userData.chest?.rotation.toArray().slice(0,3)??null,head:e.group.userData.head?.rotation.toArray().slice(0,3)??null,cut:sw?.hitAt?.get(e)?.cut?.toArray()??null,zone:sw?.hitAt?.get(e)?.zone??null}))});};
  const shot=()=>{
    const cam=GAME.camera, pos=cam.position.clone(), rot=cam.quaternion.clone();
    if(sideView&&foes[0]){ const p=foes[0].group.position; cam.position.set(p.x+4.2,p.y+2.2,p.z+2.5);cam.lookAt(p.x,p.y+1.25,p.z);cam.updateMatrixWorld(true); }
    gfx.renderer.render=render;draw();gfx.renderer.render=()=>{};const img=gfx.renderer.domElement.toDataURL('image/jpeg',.94);
    if(sideView){cam.position.copy(pos);cam.quaternion.copy(rot);cam.updateMatrixWorld(true);}return img;
  };
  const reset=(form,focus)=>{frames=[];mouse(false);for(const k of ['w','a','s','d','Shift','r'])key(k,false);GAME.sandboxClear();GAME.solids.length=0;G.sandboxGod=true;G.hitstop=0;G.slowmo=1;G.slowmoT=0;h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=.24;h.queuedAtk=false;h.cutStr=null;h.lastCut=null;h.lastAtkEnd=-99;h._spinT=1e9;h.focus=0;h.unleashT=0;if(hero==='mando'){h.up.darksaber=true;GAME.switchWeapon('darksaber');}else{GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;}for(let i=0;i<80;i++)step();h.focus=focus;h.focusHitT=0;h.unleashT=focus>=98?6:0;h._focusTier=GAME.focusTier();f=0;seen=new WeakSet();events=[];records=new Map();foes=[];snapshots={};};
  const spawn=(x,z,stagger=false,guard=false)=>{const pos=new V(x,0,z);GAME.spawnEnemy(guard?'duelist':'grunt',pos);const e=enemies.at(-1);for(let i=0;i<240&&e.state==='spawn';i++)step();e.group.position.copy(pos);e.aiHold=true;e.dummy=true;e.home={x,z};e.hp=e.maxHp=5000;if(!guard)e.dp=null;e.state=stagger?'stagger':'chase';e.st=stagger?4:0;e.finUntil=0;foes.push(e);};
  const crowd=(fin=false)=>{spawn(0,1.7,fin);spawn(-1.25,1.7);spawn(1.25,1.7);spawn(0,-2.6);spawn(-3.1,0);spawn(3.1,0);};
  const press=(k,hold=false)=>{key(k,true);mouse(true);step();key(k,false);if(!hold)mouse(false);};
  const cases=hero==='mando'?[['dark-finisher','darksaber',0,'finisher']]:[['left','niman',0,'a'],['right','niman',0,'d'],['overhead','niman',0,'w'],['niman-chain','niman',100,'chain'],['djem-chain','djemso',0,'chain'],['niman-heavy','niman',0,'heavy'],['guard','niman',0,'guard'],['no-break','niman',0,'parry'],['djem-finisher','djemso',0,'finisher'],['djem-stomp','djemso',0,'stomp'],['shiicho-finisher','shiicho',0,'finisher'],['staff-finisher','staff',0,'finisher'],['niman-finisher','niman',0,'finisher'],['vaapad-shatter','vaapad',0,'shatter'],['repulse','niman',0,'repulse']];
  const data={};
  for(const [name,form,focus,mode] of cases){if(only.length&&!only.includes(name))continue;
   reset(form,0);let seed=7;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);if(mode==='guard'||mode==='parry')spawn(0,1.4,false,true);else if(['a','d','w'].includes(mode))spawn(0,1.7);else crowd(mode==='finisher');
   for(let i=0;i<30;i++)step();h.focus=focus;h.focusHitT=0;h.unleashT=focus>=98?6:0;h._focusTier=GAME.focusTier();seen=new WeakSet();events=[];records=new Map();frames=[];f=0;
   if(hero==='mando'&&h.weapon!=='darksaber')throw Error('Darksaber not equipped');
   if(mode==='finisher'){foes[0].state='stagger';foes[0].st=4;foes[0].finUntil=0;}
   if(mode==='stomp'){h.riposteT=1.4;h.fluidRip=true;} // fixture: a held guard has just earned its reply
   if(mode==='shatter')foes[0].shatterUntil=G.gt+3; // fixture: the parry's existing reward
   const before=foes.map(e=>({hp:e.hp,position:e.group.position.toArray()}));
   if(mode==='guard'||mode==='parry'){
      const e=foes[0];if(!e.dp)throw Error('missing actual guard profile');e.posture=mode==='guard'?e.dp.posture-1:0;e.postureAt=G.gt;e.state='chase';e.st=0;e.group.rotation.y=Math.PI;
      key('e',true);key('e',false);
   } else if(mode==='repulse'){G.unlocked.repulse=true;G.unlocked.judge=false;h.force=1000;key('r',true);key('r',false);}
   else press(mode==='stomp'?'w':['a','d','w'].includes(mode)?mode:'a',mode==='heavy');
   let reactedAt=null,links=0,queuedAt=-1,held=mode==='heavy',lastEvents=0;
   for(let i=0;i<300;i++){
    const sw=h.atkT>0?h.swing:null;
    if(held&&(sw?.heavy||i>95)){mouse(false);held=false;}
    if(mode==='chain'&&links<3&&sw&&!sw.recoil&&sw.t/sw.dur>.55&&queuedAt!==sw.at){queuedAt=sw.at;links++;press(links%2?'d':'a');}
    step();
    if(capture&&events.length>lastEvents&&!snapshots.ring)snapshots.ring=shot();lastEvents=events.length;
    if(reactedAt===null&&foes.some((e,j)=>e.hp<before[j].hp||e.state==='stagger'&&mode==='guard')){reactedAt=f;if(capture)snapshots.contact=shot();}
    if(capture&&reactedAt!==null&&f===reactedAt+7)snapshots.reaction=shot();
    if(capture&&reactedAt!==null&&f===reactedAt+15)snapshots.follow=shot();
    if(i>45&&h.atkT<=0&&!h.fin&&mode!=='repulse')break;if(mode==='repulse'&&i>60)break;
   }
   mouse(false);
   const swings=[...records.values()].map(r=>({...r,contacts:[...r.contacts],tiers:[...r.tiers]}));const contact=new Set(swings.flatMap(r=>r.contacts));
   const targets=foes.map((e,i)=>({i,contact:contact.has(i),damage:before[i].hp-e.hp,move:new V(...before[i].position).distanceTo(e.group.position),state:e.state,staggerFrames:frames.filter(f=>f.pose[i]?.state==='stagger').length,flinchFrames:frames.filter(f=>f.pose[i]?.flinch>0).length}));
   data[name]={name,form,focus,mode,events,swings,targets,snapshots,tier:GAME.focusTier(),frames,reactedAt,dmgMul:GAME.focusDmgMul(),regenMul:GAME.focusRegenMul(),links};
  }
  return data;
 },{capture:!!process.env.CAPTURE,only:(process.env.CASES||"").split(",").filter(Boolean),sideView:!!process.env.SIDE_VIEW,hero});
 if(process.env.CAPTURE){mkdirSync(process.env.CAPTURE,{recursive:true});for(const [name,d] of Object.entries(result))for(const [k,v] of Object.entries(d.snapshots))writeFileSync(path.join(process.env.CAPTURE,name+'-'+k+'.jpg'),Buffer.from(v.split(',')[1],'base64'));}
 for(const d of Object.values(result))delete d.snapshots;
 writeFileSync(out,JSON.stringify(result,null,2));if(errors.length)throw Error(errors.join('\n'));
 for(const [name,d] of Object.entries(result)){
   const total=d.targets.reduce((a,t)=>a+t.damage,0),off=d.targets.filter(t=>!t.contact&&t.damage>0),rings=d.events.map(e=>[e.radius,e.color]);
   console.log(name,JSON.stringify({first:d.reactedAt,peakStop:Math.max(...d.frames.map(f=>f.stop)),frozen:d.frames.filter(f=>f.stop>0).length,maxSlow:Math.min(...d.frames.map(f=>f.slow)),swings:d.swings.map(s=>({step:s.step,heavy:s.heavy,fin:s.fin,applied:s.applied,tiers:s.tiers,contacts:s.contacts,beats:s.beats,stomp:s.stomp})),rings,total,off,links:d.links}));
   if(name==='djem-stomp'&&!d.swings.some(s=>s.stomp&&s.applied))throw Error('actual Forward Stomp did not run');
   if(name.endsWith('finisher')&&!d.swings.some(s=>s.fin&&s.applied&&s.beats.length))throw Error('actual finisher did not run');
   if(!['repulse','guard','no-break'].includes(name)&&!d.swings.some(s=>s.applied))throw Error(name+' attack did not run');
 }
}finally{await browser.close()}
