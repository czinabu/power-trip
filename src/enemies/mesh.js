// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// buildEnemyMesh(): the enemy troopers, drawn in the heroes' Ink style (see kit.js for how they're baked).
//
// Each ENEMY_TYPES entry names a MODEL below. A model is a design function that dresses one trooper; the
// unit's armour colour (t.color), eye colour (t.eye) and flags (heavy, ranged, weapon, staff, shield, fly, bomber,
// sniper) pick the details. Models are pure looks: hit ranges, speeds and AI never read the mesh.
//
// The hooks the game drives (ai.js, damage.js, elites.js) are the same as before:
//   bodyMat (armour: hit flash, windup glow, elite tint) · eye + eyeBase (swells on windup) · weaponArm (sword/maul
//   swing, pivots at the shoulder) · offArm / offArmR (the static arms, their own slots so a cut can sever them) · staff · shield + shieldMat · bombCore · thrusters[]
// plus the legs (thighL/R, shinL/R, footL/R) and the inner body group (vis) that enemies/gait.js drives

import { person } from '../world/persons.js';
import * as THREE from 'three';
import { loft, limb, plate, block, shard, chamfer, ngon, gripHand, KEEL, SHIELD, HEAD } from '../player/model/shapes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakeDesign, instantiate } from './kit.js';
import { wearFigure } from './figured.js';
import { wearsRealCape, attachCapes, freeCapes } from './realcape.js';
import { bladeCoreGeo, bladeGlowGeo, BLADE_CORE } from '../fx/blade-glow.js';
import { rounded } from '../player/model/skin.js';
import { lookPool, lookKey, FOE_LOOKS } from '../data/foe-looks.js';
import { buildSaberist, lookPalette } from './saberist.js';
import { ACOLYTES, lookById, lookBlade } from '../data/saber-cast.js';
import { softBody, newRig } from './softbody.js';
import { buildBeast } from '../beasts/model.js';
import { gearParts } from '../player/model/gear.js';
import { wear, hang, lens, dressed, FIT, doorLine } from './outfit.js';
import { FRAME, face, FACES, LID_OPEN, CLONE_FACE, belt, chestDetail, thighDetail, pauldronRims, shoulderBadge, hazard, packTallies, rifleSling, strap } from './detail.js';

const PI = Math.PI;
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const scalePts = (pts, s) => pts.map(([x, y]) => [x * s, y * s]);
/* ROUNDED SECTIONS (the hero pass, player/model/skin.js rounded): every corner of a profile cut in two, so helms,
   shoulders, chests and gloves shade as pressed armour instead of cut blocks. The joints and sizes are unchanged */
export const SOFT = rounded(chamfer(0.42)), SOFT_COLLAR = rounded(chamfer(0.45)), SOFT_LIMB = rounded(chamfer(0.4));
export const SOFT_HEAD = rounded(HEAD), SOFT_BODY = rounded(SHIELD);
// a helm's crown: one more section between the last two, bulged out, so the dome curves over instead of stepping in
function crown(secs){
  if (secs.length < 2) return secs;
  const a = secs[secs.length - 2], b = secs[secs.length - 1];
  const m = { ...a, y: a.y + (b.y - a.y) * 0.62, w: a.w - (a.w - b.w) * 0.3, d: a.d - (a.d - b.d) * 0.3 };
  if (a.z != null || b.z != null) m.z = ((a.z || 0) + (b.z || 0)) / 2;
  return [...secs.slice(0, -1), m, b];
}
export const dome = secs => loft(crown(secs), SOFT_HEAD);
// a pauldron's sections: a bell that rolls over the shoulder (a curved cap, like the hero's deltoids), w × d at its rim
export const cap = (w, d) => [{ y:-0.08, w, d }, { y:0.02, w:w*0.97, d:d*0.97 }, { y:0.065, w:w*0.82, d:d*0.86 }, { y:0.09, w:w*0.58, d:d*0.68 }, { y:0.1, w:w*0.3, d:d*0.4 }];
const BOOT = [[-0.075,0.035],[-0.09,-0.075],[0.16,-0.085],[0.21,-0.05],[0.1,0.0],[0.03,0.04]];

/* ---------------- shared trooper body ----------------
   Ground at y 0, facing +z. The weapon arm hangs from the +x shoulder (0.42w, 1.74), as it always has. */

/* Each leg is three bones that enemies/gait.js poses (the hero's planted-foot gait): the thigh hangs from the hip,
   the shin from the knee, the boot from the ankle. They skin the body's own mesh (kit.js), so legs that move cost no
   extra draw calls, and the skin is shared across each joint so a hip or a knee folds instead of hinging. At rest
   they hang straight, as the legs always stood. */
export const LEG_E = { hipY: 0.94, kneeY: 0.46, ankY: 0.1 };
/* THE BRUTE'S OWN FRAME: a real man, only far bigger, not a trooper let out sideways (tools/blender/npc.py GIANT, which must
   agree). About 7 3/4 heads tall: hip joint 52% of the way up, knee 28%, wrist 48%. leg: his leg's joints · waist: where the chest
   turns, in a trooper's heights · lift: how much higher than a trooper's the whole chest stands, with its arms and head (the arms are the same
   length, so on a taller man they hang no lower than his hips) · size: all of it drawn this much smaller, so he stands as tall as
   ever and his hit boxes fit. legFrame: the same for enemies/gait.js, ragdoll.js and rest.js (u.frame), long: his leg against a trooper's, `size` in it */
export const GIANT = { leg: { hipY: 1.2, kneeY: 0.65, ankY: 0.115 }, hipx: 0.15, shx: 0.345, waist: 1.19, lift: 0.155, size: 0.945, head: 0.86, sit: 0.035, robe: { chest: 1.3, hips: 1.46, deep: 1.3, arm: 1.25, tall: 1.2 } };
const legFrame = ({ leg, lift, size }) => {
  const all = leg.hipY - leg.ankY, of = LEG_E.hipY - LEG_E.ankY;
  return { size, lift, long: all / of * size, thigh: (leg.hipY - leg.kneeY) / all * of, shin: (leg.kneeY - leg.ankY) / all * of, ank: leg.ankY * size };
};
export function legBones(k, x, L = LEG_E){
  const n = x < 0 ? 'L' : 'R';
  const thigh = k.bone('thigh' + n, k.root, [x, L.hipY, 0], [0,0,0], { blend: 0.12, reach: 0.15 });
  const shin = k.bone('shin' + n, thigh, [0, L.kneeY - L.hipY, 0], [0,0,0], { blend: 0.09, reach: 0.16 });
  const foot = k.bone('foot' + n, shin, [0, L.ankY - L.kneeY, 0], [0,0,0], { blend: 0.06, reach: 0.14 });
  if (k.rig) k.rig.legs.push({ thigh, shin, foot });   // (the soft body runs down them: enemies/softbody.js)
  return { thigh, shin, foot };
}

export function legs(k, w, o = {}){
  const shin = o.shin || 'armor';
  if (k.rig) k.rig.w = w;
  for (const s of [-1, 1]){
    const L = legBones(k, 0.16 * s);
    if (!k.soft) k.add(limb(0.5, [[-0.04,0.21*w,0.22],[0.2,0.2*w,0.2],[0.8,0.15*w,0.16],[1,0.14*w,0.15]], KEEL), 'suit', L.thigh);   // (soft: the leg is one skin, hip to ankle)
    k.add(plate([[-0.08,0],[0.08,0],[0.085,-0.22],[0,-0.27],[-0.085,-0.22]], 0.03, 0.01), 'armor', L.thigh, [0, -0.04, 0.1], [-0.06, 0, 0], { scale: [w, 1, 1] });
    thighDetail(k, L, w);
    k.add(block(0.15*w, 0.1, 0.15, 0.4), 'armor2', L.shin, [0, 0, 0.035]);
    k.add(limb(0.38, [[0,0.15*w,0.16],[0.25,0.17*w,0.18],[0.85,0.13*w,0.14],[1,0.125*w,0.135]], KEEL), shin, L.shin, [0, 0, 0.01]);
    k.add(plate(scalePts(BOOT, 1.15), 0.13*w, 0.014), o.boot || 'suit', L.foot, [0, 0, 0], [0, -PI/2, 0]);
  }
}

export function hips(k, w, o = {}){
  if (k.fem) w *= 1.12;   // a woman's build: the frame is narrower (k.bw), the hips stay near full width
  w *= FRAME.hips;
  if (!k.soft) k.add(loft([{ y:0.84, w:0.38*w, d:0.26 }, { y:0.98, w:0.44*w, d:0.29 }, { y:1.08, w:0.4*w, d:0.27 }], SOFT_BODY), 'suit');   // (soft: the spine's own pelvis)
  k.add(loft([{ y:1.0, w:0.47*w, d:0.31 }, { y:1.1, w:0.46*w, d:0.305 }], SOFT_BODY), 'armor2');
  k.add(plate([[-0.06,-0.04],[0.06,-0.04],[0.06,0.04],[-0.06,0.04]], 0.02, 0.006), 'metal', k.root, [0, 1.05, 0.16], [0,0,0], { outline: false });
  k.add(plate([[-0.08,0],[0.08,0],[0.05,-0.15],[-0.05,-0.15]], 0.025, 0.008), 'armor', k.root, [0, 0.98, 0.14], [-0.1, 0, 0]);
  belt(k, w, { holster: o.holster, helmet: k.bareHelmet });   // pouches, holster, canteen: each on a bone that swings (enemies/detail.js)
  // LAYERED WAIST (as the hero's sash and belt): a dark strap cinched over the plate belt, so the waist reads as
  // layers, light-dark-light, from any distance
  k.add(loft([{ y:1.032, w:0.478*w, d:0.316 }, { y:1.068, w:0.476*w, d:0.314 }], SOFT_BODY), 'black', k.root, [0,0,0], [0,0,0], { outline: false });
}

export function torso(k, w, o = {}){
  const f = !!k.fem;
  // the shell and everything on it, in the FRAME's proportions (a static group: it bakes into the chest's mesh)
  { const T = k.group(k.root); T.scale.set(FRAME.chest, 1, FRAME.depth); k = k.within(T); }
  // a woman's build: a nipped waist, and a cuirass contoured over the bust (deeper at the chest, drawn in under it)
  if (!k.soft) k.add(loft(f ? [{ y:1.07, w:0.36*w, d:0.24 }, { y:1.2, w:0.33*w, d:0.225 }, { y:1.33, w:0.35*w, d:0.24 }]
               : [{ y:1.07, w:0.36*w, d:0.24 }, { y:1.33, w:0.38*w, d:0.25 }], SOFT_BODY), 'suit');
  const ab = plate([[-0.12,-0.035],[0.12,-0.035],[0.13,0.03],[-0.13,0.03]], 0.026, 0.008);
  k.add(ab, 'armor2', k.root, [0, 1.17, 0.125], [0.04, 0, 0], { scale: [w, 1, 1] });
  k.add(ab, 'armor2', k.root, [0, 1.25, 0.13], [0.06, 0, 0], { scale: [w * 1.06, 1, 1] });
  // an officer's TUNIC (o.tunic): cloth, not a cuirass. Straight and square through the chest, so it reads as a uniform
  // (a woman's only a shallow contour), with the skirts running on below the belt
  if (o.tunic && k.rig) k.rig.spine = 'armor';   // (soft: the trunk under a tunic is the tunic's cloth, shoulder to skirt)
  if (o.tunic) k.add(loft(f ? [{ y:1.3, w:0.38*w, d:0.25 }, { y:1.45, w:0.46*w, d:0.275 }, { y:1.58, w:0.5*w, d:0.3, z:0.01 }, { y:1.7, w:0.55*w, d:0.285 },
                               { y:1.8, w:0.5*w, d:0.27 }, { y:1.88, w:0.26, d:0.21 }]
                           : [{ y:1.3, w:0.4*w, d:0.26 }, { y:1.5, w:0.5*w, d:0.275 }, { y:1.72, w:0.58*w, d:0.28 }, { y:1.82, w:0.5*w, d:0.27 }, { y:1.88, w:0.28, d:0.22 }], SOFT_BODY), 'armor');
  else k.add(loft(f ? [{ y:1.3, w:0.4*w, d:0.27 }, { y:1.44, w:0.56*w, d:0.35 }, { y:1.55, w:0.64*w, d:0.425, z:0.026 }, { y:1.65, w:0.66*w, d:0.41, z:0.018 },
                 { y:1.76, w:0.6*w, d:0.34 }, { y:1.84, w:0.46*w, d:0.29 }, { y:1.88, w:0.26, d:0.21 }]
               : [{ y:1.3, w:0.42*w, d:0.27 }, { y:1.48, w:0.53*w, d:0.32 }, { y:1.7, w:0.64*w, d:0.34 }, { y:1.82, w:0.5*w, d:0.3 }, { y:1.88, w:0.28, d:0.22 }], SOFT_BODY), 'armor');   // (tapering from the shoulders to the waist: a V, not a keg)
  // the chest plate's lower lip, a darker rim the plate sits on, so the cuirass reads as a separate layer over the suit
  k.add(loft([{ y:1.28, w:0.44*w, d:0.29 }, { y:1.33, w:0.47*w, d:0.305 }], SOFT_BODY), 'armor2', k.root, [0,0,0], [0,0,0], { outline: false });
  // chest detail: a centre seam, a control box, and the backpack
  if (!o.tunic) k.add(block(0.03, 0.26, 0.03, 0.3), 'armor2', k.root, [0, 1.58, 0.185], [0,0,0], { outline: false });
  if (o.box !== false) k.add(block(0.13, 0.07, 0.04, 0.3), 'black', k.root, [0.12*w, 1.62, 0.18], [0,0,0], { outline: false });
  if (o.pack !== false){ k.add(block(0.38*w, 0.42, 0.16, 0.3), 'suit', k.root, [0, 1.55, -0.23]); packTallies(k, w); }
  if (o.plates !== false) chestDetail(k, w);   // rivets and the flank gaps (an officer's tunic has none)
  if (k.v === 2) for (let i = 0; i < 3; i++) k.add(block(0.09, 0.022, 0.03, 0.3), 'mark', k.root, [-0.13*w, 1.66 - i*0.04, 0.185], [0,0,0], { outline: false });
  if (k.v === 3){
    k.add(block(0.08, 0.12, 0.08, 0.3), 'black', k.root, [0.12*w, 1.8, -0.26]);
    k.add(loft([{ y:0, w:0.018, d:0.018 }, { y:0.62, w:0.012, d:0.012 }], ngon(6)), 'metal', k.root, [0.12*w, 1.84, -0.26], [-0.12, 0, 0], { outline: false });
    k.add(block(0.03, 0.03, 0.03, 0.3), 'mark', k.root, [0.12*w, 2.45, -0.33], [0,0,0], { outline: false });
  }
  if (!k.soft) k.add(loft(f ? [{ y:1.83, w:0.25, d:0.2 }, { y:1.98, w:0.16, d:0.145 }] : [{ y:1.83, w:0.28, d:0.22 }, { y:1.98, w:0.18, d:0.16 }], SOFT_COLLAR), 'suit');   // gorget (soft: the spine's neck)
}

export function pauldrons(k, w, key = 'armor', size = 1){
  size *= FRAME.pad;   // (the FRAME's shoulder pads: a touch under the old size, so they cap the shoulder rather than wing out)
  for (const s of [-1, 1]){
    k.add(loft(cap(0.22*w*size, 0.22*size), SOFT),
      k.v === 1 && s < 0 ? 'mark' : key, k.root, [(FRAME.shx - 0.03)*w*s, 1.8, 0], [0, 0, -0.32*s]);
  }
  pauldronRims(k, w, size);
  if (k.badge) shoulderBadge(k, w, size, k.v === 1 ? 'mark' : 'armor2');
}

/* an arm hanging from `parent`'s origin: upper, elbow (its own group so it can bend), forearm, glove.
   Returns the grip group (centre of the fist) for a held weapon.
   o.hand: undefined → a closed fist; 'grip' → fingers closed round a grip running down the forearm's line through the
   grip group (radius o.gr: a hilt, a haft); 'open' → the cuff only, the hand placed by holdArm on what it holds.
   o.elbow: the elbow bone's name (a hold the game re-aims each frame: enemies/holds.js). Every elbow is a bone, named
   for its arm when nothing else names it ('fore:weaponArm', 'fore:arm:L'...), so a saber cut can take the forearm off
   at it (enemies/scars.js) */
const foreName = parent => 'fore:' + (parent.userData.slot || parent.userData.bone || 'arm');
export function arm(k, parent, w, o = {}){
  if (k.outfit) return bareArm(k, parent, o);
  w *= FRAME.arm;   // (the FRAME's arm: thickness only, the reach is the same)
  /* a robed saber wielder's arms are sleeves (k.sleeve, enemies/saberist.js): one soft tube from the shoulder that runs
     on past the elbow, a round elbow that fills the joint at any bend, and a forearm sleeve that bells at the wrist
     (k.bell). Everyone else: an upper arm, an elbow cop and a forearm plate */
  let el;
  if (k.sleeve){
    if (!k.soft) k.add(loft([{ y:-UPPER - 0.02, w:0.14*w, d:0.14 }, { y:-0.3, w:0.15*w, d:0.15 }, { y:-0.08, w:0.165*w, d:0.165 }, { y:0.06, w:0.17*w, d:0.17 }], ngon(12)), k.sleeve, parent);
    el = k.bone(o.elbow || foreName(parent), parent, [0, -UPPER, 0], [o.bend || 0, 0, 0]);
    if (k.rig) k.rig.arms.push({ sh: parent, el, w, upper: UPPER, key: k.sleeve, sleeve: true });   // (soft: the sleeve is one skin, shoulder to cuff)
    if (!k.soft) k.add(loft([{ y:-0.075, w:0.1*w, d:0.1 }, { y:-0.05, w:0.135*w, d:0.135 }, { y:0, w:0.148*w, d:0.148 }, { y:0.05, w:0.135*w, d:0.135 }, { y:0.075, w:0.1*w, d:0.1 }], ngon(12)), k.sleeve, el);
    const bell = k.bell ? 1 : 0;
    k.add(loft([{ y:-0.35, w:(0.15 + 0.06*bell)*w, d:0.15 + 0.055*bell }, { y:-0.28, w:(0.145 + 0.035*bell)*w, d:0.145 + 0.035*bell },
                { y:-0.14, w:(0.14 + 0.01*bell)*w, d:0.14 + 0.01*bell }, { y:0.02, w:0.14*w, d:0.14 }], ngon(12)), o.fore || 'armor', el);
  } else {
    if (!k.soft) k.add(limb(0.4, [[-0.06,0.15*w,0.15],[0.1,0.15*w,0.15],[1,0.115*w,0.115]], SOFT_LIMB), 'suit', parent);   // (soft: the arm is one skin, shoulder to wrist)
    el = k.bone(o.elbow || foreName(parent), parent, [0, -UPPER, 0], [o.bend || 0, 0, 0]);
    if (k.rig) k.rig.arms.push({ sh: parent, el, w, upper: UPPER });
    k.add(loft([{ y:-0.05, w:0.125*w, d:0.13 }, { y:0.0, w:0.135*w, d:0.145 }, { y:0.05, w:0.12*w, d:0.13 }], SOFT_LIMB), 'armor2', el, [0, 0, 0.01]);   // elbow cop
    k.add(limb(0.3, [[0,0.13*w,0.13],[0.6,0.135*w,0.13],[1,0.105*w,0.1]], KEEL), o.fore || 'armor', el, [0, -0.02, 0.005]);
  }
  // the glove's cuff, then the hand: a rounded fist, or fingers closed round what it holds
  const hand = k.sleeve ? 'glove' : 'suit';
  k.add(loft([{ y:0.06, w:0.115*w, d:0.115 }, { y:0.035, w:0.12*w, d:0.12 }], SOFT_LIMB), 'black', el, [0, -0.38, 0.02], [0,0,0], { outline: false });
  if (!o.hand) k.add(loft([{ y:-0.075, w:0.1*w, d:0.11 }, { y:-0.02, w:0.122*w, d:0.13 }, { y:0.04, w:0.112*w, d:0.12 }], SOFT_LIMB), hand, el, [0, -0.38, 0.02]);
  const grip = o.wrist ? k.bone('wrist', el, [0, -0.38, 0.03]) : k.group(el, [0, -0.38, 0.03]);
  // (a saber's fist is a bone of its own, u.fist: the fingers turn with the hilt as the wrist tips it: enemies/foestance.js fistFollow)
  if (o.hand === 'grip') k.add(gripHand({ rx: o.gr || 0.025, rz: o.gr || 0.025 }), hand, o.fist ? k.bone('fist', grip) : grip, [0, -0.01, 0], o.gripRot || [0, 0, 0], { outline: false });   // gripRot: a haft that leaves the fist at an angle (the pike)
  return o.wrist ? k.bone('heldBone', grip) : grip;
}
/* the same arm for a unit in a Blender outfit (dress below): its joints and its closed hand; the sleeve, the plates and the
   gauntlet are the outfit's own */
function bareArm(k, parent, o){
  const el = k.bone(o.elbow || foreName(parent), parent, [0, -UPPER, 0], [o.bend || 0, 0, 0]);
  const glove = k.glove || 'suit', free = !o.hand && dressed('hand');
  // (a saber foe's free hand is two, one open and one closed round a hilt: it shows whichever it needs, enemies/foestance.js gripOff)
  const swap = free && o.swap;
  k.rig.arms.push({ sh: parent, el, hand: swap ? k.bone('offOpen', el, [0, -FORE, 0]) : k.group(el, [0, -FORE, 0]), free });
  if (swap) k.add(gripHand({ rx: 0.028, rz: 0.028 }), glove, k.bone('offShut', el, [0, -0.38, 0.03]), [0, 0, 0], [0, 0, 0], { outline: false });
  if (!o.hand && !free) k.add(loft([{ y:-0.085, w:0.075, d:0.085 }, { y:-0.03, w:0.092, d:0.105 }, { y:0.04, w:0.085, d:0.095 }], SOFT_LIMB), glove, el, [0, -0.4, 0.01]);
  const grip = o.wrist ? k.bone('wrist', el, [0, -0.38, 0.03]) : k.group(el, [0, -0.38, 0.03]);
  if (o.hand === 'grip') k.add(gripHand({ rx: o.gr || 0.025, rz: o.gr || 0.025 }), glove, o.fist ? k.bone('fist', grip) : grip, [0, -0.01, 0], o.gripRot || [0, 0, 0], { outline: false, ...(k.big ? { scale: k.big } : {}) });
  return o.wrist ? k.bone('heldBone', grip) : grip;
}
// a static arm from the left (-x) or right (+x) shoulder; rot = [forward lift (negative = forward), twist, outward splay
// (negative = across the body)], mirrored for the side
export function sideArm(k, w, s, rot = [0, 0, 0], o){
  // a slot of its own so a killing saber cut can take it off (enemies/scars.js severLimbs): 'offArm' on the left, 'offArmR' the right
  const sh = k.slot(s < 0 ? 'offArm' : 'offArmR', k.root, [(k.shx ?? FRAME.shx)*w*s, 1.74, 0], [rot[0], rot[1]*s, (0.12 + rot[2])*s]);
  return arm(k, sh, w, o);
}

