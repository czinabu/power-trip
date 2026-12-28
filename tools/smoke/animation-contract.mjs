// POWER TRIP (testing only): cheap contract checks against the actual animation tables.
// No renderer, game AI, network timing or screenshot comparison. A broken table or
// frame-rate-dependent weight/heading update should fail before a game build ships.
import assert from 'node:assert/strict';
import { STRIDES, STRIDE_FEEL } from '../../src/data/strides.js';
import { strideAt, strideFoot, strideBody, stepWeight, turnHips } from '../../src/player/anim/stride.js';
import { mocapStride, mocapFoot, mocapBody, LEG } from '../../src/player/anim/mocap.js';
import { MOCAP } from '../../src/data/mocap.js';
import { analyzeMotion } from '../shots/animation-metrics.mjs';

const EPS = 1e-7, SCALE = 1.18;
const commonSpeeds = [.3, 1.5, 3, 3.6, 6.4, 9.8, 12];
function need(v, label){ assert(Number.isFinite(v), label + ' not finite'); }
function close(a, b, tolerance, label){
  need(a,label); need(b,label);
  assert(Math.abs(a - b) <= tolerance, label + ' error ' + Math.abs(a - b) + ' > ' + tolerance);
}
function auditCycle(kind, at, foot, body, profiles) {
  let cases = 0, footValues = 0, bodyValues = 0, worstFootM = 0, worstAngleRad = 0, worstContactM = 0;
  for(const [name, modes] of Object.entries(profiles)) for(const walk of [true,false]){
    const rows = modes[walk ? 'walk' : 'go'] || [];
    for(let j=0;j<rows.length;j++){
      const r=rows[j]; assert(r.speed>0 && (!j || r.speed>rows[j-1].speed), name+' unsorted speeds');
      assert(r.stride>0 && r.duty>0 && r.duty<1, name+' invalid stride or duty');
      assert(r.swing.every(([u],k)=>u>0 && u<1 && (!k || u>r.swing[k-1][0])), name+' unsorted swing');
    }
    const speeds = new Set([...commonSpeeds,...rows.map(r=>r.speed)]);
    for(const speed of speeds){
      const label=kind+' '+name+' '+(walk?'walk':'run')+' '+speed;
      const m=at(name,speed,walk), sr=m.stride/SCALE;
      assert(Number.isFinite(m.stride) && m.stride>0, label+' invalid step length');
      assert(Number.isFinite(m.sweep)&&m.sweep>0, label+' invalid contact sweep');
      assert(m.duty.length===2&&m.duty.every(d=>Number.isFinite(d)&&d>0&&d<1), label+' invalid contact interval');
      cases++;
      for(let i=0;i<2;i++){
        const f=p=>foot(m,i,p,sr), D=m.duty[i], a=f(0), b=f(1-EPS);
        // The cycle closes at touchdown. Allow up to 1cm/1deg of authored heel
        // roll at the boundary: current sampled hero baseline is <5mm. This is
        // not a demand for zero heel movement through a real contact.
        for(const key of ['s','h','x']){
          close(a[key],b[key],.01/SCALE,label+' '+i+' seam '+key);
          worstFootM=Math.max(worstFootM,Math.abs(a[key]-b[key])*SCALE);
        }
        close(a.toe,b.toe,Math.PI/180,label+' '+i+' toe seam');
        worstAngleRad=Math.max(worstAngleRad,Math.abs(a.toe-b.toe));
        // NPC mocap's within-contact displacement legitimately varies. The
        // procedural hero's base foot path is explicitly promised linear.
        // Check the entire stance path, before its separate heel-roll channel.
        if(kind==='hero'){
          for(let j=1;j<=24;j++){
            const p=D*(j/24)*(1-EPS), c=f(p), e=Math.abs(a.s-c.s-sr*p)*SCALE;
            close(a.s-c.s,sr*p,.0001/SCALE,label+' '+i+' planted contact speed');
            worstContactM=Math.max(worstContactM,e);
          }
        }
        for(let j=0;j<=96;j++){
          const z=f(j===96?1-EPS:j/96);
          for(const k of ['s','h','x','toe']){need(z[k],label+' '+k);footValues++;}
          assert(z.h>=-.01/SCALE,label+' foot path penetrates nominal floor');
        }
      }
      const start=body(m,0), end=body(m,1-EPS);
      for(const k of Object.keys(start)){
        close(start[k],end[k],.001,label+' body seam '+k);
        for(let j=0;j<=96;j++){need(body(m,j===96?1-EPS:j/96)[k],label+' body '+k);bodyValues++;}
      }
    }
  }
  return { cases, footValues, bodyValues, worstFootM, worstAngleRad, worstContactM };
}
const hero=auditCycle('hero',strideAt,strideFoot,strideBody,STRIDES);
const npc=auditCycle('npc',(_name,s,w)=>mocapStride(s,w),mocapFoot,mocapBody,{npc:{}});
// A tiny speed change across an authored key must not re-time the whole foot
// path by metres. Compare mid-stance/mid-swing in each contact's own phase,
// never the deliberately different roll representation at toe-off.
let blendChecks=0,worstBlend=0;
const nativeSpeeds=Object.values(MOCAP).map(c=>({speed:c.speed*LEG*SCALE}));
const profiles=[...Object.entries(STRIDES).map(([n,t])=>[n,t,strideAt,strideFoot]),['npc',{walk:nativeSpeeds,go:nativeSpeeds},(_n,s,w)=>mocapStride(s,w),mocapFoot]];
for(const [name, table, at, foot] of profiles) for(const walk of [true,false]) for(const {speed} of table[walk?'walk':'go']){
  const a=at(name,speed-.0001,walk),b=at(name,speed+.0001,walk);
  for(let i=0;i<2;i++)for(const swing of [false,true]){
    const phase=m=>swing?m.duty[i]+(1-m.duty[i])*.5:m.duty[i]*.5;
    const p=foot(a,i,phase(a),a.stride/SCALE),q=foot(b,i,phase(b),b.stride/SCALE);
    for(const k of ['s','x','h','toe']){
      // Current worst is ~0.00006 rig units/radians over 0.0002m/s.
      close(p[k],q[k],.001,name+' speed blend '+k);
      worstBlend=Math.max(worstBlend,Math.abs(p[k]-q[k]));blendChecks++;
    }
  }
}
// Prove the gate is looking at actual data: a twenty-centimetre loop jump or
// fast planted foot cannot pass the same audit.
assert.throws(()=>auditCycle('hero',strideAt,(m,i,p,sr)=>{const f=strideFoot(m,i,p,sr);if(p>.99)f.s+=.2;return f;},strideBody,{jedi:STRIDES.jedi}),/seam/);
assert.throws(()=>auditCycle('hero',strideAt,(m,i,p,sr)=>{const f=strideFoot(m,i,p,sr);if(p>0&&p<m.duty[i])f.s+=.2;return f;},strideBody,{jedi:STRIDES.jedi}),/planted contact/);

