// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ASSIGNMENTS as a hero holds them (data/assignments.js has the words and the rules): dealing the three on the table, taking
// one, putting it back. The record is the profile's own (game/profile.js `charge`, and noteAssignment, which counts a win):
//   n      how many this hero has finished          did   which, by id
//   deal   the three on the table: [{ id, steps: [three missions] }], kept until one is finished, so they don't shuffle
//   held   the one in hand: { id, steps, done: [1, 0, 0] }, or null
//
// Which missions are open is the Missions page's own call, so its missionOpen comes in as `open` (as in game/next-up.js).

import { G } from '../state.js';
import { ASSIGNMENTS, ASKS } from '../data/assignments.js';
import { MEDAL_BIT } from '../data/medals.js';
import { PLACES } from '../data/places.js';
import { missionShelves } from '../data/mission-groups.js';
import { missionById } from '../data/arcade.js';
import { SIDE_QUESTS, SIDE_PREFIX, isSideId } from '../data/side-quests.js';
import { chargeOf, keepCharge } from './profile.js';
import { profileOf } from './profile.js';

const OFFERS = 3, STEPS = 3;
export const assignmentById = (hero, id) => (ASSIGNMENTS[hero] || []).find(a => a.id === id) || null;

// every mission this hero could be sent on now (story and side; never a remix or a challenge)
const pool = (hero, open) => [...missionShelves(hero).flatMap(s => s.groups.flatMap(g => g.missions.map(m => m.id))), ...SIDE_QUESTS.map(q => SIDE_PREFIX + q.slug)].filter(open);
function fits(a, id){
  const of = a.of; if (!of) return true;
  if (of.side) return isSideId(id);
  if (of.place) return PLACES.find(p => p.id === of.place).missions.includes(id);
  const m = missionById(id);
  return !!m && (m.objectives || []).some(o => o.kind === of.has);
}
// a number that is the same every time for the same words
function roll(s){ let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
// three missions for it: the ones that still have the medal it asks after first, then the ones not won at all, then any
function stepsFor(a, hero, ids, seed){
  const p = profileOf(hero), bit = MEDAL_BIT[ASKS[a.ask].medal] || 0, m = (id) => ((p.medals || {})[id] || {}).m || 0;
  const rank = (id) => (bit && !(m(id) & bit) ? 0 : 1) + (m(id) ? 0.5 : 0) + roll(seed + a.id + id) * 0.9;
  return ids.filter(id => fits(a, id)).sort((x, y) => rank(x) - rank(y)).slice(0, STEPS);
}
function deal(hero, open, c){
  const ids = pool(hero, open), seed = hero + ':' + c.n + ':' + (c.shuffle || 0) + ':', out = [];
  const can = ASSIGNMENTS[hero].filter(a => a.id !== c.last && ids.filter(id => fits(a, id)).length >= STEPS);
  // the ones never finished first; never two with the same ask while there is a choice
  const list = can.map(a => ({ a, k: ((c.did || {})[a.id] || 0) + roll(seed + a.id) * 0.95 })).sort((x, y) => x.k - y.k).map(x => x.a);
  // (a new hero's first three are the written order's: an easy one leads)
  if (!c.n && !c.shuffle) list.sort((x, y) => ASSIGNMENTS[hero].indexOf(x) - ASSIGNMENTS[hero].indexOf(y));
  while (out.length < OFFERS && list.length){
    const i = Math.max(0, list.findIndex(a => !out.some(o => o.a.ask === a.ask)));
    const [a] = list.splice(i, 1); out.push({ a, steps: stepsFor(a, hero, ids, seed) });
  }
  return out.map(({ a, steps }) => ({ id: a.id, steps }));
}

// the one in hand: { a: its row of data/assignments.js, steps: [{ id, done }], left, next: the first still to win }, or null
export function heldAssignment(hero = G.hero){
  const h = chargeOf(hero).held, a = h && assignmentById(hero, h.id);
  if (!a) return null;
  const steps = h.steps.map((id, i) => ({ id, done: !!h.done[i] }));
  return { a, steps, left: steps.filter(s => !s.done).length, next: (steps.find(s => !s.done) || {}).id };
}
// the three on the table: [{ a, steps: [ids] }], or [] while too few missions are open
export function assignmentOffers(open, hero = G.hero){
  const c = chargeOf(hero), good = (d) => assignmentById(hero, d.id) && d.steps.length === STEPS && d.steps.every(open);
  if (!Array.isArray(c.deal) || !c.deal.length || c.dealt !== c.n || !c.deal.every(good) || (c.deal.length < OFFERS && deal(hero, open, c).length > c.deal.length)){
    c.deal = deal(hero, open, c); c.dealt = c.n; keepCharge();
  }
  return c.deal.map(d => ({ a: assignmentById(hero, d.id), steps: d.steps }));
}
export function takeAssignment(id, open, hero = G.hero){
  const c = chargeOf(hero), d = assignmentOffers(open, hero).find(o => o.a.id === id);
  if (!d || c.held) return false;
  c.held = { id, steps: [...d.steps], done: [0, 0, 0] }; keepCharge();
  return true;
}
// back on the table, with whatever was done of it forgotten: it costs nothing but that
export function dropAssignment(hero = G.hero){ const c = chargeOf(hero); c.held = null; keepCharge(); }
export function shuffleAssignments(hero = G.hero){ const c = chargeOf(hero); c.shuffle = (c.shuffle || 0) + 1; c.deal = null; keepCharge(); }
export const assignmentsDone = (hero = G.hero) => chargeOf(hero).n;