// an arm from a shoulder that lands its wrist (o.hand 'open') or fist on `target` (body space): a two-bone solve,
// elbow hanging down. o.slot makes the shoulder a slot of its own (so a saber cut can take the arm off)
const UPPER = 0.41, FORE = 0.38;
function reachArm(k, w, s, target, o = {}){
  const sp = new THREE.Vector3((k.shx ?? FRAME.shx)*w*s, 1.74, 0);
  // (an arm with no slot of its own, a rifleman's, hangs from a shoulder bone: a cut can still take it off)
  const sh = o.slot ? k.slot(o.slot, k.root, sp.toArray()) : k.bone('arm:' + (s < 0 ? 'L' : 'R'), k.root, sp.toArray());
  sh.quaternion.copy(reachPose(sp, new THREE.Vector3(...target), (o.twist || 0) * s, _rb));
  return arm(k, sh, w, { ...o, bend: -_rb.b });
}
/* the two-bone solve, shared with the live holds (enemies/holds.js): the shoulder's rotation that points the upper
   arm so a forearm bent by out.b (radians) lands on `target`; both in the shoulder's parent space */
const _down = new THREE.Vector3(0, -1, 0), _ax = new THREE.Vector3(1, 0, 0), _ay = new THREE.Vector3(0, 1, 0), _rb = { b: 0 };
const _qt = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _dir = new THREE.Vector3();
export function reachPose(sp, target, twist, out, q = new THREE.Quaternion()){
  _dir.subVectors(target, sp);
  const d = Math.min(Math.max(_dir.length(), 0.08), UPPER + FORE - 0.01);
  _dir.normalize();
  const a = Math.acos(Math.min(1, (UPPER*UPPER + d*d - FORE*FORE) / (2*UPPER*d)));      // shoulder: upper arm off the line
  out.b = Math.PI - Math.acos(Math.max(-1, Math.min(1, (UPPER*UPPER + FORE*FORE - d*d) / (2*UPPER*FORE))));   // elbow bend
  return q.setFromUnitVectors(_down, _dir).multiply(_qt.setFromAxisAngle(_ay, twist)).multiply(_qa.setFromAxisAngle(_ax, a));
}

/* HANDS ON WHAT THEY HOLD: an arm from the s shoulder whose hand closes on `held` (a group: a rifle, the riot shield,
   a staff) at `p`, round a grip running along `axis` (both in held's frame) with half-widths rx × rz.
   The palm faces back toward the shoulder; the wrist lands just behind the grip and the hand is turned to the grip,
   so the fingers wrap it from any angle. o.live names a live marker for a hold the game re-aims every frame
   (o.live: [tag, elbowBone, handBone]: enemies/holds.js), when what it holds swings on its own (a staff) */
function holdArm(k, w, s, held, p, axis, o = {}){
  const rx = o.rx ?? 0.025, rz = o.rz ?? rx, c = rz + 0.05;
  const sp = new THREE.Vector3((k.shx ?? FRAME.shx)*w*s, 1.74, 0);
  k.root.updateWorldMatrix(true, true); held.updateWorldMatrix(true, false);
  const P = new THREE.Vector3(...p), Y = new THREE.Vector3(...axis).normalize();
  const toS = held.worldToLocal(k.root.localToWorld(sp.clone())).sub(P);
  const Z = toS.addScaledVector(Y, -toS.dot(Y)).normalize().negate();          // from the wrist toward the grip
  const X = new THREE.Vector3().crossVectors(Y, Z);
  const frame = o.live || o.turns ? k.live(new THREE.Object3D(), held, (o.live || o.turns)[0]) : k.group(held);   // (turns: [tag, handBone], a hand that is only re-aimed at rest, enemies/rest.js)
  frame.position.copy(P).addScaledVector(Z, -c);
  frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  frame.updateWorldMatrix(true, false);
  const wrist = k.root.worldToLocal(frame.getWorldPosition(new THREE.Vector3()));
  const grip = reachArm(k, w, s, wrist.toArray(), { ...o, hand: 'open', elbow: o.live && o.live[1] });
  const el = grip.parent;
  const hand = o.live ? k.bone(o.live[2], el, [0, -FORE, 0]) : o.turns ? k.bone(o.turns[1], el, [0, -FORE, 0]) : k.group(el, [0, -FORE, 0]);
  el.updateWorldMatrix(true, false);
  hand.quaternion.copy(el.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(frame.getWorldQuaternion(new THREE.Quaternion())));
  k.add(gripHand({ rx, rz }), 'suit', hand, [0, 0, c], [0, 0, 0], { outline: false });
  return el;
}

/* the upper body hangs from a CHEST bone at the waist (enemies/upper.js turns it to aim, breathe, kick and flinch).
   Returns a builder for it that places parts in the same body coordinates as before */
const WAIST = 1.06;
export const NECK = { blend: 0.07, reach: 0.1 };   // the neck bends; the helmet and the gorget stay hard
export function upper(k, waist = WAIST, lift = 0){
  const c = k.bone('chest', k.root, [0, waist + lift, 0], [0,0,0], { blend: 0.12, reach: 0.6 });
  if (k.rig) k.rig.chest = c;
  return k.within(k.group(c, [0, -waist, 0]));
}

/* A BLENDER OUTFIT (enemies/outfit.js): the joints of the trooper body alone, narrower at the hip and shoulder than the
   code-built frame, for a set of pieces to be hung on once the arms and the head are in. Returns the chest's builder;
   dress(k, set, parts) puts the outfit on, last. Everything in enemies/gait.js, upper.js and scars.js drives these joints
   as it does any other trooper's */
export function outfitBody(k, build = {}, giant = null){
  k.outfit = true; k.shx = (giant || FIT).shx * (build.chest || 1); k.rig.dressed = true;
  const hx = (giant || FIT).hipx * (build.hips || 1), E = giant ? giant.leg : LEG_E, L = legBones(k, -hx, E), R = legBones(k, hx, E);
  k.rig.joints = { body: k.body, thighL: L.thigh, shinL: L.shin, footL: L.foot, thighR: R.thigh, shinR: R.shin, footR: R.foot };
  return giant ? upper(k, giant.waist, giant.lift) : upper(k);
}
/* hands: how large a free hand is, for a wearer whose hands are not a trooper's
   build: how broad the wearer is against the outfit as made ({ chest, hips, deep, arm, leg, head }: each 1 unless named) */
export function dress(k, set, parts, recolour, build, hands){
  const R = k.rig, J = { ...R.joints, chest: R.chest, head: R.head }, empty = [];
  for (const a of R.arms){
    const x = k.body.worldToLocal(a.sh.getWorldPosition(new THREE.Vector3())).x, s = x < 0 ? 'L' : 'R';
    Object.assign(J, { ['arm' + s]: a.sh, ['fore' + s]: a.el, ['hand' + s]: a.hand });
    if (a.free){ if (set !== 'b1') empty.push(s); a.free = false; }   // (an arm that holds nothing: the hero's own hand, half closed)
  }
  if (build){
    const B = { chest: 1, hips: 1, deep: 1, arm: 1, leg: 1, head: 1, tall: 1, ...build };
    for (const j in J){
      const [x, y, z] = j === 'chest' ? [B.chest, 1, B.deep] : j === 'body' ? [B.hips, B.tall, B.deep] : j === 'head' ? [B.head, B.head, B.head]
        : /^(arm|fore|hand)/.test(j) ? [B.arm, 1, B.arm] : [B.leg, 1, B.leg];
      const g = k.group(J[j]); g.scale.set(x, y, z); J[j] = g;
    }
  }
  wear(k, set, parts, J, recolour);
  if (hands) for (const j of ['handL', 'handR']) if (J[j]) (J[j] = k.group(J[j])).scale.setScalar(hands);
  if (empty.length) wear(k, 'hand', empty, J, () => k.glove || 'suit');
}
/* a bare-headed trooper's radio: a round cup in the left ear, a mic on a thin arm along the cheek, and a small lamp on
   the cup (the wind-up tell the visor would be). A face with radio: false goes without (data/cast.js) */
function earpiece(k, h, t){
  if (k.face && k.face.radio === false) return;
  const no = { outline: false }, X = [0, 0, PI/2], R = ngon(10);
  k.add(loft([{ y:-0.008, w:0.03, d:0.03 }, { y:0.004, w:0.032, d:0.032 }, { y:0.008, w:0.024, d:0.024 }], R), 'black', h, EAR, [0, 0, -PI/2], no);
  const a = new THREE.Vector3(EAR[0], EAR[1] - 0.008, EAR[2] + 0.01), b = new THREE.Vector3(...MIC), d = b.clone().sub(a);
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  k.add(loft([{ y:0, w:0.005, d:0.005 }, { y:d.length(), w:0.004, d:0.004 }], ngon(6)), 'black', h, a.toArray(), [turn.x, turn.y, turn.z], no);
  k.add(block(0.008, 0.009, 0.014, 0.4), 'black', h, MIC, [0, -0.5, 0], no);
  k.glow(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), t.eye, h, [EAR[0] + 0.0095, EAR[1], EAR[2]], X, { tag: 'eye' });
}
const EAR = [0.103, 0.122, 0.002], MIC = [0.082, 0.075, 0.078];
/* the outfit's own helmet on the head bone: the visor's lens lit over its dark glass (the eye: it flares on a wind-up),
   or, helmet off, the face, with the helmet on the belt */
function outfitHead(k, t, set, glass, lit = 0.1, part = 'helmet', size = 1){
  const hb = k.bone('head', k.root, [0, 1.96, 0], [0,0,0], NECK);
  k.rig.head = hb;
  if (k.bare){
    const h = k.group(hb, [0, -0.045, 0]); h.scale.setScalar(1.08);
    face(k, h, k.face && { ...k.face, bulk: 1.3 });
    headgear(k, h, k.hat);
    k.add(loft([{ y:-0.2, w:0.22, d:0.21 }, { y:-0.1, w:0.17, d:0.17 }, { y:-0.03, w:0.155, d:0.155 }], ngon(12)), 'suit', hb, [0, 0, 0]);   // the bodysuit's collar
    earpiece(k, h, t);
    const g = k.group(k.bone('gearL', k.body, [-0.2, 1.02, 0.06]), [-0.07, -0.2, 0.02], [0.2, -1.1, 0.15]);
    hang(k, set, part, g); if (t.door && set === 'clone') k.add(doorLine(), 'door', g, [0, 0, 0], [0, 0, 0], { outline: false });
    return hb;
  }
  const G = lens(set, glass);
  k.glow(G.geo, t.eye, hb, [G.at[0] * size, G.at[1] * size, G.at[2] * size + 0.003], [0,0,0], { tag: 'eye', opacity: lit, scale: size });
  if (t.door && set === 'clone') k.add(doorLine(), 'door', hb, [0, 0, 0], [0, 0, 0], { outline: false });   // (one of the Doorkeepers: data/battalion.js)
  return hb;
}

/* THE IMPERIALS' OUTFITS (npc.glb sets 'imp' and 'heavy', tools/blender/npc.py and imperial.py): one plate, thinned for a
   crowd, under each unit's own bucket. o: { arm: hangs the weapon and the arms on the chest, helm: the bucket, build: how
   broad, set, paint: piece name → colour key }. The look (data/foe-looks.js) adds what it adds to any trooper: a woman's
   slighter frame, a marking, the bucket's pattern, field cloth. False when the file is missing */
/* how far a bare head sits down between the shoulders of a dressed body (the joint itself stays put): chin to shoulder
   line is about a third of a head on a person, and the joint's height, set for helmets, leaves twice that */
export const SIT = 0.085;
export const WOMAN = { chest: 0.95, hips: 0.97, deep: 0.95, arm: 0.92, leg: 0.94, head: 0.95 };
const LENS = { storm: 'stglowfilm', scout: 'scglowfilm', riot: 'srglowfilm', purge: 'pulensfilm', jet: 'p1lensfilm', helmet: 'kvisorfilm' };
const LIT = { jet: 0.4, helmet: 0.5 };   // (a big lens burns lower)
const PATTERN = { storm: [[], ['stormpeak'], []], riot: [['riotbrim'], [], ['riotbrim']], purge: [['purgecrest'], ['purgefins'], []], jet: [[], ['jetfin'], []] };   // by hv
function imperial(k, t, o){
  const set = o.set || 'imp';
  if (!dressed(set)) return false;
  const B = { ...o.build };
  if (k.fem) for (const p in WOMAN) B[p] = (B[p] || 1) * WOMAN[p];
  k = outfitBody(k, B);
  o.arm(k, B.chest || 1);
  armourKit(k, 0.85 * (B.chest || 1), k.kit);
  const h = outfitHead(k, t, set, LENS[o.helm], LIT[o.helm] || 0.9, o.helm, B.head || 1);
  if (!k.bare){
    const hh = k.group(h, [0, 0, -0.005]); hh.scale.setScalar(B.head || 1);
    fieldHelm(k, t, o.helm, hh);
    if (o.crown) o.crown(k, hh);
  }
  const parts = ['base', ...(k.bare ? [] : [o.helm, ...((PATTERN[o.helm] || [])[k.hv || 0] || [])])];
  dress(k, set, parts, o.paint && ((key, P) => o.paint[P.name.replace(/[LR]$/, '')]), B);
  if (k.kit === 4) robes(k, B);
  const marks = [[], ['pauldron'], ['stripes', ...(k.bare ? [] : [o.helm + 'flash'])], ['radio']][k.v];
  if (marks.length) dress(k, 'imp', marks, null, B);
  return k;
}
/* THE BRUTE (npc.glb set 'heavy', tools/blender/npc.py GIANT): a very big man in a breastplate, shoulder plates and
   gauntlets, his arms bare, in cloth trousers and boots. What a saber glances off is what is plated: the chest and the shoulders */
function giantMan(k, t){
  if (!dressed('heavy')) return false;
  const M = GIANT, B = k.fem ? { ...WOMAN } : {}, bc = B.chest || 1;
  k.big = HANDS;
  k = outfitBody(k, B, M);
  sideArm(k, 1, -1, [-0.1, 0, 0]); weaponArm(k, t, 1, 1.27);
  armourKit(k, bc, k.kit, [1.66, -0.232]);
  const hb = k.bone('head', k.root, [0, 1.96, 0], [0,0,0], NECK), size = M.head * (B.head || 1);
  let h = k.rig.head = k.group(hb, [0, -M.sit, 0]);
  if (k.bare){
    h = k.group(hb, [0, -0.095, 0.012]); h.scale.setScalar(0.9 * (k.fem ? 0.97 : 1));
    face(k, h, k.face);
    k.add(loft([{ y:-0.19, w:0.4*bc, d:0.2 }, { y:-0.13, w:0.3*bc, d:0.2 }, { y:-0.07, w:0.215*bc, d:0.19 }, { y:0.0, w:0.185*bc, d:0.175 }, { y:0.05, w:0.165*bc, d:0.155 }], ngon(16)), 'skin', hb, [0, 0, -0.012]);   // a bull's neck, sloping into the shoulders
    const gear = k.bone('gearL', k.body, [-0.12, 1.265, -0.205]), g = k.group(gear, [-0.02, -0.26, 0.005], [-0.05, PI, 0.1]);
    k.add(block(0.035, 0.14, 0.02, 0.3), 'leather', gear, [-0.01, -0.02, -0.03], [0, 0, 0], { outline: false });   // the strap it hangs by
    g.scale.setScalar(size); hang(k, 'heavy', 'helmet', g);
    earpiece(k, h, t);
  } else {
    const G = lens('heavy', LENS.helmet);
    k.glow(G.geo, t.eye, h, [G.at[0] * size, G.at[1] * size, G.at[2] * size + 0.003], [0,0,0], { tag: 'eye', opacity: LIT.helmet, scale: size });
    const hh = k.group(h, [0, 0, -0.005]); hh.scale.setScalar(size);
    fieldHelm(k, t, 'helmet', hh);
  }
  const parts = ['base', ...(k.bare ? [] : ['helmet']), ...[[], ['pauldron'], k.bare ? [] : ['stripes'], []][k.v || 0]];
  dress(k, 'heavy', parts, k.kit === 4 ? (key, P) => P.name.startsWith('kbell') ? false : key : null, { ...B, head: size }, HANDS);   // (no shoulder plates through a robe)
  if (k.kit === 4) robes(k, { ...B, ...M.robe });
  return true;
}
const HANDS = 1.24;   // (a brute's, against a trooper's)
// what a look's pattern adds to a Blender bucket in code: cloth, wire and glass off the shell, sized to it
function fieldHelm(k, t, helm, h){
  const g = k.group(h, [0, -0.02, 0]); g.scale.set(0.84, 1, 0.94);
  if (helm === 'storm' && k.hv === 1){
    k.add(block(0.022, 0.2, 0.022, 0.3), 'metal', g, [0.17, 0.3, 0.02], [0.3, 0, -0.1]); k.add(block(0.05, 0.035, 0.06, 0.3), 'armor2', g, [0.17, 0.39, 0.06]);
  } else if (helm === 'jet' && !k.hv){
    k.add(block(0.025, 0.2, 0.025, 0.3), 'metal', g, [-0.16, 0.3, 0.02], [0.3, 0, 0.1]); k.add(block(0.05, 0.035, 0.06, 0.3), 'armor2', g, [-0.16, 0.39, 0.06]);
  } else if (helm === 'purge'){   // a rebreather's hoses
    if (k.hv === 2) for (const s of [-1, 1]) k.add(loft([{ y:0, w:0.035, d:0.035 }, { y:0.16, w:0.03, d:0.03 }], ngon(10)), 'black', g, [0.07*s, 0.0, 0.14], [PI - 0.5, 0, 0.3*s]);
  } else if (helm === 'helmet' && k.hv === 2){   // a face cage
    for (const x of [-0.07, 0, 0.07]) k.add(block(0.02, 0.18, 0.02, 0.3), 'metal', g, [x, 0.1, 0.18 - Math.abs(x) * 0.35]);
  } else if (k.hv && !(helm === 'jet' && k.hv === 1)) HELM_VARIANTS[helm === 'helmet' ? 'heavy' : helm](k, g, t, k.hv);
}

/* A CAPE that swings (enemies/upper.js capeSwing): the outline is cut into bands down its length, each band skinned
   to a bone of its own (cape0 at the shoulders, then cape1, cape2), and the skin is shared across each fold so it
   curves rather than hinging. It hangs from `at` on the chest, tipped back by `tilt`; outline [[x, y]] runs from y 0
   down. Like the legs, it bends the chest's own mesh, so a cape that moves costs no draw call of its own. */
export const CAPE_BANDS = 3;
/* A boss's (k.realCape) is real cloth instead: the outline is left for enemies/realcape.js to hang. o.trim: a colour key for
   the hem's edge; o.skirted: how far (radius) stiff robes under it keep it off the legs. Returns pin(x, y): the joint for
   something sewn onto the cape at that point of its outline */
export function cape(k, outline, at, tilt = 0.08, depth = 0.014, key = 'cloth', o = {}){
  if (k.realCape){
    const top = k.bone('cape0', k.root, at, [tilt, 0, 0]), sheets = k.body.userData.sheets || (k.body.userData.sheets = []);
    const S = { bone: 'cape0', outline, depth, color: k.colorOf(key), trim: o.trim ? k.colorOf(o.trim) : null, skirted: o.skirted || 0, pins: [] };
    sheets.push(S);
    return { real: true, pin(x, y){ const bone = 'sewn' + S.pins.length; S.pins.push({ x, y, bone }); return k.bone(bone, top, [x, y, 0]); } };
  }
  const len = -Math.min(...outline.map(([, y]) => y)), seg = len / CAPE_BANDS;
  let bone = k.bone('cape0', k.root, at, [tilt, 0, 0]);
  const bones = [];
  for (let i = 0; i < CAPE_BANDS; i++){
    if (i) bone = k.bone('cape' + i, bone, [0, -seg, 0], [0, 0, 0], { blend: seg * 0.45, reach: 1.2 });
    bones.push(bone);
    k.add(folds(outline, len, seg * i, seg, depth), key, bone, [0, 0, 0], [0, 0, 0], { outline: false });
  }
  const band = y => Math.min(CAPE_BANDS - 1, Math.floor(-y / seg));
  return { pin: (x, y) => k.group(bones[band(y)], [x, y + seg * band(y), 0]) };   // (something sewn onto the cape rides its band)
}
/* one band of a hanging cape, from `from` down its length over `seg`: gathered at the top, the pleats deepening as they fall
   (all outward, so none cuts into the back), its edges brought forward round the shoulders. The hem follows the outline's */
function folds(outline, len, from, seg, depth){
  const [tl, tr, ...low] = outline, hem = low.reverse().filter((p, i, a) => !((i === 0 || i === a.length - 1) && p[1] > -len * 0.5));
  const x0 = hem[0][0], wide = hem[hem.length - 1][0] - x0, top = tr[0] - tl[0];
  const pleats = Math.max(3, Math.round(top / 0.095)), C = pleats * 4, R = 3, pos = [], at = (l, j, i) => (l * (R + 1) + j) * (C + 1) + i;
  const hemY = x => { let i = 1; while (i < hem.length - 1 && x > hem[i][0]) i++; const [a, b] = [hem[i - 1], hem[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / Math.max(1e-6, b[0] - a[0]))); };
  for (const l of [0, 1]) for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++){
    const u = i / C, hx = x0 + wide * u, hy = hemY(hx), y = Math.max(hy, -(from + seg * j / R)), v = y / hy, e = Math.abs(2 * u - 1);
    const deep = (0.010 + 0.034 * v) * (0.75 + 0.25 * Math.sin(u * 17 + 1));
    pos.push((tl[0] + top * u) * (1 - v) + hx * v, y + from, -deep * (1 + Math.cos(u * pleats * PI * 2 + 0.5 * Math.sin(v * 2.4 + u * 5))) + e * e * e * 0.075 * (1 - v * 0.6) + (l ? -depth / 2 : depth / 2));
  }
  const idx = [], quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++){
    if (Math.abs(pos[at(0, j, i) * 3 + 1] - pos[at(0, j + 1, i) * 3 + 1]) + Math.abs(pos[at(0, j, i + 1) * 3 + 1] - pos[at(0, j + 1, i + 1) * 3 + 1]) < 1e-5) continue;   // (below a torn hem)
    quad(at(0, j, i), at(0, j + 1, i), at(0, j + 1, i + 1), at(0, j, i + 1)); quad(at(1, j, i), at(1, j, i + 1), at(1, j + 1, i + 1), at(1, j + 1, i));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
}

/* ---------------- helmets (built on a head bone at y 1.96) ---------------- */

