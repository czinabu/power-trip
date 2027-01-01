// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LINE-UPS: which foes come, and in what company (data/lineups.js has the groups and who is met when).
//
//   dealGroup    a mission's group as it is sent: a plain one becomes a line-up, a story's first run swaps out whoever
//                hasn't been met yet, and a newcomer's first group is a simple one (game/mission.js queueGroup)
//   letIn        the same check for one foe set down by hand (a console's guard, a post's)
//   castGroup    foes set down as a group (a console's guards, a post's, a room's): first meetings and the lean, no line-up
//   leanList     a wave's or a patrol's list, leaned the same way
//   arrange      a wave's foes put in line-up order, the same foes as before (campaign waves, survival: game/flow.js)

import { G, enemies, shared } from '../state.js';
import { FOE_COST, LINEUPS, LINEUP, LEAN, DEBUTS, STAND_IN } from '../data/lineups.js';
import { SNIPER_ROOM } from '../data/map-rules.js';
import { chapterOrder, storyHero } from '../data/campaign.js';
import { players } from '../player/players.js';
import { foeLook } from '../enemies/look.js';

export const costOf = (g) => { let n = 0; for (const t in g) n += (FOE_COST[t] || 1) * g[t]; return n; };
// a plain group: grunts and blasters, both. (Blasters alone is a mission's own cast: clones on a drill, the purge)
export const plainGroup = (g) => !!(g.grunt && g.blaster) && Object.keys(g).length === 2;

const L = { deck: [], met: new Set(), of: null, owed: {} };
// a mission begins (retry: the same fight again, whoever was met stays met)
export function resetLineups(retry){ if (retry) return; L.deck = []; L.met = new Set(); L.owed = {}; }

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

/* ---------------- THE LEAN (data/lineups.js LEAN) ---------------- */
// which side of it this fight is on: 'guns', 'blades', or null (as written)
export function leanSide(){
  const of = (h) => Object.keys(LEAN).find(k => LEAN[k].heroes.includes(h)) || null;
  if (G.chapter >= 0 && of(storyHero())) return of(storyHero());
  const sides = new Set(players.filter(p => p.here).map(p => of(p.local ? G.hero : p.hero)));
  return sides.size === 1 ? [...sides][0] : null;
}
// n of a type are here: how many to trade, keeping count so that a share comes out even over a fight
function due(type, n, share){
  const was = L.owed[type] ?? 0.5, now = was + n * share, k = Math.min(n, Math.floor(now));
  L.owed[type] = now - k;
  return k;
}
const DUELLIST = { duelist: 1, acolyte: 1 };
const ownWay = () => !!(foeLook() || {}).way;   // (a side with group moves of its own: enemies/ways.js)
const duellistsIn = (g) => (g.duelist || 0) + (g.acolyte || 0);
const championUp = () => enemies.some(e => e.champion && !e.dead);
const nearHero = (p) => players.some(h => h.here && Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < LEAN.blades.duel.near);
const duellistsUp = () => enemies.filter(e => !e.dead && !e.converted && (e.ff || e.champion) && nearHero(e.group.position)).length + G.spawnQueue.filter(q => DUELLIST[q.type]).length;
// room for that many more duellists on the field
const duelRoom = () => (LEAN.blades.duel.most[G.diff] ?? LEAN.blades.duel.most.knight) - duellistsUp();
/* Q: the guest list · duels: false keeps new duellists out of it (an early wave, a quiet district) */
function lean(g, Q, duels = true){ return steel(leaned(g, Q, duels)); }
/* THE JEDI WITH A VIBROSWORD (game/first-blade.js) can't send a bolt home, so most of the guns still left come with a blade instead (data/lineups.js
   LEAN.blades.steel) */
