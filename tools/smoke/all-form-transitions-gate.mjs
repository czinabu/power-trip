// Compare actual before/after built-game transition traces without promoting existing failures to successes.
import {readFileSync} from 'node:fs';
const [base,cand]=process.argv.slice(2).map(s=>JSON.parse(readFileSync(s,'utf8')));const ids=Object.keys(base.result);let regressions=0,remaining=0;
function status(C){return {
 earlyGuard:C['early-guard'].guard.block&&!C['early-guard'].guard.active&&C['early-guard'].guard.parry>0,
 earlyReverse:C['early-guard'].reverse>=0&&C['early-guard'].after.dir==='right',
 lateGuard:C['late-guard'].guard.block&&!C['late-guard'].guard.active&&C['late-guard'].guard.parry>0,
 lateReverse:C['late-guard'].reverse>=0&&C['late-guard'].after.dir==='right',
 resolverParry:C.parry.outcome==='parried'&&C.parry.hpLoss===0,
 parryReverse:C.parry.parryReverse>=0&&C.parry.parryAfter.dir==='right',
 liveParry:!!C.liveParry.actualParry,
 evade:!!C.evade.dodged.dodge&&!C.evade.dodged.active,
 evadeReverse:C.evade.evadeReverse>=0&&C.evade.evadeAfter.dir==='right',
 chain:C.chain.seq.length===4&&C.chain.seq.map(s=>s.dir).join(',')==='left,right,left,right',
 finite:Object.values(C).every(v=>!v.pose.nonfinite)
};}
for(const id of ids){if(!cand.result[id]){regressions++;console.log('Missing configuration',id);continue;}const b=status(base.result[id]),a=status(cand.result[id]);const bad=[],open=[],better=[];for(const k of Object.keys(a)){if(b[k]&&!a[k])bad.push(k);else if(!a[k])open.push(k);else if(!b[k])better.push(k);}regressions+=bad.length;remaining+=open.length;console.log(id,JSON.stringify({pass:Object.values(a).filter(Boolean).length,regressions:bad,remaining:open,improved:better}));}
for(const [id,C] of Object.entries(cand.result)){const dirs=C.directions?.records;if(dirs){const missing=Object.keys(dirs).filter(k=>!dirs[k]?.active); const expected={left:['left',0],right:['right',180],forward:['forward',90],back:['back',null],'down-left':['left',45],'down-right':['right',135],'up-left':['left',315],'up-right':['right',225]};const wrong=Object.entries(expected).filter(([k,[d,ang]])=>dirs[k]?.dir!==d||dirs[k]?.ang!==ang);if(dirs.neutral?.dir!=='neutral')wrong.push(['neutral']);console.log('Actual input matrix',id,{attempted:Object.keys(dirs).length,missing,wrong,overheadContact:C.overheadContact?.damage});if(missing.length||wrong.length||C.overheadContact&&!(C.overheadContact.damage>0))regressions++;}}
if(base.errors.length||cand.errors.length)throw Error('Runtime errors in evidence');console.log('Transition comparison:',{configs:ids.length,regressions,remaining});if(regressions)process.exitCode=1;
