// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAR (data/marrow.js has the worlds and every word): eight worlds to take away from the Empire without it noticing, and the one person who has.
//
//   ONE WAR      what is done on a world of the war is the save's, not one hero's (game/profile.js warRecord): free it with any hero and it is free
//                for all of them. PLAY IT AGAIN gives one hero that world as it was, and leaves the war alone.
//   HER FILE     freeing a world puts a page in it: which world, and how you won (HABITS), worked out from the patrols you met since the last one.
//   ONE CHANGE   every world that is still held and that nobody has started on is then set up for that, until the next page. A world already begun
//                keeps what it had. She never answers the same habit twice running.
//   HER VISITS   the next time you leave that world she comes to look at it (game/marrow.js).
//
// Only patrols change (ordersFor: game/zone-fights.js, game/kheldar-watch.js, game/posts.js). What a job sends is as it was written, and nothing here touches
// a hero's powers, weapons or health. CO-OP: the host's war is the one being played, and a guest who sees a world freed has it freed in their own too.

import { G, recordOf } from '../state.js';
import { WAR, WAR_BY, HABITS, LIKELY, COUNT, HANDS } from '../data/marrow.js';
import { NEED } from '../data/remainder.js';
import { warRecord, saveWar, isAgain, visitOrders } from './profile.js';
import { zoneOpen } from './zone-gate.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { WATCHED } from './war-watch.js';

export const WAR_TUNE = {
  far: 11,            // m: a man brought down from further than this never saw who it was
  up: 2.2,            // m over his head, or off the ground, is from above
  hush: 2.5,          // s from the first blow on a man who had seen nobody to his last: that long and it is still a quiet one
  worth: { near: 1, far: 1, power: 1.5, above: 1.8, quiet: 1.7, away: 0.8 },   // (what a hero does all day counts for less than what they had to choose to do)
};

/* ---------- which worlds ---------- */
export const inWar = (zid) => !!WAR_BY[zid];
export const isFree = (zid) => { const W = WAR_BY[zid], z = W && warRecord().zones[zid]; return !!(z && z.quests[W.end]); };
const begun = (zid) => { const z = warRecord().zones[zid]; return !!z && Object.keys(z.quests).length > 0; };
export const freeWorlds = () => WAR.filter(w => isFree(w.id)).map(w => w.id);
export const warOpen = (hero = G.hero) => freeWorlds().length > 0 || WAR.some(w => zoneOpen(w.id, hero));
/* how it ended: 'burn' or 'carry', or null while it goes on (game/remainder.js). Whoever saw it end has it end in their own war too, if theirs had come that far */
export const warEnd = () => (warRecord().end || {}).how || null;
export function warEnds(how, hero = G.hero){ if (freeWorlds().length < NEED) return false; warRecord().end = { how, by: recordOf(hero) }; saveWar(); return true; }
export const herShip = () => !!warEnd() || freeWorlds().length >= NEED;   // (there is a way aboard)
export const warFile = () => warRecord().file;
export const pageOf = (zid) => warFile().find(p => p.w === zid) || null;
/* where she was last seen: the last world she wrote about */
export const herWorld = () => { const f = warFile(); return f.length ? f[f.length - 1].w : null; };

/* ---------- how you win ---------- */
// a foe of the zone's own is beaten (enemies/damage.js, once a kill, a hero's own): one mark in the column it belongs in
export function warBlow(e, how){
  if (!G.zone || !inWar(G.zone) || isFree(G.zone) || G.coopGuest || e.converted) return;
  const g = e.group.position, p = how.at || playerPos();
  mark(e.hushT > 0 && G.gt - e.hushT < WAR_TUNE.hush ? 'quiet'
    : p.y - g.y > WAR_TUNE.up || p.y - groundAt(p.x, p.z, p.y + 0.5) > WAR_TUNE.up ? 'above'
    : how.power ? 'power' : Math.hypot(p.x - g.x, p.z - g.z) > WAR_TUNE.far ? 'far' : 'near');
}
// a man who had seen nobody is hit: how long he lasts after it says whether anybody heard
export function warFirst(e){ if (G.zone && e.hushT === undefined) e.hushT = G.gt; }
// a patrol nobody stopped for (game/zone-fights.js)
export const warPassed = () => { if (inWar(G.zone) && !isFree(G.zone) && !G.coopGuest) mark('away'); };
function mark(h){ const t = warRecord().tally; t[h] = (t[h] || 0) + 1; }
function habit(hero){
  const R = warRecord(), last = R.file.length ? R.file[R.file.length - 1].h : null, T = R.tally;
  const best = Object.keys(HABITS).filter(h => h !== last && T[h] > 0).sort((a, b) => T[b] * WAR_TUNE.worth[b] - T[a] * WAR_TUNE.worth[a])[0];
  return best || (LIKELY[hero] || LIKELY.jedi).find(h => h !== last);
}

