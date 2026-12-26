// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORMS' LEAPS AND DASHES, drawn (data/acrobatics.js). A flip that carries `acro` (one of those moves) is posed here
   and not by anim/agility.js's turns and leg shapes: the legs before the arms, the arms as a guard the saber pose takes
   over (acroArms), then the whole body and the trunk. Each channel is one smooth curve through its keys (a monotone
   cubic: it never overshoots a key, so a knee or a somersault goes no further than it was told), from the pose the move
   began in. All of it is kept on the flip itself, so an ally or a partner posed with this code has their own. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { player } from '../../state.js';
import { DIM } from '../model/rig.js';
import { ARMS, LEGS } from '../../data/acrobatics.js';
import { saberPose, shiftToMid } from './saber.js';
import { solveArmClear } from './ik.js';

const TAU = Math.PI * 2, PIV = 1.17;   // the middle of him, over his feet in the body's own space: what he turns about
const BOOT = 0.09, TOES = 0.5;         // his ankle over the floor in a planted boot · the toes' point off the ground
const FIRST = 0.18;                    // no pose of the arms is reached sooner than this: a hand crosses his chest, it doesn't jump it
const BODY = ['somer', 'roll', 'spin', 'pitch', 'bank', 'lift', 'foot', 'hug', 'lean', 'twist', 'side', 'nod', 'look', 'wheel'];
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* ---------------- curves ---------------- */
// the slopes of a monotone cubic through (u, y): level at a turning point, the harmonic mean of its neighbours elsewhere
function slopes(u, y){
  const n = u.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i + 1 < n; i++) d.push((y[i + 1] - y[i]) / (u[i + 1] - u[i]));
  for (let i = 1; i + 1 < n; i++){
    if (d[i - 1] * d[i] <= 0) continue;
    const a = 2 * (u[i + 1] - u[i]) + (u[i] - u[i - 1]), b = (u[i + 1] - u[i]) + 2 * (u[i] - u[i - 1]);
    m[i] = (a + b) / (a / d[i - 1] + b / d[i]);
  }
  return m;
}
function curve(u, y){ return { u, y, m: slopes(u, y) }; }
function at(C, p){
  const { u, y, m } = C, n = u.length;
  if (p <= u[0]) return y[0];
  if (p >= u[n - 1]) return y[n - 1];
  let i = 0; while (p > u[i + 1]) i++;
  const h = u[i + 1] - u[i], t = (p - u[i]) / h, s = 1 - t;
  return y[i] * (1 + 2 * t) * s * s + m[i] * h * t * s * s + y[i + 1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * s;
}

/* ---------------- a move, made ready ---------------- */
const legsOf = l => { const a = typeof l === 'string' ? LEGS[l] : l; return a.length > 5 ? a : [...a, a[4]]; };
const flipLegs = a => [a[2], a[3], a[0], a[1], a[5], a[4]];   // left for right
const SH = V([DIM.shX, DIM.shY, 0]), UPPER = DIM.upper, _m = new THREE.Vector3();
// a reversed blade lies back along the forearm: from the fist past the elbow, wherever this pose hangs it
function alongArm(h, pole){
  const half = _m.subVectors(h, SH).length() / 2;
  const el = SH.clone().add(h).multiplyScalar(0.5).addScaledVector(pole, Math.sqrt(Math.max(0, UPPER * UPPER - half * half)));
  return el.sub(h).normalize();
}
const ARM = {};
for (const k in ARMS){
  const a = ARMS[k], h = V(a.h), pole = V(a.p).normalize();
  ARM[k] = { h, b: V(a.b).normalize(), rb: a.rb ? V(a.rb).normalize() : alongArm(h, pole), p: pole, o: a.o && V(a.o), op: V(a.op || [-0.55, -0.8, -0.25]).normalize(),
    two: a.two ? 1 : 0, palm: a.palm || 0 };
}
const READY = new WeakMap();
// the curves of a move: `s` 1 as written, −1 going left
function ready(move, s){
  let R = READY.get(move); if (!R) READY.set(move, R = {});
  if (R[s]) return R[s];
  const K = move.keys, M = { ch: {}, turns: {}, legs: null, arms: [], axis: null };
  for (const c of BODY){
    const ks = K.filter(k => k[c] !== undefined); if (!ks.length) continue;
    const sg = s < 0 && (c === 'roll' || c === 'spin' || c === 'bank' || c === 'twist' || c === 'side' || c === 'look') ? -1 : 1;
    const turn = c === 'somer' || c === 'roll' || c === 'spin' || c === 'wheel', last = ks[ks.length - 1][c] * sg;
    // (whole turns stay turned and a planted boot stays planted; everything else goes home)
    const end = turn ? Math.round(last) : c === 'foot' ? last : 0, u = [0, ...ks.map(k => k.u)], y = [0, ...ks.map(k => k[c] * sg)];
    if (u[u.length - 1] < 1){ u.push(1); y.push(end); }
    M.ch[c] = curve(u, y);
  }
  M.legs = K.filter(k => k.legs).map(k => ({ u: k.u, l: s < 0 ? flipLegs(legsOf(k.legs)) : legsOf(k.legs) }));
  M.arms = K.filter(k => k.arm).map(k => ({ u: k.u, a: ARM[k.arm] }));
  const ax = K.find(k => k.axis); M.axis = V(ax ? ax.axis : [1, 0, 0.12]).normalize();
  return (R[s] = M);
}
const moveOf = fl => ready(fl.acro, (fl.side || 1) < 0 ? -1 : 1);
const val = (M, c, p) => M.ch[c] ? at(M.ch[c], p) : 0;

/* One somersault cut short by another going the same way (the Pole Vault out of a handspring): how far into the new one he
   already is, so he goes on over instead of unwinding and starting again. */
export function acroJoin(old, fl){
  const a = old.acro && val(moveOf(old), 'somer', old.p || 0), M = moveOf(fl);
  if (!a || Math.abs(a) < 0.12 || Math.abs(a) > 0.9 || !M.ch.somer) return 0;
  for (let p = 0; p < 0.9; p += 0.02) if (val(M, 'somer', p) * Math.sign(a) >= Math.abs(a)) return p;
  return 0;
}

/* ---------------- the legs ---------------- */
const _L = [0, 0, 0, 0, 0, 0];
export function acroLegs(R, fl, p){
  const M = moveOf(fl);
  if (!fl._legs){   // from the legs as they stand
    const l = R.legL, r = R.legR, from = [l.hip.rotation.x, l.knee.rotation.x, r.hip.rotation.x, r.knee.rotation.x, -l.hip.rotation.z, r.hip.rotation.z];
    fl._legs = from.map((v, i) => curve([0, ...M.legs.map(k => k.u)], [v, ...M.legs.map(k => k.l[i])]));
  }
  for (let i = 0; i < 6; i++) _L[i] = at(fl._legs[i], p);
  R.legL.hip.rotation.x = _L[0]; R.legL.knee.rotation.x = _L[1]; R.legL.hip.rotation.z = -_L[4];
  R.legR.hip.rotation.x = _L[2]; R.legR.knee.rotation.x = _L[3]; R.legR.hip.rotation.z = _L[5];
}

/* ---------------- the arms ---------------- */
const F = ['h', 'b', 'rb', 'p', 'o', 'op'], _hb = new THREE.Vector3();
const pose = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3(), off: { hand: new THREE.Vector3(), pole: new THREE.Vector3(), sway: 0 }, offBlade: new THREE.Vector3(), two: false, palm: 0, twist: 0, lean: 0, mixed: true };
// a curve for every number of the arms' keys, from where the hands and the blades are now
function armCurves(M){
  const S = saberPose, u = [0, ...M.arms.map(k => k.u)], C = {};
  if (u[1] < FIRST && (u[2] ?? 1) > FIRST + 0.08) u[1] = FIRST;
  let o = S.off, op = S.offPole;
  const rows = { h: [S.hand], b: [S.blade], rb: [S.blade], p: [S.pole], o: [], op: [] };
  const first = M.arms.find(k => k.a.o); if (S.two > 0.5 && first) o = first.a.o;   // (off the hilt: straight to where it is wanted)
  rows.o.push(o); rows.op.push(op);
  for (const { a } of M.arms){ if (a.o){ o = a.o; op = a.op; } rows.h.push(a.h); rows.b.push(a.b); rows.rb.push(a.rb); rows.p.push(a.p); rows.o.push(o); rows.op.push(op); }
  for (const f of F) C[f] = ['x', 'y', 'z'].map(q => curve(u, rows[f].map(v => v[q])));
  C.two = curve(u, [S.two, ...M.arms.map(k => k.a.two)]); C.palm = curve(u, [S.palm, ...M.arms.map(k => k.a.palm)]);
  return C;
}
const vec = (C, p, out) => out.set(at(C[0], p), at(C[1], p), at(C[2], p));
/* the guard the saber pose takes this frame (anim/saber.js guardPose `over`). `rev`/`offRev`: which grip each hand is in */
export function acroArms(fl, p, rev, offRev, staff){
  const M = moveOf(fl); if (!M.arms.length) return null;
  const C = fl._arms || (fl._arms = armCurves(M)), P = pose;
  vec(C.h, p, P.hand); vec(rev ? C.rb : C.b, p, P.blade); vec(C.p, p, P.pole).normalize();
  if (P.blade.lengthSq() < 0.02) P.blade.copy(saberPose.blade);
  P.blade.normalize();
  vec(offRev ? C.rb : C.b, p, P.offBlade).normalize(); P.offBlade.x *= -1;
  vec(C.o, p, P.off.hand); vec(C.op, p, P.off.pole).normalize();
  P.two = at(C.two, p) > 0.5; P.palm = at(C.palm, p);
  const w = val(M, 'wheel', p) * TAU;
  if (w){ _hb.copy(P.blade); P.blade.applyAxisAngle(M.axis, w); if (staff) shiftToMid(P.hand, _hb, P.blade); }
  return P;
}

