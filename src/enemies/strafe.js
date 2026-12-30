// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STRAFING — how each kind of enemy moves round you while it is in attack range (numbers: data/foe-strafe.js). The chase
// asks `strafeSide` which way to step and folds it into its own steering (ai.js); while a shooter takes aim, or anyone has just
// attacked, the chase isn't running and `aimSteps` moves it. The host runs the foes, so a co-op guest sees the same steps.

import { enemies } from '../state.js';
import { rand } from '../utils.js';
import { players } from '../player/players.js';
import { FOE_STRAFE, PLAIN_STRAFE, STRAFE_FEEL as F } from '../data/foe-strafe.js';
import { navClearance } from './nav.js';
import { seesHero } from './firing.js';

export const strafeOf = (e) => FOE_STRAFE[e.type] || (e.t.ranged ? PLAIN_STRAFE.gun : PLAIN_STRAFE.blade);

// may it step that way? open floor, nobody there, not off its place in the firing line, and a shooter keeps its line to you
function open(e, S, ux, uz, hero, hx, hz){
  const p = e.group.position, x = p.x + ux * F.ahead, z = p.z + uz * F.ahead;
  if (!e.t.fly && navClearance(x, z) < F.room) return false;
  for (const o of enemies){
    if (o === e || o.dead) continue;
    const q = o.group.position, d = Math.hypot(q.x - x, q.z - z);
    if (d < F.crowd && d < Math.hypot(q.x - p.x, q.z - p.z)) return false;   // (nearer than now: stepping away from one is fine)
  }
  if (e.t.fly){   // round you only so far (ux, uz: along the arc)
    const s = e.sf, a = Math.atan2(x - hx, z - hz), now = Math.atan2(p.x - hx, p.z - hz), off = b => Math.abs(Math.atan2(Math.sin(b - s.from), Math.cos(b - s.from)));
    if (s.from == null || off(now) > F.arc + 0.6) s.from = now;   // (you moved: it starts from here)
    return off(a) < F.arc || off(a) < off(now);
  }
  if (!e.t.ranged) return true;
  const at = e.firing;
  if (at){ const d = Math.hypot(at.x - x, at.z - z); if (d > S.wander * 0.85 && d > Math.hypot(at.x - p.x, at.z - p.z)) return false; }
  return !hero || seesHero(x, z, p.y, hero);
}

/* one frame of its rhythm. (tx, tz): toward whoever it faces · `hero` when that is a hero. Gives the side it steps to: 1, -1,
   or 0 while it stands. (side 1 runs along (-tz, tx)) */
export function strafeSide(e, dt, tx, tz, hero){
  const S = strafeOf(e), s = e.sf || (e.sf = { side: Math.random() < 0.5 ? 1 : -1, t: rand(S.go[0], S.go[1]), on: true, step: Math.random() < (S.step || 0), look: 0, shut: false, x: 0, z: 0 });
  if ((s.t -= dt) <= 0){
    if (s.on && S.stop[1] > 0){ s.on = false; s.t = rand(S.stop[0], S.stop[1]); }
    else { s.on = true; s.step = Math.random() < (S.step || 0); s.t = rand(S.go[0], S.go[1]) * (s.step ? F.short : 1); if (Math.random() < S.turn) s.side *= -1; }
    s.look = 0;
  }
  if (!s.on) return 0;
  const at = e.t.fly && (hero || e.hero || players[0]).pos, hx = at ? at.x : 0, hz = at ? at.z : 0;
  if ((s.look -= dt) <= 0){
    s.look = F.look; s.shut = false;
    if (!open(e, S, -tz * s.side, tx * s.side, hero, hx, hz)){ s.side *= -1; s.shut = !open(e, S, -tz * s.side, tx * s.side, hero, hx, hz); if (s.shut) s.look = F.shut; }
  }
  return s.shut ? 0 : s.side;
}

// how fast it goes, × its run: its own pace, or a true sidestep's
export const strafePace = (e, pace) => e.sf && e.sf.on && e.sf.step ? Math.min(pace, F.side / e.spd) : pace;

/* its feet outside the chase. `after`: it has fired or swung; else it is taking aim, `left` s from the shot */
export function aimSteps(e, dt, tx, tz, hero, after, left, mul){
  const S = strafeOf(e), k = after ? S.after : left > S.plant ? S.aim : 0;
  if (!k && !(e.sf && (e.sf.x || e.sf.z))) return;
  const side = k ? strafeSide(e, dt, tx, tz, hero) : 0, s = e.sf, p = e.group.position;
  let wx = -tz * side, wz = tx * side;
  if (after && side && S.back && !s.step && (e.t.fly || navClearance(p.x - tx * F.ahead, p.z - tz * F.ahead) > F.room)){ wx -= tx * S.back; wz -= tz * S.back; }
  const l = Math.hypot(wx, wz) || 1, v = e.spd * strafePace(e, S.pace * k) * mul;
  const dx = wx / l * v - s.x, dz = wz / l * v - s.z, d = Math.hypot(dx, dz);
  if (d > 1e-4){ const a = Math.min(1, F.accel * dt / d); s.x += dx * a; s.z += dz * a; }
  p.x += s.x * dt; p.z += s.z * dt;
  if (s.x * s.x + s.z * s.z > 0.1) e.walking = true;
}
// in and out of the chase its feet carry their speed over (ai.js, before the state runs)
export function carrySteps(e, chasing){
  const s = e.sf;
  if (!s || !e.mv || e.fw) return;
  if (chasing){ if (s.own){ e.mv.x = s.x; e.mv.z = s.z; s.own = false; } }
  else if (!s.own){ if (!e.t.ranged){ s.x = s.z = 0; s.own = true; return; }   // (a blade plants to swing)
    const v = Math.hypot(e.mv.x, e.mv.z), k = v > 2.5 ? 2.5 / v : 1; s.x = e.mv.x * k; s.z = e.mv.z * k; s.own = true; }
}
// something else has hold of it (a stagger, a shove): it starts again from a standstill
export function dropSteps(e){ if (e.sf) e.sf.x = e.sf.z = 0; }
