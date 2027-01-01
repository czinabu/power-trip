// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHARACTER CUSTOMIZER: from the main menu, CUSTOMIZE swaps the menu column for the hero's options (data/customize.js).
// Each pick restyles the figure on the showcase turntable at once; DONE saves the picks and rebuilds the player, so
// the next run plays in the new look. Picks are saved per hero in localStorage (player/mesh.js).
// LOCKED options (data/customize.js `unlock`, game/wardrobe.js) show dimmed with a lock and the chapter that unlocks them;
// (a row folds them behind one LOCKED button, `shutOpen`)
// a hero wears the row's first open option until one is picked, so new gear goes on by itself as the campaign hands it out.

import { G, player, recordOf } from '../state.js';
import { CUSTOMIZE, LOOK_TABS, tabRows, wornOption, wornPicks, swatchOf } from '../data/customize.js';
import { STANCES } from '../data/stances.js';
import { chapterOrder, forHero } from '../data/campaign.js';
import { optionOpen, heroName, wardrobeHooks } from '../game/wardrobe.js';
import { svgIcon } from './icons.js';
import { S } from '../audio/sfx.js';
import { loadPicks, savePicks, rebuildPlayerModel, wornLook } from '../player/mesh.js';
import { isHere, onItsWay, bringRest } from '../player/model/newman/files.js';
import { setHero, pickWho, dressHeroParts } from '../player/hero.js';
import { syncMandoChips } from '../game/flow.js';
import { bladeColor, heldGrip } from '../player/helpers.js';
import { applySaberGrip } from '../player/model/weapons.js';
import { restyleShowcase, standWaits, focusShowcase, spinShowcase, frameShowcase, nearShowcase, showcaseNear, showcaseBlade, setTurntable, turntableOn } from './showcase.js';
import { overlay, setOverlayState, heroPicked } from './menus.js';
import { audioInit } from '../audio/sfx.js';
import { compileFor } from '../engine/renderer.js';
import { earnText } from '../data/saber-parts.js';
import { openKitBench, closeKitBench, kitBenchOpen } from './kitbench.js';
import { pageTabs, pageTabClick } from './page-tabs.js';
import { armorerHooks } from '../game/armorer.js';
import { packHooks } from '../game/pack.js';
import { packKnown } from '../game/not-yet.js';
import { portraitSoon } from './portrait.js';

// The rows are split over tabs (data/customize.js LOOK_TABS); the FACE or HELMET tab brings the camera in on the head.

const rowsEl = document.getElementById('czrows'), partsEl = document.getElementById('czparts'), stageEl = document.getElementById('czstage');
let picks = loadPicks();
let tab = 'head', past = [];         // the open tab, and the looks UNDO goes back through (this visit's)
const shutOpen = new Set();          // the rows showing what is still locked
let bladeOn = (() => { try { return localStorage.getItem('sw_standblade') === '1'; } catch(e){ return false; } })();   // the Jedi's blade, lit while dressing: put out unless asked for, it hides the clothes
const wornKey = (p) => JSON.stringify(wornPicks(p));
let standPack = packKnown();   // does the Mando on the stand wear his jetpack (game/not-yet.js)?
let saved = wornKey(picks);   // what the player model is built from (the picks as worn: game/wardrobe.js)

