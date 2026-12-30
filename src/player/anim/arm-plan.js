// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ARMS OF A CUT, PLANNED — a cut is drawn as a hilt's path and a blade's (data/one-hand.js, two-hands.js, poses.js). Solved a frame at a
   time the arms chased that path: an elbow took the nearest spot that would do, arrived late, flared up to the shoulder and dropped again,
   and the forearm turned right over in the middle of the stroke. Here the whole way is gone over once, as the cut starts: at a few
   dozen moments every elbow that reaches the hilt is tried with every turn of the forearm, and the arm takes the one way through
   them all that costs a body least: the elbow hanging, the arm clear of the chest, the wrist inside what it can do (anim/wrist.js),
   and as little swinging and turning over on the way as the path allows. It starts from where the arm is and ends in the guard's hold.
   Chest space, the elbow told from its shoulder. */

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { saberFistAt, hiltTurn } from '../model/weapons.js';
import { armCost } from './ik.js';
import { WRIST, wristAt, wristSet } from './wrist.js';

const V = () => new THREE.Vector3(), clamp = THREE.MathUtils.clamp, DEG = Math.PI / 180;
export const PLAN = {
  easy: 0.5,                          // a wrist's cost (wrist.js) below this is no strain at all
  hang: 1, ease: 25 * DEG, give: 32 * DEG,   // how much an elbow off its hang counts, how far off is nothing, and how fast it adds up past that
  body: 60, up: 42,                  // a metre of arm sunk in the body, summed along it; a metre of elbow over both its shoulder and its wrist
  elbow: 7, move: 1.5,              // m/s an elbow goes with ease, and what going at that counts
  turn: 16, roll: 0.35,              // rad/s a forearm turns over with ease, and the same for it
  even: 2,                            // how often the way found is evened out over its neighbours
  rest: 1.5,                          // how much the guard's own elbow counts at the very end
};
const NQ = 18, NR = 9, DQ = Math.PI * 2 / NQ, R0 = -WRIST.most.roll, DR = 2 * WRIST.most.roll / (NR - 1), NS = NQ * NR, FRAME = 1 / 60;
const HAND = 0.138;   // m from the wrist to the middle of the fist
const HANG = V().set(0.55, -0.8, -0.25).normalize();   // the way an elbow hangs by itself: down, a little out and back
// each hand's fist, and the blade as it lies in that hand, in the wrist's frame (model/weapons.js): the forward grip, the reverse one
const FIST = {}, LIES = {};
for (const s of [1, -1]){
  FIST[s] = V().set(...saberFistAt(s));
  const rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(...hiltTurn(s)));
  LIES[s] = [V().set(0, -1, 0).applyQuaternion(rest), V().set(0, 1, 0).applyQuaternion(rest)];
}
const _dn = V(), _u = V(), _x = V(), _E = V(), _f = V(), _W = V(), _T = V(), _ix = V(), _iz = V(), _w = V(), _fo = V(), _n = V(), _off = V(), _q = new THREE.Quaternion();
let arm = 1, g = null, fist = null;
/* the arm to the fist `p.h` with its elbow at `q` round the ring (0: as low as it goes) and the wrist `_off` from the fist: the elbow (_E),
   the forearm (_f), and the blade as the elbow sees it (_w) */
