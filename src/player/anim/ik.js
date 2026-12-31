// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Pose solvers for the hero rig: two-bone arm IK and "point this held thing that way" for blades and guns (holdAim, gripAt).
//
// Everything here works in CHEST space (the rig's chest joint: +x is the weapon-hand side, +y up, +z the way the
// hero faces), so a pose authored as "hand here, blade pointing there" turns with the upper body for free.

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { WRIST, wristTurn } from './wrist.js';

/* ONE MOMENT FOR A WHOLE POSE — the solves below ease on from the last frame and settle within this one, and tell the two apart by
   the time. The clock runs on while a pose is worked out, and a grip's second pass took itself for the next frame. So it is read
   once, as the pose begins (animation.js), and stands until that is done; what is put right after it (`fresh` false: the last
   clearing of the blade) belongs to the same moment. Arms solved outside a pose (an enemy's, a figure in a menu) go by the clock. */
let poseAt = 0, posing = 0;
export const poseNow = () => posing > 0 ? poseAt : performance.now();
export function inPose(work, fresh = true){
  if (fresh && !posing) poseAt = performance.now();
  posing++;
  try { return work(); } finally { posing--; }
}

const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();

/* The rotation taking `from`-local directions into `to`'s frame, read from the world matrices. Not via
   getWorldQuaternion: the hero model is mirrored (see rig.js MIRROR), and a world quaternion can't hold a mirror. */
const _m2 = new THREE.Matrix4();
export function relRot(to, from, out){
  _m2.copy(to.matrixWorld).invert().multiply(from.matrixWorld);
  return out.setFromRotationMatrix(_m.extractRotation(_m2));
}

/* Two-bone IK: put the arm's wrist at `target` (chest space), bending the elbow toward `pole` (a chest-space
   direction the elbow should point, e.g. down and out). Writes sh.quaternion and el.rotation; leaves wr alone. */
export function solveArm(arm, target, pole){
  const a = DIM.upper, b = DIM.fore;
  const S = arm.sh.position;
  const d = _a.subVectors(target, S);
  const dist = THREE.MathUtils.clamp(d.length(), 0.08, a + b - 0.002);
  const dn = d.normalize();
  // elbow bend from the law of cosines; the forearm folds toward the arm's local +z
  const inner = Math.acos(THREE.MathUtils.clamp((a*a + b*b - dist*dist) / (2*a*b), -1, 1));
  const bend = Math.PI - inner;
  arm.el.rotation.set(-bend, 0, 0);
  // the wrist in the shoulder's rest frame, then the swing that lays that onto the target direction
  const h = _b.set(0, -a - b*Math.cos(bend), b*Math.sin(bend)).normalize();
  _q.setFromUnitVectors(h, dn);
  // twist about the shoulder→wrist line so the elbow points toward the pole
  const e = _c.set(0, -a, 0).applyQuaternion(_q);
  e.addScaledVector(dn, -e.dot(dn));
  const p = _d.copy(pole).addScaledVector(dn, -pole.dot(dn));
  if (e.lengthSq() > 1e-8 && p.lengthSq() > 1e-8){
    e.normalize(); p.normalize();
    const ang = Math.atan2(_b.crossVectors(e, p).dot(dn), e.dot(p));
    _q2.setFromAxisAngle(dn, ang);
    _q.premultiply(_q2);
  }
  arm.sh.quaternion.copy(_q);
}

/* A point on a held node (node-local), expressed in chest space — e.g. where the off-hand closes on the hilt. */
export function pointInChest(chest, node, local, out){
  node.updateWorldMatrix(true, false);
  out.copy(local).applyMatrix4(node.matrixWorld);
  chest.updateWorldMatrix(true, false);
  return out.applyMatrix4(_m.copy(chest.matrixWorld).invert());
}

/* The wrist's position in chest space (for seeding an IK pose from wherever FK left the arm). */
export function wristInChest(chest, arm, out){
  arm.wr.updateWorldMatrix(true, false);
  out.setFromMatrixPosition(arm.wr.matrixWorld);
  chest.updateWorldMatrix(true, false);
  return out.applyMatrix4(_m.copy(chest.matrixWorld).invert());
}
/* A held node's axis direction in chest space. */
export function axisInChest(chest, node, axis, out){
  node.updateWorldMatrix(true, false);
  chest.updateWorldMatrix(true, false);
  return out.copy(axis).applyQuaternion(relRot(chest, node, _q3)).normalize();
}

/* Direction slerp (handles the long sweeps of a cut without collapsing through the middle). */
export function slerpDir(a, b, t, out){
  const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1);
  if (dot > 0.9995) return out.copy(a).lerp(b, t).normalize();
  const th = Math.acos(dot);
  if (th > Math.PI - 1e-3){   // opposite: go round through UP-ish
    const mid = _c.crossVectors(a, UP).lengthSq() > 1e-6 ? _c.crossVectors(a, UP).normalize() : _c.set(1, 0, 0);
    return t < 0.5 ? slerpDir(a, mid, t*2, out) : slerpDir(mid, b, t*2 - 1, out);
  }
  const s = Math.sin(th);
  return out.copy(a).multiplyScalar(Math.sin((1-t)*th) / s).addScaledVector(b, Math.sin(t*th) / s).normalize();
}

