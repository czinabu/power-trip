// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PROFILE > KEEPSAKES: what this hero's story has left them (data/keepsakes.js, game/keepsakes.js). The six of their own story
// stand in a row, in the order the story leaves them, the ones still ahead in the dark and unnamed. The picked one is below,
// in your hands (drag it to turn it: ui/keepsake-view.js), with its history beside it. Under that, what they were given in
// a friend's story. The look: styles/heroes/keepsakes.css, on the shown hero's --hx-* tokens.
import { audioInit, S } from '../audio/sfx.js';
import { KEEPSAKE_WORDS as W } from '../data/keepsakes.js';
import { shelfOf, guestShelf, keepNews, seeKeepNews } from '../game/keepsakes.js';
import { runLive } from '../game/profile.js';
import { addProfileView, setProfile } from './profile-ui.js';
import { keepsakeShot, keepsakeView } from './keepsake-view.js';
import { openCeremony, mayHand } from '../game/ceremony.js';
import { svgIcon } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const keyOf = (k) => k.story + ':' + k.id;
const open = {}, news = {};   // per hero: the one in hand · what was new as the page came up
const list = (h) => [...shelfOf(h), ...guestShelf(h)];
const dayWord = (d) => new Date(d * 86400000 + 43200000).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- the pictures: one a tile, drawn a few at a time and kept until what they show changes ---------- */
const shots = new Map();
const shotKey = (k) => k.gear + (k.gear === 'saber' ? look : '');
let look = '';
function pic(k){ const u = shots.get(shotKey(k)); return u ? '<img alt="" src="' + u + '">' : ''; }
let timer = 0;
function drawTiles(h, box){
  clearTimeout(timer);
  const want = list(h).filter(k => k.got && !shots.has(shotKey(k)));
  const step = () => {
    const k = want.shift(); if (!k || !box.isConnected || !box.querySelector('.ks')) return;
    const c = keepsakeShot(k.story, k.gear, 176); shots.set(shotKey(k), c ? c.toDataURL('image/png') : '');
    const el = box.querySelector('[data-keep="' + keyOf(k) + '"] .pz-pic'); if (el && c && !el.querySelector('img')) el.insertAdjacentHTML('afterbegin', pic(k));
    timer = setTimeout(step, 30);
  };
  timer = setTimeout(step, 60);
}

/* ---------- drawn ---------- */
function tile(h, k){
  const key = keyOf(k), ask = !k.got && k.made;
  return '<button type="button" class="pz-tile' + (k.got ? ' won' : ask ? ' next' : '') + (key === open[h] ? ' sel' : '') + '" data-keep="' + key + '" aria-label="' + esc(k.got || ask ? k.name : W.waits) + '">' +
    '<span class="pz-pic">' + (k.got ? pic(k) : '') + svgIcon(k.got ? 'gem' : ask ? 'blade' : 'lock') + '</span>' +
    (news[h].includes(key) ? '<em class="pf-new">NEW</em>' : '') + '<b>' + esc(k.got || ask ? k.name : W.waits) + '</b></button>';
}
function detail(h){
  const k = list(h).find(x => keyOf(x) === open[h]); if (!k) return '';
  if (!k.got) return '<div class="ks-hold shut">' + svgIcon(k.made ? 'blade' : 'lock') + '</div><div class="ks-words"><h3>' + esc(k.made ? k.name : W.waits) + '</h3>' +
    (k.made ? '<p>' + esc(W.unbuilt) + '</p>' + (!mayHand() ? '<p class="pf-note">' + esc(W.notYet) + '</p>' : runLive() ? '<p class="pf-note">' + esc(W.notNow) + '</p>' : '<div class="pf-dact"><span class="btn pf-add" data-build="1">' + W.build + '</span></div>') : '<p>' + esc(W.waitsLine[h]) + '</p>') + '</div>';
  const who = (k.got.w || []).length ? 'With ' + k.got.w.map(esc).join(', ') : '';
  return '<div class="ks-hold"><canvas width="512" height="512" role="img" aria-label="' + esc(k.name) + '"></canvas><i>' + W.turn + '</i></div>' +
    '<div class="ks-words"><h3>' + esc(k.name) + '</h3><div class="ks-from">' + esc(k.where) + (k.got.d ? '<br>' + esc(dayWord(k.got.d)) : '') + (who ? '<br>' + who : '') + '</div>' +
    k.lines.map(t => '<p>' + esc(t) + '</p>').join('') + k.later.map(t => '<p class="ks-later">' + esc(t) + '</p>').join('') +
    (k.made && !runLive() ? '<div class="pf-dact"><span class="btn" data-build="1">' + W.again2 + '</span></div>' : '') + '</div>';
}
function col(h){
  const own = shelfOf(h), more = guestShelf(h), n = own.filter(k => k.got).length;
  if (!news[h]) news[h] = [...keepNews(h)];
  if (!open[h] || !list(h).some(k => keyOf(k) === open[h])){ const k = list(h).filter(k => news[h].includes(keyOf(k))).pop() || own.filter(k => k.got).pop() || own[0]; open[h] = keyOf(k); }
  return '<div class="pf-col pf-right ks">' +
    '<div class="ks-row"><div class="pz-line">' + own.map(k => tile(h, k)).join('') + '</div></div>' +
    '<div class="ks-det" aria-live="polite" data-n="' + n + '">' + detail(h) + '</div>' +
    (more.length ? '<div class="ks-row"><h4>' + W.others + '<em>' + W.othersLine + '</em></h4><div class="pz-line">' + more.map(k => tile(h, k)).join('') + '</div></div>' : '') + '</div>';
}

/* ---------- in hand ---------- */
let held = null;
function drop(){ if (held){ held.free(); held = null; } }
function hold(h, box){
  drop();
  const k = list(h).find(x => keyOf(x) === open[h]), c = box.querySelector('.ks-hold canvas');
  if (k && c) held = keepsakeView(c, k.story, k.gear);
}
addProfileView({ id: 'keeps', label: W.page, dot: (h) => keepNews(h).length > 0, col,
  shown(h, box){ look = localStorage.getItem('sw_custom') || ''; hold(h, box); drawTiles(h, box); },
  click(e, h, box){
    const t = e.target.closest('[data-keep]');
    if (t){
      audioInit(); S.uiClick(); open[h] = t.dataset.keep;
      const d = box.querySelector('.ks-det'); drop(); d.innerHTML = detail(h); d.classList.remove('enter'); void d.offsetWidth; d.classList.add('enter');
      for (const b of box.querySelectorAll('[data-keep]')) b.classList.toggle('sel', b.dataset.keep === open[h]);
      hold(h, box); return true;
    }
    if (e.target.closest('[data-build]')){ audioInit(); drop(); openCeremony(() => setProfile(true, 'keeps', 'jedi')); return true; }
    return !!e.target.closest('.ks-hold');
  },
  left(h){ drop(); clearTimeout(timer); if (news[h]) seeKeepNews(h); delete news[h]; delete open[h]; } });
