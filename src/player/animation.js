// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Player animation: stance posture, body facing, flips, and the rig pose (legs, torso, arms, Force cast, Mando weapon/flight poses).

import { STANCE_LIFE } from '../data/stance-life.js';
import { HIPS, hipsTurnOff, hipsTurnOn, hipsTurnEnd, hipsSquare, hipsCarry, chestTurn } from './anim/hips-turn.js';
import { bladeSegment, sweepBlade, sweepOffBlade } from './jedi/bladehit.js';
import * as THREE from 'three';
import { CFG } from '../data/config.js';
import { clamp, dampAngle, wrapAngle, V3 } from '../utils.js';
import { downFx, windFx } from '../fx/dash-fx.js';
import { G, keys, player, isGunner, isMando, isTrooper } from '../state.js';
import { strafing as isStrafing } from './strafe.js';
import { MANDO, MANDO_WEAPONS, BESKAR_GUARD } from '../data/mando.js';
import { gunLook, TROOPER } from '../data/trooper.js';
import { MANDO_MELEE } from '../data/duel.js';
import { MOVE, GAIT } from '../data/movement.js';
import { stance, maxStam, heldGrip, playerPos, fwd } from './helpers.js';
import { footDust } from '../fx/footdust.js';
import { tryAttack, applySwingDamage, applyOffBladeHit, FLOW } from './jedi/combat.js';
import { swingStep, strikeFrame } from './jedi/weight.js';
import { CLEAR } from '../data/stand-clear.js';
import { cutPoint } from './jedi/cutaim.js';
import { SWING_WEIGHT } from '../data/swing-weight.js';
const HL = SWING_WEIGHT.look;
import { finisherNext, finisherCutPoint, finisherFace } from './jedi/finisher.js';
import { FINISHER } from '../data/finishers.js';
import { BACK_GUARD, SPLIT_GUARD } from '../data/two-blades.js';
import { lookBehind } from './jedi/two-blades.js';
import { assistFace } from './jedi/saberassist.js';
import { inCombat } from './mobility.js';
import { mandoAimPoint, mandoWeapon, mandoGuarding } from './mando/weapons.js';
import { saberIsDual } from './model/weapons.js';
import { jointOf } from './model/newman/gunner.js';
import { DARK_DUR } from './mando/darksaber.js';
import { FORM_OF, FOOTWORK, FOOTWORK_GRIP, SWING_STYLE, strikeAt } from '../data/poses.js';
import { isDual, offGrip } from '../data/forms.js';
import { pointBlankDrive, stockJab } from './trooper/setups.js';
import { pistolPose, riflePose, rifleLowered, rifleRest, restGun, sprintArms } from './anim/guns.js';
import { MIRROR, DIM, LEG_SCALE } from './model/rig.js';
import { inPose, solveArm } from './anim/ik.js';
import { poseGadget, gadgetLean, gunTucked } from './anim/gadgetpose.js';
import { bootsLegs } from './anim/boots.js';
import { stepMandoMotion, mandoAir, mandoAirLegs, mandoAirBody, mandoArch, mandoArms, mandoNod, mandoLegJoin, handAct, NOD_HEAD } from './anim/mando-motion.js';
import { deadEyeAim } from './gunner-flow.js';
import { saberPose, guardPose, swingPose, steerCut, railCut, deflectPose, applySaberPose, releaseSaberPose, airGuard } from './anim/saber.js';
import { runArmsOf, runRate } from './anim/runs.js';
import { saluteGuard, saluteAim, saluteHeld, SALUTE_RATE } from './anim/salute.js';
import { feetClearFloor, advanceGait, gaitLegs, gaitHipOffset, releaseGait } from './anim/gait.js';
import { stepWeight, turnHips } from './anim/stride.js';
import { stepAir, airLegs, airTip, airTurn, landDepth, landCurve, landStride } from './anim/air.js';
import { STRIDE_FEEL, JUMPS } from '../data/strides.js';
import { MOCAP_ON, mocapCut } from './anim/mocap.js';
import { footingLegs, releaseFooting, restLocal } from './anim/footing.js';
import { plantFeet, restingOut, refoot } from './anim/jedi-feet.js';
import { CUT_FEET, leapSpan } from '../data/cut-feet.js';
import { runningCut } from './anim/cut-stride.js';
import { easePose, runArms, easeAmount, atEase, relaxed, flourishReset, flourishApply } from './anim/ease.js';
import { saddle, saddleLast } from '../speeder/drive.js';
import { kneelPose } from './anim/kneel.js';
import { risePose } from './anim/rise.js';
import { sitPose } from './anim/sit.js';
import { haulPose } from './anim/haul.js';
import { touchPose } from './anim/touch.js';
import { stepHandoffs, handoffReset } from './anim/handoff.js';
import { inertiaReset, inertiaApply } from './anim/inertia.js';
import { driveReset, driveApply } from './anim/drive.js';
import { isBlow, poseBlow } from './anim/blows.js';
import { clearHeldBlades, holdOn, carryOff } from './anim/bladeclear.js';
import { armClear, armClearOff } from './anim/armclear.js';
import { stepCloth } from './model/cloth.js';
import { blink, gripHands, express } from './model/life.js';
import { MANDO_AGILITY } from '../data/agility.js';
import { poseLegs, jediAirLegs, jediAgilityArms, jediAgilityPost, mandoAgilityPost, gunnerAgilityLegs, landingStyle, slamPitch, headToReticle } from './anim/agility.js';
import { guardUp } from './helpers.js';
import { gunWeight, gunWeightOff } from './anim/gun-weight.js';
import { swingBody } from './anim/swing-body.js';
import { castOff, stepCast, withCast, castBlade, castGrip, poseCast } from './anim/cast.js';
import { stepPalms, palmHips, palmLegs, posePalms, palmGrip, unarmedCalm, gathering } from './anim/palms.js';
import { acroOff, acroSettle, acroSettleOff } from './anim/acro.js';
import { dashFeet, dashOff, runningOn } from './anim/dash-feet.js';
import { dashWeight, weightOff } from './anim/dash-weight.js';
import { wallPush, wallPushOff } from './anim/wall-push.js';
import { glideCatch, glideCatchOff } from './anim/glide-catch.js';
import { stepActing, actOff, actOn } from './anim/acting.js';
import { headTravelOff, headTravelOn } from './anim/head-travel.js';
import { litMeleeReset, stepLitMelee, litMeleeHips, litMeleeLegs, litMeleeOff, litMeleeOffReset, litMeleeTrunk } from './anim/lit-melee.js';
import { STAGGER } from '../data/heavy-stagger.js';
import { staggerK } from './jedi/stagger.js';

const smooth01 = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// (one moment for all of it: anim/ik.js inPose)
export function animatePlayer(dt, pp, st, f, r, moving){ inPose(() => wholePose(dt, pp, st, f, r, moving)); }
function wholePose(dt, pp, st, f, r, moving){
  const dr = (cur, tgt, l) => cur + (tgt - cur) * Math.min(1, l*dt);
  // --- stance posture: distinct footwork & carriage, read even at a standstill ---
  // settled = idle or blocking (not mid-swing / flip / slam / channel)
  // planted = settled AND holding ground (standing still or block-walking) — drives footwork
  const settled = player.atkT <= 0 && !player.flip && !player.slamming && player.judgeT <= 0;
  const planted = settled && player.grounded && (!moving || player.blockHeld);
  player._steered = moving;   // (allies too: only the hero has a wish of his own, player.wishX)
  stepCalm(dt);
  const POSE = footwork();

  const vis = player.vis, R = player.rig;
  armClearOff(R);   // a free arm's swing out of the body, the last thing put on (anim/armclear.js)
  headTravelOff(R);   // last frame's visual gaze correction, before the pose layers reset
  gunWeightOff();   // the last shot's kick, for the same reason as the turn lead (anim/gun-weight.js)
  actOff(R);   // the line he was acting out, off first like the rest (anim/acting.js)
  turnLead(R, 0, 0);   // last frame's turn lead off first: it went on after the blend, and with it still on, the blend can't tell the torso is its own and would leave itself baked in
  wallPushOff(R);   // the boots from the wall he kicked off (anim/wall-push.js)
  glideCatchOff(R, vis);   // the give of a glide's catch (anim/glide-catch.js)
  acroSettleOff(vis);   // his height back from the first steps out of a leap or a dash (anim/acro.js)
  inertiaReset();   // every joint back as the pose left it, before the pose damps from it (anim/inertia.js)
  carryOff();   // ...the hilt as the pose laid it in the hand (anim/bladeclear.js)
  dashOff(R, vis);   // ...the boots of a step or a dash, the legs back to its keys (anim/dash-feet.js)
  weightOff(R, vis);   // ...and his body to where he is (anim/dash-weight.js)
  castOff(R);   // the trunk's share of a Force power (anim/cast.js): it went on before the blend, so it comes off after it (the other way round the blend no longer knows the joint as its own, and what it had turned it by stays in the pose for good)
  acroOff(R);   // ...the trunk's share of a leap or a dash (anim/acro.js)
  driveReset(R);   // ...and the hips back from under the last blow (anim/drive.js)
  litMeleeReset(R);   // remove the previous visual melee body layer before damping
  handoffReset(); flourishReset();   // the hilt back to its grip before the pose aims it (anim/ease.js: the ignite / retract spin goes on after)
  strideUpper(R, null, dt);   // take last frame's shoulder swing off, so every pose below works from its own values
  stepWeight(player, dt, player.moveVel.x, player.moveVel.z, player.grounded && !player.flip && !player.slamming);   // the weight in a start, a stop, a turn (anim/stride.js)
  stepMandoMotion(dt, R, f, r);   // the Mandalorian: his body under the pack, his arms on the stride (anim/mando-motion.js)
  if (!isGunner()) stepCast(dt, R);   // a Force power's clock, before the legs: the hips and feet take their share of it
  stepPalms(dt, R, vis);   // ...and an unarmed blow's (anim/palms.js)
  stepLitMelee();
  poseBody(dt, dr, vis, planted, POSE, moving);
  const { ph, inten, gait } = animateLegsAndTorso(dt, dr, R, planted, POSE);
  saddle();   // on a speeder: his hips and legs, so the arms aim from the seat (speeder/drive.js)
  animateArms(dt, dr, vis, R, st, planted, moving, ph, inten, gait);
  animateForceCast(dt, dr, R);
  litMeleeTrunk(R);
  // agility (anim/agility.js) poses flips, dives and landings after the arms, so the guard's damping can't blunt them
  if (!isGunner()) jediAgilityPost(dt, dr, vis, R, { ph, inten, planted });
  if (isGunner()){ animateMandoPose(dt, dr, vis, R, pp, f, r); mandoAgilityPost(dt, dr, vis, R, f, r); }
  strideUpper(R, player._gait, dt);
  if (!isGunner()) dashWeight(dt, R, vis);   // a step's or a dash's push: he comes away a moment behind it (anim/dash-weight.js)
  player._feetOwn = feetPlanted();
  if (player._feetOwn) plantFeet(dt, R, vis);   // the feet once more, under the body as the cut has left it (anim/jedi-feet.js)
  else if (!isGunner() && dashFeet(dt, R, vis, POSE, moving)) player._feetOwn = true;   // ...and a step's, a dash's or a flip's: pushed off, carried, and down to stay (anim/dash-feet.js)
  if (player.flip && !isGunner()) windFx(dt, player.flip, pp, _going.set(player.vel.x + player.moveVel.x, player.vy || 0, player.vel.z + player.moveVel.z));   // the air past him (fx/dash-fx.js)
  driveApply(dt, R);   // a blow's lunge is carried by the hips and legs, not pulled out of the waist (anim/drive.js)
  // (no boot through the floor in a slide or a slam's landing: anim/gait.js; eased on, so a boot already under it rises instead of jumping.
  // Coming down out of the air it is on at once: his knees give faster than the legs are eased into the stride he lands in)
  const down = player.grounded && player.landT > player.landDur - 0.12;
  player._bootK = down ? 1 : clamp((player._bootK || 0) + (player.grounded && (player.slamLandT > 0 || (player.flip && (player.flip.kind === 'slide' || player.flip.legs === 'kneeslide'))) ? dt * 9 : -dt * 3.5), 0, 1);   // (and it lasts until he is up again)
  if (player._bootK > 0 && player.grounded) feetClearFloor(R, vis, player._bootK);
  easePose(dt, vis, R, { ph, inten, moving });
  saluteAim(R);   // a salute's spin starts as the arm comes up from the belt (anim/salute.js)
  if (!isGunner() && (player._lineOff || (player.ride && player.ride.line))) onRope(dt, dr, vis, R, f, r);
  kneelPose(dt, vis, R);   // down on one knee, to somebody small (anim/kneel.js)
  risePose(vis, R);        // beaten down, and up again (anim/rise.js)
  sitPose(dt, vis, R);     // ...or sat down (anim/sit.js)
  if (player.pose) player.pose(R);   // ...or the pose a scene has them hold, joint by joint (the class at the end of the Jedi's story: game/dawn.js)
  haulPose(dt, vis, R);    // boots dug in, on the end of a line (anim/haul.js)
  saddleLast(dt);          // ...and again over whatever has moved the hips since
  touchPose(dt, R);        // a hand on something in front of him (anim/touch.js)
  flourishApply(dt, R);   // the hilt spinning in the fingers as the blade lights or goes out (5)   // (and in play while the blade is put out: the stride swings the arms)   // in a cutscene every hero stands up straight, arms at their sides (anim/ease.js)
  stepHandoffs(dt);   // a hilt changing hands (the belt and back) slides into its new hold (anim/handoff.js)
  clearHeldBlades(R);   // last of all: no lit blade left inside the body, whatever turned it after the pose (anim/bladeclear.js)
  saluteHeld(R);
  inertiaApply(dt);   // a change of move blends in instead of snapping (anim/inertia.js)
  saluteHeld(R, true);   // ...but a salute's hilt still points where it did, whatever that did to the wrist
  holdOn(R);   // ...and the second hand on the hilt again, where the blend has left it (anim/saber.js secondHand)
  mandoLegJoin(dt, R);   // ...and the Mandalorian's legs, handed back to the stride (anim/mando-motion.js)
  if (!isGunner()){ acroSettle(dt, R, vis); wallPush(dt, R, vis); glideCatch(dt, R, vis); }   // (...and his weight coming down on the glide as it catches him: anim/glide-catch.js)
  // TURNING the eyes go first, the shoulders follow, the hips come round last: the turn's speed leads the head and the
  // chest round ahead of the body (less with a gun up, so the sights stay near the reticle)
  const tw = wrapAngle(player.faceYaw - (player._lastFace ?? player.faceYaw)); player._lastFace = player.faceYaw;
  player._turnW = dr(player._turnW || 0, dt > 0 ? clamp(tw / dt, -12, 12) : 0, 10);
  const lk = isGunner() && (player.aiming > 0 || player.firing || player.zoom) ? 0.4 : 1;
  turnLead(R, clamp(player._turnW * TURN_LEAD.chest, -TURN_LEAD.max, TURN_LEAD.max) * lk, clamp(player._turnW * TURN_LEAD.head, -TURN_LEAD.headMax, TURN_LEAD.headMax));
  gunWeight(dt, R);   // the trooper's guns kick his whole body (anim/gun-weight.js)
  // a line in a cutscene, said or heard: how he holds himself, and his hands if they are free (anim/acting.js)
  if (player.acting){ stepActing(player, dt); actOn(R, player, { helmet: isGunner(), hands: freeHands(), held: Math.max(player._haul || 0, player._touch || 0, player._touchL || 0, player._kneelTo || 0) }); }
  headTravelOn(R, player, G, dt);   // only relaxed movement: turn the eyes against the actual trunk tilt
  secondaryMotion(dt, vis, R);
  armClear(R, dt);   // a free arm out of the thighs and the chest (anim/armclear.js)
  stepCloth(player, dt, player.group.position.y + 0.02);   // the robe panels and cape hem (model/cloth.js), after the pose
  blink(player, dt); gripHands(player, dt, handGrip());   // the eyes blink, the fingers close on what they hold (model/life.js)
  // the face works with the fight: brows knit through a swing or a cast, jump on a hit; the jaw talks in a cutscene line
  express(player, dt, { effort: player.atkT > 0 || player.castT > 0 || player.palmT > 0 || player.judgeT > 0 || player.rise ? 1 : 0,
    hurt: player.flinchT > 0 ? clamp(player.flinchT / (player.flinchMax || 0.3), 0, 1) : 0, talk: !!player.talking });

  // (the saber hum is driven from audio/director.js)
}

const EYES = { cut: 0.88, neck: 1.05, rate: 30 };   // how much of the shoulders' turn the head undoes in a cut, the most a neck turns (rad), how quickly
const DIVE_ARCH = 0.42;   // laid out face-down in the dive he arches up off the hips to see ahead, so the neck needn't fold back for all of it (rad)
const TURN_LEAD = { chest: 0.05, max: 0.26, head: 0.045, headMax: 0.24 };   // per rad/s of turn: how far ahead the torso and the head go
// lays the turn lead on (torso and head yaw), taking last frame's off first so the poses damp from their own values
const _leads = new WeakMap();
function turnLead(R, chest, head){
  let L = _leads.get(R); if (!L) _leads.set(R, L = { chest: 0, head: 0 });
  R.torso.rotation.y += chest - L.chest; R.head.rotation.y += head - L.head;
  L.chest = chest; L.head = head;
}

