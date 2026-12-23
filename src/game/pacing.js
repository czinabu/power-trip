// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PACING DIRECTOR: when a mission's next group of reinforcements comes. The numbers and the idea are in
// data/pacing.js. A pace goes round four moods:
//
//   build    groups come, quicker onto an empty field, slower onto a crowded one or a hurt hero
//   peak     the climb's last group is in: nobody else comes for a few seconds
//   ebb      still nobody, until the field is nearly clear
//   breath   the rest. Then the next climb opens at once
//
// Host only, like every spawn (a co-op guest is sent the foes: net/foes.js). Used by game/mission.js (holds, consoles,
// posts, escorts), game/infiltrate.js (after the alarm) and game/walker.js. A duel's own trickle keeps its plain clock.

import { player } from '../state.js';
import { maxHp } from '../player/helpers.js';
import { PACE } from '../data/pacing.js';

// first: s before the first group · base: what one of the objective's groups weighs (data/lineups.js costOf)
export const newPace = (first, base = 1) => ({ mood: 'build', t: first, n: 0, el: 0, sent: 0, base: base || 1, hold: 0, hurt: 0, hp: null, turned: null });

function feel(P, dt){
  const hp = player.downed ? 0 : player.hp / Math.max(1, maxHp());
  if (P.hp != null && hp < P.hp) P.hurt = Math.min(1, P.hurt + P.hp - hp);
  P.hp = hp;
  P.hurt = Math.max(0, P.hurt - dt / PACE.forget);
}
/* once a frame. o: { every: the objective's own s between groups · cap · alive: foes up or on their way ·
   last: true in the objective's last stretch }. True when the next group should be sent now; the caller sends it and
   says what it weighed (paceSent). P.turned is the mood it just changed to, for one frame (the banners read it). */
export function paceTick(P, dt, o){
  P.el += dt; P.turned = null;
  feel(P, dt);
  const cap = Math.max(1, o.cap), load = o.alive / cap;
  const turn = (m, t) => { P.mood = P.turned = m; P.hold = t; };
  if (o.last && P.mood !== 'build' && load <= 0.5){   // (the last stretch: up again, unless the field is still full)
    turn('build', 0); P.n = 0; P.t = 0; }
  if (P.mood === 'peak'){ if ((P.hold -= dt) <= 0) turn('ebb', PACE.ebbMax); return false; }
  if (P.mood === 'ebb'){
    if ((P.hold -= dt) <= 0 || o.alive <= PACE.ebbTo) turn('breath', PACE.breath[0] + (PACE.breath[1] - PACE.breath[0]) * Math.min(1, P.hurt / PACE.hurt));
    return false;
  }
  if (P.mood === 'breath'){ if ((P.hold -= dt) > 0) return false; turn('build', 0); P.n = 0; P.t = 0; }
  // build
  if (!o.last && P.n > 0 && (P.n >= PACE.climb || load >= PACE.peakAt)){ turn('peak', PACE.sustain); return false; }
  let rate = o.alive <= Math.max(1, cap * PACE.thin) ? PACE.thinRate : load >= PACE.busy ? PACE.busyRate : 1;
  if (P.hurt >= PACE.hurt) rate = Math.min(rate, 1) * PACE.hurtRate;
  if (P.sent || P.n) P.t -= dt * rate; else P.t -= dt;   // (the opening is the objective's own)
  if (P.t > 0 || o.alive >= cap) return false;
  if (P.sent > (P.el / Math.max(1, o.every) + PACE.borrow) * P.base) return false;   // never more than the clock would have sent
  P.t = o.every * PACE.close; P.n++;
  return true;
}
export function paceSent(P, cost){ P.sent += cost; }

/* ---------------- A WAVE'S SURGES ---------------- */
// one gate a surge (game/flow.js): the surge behind it stays off the field until it opens
export function gateOpen(g, dt, alive){
  if (g.open) return true;
  g.t += dt;
  if (g.t >= g.max || (g.t >= g.min && alive <= g.need)) g.open = true;
  return g.open;
}
