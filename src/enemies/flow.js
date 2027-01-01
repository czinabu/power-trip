// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* FOE FLOW — an enemy's fight as one motion (the hero's is player/anim/inertia.js). The AI (ai.js, duel.js, tactics.js, the
   bosses) sets the weapon arm, the staff and the body's lean outright, state by state, so a cut used to stop dead at its end,
   a guard to leave at full speed, and a parry to put the body somewhere else in one frame. Here, once the frame's pose is
   set and before the legs and the upper body are solved on it (gait.js, upper.js), each of those joints that broke off its
   motion carries on the way it was going and settles onto its new pose over a beat (FLOW.time). A joint in smooth motion
   isn't touched, so a cut in flight is where the AI has it when the blow lands.
     · ELBOW — the sword arm folds as it winds up and straightens through the cut, a beat behind the shoulder, instead of
       swinging as one stiff bar
     · JAR   — a blow that rocks the body (damage.js hitReact) throws the weapon arm after it
   The AI eases its joints from where they stood last frame, so it is handed back its own values first: `flowReset`
   before anything poses the foes, `flowPose` after. Looks only: no timing, reach or damage reads it. Runs for the host's
   foes and a co-op guest's puppets alike. */

import * as THREE from 'three';
import { liftRest } from './rest.js';
import { liftHold } from './foestance.js';
import { liftCut } from './cut-lay.js';
import { liftSword } from './arm-clear.js';

export const FLOW = {
  time: { windup: 0.16, strike: 0.08, recover: 0.24, stagger: 0.14, lock: 0.12, block: 0.1, other: 0.18 },   // s to settle on the new pose, by the state it is in
  hard: { stagger: 1, knockdown: 1 },   // states a blow puts it in: the old motion is dropped at once, so the hit still lands hard
  change: 0.03,      // rad a frame: a joint whose speed breaks by this much at a change of state is blended...
  snap: 0.3,         // ...and by this much at any other time
  carry: 14,         // rad/s: the most of its old speed a joint carries on with (a cut's follow-through past its end)
  elbow: { sword: -0.65, saber: -0.6, maul: -0.45, greatsword: -0.5, pike: -0.35, blasters: -0.5, repeater: -0.5 },   // rad the elbow folds at the top of the wind-up (further and an overhead blade hides behind the head: it is the tell)
  elbowRate: { windup: 13, strike: 38, other: 12 },
  jar: 0.55,         // the weapon arm's share of the body's rock
};
const FREE = { ragdoll: 1, fade: 1, spawn: 1, grasped: 1, stasis: 1, yield: 1, spared: 1, held: 1 };   // the body is out of the AI's hands: nothing new to blend
const WOUND = { windup: 1, leapwind: 1, lungewind: 1 }, LOOSED = { strike: 1, leap: 1, lunge: 1 };

const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const wrap = a => a > -Math.PI && a <= Math.PI ? a : Math.atan2(Math.sin(a), Math.cos(a));
// a turn as a vector (its axis × its angle), the short way round, and back
function toVec(q, out){
  const k = q.w < 0 ? -1 : 1, s = Math.hypot(q.x, q.y, q.z);
  if (s < 1e-7) return out.set(0, 0, 0);
  return out.set(q.x, q.y, q.z).multiplyScalar(k * 2 * Math.atan2(s, q.w * k) / s);
}
function toQuat(v, out){
  const a = v.length(), s = a < 1e-6 ? 0.5 : Math.sin(a / 2) / a;
  return out.set(v.x * s, v.y * s, v.z * s, Math.cos(a / 2));
}
// critically damped: the offset x and its speed v close on nothing at rate w
function close(x, v, w, dt){
  const e = Math.exp(-w * dt);
  _w.copy(v).addScaledVector(x, w).multiplyScalar(dt);
  x.add(_w).multiplyScalar(e);
  v.addScaledVector(_w, -w).multiplyScalar(e);
}

const vec = () => new THREE.Vector3(), quat = () => new THREE.Quaternion();
/* one joint (or, `body`, the unit's own pitch, heading and roll, whose vectors hold the three angles as they are) */
const track = (node, body = false) => ({ node, body, home: node.parent, seen: 0, has: false,
  euler: new THREE.Euler(), raw: body ? vec() : quat(), rawV: vec(), out: body ? vec() : quat(), outV: vec(), off: vec(), offV: vec(), w: 20 });