/* ---------------- the body ---------------- */
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _j = new THREE.Vector3();
const X = V([1, 0, 0]), Y = V([0, 1, 0]), Z = V([0, 0, 1]);
const turn = (axis, a) => { if (a) _q.multiply(_q2.setFromAxisAngle(axis, a)); };

/* takes the trunk's share off again, first thing in the next frame, before the poses that damp from it (as anim/cast.js castOff) */
export function acroOff(R){
  const on = player._acroOn; if (!on || on.R !== R) return;
  R.torso.rotation.x -= on.x; R.torso.rotation.y -= on.y; R.torso.rotation.z -= on.z; R.head.rotation.x -= on.hx; R.head.rotation.y -= on.hy;
  player._acroOn = null;
}

// the trunk on the hips (the rig is mirrored: + turns and leans it to his free side, so his right is −)
export function acroTrunk(R, fl, p){
  const M = moveOf(fl), g = c => val(M, c, p);
  const on = player._acroOn = { R, x: g('lean'), y: g('twist'), z: -g('side'), hx: g('nod') - g('lean') * 0.35, hy: g('look') };
  R.torso.rotation.x += on.x; R.torso.rotation.y += on.y; R.torso.rotation.z += on.z; R.head.rotation.x += on.hx; R.head.rotation.y += on.hy;
}

