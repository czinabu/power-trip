// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT COMES NEXT, read off the hero's record (game/profile.js) and never stored:
//   winPays(id)       what a win of this mission would pay now: rank XP, the medals still to win, a part or a rank it earns
//                     (the Missions page, the results screen's NEXT line); payLine(id) says it in one line (the hub's lists)
//   closestPrize()    the part or rank with the least left to do, and what that is (the results screen's CLOSEST PRIZE)
//   nextMission(id)   the mission NEXT MISSION begins: the next one on the page not yet won there (ui/menus.js)
//
// Which missions are open is the Missions page's own call, and that page reads this file, so its missionOpen comes in as
// `open`. CO-OP: every number is this screen's own hero's.

import { G } from '../state.js';
import { WORTH } from '../data/payoff.js';
import { MEDALS, MEDAL_BIT } from '../data/medals.js';
import { partEarned, earnProgress } from '../data/saber-parts.js';
import { partRow, inAppearance, earnableOf } from '../data/hero-benches.js';
import { LAST_CHAPTER, TRIALS } from '../data/profile.js';
import { chapterOrder, forHero } from '../data/campaign.js';
import { isArcadeId } from '../data/arcade.js';
import { isRaidId, parseRaidId, raidsOpen } from '../data/raids.js';
import { isSideId, SIDE_QUESTS, SIDE_BY_ID, SIDE_PREFIX } from '../data/side-quests.js';
import { isRemixId, remixIdFor, weeklyRemixId, REMIX_POOL } from '../data/remixes.js';
import { missionShelves, missionForHero } from '../data/mission-groups.js';
import { profileOf, track, ladder, rungOf, rungNeeds, crestLevel, crestToGo, raidWonOn } from './profile.js';
import { lookOfRank } from '../data/rank-looks.js';
import { APPRENTICES } from '../data/apprentices.js';
import { heldAssignment } from './assignments.js';
import { placeOfMission } from '../data/places.js';

/* ---------- what a win pays ---------- */
const kindOf = (id) => isRaidId(id) ? 'raid' : isArcadeId(id) ? 'arcade' : isSideId(id) ? 'side' : 'mission';   // (a remix is counted with the missions: game/profile.js noteMissionWon)
// would this be the first win that counts? (a mission from the Missions page, a side mission: once a hero; a raid: once a day)
function firstWin(id, p, hero){
  const k = kindOf(id);
  if (k === 'raid'){ const r = parseRaidId(id); return !!r && !raidWonOn(r.raid, r.day, hero); }
  return k === 'side' ? !(p.sides || {})[id] : k === 'mission' && !p.missions[id];
}
const COUNTS = { mission: 'missions', side: 'sides', arcade: 'arcade', raid: 'raids' };   // what a part asks for (`earn`) that a win of this kind adds one to
// { why, first, xp, medals: [{ id, xp }] still to win, parts: [{ row, part }] this win earns, rank: the rung it reaches or 0,
//   brings: 'a Padawan' if it brings your apprentice, or null,
//   toward: { row, part, have, need } the next part it adds one to when it earns none (or null) }
export function winPays(id, hero = G.hero){
  const p = profileOf(hero), k = kindOf(id), first = firstWin(id, p, hero);
  const why = k === 'arcade' ? k : first ? k : k + 'Again', xp = WORTH[why];
  const m = ((p.medals || {})[id] || {}).m || 0, keeps = k === 'side' || k === 'mission';
  const medals = keeps ? MEDALS.filter(x => !(m & MEDAL_BIT[x]) && WORTH['medal-' + x] > 0).map(x => ({ id: x, xp: WORTH['medal-' + x] })) : [];
  // the record as it would stand with the win alone (the medals but CLEAR have to be fought for: not promised)
  const q = { ...p, xp: p.xp + xp };
  if (k === 'arcade') q.arcade = (p.arcade || 0) + 1;
  if (k === 'raid') q.raids = (p.raids || 0) + 1;
  if (k === 'side') q.sides = { ...p.sides, [id]: 1 };
  if (k === 'mission') q.missions = { ...p.missions, [id]: 1 };
  if (keeps) q.medals = { ...p.medals, [id]: { m: m | MEDAL_BIT.clear } };
  const parts = earnableOf(hero).filter(([, part]) => !partEarned(p, part.earn) && partEarned(q, part.earn)).map(([row, part]) => ({ row, part }));
  const c = COUNTS[k], toward = parts.length || !(first || k === 'arcade' || k === 'raid') ? null
    : earnableOf(hero).filter(([, part]) => part.earn[c] && !partEarned(q, part.earn)).map(([row, part]) => ({ row, part, ...earnProgress(p, part.earn) })).sort((a, b) => a.need - b.need)[0] || null;
  const r = rungOf(hero, p) + 1, rank = ladder(hero)[r] && rungNeeds(hero, q, r).every(n => n.ok) ? r : 0;
  // (the side mission that brings this hero their apprentice: data/apprentices.js)
  const A = APPRENTICES[hero], brings = first && A && A.meet.side === id ? A.pays : null;
  return { why, first, xp, medals, parts, rank, toward, brings };
}
// the same in one line, for a list that has only words to say it with (the hub's side missions, the galaxy map): +120 RANK XP
// · earns the Seeker emitter
export function payLine(id, hero = G.hero){
  const w = winPays(id, hero), nm = (x) => 'the ' + partName(hero, x.row, x.part);
  return '+' + w.xp + ' ' + track(hero).unit + (w.brings ? ' · brings you ' + w.brings : '') + (w.parts.length ? ' · earns ' + w.parts.map(nm).join(' and ') : w.toward ? ' · ' + (w.toward.have + 1) + ' of ' + w.toward.need + ' toward ' + nm(w.toward) : '');
}

