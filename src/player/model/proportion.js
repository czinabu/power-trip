// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FIGURE'S PROPORTIONS, laid over the Blender models (model/body.js) as they load. The files are modelled on one
   skeleton (rig.js BUILT) and the game plays another (rig.js DIM); reshape() carries a rest-pose point from the first to
   the second. The body and all that is worn on it go through the same map, so every plate and cuff keeps its fit.

   A limb lengthens along its own bone and keeps its thickness, the trunk shortens between belt and collar, the
   shoulders widen with the ribs and waist under them, and the head and hands scale about their joints. Each map is continuous all
   along its limb, and a point on a seam (skinned to trunk and limb both) takes a share of each, as its skin does. */

import * as THREE from 'three';
import { BUILT, DIM, PROPORTIONED } from './rig.js';

/* head: how large a hero's head or helmet is against the model. A helmet is worn over a head, so it stands taller than
   one, but at the size modelled the helmeted heroes came out about five and a half helmets tall, which reads as a toy
   figure; nearer six and a half reads as a man in armour. hand: they were as long as the face and hair together, where a
   hand is about three quarters of that. */
const HEAD = { jedi: 0.97, mando: 0.86, trooper: 0.86 }, HAND = 0.94, FOOT = 0.9;
export const headScale = hero => PROPORTIONED ? HEAD[hero] || 1 : 1;
export const HAND_SCALE = PROPORTIONED ? HAND : 1;
const NECK = -0.04;   // the height heads scale about, from the head joint: the collar, so a helmet's rim stays on the neck
const SEAT = { mando: 0.012, trooper: 0.028 };   // ...and how far a helmet sits down toward the collar, over less neck than a bare head shows
export const headLift = hero => NECK * (1 - headScale(hero)) - (PROPORTIONED ? SEAT[hero] || 0 : 0);   // where that puts the head's own origin

const HIP_DROP = 0.06, REST = 0.12;   // the leg joints under the hips, the arms' lean at rest (rig.js buildRig)
const chestOf = D => D.hipY + D.torsoY + D.chestY;
const B0 = { hip: BUILT.hipY - HIP_DROP, sh: chestOf(BUILT) + BUILT.shY }, B1 = { hip: DIM.hipY - HIP_DROP, sh: chestOf(DIM) + DIM.shY };
const RISE = DIM.hipY - BUILT.hipY;

