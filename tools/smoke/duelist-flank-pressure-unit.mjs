// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
import assert from 'node:assert/strict';
import {choosePressureStep,pressureFacing,threatSpread,FLANK_DEFENSE as F} from '../../src/enemies/duel-pressure.js';
const p={x:0,z:0}, hero={x:0,z:2.6},base={p,hero,range:3,room:()=>true,clear:()=>true};
for(const ally of [{x:2,z:0},{x:-2,z:0},{x:0,z:-2},{x:2,z:-1}]){
 const x=choosePressureStep({...base,ally});assert(x,'genuine flank has no response');
 const q={x:x.x*F.space,z:x.z*F.space};
 assert(threatSpread(q,hero,ally)<threatSpread(p,hero,ally)-.075);
 assert(Math.hypot(q.x-hero.x,q.z-hero.z)<=4.1);
 assert(Math.hypot(q.x-ally.x,q.z-ally.z)>=1.55);
 assert(Math.abs(pressureFacing(p,hero,ally))<=F.yaw+.001);
}
assert(!choosePressureStep({...base,ally:{x:0,z:2}}),'same-side opponents not a flank');
assert(!choosePressureStep({...base,ally:{x:5,z:0}}),'distant second blade reacted to');
assert(!choosePressureStep({...base,ally:{x:2,z:0},room:()=>false}),'retreated into a wall');
assert(!choosePressureStep({...base,ally:{x:2,z:0},clear:()=>false}),'retreated across blocked path');
const step=choosePressureStep({...base,ally:{x:2,z:0},room:q=>q.x<-.1});
assert(step&&step.x<0,'failed to use open side');
assert(!choosePressureStep({...base,hero:{x:0,z:4},ally:{x:2,z:0}}),'retreated beyond engagement');
console.log('Duel flank defense: 4 actual flank geometries, range, facing bound, same-side, wall and path safety passed.');
