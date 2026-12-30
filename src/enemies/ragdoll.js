// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BODY GONE LIMP — a felled foe is fifteen points (hips, chest, head, shoulders, elbows, hands, knees, ankles) held apart by
// the lengths of its own bones, let go with the blow's speed and its own. The knees give, the chest goes the way it was struck, the
// arms trail, and it comes to rest on whatever is under it. Tunables: data/ragdoll.js.
//   · start: the points are read off the pose the foe died in, so nothing jumps
//   · ragStep moves the points and puts the body's root (e.group) at its hips; whatever else moves the root (a wall, the edge
//     of the arena, a Force power) or its speed (e.vel) moves the points with it, so the rest of the game needn't know
//   · ragPose turns every joint to the points, last of all (after enemies/gait.js and upper.js)
//   · a co-op guest's copy hangs from the hips the host sends (pinned), and its limbs fall here
// A few hundredths of a millisecond a body while it moves, and nothing once it lies still.

import * as THREE from 'three';
import { clamp, rand } from '../utils.js';
import { groundAt, collideSolids } from '../world/collision.js';
import { SWEEP } from '../fx/particles.js';
import { shared } from '../state.js';
import { RAG, RAG_SIZE as R } from '../data/ragdoll.js';
import { DEFEAT } from '../data/defeats.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
// the points
const HIPS = 0, CHEST = 1, HEAD = 2, SHO = 3, ELB = 5, HAND = 7, HIP = 9, KNEE = 11, FOOT = 13, N = 15;   // (left, then right, from SHO on)
const RADIUS = [R.hips, R.chest, R.head, R.shoulder, R.shoulder, R.elbow, R.elbow, R.hand, R.hand, R.hip, R.hip, R.knee, R.knee, R.foot, R.foot];
const MASS = [3, 3, 1.4, 1.8, 1.8, 0.7, 0.7, 0.5, 0.5, 2, 2, 1.1, 1.1, 0.9, 0.9];
const WALLED = [HIPS, HEAD, KNEE, KNEE + 1];
const X = new THREE.Vector3(1, 0, 0);

const armsOf = u => ['weaponArm', 'offArm', 'offArmR', 'arm:L', 'arm:R'].filter(k => u[k]);
const elbowOf = (u, k) => u['fore:' + k] || (k === 'offArm' && u.elbowOff) || null;

/* can this body fall by itself? A person on their own feet: not a beast, not a final boss (his fall is staged), nobody on a speeder or a
   moving deck, nobody left sitting against a wall */
export function ragFits(e){
  if (e.ragFit !== undefined) return e.ragFit && !e.slump && !SWEEP.v;
  const u = e.group && e.group.userData;
  e.ragFit = !!(e.dead && u && u.thighL && u.thighR && u.shinL && u.shinR && u.footL && u.footR && u.chest && u.head && !e.t.beast && !e.fin && !e.saddle && !e.raid && !e.deck);
  return e.ragFit && !e.slump && !SWEEP.v;
}
// a cut's own opening beat (enemies/defeat.js: the legs left standing, the reel off a lost arm) comes first
const waits = (e) => { const d = e.defeat; if (!d || d.kind === 'legless') return false; const D = DEFEAT[d.kind]; return d.t < (D.hold || D.time || 0); };
export const ragAwake = e => !!e.rag && !e.rag.still;

const _q = Q(), _q2 = Q(), _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), _d = V(), _x = V(), _y = V(), _z = V(), _w = V();

