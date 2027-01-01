// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The bladed-weapon pose driver: guards and keyframed swings for the Jedi saber (both grips) and the Mando's darksaber.
// Poses come from data/poses.js as hand positions + blade directions in chest space; this solves them onto the rig.

import { STANCE_LIFE } from '../../data/stance-life.js';
import { ONE_HAND } from '../../data/one-hand.js';
import { TWO_HANDS } from '../../data/two-hands.js';
import { behindHead } from './windups.js';
import * as THREE from 'three';
import { G } from '../../state.js';
import { SABER_GUARDS, DUAL_GUARDS, SHOTO_GUARDS, SABER_SWINGS, SWING_STYLE, SWING_OFF, SABER_DEFLECTS, SWING_VARIANTS, SWING_SPIN_KEYS, SWING_KEY_LOOK, SWING_SHAPE } from '../../data/poses.js';
import { AIR_GUARDS } from '../../data/agility.js';
import { CUT_ANGLE } from '../../data/stances.js';
import { DIM } from '../model/rig.js';
import { poseNow, relRot, solveArm, solveArmClear, reachCost, bodyCost, BODY_FIT, WRIST_RATE, WRIST_LIMITS, SWORD_WRIST, SECOND_WRIST, LOOSE_WRIST, holdAim, gripAt, fistTo, pointInChest, wristInChest, axisInChest, slerpDir, arcLerp } from './ik.js';
import { girdle, shoulderFor } from './girdle.js';
import { holdIn, HOLD } from './cut-hold.js';
import { planArm } from './arm-plan.js';
import { steerSolve } from './steer.js';
import { STAFF, hiltTurn, saberFistAt } from '../model/weapons.js';
import { SWING_WEIGHT } from '../../data/swing-weight.js';
import { strikeReach, cutCurve, cutHand, cutBlade, legLength } from './cut-curve.js';
import { wayRound, goRound, wheelBy, WHEEL } from './way-round.js';
import { blockCover } from './blocks.js';
import { bindHands } from './bind.js';
import { splitStand, splitAt, splitNear } from './split-guard.js';
import { guardTired } from '../jedi/guard-tire.js';
import { TIRE_YOURS } from '../../data/duel-tire.js';
import { BACK_GUARD, SPLIT_GUARD } from '../../data/two-blades.js';
import { STAGGER } from '../../data/heavy-stagger.js';
import { staggerK } from '../jedi/stagger.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const PIVOT = new THREE.Vector3(0, 0.12, 0.04);   // the arc centre of a cut: between the shoulders, a touch forward
const OFF_REST = new THREE.Vector3(-0.3, -0.42, 0.12), OFF_POLE = new THREE.Vector3(-0.55, -0.8, -0.25);
const Y = new THREE.Vector3(0, 1, 0);
const _t = new THREE.Vector3(), _p = new THREE.Vector3(), _ax = new THREE.Vector3(), _grip = new THREE.Vector3();
/* THE PROPELLER — a saber staff wheels about the middle of its long hilt, not about the fist: the hands pass it round
   between them, so as the staff turns the fist rides a small circle about the hilt's middle (STAFF_MID back down the
   hilt from it). `shiftToMid` moves the hand by however far the blade turned from `from`, keeping that middle still. */
const STAFF_MID = 0.2;
const _wd = new THREE.Vector3(), _wf = new THREE.Vector3();
export const shiftToMid = (hand, from, to) => hand.addScaledVector(to, STAFF_MID).addScaledVector(from, -STAFF_MID);

// cache the data as vectors once
const vecOff = o => o && { hand: V(o.hand), pole: V(o.pole || [-0.55, -0.8, -0.25]).normalize(), sway: o.sway ?? 1 };   // sway: how much of the stride a free hand picks up (0 = held still, tucked)
const vecPose = p => p && ({ ...p, hand: V(p.hand), blade: V(p.blade).normalize(), pole: V(p.pole || [0.55, -0.8, -0.25]).normalize(),
  off: vecOff(p.off), offMove: vecOff(p.offMove), offFight: vecOff(p.offFight), offBlade: p.offBlade ? V(p.offBlade).normalize() : null, via: p.via && V(p.via).normalize() });
/* JAR'KAI (data/forms.js jarkai): the off hand holds a saber of its own. A pose names where it points (offBlade); a pose
   that doesn't (an air guard, a catch) has it MIRROR the main blade across the body, so both blades read as a pair. */
const mirror = (v, out) => out.set(-v.x, v.y, v.z);
const _mo = new THREE.Vector3(), _mb = new THREE.Vector3();
const dualIn = (held) => !!(held && held.off && held.root && held.root.userData.dual);
/* JAR'KAI holds each hand in its own grip (data/forms.js DUAL_GRIPS): the off hand's grip, read off its hilt, and the
   off hand's half of a guard, taken from that grip's guard for the same form and key (ready, block, block2) */
export const offGripIn = (held, grip) => dualIn(held) && held.off.root ? (held.off.root.userData.gripTo === 0 ? 'reverse' : 'regular') : grip;
const DUAL_G = {};
for (const k in DUAL_GUARDS){ DUAL_G[k] = {}; for (const key in DUAL_GUARDS[k]) DUAL_G[k][key] = { ...vecPose(DUAL_GUARDS[k][key]), mixed: true }; }
// a shoto in the off hand (model/weapons.js fitOffBlade) has a few guards of its own (data/poses.js SHOTO_GUARDS)
const shotoIn = (held) => dualIn(held) && !!held.off.kind && held.off.kind.len < 1;
const SHOTO_G = {};
for (const k in SHOTO_GUARDS){ SHOTO_G[k] = {}; for (const key in SHOTO_GUARDS[k]) SHOTO_G[k][key] = { ...vecPose(SHOTO_GUARDS[k][key]), mixed: true }; }
// the guard set a hand pose is drawn from: the grip's for the form, with a mixed-grip Jar'Kai's own guards laid over it,
// and a shoto's over those
export function guardSet(held, grip, form){
  const G0 = (GUARDS[grip] && (GUARDS[grip][form] || GUARDS[grip].niman)) || GUARDS.regular.niman;
  const og = offGripIn(held, grip), D = og !== grip && DUAL_G[grip + '/' + og];
  const T = shotoIn(held) && SHOTO_G[grip + '/' + og];
  if (!D && !T) return G0;
  const k = grip + '/' + og + '/' + form + (T ? '/shoto' : '');
  return MIXED_SETS[k] || (MIXED_SETS[k] = { ...G0, ...D, ...T });
}
const MIXED_SETS = {};
function offGuard(held, grip, form, G0, g){
  const og = offGripIn(held, grip);
  if (og === grip || g.mixed) return g;
  const O = GUARDS[og] && GUARDS[og][form];
  if (!O) return g;
  return g === G0.block2 ? O.block2 || O.block : g === G0.block ? O.block : g === G0.ready ? O.ready : g === G0.calm ? O.calm || O.ready : g;
}
const GUARDS = {}, SWINGS = {};
for (const g in SABER_GUARDS){ GUARDS[g] = {}; for (const f in SABER_GUARDS[g]) GUARDS[g][f] = { ready: vecPose(SABER_GUARDS[g][f].ready), calm: vecPose(SABER_GUARDS[g][f].calm), block: vecPose(SABER_GUARDS[g][f].block), block2: vecPose(SABER_GUARDS[g][f].block2) }; }
const AIR = {};
for (const g in AIR_GUARDS){ AIR[g] = {}; for (const f in AIR_GUARDS[g]){ AIR[g][f] = {}; for (const k in AIR_GUARDS[g][f]) AIR[g][f][k] = vecPose(AIR_GUARDS[g][f][k]); } }
/* an agility guard (data/agility.js AIR_GUARDS) for this grip and form, or null to keep the form's ready guard. A form
   without its own (the newer forms) borrows the same grip's Niman, Ataru or Djem So pose for that key, so it still
   hangs from a ledge with its hands up or hammers down with the blade raised. */
const AIR_BORROW = ['niman', 'ataru', 'djemso'];
export function airGuard(grip, form, key, held = null){
  if (!key || !AIR[grip]) return null;
  // Jar'Kai with the hands in different grips has its own (data/agility.js AIR_GUARDS 'regular/reverse')
  const og = offGripIn(held, grip), M = og !== grip && AIR[grip + '/' + og];
  if (M && M[form] && M[form][key]) return M[form][key];
  const A = AIR[grip];
  if (A[form] && A[form][key]) return A[form][key];
  if (form === 'darksaber') return null;
  for (const f of AIR_BORROW) if (A[f] && A[f][key]) return A[f][key];
  return null;
}
for (const g in SABER_SWINGS){ SWINGS[g] = {}; for (const p in SABER_SWINGS[g]) SWINGS[g][p] = SABER_SWINGS[g][p].map(vecPose); }
SWINGS.two = { ...SWINGS.regular };   // (the forward grip with both hands on the hilt: data/two-hands.js)
for (const p in TWO_HANDS) SWINGS.two[p] = TWO_HANDS[p].map(vecPose);
SWINGS.one = { ...SWINGS.regular };   // (…and with one: data/one-hand.js)
for (const p in ONE_HAND) SWINGS.one[p] = ONE_HAND[p].map(vecPose);
/* ANGLE CUTS (data/stances.js CUT_ANGLE): the keyframes of a cut from `ang` degrees, blended between the tuned cuts
   either side of it on the clock and lifted or dropped for its height. The reverse grip takes the nearest tuned cut. */
const D2R = Math.PI / 180;
const HEIGHT_ID = { left: { high: 'leftHigh', low: 'leftLow' }, right: { high: 'rightHigh', low: 'rightLow' } };
// the anchors either side of `ang` on the clock, and how far it sits between them
function anchorsOf(ang){
  const A = CUT_ANGLE.anchors;
  ang = ((ang % 360) + 360) % 360;
  let i = A.length - 1;
  while (i > 0 && A[i][0] > ang) i--;
  const [a0, id0] = A[i], [n1, id1] = A[(i + 1) % A.length], a1 = n1 <= a0 ? n1 + 360 : n1;
  return { ang, id0, id1, t: (ang - a0) / (a1 - a0) };
}
// the tuned cut nearest `ang` at height h (the reverse grip's angle cuts): its key id in the set
function nearestId(set, ang, h){
  const { id0, id1, t } = anchorsOf(ang), id = t < 0.5 ? id0 : id1, hid = HEIGHT_ID[id] && HEIGHT_ID[id][h];
  return set[hid] ? hid : set[id] ? id : 'right';
}
function angleKeys(set, grip, ang, h){
  if (grip !== 'regular'){ const id = nearestId(set, ang, h); return grip === 'reverse' ? reverseHeight(set[id], id, id, h) : set[id]; }
  const { id0, id1, t } = anchorsOf(ang);
  ang = ((ang % 360) + 360) % 360;
  const k0 = set[id0], k1 = set[id1], off = CUT_ANGLE[h];
  const w = CUT_ANGLE.vert + (1 - CUT_ANGLE.vert) * Math.abs(Math.cos(ang * D2R));
  // (the side the blade leaves by, of the two: one that names none goes straight)
  const by = k => k[2].via || slerpDir(k[1].blade, k[2].blade, 0.5, new THREE.Vector3());
  return k0.map((p, j) => {
    const q = k1[j], hand = p.hand.clone().lerp(q.hand, t), blade = p.blade.clone().lerp(q.blade, t), via = j === 2 && (p.via || q.via) ? by(k0).clone().lerp(by(k1), t) : undefined;
    if (off){ hand.y += off[j][0] * w; blade.y += off[j][1] * w; if (via) via.y += off[j][1] * w; }
    return { hand, blade: blade.normalize(), via: via && via.normalize(), twist: p.twist + (q.twist - p.twist) * t };
  });
}
/* a reverse-grip cut's keys at the height it was aimed at (CUT_ANGLE.rev). `id` is the cut picked for the angle, before a
   variant took its place: a high cut's variant is drawn at chest height, so it is lifted the whole way. */
function reverseHeight(keys, kid, id, h, form){
  const O = CUT_ANGLE.rev[h], own = HEIGHT_OWN[id] === h && kid === id;
  if (!O) return keys;
  return keys.map((p, j) => {
    const [dy, by] = (own ? O.tuned : /^rise/.test(kid) ? O.rise : O.cut)[j], hand = p.hand.clone(), blade = p.blade.clone();
    hand.y += dy; blade.y += by;
    if (h === 'high' && j === 1) hand.y += CUT_ANGLE.rev.form[form] || 0;
    return { ...p, hand, blade: blade.normalize() };
  });
}
/* a cut's three keys pulled into the form's own shape (data/poses.js SWING_SHAPE). `pid` is the cut's id */
const NO_SHAPE = { thrust: 1, back: 1, stab: 1 };
function formShape(keys, form, pid, two){
  const Q = SWING_SHAPE[form];
  if (!Q || NO_SHAPE[pid]) return keys;
  const [C, S, F] = keys, out = [C, S, F];
  if (Q.k){
    const over = THREE.MathUtils.clamp(C.hand.x / 0.25, -1, 1), high = THREE.MathUtils.smoothstep(C.hand.y, -0.15, 0.2), k = Q.k * high;
    // (from the far side the hand only comes half as far across, so the arm isn't folded over the chest)
    const hand = _t.set(Q.hand[0] * (over < 0 ? over * 0.6 : over), Q.hand[1], Math.max(Q.hand[2], over < 0 ? 0.24 : -1));
    if (two) hand.set(Math.sign(hand.x) * Math.min(Math.abs(hand.x), over < 0 ? 0.12 : 0.23), hand.y, Math.max(hand.z, C.hand.z));   // (both hands on it: in front of him, where the second one reaches)
    const blade = _p.set(Q.blade[0] * over, Q.blade[1], Q.blade[2]).normalize();
    out[0] = { ...C, hand: C.hand.clone().lerp(hand, k), blade: slerpDir(C.blade, blade, k, new THREE.Vector3()) };
  }
  if (Q.stop) out[2] = { ...F, hand: arcLerp(S.hand, F.hand, 1 - Q.stop, PIVOT, new THREE.Vector3()), blade: slerpDir(S.blade, F.blade, 1 - Q.stop * 0.7, new THREE.Vector3()), twist: S.twist + (F.twist - S.twist) * (1 - Q.stop) };
  return out;
}
const HEIGHT_OWN = { leftHigh: 'high', rightHigh: 'high', leftLow: 'low', rightLow: 'low' };
const OFF_KEYS = { fore: SWING_OFF.fore.map(vecOff), back: SWING_OFF.back.map(vecOff), revBack: SWING_OFF.revBack.map(vecOff) };   // (data arrays → vectors once)
const DEFLECTS = {};
for (const g in SABER_DEFLECTS){ DEFLECTS[g] = {}; for (const z in SABER_DEFLECTS[g]) DEFLECTS[g][z] = SABER_DEFLECTS[g][z].map(p => ({ ...vecPose(p), flick: V(p.flick || [0, 0, 0]) })); }

const TWIRL_AXIS = new THREE.Vector3(0.25, 0, 1).normalize();   // a wheel in front of the chest, just canted
const TWIRL_OFF = new THREE.Vector3(-0.5, 0.02, 0.18);   // where a two-handed wheel's free hand goes (the saber staff)
const easeOut = t => 1 - (1 - t) * (1 - t);
const DEF_POLE = new THREE.Vector3(0.55, -0.8, -0.25).normalize();
const REV_ROUND = -0.2;   // a reverse stroke whose blade turns further than this (dot of chamber and strike) goes round level
const HEAVY_LOOK = SWING_WEIGHT.look;
const WRIST_SNAP = 32, WHIRLED = 0.8;   // rad/s: how fast the wrists turn over in a cut; and by how much less than usual while the weapon is whirled, going round in the fingers instead
const NEAT = 0.35;   // how much of a form's own stretch of the chamber and the follow-through a cut in the forward grip takes (its keys are drawn where the arms carry them)
const ARM_MOST = 46;   // the fastest a swinging arm goes round its shoulder on the way to the strike (rad/s)
const WIND = 3;   // how early the wind-up gets to its chamber (higher: sooner, and it stands there waiting)
const SPUN = { tc: 0.22, ts: 0.4, tf: 0.68 }, WHEELED = { tc: 0.22, ts: 0.33, tf: 0.68 };   // (a cut the body turns into; one the saber staff is wheeled into)
const COIL_HOLD = 0.22;   // the share of the stroke's time the blade hangs at the top of the chamber before it goes
/* A CUT IS ONE MOTION, not a bat swung at a ball (data/poses.js SWING_STYLE: load, accel, lag, recover):
   the wind-up eases into a chamber loaded a little deeper than its key, so the hang at the top is a slow settle, never a
   dead stop. The stroke accelerates into contact and CARRIES THROUGH: the follow-through leaves the strike at the speed
   the blade arrived with and bleeds it off over the rest of the arc, instead of slamming to a halt on contact. The wrist
   leads: the hilt starts the stroke with the tip trailing, the tip whips past at contact and leads out into the
   follow-through. The recovery flows back toward the guard and hands over at the speed the guard picks it up at. */
const B_MOST = 7;   // how hard the follow-through may brake (higher: it is all over in a frame or two and the blade hangs there)
/* …AND NEVER STOPS: the way back toward the guard begins ROLL of the way through the follow-through, laid over the end of it,
   so the blade rounds the far end of the cut and flows on instead of standing there; it follows the hilt round (TRAIL, the
   share of the way back it sets off late), which opens the turn into a small loop. A cut that follows straight on takes up
   the hand's and the blade's own speed as it starts (CARRY) and bends it into the wind-up. */
