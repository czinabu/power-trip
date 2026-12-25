// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DARTH VEXIS'S BLADE, PUT OUT AND LIT AGAIN. He puts it out with the lights, and lit again it is the first thing there is to
// see by (boss/vexis-turns.js); and for his last storm he puts it away altogether (boss/vexis-storm.js). Looks only, on the foe
// himself or, on a co-op partner's screen, the puppet of him.

import { clamp } from '../utils.js';
import { bladesOf, fit } from '../game/duel-draw.js';
import { S } from '../audio/sfx.js';

const TIME = { out: 0.16, lit: 0.24 };   // s it takes to go back into the hilt, and to run up out of it
const all = new WeakMap();   // foe → { hilt, list (its blade's meshes), k (how much of it is out, 0..1), to, gone (the hilt is off his hand too) }

function of(e){
  const hilt = e.group && e.group.userData.saber; if (!hilt) return null;
  let B = all.get(e);
  if (!B || B.hilt !== hilt) all.set(e, B = { hilt, list: bladesOf(hilt), k: 1, to: 1, gone: false });
  return B;
}
// gone: the hilt goes from his hand with it
export function bladeOut(e, gone = false){
  const B = of(e); if (!B) return;
  if (B.to) S.retract('dark', e.group.position, true);
  B.to = 0; B.gone = gone; e.unlit = true;   // (unlit: a blade that is out already doesn't gutter as he falls: boss/vexis.js)
  if (gone && !B.k) hilt(B, false);
}
export function bladeBack(e){
  const B = all.get(e); if (!B || B.to) return;
  B.to = 1; B.gone = false; e.unlit = false; hilt(B, true);
  S.ignite('dark', e.group.position, true);
}
const hilt = (B, on) => { B.hilt.visible = on; };
export function bladeFrame(e, dt){
  const B = all.get(e); if (!B || B.k === B.to) return;
  B.k = clamp(B.k + (B.to ? dt / TIME.lit : -dt / TIME.out), 0, 1);
  fit(B.list, B.k);
  if (B.gone && !B.k) hilt(B, false);
}
// how much of it is lit, 0..1 (its light in the dark: boss/vexis-dark.js)
export const bladeLit = (e) => { const B = all.get(e); return B ? B.k : 1; };
