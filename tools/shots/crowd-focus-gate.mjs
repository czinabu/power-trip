// POWER TRIP: verify paired actual crowd-focus.mjs results, without rerunning the game.
// node tools/shots/crowd-focus-gate.mjs <baseline.json> <candidate.json>
import {readFileSync} from 'node:fs';
const [before,after]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')));
const need=(ok,why)=>{if(!ok)throw Error(why)},near=(a,b)=>Math.abs(a-b)<.001;
const gold=x=>x.events.filter(e=>near(e.radius,4.2)&&e.color===0xffe27a),large=x=>x.events.filter(e=>e.radius>=4);
const contactCount=x=>x.swings.reduce((n,s)=>n+s.contacts.length,0);
const timeline=x=>x.swings.map(s=>[s.step,s.heavy,s.fin,s.dir,s.applied]);
const expected={'niman-light':1,'niman-chain':4,'niman-build':4,'djem-chain':4,'niman-heavy':1};
for(const [name,n] of Object.entries(expected)){
 const a=before[name],b=after[name];
 need(b.swings.length===n&&b.swings.every(s=>s.applied),'No actual completed attacks: '+name);
 need(JSON.stringify(timeline(a))===JSON.stringify(timeline(b)),'Combo sequence changed: '+name);
 need(!large(b).length,'Automatic large ground ring remains: '+name);
 need(b.targets.every(t=>t.contact||near(t.damage,0)&&near(t.move,0)),'Untouched target damaged/moved: '+name);
 need(contactCount(b)>=contactCount(a),'Direct contact count fell: '+name);
 if(name.startsWith('niman')){
   need(gold(a).length>0&&a.targets.some(t=>!t.contact&&t.damage>0),'Baseline did not actually reproduce radial hit: '+name);
   need(b.swings.some(s=>s.tiers.includes(3))&&near(b.dmgMul,1.3)&&near(b.regenMul,2),'Unleashed rewards missing: '+name);
 }
 if(name==='niman-light'||name==='niman-heavy'){
   const radial=a.targets.find(t=>!t.contact&&t.damage>0).damage;
   need(b.targets.every(t=>!t.contact||near(t.damage,a.targets[t.i].damage-radial)),'Direct blade damage changed beyond removed radial damage: '+name);
 }
 if(name==='djem-chain'){
   need(large(a).some(e=>near(e.radius,5.5))&&large(a).some(e=>near(e.radius,8)),'Djem So baseline did not reproduce combo rings');
   need(b.targets.every(t=>near(t.damage,a.targets[t.i].damage)),'Djem So direct contact damage changed');
 }
 console.log('PASS',name,'swings',n,'rings',large(a).length,'->',large(b).length,'blade contacts',contactCount(a),'->',contactCount(b));
}
for(const name of ['djem-finisher','repulse']){
 const a=before[name],b=after[name];
 need(large(b).length>=2&&JSON.stringify(large(a).map(e=>[e.radius,e.color]))===JSON.stringify(large(b).map(e=>[e.radius,e.color])),'Intentional ring effect changed: '+name);
 need(b.targets.every(t=>near(t.damage,a.targets[t.i].damage)),'Intentional damage changed: '+name);
 if(name==='djem-finisher')need(b.swings.some(s=>s.fin&&s.applied)&&b.targets[0].damage>0,'No committed actual finisher');
 else need(b.targets.every(t=>t.damage>0&&t.move>5),'Repulse did not move crowd');
 console.log('PASS',name,'intentional rings',large(b).length,'damage unchanged');
}
console.log('Crowd Focus regression: PASS');

