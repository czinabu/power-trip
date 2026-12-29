// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
import assert from 'node:assert/strict';
import {assignSupportAngles,wrapBearing,supportHeading,waitScore,PACK} from '../../src/enemies/group-pressure.js';
const d=x=>x*Math.PI/180,gap=(a,b)=>Math.abs(wrapBearing(a-b));
const support=[{e:'b',b:d(-10)},{e:'c',b:d(12)},{e:'d',b:d(18)}];
const run=(reachable=()=>true,prior)=>assignSupportAngles({lead:0,anchors:[0],support,reachable,prior});
const plan=run();assert.equal(plan.size,3);for(const [e,a]of plan){assert.ok(gap(a,0)>=PACK.spread*.7);for(const [f,b]of plan)if(e!==f)assert.ok(gap(a,b)>=PACK.spread*.7);}
const blocked=run((_,a)=>a>0);assert.ok([...blocked.values()].every(a=>a>0));assert.equal(run(()=>false).size,0);
const again=run(()=>true,e=>plan.get(e));assert.deepEqual([...again],[...plan]);
assert.ok(supportHeading({angle:d(60),current:0,time:0})>0);assert.ok(supportHeading({angle:d(-60),current:0,time:0})<0);
assert.ok(Math.abs(supportHeading({angle:Math.PI-.02,current:-Math.PI+.02,time:0}))<.2);
assert.ok(waitScore(4.9,9,3)<waitScore(4.7,0,3));
assert.ok(waitScore(6.3,7,3)<waitScore(3.0,0,3),'a reachable waiting flank must eventually beat the same nearby former holder');
assert.ok(waitScore(7.5,99,3)>waitScore(3.0,0,3),'do not favor a distant or blocked candidate');assert.equal(waitScore(10,99,3),10);assert.ok(waitScore(5,999,3)>=5-PACK.waitCap);
console.log('Group pressure: reachable separated slots, wall fallback, stable roles, wrapped steering and bounded fairness passed.');
