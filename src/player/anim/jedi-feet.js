// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S FEET, standing and cutting (the gunners' are anim/footing.js, the running stride anim/gait.js).
   A foot on the floor stays exactly where it was put: it may turn on its ball and roll its heel up, and the hips come down
   to it when the leg is too short, but it is never dragged. A foot that has to be somewhere else is picked up and put
   there, one foot at a time. In a cut anim/cut-feet.js decides which foot that is and when it lands.

   Twice a frame: `jediFeet` before the arms (which foot goes where, how low the hips must be), and `plantFeet` once the cut
   has turned and tipped the body, so the legs are solved under the body as it is shown and not as it stood a frame ago. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player } from '../../state.js';
import { FOOTING } from '../../data/movement.js';
import { STRIDE_FEEL } from '../../data/strides.js';
import { DIM, LEG_SCALE } from '../model/rig.js';
import { hipsCarry } from './hips-turn.js';
import { softReach, floorAt } from './gait.js';
import { restLocal } from './footing.js';
import { cutSteps, postYaw } from './cut-feet.js';
import { cutStride, turnUnder } from './cut-stride.js';
import { DASH_FEET } from '../../data/dash-feet.js';
import { CUT_FEET as C, driveSpan, leaps, leapSpan } from '../../data/cut-feet.js';

const S = 1.18, BALL = 0.13, L = (DIM.thigh + DIM.shin) * 0.975;   // the model's scale; the ankle to the ball of the foot and what a leg reaches short of locking (rig units)
const KNEE = 0.6, KNEE_MOST = 0.55;   // how far a knee turns out over the toes when the foot points another way than the hips (share, rad)
const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const _M = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _hq = new THREE.Quaternion();
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _to = new THREE.Vector3(), _was = new THREE.Vector3();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/* a planted foot turned by `a` on its ball, which stays where it is */
export function turnOnBall(f, a){
  const k = BALL * S; f.at.x += Math.sin(f.yaw) * k; f.at.z += Math.cos(f.yaw) * k;
  f.yaw += a; f.at.x -= Math.sin(f.yaw) * k; f.at.z -= Math.cos(f.yaw) * k;
}
/* pick a foot up: `o` = { dur } on the clock, or { off, down } on the swing's (anim/cut-feet.js) */
export function lift(f, o){
  f.step = { from: f.at.clone(), yaw0: f.yaw, q0: f.q, t: 0, u: 0, lift: C.lift.settle, ...o };
  return f.step;
}

/* This frame's feet. `still` = the stance's [Lhip, Lknee, Rhip, Rknee], `splay` = [Lroll, Rroll], `shape` = the same four for
   the front and the back leg as a cut lands. Returns [hip pitch, knee, hip roll, ankle pitch, yaw, roll, hip turn] a leg. */
