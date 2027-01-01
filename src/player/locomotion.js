// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Per-frame locomotion: movement with momentum, the Jedi Force jump/glide, and gravity + landing.

import { CFG } from '../data/config.js';
import { sfx, S } from '../audio/sfx.js';
import { V3, clamp, TMP } from '../utils.js';
import { burst } from '../fx/particles.js';
import { downFx, dragFx } from '../fx/dash-fx.js';
import { shared, G, keys, player, isGunner, isTrooper, hasPack } from '../state.js';
import { TROOPER } from '../data/trooper.js';
import { updateCover, heroSuppSlow } from './trooper/cover.js';
import { flightTop, runningOn } from './mando/momentum.js';
import { trooperSprint } from './trooper/sprint.js';
import { boundSpeed } from './trooper/bound.js';
import { strafing } from './strafe.js';
import { MANDO, JUMP_COST, JUMP_HOLD_THRESH, forceJumpKnown, forceJumpPow } from '../data/mando.js';
import { stance, maxHp } from './helpers.js';
import { HUB } from '../data/hub.js';
import { focusMoveMul } from './jedi/focus.js';
import { slamImpact } from './jedi/force.js';
import { stompImpact } from './jedi/palm.js';
import { clampToArena, collideSolids, ceilHit, BODY_H } from '../world/collision.js';
import { passageHold } from '../world/doorway.js';
import { mandoSlamImpact } from './mando/gadgets.js';
import { MOVE } from '../data/movement.js';
import { MANDO_MOBILITY, MOBILITY } from '../data/mobility.js';
import { updateMantle, tryAutoMantle, updateWallRun, landingImpact, updateHang, updateForceSlide } from './parkour.js';
import { doJump } from './movement.js';
import { swingMoveMul, airControlMul, inCombat, jumpCostMul, stepWalk } from './mobility.js';
import { padMove } from '../engine/gamepad.js';
import { focusMove } from './lockon.js';
import { flowPace } from './flow.js';
import { updateThrown } from './thrown.js';
import { finisherRail } from './jedi/finisher.js';
import { FINISHER } from '../data/finishers.js';
import { strikeAt } from '../data/poses.js';
import { driveSpan } from '../data/cut-feet.js';
import { rideStep } from './ride.js';
import { LEAP } from '../data/leap.js';
import { netPace } from './netted.js';
import { leapStart, leapPrice, leapSpent, leapGravity, updateLeap, stepGlide, glideSteer, glideFall, dropping } from './jedi/leap.js';