/* how closed each hand is (model/life.js): 1 a fist on a hilt or a grip, 0 an open palm thrown at the foe. The Jedi's
   free hand rests half open, opens flat to push, claws as it pulls and hooks to pour out lightning; with the saber
   holstered both hands are his weapon. The Mando's are always on a weapon, the off hand on the rifle's foregrip */
/* which hands he can talk with: both once the blade is on the belt, a gunner's off hand while the other has the gun
   (it comes off a long one's fore end and goes back), and neither with a pair of blasters or a lit blade */
const HANDS_OFF = { R: 0, L: 0 }, HANDS_BOTH = { R: 1, L: 1 }, HANDS_LEFT = { R: 0, L: 1 }, _free = { R: 0, L: 0 };
function talkHands(){
  if (!G.cutscene || G.sceneLit) return HANDS_OFF;
  if (!isGunner()) return player.stowed || player.holstered ? HANDS_BOTH : HANDS_OFF;
  const w = gunLook(player.weapon);
  if (w === 'fists' || w === 'darksaber') return player.stowed || w === 'fists' ? HANDS_BOTH : HANDS_OFF;
  return w === 'dual' ? HANDS_OFF : HANDS_LEFT;
}
/* ...and how much of each a scene has left him: on one knee, on the end of a line or with a hand on something, it isn't
   his to talk with (anim/kneel.js, haul.js, touch.js), and it comes back to him as that pose lets go */
function freeHands(){
  const H = talkHands(), busy = Math.max(player._kneel || 0, player._haul || 0), r = player._touch || 0, l = player._touchL || 0;
  _free.R = H.R * (1 - Math.max(busy, r)); _free.L = H.L * (1 - Math.max(busy, l));
  return _free;
}
/* running, an empty hand closes loosely, as if round an egg; `c` is what it would be otherwise */
const RUN_FIST = 0.68;
function runHand(c){ const g = player._gait, k = g && g.body && player.grounded ? (g.body.run || 0) * (g.w || 0) : 0; return c + (RUN_FIST - c) * k; }
function handGrip(){
  if (player.grip) return player.grip;   // (a scene has something for his fingers to do: game/trail.js)
  if (G.cutscene && talkHands() === HANDS_BOTH){ const c = 0.36 - 0.24 * (player.acting ? player.acting.open * Math.min(freeHands().R, _free.L) : 0); return { R: c, L: c }; }   // (in a scene, nothing in them: loose, and open as he talks)
  if (player.stowed && relaxed()) return { R: runHand(0.3), L: runHand(0.3), holdR: 'fist', holdL: 'fist' };   // the blade put out and clipped on (5): both hands hang loose, half open
  if (isGunner()){
    const w = gunLook(player.weapon);   // (the trooper's guns are held like the Mando's: data/trooper.js)
    return { holdR: w === 'fists' ? 'fist' : player.darksaberMesh?.visible ? 'hilt' : 'grip', holdL: w === 'fists' ? 'fist' : 'grip', R: 1, RT: w === 'fists' ? 0 : 1, LT: w === 'dual' ? 1 : 0, L: w === 'dual' || w === 'fists' ? 1 : MANDO_WEAPONS[w] && MANDO_WEAPONS[w].twoHand ? 0.8 : 0.45 };
  }
  const bare = player.holstered, thrown = castGrip();   // (a power has its own fingers: data/casts.js)
  const G2 = bare ? palmGrip() : null;   // (unarmed, each hand has its own: data/palms.js)
  const off = !bare && !!player.offSaber?.node.visible;   // (Jar'Kai: a hilt in each fist)
  return { L: bare ? thrown ?? (G2 ? player._armsRun ? runHand(G2[0]) : G2[0] : runHand(0.25)) : off || player._litPunch ? 1 : thrown ?? (runHand(0.45) * (1 - saberPose.two) + saberPose.two) * (1 - 0.8 * saberPose.palm), R: bare ? thrown ?? (G2 ? player._armsRun ? runHand(G2[1]) : G2[1] : runHand(0.25)) : player.mainAway ? 0.12 : 1, holdR: bare ? 'fist' : 'hilt', holdL: bare || player._litPunch || !off && saberPose.two < 0.01 ? 'fist' : 'hilt' };
}

// Body facing, plus the whole-body moves: slam dive, flips/twirls, and the Jedi's lean into velocity.
function poseBody(dt, dr, vis, planted, POSE, moving){
  // --- body facing ---
  // The MANDO is a third-person SHOOTER: he ALWAYS squares to the camera/crosshair and strafes around it, so
  // walking + tapping fire never snaps his body between "facing movement" and "facing aim". The JEDI instead
  // turns to face his movement direction when roaming free (and squares up only in combat).
  // The one exception: running AWAY from the reticle he turns and runs like the Jedi does (backRun), shooting back
  // over his shoulder one-handed (anim/guns.js) instead of backpedalling square to the camera.
  const mandoAimLock = isGunner() && (player.aiming > 0 || player.zoom || player.firing);
  const strafing = isStrafing() || !!player.leash;   // (leash: leaning back on a cord, boss/magistrate-sky.js) ALT (toggle or hold: player/strafe.js): squared to the crosshair whatever you do, Force Unleashed style
  const inCombatPose = strafing || player.atkT > 0 || player.dashT > 0 || player.blockHeld || player.judgeT > 0 || player.castT > 0 || player.palmT > 0 || mandoAimLock;
  const wasBackRun = player.backRun;
  player.backRun = !strafing && mandoBackRun();
  if (wasBackRun && !player.backRun) player._unwindT = 0.35;   // turning back to the reticle: ease round, don't whip
  if (player._unwindT > 0) player._unwindT -= dt;
  let face = G.yaw;
  if ((!isGunner() && !inCombatPose && moving) || player.backRun || (isGunner() && moving && !mandoAimLock && !strafing && relaxed()))   // (the Mando with his Darksaber put out walks where he's going)
    face = Math.atan2(player.moveVel.x, player.moveVel.z);
  // IN COVER (the ARC trooper): ducked, he faces the face, shoulder to it; leaning out he squares to the reticle (trooper/cover.js)
  if (player.cover){ player.backRun = false; if (player.cover.peek < 0.5) face = Math.atan2(-player.cover.nx, -player.cover.nz); }
  // SABER ASSIST — a cut aimed at a foe near the crosshair turns the body a little toward it, and keeps turning with it
  // while the cut lasts (jedi/saberassist.js). The view stays where you put it.
  const asw = player.atkT > 0 && player.swing && player.swing.assist;
  if (asw){ const af = assistFace(asw); if (af != null) face = af; }
  // SABER LOCK — squared to the blade he's bound with for the whole bind, whatever the camera does (enemies/duel.js)
  const bound = player.saberLock && player.lockFace != null;
  if (bound) face = player.lockFace;
  if (player.leash) face = player.leash.face;
  // SABER FINISHER — squared to the foe it is on, from the first beat to the last (jedi/finisher.js)
  const fin = finisherFace();
  if (fin != null) face = fin;
  if (!bound && player.teamFace != null) face = player.teamFace;   // committed to a team-up: square to its target (game/teamup.js)
  // (the dive and the slide turn him the way they go: anim/agility.js mandoBody)
  if (bound || fin != null) player.faceYaw += wrapAngle(dampAngle(player.faceYaw, face, 30, dt) - player.faceYaw);
  else if (isGunner()) player.faceYaw = mandoTurn(player.flip && player.flip.face != null ? player.flip.face : face, player.flip ? 30 : player.backRun ? 11 : player._unwindT > 0 ? 12 : 26, dt);
  else {
    // TURNING WEIGHT — the Jedi eases round at a capped rate (slower still at a sprint) instead of snapping; on a
    // ledge he faces the wall
    if (player.hang) face = Math.atan2(-player.hang.nx, -player.hang.nz);
    // a flip launched along the travel (anim/agility.js launchFlip) faces it fast, so the flip turns the way you go
    // the AERIAL CUT (jedi/aerial.js) squares up to the foe it flies at, just as fast
    const flipFace = (player.flip && player.flip.face != null && !player.hang) || (player.airCut && player.airCut.phase !== 'fall');
    if (flipFace) face = player.airCut && player.airCut.phase !== 'fall' ? player.airCut.face : player.flip.face;
    const rate = flipFace ? 25 : player.sprinting ? MOVE.sprintTurn : inCombatPose ? MOVE.combatTurnRate : MOVE.turnRate;
    const step = wrapAngle(dampAngle(player.faceYaw, face, flipFace ? 30 : inCombatPose ? 26 : 11, dt) - player.faceYaw);
    player.faceYaw += clamp(step, -rate * dt, rate * dt);
  }
  if (player.ride && player.ride.kind === 'bike') bikeFace();
  player.group.rotation.y = player.faceYaw;

  if (player.slamming && !player.flip){
    // --- aerial slam DIVE: a committed forward tuck plunging straight down. NO spin (vis.rotation.y stays put) so
    // it can't leave the body twisted off-axis on landing — it must come down clean & square.
    vis.rotation.x = dr(vis.rotation.x, player.slamWind > 0 ? -0.24 : slamPitch(), 12);   // arched back through the wind-up, then each form drops its own way (data/agility.js)
    vis.rotation.y = dr(vis.rotation.y, 0, 14);
    vis.rotation.z = dr(vis.rotation.z, 0, 14);
    vis.position.y = dr(vis.position.y, 0, 10);
  } else if (player.flip){
    // acrobatic flips, twirls and slides: posed per form in anim/agility.js (flipBody), after the arms
  } else if (!isGunner()) {
    // --- lean into velocity (relative to body facing) --- JEDI ONLY.
    // (The Mando's body rotation is fully driven by the flight/ground pose block below; running this too would
    //  fight it each frame and the two damped writes settle at a half-lean instead of the intended flat prone.)
    const ffx = Math.sin(player.faceYaw), ffz = Math.cos(player.faceYaw);
    const lf = player.moveVel.x*ffx + player.moveVel.z*ffz;
    const lr = player.moveVel.x*(-ffz) + player.moveVel.z*ffx;
    const leanG = (stance().gait && stance().gait.lean) || 1;   // FAST leans eagerly into the run; STRONG runs upright & heavy
    // HIT REACTION — the body is driven the way the blow pushes it: reeling back from the front, pitched forward from
    // behind, knocked sideways from the flank; a heavy blow harder
    const fk = player.flinchT > 0 ? (player.flinchT / (player.flinchMax || 0.3)) * (player.flinchHeavy ? 1.35 : 1) : staggerK() * STAGGER.look.body;   // (or a heavy blow taken on the guard: jedi/stagger.js)
    const fdir = player.flinchT > 0 ? player.flinchDir : player.reelDir;
    const hf = fdir ? fdir.x*ffx + fdir.z*ffz : -1, hr = fdir ? fdir.x*(-ffz) + fdir.z*ffx : 0;
    const reel = 0.32 * hf * fk, reelSide = 0.28 * hr * fk;
    // WEIGHT — pitched into the run, further as he pushes off, sat back as he stops, banked into a turn (strideLean)
    const L = player.grounded ? strideLean(leanG) : { x: lf * 0.018 * leanG, z: lr * 0.014 * leanG };
    vis.rotation.x = dr(vis.rotation.x, L.x + (planted ? POSE.lean : 0) + (player._wall ? 0.12 * player._wall.w : 0) + reel + (player.airCut && player.airCut.phase === 'dash' ? 0.38 : 0), reel ? 22 : 13);   // (the aerial cut's dash drives in shoulder-first)
    // WALL-RUN — feet on the wall, the body rolled out away from it and pitched a little into the run (anim/agility.js
    // wallState: eased on at the catch and off at the drop, kept a moment after the run ends)
    const W = player._wall, ww = W ? W.w : 0;
    const wallLean = W ? 0.82 * W.wx * ww : 0;
    vis.rotation.z = dr(vis.rotation.z, W ? wallLean : L.z + reelSide, W ? 12 : reelSide ? 22 : 12);   // bank INTO the strafe (was inverted — leaned the wrong way)
    vis.position.y = dr(vis.position.y, 0, 10);
  }

}

// in the saddle he looks where the road goes till there is something to aim at, and turns no further round than a waist lets him
function bikeFace(){
  const way = player.ride.face, hot = player.atkT > 0 || player.blockHeld || player.judgeT > 0 || player.castT > 0 || player.palmT > 0 || player.aiming > 0 || player.firing || player.zoom;
  player._bikeAim = clamp((player._bikeAim || 0) + (hot ? 0.12 : -0.05), 0, 1);
  const off = clamp(wrapAngle(player.faceYaw - way), -1.9, 1.9);
  player.faceYaw = way + off * (isGunner() ? 0.35 + 0.65 * player._bikeAim : player._bikeAim);
}

/* THE BODY'S LINE ON THE MOVE (every hero): tipped the way he is going by the stride's own lean, out over the driving leg as
   he sets off, back against his speed as he stops, and into the curve of a turn. x is forward, z to his right, in the
   body's own frame. All of it is shown only: data/strides.js STRIDE_FEEL. */
const _lean = { x: 0, z: 0 };
function strideLean(mul = 1){
  const g = player._gait, W = player._weight, F = STRIDE_FEEL;
  _lean.x = _lean.z = 0;
  if (!W) return _lean;
  const fx = Math.sin(player.faceYaw), fz = Math.cos(player.faceYaw), v = Math.hypot(player.moveVel.x, player.moveVel.z);
  const put = (dx, dz, a, side = 1) => { _lean.x += (dx * fx + dz * fz) * a; _lean.z += (dz * fx - dx * fz) * a * side; };
  if (v > 0.3 && g && g.body) put(player.moveVel.x / v, player.moveVel.z / v, g.body.lean * mul * g.w * (1 - 0.75 * W.rev) + F.start.lean * W.s * (1 - 0.5 * W.rev), 0.6);
  if (W.b > 0.001) put(W.dx, W.dz, -F.brake.back * W.b, 0.8);
  const a = Math.hypot(W.ax, W.az), k = a > 1e-3 ? Math.min(F.bank.per, F.bank.most / a) : 0;
  put(W.ax, W.az, k);
  return _lean;
}

// Is the Mando running away from the reticle? Only on foot with nothing else claiming the body (RMB aim, scope, a
// swing, dash, stab, punch, flame); it kicks in past ~120° off the aim line and lets go near a pure strafe, so
// circling the reticle doesn't flicker between the two.
function mandoBackRun(){
  if (!isGunner() || !player.grounded || player.flip || player.slamming) return false;
  if (player.blockHeld || player.zoom || player.atkT > 0 || player.dashT > 0 || player.stabT > 0 || player.meleeT > 0 || player.darkT > 0 || player.flaming) return false;
  if (MANDO_WEAPONS[player.weapon] && MANDO_WEAPONS[player.weapon].twoHand && player.aiming > 0) return false;   // a shouldered rifle can't point back over the shoulder: he squares up to fire it
  const vx = player.moveVel.x, vz = player.moveVel.z, sp = Math.hypot(vx, vz);
  if (sp < 1) return false;
  const along = (vx * Math.sin(G.yaw) + vz * Math.cos(G.yaw)) / sp;   // +1 toward the reticle, -1 straight away
  return player.backRun ? along < -0.15 : (sp > 2 && along < -0.5);
}

// The Mando's body yaw, eased toward `face`. Measured from the reticle and wrapped on the off-hand side, so the big
// turns into and out of a back-run always swing the same way: he pivots over his off-hand shoulder, the gun side
// stays toward the target the whole way round, and turning back retraces the same path (no spinning the other way
// when the turn is near 180° and the shortest way round flips).
function mandoTurn(face, lambda, dt){
  const fromAim = a => wrapAngle(a - G.yaw, -Math.PI/2);   // [-π/2, 3π/2): the off-hand side wraps past 180°
  const cur = fromAim(player.faceYaw), tgt = fromAim(face);
  return G.yaw + cur + (tgt - cur) * (1 - Math.exp(-lambda*dt));
}

// the feet are the stand's alone: no stride, leap, blow or landing has a share in the legs this frame
function feetPlanted(){
  const p = player, GS = p._gait;
  return !isGunner() && !p.holstered && p._legIK && p._footing && p.grounded && !p.flip && !p.slamming && !(GS && GS.w > 0 && !p._feetRun) && !(p._legHop > 0) && (GS ? GS.inT >= 1 : true)
    && !(p.meleeT > 0 || p.palmT > 0 || p.kickT > 0 || p.clinch || p._driveK > 0 || p._litMelee);
}
// Legs (stride, air tuck, stance splay, front kick), hips/robe, breathing and head look.
// IN COVER (the ARC trooper, trooper/cover.js): ducked behind low cover he drops onto his heels, under its top; rising
// to shoot over it he comes back up. Behind tall cover he only sinks a little, weight off the shoulder on the face
function coverCrouch(){
  const v = player.cover;
  if (!v || (v.slideDur && v.blend < 1)) return 0;   // (sliding in: the skid has the body; the crouch eases in after it)
  const k = 1 - Math.min(1, v.peek * 1.25);
  return v.low ? clamp((DIM.hipY - Math.max(0.42, v.top - 0.55)) / LEG_SCALE, 0.2, 0.55) * k : 0.12 * k;
}
/* A CUT STRUCK FROM A STAND keeps its own footwork (anim/cut-feet.js) to its end: the key tapped with it, to pick its side, no
   longer sets the running stride going under it. Only a key held on, that really sets him off, hands the feet to the stride. */
