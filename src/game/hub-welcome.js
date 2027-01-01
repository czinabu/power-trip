// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WELCOME (data/hub-welcome.js): the first time this save file walks into a hub, nothing comes up over it. Once the
// wing's name has faded, the hub's guide says hello and a STARTER QUESTLINE comes up top right (ui/questline.js draws it): a
// few stations to find, a beacon at the next one, ending with the first run. Any step can be done first, and it is still
// there after a reload or a training session; the first run closes it. After that the same list holds what is NEW AT HOME
// (game/hub-quests.js keeps both). It comes once per hub per save file (sw_hubwelcome_<hub>: a file's own key,
// engine/save-files.js). Any map or waystone has SHOW ME AROUND (the walk again) and WHAT'S WHERE (a card listing every
// place: ui/hub-ui.js draws it; a place picked there is a list of one). Those two are errands: opening any other station
// ends them, and the questline comes back.
//
// CO-OP: each screen has its own welcome, read from its own file for the hub it is standing in (a guest in the host's hub
// gets that hub's, with the party's lines), and nothing of it goes over the wire; a guest pulled into the host's run
// leaves it the same way.

import { G, shared } from '../state.js';
import { HUBS, doorSide, SIDE_OUT, hubOf } from '../data/hub.js';
import { hubPoint, hubHalf } from '../data/temple-link.js';
import { WELCOME, WELCOME_TUNE as TUNE } from '../data/hub-welcome.js';
import { makeBeacon, removeMarker, pulseMarker } from './objectives.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { net, connected } from '../net/session.js';
import { S } from '../audio/sfx.js';
import { onRunStart } from './flow.js';
import { primeNews } from './hub-news.js';
import { firstSteps, openFirst, closeFirst, firstDone, newsSteps, gatherNews, newsDone, forgetQuests } from './hub-quests.js';
import { onFileSwitch } from '../engine/save-files.js';
import { nextChapter } from './saved-runs.js';
import { NEWS_TUNE } from '../data/hub-news.js';
import { homeSpot, homeGone } from './home-folk.js';
import { departStep, homeGreeting } from './go-home.js';
import { rollOf } from '../allies/kit.js';

const key = (hub) => 'sw_hubwelcome_' + hub;
export function welcomeSeen(hub){ try { return localStorage.getItem(key(hub)) === '1'; } catch(e){ return true; } }   // (no storage: never nag)
function markSeen(hub){ try { localStorage.setItem(key(hub), '1'); } catch(e){} }

const SIDE_NAME = { n: 'NORTH', s: 'SOUTH', e: 'EAST', w: 'WEST' };
// Q: the list that is up, { kind: 'first' | 'news' | 'around' | 'way', rows: [{ wing, id, task, say, last, start, done, news }] }
//   home: this visit has begun (in from a run or the title screen, not through a door) · wait: until the list comes up
//   lineT: the guide's words, and the whole list, stay open this long · doneT: a finished list stays up this long
//   hail: what the guide says as you land from a mission (data/way-home.js) · hailed: the last one said
const W = { hail: '', hailed: '', standIn: false, home: false, hub: null, wait: 0, Q: null, now: null, there: false, greetT: 0, lineT: 0, doneT: 0, beacon: null, at: '' };
const guest = () => net.role === 'guest' && connected();
const hubNow = () => HUBS[G.hubId] || HUBS.temple;
const dataNow = () => { const D = WELCOME[G.hubId] || null; if (!D || !D.standIn || !W.standIn) return D; const T = D.standIn.then; return { ...D, ...D.standIn, ...(T && homeGone(G.hubId, T.place) ? { ...T, guide: T.lost && rollOf().gone.sexton ? T.lost : T.guide } : null) }; };
// is this hub's guide away, by the campaign this hero would continue (data/hub-welcome.js standIn)
function guideAway(){
  const I = (WELCOME[G.hubId] || {}).standIn, n = I && hubOf(G.hero) === G.hubId && nextChapter();
  return !!(n && n.resume && I.next.includes(n.c.id)) || !!I && !!I.place && homeGone(G.hubId, I.place);
}
// (the way out on foot, as a stop: just inside its door)
const wayOut = (w) => { const [ox, oz] = SIDE_OUT[w.out.side], d = w.level.arena / 2 - 6; return { id: 'out', x: ox * d, z: oz * d, name: w.out.short }; };
const stationOf = (wing, id) => {
  const w=hubNow().wings[wing], s=w && (id==='out' && w.out ? wayOut(w) : w.stations.find(s=>s.id===id)||homeSpot(G.hubId,wing,id));
  return s ? {...s,...hubPoint(G,wing,s.x,s.z)} : null;
};

