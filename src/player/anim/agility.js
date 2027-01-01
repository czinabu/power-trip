// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Agility animation: flips, dash twirls and slides, jump phases, the Force leap and glide, dives, landings and the
// run's counter-twist, per form (data/agility.js). Presentation only: nothing here moves the hero or changes a
// timer the game reads; it poses `vis` and the rig while movement.js and locomotion.js do the moving.

import { DIM } from '../model/rig.js';
import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { G, player, isGunner, isMando } from '../../state.js';
import { AGILITY, MANDO_AGILITY } from '../../data/agility.js';
import { FORM_OF } from '../../data/poses.js';
import { mocapFlip, flipTurn, flipLegs } from './mocap.js';
import { airLegs } from './air.js';
import { ACROBATICS } from '../../data/acrobatics.js';
import { LEAPS } from '../../data/leaps.js';
import { acroLegs, acroArms, acroBody, acroTrunk, acroBareArms, acroJoin, turnsLeft } from './acro.js';
import { stepStage } from './stages.js';
import { offGripIn } from './saber.js';
import { MOCAP_MOVES } from '../../data/mocap.js';
import { MANDO_MOBILITY } from '../../data/mobility.js';
import { TROOPER, gunLook } from '../../data/trooper.js';
import { mandoAimPoint } from '../mando/weapons.js';

const smooth01 = k => k * k * (3 - 2 * k);
const TAU = Math.PI * 2;
const COM = 1.12;   // centre of mass above the feet in the hero group's space (rig hips × model scale): flips turn here
const _e = new THREE.Euler(), _v = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qe = new THREE.Euler(), _hp = new THREE.Vector3();

/* The helmet turned onto a world point (the reticle's), whatever the body is doing under it: the look it wants in the
   world, taken into the neck's frame (which sits inside the rig's mirrored scale, so y/z flip), held to what a neck
   can turn and eased in. For the lay-outs: the dive, the flight lean. */
