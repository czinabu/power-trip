// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FIGURE'S PROPORTIONS, laid over the Blender models (model/body.js) as they load. The files are modelled on one
   skeleton (rig.js BUILT) and the game plays another (rig.js DIM); reshape() carries a rest-pose point from the first to
   the second. The body and all that is worn on it go through the same map, so every plate and cuff keeps its fit.

   A limb lengthens along its own bone and keeps its thickness, the trunk shortens between belt and collar, the
   shoulders widen over a narrower waist, and the head and hands scale about their joints. Each map is continuous all
   along its limb, and a point on a seam (skinned to trunk and limb both) takes a share of each, as its skin does. */

import * as THREE from 'three';
import { BUILT, DIM, PROPORTIONED } from './rig.js';

/* head: how large a hero's head or helmet is against the model. A helmet is worn over a head, so it stands taller than
   one, but at the size modelled the helmeted heroes came out about five and a half helmets tall, which reads as a toy
   figure; nearer six and a half reads as a man in armour. hand: they were as long as the face and hair together, where a
   hand is about three quarters of that. */
const HEAD = { jedi: 0.97, mando: 0.86, trooper: 0.86 }, HAND = 0.94;
export const headScale = hero => PROPORTIONED ? HEAD[hero] || 1 : 1;
export const HAND_SCALE = PROPORTIONED ? HAND : 1;
const NECK = -0.04;   // the height heads scale about, from the head joint: the collar, so a helmet's rim stays on the neck
export const headLift = hero => NECK * (1 - headScale(hero));   // where that puts the head's own origin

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
// ...and its width, by the height on the model: the waist in, the shoulders out, the collar as it was
const WIDE = PROPORTIONED ? [[1.25, 1], [1.42, 0.94], [1.72, DIM.shX / BUILT.shX], [1.88, DIM.shX / BUILT.shX], [1.99, 1]] : [[0, 1]];
function wideAt(y){
  if (y <= WIDE[0][0]) return WIDE[0][1];
  for (let i = 1; i < WIDE.length; i++) if (y <= WIDE[i][0]){
    const [a, p] = WIDE[i - 1], [b, q] = WIDE[i], t = (y - a) / (b - a);
    return p + (q - p) * t * t * (3 - 2 * t);
  }
  return WIDE[WIDE.length - 1][1];
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const trunk = (v, out) => out.set(v.x * wideAt(v.y), trunkY(v.y), v.z);
const leg = (v, out) => {
  const down = B0.hip - v.y;
  return out.set(v.x, v.y + B1.hip - B0.hip - clamp(down, 0, BUILT.thigh) * (DIM.thigh / BUILT.thigh - 1) - clamp(down - BUILT.thigh, 0, BUILT.shin) * (DIM.shin / BUILT.shin - 1), v.z);
};
const arm = side => {
  const ax = new THREE.Vector3(-Math.sin(REST) * side, -Math.cos(REST), 0), S0 = new THREE.Vector3(BUILT.shX * side, B0.sh, 0);
  const wrist = S0.clone().addScaledVector(ax, BUILT.upper + BUILT.fore), d = new THREE.Vector3();
  const limb = (v, out) => {
    const along = d.copy(v).sub(S0).dot(ax);
    const more = clamp(along, 0, BUILT.upper) * (DIM.upper / BUILT.upper - 1) + clamp(along - BUILT.upper, 0, BUILT.fore) * (DIM.fore / BUILT.fore - 1);
    out.copy(v).addScaledVector(ax, more); out.x += (DIM.shX - BUILT.shX) * side; out.y += B1.sh - B0.sh;
    return out;
  };
  return { limb, hand: (v, out) => limb(d.copy(v).sub(wrist).multiplyScalar(HAND_SCALE).add(wrist).clone(), out) };
};
const ARM = { L: arm(-1), R: arm(1) };
const head = hero => {
  const s = headScale(hero), y0 = BUILT.hipY + BUILT.torsoY + BUILT.chestY + BUILT.headY + NECK, lift = chestOf(DIM) + DIM.headY - chestOf(BUILT) - BUILT.headY;
  return (v, out) => out.set(v.x * s, y0 + (v.y - y0) * s + lift, v.z * s);
};

// which map a joint's skin follows (names with or without the dot: 'legL.hip', 'legLhip')
function mapOf(joint, hero){
  const n = joint.replace(/[.\s]/g, ''), m = /^(arm|leg)([LR])(.*)$/.exec(n);
  if (m && m[1] === 'leg') return leg;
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
  return mapOf(name, hero)(at.clone(), at);
}
