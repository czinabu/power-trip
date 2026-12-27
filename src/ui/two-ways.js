// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWO WAYS TO ANSWER, in a scene that is in your hands (game/in-hand.js): a press of the blade (LMB, or E), or F held. The same
// prompt a beaten boss gets (boss/last-blow.js, styles/last-blow.css), and the same care that the mash that got you here never
// answers for you: a press counts once the prompt has been up a moment and the button has been still a beat.
//
//   askTwo({ strike, spare }, dt) → 'strike' | 'spare' | null    every frame while it is being asked (the two are its labels)
//   dropTwo()                                                     it isn't any more

import { G, keys } from '../state.js';
import { clamp } from '../utils.js';
import { LAST_BLOW as LB } from '../data/last-blow.js';
import { inputKeys } from '../engine/gamepad.js';
import { INTERACT_KEY } from '../game/interact.js';

let on = null, lastPress = 0;   // { t, hold, hit, key }
const now = () => performance.now() / 1000, el = () => document.getElementById('lastblowp');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function press(){
  const t = now(), still = t - lastPress; lastPress = t;
  if (on && G.mode === 'play' && !G.paused && !G.cardUp && (on.t >= LB.patience || on.t >= LB.ready && still >= LB.quiet)) on.hit = true;
}
document.addEventListener('mousedown', (e) => { if (e.button === 0) press(); }, true);
window.addEventListener('keydown', (e) => { if (!e.repeat && e.key && e.key.toLowerCase() === 'e') press(); }, true);

export function askTwo(words, dt){
  const box = el(), key = inputKeys('LMB') + words.strike + words.spare;
  if (!on) on = { t: 0, hold: 0, hit: false, key: '', held: true };
  on.t += dt; if (!keys.f) on.held = false;   // (F still down from going past something: it has to be let go first)
  on.hold = keys.f && !on.held && on.t > LB.ready * 0.5 ? on.hold + dt : Math.max(0, on.hold - dt * 3);
  if (box){
    if (on.key !== key){
      on.key = key;
      box.innerHTML = '<div class="lbw-o"><kbd>' + esc(inputKeys('LMB')) + '</kbd><span>' + esc(words.strike) + '</span></div>' +
        '<div class="lbw-o"><small>HOLD</small><kbd>' + esc(inputKeys(INTERACT_KEY)) + '</kbd><span>' + esc(words.spare) + '</span><i></i></div>';
    }
    box.classList.add('on'); const b = box.querySelector('i'); if (b) b.style.width = (clamp(on.hold / LB.hold, 0, 1) * 100).toFixed(1) + '%';
  }
  const said = on.hit ? 'strike' : on.hold >= LB.hold ? 'spare' : null;
  if (said) dropTwo();
  return said;
}
export function dropTwo(){ if (!on) return; on = null; const box = el(); if (box) box.classList.remove('on'); }
