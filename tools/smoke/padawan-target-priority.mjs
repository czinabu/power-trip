// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Play the built Jedi sandbox with a genuine apprentice and real NPCs.
// npm run build && node tools/smoke/padawan-target-priority.mjs
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
const errors=[], browser=await launchSimBrowser();
let bad=0;
try {
 const page=await steppedPage(browser,'jedi',errors);
 await page.evaluate(() => {
   const {G, player, enemies}=GAME, now=()=>GAME.APPRENTICE.apprenticeNow();
   GAME.APPRENTICE.apprenticeDef('jedi'); const p=GAME.PROFILE.profileOf('jedi');
   p.sides={...(p.sides||{}),'side:ledger-child':1}; GAME.APPRENTICE.apprenticeMet('jedi');
   T.need(GAME.APPRENTICE.takeApprentice('jedi'),'could not take Tavi on');
   GAME.startSandbox(); G.mode='play'; G.paused=false; T.step(60);
   const a=()=>now().ally;
   const spawn=(kind,x,z)=>{
     GAME.spawnEnemy(kind,T.P().clone().set(x,0,z),{});
     const e=enemies.at(-1); e.hp=e.maxHp=800; return e;
   };
   const reset=()=>{
     T.clear(); G.spawnQueue.length=0; T.step(120);
     T.need(T.until(a,300),'Tavi never came');
     T.put(0,5); G.yaw=Math.PI;
     player.lockTarget=null; player.lockLoose=false; G.squadFocus=null;
     Object.assign(a(),{mark:null,target:null,seekT:0,rush:null});
     const F=GAME.padawanNow(); Object.assign(F,{foe:null,other:null,callFoe:null,callAt:-99,coverAt:G.gt+999,coverT:0,nextAt:0,drewAt:G.gt+999});
     a().group.position.set(3,0,5); a().hp=a().maxHp;
   };
   const hold=(...foes)=>()=>{
     T.put(0,5); a().hp=a().maxHp;
     for (const [e,x,z] of foes) if (!e.dead && e.state!=='spawn'){
       e.group.position.set(x,0,z);
       e.state='chase'; e.stunT=0; e.token=null;
     }
   };
   const lock=e=>{player.lockTarget=e;player.lockLoose=false;G.squadFocus=e;G.squadFocusT=G.gt;a().seekT=0;};
   const ready=(...foes)=>{ T.need(T.until(()=>foes.every(([e])=>e.state!=='spawn'),240,hold(...foes)),'not spawned'); };
   const seek=(target,each)=>T.need(T.until(()=>a().target===target,300,each),'target was '+(a().target?.name||a().target?.type||'none')+', expected '+target.type);
   const dmg=(target,each)=>T.need(T.until(()=>target.hp<target.maxHp,550,each),'no attack damage on '+target.type);
   window.D={a,spawn,reset,hold,ready,lock,seek,dmg,F:()=>GAME.padawanNow()};
 });
 const cases={
   '2v2 split and actual damage on second enemy':()=>{
     D.reset(); const p=D.spawn('grunt',0,1), o=D.spawn('grunt',4,3), group=[[p,0,1],[o,4,3]];
     D.ready(...group); D.lock(p); const h=D.hold(...group);
     D.seek(o,h); D.dmg(o,h); T.need(p.hp===p.maxHp,'Padawan also hit player target');
     T.note('other took '+(o.maxHp-o.hp)+'; player target unchanged');
   },
   '2v1 fallback and actual damage':()=>{
     D.reset(); const p=D.spawn('grunt',0,1), group=[[p,0,1]];
     D.ready(...group); D.lock(p); const h=D.hold(...group); D.seek(p,h); D.dmg(p,h);
     T.note('sole opponent took '+(p.maxHp-p.hp));
   },
   '2v2 ordinary saber duelists split and draw':()=>{
     D.reset(); const p=D.spawn('acolyte',0,1),o=D.spawn('acolyte',4,3),group=[[p,0,1],[o,4,3]];
     D.ready(...group); D.lock(p); const h=D.hold(...group); D.seek(o,h); D.dmg(o,h);
     T.need(p.hp===p.maxHp,'player duellist damaged');
     T.need(o.hp>=o.maxHp*.2,'ordinary duel floor broken');
     T.note('second duellist took '+(o.maxHp-o.hp)+'; player target unchanged');
   },
   'three-plus, held engagement and player retarget':()=>{
     D.reset(); const p=D.spawn('grunt',0,1),o=D.spawn('grunt',4,3),q=D.spawn('grunt',8,3),group=[[p,0,1],[o,4,3],[q,8,3]];
     D.ready(...group); D.lock(p); let h=D.hold(...group); D.seek(o,h);
     let swaps=0; T.step(120,()=>{h();if(D.a().target!==o)swaps++;});
     T.need(!swaps,'oscillation '+swaps);
     D.lock(o); GAME.G.squadFocus=p; GAME.G.squadFocusT=GAME.G.gt;
     T.need(T.until(()=>D.a().target && D.a().target!==o,300,h),'did not yield player retarget');
     T.note('held 120 frames; after retarget chose '+D.a().target.type);
   },
   'named duel: reachable alternate before flank; resumes when it falls':()=>{
     D.reset(); const p=D.spawn('acolyte',0,1),o=D.spawn('grunt',4,3),group=[[p,0,1],[o,4,3]];
     p.champion=true; p.name='THE TEST'; D.ready(...group); D.lock(p); const h=D.hold(...group);
     D.seek(o,h); D.dmg(o,h); T.need(!D.F().foe,'automatic flank ignored alternate');
     T.clear(e=>e===p); T.need(T.until(()=>D.F().foe===p,400,D.hold([p,0,1])),'did not rejoin named duel');
     T.note('split before named flank; rejoined after alternate fell');
   },
   'unreachable alternate falls back, explicit mark overrides split':()=>{
     D.reset(); const p=D.spawn('grunt',0,1),o=D.spawn('grunt',4,3),group=[[p,0,1],[o,4,3]];
     D.ready(...group); D.lock(p); D.seek(o,D.hold(...group));
     o.group.position.set(0,0,35); let h=D.hold([p,0,1],[o,0,35]); D.seek(p,h);
     o.group.position.set(4,0,3); h=D.hold(...group); D.seek(o,h);
     D.a().mark=p; D.a().markT=GAME.G.gt; D.a().seekT=0; D.seek(p,h);
     D.a().mark=null; D.a().seekT=0; D.seek(o,h); T.clear(e=>e===p); D.seek(p,D.hold([p,0,1])); T.note('far fallback, reachable split, explicit mark and invalidation all selected');
   },
 };
 for(const [name,fn] of Object.entries(cases)){
   const result=await page.evaluate(`(()=>{T.notes.length=0;try{(${fn})();return {notes:T.notes.join('; ')};}catch(e){return {err:e.message,notes:T.notes.join('; ')};}})()`);
   console.log((result.err?'FAIL ':'ok   ')+name+(result.err?' - '+result.err:'')+(result.notes?' - '+result.notes:'')); if(result.err)bad++;
 }
} catch(e){console.error(e);bad++;}
finally{await browser.close();}
for(const e of [...new Set(errors)].slice(0,6)){console.log('FAIL page error '+e);bad++;}
process.exitCode=bad?1:0;