const HELMETS = {
  // PURGE TROOPER: tall angular helm, swept faceplate, one burning visor slit, centre crest
  purge(k, h, t){
    k.add(dome([{ y:-0.02, w:0.25, d:0.27 }, { y:0.12, w:0.29, d:0.31 }, { y:0.28, w:0.28, d:0.31 }, { y:0.37, w:0.2, d:0.27 }, { y:0.42, w:0.08, d:0.2 }]), 'armor', h);
    k.add(loft([{ y:-0.04, w:0.22, d:0.08, z:0.13 }, { y:0.16, w:0.27, d:0.08, z:0.15 }], chamfer(0.3)), 'armor2', h);
    k.add(block(0.24, 0.05, 0.05, 0.3), 'black', h, [0, 0.19, 0.17], [0,0,0], { outline: false });
    if (!k.hv) k.add(block(0.035, 0.24, 0.34, 0.3), 'armor2', h, [0, 0.36, -0.01]);
    for (const s of [-1, 1]) k.add(block(0.03, 0.14, 0.12, 0.3), 'black', h, [0.135*s, 0.06, 0.08], [0, 0.3*s, 0], { outline: false });
    k.glow(new THREE.BoxGeometry(0.22, 0.035, 0.03), t.eye, h, [0, 0.19, 0.19], [0,0,0], { tag: 'eye' });
  },
  // STORMTROOPER: domed helm, brow ridge, teardrop lenses, frowning breather, ear caps
  storm(k, h, t){
    k.add(dome([{ y:-0.02, w:0.25, d:0.26 }, { y:0.08, w:0.3, d:0.31 }, { y:0.22, w:0.31, d:0.31 }, { y:0.33, w:0.27, d:0.28 }, { y:0.4, w:0.15, d:0.17 }]), 'armor', h);
    k.add(block(0.29, 0.04, 0.06, 0.3), 'armor2', h, [0, 0.27, 0.13], [-0.2, 0, 0]);
    k.add(loft([{ y:-0.03, w:0.16, d:0.1, z:0.14 }, { y:0.1, w:0.12, d:0.08, z:0.13 }], chamfer(0.4)), 'armor', h);
    k.add(plate([[-0.06,0.01],[0.06,0.01],[0.04,-0.04],[-0.04,-0.04]], 0.015, 0.004), 'black', h, [0, 0.05, 0.19], [0,0,0], { outline: false });
    for (const s of [-1, 1]) k.add(loft([{ y:-0.03, w:0.07, d:0.07 }, { y:0.03, w:0.06, d:0.06 }], ngon(8, PI/8)), 'armor2', h, [0.155*s, 0.15, 0], [0, 0, PI/2]);
    const eyes = k.live(new THREE.Group(), h, 'eye');
    const lens = plate([[-0.045,0.025],[0.04,0.025],[0.05,-0.005],[0.01,-0.04],[-0.035,-0.02]], 0.01, 0);
    for (const s of [-1, 1]){
      const m = new THREE.Mesh(lens, new THREE.MeshBasicMaterial({ color: t.eye, toneMapped: false }));
      m.position.set(0.065*s, 0.19, 0.155); m.rotation.set(0, 0.35*s, 0); m.scale.x = s; eyes.add(m);
    }
  },
  // HEAVY: wide squat helm with a grilled faceplate and a deep visor slot
  heavy(k, h, t){
    k.add(dome([{ y:-0.04, w:0.33, d:0.33 }, { y:0.16, w:0.36, d:0.36 }, { y:0.28, w:0.31, d:0.33 }, { y:0.35, w:0.18, d:0.22 }]), 'armor', h);
    k.add(loft([{ y:-0.06, w:0.28, d:0.09, z:0.15 }, { y:0.15, w:0.3, d:0.09, z:0.16 }], chamfer(0.25)), 'armor2', h);
    for (let i = 0; i < 3; i++) k.add(block(0.2, 0.018, 0.02, 0.2), 'black', h, [0, -0.02 + i*0.04, 0.21], [0,0,0], { outline: false });
    k.add(block(0.26, 0.05, 0.05, 0.3), 'black', h, [0, 0.19, 0.2], [0,0,0], { outline: false });
    k.add(block(0.06, 0.16, 0.3, 0.3), 'armor2', h, [0, 0.33, -0.02]);
    k.glow(new THREE.BoxGeometry(0.24, 0.035, 0.03), t.eye, h, [0, 0.19, 0.22], [0,0,0], { tag: 'eye' });
  },
  // MAGNAGUARD: narrow droid skull, twin eyes, a wrapped cowl
  magna(k, h, t){
    const bareSkull = k.dv === 2 || k.dv === 4;
    k.add(dome([{ y:0.0, w:0.17, d:0.19 }, { y:0.18, w:0.21, d:0.24 }, { y:0.3, w:0.18, d:0.22 }, { y:0.36, w:0.1, d:0.14 }]), bareSkull ? 'armor2' : 'armor', h);
    k.add(block(0.14, 0.08, 0.06, 0.3), 'black', h, [0, 0.07, 0.1], [0,0,0], { outline: false });
    if (k.dv === 2 || k.dv === 4){
      // no cowl: the bare skull, a stripe of paint down its crown and a scarf at the neck
      k.add(block(0.1, 0.03, 0.26, 0.3), 'mark', h, [0, 0.355, 0.0], [0,0,0], { outline: false });
      for (const s of [-1, 1]) k.add(block(0.02, 0.1, 0.03, 0.3), 'mark', h, [0.1*s, 0.2, 0.06], [0, 0.4*s, 0], { outline: false });   // and a slash under each eye
      k.add(loft([{ y:-0.1, w:0.34, d:0.3 }, { y:0.02, w:0.24, d:0.22 }], SOFT_COLLAR), 'cloth', h, [0, 0, -0.01]);
    } else k.add(loft([{ y:-0.08, w:0.4, d:0.36 }, { y:0.06, w:0.32, d:0.3 }, { y:0.16, w:0.26, d:0.27, z:-0.02 }, { y:0.3, w:0.2, d:0.22, z:-0.04 }], SOFT_COLLAR), 'cloth', h, [0, 0, -0.02]);
    const eyes = k.live(new THREE.Group(), h, 'eye');
    for (const s of [-1, 1]){
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.03), new THREE.MeshBasicMaterial({ color: t.eye, toneMapped: false }));
      m.position.set(0.045*s, 0.19, 0.115); eyes.add(m);
    }
  },
  // JET TROOPER: rounded helm, T-visor, a rangefinder stalk
  jet(k, h, t){
    k.add(dome([{ y:-0.02, w:0.25, d:0.26 }, { y:0.08, w:0.29, d:0.3 }, { y:0.22, w:0.3, d:0.31 }, { y:0.33, w:0.27, d:0.28 }, { y:0.4, w:0.14, d:0.16 }]), 'armor', h);
    k.add(loft([{ y:-0.03, w:0.18, d:0.1, z:0.12 }, { y:0.1, w:0.2, d:0.08, z:0.13 }], chamfer(0.4)), 'armor2', h);
    k.add(plate([[-0.11,0.025],[0.11,0.025],[0.11,-0.012],[0.025,-0.02],[0.022,-0.12],[-0.022,-0.12],[-0.025,-0.02],[-0.11,-0.012]], 0.02, 0.004), 'black', h, [0, 0.21, 0.15], [0,0,0], { outline: false });
    const eyes = k.live(new THREE.Group(), h, 'eye');
    const bar = (w2, h2, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, 0.01), new THREE.MeshBasicMaterial({ color: t.eye, toneMapped: false })); m.position.set(0, y, 0.165); eyes.add(m); };
    bar(0.19, 0.012, 0.215); bar(0.012, 0.1, 0.16);
    if (k.hv !== 2){
      k.add(block(0.025, 0.2, 0.025, 0.3), 'metal', h, [-0.16, 0.3, 0.02], [0.3, 0, 0.1]);
      k.add(block(0.05, 0.035, 0.06, 0.3), 'armor2', h, [-0.16, 0.39, 0.06]);
    }
  },
  // SHORETROOPER: domed helm under a wide brim, dark visor band
  riot(k, h, t){
    k.add(dome([{ y:-0.02, w:0.26, d:0.27 }, { y:0.1, w:0.3, d:0.31 }, { y:0.24, w:0.3, d:0.31 }, { y:0.34, w:0.25, d:0.27 }, { y:0.4, w:0.12, d:0.14 }]), 'armor', h);
    if (k.hv !== 1) k.add(loft([{ y:0.0, w:0.4, d:0.42, z:0.02 }, { y:0.03, w:0.38, d:0.4, z:0.02 }], chamfer(0.5)), 'armor2', h, [0, 0.24, 0]);
    k.add(plate([[-0.12,0.03],[0.12,0.03],[0.1,-0.03],[-0.1,-0.03]], 0.02, 0.004), 'black', h, [0, 0.18, 0.15], [0,0,0], { outline: false });
    k.add(loft([{ y:-0.04, w:0.17, d:0.1, z:0.12 }, { y:0.1, w:0.15, d:0.08, z:0.13 }], chamfer(0.4)), 'armor', h);
    k.glow(new THREE.BoxGeometry(0.2, 0.02, 0.01), t.eye, h, [0, 0.18, 0.168], [0,0,0], { tag: 'eye' });
  },
  // IMPERIAL OFFICER: a bare face under a peaked cap, the cap badge lit (the tell that swells as it aims or calls)
  officer(k, h, t){
    // a real face (enemies/detail.js): it blinks, and its jaw works as it barks an order. Its look (data/foe-looks.js)
    // picks the face, and whether it wears the cap or goes bare-headed, hair combed back
    const F = k.face || {};
    if (k.cap === false){
      face(k, h, { ...F, style: F.style === 'bald' ? 'buzz' : F.style || 'part' });
      // the tell the cap badge would be: a rank pin lit on the collar, on the head so it turns with the look
      k.glow(new THREE.BoxGeometry(0.05, 0.03, 0.01), t.eye, h, k.outfit ? [0.05, -0.045, 0.116] : [0.07, -0.03, 0.12], [0,0,0], { tag: 'eye' });
      return;
    }
    face(k, h, { ...F, hair: false });
    k.add(loft([{ y:-0.02, w:0.215, d:0.235 }, { y:0.04, w:0.215, d:0.235 }], SOFT_HEAD), 'hair', h, [0, 0.215, -0.005]);   // cropped hair under the cap
    if (F.style === 'bun'){   // long hair pinned up in a bun under the cap's back edge
      k.add(loft([{ y:-0.05, w:0.1, d:0.08 }, { y:0.0, w:0.12, d:0.1 }, { y:0.05, w:0.08, d:0.07 }], SOFT_HEAD), 'hair', h, [0, 0.19, -0.13], [PI/2 + 0.3, 0, 0]);
    }
    const c = k.group(h, dressed('man') ? [0, 0.03, 0.002] : [0, 0, 0]);   // the cap, down on the sculpted head's brow
    if (dressed('man')) c.scale.set(0.9, 0.8, 0.92);
    k.add(loft([{ y:0.22, w:0.25, d:0.27 }, { y:0.3, w:0.29, d:0.31 }, { y:0.36, w:0.3, d:0.32 }, { y:0.385, w:0.28, d:0.3 }], SOFT_HEAD), 'armor', c);   // crown
    k.add(loft([{ y:0, w:0.215, d:0.12, z:0.13 }, { y:0.022, w:0.215, d:0.12, z:0.13 }], SOFT_COLLAR), 'black', c, [0, 0.22, 0.02]);   // brim
    k.add(loft([{ y:0, w:0.26, d:0.28 }, { y:0.03, w:0.258, d:0.278 }], SOFT_HEAD), 'black', c, [0, 0.235, 0], [0,0,0], { outline: false });   // cap band
    k.glow(new THREE.BoxGeometry(0.06, 0.04, 0.01), t.eye, c, [0, 0.31, 0.162], [0,0,0], { tag: 'eye' });
  },

  // CLONE TROOPER (a squadmate): domed helm, a T-visor, a cheek frame, a fin crest in the unit's markings
  clone(k, h, t){
    k.add(dome([{ y:-0.02, w:0.25, d:0.26 }, { y:0.08, w:0.29, d:0.3 }, { y:0.22, w:0.3, d:0.31 }, { y:0.33, w:0.27, d:0.28 }, { y:0.41, w:0.15, d:0.17 }]), 'armor', h);
    k.add(loft([{ y:-0.04, w:0.2, d:0.09, z:0.13 }, { y:0.1, w:0.22, d:0.08, z:0.14 }], chamfer(0.35)), 'armor', h);
    k.add(plate([[-0.12,0.025],[0.12,0.025],[0.12,-0.015],[0.03,-0.022],[0.026,-0.13],[-0.026,-0.13],[-0.03,-0.022],[-0.12,-0.015]], 0.02, 0.004), 'black', h, [0, 0.22, 0.155], [0,0,0], { outline: false });
    k.add(block(0.03, 0.1, 0.3, 0.3), 'cloth', h, [0, 0.38, -0.01]);   // the crest in the unit's colour
    for (const s of [-1, 1]) k.add(block(0.025, 0.12, 0.08, 0.3), 'cloth', h, [0.15*s, 0.2, 0.06], [0, 0.35*s, 0], { outline: false });
    k.glow(new THREE.BoxGeometry(0.2, 0.012, 0.01), t.eye, h, [0, 0.225, 0.168], [0,0,0], { tag: 'eye', opacity: 0.6 });
  },
  // THE MARSHAL (the ARC trooper's rival, a clone commander): the clone helm with a tall crest and a gold-trimmed brow,
  // a gold stripe down the dome, cheek plates and a long rangefinder
  marshal(k, h, t){
    HELMETS.clone(k, h, t);
    k.add(block(0.04, 0.16, 0.36, 0.3), 'cloth', h, [0, 0.4, -0.02]);   // the commander's crest, taller than a trooper's fin
    k.add(block(0.26, 0.03, 0.05, 0.3), 'cloth', h, [0, 0.262, 0.14], [-0.15, 0, 0]);   // gold brow over the visor
    k.add(block(0.05, 0.03, 0.28, 0.3), 'cloth', h, [0, 0.43, 0.0], [0, 0, 0], { outline: false });   // the stripe over the dome
    for (const s of [-1, 1]) k.add(block(0.03, 0.14, 0.1, 0.3), 'armor2', h, [0.155*s, 0.07, 0.07], [0, 0.3*s, 0]);   // cheek plates
    k.add(block(0.022, 0.24, 0.022, 0.3), 'metal', h, [0.17, 0.34, 0.0], [0.2, 0, -0.1]);
    k.glow(new THREE.BoxGeometry(0.02, 0.02, 0.02), t.eye, h, [0.19, 0.46, 0.03]);   // its lamp
  },
  // MANDALORIAN WARRIOR (a squadmate): a tall beskar helm with the T-visor, a rangefinder and a flared jaw
  mandalorian(k, h, t){
    k.add(dome([{ y:-0.03, w:0.25, d:0.27 }, { y:0.1, w:0.28, d:0.3 }, { y:0.26, w:0.29, d:0.31 }, { y:0.36, w:0.25, d:0.27 }, { y:0.42, w:0.13, d:0.16 }]), 'armor', h);
    k.add(loft([{ y:-0.05, w:0.27, d:0.12, z:0.1 }, { y:0.08, w:0.25, d:0.1, z:0.12 }], chamfer(0.3)), 'armor2', h);
    k.add(plate([[-0.12,0.03],[0.12,0.03],[0.12,-0.01],[0.028,-0.02],[0.025,-0.15],[-0.025,-0.15],[-0.028,-0.02],[-0.12,-0.01]], 0.022, 0.004), 'black', h, [0, 0.25, 0.16], [0,0,0], { outline: false });
    k.add(block(0.022, 0.18, 0.022, 0.3), 'metal', h, [0.165, 0.32, 0.02], [0.25, 0, -0.1]);
    k.glow(new THREE.BoxGeometry(0.2, 0.012, 0.01), t.eye, h, [0, 0.255, 0.174], [0,0,0], { tag: 'eye', opacity: 0.5 });
  },
  // THE IRON MAGISTRATE: a broad, heavy beskar helm, a T-visor burning orange, a jaw like a ram's prow, a gold crest
  // fin front to back, and a war-crown of short beskar blades round the brow
  magistrate(k, h, t){
    k.add(dome([{ y:-0.06, w:0.33, d:0.33 }, { y:0.1, w:0.35, d:0.35 }, { y:0.27, w:0.34, d:0.35 }, { y:0.38, w:0.27, d:0.3 }, { y:0.44, w:0.14, d:0.18 }]), 'armor', h);
    k.add(loft([{ y:-0.08, w:0.32, d:0.14, z:0.1 }, { y:0.05, w:0.3, d:0.13, z:0.13 }, { y:0.12, w:0.27, d:0.1, z:0.14 }], chamfer(0.3)), 'armor2', h);   // the jaw
    k.add(block(0.32, 0.06, 0.08, 0.3), 'armor2', h, [0, 0.3, 0.15], [-0.15, 0, 0]);   // the brow ridge
    k.add(plate([[-0.14,0.03],[0.14,0.03],[0.14,-0.015],[0.032,-0.025],[0.03,-0.17],[-0.03,-0.17],[-0.032,-0.025],[-0.14,-0.015]], 0.024, 0.004), 'black', h, [0, 0.255, 0.18], [0,0,0], { outline: false });
    k.glow(new THREE.BoxGeometry(0.24, 0.016, 0.01), t.eye, h, [0, 0.255, 0.195], [0,0,0], { tag: 'eye', opacity: 0.75 });
    k.glow(new THREE.BoxGeometry(0.016, 0.12, 0.01), t.eye, h, [0, 0.17, 0.195], [0,0,0], { opacity: 0.55 });
    k.add(block(0.045, 0.14, 0.44, 0.3), 'gold', h, [0, 0.45, -0.02]);   // the crest
    for (let i = 0; i < 5; i++){   // the war-crown
      const a = (i - 2) * 0.42;
      k.add(shard(0.045, 0.13, 0.03), i === 2 ? 'gold' : 'armor2', h, [Math.sin(a) * 0.17, 0.36, 0.05 + Math.cos(a) * 0.12], [-0.25, a, 0]);
    }
    for (const s of [-1, 1]) k.add(block(0.04, 0.18, 0.14, 0.3), 'armor2', h, [0.17*s, 0.08, 0.04], [0, 0.25*s, 0]);   // cheek guards
    k.add(block(0.024, 0.2, 0.024, 0.3), 'metal', h, [0.19, 0.32, 0.0], [0.25, 0, -0.12]);   // the rangefinder
  },
  // SCOUT TROOPER: big brow visor jutting forward, a long breather snout
  scout(k, h, t){
    k.add(dome([{ y:0.0, w:0.24, d:0.25 }, { y:0.14, w:0.27, d:0.28 }, { y:0.3, w:0.26, d:0.28 }, { y:0.38, w:0.14, d:0.17 }]), 'armor', h);
    k.add(loft([{ y:0.0, w:0.3, d:0.14, z:0.12 }, { y:0.1, w:0.32, d:0.17, z:0.14 }], chamfer(0.35)), 'armor2', h, [0, 0.17, 0]);
    k.add(loft([{ y:-0.06, w:0.1, d:0.12, z:0.15 }, { y:0.14, w:0.14, d:0.12, z:0.12 }], chamfer(0.4)), 'armor', h);
    k.add(block(0.27, 0.045, 0.05, 0.3), 'black', h, [0, 0.2, 0.24], [0,0,0], { outline: false });
    k.glow(new THREE.BoxGeometry(0.24, 0.022, 0.01), t.eye, h, [0, 0.2, 0.268], [0,0,0], { tag: 'eye' });
  },
};

// the helmet rides a HEAD bone at the neck (enemies/upper.js turns it to look)
function helmet(k, name, t, y = 1.96){
  const hb = k.bone('head', k.root, [0, y, 0], [0,0,0], NECK);
  if (k.rig){ k.rig.head = hb; k.rig.neck = y; }
  // a bare face reads small on an armoured frame from the game's camera: the head a size up (in a group inside the
  // head bone, so it still turns with the look), and a woman's bun or tail fuller
  const faced = k.bare || name === 'officer';
  const h = faced ? k.group(hb, [0, name === 'officer' && k.outfit ? -0.055 : 0, 0]) : hb;
  if (faced) h.scale.setScalar(1.08);
  if (k.face && faced) k.face = { ...k.face, bulk: 1.3 };
  if (k.bare){
    // BARE-HEADED (a look with the helmet off, data/foe-looks.js): a face, a comlink at the ear (its lamp is the
    // wind-up tell the visor would be), the helmet on the belt (hips → detail.js belt), maybe goggles or a headband
    face(k, h, k.face);
    earpiece(k, h, t);
    headgear(k, h, k.hat);
    return h;
  }
  k.add(loft([{ y:-0.04, w:0.14, d:0.14 }, { y:0.08, w:0.13, d:0.13 }], ngon(6, PI/6)), 'suit', h);   // neck
  // a woman's build wears a helm a size smaller (a group inside the head bone, so it still turns with the look)
  const hh = k.fem ? k.group(h) : h;
  if (k.fem) hh.scale.setScalar(0.92);
  HELMETS[name](k, hh, t);
  if (k.hv && HELM_VARIANTS[name]) HELM_VARIANTS[name](k, hh, t, k.hv);
  if (k.v === 2) cheekMarks(k, hh);
  return hh;
}

/* HELMET VARIANTS (a look's hv, data/foe-looks.js): the same unit in a helm of another pattern, so the outline of a
   squad changes and not just its paint. Laid over the base helm (HELMETS skips a part a variant replaces) */
