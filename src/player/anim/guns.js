// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Mandalorian gun holds, Din Djarin style: blasters ride low at the hip until he shoots, then snap up one-handed
// (point-shooting down the arm at the reticle); the disruptor is shouldered with the off hand on the foregrip.
// Same chest-space IK as the saber (anim/ik.js); visual only, bolts still leave from muzzleOrigin() in weapons.js.

import { VENT_ACT } from '../../data/gun-weight.js';
import { G, player as hero, isTrooper, isMando } from '../../state.js';
import * as THREE from 'three';
import { solveArm, holdAim, gripAt, pointInChest, trueAim, WRIST_LIMITS, WRIST_RATE } from './ik.js';
import { fistAt } from '../model/weapons.js';
import { DIM } from '../model/rig.js';
import { stockBack, ventPose } from './gun-weight.js';
import { handAct, mandoCarry } from './mando-motion.js';

const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
const _aim = new THREE.Vector3(), _d = new THREE.Vector3(), _h = new THREE.Vector3(), _p = new THREE.Vector3(), _m = new THREE.Matrix4();
const POLE_R = new THREE.Vector3(0.6, -0.8, -0.1).normalize(), POLE_L = new THREE.Vector3(-0.6, -0.8, -0.1).normalize();
const LOW_DIR = new THREE.Vector3(0.05, -0.55, 0.84).normalize();

/* THE TROOPER'S DC-17 REST (Captain Rex's carry): between shots the gun hand holds its pistol up by the shoulder, muzzle
   to the sky, and the off hand lets the other hang at his side, muzzle at the ground. Hand points and muzzle directions
   are in chest space (armR is the gun hand; its shoulder sits at +x). `up` is the way the pistol's top faces: the
   raised one turned so its sights face back toward him. */
const REX = {
  // (the fist just under the shoulder and out in front, so the elbow hangs by the ribs and the forearm stands up: the
  // pistol rises past the helmet's cheek instead of the hand lying on the visor with the elbow cocked out level)
  R: { hand: new THREE.Vector3(0.29, 0.27, 0.3), dir: new THREE.Vector3(0.1, 1, 0.08).normalize(), up: new THREE.Vector3(0.3, 0, -1).normalize() },
  L: { hand: new THREE.Vector3(-0.29, -0.4, 0.09), dir: new THREE.Vector3(-0.03, -0.95, 0.3).normalize(), up: new THREE.Vector3(0, 0.3, 1).normalize() },
};
// ON THE RUN both come up: the off hand's pistol raised by its shoulder as the gun hand's is (REX.R, mirrored)
const REX_RUN_L = { hand: new THREE.Vector3(-0.29, 0.27, 0.3), dir: new THREE.Vector3(-0.1, 1, 0.08).normalize(), up: new THREE.Vector3(-0.3, 0, -1).normalize() };
// the raised arm's elbow: down by the ribs and a little back (the drawn arm's pole, out and down, cocked it out level)
const REX_POLE_R = new THREE.Vector3(0.25, -1, -0.15).normalize(), REX_POLE_L = new THREE.Vector3(-0.25, -1, -0.15).normalize();
const _poleR = new THREE.Vector3(), _poleL = new THREE.Vector3();
const _restL = { hand: new THREE.Vector3(), dir: new THREE.Vector3(), up: new THREE.Vector3() };
const _u = new THREE.Vector3();

/* per-gun live state: how "drawn" it is (0 hip → 1 aimed), smoothed so the draw is a fast snap, the re-holster slow */
const draw = { R: 0, L: 0, vR: 0, vL: 0, rifle: 0, run: 0, dive: 0 };
const DIVE_OFF = new THREE.Vector3(-0.3, 0.5, 0.42);
// (another figure posed with this code for a moment takes its own: player/stand-in.js) returns what was here, puts `o` in
export function gunMemo(o){ const was = { ...draw }; if (o) Object.assign(draw, o); return was; }

/* the reticle point (world) → a unit aim direction from a shoulder, in chest space */
export function aimFrom(chest, shoulder, worldPoint, out){
  chest.updateWorldMatrix(true, false);
  out.copy(worldPoint).applyMatrix4(_m.copy(chest.matrixWorld).invert());
  return out.sub(shoulder).normalize();
}

