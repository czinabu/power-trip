// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAMP OF TESSARIL (data/zone-tessaril.js LAMP): one light on one tower that goes round the whole prison once in twenty-one seconds.
// Stand in it and the meter fills, as it does under a guard's eye (game/kheldar-watch.js `glare`); have anything taller than you between
// you and it, a blind, a wall, the step you are under, and it goes over you. Once they know about you it stops going round and comes looking.
//
// What you see and what it sees are the same: the picture (world/zones/tessaril-sets.js) is cut from the solids this asks about.
// CO-OP: the host's lamp is the lamp. Its angle goes out with the watch's own news, and a guest's own turns on between.

import { G, player } from '../state.js';
import { clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { sweepSolids } from '../world/collision.js';
import { WELL, lightWell, stepWell } from '../world/zones/tessaril-sets.js';
import { LAMP, allowed } from '../data/zone-tessaril.js';
import { alsoEye, lastSeen, watchHot, watchNow } from './kheldar-watch.js';

const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.floor(a / TAU + 0.5);
const L = { on: false, a: 0, w: TAU / LAMP.turn, hot: 0, t: 0, out: false, lit: false };
export const lampNow = () => ({ a: L.a, w: L.w, hot: L.hot, lit: L.lit, left: ((ang) => ang < 0 ? ang + TAU : ang)(wrap(Math.atan2(playerPos().x, playerPos().z) - L.a)) / (TAU / LAMP.turn) });   // (tests. left: how long until it is round to you)
export const setLamp = (a) => { L.a = a; };   // (tests)
export const lampOut = (v) => { L.out = v; };
export const handLamp = (a, rate = 1) => { L.hand = a; L.rate = rate; };   // (somebody has the crank: game/tessaril-count.js)

export function startLamp(on){ Object.assign(L, { on, hot: 0, t: 0, out: false, lit: false, w: TAU / LAMP.turn, a: 2.4 }); if (on){ lightWell(); put(); } }
const put = () => { WELL.a.value = L.a; WELL.hot.value = L.hot; WELL.on.value = L.out ? 0 : 1; stepWell(L.t); };

/* is it on somebody standing at p? */
export function inLight(p){
  if (!L.on || L.out) return 0; const r = Math.hypot(p.x, p.z); if (r < LAMP.near + 4 || r > LAMP.far || p.y > LAMP.y - 6 || allowed(p.x, p.z)) return 0;
  if (Math.abs(wrap(Math.atan2(p.x, p.z) - L.a)) > LAMP.half) return 0;
  const k = 7.2 / r;   // (from just outside the tower)
  return sweepSolids(p.x * k, LAMP.y - 0.6, p.z * k, p.x, p.y + 1.15, p.z) ? 0 : 1;
}
/* what the watch is told about it */
export { WELL };   // (tests)
export const beam = () => Math.round(L.a * 1000) / 1000;
export const setBeam = (a) => { const d = wrap(a - L.a); L.a = Math.abs(d) > 0.5 ? a : L.a + d * 0.3; };
alsoEye(() => L.on && L.lit && !watchHot() ? { v: Math.max(0.05, watchNow().meter), t: 'IN THE LIGHT' } : null);

export function updateLamp(dt){
  if (!L.on) return; L.t += dt; const at = lastSeen(), calm = TAU / LAMP.turn;
  // after somebody: it swings to where they were last seen, and then goes over the ground round there
  if (L.hand != null && !at) L.w += (clamp(wrap(L.hand - L.a) * 4, -L.rate, L.rate) - L.w) * Math.min(1, dt * 7);
  else if (at){ const d = wrap(Math.atan2(at.x, at.z) + Math.sin(L.t * 0.9) * 0.05 - L.a); L.w += (clamp(d * 3, -LAMP.chase, LAMP.chase) - L.w) * Math.min(1, dt * 5); } else L.w += (calm - L.w) * Math.min(1, dt * 1.2);
  L.a = wrap(L.a + L.w * dt); L.hot += ((at ? 1 : 0) - L.hot) * Math.min(1, dt * 2.5); L.lit = player.hp > 0 && !G.cutscene && !!inLight(playerPos()); put();
}