/* The body at p of its move, turned about its middle and set down where the floor lets it. `lowest(R, vis)` is how far the
   lowest part of him is over his boots' level (anim/agility.js). */
export function acroBody(dt, vis, R, fl, p, lowest){
  const M = moveOf(fl), g = c => val(M, c, p);
  const pitch = g('pitch'), somer = g('somer') * TAU;
  _q.identity(); turn(X, pitch); turn(Z, g('bank')); turn(X, somer); turn(Z, g('roll') * TAU); turn(Y, -g('spin') * TAU);
  vis.quaternion.copy(_q);
  _v.set(0, 1, 0).applyQuaternion(_q); const up = _v.y;
  _v.set(0, 0, 1).applyQuaternion(_q); fl.ry = up > 0.3 ? Math.atan2(_v.x, _v.z) : 0;   // (the way he faces if it is cut short: settleYaw)
  _v.set(0, PIV, 0).applyQuaternion(_q);
  vis.position.set(-_v.x, PIV - _v.y + g('lift'), -_v.z);
  if (fl.from){   // the flip this one cut short, easing out over its first fifth
    const f = fl.from, o = 1 - smooth((p - (fl.p0 || 0)) / 0.2);
    if (!f.q) f.q = new THREE.Quaternion().setFromEuler(_e.set(f.x, f.y, f.z));
    if (o > 0){ vis.quaternion.slerp(f.q, o); vis.position.x += (f.px - vis.position.x) * o; vis.position.y += (f.py - vis.position.y) * o; vis.position.z += (f.pz - vis.position.z) * o; }
  }
  acroTrunk(R, fl, p);
  // onto the floor: his lower boot, or whatever is lowest, held on it
  const over = player.grounded ? 0 : Math.max(0, player.group.position.y - (player.groundY || 0)), near = 1 - smooth((over - 0.05) / 0.35);
  const foot = g('foot') * near, hug = g('hug') * near;
  if (foot > 0.001){
    vis.updateWorldMatrix(true, true);
    const y0 = player.group.position.y;
    let low = Infinity; for (const L of [R.legL, R.legR]) low = Math.min(low, L.ank.getWorldPosition(_j).y - y0 - BOOT);
    vis.position.y -= low * foot;
  }
  if (hug > 0.001) vis.position.y -= lowest(R, vis) * hug;
  // the boots: flat where they stand, the toes pointed where they don't
  vis.updateWorldMatrix(true, true);
  const y0 = player.group.position.y, flat = [];
  for (const L of [R.legL, R.legR]){
    const h = L.ank.getWorldPosition(_j).y - y0 - BOOT + over, k = (1 - smooth((h - 0.04) / 0.2)) * smooth((up - 0.4) / 0.4);
    const stand = clamp(-(L.hip.rotation.x + L.knee.rotation.x + pitch), -0.9, 0.75);
    flat.push(TOES + (stand - TOES) * k);
  }
  player._ankPose = flat;
  fl.p = p; fl.env = Math.sin(Math.PI * p); fl.hold = Math.sqrt(fl.env);
}

