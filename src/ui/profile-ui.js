// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PROFILE PAGE. One row across the top: its pages on the left, whose profile it is on the right. Under it one page at a time, the
// whole width of the panel, each thing said on one page only:
//   · OVERVIEW: the rank and every rank there is on one line (tap one to see what it asks and opens), what comes next, the light-and-dark
//     meter, the Jedi's path, the apprentice, and the record. It fits a 720p window without scrolling
//   · the hero's TREE: every card a run can train, by branch and tier, the light and dark ones on its far branch, with one card's detail over it
//   · MASTERS, PRIZES and KEEPSAKES are modules of their own (addProfileView)
// At a chapter's close the same panel IS the upgrade page (openRunTree): the tree, with Training points to spend on it, beside a column of the
// chapter's own. The panel wears the shown hero's look (styles/heroes/profile.css). Opens from PROFILE on the main menu, the hub and the
// pause screen, in every mode. game/profile.js keeps it all; data/profile.js and data/alignment.js have the words.

import { G, asSix, recordOf } from '../state.js';
import { audioInit, S } from '../audio/sfx.js';
import {
  profileOf, track, ladder, rungOf, rankName, rungNeeds, crestLevel, crestToGo,
  seenFresh, anyFresh, onPromote, onCrest, resetProfile, tierRank, onPart,
  owns, alignOf, leanOf, alignOpen,
  ngBest, hasRank, cardsSeen, seeCards, cardNamed, nameCards,
  medalTotal, partNews } from '../game/profile.js';
import { MAX_TIER } from '../data/ngplus.js';
import { ALIGN, ALIGN_WORDS, ALIGN_RANK, PATH_TREE, PATH_WORDS } from '../data/alignment.js';
import { TRIALS, RANK_SKILLS, TREES, branchOf } from '../data/profile.js';
import { SKILLS, MANDO_SKILLS, TIER_NAME, TIER_REQ, TIER_CHAPTER } from '../data/skills.js';
import { packKnown, veil } from '../game/not-yet.js';
import { skillRank, tierStoryOpen, capstoneWait } from '../game/progression.js';
import { TROOPER_SKILLS } from '../data/trooper-progression.js';
import { chapterOrder, forHero } from '../data/campaign.js';
import { icon } from './icons.js';
import { upToast } from '../game/upgrades.js';
import { inAppearance, BENCH_NAME } from '../data/hero-benches.js';
import { crestSvg } from './crest.js';
import { crestSay, metalOf, CREST_WHOLE } from '../data/crest.js';
import { lookOfRank } from '../data/rank-looks.js';

const panel = document.getElementById('profile');
const btn = document.getElementById('pfBtn');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HERO_NAME = { get jedi(){ return asSix() ? 'SITH' : 'JEDI'; }, mando: 'MANDALORIAN', trooper: 'ARC TROOPER' };
let hero = 'jedi', armed = false, view = 'home';   // view: the OVERVIEW, the TREE, or one of MORE
// a page that is a module of its own: { id, label, col(hero) → its HTML, shown(hero, panel), dot(hero) → something new on it,
// click(event, hero, panel) → true if it was its own, left(hero) }
const MORE = [], PAGE_ORDER = ['masters', 'prizes', 'keeps'];   // (after the tree: what you train, then what you have won)
export const addProfileView = (v) => { MORE.push(v); MORE.sort((a, b) => PAGE_ORDER.indexOf(a.id) - PAGE_ORDER.indexOf(b.id)); };
// a block of another module's on the OVERVIEW, and a block at the head of the upgrade page's left column: fn(hero) → its HTML, fn() → its element, or nothing
const homeTiles = [], runBlocks = [], whoLines = [];
export const addWhoLine = (fn) => { whoLines.push(fn); };   // (...and a line under the rank)
export const addHomeTile = (fn) => { homeTiles.push(fn); };
export const addRunBlock = (fn) => { runBlocks.push(fn); };
// (no masters teach Six, and no story has left them anything to keep yet)
const moreFor = (h) => recordOf(h) === 'six' ? MORE.filter(v => v.id === 'prizes') : MORE;
const moreView = () => moreFor(hero).find(v => v.id === view);
const rankAt = {};   // per hero: the rank stop tapped on the rank track (none: the box shows the next rank)
const ALL_OF = { jedi: SKILLS, mando: MANDO_SKILLS, get trooper(){ return TROOPER_SKILLS; } };   // (read when used: this module can load before data/trooper-progression.js in an import cycle)
// ...as listed: the cards about the jetpack only once the Mando has had one (game/not-yet.js)
const setOf = (h) => ALL_OF[h].filter(s => !s.needsPack || packKnown());
// the trooper's story ranks open looks, not cards (game/wardrobe.js PROMOTIONS, data/ability-cards.js promote-*)
const LOOK_OF_RANK = { trooper: { sergeant: 'Sergeant green marks', lieutenant: 'Lieutenant blue marks', captain: 'Captain helmet and pauldron',
  commander: 'Commander yellow marks', arc: 'ARC kit and the ARC TROOPER name' } };

// a chapter's title as this hero's story tells it
function chapterName(id, h){
  const c = chapterOrder(null, h).find(x => x.id === id) || chapterOrder(null, 'jedi').find(x => x.id === id);
  return c ? forHero(c.title, h) : id.toUpperCase();
}
const num = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
// a card's effects, one per line ('A · B' in the data), so each reads on its own
const dsHtml = (ds) => { const parts = veil(ds).split(' · '); return parts.length < 2 ? '<p>' + parts[0] + '</p>' : '<ul class="pf-ds">' + parts.map(x => '<li>' + x + '</li>').join('') + '</ul>'; };

// NEW: an owned card you haven't looked at since it opened; a card's RANK PIPS: how many times a run can stack it
const isNew = (h, s) => { const seen = cardsSeen(h); return !!seen && owns(h, s) && !seen.includes(s.id); };

