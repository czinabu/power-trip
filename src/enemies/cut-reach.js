// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A CUT GETS THERE WHEN IT COUNTS — a duellist's blow is judged at its cut's `hitK` (data/duel.js FOE_CUTS), and by then the
   arm was halfway through the stroke: the blade had already gone through whoever it was aimed at, so a parry looked like
   nothing had met it. Here the arm is paced by where the blade really is: it comes up to the body (or to the guard held
   out in front of it) exactly as the blow is judged, and only then goes on through. Stopped on your blade, it stays there
   while the blow holds (the hitstop) and is thrown off as the fight moves again. The clock of the strike is untouched, so
   the parry window and every tell are the same; only the arm's place along its own path is.
   Run last, on the body as it is posed this frame (enemies/ai.js). Only a duellist's cuts: a spin comes round with the
   whole body, and is paced by spinChop. */

import * as THREE from 'three';
import { G, player } from '../state.js';
import { crossBlades, foeBlade, knockWeapon } from '../player/jedi/clash.js';
import { hitReact } from './damage.js';
import { guardBlade, splitHolds } from '../player/jedi/two-blades.js';
import { playerPos } from '../player/helpers.js';
import { clamp } from '../utils.js';
import { putCut } from './cut-lay.js';

export const CUT_REACH = {
  body: 0.3,      // m from the middle of the body the blade has got to when nothing is in its way
  guard: 0.6,     // ...and when a guard or a parry is up: where that blade stands
  touch: 0.12, near: 0.6,   // m between the two blades: they have met; its nearest pass counts from here in
  tall: 2.05,     // m: how high up a body still counts (the hero's brow)
  stab: 0.55,     // a thrust points at you from the start: it has landed no sooner than this share of `most`, the arm run out
  most: 0.85,     // the stroke is never further along than this when it lands
  steps: 20, accel: 1.7,    // samples along the stroke; how it gathers pace on the way in
  flung: 0.5,     // s a parried weapon hangs out wide, unless it is needed to meet your next cut (enemies/duel.js guardPose)
  rock: 0.3,      // how hard the parry rocks the body back off your blade
  spin: 0.66,     // how far round a spinning cut is as its blade comes across you
};
const lerp = (a, b, k) => a + (b - a) * k;
const B = new THREE.Vector3(), T = new THREE.Vector3(), P = new THREE.Vector3(), AT = new THREE.Vector3();

// the arm `x` of the way along the stroke
function putArm(e, arc, x){
  if (arc.keys) return putCut(e, x);   // (drawn by its keys: cut-lay.js)
  const u = e.group.userData, a = arc.from.map((f, i) => lerp(f || 0, arc.to[i] || 0, x));
  if (u.staff){ u.staff.rotation.z = a[0]; u.staff.rotation.x = a[1]; }
  else if (u.weaponArm) u.weaponArm.rotation.set(a[0], a[2] || 0, a[1]);
}
// how near the blade is to the upright line of a body standing at `at`
function nearBody(e, at){
  if (!foeBlade(e, B, T)) return Infinity;
  let best = Infinity;
  for (let i = 0; i <= 10; i++){
    P.lerpVectors(B, T, i / 10);
    const y = P.y - at.y, dy = y < 0.15 ? 0.15 - y : y > CUT_REACH.tall ? y - CUT_REACH.tall : 0;
    best = Math.min(best, Math.hypot(P.x - at.x, P.z - at.z, dy));
  }
  return best;
}
/* how far along the stroke it first meets the blade you are holding in its way (your block stands where the cut comes in,
   data/blocks.js), null if it never does */
