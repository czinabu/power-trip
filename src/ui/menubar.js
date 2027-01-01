// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MENU BAR: one bar along the top that ties every menu together (styles/heroes/home.css, docs/hero-ui.md "The menus").
//   · on the home screen it is the four tabs: PLAY · HERO · ONLINE · SYSTEM (ONLINE is the co-op panel)
//   · with a page open (from home, the pause screen or the results) it is that page and its neighbours, so the look, the
//     bench, mastery, the profile and the codex are one row, and settings, controls, saves and the roadmap another
// Q / E (a pad's LB / RB) turn it, 1 2 3 (LT / RT) change hero on the home screen, Esc (B) goes back one step.
// It opens nothing itself: every tab presses the button that page always had, so each page keeps its own file and rules.

import { G, asSix, recordOf } from '../state.js';
import { overlay, menuTab, setMenuTab, menuStep, isMenuState, showMenuStep } from './menus.js';
import { closeMissionPage } from './missions-ui.js';
import { closeCustomizer } from './customizer.js';
import { closeBuilder, builderOpen } from '../game/ceremony.js';
import { closeKitBench, kitBenchOpen } from './kitbench.js';
import { setCodex } from './codex-ui.js';
import { setProfile } from './profile-ui.js';
import { setRoadmap } from './roadmap.js';
import { forgeVisit } from './hub-ui.js';
import { BENCH_BUTTON } from '../data/hero-benches.js';
import { pad } from '../engine/gamepad.js';
import { S, audioInit } from '../audio/sfx.js';

const $ = (id) => document.getElementById(id);
const open = (id) => $(id).classList.contains('open');
const press = (sel) => { const el = document.querySelector(sel); if (el) el.click(); };

/* ---------- the pages: the button that opens each, how to tell it is open, how it closes ---------- */
const PAGES = {
  look:     { tab: 'hero', btn: 'cztoggle', name: () => 'APPEARANCE', on: () => overlay.classList.contains('customizing'), close: closeCustomizer },
  bench:    { tab: 'hero', btn: 'wbBtn', name: () => BENCH_BUTTON[G.hero] || 'SABER', on: () => builderOpen() || kitBenchOpen(), close: () => { closeBuilder(); closeKitBench(); } },
  // (BEFORE THE FIGHT is the same panel on the way into a run: it has a FIGHT button, and is no page of the menu)
  mastery:  { tab: 'hero', btn: 'formsBtn', name: () => G.hero === 'jedi' ? 'MASTERY' : 'ARMORY', on: () => open('forms') && !document.querySelector('#forms [data-go]'), close: () => press('#forms .howto-x') },
  profile:  { tab: 'hero', btn: 'pfBtn', name: () => 'PROFILE', on: () => open('profile') && !G.skillSelect, close: () => setProfile(false) },
  codex:    { tab: 'hero', btn: 'cxtoggle', name: () => 'CODEX', on: () => open('codex'), close: () => setCodex(false) },
  coop:     { tab: 'online', btn: 'mode-coop', name: () => 'ONLINE', on: () => open('coop'), close: () => press('#coopclose') },
  settings: { tab: 'system', btn: 'settoggle', name: () => 'SETTINGS', on: () => open('settings'), close: () => press('#setclose') },
  controls: { tab: 'system', btn: 'ctltoggle', name: () => 'CONTROLS', on: () => open('howto'), close: () => press('#howtoclose') },
  log:      { tab: 'hero', btn: 'logBtn', name: () => 'STORY LOG', on: () => open('storylog'), close: () => press('#logclose') },
  files:    { tab: 'system', btn: 'filesBtn', name: () => 'SAVE FILES', on: () => open('files'), close: () => press('#filesclose') },
  roadmap:  { tab: 'system', btn: 'rmtoggle', name: () => 'ROADMAP', on: () => open('roadmap'), close: () => setRoadmap(false) },
};
const HOME_ONLY = new Set(['look', 'bench', 'files', 'roadmap']);   // (between runs only: their buttons are not on the pause screen)
const pageNow = () => Object.keys(PAGES).find(k => PAGES[k].on()) || null;
const row = (tab) => Object.keys(PAGES).filter(k => PAGES[k].tab === tab && !(k === 'bench' && asSix()) && (isMenuState() ? k !== 'log' : !HOME_ONLY.has(k) && getComputedStyle($(PAGES[k].btn)).display !== 'none'));
// the overlay's own questions (leave the run? train first?) and the way into a fight: nothing turns while one is up
const asking = () => /\b(confirming|newconfirming|exitconfirming|asktrain)\b/.test(overlay.className) || open('readcard') || open('saves') || open('armory') || (open('forms') && !PAGES.mastery.on());
const shown = () => overlay.style.display !== 'none' && getComputedStyle(overlay).display !== 'none';