// the same, on a spring: up at `w`, down again at an easy pace
function drawOn(n, to, dt, w){
  if (to < draw[n]) w = 7;
  const v = 'v' + n, d = draw[n] - to, e = Math.exp(-w * dt), j = ((draw[v] || 0) + w * d) * dt;
  draw[n] = Math.min(1, Math.max(0, to + (d + j) * e)); draw[v] = ((draw[v] || 0) - j * w) * e;
}
const _actH = new THREE.Vector3();
/* One pistol arm. side: 'R' (gun hand) or 'L' (off-hand gun). drawn: 0..1. recoil kicks the hand up and back. */
function pistolArm(R, arm, gun, aimDir, k, recoil, pole, rest = null){
  const sh = arm.sh.position;
  const sx = Math.sign(sh.x);
  // hip: a low ready by the holster, muzzle angled at the ground ahead (or the trooper's rest: REX above)
  const hip = rest ? _h.copy(rest.hand) : _h.set(0.23 * sx, -0.33, 0.24);   // (elbows soft, the hands a little ahead of the hips)
  // drawn: arm nearly straight down the aim line from the shoulder (point shooting), recoil lifts it
  const reach = DIM.upper + DIM.fore - 0.04 - recoil * 0.12;
  _p.copy(sh).addScaledVector(aimDir, reach);
  _p.y += recoil * 0.06;
  // (his hand gone for the gun, or tipping it over to vent: the Mandalorian's, anim/mando-motion.js)
  const act = isMando() && hero.pistols && (gun === hero.pistols.R || gun === hero.pistols.L) ? handAct() : null, ak = act ? act.k : 0;
  if (act) hip.lerp(_actH.copy(act.hand).setX(act.hand.x * sx), ak);
  hip.lerp(_p, k);
  _d.copy(rest ? rest.dir : LOW_DIR);
  if (act) _d.lerp(_actH.copy(act.dir).setX(act.dir.x * sx), ak);
  _d.lerp(aimDir, k).normalize();
  const V = isTrooper() ? ventPose() : null;
  _d.y += recoil * 0.5 - (V ? V.dip * 0.5 : 0); _d.normalize();          // muzzle flip (and dipped to vent)
  _u.copy(rest ? _u.copy(rest.up).lerp(Y, k).normalize() : Y);
  if (act) _u.lerp(_actH.copy(act.up).setX(act.up.x * sx), ak * (1 - k)).normalize();
  if (V){ _u.x += sx * V.tip * 1.1 * k; _u.normalize(); hip.z -= 0.1 * V.hand * k; }   // (both DC-17s rolled outward, the coils to the air)
  // the gun's grip in the fist, the wrist pointing it (anim/ik.js holdAim): the hand points the gun, not the gun alone
  gripAt(R, arm, hip, pole, gun.position, () => holdAim(R.chest, arm.wr, gun, Z, _d, gun.userData.restQ || gun.quaternion, Y, _u, WRIST_LIMITS, undefined, rest || ak > 0.001 ? WRIST_RATE : 0));   // (the trooper's carry has the pistol's top turned toward him: coming down from a shot over the shoulder the hand has to roll half round, and without a rate it did in one frame, the pistol pointing backwards)
  if (rest) trueAim(R.chest, arm.wr, gun, Z, _d);
}

/* THE MANDO AT EASE on the hero select's stand: the blaster hangs in the gun hand beside the thigh, muzzle down and a
   little ahead, finger off the trigger; the off arm hangs loose at his side, the hand by the leg. Both on IK, so the
   pose holds on any body (the old joint angles crossed the gun hand over to the off hand on the new one). */
const EASE_R = { hand: new THREE.Vector3(0.3, -0.42, 0.1), dir: new THREE.Vector3(0.12, -0.9, 0.42).normalize(), up: new THREE.Vector3(1, 0, 0) };
const EASE_L = new THREE.Vector3(-0.31, -0.44, 0.04), EASE_POLE_L = new THREE.Vector3(-0.4, -0.2, -1).normalize();
export function mandoRest(R, gun){
  R.chest.updateWorldMatrix(true, false);
  pistolArm(R, R.armR, gun, Z, 0, 0, new THREE.Vector3(0.4, -0.2, -1).normalize(), EASE_R);
  solveArm(R.armL, EASE_L, EASE_POLE_L);
  R.armL.wr.quaternion.identity();
}

