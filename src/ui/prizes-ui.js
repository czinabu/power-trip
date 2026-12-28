// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PRIZES PAGE (PROFILE › PRIZES): every part and look this hero can win. One row for each thing that hands them out
// (data/prize-rows.js), the nearest first, each prize a picture of it on this hero (ui/prize-shots.js) over its piece of the
// row's bar: won ones lit, the next one with how far along it is, the rest waiting in the dark. One prize's detail stands
// beside them: what it is, what it asks, where to do that, and PUT IT ON once it is won. The page opens on what is new
// since it was last looked at, or else on the closest prize.
//
// Nothing is listed here by hand: a prize added to a bench (data/hero-benches.js) or a rank (data/rank-looks.js) is on the
// page by itself. The pictures are drawn as their tiles come into view, one figure at a time, and kept until the hero looks
// different. The look: styles/heroes/prizes.css, on the shown hero's --hx-* tokens.

import { audioInit, S } from '../audio/sfx.js';
import { PRIZE_ROWS } from '../data/prize-rows.js';
import { CUSTOMIZE, wornOption, wornPicks, withPick } from '../data/customize.js';
import { partOf, BENCH_NAME } from '../data/hero-benches.js';
import { earnProgress, earnText } from '../data/saber-parts.js';
import { lookOfRank } from '../data/rank-looks.js';
import { chapterOrder } from '../data/campaign.js';
import { profileOf, ladder, rungOf, rungAt, rungNeeds, rankName, partNews, seePartNews, runLive } from '../game/profile.js';
import { closestPrize, partName, partKind, chapterName } from '../game/next-up.js';
import { shownPart } from '../game/not-yet.js';
import { refreshWorn } from '../game/wardrobe.js';
import { loadPicks, savePicks } from '../player/mesh.js';
import { addProfileView, rankNeed, leanNow } from './profile-ui.js';
import { missionOpen } from './missions-ui.js';
import { survivalUnlocked } from './menus.js';
import { prizeShots, together, isWeapon, VIEWS, ROW_ICON } from './prize-shots.js';
import { svgIcon } from './icons.js';
import { PLACES } from '../data/places.js';
import { missionTitle } from '../game/mission.js';
import { medalsOf } from '../game/profile.js';
import { medalPips } from './medals-ui.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
const pct = (f) => Math.round(Math.max(0, Math.min(1, f)) * 100) + '%';

