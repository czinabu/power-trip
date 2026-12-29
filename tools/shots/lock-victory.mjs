// POWER TRIP: the actual saber lock minigame (fixtures begin a real bind; real mouse events answer its waves).
// DIST=<html> CHROMIUM=<path> node tools/shots/lock-victory.mjs <out.json>
// BASELINE=<json> GATE=1 compares contest timing and unchanged non-win outcomes; CAPTURE=<dir> records actual post-win and follow-up.
import {chromium} from 'playwright';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),out=process.argv[2]||'lock-victory.json';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
const p=await browser.newPage({viewport:{width:640,height:420}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{
 let vt=0,q=[];performance.now=()=>vt;requestAnimationFrame=f=>{q.push(f);return q.length};cancelAnimationFrame=()=>{};
 const frame=ms=>{vt+=ms;const run=q;q=[];for(const cb of run)cb(vt);return run.length};const pump=setInterval(()=>frame(1000/60),16);window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
 for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_sandbox_map:'room'}))localStorage.setItem(k,v);
 Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
});
await p.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href+'?jedi');
await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
await p.evaluate(()=>{const {G}=GAME;GAME.setHero('jedi');GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;});
for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){
 await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});
 await p.waitForTimeout(500);
}
await p.waitForTimeout(1000);
const data=await p.evaluate(([capture,only])=>{
 const {G,player:h,gfx,enemies,duel}=GAME,V=h.group.position.constructor,L=duel.LOCK;
 const render=gfx.renderer.render.bind(gfx.renderer),draw=gfx.composer.render.bind(gfx.composer);gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();GAME.shared.lockFallback=true;
 if(G.mode!=='play'||G.sbMenu||G.paused||G.skillSelect)throw Error('sandbox not active');
 G.finSlow=false;G.finCam=false;G.killCam=false;G.cutMouse=false;G.saberAssist='off';G.diff='knight';
 GAME.setLoadout(['djemso',null,null]);GAME.switchStance('djemso',true);G.stanceCd=0;
 const mouse=on=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:0,bubbles:true}));
 const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
 const click=()=>{mouse(true);mouse(false)};
 const step=()=>{h.lastHurt=G.gt;if(!window.__step())throw Error('no game frame queued');};
 const shot=()=>{gfx.renderer.render=render;draw();gfx.renderer.render=()=>{};return gfx.renderer.domElement.toDataURL('image/jpeg',.94)};
 const reset=()=>{mouse(false);for(const k of ['w','a','s','d','Shift','e','f'])key(k,false);GAME.sandboxClear();GAME.solids.length=0;G.sandboxGod=false;G.hitstop=0;G.slowmo=1;G.slowmoT=0;h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=.2;h.queuedAtk=false;h.lastAtkEnd=-99;h.lastHurt=G.gt;h.hp=1000;h.stam=100;h.force=100;for(let i=0;i<80;i++)step();h.hp=1000;h.stam=100;h.force=100;};
 const foe=(type,opts={})=>{G.sbFoeRank=opts.rank||null;G.sbFoeForm=opts.form||null;const n=enemies.length;if(opts.named)GAME.sandboxSpawn(opts.named);else GAME.spawnEnemy(type,new V(0,0,2.2),opts);if(enemies.length===n)throw Error('fixture unavailable '+type);const e=enemies.at(-1);for(let i=0;i<300&&e.state==='spawn';i++)step();e.group.position.set(0,0,2.2);e.aiHold=true;e.state='recover';e.st=4;e.hp=e.maxHp=1000;e.posture=0;e.breath=e.breathMax;e.winded=false;return e;};
 const results={};
 const cases=[['ordinary','duelist',{},'mid','perfect'],['skilled','acolyte',{rank:'knight',form:'niman'},'mid','perfect'],['master','acolyte',{rank:'master',form:'djemso'},'high','perfect'],['named','acolyte',{rank:'master',form:'niman',named:'warden'},'mid','perfect'],['hold','duelist',{},'mid','hold'],['body','duelist',{},'body','perfect'],['low','acolyte',{rank:'knight',form:'niman'},'low','perfect'],['loss','duelist',{},'mid','none'],['tie','duelist',{},'mid','one'],['kick','acolyte',{rank:'knight',form:'niman'},'mid','kick'],['push','acolyte',{rank:'knight',form:'niman'},'mid','push'],['abort','acolyte',{rank:'knight',form:'niman'},'mid','abort'],['protected','acolyte',{rank:'knight',form:'niman'},'mid','protected']];
 for(const [name,type,opts,kind,mode] of cases){if(only&&!only.includes(name))continue;
   reset();let seed=7;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
   G.lockMode=mode==='hold'?'hold':'timed';const e=foe(type,opts);const hp0=e.hp,hero0=h.hp,win0=G.stats?.locksWon||0,t0=G.gt;
   if(!duel.startLock(e,kind))throw Error(name+' real lock unavailable');
   if(mode==='protected')e.hyper=true;let presses=0,peak=0,img=null,frames=0,lastT=0,ans=[];
   if(mode==='hold')mouse(true);
   for(;frames<1000&&L.foe;frames++){
    if((mode==='perfect'||mode==='protected'||(mode==='one'&&presses===0))&&L.tell>0&&L.tell<.045&&!L.ans){click();presses++;ans.push(L.ans);}
    if(frames===90&&mode==='kick'){key('e',true);key('e',false);}
    if(frames===90&&mode==='push'){key('f',true);key('f',false);}
    if(frames===90&&mode==='abort'){h.dashT=.2;}
    step();lastT=L.t;peak=Math.max(peak,L.bal);
    if(capture&&name==='skilled'&&presses===1&&!img)img=shot();
   }
   mouse(false);if(L.foe)throw Error(name+' lock did not finish');const result={name,type,rank:e.rank,champion:!!e.champion,hyper:!!e.hyper,kind,mode,frames,seconds:Math.round((G.gt-t0)*1000)/1000,lockT:lastT,pressed:presses,answers:ans,balance:L.bal,peak,won:(G.stats?.locksWon||0)-win0,state:e.state,st:e.st,posture:e.posture,postureMax:e.dp.posture,guard:duel.duelRec(e)[1],breath:e.breath,winded:e.winded,hp:hp0-e.hp,heroHp:hero0-h.hp,grace:h.lockGrace-G.gt,riposte:h.riposteT,late:!!h.saberLock,bar:document.getElementById('lockbar')?.classList.contains('on'),img};
   if(capture&&['skilled','master','ordinary'].includes(name))result.openShot=shot();
   if(['perfect','hold'].includes(mode)){
     // The existing lock grace intentionally eats the final mash press. Wait it
     // out, then click normally during the actual rewarded opening.
     for(let i=0;i<180&&G.gt<h.lockGrace;i++)step();
     result.atFollow={state:e.state,st:e.st,guard:duel.duelRec(e)[1],distance:e.group.position.distanceTo(h.group.position),grace:h.lockGrace-G.gt};
     const saved=Math.random;Math.random=()=>.999;key('a',true);click();key('a',false);Math.random=saved;result.fin=!!h.fin&&h.fin.e===e;
     if(h.fin){for(let i=0;i<100&&h.fin;i++){step();if(capture&&name==='skilled'&&h.swing?.finLast&&h.swing.applied&&!result.followShot)result.followShot=shot();}}
     result.followDamage=hp0-e.hp;result.followDead=e.dead;
   }
   results[name]=result;
 }
 return results;
},[!!process.env.CAPTURE,process.env.CASES?process.env.CASES.split(','):null]);
if(process.env.CAPTURE){mkdirSync(process.env.CAPTURE,{recursive:true});for(const [name,r] of Object.entries(data))for(const k of ['img','openShot','followShot']){if(r[k])writeFileSync(path.join(process.env.CAPTURE,name+'-'+k+'.jpg'),Buffer.from(r[k].split(',')[1],'base64'));delete r[k];}}
writeFileSync(out,JSON.stringify(data,null,2));if(errors.length)throw Error(errors.join('\n'));
const old=process.env.BASELINE?JSON.parse(readFileSync(process.env.BASELINE,'utf8')):null;
for(const [name,r] of Object.entries(data)){
 console.log(name,JSON.stringify(r));
 if(process.env.GATE!=='1')continue;
 if(['perfect','hold'].includes(r.mode)){
   if(r.won!==1||r.state!=='stagger'||r.st<1.7||r.posture!==0||r.guard||!r.fin||r.followDamage<=0||r.late||r.bar)throw Error(name+' no actual exploitable guard break');
   if(r.kind!=='body'&&r.hp!==0||r.kind==='body'&&old&&Math.abs(r.hp-old[name].hp)>.01)throw Error(name+' won lock added damage before attack'); if((r.rank==='master'||r.champion)&&r.followDead)throw Error(name+' bypassed tough-foe protection');
   if(r.mode==='perfect'&&(r.pressed<1||!r.answers.includes('perfect')))throw Error(name+' did not really time a wave');
 }else if(old){const b=old[name];if(r.won!==b.won||r.state!==b.state||Math.abs(r.posture-b.posture)>.1||Math.abs(r.heroHp-b.heroHp)>.01||Math.abs(r.hp-b.hp)>.01)throw Error(name+' non-win/paid exit changed');}
 if(old&&Math.abs(r.lockT-old[name].lockT)>(['perfect','protected'].includes(r.mode)?.5:.035))throw Error(name+' contest timing changed beyond random wave interval');
}
}finally{await browser.close()}