/* ---------- what each tile is for, under its name on the HERO and SYSTEM tabs ---------- */
const SAYS = {
  cztoggle: { jedi: 'Face, robes and colours', mando: 'Helmet, armour and colours', trooper: 'Armour, markings and colours' },
  wbBtn:    { jedi: 'Build your lightsaber', mando: 'Forged parts, signet and vambraces', trooper: 'Gear, power pack and squad specialist' },
  formsBtn: { jedi: 'Saber forms and the Force', mando: 'Your guns, their moves and ranks', trooper: 'Your guns, their moves and ranks' },
  pfBtn: 'Your rank, cards and rewards', cxtoggle: 'Everyone you have met',
  settoggle: 'Sound, keys, camera, text, feel', ctltoggle: 'Keys and controller buttons', filesBtn: 'Switch, back up or start a file',
  rmtoggle: 'What is new and what is next', exitBtn: 'Close the game',
};
function dressTiles(){
  for (const id in SAYS) $(id).dataset.says = typeof SAYS[id] === 'string' ? SAYS[id] : SAYS[id][recordOf()] || SAYS[id].jedi;
  $('fsBtn').dataset.says = 'Fill the whole screen';
  const card = $('hero-' + recordOf()); if (!card) return;
  $('hpName').textContent = card.querySelector('.hn').textContent;
  $('hpRole').textContent = card.querySelector('.hrole').textContent;
  $('herobio').innerHTML = card.querySelector('.hd').innerHTML;
}

