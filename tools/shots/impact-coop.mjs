// Actual built-game co-op: host breaks a guard by a real kick, guest sees the optional
// cosmetic marker (no local authority change).
import { coopPair, need } from '../coop-pair.mjs';
const errors=[], pair=await coopPair({port:+(process.env.PEER_PORT||9127),errors,hero:'jedi'});
try{
 await pair.start('refuge',0,['jedi','jedi']);
 const {host,guest,until}=pair;
 console.log('pair joined');
 await host.evaluate(()=>{
  const {G,player:h,enemies}=GAME;
  C.keep=new Set();const s=GAME.missionState().s;
  setInterval(()=>{G.spawnQueue.length=0;if(s&&s.prog!=null)s.prog=0;C.clear(e=>C.keep.has(e));},60);
  const p=C.P(), v=p.clone().set(p.x,0,p.z+1.6);
  GAME.spawnEnemy('duelist',v,{});const e=enemies.at(-1);C.keep.add(e);e.hp=e.maxHp=5000;C.E=e;
  C.home=v;C.fx=[];C.each=()=>{if(e.state!=='spawn'){e.aiHold=true;e.dummy=true;e.home={x:v.x,z:v.z};C.fx.push({state:e.state,guard:e.guardReel||0,hp:e.hp,posture:e.posture});}};
 });
 await until(host,()=>C.E.state!=='spawn'&&!!C.E.dp,20,'duelist spawned');
 const nid=await host.evaluate(()=>C.E.nid);
 await until(guest,'!!C.foe('+JSON.stringify(nid)+')',20,'guest duelist');
 await guest.evaluate(n=>{C.E=C.foe(n); C.fx=[];C.each=()=>{const e=C.E;C.fx.push({state:e.state,guard:e.guardReel||0,ng:e.ng?.[27]||0,hp:e.hp});};},nid);
 await host.evaluate(()=>{
  const e=C.E,p=C.home;C.put(p.x,p.z-1.4);C.look(p);e.group.position.copy(p); e.group.rotation.y=Math.PI;e.state='chase';e.st=0;e.posture=e.dp.posture-1;e.postureAt=GAME.G.gt;
  GAME.player.force=1000;GAME.player.stam=1000;
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{key:'e',bubbles:true}));
 });
 await until(host,()=>C.fx.some(f=>f.state==='stagger'&&f.guard>.1&&f.posture===0),12,'actual guard broken on host');
 await until(guest,()=>C.fx.some(f=>f.state==='stagger'&&f.guard>.05&&f.ng>0),12,'guest receives guard pose');
 console.log('guard marker',await host.evaluate(()=>C.fx.find(f=>f.guard>.1)),await guest.evaluate(()=>C.fx.find(f=>f.ng>0)));
 need(!errors.length,errors.join('\n'));console.log('COOP GUARD REEL PASS');
}finally{await pair.close();}
