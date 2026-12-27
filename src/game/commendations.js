// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT EACH PLAYER DID IN A SHARED RUN, and the thanks for it (the deeds and their words: data/commendations.js; the screen:
// ui/commendations-ui.js).
//
//   · Each browser counts its own hero's deeds as the run goes (watchRun every frame for what the run's numbers already have,
//     deed() where something happens). What only somebody else's browser can see goes to its owner with credit(): who got a
//     fallen hero up is known where they lie, whose blow made a team strike where the foes are run.
//   · A run is a payoff ledger (game/payoff.js): a mission with its retries, a Survival run, one chapter of the campaign.
//   · As it ends here (closeRun) this browser sends everyone its numbers, and gives out the lines once everybody's are in, or
//     after COMMEND.wait. Every screen has the same numbers, so every screen gives out the same lines. When somebody's come
//     in later still (a slow link, their own cutscene) the lines are given out again with theirs among them, so the screens end
//     up the same whatever order the numbers came in. A line somebody has been thanked for stays as it is.
//   · A THANKS goes to everyone, and shows on the line it is for. The one it is for keeps it on their hero (p.thanks).
//
// Leaf: the shared state, the ledger and the connection, so the fight's modules can count deeds while they load.

import { shownName } from '../data/named-looks.js';
import { G } from '../state.js';
import { DEEDS, STOOD, COMMEND, deedOf } from '../data/commendations.js';
import { payoff } from './payoff.js';
import { pathDeed } from './jedi-path.js';
import { net, on, send, connected } from '../net/session.js';
import { nameOf, savedName, cleanName } from '../net/names.js';

const HEROES = ['jedi', 'mando', 'trooper'], SEATS = [0, 1, 2, 3];
const me = () => net.slot;
const nameHere = (slot) => slot === me() ? (savedName() || nameOf(slot)).toUpperCase() : nameOf(slot);   // (a browser doesn't hear its own hello)
const whole = (n, most = 9999) => Math.max(0, Math.min(most, Math.round(Number(n) || 0)));

/* ---------------- THE COUNT ---------------- */
const heard = new Map();   // seat → the numbers it sent before the run ended here, and when
const blank = (run) => ({ run, n: {}, up: [0, 0, 0, 0], boss: '', with: new Map(), last: null, stats: null });
let T = blank(null);
function tally(){ const run = payoff(); if (T.run !== run){ T = blank(run); heard.clear(); } return T; }   // (what was heard before a run began is of an older one)

export const tallyNow = () => T;   // (tests)
export function deed(id, n = 1){ if (!connected()) return; const t = tally(); t.n[id] = (t.n[id] || 0) + n; }
// `who`: the seat it is owed to. whom: the seat they got up, or the name of who they beat
export function credit(who, id, whom = null){
  if (!connected() || !SEATS.includes(who)) return;
  if (who !== me()){ send({ t: 'cred', to: who, k: id, b: typeof whom === 'string' ? whom : undefined }); return; }   // (a revive's `whom` is whoever sends it)
  deed(id);
  if (id === 'up' && SEATS.includes(whom)) T.up[whom]++;
  if (id === 'boss' && whom) T.boss = properName(shownName(whom));
}
on('cred', (m) => {
  if (m.to !== me() || !['up', 'squad', 'boss', 'strikes'].includes(m.k) || G.mode === 'menu') return;
  if (m.k === 'up' || m.k === 'squad') pathDeed('raised');
  credit(me(), m.k, m.k === 'up' ? m.from || 0 : typeof m.b === 'string' ? m.b : null);
});
// THE MARSHAL → the Marshal
const properName = (s) => cleanLong(s).toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (x, a, b) => a + b.toUpperCase()).replace(/^The /, 'the ').replace(/ (Of|The|And) /g, (x) => x.toLowerCase());
const cleanLong = (s) => String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _'.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 32);

/* every frame of a run (main.js). mates: the seats in this fight with you now · holding: you are standing where the
   objective is being held. The run's own numbers (G.stats) start over with a retry, so what counts is what they go up by */