const ROLL = 0.28, TRAIL = 0.14, CARRY = 7;
const TIP = 0.9;   // where along the blade the eye follows (the tip's travel sets the stroke's speed)
const powIn = (x, e) => Math.pow(x, e), powOut = (x, e) => 1 - Math.pow(1 - x, e);
/* the wind-up's ease: like powOut (quick off the mark, a long slow settle into the chamber) but leaving at rest: powOut
   leaves at e times the leg's average speed on its first frame, so every cut opened with the arm snapping into motion.
   This one's speed rises from nothing to its peak a third of the way (e = 3), then settles as before. */
const windOut = (x, e) => 1 - Math.pow(1 - x, e) * (1 + e * x);
// a Hermite ease from rest that leaves at slope m1 (≤ 3 keeps it from overshooting)
const settle = (x, m1) => x * x * (3 - 2 * x) + (x * x * x - x * x) * m1;
const GUARD_RATE = 9;   // guardPose's own blend rate, which the recovery hands over to

/* live, smoothed pose state (chest space) */
export const saberPose = {
  live: false,
  hand: new THREE.Vector3(), blade: new THREE.Vector3(0, 1, 0), pole: new THREE.Vector3(0.55, -0.8, -0.25),
  off: new THREE.Vector3().copy(OFF_REST), offPole: new THREE.Vector3().copy(OFF_POLE), two: 0,
  vh: new THREE.Vector3(), vb: new THREE.Vector3(), wasH: new THREE.Vector3(), wasB: new THREE.Vector3(), vo: new THREE.Vector3(), vob: new THREE.Vector3(), wasO: new THREE.Vector3(), wasOb: new THREE.Vector3(),   // how fast the pose's hand and blade are going (chest space, /s), and where they were last frame
  twist: 0, follow: 0, lean: 0,   // (follow: the chest's extra turn after a hand gone to the far side, `follow` below)
 
  room: new THREE.Vector3(), offRoom: new THREE.Vector3(), reach: 1,   // how far the hilt (and Jar'Kai's off hilt) is brought out in front so the arms clear the body (roomFor); reach: how much of `two` the off hand can make (it lets go where no room can be made)
  offBlade: new THREE.Vector3(0, 1, 0),   // Jar'Kai: which way the off hand's saber points (chest space)
  ride: 0, sprung: false, vtwo: 0, soft: 0, asks: 0, shut: false, whirl: 0,   // the hands go after their pose on a spring (HANDS): for how much longer (s), and now; how fast the second hand comes or goes; how softly the elbows straighten; whether this pose has both hands on the hilt, and whether there is no way to it for the second (poseArms); how fast the weapon is whirled (0..1)
  met: false,       // it is on a foe's blade: the arms are there at once (anim/inertia.js)
  stroke: false,    // the blade is between its chamber and the end of its follow-through (anim/inertia.js)
  offLive: false,   // Jar'Kai: the off hand's follow-up is in its stroke right now (jedi/bladehit.js cuts with it)
  palm: 0,   // how open the free hand is held (1: the flat Force palm of Niman's reaching guard), for the fingers
  gaze: 0,   // how much of the upper body's turn the head undoes, so a side-on guard (Soresu) still looks at the foe
  sink: 0,   // how much lower the hips settle in this guard (the mixed-grip Jar'Kai block drops its base)
  roll: 0, rollWant: 0,   // in a reverse-grip cut: how far the blade rolls under the fist rather than past the knuckles (reverseWrist)
  clear: new THREE.Vector3(), offClear: new THREE.Vector3(), vc: new THREE.Vector3(), voc: new THREE.Vector3(),   // how far the body turns the blade (and Jar'Kai's off blade) off the pose's own line (clearEase), and how fast that changes
  far: 0,   // in a cut: how far from its shoulder a wrist may go this moment (anim/cut-hold.js); 0 in a guard
  past: 0,   // 1 in a cut, running out over the moment after it, while the blade still settles into the guard (offFloor)
  twoPole: new THREE.Vector3(-0.6, -0.8, 0), twoOwn: 0, offShown: new THREE.Vector3(-0.6, -0.8, 0), offRig: null, offNew: false, offPlan: false, cut: null,   // the second hand's elbow as the cut has it, how much of a say that gets, and the one it had last frame
  homeT: 0,   // s still to go of an unhurried start home, from the staff laid back or a saber held out on its own (guardPose)
  cross: 0, crossWant: 0,   // a two-handed cut carried across to the weapon side holds the hilt further out in front (SWING_STYLE.cross)
};

/* the held weapon: { node, axis } — axis is the blade direction in the node's own frame (flips with the grip) */
function bladeAxis(held, out){
  if (held.root) return out.copy(Y).applyQuaternion(held.root.quaternion);
  return out.copy(Y);
}

/* Seed the pose from wherever the arm currently is, so blending in from an FK pose (Force cast, mend…) is smooth. */
function seed(R, held){
  wristInChest(R.chest, R.armR, saberPose.hand);
  axisInChest(R.chest, held.node, bladeAxis(held, _ax), saberPose.blade);
  wristInChest(R.chest, R.armL, saberPose.off);
  saberPose.twist = R.chest.rotation.y; saberPose.follow = 0;
  saberPose.wasH.copy(saberPose.hand); saberPose.wasB.copy(saberPose.blade); saberPose.vh.set(0, 0, 0); saberPose.vb.set(0, 0, 0);
  saberPose.wasO.copy(saberPose.off); saberPose.wasOb.copy(saberPose.offBlade); saberPose.vo.set(0, 0, 0); saberPose.vob.set(0, 0, 0);
  saberPose.two = 0;
  saberPose.live = true;
}

/* IN A JUMP, A STEP, A DASH OR A FLIP THE HANDS GO AFTER THEIR POSE on a spring (`w`: how closely at most, `per`: for each share of the guard's own rate). A plain
   blend, or keys a few hundredths of a second apart, had a hand off at full speed in one frame and standing still in the next; on the spring it sets off at the speed
   it had, swings after the body a moment late, and comes to rest over a few frames. It holds for `after` seconds more, on the way back into the guard */
const HANDS = { w: 60, per: 18, most: 14, after: 0.25, two: 28, clear: 40, soft: 0.06 };   // (two: how quickly the second hand leaves the hilt or takes it; clear: how quickly the blade turns out of the body; soft: how far short of straight an elbow begins to slow, chest space)
function springTo(p, v, to, dt, w){
  const e = Math.exp(-w * dt); _s.subVectors(p, to); _w.copy(v).clampLength(0, HANDS.most).addScaledVector(_s, w).multiplyScalar(dt);
  return p.copy(to).addScaledVector(_s.add(_w), e);
}

/* GUARD — damp the live pose toward the form's ready or block guard. `sway` adds stride carriage while moving
   (sway.off swings a free off hand with the stride). `over` swaps in an agility guard (airGuard) for flips, dives,
   landings and the run; `rate` scales how fast the pose gets there. */
const _td = new THREE.Vector3(), TURNED = new WeakMap();   // (how far over the forearms are turned in a guard once they are in it: a cut comes home turned the same way, planArms)
const tipDrift = (b, a, w) => { _td.copy(b); _td.x += Math.cos(a * 0.6) * 0.05 * w; _td.y += Math.sin(a) * 0.06 * w; return _td.normalize(); };
export function guardPose(dt, R, held, grip, form, blocking, sway, over = null, rate = 1, spring = false){
  if (!saberPose.live) seed(R, held);
  const G0 = guardSet(held, grip, form);
  if (blocking && !wasBlocking && G0.block2) blockAlt = !blockAlt;
  wasBlocking = blocking;
  saberPose.far = 0; saberPose.cut = null; saberPose.twoOwn *= Math.max(0, 1 - dt * 9);
  const g = (!blocking && over) || (blocking ? (blockAlt && G0.block2) || G0.block : sway.calm && G0.calm || G0.ready);   // (a form can stand another way out of a fight)
  switchT = Math.max(0, switchT - dt);
  const slow = 1 - 0.8 * saberPose.homeT / HOME; rate *= slow; saberPose.homeT = Math.max(0, saberPose.homeT - dt);
  const k = Math.min(1, dt * (blocking ? 18 : switchT > 0 ? SWITCH_RATE : 9) * rate);
  _t.copy(g.hand); _t.y += sway.y; _t.z += sway.z;
  // two blades held out are never quite still: each hand rides its own slow round, the tips a little after it (`drift`)
  const dw = (g.drift || (!blocking && !over && STANCE_LIFE[form] ? STANCE_LIFE[form].point : 0)) * (sway.moving ? 0.3 : 1), d1 = G.gt * 1.15, d2 = d1 + 2.1;
  if (dw){ _t.y += Math.sin(d1) * 0.016 * dw; _t.x += Math.cos(d1 * 0.6) * 0.012 * dw; }
  // an air guard can whirl the weapon (data/agility.js 'wheel': `wheel` turns a second about `axis`, in chest space):
  // the target spins and the pose chases it fast, the staff turning about its middle
  let wd = null;
  if (g.wheel){
    wheelA += dt * g.wheel * Math.PI * 2;
    wd = _wd.copy(g.blade).applyAxisAngle(g._axis || (g._axis = V(g.axis || [1, 0, 0]).normalize()), wheelA);
    shiftToMid(_t, g.blade, wd);
  } else wheelA = 0;
  // mid-switch the blade swings out round the weapon side, never across the body or face
  const out = switchT > 0 ? Math.sin(Math.PI * switchT / SWITCH_TIME) : 0;
  if (out){ _t.x += 0.12 * out; _t.z += 0.08 * out; }
  const w = blocking || !(dt > 0) ? 0 : spring ? Math.min(HANDS.w, HANDS.per * rate) : saberPose.ride > 0 ? HANDS.per * rate : 0;
  saberPose.ride = spring ? HANDS.after : Math.max(0, saberPose.ride - dt);
  saberPose.sprung = w > 0; saberPose.soft += ((spring ? HANDS.soft : 0) - saberPose.soft) * Math.min(1, dt * 14);
  if (w) swingTo(saberPose.hand, saberPose.vh, _t, dt, w, 1); else roundShoulder(saberPose.hand, _t, k, 1);
  if (w && !wd && !out && !dw) springTo(saberPose.blade, saberPose.vb, g.blade, dt, w).normalize();
  else if (wd) slerpDir(saberPose.blade, wd, Math.min(1, dt * 30), saberPose.blade);
  else slerpDir(saberPose.blade, out ? _ax.copy(g.blade).addScaledVector(OUTX, SWITCH_OUT * out).normalize() : dw ? tipDrift(g.blade, d1 - 0.7, dw) : g.blade, k, saberPose.blade);
  saberPose.pole.lerp(g.pole, k).normalize();
  saberPose.asks = g.two ? 1 : 0; const onIt = g.two && !(w && saberPose.shut) ? 1 : 0;   // (no way to the hilt for it just now: it doesn't set off)
  if (w){ const c = HANDS.two, e = Math.exp(-c * dt), x = saberPose.two - onIt, j = (saberPose.vtwo + c * x) * dt; saberPose.two = Math.min(1, Math.max(0, onIt + (x + j) * e)); saberPose.vtwo = (saberPose.vtwo - j * c) * e; }
  else { saberPose.two += (onIt - saberPose.two) * Math.min(1, dt * 14 * slow); saberPose.vtwo = 0; }
  // a guard can rest its free hand while idle and bring it up as soon as the hero moves (offMove) or a fight is on (offFight)
  const gO = offGuard(held, grip, form, G0, g);   // (Jar'Kai with the hands in different grips)
  const off = (sway.fight && gO.offFight) || (sway.moving && gO.offMove) || gO.off;
  if (off){
    _p.copy(off.hand); if (dw){ _p.y += Math.sin(d2) * 0.016 * dw; _p.x += Math.cos(d2 * 0.6) * 0.012 * dw; } if (sway.off){ const so = sway.off * off.sway; _p.z += so; _p.y += Math.abs(so) * 0.3; }
    if (w) swingTo(saberPose.off, saberPose.vo, _p, dt, w, -1); else roundShoulder(saberPose.off, _p, Math.min(1, dt * 8 * rate), -1);
    saberPose.offPole.lerp(off.pole, k).normalize();
  }
  if (dualIn(held) && w && !dw && gO.offBlade){ springTo(saberPose.offBlade, saberPose.vob, gO.offBlade, dt, w).normalize(); saberPose.offLive = false; }
  else if (dualIn(held)){ slerpDir(saberPose.offBlade, gO.offBlade ? (dw ? tipDrift(gO.offBlade, d2 - 0.7, dw) : gO.offBlade) : mirror(saberPose.blade, _mo), k, saberPose.offBlade); saberPose.offLive = false; }
  saberPose.whirl += ((over && g.whirl || 0) - saberPose.whirl) * Math.min(1, dt * 30);
  saberPose.palm += ((g.palm && off === g.off ? g.palm : 0) - saberPose.palm) * Math.min(1, dt * 8);
  saberPose.gaze += ((g.gaze || 0) - saberPose.gaze) * Math.min(1, dt * 9 * rate);
  saberPose.sink += ((g.sink || 0) - saberPose.sink) * Math.min(1, dt * 8 * rate);
  saberPose.twist += ((g.twist || 0) - saberPose.twist) * Math.min(1, dt * 9 * rate);
  saberPose.lean += ((g.lean || 0) - saberPose.lean) * Math.min(1, dt * 10 * rate);
  if (!blocking && !over && saberPose.hand.distanceToSquared(_t) < 1e-3) TURNED.set(g, [R.armR.wr.userData._holdTa, R.armL.wr.userData._holdTa]);
  if (SPLIT.t > 0 && !blocking) splitPose(dt, held);   // the staff pulled apart into two sabers, or the two locked into one
  return { torso: g.torso || 0 };
}

/* ROUND THE SHOULDER, NOT THROUGH IT: a hand on its way from up in front to trailing behind (a cut let go of on the run) goes straight past its own shoulder,
   the arm folds up on itself there and its elbow is thrown from one side to the other. On its way (`k` of it this frame) it keeps this far off (chest space), or
   as near as the hold it is going to; one that is nearer already comes away from there bit by bit */
const FOLDED = 0.34;
const shoulderAt = side => _w.set(DIM.shX * side, DIM.shY, 0);
function roundShoulder(p, to, k, side){ const from = shoulderAt(side).distanceTo(p); offShoulder(p.lerp(to, k), to, from, side); }
function swingTo(p, v, to, dt, w, side){ const from = shoulderAt(side).distanceTo(p); offShoulder(springTo(p, v, to, dt, w), to, from, side); }
function offShoulder(p, to, from, side){
  shoulderAt(side);
  const least = Math.min(FOLDED, _w.distanceTo(to), from + 0.04), d = _s.subVectors(p, _w).length();
  if (d >= least) return;
  _s.x += side * 0.04; p.copy(_w).addScaledVector(_s.normalize(), least);
}

/* SWITCH — changing form or grip turns the saber straight into the new guard in one quick, efficient rotation
   (the guard blend runs much faster for a moment) instead of drifting there. */
const SWITCH_TIME = 0.22, SWITCH_RATE = 24;   // seconds the fast blend lasts; its rate (the guard's own is 9)
const GRIP_TURN = Math.PI / 0.16;   // rad/s the hilt turns over in the fingers on a grip change (half a turn in 0.16 s)
const SWITCH_OUT = 1.1, OUTX = new THREE.Vector3(1, 0, 0);   // how far out to the weapon side the blade swings mid-switch
let switchT = 0, wheelA = 0;
// a form with a second block (block2, Makashi) alternates between the two each time the guard goes up
let blockAlt = true, wasBlocking = false;
export function startSwitch(){ switchT = SWITCH_TIME; }
/* THE POSE'S OWN MEMORY (the blend of a switch, the wheel, the block it last used, the split), handed over when someone
   else's figure is posed with this code for a moment (player/stand-in.js): returns what was here, puts `o` in its place */
export function saberMemo(o){
  const was = { switchT, wheelA, blockAlt, wasBlocking, split: { t: SPLIT.t, dur: SPLIT.dur, mode: SPLIT.mode } };
  if (o){ switchT = o.switchT; wheelA = o.wheelA; blockAlt = o.blockAlt; wasBlocking = o.wasBlocking; Object.assign(SPLIT, o.split); }
  return was;
}
/* THE SPLIT AND THE JOIN (the saber staff and Jar'Kai, Maul's and Ventress's way): switching between them, the hilt is
   brought level across the chest in both hands and pulled apart into two sabers, or the two are swung together and
   locked end to end into the staff (player/jedi/stance.js swaps the weapon on the beat). Chest space: x out to the right. */
