// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAYS' KIT: what each side's way of fighting (the other files here) is built from. Who can be given something to do,
   how a foe is taken off its own business and put back to it, and what everyone else reads it from.

   A foe's part in it is its MODE: one letter (e.wm) and a number (e.wa: another foe's, or how many it is in a line).
   Whoever runs the AI sets it, and it goes to a co-op guest with the foe (net/foes.js). Everything that shows it (the pose,
   the light on the floor, the shout, the sound) is drawn from the mode alone, on every screen the same (enemies/ways.js
   drawWays), so nothing here that decides anything may play a sound or print a word itself. */

import { G, shared } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { players, localPlayer } from '../../player/players.js';
import { WAYS } from '../../data/ways.js';
import { segBlockedBySolids, groundAt } from '../../world/collision.js';
import { navClearance } from '../nav.js';
import { foeTipToast } from '../../game/upgrades.js';
import { dropToken } from '../director.js';
import { damageEnemy } from '../damage.js';

/* ---------- numbers ---------- */
export const at = (v) => v && typeof v === 'object' && 'knight' in v ? v[G.diff] ?? v.knight : v;   // by difficulty
export const span = (v) => { v = at(v); return Array.isArray(v) ? rand(v[0], v[1]) : v; };
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const bearing = (p, c) => Math.atan2(p.x - c.x, p.z - c.z);   // of p, seen from c

/* ---------- who ---------- */
export const heroOf = (e) => e.hero && players.includes(e.hero) ? e.hero : localPlayer;
export const lost = (e) => !e || e.dead || !e.group.parent;   // (its body is off the field once it is cleared away)
// on its feet with nothing in hand: it can be given a part now, one fighting a squadmate too (each side picks those last:
// `aside`). aim: a gunner may be called off a shot it is only lining up
export const able = (e, aim) => !e.wayBusy && !(e.wayRest > G.gt) && (e.state === 'chase' || e.state === 'recover' || (aim && e.state === 'windup' && !!e.t.ranged && !e.t.grenade)) && !(e.stunT > 0) && !(e.burstLeft > 0) && !(e.disarmUntil > G.gt) && !e.flee;
export const aside = (e, m) => e.onAlly ? m : 0;   // (as if it stood `m` metres further off)
// still walking to where it was sent
export const going = (e) => !lost(e) && !e.converted && (e.state === 'chase' || e.state === 'recover') && !e.flee;

/* ---------- what it is doing, as every screen shows it. t: s before it goes back to nothing ---------- */
export function mode(e, m, a = 0, t = 0){ e.wm = m; e.wa = a; e.wmT = t; }

/* ---------- a part to play ---------- */
// off its own business: no turn, no swing or burst half way
export function busy(e){
  e.wayBusy = true;
  if (e.token) dropToken(e);
  if (e.aimLine) e.aimLine.visible = false;
  e.plan = null; e.troop = null; e.appr = null; e.feintAgain = false; e.counterQueued = false; e.volley = false; e.burstLeft = 0; e.burstPlan = 0; e.cvHold = false;
  if (e.state === 'windup'){ e.state = 'chase'; e.st = 0; e.group.rotation.x = 0; }
}
// stood still, the body ours to move (the AI leaves 'sig' alone, as it does for a boss's own move)
export function take(e){
  busy(e);
  e.waySpot = null; e.state = 'sig'; e.st = 99; e.nudge = null;
  e.group.rotation.x = 0; e.group.rotation.z = 0;
  if (e.group.userData.bodyMat) e.group.userData.bodyMat.emissiveIntensity = 0;
}
export const ours = (e) => !lost(e) && e.state === 'sig' && !e.converted;   // (nothing has knocked it out of it)
// sent somewhere: opts { pace, near, round (go round the hero, never through), face (it looks where it runs), turn (which way round) }
export function send(e, x, z, opts){ e.waySpot = Object.assign(e.waySpot || {}, opts); e.waySpot.x = x; e.waySpot.z = z; }
// back to its own business
export function release(e, rest = 0.3){
  e.wayBusy = false; e.waySpot = null; e.flipY = 0;
  if (e.dead) return;
  if (e.state === 'sig'){ e.state = 'recover'; e.st = rest; }
}
// wide open for `secs`: every blow lands harder. down: it reels, too (as a parried one does)
export function open(e, secs, down){
  release(e);
  if (lost(e)) return;
  e.state = down ? 'stagger' : 'recover'; e.st = secs; e.stumble = 0; e.wayRest = G.gt + secs;
  leaveOpen(e, secs);
}
export function leaveOpen(e, secs){ e.openUntil = Math.max(e.openUntil || 0, G.gt + secs); e.openShown = e.openUntil; }
// it dies of it, and it counts as the hero's
export function fell(e, from, pow = 5){
  release(e);
  if (lost(e)) return;
  e.dmgRule = null; e.hpFloor = 0; e.ward = null; e.shieldBroken = true; e.wayLast = true;
  const p = e.group.position, d = V3(p.x - from.x, 0, p.z - from.z);
  if (d.lengthSq() < 1e-4) d.set(0, 0, 1);
  damageEnemy(e, Math.max(1, Math.ceil(e.hp)), d.normalize(), pow);
}

/* ---------- how it stands ----------
   { raise arms thrown up · limp hanging · slack arms gone dead · stoop bent over · kneel on one knee }, each 0 to 1, all of
   them every time (enemies/ways/pose.js, enemies/gait.js). For a pose(): every screen calls it */
export function posture(e, o){
  e.raise = o.raise || 0; e.limp = o.limp || 0; e.slack = o.slack || 0; e.stoop = o.stoop || 0; e.kneelOne = o.kneel || 0;
  e.legMode = o.limp ? 'air' : o.kneel ? 'off' : null;
}
// it turns to look at p, `rate` of the way a second
export function face(e, p, dt, rate = 6){
  const g = e.group;
  g.rotation.y += wrap(Math.atan2(p.x - g.position.x, p.z - g.position.z) - g.rotation.y) * (1 - Math.exp(-rate * dt));
}

// the hero it is turned towards, as this screen sees it (null: none of them within `far` m)
export function facing(e, far){
  const p = e.group.position, y = e.group.rotation.y;
  let best = null, bs = 0.5;
  for (const h of players){ const s = Math.abs(wrap(Math.atan2(h.pos.x - p.x, h.pos.z - p.z) - y)); if (s < bs && flat(h.pos, p) < far){ bs = s; best = h; } }
  return best;
}

/* ---------- where ---------- */
// can one of them stand here, with a clear line to the hero, about level with them?
export function clearSpot(x, z, hp, room = 0.9){
  const lx = shared.arenaHalf, lz = shared.arenaHalfZ || shared.arenaHalf;
  if (!shared.arenaBig && lx && (Math.abs(x) > lx - 1 || Math.abs(z) > lz - 1)) return false;
  return navClearance(x, z) >= room && !segBlockedBySolids(x, z, hp.x, hp.z) && Math.abs(groundAt(x, z, hp.y + 1.2) - hp.y) < 1.1;
}

// a place where a side's tip would be the wrong advice puts its own here while you are in it (game/kesh-turn.js)
export const TIPS = {};

/* ---------- the first time a side does it in a run: a line on how to beat it ---------- */
export function teach(way){
  const seen = G.seenTypes || (G.seenTypes = {}), k = 'way:' + way;
  if (seen[k]) return;
  seen[k] = true;
  if (G.mode === 'play' && !G.training) foeTipToast(...(TIPS[way] || WAYS[way].tip));
}