/* Hand path: interpolate around a pivot (the chest centre) so cuts travel on an arc, not a straight chord. */
export function arcLerp(a, b, t, pivot, out){
  const ra = _c.subVectors(a, pivot), la = ra.length();
  const rb = _d.subVectors(b, pivot), lb = rb.length();
  if (la < 1e-4 || lb < 1e-4) return out.copy(a).lerp(b, t);
  const da = ra.clone().divideScalar(la), db = rb.clone().divideScalar(lb);
  slerpDir(da, db, t, out);
  return out.multiplyScalar(la + (lb - la) * t).add(pivot);
}

/* HOLD — a weapon held FAST in the fist. (A held node left to swivel on its own about the wrist joint lets a hilt leave
   the hand at any angle, out through the back of the wrist or past the knuckles.) holdAim keeps the
   node where the hand grips it (`rest`: its mount turn in the wrist's frame, e.g. a hilt laid through the curled
   fingers) and turns the WRIST to aim it, the way a real hand does:
     · of every wrist turn that lays the held axis on `dir`, it takes the one that bends the hand least off the line of
       the forearm (or, given upAxis/upHint, the one that stands a gun upright), so a blade out in front is a straight
       wrist, a blade up is the wrist cocked back, a blade laid along the arm the wrist rolled over;
     · the turn is held to what a wrist can do (LIMITS: the forearm rolls a long way, the hand bends ~70° up or down
       but only ~35° to the thumb or little-finger side); whatever a pose asks past that, the hilt rolls in the fingers;
     · its roll is kept from the last frame where the aim leaves it open (a blade straight down the forearm's line), so
       the hand never flips round from one frame to the next.
   Returns the wrist turn (wr.quaternion). With `node` null it only turns the wrist (an off hand closing on the main
   hilt). Call after the arm is posed; `chest` and the arm need up-to-date world matrices. */
export const WRIST_LIMITS = { twist: 2.3, bend: 1.15, side: 0.62 };
export const SWORD_WRIST = { natural: true, roll: null }, SECOND_WRIST = { natural: true, roll: null };   // (a saber in a cut, and the second hand on it: the turn a real wrist would take, anim/wrist.js, instead of the hand kept in line with the forearm; `roll`: what the cut has planned)
export const LOOSE_WRIST = { natural: true, roll: null, loose: 35 * Math.PI / 180 };   // (…and the second hand in a cut, which holds the end of the hilt loosely: it lies aslant in the fingers by up to about this much)
const TWIST_BAND = 1.6, TWIST_GIVE = 0.6;   // past this roll either way (rad) the forearm keeps the way round it already turned; …but not where that would leave the hilt turned further than this in the fist
const _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _e3 = new THREE.Vector3(), _f1 = new THREE.Vector3(), _f2 = new THREE.Vector3(), _f3 = new THREE.Vector3();
const _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4(), _qW = new THREE.Quaternion(), _qT = new THREE.Quaternion(), _qS = new THREE.Quaternion(), _qR = new THREE.Quaternion();
const HAND = new THREE.Vector3(0, -1, 0), ALT = new THREE.Vector3(0, 0, 1);
/* `rate` (rad/s, 0 = none): the most the wrist may turn from where it was last frame. A lightsaber hand passes `WRIST_RATE`:
   where the least-bend answer jumps (a blade laid right along the forearm, an off fist sliding round the pommel) the hand
   would flip over in one frame; it turns at that rate instead, and the hilt rolls in the fingers for the rest, so the
   blade still points exactly where the pose asks. */
