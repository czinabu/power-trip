// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ARMS OF A CUT, PLANNED — a cut is drawn as a hilt's path and a blade's (data/one-hand.js, two-hands.js, poses.js). Solved a frame at a
   time the arms chased that path: an elbow took the nearest spot that would do, arrived late, flared up to the shoulder and dropped again,
   and the forearm turned right over in the middle of the stroke. Here the whole way is gone over once, as the cut starts: at a couple of
   dozen moments every elbow that reaches the hilt is tried, and the arm takes the one way through them all that costs a body least: the
   elbow hanging, the arm clear of the chest, the wrist inside what it can do (anim/wrist.js), and as little swinging, darting out and back
   and turning over on the way as the path allows. It starts from where the arm is and how it is moving, and ends in the guard's hold.
   Chest space, the elbow told from its shoulder. A cut begins on the frame it is asked for, so this has a couple of milliseconds. */

import * as THREE from 'three';
import { DIM } from '../model/rig.js';
import { saberFistAt, hiltTurn } from '../model/weapons.js';
import { bodyCost, TORSO, LOOSE_WRIST } from './ik.js';
import { WRIST, wristAt, wristSet } from './wrist.js';

const V = () => new THREE.Vector3(), clamp = THREE.MathUtils.clamp, DEG = Math.PI / 180;
export const PLAN = {
  easy: 0.5,                          // a wrist's cost (wrist.js) below this is no strain at all
  hang: 1, ease: 25 * DEG, give: 32 * DEG,   // how much an elbow off its hang counts, how far off is nothing, and how fast it adds up past that
  body: 60, up: 42,                  // a metre of arm sunk in the body, summed along it; a metre of elbow over both its shoulder and its wrist
  elbow: 7, move: 1.5,              // m/s an elbow goes with ease, and what going at that counts
  swerve: 7, dart: 1.5,             // m/s its speed or its way changes by in a frame with ease, and what that counts
  turn: 16, roll: 0.35,              // rad/s a forearm turns over with ease, and the same for it
  even: 4,                            // how often the way found is evened out over its neighbours
  rest: 1.5, over: 0.8,               // how much the guard's own elbow counts at the very end, and which way its forearm is turned over
};
const NQ = 18, DQ = Math.PI * 2 / NQ, NR = 17, R0 = -WRIST.most.roll, DR = 2 * WRIST.most.roll / (NR - 1), FRAME = 1 / 60, MOST = 48;   // (elbows round the ring, turns of the forearm, moments at the most)
const HAND = 0.138;   // m from the wrist to the middle of the fist
const HANG = V().set(0.55, -0.8, -0.25).normalize();   // the way an elbow hangs by itself: down, a little out and back
// each hand's fist, and the blade as it lies in that hand, in the wrist's frame (model/weapons.js): the forward grip, the reverse one
const FIST = {}, LIES = {};
for (const s of [1, -1]){
  FIST[s] = V().set(...saberFistAt(s));
  const rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(...hiltTurn(s)));
  LIES[s] = [V().set(0, -1, 0).applyQuaternion(rest), V().set(0, 1, 0).applyQuaternion(rest)];
}
/* THE EASIEST HOLD, KNOWN BY HEART — for every way a blade can lie to the forearm, what the easiest turn of the wrist for it costs and how far the forearm is rolled in it,
   the sphere of ways laid out on a square (the forearm's own way in its middle). In the forward grip, in the reverse one, and for the second hand, which holds
   the hilt loosely. The sword hand's: the other one's is its mirror image */
