// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STANDING ABOUT, on the troopers' body: foes, the squad, the people a mission saves (data/idles.js FOE_*, the clock is
// player/anim/idling.js). Laid over enemies/upper.js, which runs it:
//   · the weight goes from one leg to the other, the hips over it and the feet planted (enemies/gait.js reads idleBody)
//   · AT EASE, with nobody to fight, a rifle dips, and now and then there's a small move: a look behind, a stretch of the
//     neck, a hand to the comms, the rifle turned up to be checked; a droid's servo catches; a child bounces on its toes
//   · squared up to somebody it stands ready (enemies/ready.js), and waiting, only the weight and a roll of the neck: nothing that could be taken for a blow
// Who is at ease: o.atEase where the owner says (the squad with no foe: allies/squad.js; a guard who hasn't seen you:
// enemies/ai.js). A foe is not unless told so; anyone with no state at all (a figure in a scene, a civilian)
// is, while it has nobody in its sights. o.idle = false: none of this (somebody whose owner poses all of it: game/throne.js)
// A saber foe's free hand is its form's (enemies/foestance.js), a shield's or a staff's stays on it: those are left alone.

import * as THREE from 'three';
import { G } from '../state.js';
import { WEIGHT, FOE_EASE, FOE_MOVES, FOE_READY } from '../data/idles.js';
import { newIdle, stepWeight, stepMoves, dropMove } from '../player/anim/idling.js';
import { reachPose } from './mesh.js';
import { stepReady } from './ready.js';
import { stepRest } from './rest.js';

const ease = (cur, want, dt, rate) => cur + (want - cur) * (1 - Math.exp(-rate * dt));
const DROID = { b1: 1, magna: 1 }, HEAVY = { heavy: 1, magistrate: 1, commander: 1, marshal: 1 };
const LIGHT = { magna: 0.5, b1: 0, officer: 0.7, heavy: 1.2 };   // how much of the weight's shift each shows (a B1 stands like a rack)
const STANDS = { chase: 1, idle: 1, think: 1, intro: 1, move: 1 };   // the states that are only standing there
const SHOULDER = 1.74;   // (in the body's space, which data/idles.js places hands in: the arms hang on the chest, whose own zero is higher)

export function kindOf(u){
  if (u.civ) return u.armSwing && u.armSwing[0] > 0.8 ? 'child' : 'civ';
  return DROID[u.model] ? 'droid' : HEAVY[u.model] ? 'heavy' : u.rifle && u['arm:L'] && u['arm:R'] ? 'gun' : 'free';
}
export const atEase = (o, aim, civ) => o.atEase ?? (o.state === undefined && (!aim || !!civ));

// the arms it may move, as they were built: a rifleman's two and his rifle, or a civilian's
function build(u, kind){
  const arm = (n) => { const a = u[n], f = u['fore:' + n]; return a && f ? { a, f, home: a.parent, q: a.quaternion.clone(), fx: f.rotation.x } : null; };
  if (kind === 'gun'){
    const L = arm('arm:L'), R = arm('arm:R'), g = u.rifle;
    if (!L || !R || g.parent !== L.a.parent || g.parent !== R.a.parent) return null;
    return { gun: { g, home: g.parent, p: g.position.clone(), q: g.quaternion.clone() }, L, R };
  }
  if (u.civ){ const L = arm('offArm'), R = arm('offArmR'); return L && R ? { gun: null, L, R } : null; }
  return null;
}

