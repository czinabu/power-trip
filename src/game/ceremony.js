// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER BUILDER: the one place a Jedi's lightsaber is put together, on the dojo floor, its pieces hanging in the air.
// data/ceremony.js has the words, ui/ceremony-stage.js the room, ui/saber-shelf.js the row of parts. It is used in two ways:
//   · THE BUILDER (openBuilder: the menu's SABER button, a temple's forge). The pieces are up already and any of the five
//     places can be changed at once: every part there is, the ones still to earn with how to earn them (they can be tried on,
//     never kept), what a crystal gives and costs, and the blade lit or put out at any time. Leaving it, by any way, keeps
//     what is fitted.
//   · THE CEREMONY (openCeremony: the builder's BUILD IT BY HAND, PROFILE > KEEPSAKES; and the story). The pieces are raised
//     off the floor, one is chosen for each place in turn (whatever this Jedi has earned, and the plain ones that lie there
//     the first time: data/saber-parts.js `earn: { built }`), they are brought together, and the blade is lit. Nothing is
//     changed until TAKE IT. In the story it comes once, on the temple terrace at the close of THE BURNING
//     ARCHIVE, just before the knighting (buildFirst, which game/pages.js asks); a co-op guest's is in the same line as the close's cards
//     (ui/ability-card.js `play`), so everything that waits for a card waits for it. Each Jedi in the party builds their own.
// What is built is the customizer's picks (player/mesh.js sw_look), so it is the saber of every mode, and the one a co-op
// partner sees.
import { G, shared } from '../state.js';
import { tell, onTold } from './story-wire.js';
import { showBanner } from '../ui/banners.js';
import { audioInit, sfx, S } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';
import { CEREMONY as W, CEREMONY_TUNE as T } from '../data/ceremony.js';
import { BENCH, earnProgress, earnText } from '../data/saber-parts.js';
import { CUSTOMIZE, wornPicks } from '../data/customize.js';
import { storyHero, chapterOrder, forHero } from '../data/campaign.js';
import { optionOpen, refreshWorn } from './wardrobe.js';
import { loadPicks, savePicks } from '../player/mesh.js';
import { noteSaberBuilt, saberBuilt } from './keepsakes.js';
import { runLive, profileOf, partNews } from './profile.js';
import { attune } from './saber-bench.js';
import { padHooks, pad } from '../engine/gamepad.js';
import { openStage, closeStage, setStageSaber, turnStage, pieceAt, stageState as Z } from '../ui/ceremony-stage.js';
import { playStage } from '../ui/ability-card.js';
import { newShelf, markShelf, showTile, dropShelf, gem } from '../ui/saber-shelf.js';

const el = document.createElement('div'); el.id = 'ceremony'; el.dataset.hero = 'jedi'; document.body.appendChild(el);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ROW = (id) => CUSTOMIZE.jedi.find(r => r.id === id);
const partOf = (row, id) => BENCH.find(b => b.id === row).parts.find(p => p.id === id);
const TONE = { saber: 392, hilt: 196, emitter: 294, pommel: 147, offhand: 330 };   // each place's own note
const tone = (hz, len, vol, to) => sfx(hz, len, 'sine', vol, to, 'ui');

// a guest, while the host's Jedi builds one in the story: the choice after it is still to come (game/campaign.js tickChoice)
let toldOnce = 0;
onTold('forge', () => { const now = performance.now(); shared.forgeT = now + 5000; if (now > toldOnce) showBanner(W.story.friend[0], W.story.friend[1], 5); toldOnce = now + 20000; });

let c = null;   // what is on: { free: the builder, phase, i, picks, tried: a part still to earn, in hand, first, held, downAt, auto, k, done, timers }
export const ceremonyOn = () => !!c;
export const builderOpen = () => !!(c && c.visit);   // (the builder, or the ceremony begun from it)

// the places: the saber's four, and in the builder the second saber too
const BUILDER = [...W.steps, W.second], steps = () => c && c.free ? BUILDER : W.steps;

