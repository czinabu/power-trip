// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// RECENTRING (Settings · CONTROLLER, off by default; numbers: data/gamepad.js RECENTRE). With the right stick at rest, the
// view comes gently round behind the way the hero is running, so a long run needs one thumb. engine/gamepad.js calls it
// with the frame's time while that stick rests, and with 0 the moment it is touched, so the player's own look always wins.
//
// ONLY WHILE TRAVELLING. A foe near, a lock, a guard, a shot, a strafe, the jetpack, the look button, a place's first picture:
// the view is the player's. It never tips the view up or down, and never swings round for a hero running at the camera.

import { G, shared, player } from '../state.js';
import { RECENTRE as R } from '../data/gamepad.js';
import { padMove } from './gamepad.js';
import { armed } from './calm-view.js';
import { inCombat } from '../player/mobility.js';
import { strafing } from '../player/strafe.js';
import { glancing } from '../game/glance.js';

let rest = 0;   // how long the view has been free to come round (s)
const smooth = (k) => k * k * (3 - 2 * k), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const theirs = () => G.mode !== 'play' || G.cutscene || G.duel || player.downed || player.dead || shared.opening.on || shared.look.on || shared.endCam
  || glancing() || strafing() || armed() || inCombat();

export function recentre(dt){
  if (!G.padRecentre || !dt || theirs()){ rest = 0; return; }
  const v = player.moveVel, speed = Math.hypot(v.x, v.z), going = padMove.on && speed >= R.still;
  rest = Math.min(going ? R.wait + R.ramp : R.wait, rest + dt);   // (standing still it only gets ready: each run eases into its turn)
  if (!going || rest <= R.wait) return;
  const off = wrap(Math.atan2(v.x, v.z) - G.yaw), a = Math.abs(off);
  if (a < R.from || a > R.back[1]) return;
  const back = a < R.back[0] ? 1 : 1 - smooth((a - R.back[0]) / (R.back[1] - R.back[0]));
  const turn = R.rate * Math.sin(Math.min(a - R.from, Math.PI / 2)) * back * smooth((rest - R.wait) / R.ramp) * Math.min(1, speed / 5);
  G.yaw += Math.sign(off) * Math.min(a - R.from, turn * dt);
}
