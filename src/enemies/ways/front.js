// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ONE IN FRONT: a side's brute or shield trooper put to use in its way of fighting (data/ways.js: `front` of each side).
   He walks to a spot between a hero and whoever he looks after, stands there with his face to the hero, and is let go to
   fight as he always does once the hero is right on him. The Purge's holds your front while the pair goes round, the
   Choir's stand before the singer, the Turned's is what the one covering kneels behind, the Drill's stands before the rank.
   His mode is v on every side, so a co-op guest sees him too. */

import { G } from '../../state.js';
import { V3 } from '../../utils.js';
import { bark } from '../../fx/barks.js';
import { groundRing } from '../../fx/ink.js';
import { event } from '../../audio/events.js';
import { flat, lost, able, aside, going, mode, busy, send, release, open } from './kit.js';
import { ringMark } from './marks.js';

export const shielded = (e) => !!e.t.shield && !e.shieldBroken;
export const bulk = (e) => !e.t.fly && (!!e.t.heavy || shielded(e));

// the nearest to `near` who can do it, `n` of them at most. (One with a turn gives it up; one half way through a blow finishes it first)
export function pickFront(list, near, reach, n = 1, who = bulk){
  return list.filter(e => who(e) && able(e) && flat(e.group.position, near) < reach)
    .sort((a, b) => flat(a.group.position, near) + aside(a, 6) - flat(b.group.position, near) - aside(b, 6)).slice(0, n);
}
export function putFront(e){ busy(e); e.fronts = true; mode(e, 'v'); }
export function letFront(e){
  if (!e || !e.fronts) return;
  e.fronts = false;
  if (lost(e)) return;
  if (e.wm === 'v') mode(e, '');
  if (going(e) && e.wayBusy) release(e);
}
// caught out with the rest of them, when what he looked after is broken
export function openFront(e, secs){
  const was = e && e.fronts && !lost(e) && going(e);
  letFront(e);
  if (was) open(e, secs);
}
const OUT = { stagger: 1, knockdown: 1, ragdoll: 1, grasped: 1, stasis: 1, lightning: 1, stunned: 1, down: 1, getup: 1, yield: 1, fuse: 1, dying: 1 };
// has he been put out of it: down, thrown, staggered, his shield gone, turned?
export const beaten = (e, held) => lost(e) || e.converted || (held && !shielded(e)) || !!OUT[e.state];
/* between the one at `c` and the hero, `d` metres out from him and `side` metres off the line. False: the hero is on him, and
   he has been let go to fight */
export function keepFront(e, c, hp, d, F, side = 0){
  const p = e.group.position;
  if (flat(p, hp) < F.fight){ letFront(e); return false; }
  const dx = hp.x - c.x, dz = hp.z - c.z, l = Math.hypot(dx, dz) || 1, k = Math.min(d, l * 0.7);
  send(e, c.x + dx / l * k - dz / l * side, c.z + dz / l * k + dx / l * side, { pace: F.pace, near: 0.35, round: false, face: false });
  return true;
}

/* ---------- drawn on every screen ---------- */
let n = 0, saidAt = -9;
export function enterFront(e, P){
  const p = e.group.position;
  if (Math.abs(G.gt - saidAt) > 1){ saidAt = G.gt; bark(e.group, P.front.say[n++ % P.front.say.length], { color: P.css }); }
  groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 1.8, 0.4, 0.8); event('brace', p, { k: 0.6 });
}
export const poseFront = (e, P) => ringMark(e.group.position, 1.15 * Math.max(1, e.group.scale.x), P.col, 0.8);
