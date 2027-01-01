// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A CONTROLLER ON THE STICK (flight/flight.js): the right stick turns her, the left one is the throttle and the side
// thrusters. It takes the pad whole while she can be flown, and leaves it to the menus while the map or the pause screen is up.

import { G } from '../state.js';
import { padHooks, sendKey } from '../engine/gamepad.js';
import { flown, padHeld, dropHands } from './keys.js';
import { fightOn } from './fight.js';

const bend = (v, d) => Math.abs(v) < d ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - d) / (1 - d), 1.4);
let before = null;
export function onPad(btn, down, lx, ly, rx, ry){
  const P = padHeld;
  if (!flown.live()){ dropHands(); return false; }   // (paused, or the map is up: the menus have it)
  if (down(9)){ sendKey('tab', true); sendKey('tab', false); return true; }
  const sx = bend(rx, 0.12) * G.padSens, sy = bend(ry, 0.12) * G.padSens * (G.padInvert ? -1 : 1), on = sx || sy;
  if (on || P.on){ flown.stick.x = sx; flown.stick.y = sy; } P.on = !!on;
  P.thr = -bend(ly, 0.25); P.x = bend(lx, 0.25); P.y = (btn[12] ? 1 : 0) - (btn[13] ? 1 : 0); P.roll = (btn[4] ? 1 : 0) - (btn[5] ? 1 : 0);
  const F = fightOn(); P.fire = F && btn[7]; P.boost = F ? btn[0] : btn[7]; P.drift = btn[6]; P.brake = btn[2];   // (in a fight the trigger is the guns', and A is the boost)
  if (F && (down(11) || down(3))) flown.act('pick'); else
  if (down(0)) flown.act('go'); else if (down(3) || down(8)) flown.act('map'); if (down(1)) flown.act('leave');
  return true;
}
export function takePad(){ before = padHooks.own; padHooks.own = onPad; }
export function givePad(){ if (padHooks.own === onPad) padHooks.own = before; before = null; }
