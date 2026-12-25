// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER CEREMONY: the Jedi builds their lightsaber by hand. The pieces are raised off the floor, one is chosen for each
// of the four places (whatever this Jedi has earned, and the plain ones that lie there the first time: data/saber-parts.js
// `earn: { built }`), they are brought together, and the blade is lit. data/ceremony.js has the words, ui/ceremony-stage.js
// the room it happens in.
//   · IN THE STORY it follows THE LAST LESSON, once, in the same line as the close's cards (ui/ability-card.js `play`), so
//     everything that waits for a card waits for it. Each Jedi in the party builds their own, on their own screen.
//   · ANY TIME BETWEEN RUNS, from the saber workbench or PROFILE > KEEPSAKES (openCeremony).
//   · What is built is the customizer's picks, the same the workbench saves, so it is the saber of every mode.
// Nothing is changed until TAKE IT: leaving before then leaves the saber as it was.
import { G } from '../state.js';
import { audioInit, sfx, S } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';
import { CEREMONY as W, CEREMONY_TUNE as T } from '../data/ceremony.js';
import { BENCH } from '../data/saber-parts.js';
import { CUSTOMIZE, swatchOf, wornPicks } from '../data/customize.js';
import { storyHero } from '../data/campaign.js';
import { optionOpen, refreshWorn } from './wardrobe.js';
import { loadPicks, savePicks } from '../player/mesh.js';
import { noteSaberBuilt, saberBuilt } from './keepsakes.js';
import { runLive } from './profile.js';
import { attune } from './saber-bench.js';
import { padHooks, pad } from '../engine/gamepad.js';
import { openStage, closeStage, setStageSaber, stageOpen, stageState as Z } from '../ui/ceremony-stage.js';

const el = document.createElement('div'); el.id = 'ceremony'; el.dataset.hero = 'jedi'; document.body.appendChild(el);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ROW = (id) => CUSTOMIZE.jedi.find(r => r.id === id);
const partOf = (row, id) => BENCH.find(b => b.id === row).parts.find(p => p.id === id);
const TONE = { saber: 392, hilt: 196, emitter: 294, pommel: 147 };   // each place's own note
const tone = (hz, len, vol, to) => sfx(hz, len, 'sine', vol, to, 'ui');

let c = null;   // the ceremony that is on: { phase, i, picks, first, held, downAt, auto, k, done, timers }
export const ceremonyOn = () => !!c;

/* ---------- what can be picked ---------- */
const open = (row, o) => optionOpen('jedi', ROW(row), o) || !!(o.earn && o.earn.built);
const choices = (row) => ROW(row).options.filter(o => open(row, o));
const pickOf = (row) => { const list = choices(row); return list.find(o => o.id === c.picks.jedi[row]) || list[0]; };
function pick(row, o){
  if (!o || o.id === c.picks.jedi[row]) return;
  c.picks = { ...c.picks, jedi: { ...c.picks.jedi, [row]: o.id } };
  setStageSaber(c.picks, row);
  // a crystal answers in its own voice, a part with its own weight
  const n = choices(row).indexOf(o), up = [1, 1.125, 1.25, 1.5, 1.6875, 0.75, 0.84375][n % 7];
  tone(TONE[row] * up, 1.1, 0.07); tone(TONE[row] * up * 2.003, 0.8, 0.025); S.uiClick();
  draw();
}
function turn(d){
  if (!c || c.phase !== 'pick') return;
  const row = W.steps[c.i].row, list = choices(row), at = list.indexOf(pickOf(row));
  if (list.length < 2) return void S.uiDeny();
  pick(row, list[(at + d + list.length) % list.length]);
}

