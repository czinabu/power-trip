// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STRAFE: squared to the crosshair while you move (player/animation.js faces you, locomotion.js drops the sprint).
// Settings · STRAFE picks how ALT drives it, for every hero in every mode:
//   TOGGLE (the default): a press of ALT turns it on, the next turns it off. On a pad, LB is also the layer button,
//          so holding LB strafes while it is held (as it always has), and a quick tap of LB on its own toggles it.
//   HOLD:  strafe only while ALT (LB) is held down.
// In a one on one it comes on by itself (player/duel-strafe.js); in TOGGLE, ALT turns it off for that duel and on again.
import { G, keys, player } from '../state.js';
import { showBanner } from '../ui/banners.js';

// (the key alone: the training's strafe lesson asks for it)
export const strafeHeld = () => G.strafeMode === 'hold' ? !!keys['alt'] : !!(player.strafeLatch || player.padStrafe);
const dueling = () => !!player.duelStrafe && !player.duelStrafeOff;
// ...and a duel strafes by itself, one on one or locked on: squared to the foe, never turning your back (player/lockon.js)
export const strafing = () => strafeHeld() || !!player.focusOn || dueling();

export function toggleStrafe(){
  if (G.strafeMode === 'hold') return;
  const on = !(player.strafeLatch || (dueling() && !G.training));   // (training: its strafe lesson counts ALT's own strafe)
  player.strafeLatch = on && !(player.duelStrafe && !G.training);   // (in a duel ALT hands it back to the duel, so it ends with it)
  player.duelStrafeOff = !on && !!player.duelStrafe;
  showBanner('', on ? 'STRAFE ON' : 'STRAFE OFF', 0.6);
}

export function setStrafeMode(m){
  G.strafeMode = m === 'hold' ? 'hold' : 'toggle';
  player.strafeLatch = false;
  try { localStorage.setItem('sw_strafemode', G.strafeMode); } catch(e){}
  const v = document.getElementById('strafeval'); if (v) v.textContent = G.strafeMode.toUpperCase();
}