function begin(e, pinned){
  const g = e.group, u = g.userData, s = g.scale.x || 1;
  g.updateWorldMatrix(true, true);
  const S = e.rag = { p: Array.from({ length: N }, V), v: Array.from({ length: N }, V), o: Array.from({ length: N }, V), s, t: 0, quiet: 0, still: false, pinned,
    at: V(), vel: V(), arms: [null, null], hold: rand(...RAG.hold.time), pre: new Map(), dir: V(), z: [V(), V()], kz: [V(), V()], free: [], links: [], w: MASS.map(m => 1 / m) };
  const P = S.p, at = (o, out) => o.getWorldPosition(out);
  at(u.thighL, P[HIP]); at(u.thighR, P[HIP + 1]); at(u.shinL, P[KNEE]); at(u.shinR, P[KNEE + 1]); at(u.footL, P[FOOT]); at(u.footR, P[FOOT + 1]);
  P[HIPS].addVectors(P[HIP], P[HIP + 1]).multiplyScalar(0.5);
  at(u.head, P[CHEST]); u.head.getWorldQuaternion(_q); P[HEAD].copy(P[CHEST]).addScaledVector(_a.set(0, 1, 0).applyQuaternion(_q), 0.17 * s);
  u.chest.getWorldQuaternion(_q); at(u.chest, _d);
  const side = _x.set(1, 0, 0).applyQuaternion(_q), fwd = _z.set(0, 0, 1).applyQuaternion(_q);
  for (const k of armsOf(u)){   // (+x is his weapon side: point 1 of each pair)
    const a = u[k], i = at(a, _a).sub(_d).dot(side) > 0 ? 1 : 0; if (S.arms[i]) continue;
    const el = elbowOf(u, k); S.arms[i] = { a, el };
    at(a, P[SHO + i]);
    if (el){ at(el, P[ELB + i]); el.localToWorld(P[HAND + i].set(0, -0.38, 0.03)); }
    else { a.localToWorld(P[ELB + i].set(0, -0.41, 0)); a.localToWorld(P[HAND + i].set(0, -0.79, 0.02)); }
  }
  for (const i of [0, 1]) if (!S.arms[i]){   // (no arm of its own there: a stand-in, so the chest has its breadth)
    P[SHO + i].copy(P[CHEST]).addScaledVector(side, (i ? 0.33 : -0.33) * s).addScaledVector(_y.subVectors(P[HIPS], P[CHEST]).normalize(), 0.22 * s);
    P[ELB + i].copy(P[SHO + i]).addScaledVector(_y, 0.41 * s); P[HAND + i].copy(P[ELB + i]).addScaledVector(_y, 0.38 * s);
  }
  for (const i of [0, 1]){ S.z[i].copy(fwd); S.kz[i].copy(fwd); }
  S.dir.copy(fwd).setY(0).normalize();
  // which way each joint's parent is turned inside the joint that drives it
  const chain = (o, top) => { const q = Q(); for (let n = o.parent; n && n !== top && n !== g; n = n.parent) if (n !== u.vis) q.premultiply(n.quaternion); return q; };
  S.pre.set(u.chest, chain(u.chest, g)); S.pre.set(u.head, chain(u.head, u.chest)); S.pre.set(u.thighL, chain(u.thighL, g)); S.pre.set(u.thighR, chain(u.thighR, g));
  for (const A of S.arms) if (A) S.pre.set(A.a, chain(A.a, u.chest));
  // where the hips and the chest's joint sit in the root's own frame, upright
  const ls = (u.legScale || 1) * s;
  S.hipY = u.thighL.position.y * ls; S.chestY = u.chest.position.y * ls;
  /* THE LENGTHS: bones hold exactly (k 1), the trunk gives a little; a pair with only a least length keeps a joint from folding through itself */
  const link = (a, b, k = 1, lo = 1, hi = 1, len = P[a].distanceTo(P[b]), late = lo) => S.links.push([a, b, len * lo, len * hi, k, len * (late - lo)]);
  link(HIPS, CHEST, 1, 0.9, 1.0, 1.02 * ls); link(CHEST, HEAD); link(HIP, HIP + 1); link(HIPS, HIP); link(HIPS, HIP + 1);
  link(SHO, SHO + 1); link(CHEST, SHO); link(CHEST, SHO + 1);
  for (const i of [0, 1]){
    link(SHO + i, ELB + i); link(ELB + i, HAND + i); link(HIP + i, KNEE + i); link(KNEE + i, FOOT + i);
    link(HIPS, SHO + i, 1, 0.86, 1.06, 0.86 * ls);                   // the trunk bends, not much
    link(HIP + i, SHO + i, 0.6, 0.72, 1.14, 0.8 * ls); link(HIP + i, SHO + 1 - i, 0.6, 0.8, 1.12, 0.95 * ls);   // ...and twists, not much
    link(HEAD, SHO + i, 0.8, 0.76, 1.2, 0.54 * s);                    // the neck
    link(SHO + i, HAND + i, 0.8, 0.34, 2, 0.79 * s); link(HIP + i, FOOT + i, 0.8, 0.34, 2, 0.84 * ls, RAG.open.leg);   // an elbow, a knee never shut flat
    link(CHEST, KNEE + i, 0.5, 0.6, 2, 1.45 * ls, RAG.open.lap);                   // the knee never up into the chest
    link(HAND + i, HIPS, 0.4, 0.2, 9, 1 * s); link(ELB + i, HIPS, 0.4, 0.3, 9, 1 * s); link(HAND + i, CHEST, 0.4, 0.24, 9, 1 * s);   // arms outside the trunk
  }
  link(HEAD, HIPS, 0.6, 0.72, 9, 1.2 * ls); link(KNEE, KNEE + 1, 0.6, 0.17, 9, 1 * s); link(FOOT, FOOT + 1, 0.6, 0.15, 9, 1 * s);
  // (cut in two: the legs are held by nothing above the hips)
  if (u.chest.userData.cut || u.chest.userData.off) S.links = S.links.filter(([a, b]) => (a < SHO + 6 && a !== HIPS) === (b < SHO + 6 && b !== HIPS) || a === HIPS && b === CHEST);
  // a part a blade took weighs nothing and rests on nothing (but a trunk cut away still lies on the floor, unseen: below it, it would drag the legs about)
  const cut = (o, ...i) => { if (o && (o.userData.cut || o.userData.off)) for (const k of i) S.free[k] = true; };
  cut(u.thighL, KNEE, FOOT); cut(u.thighR, KNEE + 1, FOOT + 1); cut(u.shinL, FOOT); cut(u.shinR, FOOT + 1); cut(u.head, HEAD);
  cut(u.chest, CHEST, HEAD, SHO, SHO + 1, ELB, ELB + 1, HAND, HAND + 1);
  S.arms.forEach((A, i) => { if (A){ cut(A.a, ELB + i, HAND + i); cut(A.el, HAND + i); } });
  for (let i = 0; i < N; i++) if (S.free[i]) S.w[i] *= 3;
  if (pinned){ for (const i of [HIPS, HIP, HIP + 1]) S.w[i] = 0; S.vel.set(0, 0, 0); S.at.copy(g.position); return S; }
  letFly(e, S, fwd);
  return S;
}

