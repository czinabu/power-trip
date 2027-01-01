// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE RUN UNDER A CUT (data/cut-feet.js run). A Jedi who cuts on the run goes on running under it. But the running stride
   (anim/gait.js) keeps time by his own speed, and a cut throws him forward at twice that and then holds him back to half of
   it: its clock all but stopped, and he hung in the air on bent knees till the cut was over. Here the stride keeps time by
   the ground he really covers, fitted so that a foot comes down as the blade lands, and a foot on the floor stays where it
   came down. The legs are solved with the standing ones (anim/jedi-feet.js), once the cut has turned the body. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player } from '../../state.js';
import { strikeAt } from '../../data/poses.js';
import { DIM } from '../model/rig.js';
import { CUT_FEET, driveSpan } from '../../data/cut-feet.js';
import { strideFoot } from './stride.js';
import { floorAt } from './gait.js';
import { turnOnBall, ease } from './jedi-feet.js';

const C = CUT_FEET.run, S = 1.18, BALL = 0.13, LEG = (DIM.thigh + DIM.shin) * 0.975 * S;
const _h = new THREE.Vector3(), _z = new THREE.Vector3(), _w = new THREE.Vector3(), _f = {}, _to = { x: 0, y: 0, z: 0, q: 0 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* The cut he is throwing on the run, or null: the way he goes, what is left before the blade lands (`left` s, `ground` m), and
   how much further the cut itself will still carry him (`x`, `z`). Once a frame. */
export function runningCut(dt){
  const p = player, W = p._cutRun || (p._cutRun = { sw: null, k: 0, dx: 0, dz: 1, left: 0, then: 0, ground: 0, x: 0, z: 0 }), sw = p.atkT > 0 && p.grounded && !p.flip ? p.swing : null;
  if (!sw || !(dt > 0) || !sw.anim && (!W.sw || sw.t > 0.06)){ W.sw = null; return null; }
  if (!sw.anim){ W.left = W.then = W.ground = W.x = W.z = 0; return W; }   // (the first frame of a cut linked onto another, before its clock is laid out: he runs on)
  const k = sw.t / sw.dur, at = strikeAt(sw), T = sw.travel, own = Math.hypot(p.moveVel.x, p.moveVel.z), [a, b] = driveSpan(sw, at);
  if (own > 0.5){ W.dx = p.moveVel.x / own; W.dz = p.moveVel.z / own; }
  const runs = !sw.recoil && !(W.sw === sw && k === W.k);   // (drawn and held, or struck and held on it, he only runs)
  W.left = runs && k < at ? (at - k) * sw.dur : 0; W.then = runs && k >= at && k < C.second ? (C.second - k) * sw.dur : 0;
  W.ground = W.left * own + (T ? Math.hypot(T.x, T.z) * Math.max(0, (T.rail ? 1 : ease((at - a) / (b - a))) - T.done) : 0);
  W.x = T && !sw.recoil ? T.x * (1 - T.done) : 0; W.z = T && !sw.recoil ? T.z * (1 - T.done) : 0;
  W.sw = sw; W.k = k; return W;
}
/* How far the stride's clock goes on this frame, in cycles: a foot comes down at every half of one. The step that lands with
   the blade is the next one or the one after, whichever is most like a run over the ground there is; it is chosen once */
export function strideOn(g, W, speed, dt){
  if (!(W.left > 0)){
    if (g.cutOf !== W.sw) g.mark = null;
    const on = speed * dt / (2 * g.step), to = 0.5 - g.cyc % 0.5; return g.mark != null && g.cyc < g.mark + 0.499 && W.then > 0 && speed > 1 ? Math.max(on, Math.min(C.next * dt, to * Math.min(1, dt / W.then))) : on;
  }
  if (g.cutOf !== W.sw || g.mark == null){
    g.cutOf = W.sw; const next = 0.5 - g.cyc % 0.5, n = Math.max(0.05, W.ground / (2 * g.step)), odd = d => Math.abs(Math.log(Math.max(0.02, d) / n));
    let d = next; for (const more of [next + 0.5, next + 1]) if (more < W.left * C.quick && odd(more) < odd(d)) d = more;
    g.mark = g.cyc + d;
  }
  return Math.max(0, g.mark - g.cyc) * Math.min(1, dt / W.left);
}

/* where a foot is in its stride, over the ground under his hips: `p` of its own cycle (0 = coming down) */
function path(g, i, p, W, yaw, out){
  const st = strideFoot(g.mc, i, p, 2 * g.step / S, _f), side = (i ? -1 : 1) * (DIM.hipX - Math.abs(st.x)) * S;
  out.x = _h.x + W.dx * st.s * S + Math.cos(yaw) * side; out.z = _h.z + W.dz * st.s * S - Math.sin(yaw) * side; out.y = Math.max(0, st.h) * S * (p >= g.dutyF[i] ? 1 + (C.low - 1) * ease((p - g.dutyF[i]) / 0.12) : 1); out.q = st.toe;
  return out;
}
export function cutStride(F, R, dt, vis, W){
  const g = player._gait, first = !F.run; F.run = W; F.plan = F.cut = null;
  R.hips.updateWorldMatrix(true, false); _h.setFromMatrixPosition(R.hips.matrixWorld); _z.setFromMatrixColumn(R.hips.matrixWorld, 2);
  const yaw = Math.atan2(_z.x, _z.z), way = Math.atan2(W.dx, W.dz), on = wrap(way - yaw), points = yaw + (Math.cos(on) > -0.2 ? clamp(on, -C.toe, C.toe) : clamp(wrap(on + Math.PI), -C.toe, C.toe));
  F.feet.forEach((f, i) => {
    const p = (g.cyc + i * 0.5) % 1, D = g.dutyF[i], floor = floorAt(f.at.x, f.at.z, i);
    if (first){ f.air = !!f.step || p >= D; if (f.air) off(f, g, i, Math.max(p, D), p, W, yaw); f.late = f.air && p > C.late; f.step = null; f.ball = 0; }
    const down = f.air && p < D && f.was >= D;   // (he sets it down: here it stays)
    // off the floor once no leg reaches it, or at the end of its step if the other one is down by then
    const left = -((f.at.x - _h.x) * W.dx + (f.at.z - _h.z) * W.dz);
    if (!f.air && (Math.hypot(f.at.x - _h.x, f.at.z - _h.z) > C.behind || p >= D && !F.feet[1 - i].air)) off(f, g, i, D, p, W, yaw);
    f.was = p;
    if (!f.air){   // (the heel comes up as he leaves the foot behind)
      const toe = strideFoot(g.mc, i, Math.min(p, D * 0.999), 2 * g.step / S, _f).toe, q = Math.max(toe > 0 ? toe * clamp((left - 0.15) / 0.5, 0, 1) : toe, f.need || 0);
      f.at.y += (floor - f.at.y) * Math.min(1, dt * 30); f.q += (q - f.q) * Math.min(1, dt * 30); return;
    }
    // through the air on the stride's own path, from wherever it left the floor
    const u = down ? 1 : clamp((p - f.p0) / Math.max(0.02, 1 - f.p0), 0, 1); f.fade = Math.min(1, f.fade + dt / C.ease); const e = 1 - ease(Math.max(u * 1.15, f.fade));
    path(g, i, down ? 0 : f.from + (1 - f.from) * u, W, yaw, _to);
    // (it is put down for where the cut is still taking him, as far ahead as his leg goes)
    const far = ease(u * 1.1), tx = _to.x + W.x * far - _h.x, tz = _to.z + W.z * far - _h.z, high = _h.y - 0.06 * S - floor - _to.y, most = Math.sqrt(Math.max(0.05, LEG * LEG - high * high)), d = Math.hypot(tx, tz);
    if (W.x || W.z){ const k = Math.min(1, Math.max(most, Math.hypot(_to.x - _h.x, _to.z - _h.z)) / Math.max(1e-3, d)); _to.x = _h.x + tx * k; _to.z = _h.z + tz * k; }
    f.q = _to.q + (f.q0 - _to.q) * (1 - ease(Math.max(u * 4, f.fade))); f.yaw = f.yaw0 + wrap(points - f.yaw0) * ease(u * 1.4);
    const c = Math.cos(yaw - f.hy), s = Math.sin(yaw - f.hy), ox = f.ox * c + f.oz * s, oz = f.oz * c - f.ox * s, up = f.q > 0 ? BALL * S * Math.sin(f.q) : 0, k = f.q > 0 ? BALL * S * (1 - Math.cos(f.q)) : 0;
    _w.copy(f.at); f.at.set(_to.x + ox * e - Math.sin(f.yaw) * k, 0, _to.z + oz * e - Math.cos(f.yaw) * k); f.at.y = floorAt(f.at.x, f.at.z, i) + (down ? 0 : Math.max(0, _to.y + f.oy * e - up));
    // (out of a step or a dash it was all but down already: it comes down there, not in two frames where the stride would have had it)
    if (f.late){ const x = f.at.x - _w.x, z = f.at.z - _w.z, k = C.put * dt / Math.max(1e-6, Math.hypot(x, z)); if (k < 1){ f.at.x = _w.x + x * k; f.at.z = _w.z + z * k; } }
    if (down) f.air = f.late = false;
  });
  F.want = F.feet.map(f => f.at); F.yaws = F.feet.map(f => f.yaw); F.face = player.faceYaw;
}
// a foot leaves the floor: `from` is where in the stride's path it is, `p` where the clock is
function off(f, g, i, from, p, W, yaw){
  path(g, i, from, W, yaw, _to);
  const q = Math.max(0, f.q), up = BALL * S * Math.sin(q), k = BALL * S * (1 - Math.cos(q));
  f.air = true; f.fade = 0; f.p0 = p; f.from = from; f.q0 = f.q; f.yaw0 = f.yaw; f.hy = yaw;
  f.ox = f.at.x + Math.sin(f.yaw) * k - _to.x; f.oz = f.at.z + Math.cos(f.yaw) * k - _to.z; f.oy = f.at.y - floorAt(f.at.x, f.at.z, i) + up - _to.y;
}
/* the body turned over a planted foot: past what a hip gives, it turns on its ball with him */
export function turnUnder(F, R){
  R.hips.updateWorldMatrix(true, false); _z.setFromMatrixColumn(R.hips.matrixWorld, 2); const yaw = Math.atan2(_z.x, _z.z);
  for (const f of F.feet) if (!f.air){ const by = wrap(yaw - f.yaw); if (Math.abs(by) > C.twist) turnOnBall(f, by - Math.sign(by) * C.twist); }
}
