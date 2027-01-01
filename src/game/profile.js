// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR HERO'S PROFILE (data/profile.js has the ladders, the XP table and the Force Tree): one persistent record per hero on
// this device, in localStorage sw_profile. It is not in a save slot (game/saves.js PROGRESS doesn't match it) and NEW GAME
// leaves it, so a rank outlives every run. Everything the game already counts feeds it through the small note* hooks below
// (a chapter's close, a mission won, a mastery rank, a duel, a survival wave), from every mode that is a real fight, and in
// co-op each browser feeds its own player's profile.
//
// CO-OP AND THE HUB: profileCard() is the small public face of a profile (hero, rank, lean) that net/partner.js sends with
// each hello, so every player sees the others' ranks; the Tython hub will read the same card for everyone standing in it.

import { onFileSwitch } from '../engine/save-files.js';
import { G, recordOf, asSix } from '../state.js';
import { TRACKS, LADDERS, CREST, PRIZE_SET, RANK_XP, TRIALS, LAST_CHAPTER, JEDI_TREE, RANK_SKILLS, RANK_CARD, TREES } from '../data/profile.js';
import { ALIGN, ALIGN_RANK } from '../data/alignment.js';
import { partEarned, earnProgress } from '../data/saber-parts.js';
import { shownPart } from './not-yet.js';
import { benchOf, earnableOf, partRow, inAppearance, BENCH_BUTTON, SIDE_ROW } from '../data/hero-benches.js';
import { MAX_TIER } from '../data/ngplus.js';
import { MEDALS, MEDAL_BIT } from '../data/medals.js';
import { WORTH } from '../data/payoff.js';
import { runEarns } from './run-state.js';
import { payXp, payRank, payPart, payLooks, payCrest, payCharge, payPlace } from './payoff.js';   // (what this run has paid, for the results screen)
import { lookOfRank } from '../data/rank-looks.js';
import { ASSIGNMENTS, ASKS } from '../data/assignments.js';
import { PATH_IDS } from '../data/jedi-paths.js';
import { placeOfMission } from '../data/places.js';
import { WAR, WAR_BY } from '../data/marrow.js';
import { WATCHED } from './war-watch.js';

const KEY = 'sw_profile';
const HEROES = ['jedi', 'mando', 'trooper', 'six'];   // (six: what Six earns in CROSSED OUT, never the Jedi's: state.js recordOf)
let store = null;
const learning = () => G.mode === 'play' && !G.training && !G.sandbox && !G.hub && runEarns();

function load(){
  if (store) return store;
  try { store = JSON.parse(localStorage.getItem(KEY)); } catch(e){ store = null; }
  if (!store || store.v !== 1 || typeof store.heroes !== 'object') store = { v: 1, heroes: {} };
  return store;
}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(load())); } catch(e){} }
// `rank` is the big rank (its place in data/profile.js TRACKS `ranks`), `held` every rank and step of the ladder reached, by
// its id, `crest` the crest's level last told; `news` the parts and looks won since the PRIZES page was last open
const blank = () => ({ xp: 0, rank: 0, held: {}, crest: 0, news: [], set: PRIZE_SET, cleared: {}, missions: {}, won: 0, duels: 0, waves: 0, forms: 0, powers: 0, arcade: 0, revives: 0, squadWaves: 0,
                       forks: {}, fresh: false, parts: null, sides: {}, secrets: {},
                       align: 0, alignPeak: { light: 0, dark: 0 }, sidePicks: {}, mercy: { spared: 0, struck: 0 },
                       top: 0, ng: { best: 0, runs: 0 }, raids: 0, raidLog: {}, medals: {} });

/* A HERO SEEN FOR THE FIRST TIME: a player from before profiles keeps what they did. Their cleared chapters, campaign
   wins and mission wins (the live progress and every save slot's) are counted once, as first clears, with no ceremony. */