function build(g){
  const u = g.userData, T = [track(g, true)];
  const arm = u.staff || u.weaponArm;
  if (arm) T.push(track(arm));
  // the free arm, set after the upper body (flowArms). Hands held on a staff are aimed onto it each frame: left alone
  const late = u.holds ? [] : [u.offArm, u.offArmR, u.elbowOff].filter(Boolean).map(n => track(n));
  return { tracks: T, late, arm: arm ? T[1] : null, key: '', elbow: 0, elbowV: 0, el: u.staff ? null : u['fore:weaponArm'] || null, el0: null };
}

/* before the foes are posed: every joint back as the AI left it. One that something else has moved since (a clash that
   knocks the weapon, a finisher) keeps where it was put, and what was left of its blend is dropped */
export function flowReset(e){
  liftRest(e);
  liftSword(e.group && e.group.userData);   // (its arm brought round its body: arm-clear.js)
  if (e.cutLay) liftCut(e);   // (the cut drawn over it: cut-lay.js)
  if (e.hold) liftHold(e);   // (a held guard laid over it: foestance.js)
  const F = e.flow;
  if (!F) return;
  for (const L of [F.tracks, F.late]) for (const t of L){
    if (!t.has) continue;
    t.has = false;
    const n = t.node, o = t.out;
    const same = t.body ? n.rotation.x === o.x && n.rotation.y === o.y && n.rotation.z === o.z
      : Math.abs(n.quaternion.x - o.x) + Math.abs(n.quaternion.y - o.y) + Math.abs(n.quaternion.z - o.z) + Math.abs(n.quaternion.w - o.w) < 1e-6;
    if (same) n.rotation.copy(t.euler);
    else { t.off.set(0, 0, 0); t.offV.set(0, 0, 0); t.seen = 0; }
  }
}
// drop it all: something else has the body now (a co-op guest's own hold on a puppet)
export function flowDrop(e){ if (e.flow){ flowReset(e); for (const L of [e.flow.tracks, e.flow.late]) for (const t of L){ t.off.set(0, 0, 0); t.offV.set(0, 0, 0); t.seen = 0; } } }