/* the speed he goes with: the blow's (e.vel, as enemies/damage.js gave it), more of it high up than at the feet, his own running, a turn, and
   the part that was struck struck hardest */
function letFly(e, S, fwd){
  const { v, p } = S, B = RAG.blow, L = e.legs, sp = Math.hypot(e.vel.x, e.vel.z), air = clamp((Math.max(sp, Math.abs(e.vel.y)) - 3) / (B.thrownFrom - 3), 0, 1);
  const part = i => i === HEAD ? B.head : i === CHEST || i >= SHO && i < HIP ? B.chest : i === HIPS || i === HIP || i === HIP + 1 ? B.hips : i === KNEE || i === KNEE + 1 ? B.knee : B.foot;
  let rx = 0, rz = 0;
  if (L && !e.reeled){ const r = Math.hypot(L.vx, L.vz); if (r > 0.6 && r < 14){ const k = Math.min(r, RAG.runMost) / r * RAG.run * (1 - air); rx = L.vx * k; rz = L.vz * k; } }
  const turn = clamp(e.fallYaw ?? e.crumpleYaw ?? rand(-0.8, 0.8), -RAG.spin, RAG.spin), h = p[HIPS];
  for (let i = 0; i < N; i++){
    const k = part(i), m = k + (1 - k) * air * 0.88;
    v[i].set(e.vel.x * m + rx * (0.5 + 0.5 * k), Math.max(0, e.vel.y) * (0.25 + 0.75 * air) + Math.min(0, e.vel.y), e.vel.z * m + rz * (0.5 + 0.5 * k));
    if (i >= ELB && i < HIP || i >= KNEE) v[i].set(v[i].x + rand(-B.loose, B.loose), v[i].y, v[i].z + rand(-B.loose, B.loose));   // (no two fall alike)
    v[i].x += turn * (p[i].z - h.z); v[i].z -= turn * (p[i].x - h.x);
  }
  // no blow behind it at all: he still has to go one way
  if (sp < 0.5 && !rx && !rz){ const k = Math.random() < 0.55 ? 0.9 : -0.8; for (const i of [CHEST, HEAD, SHO, SHO + 1]) v[i].addScaledVector(fwd, k); }
  const H = e.hitAs; e.hitAs = null;
  if (H && sp < 30){
    const x = H.x, z = H.z, K = RAG.hit;
    if (H.zone === 2){ v[HEAD].x += x * K.head; v[HEAD].z += z * K.head; v[CHEST].x += x * K.head * 0.4; v[CHEST].z += z * K.head * 0.4; }
    else if (H.zone === 0){ const i = H.at.distanceToSquared(p[KNEE]) < H.at.distanceToSquared(p[KNEE + 1]) ? 0 : 1; for (const j of [KNEE, FOOT]){ v[j + i].x += x * K.legs; v[j + i].z += z * K.legs; } }
    else { const i = H.at.distanceToSquared(p[SHO]) < H.at.distanceToSquared(p[SHO + 1]) ? 0 : 1; v[SHO + i].x += x * K.chest; v[SHO + i].z += z * K.chest; v[ELB + i].x += x * K.chest * 0.6; v[ELB + i].z += z * K.chest * 0.6; }
  }
  mid(S, S.vel); e.vel.copy(S.vel);
  _a.copy(v[CHEST]).setY(0); if (_a.lengthSq() > 0.2) S.dir.copy(_a.normalize());
}
const mid = (S, out) => out.copy(S.v[HIPS]).multiplyScalar(0.5).addScaledVector(S.v[CHEST], 0.5);