/* ---------- what can be picked ---------- */
const mine = (row, o) => optionOpen('jedi', ROW(row), o) || !c.free && !!(o.earn && o.earn.built);
const choices = (row) => ROW(row).options.filter(o => mine(row, o));
const shelfOf = (row) => { const all = ROW(row).options, own = choices(row); return c.free ? [...own, ...all.filter(o => !own.includes(o))] : own; };
const pickOf = (row) => { const list = choices(row); return list.find(o => o.id === c.picks.jedi[row]) || list[0]; };   // (what is fitted)
const inHand = (row) => c.tried && c.tried.row === row ? c.tried.o : pickOf(row);                                       // (what is seen)
const wear = (row) => setStageSaber(c.tried ? { ...c.picks, jedi: { ...c.picks.jedi, [c.tried.row]: c.tried.o.id } } : c.picks, row);
function pick(row, o){
  if (!o || o === inHand(row)) return;
  if (mine(row, o)){ c.tried = null; c.picks = { ...c.picks, jedi: { ...c.picks.jedi, [row]: o.id } }; } else c.tried = { row, o };
  c.told = true;
  wear(row);
  // a crystal answers in its own voice, a part with its own weight
  const n = shelfOf(row).indexOf(o), up = [1, 1.125, 1.25, 1.5, 1.6875, 0.75, 0.84375][n % 7], v = c.tried ? 0.7 : 1;
  tone(TONE[row] * up, 1.6, 0.15 * v); tone(TONE[row] * up * 2.003, 1.1, 0.055 * v); S.uiClick();
  draw();
}
function turn(d){
  if (!c || c.phase !== 'pick') return;
  const row = steps()[c.i].row, list = shelfOf(row), at = list.indexOf(inHand(row));
  if (list.length < 2) return void S.uiDeny();
  pick(row, list[(at + d + list.length) % list.length]);
}

/* ---------- the four places, one after another ---------- */
function goTo(i){
  if (c.tried){ const row = c.tried.row; c.tried = null; wear(row); }   // (tried, not kept)
  c.i = i; c.phase = i < steps().length ? 'pick' : 'ready'; Z.focus = i < steps().length ? steps()[i].row : null; if (!c.free){ Z.shot = 'near'; Z.want.join = 0; }
  if (c.free) showSecond(steps()[i].row === 'offhand');
  if (i < steps().length) tone(TONE[steps()[i].row], 1.2, 0.09);
  draw();
}
function step(d){
  if (!c) return;
  if (c.free){ c.told = true; S.uiClick(); goTo((c.i + d + steps().length) % steps().length); return; }   // (round and round: there is no last one)
  if (d < 0){ if (c.phase === 'ready') goTo(steps().length - 1); else if (c.phase === 'pick' && c.i > 0) goTo(c.i - 1); return; }
  if (c.phase === 'pick'){ S.uiClick(); goTo(c.i + 1); }
}
// held: the pieces rise off the floor, and come together
const holds = () => !!c && (c.phase === 'raise' || c.phase === 'ready');
function press(on){
  if (!c) return;
  if (c.free){ if (on) glow(); return; }
  if (on){
    if (c.phase === 'pick') return step(1);
    if (c.phase === 'end') return finish();
    if (holds() && !c.held){ audioInit(); c.held = true; c.downAt = performance.now(); }
  } else if (c.held){
    c.held = false;
    if (performance.now() - c.downAt < T.tap * 1000) c.auto = true;
  }
}
function tick(now){
  if (!c) return;
  const dt = Math.min(0.4, (now - (c.last || now)) / 1000); c.last = now; c.raf = requestAnimationFrame(tick);
  if (c.story && now > (c.toldAt || 0)){ c.toldAt = now + 2000; tell('forge', 1); }
  if (c.free && Z.want.lit !== c.wasLit){ c.wasLit = Z.want.lit; if (c.wasLit){ Z.flash = 1; S.ignite(form(), null, true); } }
  if (!holds()) return;
  const was = c.k; c.k = Math.max(0, Math.min(1, c.k + (c.held || c.auto ? dt / T.hold : -dt * 1.4)));
  if (c.phase === 'raise') Z.want.raise = c.k > 0 ? 0.12 + c.k * 0.5 : 0; else Z.want.join = c.k * 0.55;
  if (Math.floor(c.k * 6) > Math.floor(was * 6)) tone((c.phase === 'raise' ? 98 : 131) * [1, 1.125, 1.25, 1.5, 1.6875, 2, 2.25][Math.floor(c.k * 6)], 1.4, 0.05);
  const ring = el.querySelector('.cy-fill'); if (ring) ring.style.transform = 'scaleX(' + c.k.toFixed(3) + ')';
  if (c.k < 1) return;
  c.held = c.auto = false; c.k = 0;
  if (c.phase === 'raise'){ Z.want.raise = 1; tone(392, 2.2, 0.05); goTo(0); } else light();
}
const later = (s, fn) => c.timers.push(setTimeout(() => { if (c) fn(); }, s * 1000));
const form = () => G.stance === 'staff' || !G.stance ? 'niman' : G.stance;
// the builder's blade: the pieces come together and it is lit, or it goes out and they part. Parts can be changed either way
// (the second saber is all in its blade: its place lights it, and going on puts it out again, unless you had lit it yourself)
function showSecond(on){ if (on ? !Z.glow : c.lent && Z.glow){ glow(); c.lent = on; } else if (!on) c.lent = false; }
function glow(){ c.lent = false; audioInit(); Z.glow = !Z.glow; if (Z.glow) sfx(1900, 0.05, 'square', 0.02, 900, 'ui'); else if (Z.lit > 0) S.retract(form(), null, true); draw(); }
function light(){
  c.phase = 'lit'; Z.focus = null; Z.want.join = 1; draw();
  sfx(1900, 0.05, 'square', 0.02, 900, 'ui');
  later(0.55, () => { Z.want.take = 1; Z.shot = 'lit'; tone(196, 1.6, 0.05, 392); });
  later(1.9, () => { Z.want.lit = 1; Z.flash = 1; S.ignite(form(), null, true); });
  let at = 1.9 + T.quiet;
  if (c.first) for (const line of W.master.lines){ later(at, () => say(line)); at += T.line; }
  later(at, () => { say(''); c.phase = 'end'; MUSIC.unlockSting(); draw(); });
}
function say(line){ const q = el.querySelector('.cy-say'); if (q) q.innerHTML = line ? '<b>' + esc(W.master.who) + '</b>' + esc(line) : ''; }

