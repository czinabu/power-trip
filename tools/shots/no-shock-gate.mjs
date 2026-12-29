// Verify the requested no-automatic-shock revision against the prior impact candidate.
// Real sandbox input traces recorded via impact-review.mjs; optional DarkSaber pair.
import {readFileSync} from 'node:fs';
const [B,A]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')));
const need=(v,msg)=>{if(!v)throw Error(msg)};
const eq=(a,b,t=1e-5)=>Math.abs(a-b)<t;
const rings=d=>d.events.map(e=>e.radius);
const hitMarks=d=>{let hp=5000;return d.frames.flatMap(f=>{const q=f.pose[0]?.hp;if(q==null||q===hp)return [];const v=[f.f,f.finI,f.phase,hp-q];hp=q;return [v]})};
const clean=d=>d.targets.filter(t=>!t.contact&&!(d.mode==='finisher'&&t.i===0)).every(t=>eq(t.damage,0)&&eq(t.move,0)&&!t.staggerFrames&&!t.flinchFrames);
for(const k of ['djem-finisher','shiicho-finisher','staff-finisher','niman-finisher','dark-finisher']){
 if(!B[k]&&!A[k])continue;
 const b=B[k],a=A[k];
 need(b&&a&&b.swings.some(s=>s.fin&&s.applied)&&a.swings.some(s=>s.fin&&s.applied),k+' missing actual finisher');
 need(rings(b).length>0&&!rings(a).length,k+' ring not removed');
 need(JSON.stringify(hitMarks(b))===JSON.stringify(hitMarks(a)),k+' authored target beat/damage changed');
 need(b.swings[0].beats.length===a.swings[0].beats.length&&a.swings[0].beats.length>=2,k+' missing authored beat');
 need(clean(a),k+' noncontact damage or movement/stagger');
 if(k==='djem-finisher')need(b.targets.some(t=>!t.contact&&t.staggerFrames>0&&t.move>1),k+' baseline not reproducing the off-blade wave');
 if(k==='shiicho-finisher'||k==='staff-finisher')need(b.targets.some(t=>!t.contact&&t.damage>0),k+' baseline not reproducing the proximity damage');
 console.log(k,'identical target marks',hitMarks(a),'rings',rings(b),'=>',rings(a));
}
if(B['djem-stomp']){
 const b=B['djem-stomp'],a=A['djem-stomp'];
 need(b.swings.some(s=>s.stomp&&s.applied)&&a.swings.some(s=>s.stomp&&s.applied),'stomp did not actually execute');
 need(rings(b).length===1&&!rings(a).length,'stomp ring persists');
 need(eq(b.targets[0].damage,a.targets[0].damage)&&a.targets[0].staggerFrames>0,'stomp direct opening changed');
 need(b.targets.some(t=>!t.contact&&t.flinchFrames>0&&t.move>0)&&clean(a),'stomp noncontact shove not eliminated');
 console.log('stomp direct damage/opening retained; no ring or untouched foe shove');
}
if(B['vaapad-shatter']){
 const b=B['vaapad-shatter'],a=A['vaapad-shatter'];
 need(rings(b).length===1&&!rings(a).length&&eq(b.targets[0].damage,a.targets[0].damage)&&a.targets[0].staggerFrames>0,'Shatterpoint direct reward changed');
 need(clean(a),'Shatterpoint collateral');
 console.log('Shatterpoint target reward same, no ring');
}
if(B['djem-chain']){
 const a=A['djem-chain'],b=B['djem-chain'];
 need(a.links===3&&a.swings.length===4&&b.swings.length===4&&a.reactedAt===b.reactedAt,'chain timing/inputs changed');
 need(!rings(a).length&&clean(a),'ordinary chain collateral');
 need(a.frames.filter(f=>f.stop>0).length===b.frames.filter(f=>f.stop>0).length,'ordinary chain added pause');
 console.log('four real Djem So attacks, same first frame and stop budget, zero automatic rings or noncontact effects');
}
if(B.repulse){
 const b=B.repulse,a=A.repulse;
 need(JSON.stringify(rings(b))===JSON.stringify(rings(a))&&rings(a).length===4,'intentional R rings changed');
 need(a.targets.every((t,i)=>eq(t.damage,b.targets[i].damage)&&t.move>2),'intentional R damage or shove lost');
 console.log('R Repulse: same four waves, each target damage unchanged, all targets shoved');
}
console.log('NON-ABILITY SHOCKWAVE GATE PASS');
