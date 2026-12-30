// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAY ROUND — between two cuts, and from a cut back to the guard, the blade has to get from one line to another that may lie half a
   turn away. The shortest way is as often as not through his neck or his back, and the test that keeps the blade out of him
   (saber.js keepClear) then threw it from one side of the head to the other in a frame. Or it lays the blade back over the sword arm, where no
   wrist holds it. Here the way is picked before it sets off: straight there, or by one or two of the lines a swordsman turns a blade
   through (over the crown, out to a side, past the shin, through the front), whichever is shortest, keeps the blade off him all along
   and stays in his hand. */
import * as THREE from 'three';
import { slerpDir } from './ik.js';
import { DIM } from '../model/rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z).normalize();
const LINES = [V(0, 1, -0.05), V(-0.7, 0.72, 0), V(0.7, 0.72, 0), V(-1, 0.1, 0.1), V(1, 0.1, 0.1), V(0, 0.25, 0.97), V(-0.7, 0.25, 0.68), V(0.7, 0.25, 0.68), V(-0.75, -0.6, 0.2), V(0.75, -0.6, 0.2), V(0, -0.5, 0.86), V(0, 0.92, 0.38)];
const STAFF_LINES = [...LINES, V(0, 0.5, -0.87), V(0, 0.77, -0.64)];   // (…and laid back over the shoulder, for the saber staff: stood up, its other end is in the floor)
const WAY = { body: 45, floor: 8, low: -1.25, staff: -1.05, rev: { floor: 20, low: -1.1, lean: 0.28 }, steps: 9, blade: [0.2, 0.5, 0.8, 1.1, 1.4], far: 2.4, long: 0.8 };   // what it costs: a metre of blade in him, on average; under the floor; and each radian past `far`, on top of its own length. (A blade held in reverse hangs: it is the one that finds the floor, the more so ahead of him, where he leans)
// how the fist rises on the way when the blade goes over the crown, stays low when it goes past the shin, and carries a blade held in reverse across, hanging
const LIFT = [null, new THREE.Vector3(0, 0.24, -0.1), new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0, 0.3, 0)], CARRY = 3;
const turn = (a, b) => Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
/* THE HAND: a blade held forward stands 40 to 100 degrees off the forearm (0: it runs on along it), one held in reverse 70 to 180; and the forearm
   turns over so far and no further (`turn`), so held forward the blade can't come round to the side the elbow points to, nor held in reverse
   to the side away from it. What each step costs past that: the square of how many times `over` it is, for the best of three elbows hanging as
   they do. A second hand, `down` the hilt, holds it more loosely (`slack`) */
const D = Math.PI / 180, HAND = { near: 40 * D, most: 95 * D, least: 60 * D, turn: 100 * D, over: 20 * D, top: 12, cost: 2, fist: 0.138, down: 0.15, slack: 25 * D, elbows: [V(0.1, -1, 0), V(0.55, -0.8, -0.25), V(0.9, -0.5, -0.1)] };
const arms = () => HAND.elbows.map(() => Object.assign(new THREE.Vector3(), { side: new THREE.Vector3() }));   // (each forearm, and the side of it its elbow points to)
const FORE = Array.from({ length: (WAY.steps - 1) * LIFT.length }, arms), _F2 = arms(), _S = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Vector3(), _e = new THREE.Vector3();
// the forearm of a hand at `h`, elbow hanging each of the ways it does
function forearm(h, side, F){
  const { upper: U, fore: L } = DIM; _u.copy(h).sub(_S.set(DIM.shX * side, DIM.shY, 0));
  const r = THREE.MathUtils.clamp(_u.length() - HAND.fist, 0.25, U + L - 0.004), x = (U * U - L * L + r * r) / (2 * r), y = Math.sqrt(Math.max(0, U * U - x * x)); _u.normalize();
  HAND.elbows.forEach((p, i) => { _q.set(p.x * side, p.y, p.z).addScaledVector(_u, -(p.x * side * _u.x + p.y * _u.y + p.z * _u.z)).normalize(); _e.copy(_u).multiplyScalar(x).addScaledVector(_q, y); F[i].copy(_u).multiplyScalar(r).sub(_e).normalize(); F[i].side.copy(_q).addScaledVector(F[i], -_q.dot(F[i])).normalize(); });
  return F;
}
function forearms(ha, hb, side){
  FORE.forEach((F, n) => { const t = ((n / LIFT.length | 0) + 1) / WAY.steps, l = LIFT[n % LIFT.length]; _p.lerpVectors(ha, hb, t); if (l) _p.addScaledVector(l, Math.sin(Math.PI * t)); forearm(_p, side, F); });
}
function inHand(F, d, rev, slack = 0){
  let o = 9;
  for (const f of F){
    const a = Math.acos(THREE.MathUtils.clamp(f.dot(d), -1, 1)), s = Math.sin(a), round = Math.acos(THREE.MathUtils.clamp(d.dot(f.side) / Math.max(s, 0.1), -1, 1));
    o = Math.min(o, Math.max(rev ? HAND.least - a : Math.max(a - HAND.most, HAND.near - a), (rev ? round - HAND.turn : Math.PI - HAND.turn - round) * s));
  }
  o = (o - slack) / HAND.over;
  return o > 0 ? Math.min(HAND.top, o * o) * HAND.cost : 0;
}
const _d = new THREE.Vector3(), _h = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3();

