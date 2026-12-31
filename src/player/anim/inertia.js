// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* POSE INERTIA — no move starts with a snap. The pose code (player/animation.js) works out where every joint should be
   each frame, and when the hero changes what he is doing (lands, stops a sprint, starts a cut, comes out of a dash, raises
   a gun) some joints used to be somewhere else entirely one frame later. Here, last of all, each joint that jumped keeps
   going from where it was and closes on its new pose over a beat (INERTIA.time), easing in and out, so one move flows
   into the next. A joint that didn't jump isn't touched, so a cut in flight, the aim and the stride are exactly the
   pose code's own.

   The pose code damps its joints from where they stood last frame, so it has to be handed back its own values: `inertiaReset`
   (first thing in animatePlayer) puts every joint back as the pose left it, and `inertiaApply` (last) lays the blend on
   top, as anim/handoff.js does for a hilt changing hands. The blade's sweep for hits (jedi/bladehit.js) runs inside the
   pose, on the pose's own joints, so what a cut hits and when is unchanged. */

import * as THREE from 'three';
import { G, player, isGunner } from '../../state.js';
import { saberPose } from './saber.js';
import { armCost } from './ik.js';
import { girdleRest } from './girdle.js';
import { STAFF, saberFistAt } from '../model/weapons.js';
import { planted, replant, noteFeet } from './jedi-feet.js';
import { ANK, anklesOf, anklesTo, bootsUp } from './gait.js';

export const INERTIA = {
  time: 0.16,        // s for a joint to close on its new pose after a change of move
  swingTime: 0.08,   // ...into a cut or a strike: quicker, the button still answers at once
  landTime: 0.18,    // ...onto the ground out of the air
  min: 0.07,         // rad: a joint that jumped less than this at a change of move is left alone (the pose already blends it)
  minPos: 0.025,     // m: the same for the body's own shift (hips, the flip pivot)
  teleport: 0.75,    // rad in one frame with no change of move: still a snap, blended the same way
  jerk: 0.26,        // ...a joint of a gunner's, or of anyone's trunk: a much smaller jump already reads as one (a blade arm's catch is meant to snap, and the legs' feet are pinned to the floor)
  jerkTime: 0.1,     // s it is blended over
  most: 2.5,         // rad: further than this is a turn right round, not a pose change: it snaps as before…
  mostArm: 3.2,      // …except an arm joint, which never turns right round in a frame for real: a shoulder, elbow or wrist that
                     // does (an arm straightening as a hand lets go of the hilt, its elbow coming down the other side) is blended
  footDrift: 0.025,   // m: maximum extra contact displacement from the visual blend after the planted-foot solver
  dropMost: 0.6,     // the least of a saber arm's blend kept from one frame to the next where the body is in its way
  mostPos: 0.6,      // m
};

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const ID = new THREE.Quaternion(), STROKE = 2.5;

// the joints that carry the pose (model/rig.js); vis is the flip pivot under the body's yaw
function jointsOf(R, vis){
  const J = [vis, R.hips, R.torso, R.chest, R.head];
  for (const a of [R.armL, R.armR]) if (a) J.push(a.sh, a.el, a.wr);
  for (const l of [R.legL, R.legR]) if (l) J.push(l.hip, l.knee, l.ank);
  return J.filter(Boolean);
}
function build(R, vis){
  const arms = new Set([R.armL, R.armR].filter(Boolean).flatMap(a => [a.sh, a.el, a.wr]));
  const legs = new Set([R.legL, R.legR].filter(Boolean).flatMap(l => [l.hip, l.knee, l.ank]));
  const lower = new Set([vis, R.hips, ...[R.legL, R.legR].filter(Boolean).flatMap(l => [l.hip, l.knee, l.ank])]);
  const hinges = new Map([[R.armL && R.armL.el, -1], [R.armR && R.armR.el, -1], [R.legL && R.legL.knee, 1], [R.legR && R.legR.knee, 1]]);   // elbows fold one way, knees the other
  return { rig: R, key: '', dt: 0, tracks: jointsOf(R, vis).map(node => ({
    node, lower: lower.has(node), leg: legs.has(node), hinge: hinges.get(node) || 0, pos: node === vis || node === R.hips, arm: arms.has(node), trunk: node === R.torso || node === R.chest || node === R.head, most: arms.has(node) ? INERTIA.mostArm : INERTIA.most,
    raw: new THREE.Euler(), rawP: new THREE.Vector3(), has: false,          // the pose's own values, handed back next frame
    out: new THREE.Quaternion(), outP: new THREE.Vector3(),                  // what was shown
    prev: new THREE.Quaternion(), prevP: new THREE.Vector3(), seen: 0,       // ...and the frame before (to carry its motion on)
    rawQ: new THREE.Quaternion(), rawStep: 0,                                // the pose last frame, and how far it moved to get there
    axis: new THREE.Vector3(1, 0, 0), ang: 0, vel: 0, w: 0,                  // the offset still to close: a turn about `axis`
    off: new THREE.Vector3(), offV: new THREE.Vector3(), wp: 0,              // ...and a shift
    lag: node === vis ? [0, 0, 0, 0, 0, 0, 0, 0, 0] : null,                           // (how far a dash shows him behind where he is, this frame and the two before: anim/dash-weight.js. That is its own, and no jump)
  })) };
}
const stateOf = () => { const R = player.rig; let S = player._inertia; if (!S || S.rig !== R) S = player._inertia = build(R, player.vis); return S; };

