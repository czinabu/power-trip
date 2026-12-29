/* Compare held-clock real-input body-flow captures. Run body-flow against
   baseline/candidate builds with DIST and compare the resulting JSONs. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const [beforeFile,afterFile]=process.argv.slice(2);
if(!beforeFile||!afterFile)throw Error('usage: node tools/shots/body-flow-gate.mjs before.json after.json');
const before=JSON.parse(readFileSync(beforeFile)),after=JSON.parse(readFileSync(afterFile));
const expected=['niman','makashi','ataru','djemso','staff','jarkai'];
assert.deepEqual(Object.keys(before),expected);assert.deepEqual(Object.keys(after),expected);
const dist=(u,v)=>Math.hypot(...u.map((x,i)=>x-v[i]));
for(const form of expected){
 const a=before[form],b=after[form];assert.equal(a.length,b.length);
 assert(['attack','guard','evade'].every(state=>b.some(f=>f.state===state)),form+' missing input state');
 for(let i=0;i<a.length;i++){
   assert.deepEqual([a[i].tag,a[i].state,a[i].phase,a[i].guard],[b[i].tag,b[i].state,b[i].phase,b[i].guard],form+' state/timing changed '+i);
   for(let j=0;j<2;j++)assert(dist(a[i].foot[j].raw,b[i].foot[j].raw)<1e-6,form+' raw pose moved '+i);
 }
 // A locked foot during grounded attack/block is constrained at the visual
 // layer. During evade settle another later layer can adjust the shown rig;
 // do not call that an inertia failure or claim perfect physical contacts.
 const pick=rows=>rows.filter(f=>f.state==='guard'||f.state==='attack').flatMap(f=>f.foot.filter(ft=>ft.lock).map(ft=>ft.err));
 const A=pick(a),B=pick(b);assert.equal(A.length,B.length);assert(B.every(n=>Number.isFinite(n)&&n<=0.025+1e-5),form+' extra grounded combat blend drift');
 const max=ns=>Math.max(0,...ns);
 console.log(form+' extra contact displacement cm',100*max(A),'→',100*max(B));
}
console.log('Body flow gate passed: six forms, input phase and raw foot pose preserved.');
