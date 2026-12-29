// Real input ownership/defense regression; compare baseline and candidate recorded by saber-flow-input.mjs.
import {readFileSync} from 'node:fs';
const [B,A]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')));
const need=(v,msg)=>{if(!v)throw Error(msg)};
for(const [form,data] of Object.entries(A)){
 const b=B[form],c=data.checks;
 for(const [name,v] of Object.entries(data.directions)){
  const r=v.applied;need(r&&r.ang===v.expected,form+' wrong actual angle '+name+': '+r?.ang+' expected '+v.expected);
  if(v.expected===null)need(r.id==='back'&&r.dir==='back',form+' missing rear strike');
  if(!name.startsWith('overlap'))need(r.frame===b.directions[name].applied.frame&&Math.abs(r.phase-b.directions[name].applied.phase)<1e-5,form+' ordinary timing changed '+name);
 }
 const q=c.diagonalQueue;need(q.swings.length>=2&&q.swings[1].start.ang===45,form+' accepted queued diagonal lost');
 if(c.fastRepress){
  const r=c.fastRepress;need(r.secondAccepted&&r.swings.length>=2&&r.swings[0].start.ang===0&&r.swings[1].start.ang===180,form+' rapid press direction lost');
  need(!r.swings[0].heavy&&r.swings[1].heavy,form+' rapid release/repress charged wrong press');
  need(c.queuedTapThenHold.swings[1]?.start.ang===0&&!c.queuedTapThenHold.swings[1]?.heavy,form+' later held click charged earlier queued tap');
  if(c.queuedHeldReleased.releasedBeforeLink)need(c.queuedHeldReleased.swings[1]?.heavy,form+' completed queued hold lost weight');
  const g=c.guardToCut;need(g.guardImmediate.block&&g.guardImmediate.parry>0&&g.guardImmediate.attack<=0,form+' guard did not immediately cancel attack');
  need(g.swings.some(s=>s.start.ang===180&&s.applied),form+' reply after guard release lost');
  const rpl=c.guardBufferedReply;need(rpl.swings.some(s=>s.start.riposte&&s.applied)&&rpl.end.block&&!rpl.end.guardBack,form+' accepted buffered reply did not finish/restore held guard');
  if(form==='djemso')need(rpl.swings.some(s=>s.start.stomp&&s.applied),form+' queued W reply did not preserve Forward Stomp');
  const actual=c.actualParryReply;need(actual.verdict==='parried'&&actual.earned&&actual.swings.some(s=>s.start.riposte&&s.applied)&&actual.restored,form+' actual parry failed to answer/restore guard');
  const fin=c.finalFollowup;need(fin.targetDead&&fin.actualNext?.ang===180,form+' final execution follow-up lost');
  const finEnd=fin.frames.find(f=>!f.fin&&f.attack&&!f.attack.fin&&f.attack.ang===180);
  need(finEnd&&fin.frames.slice(0,finEnd.f-1).some(f=>f.fin&&f.attack?.finLast&&f.attack.applied),form+' execution interrupted before final hit');
  const ev=c.evadeToCut;need(ev.evade.attack<=0&&(ev.evade.roll>0||ev.evade.dash>0),form+' evade did not cancel attack');
  need(ev.swings.some(s=>s.start.ang===135&&s.applied),form+' late attack out of evade lost');
 }
 console.log('PASS',form,Object.keys(data.directions).length,'directions; queued diagonal; detailed gates:',Object.keys(c).length);
}
console.log('REAL INPUT + DEFENSE GATE PASS');
