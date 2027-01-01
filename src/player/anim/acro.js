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
import { solveArmClear, slerpDir } from './ik.js';
import { curve, at } from './curves.js';
import { weightAt, turnClock } from './turning.js';
import { dashStart, wrongFoot } from './dash-feet.js';
import { weightStart } from './dash-weight.js';

const TAU = Math.PI * 2, PIV = 1.17;   // the middle of him, over his feet in the body's own space: what he turns about
const BOOT = 0.09, TOES = 0.5;         // his ankle over the floor in a planted boot · the toes' point off the ground
const FIRST = 0.18;                    // no pose of the arms is reached sooner than this: a hand crosses his chest, it doesn't jump it
// a body doesn't arrive all at once: the hips go, the chest follows them, the hand follows the chest and the blade the hand (shares of the move)
const LATE = { lean: 0.03, twist: 0.035, side: 0.035, nod: 0.05, look: -0.02, hand: 0.03, blade: 0.055 };
const SPOT = 0.9;                      // turning right round, how far his head stays behind on what he is looking at, and how far it is ahead of him coming round again (rad)
const BODY = ['somer', 'roll', 'spin', 'pitch', 'bank', 'lift', 'foot', 'hug', 'lean', 'twist', 'side', 'nod', 'look', 'wheel'];
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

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
// the curves of a move: `s` 1 as written, −1 going left; `swap` with the legs changed over (off the other foot)
function ready(move, s, swap){
  let R = READY.get(move); if (!R) READY.set(move, R = {});
  const key = s + (swap ? 'x' : ''); if (R[key]) return R[key];
  const K = move.keys, M = { ch: {}, turns: {}, legs: null, arms: [], axis: null, hips: move.hips };
  for (const c of BODY){
    const ks = K.filter(k => k[c] !== undefined); if (!ks.length) continue;
    const sg = s < 0 && (c === 'roll' || c === 'spin' || c === 'bank' || c === 'twist' || c === 'side' || c === 'look') ? -1 : 1;
    const turn = c === 'somer' || c === 'roll' || c === 'spin' || c === 'wheel', last = ks[ks.length - 1][c] * sg;
    // (whole turns stay turned and a planted boot stays planted; everything else goes home)
    const end = turn ? Math.round(last) : c === 'foot' ? last : 0, u = [0, ...ks.map(k => clamp(k.u + (LATE[c] || 0), 0.03, 0.985))], y = [0, ...ks.map(k => k[c] * sg)];
    if (u[u.length - 1] < 1){ u.push(1); y.push(end); }
    M.ch[c] = curve(u, y);
  }
  M.legs = K.filter(k => k.legs).map(k => ({ u: k.u, l: s < 0 !== !!swap ? flipLegs(legsOf(k.legs)) : legsOf(k.legs) }));
  M.arms = K.filter(k => k.arm).map(k => ({ u: k.u, a: ARM[k.arm] }));
  const ax = K.find(k => k.axis); M.axis = V(ax ? ax.axis : [1, 0, 0.12]).normalize();
  M.clock = clockOf(M, K); M.round = M.ch.spin && Math.abs(M.ch.spin.y[M.ch.spin.y.length - 1]) > 0.9;
  return (R[key] = M);
}
const moveOf = fl => ready(fl.acro, (fl.side || 1) < 0 ? -1 : 1, fl.swap);
const TURNS = { somer: 'x', roll: 'z', spin: 'y' };
const val = (M, c, p) => M.ch[c] ? at(M.ch[c], M.clock && TURNS[c] ? at(M.clock, p) : p) : 0;
/* a turn made off the floor goes round at the pace his shape allows (anim/turning.js); one along the floor or on a planted boot, as it is keyed */
function clockOf(M, K){
  const whole = c => M.ch[c] ? Math.abs(M.ch[c].y[M.ch[c].y.length - 1]) : 0, main = ['somer', 'roll', 'spin'].find(c => whole(c) > 0.9);
  if (!main || K.some(k => k.hug)) return null;
  const C = M.ch[main], n = C.y.findIndex((y, i) => i && Math.abs(y) >= whole(main) - 0.005), over = C.u[n];
  if (K.some(k => k.foot > 0.5 && k.u > 0.2 && k.u < over - 0.12)) return null;
  const L = [0, 1, 2, 3, 4, 5].map(i => curve([0, ...M.legs.map(k => k.u)], [[-0.3, 0.5, 0.1, 0.4, 0.08, 0.08][i], ...M.legs.map(k => k.l[i])])), A = M.arms.length ? M.arms : [{ u: 0.5, a: ARM.front }];
  const off = a => a.o || _m.set(0.1 - a.h.x * 0.3, a.h.y, a.h.z).clone(), H = f => ['x', 'y', 'z'].map(q => curve([0, ...A.map(k => k.u)], [f(ARM.front)[q], ...A.map(k => f(k.a)[q])])), h = H(a => a.h), o = H(off);
  const g = (c, p) => M.ch[c] ? at(M.ch[c], p) : 0;
  const down = M.ch.foot && M.ch.foot.y.some(y => y > 0.9);   // (landing it, he is still coming round as his boots touch: the floor is what stops him)
  return turnClock(C, p => ({ legs: L.map(c => at(c, p)), hand: h.map(c => at(c, p)), off: o.map(c => at(c, p)), lean: g('lean', p), twist: g('twist', p), side: g('side', p) }), TURNS[main], Math.min(0.97, over + (down ? 0.08 : 0.05)), 0.16, down ? 0.13 : 0.2);
}

