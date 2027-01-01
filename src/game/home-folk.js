// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO IS HOME (data/home-folk.js has the people, their places and their words). Which stage of each place's story holds is worked
// out here from the hero's own record of the campaign (game/keepsakes.js p.tales: what was played and what was chosen), so
// nothing new is saved, a save from before this has everybody it earned, and NEW GAME sends nobody away.
//
//   homeCard(hero)      a stage's number for each place, in order (-1: nothing there yet), and cleanHome(c) for one off the wire.
//                       CO-OP: the party stands in the HOST's hub, so this goes with the rest of it (game/hub-growth.js), and a
//                       guest who plays another story sees the host's people
//   homeIn(hub, wing, st)   what to build in a wing: [{ id, i, n, ...the place as that stage has it }] (world/arenas/tython-folk.js)
//   homeHas(hub, st, 'ilsa:teach')   is somebody there (and that stage of theirs, if it is named): for data/temple-folk.js
//   homeNews · homeSpot     the questline's step to a place, and the place as a station of its own to walk to (game/hub-quests.js)

import { G, recordOf } from '../state.js';
import { PLACES } from '../data/home-folk.js';
import { storyChoices } from './choices.js';
import { taleOf } from './keepsakes.js';
import { profileOf } from './profile.js';
import { runPos, orderOf } from './saved-runs.js';

export const HOMES = { temple: 'jedi', covert: 'mando', kamino: 'trooper', academy: 'six' };   // (by whose record it is: state.js recordOf)
const hubOfHero = (hero) => Object.keys(HOMES).find(h => HOMES[h] === recordOf(hero));

/* ---------- the story so far ---------- */
// (the Sith's chapters are also on the profile: one cleared before the tales were kept apart from the Jedi's is only there)
function sixTale(){ const T = taleOf('six'); return { ...T, did: { ...profileOf('six').cleared, ...T.did } }; }
// { did: { chapter: times }, picks: { choice: answer }, behind: the chapters behind the run in progress, or null }
function storyOf(hero){
  hero = recordOf(hero);
  const T = hero === 'six' ? sixTale() : taleOf(hero), picks = { ...T.picks }, R = G.resumeRun, run = R && (hero === 'six' ? R.tale === 'six' : R.hero === hero && (!R.tale || R.tale === hero)) ? R : null;
  for (const c of storyChoices(hero)) picks[c.id] = T.picks[c.id] || c.default;
  // (an ARC or a commando from before the story asked: the pair of powers they took says which)
  if (hero === 'trooper' && !picks.corps){ const took = Object.values(profileOf(hero).forks || {}); picks.corps = took.includes('commando') ? 'commando' : 'arc'; }
  picks.actTwo = (run && run.actTwo) || 'lothal';   // (which of a pair came first, for whoever talks about the second)
  if (!run) return { did: T.did, picks, behind: null };
  const list = orderOf(run, hero), pos = runPos(run, hero) + (run.closed ? 1 : 0);
  return { did: T.did, picks, behind: new Set(list.slice(0, pos).map(c => c.id)) };
}
const fits = (s, S) => !s.if || Object.keys(s.if).every(k => S.picks[k] === s.if[k]);
// somebody taken in chapter a and brought home in b: gone until b is played as well, and gone again in a campaign played over
function away([a, b], S){
  const B = [].concat(b), na = S.did[a] || 0, nb = B.reduce((n, id) => n + (S.did[id] || 0), 0);   // (b: one chapter, or the one on each road)
  return na > 0 && (!nb || na > nb && !!S.behind && S.behind.has(a) && !B.some(id => S.behind.has(id)));
}
function stageOf(P, S){
  let n = -1;
  P.stages.forEach((s, i) => { if (!s.win && [].concat(s.after || []).every(id => S.did[id]) && !(s.until && S.did[s.until]) && fits(s, S)) n = i; });
  P.stages.forEach((s, i) => { if (s.win && away(s.win, S) && fits(s, S)) n = i; });
  return n;
}