export function headToReticle(R, aim, dt, rate = 12, maxA = 1.6){
  const h = R.head, par = h.parent;
  par.updateWorldMatrix(true, false);
  par.getWorldPosition(_hp);
  const dx = aim.x - _hp.x, dy = aim.y - _hp.y - 0.25, dz = aim.z - _hp.z;
  _q1.setFromEuler(_qe.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ'));
  par.getWorldQuaternion(_q2).invert().multiply(_q1);
  _q2.set(_q2.x, -_q2.y, -_q2.z, _q2.w);
  const ang = 2 * Math.acos(Math.min(1, Math.abs(_q2.w)));
  if (ang > maxA) _q2.copy(_q3.identity().slerp(_q2, maxA / ang));
  h.quaternion.slerp(_q2, Math.min(1, dt * rate));
}

export const formNow = () => FORM_OF[G.stance] || 'niman';
export const agilityOf = (form = formNow()) => AGILITY[form] || AGILITY.niman;

/* The style a move uses for the current form: kind = dash | evade | wall | double, dir = side | fwd | back. */
export function flipStyle(kind, dir){
  // (every one a keyed move of the form's own: data/acrobatics.js and data/leaps.js, drawn by anim/acro.js)
  const M = (ACROBATICS[formNow()] || ACROBATICS.niman)[kind] || (LEAPS[formNow()] || LEAPS.niman)[kind];
  return { acro: M.keys ? M : M[dir] || M.fwd };
}

const flipEase = p => p < 0.5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2;   // hangs at take-off and landing, whips through the tuck
const twirlEase = p => 0.5 - 0.5 * Math.cos(Math.PI * p);

/* Start a flip facing the way it travels. A flip turns about the body's own axes, so the body has to face the right
   way for it to go where the hero is going: a front flip faces the travel, a back flip faces away from it, a
   cartwheel or side twist faces across it (fl.side = which side the travel is on: +1 right). The body turns there
   quickly while the flip is still leaving the ground (animation.js), and stays there until it lands, so chaining a
   dash, a flip and a wall kick never leaves a somersault turning sideways to the motion. A flip started while
   another is still turning carries that one's rotation and eases it out instead of snapping square.
   dir: fwd | back | side, or null for a flip that doesn't care (a vault, a slide). */
export function launchFlip(fl, dir){
  const vis = player.vis;
  // a backward somersault faces away from its travel whatever move asked for it (a back layout off a forward leap would
  // otherwise turn the wrong way round, the body rotating backward while it flies forward)
  if (dir === 'fwd' && (fl.somer || 0) < 0) dir = 'back';
  const vx = player.vel.x + player.moveVel.x, vz = player.vel.z + player.moveVel.z;
  if (dir && Math.hypot(vx, vz) > 1.5){
    const t = Math.atan2(vx, vz);
    fl.face = dir === 'back' ? t + Math.PI : dir === 'side' ? t + (fl.side || 1) * Math.PI / 2 : t;
  }
  const old = player.flip;
  if (old && vis && (old.p || 0) < 1){
    const w = a => Math.atan2(Math.sin(a), Math.cos(a));
    fl.from = { x: w(vis.rotation.x), y: w(vis.rotation.y), z: w(vis.rotation.z), px: vis.position.x, py: vis.position.y, pz: vis.position.z };
    if (fl.acro && old.acro){ fl.p0 = acroJoin(old, fl); fl.t = (fl.t || 0) + fl.p0 * fl.dur; fl.left = turnsLeft(old, fl); }
  }
  player.flip = fl;
  return fl;
}

/* How far down into the slide he is: sitting back into it over the first fifth, riding it, then rising out over the last
   third in one smooth curve (no corner where the lean lets go). */
const slideHold = p => { const a = clamp(p / 0.16, 0, 1), b = clamp((p - 0.6) / 0.36, 0, 1); return a * a * (3 - 2 * a) * (1 - b * b * (3 - 2 * b)); };
/* The POP-UP out of the slide: the trailing foot plants under the hips and the chest comes forward over it, so he rises
   straight back onto his feet on the slide's momentum instead of unfolding upright. 0 → 1 → 0 over the last 40%. */
export const slidePop = p => { const a = clamp((p - 0.58) / 0.24, 0, 1), b = clamp((p - 0.84) / 0.16, 0, 1); return a * a * (3 - 2 * a) * (1 - b * b * (3 - 2 * b)); };
// thrown right back as he goes down, then coming up over his hips as the skid spends itself
const slideSettle = p => { const k = clamp((p - 0.14) / 0.44, 0, 1); return 1.12 - 0.34 * k * k * (3 - 2 * k); };
const SLIDE_POP = 0.42;
const POP_DROP = 0.6;     // share of the slide's hip drop the pop-up's squat keeps   // how far forward (rad) the chest comes over the planted foot at the top of the pop-up

/* A flip, twist or spin that ends off a whole turn (one cut short by the ground or an attack) hands what is left of its
   yaw to the body's facing, so the hero comes out of it the way the move left him and turns round from there at his
   own turn rate, instead of the body snapping half a turn in one frame.
   `yaw` is the turn the move itself last posed (not vis.rotation.y, which the idle re-centring may already have eased). */
function settleYaw(vis, yaw){
  const ry = Math.atan2(Math.sin(yaw || 0), Math.cos(yaw || 0));
  if (Math.abs(ry) > 0.02 && !isGunner()){ player.faceYaw += ry; player.group.rotation.y = player.faceYaw; }
  vis.rotation.y = 0;
}
/* End the flip now: the body comes out square (settleYaw keeps its facing). */
export function endFlip(){
  const vis = player.vis;
  if (vis){ settleYaw(vis, player.flip && player.flip.ry); vis.rotation.set(0, 0, 0); vis.position.set(0, 0, 0); }
  player.flip = null;
}
/* how far through its flip `fl` is. A RUSHED flip (rushFlip) runs out its remaining turn over `rush.w` instead. */
const flipP = fl => fl.rush ? clamp(fl.rush.p0 + (1 - fl.rush.p0) * (fl.t - fl.rush.t0) / fl.rush.w, 0, 1) : clamp(fl.t / fl.dur, 0, 1);
/* An air attack (the aerial cut, the jump attack) fired mid-flip: rather than dropping the flip (the body would unwind
   backwards out of it, reading as the flip restarting), the flip carries on and finishes its somersault over the
   attack's wind-up, `w` seconds plus a beat for every bit of turn left. Returns the time it takes, 0 with no flip. */
export function rushFlip(w){
  const fl = player.flip;
  if (!fl || player.grounded) return 0;
  const p0 = fl.p || 0;
  if (p0 >= 0.97){ endFlip(); return 0; }
  const dur = w + 0.14 * (1 - p0);
  fl.rush = { p0, t0: fl.t, w: dur };
  return dur;
}
/* WHOLE-BODY FLIP — advance the flip and pose `vis`, rotating about the centre of mass (not the feet), so a
   somersault reads as a body turning in the air instead of a plank swinging off its heels. */
export function flipBody(dt, vis, fl){
  fl.t += dt;
  const p = flipP(fl);
  if (p >= 1 || fl.free && fl.t > fl.free && player.grounded && (player.wishX || player.wishZ)){ endFlip(); return; }   // (`free`: down, and the rest is only his legs taking it: he walks off out of that when he is told to)
  if (fl.acro){ acroBody(dt, vis, player.rig, fl, p, lowest); return; }
  // the captured flip's turn (anim/mocap.js): a real flip turns slowly off the ground, whips round and eases into the
  // landing; otherwise a symmetric ease
  const cap = mocapFlip(fl);
  const e = cap ? flipTurn(cap, p) : fl.ease === 'twirl' ? twirlEase(p) : flipEase(p);
  const arc = Math.sin(Math.PI * p);
  const s = fl.side || 1;
  // a tilt or bank that gets there early and stays through the middle; a slide drops in fast (a runner sits into it
  // in about a sixth of a second), holds, and rises out at the end
  const hold = fl.legs === 'kneeslide' ? slideHold(p) : Math.sqrt(arc);
  const rx = (fl.somer || 0) * TAU * e + (fl.pitch || 0) * hold * (fl.legs === 'kneeslide' ? slideSettle(p) : 1) + (fl.legs === 'kneeslide' ? SLIDE_POP * slidePop(p) : 0);
  const ry = ((fl.spin || 0) + (fl.twist || 0)) * s * TAU * (fl.twist && !fl.spin ? clamp((e - 0.15) / 0.7, 0, 1) : e);
  const rz = (fl.roll || 0) * s * TAU * e + ((fl.tilt || 0) + (fl.bank || 0)) * s * hold;
  vis.rotation.set(rx, ry, rz);
  fl.ry = ry;
  // turning in place about the hips means moving the feet: rotate the centre of mass back to where it started
  const piv = (fl.somer || fl.roll || fl.legs === 'kneeslide') ? COM : fl.spin ? COM * 0.55 : 0;
  _v.set(0, piv, 0).applyEuler(_e.set(rx, ry, rz));
  vis.position.set(-_v.x, piv - _v.y + (fl.lift || 0) * arc, -_v.z);
  if (fl.from){   // the flip this one cut short, easing out over its first fifth
    const k = 1 - clamp(p / 0.2, 0, 1), o = k * k * (3 - 2 * k), f = fl.from;
    vis.rotation.x += f.x * o; vis.rotation.y += f.y * o; vis.rotation.z += f.z * o;
    vis.position.x += f.px * o; vis.position.y += f.py * o; vis.position.z += f.pz * o;
  }
  fl.p = p; fl.env = arc; fl.hold = hold;
}

/* ---------------- legs ---------------- */
// leg shapes: [L hip, L knee, R hip, R knee, splay]. − hip = thigh forward, + knee = the shin folds back (a bend).
const LEGS = {
  tuck:   [-1.75, 2.2, -1.6, 2.25, 0.08],
  pike:   [-1.55, 0.08, -1.5, 0.08, 0.04],
  layout: [0.12, 0.12, 0.18, 0.2, 0.02],
  split:  [-1.15, 0.25, 0.65, 0.35, 0.3],
  stride: [-0.7, 1.0, 0.4, 0.55, 0.1],
  slide:  [-0.95, 0.9, 0.62, 0.18, 0.28],
  float:  [-0.35, 0.65, -0.12, 0.4, 0.06],
  launch: [0.1, 0.08, 0.42, 0.12, 0.03],   // a Force leap leaving the ground: both legs driven out straight behind the push
  hurdle: [-1.45, 1.35, 0.5, 0.95, 0.04],
  reach:  [-0.42, 0.5, -0.12, 0.28, 0.08],
  straddle: [-1.35, 0.06, -1.35, 0.06, 0.8],   // both legs thrown out wide and straight in front: Shii-Cho's broad leap
  balestra: [0.42, 0.22, -0.95, 0.5, 0.05],    // the fencer's leap: the weapon-side leg reaching ahead, the back leg trailing straight
  pivot:  [-0.95, 1.55, 0.1, 0.22, 0.03],   // a spinning dodge: turned on the ball of one foot, the other knee gathered in
  kneel:  [-1.25, 1.45, 0.25, 2.25, 0.18],   // the R (back) knee goes down: a superhero landing
  kneeslide: [-0.55, 2.4, -0.7, 0.04, 0.6],   // a baseball slide: the right leg straight out along the ground, the left knee dropped out to the side with its shin folded under the lead leg (the splay is that knee's)
};
export function poseLegs(R, dr, shape, w, rate){
  const [lh, lk, rh, rk, sp] = shape;
  R.legL.hip.rotation.x  = dr(R.legL.hip.rotation.x,  lh * w, rate);
  R.legL.knee.rotation.x = dr(R.legL.knee.rotation.x, lk * w, rate);
  R.legR.hip.rotation.x  = dr(R.legR.hip.rotation.x,  rh * w, rate);
  R.legR.knee.rotation.x = dr(R.legR.knee.rotation.x, rk * w, rate);
  R.legL.hip.rotation.z  = dr(R.legL.hip.rotation.z, -sp * w, rate);
  R.legR.hip.rotation.z  = dr(R.legR.hip.rotation.z,  sp * w, rate);
}
const mixLegs = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* The slide's legs: the lead leg shoots out first and the trailing leg folds under a beat behind it, its knee dropping
   out to the side onto the floor. Out of it, the POP-UP: the folded foot plants under the hips in a deep squat and the
   lead leg draws back to step, then both straighten into the run. `shape` is [L hip, L knee, R hip, R knee, trail knee out]. */
const POP_LEGS = [-1.3, 1.95, -0.55, 0.95];   // the pop-up's squat: trail foot planted under, lead leg drawn in
function slideLegs(R, dr, p, w, shape = LEGS.kneeslide){
  const fold = w * smoothK(clamp((p - 0.03) / 0.16, 0, 1));
  const lead = w, pop = slidePop(p);
  const go = smoothK(clamp((p - 0.8) / 0.18, 0, 1));   // the last of it is his first stride: driving off the planted foot, the other knee coming through
  const lh = shape[0] * fold + 0.3 * go, lk = shape[1] * fold + 0.25 * go, rh = shape[2] * lead - 1.0 * go, rk = shape[3] * lead + 0.95 * go;
  R.legL.hip.rotation.x  = dr(R.legL.hip.rotation.x,  lh + (POP_LEGS[0] - lh) * pop, 22);
  R.legL.knee.rotation.x = dr(R.legL.knee.rotation.x, lk + (POP_LEGS[1] - lk) * pop, 22);
  R.legR.hip.rotation.x  = dr(R.legR.hip.rotation.x,  rh + (POP_LEGS[2] - rh) * pop, 22);
  R.legR.knee.rotation.x = dr(R.legR.knee.rotation.x, rk + (POP_LEGS[3] - rk) * pop, 22);
  R.legL.hip.rotation.z  = dr(R.legL.hip.rotation.z, -shape[4] * fold * (1 - pop), 22);   // the trail knee laid out on the floor
  R.legR.hip.rotation.z  = dr(R.legR.hip.rotation.z, 0.06 * lead, 22);
  // the lead foot flexes, toes up, the heel skimming the floor; the trail foot lies on its instep, then plants flat for the
  // pop-up (set after the ankles' own pass: jediAgilityPost)
  player._ankPose = [0.9 * fold * (1 - pop) - 0.2 * pop, -0.7 * lead * (1 - pop)];
}
const smoothK = k => k * k * (3 - 2 * k);
/* Lying back along the skid, the torso turns about its own long axis so the chest faces the side the slide goes by:
   the lead foot points the way he is going, the shoulders square sideways, as sliding into base. */
export const SLIDE_TWIST = 1.15;
function slideTwist(dr, R, hold, twist){ R.torso.rotation.y = dr(R.torso.rotation.y, twist * hold, 18); }

/* ---------------- the wall-run ---------------- */
const WALL_STRIDE = 15;     // rad/s the legs cycle at: a sprint, about four foot-plants over the longest run
const WALL_FOOT = 0.14;     // how far off the face the planted sole sits (m)
/* The wall-run's pose weight and geometry, kept a moment after the run ends so the body eases off the wall (and eases
   onto it) instead of snapping. `wx` is where the wall is across the body: +1 on his left (the free-hand side), -1 on
   his right (the weapon side). null when there's none of it left. */
export function wallState(dt, dr){
  const wr = player.wallRun;
  let W = player._wall;
  if (wr){
    if (!W) W = player._wall = { w: 0, wx: 0, t: 0 };
    const c = Math.cos(player.faceYaw), sn = Math.sin(player.faceYaw);
    W.wx = clamp(-(wr.nx * c - wr.nz * sn), -1, 1);
    W.t = wr.t;
    W.d = wr.d ?? W.d ?? 0.6;   // the run's distance to the face (parkour.js), so the feet can reach it
    W.w = dr(W.w, 1, 13);
  } else if (W){
    W.w = dr(W.w, 0, 9);
    if (W.w < 0.01) W = player._wall = null;
  }
  return W;
}
/* Feet on the wall, one then the other, in a full sprint (Cal's wall-run): each leg drives the knee high through the
   swing, then plants on the face and drives back hard behind the hips. Both feet run on the wall: the body is tipped
   out so far that the legs, hanging under it, already point at the face. */
function wallLegs(dr, R, W){
  const ph = W.t * WALL_STRIDE, side = Math.sign(W.wx) || 1;
  const leg = (off, onWall) => {
    const s = Math.sin(ph + off), c = Math.cos(ph + off);
    return [-0.42 - 0.85 * s, 0.35 + 1.45 * Math.max(0, c) + 0.15 * Math.max(0, -s), (onWall ? 0.1 : -0.06) * side];
  };
  const l = leg(0, side > 0), r = leg(Math.PI, side < 0);   // (legL is the body's left, the wall side when wx > 0)
  const w = W.w;
  R.legL.hip.rotation.x  = dr(R.legL.hip.rotation.x,  l[0] * w, 24);
  R.legL.knee.rotation.x = dr(R.legL.knee.rotation.x, l[1] * w, 24);
  R.legR.hip.rotation.x  = dr(R.legR.hip.rotation.x,  r[0] * w, 24);
  R.legR.knee.rotation.x = dr(R.legR.knee.rotation.x, r[1] * w, 24);
  R.legL.hip.rotation.z  = dr(R.legL.hip.rotation.z, -l[2] * w, 24);
  R.legR.hip.rotation.z  = dr(R.legR.hip.rotation.z, -r[2] * w, 24);
  // the planted sole flat to the face, the swinging foot's toes pointed
  const ank = off => { const c = Math.cos(ph + off); return c > 0 ? 0.35 * c : -0.15; };
  player._ankPose = [ank(0) * w, ank(Math.PI) * w];
}

/* the gunners' share of the wall-run and the ledge hang: the same legs and wall state as the Jedi's, posed here because
   their air legs are the jetpack's. Returns true when it posed them. */
export function gunnerAgilityLegs(dt, dr, R){
  const W = wallState(dt, dr);
  if (player.flip || player.slamming) return false;
  if (W && W.w > 0.02 && !player.hang){ wallLegs(dr, R, W); return true; }
  if (player.hang || (player.ride && player.ride.line)){ poseLegs(R, dr, LEGS.float, 1, 10); return true; }
  return false;
}

/* JEDI LEGS off the ground (and through a flip): returns true when it posed them. */
export function jediAirLegs(dt, dr, R){
  const A = agilityOf();
  const fl = player.flip;
  const W = wallState(dt, dr), St = stepStage(dt, SLAM_LAND_T);
  if (W && W.w > 0.02 && !fl && !player.slamming && !player.hang && !player.airCut && !player.gliding){ wallLegs(dr, R, W); return true; }
  if (fl && fl.acro && (!player.slamming || fl.rush)){ acroLegs(R, fl, flipP(fl)); return true; }
  if (fl && (!player.slamming || fl.rush)){   // (a flip rushed into a jump attack plays out through its wind-up)
    // shape opens at take-off and landing, closes through the middle; a held tuck (Djem So leap) stays closed
    const env = fl.tuckHold ? Math.min(1, Math.sin(Math.PI * flipP(fl)) * 2.2) : fl.legs === 'kneeslide' ? (fl.hold || 0) : Math.pow(fl.env || 0, 0.6);
    // the captured flip's own legs where its shape is the one the style asks for (a tucked back or front flip, a
    // tucked roll, an aerial's split); a pike or layout keeps its authored shape
    const cap = !fl.tuckHold && mocapFlip(fl), legs = fl.legs || 'tuck';
    const capLegs = cap && (cap === MOCAP_MOVES.side ? legs === 'split' || legs === 'tuck' : legs === 'tuck');
    if (capLegs){
      const m = cap === MOCAP_MOVES.front ? MOCAP_MOVES.back : cap;   // (a front tuck folds like a back tuck)
      poseLegs(R, dr, flipLegs(m, flipP(fl)), 1, 22);
    } else if (fl.legs === 'kneeslide') slideLegs(R, dr, flipP(fl), env);
    else if (fl.spin && legs === 'stride'){   // a SPINNING DODGE: he shoves off wide, gathers the knee in to whip round, and opens out again to plant
      const p = flipP(fl), g = smooth(p / 0.35) * (1 - smooth((p - 0.55) / 0.3));
      poseLegs(R, dr, mixLegs(mixLegs(LEGS.reach, LEGS.stride, env), LEGS.pivot, g), 1, 24);
    }
    else poseLegs(R, dr, mixLegs(LEGS.reach, LEGS[legs] || LEGS.tuck, env), 1, 22);
    return true;
  }
  // the jump attack, the aerial cut and the Force leap: the form's own (data/leaps.js, anim/stages.js)
  if (St && !St.light){ acroLegs(R, St, St.p); return true; }
  if (player.grounded) return false;
  if (player.hang){ poseLegs(R, dr, LEGS.float, 1, 10); return true; }   // hanging: legs loose against the face
  if (player.slamming){ poseLegs(R, dr, player.slamWind > 0 ? LEGS.tuck : LEGS[A.slam.legs] || LEGS.tuck, player.slamWind > 0 ? 1 : 0.7, 14); return true; }
  // the AERIAL CUT (jedi/aerial.js): a running stride through the wind-up, then the lead knee drives into the dash
  if (player.airCut && player.airCut.phase !== 'fall' && !player.flip){ poseLegs(R, dr, player.airCut.phase === 'wind' ? LEGS.stride : LEGS.hurdle, 1, 18); return true; }
  if (player.gliding){
    // THE FORCE LEAP: both legs shot straight as the ground goes away, the lead knee driving up through the climb, drawn
    // under him over the top, then the form's own drop, the legs treading the air, and the feet reaching for the floor
    const t = G.gt - (player.leapAt ?? -9), up = smooth((t - 0.1) / 0.24), down = smooth((3.2 - player.vy) / 4.6);
    const near = player.vy < 0 ? smooth((1.9 - (player.group.position.y - (player.groundY || 0))) / 1.3) : 0;
    const glide = LEGS[A.glide.legs] || LEGS.float, tread = Math.sin(G.gt * 2.6) * 0.16 * down * (1 - near);
    const L = mixLegs(mixLegs(mixLegs(LEGS.launch, LEGS.hurdle, up), glide, down * (A.glide.legs === 'tuck' ? 0.8 : 1)), LEGS.reach, near).slice();
    L[0] += tread; L[1] += Math.max(0, -tread); L[2] -= tread; L[3] += Math.max(0, tread);
    poseLegs(R, dr, L, 1, t < 0.12 ? 26 : 13);
    return true;
  }
  // from stone to stone (game/routes/forcepath.js): a bound, the lead knee driving up and the far foot reaching for the
  // next one, on the other leg each time
  if (player.ride && player.ride.kind === 'leap'){
    const L = player.ride, k = clamp((L.u - 0.45) / 0.4, 0, 1), b = mixLegs(LEGS.hurdle, LEGS.reach, k * k * (3 - 2 * k));
    poseLegs(R, dr, L.side > 0 ? b : [b[2], b[3], b[0], b[1], b[4]], 1, 18);
    return true;
  }
  if (player.ride && player.ride.line){ poseLegs(R, dr, LEGS.float, 1, 10); return true; }   // (hung from a rope: game/thane.js)
  poseLegs(R, dr, airLegs(A.jump.tuck), 1, 22);   // a plain jump or fall (anim/air.js)
  return true;
}

/* which agility guard the saber hand(s) take right now (an AIR_GUARDS key), and how quickly */
export function jediAgilityArms(running, held, grip){
  const A = agilityOf();
  // WIND-UP — the blade raised high overhead in both hands before the jump attack comes down; drawn back low and level
  // for the aerial cut's dash
  const St = player._stage;
  if (St) return { over: acroArms(St, St.p, grip === 'reverse', offGripIn(held, grip) === 'reverse', !!(held && held.root && held.root.userData.staff)), rate: St.light ? 1.6 : 60, spring: true };
  if (player.slamWind > 0) return { key: 'windup', rate: 3.2 };
  if (player.airCut && player.airCut.phase !== 'fall') return { key: 'cock', rate: 3.2 };
  if (player.slamLandT > 0) return { key: A.slam.land, rate: 2.4 };
  if (player.slamming) return { key: A.slam.arms, rate: 2.4 };
  if (player.hang) return { key: 'hang', rate: 3 };   // both hands up on the lip
  if (player.flip && player.flip.acro) return { over: acroArms(player.flip, flipP(player.flip), grip === 'reverse', offGripIn(held, grip) === 'reverse', !!(held && held.root && held.root.userData.staff)), rate: 60, spring: true };
  if (player.flip) return { key: player.flip.arms, rate: player.flip.arms === 'slide' ? 5 : 2.2, spring: true };
  if (player._wall && player._wall.w > 0.05) return { key: player._wall.wx > 0 ? 'wallO' : 'wallW', rate: 5, spring: true };
  if (!player.grounded){
    if (player.gliding) return { key: player.vy > 1 ? A.rise.arms : A.glide.arms, rate: 1.2, spring: true };
    return { key: A.jump.arms, rate: 1.6, spring: true };
  }
  if (running) return { key: 'run', rate: 1 };   // (anim/runs.js)
  return null;
}

/* ---------------- after the arms: whole-body touches that must win over the guard's damping ---------------- */
export function jediAgilityPost(dt, dr, vis, R, ctx){
  const A = agilityOf();
  // take-off: an Ataru tap jump turns a full twist through its tuck (a pure visual — no flip state, no physics)
  if (!player.grounded && player._agiGrounded && player.vy > 5 && !player.flip && !player.gliding && !player.slamming && A.jump.spin)
    player._airSpin = { t: 0, dur: 0.56, side: player.moveVel.x * Math.cos(G.yaw) - player.moveVel.z * Math.sin(G.yaw) > 0 ? -1 : 1 };
  player._agiGrounded = player.grounded;
  if (player._airSpin && (player.flip || player.slamming || player.grounded)){   // (cut short: no snap back. A second jump or a kick off a wall takes the turn along and finishes it: anim/acro.js)
    const sp = player._airSpin, all = TAU * A.jump.spin * sp.side, p = clamp(sp.t / sp.dur, 0, 1);
    if (player.flip && player.flip.acro && !player.slamming) (player.flip.left || (player.flip.left = {})).spin = { e: (sp.ry || 0) - all, v: Math.PI / 2 * Math.sin(Math.PI * p) * all / sp.dur, w: 0 };
    else settleYaw(vis, sp.ry);
    player._airSpin = null;
  }
  if (player.flip && (!player.slamming || player.flip.rush)){ flipBody(dt, vis, player.flip); if (player.flip && player.flip.legs !== 'kneeslide') offFloor(R, vis); }
  else if (player._stage) (player._stage.light ? acroTrunk(R, player._stage, player._stage.p) : acroBody(dt, vis, R, player._stage, player._stage.p, lowest));
  else if (player._airSpin){
    const sp = player._airSpin; sp.t += dt;
    const p = clamp(sp.t / sp.dur, 0, 1);
    vis.rotation.y = sp.ry = twirlEase(p) * TAU * A.jump.spin * sp.side;
    if (p >= 1){ settleYaw(vis, sp.ry); player._airSpin = null; }
  } else if (!player.slamming){
    vis.position.x = dr(vis.position.x, 0, 14); vis.position.z = dr(vis.position.z, 0, 14);
  }
  // WALL-RUN: the body set over against the face so the feet land on it (it rolls out from the feet: animation.js), the
  // shoulders counter-swinging the stride
  const W = player._wall;
  if (W && W.w > 0.01 && !player.flip){
    const reach = clamp((W.d || 0.6) - WALL_FOOT, 0, 1.1) * W.w;
    vis.position.x = W.wx * reach;
    R.torso.rotation.y = dr(R.torso.rotation.y, 0.28 * Math.sin(W.t * WALL_STRIDE) * W.w, 20);
  }
  // the slide's and the wall-run's ankles (the ankles' own pass runs before this, and would point the toes)
  if (player._ankPose){ R.legL.ank.rotation.x = dr(R.legL.ank.rotation.x, player._ankPose[0], 18); R.legR.ank.rotation.x = dr(R.legR.ank.rotation.x, player._ankPose[1], 18); player._ankPose = null; }
  if (player.flip && player.flip.legs === 'kneeslide') slideTwist(dr, R, player.flip.hold || 0, SLIDE_TWIST);
  // saber holstered: no guard to carry the arms, so the slide and the wall-run pose them directly
  if (player.holstered){ if (player.flip && player.flip.acro) acroBareArms(R, player.flip, player.flip.p || 0); else bareArms(dr, R); }
  // after a slam: the knee goes down and the blade (or palm) stays planted, then he rises out of it
  slamLanding(dt, dr, R, vis, A.slam.kneel, ctx.inten);
  // a driven slide (Djem So's dash) sinks the hips through the move
  // (the slide's pop-up keeps the hips down in its squat while the feet come under them)
  if (player.flip && player.flip.drop){
    const fl = player.flip, h = fl.hold ?? Math.sqrt(fl.env || 0);
    player._agiDrop = Math.max(player._agiDrop, fl.drop * (fl.legs === 'kneeslide' ? Math.max(h, POP_DROP * slidePop(fl.p || 0)) : h));
  }
}

/* Arms of a bare-handed slide or wall-run. armR is the body's right, so swinging out is +y on it, -y on armL. */
function bareArms(dr, R){
  const W = player._wall, sl = player.flip && player.flip.legs === 'kneeslide';
  const arm = (A, x, y, e) => { A.sh.rotation.x = dr(A.sh.rotation.x, x, 16); A.sh.rotation.y = dr(A.sh.rotation.y, y, 16); A.el.rotation.x = dr(A.el.rotation.x, e, 16); };
  if (sl){
    arm(R.armR, -1.0, 0.45, -0.7);    // up and out in front for balance
    arm(R.armL, 1.15, -0.45, -0.1);   // the free hand propped behind on the ground
  } else if (W && W.w > 0.3){
    const wallLeft = W.wx > 0;
    arm(R.armL, wallLeft ? -1.0 : -0.3, wallLeft ? 0.2 : -1.15, wallLeft ? -0.9 : -0.3);   // wall side: in and forward; far side: thrown wide
    arm(R.armR, wallLeft ? -0.3 : -1.0, wallLeft ? 1.15 : -0.2, wallLeft ? -0.3 : -0.9);
  }
}

function slamLanding(dt, dr, R, vis, kneel, inten){
  if (player._agiSlam && !player.slamming && player.grounded) player.slamLandT = SLAM_LAND_T;
  player._agiSlam = player.slamming;
  if (!(player.slamLandT > 0)) { player._agiDrop = dr(player._agiDrop || 0, 0, 8); return; }
  player.slamLandT -= dt;
  if (player._stage){ player._agiDrop = dr(player._agiDrop || 0, 0, 8); return; }   // (the form's own landing: data/leaps.js)
  const k = 1 - clamp(player.slamLandT / SLAM_LAND_T, 0, 1);
  const mando = isMando(), w = (mando ? smooth01(clamp(k * 5, 0, 1)) : Math.min(1, k * 6)) * (k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1) * kneel * (1 - clamp(inten, 0, 1) * 0.8);
  if (mando){ mandoKneel(R, dr, vis, w); return; }
  poseLegs(R, dr, LEGS.kneel, w, 30);
  player._agiDrop = 0.42 * w;
  for (const L of [R.legL, R.legR]) L.ank.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x) * 0.9;
}
/* THE MANDALORIAN'S LANDING is worked out from the floor up, however far over the slam left him: the back knee down on it, the
   shin laid out behind, the front boot flat, the hips just high enough for both */
