// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ABILITY CARD: a small screen for each ability the run hands over (data/store.js JEDI_AUTO / MANDO_AUTO): its name and
// key, what it does, and a short looping clip of it in the game (data/ability-cards.js). It waits for whatever is in front
// of it (a chapter card, a cutscene, the upgrade screen, a meditation, the pause menu, and the Force Level's rise that
// brought it: ui/force-toast.js), freezes the fight while it is up the way those do, and closes on CONTINUE, Enter or Space.
//
// A KEEPSAKE's card (game/keepsakes.js) holds the thing itself in the clip's place, turning, and yours to turn (`keep`).
// A RANK's card (game/profile.js rankCard) is the hero: on the stand outside their home (ui/showcase.js raiseStand), wearing what the rank
// brings, drawn live, with the climb and what comes next beside them. A PART's card is its picture (ui/prize-shots.js). Both can
// be put on there and then (WEAR IT), but for what changes the fight, which waits for the end of the run.
// A SCENE of its own (`play`: the saber ceremony, game/ceremony.js) takes its turn in the same line as the cards.
//
// A CHOICE is the same card twice, side by side: a free pair of the store's (data/store.js `fork`, a chapter's pick in the
// story; the Mando's and the trooper's signature everywhere) offered by ui/store-ui.js openSkillTree. Each half is a power
// with its clip, its key and what it does; CHOOSE takes it and closes the other for the run. Nothing else closes it.

import { G, shared, isGunner } from '../state.js';
import { coopRun } from '../net/run.js';
import { renderer } from '../engine/renderer.js';
import { audioInit, S } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';
import { ABILITY_CARDS } from '../data/ability-cards.js';
import { forceToastHolds, fadeForceToast } from './force-toast.js';
import { wordsUp } from '../game/story.js';
import { loadingNow } from './loading.js';
import { doorFading } from '../world/doorway.js';
import { keepsakeView } from './keepsake-view.js';
import { KEEPSAKE_WORDS } from '../data/keepsakes.js';
import { standFor, raiseStand, lowerStand, turnRaised } from './showcase.js';
import { prizeShots, isWeapon } from './prize-shots.js';
import { crestSvg } from './crest.js';
import { svgIcon } from './icons.js';
import { loadPicks, savePicks } from '../player/mesh.js';
import { withPick } from '../data/customize.js';
import { dressNow } from '../game/armorer.js';
import { ladder, rungNeeds, profileOf, crestLevel, track } from '../game/profile.js';
import { inputKeys, pad } from '../engine/gamepad.js';
import { PAD_GLYPHS } from '../data/gamepad.js';

const el = document.getElementById('abilitycard');
const pending = [];   // unlocks learned and not yet shown
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
// (an unlock can carry its own card: the Force Level's, game/flow.js forceLevelCard)
const cardOf = (u) => u.card || ABILITY_CARDS[u.key];
const clipOf = (C) => C.clip && typeof C.clip === 'object' ? C.clip[G.hero] : C.clip;   // (a card two heroes share has each one's own)
const clipHtml = (C) => clipOf(C) ? '<div class="ac-clip"><video src="' + clipOf(C) + '" autoplay loop muted playsinline disablepictureinpicture tabindex="-1" aria-hidden="true" onerror="this.parentNode.remove()"></video></div>' : '';
function fetchClip(C){ const src = C && clipOf(C); if (!src) return; const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = src; }
export const hasAbilityCard = (u) => !!u.play || !!cardOf(u);
export const abilityCardUp = () => el.classList.contains('open') || !!(shown && shown.play);

// any card still to show, or up now (a chapter's next scene waits for them: game/flow.js, net/waits.js)
export const abilityCardsPending = () => pending.length > 0 || abilityCardUp();
export const abilityChoicePending = () => pending.some(u => u.choice) || !!(shown && shown.choice);