/* the trooper's pistols at rest (REX), for a figure with no aim to follow: the hero select's stand, the model lab */
export function rexRest(R, pistols){
  R.chest.updateWorldMatrix(true, false);
  pistolArm(R, R.armR, pistols.R, Z, 0, 0, REX_POLE_R, REX.R);
  pistolArm(R, R.armL, pistols.L, Z, 0, 0, POLE_L, REX.L);
}

/* SINGLE or DUAL blasters. firing/aiming → draw; idle → back to the hip.
   mode.braced (RMB, aimed fire): both guns stay drawn down the aim line; the single blaster's off arm comes up
   across the chest (the Mando's beskar guard lifts it on to the face from there: player/animation.js). mode.backRun (running away from the reticle): only one hand draws, the chest twists that
   shoulder back toward the target and the head turns to it, while the legs keep running the other way. The single
   blaster always shoots back with the gun hand; dual blasters shoot back with whichever hand is on the target's
   side (player.backHand, which weapons.js fires from). mode.rex: the trooper's DC-17s rest Rex's way (REX above)
   instead of at the hips; mode.run (the trooper on the run or at a sprint) brings the off hand's up beside the other. */
export function pistolPose(dt, R, player, worldAim, dual, mode = {}){
  const { braced, backRun, rex, run } = mode;
  draw.run += ((run ? 1 : 0) - draw.run) * Math.min(1, dt * (run ? 9 : 5));
  let restL = REX.L;
  if (rex && draw.run > 0.001){
    const k = draw.run * draw.run * (3 - 2 * draw.run);
    _restL.hand.copy(REX.L.hand).lerp(REX_RUN_L.hand, k);
    _restL.dir.copy(REX.L.dir).lerp(REX_RUN_L.dir, k).normalize();
    _restL.up.copy(REX.L.up).lerp(REX_RUN_L.up, k).normalize();
    restL = _restL;
  }
  const hot = !mode.tuck && (braced || mode.dive || player.firing || player.aiming > 0 || player.zoom);
  const twoGuns = dual && !backRun;
  player.backHand = backRun && dual ? backHand(R, worldAim, player.backHand) : 'R';
  const backL = player.backHand === 'L';
  const vent = isMando() && player.ventAct && !player.zoom && !braced;   // (venting: nothing to aim till it is done)
  const tgtR = hot && !backL && !vent ? 1 : 0, tgtL = hot && !(vent && twoGuns) && (twoGuns || backL) ? 1 : 0;
  if (isMando()){ drawOn('R', tgtR, dt, 38); drawOn('L', tgtL, dt, backL ? 38 : 32); }   // (his arm gathers speed out of the swing it was in, and is up in a tenth of a second)
  else {
    draw.R += (tgtR - draw.R) * Math.min(1, dt * (tgtR > draw.R ? 22 : 4));   // quick draw, unhurried re-holster
    draw.L += (tgtL - draw.L) * Math.min(1, dt * (tgtL > draw.L ? (backL ? 22 : 18) : 4));
  }
  // gunslinger blade-on: the gun shoulder turns toward the target when one-handed
  const side = backL ? -1 : 1, k = backL ? draw.L : draw.R;
  const twist = backRun ? backTwist(R, worldAim, side) * k : (twoGuns ? 0 : -0.32 * draw.R);
  R.chest.rotation.y += (twist - R.chest.rotation.y) * Math.min(1, dt * 12);
  if (backRun) lookAtAim(dt, R, worldAim, k, side);
  const rec = player.recoil || 0;
  const fired = player.firePistol || 1;   // dual: the gun that just fired kicks
  const aimR = aimFrom(R.chest, R.armR.sh.position, worldAim, _aim);
  if (backRun) overShoulder(aimR, 1);
  pistolArm(R, R.armR, player.pistols.R, aimR, draw.R, twoGuns ? (fired < 0 ? rec : rec * 0.3) : backL ? 0 : rec, rex ? _poleR.copy(REX_POLE_R).lerp(POLE_R, draw.R).normalize() : POLE_R, rex ? REX.R : null);
  if (dual){
    const aimL = aimFrom(R.chest, R.armL.sh.position, worldAim, _aim);
    if (backRun) overShoulder(aimL, -1);
    pistolArm(R, R.armL, player.pistols.L, aimL, draw.L, backRun ? (backL ? rec : 0) : fired > 0 ? rec : rec * 0.3, rex ? _poleL.copy(POLE_L).lerp(REX_POLE_L, draw.run * (1 - draw.L)).normalize() : POLE_L, rex ? restL : null);
  } else if (braced){
    // off arm: forearm up across the chest, fist forward (where the Mando's guard arm waits while a shot has it lowered)
    solveArm(R.armL, _h.set(-0.14, 0.08, 0.42), POLE_L);
    R.armL.wr.quaternion.identity();
  } else {
    // free hand: relaxed by the belt, a little out from the body (in the dive it reaches ahead with the gun, to meet the deck)
    draw.dive += ((mode.dive ? 1 : 0) - draw.dive) * Math.min(1, dt * 10);
    solveArm(R.armL, _h.set(-0.3, -0.44, 0.08 + draw.R * 0.06).lerp(DIVE_OFF, draw.dive), POLE_L);
    R.armL.wr.quaternion.identity();
  }
}