const GRID = 33, EASY = [...LIES[1], LIES[1][0]].map((g, n) => { const loose = n === 2 ? LOOSE_WRIST.loose : 0;
  const cost = new Float64Array(GRID * GRID), roll = new Float64Array(GRID * GRID), w = V();
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++){
    let u = i / (GRID - 1) * 2 - 1, v = j / (GRID - 1) * 2 - 1; const y = Math.abs(u) + Math.abs(v) - 1;
    if (y > 0){ const a = (1 - Math.abs(v)) * (u < 0 ? -1 : 1); v = (1 - Math.abs(u)) * (v < 0 ? -1 : 1); u = a; }
    w.set(u, y, v).normalize();
    let lo = Infinity, at = 0, st = WRIST.most.roll / 6; for (let r = -6; r <= 6; r++){ const c = wristAt(g, w, r * st, loose).cost; if (c < lo){ lo = c; at = r * st; } }
    while ((st /= 2) > 0.03) for (const r of [at - st, at + st]) if (Math.abs(r) <= WRIST.most.roll){ const c = wristAt(g, w, r, loose).cost; if (c < lo){ lo = c; at = r; } }
    cost[j * GRID + i] = lo; roll[j * GRID + i] = at;
  }
  return { cost, roll };
});
const _dn = V(), _u = V(), _x = V(), _y = V(), _E = V(), _f = V(), _W = V(), _T = V(), _ix = V(), _iz = V(), _w = V(), _fo = V(), _n = V(), _off = V(), _q = new THREE.Quaternion();
let arm = 1, g = null, fist = null, easy = null, rolled = 0, slack = 0;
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
  const o = wristAt(g, _w, ta, slack); wristSet(ta, o.bx, o.bz, _q);
  _fo.copy(fist).applyQuaternion(_q); _off.set(0, 0, 0).addScaledVector(_ix, _fo.x).addScaledVector(_f, -_fo.y).addScaledVector(_iz, _fo.z);
}
// what the easiest turn of the wrist for the blade at `_w` costs, its roll in `rolled`
function easiest(){
  const x = _w.x * arm, y = _w.y, z = _w.z, l = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z)); let u = x * l, v = z * l;
  if (y > 0){ const a = (1 - Math.abs(v)) * (u < 0 ? -1 : 1); v = (1 - Math.abs(u)) * (v < 0 ? -1 : 1); u = a; }
  const p = (u + 1) * (GRID - 1) / 2, q = (v + 1) * (GRID - 1) / 2, i = Math.min(p | 0, GRID - 2), j = Math.min(q | 0, GRID - 2), s = p - i, t = q - j, o = j * GRID + i, C = easy.cost;
  rolled = easy.roll[o + (s > 0.5 ? 1 : 0) + (t > 0.5 ? GRID : 0)] * arm;
  return (C[o] * (1 - s) + C[o + 1] * s) * (1 - t) + (C[o + GRID] * (1 - s) + C[o + GRID + 1] * s) * t;
}
// how deep the arm lies in his neck and the slope of the shoulders beside it, which the column of the trunk leaves open (ik.js TORSO ends at the collar)
const NECK = { lo: 0.24, hi: 0.54, r: 0.14 };
function neckCost(S, E, T){
  if (Math.max(S.y, E.y, T.y) < NECK.lo) return 0;
  let c = 0;
  for (let i = 3; i <= 18; i++){
    const a = i <= 10 ? S : E, b = i <= 10 ? E : T, t = i <= 10 ? i / 10 : (i - 10) / 8, y = a.y + (b.y - a.y) * t;
    if (y < NECK.lo || y > NECK.hi) continue;
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, d2 = x * x + z * z; if (d2 < NECK.r * NECK.r) c += NECK.r - Math.sqrt(d2);
  }
  return c;
}
// how deep it lies in the rest of him (ik.js armCost, at every other point along it)
const _at = V();
function bodyIn(S, E, T){
  let c = 0;
  for (let i = 4; i <= 10; i += 2) c += bodyCost(_at.lerpVectors(S, E, i / 10), TORSO.pad);
  for (let i = 2; i <= 10; i += 2) c += bodyCost(_at.lerpVectors(E, T, i / 10), TORSO.pad * 0.8);
  return 2 * c;
}
// what the elbow where `ring` left it costs by itself
function elbowCost(p, rest, w){
  const S = p.S; let c = 0;
  _n.set(HANG.x * arm, HANG.y, HANG.z).addScaledVector(_dn, -(HANG.x * arm * _dn.x + HANG.y * _dn.y + HANG.z * _dn.z)).normalize();
  c += PLAN.hang * (Math.max(0, Math.acos(clamp(_u.dot(_n), -1, 1)) - PLAN.ease) / PLAN.give) ** 2;
  c += PLAN.up * Math.max(0, _E.y - Math.max(S.y + 0.02, _T.y - 0.04)) + PLAN.body * (bodyIn(S, _E, _T) + neckCost(S, _E, _T));
  if (rest && w > 0){ _n.copy(rest).addScaledVector(_dn, -rest.dot(_dn)); if (_n.lengthSq() > 0.05) c += w * PLAN.rest * (1 - _u.dot(_n.normalize())); }
  return c;
}
const wristCost = c => Math.max(0, c - PLAN.easy);
let held = null;   // how far over the forearm is turned in the guard (null: not known)
const heldCost = (ta, w) => held == null || !w ? 0 : w * PLAN.over * Math.min(4, ((ta - held) / WRIST.roll) ** 2);
// what going a way `d2` (squared) in dt costs, turning over by `d`, and changing its speed by `v2` (squared)
const moveCost = (d2, dt) => PLAN.move * d2 / (PLAN.elbow * PLAN.elbow * dt * FRAME), rollCost = (d, dt) => PLAN.roll * d * d / (PLAN.turn * PLAN.turn * dt * FRAME), dartCost = (v2, dt) => PLAN.dart * FRAME * v2 / (PLAN.swerve * PLAN.swerve * dt);

