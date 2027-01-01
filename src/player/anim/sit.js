// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* SAT DOWN — on a crate, a bench or a step, `high` m off the floor he stands on. player.sit = { high } asks for it and null lets
   it go (the quiet scenes of the three stories: game/quiet.js); { lean } leans him forward (rad), { feet } says how far out his
   two feet are (rig units, left and right). His hands lie on his thighs until something else has them (player.touch:
   anim/touch.js), and { look } is his eyes on a point. Laid over whatever the body was doing, eased both ways
   (player/animation.js), for any hero. sitRig is the same for anybody else built like one (game/cast.js). */

import { player } from '../../state.js';
import { DIM } from '../model/rig.js';
import { ANK, solveLeg } from './gait.js';

export const SIT = { down: 1.5, up: 1.9, lean: 0.1, seat: 0.13 };   // per second: how fast down, and up · the trunk's lean (rad) · the hip joint's height over what he sits on (rig units)
const SCALE = 1.18, FEET = [0.5, 0.4];   // the hero model's scale (model/index.js): m → rig units
const smooth = (k) => k * k * (3 - 2 * k), to = (a, b, t) => a + (b - a) * t;
const lay = (J, x, y, z, s) => { J.rotation.x = to(J.rotation.x, x, s); J.rotation.y = to(J.rotation.y, y, s); J.rotation.z = to(J.rotation.z, z, s); };

// a rig sat on something `high` m up, s of the way there. size: the whole body's own scale · arms: how much of them this has
export function sitRig(R, vis, high, s, { lean = SIT.lean, feet = FEET, size = 1, arms = 1 } = {}){
  const J = high / (SCALE * size) + SIT.seat;
  R.hips.position.y = to(R.hips.position.y, J + 0.06, s); R.hips.position.x *= 1 - s; R.hips.position.z *= 1 - s;
  lay(R.hips, 0, 0, 0, s); if (vis) lay(vis, vis.rotation.x * (1 - s), vis.rotation.y, vis.rotation.z * (1 - s), 1);
  const low = [];   // (on a seat so high that his thighs slope down from it his arms go down with them, or his hands hang in the air before him)
  for (const [L, side, z] of [[R.legL, -1, feet[0]], [R.legR, 1, feet[1]]]){
    const [h, k, r, a] = solveLeg(z, -(J - ANK), 0.075 * side, 0);
    lay(L.hip, h, 0, r, s); lay(L.knee, k, 0, 0, s); lay(L.ank, a, 0, 0, s); low.push(Math.max(0, h + 1.5) * 0.67);
  }
  R.torso.rotation.x = to(R.torso.rotation.x, lean, s); R.torso.rotation.z *= 1 - s;
  if (arms > 0) for (const [A, side, n] of [[R.armL, -1, 0], [R.armR, 1, 1]]){ lay(A.sh, -0.52 + lean * 0.5 + low[n], -0.12 * side, 0.1 * side, s * arms); lay(A.el, -0.78, 0, -0.16 * side, s * arms); lay(A.wr, 0.2, 0, 0, s * arms); }
}
let high = 0.5;
export function sitPose(dt, vis, R){
  const Q = player.sit, want = Q ? 1 : 0, cur = player._sit || 0;
  const k = player._sit = Q && Q.now ? 1 : want > cur ? Math.min(1, cur + dt * SIT.down) : Math.max(0, cur - dt * SIT.up);
  if (Q) high = Q.high; if (k <= 0) return;
  sitRig(R, vis, high, smooth(k), Q || {});
}