const HELM_VARIANTS = {
  purge(k, h, t, hv){
    if (hv === 1){
      // twin swept fins in place of the centre crest, and tusked cheek guards
      for (const s of [-1, 1]){
        k.add(block(0.03, 0.2, 0.3, 0.3), 'armor2', h, [0.09*s, 0.36, -0.04], [0.25, 0, 0.3*s]);
        k.add(shard(0.04, 0.12, 0.04), 'armor2', h, [0.12*s, -0.03, 0.14], [PI - 0.4, 0, -0.25*s]);
      }
    } else {
      // a low skullcap ridge and a rebreather: two hoses from the jaw down to the collar
      k.add(loft([{ y:0, w:0.2, d:0.28 }, { y:0.05, w:0.14, d:0.22 }], SOFT_HEAD), 'armor2', h, [0, 0.38, -0.01]);
      for (const s of [-1, 1]) k.add(loft([{ y:0, w:0.035, d:0.035 }, { y:0.16, w:0.03, d:0.03 }], ngon(6)), 'black', h, [0.07*s, -0.02, 0.15], [PI - 0.5, 0, 0.3*s]);
    }
  },
  storm(k, h, t, hv){
    if (hv === 1){
      // a field helm: a sun visor peaked over the lenses and a rangefinder off the right side
      k.add(loft([{ y:0, w:0.32, d:0.14, z:0.15 }, { y:0.035, w:0.3, d:0.12, z:0.16 }], chamfer(0.4)), 'black', h, [0, 0.255, 0], [-0.25, 0, 0]);
      k.add(block(0.022, 0.2, 0.022, 0.3), 'metal', h, [0.17, 0.3, 0.02], [0.3, 0, -0.1]);
      k.add(block(0.05, 0.035, 0.06, 0.3), 'armor2', h, [0.17, 0.39, 0.06]);
    } else {
      // a desert wrap: cloth over the crown, falling to the shoulders behind
      k.add(loft([{ y:-0.12, w:0.36, d:0.3, z:-0.06 }, { y:0.1, w:0.33, d:0.3, z:-0.03 }, { y:0.3, w:0.3, d:0.3, z:-0.02 }, { y:0.4, w:0.18, d:0.2, z:-0.02 }], SOFT_HEAD), 'kitcloth', h, [0, 0, -0.012]);
    }
  },
  heavy(k, h, t, hv){
    if (hv === 1) for (const s of [-1, 1]) k.add(shard(0.07, 0.24, 0.07), 'armor2', h, [0.17*s, 0.3, 0.02], [-0.35, 0, -0.6*s]);   // horns
    else for (const x of [-0.07, 0, 0.07]) k.add(block(0.025, 0.2, 0.025, 0.3), 'metal', h, [x, 0.1, 0.23]);                    // a face cage
  },
  jet(k, h, t, hv){
    if (hv === 1) k.add(block(0.035, 0.18, 0.32, 0.3), 'armor2', h, [0, 0.4, -0.02]);   // a fin crest
    else for (const s of [-1, 1]) k.add(loft([{ y:0, w:0.018, d:0.018 }, { y:0.26, w:0.012, d:0.012 }], ngon(6)), 'metal', h, [0.15*s, 0.2, -0.04], [-0.3, 0, -0.35*s], { outline: false });   // twin antennae
  },
  riot(k, h, t, hv){
    if (hv === 1){
      // no brim: a tall dark face shield down over the visor
      k.add(loft([{ y:0, w:0.3, d:0.06, z:0.15 }, { y:0.24, w:0.3, d:0.06, z:0.16 }], chamfer(0.3)), 'black', h, [0, 0.0, 0.0]);
      k.add(block(0.3, 0.035, 0.08, 0.3), 'armor2', h, [0, 0.26, 0.15]);
    } else {
      // a neck guard flared down behind, and ear cups
      k.add(loft([{ y:0, w:0.34, d:0.08, z:-0.15 }, { y:0.16, w:0.3, d:0.06, z:-0.14 }], chamfer(0.4)), 'armor2', h, [0, -0.1, -0.02], [-0.35, 0, 0]);
      for (const s of [-1, 1]) k.add(loft([{ y:-0.03, w:0.09, d:0.09 }, { y:0.03, w:0.08, d:0.08 }], ngon(8, PI/8)), 'armor2', h, [0.16*s, 0.15, 0], [0, 0, PI/2]);
    }
  },
  scout(k, h, t, hv){
    if (hv === 1){
      // the poncho's hood pulled up over the helm
      k.add(loft([{ y:-0.1, w:0.4, d:0.36, z:-0.04 }, { y:0.12, w:0.34, d:0.34, z:-0.04 }, { y:0.32, w:0.32, d:0.33, z:-0.05 }, { y:0.45, w:0.18, d:0.22, z:-0.06 }], SOFT_HEAD), 'cloth', h);
    } else {
      // macrobinoculars flipped down over the right eye
      k.add(block(0.09, 0.06, 0.1, 0.3), 'gun', h, [0.08, 0.22, 0.27]);
      k.add(loft([{ y:0, w:0.05, d:0.05 }, { y:0.01, w:0.05, d:0.05 }], ngon(8, PI/8)), 'black', h, [0.08, 0.22, 0.32], [PI/2, 0, 0], { outline: false });
      k.add(block(0.02, 0.14, 0.02, 0.3), 'metal', h, [0.13, 0.3, 0.2], [0.5, 0, 0]);
    }
  },
};

/* ARMOUR KITS (a look's kit, data/foe-looks.js): gear that changes a trooper's outline. On the chest builder.
   1 a cloak off the left shoulder · 2 a bedroll on the pack and chest pouches · 3 a cloth kama at the hips */
function armourKit(k, w, kit, roll = [1.84, -0.25]){   // (roll: the bedroll's height and depth; a brute has no pack, so his lies on his back)
  if (kit === 1){
    k.add(plate([[-0.16,0],[0.16,0],[0.22,-0.82],[0.02,-0.9],[-0.2,-0.84]], 0.014, 0.004), 'kitcloth', k.root, [-0.26*w, 1.9, -0.16], [0.16, -0.5, 0.06]);
    k.add(block(0.06, 0.06, 0.03, 0.3), 'metal', k.root, [-0.16*w, 1.86, 0.17], [0,0,0], { outline: false });   // the clasp
    strap(k, 'kitcloth', [-0.16*w, 1.86, 0.17], [-0.36*w, 1.9, -0.05], 0.05, 0.012);
  } else if (kit === 2){
    k.add(loft([{ y:-0.22*w, w:0.14, d:0.14 }, { y:0.22*w, w:0.14, d:0.14 }], ngon(10, PI/10)), 'leather', k.root, [0, ...roll], [0, 0, PI/2]);
    for (const s of [-1, 1]) k.add(block(0.016, 0.16, 0.04, 0.3), 'black', k.root, [0.12*w*s, ...roll], [0,0,0], { outline: false });   // its straps
    for (let i = 0; i < 3; i++) k.add(block(0.07, 0.08, 0.05, 0.3), 'black', k.root, [(-0.1 + i*0.1)*w, 1.4, 0.18]);   // chest pouches
  } else if (kit === 3){
    // a kama in two front panels split at the centre and a wider back panel, each flaring out to a dark hem
    for (const s of [-1, 1]){
      const pg = k.group(k.root, [0.12*w*s, 1.08, 0.165], [-0.14, 0.28*s, 0.08*s]);
      k.add(plate([[-0.1,0],[0.1,0],[0.15,-0.48],[-0.12,-0.46]].map(([x, y]) => [x*s, y]), 0.014, 0.004), 'kitcloth', pg);
      k.add(plate([[-0.12,-0.42],[0.15,-0.44],[0.15,-0.48],[-0.12,-0.46]].map(([x, y]) => [x*s, y]), 0.018, 0.003), 'black', pg, [0, 0, 0.006], [0,0,0], { outline: false });
    }
    const bg = k.group(k.root, [0, 1.08, -0.19], [0.16, 0, 0]);
    k.add(plate([[-0.26,0],[0.26,0],[0.34,-0.56],[-0.34,-0.56]], 0.014, 0.004), 'kitcloth', bg);
    k.add(plate([[-0.33,-0.5],[0.33,-0.5],[0.34,-0.56],[-0.34,-0.56]], 0.018, 0.003), 'black', bg, [0, 0, -0.006], [0,0,0], { outline: false });
  }
}

/* 4 THE CHOIR'S ROBES (data/factions.js): a long hooded robe over the armour, cut in Blender for the saber cast and let
   out to go over plates and a bucket */
function robes(k, B){
  if (!dressed('robe')) return;
  dress(k, 'robe', ['outer', 'hood'], null, { ...B, chest: (B.chest || 1) * 1.12, deep: (B.deep || 1) * 1.16, arm: (B.arm || 1) * 1.16, hips: (B.hips || 1) * 1.12, leg: 1.1, head: (B.head || 1) * 1.2 });
}

/* what a bare head may wear (data/foe-looks.js hat): 'goggles' pushed up on the brow, a cloth 'band' round the head */
function headgear(k, h, hat){
  if (!hat) return;
  const ring = (y, wd, key, out) => k.add(loft([{ y:0, w:0.235 + wd, d:0.255 + wd }, { y:0.034, w:0.232 + wd, d:0.252 + wd }], SOFT_HEAD), key, h, [0, y, -0.008], [-0.12, 0, 0], { outline: out });
  if (hat === 'goggles'){
    ring(0.215, 0, 'black', false);   // the strap
    for (const s of [-1, 1]){
      k.add(loft([{ y:0, w:0.075, d:0.075 }, { y:0.035, w:0.07, d:0.07 }], ngon(8, PI/8)), 'gun', h, [0.048*s, 0.255, 0.112], [PI/2 - 0.5, 0, 0]);
      k.add(loft([{ y:0, w:0.055, d:0.055 }, { y:0.006, w:0.055, d:0.055 }], ngon(8, PI/8)), 'black', h, [0.048*s, 0.27, 0.139], [PI/2 - 0.5, 0, 0], { outline: false });
    }
  } else if (hat === 'band'){
    ring(0.2, 0.004, 'cloth', true);
    // the knot's tails at the back
    for (const s of [-1, 1]) k.add(block(0.035, 0.1, 0.012, 0.3), 'cloth', h, [0.025*s, 0.17, -0.13], [-0.4, 0, 0.25*s], { outline: false });
  }
}

/* ---------------- markings: a few units in a squad wear rank or field paint (k.v, picked per spawn) ----------------
   1: a sergeant's pauldron · 2: veteran's cheek flashes and chest bars · 3: a comms rig (an antenna on the pack) */
const MARKED = new Set(['storm', 'purge', 'heavy', 'jet', 'riot', 'grenadier', 'lancer', 'scout', 'clone', 'mandalorian']);
/* 4: BARE-HEADED — a line trooper with its helmet off and clipped to its belt (a face: enemies/detail.js) */
const BARE = { storm: 'storm', grenadier: 'storm', clone: 'clone' };   // model → the helmet it carries
const IMPERIAL = new Set(['storm', 'purge', 'heavy', 'jet', 'riot', 'grenadier', 'lancer', 'scout', 'officer']);   // wear the roundel
export const variantsOf = t => MARKED.has(t.model) ? (BARE[t.model] ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]) : [0];
// the faces a variant can wear (an index into detail.js FACES; clones share one), -1 for none
export const facesOf = (t, v) => t.model === 'acolyte' ? ACOLYTES.map((_, i) => i) : t.model === 'clone' ? (v === 4 ? [0] : [-1]) : (v === 4 || t.model === 'officer') ? FACES.map((_, i) => i) : [-1];
/* a unit's LOOK (data/foe-looks.js): o.person, a whole look (a named escort); o.variant / o.face, a marking and one of
   detail.js FACES (the enemy lab); else one from its model's pool; else (clones, Mandalorians) the old marking roll */
function resolveLook(t, o, rnd){
  if (o.person || t.person) return { v: 0, ...(o.person || t.person) };
  const pool = lookPool(t.model);
  if (pool && o.lookIndex != null) return garbed(t, pool[o.lookIndex % pool.length]);
  if (pool && o.variant == null && o.face == null) return garbed(t, pool[Math.floor(rnd() * sideLooks(t, pool.length))]);
  const v = o.variant ?? pickVariant(t, rnd);
  const faces = facesOf(t, v), fi = o.face ?? faces[Math.floor(rnd() * faces.length)];
  const F = fi < 0 || t.model === 'acolyte' ? null : t.model === 'clone' ? CLONE_FACE : FACES[fi % FACES.length];
  return { v: v === 4 ? 0 : v, bare: v === 4 && !!BARE[t.model], face: F, fi };
}
// a side's garb laid over a unit's own look (data/factions.js), and how many looks each of its types comes in: a side
// dresses alike, and every one of them is built before the fight (engine/prewarm.js)
const garbed = (t, L) => { if (!t.garb) return L; const g = { ...L, ...t.garb }; if (g.kit === 4 && g.face && TIED[g.face.style]) g.face = { ...g.face, style: 'part' }; return g; };
const TIED = { bun: 1, ponytail: 1, braid: 1, long: 1 };   // (tied-back hair would come through the back of a hood)
export const SIDE_LOOKS = 5;
export const sideLooks = (t, n) => t.sided ? Math.min(SIDE_LOOKS, n) : n;
function pickVariant(t, rnd){
  if (!MARKED.has(t.model)) return 0;
  if (BARE[t.model] && rnd() < 0.12) return 4;
  const r = rnd();
  return r < 0.55 ? 0 : r < 0.7 ? 1 : r < 0.85 ? 2 : 3;
}
// field cloth (a look's cloak, kama, wrap: armourKit, HELM_VARIANTS): sand against cool armour (greys, blues, purples),
// dark brown against warm or khaki-green armour, so it always stands off the plates it hangs on
// kit cloth that sits with the armour: dark brown on warm or khaki plates, dark slate on a coloured cool one (the blue
// jet troopers, lancers), a muted sand on white and grey
const kitCloth = c => { const { h, s } = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }); return s > 0.08 && h > 0.04 && h < 0.45 ? 0x4a3826 : s > 0.15 ? 0x353b48 : 0x8c7c60; };
// the paint: orange on pale armour, red on dark
const markColor = c => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? 0xc8601c : 0xa82a22;
// two flashes on the helmet's cheeks, fitted to its armour shell
const _box = new THREE.Box3(), _b = new THREE.Box3();
function cheekMarks(k, h){
  _box.makeEmpty();
  for (const c of h.children) if (c.isMesh && c.userData.key === 'armor'){
    c.updateMatrix(); if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
    _box.union(_b.copy(c.geometry.boundingBox).applyMatrix4(c.matrix));
  }
  if (_box.isEmpty()) return;
  const hw = Math.max(-_box.min.x, _box.max.x), y = _box.min.y + (_box.max.y - _box.min.y) * 0.42;
  for (const s of [-1, 1]) k.add(block(0.02, 0.11, 0.07, 0.3), 'mark', h, [hw * 0.97 * s, y, 0.03], [0, 0.25*s, 0], { outline: false });
}

/* ---------------- weapons ---------------- */

const GREAT_TILT = [-0.35, 0, 0];   // how far a brute's vibrosword is tipped up in its fist, so the point clears the floor (player/jedi/clash.js GREAT)
// melee weapon arm: pivots at the +x shoulder, carried at the ready (rotation.x = -0.35)
/* the weapons with a WRIST to turn in: the hand on a bone of its own ('wrist'), and what it holds on another in it ('heldBone':
   a haft slides through the fist), so at rest a weapon needn't run on down the forearm like a longer arm (enemies/rest.js).
   Both stay straight in a fight. Each one's tilt in the fist, as it is modelled below */
export const REST_TILT = { sword: [0], maul: [0], greatsword: GREAT_TILT, pike: [-1.1], spear: [-1.1], commander: [0], pistol: [0], deto: [0] };
export function weaponArm(k, t, w, size = w){   // (size: the maul's own)
  const a = k.slot('weaponArm', k.root, [(k.shx ?? FRAME.shx)*w, 1.74, 0.04], [-0.35, 0, 0]);
  const GR = { sword: 0.024, saber: 0.028, pistol: 0.026, pike: 0.026, spear: 0.03 };   // the handle each fist closes round (a maul's haft: 0.034)
  const grip = arm(k, a, w, { bend: -0.15, wrist: !!REST_TILT[t.weapon || 'maul'], ...(t.weapon === 'deto' ? {} : { hand: 'grip', fist: t.weapon === 'saber', gr: GR[t.weapon] || 0.034, gripRot: t.weapon === 'pike' || t.weapon === 'spear' ? [-1.1, 0, 0] : t.weapon === 'greatsword' ? GREAT_TILT : null }) });
  a.userData.grip = grip;
  if (t.weapon === 'fist' || t.weapon === 'none'){   // (fist: what it holds is the caller's, BESKAR_ARMS · a prisoner: nothing in it, game/bounty-quarry.js)
  } else if (t.weapon === 'sword'){
    // vibro-sword: a long single-edged blade with a glowing edge line
    k.add(plate([[-0.035,0],[0.04,0],[0.05,-0.88],[0,-1.08],[-0.03,-0.94]], 0.022, 0.006), 'metal', grip, [0, -0.1, 0], [0, PI/2, 0]);
    k.glow(new THREE.BoxGeometry(0.006, 0.8, 0.012), t.eye, grip, [0, -0.55, 0.055]);
    k.add(block(0.24, 0.045, 0.09, 0.35), 'gun', grip, [0, -0.08, 0]);
    k.add(loft([{ y:-0.08, w:0.045, d:0.045 }, { y:0.12, w:0.04, d:0.04 }], ngon(6)), 'leather', grip);
    k.add(block(0.06, 0.05, 0.06, 0.4), 'gun', grip, [0, 0.14, 0]);
  } else if (t.weapon === 'greatsword'){
    // a brute's great vibrosword: a slab of a blade, single-edged and clipped at the point, its live edge lit from guard to
    // tip, with a long wrapped grip and a square guard (data/enemies.js BRUTE_BLADE)
    const gs = k.group(grip, [0, 0, 0], GREAT_TILT);
    k.add(plate([[-0.065,0],[0.075,0],[0.105,-0.98],[0.03,-1.24],[-0.065,-1.08]], 0.036, 0.01), 'metal', gs, [0, -0.1, 0], [0, PI/2, 0]);
    k.add(plate([[-0.05,-0.05],[0.02,-0.05],[0.02,-0.3],[-0.05,-0.34]], 0.05, 0.006), 'gun', gs, [0, -0.1, 0], [0, PI/2, 0], { outline: false });   // the power cell's housing, at the root of the blade
    k.glow(new THREE.BoxGeometry(0.012, 1.0, 0.02), t.eye, gs, [0, -0.6, -0.09], [0.03, 0, 0]);   // the live edge...
    for (const s of [-1, 1]) k.glow(new THREE.BoxGeometry(0.006, 0.86, 0.022), t.eye, gs, [0.026*s, -0.62, -0.01], [0.015, 0, 0]);   // ...and the line that feeds it, down each flat
    k.add(block(0.3, 0.07, 0.13, 0.3), 'armor2', gs, [0, -0.08, 0]);
    k.add(loft([{ y:-0.08, w:0.066, d:0.066 }, { y:0.24, w:0.06, d:0.06 }], ngon(6)), 'leather', gs);
    k.add(block(0.09, 0.08, 0.09, 0.4), 'metal', gs, [0, 0.27, 0]);
  } else if (t.weapon === 'saber'){
    // lightsaber: a ribbed hilt in the fist and a blade of light down the same line the vibro-sword takes. The hilt and
    // blade are a slot of their own (u.saber), so the wrist can tip it and a form can hold it reversed (enemies/foestance.js)
    const sb = k.slot('saber', grip);
    k.add(loft([{ y:-0.12, w:0.05, d:0.05 }, { y:0.16, w:0.055, d:0.055 }], ngon(8, PI/8)), 'metal', sb, [0, 0.02, 0]);
    k.add(loft([{ y:0, w:0.065, d:0.065 }, { y:0.05, w:0.06, d:0.06 }], ngon(8, PI/8)), 'black', sb, [0, -0.14, 0]);
    k.add(block(0.03, 0.08, 0.03, 0.3), 'gun', sb, [0, 0.04, 0.045], [0,0,0], { outline: false });
    k.glow(bladeCoreGeo(0.022, 0.016, 1.12), BLADE_CORE, sb, [0, -0.72, 0]);   // (the blade's look: fx/blade-glow.js)
    k.glow(bladeGlowGeo(0.06, 0.045, 1.16, -1), t.eye, sb, [0, -0.72, 0], [0,0,0], { opacity: 0.55, blade: true, tag: 'bladeGlow', unique: true, trail: { hilt: 1 } });   // (a form master burns its form's colour: game/mission.js)
  } else if (t.weapon === 'pistol'){
    // a sidearm, its barrel down the line of the forearm (the arm levels it to fire)
    k.add(block(0.055, 0.3, 0.09, 0.3), 'gun', grip, [0, -0.17, 0.02]);
    k.add(loft([{ y:0, w:0.04, d:0.04 }, { y:0.12, w:0.035, d:0.035 }], ngon(8, PI/8)), 'gun', grip, [0, -0.32, 0.03], [PI, 0, 0]);
    k.add(block(0.045, 0.06, 0.13, 0.3), 'gun', grip, [0, -0.02, -0.04], [0.3, 0, 0]);
  } else if (t.weapon === 'commander'){
    // THE MARSHAL'S right hand (boss/marshal.js): a heavy sidearm (pistolR) for phases I and II, and the shock baton he
    // draws in phase III (batonR: hidden till then); its lit head is batonGlow
    const pr = k.slot('pistolR', grip);
    commanderPistol(k, t, pr);
    k.live(new THREE.Object3D(), pr, 'muzzleR').position.set(0, -0.4, 0.03);
    const bt = k.slot('batonR', grip);
    shockBaton(k, t, bt, [0, -0.06, 0], [0, 0, 0]);
  } else if (t.weapon === 'deto'){
    // a thermal detonator cupped in the throwing hand
    k.add(new THREE.SphereGeometry(0.11, 10, 8), 'metal', grip, [0, -0.06, 0.04]);
    k.glow(new THREE.BoxGeometry(0.06, 0.02, 0.01), t.eye, grip, [0, -0.06, 0.15]);
  } else if (t.weapon === 'pike'){
    // electro-pike: a long haft carried point-forward, a leaf blade and a crackling collar behind it
    const pk = k.group(grip, [0, 0, 0], [-1.1, 0, 0]);
    k.add(loft([{ y:-1.5, w:0.05, d:0.05 }, { y:0.6, w:0.05, d:0.05 }], ngon(6)), 'gun', pk);
    k.add(block(0.08, 0.1, 0.08, 0.35), 'metal', pk, [0, 0.62, 0]);
    k.add(loft([{ y:0, w:0.09, d:0.09 }, { y:0.1, w:0.075, d:0.075 }], ngon(6)), 'metal', pk, [0, -1.52, 0], [PI, 0, 0]);
    k.add(plate([[-0.06,0],[0.06,0],[0.04,-0.3],[0,-0.38],[-0.04,-0.3]], 0.03, 0.008), 'metal', pk, [0, -1.6, 0], [0, PI/2, 0]);
    k.glow(new THREE.TorusGeometry(0.07, 0.016, 5, 12), t.eye, pk, [0, -1.44, 0], [PI/2, 0, 0], { opacity: 0.85 });
    k.glow(new THREE.BoxGeometry(0.008, 0.3, 0.015), t.eye, pk, [0, -1.78, 0.03]);
  } else if (t.weapon === 'spear'){
    // THE IRON MAGISTRATE'S WAR-SPEAR: a long dark haft bound in gold, a crossbar, and a broad beskar head whose edge
    // runs hot (spearEdge: it flares as he drives it in, boss/magistrate.js). No blade of light: forged metal
    const pk = k.group(grip, [0, 0, 0], [-1.1, 0, 0]);
    k.add(loft([{ y:-1.72, w:0.058, d:0.058 }, { y:0.72, w:0.052, d:0.052 }], ngon(8, PI/8)), 'gun', pk);
    for (const y of [-1.2, -0.32, 0.26, 0.62]) k.add(loft([{ y:-0.035, w:0.074, d:0.074 }, { y:0.035, w:0.074, d:0.074 }], ngon(8, PI/8)), 'gold', pk, [0, y, 0], [0,0,0], { outline: false });
    k.add(shard(0.07, 0.2, 0.07), 'metal', pk, [0, 0.8, 0]);   // the butt spike
    k.add(loft([{ y:0, w:0.1, d:0.1 }, { y:0.14, w:0.07, d:0.07 }], ngon(8, PI/8)), 'metal', pk, [0, -1.72, 0], [PI, 0, 0]);   // the socket
    k.add(block(0.36, 0.05, 0.07, 0.35), 'metal', pk, [0, -1.86, 0]);   // the crossbar, gold-tipped
    for (const s of [-1, 1]) k.add(shard(0.05, 0.1, 0.05), 'gold', pk, [0.2*s, -1.86, 0], [0, 0, -PI/2*s]);
    k.add(plate([[-0.06,0],[0.06,0],[0.085,-0.18],[0.06,-0.48],[0,-0.74],[-0.06,-0.48],[-0.085,-0.18]], 0.045, 0.012), 'metal', pk, [0, -1.89, 0], [0, PI/2, 0]);
    k.add(plate([[-0.012,0],[0.012,0],[0.012,-0.5],[0,-0.58],[-0.012,-0.5]], 0.055, 0.004), 'black', pk, [0, -1.93, 0], [0, PI/2, 0], { outline: false });   // the fuller
    for (const s of [-1, 1]) k.glow(new THREE.BoxGeometry(0.008, 0.36, 0.01), t.eye, pk, [0, -2.13, 0.085*s], [0.24*s, 0, 0], { opacity: 0.35, tag: 'spearEdge[]', unique: true });
    k.live(new THREE.Object3D(), pk, 'spearTip').position.set(0, -2.6, 0);
  } else {
    // vibro-maul: a long haft and a two-faced hammer head with glowing power cells
    k.add(loft([{ y:-1.15, w:0.07, d:0.07 }, { y:0.12, w:0.065, d:0.065 }], ngon(6)), 'leather', grip);
    k.add(block(0.4*size, 0.36, 0.34, 0.25), 'armor2', grip, [0, -1.1, 0]);
    for (const s of [-1, 1]) k.add(block(0.08, 0.4, 0.38, 0.3), 'metal', grip, [0.22*size*s, -1.1, 0]);
    k.add(shard(0.1, 0.22, 0.1), 'metal', grip, [0, -1.28, 0], [PI, 0, 0]);
    for (const s of [-1, 1]) k.glow(new THREE.BoxGeometry(0.03, 0.22, 0.01), t.eye, grip, [0.09*s, -1.1, 0.176]);
  }
  return a;
}