/* The target's bearing in `node`'s frame, measured round from the front toward `side` (+1 the gun hand's side, -1
   the off hand's): 0 ahead, π/2 square to that shoulder, π dead behind. It wraps on the far side (past -π/2), never
   behind, so a target near dead behind reads as about π, not as π on one frame and -π on the next (which used to
   swing the chest and the helmet from one shoulder to the other as the crosshair drifted across). */
function sideBearing(node, worldAim, side, from = null){
  node.updateWorldMatrix(true, false);
  _p.copy(worldAim).applyMatrix4(_m.copy(node.matrixWorld).invert());
  if (from) _p.sub(from);
  const a = Math.atan2(_p.x * side, _p.z);
  return a < -Math.PI / 2 ? a + Math.PI * 2 : a;
}

/* Dual back-run: shoot back with the hand on the target's side. Changes hands only once the target is well across
   the line behind him, so a target dead behind doesn't flick the guns from hand to hand. */
function backHand(R, worldAim, cur){
  const g = sideBearing(R.torso, worldAim, 1);   // ≈ π dead behind; more = round toward the off hand
  if (cur === 'L') return g < Math.PI - 0.3 ? 'R' : 'L';
  return g > Math.PI + 0.3 ? 'L' : 'R';
}

/* Running away while shooting: how far the chest turns (rig y) so the shooting shoulder faces the target behind. A
   real torso only twists so far; the gun arm and the head make up the rest. */
function backTwist(R, worldAim, side){
  return side * THREE.MathUtils.clamp(sideBearing(R.torso, worldAim, side) - Math.PI / 2, -0.35, 0.95);
}
/* ...and the helmet turns to the reticle, over the shooting shoulder (k fades it in with the draw). */
function lookAtAim(dt, R, worldAim, k, side){
  const a = sideBearing(R.chest, worldAim, side, R.head.position);
  const yaw = side * Math.min(a, 1.4) * k;
  R.head.rotation.y += (yaw - R.head.rotation.y) * Math.min(1, dt * 14);
}
/* A gun arm can only reach so far round behind: past ~150° from the chest's front it would swing through the back,
   so the arm stops there and points back over the shoulder (bolts still fly from muzzleOrigin to the reticle). */
const BEHIND_MAX = 2.6;
function overShoulder(dir, side){
  let a = Math.atan2(dir.x * side, dir.z);
  if (a < -Math.PI / 2) a += Math.PI * 2;
  if (a <= BEHIND_MAX) return dir;
  const flat = Math.hypot(dir.x, dir.z);
  dir.x = Math.sin(BEHIND_MAX) * flat * side; dir.z = Math.cos(BEHIND_MAX) * flat;
  return dir;
}

/* THE TROOPER'S SPRINT (player/trooper/sprint.js): both arms swing from the shoulder against the stride like a
   sprinter's, elbows bent, the hands passing close by the ribs from the hip to the chest. Plain joint angles (no IK:
   a pendulum swing reads as running, a hand steered between points reads as a puppet). The guns sit straight in the
   fists, so a pistol follows its forearm, level out front, angled at the ground behind. The DC-15 (or the launcher)
   rides in the gun hand alone on a shorter, stiffer swing, its barrel along the forearm; the free hand pumps full.
   `k` (0..1) blends it in over whatever the arms already hold this frame (Rex's carry, the long-gun rest), so the
   sprint eases in and out; each arm goes forward with the leg across from it (anim/stride.js strideBody `pump`).
   Tuning: data/trooper.js sprint.arms. */
