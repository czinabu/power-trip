// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
import assert from 'node:assert/strict';
import {planPadawanJump,jumpPoint,arcClear,landingAt,levelWalk,supportedStep} from '../../src/allies/padawan-jump.js';
const box=(x,z,hx,hz,h,extra={})=>({x,z,hx,hz,h,box:true,...extra});
const world=(solids=[],pit=null,closed=new Set())=>({solids,pit,closed,radius:.57,height:2.1,halfX:30,halfZ:30,ground:(x,z,y)=>Math.max(0,...solids.filter(c=>c.h<=y&&Math.abs(x-c.x)<=c.hx&&Math.abs(z-c.z)<=c.hz).map(c=>c.h))});
const start={x:0,y:0,z:-3.5},owner={x:0,y:2.3,z:2.3},shelf=box(0,2,3.8,2.6,2.3),w=world([shelf]);
const jump=planPadawanJump(start,owner,{x:-2,z:2.2},w);assert.ok(jump,'reachable supported shelf');assert.ok(arcClear(jump,w));assert.ok(Math.max(...Array.from({length:101},(_,i)=>jumpPoint(jump,i/100).y))>2.3);assert.equal(jumpPoint(jump,1).y,2.3);
assert.equal(planPadawanJump(start,{x:0,y:0,z:2},null,world()),null,'flat ground must walk');
assert.equal(planPadawanJump(start,{...owner,y:6},null,world([box(0,2,4,3,6)])),null,'too high');
assert.equal(planPadawanJump(start,owner,null,world([box(0,2,0.7,0.7,2.3)])),null,'no room beside hero');
assert.equal(planPadawanJump(start,owner,null,world([shelf,box(0,-1,10,.5,2.7,{live:true})])),null,'closed mission gate stays closed');
assert.equal(planPadawanJump(start,owner,null,world([shelf,box(0,0,9,8,4.2,{y0:2.4})])),null,'head clearance');
assert.ok(planPadawanJump({x:0,y:2.3,z:1.6},{x:0,y:0,z:-4.8},null,w),'safe descent');
assert.ok(planPadawanJump({x:0,y:0,z:-3.3},{x:0,y:0,z:3.8},null,world([],{x:0,z:0,r:2})), 'short gap');
assert.equal(landingAt(0,0,.3,world([],{x:0,z:0,r:2})),null,'no landing in pit');
assert.ok(levelWalk({x:0,y:2.3,z:2.2},{x:1.4,z:2.2},w));assert.ok(!levelWalk({x:0,y:2.3,z:2.2},{x:5,z:2.2},w));
assert.ok(supportedStep({x:0,y:.5,z:0},{x:1,y:0,z:0},world()),'normal half-meter step down');
assert.ok(!supportedStep({x:0,y:2.3,z:0},{x:1,y:0,z:0},world()),'no ground snap off a tall shelf');
assert.ok(!supportedStep({x:0,y:0,z:-3},{x:0,y:0,z:-1.8},world([],{x:0,z:0,r:2})),'no walk into pit');
console.log('Tavi jump geometry: safe ascent/descent, short gap, flat walk, high/no landing, gate, ceiling and elevated follow passed.');
// Old action, guard, shot and epoch positions remain intact; the guest reads
// a purely visual airborne flag/velocity from the optional wire tail.
const {heroAllyWire,acceptHeroVisualWire}=await import('../../src/allies/hero-ally-visual.js');
const H={act:[17,3,0],S:{state:{blockHeld:false}},shotSeq:0,fireT:0,visualEpoch:12,traverse:{air:true,vy:3.21}};
const wire=heroAllyWire({hb:H});assert.deepEqual(wire.slice(0,7),[17,3,0,0,0,0,12]);assert.deepEqual(wire.slice(7),[1,321]);
assert.ok(acceptHeroVisualWire({},wire));H.traverse=null;assert.deepEqual(heroAllyWire({hb:H}).slice(7),[0,0]);
console.log('Tavi airborne snapshot tail and backward-compatible action fields passed.');