function ring(p, q){
  const a = DIM.upper, b = DIM.fore, S = p.S;
  _W.copy(p.h).sub(_off);
  _dn.subVectors(_W, S); const dist = clamp(_dn.length(), 0.08, a + b - 0.004); _dn.normalize();
  const ca = clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1), r = a * Math.sqrt(1 - ca * ca);
  _u.set(0, -1, 0).addScaledVector(_dn, _dn.y); if (_u.lengthSq() < 1e-6) _u.set(0, 0, -1).addScaledVector(_dn, _dn.z); _u.normalize();
  _x.crossVectors(_dn, _u);
  _u.multiplyScalar(Math.cos(q)).addScaledVector(_x, Math.sin(q));
  _E.copy(S).addScaledVector(_dn, a * ca).addScaledVector(_u, r);
  _T.copy(S).addScaledVector(_dn, dist);
  _f.subVectors(_T, _E).normalize();
  _iz.subVectors(S, _E); _iz.addScaledVector(_f, -_iz.dot(_f)).normalize(); _ix.crossVectors(_iz, _f);
  _w.set(p.d.dot(_ix), -p.d.dot(_f), p.d.dot(_iz));
}
// the wrist turned to hold the blade with the forearm rolled `ta`: where that puts it from the fist
function hand(ta){
  const o = wristAt(g, _w, ta); wristSet(ta, o.bx, o.bz, _q);
  _fo.copy(fist).applyQuaternion(_q); _off.set(0, 0, 0).addScaledVector(_ix, _fo.x).addScaledVector(_f, -_fo.y).addScaledVector(_iz, _fo.z);
  return o.cost;
}
// how deep the arm lies in his neck and the slope of the shoulders beside it, which the column of the trunk leaves open (ik.js TORSO ends at the collar)
const NECK = { lo: 0.24, hi: 0.54, r: 0.14 };
function neckCost(S, E, T){
  let c = 0;
  for (let i = 3; i <= 18; i++){
    const a = i <= 10 ? S : E, b = i <= 10 ? E : T, t = i <= 10 ? i / 10 : (i - 10) / 8, y = a.y + (b.y - a.y) * t;
    if (y < NECK.lo || y > NECK.hi) continue;
    const d = Math.hypot(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t); if (d < NECK.r) c += NECK.r - d;
  }
  return c;
}
// what the elbow where `ring` left it costs by itself
function elbowCost(p, rest, w){
  const S = p.S; let c = 0;
  _n.set(HANG.x * arm, HANG.y, HANG.z).addScaledVector(_dn, -(HANG.x * arm * _dn.x + HANG.y * _dn.y + HANG.z * _dn.z)).normalize();
  c += PLAN.hang * (Math.max(0, Math.acos(clamp(_u.dot(_n), -1, 1)) - PLAN.ease) / PLAN.give) ** 2;
  c += PLAN.up * Math.max(0, _E.y - Math.max(S.y + 0.02, _T.y - 0.04)) + PLAN.body * (armCost(S, _E, _T) + neckCost(S, _E, _T));
  if (rest && w > 0){ _n.copy(rest).addScaledVector(_dn, -rest.dot(_dn)); if (_n.lengthSq() > 0.05) c += w * PLAN.rest * (1 - _u.dot(_n.normalize())); }
  return c;
}
const wristCost = c => Math.max(0, c - PLAN.easy);
const moveCost = (d2, dt) => PLAN.move * d2 / (PLAN.elbow * PLAN.elbow * dt * FRAME), rollCost = (d, dt) => PLAN.roll * d * d / (PLAN.turn * PLAN.turn * dt * FRAME);

// one moment with the elbow at `q` and the forearm at `ta`: its cost, the elbow in _E
function moment(p, q, ta, rest, w){
  _off.subVectors(p.h, p.S).setLength(HAND);
  ring(p, q); hand(ta); ring(p, q); hand(ta); ring(p, q);
  return wristCost(wristAt(g, _w, ta).cost) + elbowCost(p, rest, w);
}
const COST = [], ELB = [], BACK = [], _run = new Float64Array(NS), _best = new Float64Array(NS);
/* `s`: 1 the sword arm, -1 the other · `rev`: its blade is in the reverse grip · `pts`: [{ h, d, S, dt }] the fist, the blade, the shoulder, and the time since
   the last (s) · `from`: { e, u, roll } the arm as it is at the first · `rest`: the guard's elbow (a direction). Returns [{ u, roll }], u the way the elbow stands off
   the line from shoulder to wrist */
