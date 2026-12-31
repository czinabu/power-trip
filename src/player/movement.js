// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Shared movement abilities: dash, jump, wall detection.

import { vaultOver, someoneAhead } from './trooper/vault-over.js';
import { CFG } from '../data/config.js';
import { sfx, S } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { airDashFx, springFx, wallFx } from '../fx/dash-fx.js';
import { G, keys, player, isGunner, isTrooper } from '../state.js';
import { TROOPER } from '../data/trooper.js';
import { rolling } from './trooper/roll.js';
import { tryFlare, slideHop } from './mando/momentum.js';
import { coverJump } from './trooper/cover.js';
import { DJUMP_FORCE, WALLKICK_FORCE } from '../data/mando.js';
import { fwd, rightV, playerPos, stance } from './helpers.js';
import { cancelSwing } from './jedi/combat.js';
import { STEP_UP } from '../world/collision.js';
import { flipStyle, launchFlip } from './anim/agility.js';
import { tryOverflip } from './jedi/overflip.js';
import { MOVE, CONTACT } from '../data/movement.js';
import { tryVault, findLedge, startMantle, requestRoll, hangClimb, wallBeside } from './parkour.js';
import { tutEvent } from '../game/tutor-bus.js';
import { MOBILITY } from '../data/mobility.js';
import { jumpCostMul, inCombat, formMob, duelStep, spendCharge, airborneInCombat } from './mobility.js';
import { forceCostMul, floorCost } from '../data/force-level.js';
import { flowMove } from './flow.js';
import { stepRun } from './jedi/step.js';
import { addFocus } from './jedi/focus.js';
import { rideJump } from './ride.js';

/* MOMENTUM in a chain of moves: each move sends you where it says, instead of piling its push on top of whatever the
   last move left. The run's momentum (moveVel) and the impulses (vel) are steered together. */
// keep only the part of the momentum that goes along (dx, dz): a dash backward out of a run goes backward
function commitTo(dx, dz){
  for (const v of [player.moveVel, player.vel]){
    const a = v.x * dx + v.z * dz;
    v.x = dx * Math.max(0, a); v.z = dz * Math.max(0, a);
  }
}
// turn the momentum to (dx, dz) and keep its speed: a second jump steers the leap toward the stick
function turnTo(dx, dz){
  for (const v of [player.moveVel, player.vel]){
    const sp = Math.hypot(v.x, v.z);
    v.x = dx * sp; v.z = dz * sp;
  }
}
// the face of a tall wall close in front of the body, looked at squarely (the backflip off it), or null
function facedWall(pp){
  const n = wallBeside(pp, MOVE.wallKickReach), f = fwd();
  return n && -(n.x * f.x + n.z * f.z) > MOVE.wallKickFacing ? n : null;
}
// drop the part of the momentum that drives into a surface with outward normal (nx, nz): a wall kick leaves the wall
function offWall(nx, nz){
  for (const v of [player.moveVel, player.vel]){
    const a = v.x * nx + v.z * nz;
    if (a < 0){ v.x -= nx * a; v.z -= nz * a; }
  }
}
// the direction the movement keys point (camera space), or null
function stickDir(){
  const d = V3(0, 0, 0);
  if (keys['w']) d.add(fwd());
  if (keys['s']) d.sub(fwd());
  if (keys['d']) d.add(rightV());
  if (keys['a']) d.sub(rightV());
  return d.lengthSq() > 0.01 ? d.normalize() : null;
}

