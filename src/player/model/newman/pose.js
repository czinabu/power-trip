// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN IN THE HERO'S POSE (man.js). The game goes on moving its own hero (rig.js), every pose, blend and mode of it, and as a picture is
// drawn this lays that pose on the new man's joints, who has a real man's lengths and more joints: each limb points where the hero's points, his feet
// stand where the hero's stand, his hands close on whatever the hero holds, exactly where the game holds it. The rest of a body follows by itself:
// collarbones go after the shoulder, the turn of a hand runs up the forearm, a knee keeps its size as it folds (rig.helpers), the toes stay on the floor.
//
// Everything here is in the new man's own frame: rig units, y up, facing +z, his left at +x. The hero is drawn mirrored (rig.js MIRROR), so his turns
// are taken out of the mirror first. rig: his file's (tools/newman): joints, how each bone turns from the pose he was modelled in to a hero standing
// with every joint at zero (hang), his palms, and his fingers for each way to hold a hand.

import * as THREE from 'three';
import { DIM } from '../rig.js';
import { saberFistAt } from '../weapons.js';
import { BELT } from './hilt.js';

export const HANDS = {
  flex: 62, thumb: 28, little: 42,      // how far a wrist bends: to the palm or back, to the thumb, to the little finger (degrees)
  slant: [4, 38],                       // a hilt lies across the palm at a slant
  lets: [40, 90],                       // a hilt this far off what the hand can follow (a flourish spins it) leaves the hand alone: from, wholly
  apart: 0.117,                         // his fists on one hilt are at least this far apart
  fore: [0.17, 0.3],                    // the hero's off hand this near the line of a long gun is under it: wholly, not at all
  near: [0.05, 0.144],                  // the hero's off hand this near the hilt is on it: wholly, not at all
  on: 10, turns: 0.04,                  // a hand takes hold and lets go over 1 / on seconds; how it turns in its grip comes after the hilt by so long (seconds), so it never snaps round
  lean: 0.08, turn: 12, stretch: 1.07,  // reaching for it he puts his shoulder forward by up to so much, then turns his chest after it (degrees), and only then is his arm drawn up to this much longer
  thigh: { from: [0.3, 1], front: [0.05, -0.005], thick: [0.15, 0.1], over: 0.034, wrist: 0.06 },      // his thigh is thicker than the hero's: from here to there along it (0 hip, 1 knee) its middle lies so far to the front, and it is so thick; and with the skirt between, a hand on it is so much further out, and a wrist
  rest: [0.03, 0.12],                   // a free hand that would be this deep in it lies on it instead, palm down: not at all, wholly
  clear: 0.03,                          // (seconds) how soon he is out of his thigh the way it goes now: in a tuck the nearest way out changes sides in one frame
  hilt: [0.03, 0.06, 0.16],             // her free hand goes by a hilt on her belt with so much room, and how far before or behind it counts as beside it: wholly, not at all
  past: [1.5, 4],                       // a hand going by the hilt this fast (along it and away from it, per second) doesn't take it: may, never
};
const D = Math.PI / 180, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), vec = a => new THREE.Vector3(a[0], a[1], a[2]), quat = a => new THREE.Quaternion(a[1], a[2], a[3], a[0]);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const I = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

const _u = V(), _v = V(), _w = V(), _p = V(), _q = Q(), _r = Q(), _t = Q();
/* the turn that brings one way round to another, the short way */
function between(a, b, out){ _w.crossVectors(a, b); out.set(_w.x, _w.y, _w.z, 1 + a.dot(b)); return out.lengthSq() < 1e-10 ? out.identity() : out.normalize(); }
/* that share of a turn, the short way */
function share(q, k, out){
  const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z); if (l < 1e-9) return out.identity();
  const a = Math.atan2(l, q.w * s) * k, m = Math.sin(a) / l * s; return out.set(q.x * m, q.y * m, q.z * m, Math.cos(a));
}
/* the part of a turn that is about an axis (the rest of it, before that: q · twist⁻¹) */
function twist(q, ax, out){ const d = q.x * ax.x + q.y * ax.y + q.z * ax.z; out.set(d * ax.x, d * ax.y, d * ax.z, q.w); return out.lengthSq() < 1e-12 ? out.identity() : out.normalize(); }
const soft = (x, most) => { const a = Math.abs(x); return a < most * 0.6 ? x : Math.sign(x) * most * (0.6 + 0.4 * Math.tanh((a - most * 0.6) / (most * 0.4))); };