// Horizontal movement: WASD steering on the ground (or Mando air momentum), plus lunge/dash impulse velocity.
// Returns whether there is movement input this frame (the pose code reads it).
export function updateMovement(dt, pp, st, f, r){
  // --- movement with momentum; blocking and channeling root you in ---
  const speedMul = (st.move || 1) * player.up.move * (player.blockHeld ? 0.5 : 1) * (player.zoom ? 0.4 : 1) * (player.judgeT > 0 ? 0.45 : 1) * (player.clinch ? player.clinch.move : 1)   // a foe held in the Mando's clinch drags his feet (mando/melee.js)
                   * (player.atkT > 0 && st.moveAtk ? st.moveAtk : 1)              // ATARU keeps its feet moving mid-swing
                   * (player.atkT > 0 && st.moveAtkPenalty ? st.moveAtkPenalty : 1)    // DARKSABER crawls while committed to a swing
                   * netPace(dt)                                                       // NETTED by a trapper (player/netted.js)
                   * (player.twistMove || 1)                                         // wading (a mission twist: game/twists/tide.js)
                   * (player.stormMove ?? 1)                                         // walking into Darth Vexis's last storm (boss/vexis-storm.js)
                   * (1 + (player.momentumStacks || 0) * 0.06)                          // MOMENTUM boon — kills build speed
                   * (player.surgeT > G.gt ? player.surgeMul : 1)                      // CHASE SURGE — parkour on a story pursuit
                   * (player.boon && player.boon.adrenal && player.hp < maxHp()*0.35 ? 1.18 : 1)    // ADRENALINE boon — desperate burst
                   * flowPace()                                                          // FLOW — a chain of different moves keeps its pace (player/flow.js)
                   * focusMoveMul()                                                      // FORCE FOCUS — lighter on the feet in flow
                   * (player.gunSlow || 1)                                               // the HEAVY REPEATER weighs him down while it fires (mando/weapons.js)
                   * heroSuppSlow()                                                      // SUPPRESSED (the ARC trooper): heavier feet under fire (trooper/cover.js)
                   * (player.atkT > 0 && !isGunner() ? swingMoveMul() : 1)       // a swing plants the feet: spacing is yours to manage (Djem So walks its cuts in)
                   * (player.landStagT > 0 ? MOVE.staggerMove : 1)                      // HARD LANDING — the knees are still buckled
                   * (player.flinchT > 0 ? CFG.player.flinch.move : 1)                  // HIT REACTION — reeling from a blow
                   * (player.saberLock ? 0 : 1)                                          // SABER LOCK — feet planted in the bind
                   * (player.airCut && player.airCut.phase !== 'fall' ? 0 : 1);          // AERIAL CUT — the dash steers itself (jedi/aerial.js)
  const want = V3(0,0,0);
  if (keys['w']) want.add(f);
  if (keys['s']) want.sub(f);
  if (keys['d']) want.add(r);
  if (keys['a']) want.sub(r);
  if (padMove.on) want.set(0, 0, 0).addScaledVector(f, padMove.y).addScaledVector(r, padMove.x);   // a gamepad's stick steers any way, not just 8
  if (shared.handsFull) want.set(0, 0, 0);   // holding on (game/snatch.js): his feet are where the line has them
  if (shared.heldPace) want.multiplyScalar(shared.heldPace);   // (a story sets the pace: boss/order-reach.js, game/docks.js)
  if (player.focusOn) focusMove(want, dt);   // a focused duel: steps go round the foe, and a tapped direction is a cut's aim (player/lockon.js)
  if (player.still) want.set(0, 0, 0);   // (the shot of a boss on his knees is up: the keys still down from the fight don't walk them on at him: boss/stand-clear.js)
  const moving = want.lengthSq() > 0.01;
  player.wishX = want.x; player.wishZ = want.z;   // which way he's asking to go (game/routes/forcepath.js)
  if (player.ride && rideStep(dt, pp, want, moving)) return moving;   // the cable, a leap from stone to stone: it has his feet (player/ride.js)
  // RUN / WALK (Jedi) — Q toggles between them; every life starts in RUN. Running forward (W) on the ground sprints:
  // faster and heavier to steer, and it never costs stamina, fight or no fight. In WALK the
  // Jedi paces, a brisk purposeful walk, fight or no fight: the Vader walk, cutting down whatever comes into reach.
  const wasSprinting = player.sprinting;
  player.sprinting = !isGunner() && !!player.sprintOn && !!keys['w'] && !player.still && (player.grounded || wasSprinting)
                     && !strafing() && !player.blockHeld && player.atkT <= 0 && !(player.flinchT > 0)
                     && !(player.landStagT > 0) && !(player.slideT > 0) && !player.mantle && !player.hang;
  if (isTrooper()) player.sprinting = trooperSprint(moving, want, f, wasSprinting);   // THE ARC TROOPER: hold SHIFT (player/trooper/sprint.js)
  player.walking = !isGunner() && !player.sprintOn && player.grounded;
  // PIVOT — reversing hard at speed plants the feet: you brake to a stop before the new direction takes
  if (player.pivotT > 0) player.pivotT -= dt;
  else if (!isGunner() && player.grounded && moving && !(player.slideT > 0)){
    const sp = Math.hypot(player.moveVel.x, player.moveVel.z);
    if (sp > MOVE.pivotMinSpeed){
      const wl = Math.hypot(want.x, want.z), cosA = (want.x * player.moveVel.x + want.z * player.moveVel.z) / (wl * sp);
      if (cosA < Math.cos(MOVE.pivotAngle)) player.pivotT = MOVE.pivotTime;
    }
  }
  if (player.slideT > 0) player.slideT -= dt;
  const mandoAir = hasPack() && !player.grounded && !player.wallRun && !player.hang;   // (the trooper has no pack, nor the Mando till the Armorer forges his: a jump is a commitment)
  if (player.cover && updateCover(dt, pp, want, moving)){
    // IN COVER (the ARC trooper): the face owns his feet: a shuffle along it, the lean out and back (trooper/cover.js)
  } else if (mandoAir){
    // MOMENTUM FLIGHT — WASD ADDS horizontal thrust; release and the speed CARRIES (low drag). Pressing against the
    // momentum counter-thrusts, so he turns on a dime. A soft cap keeps top speed sane; HOVERING (RMB) is a firing
    // platform that strafes quickly and holds still when you let go. Tuning: data/mobility.js MANDO_MOBILITY.air.
    const AM = MANDO_MOBILITY.air;
    if (moving){
      want.normalize();
      let acc = MANDO.airAccel * (player.hovering ? AM.hoverAccel : AM.accel);
      if (want.x * player.moveVel.x + want.z * player.moveVel.z < 0) acc *= AM.counter;
      const was = Math.hypot(player.moveVel.x, player.moveVel.z);
      player.moveVel.addScaledVector(want, acc * dt);
      // with the jets out the keys steer and brake, but speed past a glide has to come off the pack or out of a move
      const lit = player.jetActive || player.boosting || player.hovering || player.jetKickT > 0, now = Math.hypot(player.moveVel.x, player.moveVel.z);
      const most = Math.max(was, AM.glide);
      if (!lit && now > most){ player.moveVel.x *= most / now; player.moveVel.z *= most / now; }
    }
    const cap = player.hovering ? AM.hoverSpeed : flightTop(dt);
    let hsp = Math.hypot(player.moveVel.x, player.moveVel.z);
    if (hsp > cap){ const s2 = Math.max(cap/hsp, 1 - dt*5); player.moveVel.x *= s2; player.moveVel.z *= s2; }   // ease back to the cap
    const drag = player.hovering ? (moving ? AM.hoverDrift : AM.hoverStop) : MANDO.airDrag;   // hover = a platform; free flight = momentum carries
    const k = Math.max(0, 1 - dt*drag);
    player.moveVel.x *= k; player.moveVel.z *= k;
    pp.addScaledVector(player.moveVel, dt);
  } else if (player.mantle || player.hang){
    // a ledge pull-up / vault / hang owns the body (parkour.js)
  } else if (player.slideT > 0 && player.grounded){
    // SLIDE — the skid carries the run's speed and bleeds it off. The Jedi's doesn't steer; the Mando's bends a little
    // toward the keys (data/mobility.js MANDO_MOBILITY.slide)
    const SL = MANDO_MOBILITY.slide;
    if (isGunner() && moving){
      const sp = Math.hypot(player.moveVel.x, player.moveVel.z);
      if (sp > 0.5){
        const cur = Math.atan2(player.moveVel.x, player.moveVel.z), tgt = Math.atan2(want.x, want.z);
        let d = tgt - cur; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.abs(d) < 2.2){   // (pulling back doesn't spin the skid round)
          const a = cur + clamp(d, -SL.steer * dt, SL.steer * dt);
          player.moveVel.x = Math.sin(a) * sp; player.moveVel.z = Math.cos(a) * sp;
        }
      }
    }
    player.moveVel.multiplyScalar(Math.max(0, 1 - dt * (isTrooper() ? TROOPER.slide.drag : isGunner() ? SL.drag : MOVE.forceSlideDrag)));
    pp.addScaledVector(player.moveVel, dt);
    // dust drawn off the floor under the hip and the lead heel, thinning as the skid slows
    dragFx(player._slideFx || (player._slideFx = { slid: 0 }), dt, pp, player.moveVel.x, player.moveVel.z);
    updateForceSlide(pp);
  } else {
    // GROUND (or Jedi): steer toward the input direction at the stance's acceleration. Speed BUILDS, and planting to
    // stop or turn back against your momentum brakes harder. In the AIR the jump keeps its takeoff momentum: WASD
    // only nudges it (no input = no steering at all), so a leap is a commitment instead of a floaty drift.
    const airborne = !player.grounded && !player.wallRun;
    const topSpeed = CFG.player.speed * speedMul * (player.sprinting ? (isTrooper() ? TROOPER.sprint.mul * boundSpeed() : MOVE.sprintMul) : player.walking ? MOVE.walkMul : 1) * (G.hub && !G.duel ? HUB.stride : 1) * stepWalk();   // (the temple's long halls: a longer stride there, data/hub.js)
    if (moving && !(player.pivotT > 0)) want.normalize().multiplyScalar(topSpeed);
    else if (player.pivotT > 0) want.set(0, 0, 0);   // planted: kill the old momentum first
    if (!(airborne && (!moving || player.gliding))){   // (gliding: jedi/leap.js glideSteer)
      TMP.subVectors(want, player.moveVel);
      const dl = TMP.length();
      const against = !moving || want.dot(player.moveVel) < 0 || player.pivotT > 0;
      // RUN mode (Jedi, on the ground): a very short wind-up and wind-down, full speed in a fraction of a second
      const run = !isGunner() && player.sprintOn && !airborne;
      const gunRun = isGunner() && !airborne;   // Mando and trooper on their feet: quick start, firm plant
      const foot = isTrooper() ? null : MANDO_MOBILITY.foot;   // (the Mando's beskar: a slower start, a harder plant)
      let accel = gunRun ? (against ? foot ? foot.brake : MOVE.gunnerBrake : foot ? foot.accel : MOVE.gunnerAccel) * (st.accel || 1) : run ? (against ? MOVE.runBrake : MOVE.runAccel) * (st.accel || 1)
                      : (against ? MOVE.brake : MOVE.accel) * (st.accel || 1) * (player.sprinting && !against ? MOVE.sprintAccel : 1);
      // WEIGHT (MOVE.ease): the feet answer at once, but the last of the speed builds and the last of a stop settles
      // instead of both clipping flat, so a start leans in and a stop sits back for a beat
      if (!airborne && topSpeed > 0.5){
        const E = MOVE.ease, sp = Math.hypot(player.moveVel.x, player.moveVel.z) / topSpeed;
        const along = moving && sp > 0.01 ? want.dot(player.moveVel) / (want.length() * sp * topSpeed) : 0;   // (a turn keeps its full bite: only speeding up along the way you're going tapers)
        if (gunRun && foot && !against && sp > 1.05) accel = runningOn() ? MANDO_MOBILITY.flare.runBleed : foot.bleed;
        else if (moving && !against && sp > E.from && along > 0.95) accel *= 1 - (1 - E.accel) * Math.min(1, (sp - E.from) / (1 - E.from));
        else if (!moving && !(player.pivotT > 0) && sp < E.stopBelow) accel *= E.brake;
      }
      if (airborne) accel = MOVE.accel * (st.accel || 1) * (isTrooper() ? TROOPER.jump.airControl : isGunner() ? MOVE.airControl : MOVE.airControlJedi) * airControlMul();   // a leap in a fight steers less
      if (dl > 0.001) player.moveVel.addScaledVector(TMP.normalize(), Math.min(dl, accel * dt));
    }
    pp.addScaledVector(player.moveVel, dt);
  }
  // impulse velocity (lunge/dash) with damping — a flip/dash GLIDES (low drag) so it actually carries you
  pp.addScaledVector(player.vel, dt);
  // ROOT MOTION — a grounded cut carries the body through the swing: little in the chamber, most of it driving into
  // the strike, settling by the follow-through (the distance is set in jedi/combat.js stepIntoCut)
  const sw = player.atkT > 0 && player.swing, tr = sw && sw.travel;
  if (tr){
    if (tr.rail) finisherRail(sw);
    // (a Jedi's goes by his strike, and most of it is done as the blade lands, for the front foot to come down under him: data/cut-feet.js. A finisher's is done as its blade arrives)
    const at = strikeAt(sw), D = !isGunner() && sw.anim ? driveSpan(sw, at) : MOVE.cutTravel, T0 = tr.rail ? 0 : D[0], T1 = tr.rail ? at * FINISHER.rail.by : D[1];
    const k = clamp((sw.t / sw.dur - T0) / (T1 - T0), 0, 1);
    const f = k * k * (3 - 2 * k), df = f - tr.done;
    tr.done = f;
    pp.x += tr.x * df; pp.z += tr.z * df;
    player._rootVX = tr.x * df / Math.max(dt, 1e-4); player._rootVZ = tr.z * df / Math.max(dt, 1e-4);
  } else player._rootVX = player._rootVZ = 0;
  if (player.thrown) updateThrown(dt, pp);   // thrown back by a blow (player/thrown.js)
  const skid = player.flip && player.flip.kind === 'dive' && player.flip.landT && isGunner();
  // a STEP / DIVE is a burst that eases out (fast off the mark, planted by the end), not a flat glide
  const rolling = player.dodgeKind === 'roll' && G.gt - (player.rollAt ?? -9) < (player.rollT || 0);
  const diving = isGunner() && player.dodgeKind === 'dive' && player.flip && player.flip.kind === 'dive' && !player.flip.landT;
  const tumbling = player.dodgeKind === 'combatroll' && player.flip && player.flip.kind === 'roll';   // the trooper's (trooper/roll.js)
  const velDrag = tumbling ? TROOPER.roll.drag : skid ? MANDO_MOBILITY.dive.skidDrag : rolling ? MOBILITY.step.drag : diving ? MANDO_MOBILITY.dive.airDrag : (player.flip || player.dashT > 0) ? 2.6 : (!player.grounded && !isGunner()) ? 1.2 : 9;   // airborne impulses (wall kicks, leaps) carry
  player.vel.multiplyScalar(Math.max(0, 1 - dt*velDrag));
  if (player.grounded && (skid || tumbling || player.dodgeKind === 'boost' && player.dashT > 0)) dragFx(player._slideFx || (player._slideFx = { slid: 0 }), dt, pp, player.vel.x + player.moveVel.x, player.vel.z + player.moveVel.z);   // the floor's dust under a plate, a shoulder or the jets (fx/dash-fx.js)
  if (player.kickT > 0){ player.kickT -= dt; if (player.kickT <= 0) player.kickReply = false; }   // JEDI melee recovery (hero-agnostic so it always winds down)
  return moving;
}