function standingCut(dt, speed, GS){
  const sw = player.atkT > 0 && player.grounded && !player.flip ? player.swing : null, O = player._ownCut || (player._ownCut = { sw: null, on: false, t: 0 });
  if (!sw){ O.sw = null; O.on = false; return false; }
  if (O.sw !== sw){
    const was = O.on; O.sw = sw; O.t = 0; O.on = was || (GS.w || 0) < CUT_FEET.own.share;
    if (O.on && !was && GS.w > 0.3) releaseFooting();   // (caught between the two: the feet go on from where they are seen)
  }
  O.t = speed > CUT_FEET.own.speed ? O.t + dt : 0;
  if (O.t > CUT_FEET.own.held) O.on = false;
  return O.on;
}
const LEAP_LEGS = [[-1.4, 1.75, -0.08, 0.3], [-0.8, 1.6, 0.08, 0.45]];   // a leaping cut's knees, L and R: hip, knee, roll, ankle
const IDLE_SHIFT = { x: 0.032, roll: 0.045 };   // the standing weight shift: how far the hips drift (m) and tip (rad)
function animateLegsAndTorso(dt, dr, R, planted, POSE){
  const vis = player.vis;
  /* ================= rig animation ================= */
  // (a blow's shove isn't the legs' doing: while reeling the footing steps to catch the body instead of running it out)
  const shoved = player.flinchT > 0 ? 0 : 1;
  const tvx = player.moveVel.x + player.vel.x * shoved, tvz = player.moveVel.z + player.vel.z * shoved;
  const hSpeed = Math.hypot(tvx, tvz);
  // PER-STANCE GAIT — same skeleton, different run: FAST is light & high-kneed, STRONG is long & planted, the Mando heavy
  const gait0 = (isGunner() || !stance().gait) ? MANDO_GAIT : stance().gait;
  // a GUARD WALK (data/poses.js FOOTWORK walk): moving with the guard up (RMB), a stance that names one keeps its own
  // footing in the stride: shorter, lower steps on the stance's width and stagger, so the feet stay in the stance
  const GW = planted && POSE.walk && (!isGunner() || player.weapon === 'fists' || player.weapon === 'darksaber') ? POSE.walk : null;   // (a gunner aiming a blaster walks its own way)
  const gw = player._guardWalk = dr(player._guardWalk || 0, GW ? 1 : 0, 8);
  const WK = GW || player._guardWalkLast || null;
  if (GW) player._guardWalkLast = GW;
  const gait = WK && gw > 1e-3 ? { ...gait0, amp: (gait0.amp || 1) * lerp(1, WK.amp ?? 1, gw), lift: (gait0.lift || 1) * lerp(1, WK.lift ?? 1, gw), mcLift: lerp(1, WK.lift ?? 1, gw) } : gait0;
  // the stride clock runs on distance travelled (anim/gait.js); it also sets player.runPhase for the arms and twist
  landStride();   // (running on out of a jump: the first step is the landing)
  const RC = isGunner() ? null : runningCut(dt), GS = advanceGait(dt, hSpeed, gait, RC && !(player._ownCut && player._ownCut.on) ? RC : null);
  if (!isGunner() && restingOut()) GS.w = 0;   // (out of a dash with the key let go: he skids to a stand, he doesn't run it out)
  const cutRun = !isGunner() && standingCut(dt, hSpeed, GS) ? (GS.w = 0, null) : RC && GS.w > 0 ? RC : null;   // (a cut on the run: its feet are anim/cut-stride.js's)
  const ph = player.runPhase;
  const inten = clamp(hSpeed / CFG.player.speed, 0, 1.2);

  // TOUCHDOWN — the knees soak a landing (harder falls sink deeper), then spring back up
  const AIR = stepAir(dt, R);   // the jump: which leg drives, where he is in it (anim/air.js)
  if (player.grounded && player._wasGrounded === false){
    const LS = landingStyle();   // Djem So sinks deep and rises slow; Ataru lands soft and springs straight back up
    player.landDur = JUMPS.land.time / (LS.spring || 1);
    player.landT = player.landDur; player.landAmt = clamp(landDepth(hSpeed) + (player.landDip || 0) * 0.8, 0, 1) * (LS.depth || 1);
    if (player.npc && !player.slamming) downFx(player.group.position, player.landAmt * 0.6, player.moveVel);   // a hero the game plays: the floor's dust at his feet (yours: player/locomotion.js)
  }
  player._wasGrounded = player.grounded;
  if (player.landT > 0) player.landT -= dt;
  const landU = player.landT > 0 ? 1 - player.landT / player.landDur : 1;
  // the knees give at once and he rises back slowly, folded forward over his feet
  const land = player.landT > 0 ? landCurve(landU) * player.landAmt : 0;
  player._land = land;
  player._landPitch = land * JUMPS.land.tip * (1 - 0.6 * GS.w);
  const flying = AIR.on && !mandoAir() && !player.flip && !player.slamming && !player.airDive && !player.hang && !player.mantle && !player.ride && !player.jetActive && !player.hovering && !player.boosting && !player.gliding && !player.airCut && !player._wall;
  // hips: crouch lowers the center of gravity per stance; on the move they sit lower and dip at each footfall
  // (set before the legs, which are solved down from here)
  const sink = planted && !isGunner() && saberPose.live && !(player.atkT > 0) ? saberPose.sink : 0;   // a guard that drops the base (data/poses.js sink)
  const gwm = gw * GS.w;   // (a guard walk stands a little taller than the stance, on its walk.crouch share, and drops half the guard's sink)
  // the body behind a cut (anim/swing-body.js): the feet keep the stance's shape under it, and the hips sink and reach
  const SB = withCast(swingBody(dt, FORM_OF[G.stance] || 'niman', GS.w)), hold = planted ? 1 : SB.keep;
  player._crouch = dr(player._crouch || 0, (hold && !planted ? POSE.crouch * hold : planted ? POSE.crouch * lerp(1, WK && WK.crouch != null ? WK.crouch : 1, gwm) - sink * (1 - 0.5 * gwm) : 0) - coverCrouch(), 10);
  const runsOn = player.flip ? runningOn() : 1; player._runsOn = player.flip ? runsOn : 0;   // (a dash he runs on out of ends at the height he runs at: anim/dash-feet.js)
  R.hips.position.y = DIM.hipY + (player._crouch - (player._swingDrop || 0) - SB.sink - land*JUMPS.land.drop) * LEG_SCALE - (player._agiDrop || 0)   // (a slide or a kneel folds the legs under him: its drop is the body's own)
                      + (player.grounded ? lerp(0.05, gaitHipOffset(GS, gait), runsOn) : 0.05);
  // a foot standing lower than the body (off a step, one foot down from a crate) needs the hips to come down to it
  const fd = player.grounded && !player.flip && player._footDrop ? Math.min(0, player._footDrop[0], player._footDrop[1]) : 0;
  player._hipSink = dr(player._hipSink || 0, fd * GAIT.hipSink / 1.18, 14);
  R.hips.position.y += player._hipSink;
  // the captured stride's pelvis (anim/mocap.js): it bobs, sways, surges and rolls over each stance foot, turning with
  // the legs. Set before the legs, which are solved in its frame. Fades out with the gait
  const B = GS.body && player.grounded && !player.flip ? GS.body : null, bw = B ? GS.w : 0;
  const W = player._weight, ffx = Math.sin(player.faceYaw), ffz = Math.cos(player.faceYaw);
  if (hSpeed > 1e-3){ GS.dx = tvx / hSpeed; GS.dz = tvz / hSpeed; }   // (stopped: the way he was going)
  const goF = (GS.dx ?? ffx)*ffx + (GS.dz ?? ffz)*ffz, goR = (GS.dx ?? ffx)*(-ffz) + (GS.dz ?? ffz)*ffx;
  // SIDEWAYS the hips turn to the way he is going and the trunk stays on its target (the waist undoes their turn: model/rig.js)
  const guardHeld = gw > 0.5;   // (a guard walk keeps its stance square under it)
  const hipTurn = turnHips(W, dt, goF, goR, !!GS.body && player.grounded && !player.flip && hSpeed > 0.8 && !guardHeld && !player._wall) * GS.w;
  GS.side = Math.abs(Math.sin(Math.atan2(goR, goF) - hipTurn)) * (guardHeld ? 1 : 0.9);   // (what is left of the crossing over)
  // the weight dropping onto the leading foot in a stop, and low over the driving one in a start
  const sit = STRIDE_FEEL.brake.sit * W.b + STRIDE_FEEL.start.sit * W.s;
  R.hips.position.y -= player.grounded ? sit * runsOn : 0;
  player._hipGive = player.flip && player.grounded ? Math.max(land * JUMPS.land.drop * LEG_SCALE, (0.05 - gaitHipOffset(GS, gait) + sit) * runsOn) : 0;   // (how much of that a keyed move lets show: anim/acro.js)
  const calm = player._mcCalm = player.walking ? GAIT.walkSway : 1;   // walk mode keeps the hips level
  // a cut moves the weight (set by the swing last frame): back onto the rear foot in the wind-up, through onto the front
  // one in the strike, the feet staying planted while the hips travel over them
  const SH = player._swingHip;
  // a stance can carry its weight off centre (FOOTWORK shift/sit: Jar'Kai's mixed-grip side lunge, onto the right knee)
  // (stepping out of it, a guard walk carries only `walk.shift` of that lean, or the far leg would buckle under it)
  const offC = planted ? lerp(1, WK && WK.shift != null ? WK.shift : 1, gw * GS.w) : 0;
  const fwX = (POSE.shift || 0) * offC, fwZ = -(POSE.sit || 0) * offC;
  // STANDING STILL the weight drifts slowly from foot to foot (never quite a rhythm: two slow waves), the hip over the
  // loaded leg riding up, so a hero stood waiting is never a statue. Fades in after a moment still, out at once on a move
  const LF = !isGunner() && !player.holstered && !player.blockHeld && !G.cutscene ? STANCE_LIFE[FORM_OF[G.stance]] : null;
  const still = planted && hSpeed < 0.15 && player.grounded && !player.flip && !(player.atkT > 0) && !(player.meleeT > 0);
  const idk = player._idleK = dr(player._idleK || 0, still ? 1 : 0, still ? 1.2 : 10);
  const wv = LF ? 6.283 / LF.slow : 0.47, wsh = idk * (LF ? LF.shift : 1) * (Math.sin(G.gt * wv) * 0.8 + Math.sin(G.gt * wv * 0.41 + 1.3) * 0.35);
  if (LF && idk > 0.01) R.hips.position.y -= idk * LF.bob * (0.5 - 0.5 * Math.cos(G.gt * 6.283 * LF.quick)) * LEG_SCALE;
  player._idleShift = idk > 0.001 ? { x: wsh * IDLE_SHIFT.x, roll: wsh * IDLE_SHIFT.roll } : null;   // (anim/footing.js keeps the feet planted under it)
  R.hips.position.x = dr(R.hips.position.x, (B ? B.sway * bw * calm : 0) + (SH ? SH.x : 0) + SB.x + fwX + wsh * IDLE_SHIFT.x, 20);
  R.hips.position.z = dr(R.hips.position.z, (B ? B.surge * bw : 0) + (SH ? SH.z : 0) + SB.z + fwZ, 20);
  player._hipOff = player._hipOff || { x: 0, z: 0 }; player._hipOff.x = dr(player._hipOff.x, (SH ? SH.x : 0) + SB.x, 20); player._hipOff.z = dr(player._hipOff.z, (SH ? SH.z : 0) + SB.z, 20);
  R.hips.rotation.x = dr(R.hips.rotation.x, (B ? B.pitch * bw : 0) + player._landPitch + (flying ? airTip() : 0), 20);
  R.hips.rotation.z = dr(R.hips.rotation.z, (B ? -B.roll * bw * calm : 0) + wsh * IDLE_SHIFT.roll, 20);
  R.hips.rotation.y = dr(R.hips.rotation.y, B ? B.yaw * bw * (1 - 0.5 * W.rev) + hipTurn : flying ? airTurn() : 0, 24);
  // (the trunk keeps square over them: the swing of his shoulders is laid on after the arms, and only while his hands are free)
  player._hipRoll = dr(player._hipRoll || 0, B ? -B.roll * bw * calm : 0, 20);
  R.waist.rotation.set(0, -R.hips.rotation.y, -player._hipRoll);
  palmHips(R, vis);   // an unarmed blow has the hips where it wants them (anim/palms.js)
  litMeleeHips(R);
  player._legIK = player._airToes = null;   // set below while the feet are solved onto the floor (ankle angles per leg)
  // legs: stride + knee lift (+ knee = the shin folds back, a real knee bend); the Jedi's air, flip and dive legs come from anim/agility.js
  if (!isGunner() && jediAirLegs(dt, dr, R)){
    // posed: jump phases, Force leap and glide, flip tuck/pike/layout, slam dive
  } else if (isGunner() && gunnerAgilityLegs(dt, dr, R)){
    // posed: the gunners' wall-run stride and ledge hang
  } else if (player.grounded && !player.flip){
    const lead = POSE.lead * hold;   // bladed/staggered footing when planted, neutral when moving
    // a swing steps into the cut: the off-side foot drives forward, the back leg loads
    const step = (player._swingDrop || 0) * 2.2;
    // the stance's own leg shape and width (feet splay for the wide STRONG guard, stay close for FAST; a heavy landing
    // spreads them): standing, the footing (anim/footing.js) keeps the feet planted and steps them to this shape
    // (a cut's own reach, SB.step: the front thigh out over a bent knee, the back leg stretched behind)
    const st = step + SB.step;
    // (Makashi's sword foot leads, so there it is that one that lunges: a lead below 0)
    const al = Math.abs(lead), front = [-al - st - land*0.5, st*0.8 + land*0.95], rear = [al + step*0.6 + SB.step*0.5 - land*0.35, step*1.1 + SB.step*0.35 + land*0.8];
    const still = POSE.lead < 0 ? [...rear, ...front] : [...front, ...rear];
    // (a cut's feet go where the stance has them as the blade lands, not where it has them this frame: anim/cut-feet.js)
    let shape = null;
    if (!isGunner() && player.atkT > 0 && player.swing && player.swing.anim){
      const s2 = (player._swingDropHit || 0) * 2.2, h2 = s2 + SB.hit, L2 = al || Math.abs(POSE.lead) * (SB.keep || hold);
      shape = [-L2 - h2, h2 * 0.8, L2 + s2 * 0.6 + SB.hit * 0.5, s2 * 1.1 + SB.hit * 0.35];
    }
    player._toeOut = isGunner() ? 0 : (POSE.back || 0) * hold * (POSE.lead < 0 ? -1 : 1);   // (the rear foot turned out: anim/footing.js)
    const lsp = land * (landingStyle().splay || 0);
    const splay = [-POSE.splay * hold - lsp, POSE.splay * hold + lsp];
    // moving: the planted-foot gait (anim/gait.js); the two blend by speed
    // (stopping hard, a Jedi's stand has them at once: it goes on from just where they are, and the fading stride would only drag them back)
    const hard = player._stopHard = !isGunner() && (W.b > 0.3 && (!player._steered || GS.w < 0.9) || !!player._stopHard && !player._steered && GS.w > 0), w = cutRun || hard ? 0 : GS.w; player._feetRun = GS.w > 0 && !(w > 0);
    if (hard && player._feetMix > 0) refoot(R);   // (from where both of them together had them)
    player._feetMix = w;
    let gaitA = null;
    if (w > 0){
      // a guard walk's feet keep to the stance's tracks: where the footing would stand them, less the plain hip line
      let base = null;
      if (WK && gw > 1e-3){
        const kb = (WK.base ?? 1) * gw, legs = [[-lead, 0, splay[0], -1], [lead, 0, splay[1], 1]];
        base = legs.map(([h, kn, r, side]) => { const q = restLocal(h, kn, r, side, _gwV); return [(q.x - DIM.hipX * side) * kb, q.z * kb]; });
      }
      gaitA = gaitLegs(GS, goF, goR, R, vis, base, hipTurn, W.rev);
      gaitA[0][0] -= step; gaitA[0][1] += step*0.8; gaitA[1][0] += step*0.6; gaitA[1][1] += step*1.1;
    }
    else releaseGait(GS);
    let idleA = null;
    // a gunner's cut that leaps (the Darksaber's): off the ground the knees come up under him, and the feet are let go to
    // land where he does, instead of the ground's lunge carried through the air (a Jedi's: anim/cut-feet.js)
    const hopK = isGunner() && player.atkT > 0 && player.swing && player.swing.anim && player.swing.anim.hop > 0.2 ? THREE.MathUtils.smoothstep(vis.position.y, 0.12, 0.6) : 0;
    player._legHop = hopK;
    if (w > 0.5 || hopK > 0.5) releaseFooting();   // (the stride has the feet: the stand picks them up from where it leaves them)
    if (w < 1) idleA = footingLegs(dt, R, vis, still, splay, shape, cutRun);
    else releaseFooting();
    // the solved angles are exact (no damping lag, or a planted foot would skate); coming down out of the air eases in
    // (not a Jedi's stand, which takes his boots from where they come down: eased in they went a hand's width through the floor as his knees gave)
    GS.inT = !isGunner() && w < 0.5 ? 1 : Math.min(1, (GS.inT || 0) + dt * 10);
    const k = Math.max(GS.inT, Math.min(1, dt * 14));
    player._legIK = [R.legL, R.legR].map((L, i) => {
      const g = gaitA && gaitA[i], f = idleA && idleA[i];
      const mix = j => lerp(g && f ? lerp(f[j], g[j], w) : (g || f)[j], LEAP_LEGS[i][j], hopK);
      L.hip.rotation.x  += (mix(0) - L.hip.rotation.x) * k;
      L.knee.rotation.x += (mix(1) - L.knee.rotation.x) * k;
      L.hip.rotation.z  += (mix(2) - L.hip.rotation.z) * k;
      L.ank.rotation.y  += ((f ? f[4] * (1 - w) : 0) - L.ank.rotation.y) * k;   // a locked foot keeps its heading
      if (!isGunner()) L.hip.rotation.y += ((f ? f[6] * (1 - w) : 0) - L.hip.rotation.y) * k;   // ...and the knee goes out over the toes
      if (!isGunner()) L.ank.rotation.z += ((f && f[5] ? f[5] * (1 - w) : 0) - L.ank.rotation.z) * k;
      return mix(3);
    });
  } else if (player.boots && bootsLegs(dt, R, dr)){ /* BOOTS FIRST (anim/boots.js) */
  } else if (mandoAir()){
    mandoAirLegs(dt, R);   // hanging under the pack, laid out on the boost, or a long way to fall (anim/mando-motion.js)
  } else if (player.airDive){
    // PRONE flight — legs DEAD STRAIGHT and in line with the torso so the whole body reads as one long flat plank.
    // Forward superman: legs trail straight back (hip ~0). Reclined back-fall: feet kick out front.
    const backFall = player.airDive === 3;
    R.legL.hip.rotation.x  = dr(R.legL.hip.rotation.x,  backFall ? -0.6 : 0.0, 10);
    R.legR.hip.rotation.x  = dr(R.legR.hip.rotation.x,  backFall ? -0.5 : 0.0, 10);
    R.legL.hip.rotation.z  = dr(R.legL.hip.rotation.z,  0.04, 10);   // a hair of splay so the legs read as two, not one
    R.legR.hip.rotation.z  = dr(R.legR.hip.rotation.z, -0.04, 10);
    R.legL.knee.rotation.x = dr(R.legL.knee.rotation.x, 0.04, 10);
    R.legR.knee.rotation.x = dr(R.legR.knee.rotation.x, 0.04, 10);
  } else if (isGunner() && flying){
    poseLegs(R, dr, airLegs(isTrooper() ? MANDO_AGILITY.hop.trooper : MANDO_AGILITY.hop.tuck), 1, 22);   // a plain jump or fall, jets off
  } else if (isGunner() && !player.grounded){
    // UPRIGHT JETPACK — legs hang loose under the pack, one a touch ahead of the other, trailing as you lean
    const trail = (player._airLean || 0) * 0.6;
    R.legL.hip.rotation.x  = dr(R.legL.hip.rotation.x,  -0.06 + trail + Math.sin(G.gt * 1.3) * 0.04, 6);
    R.legR.hip.rotation.x  = dr(R.legR.hip.rotation.x,   0.14 + trail, 6);
    R.legL.knee.rotation.x = dr(R.legL.knee.rotation.x, 0.22 + trail * 0.5, 6);
    R.legR.knee.rotation.x = dr(R.legR.knee.rotation.x, 0.42 + trail * 0.6, 6);
  } else {
    R.legL.hip.rotation.x  = dr(R.legL.hip.rotation.x,  -0.5, 8);
    R.legR.hip.rotation.x  = dr(R.legR.hip.rotation.x,  -0.35, 8);
    R.legL.knee.rotation.x = dr(R.legL.knee.rotation.x, 1.0, 8);
    R.legR.knee.rotation.x = dr(R.legR.knee.rotation.x, 0.9, 8);
  }
  if (!player._legIK){
    releaseFooting(); releaseGait(GS); GS.inT = 0;
    if (!isGunner()) for (const L of [R.legL, R.legR]){ L.ank.rotation.z = dr(L.ank.rotation.z, 0, 12); L.hip.rotation.y = dr(L.hip.rotation.y, 0, 12); }
    R.legL.ank.rotation.y = dr(R.legL.ank.rotation.y, 0, 12); R.legR.ank.rotation.y = dr(R.legR.ank.rotation.y, 0, 12);
    if (isGunner() && !player.airDive && !flying && !mandoAir()){
      R.legL.hip.rotation.z = dr(R.legL.hip.rotation.z, 0, 9);
      R.legR.hip.rotation.z = dr(R.legR.hip.rotation.z, 0, 9);
    }
  }
  // ANKLES — feet stay planted flat on the ground under the leg angles; in the air the toes point
  // (on the ground the solver sets them: flat under a planted foot, heel strike and toe-off in the stride)
  [R.legL, R.legR].forEach((L, i) => {
    if (player._legIK) L.ank.rotation.x += (player._legIK[i] - L.ank.rotation.x) * Math.min(1, GS.inT + dt * 14);
    else L.ank.rotation.x = dr(L.ank.rotation.x, player._airToes ? player._airToes[i] : 0.45, player._airToes ? 22 : 14);
  });
  // The armed E pose uses a chamber/extension/recoil contour over the existing
  // stance. Keep the supporting leg's IK; a free-hand strike leaves both feet.
  if (!isGunner() && player.holstered) palmLegs(dt, R, vis);
  else if (!isGunner()){
    if (!(player.atkT > 0)) R.torso.rotation.x = dr(R.torso.rotation.x, 0, 12);
    litMeleeLegs(R);
  }
  // robe flare with speed
  R.skirt.rotation.x = dr(R.skirt.rotation.x, 0.13 * inten, 8);   // Jedi-only robe (hidden for the Mando)
  R.skirt.rotation.z = dr(R.skirt.rotation.z, Math.sin(ph) * 0.05 * inten, 8);
  // robe FLARE reads the stance silhouette: wide for DJEM SO, slim for ATARU (relaxes toward neutral while running)
  const skirtW = planted ? (POSE.width || 1) : 1;
  R.skirt.scale.x = dr(R.skirt.scale.x, skirtW, 7);
  R.skirt.scale.z = dr(R.skirt.scale.z, skirtW, 7);
  // breathing — z-lunge and torso twist relax here; the swing block overrides them when active
  // idle breathing + a stride-synced run bob (two dips per stride at the footfalls) — STRONG stomps heaviest, FAST springs lightest
  const life = !isGunner() && !player.holstered ? STANCE_LIFE[FORM_OF[G.stance]] : null, lung = life ? Math.sin(G.gt * 6.283 * life.pace) * life.breath : Math.sin(G.gt * 1.7);
  R.torso.position.y = DIM.torsoY + lung * 0.012 - Math.abs(Math.sin(ph)) * 0.05 * inten * (gait.bob || 0.35);
  R.torso.position.z = dr(R.torso.position.z, 0, 11);
  R.torso.rotation.y = dr(R.torso.rotation.y, 0, 11);
  // the master's gaze tracks the camera even when the body doesn't
  const lookDiff = wrapAngle(G.yaw - player.faceYaw);
  // a side-on guard (saberPose.gaze, data/poses.js) turns the head back against the chest and hips so the eyes stay on the foe
  // ...and through a cut the eyes stay on what he is cutting at while the shoulders go round under them
  const cutting = !isGunner() && saberPose.live && player.atkT > 0 && player.swing, eyes = cutting && !player.flip && !(player.swing.anim && player.swing.anim.spin) && !player.swing.back;
  const gaze = eyes ? clamp(-chestTurn(vis, R, player.swing.spin && player.swing.spin.turns ? player.swing.spinOff || 0 : 0) * EYES.cut, -EYES.neck, EYES.neck)
    : !isGunner() && saberPose.live && !cutting ? saberPose.gaze * (R.chest.rotation.y - hipsCarry() + R.torso.rotation.y) : 0;
  const round = isGunner() || eyes ? 0 : lookBehind();   // (over his shoulder, at what the staff is laid back against: jedi/two-blades.js)
  if (round) R.head.rotation.y = dr(R.head.rotation.y, clamp(round - R.chest.rotation.y, -BACK_GUARD.look, BACK_GUARD.look), 13);
  else if (!player.backRun) R.head.rotation.y = dr(R.head.rotation.y, clamp(lookDiff, -0.7, 0.7) * MIRROR - gaze, eyes ? EYES.rate : 10);   // (running away: anim/guns.js turns it to the target)
  if (!isGunner()){ R.head.rotation.x = dr(R.head.rotation.x, 0, 9); R.head.rotation.z = dr(R.head.rotation.z, 0, 9); }   // JEDI level head, tipped to neither side; the Mando pose drives its own head pitch and roll (don't fight it)
  return { ph, inten, gait };
}

