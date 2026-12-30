// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S FEET, standing and cutting (the gunners' are anim/footing.js, the running stride anim/gait.js).
   A foot on the floor stays exactly where it was put: it may turn on its ball and roll its heel up, and the hips come down
   to it when the leg is too short, but it is never dragged. A foot that has to be somewhere else is picked up and put
   there, one foot at a time. In a cut anim/cut-feet.js decides which foot that is and when it lands.

   Twice a frame: `jediFeet` before the arms (which foot goes where, how low the hips must be), and `plantFeet` once the cut
   has turned and tipped the body, so the legs are solved under the body as it is shown and not as it stood a frame ago. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { player } from '../../state.js';
import { FOOTING } from '../../data/movement.js';
import { CUT_FEET as C } from '../../data/cut-feet.js';
import { STRIDE_FEEL } from '../../data/strides.js';
import { DIM } from '../model/rig.js';
import { hipsCarry } from './hips-turn.js';
import { solveLeg, floorAt, ANK } from './gait.js';
import { restLocal } from './footing.js';
import { cutSteps, land } from './cut-feet.js';

const S = 1.18, BALL = 0.13, L = (DIM.thigh + DIM.shin) * 0.975;   // the model's scale; the ankle to the ball of the foot and what a leg reaches short of locking (rig units)
const KNEE = 0.6, KNEE_MOST = 0.55;   // how far a knee turns out over the toes when the foot points another way than the hips (share, rad)
const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const _M = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _hq = new THREE.Quaternion();
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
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
export function jediFeet(dt, R, vis, still, splay, shape){
  const g = player.group.position, m = vis.scale.x < 0 ? -1 : 1;
  let F = player._footing;
  if (!F){
    // plant where the feet are now; a foot still in the air finishes its step down to the stance
    F = player._footing = { feet: [R.legL, R.legR].map((leg, i) => {
      leg.ank.updateWorldMatrix(true, false);
      const at = new THREE.Vector3().setFromMatrixPosition(leg.ank.matrixWorld), floor = floorAt(at.x, at.z, i), up = at.y > floor + 0.04 * S;
      const f = { at, yaw: player.faceYaw + footYaw(leg.ank, m), q: 0, step: null };
      if (up) lift(f, { dur: player._weight && player._weight.bw > 0.4 ? STRIDE_FEEL.brake.step : FOOTING.stepTime });
      else at.y = floor;
      return f;
    }), last: 0, sink: 0, idle: 9 };
  }
  const sw = player.atkT > 0 ? player.swing : null, cut = sw && sw.anim && shape ? sw : null;
  F.idle = sw ? 0 : F.idle + dt;
  // the way his guard has the hips turned, and his feet with them: learnt while he stands in it, kept through cuts and blocks
  if (player._standTurn === undefined) player._standTurn = hipsCarry();
  if (!sw && !player.blockHeld && F.idle > 0.3) player._standTurn += (hipsCarry() - player._standTurn) * Math.min(1, dt * 6);
  // a move that whirls the whole body round without a plan for the feet (a finisher's own spin): they pivot with it
  // (a cut's own turn is not one: its feet are planned, and a spin in it is `spun`, whole turns and all)
  const own = vis.rotation.y - hipsCarry(), spin = wrap(own - (F.visYaw ?? own)); F.visYaw = own;
  F.spun = cut && F.cut === cut ? (F.spun || 0) + spin : 0;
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
  else { F.cut = null; F.plan = null; for (const f of F.feet) f.ball = 0; for (const f of F.feet) if (f.step && f.step.clock) land(f, 0.12); }   // (a cut broken off with a foot in the air)
  for (let i = 0; i < 2; i++) want[i].y = floorAt(want[i].x, want[i].z, i);   // onto whatever is there: the floor, a step, a crate top
  if (!cut) stand(F, want, yaws, brace);
  F.want = want;
  // the steps
  F.feet.forEach((f, i) => {
    const s = f.step;
    if (!s){ f.q += (Math.max(f.ball || 0, f.need || 0) - f.q) * Math.min(1, dt * 34); floorAt(f.at.x, f.at.z, i); return; }
    s.t += dt;
    if (s.clock) s.u = Math.max(s.u, clamp((s.clock() - s.off) / Math.max(1e-3, s.down - s.off), 0, 1));
    else s.u = clamp(s.t / s.dur, 0, 1);
    const u = s.u, e = ease(u), to = want[i];
    if (s.whirl){   // carried round with the body as it spins, tucked in by the other knee, and put down where he comes out of it
      const body = face + (F.spun || 0), a = ease(u / 0.3), b = ease((u - 0.6) / 0.4), side = i ? 1 : -1;
      if (!s.own) s.own = round(s.from.x - g.x, s.from.z - g.z, -body), s.way = s.yaw0 - body;
      const t = round(to.x - g.x, to.z - g.z, -body), x = s.own[0] + (C.tuck[0] * side * m - s.own[0]) * a, z = s.own[1] + (C.tuck[1] - s.own[1]) * a, w = round(x + (t[0] - x) * b, z + (t[1] - z) * b, body);
      f.at.set(g.x + w[0], 0, g.z + w[1]); f.yaw = body + s.way * (1 - a); f.yaw += wrap(yaws[i] - f.yaw) * b;
      f.at.y = s.from.y + (to.y - s.from.y) * b + C.tuck[2] * a * (1 - b); f.q = s.q0 * (1 - a) + 0.5 * a * (1 - b) - C.toes * b * 0.6;
      if (u >= 1){ f.at.copy(to); f.yaw = yaws[i]; f.step = null; }
      return;
    } else {
      f.at.lerpVectors(s.from, to, e);
      f.yaw = s.yaw0 + wrap(yaws[i] - s.yaw0) * ease(u * 1.25);
    }
    f.at.y = Math.max(s.from.y + (to.y - s.from.y) * e, Math.min(s.from.y, to.y)) + Math.sin(Math.PI * Math.pow(u, 0.85)) * s.lift;
    // off the floor heel first, and down again on the heel (going backwards, on the toes)
    const dx = to.x - s.from.x, dz = to.z - s.from.z, on = dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw), toes = clamp(on / 0.6, -1, 1) * C.toes;
    f.q = (s.q0 + (0.5 * Math.min(1, Math.hypot(dx, dz) / 0.6) - s.q0) * ease(u / 0.2)) * (1 - ease((u - 0.15) / 0.45)) - toes * ease((u - 0.45) / 0.4);
    if (u >= 1){ f.at.copy(to); f.yaw = yaws[i]; f.step = null; }
  });
  // the hips as low as they stood for the feet last frame, so the arms are posed on the body as it will be shown
  F.sinkOn = F.sink; R.hips.position.y -= F.sinkOn;
  return solve(R, vis, F);
}
const round = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];   // (a turn seen from above, the way rotation.y goes)
const footYaw = (ank, m) => { _v.setFromMatrixColumn(ank.matrixWorld, 2); return wrap(Math.atan2(_v.x, _v.z) - player.faceYaw); };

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
function ankle(f, q, out){
  const k = q > 0 ? BALL * S * (1 - Math.cos(q)) : 0;
  return out.set(f.at.x + Math.sin(f.yaw) * k, f.at.y + (q > 0 ? BALL * S * Math.sin(q) : 0), f.at.z + Math.cos(f.yaw) * k);
}