function weightTrace(hz){
  const p={}, trace=[], W0=stepWeight(p,0,0,0,true);
  assert(W0.s===0&&W0.b===0,'neutral weight at rest');
  let peakS=0,peakB=0;
  for(let i=0;i<4*hz;i++){
    const t=i/hz, vx=t<2.5?0:5*Math.cos((t-2.5)*.8), vz=t<.5?0:t<1.5?7:t<2.5?0:5*Math.sin((t-2.5)*.8);
    const W=stepWeight(p,1/hz,vx,vz,true);
    turnHips(W,1/hz,t<2.5?1:0,t<2.5?0:1,true);
    for(const k of ['b','s','rev'])assert(W[k]>=0&&W[k]<=1&&Number.isFinite(W[k]),'invalid visual weight '+k);
    assert(Math.abs(W.hips)<=STRIDE_FEEL.hips.most+EPS,'hip target beyond configured limit');
    peakS=Math.max(peakS,W.s);peakB=Math.max(peakB,W.b);
    if((i+1)%(hz/10)===0)trace.push([W.s,W.b,W.hips,W.rev]);
  }
  assert(peakS>.2&&peakB>.2,'start/stop never transfers weight');
  assert(trace.at(-1)[0]<.1&&trace.at(-1)[1]<.1,'weight did not settle');
  return trace;
}
const t30=weightTrace(30),t60=weightTrace(60);
// Same seconds, same prescribed velocity. The state uses bounded clocks/filters;
// allow a 10-point weight difference for substep quantization, not raw pose equality.
for(let i=0;i<t30.length;i++)for(let k=0;k<4;k++)close(t30[i][k],t60[i][k],.1,'30/60Hz weight phase '+i+' '+k);
const H=STRIDE_FEEL.hips, W={hips:0,rev:0};
for(let i=0;i<120;i++){
  const a=H.flip+(i%2?1:-1)*H.slack*.5;
  turnHips(W,1/60,Math.cos(a),Math.sin(a),true);
  assert(W.going===1,'direction flip within hysteresis band');
}
const behind=H.flip+H.slack+.1;
turnHips(W,1/60,Math.cos(behind),Math.sin(behind),true);
assert(W.going===-1,'backward turn never recognized');
for(let i=0;i<120;i++){
  const a=H.flip+(i%2?1:-1)*H.slack*.5;
  turnHips(W,1/60,Math.cos(a),Math.sin(a),true);
  assert(W.going===-1,'backward direction flickers inside hysteresis band');
}

