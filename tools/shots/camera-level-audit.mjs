
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const out=process.argv[2],paths=process.argv.slice(3),results=[];
if(!out||paths.length!==2)throw Error('usage: node camera-level-audit.mjs out.json baseline.html candidate.html');
const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
for(const file of paths){
 const p=await b.newPage({viewport:{width:960,height:540}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  let vt=0,q=[];performance.now=()=>vt;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.cancelAnimationFrame=()=>{};
  const frame=()=>{vt+=1000/60;const run=q;q=[];for(const f of run)f(vt);return run.length};
  const timer=setInterval(frame,16);window.__hold=()=>clearInterval(timer);window.__step=frame;
  let seed=12345;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  navigator.getGamepads=()=>[];
  for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_camp_mando:'1',sw_trained_mando:'1',sw_camp_trooper:'1',sw_trained_trooper:'1',sw_sandbox_map:'room',sw_camstyle:'standard'}))localStorage.setItem(k,v);
  Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
 });
 await p.goto(pathToFileURL(file).href+'?jedi');
 await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
 await p.evaluate(()=>{const {G}=GAME;GAME.setHero('jedi');GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;});
 for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){
  await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});
  await p.waitForTimeout(200);
 }
 await p.waitForTimeout(800);
 const data=await p.evaluate((mode)=>{
  const {G,player:h,camera,gfx,aim}=GAME,V=h.group.position.constructor;
  gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();GAME.shared.lockFallback=true;G.saberAssist='off';G.cutMouse=false;G.camStyle='standard';G.camDist=1;G.camSway=0;
  const vec=a=>new V(...a),deg=x=>x*180/Math.PI;
  const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
  const step=(n=1)=>{for(let i=0;i<n;i++){h.lastHurt=G.gt;h.stam=999;h.force=999;h.hp=Math.max(h.hp,999);if(!window.__step())throw Error('no frame queued');}};
  function reset(){
   for(const k of ['w','a','s','d','Shift'])key(k,false);
   for(const button of [0,1,2])document.dispatchEvent(new MouseEvent('mouseup',{button,bubbles:true}));
   GAME.sandboxClear();GAME.solids.length=0;G.sandboxGod=true;G.mode='play';G.paused=false;G.sbMenu=false;G.skillSelect=false;G.yaw=0;G.pitch=.08;G.shake=0;h.lockTarget=null;h.lockLoose=false;
   h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;step(35);
   if(G.mode!=='play'||G.paused)throw Error('no actual game');
  }
  function pin(e,x,y,z){
   e.state='stagger';e.st=99;e.hp=e.maxHp=10000;e.group.position.set(x,y,z);e.group.rotation.y=Math.PI; e.group.updateMatrixWorld(true);
  }
  function foe(type,d,y=0,x=0){
   GAME.spawnEnemy(type,new V(x,y,d));const e=GAME.enemies.at(-1);if(!e)throw Error('spawn failed '+type);pin(e,x,y,d);return e;
  }
  function state(e,desired){
   camera.updateMatrixWorld(true);GAME.updateHud();
   const a=aim.heroAim(),rayO=aim.lastAim.o.clone(),rayD=aim.lastAim.d.clone(),got=aim.lastAim.target===e && !!e;
   const P=a.point.clone().project(camera),off=a.point.clone().sub(rayO);
   const cross=off.clone().cross(rayD).length();
   const transform=(document.getElementById('xh')?.style.transform||'');
   const coords=transform.match(/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/);
   const predicted=[Math.max(-.45,Math.min(.45,P.x*.5))*innerWidth,Math.max(-.45,Math.min(.45,-P.y*.5))*innerHeight];
   const hudError=coords?Math.hypot(+coords[1]-predicted[0],+coords[2]-predicted[1]):null;
   const d=camera.getWorldDirection(new V());
   const feet=h.group.position.clone().project(camera),head=h.rig.head.getWorldPosition(new V()).project(camera);
   // Estimate at what height the line from lens to actual aim point crosses the hero centre plane (screen occlusion proxy).
   const t=(h.group.position.z-camera.position.z)/(a.point.z-camera.position.z);
   const heroLineY=camera.position.y+(a.point.y-camera.position.y)*t-h.group.position.y;
   return {pitch:G.pitch,viewPitchDeg:deg(Math.asin(-d.y)),camera:camera.position.toArray(),o:rayO.toArray(),d:rayD.toArray(),
    point:a.point.toArray(),target:got,targetType:a.target?.type??null,floor:a.floor,band:GAME.cutHeight(),relativeY:e?(a.point.y-e.group.position.y)/(e.group.scale.x||1):null,
    desired,hudError,reticleNDC:P.toArray(),heroHead:head.toArray(),heroFeet:feet.toArray(),heroLineY,rayCollinearity:cross,
    inAim:e?GAME.aim.inAim(e,a,12,.7):null};
  }
  function steady(e,x,y,z,pitch,n=35){
   G.pitch=pitch;
   for(let i=0;i<n;i++){if(e)pin(e,x,y,z);step();}
   if(e)pin(e,x,y,z);
   return state(e,null);
  }
  function aimAt(e,x,y,z,targetY){
    // Controlled mouse aim fixture: move manual yaw/pitch to the height using the actual cast, never retarget the enemy.
    // Scan the legal existing pitch range; no camera/aim helper patched. Refine against the real pose/camera after settling.
    let best=null;
    for(let i=0;i<=90;i++){
      G.pitch=-.62+i*.021;
      if(G.pitch>1.2)break;
      const a=aim.heroAim();
      if(aim.lastAim.target!==e)continue;
      const err=Math.abs(a.point.y-targetY);
      if(!best||err<best.err)best={err,pitch:G.pitch};
    }
    if(!best)throw Error('no actual target in pitch range');
    let a=steady(e,x,y,z,best.pitch,35);
    // Real rig settles differently depending on pitch, refine after camera/head motion.
    for(let j=0;j<1;j++){
      let b=null;for(let i=-8;i<=8;i++){
        G.pitch=Math.max(-.62,Math.min(1.2,best.pitch+i*.006));
        const q=aim.heroAim();
        if(aim.lastAim.target!==e)continue;
        const err=Math.abs(q.point.y-targetY);
        if(!b||err<b.err)b={err,pitch:G.pitch};
      }
      if(!b)break;best=b;a=steady(e,x,y,z,best.pitch,20);
    }
    a.desired=targetY;
    return a;
  }
  if(mode==='controls'){
  const controls=[];
  for(const [hero,weapon] of [['mando','darksaber'],['mando','disruptor'],['trooper','rifle']]){
   GAME.setHero(hero);GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.sbMenu=false;G.skillSelect=false;G.cutscene=null;
   const p=GAME.player;if(weapon==='darksaber'){GAME.setSandboxKit('darksaber',true);p.up.darksaber=true;} else if(hero==='mando'){G.unlocked[weapon]=true;GAME.setKit({...G.mandoKit,primary:weapon});}
   GAME.switchWeapon(weapon);reset();step(40);const actual=p.weapon;
   if(actual!==weapon)throw Error('weapon control fixture '+weapon+' unavailable '+actual);
   const e=foe('grunt',3);const actualAim=steady(e,0,0,3,.2,30);
   controls.push({hero,weapon,actual,actualAim});
  }
   return {cases:[],controls};
  }
  const controls=[];
  const cases=[];
  for(const [type,d,y] of (mode==='core'?[['grunt',1.5,0],['grunt',3,0],['acolyte',1.7,0],['brute',2.4,0],['grunt',4,1.3]]:[['grunt',2.2,0],['grunt',6,0],['acolyte',3,0],['bomber',1.7,0],['brute',4,0]])){
   reset();const e=foe(type,d,y),scale=e.group.scale.x||1,desired=y+1.72*scale;
   const neutral=steady(e,0,y,d,.08),aimed=aimAt(e,0,y,d,desired);
   cases.push({type,d,y,scale,neutral,aimed});
  }
  reset();let e=foe('grunt',3,0);
  const low=aimAt(e,0,0,3,.55),high=aimAt(e,0,0,3,2.23); reset();e=foe('brute',2.4);const tallHigh=aimAt(e,0,0,2.4,2.25*e.group.scale.x);
  reset();
  const sky=steady(null,0,0,0,-.5),floor=steady(null,0,0,0,1.04);
  const yaw0=G.yaw,pitch0=G.pitch;
  document.dispatchEvent(new MouseEvent('mousemove',{movementX:18,movementY:-30,bubbles:true}));
  const mouse={yawDelta:G.yaw-yaw0,pitchDelta:G.pitch-pitch0};step(15);
  reset();e=foe('grunt',4,0);steady(e,0,0,4,.08);
  GAME.solids.push({x:0,z:2,hx:1,hz:.35,h:3,box:true});step(2);
  const wall=state(e,null);
  GAME.solids.length=0;h.lockTarget=e;h.lockLoose=false;step(3);const lock=state(e,null);h.lockTarget=null;
  // An obstacle behind the hero must clip the same camera boom as before at fixed manual view.
  reset();GAME.solids.push({x:0,z:-2,hx:4,hz:.35,h:6,box:true});step(75);const boom=state(null,null);GAME.solids.length=0;
  return {cases,low,high,tallHigh,sky,floor,wall,lock,boom,mouse,controls};
 },process.env.MODE||'core');
 if(errors.length)throw Error(errors.join('\n'));
 results.push(data); writeFileSync(out,JSON.stringify(results,null,2));
 console.log(file,JSON.stringify({cases:data.cases.map(c=>({type:c.type,d:c.d,y:c.y,neutralTarget:c.neutral.target,neutralBand:c.neutral.band,aimPitch:+deg(c.aimed.pitch).toFixed(1),cameraPitch:+c.aimed.viewPitchDeg.toFixed(1),y:+c.aimed.point[1].toFixed(2),desired:+c.aimed.desired.toFixed(2),band:c.aimed.band,hud:c.aimed.hudError,lineY:+c.aimed.heroLineY.toFixed(2),feet:c.aimed.heroFeet[1],aimOrigin:c.aimed.o[1]})),controls:data.controls.map(c=>[c.hero,c.weapon,c.actualAim.o,c.actualAim.point]),low:data.low,high:data.high,wall:data.wall,lock:data.lock,boom:data.boom,mouse:data.mouse}));
 await p.close();
}
writeFileSync(out,JSON.stringify(results,null,2));
} finally {await b.close();}
function deg(a){return a*180/Math.PI}