export function queueAbilityCards(list){
  for (const u of list) if (hasAbilityCard(u) && !pending.includes(u)){
    pending.push(u);
    if (!u.play) fetchClip(cardOf(u));   // start fetching its clip now, so it plays the moment the card opens
  }
}
// a choice of two (ui/store-ui.js): `pair` the two store nodes, `take(n)` hands the chosen one over, `still(n)` whether a
// half can still be had. A choice is queued when the upgrade page opens but shows only after it closes, so a pick made on
// the page in between (Vampiric Blade locks Force Mend) is checked again the moment the pop-up comes up (ripe below).
export function queueAbilityChoice(pair, take, still){
  if (pending.some(u => u.choice && u.choice[0] === pair[0])) return;
  pending.push({ choice: pair, take, still });
  for (const n of pair) fetchClip(cardOf({ key: n.id }));
}
// game/flow.js, every frame of play: open once nothing else holds the screen
let talkAt = 0;   // when a choice began to wait on a line of dialogue alone
export function tickAbilityCards(){
  if (!pending.length || abilityCardUp() || G.mode !== 'play' || coopRun.holdPopups || G.paused || G.skillSelect || G.cardUp || G.cutscene || loadingNow() || doorFading() || performance.now() < (shared.unlockHold || 0)){ talkAt = 0; return; }   // (a chapter's close: after its CHAPTER COMPLETE beat, game/flow.js checkUnlocks)
  // never over a line of dialogue or a chapter's closing card; but a choice holds the road on (game/flow.js), so a long talk lets it through after a while
  if (wordsUp()){ const now = performance.now(); talkAt = talkAt || now; if (!pending[0].choice || now - talkAt < 12000) return; }
  talkAt = 0;
  if (forceToastHolds()) return;   // the Force Level's rise comes up first, in play, with its pulse: then the power it brought
  fadeForceToast();
  const u = ripe(pending.shift());
  if (!u) return;
  if (u.choice) openChoice(u); else if (u.play) stage(u); else open(u);
}
// a card with nothing in front of it and nothing to wait for (the last keepsake, after the epilogue: game/campaign.js). done():
// once it is closed, or at once where there is none
export function showCard(u, done){ if (!u || abilityCardUp()) return void done(); u.done = done; open(u); }
// a scene in the line of cards: it has the screen until it says it is over
function stage(u){
  shown = u; G.skillSelect = true; G.cardUp = true;
  document.exitPointerLock();
  u.play(() => { if (shown === u) close(); });
}
// the same, out of the line: a scene the story itself comes to (game/pages.js). False while another card is up
export function playStage(u, done){ if (abilityCardUp()) return false; u.done = done; stage(u); return true; }
// a choice as it stands now: both halves still open → the pop-up; one locked out since it was queued → the other is simply
// handed over with its own card (the run already closed the alternative); neither → nothing to show
function ripe(u){
  if (u.skip && u.skip()) return null;   // (nothing to say after all: game/keepsakes.js)
  if (!u.choice || !u.still) return u;
  const left = u.choice.filter(n => { try { return u.still(n); } catch(e){ return true; } });
  if (left.length === 2) return u;
  if (left.length === 0) return null;
  try { u.take(left[0]); } catch(e){ console.error(e); }
  return cardOf({ key: left[0].id }) ? { key: left[0].id } : null;
}
// a new run, a load or the main menu: forget anything still waiting
export function clearAbilityCards(){ pending.length = 0; if (shown && shown.play && shown.stop) shown.stop(); if (abilityCardUp()) close(true); }

/* ---------- the card: words on the left, what you got on the right ---------- */
const plain = (t) => t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t;   // 'ABILITY UNLOCKED' reads 'Ability unlocked'
const button = (words, cls, data, key, b) => '<button type="button" class="btn ' + cls + '" ' + data + '="1">' + words + '<span class="ac-press"><kbd class="kbonly">' + esc(key) + '</kbd>' +
  (b ? '<kbd class="pg padonly" data-b="' + b + '">' + PAD_GLYPHS[pad.family][b] + '</kbd>' : '') + '</span></button>';
// the climb: a mark for every rank, and what the next one asks
function climbHtml(i){
  const L = ladder(G.hero), next = L[i + 1], xp = next && rungNeeds(G.hero, profileOf(G.hero), i + 1).find(n => n.what === 'xp' && !n.ok);
  const unit = track(G.hero).unit.replace(/[A-Z]+/g, w => w === 'XP' ? w : w.toLowerCase());
  return '<div class="ac-climb"><span class="ac-pips" role="img" aria-label="Rank ' + (i + 1) + ' of ' + L.length + '">' + L.map((R, k) => '<i' + (k < i ? ' class="done"' : k === i ? ' class="now"' : '') + '></i>').join('') + '</span>' +
    '<span class="ac-next">' + (next ? 'Next: <b>' + esc(next.nm) + '</b>' + (xp ? ', ' + (xp.need - xp.have).toLocaleString('en-US') + ' ' + esc(unit) + ' to go' : '') : 'The highest rank there is') + '</span></div>';
}
const giftHtml = (g) => '<li><span class="ac-pic"' + (g.row ? ' data-pic="' + g.row + ':' + g.id + '"' : '') + '>' + (g.crest ? crestSvg(G.hero, g.crest) : svgIcon(g.ico || 'gem')) + '</span><b>' + esc(g.name) + '</b><span>' + esc(g.say) + '</span></li>';
const FROM_BACK = ['capetrim', 'banner', 'cloak'];   // (looks that hang behind: the figure starts with its back to you and comes round)
let wearing = null;   // what WEAR IT puts on: { row, id }