const _save = Array.from({ length: 7 }, () => new THREE.Quaternion());
// one arm: `a` 1 swung fully forward … -1 fully back, `e` its elbow, 1 closed … -1 open; side +1 the right arm, -1 the left
function swingArm(arm, a, e, side, P, g = 1){
  const fw = Math.max(0, a), bk = Math.max(0, -a);
  arm.sh.rotation.set(P.base - a * P.swing * g, side * P.yaw * fw, -side * (P.tuck + P.out * bk));
  arm.el.rotation.set(-(P.bend * g + P.bendFwd * Math.max(0, e) - P.open * Math.max(0, -e)), 0, 0);
  arm.wr.rotation.set(P.wrist + (P.wristFwd || 0) * fw - (P.wristBack || 0) * bk, 0, 0);
}
export function sprintArms(dt, R, player, k, ph, twoH, dual, A, g = 1){
  if (k <= 0.001) return;
  const arms = [R.armR.sh, R.armR.el, R.armR.wr, R.armL.sh, R.armL.el, R.armL.wr];
  arms.forEach((j, i) => _save[i].copy(j.quaternion));
  const B = player._gait && player._gait.body, run = B && B.run > 0.5, sw = B ? B.pump : Math.sin(ph), swL = B ? B.pumpL : -sw, e = run ? B.fold : sw, eL = run ? B.foldL : swL;
  if (twoH){
    swingArm(R.armR, sw * A.carry.amp, e * A.carry.amp, 1, A.carry);
    swingArm(R.armL, swL, eL, -1, A.free);
    const gun = player.rifleMesh;
    if (gun){ rememberRest(gun); gun.quaternion.slerp(gun.userData.restQ, Math.min(1, dt * 14)); }
  } else {
    swingArm(R.armR, sw, e, 1, A.pistol, g);
    swingArm(R.armL, swL, eL, -1, dual ? A.pistol : A.free, g);
    for (const g of [player.pistols.R, dual && player.pistols.L]) if (g){ rememberRest(g); g.quaternion.slerp(g.userData.restQ, Math.min(1, dt * 14)); }
  }
  // ease in from the pose the arms held before this
  if (k < 0.999) arms.forEach((j, i) => j.quaternion.copy(_save[i].slerp(j.quaternion, k)));
}

/* DISRUPTOR shouldered: gun hand by the weapon-side collarbone, rifle down the aim line, off hand on the foregrip. */
// thrust: the disruptor's spear stab (-0.3 chambered back … 1 at full reach): the stock comes off the shoulder to
// the hip line and both hands drive it down the aim, the chest squaring into it
export function riflePose(dt, R, player, worldAim, thrust = 0){
  draw.rifle += (1 - draw.rifle) * Math.min(1, dt * 14);
  const stab = thrust !== 0;
  R.chest.rotation.y += (-0.26 + Math.max(0, thrust) * 0.22 - R.chest.rotation.y) * Math.min(1, dt * (stab ? 24 : 10));   // bladed behind the stock
  const dir = aimFrom(R.chest, _p.set(0.1, 0.3, 0), worldAim, _aim);
  const rec = player.recoil || 0;
  _h.set(0.13, 0.17 - (stab ? 0.14 : 0), 0.2).addScaledVector(dir, 0.08 + thrust * 0.36);
  // brought up off the low ready (or back on to the aim after a shot) rather than jumped there: a spear stab drives at once
  carryTo(_h, dir, stab ? 1 : Math.min(1, dt * 15));
  const back = stockBack(), V = ventPose(), tube = isTrooper() && hero.weapon === 'launcher';
  _h.y -= rec * 0.05; _h.z -= rec * 0.1;
  _h.addScaledVector(dir, -Math.min(0.09, back * 0.055));   // the stock driven into the shoulder (the trooper's guns: gun-weight.js)
  if (tube){ _h.y += 0.07; _h.z -= 0.05; }                  // the launcher rides higher, on the shoulder
  _d.y += rec * 0.35 - (V ? V.dip * VENT_ACT.dip : 0); _d.normalize();
  if (V){ _h.z += 0.05 * V.dip; _h.y -= 0.04 * V.dip; }
  const top = gunTop(V), gun = player.rifleMesh;
  gripAt(R, R.armR, _h, POLE_R, gun.position, () => holdAim(R.chest, R.armR.wr, gun, Z, _d, gun.userData.restQ || gun.quaternion, Y, top));
  // off hand under the barrel, about a forearm out from the trigger hand: its fist closed round the foregrip from below,
  // the palm up, the fingers wrapping the far side (the barrel runs through the off fist's hollow, as the hilt does)
  foregrip(R, gun, V, 0.42, _h);
  gripAt(R, R.armL, _h, _p.set(-0.45, -0.88, 0.05).normalize(), OFF_FIST, () => holdAim(R.chest, R.armL.wr, null, FORE_AXIS, _d, FORE_REST, FORE_UP, FORE_PALM, WRIST_LIMITS, undefined, WRIST_RATE), 1, true);
}
/* THE VENT's hands (gun-weight.js ventPose): the gun rolls over on its side to let the heat out, and the off hand slides
   back from the foregrip to the coils beside the receiver */
