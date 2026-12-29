// Gate paired built-game traces, not synthetic pose-only checks.
import {readFileSync} from 'node:fs';
const [B,A]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')));
const need=(v,msg)=>{if(!v)throw Error(msg)};
const eq=(a,b,t=1e-5)=>Math.abs(a-b)<t;
const total=d=>d.targets.reduce((a,t)=>a+t.damage,0);
function trace(d){let f=0;return d.frames.filter(v=>v.f>f?(f=v.f,true):false)} // older captures carry next setup; only sample actual scenario frames below
const swingFrames=d=>trace(d).filter(f=>f.sw!=null&&d.swings.some(s=>s.at===f.sw));
const peak=d=>Math.max(...swingFrames(d).map(f=>f.stop));
const first=d=>swingFrames(d).find(f=>f.f===d.reactedAt);
const frozen=d=>swingFrames(d).filter(f=>f.stop>0).length;
const compareDamage=k=>need(eq(total(B[k]),total(A[k])),k+' total damage changed');
for(const k of ['left','right','overhead','niman-heavy']){
 compareDamage(k); const b=B[k],a=A[k];
 need(b.reactedAt===a.reactedAt&&first(b)&&first(a)&&eq(first(b).phase,first(a).phase),k+' initial contact timing changed');
 need(peak(a)<peak(b)&&frozen(a)<frozen(b),k+' stop not reduced');
 const c=swingFrames(a).find(f=>f.pose[0]?.reel)?.pose[0].reel;
 need(!!c,k+' missing actual contact response');
 if(k==='left')need(c.y<-.2&&c.z>.2,k+' wrong direction');
 if(k==='right')need(c.y>.2&&c.z<-.2,k+' wrong direction');
 if(k==='overhead')need(c.x>.3&&Math.abs(c.z)<.15,k+' wrong overhead response');
 console.log(k,'same damage/first strike; stop',peak(b),'=>',peak(a));
}
for(const k of ['niman-chain','djem-chain']){
 compareDamage(k); const b=B[k],a=A[k];
 need(a.links===3&&a.swings.length===4,k+' no actual four-cut chain');
 const n=d=>d.swings.reduce((n,s)=>n+s.contacts.length,0);
 need(n(a)===n(b)&&n(a)>=10,k+' contact count changed');
 need(a.targets.every(t=>t.contact||eq(t.damage,0)),k+' noncontact damage');
 need(a.events.filter(e=>e.radius>=4).length===0,k+' undesired large ring');
 need(peak(a)<=.0241&&frozen(a)<frozen(b),k+' repeated freezes');
 need(swingFrames(a).every(f=>f.slow===1),k+' regular attacks should not trigger cinematic slowdown');
 console.log(k,n(a),'real contacts; stop frames',frozen(b),'=>',frozen(a));
}
for(const k of ['guard','no-break']){
 compareDamage(k);
 const b=B[k].frames.find(f=>f.pose[0]?.state==='stagger'),a=A[k].frames.find(f=>f.pose[0]?.state==='stagger');
 need(a&&b&&eq(a.pose[0].st,b.pose[0].st)&&eq(a.stop,b.stop),k+' opening/timing changed');
 const marked=A[k].frames.some(f=>f.pose[0]?.guard>.1);
 need(marked===(k==='guard'),k+' false/missing guard marker');
 console.log(k,'unchanged opening and damage; guard marker',marked);
}
for(const k of ['djem-finisher','repulse']){
 compareDamage(k); const b=B[k],a=A[k];
 need(JSON.stringify(a.events.map(e=>e.radius))===JSON.stringify(b.events.map(e=>e.radius)),k+' special ring changed');
 need(Math.max(...a.frames.map(f=>f.stop))===Math.max(...b.frames.map(f=>f.stop)),k+' special timing changed');
 console.log(k,'intentional effect/damage preserved');
}
console.log('IMPACT PAIRED GATE PASS');
