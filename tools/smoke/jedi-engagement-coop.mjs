// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Real paired Jedi browsers, local signalling only. Host allocates foes,
// each hero receives their own actual attacks through the existing damage path.
import {coopPair,need} from '../coop-pair.mjs';
const errors=[],pair=await coopPair({port:+(process.env.PEER_PORT||9197),errors,hero:'jedi'});
let bad=0;
try{
 await pair.start('refuge',0,['jedi','jedi']);
 const {host,guest,until}=pair;
 const positions=await host.evaluate(()=>{
   const {G,enemies,squad}=GAME;const p=C.P(),s=GAME.missionState().s;
   squad.clearSquad();C.keep=new Set();
   const h=GAME.findClearSpawn(0,5,1.0),g=GAME.findClearSpawn(4,5,1.0);
   C.hp=h;C.put(h.x,h.z);C.each=()=>{C.put(h.x,h.z);G.spawnQueue.length=0;if(s&&s.prog!=null)s.prog=0;C.clear(e=>C.keep.has(e));};
   return {h,g};
 });
 await guest.evaluate(g=>{C.put(g.x,g.z);C.each=()=>C.put(g.x,g.z)},positions.g);
 await until(host,()=>GAME.partnerInfo().here&&!GAME.partnerInfo().away,15,'guest in the same arena');
 await host.evaluate(({h})=>{
   const {G,enemies,player}=GAME;G.yaw=Math.PI;
   for(const [x,z] of [[h.x,h.z-2.5],[h.x+1.5,h.z-2.5]]){
     const q=GAME.findClearSpawn(x,z,.8);
     GAME.spawnEnemy('acolyte',C.P().clone().set(q.x,0,q.z),{});const e=enemies.at(-1);e.hp=e.maxHp=900;C.keep.add(e);
   }
   C.foes=[...C.keep];player.lockTarget=C.foes[0];player.lockLoose=false;
 },positions);
 await until(host,()=>C.foes?.length===2&&C.foes.every(e=>e.jediEngagement)&&C.foes.some(e=>e.hero?.local)&&C.foes.some(e=>e.hero&&!e.hero.local),25,'host allocating one ordinary duellist per Jedi');
 const actual=await host.evaluate(()=>C.foes.map(e=>({hero:e.hero.id,target:e.jediEngagement?.id,ally:!!e.allyTgt})));
 need(actual.every(e=>!e.ally&&e.hero===e.target)&&new Set(actual.map(e=>e.hero)).size===2,'not split by authoritative human hero: '+JSON.stringify(actual));
 console.log('ok   host split two ordinary duelists between paired Jedi',JSON.stringify(actual));
 await Promise.all([host,guest].map(p=>p.evaluate(()=>{C.tough=false;GAME.player.hp=1000;GAME.player.blockHeld=false;C.beforeHurt=GAME.G.gt;})));
 await until(host,()=>GAME.player.hp<1000&&GAME.player.lastHurt>C.beforeHurt,25,'host actually being struck');
 await until(guest,()=>GAME.player.hp<1000&&GAME.player.lastHurt>C.beforeHurt,25,'guest actually being struck over co-op damage path');
 console.log('ok   both human Jedi took actual HP damage');
}catch(e){bad++;console.log('FAIL '+e.message);}
finally{await pair.close();}
for(const e of errors.slice(0,5)){console.log('FAIL page error '+e.slice(0,600));bad++}
process.exit(bad?1:0);