// a smooth-enough curve through [from, to] pairs, running on at the end pairs' offsets
function through(knots){
  return y => {
    if (y <= knots[0][0]) return y + knots[0][1] - knots[0][0];
    for (let i = 1; i < knots.length; i++){
      const [a, p] = knots[i - 1], [b, q] = knots[i];
      if (y <= b) return p + (q - p) * (y - a) / (b - a);
    }
    const [a, p] = knots[knots.length - 1]; return y + p - a;
  };
}
// the trunk's heights: the pelvis rides up whole, the belt nearly whole, and the rest is taken up from there to the shoulders
const trunkY = through([[B0.hip, B0.hip + RISE], [1.18, 1.18 + RISE], [1.3, 1.3 + RISE * 0.92], [B0.sh, B1.sh]]);
// ...and its width, by the height on the model: the belt as it was, the waist and ribs let out with the shoulders, the collar as it was
const WIDE = PROPORTIONED ? [[1.08, 1], [1.2, 1.08], [1.42, 1.17], [1.58, 1.15], [1.72, DIM.shX / BUILT.shX], [1.88, DIM.shX / BUILT.shX], [1.99, 1]] : [[0, 1]];
function wideAt(y){
  if (y <= WIDE[0][0]) return WIDE[0][1];
  for (let i = 1; i < WIDE.length; i++) if (y <= WIDE[i][0]){
    const [a, p] = WIDE[i - 1], [b, q] = WIDE[i], t = (y - a) / (b - a);
    return p + (q - p) * t * t * (3 - 2 * t);
  }
  return WIDE[WIDE.length - 1][1];
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* FLESH: the muscle under the clothes. Cloth and plate are laid over a smoothed body, so a limb came out a tube of one
   thickness from end to end and the shoulders a level shelf. This gives each limb its own outline back, as a share of
   its radius round the bone: a deltoid that ends in a waist over the biceps, a forearm full under the elbow and fine at the
   wrist, a thigh that sweeps out and closes on the knee, a calf high on the back of a slim ankle. And the trunk its own:
   the neck runs down into sloping shoulders, the chest and the seat stand out. Everything worn goes through the same map,
   so it all keeps its fit. t: along the bone (0..1) · fwd, out: which side of it (-1..1, forward and away from the body).
   ?flesh=<n> sets how much of it (0: none), to compare */
let FLESH = typeof location === 'undefined' ? 1 : +(new URLSearchParams(location.search).get('flesh') ?? 1);
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hill = (x, mid, half) => Math.exp(-(((x - mid) / half) ** 2)), side = x => 0.5 + 0.5 * x;
const MUSCLE = {
  upper: (t, fwd, out) => 0.17 * hill(t, 0.2, 0.14) * side(out) + 0.13 * hill(t, 0.62, 0.17) * side(fwd) + 0.1 * hill(t, 0.52, 0.18) * side(-fwd) - 0.05 * hill(t, 0.4, 0.07) * side(out),
  fore: (t, fwd, out) => 0.17 * hill(t, 0.24, 0.16) * (0.7 + 0.3 * out) - 0.13 * hill(t, 0.84, 0.15) - 0.1 * step(-0.1, 0.1, t),
  thigh: (t, fwd, out) => 0.1 * hill(t, 0.42, 0.22) * side(fwd) + 0.08 * hill(t, 0.32, 0.24) * side(out) + 0.12 * hill(t, 0.48, 0.2) * side(-fwd),
  shin: (t, fwd, out) => 0.17 * hill(t, 0.27, 0.16) * side(-fwd) + hill(t, 0.22, 0.14) * (out > 0 ? 0.07 : -0.03) * out - 0.13 * hill(t, 0.8, 0.14) * (1 - step(0.98, 1.08, t)),
};
const JOINT = { arm: 0.07, leg: 0.09 };   // how far an elbow and a knee draw in, both bones alike
const _r = new THREE.Vector3(), _c = new THREE.Vector3();
// a point, moved out from the bone it lies on (root: the limb's first joint, ax: down it, a, b: its two bones' lengths, s: its side)
function flesh(v, root, ax, a, b, s, first, second, joint, out){
  const along = _r.copy(v).sub(root).dot(ax);
  if (!FLESH || along < -0.08) return out.copy(v);
  _c.copy(root).addScaledVector(ax, along); _r.copy(v).sub(_c);
  const r = _r.length() || 1, fwd = _r.z / r, off = _r.x * s / r, up = along < a;
  const k = (up ? first(along / a, fwd, off) : second((along - a) / b, fwd, off)) - joint * hill(along, a, 0.045);
  return out.copy(_c).addScaledVector(_r, 1 + FLESH * k * step(-0.08, 0, along));
}
const lump = (x, y, z, c, r) => { const d = Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]); return d < 1 ? (1 - d * d) ** 2 : 0; };
// the trunk's own, which the tops of the limbs share, so a seam between the two moves as one
function fleshTrunk(v, out){
  const x = Math.abs(v.x), { y, z } = v; out.copy(v);
  if (!FLESH) return out;
  // the slope from the neck to the point of the shoulder (fuller behind, where the trapezius is)
  out.y += FLESH * (0.021 * step(0.045, 0.085, x) * (1 - step(0.11, 0.21, x)) * step(1.84, 1.93, y) * (0.45 + 0.55 * step(0.09, -0.02, z)) - 0.016 * step(0.16, 0.27, x) * step(1.82, 1.9, y));
  out.z += FLESH * (0.012 * lump(x, y, z, [0.095, 1.72, 0.18], [0.12, 0.12, 0.12]) - 0.02 * lump(x, y, z, [0.085, 1.07, -0.14], [0.11, 0.13, 0.13]) + 0.008 * lump(x, y, z, [0, 1.42, -0.15], [0.09, 0.17, 0.1]));
  return out;
}