/* ---------- the OVERVIEW: who you are, what comes next, which way you lean, what you have done ---------- */
const pct = (f) => Math.round(Math.max(0, Math.min(1, f)) * 100) + '%';
// one thing the next rank asks, drawn: a bar for XP, pips for the trials, a box for a chapter or the campaign
function needLine(n, h){
  const ok = n.ok ? ' ok' : '';
  if (n.what === 'xp') return '<li class="pf-need' + ok + '"><span>' + esc(track(h).unit) + '</span><div class="pf-mbar"><i style="width:' + pct(n.have / Math.max(1, n.need)) + '"></i></div><b>' + num(Math.min(n.have, n.need)) + ' / ' + num(n.need) + '</b></li>';
  if (n.what === 'trials') return '<li class="pf-need' + ok + '"><span>TRIALS</span><div class="pf-pips">' +
    TRIALS.map(id => '<i class="' + (profileOf(h).cleared[id] ? 'on' : '') + '" title="' + esc(chapterName(id, h)) + '"></i>').join('') + '</div><b>' + n.have + ' / ' + n.need + '</b></li>';
  if (n.what === 'chapter') return '<li class="pf-need' + ok + '"><span>' + (n.ok ? '✓' : '○') + '</span><em>Clear ' + esc(chapterName(n.id, h)) + '</em></li>';
  if (n.what === 'won') return '<li class="pf-need' + ok + '"><span>' + (n.ok ? '✓' : '○') + '</span><em>Beat the campaign</em></li>';
  if (n.what === 'rank') return '<li class="pf-need"><span>○</span><em>Reach ' + esc(n.nm) + '</em></li>';
  return '';
}
// what a rung of the ladder opens on the tree (a tier of the Jedi's Force Tree cards, a Mando's or trooper's rank card), as
// a list; `looks`: and the look it brings (data/rank-looks.js)
const JEDI_TIER_AT = { knight: 2, master: 3 };
function opens(h, i, looks = false){
  const R = ladder(h)[i], out = [];
  if (h === 'jedi' && JEDI_TIER_AT[R.id]) out.push(TIER_NAME[JEDI_TIER_AT[R.id]].charAt(0) + TIER_NAME[JEDI_TIER_AT[R.id]].slice(1).toLowerCase() + ' Force Tree cards');
  for (const s of RANK_SKILLS[h] || []) if (s.rank === R.id) out.push(isBlank(h, s) ? 'A new ' + named(TREES[h].nm) + ' card' : s.nm + ' card');
  const look = LOOK_OF_RANK[h] && LOOK_OF_RANK[h][R.id];
  if (look) out.push(look);
  for (const [k, nm] of R.gives || []) out.push(k === 'YOUR CREST' ? 'A crest that keeps growing' : nm.charAt(0) + nm.slice(1).toLowerCase() + (/CRYSTAL|HILT/.test(k) ? k.replace('LEGENDARY', '').toLowerCase() : ''));   // the top rank's legendary parts and looks
  const mine = looks && !R.gives && lookOfRank(h, R.id);
  if (mine) out.push(mine.name);
  return out;
}
export { needLine as rankNeed };   // (and ui/prizes-ui.js, of what a rank still asks)
export { opens as rankOpens };   // (the results screen says it of a rank just reached: ui/payoff-ui.js)
const chips = (list) => list.length ? '<ul class="pf-opens">' + list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
// THE RANK TRACK: every rank as a named stop on one line (the steps between them smaller), lit up to where you stand, the line
// filling toward the next
function journey(h){
  const L = ladder(h), p = profileOf(h), n = L.length, at = rungOf(h, p), nx = L[at + 1] ? rungNeeds(h, p, at + 1) : [];
  const frac = !nx.length ? 0 : nx.reduce((a, x) => a + (x.ok ? 1 : x.need ? Math.min(1, x.have / x.need) : 0), 0) / nx.length;
  return '<div class="pf-journey" style="--n:' + n + '"><div class="pf-jline"><i style="width:' + pct((at + frac) / (n - 1)) + '"></i></div>' +
    L.map((x, i) => '<button type="button" class="pf-stop ' + (x.step ? 'step ' : '') + (i < at ? 'done' : i === at ? 'on' : '') + (i === pickedRank(h) ? ' pick' : '') + '" data-rank="' + i + '" style="left:' + pct(i / (n - 1)) + '" aria-label="' + esc(x.nm) + '"><i></i><b>' + esc(x.nm) + '</b></button>').join('') + '</div>' +
    '<div class="pf-jends"><span>' + esc(L[0].nm) + '</span><span>' + esc(L[n - 1].nm) + '</span></div>';   // (where there is no room for every name)
}
// the rung the box under the track shows: the one tapped, else the next (or the top one, held)
function pickedRank(h){
  const n = ladder(h).length, r = rankAt[h];
  return r != null && r < n ? r : Math.min(rungOf(h) + 1, n - 1);
}
// THE RANK BOX: one rank, drawn. Ahead: what it asks, as bars and pips, and what it opens. Held: its line and what it opened
function rankBox(h){
  const L = ladder(h), p = profileOf(h), at = rungOf(h, p), i = pickedRank(h), R = L[i];
  const tapped = rankAt[h] != null, op = opens(h, i, true);
  if (i === L.length - 1 && at === i) return crestBox(h, op, tapped);
  if (i > at){
    const nx = rungNeeds(h, p, i);
    return '<div class="pf-tile pf-next' + (tapped ? ' picked' : '') + '"><h4>' + (i === at + 1 ? 'NEXT' : 'LATER') + ' · ' + esc(R.nm) + '</h4>' +
      '<ul>' + nx.map(n => needLine(n, h)).join('') + '</ul>' + (nx.some(n => n.what === 'xp' && !n.ok) ? '<p class="pf-note">' + esc(track(h).unit) + ' comes from chapters, missions, challenges, duels, raids and Survival.</p>' : '') + (op.length ? '<span class="pf-op">IT OPENS</span>' + chips(op) : '') + '</div>';
  }
  return '<div class="pf-tile pf-next held' + (tapped ? ' picked' : '') + '"><h4>' + (i === at ? 'YOUR RANK' : 'EARNED') + ' · ' + esc(R.nm) + '</h4>' +
    '<p class="pf-rline">' + esc(R.line) + '</p>' + (op.length ? '<span class="pf-op">IT OPENED</span>' + chips(op) : '') + '</div>';
}
// ...and THE CREST in its place once the top rank is held (data/crest.js): the drawing, its level, and what the next one puts on it
function crestBox(h, op, tapped){
  const lv = crestLevel(h), go = crestToGo(h);
  return '<div class="pf-tile pf-next held crest' + (tapped ? ' picked' : '') + '"><div class="pf-crest">' + crestSvg(h, lv) + '<div><h4>YOUR CREST · ' + lv + '</h4><p class="pf-rline">' + metalOf(lv).nm.charAt(0) + metalOf(lv).nm.slice(1).toLowerCase() + '. ' + esc(crestSay(h, lv)) + '</p>' +
    '<span class="pf-op">NEXT · CREST ' + (lv + 1) + '</span>' + (lv < CREST_WHOLE ? '<p class="pf-rline">' + esc(crestSay(h, lv + 1)) + '</p>' : '') + '</div></div>' +
    '<ul>' + needLine({ what: 'xp', ok: false, have: go.have, need: go.need }, h) + '</ul>' + (tapped && op.length ? '<span class="pf-op">THE TOP RANK OPENED</span>' + chips(op) : '') + '</div>';
}
// WHICH WAY YOU LEAN: the meter, dark on the left and light on the right, the two zones past the lean mark where a side's cards open; how
// many of each side's are open; what the side you lean to does for you, and what moves it
const HOW_LEAN = { jedi: 'Story choices move it, and so does sparing or striking down a beaten foe.', mando: 'Story choices move it, and so does sparing or finishing a beaten foe.' };
function leanTile(h){
  const W = ALIGN_WORDS[recordOf(h)] || ALIGN_WORDS.jedi, a = alignOf(h), lean = leanOf(h);
  const mark = (v) => ((v + ALIGN.max) / (2 * ALIGN.max) * 100).toFixed(1) + '%';
  const end = (side, c) => { const all = PATH_TREE[h].filter(n => n.align === side); return '<span class="' + c + '">' + esc(W[side]) + '<em>' + all.filter(alignOpen).length + ' of ' + all.length + ' cards</em></span>'; };
  const first = PATH_TREE[h].filter(n => n.align === (lean || 'light')).sort((x, y) => x.tier - y.tier)[0];
  return '<div class="pf-tile pf-align al-' + (lean || 'mid') + '"><h4>' + esc(W.title) + '<em>' + (lean ? Math.abs(Math.round(a)) + ' ' + esc(W[lean]) : 'BALANCED') + '</em></h4>' +
    '<div class="pf-al-bar"><span class="zone dk" style="width:' + mark(-ALIGN.lean) + '"></span><span class="zone lt" style="left:' + mark(ALIGN.lean) + '"></span>' +
    '<i class="lean" style="left:' + mark(-ALIGN.lean) + '"></i><i class="lean" style="left:' + mark(ALIGN.lean) + '"></i><b style="left:' + mark(a) + '"></b></div>' +
    '<div class="pf-al-ends">' + end('dark', 'dk') + end('light', 'lt') + '</div>' +
    '<p class="pf-rline">' + esc(lean ? PATH_WORDS[h].find(x => x.id === lean).line : 'Lean past ' + ALIGN.lean + ' either way to open that side\'s cards.') + '</p>' +
    '<p class="pf-note">' + esc(HOW_LEAN[h] || HOW_LEAN.mando) + '</p><span class="btn pf-go" data-see="' + first.id + '">SEE THE CARDS</span></div>';
}
function homeCol(h){
  const p = profileOf(h), R = ladder(h)[rungOf(h, p)];
  return `<div class="pf-col pf-right pf-home">
    <div class="pf-who"><div class="pf-rank">${esc(R.nm)}</div>${whoLines.map(fn => fn(h)).join('')}<div class="pf-xp"><b>${num(p.xp)}</b> ${esc(track(h).unit)}</div></div>
    ${journey(h)}
    <div class="pf-tiles">${rankBox(h)}${leanTile(h)}${homeTiles.map(fn => fn(h)).join('')}</div>
    ${record(p, h)}
    <span class="btn pf-wipe${armed ? ' armed' : ''}" data-reset="profile">${armed ? 'CLICK AGAIN TO RESET ' + HERO_NAME[h] : 'RESET THIS PROFILE'}</span>
  </div>`;
}
// THE RECORD: what's been done, in one row of numbers (zeros are hidden; a new hero gets one line instead)
function record(p, h){
  const rec = [['CHAPTERS', Object.keys(p.cleared).length], ['MISSIONS', Object.keys(p.missions).length], ['SIDE MISSIONS', Object.keys(p.sides || {}).length],
               ['MEDALS', medalTotal(h)], ['DUELS WON', p.duels], h === 'jedi' ? ['FORM RANKS', p.forms] : ['MASTERY RANKS', p.powers], ['SECRETS', Object.keys(p.secrets || {}).length],
               ['SPARED', (p.mercy || {}).spared || 0], ['STRUCK DOWN', (p.mercy || {}).struck || 0], ['CAMPAIGN WINS', p.won],
               ['NEW GAME+', p.won > 0 && ngBest(h) ? ngBest(h) + ' / ' + MAX_TIER : 0]].filter(r => r[1]);
  return '<div class="pf-rec">' + (rec.length ? rec.map(r => '<div><b>' + r[1] + '</b><span>' + r[0] + '</span></div>').join('') : '<p class="pf-note">Clear a chapter or win a mission to start your record.</p>') + '</div>';
}