// what else moved the body since: carried over to every point
function follow(e, S){
  const g = e.group, dx = g.position.x - S.at.x, dy = g.position.y - S.at.y, dz = g.position.z - S.at.z;
  if (dx || dy || dz) for (const p of S.p){ p.x += dx; p.y += dy; p.z += dz; }
  S.at.copy(g.position);
}

/* one frame of the fall. True once he lies still. */
export function ragStep(e, dt){
  const fresh = !e.rag, S = e.rag || begin(e, false), g = e.group;
  if (!fresh){
    follow(e, S);
    _w.subVectors(e.vel, S.vel);
    if (_w.lengthSq() > 1e-4){ for (let i = 0; i < N; i++) S.v[i].addScaledVector(_w, 1); S.still = false; S.quiet = 0; if (_w.lengthSq() > 9) S.t = Math.min(S.t, 0.5); }
  }
  if (S.still) return true;
  S.posed = false;
  sim(S, dt);
  rootTo(e, S);
  mid(S, S.vel); if (S.still) S.vel.set(0, 0, 0); e.vel.copy(S.vel); S.at.copy(g.position);
  return S.still;
}
// down, for whatever waits on a body falling
export const ragDown = e => { const S = e.rag; if (!S) return false; const y = groundAt(S.p[HIPS].x, S.p[HIPS].z, S.p[HIPS].y + 0.3) + RAG.down * S.s; return S.still || S.t > 0.3 && S.p[HIPS].y < y && S.p[CHEST].y < y + 0.12; };