export function jediFeet(dt, R, vis, still, splay, shape, run){
  const g = player.group.position, m = vis.scale.x < 0 ? -1 : 1;
  let F = player._footing;
  if (F && !F.jedi) F = null;   // (another hero stood here a moment ago, on feet that keep other things: anim/footing.js)
  if (F && F.feet.some(f => Math.hypot(f.at.x - g.x, f.at.z - g.z) > 2.2)) F = null;   // (set down somewhere else altogether: his feet are where he is)
  if (!F) F = player._footing = { jedi: true, feet: pickUp(R, m), last: 0, sink: 0, idle: 9, spun: 0 };
  F.dash = null; if (F.slide) slideOn(F);
  // (cutting on the run: anim/cut-stride.js. Out of it with a foot in the air, that one comes down in the stance)
  if (run){ turned(F, vis); F.idle = F.spun = 0; cutStride(F, R, dt, vis, run); F.sinkOn = F.sink; R.hips.position.y -= F.sinkOn; return solve(R, vis, F); }
  if (F.run){ F.run = null; for (const f of F.feet) if (f.air){ f.air = false; lift(f, { dur: 0.14, lift: 0.02 }); } }
  const sw = player.atkT > 0 ? player.swing : null, cut = sw && sw.anim && shape ? sw : null;
  F.idle = sw ? 0 : F.idle + dt;
  // the way his guard has the hips turned, and his feet with them: learnt while he stands in it, kept through cuts and blocks
  if (player._standTurn === undefined) player._standTurn = hipsCarry();
  if (!sw && !player.blockHeld && F.idle > 0.3) player._standTurn += (hipsCarry() - player._standTurn) * Math.min(1, dt * 6);
  // a move that whirls the whole body round without a plan for the feet (a finisher's own spin): they pivot with it
  // (a cut's own turn is not one: its feet are planned, and a spin in it is `spun`, whole turns and all)
  const spin = turned(F, vis);
  if (!cut) F.spun = 0; else if (F.cut === cut) F.spun += spin;
  const whirl = !cut && F.idle > 0.12 && Math.abs(spin) > FOOTING.spinRate * dt;
  if (whirl){
    const c = Math.cos(spin), sn = Math.sin(spin), turn = v => { const x = v.x - g.x, z = v.z - g.z; v.x = g.x + x * c + z * sn; v.z = g.z - x * sn + z * c; };
    for (const f of F.feet){ turn(f.at); if (f.step) turn(f.step.from); f.yaw += spin; }
  }
  const face = player.faceYaw + (cut ? 0 : player._standTurn);
  _M.compose(_v.copy(g), _q.setFromAxisAngle(UP, face), vis.scale);
  // where each foot belongs, in the world, and the way it points: the front one ahead, the back one turned out (data/poses.js FOOTWORK back)
  const out = player._toeOut || 0, want = [], yaws = [];
  const W = player._weight, B = STRIDE_FEEL.brake, brace = W && W.b > 0.02 && !sw ? W.b : 0;
  if (brace && W.lead < 0){ const on = i => F.feet[i].at.x * W.dx + F.feet[i].at.z * W.dz; W.lead = on(0) > on(1) ? 0 : 1; }
  for (let i = 0; i < 2; i++){
    const p = restLocal(still[i * 2], still[i * 2 + 1], splay[i], i ? 1 : -1, new THREE.Vector3()).applyMatrix4(_M);
    // drifting slowly: aim the step a little ahead so it isn't immediately out of place again
    p.x += player.moveVel.x * FOOTING.lead; p.z += player.moveVel.z * FOOTING.lead;
    // STOPPING out of a run: one foot thrown out ahead to take his weight, the other left behind (anim/stride.js stepWeight)
    if (brace){ const s = (i === W.lead ? B.ahead : -B.behind) * brace; p.x += W.dx * s; p.z += W.dz * s; }
    want.push(p); yaws.push(face + ((i ? out > 0 : out < 0) ? out * m : 0));
  }
  if (cut) cutSteps(F, cut, dt, { shape, splay, want, yaws, face, m, hips: player.faceYaw + vis.rotation.y });
  else { F.cut = null; F.plan = null; for (const f of F.feet) f.ball = 0; for (const f of F.feet) if (f.step && f.step.clock) lift(f, { dur: 0.12, lift: 0.01 }); }   // (a cut broken off with a foot in the air)
  for (let i = 0; i < 2; i++) want[i].y = floorAt(want[i].x, want[i].z, i);   // onto whatever is there: the floor, a step, a crate top
  if (!cut) stand(F, want, yaws, brace);
  F.want = want; F.yaws = yaws; F.face = face;
  // the steps
  F.feet.forEach((f, i) => {
    const s = f.step;
    if (!s){ f.q += (Math.max(f.ball || 0, f.need || 0) - f.q) * Math.min(1, dt * 34); floorAt(f.at.x, f.at.z, i); return; }
    if (!s.to && !s.clock && s.goal && s.goal.distanceToSquared(want[i]) > 0.0144){   // (its place has jumped, he has started off another way: it goes on to the new one from where it is)
      s.from.copy(f.at); s.yaw0 = f.yaw; s.q0 = f.q; s.lift *= 0.5; if (s.goes) s.v = (s.v || new THREE.Vector3()).copy(s.goes);
      s.dur = Math.max(0.12, s.dur - s.t); s.t = 0; s.u = 0;
    }
    (s.goal || (s.goal = new THREE.Vector3())).copy(want[i]);
    s.t += dt;
    const u0 = s.u;
    if (s.clock) s.u = Math.max(s.u, clamp((s.clock() - s.off) / Math.max(1e-3, s.down - s.off), 0, 1));
    else s.u = clamp(s.t / s.dur, 0, 1);
    s.still = clamp((s.still || 0) + (s.clock && s.u - u0 < 1e-4 && s.u > 0 ? 9 : -12) * dt, 0, 1);   // (a cut drawn and held: the foot waits with its toes on the floor)
    const u = s.u, e = ease(u);
    if (s.round){ carry(F, f, i, vis.position.y); if (u >= 1){ f.at.copy(want[i]); f.yaw = yaws[i]; f.step = null; } return; }
    const to = _to.copy(s.to || want[i]);
    if (s.post){   // (its ball goes where the ball will be once he has turned on it)
      const k = BALL * S; f.yaw = postYaw(F, i, yaws);
      to.x += (Math.sin(yaws[i]) - Math.sin(f.yaw)) * k; to.z += (Math.cos(yaws[i]) - Math.cos(f.yaw)) * k;
    } else if (!s.to) f.yaw = s.yaw0 + wrap(yaws[i] - s.yaw0) * ease(u * 1.25);
    const was = _was.copy(f.at); f.at.lerpVectors(s.from, to, e);
    f.at.y = Math.max(s.from.y + (to.y - s.from.y) * e, Math.min(s.from.y, to.y)) + Math.sin(Math.PI * Math.pow(u, 0.85)) * s.lift * (1 - 0.85 * s.still);
    // (one that was swinging already goes on at the speed it had, and slows down into its place: `v`, no faster than stops there)
    if (s.v && !s.clock){
      const h = s.dur * u * (1 - u) * (1 - u) * Math.min(1, (3 * s.from.distanceTo(to) + 1) / Math.max(0.01, s.v.length() * s.dur));
      f.at.x += s.v.x * h; f.at.z += s.v.z * h; f.at.y = Math.max(f.at.y + s.v.y * h, Math.min(s.from.y, to.y));
    }
    if (dt > 0) (s.goes || (s.goes = new THREE.Vector3())).subVectors(f.at, was).divideScalar(dt);
    // off the floor heel first, and down again on the heel (going backwards, or up behind him after a lunge, on the ball)
    const dx = to.x - s.from.x, dz = to.z - s.from.z, on = dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw), rear = (to.x - g.x) * Math.sin(face) + (to.z - g.z) * Math.cos(face) < 0;
    const toes = rear && on > 0 ? -Math.max(0.12, f.need || 0) : clamp(on / 0.6, -1, 1) * C.toes;
    f.q = (s.q0 + (0.5 * Math.min(1, Math.hypot(dx, dz) / 0.6) - s.q0) * ease(u / 0.2)) * (1 - ease((u - 0.15) / 0.45)) - toes * ease((u - 0.45) / 0.4);
    if (u >= 1){ if (s.short) f.at.set(was.x, to.y, was.z); else f.at.copy(to); if (!s.post && !s.to) f.yaw = yaws[i]; f.step = null; }
  });
  // the hips as low as they stood for the feet last frame, so the arms are posed on the body as it will be shown
  F.sinkOn = F.sink; R.hips.position.y -= F.sinkOn;
  return solve(R, vis, F);
}
/* A FOOT CARRIED WITH THE BODY: the free one of a cut he turns right round in, tucked in by the post's knee as he spins, or
   either of them in a leap, tucked up under him; and put down where he comes out of it */
