// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Pure scheduler contract for remote occupancy in the full seven-wing layout.
// Uses a synthetic ownership adapter; this is NOT a WebRTC or physical-room test.
// Actual real two-player coverage belongs in the browser co-op smoke suites.
import assert from 'node:assert/strict';
import { TEMPLE_LAYOUT as layout, TEMPLE_PASSAGES as passages } from '../src/data/temple-layout.js';
import { createTempleSession } from '../src/world/temple-session.js';
let checks=0, clock=0, acquisitions=0;
const ok=(flag,what)=>{assert.ok(flag,what);checks++;};
const eq=(actual,expected,what)=>{assert.equal(actual,expected,what);checks++;};
const names=Object.keys(layout);
const states=Object.fromEntries(names.map(w=>[w,w==='hall'?'ready':'cold']));
const adapter={
  status:w=>states[w], acquire:w=>{states[w]='building';},
  step:w=>{clock++;acquisitions++;states[w]='ready';return 'ready';},
  gate:()=>true, release:w=>{states[w]='cold';}, cancel:w=>{states[w]='cold';}
};
const s=createTempleSession({layout,passages,active:'hall',adapter,maxDetailed:2,budgetMs:3,now:()=>clock});
const pos={...layout.hall,y:0};
const peer=room=>({room,x:layout[room].x,z:layout[room].z});
const tick=peers=>{for(let i=0;i<7;i++)s.tick({pos,peers}); return s.stats();};
for(const w of names.filter(x=>x!=='hall')){
  const r=tick([peer(w)]);
  ok(r.plan.protected.includes(w),'remote occupancy protected '+w);
  ok(r.resident.includes(w),'remote room detail acquired '+w);
  ok(r.open.includes(w),'remote readiness gate open '+w);
  ok(r.resident.includes('hall'),'local room remains ready');
  eq(r.resident.length,2,'only local and one remote room detailed');
}
for(const p of passages){
  const m=(p.lo+p.hi)/2,q={room:p.a,x:p.axis==='x'?m:p.along,z:p.axis==='x'?p.along:m};
  const r=tick([q]);
  ok(r.plan.protected.includes(p.a)&&r.plan.protected.includes(p.b),'both endpoints protected while a peer is inside '+p.a+' / '+p.b);
  ok(r.resident.includes(p.a)&&r.resident.includes(p.b),'both endpoint details present');
}
const all=tick(['archives','council','forge'].map(peer));
eq(all.resident.length,4,'local plus three occupied remote rooms');
eq(all.plan.overBudget,2,'report protected budget debt instead of evicting peer');
eq(all.plan.protected.length,4,'all four distinct rooms protected');
const bye=tick([]);
ok(bye.resident.length===1&&bye.resident[0]==='hall','remote-only rooms released after peers disappear');
console.log('Full Temple remote-residency contract:',checks,'checks passed;',acquisitions,'synthetic adapter acquisitions (no network claim)');
