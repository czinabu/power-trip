// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHICH FOOT GOES WHERE IN A CUT (data/cut-feet.js; anim/jedi-feet.js moves them). Decided once, as the cut starts, from
   where the feet stand and how far the cut will carry him: one foot steps and lands with the blade, the other holds its
   spot, and only if it is left too far behind is it brought up once the blade has landed. A cut he turns right round in has
   a post: the foot he turns on, while the other is carried round with him. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player } from '../../state.js';
import { FORM_OF } from '../../data/poses.js';
import { CUT_FEET as C, leaps, leapSpan } from '../../data/cut-feet.js';
import { restLocal } from './footing.js';
import { lift, drop, turnOnBall, ease } from './jedi-feet.js';

const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _w = [new THREE.Vector3(), new THREE.Vector3()];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FAR = 1.0;   // m: no leg reaches a foot further than this from under him, however low he goes
const TAU = Math.PI * 2;

export function cutSteps(F, sw, dt, { shape, splay, want, yaws, face, m, hips }){
  const g = player.group.position, T = sw.travel, left = T ? 1 - T.done : 0, A = sw.anim, k = sw.t / sw.dur, gx = T ? T.x * left : 0, gz = T ? T.z * left : 0;
  // where the feet stand once the cut has carried him there, with that foot in front
  _M.compose(_v.set(g.x + gx, g.y, g.z + gz), _q.setFromAxisAngle(UP, face), player.vis.scale);
  // (a post stands in under him: beside him when he turns before the blow, under his front knee when he turns through it)
  const place = (front, out, post = -1, through = false) => {
    for (let i = 0; i < 2; i++){ const h = i === front ? 0 : 2, p = restLocal(shape[h], shape[h + 1], splay[i], i ? 1 : -1, out[i]); if (i === post){ p.x *= C.whirl.under; if (through) p.z *= C.whirl.under; } p.applyMatrix4(_M); }
    return out;
  };
  if (F.cut !== sw){ F.cut = sw; F.spun = 0; F.plan = plan(F, sw, { place, gx, gz, fx: Math.sin(face), fz: Math.cos(face), g, hips }); }
  const P = F.plan; place(P.front, want, P.turns && !P.leap ? P.post : -1, P.post === P.front);
  if (!P.set){ P.set = true; F.feet.forEach((f, i) => { if (f.step && !P.steps.some(q => q.i === i && q.off <= k + 0.05)) drop(f, i); }); }   // (the other one, caught coming back to the guard, goes down where it is)
  for (let i = 0; i < 2; i++){
    want[i].x += P.dx; want[i].z += P.dz;
    yaws[i] = face + (i === P.front ? 0 : (i ? 1 : -1) * Math.max(C.out, Math.abs(player._toeOut || 0)) * m);
  }
  // a clash throws the blade back: a foot in the air comes straight down where it is
  if (sw.recoil && !P.back){ P.back = true; F.feet.forEach(drop); }
  // THE STEPS, on the blade's own clock, so they land as it does however long the cut was drawn
  // (a key tapped with it carries him on a little: allowed for as each foot leaves the floor, not chased after)
  const set = !F.feet.some(f => f.step && f.step.clock);
  if (set){ P.dx = player.moveVel.x * C.drift; P.dz = player.moveVel.z * C.drift; }
  for (const q of P.steps){
    const f = F.feet[q.i];
    if (q.on || P.back || k < q.off && !(q.round && away(f.at, g) > FAR)) continue;
    q.on = true;
    const e = away(f.at, want[q.i]);
    if (k >= q.down || !q.round && !f.step && e < C.least && Math.abs(wrap(yaws[q.i] - f.yaw)) < 0.6) continue;   // (it is there already)
    lift(f, { clock: () => sw.t / sw.dur, off: k, down: Math.max(q.down, k + 0.05 / sw.dur), lift: q.lift * clamp(0.4 + e, 0.5, 1), round: q.round, post: q.post, tuck: q.tuck });
    F.last = q.i;
  }
  F.feet.forEach((f, i) => {
    f.ball = 0; if (f.step || P.back) return;
    const mine = P.steps.find(q => q.i === i), free = P.steps.find(q => q.round);
    if (P.turns && i === P.post && !P.leap){   // THE POST: up on its ball and round with him
      if (F.feet[1 - i].step && free.on) f.ball = C.whirl.ball;
      turnOnBall(f, wrap(postYaw(F, i, yaws) - f.yaw)); return;
    }
    if (mine && mine.on) return;   // (it has landed: there it stays)
    // A FOOT THAT HOLDS ITS SPOT turns on its ball with the hips
    const by = P.turns ? clamp(F.spun, -1.1, 1.1) : clamp(wrap(hips - P.hips) * C.pivot, -0.8, 0.8);
    turnOnBall(f, clamp(wrap(P.yaw[i] + by - f.yaw), -C.turn * dt, C.turn * dt));
  });
  // LEFT BEHIND: brought up once the blade has landed, or at once when no leg could reach it any more
  const b = P.turns ? P.post : 1 - P.lead, f = F.feet[b], busy = F.feet[1 - b].step || (P.turns || P.leap) && P.steps.some(q => !q.on);
  if (!f.step && !P.up && !P.back && !((P.turns || P.leap) && busy) && (away(f.at, g) > FAR || k >= A.ts && !busy && away(f.at, want[b]) > C.far)){
    P.up = true; lift(f, { dur: C.gather, lift: C.lift.lunge }); F.last = b;
  }
}
/* the way the post points: round with the body, and into its own place in the stance by the end of the turn */
export function postYaw(F, i, yaws){
  const P = F.plan; return P.yaw[i] + F.spun + wrap(yaws[i] - P.yaw[i]) * ease(Math.abs(F.spun) / (TAU * P.turns));
}
function plan(F, sw, { place, gx, gz, fx, fz, g, hips }){
  const A = sw.anim, ts = A.ts, dir = sw.back ? -1 : 1, before = (sw.spin && sw.spin.turns) || 0, turns = before || Math.abs(A.spin || 0);
  const go = (gx * fx + gz * fz) * dir, on = i => ((F.feet[i].at.x - g.x) * fx + (F.feet[i].at.z - g.z) * fz) * dir;   // how far the cut takes him, and how far ahead a foot is, the way it goes
  const ahead = on(0) > on(1) ? 0 : 1, behind = 1 - ahead, up = F.feet.reduce((n, f, i) => f.step && (n < 0 || f.at.y > F.feet[n].at.y) ? i : n, -1), P = { hips, turns, yaw: F.feet.map(f => f.yaw), steps: [], dx: 0, dz: 0 };
  if (leaps(A)){   // both feet up under him, the front one down as he lands and the other right behind it
    const [from, to] = leapSpan(sw), W = C.leap.tuck;
    P.leap = true; P.lead = P.post = turns ? ((A.side || 1) * A.spin > 0 ? 0 : 1) : go - on(ahead) > C.spare ? behind : ahead; P.front = dir > 0 ? P.lead : 1 - P.lead;
    P.steps.push({ i: P.lead, off: from, down: to, lift: 0, round: true, tuck: W[0] }, { i: 1 - P.lead, off: from + 0.02, down: Math.min(0.99, to + 0.04), lift: 0, round: true, tuck: W[1], late: true });
    return P;
  }
  if (turns){
    const W = C.whirl;
    if (before){   // turned before the blade lands: the post is the foot with the least way to go to be the back one, and the free one lands in front with the blade
      const d = [0, 1].map(i => away(F.feet[i].at, place(1 - i, _w, i)[i]));
      P.post = up >= 0 ? up : d[0] < d[1] ? 0 : 1; P.front = 1 - P.post;
      const steps = up >= 0 || d[P.post] > W.stay;
      if (steps) P.steps.push({ i: P.post, off: 0, down: ts * W.post, lift: C.lift.pass, post: true });
      P.steps.push({ i: P.front, off: ts * (steps ? W.free : 0.1), down: ts, lift: 0, round: true });
    } else {       // turned through the strike: in on the foot that leaves his legs uncrossed as it lands (the left one, turning right), the other brought round behind
      P.post = P.front = up >= 0 ? up : (A.side || 1) * A.spin > 0 ? 0 : 1;
      P.steps.push({ i: P.post, off: ts * C.off, down: ts, lift: P.post === behind ? C.lift.pass : C.lift.lunge, post: true });
      P.steps.push({ i: 1 - P.post, off: ts, down: A.tc + (A.tf - A.tc) * W.round, lift: 0, round: true, late: true });
    }
    return P;
  }
  // the side the blade comes from, by the turn it starts with (0 left, 1 right): that foot goes in with it
  const y = sw.pat ? sw.pat.yF : 0, side = y > 0.5 ? 1 : y < -0.5 ? 0 : -1, form = FORM_OF[G.stance] || 'niman', lunges = C.lunges[form];
  if (lunges) P.lead = (player._toeOut || 0) < 0 ? 1 : 0;   // (the sword foot: the stance's own front one)
  else P.lead = up >= 0 ? up : go - on(ahead) > C.spare && side !== ahead ? behind : ahead;   // (one already in the air is the one that goes)
  P.front = dir > 0 ? P.lead : 1 - P.lead;
  P.steps.push({ i: P.lead, off: ts * C.off, down: ts * C.down, lift: P.lead === behind ? C.lift.pass : C.lift.lunge });
  return P;
}
