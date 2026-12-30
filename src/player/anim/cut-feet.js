// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHICH FOOT GOES WHERE IN A CUT (data/cut-feet.js; anim/jedi-feet.js moves them). Decided once, as the cut starts, from
   where the feet stand and how far the cut will carry him: one foot steps and lands with the blade, the other holds its
   spot, and only if it is left too far behind is it brought up once the blade has landed. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player } from '../../state.js';
import { FORM_OF } from '../../data/poses.js';
import { CUT_FEET as C } from '../../data/cut-feet.js';
import { restLocal } from './footing.js';
import { lift, turnOnBall } from './jedi-feet.js';

const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const FAR = 1.0;   // m: no leg reaches a foot further than this from under him, however low he goes

export function cutSteps(F, sw, dt, { shape, splay, want, yaws, face, m, hips }){
  const g = player.group.position, T = sw.travel, left = T ? 1 - T.done : 0, A = sw.anim, k = sw.t / sw.dur, fx = Math.sin(face), fz = Math.cos(face);
  const gx = T ? T.x * left : 0, gz = T ? T.z * left : 0, whirl = !!((sw.spin && sw.spin.turns) || A.spin);
  if (F.cut !== sw){ F.cut = sw; F.plan = plan(F, sw, { gx, gz, fx, fz, g, hips, whirl }); }
  const P = F.plan;
  // where the feet stand once the cut has carried him there
  _M.compose(_v.set(g.x + gx, g.y, g.z + gz), _q.setFromAxisAngle(UP, face), player.vis.scale);
  for (let i = 0; i < 2; i++){
    const front = i === P.front, h = front ? 0 : 2;
    restLocal(shape[h], shape[h + 1], splay[i], i ? 1 : -1, want[i]).applyMatrix4(_M);
    want[i].x += player.moveVel.x * C.drift; want[i].z += player.moveVel.z * C.drift;
    yaws[i] = face + (front ? 0 : (i ? 1 : -1) * Math.max(C.out, Math.abs(player._toeOut || 0)) * m);
  }
  const err = i => Math.hypot(F.feet[i].at.x - want[i].x, F.feet[i].at.z - want[i].z), a = F.feet[P.lead], b = F.feet[1 - P.lead];
  // a clash throws the blade back: a foot in the air comes straight down
  if (b.step) b.ball = 0;
  if (sw.recoil && !P.back){ P.back = true; P.gone = true; for (const f of F.feet) land(f, 0.09); }
  // THE STEP into the cut, on the blade's own clock, so it lands as the blade does however long the cut was drawn
  if (!P.gone && k >= A.ts * C.off && k < A.ts){
    P.gone = true;
    const down = A.spin ? A.tc + (A.tf - A.tc) * C.round : A.ts * C.down;   // (a finisher that spins through its strike: as he comes round)
    const e = err(P.lead), turn = Math.abs(wrap(yaws[P.lead] - a.yaw));
    if (a.step || e > C.least || turn > 0.6)
      lift(a, { clock: () => sw.t / sw.dur, off: k, down: Math.max(down, k + 0.05 / sw.dur), lift: (P.pass ? C.lift.pass : C.lift.lunge) * clamp(0.4 + e, 0.5, 1), whirl: P.whirl });
    F.last = P.lead;
  }
  // THE OTHER one holds its spot: it turns on its ball with the hips, or right round under a spin
  if (!b.step && !sw.recoil){
    const by = P.whirl ? F.spun : clamp(wrap(hips - P.hips) * C.pivot, -0.8, 0.8), d = wrap(P.yaw + by - b.yaw);
    const turning = P.whirl && !!a.step; b.ball = turning ? C.ball : 0;   // (up on its ball while he turns on it)
    turnOnBall(b, P.whirl ? d : clamp(d, -C.turn * dt, C.turn * dt));
    const off = Math.hypot(b.at.x - g.x, b.at.z - g.z);
    // left behind: brought up once the blade has landed, or at once when no leg could reach it any more
    if (!P.up && (off > FAR || (k >= A.ts && !a.step && !turning && err(1 - P.lead) > C.far))){
      P.up = true; lift(b, { dur: C.gather, lift: C.lift.lunge }); F.last = 1 - P.lead;
    }
  }
}
/* a foot in the air put straight down where it is wanted */
export function land(f, dur){ if (f.step) lift(f, { dur, lift: 0.01 }); }

function plan(F, sw, { gx, gz, fx, fz, g, hips, whirl }){
  const dir = sw.back ? -1 : 1, go = (gx * fx + gz * fz) * dir;   // how far the cut takes him, the way it goes
  const on = i => ((F.feet[i].at.x - g.x) * fx + (F.feet[i].at.z - g.z) * fz) * dir;
  const ahead = on(0) > on(1) ? 0 : 1, behind = 1 - ahead;
  // the side the blade comes from, by the turn it starts with (0 left, 1 right): that foot goes in with it
  const y = sw.pat ? sw.pat.yF : 0, side = y > 0.5 ? 1 : y < -0.5 ? 0 : -1, form = FORM_OF[G.stance] || 'niman';
  const room = go - on(ahead) > C.spare, up = F.feet.findIndex(f => f.step);
  let lead = ahead;
  if (C.lunges[form]) lead = (player._toeOut || 0) < 0 ? 1 : 0;   // (the sword foot: the stance's own front one)
  else if (whirl || (room && side !== ahead)) lead = behind;
  if (up >= 0 && !C.lunges[form]) lead = up;   // one already in the air is the one that goes
  F.spun = 0;
  const other = 1 - lead;
  return { lead, front: dir > 0 ? lead : other, pass: lead === behind, whirl, hips, yaw: F.feet[other].yaw, gone: false, up: false };
}