let openCard = null;
export function setWelcomeOpener(fn){ openCard = fn; }   // ui/hub-ui.js

const lower = (name) => name.toLowerCase().replace(/armorer/g, 'Armorer');
// a station as a sentence says it: the council table, your signet, the Dawnreach
function said(s){
  const nm = s.name.replace(/^THE /, '');
  if (s.act === 'ship' || s.act === 'shuttle') return 'the ' + nm.charAt(0) + nm.slice(1).toLowerCase();
  return (/^YOUR /.test(nm) ? '' : 'the ') + lower(nm);
}
const touch = () => { try { return matchMedia('(hover: none)').matches; } catch(e){ return false; } };   // (a phone walks with its stick: no keys to show)
const greeting = (D) => (hubOf(G.hero) !== G.hubId && D.away || D.hello) + (guest() && D.guest ? ' ' + D.guest : '');

/* ---------- the card ---------- */
// what the card shows for the hub you're in (ui/hub-ui.js): its guide's hello, a row per place, and how to see it again
export function welcomeCard(){
  const D = dataNow(), Hb = hubNow(); if (!D) return null;
  const start = Hb.wings[Hb.start], inStart = G.hubWing === Hb.start;
  const home = hubOf(G.hero) === G.hubId, pick = (v) => v && typeof v === 'object' ? (home ? v.home : v.away) : v;
  const rows = D.places.map(([label, wing, id, d, gd]) => {
    const Wg = Hb.wings[wing], s = Wg && Wg.stations.find(t => t.id === id); if (!s) return null;
    const side = doorSide(Hb.wings, Hb.start, wing);
    const where = wing === G.hubWing ? Wg.short + ' · RIGHT HERE' : inStart && side ? Wg.short + ' · ' + SIDE_NAME[side] + ' DOOR' : Wg.short;
    return { label: pick(label), name: s.name, where, d: guest() && gd ? gd : pick(d), wing, id, x: s.x, z: s.z };
  }).filter(Boolean);
  const travel = [...new Set(Object.values(Hb.wings).flatMap(w => w.stations.filter(s => s.act === 'travel').map(s => s.name)))];
  return {
    kicker: 'WHAT\'S WHERE · ' + Hb.place,
    title: Hb.name, guide: D.guide, hello: greeting(D),
    rows, again: 'See this again at any ' + travel.join(' or ') + '.', start: start.short,
  };
}
// the card's SHOW ME AROUND (ui/hub-ui.js)
export function answerWelcome(tour){ if (tour) startTour(); }
// a place picked on the card: a beacon leads there, the way the questline's does, for that one errand
export function guideTo(wing, id, d){
  const s = stationOf(wing, id); if (!s) return;
  put({ kind: 'way', rows: [{ wing, id, task: 'Go to ' + said(s), say: d }] }); S.uiClick();
}
// any map or waystone: WHAT'S WHERE opens the card, SHOW ME AROUND walks the tour again (ui/hub-ui.js)
export function replayWelcome(){ return openCard ? openCard() : false; }
export function replayTour(){ startTour(); }
function startTour(){
  if (!dataNow()) return;
  if (!welcomeSeen(G.hubId)){ markSeen(G.hubId); openFirst(G.hubId); W.wait = 0; }   // (asked for before the guide had said hello: this is it)
  put(firstSteps(G.hubId) ? kept() : { kind: 'around', rows: tourRows(null) }); S.uiClick();
}
// a station's panel opening (ui/hub-ui.js): a step it was counts as done; on an errand, any other means the hero is off
// exploring on their own, and the errand bows out
export function welcomeStation(s){
  const Q = W.Q;
  if (!Q || !s || s.act === 'welcome' || s.act === 'ready') return;
  const r = Q.rows.find(r => r.wing === G.hubWing && r.id === s.id);
  if (r){ if (!r.done && !sets(r, Q)) tick(r); }
  else if (errand(Q)) put(kept());
}

/* ---------- the lists ---------- */
const sets = (r, Q) => r.start && Q.kind !== 'around';   // (setting off is its own end: standing there isn't)
const errand = (Q) => Q.kind === 'way' || Q.kind === 'around';
// the starter questline's steps (`done`: the ones this file has behind it, or null for a walk round that keeps nothing)
// (a story under way sets off from its own spot on the landing platform, not the table: game/go-home.js)
const setOff = (t) => { const D = t.last && !guest() && hubOf(G.hero) === G.hubId && departStep(); return D ? { ...t, wing: D.wing, station: D.id, task: D.task, say: D.say, last: D.say } : t; };
const tourRows = (done) => (dataNow() || { tour: [] }).tour.map(setOff).filter(t => stationOf(t.wing, t.station)).map(t => ({
  wing: t.wing, id: t.station, task: guest() && t.guestTask || t.task, say: t.say, last: guest() && t.guestLast || t.last, start: !!t.last,
  done: !!done && !t.last && done.includes(t.station) }));