function steel(g){
  const k = G.arm === 'vibro' && g.blaster ? due('steel', g.blaster, LEAN.blades.steel) : 0; if (!k) return g;
  const out = { ...g, blaster: g.blaster - k, grunt: (g.grunt || 0) + k }; if (!out.blaster) delete out.blaster; return out;
}
function leaned(g, Q, duels){
  const side = leanSide();
  if (!side || championUp()) return g;
  const S = LEAN[side], out = { ...g }, give = (t, n) => { out[t] = (out[t] || 0) + n; };
  for (const t in S.into){
    if (!g[t] || Object.keys(S.into[t]).some(x => !knows(Q, x))) continue;
    const k = due(t, g[t], S.share[t]);
    out[t] -= k; for (const x in S.into[t]) give(x, k * S.into[t][x]);
  }
  if (side === 'blades' && duels && g.grunt >= 2){   // (the grunts it was written with: one that stands in for a gun stays one)
    const D = S.duel, plain = ownWay(), k = Math.min(Math.floor(g.grunt / 2), due('pair', Math.floor(g.grunt / 2), D.pairs));
    for (let i = 0; i < k; i++){
      if (!knows(Q, plain ? 'lancer' : 'duelist') || (!plain && duelRoom() - duellistsIn(out) < 1)) break;
      out.grunt -= 2; give(plain ? 'lancer' : due('saber', 1, D.acolyte) ? 'acolyte' : 'duelist', 1);
    }
  }
  for (const t in out) if (!(out[t] > 0)) delete out[t];
  return out;
}
const tally = (list) => list.reduce((g, t) => { g[t] = (g[t] || 0) + 1; return g; }, {});
const spread = (g) => Object.keys(g).flatMap(t => Array(g[t]).fill(t));
// (a wave of a story's own level goes by who has been met, like a mission's groups; a list of one is somebody in particular)
export const leanList = (list, o = {}) => list.length < 2 ? list : spread(lean(tally(list), guestList(o.objective || 0), o.duels));
const meet = (g, Q) => { const sure = {}; for (const t in g){ const s = knows(Q, t) ? t : STAND_IN[t]; sure[s] = (sure[s] || 0) + g[t]; } return sure; };
export function castGroup(g, objective){ const Q = guestList(objective); return lean(meet(g, Q), Q); }

// a marksman only on a map with room for one (enemies/spawn.js swaps it for a blaster, and the line-up's point is lost)
const roomFor = (t) => t !== 'sniper' || shared.arenaBig || shared.arenaHalf * 2 >= SNIPER_ROOM.minArena;
function draw(base, Q, duels){
  const side = leanSide(), room = duels === false || ownWay() ? 0 : duelRoom();
  if (L.of !== side){ L.of = side; L.deck = []; }   // (a partner of the other kind joined, or left)
  const fits = (u) => costOf(u.foes) <= base * LINEUP.over && (!duellistsIn(u.foes) || duellistsIn(u.foes) <= room) && Object.keys(u.foes).every(t => knows(Q, t) && roomFor(t));
  let k = L.deck.findIndex(fits);
  if (k < 0){   // a fresh shuffle once nothing left in the deck fits
    const d = LINEUPS.filter(u => !side || u.not !== side).concat(side ? LEAN[side].lineups : []);
    for (let i = d.length - 1; i > 0; i--){ const j = (Math.random() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    L.deck = d; k = d.findIndex(fits);
  }
  return k < 0 ? null : L.deck.splice(k, 1)[0].foes;
}
/* o: { objective: its index · duel: it comes during a named duel (as written, but for who has been met) · duels: false adds no duellists ·
   nth: which group of the climb this is (game/pacing.js; 0 or none: sent as written) } */
export function dealGroup(g, o){
  const Q = guestList(o.objective);
  let out = o.nth && plainGroup(g) && !(LINEUP.plainFirst && o.nth === 1) && !(o.duel || championUp()) ? draw(costOf(g), Q, o.duels) : null;
  if (out) out = steel(out);
  if (!out) out = o.duel ? g : lean(Q ? meet(g, Q) : g, Q, o.duels);
  if (!Q) return out;
  const sure = meet(out, Q);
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
  const side = leanSide();
  for (const u of LINEUPS.concat(side ? LEAN[side].lineups : []).sort(() => Math.random() - 0.5)){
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