function seed(hero){
  if (hero === 'six') return { ...blank(), parts: [] };
  const p = blank(), sources = [];
  try { const live = {}; for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); live[k] = localStorage.getItem(k); } sources.push(live); } catch(e){}
  for (const i of ['auto', 0, 1, 2]){ try { const d = JSON.parse(localStorage.getItem('sw_save_' + i)); if (d && d.progress) sources.push(d.progress); } catch(e){} }
  const list = (v) => { try { const a = JSON.parse(v); return Array.isArray(a) ? a : []; } catch(e){ return []; } };
  for (const src of sources){
    for (const id of [...list(src['sw_camp_ch_' + hero]), ...list(src['sw_camp_looks_' + hero])]) p.cleared[id] = 1;
    if (src['sw_camp_' + hero] === '1') p.won = 1;
    for (const k in src){ const m = /^sw_mission_(.+)_(jedi|mando|trooper)$/.exec(k); if (m && m[2] === hero && src[k] === '1') p.missions[m[1]] = 1; }
  }
  for (const id in p.cleared) p.xp += TRIALS.includes(id) ? RANK_XP.trial : RANK_XP.chapter;
  p.xp += Object.keys(p.missions).length * RANK_XP.mission + (p.won ? RANK_XP.won : 0);
  hold(hero, p, climb(hero, p, 0));
  return p;
}
export function profileOf(hero = G.hero){
  const s = load(); hero = recordOf(hero);
  if (!HEROES.includes(hero)) hero = 'jedi';
  if (!s.heroes[hero]){ s.heroes[hero] = seed(hero); save(); }
  const p = s.heroes[hero];
  if (!Array.isArray(p.parts)){ p.parts = earnedParts(hero, p); p.set = PRIZE_SET; save(); }   // (what a profile from before its bench has earned comes with no fanfare)
  // (new parts whose ask this hero met long ago: theirs at once, marked NEW on the PRIZES page, never as if the next win had paid for them)
  if (p.set !== PRIZE_SET){
    const old = earnedParts(hero, p).filter(k => !p.parts.includes(k));
    p.parts.push(...old); p.news = [...(p.news || []), ...old]; p.fresh ||= old.length > 0; p.set = PRIZE_SET; save();
  }
  // (a profile from before the steps of the ladder: the ones it has long passed are held, their looks marked NEW like those
  // parts, all but the top rank's, which is older than the steps; and its crest stands where its rank XP does)
  if (!p.held){
    const i = rungOf(hero, p), L = ladder(hero);
    p.held = {}; hold(hero, p, i); p.crest = crestLevel(hero, p); p.fresh ||= i > 0; (p.news ||= []).push(...lookKeys(hero, L.slice(1, Math.min(i + 1, L.length - 1)))); save();
  } else if (!p.held[track(hero).ranks[p.rank].id]){ hold(hero, p, rungOf(hero, p)); save(); }
  // (a campaign beaten while its last chapter was never written down: that chapter, and its rank XP, now. A rank it was
  // short of comes with the next thing earned)
  if (p.won > 0 && recordOf(hero) !== 'six' && !p.cleared[LAST_CHAPTER]){ p.cleared[LAST_CHAPTER] = 1; p.xp += RANK_XP.chapter; save(); }
  if (!p.ng || (!p.top && p.rank >= track(hero).ranks.length - 1)){ p.ng ||= { best: 0, runs: 0 }; if (p.rank >= track(hero).ranks.length - 1) p.top = 1; save(); }   // (a profile from before the post-game)
  return p;
}

/* ---------- ranks ---------- */
export const track = (hero = G.hero) => TRACKS[recordOf(hero)] || TRACKS.jedi;
export const trialsPassed = (p) => TRIALS.filter(id => p.cleared[id]).length;
// what a rank asks, each thing listed for the profile page: { what, ok, have, need }
// `from`: the rank XP the climb to it starts at (xpFrom), so a bar and its numbers both run from the rank below
function needsOf(R, p, from = 0){
  const out = [];
  if (!R) return out;
  if (R.xp) out.push({ what: 'xp', ok: p.xp >= R.xp, have: Math.max(0, p.xp - from), need: R.xp - from });
  if (R.trials) out.push({ what: 'trials', ok: trialsPassed(p) >= TRIALS.length, have: trialsPassed(p), need: TRIALS.length });
  if (R.chapter) out.push({ what: 'chapter', id: R.chapter, ok: !!p.cleared[R.chapter] });
  if (R.won) out.push({ what: 'won', ok: p.won > 0 });
  return out;
}
/* THE LADDER, whole: the big ranks and the steps between them, in the order they are climbed (data/profile.js LADDERS). A
   place on it is a RUNG. What the player reads as their rank is the rung they stand on; a rule of the game (a tree tier, a
   side mission, a zone's gate) asks for a big rank: hasRank, rankIndex. */
export const ladder = (hero = G.hero) => LADDERS[recordOf(hero)] || LADDERS.jedi;
// what rung `i` asks (a rank further up counts its XP from nothing, and waits for any rank before it that asks for more than XP:
// the trials, a chapter)
export function rungNeeds(hero, p, i){
  const L = ladder(hero), at = rungOf(hero, p), out = needsOf(L[i], p, i === at + 1 ? xpFrom(hero, i - 1) : 0);
  const first = L.slice(at + 1, i).filter(R => needsOf(R, p).some(n => !n.ok && n.what !== 'xp')).pop();
  return first ? [{ what: 'rank', nm: first.nm, ok: false }, ...out] : out;
}
// the highest rung reached (a record from before the steps, or another save file's: the steps its rank XP has passed count)
export function rungOf(hero = G.hero, p = profileOf(hero)){
  const L = ladder(hero), at = (R) => R.step ? (p.held ? p.held[R.id] : p.rank === R.at && p.xp >= R.xp) : p.rank >= R.at;
  for (let i = L.length - 1; i > 0; i--) if (at(L[i])) return i;
  return 0;
}
export const rungAt = (hero, id) => ladder(hero).findIndex(R => R.id === id);
// the rank XP the last rung at or under this one asked for (0: none did, as with the trooper's story ranks)
const xpFrom = (hero, i) => Math.max(0, ...ladder(hero).slice(0, i + 1).map(R => R.xp || 0));
// what a hero standing on rung `i` is filling the bar toward: { from, to: rank XP, nm: what waits there, rung: its place or 0,
// level: the crest's instead, past the top rank }. `crest`: the crest's level now
export function xpGoal(hero, i, crest = 0){
  const L = ladder(hero), k = L.findIndex((R, n) => n > i && R.xp), top = L[L.length - 1].xp;
  if (k > 0) return { from: xpFrom(hero, i), to: L[k].xp, nm: L[k].nm, rung: k, level: 0 };
  return { from: top + (Math.max(1, crest) - 1) * CREST.step, to: top + Math.max(1, crest) * CREST.step, nm: 'CREST ' + (Math.max(1, crest) + 1), rung: 0, level: Math.max(1, crest) + 1 };
}
// the looks these rungs bring, named as `news` keeps them ('row:id')
const lookKeys = (hero, rungs) => rungs.map(R => lookOfRank(hero, R.id)).filter(Boolean).map(k => k.row + ':' + k.id);
// from rung `i` up, while the next one's asks are all met (a rung is never skipped, and never lost)
function climb(hero, p, i){ const L = ladder(hero); while (L[i + 1] && rungNeeds(hero, p, i + 1).every(n => n.ok)) i++; return i; }
// stand on rung `i`: it and everything under it is held
function hold(hero, p, i){ const L = ladder(hero); p.rank = Math.max(p.rank, L[i].at); for (let k = 0; k <= i; k++) p.held[L[k].id] = 1; }
export const rankIndex = (hero = G.hero) => profileOf(hero).rank;
export const rankName = (hero = G.hero) => ladder(hero)[rungOf(hero)].nm;
const rankIdx = (hero, id) => track(hero).ranks.findIndex(R => R.id === id);
export const hasRank = (hero, id) => rankIndex(hero) >= rankIdx(hero, id) && rankIdx(hero, id) >= 0;
/* THE CREST, past the top rank: a level for every CREST.step rank XP over what that rank asked, with no end to it. 0: not yet */
export function crestLevel(hero = G.hero, p = profileOf(hero)){
  const R = track(hero).ranks, top = R[R.length - 1];
  return p.rank >= R.length - 1 ? 1 + Math.floor(Math.max(0, p.xp - top.xp) / CREST.step) : 0;
}
// how far toward the next level: { have, need } rank XP
export function crestToGo(hero = G.hero, p = profileOf(hero)){
  const R = track(hero).ranks;
  return { have: Math.max(0, p.xp - R[R.length - 1].xp) % CREST.step, need: CREST.step };
}

