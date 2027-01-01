// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT CLEARING A CHAPTER PAYS, for its briefing (game/campaign.js showCard): the rank XP and a rank it reaches, the powers
// and tools the run is handed at its close (data/store.js, data/trooper-progression.js: the same rows game/flow.js
// checkUnlocks grants), the bench parts and how many looks. Read fresh each time: nothing is stored.
//
// CO-OP: each screen's own hero, on the host's story (a chapter only the Jedi's story has teaches a guest at its `alt`:
// data/store.js formChapter).

import { G, asSix } from '../state.js';
import { JEDI_AUTO, JEDI_STORE, MANDO_AUTO, MANDO_STORE, SIX_STORE } from '../data/store.js';
import { wentDark, sithStore } from '../data/force-sides.js';
import { closesFor } from '../data/campaign-six.js';
import { knightCloses } from '../data/knight-road.js';
import { storyHero } from '../data/campaign.js';
import { TROOPER_AUTO, TROOPER_STORE } from '../data/trooper-progression.js';
import { CUSTOMIZE } from '../data/customize.js';
import { TRIALS } from '../data/profile.js';
import { WORTH } from '../data/payoff.js';
import { partEarned } from '../data/saber-parts.js';
import { earnableOf } from '../data/hero-benches.js';
import { optionOpen } from './wardrobe.js';
import { profileOf, ladder, rungOf, rungNeeds } from './profile.js';
import { partWords } from './next-up.js';
import { lookOfRank } from '../data/rank-looks.js';
import { shownPower } from './not-yet.js';
import { REWARD_WORDS, NOT_YET_WORDS, orWords } from '../data/reward-words.js';

const KIT = { jedi: () => [JEDI_AUTO, JEDI_STORE], mando: () => [MANDO_AUTO, MANDO_STORE], trooper: () => [TROOPER_AUTO, TROOPER_STORE] };
// 'FORCE JUMP II · HOLD' reads Force Jump II
const nice = (s) => String(s).split(' · ')[0].split(' ').map(w => /^[IVX]+$/.test(w) || /\d/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase().replace(/'[a-z](?=[a-z])/g, x => x.toUpperCase())).join(' ');

// one thing handed over, or the two halves of a pair: [[key, name], …]
function row(list){
  const kept = ([key]) => shownPower(key) ? null : NOT_YET_WORDS[key];   // (what the Mando's story still keeps goes by another name)
  const [a, b] = list.map(x => kept(x) ? kept(x).slice(1) : REWARD_WORDS[x[0]] || ['spark', '']);
  return { nm: list.map(x => kept(x) ? kept(x)[0] : x[1]).join(' or '), ico: a[0], say: b ? orWords(a[1], b[1]) : a[1] };
}

// c: the chapter as the run tells it (its id) · last: the campaign's last one, which pays for the campaign too
// { xp, first, rank: a rank's name or null, gives: [names], rows: the same with an icon and a plain line each [{ nm, ico, say }], parts: [words], looks: how many }
export function chapterPays(c, last = false, hero = G.hero){
  const p = profileOf(hero), id = c.id, first = !p.cleared[id], gate = String(id).startsWith('gate-');
  let xp = WORTH[first ? (TRIALS.includes(id) ? 'trial' : 'chapter') : G.ngPlus > 0 ? 'ngChapter' : 'replay'];
  if (last && !gate) xp += WORTH[!p.won ? 'won' : G.ngPlus > 0 ? 'ngWon' : 'wonAgain'];
  // (what the run already holds isn't handed out again)
  const six = storyHero() === 'six' && hero === 'jedi', dark = wentDark(), at = (u) => (six ? closesFor(u.chapter) : dark ? knightCloses(u.chapter) : u.chapter) === id;
  const [auto, store] = six || dark ? [JEDI_AUTO, sithStore(asSix()) ? SIX_STORE : JEDI_STORE] : (KIT[hero] || KIT.jedi)(), due = auto.filter(u => at(u) && !u.promo && !u.has()), rows = due.filter(u => !u.fork).map(u => row([[u.key, nice(u.name)]]));
  // a pair to pick from reads as one: Saber Throw or Force Barrier, Juyo or Vaapad
  const forks = new Map(), pair = (k, key, nm) => forks.set(k, [...(forks.get(k) || []), [key, nice(nm)]]);
  for (const u of due) if (u.fork) pair('form', u.key, u.name);
  for (const s of store) if (at(s) && (!s.avail || s.avail()) && !s.owned()) pair(s.fork || s.id, s.id, s.nm);
  for (const both of forks.values()) rows.push(row(both));
  const q = { ...p, xp: p.xp + xp, cleared: { ...p.cleared, [id]: 1 }, won: last && !gate ? (p.won || 0) + 1 : p.won,
    ng: last && !gate && G.ngPlus > 0 ? { ...p.ng, best: Math.max((p.ng || {}).best || 0, G.ngPlus) } : p.ng };
  const parts = earnableOf(hero).filter(([, x]) => !partEarned(p, x.earn) && partEarned(q, x.earn)).map(([row, x]) => partWords(hero, row, x));
  const looks = (CUSTOMIZE[hero] || []).reduce((n, row) => n + row.options.filter(o => (o.unlock === id || (last && !gate && o.unlock === 'won')) && !optionOpen(hero, row, o)).length, 0);
  const up = rungOf(hero, p) + 1, R = ladder(hero)[up] && rungNeeds(hero, q, up).every(n => n.ok) ? ladder(hero)[up] : null;
  return { xp, first, rank: R ? R.nm : null, gives: rows.map(r => r.nm), rows, parts, looks: looks + (R && lookOfRank(hero, R.id) ? 1 : 0) };
}