export const SPLIT = { t: 0, dur: 0, mode: null };
const SPLIT_POSE = {
  together: { hand: [0.07, 0.02, 0.4], blade: [1, 0.04, 0.05], off: [-0.07, 0.02, 0.4], offBlade: [-1, 0.04, 0.05] },
  apart:    { hand: [0.46, 0.12, 0.3], blade: [0.55, 0.75, 0.2], off: [-0.46, 0.12, 0.3], offBlade: [-0.55, 0.75, 0.2] },
};
export function startSplit(mode, dur){ SPLIT.t = SPLIT.dur = dur; SPLIT.mode = mode; }
export const splitBeat = (mode) => mode === 'join' ? 0.5 : 0.42;   // the share of the move where the hilt parts (or locks)
function splitPose(dt, held){
  SPLIT.t = Math.max(0, SPLIT.t - dt);
  const p = 1 - SPLIT.t / SPLIT.dur, b = splitBeat(SPLIT.mode);
  const P = (SPLIT.mode === 'join' ? p >= b : p < b) ? SPLIT_POSE.together : SPLIT_POSE.apart;
  const kk = Math.min(1, dt * 22);
  saberPose.hand.lerp(_t.set(P.hand[0], P.hand[1], P.hand[2]), kk);
  slerpDir(saberPose.blade, _ax.set(P.blade[0], P.blade[1], P.blade[2]).normalize(), kk, saberPose.blade);
  saberPose.off.lerp(_p.set(P.off[0], P.off[1], P.off[2]), kk);
  if (dualIn(held)){ slerpDir(saberPose.offBlade, _mo.set(P.offBlade[0], P.offBlade[1], P.offBlade[2]).normalize(), kk, saberPose.offBlade); saberPose.offLive = false; }
}

/* KEEP CLEAR — the blade never passes through the hero. The body is an upright elliptic column in chest space (a
   narrower one for the head); a hand inside it is pushed out, and a blade crossing it is turned out around the hand
   by how deep its deepest point sits. Runs on every pose (guards, cuts, form and grip switches, the blends between them). */
const BODY_RX = 0.3, BODY_RZ = 0.24, BODY_LO = -1.5, BODY_TOP = 0.36, HEAD_R = 0.2, HEAD_TOP = 0.8, BLADE_LEN = 1.55;   // (HEAD_TOP: over the crown of the Blender head, so a fist raised over it is kept off the skull)
const _n = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3(), _ch = new THREE.Vector3(), _cd = new THREE.Vector3();
// how deep a point sits inside the body (0 = outside), with the way out (level) in _n
function depth(p){
  if (p.y < BODY_LO || p.y > HEAD_TOP) return 0;
  const head = p.y > BODY_TOP, rx = head ? HEAD_R : BODY_RX, rz = head ? HEAD_R : BODY_RZ;
  const q = Math.hypot(p.x / rx, p.z / rz);
  if (q >= 1) return 0;
  if (q < 1e-4) _n.set(0, 0, 1); else _n.set(p.x / (rx * rx), 0, p.z / (rz * rz)).normalize();
  return (1 - q) * Math.min(rx, rz);
}
// (the same test for anyone else keeping a blade out of the body: anim/bladeclear.js) — the depth, with the way out in `out`
export function bodyDepth(p, out){ const d = depth(p); if (d > 0) out.copy(_n); return d; }
/* `far`: the saber staff's second blade, which leaves the far end of the hilt the other way (STAFF.end below the fist,
   as long as the first): it is kept out of the body too, the staff turning about the fist to clear whichever end is in. */
const FAR_LEN = STAFF.end + 1.3;
function keepClear(h, d, far = false){
  const dh = depth(h);
  if (dh > 0) h.addScaledVector(_n, dh);
  for (let it = 0; it < (far ? 10 : 6); it++){
    let worst = 0, ws = 0;
    for (let s = 0.15; s <= BLADE_LEN; s += 0.1){
      const dp = depth(_s.copy(h).addScaledVector(d, s));
      if (dp > worst){ worst = dp; ws = s; _w.copy(_n); }
    }
    if (far){
      // the far end: a point s back along the hilt is pushed out by turning the staff the other way about the fist
      for (let s = 0.3; s <= FAR_LEN; s += 0.1){
        const dp = depth(_s.copy(h).addScaledVector(d, -s));
        if (dp > worst){ worst = dp; ws = -s; _w.copy(_n); }
      }
    }
    if (!worst) break;
    d.addScaledVector(_w, worst / ws).normalize();
  }
}

/* …AND OUT OF THE FLOOR: a deep lunge brings the fist down to his belt, and the staff's far end, or a blade swung low, with it. The hilt
   comes up a little and the blade is laid flatter, until its lower end clears the ground he stands on (`gap`; rig units and radians). It comes in
   softly, from `soft` over that, and gives up past `lift` and `turn`: a blade on its way through the upright would whip round to one side.
   In a cut and for `after` seconds past it, by `much` (0..1). `tip`: from the fist to the end of the blade, of the staff's near blade and of a reversed one */
const FLOOR = { gap: 0.03, soft: 0.12, lift: 0.2, share: 0.45, turn: 0.5, after: 0.7, tip: 1.72, near: 1.4, rev: 1.5 };
const _up = new THREE.Vector3();
function offFloor(R, h, d, far, rev, much = 1){
  const M = R.chest.matrixWorld.elements, s = _up.set(M[1], M[5], M[9]).length(), G = R.hips.parent && R.hips.parent.parent; if (!s || !G) return;   // (the hero himself: his feet are at its foot)
  _up.divideScalar(s);   // (the world's up, from the chest)
  const e = d.dot(_up), flat = Math.sqrt(Math.max(0, 1 - e * e)), long = e > 0 ? far ? FAR_LEN : 0 : far ? FLOOR.near : rev ? FLOOR.rev : FLOOR.tip;
  const x = FLOOR.gap - (h.dot(_up) + (M[13] - G.matrixWorld.elements[13]) / s - Math.abs(e) * long), w = FLOOR.soft;
  if (!long || x <= -w) return;
  let need = (x < w ? (x + w) * (x + w) / (4 * w) : x) * much;
  const up = Math.min(FLOOR.lift, need * FLOOR.share); h.addScaledVector(_up, up); need -= up;
  const a = Math.min(FLOOR.turn, need / (long * Math.max(0.3, flat))) * Math.min(1, flat / 0.35), E = Math.asin(THREE.MathUtils.clamp(e, -1, 1)) - Math.sign(e) * a;
  if (flat > 1e-3) d.addScaledVector(_up, -e).multiplyScalar(Math.cos(E) / flat).addScaledVector(_up, Math.sin(E)).normalize();
}

/* …AND NEVER JUMPS ROUND HIM: a blade laid back past the body is turned out of it to one side, and as the hand crosses the
   middle the way out is suddenly the other side. The turn-out is carried from one side to the other over a few frames
   (CLEAR_RATE, as much as it may change in a second) instead of on one; anything slower goes through untouched. */
const CLEAR_RATE = 36;
function clearEase(was, blade, out, dt, v){
  _s.subVectors(out, blade);
  if (saberPose.sprung && dt > 0){   // (in a jump, a step or a flip: by a spring, as the hands go. What it is late by, the hilt turns in the fist: anim/bladeclear.js)
    const w = HANDS.clear, e = Math.exp(-w * dt); _w.subVectors(was, _s); _wd.copy(v).addScaledVector(_w, w).multiplyScalar(dt);
    was.copy(_s).addScaledVector(_w.add(_wd), e); v.addScaledVector(_wd, -w).multiplyScalar(e); out.copy(blade).add(was).normalize(); return;
  }
  v.set(0, 0, 0); _s.sub(was);
  const d = _s.length(), most = CLEAR_RATE * dt;
  if (d > most) _s.multiplyScalar(most / d);
  was.add(_s); out.copy(blade).add(was).normalize();
}

/* THE LORE GRIP (data/poses.js SWING_STYLE hands): whether this cut is struck with both hands on the hilt. The form's
   `two` is its plain cut; `hands` names the moves that take the other hold (an alternating form's one-handed leap,
   lunge or flourish). The first move this cut is wins, in this order. */
const HAND_MOVES = [['fin', (sw, A) => A.fin], ['rip', sw => sw.riposte], ['mom', sw => !!sw.mom], ['air', sw => !!sw.air],
  ['spin', sw => !!sw.spin], ['back', sw => !!sw.back]];
export function swingHands(style, sw, A){
  const H = style.hands;
  if (H) for (const [m, is] of HAND_MOVES) if (H[m] !== undefined && is(sw, A)) return H[m];
  return !!style.two;
}

/* VARIANTS (data/poses.js SWING_VARIANTS) — the same cut struck again in a grip with a second take alternates between
   the two, the variant first. One toggle per grip and cut, so a string that comes back round to a cut plays the
   other take of it. */
const VAR_NEXT = {};
function variantOf(grip, id, set, off){
  const v = SWING_VARIANTS[grip] && SWING_VARIANTS[grip][id];
  if (!v || !set[v]) return id;
  const k = grip + (off ? ':off:' : ':') + id, alt = VAR_NEXT[k] !== false;
  VAR_NEXT[k] = !alt;
  return alt ? v : id;
}

/* WHERE A CUT IS at `k` of the swing: the hilt (`H`) and the blade (`B`) as the keys of one hand's track (`T`: trackOf) draw them. Asked every
   frame, and once ahead of time for the whole cut, to plan the arms (planArms) */
const AT = { ph: 0, a: null, b: null, t: 0, tb: 0, ta: 0, tw: 0, rx: 0, rt: 0 };
function cutAt(A, T, style, sw, held, k, H, B){
  const [C, S, F] = T.keys, L = T.load;
  const lag = style.lag || 0;
  // t: the hand's progress through this leg of the cut; tb: the blade's (the wrist leading, the tip trailing then whipping past)
  let a, b, t, tb, ta, tw, ph;
  if (k < A.go){
    // WIND-UP — eases into the loaded chamber; the hilt draws first and the tip follows it round
    ph = 0; a = T.start; b = L; const x = k / A.go;
    t = windOut(x, WIND); tb = windOut(x, A.wheeled ? WHEEL.ease : Math.max(1.6, WIND / (1 + lag * 0.5))); ta = T.start.twist; tw = C.twist;
  } else if (k < A.ts){
    // STROKE — accelerating into contact, the tip trailing the hilt until it whips through
    ph = 1; a = L; b = S; const x = (k - A.go) / (A.ts - A.go);
    t = powIn(x, A.a); tb = powIn(x, A.a * (1 + lag)); ta = C.twist; tw = S.twist;
  } else if (k < A.tf){
    // FOLLOW-THROUGH — carried on at the contact speed, the tip leading out, then bled off over the arc
    ph = 2; a = S; b = F; const x = (k - A.ts) / (A.tf - A.ts);
    t = powOut(x, A.b); tb = powOut(x, A.b * (1 + lag)); ta = S.twist; tw = F.twist;
  } else { ph = 3; a = S; b = F; t = tb = 1; ta = S.twist; tw = F.twist; }
  // RECOVERY — laid over the end of the follow-through (ROLL): the blade flows back toward the guard, the tip after the
  // hilt, and is still travelling as the guard takes it over
  const rx = Math.max(0, (k - A.back) / (1 - A.back)), rt = A.rec * settle(rx, A.recM), rb = A.rec * settle(Math.max(0, (rx - A.trail) / (1 - A.trail)), A.recM);
  if (ph) cutHand(T.curve, a, b, Math.min(ph, 2), t, H); else arcLerp(a.hand, b.hand, t, PIVOT, H);
  if (ph === 1 && T.round){
    // REVERSE-GRIP STROKE: the blade comes from laid back along the arm to out in front, near a half turn. Left to the
    // shortest way round it drops through the floor and the legs; instead the fist leads across and the blade trails
    // level behind it (out on the side the cut comes from), then whips round through the front onto the strike
    _w.set(-T.side, (a.blade.y + b.blade.y) / 2, 0.3).normalize();
    if (tb < 0.5) slerpDir(a.blade, _w, tb * 2, B);
    else slerpDir(_w, b.blade, tb * 2 - 1, B);
  } else if (!T.round && ph) cutBlade(T.curve, a, b, Math.min(ph, 2), tb, B);
  else {
    goRound(a.blade, ph ? null : T.inBy, b.blade, tb, B);
    if (!ph && T.inBy.lift) H.addScaledVector(T.inBy.lift, Math.sin(Math.PI * t));
  }
  if (rx > 0){
    _p.copy(H); arcLerp(_p, T.rest.hand, rt, PIVOT, H);
    _wf.copy(B); goRound(_wf, T.homeBy, T.rest.blade, rb, B);
    if (T.homeBy.lift) H.addScaledVector(T.homeBy.lift, Math.sin(Math.PI * rt));
  }
  // (the last cut's own speed, bent into the wind-up)
  if (ph === 0 && T.start.vh){
    const u = k * (sw.dur || 0.4) * Math.pow(1 - k / A.go, 2);
    H.addScaledVector(T.start.vh, u); B.addScaledVector(T.start.vb, u).normalize();
  }
  // a heavy blade drags PAST the follow-through, then gets hauled back (overshoot), with a wobble
  if (style.overshoot && k > A.ts){
    const o = Math.sin(Math.min(1, (k - A.ts) / (1 - A.ts)) * Math.PI) * style.overshoot;
    _p.subVectors(F.hand, S.hand).multiplyScalar(o * 0.5);
    H.add(_p);
    _ax.subVectors(F.blade, S.blade).multiplyScalar(o * 0.6);
    B.add(_ax).normalize();
  }
  // HEAVY CUT (player/jedi/weight.js): held, the blade draws back PAST its chamber, up and behind the shoulder, the tip
  // laid back further; committed, that extra wind-up is let go through the stroke (so it whips in faster) and the
  // blade carries well past the follow-through before it is hauled back, the body's weight dragged after it
  const hk = sw.heavy ? 1 : sw.weigh === 'pending' ? (sw.drawK || 0) : 0;
  if (hk > 0){
    const W = HEAVY_LOOK;
    const wind = k < A.go ? windOut(k / A.go, 2) : k < A.ts ? 1 - powIn((k - A.go) / (A.ts - A.go), 1.6) : 0;
    if (wind > 0){
      _p.subVectors(C.hand, S.hand).multiplyScalar(W.draw * hk * wind);
      H.add(_p); H.y += W.lift * hk * wind;
      _ax.subVectors(C.blade, S.blade).multiplyScalar(W.lay * hk * wind);
      B.add(_ax).normalize();
    }
    if (sw.heavy && k > A.ts){
      const o = Math.sin(Math.min(1, (k - A.ts) / (1 - A.ts)) * Math.PI) * W.carry;
      _p.subVectors(F.hand, S.hand).multiplyScalar(o * 0.5);
      H.add(_p);
      _ax.subVectors(F.blade, S.blade).multiplyScalar(o * 0.6);
      B.add(_ax).normalize();
    }
  }
  // TWIRL — the blade wheels about the hand in front of the chest while it coils, and is back on the chamber's line by
  // the strike (whole turns only, so it leaves and returns on the same line). The reverse grip keeps its blade along the forearm.
  const sp = sw.spin;
  if (sp && sp.twirl && !A.wheeled && T === A && T.grip === 'regular' && k < A.ts){
    // the wheel carries the blade over the top toward the cut's side (the top of the wheel moves with the cut, so the
    // tip comes round into the chamber already travelling the way the stroke goes)
    const p = k / A.ts;
    _wf.copy(B);
    B.applyAxisAngle(TWIRL_AXIS, -Math.PI * 2 * sp.twirl * A.side * (p - Math.sin(Math.PI * 2 * p) / (Math.PI * 2))).normalize();
  }
  // JAR'KAI'S SPLIT GUARD: this hand's saber is not in the cut, it is held out against somebody else (anim/split-guard.js)
  if (sw.split && (T === A) === (sw.split.hand === 'main')){
    splitAt(sw, T, k * (sw.dur || 0.4), THREE.MathUtils.lerp(ta + (tw - ta) * t, (A.rest.twist || 0) / (style.twist || 1), rt) * (style.twist || 1), H, B);
    giveWay(H, B, sw.split.hitAt, SPLIT_GUARD.give);
  }
  AT.ph = ph; AT.a = a; AT.b = b; AT.t = t; AT.tb = tb; AT.ta = ta; AT.tw = tw; AT.rx = rx; AT.rt = rt;
  return AT;
}

/* THE ARMS OF THE CUT (anim/arm-plan.js): the whole of it gone over ahead of time, from `k0` on, with the chest turned after the hand and the hilt where
   the arms can hold it, as applySaberPose will have them. Which way each elbow points, and how far each forearm is turned over, moment by moment
   (a moment a frame up to the strike, fewer as it comes to rest and in a cut that takes longer than PLAN_LONG) */
