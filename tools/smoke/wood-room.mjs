// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Built-game proof for wooden ruler-like contact and its geometry-dependent echo.
// Only monitor the actual saber shelf, not the music, ambient or system-output mix.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
const browser=await launchSimBrowser(), errors=[], capture=!!process.env.PREVIEW;
const page=await steppedPage(browser,'jedi',errors,async page=>page.addInitScript(()=>{
  const links=new WeakMap(), comps=[], convs=[], delays=[], started=[];
  const patch=(name,list)=>{const original=AudioContext.prototype[name];AudioContext.prototype[name]=function(...a){const n=original.apply(this,a);list.push(n);return n;};};
  patch('createDynamicsCompressor',comps);patch('createConvolver',convs);patch('createDelay',delays);
  const connect=AudioNode.prototype.connect;AudioNode.prototype.connect=function(to,...a){if(to instanceof AudioNode){if(!links.has(this))links.set(this,[]);links.get(this).push(to);}return connect.call(this,to,...a);};
  const chain=(from,to,seen=new Set())=>{if(from===to)return [from];if(seen.has(from))return null;seen.add(from);for(const n of links.get(from)||[]){const c=chain(n,to,seen);if(c)return [from,...c];}return null;};
  const comp=()=>comps.find(n=>n.threshold.value===-20&&n.ratio.value===3.5);
  const wood=s=>s.buffer?.sampleRate===32000&&!s.loop&&[2752,3584].includes(s.buffer.length);
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...a){if(window.__tag&&wood(this)){
    const c=comp(), dest=this.context.destination, route=chain(c,dest), shelf=route.find(n=>n instanceof BiquadFilterNode&&n.type==='highshelf');
    const wet=convs.find(n=>chain(n,shelf)&&chain(this,n)), echo=delays.filter(n=>chain(n,shelf)&&chain(this,n));
    const g=wet?chain(this,wet).at(-2).gain.value:null;
    started.push({tag:window.__tag, dry:!!chain(this,c), room:g, taps:echo.map(n=>({ms:n.delayTime.value*1000,gain:chain(this,n).at(-2).gain.value})),wet:!!wet,shared:!!wet&&convs.some(n=>n!==wet&&n.buffer===wet.buffer),roomToSlider:!!wet&&!!chain(wet,route[route.indexOf(shelf)+1]),n:this.buffer.length});
  }return start.apply(this,a);};
  window.__probe={comp,chain,convs,delays,started};
  localStorage.setItem('sw_musvol','0');localStorage.setItem('sw_sfxvol','1');localStorage.setItem('sw_vol','1');
}));
try{
 const result=await page.evaluate(async ({capture})=>{
  const {wood,G,player,enemies,simWatch}=GAME,P=__probe, wait=ms=>new Promise(r=>setTimeout(r,ms));
  GAME.audioInit();await GAME.shared.AC.resume();const A=GAME.shared.AC,c=P.comp();T.need(A.state==='running'&&c,'audio not active');
  const route=P.chain(c,A.destination),shelf=route.find(n=>n instanceof BiquadFilterNode&&n.type==='highshelf'),sliderNode=route[route.indexOf(shelf)+1];
  T.need(shelf&&sliderNode instanceof GainNode,'no saber shelf / mute');
  const slider=document.getElementById('fxsl'),set=v=>{slider.value=v;slider.dispatchEvent(new Event('input',{bubbles:true}));};
  wood.setWood(true);T.need(wood.woodOn(),'wood not enabled');
  const captureAt=async (id,roof)=>{
    GAME.setSandboxMap(id);T.clear();T.step(115);const space=GAME.hearing();
    T.need(space.roof===roof,'wrong geometry: '+id+' '+JSON.stringify(space));
    // No simulation stepping during recording, and room has time to settle after the map switch.
    await wait(800);
    const proc=A.createScriptProcessor(512,1,1),silent=A.createGain(),chunks=[];silent.gain.value=0; shelf.connect(proc);proc.connect(silent);silent.connect(A.destination);
    proc.onaudioprocess=e=>chunks.push(Float32Array.from(e.inputBuffer.getChannelData(0)));
    await wait(120);
    window.__tag=id;
    const rand=Math.random;let seed=0x9a8b7c;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    try{for(const big of [false,true]){wood.sounds.clash(player.group.position.clone(),big,'niman');await wait(760);}}
    finally{Math.random=rand;window.__tag=null;}
    await wait(500);shelf.disconnect(proc);proc.disconnect();silent.disconnect();proc.onaudioprocess=null;
    const xs=new Float32Array(chunks.reduce((n,x)=>n+x.length,0));let at=0;for(const ch of chunks){xs.set(ch,at);at+=ch.length;}
    const peak=Math.max(...chunks.map(x=>Math.max(...x.map(Math.abs))));T.need(peak>0.02&&peak<0.9,'bad waveform peak '+peak);
    const routes=P.started.filter(x=>x.tag===id);
    T.need(routes.length>=2&&routes.every(x=>x.dry&&x.wet&&x.shared&&x.roomToSlider&&x.taps.length===2),'wet route wrong '+JSON.stringify(routes));
    // Analyze the first normal strike in each environment independently: attack, later early reflections, and hall response.
    const start=xs.findIndex(x=>Math.abs(x)>0.035), e=(a,b)=>xs.slice(start+Math.round(a*A.sampleRate),start+Math.round(b*A.sampleRate)).reduce((s,x)=>s+x*x,0);
    const front=e(0,.015), tail=e(.018,.60);
    const pcm=new Int16Array(xs.length);for(let i=0;i<xs.length;i++)pcm[i]=Math.round(Math.max(-1,Math.min(1,xs[i]))*32767);
    const bytes=new Uint8Array(pcm.buffer);let bin='';if(capture)for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {space,layout:GAME.shared.arenaLayout,peak,tailRatio:tail/front,frontRms:Math.sqrt(front/(.015*A.sampleRate)),seconds:xs.length/A.sampleRate,sr:A.sampleRate,routes,pcm:capture?btoa(bin):null};
  };
  const outdoors=await captureAt('grassland',false), indoors=await captureAt('room',true);
  T.need(indoors.routes[0].room>=outdoors.routes[0].room*2, 'indoor send did not increase');
  T.need(indoors.tailRatio>outdoors.tailRatio*2, 'indoor room tail too similar: '+indoors.tailRatio+' vs '+outdoors.tailRatio);
  // Both dry and reflected wood sounds reach the SAME actual SFX slider; this covers tails too.
  set(0);await wait(450);const muted=sliderNode.gain.value;set(1);await wait(450);const full=sliderNode.gain.value;T.need(muted<.01&&full>.99,'mute/restoration failed');
  // Real combat meeting (not only direct review triggers).
  let met=0,body=0,cuts=0;simWatch.guard=(e,res,state,hit)=>{if(res==='block'||res==='parry'){if(hit)met++;else body++;}};
  G.loadout=['niman',null,null];GAME.switchStance('niman',true);G.stance='niman';T.clear();T.step(40);T.put(0,0);
  GAME.spawnEnemy('duelist',T.P().clone().set(0,0,3),{});const e=enemies.at(-1);e.gearCd=1e9;e.hp=e.maxHp=1e5;T.need(T.until(()=>e.state!=='spawn',400),'foe not spawned');
  e.group.rotation.y=Math.atan2(T.P().x-e.group.position.x,T.P().z-e.group.position.z);
  window.__tag='contact';const before=G.gt;
  for(let tries=0;tries<40&&met<4&&!e.dead;tries++){
    if(e.state==='lock')T.until(()=>e.state!=='lock',900);e.posture=0;e.breath=1e3;e.hp=1e5;player.stam=100;
    G.yaw=Math.atan2(e.group.position.x-T.P().x,e.group.position.z-T.P().z);G.pitch=0;if(T.dist(e.group.position)>2.3)T.by(e,2);
    T.press(2);if(player.swing)cuts++;T.step(26+(tries*7)%20);
  }
  window.__tag=null;simWatch.guard=null;const contact=P.started.filter(x=>x.tag==='contact');
  T.need(met>=1&&!body&&G.gt>before&&contact.filter(x=>x.dry&&x.wet&&x.roomToSlider).length>=met,'actual wood contact route failed');
  wood.setWood(false);window.__tag='live';wood.sounds.clash(player.group.position.clone(),false,'niman');window.__tag=null;
  T.need(!P.started.some(x=>x.tag==='live'),'live saber uses wooden take');
  return {outdoors,indoors,met,body,cuts,contacts:contact.length,muted,full};
 },{capture});
 const {outdoors,indoors}=result;
 if(capture){
   const data=Buffer.concat([Buffer.from(outdoors.pcm,'base64'),Buffer.alloc(Math.round(outdoors.sr*.35)*2),Buffer.from(indoors.pcm,'base64')]);
   const b=Buffer.alloc(44+data.length);b.write('RIFF');b.writeUInt32LE(36+data.length,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(outdoors.sr,24);b.writeUInt32LE(outdoors.sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(data.length,40);data.copy(b,44);
   writeFileSync(path.resolve(process.env.PREVIEW),b);
 }
 delete outdoors.pcm;delete indoors.pcm;console.log(JSON.stringify(result,null,2));if(errors.length)throw Error(errors.slice(0,5).join('\n'));
}finally{await page.close();await browser.close();}