function open(u){
  const C = cardOf(u), name = u.name || C.name, hud = u.hud != null ? u.hud : C.hud, clip = clipOf(C);
  const rank = C.rung != null, stand = rank || (/^promote-/.test(u.key) && !clip), kind = stand ? 'rank' : C.part ? 'part' : C.keep ? 'keep' : clip ? 'clipped' : 'bare';
  const gifts = [...(C.gifts || [])], crest = rank && C.rung === ladder(G.hero).length - 1 && crestLevel();
  if (crest) gifts.push({ crest, name: 'Your crest', say: 'It grows from here.' });
  wearing = C.look || (C.part && !C.part.fixed ? C.part : null);
  const sub = C.keep ? C.keep.where : C.sub || (rank ? '' : plain(C.kicker || 'ABILITY UNLOCKED'));
  el.innerHTML = '<div class="ac-inner ac-' + kind + ' hero-' + G.hero + '">' +
    '<div class="ac-show">' + (C.keep ? '<div class="ac-thing"><canvas width="720" height="720" aria-label="' + esc(name) + '"></canvas><i>' + KEEPSAKE_WORDS.turn + '</i></div>' :
      C.part ? '<div class="ac-piece" data-pic="' + C.part.row + ':' + C.part.id + '"></div>' : clipHtml(C)) + '</div>' +   // (a card with no clip yet, or the page opened without its files: its words alone)
    '<div class="ac-body"><h2 class="ac-title">' + esc(name) + '</h2>' +
    (sub || hud ? '<div class="ac-sub">' + esc(sub) + (hud ? '<kbd class="ac-key">' + esc(inputKeys(hud)) + '</kbd>' : '') + '</div>' : '') + (rank ? climbHtml(C.rung) : '') +
    C.lines.map(t => '<p>' + esc(t) + '</p>').join('') + (C.foot ? '<p class="ac-foot">' + esc(C.foot) + '</p>' : '') +
    (gifts.length ? '<ul class="ac-gifts">' + gifts.map(giftHtml).join('') + '</ul>' : '') +
    (C.rows && C.rows.length ? '<ul class="ac-rows">' + C.rows.map(r => '<li>' + esc(r[0]) + '<span>' + esc(r[1]) + '</span></li>').join('') + '</ul>' : '') +
    '<div class="cc-btns">' + button('CONTINUE', 'primary go', 'data-next', 'Space', 'A') +
    (wearing ? button(isWeapon(wearing.row) ? 'FIT IT NOW' : 'WEAR IT NOW', 'ac-wear', 'data-wear', 'E') : '') + '</div></div></div>';
  if (C.keep) thing = keepsakeView(el.querySelector('.ac-thing canvas'), C.keep.story, C.keep.gear);
  up(u);
  if (stand || C.part) soonDraw(u, stand, C, gifts);
}
/* the pictures, once the words are up: building the figure takes a moment, and it is dark behind the words until it stands there */
function soonDraw(u, stand, C, gifts){
  const inner = el.querySelector('.ac-inner'), here = () => shown === u;
  const draw = (list, opts) => { if (list.length) for (const [k, url] of prizeShots(G.hero, list, [], opts)){ const box = el.querySelector('[data-pic="' + k + '"]'); if (box) box.innerHTML = '<img alt="" src="' + url + '">'; } };
  const picks = wearing ? withPick(G.hero, loadPicks(), wearing.row, wearing.id) : loadPicks();
  setTimeout(async () => {
    if (stand) await standFor(picks);
    if (!here()) return;
    if (stand) try {
      raiseStand(picks, C.look && FROM_BACK.includes(C.look.row) ? Math.PI : 0);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (here()) el.classList.add('live'); }));
    } catch(e){ console.warn('the rank card\'s figure:', e); lowerStand(); }
    setTimeout(() => {
      if (!here()) return;
      if (C.part) draw([C.part], { size: 720, room: 1.3 }); else draw(gifts.filter(g => g.row));
      if (C.part && !el.querySelector('.ac-piece img')) inner.classList.replace('ac-part', 'ac-bare');   // (nothing to see of it: its words alone)
    }, stand ? 500 : 30);
  }, 60);
}
// WEAR IT: on the hero's picks and on the hero at once, in every mode, as the customizer does it
function wear(){
  const b = el.querySelector('[data-wear]'); if (!b || !wearing || b.classList.contains('done')) return;
  savePicks(withPick(G.hero, loadPicks(), wearing.row, wearing.id));
  b.classList.add('done'); b.textContent = isWeapon(wearing.row) ? 'FITTED' : 'WEARING IT';
  S.reward(0); setTimeout(dressNow, 30);
}
function up(u){
  el.classList.add('open');
  shown = u;
  G.skillSelect = true; G.cardUp = true;   // freeze the fight and keep the pause screen away while the cursor is free
  document.exitPointerLock();
  MUSIC.unlockSting(); S.reward(1);
}
// the two halves of a choice: each a power's card (its clip, name, key and words) with its own CHOOSE
function openChoice(u){
  const half = (n, i) => {
    const C = cardOf({ key: n.id }) || { lines: [n.ds.replace(/<[^>]+>/g, '')] }, name = C.name || n.nm, hud = C.hud;
    return '<div class="acp-half" data-i="' + i + '">' +
      clipHtml(C) +
      '<div class="ac-body"><h2 class="ac-title">' + esc(name) + '</h2>' + (hud ? '<div class="ac-sub"><kbd class="ac-key">' + esc(inputKeys(hud)) + '</kbd></div>' : '') +
      C.lines.map(t => '<p>' + esc(t) + '</p>').join('') +
      '<div class="cc-btns"><div class="btn primary go" data-pick="' + i + '">CHOOSE</div></div></div></div>';
  };
  const kind = isGunner() ? (u.choice.some(n => n.tier >= 4) ? 'YOUR SIGNATURE' : 'NEW GEAR') : 'A NEW POWER';
  el.innerHTML = '<div class="ac-inner ac-pick hero-' + G.hero + '">' +
    '<div class="acp-head"><h2 class="ac-title">' + kind + '</h2>' +
    '<div class="acp-sub">Take one. The other closes for the rest of this run.</div></div>' +
    '<div class="acp-pair">' + half(u.choice[0], 0) + '<div class="acp-or">OR</div>' + half(u.choice[1], 1) + '</div></div>';
  hot = -1;
  up(u);
}
let shown = null, hot = -1;   // the card on screen · the half of a choice the keys have picked out
function pick(i){
  const u = shown; if (!u || !u.choice || !u.choice[i]) return;
  try { u.take(u.choice[i]); } catch(e){ console.error(e); }
  close();
}
function light(i){
  hot = i;
  for (const h of el.querySelectorAll('.acp-half')) h.classList.toggle('hot', +h.dataset.i === i);
}
let thing = null;   // the keepsake on screen (ui/keepsake-view.js)
function close(quiet){
  el.classList.remove('open', 'live'); lowerStand(); wearing = null;
  if (thing){ thing.free(); thing = null; }
  const done = shown && shown.done;
  shown = null; hot = -1;
  G.cardUp = false;
  if (!document.getElementById('skilltree').style.display.includes('flex')) G.skillSelect = false;
  if (quiet) return;
  if (done) return void done();
  if (pending.length) return;
  if (!shared.lockFallback){ try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch(e){} }
}

