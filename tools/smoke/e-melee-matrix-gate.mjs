// Compare actual E matrix traces. The original lit kick could double land; do not require preserving accidental duplicate damage.
import {readFileSync} from 'node:fs';
const [before,after]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')));
let checks=0,failed=0;
function need(ok,msg){checks++;if(!ok){failed++;console.log('FAIL',msg);}}
const near=(x,y,e=1e-5)=>Math.abs(x-y)<=e;
for(const [id,B] of Object.entries(before.result)){
 const A=after.result[id];need(!!A,id+' missing');if(!A)continue;
 for(const [name,b] of Object.entries(B)){const a=A[name];need(!!a,id+' '+name+' missing');if(!a)continue;
  need(a.finite,id+' '+name+' nonfinite pose');
  need(a.accepted===b.accepted,id+' '+name+' acceptance changed');
  if(a.accepted&&b.accepted)need(near(a.max,b.max,.001),id+' '+name+' recovery changed');
  if(name==='whiff'){need(a.damage===0,id+' whiff damage');continue;}
  const first=x=>x.rows[0].hp-x.rows[1].hp;
  need(near(first(a),first(b)),id+' '+name+' immediate damage changed');
  if(id==='darksaber'){need(near(a.damage,b.damage,.001),id+' Darksaber E damage changed '+name);continue;}
  if(!['swing','evade','parry'].includes(name)){
   // One original contact; no new delayed hits, no damage for out-of-range/behind.
   need(a.hits.length<=1,id+' '+name+' duplicate E contact: '+JSON.stringify(a.hits));
   need(a.damage<=b.damage+.001,id+' '+name+' unexpected additional damage');
  }
  if(name==='guard'){
   need(a.rows[1].state===b.rows[1].state&&near(a.rows[1].posture,b.rows[1].posture),id+' immediate guard break changed');
   need(near(a.rows[1].st,b.rows[1].st,.001),id+' guard break opening duration changed');
  }
  if(name==='swing'){need(near(a.postEAtk,b.postEAtk,.001),id+' E interrupted saber flow');}
  if(name==='parry'){
   need(a.outcome===b.outcome,id+' actual incoming parry changed');
   if(a.outcome==='parried'&&a.accepted){need(a.reply,id+' earned reply not reflected');need(near(a.rows[1].riposte,b.rows[1].riposte,.001),id+' E consumed earned saber riposte');}
  } else need(!a.reply,id+' '+name+' unearned reply');
 }
 console.log(id,JSON.stringify(Object.fromEntries(Object.entries(A).map(([name,a])=>[name,[a.kind,a.damage,a.hits.length,a.reply,a.max]]))));
}
need(!before.errors.length&&!after.errors.length,'Game runtime errors');
console.log('Actual E matrix mechanical comparison:',{checks,failed,configs:Object.keys(after.result).length});if(failed)process.exitCode=1;