/* One somersault cut short by another going the same way (the Pole Vault out of a handspring): how far into the new one he
   already is, so he goes on over instead of unwinding and starting again. */
export function acroJoin(old, fl){
  const a = old.acro && val(moveOf(old), 'somer', old.p || 0), M = moveOf(fl);
  if (!a || Math.abs(a) < 0.12 || Math.abs(a) > 0.9 || !M.ch.somer) return 0;
  for (let p = 0; p < 0.9; p += 0.02) if (val(M, 'somer', p) * Math.sign(a) >= Math.abs(a)) return p;
  return 0;
}
// ...and of its keys only those are left that his arms and legs still have the time for, from where they are
const AHEAD = 0.2, still = (keys, fl) => fl.p0 ? keys.filter(k => k.u > fl.p0 + AHEAD) : keys;

/* A TURN CUT SHORT BY ANOTHER MOVE (a step whirling round, held on into a dash; a flip broken off for one) goes on the way it was going:
   a body half way round never stops and comes back. What is left of it to the whole turn runs out under the new move, which starts
   square again, or, taking the turn on, at its own pace: for each of the three ways round { e: how far there is to go, v: how much
   faster than the new move he is turning, w: how quickly the two come together }, or with e0, v0, t and T the same two as they were
   at the start, the seconds since, and those until it has run out (turnOn) */
const LEFT = { least: 0.12, w: 12, by: 0.88 };
export function turnsLeft(old, fl){
  const M = moveOf(old), N = moveOf(fl), p = clamp(old.p || 0, 0, 1), d = Math.min(0.04, p); let out = null;
  for (const c in TURNS){
    const whole = Q => Q.ch[c] ? Math.round(Q.ch[c].y[Q.ch[c].y.length - 1]) : 0, sg = c === 'spin' ? -TAU : TAU, was = old.left && old.left[c], a = val(M, c, p), on = c === 'somer' && fl.p0;
    if (Math.abs(a) < LEFT.least && !was || whole(M) * whole(N) < 0) continue;
    const e = ((a - (on ? val(N, c, on) : whole(M))) * sg + (was ? was.e : 0)) % TAU, p1 = fl.p0 || 0;
    const v = ((d > 0 ? (a - val(M, c, p - d)) / (d * old.dur) : 0) - (val(N, c, p1 + 0.04) - val(N, c, p1)) / (0.04 * fl.dur)) * sg + (was ? was.v : 0);
    if (on) (out || (out = {}))[c] = { e, v, w: LEFT.w };
    // (cut in the middle of it he goes on round at the pace he had, and has slowed to nothing by the end of the new move)
    else if (Math.abs(e) > 0.02) (out || (out = {}))[c] = { e, v, e0: e, v0: v, t: 0, T: Math.min(Math.max(0.12, (LEFT.by - p1) * fl.dur), v * e < 0 ? 3 * Math.abs(e / v) : 9) };
  }
  return out;
}