function mandoKneel(R, dr, vis, w){
  const tilt = vis.rotation.x + R.hips.rotation.x, L = R.legL, Q = R.legR;
  poseLegs(R, dr, [-1.46 - tilt, 1.46, 0.06 - tilt, 1.42, 0.16], w, 45);
  const high = (DIM.thigh + 0.09) / Math.max(0.6, Math.cos(vis.rotation.x)), now = R.hips.position.y + vis.position.y + (player._agiDrop || 0);
  player._agiDrop = Math.max(0, now - high) * w;
  L.ank.rotation.x = -(tilt + L.hip.rotation.x + L.knee.rotation.x);
  Q.ank.rotation.x = -(tilt + Q.hip.rotation.x + Q.knee.rotation.x) * (1 - w) - 0.35 * w;
}
export const SLAM_LAND_T = 0.62;

/* how far the body pitches over in a slam dive (about the feet, as before: the dive is short and straight down) */
export function slamPitch(){
  return isGunner() ? MANDO_AGILITY.slam.pitch : agilityOf().slam.pitch;
}

/* landing depth/recovery multipliers for the current hero/form (locomotion's touchdown curve reads these) */
export function landingStyle(){
  if (isGunner()) return MANDO_AGILITY.land;
  return agilityOf().land;
}