const FROM_STATS = { guard: ['parries', 'deflects'], finish: ['takedowns', 'finishers'], kills: ['kills'], hurt: ['dmgTaken'] };
export function watchRun(dt, mates, holding){
  if (!connected() || G.mode !== 'play' || !payoff()) return;
  const t = tally();
  for (const s of mates) t.with.set(s, (t.with.get(s) || 0) + dt);
  if (holding) deed('held', dt);
  count(t);
}
function count(t){
  const st = G.stats; if (!st) return;
  const now = {};
  for (const id in FROM_STATS){
    now[id] = FROM_STATS[id].reduce((a, k) => a + (st[k] || 0), 0);
    if (t.stats === st && now[id] > t.last[id]) t.n[id] = (t.n[id] || 0) + now[id] - t.last[id];
  }
  t.stats = st; t.last = now;
  if (G.streak > (t.n.streak || 0)) t.n.streak = G.streak;
}

/* ---------------- THE RUN ENDS ---------------- */
// { run, key, me: this player's seat in it, rows: [{ slot, name, hero, v, up, boss, k: the deed, n, by: seat → name, gone }], given, thanked: Set, crew }
let sheet = null;
const watchers = [];
export const onSheet = (fn) => { watchers.push(fn); };
const tell = () => { for (const fn of watchers) fn(sheet); };
export const lastSheet = () => sheet;
// the lines of the run whose results are up (none for a run played alone)
export const sheetNow = () => sheet && sheet.given && sheet.run === payoff() && sheet.rows.length > 1 ? sheet : null;
// ...and of the campaign chapter behind you, for its upgrade page (a guest's comes up once the next chapter has begun)
export const chapterSheet = () => sheet && sheet.given && /^ch:/.test(sheet.key) && sheet.rows.length > 1 ? sheet : null;

export function closeRun(){
  const run = payoff();
  if (!run || (sheet && sheet.run === run)) return;
  const t = tally(), crew = [...t.with].filter(([, s]) => s >= COMMEND.together).map(([s]) => s);
  count(t);
  sheet = null;
  if (!crew.length || !connected()) return;
  const v = {}; for (const d of DEEDS){ const n = whole(t.n[d.id]); if (n) v[d.id] = n; }
  const mine = { hero: G.hero, v, up: t.up.slice(), boss: t.boss };
  send({ t: 'deeds', key: run.key, ...mine });
  const mySheet = sheet = { run, key: run.key, me: me(), at: performance.now(), rows: [rowOf(me(), nameHere(me()), mine)], given: false, thanked: new Set(), crew };
  for (const [slot, m] of heard){ if (m.key === run.key && performance.now() - m.at < COMMEND.fresh) add(slot, m); }
  heard.clear();
  setTimeout(() => { if (sheet === mySheet) give(); }, COMMEND.wait);
  if (allIn()) give();
}
const rowOf = (slot, name, m) => ({ slot, name, hero: m.hero, v: m.v, up: m.up, boss: m.boss, k: null, n: 0, by: new Map(), gone: false });
const allIn = () => sheet.crew.every(s => sheet.rows.some(r => r.slot === s));   // (whoever has left is out of the crew: left)
function add(slot, m){ if (!sheet.rows.some(r => r.slot === slot)) sheet.rows.push(rowOf(slot, m.name, m)); }

on('deeds', (m) => {
  const from = m.from || 0;
  if (from === me() || !SEATS.includes(from) || typeof m.key !== 'string' || !HEROES.includes(m.hero)) return;
  const v = {}; for (const d of DEEDS){ const n = whole(m.v && m.v[d.id]); if (n) v[d.id] = n; }
  const told = { key: m.key, name: nameOf(from), hero: m.hero, v, up: SEATS.map(i => whole(Array.isArray(m.up) ? m.up[i] : 0, 99)), boss: cleanLong(m.boss), at: performance.now() };
  const now = payoff(), again = sheet && now && now !== sheet.run && now.key === m.key;   // (the same thing played over: theirs is of the run you are in)
  if (!sheet || again || sheet.key !== m.key || performance.now() - sheet.at > COMMEND.fresh || sheet.rows.some(r => r.slot === from)){ heard.set(from, told); return; }
  add(from, told);
  if (sheet.given || allIn()) give();
});

/* who gets which line: every player's every deed is weighed, and the heaviest is given out first, each deed and each player
   once. (Ties go by the table's order, then by seat, so that every screen agrees.) Given out afresh when one more comes in */
