// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FOE IN HAND: what a duel's twist needs to take its foe out of the fight for a moment (a spring away, a called cut,
// a hiding place among its own echoes). The enemy AI leaves a foe in the 'sig' state alone, as it does for a final boss's
// move (boss/finale.js), so whoever took it moves the body, and hands it back when they're done. Only the host does any
// of this: a co-op guest's foe follows the host's.
import { G, player } from '../../state.js';
import { V3 } from '../../utils.js';
import { dropToken } from '../../enemies/director.js';
import { navClearance, navLineClear, navRoute } from '../../enemies/nav.js';
import { groundAt, findClearSpawn } from '../../world/collision.js';
import { floater } from '../../fx/floaters.js';
import { puff } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { heroes, pickHero } from './kit.js';

// can it be taken now? Between exchanges only: never out of a swing, a lock, a stagger or the floor
export const ready = (e) => (e.state === 'chase' || e.state === 'recover') && !e.dead && !e.converted && !(e.stunT > 0) && !(e.dodgeT > 0) && !e.disarm && !e.winded && !e.ran;   // (ran: she is in the middle of a string of her own, game/her-run.js)
// opts.hyper: a blow can't knock it out of our hands · opts.ward: × the damage it takes meanwhile (0: none)
export function takeFoe(e, opts = {}){
  if (e.token) dropToken(e, true);
  e.state = 'sig'; e.st = 99; e.plan = null; e.troop = null; e.counterQueued = false; e.feintAgain = false;
  e.cutDrop = 0; e.cutTwist = null; e.flourishT = 0; e.nudge = null; e.skid = null;
  e.group.rotation.x = 0; e.group.rotation.z = 0;
  e.hyper = !!opts.hyper; e.ward = opts.ward ?? null; e.hand = true;
}
// still ours: nothing has knocked it out of our hands
export const ours = (e) => !e.dead && e.state === 'sig';
// back to the fight
export function giveFoe(e, rest = 0.35){
  e.hop = null; e.hand = false; e.hyper = false; e.ward = null; e.legMode = null; e.upperMode = null; e.kneel = 0; e.group.visible = true;
  if (e.dead) return;
  e.flipY = 0;
  if (e.state === 'sig'){ e.state = 'recover'; e.st = rest; }
}
// wide open: it reels for `secs`, and every blow lands harder. word: what is said over it
export function openFoe(e, secs, word, col = '#ffe27a'){
  giveFoe(e);
  if (e.dead) return;
  e.state = 'stagger'; e.st = secs; e.stumble = 0; e.openUntil = G.gt + secs; e.openShown = e.openUntil;
  e.plan = null; e.counterQueued = false;
  const p = e.group.position;
  if (word) floater(V3(p.x, p.y + 2.3, p.z), word, col, 'key');
  G.hitstop = Math.max(G.hitstop, 0.08); G.shake = Math.max(G.shake, 0.3);
  SFX.reward(1);
}
// out of the air, onto its back
export function fellFoe(e, secs, word){
  giveFoe(e);
  if (e.dead) return;
  e.state = 'knockdown'; e.st = secs; e.vel.set(0, -1, 0); e.openUntil = G.gt + secs + 0.7; e.openShown = e.openUntil;
  if (word) floater(V3(e.group.position.x, e.group.position.y + 2.3, e.group.position.z), word, '#ffe27a', 'key');
  G.hitstop = Math.max(G.hitstop, 0.08); SFX.reward(1);
}
export function faceTo(e, x, z, dt, rate = 12){
  const g = e.group, w = Math.atan2(x - g.position.x, z - g.position.z), d = Math.atan2(Math.sin(w - g.rotation.y), Math.cos(w - g.rotation.y));
  g.rotation.y += dt == null ? d : d * Math.min(1, dt * rate);
}
// a leap to (x, z) over `dur` seconds, `h` m high at the top (it lands `end` m up: a hover). hopping() runs it, and is
// false once it's down
export function hop(e, x, z, dur, h, end = 0){
  const p = e.group.position;
  e.hop = { x0: p.x, z0: p.z, y0: e.flipY || 0, x, z, t: 0, dur, h, end };
  puff(V3(p.x, p.y + 0.2, p.z), 0xb0a898, 1.2, 0.4, V3(0, 0.6, 0)); SFX.dash();
}
export function hopping(e, dt){
  const H = e.hop, p = e.group.position;
  if (!H) return false;
  H.t += dt;
  const k = Math.min(1, H.t / H.dur);
  p.x = H.x0 + (H.x - H.x0) * k; p.z = H.z0 + (H.z - H.z0) * k;
  e.flipY = H.y0 + (H.end - H.y0) * k + H.h * 4 * k * (1 - k);
  e.legMode = 'air';
  if (k < 1) return true;
  e.hop = null; e.flipY = H.end;
  if (!H.end){ e.legMode = null; puff(V3(p.x, p.y + 0.1, p.z), 0xb0a898, 1.6, 0.4, V3(0, 0.5, 0)); SFX.land(0.5); }
  return false;
}
// a step toward a hero at (x, z), at `speed`, stopping `reach` short: straight at them if the way is clear, round whatever
// is between if it isn't (a foe walked straight at you stands against a post for ever)
export function closeOn(e, x, z, reach, speed, dt){
  const p = e.group.position, d = Math.hypot(x - p.x, z - p.z);
  if (d <= reach) return;
  let tx = x, tz = z, room = d - reach;
  if (!navLineClear(p.x, p.z, x, z, 0)){
    const r = navRoute(p.x, p.z, x, z), q = r && r.find(c => Math.hypot(c[0] - p.x, c[1] - p.z) > 0.3);
    if (q && q !== r[r.length - 1]){ tx = q[0]; tz = q[1]; room = Infinity; }
  }
  const l = Math.hypot(tx - p.x, tz - p.z) || 1, v = Math.min(room, l, speed * dt) / l;
  p.x += (tx - p.x) * v; p.z += (tz - p.z) * v;
}
// open ground `near` to `far` metres from (x, z) that can be walked to from there, on the same level: straight across if
// there is any, and away from the edge. `want(x, z)`: → a score, lower is better (none: any will do)
export function openSpot(x, z, near, far, want){
  const y = groundAt(x, z, 3);
  let best = null, bs = 1e9;
  for (let i = 0; i < 28; i++){
    const a = Math.random() * Math.PI * 2, r = near + Math.random() * (far - near);
    const c = findClearSpawn(x + Math.sin(a) * r, z + Math.cos(a) * r, 1.0), d = Math.hypot(c.x - x, c.z - z);
    if (d < near - 1.5 || d > far + 2 || navClearance(c.x, c.z) < 1 || Math.abs(groundAt(c.x, c.z, 3) - y) > 0.5) continue;
    const straight = navLineClear(x, z, c.x, c.z, 0);
    if (!straight && !navRoute(x, z, c.x, c.z)) continue;
    const s = (straight ? 0 : 50) + (want ? want(c.x, c.z) : Math.random());
    if (s < bs){ bs = s; best = c; }
  }
  return best || findClearSpawn(x, z + near, 1.0);
}
// a hero within r of the foe, and near enough its height to lay a hand on it
export const heroAt = (e, r, high = 2.6) => heroes().find(h => Math.hypot(h.pos.x - e.group.position.x, h.pos.z - e.group.position.z) < r && Math.abs(h.pos.y - e.group.position.y) < high) || null;
// did a blow that landed at (x, z) this moment catch a hero? (this screen's own: only if it really hurt them)
export const caughtAt = (x, z, r, since) => heroes().some(h => h.local ? player.lastHurt >= since : Math.hypot(h.pos.x - x, h.pos.z - z) < r);
export const nearHero = (e) => pickHero(e.group.position.x, e.group.position.z);
// worn past the next mark of `at` (shares of its health): true once for each, and marks passed together count as one
export function worn(S, e, at){
  const f = e.hp / (e.maxHp || 1);
  let hit = false;
  while ((S.mark || 0) < at.length && f <= at[S.mark || 0]){ S.mark = (S.mark || 0) + 1; hit = true; }
  return hit;
}