const HB = new THREE.Vector3(), HT = new THREE.Vector3(), seg = new THREE.Line3(), S = new THREE.Vector3();
function reachBlade(e, arc){
  const R = CUT_REACH; if (!guardBlade(e, HB, HT)) return null;
  seg.set(HB, HT); let best = R.near, bx = null;
  for (let i = 1; i <= R.steps * 2; i++){
    const x = i / R.steps / 2 * R.most;
    putArm(e, arc, x);
    if (!foeBlade(e, B, T)) return null;
    for (let j = 0; j <= 12; j++){ P.lerpVectors(B, T, j / 12); const d = seg.closestPointToPoint(P, true, S).distanceTo(P); if (d < best){ best = d; bx = x; } }
    if (best < R.touch) return bx;
  }
  return bx;
}
// how far along the stroke the blade first comes within `r` of `at` (its nearest, if it never does)
function reachOf(e, arc, at, r){
  const R = CUT_REACH; let best = Infinity, bx = 0.5;
  for (let i = arc.keys && e.plan && e.plan.cut === 'thrust' ? R.steps * R.stab : 0; i <= R.steps; i++){
    const x = i / R.steps * R.most;
    putArm(e, arc, x);
    const d = nearBody(e, at);
    if (d < r) return x;
    if (d < best){ best = d; bx = x; }
  }
  return bx;
}
// a co-op guest's: the host moves its arm, and only the crossing is this screen's own
export function holdCut(e){
  if (!e.held) return;
  if (G.hitstop > 0 && !e.dead) crossBlades(e); else e.held = null;
}
// `arc`: { from, to } of the cut it is making (enemies/duel.js cutArc), null for none. `at`: where whoever it is aimed at stands
export function paceCut(e, arc, at){
  const R = CUT_REACH, pl = e.plan || e.plain || (e.plain = {});   // (plain: a blow with no plan, a maul or a pike)
  if (e.cutLay) e.cutLay.again = arc && arc.keys ? again : null;
  if (at) pl.at = at;
  if (e.held){   // caught: held on your blade
    if (!(G.hitstop > 0) || e.dead || e.state === 'lock') return;
    if (e.held.arc) putArm(e, e.held.arc, reachBlade(e, e.held.arc) ?? reachOf(e, e.held.arc, playerPos(), R.guard));
    crossBlades(e);
    return;
  }
  if (e.state !== 'strike' || !arc || !at) return;
  const hitK = pl.hitK || 0.5, k = clamp(1 - Math.max(e.st, 0) / (e.swDur || 0.16), 0, 1);
  if (!e.struck){
    const mine = at === playerPos(), left = e.plan ? Math.max(0, (pl.lunge || 0) - (pl.lunged || 0)) : 0;   // (it has still to step in by this much)
    const g = e.group.position, d = Math.hypot(g.x - at.x, g.z - at.z) || 1;
    AT.set(at.x + (g.x - at.x) / d * left, at.y, at.z + (g.z - at.z) / d * left);
    const up = !mine || player.blockHeld || player.parryT > 0;
    pl.meet = (mine && up && (player.deflectAnim || splitHolds(e)) ? reachBlade(e, arc) : null) ?? reachOf(e, arc, AT, up ? R.guard : R.body);
    putArm(e, arc, pl.meet * Math.pow(Math.min(1, k / hitK), R.accel));
  } else if (pl.meet != null){
    const u = clamp((k - hitK) / (1 - hitK), 0, 1);
    putArm(e, arc, pl.meet + (1 - pl.meet) * (1 - (1 - u) * (1 - u)));
  }
}
// ...once more on the body as it is posed, before its hands and its other arm are set on the weapon (enemies/cut-lay.js layCut)
const LAID = { keys: true }, again = e => paceCut(e, LAID, (e.plan || e.plain || {}).at);
// a spinning cut: round far enough to be across you as it lands, and then the rest of the way
export const putSpin = (e, chop) => { if (e.cutLay && !e.held) e.cutLay.again = null; const m = CUT_REACH.spin; putCut(e, chop < m ? 0.5 * chop / m : 0.5 + 0.5 * (chop - m) / (1 - m)); };   // (its keys: the blade straight out as it comes across you)
export function spinChop(k, hitK){
  const m = CUT_REACH.spin;
  return k < hitK ? m * Math.pow(k / hitK, 1.35) : m + (1 - m) * (k - hitK) / (1 - hitK);
}

// a duellist's blow has been stopped on your blade: it holds there while the hitstop does, and only then goes `amt` wide
export function catchCut(e, arc, parried){ e.held = { arc }; e.thrown = !!parried; if (e.cutLay) e.cutLay.again = again; }
export function knockAfter(e, amt){ e.knockOff = amt; }
export function knockDue(e){
  if (G.hitstop > 0) return;
  e.held = null;
  if (e.knockOff){ knockWeapon(e, e.knockOff); e.knockOff = 0; }
  // PARRIED: the opening is seen. Its weapon goes wide off your blade and its shoulders rock back; what it can still
  // answer is as it was, and when it does the weapon has to come back in from there
  if (e.thrown){
    e.thrown = false;
    if (e.dead || e.state === 'lock') return;
    const pp = playerPos(), g = e.group.position;
    e.flungUntil = G.gt + CUT_REACH.flung;
    hitReact(e, { x: g.x - pp.x, z: g.z - pp.z }, CUT_REACH.rock);
  }
}