export function flowPose(e, g, dt){
  if (e.cutLay) liftCut(e);
  const F = e.flow || (e.flow = build(g));
  const st = e.dead ? 'ragdoll' : e.state, pl = e.plan, B = e.blockLine && e.blockAt;
  // what it is doing, as far as its pose goes
  const key = st + (pl && (st === 'windup' || st === 'strike') ? pl.n + pl.side + (pl.feinted ? 'f' : '') : '') + (e.guard || '') + (B || '') + (e.dodgeT > 0 ? 'd' : '') + (e.wideUntil || '');
  const changed = F.changed = F.key !== '' && key !== F.key, was = F.state;
  const blocked = changed && B !== F.block;
  F.key = key; F.state = st; F.block = B;
  const T = blocked ? FLOW.time.block : FLOW.time[st] || FLOW.time.other, hard = changed && st !== was && FLOW.hard[st];
  F.T = T; F.hard = !!hard;
  run(F.tracks, F, st, changed, T, hard, dt);
  jar(e, F);
  elbow(e, F, st, dt);
}
// the free arm, once the upper body has set it (enemies/upper.js), before the hands are read
export function flowArms(e, dt){
  const F = e.flow;
  if (F && F.late.length) run(F.late, F, F.state, F.changed, F.T, F.hard, dt);
}
function run(tracks, F, st, changed, T, hard, dt){
  const fps = Math.max(1, dt * 60), slack = fps * fps;   // (a slow machine's longer frames take bigger steps through the same motion)
  for (const t of tracks){
    const n = t.node;
    if (n.parent !== t.home || n.userData.cut) continue;   // (a saber took the arm off)
    t.euler.copy(n.rotation);
    if (t.body) _v.set(n.rotation.x, n.rotation.y, n.rotation.z); else _q.copy(n.quaternion);
    if (!(dt > 1e-5)){ lay(t); continue; }   // a held clock: it stands as it was
    // how fast the AI's own pose is moving
    if (t.body) _s.set(wrap(_v.x - t.raw.x), wrap(_v.y - t.raw.y), wrap(_v.z - t.raw.z)); else toVec(_p.copy(t.raw).invert().premultiply(_q), _s);
    const step = _s.length();
    _s.multiplyScalar(1 / dt);
    const broke = t.seen > 1 ? _w.subVectors(_s, t.rawV).length() * dt : 0;
    let fresh = false;
    if (broke > (changed ? FLOW.change : FLOW.snap) * slack && !FREE[st]){
      // where it would be had it carried on, less where the AI has put it: that is what is left to close
      fresh = true;
      const jumped = step > 0.35 * fps;
      if (hard) t.outV.set(0, 0, 0); else t.outV.clampLength(0, FLOW.carry);
      if (t.body) t.off.set(wrap(t.out.x + t.outV.x * dt - _v.x), wrap(t.out.y + t.outV.y * dt - _v.y), wrap(t.out.z + t.outV.z * dt - _v.z));
      else toVec(toQuat(_w.copy(t.outV).multiplyScalar(dt), _p).multiply(t.out).multiply(_tmp.copy(_q).invert()), t.off);
      t.offV.copy(t.outV); if (!jumped && !hard) t.offV.sub(_s);
      t.w = 4.75 / T;
    }
    if (t.body) t.raw.copy(_v); else t.raw.copy(_q);
    t.rawV.copy(_s);
    if (!fresh && t.off.lengthSq() + t.offV.lengthSq() > 1e-9) close(t.off, t.offV, t.w, dt);
    // the shown pose, and its speed (kept to carry on with)
    if (t.body){
      _w.copy(t.out); lay(t);
      if (t.seen) t.outV.set(wrap(t.out.x - _w.x), wrap(t.out.y - _w.y), wrap(t.out.z - _w.z)).multiplyScalar(1 / dt);
    } else {
      _tmp.copy(t.out); lay(t);
      if (t.seen) toVec(_p.copy(_tmp).invert().premultiply(t.out), t.outV).multiplyScalar(1 / dt);
    }
    t.seen = Math.min(2, t.seen + 1);
  }
}
const _tmp = new THREE.Quaternion();
function lay(t){
  const n = t.node, on = t.off.lengthSq() > 1e-9;
  if (t.body){
    if (on) n.rotation.set(n.rotation.x + t.off.x, n.rotation.y + t.off.y, n.rotation.z + t.off.z);
    t.out.set(n.rotation.x, n.rotation.y, n.rotation.z);
  } else {
    if (on) n.quaternion.premultiply(toQuat(t.off, _p));
    t.out.copy(n.quaternion);
  }
  t.has = true;
}
// a blow that rocks the body leaves the arm behind, then throws it after
function jar(e, F){
  const r = e.hr, t = F.arm;
  if (!r || !t || !t.has || !(r.x || r.z) || FREE[F.state] || F.state === 'lock' || F.state === 'strike') return;
  t.node.quaternion.premultiply(toQuat(_w.set(r.x * FLOW.jar, 0, r.z * FLOW.jar), _p));
  t.out.copy(t.node.quaternion);
}
function elbow(e, F, st, dt){
  const el = F.el, fold = e.t && !e.t.ranged && FLOW.elbow[e.t.weapon];
  if (!el || !fold || !(dt > 0)) return;
  if (F.el0 == null) F.el0 = el.rotation.x;
  const want = WOUND[st] ? fold : LOOSED[st] ? 0.08 : 0, w = FLOW.elbowRate[WOUND[st] ? 'windup' : LOOSED[st] ? 'strike' : 'other'];
  const x = F.elbow - want, j = (F.elbowV + w * x) * dt, k = Math.exp(-w * dt);
  F.elbow = want + (x + j) * k; F.elbowV = (F.elbowV - j * w) * k;
  if (st === 'lock'){ F.elbow = F.elbowV = 0; }   // (a bind's pose is solved on a straight arm: duel.js lockArm)
  el.rotation.x = F.el0 + F.elbow;
  e.elbow = F.elbow;   // (Jar'Kai's off arm answers it: foestance.js)
}