// what promotes: every rung reached since the last look, each with its card. Rank-ups at a chapter's close show as cards
// with what it hands over (game/flow.js checkUnlocks takes them); anywhere else a corner note says so (promoteHook).
let promoteHook = null, crestHook = null;
export const onPromote = (fn) => { promoteHook = fn; };   // (hero, rung)
export const onCrest = (fn) => { crestHook = fn; };       // (hero, level): a level past the first, which comes with the top rank
const heldCards = [];
// atClose: a chapter's close, where a rank-up is a card among what the chapter hands over; anywhere else, a corner note
function settle(hero, atClose){
  const p = profileOf(hero), L = ladder(hero), was = rungOf(hero, p), now = climb(hero, p, was), top = L.length - 1;
  if (now >= top) p.top = 1;   // THE TOP RANK holds its legendary parts and looks (data/saber-parts.js `earn: { top }`)
  settleParts(hero, p, atClose, atClose && now > was && now === top);   // (reached at a close: they ride on the rank's own card)
  const looks = L.slice(was + 1, now + 1).map(R => lookOfRank(hero, R.id));   // (what each rung reached brings)
  if (now > was){ hold(hero, p, now); p.fresh = true; (p.news ||= []).push(...lookKeys(hero, L.slice(was + 1, now + 1))); }
  const crest = crestLevel(hero, p), grew = crest > (p.crest || 0);
  if (grew){ p.crest = crest; p.fresh = true; }
  save();
  for (let i = was + 1; i <= now; i++){
    payRank(hero, i);
    const look = looks[i - was - 1];
    if (look) payLooks(hero, [look]);
    const c = atClose && rankCard(hero, i);
    if (c) heldCards.push(c);
    else if (!(atClose && L[i].chapter) && promoteHook) promoteHook(hero, i);   // (a story promotion has the campaign's own card)
  }
  if (grew){ payCrest(hero, crest); if (now === was && crestHook) crestHook(hero, crest); }
}
// a rung's card (ui/ability-card.js draws it: the hero in what the rank brings, beside the words). `gifts`: what it hands over, each
// { row, id: its picture } or { ico }, { name, say }. The trooper's story ranks already have the campaign's promotion cards
// (data/ability-cards.js promote-*), so only the ones after them get one here.
export function rankCard(hero, i){
  const R = ladder(hero)[i], book = RANK_CARD[recordOf(hero)], lines = book && book.lines[R.id];
  if (!lines) return null;
  const gifts = [], look = lookOfRank(hero, R.id), tree = TREES[recordOf(hero)] || TREES.jedi, tier = TIER_OF_RANK[hero] && TIER_OF_RANK[hero][R.id];
  if (look) gifts.push({ row: look.row, id: look.id, name: look.name, say: look.line });
  if (R.gives) for (const [row, part] of earnableOf(hero)) if (part.earn.top && row !== (look || {}).row) gifts.push({ row, id: part.id, name: part.name, say: inAppearance(hero, row) ? partSay(row, part) : whatFor(hero, row) });
  for (const s of RANK_SKILLS[recordOf(hero)] || []) if (s.rank === R.id) gifts.push({ ico: 'grid', name: titled(s.nm), say: 'A new card on your ' + titled(tree.nm) + ': ' + s.ds.replace(/ · /g, ', ') });
  if (tier) gifts.push({ ico: 'grid', name: 'Tier ' + ['', 'I', 'II', 'III'][tier] + ' cards', say: 'Now open on your ' + titled(tree.nm) });
  return { key: 'rank-' + R.id, hud: '', card: { rung: i, look, name: R.nm, lines, gifts } };
}
export const takeRankCards = () => heldCards.splice(0);

/* ---------- BENCH PARTS (the saber builder, the armory locker, the beskar forge: data/hero-benches.js): earned once,
   kept, announced once ---------- */
