// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE STANCES at runtime (data/foe-stances.js): a duellist's guard held in its own form. The weapon arm's pose on each
// line (guardArm, read by enemies/duel.js guardPose), the saber's angle in the fist and the reverse grip (the saber slot,
// enemies/mesh.js weaponArm), the body's turn, pitch and crouch (read by enemies/upper.js and enemies/gait.js), and the
// free hand: held in its form's pose or closed on the hilt (stanceArms, run from enemies/upper.js after the arm swing).
// The host runs it from enemies/duel.js updateDuel, a co-op guest from updatePuppetDuel off the snapshot's guard, so a
// puppet stands its form on both screens.

import * as THREE from 'three';
import { FOE_STANCE, OFF_HAND, TWO_HAND, STAFF_STANCE, SHIELD_GUARD, STANCE_RATE } from '../data/foe-stances.js';
import { DUEL } from '../data/duel.js';
import { BLOCK_BOTH } from '../data/idles.js';
import { G } from '../state.js';
import { reachPose } from './mesh.js';

const damp = (a, b, dt, r) => a + (b - a) * (1 - Math.exp(-r * dt));
const stanceOf = e => (e && e.ff && FOE_STANCE[e.ff]) || null;
const lerp = (a, b, k) => a + (b - a) * k;
const REVERSE = Math.PI - 0.9;   // the reverse grip: the blade turned back past the forearm, a little off it
const NONE = [0, 0];

/* the weapon's pose on a guarded line: P is data/duel.js GUARD_POSE or BLOCK_POSE. A staff ([rotation.z, .x]) guards
   across the body (STAFF_STANCE); a sword arm ([raise, out]) takes its form's own guard, nudged by its `arm` */
export function guardArm(e, P, line, blk){
  const u = e.group.userData;
  if (u.staff){
    if (e.ff && !blk && STAFF_STANCE.guard[line]) return STAFF_STANCE.guard[line];
    return P.staff[line] || P.staff.H;
  }
  if (u.shield && u.shield.visible && !e.ff) return SHIELD_GUARD[line] || SHIELD_GUARD.H;
  const base = P.sword[line] || P.sword.H, S = stanceOf(e);
  if (!S) return base;
  const own = blk ? S.block : S.guard, p = own && own[line] ? own[line] : base, a = S.arm;
  if (!a) return p;
  const k = blk ? 0.5 : 1;   // (a block still goes out to meet the cut: half the form's lean on it)
  return [p[0] + a[0] * k, p[1] + a[1] * k];
}
// its form's pull on a wind-up's chamber: [raise, out] (Djem So hauls back higher, Ataru winds low)
export const windAdd = e => { const S = stanceOf(e); return (S && S.wind) || NONE; };
// what its blade's line hangs on in a saber lock (a reverse grip binds the other way: enemies/duel.js lockArm caches by it)
export const gripKey = e => { const S = stanceOf(e); return S && S.grip === 'reverse' ? 'rev' : ''; };

/* every frame for a duellist with a form: `on` while its guard is up (host: duel.js GUARDING; guest: the snapshot's),
   `line` the line it covers (or the one it has read and is blocking), or 'ready': squared up to you, out of reach */