// the blade `t` of the way from a to b by way of `via` (a list of directions, or null: straight there)
export function goRound(a, via, b, t, out){
  if (!via || !via.length) return slerpDir(a, b, t, out);
  let all = 0, was = a; for (const v of via){ all += turn(was, v); was = v; } all += turn(was, b);
  let left = all * t; was = a;
  for (const v of via){ const l = turn(was, v); if (left < l) return slerpDir(was, v, left / l, out); left -= l; was = v; }
  return slerpDir(was, b, Math.min(1, left / Math.max(1e-3, turn(was, b))), out);
}
/* the way from blade a (the fist at ha) to blade b (at hb). `depth(p, out)`: how deep a point stands in his body · `far`: a saber staff, whose
   other blade leaves the far end of the hilt · `rev`: held in the reverse grip · `side`: 1 the sword hand, -1 the other · `two`: the other
   hand is on the hilt all the way. Returns the lines it goes by, and `lift`, how far the fist leaves its own way in the middle of it (or null) */
const lifted = via => via.some(v => v.y > 0.6 && v.z < 0.1) ? 1 : via.some(v => v.y < -0.55) ? 2 : 0;
export function wayRound(a, b, ha, hb, depth, far, rev, side = 1, two = false){
  let best = null, lo = Infinity, how = 0; forearms(ha, hb, side);
  const { floor, low: ground, lean = 0 } = rev ? WAY.rev : WAY;
  const cost = (via, up) => {
    let len = 0, was = a; for (const v of via){ len += turn(was, v); was = v; } len += turn(was, b);
    const lift = LIFT[up]; let c = len + Math.max(0, len - WAY.far) * WAY.long;
    for (let i = 1; i < WAY.steps && c < lo; i++){
      const t = i / WAY.steps; goRound(a, via, b, t, _d); _h.lerpVectors(ha, hb, t); if (lift) _h.addScaledVector(lift, Math.sin(Math.PI * t));
      let worst = 0, low = 0;
      if (far) for (const s of WAY.blade) worst = Math.max(worst, depth(_p.copy(_h).addScaledVector(_d, -s - 0.4), _n));
      if (far) low = Math.max(0, WAY.staff - _p.y);
      for (const s of WAY.blade) worst = Math.max(worst, depth(_p.copy(_h).addScaledVector(_d, s), _n));
      c += (WAY.body * worst + floor * Math.max(low, ground + lean * Math.max(0, _p.z) - _p.y) + inHand(FORE[(i - 1) * LIFT.length + up], _d, rev) + (two ? inHand(forearm(_p.copy(_h).addScaledVector(_d, -HAND.down), -side, _F2), _d, false, HAND.slack) : 0)) / WAY.steps;
    }
    return c;
  };
  const go = via => { const up = lifted(via); for (const u of rev && up !== 1 ? [up, CARRY] : [up]){ const c = cost(via, u); if (c < lo){ lo = c; best = via; how = u; } } };
  go([]);
  if (lo > turn(a, b) + 0.05 || turn(a, b) > 2.6){
    const L = far ? STAFF_LINES : LINES;
    for (const v of L) go([v]);
    for (const v of L) for (const w of L) if (v !== w && turn(v, w) < 2.3) go([v, w]);
  }
  best.lift = LIFT[how];
  return best;
}

/* THE WHEEL: the saber staff turned once round in front of him on its way into the chamber (data/poses.js SWING_SPINS twirl). Up, out past the weapon
   side, down past his knees and up by the off shoulder, for a cut from that side (`side` 1); the other way round for one from the weapon side. It
   sets off from whichever of those the blade is nearest; when the way to the next would go through him, by way of behind him from his hip and
   over the crown from anywhere else */
const RING = [V(0, 1, 0.15), V(1, 0.1, 0.3), V(0, -0.8, 0.6), V(-1, 0.1, 0.3)], BEHIND = V(0.1, 0.35, -0.93);
export const WHEEL = { ease: 1.4, reach: new THREE.Vector3(0, 0.14, 0.24), through: 1.75 };   // ease: how evenly it turns; reach: how far out in front of him the fist goes with it
export function wheelBy(from, hand, side){
  const ring = side > 0 ? RING : [RING[0], RING[3], RING[2], RING[1]], by = [];
  let at = 0; ring.forEach((v, i) => { if (v.dot(from) > ring[at].dot(from)) at = i; });
  for (let i = at === 3 ? 0 : at + 1; i < 4; i++) by.push(ring[i]);
  if (at !== 3 && by.length === 3 && turn(from, by[0]) > WHEEL.through) by.unshift(hand.x > 0.2 && hand.y < 0.2 ? BEHIND : ring[0]);
  by.lift = WHEEL.reach;
  return by;
}
