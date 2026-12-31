// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A RIDE: something else has the hero's feet for a moment: the winch up a mast and the cable to the next one
// (game/routes/highline.js), the leap from one raised stone to another (game/routes/forcepath.js). No steering, no gravity
// and no collision until it lets go. The hands stay his own, so a shot or a cut still goes.
//   player.ride = { kind, t, step(r, dt, pp, want, moving) → true once it's done, off(r, why) → however it ended,
//                   still: he stands on it, and it does the going (a ship's deck: game/vell-ship.js),
//                   jump(r) → SPACE pressed on it, ground: the height the pose measures from, line: a Vector3 the left hand
//                   is on (anim/gadgetpose.js), vx, vy, vz: how fast it's carrying him }

import { G, player } from '../state.js';

/* a hero on the Force path fights with its stones (game/routes/forcepath.js fills these in). kick: E, true when it took the
   press · push: a Force Push has just gone out along `aim` */
export const stoneMoves = { kick: () => false, push: () => {} };

export function startRide(r){
  endRide('next');
  player.wallRun = player.hang = player.mantle = player.flip = player.thrown = player.cover = null;
  player.gliding = player.jetActive = player.hovering = player.boosting = player.sprinting = false;
  player.slideT = 0; player.vy = 0; player.grounded = false;
  player.vel.set(0, 0, 0);
  return player.ride = { t: 0, vx: 0, vy: 0, vz: 0, hero: G.hero, ...r };
}
// why: 'done' it got there · 'jump' SPACE · 'cut' something else took the body (a slam, a blow that downs him, a scene)
export function endRide(why = 'done'){
  const r = player.ride;
  if (!r) return;
  player.ride = null;
  if (r.off) r.off(r, why);
}

/* one frame of it, in place of his own movement (player/locomotion.js updateMovement). False: something else took him, and
   he moves by himself from this frame on */
export function rideStep(dt, pp, want, moving){
  const r = player.ride;
  if (r.hero !== G.hero || (!r.keep && (player.downed || player.slamming || player.saberLock || player.airCut))){   // (keep: a speeder, which nothing on foot takes from under him: speeder/drive.js)
    endRide('cut'); return false; }
  if (!(dt > 0)) return true;
  const x = pp.x, y = pp.y, z = pp.z;
  r.t += dt;
  player.grounded = false; player.vy = 0; player.slideT = 0;
  player.vel.set(0, 0, 0);
  if (player.kickT > 0) player.kickT -= dt;
  const done = r.step(r, dt, pp, want, moving);
  r.vx = (pp.x - x) / dt; r.vy = (pp.y - y) / dt; r.vz = (pp.z - z) / dt;
  if (player.ride !== r) return true;
  if (r.kind === 'bike' || r.still){ player.moveVel.set(0, 0, 0); player.grounded = true; return true; }
  player.moveVel.set(r.vx, 0, r.vz);   // (what the pose, the camera and whoever aims at him read)
  if (r.kind === 'leap') player.vy = r.vy;   // (posed as any jump is)
  if (done) endRide('done');
  return true;
}
// SPACE (player/movement.js doJump): true when the ride dealt with the press
export function rideJump(){
  const r = player.ride;
  return !!r && (!r.jump || r.jump(r) !== false);
}
