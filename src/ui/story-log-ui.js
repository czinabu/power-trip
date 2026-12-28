// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STORY LOG: the pause screen's page of everything said so far (game/story-log.js), newest at the bottom, where it opens.
import { storyLog } from '../game/story-log.js';

const panel = document.getElementById('storylog'), list = document.getElementById('lglist');
const add = (to, tag, cls, text) => { const el = document.createElement(tag); el.className = cls; el.textContent = text; to.appendChild(el); return el; };
function render(){
  list.textContent = '';
  if (!storyLog.length) add(list, 'p', 'lg-none', 'Nobody has said anything yet. Lines from the story show up here as you hear them.');
  for (const s of storyLog){
    add(list, 'h4', 'lg-at', s.place);
    for (const l of s.lines){ const r = add(list, 'p', 'lg-line', ''); if (l.who){ const b = add(r, 'b', '', l.who); if (l.via) b.dataset.via = l.via; } add(r, 'span', '', l.say); }
  }
}
export function setStoryLog(open){
  panel.classList.toggle('open', open);
  if (open){ render(); const p = panel.querySelector('.howto-panel'); p.scrollTop = p.scrollHeight; }
}
document.getElementById('logBtn').addEventListener('click', (e) => { e.stopPropagation(); setStoryLog(true); });
document.getElementById('logclose').addEventListener('click', (e) => { e.stopPropagation(); setStoryLog(false); });
panel.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === panel) setStoryLog(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) setStoryLog(false); });