export function updateStance(e, dt, on, line){
  const u = e.group.userData, S = stanceOf(e);
  const cut = e.state === 'windup' || e.state === 'strike', lock = e.state === 'lock';
  const k = e.stk = damp(e.stk || 0, on && (S || (u.staff && e.ff)) ? 1 : 0, dt, cut ? STANCE_RATE.body * 2 : STANCE_RATE.body);
  const B = u.staff ? (e.ff ? STAFF_STANCE : null) : S;
  const blocks = e.blockLine && G.gt - e.blockAt < DUEL.read.hold || e.meet || e.arcFlash > 0.1;
  stepHold(e, u, dt, on && S && !cut && !lock && !blocks ? line === 'ready' ? S.ready : S.hold && S.hold[line] : null);
  const R = S && S.ready, r = e.rdk = damp(e.rdk || 0, R && on && line === 'ready' ? 1 : 0, dt, STANCE_RATE.body);   // (how far into its ready stance)
  const of = (key, none = 0) => { const b = B && B[key] || none; return (R && R[key] != null ? lerp(b, R[key], r) : b) * k; };
  e.stanceTwist = of('twist'); e.stanceLean = of('lean'); e.stanceDrop = of('drop'); e.stanceFeet = of('feet', 0.8);
  // the staff drawn in to the body's middle to be held across it
  if (u.staff){
    if (!u.staff0) u.staff0 = u.staff.position.clone();
    const A = e.ff ? STAFF_STANCE.at : NONE;
    e.staffLift = damp(e.staffLift || 0, e.ff && on && !cut ? STAFF_STANCE.lift[line] || 0 : 0, dt, STANCE_RATE.wrist);   // high or low on its line
    u.staff.position.set(u.staff0.x + (A[0] || 0) * k, u.staff0.y + (A[1] || 0) * k + e.staffLift, u.staff0.z + (A[2] || 0) * k);
  }
  // the saber in the fist: its form's grip always, its guard's wrist only while it guards (straight for a cut or a bind)
  if (u.saber && u.weaponArm){   // (an arm a cut took off carries its saber away with it)
    if (!u.saber0) u.saber0 = u.saber.rotation.clone();
    const rev = S && S.grip === 'reverse' ? REVERSE : 0;
    const w = S && S.wrist && on && !cut && !lock && line !== 'ready' ? (S.wrist[line] || S.wrist.H || NONE) : NONE;
    const tx = u.saber0.x + rev + w[0], tz = u.saber0.z + w[1];
    if (lock){ u.saber.rotation.x = tx; u.saber.rotation.z = tz; }   // (the bind's pose is solved with the wrist set: duel.js lockArm)
    else {
      u.saber.rotation.x = damp(u.saber.rotation.x, tx, dt, STANCE_RATE.wrist);
      u.saber.rotation.z = damp(u.saber.rotation.z, tz, dt, STANCE_RATE.wrist);
    }
  }
  // both hands on the hilt for a two-handed form, through the guard and its cuts (not in a bind: the arm is solved alone)
  // (and for a block, in the forms that brace one: data/idles.js BLOCK_BOTH)
  const blk = on && !cut && BLOCK_BOTH[e.ff] && (e.blockLine && !e.blockLate && G.gt - e.blockAt < DUEL.read.hold || e.arcFlash > 0.1);
  e.twoHand = !!(S && !lock && (on && line === 'ready' ? S.ready.two : S.off === 'hilt' ? on || cut : blk));
}

/* A HELD POSE (data/foe-stances.js `ready` and `hold`): the sword fist at a spot before the chest, the elbow bent to put it
   there, and the blade laid along a line of its own. Like enemies/meet.js it goes on over whatever the AI has the arm doing,
   once the frame's pose is set (layHold, from stanceArms), and comes off again before anything eases from it (liftHold, from
   enemies/flow.js flowReset). It lets go at once for a cut, a block or a bind, which pose the arm themselves. Looks only. */
