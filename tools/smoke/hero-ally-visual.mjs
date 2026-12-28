// POWER TRIP (testing only) - host/guest hero-ally presentation invariants.
import assert from 'node:assert/strict';
import {
  noteHeroShot, stepHeroGunVisual, heroAllyWire, replayHeroGunVisual,
  replayHeroGuard, heroPoseVelocity, applyHeroAir, newHeroVisualEpoch
} from '../../src/allies/hero-ally-visual.js';
import { HERO_MOVES } from '../../src/data/hero-allies.js';

const rig = hero => ({ hero, S: { state: { firing: false, aiming: 0, recoil: 0,
  firePistol: 1, blockHeld: false, atkT: 0, flip: null } }, fireT: 0, act: [0,0,0], shotSeq: 0 });
const P = H => H.S.state;
let checks = 0;
const need = (ok, msg) => { assert(ok,msg); checks++; };
const eps = (a,b) => Math.abs(a-b)<1e-8;

// Replay the network's repeated 10 Hz snapshots at both frame rates. The old
// sticky kick is deliberately forced high to catch a repeat firing regression.
for (const hz of [30,60]) for (const type of ['mando','trooper']){
  const host=rig(type),guest=rig(type),dt=1/hz;
  let packet=heroAllyWire({hb:host}), pulse=0, prior=1, offAt=null, zeroAt=null;
  replayHeroGunVisual(guest,packet,false,false);
  noteHeroShot(host);
  for(let i=0;i<hz;i++){
    if(i%(hz/10)===0) packet=heroAllyWire({hb:host});
    replayHeroGunVisual(guest,packet,true,false);
    stepHeroGunVisual(host,dt,i<hz/5);
    stepHeroGunVisual(guest,dt,i<hz/5);
    if(P(guest).firePistol!==prior){pulse++;prior=P(guest).firePistol;}
    if(!P(guest).firing&&offAt==null)offAt=(i+1)*dt;
    if(P(guest).recoil===0&&zeroAt==null)zeroAt=(i+1)*dt;
  }
  need(pulse===1,type+' '+hz+' Hz repeated shot '+pulse+' times');
  need(offAt!=null&&Math.abs(offAt-HERO_MOVES[type].fireHold)<=2*dt,type+' hold time '+offAt);
  need(zeroAt!=null&&zeroAt<=.15,type+' recoil stuck '+zeroAt);
  need(!P(guest).firing&&P(guest).aiming===0&&P(guest).recoil===0,'guest did not idle');
  console.log(type+' '+hz+' Hz: '+pulse+' shot edge, fire released at '+offAt.toFixed(3)+'s, recoil settled at '+zeroAt.toFixed(3)+'s');
}