export const WRIST_RATE = 16;
const _qP = new THREE.Quaternion();
export function holdAim(chest, wr, node, axis, dir, rest, upAxis = null, upHint = null, lim = WRIST_LIMITS, memo = wr.userData, rate = 0){
  const el = wr.parent;
  el.updateWorldMatrix(true, false);
  relRot(el, chest, _q2);   // chest → elbow frame
  const want = _f1.copy(dir).applyQuaternion(_q2).normalize();
  const g = _e1.copy(axis).applyQuaternion(rest).normalize();   // the held axis in the wrist's frame, the wrist straight
  if (lim.natural){
    wristTurn(g, want, lim.roll ?? memo._holdTa ?? null, _qW, lim.roll == null ? undefined : WRIST.plan, lim.loose); memo._holdTa = wristTurn.roll;
    const ref = memo._holdRef || (memo._holdRef = new THREE.Vector3());
    ref.copy(HAND).applyQuaternion(_qW).addScaledVector(want, -ref.dot(want)); if (ref.lengthSq() > 1e-6) ref.normalize(); else ref.copy(ALT);
    return layHilt(wr, node, g, want, rest, memo, rate);
  }
  // the second axis to match: the hand's own line (the knuckles' way) → kept nearest the forearm's line; or a gun's top → up
  const gun = !!(upAxis && upHint);
  const ref = gun ? _e2.copy(upAxis).applyQuaternion(rest) : _e2.copy(HAND);
  const refTo = gun ? _f2.copy(upHint).applyQuaternion(_q2) : _f2.copy(HAND);
  ref.addScaledVector(g, -ref.dot(g));
  if (ref.lengthSq() < 1e-6) ref.copy(ALT).addScaledVector(g, -ALT.dot(g));
  ref.normalize();
  refTo.addScaledVector(want, -refTo.dot(want));
  // where the aim leaves the roll open (refTo along the aim), lean on last frame's
  const prev = memo._holdRef;
  if (prev){ const p = _e3.copy(prev).addScaledVector(want, -prev.dot(want)); refTo.addScaledVector(p, 0.15); }
  if (refTo.lengthSq() < 1e-6) refTo.copy(ALT).addScaledVector(want, -ALT.dot(want));
  refTo.normalize();
  (memo._holdRef || (memo._holdRef = new THREE.Vector3())).copy(refTo);
  // the turn taking the frame (g, ref) onto (want, refTo)
  _e3.crossVectors(g, ref); _f3.crossVectors(want, refTo);
  _mA.makeBasis(g, ref, _e3); _mB.makeBasis(want, refTo, _f3);
  _qW.setFromRotationMatrix(_mB.multiply(_mA.transpose()));
  // held to the wrist's reach: swing (the hand bending) × twist (the forearm rolling, about its own line, y)
  _qT.set(0, _qW.y, 0, _qW.w);
  if (_qT.lengthSq() < 1e-9) _qT.identity(); else _qT.normalize();
  let ta = 2 * Math.atan2(_qT.y, _qT.w);
  if (ta > Math.PI) ta -= Math.PI * 2; else if (ta < -Math.PI) ta += Math.PI * 2;
  // a roll asked for near the half turn (the blade laid back past the wrist's reach either way round) could be taken
  // either way: it stays the way the forearm already rolled, and the forearm turns over to the other only once the
  // roll is well in reach that way, or a good deal nearer it (TWIST_GIVE)
  const was = memo._holdTa;
  if (was !== undefined){
    if (Math.abs(ta) > TWIST_BAND && Math.abs(was) > TWIST_BAND && Math.sign(ta) !== Math.sign(was) && Math.PI * 2 - Math.abs(ta) - Math.max(Math.abs(ta), lim.twist) < TWIST_GIVE) ta -= Math.sign(ta) * Math.PI * 2;
  }
  ta = THREE.MathUtils.clamp(ta, -lim.twist, lim.twist);
  memo._holdTa = ta;
  _qS.copy(_qW).multiply(_qR.copy(_qT).invert());   // swing = W · twist⁻¹
  if (_qS.w < 0){ _qS.x = -_qS.x; _qS.y = -_qS.y; _qS.z = -_qS.z; _qS.w = -_qS.w; }
  const sa = 2 * Math.acos(Math.min(1, _qS.w)), sn = Math.sqrt(1 - Math.min(1, _qS.w * _qS.w));
  if (sn > 1e-6){
    // its axis lies in the wrist's xz plane: about z bends the hand toward the palm or the back, about x toward the thumb or the little finger
    let bx = _qS.x / sn * sa, bz = _qS.z / sn * sa;
    const k = Math.hypot(bx / lim.side, bz / lim.bend);
    if (k > 1){ bx /= k; bz /= k; }
    const a = Math.hypot(bx, bz);
    _qS.setFromAxisAngle(_e3.set(bx / (a || 1), 0, bz / (a || 1)), a);
  } else _qS.identity();
  _qW.copy(_qS).multiply(_qT.setFromAxisAngle(_e3.set(0, 1, 0), ta));
  return layHilt(wr, node, g, want, rest, memo, rate);
}
// the wrist turned to _qW, no faster than `rate`, and the hilt lying along `want` in it
function layHilt(wr, node, g, want, rest, memo, rate){
  if (rate > 0){
    // (a new frame: what the wrist was when it ended; the passes within a frame all turn from that)
    const now = poseNow(), M = memo._rateQ || (memo._rateQ = { last: new THREE.Quaternion().copy(_qW), from: new THREE.Quaternion().copy(_qW), t: now, dt: 0 });
    if (now !== M.t){ M.from.copy(M.last); M.dt = Math.min(0.1, (now - M.t) / 1000); M.t = now; }
    const most = rate * M.dt, gap = 2 * Math.acos(Math.min(1, Math.abs(_qW.dot(M.from))));
    if (M.dt > 0 && gap > most && gap > 1e-4) _qW.copy(_qP.copy(M.from).slerp(_qW, most / gap));
    M.last.copy(_qW);
  }
  wr.quaternion.copy(_qW);
  if (node && node.parent === wr){   // (only a weapon really in this hand: one clipped on the belt or holstered keeps the turn its socket gave it)
    // what the wrist couldn't do, the hilt does: it rolls in the fingers by the rest of the way (about the fist)
    const cur = _e3.copy(g).applyQuaternion(_qW);
    _qR.setFromUnitVectors(cur, want);   // (elbow frame)
    node.quaternion.copy(_qW).invert().multiply(_qR).multiply(_qW).multiply(rest);
  }
  return _qW;
}

