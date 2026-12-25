// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THROWN BACK — a blow that sends the hero across the floor: `dist` metres along (dx, dz) in `time` seconds, fast off the
// mark and settling, with a hop to take the feet off the ground. It carries every hero the same way: an impulse on
// player.vel bleeds off at its own rate on the ground, in a Jedi's leap and under a jetpack, so the same shove moved one
// of them a step and another across the room. player/locomotion.js carries it; walls stop it as they stop any step.
// A dash or a roll breaks out of it, and so does being caught by something else (a hold, a ledge, a lock).

import { G, player } from '../state.js';
import { cancelSwing } from './jedi/combat.js';

export function throwHero(dx, dz, dist, time = 0.5, hop = 4){
  const l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l;
  if (!(dist > 0) || player.downed || player.mantle || player.hang || player.ride || player.saberLock) return;
  player.thrown = { x: x * dist, z: z * dist, t: 0, dur: time, done: 0, at: player.dashStartT };
  player.moveVel.set(0, 0, 0); player.vel.set(0, 0, 0);
  if (player.grounded) player.vy = Math.max(player.vy, hop);
  if (player.atkT > 0 || player.darkT > 0) cancelSwing();
  // he reels the way he's thrown, for as long as it lasts (player/animation.js)
  player.flinchT = player.flinchMax = Math.max(player.flinchT || 0, time * 0.9);
  player.flinchAt = G.gt; player.flinchDir = { x, z }; player.flinchHeavy = true;
}
// one frame of it (player/locomotion.js): the ground covered since the last
export function updateThrown(dt, pp){
  const T = player.thrown;
  if (!T) return;
  if (player.dashStartT !== T.at || player.downed || player.mantle || player.hang || player.saberLock || G.mode !== 'play'){ player.thrown = null; return; }
  T.t += dt;
  const k = Math.min(1, T.t / T.dur), f = 1 - (1 - k) * (1 - k), df = f - T.done;
  T.done = f;
  pp.x += T.x * df; pp.z += T.z * df;
  if (k >= 1) player.thrown = null;
}