const HA = new THREE.Vector3(), HB = new THREE.Vector3(), HQ = new THREE.Quaternion(), HP = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
function stepHold(e, u, dt, pose){
  let h = e.hold;
  if (!h){
    if (!pose) return;
    h = e.hold = { k: 0, hand: new THREE.Vector3(), blade: new THREE.Vector3(), tw: 0, laid: false, arm: new THREE.Quaternion(), put: new THREE.Quaternion(), saber: new THREE.Quaternion(), el: 0 };
  }
  liftHold(e);
  if (pose){
    const r = h.k < 0.02 ? 1 : 1 - Math.exp(-dt * STANCE_RATE.move);
    h.hand.lerp(HA.fromArray(pose.hand), r); h.blade.lerp(HB.fromArray(pose.blade).normalize(), r); h.tw += (pose.tw - h.tw) * r;
  }
  h.k = pose && e.riseK != null ? e.riseK : damp(h.k, pose ? 1 : 0, dt, pose ? STANCE_RATE.hold : STANCE_RATE.off);   // (riseK: a scene brings it up in its own time, game/duel-draw.js)
  if (h.k < 0.002) h.k = 0;
}
const smooth = (k) => k * k * (3 - 2 * k);
function layHold(e, u, chest){
  const h = e.hold, a = u.weaponArm, el = u['fore:weaponArm'];
  if (!h || !(h.k > 0) || h.laid || !el || a.parent !== chest || a.userData.cut || el.parent !== a) return;
  const s = u.saber;
  HP.identity(); let n = s.parent;
  for (; n && n !== el; n = n.parent) HP.premultiply(n.quaternion);
  if (!n) return;   // (the hilt is on its belt, or out of its hand)
  const k = smooth(h.k), at = _out;
  h.laid = true; h.arm.copy(a.quaternion); h.saber.copy(s.quaternion); h.el = el.rotation.x;
  HA.copy(h.hand); HA.y += a.position.y; HA.z += a.position.z;
  reachPose(a.position, HA, h.tw, at, HQ);
  a.quaternion.slerp(HQ, k); el.rotation.x += (-at.b - el.rotation.x) * k;
  h.put.copy(a.quaternion);
  // the blade: the hilt turned in the fist until it points that way
  HP.premultiply(el.quaternion).premultiply(a.quaternion).invert();
  HB.copy(h.blade).normalize().applyQuaternion(HP);
  s.quaternion.slerp(HQ.setFromUnitVectors(DOWN, HB), k);
}
const _out = { b: 0 };
export function liftHold(e){
  const h = e.hold; if (!h || !h.laid) return;
  h.laid = false;
  const u = e.group && e.group.userData; if (!u || !u.weaponArm || !u.saber) return;
  const a = u.weaponArm, el = u['fore:weaponArm'], q = a.quaternion, p = h.put;
  if (el) el.rotation.x = h.el;
  u.saber.quaternion.copy(h.saber);
  if (Math.abs(q.x - p.x) + Math.abs(q.y - p.y) + Math.abs(q.z - p.z) + Math.abs(q.w - p.w) < 1e-6) q.copy(h.arm);   // (else a clash has moved it since: it stays where that put it)
}

/* THE FREE HAND (enemies/upper.js, after the arm's own swing): eased into its form's pose while it guards, or closed on
   the hilt while the hilt is in reach. Both are a two-bone reach (enemies/mesh.js reachPose, as the staff's hands):
   the pose onto a spot by the shoulder, the grip onto the hilt's pommel. */
const Qp = new THREE.Quaternion(), P = new THREE.Vector3(), D = new THREE.Vector3(), Z = new THREE.Vector3(), W = new THREE.Vector3(), out = { b: 0 };
function pommel(u, a){
  a.parent.updateWorldMatrix(true, false); u.saber.updateWorldMatrix(true, false);
  a.parent.worldToLocal(u.saber.localToWorld(P.fromArray(TWO_HAND.at)));
  D.set(0, TWO_HAND.at[1] - 1, 0); a.parent.worldToLocal(u.saber.localToWorld(D)).sub(P).normalize();   // (which way the blade runs)
  return P;
}
/* JAR'KAI'S SECOND SABER — a foe fighting in Jar'Kai (e.ff 'jarkai', on the host and on a co-op guest alike, from the
   snapshot's form) carries a copy of its own saber in the off hand. It is made the first time it's needed (the same
   meshes and materials, so it burns the same colour and streaks: fx/trail.js finds its tagged glow) and hidden whenever
   the foe changes out of the form. */
