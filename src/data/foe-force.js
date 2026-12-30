// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GAP BETWEEN YOU (Caleb, 2026-12-30): a Push or a Pull moves someone only as far as your Force Level is above theirs.
//  · whoever has no Force is level 0, so your whole level tells: they stumble as the game starts and fly near its end
//  · an acolyte, an Inquisitor or a Sith has a level of his own, by rank, and the shove lands as hard as one from a hero of
//    the levels between you (data/force-level.js POWER_GROWTH push)
//  · at your level or above he braces behind the blade and gives a little ground (FORCE_FOES.brace.give): never nothing
// A Repulse throws by the same rule (what it does to their health is not touched), and a man is lifted (Grasp) only when you are
// `lift` levels above him. Size still counts on top: a brute is as heavy as he was. Two players' duel has no gap.
// smoke:force-climb holds it to that.

import { G } from '../state.js';
import { forceLevel, growPower } from './force-level.js';

export const FOE_FORCE = {
  rank: { initiate: 1, adept: 2, knight: 5, master: 8 },   // (data/foe-forms.js RANKS)
  named: 1,                                                // a named one, on top of his rank
  sith: { 'DARTH VEXIS': 12, 'DARTH KHAREL': 12 },         // always above you
  broken: 0.5,                                             // guard broken, reeling: this share of it is left
  lift: 4,
  resist: 4,                                               // the knock of a shove that is resisted (enemies/brace.js reads it, a co-op host too)
};
// a foe's Force Level: 0 for everyone who isn't a Force user (a MagnaGuard's staff is only a staff)
export function foeForce(e){
  if (e.sparring) return 0;
  const S = FOE_FORCE.sith[e.look], own = S || (e.type === 'acolyte' ? (FOE_FORCE.rank[e.rank] ?? 2) + (e.champion ? FOE_FORCE.named : 0) : 0);
  return e.state === 'stagger' ? own * FOE_FORCE.broken : own;
}
export const forceGap = (e) => forceLevel() - foeForce(e);
const shoveAt = (lv) => growPower('push', { knock: 1 }, lv).knock;
// how hard a shove of `knock` lands on this foe
export function gapKnock(e, knock){
  const f = G.duel ? 0 : foeForce(e);
  if (!f) return knock;
  const lv = forceLevel(), gap = lv - f;
  return gap <= 0 ? FOE_FORCE.resist : Math.max(FOE_FORCE.resist + 0.1, knock * shoveAt(Math.max(1, gap)) / shoveAt(lv));
}
export const resisted = (power, knock) => (power === 'push' || power === 'pull' || power === 'repulse') && knock <= FOE_FORCE.resist;
export const canLift = (e) => { const f = foeForce(e); return !f || forceLevel() - f >= FOE_FORCE.lift; };
