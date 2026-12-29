// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHOICES THAT COME BACK (data/returns.js: what, where and in whose words): a story's choice, turned into something on the field in
// a later chapter. One row to a mission, one play to each answer:
//
//   returns/names.js    names, or numbers, over the children running out         'names'
//   returns/ship.js     Ossik puts down for you, or flies over them             'lift' 'pass'
//   returns/gate.js     Vorn, at the guns of the gate or in front of them       'guns' 'foe'
//   returns/stone.js    somebody in cuffs who can open it, or who keeps it shut 'cuffs' 'echo' 'post'
//   returns/mates.js    the ones waiting for you at the door                    'mates'
//   returns/guard.js    what the smiths did, or didn't do, to the Iron Guard    'guard' (the throne room: no mission)
//
// A PLAY: { begin(A, host), step(A, dt, host, on), snap(A), sync(A, w), end(A) }. A is the one that is on: { row, W (its answer's
// numbers), t, on (its objective is the one being played), …its own }. The host decides whose answer it is, begins it, moves the
// fight and speaks; every other screen is told it is on and draws it for itself (game/story-wire.js). It lasts as long as the
// mission does, or until its play lets go of it.

import { G, shared } from '../state.js';
import { storyHero } from '../data/campaign.js';
import { answer, answered } from './choices.js';
import { comms, commsBusy, dropComms } from './story.js';
import { tell, onTold } from './story-wire.js';
import { noteGuests } from '../allies/squad.js';
import { RETURNS, RETURN } from '../data/returns.js';
import { NAMES } from './returns/names.js';
import { LIFT, PASS } from './returns/ship.js';
import { GUNS, FOE } from './returns/gate.js';
import { CUFFS, ECHO, POST } from './returns/stone.js';
import { MATES } from './returns/mates.js';
import { updateGuard, clearGuard, guardState } from './returns/guard.js';

const PLAYS = { names: NAMES, lift: LIFT, pass: PASS, guns: GUNS, foe: FOE, cuffs: CUFFS, echo: ECHO, post: POST, mates: MATES }, TAG = 'returns';
let A = null, done = '', tellT = 0, held = 0, API = { state: () => null, frac: () => 0 };
export function bindReturns(api){ API = { ...API, ...api }; }
export const returnState = () => A || guardState();
const lines = (q) => q.map(([who, say]) => ({ who, say }));
// whose answer it goes by: the story being told, or one the host has finished (nothing of a story nobody here has seen the end of)
export const wayOf = (row) => row.hero ? (storyHero() === row.hero ? answer(row.choice) : null) : answered(row.choice) ? answer(row.choice) : null;

// where it happens, on a map built wider than it was laid out (world/spread.js): its places move with the map, as the mission's do.
// A gun stands on top of something, where no body can: it moves as the floor at the foot of it does (`foot` m from it, on the outer side: clear of the gate towers' steps)
const foot = -1.8;
function placed(W){
  const f = shared.spreadAt; if (!W || !f) return W;
  const at = ([x, z, ...more]) => [...f(x, z), ...more], all = (q) => Array.isArray(q[0]) ? q.map(at) : at(q), r = { ...W };
  for (const k of ['at', 'path', 'line', 'over']) if (W[k]) r[k] = all(W[k]);
  if (W.guns) r.guns = W.guns.map(([x, y, z]) => { const [gx, gz] = f(x, z + foot); return [gx, y, gz - foot]; });
  return r;
}

function start(id, row, way, host){
  const W = placed(row.ways[way]), P = W && PLAYS[W.play]; if (!P) return;
  A = { id, row, way, W, P, API, t: 0, on: true, said: false, say(q, o){ if (host && q) comms(lines(q), { brisk: true, next: true, tag: TAG, ...o }); },
    close(q = W.said){ if (!A || A.said) return; A.said = true; A.say(q); } };   // (the last word on it, once)
  if (P.begin) P.begin(A, host); if (P.call !== false) A.say(W.call, { front: true });
}

/* ---------- every screen, every frame of a mission: def, i the objective it is on · live: it has begun ---------- */
export function updateReturns(dt, def, i, live, guest){
  const row = RETURNS[def.id];
  if (!row){ if (A) clearReturns(); return; }
  if (guest) for (const W of Object.values(row.ways)) if (W.men) noteGuests(W.men);   // (who they are, for the host's to be drawn as)
  if (!guest && !A && done !== def.id && live && G.chapter >= 0 && i === row.i){
    const way = wayOf(row), W = row.ways[way]; if (W && API.frac() >= (W.from ?? row.from ?? 0) && (!W.patient || !commsBusy() || (held += dt) > RETURN.wait)){ start(def.id, row, way, true); tellT = 0; }
  }
  if (!A) return;
  A.t += dt; A.on = live && i === row.i; if (i > row.i) A.past = true;
  if (A.P.step(A, dt, !guest) === false){ if (!guest){ done = def.id; tell(TAG, { id: '' }); } drop(); return; }
  if (!guest && (tellT -= dt) <= 0){ tellT = RETURN.tell; tell(TAG, { id: A.id, way: A.way, t: Math.round(A.t * 10) / 10, s: A.P.snap ? A.P.snap(A) : undefined }); }
}
onTold(TAG, (w) => {
  if (!w.id){ drop(); return; }
  if (!A || A.id !== w.id || A.way !== w.way){ drop(); const row = RETURNS[w.id]; if (!row) return; start(w.id, row, w.way, false); if (!A) return; A.t = w.t; }
  if (Math.abs(A.t - w.t) > 0.6) A.t = w.t;
  if (A.P.sync && w.s !== undefined) A.P.sync(A, w.s);
});
function drop(){ if (A && A.P.end) A.P.end(A); A = null; }
export function clearReturns(){ dropComms(TAG); drop(); done = ''; held = 0; }
// the throne room, which is no mission (main.js)
export function updateReturnRoom(dt){ updateGuard(dt, RETURNS.throne, wayOf, lines); }
export { clearGuard };
