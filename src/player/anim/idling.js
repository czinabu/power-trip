// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE IDLE CLOCK: what somebody standing about is doing with themselves, whichever body they have (enemies/idle.js for the
// troopers', game/cast-idle.js for the heroes'; the numbers are data/idles.js). It keeps two things going: which leg the
// weight is on, and one small move at a time. It poses nothing itself: P is what the body adds to however it stands.

import { WEIGHT } from '../../data/idles.js';

const rnd = ([a, b]) => a + Math.random() * (b - a);
const smooth = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const AX = { chest: 1, head: 1 };

export function newIdle(){
  const side = Math.random() < 0.5 ? -1 : 1;
  return { side, s: side * 0.8, v: 0, to: side * 0.8, next: rnd(WEIGHT.every) * Math.random(), m: null, t: 0, k: 1, flip: 1, wait: 1.5 + Math.random() * 6, last: '',
    P: { chest: [0, 0, 0], head: [0, 0, 0], gun: 0, dip: 0, e: 0, R: { k: 0, at: [0, 0, 0] }, L: { k: 0, at: [0, 0, 0] } } };
}

/* the weight: I.s runs -1 (on its left leg) .. 1 (on its right) */
export function stepWeight(I, dt){
  if ((I.next -= dt) <= 0){ I.side = -I.side; I.to = I.side * (0.55 + Math.random() * 0.45); I.next = rnd(WEIGHT.every); }
  // (a critically damped spring: it leaves gently and arrives gently)
  const h = Math.min(dt, 0.1), w = WEIGHT.over, x = I.s - I.to, q = (I.v + w * x) * h, f = Math.exp(-w * h);
  I.s = I.to + (x + q) * f; I.v = (I.v - w * q) * f;
}

/* the small moves. list: what there is · can(move): whether this one can do it · every: [min, max] s between two. Not `free`
   (it has something to do now): the one under way is let go of at once */
export function stepMoves(I, dt, list, can, every, free = true){
  const P = I.P;
  if (I.m){
    I.t += dt;
    I.k = free ? I.k : Math.max(0, I.k - dt * 3.5);
    if (I.t >= I.m.dur || I.k <= 0){ I.last = I.m.id; I.m = null; I.wait = rnd(every); }
  } else if (free && (I.wait -= dt) <= 0){
    const of = list.filter(m => m.id !== I.last && can(m));
    if (of.length){ I.m = of[Math.floor(Math.random() * of.length)]; I.t = 0; I.k = 1; I.flip = I.m.either && Math.random() < 0.5 ? -1 : 1; } else I.wait = rnd(every);
  }
  const m = I.m, e = P.e = m ? smooth(I.t / m.in) * smooth((m.dur - I.t) / m.out) * smooth(I.k) : 0, f = I.flip;
  for (const j of ['chest', 'head']) for (let a = 0; a < 3; a++) P[j][a] = m && m[j] ? m[j][a] * e * (a ? f : 1) : 0;
  P.gun = m && m.gun ? m.gun * e : 0; P.dip = m && m.dip ? m.dip * e : 0;
  for (const h of ['R', 'L']){
    const from = m && m[f < 0 ? (h === 'R' ? 'L' : 'R') : h], H = P[h];
    H.k = from ? e : 0;
    if (from){ H.at[0] = from[0] * f; H.at[1] = from[1]; H.at[2] = from[2]; }
  }
  if (m && m.wob) for (const [part, a, amp, hz] of m.wob){
    const w = Math.sin(I.t * hz * Math.PI * 2) * amp;
    if (AX[part]) P[part][a] += w * e * (a ? f : 1);
    else if (part === 'R' || part === 'L') P[f < 0 ? (part === 'R' ? 'L' : 'R') : part].at[a] += w * (a ? 1 : f);
    else P[part] += w * e;
  }
  return P;
}
export const dropMove = (I) => { if (I.m){ I.m = null; I.wait = 2 + Math.random() * 5; } };