/* a cut that leaps carries the feet up with the body; one that only rises into the blow has them stay on the floor */
const lifted = vis => player.swing && player.atkT > 0 && player.swing.anim && player.swing.anim.hop > C.leap ? Math.max(0, vis.position.y) : 0;

/* both legs from the hips to the feet, as the body stands right now */
const _res = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
function solve(R, vis, F){
  R.hips.updateWorldMatrix(true, false);
  _inv.copy(R.hips.matrixWorld).invert(); R.hips.matrixWorld.decompose(_d, _hq, _s); _hq.invert();
  const hop = lifted(vis);
  return F.feet.map((f, i) => {
    const o = _res[i], side = i ? 1 : -1;
    ankle(f, f.q, _p); _p.y += hop; _p.applyMatrix4(_inv);
    const dx = _p.x - DIM.hipX * side, dy = _p.y + 0.06, dz = _p.z, r = solveLeg(dz, dy, dx, 0);
    // the foot flat on the floor the way it points, whatever the leg does over it
    _q.copy(_hq).multiply(_q2.setFromAxisAngle(UP, f.yaw)).multiply(_q2.setFromAxisAngle(X, f.q));
    if (vis.scale.x < 0){ _q.y = -_q.y; _q.z = -_q.z; }   // (the rig is drawn mirrored)
    // the knee goes out over the toes: the leg turned about its own line from hip to ankle
    _v.set(0, 0, 1).applyQuaternion(_q); const turn = clamp(Math.atan2(_v.x, _v.z) * KNEE, -KNEE_MOST, KNEE_MOST);
    _q2.setFromAxisAngle(_d.set(dx, dy, dz).normalize(), -turn).multiply(_q3.setFromEuler(_e.set(r[0], 0, r[2])));
    _e.setFromQuaternion(_q2); o[0] = _e.x; o[6] = _e.y; o[2] = _e.z; o[1] = r[1];
    _q2.multiply(_q3.setFromAxisAngle(X, r[1])).invert().multiply(_q);
    _e.setFromQuaternion(_q2); o[3] = _e.x; o[4] = _e.y; o[5] = _e.z;
    return o;
  });
}

