// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUESTLINE, top right in a hub (styles/heroes/questline.css): the steps to do at home as studs on one line down the edge of
// the screen, filled as they are done, with the step in hand in words and the guide's word on it under that. It opens as a
// step comes up; a few seconds later it folds to the step in hand, the other steps only their studs. game/hub-welcome.js
// says what is on it (shared.hubQuest), game/hub-quests.js keeps it, HOLD O shows it in full (ui/objective-view.js).

import { shared } from '../state.js';
import { inputKeys } from '../engine/gamepad.js';

const el = document.getElementById('questline'), hubPanel = document.getElementById('hubpanel');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const caps = (keys) => inputKeys(keys).split(' ').map(k => '<kbd>' + esc(k) + '</kbd>').join('');
let last = '';
export function renderQuestline(){
  const Q = shared.hubQuest, on = !!Q && !hubPanel.classList.contains('open');
  el.classList.toggle('on', on);
  if (!on) return;
  el.classList.toggle('open', Q.open);
  const html = (Q.title ? '<div class="ql-t">' + esc(Q.title) + '</div>' : '') + '<ol>' + Q.rows.map(r =>
    '<li class="' + (r.done ? 'done' : r.now ? 'now' : '') + '"><i></i><span>' + esc(r.task) + '</span>' + (!r.now ? '' :
      (Q.way ? '<p class="ql-way">' + (Q.keys ? caps(Q.keys) + ' ' : '') + esc(Q.way) + '</p>' : '') +
      (Q.say ? '<p class="ql-say"><b>' + esc(Q.who) + ':</b> ' + esc(Q.say) + '</p>' : '')) + '</li>').join('') + '</ol>';
  if (html !== last){ last = html; el.innerHTML = html; }
}