const partKey = (row, part) => row + ':' + part.id;
const earnedParts = (hero, p) => recordOf(hero) === 'six' ? [] : earnableOf(hero).filter(([row, part]) => partEarned(p, part.earn)).map(([row, part]) => partKey(row, part));
export const partsOwned = (hero = 'jedi') => benchOf(hero).reduce((n, r) => n + r.parts.filter(x => !x.earn || partEarned(profileOf(hero), x.earn)).length, 0);
export const partsTotal = (hero = 'jedi') => benchOf(hero).reduce((n, r) => n + r.parts.length, 0);
let partHook = null;
export const onPart = (fn) => { partHook = fn; };
// what a part is called on its card: a crystal is a KYBER CRYSTAL, anything else its row's name
const partWhat = (hero, row) => row === 'saber' ? 'KYBER CRYSTAL' : partRow(hero, row).label;
const FITS = { jedi: 'lightsaber', mando: 'armour', trooper: 'kit' };
// 'Hilt for your lightsaber', 'DC-15 stock for your kit'
const whatFor = (hero, row) => (row === 'forged' ? 'Forged beskar' : partRow(hero, row).label.replace(/[A-Z]+/g, (w, i, all) => /^-?\d/.test(all.slice(i + w.length)) ? w : i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())) + ' for your ' + FITS[hero];
const titled = (t) => t.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m) => m.toUpperCase());
const partSay = (row, part) => part.line || (part.ds || '').split('. ')[0] + '.';
const partLine = (row, part) => part.att ? part.att + ': ' + part.ds : part.line;
// its own card (ui/ability-card.js): the part's picture, a line of what it is, and putting it on there and then
export function partCard(hero, row, id){
  const R = partRow(hero, row), part = R.parts.find(x => x.id === id), fixed = row === SIDE_ROW[hero] || !!R.side;   // (fixed: it changes the fight, so never in the middle of a run)
  return { key: 'part-' + hero + '-' + row + ':' + id, hud: '', card: { part: { row, id, fixed }, name: part.name, sub: inAppearance(hero, row) ? 'A new look' : whatFor(hero, row), lines: [partLine(row, part)],
    foot: fixed ? 'Choose it between missions: ' + titled(BENCH_BUTTON[hero]) + ' on the main menu.' : '' } };
}
// a part just earned: a card at a chapter's close (with what the chapter hands over), a corner note anywhere else
function settleParts(hero, p, atClose, topCard = false){
  if (recordOf(hero) === 'six') return;   // (the saber's parts and the looks are the Jedi's: Six has the one blade)
  const have = new Set(p.parts || []);
  for (const [row, part] of earnableOf(hero)){
    const k = partKey(row, part);
    if (have.has(k) || !partEarned(p, part.earn)) continue;
    have.add(k); p.fresh = true; (p.news ||= []).push(k);
    payPart(hero, row, part.id);
    const what = partWhat(hero, row), line = partLine(row, part);
    if (topCard && part.earn.top) continue;   // (listed on the top rank's own card instead: rankCard)
    if (atClose) heldCards.push(partCard(hero, row, part.id));
    else if (partHook) partHook(what, part, line, hero, row);
  }
  p.parts = [...have];
}
// the PRIZES page has shown what was won since it was last open (ui/prizes-ui.js)
export const partNews = (hero = G.hero) => (profileOf(hero).news || []).filter(k => shownPart(...k.split(':')));
export function seePartNews(hero = G.hero){ const p = profileOf(hero); if (p.news && p.news.length){ p.news = []; save(); } }

