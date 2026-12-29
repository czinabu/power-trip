// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* The saber stays in its guard while the Jedi's free melee answers. A single
   clock drives chamber, extension and recoil. Only the visible pose is changed:
   forceKick/landKick own the original immediate contact, cooldown and movement.
   Hands stay on their actual grip, including a staff or two blades. */
import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player, isGunner } from '../../state.js';
import { FORM_OF } from '../../data/poses.js';
import { saberPose } from './saber.js';

// Form carriage: normalized extension time; kick reach, torso turn, lean, roll and hip dip.
// A small, low defensive Soresu strike and a braced Djem So drive are not the same pose.
const STYLE = {
  shiicho: [.23,1,.08,.16,.035,.035],
  makashi: [.21,.85,.08,.12,.025,.025],
  soresu:  [.23,.78,.035,.10,.025,.04],
  ataru:   [.19,1,.11,.18,.04,.05],
  niman:   [.22,.95,.13,.13,.05,.035],
  djemso:  [.25,1.06,.19,.18,.07,.06],
  shien:   [.20,.88,.14,.11,.07,.035],
  juyo:    [.19,1.02,.20,.15,.09,.055],
  vaapad:  [.20,.88,.12,.09,.035,.025],
  staff:   [.23,.92,.07,.13,.02,.035],
  jarkai:  [.21,.84,.07,.09,.03,.025],
};
const KINDS = new Set(['front','knee','side','round','punch','elbow']);
const HAND = new Set(['punch','elbow']);
const smooth = t => { t=clamp(t,0,1); return t*t*(3-2*t); };
const mix = (a,b,t) => a+(b-a)*t;
const _memo = new WeakMap();
// An overlay goes off before the next frame's damped pose reads the rig.
export function litMeleeReset(R){
  const m=_memo.get(R); if(!m)return;
  for(const [o,k,a] of m)o[k]-=a;
  _memo.delete(R);
}
function offset(R,o,k,a){
  if(Math.abs(a)<1e-6)return;
  o[k]+=a;
  let m=_memo.get(R); if(!m)_memo.set(R,m=[]);
  m.push([o,k,a]);
}