/* ---------- the four places, one after another ---------- */
function goTo(i){
  c.i = i; c.phase = i < W.steps.length ? 'pick' : 'ready'; Z.focus = i < W.steps.length ? W.steps[i].row : null; Z.shot = 'near'; Z.want.join = 0;
  if (i < W.steps.length) tone(TONE[W.steps[i].row], 0.9, 0.045);
  draw();
}
function step(d){
  if (!c) return;
  if (d < 0){ if (c.phase === 'ready') goTo(W.steps.length - 1); else if (c.phase === 'pick' && c.i > 0) goTo(c.i - 1); return; }
  if (c.phase === 'pick'){ S.uiClick(); goTo(c.i + 1); }
}
// held: the pieces rise off the floor, and come together
const holds = () => !!c && (c.phase === 'raise' || c.phase === 'ready');
function press(on){
  if (!c) return;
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
function light(){
  c.phase = 'lit'; Z.focus = null; Z.want.join = 1; draw();
  sfx(1900, 0.05, 'square', 0.02, 900, 'ui');
  later(0.55, () => { Z.want.take = 1; Z.shot = 'lit'; tone(196, 1.6, 0.05, 392); });
  later(1.9, () => { Z.want.lit = 1; Z.flash = 1; S.ignite(G.stance === 'staff' || !G.stance ? 'niman' : G.stance, null, true); });
  let at = 1.9 + T.quiet;
  if (c.first) for (const line of W.master.lines){ later(at, () => say(line)); at += T.line; }
  later(at, () => { say(''); c.phase = 'end'; MUSIC.unlockSting(); draw(); });
}
function say(line){ const q = el.querySelector('.cy-say'); if (q) q.innerHTML = line ? '<b>' + esc(W.master.who) + '</b>' + esc(line) : ''; }

/* ---------- on screen ---------- */
const key = (k, b) => '<kbd class="' + (pad.active ? 'pg' : '') + '" data-b="' + b + '">' + k + '</kbd>';
function draw(){
  el.dataset.phase = c.phase;
  const s = W.steps[c.i], hold = holds();
  const places = '<div class="cy-places">' + W.steps.map((x, i) => '<span class="cy-place' + (c.phase === 'pick' && i === c.i ? ' on' : '') + (c.phase === 'ready' || i < c.i ? ' set' : '') + '" data-place="' + i + '"><i>' + esc(x.name) + '</i><b>' + esc(pickOf(x.row).name) + '</b></span>').join('') + '</div>';
  const holdBtn = (t) => '<div class="btn primary go cy-hold" data-hold="1"><i class="cy-fill"></i><span>' + key('F', 0) + esc(t) + '</span></div>';
  let h = '';
  if (c.phase === 'raise') h = '<div class="cy-head"><em>' + esc(W.place) + '</em><h2>' + esc(W.title) + '</h2><p>' + esc(c.first ? W.first : W.again) + '</p></div>' + holdBtn(W.raise);
  else if (c.phase === 'pick'){
    const o = pickOf(s.row), p = partOf(s.row, o.id), list = choices(s.row), n = list.indexOf(o), sw = s.row === 'saber' ? '<i class="cy-sw" style="--c:#' + (o.id === 'form' ? Z.col : swatchOf(o)).toString(16).padStart(6, '0') + '"></i>' : '';
    h = '<div class="cy-pick"><div class="btn cy-arrow" data-turn="-1" aria-label="Previous">‹</div><div class="cy-part"><em>' + esc(s.line) + '</em><h3>' + sw + esc(o.name) + '</h3><p>' + esc((p.line || p.ds).replace(/ No sidegrade\.$/, '')) + '</p><small>' + (n + 1) + ' of ' + list.length + '</small></div><div class="btn cy-arrow" data-turn="1" aria-label="Next one">›</div></div>' + places +
      '<div class="cy-acts">' + (c.i ? '<div class="btn" data-back="1">' + W.back + '</div>' : '') + '<div class="btn primary go" data-next="1">' + key('F', 0) + W.next + '</div></div>';
  } else if (c.phase === 'ready') h = '<div class="cy-part"><p>' + esc(W.ready) + '</p></div>' + places + '<div class="cy-acts"><div class="btn" data-back="1">' + W.back + '</div>' + holdBtn(W.join) + '</div>';
  else if (c.phase === 'end') h = '<div class="cy-head"><h2>' + esc(W.done) + '</h2><p class="cy-made">' + W.steps.map(x => esc(pickOf(x.row).name)).join(' · ') + '</p><p>' + esc(W.doneLine) + '</p></div><div class="btn primary go" data-take="1">' + key('F', 0) + W.go + '</div>';
  el.innerHTML = (c.phase === 'lit' || c.phase === 'end' ? '' : '<div class="btn cy-leave" data-leave="1">' + key('ESC', 1) + esc(c.first ? W.leave : W.keep) + '</div>') + '<div class="cy-say" aria-live="polite"></div><div class="cy-foot ' + c.phase + (hold ? ' holds' : '') + '">' + h + '</div>';
  if (pad.active) document.dispatchEvent(new CustomEvent('pad-glyphs'));
}

/* ---------- begun and ended ---------- */
function begin(done){
  audioInit(); document.exitPointerLock();
  const picks = wornPicks(loadPicks());
  c = { phase: 'raise', i: 0, picks: { ...picks, jedi: { ...picks.jedi } }, first: !saberBuilt(), k: 0, held: false, auto: false, timers: [], done };
  openStage(c.picks, { master: c.first });
  document.body.classList.add('ceremony-open'); el.classList.add('open'); draw();
  c.pad = padHooks.own; padHooks.own = onPad;
  tone(98, 3, 0.05); c.raf = requestAnimationFrame(tick);
}
function end(){
  if (!c) return;
  const done = c.done; for (const t of c.timers) clearTimeout(t); cancelAnimationFrame(c.raf); padHooks.own = c.pad; c = null;
  document.body.classList.remove('ceremony-open'); el.classList.remove('open'); el.innerHTML = '';
  closeStage();
  if (done) done();
}
function finish(){
  if (!c || c.phase !== 'end') return;
  noteSaberBuilt();   // (first: it opens the parts that lay on the floor, so the picks hold)
  const all = loadPicks(); savePicks({ ...all, jedi: { ...(all.jedi || {}), ...Object.fromEntries(W.steps.map(s => [s.row, pickOf(s.row).id])) } });
  refreshWorn(); if (G.mode === 'play' && G.hero === 'jedi') attune();
  S.uiClick(); end();
}
function leave(){ if (c && c.phase !== 'lit' && c.phase !== 'end'){ S.uiClick(); end(); } }

// between runs, from the workbench or the profile. done(): once it is over, either way
export function openCeremony(done){ if (c || runLive()) return false; begin(done); return true; }
export function clearCeremony(){ if (c){ c.done = null; end(); } }
// the story's own: the card in line for it as `chapter` closes, or none (game/flow.js checkUnlocks)
export const ceremonyAfter = (chapter) => chapter === W.after && G.hero === 'jedi' && storyHero() === 'jedi' && !saberBuilt()
  ? [{ key: 'ceremony', hud: '', play: (over) => begin(over), stop: () => clearCeremony() }] : [];

/* ---------- the controls: keys, mouse and touch, pad ---------- */
let downOn = null;   // the control a press began on
el.addEventListener('pointerdown', (e) => { e.stopPropagation(); downOn = e.target.closest('.btn, [data-place]'); if (e.target.closest('[data-hold]')){ try { e.target.setPointerCapture(e.pointerId); } catch(x){} press(true); } });
for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { if (c && c.held) press(false); });
for (const ev of ['mousedown', 'mouseup', 'contextmenu', 'touchstart', 'wheel']) el.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'contextmenu') e.preventDefault(); }, { passive: ev !== 'contextmenu' });
el.addEventListener('click', (e) => {
  e.stopPropagation(); audioInit(); if (!c) return;
  if (e.detail && e.target.closest('.btn, [data-place]') !== downOn) return;   // (a finger lifted off the hold comes down on whatever stands there now)
  const q = (s) => e.target.closest(s);
  if (q('[data-turn]')) turn(+q('[data-turn]').dataset.turn);
  else if (q('[data-next]')) step(1);
  else if (q('[data-back]')) step(-1);
  else if (q('[data-take]')) finish();
  else if (q('[data-leave]')) leave();
  else if (q('[data-place]') && (c.phase === 'pick' || c.phase === 'ready')) goTo(+q('[data-place]').dataset.place);
});
function onKey(e){
  if (!c) return;
  const k = e.key.toLowerCase(), down = e.type === 'keydown';
  if (/^f\d+$/.test(k) || e.ctrlKey || e.metaKey) return;   // (the browser's own keys)
  e.preventDefault(); e.stopImmediatePropagation();
  if (k === 'f' || k === 'enter' || k === ' '){ if (!e.repeat) press(down); return; }
  if (!down) return;
  if (k === 'arrowleft' || k === 'a') turn(-1); else if (k === 'arrowright' || k === 'd') turn(1);
  else if (k === 'arrowup' || k === 'w' || k === 'backspace') step(-1); else if (k === 'escape') leave();
}
window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
// a pad: A holds and goes on, left and right choose, X goes back a place, B leaves
let stick = 0;
function onPad(b, down, lx){
  if (!c) return false;
  const d = b[14] || lx < -0.6 ? -1 : b[15] || lx > 0.6 ? 1 : 0;
  if (d !== stick){ stick = d; if (d) turn(d); }
  if (down(0)) press(true); else if (!b[0] && c && c.held) press(false);
  if (c && down(2)) step(-1);
  if (c && down(1)) leave();
  return true;
}