export function updateForceJump(dt, pp){
  // --- JEDI Force jump: only when you HOLD space (a tap is just a normal jump). The TAKEOFF eats the bulk of
  //     the Force up front, then it sips slowly while held; arcs up then glides down. Power auto-levels (fjTier), and there is none
  //     of it until the story teaches it (data/mando.js forceJumpKnown).
  // (not on a wall-run: the wall-run is its own move, and a Force leap off its low gravity would float you up the wall.
  //  The hold starts over once the run ends, so a held SPACE has to be held again to leap off the end of it.)
  if (G.hero === 'jedi' && !!keys[' '] && !player.grounded && !player.wallRun) player.jumpHoldT = (player.jumpHoldT || 0) + dt;
  else player.jumpHoldT = 0;
  const wasGliding = player.gliding;
  player.gliding = false;
  // ASCENDING needs a held space (past the tap threshold) to trigger the TAKEOFF leap; once DESCENDING, holding
  // space simply FLOATS you down — engages instantly (no takeoff), and always costs Force.
  const descending = player.vy <= 0.3;
  const forceJumpHeld = G.hero === 'jedi' && forceJumpKnown() && !!keys[' '] && !player.grounded && !player.slamming && !player.wallRun && !player.ride && G.mode === 'play' && player.force > (player.glideDry ? LEAP.glide.again : 1)
                        && (player.jumpHoldT > JUMP_HOLD_THRESH || (descending && wasGliding));
  if (forceJumpHeld){
    const pow = forceJumpPow();
    player.gliding = true;
    glideSteer(dt);
    if (!wasGliding && !descending && !player.fjUsed){
      // TAKEOFF — ONCE per airborne stint (fjUsed), on the way up. Use MAX (never ADD) so it can't stack on a
      // double-jump's velocity and rocket away — it lifts you TO the leap speed, no higher.
      player.fjUsed = true; player.leapAt = G.gt;
      const lift = clamp((pow.takeoff - player.vy) / JUMP_COST.fullLift, 0, 1);
      player.vy = Math.max(player.vy, pow.takeoff);   // lift TO the leap speed (never add → no rocket stacking)
      player.force = Math.max(0, player.force - pow.initCost * lift * jumpCostMul() * leapPrice());   // (a stronger Force pays less: data/force-level.js)
      leapSpent(); leapStart(pp);   // the ground goes, and the leap is on (jedi/leap.js)
    } else {
      // sustained hold / a descending float — always sips Force (no free descent), slower on the way down
      player.force = Math.max(0, player.force - (player.vy > 0 ? pow.holdCost : pow.glideCost) * jumpCostMul() * dt);
    }
  }
  if (player.gliding || player.grounded) player.glideDry = false;
  else if (wasGliding && player.force <= 1) player.glideDry = true;   // (run dry: it takes a little of it back to be caught again, not a flicker)
  stepGlide(player.gliding, wasGliding);
}