function carry(F, f, i, up){
  const s = f.step, W = s.tuck || C.whirl.tuck, g = player.group.position, to = F.want[i], u = s.u, a = ease(u / 0.3), b = ease((u - 0.6) / 0.4), body = F.face + F.spun;
  if (!s.own) s.own = round(s.from.x - g.x, s.from.z - g.z, -body), s.way = wrap(s.yaw0 - body);
  const t = round(to.x - g.x, to.z - g.z, -body), x = s.own[0] + (W[0] * (i ? -1 : 1) - s.own[0]) * a, z = s.own[1] + (W[1] - s.own[1]) * a, w = round(x + (t[0] - x) * b, z + (t[1] - z) * b, body);
  f.at.set(g.x + w[0], s.from.y + (to.y - s.from.y) * b + W[2] * a * (1 - b) + (s.tuck ? Math.max(0, up) : 0), g.z + w[1]);
  f.yaw = body + s.way * (1 - a); f.yaw += wrap(F.yaws[i] - f.yaw) * b;
  if (u < 0.25){ const k = ease(u / 0.25); f.at.lerpVectors(s.from, _to.copy(f.at), k); f.yaw = s.yaw0 + wrap(f.yaw - s.yaw0) * k; }   // (off the floor before it is swung)
  f.q = s.q0 * (1 - a) + 0.5 * a * (1 - b) - C.toes * b * 0.6;
}
const round = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];   // (a turn seen from above, the way rotation.y goes)
/* THE FEET TAKEN OVER from a stride or a landing, where they were last SEEN: on its ball, one stays there with its heel up;
   in the air, one finishes its step; both in the air, the lower one is put straight down */
