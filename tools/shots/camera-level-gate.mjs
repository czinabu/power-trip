
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [a,b]=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert(a&&b,'both builds required');
const near=(x,y,t,msg)=>assert(Math.abs(x-y)<=t,msg+': '+x+' vs '+y);
const vec=(x,y,t,msg)=>{assert.equal(x.length,y.length,msg);for(let i=0;i<x.length;i++)near(x[i],y[i],t,msg)};
if(a.cases.length){
 assert.equal(a.cases.length,b.cases.length);
 for(let i=0;i<a.cases.length;i++){
  const u=a.cases[i],v=b.cases[i];assert.deepEqual([u.type,u.d,u.y],[v.type,v.d,v.y]);near(u.scale,v.scale,1e-9,'matched scale');
  for(const q of [u.aimed,v.aimed]){assert(q.target&&q.band==='mid'&&q.inAim,'actual upper-body target and cone');
   near(q.point[1],q.desired,.05,'same aimed height');assert(q.hudError<.2,'HUD tracks projected world target');assert(q.rayCollinearity<1e-8,'real ray');}
  if(u.d<=3&&['grunt','acolyte'].includes(u.type)&&u.y===0){assert(v.aimed.viewPitchDeg<=u.aimed.viewPitchDeg-9,'substantial shallower camera');assert(v.neutral.target&&v.neutral.band==='mid','neutral torso acquisition');}
 }
 for(const [k,band] of [['low','low'],['high','high']])for(const q of [a[k],b[k]]){assert(q.target&&q.band===band,'actual '+k+' selection');assert(q.inAim&&q.hudError<.2&&q.rayCollinearity<1e-8);}
 assert(a.floor.floor&&b.floor.floor,'floor still intercepts actual ray');near(a.floor.point[1],0,.01,'old floor height');near(b.floor.point[1],0,.01,'new floor height');
 assert(a.wall.floor&&b.wall.floor&&!a.wall.target&&!b.wall.target,'wall intercepts reticle ray');
 vec(a.wall.camera,b.wall.camera,1e-6,'fixed-pitch camera does not change');
 vec(a.boom.camera,b.boom.camera,1e-6,'fixed-pitch camera matched (fixture does not prove prop clipping)');
 assert(a.lock.target&&b.lock.target,'actual lock branch keeps target');vec(a.lock.point,b.lock.point,1e-6,'lock aims to same point');
 // Head bob is animated; tolerate sub-millimetre origin/point differences, but demand identical ray direction.
 vec(a.sky.point,b.sky.point,1e-3,'deliberate upward ray unchanged');vec(a.sky.o,b.sky.o,1e-3,'eye restored at high pitch');vec(a.sky.d,b.sky.d,1e-6,'same manual ray direction');
 assert.deepEqual(a.mouse,b.mouse,'mouse movement unchanged');
 console.log('CORE PASS: matched torso, head and leg targets; actual floor/wall reticle ray, lock and mouse preserved. Tall-head case is not a pass if either missed: ',a.tallHigh.target,b.tallHigh.target);
}
if(a.controls.length){
 assert.equal(a.controls.length,b.controls.length);
 for(let i=0;i<a.controls.length;i++){
  const u=a.controls[i],v=b.controls[i];assert.deepEqual([u.hero,u.weapon,u.actual],[v.hero,v.weapon,v.actual]);
  for(const k of ['camera','o','d','point'])vec(u.actualAim[k],v.actualAim[k],1e-4,'unchanged '+u.weapon+' '+k);
  for(const k of ['target','floor','band'])assert.equal(u.actualAim[k],v.actualAim[k],'unchanged '+u.weapon+' '+k);
 }
 console.log('NON-JEDI CONTROL PASS: paired Darksaber and ranged camera and ray unchanged');
}