export function planArm(s, rev, pts, from, rest){
  arm = s; g = LIES[s][rev ? 1 : 0]; fist = FIST[s];
  const n = pts.length, near = i => Math.max(0, 1 - (n - 1 - i) / (n * 0.3));   // (the guard has its say over the last third)
  for (let i = 1; i < n; i++){
    const p = pts[i], C = COST[i] || (COST[i] = new Float64Array(NS)), E = ELB[i] || (ELB[i] = new Float64Array(NQ * 3));
    for (let q = 0; q < NQ; q++){
      _off.subVectors(p.h, p.S).setLength(HAND); ring(p, q * DQ);
      for (let z = 0; z < 2; z++){   // (with the turn of the forearm that suits this elbow, to know where its wrist is)
        let lo = Infinity, at = 0; for (let r = 0; r < NR; r++){ const c = wristAt(g, _w, R0 + r * DR).cost; if (c < lo){ lo = c; at = r; } }
        hand(R0 + at * DR); ring(p, q * DQ);
      }
      const c = elbowCost(p, rest, near(i)); E[q * 3] = _E.x - p.S.x; E[q * 3 + 1] = _E.y - p.S.y; E[q * 3 + 2] = _E.z - p.S.z;
      for (let r = 0; r < NR; r++) C[q * NR + r] = c + wristCost(wristAt(g, _w, R0 + r * DR).cost);
    }
  }
  // the cheapest way through: forward, then back along it
  for (let i = 1; i < n; i++){
    const C = COST[i], E = ELB[i], B = BACK[i] || (BACK[i] = new Int16Array(NS)), dt = pts[i].dt;
    if (i === 1){
      for (let q = 0; q < NQ; q++){ const m = moveCost((E[q * 3] - from.e.x) ** 2 + (E[q * 3 + 1] - from.e.y) ** 2 + (E[q * 3 + 2] - from.e.z) ** 2, dt); for (let r = 0; r < NR; r++) _best[q * NR + r] = C[q * NR + r] + m + rollCost(R0 + r * DR - from.roll, dt); }
      continue;
    }
    const P = ELB[i - 1], via = ROLLED;
    for (let q = 0; q < NQ; q++) for (let r = 0; r < NR; r++){   // (first the forearm's turn…)
      let lo = Infinity, at = 0; for (let x = 0; x < NR; x++){ const c = _best[q * NR + x] + rollCost((r - x) * DR, dt); if (c < lo){ lo = c; at = x; } }
      _run[q * NR + r] = lo; via[q * NR + r] = q * NR + at;
    }
    for (let q = 0; q < NQ; q++){
      for (let x = 0; x < NQ; x++) MOVE[x] = moveCost((E[q * 3] - P[x * 3]) ** 2 + (E[q * 3 + 1] - P[x * 3 + 1]) ** 2 + (E[q * 3 + 2] - P[x * 3 + 2]) ** 2, dt);
      for (let r = 0; r < NR; r++){   // (…then the elbow's move)
        let lo = Infinity, at = 0; for (let x = 0; x < NQ; x++){ const c = _run[x * NR + r] + MOVE[x]; if (c < lo){ lo = c; at = x; } }
        NEXT[q * NR + r] = lo + C[q * NR + r]; B[q * NR + r] = via[at * NR + r];
      }
    }
    _best.set(NEXT);
  }
  let at = 0; for (let x = 1; x < NS; x++) if (_best[x] < _best[at]) at = x;
  const out = [{ e: from.e.clone(), u: from.u.clone(), roll: from.roll, q: 0 }];
  for (let i = n - 1; i > 0; i--){ out[i] = { e: V(), q: Math.floor(at / NR) * DQ, roll: R0 + (at % NR) * DR }; if (i > 1) at = BACK[i][at]; }
  // …and between the tries: each moment let off its grid, a little at a time
  for (let i = 1; i < n; i++){ const o = out[i]; moment(pts[i], o.q, o.roll, null, 0); o.e.subVectors(_E, pts[i].S); }
  for (const st of STEPS) for (let i = 1; i < n; i++){
    const p = pts[i], o = out[i], a = out[i - 1], b = out[i + 1], w = near(i);
    const cost = (q, ta) => { let c = moment(p, q, ta, rest, w); _x.subVectors(_E, p.S); c += moveCost(_x.distanceToSquared(a.e), p.dt) + rollCost(ta - a.roll, p.dt); if (b) c += moveCost(_x.distanceToSquared(b.e), pts[i + 1].dt) + rollCost(ta - b.roll, pts[i + 1].dt); return c; };
    let lo = cost(o.q, o.roll);
    for (const [x, y] of TRY){ const q = o.q + x * DQ * st, ta = clamp(o.roll + y * DR * st, -WRIST.most.roll, WRIST.most.roll), c = cost(q, ta); if (c < lo - 1e-6){ lo = c; o.q = q; o.roll = ta; } }
    moment(p, o.q, o.roll, null, 0); o.e.subVectors(_E, p.S);
  }
  /* …and evened out over the frames about each: an elbow has a weight of its own. Which way it stands off the line from the shoulder to the wrist is what is
     evened, not where it is: with the arm nearly out straight it lies on that line, and says nothing of the way */
  for (let i = 1; i < n; i++){ const o = out[i]; moment(pts[i], o.q, o.roll, null, 0); o.u = _u.clone(); o.n = _dn.clone(); }
  for (let m = 0; m < PLAN.even; m++){
    _x.copy(out[0].u); let last = out[0].roll;
    for (let i = 1; i < n - 1; i++){
      const o = out[i], b = out[i + 1], r = o.roll;
      _n.copy(_x).addScaledVector(o.u, 2).add(b.u); _n.addScaledVector(o.n, -_n.dot(o.n));
      _x.copy(o.u); if (_n.lengthSq() > 0.04) o.u.copy(_n).normalize();
      o.roll = (last + 2 * r + b.roll) / 4; last = r;
    }
  }
  return out;
}
const STEPS = [0.5, 0.5, 0.25, 0.25, 0.12], TRY = [[1, 0], [-1, 0], [0, 1], [0, -1]], MOVE = new Float64Array(NQ), NEXT = new Float64Array(NS), ROLLED = new Int16Array(NS);