// Latest shot is stale on late join; short active shot is not. Sequence wrap,
// missed packets and downed snapshots should not restart old recoil.
{
  const host=rig('mando'),guest=rig('mando');
  noteHeroShot(host);stepHeroGunVisual(host,1,false);
  replayHeroGunVisual(guest,heroAllyWire({hb:host}),true,false);
  need(!P(guest).firing,'late join replayed expired shot');
  need(P(guest).firePistol===P(host).firePistol,'late join lost hand parity');
  noteHeroShot(host);replayHeroGunVisual(guest,heroAllyWire({hb:host}),true,false);
  need(P(guest).firing,'next fresh shot missing');
  stepHeroGunVisual(guest,1,false);
  host.shotSeq=999;guest.seenShot=999;noteHeroShot(host);
  replayHeroGunVisual(guest,heroAllyWire({hb:host}),true,false);
  need(P(guest).firing&&guest.seenShot===0,'sequence wrap lost shot');
  stepHeroGunVisual(guest,.04,false);const recoil=P(guest).recoil;
  replayHeroGunVisual(guest,[0,0,0,0,999,20],true,false);
  need(guest.seenShot===0&&P(guest).recoil===recoil,'out-of-order packet replayed recoil');
  stepHeroGunVisual(guest,1,false);
  const prev=P(guest).firePistol;noteHeroShot(host);noteHeroShot(host);
  replayHeroGunVisual(guest,heroAllyWire({hb:host}),true,false);
  need(P(guest).firePistol===prev,'two shots lost hand parity');
  stepHeroGunVisual(guest,1,false);
  noteHeroShot(host);const down=heroAllyWire({hb:host});
  replayHeroGunVisual(guest,down,true,true);stepHeroGunVisual(guest,.1,false,false);
  replayHeroGunVisual(guest,down,true,false);
  need(!P(guest).firing,'revive replayed while-downed event');
  // Replacement of an identical squad definition without an empty snapshot.
  const replaced=rig('mando');replaced.visualEpoch=newHeroVisualEpoch();
  noteHeroShot(replaced);
  replayHeroGunVisual(guest,heroAllyWire({hb:replaced}),true,false);
  need(guest.seenShot===1&&P(guest).firing,'replacement shot rejected');
  const keep=P(guest).recoil;
  replayHeroGunVisual(guest,down,true,false);
  need(guest.seenShot===1&&P(guest).recoil===keep,'replaced ally replayed old packet');
  const old=rig('trooper');replayHeroGunVisual(old,[1,0,0],true,false);
  stepHeroGunVisual(old,.05,true);const oldRecoil=P(old).recoil;
  replayHeroGunVisual(old,[1,0,0],true,false);
  need(P(old).recoil===oldRecoil,'legacy sticky kick restarted a live hold');
  stepHeroGunVisual(old,1,false);
  need(!P(old).firing&&P(old).recoil===0,'legacy packet cannot settle');
}
{
  const host=rig('jedi'),guest=rig('jedi');
  P(host).blockHeld=true;
  const up=heroAllyWire({hb:host});
  replayHeroGuard(guest,up,false);need(P(guest).blockHeld,'guard not replayed');
  P(guest).atkT=.1;replayHeroGuard(guest,up,false);need(!P(guest).blockHeld,'guard cut across swing');
  P(guest).atkT=0;P(guest).flip={};replayHeroGuard(guest,up,false);need(!P(guest).blockHeld,'guard cut across flip');
  P(guest).flip=null;replayHeroGuard(guest,up,true);need(!P(guest).blockHeld,'guard held downed');
  P(host).blockHeld=false;replayHeroGuard(guest,heroAllyWire({hb:host}),false);need(!P(guest).blockHeld,'guard stuck with no new action');
}
for (const hz of [30,60]){
  const H=rig('jedi'),p={x:0,z:0},dt=1/hz;
  heroPoseVelocity(H,p,dt);
  p.z+=6*dt;const m=heroPoseVelocity(H,p,dt);
  need(eps(m.x,0)&&eps(m.z,6),'pose ignored actual walk');
  heroPoseVelocity(H,p,dt);need(m.x===0&&m.z===0,'stationary companion running');
  p.x+=12;heroPoseVelocity(H,p,dt);need(m.x===0&&m.z===0,'warp triggered stride');
  p.x+=2*dt;heroPoseVelocity(H,p,dt);need(eps(m.x,2),'warp reset lost next movement');
  p.x+=4*dt;heroPoseVelocity(H,p,dt,true);need(m.x===0&&m.z===0,'cutscene moved legs');
}
{
  const H=rig('mando');H.air=.9;
  const ground={y:.2};applyHeroAir(H,ground,false);
  need(eps(ground.y,1.1)&&eps(H.applied,.9),'host arc absent');
  const puppet={y:1.1};applyHeroAir(H,puppet,true);
  need(eps(puppet.y,1.1)&&H.applied===0,'guest doubled arc');
  const guardian={y:.2};applyHeroAir(H,guardian,false);
  need(eps(guardian.y,1.1),'scripted guardian lost arc');
}
console.log('Hero ally presentation:',checks,'assertions passed');