const hex = c => '#' + c.toString(16).padStart(6, '0');
const ROMAN = ['I', 'II', 'III'];
// the bench rows (`bench`: the saber's, the trooper's locker's, the Mando's forge's) live on their own screens
// (game/ceremony.js, ui/kitbench.js), not here
const rowsShown = (hero) => CUSTOMIZE[hero].filter(r => !r.bench);
// (a row that `needs` another's pick, the Clone Wars armour's colours, is only listed while that is worn)
const inUse = (hero, row, mine) => !row.needs || row.needs.of.includes(wornOption(hero, CUSTOMIZE[hero].find(r => r.id === row.needs.row), mine).id);
// where an option is earned or unlocks, in words
function optWhere(hero, o){ return o.earn ? earnText(o.earn, (id) => chapterTitle(hero, id)) : 'unlocks in ' + unlockWhere(hero, o.unlock); }
function chapterTitle(hero, id){ const c = chapterOrder(null, hero).find(ch => ch.id === id); return c ? forHero(c.title, hero) : id.toUpperCase(); }
// where an option unlocks, in words: 'ACT I · THE KILL HOUSE', or 'BEAT THE CAMPAIGN'
function unlockWhere(hero, id){
  if (id === 'won') return 'BEAT THE CAMPAIGN';
  const c = chapterOrder(null, hero).find(ch => ch.id === id);
  return c ? 'ACT ' + ROMAN[c.act] + ' · ' + forHero(c.title, hero) : 'THE CAMPAIGN';
}
const hintEl = document.getElementById('czlock');
// a row's options as shown: the ones open from the start first, then by the chapter that unlocks them, the campaign's
// end, and what the ranks bring last (the data's own order still decides what a hero wears by default: data/customize.js)
function shownOrder(hero, row){
  const list = chapterOrder(null, hero).map(c => c.id);
  const at = (o) => o.earn ? 2e3 : !o.unlock ? -1 : o.unlock === 'won' ? 1e3 : (list.indexOf(o.unlock) + 1 || 999);
  return row.options.map((o, i) => [o, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([o]) => o);
}

function render(){
  const hero = recordOf(), mine = picks[hero] || {};
  syncHeroNames();
  const tabs = document.getElementById('czhero');
  for (const t of tabs.querySelectorAll('span')) t.classList.toggle('on', t.dataset.h === hero);
  document.getElementById('czpage').innerHTML = pageTabs(hero, 'look');   // APPEARANCE | the hero's bench (ui/page-tabs.js)
  partsEl.innerHTML = '<kbd class="padonly pg-xb">LT</kbd><kbd class="padonly pg-ps">L2</kbd>'
    + LOOK_TABS[hero].map(t => `<span data-part="${t.id}"${t.id === tab ? ' class="on"' : ''}>${t.label}</span>`).join('')
    + '<kbd class="padonly pg-xb">RT</kbd><kbd class="padonly pg-ps">R2</kbd>';
  rowsEl.innerHTML = tabRows(hero, tab).filter(row => inUse(hero, row, mine)).map(row => {
    const cur = wornOption(hero, row, mine), opts = shownOrder(hero, row);
    const shut = opts.filter(o => !optionOpen(hero, row, o)), unfolded = shutOpen.has(hero + row.id);
    const one = (o) => {
      const no = shut.includes(o), cls = (o === cur ? ' sel' : '') + (no ? ' locked' : ''), at = `data-row="${row.id}" data-opt="${o.id}"`;
      return row.kind === 'color'
        ? `<span class="cz-sw${cls}" ${at} title="${o.name}" style="--c:${hex(swatchOf(o))}">${no ? svgIcon('lock', 'lk') : ''}</span>`
        : `<span class="cz-chip${cls}" ${at}>${no ? svgIcon('lock', 'lk') : ''}${o.name}</span>`;
    };
    const fold = shut.length ? `<span class="cz-more" data-more="${row.id}">${unfolded ? 'HIDE LOCKED' : svgIcon('lock', 'lk') + shut.length + ' LOCKED'}</span>` : '';
    return `<div class="cz-row"><div class="sec-label">${row.label}<span class="cz-val" data-worn="${cur.name}">${cur.name}</span></div>`
      + `<div class="cz-opts ${row.kind}">${opts.filter(o => unfolded || !shut.includes(o)).map(one).join('')}${fold}</div></div>`;
  }).join('');
  document.getElementById('czundo').classList.toggle('cant', !past.length);
  tally();
  renderStage();
}
// how much of the wardrobe is open: the line under the rows, until an option has something to say there
function tally(){
  if (standWaits()){ hintEl.innerHTML = '<b>One moment</b>, it is on its way'; return; }   // (showcase.js)
  let open = 0, all = 0;
  for (const row of rowsShown(recordOf())) for (const o of row.options){ all++; if (optionOpen(recordOf(), row, o)) open++; }
  hintEl.innerHTML = open < all ? '<b>' + open + ' / ' + all + '</b> unlocked' : '<b>Everything unlocked</b>';
}
// under the hero: what the stand does
function renderStage(){
  const b = (id, on, name, says) => `<div class="btn" data-stand="${id}" aria-pressed="${on}">${name}<i>${says}</i></div>`;
  stageEl.innerHTML = b('turn', turntableOn(), 'TURNTABLE', turntableOn() ? 'ON' : 'OFF')
    + b('near', showcaseNear() > 0.5, 'CLOSE-UP', showcaseNear() > 0.5 ? 'ON' : 'OFF')
    + (G.hero === 'jedi' ? b('blade', bladeOn, 'SABER', bladeOn ? 'ON' : 'OFF') : '');
}
function stand(id){
  if (id === 'turn') setTurntable(!turntableOn());
  else if (id === 'near') nearShowcase(showcaseNear() > 0.5 ? 0 : 1);
  else { bladeOn = !bladeOn; try { localStorage.setItem('sw_standblade', bladeOn ? '1' : '0'); } catch(e){} showcaseBlade(bladeOn); }
  renderStage();
}
function openTab(id){
  tab = id; rowsEl.scrollTop = 0;
  nearShowcase(LOOK_TABS[recordOf()].find(t => t.id === id).close ? 1 : 0, true);
  render();
}
// a new look on the figure; the one before it is kept for UNDO
function wear(next){
  past.push(picks); if (past.length > 60) past.shift();
  picks = next; dressStand(); render();
}
function dressStand(){ restyleShowcase(picks); showcaseBlade(bladeOn); }
function undo(){ if (!past.length) return; picks = past.pop(); dressStand(); render(); }
const lockSays = (o) => { hintEl.innerHTML = svgIcon('lock', 'lk') + ' <b>' + o.name + '</b> · ' + optWhere(recordOf(), o); };
// a locked option: say where it opens, instead of wearing it
function denied(row, o){
  S.uiDeny();
  lockSays(o);
}

function pick(rowId, optId){
  const hero = recordOf(), row = CUSTOMIZE[hero].find(r => r.id === rowId), o = row && row.options.find(x => x.id === optId);
  if (!o) return;
  if (!optionOpen(hero, row, o)) return denied(row, o);
  if (wornOption(hero, row, picks[hero] || {}) === o && (picks[hero] || {})[rowId] === optId) return;
  wear({ ...picks, [hero]: { ...(picks[hero] || {}), [rowId]: optId } });
}

function randomize(){
  const hero = recordOf(), mine = { ...(picks[hero] || {}) };
  for (const row of rowsShown(hero)) if (!row.who){   // (the looks only: randomizing leaves the saber you built, and who you are)
    const open = row.options.filter(o => optionOpen(hero, row, o));   // (only what is unlocked)
    mine[row.id] = open[Math.floor(Math.random() * open.length)].id;
  }
  wear({ ...picks, [hero]: mine });
}

function reset(){   // (the looks only: resetting leaves the saber you built, and who you are)
  const keep = {};
  for (const row of CUSTOMIZE[recordOf()]) if ((row.bench || row.who) && picks[recordOf()] && picks[recordOf()][row.id] != null) keep[row.id] = picks[recordOf()][row.id];
  wear({ ...picks, [recordOf()]: keep });
}

export function openCustomizer(){
  overlay.classList.add('customizing');
  document.getElementById('ovsub').textContent = 'CUSTOMIZE YOUR LEGEND';
  past = []; shutOpen.clear();
  focusShowcase(true); frameShowcase(); showcaseBlade(bladeOn); bringRest(wornLook());   // (all the new man could put on)
  openTab(tab);
}

export function closeCustomizer(){
  if (!overlay.classList.contains('customizing')) return;
  overlay.classList.remove('customizing');
  focusShowcase(false);
  savePicks(picks);   // saved BEFORE the menu comes back: the menu reloads the saved picks (refreshWornLook), and saving
                      // after it wrote the old picks back over the new ones, so DONE kept nothing
  if (wornKey(picks) !== saved) dressPlayer();
  setOverlayState('menu');   // restores the headline
  portraitSoon();
  document.dispatchEvent(new CustomEvent('customizer-closed'));   // (opened from the temple's forge: back to it, ui/hub-ui.js)
}
// a loaded save brings its own look (ui/saves-ui.js): pick it up and dress the player in it
export function reloadLook(){
  picks = loadPicks();
  restyleShowcase(picks);
  syncHeroNames();
  if (wornKey(picks) !== saved) dressPlayer();
  portraitSoon();
}
// the campaign unlocked something the hero now wears (a row's first option, the trooper's ARC kit): dress the player in
// it. game/campaign.js calls this as the next chapter starts, so the new gear is on when the hero walks in
export function refreshWornLook(){
  if (!czReady) return false;   // (the menu can ask while the modules are still loading)
  if (overlay.classList.contains('customizing')) return false;   // mid-edit: the unsaved picks are the ones that count
  picks = loadPicks();
  syncHeroNames();
  portraitSoon();   // (a new look, or a hero's first: their picture for the loading screen)
  if (wornKey(picks) === saved){ if (standPack !== packKnown()){ standPack = packKnown(); restyleShowcase(picks); } return false; }   // (the figure on the stand gets his jetpack, or loses it to a NEW GAME)
  standPack = packKnown();
  dressPlayer();
  restyleShowcase(picks);
  return true;
}
// the Jedi and Six share a figure: whichever was picked just now, the stand and the player wear theirs (ui/menus.js too)
function refreshStand(){ if (!czReady || wornKey(picks) === saved) return; dressPlayer(); restyleShowcase(picks); portraitSoon(); }
document.addEventListener('who-picked', refreshStand);   // (an event: the menu loads before this file)
armorerHooks.refit = refreshWornLook;   // the Armorer's new piece goes on at once (game/armorer.js)
// the jetpack goes on (or comes off) the player's back as the run earns it (game/pack.js): rebuild on the picks as they are
export function refitPack(){
  if (!czReady || overlay.classList.contains('customizing')) return;   // (mid-edit: the rebuild on leaving the customizer fits it)
  picks = loadPicks();
  dressPlayer();
  if (G.mode === 'play' && G.hero === 'mando') syncMandoChips();   // (and the JETPACK chip with it)
}
packHooks.refit = refitPack;
// the trooper goes by TROOPER until his promotion, then ARC TROOPER (game/wardrobe.js): every place the menu names him
export function syncHeroNames(){
  const n = heroName('trooper');
  for (const el of document.querySelectorAll('.cz-tabs span[data-h="trooper"], #hero-trooper .hn')) el.textContent = n;
  const fly = document.querySelector('#hero-mando [data-pack]'); if (fly) fly.textContent = packKnown() ? 'Jetpack flight, boosts and diving strikes' : 'Dives, slides and the high line';   // (and the Mando's card doesn't promise what his story keeps)
}
// (until a file of the new man's for this look has come the player stays as he is: `late`)
let late = false;
document.addEventListener('new-man', () => { if (late || player.lacks && isHere(wornLook(picks))) dressPlayer(); if (dressing()) tally(); });
function dressPlayer(){
  late = onItsWay(wornLook(picks)); if (late) return;
  saved = wornKey(picks);
  // the player wears the new look from the next run: rebuild it, then put back what the old model carried
  rebuildPlayerModel(picks);
  applySaberGrip(player, heldGrip(), G.mode !== 'play');
  const st = STANCES[G.stance];
  if (st){ player.blade.glow.material.color.setHex(bladeColor(st)); player.blade.light.color.setHex(bladeColor(st)); }
  if (G.mode === 'play') dressHeroParts();   // mid-run (refreshWornLook): the outfit only, the kit in hand stays as it is
  else setHero(G.hero);
  if (G.mode === 'play') for (const m of [player.man, ...player.gunners || []]) if (m && m.root.visible) compileFor(m.root);   // (the new man has programs of his own, and the picture leaves out whatever still waits for one: engine/links.js)
}

syncHeroNames();
var czReady = true;   // (a var, hoisted: refreshWornLook can be called before this module has run)
wardrobeHooks.refresh = refreshWornLook;
wardrobeHooks.wear = (hero, rows) => {
  picks = loadPicks(); const mine = { ...(picks[hero] || {}) };
  for (const k in rows) if (mine[k] != null) mine[k] = rows[k];   // (a row nobody has picked for follows by itself: data/customize.js wornOption)
  picks = { ...picks, [hero]: mine }; savePicks(picks); return refreshWornLook();
};

/* ---------- input ---------- */
document.getElementById('cztoggle').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); openCustomizer(); });
document.getElementById('customizer').addEventListener('click', (e) => {
  e.stopPropagation();   // picking an option must never launch the game
  const opt = e.target.closest('[data-opt]');
  if (opt) return pick(opt.dataset.row, opt.dataset.opt);
  const more = e.target.closest('[data-more]');
  if (more){ const k = recordOf() + more.dataset.more; if (!shutOpen.delete(k)) shutOpen.add(k); S.uiClick(); return render(); }
  const part = e.target.closest('[data-part]'); if (part){ S.uiClick(); return openTab(part.dataset.part); }
  const st = e.target.closest('[data-stand]'); if (st) return stand(st.dataset.stand);
  if (pageTabClick(e)) return;   // the bench's tab: 'hero-page' below
  const ht = e.target.closest('[data-h]');
  if (ht && ht.dataset.h !== recordOf()){ pickWho(ht.dataset.h); heroPicked(); refreshStand(); past = []; openTab(tab); return; }   // (the title screen's pick follows: its saved run too)
  if (e.target.closest('#czrandom')) randomize();
  else if (e.target.closest('#czreset')) reset();
  else if (e.target.closest('#czundo')) undo();
  else if (e.target.closest('#czdone')) closeCustomizer();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCustomizer(); });