/* How far the hips must come down for the feet, and how far the heel behind him must come up: the heel first, then the hips */
function reach(R, vis, F){
  R.hips.updateWorldMatrix(true, false); _inv.copy(R.hips.matrixWorld).invert();
  let need = -1;   // (below 0: they could stand that much higher)
  F.feet.forEach((f, i) => {
    const s = f.step, k = s ? ease((s.u - 0.3) / 0.7) : 1;
    f.need = 0; if (!(k > 0) || !F.want) return;
    const at = s ? F.want[i] : f.at; _p.set(at.x, at.y + lifted(vis), at.z).applyMatrix4(_inv);
    const dx = _p.x - DIM.hipX * (i ? 1 : -1), dy = -(_p.y + 0.06), dz = _p.z, d = Math.hypot(dx, dz), behind = !s && dz < 0.1;
    const short = q => { const h = d - BALL * (1 - Math.cos(q)); return dy - BALL * Math.sin(q) - Math.sqrt(Math.max(0.02, L * L - h * h)); };   // how far the hips are too high for it
    let n = short(0);
    if (n > 0 && behind){ let a = 0, b = C.heel; if (short(b) > 0) a = b; else for (let j = 0; j < 7; j++){ const q = (a + b) / 2; if (short(q) > 0) a = q; else b = q; } f.need = a; n = short(a); }
    need = Math.max(need, k < 1 ? n * k - (1 - k) : n);
  });
  return need;
}

/* LAST, once the arms and the cut have moved the body: the hips the rest of the way down, and the legs under it as it stands */
export function plantFeet(dt, R, vis){
  const F = player._footing; if (!F || !F.want) return;
  const need = clamp(reach(R, vis, F) + (F.sinkOn || 0), 0, C.sink / S);
  F.sink = need > F.sink ? need : F.sink + (need - F.sink) * (1 - Math.exp(-C.rise * dt));
  R.hips.position.y -= F.sink - (F.sinkOn || 0); F.sinkOn = F.sink;
  // the back foot turns on its ball with the hips
  const legs = solve(R, vis, F);
  [R.legL, R.legR].forEach((leg, i) => {
    const o = legs[i]; leg.hip.rotation.set(o[0], o[6], o[2]); leg.knee.rotation.x = o[1]; leg.ank.rotation.set(o[3], o[4], o[5]);
  });
}