/* ---------- THE TREE, every hero's: each card the run can train, on its branch, by tier (data/profile.js TREES). THE
   ROOT at the top, a line to each branch's plate, and down each branch its cards in tier rows: FOUNDATION, DISCIPLINE,
   CAPSTONE. The light and dark cards are the far branch, THE PATH. Between runs it shows what's open for good (your rank,
   your lean) and what's locked and why. At a chapter's close (openRunTree, from ui/store-ui.js) it IS the upgrade page:
   tap a card, then TRAIN · 1 POINT ranks it for this run, and its line lights up. One card's detail sits over the tree. */
let runMode = null;   // the chapter-close page's hooks: { train(s), skillSet, points(), next() }, while it is open
const inRun = (h) => !!runMode && h === G.hero;
const branchesOf = (h) => {
  const W = ALIGN_WORDS[recordOf(h)] || ALIGN_WORDS.jedi;
  return [...TREES[h].branches.map(b => b.before && !packKnown() ? { ...b, nm: b.before } : b), { id: 'path', nm: 'THE PATH', line: W.light + ' or ' + W.dark }];
};
const tierWord = (t) => TIER_NAME[t];
// why a tier waits in this run: its chapter (the story), or more points spent first
function tierGate(t){
  if (!tierStoryOpen(t)) return tierWord(t) + ' opens in Act ' + (TIER_CHAPTER[t] === 'mustafar' ? 'III' : 'II');
  const more = TIER_REQ[t] - (G.skillSpent || 0);
  return more > 0 ? tierWord(t) + ' opens after ' + more + ' more trained' : '';
}
// one card's state on the tree. In a run: 'max' (trained to the top), 'open' (trainable now), 'nopts' (open, no points),
// 'gate' (its tier, or something else it needs, waits), 'out' (a rival pick closed it for this run), 'lock' (not yours yet).
// Between runs: 'have' or 'lock'.
function nodeOf(h, s){
  const mine = owns(h, s);
  if (!inRun(h)) return { st: mine ? 'have' : 'lock', r: 0, tag: mine ? (isNew(h, s) ? 'NEW' : 'OPEN') : shortLock(h, s) };
  const r = skillRank(s.id);
  if (r >= s.max) return { st: 'max', r, tag: 'TRAINED' };
  if (!mine) return { st: 'lock', r, tag: shortLock(h, s) };
  if (s.shut && s.shut()) return { st: 'out', r, tag: 'CLOSED' };
  const gate = tierGate(s.tier);
  if (gate) return { st: 'gate', r, tag: 'LATER', why: gate };
  const caps = s.tier === 3 && capstoneWait();   // (one capstone, then a second: data/skills.js CAPSTONES)
  if (caps) return { st: 'gate', r, tag: caps === 'full' ? 'NOT THIS RUN' : 'LATER', why: caps === 'full' ? 'You carry two capstones, the most a story run can' : 'You carry one capstone. A second opens later in the story' };
  if (s.avail && !s.avail()) return { st: 'gate', r, tag: s.availTag || 'LATER', why: s.waits || 'It opens later' };   // (e.g. no jetpack yet)
  return runMode.points() > 0 ? { st: 'open', r, tag: r ? 'RANK ' + (r + 1) : 'TRAIN' } : { st: 'nopts', r, tag: r ? 'RANK ' + r : 'NO POINTS' };
}
/* THE BLANKS: a card too far off to plan for is an empty circle, with no name and no picture; pointing at it says only what opens
   it. FOUNDATION and DISCIPLINE show from the start, so the next step is always there to read. Blank are
     · a CAPSTONE, until it can be trained;
     · a rank's card more than one rank ahead;
     · the light and dark cards, until you lean that way: then that whole side names itself.
   A card that has shown its name keeps it (game/profile.js nameCards). */
