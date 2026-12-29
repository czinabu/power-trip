// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Built-game Jedi sandbox with real enemy AI and ally damage routes.
import {launchSimBrowser} from '../sim-browser.mjs';
import {steppedPage} from '../stepped-page.mjs';
const browser=await launchSimBrowser(),errors=[]; let bad=0;
try{
 const page=await steppedPage(browser,'jedi',errors);
 await page.evaluate(()=>{
   const {G,player,enemies}=GAME, now=()=>GAME.APPRENTICE.apprenticeNow();
   GAME.APPRENTICE.apprenticeDef('jedi');const p=GAME.PROFILE.profileOf('jedi');
   p.sides={...(p.sides||{}),'side:ledger-child':1}; GAME.APPRENTICE.apprenticeMet('jedi');
   T.need(GAME.APPRENTICE.takeApprentice('jedi'),'could not recruit Tavi');
   const a=()=>now().ally||GAME.squad.allies.find(o=>o.def?.hero==='jedi');
   const reset=(kind='tavi')=>{
     GAME.APPRENTICE.setApprenticeHome(kind!=='tavi','jedi');
     GAME.startSandbox();G.mode='play';G.paused=false;T.tough=false;player.hp=500;
     T.clear();G.spawnQueue.length=0;T.step(60);
     T.put(0,5);G.yaw=Math.PI;player.blockHeld=false;player.lockTarget=null;player.lockLoose=false;G.squadFocus=null;
     if(kind==='knight')GAME.squad.addSquadmate({x:3,z:5},{def:GAME.squad.heroAllyDef('hero-jedi')});
     if(kind!=='none'){
       T.need(T.until(a,300),'Jedi ally missing');const j=a();j.group.position.set(3,0,5);j.hp=j.maxHp;
       j.role={...j.role,deflect:0}; // disable parry randomness for actual hit proof; damage is not mocked
     } else T.need(!a(),'unexpected Jedi ally');
   };
   const spawn=(kind,x,z)=>{GAME.spawnEnemy(kind,T.P().clone().set(x,0,z),{});const e=enemies.at(-1);e.hp=e.maxHp=800;return e;};
   const prepare=(num=2,kind='tavi')=>{
     reset(kind);const f=[spawn('acolyte',0,1)]; if(num>1)f.push(spawn('acolyte',4,3)); if(num>2)f.push(spawn('acolyte',-4,2));
     T.need(T.until(()=>f.every(e=>e.state!=='spawn'),300,()=>T.put(0,5)),'foes never spawned');
     player.lockTarget=f[0];player.lockLoose=false;G.squadFocus=f[0];G.squadFocusT=G.gt;
     return f;
   };
   const own=e=>e.allyTgt===a()&&!!a()?'ally':e.allyTgt?'other':e.hero?.local?'player':'none';
   const hold=()=>T.put(0,5);
   const split=f=>T.need(T.until(()=>f.some(e=>own(e)==='ally')&&f.some(e=>own(e)==='player'),420,hold),'group failed to split: '+f.map(e=>[e.type,own(e),e.state,e.jediEngagement?.def?.name]));
   window.D={a,prepare,hold,own,split};
 });
 const cases={
   '2v2: independent enemies actually damage both opponents':()=>{
     const f=D.prepare(),a=D.a();D.split(f);T.need(D.own(f[0])==='player'&&D.own(f[1])==='ally','did not match player lock and Tavi');
     const startA=a.hp,startP=GAME.player.hp;let pa=0,aa=0;
     T.need(T.until(()=>aa>0&&pa>0,900,()=>{D.hold();for(const e of f){if(e.struck&&!e.testStruck){if(D.own(e)==='ally')aa++;else if(D.own(e)==='player')pa++;}e.testStruck=e.struck;}}),'both sides did not strike');
     T.need(T.until(()=>a.hp<startA&&GAME.player.hp<startP,800,D.hold),'actual HP damage missing: '+a.hp+'/'+GAME.player.hp+' from '+startA+'/'+startP);
     T.note('ally lost '+(startA-a.hp).toFixed(1)+' HP; player lost '+(startP-GAME.player.hp).toFixed(1)+' HP; hits on both');
   },
   '3v2: two groups, durable engagements and no windup/strike target swaps':()=>{
     const f=D.prepare(3);D.split(f);let bad=0,minA=3,maxA=0;const prior=new Map();
     T.step(240,()=>{D.hold();const n=f.filter(e=>D.own(e)==='ally').length;minA=Math.min(minA,n);maxA=Math.max(maxA,n);
       for(const e of f){const p=prior.get(e);if(p&&['windup','strike'].includes(p.state)&&['windup','strike'].includes(e.state)&&p.owner!==D.own(e))bad++;prior.set(e,{state:e.state,owner:D.own(e)});}
     });
     T.need(!bad,'retargeted '+bad+' active attacks');T.need(minA>=1&&maxA<=2,'unbalanced group '+minA+'/'+maxA);T.note('ally group '+minA+'..'+maxA+' of 3, zero committed swaps across 240 frames');
   },
   '2v1 (player only): both enemies remain hostile to player':()=>{
     const f=D.prepare(2,'none');T.need(T.until(()=>f.every(e=>D.own(e)==='player'),300,D.hold),'not both on player');
     T.step(240,D.hold);T.need(f.every(e=>D.own(e)==='player'&&!e.jediEngagement),'single hero split or idle target');
     T.note('both enemies selected player; no group assignment');
   },
   'single enemy: no forced group assignment':()=>{
     const f=D.prepare(1);T.step(180,D.hold);T.need(!f[0].jediEngagement,'one enemy forced into group');
     T.note('legacy single-opponent targeting retained');
   },
   'distance fallback: committed blow stays on its target, then reacquires player':()=>{
     const f=D.prepare(),a=D.a();D.split(f);const o=f.find(e=>D.own(e)==='ally');
     T.need(T.until(()=>o.state==='windup',500,D.hold),'ally-bound enemy never wound');
     let switched=0;T.step(120,()=>{D.hold();a.group.position.set(0,0,35);if(['windup','strike'].includes(o.state)&&D.own(o)!=='ally')switched++;return o.state==='recover'||o.state==='chase';});
     T.need(!switched,'active blow changed target');
     T.need(T.until(()=>D.own(o)==='player',300,()=>{D.hold();a.group.position.set(0,0,35);}), 'did not fallback when Jedi too far; '+D.own(o));
     T.note('no mid-swing switch; out-of-range Jedi fallback');
   },
   'downed ally: unavailable Jedi falls out of group and foes resume player target':()=>{
     const f=D.prepare(),a=D.a();D.split(f);GAME.squad.hurtAlly(a,9999,a.group.position.clone());
     T.need(a.state==='down','test ally was not downed');
     T.need(T.until(()=>f.every(e=>D.own(e)==='player'),360,D.hold),'downed target persisted '+f.map(D.own));
     T.note('real ally down event; both foes selected standing player');
   },
   'ordinary Jedi Knight ally also gets an opponent':()=>{
     const f=D.prepare(2,'knight');D.split(f);T.need(D.a().def.name==='JEDI KNIGHT','fixture not Knight');
     T.note('non-Padawan Jedi Knight and player each have an opponent');
   },
 };
 for(const [name,fn] of Object.entries(cases)){
   const result=await page.evaluate(`(()=>{T.notes.length=0;try{(${fn})();return {notes:T.notes.join('; ')}}catch(e){return {err:e.message,notes:T.notes.join('; ')}}})()`);
   console.log((result.err?'FAIL ':'ok   ')+name+(result.err?' - '+result.err:'')+(result.notes?' - '+result.notes:''));if(result.err)bad++;
 }
} catch(e){console.error(e);bad++}
finally{await browser.close()}
for(const e of [...new Set(errors)].slice(0,6)){console.log('FAIL page error '+e);bad++;}
process.exitCode=bad?1:0;