/* ---------- rank XP: the hooks ---------- */
let gainHook = null, deedHook = null;
// a deed worth remembering who helped with (a raid, an Act IV chapter, a side mission): game/hub-growth.js puts the party's
// names on the hub's wall
export const onDeed = (fn) => { deedHook = fn; };
const deed = (kind) => { if (deedHook) try { deedHook(kind); } catch(e){} };
export const onRankGain = (fn) => { gainHook = fn; };   // (allies/apprentice.js: an apprentice who fought beside you earns a share)
// `why`: what it is for, a row of data/payoff.js WORTH (what it pays) and PAID (its line on the results screen)
function earn(why, hero = G.hero){
  const n = Math.round(WORTH[why] || 0);
  if (!(n > 0) || !runEarns()) return;   // (the training grounds earn nothing: game/run-state.js)
  profileOf(hero).xp += n;
  payXp(why, n, hero);
  if (gainHook) gainHook(n, hero);
}
// '+40 RANK XP', in the hero's own unit: what a floater or a banner says of a payment
export const paidWord = (why, hero = G.hero) => '+' + (WORTH[why] || 0) + ' ' + track(hero).unit;
// a chapter of this run has just closed (game/flow.js checkUnlocks, closing): host or co-op guest alike
// `last`: the campaign's last chapter (game/summary.js recordWin): what it earns goes on the win screen, not on the cards of
// a chapter's close, which never comes
export function noteChapterCleared(id, last = false){
  if (!id || !learning()) return;
  const p = profileOf();
  const first = !p.cleared[id];
  p.cleared[id] = (p.cleared[id] || 0) + 1;
  if (G.hero === 'jedi' && (id === 'lothal' || id === 'trial-knight') && G.actTwo) (p.battalion ||= {}).first = G.actTwo;   // (which of the two brought its men first: allies/kit.js rollOf)
  earn(first ? (TRIALS.includes(id) ? 'trial' : 'chapter') : G.ngPlus > 0 ? 'ngChapter' : 'replay');   // (a NEW GAME+ chapter pays more: data/ngplus.js)
  if (id.startsWith('gate-')) deed('gate');   // (Act IV: its chapters restore the hub, game/hub-growth.js)
  settle(G.hero, !last);
}
// a story mission won from the Missions page (not a campaign chapter: that's its close), or an arcade contract
export function noteMissionWon(id, arcade){
  if (!learning()) return;
  const p = profileOf();
  if (arcade){ p.arcade++; earn('arcade'); }
  else { const first = !p.missions[id]; p.missions[id] = (p.missions[id] || 0) + 1; earn(first ? 'mission' : 'missionAgain'); }
  settle(G.hero);
}
// a raid won (data/raids.js): the count the raid's rare parts ask for (`earn: { raids }`), and more rank XP the first
// time each day's rotation is beaten. raid: { id, day, mods }
export function noteRaidWon(raid){
  if (!learning() || !raid) return;
  const p = profileOf();
  p.raids = (p.raids || 0) + 1;
  p.raidLog ||= {};
  const L = p.raidLog[raid.id] ||= { wins: 0, days: [] };
  const first = !L.days.includes(raid.day);
  L.wins++; if (first) L.days = [...L.days.slice(-13), raid.day];
  earn(first ? 'raid' : 'raidAgain');
  deed('raid');
  settle(G.hero);
}
// MISSION MEDALS (data/medals.js, game/medals.js): a win's medals kept on the hero's record, each mission's best time
// beside them. A medal won the first time pays its rank XP (MEDAL_XP); the total opens looks (`earn: { medals }`).
// Returns the medals that are new to this hero, by name.
export function noteMedals(r){
  if (!r || !r.keep || !learning()) return [];
  const p = profileOf(r.hero), rec = (p.medals ||= {})[r.id] ||= { m: 0, t: 0 };
  const fresh = MEDALS.filter(k => (r.bits & MEDAL_BIT[k]) && !(rec.m & MEDAL_BIT[k]));
  rec.m |= r.bits;
  if (!rec.t || r.time < rec.t) rec.t = Math.round(r.time * 10) / 10;
  for (const k of fresh) earn('medal-' + k, r.hero);
  // (the place it was won in, for the results screen: a medal nearer its finish, data/places.js)
  const at = fresh.length && placeOfMission(r.id, r.hero);
  if (at){ const e = earnProgress({ medals: p.medals }, { place: at.nm, of: at.missions }); payPlace(r.hero, { id: at.id, was: e.have - fresh.length, now: e.have, need: e.need }); }
  settle(r.hero);
  return fresh;
}
/* ASSIGNMENTS (data/assignments.js, dealt and taken in game/assignments.js): what this hero holds and has finished */
export const chargeOf = (hero = G.hero) => profileOf(hero).charge ||= { n: 0, did: {}, deal: null, held: null };
export const saveProfiles = () => save();
export const keepCharge = () => save();
// a win, with how it was won (game/medals.js medalsResult): if it is one of the three in hand and was won as asked, it counts.
// The third pays, and frees the hand for the next
export function noteAssignment(r){
  if (!r || !r.keep || !learning()) return;
  const c = chargeOf(r.hero), h = c.held, a = h && (ASSIGNMENTS[r.hero] || []).find(x => x.id === h.id), i = a ? h.steps.indexOf(r.id) : -1;
  if (i < 0) return;
  const had = !!h.done[i], met = had || ASKS[a.ask].met(r);
  if (met) h.done[i] = 1;
  const finished = h.done.every(Boolean);
  payCharge(r.hero, { id: a.id, step: i, met, had, steps: [...h.steps], done: [...h.done], finished });
  if (finished){ c.n++; (c.did ||= {})[a.id] = (c.did[a.id] || 0) + 1; c.last = a.id; c.held = null; c.deal = null; earn('assignment', r.hero); }
  settle(r.hero);
}
export const medalsOf = (id, hero = G.hero) => (profileOf(hero).medals || {})[id] || { m: 0, t: 0 };
export const medalBits = (n) => MEDALS.reduce((c, k) => c + ((n & MEDAL_BIT[k]) ? 1 : 0), 0);
export const medalTotal = (hero = G.hero) => Object.values(profileOf(hero).medals || {}).reduce((n, r) => n + medalBits(r.m || 0), 0);
export const raidsWon = (hero = G.hero) => profileOf(hero).raids || 0;
export const raidWonOn = (id, day, hero = G.hero) => !!(((profileOf(hero).raidLog || {})[id] || {}).days || []).includes(day);
// a side mission from the temple won (data/side-quests.js): more rank XP the first time
export function noteSideWon(id){
  if (!learning()) return;
  const p = profileOf();
  p.sides ||= {};
  const first = !p.sides[id];
  p.sides[id] = (p.sides[id] || 0) + 1;
  const why = first ? 'side' : 'sideAgain';
  earn(why);
  deed('side');
  settle(G.hero);
  return why;   // (what it paid for: paidWord)
}
// A BOUNTY HUNT's target brought in (data/bounties.js): bounties keeps how each one came in at best (1 not alive, 2 alive),
// taken and alive count every one of them
export const bountyBest = (id, hero = G.hero) => (profileOf(hero).bounties || {})[id] || 0;
export function noteBounty(id, alive){
  if (!learning()) return;
  const p = profileOf(), best = bountyBest(id), why = alive ? (best > 1 ? 'bountyAliveAgain' : 'bountyAlive') : best > 0 ? 'bountyAgain' : 'bounty';
  p.bounties ||= {}; p.bounties[id] = Math.max(best, alive ? 2 : 1);
  p.taken = (p.taken || 0) + 1; if (alive) p.takenAlive = (p.takenAlive || 0) + 1;
  earn(why);
  deed('side');
  settle(G.hero);
  return why;
}
export const sidesWon = (hero = G.hero) => Object.keys(profileOf(hero).sides || {}).length;
export const sideWon = (id, hero = G.hero) => !!(profileOf(hero).sides || {})[id];
// a secret on a story map (data/secrets.js) found: its rank XP once, and true the first time. pays: the hero's own word for
// it (data/finds.js: a trooper's 'holocron' is a brother's tags)
export const secretFound = (id, hero = G.hero) => !!(profileOf(hero).secrets || {})[id];
export function noteSecret(id, kind, pays = kind){
  if (!learning()) return false;
  const p = profileOf();
  p.secrets ||= {};
  if (p.secrets[id]) return false;
  p.secrets[id] = 1;
  earn(pays);
  settle(G.hero);
  return true;
}
// AN OPEN ZONE (data/zones.js, game/zone.js): what this hero has found there that stays found (the waystones touched, the
// districts walked into): { stones: { id: 1 }, seen: { id: 1 } }. noteZone(zid, 'stones', id): true the first time
// ONE WAR FOR EVERY HERO IN A SAVE (data/marrow.js, game/war.js): what has been done on a world of the war is the save's, not one hero's, so `quests`
// and `deeds` there are the same two records whoever asks. The rest (stones, places found) stays each hero's own. `again`: this hero is playing that
// world's story over, on a record of their own, and the war stays as it is.
// A GUEST plays the host's war (net/foes.js sends it): while they are in the host's zone, what is done there is what the host has done
let visit = null;   // { zid, quests, deeds }
export function warRecord(){
  const s = load();
  if (!s.war){
    s.war = { zones: {}, file: [], orders: {}, tally: {} };   // (a save from before the war was shared: whatever any of its heroes had done)
    for (const w of WAR){
      for (const h of HEROES) warZone(w.id, ((s.heroes[h] || {}).zones || {})[w.id]);
      if (s.war.zones[w.id].quests[w.end]) s.war.file.push({ w: w.id, h: null, by: HEROES.find(h => (((s.heroes[h] || {}).zones || {})[w.id] || { quests: {} }).quests?.[w.end]) || 'jedi' });
    }
  }
  return s.war;
}
function warZone(zid, z){
  const W = store.war.zones[zid] ||= { quests: {}, deeds: {} };
  if (z) for (const f of ['quests', 'deeds']) if (z[f] !== W[f]){ Object.assign(W[f], z[f] || {}); z[f] = W[f]; }
  return W;
}
function ownMemo(zid, hero){
  const p = profileOf(hero); p.zones ||= {}; const z = p.zones[zid] ||= { stones: {}, seen: {} };
  if (WAR_BY[zid] && !z.again){ warRecord(); warZone(zid, z); }
  return z;
}
export function zoneMemo(zid, hero = G.hero){
  const z = ownMemo(zid, hero);
  return visit && visit.zid === zid && hero === G.hero ? Object.assign(Object.create(z), { quests: visit.quests, deeds: visit.deeds }) : z;
}
export function noteZone(zid, field, id, hero = G.hero){
  const z = ownMemo(zid, hero), V = visit && visit.zid === zid && visit[field]; z[field] ||= {};
  if (V) V[id] = 1;
  if (z[field][id]) return false;
  z[field][id] = 1;
  if (field === 'quests' && WAR_BY[zid] && WAR_BY[zid].end === id){ if (z.again) playAgain(zid, false, hero); else if (WATCHED.freed) WATCHED.freed(zid, hero); }
  save();
  return true;
}
export const saveWar = () => { warRecord(); save(); };
export const isAgain = (zid, hero = G.hero) => !!((profileOf(hero).zones || {})[zid] || {}).again;
export function playAgain(zid, on = true, hero = G.hero){
  const z = ownMemo(zid, hero); if (!!z.again === on) return;
  if (on){ z.again = 1; z.quests = {}; z.deeds = {}; } else { delete z.again; z.quests = z.deeds = null; warZone(zid, z); }
  save();
}
// what is done on a zone, as one short word for the wire, and a guest's copy of it (null: back to their own)
export const zoneWord = (zid) => { if (!WAR_BY[zid]) return undefined; const z = ownMemo(zid, G.hero); return Object.keys(z.quests).join(',') + '|' + Object.keys(z.deeds).join(',') + '|' + (z.again ? '' : warRecord().orders[zid] || ''); };
export const visitOrders = (zid) => visit && visit.zid === zid ? { h: visit.orders } : null;   // (what the host's Marrow has changed there)
export function visitZone(zid, word){
  const set = (t) => Object.fromEntries((t || '').split(',').filter(Boolean).map(k => [k, 1]));
  visit = zid && typeof word === 'string' ? { zid, quests: set(word.split('|')[0]), deeds: set(word.split('|')[1]), orders: word.split('|')[2] || null } : null;
}
export function noteCampaignWon(){
  const p = profileOf();
  earn(!p.won ? 'won' : G.ngPlus > 0 ? 'ngWon' : 'wonAgain');
  p.won++;
  // NEW GAME+ (data/ngplus.js): a tier beaten opens the next, and its legendary parts (`earn: { ng }`)
  if (G.ngPlus > 0){ p.ng ||= { best: 0, runs: 0 }; p.ng.runs++; p.ng.best = Math.max(p.ng.best || 0, Math.min(MAX_TIER, G.ngPlus)); p.fresh = true; }
  settle(G.hero);
}
// NEW GAME+: the highest tier this hero has beaten (0: none), and the one a new NG+ run starts at (0: not open yet)
export const ngBest = (hero = G.hero) => (profileOf(hero).ng || {}).best || 0;
export const ngNextTier = (hero = G.hero) => profileOf(hero).won > 0 ? Math.min(MAX_TIER, ngBest(hero) + 1) : 0;
// mid-fight: a mastery rank, a duel, a survival wave (no card: a corner note if it promotes)
function counted(field, why){
  if (!learning()) return;
  const p = profileOf();
  p[field] = (p[field] || 0) + 1;
  earn(why);
  settle(G.hero);
}
export const noteFormRank = () => counted('forms', 'form');
export const notePowerRank = () => counted('powers', 'power');
export const noteDuelWon = () => counted('duels', 'duel');
export const noteSurvivalWave = () => counted('waves', 'wave');
// the trooper's squad play (the ARMORY LOCKER's asks, data/trooper-locker.js): a squadmate got up by your own hand, a
// survival wave cleared with nobody in the squad down. No XP of their own: they only count towards locker parts
function tally(field){
  if (!learning()) return;
  const p = profileOf();
  p[field] = (p[field] || 0) + 1;
  settle(G.hero);
}
export const noteSquadRevive = () => tally('revives');
export const noteSquadWave = () => tally('squadWaves');
// the side of a fork the run took (ui/store-ui.js buyStore; Form VII's at its meditation), kept so every other mode hands
// over the same power (game/progression.js carryPowers; Form VII: game/zone-gate.js zoneFork)
export function noteFork(fork, id){
  if (!fork || !id) return;
  const p = profileOf();
  if (p.forks[fork] === id) return;
  p.forks[fork] = id; save();
}