/* ---------------- the legs ---------------- */
/* WHAT THE KEYS SAY OF THE BOOTS, for the layer that keeps them on the floor (anim/dash-feet.js), worked out once: `up` and `down`, when each
   leaves the floor and when it is back on it for good (on the move's clock; 1 and 0 for one that never leaves it), `at` where it is by the
   body then (its own x and z), `post` which he stands on in the middle of a turn, `low` rolled along the floor */
const _b = new THREE.Vector3(), _bq = new THREE.Quaternion();
function bootPlan(M){
  if (M.plan) return M.plan;
  const N = 60, L = [0, 1, 2, 3, 4, 5].map(i => curve(M.legs.map(k => k.u), M.legs.map(k => k.l[i]))), high = [[], []], where = [[], []];
  const by = (x, y, z) => _b.set(-x * 1.18, y * 1.18, z * 1.18).applyQuaternion(_bq);
  for (let n = 0; n <= N; n++){
    const p = n / N, g = c => val(M, c, p);
    _q.identity(); turn(X, g('pitch')); turn(Z, g('bank')); turn(X, g('somer') * TAU); turn(Z, g('roll') * TAU); turn(Y, -g('spin') * TAU); _bq.copy(_q);
    _v.set(0, PIV, 0).applyQuaternion(_bq); const ox = -_v.x, oy = PIV - _v.y + g('lift'), oz = -_v.z; let low = Infinity;
    for (const i of [0, 1]){
      const h = at(L[i * 2], p), k = at(L[i * 2 + 1], p), r = i ? at(L[5], p) : -at(L[4], p), y = -DIM.thigh - DIM.shin * Math.cos(k), z = -DIM.shin * Math.sin(k), y1 = y * Math.cos(r);
      by(DIM.hipX * (i ? 1 : -1) - y * Math.sin(r), DIM.hipY - 0.06 + y1 * Math.cos(h) - z * Math.sin(h), y1 * Math.sin(h) + z * Math.cos(h));
      high[i].push(oy + _b.y - BOOT); where[i].push([ox + _b.x, oz + _b.z]); low = Math.min(low, oy + _b.y - BOOT);
    }
    let down = low * g('foot');
    if (g('hug') > 0.01){   // (rolled along the floor: his head, shoulders and hips, curled as he is)
      let l = low; const a = g('lean'); for (const [y, r] of [[0.62, 0.12], [0.3, 0.17], [0.17, 0.2], [-0.1, 0.17]]) l = Math.min(l, oy + by(0, 1.335 + (y > 0 ? y * Math.cos(a) : y), y > 0 ? y * Math.sin(a) : 0).y - r); down += (l - down) * g('hug');
    }
    for (const i of [0, 1]) high[i][n] -= down;
  }
  // (before the first key he still stands as he stood; and a boot up on its toes is on the floor)
  const up = [1, 1], down = [0, 0], H = M.ch.hug ? 0.08 : 0.17, from = Math.ceil(M.legs[0].u * N);
  for (const i of [0, 1]){
    for (let n = from; n <= N; n++) if (high[i][n] > H){ up[i] = n === from ? 0 : n / N; break; }
    for (let n = N; n >= from; n--) if (high[i][n] > H){ down[i] = Math.min(1, (n + 1) / N); break; }
  }
  const last = c => M.ch[c] ? M.ch[c].y[M.ch[c].y.length - 1] : 0, most = c => M.ch[c] ? Math.max(...M.ch[c].y.map(Math.abs)) : 0;
  const land = [0, 1].map(i => where[i][Math.round(N * (down[i] || 0.72))]), mid = Math.round(N * 0.45);
  const mids = [0, 1].map(i => where[i][Math.round(N * 0.42)]);
  return (M.plan = { up, down, at: land, mid: mids, post: high[0][mid] < high[1][mid] ? 0 : 1, spin: last('spin'), lift: most('lift'), tumble: most('somer') + most('roll') + most('hug') > 0.5, low: !!M.ch.hug, hips: M.hips });
}