const PLAN_STEP = 1 / 60, PLAN_LONG = 0.55, _px = new THREE.Vector3(), _pr = new THREE.Vector3(), _pl = new THREE.Vector3(), _pg = new THREE.Vector3();
const POSED = ['hand', 'blade', 'off', 'offBlade', 'offPole', 'pole'], TOLD = ['twist', 'lean', 'offLive', 'palm'];
// an arm as it is: its elbow from the shoulder, the way that stands off the line to the wrist, and how far the forearm is turned over
const armNow = A => {
  const e = new THREE.Vector3(0, -DIM.upper, 0).applyQuaternion(A.sh.quaternion), n = new THREE.Vector3(0, -DIM.fore, 0).applyQuaternion(A.el.quaternion).applyQuaternion(A.sh.quaternion).add(e).normalize(), u = e.clone().addScaledVector(n, -e.dot(n));
  return { e, v: new THREE.Vector3(), u: u.lengthSq() > 1e-4 ? u.normalize() : e.clone().normalize(), roll: THREE.MathUtils.clamp(2 * Math.atan2(A.wr.quaternion.y, A.wr.quaternion.w), -1.9, 1.9) };
};
function planArms(R, A, style, sw, held, k0){
  const staff = staffIn(held), two = A.two, down = staff ? STAFF.off : 0.15, O = A.off;
  const was = POSED.map(n => saberPose[n].clone()), told = TOLD.map(n => saberPose[n]);
  const ks = [k0], step = PLAN_STEP * Math.max(1, sw.dur / PLAN_LONG) / sw.dur, PR = [], PL = [];
  for (let k = k0; k < 1;){ const d = step * (k < A.ts ? 1 : k < A.tf ? 1.5 : 2.5); k += d; if (k > 1 - d * 0.6) k = 1; ks.push(k); }
  const fist = (h, S, out) => out.subVectors(h, S).setLength(FIST_LONG);
  let f = saberPose.follow; R.chest.updateWorldMatrix(true, false);
  for (let i = 0; i < ks.length; i++){
    const k = ks[i], dt = i ? (k - ks[i - 1]) * sw.dur : 0, at = cutAt(A, A, style, sw, held, k, saberPose.hand, saberPose.blade), far = farAt(A, at, k);
    if (A.steer && !A.offCuts) steerBy(A, steerAt(A, k));
    if (O){ dualSwing(A, k, style, sw, held); if (A.steer && A.offCuts) steerBy(A, steerAt(A, k)); }
    else { const want = followWant(saberPose.hand, saberPose.blade, two ? 1 : 0, staff); f += (want - f) * (i ? 1 - Math.exp(-FOLLOW.rate * dt) : 0); }
    const h = saberPose.hand.clone().applyAxisAngle(Y, -f), d = saberPose.blade.clone().applyAxisAngle(Y, -f);
    keepClear(h, d, staff); offFloor(R, h, d, staff, A.grip === 'reverse');
    shoulderFor(1, h, _pr); if (two) shoulderFor(-1, _pg.copy(h).addScaledVector(d, -down), _pl);
    holdIn(h, d, two ? 1 : 0, _pr, _pl, fist(h, _pr, _px), fist(_pg, _pl, _pg), far, down);
    PR.push({ h, d, S: _pr.clone(), dt });
    if (two) PL.push({ h: h.clone().addScaledVector(d, -down), d, S: _pl.clone(), dt });
    else if (O){
      const oh = saberPose.off.clone(), od = saberPose.offBlade.clone(); keepClear(oh, od); shoulderFor(-1, oh, _pl);
      PL.push({ h: holdIn(oh, od, 0, _pl, _pl, fist(oh, _pl, _px), _px, far, 0), d: od, S: _pl.clone(), dt });
    }
  }
  POSED.forEach((n, i) => saberPose[n].copy(was[i])); TOLD.forEach((n, i) => { saberPose[n] = told[i]; });
  const G = A.rest, gO = G.off, over = TURNED.get(G) || [], turned = i => over[i] == null || sw.queuedCut ? null : over[i];
  return { ks, R: planArm(1, A.grip === 'reverse', PR, armNow(R.armR), G.pole || DEF_POLE, false, turned(0)), L: PL.length ? planArm(-1, !!O && O.grip === 'reverse', PL, armNow(R.armL), two ? (G.two ? TWO_POLE : null) : gO && gO.pole, two, two && !G.two ? null : turned(1)) : null };
}
// how far a hilt that turns over in the hand is on its way (0..1; 1: it isn't turning)
const regripAt = sw => { const u = sw.regripDur > 0 && sw.regripT > 0 ? 1 - sw.regripT / sw.regripDur : 1; return u * u * (3 - 2 * u); };
/* …and the arms put by it: the elbows, and how far the forearms are turned over. It is made on the cut's own first frame, from the arms as the last one left them, once
   where the cut is aimed is known (steerCut), and afresh when it is let go as a heavy one */
function armsByPlan(R, held, sw){
  const A = sw.anim, k = Math.min(1, sw.t / sw.dur), second = A.two ? saberPose.twoPole : A.off ? saberPose.offPole : null;
  const waits = sw.weigh === 'pending', turning = regripAt(sw);
  if (!A.plan && turning < 1) A.was = { pole: saberPose.pole.clone(), roll: SWORD_WRIST.roll };
  if (!A.plan || A.plan.heavy !== !!sw.heavy || !waits && A.plan.go !== A.go){ A.plan = planArms(R, A, A.style, sw, held, Math.min(A.last, k)); A.plan.heavy = !!sw.heavy; A.plan.go = A.go; }
  A.last = k;
  const P = A.plan, ks = P.ks, at = waits ? Math.min(k, A.wind) : k; let i = 0; while (i < ks.length - 2 && at > ks[i + 1]) i++;
  const u = THREE.MathUtils.clamp((at - ks[i]) / (ks[i + 1] - ks[i]), 0, 1), roll = L => L[i].roll + (L[i + 1].roll - L[i].roll) * u;
  saberPose.pole.lerpVectors(P.R[i].u, P.R[i + 1].u, u); SWORD_WRIST.roll = roll(P.R);
  if (A.was && turning < 1){   // (the arm goes over to the new hold as the hilt does)
    saberPose.pole.lerpVectors(A.was.pole, saberPose.pole, turning).normalize();
    if (A.was.roll != null) SWORD_WRIST.roll = THREE.MathUtils.lerp(A.was.roll, SWORD_WRIST.roll, turning);
  }
  if (second){ second.lerpVectors(P.L[i].u, P.L[i + 1].u, u); SECOND_WRIST.roll = LOOSE_WRIST.roll = roll(P.L); }
  // (a split guard's arm goes where the blow comes, which no plan could know: its elbow and wrist are a guard's)
  if (sw.split && sw.split.at){
    if (sw.split.hand === 'off'){ saberPose.offPole.copy(sw.split.at.pole).normalize(); SECOND_WRIST.roll = LOOSE_WRIST.roll = null; }
    else { saberPose.pole.copy(sw.split.at.pole).normalize(); SWORD_WRIST.roll = null; }
  }
}
/* BETWEEN TWO FRAMES a quick cut's whole stroke can go by: Jar'Kai's off blade is laid back behind his shoulder on one and out past the far
   side on the next, and the shortest way from the one to the other is over the top of everybody. The way it really went is the cut's own, so
   it is laid out here, a few moments of it, for whoever has to know where the blade has been: what it cut (jedi/bladehit.js) and where it is
   seen (anim/bladeclear.js). In the world: `h` at the fist, `d` along the blade, one of the rig's own metres long. `off` is empty when the
   blade hardly turned; `sw`: whose cut it was */
const WAY = { n: 5, turn: 1 };   // turn (rad): a blade that turned less than this between the two frames went straight there
const OFF_WAY = Array.from({ length: WAY.n - 1 }, () => ({ h: new THREE.Vector3(), d: new THREE.Vector3() })), NO_WAY = [];
const _wh = new THREE.Vector3(), _wb = new THREE.Vector3(), _wp0 = new THREE.Vector3(), _wp = new THREE.Vector3(), _ws = new THREE.Vector3(), _wq0 = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _wm = new THREE.Matrix4();
export const cutWay = { sw: null, off: NO_WAY };
function layWay(R, held, sw){
  cutWay.off = NO_WAY; cutWay.sw = sw;
  const A = sw && sw.anim; if (!A || !A.off) return;
  // (his chest turns under the cut, a whole spin of him in some: it is taken along from where it stood the frame before)
  const k = Math.min(1, sw.t / sw.dur), W = A.wayWas || (A.wayWas = { k, p: new THREE.Vector3(), q: new THREE.Quaternion() }), k0 = W.k;
  _wp0.copy(W.p); _wq0.copy(W.q); R.chest.matrixWorld.decompose(W.p, W.q, _ws); W.k = k;
  if (sw.weigh === 'pending' || sw.recoil || k - k0 < 1e-3 || k0 >= A.tf || k <= A.wind) return;
  const at = q => cutAt(A, A.off, A.style, sw, held, offAt(A, q), _wh, _wb);
  at(k0); _w1.copy(_wb); at(k);
  if (_w1.angleTo(_wb) < WAY.turn) return;
  for (let i = 1; i < WAY.n; i++){
    at(k0 + (k - k0) * i / WAY.n); keepClear(_wh, _wb);
    _wm.compose(_wp.lerpVectors(_wp0, W.p, i / WAY.n), _wq.slerpQuaternions(_wq0, W.q, i / WAY.n), _ws);
    const o = OFF_WAY[i - 1]; o.h.copy(_wh).applyMatrix4(_wm); o.d.copy(_wh).add(_wb).applyMatrix4(_wm).sub(o.h);
  }
  cutWay.off = OFF_WAY;
}
// how far out the arms may go: long at the strike, folded before it and after (anim/cut-hold.js)
const farAt = (A, { ph, t }, k) => ph === 0 ? HOLD.far.load : ph === 1 ? THREE.MathUtils.lerp(HOLD.far.load, HOLD.far.strike, t) : THREE.MathUtils.lerp(HOLD.far.strike, HOLD.far.out, ss(k, A.ts, A.ts + (A.tf - A.ts) * 0.4));
const ss = THREE.MathUtils.smoothstep, FIST_LONG = 0.138, OFF_HOME = 9;   // (OFF_HOME: the most of its way home a free hand goes in a second)

/* THE KEYS of a cut in one hand (or `both`), as it is drawn for this form, grip, angle and height. `off`: they are for Jar'Kai's off hand, which cuts
   the same way across him as the lead one. That is the OTHER cut to its arm (a forehand of the right's is a backhand of the left's), so
   it is the other side's cut, turned over (mirrorKey); the lead's own key id, if it is held the same way round, so that both take the same variant */
const OTHER = { left: 'right', right: 'left', diagL: 'diagR', diagR: 'diagL', leftHigh: 'rightHigh', rightHigh: 'leftHigh', leftLow: 'rightLow', rightLow: 'leftLow', riseL: 'riseR', riseR: 'riseL', backhand: 'hook', hook: 'backhand', spinR: 'spinL', spinL: 'spinR' };
const other = (id, off) => off ? OTHER[id] || id : id;
function cutKeys({ form, style, sw, fb, fin, pid: pid0, angled }, grip, both, off){
  const pid = other(pid0, off), ang = off ? 180 - sw.pat.ang : sw.pat.ang, reg = grip === 'regular', group = style.set || (reg ? both ? 'two' : 'one' : grip);
  const set = SWINGS[group] || SWINGS.regular;   // (the forward grip has its own keys for each hold: data/one-hand.js, two-hands.js; the saber staff swings its own two-ended set)
  // a grip with its own takes (data/poses.js SWING_VARIANTS, SWING_SPIN_KEYS: the reverse grip) picks the cut by its id
  // so it can swap in the variant or the spinning cut; the others blend angle cuts
  let kid = null, keys;
  if (!style.set && (SWING_VARIANTS[grip] || SWING_SPIN_KEYS[grip])){
    const named = fb && !sw.finDirection && fb.keys && set[other(fb.keys, off)] ? other(fb.keys, off) : null;
    kid = named || (angled ? nearestId(set, ang, sw.h) : set[pid] ? pid : 'right');
    const picked = kid, spinning = (sw.spin && sw.spin.turns) || (fb ? fb.spin : fin && style.finisher.spin), SK = SWING_SPIN_KEYS[grip];
    if (typeof off === 'string' && set[other(off, off)]) kid = other(off, off);
    else if (spinning && SK){
      const base = set[kid], dir = base[2].hand.x - base[0].hand.x >= 0 ? 'R' : 'L';
      if (set[SK[dir]]) kid = SK[dir];
    } else if (!named) kid = variantOf(grip, kid, set, off);
    keys = grip === 'reverse' && angled && !spinning ? reverseHeight(set[kid], kid, picked, sw.h, form) : set[kid];
  } else keys = angled ? angleKeys(set, grip, ang, sw.h) : (set[pid] || set.right);
  if (reg) keys = formShape(keys, form, pid, both);
  // A reverse-grip overhead keyboard cut is still a hammer-fist, not a cross-body slash. Bring the
  // elbow-under-fist strike up and in, and center the blade's descent; the old angled blade missed
  // the aim by almost a metre in Shien. Leave all other paths and the original timing alone.
  if (grip === 'reverse' && (form === 'shien' || form === 'niman') && angled && ang === 90 &&
      sw.dir === 'forward' && sw.h !== 'low' && !sw.flick && !sw.spin && !sw.mom && !fb && !sw.riposte){
    keys = keys.map((p, i) => {
      if (i === 0) return p;
      const hand = p.hand.clone(), blade = p.blade.clone();
      if (i === 1){ hand.y += .07; hand.z -= .08; blade.x *= .15; }
      return { ...p, hand, blade: blade.normalize() };
    });
  }
  // …loaded behind the head (data/windups.js). Not a riposte, a spin or a cut out of a move: they have no wind-up to read
  // (a string's own overhead finisher loads there too)
  if (!fb && !sw.spin && !sw.mom && !sw.back) keys = behindHead(keys, form, group, angled ? ang : fin && pid === 'forward' ? 90 : null, sw.h);
  // (a chamber laid back by the hip is half a turn from the strike too: its blade comes round by the side the cut comes from)
  if (reg && angled && !keys[0].via) keys = [{ ...keys[0], via: new THREE.Vector3(Math.cos(ang * D2R), Math.sin(ang * D2R), 0) }, keys[1], keys[2]];
  // reach scales the chamber and follow-through out from the arc centre (committed forms swing bigger), only a little in the forward grip
  // …and the strike lands with the arms out (anim/cut-curve.js)
  // (not in the reverse grip: its blade stands square off the forearm, so a straight arm would point it at the floor)
  const out = reg ? 1 + (style.reach - 1) * NEAT : style.reach;
  keys = keys.map((kf, i) => i === 1 ? { ...kf, hand: strikeReach(kf.hand.clone(), kf.blade, both, reg ? style.extend ?? 1 : 0) } : { ...kf, hand: kf.hand.clone().sub(PIVOT).multiplyScalar(out).add(PIVOT) });
  return { keys, kid };
}
const mirrorKey = (p, drop) => ({ ...p, hand: new THREE.Vector3(-p.hand.x, p.hand.y - drop, p.hand.z), blade: mirror(p.blade, new THREE.Vector3()), twist: -(p.twist || 0), via: p.via ? mirror(p.via, new THREE.Vector3()) : undefined });
/* ONE HAND'S TRACK through a cut: its keys, where it starts and where it goes home to, the curve through them, and the ways round him (into the
   chamber, and home from the follow-through: anim/way-round.js) */
const LET_GO = 0.12;   // the share of the way home at which a second hand that isn't in the guard lets go
const WIND_REACH = 10;   // m/s: how far off a chamber may be, for each second there is to get to it
function trackOf(grip, keys, start, rest, ld, staff, time, side = 1, two = 0){
  const [C, S, F] = keys, dx = F.hand.x - C.hand.x, depthOf = bodyDepth;
  const T = { grip, keys, start, rest, side: Math.abs(dx) > 0.15 ? Math.sign(dx) : 1, lateral: Math.abs(dx) > 0.15 };
  T.load = { hand: arcLerp(S.hand, C.hand, 1 + ld, PIVOT, new THREE.Vector3()), blade: slerpDir(C.via || S.blade, C.blade, 1 + ld, new THREE.Vector3()), twist: C.twist, via: C.via };
  // (…as far as the hand gets in the time there is: from a saber trailing on the run the hilt comes up by the ear and goes, not right round over the crown in three frames)
  const far = start.hand.distanceTo(T.load.hand), most = WIND_REACH * time;
  if (far > most) T.load.hand.copy(arcLerp(start.hand, T.load.hand, most / far, PIVOT, _p));
  T.curve = cutCurve(T.load, S, F, PIVOT);
  T.round = grip === 'reverse' && T.lateral && T.load.blade.dot(S.blade) < REV_ROUND;   // (a reverse stroke that goes round level: cutAt)
  T.inBy = wayRound(start.blade, T.load.blade, start.hand, T.load.hand, depthOf, staff, grip === 'reverse', side, two > 0);
  T.homeBy = wayRound(F.blade, rest.blade, F.hand, rest.hand, depthOf, staff, grip === 'reverse', side, two > 1);
  return T;
}

/* CARRY THROUGH: the strike accelerates as x^a and the follow-through decelerates as 1-(1-y)^b, with a and b picked
   so the tip leaves contact at the speed it arrived (a long arc after contact = a long, controlled glide out) */
function pace(A){
  const [l1, l2] = A.legs, tin = Math.max(0.02, A.ts - A.go), tout = Math.max(0.02, A.tf - A.ts);
  let a = A.style.accel || 1.8, b = a * l1 * tout / (l2 * tin);
  if (b > B_MOST || b < 1.6){ b = THREE.MathUtils.clamp(b, 1.6, B_MOST); a = THREE.MathUtils.clamp(b * l2 * tin / (l1 * tout), 1.3, 4); }
  A.a = a; A.b = b;
}

/* SWING — evaluate the keyframed cut at the swing's progress. Returns body cues for the caller (envelope, spin,
   hop, drop) so legs and the whole-body turn stay in step with the blade. */