// THE MARSHAL'S kit: a heavy sidearm, barrel down the forearm's line, a gold-banded slide; and the shock baton, a dark
// rod with a gripped handle and a lit head (batonGlow[]: it crackles brighter as he winds up)
function commanderPistol(k, t, g){
  k.add(block(0.06, 0.32, 0.1, 0.3), 'gun', g, [0, -0.18, 0.02]);
  k.add(block(0.064, 0.05, 0.104, 0.3), 'gold', g, [0, -0.08, 0.02], [0,0,0], { outline: false });
  k.add(loft([{ y:0, w:0.045, d:0.045 }, { y:0.14, w:0.04, d:0.04 }], ngon(8, PI/8)), 'gun', g, [0, -0.34, 0.03], [PI, 0, 0]);
  k.add(block(0.05, 0.07, 0.14, 0.3), 'gun', g, [0, -0.02, -0.045], [0.3, 0, 0]);
  k.add(block(0.02, 0.06, 0.03, 0.3), 'black', g, [0, -0.26, 0.085], [0,0,0], { outline: false });   // the power cell
}
function shockBaton(k, t, g, at, rot){
  const b = k.group(g, at, rot);
  k.add(loft([{ y:-0.08, w:0.05, d:0.05 }, { y:0.14, w:0.048, d:0.048 }], ngon(8, PI/8)), 'leather', b);   // the grip
  k.add(loft([{ y:-0.66, w:0.04, d:0.04 }, { y:-0.08, w:0.044, d:0.044 }], ngon(8, PI/8)), 'gun', b);    // the rod
  k.add(loft([{ y:0, w:0.07, d:0.07 }, { y:0.03, w:0.07, d:0.07 }], ngon(8, PI/8)), 'gold', b, [0, -0.1, 0], [0,0,0], { outline: false });   // the guard
  for (const y of [-0.5, -0.58, -0.66]) k.add(loft([{ y:0, w:0.058, d:0.058 }, { y:0.025, w:0.058, d:0.058 }], ngon(8, PI/8)), 'metal', b, [0, y, 0], [0,0,0], { outline: false });
  k.glow(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), 0x7ad8ff, b, [0, -0.58, 0], [0,0,0], { opacity: 0.55, tag: 'batonGlow[]', unique: true });
  k.live(new THREE.Object3D(), b, 'batonTip').position.set(0, -0.7, 0);
  return b;
}

// blaster rifle held at the ready across the chest (E-11 style; long = the sniper's DLT-19x, shouldered), with both
// hands on it
function rifle(k, t, w, long, gear = null){
  const at = long ? [0.2, 1.5, 0.32] : [0.22, 1.32, 0.36], yaw = long ? -0.05 : -0.18;
  const g = k.slot('rifle', k.root, at, [0, yaw, 0]);   // (a slot of its own: a felled trooper drops it, enemies/defeat.js)
  // the trigger hand round the pistol grip, the other under the barrel
  holdArm(k, w, 1, g, [0, -0.13, 0.02], [0, Math.cos(0.3), Math.sin(0.3)], { rx: 0.026, rz: 0.04, twist: 0.3, turns: ['onGripR', 'palmR'] });
  holdArm(k, w, -1, g, [0, 0.0, long ? 0.42 : 0.33], [0, 0, 1], { rx: 0.032, rz: 0.034, twist: -0.3, turns: ['onGripL', 'palmL'] });
  if (gear && gear.reduce((n, id) => gearIn(k, id, g, [0, -0.1, 0.02], GUN) || n, false)) return g;
  k.add(block(0.08, 0.13, 0.5, 0.3), 'gun', g);
  k.add(loft([{ y:0, w:0.06, d:0.06 }, { y:long ? 0.95 : 0.36, w:0.05, d:0.05 }], ngon(8, PI/8)), 'gun', g, [0, 0.02, 0.25], [PI/2, 0, 0]);
  if (long) for (let i = 0; i < 3; i++) k.add(loft([{ y:0, w:0.075, d:0.075 }, { y:0.08, w:0.075, d:0.075 }], ngon(8, PI/8)), 'metal', g, [0, 0.02, 0.4 + i*0.2], [PI/2, 0, 0], { outline: false });
  k.add(block(0.05, 0.16, 0.08, 0.3), 'gun', g, [0, -0.12, 0.02], [0.3, 0, 0]);   // grip / magazine
  k.add(block(0.06, 0.09, 0.2, 0.3), 'gun', g, [0, -0.02, -0.32]);               // stock
  k.add(loft([{ y:-0.1, w:0.05, d:0.05 }, { y:0.1, w:0.05, d:0.05 }], ngon(8, PI/8)), 'black', g, [0, 0.11, 0.04], [PI/2, 0, 0]);   // scope
  if (long) k.glow(new THREE.SphereGeometry(0.035, 8, 6), t.eye, g, [0, 0.11, 0.15]);   // scope eye (the marksman tell)
  return g;
}

// the electrostaff, and both hands on it: a magnaguard's
function electrostaff(k, t, w){
  const staff = k.slot('staff', k.root, [0.55, 1.5, 0.2], [0.3, 0, 0.5]);
  // both hands on the grips, re-aimed every frame as the staff guards, spins and strikes (enemies/holds.js)
  holdArm(k, w, 1, staff, [0, -0.3, 0], [0, -1, 0], { rx: 0.033, slot: 'offArmR', fore: 'metal', twist: 0.2, live: ['gripR', 'elbowR', 'handR'] });
  holdArm(k, w, -1, staff, [0, 0.3, 0], [0, 1, 0], { rx: 0.033, slot: 'offArm', fore: 'metal', twist: -0.2, live: ['gripL', 'elbowL', 'handL'] });
  k.add(loft([{ y:-0.95, w:0.065, d:0.065 }, { y:0.95, w:0.065, d:0.065 }], ngon(6)), 'metal', staff);
  for (const s of [-1, 1]){
    k.add(loft([{ y:0, w:0.1, d:0.1 }, { y:0.08, w:0.09, d:0.09 }], ngon(6)), 'black', staff, [0, 0.82*s, 0], [s < 0 ? PI : 0, 0, 0]);
    k.add(shard(0.09, 0.26, 0.09), 'metal', staff, [0, 0.9*s, 0], [s < 0 ? PI : 0, 0, 0]);
    k.glow(new THREE.SphereGeometry(0.1, 8, 6), t.eye, staff, [0, 1.02*s, 0], [0,0,0], { opacity: 0.55, scale: [1, 1.6, 1] });
  }
  for (const s of [-0.3, 0.3]) k.add(block(0.08, 0.08, 0.08, 0.35), 'leather', staff, [0, s, 0], [0,0,0], { outline: false });
}

/* THE MANDALORIANS YOU FIGHT hold the hero's own guns and gadgets (player/model/gear.js), or a beskar spear (which moves
   each has with them: data/mando-foes.js). The two long ones are held in both hands on the staff's slot, so they fight
   with a staff's two-handed moves; the other two leave the right arm to the vambrace blade. Along a held gun the barrel
   runs down the forearm (LEVEL) */
const LEVEL = [PI/2, 0, 0];
function longHold(k, w, staff, right, left){
  holdArm(k, w, 1, staff, right.at, right.axis, { rx: 0.03, slot: 'offArmR', twist: 0.2, live: ['gripR', 'elbowR', 'handR'] });
  return holdArm(k, w, -1, staff, left.at, left.axis, { rx: 0.032, slot: 'offArm', twist: -0.2, live: ['gripL', 'elbowL', 'handL'] });
}
// the disruptor rifle, pronged at the muzzle: a spear up close, a rifle from afar. A gun would be cut in two by a lightsaber,
// so its barrel is sleeved in beskar and a beskar blade runs under it, back past the grip: that is what turns a blade
function disruptorSpear(k, t, w){
  const st = k.slot('staff', k.root, [0.5, 1.5, 0.2], [0.3, 0, 0.5]);
  longHold(k, w, st, { at: [0, -0.3, 0], axis: [0, -1, 0] }, { at: [0, 0.22, 0], axis: [0, 1, 0] });
  const g = k.group(st, [0, -0.28, 0.1], [-PI/2, 0, 0]);   // (its barrel up the staff's line)
  if (!gearIn(k, 'disruptor', g, [0, 0, 0], GUN)){
    k.add(block(0.07, 0.1, 0.62, 0.3), 'gun', g, [0, 0.1, 0.08]);
    k.add(loft([{ y:0, w:0.05, d:0.05 }, { y:0.55, w:0.042, d:0.042 }], ngon(8, PI/8)), 'gun', g, [0, 0.11, 0.36], [PI/2, 0, 0]);
  }
  for (const s of [-1, 1]) k.add(shard(0.022, 0.24, 0.022), 'metal', g, [0.03*s, 0.11, 1.0], [PI/2, 0, 0]);   // the prongs
  k.add(loft([{ y:0, w:0.082, d:0.082 }, { y:0.62, w:0.07, d:0.07 }], ngon(6)), 'metal', g, [0, 0.11, 0.34], [PI/2, 0, 0]);   // the sleeve...
  for (const z of [0.36, 0.62, 0.9]) k.add(loft([{ y:0, w:0.1, d:0.1 }, { y:0.035, w:0.1, d:0.1 }], ngon(6)), 'armor', g, [0, 0.11, z], [PI/2, 0, 0], { outline: false });   // ...and its bands
  k.add(plate([[-0.03,0],[0.035,0],[0.045,1.2],[0,1.42],[-0.03,1.28]], 0.022, 0.006), 'metal', g, [0, 0.03, -0.2], [PI/2, PI/2, 0]);   // the blade under it
  k.glow(new THREE.SphereGeometry(0.05, 8, 6), 0x7fe0ff, g, [0, 0.11, 0.98], [0,0,0], { opacity: 0.6 });
  k.live(new THREE.Object3D(), g, 'muzzleR').position.set(0, 0.11, 1.08);
}
// a beskar war-spear, bright forged metal with no light on it, and the flame projector on the left vambrace
function beskarSpear(k, t, w){
  const st = k.slot('staff', k.root, [0.5, 1.5, 0.2], [0.3, 0, 0.5]);
  const el = longHold(k, w, st, { at: [0, -0.3, 0], axis: [0, -1, 0] }, { at: [0, 0.3, 0], axis: [0, 1, 0] });
  k.add(loft([{ y:-0.98, w:0.05, d:0.05 }, { y:0.86, w:0.05, d:0.05 }], ngon(8, PI/8)), 'gun', st);
  for (const y of [-0.62, 0.0, 0.62]) k.add(loft([{ y:-0.04, w:0.066, d:0.066 }, { y:0.04, w:0.066, d:0.066 }], ngon(8, PI/8)), 'armor', st, [0, y, 0], [0,0,0], { outline: false });
  for (const s of [-0.3, 0.3]) k.add(loft([{ y:-0.1, w:0.058, d:0.058 }, { y:0.1, w:0.058, d:0.058 }], ngon(8, PI/8)), 'leather', st, [0, s, 0], [0,0,0], { outline: false });
  k.add(shard(0.06, 0.18, 0.06), 'metal', st, [0, -1.02, 0], [PI, 0, 0]);   // the butt spike
  k.add(loft([{ y:0, w:0.085, d:0.085 }, { y:0.12, w:0.06, d:0.06 }], ngon(8, PI/8)), 'metal', st, [0, 0.84, 0]);   // the socket
  k.add(plate([[-0.045,0],[0.045,0],[0.075,0.12],[0.045,0.34],[0,0.52],[-0.045,0.34],[-0.075,0.12]], 0.036, 0.01), 'metal', st, [0, 0.93, 0]);
  k.add(plate([[-0.009,0],[0.009,0],[0.009,0.32],[0,0.38],[-0.009,0.32]], 0.044, 0.003), 'black', st, [0, 0.98, 0], [0,0,0], { outline: false });   // the fuller
  if (!gearIn(k, 'vambrace-flame', el, [0, 0, 0], PACK)) k.add(loft([{ y:-0.1, w:0.05, d:0.05 }, { y:0.08, w:0.06, d:0.06 }], ngon(8, PI/8)), 'gun', el, [0, -0.14, -0.07]);
  k.live(new THREE.Object3D(), el, 'flameTip').position.set(0, -0.3, -0.06);
}
// the vibroblade out of the right vambrace: along the back of the fist and well past it
function vambraceBlade(k, t, grip){
  const v = k.slot('wristBlade', grip, [0.058, 0.1, -0.01]);   // (a slot: a foe drawn as their cutscene figure keeps it, game/foe-figure.js)
  k.add(block(0.045, 0.2, 0.08, 0.3), 'gun', v, [0, 0, 0]);   // its housing
  k.add(plate([[-0.03,0],[0.032,0],[0.04,-0.5],[0,-0.66],[-0.026,-0.54]], 0.018, 0.005), 'metal', v, [0, -0.08, 0], [0, PI/2, 0]);
  k.glow(new THREE.BoxGeometry(0.006, 0.48, 0.01), t.eye, v, [0, -0.36, 0.036]);
}
// a pistol in each fist
function twinBlasters(k, t, w){
  const R = weaponArm(k, { ...t, weapon: 'fist' }, w), L = sideArm(k, w, -1, [-0.3, 0, 0.03], { hand: 'grip', gr: 0.024, bend: -0.45 });
  vambraceBlade(k, t, R.userData.grip);
  for (const [grip, tag] of [[R.userData.grip, 'muzzleR'], [L, 'muzzleL']]){
    const g = k.slot('gun' + tag.slice(-1), grip, [0, 0, 0], LEVEL);
    if (!gearIn(k, 'pistol-duals', g, [0, 0, 0], { ...GUN, steel: 'metal', brass: 'gold' })) k.add(block(0.05, 0.08, 0.34, 0.3), 'gun', g, [0, 0.1, 0.14]);
    k.live(new THREE.Object3D(), g, tag).position.set(0, 0.115, 0.42);
  }
}
// the heavy repeater, fired one-handed from the hip
function repeaterArm(k, t, w){
  vambraceBlade(k, t, weaponArm(k, { ...t, weapon: 'fist' }, w).userData.grip);
  const L = sideArm(k, w, -1, [-0.1, 0, 0.1], { hand: 'grip', gr: 0.026, bend: -0.75 }), g = k.slot('gunL', L, [0, 0, 0], LEVEL);
  if (!gearIn(k, 'repeater', g, [0, 0, 0], GUN)) k.add(block(0.1, 0.15, 0.5, 0.3), 'gun', g, [0, 0.1, 0.1]);
  k.add(loft([{ y:-0.09, w:0.11, d:0.11 }, { y:0.09, w:0.11, d:0.11 }], ngon(10)), 'gun', g, [0, -0.04, 0.16], [0, 0, PI/2]);
  k.glow(new THREE.CylinderGeometry(0.058, 0.058, 0.05, 10), 0xff8a4a, g, [0, -0.04, 0.16], [0, 0, PI/2]);
  if (!gearIn(k, 'repeater-barrels', g, [0, 0.1, 0.36], GUN)) k.add(loft([{ y:0, w:0.09, d:0.09 }, { y:0.5, w:0.08, d:0.08 }], ngon(6)), 'metal', g, [0, 0.1, 0.36], [PI/2, 0, 0]);
  k.live(new THREE.Object3D(), g, 'muzzleL').position.set(0, 0.1, 0.92);
}
const BESKAR_ARMS = { disruptor: disruptorSpear, warspear: beskarSpear, blasters: twinBlasters, repeater: repeaterArm };

// a body that usually carries a rifle (the clone, the battle droid), sent in with a blade in its hand
const bladed = (t) => !t.ranged && (t.weapon === 'sword' || t.weapon === 'pike' || t.weapon === 'maul' || t.weapon === 'greatsword' || (t.weapon === 'none' && t.model === 'clone'));   // (none: a wounded man, nothing in his hands)
// what those two hold is part of their bake, and which of its two weapons a brute has (every other model always holds the same thing)
const heldKey = (t) => t.weapon === 'greatsword' ? '/greatsword' : t.model === 'mandalorian' ? (t.weapon ? '/' + t.weapon : '') + (t.color2 != null || t.suit != null || t.cut ? '/' + JSON.stringify([t.color2, t.suit, t.cut]) : '') : t.model === 'clone' || t.model === 'b1' ? (bladed(t) ? '/' + t.weapon : t.model === 'b1' && t.ranged ? '/gun' : '') : '';

// the Imperial cog as ONE glow mesh: a hex ring and six teeth
let _cog = null;
function cogGeometry(){
  if (_cog) return _cog;
  const parts = [new THREE.RingGeometry(0.11, 0.17, 6)];
  for (let i = 0; i < 6; i++){
    const a = i / 6 * PI * 2;
    parts.push(new THREE.PlaneGeometry(0.03, 0.06).rotateZ(-a).translate(Math.sin(a)*0.2, Math.cos(a)*0.2, 0));
  }
  return (_cog = mergeGeometries(parts));
}

/* the heroes' own weapons and gadgets (player/model/gear.js), laid into an NPC: `roles` names the palette key each of
   its materials takes. False when the file lacks it */
const GUN = { gunMetal: 'gun', gunDark: 'black', accent: 'cloth' };
const PACK = { beskar: 'armor', beskar2: 'armor2', suit: 'black', accent: 'cloth' };
function gearIn(k, id, g, at, roles){
  const parts = gearParts(id);
  if (!parts) return false;
  let body;   // (a grooved part has no ink hull of its own: one plain shell round the gear draws the line for them all)
  for (const p of parts) if (!p.hull){ const m = k.add(p.geo, roles[p.mat] || p.mat, g, at, [0, 0, 0], { outline: p.outline === 1 }); if (p.outline !== 1) body = body || m; }
  const shell = parts.find(p => p.hull), ink = k.ink();
  if (shell && body && ink) body.add(new THREE.Mesh(shell.geo, ink));
  return true;
}

// a squadmate Mandalorian's jetpack, off the back plate
function jetpack(k, missile){
  const pack = k.group(k.root, [0, 1.52, -0.24]);
  if (missile) gearIn(k, 'jet-missile', pack, [0, 0.16, -0.04], { beskar: 'metal', beskar2: 'armor2', accent: 'mark' });
  if (gearIn(k, 'jetpack-standard', pack, [0, 0, 0], PACK)) return;
  k.add(block(0.2, 0.4, 0.12, 0.3), 'armor2', pack);
  for (const s of [-1, 1]){
    k.add(loft([{ y:-0.2, w:0.12, d:0.12 }, { y:0.16, w:0.125, d:0.125 }, { y:0.22, w:0.1, d:0.1 }, { y:0.26, w:0.04, d:0.04 }], ngon(12)), 'armor', pack, [0.13*s, 0.02, -0.03]);
    k.add(loft([{ y:-0.07, w:0.06, d:0.06 }, { y:0.05, w:0.1, d:0.1 }], ngon(12)), 'metal', pack, [0.12*s, -0.24, -0.03], [PI, 0, 0]);
  }
}

// a raised fin over a Mandalorian's helmet, brow to nape, tallest behind the crown
function beskarCrest(k, h, size){
  const g = k.group(h); g.scale.setScalar(size);
  k.add(plate([[-0.17,-0.05],[0.1,-0.03],[0.085,0.02],[-0.02,0.075],[-0.12,0.055],[-0.17,-0.01]], 0.03, 0.01), 'cloth', g, [0, 0.335, 0.0], [0, -PI/2, 0]);
}

// the Marshal's kama: dark armoured flaps at the hips and back, gold at the hem
function kama(k, w){
  for (const [x, ry, z] of [[-0.2, -0.5, 0.06], [0.2, 0.5, 0.06], [0, PI, -0.17]]){
    const kg = k.group(k.root, [x*w, 1.06, z], [0.06, ry, 0]);
    k.add(plate([[-0.14,0],[0.14,0],[0.16,-0.48],[-0.16,-0.48]], 0.02, 0.006), 'armor2', kg);
    k.add(plate([[-0.16,-0.44],[0.16,-0.44],[0.16,-0.48],[-0.16,-0.48]], 0.024, 0.004), 'cloth', kg, [0, 0, 0.004], [0,0,0], { outline: false });
  }
}

