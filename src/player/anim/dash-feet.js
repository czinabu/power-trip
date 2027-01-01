// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BOOTS IN A STEP, A DASH OR A FLIP ALONG THE GROUND (the keyed moves of data/acrobatics.js, drawn by anim/acro.js).
   The keys say how the body goes; the game slides it over the floor as fast as it likes. Left at that, the boots slide with it.
   So here each boot has a life of its own, in the world: it PUSHES, staying where it stood while the heel rolls up and the leg
   goes long behind him; it is CARRIED, in the shape the move gives the leg or, in a step, low over the floor to where he is going;
   and it LANDS where he will be and stays there, or skids to a stop with him.

   Three kinds of move: a STEP (one foot reaches, the other drives and is drawn in after), a SPIN on his feet (round on the ball
   of one, the other carried round), and a LEAP (dashes, bounds, somersaults: off the floor, and down on one foot and then the other).

   All of it is the pose and nothing else, kept on `player` (so a hero the game plays has his own): `dashStart` when the move
   begins, `dashFeet` each frame once the body is posed, `dashOff` first thing in the next. When the move is over or cut short the
   feet are anim/jedi-feet.js's again, standing just as they were left; `player._dash.hit` tells fx/dash-fx.js what each boot just did. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { player, isGunner, shared } from '../../state.js';
import { CFG } from '../../data/config.js';
import { MOVE } from '../../data/movement.js';
import { DIM } from '../model/rig.js';
import { DASH_FEET as C } from '../../data/dash-feet.js';
import { takeFeet, solve, replant, turnOnBall, ankle, ease, footLies } from './jedi-feet.js';
import { floorAt, gaitPhase, legTo, ANK } from './gait.js';
import { restLocal } from './footing.js';
import { weightStart } from './dash-weight.js';
import { floorFx } from '../../fx/dash-fx.js';