/* ---------------- MANDO ---------------- */
/* The Mando's whole-body moves (data/mobility.js MANDO_MOBILITY), posed about the hips and lowered to the floor:
   DIVE — the Helldivers leap with a Max Payne lay-out, the way you press: off the ground and flat in the air
          (face-down forward, on his back backward, on his side left or right), down on the plate with a skid, then up
          off one knee. No somersaults.
   SLIDE — feet first into base: leaning back, the lead leg out straight, the other folded under, hips near the floor. */
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const OVER_LEGS = [-1.55, 1.95, -0.95, 1.8, 0.16];   // one knee leading, both well up
const DIVE_LEGS = [0.12, 0.28, 0.06, 0.45, 0.14];     // laid out behind in the throw, knees soft
const DIVE_LEGS_BACK = [-0.55, 0.85, -0.3, 0.55, 0.16];   // on his back: knees up, boots toward the target
const GETUP_LEGS = [-1.2, 1.9, 0.15, 1.5, 0.18];      // one knee planted, pushing up
const BASE_LEGS = [-0.55, 2.4, -0.95, 0.02, 0.6];      // the right leg out, the left folded under (the body leans back on top)
const ROLL_BALL = [-2.3, 2.5, -2.15, 2.5, 0.1];   // knees to the chest
const ROLL_STRIDE = [-0.72, 0.6, 0.5, 0.75, 0.05];   // up and running: one boot down in front, the other driving off behind
const _q = new THREE.Quaternion(), _ax = new THREE.Vector3(1, 0, 0), _jp = new THREE.Vector3();
// how far the lowest part of the body is over (or under) his boots' level: each joint and how thick he is round it (m). `give`: how much
// lower the legs may be, bent up to the floor afterwards (anim/dash-feet.js)
function lowest(R, vis, give = 0){
  vis.updateWorldMatrix(true, true);
  const y0 = player.group.position.y;
  let low = Infinity;
  const at = (o, r) => { if (o){ low = Math.min(low, o.getWorldPosition(_jp).y - y0 - r); } };
  at(R.head, 0.12); at(R.chest, 0.2); at(R.hips, 0.17);
  for (const A of [R.armL, R.armR]){ at(A.sh, 0.13); at(A.el, 0.08); }
  for (const L of [R.legL, R.legR]){ at(L.knee, 0.09 - give); at(L.ank, 0.09 - give); }
  return low;
}
// no part of a turning body goes under the floor: whatever would is carried over it
function offFloor(R, vis){
  const over = Math.max(0, player.group.position.y - (player.groundY || 0));
  if (over < 1.2) vis.position.y += Math.max(0, -over - lowest(R, vis, (player._hipGive || 0) * 1.18));
}
/* THE ARC TROOPER'S COMBAT ROLL (player/trooper/roll.js): down off his feet, over the shoulders and the back in a ball,
   his boots planted under him while he is still leaning back, and up out of the squat (backward when he rolls back, his
   front still to the target). Whatever part of him is lowest is on the floor all the way through, so he rolls along it
   instead of turning in the air. The guns are hugged in and come up as he turns back to the reticle. */
