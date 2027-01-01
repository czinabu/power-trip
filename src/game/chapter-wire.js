// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A CHAPTER ON EVERY SCREEN: the later chapters of the Sith's story (data/campaign-six.js partyReady) and the Knight's (data/knight-road.js) keep what is on
// the field in one plain object of their own: the nine, whoever else is about, and a few numbers (how far up the stone is, whose side is firing).
// The host's objectives work it. Here the same field is kept on the guests' screens: every chapter says what there is to know of it, the host tells it
// (game/story-wire.js) whenever it changes and again each second, and a guest's chapter is put right by it.
//
//   const share = shareChapter('ships', {
//     N: () => N,                 the chapter's own object
//     keys: ['st', 'pull'],       what is simply copied: numbers, words, short lists
//     fig: (id, name, x, z, yaw) => figure, drop: (id) => {}      to put somebody there who isn't yet, and to take somebody away
//     out: () => any, into: (v, N) => {}      whatever else it needs, told and heard
//   });
//   share(dt, def, i)             once a frame on every screen, from the chapter's own update · following() is true on a guest's
//
// A guest's figures walk to where the host's stand, by the chapter's own walking, so nobody slides. A scene in your hands plays itself
// on every screen (game/in-hand.js), so nothing is put right during one.
// What can hurt somebody is never told as a hit: each screen judges its own hero by what it sees (CAUGHT in the chapters).

import { G } from '../state.js';
import { NINE } from '../data/the-nine.js';
import { net, connected } from '../net/session.js';
import { inHand } from './in-hand.js';
import { drawBlade } from './cast.js';
import { tell, onTold, inParty } from './story-wire.js';

const EVERY = 0.15, AGAIN = 1, FAR = 4, LATE = 0.3, r2 = (v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v;   // s between words of it, and at the least · m out of place before somebody is simply put right · s behind the host's, about
const flat = (v) => Array.isArray(v) ? v.map(flat) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, flat(x)])) : v === undefined ? null : r2(v);
// this screen shows the host's (and not once the host has gone: what is left of the run is this hero's own)
export const following = () => net.role === 'guest' && connected() && !!G.coopGuest;

// how close two clocks that run on both screens have to be before the host's is taken
export const close = (mine, his, tol) => mine == null || Math.abs(mine - his) > tol ? his : mine;

const kidOut = (q) => { const p = q.m.position; return [NINE.indexOf(q.K), r2(p.x), r2(p.z), r2(q.yaw || 0), q.to ? [r2(q.to[0]), r2(q.to[1])] : 0, (q.m.visible ? 1 : 0) | (q.in ? 2 : 0) | (q.hands ? 4 : 0), r2(q.cower || 0), r2(q.pace || 0)]; };
function kidIn(q, [, x, z, yaw, to, bits, cower, pace], first){
  const p = q.m.position, off = Math.hypot(p.x - x, p.z - z), was = q.m.visible; q.m.visible = !!(bits & 1); q.in = !!(bits & 2); q.hands = !!(bits & 4); q.yaw = yaw; if (cower || q.cower > 0.01) q.cower = cower || 0.0009; if (pace) q.pace = pace;
  if (first || !was || off > FAR){ p.x = x; p.z = z; q.m.rotation.y = yaw; }
  q.to = to ? [...to] : off > 0.08 && off <= FAR && !first && was ? [x, z] : null;
}
const folkOut = (id, F) => { const g = F.g.position; return [id, F.name, r2(g.x), r2(g.z), r2(F.g.rotation.y), F.away ? [r2(F.away[0]), r2(F.away[1])] : 0, r2(F.pace || 0), (F.lit ? 1 : 0) | (F.g.visible ? 2 : 0) | (F.walking ? 4 : 0)]; };
function folkIn(F, [, , x, z, yaw, away, pace, bits], first){
  const g = F.g.position, off = Math.hypot(g.x - x, g.z - z); F.g.visible = !!(bits & 2);
  if (first || off > FAR){ g.x = x; g.z = z; F.g.rotation.y = yaw; F.away = null; }
  // (one who is being walked about by hand has nowhere they are going: they go to where they were a moment ago, no slower than that takes)
  F.face = yaw; F.look = null; F.away = away ? [...away] : Math.hypot(g.x - x, g.z - z) > 0.08 ? [x, z] : null; F.pace = Math.max(pace || 2.2, Math.hypot(g.x - x, g.z - z) / LATE);
  const lit = !!(bits & 1); if (lit !== !!F.lit){ F.lit = lit; drawBlade(F.target, lit); }
}

export function shareChapter(key, S){
  let W = null, fresh = false, t = 0, since = 0, last = '', on = null;
  onTold('ch:' + key, (w) => { W = w; fresh = true; });
  return (dt, def, i) => {
    const N = S.N();
    if (on !== N){ on = N; t = 0; last = ''; fresh = !!W; on = N; }   // (a new go of it)
    if (inParty()){
      since += dt; if ((t -= dt) > 0 || inHand()) return; t = EVERY;
      const w = { m: def.id, i, v: (S.keys || []).map(k => flat(N[k])) };
      if (N.kids && N.kids[0] && N.kids[0].K) w.k = N.kids.map(kidOut); if (N.who && S.fig) w.w = Object.entries(N.who).filter(([, F]) => F && F.g).map(([id, F]) => folkOut(id, F)); if (S.out) w.x = flat(S.out(N));
      const word = JSON.stringify(w); if (word === last && since < AGAIN) return; last = word; since = 0; tell('ch:' + key, w); return;
    }
    if (!following() || !fresh || !W || W.m !== def.id || W.i !== i || inHand()) return;
    fresh = false; const first = N.heard !== i; N.heard = i;
    (S.keys || []).forEach((k, n) => { N[k] = W.v[n]; });
    if (W.k && N.kids) for (const r of W.k){ const q = N.kids.find(c => c.K === NINE[r[0]]); if (q) kidIn(q, r, first); }
    if (W.w && N.who && S.fig){
      const ids = new Set(W.w.map(r => r[0])); for (const id of Object.keys(N.who)) if (!ids.has(id)) S.drop(id);
      for (const r of W.w){ let F = N.who[r[0]], made = false; if (!F){ F = S.fig(r[0], r[1], r[2], r[3], r[4]); made = true; } if (F) folkIn(F, r, first || made); }
    }
    if (S.into) S.into(W.x, N, first);
  };
}