function isBlank(h, s){
  if (cardNamed(h, s.id) || (inRun(h) && skillRank(s.id) > 0)) return false;
  if (s.align) return leanOf(h) !== s.align;
  const need = s.rank || (s.prof && tierRank(s.tier)), p = profileOf(h);
  if (need && track(h).ranks.findIndex(r => r.id === need) > (p.rank || 0) + 1) return true;
  if (s.tier < 3) return false;
  const reached = p.won > 0 || p.cleared[TIER_CHAPTER[3]] || (inRun(h) && !tierGate(3));
  return !(reached && owns(h, s));
}
const named = (nm) => nm.split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
// what opens a blank, in a word or two under it, and in a sentence over the tree
function blankTag(h, s){
  if (!owns(h, s)) return shortLock(h, s);
  return inRun(h) && tierStoryOpen(3) ? 'AFTER ' + (TIER_REQ[3] - (G.skillSpent || 0)) + ' MORE' : 'IN ACT III';
}
function blankWhy(h, s){
  if (!owns(h, s)) return 'Opens at the rank of ' + named(rankNm(h, s.rank || tierRank(s.tier)));
  if (!inRun(h)) return 'Opens in Act III of the story, or once you have trained ' + TIER_REQ[3] + ' times in Survival';
  return tierStoryOpen(3) ? 'Opens after ' + (TIER_REQ[3] - (G.skillSpent || 0)) + ' more trained' : 'Opens in Act III';
}
// the names that have just come within reach light up (styles/heroes/profile.css .reveal). A tap redraws the tree, so each
// one's moment is kept here and carries on where it was
const REVEAL = 1600, litAt = new Map();
function revealNow(h, list){
  const now = performance.now(), fresh = nameCards(h, list.filter(s => !isBlank(h, s)).map(s => s.id));
  for (const id of fresh) litAt.set(h + id, now);
  if (fresh.length) S.reward(1);
}
const revealAge = (h, s) => { const t = litAt.get(h + s.id), age = t == null ? REVEAL : performance.now() - t; return age < REVEAL ? Math.round(age) : -1; };
function shortLock(h, s){
  if (s.align) return leanOf(h) === s.align ? 'AT ' + rankNm(h, ALIGN_RANK[h][s.tier]) : 'LEAN ' + sideWord(h, s.align);
  if (s.rank) return 'AT ' + rankNm(h, s.rank);
  if (s.prof) return 'AT ' + rankNm(h, tierRank(s.tier));
  return 'LOCKED';
}
const rankNm = (h, id) => ((track(h).ranks.find(r => r.id === id) || {}).nm || 'A HIGHER RANK');
const pipsOf = (s, r) => s.max > 1 ? '<span class="pf-tp">' + Array.from({ length: s.max }, (_, i) => '<i class="' + (i < r ? 'on' : '') + '"></i>').join('') + '</span>' : '';
function treeDetail(h, s){
  if (!s) return '<aside class="pf-detail pf-tdet"><p class="pf-note">Tap a card on the tree.</p></aside>';
  const N = nodeOf(h, s), B = branchesOf(h).find(b => b.id === branchOf(h, s));
  if (isBlank(h, s)) return '<aside class="pf-detail pf-tdet shut"><div class="pf-dh"><span class="pf-orb"></span><div><b>NOT YET REVEALED</b><span>' +
    tierWord(s.tier) + ' · ' + esc(B ? B.nm : '') + '</span></div></div><div class="pf-dbody"></div><div class="pf-dact">' +
    (s.align ? unlockSteps(h, s) : '<p class="pf-lock">' + LOCK + esc(blankWhy(h, s)) + '.</p>') + '</div></aside>';
  let act;
  if (inRun(h)){
    act = N.st === 'max' ? '<p class="pf-got">✓ FULLY TRAINED</p>'
      : N.st === 'open' ? '<span class="btn pf-add pf-learn" data-train="' + s.id + '">TRAIN · 1 POINT' + (s.max > 1 ? ' · RANK ' + (N.r + 1) + ' OF ' + s.max : '') + '</span>'
      : N.st === 'nopts' ? '<p class="pf-lock">No Training points left. ' + esc(runMode.next()) + '</p>'
      : N.st === 'gate' ? '<p class="pf-lock">' + LOCK + esc(N.why) + '.</p>'
      : N.st === 'out' ? '<p class="pf-lock">' + LOCK + 'Closed this run: you took the other side of this choice.</p>'
      : lockSteps(h, s);
  } else act = N.st === 'have' ? '<p class="pf-got">✓ OPEN: train it in a run with Training points</p>' : lockSteps(h, s);
  return '<aside class="pf-detail pf-tdet' + (s.align ? ' al-' + s.align : '') + (N.st === 'lock' ? ' shut' : N.st === 'out' ? ' out' : '') + '"><div class="pf-dh"><span class="pf-orb">' + icon(s.ico) + '</span><div><b>' + esc(s.nm) + '</b><span>' +
    tierWord(s.tier) + ' · ' + esc(B ? B.nm : '') + (s.max > 1 ? ' · UP TO ' + s.max + ' RANKS' : '') + '</span>' + (inRun(h) ? pipsOf(s, N.r) : '') + '</div></div>' +
    '<div class="pf-dbody">' + dsHtml(s.ds) + (s.fl ? '<p class="pf-fl">' + esc(s.fl) + '</p>' : '') + '</div><div class="pf-dact">' + act + '</div></aside>';
}
function lockSteps(h, s){
  if (s.align) return unlockSteps(h, s);
  return '<p class="pf-lock">' + LOCK + esc(lockWhy(h, s)) + '</p>';
}
// where everything sits. Wide: the branches side by side under THE ROOT. Narrow (a phone): each branch its own block,
// stacked, full width. x in % of the tree's width, y in px; the links are one SVG stretched over it
// keep (a phone, at a chapter's close): only these cards, in rows of three under their plate, so what you can train is all there is
function treeLayout(h, narrow, keep = null, fit = TREE_MIN){
  const B = branchesOf(h), set = setOf(h), pos = [], heads = [];
  const of = (b, t) => {
    const list = set.filter(s => branchOf(h, s) === b && s.tier === t);
    return b === 'path' ? [...list.filter(s => s.align === 'dark'), ...list.filter(s => s.align === 'light')] : list;
  };
  let H;
  // a branch is as wide as its busiest tier (two slots at least), and each card gets one slot's width for its name
  const slots = (b) => Math.max(2, ...[1, 2, 3].map(t => of(b.id, t).length));
  if (!narrow){
    const total = B.reduce((n, b) => n + slots(b), 0), rows = wideRows(fit);
    let x0 = GUTTER;
    B.forEach((b) => {
      const w = (100 - GUTTER) * slots(b) / total, sw = w / slots(b);
      heads.push({ b, x: x0 + w / 2, y: rows.head, w, x0 });
      for (const t of [1, 2, 3]){ const L = of(b.id, t); L.forEach((s, k) => pos.push({ s, b: b.id, t, x: x0 + sw * (k + .5 + (slots(b) - L.length) / 2), y: rows[t], sw })); }
      x0 += w;
    });
    H = fit;
  } else if (keep){
    let y0 = 0;
    B.forEach((b) => {
      const list = [1, 2, 3].flatMap(t => of(b.id, t)).filter(keep);
      heads.push({ b, x: 50, y: y0 + 26, w: 100, none: !list.length });
      for (let i = 0; i < list.length; i += 3){
        const L = list.slice(i, i + 3), t = i / 3 + 1;
        L.forEach((s, k) => pos.push({ s, b: b.id, t, x: 100 * (k + 1) / (L.length + 1), y: y0 + 26 + 90 * t, sw: 100 / 3 }));
      }
      y0 += 26 + (list.length ? 90 * Math.ceil(list.length / 3) + 50 : 46);
    });
    H = y0 - 14;
  } else {
    let y0 = 0;
    B.forEach((b) => {
      heads.push({ b, x: 50, y: y0 + 26, w: 100 });
      for (const t of [1, 2, 3]){ const L = of(b.id, t); L.forEach((s, k) => pos.push({ s, b: b.id, t, x: 100 * (k + 1) / (L.length + 1), y: y0 + 26 + 90 * t, sw: 100 / 3 })); }
      y0 += 26 + 90 * 3 + 50;
    });
    H = y0 - 14;
  }
  // each card hangs from the nearest card on its branch's row above, or from the branch's plate
  for (const p of pos){
    const above = pos.filter(q => q.b === p.b && q.t < p.t), tt = Math.max(0, ...above.map(q => q.t));
    const row = above.filter(q => q.t === tt);
    p.from = row.length ? row.reduce((a, q) => Math.abs(q.x - p.x) < Math.abs(a.x - p.x) ? q : a) : heads.find(x => x.b.id === p.b);
  }
  return { B, pos, heads, H };
}
// the wide tree, top to bottom: THE ROOT, the branch plates (hh tall), then FOUNDATION, DISCIPLINE and CAPSTONE sharing
// what's left. It is at least TREE_MIN tall and grows to fill its column (fitTree), so the rows spread out on a tall screen.
// A card's orb sits a little above its share's middle, its name and pips hanging below it.
// A short tree (the Profile's own TREE tab, under its tabs and detail) keeps the same room under the root and wears
// slimmer plates instead.
const TREE_MIN = 400, ROOT_Y = 30, GUTTER = 3;   // (GUTTER: % of the width kept clear down the left for the tiers' names)
function wideRows(H){
  const short = H < 470, ht = short ? 90 : 96, hh = short ? 50 : 56, top = ht + hh + 6, slot = (H - top - 6) / 3;
  return { head: ht + hh / 2, hh, top, 1: top + slot * .5 - 19, 2: top + slot * 1.5 - 19, 3: top + slot * 2.5 - 19 };
}
let treeH = TREE_MIN;   // the wide tree's height, as fitTree last measured it
const narrowNow = () => window.matchMedia('(max-width:760px)').matches;
let lastNarrow = null, picked = null;   // picked: the card whose detail shows, as treeCol last drew it
function treeCol(h, detail = true){   // (detail false: renderRun puts it in the left column)
  const narrow = narrowNow(), run = inRun(h);
  // a phone at a chapter's close lists only what you can train (or have trained), unless SHOW ALL is on
  const trim = run && narrow && !showAll, live = (s) => { const N = nodeOf(h, s); return N.r > 0 || N.st === 'open' || N.st === 'nopts'; };
  const L = treeLayout(h, narrow, trim ? live : null, treeH), R = wideRows(L.H);
  lastNarrow = narrow;
  revealNow(h, setOf(h));
  const info = new Map(L.pos.map(p => [p.s, { ...nodeOf(h, p.s), blank: isBlank(h, p.s) }]));
  const pick = (L.pos.find(p => p.s.id === treeSel[h]) || L.pos.find(p => info.get(p.s).st === 'open') || L.pos.find(p => info.get(p.s).st === 'have') || L.pos[0] || {}).s;
  picked = pick;
  const lineOf = (N) => N.blank ? 'dim' : run ? (N.r > 0 ? 'lit' : N.st === 'open' ? 'ready' : 'dim') : N.st === 'have' ? 'lit' : 'dim';
  const links = [];
  const link = (x1, y1, x2, y2, st) => {
    const d = 'M' + x1 * 10 + ' ' + y1 + ' C' + x1 * 10 + ' ' + (y1 + y2) / 2 + ' ' + x2 * 10 + ' ' + (y1 + y2) / 2 + ' ' + x2 * 10 + ' ' + y2;
    links.push('<path class="pf-lu ' + st + '" d="' + d + '"/><path class="pf-ln ' + st + '" d="' + d + '"/>');
  };
  const stOf = (b) => { const ns = L.pos.filter(p => p.b === b).map(p => lineOf(info.get(p.s))); return ns.includes('lit') ? 'lit' : ns.includes('ready') ? 'ready' : 'dim'; };
  // the root's lines leave from under its orb and land on each plate's top; a branch's lines leave from under its plate
  if (!narrow) for (const hd of L.heads) link(50, ROOT_Y + 26, hd.x, hd.y - R.hh / 2, stOf(hd.b.id));
  for (const p of L.pos){
    const f = p.from, fy = f.s ? f.y : f.y + (narrow ? 26 : R.hh / 2);
    link(f.x, fy, p.x, p.y, lineOf(info.get(p.s)));
  }
  const nodes = L.pos.map(p => {
    const s = p.s, N = info.get(s), box = '" data-node="' + s.id + '" style="left:' + p.x + '%;top:' + p.y + 'px;width:calc(' + p.sw + '% - 4px)', age = revealAge(h, s);
    if (N.blank) return '<span class="pf-tnode t-blank' + (pick === s ? ' sel' : '') + box + '" role="button" tabindex="0" aria-label="Not yet revealed, ' + esc(blankTag(h, s)) + '">' +
      '<span class="pf-orb"></span><span class="pf-tl"><em>' + esc(blankTag(h, s)) + '</em></span></span>';
    return '<span class="pf-tnode t-' + N.st + (N.r > 0 ? ' ranked' : '') + (s.align ? ' al-' + s.align : '') + (pick === s ? ' sel' : '') + (age >= 0 ? ' reveal' : '') + box + (age >= 0 ? ';--age:-' + age + 'ms' : '') + '" role="button" tabindex="0" aria-label="' + esc(s.nm) + ', ' + N.tag + '">' +
      '<span class="pf-orb">' + icon(s.ico) + (N.st === 'lock' ? '<i class="pf-lk">' + LOCK + '</i>' : N.st === 'max' ? '<i class="pf-in">✓</i>' : '') + '</span>' +
      '<span class="pf-tl"><b>' + esc(s.nm) + '</b>' + (run && s.max > 1 && (N.r > 0 || ['open', 'nopts', 'max'].includes(N.st)) ? pipsOf(s, N.r) : '<em>' + N.tag + '</em>') + '</span></span>';
  }).join('');
  const heads = L.heads.map(hd => '<div class="pf-fhead' + (hd.b.id === 'path' ? ' pf-fpath' : '') + '" style="left:' + hd.x + '%;top:' + hd.y + 'px;width:calc(' + hd.w + '% - 12px)' + (narrow ? '' : ';height:' + R.hh + 'px') + '"><b>' + esc(hd.b.nm) + '</b><span class="pf-bl">' + esc(hd.none ? 'Nothing to train here yet' : hd.b.line) + '</span></div>').join('');
  // wide: each tier's name down the left edge, a faint band under each branch (its column, from its plate down), a rule between tiers
  const ranks = narrow ? '' : L.heads.map(hd => '<span class="pf-fband' + (hd.b.id === 'path' ? ' path' : '') + '" style="left:calc(' + hd.x0 + '% + 6px);width:calc(' + hd.w + '% - 12px);top:' + R.head + 'px"></span>').join('') +
    [2, 3].map(t => '<span class="pf-frule" style="top:' + Math.round(R.top + (L.H - R.top - 6) / 3 * (t - 1)) + 'px"></span>').join('') +
    [1, 2, 3].map(t => '<span class="pf-ftier" style="top:' + (R[t] + 19) + 'px">' + tierWord(t) + '</span>').join('');
  const root = narrow ? '' : '<div class="pf-froot' + (run ? ' lit' : '') + '" style="left:50%;top:' + ROOT_Y + 'px"><span class="pf-orb">' + icon('❂') + '</span><span class="pf-tl"><em>' + esc(TREES[h].nm) + '</em></span></div>';
  return `<div class="pf-col pf-right${narrow ? '' : ' pf-treecol'}">
    ${detail ? treeDetail(h, pick) : ''}
    <div class="pf-ftree${narrow ? ' narrow' : L.H < 470 ? ' short' : ''}${run ? ' pf-runtree' : ''}"${narrow ? ' style="height:' + L.H + 'px"' : ''}>${ranks}<svg class="pf-flinks" viewBox="0 0 1000 ${L.H}" preserveAspectRatio="none" aria-hidden="true">${links.join('')}</svg>${root}${heads}${nodes}</div>
    ${run && narrow ? '<span class="btn pf-showall" data-showall="1">' + (showAll ? 'SHOW ONLY WHAT I CAN TRAIN' : 'SHOW ALL CARDS') + '</span>' : ''}
  </div>`;
}
const treeSel = {};   // per hero: the tree card whose detail shows
let showAll = false;   // a phone at a chapter's close: every card on the tree, not only the trainable ones

