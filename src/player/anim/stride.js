// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HEROES' STRIDE: walk, run and sprint built from the key poses in data/strides.js. This works out, for a speed and a
// moment of the cycle, where each foot is, how it is angled, and what the pelvis, chest and arms are doing; anim/gait.js
// plants the feet on it (locked to the floor while they bear weight) and animation.js moves the body. The foes keep the
// captured stride (anim/mocap.js): the interface is the same, so either can drive a gait.
//
// The foot's path: on the ground it runs straight back under the body at the body's own speed, rolling up onto its toes;
// through the air it follows the leg's key poses, joined by a smooth curve that leaves and meets the ground at exactly the
// ground's speed, so no step skids in or snaps off.

import { DIM } from '../model/rig.js';
import { STRIDES, STRIDE_FEEL } from '../../data/strides.js';
import { RUNNER } from '../../data/runner.js';

const SCALE = 1.18, TAU = Math.PI * 2, DEG = Math.PI / 180;
const LEG = DIM.thigh + DIM.shin;
const N = 96;                                // samples of each table
const BALL = 0.115, SOLE = 0.1;              // the ball of the foot ahead of the ankle, and the ankle over it (rig units): what a planted foot rolls up on
const TIP = 0.065, OVER = 65 * DEG;          // ...and in a run on over the toes: how far they are ahead of the ball, and the heel's angle when he is right up on them
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* a smooth curve through [x, y] points with the slope given at each end (a clamped cubic spline) */
function spline(P, m0, m1){
  const n = P.length - 1, a = [], b = [], c = [], d = [], h = [];
  for (let i = 0; i < n; i++) h[i] = P[i + 1][0] - P[i][0];
  // for the slopes at the points: h[i] m[i-1] + 2(h[i-1]+h[i]) m[i] + h[i-1] m[i+1] = 3(...)
  const m = new Array(n + 1); m[0] = m0; m[n] = m1;
  for (let i = 1; i < n; i++){ a[i] = h[i]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i - 1];
    d[i] = 3 * (h[i] * (P[i][1] - P[i - 1][1]) / h[i - 1] + h[i - 1] * (P[i + 1][1] - P[i][1]) / h[i]); }
  if (n > 1){
    d[1] -= a[1] * m0; d[n - 1] -= c[n - 1] * m1;
    for (let i = 2; i < n; i++){ const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
    m[n - 1] = d[n - 1] / b[n - 1];
    for (let i = n - 2; i > 0; i--) m[i] = (d[i] - c[i] * m[i + 1]) / b[i];
  }
  return x => { let i = 0; while (i < n - 1 && x > P[i + 1][0]) i++;
    const t = (x - P[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2*t3 - 3*t2 + 1) * P[i][1] + (t3 - 2*t2 + t) * h[i] * m[i] + (-2*t3 + 3*t2) * P[i + 1][1] + (t3 - t2) * h[i] * m[i + 1]; };
}

/* one stride's tables over a foot's own cycle: s forward of the hip, h up from the floor, roll (how far the ankle has come
   forward over the planted foot since it touched down), toe (+ = toes down) */
function build(S){
  const D = S.duty, sweep = S.stride * D / SCALE, front = sweep * S.ahead, back = front - sweep;
  const hipAt = p => S.hip * LEG - S.bob * Math.cos(TAU * 2 * (p - D / 2));   // the hips over the standing ankle
  const push = S.push * DEG, strike = S.strike * DEG;
  // the heel coming up: how far forward and up that takes the ankle, turning over the ball of the foot (a walk) or rolling on over the toes (a run)
  const tip = S.run ? TIP / OVER : 0, up = th => { const c = Math.cos(th), s = Math.sin(th); return th > 0 ? [(BALL * (1 - c) + SOLE * s) + tip * (th - s), BALL * s - SOLE * (1 - c) + tip * (1 - c)] : [0, 0]; };
  // coming down on the heel he rolls straight onto the flat of the foot; on the ball of it, the heel is let down after, which takes the jolt out of the knee
  const give = strike > 0 ? S.heel : 0.16, land = u => u >= give ? 0 : strike > 0 ? strike * (1 - u / give) ** 2 : strike * (1 - ease(u / give));
  const quick = S.run ? 1.4 : 1.7, toeDown = u => land(u) + (u > S.heel ? push * Math.pow((u - S.heel) / (1 - S.heel), quick) : 0);
  const [off, offH] = up(push), [on, onH] = up(strike), slope = quick * push / (1 - S.heel) / D;   // toe speed at toe-off, per cycle
  const offV = [BALL * Math.sin(push) + SOLE * Math.cos(push) + tip * (1 - Math.cos(push)), BALL * Math.cos(push) - SOLE * Math.sin(push) + tip * Math.sin(push)].map(v => v * slope);
  // the swing's keys: from the leg's angles to where they put the ankle
  const A = DIM.thigh, B = DIM.shin, air = 1 - D, v = -S.stride / SCALE;   // the ground's speed under him, per cycle
  // (keys made for a runner who carries his hips higher: `keyed`. Lower down, the leg reaching for the ground stays bent by as much more as it will be on landing)
  const bent = y => 2 * Math.acos(clamp(Math.hypot(front, y) / (A + B), 0, 0.998)), more = S.keyed ? bent(hipAt(1)) - bent(hipAt(1) + (S.keyed - S.hip) * LEG) : 0;
  const K = S.swing.map(([u, th, kn]) => {
    const w = more * ease((u - 0.55) / 0.4), p = D + u * air, t = th * DEG + w / 2, k = kn * DEG + w;
    return { p, s: A * Math.sin(t) + B * Math.sin(t - k), h: hipAt(p) - A * Math.cos(t) - B * Math.cos(t - k) };
  });
  const s = spline([[D, back + off], ...K.map(k => [k.p, k.s]), [1, front + on]], v * 0.62 + offV[0], v);   // (the foot is already coming away as the toes leave)
  const h = spline([[D, offH], ...K.map(k => [k.p, Math.max(0.02, k.h)]), [1, onH]], offV[1], -0.35 - (strike > 0 ? 2 * BALL * strike / give / D : 0));
  // the foot hangs off the shin through the air: its angle at the ankle is what is keyed, from the push to the strike
  const shin = p => { const f = s(p), y = hipAt(p) - Math.max(0, h(p)), d = clamp(Math.hypot(f, y), 0.2, (A + B) * 0.998);
    return Math.PI - Math.acos((A*A + B*B - d*d) / (2*A*B)) - Math.atan2(f, y) - Math.acos((A*A + d*d - B*B) / (2*A*d)); };
  const ank = spline([[D, push - shin(D)], ...S.swing.map(([u, , , a]) => [D + u * air, a * DEG]), [1, strike - shin(1)]], 0, 0);
  const T = { s: new Float32Array(N + 1), h: new Float32Array(N + 1), toe: new Float32Array(N + 1), roll: new Float32Array(N + 1) };
  // (the tables run stance 0..duty over the first share of the samples and the swing over the rest, so neither blurs the other)
  T.nD = Math.round(N * D); T.s0 = back + off;
  for (let i = 0; i <= N; i++){
    if (i <= T.nD){ const u = i / T.nD, th = toeDown(u), [f, y] = up(th); T.s[i] = front + on - sweep * u; T.h[i] = y; T.roll[i] = f - on; T.toe[i] = th; }
    else { const p = D + (i - T.nD) / (N - T.nD) * air; T.s[i] = s(p); T.h[i] = Math.max(0, h(p)); T.toe[i] = shin(p) + ank(p); }
  }
  return { ...S, sweep, T, off };
}
const SETS = {};
for (const hero in STRIDES) SETS[hero] = { walk: STRIDES[hero].walk.map(build), go: STRIDES[hero].go.map(build) };

// a table at a foot's phase p, whose stance takes `D` of the cycle just now
function at(T, key, p, D){
  const x = p < D ? p / D * T.nD : T.nD + (p - D) / (1 - D) * (N - T.nD), i = Math.min(N - 1, Math.floor(x)), t = x - i, a = T[key];
  // (the last sample of the stance and the first of the swing are one moment, told two ways: on the ground the ankle is where
  // it stood plus its `roll` over the ball of the foot, in the air it is simply where it is)
  const from = i === T.nD && key === 's' && p >= D ? T.s0 : a[i];
  return from + (a[i + 1] - from) * t;
}

/* The stride at a speed (m/s): which of the hero's strides, how much of each, and the length and ground time that come of it.
   Slower than the first he shortens and slows his steps; faster than the last he mostly quickens them. */
export function strideAt(hero, speed, walk){
  const C = (SETS[hero] || SETS.jedi)[walk ? 'walk' : 'go'], last = C[C.length - 1];
  let i = 0; while (i < C.length - 2 && speed > C[i + 1].speed) i++;
  const a = C[i], b = C[i + 1], t = clamp((speed - a.speed) / (b.speed - a.speed), 0, 1), mix = k => lerp(a[k], b[k], t);
  let stride = mix('stride'), duty = mix('duty');
  if (speed > last.speed){ const k = speed / last.speed; stride *= Math.pow(k, 0.3); duty *= Math.pow(k, -0.7); }
  else if (speed < a.speed) stride *= Math.pow(Math.max(speed, 0.3) / a.speed, 0.55);
  return { a, b, t, stride, sweep: mix('sweep'), hipH: mix('hip'), duty: [duty, duty], hero: true };
}

/* One foot at its own phase p (0 = coming down): `s` ahead of the hip and `h` over the floor (rig units), `x` in toward the
   middle, `roll` forward over the ball of the planted foot, `toe` down (rad). `strideRig` is the stride really being taken. */
export function strideFoot(m, i, p, strideRig, out = {}){
  const D = m.duty[i], { a, b, t } = m, k = strideRig * D / m.sweep;
  const v = key => lerp(at(a.T, key, p, D), at(b.T, key, p, D), t);
  const swing = p >= D;
  out.s = v('s') * k; out.h = v('h') * (swing ? 1 + (clamp(0.35 + 0.65 * k, 0.4, 1.15) - 1) * Math.sin(Math.PI * (p - D) / (1 - D)) : 1); out.toe = v('toe'); out.roll = swing ? 0 : v('roll'); out.off = lerp(a.off, b.off, t);
  out.x = (i === 0 ? 1 : -1) * lerp(a.narrow, b.narrow, t);
  return out;
}

/* A RUNNER'S WAVES (data/runner.js) at p of the cycle, -1..1. They were recorded with the arm furthest forward at ARM and the
   foot down for CONTACT of the cycle; a stride with its own arm timing or a shorter contact slides them to fit. */
const ARM = 0.78, CONTACT = 0.365;
function wave(H, p){ let v = 0; for (let i = 0; i < H.length; i += 2){ const a = TAU * (i / 2 + 1) * p; v += H[i] * Math.cos(a) + (H[i + 1] || 0) * Math.sin(a); } return v; }
// how much of this stride is a run, and when in it the right arm is furthest forward
const runs = m => lerp(m.a.run || 0, m.b.run || 0, m.t);
function armsAt({ a, b, t }){ const d = b.arms.at - a.arms.at; return a.arms.at + (d > 0.5 ? d - 1 : d < -0.5 ? d + 1 : d) * t; }

/* How far forward the right arm is at cycle phase p, -1..1 (the left arm's is this half a cycle later): a pendulum in a walk,
   a runner's own rhythm in a run. The saber arm keeps time by it too (anim/runs.js). */
export function strideArm(m, p){
  const at = armsAt(m), r = runs(m), ph = TAU * (p - at), walk = r < 1 ? Math.cos(ph) + 0.12 * Math.cos(2 * ph) - 0.06 : 0;
  return r > 0 ? lerp(walk, wave(RUNNER.arm.swing, p - at + ARM), r) : walk;
}

/* The body at cycle phase p (0 = the left foot coming down). Pelvis offsets in rig units, angles in rad: yaw + = left side
   forward, roll + = left side up, pitch + = tipped forward. The chest's yaw and roll are its own, not on top of the pelvis';
   `nod` is how far the trunk folds over the hips on top of the lean. Each arm has how far forward it is (`pump`, -1..1), how
   closed its elbow is (`fold`, -1..1) and how far the elbow is out from his side (`out`, -1..1), the left's under `...L`. */
export function strideBody(m, p, out = {}){
  const { a, b, t } = m, D = m.duty[0], r = runs(m), P = k => lerp(a.pelvis[k], b.pelvis[k], t), C = k => lerp(a.chest[k] || 0, b.chest[k] || 0, t), W = k => lerp(a.arms[k] || 0, b.arms[k] || 0, t);
  const mid = TAU * (p - D / 2), stand = Math.cos(mid);   // +1 over the left foot, -1 over the right
  out.y = -lerp(a.bob, b.bob, t) * Math.cos(2 * mid);
  // the walk: the hips turn with the leading leg, plain and even
  let yaw = 0, roll = 0, sway = 0, surge = 0, tip = 0, cyaw = 0, nod = 0;
  if (r < 1){ yaw = Math.cos(TAU * (p + 0.07)); roll = sway = stand; surge = Math.sin(2 * mid); tip = Math.cos(2 * mid); cyaw = -Math.cos(TAU * (p - armsAt(m)) + 0.12); }
  // the run: as real runners do it
  if (r > 0){
    const H = RUNNER.hips, T = RUNNER.chest, late = (CONTACT - D) / 2, arms = p - armsAt(m) + ARM, on = (was, H, q) => lerp(was, wave(H, q), r);
    yaw = on(yaw, H.yaw, p); roll = on(roll, H.roll, p); sway = on(sway, H.sway, p); surge = on(surge, H.surge, p); tip = on(tip, H.tip, p + late); cyaw = on(cyaw, T.yaw, arms); nod = on(nod, T.nod, p + late);
  }
  out.sway = -P('sway') * sway; out.surge = lerp(0.012, 0.018, r) * surge;
  out.yaw = P('yaw') * yaw; out.roll = P('roll') * roll; out.pitch = P('tip') + 0.025 * tip;
  out.cyaw = C('yaw') * cyaw; out.croll = -C('roll') * roll; out.nod = C('nod') * nod - C('tall'); out.lean = C('lean');
  out.run = r; out.pump = strideArm(m, p); out.pumpL = strideArm(m, p + 0.5);
  const q = p - armsAt(m) + ARM, F = RUNNER.arm;
  out.fold = r > 0 ? r * wave(F.fold, q) : 0; out.foldL = r > 0 ? r * wave(F.fold, q + 0.5) : 0; out.out = r > 0 ? r * wave(F.out, q) : 0; out.outL = r > 0 ? r * wave(F.out, q + 0.5) : 0;
  out.swing = W('pump'); out.rest = W('rest'); out.bend = W('bend'); out.close = W('close');
  return out;
}

/* ---------------- the weight in a start, a stop, a turn ---------------- */
/* Kept on the hero (player._weight), so a stand-in or an ally the game plays has its own. `v` is the steering velocity
   (world, m/s), `on` whether his feet have the ground to push on. Gives, in the world: brake 0..1 and the way he was going,
   start 0..1, and the pull of a turn across him (m/s²). */
export function stepWeight(p, dt, vx, vz, on){
  const W = p._weight || (p._weight = { fx: 0, fz: 0, b: 0, bw: 0, s: 0, sw: 0, dx: 0, dz: 1, ax: 0, az: 0, px: vx, pz: vz, hips: 0, rev: 0, hold: 0, lead: -1 });   // (lead: the foot that catches him in a stop, anim/footing.js)
  if (!(dt > 0)) return W;
  const F = STRIDE_FEEL, B = F.brake, S = F.start;
  // a memory of the speed he had, a tenth of a second long: what he sheds or gains is measured against it, however few
  // frames he really takes over it
  const k = 1 - Math.exp(-dt * 11), was = Math.hypot(W.fx, W.fz), now = Math.hypot(vx, vz);
  const along = was > 0.1 ? (vx * W.fx + vz * W.fz) / was : now, shed = was - along, gain = now - was;
  if (on && shed > B.from && now < was){ const w = clamp((shed - B.from * 0.5) / (B.full - B.from * 0.5), 0, 1); if (w > W.bw){ if (W.b < 0.05) W.lead = -1; W.bw = w; W.dx = W.fx / was; W.dz = W.fz / was; } W.hold = B.hold; }
  else if (now > 2.5) W.bw = Math.max(0, W.bw - dt * 14);
  else if (W.hold <= 0) W.bw = Math.max(0, W.bw - dt * B.ease);
  if (on && gain > S.from){ W.sw = Math.max(W.sw, clamp((gain - S.from * 0.5) / (S.full - S.from * 0.5), 0, 1)); }
  else W.sw = Math.max(0, W.sw - dt * S.ease);
  if (!on){ W.bw = Math.max(0, W.bw - dt * 14); W.sw = Math.max(0, W.sw - dt * 14); }
  W.hold = Math.max(0, W.hold - dt);
  W.b += (W.bw - W.b) * (1 - Math.exp(-dt * (W.bw > W.b ? B.hit : 14))); W.s += (W.sw - W.s) * (1 - Math.exp(-dt * (W.sw > W.s ? S.hit : 12)));
  W.fx += (vx - W.fx) * k; W.fz += (vz - W.fz) * k;
  // the pull of a turn: only what bends his path, not what slows or speeds him
  const kb = 1 - Math.exp(-dt * F.bank.rate); let ax = (vx - W.px) / dt, az = (vz - W.pz) / dt;
  if (now > 1 && on){ const f = (ax * vx + az * vz) / (now * now); ax -= f * vx; az -= f * vz; const a = Math.hypot(ax, az); if (a > 45){ ax *= 45 / a; az *= 45 / a; } } else ax = az = 0;
  W.ax += (ax - W.ax) * kb; W.az += (az - W.az) * kb; W.px = vx; W.pz = vz;
  return W;
}

/* THE HIPS GOING SIDEWAYS: `fwd`, `right` is the way he is going in his own frame. Up to about a hundred degrees off
   his front the hips turn that way and he runs, the chest staying where it was; further round he turns them the other way
   and goes backwards. Eased, and slow to change its mind, so circling a target never flickers. Returns the hips' yaw (rad,
   + = his left side forward) and leaves how much of him is going backwards in W.rev. */
export function turnHips(W, dt, fwd, right, on){
  const H = STRIDE_FEEL.hips, a = Math.atan2(right, fwd), off = Math.abs(a);
  W.going = off > H.flip + (W.going < 0 ? -H.slack : H.slack) ? -1 : 1;
  const want = !on ? 0 : W.going > 0 ? clamp(a, -H.most, H.most) : clamp(a > 0 ? a - Math.PI : a + Math.PI, -H.back, H.back);
  const k = 1 - Math.exp(-(dt || 0) * H.rate);
  W.hips += (want - W.hips) * k;
  W.rev += ((on && W.going < 0 ? 1 : 0) - W.rev) * k;
  return W.hips;
}