// how a mission's place stands, for the hero in hand: { place, part: its finish, have, need: medals }, or null (data/places.js)
export function placeAt(id, hero = G.hero){
  const at = placeOfMission(id, hero), part = at && partRow(hero, 'world').parts.find(x => x.id === at.id);
  return part ? { place: at, part, ...earnProgress(profileOf(hero), part.earn) } : null;
}

/* ---------- a prize in words ---------- */
// a part's full name as its bench says it: a Temple hilt, a Teal kyber crystal; the kits' rows lead with the part's own
// name (Swept fins, helmet mod)
export function partName(hero, row, part){
  if (inAppearance(hero, row)) return part.name;   // (a finish, what hangs at the belt: their own names)
  const label = (partRow(hero, row) || { label: '' }).label.replace(/DC-15/, '').trim().toLowerCase();
  return hero === 'jedi' ? part.name + ' ' + label : part.name;
}
export const partKind = (hero, row) => row === 'forged' ? 'FORGED BESKAR' : (partRow(hero, row) || { label: 'PART' }).label;
// the same on a line of its own, among other things: a Teal kyber crystal; the kits' rows say what it is first (Signet: Mudhorn)
export const partWords = (hero, row, part) => hero === 'jedi' && !inAppearance(hero, row) ? partName(hero, row, part) : partKind(hero, row).replace(/^(DC-15 )?(.)(.*)$/, (_, dc, a, b) => (dc || '') + (dc ? a.toLowerCase() : a) + b.toLowerCase()) + ': ' + part.name;
// a chapter's title as this hero's story tells it
export function chapterName(id, hero = G.hero){
  const c = chapterOrder(null, hero).find(x => x.id === id) || chapterOrder(null, 'jedi').find(x => x.id === id);
  return c ? forHero(c.title, hero) : id.toUpperCase();
}
// KHEL DAR → Khel Dar, THE BUYER'S FLEET → the Buyer's Fleet
export const placeName = (nm) => nm.toLowerCase().replace(/(^|[ -])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/^The /, 'the ');
export const inPlace = (nm) => (/^THE /.test(nm) ? ' in ' : ' on ') + placeName(nm);
// what is left to do for a part: 'Beat a duellist', 'Win 2 more new missions'
function askLine(earn, left, have, hero){
  const more = have > 0 ? left + ' more' : left === 1 ? 'a' : left, s = left === 1 ? '' : 's';
  if (earn.chapter) return 'Clear ' + chapterName(earn.chapter, hero);
  if (earn.won) return 'Beat the campaign';
  if (earn.built) return 'Build your lightsaber by hand';
  if (earn.ng) return 'Beat NEW GAME+ ' + ['', 'I', 'II', 'III'][earn.ng];
  if (earn.light || earn.dark) return 'Lean ' + left + ' more to the ' + (earn.light ? 'light' : 'dark');
  if (earn.missions) return 'Win ' + more + ' new mission' + s;
  if (earn.sides) return 'Win ' + more + ' new side mission' + s;
  if (earn.bounties) return 'Bring in ' + more + ' bount' + (left === 1 ? 'y' : 'ies');
  if (earn.alive) return 'Bring in ' + more + ' bount' + (left === 1 ? 'y' : 'ies') + ' alive';
  if (earn.arcade) return 'Win ' + more + ' challenge' + s;
  if (earn.raids) return 'Win ' + more + ' raid' + s;
  if (earn.duels) return 'Beat ' + more + ' duellist' + s;
  if (earn.waves) return 'Clear ' + more + ' Survival wave' + s;
  if (earn.squadWaves) return 'Clear ' + more + ' Survival wave' + s + ' with the squad standing';
  if (earn.revives) return 'Get ' + more + ' squadmate' + s + ' back up';
  if (earn.place) return 'Win ' + (left === 1 ? 'the last medal' : left + ' more medals') + inPlace(earn.place);
  if (earn.assignments) return 'Finish ' + (have > 0 ? left + ' more' : left === 1 ? 'an' : left) + ' assignment' + s;
  if (earn.medals) return 'Earn ' + more + ' mission medal' + s;
  if (earn.holocrons) return 'Find ' + more + ' hidden holocron' + s;
  if (earn.caves) return 'Harvest ' + more + ' crystal cave' + s;
  if (earn.beskar) return 'Bring home ' + more + ' piece' + s + ' of lost beskar';
  if (earn.lockboxes) return 'Open ' + more + ' hidden lockbox' + (left === 1 ? '' : 'es');
  if (earn.tags) return 'Find ' + more + ' fallen brother' + s;
  if (earn.caches) return 'Open ' + more + ' supply cache' + s;
  return '';
}