// what this save file still has to do here: the starter questline while it is open, then whatever is new, or null
function kept(){
  const hub = G.hubId, first = WELCOME[hub] && firstSteps(hub);
  if (first) return { kind: 'first', rows: tourRows(first) };
  const news = !guest() && hubOf(G.hero) === hub ? newsSteps(hub) : [];
  const off = !guest() && hubOf(G.hero) === hub && departStep();   // (the last step: the next mission)
  const rows = news.map(n => ({ wing: n.wing, id: n.station, task: n.task, say: n.say, news: n.id }));
  if (off) rows.push({ ...off, last: off.say, start: true });
  return rows.length ? { kind: 'news', rows } : null;
}
function put(Q){
  W.Q = Q; W.now = null; W.there = false; W.greetT = 0; W.hail = ''; W.lineT = TUNE.lineHold; W.doneT = 0;
  if (!Q) dropBeacon();
}
// a step done, in whatever order: remembered, and the next one is in hand (or the list is finished, and stays up a moment)
function tick(r){
  const Q = W.Q;
  r.done = true; W.greetT = 0; W.lineT = TUNE.lineHold;
  if (Q.kind === 'first') firstDone(G.hubId, r.id);
  if (r.news) newsDone(G.hubId, r.news);
  if (Q.rows.every(x => x.done)){ W.doneT = TUNE.doneHold; S.reward(); } else S.uiClick();
}

/* ---------- arriving ---------- */
// game/hub.js startHub, every time a wing loads: in from a run or the title screen, the list is on its way; through a
// door, the one that is up picks up in the wing it walked into
export function welcomeArrive(){
  dropBeacon();
  W.standIn = guideAway();
  const fresh = !welcomeSeen(G.hubId);
  primeNews(fresh);   // (game/hub-news.js: a new hero starts knowing nothing, so what the first run opens is news after it)
  if (!W.home || W.hub !== G.hubId){ put(null); W.home = true; W.wait = fresh ? TUNE.delay : NEWS_TUNE.delay; }
  W.hub = G.hubId;
}
const leave = () => { W.home = false; W.wait = 0; put(null); shared.hubQuest = null; };
// any mode starting (game/flow.js startLevel, not the hub): the next homecoming may bring news. A real run is what the
// starter questline was for, so it closes, here and in this hero's own hub; practice only sets it aside
onRunStart(() => {
  if (!G.training && !G.sandbox) for (const hub of new Set([W.hub, hubOf(G.hero)])) if (hub) closeFirst(hub);
  leave();
});
onFileSwitch(leave);

/* ---------- the light, and the way ---------- */
function dropBeacon(){ if (W.beacon){ removeMarker(W.beacon); W.beacon = null; } }
function beaconAt(tag, x, z, r){
  if (W.at === tag && W.beacon) return;
  dropBeacon(); W.at = tag;
  W.beacon = makeBeacon(x, z, groundAt(x, z, 2.5), TUNE.beacon, r, true);
  // (stronger than a mission's: the temple's halls are pale, and no mark in the world stands over this one)
  const { beam, ring } = W.beacon.userData;
  beam.material.opacity = TUNE.beamAlpha;
  ring.material.depthTest = false; ring.renderOrder = 3;
}
// the way to a wing from this one: the door that starts the shortest walk there, through as many wings as it takes (the
// temple's landing platform is two doors from the hall). Else the door back toward the hub's start
function doorToward(wing){
  const Hb = hubNow(), from = G.hubWing;
  const first = new Map([[from, null]]), q = [from];
  while (q.length){
    const w = q.shift(), D = (Hb.wings[w] && Hb.wings[w].doors) || {};
    for (const side in D){
      const to = D[side]; if (first.has(to) || !Hb.wings[to]) continue;
      first.set(to, w === from ? side : first.get(w)); q.push(to);
    }
  }
  const side = first.get(wing) || doorSide(Hb.wings, from, Hb.start);
  return side ? { side, to: Hb.wings[Hb.wings[from].doors[side]] } : null;
}
const reached = (s) => { if(!s)return false; const p = playerPos(); return Math.hypot(p.x - s.x, p.z - s.z) < Math.min(s.r || 3.2, 6) + 0.4; };
const TITLE = { first: (home) => 'Welcome to ' + home, news: (home) => 'New at ' + home, around: (home) => 'A walk round ' + home, way: () => '' };
const nameOf = (guide) => guide.toLowerCase().replace(/(^|\s)[a-z]/g, c => c.toUpperCase());   // (SGT. VANT is Sgt. Vant)