/* ---------- drawing ---------- */
const bar = $('menubar'), tabsEl = $('mbtabs'), pagesEl = $('mbpages');
const flag = (el, c, on) => { if (el.classList.contains(c) !== on) el.classList.toggle(c, on); };
let drawn = '';
function draw(){
  const p = pageNow(), home = isMenuState(), online = p === 'coop';
  // (a page opened from inside a hub goes back to where you stood when it closes: ui/hub-ui.js, menus.js hubOpenPanel)
  const visiting = overlay.classList.contains('hubpage') || forgeVisit();
  const up = shown() && !visiting && (home || !!p) && !G.skillSelect;
  flag(overlay, 'nav-on', up);
  flag(overlay, 'nav-page', up && !!p);
  const pages = up && p && !(home && online);   // (ONLINE from home is itself one of the four tabs)
  flag(bar, 'pages', !!pages);
  const at = online ? 'online' : p ? PAGES[p].tab : menuTab();
  for (const t of tabsEl.children) flag(t, 'on', t.dataset.tab === at);
  if (pages){
    const list = row(PAGES[p].tab), key = [home, menuTab(), p, recordOf(), list].join('|');
    if (key !== drawn){
      drawn = key;
      $('mbback').textContent = '‹ ' + (home && menuTab() === PAGES[p].tab ? PAGES[p].tab.toUpperCase() : overlay.classList.contains('st-pause') ? 'PAUSED' : 'BACK');
      pagesEl.innerHTML = list.map(k => '<div class="mb-tab' + (k === p ? ' on' : '') + '" data-page="' + k + '">' + PAGES[k].name() + '</div>').join('');
      const on = pagesEl.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  } else drawn = '';
  flag(tabsEl.querySelector('[data-tab=system]'), 'fresh', $('updBtn').classList.contains('fresh'));   // (the Windows app: a new version waits)
  flag(tabsEl.querySelector('[data-tab=hero]'), 'fresh', $('pfBtn').classList.contains('fresh') || !!$('cxtoggle').querySelector('.cx-badge').textContent);
  hints(up, p);
}
/* the line of prompts along the bottom: the keys, or the pad's own buttons */
let said = '';
function hints(up, p){
  const home = isMenuState(), k = (kb, b, w) => { const ks = (pad.active ? b : kb).split(' '); return '<span' + (ks.length < 4 ? ' class="few"' : '') + '>' + ks.map((x, i) => '<kbd class="' + (pad.active ? 'pg' : '') + (i === ks.length - 1 ? ' last' : '') + '"' + (pad.active ? ' data-b="' + x + '"' : '') + '>' + x + '</kbd>').join('') + w + '</span>'; };
  const root = home && !p && menuTab() === 'play' && menuStep() === 'mode' && !overlay.classList.contains('mpage');
  const s = !up ? '' : k('Q E', 'LB RB', p ? 'pages' : 'tabs') + (home && !p && !overlay.classList.contains('mpage') ? k('1 2 3 4', 'LT RT', 'hero') : '') + k('↑ ↓', 'LS', 'move') + k('Enter', 'A', 'select') + (root ? '' : k('Esc', 'B', 'back'));
  if (s === said) return;
  said = s; $('navhint').innerHTML = s;
  document.dispatchEvent(new Event('pad-glyphs'));   // (the PlayStation names: engine/gamepad.js)
}
let queued = false;
const queue = () => { if (!queued){ queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
{ const mo = new MutationObserver(queue), on = { attributes: true, attributeFilter: ['class', 'style'] };
  mo.observe(overlay, on); mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-hero'] });
  for (const id of ['forms', 'profile', 'codex', 'coop', 'settings', 'howto', 'files', 'roadmap', 'storylog', 'readcard', 'saves', 'armory', 'pfBtn', 'updBtn']) mo.observe($(id), on);
  new MutationObserver(dressTiles).observe($('heroselect'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  dressTiles(); draw(); }

/* ---------- turning ---------- */
const ringTo = (el) => { if (el) document.dispatchEvent(new CustomEvent('pad-focus', { detail: el })); };
const firstTile = () => ringTo([...document.querySelectorAll(menuTab() === 'play' ? '#mode-continue,#mode-temple,#mode-campaign' : '.ov-actions .btn')].filter(el => el.offsetParent)
  .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0]);
// a home tab: whatever is open closes first
function goTab(t){
  const p = pageNow();
  if (p) PAGES[p].close();
  closeMissionPage();
  if (t === 'online'){ if (menuTab() !== 'play' || menuStep() !== 'mode') showMenuStep('mode'); $('mode-coop').click(); draw(); return; }   // (drawn now, not next frame: a quick second press turns on from here)
  if (t === 'play') showMenuStep('mode'); else { showMenuStep('mode'); setMenuTab(t); }
  overlay.scrollTop = 0;
  draw(); firstTile();
}
function goPage(k){
  const p = pageNow();
  if (p === k) return;
  if (p) PAGES[p].close();
  if (isMenuState()) setMenuTab(PAGES[k].tab);
  $(PAGES[k].btn).click();
  draw();
}
function goBack(){ const p = pageNow(); if (p){ PAGES[p].close(); draw(); } }
function turn(d){
  if (!overlay.classList.contains('nav-on') || asking()) return false;
  audioInit(); S.uiClick();
  const p = pageNow();
  if (bar.classList.contains('pages')){
    const list = row(PAGES[p].tab), i = list.indexOf(p);
    goPage(list[(i + d + list.length) % list.length]);
  } else {
    const list = [...tabsEl.children].map(t => t.dataset.tab), at = tabsEl.querySelector('.on').dataset.tab;
    goTab(list[(list.indexOf(at) + d + list.length) % list.length]);
  }
  return true;
}
const canPickHero = () => overlay.classList.contains('nav-on') && isMenuState() && !pageNow() && !asking() && !overlay.classList.contains('mpage');
const HEROES = ['jedi', 'mando', 'trooper', 'six'];
function pickHero(h){ if (canPickHero() && h && h !== recordOf()){ S.uiClick(); $('hero-' + h).click(); } }

bar.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab],[data-page],[data-back]'); if (!t) return;
  if (t.dataset.tab === 'online'){   // (its own click opens the panel: ui/coop-ui.js. Any other page gives way first)
    const p = pageNow(); if (p && p !== 'coop') PAGES[p].close(); return; }
  e.stopPropagation(); audioInit();
  if (t.dataset.back) goBack(); else if (t.dataset.page) goPage(t.dataset.page); else goTab(t.dataset.tab);
}, true);
$('filesBtn').addEventListener('click', (e) => { e.stopPropagation(); $('fileline').click(); });
document.addEventListener('menu-turn', (e) => { if (turn(e.detail)) e.preventDefault(); });              // a pad's LB / RB
document.addEventListener('menu-hero', (e) => pickHero(HEROES[(HEROES.indexOf(recordOf()) + e.detail + 4) % 4]));   // ...and LT / RT

const typing = () => document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'range';
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing() || !overlay.classList.contains('nav-on')) return;
  const k = e.key.toLowerCase();
  if ((k === 'q' || k === 'e') && turn(k === 'e' ? 1 : -1)){ e.preventDefault(); return; }
  if (k >= '1' && k <= '4') pickHero(HEROES[+k - 1]);
});
// Esc (the pad's B) on the HERO and SYSTEM tabs goes home to PLAY. Capture phase, so it sees a page before that page's own
// Esc closes it (then the Esc was the page's)
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !overlay.classList.contains('nav-on') || !isMenuState() || pageNow() || asking() || menuTab() === 'play') return;
  goTab('play');
}, true);
setInterval(() => { if (overlay.classList.contains('nav-on')) hints(true, pageNow()); }, 300);   // (a pad picked up or put down)
