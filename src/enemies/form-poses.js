// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FOE'S STANCE IS THE HERO'S: a duellist in a form stands, guards, blocks and runs in the very poses the hero does in it,
// read from the hero's own data and never copied: the stance and which hands are on the hilt from data/poses.js SABER_GUARDS,
// the blocks from data/blocks.js (nine directions a form), the run from data/form-runs.js. So a pose redrawn there is redrawn
// on every foe too. Here they are only put into the foe body's terms; enemies/foestance.js plays them.
// (+x is the weapon side on both bodies. They face each other, so a foe's stance is seen as in a mirror.)

import * as THREE from 'three';
import { SABER_GUARDS } from '../data/poses.js';
import { FORM_RUNS } from '../data/form-runs.js';
import { FOE_STANCE, HERO_POSES, TWO_HAND } from '../data/foe-stances.js';
import { FOLLOW } from '../player/anim/saber.js';
import { blockCover } from '../player/anim/blocks.js';
import { DIM } from '../player/model/rig.js';

const V = a => a.isVector3 ? a.clone() : new THREE.Vector3(...a), clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const POLE = [0.55, -0.8, -0.25], OFF_POLE = [-0.55, -0.8, -0.25];
const SPARE = { hand: [-0.2, -0.22, 0.36] };   // (two hands on the hilt, and it is held where the second can't come: that one waits by the ribs)
const gripOf = ff => FOE_STANCE[ff] && FOE_STANCE[ff].grip === 'reverse' ? 'reverse' : 'regular';
const guardsOf = ff => FOE_STANCE[ff] && FOE_STANCE[ff].hero !== false && (SABER_GUARDS[gripOf(ff)][ff] || null);

// a hand from the hero's chest joint to the point midway between the foe's shoulders (whose arms are a little longer)
const place = h => { const p = V(h); p.y -= DIM.shY; p.z *= HERO_POSES.reach; return p; };
// the hero's chest comes round after hands gone far to one side (player/anim/saber.js `follow`), so both reach the hilt: the same here
const Y = new THREE.Vector3(0, 1, 0), HILT = 0.15;
function follow(h, b, two){
  if (h.y > 0.6) return 0;
  const past = (x, z) => Math.max(0, Math.atan2(x, Math.max(z, 0.12)) - FOLLOW.from);
  return (two ? Math.min(FOLLOW.backMost, past(h.x - b.x * HILT, h.z - b.z * HILT) * FOLLOW.backK) : 0) - Math.min(FOLLOW.most, past(-h.x, h.z) * FOLLOW.k);
}
// (a foe is broader: its chest comes round a little more where that is what brings the off hand to the hilt, and at the last the
// hilt comes in a hand's breadth to it)
const OFF_AT = new THREE.Vector3(-0.31, 0, 0), MOST = 1, DRAW = 0.14;
function reachRound(h, b, turn){
  const far = t => place(h).addScaledVector(b, -TWO_HAND.at[1]).applyAxisAngle(Y, -t).distanceTo(OFF_AT) - TWO_HAND.reach + 0.04, x = h.x;
  for (let t = turn; t <= MOST; t += 0.04) if (far(t) < 0) return t;
  for (h.x -= 0.02; x - h.x <= DRAW; h.x -= 0.02) if (far(MOST) < 0) return MOST;
  h.x = x; return turn;
}
function pose(p, two, off, offBlade){
  const h = V(p.hand), b = V(p.blade).normalize(); let turn = offBlade ? 0 : follow(h, b, two);
  if (two) turn = reachRound(h, b, turn);
  h.applyAxisAngle(Y, -turn); b.applyAxisAngle(Y, -turn);
  return { hand: place(h), blade: b, pole: V(p.pole || POLE).normalize(), two: !!two, twist: (p.twist || 0) + turn, lean: p.lean || 0,
    off: off ? place(off.hand) : null, offPole: V(off && off.pole || OFF_POLE).normalize(), offBlade: offBlade ? V(offBlade).normalize() : null };
}
const slerp = (() => { const q = new THREE.Quaternion(), i = new THREE.Quaternion(); return (a, b, k) => a.clone().applyQuaternion(i.identity().slerp(q.setFromUnitVectors(a, b), k)).normalize(); })();
// `a` drawn `k` of the way to `b`; what the hands hold is `b`'s
function between(a, b, k){
  const m = (x, y) => x + (y - x) * k;
  return { hand: a.hand.clone().lerp(b.hand, k), blade: slerp(a.blade, b.blade, k), pole: a.pole.clone().lerp(b.pole, k).normalize(), two: b.two, twist: m(a.twist, b.twist), lean: m(a.lean, b.lean),
    off: a.off && b.off ? a.off.clone().lerp(b.off, k) : b.off || a.off, offPole: a.offPole.clone().lerp(b.offPole, k).normalize(), offBlade: a.offBlade && b.offBlade ? slerp(a.offBlade, b.offBlade, k) : b.offBlade };
}
/* a pose of the hero's on its way into the stance (enemies/salute.js): `u` of the way there, 0..1, it takes on what the foe's body does to that
   stance (pose, above): the chest brought further round, and the hilt in to the other hand */