function offSaber(o, u){
  const on = o.ff === 'jarkai' && !!u.saber && !!u.elbowOff;
  if (!on){ if (u.offSaber) u.offSaber.visible = false; return null; }
  if (!u.offSaber){
    const c = u.saber.clone(true);
    c.position.set(0, -0.38, 0.03);   // the off fist (enemies/mesh.js arm: the grip group sits there on the elbow)
    c.rotation.copy(u.saber0 || u.saber.rotation);
    u.elbowOff.add(c);
    u.offSaber = c;
  }
  u.offSaber.visible = true;
  return u.offSaber;
}
// the weapon arm's recent swing, so the off arm can play it back a beat later (`follow` s), the same way across
const HIST = 24;
function remember(u, t){
  const h = u.armHist || (u.armHist = { i: 0, t: new Float32Array(HIST), x: new Float32Array(HIST), y: new Float32Array(HIST), z: new Float32Array(HIST) });
  const r = u.weaponArm.rotation, i = h.i = (h.i + 1) % HIST;
  h.t[i] = t; h.x[i] = r.x; h.y[i] = r.y; h.z[i] = r.z;
  return h;
}
const _e = new THREE.Euler(), Qf = new THREE.Quaternion();
function lagged(h, t, out){
  for (let n = 0, i = h.i; n < HIST; n++, i = (i - 1 + HIST) % HIST) if (h.t[i] <= t){ out.set(h.x[i], h.y[i], h.z[i]); return out; }
  return null;
}
// the held guard, before a cut is drawn over it (enemies/cut-lay.js)
export function stanceHold(o, u, dt){
  if (!u.offArm || !u.saber || !u.weaponArm || u.offHome && u.offArm.parent !== u.offHome) return;
  layHold(o, u, u.offArm.parent);
  if (o.ff === 'jarkai') remember(u, (o.armClock = (o.armClock || 0) + dt));   // (the arm's plain swing: the off arm plays it back)
}
export function stanceArms(o, u, dt){
  const a = u.offArm, el = u.elbowOff;
  if (!a || !el || !u.saber || !u.weaponArm) return;
  if (!u.offHome) u.offHome = a.parent;
  if (a.parent !== u.offHome){ if (u.offSaber) u.offSaber.visible = false; return; }   // a saber cut took it off: a loose piece now
  if (u.elbow0 == null) u.elbow0 = el.rotation.x;
  const S = stanceOf(o), k = o.stk || 0;
  const dual = offSaber(o, u);
  const hist = dual ? u.armHist : null;
  let bend = u.elbow0;
  const H = S && OFF_HAND[S.off === 'hilt' ? 'rest' : S.off];
  if (H && k > 0.001){
    const R = S.ready && S.ready.off || H, r = o.rdk || 0;   // (its ready stance has a place of its own for it)
    P.set(a.position.x + lerp(H.at[0], R.at[0], r), a.position.y + lerp(H.at[1], R.at[1], r), a.position.z + lerp(H.at[2], R.at[2], r));
    reachPose(a.position, P, lerp(H.tw, R.tw, r), out, Qp);
    a.quaternion.slerp(Qp, k);
    bend += (-out.b - bend) * k;
  }
  // A low sweep brings the knees under the chest. A free hand that simply
  // hangs from that chest can fall into the thigh/robe; counterbalance out
  // and forward instead, easing with the same crouch amount on both peers.
  if (!dual && !o.twoHand && o.cutDrop > 0){
    const drop = Math.min(1, o.cutDrop / 0.32);
    const k = drop * drop * (3 - 2 * drop);
    P.set(a.position.x - 0.32, a.position.y - 0.43, a.position.z + 0.29);
    reachPose(a.position, P, 0.5, out, Qp);
    a.quaternion.slerp(Qp, k);
    bend += (-out.b - bend) * k;
  }
  // a high block, the hilt out of its reach: the free hand up under it
  const hi = o.idling && o.idling.B && S && S.off !== 'fencer' && !dual ? (o.idling.B.hi || 0) : 0;
  if (hi > 0.001){
    const F = OFF_HAND.under;
    P.set(a.position.x + F.at[0], a.position.y + F.at[1], a.position.z + F.at[2]);
    reachPose(a.position, P, F.tw, out, Qp);
    a.quaternion.slerp(Qp, hi); bend += (-out.b - bend) * hi;
  }
  // two hands: the pommel within reach of the off shoulder?
  const near = pommel(u, a).distanceTo(a.position);
  o.thk = damp(o.thk || 0, o.twoHand && near < TWO_HAND.reach ? 1 : 0, dt, TWO_HAND.rate);
  if (o.thk > 0.001){
    W.copy(P).addScaledVector(across(a), -TWO_HAND.wrist);   // (the wrist sits behind the hilt, the fingers round it)
    // On a raised hilt the elbow opens outward instead of folding toward
    // the face. The wrist still reaches the same pommel.
    const high = Math.min(1, Math.max(0, (W.y - a.position.y - 0.08) / 0.4));
    reachPose(a.position, W, TWO_HAND.tw + high * 0.95, out, Qp);
    a.quaternion.slerp(Qp, o.thk);
    bend += (-out.b - bend) * o.thk;
  }
  // JAR'KAI: through a cut the off arm swings the weapon arm's cut the same way across, `follow` s behind it
  if (dual && hist && S && S.follow){
    const attacking = o.state === 'windup' || o.state === 'strike';
    o.dfRecover = o.state === 'recover' ? (o.dfRecover || 0) + dt : 0;
    // Follow the last beat of the primary swing, then return the secondary
    // blade to its own guard rather than copying the primary's inward return.
    const cut = attacking || o.state === 'recover' && o.dfRecover < S.follow * 0.7;
    o.dfk = damp(o.dfk || 0, cut ? 1 : 0, dt, 14);
    if (o.dfk > 0.001 && lagged(hist, o.armClock - S.follow, _e)){
      // The secondary blade guards outside its own rib cage. A low or
      // thrusting primary arm does not drag the other wrist through the belly.
      // Keep the delayed timing, but route its shorter counter-motion forward.
      const low = 1 - Math.min(1, Math.abs(_e.x) / 1.0);
      _e.x -= low * 0.65;
      _e.z = Math.min(_e.z, 0.45) - low * 0.45;
      _e.y *= 0.65;
      a.quaternion.slerp(Qf.setFromEuler(_e), o.dfk);
      bend += (-0.25 + (o.elbow || 0) * 0.8 - bend) * o.dfk;   // (folding and straightening with it: enemies/flow.js)
    }
    // the off saber's wrist: stood up off the fist in the guard, straight down the arm for a cut
    dual.rotation.x = damp(dual.rotation.x, (u.saber0 ? u.saber0.x : 0) + (cut ? 0 : -1.05 * k), dt, 12);
  }
  el.rotation.x = bend;
  gripOff(u, a, el, dual, o.thk);
}
/* the free hand itself: open, or the closed one round what it holds, its fingers square to the hilt (enemies/mesh.js bareArm
   builds both). Two-handed it is laid on the hilt, so it never closes beside it */
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), Qe = new THREE.Quaternion();
function across(a){ return Z.subVectors(P, a.position).addScaledVector(D, -Z.dot(D)).normalize(); }   // from the wrist to the hilt, square to it
function gripOff(u, a, el, dual, k){
  const h = u.offShut; if (!h || !u.offOpen) return;
  const shut = dual || k > 0.6;
  h.scale.setScalar(shut ? 1 : 1e-4); u.offOpen.scale.setScalar(shut ? 1e-4 : 1);
  if (!shut) return;
  h.position.set(0, -0.38, 0.03);
  if (dual){ h.quaternion.copy(Math.abs(dual.quaternion.w) >= Math.abs(Qa.copy(dual.quaternion).multiply(FLIP).w) ? dual.quaternion : Qa); return; }
  across(a); _x.crossVectors(D, Z);
  Qe.copy(a.quaternion).multiply(el.quaternion).invert();
  h.quaternion.setFromRotationMatrix(_m.makeBasis(_x, D, Z)).premultiply(Qe);
  _x.copy(P).sub(a.position).applyQuaternion(Qa.copy(a.quaternion).invert()).sub(el.position).applyQuaternion(Qa.copy(el.quaternion).invert());
  h.position.lerp(_x, Math.min(1, (k - 0.6) / 0.3));
}

/* THE FIST ON THE HILT — a saber foe's fingers (enemies/mesh.js arm: the 'fist' bone) close round its hilt, and the hilt
   is a slot of its own the wrist tips and a form turns over (updateStance above, a bind, a clash). So each frame the fist
   turns with it: the hilt never leaves the fingers at an angle through them. The fingers' ring is the same either way
   along the hilt, so of the hilt's turn and the turn half way round from it the fist takes whichever bends the hand
   least (a reverse grip is the hilt turned over in the same fist, not the hand turned back on the wrist). A hilt out
   of the hand (on the belt, thrown) lets the fist rest. Run from enemies/upper.js after the arm and its stance. */
const FLIP = new THREE.Quaternion(1, 0, 0, 0), Qa = new THREE.Quaternion();
export function fistFollow(u){
  const f = u.fist, s = u.saber;
  if (!f) return;
  if (!s || s.parent !== f.parent || !s.visible){ f.quaternion.identity(); return; }
  Qa.copy(s.quaternion).multiply(FLIP);
  f.quaternion.copy(Math.abs(s.quaternion.w) >= Math.abs(Qa.w) ? s.quaternion : Qa);
}
