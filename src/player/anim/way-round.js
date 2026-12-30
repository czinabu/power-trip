// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAY ROUND — between two cuts, and from a cut back to the guard, the blade has to get from one line to another that may lie half a
   turn away. The shortest way is as often as not through his neck or his back, and the test that keeps the blade out of him
   (saber.js keepClear) then threw it from one side of the head to the other in a frame. Here the way is picked before it sets off: straight
   there, or by one or two of the lines a swordsman turns a blade through (over the crown, out to a side, past the shin, through the
   front), whichever is shortest and keeps the blade off him all along. */
import * as THREE from 'three';
import { slerpDir } from './ik.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z).normalize();
const LINES = [V(0, 1, -0.05), V(-0.7, 0.72, 0), V(0.7, 0.72, 0), V(-1, 0.1, 0.1), V(1, 0.1, 0.1), V(0, 0.25, 0.97), V(-0.7, 0.25, 0.68), V(0.7, 0.25, 0.68), V(-0.75, -0.6, 0.2), V(0.75, -0.6, 0.2), V(0, -0.5, 0.86)];
const WAY = { body: 45, floor: 8, low: -1.25, steps: 9, blade: [0.2, 0.5, 0.8, 1.1, 1.4], far: 2.4, long: 0.8 };   // what it costs: a metre of blade in him, on average; under the floor; and each radian past `far`, on top of its own length
const turn = (a, b) => Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
const _d = new THREE.Vector3(), _h = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3();

// the blade `t` of the way from a to b by way of `via` (a list of directions, or null: straight there)
export function goRound(a, via, b, t, out){
  if (!via || !via.length) return slerpDir(a, b, t, out);
  let all = 0, was = a; for (const v of via){ all += turn(was, v); was = v; } all += turn(was, b);
  let left = all * t; was = a;
  for (const v of via){ const l = turn(was, v); if (left < l) return slerpDir(was, v, left / l, out); left -= l; was = v; }
  return slerpDir(was, b, Math.min(1, left / Math.max(1e-3, turn(was, b))), out);
}
/* the way from blade a (the fist at ha) to blade b (at hb). `lift`: how the fist rises on the way when the blade goes over the crown.
   `depth(p, out)`: how deep a point stands in his body · `far`: a saber staff, whose other blade leaves the far end of the hilt. Returns the
   lines it goes by, `over` set where the fist should rise */
export function wayRound(a, b, ha, hb, lift, depth, far){
  let best = null, lo = Infinity;
  const cost = via => {
    let len = 0, was = a; for (const v of via){ len += turn(was, v); was = v; } len += turn(was, b);
    const over = via.some(v => v.y > 0.6); let c = len + Math.max(0, len - WAY.far) * WAY.long;
    for (let i = 1; i < WAY.steps && c < lo; i++){
      const t = i / WAY.steps; goRound(a, via, b, t, _d); _h.lerpVectors(ha, hb, t); if (over) _h.addScaledVector(lift, Math.sin(Math.PI * t));
      let worst = 0, low = 0;
      if (far) for (const s of WAY.blade) worst = Math.max(worst, depth(_p.copy(_h).addScaledVector(_d, -s - 0.4), _n));
      if (far) low = Math.max(0, WAY.low - _p.y);
      for (const s of WAY.blade) worst = Math.max(worst, depth(_p.copy(_h).addScaledVector(_d, s), _n));
      c += (WAY.body * worst + WAY.floor * Math.max(low, WAY.low - _p.y)) / WAY.steps;
    }
    return c;
  };
  const go = via => { const c = cost(via); if (c < lo){ lo = c; best = via; } };
  go([]);
  if (lo > turn(a, b) + 0.05 || turn(a, b) > 2.6){
    for (const v of LINES) go([v]);
    for (const v of LINES) for (const w of LINES) if (v !== w && turn(v, w) < 2.3) go([v, w]);
  }
  best.over = best.some(v => v.y > 0.6);
  return best;
}