function rollBody(dt, dr, vis, R, fl){
  const D = TROOPER.roll;
  fl.t += dt;
  const p = fl.t / fl.dur;
  // running on out of it he doesn't stand up first: the squat drives straight into a stride, left boot down in front (and the stride goes on from there)
  const sp = Math.hypot(player.moveVel.x, player.moveVel.z), on = sp > 3 && (player.moveVel.x * Math.sin(player.faceYaw) + player.moveVel.z * Math.cos(player.faceYaw)) / sp > 0.6;
  if (p >= 1){ vis.rotation.set(0, 0, 0); vis.position.set(0, 0, 0); R.chest.rotation.x = 0; player.flip = null; if (on && player._gait) player._gait.cyc = Math.floor(player._gait.cyc) + 0.02; return; }
  const q = clamp(p / D.spin, 0, 1), turn = q * q * (3 - 2 * q) * 0.45 + q * 0.55;
  const way = fl.back ? -1 : 1, left = Math.PI * 2 * (1 - turn);   // what's left of the turn: his lean as the boots come down
  const plant = smooth((turn - 0.62) / 0.16), up = smooth((p - 0.7) / 0.3);
  const ball = smooth(p / 0.16) * (1 - up);
  if (p > 0.6) fl.face = null;   // (coming up: round to the target)
  _q.setFromAxisAngle(_ax, way * Math.PI * 2 * turn);
  vis.quaternion.copy(_q);
  // the legs: balled up, then the shins stood upright under him whatever his lean, then straightening
  const hip = -1.8 + 1.65 * up, knee = clamp(-hip + way * Math.min(left, 0.9), 0.3, 2.5);
  const go = on ? smooth((p - 0.72) / 0.24) : 0;
  poseLegs(R, dr, mixLegs(mixLegs(ROLL_BALL, [hip, knee, hip + 0.25, knee - 0.1, 0.12], plant), ROLL_STRIDE, go), Math.max(ball, plant * (1 - up * 0.6), go), 48);
  const curl = ball * (1 - 0.45 * plant);   // the back rounded, the chin on the chest
  R.torso.rotation.x = 1.05 * curl; R.chest.rotation.x = 0.4 * curl;
  R.head.rotation.x = 0.65 * ball * (1 - plant) - 0.5 * plant * ball;   // (his eyes up as the boots come down)
  // the pistols wrapped in against the chest (a long gun is held across it by both hands: anim/guns.js rifleRest)
  if (gunLook(player.weapon) === 'dual') for (const [A, s] of [[R.armR, 1], [R.armL, -1]]){
    A.sh.rotation.x += (-0.75 - A.sh.rotation.x) * ball;
    A.sh.rotation.z += (0.12 * s - A.sh.rotation.z) * ball;
    A.el.rotation.x += (-1.9 - A.el.rotation.x) * ball;
  }
  // turned about the hips, and set down on the floor
  _v.set(0, COM, 0).applyQuaternion(_q);
  vis.position.set(-_v.x, 0, -_v.z);
  vis.position.y -= lowest(R, vis);
}
function mandoBody(dt, dr, vis, R, fl){
  if (fl.kind === 'roll'){ rollBody(dt, dr, vis, R, fl); return; }
  fl.t += dt;
  const p = clamp(fl.t / fl.dur, 0, 1);
  if (fl.kind === 'dive' && !fl.landT && fl.t > 0.08 && player.grounded) fl.landT = fl.t;   // the plate hits the deck
  const D = MANDO_MOBILITY.dive, upT = fl.landT ? fl.t - fl.landT - D.skid : -1;   // into the get-up
  if (p >= 1 || (fl.kind === 'slide' && !(player.slideT > 0)) || (fl.kind === 'dive' && upT >= D.getup)){
    vis.rotation.set(0, 0, 0); vis.position.set(0, 0, 0); player.flip = null; return;
  }
  let pitch = 0, bank = 0, low, legs, lw = 1, drop;
  if (fl.kind === 'dive'){
    // Helldivers leap, Max Payne lay-out: no somersaults. He pushes off into real air (mando/mobility.js gives the
    // jump), squared to the reticle, and lays out flat the way he dives (FORWARD face-down, BACK on his back with his
    // boots toward the target, LEFT / RIGHT on his side, head first), held high through the flight. When the plate
    // hits the deck the body drops the rest of the way (the impact), skids, then gets up off one knee. Smooth curves
    // throughout: tipping over through the take-off, the drop at touchdown, easing back up.
    // He stays squared to the reticle, so turning it mid-air rolls the lay-out round the way he's flying: dive left,
    // look left and he comes over onto his back (the dive's world way against where the body faces, eased).
    if (fl.dx != null){
      const sy = Math.sin(player.faceYaw), cy = Math.cos(player.faceYaw);
      fl.df = dr(fl.df, fl.dx * sy + fl.dz * cy, D.turn);
      fl.dr = dr(fl.dr, -fl.dx * cy + fl.dz * sy, D.turn);
    }
    const flat = upT < 0 ? smooth(fl.t / D.layout) : 1 - smooth(upT / D.getup);
    fl.flat = flat;
    pitch = (fl.df >= 0 ? D.tilt.fwd : D.tilt.back) * fl.df * flat;
    bank = D.tilt.side * fl.dr * flat;
    pitch -= D.tilt.sideUp * fl.dr * fl.dr * flat;   // a side dive lies a little on its back, chest to the target
    // in the air the body lies at chest height; at touchdown it comes down onto the plate
    const hit = fl.landT ? smooth((fl.t - fl.landT) / D.impact) : 0;
    low = flat * (D.airDrop + (1 - D.airDrop) * hit); drop = COM - D.hips;
    legs = upT < 0 ? mixLegs(DIVE_LEGS, DIVE_LEGS_BACK, smooth(clamp((-fl.df - 0.2) / 0.6, 0, 1))) : GETUP_LEGS;
    lw = upT < 0 ? flat : Math.sin(Math.PI * clamp(upT / D.getup, 0, 1));
  } else if (fl.kind === 'over'){   // the trooper's vault over somebody (trooper/vault-over.js): bent forward over them, knees drawn up, then the feet reach down
    const hold = smooth(p / 0.22) * (1 - smooth((p - 0.6) / 0.4));
    pitch = 0.75 * hold; bank = 0.16 * hold; low = drop = 0; legs = OVER_LEGS; lw = hold;
  } else {
    const S = MANDO_MOBILITY.slide;
    const sp = Math.hypot(player.moveVel.x, player.moveVel.z);
    if (sp > 1) fl.face = Math.atan2(player.moveVel.x, player.moveVel.z);   // the skid steers: keep facing it
    const hold = smooth(p / 0.2) * (1 - smooth((p - 0.66) / 0.34));
    pitch = -S.lean * hold * slideSettle(p) + S.pop * slidePop(p);   // lying back into it, then the chest over the planted foot in the pop-up
    bank = -S.roll * hold;   // a touch onto the left hip
    fl.hold = hold;          // (the torso turns sideways to the skid: slideTwist)
    low = Math.max(hold, POP_DROP * 0.62 * slidePop(p)); drop = COM - S.hips;   // (the pop-up's squat keeps the hips down)
    slideLegs(R, dr, p, hold, BASE_LEGS);
  }
  // turn about the hips, then bring them down toward the floor
  vis.rotation.set(pitch, 0, bank);
  _v.set(0, COM, 0).applyEuler(_e.set(pitch, 0, bank));
  vis.position.set(-_v.x, COM - _v.y - drop * low, -_v.z);
  if (fl.kind === 'dive') offFloor(R, vis);
  if (legs) poseLegs(R, dr, legs, lw, 20);
  // the visor stays on the reticle through the lay-out, however it's rolled
  if (fl.kind === 'dive') headToReticle(R, mandoAimPoint(), dt, 18, 1.1);
}