/* once a frame, before the chest and the head are set: what they add, or null. on: its body is its own (not down, not held) */
export function stepIdle(o, u, dt, on, aim){
  const I = o.idling || (o.idling = { ...newIdle(), kind: kindOf(u), arms: undefined, still: 0, low: 0, calmT: 0, on: 0 });
  if (I.arms === undefined) I.arms = build(u, I.kind);
  if (o.idle === false) on = false;
  const L = o.legs, sp = L ? Math.hypot(L.vx, L.vz) : 0, calm = atEase(o, aim, u.civ);
  stepReady(I, o, u, dt, on && o.idle !== false, calm, sp);
  const T = stepRest(I, o, u, dt, on, calm, sp); if (T.k > 0) o.readyStance = Math.max(o.readyStance, T.k * T.feet);   // (how it holds what it carries, with nobody to fight)
  const stands = on && !o.held && (o.state === undefined || STANDS[o.state]) && !(o.kneelOne > 0.02) && !(o.stateT < 0);
  I.still = ease(I.still, stands && sp < 0.35 ? 1 : 0, dt, stands ? 2.5 : 10);
  I.calmT = calm && on ? I.calmT + dt : 0;
  if (I.still > 0.01) stepWeight(I, dt);
  I.sway = I.still * (LIGHT[u.model] ?? 1) * (calm ? 1 : WEIGHT.ready * (1 - (o.stk || 0)));
  const free = I.still > 0.6 && !u.talk && !o.cw && !G.cutscene;
  const list = calm ? FOE_MOVES : FOE_READY;
  if (I.was !== calm){ I.was = calm; if (I.m) I.k = Math.min(I.k, 0.99); }
  const own = I.m && !list.includes(I.m);   // (alarmed in the middle of one: let go of it)
  const P = stepMoves(I, dt, list, m => m.by.includes(I.kind) && ((!m.L && !m.R) || !!I.arms) && !(T.k > 0 && m.gun < 0), !calm ? FOE_EASE.ready : u.civ ? FOE_EASE.civ : FOE_EASE.every, free && !own);
  // the rifle comes down once there has been nobody to point it at for a moment, and up at once
  const low = o.level ? -o.level : I.kind === 'gun' && I.calmT > FOE_EASE.after && !(T.k > 0) ? (sp > 0.35 ? FOE_EASE.lowMove : FOE_EASE.low) : 0;
  I.low = ease(I.low, low, dt, low > I.low ? 2.5 : 12);
  return I;
}
// for the legs (enemies/gait.js): the hips' [shift, roll, drop], in model units, or null
const _b = [0, 0, 0];
export function idleBody(o, hip){
  const I = o.idling;
  if (!I || !(I.sway > 0.004 || I.P.dip > 1e-4)) return null;
  const s = I.s * I.sway, r = s * WEIGHT.roll;
  _b[0] = s * WEIGHT.x + r * hip; _b[1] = r; _b[2] = Math.abs(s) * 0.008 + I.P.dip;   // (the roll turns about the ground: the hips are brought back over it)
  return _b;
}
export const chestBack = (I) => -I.s * I.sway * WEIGHT.roll * 1.5;   // the shoulders tip the other way over the hips

/* the hands, after enemies/upper.js has swung the arms */
const _x = new THREE.Vector3(1, 0, 0), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _t = new THREE.Vector3(), out = { b: 0 };
const _p = new THREE.Vector3();
export function idleArms(o, u, I){
  const A = I.arms; if (!A) return;
  const P = I.P, dip = A.gun ? I.low + P.gun - I.rk * (I.R ? I.R.lean : 0) : 0, way = o.raise || o.limp || o.slack || o.stoop || (u.wayPose && u.wayPose.on);
  const busy = !way && (Math.abs(dip) > 1e-4 || P.R.k > 1e-3 || P.L.k > 1e-3);
  if (way){ if (I.on) put(A); I.on = 0; I.low = 0; dropMove(I); return; }   // (a side's own way has the arms: enemies/ways/pose.js)
  if (!busy && !I.on){ if (!A.gun && !o.cw) for (const h of [A.L, A.R]) if (whole(h)) h.f.rotation.x = h.fx; return; }
  if (A.gun) put(A); else for (const h of [A.L, A.R]) if (whole(h)) h.f.rotation.x = h.fx;
  I.on = busy ? 1 : 0;
  if (!busy) return;
  if (dip){   // the rifle and both arms turn together about the shoulders, so the hands never leave it
    _q.setFromAxisAngle(_x, dip);
    const G = A.gun, y = A.R.a.position.y;
    if (G.g.parent === G.home && !G.g.userData.cut){ _p.copy(G.p); _p.y -= y; G.g.position.copy(_p.applyQuaternion(_q)); G.g.position.y += y; G.g.quaternion.multiplyQuaternions(_q, G.q); }
    for (const h of [A.L, A.R]) if (whole(h)) h.a.quaternion.premultiply(_q);
  }
  for (const [h, H, s] of [[A.R, P.R, 1], [A.L, P.L, -1]]){
    if (!(H.k > 1e-3) || !whole(h)) continue;
    _t.fromArray(H.at); _t.y += h.a.position.y - SHOULDER;
    reachPose(h.a.position, _t, -0.9 * s, out, _r);
    h.a.quaternion.slerp(_r, H.k); h.f.rotation.x += (-out.b - h.f.rotation.x) * H.k;
  }
}
const whole = (h) => h.a.parent === h.home && !h.a.userData.cut && h.f.parent === h.a;
function put(A){
  for (const h of [A.L, A.R]) if (whole(h)){ h.a.quaternion.copy(h.q); h.f.rotation.x = h.fx; }
  const G = A.gun; if (G && G.g.parent === G.home && !G.g.userData.cut){ G.g.position.copy(G.p); G.g.quaternion.copy(G.q); }
}