const _L = [0, 0, 0, 0, 0, 0];
export function acroLegs(R, fl, p){
  let M = moveOf(fl);
  if (player.flip === fl) player._acroLegs = fl;
  if (!fl._legs){   // from the legs as they stand
    if (player.flip === fl){
      if (fl.swap === undefined && wrongFoot(R, fl, bootPlan(M))){ fl.swap = true; M = moveOf(fl); }   // (out of a run, off whichever foot is on the floor)
      dashStart(R, fl, bootPlan(M));
      if (fl.wall) weightStart(fl);   // (off a wall: anim/wall-push.js)
    }
    const l = R.legL, r = R.legR, from = [l.hip.rotation.x, l.knee.rotation.x, r.hip.rotation.x, r.knee.rotation.x, -l.hip.rotation.z, r.hip.rotation.z];
    const K = still(M.legs, fl); fl._legs = from.map((v, i) => curve([fl.p0 || 0, ...K.map(k => k.u)], [v, ...K.map(k => k.l[i])]));
  }
  for (let i = 0; i < 6; i++) _L[i] = at(fl._legs[i], p);
  R.legL.hip.rotation.x = _L[0]; R.legL.knee.rotation.x = _L[1]; R.legL.hip.rotation.z = -_L[4];
  R.legR.hip.rotation.x = _L[2]; R.legR.knee.rotation.x = _L[3]; R.legR.hip.rotation.z = _L[5];
}

/* ---------------- the arms ---------------- */
const F = ['h', 'b', 'rb', 'p', 'o', 'op'], _hb = new THREE.Vector3();
const pose = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3(), off: { hand: new THREE.Vector3(), pole: new THREE.Vector3(), sway: 0 }, offBlade: new THREE.Vector3(), two: false, palm: 0, twist: 0, lean: 0, whirl: 0, mixed: true };
const WHIRL = 2.5;   // turns a second from which a whirled weapon goes round in his fingers and the wrist rests (anim/saber.js, `whirl`)
/* A BLADE GOES ROUND, NOT THROUGH: a straight line from one way it points to a way nearly opposite does all of its turning in the middle
   frame (Juyo's came out of the guard and lay behind him one frame later). Two keys further apart than WIDE are given the arc between
   them, setting off softly out of the first hold and coming softly into the last; one turned right about goes round by his weapon side */
const WIDE = 0.6;
function arcs(u, v){
  const U = [u[0]], W = [v[0]], n = v.length;
  for (let i = 1; i < n; i++){
    const a = v[i - 1].clone().normalize(), b = v[i].clone().normalize(), ang = a.angleTo(b), N = Math.ceil(ang / WIDE), far = smooth((ang - 1.9) / 0.9) * 0.9;
    for (let j = 1; j < N; j++){
      const t = j / N, k = i === 1 ? Math.pow(t, 1.5) : i === n - 1 ? 1 - Math.pow(1 - t, 1.5) : t, d = slerpDir(a, b, k, new THREE.Vector3());
      if (far) d.x += far * Math.sin(Math.PI * k);
      U.push(u[i - 1] + (u[i] - u[i - 1]) * t); W.push(d.normalize());
    }
    U.push(u[i]); W.push(b);
  }
  return ['x', 'y', 'z'].map(q => curve(U, W.map(d => d[q])));
}
// a curve for every number of the arms' keys, from where the hands and the blades are now
/* ROUND IN FRONT OF THE SHOULDER — from low beside him to over his head the straight way runs through his own shoulder, and kept off it a hand went round
   behind, through the nape of his neck. Between two holds whose way runs nearer than this to it a point is put in front of it and a little outside */
