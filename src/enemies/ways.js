// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SIDES' WAYS OF FIGHTING (data/ways.js: what each is, and every number; one file a side in ways/). A foe that comes in
   a side's uniform brings its way with it (e.way: enemies/look.js foeWay). This is who takes part, once a frame, and what
   the rest of the AI asks:

     updateWays      the host, before the foes think: each side's moves, for each hero it is after
     habitOf         how it carries itself between them: its ring, its pace, whether it takes cover (enemies/ai.js)
     waySteer        where it has been sent (e.waySpot)      walkOn        a gunner that keeps coming as it fires
     wayLeaderDown   their officer fell: what they do instead of running (enemies/tactics.js officerDown)
     wayFall         a blow that would kill one: whether it does (enemies/damage.js)
     drawWays        every screen, after the foes are posed: each one's pose, light and shout, from its mode alone (kit.js)

   Read off a foe by the AI: e.wayBusy it has a part to play (no turns, no blows of its own) · e.wayHold it holds its blow
   for a moment · e.wayPace × its pace. A side goes by the foe, not the arena, so two can be on the field together. */

import { G, enemies } from '../state.js';
import { players, huntable } from '../player/players.js';
import { WAYS, WITH_SQUAD } from '../data/ways.js';
import { clamp } from '../utils.js';
import { navLineClear, navRoute } from './nav.js';
import { routed } from './rout.js';
import { heroOf, mode, release, flat, wrap, bearing } from './ways/kit.js';
import { purge } from './ways/purge.js';
import { choir, hanging } from './ways/choir.js';
import { turned } from './ways/turned.js';
import { drill } from './ways/drill.js';
import { pirate } from './ways/pirate.js';
import { trapper, freeHounds, netsAway } from './ways/trapper.js';
import { drawNet } from '../player/netted.js';
import { endMarks } from './ways/marks.js';
import { squadIn } from '../allies/squad.js';
import { inLine } from './line.js';

const SIDES = { purge, choir, turned, drill, pirate, trapper }, KEYS = Object.keys(SIDES);
const states = new Map();   // hero → { side: what it is up to with them }
const ALL = Object.fromEntries(KEYS.map(k => [k, []])), L = [];   // everyone of a side who takes part · ...and is after one hero
let clock = 0;

// one that takes part: the rank and file, in the fight, with nothing else to do (a mission's errand, a twist's, a lesson's)
const plays = (e) => !!e.way && !e.net && !e.dead && !e.converted && !e.champion && !e.warbringer && !e.fin && !e.ff && !e.t.bomber
  && !e.raid && !e.dummy && !e.aiHold && !e.sparring && !e.rooted && !e.hand && !e.civHunt && !inLine(e) && !(e.patrol && !e.patrol.alert) && !routed(e) && !(e.panicT > G.gt);
// one marching on a mission's goal is in it once the hero is near enough to turn it (enemies/ai.js), or stands in its way at
// the goal with it close by
const GUARDS = 11, CLOSE = 20;
function after(e, h){
  if (heroOf(e) !== h) return false;
  if (e.wayBusy || !e.goal) return true;
  const d = flat(e.group.position, h.pos);
  return d <= e.goal.aggro || (d < CLOSE && flat(e.goal.pos, h.pos) < GUARDS);
}
function stateOf(h, k){
  let s = states.get(h);
  if (!s) states.set(h, s = {});
  return s[k] || (s[k] = SIDES[k].fresh());
}

// how fast the pause between a side's moves runs down for this hero: slower with a squad round them
const haste = (h) => 1 / (1 + WITH_SQUAD.each * Math.min(squadIn(h.pos.x, h.pos.z, WITH_SQUAD.near), WITH_SQUAD.most));

export function updateWays(dt){
  freeHounds();
  let any = false;
  for (const e of enemies) if (e.way && !e.net){
    any = true;
    e.wayHold = false; e.wayPace = 1;
    if (e.wmT > 0 && (e.wmT -= dt) <= 0) mode(e, '');
    if (!plays(e) && !e.dead && !inLine(e) && (e.wayBusy || e.wm)){ e.fronts = false; SIDES[e.way].drop && SIDES[e.way].drop(e); release(e); mode(e, ''); }   // (turned, routed, taken for something else)
  }
  if (!any || G.gt < clock - 1) states.clear();   // (nobody left, or a new run's clock)
  clock = G.gt;
  if (!any || !(dt > 0)) return;
  for (const h of states.keys()) if (!players.includes(h)) states.delete(h);
  for (const k of KEYS) ALL[k].length = 0;
  for (const e of enemies) if (e.way && ALL[e.way] && plays(e)) ALL[e.way].push(e);
  for (const h of players){
    const lag = dt * (1 - haste(h));
    for (const k of KEYS){
      L.length = 0;
      for (const e of ALL[k]) if (after(e, h)) L.push(e);
      const was = states.get(h);
      if (!L.length && !(was && was[k])) continue;
      const S = stateOf(h, k);
      if (S.cd > 0) S.cd += lag;
      SIDES[k].update(dt, h, L, S, huntable(h) && G.mode === 'play', ALL[k]);   // (whether it may start anything new · everyone of that side)
    }
  }
}