function sim(S, dt){
  const n = Math.max(1, Math.min(4, Math.ceil(dt / RAG.steps - 0.01))), h = Math.min(dt, RAG.steps * 4) / n;
  for (let k = 0; k < n; k++) substep(S, h);
}
const floorY = [];
function substep(S, h){
  const ease = clamp((S.t - RAG.open.from) / RAG.open.over, 0, 1);   // (a heap comes undone as he goes slack)
  const { p, v, o, s, w } = S, G0 = RAG.gravity * (shared.gravMul ?? 1), tone = S.pinned ? 0 : clamp(1 - S.t / S.hold, 0, 1), drag = Math.exp(-(RAG.drag + (S.t > RAG.slack.from && !S.pinned && p[CHEST].y < 0.4 * s + floorY[CHEST] ? RAG.slack.drag * (1 + (S.t - RAG.slack.from) * RAG.slack.more) : 0)) * h);
  S.t += h;
  if (S.t > S.hold) topple(S, h);
  let had = 0, has = 0;   // the energy he moves with, before his joints have their say and after: they may only take it away
  for (let i = 0; i < N; i++){
    o[i].copy(p[i]);
    if (!w[i]) continue;
    const held = i < 5 || i === HIP || i === HIP + 1 ? RAG.hold.lift * tone : 0;
    v[i].y -= G0 * (1 - held) * h; v[i].multiplyScalar(drag);
    had += v[i].lengthSq() / w[i];
    p[i].addScaledVector(v[i], h);
    floorY[i] = S.free[i] && !S.free[CHEST] ? -1e3 : groundAt(p[i].x, p[i].z, o[i].y + 0.12) + RADIUS[i] * s;
  }
  for (let it = 0; it < RAG.solve; it++){
    for (const [a, b, shut, hi, k, more] of S.links){
      const lo = shut + more * ease;
      const A = p[a], B = p[b], dx = B.x - A.x, dy0 = B.y - A.y, dz = B.z - A.z, d = Math.sqrt(dx * dx + dy0 * dy0 + dz * dz) || 1e-5;
      const want = d < lo ? lo : d > hi ? hi : d; if (want === d) continue;
      if (d >= shut && d < lo){   // coming undone: he slides open along the floor, it never props him up
        let hx = dx, hz = dz, l = Math.hypot(dx, dz); if (l < 0.05 * s){ hx = -S.dir.x; hz = -S.dir.z; l = 1; }
        const m = (Math.sqrt(Math.max(0, lo * lo - dy0 * dy0)) - Math.hypot(dx, dz)) * RAG.open.pull / l / ((w[a] + w[b]) || 1);
        if (m > 0){ A.x -= hx * m * w[a]; A.z -= hz * m * w[a]; B.x += hx * m * w[b]; B.z += hz * m * w[b]; }
        continue;
      }
      const dy = dy0;
      const wa = w[a], wb = w[b], q = (d - want) / d * k / ((wa + wb) || 1);
      A.x += dx * q * wa; A.y += dy * q * wa; A.z += dz * q * wa; B.x -= dx * q * wb; B.y -= dy * q * wb; B.z -= dz * q * wb;
    }
    joints(S);
    for (let i = 0; i < N; i++) if (w[i] && p[i].y < floorY[i]) p[i].y = floorY[i];
  }
  if (!S.pinned) for (const i of WALLED) if (!S.free[i]) collideSolids(p[i], 0.14 * s, false);
  let most = 0;
  for (let i = 0; i < N; i++){
    if (!w[i]) continue;
    const vy = v[i].y;
    v[i].subVectors(p[i], o[i]).multiplyScalar(1 / h);
    if (p[i].y <= floorY[i] + 0.004){   // on the floor: held by it
      const grip = 1 - (1 - RAG.grip * (S.t < S.hold && i >= FOOT ? 1.6 : 1)) ** (h * 60), lost = clamp(grip, 0, 0.98);
      v[i].x *= 1 - lost; v[i].z *= 1 - lost; if (vy < -2.5) v[i].y = -vy * RAG.bounce; else if (v[i].y > 0) v[i].y *= 0.3;
    }
    const sp = v[i].lengthSq(); if (sp > 900) v[i].multiplyScalar(30 / Math.sqrt(sp));
    has += v[i].lengthSq() / w[i];
  }
  const tame = !S.pinned && has > had ? Math.sqrt(had / has) : 1;
  for (let i = 0; i < N; i++) if (w[i]){ if (tame < 1) v[i].multiplyScalar(tame); if (!S.free[i]) most = Math.max(most, v[i].lengthSq()); }
  const Z = RAG.sleep; S.quiet = Math.sqrt(most) < Z.under ? S.quiet + h : 0;
  if (S.pinned ? S.quiet > Z.for * 3 && p[CHEST].y < floorY[CHEST] + 0.15 * s : S.quiet > Z.for || S.t > Z.most && p[CHEST].y < floorY[CHEST] + 0.5 * s) S.still = true;
}