/* ---------- the light and dark cards' own words ---------- */
const sideWord = (h, side) => (ALIGN_WORDS[recordOf(h)] || ALIGN_WORDS.jedi)[side];
// a side in the hero's own word, or how far they lean now ('30 light')
export const leanNow = (h, side) => side ? sideWord(h, side).toLowerCase() : leanOf(h) ? Math.abs(Math.round(alignOf(h))) + ' ' + sideWord(h, leanOf(h)).toLowerCase() : 'balanced';
// what a locked path card still needs, as two ticks: lean its way, and the rank
function unlockSteps(h, n){
  const W = ALIGN_WORDS[recordOf(h)] || ALIGN_WORDS.jedi, a = Math.round(alignOf(h)), lean = leanOf(h);
  const R = track(h).ranks.find(r => r.id === ALIGN_RANK[h][n.tier]);
  const now = lean ? Math.abs(a) + ' ' + W[lean] : 'balanced';
  const leanOk = lean === n.align, rankOk = R ? hasRank(h, R.id) : true;
  const li = (ok, t) => '<li class="' + (ok ? 'ok' : '') + '"><i>' + (ok ? '✓' : '○') + '</i>' + t + '</li>';
  return '<ul class="pf-unlock"><span>TO UNLOCK</span>' + li(leanOk, 'Lean ' + esc(W[n.align]) + ' past ' + ALIGN.lean + ' <em>(you: ' + esc(now) + ')</em>') +
    (R ? li(rankOk, 'Reach ' + esc(R.nm) + (rankOk ? '' : ' <em>(you: ' + esc(rankName(h)) + ')</em>')) : '') + '</ul>';
}
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
// the pages' tabs; a dot on one with something new on it
function viewTabs(h){
  const tabs = [['home', 'OVERVIEW'], ['tree', TREES[h].nm], ...moreFor(h).map(v => [v.id, v.label])];
  const dot = (id) => id === 'tree' ? setOf(h).some(s => isNew(h, s)) : id === 'prizes' ? partNews(h).length : (MORE.find(x => x.id === id) || {}).dot && MORE.find(x => x.id === id).dot(h);
  return '<div class="cz-tabs pf-vtabs">' + tabs.map(v => '<span data-view="' + v[0] + '"' + (view === v[0] ? ' class="on"' : '') + '>' + esc(v[1]) + (view !== v[0] && dot(v[0]) ? ' <i class="pf-dot"></i>' : '') + '</span>').join('') + '</div>';
}
function lockWhy(h, s){
  if (s.align){
    const R = track(h).ranks.find(r => r.id === ALIGN_RANK[h][s.tier]);
    return leanOf(h) === s.align ? 'UNLOCKS AT ' + (R ? R.nm : 'A HIGHER RANK') : 'LEAN ' + sideWord(h, s.align) + ' TO UNLOCK';
  }
  if (s.prof) return 'UNLOCKS AT ' + rankNm(h, tierRank(s.tier));
  const R = track(h).ranks.find(r => r.id === s.rank);
  return 'UNLOCKS AT ' + (R ? R.nm : 'A HIGHER RANK');
}
let pendingSeen = null;   // [hero, card ids]: what the TREE showed, seen once you leave it
function flushSeen(){ if (pendingSeen){ seeCards(...pendingSeen); pendingSeen = null; } if (atMore){ atMore.v.left(atMore.h); atMore = null; } }
let atMore = null;   // the view of MORE that is up, and for whom
let entering = false;   // the panel's entrance plays on opening, not on every redraw
function render(){
  if (runMode) return renderRun();
  const V = moreView(), page = V ? V.col(hero) : view === 'tree' ? treeCol(hero) : homeCol(hero);
  const was = panel.dataset.page === view + hero && !entering ? (panel.querySelector('.pf-right') || {}).scrollTop || 0 : 0;   // (the same page drawn again stays where it was scrolled)
  panel.dataset.page = view + hero;
  panel.dataset.hero = hero;   // the panel wears the shown hero's look (styles/heroes/tokens.css), whoever is being played
  panel.innerHTML = `<div class="howto-panel pf-panel hero-${hero}${entering ? ' enter' : ''}">
    <div class="howto-head">${viewTabs(hero)}
      <div class="cz-tabs pf-tabs">${Object.keys(HERO_NAME).map(h => '<span data-h="' + h + '"' + (h === hero ? ' class="on"' : '') + '>' + HERO_NAME[h] + '</span>').join('')}</div>
      <div class="howto-x" id="pfclose">✕</div></div>
    <div class="pf-body one">${page}</div>
  </div>`;
  seenFresh(hero);
  // the cards on the TREE count as seen once you leave the view (their NEW stays while you look);
  // a profile's first look sees all it owns
  const owned = setOf(hero).filter(s => owns(hero, s)).map(s => s.id);
  if (!cardsSeen(hero)) seeCards(hero, owned);
  else if (view === 'tree') pendingSeen = [hero, owned];
  refreshButton();
  watchTree();
  if (was) panel.querySelector('.pf-right').scrollTop = was;
  if (V){ atMore = { v: V, h: hero }; V.shown(hero, panel); }
}
// the wide tree grows to fill its column (CSS: flex, at least TREE_MIN tall); once drawn, its real height is measured and,
// if it isn't what the rows were laid out for, it is drawn again to fit. A resize does the same.
const treeRO = typeof ResizeObserver === 'function' ? new ResizeObserver(() => requestAnimationFrame(fitTree)) : null;
function fitTree(){
  const el = panel.querySelector('.pf-ftree:not(.narrow)');
  if (!el || !panel.classList.contains('open')) return;
  const h = Math.max(TREE_MIN, Math.round(el.clientHeight));
  if (Math.abs(h - treeH) > 3){ treeH = h; render(); }
}
function watchTree(){
  if (!treeRO) return;
  treeRO.disconnect();
  const el = panel.querySelector('.pf-ftree:not(.narrow)');
  if (el) treeRO.observe(el);
}