// (every figure's own: a Jedi the game plays beside you stands on this same code, player/stand-in.js)
const seen = () => player._feetSeen || (player._feetSeen = { t: -1, feet: [0, 1].map(() => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), goes: false, yaw: 0, q: 0 })) });
export function noteFeet(R){
  const N = seen(), dt = G.gt - N.t; N.t = G.gt;
  [R.legL, R.legR].forEach((leg, i) => {
    leg.ank.updateWorldMatrix(true, false); const o = N.feet[i], e = leg.ank.matrixWorld;
    if (dt > 1e-4){ _v.setFromMatrixPosition(e); o.goes = dt < 0.06 && o.v.subVectors(_v, o.at).divideScalar(dt).lengthSq() < 1600; }   // (and how fast it was going)
    o.at.setFromMatrixPosition(e); footLies(e, o);
  });
}
/* the way a boot points along the floor and how far its toes are down, read off its matrix: also past the upright, the sole up
   behind him in a run, where the toes themselves point back */
export function footLies(m, out){
  const e = m.elements, up = 1 / Math.hypot(e[4], e[5], e[6]), on = 1 / Math.hypot(e[8], e[9], e[10]), c = e[5] * up, s = -e[9] * on;
  out.yaw = Math.atan2(e[8] * on * c + e[4] * up * s, e[10] * on * c + e[6] * up * s); out.q = Math.atan2(s, c);
  return out;
}
const SWINGS = 6;   // m/s
function pickUp(R){
  const N = seen(); if (Math.abs(G.gt - N.t) > 0.06 || N.feet.some(o => Math.hypot(o.at.x - player.group.position.x, o.at.z - player.group.position.z) > 2.2)) noteFeet(R);
  const feet = N.feet.map((o, i) => {
    const q = clamp(o.q, -0.6, 0.9), f = { at: o.at.clone(), yaw: o.yaw, q, step: null }, up = q > 0 ? BALL * S * Math.sin(q) : 0, floor = floorAt(o.at.x, o.at.z, i);
    if (o.at.y - up > floor + (o.goes && Math.hypot(o.v.x, o.v.z) > SWINGS ? 0.01 : 0.05) * S){   // (from just how it hangs, the heel kicked up or not; one that swings has not come down yet, however low it is)
      f.q = clamp(o.q, -0.6, 2.2); ankle(f, f.q, _v).sub(f.at); f.at.sub(_v);
      const B = STRIDE_FEEL.brake, far = Math.hypot(o.at.x - player.group.position.x, o.at.z - player.group.position.z) + B.ahead;
      lift(f, { dur: player._weight && player._weight.bw > 0.4 ? clamp(far / B.swing, B.step, 0.2) : FOOTING.stepTime, v: o.goes ? o.v.clone() : null });
    }
    else { const k = q > 0 ? BALL * S * (1 - Math.cos(q)) : 0; f.at.set(o.at.x - Math.sin(f.yaw) * k, floor, o.at.z - Math.cos(f.yaw) * k); }
    return f;
  });
  if (feet[0].step && feet[1].step){   // (the lower one; but far behind him it would drag him down after it)
    const g = player.group.position, late = f => f.at.y + Math.max(0, Math.hypot(f.at.x - g.x, f.at.z - g.z) - 0.45), i = late(feet[0]) < late(feet[1]) ? 0 : 1, f = feet[i], o = N.feet[i];
    drop(f, i);
    if (o.goes){ const s = f.step; s.dur = Math.max(s.dur, 0.07); s.v = o.v.clone(); s.to.x += o.v.x * s.dur * 0.35; s.to.z += o.v.z * s.dur * 0.35; s.to.y = floorAt(s.to.x, s.to.z, i); }
  }
  return feet;
}
/* ...taken over again by a stand that shared them with the stride until now: it goes on from where they were seen, not from where it had them itself */
export function refoot(R){ const F = player._footing; if (F && F.jedi && !F.dash) F.feet = pickUp(R); }
/* the feet as they stand or hang right now, for a move that takes them on (anim/dash-feet.js): `air` = not on the floor, `v` = how fast one is swinging, if that is known, and `aq` how it is held on the leg, out of another such move */
export function takeFeet(R){
  const F = player._footing;
  if (F && F.jedi){ const D = player._dash, on = D && !D.over && D.F === F; return F.feet.map((f, i) => { const air = !!(f.step || f.air); return { at: f.at.clone(), yaw: f.yaw, q: f.q, step: null, air, v: on && air ? D.a[i].v.clone() : null, aq: on && air ? D.a[i].aq.clone() : null }; }); }
  const N = seen(); if (Math.abs(G.gt - N.t) > 0.06) noteFeet(R);
  return N.feet.map((o, i) => {
    const f = { at: o.at.clone(), yaw: o.yaw, q: clamp(o.q, -0.6, 2.2), step: null, air: false, v: o.goes ? o.v.clone() : null };
    ankle(f, f.q, _v).sub(f.at); f.at.sub(_v);
    const floor = floorAt(f.at.x, f.at.z, i); if (f.at.y > floor + 0.06 * S) f.air = true; else f.at.y = floor;
    return f;
  });
}
/* COMING TO REST OUT OF A DASH OR A STEP (anim/dash-feet.js): the boots still skidding go on with him and bite as he slows, and no
   stride starts under him for the speed that is left. Over as soon as he runs, cuts or stands */