export function swingPose(R, held, grip, form, sw){
  if (!saberPose.live) seed(R, held);
  const style = SWING_STYLE[form] || SWING_STYLE.niman;
  saberPose.crossWant = style.cross || 0;
  saberPose.rollWant = 0.4;
  if (!sw.anim){
    saberPose.two *= saberPose.reach; saberPose.reach = 1;   // (a second hand that was let go for want of room comes back onto the hilt at the cut's own pace)
    // a SABER FINISHER's beat (jedi/finisher.js) names its own cut, spin and hop; otherwise the 3rd hit is the form's finisher
    const fb = sw.finBeat;
    const fin = !!fb || (sw.step === 2 && sw.dir === 'neutral' && !sw.riposte);
    const pid = fb && !sw.finDirection ? fb.pat : sw.riposte && !sw.ripLine ? 'forward' : fin && !sw.finDirection ? style.finisher.pattern : (sw.pat.id || 'right');   // (a riposte on a line: jedi/guardline.js)
    const angled = sw.pat.ang != null && !sw.riposte && (!fin || sw.finDirection);
    // (the reverse grip is one hand's: no second one can take the hilt behind it and still follow it round.
    // A Shien heavy turned over into the forward grip, jedi/weight.js regrip, is both hands')
    const both = !!sw.regrip || (grip !== 'reverse' && !dualIn(held) && swingHands(style, sw, { fin })), staff = style.set === 'staff';
    const cut = { form, style, sw, fb, fin, pid, angled }, { keys, kid } = cutKeys(cut, grip, both, null);
    const pf = fin && !fb && sw.pf;   // a PERFECT STRING's finisher: the same move, bigger (data/finishers.js PERFECT)
    // (a cut the body spins into takes the time the turn needs: SPUN)
    const spun = !!(sw.spin && sw.spin.turns), wheeled = !!(staff && sw.spin && sw.spin.twirl), at = spun ? SPUN : wheeled ? WHEELED : style, short = spun || wheeled ? 1 : sw.riposte ? 0.45 : sw.flowCut ? CUT_ANGLE.flow.chamber : 1;
    // the follow-through settles a little toward the form's guard instead of freezing (the recovery)
    const G0 = guardSet(held, sw.restGrip || grip, form), rest = sw.split ? G0.block : G0.ready;   // (a split guard's comes home to the block RMB still holds)
    // (a regripped heavy goes back to the form's own guard)
    // the LOADED chamber: the hang at the top keeps drawing back a touch past the key (a riposte is already moving)
    const ld = sw.riposte ? 0 : (style.load ?? 0.08) * (grip === 'regular' ? NEAT : 1);
    // which way across the body the cut travels (chest +x is the weapon side): spins and twirls turn into it. A cut
    // that runs straight down the middle has none of its own and turns toward the weapon side.
    const start = { hand: saberPose.hand.clone(), blade: saberPose.blade.clone(), twist: saberPose.twist, off: saberPose.off.clone(), offPole: saberPose.offPole.clone() };
    // FLOW: the blade carries on from wherever the last cut left it, at the speed it had
    if (!sw.riposte){ start.vh = saberPose.vh.clone().clampLength(0, CARRY); start.vb = saberPose.vb.clone().clampLength(0, CARRY * 2); }
    const tc = at.tc * short, ts = at.ts - at.tc * (1 - short) * 0.7, hold = sw.riposte ? 0 : (style.hang ?? COIL_HOLD) * (ts - tc), time = (tc + hold) * (sw.dur || 0.4);   // (a wind-up cut short brings the strike forward with it)
    const A0 = sw.anim = Object.assign(trackOf(grip, keys, start, rest, ld, staff, time, 1, staff || !both ? 0 : rest.two ? 2 : 1), {
      two: both, fin, spin: fb ? (sw.spin ? 0 : fb.spin || 0) : fin ? style.finisher.spin + (pf && pf.spin || 0) : 0,
      flatKey: angled && (form === 'niman' || form === 'djemso' || (!fb && sw.h === 'mid' && ['shiicho', 'makashi', 'soresu', 'ataru', 'juyo', 'vaapad'].includes(form))) && !style.set && !style.dual && (sw.finDirection ? sw.h !== 'low' && !fb.spin : (sw.cutPitch ?? G.pitch) <= 0.35) && grip === 'regular' && !sw.flick && !sw.spin && !sw.mom &&
        (sw.dir === 'left' || sw.dir === 'right') && (sw.pat.ang === 0 || sw.pat.ang === 180),
      hop: fb ? (fb.hop || 0) : fin ? style.finisher.hop + (pf && pf.hop || 0) : style.spinHop,
      tc, ts, tf: at.tf, wind: tc + hold, go: tc + hold, wheeled, trail: staff ? 0 : TRAIL,   // (a staff comes down level before the hand does, or its far end is in the floor)
      look: (kid && SWING_KEY_LOOK[grip] && SWING_KEY_LOOK[grip][kid]) || null,   // (a low sweep's crouch, a stab's lean)
      style, plan: null, last: 0,
    });
    if (wheeled) A0.inBy = wheelBy(start.blade, start.hand, A0.side);
    // JAR'KAI: the off hand's own track, the same way across him a beat behind (dualSwing)
    if (style.dual && dualIn(held)){
      const og = offGripIn(held, grip), pair = og !== grip ? 'mixed' : grip, RO = offGuard(held, grip, form, G0, rest);
      A0.dual = style.dual[pair] || style.dual.regular;
      if (shotoIn(held) && style.dual.shoto) A0.dual = { ...A0.dual, ...style.dual.shoto[pair] };
      // (a split guard: only one of the two is in the cut, and it doesn't wait for the other)
      if (sw.split){ A0.offCuts = sw.split.hand === 'main'; A0.dual = A0.offCuts ? { ...A0.dual, lag: 0, sync: 0, hop: 0 } : { ...A0.dual, hop: 0, body: null }; A0.hop = 0; }
      A0.hop += A0.dual.hop || 0;
      const ok = cutKeys(cut, og, false, og === grip ? kid || true : true).keys.map(p => mirrorKey(p, A0.dual.drop || 0));
      A0.off = trackOf(og, ok, { hand: saberPose.off.clone(), blade: saberPose.offBlade.clone(), twist: 0 }, { hand: (RO.off ? RO.off.hand : OFF_REST).clone(), blade: RO.offBlade ? RO.offBlade.clone() : mirror(RO.blade, V([0, 0, 0])) }, ld, false, time, -1);
    }
    const [, S0, F0] = keys;
    A0.legs = [Math.max(0.05, legLength(A0.curve, A0.load, S0, 1, TIP)), Math.max(0.05, legLength(A0.curve, S0, F0, 2, TIP))];
    pace(A0);
    A0.back = A0.ts + ROLL * (A0.tf - A0.ts);
    // the recovery's hand-over speed: it reaches `recover` of the way to the guard and leaves at the guard blend's pace
    const R0 = style.recover ?? 0.55, trec = (1 - A0.back) * (sw.dur || 0.4);
    A0.rec = R0; A0.recM = Math.min(3, GUARD_RATE * (1 - R0) * trec / R0);
  }
  const A = sw.anim, [C, S, F] = A.keys;
  const k = Math.min(1, sw.t / sw.dur);
  if (sw.split){
    const dt = Math.min(0.1, G.gt - (A.splitT ?? G.gt)), ch = R.chest; A.splitT = G.gt; saberPose.homeT = HOME * 0.7;
    sw.split.pole ||= (sw.split.hand === 'off' ? saberPose.offPole : saberPose.pole).clone();
    splitStand(dt, sw, grip, offGripIn(held, grip));
    if (sw.split.contact) ch.parent.updateWorldMatrix(true, false);
    splitNear(sw, dt, k > A.back, (w, out) => { _e.copy(ch.rotation); _e.y = saberPose.twist; return ch.parent.worldToLocal(out.copy(w)).sub(ch.position).applyQuaternion(_q.setFromEuler(_e).invert()); });
  }
  // A HELD CUT WAITS IN ITS CHAMBER (jedi/weight.js): its clock stands a little way into the stroke, but the blade only sets off once it is let
  // go, from there (or the hands lurched a hand's breadth at the foe and stopped)
  if (sw.weigh === 'pending' && k > A.go){ A.go = Math.min(k, A.ts - 0.02); pace(A); }
  saberPose.stroke = k >= A.wind && k < A.back && sw.weigh !== 'pending';   // (anim/inertia.js. A held cut waiting there has not begun its stroke)
  const at = cutAt(A, A, style, sw, held, k, saberPose.hand, saberPose.blade), { ph, a, b, t, ta, tw, rx, rt } = at, sp = sw.spin;
  saberPose.cut = sw; saberPose.offPlan = !!(A.two || A.off);   // (its elbows: armsByPlan)
  if (A.two) saberPose.twoOwn = 1;
  saberPose.far = farAt(A, at, k);
  saberPose.twist = THREE.MathUtils.lerp(ta + (tw - ta) * t, (A.rest.twist || 0) / (style.twist || 1), rt) * style.twist;
  // (a two-handed weapon wheeled about the fist lets go with the off hand for the twirl, flung out for balance, and
  // takes the hilt again for the strike: a two-handed saber's spin)
  // (the saber staff keeps both hands on: it's passed round between them, hand over hand, about the hilt's middle)
  // A REGRIP (jedi/weight.js: Shien's heavy turning over into the forward grip): the cut was built afresh in the new
  // grip, so its chamber is somewhere else; while the hilt turns over the blade travels there from where it waited
  const e = regripAt(sw);
  if (e < 1){
    saberPose.hand.lerpVectors(A.start.hand, saberPose.hand, e);
    _wf.copy(saberPose.blade); slerpDir(A.start.blade, _wf, e, saberPose.blade);
  }
  // …and the arm never swings round its shoulder faster than an arm can: the fastest wind-ups went over it in one frame and then waited.
  // It takes the frames it needs and has caught up by the time the stroke gathers speed.
  // (told by the game's clock, not the cut's, which stands while a held cut waits; and from where the last frame had it before it was
  // steered onto the crosshair, or that is laid on it again and again)
  const dt = Math.min(0.1, G.gt - (A.armT ?? G.gt - 1 / 60)); A.armT = G.gt;
  if (dt > 0 && ph < 2){
    _p.set(DIM.shX, DIM.shY, 0);
    _w.subVectors(A.armH || A.start.hand, _p); _t.subVectors(saberPose.hand, _p);
    const turn = _w.angleTo(_t), most = ARM_MOST * (ph ? 1.5 : 1) * dt;   // (the stroke itself may be thrown harder)
    if (turn > most && turn < 3){
      const len = _t.length();
      slerpDir(_w.normalize(), _t.normalize(), most / turn, _wf);
      saberPose.hand.copy(_p).addScaledVector(_wf, len);
    }
  }
  (A.armH ||= new THREE.Vector3()).copy(saberPose.hand);
  const two = A.two;
  const wheel = two && sp && sp.twirl && grip === 'regular' && k < A.ts * 0.85 && !staffIn(held);
  // (a guard that is one hand's: the second lets go as the blade sets off home, unless another cut is waiting to follow)
  const goes = two && !A.rest.two && !sw.queuedCut && rx > LET_GO;
  saberPose.two += ((two && !wheel && !goes ? 1 : 0) - saberPose.two) * 0.3;
  if (wheel) saberPose.off.lerp(TWIRL_OFF, 0.2);
  saberPose.lean = ((style.drop || 0) + (sw.heavy ? HEAVY_LOOK.drop : 0)) * Math.sin(Math.PI * k) * 1.6   // (a heavy throws the shoulders down into it)
    + (A.look && A.look.lean || 0) * Math.sin(Math.PI * k);
  // the free hand works against the blade (data/poses.js SWING_OFF): a forehand reaches it out at the foe on the wind-up
  // and draws it back to the hip as the blade comes through (the counter-pull that turns the body), a backhand tucks it in
  // and flings it out the other way; it opens for balance on the follow-through and returns to the guard's place
  if (A.off) dualSwing(A, k, style, sw, held);
  else if (!two){
    const own = style.offKeys && (style.offV || (style.offV = { fore: style.offKeys.fore.map(vecOff), back: style.offKeys.back.map(vecOff) }));
    const O = own ? own[A.side > 0 ? 'back' : 'fore'] : OFF_KEYS[A.side > 0 ? A.grip === 'reverse' ? 'revBack' : 'back' : 'fore'], fl = A.grip === 'reverse' ? 1 : style.offFlare;   // (a blade hanging down behind the fist sweeps that whole side: the free hand keeps well back)
    const rOff = A.rest.offFight || A.rest.off, home = rOff && rOff.hand || OFF_REST, homePole = rOff && rOff.pole || OFF_POLE;
    // (on the stroke's plain clock, not the blade's whip: it is out of the way before the blade comes past)
    const i = Math.max(0, ph - 1), u = ph === 1 ? ss(k, A.go, A.ts) : ph === 2 ? ss(k, A.ts, A.tf) : ph ? 1 : 0;
    saberPose.off.copy(O[Math.min(i, 2)].hand).lerp(O[Math.min(i + 1, 2)].hand, u); saberPose.offPole.copy(O[Math.min(i, 2)].pole).lerp(O[Math.min(i + 1, 2)].pole, u);
    _t.copy(home).lerp(saberPose.off, fl); saberPose.offPole.lerpVectors(homePole, saberPose.offPole, fl);
    if (ph === 0){ _t.lerpVectors(A.start.off, _t, t); saberPose.offPole.lerpVectors(A.start.offPole, saberPose.offPole, t); }
    if (rx > 0){   // (back in front of him only once the blade has come home past it, and at a hand's pace: the guard takes it the rest of the way)
      const w = A.offW = Math.min(Math.pow(rt / A.rec, A.side > 0 ? 1 : A.grip === 'reverse' ? 4 : 2), (A.offW || 0) + OFF_HOME * dt);
      _t.lerp(home, w); saberPose.offPole.lerp(homePole, w);
    }
    saberPose.off.copy(_t); saberPose.offPole.normalize();
    // the reaching hand is open; it closes as it pulls back through the strike
    saberPose.palm = A.side > 0 ? 0 : ph === 0 ? Math.max(saberPose.palm, t) : ph === 1 ? 1 - t : 0;
  } else saberPose.palm = 0;
  // progress through the actual cut (chamber → follow), for spins
  const cut = THREE.MathUtils.clamp((k - A.tc) / (A.tf - A.tc), 0, 1);
  // the body's beats for animation.js: coil (loaded back into the chamber) and drive (the weight thrown through the
  // strike, peaking as the blade reaches the strike key, then carried out by the follow-through)
  const coil = ph === 0 ? t : ph === 1 ? 1 - t : 0;
  const drive = ph === 0 ? 0 : ph === 1 ? t : ph === 2 ? 1 - 0.6 * t : 0.4 * (1 - easeOut((k - A.tf) / (1 - A.tf)));
  return { k, env: Math.sin(Math.PI * k), cut, spin: A.spin, hop: A.hop, drop: (style.drop || 0) + (A.fin ? 0 : sw.pat.drop || 0) + (A.look && A.look.drop || 0), fin: A.fin, strike: k > A.tc && k < A.tf, coil, drive, side: A.side };
}

/* ON THE CROSSHAIR — the keys are drawn for a foe dead ahead at chest height, seen from a square chest; the body's own turn,
   the form's reach and where you really aim all carry the blade off that. As the stroke gathers, the hilt and the blade
   are brought over (anim/steer.js) until the blade's line runs through `at` (a world point: jedi/cutaim.js cutPoint) as it
   strikes. Only across the stroke, so its timing and its sweep are the cut's own; eased in through the stroke and out over
   the follow-through. `turn`: how much further the chest will have turned round by the strike; `pitch`, `out`: how far the
   torso will be tipped and thrown forward by then. */
const _sq = new THREE.Quaternion(), _sP = new THREE.Vector3(), SQ0 = new THREE.Quaternion();
const _sM = new THREE.Matrix4();
/* A/D promise a flat cut, not a down/up diagonal. Level its authored
   trajectory about the already aimed strike line: the hilt and blade at the
   strike key are invariant under this small rotation. The side sweep gets
   the correction, not an extra vertical offset at the crosshair itself.
   Do not touch form strings, heavy/reverse variants, dual/staff or spins. */
