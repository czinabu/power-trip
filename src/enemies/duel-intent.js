// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A DUELLIST DOES WITH ITS TURN (numbers and the rules in words: data/duel-intent.js): press you, swing round to your open
// side, or wait. The host decides for its foes; a co-op guest sees it in how they move and in the opening (net/foes.js).

import { INTENT } from '../data/duel-intent.js';
import { G, enemies, player, isGunner } from '../state.js';
import { rand } from '../utils.js';
import { sfx } from '../audio/sfx.js';
import { runOf } from './intercept.js';
import { room } from './duel-ground.js';
import { guardState } from '../player/jedi/guardline.js';

/* ---------------- what the hero is doing ---------------- */
// this screen's hero cut at nothing: a swing that ended, or gave way to the next, having touched nobody and met no blade
let swing = null, missAt = -9;
const touched = sw => !!(sw.cutSet && sw.cutSet.size || sw.met && sw.met.size || sw.duel && sw.duel.size);
export function watchSwings(){
  const sw = player.atkT > 0 ? player.swing : null;
  if (swing && swing !== sw && swing.applied && !swing.noHit && !touched(swing)) missAt = G.gt;
  swing = sw;
  if (missAt > G.gt) missAt = -9;   // (the clock starts again with a new run)
}
const gunner = h => h.local ? isGunner() : !!(h.mando || h.trooper);
// s it has been looking at a raised guard
export const guardHeld = hero => hero.local ? (gunner(hero) ? 0 : player.siegeT || 0) : hero.guardAt != null ? G.gt - hero.guardAt : 0;
function why(e, hero, dist, tx, tz){
  const W = INTENT.why, v = runOf(hero), local = hero.local;
  if (local && G.gt - missAt < W.miss && dist < W.near) return 'miss';
  if (guardHeld(hero) > W.turtle) return 'turtle';
  if (v && v.x * tx + v.z * tz > W.back) return 'back';
  return 'own';
}
// the side of him (as he sees it) his guard isn't on: 1 his left, -1 his right, 0 can't say. (guardState: [line, turning to, …], R 0 · L 1)
function openSide(hero){
  const g = hero.local ? (player.blockHeld && !isGunner() ? guardState() : null) : hero.guardNet, l = g ? g[1] >= 0 ? g[1] : g[0] : -1;
  return l === 0 ? 1 : l === 1 ? -1 : 0;
}

/* ---------------- what it makes of it ---------------- */
const rankOf = e => INTENT.rank[e.rank] || INTENT.rank.adept;
const mixes = e => !(INTENT.form[e.ff] || INTENT.form.niman).wait && Math.random() < (e.champion ? INTENT.rank.master : rankOf(e)).both;   // (a named foe mixes the two as a master does; Soresu never comes on unasked)
const may = (e, hero) => !!e.ff && !e.fin && !e.packCadence && !e.sparring && !e.dummy && !e.converted && !e.wayBusy && !e.goal && !G.training && !hero.down;
export const pressing = e => !!(e.press && e.press.until > G.gt || e.plan && e.plan.press);
const alone = (e, hero) => !enemies.some(o => o !== e && !o.dead && o.hero === hero && pressing(o));
const cutsOf = e => { const [a, b] = rankOf(e).cuts; return G.diff === 'padawan' ? 2 : a + ((Math.random() * (b - a + 1)) | 0); };
const done = e => { e.plot = null; e.plotNext = G.gt + rand(INTENT.rest[0], INTENT.rest[1]); };

function press(e, line = null, w = 'own'){
  done(e);
  e.press = { until: G.gt + INTENT.press.life, cuts: cutsOf(e), line, w };
  e.measT = 0; e.pressN = (e.pressN || 0) + 1;
  if (!e.hero || e.hero.local) sfx(300, 0.2, 'sawtooth', 0.03, 620);   // the blade's hum rises as it comes on
}
/* one frame of the beat it measures you in (ai.js; e.measT: enemies/duel.js measuring). (tx, tz): toward the hero.
   Returns the way round it is swinging (1 or -1: strafe.js), or 0 */
export function plotTurn(e, dt, dist, hero, tx, tz){
  if (!may(e, hero)){ e.plot = null; return 0; }
  const F = INTENT.form[e.ff] || INTENT.form.niman, k = rankOf(e).mul * (INTENT.diff[G.diff] ?? 1);
  if (e.plotNext > G.gt + INTENT.rest[1] + 1) e.plotNext = 0;   // (a new run's clock)
  let P = e.plot;
  if (P && P.kind === 'circle') return swingRound(e, P, dt, tx, tz);
  if (!P){ P = e.plot = { kind: 'look', rolled: {} }; if (F.wait) e.measT += rand(F.wait[0], F.wait[1]); }
  if (G.gt < (e.plotNext || 0)) return 0;
  // each reason is weighed once a turn, as it shows
  const w = why(e, hero, dist, tx, tz);
  if (!P.rolled[w]){
    P.rolled[w] = true;
    if (Math.random() < F.press[w] * k * (w === 'back' && gunner(hero) ? INTENT.gunner : 1) && alone(e, hero)){ press(e, null, w); return 0; }
  }
  if (!P.round){
    P.round = true;
    if (Math.random() < F.circle * k){
      let s = openSide(hero) || (Math.random() < 0.5 ? 1 : -1);
      if (!clear(e, s, tx, tz)) s = clear(e, -s, tx, tz) ? -s : 0;
      if (s){ e.plot = { kind: 'circle', s, t: 0, swept: 0, a: Math.atan2(tx, tz), hit: e.blockAt }; e.circleN = (e.circleN || 0) + 1; e.measT = INTENT.circle.time; return s; }
    }
  }
  return 0;
}
// (side 1 runs along (-tz, tx): to the left of a hero who faces it)
const clear = (e, s, tx, tz) => { const p = e.group.position; return room(e, p.x - tz * s * 0.9, p.z + tx * s * 0.9); };
function swingRound(e, P, dt, tx, tz){
  const a = Math.atan2(tx, tz);
  P.t += dt; P.swept += Math.abs(Math.atan2(Math.sin(a - P.a), Math.cos(a - P.a))); P.a = a;
  if (e.blockAt !== P.hit){ done(e); e.measT = 0.25; return 0; }   // you struck first: that is the end of it
  if (P.swept < INTENT.circle.arc * Math.PI / 180 && P.t < INTENT.circle.time && clear(e, P.s, tx, tz)){ e.measT = Math.max(e.measT, dt * 2); return P.s; }
  const line = P.s > 0 ? 'L' : 'R';
  if (mixes(e) && alone(e, e.hero)) press(e, line);
  else { done(e); e.measT = 0; e.press = { until: G.gt + INTENT.press.life, cuts: 0, line }; }
  return 0;
}
/* what it had in mind, as it commits to its first cut (enemies/duel.js planAttack): { cuts, line } or null. cuts 0: only the side */
export function takePlot(e){
  const p = e.press; e.press = null; e.plot = null;
  return p && p.until > G.gt && p.until < G.gt + INTENT.press.life + 1 ? p : null;
}