/* ---------- the closest prize ---------- */
// ROUGH MINUTES for one of each thing a prize asks for, to tell which is nearest. Tune freely: only the order matters
const MINS = { bounties: 7, alive: 7, missions: 8, sides: 8, arcade: 5, raids: 20, duels: 2, waves: 1.5, squadWaves: 2, revives: 1.5, holocrons: 6, caves: 6, beskar: 6, lockboxes: 6, tags: 6, caches: 6, medals: 4, assignments: 24 };
const CHAPTER = 10;        // a campaign chapter
const NG_TIER = 150;       // a NEW GAME+ tier
const XP_A_MIN = 11;       // rank XP earned a minute
const KEEP_ON = 0.6;       // more of what was just played is worth this much less time: nobody has to change mode for it
const JUST = { mission: 'missions', side: 'sides', arcade: 'arcade', raid: 'raids', endless: 'waves', campaign: 'chapter' };

// what else is there to win of this kind, right now
function openLeft(hero, p, open){
  const story = missionShelves(hero).flatMap(s => s.groups.flatMap(g => g.missions.map(m => m.id)));
  const list = [...story, ...remixesFor(hero)].filter(id => !p.missions[id] && open(id));
  const sides = SIDE_QUESTS.map(q => SIDE_PREFIX + q.slug).filter(id => !(p.sides || {})[id] && open(id));
  return { missions: list.length, sides: sides.length };
}
const remixesFor = (hero) => [...new Set([weeklyRemixId(), ...REMIX_POOL().filter(m => missionForHero(m, hero)).map(m => remixIdFor(m.id))])].filter(Boolean);