/* ---------- the Force Tree (the Jedi) ---------- */
// THE TREE IS RANK-OPENED: a tier's own Force Tree cards open for good with the rank of the same name (FOUNDATION for
// Padawan, DISCIPLINE for Knight, CAPSTONE for Master). The run then spends its Training points on them, on the same tree
// (ui/profile-ui.js treeCol). There is nothing else to spend between runs.
const RANK_OF_TIER = { 1: 'padawan', 2: 'knight', 3: 'master' };
const TIER_OF_RANK = { jedi: { knight: 2, master: 3 } };
export const tierRank = (tier) => RANK_OF_TIER[tier];
export const nodeState = (n) => hasRank('jedi', RANK_OF_TIER[n.tier]) ? 'learned' : 'rank';

// may the run train this card? A Force Tree card once its tier's rank is held; a rank card once its rank is held; a light
// or dark card while the hero leans its way at its rank
export function owns(hero, s){
  if (s.align) return hero === (s.hero || 'jedi') && alignOpen(s);
  if (s.prof) return hero === 'jedi' && nodeState(s) === 'learned';
  if (s.rank) return hasRank(hero, s.rank);
  return true;
}
export const profileOpens = (s) => owns(G.hero, s);

// a run is on (the menu, the results, and the hubs: the temple, the citadel, the ship... are no run, game/flow.js startLevel)
export const runLive = () => G.mode === 'play' && !G.hub;
// the run that's on, in words, for the profile's and the benches' locked notes
export function runName(){
  if (G.zone) return 'an open zone';
  if (G.endless) return 'a Survival run';
  if (G.sandbox) return 'the Sandbox';
  if (G.training) return 'Training';
  if (G.mission) return 'a mission';
  if (G.chapter >= 0) return 'a story chapter';
  return 'a run';
}
// how a locked note ends: where the choices open again
export const liveNote = (what) => 'You\'re in ' + runName() + '. ' + what + ' between runs: finish or quit it, and it opens on the menu or back at your hub.';