/* NOBODY KNEELS ON: with his hips down and his chest still up, over he goes, the way he leans or else the way he was struck */
function topple(S, h){
  const { p, v, s, w } = S, up = p[CHEST].y - p[HIPS].y, high = p[HIPS].y - floorY[HIPS];
  if (S.free[CHEST] || high > 0.6 * s || up < 0.2 * s && high < 0.15 * s) return;
  _a.subVectors(p[CHEST], p[HIPS]).setY(0); const l = _a.length();
  if (l > 0.14 * s) _a.multiplyScalar(1 / l); else _a.copy(S.dir);
  const k = RAG.topple * h;
  if (up > 0.2 * s) for (const i of [CHEST, HEAD, SHO, SHO + 1]) if (w[i]) v[i].addScaledVector(_a, k * clamp(up / (0.6 * s), 0.4, 1));
  // on his knees and going forward: the hips come over them after the chest, or he'd fold up on his own lap
  _b.addVectors(p[KNEE], p[KNEE + 1]).multiplyScalar(0.5).sub(p[HIPS]).setY(0);
  if (_b.dot(_a) > -0.3 * s && high > 0.12 * s) for (const i of [HIPS, HIP, HIP + 1]) if (w[i]) v[i].addScaledVector(_a, k);
}
// a moved `m` along `dir` off b, each giving by its weight
function apart(S, a, b, dir, m){ const { p, w } = S, t = w[a] + w[b]; if (!t) return; p[a].addScaledVector(dir, m * w[a] / t); p[b].addScaledVector(dir, -m * w[b] / t); }
/* THE HINGES: a knee bends only backward and an elbow only forward, a thigh doesn't go far behind him, the head doesn't hang in his back */
function joints(S){
  const { p, w, s } = S;
  _x.subVectors(p[HIP + 1], p[HIP]).normalize(); _y.subVectors(p[CHEST], p[HIPS]).normalize(); _z.crossVectors(_x, _y).normalize();   // the trunk's front
  for (let i = 0; i < 2; i++){
    const H = p[HIP + i], K = p[KNEE + i], F = p[FOOT + i];
    // the knee stands forward of the line from hip to ankle, along the leg's own front
    _a.subVectors(F, H); const l2 = _a.lengthSq() || 1e-5, t = clamp(_b.subVectors(K, H).dot(_a) / l2, 0, 1);
    _c.copy(_z).addScaledVector(_a, -_z.dot(_a) / l2);   // his front, square to the leg
    if (_c.lengthSq() < 0.04) _c.copy(_y).negate().addScaledVector(_a, _y.dot(_a) / l2);   // (the leg straight out ahead: the knee points up at his face)
    if (_c.dot(_y) < -0.7 && _a.dot(_z) > 0) _c.negate();
    _c.normalize();
    const off = _b.sub(_d.copy(_a).multiplyScalar(t)).dot(_c), need = 0.02 * s;
    if (off < need && w[KNEE + i]){ const m = (need - off) * 0.5; K.addScaledVector(_c, m); F.addScaledVector(_c, -m * 0.5); if (w[HIP + i]) H.addScaledVector(_c, -m * 0.3); }
    if (S.free[CHEST]) continue;   // (no trunk to be held against)
    // the thigh behind the trunk's line, and out to the side
    _b.subVectors(K, H); const back = _b.dot(_z), len = 0.48 * s, lim = -0.3 * len; if (back < lim) apart(S, KNEE + i, HIPS, _z, (lim - back) * 0.5);
    const out = _b.dot(_x) * (i ? 1 : -1), wide = 0.55 * len, inn = -0.2 * len;
    if (out > wide) apart(S, KNEE + i, HIPS, _x, (wide - out) * 0.5 * (i ? 1 : -1)); else if (out < inn) apart(S, KNEE + i, HIPS, _x, (inn - out) * 0.5 * (i ? 1 : -1));
    // the hands and elbows keep out of the trunk
    for (const j of [ELB + i, HAND + i]){
      _b.subVectors(p[j], p[HIPS]); const up = _b.dot(_y); if (up < -0.05 * s || up > 1.05 * s) continue;
      _b.addScaledVector(_y, -up); const d = _b.length(), r = (j < HAND ? 0.24 : 0.2) * s; if (d < r && d > 1e-4) apart(S, j, up > 0.5 * s ? CHEST : HIPS, _b, (r - d) / d * 0.6);
    }
  }
  _b.subVectors(p[HEAD], p[CHEST]); const b = _b.dot(_z), l = 0.17 * s, m = b < -0.55 * l ? -0.55 * l - b : b > 0.75 * l ? 0.75 * l - b : 0; if (m) apart(S, HEAD, CHEST, _z, m * 0.5);
}