// { kind: 'part' | 'rank' | 'crest', row, part, rank: a rung of the ladder, look: what it brings (data/rank-looks.js), name,
//   ask, have, need }. The crest past the top rank has no end, so there is always one
// opts: open (ui/missions-ui.js missionOpen) · survival: is Survival open yet · just: what was just played (JUST's keys)
export function closestPrize(hero = G.hero, { open = () => true, survival = false, just = '' } = {}){
  const p = profileOf(hero), order = chapterOrder(null, hero), left = openLeft(hero, p, open);
  // the campaign chapters still to clear to get past this one
  const chaptersTo = (id) => { const i = order.findIndex(c => c.id === id); return (i < 0 ? order : order.slice(0, i + 1)).filter(c => !p.cleared[c.id]).length; };
  const minutes = (earn) => {
    const { have, need } = earnProgress(p, earn), n = need - have, k = Object.keys(earn)[0];
    if (earn.built) return Infinity;   // (the story comes to it by itself)
    if (earn.top) return Infinity;   // (it comes with the top rank: the rank's own row)
    if (earn.chapter) return chaptersTo(earn.chapter) * CHAPTER;
    if (earn.won) return Math.max(1, chaptersTo(LAST_CHAPTER)) * CHAPTER;
    if (earn.ng) return p.won > 0 ? n * NG_TIER : Infinity;
    if (earn.light || earn.dark) return have * 2 >= need ? n / 2 : Infinity;   // (a lean is a choice, not an errand: named only once it's half made)
    if (earn.place){ const shut = earn.of.filter(id => !open(id)).length; return shut && p.won > 0 ? Infinity : n * MINS.medals + shut * CHAPTER; }
    if (earn.assignments){ const h = heldAssignment(hero); return n * MINS.assignments - (h ? h.steps.length - h.left : 0) * MINS.missions; }
    if (earn.raids && !raidsOpen()) return Infinity;
    if ((earn.waves || earn.squadWaves) && !survival) return Infinity;
    // more of these than are open: the campaign opens the rest, a chapter at a time (nothing more to come once it's beaten)
    if (left[k] != null && n > left[k]) return p.won > 0 ? Infinity : n * MINS[k] + (n - left[k]) * CHAPTER;
    return n * (MINS[k] || 10);
  };
  const likeJust = (k) => JUST[just] === k || (just === 'endless' && k === 'squadWaves');
  let best = null;
  const offer = (x) => { if (x.mins < Infinity && (!best || x.mins < best.mins)) best = x; };
  for (const [row, part] of earnableOf(hero)){
    if (partEarned(p, part.earn)) continue;
    const e = earnProgress(p, part.earn), k = Object.keys(part.earn)[0];
    offer({ mins: minutes(part.earn) * (likeJust(k) ? KEEP_ON : 1), kind: 'part', row, part, name: partName(hero, row, part), ask: askLine(part.earn, e.need - e.have, e.have, hero), have: e.have, need: e.need });
  }
  const up = rungOf(hero, p) + 1, R = ladder(hero)[up];
  if (R){
    const asks = rungNeeds(hero, p, up).filter(n => !n.ok);
    const of = (n) => n.what === 'xp' ? (n.need - n.have) / XP_A_MIN : CHAPTER * Math.max(1, n.what === 'trials' ? chaptersTo(TRIALS[TRIALS.length - 1]) : n.what === 'chapter' ? chaptersTo(n.id) : chaptersTo(LAST_CHAPTER));
    // (the longest ask sets the time: the others fill up on the way there)
    const long = asks.reduce((a, n) => !a || of(n) > of(a) ? n : a, null);
    if (long) offer({ mins: of(long), kind: 'rank', rank: up, look: lookOfRank(hero, R.id), name: R.nm, ask: asks.map(n => rankAsk(n, hero)).join(' · '), have: long.have || 0, need: long.need || 1 });
  } else {
    const { have, need } = crestToGo(hero, p);
    offer({ mins: (need - have) / XP_A_MIN, kind: 'crest', name: 'Crest ' + (crestLevel(hero, p) + 1), ask: rankAsk({ what: 'xp', have, need }, hero), have, need });
  }
  return best;
}
// one thing a rank asks, in words
export const rankAsk = (n, hero = G.hero) => n.what === 'xp' ? 'Earn ' + (n.need - n.have).toLocaleString('en-US') + ' more ' + track(hero).unit.toLowerCase().replace(/\bxp\b/, 'XP')
  : n.what === 'trials' ? 'Pass ' + (n.need - n.have) + (n.have ? ' more' : '') + ' trial' + (n.need - n.have === 1 ? '' : 's')
  : n.what === 'chapter' ? 'Clear ' + chapterName(n.id, hero) : 'Beat the campaign';

/* ---------- the next mission ---------- */
// The next one down the Missions page this hero hasn't won there, and round to the top again; then the shelves beside it: a
// side mission goes on to the next side mission first, a remix to the next remix. null: every open one is won (or `id` is a
// challenge or a raid, which go on in their own way: ui/menus.js)
export function nextMission(id, open, hero = G.hero){
  if (isArcadeId(id) || isRaidId(id)) return null;
  const p = profileOf(hero), h = heldAssignment(hero);
  // (a side mission that leads straight into another)
  const then = isSideId(id) && (SIDE_BY_ID[id] || {}).then;
  if (then && firstWin(SIDE_PREFIX + then, p, hero) && open(SIDE_PREFIX + then)) return SIDE_PREFIX + then;
  // (the assignment in hand goes on to its next one first: game/assignments.js)
  const step = h && h.steps.find(s => !s.done && s.id !== id && open(s.id));
  if (step) return step.id;
  const story = missionShelves(hero).flatMap(s => s.groups.flatMap(g => g.missions.map(m => m.id)));
  const sides = SIDE_QUESTS.map(q => SIDE_PREFIX + q.slug), remixes = remixesFor(hero);
  const lists = isSideId(id) ? [sides, story, remixes] : isRemixId(id) ? [remixes, story, sides] : [story, sides, remixes];
  for (const list of lists){
    const at = list.indexOf(id);
    const next = [...list.slice(at + 1), ...list.slice(0, at + 1)].find(x => x !== id && firstWin(x, p, hero) && open(x));
    if (next) return next;
  }
  return null;
}