// APPEARANCE | LOCKER / FORGE (ui/page-tabs.js; the Jedi has no tabs, the saber is the builder's alone): a tab, or the pad's LB / RB, turns between the customizer and the hero's bench.
// Each is still its own screen: the one shown closes (saving what was picked on it) and the other opens on the saved picks.
// (At the temple's forge the closing screen's event is looked at a moment later, with the other open: ui/hub-ui.js)
document.addEventListener('hero-page', (e) => {
  const to = e.detail;
  if (to === 'bench' && overlay.classList.contains('customizing')){
    closeCustomizer();
    openKitBench(G.hero);   // (the trooper's locker or the Mando's forge: ui/kitbench.js)
  } else if (to === 'look' && kitBenchOpen()){
    closeKitBench();
    picks = loadPicks();   // what the bench just fitted (the saber, the kit) comes along, so DONE here can't undo it
    restyleShowcase(picks);
    openCustomizer();
  } else return;
  S.uiClick();
});

const dressing = () => overlay.classList.contains('customizing');
// pointing at an option: its name on the row's line (a colour has no other), and where a locked one opens
const customizerEl = document.getElementById('customizer');
customizerEl.addEventListener('pointerover', (e) => {
  const el = e.target.closest('[data-opt]'); if (!el) return;
  const row = CUSTOMIZE[recordOf()].find(r => r.id === el.dataset.row), o = row.options.find(x => x.id === el.dataset.opt);
  el.closest('.cz-row').querySelector('.cz-val').textContent = o.name;
  if (el.classList.contains('locked')) lockSays(o);
});
customizerEl.addEventListener('pointerout', (e) => {
  const el = e.target.closest('[data-opt]'); if (!el || !el.isConnected) return;
  const v = el.closest('.cz-row').querySelector('.cz-val'); v.textContent = v.dataset.worn;
  if (el.classList.contains('locked')) tally();
});
// a pad's LT / RT turns the tabs, its right stick the hero
document.addEventListener('menu-hero', (e) => {
  if (!dressing()) return;
  const t = LOOK_TABS[recordOf()]; S.uiClick();
  openTab(t[(t.findIndex(x => x.id === tab) + e.detail + t.length) % t.length].id);
});
document.addEventListener('stand-turn', (e) => { if (dressing() || kitBenchOpen()) spinShowcase(e.detail); });

// drag on the stage to turn the hero on the stand, the wheel to come closer
let dragX = null;
overlay.addEventListener('pointerdown', (e) => {
  if (!dressing() || e.target !== overlay) return;
  dragX = e.clientX;
  overlay.setPointerCapture(e.pointerId);
});
overlay.addEventListener('pointermove', (e) => {
  if (dragX === null) return;
  spinShowcase((e.clientX - dragX) * 0.01);
  dragX = e.clientX;
});
for (const ev of ['pointerup', 'pointercancel']) overlay.addEventListener(ev, () => { dragX = null; });
overlay.addEventListener('wheel', (e) => {
  if (!dressing() || e.target !== overlay) return;
  nearShowcase(showcaseNear() - Math.sign(e.deltaY) * 0.2); renderStage();
}, { passive: true });