// Controlled telemetry: a real synthetic slide and isolated joint impulse must
// be distinguishable from foot stepping to a new anchor or fast smooth rotation.
function sample(hz, bad=false, signFlips=false, fast=false){
  const f=[];
  for(let i=0;i<hz;i++){
    const t=i/hz, phase=t<.5?0:1, pitch=(fast?20:1)*t+(bad&&i===Math.round(hz*.3)?Math.PI*.4:0), s=signFlips&&i%2?-1:1;
    f.push({t,q:[[Math.sin(pitch/2)*s,0,0,Math.cos(pitch/2)*s]],mode:'gait',contacts:[{id:phase,point:[phase+(bad&&phase===0?t:0),.1,0]},null],headUp:bad?[0,Math.cos(.2),Math.sin(.2)]:[0,1,0],headY:1.8});
  }
  return f;
}
for(const hz of [30,60]){
  const good=analyzeMotion(sample(hz,false,true,true),['knee']);
  assert.equal(good.contactsMeasured,2);assert.equal(good.footContactDrift.maxCm,0);assert.equal(good.snaps.length,0,'smooth motion flagged as snap');
  close(good.head.tiltP95Deg,0,1e-7,'level head');
  const bad=analyzeMotion(sample(hz,true),['knee']);
  assert(bad.footContactDrift.maxCm>40,'missed synthetic slide');
  assert(bad.snaps.length>0,'missed one-frame synthetic joint snap');
  assert(bad.head.tiltP95Deg>10,'missed synthetic head tilt');
}
const released=sample(60,true);released.forEach(f=>{if(f.contacts[0].id===0)f.contacts[0].released=true;});
assert.equal(analyzeMotion(released,['knee']).footContactDrift.maxCm,0,'measured intentional foot release as slide');
const paused=sample(60,true);let gt=0;
paused.forEach((f,i)=>{gt+=i===18||i===19?1/600:1/60;f.gameTime=gt;});
const held=analyzeMotion(paused,['knee']);
assert.equal(held.hitStopIntervals,2,'hit-stop should be tracked independently');
assert.equal(held.snaps.length,0,'paused/hit-stop interval should not be interpreted as a snap');
const malformed=sample(30);malformed[5].q[0]=[0,0,NaN,1];assert.throws(()=>analyzeMotion(malformed,['knee']),/invalid joints/);
console.log('Animation contract: '+(hero.cases+npc.cases)+' sampled hero/NPC cycles; '+(hero.footValues+npc.footValues+hero.bodyValues+npc.bodyValues)+' finite channels');
console.log('Hero touchdown seam '+(hero.worstFootM*1000).toFixed(2)+'mm, planted sweep '+(hero.worstContactM*1000).toFixed(4)+'mm; NPC seam '+(npc.worstFootM*1000).toFixed(4)+'mm');
console.log('Speed blends: '+blendChecks+' near-key checks, worst delta '+worstBlend.toFixed(6)+' rig units/radians');
console.log('30/60Hz weight/turn invariants and synthetic fault-injection checks passed');