/* ---------- what there is to win ---------- */
// { key, row, id, name, full: with its row's word (a Temple hilt), kind, line, earn, col, look: put on in APPEARANCE }
const books = {};
export function book(h){
  return (books[h] ||= CUSTOMIZE[h].flatMap(R => R.options.filter(o => o.earn).map(o => {
    const part = R.bench && partOf(h, R.id, o.id);
    const line = part ? part.ds || part.line : o.line || (lookOfRank(h, ladder(h)[ladder(h).length - 1].id) || {}).line;
    return { key: R.id + ':' + o.id, row: R.id, id: o.id, name: o.name, full: part ? partName(h, R.id, part) : o.name, kind: part ? partKind(h, R.id) : R.label, line: line || '', earn: o.earn, col: part ? part.col : null, look: !part };
  }))).filter(x => shownPart(x.row, x.id));   // (nothing of the jetpack before he has one)
}
const askOf = (x) => Object.keys(x.earn)[0];
// where a prize stands on its row: a number asks for itself, a chapter by its place in the story, a rank by its rung
function place(h, x){
  const k = askOf(x), v = x.earn[k];
  if (k === 'chapter') return chapterOrder(null, h).findIndex(c => c.id === v);
  if (k === 'won') return 500;
  if (k === 'ng') return 500 + v;
  if (k === 'rank') return rungAt(h, v);
  if (k === 'top') return 900;
  if (k === 'place') return PLACES.findIndex(p => p.id === x.id);
  return v;
}
const rows = (h) => PRIZE_ROWS.map(r => ({ ...r, list: book(h).filter(x => r.asks.includes(askOf(x))).sort((a, b) => place(h, a) - place(h, b)) })).filter(r => r.list.length);
const wonIt = (p, x) => { const e = earnProgress(p, x.earn); return e.have >= e.need; };
// how far along a prize is, 0 to 1. A rank's: how much of the climb is done from the row's last prize to it
function along(h, p, x, last){
  if (!isRank(x)){ const e = earnProgress(p, x.earn); return e.have / Math.max(1, e.need); }
  const to = rungFor(h, x), from = last ? rungFor(h, last) : 0, at = rungOf(h, p), next = rungNeeds(h, p, at + 1);
  const part = next.length ? next.reduce((a, n) => a + (n.ok ? 1 : n.need ? Math.min(1, n.have / n.need) : 0), 0) / next.length : 0;
  return (at - from + part) / Math.max(1, to - from);
}
const isRank = (x) => !!(x.earn.rank || x.earn.top);
const rungFor = (h, x) => x.earn.top ? ladder(h).length - 1 : rungAt(h, x.earn.rank);
const needsOf = (h, p, x) => rungNeeds(h, p, rungFor(h, x));
// THE KILL HOUSE → The Kill House
const small = (s) => s.toLowerCase().split(' ').map((w, i) => i && /^(of|the|and|a|on|in|to)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const count = (r, n) => { const [one, many] = r.u.split('|'); return n + ' ' + (n === 1 ? one : many); };
// what a prize asks, in the few words under its tile
function askShort(h, r, x){
  const k = askOf(x), v = x.earn[k];
  if (r.u) return count(r, v);
  if (k === 'chapter') return small(chapterName(v, h));
  if (k === 'won') return 'Beat it';
  if (k === 'built') return 'Build it by hand';
  if (k === 'place') return small(v);
  if (k === 'ng') return 'NEW GAME+ ' + ['', 'I', 'II', 'III'][v];
  if (isRank(x)) return small(ladder(h)[rungFor(h, x)].nm);
  return v + ' ' + leanNow(h, k);
}
// how far the hero is on a row
function rowNow(h, p, r){
  if (r.u) return count(r, earnProgress(p, r.list[0].earn).have);
  if (r.id === 'places') return r.list.filter(x => wonIt(p, x)).length + ' of ' + r.list.length + ' mastered';
  if (r.id === 'rank') return small(rankName(h));
  if (r.id === 'built') return wonIt(p, r.list[0]) ? 'built' : 'not built yet';
  if (r.id === 'story'){ const all = chapterOrder(null, h); return p.won > 0 ? 'beaten' : all.filter(c => p.cleared[c.id]).length + ' of ' + all.length + ' chapters'; }
  return leanNow(h);
}

/* ---------- drawn ---------- */
const open = {};   // per hero: the prize whose detail shows
const news = {};   // per hero: what was new when the page was opened (its NEW stays while you look)
const worn = (h, x) => { const R = CUSTOMIZE[h].find(r => r.id === x.row); return !!R && wornOption(h, R, loadPicks()[h] || {}).id === x.id; };
const drawable = (h, row) => !!VIEWS[h][row];   // (a power cell, a specialist, a forged temper: nothing to see, so its icon on a disc of its colour)
const picOf = (h, x) => { const u = kept(h).get(x.key); return (u ? '<img alt="" src="' + u + '">' : '') + svgIcon(ROW_ICON[x.row] || 'spark'); };
const tint = (x) => x.col != null ? ' style="--c:' + hex(x.col) + '"' : '';
function tile(h, p, r, x, next){
  const won = wonIt(p, x), f = won ? 1 : x === next ? along(h, p, x, r.list[r.list.indexOf(x) - 1]) : 0;
  return '<button type="button" class="pz-tile' + (won ? ' won' : x === next ? ' next' : '') + (x.key === open[h] ? ' sel' : '') + '" data-prize="' + x.key + '" aria-label="' + esc(x.full + ', ' + askShort(h, r, x) + (won ? ', won' : '')) + '">' +
    '<span class="pz-pic' + (drawable(h, x.row) ? '' : ' flat') + '"' + tint(x) + ' data-shot="' + x.key + '">' + picOf(h, x) + '</span><span class="pz-bar">' + (f > 0 ? '<i style="width:' + pct(f) + '"></i>' : '') + '</span>' +
    (news[h].includes(x.key) ? '<em class="pf-new">NEW</em>' : won ? '<i class="pz-ok">✓</i>' : '') +
    '<b>' + esc(x.name) + '</b><small>' + esc(askShort(h, r, x)) + '</small></button>';
}
function rowHtml(h, p, r){
  // (a row is climbed in order, all but the places: there the nearest to done is next)
  const left = r.list.filter(x => !wonIt(p, x)), next = r.id === 'places' ? left.reduce((a, x) => !a || along(h, p, x) > along(h, p, a) ? x : a, null) : left[0], n = r.list.filter(x => wonIt(p, x)).length;
  return '<section class="pz-row' + (next ? '' : ' full') + '" data-pzrow="' + r.id + '"><h4>' + svgIcon(r.ic) + '<span>' + esc(r.nm) + '</span><em>' + esc(rowNow(h, p, r)) + '</em><b>' + n + ' / ' + r.list.length + '</b></h4>' +
    '<div class="pz-line">' + r.list.map(x => tile(h, p, r, x, next)).join('') + '</div></section>';
}
// a place's missions, each with the medals this hero has from it (one still locked keeps its name)
const placeList = (h, x) => '<ul class="pz-place">' + x.earn.of.map(id => '<li><span>' + (missionOpen(id) ? esc(small(missionTitle(id, h))) : 'Not open yet') + '</span>' + medalPips(medalsOf(id, h).m) + '</li>').join('') + '</ul>';
// one prize, whole
function detail(h){
  const p = profileOf(h), x = book(h).find(b => b.key === open[h]); if (!x) return '';
  const r = PRIZE_ROWS.find(r => r.asks.includes(askOf(x))), won = wonIt(p, x), e = earnProgress(p, x.earn);
  const ask = isRank(x) ? '<span class="pf-op">' + (won ? 'CAME WITH ' : 'COMES WITH ') + esc(ladder(h)[rungFor(h, x)].nm) + '</span>' + (won ? '' : '<ul>' + needsOf(h, p, x).map(n => rankNeed(n, h)).join('') + '</ul>')
    : '<span class="pf-op">' + esc(earnText(x.earn, (id) => chapterName(id, h))) + '</span>' + (!won && e.need > 1 ? '<div class="pz-far"><span class="pf-mbar"><i style="width:' + pct(e.have / e.need) + '"></i></span><b>' + Math.min(e.have, e.need) + ' / ' + e.need + '</b></div>' : '') + (x.earn.place ? placeList(h, x) : '');
  const where = x.look ? 'APPEARANCE' : 'the ' + BENCH_NAME[h];
  const act = !won ? '<p class="pf-note">' + esc(r.how) + '</p>'
    : runLive() ? '<p class="pf-got">✓ YOURS</p><p class="pf-note">Put it on between runs, here or in ' + esc(where) + '.</p>'
    : worn(h, x) ? '<p class="pf-got">✓ YOURS, AND ON</p>' : '<span class="btn pf-add" data-puton="' + x.key + '">PUT IT ON</span>';
  return '<div class="pz-big' + (won ? '' : ' shut') + (drawable(h, x.row) ? '' : ' flat') + '"' + tint(x) + ' data-big="' + x.key + '">' + picOf(h, x) + (news[h].includes(x.key) ? '<em class="pf-new">NEW</em>' : '') + '</div>' +
    '<div class="pz-words"><div class="pf-dh"><div><b>' + esc(x.name) + '</b><span>' + esc(x.kind) + '</span></div></div><p>' + esc(x.line) + '</p>' +
    '<div class="pz-ask">' + ask + '</div><div class="pf-dact">' + act + '</div></div>';
}
function first(h){
  if (news[h].length) return news[h][news[h].length - 1];
  const c = closestPrize(h, { open: missionOpen, survival: survivalUnlocked() }), p = profileOf(h);
  if (c && c.kind === 'part') return c.row + ':' + c.part.id;
  if (c && c.look) return c.look.row + ':' + c.look.id;
  return (book(h).find(x => !wonIt(p, x)) || book(h)[0]).key;
}
function col(h, tabs){
  const p = profileOf(h), all = book(h), n = all.filter(x => wonIt(p, x)).length;
  if (!open[h] || !news[h]){ news[h] = partNews(h).filter(k => all.some(x => x.key === k)); open[h] = first(h); }
  return '<div class="pf-col pf-right pz">' + tabs +
    '<div class="pz-sum"><b>' + n + '</b> of ' + all.length + ' prizes won' + (news[h].length ? ' <em class="pf-new">' + news[h].length + ' NEW</em>' : '') + '<span class="pf-mbar"><i style="width:' + pct(n / all.length) + '"></i></span></div>' +
    '<div class="pf-split"><div class="pz-rows">' + rows(h).map(r => rowHtml(h, p, r)).join('') + '</div><aside class="pf-detail pz-det" aria-live="polite">' + detail(h) + '</aside></div></div>';
}

/* ---------- the pictures: each as its tile comes into view, a figure at a time ---------- */
// kept a hero, for the look they were drawn in: Map(key → image URL)
const albums = {};
const lookKey = (h) => JSON.stringify(wornPicks(loadPicks())[h] || {});
let shotFor = null;   // the look key while the page is open (putting a prize on doesn't draw the rest again until it is next opened)
function kept(h){
  const k = shotFor && shotFor.h === h ? shotFor.k : lookKey(h), a = albums[h];
  return (a && a.k === k ? a : albums[h] = { k, m: new Map() }).m;
}
let eye = null, timer = 0, seen = new Set();
function watch(h, box){
  const k = shotFor && shotFor.h === h ? shotFor.k : lookKey(h);
  rest();
  shotFor = { h, k };
  const tiles = [...box.querySelectorAll('.pz-pic')].filter(b => !b.querySelector('img') && drawable(h, b.dataset.shot.split(':')[0]));
  if (!tiles.length || typeof IntersectionObserver !== 'function') return;
  eye = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
    if (seen.size && !timer) timer = setTimeout(step, 60);
  }, { root: innerWidth > 760 ? box.querySelector('.pf-col.pz') : null, rootMargin: '160px 0px' });
  for (const t of tiles) eye.observe(t);
}
function rest(){ if (eye) eye.disconnect(); eye = null; clearTimeout(timer); timer = 0; seen = new Set(); shotFor = null; }
// one figure's worth at a time (a saber or a gun is quick: two)
function step(){
  timer = 0;
  if (!shotFor) return;
  const { h } = shotFor, want = [...seen].filter(b => b.isConnected && !b.querySelector('img')).map(b => { const [row, id] = b.dataset.shot.split(':'); return { b, row, id }; });
  if (!want.length) return;
  const now = together(h, want), more = now.length < 2 && want.length > 1 && isWeapon(now[0].row) && isWeapon(want[1].row) ? [want[1]] : [];
  draw(h, [...now, ...more]);
  for (const x of [...now, ...more]) seen.delete(x.b);   // (drawn, or it can't be: its icon stays)
  timer = setTimeout(step, 50);   // (and a breath for the page between two)
}
function draw(h, list){
  const shots = prizeShots(h, list), m = kept(h);
  for (const [k, u] of shots) m.set(k, u);
  for (const el of document.querySelectorAll('#profile [data-shot], #profile [data-big]')){
    const u = shots.get(el.dataset.shot || el.dataset.big);
    if (u && !el.querySelector('img')) el.insertAdjacentHTML('afterbegin', '<img alt="" src="' + u + '">');
  }
}