/* what the hero is doing, as far as his pose goes: a change in any of these is a change of move. (The catches and the
   recoil of a shot are left out on purpose: they are meant to snap.) */
function moveKey(){
  const p = player, sw = p.atkT > 0 && p.swing;
  return [G.hero, p.weapon, isGunner() ? '' : G.stance, p.grounded ? 1 : 0, p.flip ? p.flip.kind || 'f' : 0, p.slamming ? 1 : 0,
    sw ? sw.at : 0, p.blockHeld ? 1 : 0, p.sprinting ? 1 : 0, p.slideT > 0 ? 1 : 0, p.mantle ? 1 : 0, p.hang ? 1 : 0, p.wallRun ? 1 : 0,
    p.cover ? 1 : 0, p.holstered ? 1 : 0, p.stowed ? 1 : 0, p.zoom ? 1 : 0, p.flinchT > 0 ? 1 : 0, p.landStagT > 0 ? 1 : 0,
    p.castT > 0 ? 1 : 0, p.kickT > 0 ? 1 : 0, p.palmT > 0 ? 1 : 0, p.judgeT > 0 ? 1 : 0, p.darkT > 0 ? 1 : 0, p.clinch ? 1 : 0,
    p.downed ? 1 : 0, p.fin ? 1 : 0, p.saberLock ? 1 : 0, p.airCut ? 1 : 0, p.dashT > 0 ? 1 : 0, p.hovering ? 1 : 0, (p.gliding ? 1 : 0) + (p._stage ? p._stage.kind : ''),   // (a stage of the form's own: anim/stages.js)
    isGunner() && p.meleeT > 0 ? p.meleeKind || 'm' : 0, p.beskarPose > 0 ? 1 : 0, isGunner() && (p.aiming > 0 || p.firing) ? 1 : 0].join('|');
}
// how long this change takes to blend: a strike answers quickest, a landing takes its time
function blendTime(was, now){
  const a = was.split('|'), b = now.split('|');
  if (a[6] !== b[6] && b[6] !== '0') return INERTIA.swingTime;                    // a cut starts
  if (a[19] !== b[19] || a[20] !== b[20] || a[21] !== b[21]) return INERTIA.swingTime;   // a cast, a kick, a palm strike
  if (a[32] !== b[32] || a[33] !== b[33] || a[34] !== b[34]) return INERTIA.swingTime;   // a gunner's blow, his parry, the gun coming up
  if (a[3] === '0' && b[3] === '1') return INERTIA.landTime;                      // touchdown
  return INERTIA.time;
}

// before the pose: every joint back as the pose left it (unless something else has moved it since: a cutscene, a team-up)
export function inertiaReset(){
  const S = player._inertia;
  if (!S || S.rig !== player.rig) return;
  S.flip = player.flip;
  for (const t of S.tracks){
    if (!t.has) continue;
    t.has = false;
    const n = t.node;
    if (Math.abs(n.quaternion.dot(t.out)) > 0.999999) n.rotation.copy(t.raw);
    if (t.pos && n.position.distanceToSquared(t.outP) < 1e-10) n.position.copy(t.rawP);
  }
}