/* ---------- on screen ---------- */
const key = (k, b) => '<kbd class="' + (pad.active ? 'pg' : '') + '" data-b="' + b + '">' + k + '</kbd>';
const chapterName = (id) => { const ch = chapterOrder(null, 'jedi').find(x => x.id === id); return ch ? forHero(ch.title, 'jedi') : id.toUpperCase(); };
// the part in hand, in words: its name, what it is, and for a crystal what it gives and what that costs, or how a part still to earn is earned
function partHtml(s){
  const o = inHand(s.row), p = partOf(s.row, o.id) || {}, fx = p.fx && p.fx.length ? p.ds.split(' · ') : null;
  const line = fx ? '<p class="cy-fx"><b>' + esc(p.att) + '</b><span class="up">' + esc(fx[0]) + '</span><span class="down">' + esc(fx[1]) + '</span></p>' : '<p>' + esc((p.line || p.ds || '').replace(/ No sidegrade\.$/, '')) + '</p>';
  let ask = '';
  if (c.tried){ const e = earnProgress(profileOf('jedi'), o.earn); ask = '<div class="cy-ask"><span>' + W.locked + '</span><b>' + esc(earnText(o.earn, chapterName)) + '</b>' + (e.need > 1 ? '<i><u style="width:' + Math.round(Math.min(1, e.have / e.need) * 100) + '%"></u></i><span>' + Math.min(e.have, e.need) + ' of ' + e.need + '</span>' : '') + '</div>'; }
  return '<div class="cy-part"><h3>' + (s.row === 'saber' ? gem(o) : '') + esc(o.name) + '</h3>' + line + (ask || '<em>' + esc(c.free && !c.told ? W.free.how : s.line) + '</em>') + '</div>';
}
let shelf = null;   // (kept from one drawing to the next, so it stays where it was scrolled to)
function draw(){
  el.dataset.phase = c.phase; el.classList.toggle('free', !!c.free);
  const s = steps()[c.i], hold = holds(), news = c.free ? partNews('jedi') : [];
  const count = (row) => { const n = choices(row).length, all = ROW(row).options.length; return c.free ? '<small>' + n + '/' + all + '</small>' : ''; };
  const places = '<div class="cy-places">' + steps().map((x, i) => '<span class="cy-place' + (c.phase === 'pick' && i === c.i ? ' on' : '') + (c.free || c.phase === 'ready' || i < c.i ? ' set' : '') + '" data-place="' + i + '"><i>' + esc(x.name) + count(x.row) + '</i><b>' + esc(pickOf(x.row).name) + '</b></span>').join('') + '</div>';
  const holdBtn = (t) => '<div class="btn primary go cy-hold" data-hold="1"><i class="cy-fill"></i><span>' + key('F', 0) + esc(t) + '</span></div>';
  let h = '';
  if (c.phase === 'raise') h = '<div class="cy-head"><em>' + esc(c.story ? W.story.place : W.place) + '</em><h2>' + esc(W.title) + '</h2><p>' + esc(c.story ? W.story.first : c.first ? W.first : W.again) + '</p></div>' + holdBtn(W.raise);
  else if (c.phase === 'pick') h = partHtml(s) + '<div class="cy-shelf"></div><div class="cy-bar">' + places + '<div class="cy-acts">' + (c.free
    ? '<div class="btn" data-glow="1">' + key('F', 0) + (Z.glow ? W.free.out : W.free.light) + '</div><div class="btn primary" data-done="1">' + key('ESC', 1) + W.free.done + '</div>'
    : (c.i ? '<div class="btn" data-back="1">' + W.back + '</div>' : '') + '<div class="btn primary go" data-next="1">' + key('F', 0) + W.next + '</div>') + '</div></div>';
  else if (c.phase === 'ready') h = '<div class="cy-part"><p>' + esc(W.ready) + '</p></div><div class="cy-bar">' + places + '<div class="cy-acts"><div class="btn" data-back="1">' + W.back + '</div>' + holdBtn(W.join) + '</div></div>';
  else if (c.phase === 'end') h = '<div class="cy-head"><h2>' + esc(W.done) + '</h2><p class="cy-made">' + steps().map(x => esc(pickOf(x.row).name)).join(' · ') + '</p><p>' + esc(W.doneLine) + '</p></div><div class="btn primary go" data-take="1">' + key('F', 0) + W.go + '</div>';
  const at = shelf && shelf.isConnected ? shelf.scrollLeft : null;
  el.innerHTML = (c.free || c.phase === 'lit' || c.phase === 'end' ? '' : '<div class="btn cy-leave" data-leave="1">' + key('ESC', 1) + esc(c.story ? W.story.leave : c.first ? W.leave : W.keep) + '</div>') + '<div class="cy-say" aria-live="polite"></div><div class="cy-foot ' + c.phase + (hold ? ' holds' : '') + '">' + h + '</div>' + (c.free && !mayHand() ? '<div class="cy-leave cy-wait">' + esc(W.free.wait) + '</div>' : c.free ? '<div class="btn cy-leave" data-byhand="1">' + key('R', 3) + (c.first ? W.free.first : W.free.again) + '</div>' : '');
  if (c.phase === 'pick'){
    const fresh = !shelf || shelf.dataset.row !== s.row || shelf.dataset.of !== String(!!c.free);
    if (fresh){ shelf = newShelf(s.row, shelfOf(s.row).map(o => ({ o, shut: !mine(s.row, o), fresh: news.includes(s.row + ':' + o.id) }))); shelf.dataset.of = String(!!c.free); }
    el.querySelector('.cy-shelf').replaceWith(shelf); if (!fresh && at != null) shelf.scrollLeft = at;
    markShelf(shelf, inHand(s.row).id, pickOf(s.row).id);
    const t = shelf.querySelector('.on'); if (t && (fresh || t.offsetLeft < shelf.scrollLeft || t.offsetLeft + t.offsetWidth > shelf.scrollLeft + shelf.clientWidth)) showTile(shelf, inHand(s.row).id);
  }
  if (pad.active) document.dispatchEvent(new CustomEvent('pad-glyphs'));
}

