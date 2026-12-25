// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW A BEAST MOVES. Nothing here is a clip: four legs are walked by the distance covered (a walk, a trot, a gallop, by how
   fast it goes for its size), each foot set down on the ground under it and its leg folded to reach it, and the trunk, neck,
   head, jaw and tail follow a POSE. A pose is a handful of numbers, eased to, so any two run into each other:

     low    crouch: how far the trunk sinks (share of the leg)      rear   up on the hind legs (0 to 1.2)
     pitch  the trunk nose down (+)                                 roll   lying over on its side (0 to 1)
     neck, head  nose down (+) at the neck's root and at the skull  yaw    the head turned (+ to its left)
     jaw    open                                                    tail   lifted (+) · wag, its sway
     hands  what the front feet do off the ground: { L, R } each [x, y, z] in its own frame, k how far they are there

   beasts/brain.js picks the pose, posture() eases to it and moves the bones. The same on a co-op guest's screen, which has the
   beast's place and state from the host and works its legs out for itself. */

import * as THREE from 'three';
import { clamp } from '../utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), LEGS = ['hL', 'fL', 'hR', 'fR'];
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _q = Q(), _r = Q(), _w = V();

// each gait: when each foot starts its step (hind left, front left, hind right, front right), and the share of it spent on the ground
const WALK = { at: [0, 0.25, 0.5, 0.75], on: 0.64 }, TROT = { at: [0, 0.5, 0.5, 1], on: 0.5 }, GALLOP = { at: [0, 0.48, 0.14, 0.62], on: 0.34 };
export const REST = { low: 0, rear: 0, pitch: 0, roll: 0, neck: 0, head: 0, yaw: 0, jaw: 0, tail: 0, wag: 1, k: 0, L: [0, 0, 0], R: [0, 0, 0], breath: 1 };

function rig(g){
  const u = g.userData, r = u.rest, J = {};
  for (const n in r) J[n] = { b: u[n], at: r[n].at, p: V(), q: Q() };   // p, q: where the joint is now, in the body's own space
  const legs = LEGS.map(n => {
    const [a, b, c, d] = ['up', 'mid', 'low', 'toe'].map(k => r[n + k].at);
    const out = _a.subVectors(b, a).cross(_b.subVectors(c, a)).normalize().clone();   // the way the knee folds: about this axis
    return { n, up: J[n + 'up'], mid: J[n + 'mid'], low: J[n + 'low'], toe: J[n + 'toe'], parent: J[r[n + 'up'].up], front: n[0] === 'f', side: n[1] === 'L' ? 1 : -1,
      l1: a.distanceTo(b), l2: b.distanceTo(c), d1: V().subVectors(b, a).normalize(), d2: V().subVectors(c, b).normalize(), foot: V().subVectors(d, c), out, y: 0, lift: 0, at: d.clone(), was: d.clone() };
  });
  const tall = r.hips.at.y;
  return { J, legs, tall, cyc: Math.random(), amt: 0, vx: 0, vz: 0, px: g.position.x, pz: g.position.z, ry: g.rotation.y, slope: 0, t: Math.random() * 9, now: { ...REST, L: [0, 0, 0], R: [0, 0, 0] }, hit: 0, hitV: 0, hx: 0, hz: 0 };
}
/* a blow's kick through the body: k how hard, (x, z) the way it goes */
export function flinch(g, k, x, z){
  const R = g.userData.R; if (!R) return;
  const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); R.hitV += 7 * k; R.hx = x * c - z * s; R.hz = x * s + z * c;
}

const aim = (from, to, out) => out.setFromUnitVectors(from, to);

/* Move a beast's bones for this frame, after it has moved: P is the pose asked for (what it leaves out is at rest), rate how
   fast it gets there, groundAt(x, z, y) the ground (world/collision.js; without it, it is flat). Returns the feet that came down this frame (for the thud and the dust: beasts/brain.js) */
