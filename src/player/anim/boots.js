// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BOOTS FIRST (data/teachings.js), the legs: the knees drawn up as the line takes him, both boots out ahead of him over
// the last few metres, driven through at the kick, then folded under him as he springs off. The arm and the lean:
// anim/gadgetpose.js 'fly' and 'stomp'. player.boots is set by player/teachings/mando.js.
import { player } from '../../state.js';
import { poseLegs } from './agility.js';

const TUCK = [-1.9, 2.1, -1.75, 2.15, 0.06], OUT = [-1.42, 0.5, -1.35, 0.55, 0.05], KICK = [-1.62, 0.02, -1.56, 0.02, 0.07], FOLD = [-1.55, 1.9, -1.3, 1.75, 0.1];
const KICKED = 0.14, DONE = 0.5;   // s after the hit: the legs held through it, and the whole move over
// true when it posed them
export function bootsLegs(dt, R, dr){
  const b = player.boots; if (!b) return false;
  if (player.grounded && b.t > 0.15 || (b.hit < 0 && !player.grappleActive)){ player.boots = null; return false; }
  b.t += dt;
  if (b.hit >= 0 && (b.hit += dt) > DONE){ player.boots = null; return false; }
  poseLegs(R, dr, b.hit >= 0 ? b.hit < KICKED ? KICK : FOLD : b.near ? OUT : TUCK, 1, b.hit >= 0 && b.hit < KICKED ? 60 : 20);
  return true;
}