/* the last word on where a held gun points: the arm is solved again after the wrist is turned (gripAt), and when the hand is
   rolling over fast that moves the gun off its aim for a frame. This turns the gun in the fist back onto `dir` (chest space). */
export function trueAim(chest, wr, node, axis, dir){
  if (!node || node.parent !== wr) return;
  wr.updateWorldMatrix(true, false);
  relRot(wr, chest, _q2);
  const want = _f1.copy(dir).applyQuaternion(_q2).normalize(), cur = _e3.copy(axis).applyQuaternion(node.quaternion).normalize();
  node.quaternion.premultiply(_qR.setFromUnitVectors(cur, want));
}

/* GRIP AT — solve `arm` so its FIST (fistLocal, in the wrist's frame) lands on `target` (chest space) rather than its wrist
   joint: the pose's hand point is where the hilt is held, so the blade's path is the pose's own whatever the wrist does.
   `aim` turns the wrist (and the hilt) once the arm is posed; the fist's offset from the wrist that results is carried
   to the next pass and the next frame (`k` fades it, for an off hand only part way onto the hilt).
   THE OFFSET SETTLES (`ease`: a fist holding its own saber): from one frame to the next it eases toward the new one (FIST_RATE) rather
   than jumping there. The
   offset, the wrist's target, the elbow and the wrist's turn all feed each other, and where a pose leaves two ways to
   hold it (a reversed blade laid back past the forearm, a hand folded in behind) a snapped offset can throw the arm
   from one to the other and back again every frame, which reads as the arm flickering. */
const _wt = new THREE.Vector3(), _fp = new THREE.Vector3(), _wq = new THREE.Vector3();
const FIST_RATE = 24;   // /s
export function gripAt(R, arm, target, pole, fistLocal, aim, k = 1, ease = false){
  const U = arm.wr.userData, off = U._fistOff || (U._fistOff = new THREE.Vector3(0, -0.1, 0.06));
  const F = U._fistEase || (U._fistEase = { prev: new THREE.Vector3(), t: -1e9, a: 1 }), now = poseNow();
  if (now !== F.t){   // (a new frame: what the offset was, and how far it may move this frame)
    const dt = (now - F.t) / 1000;
    F.a = ease && dt > 0 && dt < 0.25 ? 1 - Math.exp(-FIST_RATE * dt) : 1;
    F.prev.copy(off); F.t = now;
  }
  // (two passes settle a hand that moves slowly. In a cut the wrist can turn half over from one frame to the next, and with it the fist's place
  // from the wrist: there it goes on until the fist is where it was asked to be, or it has found that the arm can't get it there)
  const most = arm.quick === now ? 9 : 2;
  for (let i = 0; i < most; i++){
    _wt.copy(target).addScaledVector(off, -k);
    solveArmClear(arm, _wt, pole);
    arm.wr.updateWorldMatrix(true, false);
    aim();
    arm.wr.updateWorldMatrix(true, false);
    pointInChest(R.chest, arm.wr, _fp.copy(fistLocal), _wq);
    wristInChest(R.chest, arm, _fp);
    _wq.sub(_fp).sub(F.prev).multiplyScalar(F.a).add(F.prev);
    const gap = _wq.distanceTo(off);
    if (i < 3) off.copy(_wq); else off.lerp(_wq, 0.5);   // (going to and fro between two: half way)
    if (i && gap < 0.004) break;
  }
}

/* the fist brought onto `target` from where the arm is, its elbow staying on the side it is on: for an arm already posed whose hold has moved a little */
const _fe = new THREE.Vector3(), _fo = new THREE.Vector3();
export function fistTo(R, arm, target, fistLocal, aim, k = 1){
  pointInChest(R.chest, arm.el, _fe.set(0, 0, 0), _fe).sub(arm.sh.position).normalize();
  const off = () => { pointInChest(R.chest, arm.wr, _fp.copy(fistLocal), _wq); wristInChest(R.chest, arm, _fp); return _wq.sub(_fp); };
  _fo.copy(off());
  for (let i = 0; i < 9; i++){
    solveArm(arm, _wt.copy(target).addScaledVector(_fo, -k), _fe);
    arm.wr.updateWorldMatrix(true, false); aim(); arm.wr.updateWorldMatrix(true, false);
    const gap = off().distanceTo(_fo);
    if (i < 3) _fo.copy(_wq); else _fo.lerp(_wq, 0.5);
    if (gap < 0.003) break;
  }
}

/* THE ARM KEEPS OFF THE BODY — a cut that carries the hand across the chest, low past the hip or up past the head can ask
   for an elbow that (by the pole alone) folds in THROUGH the torso or swings round BEHIND the back. solveArmClear runs
   the two-bone solve as solveArm does, but first:
     · a wrist target inside the torso is pushed out of it (forward, or out to its own side), and one round behind the
       back is brought forward to beside it;
     · of the ring of elbows that reach that wrist (the arm turning about its shoulder → wrist line), the one nearest
       the pose's pole is kept unless it sinks the upper arm or the forearm into the torso or behind the back; then
       the nearest one round the ring that clears (or clears the most) is taken, so the elbow flares out to the side
       or drops, as a real arm does when the hand comes across.
   TORSO is the body in chest space, from the belt to the collar, the shoulders' own joint left out: half its width and
   half its depth by height, measured off the dressed Blender body (belt, waist, chest), and squarer than an ellipse, as a
   chest is. A plain ellipse was 4 cm shallow at the breastbone, so arms counted as clear while they ran through it. */