// a turn from its x and y axes (y held, x squared to it)
const frame = (x, y, out) => { _z.crossVectors(x, y).normalize(); _x.crossVectors(y, _z).normalize(); return out.setFromRotationMatrix(_m.makeBasis(_x, y, _z)); };

/* the root goes to the hips: turned with them, between the way the trunk lies and the way the thighs do */
const _rq = Q();
function rootTo(e, S){
  const { p } = S, g = e.group;
  _y.subVectors(p[CHEST], p[HIPS]).normalize();
  _a.addVectors(p[KNEE], p[KNEE + 1]).multiplyScalar(0.5); _a.subVectors(p[HIPS], _a).normalize();
  _y.addScaledVector(_a, S.free[KNEE] || S.free[KNEE + 1] ? 0 : 0.35).normalize();
  frame(_b.subVectors(p[HIP + 1], p[HIP]), _w.copy(_y), _rq);
  g.quaternion.copy(_rq);
  g.position.copy(p[HIPS]).addScaledVector(_w, -S.hipY);
}

/* every joint turned to the points: last thing in the frame, over whatever the legs and the upper body were given */
const _gq = Q(), _cq = Q(), _wq = Q();
export function ragPose(e, again = false){   // (again: something else has posed him this frame)
  const S = e.rag; if (!S || S.posed && !again) return;
  const { p } = S, g = e.group, u = g.userData;
  if (!S.pinned) follow(e, S);
  if (u.vis && u.vis !== g){ u.vis.position.set(0, 0, 0); u.vis.quaternion.identity(); }
  _gq.copy(g.quaternion);
  const put = (o, q, parent) => { if (o.userData.cut && o !== u.chest) return; _q2.copy(parent); const pre = S.pre.get(o); if (pre) _q2.multiply(pre); o.quaternion.copy(_q2.invert()).multiply(q); };
  // the chest: from its joint at the waist to the neck, square to the shoulders
  _a.set(0, S.chestY, 0).applyQuaternion(_gq).add(g.position);
  _w.subVectors(p[CHEST], _a).normalize();
  frame(_b.subVectors(p[SHO + 1], p[SHO]), _w, _cq); put(u.chest, _cq, _gq);
  // a cape off the shoulders lies along his back (it hangs from the root, which goes with the hips)
  const C = u.cape0;
  if (C && !C.userData.cut && u.chest.position.y < (S.capeAt || (S.capeAt = C.position.clone())).y - 0.4){
    _q2.copy(_gq).invert().multiply(_cq);
    C.position.copy(S.capeAt).sub(u.chest.position).applyQuaternion(_q2).add(u.chest.position);
    C.quaternion.copy(_q2); for (const b of [u.cape1, u.cape2]) if (b) b.rotation.set(0, 0, 0);
  }
  // the head: up its own way, facing with the chest
  _w.subVectors(p[HEAD], p[CHEST]).normalize(); frame(_b.set(1, 0, 0).applyQuaternion(_cq), _w, _wq); put(u.head, _wq, _cq);
  for (let i = 0; i < 2; i++){
    const A = S.arms[i];
    if (A) limb(A.a, A.el, p[SHO + i], p[ELB + i], p[HAND + i], S.z[i], 1, _cq, put);
    limb(i ? u.thighR : u.thighL, i ? u.shinR : u.shinL, p[HIP + i], p[KNEE + i], p[FOOT + i], S.kz[i], -1, _gq, put);
    const f = i ? u.footR : u.footL; if (!f.userData.cut) f.rotation.set(0.55, 0, 0);
  }
  if (S.still) S.posed = true;
}
/* two bones and the hinge between them. way: +1 the lower one bends forward (an elbow), -1 back (a knee). z: the limb's own front, kept from
   frame to frame, since a straight limb doesn't say */
