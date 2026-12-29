// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Test real blade contact and original clash bus; do not capture any game music.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { writeFileSync } from 'node:fs';
const baseline=process.env.BASELINE, compare=process.env.COMPARE==='1';
const browser=await launchSimBrowser(), errors=[];
const before=async (page, file)=>{
  if(file){ const go=page.goto.bind(page); page.goto=(_url,opts)=>go(pathToFileURL(path.resolve(file)).href,opts); }
  await page.addInitScript(()=>{
    const links=new WeakMap(), comps=[], starts=[], nodeConnect=AudioNode.prototype.connect, compressor=AudioContext.prototype.createDynamicsCompressor;
    AudioContext.prototype.createDynamicsCompressor=function(...args){const node=compressor.apply(this,args);comps.push(node);return node;};
    AudioNode.prototype.connect=function(target,...args){if(target instanceof AudioNode){if(!links.has(this))links.set(this,[]);links.get(this).push(target);}return nodeConnect.call(this,target,...args);};
    const routes=(from,to,seen=new Set())=>from===to||(!seen.has(from)&&(seen.add(from),(links.get(from)||[]).some(x=>routes(x,to,seen))));
    const comp=()=>comps.find(n=>n.threshold.value===-20&&n.ratio.value===3.5);
    const chain=(from,to,seen=new Set())=>{if(from===to)return [from];if(seen.has(from))return null;seen.add(from);for(const n of links.get(from)||[]){const c=chain(n,to,seen);if(c)return [from,...c];}return null;};
    for(const K of [AudioBufferSourceNode,OscillatorNode]){
      const start=K.prototype.start;K.prototype.start=function(...args){
        if(window.__tag&&comp()&&routes(this,comp())) starts.push({tag:window.__tag,t:args[0],kind:K===AudioBufferSourceNode?'buffer':'osc',sr:this.buffer?.sampleRate||0,n:this.buffer?.length||0,rate:this.playbackRate?.value||0,loop:!!this.loop});
        return start.apply(this,args);
      };
    }
    window.__probe={comp,chain,starts};
    localStorage.setItem('sw_musvol','0'); localStorage.setItem('sw_sfxvol','1'); localStorage.setItem('sw_vol','1');
  });
};
function wav(data,sr){
  const b=Buffer.alloc(44+data.length);b.write('RIFF');b.writeUInt32LE(36+data.length,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(data.length,40);data.copy(b,44);return b;
}
async function run(file, label, candidate){
  const page=await steppedPage(browser,'jedi',errors,p=>before(p,file));
  try{
    const r=await page.evaluate(async ({candidate,compare})=>{
      const {G,player,enemies,wood,simWatch}=GAME, P=__probe;
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      GAME.audioInit(); await GAME.shared.AC.resume(); await wait(50);
      const A=GAME.shared.AC, c=P.comp(); T.need(A.state==='running' && !!c,'real audio not running');
      const path=P.chain(c,A.destination);T.need(path&&path.some(x=>x instanceof BiquadFilterNode&&x.type==='highshelf'),'clash does not feed the shared saber mixer');
      const shelfIndex=path.findIndex(x=>x instanceof BiquadFilterNode&&x.type==='highshelf'), sliderNode=path[shelfIndex+1];
      T.need(sliderNode instanceof GainNode,'no SFX slider gain downstream of shelf');
      const slider=document.getElementById('fxsl'), set=v=>{slider.value=v;slider.dispatchEvent(new Event('input',{bubbles:true}));};
      set(0);await wait(450);const muted=sliderNode.gain.value;set(1);await wait(450);const full=sliderNode.gain.value;
      T.need(muted<0.01&&full>0.99,'SFX slider not reaching clash path: '+JSON.stringify({muted,full}));
      wood.setWood(true); T.need(wood.woodOn(),'wood switch not active');
      let record=null;
      if(compare){
        // Tap only the actual clash compressor. Mirror its following 0.9 * saber 0.6 and shelf, not the music/ambient/master mix.
        const filter=A.createBiquadFilter();filter.type='highshelf';filter.frequency.value=path[shelfIndex].frequency.value;filter.gain.value=path[shelfIndex].gain.value;
        const level=A.createGain();level.gain.value=path.slice(1,shelfIndex).reduce((k,n)=>k*(n.gain?.value??1),1);
        const proc=A.createScriptProcessor(512,1,1), silent=A.createGain();silent.gain.value=0;const chunks=[];
        c.connect(level);level.connect(filter);filter.connect(proc);proc.connect(silent);silent.connect(A.destination);
        proc.onaudioprocess=e=>{chunks.push(Float32Array.from(e.inputBuffer.getChannelData(0)));};
        await wait(120);
        window.__tag='preview';
        for(const big of [false,false,true,true]){wood.sounds.clash(player.group.position.clone(),big,'niman');await wait(420);}
        await wait(130);window.__tag=null;proc.disconnect();c.disconnect(level);silent.disconnect();proc.onaudioprocess=null;
        const samples=new Float32Array(chunks.reduce((n,a)=>n+a.length,0));let off=0;for(const ch of chunks){samples.set(ch,off);off+=ch.length;}
        const peak=Math.max(...samples.subarray(0,Math.min(samples.length,30000)).map(Math.abs),...chunks.map(a=>Math.max(...a.map(Math.abs))));
        T.need(peak>0.012&&peak<0.95,'preview too quiet/clips: '+peak);
        const pcm=new Int16Array(samples.length);for(let i=0;i<samples.length;i++)pcm[i]=Math.round(Math.max(-1,Math.min(1,samples[i]))*32767);
        const bytes=new Uint8Array(pcm.buffer);let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
        record={pcm:btoa(bin),sr:A.sampleRate,peak,seconds:samples.length/A.sampleRate};
      }
      const start=P.starts.length; let met=0, body=0, cuts=0;
      simWatch.guard=(e,res,state,meets)=>{if(res==='block'||res==='parry'){if(meets)met++;else body++;}};
      G.loadout=['niman',null,null];GAME.switchStance('niman',true);G.stance='niman';
      T.clear();T.step(40);T.put(0,0);
      GAME.spawnEnemy('duelist',T.P().clone().set(0,0,3),{});const e=enemies.at(-1);e.gearCd=1e9;e.hp=e.maxHp=1e5;
      T.need(T.until(()=>e.state!=='spawn',400),'foe never spawned');
      e.group.rotation.y=Math.atan2(T.P().x-e.group.position.x,T.P().z-e.group.position.z);
      const beforeTime=G.gt;window.__tag='contact';
      for(let tries=0;tries<40&&met<4&&!e.dead;tries++){
        if(e.state==='lock')T.until(()=>e.state!=='lock',900);
        e.posture=0;e.breath=1e3;e.hp=1e5;player.stam=100;
        G.yaw=Math.atan2(e.group.position.x-T.P().x,e.group.position.z-T.P().z);G.pitch=0;
        if(T.dist(e.group.position)>2.3)T.by(e,2);
        T.press(2);if(player.swing)cuts++;T.step(26+(tries*7)%20);
      }
      window.__tag=null;simWatch.guard=null;
      const contact=P.starts.slice(start), isWood=x=>x.kind==='buffer'&&x.sr===32000&&!x.loop&&[2752,3584].includes(x.n);
      T.need(met>=1 && !body && cuts>=1 && G.gt>beforeTime,'no verified physical blade meeting: '+JSON.stringify({met,body,cuts}));
      T.need(contact.length>0,'no audible clash routes in actual combat');
      if(candidate)T.need(contact.filter(isWood).length>=met,'actual guard did not produce wood take: '+JSON.stringify({met,contact:contact.length,wood:contact.filter(isWood).length}));
      // Switching live sabers on must not use the wooden buffer; existing electrical source chain must remain.
      wood.setWood(false);T.need(!wood.woodOn(),'wood off switch failed');window.__tag='live';wood.sounds.clash(player.group.position.clone(),false,'niman');window.__tag=null;
      const live=P.starts.filter(x=>x.tag==='live');T.need(live.some(x=>x.kind==='osc')&&!live.some(isWood),'live blade replaced by wood');
      return {record,met,body,cuts,contacts:contact.length,woodContacts:contact.filter(isWood).length,liveOsc:live.filter(x=>x.kind==='osc').length,liveSources:live.length,muted,full,gameTime:G.gt-beforeTime};
    },{candidate,compare});
    const rec=r.record;delete r.record;
    console.log(label,JSON.stringify({...r,...(rec?{sr:rec.sr,peak:rec.peak,seconds:rec.seconds}:{})}));
    return {...r,record:rec};
  }finally{await page.close();}
}
try{
  const old=baseline?await run(baseline,'baseline',false):null;
  const after=await run(null,'candidate',true);
  if(process.env.PREVIEW && after.record) writeFileSync(path.resolve(process.env.PREVIEW),wav(Buffer.from(after.record.pcm,'base64'),after.record.sr));
  if(old?.record&&after.record){
    const a=old.record,b=after.record;
    if(a.sr!==b.sr)throw new Error('review sample rates differ');
    const audioA=Buffer.from(a.pcm,'base64'), audioB=Buffer.from(b.pcm,'base64'), silence=Buffer.alloc(Math.round(a.sr*0.45)*2);
    const exportFile=path.resolve('wood-review/Power-Trip-Wooden-Saber-Before-After.wav');
    writeFileSync(exportFile,wav(Buffer.concat([audioA,silence,audioB]),a.sr));console.log('BEFORE then AFTER (4 contacts each): '+exportFile);
  }
  if(errors.length) throw new Error(errors.slice(0,5).join('\n'));
}finally{await browser.close();}