/* ---------- THE CHAPTER'S CLOSE: the upgrade page (ui/store-ui.js openSkillTree) is this panel. It moves into the page
   and shows the hero's tree to train; the page's own head (where you are, XP, Training points) runs across the top, and its
   other sections (survival's boons and powers, the story's new powers, mastery) and CONTINUE sit in the left column. The
   page keeps filling them in itself; closing it puts everything back. ---------- */
const home = { parent: panel.parentNode, next: panel.nextSibling };
let runParts = null;
function runPartsOf(st){
  return runParts ||= { head: st.querySelector('.st-head'), side: ['#boonsec', '#abilsec', '#powsec', '#mastsec', '#skillgoals'].map(q => st.querySelector(q)), foot: st.querySelector('.st-foot') };
}
// hooks: { train(s) (rank a card up, false if it can't), points() (Training points to spend), next() (how the next one comes, in words) }
export function openRunTree(hooks){
  const st = document.getElementById('skilltree');
  flushSeen();
  runMode = hooks; hero = HERO_NAME[G.hero] ? G.hero : 'jedi'; treeSel[hero] = null; showAll = false;
  runPartsOf(st);
  st.classList.add('pfrun');
  if (panel.parentNode !== st) st.appendChild(panel);
  panel.classList.add('open', 'pf-inrun');
  entering = true; render(); entering = false;
}
export function refreshRunTree(){ if (runMode) render(); }
export function closeRunTree(){
  const st = document.getElementById('skilltree');
  runMode = null;
  if (panel.parentNode !== st) return;
  const P = runParts, scroll = st.querySelector('.st-scroll');
  scroll.append(P.head, ...P.side);   // (the page's order: head, boons, new powers, survival powers, mastery, goals)
  st.appendChild(P.foot);
  st.classList.remove('pfrun');
  panel.classList.remove('open', 'pf-inrun');
  home.parent.insertBefore(panel, home.next);
}
export const runTreeOpen = () => !!runMode;
function renderRun(){
  const blocks = runBlocks.map(fn => fn()).filter(Boolean);
  // with nothing but MASTERY for the left column, the picked card's detail sits at its head and the tree gets the height
  const split = !narrowNow() && !blocks.length && runParts.side.every(x => x.id === 'mastsec' || x.classList.contains('empty') || !x.childElementCount);
  const P = runParts, tree = treeCol(hero, !split), keep = [...panel.querySelectorAll('.pf-col')].map(c => c.scrollTop);   // (a tap redraws: the columns stay where they were scrolled)
  panel.dataset.hero = hero;
  panel.innerHTML = `<div class="howto-panel pf-panel pf-run hero-${hero}${entering ? ' enter' : ''}">
    <div class="pf-runhead"></div>
    <div class="pf-body${split ? ' pf-split2' : ''}"><div class="pf-col pf-left pf-runside">${split ? treeDetail(hero, picked) : ''}</div>${tree}</div>
    <div class="pf-foot pf-runfoot"></div>
  </div>`;
  panel.querySelector('.pf-runhead').append(P.head);
  panel.querySelector('.pf-runside').append(...blocks, ...P.side);
  panel.querySelector('.pf-runfoot').append(P.foot);
  panel.querySelectorAll('.pf-col').forEach((c, i) => { c.scrollTop = keep[i] || 0; });
  watchTree();
}