/* A HEAVY IN ANOTHER HOLD (data/swing-weight.js grip, jedi/weight.js regrip): from the moment it commits until its
   follow-through, the hilt is turned over into the heavy's grip; after that (or a cancel, a clash) it turns back to the
   form's own. anim/saber.js applySaberPose eases the turn. */
let regripped = false;
function regripHilt(held, grip){
  const r = held && held.root, sw = player.atkT > 0 && player.swing;
  if (!r || r.userData.dual) return;
  const on = !!(sw && sw.regrip && !sw.recoil && !(sw.anim && sw.t / sw.dur > sw.anim.tf));
  if (on){ r.userData.gripTo = sw.regrip === 'reverse' ? 0 : Math.PI; regripped = true; }
  else if (regripped){ r.userData.gripTo = grip === 'reverse' ? 0 : Math.PI; regripped = false; }
}

// Arms: saber swings, guard/parry, idle and run carriage.
// Bladed weapons (the Jedi saber in either grip, the Mando's darksaber) are posed by anim/saber.js from the guards
// and swing keyframes in data/poses.js; Force gestures, Mend and Judgement stay plain joint poses here.
function animateArms(dt, dr, vis, R, ...rest){
  if (isGunner()) return poseArms(dt, dr, vis, R, ...rest);
  hipsTurnOff(vis, R);   // (the hips' share of the last frame's turn: anim/hips-turn.js)
  poseArms(dt, dr, vis, R, ...rest);
  hipsTurnEnd(dt, vis, R);
}
function poseArms(dt, dr, vis, R, st, planted, moving, ph, inten, gait){
  const held = heldBlade();
  const form = FORM_OF[isGunner() ? 'darksaber' : G.stance] || 'niman';
  const grip = form === 'darksaber' ? 'regular' : heldGrip();
  regripHilt(held, grip);
  const dfl = player.deflectAnim;
  if (dfl){ dfl.t += dt; if (dfl.t >= dfl.dur || !held) player.deflectAnim = null; }
  if (player.atkT > 0){
    // saber swing: the keyframed cut for this form, grip and direction
    const sw = player.swing;
    player._runK = 0;   // (out of a cut the arms go into the run loosely, as they do setting off: anim/runs.js)
    // BITE — when the blade meets a body it drags for an instant (the cut has to go THROUGH something), then carries on
    const sdt = sw.bite > 0 ? dt * BITE.slow : dt;   // (how long: the form's own, data/poses.js SWING_STYLE bite)
    if (sw.bite > 0) sw.bite -= dt;
    if (sw.recoil){
      // RECOIL — the cut met a ready blade (jedi/clash.js): it runs backwards along its own arc, fast, then hands the
      // blade back to the guard
      const rc = sw.recoil; rc.t += dt;
      const q = Math.min(1, rc.t / rc.dur);
      sw.t = rc.from - rc.back * (1 - (1 - q) * (1 - q));
      player.atkT = q < 1 ? Math.max(1e-3, rc.dur - rc.t) : 0;
    } else {
      let wdt = strikeFrame(sw, swingStep(sw, player.still && sw.struck ? sdt * CLEAR.draw : sdt));   // a held cut waits in its chamber, a light one runs quicker, a heavy slower (jedi/weight.js)
      if (sw.stay && sw.anim){ const left = sw.anim.ts * sw.dur + 1e-3 - sw.t; if (wdt >= left){ wdt = Math.max(0, left); sw.held = true; } }   // (stopped an inch from them, for as long as it is held there: game/held-strike.js)
      player.atkT -= wdt;
      sw.t += wdt;
    }
    // (no blade in hand — e.g. the weapon was swapped mid-swing — just run the swing's clock out)
    const cue = held ? swingPose(R, held, sw.regrip || grip, form, sw) : { k: Math.min(1, sw.t / sw.dur), env: 0, cut: 0, spin: 0, hop: 0, drop: 0 };
    // the body turns with the blade; a finisher spins all the way round (Ataru leaps into it)
    const turn = Math.sign(sw.pat.yT - sw.pat.yF) || 0, rises = isGunner() ? 0 : CUT_FEET.leap.over;
    // a cut that flows out of the last one starts from that one's body turn, hop and drop and eases out of them by
    // its chamber, so a linked string never snaps back to square between strokes
    if (!sw.body) sw.body = { ry: Math.atan2(Math.sin(vis.rotation.y), Math.cos(vis.rotation.y)), py: vis.position.y, drop: player._swingDrop || 0 };
    const hk = sw.heavy ? 1 : sw.weigh === 'pending' ? (sw.drawK || 0) : 0, HA = sw.anim;
    const hw = !hk || !HA ? 0 : cue.k < HA.go ? cue.k / HA.go : cue.k < HA.ts ? 1 - (cue.k - HA.go) / (HA.ts - HA.go) : 0;
    const heavyE = hk * easeInOut(clamp(hw, 0, 1));   // how wound up a heavy is right now (0 once it strikes)
    const tc = (sw.anim && sw.anim.tc) || 0.25, inB = cue.k < tc ? 1 - easeInOut(cue.k / tc) : 0;
    // captured (anim/mocap.js): the hips lead the cut and the shoulders whip through after them
    const MC = MOCAP_ON && sw.anim && !cue.spin ? mocapCut(cue.k, sw.anim.tc, sw.anim.ts, sw.anim.tf) : null;
    if (!player.flip){
      if (cue.spin) vis.rotation.y = easeInOut(cue.cut) * Math.PI * 2 * cue.spin * -(cue.side || 1);
      else vis.rotation.y = (MC ? MC.turn * st.twist * turn * 0.75 : cue.env * st.twist * turn * 0.55) * (sw.heavy ? HL.turn : 1) * (sw.split ? SPLIT_GUARD.turn : 1);   // (a heavy turns through harder, and he stays squarer with the other saber on guard)
      if (cue.hop > rises){
        const [a, b] = isGunner() || !sw.anim ? [0, 1] : leapSpan(sw), u = clamp((cue.k - a) / (b - a), 0, 1);
        vis.position.y = isGunner() || sw.finBeat ? Math.sin(Math.PI * cue.k) * cue.hop : 4 * u * (1 - u) * cue.hop;
      }
      else if (cue.hop && cue.k < strikeAt(sw)) vis.position.y = Math.sin(Math.PI * cue.k / strikeAt(sw)) * cue.hop;   // (too low for a leap: he rises into the blow, over his feet, and comes down with it)
      vis.rotation.y += sw.body.ry * inB;
      // HEAVY (jedi/weight.js): drawn back, the body winds away from the cut and sinks onto the back leg; the wind-up
      // lets go through the stroke (data/swing-weight.js look)
      if (heavyE > 0 && !cue.spin) vis.rotation.y -= (turn || 1) * HL.coil * heavyE;
      vis.position.y += sw.body.py * inB;
      // (the rig is mirrored: a cut to the right is a CLOCKWISE turn seen from above, which is a negative yaw)
      // SPIN-IN (data/poses.js SWING_SPINS): whole turns laid over the cut that settle square as the blade reaches the strike.
      // A clash recoil lets the turn go instead of running it backwards.
      if (sw.spin && sw.spin.turns){
        const TAU = Math.PI * 2, p = clamp(cue.k / ((sw.anim && sw.anim.ts) || 0.4), 0, 1);
        sw.spinOff = sw.recoil ? (sw.spinOff || 0) * Math.max(0, 1 - dt * 14) : TAU * sw.spin.turns * -(cue.side || 1) * (p - Math.sin(TAU * p) / TAU);
        vis.rotation.y = Math.atan2(Math.sin(vis.rotation.y + sw.spinOff), Math.cos(vis.rotation.y + sw.spinOff));
      }
    }
    // the body LOADS into the chamber (weapon shoulder drawn back) and THROWS its weight through the strike: the
    // shoulder reaches and the knees give, harder for a riposte; a spin or a leap carries its own body
    const coil = (cue.coil || 0) + (sw.drawK || 0) * (cue.k < ((sw.anim && sw.anim.ts) || 0.4) ? 0.7 : 0), drive = (cue.drive || 0) * (sw.heavy ? 1.3 : 1);   // a drawn heavy loads deeper and drives harder
    R.torso.position.z = dr(R.torso.position.z, (drive * 0.17 - coil * 0.06) * (sw.riposte ? 1.5 : 1), 30);
    R.torso.rotation.x = dr(R.torso.rotation.x, drive * 0.1 - coil * 0.05, 24);
    if (!player.flip && (!cue.hop || cue.hop <= rises && cue.k >= strikeAt(sw)) && player.grounded) vis.position.y = dr(vis.position.y, -0.07 * drive - HL.sink * heavyE, 26);
    R.torso.rotation.y = dr(R.torso.rotation.y, MC ? MC.chest * 0.22 * (turn || 1) : 0, MC ? 30 : 12);
    vis.rotation.x = dr(vis.rotation.x, saberPose.lean + player._swingBody.lean, 14);
    if (!isGunner()) R.torso.rotation.z = dr(R.torso.rotation.z, player._swingBody.roll, 24);
    player._swingDrop = cue.drop * cue.env + sw.body.drop * inB; player._swingDropHit = cue.drop * Math.sin(Math.PI * ((sw.anim && sw.anim.ts) || 0.3));
    // WEIGHT — the hips shift toward the chamber side and back as the blade loads, then across and forward through the
    // strike, and settle as it recovers (data/poses.js SWING_STYLE.weight); a hop or a flip carries its own body
    const wt = (SWING_STYLE[form] || SWING_STYLE.niman).weight || 0, shift = (cue.drive || 0) - (cue.coil || 0);
    player._swingHip = player.grounded && !player.flip && !cue.hop ? { x: shift * (cue.side || 1) * wt * 0.6, z: shift * wt } : null;
    // the arms last, on the body as it stands this frame, the blade brought onto what the crosshair is on
    if (held){
      if (!player.npc && !sw.back && (!sw.finBeat || sw.finDirection || sw.fin.rail) && !cue.spin && !player.flip && sw.anim){
        const M = MC ? mocapCut(sw.anim.ts, sw.anim.tc, sw.anim.ts, sw.anim.tf) : null, FM = SWING_STYLE[form] || SWING_STYLE.niman;
        // (how far the hips, and the shoulders on them, still have to turn, what is left of a spin-in with it; the rig is mirrored inside `vis`,
        // so there the hips' turn counts the other way)
        const hips = (M ? M.turn * st.twist * turn * 0.75 * (sw.heavy ? HL.turn : 1) : 0) - vis.rotation.y;
        const chest = (M ? M.chest * 0.22 * (turn || 1) : 0) + sw.anim.keys[1].twist * FM.twist - R.torso.rotation.y - saberPose.twist;
        steerCut(R, sw.regrip || grip, sw, sw.finBeat ? finisherCutPoint(sw) : cutPoint(sw), chest - Math.atan2(Math.sin(hips), Math.cos(hips)), 0.075, 0.13 * (sw.riposte ? 1.5 : 1));
      }
      applySaberPose(R, held, true, dt);
      if (!isGunner()){ const whirl = cue.spin || player.flip; hipsTurnOn(dt, vis, R, whirl ? 0 : (HIPS.forms[form] ?? HIPS.cut) * (1 - 0.5 * inten * (moving ? 1 : 0)), true, sw.spin && sw.spin.turns ? sw.spinOff || 0 : 0); }
      if (sw.finBeat && sw.fin.rail && !player.npc) { if (sw.stay && sw.anim) sw.anim.fix = null; railCut(R, held, sw, finisherCutPoint(sw), bladeSegment); }   // (held there: it goes with them as they move)
    }
    // CONTACT — the cut lands on what the blade actually sweeps through this frame (jedi/bladehit.js), during the
    // stroke itself (not the chamber or the follow-through); the strike point still runs the swing's one-off effects
    if (held){
      // (a spin-in doesn't cut until the body has come round to face the strike)
      const spun = sw.spin && sw.spin.turns && cue.k < ((sw.anim && sw.anim.ts) || 0.4) * 0.8 && !sw.finBeat;
      // (a stand-in, a hero the game plays itself: player/stand-in.js, lands its cuts its own way, at the strike below)
      const touched = player.npc ? null : sweepBlade(sw, !sw.recoil && !sw.stay && !(sw.split && sw.split.hand === 'main') && !spun && cue.k >= ((sw.anim && sw.anim.tc) || 0.25) * 0.6 && cue.k <= 0.92 && !sw.drawing);
      if (touched && touched.length && !sw.noHit){ sw.drag = null; applySwingDamage(sw.step, touched); sw.bite = Math.max(sw.bite || 0, biteOf(form) * (sw.drag ?? 1)); }   // (drag: by what they wear, data/armor-bite.js)
      // JAR'KAI: the off hand's follow-up cuts on its own beat (anim/saber.js saberPose.offLive)
      if (held.off && !player.npc){
        const offT = sweepOffBlade(sw, saberPose.offLive && !spun && !sw.noHit);
        if (offT && offT.length){ sw.drag = null; applyOffBladeHit(offT); sw.bite = Math.max(sw.bite || 0, biteOf(form) * 0.6 * (sw.drag ?? 1)); }
      }
    }
    // (a finisher's blow is struck by its beat, not by the blade's sweep, and holds the whole fight on that frame: never before the blade is there)
    // (...and on rails it falls on the strike's own frame, with the blade in him: jedi/bladehit.js finMeets. One that hasn't met him by then
    // has the first of its follow-through to; he fell or was thrown if it never does, and it isn't waited for long)
    const wait = sw.finBeat && sw.fin.rail && sw.anim && held && !sw.finMet && !(sw.fin.e && sw.fin.e.dead) ? (sw.anim.tf - sw.anim.ts) * FINISHER.rail.wait : 0;
    const landed = cue.k >= strikeAt(sw, form) + wait - (sw.finBeat ? 0 : 0.04);   // (a frame or two before the strike key: the blade is on its way through the front)
    if (sw.stay) return;
    if (!sw.applied && landed && sw.heavy && player.grounded){   // a heavy's front foot stamps down: a scuff of dust
      const pp = playerPos(), f = fwd(), at = V3(pp.x + f.x * 0.35, pp.y, pp.z + f.z * 0.35);
      for (let i = 0; i < 3; i++) footDust(at, 7, 0.8);
    }
    if (!sw.applied && landed){ sw.applied = true; if (player.npc) player.npc.strike(sw); else applySwingDamage(sw.step, held || sw.cutSet || sw.noHit ? [] : undefined); }   // (noHit: the aerial cut struck on contact, jedi/aerial.js)
    // IN-RHYTHM LINK (Jedi): one well-timed press this swing → the next cut leaves from the follow-through
    if (player.queuedAtk && !player.fin && !player.npc && !sw.recoil && !isGunner() && sw.applied && cue.k >= (sw.rushed ? FLOW.rushed : FLOW.at)){
      player.atkT = 0; player.queuedAtk = false; player.lastAtkEnd = G.gt;
      tryAttack(!sw.rushed, sw.queuedCut);
      if (player.atkT <= 0){ isGunner() ? vis.rotation.y = 0 : hipsSquare(vis); player._swingDrop = 0; }   // the link failed (winded…): settle as normal
      return;
    }
    if (player.atkT <= 0){
      // a FINISHER beat hands straight on to the next one (jedi/finisher.js), carrying the body's turn and hop with it
      if (player.fin && !sw.recoil && finisherNext()) return;
      player.lastAtkEnd = G.gt;
      player.flowEnd = !isGunner() && !sw.rushed && !sw.recoil && sw.applied && !player.queuedAtk ? G.gt : -9;   // a press just after this still links in rhythm (jedi/combat.js FLOW.late)
      if (!sw.recoil) isGunner() ? vis.rotation.y = 0 : hipsSquare(vis);   // (a recoil ends partway round: the guard eases the body back square, no pop)
      player._swingDrop = 0;
      if (!isGunner() && sw.step === 2 && !sw.recoil && stance().finisherRecover) player.swingLock = Math.max(player.swingLock || 0, stance().finisherRecover);   // the heavy finisher hangs a beat (its guard break's cost)
      if (player.queuedAtk && !player.npc){ player.queuedAtk = false; tryAttack(false, sw.queuedCut); }   // buffered combo
    }
    return;
  }
  player._swingDrop = 0; player._swingHip = null;
  if (isGunner() && player.mendT > 0 && (held || isTrooper())){
    // the bacta stim with a Darksaber lit: both hands drawn in to it, hunched over (with a gun: anim/gadgetpose.js 'stim')
    releaseSaberPose(R, dt);
    const k = 1 - clamp(player.mendT / (player.mendMax || 0.7), 0, 1);   // 0→1 as the channel completes
    R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, -1.15, 16);
    R.armR.sh.rotation.y = dr(R.armR.sh.rotation.y, 0.55, 16);
    R.armR.el.rotation.x = dr(R.armR.el.rotation.x, -1.25, 16);
    R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -1.15, 16);
    R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, -0.55, 16);
    R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -1.25, 16);
    vis.rotation.x = dr(vis.rotation.x, 0.12 - k*0.04, 12);   // hunch in, then straighten as it releases
    vis.rotation.y = dr(vis.rotation.y, 0, 12);
  } else if (!isGunner() && (player.mendT > 0 || player.judgeT > 0) && !player.blockHeld){
    // JUDGEMENT pours from his free hand (both, holstered), MEND is that hand over his heart: the casting arms and the body are poseCast's
    // (anim/cast.js). With the saber out it stays in the hand, carried in the form's own run guard (Makashi: close and upright)
    if (!player.holstered && held){
      guardPose(dt, R, held, grip, form, false, { y: 0, z: 0, off: 0, moving: false, fight: false }, runArmsOf(held, grip, true));
      applySaberPose(R, held, true, dt);
    } else releaseSaberPose(R, dt);
    vis.rotation.y = dr(vis.rotation.y, 0, 12);
  } else if (held){
    // GUARD — each form holds its own recognizable ready guard, and its own block (data/poses.js)
    const blocking = guardUp() && !(player.flip && player.flip.evade);   // (the flip out of it is made with the blade, button held or not)
    // a moving hero isn't a statue — the guard rides the stride a little (the shape still reads)
    const sway = { y: moving && !blocking ? Math.sin(ph * 2) * 0.025 * inten : Math.sin(G.gt * 1.9) * 0.01,
                   z: moving && !blocking ? Math.sin(ph) * 0.04 * inten * gait.amp : 0,
                   off: moving && !blocking ? -Math.sin(ph) * 0.08 * inten : 0, moving: moving && !blocking, calm: (player._calm || 0) > 0.5,   // a free hand swings with the step
                   fight: !blocking && inCombat() };   // a guard can carry its free hand differently in a fight (offFight)
    // AGILITY guards: flips hug the hilt in or open the arms, the dive cocks or plunges the blade, the run carries it
    // the form's way with the free hand pumping against the stride (data/agility.js AIR_GUARDS)
    const running = !isGunner() && moving && !planted && player.grounded && inten > 0.5;
    const ag = !isGunner() ? castBlade() || jediAgilityArms(running, held, grip) : null;
    const rr = runRate(dt, running && !!ag && ag.key === 'run');
    if (ag && ag.key === 'run'){ ag.over = runArmsOf(held, grip, !running); ag.rate = rr; sway.y = sway.z = sway.off = 0; }   // each form's own run (data/form-runs.js)
    const salute = !blocking && (!ag || ag.key === 'run') ? saluteGuard(held, grip, sway.fight, sway.calm, running && ag ? ag.over : null) : null;   // lighting the blade the form's own way (data/salutes.js)
    const over = salute || ag && (ag.over || airGuard(grip, form, ag.key, held));
    // a bolt (or blow) just met the blade: the catch for where it arrived, then back into the guard
    const body = player.deflectAnim && (!isGunner() || player.weapon === 'darksaber')
      ? deflectPose(dt, R, held, grip, form, player.deflectAnim)
      : guardPose(dt, R, held, grip, form, blocking, sway, over, salute ? SALUTE_RATE : ag ? ag.rate : 1, !salute && !!ag && !!ag.spring);
    // A real free off fist can answer E; restore the guard's unmodified pose memory.
    const meleeHand = litMeleeOff(held);
    applySaberPose(R, held, true, dt);
    litMeleeOffReset(meleeHand);
    R.torso.rotation.y = dr(R.torso.rotation.y, planted ? body.torso : 0, 9);
    if (blocking || planted) vis.rotation.x = dr(vis.rotation.x, saberPose.lean + (planted ? footwork().lean : 0), 12);
    R.torso.rotation.z = dr(R.torso.rotation.z, planted ? footwork().roll || 0 : 0, 10);   // a stance's side lean (Jar'Kai's mixed grip)
    // a catch turned into a spin (data/poses.js DEFLECT_SPINS): whole turns, clockwise toward a bolt on the weapon side
    const ds = player.deflectAnim && player.deflectAnim.spin;
    if (ds && ds.turns){
      const TAU = Math.PI * 2, p = clamp(player.deflectAnim.t / player.deflectAnim.dur, 0, 1), off = -TAU * ds.turns * ds.side * (p - Math.sin(TAU * p) / TAU);
      vis.rotation.y = Math.atan2(Math.sin(off), Math.cos(off));
    } else vis.rotation.y = dr(vis.rotation.y, 0, 12);
    if (!isGunner()) hipsTurnOn(dt, vis, R, planted && player.grounded && !player.flip && !(ds && ds.turns) ? HIPS.guard : 0, false, 0, player._idleK > 0.01 && !blocking && STANCE_LIFE[form] ? player._idleK * STANCE_LIFE[form].turn * Math.sin(G.gt * 6.283 / STANCE_LIFE[form].slow + 0.9) : 0);
  } else {
    releaseSaberPose(R, dt);
    if (!isGunner() && player.holstered){   // SABER HOLSTERED: his hands are the weapon (anim/palms.js). Running, both arms pump against the legs
      const run = moving && !planted && player.grounded && inten > 0.5 && !(player.palmT > 0 || player.kickT > 0 || player.wardHit || player.palmHold);
      player._armsRun = run;   // (his hands close loosely in it, where a guard or a blow has its own fingers)
      if (run) runArms(R, player._gait && player._gait.body, dt);
      posePalms(dt, R, vis, run);
    }
  }
}