const _t = new THREE.Vector3();
const trunk = (v, out) => { fleshTrunk(v, _t); return out.set(_t.x * wideAt(_t.y), trunkY(_t.y), _t.z); };
const HIP = [-1, 1].map(s => new THREE.Vector3(BUILT.hipX * s, B0.hip, 0)), DOWN = new THREE.Vector3(0, -1, 0);
const THIGH = { jedi: 0.14, mando: 0.08, trooper: -0.1 };   // a fuller thigh under the hips (a trooper's plates stand out past it already, and came through his kama)
export const thighGrow = hero => PROPORTIONED ? 1 + Math.max(0, THIGH[hero] || 0) : 1;   // ...and how much more room the cloth over it needs (index.js bodyCapsules)
const legOf = more => (v0, out) => {
  const s = v0.x < 0 ? 0 : 1, v = flesh(fleshTrunk(v0, _t), HIP[s], DOWN, BUILT.thigh, BUILT.shin, s ? 1 : -1, (t, fwd, out) => MUSCLE.thigh(t, fwd, out) + more * hill(t, 0.3, 0.5), MUSCLE.shin, JOINT.leg, _t);
  const down = B0.hip - v.y;
  return out.set(v.x, v.y + B1.hip - B0.hip - clamp(down, 0, BUILT.thigh) * (DIM.thigh / BUILT.thigh - 1) - clamp(down - BUILT.thigh, 0, BUILT.shin) * (DIM.shin / BUILT.shin - 1), v.z);
};
// a foot, boot and all, taken in about its ankle: its length and breadth, not its height, so the sole stays on the ground
const footOf = leg => (v, out) => { const s = v.x < 0 ? -1 : 1; leg(v, out); out.x = DIM.hipX * s + (out.x - DIM.hipX * s) * FOOT; out.z *= FOOT; return out; };
const LEG = Object.fromEntries(Object.entries(THIGH).map(([h, more]) => { const leg = legOf(more); return [h, { leg, foot: footOf(leg) }]; }));
const arm = side => {
  const ax = new THREE.Vector3(-Math.sin(REST) * side, -Math.cos(REST), 0), S0 = new THREE.Vector3(BUILT.shX * side, B0.sh, 0);
  const wrist = S0.clone().addScaledVector(ax, BUILT.upper + BUILT.fore), d = new THREE.Vector3();
  const limb = (v, out) => skin(flesh(fleshTrunk(v, _t), S0, ax, BUILT.upper, BUILT.fore, side, MUSCLE.upper, MUSCLE.fore, JOINT.arm, _t), out);
  const skin = (v, out) => {   // (the joints' own move: the hands take this alone)
    const along = d.copy(v).sub(S0).dot(ax);
    const more = clamp(along, 0, BUILT.upper) * (DIM.upper / BUILT.upper - 1) + clamp(along - BUILT.upper, 0, BUILT.fore) * (DIM.fore / BUILT.fore - 1);
    out.copy(v).addScaledVector(ax, more); out.x += (DIM.shX - BUILT.shX) * side; out.y += B1.sh - B0.sh;
    return out;
  };
  return { limb, hand: (v, out) => skin(d.copy(v).sub(wrist).multiplyScalar(HAND_SCALE).add(wrist).clone(), out) };
};
const ARM = { L: arm(-1), R: arm(1) };
const head = hero => {
  const s = headScale(hero), y0 = BUILT.hipY + BUILT.torsoY + BUILT.chestY + BUILT.headY + NECK, lift = chestOf(DIM) + DIM.headY - chestOf(BUILT) - BUILT.headY - (SEAT[hero] || 0);
  return (v, out) => out.set(v.x * s, y0 + (v.y - y0) * s + lift, v.z * s);
};

// which map a joint's skin follows (names with or without the dot: 'legL.hip', 'legLhip')
function mapOf(joint, hero){
  const n = joint.replace(/[.\s]/g, ''), m = /^(arm|leg)([LR])(.*)$/.exec(n);
  if (m && m[1] === 'leg') { const L = LEG[hero] || LEG.jedi; return m[3] === 'ank' ? L.foot : L.leg; }
  if (m) return /^(wr|f\d)/.test(m[3]) ? ARM[m[2]].hand : ARM[m[2]].limb;
  return n === 'hips' || n === 'torso' || n === 'chest' ? trunk : head(hero);   // (the jaw, brows and lids go with the head)
}

/* the map for one hero's models: move(v, weights) takes a rest-pose point where the game's figure has it, in place;
   weights: [[joint index, weight]] into `joints` */
export function reshape(joints, hero){
  const maps = [], p = new THREE.Vector3(), sum = new THREE.Vector3();
  return (v, weights) => {
    if (!PROPORTIONED) return v;
    let tot = 0; sum.set(0, 0, 0);
    for (const [j, w] of weights){ (maps[j] || (maps[j] = mapOf(joints[j], hero)))(v, p); sum.addScaledVector(p, w); tot += w; }
    return tot > 0 ? v.copy(sum).divideScalar(tot) : v;
  };
}
// where a joint itself lands: the limbs' and the trunk's on the rig's own, the fingers' and the face's with their skin
export function reshapeJoint(name, at, hero){
  if (!PROPORTIONED) return at;
  const n = name.replace(/[.\s]/g, '');
  if (n === 'hips') return at.set(0, DIM.hipY, 0);
  if (n === 'torso') return at.set(0, DIM.hipY + DIM.torsoY, 0);
  if (n === 'chest') return at.set(0, chestOf(DIM), 0);
  if (n === 'head') return at.set(0, chestOf(DIM) + DIM.headY, 0);
  const was = FLESH; FLESH = 0;   // (bones, not what lies on them)
  mapOf(name, hero)(at.clone(), at); FLESH = was;
  return at;
}