export function setProfile(open, page = null, of = G.hero){   // (page: the view it opens on, one of the tabs' ids · of: whose)
  flushSeen();
  if (open && page && !runMode) view = page;
  if (runMode && G.skillSelect) return;   // (the upgrade page is up: it closes with CONTINUE)
  if (open){ closeRunTree(); hero = ['jedi', 'mando', 'trooper'].includes(of) ? of : 'jedi'; armed = false; entering = true; render(); entering = false; }
  panel.classList.toggle('open', open);
}
export const profileOpen = () => panel.classList.contains('open') && !runMode;

panel.addEventListener('click', (e) => {
  e.stopPropagation();   // never launches or resumes the game
  audioInit();
  const t = e.target;
  const tr = t.closest('[data-train]'), nd = !tr && t.closest('[data-node]');
  if (tr && runMode){ const s = setOf(hero).find(x => x.id === tr.dataset.train); if (s && runMode.train(s)) treeSel[hero] = s.id; return render(); }
  if (nd){ treeSel[hero] = nd.dataset.node; return render(); }
  if (t.closest('[data-showall]')){ showAll = !showAll; return render(); }
  if (runMode) return;   // (the upgrade page: its own cards and CONTINUE take their own clicks)
  const V = moreView(); if (V && V.click(e, hero, panel)) return;
  const vt = t.closest('[data-view]'), see = t.closest('[data-see]'), rk = t.closest('[data-rank]');
  if (vt){ if (vt.dataset.view !== view) flushSeen(); view = vt.dataset.view; return render(); }
  if (see){ treeSel[hero] = see.dataset.see; view = 'tree'; return render(); }
  if (rk){ const i = +rk.dataset.rank; rankAt[hero] = rankAt[hero] === i ? null : i; return render(); }
  const tab = t.closest('[data-h]'), reset = t.closest('[data-reset]');
  if (t.closest('#pfclose') || t === panel) return setProfile(false);
  if (tab){ flushSeen(); hero = tab.dataset.h; armed = false; render(); }
  else if (reset && reset.dataset.reset === 'profile'){ if (armed){ resetProfile(hero); armed = false; } else armed = true; render(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && profileOpen()) setProfile(false); });
// a tree node is a focusable button: Enter or Space picks it, as a tap does
panel.addEventListener('keydown', (e) => { const nd = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.pf-tnode'); if (nd){ e.preventDefault(); nd.click(); } });
btn.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setProfile(true); });
// the tree lays out differently on a phone: a turn or a resize across the line redraws it
window.addEventListener('resize', () => { if (panel.classList.contains('open') && (runMode || view === 'tree') && lastNarrow !== null && narrowNow() !== lastNarrow) render(); });

/* ---------- the PROFILE button's NEW, and a rank earned away from a chapter's close ---------- */
function refreshButton(){ btn.classList.toggle('fresh', anyFresh()); }
onPromote((h, i) => {
  refreshButton();
  if (G.mode !== 'play') return;
  const R = ladder(h)[i], look = lookOfRank(h, R.id);
  upToast('RANK EARNED · ' + R.nm, R.step ? 'New look: ' + (look ? look.name + ', in APPEARANCE on the menu or at your hub' : 'see your PROFILE') : 'New cards open on your ' + TREES[h].nm + ' · train them when a chapter ends', 'mast');
});
onCrest((h, level) => {
  refreshButton();
  if (G.mode === 'play') upToast('CREST ' + level + ' · ' + track(h).name, crestSay(h, level), 'mast');
});
// a saber part earned mid-fight (game/profile.js settleParts; at a chapter's close it is a card instead)
onPart((what, part, line, hero = 'jedi', row = '') => {
  refreshButton();
  if (G.mode !== 'play') return;
  if (inAppearance(hero, row)) return upToast('NEW LOOK · ' + part.name.toUpperCase() + ' · ' + what, line + ' · put it on in APPEARANCE between runs', 'mast');
  const kind = { jedi: 'SABER PART', trooper: 'LOCKER PART', mando: 'FORGED PIECE' }[hero] || 'NEW PART';
  upToast(kind + ' · ' + part.name.toUpperCase() + (hero === 'jedi' ? ' ' : ' · ') + what, line + ' · fit it at the ' + BENCH_NAME[hero].toLowerCase() + ' between runs', 'mast');
});
new MutationObserver(refreshButton).observe(document.getElementById('overlay'), { attributes: true, attributeFilter: ['class', 'style'] });
refreshButton();