/* ---------- picked, and put on ---------- */
function show(h, box){
  const det = box.querySelector('.pz-det'); if (!det) return;
  det.innerHTML = detail(h); det.classList.remove('enter'); void det.offsetWidth; det.classList.add('enter');
  for (const t of box.querySelectorAll('.pz-tile')) t.classList.toggle('sel', t.dataset.prize === open[h]);
  bigPicture(h);
}
// the open prize's own, if its tile hasn't been drawn yet
function bigPicture(h){
  const [row, id] = (open[h] || '').split(':');
  if (!id || kept(h).has(open[h]) || !drawable(h, row)) return;
  setTimeout(() => { if (shotFor && shotFor.h === h && !kept(h).has(row + ':' + id)) draw(h, [{ row, id }]); }, 30);
}
function putOn(h, key){
  const x = book(h).find(b => b.key === key);
  if (!x || runLive() || !wonIt(profileOf(h), x)) return;
  savePicks(withPick(h, loadPicks(), x.row, x.id));
  refreshWorn();   // (on the hero at once: ui/customizer.js)
  S.reward(0);
}

addProfileView({ id: 'prizes', label: 'PRIZES', col,
  shown(h, box){ watch(h, box); bigPicture(h); },
  click(e, h, box){
    const t = e.target.closest('[data-prize]'), on = !t && e.target.closest('[data-puton]');
    if (t){ audioInit(); S.uiClick(); open[h] = t.dataset.prize; show(h, box); return true; }
    if (on){ putOn(h, on.dataset.puton); show(h, box); return true; }
    return false;
  },
  left(h){ rest(); if (news[h]) seePartNews(h); delete news[h]; delete open[h]; } });