function give(){
  for (const r of sheet.rows) if (!r.by.size){ r.k = null; r.n = 0; }
  const rows = sheet.rows.sort((a, b) => a.slot - b.slot), left = rows.filter(r => !r.k), taken = new Set(rows.map(r => r.k));
  const all = left.flatMap(r => DEEDS.filter(d => !taken.has(d.id) && (r.v[d.id] || 0) >= d.from).map(d => {
    const n = r.v[d.id], first = rows.every(o => o === r || (o.v[d.id] || 0) < n);
    return { r, d, w: d.w * Math.min(COMMEND.most, n / d.good) * (first ? COMMEND.lead : 1) };
  }));
  all.sort((a, b) => b.w - a.w || DEEDS.indexOf(a.d) - DEEDS.indexOf(b.d) || a.r.slot - b.r.slot);
  for (const { r, d } of all) if (!r.k && !taken.has(d.id)){ r.k = d.id; r.n = r.v[d.id]; taken.add(d.id); }
  for (const r of left) if (!r.k) r.k = STOOD.id;
  sheet.given = true;
  tell();
}
// a line in words, as the player in seat `eye` reads it: what somebody did for you says so
export function sayRow(r, eye = sheet ? sheet.me : me()){
  const d = deedOf(r.k);
  if (d.id === 'boss') return d.say(r.n, r.boss);
  if (d === STOOD) return d.say(0, r.slot === eye ? '' : 'you');
  if (d.id !== 'up') return d.say(r.n);
  if (r.slot !== eye && r.up[eye]) return d.say(r.up[eye], 'you');
  const one = SEATS.filter(s => r.up[s]);
  return d.say(r.n, one.length === 1 ? (sheet && sheet.rows.find(o => o.slot === one[0]) || { name: nameOf(one[0]) }).name : '');
}

/* ---------------- THE THANKS ---------------- */
export const canThank = (r) => !!sheet && r.slot !== sheet.me && !r.gone && !sheet.thanked.has(r.slot) && connected();
const mineUp = (r) => r.k === 'up' ? r.up[sheet.me] : 0;   // how often they got THIS player up
export function thank(slot){
  const r = sheet && sheet.rows.find(o => o.slot === slot);
  if (!r || !canThank(r)) return false;
  sheet.thanked.add(slot);
  r.by.set(sheet.me, nameHere(sheet.me));
  // (what it is for goes with it, as the one who gives it saw it)
  send({ t: 'thx', to: slot, key: sheet.key, k: r.k, n: mineUp(r) || r.n, you: mineUp(r) ? 1 : 0, b: r.boss || undefined, h: G.hero });
  tell();
  return true;
}
const kept = [];
export const onThanks = (fn) => { kept.push(fn); };   // you have been thanked: (what the hero keeps, whose hero, is its line on screen)
on('thx', (m) => {
  const from = m.from || 0, r = sheet && sheet.key === m.key && sheet.rows.find(o => o.slot === m.to);
  if (!r || from === m.to || !SEATS.includes(from) || r.by.has(from)) return;   // (one from each, for a run you were in)
  r.by.set(from, nameOf(from));
  if (m.to === sheet.me){
    const k = deedOf(m.k).id;
    const x = { by: cleanName(nameOf(from)), h: HEROES.includes(m.h) ? m.h : 'jedi', k, n: whole(m.n), at: sheet.key, d: Math.floor(Date.now() / 86400000) };
    if (k === 'up' && m.you) x.me = 1;
    if (k === 'boss' && r.boss) x.b = r.boss;
    for (const fn of kept) fn(x, sheet.run.hero);
  }
  tell();
});
// somebody left: their line stays, but there is nobody to thank. If theirs hadn't come in, nobody waits for it
function left(slot){
  T.with.delete(slot); heard.delete(slot);
  if (!sheet) return;
  sheet.crew = sheet.crew.filter(s => s !== slot);
  const r = sheet.rows.find(o => o.slot === slot);
  if (r && !r.gone){ r.gone = true; tell(); }
  if (!sheet.given && allIn()) give();
}
on('bye', (m) => left(m.slot));
on('closed', (slot) => { if (slot >= 0) left(slot); });
on('status', (n) => { if (n.status === 'connected' || n.status === 'hosting' || !sheet) return; for (const r of sheet.rows) if (r.slot !== sheet.me) r.gone = true; tell(); });