// the purge plate's dark parts
const PURGE_PAINT = { bell: 'armor2', belt: 'black', knee: 'black', thigh: 'armor2', shaft: 'armor2', bicep: 'armor2' };
function riotShield(k, t, w){
  // deflector shield on the left arm: a tall chamfered slab with a view slit, a glowing rim and the Imperial cog
  const sh = k.slot('shield', k.root, [-0.46, 1.38, 0.46]);
  // the handle on its back, and the left hand closed round it
  k.add(loft([{ y:-0.09, w:0.04, d:0.04 }, { y:0.09, w:0.04, d:0.04 }], ngon(8, PI/8)), 'black', sh, [0.02, 0.02, -0.1], [0, 0, PI/2], { outline: false });
  for (const x of [-0.09, 0.13]) k.add(block(0.03, 0.03, 0.08, 0.3), 'black', sh, [x, 0.02, -0.065], [0,0,0], { outline: false });
  holdArm(k, w, -1, sh, [0.02, 0.02, -0.1], [1, 0, 0], { rx: 0.02, slot: 'offArm', twist: 0.2 });
  k.add(plate([[-0.4,0.6],[-0.3,0.7],[0.3,0.7],[0.4,0.6],[0.4,-0.56],[0.28,-0.68],[-0.28,-0.68],[-0.4,-0.56]], 0.07, 0.016), 'shield', sh);
  k.add(plate([[-0.32,0.5],[0.32,0.5],[0.32,0.44],[-0.32,0.44]], 0.02, 0.004), 'black', sh, [0, 0, 0.045], [0,0,0], { outline: false });
  k.add(plate([[-0.06,0.38],[0.06,0.38],[0.06,-0.6],[-0.06,-0.6]], 0.02, 0.006), 'armor2', sh, [0, 0, 0.045], [0,0,0], { outline: false });
  k.glow(new THREE.BoxGeometry(0.66, 0.025, 0.01), t.eye, sh, [0, 0.47, 0.062], [0,0,0], { opacity: 0.85 });
  k.glow(cogGeometry(), t.eye, sh, [0, -0.12, 0.062], [0,0,0], { opacity: 0.8 });
}

/* ---------------- the models ---------------- */