const S = 1.18, UP = new THREE.Vector3(0, 1, 0);
const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _j = [new THREE.Vector3(), new THREE.Vector3()], _to = new THREE.Vector3(), _d = new THREE.Vector3(), _hip = new THREE.Vector3(), _spot = { at: null, yaw: 0 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------------- a move begins ---------------- */
/* `P` = what its keys say of the boots (anim/acro.js bootPlan) */
export function dashStart(R, fl, P){
  fl.flies = !player.grounded && !!fl.far;   // (a dash begun off the floor: it may come down in it)
  const feet = !player.grounded && !fl.evade && !fl.flies || isGunner() || !P ? null : takeFeet(R);
  player._dash = null; if (!feet) return;   // (`evade`: the flip out of a raised guard, which the game lifts off the floor itself)
  const g = player.group.position, vx = player.vel.x + player.moveVel.x, vz = player.vel.z + player.moveVel.z, sp = Math.hypot(vx, vz);
  const t0 = (fl.p0 || 0) * fl.dur;   // (one move taking the last one's turn on starts that far into it: anim/acro.js acroJoin)
  const D = { fl, R, P, t: t0, t0, far: !!(fl.far || fl.evade), flight: !!(fl.evade || fl.flies), x: g.x, z: g.z, vx, vz, dx: sp > 1 ? vx / sp : Math.sin(player.faceYaw), dz: sp > 1 ? vz / sp : Math.cos(player.faceYaw),
    kind: kindOf(fl, P),
    sink: 0, low: 0, giveT: 9, giveA: 0, over: false, hit: null, on: false, raise: 0, base: R.hips.matrixWorld.elements[13] - g.y, held: 0,
    fk: [0, 1].map(() => ({ hip: new THREE.Euler(), knee: 0, ank: new THREE.Euler(), hq: new THREE.Quaternion(), aq: new THREE.Quaternion(), at: new THREE.Vector3(), yaw: 0, q: 0 })) };
  D.F = { jedi: true, feet, last: 0, sink: 0, idle: 0, spun: 0, want: null, dash: (r, vis) => legs(D, r, vis) };
  D.a = feet.map(f => ({ air: !!f.air, n: 0, steps: [], from: f.at.clone(), yaw0: f.yaw, q0: f.q, t0, with: !!f.air, v: f.v || new THREE.Vector3(f.air ? vx : 0, 0, f.air ? vz : 0), drop: 0, o: new THREE.Vector3(), ov: new THREE.Vector3(), leave: 0, la: -1, aq: f.aq || new THREE.Quaternion(), aq0: new THREE.Quaternion(), had: !!f.aq, shown: false, spot: new THREE.Vector3(), k: 0, out: false, w: 1, land: 0, slide: false, down: -9 }));
  D.step = feet.map(() => ({ from: new THREE.Vector3(), v: new THREE.Vector3(), yaw0: 0, q0: 0, t: 0, u: 0, lift: 0.02, dur: 0.1 }));
  player._dash = D;
  weightStart(fl); D.bx = player._dashW.lx; D.bz = player._dashW.lz; D.sx = D.sz = 0;
}

const kindOf = (fl, P) => fl.far || fl.evade || P.lift > 0.1 || P.tumble ? 'leap' : Math.abs(P.spin) > 0.8 ? 'spin' : 'step';

/* Out of a run he is on one foot, and it is the one that pushes: the leg already coming through is the one to lead with, or to turn
   on. True when the move is written the other way about (a sideways one that doesn't turn has its legs from the side) */
export function wrongFoot(R, fl, P){
  const GS = player._gait; if (!player.grounded || isGunner() || !(GS && GS.w > 0.5)) return false;
  const vx = player.vel.x + player.moveVel.x, vz = player.vel.z + player.moveVel.z, sp = Math.hypot(vx, vz); if (sp < 1) return false;
  if (kindOf(fl, P) === 'spin') return P.post === pushing(takeFeet(R), vx, vz);
  if (Math.abs(P.spin) > 0.3) return false;
  const face = fl.face !== undefined ? fl.face : player.faceYaw, c = Math.cos(face), s = Math.sin(face), fwd = (vx * s + vz * c) / sp, right = (vx * c - vz * s) / sp;
  if (Math.abs(fwd) < 0.8) return false;
  const on = P.mid.map(([x, z]) => x * right + z * fwd); if (Math.abs(on[0] - on[1]) < 0.15) return false;
  return (on[0] > on[1] ? 0 : 1) === pushing(takeFeet(R), vx, vz);
}
// the foot that has the floor; with both on it the one behind, with neither the lower one, or the one ahead: that is the next to come down
const pushing = (F, vx, vz) => {
  if (F[0].air !== F[1].air) return F[0].air ? 1 : 0;
  const up = !!F[0].air; if (up && Math.abs(F[0].at.y - F[1].at.y) > 0.1) return F[0].at.y < F[1].at.y ? 0 : 1;
  return F[0].at.x * vx + F[0].at.z * vz < F[1].at.x * vx + F[1].at.z * vz === up ? 1 : 0;
};

/* first thing in the next frame: the legs, the hips and the body as the pose left them (while the move goes on; after it, they stay as they were shown) */
export function dashOff(R, vis){
  const D = player._dash; if (!D || !D.on || D.R !== R) return;
  D.on = false;
  vis.position.y -= D.raise; D.raise = 0;
  if (player.flip !== D.fl){ if (!D.over) D.over = true; return; }
  [R.legL, R.legR].forEach((leg, i) => { const k = D.fk[i]; leg.hip.rotation.copy(k.hip); leg.knee.rotation.x = k.knee; leg.ank.rotation.copy(k.ank); });
}

/* ---------------- where the feet belong ---------------- */
/* the stance's own place for a foot with him standing at (x, z) and facing `face`: anim/jedi-feet.js puts them in the same spots */
function stanceAt(i, x, z, face, POSE, vis, out){
  const lead = Math.abs(POSE.lead || 0), h = (POSE.lead < 0) === !i ? lead : -lead;
  restLocal(h, 0, (i ? 1 : -1) * (POSE.splay || 0), i ? 1 : -1, out);
  _M.compose(_v.set(x, player.group.position.y, z), _q.setFromAxisAngle(UP, face), vis.scale);
  return out.applyMatrix4(_M);
}
const toeOut = (i, POSE, vis) => { const o = (POSE.back || 0) * (POSE.lead < 0 ? -1 : 1); return (i ? o > 0 : o < 0) ? o * (vis.scale.x < 0 ? -1 : 1) : 0; };

// where the body will be `s` seconds from now, and where it comes to rest: the speed of a step and of a dash dies away as player/locomotion.js velDrag has it
function ahead(D, s, out){
  const o = player.mantle; if (o && D.flight){ const u = Math.min(1, (o.t + s) / o.dur); return out.set(o.x0 + (o.x1 - o.x0) * u, player.group.position.y, o.z0 + (o.z1 - o.z0) * u); }   // (over a foe's head: the way is worked out)
  const left = D.far ? Math.max(0, D.fl.dur - D.fl.t) : 0, k = D.far ? 2.6 : 9, a = Math.min(s, left);
  let m = left > 0 ? (1 - Math.exp(-k * a)) / k : 0; if (s > a) m += Math.exp(-k * a) * (1 - Math.exp(-9 * (s - a))) / 9;
  return out.set(D.x + D.vx * m, player.group.position.y, D.z + D.vz * m);
}

/* ---------------- what each foot does ---------------- */
function plan(D, POSE, vis, face){
  const T = D.fl.dur, P = D.P, a = D.a, st = C.step;
  // which foot goes first: the one whose place in the stance is furthest along the way he is going
  const along = i => { stanceAt(i, 0, 0, face, POSE, vis, _a); return _a.x * D.dx + _a.z * D.dz; };
  if (D.kind === 'step'){
    const F = D.F.feet, up = F.map(over), near = Math.abs(along(0) - along(1)) < 0.75; let L = along(0) > along(1) ? 0 : 1;
    if (near && F[0].air !== F[1].air) L = F[0].air ? 0 : 1; else if ((near || up[1 - L] > C.stamp.from) && up[L] < up[1 - L] - 0.05) L = 1 - L;   // (one already off the floor goes first, or the one further off it)
    D.lead = L;
    a[L].steps = [{ off: 0, land: st.lead[1] * T, to: 'stance', lift: st.lift, lead: true }];
    a[1 - L].steps = [{ off: st.lead[1] * T, land: Math.min(st.lead[1] * T + st.trail, 0.94 * T), to: 'stance', lift: st.liftTrail }];
  } else if (D.kind === 'spin'){
    const A = C.spin, L = D.lead = P.post;
    a[L].steps = [{ off: 0, land: A.post * T, to: 'post', lift: st.lift }, { off: A.land * T, land: A.land * T + A.gather, to: 'stance', lift: 0.05 }];
    a[1 - L].steps = [{ off: A.post * T, land: A.land * T, to: 'stance', keyed: true }];
  } else {
    // down first: the boot the keys bring down first, or the one they have further ahead
    const c = Math.cos(face), sn = Math.sin(face), on = P.at.map(([x, z]) => (x * c + z * sn) * D.dx + (z * c - x * sn) * D.dz);
    const A = C.leap, d = P.down.map(u => u > 0 ? u : A.lead), L = D.lead = Math.abs(d[0] - d[1]) > 0.02 ? (d[0] < d[1] ? 0 : 1) : on[0] > on[1] ? 0 : 1;
    const t1 = d[L] * T, t2 = Math.max(d[1 - L] * T, t1 + A.trail);
    const off = i => D.flight ? 0.12 : P.up[i] < 1 ? P.up[i] * T : i === L ? 0 : 0.16 * T;   // (lifted off the floor: they leave it once the legs are long)
    a[L].steps = [{ off: off(L), land: t1, to: 'land', keyed: true, first: true }];
    a[1 - L].steps = [{ off: off(1 - L), land: t2, keys: t2, to: 'land', keyed: true }];
  }
  for (const [i, f] of D.F.feet.entries()) if (f.air){
    const A = D.a[i]; A.cur = A.steps[0]; if (!A.cur.keyed) A.t0 = D.t0 - 0.03;
    // out of a stride, with neither boot on the floor or the wrong one: the one he pushes with goes down on it, right where it is
    if (!D.flight && i !== D.lead && over(f, i) < C.stamp.from){ A.drop = over(f, i); A.air = f.air = false; A.cur = null; A.with = false; A.v.set(0, 0, 0); }
  }
}
const over = (f, i) => f.air ? Math.max(0, f.at.y - floorAt(f.at.x, f.at.z, i)) : 0;   // (how far off the floor a boot is)

/* how long until he is down, off the ground: up with the game's gravity and down with its quicker one (player/locomotion.js) */
function fallTime(){
  if (player.mantle) return Math.max(0, player.mantle.dur - player.mantle.t);
  const g = player.group.position, up = CFG.player.gravity * (shared.gravMul ?? 1), dn = up * MOVE.fallGravity, v = player.vy, h = Math.max(0, g.y - (player.groundY || 0));
  if (player.grounded || !(up > 0)) return 0;
  return v > 0 ? v / up + Math.sqrt(2 * (h + v * v / (2 * up)) / dn) : (v + Math.sqrt(v * v + 2 * dn * h)) / dn;
}

/* how far short a leg is (m the hips would have to come down) of a boot at `f` with its heel rolled up by q */
function short(J, f, q){
  ankle(f, q, _a); const d2 = (J.x - _a.x) ** 2 + (J.z - _a.z) ** 2, L2 = C.long * C.long;
  return d2 > L2 * 0.98 ? 9 : J.y - _a.y - Math.sqrt(L2 - d2);
}
// a foot asked further from the hip than the leg goes is drawn in along the line to it, softly
function drawIn(J, f){
  ankle(f, f.q, _a); _d.copy(_a).sub(J); const l = _d.length(), from = C.long - 0.1; if (l <= from) return;
  const k = (from + 0.1 * (1 - Math.exp(-(l - from) / 0.1))) / l - 1; f.at.addScaledVector(_d, k);
}

// a boot that brakes him: no further along the floor from the hip joint at (x, z) than he can stand on it
function within(v, x, z, most = C.skid.most){ const a = v.x - x, b = v.z - z, k = most / Math.hypot(a, b); if (k < 1){ v.x = x + a * k; v.z = z + b * k; } }
// how low his hip joints may come (over the floor he is on), and how far off along it a boot can be with the joint J coming down for it as far as that
const least = D => D.P.hips || C.least, high = J => J.y - player.group.position.y;
const reachOf = (D, J) => 0.97 * Math.sqrt(C.long * C.long - (Math.max(least(D), high(J) - C.sink) - ANK * S) ** 2);
/* where this step of his comes down, and the way the foot points then */
function target(D, i, s, POSE, vis, face, go, out){
  const left = Math.max(0, s.land - D.t);
  if (s.to === 'post'){ ahead(D, left, _d); out.set(_d.x + D.dx * C.spin.ahead, 0, _d.z + D.dz * C.spin.ahead); s.yaw = null; }
  else if (s.first && D.P.low){   // up out of a roll: before him, where the keys tuck it, and he comes up over it
    ahead(D, left, _d); const [x, z] = D.P.at[i], c = Math.cos(face), n = Math.sin(face); out.set(_d.x + x * c + z * n, 0, _d.z + z * c - x * n); s.yaw = face;
  }
  else if (go && (s.to === 'land' || !s.lead)){   // running on: down ahead of him, and through under him
    ahead(D, left, _d); stanceAt(i, _d.x, _d.z, face, POSE, vis, out);
    const on = (out.x - _d.x) * D.dx + (out.z - _d.z) * D.dz, k = C.leap.ahead - on; out.x += D.dx * k; out.z += D.dz * k; s.yaw = face;
  } else if (s.to === 'land'){   // coming to a stop: braced ahead of him, to skid with him from there
    ahead(D, left, _d); stanceAt(i, _d.x + D.dx * C.skid.ahead, _d.z + D.dz * C.skid.ahead, face, POSE, vis, out); s.yaw = face + toeOut(i, POSE, vis);
    within(out, _j[i].x + _d.x - D.x, _j[i].z + _d.z - D.z);   // (a wide stance, and the brace on top of it)
  } else {
    ahead(D, 9, _d); stanceAt(i, _d.x, _d.z, face, POSE, vis, out); s.yaw = face + toeOut(i, POSE, vis);
    if (s.lead){ const J = _j[i]; ahead(D, left, _d); within(out, J.x + _d.x - D.x, J.z + _d.z - D.z, reachOf(D, J)); }
  }
  out.y = floorAt(out.x, out.z, i);
  return out;
}

const cubic = (p, v, p1, v1, T, s, k) => { const s2 = s * s, s3 = s2 * s;   // from p at v to p1 at v1 in T seconds: where at s of it, and how fast
  return k ? ((6 * s2 - 6 * s) * (p - p1) + (3 * s2 - 4 * s + 1) * T * v + (3 * s2 - 2 * s) * T * v1) / T : (2 * s3 - 3 * s2) * (p - p1) + p + (s3 - 2 * s2 + s) * T * v + (s3 - s2) * T * v1; };

function takeOff(D, i, s, dt){
  const f = D.F.feet[i], A = D.a[i];
  A.air = true; A.slide = false; A.cur = s; A.t0 = D.t - dt; A.from.copy(f.at); A.yaw0 = f.yaw; A.q0 = f.q; A.w = 1;
  const k = s.lead ? 1 : 0;   // (the leading one goes off with him: from there it only reaches out ahead)
  A.had = A.shown; A.v.set(D.vx * k, 4 * (s.lift || 0.1) / Math.max(0.06, s.land - A.t0), D.vz * k); A.need = 0; A.out = false; A.leave = 0;
  (D.hit || (D.hit = [])).push({ i, kind: 'push' });
}
function touchDown(D, i, s, at, go){
  const f = D.F.feet[i], A = D.a[i], v = Math.hypot(D.vx, D.vz);
  f.at.copy(at); if (s.yaw != null) f.yaw = s.yaw; f.q = A.q1 * 0.7;
  A.air = false; A.n++; A.w = 1; A.down = D.t; A.slide = s.to === 'land' && !go && v > C.skid.grip;
  if (s.lead || s.first || s.to === 'post'){ D.giveT = 0; D.giveA = D.flight ? 0 : C.land.give + C.land.per * v; }   // (down out of the air his knees take it already: animation.js landCurve)
  if (s.to === 'land' && go) A.steps.push({ off: D.t + 0.02, reach: true, land: D.t + C.leap.run * 2, to: 'land', lift: 0.16 });   // (over it and off again: the first stride of the run)
  (D.hit || (D.hit = [])).push({ i, kind: A.slide ? 'skid' : 'land', v });
}

// the key let go with a boot on its way out ahead of him: it isn't taken back, it comes down out there and he brakes on it
function comeDown(D, i, left, turning){
  const A = D.a[i], f = turning ? A.spot : D.F.feet[i].at, v = A.v, k = (turning ? 0 : Math.max(0, v.x * D.dx + v.z * D.dz) * left * 0.35) - (_to.x - f.x) * D.dx - (_to.z - f.z) * D.dz; if (k <= 0) return;
  _to.x += D.dx * k; _to.z += D.dz * k; ahead(D, left, _d); within(_to, _j[i].x + _d.x - D.x, _j[i].z + _d.z - D.z); _to.y = floorAt(_to.x, _to.z, i);
}
// ...and so it does when the move ends before it is down
function brakeOn(D, i){
  const A = D.a[i], f = D.F.feet[i], J = _j[i], o = f.step; if (!A.air || !o || Math.hypot(D.vx, D.vz) < C.skid.grip || (f.at.x - J.x) * D.dx + (f.at.z - J.z) * D.dz < C.skid.ahead) return;
  o.to = new THREE.Vector3().copy(f.at).addScaledVector(A.v, o.dur * 0.35); within(o.to, J.x + D.vx * o.dur, J.z + D.vz * o.dur); o.to.y = floorAt(o.to.x, o.to.z, i); A.slide = true;
}
// the move over and he runs on, with a boot still on its way down: how far it would have gone in the next frame, slowing for the floor (the stride takes it up from there: anim/inertia.js)
function onward(D, i, dt){
  const A = D.a[i], f = D.F.feet[i].at, o = new THREE.Vector3(); if (!A.air || !A.out || !(dt > 0)) return null;
  const T = Math.max(A.cur.land - D.t, dt), k = Math.min(1, dt / T);
  if (A.k > 0){ if (k < 1) return null; const e = ease(A.k), n = 1; return o.copy(A.spot).sub(D.fk[i].at).multiplyScalar(n - e).add(_v.set(D.mx * (1 - n), 0, D.mz * (1 - n))); }
  return o.set(cubic(f.x, A.v.x, A.spot.x, 0, T, k) - f.x, Math.max(cubic(f.y, A.v.y, A.spot.y, 0, T, k), Math.min(A.spot.y, f.y)) - f.y, cubic(f.z, A.v.z, A.spot.z, 0, T, k) - f.z);
}
// a boot in the shape the move gives it that would be through the floor: it skims over
function skim(f, A, i){
  const fy = floorAt(f.at.x, f.at.z, i) + 0.02; if (!player.grounded || f.at.y >= fy + C.leap.clear) return;
  A.w = Math.max(A.w, 1 - ease((f.at.y - fy) / C.leap.clear)); f.at.y = Math.max(f.at.y, fy);
}
function step(D, i, dt, ctx){
  const f = D.F.feet[i], A = D.a[i], J = _j[i], { go, POSE, vis, face } = ctx, K = D.fk[i];
  let s = A.steps[A.n];
  if (!A.air){
    if (A.slide){ f.at.x += D.mx; f.at.z += D.mz; within(f.at, J.x, J.z); f.at.y = floorAt(f.at.x, f.at.z, i); if (Math.hypot(D.vx, D.vz) < C.skid.grip) A.slide = false; }
    // out of the leg's reach, and he is going away from it (one still ahead of him he comes over)
    const on = (f.at.x - J.x) * D.dx + (f.at.z - J.z) * D.dz, far = short(J, f, C.heel) > (D.kind === 'step' && !A.n ? C.step.give : C.give) && on < 0.1;
    if (!s && far && !A.slide) A.steps.push(s = { off: D.t, land: D.t + 0.12, to: 'stance', lift: 0.05 });
    if (s && (far || !s.reach && D.t >= s.off && !(on > -C.leap.over && i !== D.lead && !A.n && D.kind === 'leap' && !D.flight))) takeOff(D, i, s, dt);   // (and the one he drives off with not before he is over it)
  }
  if (A.air){
    s = A.cur || (A.cur = s);
      const left = s.land - D.t, whole = Math.max(0.02, s.land - A.t0), u = clamp((D.t - A.t0) / whole, 0, 1), over = s.keyed && D.P.tumble && !D.P.low, come = s.come || (s.first && D.P.low ? C.leap.rollCome : over ? C.leap.turnCome : C.leap.come);
    A.wa = A.la = -1;
    if (s.keyed && !A.out && left > come){   // in the shape the move gives the leg
      if (!A.leave) A.fresh = true;
      if (!A.leave && dt > 0){   // (it stood still, or was swinging at a speed of its own, and he was off already: it trails him for a moment, and is drawn in after him no faster than a leg swings)
        A.o.copy(A.from).sub(K.at); A.o.x += D.sx; A.o.z += D.sz; A.ov.set(A.v.x - D.sx / dt, A.with ? A.v.y : 0, A.v.z - D.sz / dt);
        if (D.fl.flies){ A.o.set(0, 0, 0); A.ov.set(0, 0, 0); }   // (off no floor: his legs go with him, from the shape they were in)
        A.leave = clamp(A.o.length() / C.leap.pull, C.leap.leave, Math.max(C.leap.leave, Math.min(0.2, s.land - come - A.t0)));
      }
      const v = clamp((D.t - A.t0) / A.leave, 0, 1), e = ease(v);
      _to.copy(K.at).addScaledVector(A.o, 1 - e).addScaledVector(A.ov, A.leave * v * (1 - v) * (1 - v)); _to.y -= D.low * e;
      // (thrown back by the keys faster than he goes forward, a boot would fly the wrong way over the floor: it hangs where it is until he has passed it)
      const back = D.P.tumble || D.flight || Math.abs(D.P.spin) > 0.8 ? 0 : Math.max(0, (f.at.x - _to.x) * D.dx + (f.at.z - _to.z) * D.dz); _to.x += D.dx * back; _to.z += D.dz * back;
      A.v.copy(_to).sub(f.at).multiplyScalar(dt > 0 ? 1 / dt : 0); f.at.copy(_to);
      f.yaw = A.yaw0 + wrap(K.yaw - A.yaw0) * e; f.q = A.q0 + (K.q - A.q0) * e; A.w = Math.max(1 - ease((v - 0.35) / 0.65), Math.min(1, back / 0.1)); A.la = D.P.tumble || A.with && A.had ? e : -1;
      skim(f, A, i);
      A.q0c = f.q; A.u0 = u;
    } else {
      target(D, i, s, POSE, vis, face, go, _to); if (!go && D.kind === 'leap' && !D.flight && !(D.P.low && s.first)) comeDown(D, i, left, over && A.out);
      const T = Math.max(left + dt, dt, 1e-3), k = Math.min(1, dt / T), vy = -1.2 * (s.lift || 0.12) / whole;
      if (over && !A.out){ A.k = 0; A.spot.copy(_to); f.yaw = s.yaw; }
      A.out = true;
      if (s.yaw != null) f.yaw += wrap(s.yaw - f.yaw) * k; else f.yaw += wrap(hipsYaw(D.R) - f.yaw) * k;
      // heel first going forward, on the ball going back, flat to the side
      const on = D.dx * Math.sin(f.yaw) + D.dz * Math.cos(f.yaw), q1 = A.q1 = on > 0 ? -C.toes[0] * on : -C.toes[1] * on;
      if (over){   // turning over in the air: the leg comes round with him, and out of that it reaches for the spot
        A.k += (1 - A.k) * k; A.spot.lerp(_to, k); _a.copy(f.at); f.at.copy(K.at); f.at.y -= D.low; A.w = ease(A.k * 2); skim(f, A, i);
        f.at.lerp(A.spot, ease(A.k)); f.q = q1; if (dt > 0) A.v.copy(f.at).sub(_a).divideScalar(dt); A.wa = Math.min(A.w, ease((A.k - 0.35) / 0.65));   // (`wa`: the boot itself is the last to turn level)
      } else {
        A.spot.copy(_to); for (const c of ['x', 'z']){ const p = f.at[c], v = A.v[c]; f.at[c] = cubic(p, v, _to[c], 0, T, k); A.v[c] = cubic(p, v, _to[c], 0, T, k, 1); }
        const p = f.at.y, v = A.v.y; f.at.y = Math.max(cubic(p, v, _to.y, vy, T, k), Math.min(_to.y, p)); A.v.y = cubic(p, v, _to.y, vy, T, k, 1);
        if (s.keyed) A.w = Math.min(1, A.w + dt / (come * 0.45));
        const a0 = s.keyed ? A.q0c || 0 : A.q0, w = s.keyed ? ease((u - (A.u0 || 0)) / Math.max(0.05, 1 - (A.u0 || 0))) : 0;
        f.q = s.keyed ? a0 + (q1 - a0) * w : (a0 + (0.5 - a0) * ease(u / 0.25)) * (1 - ease((u - 0.2) / 0.5)) + q1 * ease((u - 0.5) / 0.45);
      }
      f.at.y = Math.max(f.at.y, floorAt(f.at.x, f.at.z, i));   // (down a hill the ground between here and there stands higher than the spot)
      if (left <= dt * 0.5){ touchDown(D, i, s, _to, go); return; }
      // (how far the hips will have to be down for it as it lands: they are on their way there while it swings, below)
      A.need = 0; if (!s.first || !D.P.low && !D.flight){ ahead(D, left, _d); _spot.at = _to; _spot.yaw = f.yaw; A.need = clamp(short(_hip.set(J.x + _d.x - D.x, J.y, J.z + _d.z - D.z), _spot, q1 * 0.7), 0, C.sink) * ease(1 - left / C.leap.come); }
    }
    if (A.w > 0){ J.y -= D.low; drawIn(J, f); J.y += D.low; }   // (from the hips as low as they are for the other boot)
    const o = D.step[i]; if (s.keyed) o.from.copy(K.at).lerp(f.at, A.w); else o.from.copy(f.at); o.yaw0 = f.yaw; o.q0 = f.q; o.t = o.u = 0; o.dur = clamp(left, 0.06, 0.14); o.v.copy(A.v); f.step = o; if (o.goal) o.goal = null;   // (the move cut short here, the foot finishes its step to where the stance wants it: anim/jedi-feet.js)
    return;
  }
  // on the floor: the hips turned past it, it turns on its ball; behind him the heel comes up
  f.step = null; if (A.drop){ A.drop = Math.max(0, A.drop - C.stamp.speed * dt); f.at.y = floorAt(f.at.x, f.at.z, i) + A.drop; }
  const tw = wrap(hipsYaw(D.R) - f.yaw), most = A.n && s && s.to === 'stance' && D.kind === 'spin' ? C.spin.twist : 0.9; if (Math.abs(tw) > most) turnOnBall(f, tw - Math.sign(tw) * most);
  const back = -((f.at.x - J.x) * D.dx + (f.at.z - J.z) * D.dz), on = Math.max(0, D.dx * Math.sin(f.yaw) + D.dz * Math.cos(f.yaw));
  let q = s && !A.slide ? C.heel * on * ease((back - 0.1) / 0.6) : 0;
  const top = C.heel * ease((back + 0.05) / 0.35);   // (a boot ahead of him stays flat, and the hips come down to it)
  if (top > q && short(J, f, q) > 0){ let a = q, b = top; if (short(J, f, b) > 0) a = b; else for (let n = 0; n < 6; n++){ const m = (a + b) / 2; if (short(J, f, m) > 0) a = m; else b = m; } q = b < top ? b : a; }
  f.q += (q - f.q) * (1 - Math.exp(-(q > f.q ? 45 : 26) * dt));
}
const hipsYaw = R => { const e = R.hips.matrixWorld.elements; return Math.atan2(e[8], e[10]); };

/* COMING TO A STOP with the wrong leg in front: the other one is brought through for it, no quicker than a leg swings */
function brake(D, i, s, go, first, POSE, vis, face){
  if (go){ if (!s.coming) s.come = 0; return; }
  if (s.coming || D.flight || D.P.tumble) return;
  target(D, i, s, POSE, vis, face, false, _to); ahead(D, Math.max(0, s.land - D.t), _d);
  const f = D.F.feet[i].at, T = Math.min(0.2, Math.abs((_to.x - _d.x - f.x + D.x) * D.dx + (_to.z - _d.z - f.z + D.z) * D.dz) / C.leap.swing);
  if (T <= C.leap.come) return;
  s.come = T; if (D.t + T >= Math.max(s.keys, first + C.leap.trail)){ s.coming = true; s.least = D.t + T; }
}

/* ---------------- each frame ---------------- */
/* the boots under the body as the move has just posed it (`POSE`: the stance's footwork). True while they are this layer's */
export function dashFeet(dt, R, vis, POSE, moving){
  const D = player._dash, posed = player._acroLegs; player._acroLegs = null;
  if (!D || D.R !== R || D.fl !== posed || D.over) return false;
  const g = player.group.position, ended = player.flip !== D.fl, GS = player._gait, aloft = !player.grounded;
  if (aloft && (!D.flight || D.down || ended)){ player._dash = null; return false; }   // (off the ground altogether)
  if (!aloft && !D.down) D.down = D.t + dt;   // (when his boots had the floor)
  D.t += dt; D.hit = null;
  D.mx = g.x - D.x; D.mz = g.z - D.z;
  if (dt > 0){
    const vx = D.mx / dt, vz = D.mz / dt, sp = Math.hypot(vx, vz);
    if (sp > 45 || D.t - D.t0 <= dt * 1.5 && sp < 1){ /* (moved by something else, or not moved yet: the speed it set off with stands) */ } else { D.vx = vx; D.vz = vz; if (sp > 3){ D.dx = vx / sp; D.dz = vz / sp; } }
  }
  D.x = g.x; D.z = g.z;
  const W = player._dashW, bx = g.x + (W ? W.ox : 0), bz = g.z + (W ? W.oz : 0); D.sx = bx - D.bx; D.sz = bz - D.bz; D.bx = bx; D.bz = bz;   // (how far he is seen to go: he sets off later than the game moves him, anim/dash-weight.js)
  if (player.mantle) D.rest = true;   // (over a foe's head he comes down dead: no stride out of it before both boots have the floor)
  // running on: the key held; or let go once a boot is down in the stride, and then he runs it out as he would out of any run
  const go = (!!moving || D.kind === 'leap' && D.went && D.a.some(A => A.n) && !D.a.some(A => A.slide)) && Math.hypot(player.moveVel.x, player.moveVel.z) > C.go && !(D.rest && !(D.a[0].n && D.a[1].n)), face = (ended ? player.faceYaw : D.fl.faceTo ?? D.fl.face ?? player.faceYaw) + (player._standTurn || 0);
  if (!D.F.want){ plan(D, POSE, vis, face); D.F.want = []; }
  // the legs as the keys have them
  [R.legL, R.legR].forEach((leg, i) => { const k = D.fk[i]; k.hip.copy(leg.hip.rotation); k.knee = leg.knee.rotation.x; k.ank.copy(leg.ank.rotation); });
  vis.updateWorldMatrix(true, true);
  keyed(D, R);
  hop(D, vis, dt);
  joints(R);
  // a step's leading foot comes down as soon as the place he will stop at is in reach
  if (D.kind === 'step'){ const s = D.a[D.lead].steps[0], st = C.step; if (!D.a[D.lead].n){ s.land = landAt(D, D.lead, st.lead[0], st.last, POSE, vis, face); if (D.a[D.lead].air){ const b = D.F.feet[D.lead].at; s.land = Math.max(s.land, D.t + Math.hypot(_to.x - b.x, _to.z - b.z) / (Math.hypot(D.vx, D.vz) + st.swing)); } }   // (stopped short by a wall that is at once, and he still has to bring it back there)
    const s2 = D.a[1 - D.lead].steps[0]; if (s2 && !D.a[1 - D.lead].n) s2.land = go ? Math.max(s.land + 0.15, D.fl.dur + 0.06) : landAt(D, 1 - D.lead, s.land + st.trail, 0.94, POSE, vis, face, st.swing); }
  // out of a leap the other foot comes down beside the first, or goes through under him into the stride
  if (aloft && !D.a[D.lead].n){ const s = D.a[D.lead].steps[0]; s.land = Math.max(D.t + Math.max(dt, fallTime()), D.fl.flies ? s.keyLand ?? (s.keyLand = s.land) : 0); }   // (a dash begun in the air comes down in the middle of it, maybe head over heels: the boots are down when its keys say)
  if (D.kind === 'leap'){ const A = D.a[1 - D.lead], s = A.steps[0], s1 = D.a[D.lead].steps[0]; if (D.flight) s.keys = 0; if (s && !A.n){ if (D.went !== undefined && D.went !== go) s.least = go || !A.out ? D.t + 0.06 : Math.max(D.t + 0.06, s.land); brake(D, 1 - D.lead, s, go, s1.land, POSE, vis, face); s.land = Math.max(go ? s1.land + C.leap.run : Math.max(s.keys, s1.land + C.leap.trail), s.least || 0); } }
  D.runK = clamp((D.runK ?? +go) + (go ? dt : -dt) * 7, 0, 1); D.went = go;
  for (let i = 0; i < 2; i++) step(D, i, dt, { go, POSE, vis, face });
  settle(D, R, vis, dt);
  D.on = true;
  // the move is over: whoever has the feet next takes them as they stand
  const F = D.F; F.last = D.lead === undefined ? 0 : 1 - D.lead;
  if (ended){
    D.over = true; F.sink = D.low; F.idle = 0; if (!go && D.kind === 'leap' && !D.flight) for (let i = 0; i < 2; i++) brakeOn(D, i);
    D.next = go ? D.a.map((A, i) => onward(D, i, dt)) : null;
    player._runOn = go ? C.settle : 0;   // (running on: anim/inertia.js keeps his boots where the stride has them while his body comes up)
    F.slide = go ? null : { on: D.a.map(A => A.slide), x: g.x, z: g.z };   // (coming to rest: no stride under him, whatever speed is left of the dash)
    if (go && GS){ const A = D.a, off = A.map(a => a.air ? Math.max(0.01, a.cur.land - D.t) : D.t - a.down), i = off[0] < off[1] ? 0 : 1; gaitPhase(i, off[i], A[i].air); }   // (by the one that comes down soonest, or did so last)
  }
  player._footing = F; if (GS) GS.inT = 1;
  replant(R, vis);
  floorFx(dt, D);
  return true;
}

/* how much of the run is back in him as the move runs out with the key held (0..1): he comes out of it at the height he runs at */
export function runningOn(){
  const D = player._dash, fl = player.flip;
  if (!D || !fl || D.fl !== fl || !D.runK || D.over) return 0;
  const from = D.flight ? D.down / fl.dur : 0.55; return D.flight && !D.down ? 0 : ease(((fl.p || 0) - from) / Math.min(C.leap.up / fl.dur, 0.97 - from)) * D.runK;   // (the key let go in the last of it: not all at once)
}

// a dash low along the floor: with neither boot on it, both clear it
function hop(D, vis, dt){
  let want = 0;
  if (D.kind === 'leap' && player.grounded && D.a[0].air && D.a[1].air){
    const T0 = Math.max(D.a[0].t0, D.a[1].t0), T1 = Math.min(...D.a.map(A => A.cur ? A.cur.land : 1)), u = clamp((D.t - T0) / Math.max(0.05, T1 - T0), 0, 1);
    want = Math.max(0, C.leap.hop * Math.sin(Math.PI * u) - Math.min(...D.fk.map((k, i) => k.at.y - floorAt(k.at.x, k.at.z, i)))) * ease((T1 - D.t) / 0.08);
  }
  D.rose = (D.rose || 0) + clamp(want - (D.rose || 0), -2.5 * dt, 2.5 * dt); D.raise = D.rose;
  if (D.raise > 1e-4){ vis.position.y += D.raise; vis.updateWorldMatrix(true, true); for (const k of D.fk) k.at.y += D.raise; }
}
// where the keys have each boot, as a foot is kept here: its flat place, the way it points, how far the heel is up
function keyed(D, R){
  [R.legL, R.legR].forEach((leg, i) => {
    const k = D.fk[i], e = leg.ank.matrixWorld; k.hq.copy(leg.hip.quaternion); k.aq.copy(leg.ank.quaternion);
    footLies(e, k); k.q = clamp(k.q, -0.6, 2.2);
    k.at.setFromMatrixPosition(e); _d.copy(k.at); ankle(k, k.q, _v).sub(_d); k.at.sub(_v);
  });
}
const joints = R => { R.hips.updateWorldMatrix(true, false); for (let i = 0; i < 2; i++) _j[i].set(DIM.hipX * (i ? 1 : -1), -0.06, 0).applyMatrix4(R.hips.matrixWorld); };
// when a foot can be put down where it will stand once he has stopped: no sooner than `from` (s), no later than `last` (share of the step)
function landAt(D, i, from, last, POSE, vis, face, swing){
  const T = D.fl.dur, reach = 0.74, far = reachOf(D, _j[i]); ahead(D, 9, _d); stanceAt(i, _d.x, _d.z, face, POSE, vis, _to);
  if (swing){ const A = D.a[i], o = A.air ? A.from : D.F.feet[i].at; from = Math.max(from, (A.air ? A.t0 : D.t) + Math.hypot(_to.x - o.x, _to.z - o.z) / swing); }   // (and it needs its time to get there)
  // (within an easy stride; or, once it is getting late, as far as the leg goes rather than down into a split for it)
  for (let t = Math.max(D.t, from); t < last * T; t += 0.01){ ahead(D, t - D.t, _d); const d = Math.hypot(_to.x - _d.x, _to.z - _d.z); if (d < reach || t >= C.step.lead[1] * T && d < far) return t; }
  return Math.max(D.t, Math.min(from, 0.94 * T), last * T);
}
/* the hips come down to the boots on the floor, and a little further as he lands on one */
function settle(D, R, vis, dt){
  let need = 0;
  D.F.feet.forEach((f, i) => { const A = D.a[i], J = _j[i], k = A.air ? A.cur.keyed || A.cur.first ? 0 : ease((((D.t - A.t0) / Math.max(0.02, A.cur.land - A.t0)) - 0.55) / 0.45) : 1; if (k > 0) need = Math.max(need, Math.min(short(J, f, f.q), C.sink, Math.max(0, high(J) - least(D))) * k); if (A.air) need = Math.max(need, Math.min(A.need || 0, Math.max(0, high(J) - least(D)))); });
  D.sink += clamp(need - D.sink, -C.up * dt, C.down * dt);
  D.giveT += dt; const x = D.giveT / C.land.time, give = Math.min(D.giveA * x * Math.exp(1 - x), Math.max(0, Math.max(high(_j[0]), high(_j[1])) - D.sink - least(D)));   // (low as he is already, his knees have less left to give)
  /* THE HIPS GO UP AND DOWN AT A PACE HIS LEGS CAN DRIVE. The keys hang him over their own lower boot, and as one leg comes through past the
     other that is a long one for a frame or two and then a bent one: he bobbed. (What the move itself lifts him by is not held back.) */
  const lift = D.fl.lifted || 0, base = R.hips.matrixWorld.elements[13] - player.group.position.y - lift, stands = D.a.some(A => !A.air), hi = D.base + C.rise * dt, lo = D.base - C.fall * dt;
  D.held = D.P.tumble || D.flight || D.fl.upright < 0.75 ? Math.sign(D.held) * Math.max(0, Math.abs(D.held) - C.up * dt) : base > hi ? base - hi : base < lo && !stands && D.t - D.t0 < 0.12 ? base - lo : Math.min(0, D.held + C.up * dt);
  // (straight down, however far he is bent over; and with them, a boot the move still has)
  const low = (D.sink > 0 ? Math.max(D.sink, D.held) : D.held) + give, more = low - D.low; D.low = low; D.raise -= low; D.base = base - low + give; vis.position.y -= low;
  D.F.feet.forEach((f, i) => { const A = D.a[i]; if (A.air && A.cur.keyed && !A.out && A.w < 1){ f.at.y -= more * (1 - A.w); skim(f, A, i); } });
  R.hips.updateWorldMatrix(true, false);
}
/* both legs: to the boots, and as much of the keys' own shape as each still has */
function legs(D, R, vis){
  const L = solve(R, vis, D.F);
  [R.legL, R.legR].forEach((leg, i) => {
    const o = L[i], k = D.fk[i], A = D.a[i], w = A.w, wa = A.air && A.wa >= 0 ? A.wa : w;
    if (w > 0.999){ leg.hip.rotation.set(o[0], o[6], o[2]); leg.knee.rotation.x = o[1]; }
    else { leg.hip.quaternion.slerpQuaternions(k.hq, _q2.setFromEuler(_e.set(o[0], o[6], o[2])), w); leg.knee.rotation.x = k.knee + (o[1] - k.knee) * w; }
    const ank = leg.ank.quaternion;
    // (thrown head over heels, or taken on out of such a move, the boot stays as it is on the leg and turns into the keys' from there: by the floor it would have to flip right over)
    if (A.air && A.la >= 0){ if (A.fresh) A.aq0.copy(A.had ? A.aq : _q2.setFromEuler(_e.set(o[3], o[4], o[5]))); A.fresh = false; ank.slerpQuaternions(A.aq0, k.aq, A.la); }
    else if (wa > 0.999) leg.ank.rotation.set(o[3], o[4], o[5]);
    else ank.slerpQuaternions(k.aq, _q2.setFromEuler(_e.set(o[3], o[4], o[5])), wa);
    // (half the keys' and half the floor's, a leg swung through can hang lower than either: its boot is kept out of the floor)
    if (A.air && w <= 0.999 && player.grounded){
      leg.ank.updateWorldMatrix(true, false); _v.setFromMatrixPosition(leg.ank.matrixWorld); const low = floorAt(_v.x, _v.z, i) - 0.03;
      if (_v.y < low){ _v.y = low; legTo(R, i, _v); }
    }
    A.aq.copy(ank); A.shown = true;
  });
}