// one dash too many in a row is only safe at its start (data/mobility.js step.tired)
const dashFresh = st => { const T = MOBILITY.step.tired; return (st ? st.n : stepRun()) >= T.dashFree ? T.dash : 1; };   // (a stretched step was counted as it began)
export function forceDash(){
  if (player.ride && player.ride.dodge) return player.ride.dodge();   // on a speeder: SHIFT is its own (speeder/drive.js)
  if (G.mode !== 'play' || player.mantle || player.hang || player.ride) return;
  if (requestRoll(playerPos())) return;   // SHIFT just before a hard landing rolls out of it instead (free)
  if (player.landStagT > 0) return;
  // IN A FIGHT, SHIFT on the ground is the DUEL STEP; kept down it stretches into the FORCE DASH (stretchDash), and in the
  // air it is the Force dash at once. That spends a charge and some Force. Out of a fight SHIFT just dashes, for free (mobility.js).
  const fight = inCombat();
  if (fight && player.grounded){ duelStep(); return; }
  dash(fight, null);
}
// SHIFT kept down through a duel step (jedi/step.js updateStep): it carries on as the Force dash, the way the keys point now
export function stretchDash(st){ if (inCombat()) dash(true, st); }
function dash(fight, st){
  const A = CFG.abilities.dash;
  const cost = fight ? floorCost(MOBILITY.dash.cost * (formMob().dashCost ?? 1) * forceCostMul('dash'), MOBILITY.dash.cost) : 0;   // (a stronger Force pays less: data/force-level.js)
  if (!G.unlocked.dash || player.cds.dash > 0 || player.force < cost) return;
  if (!spendCharge()) return;
  if (player.atkT > 0) cancelSwing();   // DASH-CANCEL — bail a swing into an evasive dash in any direction
  player.force -= cost;   // the dash spends Force (in a fight)
  if (!st && flowMove('dash') && fight) addFocus(MOVE.flow.focus);   // (a stretched step was counted as it began)
  player.cds.dash = MOBILITY.dash.gap;
  // out of a fight it only gets you there, and one too many in a row covers only its start: past that a blow lands (helpers.js dashSafe)
  player.dashSoftFrom = fight ? G.gt + A.time * dashFresh(st) : 0; player.dashSoftUntil = G.gt + A.time;
  player.dashT = A.time;
  if (!st) player.dashStartT = G.gt;   // PERFECT DODGE reads the dash's start (player/damage.js); a stretched step's is the step's: holding on buys distance, not a second chance at the timing
  player.dodgeKind = 'dash'; player.dashSpent = fight;   // a perfect dodge gives a spent charge back
  if (!isGunner() && stance().swoop) player.momentum = { kind: 'swoop', until: G.gt + A.time + 0.5 };   // ATARU: cut out of it for the Hawk-Bat Swoop (jedi/combat.js)
  else if (!isGunner() && stance().vaultStrike) player.momentum = { kind: 'polevault', until: G.gt + A.time + 0.5 };   // THE SABER STAFF: cut out of it for the Pole Vault (jedi/combat.js)
  if (st){
    player.dashOpen = G.gt + A.time; player.stepGuardUntil = 0; player.formDodge = null; player.rollT = 0;
    player.cds.roll = Math.max(player.cds.roll, A.time + MOBILITY.dash.open);
    player.swingLock = Math.min(player.swingLock || 0, 0.12);
    tutEvent('forceDash');
  } else tutEvent('dash');
  const dir = V3(0,0,0);
  if (keys['w']) dir.add(fwd());
  if (keys['s']) dir.sub(fwd());
  if (keys['d']) dir.add(rightV());
  if (keys['a']) dir.sub(rightV());
  if (dir.lengthSq() < 0.01){ if (st) dir.set(st.dx, 0, st.dz); else dir.copy(fwd()); }
  dir.normalize();
  commitTo(dir.x, dir.z);
  if (st) player.vel.x = player.vel.z = 0;   // (it carries the step on: the two don't add up)
  player.vel.addScaledVector(dir, A.speed * (formMob().dashSpeed ?? 1) * (st ? MOBILITY.dash.stretch : 1));
  // the dash's body move is the form's (data/agility.js): Ataru's butterfly twist and tuck flips, Niman's spin
  // dodge, Djem So's driven slide. The flip only poses the body; the impulse and i-frames above do the work.
  const df = dir.dot(fwd()), drr = dir.dot(rightV());
  const sideDash = Math.abs(drr) >= Math.abs(df);
  const dd = sideDash ? 'side' : (df >= 0 ? 'fwd' : 'back');
  launchFlip({ ...flipStyle('dash', dd), t: 0, dur: 0.44, far: true, side: sideDash ? (drr >= 0 ? 1 : -1) : 1 }, dd);
  if (!player.grounded) airDashFx(playerPos(), dir.x, dir.z, player.vel);   // (off a floor, its dust as the boots leave it: fx/dash-fx.js floorFx)
  S.dash();
}

