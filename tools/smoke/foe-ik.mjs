// POWER TRIP (testing only) - reconstruct world-space ankle targets from the
// actual NPC IK angles. Check ordinary and lateral placements and soft reach.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { solveEnemyLeg } from '../../src/enemies/leg-ik.js';
const a=.48,b=.36, xAxis=new THREE.Vector3(1,0,0);
const endpoint=(p,k,r)=>new THREE.Vector3(0,-b,0).applyAxisAngle(xAxis,k).add(new THREE.Vector3(0,-a,0)).applyEuler(new THREE.Euler(p,0,r));
let errs=[];
for(let x=-.32;x<=.32;x+=.04)for(let y=-.76;y<=-.45;y+=.05)for(let z=-.30;z<=.30;z+=.05){
  const reach=Math.hypot(x,y,z);if(reach>.81||reach<.2)continue;
  const pose=solveEnemyLeg(a,b,z,y,x);
  assert(pose.every(Number.isFinite));
  assert(Math.abs(pose[2])<=Math.asin(.6)+1e-8);
  errs.push(endpoint(...pose).distanceTo(new THREE.Vector3(x,y,z)));
}
errs.sort((x,y)=>x-y);
const p95=errs[Math.floor(errs.length*.95)];
assert(p95<.008,'excessive reachable ankle target error: '+p95);
assert(errs.at(-1)<.08,'extreme lateral posture escaped bounds');
for(let x=-.2;x<=.2;x+=.02){
  let prev=null;
  for(let d=.805;d<=.95;d+=.001){
    const pose=solveEnemyLeg(a,b,0,-Math.sqrt(d*d-x*x),x), p=endpoint(...pose);
    assert(p.length()<=a+b+1e-6);
    if(prev)assert(Math.max(...pose.map((v,j)=>Math.abs(v-prev[j])))<.06,'knee/hip snap near full extension');
    prev=pose;
  }
}
console.log('NPC leg IK: '+errs.length+' reachable placements, p95 '+(p95*1000).toFixed(2)+' mm; soft extension and roll bounds pass');