const ROUND = 0.36, _sh = new THREE.Vector3(), _to = new THREE.Vector3();
function roundIn(u, rows, side){
  const U = [u[0]], R = [rows[0]];
  for (let i = 1; i < rows.length; i++){
    const a = rows[i - 1], b = rows[i], len = _to.subVectors(b, a).lengthSq(); _sh.set(DIM.shX * side, DIM.shY, 0);
    const t = len > 0.01 ? _to.dot(_sh.clone().sub(a)) / len : 0;
    if (i > 1 && t > 0.15 && t < 0.85 && u[i] - u[i - 1] > 0.08){   // (not on the way out of the pose he was in: there is no time for it)
      const m = a.clone().addScaledVector(_to, t), least = Math.min(ROUND, a.distanceTo(_sh), b.distanceTo(_sh));
      if (m.distanceTo(_sh) < least - 0.04){ m.sub(_sh); m.x += side * 0.08; m.z += 0.25; U.push(u[i - 1] + (u[i] - u[i - 1]) * t); R.push(m.setLength(least).add(_sh)); }
    }
    U.push(u[i]); R.push(b);
  }
  return [U, R];
}
function armCurves(M, fl){
  const S = saberPose, K = still(M.arms, fl), u = [fl.p0 || 0, ...K.map(k => Math.min(k.u + LATE.hand, 0.985))], C = {};
  if (u[1] < FIRST && (u[2] ?? 1) > FIRST + 0.08) u[1] = FIRST;
  const ub = u.map((v, i) => i && Math.min(v + LATE.blade - LATE.hand, 0.99));
  let o = S.off, op = S.offPole;
  const rows = { h: [S.hand], b: [S.blade], rb: [S.blade], p: [S.pole], o: [], op: [] };
  const first = K.find(k => k.a.o); if (S.two > 0.5 && first) o = first.a.o;   // (off the hilt: straight to where it is wanted)
  rows.o.push(o); rows.op.push(op);
  for (const { a } of K){ if (a.o){ o = a.o; op = a.op; } rows.h.push(a.h); rows.b.push(a.b); rows.rb.push(a.rb); rows.p.push(a.p); rows.o.push(o); rows.op.push(op); }
  for (const f of F){
    if (f === 'b' || f === 'rb'){ C[f] = arcs(ub, rows[f]); continue; }
    const [w, r] = f === 'h' ? roundIn(u, rows.h, 1) : f === 'o' ? roundIn(u, rows.o, -1) : [u, rows[f]];
    C[f] = ['x', 'y', 'z'].map(q => curve(w, r.map(v => v[q])));
  }
  C.two = curve(u, [S.two, ...K.map(k => k.a.two)]); C.palm = curve(u, [S.palm, ...K.map(k => k.a.palm)]);
  return C;
}
const vec = (C, p, out) => out.set(at(C[0], p), at(C[1], p), at(C[2], p));
/* the guard the saber pose takes this frame (anim/saber.js guardPose `over`). `rev`/`offRev`: which grip each hand is in */
export function acroArms(fl, p, rev, offRev, staff){
  const M = moveOf(fl); if (!M.arms.length) return null;
  const C = fl._arms || (fl._arms = armCurves(M, fl)), P = pose;
  vec(C.h, p, P.hand); vec(rev ? C.rb : C.b, p, P.blade); vec(C.p, p, P.pole).normalize();
  if (P.blade.lengthSq() < 0.02) P.blade.copy(saberPose.blade);
  P.blade.normalize();
  vec(offRev ? C.rb : C.b, p, P.offBlade).normalize(); P.offBlade.x *= -1;
  vec(C.o, p, P.off.hand); vec(C.op, p, P.off.pole).normalize();
  P.two = at(C.two, p) > 0.5; P.palm = at(C.palm, p);
  const w = val(M, 'wheel', p) * TAU; P.whirl = Math.min(1, Math.abs(val(M, 'wheel', p + 0.02) - val(M, 'wheel', p)) / (0.02 * fl.dur) / WHIRL);
  if (w){ _hb.copy(P.blade); P.blade.applyAxisAngle(M.axis, w); if (staff) shiftToMid(P.hand, _hb, P.blade); }
  return P;
}

/* ---------------- the body ---------------- */
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _j = new THREE.Vector3();
const X = V([1, 0, 0]), Y = V([0, 1, 0]), Z = V([0, 0, 1]), _ax = new THREE.Vector3();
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
  // (going right round, his eyes stay on the foe as long as his neck lets them, then whip round ahead of him and find the foe again)
  const spot = M.round ? SPOT * Math.sin(g('spin') * TAU) * clamp(1.2 - Math.abs(g('bank')), 0, 1) : 0;
  const on = player._acroOn = { R, x: g('lean'), y: g('twist'), z: -g('side'), hx: g('nod') - g('lean') * 0.35, hy: clamp(g('look') + spot, -1.15, 1.15) };
  R.torso.rotation.x += on.x; R.torso.rotation.y += on.y; R.torso.rotation.z += on.z; R.head.rotation.x += on.hx; R.head.rotation.y += on.hy;
}

/* He turns about his weight, and his weight goes along on the game's own arc (anim/turning.js): the body is hung from it, wherever
   his arms and legs have put it. From where it was as he set off to where a standing man has it, and home as the move ends. */