export function posture(g, dt, P = REST, rate = 9, groundAt = null){
  const u = g.userData, R = u.R || (u.R = rig(g)), { J, tall } = R, N = R.now, fell = [];
  if (!(dt > 0)) return fell;
  R.t += dt;
  const e = 1 - Math.exp(-rate * dt);
  for (const k in REST){
    const want = P[k] ?? REST[k];
    if (Array.isArray(want)) for (let i = 0; i < 3; i++) N[k][i] += (want[i] - N[k][i]) * e; else N[k] += (want - N[k]) * e;
  }
  R.hitV += (-90 * R.hit - 11 * R.hitV) * dt; R.hit += R.hitV * dt;
  // how it is moving, in its own frame
  const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), sc = g.scale.x * u.vis.scale.x;
  let wx = (g.position.x - R.px) / dt, wz = (g.position.z - R.pz) / dt; R.px = g.position.x; R.pz = g.position.z;
  if (wx * wx + wz * wz > 1600) wx = wz = 0;
  let turn = g.rotation.y - R.ry; turn = Math.atan2(Math.sin(turn), Math.cos(turn)) / dt; R.ry = g.rotation.y; if (Math.abs(turn) > 20) turn = 0;
  const k = 1 - Math.exp(-10 * dt);
  R.vx += ((wx * c - wz * s) / sc - R.vx) * k; R.vz += ((wx * s + wz * c) / sc - R.vz) * k; R.turn = (R.turn || 0) + (turn - (R.turn || 0)) * k;
  const speed = Math.hypot(R.vx, R.vz), spin = Math.abs(R.turn) * tall * 0.55, going = Math.max(speed, spin), fr = going / Math.sqrt(9.8 * tall);   // (for its size: 1 a walk's limit, 1.8 a gallop)
  const run = ss(0.75, 1.15, fr), gal = ss(1.35, 1.9, fr), amt = R.amt += (ss(0.05, 0.3, going) - R.amt) * k;
  const stride = tall * lerp(lerp(1.25, 1.9, run), 2.9, gal) * lerp(0.55, 1, ss(0, 0.6, fr)), hz = going / stride;
  R.cyc = (R.cyc + hz * dt) % 1;
  const on = lerp(lerp(WALK.on, TROT.on, run), GALLOP.on, gal), reach = (gal > 0 ? lerp(on, on * 1.25, gal) : on) * stride;
  // the trunk: it bobs twice a stride at a walk or trot, once at a gallop, and there the back bends with it
  const w = R.cyc * Math.PI * 2, bound = Math.sin(w + 0.6), still = 1 - amt, up = 1 - N.rear * 0.9, breath = Math.sin(R.t * 1.9) * N.breath;
  const bob = amt * up * (lerp(0.018, 0.04, run) * (1 - gal) * Math.cos(w * 2) + gal * 0.085 * bound) * tall + breath * 0.006 * tall * still;
  const flex = gal * amt * up * 0.24 * Math.cos(w + 0.6), hit = R.hit * 0.35;
  // the slope it stands on
  if (groundAt){
    const l = tall * 0.7 * sc, y1 = groundAt(g.position.x + s * l, g.position.z + c * l, g.position.y), y0 = groundAt(g.position.x - s * l, g.position.z - c * l, g.position.y);
    R.slope += (clamp(Math.atan2(y0 - y1, 2 * l), -0.45, 0.45) - R.slope) * (1 - Math.exp(-6 * dt));
  }
  const H = J.hips, C = J.chest, NK = J.neck, HD = J.head;
  /* the hips: everything hangs from them. Up on its hind legs the trunk turns about them; down on its side the whole of it rolls */
  const lean = clamp(-R.turn * 0.05, -0.2, 0.2) * amt * (1 + run) + R.hx * hit, sag = N.low * tall * 0.62;
  H.p.set(H.at.x - R.hx * R.hit * 0.05 * tall, H.at.y + bob - sag * (1 - N.rear * 0.4) - N.rear * tall * 0.10, H.at.z + N.rear * tall * 0.30);
  H.q.setFromAxisAngle(X, N.pitch + R.slope - N.rear * 0.95 + flex * 0.7 - R.hz * hit * 0.5 + 0.03 * amt * (1 - gal) * Math.sin(w * 2));
  H.q.multiply(_q.setFromAxisAngle(Z, -lean + 0.05 * amt * (1 - gal) * Math.sin(w))).multiply(_q.setFromAxisAngle(Y, 0.06 * amt * (1 - gal) * Math.sin(w)));
  if (N.roll > 0.001){   // (over on its side, the trunk down to lie on it)
    const lie = H.at.y * 0.36; H.p.y = lerp(H.p.y, lie, ss(0, 1, N.roll)); H.p.x += Math.sin(N.roll * Math.PI) * tall * 0.12;
    H.q.premultiply(_q.setFromAxisAngle(Z, N.roll * 1.5));
  }
  const put = (j, from, q) => { j.p.copy(j.at).sub(from.at).applyQuaternion(from.q).add(from.p); j.q.copy(from.q).multiply(q); };
  put(C, H, _q.setFromAxisAngle(X, -flex * 1.5 - N.rear * 0.18 + breath * 0.012 * still).multiply(_r.setFromAxisAngle(Y, clamp(R.turn * 0.09, -0.3, 0.3))));
  // the head is held level against the trunk's rock, and looks where it is told
  const keep = -(flex * -0.8 + N.pitch * 0.5 + R.slope * 0.5) + N.rear * 0.55, nod = amt * (1 - gal) * 0.05 * Math.sin(w * 2 + 0.8);
  put(NK, C, _q.setFromAxisAngle(Y, N.yaw * 0.55 + clamp(R.turn * 0.08, -0.25, 0.25)).multiply(_r.setFromAxisAngle(X, N.neck + keep * 0.6 + nod + breath * 0.02 * still - R.hz * hit * 0.6)));
  put(HD, NK, _q.setFromAxisAngle(Y, N.yaw * 0.45).multiply(_r.setFromAxisAngle(X, N.head + keep * 0.4 - nod * 0.6)).multiply(_e2(R.hx * hit)));
  u.hips.position.copy(H.p); u.hips.quaternion.copy(H.q);
  local(C, H); local(NK, C); local(HD, NK);
  if (u.jaw) u.jaw.quaternion.setFromAxisAngle(X, Math.max(0, N.jaw) + 0.02 * breath);
  for (let i = 1; i <= 3; i++) if (u['tail' + i]) u['tail' + i].quaternion.setFromAxisAngle(Y, N.wag * (0.10 + 0.05 * i) * Math.sin(R.t * (1.7 + run * 3) - i * 0.9) - clamp(R.turn * 0.10, -0.35, 0.35)).multiply(_q.setFromAxisAngle(X, (N.tail * 0.5 + flex * 0.4) * (i === 1 ? 1 : 0.6) + 0.04 * Math.sin(R.t * 1.3 - i)));
  for (const s of ['L', 'R']) if (u['ear' + s] && !u.R.stiff) u['ear' + s].rotation.z = 0.05 * Math.sin(R.t * 2.3 + (s === 'L' ? 0 : 2)) * still;

  // the legs
  for (let i = 0; i < 4; i++){
    const L = R.legs[i], ph = (((R.cyc + lerp(lerp(WALK.at[i], TROT.at[i], run), GALLOP.at[i], gal)) % 1) + 1) % 1, home = L.toe.at;
    let along, lift = 0;
    if (ph < on) along = 0.5 - ph / on; else { const x = (ph - on) / (1 - on); along = -0.5 + ss(0, 1, x); lift = Math.sin(Math.PI * Math.pow(x, 0.8)); }
    if (L.lift > 0.05 && lift === 0 && amt > 0.4) fell.push({ front: L.front, side: L.side, run: Math.max(run, gal) });
    L.lift = lift;
    const inv = going > 0.01 ? reach / going : 0, vx = (R.vx + (speed < spin ? R.turn * home.z : 0)) * inv, vz = (R.vz - (speed < spin ? R.turn * home.x : 0)) * inv;
    _c.set(home.x * (1 - 0.18 * gal * amt) + vx * along * amt, home.y + lift * amt * tall * lerp(0.13, 0.24, Math.max(run * 0.7, gal)), home.z + vz * along * amt);
    if (N.low > 0.01) _c.x += L.side * N.low * tall * 0.10;
    // the ground under that foot
    if (groundAt && N.roll < 0.3){
      const fx = g.position.x + (_c.x * c + _c.z * s) * sc, fz = g.position.z + (-_c.x * s + _c.z * c) * sc, gy = clamp((groundAt(fx, fz, g.position.y) - g.position.y) / sc, -0.3 * tall, 0.3 * tall);
      L.y += (gy - L.y) * (1 - Math.exp(-14 * dt));
    }
    _c.y += L.y;
    if (L.front && N.rear > 0.01){   // (off the ground, the front feet hang from the chest)
      _d.copy(home).sub(C.at); _d.y *= 0.72; _d.z += tall * 0.10; _d.applyQuaternion(C.q).add(C.p); _c.lerp(_d, ss(0.05, 0.5, N.rear));
    }
    if (L.front && N.k > 0.01){ const h = L.side > 0 ? N.L : N.R; _d.set(h[0], h[1], h[2]).multiplyScalar(tall); _c.lerp(_d, clamp(N.k, 0, 1)); }
    if (N.roll > 0.01){   // (lying over: the legs let go, out along the ground, a little bent)
      _d.copy(home).sub(L.parent.at); _d.y *= 0.80; _d.z += (L.front ? 0.22 : -0.10) * tall * (L.side > 0 ? 1 : 0.4); _d.applyQuaternion(L.parent.q).add(L.parent.p); _d.y = Math.max(_d.y, 0.06 * tall); _c.lerp(_d, ss(0, 0.7, N.roll));
    }
    reachFor(L, _c, (ph >= on ? lift * lerp(0.7, 1.1, Math.max(run, gal)) : 0) * amt + (L.front ? N.k * 0.5 + N.rear * 0.8 : 0), dt);
  }
  return fell;
}
const _z = Q(), _e2 = a => _z.setFromAxisAngle(Z, -a);
function local(j, up){ j.b.position.copy(j.at).sub(up.at); j.b.quaternion.copy(_q.copy(up.q).invert().multiply(j.q)); }