const _top = new THREE.Vector3();
const gunTop = (V) => V ? _top.set(-VENT_ACT.tip * V.tip * 1.4, 1, 0).normalize() : Y;
const offGrip = (V, z) => _p.set(V ? -0.07 * V.hand : 0, 0.03 + (V ? 0.05 * V.hand : 0), z - (V ? 0.24 * V.hand : 0));
/* WHERE THE OFF HAND TAKES THE BARREL (chest space): `z` along it from the trigger hand, or as far out as his arm comes with a
   little bend left in it. (Asked for a spot past his reach the fist hung in the air short of the gun.) */
const _g0 = new THREE.Vector3(), _g1 = new THREE.Vector3();
function foregrip(R, gun, V, z, out){
  pointInChest(R.chest, gun, offGrip(V, 0.12), _g0); pointInChest(R.chest, gun, offGrip(V, z), _g1);
  const S = R.armL.sh.position, most = DIM.upper + DIM.fore + OFF_REACH, d = _g1.sub(_g0), a = d.lengthSq();
  out.subVectors(_g0, S);
  const b = out.dot(d), c = out.lengthSq() - most * most, disc = b * b - a * c;
  const k = disc > 0 && a > 1e-8 ? THREE.MathUtils.clamp((-b + Math.sqrt(disc)) / a, 0, 1) : THREE.MathUtils.clamp(-b / Math.max(a, 1e-8), 0, 1);
  return out.copy(_g0).addScaledVector(d, k);
}
const OFF_REACH = -0.03;   // the bend kept in the elbow, less the fist's own reach past the wrist
const OFF_FIST = new THREE.Vector3(...fistAt(-1));
/* the foregrip in the off fist, cupped from below: the barrel lies along the fist's hollow (the wrist's z, the thumb toward
   the muzzle) and the gun sits on the palm, its top the way the left palm faces (the wrist's +x) */
const FORE_AXIS = new THREE.Vector3(0, 0, 1), FORE_UP = new THREE.Vector3(1, 0, 0), FORE_REST = new THREE.Quaternion();
/* the way that palm faces (chest space): up and in toward the gun, the forearm coming in from his off side. Held flat up under
   the barrel the forearm had to roll right to the end of its reach, and there it flipped from one way round to the other. */
const FORE_PALM = new THREE.Vector3(0.85, 0.75, -0.1).normalize();
export function rifleLowered(){ draw.rifle = 0; }
/* WHERE THE LONG GUN IS (chest space: the trigger hand, the way the barrel points), eased between the low ready and the
   shoulder so the gun travels from one to the other with both hands on it, instead of the arms jumping a hand's
   length a frame. Writes the eased place into `hand` and _d. (Kept as numbers in `draw`, so a stand-in's gunMemo
   keeps its own.) */
function carryTo(hand, dir, k){
  if (draw.cx == null || k >= 1){ draw.cx = hand.x; draw.cy = hand.y; draw.cz = hand.z; draw.dx = dir.x; draw.dy = dir.y; draw.dz = dir.z; }
  else {
    draw.cx += (hand.x - draw.cx) * k; draw.cy += (hand.y - draw.cy) * k; draw.cz += (hand.z - draw.cz) * k;
    draw.dx += (dir.x - draw.dx) * k; draw.dy += (dir.y - draw.dy) * k; draw.dz += (dir.z - draw.dz) * k;
  }
  hand.set(draw.cx, draw.cy, draw.cz);
  _d.set(draw.dx, draw.dy, draw.dz).normalize();
}

