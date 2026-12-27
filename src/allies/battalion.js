// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S CALLS to the clones as a whole (data/battalion.js): which one is on, and when each is ready again. What it does is up to
// whoever answers: the squad (allies/squad.js) and the men of a moving front (game/front.js) sign up with `answer`, and ask
// batOn('with') / batOn('hold') as they go.
//
// TWO PLAYERS: the host keeps the clock. A guest's call goes to it (batLink.call), and it tells every screen what is on (batSnap,
// batSync: net/squad.js). With a trooper in the party the squad answers to them, and the Jedi has the line.

import { G, player } from '../state.js';
import { showBanner } from '../ui/banners.js';
import { sfx } from '../audio/sfx.js';
import { BATTALION as D, BATTALION_WORDS as T } from '../data/battalion.js';

// kind: the call that is on, until `until` · at: when each was last ready from · n: goes up with every change (the host sends on it)
const B = { kind: '', until: -99, ready: { with: -99, hold: -99 }, n: 0 };
export const batState = () => B;   // (tests)
export const batLink = { call: null };
const units = [];
// somebody who answers. here(): there are men of it who would · begin(kind, from) · cry(kind): one of them shouts it back (true if he did)
export const answer = (u) => { units.push(u); };

export const batNow = () => G.gt < B.until ? B.kind : '';
export const batOn = (kind) => G.gt < B.until && B.kind === kind;
export const batWait = (kind) => Math.max(0, B.ready[kind] - G.gt);
// the Jedi here has somebody to call
export const batHere = () => G.hero === 'jedi' && !G.hub && !G.training && units.some(u => u.here());
export function resetBattalion(){ B.kind = ''; B.until = -99; B.ready.with = B.ready.hold = -99; B.n++; }

const no = (why) => { showBanner('', why, 0.9); sfx(200, 0.06, 'triangle', 0.03, 160); return false; };
/* THE CALL, from the Jedi on this screen. aim: whoever is under their crosshair (allies/squad.js hands it in) */
export function callBattalion(kind, aim){
  if (G.mode !== 'play' || player.downed || !batHere() || batOn(kind)) return false;
  if (batWait(kind) > 0) return no(T.wait(Math.ceil(batWait(kind))));
  if (G.coopGuest && batLink.call) batLink.call(kind, aim);
  else startCall(kind, { aim });
  showBanner('', T[kind].name, 0.9);
  sfx(kind === 'with' ? 620 : 420, 0.08, 'triangle', 0.045, kind === 'with' ? 880 : 420);
  return true;
}
// it begins (the host, or alone). from: { aim: a foe or null, partner: the slot of the guest who called it }
export function startCall(kind, from = {}){
  if (!D[kind] || batWait(kind) > 0 || batOn(kind)) return false;
  B.kind = kind; B.until = G.gt + D[kind].time; B.ready[kind] = G.gt + D[kind].cd; B.n++;
  for (const u of units) if (u.begin && u.here()) u.begin(kind, from);
  shout(kind);
  return true;
}
function shout(kind){ for (const u of units) if (u.here() && u.cry && u.cry(T[kind].cries)) return; }
// what holds the enemy together came down: the next charge is that much nearer
export function batReward(){ if (G.coopGuest || batWait('with') <= 0) return; B.ready.with = Math.max(batOn('with') ? B.until : G.gt, B.ready.with - D.with.back); B.n++; }

const r1 = (v) => Math.round(Math.max(0, v) * 10) / 10;
export const batSnap = () => ({ k: batNow(), u: r1(B.until - G.gt), w: r1(batWait('with')), h: r1(batWait('hold')) });
export function batSync(m){
  const was = batNow();
  B.kind = m.k; B.until = m.k ? G.gt + m.u : -99; B.ready.with = G.gt + m.w; B.ready.hold = G.gt + m.h;
  if (m.k && m.k !== was) shout(m.k);
}
