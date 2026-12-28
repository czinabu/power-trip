// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FEW SECONDS OF THE STORY WITH YOUR HANDS FULL: the hero stays yours, but both hands are on something, so nothing but F
// and the menus answers (shared.handsFull: engine/input.js), the fight's half of the HUD is down (styles/handwork.css), and the
// lens is whatever the story's file says it is (shared.endCam: engine/camera.js). One at a time.
//
//   holdHero(lens, { ride, ease })   ride: nothing in the world moves him either (shared.riding), for when he isn't on his own
//                              feet · ease: he stands the way he does in a scene (player/anim/ease.js), not ready for a fight
//                              · armed: what he has in his hands stays there · end(): called if a level starts under him (the pause menu's way out)
//   freeHero()                       what was in his hands is in them again

import { shared, player } from '../state.js';
import { cancelSwing } from '../player/jedi/combat.js';
import { freeHands, handsBack } from '../player/holster.js';
import { endRide } from '../player/ride.js';
import { hearing } from './hear.js';

let held = null;
export const heroHeld = () => !!held;
export function holdHero(lens, { ride = false, ease = false, armed = false, end = null } = {}){
  if (held) freeHero();
  endRide('cut'); shared.opening.stop();   // (off a cable, or between two stones: it has him now. And the lens: a place's first picture gives way to it)
  held = { hands: armed ? null : freeHands(), ride, end }; player.easy = ease; hearing(true);
  shared.handsFull = true; if (ride) shared.riding = true; shared.endCam = lens; document.body.classList.add('handsfull');
  player.firing = player.trigHeld = player.blockHeld = false; player.zoom = false; cancelSwing(); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0);
}
export function freeHero(){
  if (!held) return;
  handsBack(held.hands); player.easy = false; hearing(false); if (held.ride) shared.riding = false; held = null;
  shared.handsFull = false; shared.endCam = null; document.body.classList.remove('handsfull');
}
// another level is starting (game/flow.js): whatever had him lets go first
export function clearHeld(){ if (held && held.end) held.end(); }