const settled = {}, _rh = new THREE.Vector3();
export const readyGuard = ff => { const G = guardsOf(ff); return G && G.ready; };
export function onFoe(ff, r, u, out){
  const R = readyGuard(ff), P = formPose(ff, 'ready');
  const D = settled[ff] || (settled[ff] = (() => { const turn = P.twist - (R.twist || 0) - (R.torso || 0); return { turn, off: P.hand.clone().sub(place(V(R.hand).applyAxisAngle(Y, -turn))) }; })());
  const turn = D.turn * u;
  out.hand = place(_rh.copy(r.hand).applyAxisAngle(Y, -turn)).addScaledVector(D.off, u);
  out.blade = r.blade.clone().applyAxisAngle(Y, -turn).normalize(); out.pole = r.pole.clone().normalize(); out.two = r.two;
  out.twist = r.twist + turn + (R.torso || 0) * u; out.lean = r.lean;
  out.off = place(r.off.hand); out.offPole = r.off.pole.clone().normalize(); out.offBlade = P.offBlade ? r.offBlade.clone().normalize() : null;
  return out;
}
const made = {};
/* `kind`: 'ready' (squared up, or standing about), 'guard' (watching a line) or 'block' (out on it), and `dir` one of the nine
   directions of data/blocks.js, as whoever it faces sees them. null: a form the hero has no guard for */
export function formPose(ff, kind, dir = 'H'){
  const key = ff + kind + (kind === 'ready' ? '' : dir);
  if (key in made) return made[key];
  const G = guardsOf(ff); if (!G) return made[key] = null;
  const R = G.ready;
  if (kind === 'ready'){ const p = pose(R, R.two, R.offFight || R.off, R.offBlade); p.twist += R.torso || 0; return made[key] = p; }
  if (kind === 'guard') return made[key] = between(formPose(ff, 'ready'), formPose(ff, 'block', dir), HERO_POSES.guard);
  const pair = ff === 'jarkai', C = blockCover(gripOf(ff), ff, dir, pair ? gripOf(ff) : null), B = G.block;
  return made[key] = pose(C, B.two, C.off || B.off || R.offFight || R.off || SPARE, C.off && C.off.blade);
}

const RUN = {}, out = { hand: new THREE.Vector3(), blade: new THREE.Vector3(), pole: new THREE.Vector3(), two: false, twist: 0, lean: 0, off: new THREE.Vector3(), offPole: new THREE.Vector3(), offBlade: null };
const _ob = new THREE.Vector3(), AT = 0.83, FULL = 5.5;   // (when in the stride the saber hand is furthest forward: player/anim/runs.js · m/s the arms swing all the way at)
/* the run: the arms swung through the stride (`cyc`, 0..1) between the form's two ends, as player/anim/runs.js runArmsOf */
export function formRun(ff, cyc, speed){
  if (!guardsOf(ff) || !FORM_RUNS[ff]) return null;
  let S = RUN[ff];
  if (!S){
    const A = FORM_RUNS[ff].arms, P = A[gripOf(ff)] || A.regular; if (!P) return null;
    S = RUN[ff] = { f: pose(P.f, P.f.two, P.f.off, P.f.offBlade), b: pose(P.b, P.f.two, P.b.off, P.b.offBlade), drag: FORM_RUNS[ff].drag || 0, beat: FORM_RUNS[ff].beat || 0 };
  }
  const amp = 0.4 + 0.6 * clamp01(speed / FULL), T = Math.PI * 2, at = lag => 0.5 - 0.5 * amp * Math.cos(T * (cyc - AT - lag)), t = at(0), tb = at(S.drag), up = S.beat * amp * Math.cos(2 * T * (cyc - AT - 0.06));
  out.hand.lerpVectors(S.f.hand, S.b.hand, t); out.hand.y += up;
  out.blade.lerpVectors(S.f.blade, S.b.blade, tb).normalize(); out.pole.lerpVectors(S.f.pole, S.b.pole, t).normalize();
  out.off.lerpVectors(S.f.off, S.b.off, t); out.off.y += up; out.offPole.lerpVectors(S.f.offPole, S.b.offPole, t).normalize();
  out.offBlade = S.f.offBlade ? _ob.lerpVectors(S.f.offBlade, S.b.offBlade, tb).normalize() : null;
  out.two = S.f.two; out.twist = S.f.twist;
  return out;
}