export function updateGravityAndLanding(dt, pp){
  fallAndLand(dt, pp);
  updateLeap(dt, pp, landedAt);   // a held Force jump, from the take-off to the ground (jedi/leap.js)
}
let landedAt = 0;   // how hard he came down this frame (m/s)
function fallAndLand(dt, pp){
  landedAt = 0;
  if (shared.riding){ player.grounded = true; player.vy = 0; player.groundY = pp.y; return; }   // stood in a ship's hatch (game/endings.js)
  if (player.ride){ player.groundY = player.ride.ground || 0; return; }   // on a cable, or between two stones (player/ride.js)
  if (updateHang(dt, pp)){ player.groundY = 0; return; }   // hanging off a ledge
  if (updateMantle(dt, pp)){ player.groundY = player.mantle ? player.mantle.y1 : pp.y; return; }   // a pull-up owns the body
  if (tryAutoMantle(pp)) return;
  updateWallRun(dt, pp);
  // gravity / landing — gentled while the Jedi is gliding (graceful arc), fully cancelled during the Mando hover.
  // A plain Jedi jump falls HARDER than it rose (no hang at the apex) and a wall-run barely loses height.
  const jediFall = (!isGunner() || isTrooper()) && !player.gliding && player.vy < 0;   // (the trooper falls like a man with a pack of gear: data/trooper.js jump)
  const gMul = player.hovering || (player.airCut && player.airCut.phase !== 'fall') ? 0 :   // (the aerial cut flies its own line: jedi/aerial.js)
               player.wallRun ? MOVE.wallRunGravity : player.gliding ? leapGravity() : dropping() ? LEAP.glide.drop.grav : jediFall ? (isTrooper() ? TROOPER.jump.fall : MOVE.fallGravity) : 1;
  const fell = player.vy;
  player.vy -= CFG.player.gravity * gMul * (shared.gravMul ?? 1) * dt;   // (gravMul: a ship losing its gravity, game/twists/nograv.js)
  if (!isGunner()) glideFall(dt, pp, fell);   // the Force catches him, or lets him go (jedi/leap.js)
  if (player.vy < -MOVE.maxFall) player.vy = -MOVE.maxFall;
  pp.y += player.vy * dt;
  // resolve solid obstacles horizontally + find the surface underfoot (floor or a platform top)
  const wasGrounded = player.grounded;
  const support = collideSolids(pp, CFG.player.radius, player.vy <= 0.01);
  if (ceilHit < Infinity){ pp.y = Math.min(pp.y, ceilHit - BODY_H); if (player.vy > 0) player.vy = 0; }   // the head met an awning / a wing from under it
  // keep the feet on the ground walking down a hill (or off a low step) instead of skipping off it in little hops
  if (wasGrounded && player.vy <= 0 && pp.y > support && pp.y - support < 0.3) pp.y = support;
  player.groundY = support;   // surface height directly beneath us — the pose code measures flight altitude from HERE
                              // (so hovering just over a tall pillar reads as low, not high)
  if (pp.y <= support + 0.001){
    const impact = Math.max(0, -player.vy);   // how hard you came down (drives the touchdown beat)
    landedAt = impact;
    const slammed = player.slamming || player.stomp;
    pp.y = support; player.vy = 0;
    if (player.stomp){   // the holstered Jedi's Force stomp lands where you come down (jedi/palm.js)
      player.stomp = false;
      stompImpact();
      player.moveVel.set(0, 0, 0);
    } else if (player.slamming){
      (isGunner() ? mandoSlamImpact : slamImpact)();
      player.slamming = false;
      player.vis.rotation.set(0, 0, 0); player.vis.position.y = 0;   // land CLEAN & square — clear any leftover dive tuck
      player.moveVel.set(0, 0, 0);                                    // kill horizontal drift so the pound lands under you
    } else if (!wasGrounded && impact > 5){
      // TOUCHDOWN. A routine hop (impact ≈ jumpVel 10) just kicks dust + a soft tap; a real DROP — a jetpack descent,
      // a dive, a long fall (well past a normal jump) — lands with weight: a camera DIP that springs back, and a quake. So the flight loop finally has impact without jarring the view on every little jump.
      const dustAmt = clamp((impact - 5) / 18, 0, 1);
      const lp = pp.clone().setY(support + 0.15);
      if (!player.leap && !(player.flip && player.flip.evade)) downFx(lp.setY(support), dustAmt, player.moveVel);   // the floor's own dust (off a Force leap fx/leap-fx.js touchFx has it, and out of a flip each boot its own: fx/dash-fx.js)
      if (isGunner()) burst(lp, 0x9ad8ff, Math.round(2 + dustAmt*5), 3 + dustAmt*4, -2, 0.7);   // jetpack exhaust wash
      S.land(player.leap ? Math.max(dustAmt, 0.35) : dustAmt);   // a low thud, deeper the harder you land (off a Force leap, always one you hear)
      if (impact > 13){
        const hard = clamp((impact - 13) / 16, 0, 1);
        G.shake = Math.max(G.shake, 0.25 + hard*0.45);
        player.landDip = 0.16 + hard*0.34;        // the view drops on the impact, then recovers
        S.heavy();                                 // an extra crunch on a heavy drop
      }
    }
    // HARD LANDING (Jedi) — a long drop buckles the knees unless you rolled out of it (parkour.js)
    if (!wasGrounded && !slammed) landingImpact(impact);
    player.grounded = true; player.airLeft = CFG.player.airJumps;
    player.doubleJumped = false; player.fjUsed = false;   // re-arm the Force-jump takeoff for the next leap
    player.airCutUsed = false;                             // and the aerial cut (jedi/aerial.js)
    player.wallRunUsed = false; player.wallRun = null;
    player.lastGroundT = G.gt;
    // JUMP BUFFER — a jump pressed just before touchdown fires now
    if (!wasGrounded && G.gt - (player.jumpBufT ?? -9) < MOVE.jumpBuffer){ player.jumpBufT = -9; doJump(); }
  } else player.grounded = false;
  // in a walled room the hero goes right up to the walls (to run on them), not a metre short of an invisible line
  // (through the temple doors once they're open: world/doorway.js)
  if (!passageHold(pp, CFG.player.radius)) clampToArena(pp, null, null, shared.arenaWalled && shared.arenaWallFace ? shared.arenaWallFace - CFG.player.radius : 0);
}