// (another figure posed with this code for a moment takes its own: player/stand-in.js) returns what was here, puts `o` in
export function animMemo(o){
  const was = { regripped };
  if (o) regripped = o.regripped;
  return was;
}

// the bladed weapon in hand right now (or null): the Jedi saber, or the Mando's darksaber when it's equipped
export function heldBlade(){
  if (!isGunner()) return player.saberHand && !player.holstered ? { node: player.saberHand, root: player.saberBladeRoot, off: saberIsDual(player) && !player.offAway ? player.offSaber : null } : null;   // (off: Jar'Kai's second saber)
  if (player.weapon === 'darksaber' && player.darksaberMesh) return { node: player.darksaberMesh, root: null };
  return null;
}
/* the stance the feet and body hold right now: the form's own, or stood at ease (a cutscene, the blade put out with 5),
   or on the way between the two, blended by the same amount the arms are (anim/ease.js), so lighting the blade
   settles the body down into the guard with the arm instead of dropping it there in one go */
const FW_KEYS = ['crouch', 'splay', 'lead', 'back', 'lean', 'width', 'roll', 'shift', 'sit'], _fw = {};
export function footwork(){
  const F = calmFoot(formFootwork()), e = easeAmount(), s = e * e * (3 - 2 * e);
  if (s <= 0.001 && !(atEase() || relaxed())) return F;
  if (s >= 0.999) return FOOTWORK.atEase;
  const A = FOOTWORK.atEase;
  for (const k of FW_KEYS) _fw[k] = (F[k] || 0) + ((A[k] || 0) - (F[k] || 0)) * s;
  _fw.width = (F.width || 1) + ((A.width || 1) - (F.width || 1)) * s;
  return _fw;
}
/* OUT OF A FIGHT a form can stand another way (data/poses.js `calm`; Jar'Kai, and with the saber on his belt): player._calm eases there slowly once things are
   quiet, and back at once when they aren't */