/* ---------- LIGHT AND DARK: the meter (data/alignment.js; game/alignment.js feeds it) ---------- */
// -100 (the dark) to +100 (the light). Real fights only: training and the sandbox are practice
const aligning = () => !G.training && !G.sandbox;
export const alignOf = (hero = G.hero) => profileOf(hero).align || 0;
// which way the hero leans: 'light', 'dark', or null (balanced)
export function leanOf(hero = G.hero, a = alignOf(hero)){ return a >= ALIGN.lean ? 'light' : a <= -ALIGN.lean ? 'dark' : null; }
export function alignStage(hero = G.hero, a = alignOf(hero)){
  return a >= ALIGN.deep ? 'deepLight' : a >= ALIGN.lean ? 'light' : a <= -ALIGN.deep ? 'deepDark' : a <= -ALIGN.lean ? 'dark' : 'mid';
}
// a path's card (data/alignment.js PATH_TREE) is open while its hero leans its way and holds its tier's rank (ALIGN_RANK)
export function alignOpen(n){ const h = n.hero || 'jedi'; return leanOf(h) === n.align && hasRank(h, ALIGN_RANK[h][n.tier]); }
// move the meter by n (+ light, - dark); what it actually moved. `force` moves it even in practice (tests)
let alignHook = null;
export const onAlign = (fn) => { alignHook = fn; };
export function shiftAlign(n, hero = G.hero, why = '', force = false){
  if (!n || (!force && !aligning()) || !HEROES.includes(hero)) return 0;
  const p = profileOf(hero), was = p.align || 0, before = leanOf(hero, was);
  p.align = Math.max(-ALIGN.max, Math.min(ALIGN.max, was + n));
  p.alignPeak ||= { light: 0, dark: 0 };
  p.alignPeak.light = Math.max(p.alignPeak.light || 0, p.align);
  p.alignPeak.dark = Math.max(p.alignPeak.dark || 0, -p.align);
  settle(hero);   // (a path's crystal: game/profile.js settleParts)
  const moved = p.align - was, now = leanOf(hero, p.align);
  if (now !== before){ p.fresh = true; save(); }
  if (moved && alignHook) alignHook(hero, moved, now !== before ? now || 'mid' : null, why);
  return moved;
}
// a side mission's choice, once per profile: true the first time it is made
export const sidePicked = (id, hero = G.hero) => (profileOf(hero).sidePicks || {})[id] || null;
export function noteSidePick(id, key, hero = G.hero){
  const p = profileOf(hero);
  p.sidePicks ||= {};
  if (p.sidePicks[id]) return false;
  p.sidePicks[id] = key; save();
  return true;
}
export function noteMercy(kind, hero = G.hero){ const p = profileOf(hero); p.mercy ||= { spared: 0, struck: 0 }; p.mercy[kind] = (p.mercy[kind] || 0) + 1; save(); }