function slideOn(F){
  const s = F.slide, g = player.group.position, dx = g.x - s.x, dz = g.z - s.z, sp = Math.hypot(player.vel.x + player.moveVel.x, player.vel.z + player.moveVel.z);
  s.on.forEach((on, i) => { if (on && !F.feet[i].step){ F.feet[i].at.x += dx; F.feet[i].at.z += dz; } });
  s.x = g.x; s.z = g.z; F.idle = 0;
  if (sp < DASH_FEET.skid.grip) s.on = [false, false];
  if (player.atkT > 0 || sp < 0.8 || player._steered && Math.hypot(player.moveVel.x, player.moveVel.z) > DASH_FEET.go){ F.slide = null; F.rest = !(player.atkT > 0) && !player._steered; }
}
// (`rest`: the last of his speed, with his feet free to step again)
export const restingOut = () => { const F = player._footing; if (F && F.rest && (player._steered || Math.hypot(player.vel.x + player.moveVel.x, player.vel.z + player.moveVel.z) < 0.1)) F.rest = false; return !!(F && (F.slide || F.rest) && player.grounded && !player.flip); };
/* a foot in the air put straight down, where it is */
export function drop(f, i){
  if (!f.step) return;
  const to = f.at.clone(); to.y = floorAt(to.x, to.z, i);
  lift(f, { dur: clamp((f.at.y - to.y) / 3, 0.03, 0.12), lift: 0, to });
}
/* standing: the foot most out of place steps, one at a time, alternating when they tie. After a cut both wait a beat, for the next one */
function stand(F, want, yaws, brace){
  if (F.feet[0].step || F.feet[1].step || F.idle < C.wait) return;
  const err = F.feet.map((f, i) => Math.hypot(f.at.x - want[i].x, f.at.z - want[i].z)), off = F.feet.map((f, i) => Math.abs(wrap(yaws[i] - f.yaw)));
  const score = i => Math.max(err[i] / FOOTING.reach, off[i] / FOOTING.turn);
  const i = score(0) > score(1) + 0.05 ? 0 : score(1) > score(0) + 0.05 ? 1 : 1 - F.last;
  if (score(i) <= 1) return;
  const big = clamp(err[i] / 0.5, 0, 1);
  lift(F.feet[i], { dur: brace > 0.5 ? STRIDE_FEEL.brake.step : F.idle < 0.8 ? C.settle : FOOTING.stepTime * (0.8 + 0.4 * big), lift: FOOTING.lift * (0.6 + 0.4 * big) });
  F.last = i;
}

/* The ankle's place in the world for a foot whose ball is planted: the heel rolled up by q brings it up and forward over the toes */
export function ankle(f, q, out){
  const k = q > 0 ? BALL * S * (1 - Math.cos(q)) : 0;
  return out.set(f.at.x + Math.sin(f.yaw) * k, f.at.y + (q > 0 ? BALL * S * Math.sin(q) : 0), f.at.z + Math.cos(f.yaw) * k);
}

/* thigh and shin from the hip joint to `v` (hip space, rig units), the knee pointing as near as it can to `way` (a turn about
   up from straight ahead). Fills the hip's turn, returns the knee's bend */
const _a1 = new THREE.Vector3(), _a2 = new THREE.Vector3(), _a3 = new THREE.Vector3(), _b1 = new THREE.Matrix4(), _b2 = new THREE.Matrix4();
export function legTo(v, way, hip, foot){
  const a = DIM.thigh, b = DIM.shin, D = softReach(clamp(v.length(), 0.2, 9), a + b), bend = Math.PI - Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1));
  // the leg bent so, hanging: its line from hip to ankle and the knee's axis, and the same two where they have to be
  _a1.set(0, -a - b * Math.cos(bend), -b * Math.sin(bend)).normalize(); _a3.copy(X); _b1.makeBasis(_a1, _a2.crossVectors(_a3, _a1), _a3).transpose();
  _a1.copy(v).normalize();
  if (foot) kneeBy(_a1, foot, _a3); else _a3.set(Math.sin(way), 0.12, Math.cos(way)).cross(_a1);
  _a3.normalize();
  hip.setFromRotationMatrix(_b2.makeBasis(_a1, _a2.crossVectors(_a3, _a1), _a3).multiply(_b1));
  return bend;
}
/* In a step, a dash or a flip a leg may point anywhere: straight behind him, up by his hips. "Out over the toes" has no answer there and
   the knee would jump from one side to the other. So its axis is his hips' own side axis laid square to the leg (`l`, its line), turned
   about the leg by a share of what the foot is turned against it */