// one moment with the elbow at `q` and the forearm at `ta`: its cost, the elbow in _E
function moment(p, q, ta, rest, w){
  _off.subVectors(p.h, p.S).setLength(HAND);
  ring(p, q); hand(ta); ring(p, q);
  return wristCost(wristAt(g, _w, ta, slack).cost) + elbowCost(p, rest, w) + heldCost(ta, w);
}
const NEAR = new Float64Array(MOST), COST = new Float64Array(MOST * NQ), ELB = new Float64Array(MOST * NQ * 3), ROLL = new Float64Array(MOST * NQ), BACK = new Int8Array(MOST * NQ * NQ), RC = new Float64Array(MOST * NR), RB = new Int8Array(MOST * NR);
const WAY = [0, 1].map(() => ({ c: new Float64Array(NQ * NQ), x: new Float64Array(NQ * NQ), y: new Float64Array(NQ * NQ), z: new Float64Array(NQ * NQ) }));   // (the way so far by its last two elbows, the newer first, and the speed between them)
/* …through every moment, by every pair of elbows one after the other: what the way so far costs at the least, the elbow before the two in BACK. Returns the last pair of the
   cheapest way of all */
function through(n, pts, from){
  let W = WAY[0], X = WAY[1], count = 1;   // (how many elbows the moment before had to choose from: at the first there is only the one it is at)
  const mv = PLAN.move / (PLAN.elbow * PLAN.elbow * FRAME), rl = PLAN.roll / (PLAN.turn * PLAN.turn * FRAME);
  for (let i = 1; i < n; i++){
    const dt = pts[i].dt, da = PLAN.dart * FRAME / (PLAN.swerve * PLAN.swerve * dt), P = (i - 1) * NQ, N = i * NQ, { c: was, x: wx, y: wy, z: wz } = W, { c: now, x: nx, y: ny, z: nz } = X, many = i === 1 ? 0 : i === 2 ? 1 : NQ;
    for (let c = 0; c < NQ; c++){
      const e = (N + c) * 3, ex = ELB[e], ey = ELB[e + 1], ez = ELB[e + 2], own = COST[N + c], ro = ROLL[N + c];
      for (let b = 0; b < count; b++){
        const f = (P + b) * 3, dx = ex - (i === 1 ? from.e.x : ELB[f]), dy = ey - (i === 1 ? from.e.y : ELB[f + 1]), dz = ez - (i === 1 ? from.e.z : ELB[f + 2]);
        const vx = dx / dt, vy = dy / dt, vz = dz / dt, B = b * NQ; let turn = ro - (i === 1 ? from.roll : ROLL[P + b]); turn = Math.min(turn * turn, 1.4);
        let lo = 1e9, at = 0;
        if (!many) lo = da * ((vx - from.v.x) ** 2 + (vy - from.v.y) ** 2 + (vz - from.v.z) ** 2);
        for (let a = 0; a < many; a++){
          const k = B + a, w = was[k]; if (w >= lo) continue;
          const x = vx - wx[k], y = vy - wy[k], z = vz - wz[k], t = w + da * (x * x + y * y + z * z); if (t < lo){ lo = t; at = a; }
        }
        const o = c * NQ + b;
        now[o] = lo + own + (mv * (dx * dx + dy * dy + dz * dz) + rl * turn) / dt; nx[o] = vx; ny[o] = vy; nz[o] = vz; BACK[(N + c) * NQ + b] = at;
      }
    }
    const t = W; W = X; X = t; count = NQ;
  }
  let lo = Infinity, at = 0;
  for (let c = 0; c < NQ; c++) for (let b = 0; b < (n > 2 ? NQ : 1); b++){ const w = W.c[c * NQ + b]; if (w < lo){ lo = w; at = b * NQ + c; } }
  return at;
}
/* `s`: 1 the sword arm, -1 the other · `rev`: its blade is in the reverse grip · `pts`: [{ h, d, S, dt }] the fist, the blade, the shoulder, and the time since
   the last (s) · `from`: { e, u, v, roll } the arm as it is at the first, v how fast its elbow is going · `rest`: the guard's elbow (a direction). Returns [{ u, roll }],
   u the way the elbow stands off the line from shoulder to wrist. `loose`: it is the second hand on the other one's hilt · `over`: how far over the forearm is turned in
   the guard (rad), or null: so the cut comes home turned the same way, and the hilt needn't turn round in the fist once it is there */
