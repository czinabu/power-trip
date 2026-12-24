// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PAYOFF on the results screen (#runsummary .rs-pay, laid out by game/summary.js): what the run paid, read off its ledger
// (game/payoff.js). The rank XP counts up line by line and fills the rank's bar, then a tile for each new part, look or mode
// comes in with its picture (ui/prize-shots.js) and FIT IT NOW; under them the closest prize (#closest, game/next-up.js). A
// fall shows what was kept on one strip, and an ended Survival run gets the whole panel: it always ends in a fall.
//
// The words and the order of the lines: data/payoff.js. The look: styles/heroes/payoff.css, on the hero's --hx-* tokens.
//
// Everything is on the page in its final state from the start: the reveal only holds it back for a moment, so any key or click
// finishes it (and still does what it does), a slow machine loses nothing, and "reduce motion" skips it.
//
// EVERY MODE: missions, side missions, remixes, challenges, raids, survival and each campaign's end come through here, and in
// co-op each screen shows its own hero's. The hub, the training grounds and the sandbox pay nothing and show nothing.

import { G } from '../state.js';
import { audioInit, S } from '../audio/sfx.js';
import { PAID, WORTH } from '../data/payoff.js';
import { benchOf } from '../data/hero-benches.js';
import { CUSTOMIZE, wornOption, swatchOf } from '../data/customize.js';
import { tierName } from '../data/ngplus.js';
import { isArcadeId } from '../data/arcade.js';
import { isRaidId } from '../data/raids.js';
import { isSideId } from '../data/side-quests.js';
import { payoff, payoffEmpty } from '../game/payoff.js';
import { profileOf, track, ladder, rungOf, rungNeeds, xpGoal, crestLevel, ngNextTier, runLive } from '../game/profile.js';
import { closestPrize, rankAsk, partName, partKind } from '../game/next-up.js';
import { loadPicks, savePicks } from '../player/mesh.js';
import { overlay, refreshPicks, survivalUnlocked } from './menus.js';
import { missionOpen } from './missions-ui.js';
import { rankOpens } from './profile-ui.js';
import { dropPopups } from './popups.js';
import { prizeShots } from './prize-shots.js';
import { svgIcon } from './icons.js';
import { onRunChange } from '../net/foes.js';
import { on as onNet } from '../net/session.js';
import { crestSvg } from './crest.js';
import { crestSay } from '../data/crest.js';
import { lookOfRank } from '../data/rank-looks.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
const low = (s) => s.charAt(0) + s.slice(1).toLowerCase().replace(/dc-15/, 'DC-15');   // SQUAD SPECIALIST → Squad specialist
const pct = (f) => (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%';

/* ---------- the rank XP box ---------- */
function lineHtml(r, x, i){
  const many = x.count > 1, say = many && r.many ? r.many : r.say;
  return '<li style="--i:' + i + '"><span>' + esc(say) + (many ? ' <i>×' + x.count + '</i>' : '') + '</span>' + (r.first ? '<em>FIRST TIME</em>' : '') + '<b>+' + num(x.n) + '</b></li>';
}
// the hero's emblem, off their card on the home screen; past the top rank, their crest (ui/crest.js)
function emblem(hero, crest = 0){
  if (crest) return crestSvg(hero, crest);
  const e = document.querySelector('#hero-' + hero + ' .hi'); return e ? '<svg viewBox="0 0 64 64" aria-hidden="true">' + e.innerHTML + '</svg>' : '';
}
// the emblem, the rank's name and its bar: from `was` to `now` on the way to the next rank that asks for rank XP, or to the
// crest's next level. `tag`: what has just come (NEW RANK, CREST 4)
function rankRow(hero, rung, crest, was, now, tag = ''){
  const g = xpGoal(hero, rung, crest), len = g.to - g.from, at = (n) => Math.max(0, Math.min(len, n - g.from)), k = (n) => at(n) / len;
  return '<span class="py-emb' + (crest ? ' crested' : '') + '">' + emblem(hero, crest) + '</span>' +
    '<div><h4>' + esc(ladder(hero)[rung].nm) + (crest && !tag ? ' <small>CREST ' + crest + '</small>' : '') + (tag ? ' <em class="py-new">' + tag + '</em>' : '') + '</h4>' +
    '<div class="py-bar"><i class="was" style="width:' + pct(k(was)) + '"></i><i class="got" style="left:' + pct(k(was)) + ';width:' + pct(k(now) - k(was)) + '"></i></div>' +
    '<p class="py-to"><b data-was="' + at(was) + '" data-now="' + at(now) + '" data-of=" / ' + num(len) + '">' + num(at(now)) + ' / ' + num(len) + '</b> to ' + esc(g.nm) + '</p></div>';
}
const tagOf = (L) => L.ranks.length ? 'NEW RANK' : L.crest ? 'CREST ' + L.crest : '';
function xpBox(L){
  const T = track(L.hero), p = profileOf(L.hero), was = Math.max(0, p.xp - L.total), rung = rungOf(L.hero, p), next = ladder(L.hero)[rung + 1], goal = xpGoal(L.hero, rung, crestLevel(L.hero, p));
  const rows = PAID.filter(r => L.xp.has(r.id)).map((r, i) => lineHtml(r, L.xp.get(r.id), i)).join('');
  const opened = [...new Set(L.ranks.flatMap(r => rankOpens(L.hero, r)))];
  // what the next rank asks besides rank XP (the bar says that)
  const asks = next ? rungNeeds(L.hero, p, rung + 1).filter(n => !n.ok && n.what !== 'xp').map(n => (goal.rung !== rung + 1 ? next.nm + ': ' : '') + rankAsk(n, L.hero)) : [];
  return '<section class="py-box"><h3><span>' + T.unit + ' EARNED</span><b class="py-sum" data-n="' + L.total + '">+' + num(L.total) + '</b></h3>' +
    (rows ? '<ul class="py-lines">' + rows + '</ul>' : '<p class="py-none">Nothing this time. A cleared wave pays ' + WORTH.wave + '.</p>') +
    '<div class="py-rank' + (tagOf(L) ? ' up' : '') + '">' + rankRow(L.hero, rung, crestLevel(L.hero, p), was, p.xp, tagOf(L)) + '</div>' +
    (opened.length || asks.length ? '<div class="py-chips">' + chips('IT OPENS', opened, '') + chips(goal.rung === rung + 1 ? 'ALSO ASKS' : 'NEXT RANK', asks, ' class="ask"') + '</div>' : '') + '</section>';
}
// a few words in boxes, their label never left behind at the end of a line
const chips = (label, words, cls) => words.map((x, i) => { const w = '<span' + cls + '>' + esc(x) + '</span>'; return i ? w : '<div><b>' + label + '</b>' + w + '</div>'; }).join('');

/* ---------- the tiles: what is new, with its picture ---------- */
// the picture a row falls back to where it can't be drawn (or the part changes nothing you can see: a cell, a specialist)
const ROW_ICON = { saber: 'gem', hilt: 'blade', emitter: 'blade', pommel: 'blade', forged: 'forge', signet: 'shield', helmod: 'helm', jetpack: 'rocket', vambrace: 'wrench', chest: 'shield2',
  pack: 'bolt', specialist: 'party', plate: 'helm', marking: 'thrust', hgear: 'scope', backpack: 'grid', stock: 'bolts', finish: 'bolts', blasters: 'bolts',
  robetrim: 'user', neck: 'user', guard: 'shield2', helmpaint: 'helm', capetrim: 'user', pelt: 'user', banner: 'gate', kamatrim: 'user', cloak: 'user' };
const tile = (cls, pic, kick, name, line, act = '') => '<article class="py-tile ' + cls + '">' + pic + '<div class="py-tx"><h5>' + esc(kick) + '</h5><h4>' + esc(name) + '</h4><p>' + esc(line) + '</p>' + act + '</div></article>';
const picBox = (key, icon, col) => '<div class="py-pic"' + (key ? ' data-pic="' + key + '"' : '') + (col != null ? ' style="--c:' + hex(col) + '"' : '') + '>' + svgIcon(icon) + '</div>';
const rowOf = (hero, id) => CUSTOMIZE[hero].find(r => r.id === id);
const worn = (hero, row, id) => { const R = rowOf(hero, row); return !!R && wornOption(hero, R, loadPicks()[hero] || {}).id === id; };
// the button that puts it on. Between runs only (a run keeps what it was started in), so a fall in the middle of one has none
const fitBtn = (hero, row, id, word = 'FIT IT NOW', done = 'FITTED') => runLive() ? '' : '<div class="btn py-fit' + (worn(hero, row, id) ? ' done' : '') + '" data-fit="' + row + ':' + id + '" data-done="' + done + '">' + (worn(hero, row, id) ? done : word) + '</div>';
function partTile(hero, { row, id }){
  const part = (benchOf(hero).find(r => r.id === row) || { parts: [] }).parts.find(x => x.id === id);
  if (!part) return '';
  return tile('part', picBox(row + ':' + id, ROW_ICON[row] || 'spark', part.col), 'NEW ' + partKind(hero, row), partName(hero, row, part), part.ds || part.line || '', fitBtn(hero, row, id));
}
// a look a rank brought (data/rank-looks.js), on its own tile
const rankLooks = (L) => L.ranks.map(i => lookOfRank(L.hero, ladder(L.hero)[i].id)).filter(Boolean);
const lookTile = (hero, k) => tile('look', picBox(k.row + ':' + k.id, ROW_ICON[k.row] || 'helm'), 'NEW LOOK · ' + k.label, k.name, k.line || 'In APPEARANCE.', fitBtn(hero, k.row, k.id, 'WEAR IT NOW', 'WORN'));
// the crest's new level: the crest itself, and what the level put on it
const crestTile = (hero, level) => tile('crest', '<div class="py-pic crested">' + crestSvg(hero, level, { added: 1 }) + '</div>', 'YOUR CREST', 'Crest ' + level, crestSay(hero, level));
// the looks a campaign's end opens, on one tile: the hero in them
function looksTile(hero, looks){
  const all = looks.map(({ row, id }) => { const R = rowOf(hero, row); return R && { R, o: R.options.find(x => x.id === id) }; }).filter(x => x && x.o);
  if (!all.length) return '';
  const one = all.length === 1 ? all[0] : null, pic = picBox('looks', 'helm', one && one.R.kind === 'color' ? swatchOf(one.o) : null);
  const names = all.map(x => x.o.name), line = one ? low(one.R.label) : names.slice(0, 4).join(', ') + (names.length > 4 ? ' and ' + (names.length - 4) + ' more' : '') + ', in APPEARANCE.';
  return tile('looks', pic, one ? 'NEW LOOK' : 'NEW LOOKS', one ? one.o.name : all.length + ' looks unlocked', line, one ? fitBtn(hero, one.R.id, one.o.id, 'WEAR IT NOW', 'WORN') : '');
}
const OPENED = {
  survival: () => ['waves', 'Survival', 'Endless waves and one high score. Every wave you clear pays rank XP.'],
  gate: () => ['gate', 'Act IV · The Sith Gate', 'The chapters after the three stories, for one to four heroes of any kind.'],
  ng: (hero) => ['cycle', tierName(ngNextTier(hero)), 'The campaign again with your rank, parts and looks, against tougher foes.'],
};
const TILES = 4;   // the most shown at once: any more parts are named on one line under them
function tilesHtml(L){
  const open = L.opened.filter(k => OPENED[k]).map(k => { const [ic, nm, line] = OPENED[k](L.hero); return tile('opened', picBox('', ic), 'NOW OPEN', nm, line); });
  const mine = rankLooks(L), byRank = (x) => mine.some(k => k.row === x.row && k.id === x.id);
  const looks = [...mine.slice(-2).map(k => lookTile(L.hero, k)), looksTile(L.hero, L.looks.filter(x => !byRank(x))), L.crest ? crestTile(L.hero, L.crest) : ''].filter(Boolean);
  const room = Math.max(1, TILES - open.length - looks.length);
  const rest = L.parts.slice(room).map(({ row, id }) => { const part = (benchOf(L.hero).find(r => r.id === row) || { parts: [] }).parts.find(x => x.id === id); return part ? partName(L.hero, row, part) : ''; }).filter(Boolean);
  rest.push(...mine.slice(0, -2).map(k => k.name));   // (three ranks at once: an old profile catching up)
  const all = [...L.parts.slice(0, room).map(x => partTile(L.hero, x)), ...looks, ...open].filter(Boolean);
  return (all.length ? '<div class="py-tiles">' + all.map((h, i) => h.replace('<article ', '<article style="--i:' + i + '" ')).join('') + '</div>' : '') +
    (rest.length ? '<p class="py-rest">Also new: ' + rest.map(esc).join(', ') + '.</p>' : '');
}

/* ---------- a fall: what was kept ---------- */
function keptHtml(L){
  const T = track(L.hero), bits = PAID.filter(r => L.xp.has(r.id)).map(r => { const x = L.xp.get(r.id); return esc(x.count > 1 && r.many ? r.many : r.say) + (x.count > 1 ? ' ×' + x.count : ''); });
  const news = [...L.ranks.map(r => ladder(L.hero)[r].nm), ...(L.crest ? ['Crest ' + L.crest] : []), ...L.parts.map(({ row, id }) => { const part = (benchOf(L.hero).find(r => r.id === row) || { parts: [] }).parts.find(x => x.id === id); return part ? partName(L.hero, row, part) : ''; })].filter(Boolean);
  return '<div class="py-kept"><b>YOU KEEP</b>' + (L.total ? '<span class="xp">+' + num(L.total) + ' ' + T.unit + '</span>' : '') +
    news.map(n => '<span class="new">' + svgIcon('spark') + esc(n) + '</span>').join('') + (bits.length ? '<small>' + bits.join(' · ') + '</small>' : '') + '</div>';
}

/* ---------- the closest prize ---------- */
const justPlayed = () => G.endless ? 'endless' : G.chapter >= 0 ? 'campaign' : isRaidId(G.missionId) ? 'raid' : isArcadeId(G.missionId) ? 'arcade' : isSideId(G.missionId) ? 'side' : 'mission';
function closestHtml(hero){
  const c = closestPrize(hero, { open: missionOpen, survival: survivalUnlocked(), just: justPlayed() });
  if (!c) return '';
  const col = c.part && c.part.col != null ? ' style="--c:' + hex(c.part.col) + '"' : '', pic = c.kind === 'part' ? c.row + ':' + c.part.id : c.look ? c.look.row + ':' + c.look.id : '';
  return '<span class="nr-k">CLOSEST PRIZE</span><span class="cl-ic' + (c.kind === 'crest' ? ' crested' : '') + '"' + col + (pic ? ' data-part="' + pic + '"' : '') + '>' +
    (c.kind === 'rank' ? emblem(hero) : c.kind === 'crest' ? crestSvg(hero, crestLevel(hero) + 1) : svgIcon(ROW_ICON[c.row] || 'spark')) + '</span>' +
    '<span class="cl-tx"><b>' + esc(c.name) + (c.look ? ' <i>' + esc(c.look.name) + '</i>' : '') + '</b><em>' + esc((c.kind === 'part' && hero !== 'jedi' ? low(partKind(hero, c.row)) + ' · ' : '') + c.ask) + '</em></span>' +
    (c.need > 1 && c.have > 0 ? '<span class="cl-bar"><i style="width:' + pct(c.have / c.need) + '"></i></span><span class="cl-n">' + num(c.have) + ' / ' + num(c.need) + '</span>' : '');
}

/* ---------- the reveal ---------- */
const HOLD = 420, LINE = 190, FILL = 600, UP = 520, TILE = 260;   // ms: before it starts (the screen is still rising) · a line · the bar's fill · a promotion's own moment · a tile
let run = null;   // { box, timers, raf, shoot, promote, fill } while it plays
const later = (ms, fn) => run && run.timers.push(setTimeout(fn, ms));
function reveal(box, L){
  finish();
  const shoot = once(() => pictures(box, L));
  if (matchMedia('(prefers-reduced-motion:reduce)').matches){ setTimeout(() => { shoot(); prizePicture(); }, HOLD); return; }
  const lines = L.xp.size, tiles = box.querySelectorAll('.py-tile').length, ups = !!tagOf(L);
  const at = { bar: lines * LINE, up: lines * LINE + FILL + 80, tiles: lines * LINE + FILL + (ups ? UP : 0) }, sum = box.querySelector('.py-sum'), row = box.querySelector('.py-rank');
  // a promotion fills the old rank's bar first, then the new one takes its place
  const won = row.innerHTML, promote = once(() => { row.innerHTML = won; row.classList.add('up'); });
  if (ups){
    const p = profileOf(L.hero), was = Math.max(0, p.xp - L.total), rung = L.ranks.length ? L.ranks[0] - 1 : rungOf(L.hero, p);
    row.innerHTML = rankRow(L.hero, rung, L.ranks.length ? 0 : crestLevel(L.hero, { ...p, xp: was }), was, p.xp); row.classList.remove('up');
  }
  // (the number under the bar goes up with it)
  const to = row.querySelector('.py-to [data-was]'), fill = (k) => { if (to) to.textContent = num(+to.dataset.was + (to.dataset.now - to.dataset.was) * k) + to.dataset.of; };
  run = { box, timers: [], raf: 0, shoot, promote, fill };
  box.classList.add('hold'); sum.textContent = '+0'; fill(0);
  later(HOLD, () => {
    shoot();   // (the pictures hold the page for a moment: before anything on it moves)
    const css = { line: LINE, bar: at.bar, new: 0, chips: ups ? at.up + 260 : at.bar + 420, tiles: at.tiles, tile: TILE };
    for (const k in css) box.style.setProperty('--' + k, css[k] + 'ms');
    box.classList.replace('hold', 'go');
    const t0 = performance.now(), long = Math.max(300, lines * LINE + 160);
    const step = () => {
      if (!run) return;
      const t = performance.now() - t0, k = Math.min(1, t / long), b = Math.max(0, Math.min(1, (t - at.bar) / FILL));
      sum.textContent = '+' + num(L.total * k); fill(b);
      if (k < 1 || b < 1) run.raf = requestAnimationFrame(step);
    };
    step();
    for (let i = 0; i < lines; i++) later(i * LINE, () => S.uiHover());
    if (ups) later(at.up, () => { row.style.setProperty('--bar', '0ms'); promote(); S.reward(2); });
    for (let i = 0; i < tiles; i++) later(at.tiles + i * TILE, () => S.reward(1));
    later(at.tiles + tiles * TILE + 500, finish);
  });
}
function finish(){
  if (!run) return;
  const { box, timers, raf, shoot, promote, fill } = run; run = null;
  for (const t of timers) clearTimeout(t);
  cancelAnimationFrame(raf);
  fill(1); promote();
  box.classList.remove('hold', 'go');
  const sum = box.querySelector('.py-sum'); if (sum) sum.textContent = '+' + num(sum.dataset.n);
  setTimeout(shoot, 0);   // (skipped before they were taken: right after the press that skipped it)
  setTimeout(prizePicture, 60);
}
const once = (fn) => { let done = false; return () => { if (!done){ done = true; fn(); } }; };
// any key or click shows it all at once (and still does what it does)...
for (const ev of ['pointerdown', 'wheel']) window.addEventListener(ev, finish, { capture: true, passive: true });
window.addEventListener('keydown', (e) => { if (e.repeat || !run) return; if (e.key === 'Enter') e.preventDefault(); finish(); }, true);
// ...but Enter and the controller's A and MENU press the main button without anyone pointing at it (engine/gamepad.js clicks it
// itself, with no pointer going down first), so while it plays the first press only shows it all: one left over from the
// fight can't skip what the fight paid
overlay.addEventListener('click', (e) => { if (!run) return; e.stopImmediatePropagation(); e.preventDefault(); finish(); }, true);
// each new part on this hero's own saber, armour or rifle, over the icon its tile starts with
function pictures(box, L){
  if (!box.isConnected) return;
  const boxes = [...box.querySelectorAll('[data-pic]')], want = boxes.map(b => b.dataset.pic);
  if (!want.length) return;
  const mine = rankLooks(L), one = [...L.parts, ...mine].filter(x => want.includes(x.row + ':' + x.id));
  const shots = prizeShots(L.hero, one, want.includes('looks') ? L.looks.filter(x => !mine.some(k => k.row === x.row && k.id === x.id)) : []);
  for (const b of boxes) putPicture(b, shots.get(b.dataset.pic));
}
function putPicture(b, url){ if (!url) return; const im = new Image(); im.alt = ''; im.src = url; b.append(im); }
// the closest prize's, once everything has settled (it is a figure of its own to build): it isn't on this hero yet
function prizePicture(){
  const b = document.querySelector('#closest:not([hidden]) [data-part]'), L = payoff(); if (!b || !L || b.querySelector('img')) return;
  const key = b.dataset.part, [row, id] = key.split(':');
  putPicture(b, prizeShots(L.hero, [{ row, id }]).get(key));
}

/* ---------- on the screen ---------- */
let drawn = null;   // the run's summary this was drawn for (the screen is set again on every pick from CHANGE)
const NOTES = /^n:(RANK EARNED|CREST|SABER PART|LOCKER PART|FORGED PIECE|MEDALS?) · /;   // the corner notes that say in passing what is on this screen for good
function draw(state){
  const s = G.stats && G.stats.summary, box = document.querySelector('#runsummary .rs-pay'), closest = $('closest');
  const ended = (state === 'victory' || state === 'dead') && !!s && !!box && !(G.sandbox || G.training || G.hub);
  const L = ended ? payoff() : null, full = !!L && (state === 'victory' || s.endless), kept = !!L && !full && !payoffEmpty(L);
  overlay.classList.toggle('paid', full); overlay.classList.toggle('kept', kept);
  if (!full) closest.hidden = true;
  if (!L){ finish(); if (!ended) drawn = null; return; }
  if (drawn === s) return;
  drawn = s;
  dropPopups(k => NOTES.test(k));
  if (kept) box.innerHTML = keptHtml(L);
  if (!full) return;
  box.innerHTML = xpBox(L) + tilesHtml(L);
  closest.innerHTML = closestHtml(L.hero); closest.hidden = !closest.innerHTML;
  foldFight();
  reveal(box, L);
}
document.addEventListener('overlaystate', (e) => draw(e.detail));

// the fight's numbers: beside the payoff where there is room for two columns, one line to open under it where there isn't
const wide = matchMedia('(min-width:1080px)');
function foldFight(){ const d = document.querySelector('#overlay.paid #runsummary .rs-more'); if (d) d.open = wide.matches; }
wide.addEventListener('change', foldFight);

// the buttons keep to the bottom edge while the list above them runs past it (.over: their own place is out of sight below)
const end = document.createElement('i'); overlay.querySelector('.ov-actions').after(end);
new IntersectionObserver(([e]) => overlay.classList.toggle('over', !e.isIntersecting), { root: overlay }).observe(end);

// FIT IT NOW: on the hero's picks at once (what the bench saves: player/mesh.js), worn from the next run on (ui/menus.js dresses
// the hero again as it loads)
$('runsummary').addEventListener('click', (e) => {
  const b = e.target.closest('[data-fit]'); if (!b) return;
  e.stopPropagation(); audioInit();
  const L = payoff(); if (!L || runLive() || b.classList.contains('done')) return;
  const [row, id] = b.dataset.fit.split(':'), picks = loadPicks();
  savePicks({ ...picks, [L.hero]: { ...(picks[L.hero] || {}), [row]: id } });
  // (two new parts of one row: the last one pressed is the one on)
  for (const x of $('runsummary').querySelectorAll('[data-fit^="' + row + ':"]')){ const on = x === b; x.classList.toggle('done', on); x.textContent = on ? x.dataset.done : x.dataset.done === 'WORN' ? 'WEAR IT NOW' : 'FIT IT NOW'; }
  S.reward(0);
});

// a co-op guest's results follow the host: a new run to join, one that ended, the room lost (ui/menus.js hosted)
const again = () => { if (G.mode === 'victory' && overlay.style.display === 'flex') refreshPicks(); };
onRunChange(again); onNet('status', again);