const DOWN = new THREE.Vector3(0, -1, 0), _k1 = new THREE.Vector3(), _k2 = new THREE.Vector3(), _kq = new THREE.Quaternion();
function kneeBy(l, foot, out){
  out.copy(X).addScaledVector(l, -l.x).addScaledVector(_k1.copy(X).applyQuaternion(_kq.setFromUnitVectors(DOWN, l)), 0.25).normalize();   // (the second part is for a leg straight out to the side, where the first has nothing left)
  _k1.copy(X).applyQuaternion(foot); _k1.addScaledVector(l, -_k1.dot(l)); const n = _k1.length(); if (n < 0.05) return out;
  const t = Math.atan2(_k2.crossVectors(out, _k1).dot(l), out.dot(_k1)), far = Math.abs(t), k = Math.min(1, n * 3) * (far > 2 ? (Math.PI - far) / (Math.PI - 2) : 1);   // (a foot turned right round has no side to turn to)
  return out.applyAxisAngle(l, clamp(t * KNEE, -KNEE_MOST, KNEE_MOST) * k);
}
/* both legs from the hips to the feet, as the body stands right now */
const _res = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
export function solve(R, vis, F){
  R.hips.updateWorldMatrix(true, false);
  _inv.copy(R.hips.matrixWorld).invert(); R.hips.matrixWorld.decompose(_d, _hq, _s); _hq.invert();
  return F.feet.map((f, i) => {
    const o = _res[i], side = i ? 1 : -1;
    ankle(f, f.q, _p).applyMatrix4(_inv);
    // the foot flat on the floor the way it points, whatever the leg does over it
    _q.copy(_hq).multiply(_q2.setFromAxisAngle(UP, f.yaw)).multiply(_q2.setFromAxisAngle(X, f.q));
    if (vis.scale.x < 0){ _q.y = -_q.y; _q.z = -_q.z; }   // (the rig is drawn mirrored)
    // the leg from hip to ankle, its knee bent out over the toes
    _v.set(0, 0, 1).applyQuaternion(_q);
    o[1] = legTo(_p.set(_p.x - DIM.hipX * side, _p.y + 0.06, _p.z), clamp(Math.atan2(_v.x, _v.z) * KNEE, -KNEE_MOST, KNEE_MOST), _q2, F.dash && _q);
    _e.setFromQuaternion(_q2); o[0] = _e.x; o[6] = _e.y; o[2] = _e.z;
    _q2.multiply(_q3.setFromAxisAngle(X, o[1])).invert().multiply(_q);
    _e.setFromQuaternion(_q2); o[3] = _e.x; o[4] = _e.y; o[5] = _e.z;
    return o;
  });
}

/* How far the hips must come down for the feet, and how far the heel behind him must come up: the heel first, then the hips.
   `on` = [x, z] asks it for when the cut has carried him that much further and the step has landed */