/* THE FIRST STEPS OUT OF IT. The blend out of a move (anim/inertia.js) closes his legs and his height each at its own pace,
   which would float him or sink him for a moment: his lower boot is kept on the floor until they have met. Last of all the
   pose; acroSettleOff hands the height back before the next one. */
const SETTLE = 0.26, KNEE = 0.08;
export function acroSettleOff(vis){ if (player._acroSink){ vis.position.y -= player._acroSink; player._acroSink = 0; } }
export function acroSettle(dt, R, vis){
  const fl = player.flip || (player._stage && !player._stage.light ? player._stage : null);
  if (fl){   // (and all through it, the blend out of the last pose never puts a boot or a knee under the floor)
    player._acroOut = fl.acro ? SETTLE : 0;
    if (!fl.acro || !player.grounded) return;
    vis.updateWorldMatrix(true, true);
    const y0 = player.group.position.y; let low = 0;
    for (const L of [R.legL, R.legR]) low = Math.min(low, L.ank.getWorldPosition(_j).y - y0 - BOOT, L.knee.getWorldPosition(_j).y - y0 - KNEE);
    player._acroSink = Math.min(-low, 0.3); vis.position.y += player._acroSink;
    return;
  }
  if (!(player._acroOut > 0)) return;
  if (!player.grounded || player.slamming || player.slamLandT > 0 || player.mantle || player.hang || player.ride){ player._acroOut = 0; return; }
  const k = smooth(player._acroOut / SETTLE * 1.6); player._acroOut -= dt;
  vis.updateWorldMatrix(true, true);
  const y0 = player.group.position.y; let low = Infinity;
  for (const L of [R.legL, R.legR]) low = Math.min(low, L.ank.getWorldPosition(_j).y - y0 - BOOT);
  player._acroSink = -clamp(low, -0.3, 0.45) * k; vis.position.y += player._acroSink;
}

/* the saber on the belt: both hands go where the move's hands go */
export function acroBareArms(R, fl, p){
  const P = acroArms(fl, p, false, false, false); if (!P) return;
  const w = smooth(p / 0.14) * (1 - smooth((p - 0.88) / 0.12));
  if (P.two){ P.off.hand.copy(P.hand); P.off.hand.x *= -1; if (P.off.hand.x > -0.16){ P.off.hand.x = -0.16; P.hand.x = Math.max(P.hand.x, 0.16); } P.off.pole.copy(P.pole); P.off.pole.x *= -1; }
  for (const [A, h, pole] of [[R.armR, P.hand, P.pole], [R.armL, P.off.hand, P.off.pole]]){
    _q.copy(A.sh.quaternion); _q2.copy(A.el.quaternion);
    solveArmClear(A, h, pole);
    A.sh.quaternion.copy(_q.slerp(A.sh.quaternion, w)); A.el.quaternion.copy(_q2.slerp(A.el.quaternion, w));
  }
}