export const MODELS = {
  // PURGE TROOPER — the rank-and-file melee hunter with a vibro-sword (grunt)
  purge(k, t){
    if (imperial(k, t, { helm: 'purge', paint: PURGE_PAINT, arm: (k, b) => { sideArm(k, 1, -1, [-0.12, 0, 0.0]); weaponArm(k, t, 1); } })) return;
    const w = 1 * k.bw;
    legs(k, w); hips(k, w); k = upper(k); torso(k, w); pauldrons(k, w, 'armor2', 0.9); armourKit(k, w, k.kit);
    sideArm(k, w, -1, [-0.12, 0, 0.05]);
    weaponArm(k, t, w);
    helmet(k, 'purge', t);
  },
  // STORMTROOPER — the blaster line (blaster)
  storm(k, t){
    if (imperial(k, t, { helm: 'storm', arm: (k, b) => { rifle(k, t, 1, false); rifleSling(k, 0.85 * b); } })) return;
    const w = 1 * k.bw;
    legs(k, w); hips(k, w, { holster: true }); k = upper(k); torso(k, w); pauldrons(k, w, 'armor', 0.85); armourKit(k, w, k.kit);
    rifle(k, t, w, false); rifleSling(k, w);
    helmet(k, 'storm', t);
  },
  // HEAVY ASSAULT TROOPER — the brute with a vibro-maul: broad, plated, high collar
  heavy(k, t){
    if (giantMan(k, t)) return;
    const w = 1.3 * k.bw;
    legs(k, w, { boot: 'armor2' }); hips(k, w); k = upper(k); torso(k, w);
    k.add(loft([{ y:1.78, w:0.62, d:0.42 }, { y:1.98, w:0.5, d:0.4 }], SOFT_COLLAR), 'armor2');   // raised collar
    hazard(k);
    pauldrons(k, w, 'armor', 1.25); armourKit(k, w, k.kit);
    for (const s of [-1, 1]) k.add(shard(0.07, 0.18, 0.07), 'metal', k.root, [0.385*w*s, 1.92, 0], [0, 0, -0.3*s]);
    sideArm(k, w, -1, [-0.1, 0, 0.08]);
    weaponArm(k, t, w);
    helmet(k, 'heavy', t, 1.94);
  },
  // MAGNAGUARD — a cloaked droid duelist with a double-ended electrostaff (duelist)
  magna(k, t){
    const w = 0.92, D = dressed('magna');   // (the droid modelled in Blender: tools/blender/droid.py)
    if (D) k = outfitBody(k);
    else { legs(k, w, { shin: 'metal' }); hips(k, w); k = upper(k); torso(k, w, { pack: false }); }
    // cloak: a cape off both shoulders and a short mantle
    if (k.dv === 3 && !D){   // a broad sash of rank across the chest, and a tabard of it down the front
      strap(k, 'mark', [0.3, 1.86, 0.16], [-0.24, 1.2, 0.2], 0.14, 0.014);
      k.add(plate([[-0.11,0],[0.11,0],[0.09,-0.5],[0,-0.56],[-0.09,-0.5]], 0.012, 0.004), 'mark', k.root, [0, 1.06, 0.17], [-0.06, 0, 0]);
    }
    // a cloak torn ragged at the hem and weathered to rust, with no mantle (a different outline at the shoulders), or whole
    const torn = k.dv === 1 || k.dv === 4;
    cape(k, torn
      ? [[-0.3,0],[0.3,0],[0.36,-0.95],[0.26,-1.18],[0.14,-0.98],[0.02,-1.28],[-0.1,-1.02],[-0.22,-1.22],[-0.36,-1.0]]
      : [[-0.3,0],[0.3,0],[0.36,-1.2],[0.12,-1.32],[-0.12,-1.32],[-0.36,-1.2]], [0, 1.86, -0.21], 0.1, 0.014, torn ? 'rag' : 'cloth');
    if (!torn && !D) k.add(loft([{ y:1.62, w:0.58, d:0.38 }, { y:1.82, w:0.46, d:0.32 }, { y:1.9, w:0.28, d:0.24 }], SOFT_COLLAR), 'cloth');   // (the mantle sized to the FRAME's chest)
    electrostaff(k, t, w);
    if (D){
      const h = k.bone('head', k.root, [0, 1.96, 0], [0,0,0], NECK), bare = k.dv === 2 || k.dv === 4;
      k.rig.head = h;
      const eyes = k.live(new THREE.Group(), h, 'eye');
      for (const s of [-1, 1]){
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 8, 6), new THREE.MeshBasicMaterial({ color: t.eye, toneMapped: false }));
        m.scale.set(1.3, 0.9, 0.6); m.position.set(0.043*s, 0.173, 0.104); eyes.add(m);
      }
      dress(k, 'magna', ['base', ...(k.dv === 3 ? ['sash'] : []), ...(bare ? ['stripe', 'scarf'] : torn ? ['wrap'] : ['wrap', 'scarf'])]);
      return;
    }
    helmet(k, 'magna', t, 1.97);
  },
  // SITH ACOLYTE — a saber duellist in Sith robes, its own face under the hood or bare (enemies/saberist.js). A named
  // duel foe (data/saber-cast.js CAST) is built on this same body in its own look: Ilsa, the Inquisitor, the masters
  acolyte(k, t){
    buildSaberist(k, t, k.look, { legBones, upper, cape, sideArm, weaponArm, NECK, outfitBody, dress, WOMAN, SIT });   // (every acolyte has a look: buildEnemyMesh)
  },
  // JET TROOPER — rocket pack, T-visor, carbine (flyer)
  jet(k, t){
    if (imperial(k, t, { helm: 'jet', arm: (k, b) => {
      rifle(k, t, 1, false); rifleSling(k, 0.85 * b);
      jetpack(k);
      for (const s of [-1, 1]) k.glow(new THREE.CylinderGeometry(0.045, 0.085, 0.2, 10), 0x66ccff, k.root, [0.12*s, 1.16, -0.29], [0,0,0], { opacity: 0.9, unique: true, tag: 'thrusters[]' });
    } })) return;
    const w = 1 * k.bw;
    legs(k, w); hips(k, w, { holster: true }); k = upper(k); torso(k, w, { pack: false }); pauldrons(k, w, 'armor2', 0.85); armourKit(k, w, k.kit);
    rifle(k, t, w, false); rifleSling(k, w);
    // the pack: core, twin fuel tanks, flared nozzles, and the live thruster flames
    const pack = k.group(k.root, [0, 1.52, -0.3]);
    k.add(block(0.36, 0.5, 0.18, 0.3), 'suit', pack);
    k.add(block(0.22, 0.38, 0.06, 0.3), 'armor2', pack, [0, 0.02, -0.1]);
    for (const s of [-1, 1]){
      k.add(loft([{ y:-0.22, w:0.15, d:0.15 }, { y:0.2, w:0.15, d:0.15 }, { y:0.27, w:0.08, d:0.08 }], ngon(8, PI/8)), 'armor', pack, [0.17*s, 0.02, -0.03]);
      k.add(loft([{ y:-0.08, w:0.08, d:0.08 }, { y:0.06, w:0.14, d:0.14 }], ngon(8, PI/8)), 'metal', pack, [0.13*s, -0.32, -0.06], [PI, 0, 0]);
      k.glow(new THREE.CylinderGeometry(0.05, 0.09, 0.2, 7), 0x66ccff, pack, [0.13*s, -0.48, -0.06], [0,0,0], { opacity: 0.9, unique: true, tag: 'thrusters[]' });
    }
    helmet(k, 'jet', t);
  },
  // SHORETROOPER with a riot shield and a vibro-sword (phalanx)
  riot(k, t){
    if (imperial(k, t, { helm: 'riot', build: { chest: 1.06, hips: 1.03, arm: 1.05 }, paint: { bell: 'armor2', knee: 'armor' }, arm: (k, b) => {
      k.add(plate([[-0.19,0],[0.19,0],[0.22,-0.5],[-0.22,-0.5]], 0.014, 0.004), 'cloth', k.root, [0, 1.06, 0.165], [-0.08, 0, 0]);   // kama
      weaponArm(k, t, 1); riotShield(k, t, 1);
    } })) return;
    const w = 1.05 * k.bw;
    legs(k, w); hips(k, w); k = upper(k); torso(k, w); pauldrons(k, w, 'armor2', 1.0); armourKit(k, w, k.kit);
    k.add(plate([[-0.25,0],[0.25,0],[0.28,-0.5],[-0.28,-0.5]], 0.014, 0.004), 'cloth', k.root, [0, 1.12, 0.17], [-0.06, 0, 0], { outline: false });   // kama
    weaponArm(k, t, w);
    riotShield(k, t, w);
    helmet(k, 'riot', t);
  },
  // B1 SABOTEUR DROID — a skinny battle droid with a thermal charge strapped to its chest (bomber)
  b1(k, t){
    if (dressed('b1')){   // the droid modelled in Blender (tools/blender/droid.py)
      const B = { chest: 0.92 };
      k = outfitBody(k, B);
      const armed = t.ranged || bladed(t);   // the line droids (the captain's drill: data/factions.js); the saboteur has only its charge
      if (armed && k.dv === 2) k.dv = 0;     // (one that has lost an arm can't hold a rifle)
      if (t.ranged) rifle(k, t, 1, false, ['dc15', 'dc15-stock-full']);
      else if (armed){ sideArm(k, 1, -1, [-0.12, 0, 0.0], { bend: -0.25 }); weaponArm(k, t, 1); }
      else { sideArm(k, 1, 1, [-0.12, 0, 0.0], { bend: -0.25 }); sideArm(k, 1, -1, [-0.12, 0, 0.0], { bend: -0.25 }); }
      const h = k.bone('head', k.root, [0, 1.96, 0], [0.12, 0, 0], NECK);
      k.rig.head = h;
      const flat = { outline: false };
      if (k.dv === 1){   // a commander's kit: an antenna off the skull and paint on the head
        k.add(loft([{ y:0, w:0.016, d:0.016 }, { y:0.34, w:0.01, d:0.01 }], ngon(6)), 'metal', h, [-0.05, 0.2, -0.06], [-0.35, 0, 0.12], flat);
        k.add(block(0.3, 0.05, 0.02, 0.3), 'mark', k.root, [0, 1.70, 0.112], [0,0,0], flat);
      } else if (k.dv === 2){   // the arm shot off at the shoulder: a burnt stump, and a scorch across the head
        k.add(loft([{ y:-0.1, w:0.05, d:0.055 }, { y:0.0, w:0.07, d:0.075 }], ngon(8)), 'black', k.rig.arms[1].sh, [0, -0.02, 0], [0,0,0], flat);
        k.add(block(0.1, 0.02, 0.02, 0.3), 'black', h, [0.03, 0.2, 0.05], [0, 0, 0.5], flat);
      } else if (k.dv === 3) k.add(loft([{ y:1.75, w:0.36, d:0.27 }, { y:1.86, w:0.2, d:0.18 }], SOFT_COLLAR), 'black', k.root);   // a security droid's armoured collar
      else if (k.dv === 4) k.add(loft([{ y:0.885, w:0.255, d:0.168 }, { y:0.965, w:0.262, d:0.172 }], SOFT_BODY), 'mark', k.root, [0,0,0], [0,0,0], flat);   // unit paint round the hips
      const eyes = k.live(new THREE.Group(), h, 'eye');
      for (const s of [-1, 1]){
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), new THREE.MeshBasicMaterial({ color: t.eye, toneMapped: false }));
        m.position.set(0.069*s, 0.138, 0.066); eyes.add(m);
      }
      // the charge: a glowing core in a ribbed cage, strapped across the chest
      if (!armed){
        k.glow(new THREE.SphereGeometry(0.15, 12, 10), t.eye, k.root, [0, 1.5, 0.2], [0,0,0], { unique: true, tag: 'bombCore' });
        for (const a of [0, PI/2]) k.add(new THREE.TorusGeometry(0.17, 0.018, 6, 20), 'metal', k.root, [0, 1.5, 0.2], [0, a, 0], flat);
        k.add(block(0.44, 0.045, 0.06, 0.3), 'leather', k.root, [0, 1.5, 0.09], [0, 0, 0.5], flat);
      }
      // the unit's paint: a commander's head and shoulders in its colour, a security droid's dark, a salvaged arm unpainted
      const lead = { skull: 'mark', cap: 'mark' }, dark = { skull: 'black', jaw: 'metal', cap: 'black', packlid: 'black' }, bare = { upper: 'metal', fore: 'metal', cap: 'metal' }, painted = { cap: 'mark', keel: 'mark', jaw: 'mark' };
      const paint = [{}, lead, bare, dark, painted][k.dv || 0];
      dress(k, 'b1', ['base', 'head', 'armR', ...(k.dv === 2 ? [] : ['armL'])], (key, P) => paint[P.name.replace(/[LR]$/, '')], B);
      return;
    }
    for (const s of [-1, 1]){
      const L = legBones(k, 0.13 * s);
      if (!k.soft) k.add(limb(0.48, [[-0.03,0.09,0.09],[1,0.07,0.07]], chamfer(0.35)), 'armor', L.thigh);   // (soft: a strut out of the pelvis and through the knee, enemies/softbody.js softDroid)
      k.add(block(0.1, 0.07, 0.1, 0.4), 'metal', L.shin);
      k.add(limb(0.38, [[0,0.075,0.08],[0.7,0.09,0.1],[1,0.06,0.07]], KEEL), 'armor', L.shin);
      k.add(plate([[-0.06,0.03],[-0.06,-0.06],[0.17,-0.06],[0.19,-0.03],[0.04,0.03]], 0.09, 0.008), 'armor2', L.foot, [0, -0.03, 0], [0, -PI/2, 0]);
    }
    k.add(loft([{ y:0.86, w:0.32, d:0.18 }, { y:1.0, w:0.34, d:0.2 }], chamfer(0.4)), 'armor2');
    k = upper(k);
    if (k.rig) k.rig.droid = true;
    if (!k.soft) k.add(loft([{ y:1.0, w:0.06, d:0.06 }, { y:1.32, w:0.06, d:0.06 }], ngon(6)), 'metal');   // spine (soft: a ribbed conduit that flexes at the waist)
    k.add(loft([{ y:1.28, w:0.36, d:0.2 }, { y:1.5, w:0.44, d:0.28 }, { y:1.72, w:0.42, d:0.26 }, { y:1.8, w:0.3, d:0.2 }], SOFT_BODY), 'armor');
    k.add(block(0.32, 0.4, 0.18, 0.3), 'armor2', k.root, [0, 1.52, -0.2]);   // backpack
    k.add(loft([{ y:1.78, w:0.05, d:0.05 }, { y:2.02, w:0.045, d:0.045 }], ngon(6)), 'metal', k.root, [0, 0, 0.03], [0.18, 0, 0]);   // neck
    const armed = t.ranged || bladed(t);
    if (t.ranged) rifle(k, t, 0.9, false); else if (armed){ sideArm(k, 0.9, -1, [-0.12, 0, 0.0]); weaponArm(k, t, 0.9); }
    else for (const s of [-1, 1]){
      const sh = k.group(k.root, [0.25*s, 1.72, 0], [-0.15, 0, 0.14*s]);
      const arm = k.dv === 2 && s < 0 ? 'metal' : 'armor';   // a salvaged arm off another droid, unpainted
      k.add(block(0.11, 0.1, 0.11, 0.4), k.dv === 1 || k.dv === 4 ? 'mark' : k.dv === 3 ? 'black' : 'armor2', sh);   // (a commander's and a painted unit's shoulders in its paint, security's dark)
      k.add(limb(0.38, [[0,0.06,0.06],[1,0.05,0.05]], chamfer(0.35)), arm, sh);
      if (k.dv === 2 && s < 0){ k.add(block(0.07, 0.06, 0.07, 0.3), 'black', sh, [0, -0.4, 0], [0,0,0], { outline: false }); continue; }   // shot off at the elbow: a burnt stump
      k.add(limb(0.34, [[0,0.055,0.055],[1,0.045,0.045]], chamfer(0.35)), arm, sh, [0, -0.38, 0]);
      k.add(block(0.08, 0.1, 0.06, 0.3), 'metal', sh, [0, -0.76, 0.02]);
    }
    // the long droid head: snout forward, skull back, two small eyes
    const h = k.bone('head', k.root, [0, 2.05, 0.06], [0.25, 0, 0], NECK);
    // the head in the unit's paint: a commander's in its colour, a security droid's dark
    const hk = k.dv === 1 ? 'mark' : k.dv === 3 ? 'black' : 'armor';
    k.add(loft([{ y:-0.08, w:0.14, d:0.16 }, { y:0.05, w:0.16, d:0.18 }, { y:0.12, w:0.1, d:0.12 }], chamfer(0.35)), hk, h, [0, 0, -0.02]);
    k.add(loft([{ y:0, w:0.12, d:0.1 }, { y:0.3, w:0.07, d:0.06 }], chamfer(0.35)), k.dv === 1 ? 'armor' : hk, h, [0, -0.02, 0.03], [PI/2 - 0.2, 0, 0]);
    if (k.dv === 1){
      // a commander's kit: a long antenna off the skull, paint on the head and a band across the chest
      k.add(loft([{ y:0, w:0.016, d:0.016 }, { y:0.34, w:0.01, d:0.01 }], ngon(6)), 'metal', h, [-0.05, 0.08, -0.06], [-0.35, 0, 0.12], { outline: false });
      k.add(block(0.04, 0.02, 0.2, 0.3), 'mark', h, [0, 0.115, 0.0], [0,0,0], { outline: false });
      k.add(block(0.3, 0.05, 0.02, 0.3), 'mark', k.root, [0, 1.73, 0.135], [0,0,0], { outline: false });
    } else if (k.dv === 2) k.add(block(0.12, 0.02, 0.02, 0.3), 'black', h, [0.03, 0.06, 0.09], [0, 0, 0.5], { outline: false });   // a scorch across the head
    else if (k.dv === 3){
      // a security droid: a dark visor plate across the snout and an armoured collar
      k.add(block(0.15, 0.06, 0.12, 0.3), 'metal', h, [0, 0.03, 0.08]);
      k.add(loft([{ y:1.74, w:0.4, d:0.3 }, { y:1.86, w:0.26, d:0.22 }], SOFT_COLLAR), 'black', k.root);
    } else if (k.dv === 4){
      // unit paint: bands round the chest and the head
      k.add(loft([{ y:1.42, w:0.45, d:0.29 }, { y:1.58, w:0.45, d:0.29 }], SOFT_BODY), 'mark', k.root, [0,0,0], [0,0,0], { outline: false });
      k.add(loft([{ y:0.88, w:0.35, d:0.21 }, { y:0.96, w:0.35, d:0.21 }], SOFT_BODY), 'mark', k.root, [0,0,0], [0,0,0], { outline: false });   // and the hips
      k.add(block(0.17, 0.04, 0.19, 0.3), 'mark', h, [0, 0.06, -0.02], [0,0,0], { outline: false });
    }
    const eyes = k.live(new THREE.Group(), h, 'eye');
    for (const s of [-1, 1]){
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: t.eye, toneMapped: false }));
      m.position.set(0.055*s, 0.03, 0.07); eyes.add(m);
    }
    if (armed) return;
    // the charge: a glowing core in a ribbed cage, strapped across the chest
    k.glow(new THREE.SphereGeometry(0.17, 12, 10), t.eye, k.root, [0, 1.5, 0.2], [0,0,0], { unique: true, tag: 'bombCore' });
    for (const a of [0, PI/2]) k.add(new THREE.TorusGeometry(0.19, 0.022, 5, 12), 'metal', k.root, [0, 1.5, 0.2], [0, a, 0], { outline: false });
    k.add(block(0.5, 0.05, 0.06, 0.3), 'leather', k.root, [0, 1.5, 0.12], [0, 0, 0.5], { outline: false });
  },
  // IMPERIAL OFFICER — a grey tunic, belt and rank plaque, a peaked cap, one hand behind its back and a sidearm in the
  // other (officer). No armour: the one you can drop fast.
  officer(k, t){
    if (dressed('officer')){   // the uniform cut in Blender (tools/blender/npc.py uniform)
      const B = k.fem ? { ...WOMAN, hips: 1, head: 1 } : { chest: 1.04 };
      k = outfitBody(k, B);
      const b = B.chest;
      k.add(block(0.13, 0.055, 0.02, 0.3), 'black', k.root, [0.125*b, 1.6, 0.186], [-0.12, 0.3, 0], { outline: false });   // rank plaque
      for (let i = 0; i < 3; i++) k.glow(new THREE.BoxGeometry(0.022, 0.022, 0.01), i ? 0x4a8cff : 0xff3a2a, k.root, [0.09*b + i*0.035, 1.602 - (i % 2)*0.012, 0.207 - i*0.011], [-0.12, 0.3, 0]);
      for (const x of [-0.09, -0.125]) k.add(loft([{ y:0, w:0.022, d:0.022 }, { y:0.07, w:0.022, d:0.022 }], ngon(10)), 'metal', k.root, [x*b, 1.58, 0.19], [-0.12,0,0], { outline: false });   // code cylinders
      const cloak = k.kit === 4;   // (the Choir's: its long hooded robe in the cape's place, both hands free to raise)
      if (!cloak) cape(k, [[-0.23,0],[0.23,0],[0.3,-0.94],[0.18,-1.0],[-0.18,-1.0],[-0.3,-0.94]], [0, 1.8, -0.17], 0.16);   // a short service cape off both shoulders
      sideArm(k, 1, -1, cloak ? [-0.12, 0, 0] : [0.35, 0, 0.0], { bend: cloak ? -0.35 : -1.2 });   // hand tucked at the small of its back
      weaponArm(k, t, 1);
      helmet(k, 'officer', t);
      dress(k, 'officer', ['base'], null, B);
      if (cloak) robes(k, { ...B, head: 0.92 });
      return;
    }
    const w = 0.94 * k.bw;
    legs(k, w, { shin: 'cloth', boot: 'black' }); hips(k, w); k = upper(k); torso(k, w, { box: false, pack: false, plates: false, tunic: true });
    k.add(loft([{ y:0.86, w:0.47*w*(k.fem ? 1.12 : 1), d:0.31 }, { y:1.0, w:0.44*w*(k.fem ? 1.12 : 1), d:0.3 }, { y:1.06, w:0.42*w, d:0.29 }], SOFT_BODY), 'armor');   // the tunic's skirts
    k.add(block(0.02, 0.62, 0.02, 0.3), 'armor2', k.root, [0.07, 1.48, 0.15], [0,0,0], { outline: false });   // the closure, off-centre
    k.add(loft([{ y:1.03, w:0.42*w, d:0.29 }, { y:1.1, w:0.42*w, d:0.29 }], SOFT_BODY), 'black');   // belt
    k.add(block(0.05, 0.04, 0.03, 0.3), 'metal', k.root, [0, 1.065, 0.15], [0,0,0], { outline: false });
    k.add(block(0.13, 0.055, 0.02, 0.3), 'black', k.root, [0.15*w, 1.66, 0.148], [0,0,0], { outline: false });   // rank plaque
    for (let i = 0; i < 3; i++) k.glow(new THREE.BoxGeometry(0.022, 0.022, 0.01), i ? 0x4a8cff : 0xff3a2a, k.root, [0.11*w + i*0.035, 1.66 - (i % 2)*0.012, 0.16]);
    for (const x of [-0.12, -0.16]) k.add(loft([{ y:0, w:0.025, d:0.025 }, { y:0.07, w:0.025, d:0.025 }], ngon(6)), 'metal', k.root, [x*w, 1.64, 0.145], [0,0,0], { outline: false });   // code cylinders
    k.add(loft([{ y:1.86, w:0.27, d:0.22 }, { y:1.95, w:0.22, d:0.18 }], SOFT_COLLAR), 'armor2');   // the high collar
    cape(k, [[-0.27,0],[0.27,0],[0.31,-0.98],[0.18,-1.04],[-0.18,-1.04],[-0.31,-0.98]], [0, 1.84, -0.19], 0.16);   // a short service cape off both shoulders
    sideArm(k, w, -1, [0.35, 0, 0.0], { bend: -1.2 });   // hand tucked at the small of its back
    weaponArm(k, t, w);
    helmet(k, 'officer', t);
  },
  // GRENADIER — a field trooper in khaki plates, a bandolier of detonators across the chest and one in hand (grenadier)
  grenadier(k, t){
    if (imperial(k, t, { helm: 'storm', paint: { bell: 'armor2', belt: 'leather' }, build: { chest: 1.03 }, arm: (k, b) => {
      strap(k, 'leather', [0.2 * b, 1.8, 0.09], [-0.17 * b, 1.2, 0.15], 0.075, 0.02);   // the bandolier, its detonators down it
      for (let i = 0; i < 4; i++){
        const u = 0.16 + i * 0.22, x = (0.2 - 0.37 * u) * b, y = 1.8 - 0.6 * u, z = 0.215 - 0.13 * (u - 0.45) ** 2;
        k.add(new THREE.SphereGeometry(0.046, 12, 9), 'metal', k.root, [x, y, z]);
        k.glow(new THREE.BoxGeometry(0.026, 0.011, 0.01), t.eye, k.root, [x, y, z + 0.044]);
      }
      for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.07, 12, 9), 'metal', k.root, [0.11*s, 1.3, -0.23]);   // spares on the pack
      sideArm(k, 1, -1, [-0.2, 0, 0.05]); weaponArm(k, t, 1);
    } })) return;
    const w = 1.04 * k.bw;
    legs(k, w); hips(k, w, { holster: true }); k = upper(k); torso(k, w); pauldrons(k, w, 'armor2', 0.95); armourKit(k, w, k.kit);
    k.add(plate([[-0.05,0.3],[0.05,0.3],[0.05,-0.3],[-0.05,-0.3]], 0.02, 0.006), 'leather', k.root, [0, 1.56, 0.19], [0, 0, 0.62], { outline: false });   // bandolier
    for (let i = 0; i < 4; i++){
      const a = -0.25 + i * 0.17;
      k.add(new THREE.SphereGeometry(0.055, 8, 6), 'metal', k.root, [-0.14 + i*0.1, 1.38 + i*0.12, 0.215 + 0.01*a]);
      k.glow(new THREE.BoxGeometry(0.03, 0.012, 0.01), t.eye, k.root, [-0.14 + i*0.1, 1.38 + i*0.12, 0.27]);
    }
    for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.08, 8, 6), 'metal', k.root, [0.13*s, 1.32, -0.33]);   // spares on the pack
    sideArm(k, w, -1, [-0.2, 0, 0.1]);
    weaponArm(k, t, w);
    helmet(k, 'storm', t);
  },
  // PURGE LANCER — a lean purge trooper in a short cape, an electro-pike carried point-forward, a finned crest (lancer)
  lancer(k, t){
    if (imperial(k, t, { helm: 'purge', paint: PURGE_PAINT, build: { chest: 0.96, arm: 0.96 }, crown: (k, h) => { if (k.kit !== 4) for (const s of [-1, 1]) k.add(shard(0.035, 0.2, 0.1), 'armor2', h, [0.05*s, 0.35, -0.03], [-0.4, 0, 0.25*s]); }, arm: (k, b) => {
      cape(k, [[-0.25,0],[0.25,0],[0.31,-0.9],[0,-1.0],[-0.31,-0.9]], [0, 1.8, -0.2], 0.1);
      sideArm(k, 1, -1, [-0.2, 0, 0.03]); weaponArm(k, t, 1);
    } })) return;
    const w = 0.98 * k.bw;
    legs(k, w); hips(k, w); k = upper(k); torso(k, w, { box: false }); pauldrons(k, w, 'armor2', 1.0); armourKit(k, w, k.kit);
    cape(k, [[-0.28,0],[0.28,0],[0.32,-0.9],[0,-1.0],[-0.32,-0.9]], [0, 1.86, -0.22], 0.1);   // short cape
    // the pike is carried one-handed at the hip, point forward (the off hand can't reach a haft that low on the far
    // side), so the free arm swings with the stride
    sideArm(k, w, -1, [-0.2, 0, 0.08]);
    weaponArm(k, t, w);
    const h = helmet(k, 'purge', t);
    for (const s of [-1, 1]) k.add(shard(0.04, 0.22, 0.12), 'armor2', h, [0.07*s, 0.42, -0.02], [-0.4, 0, 0.25*s]);
  },
  // CLONE TROOPER — a squadmate (allies/squad.js): white plates in the unit's colour, a DC-15 held across the chest
  clone(k, t){
    const w = 1;
    if (dressed('clone')){   // the ARC trooper's own Phase II plate (tools/blender/npc.py)
      k = outfitBody(k);
      if (bladed(t)){ sideArm(k, 1, -1, [-0.12, 0, 0.0]); weaponArm(k, t, 1); }   // (a side's swords wear its armour too: data/factions.js)
      else { rifle(k, t, w, false, ['dc15', 'dc15-stock-full']); rifleSling(k, 0.85); }
      outfitHead(k, t, 'clone', 'lensfilm');
      dress(k, 'clone', ['base', ...(k.bare ? [] : ['helmet']), ...[[], ['pauldron'], ['stripes', 'chevrons', ...(k.bare ? [] : ['veteran'])], ['radio']][k.v]]);
      return;
    }
    legs(k, w); hips(k, w, { holster: true }); k = upper(k); torso(k, w); pauldrons(k, w, 'cloth', 0.85);
    k.add(block(0.32, 0.05, 0.03, 0.3), 'cloth', k.root, [0, 1.74, 0.19], [0,0,0], { outline: false });   // the chest stripe
    if (bladed(t)){ sideArm(k, w, -1, [-0.12, 0, 0.05]); weaponArm(k, t, w); } else { rifle(k, t, w, false); rifleSling(k, w); }
    helmet(k, 'clone', t);
  },
  // THE MARSHAL — the ARC trooper's batch-brother and rival, a clone COMMANDER in black-and-gold purge armour
  // (data/allies.js MARSHAL dresses the officer type in it): a broad gold commander's pauldron, gold chevrons, a kama
  // of dark plates trimmed in gold, a holstered sidearm, the DC-15 held across the chest
  marshal(k, t){
    if (dressed('clone')){   // the ARC trooper's plate, in purge black
      kama(k, 0.86);
      k = outfitBody(k);
      rifle(k, t, 1, false, ['dc15', 'dc15-stock-full']); rifleSling(k, 0.85);
      outfitHead(k, t, 'clone', 'lensfilm');
      dress(k, 'clone', ['base', 'helmet', 'pauldron', 'crest', 'finder', 'chevrons', 'stripes']);
      return;
    }
    const w = 1.04;
    legs(k, w, { boot: 'armor2' }); hips(k, w, { holster: true });
    kama(k, w);
    k = upper(k); torso(k, w); pauldrons(k, w, 'armor', 0.9);
    // the commander's pauldron over the left shoulder, in gold, with a dark rim
    k.add(loft(cap(0.36, 0.34), SOFT), 'cloth', k.root, [-0.4*w, 1.83, 0], [0, 0, 0.36]);
    k.add(loft([{ y:-0.1, w:0.375, d:0.355 }, { y:-0.075, w:0.37, d:0.35 }], SOFT), 'armor2', k.root, [-0.4*w, 1.83, 0], [0, 0, 0.36]);
    for (let i = 0; i < 3; i++) k.add(block(0.16, 0.03, 0.03, 0.3), 'cloth', k.root, [0.1*w, 1.73 - i*0.06, 0.19], [0, 0, 0.5], { outline: false });   // rank chevrons
    k.add(block(0.04, 0.42, 0.03, 0.3), 'cloth', k.root, [-0.08*w, 1.55, 0.19], [0,0,0], { outline: false });   // the stripe down the chest
    rifle(k, t, w, false); rifleSling(k, w);
    helmet(k, 'marshal', t);
  },
  /* THE MARSHAL, AS THE TROOPER'S FINAL BOSS (boss/marshal.js): the batch-brother as a commander built for the last
     fight. Helmet off (it hangs at his belt), a scarred clone face; a broader frame than the officers in black-and-gold
     purge plate; a commander's gold pauldron and a half-cape over the left shoulder; a long kama of armoured cloth
     behind; two heavy sidearms (pistolR in the right fist, pistolL in the left); the shock baton across his back
     (batonBack) that he draws in phase III (batonR); and the signal rig, a transmitter on his back with an antenna
     and a lit wrist emitter (signal[]: violet, it builds as he sends the order) */
  commander(k, t){
    if (dressed('clone') && dressed('boss')){   // the ARC trooper's plate on a bigger man, his own rig and cloths over it (tools/blender/boss.py)
      const B = { chest: 1.12, hips: 1.08, deep: 1.1, arm: 1.12, leg: 1.1, head: 1.04 };
      cape(k, [[-0.3,0],[0.3,0],[0.34,-0.6],[0.22,-0.7],[0,-0.66],[-0.22,-0.7],[-0.34,-0.6]], [0, 1.1, -0.22], 0.1, 0.018, 'armor2', { trim: 'gold' });
      k = outfitBody(k, B);
      // the signal rig's lamps: the mast's tip, the pack's bar, and one on the left wrist
      k.glow(new THREE.SphereGeometry(0.022, 8, 6), 0xb06aff, k.root, [0.145*B.chest, 2.33, -0.337*B.deep], [0,0,0], { opacity: 0.2, tag: 'signal[]', unique: true });
      k.glow(new THREE.BoxGeometry(0.13, 0.022, 0.01), 0xb06aff, k.root, [0, 1.535, -0.347*B.deep], [0,0,0], { opacity: 0.2, tag: 'signal[]', unique: true });
      shockBaton(k, t, k.slot('batonBack', k.root, [-0.12, 1.42, -0.42], [0, 0, 0.75]), [0, 0.3, 0], [0, 0, 0]);   // across his back, till he draws it
      weaponArm(k, t, 1);
      const gl = sideArm(k, 1, -1, [-0.35, 0, 0.05], { hand: 'grip', gr: 0.026, bend: -0.15 }), pl = k.slot('pistolL', gl);
      commanderPistol(k, t, pl);
      k.live(new THREE.Object3D(), pl, 'muzzleL').position.set(0, -0.4, 0.03);
      k.glow(new THREE.BoxGeometry(0.03, 0.08, 0.012), 0xb06aff, gl.parent, [0, -0.24, 0.085], [0,0,0], { opacity: 0.2, tag: 'signal[]', unique: true });
      outfitHead(k, t, 'clone', 'lensfilm', 0.3, 'helmet', B.head);
      dress(k, 'clone', ['base', ...(k.bare ? [] : ['helmet', 'crest', 'finder']), 'pauldron', 'chevrons', 'stripes'], (key, P) => P.name === 'backpanel' || (k.bare && P.name === 'stripesfilm') ? false : key === 'cloth' ? 'gold' : null, B);
      dress(k, 'boss', ['rig', 'kama', 'halfcape'], null, B);
      return;
    }
    const w = 1.1;
    legs(k, w, { boot: 'armor2' }); hips(k, w, { holster: true });
    // the kama: long armoured cloth behind, gold at the hem, and plated flaps over the hips
    cape(k, [[-0.3,0],[0.3,0],[0.34,-0.6],[0.22,-0.7],[0,-0.66],[-0.22,-0.7],[-0.34,-0.6]], [0, 1.08, -0.19], 0.1, 0.018, 'armor2', { trim: 'gold' });
    for (const [x, ry] of [[-0.22, -0.5], [0.22, 0.5]]){
      const kg = k.group(k.root, [x*w, 1.06, 0.07], [0.08, ry, 0]);
      k.add(plate([[-0.13,0],[0.13,0],[0.15,-0.42],[-0.15,-0.42]], 0.024, 0.006), 'armor2', kg);
      k.add(plate([[-0.15,-0.38],[0.15,-0.38],[0.15,-0.42],[-0.15,-0.42]], 0.028, 0.004), 'gold', kg, [0, 0, 0.004], [0,0,0], { outline: false });
    }
    k = upper(k); torso(k, w);
    pauldrons(k, w, 'armor', 0.95);
    // the commander's pauldron: a broad gold bell over the left shoulder, a dark rim, and the half-cape under it
    k.add(loft(cap(0.4, 0.38), SOFT), 'gold', k.root, [-(FRAME.shx + 0.01)*w, 1.84, 0], [0, 0, 0.38]);
    k.add(loft([{ y:-0.11, w:0.415, d:0.395 }, { y:-0.085, w:0.41, d:0.39 }], SOFT), 'armor2', k.root, [-(FRAME.shx + 0.01)*w, 1.84, 0], [0, 0, 0.38]);
    k.add(plate([[-0.2,0],[0.16,0],[0.2,-0.5],[0.04,-0.62],[-0.12,-0.56],[-0.22,-0.4]], 0.016, 0.004), 'rag', k.root, [-0.34*w, 1.86, -0.16], [0.18, 0.5, 0.12], { outline: false });
    // rank: gold chevrons, the stripe down the chest, and the scars of the war across the plate
    for (let i = 0; i < 3; i++) k.add(block(0.17, 0.03, 0.03, 0.3), 'gold', k.root, [0.11*w, 1.74 - i*0.065, 0.2], [0, 0, 0.5], { outline: false });
    k.add(block(0.045, 0.44, 0.03, 0.3), 'gold', k.root, [-0.08*w, 1.55, 0.2], [0,0,0], { outline: false });
    k.add(block(0.22, 0.014, 0.01, 0.2), 'black', k.root, [0.12*w, 1.5, 0.205], [0, 0, -0.45], { outline: false });
    k.add(block(0.12, 0.012, 0.01, 0.2), 'black', k.root, [-0.16*w, 1.66, 0.2], [0, 0, 0.6], { outline: false });
    // the signal rig: a transmitter pack, an antenna up off it, the emitter lit violet
    const pack = k.group(k.root, [0.04, 1.52, -0.29]);
    k.add(block(0.32, 0.36, 0.14, 0.3), 'armor2', pack);
    k.add(block(0.24, 0.05, 0.05, 0.3), 'gold', pack, [0, 0.14, -0.08], [0,0,0], { outline: false });
    k.add(loft([{ y:0, w:0.022, d:0.022 }, { y:0.6, w:0.012, d:0.012 }], ngon(6)), 'metal', pack, [0.11, 0.16, -0.02], [-0.12, 0, -0.08]);
    k.glow(new THREE.SphereGeometry(0.03, 6, 5), 0xb06aff, pack, [0.135, 0.78, -0.09], [0,0,0], { opacity: 0.2, tag: 'signal[]', unique: true });
    k.glow(new THREE.BoxGeometry(0.16, 0.03, 0.012), 0xb06aff, pack, [0, -0.06, -0.075], [0,0,0], { opacity: 0.2, tag: 'signal[]', unique: true });
    // the shock baton across his back, till he draws it
    const bb = k.slot('batonBack', k.root, [-0.12, 1.42, -0.38], [0, 0, 0.75]);
    shockBaton(k, t, bb, [0, 0.3, 0], [0, 0, 0]);
    // the right: a sidearm (and the baton he'll draw); the left: the other sidearm, with the signal emitter on its wrist
    weaponArm(k, t, w);
    const gl = sideArm(k, w, -1, [-0.35, 0, 0.05], { hand: 'grip', gr: 0.026, bend: -0.15 });
    const pl = k.slot('pistolL', gl);
    commanderPistol(k, t, pl);
    k.live(new THREE.Object3D(), pl, 'muzzleL').position.set(0, -0.4, 0.03);
    k.glow(new THREE.BoxGeometry(0.03, 0.08, 0.012), 0xb06aff, gl.parent, [0, -0.28, 0.075], [0,0,0], { opacity: 0.2, tag: 'signal[]', unique: true });
    helmet(k, 'marshal', t);
  },
  // MANDALORIAN WARRIOR — a squadmate: beskar in its own colour, a cloth kama, a jetpack, a blaster rifle. A named one you
  // fight (data/named-looks.js) has arms of its own (BESKAR_ARMS), and its own cut (t.cut)
  mandalorian(k, t){
    const w = 1, C = t.cut || {};
    const arms = (gear) => { if (BESKAR_ARMS[t.weapon]) BESKAR_ARMS[t.weapon](k, t, w); else if (t.weapon === 'staff') electrostaff(k, t, w); else if (bladed(t)){ sideArm(k, w, -1, [-0.12, 0, 0]); weaponArm(k, t, w); } else { rifle(k, t, w, false, gear); rifleSling(k, 0.85); } };
    if (dressed('mando')){   // the Mandalorian's own beskar (tools/blender/npc.py)
      if (!t.cut || C.cape) cape(k, [[-0.2,0],[0.2,0],[0.27,-0.5],[0.2,-0.56],[-0.2,-0.56],[-0.27,-0.5]], [0, 1.05, -0.17], 0.09, 0.014);   // the kama
      k = outfitBody(k, C.build);
      arms(['carbine']);
      jetpack(k, t.weapon === 'warspear');
      const h = outfitHead(k, t, 'mando', 'glass', 0.025, 'helmet', C.build ? C.build.head : 1);
      if (C.crest) beskarCrest(k, h, C.build ? C.build.head : 1);
      dress(k, 'mando', ['base', 'helmet'], (key, P) => (C.bells === false && /^bell(rim)?[LR]/.test(P.name)) || (C.stalk === false && /^stalk/.test(P.name)) ? false : C.odd && P.name === 'bellL' ? 'armor2' : null, C.build);
      if (C.cape === 'half' && dressed('boss')) dress(k, 'boss', ['halfcape'], () => 'cloth', C.build);
      return;
    }
    legs(k, w, { boot: 'leather' }); hips(k, w, { holster: true }); k = upper(k); torso(k, w, { pack: false }); pauldrons(k, w, 'armor', 0.9);
    k.add(plate([[-0.26,0],[0.26,0],[0.3,-0.55],[-0.3,-0.55]], 0.014, 0.004), 'cloth', k.root, [0, 1.08, -0.19], [0.08, 0, 0], { outline: false });   // kama
    const pack = k.group(k.root, [0, 1.52, -0.28]);
    k.add(block(0.34, 0.44, 0.16, 0.3), 'armor2', pack);
    for (const s of [-1, 1]) k.add(loft([{ y:-0.2, w:0.12, d:0.12 }, { y:0.18, w:0.12, d:0.12 }, { y:0.24, w:0.06, d:0.06 }], ngon(8, PI/8)), 'metal', pack, [0.15*s, 0.02, -0.04]);
    arms();
    helmet(k, 'mandalorian', t);
  },
  /* THE IRON MAGISTRATE — the Mandalorian's final boss (boss/magistrate.js). A beskar
     warlord: a broad frame in dark, battle-scarred plate trimmed in gold, a cuirass with a gold sigil, stacked
     pauldrons, a jetpack with rocket pods, a flame projector on the left vambrace, a round beskar shield on that arm
     (u.shield: he casts it aside after phase I), a war-spear in the right, and a war-skirt behind hung with the sigils
     of the clans he has broken. The cracks (u.cracks) are dark until his armour splits in phase III */
  magistrate(k, t){
    const w = 1.22, D = dressed('mando') && dressed('boss'), B = { chest: 1.2, hips: 1.14, deep: 1.14, arm: 1.16, leg: 1.16, head: 1.1 };   // (D: a Mandalorian's beskar on a giant, his own cuirass, pauldrons and crown over it: tools/blender/boss.py)
    if (!D){ legs(k, w, { boot: 'armor2' }); hips(k, w, { holster: true }); }
    // the war-skirt: a long ragged cloth behind, from the belt, hung with the trophies
    const ws = cape(k, [[-0.32,0],[0.32,0],[0.38,-0.62],[0.3,-0.86],[0.18,-0.72],[0.06,-0.94],[-0.08,-0.76],[-0.2,-0.92],[-0.36,-0.7]], [0, 1.08, -0.2], 0.12, 0.016, 'rag');
    const SIGIL = [   // the clans' marks, beaten out of their own beskar: a mythosaur's skull, a crescent, a star, a fang
      [[-0.05,0.04],[0.05,0.04],[0.06,-0.02],[0.02,-0.07],[-0.02,-0.07],[-0.06,-0.02]],
      [[-0.06,0.02],[0,0.06],[0.06,0.02],[0.03,0.0],[0,0.02],[-0.03,0.0]],
      [[0,0.06],[0.018,0.018],[0.06,0.0],[0.018,-0.018],[0,-0.06],[-0.018,-0.018],[-0.06,0.0],[-0.018,0.018]],
      [[-0.03,0.05],[0.03,0.05],[0.02,-0.02],[0,-0.07],[-0.02,-0.02]],
    ];
    const HALF = [[0.030,0.062],[0.044,0.036],[0.078,0.050],[0.098,0.018],[0.092,-0.040],[0.076,0.004],[0.050,0.006],[0.034,-0.016],[0.028,-0.060],[0.012,-0.082]];
    const SKULL = [...HALF, ...HALF.map(([x, y]) => [-x, y]).reverse()];   // (the horned skull of his cuirass, tools/blender/boss.py)
    const SKEY = ['metal', 'gold', 'armor', 'shield', 'mark'];
    for (let i = 0; i < 9; i++){
      const x = ((i % 3) - 1) * 0.2 + (i % 2 ? 0.04 : -0.03), b = ws.pin(x, -0.94 / CAPE_BANDS * (((i / 3) | 0) + 0.45));
      k.add(plate(SIGIL[i % SIGIL.length], 0.012, 0.003), SKEY[i % SKEY.length], b, [0, 0, -0.012], [0, PI, (i % 4 - 1.5) * 0.25], { outline: false });
    }
    // tassets: armoured plates over the thighs, gold at the hem
    if (!D) for (const s of [-1, 1]){
      const tg = k.group(k.root, [0.2*w*s, 1.0, 0.08], [0.1, 0.3*s, 0.1*s]);
      k.add(plate([[-0.13,0],[0.13,0],[0.15,-0.32],[-0.15,-0.32]], 0.03, 0.008), 'armor', tg);
      k.add(plate([[-0.15,-0.29],[0.15,-0.29],[0.15,-0.32],[-0.15,-0.32]], 0.034, 0.004), 'gold', tg, [0, 0, 0.004], [0,0,0], { outline: false });
    }
    if (D) k = outfitBody(k, B); else { k = upper(k); torso(k, w, { pack: false, box: false });
    // the cuirass over the chest plate: deeper, squarer, a gold band at its rim and the warlord's sigil on it
    k.add(loft([{ y:1.34, w:0.46*w, d:0.31 }, { y:1.5, w:0.64*w, d:0.4, z:0.012 }, { y:1.7, w:0.68*w, d:0.4, z:0.01 }, { y:1.82, w:0.52*w, d:0.33 }], SOFT_BODY), 'armor');
    k.add(loft([{ y:1.32, w:0.47*w, d:0.315 }, { y:1.37, w:0.48*w, d:0.32 }], SOFT_BODY), 'gold', k.root, [0,0,0], [0,0,0], { outline: false });
    k.add(plate([[-0.09,0.08],[0.09,0.08],[0.12,0.0],[0.05,-0.04],[0.02,-0.16],[-0.02,-0.16],[-0.05,-0.04],[-0.12,0.0]], 0.02, 0.006), 'gold', k.root, [0, 1.64, 0.213], [-0.06, 0, 0]);
    // battle scars: gouges across the plate (black), and the seams the cracks will burn through in phase III
    k.add(block(0.2, 0.014, 0.01, 0.2), 'black', k.root, [-0.14*w, 1.52, 0.205], [0, 0, 0.5], { outline: false });
    k.add(block(0.14, 0.012, 0.01, 0.2), 'black', k.root, [0.18*w, 1.74, 0.19], [0, 0, -0.7], { outline: false });
    }
    const CRACK = D ? [[[0.07, 1.6, 0.283], 0.2, 0.4], [[-0.1, 1.48, 0.276], 0.18, -0.9], [[0.13, 1.44, 0.262], 0.16, 1.2], [[0.05, 1.38, 0.256], 0.1, -0.3]]
      : [[[0.02, 1.62, 0.215], 0.22, 0.4], [[-0.1, 1.48, 0.21], 0.18, -0.9], [[0.13, 1.44, 0.205], 0.16, 1.2], [[0.04, 1.36, 0.2], 0.12, -0.3]];
    for (const [p, l, a] of CRACK) k.glow(new THREE.BoxGeometry(0.018, l, 0.012), 0xff6a1a, k.root, p, [0, 0, a], { opacity: 0, tag: 'cracks[]', unique: true });
    if (!D){
    // the high collar, and the stacked pauldrons: a broad bell, a second lame over it, gold rims
    k.add(loft([{ y:1.8, w:0.66*w, d:0.44 }, { y:1.96, w:0.52, d:0.42 }, { y:2.02, w:0.42, d:0.36 }], SOFT_COLLAR), 'armor2');
    pauldrons(k, w, 'armor', 1.4);
    for (const s of [-1, 1]){
      k.add(loft(cap(0.3*w, 0.3), SOFT), 'armor2', k.root, [0.43*w*s, 1.71, 0], [0, 0, -0.42*s]);
      k.add(loft([{ y:-0.1, w:0.355*w, d:0.355 }, { y:-0.078, w:0.35*w, d:0.35 }], SOFT), 'gold', k.root, [0.4*w*s, 1.8, 0], [0, 0, -0.32*s], { outline: false });
    }
    }
    for (const s of [-1, 1]){
      k.glow(new THREE.BoxGeometry(0.016, 0.16, 0.012), 0xff6a1a, k.root, D ? [0.38*s, 1.84, 0.19] : [0.44*w*s, 1.88, 0.12], [0.3, 0, 0.6*s], { opacity: 0, tag: 'cracks[]', unique: true });
    }
    // the jetpack: a broad pack, a rocket pod on each shoulder of it, two nozzles and the live thruster flames
    const pack = k.group(k.root, [0, 1.5, D ? -0.35 : -0.32]), big = k.group(pack);
    big.scale.set(1.3, 1.3, 1.3);
    const heavy = D && gearIn(k, 'jetpack-standard', big, [0, 0.02, 0], PACK);   // (a Mandalorian's pack, a size up)
    if (!heavy){
    k.add(block(0.46, 0.56, 0.2, 0.3), 'armor2', pack);
    k.add(block(0.3, 0.42, 0.06, 0.3), 'armor', pack, [0, 0.02, -0.12]);
    k.add(block(0.32, 0.04, 0.07, 0.3), 'gold', pack, [0, 0.24, -0.13], [0,0,0], { outline: false });
    }
    for (const s of [-1, 1]){
      if (!heavy) k.add(loft([{ y:-0.24, w:0.16, d:0.16 }, { y:0.22, w:0.16, d:0.16 }, { y:0.3, w:0.08, d:0.08 }], ngon(8, PI/8)), 'armor', pack, [0.2*s, 0.0, -0.04]);
      if (!heavy) k.add(loft([{ y:-0.08, w:0.09, d:0.09 }, { y:0.07, w:0.15, d:0.15 }], ngon(8, PI/8)), 'metal', pack, [0.15*s, -0.36, -0.06], [PI, 0, 0]);
      k.glow(new THREE.CylinderGeometry(0.06, 0.1, 0.24, 7), 0xffa23a, pack, [0.15*s, -0.55, -0.06], [0,0,0], { opacity: 0.0, unique: true, tag: 'thrusters[]' });
      // a rocket pod: a box of four tubes riding the top of the pack, tipped up and out
      const pod = k.group(pack, [0.24*s, 0.38, 0.02], [-0.25, 0, 0.15*s]);
      k.add(block(0.16, 0.12, 0.26, 0.3), 'armor2', pod);
      if (heavy){   // (its arm down to the pack, and a gold band)
        k.add(loft([{ y:-0.3, w:0.05, d:0.06 }, { y:-0.04, w:0.06, d:0.08 }], ngon(8, PI/8)), 'metal', pod, [-0.05*s, 0, -0.03], [0, 0, -0.25*s]);
        k.add(block(0.168, 0.128, 0.03, 0.3), 'gold', pod, [0, 0, 0.07], [0,0,0], { outline: false });
      }
      for (const [x, y] of [[-0.035, 0.028], [0.035, 0.028], [-0.035, -0.028], [0.035, -0.028]]) k.add(loft([{ y:0, w:0.04, d:0.04 }, { y:0.03, w:0.04, d:0.04 }], ngon(8, PI/8)), 'black', pod, [x, y, 0.13], [PI/2, 0, 0], { outline: false });
      k.live(new THREE.Object3D(), pod, 'pods[]').position.set(0, 0, 0.16);
    }
    weaponArm(k, t, D ? 1 : w);
    // the round beskar shield on the left arm: a dished boss, a gold rim, the warlord's sigil, the handle behind
    const sh = k.slot('shield', k.root, [-0.5*w, 1.36, 0.42], [0, -0.35, 0]);
    k.add(loft([{ y:-0.1, w:0.06, d:0.06 }, { y:0.1, w:0.06, d:0.06 }], ngon(8, PI/8)), 'black', sh, [0.02, 0.02, -0.1], [0, 0, PI/2], { outline: false });
    const arm = holdArm(k, D ? 1 : w, -1, sh, [0.02, 0.02, -0.1], [1, 0, 0], { rx: 0.024, slot: 'offArm', twist: 0.2 });
    k.add(loft([{ y:-0.04, w:0.86, d:0.86 }, { y:0.005, w:0.85, d:0.85 }, { y:0.035, w:0.72, d:0.72 }, { y:0.062, w:0.52, d:0.52 }, { y:0.078, w:0.3, d:0.3 }], ngon(28)), 'shield', sh, [0, 0, -0.02], [PI/2, 0, 0]);
    k.add(loft([{ y:-0.045, w:0.88, d:0.88 }, { y:-0.02, w:0.88, d:0.88 }], ngon(28)), 'gold', sh, [0, 0, -0.02], [PI/2, 0, 0], { outline: false });
    k.add(plate(scalePts(D ? SKULL : SIGIL[0], 2.4), 0.02, 0.006), 'gold', sh, [0, 0.02, 0.085], [0,0,0], { outline: false });
    k.add(block(0.5, 0.016, 0.01, 0.2), 'black', sh, [0.05, -0.16, 0.06], [0, 0, 0.35], { outline: false });   // a gouge across it
    // the flame projector under the left vambrace (flameTip: where the fire comes from)
    k.add(loft([{ y:-0.1, w:0.05, d:0.05 }, { y:0.08, w:0.06, d:0.06 }], ngon(8, PI/8)), 'gun', arm, [0.07, -0.22, 0.04]);
    k.glow(new THREE.SphereGeometry(0.025, 6, 5), 0xff8a2a, arm, [0.07, -0.33, 0.04], [0,0,0], { opacity: 0.7 });
    k.live(new THREE.Object3D(), arm, 'flameTip').position.set(0.07, -0.36, 0.04);
    if (D){
      outfitHead(k, t, 'mando', 'glass', 0.32, 'helmet', B.head);
      dress(k, 'mando', ['base', 'helmet'], (key, P) => /^(pec|back$|lip|heart|spine|bell|panel|keel)/.test(P.name) ? false : key === 'boot' ? 'armor2' : key === 'cloth' ? 'gold' : null, B);
      dress(k, 'boss', ['warlord'], null, B);
      return;
    }
    helmet(k, 'magistrate', t, 1.98);
  },
  // SCOUT SNIPER — scout helm, camo poncho, a long DLT-19x (sniper)
  scout(k, t){
    if (imperial(k, t, { helm: 'scout', paint: { thigh: 'cloth', bicep: 'cloth' }, build: { chest: 0.96, arm: 0.96 }, arm: (k, b) => {
      k.add(loft([{ y:1.34, w:0.7*b, d:0.5 }, { y:1.62, w:0.66*b, d:0.44 }, { y:1.8, w:0.5*b, d:0.34 }, { y:1.9, w:0.23, d:0.2 }], SOFT_COLLAR), 'cloth');   // poncho
      rifle(k, t, 1, true);
    } })) return;
    const w = 0.95 * k.bw;
    legs(k, w); hips(k, w, { holster: true }); k = upper(k); torso(k, w); armourKit(k, w, k.kit);
    k.add(loft([{ y:1.3, w:0.78*k.bw, d:0.52 }, { y:1.62, w:0.7, d:0.46 }, { y:1.84, w:0.48, d:0.34 }, { y:1.94, w:0.24, d:0.2 }], SOFT_COLLAR), 'cloth');   // poncho
    rifle(k, t, w, true);
    helmet(k, 'scout', t);
  },
};