const FLAT = { most: 0.60, amount: 0.90 };
const _flatUp = new THREE.Vector3(), _flatAxis = new THREE.Vector3(), _flatTan = new THREE.Vector3();
const _flatGoal = new THREE.Vector3(), _flatCross = new THREE.Vector3(), _flatPivot = new THREE.Vector3();
const _flatFrom = new THREE.Vector3(), _flatTo = new THREE.Vector3(), _flatB = new THREE.Vector3();
const _flatSteer = new THREE.Quaternion(), _flatQ = new THREE.Quaternion();
function levelFlat(R, A, steerWeight, w){
  // Local tangent of the authored, connected cut curve at the strike. This
  // uses the same representative point along the weapon as steerSolve.
  if (!A.flatTangent){
    const [, S, F] = A.keys;
    cutHand(A.curve, A.load, S, 1, 0.88, _flatFrom);
    cutBlade(A.curve, A.load, S, 1, 0.88, _flatB); _flatFrom.addScaledVector(_flatB, TIP);
    cutHand(A.curve, S, F, 2, 0.12, _flatTo);
    cutBlade(A.curve, S, F, 2, 0.12, _flatB); _flatTo.addScaledVector(_flatB, TIP);
    A.flatTangent = _flatTo.clone().sub(_flatFrom);
  }
  const ch = R.chest;
  ch.parent.updateWorldMatrix(true, false);
  _e.copy(ch.rotation); _e.y = saberPose.twist;
  _sM.compose(ch.position, _sq.setFromEuler(_e), ch.scale).premultiply(ch.parent.matrixWorld).invert();
  const sy = Math.sin(G.yaw), cy = Math.cos(G.yaw), cp = Math.cos(G.pitch), sp = Math.sin(G.pitch);
  _flatUp.set(sy * sp, cp, cy * sp).transformDirection(_sM);
  const S = A.keys[1];
  _flatSteer.slerpQuaternions(SQ0, A.steer.turn, steerWeight);
  _flatAxis.copy(S.blade).applyQuaternion(_flatSteer).normalize();
  _flatTan.copy(A.flatTangent).applyQuaternion(_flatSteer);
  _flatTan.addScaledVector(_flatAxis, -_flatTan.dot(_flatAxis)).normalize();
  _flatGoal.crossVectors(_flatUp, _flatAxis).normalize();
  if (_flatTan.lengthSq() < 0.1 || _flatGoal.lengthSq() < 0.1) return;
  if (_flatGoal.dot(_flatTan) < 0) _flatGoal.negate();
  _flatCross.crossVectors(_flatTan, _flatGoal);
  const angle = Math.atan2(_flatAxis.dot(_flatCross), _flatTan.dot(_flatGoal));
  _flatQ.setFromAxisAngle(_flatAxis, THREE.MathUtils.clamp(angle, -FLAT.most, FLAT.most) * w * FLAT.amount);
  _flatPivot.copy(S.hand).addScaledVector(A.steer.hand, steerWeight);
  saberPose.hand.sub(_flatPivot).applyQuaternion(_flatQ).add(_flatPivot);
  saberPose.blade.applyQuaternion(_flatQ).normalize();
}
const RAIL_MOST = 1.3;   // m: a finisher's cut is brought over as far as it takes (jedi/finisher.js)
const steerAt = (A, k) => THREE.MathUtils.smoothstep(k, A.tc * 0.5, A.wind + (A.ts - A.wind) * 0.75) * (1 - THREE.MathUtils.smoothstep(k, A.ts + (A.tf - A.ts) * 0.25, A.tf));
function steerBy(A, w){ const h = A.offCuts ? saberPose.off : saberPose.hand, b = A.offCuts ? saberPose.offBlade : saberPose.blade; h.addScaledVector(A.steer.hand, w); b.applyQuaternion(_sq.slerpQuaternions(SQ0, A.steer.turn, w)).normalize(); }
export function steerCut(R, grip, sw, at, turn, pitch, out){
  const A = sw.anim;
  if (!A || !at || sw.recoil) return;
  const k = sw.t / sw.dur, w = steerAt(A, k);
  if (k <= A.ts || !A.steer){   // (from the first frame on: the arms are planned for the cut as it is aimed)
    // the point in chest space, as the chest will stand at the strike
    const ch = R.chest, T = R.torso, px = T.rotation.x, pz = T.position.z;
    T.rotation.x = pitch; T.position.z = out;
    ch.parent.updateWorldMatrix(true, false);
    _e.copy(ch.rotation); _e.y = saberPose.twist + turn;   // (not the follow: applySaberPose takes the hand back out of that)
    _sM.compose(ch.position, _sq.setFromEuler(_e), ch.scale).premultiply(ch.parent.matrixWorld).invert();
    T.rotation.x = px; T.position.z = pz; ch.parent.updateWorldMatrix(true, false);
    A.steer = steerSolve(A.offCuts ? A.off : A, _sP.copy(at).applyMatrix4(_sM), (A.offCuts ? A.off.grip : grip) === 'reverse', A.steer, sw.fin && sw.fin.rail ? RAIL_MOST : undefined);
  }
  if (w <= 0) return;
  steerBy(A, w);
  if (A.flatKey && !sw.heavy && grip === "regular" && k >= A.go && k < A.tf){
    const envelope = THREE.MathUtils.smoothstep(k, A.go, A.go + (A.ts - A.go) * 0.35);
    levelFlat(R, A, w, w * envelope);
  }
}

/* A FINISHER'S BLADE IS IN HIM as it strikes (jedi/finisher.js). steerCut works the cut out ahead; what the arms' reach, the wrist and
   the room the body needs then left of it is measured on the strike's own frame and taken up, a few tries of it, and let go again
   through the follow-through. Call it once the pose is on (applySaberPose). `segment`: the live blade (jedi/bladehit.js) */
const _rb = new THREE.Vector3(), _rt = new THREE.Vector3(), _re = new THREE.Vector3(), _rd = new THREE.Vector3(), _ri = new THREE.Matrix4(), _rq = new THREE.Quaternion();
const RAIL = { tries: 4, near: 0.07, hand: 0.35, lo: 0.3, hi: 0.85 };   // near: m, close enough · hand: the hilt's share of a try · lo, hi: the part of the blade that is to meet him
export function railCut(R, held, sw, at, segment){
  const A = sw.anim, k = sw.t / sw.dur;
  if (!A || !at || k < A.ts - 1e-3 || k >= A.tf) return;
  if (!A.fix){
    A.fix = { hand: new THREE.Vector3(), turn: new THREE.Quaternion() };
    const h0 = _re.copy(saberPose.hand).clone(), b0 = saberPose.blade.clone();
    for (let i = 0; i < RAIL.tries && segment(_rb, _rt); i++){
      _rd.subVectors(_rt, _rb); const len = _rd.length(); _rd.divideScalar(len);
      const s = THREE.MathUtils.clamp(_re.subVectors(at, _rb).dot(_rd), len * RAIL.lo, len * RAIL.hi);
      _re.addScaledVector(_rd, -s);
      if (_re.length() < RAIL.near) break;
      R.chest.updateWorldMatrix(true, false); _ri.copy(R.chest.matrixWorld).invert();
      _rt.copy(_rb).add(_re).applyMatrix4(_ri); _rb.applyMatrix4(_ri); _re.copy(_rt).sub(_rb);   // (the miss, in chest space)
      saberPose.hand.addScaledVector(_re, RAIL.hand);
      saberPose.blade.multiplyScalar(s).addScaledVector(_re, 1 - RAIL.hand).normalize();
      applySaberPose(R, held, true, 0);
    }
    A.fix.hand.subVectors(saberPose.hand, h0); A.fix.turn.setFromUnitVectors(b0, saberPose.blade);
    return;
  }
  const w = 1 - THREE.MathUtils.smoothstep(k, A.ts, A.tf);
  saberPose.hand.addScaledVector(A.fix.hand, w);
  saberPose.blade.applyQuaternion(_rq.slerpQuaternions(SQ0, A.fix.turn, w)).normalize();
  applySaberPose(R, held, true, 0);
}

/* DEFLECT — the blade snaps to catch a bolt and flicks it away. Which catch is picked from where the bolt arrives
   (d.side: + weapon side; d.h: height against the chest) and from the last few catches, so a volley moves the blade
   between covers like the films instead of repeating one block. Returns the same body cue as guardPose. */
const ZONE_CYCLE = ['mid', 'high', 'mid', 'low'];
const _pick = { side: 1, cyc: 0, last: {} };
function pickDeflect(grip, d, form){
  const ps = SWING_STYLE[form] && SWING_STYLE[form].set;
  const set = (ps && DEFLECTS[ps]) || DEFLECTS[grip] || DEFLECTS.regular;   // (the saber staff has its own catches)
  // a saber lock (enemies/duel.js) always takes the same cover for its kind of bind: the bind looks the same every time
  if (d.fixed && set[d.fixed]) return set[d.fixed][0];
  // a bolt clearly off to one side is caught on that side; a bolt down the middle alternates forehand / cross-body
  const side = Math.abs(d.side) > 0.25 ? Math.sign(d.side) : -_pick.side;
  _pick.side = side;
  const h = d.h > 0.35 ? 'high' : d.h < -0.35 ? 'low' : ZONE_CYCLE[_pick.cyc++ % ZONE_CYCLE.length];
  const zone = h + (side > 0 ? 'R' : 'L'), list = set[zone], key = (ps || grip) + zone;
  // never the same catch twice running in a zone
  const last = _pick.last[key] ?? -1;
  const i = (last + 1 + (list.length > 2 && Math.random() < 0.5 ? 1 : 0)) % list.length;
  _pick.last[key] = i;
  return list[i];
}
/* MEET THE BLADE — fit a catch to where the foe's blade really is (d.contact, a world point from jedi/clash.js
   parryContact). The picked cover keeps its character (which side, what angle) but the hand is moved, within the arm's
   reach, and the blade turned just enough that the saber's length passes through the contact point. */
const ARM_SLACK = 0.04, BLADE_NEAR = 0.3, BLADE_FAR = 1.35;
const BLOCK_GIVE = { hand: 0.16, turn: 0.4 };   // (m, radians)
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _cc = new THREE.Vector3(), _m = new THREE.Vector3(), _d = new THREE.Vector3();
function fitContact(R, P, world, staff = false, keep = false){
  // the contact in chest space AS THE CATCH WILL HAVE THE CHEST: the cover turns the chest by its twist, so undo that
  // turn rather than reading the chest where it happens to stand this frame
  const ch = R.chest;
  ch.parent.updateWorldMatrix(true, false);
  _e.copy(ch.rotation); _e.y = P.twist;
  const C = ch.parent.worldToLocal(_cc.copy(world)).sub(ch.position).applyQuaternion(_q.setFromEuler(_e).invert());
  const hand = P.hand, blade = P.blade;
  // slide the hand so the cover's own blade line crosses the contact at a point along the blade (a saber staff's
  // cover that stands its FAR blade in the line meets it on that one, back past the far end of the hilt)
  const along = _m.subVectors(C, hand).dot(blade), farSide = staff && along < 0;
  const s = farSide ? THREE.MathUtils.clamp(along, -(STAFF.end + BLADE_FAR - 0.2), -(STAFF.end + 0.1))
                    : THREE.MathUtils.clamp(along, BLADE_NEAR, BLADE_FAR);
  hand.add(_m.copy(C).addScaledVector(blade, -s).sub(hand));
  // …but only as far as the arm goes
  const sh = R.armR.sh.position, reach = DIM.upper + DIM.fore - ARM_SLACK;
  _d.subVectors(hand, sh);
  if (_d.length() > reach) hand.copy(sh).addScaledVector(_d.normalize(), reach);
  // what the arm couldn't cover, the wrist makes up: turn the blade toward the contact
  const to = _d.subVectors(C, hand), dist = to.length();
  if (dist > 0.05){
    to.divideScalar(dist);
    if (farSide){
      const miss = _m.copy(C).addScaledVector(blade, Math.min(Math.max(dist, STAFF.end + 0.1), STAFF.end + BLADE_FAR)).sub(hand).length();
      if (miss > 0.02) blade.copy(to).negate();   // (the far blade turned onto it: the near one points away)
    } else {
      const miss = _m.copy(C).addScaledVector(blade, -Math.min(Math.max(dist, BLADE_NEAR), BLADE_FAR)).sub(hand).length();
      if (miss > 0.02) blade.copy(to);
    }
  }
  // a block taken for the way a cut comes in stays that block: it gives this much to reach the blade, and theirs is
  // brought the rest of the way onto it (enemies/cut-reach.js, jedi/clash.js crossBlades)
  if (keep && P.base){
    _d.subVectors(hand, P.base.hand); if (_d.length() > BLOCK_GIVE.hand) hand.copy(P.base.hand).addScaledVector(_d.normalize(), BLOCK_GIVE.hand);
    const a = blade.angleTo(P.base.blade); if (a > BLOCK_GIVE.turn) slerpDir(P.base.blade, _m.copy(blade), BLOCK_GIVE.turn / a, blade);
  }
  P.flick.multiplyScalar(0.3);   // the flick is for sending a bolt away: against a blade the saber stays on it
  P.flickHand.copy(hand).add(P.flick);
  P.flickBlade.copy(blade).addScaledVector(P.flick, 2.4).normalize();
}

/* a blow taken on a blade held out against it: the fist is driven back in and the blade knocked the way the blow went, and both come out again (`end`: the
   end of the hilt it fell on, -1 the staff's far one) */