el.addEventListener('click', (e) => {
  e.stopPropagation(); audioInit();
  if (!abilityCardUp()) return;
  const p = e.target.closest('[data-pick]');
  if (p) return void pick(+p.dataset.pick);
  if (e.target.closest('[data-wear]')) return wear();
  if (e.target.closest('[data-next]')) close();
});
// a drag (or the pad's right stick) turns the figure on a rank's card
let grab = null;
el.addEventListener('pointerdown', (e) => { if (el.classList.contains('live') && !e.target.closest('.ac-body')) grab = e.clientX; });
addEventListener('pointermove', (e) => { if (grab == null) return; turnRaised((e.clientX - grab) * 0.01); grab = e.clientX; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { grab = null; });
document.addEventListener('stand-turn', (e) => { if (el.classList.contains('live')) turnRaised(e.detail); });

document.addEventListener('keydown', (e) => {
  if (!el.classList.contains('open')) return;   // (a scene has its own keys)
  const k = e.key.toLowerCase();
  if (shown && shown.choice){   // a choice never goes on a stray key (Space moves the talk on): arrows (or A / D) pick a half out, Enter takes it
    if (k === 'arrowleft' || k === 'a' || k === '1') light(0);
    else if (k === 'arrowright' || k === 'd' || k === '2') light(1);
    else if (k === 'enter' && hot >= 0) pick(hot);
    else if (k !== 'enter' && k !== ' ') return;
    e.preventDefault(); e.stopPropagation(); return;
  }
  if (thing && /^arrow|^[ad]$/.test(k)){ thing.turn(k === 'arrowleft' || k === 'a' ? -0.35 : k === 'arrowright' || k === 'd' ? 0.35 : 0, k === 'arrowup' ? -0.25 : k === 'arrowdown' ? 0.25 : 0); e.preventDefault(); e.stopPropagation(); return; }
  if (k === 'e' && wearing){ e.preventDefault(); e.stopPropagation(); wear(); return; }
  if (k !== 'enter' && k !== ' ') return;
  e.preventDefault(); e.stopPropagation(); close();
}, true);

// the store hands over an ability (a pick, or a chapter's gift): its card waits for the store page to close
export const storeAbilityCard = (n) => queueAbilityCards([{ key: n.id }]);