function limb(a, el, P0, P1, P2, z, way, parent, put){
  _w.subVectors(P0, P1).normalize(); _d.subVectors(P2, P1).normalize();
  const c = clamp(-_d.dot(_w), -1, 1), bend = Math.acos(c);
  _c.copy(_d).addScaledVector(_w, -_d.dot(_w)).multiplyScalar(way);
  const k = clamp((Math.sin(bend) - 0.08) / 0.25, 0, 1);
  z.addScaledVector(_w, -z.dot(_w)); if (z.lengthSq() < 1e-6) z.set(_w.z, 0, -_w.x); z.normalize();
  if (k > 0 && _c.lengthSq() > 1e-8) z.lerp(_c.normalize(), k * 0.6).addScaledVector(_w, -z.dot(_w)).normalize();
  frame(_b.crossVectors(_w, z), _w, _wq); put(a, _wq, parent);
  if (el && !el.userData.cut) el.quaternion.setFromAxisAngle(X, -bend * way);
}

// let go of the hips (a guest's copy, once the host has no more to say of it)
export function ragLoose(e){ const S = e.rag; if (!S || !S.pinned) return; S.pinned = S.still = S.posed = false; S.quiet = 0; for (const i of [HIPS, HIP, HIP + 1]) S.w[i] = 1 / MASS[i]; S.at.copy(e.group.position); mid(S, S.vel); e.vel.copy(S.vel); }
/* a co-op guest's copy (net/foes.js): the hips are the host's, the rest of him falls here */
export function ragGuest(e, dt, ready){
  if (!ready || !ragFits(e) || waits(e)) return;
  const S = e.rag || begin(e, true), g = e.group;
  if (!S.pinned) return;
  hang(S, g);
  if (!S.still || g.position.distanceToSquared(S.at) > 1e-5){ S.still = false; S.posed = false; S.at.copy(g.position); sim(S, dt); hang(S, g); }
  ragPose(e, true);
}
function hang(S, g){
  const u = g.userData, w = (u.thighR.position.x - u.thighL.position.x) / 2 * (g.scale.x || 1) * (u.legScale || 1);
  S.p[HIPS].copy(_w.set(0, S.hipY, 0).applyQuaternion(g.quaternion)).add(g.position);
  _a.set(1, 0, 0).applyQuaternion(g.quaternion); S.p[HIP].copy(S.p[HIPS]).addScaledVector(_a, -w); S.p[HIP + 1].copy(S.p[HIPS]).addScaledVector(_a, w);
}

/* the host's: is it time for the body to go limp? (enemies/ai.js, a felled foe's every frame) */
export function ragTakes(e){
  if (!e.dead || !ragFits(e)) return false;
  if (e.rag) return true;
  if (waits(e)) return false;
  if (e.defeat) e.defeat.live = false;
  return true;
}
/* A STEP OR TWO FIRST: a man shot standing is driven back on his feet (his legs run as they do for anyone who moves), then goes. True while he reels */
export function ragReel(e, dt){
  const r = e.reelT;
  if (!(r > 0) || e.rag || !ragFits(e)) return false;
  const g = e.group, W = RAG.reel; e.reelT = r - dt;
  const k = clamp(r / 0.25, 0.35, 1); g.position.x += e.reelX * W.speed * k * dt; g.position.z += e.reelZ * W.speed * k * dt;
  const y = g.rotation.y, f = e.reelX * Math.sin(y) + e.reelZ * Math.cos(y);
  g.rotation.x += (f * W.lean - g.rotation.x) * (1 - Math.exp(-9 * dt));
  if (e.reelT <= 0){ e.reeled = true; e.vel.set(e.reelX * W.speed, 0, e.reelZ * W.speed); }
  return true;
}
/* a shot man's odds of it (enemies/shotreact.js) */
export function reelMaybe(e, x, z){
  const W = RAG.reel, L = e.legs;
  if (e.t.heavy || e.t.fly || e.group.position.y > 0.4 + groundAt(e.group.position.x, e.group.position.z, e.group.position.y + 0.3) || L && Math.hypot(L.vx, L.vz) > 2.2 || Math.random() > W.odds) return;
  e.reelT = rand(...W.time); e.reelX = x; e.reelZ = z;
}