/* ARM SWING (enemies/upper.js): how far each free arm (offArm on the left, offArmR the right) swings with the stride.
   Arms that hold something stay put: both hands on a rifle or a staff, the riot shield, the officer's tucked hand.
   The staff's hands are re-aimed live onto it (HOLDS below) */
const ARM_SWING = { purge: [1, 0], heavy: [0.7, 0], acolyte: [0.75, 0], grenadier: [0.9, 0], lancer: [0.8, 0], blasters: [0.6, 0], repeater: [0.15, 0] };
/* LIVE HOLDS (enemies/holds.js): arms re-aimed each frame onto a grip that swings on its own: the shoulder slot, its
   elbow and hand bones, the grip marker on what it holds, the arm's twist (as built, mirrored for the side) and how far
   the hand may slide along the grip to reach it */
const HOLDS = {
  magna: [{ slot: 'offArmR', elbow: 'elbowR', hand: 'handR', grip: 'gripR', twist: 0.2, slide: 0.25 }, { slot: 'offArm', elbow: 'elbowL', hand: 'handL', grip: 'gripL', twist: 0.2, slide: 0.25 }],
};

/* ---------------- build ---------------- */

/* o.person: a whole look (data/foe-looks.js: a named escort); o.lookIndex: one from the model's pool; o.variant: force a marking (0 plain,
   1–4: see MARKED); o.face: force a face (detail.js FACES); o.wear: 0 fresh → 1 beaten (default: picked per unit).
   o.seed (a foe's number, the same on both screens in co-op) picks the look, so a bare-headed trooper is bare-headed,
   and the same person, for both players */
const seeded = n => { let x = (n * 2654435761) >>> 0; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; };
/* the surface a Blender outfit's plates are drawn with, the heroes' own (player/model/styles.js DETAIL_KIND): a clone's
   satin plastoid, a Mandalorian's polished beskar. Every other model keeps the kit's pressed plate */
const PLASTOID = ['clone', { r: 0.38, m: 0.45, kind: 5 }];
const BESKAR = ['mando', { r: 0.3, m: 0.85, kind: 4 }];
const IMPERIAL_PLATE = ['imp', { r: 0.42, m: 0.45, kind: 5 }];
const SURFACE = { ...Object.fromEntries(['storm', 'purge', 'heavy', 'jet', 'riot', 'grenadier', 'lancer', 'scout'].map(m => [m, IMPERIAL_PLATE])), clone: PLASTOID, marshal: PLASTOID, commander: PLASTOID, mandalorian: BESKAR, magistrate: BESKAR };
function plateOf(t){
  const S = SURFACE[t.model];
  if (!S || !dressed(S[0])) return {};
  return { armor: { c: t.color, ...S[1] }, armor2: { c: t.color2 ?? shade(t.color, 0.62), ...S[1] }, shield: { c: shade(t.color, 1.15), ...S[1] }, ...(S[0] === 'clone' ? { cloth: { c: t.cloth ?? 0x2f7fd6, r: 0.4, m: 0.45, kind: 5, side: THREE.FrontSide } } : {}) };
}

export function buildEnemyMesh(t, o = {}){
  if (t.beast) return buildBeast(t);   // (four legs and none of what follows: beasts/model.js)
  if (o.look == null && t.look) o = { ...o, look: t.look };   // (a squadmate's def can name its look: allies/squad.js)
  const rnd = o.seed != null ? seeded(o.seed + 1) : Math.random;
  let L = resolveLook(t, o, rnd);
  if (t.bare) L = { ...L, bare: true, face: { ...CLONE_FACE, ...(t.face || {}) } };   // (a named foe that goes helmet off: data/bosses.js MARSHAL)
  const F = L.face || null, fi = L.fi ?? -1;
  /* THE SABER CAST (data/saber-cast.js): a named look (o.look: its id, as data/saber-cast.js castId gives it) or, for
     an acolyte, one of the rank and file's faces (the face index). Every other model wears a look from its pool above */
  const look = t.model === 'acolyte' ? (o.look && lookById(o.look)) || ACOLYTES[(fi < 0 ? 0 : fi) % ACOLYTES.length] : null;
  const carry = L.bare && ((t.bare && typeof t.bare === 'string' && t.bare) || (FOE_LOOKS[t.model] && FOE_LOOKS[t.model].carry) || BARE[t.model]);
  const id = (t.weapon === 'none' ? 'empty:' : '') + (t.unslung ? 'unslung:' : '') + (look ? 'saber:' + (o.look && lookById(o.look) ? o.look : 'acolyte' + fi) + ':' + t.color.toString(16) + ':' + t.eye.toString(16)
    : t.model + heldKey(t) + ':' + t.color.toString(16) + ':' + t.eye.toString(16) + (t.cloth != null ? ':' + t.cloth.toString(16) : '') + (t.door ? ':door' + Number(t.door) : '') + (t.bare && t.face ? ':' + JSON.stringify(t.face) : '') + lookKey(L));   // (empty: a prisoner's hands, game/bounty-quarry.js)
  const pal = look ? lookPalette(look) : null;
  if (pal && !(o.look && lookById(o.look))){   // the rank and file keep their type's colours (deeper: black robes, not grey plate), unless their face's look names its own
    const own = look.colors || {};
    if (own.tunic == null) pal.armor = { ...pal.armor, c: shade(t.color, 0.6) };
    if (own.cloak == null) pal.cloth = t.cloth ?? pal.cloth;
  }
  const real = wearsRealCape(t.model, o.look);   // a boss's cape is real cloth (enemies/realcape.js)
  const baked = bakeDesign(id, k => {
    k.unslung = !!t.unslung;
    k.realCape = real;
    k.soft = true; k.rig = newRig({ ...LEG_E, waist: WAIST });   // one continuous body under the plates (enemies/softbody.js)
    k.v = L.v || 0; k.dv = L.dv || 0; k.face = F; k.badge = IMPERIAL.has(t.model); k.look = look;
    k.fem = !!L.fem; k.bw = L.fem ? 0.86 : 1; k.hv = L.hv || 0; k.kit = L.kit || 0; k.hat = L.hat || null; k.cap = L.cap;
    if (carry){
      // the helmet it took off, hung on its belt: the same helmet design without its lit lenses
      k.bare = true;
      k.bareHelmet = g => HELMETS[carry]({ ...k, root: g, glow: () => new THREE.Object3D(), live: o => o }, g, t);
    }
    MODELS[t.model](k, t);
    softBody(k);
  }, {
    armor: t.color, armor2: shade(t.color, 0.62), shield: shade(t.color, 1.15), ...plateOf(t), ...(SURFACE[t.model] === PLASTOID && dressed('clone') ? {} : { cloth: t.cloth ?? 0x3f382e }), mark: markColor(t.color),
    kitcloth: kitCloth(t.color), rag: t.rag ?? 0x5a2c22, door: t.door > 1 ? t.door : 0xf4c02c, gold: { c: t.trim ?? 0xc9a040, r: 0.35, m: 0.8 },
    ...(t.suit != null ? { suit: t.suit } : {}),
    ...(F ? { skin: F.skin, hair: F.hair, beard: F.hair, stubble: F.hair } : L.skin != null ? { skin: L.skin } : {}),   // (a helmeted brute's arms are bare)
    ...(pal || {}),
  });
  // the unit's group carries its place, heading and the AI's poses; inside it `vis` takes the gait's bob, sway and
  // lean (enemies/gait.js), so the two never fight over one transform. (A saber wielder's robes and an officer's uniform take no chips or
  // grime: wear below 0, enemies/kit.js) No two of a squad are quite alike: each is a
  // touch taller or shorter (vis only: hitboxes keep the type's size), its armour a shade off and worn its own way
  const vis = instantiate(baked, { seed: Math.random() * 97, wear: o.wear ?? (look || t.model === 'officer' ? -2 : 0.1 + Math.random() * 0.45) }), g = new THREE.Group();
  vis.scale.setScalar((0.96 + Math.random() * 0.08) * (look ? (look.build === 'f' ? 0.95 : 1) * (look.height || 1) : L.fem ? 0.95 : 1));   // (a woman's build stands a touch shorter)
  const tone = 0.93 + Math.random() * 0.1;
  vis.userData.bodyMat.color.multiplyScalar(tone);
  if (vis.userData.plateMat) vis.userData.plateMat.color.multiplyScalar(tone);
  /* YXZ: the heading first, then every lean, tip and fall in the unit's OWN frame. (Three's default XYZ pitches about
     the world's x axis, so a wind-up lean, a hit's rock or a knockdown went sideways on a foe facing east or west.) */
  g.rotation.order = 'YXZ';
  g.add(vis);
  if (baked.sheets) attachCapes(vis.userData, vis, baked.sheets);
  const u = g.userData = vis.userData;
  u.armSwing = ARM_SWING[t.model] || (bladed(t) ? ARM_SWING.purge : null) || ARM_SWING[t.weapon] || null;
  u.held = t.weapon;   // what this model really holds (player/jedi/clash.js foeBlade)
  u.wear = t.wear;   // (what a lightsaber finds on it, when its model doesn't say: enemies/armor.js)
  if (t.model === 'heavy' && dressed('heavy')){ u.frame = u.chest.userData.frame = legFrame(GIANT); vis.scale.multiplyScalar(GIANT.size); }
  u.model = t.model;   // its stance (enemies/upper.js STANCE), its voice (audio/voices.js) and what it's made of (audio/hits.js)
  u.fem = !!L.fem; u.bareHead = !!L.bare;
  u.soft = true;       // one continuous body: the trunk can bend further without opening a seam (enemies/upper.js BEND)
  u.look = look;       // a saber wielder's look (data/saber-cast.js): its blade colour, its side
  if (look && u.bladeGlow) u.bladeGlow.material.color.setHex(lookBlade(look));
  if (u.lids) u.lids.scale.y = LID_OPEN;   // a face's eyes rest open (enemies/upper.js faceLife blinks them)
  u.holds = HOLDS[u.staff ? 'magna' : t.model] || null;
  if (u.offShut) u.offShut.scale.setScalar(1e-4);   // (its free hand starts open: enemies/foestance.js gripOff)
  u.vis = vis;
  if (u.shield) u.shieldMat = u.shield.children[0].material;
  if (u.eye) u.eyeMat = u.eye.material || u.eye.children[0].material;
  u.eyeBase = u.eye ? u.eye.scale.clone() : new THREE.Vector3(1, 1, 1);
  g.scale.setScalar(t.scale);
  if (u.capes) freeCapes(g);
  const figure = (look && look.figure) || t.figure;
  if (figure) wearFigure(g, figure);   // somebody the story shows: drawn as their cutscene figure (game/foe-figure.js)
  return person(g, u.head);
}