export function planArm(s, rev, pts, from, rest, loose, over = null){
  held = over;
  arm = s; g = LIES[s][rev ? 1 : 0]; fist = FIST[s]; easy = EASY[loose ? 2 : rev ? 1 : 0]; slack = loose ? LOOSE_WRIST.loose : 0;
  const n = Math.min(pts.length, MOST); let all = 0; for (let i = 1; i < n; i++) all += pts[i].dt;
  for (let i = 1, t = 0; i < n; i++){ t += pts[i].dt; NEAR[i] = Math.max(0, 1 - (all - t) / (all * 0.3)); }   // (the guard has its say over the last third)
  // every elbow at every moment, the wrist as easy for it as it can be
  for (let i = 1; i < n; i++){
    const p = pts[i], w = NEAR[i];
    for (let q = 0; q < NQ; q++){
      const o = i * NQ + q;
      _off.subVectors(p.h, p.S).setLength(HAND); ring(p, q * DQ); easiest(); hand(rolled); ring(p, q * DQ);
      COST[o] = wristCost(easiest()) + elbowCost(p, rest, w); ROLL[o] = rolled;
      ELB[o * 3] = _E.x - p.S.x; ELB[o * 3 + 1] = _E.y - p.S.y; ELB[o * 3 + 2] = _E.z - p.S.z;
    }
  }
  // the cheapest way through them: the elbow's speed is carried along, so that what changes it can be counted
  const at = through(n, pts, from), out = [{ e: from.e.clone(), u: from.u.clone(), roll: from.roll, q: 0 }];
  for (let i = n - 1, c = at % NQ, b = (at - c) / NQ; i > 0; i--){ out[i] = { e: V(), u: null, n: null, q: c * DQ, roll: 0, own: 0 }; const a = BACK[(i * NQ + c) * NQ + b]; c = b; b = a; }
  // …with the forearm turning over as little as it need on that way
  for (let i = 1; i < n; i++){
    const p = pts[i], q = out[i].q; _off.subVectors(p.h, p.S).setLength(HAND); ring(p, q); easiest(); hand(rolled); ring(p, q);
    for (let r = 0; r < NR; r++){
      let lo = Infinity, x0 = 0; if (i === 1) lo = rollCost(R0 + r * DR - from.roll, p.dt); else for (let x = 0; x < NR; x++){ const c = RC[(i - 1) * NR + x] + rollCost((r - x) * DR, p.dt); if (c < lo){ lo = c; x0 = x; } }
      RC[i * NR + r] = lo + wristCost(wristAt(g, _w, R0 + r * DR, slack).cost) + heldCost(R0 + r * DR, NEAR[i]); RB[i * NR + r] = x0;
    }
  }
  let best = 0; for (let r = 1; r < NR; r++) if (RC[(n - 1) * NR + r] < RC[(n - 1) * NR + best]) best = r;
  for (let i = n - 1; i > 0; i--){ out[i].roll = R0 + best * DR; best = RB[i * NR + best]; }
  // …and between the tries: each moment let off its grid, a little at a time
  for (let i = 1; i < n; i++){ const o = out[i]; o.own = moment(pts[i], o.q, o.roll, rest, NEAR[i]); o.e.subVectors(_E, pts[i].S); }
  const speed = (a, b, dt) => _y.subVectors(b, a).divideScalar(dt), dart = (a, b, c, t1, t2) => { speed(b, c, t2); const x = _y.x, y = _y.y, z = _y.z; speed(a, b, t1); return dartCost((x - _y.x) ** 2 + (y - _y.y) ** 2 + (z - _y.z) ** 2, t2); };
  // (what it costs a moment to stand where `e` is, by the ones about it)
  const amid = (i, e, ta) => {
    const a = out[i - 1], b = out[i + 1], aa = out[i - 2], bb = out[i + 2], t1 = pts[i].dt, t2 = b ? pts[i + 1].dt : 0;
    let c = moveCost(e.distanceToSquared(a.e), t1) + rollCost(ta - a.roll, t1);
    if (aa) c += dart(aa.e, a.e, e, pts[i - 1].dt, t1); else { speed(a.e, e, t1); c += dartCost(_y.distanceToSquared(from.v), t1); }
    if (b) c += moveCost(e.distanceToSquared(b.e), t2) + rollCost(ta - b.roll, t2) + dart(a.e, e, b.e, t1, t2);
    if (bb) c += dart(e, b.e, bb.e, t2, pts[i + 2].dt);
    return c;
  };
  for (const st of STEPS) for (let i = 1; i < n; i++){
    const p = pts[i], o = out[i], w = NEAR[i]; let lo = o.own + amid(i, o.e, o.roll);
    for (const [x, y] of TRY){
      const q = o.q + x * DQ * st, ta = clamp(o.roll + y * DR * st * 2, -WRIST.most.roll, WRIST.most.roll), own = moment(p, q, ta, rest, w); if (own >= lo) continue;
      _x.subVectors(_E, p.S); const c = own + amid(i, _x, ta); if (c < lo - 1e-6){ lo = c; o.q = q; o.roll = ta; o.own = own; o.e.copy(_x); }
    }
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
const STEPS = [0.5, 0.25, 0.12], TRY = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/* a cut or two planned for nobody, behind the loader, so that the first real one isn't slow (engine/rehearse.js): a hilt round in front of the chest,
   the blade over from the one side to the other, in either hand and either grip */
export function practisePlans(times){
  for (let n = 0; n < times; n++){
    const s = n & 1 ? -1 : 1, S = V().set(0.288 * s, 0.32, 0), pts = Array.from({ length: 20 }, (_, i) => { const a = i / 19 * 3 + n * 0.3;
      return { S, h: V().set(s * (0.08 + 0.26 * Math.cos(a)), 0.2 + 0.3 * Math.sin(a), 0.3), d: V().set(s * Math.cos(a) * 0.7, Math.sin(a), 0.45).normalize(), dt: i ? 0.019 : 0 }; });
    planArm(s, (n & 3) === 2, pts, { e: V().set(0.1 * s, -0.29, 0.02), v: V(), u: V().set(0.3 * s, -0.9, -0.3).normalize(), roll: 0 }, V().set(0.8 * s, -0.55, -0.25), n & 1);
  }
}
