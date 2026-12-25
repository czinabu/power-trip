// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A plain jump or fall, for every hero: driven off the foot he was on, held in the air, then reaching for the ground, and what
// the landing does to him. Shapes and depths: data/strides.js JUMPS. Shown only: the arc itself is player/locomotion.js.
// All of it is kept on the player (player._air), so an ally or a partner posed with this code has their own.

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { player } from '../../state.js';
import { MOVE } from '../../data/movement.js';
import { CFG } from '../../data/config.js';
import { JUMPS } from '../../data/strides.js';
import { groundAt } from '../../world/collision.js';

const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* Once a frame, before the legs: the take-off (which leg drives up, how much of a run he had), the top, the time left to the
   ground. A second jump in the air starts it over off the same leg. */
export function stepAir(dt, R){
  const p = player, A = p._air || (p._air = { on: false, run: 0, lead: 0, vy0: 0, vy: 0, side: 0, reach: 0, fell: 0 });
  if (p.grounded){ if (A.on){ A.on = false; A.hit = -A.vy; A.down = true; } else A.down = false; return A; }
  const fx = Math.sin(p.faceYaw), fz = Math.cos(p.faceYaw), ahead = p.moveVel.x * fx + p.moveVel.z * fz;
  if (!A.on || p.vy > A.vy + 2){
    if (!A.on) A.lead = R.legL.hip.rotation.x <= R.legR.hip.rotation.x ? 0 : 1;   // the thigh already coming through goes on up
    A.on = true; A.vy0 = Math.max(0, p.vy); A.run = smooth(2, 5.5, ahead);
  }
  A.run += (Math.min(A.run, smooth(1, 4.5, ahead)) - A.run) * Math.min(1, dt * 8);   // (steered to a stop in the air, he comes down on both feet)
  A.vy = p.vy;
  // how long until he is down, falling as he is: v t + g t²/2 = h
  const at = p.group.position, h = Math.max(0, at.y - groundAt(at.x + p.moveVel.x * 0.1, at.z + p.moveVel.z * 0.1, at.y + 0.1)), g = CFG.player.gravity * MOVE.fallGravity;
  A.left = p.vy < 0.5 ? (Math.sqrt(p.vy * p.vy + 2 * g * h) + p.vy) / g : 9;
  A.reach = 1 - smooth(JUMPS.reachFrom * 0.25, JUMPS.reachFrom, A.left);
  return A;
}

/* The legs, [left hip, left knee, right hip, right knee, spread], with the toes put on player._ankPose. `tuck` (0..1) is how
   far this hero, or this form, pulls his knees up at the top. */
export function airLegs(tuck = 0.6){
  const A = player._air, J = JUMPS, up = A.vy0 > 1 ? clamp((A.vy0 - A.vy) / A.vy0, 0, 1) : 1, k = 0.6 + 0.6 * tuck;
  const of = S => {
    const top = mix(S.push, S.top, 1).map((v, i) => i < 4 ? v * k : v);
    let s = mix(S.push, top, smooth(S.from, 0.85, up));
    s = mix(s, S.hang, smooth(5, 13, -A.vy));
    return mix(s, S.reach, A.reach);
  };
  const s = mix(of(J.stand), of(J.run), A.run), L = A.lead === 0, tip = airTip();
  player._airToes = L ? [s[4], s[5]] : [s[5], s[4]];
  return L ? [s[0] - tip, s[1], s[2] - tip, s[3], J.spread] : [s[2] - tip, s[3], s[0] - tip, s[1], J.spread];
}
/* The pelvis over them: how far it is tipped forward and turned (+ = left side forward), the leading side through first */
export function airTip(){
  const A = player._air, T = JUMPS.tip; if (!A || !A.on) return 0;
  const up = A.vy0 > 1 ? clamp((A.vy0 - A.vy) / A.vy0, 0, 1) : 1;
  return (T.push + (T.top - T.push) * smooth(0, 0.8, up)) * (1 - A.reach) + T.reach * A.reach;
}
export const airTurn = () => { const A = player._air; return A && A.on ? JUMPS.turn * A.run * (A.lead === 0 ? 1 : -1) * (1 - 0.5 * A.reach) : 0; };

/* TOUCHDOWN: how hard he came down as a share of the deepest landing, less when he runs straight on out of it */
export function landDepth(speed){
  const D = JUMPS.land, hit = clamp(((player._air && player._air.hit || 0) - D.from) / (D.full - D.from), 0, 1);
  return (D.least + (1 - D.least) * hit) * (1 - D.onRun * smooth(2, 6, speed));
}
/* its curve, 0..1..0 over the landing: the knees give at once and he comes up slowly */
export function landCurve(u){ const a = JUMPS.land.give; return u < a ? Math.sin(u / a * Math.PI / 2) : 1 - smooth(a + 0.04, 1, u); }

/* Down out of a running jump the stride picks up on the leg he reached with, so his first step is the landing */
export function landStride(){
  const A = player._air, g = player._gait;
  const fl = player.flip, slid = player._slid; player._slid = !!fl && (fl.kind === 'slide' || fl.legs === 'kneeslide');
  const out = slid && !player._slid;   // (up out of a slide: the leg that led it steps out first, anim/agility.js slideLegs)
  if (!g || !player.grounded || !out && (!A || !A.on || A.run < 0.3)) return;
  const to = Math.floor(g.cyc) + (!out && A.lead === 0 ? 0 : 0.5);
  g.cyc = to < g.cyc - 0.02 ? to + 1 : to;
}