/* ---------- the card ---------- */
export function homeCard(hero){ const S = storyOf(hero); return (PLACES[hubOfHero(hero)] || []).map(P => stageOf(P, S)); }
export const cleanHome = (c) => Array.isArray(c) ? c.slice(0, 16).map(n => Math.max(-1, Math.min(63, n | 0))) : [];
// (a card from another version of the game may name a stage this one hasn't got: nobody is there, then)
const placeAt = (hub, i, card) => { const P = PLACES[hub][i], n = card && card[i] != null ? card[i] : -1, s = P.stages[n]; return s ? { ...P, ...s, id: P.id, stage: s.id || '', i, n } : null; };
const placesOf = (hub, card) => (PLACES[hub] || []).map((_, i) => placeAt(hub, i, card)).filter(Boolean);
export const homeIn = (hub, wing, st) => placesOf(hub, st && st.home).filter(P => P.wing === wing);
export function homeHas(hub, st, what){
  const [id, stage] = what.split(':'), P = placesOf(hub, st && st.home).find(P => P.id === id);
  return !!P && !P.gone && (!stage || P.stage === stage);
}
// is this hero's own guide the one who is missing (game/hub-welcome.js)
export const homeGone = (hub, id) => HOMES[hub] === recordOf() && placesOf(hub, homeCard(G.hero)).some(P => P.id === id && P.gone);

/* ---------- the questline: a step for what has changed ---------- */
const nkey = (P) => 'p:' + P.id + ':' + P.n;
// a hero who had come this far before any of this was here: one word about them all, not a dozen
export function primeHome(told, hub){
  if (told.home) return false;
  told.home = 1; let many = null;
  for (const P of placesOf(hub, homeCard(HOMES[hub]))) if (P.news){ told[nkey(P)] = 1; if (!many || !P.gone) many = P.id; }
  if (many) told.homeMany = many;
  return true;
}
const MANY = {
  academy: ['See who is here', 'There are more of us than there were. Walk through the house, and let them see you.'],
  temple: ['See who has come home', 'The temple is fuller than it was. The people you brought back have found places of their own. Walk round, and say hello.'],
  covert: ['See who has come home', 'The covert is louder than it was. Those you brought back have places here now. Walk among them.'],
  kamino: ['See who has come home', 'Place is filling up, brother. Everyone you brought back has found a corner. Go and say hello.'],
};
// the next thing to tell, marked told in `told`, or null
export function homeNews(told, hub){
  const all = placesOf(hub, homeCard(HOMES[hub]));
  if (told.homeMany){ const P = all.find(P => P.id === told.homeMany); delete told.homeMany; if (P) return { id: 'p:' + P.id, wing: P.wing, station: 'home:' + P.id, task: MANY[hub][0], say: MANY[hub][1] }; }
  for (const P of all){
    if (!P.news || told[nkey(P)]) continue;
    told[nkey(P)] = 1; return { id: nkey(P), wing: P.wing, station: 'home:' + P.id, task: P.news.task, say: P.news.say };
  }
  return null;
}
// still so? (somebody it sent you to may have been taken since)
export function homeNewsStands(id){
  if (!/^p:/.test(id)) return true;
  const [, who, n] = id.split(':'), hub = hubOfHero(G.hero), P = placesOf(hub, homeCard(G.hero)).find(P => P.id === who);
  return !!P && (n == null || P.n === +n);
}
// a place as a station: somewhere for the beacon to stand (hub-quests.js, hub-welcome.js)
export function homeSpot(hub, wing, id){
  if (!/^home:/.test(id) || HOMES[hub] !== recordOf()) return null;
  const P = placesOf(hub, homeCard(G.hero)).find(P => 'home:' + P.id === id && P.wing === wing); if (!P) return null;
  const dx = P.face[0] - P.at[0], dz = P.face[1] - P.at[1], d = Math.hypot(dx, dz) || 1, r = P.r || 3.2, out = r > 4 ? 2.8 : 1.5;   // (out past a cell's own ring)
  return { id, act: 'home', name: P.look || P.name || P.who || '', x: P.at[0] + dx / d * out, z: P.at[1] + dz / d * out, r };
}