function handFree(){
  const p=player, root=p.saberBladeRoot;
  return !p.stowed && !p.mainAway && !p.offSaber?.node?.visible && !root?.userData?.staff &&
    !root?.userData?.dual && saberPose.two*saberPose.reach<.08 &&
    !(p.atkT>0||p.fin||p.blockHeld||p.deflectAnim||p.castT>0||p.judgeT>0||p.mendT>0||p.flip);
}
export function stepLitMelee(){
  const p=player; p._litMelee=null; p._litPunch=false;
  if(isGunner()||p.holstered||!(p.kickT>0)){p._litMeleeCue=null;return;}
  let C=p._litMeleeCue;
  if(!C||p.kickT>C.left+1e-5||p.kickKind!==C.cue){
    const form=FORM_OF[G.stance]||'niman';
    let kind=KINDS.has(p.kickKind)?p.kickKind:'front';
    if(HAND.has(kind)&&!handFree())kind='knee';
    C=p._litMeleeCue={kind,cue:p.kickKind,side:p.kickSide<0?-1:1,P:STYLE[form]||STYLE.niman};
  }
  C.left=p.kickT;
  if(p.flip||p.slamming||p.hang||p.mantle||p.airCut)return;
  const {kind,side,P}=C;
  // A new guard, attack or cast may take the arm away immediately; do not
  // morph a single press into another kind of melee during its recovery.
  const bladeOwns=p.atkT>0||p.fin||p.saberLock||p.deflectAnim||p.blockHeld||p.castT>0;
  const u=clamp(1-p.kickT/(p.kickMax||.4),0,1);
  const hit=P[0]+.09, load=hit*.48, carry=hit+.07, fold=.58, end=.94;
  // In the old sine kick the maximum leg extension came halfway through a
  // hit that had already happened. This still peaks before the old halfway point, without a two-frame
  // snap into an exaggerated chamber.
  let seg,t,weight;
  if(u<load){seg=0;t=smooth(u/load);weight=t;}
  else if(u<hit){seg=1;t=smooth((u-load)/(hit-load));weight=1;}
  else if(u<carry){seg=2;t=smooth((u-hit)/(carry-hit));weight=1;}
  else if(u<fold){seg=3;t=smooth((u-carry)/(fold-carry));weight=1;}
  else {seg=4;t=smooth((u-fold)/(end-fold));weight=1-t;}
  p._litMelee={kind,side,u,seg,t,weight,P,bladeOwns,reply:!!p.kickReply};
}
export function litMeleeHips(R){
  const M=player._litMelee;
  if(!M||M.bladeOwns||!player.grounded)return;
  const dip=M.P[5]*M.weight*(M.reply?1.08:1), shift=HAND.has(M.kind)?-.015: -.04*M.side;
  // The foot solver runs AFTER this shift; the supporting ankle is not hard
  // set or dragged through the root.
  offset(R,R.hips.position,'y',-dip);
  offset(R,R.hips.position,'x',shift*M.weight);
}
// Chamber, extension, carry and fold. The supporting leg is always the
// existing footing/gait IK; recovery returns to that exact live base pose.
const LEG = {
  front: [[-1.05,1.35,.09,.25],[-1.48,.12,.10,.10],[-1.38,.24,.10,.10],[-.9,1.16,.09,.30]],
  knee:  [[-.82,1.30,.07,.22],[-1.19,1.42,.12,.12],[-1.10,1.35,.12,.18],[-.78,1.14,.09,.25]],
  side:  [[-.89,1.28,.30,.22],[-1.09,.20,.64,.12],[-1.02,.32,.54,.18],[-.78,1.16,.29,.23]],
  // A rounder forward strike: knee chambers outward and the shin cuts
  // across the forward line, not sideways into an empty part of the cone.
  round: [[-.88,1.48,.49,.25],[-1.36,.32,.17,.04],[-1.19,.46,.12,.12],[-.76,1.28,.38,.28]],
};
export function litMeleeLegs(R){
  const M=player._litMelee;
  if(!M||HAND.has(M.kind))return;
  const L=M.side<0?R.legL:R.legR, K=LEG[M.kind]||LEG.front;
  const b=[L.hip.rotation.x,L.knee.rotation.x,L.hip.rotation.z,L.ank.rotation.x];
  const key=j=>{const a=K[j],s=M.P[1];return [a[0]*s,a[1],a[2]*M.side,a[3]];};
  let a,z;
  if(M.seg===0){a=b;z=key(0);}
  else if(M.seg===1){a=key(0);z=key(1);}
  else if(M.seg===2){a=key(1);z=key(2);}
  else if(M.seg===3){a=key(2);z=key(3);}
  else {a=key(3);z=b;}
  const v=a.map((x,i)=>mix(x,z[i],M.t));
  L.hip.rotation.x=v[0]; L.knee.rotation.x=v[1];
  L.hip.rotation.z=v[2]; L.ank.rotation.x=v[3];
}
// Free left fist, expressed in chest space and taken through the established
// arm/body clearance solver, never by detaching the main saber or an off hilt.
const _hand0=new THREE.Vector3(), _pole0=new THREE.Vector3(), _target=new THREE.Vector3(), _target2=new THREE.Vector3();
const _pole=new THREE.Vector3(-.68,-.82,.08).normalize();
const ARM = {
  punch: [[-.48,.24,.26],[-.27,.25,.55],[-.30,.23,.49],[-.45,.3,.24]],
  elbow: [[-.48,.32,.23],[-.27,.29,.32],[-.31,.26,.31],[-.45,.28,.23]],
};
export function litMeleeOff(held){
  const M=player._litMelee;
  if(!M||!HAND.has(M.kind)||M.bladeOwns||!handFree()||held.off||held.root?.userData?.staff)return false;
  const K=ARM[M.kind], w=M.weight;
  if(w<=1e-4)return false;
  _hand0.copy(saberPose.off); _pole0.copy(saberPose.offPole);
  if(M.seg===0) _target.fromArray(K[0]);
  else if(M.seg===4) _target.fromArray(K[3]);
  else {const i=M.seg-1; _target.fromArray(K[i]).lerp(_target2.fromArray(K[i+1]),M.t);}
  saberPose.off.lerp(_target,w); saberPose.offPole.lerp(_pole,w*.55).normalize();
  player._litPunch=true; return true;
}
export function litMeleeOffReset(on){
  if(on){saberPose.off.copy(_hand0);saberPose.offPole.copy(_pole0);}
}
export function litMeleeTrunk(R){
  const M=player._litMelee;
  if(!M||M.bladeOwns)return;
  const P=M.P, W=M.weight*(M.reply?1.08:1), hand=HAND.has(M.kind);
  const turn=(hand?-.9: M.kind==='round'?1.35*M.side:M.kind==='side'?M.side: .55*M.side)*P[2]*W;
  const lean=(hand?.85:M.kind==='knee'?-.43: M.kind==='round'?-.55:-1)*P[3]*W;
  const roll=(hand?.5:-M.side)*P[4]*W;
  offset(R,R.torso.rotation,'y',turn);
  offset(R,R.torso.rotation,'x',lean);
  offset(R,R.torso.rotation,'z',roll);
  offset(R,R.head.rotation,'y',-.75*turn);
  offset(R,R.head.rotation,'x',-.6*lean);
  offset(R,R.head.rotation,'z',-.5*roll);
}