function reach(R, vis, F, on){
  R.hips.updateWorldMatrix(true, false); _inv.copy(R.hips.matrixWorld).invert();
  let need = -1;   // (below 0: they could stand that much higher)
  F.feet.forEach((f, i) => {
    const s = f.step, k = s && !on ? ease((s.u - (s.tuck ? 0.75 : 0.3)) / (s.tuck ? 0.25 : 0.7)) : 1, q = on && F.plan ? F.plan.steps.find(q => q.i === i) : null, coming = on ? q && (s || !q.on) : s;
    if (!on) f.need = 0;
    if (!(k > 0) || !F.want || q && q.late || F.run && f.air || !on && s && s.clock && !s.round) return;   // (a foot on its way in a cut comes no further out than he reaches: pullIn)
    const at = on && coming ? s && s.to || F.want[i] : f.at, side = i ? 1 : -1; let dx, dy, dz;
    if (on){   // (his hips square to the blow by then, whichever way the wind-up has them now, and thrown into it as far as the cut throws them: anim/swing-body.js)
      const c = Math.cos(F.face), n = Math.sin(F.face), e = R.hips.matrixWorld.elements, B = player._swingBody, x = at.x - e[12] - on[0], z = at.z - e[14] - on[1];
      dx = ((x * c - z * n) / S - (B.at.x - B.x)) * Math.sign(vis.scale.x) - DIM.hipX * side; dz = (x * n + z * c) / S - (B.at.z - B.z);
      dy = (e[13] - at.y) / S - 0.06 - (B.at.sink - B.sink + (player._swingDropHit || 0) - (player._swingDrop || 0)) * LEG_SCALE;
    } else { _p.set(at.x, at.y, at.z).applyMatrix4(_inv); dx = _p.x - DIM.hipX * side; dy = -(_p.y + 0.06); dz = _p.z; }
    const d = Math.hypot(dx, dz), behind = !(on && coming) && dz < 0.1;
    const short = r => { const h = d - BALL * (1 - Math.cos(r)); return dy - BALL * Math.sin(r) - Math.sqrt(Math.max(0.02, L * L - h * h)); };   // how far the hips are too high for it
    const up = F.run ? Math.max(0, f.q) : 0; let n = short(up);
    if (n > 0 && behind){ let a = up, b = Math.max(up, F.run ? C.heel * 1.4 : C.heel); if (short(b) > 0) a = b; else for (let j = 0; j < 7; j++){ const r = (a + b) / 2; if (short(r) > 0) a = r; else b = r; } if (!on) f.need = a; n = short(a); }
    need = Math.max(need, k < 1 ? n * k - (1 - k) : n);
  });
  return need;
}

/* A step in a cut is drawn to where he will stand as the blade lands; the body is still on its way there. The foot goes no further ahead of
   it than the leg reaches with the hips where they are, and if they never come as far as was reckoned it is put down there, short */
function pullIn(R, F){
  if (!F.feet.some(f => f.step && f.step.clock && !f.step.round)) return;
  R.hips.updateWorldMatrix(true, false); _inv.copy(R.hips.matrixWorld).invert();
  F.feet.forEach((f, i) => {
    const s = f.step; if (!s || !s.clock || s.round) return;
    const j = DIM.hipX * (i ? 1 : -1); ankle(f, f.q, _p).applyMatrix4(_inv); _p.x -= j;
    const h = _p.y + 0.06, d = Math.hypot(_p.x, _p.z), most = Math.sqrt(Math.max(0.09, L * L - h * h));
    s.short = d > most && _p.z > 0; if (!s.short) return;
    _d.set(_p.x * (1 - most / d), 0, _p.z * (1 - most / d)).transformDirection(R.hips.matrixWorld).multiplyScalar((d - most) * S);   // (back toward the hip, in the world)
    f.at.x -= _d.x; f.at.z -= _d.z;
  });
}

/* The lowest the hips may go in a cut before a knee he stands on comes down to the floor, as `F.sink` counts it (below 0: they have to
   come up out of the cut's own crouch): a foot he has passed over lets him no lower than its shin stands */
const LOW = { knee: 0.27, up: 0.32, ankle: 0.07, rate: 60 };   // rig units: a knee's least height, the most the hips come up for it, how high an ankle stands; and how quickly (per second)
function kneeRoom(R, vis, F, on){
  const a = DIM.thigh, b = DIM.shin; let room = C.sink / S;
  R.hips.updateWorldMatrix(true, false); _inv.copy(R.hips.matrixWorld).invert(); R.hips.matrixWorld.decompose(_d, _hq, _s); _hq.invert();
  F.feet.forEach((f, i) => {
    if (f.step && f.step.round || f.air) return;
    const up = ankle(f, f.q, _p).y - f.at.y; _p.applyMatrix4(_inv);
    const dx = _p.x - DIM.hipX * (i ? 1 : -1), dy = -(_p.y + 0.06), dz = _p.z;
    _q.copy(_hq).multiply(_q2.setFromAxisAngle(UP, f.yaw)); if (vis.scale.x < 0){ _q.y = -_q.y; _q.z = -_q.z; }
    _v.set(0, 0, 1).applyQuaternion(_q); const way = clamp(Math.atan2(_v.x, _v.z) * KNEE, -KNEE_MOST, KNEE_MOST), wx = Math.sin(way), wz = Math.cos(way);
    const knee = s => {   // how high it stands with the hips that far down
      const h = dy + on - s, D = Math.min(Math.hypot(dx, h, dz), (a + b) * 0.995), c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), ex = dx / D, ey = -h / D, ez = dz / D;
      const t = wx * ex + 0.12 * ey + wz * ez, px = wx - t * ex, py = 0.12 - t * ey, pz = wz - t * ez;
      return h + up / S + LOW.ankle + a * (c * ey + Math.sqrt(1 - c * c) * py / Math.hypot(px, py, pz));
    };
    if (knee(room) >= LOW.knee) return;
    let lo = -LOW.up, hi = room; for (let j = 0; j < 8; j++){ const m = (lo + hi) / 2; if (knee(m) < LOW.knee) hi = m; else lo = m; }
    room = lo;
  });
  return room;
}

