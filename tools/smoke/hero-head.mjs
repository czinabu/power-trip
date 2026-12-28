// Tests the actual hero travel layer, including mirrored and differently
// turned rigs. No browser or scene-specific assets required.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { horizonTarget, headTravelOff, headTravelOn } from '../../src/player/anim/head-travel.js';

const V=THREE.Vector3, Q=THREE.Quaternion;
const vec=(h,x,y,z)=>new V(x,y,z).transformDirection(h.matrixWorld);
const horizontal = v=>v.clone().setY(0).normalize();
const axes=h=>{h.updateWorldMatrix(true,false); return [vec(h,0,0,1),vec(h,0,1,0)];};
const angularResidual=h=>{const [f,u]=axes(h);const right=new V(0,1,0).cross(f).normalize(),up=f.clone().cross(right);return Math.hypot(Math.asin(f.y),Math.atan2(u.dot(right),u.dot(up)));};
let checks=0;
for(const side of [-1,1])for(const yaw of [-2,-.4,0,.9,2.8])for(const lean of [-.25,-.1,.1,.25])for(const bank of [-.23,.23]){
  const world=new THREE.Group(), visually=new THREE.Group(), hips=new THREE.Group(), torso=new THREE.Group(), head=new THREE.Group();
  world.add(visually); visually.add(hips); hips.add(torso); torso.add(head);
  world.rotation.y=yaw; visually.scale.set(1.18*side,1.18,1.18); visually.rotation.set(lean,0,bank);
  hips.rotation.set(.08,.11,.07); torso.rotation.set(-.03,.12,-.04); head.rotation.set(.03,-.18,.06);
  const R={head}, raw=head.rotation.clone(), p={grounded:true,_gait:{w:1}}, scene={mode:'play'};
  const [initialF]=axes(head), initialError=angularResidual(head), target=new Q();
  assert(horizonTarget(head,target));
  head.quaternion.copy(target);
  const [levelF,levelUp]=axes(head);
  assert(Math.abs(levelF.y)<1e-6 && Math.abs(levelUp.y-1)<1e-6,'horizon target must be flat in WORLD space');
  assert(horizontal(levelF).angleTo(horizontal(initialF))<1e-6,'horizontal look must survive reflection');
  head.rotation.copy(raw);
  // Repeated frames must not accumulate rotation; exact authored state is restored.
  for(let i=0;i<60;i++){headTravelOff(R);headTravelOn(R,p,scene,1/60);}
  const err=angularResidual(head);
  assert(err<initialError*.48,'partial correction should reduce combined world pitch/roll');
  headTravelOff(R);
  assert(head.rotation.x===raw.x && head.rotation.y===raw.y && head.rotation.z===raw.z,'raw Euler not restored exactly');
  for(const active of ['flip','atkT','castT','gadget','acting','ride','palmT','flinchT','cover','fin','kneel','sit']){
    p[active]=1;headTravelOn(R,p,scene,1/60);assert(head.quaternion.angleTo(new Q().setFromEuler(raw))<1e-6,active+' should own the head');p[active]=0;
  }
  // A gun/guard pose is not re-leveled. It hands off the residual local neck
  // offset over a short beat, and restores the authored Euler every frame.
  for(const hz of [30,60]){
    for(let i=0;i<hz;i++){headTravelOff(R);headTravelOn(R,p,scene,1/hz);}
    const restQ=new Q().setFromEuler(raw);let previous=head.quaternion.angleTo(restQ);p.aiming=1;
    for(let i=0;i<hz*.5;i++){
      headTravelOff(R);headTravelOn(R,p,scene,1/hz);
      const a=head.quaternion.angleTo(restQ);assert(a<=previous+1e-6,'aim handoff is not monotonic');previous=a;
    }
    assert(previous<1e-4,'aim handoff kept an offset');
    headTravelOff(R);p.aiming=0;
  }
  checks++;
}
console.log('head travel: '+checks+' mirrored/unmirrored compounds, horizon/yaw, bounded compensation, exact reset, combat ownership pass');