export const TORSO = { rx: 0.22, rz: 0.15, lo: -0.75, top: 0.3, back: -0.16, pad: 0.06, square: 2.6,
  at: [[-0.75, 0.2, 0.17], [-0.2, 0.224, 0.185], [-0.11, 0.222, 0.18], [0, 0.205, 0.165], [0.09, 0.22, 0.18], [0.18, 0.222, 0.172], [0.3, 0.198, 0.13]] };
const _tr = { rx: 0, rz: 0 };
function trunkAt(y, pad){   // the half width and depth at height y, this hero's build and a limb's thickness on
  const K = TORSO.at; let i = 1; while (i < K.length - 1 && y > K[i][0]) i++;
  const p = K[i - 1], q = K[i], t = THREE.MathUtils.clamp((y - p[0]) / (q[0] - p[0]), 0, 1);
  _tr.rx = (p[1] + (q[1] - p[1]) * t) * BODY_FIT.x + pad; _tr.rz = (p[2] + (q[2] - p[2]) * t) * BODY_FIT.z + pad;
  return _tr;
}
// how far out a point stands: 1 on the surface, less inside
const outAt = (x, z, { rx, rz }) => Math.pow(Math.pow(Math.abs(x / rx), TORSO.square) + Math.pow(Math.abs(z / rz), TORSO.square), 1 / TORSO.square);
// the head too (an ellipsoid in chest space, measured off the Blender body): an overhead chamber can't run the forearm
// down through the skull
export const HEAD = { y: DIM.headY + 0.1, z: 0.02, rx: 0.115, ry: 0.17, rz: 0.14 };
// the build: TORSO is the standard build's trunk; a lean or broad hero's is taken in or let out across (x) and front to
// back (z) the way model/body.js fitBody shaped the body (anim/saber.js sets it from the rig before it solves)
export const BODY_FIT = { x: 1, z: 1 };
const _sw = new THREE.Vector3(), _st = new THREE.Vector3(), _sd = new THREE.Vector3(), _su = new THREE.Vector3(), _sv = new THREE.Vector3(), _se = new THREE.Vector3(), _sp = new THREE.Vector3(), _sq = new THREE.Vector3(), _sP = new THREE.Vector3();
// how far a chest-space point sinks into the torso (padded by the limb's own thickness), and how far round behind the back
export function bodyCost(q, pad){
  let c = 0;
  if (q.y > TORSO.lo && q.y < TORSO.top){
    const B = trunkAt(q.y, pad);
    if (Math.abs(q.x) < B.rx && Math.abs(q.z) < B.rz){ const k = outAt(q.x, q.z, B); if (k < 1) c += (1 - k) * B.rz; }   // (most points lie well clear of him: no need to work out by how much)
  }
  const back = TORSO.back * BODY_FIT.z;
  if (q.z < back && q.y < TORSO.top + 0.3){ const by = TORSO.rx * BODY_FIT.x + 0.12 - Math.abs(q.x); if (by > 0) c += (back - q.z) * 0.6 * Math.min(1, by / 0.06); }   // (faded in at its edge: an elbow drawn back beside the ribs is a natural one)
  if (q.y > HEAD.y - HEAD.ry - pad){
    const x = q.x / (HEAD.rx + pad), y = (q.y - HEAD.y) / (HEAD.ry + pad), z = (q.z - HEAD.z) / (HEAD.rz + pad), k = Math.sqrt(x * x + y * y + z * z);
    if (k < 1) c += (1 - k) * HEAD.rx;
  }
  return c;
}
const FOLD = 0.27, FOLD_OUT = 1.5;   // how near its shoulder a wrist may come before it's moved out in front (m), and by how much of what's missing
const ELBOW_TOP = 0.02, ELBOW_UP = 0.8;   // how far over the higher of its shoulder and wrist an elbow may stand (m), and what each metre past that counts for against sinking into the body
export function armCost(S, E, T){
  let c = 0;
  for (let i = 3; i <= 10; i++) c += bodyCost(_sq.copy(S).lerp(E, i / 10), TORSO.pad);   // (the upper arm, past the shoulder's own round)
  for (let i = 1; i <= 10; i++) c += bodyCost(_sq.copy(E).lerp(T, i / 10), TORSO.pad * 0.8);
  return c;
}
/* HOW CLEAR AN ARM CAN BE: the least the arm from shoulder S can sink into the body (bodyCost, summed along it) while
   its wrist is on T, over the whole ring of elbows that reach T (0: some elbow clears and hangs). anim/saber.js asks it before
   it solves a cut, to bring a hilt held tight in to the body out far enough in front that both arms can reach it
   without passing through the chest, the belly or the head. */
