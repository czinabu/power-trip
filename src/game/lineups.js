// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LINE-UPS: which foes come, and in what company (data/lineups.js has the groups and who is met when).
//
//   dealGroup    a mission's group as it is sent: a plain one becomes a line-up, a story's first run swaps out whoever
//                hasn't been met yet, and a newcomer's first group is a simple one (game/mission.js queueGroup)
//   letIn        the same check for one foe set down by hand (a console's guard, a post's)
//   arrange      a wave's foes put in line-up order, the same foes as before (campaign waves, survival: game/flow.js)

import { G, shared } from '../state.js';
import { FOE_COST, LINEUPS, LINEUP, DEBUTS, STAND_IN } from '../data/lineups.js';
import { SNIPER_ROOM } from '../data/map-rules.js';
import { chapterOrder, storyHero } from '../data/campaign.js';

export const costOf = (g) => { let n = 0; for (const t in g) n += (FOE_COST[t] || 1) * g[t]; return n; };
// a plain group: grunts and blasters, both. (Blasters alone is a mission's own cast: clones on a drill, the purge)
export const plainGroup = (g) => !!(g.grunt && g.blaster) && Object.keys(g).length === 2;

const L = { deck: [], met: new Set(), key: '' };
// a mission begins (retry: the same fight again, whoever was met stays met)
export function resetLineups(retry){ if (retry) return; L.deck = []; L.met = new Set(); }

/* who this fight may send: null = anyone. first: on a story's first run, the chapter's newcomers let in so far */
function guestList(objective){
  if (G.chapter < 0 || G.ngPlus) return null;
  const D = DEBUTS[storyHero()];
  if (!D) return null;
  const order = chapterOrder(G.actTwo), here = order[G.chapter];
  if (!here) return null;
  const known = new Set(['grunt', 'blaster', 'acolyte']);
  for (let i = 0; i <= G.chapter; i++){
    const c = order[i]; if (c.id === D.all) return null;
    if (i < G.chapter) for (const t of D[c.id] || []) known.add(t);
  }
  const fresh = (D[here.id] || []).slice(0, Math.max(1, objective + 1));   // (the second newcomer waits for the second objective)
  return { known, fresh };
}
const knows = (Q, t) => !Q || Q.known.has(t) || Q.fresh.includes(t) || !STAND_IN[t];
export const letIn = (t, objective) => knows(guestList(objective), t) ? t : STAND_IN[t];

// a marksman only on a map with room for one (enemies/spawn.js swaps it for a blaster, and the line-up's point is lost)
const roomFor = (t) => t !== 'sniper' || shared.arenaBig || shared.arenaHalf * 2 >= SNIPER_ROOM.minArena;
function draw(base, Q){
  const fits = (u) => costOf(u.foes) <= base * LINEUP.over && Object.keys(u.foes).every(t => knows(Q, t) && roomFor(t));
  let k = L.deck.findIndex(fits);
  if (k < 0){   // a fresh shuffle once nothing left in the deck fits
    const d = LINEUPS.slice();
    for (let i = d.length - 1; i > 0; i--){ const j = (Math.random() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    L.deck = d; k = d.findIndex(fits);
  }
  return k < 0 ? null : L.deck.splice(k, 1)[0].foes;
}
/* o: { objective: its index · nth: which group of the climb this is (game/pacing.js; 0 or none: sent as written) } */
export function dealGroup(g, o){
  const Q = guestList(o.objective);
  let out = g;
  if (o.nth && plainGroup(g) && !(LINEUP.plainFirst && o.nth === 1)) out = draw(costOf(g), Q) || g;
  if (!Q) return out;
  const sure = {};
  for (const t in out){ const s = knows(Q, t) ? t : STAND_IN[t]; sure[s] = (sure[s] || 0) + out[t]; }
  // a newcomer's first group: itself and grunts, nobody else to watch
  const first = Q.fresh.find(t => sure[t] && !L.met.has(t));
  if (!first) return sure;
  L.met.add(first);
  let n = 0; for (const t in sure) n += sure[t];
  return n > 1 ? { [first]: 1, grunt: Math.min(2, n - 1) } : { [first]: 1 };
}

/* a wave's list in the order it arrives: line-ups found among its own foes, dealt out over the surges, so a shield comes
   with its rifle and an officer with his guns. Nobody is added or left out */
export function arrange(list, surges){
  const left = {}, units = [];
  for (const t of list) left[t] = (left[t] || 0) + 1;
  for (const u of LINEUPS.slice().sort(() => Math.random() - 0.5)){
    if (!Object.keys(u.foes).every(t => (left[t] || 0) >= u.foes[t])) continue;
    const one = [];
    for (const t in u.foes){ left[t] -= u.foes[t]; for (let i = 0; i < u.foes[t]; i++) one.push(t); }
    units.push(one);
  }
  const rest = [];
  for (const t in left) for (let i = 0; i < left[t]; i++) rest.push(t);
  for (let i = rest.length - 1; i > 0; i--){ const j = (Math.random() * (i + 1)) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
  // each unit goes to the emptiest surge, the later one on a tie (the wave climbs); the loose foes even them out
  const out = Array.from({ length: Math.max(1, surges) }, () => []);
  const small = () => { let b = out[out.length - 1]; for (const s of out) if (s.length < b.length) b = s; return b; };
  for (const u of units) small().push(...u);
  for (const t of rest) small().push(t);
  return out.filter(s => s.length).sort((a, b) => costOfList(a) - costOfList(b));   // lightest first: the wave ends on its hardest push
}
const costOfList = (l) => l.reduce((n, t) => n + (FOE_COST[t] || 1), 0);