// every arm and trunk joint as it was last SHOWN, whatever blend it was in: a thrown blow starts from there (anim/blows.js)
export function inertiaShown(){
  const S = player._inertia;
  if (!S || S.rig !== player.rig) return;
  for (const t of S.tracks) if ((t.arm || t.trunk) && t.seen >= 2){ t.node.quaternion.copy(t.out); t.ang = t.vel = 0; }
}

// an arm posed again after the blend is what was shown of it
export function inertiaNote(arm){
  const S = player._inertia;
  if (S && S.rig === player.rig) for (const t of S.tracks) if (t.has && (t.node === arm.sh || t.node === arm.el || t.node === arm.wr)) t.out.copy(t.node.quaternion);
}

// drop every blend in flight (a cutscene's cut, a new life, a hero swap): the next frame is the pose's own
export function inertiaClear(){
  const S = player._inertia;
  if (!S) return;
  for (const t of S.tracks){ t.ang = t.vel = 0; t.off.set(0, 0, 0); t.offV.set(0, 0, 0); t.seen = 0; }
  S.key = '';
}

const ankles = [new THREE.Vector3(), new THREE.Vector3()];
/* OUT OF A DASH INTO THE STRIDE the boots go from where they were last seen onto the stride's own, the gap closing over a beat: a boot
   still in the air as the move ended would otherwise be across the body one frame later */
const _gap = [new THREE.Vector3(), new THREE.Vector3()], GAP = { w: 30, most: 1.1 };
function intoStride(S, at, dt){
  const B = S.boots; if (!B) return at;
  if (!B.on){ B.on = true; B.t = 0; for (const i of [0, 1]) if (B.gap[i].copy(B.at[i]).add(B.go[i]).sub(at[i]).length() > GAP.most) B.gap[i].setLength(GAP.most); }
  B.t += dt; const k = (1 + GAP.w * B.t) * Math.exp(-GAP.w * B.t);
  if (k < 0.01){ S.boots = null; return at; }
  const floor = player.group.position.y + ANK * 1.18;
  for (const i of [0, 1]){ const low = Math.min(at[i].y, floor + (player._footDrop ? player._footDrop[i] : 0)); at[i].add(_gap[i].copy(B.gap[i]).multiplyScalar(k)); at[i].y = Math.max(at[i].y, low); }   // (coming down fast as the move ended, it stops at the floor)
  return at;
}
function noteBoots(S){
  const V = () => [new THREE.Vector3(), new THREE.Vector3()], first = !S.boots, B = S.boots || (S.boots = { at: V(), go: V(), gap: V(), on: false, t: 0 });
  B.on = false; for (const i of [0, 1]) B.go[i].copy(B.at[i]); anklesOf(S.rig, B.at);
  for (const i of [0, 1]) if (first || B.go[i].sub(B.at[i]).negate().length() > 1.1) B.go[i].set(0, 0, 0);   // (how far it went this frame: it goes on at that)
  const D = player._dash; if (D.next) for (const i of [0, 1]) if (D.next[i]) B.go[i].copy(D.next[i]);   // (...but one coming down slows for the floor)
  D.next = null;
}

// a critically damped close on zero: x and its speed after dt, at rate w
function closeOn(x, v, w, dt){
  const e = Math.exp(-w * dt), j = (v + w * x) * dt;
  return [(x + j) * e, (v - j * w) * e];
}

