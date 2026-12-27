// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DUEL PLATE: one plate at the top of the screen for the named duellist you are facing, in place of the bars over
// its head. Its health is cut into the big hits it can still take (data/duel.js PERFECT.wound: each block is one perfect
// strike), the bar under it is how strained its guard is, the thin line its breath, and a word says when it is WINDED or
// OPEN. A final boss has his own bar (#bosswrap: boss/finale.js); his guard and breath hang under it. Every hero and a
// co-op guest see the same plate (enemies/duel.js duelMeters reads the host's snapshot).

import { shownName } from '../data/named-looks.js';
import { G, enemies, player } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { PERFECT } from '../data/duel.js';
import { DUEL_PLATE } from '../data/guard-rings.js';
import { plateFoe, duelMeters, partOf } from '../enemies/duel.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { DUEL_PARTS, PART_PLANS } from '../data/duel-parts.js';
import { formName } from '../enemies/foeform.js';

const el = document.createElement('div');
el.id = 'duelplate';
const HITS = Math.max(1, Math.round(1 / PERFECT.wound.named));
el.innerHTML = '<div class="dp-n"></div><div class="dp-hp">' + '<i><b></b></i>'.repeat(HITS) + '</div>' +
  '<div class="dp-g"><b></b></div><div class="dp-br"><b></b></div><div class="dp-w"></div>';
document.getElementById('bosswrap').after(el);
const name = el.querySelector('.dp-n'), hp = [...el.querySelectorAll('.dp-hp b')], strain = el.querySelector('.dp-g b'),
  breath = el.querySelector('.dp-br'), word = el.querySelector('.dp-w'), boss = document.getElementById('bosswrap');

let foe = null, lostAt = -9, last = '';
const nameOf = (e) => shownName(e.callName) || String(e.look || '').split(':').pop() || (ENEMY_TYPES[e.type] || {}).name || 'DUELLIST';
function pick(){
  const p = playerPos(); let best = null, bd = DUEL_PLATE.range;
  for (const e of enemies){
    if (e.dead || e.veil || !plateFoe(e) || e.state === 'spawn') continue;   // (veil: hiding among its echoes, game/twists/voices.js)
    let d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z);
    if (e === foe) d -= DUEL_PLATE.stick;   // (it stays on the one you are fighting)
    if (e === player.lockTarget) d = 0;
    if (d < bd){ bd = d; best = e; }
  }
  return best;
}
export function updateDuelPlate(){
  const on = G.mode === 'play' && !G.cutscene && !(G.duel && G.duel.pvp);
  const next = on ? pick() : null;
  if (next !== foe){
    // (it lingers a moment as the foe steps out of reach, so it doesn't blink at the edge)
    if (!next && on && foe && !foe.dead && enemies.includes(foe)){
      if (lostAt < 0) lostAt = G.gt;
      if (G.gt >= lostAt && G.gt - lostAt < DUEL_PLATE.linger) return draw();
    }
    if (foe) foe.plated = false;
    foe = next;
    if (foe) foe.plated = true;   // its bars over its head step aside (enemies/ai.js, enemies/duel.js, net/foes.js)
  }
  if (next) lostAt = -9;
  draw();
}
// a named duel's second part (data/duel-parts.js), or a master's change of form: how it fights now, for a few seconds
function partWord(e){
  const p = partOf(e), key = p.n ? (p.plan >= 0 ? 'p' + p.plan : e.ff) : '';
  if (e.plKey !== key){ e.plSay = e.plKey && key ? G.gt + DUEL_PARTS.say : 0; e.plKey = key; }
  if (!(G.gt < (e.plSay || 0))) return '';
  const plan = DUEL_PARTS.plans[PART_PLANS[p.plan]];
  return plan ? plan.name : 'NOW IN ' + formName(e.ff);
}
function draw(){
  el.classList.toggle('on', !!foe);
  if (!foe) return;
  const under = boss.style.display === 'block', m = duelMeters(foe);
  const f = Math.max(0, Math.min(1, foe.hp / (foe.maxHp || 1)));
  const n = nameOf(foe), w = m.open ? 'OPEN' : m.winded ? 'WINDED' : partWord(foe);
  el.classList.toggle('under', under);
  if (under) el.style.top = Math.round(boss.offsetTop + boss.offsetHeight + 4) + 'px'; else if (el.style.top) el.style.top = '';
  const key = [n, w, Math.round(f * 300), Math.round(m.strain * 100), m.tired > 0, m.breath == null ? '' : Math.round(m.breath * 100)].join('|');
  if (key === last) return;
  last = key;
  if (name.textContent !== n) name.textContent = n;
  if (word.textContent !== w) word.textContent = w;
  el.classList.toggle('winded', w === 'WINDED'); el.classList.toggle('open', w === 'OPEN');
  el.classList.toggle('part', !!w && !m.open && !m.winded);
  hp.forEach((b, i) => { b.style.width = Math.round(Math.max(0, Math.min(1, f / PERFECT.wound.named - i)) / (i === HITS - 1 ? (1 / PERFECT.wound.named - i) : 1) * 100) + '%'; });
  strain.style.width = Math.round(m.strain * 100) + '%';
  el.classList.toggle('near', m.tired > 0);   // orange: tired, cuts can slip in (data/duel-tire.js)
  breath.style.display = m.breath == null ? 'none' : '';
  if (m.breath != null) breath.firstChild.style.width = Math.round(m.breath * 100) + '%';
}
export const duelPlate = () => (foe ? { name: nameOf(foe), foe, ...duelMeters(foe) } : null);   // (tests and tools)