/* guns: what a gunner has in his hands (gunner.js) is held as well: blasters, long guns and the Darksaber */
export function makePose(rig, bones, R, target, thick = 1, size = 1, guns = false){
  const at = Object.fromEntries(rig.joints.map((j, i) => [j.n, i])), up = rig.joints.map(j => j.p), T = bones.map(b => b.position.clone()), W = rig.joints.map(Q), X = rig.joints.map(V);
  const helps = rig.helpers.map(h => ({ ...h, base: rig.joints[h.of].n.split('.')[0], side: rig.joints[h.of].n.split('.')[1] })), own = rig.joints.map((j, i) => i).filter(i => !rig.helpers.some(h => h.n === i));
  const mid = T[at['thigh.L']].clone().add(T[at['thigh.R']]).multiplyScalar(0.5), J = n => at[n];
  const hips = J('hips'), spine = J('spine'), chest = J('chest'), neck = J('neck'), head = J('head');
  const FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'].flatMap(f => [1, 2, 3].map(k => f + k));
  const sides = ['L', 'R'].map(s => {
    const i = Object.fromEntries(['clavicle', 'upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot', 'toes'].map(n => [n, J(n + '.' + s)])), P = rig.palm[s], ax = n => vec(rig.axis[n + '.' + s]), m = s === 'L' ? 1 : -1;
    const palm = { a: vec(P.along), c: vec(P.across), p: vec(P.out), fist: vec(P.fist) }, fa = ax('forearm'), e1 = palm.p.clone().addScaledVector(fa, -palm.p.dot(fa)).normalize(), e2 = new THREE.Vector3().crossVectors(fa, e1); if (e2.dot(palm.c) < 0) e2.negate();
    const toe = T[i.toes], flat = Math.hypot(toe.x, toe.z), f = saberFistAt(-m);
    return { s, m, i, palm, mid: palm.fist.clone().addScaledVector(palm.p, -0.045), fa, e1, e2, x1: new THREE.Vector3().crossVectors(e1, palm.a).normalize(), x2: new THREE.Vector3().crossVectors(e2, palm.a).normalize(), arm: R['arm' + s], leg: R['leg' + s],
      hang: Object.fromEntries(['upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot'].map(n => [n, quat(rig.hang[n + '.' + s])])), rest: new THREE.Vector3(DIM.shX * m, DIM.shY, 0).multiplyScalar(size), collar: T[i.upperarm].clone().normalize(),
      longer: flat - 0.115, toeAx: new THREE.Vector3(toe.z, 0, -toe.x).normalize(), toeWay: new THREE.Vector3(toe.x, 0, toe.z).normalize(), fist: new THREE.Vector3(-f[0], f[1], f[2]),      // (saberFistAt is in the mirrored hero's wrist)
      sh: { q: Q(), p: V() }, el: { q: Q(), p: V() }, wr: { q: Q(), p: V() }, hip: { q: Q(), p: V() }, knee: { q: Q(), p: V() }, ank: { q: Q(), p: V() }, l1: T[i.forearm].length(), l2: T[i.hand].length(), long: 1, short: 0, after: V(), pull: V(), grip: { p: V(), d: V() }, kept: { p: V(), d: V() }, k: 0, want: 0, touch: 0, free: Q(), was: Q(), now: Q(),
      finger: FINGERS.map(n => J(n + '.' + s)), hold: Object.fromEntries(Object.entries(rig.hold).map(([k, h]) => [k, FINGERS.map(n => quat(h[n + '.' + s]))])) };
  });
  // (he was modelled with his chin up a little: he looks where the hero looks)
  const level = Q(), m = rig.face.laid; if (m) new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[4], m[5], m[6], 0, m[8], m[9], m[10], 0, 0, 0, 0, 1).decompose(V(), level, V()); level.invert();
  const [Lt, Rt] = sides, G = { hips: { q: Q(), p: V() }, waist: { q: Q(), p: V() }, torso: { q: Q(), p: V() }, chest: { q: Q(), p: V() }, head: { q: Q(), p: V() } };
  const START = { q: Q(), p: V(), k: 1 }, down = (o, from, to) => { to.q.multiplyQuaternions(from.q, o.quaternion); to.p.copy(o.position).multiplyScalar(from.k).applyQuaternion(from.q).add(from.p); to.k = from.k * o.scale.y; };      // (k: how big the hero is there: newwoman/frame.js)
  const straight = o => { const { q, p } = o; q.set(q.x, -q.y, -q.z, q.w); p.x = -p.x; };       // (out of the mirror)
  const all = [...Object.values(G), ...sides.flatMap(S => [S.sh, S.el, S.wr, S.hip, S.knee, S.ank])];

  /* where a joint is, from the one it hangs on */
  const place = i => X[i].copy(T[i]).applyQuaternion(W[up[i]]).add(X[up[i]]);
  const limb = (i, from, hang) => W[i].multiplyQuaternions(from.q, hang);

  /* two bones, bent so that what hangs at their end is where it is wanted; the joint between stays on the side it is on */
  function reach(iu, il, ie, want, l1, l2, hint){
    const a = X[iu], d = _u.copy(want).sub(a), far = Math.max(d.length(), 1e-4), o = Math.min(far, (l1 + l2) * 0.9995); d.divideScalar(far);
    const x = (o * o + l1 * l1 - l2 * l2) / (2 * o), y = Math.sqrt(Math.max(l1 * l1 - x * x, 0)), p = _p.copy(X[il]).sub(a); p.addScaledVector(d, -p.dot(d));
    if (p.lengthSq() < 1e-5 && hint){ p.copy(hint).sub(a); p.addScaledVector(d, -p.dot(d)); }
    if (p.lengthSq() < 1e-8) p.set(0, 0, -1).addScaledVector(d, d.z); p.normalize();
    const to = _v.copy(d).multiplyScalar(x).addScaledVector(p, y);        // the elbow, from the shoulder
    _p.copy(T[il]).applyQuaternion(W[iu]).normalize(); const e = _elbow.copy(to), q = between(_p, _w2.copy(to).normalize(), _q); W[iu].premultiply(q); W[il].premultiply(q);
    _p.copy(T[ie]).applyQuaternion(W[il]).normalize(); _w2.copy(d).multiplyScalar(o).sub(e); W[il].premultiply(between(_p, _w2.normalize(), _q));
    X[il].copy(a).add(e); X[ie].copy(a).addScaledVector(d, o);
  }
  const _elbow = V(), _w2 = V();

  /* the hand turned as little as it takes to have the hilt run through its grip. way: the hilt, toward the thumb */
  const _g = V(), _d = V();
  function held(S, way, k = 1){
    const { a, c } = S.palm, d = _d.copy(way).applyQuaternion(_r.copy(W[S.i.hand]).invert()), f = clamp(Math.atan2(d.dot(a), -d.dot(c)), HANDS.slant[0] * D, HANDS.slant[1] * D);
    _g.copy(c).multiplyScalar(-Math.cos(f)).addScaledVector(a, Math.sin(f)); const off = Math.acos(clamp(_g.dot(d), -1, 1)) / D, w = k * (1 - ease(off, ...HANDS.lets));
    if (w > 0) W[S.i.hand].multiply(share(between(_g, d, _q), w, _t)); return w;
  }
  /* the hand brought back to where a wrist can hold it; its roll goes into the forearm (the helpers) */
  function wrist(S){
    const L = _r.copy(W[S.i.forearm]).invert().multiply(W[S.i.hand]), ax = S.fa, h = _u.copy(S.palm.a).applyQuaternion(L).dot(ax), fx = Math.atan2(-_u.copy(S.e1).applyQuaternion(L).dot(ax), h), sd = Math.atan2(-_u.copy(S.e2).applyQuaternion(L).dot(ax), h);
    const a = fx - soft(fx, HANDS.flex * D), b = sd - soft(sd, (sd > 0 ? HANDS.little : HANDS.thumb) * D); if (!a && !b) return;
    W[S.i.hand].multiply(_q.setFromAxisAngle(S.x1, a)).multiply(_q.setFromAxisAngle(S.x2, b));
  }
  /* his hand brought to where it belongs, as far as k: on a hilt (spot, and which way it runs) or, with no way given, his wrist to a spot. (way true: a gun, whose hand turns as the hero's does.) First his shoulder goes after it, then the arm */
  const _want = V(), _from = V();
  function bring(S, spot, way, k){
    const { i } = S, aim = () => { if (way) _want.copy(S.palm.fist).applyQuaternion(W[i.hand]).negate().add(spot); else _want.copy(spot); if (k < 1) _want.lerpVectors(_from, _want, k); return _want.distanceTo(X[i.upperarm]) - (S.l1 + S.l2) * 0.995; };
    const arm = over => { if (over > 0) S.long = Math.min(HANDS.stretch, 1 + over / (S.l1 + S.l2) + 0.0055); reach(i.upperarm, i.forearm, i.hand, _want, S.l1 * S.long, S.l2 * S.long, S.el.p); };
    _from.copy(X[i.hand]); if (way && way !== true) held(S, way, k); wrist(S); let over = aim();
    if (over > 0){          // (out of reach: first the shoulder goes after it)
      const to = _v.copy(_want).sub(X[i.upperarm]).normalize().multiplyScalar(Math.min(over * 1.3, HANDS.lean)).add(X[i.upperarm]).sub(X[i.clavicle]).normalize(), from = _u.copy(T[i.upperarm]).applyQuaternion(W[i.clavicle]).normalize();
      W[i.clavicle].premultiply(between(from, to, _q)); _p.copy(X[i.upperarm]); place(i.upperarm); _p.subVectors(X[i.upperarm], _p); X[i.forearm].add(_p); X[i.hand].add(_p); over = aim();
    }
    S.short = Math.max(over, 0) * k; S.after.copy(_want).sub(X[i.upperarm]).normalize(); arm(over); for (let n = 0; n < 2; n++){ wrist(S); arm(aim()); }
    if (settle(S)) arm(aim());
  }
  /* how his hand turns away from the hero's takes a moment (eased: how much of the way it goes now). Says whether it is still on its way */
  let eased = 1, still = true;
  function settle(S){
    const h = W[S.i.hand]; _q.copy(S.free).invert().multiply(h); if (eased >= 1 || S.was.angleTo(_q) < 0.004){ S.now.copy(_q); return false; }
    S.now.slerpQuaternions(S.was, _q, eased); h.multiplyQuaternions(S.free, S.now); still = false; return true;
  }

  /* a free hand stays out of his thighs: beside one it keeps off, and where the hero's sinks into his (sitting, kneeling) it lies on it. His legs are posed by now */
  const _out = V(), _m = V(), _spot2 = V();
  function deepIn(O, p, over){       // how deep a point is in that thigh with so much on it; _out: the way out
    const K = HANDS.thigh, a = X[O.i.thigh], d = _u.copy(X[O.i.shin]).sub(a), l2 = d.lengthSq(), m = _m.copy(p).sub(a), k = clamp((m.dot(d) / l2 - K.from[0]) / (K.from[1] - K.from[0])), front = _w2.set(0, 0, 1).applyQuaternion(W[O.i.thigh]); front.addScaledVector(d, -front.dot(d) / l2).normalize();
    m.addScaledVector(d, -(K.from[0] + (K.from[1] - K.from[0]) * k)).addScaledVector(front, -(K.front[0] + (K.front[1] - K.front[0]) * k)); const far = (K.thick[0] + (K.thick[1] - K.thick[0]) * k) * thick + over, deep = far - m.length(); if (deep <= 0) return 0;
    _out.copy(m).addScaledVector(front, 0.08 * ease(deep, 0, 0.06)).normalize().multiplyScalar(far - m.dot(_out)); return deep;
  }
  /* how far out a hand at p has to go past a hilt that hangs on her belt there. (Hers alone: his shoulders are wide enough for his arms to hang clear of it) */
  function pastHilt(S, p){
    const B = state.hilts && state.hilts.find(b => b.s === S.s); if (!B || !(B.on > 0)) return 0; const [cx, cy, cz] = BELT.clip, q = _u.copy(p).sub(X[hips]).applyQuaternion(_r.copy(W[hips]).invert()), out = q.x * S.m, down = cy - q.y;
    return Math.max(0, cx + Math.max(down, 0) * Math.tan(BELT.leans + B.lean) + BELT.thick[1] + HANDS.hilt[0] - out) * B.on * ease(out, 0.12, 0.24) * ease(down, -0.06, 0.06) * (1 - ease(down, BELT.long, BELT.long + 0.1)) * (1 - ease(Math.abs(q.z - cz - down * BELT.ahead), ...HANDS.hilt.slice(1)));
  }
  function off(S){
    const hand = W[S.i.hand], K = HANDS.thigh, at = _spot2.copy(X[S.i.hand]), mid = () => _p.copy(S.mid).applyQuaternion(hand).add(at);
    for (const O of S === Lt ? [Lt, Rt] : [Rt, Lt]){
      const deep = deepIn(O, mid(), K.over), k = ease(deep, ...HANDS.rest); if (k > 0) hand.premultiply(share(between(_v.copy(S.palm.p).applyQuaternion(hand), _out.normalize().negate(), _q), k, _t));
      if (deepIn(O, at, K.wrist)){ at.add(_out); } if (deepIn(O, mid(), K.over)){ at.add(_out); }
    }
    if (size !== 1){ const far = pastHilt(S, mid()); if (far > 0) at.add(_v.set(far * S.m, 0, 0).applyQuaternion(W[hips])); }
    S.goal.copy(at).sub(X[S.i.hand]).applyQuaternion(_r.copy(W[chest]).invert()); S.push.lerpVectors(S.pushWas, S.goal, easedOff); if (S.push.distanceToSquared(S.goal) > 1e-6) still = false;
    if (S.push.lengthSq() < 1e-6) return false;
    at.copy(S.push).applyQuaternion(W[chest]).add(X[S.i.hand]); bring(S, at, null, 1); return true;
  }

  /* what the hero has in a hand: where it runs through his fist, and which way (toward the thumb) */
  const _chain = [], held_ = (node, root, S) => {
    if (!node || !node.visible || node.parent !== S.arm.wr || !(node.scale.x > 0.01)) return false;
    const g = S.grip; down(node, _hero[S.s], _at); _at2.q.copy(_at.q); if (root && root !== node){ _chain.length = 0; for (let o = root; o && o !== node; o = o.parent) _chain.push(o); while (_chain.length) _at2.q.multiply(_chain.pop().quaternion); }
    g.p.copy(_at.p); g.p.x = -g.p.x; g.d.set(0, 1, 0).applyQuaternion(_at2.q); g.d.x = -g.d.x; return true;
  };
  /* how surely the hero's off hand is under that long gun (its barrel runs along its own z) */
  const under = gun => { down(gun, _hero.R, _at); _u.copy(Lt.fist).setX(-Lt.fist.x).applyQuaternion(_hero.L.q).add(_hero.L.p).sub(_at.p); _v.set(0, 0, 1).applyQuaternion(_at.q); const h = _u.dot(_v); return h > 0.05 ? 1 - ease(_u.addScaledVector(_v, -h).length(), ...HANDS.fore) : 0; };
  const _at = { q: Q(), p: V() }, _at2 = { q: Q(), p: V() }, _hero = { L: { q: Q(), p: V() }, R: { q: Q(), p: V() } };

  /* chest, arms and hands. turn: how far the chest goes after a reaching hand (null: not at all) */
  function upper(turn){
    W[chest].copy(G.chest.q); if (turn) W[chest].premultiply(turn); W[spine].slerpQuaternions(W[hips], W[chest], 0.5); W[neck].slerpQuaternions(W[chest], W[head], 0.5); for (const i of [spine, chest, neck, head]) place(i);
    for (const S of sides){
      const { i, hang } = S; limb(i.upperarm, S.sh, hang.upperarm); limb(i.forearm, S.el, hang.forearm); limb(i.hand, S.wr, hang.hand);
      // the collarbone goes to where the hero's shoulder went
      _v.copy(S.sh.p).sub(G.chest.p).applyQuaternion(_r.copy(G.chest.q).invert()).sub(S.rest).add(T[i.upperarm]).normalize(); W[i.clavicle].multiplyQuaternions(W[chest], between(S.collar, _v, _q));
      place(i.clavicle); place(i.upperarm); place(i.forearm); place(i.hand); S.long = 1; S.short = 0; S.free.copy(W[i.hand]);
    }
    // his hands, the right one first: on what they hold, put to something, or as free as the hero's
    still = true; for (const S of sides) S.push.set(0, 0, 0);
    for (const S of [Rt, Lt]) if (S.k > 0) bring(S, S.grip.p, S.gun || toThumb(S, S.grip.d), S.k); else if (S.touch > 0) bring(S, S.wr.p, null, S.touch); else if (!off(S)){ wrist(S); settle(S); }
  }
  /* what each hand should hold, and how firmly by now. The off hand is on the same hilt as much as the hero's is; a hand that has let go still follows what it held for a moment */
  function holds(inL, inR, step){
    Rt.want = inR ? 1 : 0; Lt.want = inL ? 1 : 0;
    if (inR && !inL){
      const d = Rt.grip.d, f = _spot.copy(Lt.fist).applyQuaternion(Lt.wr.q).add(Lt.wr.p).sub(Rt.grip.p), h = f.dot(d), away = Math.sqrt(Math.max(f.lengthSq() - h * h, 0)), l = Math.abs(h);
      const past = Math.hypot(h - (Lt.h ?? h), away - (Lt.away ?? away)) * HANDS.on / Math.max(step, 1e-4); Lt.h = h; Lt.away = away;
      Lt.want = (1 - ease(away, ...HANDS.near)) * ease(l, 0.03, 0.09) * (1 - ease(l, 0.62, 0.75)) * (1 - ease(past, ...HANDS.past)); if (Lt.want > 0){ Lt.grip.p.copy(Rt.grip.p).addScaledVector(d, Math.sign(h) * Math.max(l, HANDS.apart)); Lt.grip.d.copy(d); }
    }
    for (const S of sides) if (S.armed > 0){ S.gun = true; S.want = S.armed; S.grip.p.copy(S.fist).applyQuaternion(S.wr.q).add(S.wr.p); S.grip.d.set(0, 1, 0); } else if (S.want > 0) S.gun = false;
    let done = true;
    for (const S of sides){
      const { grip, kept } = S; if (S.want > 0){ _r.copy(S.wr.q).invert(); kept.p.copy(grip.p).sub(S.wr.p).applyQuaternion(_r); kept.d.copy(grip.d).applyQuaternion(_r); } else if (S.k > 0){ grip.p.copy(kept.p).applyQuaternion(S.wr.q).add(S.wr.p); grip.d.copy(kept.d).applyQuaternion(S.wr.q); }
      S.k += clamp(S.want - S.k, -step, step); if (S.k !== S.want) done = false;
    }
    return done;
  }
  /* which way along a hilt his thumb points: the way that turns his hand the least */
  const toThumb = (S, d) => { _way.copy(d); if (_v.copy(S.palm.c).applyQuaternion(W[S.i.hand]).dot(_way) > 0) _way.negate(); return _way; };
  /* the smallest turn of his chest that takes his shoulders after the hands that are out of reach. Turning about his spine comes easier than bending, and leaves his head where it is */
  const _turn = Q(), _a = V(), _b = V(), _easy = 0.35;
  function follow(){
    const up_ = _w2.set(0, 1, 0).applyQuaternion(G.chest.q), soften = a => { const y = a.dot(up_); return a.multiplyScalar(_easy).addScaledVector(up_, y * (1 - _easy)); };
    for (const S of sides) S.pull.copy(X[S.i.upperarm]).sub(X[chest]).cross(S.after);
    const l = Lt.pull, r = Rt.pull, sl = Lt.short, sr = Rt.short, L_ = soften(_a.copy(l)), R_ = soften(_b.copy(r)), ll = l.dot(L_), rr = r.dot(R_), lr = l.dot(R_), det = ll * rr - lr * lr; let x = sl > 0 ? sl / Math.max(ll, 0.004) : 0, y = sr > 0 ? sr / Math.max(rr, 0.004) : 0;
    if (sl > 0 && sr > 0 && det > 1e-5){ x = Math.max((sl * rr - sr * lr) / det, 0); y = Math.max((sr * ll - sl * lr) / det, 0); }
    const w = L_.multiplyScalar(x).addScaledVector(R_, y), much = w.length(); if (much < 1e-6) return null; return _turn.setFromAxisAngle(w.divideScalar(much), soft(much, HANDS.turn * D));
  }

  let easedOff = 1; for (const S of sides){ S.push = V(); S.pushWas = V(); S.goal = V(); }
  let last = NaN, fresh = true, passed = 0, calls = 99, calm = true;
  /* time goes on. (Whoever is only posed by hand, with no time passing, is always where he should be) */
  const pass = dt => { passed = Math.min(passed + dt, 0.3); calls = 0; };
  /* lays the hero's pose on him; says whether anything has moved since the last time. by: whose saber and hands it goes by (an ally's are your own record's while he is posed: player/stand-in.js) */
  function solve(by = target){
    down(R.hips, START, G.hips); down(R.waist, G.hips, G.waist); down(R.torso, G.waist, G.torso); down(R.chest, G.torso, G.chest); down(R.head, G.chest, G.head);
    for (const S of sides){ down(S.arm.sh, G.chest, S.sh); down(S.arm.el, S.sh, S.el); down(S.arm.wr, S.el, S.wr); down(S.leg.hip, G.hips, S.hip); down(S.leg.knee, S.hip, S.knee); down(S.leg.ank, S.knee, S.ank); _hero[S.s].q.copy(S.wr.q); _hero[S.s].p.copy(S.wr.p); _hero[S.s].k = S.wr.k; }
    let sum = 0, n = 1; for (const o of all){ sum += o.q.x * n + o.q.y * (n + 1) + o.q.z * (n + 2) + o.p.y * (n + 3) + o.p.x * (n + 4); n += 5; }
    const O = by.offSaber, inR = held_(by.saberHand, by.saberBladeRoot, Rt) || guns && held_(by.darksaberMesh, null, Rt), inL = held_(O && O.node, O && O.root, Lt);
    if (guns){ const P = by.pistols || {}, has = (g, S) => !!g && g.visible && g.parent === S.arm.wr, G = by.rifleMesh; Lt.armed = has(P.L, Lt) ? 1 : 0; Rt.armed = has(P.R, Rt) || has(G, Rt) ? 1 : 0; if (!Lt.armed && has(G, Rt)) Lt.armed = under(G); sum += Lt.armed * 5 + Rt.armed * 3; }
    for (const S of sides){ const h = S.arm.wr.userData.hands, b = S.body = h && h.find(q => q.body); if (b) sum += b.curl * n; n++; if (S === Rt ? inR : inL) sum += S.grip.d.x * n + S.grip.d.y * (n + 1) + S.grip.p.y * (n + 2) + 7; n += 3; }
    const player = by.vis && by._touch !== undefined ? by : null; Rt.touch = player ? ease(player._touch || 0, 0, 1) : 0; Lt.touch = player ? ease(player._touchL || 0, 0, 1) : 0;
    if (size !== 1 && player && player.ride) Lt.touch = Math.max(Lt.touch, player._gripL || 0);      // (a speeder's handle: her shoulders hang lower behind the hero's than his do, so her hand would stop over it)
    sum += Rt.touch * 13 + Lt.touch * 17; const dt = passed; if (sum === last && !fresh && (calm || dt === 0)) return false; if (sum !== last && ++calls > 12) fresh = true; last = sum; passed = 0;
    for (const o of all) straight(o);

    // the trunk: his hips, ribs and head as the hero's; the belly and the neck halfway
    W[hips].copy(G.hips.q); W[head].copy(G.head.q).multiply(level); for (const S of sides){ const { i, hang } = S; limb(i.thigh, S.hip, hang.thigh); limb(i.shin, S.knee, hang.shin); limb(i.foot, S.ank, hang.foot); }
    // his hip joints where the hero's are, higher by as much as his ankles are (his legs are just as long)
    X[hips].addVectors(Lt.hip.p, Rt.hip.p).multiplyScalar(0.5); X[hips].y += rig.sole.ankle - 0.1; X[hips].sub(_v.copy(mid).applyQuaternion(W[hips]));
    for (const S of sides){
      const { i } = S; place(i.thigh); place(i.shin);
      // the ball of his foot where the hero's is, out from his own hip
      const ball = _at.p.set(0, -0.1, 0.115).applyQuaternion(S.ank.q).add(S.ank.p), high = ball.y; ball.add(X[i.thigh]).sub(S.hip.p); ball.y = high + rig.sole.ball; ball.add(_v.set(0, 0, S.longer).applyQuaternion(S.ank.q));
      ball.sub(_v.copy(T[i.toes]).applyQuaternion(W[i.foot])); reach(i.thigh, i.shin, i.foot, ball, T[i.shin].length(), T[i.foot].length(), S.knee.p);
      // the toes along the floor as long as the ball of the foot is on it and the heel is up
      _v.copy(S.toeWay).applyQuaternion(W[i.foot]); const a = clamp(Math.atan2(-_v.y, Math.hypot(_v.x, _v.z)), 0, 60 * D) * (1 - ease(high, 0.018, 0.09)); W[i.toes].copy(W[i.foot]).multiply(_q.setFromAxisAngle(S.toeAx, -a));
    }
    eased = fresh ? 1 : 1 - Math.exp(-dt / HANDS.turns); easedOff = fresh ? 1 : 1 - Math.exp(-dt / HANDS.clear); const done = holds(inL, inR, fresh ? 1 : dt * HANDS.on); fresh = false;
    upper(null); if (Lt.short > 0.004 || Rt.short > 0.004) upper(follow()); for (const S of sides){ S.was.copy(S.now); S.pushWas.copy(S.push); } calm = done && still; state.both = inL ? 0 : Lt.k;

    // onto his joints: each one's turn against the one it hangs on
    for (const i of own) if (up[i] >= 0 && !isFinger[i]) L[i].copy(W[up[i]]).invert().multiply(W[i]); else if (up[i] < 0) L[i].copy(W[i]);
    for (const S of sides){
      const b = S.body, round = S.gun ? S.k * 0.95 : 0, c = Math.max(b ? (b.curl < 0 ? 0.35 : b.curl) : 0.35, round), H = S.hold, A = c < 0.35 ? H.open : H.easy, B = c < 0.35 ? H.easy : b && b.hold !== 'fist' || round ? H.grip : H.fist,      // (round: closed on a gun)
        k = c < 0.35 ? c / 0.35 : (c - 0.35) / 0.65;
      for (let f = 0; f < 15; f++) L[S.finger[f]].slerpQuaternions(A[f], B[f], clamp(k));
    }
    for (const h of helps){
      const ax = axes[h.of], q = L[h.of];
      if (h.kind === 'bend'){ if (h.base === 'upperarm' || h.base === 'thigh'){ _r.copy(q).multiply(twist(q, ax, _t).invert()); share(_r, h.by, L[h.n]); } else share(q, h.by, L[h.n]); }
      else if (h.base === 'forearm') share(twist(L[at['hand.' + h.side]], ax, _t), h.by, L[h.n]); else share(twist(q, ax, _t), h.by - 1, L[h.n]);
    }
    for (let i = 0; i < bones.length; i++) bones[i].quaternion.copy(L[i]);
    bones[hips].position.copy(X[hips]); for (const S of sides) for (const [i, of] of S.drawn) bones[i].position.copy(T[i]).multiplyScalar(of ? S.long : 1);
    return true;
  }
  const _way = V(), _spot = V(), L = rig.joints.map(Q), axes = rig.joints.map(j => rig.axis[j.n] ? vec(rig.axis[j.n]) : null), isFinger = rig.joints.map(j => /^(index|middle|ring|pinky|thumb)\d/.test(j.n)), state = { both: 0, sides, W, X, at };
  // (what moves out when an arm is drawn longer: its elbow and wrist, and the helpers there)
  for (const S of sides) S.drawn = rig.joints.map((j, i) => [i, 1]).filter(([i]) => { const n = rig.joints[i].n; return n === 'forearm.' + S.s || n === 'hand.' + S.s || n.startsWith('forearm.' + S.s + '^') || n.startsWith('hand.' + S.s + '^'); });
  return { solve, pass, state, again(){ last = NaN; fresh = true; } };
}