/* LAST, once the arms and the cut have moved the body: the hips the rest of the way down, and the legs under it as it stands */
export function plantFeet(dt, R, vis){
  const F = player._footing; if (!F || !F.want) return;
  const on = F.sinkOn || 0, cut = F.cut && player.atkT > 0 && player.swing === F.cut ? F.cut : null;
  const must = clamp(reach(R, vis, F) + on, -LOW.up, C.sink / S); let need = must;
  // HE SETTLES INTO THE BLOW: the hips go down with the step to where they have to be as it lands, not all at once in its last frame
  const at = cut ? cut.anim.ts : 0, k = cut ? cut.t / cut.dur : 1;
  if (k < at && !cut.recoil){
    const T = cut.travel, [a, b] = driveSpan(cut, at), rest = T ? (T.rail ? 1 : ease((at - a) / (b - a))) - T.done : 0;
    need = Math.max(need, Math.min(reach(R, vis, F, [T ? T.x * rest : 0, T ? T.z * rest : 0]) + on, C.sink / S) * ease(k / at));
  }
  if (cut && leaps(cut.anim) && !cut.finBeat){ const [a] = leapSpan(cut); if (k < a) need = Math.max(need, Math.sin(Math.PI * k / a) * C.leap.dip); }   // (down to spring)
  need = clamp(need, 0, C.sink / S);
  // …but no lower than his knees let him
  const room = cut && !F.run ? kneeRoom(R, vis, F, on) : need;
  if (room < need || F.sink < 0){
    const to = Math.max(must, Math.min(need, room));
    F.sink += (to - F.sink) * (1 - Math.exp(-(cut ? LOW.rate : C.rise) * dt)); if (F.sink < must) F.sink = must;
  } else F.sink = need > F.sink ? cut ? need : Math.min(need, F.sink + DASH_FEET.down / S * dt) : F.sink + (need - F.sink) * (1 - Math.exp(-C.rise * dt));
  R.hips.position.y -= F.sink - on; F.sinkOn = F.sink;
  if (cut && !F.run) pullIn(R, F);
  replant(R, vis);
}
/* how far the body has been turned since it was last asked, less what his guard's own turn of the hips is of it */
function turned(F, vis){
  _v.set(0, 0, 1).applyQuaternion(vis.quaternion); const own = Math.atan2(_v.x, _v.z) - hipsCarry(), by = wrap(own - (F.visYaw ?? own)); F.visYaw = own; return by;
}
/* the legs under the hips as they stand, the feet where they are: also once anything has eased the body over, as he is `shown` (anim/inertia.js) */
export function replant(R, vis, shown = G.cutscene || G.mode !== 'play'){
  const F = player._footing, cut = F.cut && player.atkT > 0 && player.swing === F.cut;
  if (F.dash){ F.dash(R, vis); F.mark = markOf(R); return; }   // (a step's or a dash's own: anim/dash-feet.js)
  if (shown && cut){   // (what the cut has turned him by this frame: the foot carried round with him and the one he turns on go the same way with it)
    F.spun += turned(F, vis);
    F.feet.forEach((f, i) => {
      if (f.step && f.step.round && f.step.own) carry(F, f, i, vis.position.y);
      else if (!f.step && F.plan.turns && !F.plan.leap && i === F.plan.post) turnOnBall(f, wrap(postYaw(F, i, F.yaws) - f.yaw));
    });
  }
  if (shown && F.run) turnUnder(F, R);
  const legs = solve(R, vis, F);
  [R.legL, R.legR].forEach((leg, i) => {
    const o = legs[i]; leg.hip.rotation.set(o[0], o[6], o[2]); leg.knee.rotation.x = o[1]; leg.ank.rotation.set(o[3], o[4], o[5]);
  });
  F.mark = markOf(R);
}
const markOf = R => R.legL.hip.rotation.x + 3 * R.legR.hip.rotation.x + 7 * R.legL.knee.rotation.x + 11 * R.legR.knee.rotation.x;
/* are the legs still as `replant` left them (no kneeling, sitting or scene has posed them since)? */
export const planted = R => !!player._feetOwn && !!player._footing && Math.abs(markOf(R) - player._footing.mark) < 1e-6;
