// POWER TRIP (testing only) - two real peers, hero-class allies' presentation.
// npm run build && node tools/smoke/coop-hero-ally-visual.mjs
// Uses a unique local signalling port; the user's live game is not involved.
import { coopPair, need } from '../coop-pair.mjs';
const errors=[],pair=await coopPair({port:+(process.env.PEER_PORT||9191),errors});
let bad=0;
try{
  await pair.start('refuge',0,['jedi','jedi']);
  const {host,guest,until}=pair;
  await host.evaluate(()=>{
    const {G,squad}=GAME;
    squad.clearSquad();
    const p=C.P();
    C.A=squad.addSquadmate({x:p.x+3,z:p.z}, {def:squad.heroAllyDef('hero-trooper'),cap:99});
    if(!C.A?.hb)throw Error('missing hero-class ARC');
    C.keep=new Set();
    C.each=()=>{
      G.spawnQueue.length=0;
      const s=GAME.missionState().s;if(s&&s.prog!=null)s.prog=0;
      C.clear(e=>C.keep.has(e));
      if(C.A)C.A.hp=C.A.maxHp;
    };
  });
  await until(guest,()=>GAME.squad.allies.some(a=>a.net&&a.hb?.hero==='trooper'),25,'guest ARC');
  await guest.evaluate(()=>{
    C.arc=()=>GAME.squad.allies.find(a=>a.net&&a.hb?.hero==='trooper');
    C.saw={fire:0,aim:0,pulses:0,last:1};
    C.each=()=>{const a=C.arc();if(!a)return;const P=a.hb.S.state;
      if(P.firing)C.saw.fire++;
      if(P.aiming>0)C.saw.aim++;
      if(P.firePistol!==C.saw.last){C.saw.pulses++;C.saw.last=P.firePistol;}
    };
  });
  await host.evaluate(()=>{
    const a=C.A,p=a.group.position,y=a.group.rotation.y;
    GAME.spawnEnemy('blaster',p.clone().set(p.x+Math.sin(y)*6,p.y,p.z+Math.cos(y)*6),{});
    const e=GAME.enemies.at(-1);e.hp=e.maxHp=9000;e.t={...e.t,speed:0};
    C.keep.add(e);a.target=e;a.seekT=100;a.fireT=0;
  });
  await until(host,()=>C.A.hb.S.state.firing,20,'host hero shot');
  await until(guest,()=>C.saw.fire>0,20,'guest hero shot');
  await guest.waitForTimeout(200); // give the target puppet a snapshot too
  const during=await guest.evaluate(()=>({...C.saw,firing:C.arc().hb.S.state.firing, aiming:C.arc().hb.S.state.aiming}));
  // Clear the last foe and its target; the real host and guest animation loops
  // should settle. Even if the old sticky bit keeps arriving, no new event.
  await host.evaluate(()=>{C.keep.clear();C.clear();C.A.target=null;C.A.seekT=100;C.A.fireT=100;});
  await until(host,()=>!C.A.hb.S.state.firing&&!C.A.hb.S.state.aiming,10,'host ARC at ease');
  await guest.waitForTimeout(1100);
  const hs=await host.evaluate(()=>{const a=C.A,H=a.hb,P=H.S.state;return {firing:P.firing,aiming:P.aiming,recoil:P.recoil,hold:H.fireT,shotSeq:H.shotSeq};});
  const gs=await guest.evaluate(()=>{const a=C.arc(),H=a.hb,P=H.S.state;return {firing:P.firing,aiming:P.aiming,recoil:P.recoil,hold:H.fireT,seen:H.seenShot,pulses:C.saw.pulses,aimFrames:C.saw.aim};});
  console.log('ARC during',JSON.stringify(during),'settled host',JSON.stringify(hs),'guest',JSON.stringify(gs));
  need(during.aim>0||gs.aimFrames>0,'guest gunner never aims despite host targeting');
  need(!gs.firing&&gs.aiming===0&&gs.recoil===0,'guest firing pose never settles');
  need(gs.pulses<=during.pulses+2,'guest keeps replaying recoil with no foe');
  console.log('ok   hero-class ARC can aim and settle on both screens');

  // Drive a held guard without changing the cut action. A separate one-bit
  // presentation state is required because no new cut/deflect event occurs.
  await host.evaluate(()=>{
    const {squad}=GAME;squad.clearSquad();const p=C.P();
    C.A=squad.addSquadmate({x:p.x+3,z:p.z},{def:squad.heroAllyDef('hero-jedi'),cap:99});
    C.A.fireT=100;C.guard=true;
    C.each=()=>{GAME.G.spawnQueue.length=0;const s=GAME.missionState().s;if(s&&s.prog!=null)s.prog=0;C.clear();C.A.hp=C.A.maxHp;
      if(C.guard)C.A.hb.blockT=1.2;
      else C.A.hb.blockT=0;
    };
  });
  await until(host,()=>C.A.hb.S.state.blockHeld,15,'host Jedi guard');
  await until(guest,()=>GAME.squad.allies.some(a=>a.net&&a.hb?.hero==='jedi'&&a.hb.S.state.blockHeld),15,'guest Jedi guard');
  await host.evaluate(()=>{C.guard=false;});
  await until(guest,()=>GAME.squad.allies.some(a=>a.net&&a.hb?.hero==='jedi'&&!a.hb.S.state.blockHeld),10,'guest guard release');
  console.log('ok   hero-class Jedi holds and releases guard independently of cut event');
} catch(e){bad++;console.log('FAIL '+e.message);}
await pair.close();
for(const e of errors.slice(0,5))console.log('page error: '+e.slice(0,600));
console.log(bad||errors.length?'CO-OP HERO ALLY VISUAL: FAILED':'CO-OP HERO ALLY VISUAL: PASSED');
process.exit(bad||errors.length?1:0);
