// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR TEAM: what each player did best in a shared run, and a THANK button on every friend's line (game/commendations.js has
// the lines, data/commendations.js the words). It stands
//   · on the results screen, at the head of the fight's column (a won mission or raid, a campaign's end, Survival's end);
//   · on the upgrade page as a campaign chapter closes, at the head of its left column (or, when that chapter had nothing to
//     upgrade, on the next chapter's card).
// PROFILE > OVERVIEW keeps the last few thanks a hero was given (friendsTile), and only once there are any.
// A run played alone never shows it. The look: styles/heroes/commendations.css, on the hero's --hx-* tokens.

import { G } from '../state.js';
import { S, audioInit } from '../audio/sfx.js';
import { COMMEND, COMMEND_WORDS as W, STOOD, deedOf } from '../data/commendations.js';
import { onSheet, sheetNow, chapterSheet, sayRow, canThank, thank, onThanks } from '../game/commendations.js';
import { profileOf, saveProfile } from '../game/profile.js';
import { missionTitle } from '../game/mission.js';
import { chapterOrder } from '../data/campaign.js';
import { upToast } from '../game/upgrades.js';
import { seatCss } from './coop-marks.js';
import { overlay } from './menus.js';
import { addHomeTile, addRunBlock, refreshRunTree, runTreeOpen } from './profile-ui.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const emblem = (hero) => { const e = document.querySelector('#hero-' + hero + ' .hi'); return '<span class="cm-emb"><svg viewBox="0 0 64 64" aria-hidden="true">' + (e ? e.innerHTML : '') + '</svg></span>'; };

/* ---------------- THE BLOCK ---------------- */
const box = document.createElement('section'); box.className = 'cm-box';
function rowHtml(r, me){
  const mine = r.slot === me;
  const by = [...r.by].filter(([s]) => mine || s !== me).map(([, name]) => name);   // (your own is on the button)
  const thanks = by.length ? '<em class="cm-by">♥ ' + esc(mine ? W.by(list(by)) : W.also(list(by))) + '</em>' : '';
  const btn = mine || (r.gone && !r.by.size) ? '' : canThank(r) ? '<div class="btn cm-btn" data-thank="' + r.slot + '" role="button" aria-label="Thank ' + esc(r.name) + '">' + W.thank + '</div>'
    : r.mineGiven ? '<span class="cm-done">✓ ' + W.thanked + '</span>' : '';
  return '<li class="' + (mine ? 'me' : '') + (by.length ? ' got' : '') + '" style="--seat:' + seatCss(r.slot) + '">' + emblem(r.hero) +
    '<div class="cm-tx"><h5><b>' + esc(mine ? W.you : r.name) + '</b>' + esc(deedOf(r.k).name) + '</h5><p>' + esc(sayRow(r)) + '</p>' + thanks + '</div>' + btn + '</li>';
}
function draw(sheet){
  const order = [...sheet.rows].sort((a, b) => (a.slot === sheet.me) - (b.slot === sheet.me));   // (friends first, your own line last)
  box.innerHTML = '<h3>' + W.head + '</h3><ul>' + order.map(r => rowHtml({ ...r, mineGiven: sheet.thanked.has(r.slot) }, sheet.me)).join('') + '</ul>';
}
box.addEventListener('click', (e) => {
  const b = e.target.closest('[data-thank]'); if (!b) return;
  e.stopPropagation(); audioInit();
  if (thank(+b.dataset.thank)) S.reward(0);
});

/* ---------------- WHERE IT STANDS ---------------- */
const onResults = () => (overlay.classList.contains('st-victory') || overlay.classList.contains('st-dead')) && overlay.classList.contains('paid');
function place(){
  const sheet = sheetNow(), fight = document.querySelector('#runsummary .rs-fight');
  if (!sheet || !onResults() || !fight){ if (box.closest('#runsummary')) box.remove(); return; }
  draw(sheet);
  if (box.parentNode !== fight) fight.prepend(box);
}
document.addEventListener('overlaystate', place);
// a chapter's lines, once: on the upgrade page as it closes, or on the next chapter's card when it had nothing to upgrade
let paged = null;   // the lines that have had their upgrade page, or their card
const seen = () => box.isConnected && box.offsetParent !== null;
addRunBlock(() => { const sheet = G.chapter >= 0 && chapterSheet(); if (!sheet) return null; paged = sheet; draw(sheet); return box; });
function onCard(){
  const sheet = G.chapter >= 0 && chapterSheet(), at = document.querySelector('#chapcard.open .cc-brief .cc-btns');
  if (!sheet || !at || sheet === paged) return;
  paged = sheet; draw(sheet); at.before(box);
}
window.addEventListener('chapcard-open', onCard);
onSheet((sheet) => { if (runTreeOpen()) refreshRunTree(); else if (seen() && sheet && sheet.given && !onResults()) draw(sheet); else { place(); onCard(); } });

/* ---------------- THE THANKS YOU KEEP ---------------- */
onThanks((x, hero) => {
  const p = profileOf(hero); (p.thanks ||= []).unshift(x); p.thanks.length = Math.min(p.thanks.length, COMMEND.keep); saveProfile();
  if (seen()){ S.reward(1); return; }
  upToast(W.note(x.by), lineOf(x) + '.', 'mast');   // (the results are behind you already: a note in the corner)
});
const lineOf = (x) => { const s = deedOf(x.k).say(x.n, x.me || x.k === STOOD.id ? 'them' : x.b || ''); return 'You ' + s.charAt(0).toLowerCase() + s.slice(1); };
// where it was, from the run's own key (game/payoff.js)
function whereOf(key, hero){
  const [k, a, b] = String(key).split(':');
  if (k === 'm') return missionTitle(a, hero);
  if (k === 'ch'){ const c = chapterOrder(null, a).find(x => x.id === b); return c ? (typeof c.title === 'object' ? c.title[hero] || Object.values(c.title)[0] : c.title) : 'THE CAMPAIGN'; }
  return k === 'e' ? 'SURVIVAL' : 'THE CAMPAIGN';
}
export function friendsTile(hero){
  const got = (profileOf(hero).thanks || []).slice(0, 4); if (!got.length) return '';
  return '<div class="pf-tile cm-tile"><h4>' + W.tile + '</h4><ul>' + got.map(x => '<li>' + emblem(x.h) + '<div><b>' + esc(x.by) + '</b><p>' + esc(lineOf(x)) + '</p></div><span>' + esc(whereOf(x.at, hero)) + '</span></li>').join('') + '</ul></div>';
}
addHomeTile(friendsTile);