// after the pose: blend whatever jumped
export function inertiaApply(dt){
  if (!player.rig || !player.vis) return;
  const S = stateOf();
  // a cutscene poses and cuts as it likes; a frozen clock shows the pose as it stands
  if (G.cutscene || G.mode !== 'play'){ inertiaClear(); return; }
  if (!(dt > 0)){   // a held clock (a pause that still poses): the blend stands as it was
    for (const t of S.tracks){
      const n = t.node;
      t.raw.copy(n.rotation); if (t.pos) t.rawP.copy(n.position);
      if (t.ang > 1e-4) n.quaternion.premultiply(_q2.setFromAxisAngle(t.axis, t.ang));
      if (t.pos) n.position.add(t.off);
      t.out.copy(n.quaternion); if (t.pos) t.outP.copy(n.position);
      t.has = true;
    }
    return;
  }
  const key = moveKey(), changed = S.key !== '' && (key !== S.key || S.late);
  S.late = !!S.flip && !player.flip;   // (a flip that ran out in this pose: the hips and the legs are only the stand's or the stride's from the next one on, and that is a change of move too)
  const T = changed ? blendTime(S.key, key) : INERTIA.time, wNew = 4.75 / T;   // (the close is within 5% by T)
  // (in the middle of a keyed move a change of anything else is none of the body's: it goes on round its own curve, and carried straight on off that it would be thrown)
  const curve = !!player.flip && player.flip === S.on && !!player.flip.acro; S.on = player.flip;
  const ratio = S.dt > 0 ? Math.min(2, dt / S.dt) : 0;
  /* ARMS ON A LIGHTSABER: the saber pose (anim/saber.js) solved them this frame by IK, clear of the body. A blend laid
     over that joint by joint can swing the arm straight through the chest to get where it is going, so each arm's blend
     is laid on only as far as it keeps the arm out of the body (keepArmsClear, below). */
  const ownArms = saberPose.armsRig === S.rig;
  // THE STROKE IS NOT A SNAP: a quick form throws its arm round faster than `teleport` in a frame, and blending that away
  // left the blade gliding in behind the cut, late and high of where it was aimed. From the chamber to the follow-through
  // the arms are the cut's own, and whatever blend was still closing is let go at STROKE times the pace.
  const met = ownArms && saberPose.met && !(player.atkT > 0);   // (a blade meeting another is there as they meet, or the freeze holds it on its way)
  saberPose.met = false;
  const stroke = ownArms && saberPose.stroke && player.atkT > 0 || met;
  if (!ownArms) girdleRest(S.rig, dt);   // (the shoulders ride with a saber arm's reach, and go home for any other pose)
  const sprung = ownArms && saberPose.sprung; saberPose.sprung = false;   // (in a jump, a step or a flip the hands go from one pose into the next on a spring of their own: anim/saber.js HANDS)
  const blow = player._blowPose; player._blowPose = false;   // a thrown blow starts from where the hands are and must be straight as it lands (anim/blows.js)
  saberPose.armsRig = null;
  // A JEDI'S FEET ON THE FLOOR are moved step by step already (anim/jedi-feet.js): nothing of the legs is blended, they are
  // solved again under the body once it has been
  const own = planted(S.rig), stride = !own && player._runOn > 0 && player.grounded && !player.flip && !isGunner() ? intoStride(S, anklesOf(S.rig, ankles), dt) : null;
  if (player._runOn > 0) player._runOn -= dt;
  const loose = S.own && !own && curve; S.own = own;   // (taken off the floor in the middle of a step, by a leaping cut or a jump: his legs go from where his boots had them into the move's own shape)
  for (const t of S.tracks){
    const n = t.node;
    if (t.lag){ const L = t.lag, W = player._dashW; for (let i = 8; i > 2; i--) L[i] = L[i - 3]; L[0] = W && W.on ? W.px : 0; L[1] = W && W.on ? W.py : 0; L[2] = W && W.on ? W.pz : 0; }
    if (met && t.arm) t.ang = t.vel = 0;
    if (own && t.leg){ t.raw.copy(n.rotation); t.rawQ.copy(n.quaternion); t.rawStep = t.ang = t.vel = 0; continue; }
    t.raw.copy(n.rotation); _q.copy(n.quaternion);   // the pose's own
    if (t.pos) t.rawP.copy(n.position);
    // how far the pose moved this frame, against how far it moved the last one: a snap is a step out of all proportion
    const step = t.seen ? 2 * Math.acos(Math.min(1, Math.abs(_q.dot(t.rawQ)))) : 0;
    const over = step - t.rawStep * (ratio || 1), fine = t.arm ? !ownArms : t.trunk;
    const snap = t.seen >= 2 && !(stroke && t.arm) && over > (fine ? INERTIA.jerk : INERTIA.teleport);
    const jumps = changed && !(curve && !t.arm) && !(sprung && t.arm) || snap;
    if ((jumps || loose && t.leg) && t.seen >= 2 && !(blow && (t.arm || t.trunk))){
      // where the joint would have been had it carried on: last frame's shown pose, moved on by its own last step
      _q2.copy(t.out).multiply(_q3.copy(t.prev).invert());                 // last frame's step (in the parent's frame)
      _q2.slerp(ID, 1 - (jumps ? ratio : ratio * 0.5)).multiply(t.out);     // ...scaled to this frame, laid on (a leg that was driving him off the floor slows as it leaves it, or it is flung on past the hip)
      _q3.copy(_q).invert(); _q2.multiply(_q3);                             // the offset: carried-on pose × pose⁻¹
      if (_q2.w < 0){ _q2.x = -_q2.x; _q2.y = -_q2.y; _q2.z = -_q2.z; _q2.w = -_q2.w; }
      const ang = 2 * Math.acos(Math.min(1, _q2.w));
      if ((ang > INERTIA.min || t.ang > INERTIA.min) && ang < t.most){   // (a jump that lands right where the joint is seen ends the blend it was in: gone on with, that one would throw it off again)
        const s = Math.sqrt(Math.max(1e-12, 1 - _q2.w * _q2.w));
        t.axis.set(_q2.x / s, _q2.y / s, _q2.z / s); t.ang = ang; t.vel = 0; t.w = changed ? wNew : fine ? 4.75 / INERTIA.jerkTime : wNew;
      } else if (ang >= t.most){ t.ang = t.vel = 0; }
      if (t.pos && !(t.lag && changed && player.flip && player.flip._fall && player.flip._fall.on && !(player.flip._fall.t > dt))){   // (a flip coming down on its boots: his body's fall is taken up there, anim/acro.js touch)
        _v.copy(t.outP).sub(t.prevP).multiplyScalar(ratio).add(t.outP).sub(t.rawP);
        if (t.lag){ const L = t.lag; _v.x += L[0] - L[3] - (L[3] - L[6]) * ratio; _v.y += L[1] - L[4] - (L[4] - L[7]) * ratio; _v.z += L[2] - L[5] - (L[5] - L[8]) * ratio; }
        const d = _v.length();
        if ((d > INERTIA.minPos || t.off.lengthSq() > INERTIA.minPos ** 2) && d < INERTIA.mostPos){ t.off.copy(_v); t.offV.set(0, 0, 0); t.wp = wNew; }
        else if (d >= INERTIA.mostPos){ t.off.set(0, 0, 0); t.offV.set(0, 0, 0); }
      }
    }
    t.rawStep = step; t.rawQ.copy(_q);
    // close the offsets, and lay what's left on the pose
    t.prev.copy(t.out); t.prevP.copy(t.outP);
    if (t.ang > 1e-4){
      [t.ang, t.vel] = closeOn(t.ang, t.vel, stroke && t.arm ? t.w * STROKE : t.w, dt);
      if (t.ang < 1e-4) t.ang = t.vel = 0;
      else if (!(ownArms && t.arm)) n.quaternion.premultiply(_q2.setFromAxisAngle(t.axis, t.ang));
    }
    if (t.pos && t.off.lengthSq() > 1e-8){
      const e = Math.exp(-t.wp * dt);
      _v2.copy(t.offV).addScaledVector(t.off, t.wp).multiplyScalar(dt);    // j = (v + w x) dt
      t.off.add(_v2).multiplyScalar(e);
      t.offV.addScaledVector(_v2, -t.wp).multiplyScalar(e);
      if (t.off.lengthSq() < 1e-8){ t.off.set(0, 0, 0); t.offV.set(0, 0, 0); }
      else n.position.add(t.off);
    }
    // (a blend carries a joint on the way it was going: an elbow or a knee straightening mustn't be carried out past straight)
    if (t.hinge && t.ang > 1e-4 && n.quaternion.x * n.quaternion.w * t.hinge < 0){ n.quaternion.x = 0; n.quaternion.normalize(); }
    t.out.copy(n.quaternion); if (t.pos) t.outP.copy(n.position);
    t.has = true; t.seen = Math.min(2, t.seen + 1);
  }
  if (ownArms) keepArmsClear(S);
  if (own){
    replant(S.rig, S.tracks[0].node, true);
    if (player._dash){ noteBoots(S); noteFeet(S.rig); } else S.boots = null;
    for (const t of S.tracks) if (t.leg){ t.prev.copy(t.out); t.out.copy(t.node.quaternion); t.has = true; t.seen = Math.min(2, t.seen + 1); }
  } else {
    const p = player, runs = !isGunner() && p.grounded && !p.flip && !p._stage && !p.slamming && !p.mantle;
    if (stride) anklesTo(S.rig, stride);   // (out of a dash and running: the stride's own feet, under the body as it is shown)
    if (runs && bootsUp(S.rig) || stride) for (const t of S.tracks) if (t.leg) t.out.copy(t.node.quaternion);
    keepFeetPlanted(S);
    if (!isGunner() && player.grounded) noteFeet(S.rig);   // (where a stand takes them over from)
  }
  S.key = key; S.dt = dt;
}

