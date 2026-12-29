// Actual built-game WASD, press ownership, late finisher and defensive recovery input audit.
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),out=process.argv[2]||'saber-flow-input.json';
const forms=(process.argv[3]||'niman,djemso,ataru,makashi,soresu,shien,shiicho,juyo,vaapad,staff,jarkai').split(',');
const hero=process.env.HERO||'jedi', full=!!process.env.FULL;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try {
 const p=await browser.newPage({viewport:{width:340,height:420}}), errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  let vt=0,q=[];performance.now=()=>vt;requestAnimationFrame=f=>{q.push(f);return q.length};cancelAnimationFrame=()=>{};
  const frame=ms=>{vt+=ms;const run=q;q=[];for(const cb of run)cb(vt);return run.length};const pump=setInterval(()=>frame(1000/60),16);window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
  for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_camp_mando:'1',sw_trained_mando:'1',sw_sandbox_map:'room',sw_wood:'0'}))localStorage.setItem(k,v);
  Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
 });
 await p.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href+'?'+hero);
 await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
 await p.evaluate(hero=>{const {G}=GAME;GAME.setHero(hero);GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;},hero);
 for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});await p.waitForTimeout(500);}
 await p.waitForTimeout(900);
 const result=await p.evaluate(({forms,hero,full})=>{
  const {G,player:h,gfx,enemies}=GAME,V=h.group.position.constructor;
  gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();GAME.shared.lockFallback=true;
  G.saberAssist='off';G.cutMouse=false;G.swingMirror=false;G.finSlow=false;G.finCam=false;G.killCam=false;G.sbBreak=false;G.sbWood=false;
  if(G.mode!=='play'||G.sbMenu||G.paused||G.skillSelect)throw Error('sandbox not active');
  const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
  const keys=(ks,on)=>ks.forEach(k=>key(k,on));
  const mouse=(on,button=0)=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button,bubbles:true}));
  let f=0,frames=[],seen=new Map();
  const rec=sw=>({dir:sw.dir,ang:sw.pat?.ang??null,id:sw.pat?.id,step:sw.step,weight:sw.weigh??null,heavy:!!sw.heavy,spin:!!sw.spin,fin:!!sw.finBeat,finLast:!!sw.finLast,stomp:!!sw.stomp,riposte:!!sw.riposte,applied:!!sw.applied,frame:f,at:sw.at??null,phase:sw.t/sw.dur,dur:sw.dur});
  const step=()=>{
   h.stam=1000;h.force=1000;h.hp=Math.max(h.hp,999);h.lastHurt=G.gt;
   if(!window.__step())throw Error('no game frame');f++;
   const sw=h.atkT>0?h.swing:null;
   if(sw){const x=seen.get(sw)||{start:rec(sw),firstHit:null,applied:null,heavy:false};x.end=rec(sw);x.heavy ||= !!sw.heavy;if(sw.applied&&!x.applied)x.applied=rec(sw);if(sw.cutSet?.size&&!x.firstHit)x.firstHit=rec(sw);seen.set(sw,x);}
   frames.push({f,elapsed:G.gt,attack:sw?rec(sw):null,queue:!!h.queuedAtk,buffer:h.atkBuf!=null,block:!!h.blockHeld,parry:h.parryT||0,lock:h.swingLock||0,guardBack:!!h.guardBack,roll:h.rollT||0,dash:h.dashT||0,fin:!!h.fin});
  };
  const run=n=>{for(let i=0;i<n;i++)step();};
  const until=(fn,n=120)=>{for(let i=0;i<n&&!fn();i++)step();return fn()};
  const releaseAll=()=>{keys(['a','d','w','s','Shift'],false);mouse(false);mouse(false,2)};
  const reset=()=>{
   releaseAll();GAME.sandboxClear();GAME.solids.length=0;G.sandboxGod=true;h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=.2;G.hitstop=0;G.slowmo=1;G.slowmoT=0;h.queuedAtk=false;h.cutStr=null;h.lastCut=null;h.lastAtkEnd=-99;h._spinT=-1e9;h.atkBuf=null;h.atkBufCut=null;h.swingLock=0;h.flinchT=0;h.riposteT=0;h.ripLine=null;h.fluidRip=false;h.cancelRiposte=false;h.guardBack=false;h.blockHeld=false;h.parryT=0;h.parryLockT=0;h.parryOpen=0;h.gbT=0;h.cancelT=-9;h.cds.roll=0;h.cds.dash=0;h.rollT=0;h.dashT=0;h.focus=0;h.unleashT=0;h.fury=0;run(80);
   if(h.atkT>0||h.fin)throw Error('reset failed');f=0;frames=[];seen=new Map();
  };
  const begin=(ks,held=false)=>{keys(ks,true);mouse(true);step();keys(ks,false);if(!held)mouse(false);return h.swing};
  const observe=(n=120)=>{run(n);releaseAll();return {swings:[...seen.values()],frames}};
  const foe=(stagger=false)=>{
   const p=new V(0,0,1.7);GAME.spawnEnemy('grunt',p);const e=enemies.at(-1);until(()=>e.state!=='spawn',220);e.group.position.copy(p);e.aiHold=true;e.dummy=true;e.home={x:0,z:1.7};e.hp=e.maxHp=5000;e.dp=null;e.state=stagger?'stagger':'chase';e.st=stagger?4:0;e.finUntil=0;return e;
  };
  const range=[['left',['a'],0],['right',['d'],180],['overhead',['w'],90],['rear',['s'],null],['down-left',['w','a'],45],['down-right',['w','d'],135],['up-left',['s','a'],315],['up-right',['s','d'],225],['overlap-D-then-A',['d','a'],0],['overlap-A-then-D',['a','d'],180],['overlap-W-then-S',['w','s'],null],['overlap-S-then-W',['s','w'],90]];
  const result={};
  for(const form of forms){
   if(hero==='mando'){h.up.darksaber=true;GAME.switchWeapon('darksaber');run(90);}else{GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;}
   const C=result[form]={directions:{},checks:{}};
   for(const [name,ks,expect] of range){
    reset();const sw=begin(ks);if(!sw||h.atkT<=0)throw Error(form+' actual '+name+' not accepted');until(()=>sw.applied,100);
    const value=seen.get(sw);if(!value?.applied)throw Error(form+' '+name+' never reached strike');
    // Record actual blade at strike, before leaving the pose, and screen-world convention.
    const b=new V(),t=new V();h.group.updateMatrixWorld(true);GAME.duel.bladeSegment(b,t);
    C.directions[name]={...value,expected:expect,base:b.toArray(),tip:t.toArray(),yaw:G.yaw};
   }
   // Reproduce the previously fixed queue ownership with a true diagonal press.
   reset();let sw=begin(['d']);until(()=>sw.t/sw.dur>.48,80);const qf=f;begin(['w','a']);keys(['d'],true);until(()=>h.swing!==sw&&h.atkT>0,100);keys(['d'],false);const q=observe(55);C.checks.diagonalQueue={queued:qf,...q};
   if(full||['niman','djemso','darksaber'].includes(form)){
    // Release first LMB and re-press for the second in the SAME frame. Its charge is not the first cut's.
    reset();sw=begin(['a'],true);until(()=>G.gt-sw.at>=.10,40);const firstRelease=G.gt-sw.at;mouse(false);begin(['d'],true);const secondAccepted=!!h.queuedAtk;until(()=>h.swing!==sw&&h.atkT>0,100);run(18);mouse(false);C.checks.fastRepress={firstRelease,secondAccepted,...observe(60)};
    reset();sw=begin(['d']);until(()=>sw.t/sw.dur>.48,80);begin(['a']);keys(['d'],true);mouse(true);step();keys(['d'],false);until(()=>h.swing!==sw&&h.atkT>0,100);run(18);mouse(false);C.checks.queuedTapThenHold=observe(60);
    // A queued hold ends before the existing swing ends; its own completed hold determines weight.
    reset();sw=begin(['a']);until(()=>G.gt-sw.at>=.10,40);begin(['d'],true);until(()=>h.swing!==sw||G.gt-(h.atkPressAt||G.gt)>=.205,120);const releasedBeforeLink=h.swing===sw;mouse(false);C.checks.queuedHeldReleased={releasedBeforeLink,...observe(80)};
    // Guard cancels immediately without changing the guard's existing parry or recovery.
    reset();foe(false);h.riposteT=0;frames=[];seen=new Map();sw=begin(['a']);until(()=>sw.t/sw.dur>.42,80);
    mouse(true,2);const guardImmediate={block:!!h.blockHeld,parry:h.parryT,attack:h.atkT,lock:h.swingLock,f};
    mouse(false,2);begin(['d']);until(()=>h.atkT>0,100);C.checks.guardToCut={guardImmediate,...observe(65)};
    // Real RMB + LMB from a currently earned reply. The reply window is seeded;
    // the attack must survive the existing 120ms recovery and return to held guard after its cut.
    reset();mouse(true,2);h.riposteT=1.15;h.fluidRip=true;h.swingLock=.12;begin(['w']);keys(['d'],true);run(24);keys(['d'],false);
    const during={block:h.blockHeld,guardBack:h.guardBack,attack:h.atkT};run(75);const end={block:h.blockHeld,guardBack:h.guardBack,attack:h.atkT};mouse(false,2);C.checks.guardBufferedReply={during,end,swings:[...seen.values()],frames};
    // An actual hit passed through the game's melee damage handler during the
    // physical RMB parry window. Keep RMB down and press LMB to spend that reply.
    reset();const attacker=foe(false);frames=[];seen=new Map();mouse(true,2);
    const verdict=GAME.hurtPlayer(12,attacker.group.position.clone(),false,true,false,{noClash:true,line:'L'});
    const earned=h.riposteT>0;begin(['a']);run(90);const parryReply={verdict,earned,restored:!!h.blockHeld,thrown:!!(GAME.shared.saberProj||GAME.shared.darkProj),swings:[...seen.values()],frames};mouse(false,2);C.checks.actualParryReply=parryReply;
    // On the real last execution beat, input during its follow-through must wait until the execution has finished.
    reset();const e=foe(true);frames=[];seen=new Map();begin(['a']);until(()=>h.swing?.finLast&&h.swing.applied&&h.swing.t/h.swing.dur>.57,180);
    const final=h.swing;if(!final?.finLast)throw Error(form+' authored execution missing');begin(['d']);keys(['a'],true);run(9);keys(['a'],false);
    const duringFin=!!h.fin;until(()=>!h.fin&&h.swing!==final&&h.atkT>0,150);const actualNext=h.atkT>0&&h.swing!==final?rec(h.swing):null;C.checks.finalFollowup={duringFin,actualNext,targetHp:e.hp,targetDead:e.dead,...observe(55)};
    // Attack -> actual SHIFT evade -> late attack request. Honor the existing roll lock duration.
    reset();foe(false);frames=[];seen=new Map();begin(['a']);run(6);keys(['s'],true);key('Shift',true);step();key('Shift',false);keys(['s'],false);
    const evade={attack:h.atkT,roll:h.rollT||0,dash:h.dashT||0,lock:h.swingLock||0,f};
    until(()=>h.swingLock<=.09,100);begin(['w','d']);keys(['a'],true);run(8);keys(['a'],false);C.checks.evadeToCut={evade,...observe(65)};
   }
  }
  return result;
 },{forms,hero,full});
 if(errors.length)throw Error(errors.join('\n'));
 writeFileSync(out,JSON.stringify(result,null,2));
 for(const [form,data] of Object.entries(result)){
  console.log(form,Object.entries(data.directions).map(([k,v])=>k+':'+v.applied.dir+'/'+(v.applied.ang??v.applied.id)).join(' '),JSON.stringify(Object.fromEntries(Object.entries(data.checks).map(([k,v])=>[k,{swings:v.swings.map(s=>[s.start.dir,s.start.ang,s.heavy,s.applied?.frame,s.start.fin]),next:v.actualNext??null,guard:v.guardImmediate??v.end??null,evade:v.evade??null}]))));
 }
}finally{await browser.close();}