const _rd = new THREE.Vector3(), _ru = new THREE.Vector3(), _rw = new THREE.Vector3(), _rc = new THREE.Vector3(), _re = new THREE.Vector3(), _rT = new THREE.Vector3();
export function reachCost(S, target){
  const a = DIM.upper, b = DIM.fore;
  const d = _rd.subVectors(target, S), dist = THREE.MathUtils.clamp(d.length(), 0.08, a + b - 0.002);
  const dn = d.normalize(), Tw = _rT.copy(S).addScaledVector(dn, dist);
  const ca = THREE.MathUtils.clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1), r = a * Math.sqrt(1 - ca * ca);
  const C = _rc.copy(S).addScaledVector(dn, a * ca);
  const u = _ru.set(0, -1, 0).addScaledVector(dn, dn.y);
  if (u.lengthSq() < 1e-6) u.set(1, 0, 0).addScaledVector(dn, -dn.x);
  u.normalize();
  let lo = Infinity;
  for (let i = 0; i < 24 && lo > 0; i++){
    _re.copy(u).applyAxisAngle(dn, i * Math.PI / 12).multiplyScalar(r).add(C);
    lo = Math.min(lo, armCost(S, _re, Tw) + Math.max(0, _re.y - Math.max(S.y, Tw.y) - ELBOW_TOP) * ELBOW_UP);   // (an elbow hangs: solveArmClear)
  }
  return lo;
}
const CLEAR_QUICK = 0.03, CLEAR_SOFT = 0.004;   // (in a cut that was planned; in a jump, a step or a flip, where a sleeve may brush the tunic: held to less, an elbow that touched by a hair was sent right round the other side)
const BACK = -0.06, DEEP = 0.15, CLEAR = 1e-4, STEP = 0.22, EDGE = 0.03, KEEP = 0.45, ELBOW_RATE = 22, ELBOW_MOST = 42, ELBOW_SOFT = 12, ELBOW_GROW = 800, POLE_FIRM = 0.5, ELBOW_TURN = 1.9, THROUGH = 0.12;   // clear enough; the ring search's step, the margin past the edge (rad); how much the last way is preferred; how fast the elbow settles (/s), the same in a cut (`arm.quick`: this frame's clock), and the most it turns round the ring (rad/s); how far off the arm's line a pole must lie to hold the elbow alone; past how much of a turn it picks the better way round (rad), and how deep in the body rules a way out
/* AN ELBOW COMES SOFTLY TO STRAIGHT (`arm.soft`: from how far short of it, 0 for a cut). A hand going out past the arm's reach, or coming back from there, had the
   elbow snap straight or fold by 50 degrees in the one frame it crossed that line: near straight a centimetre of hand is a great deal of elbow */