/* A planted foot was solved before the upper body posed and the inertial layer
   closed. Blending each pelvis/leg joint independently afterward can slide that
   foot on an attack-to-guard or evade-to-stance transition. Keep as much of the
   visual blend as will preserve the raw pose's contact, scaling the whole
   lower chain together, not moving the player, targets or the raw pose. */
const footRaw = [new THREE.Vector3(), new THREE.Vector3()], footNow = new THREE.Vector3();
function keepFeetPlanted(S){
  const p = player, F = p._footing;
  if (isGunner() || !p.grounded || p.flip || p.slamming || p._stage || p.kickT > 0 || p.holstered ||
      !p._legIK || !F || (p._gait?.w || 0) > 0.1) return;
  const R = S.rig, legs = [R.legL, R.legR], locked = legs.map((l,i) => !!l && !!F.feet[i] && !F.feet[i].step);
  if (!locked.some(Boolean)) return;
  const T = S.lowerTracks || (S.lowerTracks = S.tracks.filter(t => t.lower));
  if (!T.some(t => t.ang > 1e-4 || (t.pos && t.off.lengthSq() > 1e-8))) return;
  const set = k => {
    for (const t of T){
      t.node.quaternion.slerpQuaternions(t.rawQ, t.out, k);
      if (t.pos) t.node.position.lerpVectors(t.rawP, t.outP, k);
    }
  };
  set(0);
  for (let i=0; i<legs.length; i++) if (locked[i]) legs[i].ank.getWorldPosition(footRaw[i]);
  const gap = k => {
    set(k);
    let d = 0;
    for (let i=0; i<legs.length; i++) if (locked[i]) d = Math.max(d, legs[i].ank.getWorldPosition(footNow).distanceTo(footRaw[i]));
    return d;
  };
  if (gap(1) <= INERTIA.footDrift) return;
  let lo = 0, hi = 1;
  for (let i=0; i<6; i++){ const m=(lo+hi)/2; if (gap(m)<=INERTIA.footDrift) lo=m; else hi=m; }
  set(lo);
  for (const t of T){
    t.ang *= lo; t.vel *= lo; t.off.multiplyScalar(lo); t.offV.multiplyScalar(lo);
    t.out.copy(t.node.quaternion); if(t.pos)t.outP.copy(t.node.position);
  }
}