const CALM = { in: 1.4, out: 7 }, _cf = {};
function stepCalm(dt){
  const on = unarmedCalm() || !isGunner() && !player.holstered && isDual(G.stance) && !inCombat() && !player.blockHeld && !(player.atkT > 0);
  player._calm = clamp((player._calm || 0) + dt * (on ? CALM.in : -CALM.out), 0, 1);
  player._gather = clamp((player._gather || 0) + dt * (gathering() ? 3.4 : -6), 0, 1);   // (sinking into a charged palm)
}
function mixFoot(F, A, s, out){
  for (const k of FW_KEYS) out[k] = (F[k] || 0) + ((A[k] || 0) - (F[k] || 0)) * s;
  out.walk = s > 0.5 ? A.walk : F.walk;
  return out;
}
const _gf = {};
function calmFoot(F){
  const g = player._gather || 0;
  if (g > 0 && !isGunner() && player.holstered) F = mixFoot(F, FOOTWORK.forceGather, g * g * (3 - 2 * g), _gf);
  const c = player._calm || 0; if (c <= 0 || isGunner() || !player.holstered && !isDual(G.stance)) return F;
  const s = c * c * (3 - 2 * c), A = player.holstered ? FOOTWORK.forceCalm : FOOTWORK.jarkaiCalm;
  return mixFoot(F, A, s, _cf);
}
function formFootwork(){
  if (isGunner() && player.weapon === 'fists') return FOOTWORK.brawler;
  if (isGunner() && player.weapon === 'darksaber') return FOOTWORK.darksaber;
  if (isTrooper() && player.weapon === 'launcher') return FOOTWORK.launcher;   // braced under the tube
  if (isGunner()) return FOOTWORK.gunner;   // a blaster or a long gun in hand
  if (!isGunner() && player.holstered) return FOOTWORK.forceReady;   // saber on the belt: the wide, low Force-ready base
  const form = FORM_OF[G.stance] || 'niman', alt = !isGunner() && heldGrip() === 'reverse' && FOOTWORK_GRIP.reverse[form];
  if (!isGunner() && isDual(G.stance) && offGrip(G.stance) !== heldGrip()) return FOOTWORK.jarkaiMix;   // Jar'Kai's mixed grip: the shield side leading
  return FOOTWORK[alt || form];
}
const _IDQ = new THREE.Quaternion(), _gwV = new THREE.Vector3(), _going = new THREE.Vector3();
const MANDO_GAIT = { amp: 0.95, lift: 0.7, bob: 0.45 };   // armour and a pack: shorter, lower, heavier steps than the Jedi
const BITE = { slow: 0.3 };   // a saber cut drags at this speed as it passes through a body
const biteOf = form => (SWING_STYLE[form] || SWING_STYLE.niman).bite;
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
/* A THROWN BLOW in four beats, over seconds since the press: a short CHAMBER that loads it (→ -1), a SNAP that
   accelerates into the target and arrives at full extension exactly on the contact frame (→ +1, when melee.js lands
   the hit), a HOLD on the impact, then the RECOVERY home (→ 0). Real strikes are fast out and slower back. */
const BLOW_CONTACT = { ...Object.fromEntries([...MANDO_MELEE.string, ...MANDO_MELEE.fists, ...MANDO_MELEE.guard.string].map(b => [b.name, b.contact])),
  takedown: MANDO_MELEE.takedown.contact, takedownLow: MANDO_MELEE.takedown.floorContact, headbutt: MANDO_MELEE.headbutt.contact, throw: MANDO_MELEE.throw.contact,
  grab: 0.08, clinch: 0, catch: 0.04, charge: 0, dive: 0 };
const BLADE_OUT = { blade: 1, takedown: 1, takedownLow: 1, hackA: 1, hackB: 1 };   // the beats that spring the wrist vibroblade
function blowCurve(age, c, dur){
  const w = c * 0.55, hold = 0.05;
  if (age < w) return -Math.sin((age / w) * Math.PI / 2);
  if (age < c){ const t = (age - w) / (c - w); return -1 + 2 * t * t; }
  if (age < c + hold) return 1;
  return 1 - easeInOut(clamp((age - c - hold) / Math.max(0.05, dur - c - hold), 0, 1));
}

/* the WRIST VIBROBLADE: a short beskar blade that springs from the right vambrace along the forearm and past the
   fist for the blade beats (the cut that ends the string, takedowns, and every cut of shield and blade) */
function wristBlade(dt, R, out){
  let b = player.wristBlade;
  if (!b && !out) return;
  const arm = jointOf(player, 'foreR', G.hero);
  if (b && b.parent !== arm) arm.add(b);   // (another body: a new outfit, or the other hero's)
  if (!b){
    const g = new THREE.Group();
    // flat side-on to the sweep, so both its edges cut; the violet sliver behind the steel is the humming edge
    const steel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.014), new THREE.MeshStandardMaterial({ color: 0xaab4bc, metalness: 0.85, roughness: 0.3 }));
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.5, 0.006),
      new THREE.MeshBasicMaterial({ color: 0xc9a6ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    steel.position.y = edge.position.y = -0.25;   // grows down the forearm from the mount
    g.add(steel, edge);
    g.position.set(0.055, -0.12, 0);   // outer side of the forearm, a hand's width below the elbow
    arm.add(g);
    player.wristBlade = b = g; g.userData.k = 0;
  }
  const k = b.userData.k += ((out ? 1 : 0) - b.userData.k) * Math.min(1, dt * (out ? 40 : 10));
  b.visible = k > 0.02;
  b.scale.set(1, Math.max(0.01, k), 1);
}

/* A gunner's free hand thrown out: his half of a team-up (game/teamup.js). The Jedi's powers move all of him: anim/cast.js */
function animateForceCast(dt, dr, R){
  if (!isGunner()){ poseCast(dt, R); return; }
  if (!(player.castT > 0)) return;
  player.castT -= dt;
  const r = clamp(player.castT / player.castMax, 0, 1), pk = Math.sin(r * Math.PI), pulling = player.castKind === 'pull', out = pulling ? r : pk;
  R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -1.55 - clamp(player.aimPitch || 0, -0.9, 1.2), 20);
  R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, pulling ? -0.05 : 0.12, 20);
  R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -0.12 - (1 - out) * (pulling ? 1.35 : 0.18), 20);
  R.torso.position.z = dr(R.torso.position.z, (pulling ? -0.06 : 0.26) * pk, 18);
  R.torso.rotation.y = dr(R.torso.rotation.y, 0.16 * pk, 18);
}

/* HUNG FROM A LINE (game/routes/highline.js): squared to the reticle like any time he's off the ground, the body swinging
   from the left fist: trailing back with the speed, thrown forward as it stops */
const HANG_H = 2.9, HANG_X = -0.2, _hg = new THREE.Vector3();   // the fist over the feet (data/routes.js LINE.hang), and how far to his right the body hangs from it
function hangFromLine(dr, vis, R, f, r){
  const L = player.ride, k = L.kind === 'line' ? 1 : 0, s = k ? L.sway : 0.05;
  const pitch = (k ? L.dx * f.x + L.dz * f.z : 1) * s, roll = (k ? L.dx * r.x + L.dz * r.z : 0) * s - 0.07;   // (a little askew: it's one hand holding all of him)
  vis.rotation.x = dr(vis.rotation.x, pitch, 12); vis.rotation.z = dr(vis.rotation.z, roll, 12);
  _hg.set(0, HANG_H, 0).applyEuler(vis.rotation);
  vis.position.x = dr(vis.position.x, HANG_X - _hg.x, 14); vis.position.y = dr(vis.position.y, HANG_H - _hg.y, 14); vis.position.z = dr(vis.position.z, -_hg.z, 14);
  R.head.rotation.x = dr(R.head.rotation.x, -pitch * 0.8, 10); R.head.rotation.z = dr(R.head.rotation.z, -roll * 0.8 * MIRROR, 10);
  player._lineOff = true;
}

/* the Jedi on one (the long ropes of Thane: game/thane.js), who has no gadget arm of his own: hung by the left hand, and the body back over
   his feet once he lets go */
function onRope(dt, dr, vis, R, f, r){
  const on = !!(player.ride && player.ride.line);
  if (on) hangFromLine(dr, vis, R, f, r);
  else { vis.position.x = dr(vis.position.x, 0, 12); vis.position.z = dr(vis.position.z, 0, 12); if (Math.abs(vis.position.x) + Math.abs(vis.position.z) < 0.002){ vis.position.x = vis.position.z = 0; player._lineOff = false; } }
  poseGadget(dt, R, vis, on ? player.ride.line : null, on);
}

