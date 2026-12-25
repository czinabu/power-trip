// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOLD F TO MOVE ON, high on the right, the way a scene has it (game/cutscene.js, .cs-skip): for a moment in play that has the
// whole picture to itself (body.handsfull, game/held.js) and can be walked past. The look is in styles/handwork.css.

import { inputKeys } from '../engine/gamepad.js';

// the same, where it is one of the HUD's own lines instead (k: how far the hold has got)
export const moveOnWords = (k = 0) => k > 0 ? 'MOVING ON ' + '▮'.repeat(Math.min(5, Math.ceil(k * 5))).padEnd(5, '▯') : inputKeys('HOLD F') + ' TO MOVE ON';
const ROUND = 50.27;   // px round the ring (r 8)
let el = null, up = false, said = '';
// called every frame: how far the hold has got (0 to 1), or null when there is nothing to move on from
export function moveOnHint(k){
  const on = k != null;
  if (!on && !up) return;
  if (!el){
    el = document.createElement('div'); el.id = 'moveon';
    el.innerHTML = '<svg viewBox="0 0 20 20"><circle class="bg" cx="10" cy="10" r="8"/><circle class="fg" cx="10" cy="10" r="8"/></svg><span></span>';
    document.body.appendChild(el);
  }
  if (on !== up){ up = on; el.classList.toggle('on', on); }
  if (!on) return;
  const text = inputKeys('HOLD F') + ' TO MOVE ON'; if (text !== said) el.lastChild.textContent = said = text;
  el.classList.toggle('holding', k > 0.12); el.querySelector('.fg').style.strokeDashoffset = (ROUND * (1 - Math.min(1, k))).toFixed(1);
}