/* ---------- begun and ended ---------- */
// how: { done: called once it is over, either way · free: the builder · visit: opened as the builder, so it is one until it closes }
function begin({ done = null, free = false, visit = free, story = false } = {}){   // (story: on the terrace, and nobody leaves it without a saber)
  audioInit(); MUSIC.aside(true); document.exitPointerLock();   // (its own notes are what is heard here)
  const picks = wornPicks(loadPicks());
  c = { free, visit, story, phase: free ? 'pick' : 'raise', i: 0, picks: { ...picks, jedi: { ...picks.jedi } }, tried: null, told: false, first: !saberBuilt(), k: 0, held: false, auto: false, timers: [], done, wasLit: 0 };
  c.was = Object.fromEntries(steps().map(s => [s.row, pickOf(s.row).id]));
  openStage(c.picks, { master: c.first && !free, free, place: story ? 'terrace' : 'dojo' }); shelf = null;
  document.body.classList.add('ceremony-open'); document.body.classList.toggle('saber-builder', free); el.classList.add('open');
  if (free) goTo(0); else draw();
  c.pad = padHooks.own; padHooks.own = onPad;
  tone(98, 3, 0.05); c.raf = requestAnimationFrame(tick);
}
// everything put away, but nobody told yet
function strike(){
  const was = c; for (const t of c.timers) clearTimeout(t); cancelAnimationFrame(c.raf); padHooks.own = c.pad; c = null;
  document.body.classList.remove('ceremony-open', 'saber-builder'); el.classList.remove('open', 'free'); el.style.cursor = ''; el.innerHTML = '';
  dropShelf(); shelf = null; closeStage(); MUSIC.aside(false);
  return was;
}
function end(){
  if (!c) return;
  const was = strike();
  if (was.done) was.done();
  if (was.visit) document.dispatchEvent(new CustomEvent('builder-closed'));   // (the temple's forge goes back to the forge: ui/hub-ui.js)
}
function keep(rows){
  if (!rows.length) return;
  const all = loadPicks(); savePicks({ ...all, jedi: { ...(all.jedi || {}), ...Object.fromEntries(rows.map(row => [row, pickOf(row).id])) } });
  refreshWorn(); if (G.mode === 'play' && G.hero === 'jedi') attune();
}
const changed = () => steps().map(s => s.row).filter(row => pickOf(row).id !== c.was[row]);
function finish(plain){
  if (!c || c.phase !== 'end' && plain !== true) return;
  noteSaberBuilt();   // (first: it opens the parts that lay on the floor, so the picks hold)
  keep(steps().map(s => s.row));
  S.uiClick(); end();
}
function leave(){
  if (!c || c.phase === 'lit' || c.phase === 'end') return;
  if (c.story) return finish(true);
  S.uiClick();
  if (c.free){ keep(changed()); end(); }
  else if (c.visit){ const { done } = strike(); begin({ done, free: true }); }   // (begun from the builder: back to it, the saber as it was)
  else end();
}
// from the builder: the whole of it by hand, from the pieces on the floor
// (a first lightsaber is built in the story, on the terrace: nothing is built by hand before that night. Somebody past it has no such wait)
export const mayHand = () => saberBuilt() || !!profileOf('jedi').cleared[W.after];
function byHand(){ if (!c || !c.free || !mayHand()) return; S.uiClick(); keep(changed()); const { done } = strike(); begin({ done, visit: true }); }