/* ---------- the page and co-op ---------- */
// the cards you've looked at on the profile since they opened (a card opened since shows NEW). A profile from before this
// list starts with what it owns already seen.
export const cardsSeen = (hero) => profileOf(hero).seenCards || null;
export function seeCards(hero, ids){
  const p = profileOf(hero), have = new Set(p.seenCards || []);
  let changed = !p.seenCards;
  for (const id of ids) if (!have.has(id)){ have.add(id); changed = true; }
  if (changed){ p.seenCards = [...have]; save(); }
}
// THE CARDS WHOSE NAMES YOU KNOW (ui/profile-ui.js isBlank): a card too far off is an empty circle on the tree until it comes
// within reach, and keeps its name from then on. Gives back the ones named just now; a profile's first look names them quietly
export const cardNamed = (hero, id) => (profileOf(hero).named || []).includes(id);
export function nameCards(hero, ids){
  const p = profileOf(hero), first = !p.named, fresh = ids.filter(id => first || !p.named.includes(id));
  if (first || fresh.length){ p.named = [...(p.named || []), ...fresh]; save(); }
  return first ? [] : fresh;
}
export function seenFresh(hero = G.hero){ const p = profileOf(hero); if (p.fresh){ p.fresh = false; save(); } }
export const anyFresh = () => HEROES.some(h => load().heroes[h] && load().heroes[h].fresh);
// the public face of a profile, sent to the other players (net/partner.js) and read by the hub: small and stable. `r`: the
// big rank, `w` and `wd`: a Jedi's path and whether they are deep in it (game/jedi-path.js), `s`: the rung's own id, `n`: its name, `c`: the crest's level (0 below the top rank). `g`:
// how far this hero's hub has grown (game/hub-growth.js growthCard), so a party standing in it sees it as its owner does
let cardExtra = null, cardClean = null;
export const setCardExtra = (make, clean) => { cardExtra = make; cardClean = clean; };
export function profileCard(hero = G.hero){
  const p = profileOf(hero);
  const R = ladder(hero)[rungOf(hero, p)];
  return { h: recordOf(hero), r: p.rank, s: R.id, n: R.nm, c: crestLevel(hero, p), t: [], d: null, a: Math.round(p.align || 0),
           w: hero === 'jedi' && p.path && p.path.at || null, wd: hero === 'jedi' && p.path && p.path.deep ? 1 : 0, g: cardExtra ? cardExtra(hero) : null };
}
// a card heard from another player: kept to what it should hold
export function cleanCard(c){
  if (!c || typeof c !== 'object' || !HEROES.includes(c.h)) return null;
  const ranks = track(c.h).ranks, r = Math.max(0, Math.min(ranks.length - 1, c.r | 0));
  const R = ladder(c.h).find(x => x.id === c.s && x.at === r) || ranks[r];
  return { h: c.h, r, s: R.id, n: R.nm, c: r === ranks.length - 1 ? Math.max(1, Math.min(9999, c.c | 0)) : 0, t: Array.isArray(c.t) ? c.t.filter(id => JEDI_TREE.some(n => n.prof === id)).slice(0, 8) : [],
           d: Array.isArray(c.d) ? c.d.filter(id => typeof id === 'string' && /^[a-z0-9_]{1,24}$/.test(id)).slice(0, 12) : null,
           a: Math.max(-ALIGN.max, Math.min(ALIGN.max, Math.round(Number(c.a) || 0))),
           w: c.h === 'jedi' && PATH_IDS.includes(c.w) ? c.w : null, wd: c.wd === 1 ? 1 : 0, g: cardClean ? cardClean(c.g) : null };
}
// the profile page's RESET: this hero starts over at the first rank (the save slots and their wins are untouched)
export function resetProfile(hero){ const s = load(); s.heroes[hero] = blank(); save(); }
// THE APPRENTICE (data/apprentices.js, allies/apprentice.js): who grows up beside this hero. met: they've come to you
// (the side mission, the chapter, the rank) · taken: you took them on · xp, stage: how far they've grown · who: the
// trooper's second (a squadmate's name) · home: left at the hub (they don't come along) ·
// told: you've been told they're waiting
export function apprenticeOf(hero = G.hero){
  const p = profileOf(hero);
  return p.apprentice ||= { met: 0, taken: 0, xp: 0, stage: 0, who: null, home: 0 };
}
export const saveProfile = () => save();
// tools and tests
export const profileStore = () => load();
export function reloadProfile(){ store = null; return load(); }
onFileSwitch(() => { store = null; });   // another save file: its own profile (engine/save-files.js)