const REST = 1.5, _w = new THREE.Vector3(), _m4 = new THREE.Matrix4();
const TAKE = 0.2;   // s a move that takes over from another needs to have him at its own height (the other one had him higher up, or lower down)
const give = () => (player._hipGive || 0) * 1.18;   // (what his knees take of a landing, and the height he runs at: that is seen, and not made up for)
function aboutWeight(vis, R, fl, p, lift){
  const g = player.group, o = !fl._w && fl.from;
  if (o){   // (out of another flip: where that one had it)
    vis.position.set(o.px, o.py, o.pz); vis.quaternion.copy(o.q); vis.updateWorldMatrix(true, true);
    weightAt(R, fl._w = new THREE.Vector3()).applyMatrix4(_m4.copy(g.matrixWorld).invert()); fl._w.y += give(); vis.quaternion.copy(_q);
  }
  vis.position.set(0, 0, 0); vis.updateWorldMatrix(true, true);
  weightAt(R, _w).applyMatrix4(_m4.copy(g.matrixWorld).invert()); _w.y += give();
  const f = fl._w || (fl._w = _w.clone()), a = 1 - smooth((p - (fl.p0 || 0)) / 0.5), b = 1 - smooth((p - 0.84) / 0.16);
  if (fl.p0) lift *= 1 - a;   // (part way into it already: up to its height from where he is)
  vis.position.set((f.x * a - _w.x) * b, (REST + (f.y - REST) * a - _w.y) * b + lift, (f.z * a - _w.z) * b);
}

/* DOWN OUT OF THE AIR ON HIS BOOTS (a flip the game lifted off the floor). His body doesn't stop where they touch: it goes on down at the
   pace it was falling and the legs take it up, in one curve, onto where the move has him standing. `low`: how far that is under
   where he is now, `hips`: how high those are now; what comes back is how far down to put him this frame. */
const TOUCH = { w: 14, v: 0.8, least: 1.0, reach: 0.14 };   // (1/s, how soon it is taken up · how much of the fall the hips carry on with, the knees' own give being on top: anim/air.js landCurve · the hips no lower than this, m · how far he has reached down as he touches)
function touch(dt, F, low, hips){
  low = Math.min(low, hips - TOUCH.least);
  if (!F.on){ F.on = true; F.e = low - F.low; F.v0 = Math.min(0, F.v) * TOUCH.v; F.t = clamp(F.v < -0.5 ? dt - F.h / -F.v : 0, 0, dt); } else F.t += dt;
  return low - (F.e + (F.v0 + TOUCH.w * F.e) * F.t) * Math.exp(-TOUCH.w * F.t);
}

/* STILL TURNING FROM THE MOVE BEFORE (turnsLeft above; Ataru's and Juyo's jumps take a whole turn in the air: anim/agility.js): what is left
   of it goes on under this one, at the speed it had, and runs out. `e`: how far it has still to go */
function turnOn(T, dt){
  if (T.T){ T.t += dt; const s = Math.min(1, T.t / T.T), q = 1 - s; T.v = s < 1 ? q * (T.v0 * (1 - 3 * s) - 6 * T.e0 / T.T * s) : 0; return (T.e = q * q * (T.e0 * (1 + 2 * s) + T.v0 * T.T * s)); }
  if (!T.w) T.w = Math.max(8, Math.abs(T.v) / Math.max(0.05, Math.abs(T.e)));
  const k = Math.exp(-T.w * dt), j = (T.v + T.w * T.e) * dt;
  T.v = (T.v - j * T.w) * k; return (T.e = (T.e + j) * k);
}

// the way he lies at p of a move, into _q
function lay(M, fl, p, dt){
  const L = fl.left, g = (c, k) => val(M, c, p) * k + (L && L[c] ? turnOn(L[c], dt) : 0);
  _q.identity(); turn(X, g('pitch', 1)); turn(Z, g('bank', 1)); turn(fl.axis === undefined ? X : _ax, g('somer', TAU)); turn(Z, g('roll', TAU)); turn(Y, g('spin', -TAU));
}

/* The body at p of its move, turned about its middle and set down where the floor lets it. `lowest(R, vis)` is how far the
   lowest part of him is over his boots' level (anim/agility.js). */