function animateMandoPose(dt, dr, vis, R, pp, f, r){
  // --- MANDO pose: hold the weapon out toward the reticle; weapon-specific poses ---
  player.recoil = Math.max(0, (player.recoil || 0) - dt*1.2);
  const w = gunLook(player.weapon), twoH = !!(MANDO_WEAPONS[w] && MANDO_WEAPONS[w].twoHand);   // the long guns: disruptor, carbine, repeater (and the trooper's DC-15, held like the carbine)
  // RE-CENTER the body twist when idle. The swing block owns vis.rotation.y while atkT>0; the Jedi auto-recenters
  // each frame but the Mando didn't, so a CANCELED darksaber swing (RMB-guard / dash / push out of a stroke) left
  // the body twisted off-axis. Damp it back to square whenever we're not mid-swing / slam / flip.
  if (player.atkT <= 0 && !player.slamming && !player.flip) vis.rotation.y = dr(vis.rotation.y, 0, 12);
  // FREE-FLIGHT superman: hand the arms ENTIRELY to the flight pose below (running the aim pose too would
  // fight it each frame and the arms would settle half-raised instead of thrust forward).
  const _vx = player.moveVel.x + player.vel.x, _vz = player.moveVel.z + player.vel.z;
  const _spd = Math.hypot(_vx, _vz);
  const _aiming = player.zoom || player.aiming > 0 || player.blockHeld || player.firing;
  // FREE FLIGHT (the superman lay-out) is for a hard BOOST only — Boba Fett, not Superman: cruising and hovering
  // stay upright with the weapon still held (see the flight pose below).
  // the LAY-OUT itself (the flight pose below) holds while you shoot too — Max Payne in the air: then the guns stay on IK
  const layOut = !player.grounded && !player.slamming && !player.flip && player.boosting && _spd > 1.2;
  const flyingFree = layOut && !_aiming && w !== 'darksaber' && (twoH || !isMando());   // (blasters keep their hold, and the arms are laid over it: anim/mando-motion.js)
  // (aimed fire — RMB — stays on the IK aim too: the old joint-angle brace left the muzzles pointing at the sky)
  // JETPACK SLAM (mando/gadgets.js jetSlam) — the arms leave the guns for the fist: cocked overhead through the wind-up,
  // driven down through the plunge, planted on the deck in the three-point landing
  const slamArms = w !== 'darksaber' && player.darkT <= 0 && (player.slamming || player.slamLandT > 0);
  const tuck = gunTucked();   // the gun waits low while the left arm works a gadget (anim/gadgetpose.js)
  const dive = isMando() && !!player.flip && player.flip.kind === 'dive' && player.flip.flat > 0.25;   // THE DIVE: laid out with the guns ahead of him on the reticle (anim/agility.js)
  const hangArms = !!player.hang;   // both hands up on the lip: the guns ride on the hands
  const gunsIK = !flyingFree && !slamArms && !hangArms && player.meleeT <= 0 && player.darkT <= 0 && w !== 'fists';
  // THE TROOPER'S SPRINT: how far into its body he is (0..1): the arm pump (anim/guns.js sprintArms), the lean, the
  // camera's widening. A shot or the sights take it away at once; letting go of the sprint eases it out
  const SP = TROOPER.sprint, sprHot = player.firing || player.aiming > 0 || player.zoom || player.blockHeld;
  const sprWant = isTrooper() && player.sprinting && gunsIK && !player.cover && !sprHot ? 1 : 0;
  const sprK = player._sprK = dr(player._sprK || 0, sprWant, sprHot ? 30 : sprWant ? SP.blendIn : SP.blendOut);
  if (!flyingFree){
  if (hangArms){
    for (const A of [R.armR, R.armL]){
      A.sh.rotation.x = dr(A.sh.rotation.x, -2.75, 12); A.sh.rotation.y = dr(A.sh.rotation.y, 0, 12);
      A.el.rotation.x = dr(A.el.rotation.x, -0.25, 12);
    }
    R.armR.sh.rotation.z = dr(R.armR.sh.rotation.z, -0.18, 12); R.armL.sh.rotation.z = dr(R.armL.sh.rotation.z, 0.18, 12);
  } else if (slamArms){
    const wind = player.slamming && player.slamWind > 0, land = !player.slamming;
    // [shoulder x, shoulder z, elbow x] right (the fist) and left (the balance arm)
    const RA = wind ? [-2.75, -0.35, -1.7] : land ? [-0.55, -0.12, -0.08] : [-0.75, -0.1, -0.15];
    const LA = wind ? [-1.1, -0.45, -0.5] : land ? [0.35, -0.55, -0.35] : [0.55, -0.4, -0.3];   // (thrown out to his left: − on this arm is away from the body)
    const ph = wind ? 1 : land ? 3 : 2, ramp = player._slamArm = !player._slamArm || player._slamArm.ph !== ph ? { ph, t: 0 } : player._slamArm;
    const rt = (wind ? 15 : 26) * Math.min(1, (ramp.t += dt) / 0.07);   // (each arm gathers speed into the next hold)
    R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, RA[0], rt); R.armR.sh.rotation.z = dr(R.armR.sh.rotation.z, RA[1], rt);
    R.armR.sh.rotation.y = dr(R.armR.sh.rotation.y, 0, rt); R.armR.el.rotation.x = dr(R.armR.el.rotation.x, RA[2], rt);
    R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, LA[0], rt); R.armL.sh.rotation.z = dr(R.armL.sh.rotation.z, LA[1], rt);
    R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, 0, rt); R.armL.el.rotation.x = dr(R.armL.el.rotation.x, LA[2], rt);
  } else if (w === 'darksaber'){
    // DARKSABER: animateArms (anim/saber.js) owns both arms — heavy two-handed guards and swings
  } else if (player.darkT > 0){
    // DARKSABER ABILITY SLASH (drawn just for the cut) — the darksaber form's heavy diagonal, keyframed like a swing
    if (!player._darkSw) player._darkSw = { t: 0, dur: DARK_DUR, step: 0, dir: 'ability', pat: { id: 'diagR' } };
    player._darkSw.t = DARK_DUR - Math.max(0, player.darkT);
    swingPose(R, { node: player.darksaberMesh, root: null }, 'regular', 'darksaber', player._darkSw);
    applySaberPose(R, { node: player.darksaberMesh, root: null }, true);
  } else if (twoH && player.stabT > 0){
    // SPEAR STAB — the rifle comes up level on the reticle like a pike, chambers back a hand, then both arms drive it
    // out to full reach (the prongs land at the peak: mando/weapons.js stabStrike) and it eases back
    const W = MANDO_WEAPONS.disruptor, k = 1 - Math.max(0, player.stabT) / W.stabTime;
    const c = W.stabHit * 0.45, pk = W.stabHit * 1.15;
    const thrust = k < c ? -0.3 * smooth01(k / c)
                 : k < pk ? -0.3 + 1.3 * (1 - (1 - (k - c) / (pk - c)) ** 3)
                 : k < 0.65 ? 1 : 1 - smooth01((k - 0.65) / 0.35);
    riflePose(dt, R, player, mandoAimPoint(), thrust);
  } else if (twoH && isTrooper() && (player.pbMove > 0 || stockJab(player) !== 0)){
    // THE RIFLE BASH and its POINT-BLANK follow-up (trooper/setups.js): the gun chambered back, then driven into the foe
    riflePose(dt, R, player, mandoAimPoint(), player.pbMove > 0 ? pointBlankDrive() : stockJab(player));
  } else if (twoH && player.flip && player.flip.kind === 'roll' && player.flip.t < player.flip.dur * 0.7){
    rifleLowered();
    rifleRest(dt, R, player, true);   // THE COMBAT ROLL: the long gun hugged across the chest, up on the target as he rises (anim/agility.js rollBody)
  } else if (twoH && !player.zoom && !player.blockHeld && (player.aiming <= 0 || tuck) && !dive || twoH && !player.zoom && !dive && Math.abs(wrapAngle(player.faceYaw - G.yaw)) > 1.25){
    // (still turning round to a target behind him, too: it comes up once he has squared to it, not round through his own back)
    // LONG-GUN REST — carried low across the body; the barrel only swings OUT when you aim (RMB) or attack
    rifleLowered();
    rifleRest(dt, R, player);
    if (sprK > 0.001) sprintArms(dt, R, player, sprK, player.runPhase || 0, true, false, SP.arms);   // (sprinting: the DC-15 one-handed, the free arm pumping)
  } else if (w === 'fists'){
    // HOLSTERED — a fighting stance between blows: side-on with the left shoulder leading, the lead fist out at eye
    // height and the rear one tucked by the chin, bouncing on the knees (the footing comes from FOOTWORK.brawler; the
    // close-quarters beats below pose the swings)
    mandoAimPoint();
    if (player.meleeT <= 0){
      const bob = Math.sin(G.gt * 4.4) * 0.035;
      // both fists on IK (chest space), eased in from wherever the last blow left the arms: the lead one out by the cheek,
      // the rear one guarding the chin, the elbows down over the ribs (the beskar guard is laid on below with RMB)
      const F = BRAWL_GUARD, k = Math.min(1, dt * 12);
      for (const [A, P, sx] of [[R.armL, F.lead, -1], [R.armR, F.rear, 1]]){
        _bq.copy(A.sh.quaternion); _bq2.copy(A.el.quaternion);
        solveArm(A, _gt.set(P[0], P[1] + bob * sx, P[2]), sx < 0 ? F.poleL : F.poleR);
        A.sh.quaternion.copy(_bq.slerp(A.sh.quaternion, k)); A.el.quaternion.copy(_bq2.slerp(A.el.quaternion, k));
        A.wr.quaternion.slerp(_IDQ, k);
      }
      const v = Math.hypot(player.moveVel.x, player.moveVel.z), go = player.grounded ? smooth01(clamp((v - 3.2) / 2.4, 0, 1)) : 1;   // (run flat out, or flown, and the fists come down off the guard)
      const hands = isMando() && !player.blockHeld && !(player.beskarPose > 0) && (player.grounded ? go > 0 && !player.backRun : mandoAir());
      if (isMando()) mandoArms(dt, R, { R: hands, L: hands && !tuck }, { R: false, L: false }, go);
      R.torso.rotation.y = dr(R.torso.rotation.y, hands ? 0.32 * (1 - go) : 0.32, 10);   // bladed: the lead shoulder turned to the foe
      if (player.grounded) vis.position.y = dr(vis.position.y, -0.03 + Math.abs(bob) * 0.6, 10);
    }
  } else if (gunsIK){
    // GUNSLINGER — blasters at the hip until he shoots, then up one-handed down the aim line; the disruptor shouldered
    const aimPt = deadEyeAim(mandoAimPoint(), dt);   // also refreshes the reticle lock state (player.lockOn); DEAD EYE snaps the gun from head to head
    if (twoH) riflePose(dt, R, player, aimPt);
    else pistolPose(dt, R, player, aimPt, w === 'dual', { braced: player.blockHeld, backRun: player.backRun, rex: isTrooper(), tuck, dive,
      run: isTrooper() && player.grounded && (player.sprinting || Math.hypot(player.moveVel.x, player.moveVel.z) > CFG.player.speed * 0.6) });   // (the trooper's DC-17s rest Rex's way: one up, one down; on the run both up)
    if (isMando() && !twoH){
      // whichever hand is free rides the stride, or balances him under the pack (anim/mando-motion.js mandoArms)
      const two = w === 'dual', up = !tuck && (_aiming || dive), left = player.backRun && player.backHand === 'L', act = handAct();
      const freeR = !dive && !(up && !left) && !(act && act.k > 0.25), freeL = !dive && !player.blockHeld && !(player.beskarPose > 0) && !(up && two && (left || !player.backRun)) && !(two && act && act.k > 0.25);
      mandoArms(dt, R, { R: freeR, L: freeL }, { R: true, L: two });
    }
    if (!twoH && sprK > 0.001) sprintArms(dt, R, player, sprK, player.runPhase || 0, false, w === 'dual', SP.arms);   // (sprinting: both arms pump, a DC-17 in each fist)
  } else {
    mandoAimPoint();
  }
  if (player.darkT <= 0) player._darkSw = null;
  if (w !== 'fists' && w !== 'darksaber' && player.darkT <= 0 && !(player.meleeT > 0)) R.torso.rotation.y = dr(R.torso.rotation.y, 0, 10);   // square up out of the fighting stance
  }   // end !flyingFree (the flight pose below owns the arms during a boosted superman)
  if (!gunsIK || flyingFree || w === 'darksaber'){
    // an FK pose owns the arms: settle the guns back into their holds and the wrists square
    if (w !== 'darksaber' && player.darkT <= 0){ R.armR.wr.quaternion.slerp(_IDQ, Math.min(1, dt*12)); R.armL.wr.quaternion.slerp(_IDQ, Math.min(1, dt*12)); }
    if (w !== 'fists'){ restGun(player.pistols.R, dt); restGun(player.pistols.L, dt); }   // (holstered guns hang still)
    if (w !== 'darksaber' && player.darkT <= 0) R.chest.rotation.y = dr(R.chest.rotation.y, 0, 10);
  }
  // LONG-GUN barrel: aimed by riflePose while shouldered, carried by rifleRest at the low ready; under an FK pose it lies back along the forearm
  if (player.rifleMesh && w !== 'fists' && !(gunsIK && twoH)){   // (on IK, shouldered or at the low ready, the hands point it: anim/guns.js)
    const out = player.zoom || player.aiming > 0 || player.stabT > 0;
    player.rifleMesh.rotation.x = dr(player.rifleMesh.rotation.x, out ? 1.15 : -0.35, 9);
    player.rifleMesh.rotation.y = dr(player.rifleMesh.rotation.y, 0, 9);
    player.rifleMesh.rotation.z = dr(player.rifleMesh.rotation.z, 0, 9);
  }
  // AIR FLIGHT POSE (docs/animation-guidelines.md: "Boba Fett, not Superman, unless boosting")
  //  • CRUISE / HOVER: upright, leaning a little into the way you travel, with small hover corrections.
  //  • BOOST: the committed lay-out — body toward horizontal (needs speed AND altitude), arms thrust ahead.
  //  • AIMING / BRACING: upright and steady, a slight tactical cant; the helmet stays level on the target.
  // Pitch/roll pivot about the torso (we lift `vis`) so a lean reads as the body tilting, not a nose-dive.
  const AIRREF = MANDO.airSpeed || 12;
  player.airDive = 0;
  if (player._lineOff && !(player.ride && player.ride.line) && !player.flip && !mandoAir()){   // (off it: the body back over his own feet)
    vis.position.x = dr(vis.position.x, 0, 12); vis.position.z = dr(vis.position.z, 0, 12);
    if (Math.abs(vis.position.x) + Math.abs(vis.position.z) < 0.002){ vis.position.x = vis.position.z = 0; player._lineOff = false; }
  }
  if (player.ride && player.ride.line) hangFromLine(dr, vis, R, f, r);   // on the high line: his weight under the fist that holds it
  else if (mandoAir()){
    if (mandoAirBody(dt, vis, R, pp, layOut, _aiming)) headToReticle(R, mandoAimPoint(), dt, 11, 1.2);
    if (twoH && flyingFree) mandoArms(dt, R, { R: true, L: true }, { R: false, L: false });   // (a long gun on the boost: in the hand behind him)
  }
  else if (!player.grounded && !player.slamming && !player.flip){
    const vx = player.moveVel.x + player.vel.x, vz = player.moveVel.z + player.vel.z;
    const vF = vx*f.x + vz*f.z, vR = vx*r.x + vz*r.z;
    const pivot = 1.05;                 // ~torso height above the rig origin — rotate around here so the body lies flat
    const FLAT = Math.PI / 2;           // horizontal — 0° to the ground (full lay-out at cruise speed)
    const speed = Math.hypot(vF, vR);
    const speedF = clamp((speed - 0.5) / 5.2, 0, 1);
    const altF = clamp((pp.y - (player.groundY || 0) - 0.5) / 4.0, 0, 1);
    const lvl = speedF * altF;
    const liftFor = a => pivot * (1 - Math.cos(a));
    if (layOut && lvl > 0.001){
      // BOOST — the Max Payne lay-out: still squared to the reticle, the body lies down the way he's flying —
      // face-down going forward, on his back flying backward, on his side strafing (a little onto the back, chest
      // to the target) — and the helmet stays up on the crosshair the whole time
      const L = MANDO.flightLean;
      const amt = clamp(speed / AIRREF, 0, 1) * (0.6 + 0.4 * lvl);
      const u = vF / speed, s = vR / speed;
      const pitch = ((u >= 0 ? L.fwd : L.back) * u - L.sideUp * s * s) * amt;
      vis.rotation.x = dr(vis.rotation.x, pitch, L.rate);
      vis.rotation.z = dr(vis.rotation.z, L.side * s * amt, L.rate);
      vis.position.y = dr(vis.position.y, liftFor(Math.max(Math.abs(vis.rotation.x), Math.abs(vis.rotation.z))), 8);
      headToReticle(R, mandoAimPoint(), dt, 11, 1.2);
      player.airDive = lvl > 0.4 ? 2 : 0;
      // SUPERMAN arms (not shooting) — ALWAYS reach forward in WORLD space: the shoulder angle tracks the body pitch
      if (flyingFree){
      const armX = -1.45 - Math.max(0, pitch) * 0.9;
      R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, armX, 11);
      R.armR.sh.rotation.z = dr(R.armR.sh.rotation.z, 0.16, 11);
      R.armR.sh.rotation.y = dr(R.armR.sh.rotation.y, -0.14, 11);
      R.armR.el.rotation.x = dr(R.armR.el.rotation.x, -0.22, 11);
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, armX, 11);
      R.armL.sh.rotation.z = dr(R.armL.sh.rotation.z, -0.16, 11);
      R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, 0.14, 11);
      R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -0.22, 11);
      }
    } else {
      // UPRIGHT — lean modestly into travel, bank into a strafe, and keep making the small corrections of a
      // jetpack holding station. Aiming steadies it (less lean, a slight cant toward the gun).
      const aiming = player.zoom || player.aiming > 0 || player.blockHeld || player.firing;
      const calm = aiming ? 0.55 : 1;
      const wob = player.hovering || speed < 2 ? 1 : 0.4;
      const pitch = clamp(vF / AIRREF, -1, 1) * 0.34 * calm + Math.sin(G.gt * 2.1) * 0.03 * wob;
      const roll  = clamp(vR / AIRREF, -1, 1) * 0.3 * calm + Math.cos(G.gt * 1.7) * 0.028 * wob + (aiming ? 0.06 : 0);
      vis.rotation.x = dr(vis.rotation.x, pitch, 6);
      vis.rotation.z = dr(vis.rotation.z, roll, 6);
      vis.position.y = dr(vis.position.y, liftFor(Math.max(Math.abs(pitch), Math.abs(roll))), 8);
      R.head.rotation.x = dr(R.head.rotation.x, -pitch * 0.8, 10);   // visor stays on the horizon
      R.head.rotation.z = dr(R.head.rotation.z, -roll * 0.8 * MIRROR, 10);
      player._airLean = pitch;
    }
  } else if (!player.slamming && !player.flip){
    if (player.dashT > 0){
      // GROUND DASH = a DODGE: bank/pitch hard into the dash direction, just like the flight lean
      const vx = player.vel.x, vz = player.vel.z;   // the dash impulse dominates the velocity
      const vF = vx*f.x + vz*f.z, vR = vx*r.x + vz*r.z;
      vis.rotation.x = dr(vis.rotation.x, clamp(vF*0.05, -0.55, 0.6), 13);   // lean INTO the dash (forward / back)
      vis.rotation.z = dr(vis.rotation.z, clamp(vR*0.06, -0.7, 0.7), 13);    // bank into a side dodge
      R.head.rotation.z = dr(R.head.rotation.z, 0, 10);
    } else {
      // GROUND — a Max-Payne STRAFE LEAN (the body banks into sideways movement), plus a slight RIGHT tactical
      // tilt + a forward plant while aiming. The head counters most of the lean so the visor stays on target.
      const aimingNow = (player.blockHeld || player.zoom) && !mandoWeapon().melee && player.grounded;

      if (aimingNow) {
        // Grounded bracing — completely stable, zero lean (DO NOT CHANGE)
        vis.rotation.x = dr(vis.rotation.x, 0.0, 20);
        vis.rotation.z = dr(vis.rotation.z, 0.0, 20);
        R.head.rotation.z = dr(R.head.rotation.z, 0.0, 20);

        // (the arms are on the IK aim: pistolPose in anim/guns.js, braced)
      } else if (player.grounded) {
        // (slam landing is reset at the touchdown site above, so the body is already square here)
        // (with a gun up most of it goes, so the sights stay steady; the head keeps the visor level)
        const L = strideLean(player.firing || player.aiming > 0 ? STRIDE_FEEL.aimLean : 1);
        vis.rotation.x = dr(vis.rotation.x, L.x, 13);
        vis.rotation.z = dr(vis.rotation.z, L.z, 12);
        R.head.rotation.z = dr(R.head.rotation.z, -L.z * 0.65 * MIRROR, 10);
      }

      // (the BESKAR GUARD's arm is laid on below, OUTSIDE the grounded branch, so it also holds mid-flight)
    }
    vis.position.y = dr(vis.position.y, 0, 10);   // settle the body height (the jedi-only lean block no longer does this for us)
    R.head.rotation.x = dr(R.head.rotation.x, player.grounded ? -0.6 * Math.max(0, vis.rotation.x + R.hips.rotation.x) : 0, 9);   // the eyes stay up where he is going when the body tips into a run
  }
  // CLOSE QUARTERS (E, player/mando/melee.js) — each beat of the kit has its own body: a left jab, a right cross, a
  // rising knee, the vibroblade slash, the shoulder-first jet charge, the boot-first dive, the vambrace catch
  // JETPACK MISSILE — he leans in over the launch, the pack's nose down the reticle, the visor holding on the target
  const ML = MANDO.missileLean, mT = player.missileT > 0 && !player.flip ? player.missileT : 0;
  const mLean = mT > 0 ? ML.lean * smooth01((ML.time - mT) / ML.in) * smooth01(mT / (ML.time * 0.45)) : 0;
  // the slam: arched back through the wind-up, hunched over the fist on the way down and in the landing
  const sLean = player.slamming ? (player.slamWind > 0 ? -0.3 : 0.3) : player.slamLandT > 0 ? 0.5 * smooth01(player.slamLandT / 0.2) : 0;
  if (!(player.meleeT > 0)) R.torso.rotation.x = dr(R.torso.rotation.x, (player.weapon === 'fists' && player.grounded ? 0.1 : 0) + mLean + sLean + gadgetLean() + mandoArch() - DIVE_ARCH * Math.max(0, player.flip && player.flip.kind === 'dive' ? (player.flip.flat || 0) * player.flip.df : 0) + 0.22 * Math.max(0, pointBlankDrive()) + (isTrooper() ? TROOPER.sprint.hunch * (player._sprK || 0) : 0), mLean > 0 || sLean || gadgetLean() ? 18 : 12);   // settle a knee/charge/dive hunch (the fighting stance keeps the chin down)
  if (w !== 'darksaber') R.torso.rotation.z = dr(R.torso.rotation.z, 0, 12);   // no gun pose leans the chest to a side, so nothing left there by another move stays
  if (mLean > 0.01) headToReticle(R, mandoAimPoint(), dt, 16);
  wristBlade(dt, R, player.meleeT > 0 && BLADE_OUT[player.meleeKind]);
  if (player.meleeT > 0){
    const dur = player.meleeMax || 0.32, age = dur - player.meleeT + (player.meleeSkip || 0);
    const mk = clamp(age / dur, 0, 1);                                       // 0→1 through the move
    const kind = player.meleeKind || 'cross';
    const c = BLOW_CONTACT[kind] ?? 0.1;
    const v = blowCurve(age, c, dur);   // -1 chambered … +1 full extension AT the contact frame … 0 back on guard
    const ld = Math.max(0, v), ch = Math.max(0, -v);                         // the drive and the load, split
    const snap = age > c * 0.55 && age < c + 0.05 ? 70 : 30;                // joints follow hard through the snap
    if (isBlow(kind)) poseBlow(dt, R, vis, kind, age, c, dur);   // the punches, the blade and the bash (anim/blows.js, data/blows.js)
    if (kind === 'knee'){
      // grab, haul the head down, drive the knee up into it: the hip loads back, then the whole body rises through it
      // (legs are set outright: the gait writes them every frame, so easing toward a target would fight it)
      R.legR.hip.rotation.x = 0.35 * ch - 1.8 * ld;
      R.legR.knee.rotation.x = 0.5 + ch * 0.4 + ld * 1.55;
      const low = DIM.hipY - R.hips.position.y - vis.position.y / vis.scale.y + 0.01, sit = Math.acos(clamp(1 - low / (DIM.thigh + DIM.shin), 0.7, 1));   // how far his hips are below a straight leg
      R.legL.hip.rotation.x = -sit; R.legL.knee.rotation.x = sit * 2; R.legL.ank.rotation.x = -sit;   // the standing leg sits with the body's dip, then pushes up
    } else if (kind === 'grab' || kind === 'clinch'){
      // THE CLINCH: the lead hand out at arm's length with the foe's collar in the fist, the rear one cocked by the chin,
      // left shoulder leading, chin down (the grab itself is the hand shooting out to it)
      const reach = kind === 'grab' ? Math.max(0, v) : 1;
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -1.3 - reach * 0.12, kind === 'grab' ? snap : 18);
      R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, 0.12, 18);
      R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -1.5 + reach * 1.05, kind === 'grab' ? snap : 18);
      R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, -1.05, 18); R.armR.sh.rotation.y = dr(R.armR.sh.rotation.y, 0.25, 18);
      R.armR.el.rotation.x = dr(R.armR.el.rotation.x, -1.95, 18);
      R.torso.rotation.y = dr(R.torso.rotation.y, 0.28, 14);
      R.torso.rotation.x = dr(R.torso.rotation.x, 0.1, 14);
      R.torso.position.z = dr(R.torso.position.z, 0.06, 14);
      vis.position.y = dr(vis.position.y, -0.05, 14);
    } else if (kind === 'headbutt'){
      // BESKAR HEADBUTT: the collar hand hauls the foe in as the head and shoulders rock back, then the whole upper body
      // snaps forward and down through the helmet, the knees giving into it
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -1.35 + ld * 0.15, snap);
      R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, 0.15, 18);
      R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -0.5 - ld * 0.9 - ch * 0.1, snap);   // pulls in through the blow
      R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, -1.05 + ch * 0.2, 20); R.armR.el.rotation.x = dr(R.armR.el.rotation.x, -1.95, 20);
      R.torso.rotation.x = dr(R.torso.rotation.x, -0.32 * ch + 0.5 * ld, snap);
      R.torso.position.z = dr(R.torso.position.z, -0.08 * ch + 0.26 * ld, snap);
      R.torso.rotation.y = dr(R.torso.rotation.y, 0.22 - 0.12 * ld, snap);
      R.head.rotation.x = dr(R.head.rotation.x, -0.2 * ch + 0.38 * ld, snap);   // the brow leads
      vis.position.y = dr(vis.position.y, -0.03 * ch - 0.1 * ld, 30);
    } else if (kind === 'throw'){
      // THE THROW: both hands on the body, hips wound away from the throw, then the whole frame turns through and the
      // arms hurl it out ahead and up, the weight landing on the lead leg
      const sweep = clamp(v >= 0 && age > c ? 1 + (1 - v) * 0.2 : (v + 1) / 2, 0, 1.2);
      R.torso.rotation.y = dr(R.torso.rotation.y, 0.65 - sweep * 1.1, snap);
      R.torso.rotation.x = dr(R.torso.rotation.x, -0.15 * ch + 0.2 * ld, snap);
      R.torso.position.z = dr(R.torso.position.z, ld * 0.3 - ch * 0.08, snap);
      for (const A of [R.armL, R.armR]){
        A.sh.rotation.x = dr(A.sh.rotation.x, -1.0 - sweep * 0.75, snap);
        A.el.rotation.x = dr(A.el.rotation.x, -1.4 + Math.min(1, sweep) * 1.25, snap);
      }
      R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, 0.2, 20); R.armR.sh.rotation.y = dr(R.armR.sh.rotation.y, -0.2, 20);
      vis.position.y = dr(vis.position.y, -0.1 * ch - 0.04 * ld, 26);
    } else if (kind === 'takedown'){
      // KNIFE TAKEDOWN (on its feet): the lead hand takes the collar and holds it there, the blade hand drops to the
      // hip, then drives up and in under the chest plate with the shoulder behind it, and holds the knife in
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -1.4, 22); R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, 0.12, 22);
      R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -0.55 - ld * 0.45, 22);   // pulls it onto the blade
      R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, -0.15 * ch - ld * 1.25 + (1 - ld - ch) * -0.6, snap);
      R.armR.sh.rotation.y = dr(R.armR.sh.rotation.y, 0.35 * ch - 0.05 * ld, snap);
      R.armR.el.rotation.x = dr(R.armR.el.rotation.x, -1.95 * ch - 0.35 * ld - (1 - ld - ch) * 1.2, snap);
      R.torso.rotation.y = dr(R.torso.rotation.y, 0.35 * ch - 0.25 * ld, snap);
      R.torso.rotation.x = dr(R.torso.rotation.x, 0.15 * ld, 24);
      R.torso.position.z = dr(R.torso.position.z, ld * 0.38, snap);
      vis.position.y = dr(vis.position.y, -0.08 * ld - 0.04 * ch, 26);
    } else if (kind === 'takedownLow'){
      // KNIFE TAKEDOWN (floored): he drops onto the rear knee over it, the blade wound up over the shoulder, and drives
      // it straight down, then rises out of it
      const kn = smooth01(age / 0.12) * smooth01((dur - age) / 0.22);
      R.legL.hip.rotation.x = -1.35 * kn; R.legL.knee.rotation.x = 1.5 * kn;    // lead foot planted, thigh level
      R.legR.hip.rotation.x = 0.25 * kn;  R.legR.knee.rotation.x = 1.85 * kn;   // rear knee to the deck
      vis.position.y = dr(vis.position.y, -0.5 * kn, 40);
      R.torso.rotation.x = dr(R.torso.rotation.x, 0.5 * kn + 0.15 * ld, snap);
      R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, -2.7 * ch - 0.75 * ld - (1 - ld - ch) * 2.0, snap);
      R.armR.sh.rotation.y = dr(R.armR.sh.rotation.y, 0.1, 20);
      R.armR.el.rotation.x = dr(R.armR.el.rotation.x, -1.5 * ch - 0.2 * ld - (1 - ld - ch) * 1.2, snap);
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -0.9, 20); R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -0.5, 20);   // pinning it down
    } else if (kind === 'charge'){
      R.torso.rotation.y = dr(R.torso.rotation.y, -0.55, 18);
      R.torso.position.z = dr(R.torso.position.z, 0.3, 18);
      R.torso.rotation.x = dr(R.torso.rotation.x, 0.3, 18);
      R.armR.sh.rotation.x = dr(R.armR.sh.rotation.x, -0.7, 20); R.armR.el.rotation.x = dr(R.armR.el.rotation.x, -1.9, 20);
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -0.9, 20); R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -1.6, 20);
    } else if (kind === 'dive'){
      R.legR.hip.rotation.x = -1.25; R.legR.knee.rotation.x = 0.1;   // the lead boot driven out at the target
      R.legL.hip.rotation.x = 0.35;  R.legL.knee.rotation.x = 1.4;
      R.torso.rotation.x = dr(R.torso.rotation.x, -0.2, 18);
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -0.4, 16); R.armL.sh.rotation.z = dr(R.armL.sh.rotation.z, -0.6, 16);
    } else if (kind === 'catch'){
      // the left vambrace thrown up across the face, the blow turned on the beskar: it jars back on the impact
      const jar = Math.max(0, 1 - mk * 3);
      R.armL.sh.rotation.x = dr(R.armL.sh.rotation.x, -1.75 + jar * 0.2, 34);
      R.armL.sh.rotation.y = dr(R.armL.sh.rotation.y, 0.65, 34);
      R.armL.el.rotation.x = dr(R.armL.el.rotation.x, -1.65 - jar * 0.2, 34);
      R.torso.rotation.y = dr(R.torso.rotation.y, 0.22, 24);
      R.torso.position.z = dr(R.torso.position.z, -0.12 * jar, 30);
    }
  }
  // === THE GADGETS: the flame, the rocket, the birds, the throw, the grapple (anim/gadgetpose.js)
  poseGadget(dt, R, vis, mandoAimPoint(), !slamArms && !hangArms && !(player.meleeT > 0) && player.darkT <= 0);
  // === BESKAR PARRY — the left forearm snaps up across the body, the vambrace square to the incoming fire, for the
  // parry's window and a beat after a catch (mando/weapons.js beskarPress / beskarCatch). Laid over whatever the arm
  // was doing: the off hand lets go of a long gun's foregrip or swings the second pistol up with it.
  // (eased on and off: up fast for the window, then handed back to the hold over a beat, so a tap on RMB with a long
  // gun reads as one flick of the vambrace and the off hand settling back on the foregrip, not a twitch)
  const bk = player.beskarK = dr(player.beskarK || 0, player.beskarPose > 0 && w !== 'darksaber' && !player.slamming ? 1 : 0, player.beskarPose > 0 ? 30 : 11);
  if (bk > 0.001){
    const A = R.armL;
    _bq.copy(A.sh.quaternion); _bq2.copy(A.el.quaternion); _gq.copy(A.wr.quaternion);
    A.sh.rotation.set(-1.6, 0.5, 0.1); A.el.rotation.set(-1.85, 0, 0);
    A.sh.quaternion.copy(_bq.slerp(A.sh.quaternion, bk)); A.el.quaternion.copy(_bq2.slerp(A.el.quaternion, bk));
    A.wr.quaternion.copy(_gq.slerp(_IDQ, bk));
  }
  // === THE BESKAR GUARD (data/mando.js BESKAR_GUARD) — the left forearm held up before the face, the vambrace square
  // to what is coming. Laid over whatever the arm was doing (like the parry above, which snaps past it), so it holds
  // standing, running or flying. A hit on it jolts the arm back; low on stamina it sags and shakes: about to give.
  player.guardUp = mandoGuarding();
  const gk = player.guardK = dr(player.guardK || 0, player.guardUp && !(player.meleeT > 0 && !GUARD_HOLDS[player.meleeKind]) && !player.slamming ? 1 : 0, 20);   // (it holds through the vibroblade's cuts from behind it; the bash and a catch pose the arm themselves)
  player.guardJolt = Math.max(0, (player.guardJolt || 0) - dt * 7);
  player.guardSag = dr(player.guardSag || 0, player.guardUp && player.stam < maxStam() * BESKAR_GUARD.low ? 1 : 0, 6);
  if (gk > 0.01 && !(bk > 0.5)){
    const P = GUARD_POSE, j = player.guardJolt, sag = player.guardSag, shake = sag * Math.sin(G.gt * 34) * 0.012;
    const A = R.armL;
    _gq.copy(A.sh.quaternion); const el0 = A.el.rotation.x;
    solveArm(A, _gt.set(P.hand[0] + shake, P.hand[1] - sag * P.sag - j * P.jolt[0], P.hand[2] - j * P.jolt[1]), P.pole);
    _gq2.copy(A.sh.quaternion); A.sh.quaternion.copy(_gq).slerp(_gq2, gk);
    A.el.rotation.x = el0 + (A.el.rotation.x - el0) * gk;
    A.wr.quaternion.slerp(_IDQ, gk);
  }
}
// the held guard's arm, in the chest's space (+x his right, +y up, +z ahead): where the fist is held (before the brow,
// so the forearm lies across the face with the vambrace out) and which way the elbow points (out to his left: the
// arm shows past the body from behind) · sag: how far the fist drops when the stamina is nearly gone · jolt: how far
// a hit on it knocks the fist down and back
const GUARD_POSE = { hand: [0.05, 0.55, 0.33], pole: new THREE.Vector3(-1, 0.3, 0.1).normalize(), sag: 0.2, jolt: [0.05, 0.12] };
const GUARD_HOLDS = { hackA: 1, hackB: 1 };
// the Mando's fighting stance (fists), chest space: the lead (left) fist out at chin height (clear of the visor), the rear one by the chin
const BRAWL_GUARD = { lead: [-0.1, 0.32, 0.42], rear: [0.12, 0.31, 0.22],
  poleL: new THREE.Vector3(-0.35, -0.9, 0.05).normalize(), poleR: new THREE.Vector3(0.4, -0.9, 0).normalize() };