/* once a frame (game/hub.js updateHub). What the screen shows is shared.hubQuest, read by ui/questline.js, HOLD O
   (ui/objective-view.js) and the compass: { title, rows: [{ task, done, now }], who, say, way, keys, open, target } or null */
export function updateWelcome(dt){
  shared.hubQuest = null;
  if (!G.hub || G.mode !== 'play'){ dropBeacon(); return; }
  if (G.paused) return;   // (a page over the hub, the pause screen: the list steps aside, and comes back after)
  if (W.wait > 0 && !W.Q && !G.skillSelect && !G.cutscene && !G.cardUp && !shared.opening.on && (W.wait -= dt) <= 0){
    W.wait = 0;
    const hello = !welcomeSeen(G.hubId);
    if (hello){ markSeen(G.hubId); if (WELCOME[G.hubId]) openFirst(G.hubId); }
    else if (!guest() && hubOf(G.hero) === G.hubId && !firstSteps(G.hubId)) gatherNews(G.hubId);
    put(kept());
    const hail = !hello && homeGreeting() || '';
    if (W.Q){ if (hello || (hail && hail !== W.hailed)) W.greetT = TUNE.greet; if (W.greetT > 0) W.hail = W.hailed = hail; S.uiClick(); }
  }
  const D = dataNow();
  if (!W.Q || !D) return;
  if (W.lineT > 0) W.lineT -= dt;
  for (const r of W.Q.rows){
    if (r.done || r.wing !== G.hubWing || !reached(stationOf(r.wing, r.id))) continue;
    if (!sets(r, W.Q)) tick(r);   // (the first run is done by setting off on it, not by standing at the table)
  }
  const Q = W.Q, now = Q.rows.find(r => !r.done) || null;
  if (now !== W.now){ W.now = now; W.there = false; }
  if (!now){
    dropBeacon();
    if ((W.doneT -= dt) <= 0){ put(W.wait > 0 ? null : errand(Q) ? kept() : null); return; }
  }
  let way = '', target = null;
  if (now){
    const s = stationOf(now.wing, now.id);
    if (G.hubWing !== now.wing){
      const door = doorToward(now.wing); if (!door){ put(null); return; }
      const [ox,oz]=SIDE_OUT[door.side], H=hubHalf(G,shared.arenaHalf)-3, p=hubPoint(G,G.hubWing,ox*H,oz*H);
      beaconAt('door:'+G.hubWing+':'+door.side,p.x,p.z,TUNE.doorRing);
      way = 'Through the ' + SIDE_NAME[door.side].toLowerCase() + ' door, to ' + lower(door.to.name);
    } else beaconAt('st:' + s.id, s.x, s.z, (s.r || 3.2) >= 6 ? TUNE.bigRing : TUNE.stationRing);   // (a big table: the ring goes round it)
    const there = G.hubWing === now.wing && reached(s);
    if (there !== W.there){ W.there = there; if (there){ W.greetT = 0; W.lineT = TUNE.lineHold; } }
    pulseMarker(W.beacon, dt, G.gt);
    const b = W.beacon;
    target = { x: b.position.x, z: b.position.z };
  }
  if (W.greetT > 0){ W.greetT -= dt; W.lineT = TUNE.lineHold; }
  const hello = W.greetT > 0, open = W.lineT > 0 || !now;
  shared.hubQuest = {
    title: TITLE[Q.kind](lower(hubNow().home)), rows: Q.rows.map(r => ({ task: r.task, done: !!r.done, now: r === now })),
    who: nameOf(D.guide), say: !now ? '' : hello ? W.hail || greeting(D) : W.there && now.last || now.say,
    way: hello ? 'Follow the light, or explore.' : way, keys: hello && !touch() ? 'W A S D' : '', open, target,
  };
}

// for the smoke tests and screenshots (window.GAME.hub.welcome)
export const welcomeState = () => ({ wait: W.wait, kind: W.Q ? W.Q.kind : '', rows: W.Q ? W.Q.rows.map(r => ({ wing: r.wing, id: r.id, task: r.task, done: !!r.done })) : [],
  stop: W.now && { wing: W.now.wing, id: W.now.id }, there: W.there, greet: W.greetT > 0, seen: welcomeSeen(G.hubId), beacon: !!W.beacon,
  target: W.beacon ? { x: W.beacon.position.x, z: W.beacon.position.z } : null });
export const welcomeStops = () => ((dataNow() || {}).tour || []).map(t => { const s = stationOf(t.wing, t.station) || {}; return { wing: t.wing, id: t.station, x: s.x, z: s.z }; });
export function forgetWelcome(){ for (const h in HUBS) try { localStorage.removeItem(key(h)); } catch(e){} forgetQuests(); }