/* KEEP THE ARMS CLEAR — a saber arm's blend (shoulder, elbow and wrist together) is laid on as far as it can go without
   sinking the arm into the trunk or the head any deeper than the pose's own arm does (anim/ik.js armCost, chest space),
   and what can't be laid on is dropped, so the arm closes on the pose by a way round the body instead of through it. */
const _sq = new THREE.Quaternion(), _eq = new THREE.Quaternion(), _E = new THREE.Vector3(), _W = new THREE.Vector3();
const _tq = new THREE.Quaternion(), _wq = new THREE.Quaternion();
function armAt(A, f, tSh, tEl){
  _sq.copy(A.sh.quaternion); if (tSh.ang > 1e-4) _sq.premultiply(_tq.setFromAxisAngle(tSh.axis, tSh.ang * f));
  _eq.copy(A.el.quaternion); if (tEl.ang > 1e-4) _eq.premultiply(_tq.setFromAxisAngle(tEl.axis, tEl.ang * f));
  _E.copy(A.el.position).applyQuaternion(_sq).add(A.sh.position);
  _W.copy(A.wr.position).applyQuaternion(_eq).applyQuaternion(_sq).add(_E);
  return armCost(A.sh.position, _E, _W);
}
/* A two-handed hilt is a single rigid prop. An independent FK blend of both
   already-solved arms can pull the off fist away from its grip even when the
   raw IK kept it there. In chest space, test the actual fist and the main
   hilt's grip marker under the proposed offsets. When those offsets add a gap,
   dial them back together (never enlarge them or move the raw/contact pose).
   The weapon sweep for hits happened before inertia; inertiaReset gives the
   raw pose back next tick. Intentional releases or unreachable holds stay free.
*/
const GRIP_JOIN = { contact: 0.055, added: 0.008 };
const _mainGrip = new THREE.Vector3(), _offGrip = new THREE.Vector3(...saberFistAt(-1));
const _leftGrip = new THREE.Vector3(), _rightGrip = new THREE.Vector3();
function jointAt(t, f, out){
  out.copy(t.node.quaternion);
  if (t.ang > 1e-4) out.premultiply(_tq.setFromAxisAngle(t.axis, t.ang * f));
  return out;
}
function gripPoint(entry, local, k, out){
  const { A, tSh, tEl, tWr, f } = entry, mix = f * k;
  jointAt(tSh, mix, _sq); jointAt(tEl, mix, _eq); jointAt(tWr, mix, _wq);
  return out.copy(local).applyQuaternion(_wq).add(A.wr.position)
    .applyQuaternion(_eq).add(A.el.position).applyQuaternion(_sq).add(A.sh.position);
}
function gripScale(R, pair){
  const hilt = player.saberHand, blade = player.saberBladeRoot;
  if (saberPose.offRig === R) return 1;   // (the second hand is put back on the hilt after the blend: anim/saber.js secondHand)
  if (pair.length !== 2 || isGunner() || !hilt || !blade || hilt.parent !== R.sockets.handR ||
      blade.userData.dual || saberPose.two * saberPose.reach < 0.75) return 1;
  // The marker is on the blade/hilt hierarchy, so its exact wrist-space
  // position includes grip flips and the final blade-clearance rotation.
  blade.localToWorld(_mainGrip.set(0, blade.userData.staff ? -STAFF.off : -0.15, 0));
  R.armR.wr.worldToLocal(_mainGrip);
  const gap = k => gripPoint(pair[0], _offGrip, k, _leftGrip).distanceTo(gripPoint(pair[1], _mainGrip, k, _rightGrip));
  const raw = gap(0);
  if (raw > GRIP_JOIN.contact || gap(1) <= raw + GRIP_JOIN.added) return 1;
  let lo = 0, hi = 1;  // zero reproduces the solver's contact, so it is always admissible
  for (let i = 0; i < 8; i++){
    const m = (lo + hi) / 2;
    if (gap(m) <= raw + GRIP_JOIN.added) lo = m; else hi = m;
  }
  return lo;
}
function keepArmsClear(S){
  const R = S.rig;
  const pair = S.armPairs || (S.armPairs = [R.armL, R.armR].filter(Boolean).map(A => {
    const T = S.tracks, tSh = T.find(t => t.node === A.sh), tEl = T.find(t => t.node === A.el), tWr = T.find(t => t.node === A.wr);
    return { A, tSh, tEl, tWr, f: 1, active: false };
  }).filter(e => e.tSh && e.tEl && e.tWr));
  let moving = false;
  for (const e of pair){
    const { A, tSh, tEl, tWr } = e;
    let f = 1;
    const active = tSh.ang >= 1e-4 || tEl.ang >= 1e-4 || tWr.ang >= 1e-4;
    if (active){
      moving = true;
      const ok = armAt(A, 0, tSh, tEl) + 0.002;
      if (armAt(A, 1, tSh, tEl) > ok){
        let lo = 0, hi = 1;
        for (let i = 0; i < 6; i++){ const m = (lo + hi) / 2; if (armAt(A, m, tSh, tEl) <= ok) lo = m; else hi = m; }
        f = Math.max(lo, INERTIA.dropMost);   // (never all of it in one frame: a hand coming off a tumble jumped half a metre; it brushes the tunic for a frame or two instead)
      }
    }
    e.f = f; e.active = active;
  }
  if (!moving) return;
  const k = gripScale(R, pair);
  for (const { tSh, tEl, tWr, f, active } of pair){
    if (!active) continue;
    for (const t of [tSh, tEl, tWr]){
      t.ang *= f * k; t.vel *= f * k;
      if (t.ang > 1e-4) t.node.quaternion.premultiply(_q2.setFromAxisAngle(t.axis, t.ang));
      t.out.copy(t.node.quaternion);
    }
  }
}