/* LONG-GUN REST (the low ready): carried across the body, the stock by the gun-side hip, the muzzle angled down at the
   deck ahead and across to the off side; the off hand stays on the foregrip from below, as it does shouldered. Both
   hands on IK (as the aim is), so the carry holds the gun in the fists on any body. */
const _rd = new THREE.Vector3();
const REST_HAND = new THREE.Vector3(0.15, -0.18, 0.2), REST_DIR = new THREE.Vector3(-0.72, -0.18, 0.65).normalize();   // (held in close enough that the off hand really reaches the foregrip)
// (`tuck`: hugged flat across the chest, the muzzle up by the off shoulder, for the trooper's combat roll: anim/agility.js)
const TUCK_HAND = new THREE.Vector3(0.16, -0.16, 0.24), TUCK_DIR = new THREE.Vector3(-0.8, 0.58, 0.12).normalize();
export function rifleRest(dt, R, player, tuck = false){
  const gun = player.rifleMesh;
  if (!gun) return;
  rememberRest(gun);
  // (eased in from what the arms held: lowered off the shoulder, or picked back up after a blow)
  const J = [R.armR.sh, R.armR.el, R.armR.wr, R.armL.sh, R.armL.el, R.armL.wr, gun];
  J.forEach((j, i) => _save[i].copy(j.quaternion));
  R.chest.rotation.y += (-0.12 - R.chest.rotation.y) * Math.min(1, dt * 10);
  // (lowered off the shoulder over a beat, not dropped: the gun's place eases, both hands stay on it)
  // (the gun rides the stride: it dips at each footfall and swings a little across him, and breathes with him standing)
  const go = tuck || !player.grounded ? 0 : Math.min(1, Math.hypot(player.moveVel.x, player.moveVel.z) / 6), ph = player.runPhase || 0;
  _h.copy(tuck ? TUCK_HAND : REST_HAND); _rd.copy(tuck ? TUCK_DIR : REST_DIR);
  const mando = isMando() && !tuck;
  if (mando) mandoCarry(dt, _h, _rd);   // (his rides higher, and freer: anim/mando-motion.js)
  else if (!tuck){
    const sw = Math.sin(ph) * go, dip = Math.cos(ph * 2) * go, br = Math.sin(G.gt * 1.7) * (1 - go);
    _h.x += sw * 0.035; _h.y += dip * 0.03 + br * 0.005; _h.z += sw * 0.02;
    _rd.x += sw * 0.14; _rd.y += dip * 0.05 + br * 0.008; _rd.normalize();
  }
  carryTo(_h, _rd, Math.min(1, dt * (tuck ? 26 : mando ? 15 : 9)));
  const V = ventPose(), top = gunTop(V);
  if (V){ _h.y += 0.1 * V.tip; }   // (vented at the low ready: the gun comes up a little to his hand)
  const dir = _aim.copy(_d);
  gripAt(R, R.armR, _h, POLE_R, gun.position, () => holdAim(R.chest, R.armR.wr, gun, Z, dir, gun.userData.restQ, Y, top));
  foregrip(R, gun, V, tuck ? 0.3 : 0.4, _h);
  gripAt(R, R.armL, _h, _p.set(-0.5, -0.85, -0.1).normalize(), OFF_FIST, () => holdAim(R.chest, R.armL.wr, null, FORE_AXIS, dir, FORE_REST, FORE_UP, FORE_PALM, WRIST_LIMITS, undefined, WRIST_RATE), 1, true);
  const k = Math.min(1, dt * (tuck ? 30 : mando ? 20 : 12));
  J.forEach((j, i) => j.quaternion.copy(_save[i].slerp(j.quaternion, k)));
}

/* hand a gun back to its mount rotation (when an FK pose — brace, flight, punch — owns the arm) */
export function restGun(gun, dt){
  if (!gun) return;
  if (!gun.userData.restQ) gun.userData.restQ = gun.quaternion.clone();
  gun.quaternion.slerp(gun.userData.restQ, Math.min(1, dt * 14));
}
export function rememberRest(gun){ if (gun && !gun.userData.restQ) gun.userData.restQ = gun.quaternion.clone(); }