/* fold a leg so its toe is at `to` (the body's space): the last part keeps its slant, swung back by `curl` as the foot comes
   up, and the knee goes the way it does at rest */
function reachFor(L, to, curl){
  const P = L.parent, A = L.up;
  A.p.copy(A.at).sub(P.at).applyQuaternion(P.q).add(P.p);
  // the last part: with the trunk's own turn when it hangs, upright when it stands
  _a.copy(L.foot).applyAxisAngle(X, curl * (L.front ? 1 : 0.8));
  const hock = _b.copy(to).sub(_a), d = _d.subVectors(hock, A.p), far = (L.l1 + L.l2) * 0.985, len = d.length();
  if (len > far){ d.multiplyScalar(far / len); hock.copy(A.p).add(d); }
  const D = Math.max(Math.min(len, far), Math.abs(L.l1 - L.l2) + 0.02), dir = d.normalize();
  // the plane it folds in: across the leg's own hinge, turned with the trunk
  const hinge = _e.copy(L.out).applyQuaternion(P.q), side = _w.crossVectors(hinge, dir).normalize();   // (the way the knee stands off the line)
  const x = (L.l1 * L.l1 - L.l2 * L.l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, L.l1 * L.l1 - x * x));
  L.mid.p.copy(A.p).addScaledVector(dir, x).addScaledVector(side, -y);
  turnTo(A, P, L.d1, _c.subVectors(L.mid.p, A.p));
  turnTo(L.mid, A, L.d2, _c.subVectors(hock, L.mid.p));
  L.low.p.copy(hock);
  L.low.q.setFromAxisAngle(X, curl * (L.front ? 1 : 0.8)); local2(L.low, L.mid);
  L.toe.q.copy(L.low.q).multiply(_q.setFromAxisAngle(X, curl * 0.5)); local2(L.toe, L.low);
}
// a bone turned so that what lay along `rest` lies along `now`, carrying its parent's own turn (so it doesn't twist)
function turnTo(j, up, rest, now){
  _a.copy(rest).applyQuaternion(up.q); aim(_a, now.normalize(), _r); j.q.copy(up.q).premultiply(_r); local2(j, up);
}
function local2(j, up){ j.b.quaternion.copy(_q.copy(up.q).invert().multiply(j.q)); }