// the foe to go for, for a scripted player who knows how each side is beaten (tools/group-sim)
export function wayTarget(live, h = players[0]){
  const s = states.get(h);
  if (!s) return null;
  const { purge: U, choir: C, turned: T, drill: D, pirate: R, trapper: N } = s, near = (L) => L.filter(e => live.includes(e)).sort((a, b) => flat(a.group.position, h.pos) - flat(b.group.position, h.pos))[0] || null;
  return near([U && U.H && (U.H.f && U.H.f.fronts ? U.H.f : U.H.a), C && C.song && C.song.e, T && T.B && T.B.e]) || near(D && D.K ? [...D.K.m, D.K.w] : R && R.K ? [R.K.thief] : R && R.J ? R.J.filter(j => j.up).map(j => j.e) : N && N.N ? N.N.map(n => n.e) : []);
}

export const habitOf = (e) => e.way && !e.converted && !e.champion && !e.warbringer && WAYS[e.way] ? WAYS[e.way].habit : null;

/* on its way somewhere it was sent (kit.js send): true with `out` set to a heading (0, 0: there) and its pace. Round the
   hero a step at a time if it was sent round them; otherwise straight, or along a route when something is in the way */
export function waySteer(e, dt, hp, out){
  const s = e.waySpot, p = e.group.position;
  if (!s) return false;
  let x = s.x, z = s.z;
  if (s.round){
    const cur = bearing(p, hp), want = bearing(s, hp);
    let diff = wrap(want - cur);
    if (s.turn && Math.abs(diff) > 2.2) diff = Math.abs(diff) * s.turn;   // (most of the way round: it keeps on the way it set off)
    if (Math.abs(diff) > 0.5){ const a = cur + clamp(diff, -0.7, 0.7), r = Math.max(flat(s, hp), 5); x = hp.x + Math.sin(a) * r; z = hp.z + Math.cos(a) * r; }
  } else {
    if ((s.reT = (s.reT || 0) - dt) <= 0){ s.reT = 0.5; s.path = navLineClear(p.x, p.z, x, z, 0) ? null : navRoute(p.x, p.z, x, z, 0, 1500); }
    if (s.path && s.path.length){
      if (s.path.length > 1 && Math.hypot(s.path[0][0] - p.x, s.path[0][1] - p.z) < 0.6) s.path.shift();
      x = s.path[0][0]; z = s.path[0][1];
    }
  }
  if (flat(p, s) < (s.near || 0.5)){ out.x = 0; out.z = 0; out.pace = 0; return true; }
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1;
  out.x = dx / d; out.z = dz / d; out.pace = s.pace || 1;
  return true;
}
// a gunner that keeps coming while it aims, fires and gets its breath back (habit.walkFire)
const LINE = (t) => t.ranged && !t.fly && !t.sniper && !t.grenade && !t.officer;
export const walksIn = (e, w) => !!w && w.walkIn > 0 && LINE(e.t);
export function walkOn(e, w, tx, tz, dist, dt){
  if (!walksIn(e, w) || dist <= w.walkIn || e.wayBusy || e.rooted) return;
  const v = w.walkFire * dt;
  e.group.position.x += tx * v; e.group.position.z += tz * v; e.walking = true;
}

// their officer (or whoever took over) is down. True: they have an answer of their own to it, so nobody runs
export function wayLeaderDown(e){
  const W = SIDES[e.way];
  if (!W || !W.leader || e.converted || e.net) return false;
  const r = W.radius, near = enemies.filter(o => o !== e && o.way === e.way && plays(o) && flat(o.group.position, e.group.position) < r);
  return W.leader(e, near, [...states.values()].map(s => s[e.way]).filter(Boolean));
}
// a blow that would kill it. how: { fin } a finishing blow. True: it isn't dead yet
export const wayFall = (e, how) => { const W = SIDES[e.way]; return !!(W && W.fall && !e.wayLast && plays(e) && W.fall(e, how)); };

/* the wire (net/foes.js): its mode, the number that goes with it, and * for the one in command */
export const waySent = (e) => e.way ? (e.wm || '') + (e.wa || '') + (e.wayLead ? '*' : '') : '';
export function wayHeard(e, s){
  if (!e.way) return;
  const m = /^([a-z]?)(-?\d*)(\*?)$/.exec(s || '');
  if (m){ e.wm = m[1]; e.wa = m[2] ? +m[2] : 0; e.wayLead = !!m[3]; }
}
// a co-op guest's blow on one its side keeps from harm: 2 it does nothing (and what to do instead is said) · 1 it can't kill
export const wayKeeps = (e) => e.way !== 'choir' ? 0 : e.wm === 'l' ? (hanging(e), 2) : e.wm === 'h' ? 1 : 0;

export function drawWays(dt){
  let any = false;
  for (const e of enemies){
    if (!e.way || !SIDES[e.way]) continue;
    any = true;
    const W = SIDES[e.way], m = e.dead || e.converted ? '' : e.wm || '';
    if (m !== (e.wmWas || '')){ const was = e.wmWas || ''; e.wmWas = m; e.wmAt = G.gt; W.enter(e, m, was); }
    if (!m && !e.waySet) continue;
    e.waySet = !!m;   // (one more pass after it ends, to let go of the pose)
    W.pose(e, m, dt, G.gt - (e.wmAt || 0));
  }
  if (any) for (const k of KEYS) if (SIDES[k].frame) SIDES[k].frame(dt);
  drawNet(); if (!any && drawn) netsAway();
  if (any || drawn) endMarks();   // (whatever none of them asked for this frame is put away)
  drawn = any;
}
let drawn = false;
