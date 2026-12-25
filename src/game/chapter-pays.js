// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT CLEARING A CHAPTER PAYS, for its briefing (game/campaign.js showCard): the rank XP and a rank it reaches, the powers
// and tools the run is handed at its close (data/store.js, data/trooper-progression.js: the same rows game/flow.js
// checkUnlocks grants), the bench parts and how many looks. Read fresh each time: nothing is stored.
//
// CO-OP: each screen's own hero, on the host's story (a chapter only the Jedi's story has teaches a guest at its `alt`:
// data/store.js formChapter).

import { G } from '../state.js';
import { JEDI_AUTO, JEDI_STORE, MANDO_AUTO, MANDO_STORE } from '../data/store.js';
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

const KIT = { jedi: () => [JEDI_AUTO, JEDI_STORE], mando: () => [MANDO_AUTO, MANDO_STORE], trooper: () => [TROOPER_AUTO, TROOPER_STORE] };
// 'FORCE JUMP II · HOLD' reads Force Jump II
const nice = (s) => String(s).split(' · ')[0].split(' ').map(w => /^[IVX]+$/.test(w) || /\d/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase().replace(/'[a-z](?=[a-z])/g, x => x.toUpperCase())).join(' ');

// c: the chapter as the run tells it (its id) · last: the campaign's last one, which pays for the campaign too
// { xp, first, rank: a rank's name or null, gives: [words], parts: [words], looks: how many }
export function chapterPays(c, last = false, hero = G.hero){
  const p = profileOf(hero), id = c.id, first = !p.cleared[id], gate = String(id).startsWith('gate-');
  let xp = WORTH[first ? (TRIALS.includes(id) ? 'trial' : 'chapter') : G.ngPlus > 0 ? 'ngChapter' : 'replay'];
  if (last && !gate) xp += WORTH[!p.won ? 'won' : G.ngPlus > 0 ? 'ngWon' : 'wonAgain'];
  // (what the run already holds isn't handed out again)
  const [auto, store] = (KIT[hero] || KIT.jedi)(), due = auto.filter(u => u.chapter === id && !u.promo && !u.has()), gives = due.filter(u => !u.fork).map(u => nice(u.name));
  // a pair to pick from reads as one: Saber Throw or Force Barrier, Juyo or Vaapad
  const forks = new Map(), pair = (k, nm) => forks.set(k, [...(forks.get(k) || []), nice(nm)]);
  for (const u of due) if (u.fork) pair('form', u.name);
  for (const s of store) if (s.chapter === id && (!s.avail || s.avail()) && !s.owned()) pair(s.fork || s.id, s.nm);
  for (const names of forks.values()) gives.push(names.join(' or '));
  const q = { ...p, xp: p.xp + xp, cleared: { ...p.cleared, [id]: 1 }, won: last && !gate ? (p.won || 0) + 1 : p.won,
    ng: last && !gate && G.ngPlus > 0 ? { ...p.ng, best: Math.max((p.ng || {}).best || 0, G.ngPlus) } : p.ng };
  const parts = earnableOf(hero).filter(([, x]) => !partEarned(p, x.earn) && partEarned(q, x.earn)).map(([row, x]) => partWords(hero, row, x));
  const looks = (CUSTOMIZE[hero] || []).reduce((n, row) => n + row.options.filter(o => (o.unlock === id || (last && !gate && o.unlock === 'won')) && !optionOpen(hero, row, o)).length, 0);
  const up = rungOf(hero, p) + 1, R = ladder(hero)[up] && rungNeeds(hero, q, up).every(n => n.ok) ? ladder(hero)[up] : null;
  return { xp, first, rank: R ? R.nm : null, gives, parts, looks: looks + (R && lookOfRank(hero, R.id) ? 1 : 0) };
}