const REACH = DIM.upper + DIM.fore - 0.002;
const softReach = (d, s) => { d = Math.max(d, 0.08); return s > 1e-4 && d > REACH - s ? REACH - s * Math.exp(-(d - REACH + s) / s) : Math.min(d, REACH); };
export function solveArmClear(arm, target, pole){
  const a = DIM.upper, b = DIM.fore, S = arm.sh.position;
  const T = _st.copy(target);
  // never round behind the back (first: brought forward from behind, a wrist mustn't land inside the torso)
  if (T.z < TORSO.back * BODY_FIT.z && Math.abs(T.x) < TORSO.rx * BODY_FIT.x + 0.12) T.z = TORSO.back * BODY_FIT.z;
  // nor drawn back past the hip further than a shoulder goes with the elbow down: beyond BACK it only comes part of the way
  if (T.z < BACK && T.y < S.y) T.z = BACK + (T.z - BACK) * 0.4;
  // the wrist itself out of the torso: out along its own way from the body's middle (level), past the padded edge
  if (T.y > TORSO.lo && T.y < TORSO.top){
    const { rx, rz } = trunkAt(T.y, TORSO.pad), k = outAt(T.x, T.z, _tr);
    if (k < 1){
      if (k < 1e-3){ T.z = rz; }
      else if (T.z < 0 && Math.abs(T.x) < rx * 0.7){ T.x = Math.sign(T.x || S.x) * rx * 0.9; T.z = Math.max(T.z, -rz * 0.2); }   // (behind the middle: round to its side)
      else { T.x /= k; T.z /= k; }
    }
  }
  // …and not folded shut against its own shoulder: there a centimetre of wrist swings the whole arm round, and a guard
  // that held it there shook. It is eased out in front instead.
  const shut = FOLD - _sd.subVectors(T, S).length();
  if (shut > 0) T.z += shut * FOLD_OUT;
  const d = _sd.subVectors(T, S), dist = softReach(d.length(), arm.soft || 0);
  const dn = d.normalize(); if (arm.soft > 1e-4) T.copy(S).addScaledVector(dn, dist);
  // the ring of elbows: centre and radius from the triangle's sides, the pole's own spot on it first
  const ca = THREE.MathUtils.clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1), r = a * Math.sqrt(1 - ca * ca);
  const C = _sv.copy(S).addScaledVector(dn, a * ca);
  // (a pole laid nearly along the arm's own line names no side for the elbow, and a centimetre of wrist would swing it
  // right round: as it lines up the elbow is let drop instead, so it hangs down where the pole stops saying)
  // (nor does a pole lift it: one that points up only holds the elbow level, or the hanging rule and the pole pull it to and fro)
  // (and a hand drawn back beside or behind the hip has its elbow behind it: a pole that points down laid it out in FRONT of
  // the hand, so in a spinning cut the elbow went all the way round over the shoulder and back again)
  // (in a cut the elbow has been planned, body and all: anim/arm-plan.js. It is taken as it comes)
  const now = poseNow(), quick = arm.quick === now, clear = quick ? CLEAR_QUICK : arm.soft > 1e-4 ? CLEAR_SOFT : CLEAR;
  const u = _su.copy(pole); if (!quick) u.y = Math.min(u.y, 0); u.normalize();
  const drawn = quick ? 0 : (1 - THREE.MathUtils.smoothstep(T.z, -0.1, 0.18)) * (1 - THREE.MathUtils.smoothstep(T.y, S.y, S.y + 0.2));
  if (drawn > 0) u.lerp(_sw.set(S.x < 0 ? -0.6 : 0.6, -0.35, -0.75), drawn).normalize();
  const pl = Math.sqrt(Math.max(0, 1 - u.dot(dn) ** 2));
  u.addScaledVector(dn, -u.dot(dn));
  if (pl < (quick ? 0.1 : POLE_FIRM)) { _sw.set(S.x < 0 ? -0.35 : 0.35, -1, -0.45); u.addScaledVector(_sw.addScaledVector(dn, -_sw.dot(dn)), POLE_FIRM - pl); }   // (and an arm hanging straight down has its elbow back and out, never in toward the ribs)
  if (u.lengthSq() < 1e-8) u.set(1, 0, 0).addScaledVector(dn, -dn.x);
  u.normalize();
  const Tw = _sP.copy(S).addScaledVector(dn, dist);
  const elbowAt = (ang, out) => out.copy(u).applyAxisAngle(dn, ang).multiplyScalar(r).add(C);
  // AN ELBOW HANGS: it never stands higher than both its shoulder and its wrist, as no arm with a weight in the hand does.
  // Left to clear the chest any way it could, a fist held in close had the elbow swing up beside the head and drop again.
  const top = Math.max(S.y, Tw.y) + ELBOW_TOP;
  const cost = ang => { const c = armCost(S, elbowAt(ang, _se), Tw), y = elbowAt(ang, _se).y - top; return y > 0 ? c + y * ELBOW_UP : c; };
  const M = arm._clr || (arm._clr = { e: new THREE.Vector3(), t: -1e9, left: 0 });
  let best = 0;
  /* A PLANNED ELBOW goes by its plan (anim/arm-plan.js), which has seen to it that it neither jumps nor sinks into the body. Settling it here on top of that
     left it behind, and it went round the other side to catch up. It is only turned as far as brings an arm out that has sunk in since: the way that is less
     deep, to the edge of it, or to the least of it near by. */
  if (quick){
    let c = cost(0);
    if (c > clear){
      const way = cost(0.05) <= cost(-0.05) ? 1 : -1;
      for (let i = 1; i <= 10; i++){
        const x = way * i * 0.1, cx = cost(x);
        if (cx >= c) break;
        if (cx <= clear){ let x0 = best, x1 = x; for (let j = 0; j < 5; j++){ const m = (x0 + x1) / 2; if (cost(m) <= clear) x1 = m; else x0 = m; } best = x1; break; }
        best = x; c = cx;
      }
    }
    M.t = now; M.left = 0; elbowAt(best, M.e);
    return void solveArm(arm, T, _sp.copy(u).applyAxisAngle(dn, best));
  }
  if (cost(0) > clear){
    // round the ring each way: the first step that clears, then bisected back to the very edge of clearing (so the elbow
    // slides out as far as it must and no further, smoothly frame to frame, instead of jumping a whole step); failing
    // that, the least deep spot, likewise refined between the steps
    const way = sgn => {
      let prev = 0, lo = Infinity, at = 0;
      for (let i = 1; i <= 12; i++){
        const ang = sgn * i * STEP, c = cost(ang);
        if (c <= clear){
          let x0 = prev, x1 = ang;
          for (let k = 0; k < 6; k++){ const m = (x0 + x1) / 2; if (cost(m) <= clear) x1 = m; else x0 = m; }
          return { ang: x1 + sgn * EDGE, clear: true, c: 0, y: elbowAt(x1, _se).y };
        }
        if (c < lo){ lo = c; at = ang; }
        prev = ang;
      }
      let x0 = at - STEP, x1 = at + STEP;
      for (let k = 0; k < 8; k++){ const m1 = x0 + (x1 - x0) / 3, m2 = x1 - (x1 - x0) / 3; if (cost(m1) < cost(m2)) x1 = m2; else x0 = m1; }
      const ang = (x0 + x1) / 2, c = cost(ang);
      if (c <= clear && arm.soft > 1e-4){   // (a gap narrower than a step: clear all the same. Passed over, the elbow was sent round the other side, and back in the next frame)
        x0 = at - sgn * STEP; x1 = ang; for (let k = 0; k < 6; k++){ const m = (x0 + x1) / 2; if (cost(m) <= clear) x1 = m; else x0 = m; }
        return { ang: x1, clear: true, c: 0, y: elbowAt(x1, _se).y };
      }
      return { ang, clear: false, c, y: 0 };
    };
    const P = way(1), N = way(-1), was = arm._clrWay || 0;
    // which way: the one that clears (the nearer, or if both are about as near the lower elbow, so the arm drops and
    // flares out before it lifts) — but the way the elbow went last time is kept unless the other is clearly better,
    // so a guard hovering between two equal answers doesn't flick the elbow from one to the other
    const score = w => w.clear ? Math.abs(w.ang) + (was ? 0 : w.y * 0.6) - (was === Math.sign(w.ang) ? KEEP : 0)
                               : 10 + w.c * 40 - (was === Math.sign(w.ang) ? KEEP : 0);
    // (and within one frame — a grip's second pass — it never changes way at all: the passes only refine the wrist, and
    // a way flipped between them comes back next frame as an arm flicking from one side to the other every frame)
    const same = was && arm._clrT === now;
    const W = same ? (was > 0 ? P : N) : score(P) <= score(N) ? P : N;
    best = W.ang;
    arm._clrWay = Math.sign(best); arm._clrT = now;
  }
  // THE ELBOW SETTLES — it eases from where it was last frame toward that spot on the ring rather than snapping there,
  // so a guard whose answer hovers between two (the pole's own spot just clear or just not, a hand folded in close to
  // the shoulder where a centimetre of wrist swings the ring) holds still instead of shaking. Within one frame (a grip's
  // passes) it stays put, so only the wrist settles.
  const dt = (now - M.t) / 1000;
  if (dt > 0){ M.left = ELBOW_MOST * dt; M.gone = (M.went || 0) / (M.dt || dt); M.went = 0; M.dt = dt; }
  if (dt < 0.25){
    const v = _sq.subVectors(M.e, C), w = _sw.crossVectors(dn, u);
    v.addScaledVector(dn, -v.dot(dn));
    if (v.lengthSq() > r * r * 0.04){
      const was = Math.atan2(v.dot(w), v.dot(u));
      let gap = best - was; gap -= Math.round(gap / (Math.PI * 2)) * Math.PI * 2;
      // (a long way round goes the low way, under the shoulder rather than up over it, unless that is through the chest)
      if (Math.abs(gap) > ELBOW_TURN){
        const back = gap - Math.sign(gap) * Math.PI * 2;
        const cb = cost(was + back / 2), yg = elbowAt(was + gap / 2, _se).y, lift = Math.max(0, yg - top);   // (over the top of the shoulder is worse the higher it goes)
        if (elbowAt(was + back / 2, _se).y < yg - 0.02 ? cb < THROUGH + lift * 1.5 : cost(was + gap / 2) > THROUGH && cb < THROUGH) gap = back;
      }
      // (in a jump, a step or a flip a sleeve that only brushes the tunic doesn't throw the elbow round: the less it is in, the slower it goes, and it gathers speed over a few frames)
      if (dt > 0 && arm.soft > 1e-4) M.left = dt * Math.min(THREE.MathUtils.lerp(ELBOW_SOFT, ELBOW_MOST, THREE.MathUtils.smoothstep(cost(was), 0.03, 0.15)), Math.abs(M.gone) + ELBOW_GROW * dt);
      const goal = was + gap, eased = was + gap * (1 - Math.exp(-ELBOW_RATE * dt)), cg = cost(goal), ok = Math.max(clear, cg * 1.05);
      best = eased;
      // …but never INTO the body for it: an eased elbow that would sink where the goal clears is brought on just far
      // enough to clear (a fast cut carries the elbow out with it)
      if (cost(eased) > ok){
        let x0 = eased, x1 = goal;
        for (let k = 0; k < 7; k++){ const m = (x0 + x1) / 2; if (cost(m) <= ok) x1 = m; else x0 = m; }
        best = x1;
      }
      // …and never further round than an elbow travels in a frame: brought clear at once, it jumped right across him in the
      // fastest cuts. It goes round over two or three frames, brushing the tunic on the way.
      // (a little faster while the spot it would stop at is deep in the chest)
      let turn = THREE.MathUtils.clamp(best - was, -M.left, M.left);
      if (turn !== best - was && cost(was + turn) > DEEP) turn = THREE.MathUtils.clamp(best - was, -M.left - ELBOW_MOST * 0.3 * dt, M.left + ELBOW_MOST * 0.3 * dt);
      best = was + turn; M.left = Math.max(0, M.left - Math.abs(turn)); M.went += turn;
    }
  }
  M.t = now;
  elbowAt(best, M.e);
  solveArm(arm, T, _sp.copy(u).applyAxisAngle(dn, best));
}