export function acroBody(dt, vis, R, fl, p, lowest){
  const M = moveOf(fl), g = c => val(M, c, p), pitch = g('pitch'), f = fl.from, p0 = fl.p0 || 0;
  // (`axis`: he goes over about one line whichever way he turns meanwhile, as anything thrown does)
  if (fl.axis !== undefined){ const d = player.group.rotation.y - fl.axis; _ax.set(Math.cos(d), 0, Math.sin(d)); }
  // (a flip that cut another short: as far as he lay otherwise then, that eases out over its first fifth, and he goes on turning meanwhile)
  if (f && !f.q){ lay(M, fl, p0, 0); f.q = new THREE.Quaternion().setFromEuler(_e.set(f.x, f.y, f.z)); f.by = f.q.clone().multiply(_q.invert()); }
  lay(M, fl, p, dt); if (f && p < p0 + 0.2) _q.premultiply(_q2.identity().slerp(f.by, 1 - smooth((p - p0) / 0.2)));
  vis.quaternion.copy(_q);
  _v.set(0, 1, 0).applyQuaternion(_q); const up = fl.upright = _v.y;
  _v.set(0, 0, 1).applyQuaternion(_q); fl.ry = up > 0.3 ? Math.atan2(_v.x, _v.z) : 0;   // (the way he faces if it is cut short: settleYaw)
  acroTrunk(R, fl, p);
  if (player.flip === fl) aboutWeight(vis, R, fl, p, fl.lifted = g('lift'));
  else { _v.set(0, PIV, 0).applyQuaternion(_q); vis.position.set(-_v.x, PIV - _v.y + g('lift'), -_v.z); }
  // onto the floor: his lower boot, or whatever is lowest, held on it
  // (jumped out of, he goes up from as low as the floor had him, and is let go of over a beat: gone with the first handbreadth he shot up out of his crouch in two frames)
  const over = player.grounded ? 0 : Math.max(0, player.group.position.y - (player.groundY || 0)), fell = (fl.evade || fl.flies) && player.flip === fl; fl.up = player.grounded ? 0 : (fl.up ?? 9) + dt; fl.rise = player.grounded ? 0 : fl.rise || clamp(player.vy / 32, 0.12, 0.3);   // (a small hop, a leaping cut's, has less time for it)
  const up0 = !fell && !player.grounded && fl._held !== undefined ? smooth(fl.up / fl.rise) : 1, near = (1 - smooth((over - 0.05) / 0.35)) * up0, free = vis.position.y, foot = g('foot') * (fell ? 1 : near), hug = g('hug') * near;
  if (fell && !player.grounded){   // (in the air: the last of the way his legs reach for the floor)
    const F = fl._fall || (fl._fall = { h: 0, v: 0, t: 0, e: 0, v0: 0, on: false, low: 0 }); F.v = player.mantle && dt > 0 ? (over - F.h) / dt : player.vy; F.h = over; F.on = false;
    F.low = F.v < 0 ? Math.max(F.low, TOUCH.reach * smooth(1 - over / 1.1)) : 0; vis.position.y -= F.low;
  }
  else if (foot > 0.001){
    vis.updateWorldMatrix(true, true);
    const y0 = player.group.position.y;
    let low = Infinity; for (const L of [R.legL, R.legR]) low = Math.min(low, L.ank.getWorldPosition(_j).y - y0 - BOOT);
    if (player.flip === fl) low = (low + give()) * (fell ? 1 : 1 - (player._runsOn || 0));   // (running on out of it he rides as high as he runs, however low its last keys squat: anim/dash-feet.js has the boots)
    if (fell && fl._fall) low = touch(dt, fl._fall, low, R.hips.getWorldPosition(_j).y - y0 + give());
    vis.position.y -= low * foot;
  }
  if (hug > 0.001) vis.position.y -= lowest(R, vis) * hug;
  // (one move taking over from another: he goes from as high as that one had him into this one's hold on the floor, he isn't put down on it in a frame)
  if (f){ fl.since = (fl.since || 0) + dt; if (fl.since < TAKE) vis.position.y += (free - vis.position.y) * (1 - smooth(fl.since / TAKE)); }
  if (player.grounded) fl._held = free - vis.position.y + give(); else if (up0 < 1){ const D = player._dash; if (D && D.fl === fl) fl._held += D.low - (D.rose || 0); vis.position.y -= fl._held * (1 - up0); }   // (and what his boots took of it: anim/dash-feet.js)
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
  if (player._dash && player._dash.on){ player._acroOut = 0; return; }   // (his boots are on the floor already: anim/dash-feet.js)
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