/* ---------- a world is free ---------- */
const freed = (zid, hero) => {
  const R = warRecord(); if (pageOf(zid)) return;
  const by = recordOf(hero), h = habit(by);
  R.file.push({ w: zid, h, by }); R.tally = {};
  for (const w of WAR) if (!isFree(w.id) && !begun(w.id)) R.orders[w.id] = h;
  delete R.orders[zid];
};
Object.assign(WATCHED, { freed, kill: warBlow, first: warFirst });

/* ---------- her change ---------- */
/* what is in force on a world: a key of HABITS, or null. On a world being played again there is none: that is how it was */
export function ordersOn(zid, hero = G.hero){ const v = visitOrders(zid); if (v) return HABITS[v.h] ? v.h : null; if (!inWar(zid) || isFree(zid) || isAgain(zid, hero) || warEnd()) return null; const h = warRecord().orders[zid]; return HABITS[h] ? h : null; }
const CLOSE = { grunt: 1, phalanx: 1, lancer: 1, duelist: 1, brute: 1, acolyte: 1, bomber: 1 };
const men = (f) => (l) => l.some(t => (ENEMY_TYPES[t] || {}).beast) ? l : f(l);   // (nobody gives a hound a rifle)
/* what each does to a patrol. list: who walks in it · more: men, over what it had · apart: m between them · first, rest: how long till they come, and
   between them · eyes: how quickly a man on a beat notices you [with your feet on the ground, off it] */
const DOES = {
  near:  { list: men(l => l.map(t => CLOSE[t] ? 'blaster' : t)) },
  far:   { list: men(l => l.map((t, i) => i < Math.min(2, Math.ceil(l.length / 2)) ? 'phalanx' : t === 'blaster' || t === 'sniper' ? (i % 2 ? 'grunt' : t) : t)) },
  power: { apart: 5.5 },
  above: { list: men(l => l.includes('sniper') ? l : [...l.slice(0, -1), 'sniper']), first: 1.5, rest: 1.4, eyes: [0.65, 1.7] },
  quiet: { more: 1, first: 1.3, rest: 1.9 },
  away:  { more: -1, first: 0.45, rest: 0.6 },
};
const NONE = {};
/* for whoever sends the men (the host, or a hero alone), on the zone in play */
export const ordersFor = () => { const h = G.zone && !G.coopGuest ? ordersOn(G.zone) : null; return h ? DOES[h] : NONE; };
// a list of men as she would have it: one more or one fewer, and who they are
export function under(list, O = ordersFor()){
  let l = list.slice();
  if (O.more > 0) l.push(l[0]); else if (O.more < 0 && l.length > 1) l.pop();
  return O.list ? O.list(l) : l;
}
// riders come in bands of roles, not types (data/raiders.js): the same thought in their terms
export function underRiders(band, h = ordersOn(G.zone)){
  const l = band.slice();
  if (h === 'near') return l.map(r => r === 'ram' ? 'gun' : r);
  if (h === 'far') return l.map((r, i) => i === 0 && r === 'gun' ? 'ram' : r);
  if (h === 'quiet') return l.includes('skiff') ? l : [...l, 'gun'];
  if (h === 'away') return l.length > 1 ? l.slice(0, -1) : l;
  return l;
}

/* ---------- her visit, still to come ---------- */
export const visitDue = (zid) => { const p = pageOf(zid); return !!(p && !p.seen && isFree(zid) && !isAgain(zid) && !warEnd()); };
export function visited(zid){ const p = pageOf(zid); if (p && !p.seen){ p.seen = 1; saveWar(); } }
/* what she says at the end of it: { note, order } if she could tell how, and how many that makes. n: counted as it was then */
export function herWords(zid){
  const f = warFile(), i = f.findIndex(p => p.w === zid), p = f[i]; if (!p) return null;
  const H = p.h && HABITS[p.h], other = i > 0 && f[i - 1].by !== p.by && !f.slice(1, i).some((q, k) => q.by !== f[k].by);
  return { note: H ? H.note : null, order: H && freeWorlds().length < WAR.length ? H.order : null, count: COUNT[i] + (other ? ' ' + HANDS : '') };
}