const _bq = new THREE.Quaternion(), _bq2 = new THREE.Quaternion();   // the close-quarters beats thrown from behind the raised arm
const _gq = new THREE.Quaternion(), _gq2 = new THREE.Quaternion(), _gt = new THREE.Vector3();

/* CAPTURED UPPER BODY — with the motion-captured stride the chest twists against the pelvis and the head holds
   steady, laid on top of whatever pose the arms and torso are in. When the hands are busy (a swing, a block, a cast,
   the Mando aiming) the shoulders instead stay square while the pelvis turns under them. Called with no gait to
   take the last frame's layer off before posing. */
function strideUpper(R, g, dt){
  const A = player._mcUp || (player._mcUp = { ty: 0, tz: 0, hy: 0, tx: 0, hx: 0 });
  R.torso.rotation.x -= A.tx; R.head.rotation.x -= A.hx; A.tx = A.hx = 0;
  R.torso.rotation.y -= A.ty; R.torso.rotation.z -= A.tz; R.head.rotation.y -= A.hy;
  A.ty = A.tz = A.hy = 0;
  const B = g && g.body;
  if (!B || !player.grounded || player.flip) return;
  // (a gunner's shoulders swing too while his gun is down; the moment it's up they square to the reticle)
  const loose = isGunner() ? !(player.aiming > 0 || player.firing || player.zoom || player.blockHeld || player.meleeT > 0 || player.backRun) : player.atkT <= 0 && !player.blockHeld && player.castT <= 0 && player.judgeT <= 0;
  const free = A.free = (A.free ?? 1) + ((loose ? 1 : 0) - (A.free ?? 1)) * Math.min(1, dt * (loose ? 7 : 25));
  const w = g.w * free * (1 - 0.5 * (player._weight ? player._weight.rev : 0));
  A.tx = mandoNod() * g.w + B.nod * w; A.hx = -A.tx * NOD_HEAD;   // (the trunk folding a little over each landing, drawn up off the hips in between, and the plate coming down on each footfall)
  R.torso.rotation.x += A.tx; R.head.rotation.x += A.hx;
  A.ty = B.cyaw * w; A.tz = -B.croll * w * (player._mcCalm ?? 1); A.hy = -A.ty * 0.85;
  R.torso.rotation.y += A.ty; R.torso.rotation.z += A.tz; R.head.rotation.y += A.hy;
}

/* SECONDARY MOTION — cloth that follows the body instead of being bolted to it. Each robe panel and the cape is a
   damped spring chasing a target set by how the body moves: running streams them back, a spin flares them out,
   falling lifts them, and stopping lets them swing through and settle. */
const _sv = new THREE.Vector3();
function spring(o, key, target, dt, k = 90, c = 9){
  const s = o.userData[key] || (o.userData[key] = { a: 0, w: 0 });
  const h = Math.min(dt, 1/30);
  s.w += (k * (target - s.a) - c * s.w) * h;
  s.a += s.w * h;
  return s.a;
}
function secondaryMotion(dt, vis, R){
  if (dt <= 0) return;
  const yaw = player.faceYaw + vis.rotation.y;
  const yawRate = player._lastYaw == null ? 0 : wrapAngle(yaw - player._lastYaw) / dt;
  player._lastYaw = yaw;
  _sv.set(player.moveVel.x + player.vel.x, 0, player.moveVel.z + player.vel.z);
  const vf = _sv.x * Math.sin(yaw) + _sv.z * Math.cos(yaw);
  const vr = (_sv.x * Math.cos(yaw) - _sv.z * Math.sin(yaw)) * MIRROR;   // in the (mirrored) rig's own sideways
  const flare = Math.min(0.9, Math.abs(yawRate) * 0.06);
  const spinR = yawRate * MIRROR;          // a spin throws every panel outward
  const lift = Math.min(0.6, Math.max(0, -player.vy) * 0.03);     // falling lifts the hem
  const F = R.flaps;
  if (F && R.skirt.visible){
    // + rotates a panel's hem back toward the body's rear in its own frame (YXZ), − lifts it outward
    F.F.rotation.x = spring(F.F, 'sp', clamp(vf * 0.045, -0.5, 0.7) - flare - lift, dt);
    F.B.rotation.x = spring(F.B, 'sp', -clamp(vf * 0.06, -0.3, 0.9) - flare - lift, dt);
    F.L.rotation.x = spring(F.L, 'sp', clamp(vr * 0.05, -0.6, 0.6) - flare - lift, dt);
    F.R.rotation.x = spring(F.R, 'sp', -clamp(vr * 0.05, -0.6, 0.6) - flare - lift, dt);
  }
  // CAPE — trails behind with speed and climb, flutters when moving fast, swings out on a turn
  if (R.cape && (R.cape.children.length || R.cape.userData.hem)){
    const base = R.cape.userData.base || (R.cape.userData.base = R.cape.rotation.clone());
    const climb = player.grounded ? 0 : Math.max(0, player.vy) * 0.03;
    const sp = Math.hypot(vf, vr);
    const flutter = Math.sin(G.gt * 11) * Math.min(0.08, sp * 0.006);
    const trail = clamp(Math.max(0, vf) * 0.05 + climb + lift * 0.8, 0, 1.1) + flutter;
    const sway = clamp(-vr * 0.03 - spinR * 0.04, -0.5, 0.5);
    const hem = R.cape.userData.hem;
    if (hem){
      // worn under the jetpack (model/mando.js): the top panel may only sway sideways in the gap, since any swing
      // back would put it through the pack; the hem below the pack takes the trail, never forward into the legs
      R.cape.rotation.x = base.x + clamp(spring(R.cape, 'cx', trail * 0.04, dt, 60, 7), 0, 0.04);
      R.cape.rotation.z = base.z + spring(R.cape, 'cz', sway * 0.3, dt, 60, 7);
      hem.rotation.x = clamp(spring(hem, 'hx', 0.06 + trail, dt, 60, 7), 0, 1.2);
      hem.rotation.z = spring(hem, 'hz', sway, dt, 60, 7);
    } else {
      R.cape.rotation.x = base.x + spring(R.cape, 'cx', trail, dt, 60, 7);
      R.cape.rotation.z = base.z + spring(R.cape, 'cz', sway, dt, 60, 7);
    }
  }
}