/* the staff laid back leans to the weapon coming at it, and back to its own place when there is none: a little at a time, so it is never seen to jump */
function leanTo(R, d, dt){
  const P = d.pose, b = P.base, was = d.leant || (d.leant = { hand: P.hand.clone(), blade: P.blade.clone() }), k = Math.min(1, dt * 16);
  P.hand.copy(b.hand); P.blade.copy(b.blade); P.flick.copy(b.flick);
  if (d.contact) fitContact(R, P, d.contact, true, true);
  was.hand.lerp(P.hand, k); slerpDir(was.blade, P.blade, k, was.blade);
  P.hand.copy(was.hand); P.blade.copy(was.blade); P.flickHand.copy(P.hand); P.flickBlade.copy(P.blade);
}
const HOME = 0.3, SOFT_CATCH = 0.16, BACKWARD = new THREE.Vector3(0, 0, -1);
function giveWay(hand, blade, at, V, end = 1){
  const u = (G.gt - at) / V.t; if (!(u >= 0 && u < 1)) return;
  const g = Math.sin(Math.PI * Math.pow(u, 0.6)) * (1 - u * 0.4);
  hand.z -= V.hand * g * end; hand.y -= V.hand * 0.5 * g;
  _ax.crossVectors(blade, end < 0 ? Y : BACKWARD); if (_ax.lengthSq() < 1e-3) return;
  blade.applyAxisAngle(_ax.normalize(), V.turn * g).normalize();
}
const BIND_ON = t => Math.min(1, 0.25 + Math.max(0, t - 0.1) * 5);   // how much of the way the off hand goes to its place in a bind in a frame: all of it a moment in
const CAUGHT = { back: 0.09, down: 0.03, lean: 0.05 };   // m the hands give, and how far the body rocks with them
const staffIn = (held) => !!(held.root && held.root.userData.staff);   // the saber staff is in this hand
export function deflectPose(dt, R, held, grip, form, d){
  if (!saberPose.live) seed(R, held);
  saberPose.far = 0; saberPose.cut = null; saberPose.twoOwn *= Math.max(0, 1 - dt * 9);   // (no cut's any more, as in a guard)
  const G0 = guardSet(held, grip, form);
  const bg = G0.block, bO = offGuard(held, grip, form, G0, bg);
  if (!d.pose){
    // (straight out of a saber held away from him, a guard still waiting has further to come: it sets off as gently as it arrives, and is there in time)
    if (d.hold && !d.rear && !d.contact && saberPose.homeT > 0.05){ d.soft = true; d.time = SOFT_CATCH; }
    saberPose.homeT = 0;
    // (a cut is met by this form's block for the way it comes in; a bolt, or a saber lock, by one of the catches)
    const p = d.dir && !d.fixed ? blockCover(grip, form, d.dir, dualIn(held) ? offGripIn(held, grip) : null) : pickDeflect(grip, d, form);
    const j = () => d.fixed || d.dir ? 0 : (Math.random() - 0.5) * 0.06;
    const hand = p.hand.clone().add(_t.set(j(), j(), j()));
    const blade = p.blade.clone().add(_t.set(j() * 2, j() * 2, j() * 2)).normalize();
    d.pose = {
      hand, blade, pole: p.pole, twist: p.twist || 0,
      // the flick carries the hand on and turns the tip further the same way, sending the bolt back out
      flickHand: hand.clone().add(p.flick), flickBlade: blade.clone().addScaledVector(p.flick, 2.4).normalize(),
      from: { hand: saberPose.hand.clone(), blade: saberPose.blade.clone(), twist: saberPose.twist },
      flick: p.flick.clone(), off: p.off, one: p.one, lean: p.lean,
    };
    if (d.lock || d.hold || d.by || d.dir) d.pose.base = { hand: d.pose.hand.clone(), blade: d.pose.blade.clone(), flick: d.pose.flick.clone() };
    if (d.bind) bindHands(R, d.pose, d, bg.two); else if (d.contact && !d.rear) fitContact(R, d.pose, d.contact, staffIn(held), !!d.dir);
  } else if (d.bind) bindHands(R, d.pose, d, bg.two);   // (…with two blades in it: data/binds.js)
  else if (d.lock && d.contact){
    // A SABER LOCK tracks the bind every frame: the cover is fitted afresh (from its own unfitted shape, so it never
    // drifts) to where the foe's blade is now, so the two blades stay crossed at the one point as the bind sways
    d.pose.hand.copy(d.pose.base.hand); d.pose.blade.copy(d.pose.base.blade);
    fitContact(R, d.pose, d.contact, staffIn(held), !!d.dir);
  } else if (d.refit){   // a held guard on a duellist's line turned into the real catch: re-aim the held cover at the blade
    d.refit = false;
    d.pose.from.hand.copy(saberPose.hand); d.pose.from.blade.copy(saberPose.blade); d.pose.from.twist = saberPose.twist;
    if (d.pose.base){ d.pose.hand.copy(d.pose.base.hand); d.pose.blade.copy(d.pose.base.blade); d.pose.flick.copy(d.pose.base.flick); }   // (from its own shape each time, so it never drifts)
    if (d.contact) fitContact(R, d.pose, d.contact, staffIn(held), !!d.dir);
  }
  if (d.rear){ leanTo(R, d, dt); saberPose.homeT = HOME; }
  saberPose.met = !!d.by;
  if (d.snap){ d.snap = false; d.t = Math.max(d.t, d.dur * 0.3); }   // a blade on yours: the freeze shows the two of them crossed
  // an anticipated twirl (jedi/combat.js anticipateDeflect) leads the catch by d.lead seconds: until the bolt lands the
  // blade stays on its guard and wheels toward the bottom; the catch itself runs from the landing on
  const lead = d.lead || 0, tp = Math.max(0, d.t - lead);
  // a HELD catch (jedi/guardline.js: the guard waiting on a duellist's line) gets there fast and stays, no flick
  // (tired, it drifts there and hangs low: jedi/guard-tire.js)
  const tired = d.hold ? guardTired() : 0;
  const P = d.pose, k = d.hold || d.lock ? Math.min(0.3, d.t / ((d.time || 0.1) + 0.12 * tired) * 0.3) : Math.min(1, tp / (d.dur - lead));
  if (k < 0.3){
    const t = d.rear ? THREE.MathUtils.smootherstep(k / 0.3, 0, 1) : d.soft ? ss(k, 0, 0.3) : easeOut(k / 0.3);   // (a staff wheeled right round has a start as well as an end)
    arcLerp(P.from.hand, P.hand, t, PIVOT, saberPose.hand);
    slerpDir(P.from.blade, P.blade, t, saberPose.blade);
    saberPose.twist = P.from.twist + (P.twist - P.from.twist) * t;
  } else {
    const t = easeOut(Math.min(1, (k - 0.3) / 0.3));
    saberPose.hand.copy(P.hand).lerp(P.flickHand, t);
    slerpDir(P.blade, P.flickBlade, t, saberPose.blade);
    saberPose.twist = P.twist;
    // the weight of it: a blade caught drives your hands back toward you, and they push out again
    if (d.contact && !d.lock){ const g = Math.sin(Math.PI * Math.min(1, (k - 0.3) / 0.55)); saberPose.hand.z -= CAUGHT.back * g; saberPose.hand.y -= CAUGHT.down * g; saberPose.lean -= CAUGHT.lean * g; }
  }
  if (d.rear) giveWay(saberPose.hand, saberPose.blade, d.hitAt, BACK_GUARD.give, -1);
  if (tired > 0){
    const low = tired * easeOut(k / 0.3);
    saberPose.hand.y -= TIRE_YOURS.sag.hand * low; saberPose.blade.y -= TIRE_YOURS.sag.tip * low; saberPose.blade.normalize();
  }
  const jar = staggerK();   // a heavy blow on it: the blade is knocked over the way it was going, and comes back (jedi/stagger.js)
  if (jar > 0){
    const J = STAGGER.look, side = Math.sign(saberPose.blade.x) || 1;
    saberPose.hand.x += J.hand[0] * side * jar; saberPose.hand.y += J.hand[1] * jar;
    saberPose.blade.x += J.tip * side * jar; saberPose.blade.normalize();
  }
  // a catch turned into a twirl (data/poses.js DEFLECT_SPINS): the blade wheels once about the hand and is on the
  // catch's line again by the flick. Anticipated, the half turn to the bottom of the wheel is done at the landing (the
  // blade sweeping through it at speed) and the rest follows. The reverse grip keeps its blade along the forearm.
  const sp = d.spin;
  if (sp && sp.twirl && grip === 'regular'){
    let ang;
    if (lead){
      const w = Math.max(lead, 0.14);
      if (d.t < lead){ const u = d.t / lead; ang = Math.PI * (0.4 * u + 0.6 * u * u); }
      else { const v = Math.min(1, (d.t - lead) / w); ang = Math.PI + Math.PI * (0.4 * v + 0.6 * (1 - (1 - v) * (1 - v))); }
    } else { const p = Math.min(1, k / 0.6); ang = Math.PI * 2 * (p - Math.sin(Math.PI * 2 * p) / (Math.PI * 2)); }
    _wf.copy(saberPose.blade);
    saberPose.blade.applyAxisAngle(TWIRL_AXIS, -sp.twirl * sp.side * ang).normalize();
    if (staffIn(held)) shiftToMid(saberPose.hand, _wf, saberPose.blade);
  }
  saberPose.pole.lerp(P.pole, Math.min(1, dt * 30)).normalize();
  // the form's block decides the hands: Djem So closes both on the hilt, Makashi and Shien keep the free hand out. A
  // two-handed catch turned into a twirl lets go with the off hand while the blade wheels (as a two-handed cut's twirl)
  const wheel = !!(sp && sp.twirl && grip === 'regular' && !staffIn(held) && k < 0.6);
  saberPose.two += ((bg.two && !wheel && !P.one ? 1 : 0) - saberPose.two) * Math.min(1, dt * 14);
  // (Jar'Kai's covers leave the off elbow to the form's own block: one still playing as the form is switched may find none there)
  const off = wheel ? { hand: TWIRL_OFF, pole: OFF_POLE } : P.off ? { hand: P.off.hand, pole: P.off.pole || (bO.off || bg.off)?.pole || OFF_POLE } : bO.off || bg.off || G0.ready.off;
  const there = d.bind && k >= 0.3 ? 1 : 0;   // (bound, the off blade stays on theirs too)
  saberPose.palm += ((P.one && d.hitAt !== undefined ? 1 : 0) - saberPose.palm) * Math.min(1, dt * 8);   // (the free hand held out open)
  if (off){ saberPose.off.lerp(off.hand, there && P.off ? BIND_ON(d.t) : Math.min(1, dt * 12)); saberPose.offPole.lerp(off.pole, Math.min(1, dt * 12)).normalize(); }
  // Jar'Kai: the off blade crosses the catch (the X-block) or, on a bolt, mirrors it
  if (dualIn(held)){ slerpDir(saberPose.offBlade, (P.off && P.off.blade) || (!d.contact && bO.offBlade) || mirror(saberPose.blade, _mo), there ? BIND_ON(d.t) : Math.min(1, dt * 16), saberPose.offBlade); saberPose.offLive = false; }
  saberPose.lean += ((P.lean ?? bg.lean ?? 0) - saberPose.lean) * Math.min(1, dt * 12);
  return { torso: 0 };
}

/* THE CHEST FOLLOWS THE HAND — a follow-through is authored as a hand out past the far hip, but the chest was left facing
   ahead and only the arm went, folded flat across him. Past FOLLOW.from (how far round from straight ahead the hand is,
   to the far side) the rest is shared with the chest: it turns on by FOLLOW.k of it, and the pose turns back by as much
   inside it, so the hilt and the blade stay exactly where they were in the world and it is the shoulder that comes round. */
export const FOLLOW = { from: 0.15, k: 0.6, most: 0.5, backK: 0.75, backMost: 0.7, rate: 34 };
function followWant(h, blade, two, staff){
  const over = Math.atan2(-h.x, Math.max(h.z, 0.12));
  // (two hands on the hilt out past the weapon hip: the off shoulder has as far to come the other way)
  const down = staff ? STAFF.off : 0.15, back = two > 0.01 ? Math.atan2(h.x - blade.x * down, Math.max(h.z - blade.z * down, 0.12)) : 0;
  const share = a => THREE.MathUtils.clamp((a - FOLLOW.from) * FOLLOW.k, 0, FOLLOW.most);
  return h.y > 0.6 ? 0 : THREE.MathUtils.clamp((back - FOLLOW.from) * FOLLOW.backK, 0, FOLLOW.backMost) * two - share(over);
}
function follow(R, held, dt){
  const want = dualIn(held) ? 0 : followWant(saberPose.hand, saberPose.blade, saberPose.two * saberPose.reach, held.root && held.root.userData.staff);
  saberPose.follow += (want - saberPose.follow) * (1 - Math.exp(-FOLLOW.rate * dt));
  return saberPose.follow;
}
const _cb = new THREE.Vector3(), _w0 = new THREE.Vector3(), _w1 = new THREE.Vector3();

/* Solve the live pose onto the rig: weapon arm by IK, blade aimed, off hand on the hilt (two-handed) or free. */
export function applySaberPose(R, held, offFree = true, dt = 1 / 60){
  const cutting = saberPose.cut;
  poseArms(R, held, offFree, dt);
  layWay(R, held, cutting);
}
function poseArms(R, held, offFree, dt){
  if (saberPose.cut){ armsByPlan(R, held, saberPose.cut); saberPose.cut = null; }
  // a grip change turns the hilt over in the hand; the wrist follows it round, so the blade itself stays on course
  // (the Darksaber has no flippable root: it's always held regular)
  const r = held.root, to = r ? r.userData.gripTo : undefined;
  if (to !== undefined && r.rotation.x !== to){
    const d = to - r.rotation.x, st = GRIP_TURN * dt;
    r.rotation.x = Math.abs(d) <= st ? to : r.rotation.x + Math.sign(d) * st;
  }
  if (dt > 0){ saberPose.vh.subVectors(saberPose.hand, saberPose.wasH).divideScalar(dt); saberPose.vb.subVectors(saberPose.blade, saberPose.wasB).divideScalar(dt); saberPose.wasH.copy(saberPose.hand); saberPose.wasB.copy(saberPose.blade);
    saberPose.vo.subVectors(saberPose.off, saberPose.wasO).divideScalar(dt); saberPose.vob.subVectors(saberPose.offBlade, saberPose.wasOb).divideScalar(dt); saberPose.wasO.copy(saberPose.off); saberPose.wasOb.copy(saberPose.offBlade); }
  R.chest.rotation.y = saberPose.twist + follow(R, held, dt);
  saberPose.armsRig = R;   // (this rig's arms were solved here this frame: anim/inertia.js leaves them be)
  saberPose.offRig = null;
  R.armR.soft = R.armL.soft = saberPose.far > 0 ? 0 : saberPose.soft;
  R.armR.quick = saberPose.far > 0 ? poseNow() : -1; R.armL.quick = saberPose.far > 0 && saberPose.offPlan ? poseNow() : -1;   // (in a cut the arms go by their plan)
  const staff = !!(r && r.userData.staff);
  // the trunk the arms keep clear of, for this hero's build (model/index.js): the Jedi's, or the Mando's with the Darksaber
  const fit = R.chest.userData.bodyFit, F = fit && (r ? fit.jedi : fit.mando || fit.jedi);
  BODY_FIT.x = F ? F.x : 1; BODY_FIT.z = F ? F.z : 1;
  _ch.copy(saberPose.hand).applyAxisAngle(Y, -saberPose.follow); _cb.copy(saberPose.blade).applyAxisAngle(Y, -saberPose.follow);
  keepClear(_ch, _cd.copy(_cb), staff);
  saberPose.past = saberPose.far > 0 ? 1 : Math.max(0, saberPose.past - dt / FLOOR.after);
  if (staff || saberPose.past > 0){ R.chest.updateWorldMatrix(true, false); offFloor(R, _ch, _cd, staff, !!r && Math.abs(r.rotation.x) < Math.PI / 2, staff ? 1 : saberPose.past); }
  clearEase(saberPose.clear, _cb, _cd, dt, saberPose.vc);
  girdle(R.armR, _w0.copy(_ch).add(saberPose.room), dt);
  { const tw = dualIn(held) ? 0 : saberPose.two * saberPose.reach; girdle(R.armL, _w1.copy(saberPose.off).lerp(_w0.addScaledVector(_cd, staff ? -STAFF.off : -0.15), tw), dt); }
  // ROOM FOR THE OFF ARM: with both hands on the hilt out on the weapon side, the off arm has to reach right across the
  // chest; a cut that brings the hilt round there (a broad Shii-Cho sweep) carries it further out in front, so the off
  // arm passes before the chest instead of through it. Eased in and out, and only as far as the hilt is across.
  saberPose.cross += (saberPose.crossWant - saberPose.cross) * Math.min(1, dt * 10);
  saberPose.crossWant = 0;
  saberPose.roll += (saberPose.rollWant - saberPose.roll) * Math.min(1, dt * 14); saberPose.rollWant = 0;
  if (saberPose.cross > 0.01 && saberPose.two > 0.01){
    const over = THREE.MathUtils.smoothstep(_ch.x, -0.05, 0.25), need = 0.3 + 0.35 * over;
    if (_ch.z < need) _ch.z += (need - _ch.z) * over * saberPose.cross * saberPose.two;
  }
  // ROOM FOR THE ARMS: a hilt held in tight to the body (a two-handed follow-through out at the weapon hip, a low
  // guard, an overhead chamber right over the head) can leave no way for an arm to reach it except through the chest,
  // the belly or the skull. The hilt is brought out in front just far enough that both arms clear (roomFor), eased.
  // Where even that can't make room for the off arm (a two-handed follow-through carried far out past the weapon hip, the
  // off shoulder already at full stretch), the off hand lets go of the pommel for those frames, as a real two-handed
  // finish does, and takes it again on the way back (saberPose.reach, eased; the staff's hands never let go).
  const dual = dualIn(held);
  if (saberPose.far > 0) holdIn(_ch, _cd, dual ? 0 : saberPose.two, R.armR.sh.position, R.armL.sh.position, R.armR.wr.userData._fistOff || FIST0, R.armL.wr.userData._fistOff || FIST0, saberPose.far, staff ? STAFF.off : 0.15);
  // (in a jump, a step or a flip it is asked before the hand sets off, and while it is on its way: a hand that goes for the hilt and turns back halfway flinches)
  const early = saberPose.sprung && saberPose.asks, both = dual ? 0 : early ? 1 : saberPose.two;
  roomFor(R, _ch, _cd, both, staff, R.armR, _room);
  const blocked = !ROOM.ok && both > 0.01 && !dual && !staff && !saberPose.far;   // (…but not in a cut: a hold taken for it is kept)
  if (blocked) roomFor(R, _ch, _cd, 0, staff, R.armR, _room);
  saberPose.shut = blocked;
  saberPose.reach += ((blocked && !early ? 0 : 1) - saberPose.reach) * Math.min(1, dt * (blocked ? 26 : 12));
  roomEase(saberPose.room, _room, dt);
  _ch.add(saberPose.room);
  // the weapon arm: the fist (the hilt's hold) on the pose's hand point, the wrist turned to aim the blade
  const rest = held.node.userData.restQ || IDQ, swordArm = () => gripAt(R, R.armR, _ch, saberPose.pole, held.node.position, () => {
    // REVERSE-GRIP WRIST: the blade leaves the pinky side of the fist, so it can lie back along the forearm or stand
    // square off it, but never run on out past the knuckles (that reads as a punch-dagger). Whatever the pose asked for,
    // the part of the blade pointing on along the forearm is taken off, so every reverse cut, catch, flip and blend
    // between them hooks the blade out from the fist with the fist leading. Scaled by how far the hilt has turned over.
    const rev = r ? 1 - Math.abs(r.rotation.x) / Math.PI : 0;
    _aim.copy(_cd);
    if (rev > 0.01 && reverseWrist(R, _aim, rev)) keepClear(_t.copy(_ch), _aim, staff);
    holdAim(R.chest, R.armR.wr, held.node, bladeAxis(held, _ax), _aim, rest, null, null, saberPose.far > 0 ? SWORD_WRIST : WRIST_LIMITS, undefined, saberPose.far > 0 ? WRIST_SNAP : WRIST_RATE * (1 - WHIRLED * saberPose.whirl));
  }, 1, true);
  swordArm();
  if (!offFree) return;
  // off hand: blend between its own target and the pommel end of the hilt (on the saber staff, its own grip further
  // down the long hilt: model/weapons.js STAFF.off)
  bladeAxis(held, _ax).multiplyScalar(staff ? -STAFF.off : -0.15);
  pointInChest(R.chest, held.node, _ax, _grip);
  const two = saberPose.two * saberPose.reach;
  _t.copy(saberPose.off).lerp(_grip, two);
  _p.copy(saberPose.offPole);
  // two-handed, the off elbow flares out to its own side (as a real two-handed grip does), so the arm reads past the
  // body from the camera behind instead of tucking out of sight in front of the chest
  // (eased in with the grip: a pole that flipped at the half way had the whole off arm swing round in one frame)
  // (and reaching across to the weapon side it hangs under the forearm, instead of standing out level with the shoulder)
  if (two > 0.01) _p.lerp(_w1.copy(TWO_POLE).lerp(TWO_CROSS, THREE.MathUtils.smoothstep(_t.x, -0.05, 0.2)).normalize().lerp(saberPose.twoPole, saberPose.twoOwn).normalize(), THREE.MathUtils.smoothstep(two, 0.15, 0.85)).normalize();
  saberPose.offShown.copy(_p);
  if (dualIn(held)){
    // JAR'KAI: the off hand's own saber, kept out of the body and aimed like the main one
    const orr = held.off.root, oto = orr && orr.userData.gripTo;
    if (oto !== undefined && orr.rotation.x !== oto){   // its own grip change turns its hilt over too
      const dd = oto - orr.rotation.x, st = GRIP_TURN * dt;
      orr.rotation.x = Math.abs(dd) <= st ? oto : orr.rotation.x + Math.sign(dd) * st;
    }
    const cut = saberPose.far > 0;
    _mb.copy(saberPose.offBlade);
    keepClear(_t, _mb);   // (the body column is symmetric: the same test keeps the off blade out of it)
    clearEase(saberPose.offClear, saberPose.offBlade, _mb, dt, saberPose.voc);
    if (cut) holdIn(_t, _mb, 0, R.armL.sh.position, null, R.armL.wr.userData._fistOff || FIST0, null, saberPose.far, 0);
    // (Jar'Kai's off blade cuts on an arc shifted across from the lead's, which can carry its fist right across the
    // chest: it may be brought further out than the lead's)
    roomEase(saberPose.offRoom, roomFor(R, _t, _mb, 0, false, R.armL, _room, ROOM.offMost), dt);
    _t.add(saberPose.offRoom);
    const on = held.off.node;
    gripAt(R, R.armL, _t, _p, on.position, () => {
      const orev = orr ? 1 - Math.abs(orr.rotation.x) / Math.PI : 0;   // a reversed off saber hooks out from the fist like the main one
      _aim.copy(_mb);
      if (orev > 0.01 && reverseWrist(R, _aim, orev, R.armL, -1)) keepClear(_s.copy(_t), _aim);
      holdAim(R.chest, R.armL.wr, on, bladeAxis({ root: orr }, _ax), _aim, on.userData.restQ || IDQ, null, null, cut ? SECOND_WRIST : WRIST_LIMITS, undefined, cut ? WRIST_SNAP : WRIST_RATE);
    }, 1, true);
    return;
  }
  /* TWO HANDS ON ONE HILT: the off fist closes on the grip below the main one, the same way round (its thumb toward
     the blade too), so both hands wrap the hilt instead of the off wrist resting against it. Its turn and its reach
     onto the hilt fade in with `two`; a free off hand hangs open from a straight wrist. */
  if (two < 0.01){ solveArmClear(R.armL, _t, _p); onBack(R.armL, _t, _p); R.armL.wr.quaternion.identity(); return; }
  offOnHilt(R, held, staff, two);
  // THE HILT COMES TO THE HAND: at the ends of a stroke the second arm can be a few centimetres short of it. It is brought in by as much, blade and
  // all, and both arms take it there; a hand left behind in the middle of a cut reads as letting go
  const close = hiltComes(two);
  if (close > 0) for (let i = 0; i < 3; i++){
    if (offShort(R, two).lengthSq() < 0.006 * 0.006) break;
    _ch.addScaledVector(_gap, close); swordArm();
    pointInChest(R.chest, held.node, bladeAxis(held, _ax).multiplyScalar(staff ? -STAFF.off : -0.15), _grip); _t.copy(saberPose.off).lerp(_grip, two);
    offOnHilt(R, held, staff, two);
  }
  saberPose.offRig = R; saberPose.offNew = true; offJoints(R).forEach((n, i) => _oq[i].copy(n.quaternion));
}
const offJoints = R => [R.armL.sh, R.armL.el, R.armL.wr], _oq = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], _os = _oq.map(q => q.clone());
/* THE SECOND HAND, LAST — two things move the hilt after both arms have taken it: the last clearing of the blade turns it in the
   first fist (anim/bladeclear.js), and a change of move blends each arm by itself (anim/inertia.js). The second hand closes on it
   again after each of them, where the hilt really lies, or it held air for two or three frames as a cut began, the blade at its
   fastest. Not where another pose has taken that arm since it was solved (looked at once a frame, before the blend moves it too).
   Says whether anything moved. */