/* After the Mando pose: the dive and the slide pose the whole body (mandoBody), the rocket boost becomes a
   thruster-shoved skid, a hop tucks the knees, ignition snaps the legs together under the pack, and a jet slam drops
   into a three-point landing. Arms stay with the weapon code. */
export function mandoAgilityPost(dt, dr, vis, R, f, r){
  const M = MANDO_AGILITY;
  // WALL-RUN: the body rolls out away from the wall and pitches into the run, as the Jedi's does (a little less: the pack is on his back)
  const WW = player._wall;
  if (WW && WW.w > 0.05 && !player.flip && !player.slamming){
    vis.rotation.z = dr(vis.rotation.z, 0.62 * WW.wx * WW.w, 12);
    vis.rotation.x = dr(vis.rotation.x, 0.1 * WW.w, 9);
  }
  if (player.flip && !player.slamming){ mandoBody(dt, dr, vis, R, player.flip); if (player.flip && player.flip.kind === 'slide') slideTwist(dr, R, player.flip.hold || 0, MANDO_MOBILITY.slide.twist); }
  if (player._ankPose){ R.legL.ank.rotation.x = dr(R.legL.ank.rotation.x, player._ankPose[0], 18); R.legR.ank.rotation.x = dr(R.legR.ank.rotation.x, player._ankPose[1], 18); player._ankPose = null; }
  if (player.slamming) poseLegs(R, dr, LEGS.tuck, player.slamWind > 0 ? 1 : 0.35, player.slamWind > 0 ? 12 : 18);   // knees up in the wind-up, braced near-straight for the impact
  slamLanding(dt, dr, R, vis, M.slam.kneel, 0);
  if (player.grounded && player.dashT > 0 && !player.slamming && !player.flip){
    // ROCKET BOOST — he drops, the lead leg reaches into the skid and the trail leg drags
    const vx = player.vel.x, vz = player.vel.z;
    const sp = Math.hypot(vx, vz) || 1;
    const vF = (vx*f.x + vz*f.z) / sp, vR = (vx*r.x + vz*r.z) / sp;
    const w = clamp(sp / 12, 0, 1);
    const side = Math.abs(vR) > Math.abs(vF);
    poseLegs(R, dr, side ? [-0.5, 0.95, 0.35, 0.3, 0.42] : (vF >= 0 ? LEGS.slide : [0.35, 0.3, -0.85, 1.0, 0.2]), w, 22);
    player._agiDrop = Math.max(player._agiDrop || 0, M.dodge.drop * w);
  }
}
