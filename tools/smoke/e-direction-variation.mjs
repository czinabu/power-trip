// Actual armed E input cue/damage gate: directional A/D, ordinary-range neutral chain,
// close freehand/grip safe and real live acolyte lock-on. No direct forceKick calls.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { writeFileSync } from 'node:fs';
const browser=await launchSimBrowser(),errors=[],rows=[];const output=process.argv[2]||'e-direction-variation.json';
try{const page=await steppedPage(browser,'jedi',errors,async p=>{await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,body:''}));await p.addInitScript(()=>localStorage.setItem('sw_sabergrip','regular'))});
const result=await page.evaluate(()=>{
const {G,player:h,enemies}=GAME,V=h.group.position.constructor,R=h.rig;G.cutMouse=false;G.saberAssist='off';G.sandboxGod=true;G.unlocked.dash=true;G.finSlow=false;G.finCam=false;let sd=77;Math.random=()=>((sd=sd*16807%2147483647)/2147483647);
const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));const press=k=>{key(k,true);key(k,false)};const mouse=(b,on)=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:b,bubbles:true}));
const step=(n=1)=>{for(let i=0;i<n;i++){h.hp=999;h.stam=999;h.force=999;T.step(1)}};const until=(fn,n)=>{for(let i=0;i<n;i++){if(fn())return true;step()}return fn()};
const release=()=>{for(const k of ['w','s','a','d','e','Shift'])key(k,false);mouse(0,false);mouse(2,false)};
const orient=(x,z)=>{h.group.position.set(x,0,z);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=.08};
function reset(form){release();GAME.sandboxClear();G.spawnQueue.length=0;step(65);orient(0,0);h.lockTarget=null;h.riposteT=0;h.cutStr=null;h.lastCut=null;h.focus=0;h.unleashT=0;G.hitstop=0;G.slowmo=1;G.slowmoT=0;GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;step(25);h.kickCycle=0}
function spawn(z,live){GAME.spawnEnemy(live?'acolyte':'grunt',new V(0,0,z),{});const e=enemies.at(-1);until(()=>e.state!=='spawn',400);e.hp=e.maxHp=5000;e.group.position.set(0,0,z);e.group.rotation.y=Math.PI;e.state='chase';e.st=0;if(!live){e.aiHold=true;e.dummy=true;e.dp=null;e.home={x:0,z}}orient(0,0);return e}
function capture(e){h.group.updateMatrixWorld(true);const p=n=>n.getWorldPosition(new V()).toArray();return {kind:h.kickKind,side:h.kickSide,visual:h._litMelee?.kind??null,visSide:h._litMelee?.side??null,kt:h.kickT||0,hp:e.hp,st:e.state,dist:h.group.position.distanceTo(e.group.position),yaw:G.yaw,atk:h.atkT,guard:h.blockHeld,wrL:p(R.armL.wr),wrR:p(R.armR.wr),ankL:p(R.legL.ank),ankR:p(R.legR.ank),hipL:R.legL.hip.rotation.toArray().slice(0,3),hipR:R.legR.hip.rotation.toArray().slice(0,3),kneL:R.legL.knee.rotation.x,kneR:R.legR.knee.rotation.x,punch:!!h._litPunch}}
function trace(e,dir){const pre=capture(e);if(dir)key(dir,true);press('e');if(dir)key(dir,false);const first=capture(e),poses=[];for(let i=0;i<45;i++){step();poses.push(capture(e));}return {dir,pre,first,poses,damage:pre.hp-e.hp,recovered:h.kickT<=0}}
const data={};for(const form of ['shiicho','makashi','staff','niman']){reset(form);let e=spawn(2.45,false);const ordinary=[];for(const dir of [null,null,null,null,'a','d',null]){orient(0,0);e.group.position.set(0,0,2.45);e.state='chase';e.st=0;step(3);ordinary.push(trace(e,dir))}
reset(form);e=spawn(1.4,false);const close=trace(e,'w');reset(form);e=spawn(2.45,false);mouse(2,true);step(2);const guard=trace(e,'a');mouse(2,false);
reset(form);e=spawn(2.7,true);mouse(1,true);mouse(1,false);const live=[];for(let j=0;j<8;j++){let s=capture(e);if(s.dist>2.65){key('w',true);until(()=>capture(e).dist<=2.6,45);key('w',false)}else if(s.dist<2.2){key('s',true);until(()=>capture(e).dist>=2.2,25);key('s',false)}step(3);live.push(trace(e,null))}data[form]={ordinary,close,guard,live}}
return data});
writeFileSync(output,JSON.stringify({result,errors},null,2));for(const [form,v] of Object.entries(result)){console.log(form,'ordinary',v.ordinary.map(x=>[x.first.kind,x.first.side,x.damage]),'close',v.close.first.kind,v.close.damage,'guard',v.guard.first.kind,v.guard.first.side,v.guard.damage,'live',v.live.map(x=>[x.pre.dist.toFixed(2),x.first.kind,x.first.side,x.damage]));}const seq=[['front',1],['round',-1],['round',1],['front',-1]], expected=[...seq,['round',-1],['round',1],seq[0]];
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
for(const [form,v] of Object.entries(result)){
  const cue=(x,c)=>x.first.kind===c[0]&&x.first.side===c[1]&&x.poses.some(p=>p.visual===c[0]&&p.visSide===c[1]);
  v.ordinary.forEach((x,i)=>need(cue(x,expected[i])&&x.damage===10&&x.recovered,form+' ordinary '+i));
  need(v.close.first.kind===(['makashi','niman'].includes(form)?'punch':'knee')&&v.close.damage===10,form+' close fwd');
  need(cue(v.guard,['round',-1])&&v.guard.damage===10,form+' guarded A+E');
  v.live.forEach((x,i)=>need(cue(x,seq[i%4])&&[10,15].includes(x.damage)&&x.pre.dist>=2.2&&x.pre.dist<=2.7&&x.recovered,form+' live cycle '+i));
}
if(errors.length)throw Error(errors.join('\n'));console.log('Directional E actual input gate: all ordinary, context, guard and live cycles passed');
}catch(err){console.error("captured",errors.slice(0,8));throw err}finally{await browser.close()}
