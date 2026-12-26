// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THIS RUN HAS PAID: the note the results screen reads (ui/payoff-ui.js). game/profile.js writes every payment in it as
// it is made (rank XP and what it was for, a rank reached, a part earned), and the campaign's end adds the looks and the
// modes it opened (game/summary.js). It pays nothing and is never saved: the profile already keeps all of it.
//
// One ledger per run and hero: a mission with its retries (what a failed try earned is kept, so it still counts), a survival
// run, an open zone, or one chapter of the campaign. payoffBegin() opens it where each of those starts.
//
// CO-OP: every screen settles its own win, so each player's ledger is their own.
//
// Leaf: nothing but the shared state, so game/profile.js can write in it while the modules load.

import { G } from '../state.js';

let L = null;
// `ranks`: the rungs reached (places on the hero's whole ladder: game/profile.js ladder) · `crest`: the crest's new level, or 0
const blank = (key) => ({ key, hero: G.hero, xp: new Map(), total: 0, ranks: [], crest: 0, parts: [], looks: [], opened: [], charge: null, place: null });

// a run begins. `keep`: the same run again (a retry, a co-op guest taking the host's place), so what it has paid stays
export function payoffBegin(key, keep = false){
  if (keep && L && L.key === key && L.hero === G.hero) return;
  L = blank(key);
}
// the run's ledger, if it is this hero's (the results screen's CHANGE panel can switch the hero: the ledger stays theirs)
export const payoff = () => L;
export const payoffEmpty = (l = L) => !l || !(l.total || l.ranks.length || l.crest || l.parts.length || l.looks.length || l.opened.length);

const mine = (hero) => L && L.hero === hero;
export function payXp(why, n, hero){
  if (!mine(hero)) return;
  const r = L.xp.get(why) || { n: 0, count: 0 };
  r.n += n; r.count++;
  L.xp.set(why, r); L.total += n;
}
export function payRank(hero, rung){ if (mine(hero) && !L.ranks.includes(rung)) L.ranks.push(rung); }
// how this win stands with the assignment in hand ({ id, step: which of its missions, met, done: [1, 1, 0], steps, finished })
// and with the place it was won in ({ place, was, now, need }: medals)
export function payCharge(hero, c){ if (mine(hero)) L.charge = c; }
export function payPlace(hero, x){ if (mine(hero)) L.place = x; }
export function payCrest(hero, level){ if (mine(hero)) L.crest = level; }
export function payPart(hero, row, id){ if (mine(hero)) L.parts.push({ row, id }); }
export function payLooks(hero, list){ if (mine(hero)) for (const { row, id } of list) if (!L.looks.some(x => x.row === row && x.id === id)) L.looks.push({ row, id }); }   // [{ row, id }]
export function payOpened(id){ if (L && !L.opened.includes(id)) L.opened.push(id); }   // a mode or tier: 'survival' · 'gate' · 'ng' · 'apprentice'