export function secondHand(R, held){
  if (saberPose.offRig !== R || !held) return false;
  const J = offJoints(R);
  if (saberPose.offNew && J.some((n, i) => Math.abs(n.quaternion.dot(_oq[i])) < 0.999999)){ saberPose.offRig = null; return false; }
  saberPose.offNew = false;
  const two = saberPose.two * saberPose.reach, k = THREE.MathUtils.smoothstep(two, 0.6, 0.95), staff = !!(held.root && held.root.userData.staff);
  if (k <= 0) return false;
  pointInChest(R.chest, held.node, bladeAxis(held, _ax).multiplyScalar(staff ? -STAFF.off : -0.15), _grip); _t.copy(saberPose.off).lerp(_grip, two);
  if (offShort(R, two).lengthSq() < 0.004 * 0.004) return false;
  J.forEach((n, i) => _os[i].copy(n.quaternion));
  offOnHilt(R, held, staff, two, true);
  const close = hiltComes(two);
  if (close > 0) for (let i = 0; i < 3; i++){   // (out of its reach: the hilt comes to it, as in applySaberPose, the blade as it points)
    if (offShort(R, two).lengthSq() < 0.006 * 0.006) break;
    carryArm(R, R.armR, _gap.multiplyScalar(close));
    pointInChest(R.chest, held.node, bladeAxis(held, _ax).multiplyScalar(staff ? -STAFF.off : -0.15), _grip); _t.copy(saberPose.off).lerp(_grip, two);
    offOnHilt(R, held, staff, two, true);
  }
  if (k < 1) J.forEach((n, i) => n.quaternion.slerpQuaternions(_os[i], n.quaternion.clone(), k));
  return true;
}
const _off2 = new THREE.Vector3(), _gap = new THREE.Vector3();
// how far the second hand is from where it was asked to be (`_t`). While it is still on its way onto the hilt only its wrist is asked there, and the fist by
// as much as it has closed (gripAt's `k`): the rest of the way is not a hand that can't reach, and the hilt mustn't go after it
const offShort = (R, two) => pointInChest(R.chest, R.armL.wr, _off2.copy(OFF_FIST).multiplyScalar(two), _gap).sub(_t);
const hiltComes = two => saberPose.far > 0 ? ss(two, 0.7, 0.98) : 0;
// the second fist to `_t` on the hilt as it lies, its elbow toward `_p`, or (`stay`) where it is
function offOnHilt(R, held, staff, two, stay){
  axisInChest(R.chest, held.node, bladeAxis(held, _ax), _bd);
  const aim = () => {
    holdAim(R.chest, R.armL.wr, null, _ax.copy(Y).applyQuaternion(OFF_FLIP), _bd, OFF_REST_Q, null, null, saberPose.far > 0 ? LOOSE_WRIST : WRIST_LIMITS, undefined, saberPose.far > 0 ? WRIST_SNAP : WRIST_RATE);
    if (two < 0.99) R.armL.wr.quaternion.slerp(IDQ, 1 - two);
  };
  if (stay) fistTo(R, R.armL, _t, OFF_FIST, aim, two);
  else gripAt(R, R.armL, _t, _p, OFF_FIST, aim, two);   // (not eased: this fist has to stay closed on the main hilt through the fastest cut)
}
/* A HAND SET ON THE BACK (Makashi's off hand at rest): solveArmClear brings any wrist round from behind the body to beside it,
   which put this one inside his waist. A pose that asks for a hand clear behind the back gets it there: the plain solve,
   blended in over the last of the way round (BEHIND: how far back it starts, and is all of it: m) */
const BEHIND = [0.14, 0.25], _bs = new THREE.Quaternion(), _be = new THREE.Quaternion();
function onBack(A, target, pole){
  const k = THREE.MathUtils.smoothstep(-target.z, BEHIND[0] * BODY_FIT.z, BEHIND[1] * BODY_FIT.z) * (1 - THREE.MathUtils.smoothstep(Math.abs(target.x), 0.24, 0.32));   // (not one swung back beside him in a run)
  if (k <= 0) return;
  _bs.copy(A.sh.quaternion); _be.copy(A.el.quaternion);
  solveArm(A, target, pole);
  A.sh.quaternion.slerpQuaternions(_bs, A.sh.quaternion.clone(), k); A.el.quaternion.slerpQuaternions(_be, A.el.quaternion.clone(), k);
}
// an arm moved by `by` (chest space), its hand turned as it was
const _cw = new THREE.Quaternion(), _ce = new THREE.Quaternion(), _cp = new THREE.Vector3(), _cq = new THREE.Vector3();
function carryArm(R, A, by){
  _cw.copy(relRot(R.chest, A.wr, _ce)); wristInChest(R.chest, A, _cp).add(by);
  A.el.updateWorldMatrix(true, false); pointInChest(R.chest, A.el, _cq.set(0, 0, 0), _cq).sub(A.sh.position);   // (its elbow by the side it is on)
  solveArm(A, _cp, _cq.normalize());
  A.el.updateWorldMatrix(true, false); A.wr.quaternion.copy(relRot(R.chest, A.el, _ce).invert()).multiply(_cw);
  A.wr.updateWorldMatrix(true, true);
}
const _aim = new THREE.Vector3(), _bd = new THREE.Vector3();
const TWO_POLE = new THREE.Vector3(-0.85, -0.5, -0.15).normalize(), TWO_CROSS = new THREE.Vector3(-0.3, -0.95, 0.1).normalize(), _room = new THREE.Vector3();

/* ROOM — how far, and which way, the fist `h` must be brought for its arm (and, `two` of the way, the off arm on the
   hilt's pommel, blade `d`) to reach it clear of the body (ik.js reachCost): the least move, up to ROOM.most, along any
   of a few ways out (forward, out to the arm's own side, both, forward and up). Each wrist is where the fist will be
   less the fist's own offset from it (gripAt). Bisected to the edge, so it moves smoothly with the pose. Written into
   `out` (chest space); ROOM.ok is false where no way clears. */
export const ROOM = { most: 0.22, offMost: 0.4, tol: 0.004, rate: 30, ok: true };
const _rh = new THREE.Vector3(), _rg = new THREE.Vector3(), _rw = new THREE.Vector3(), _rv = new THREE.Vector3(), FIST0 = new THREE.Vector3(0, -0.1, 0.06);
const WAYS = [[0, 0, 1], [1, 0, 0], [0.7, 0, 0.7], [0, 0.55, 0.83]].map(v => new THREE.Vector3(...v).normalize());
function roomFor(R, h, d, two, staff, arm = R.armR, out, most = ROOM.most){
  const offOf = a => a.wr.userData._fistOff || FIST0, side = arm === R.armL ? -1 : 1;
  const cost = v => {
    _rh.copy(h).add(v);
    // (the fist itself too, a hand's thickness round it: a hilt held against the chest or right over the head)
    let c = reachCost(arm.sh.position, _rw.copy(_rh).sub(offOf(arm))) + bodyCost(_rh, 0.05);
    if (two > 0.01){
      _rg.copy(_rh).addScaledVector(d, staff ? -STAFF.off : -0.15);
      c += two * bodyCost(_rg, 0.05);
      c += two * reachCost(R.armL.sh.position, _rg.sub(offOf(R.armL)));
    }
    return c;
  };
  ROOM.ok = true;
  out.set(0, 0, 0);
  if (cost(out) <= ROOM.tol) return out;
  let best = Infinity, lo = Infinity, loV = null;
  for (const W of WAYS){
    const way = _rv.set(W.x * side, W.y, W.z);
    if (cost(way.clone().multiplyScalar(most)) > ROOM.tol){
      for (let i = 1; i <= 4; i++){ const v = way.clone().multiplyScalar(most * i / 4), c = cost(v); if (c < lo){ lo = c; loV = v; } }
      continue;
    }
    let z0 = 0, z1 = Math.min(best, most);
    if (best < Infinity && cost(way.clone().multiplyScalar(z1)) > ROOM.tol) continue;   // (no nearer than the best so far)
    for (let i = 0; i < 7; i++){ const m = (z0 + z1) / 2; if (cost(way.clone().multiplyScalar(m)) <= ROOM.tol) z1 = m; else z0 = m; }
    if (z1 < best - 0.01){ best = z1; out.copy(way).multiplyScalar(z1); }   // (the first way, forward, wins a near tie)
  }
  if (best === Infinity){ ROOM.ok = false; out.copy(loV); }
  return out;
}
// eased toward what's needed (a move of the hilt, chest space)
function roomEase(cur, want, dt){ cur.lerp(want, Math.min(1, dt * ROOM.rate)); }
// the off hand's fist on the main hilt: FIST mirrored, and the hilt laid through it as in the main hand (model/weapons.js)
const OFF_FIST = new THREE.Vector3(...saberFistAt(-1));
const OFF_REST_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...hiltTurn(-1))), OFF_FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);

/* JAR'KAI'S FOLLOW-UP — the off hand swings the SAME cut as the main hand, the same way across the body (a cut to the
   left takes both blades left), a beat behind: a forehand of the one is answered by a backhand of the other (cutKeys, mirrorKey), so both
   arms are drawn to one side of him and thrown across to the other. Each grip pairing has its own beat (data/poses.js
   SWING_STYLE.jarkai.dual): both forward, a parallel two-beat; forward with the off saber reversed, the reversed blade raking
   through well after; both reversed, the twin blades almost as one. A cut straight down or up the middle (no side to travel to)
   brings both blades down or up together (`sync`). While its stroke runs, saberPose.offLive is up (jedi/bladehit.js cuts). */
// (its own clock, that beat behind. In a cut he spins right round in, its blow waits for him to come round again: a beat behind the first it fell
// with his back to the foe)
const OFF_SPUN = 0.32;
const offAt = (A, k) => { const D = A.dual, lag = A.spin ? OFF_SPUN : (A.lateral ? D.lag : D.sync ?? D.lag) ?? 0.2; return lag > 0 ? Math.max(0, (k - lag) / (1 - lag)) : k; };
function dualSwing(A, k, style, sw, held){
  const D = A.dual, k2 = offAt(A, k);
  cutAt(A, A.off, style, sw, held, k2, saberPose.off, saberPose.offBlade);
  // (a shoto: the shoulders and the whole body go in behind the short blade as it strikes; the hips are anim/swing-body.js.
  // An overhead hardly turns: the hand is beside the head, and the shoulders would carry it through the face)
  if (D.body){
    A.drive = sw.recoil ? 0 : THREE.MathUtils.smoothstep(k2, A.wind * 0.4, A.ts * 0.92) * (1 - THREE.MathUtils.smoothstep(k2, A.ts + (A.tf - A.ts) * 0.45, Math.min(1, A.tf + 0.2)));
    saberPose.twist += D.turn * (A.lateral ? 1 : 0.25) * A.drive; saberPose.lean += D.lean * A.drive;
  }
  saberPose.offLive = !sw.recoil && !(sw.split && !A.offCuts) && k2 >= A.tc * 0.6 && k2 <= Math.min(0.92, A.tf + 0.05);
  saberPose.palm = 0;
}

const REV_ALONG = 0.12;   // the most the reverse blade may point on along the forearm (dot of blade and elbow → wrist)
const REV_KEEP = 0.35;    // out of a cut: how much the side of the arm it stood out on a frame ago counts
const _dn = new THREE.Vector3(), _el = new THREE.Vector3(), _wr = new THREE.Vector3(), _fa = new THREE.Vector3(), _mi = new THREE.Matrix4();
function reverseWrist(R, d, rev, arm = R.armR, side = 1){
  R.chest.updateWorldMatrix(true, false);
  _mi.copy(R.chest.matrixWorld).invert();
  _el.setFromMatrixPosition(arm.el.matrixWorld).applyMatrix4(_mi);
  _wr.setFromMatrixPosition(arm.wr.matrixWorld).applyMatrix4(_mi);
  const f = _fa.subVectors(_wr, _el);
  if (f.lengthSq() < 1e-6) return false;
  f.normalize();
  const along = d.dot(f), was = arm.wr.userData._revOut || (arm.wr.userData._revOut = { t: -1e9, now: new THREE.Vector3(), last: new THREE.Vector3() }), t = poseNow();
  if (was.t !== t){ if (t - was.t < 100) was.last.copy(was.now); else was.last.set(0, 0, 0); was.t = t; was.now.set(0, 0, 0); }   // (the side it stood out on a frame ago)
  if (along <= REV_ALONG){ was.now.copy(d).addScaledVector(f, -along); return false; }
  d.addScaledVector(f, -(along - REV_ALONG) * rev);
  /* IN A CUT the blade goes from trailing the fist to leading it, and by the short way it would pass dead along the
     forearm: with that taken off it flicked from one side of the arm to the other in a frame. What is taken off is
     turned DOWN across the arm instead (and a little out), so the blade rolls round under the fist from side to side. */
  if (saberPose.roll > 0.01){
    _dn.set(side * 0.35, -1.07, 0.1); _dn.addScaledVector(f, -_dn.dot(f)).normalize();
    d.addScaledVector(_dn, (along - REV_ALONG) * rev * saberPose.roll);
  }
  /* OUT OF A CUT too (a blade let down off the shoulder as he lands and runs on): with next to nothing left to stand out by, it keeps to
     the side of the arm it was on, and goes round to the other as that one grows, not from the one to the other in a frame */
  else if (was.last.lengthSq() > 1e-4){ _dn.copy(was.last).addScaledVector(f, -was.last.dot(f)); if (_dn.lengthSq() > 1e-4) d.addScaledVector(_dn.normalize(), REV_KEEP * rev); }
  // a blade asked to point dead along the forearm has no side left to stand out on: hook it out to the weapon side
  if (d.lengthSq() < 0.04){ d.set(side, -0.2, 0.3); d.addScaledVector(f, -d.dot(f)); }
  d.normalize(); was.now.copy(d).addScaledVector(f, -d.dot(f));
  return true;
}

/* hand the arms back to plain joint animation (Force casts, flight…); the next guard re-seeds from there */
export function releaseSaberPose(R, dt){
  saberPose.live = false;
  R.armR.wr.quaternion.slerp(IDQ, Math.min(1, dt * 10));
  R.chest.rotation.y += (0 - R.chest.rotation.y) * Math.min(1, dt * 10);
}
const IDQ = new THREE.Quaternion();