// between runs only. done(): once it is over, either way
export function openCeremony(done){ if (c || runLive()) return false; begin({ done }); return true; }
export function openBuilder(done){ if (c || runLive()) return false; begin({ done, free: true }); return true; }
export function closeBuilder(){ if (builderOpen()){ if (c.free) keep(changed()); end(); } }
export function clearCeremony(){ if (c){ c.done = null; end(); } }
// the story's own. buildFirst(): as the scenes before the Ledger's choice come to it (game/pages.js), true once it is on. ceremonyAfter:
// the card in line for it as `chapter` closes (game/flow.js checkUnlocks), for a co-op guest, whose host's hands those scenes are in
const due = () => G.hero === 'jedi' && storyHero() === 'jedi' && !saberBuilt(), card = () => ({ key: 'ceremony', hud: '', skip: () => saberBuilt(), play: (over) => begin({ done: over, story: true }), stop: () => clearCeremony() });
export const saberDue = due;
export const buildFirst = () => due() && playStage(card());
export const ceremonyAfter = (chapter) => chapter === W.after && due() ? [card()] : [];

/* ---------- the controls: keys, mouse and touch, pad ---------- */
let downOn = null, drag = null;   // the control a press began on · a drag on the open air: { x, x0, far, t, v }
const HIT = '.btn, [data-place], [data-part]', picking = () => !!c && (c.phase === 'pick' || c.phase === 'ready');
const reach = (row) => { const i = steps().findIndex(s => s.row === row); if (i >= 0 && !(c.phase === 'pick' && i === c.i)){ c.told = true; S.uiClick(); goTo(i); } };
el.addEventListener('pointerdown', (e) => {
  e.stopPropagation(); downOn = e.target.closest(HIT);
  if (e.target.closest('[data-hold]')){ try { e.target.setPointerCapture(e.pointerId); } catch(x){} press(true); }
  else if (e.target === el && picking()){ drag = { x: e.clientX, x0: e.clientX, far: 0, t: e.timeStamp, v: 0 }; try { el.setPointerCapture(e.pointerId); } catch(x){} }
});
el.addEventListener('pointermove', (e) => {
  if (!c) return;
  if (drag){
    const d = (e.clientX - drag.x) * 0.011, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
    drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x0)); drag.v = d / dt; drag.t = e.timeStamp; drag.x = e.clientX;
    if (drag.far > 6) turnStage(d);
  } else if (e.pointerType === 'mouse'){ const at = picking() && e.target === el ? pieceAt(e.clientX, e.clientY) : null; Z.hover = at; el.style.cursor = at ? 'pointer' : picking() && e.target === el ? 'grab' : ''; }
});
for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, (e) => {
  if (c && c.held) press(false);
  const d = drag; drag = null; if (!d || !c || ev === 'pointercancel') return;
  if (d.far > 6){ if (e.timeStamp - d.t < 60) turnStage(0, Math.max(-7, Math.min(7, d.v))); return; }
  const at = picking() && pieceAt(e.clientX, e.clientY, e.pointerType === 'mouse' ? 12 : 22); if (at) reach(at);   // (a piece itself, pointed at)
});
for (const ev of ['mousedown', 'mouseup', 'contextmenu', 'touchstart']) el.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'contextmenu') e.preventDefault(); }, { passive: ev !== 'contextmenu' });
el.addEventListener('wheel', (e) => { e.stopPropagation(); if (shelf && !e.deltaX && e.target.closest('.cy-shelf')) shelf.scrollLeft += e.deltaY; }, { passive: true });
el.addEventListener('click', (e) => {
  e.stopPropagation(); audioInit(); if (!c) return;
  if (e.detail && e.target.closest(HIT) !== downOn) return;   // (a finger lifted off the hold comes down on whatever stands there now)
  const q = (s) => e.target.closest(s);
  if (q('[data-part]')){ const row = steps()[c.i].row; pick(row, ROW(row).options.find(o => o.id === q('[data-part]').dataset.part)); }
  else if (q('[data-next]')) step(1);
  else if (q('[data-back]')) step(-1);
  else if (q('[data-glow]')) glow();
  else if (q('[data-byhand]')) byHand();
  else if (q('[data-take]')) finish();
  else if (q('[data-leave]') || q('[data-done]')) leave();
  else if (q('[data-place]') && picking()) reach(steps()[+q('[data-place]').dataset.place].row);
});
function onKey(e){
  if (!c) return;
  const k = e.key.toLowerCase(), down = e.type === 'keydown';
  if (/^f\d+$/.test(k) || e.ctrlKey || e.metaKey) return;   // (the browser's own keys)
  if (c.free && (k === 'q' || k === 'e')) return;   // (the menu bar's pages: ui/menubar.js)
  e.preventDefault(); e.stopImmediatePropagation();
  if (c.free && k === 'enter'){ if (down && !e.repeat) leave(); return; }
  if (k === 'f' || k === 'enter' || k === ' '){ if (!e.repeat) press(down); return; }
  if (!down) return;
  if (k === 'arrowleft' || k === 'a') turn(-1); else if (k === 'arrowright' || k === 'd') turn(1);
  else if (k === 'arrowup' || k === 'w' || k === 'backspace') step(-1); else if (c.free && (k === 'arrowdown' || k === 's')) step(1); else if (k === 'escape') leave(); else if (k === 'r') byHand();
}
window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
// a pad: left and right choose, the right stick turns the pieces. In the ceremony A holds and goes on, X goes back a place,
// B leaves; in the builder up and down are the places, A lights the blade, B is done, Y builds it by hand, LB and RB turn the page
let stick = '';
function onPad(b, down, lx, ly, rx, ry, dt){
  if (!c) return false;
  const d = b[14] || lx < -0.6 ? 'left' : b[15] || lx > 0.6 ? 'right' : b[12] || ly < -0.6 ? 'up' : b[13] || ly > 0.6 ? 'down' : '';
  if (d !== stick){ stick = d; if (d === 'left' || d === 'right') turn(d === 'left' ? -1 : 1); else if (d && c.free) step(d === 'up' ? -1 : 1); }
  if (Math.abs(rx) > 0.2 && picking()) turnStage(rx * dt * 3.2);
  if (down(0)) press(true); else if (!b[0] && c && c.held) press(false);
  if (c && c.free){
    if (down(3)) byHand();
    else if (down(4) || down(5)) document.dispatchEvent(new CustomEvent('menu-turn', { detail: down(5) ? 1 : -1, cancelable: true }));
  } else if (c && down(2)) step(-1);
  if (c && down(1)) leave();
  return true;
}