export function doJump(){
  if (G.mode !== 'play' || player.slamming || player.mantle) return;
  if (player.ride && rideJump()) return;   // SPACE on the cable lets go of it (player/ride.js)
  if (player.hang){ hangClimb(); return; }   // SPACE off a ledge hang pulls you up
  // COYOTE TIME — a jump just after running off a ledge still counts as a ground jump
  const coyote = !player.grounded && player.vy <= 0.5 && G.gt - (player.lastGroundT ?? -9) < MOVE.coyote
                 && G.gt - (player.lastJumpT ?? -9) > MOVE.coyote;
  const onGround = player.grounded || coyote;
  if (tryFlare()) return;   // the Mando, about to hit the ground hard: the jets catch him (mando/momentum.js)
  if (isTrooper() && player.cover){ if (coverJump()) return; }   // in cover: SPACE vaults low cover, or steps off tall cover into a hop (trooper/cover.js)
  if (onGround && !player.blockHeld && !rolling() && tryVault(playerPos())) return;   // running at low cover: up and over it
  // THE ARC TROOPER: a short, heavy hop off the ground, and nothing off it (no wall-kick, no pack): data/trooper.js jump.
  // His dodge is the combat roll (trooper/roll.js)
  if (isTrooper()){
    if (onGround && !rolling() && vaultOver()) return;   // somebody in his way: over them (trooper/vault-over.js)
    if (onGround && !rolling()){ player.vy = CFG.player.jumpVel * TROOPER.jump.vel; player.grounded = false; player.lastJumpT = G.gt; player.slideT = 0; S.jump(); }
    return;
  }
  if (isGunner()){
    // a ground hop to kick off the ground; sustained flight is HOLD SPACE (jetpack in updatePlayer)
    if (onGround){
      // out of a slide: a long, low hop that keeps the slide's speed, on fuel past the first (mando/momentum.js)
      if (player.slideT > 0){ slideHop(); player.slideT = 0; }
      player.vy = CFG.player.jumpVel * 0.9; player.grounded = false; player.lastJumpT = G.gt; S.jump();
    }
    return;
  }
  if (player.landStagT > 0) return;   // knees still buckled from a hard landing
  // (in a fight the evade spends a dash charge; with none left it's a plain jump out of the guard)
  const fight = inCombat();
  // ATARU — guard up, W and SPACE with a foe close in front: the FLIP OVER it, landing at its back (jedi/overflip.js)
  if (fight && player.blockHeld && player.grounded && keys['w'] && stance().overflip && tryOverflip()) return;
  if (player.blockHeld && player.grounded && (!fight || !MOBILITY.air.evadeCharge || spendCharge())){
    // FORCE-ASSISTED EVADE out of the guard — a long, clean acrobatic leap that carries you clear.
    //   W = FRONT handspring · A/D = SIDE flip · S/neutral = BACK flip. Out of a fight the i-frames last the whole
    //   move; in one only its start (MOBILITY.air.evadeIframes), so the landing can be punished.
    player.vy = CFG.player.jumpVel * 0.82;            // low, gliding arc — these COVER GROUND, not height
    player.grounded = false;
    const dur = 0.72;                                 // slower, more cinematic — the spin hangs with the arc
    const safe = fight ? Math.min(dur, MOBILITY.air.evadeIframes * (formMob().evadeIframes || 1)) : dur;
    player.dashT = Math.max(player.dashT, safe); player.dashSoftUntil = 0; if (flowMove('evade')) addFocus(MOVE.flow.focus);
    player.dashStartT = G.gt; player.dodgeKind = 'evade'; player.dashSpent = fight && MOBILITY.air.evadeCharge;
    let dir = 'back', side = 1, push = fwd().multiplyScalar(-20);                               // BACK flip, away
    if (keys['w']){ dir = 'fwd'; push = fwd().multiplyScalar(22); }                             // FRONT handspring, far forward
    else if (keys['a']){ dir = 'side'; side = -1; push = rightV().multiplyScalar(-21); }        // SIDE flip, left
    else if (keys['d']){ dir = 'side'; side = 1; push = rightV().multiplyScalar(21); }          // SIDE flip, right
    const pl = push.length(); commitTo(push.x / pl, push.z / pl);
    player.vel.add(push);
    launchFlip({ ...flipStyle('evade', dir), t: 0, dur, side, evade: true }, dir);                           // the form's flip (data/agility.js)
    sfx(360, 0.12, 'sine', 0.05, 600); S.dash();
    return;
  }
  if (onGround){
    player.vy = CFG.player.jumpVel * (someoneAhead() ? CONTACT.spring : 1);   // (over whoever is in front: nobody is run through, player/contact.js)
    player.grounded = false;
    player.lastJumpT = G.gt;
    return;
  }
  // airborne at a ledge within reach: grab it now rather than spending the double jump
  const pp0 = playerPos();
  const ledge = findLedge(pp0, fwd(), STEP_UP, MOVE.reach);
  if (ledge){ startMantle(pp0, ledge, false); return; }
  // SPACE on a wall-run KICKS OFF the face, and so does SPACE in the air FACING a wall close in front (jumped at it
  // square, so no wall-run caught it: parkour.js): a flip out and up, refreshing the air options so a kick can carry
  // onto the opposite wall for another run. Costs a small Force fee (data/mando.js WALLKICK_FORCE); without the Force it
  // falls through to the double-jump check below. A wall beside or behind you is no kick: that's a double jump.
  const wn = player.wallRun ? V3(player.wallRun.nx, 0, player.wallRun.nz) : facedWall(pp0);
  const kickCost = WALLKICK_FORCE * jumpCostMul();
  if (wn && player.force >= kickCost){
    player.force -= kickCost;
    player.vy = CFG.player.jumpVel * 1.08;
    offWall(wn.x, wn.z);                         // nothing still driving into the wall
    player.vel.addScaledVector(wn, 13);          // launch away from the surface
    player.airLeft = CFG.player.airJumps;        // refresh air options so you can chain kicks
    player.doubleJumped = false;
    const face = pp0.x*wn.x + pp0.z*wn.z - (player.wallRun ? player.wallRun.d ?? MOVE.wallRunHug : wn.d), both = !player.wallRun;   // (where the wall is, for his boots: anim/wall-push.js)
    player.wallRun = null; player.wallRunUsed = false;   // a kick can carry onto the opposite wall for another run
    // FLIP off the wall — kick into a backward somersault facing the way you're looking (push-off direction)
    const spin = (wn.x * fwd().z - wn.z * fwd().x) >= 0 ? 1 : -1;
    const facingWall = (-wn.x) * fwd().x + (-wn.z) * fwd().z;   // >0 = looking INTO the wall → backflip away
    // looking at the wall → flip backward off it; looking away → forward handspring off it
    const wd = facingWall > 0 ? 'back' : 'fwd';
    launchFlip({ ...flipStyle('wall', wd), t: 0, dur: 0.66, side: spin, wall: { x: wn.x, z: wn.z, at: face, both } }, wd);
    const pp = playerPos();
    wallFx(V3(pp.x - wn.x*0.6, pp.y + 0.6, pp.z - wn.z*0.6), wn.x, wn.z);
    sfx(420, 0.12, 'square', 0.06, 900); S.dash();
    return;
  }
  if (player.wallRun) return;   // on the wall SPACE is the kick (no Force for it: nothing), never a double jump up the face
  // JUMP BUFFER — about to touch down: hold the press and jump on landing instead of burning the double jump
  if (player.vy < 0 && pp0.y - (player.groundY || 0) < Math.max(0.6, -player.vy * MOVE.jumpBuffer)){ player.jumpBufT = G.gt; return; }
  // DOUBLE JUMP is only available on the way UP — once you're descending, holding space FLOATS you down instead
  const djCost = DJUMP_FORCE * jumpCostMul();
  if (player.airLeft > 0 && player.vy > 0 && player.force >= djCost){
    player.airLeft--;
    player.force = Math.max(0, player.force - djCost);   // the double jump spends Force
    if (flowMove('leap') && inCombat()) addFocus(MOVE.flow.focus);
    player.doubleJumped = true;        // arms the aerial Force Slam
    tutEvent('doubleJump');
    player.vy = CFG.player.jumpVel * 1.35;   // a big, epic Force-leap on the second jump
    // the form's second-jump move, facing the way you're looking: Ataru's twisting front flip, Niman's layout,
    // Djem So's flipless Force leap (data/agility.js); slowed to hang with the big Force-leap arc
    // the second jump steers the leap: held keys turn the momentum their way, with a slight carry that way (the way
    // you're looking with no keys held)
    const sd = stickDir();
    if (sd && (!airborneInCombat() || formMob().airTurn)) turnTo(sd.x, sd.z);   // in a fight the leap keeps its line (Ataru can still turn it)
    player.vel.addScaledVector(sd || fwd(), 5);
    launchFlip({ ...flipStyle('double'), t: 0, dur: 0.82 }, 'fwd');
    springFx(playerPos(), V3(player.vel.x + player.moveVel.x, 0, player.vel.z + player.moveVel.z));
    S.dash();
  }
}
