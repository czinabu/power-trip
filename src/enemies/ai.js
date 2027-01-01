// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// updateEnemies(): per-frame enemy AI.

import { saluting } from './salute.js';
import { carryOf } from './ready.js';   // (from where it stands ready into the wind-up)
import { MARKS } from '../fx/marks-palette.js';
import { CFG } from '../data/config.js';
import { camera } from '../engine/renderer.js';
import { S } from '../audio/sfx.js';
import { V3, rand, clamp, TMP, dampToward } from '../utils.js';
import { burst } from '../fx/particles.js';
import { G, enemies, solids, isGunner, shared } from '../state.js';
import { MELEE_WINDUP_GAP } from '../data/mando.js';
import { TROOPER } from '../data/trooper.js';
import { playerPos, stance, dashSafe } from '../player/helpers.js';
import { bomberExplode, updateAimLine, warbringerSlam, breakJetpack } from './specials.js';
import { damageEnemy, hostileTargetFor, easeWeaponHome, telegraphWindup, staggerEnemy, onMe } from './damage.js';
import { damageBoss } from '../boss/boss.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { tellFx } from '../fx/tells.js';
import { floater } from '../fx/floaters.js';
import { segBlockedTall, clampToArena, collideSolids } from '../world/collision.js';
import { underfoot } from './footing.js';
import { hurtPlayer } from '../player/damage.js';
import { slipBlow, openSlipped, slipOpens } from '../player/jedi/step.js';
import { MOBILITY } from '../data/mobility.js';
import { blockedOnBlade } from '../player/jedi/clash.js';
import { catchCut, paceCut, putSpin, spinChop } from './cut-reach.js';
import { strokeOn } from './cut-lay.js';
import { enemyDmgScale } from '../game/survival.js';
import { ENGAGE } from '../data/enemies.js';
import { updateDirector, tradesWith, onDeck, usesToken, dropToken, claimToken, rangedSlotFree, noteAim, behindCamera, noteGrenade, packSide } from './director.js';
import { updateNav, navClass, navClearance, navLineClear } from './nav.js';
import { wayTo, routesFrame } from './route.js';
import { watchRunning, cutOff } from './intercept.js';
import { STRAFE_FEEL } from '../data/foe-strafe.js';
import { strafeOf, strafeSide, strafePace, aimSteps, carrySteps, dropSteps } from './strafe.js';
import { clearShot, seesHero, fireSteer, firingFrame, mateInLine } from './firing.js';
import { DUEL, FOOTWORK, PERFECT } from '../data/duel.js';
import { INTENT } from '../data/duel-intent.js';
import { plotTurn, watchSwings } from './duel-intent.js';
import { diffTellMul } from '../data/difficulty.js';
import { unguarded, updateDuel, planAttack, quickStrike, windupPose, strikePose, maybeFeint, chainNext, updateSaberLock, tiredDrag, drainBreath, addPosture, rallyOnParry,
  startCut, closest, cutArc, cutStep, cutLands, measuring, footReach, stringDone, skilled, parriedBlade, missedYou, pressEnd, LOCK } from './duel.js';
import { seenBind } from './bind.js';
import { TROOP_MELEE, TROOP_FIRE, GRENADE, FIRING } from '../data/tactics.js';
import { tickTactics, planTroopMelee, troopFeint, holdTremble, planShot, approachSteer, tryOrder, updateOrder, tryLunge, updateLungeWind,
  updateLunge, dropLungeLine } from './tactics.js';
import { tryGear, updateGear, gearFrame, gearArms } from './beskar.js';
import { tryCast, updateCast, castFrame, castArms } from './foe-cast.js';
import { bindBlade, BIND } from './disarm.js';
import { removeEnemy } from './cleanup.js';
import { throwGrenade, lobClear, grenadeTell } from './grenades.js';
const LOB_FROM = V3();
import { updateLegs } from './gait.js';
import { flowReset, flowPose, flowArms } from './flow.js';
import { updateUpper } from './upper.js';
import { meetCut } from './meet.js';
import { panicStep } from './burning.js';
import { hurlFlying, hurlWall, hurlBodies, hitsWall } from './brace.js';
import { ragTakes, ragStep, ragDown, ragPose, ragReel } from './ragdoll.js';
import { lies, layDown } from './fallen.js';
import { defeatMotion, defeatLife } from './defeat.js';
import { MOVE } from '../data/movement.js';
import { patrolStep, unaware } from './patrol.js';
import { foeAllyTarget, hurtAlly, updateJediEngagements, jediEngagementFor, applyJediEngagement, sharedDuelFlanker } from '../allies/squad.js';
import { mutOn } from '../data/ngplus.js';
import { heroFor } from './targets.js';
import { updateBubble, heldBy, roomOf } from './bubble.js';
import { BUBBLE, ROOM } from '../data/duel-bubble.js';
import { hooks } from '../net/run.js';
import { coverSteer, suppSlow } from './coverfight.js';
import { dangerSteer } from './danger.js';
import { heroRoom } from './heroroom.js';
import { CIV, CIV_TUNE, civSteer, civSeparate, civTarget } from '../game/civilians.js';
import { flungPose, flungLegs, slumpDead } from './flung.js';
import { FLUNG } from '../data/room-react.js';
import { aweStep } from '../game/aura.js';
import { routStep } from './rout.js';
import { fireAt } from './fire.js';
import { updateWays, drawWays, habitOf, waySteer, walksIn, walkOn } from './ways.js';
import { inLine, lineTick, lineTarget, lineStep } from './line.js';
import { stepHaul } from './haul.js';
import { riderStep } from '../speeder/riders.js';
import { raiderStep } from '../speeder/raiders.js';
import { updateBeast } from '../beasts/brain.js';
import { beastFor, beastAim, foeStrikes } from '../beasts/wilds.js';
import { footwork, lightFeet, slideBack, flankDefenseStep, flankDefenseActive, clearFlankDefense, readFlankDefense } from './duel-ground.js';
import { FEET } from '../data/duel-ground.js';
import { updatePlans, drawPlans, planSide, ringMul } from './plans.js';
import { STAGGER, TIER } from '../data/heavy-stagger.js';
import { blowTier } from './stagger.js';

const NAV_EVERY = 0.1;      // seconds between a foe's route checks (the field itself refreshes in nav.js)
const STUCK_AFTER = 0.5;    // window (s) over which a chasing foe must make headway, or it sidesteps to work itself free
const CVS = { x: 0, z: 0, pace: 1 }, DNG = { x: 0, z: 0 };
const FIRE = { x: 0, z: 0, pace: 1, routed: false };
const steer = { x: 0, z: 0 }, appr = { x: 0, z: 0 }, civNudge = { x: 0, z: 0 }, CIV_AIM = V3(0, 0, 0), WAY = { x: 0, z: 0, pace: 1 };

/* THE CROWD'S HOT LOOPS, KEPT SMALL — every foe checks every other foe (separation) and every solid (obstacle avoidance)
   each frame. Inside updateEnemies (too big for the engine's optimizing compiler) those loops boxed each number and made
   an iterator per pass: most of a busy fight's per-frame garbage, and so its GC hitches. Out here they're small plain
   loops the engine optimizes, and a cheap squared-distance check skips every solid out of reach before any square root. */
const SEP = { x: 0, z: 0 }, AV = { str: 0, perp: 0, od: 0, rad: 0 };
function separation(e, x, z, out){
  let sx = 0, sz = 0;
  for (let k = 0, n = enemies.length; k < n; k++){
    const o = enemies[k];
    if (o === e || o.dead) continue;
    const op = o.group.position, dx = x - op.x, dz = z - op.z;
    const d2 = dx*dx + dz*dz;
    if (d2 < 2.6 && d2 > 0.001){ const inv = 0.9/Math.sqrt(d2); sx += dx*inv; sz += dz*inv; }
  }
  out.x = sx; out.z = sz;
}
// the one solid most in the way of heading (hx, hz) from (x, z), or null; its strength and geometry go in `out`
function solidThreat(x, z, hx, hz, er, out){
  let threat = null, threatStr = 0, threatPerp = 0, threatOd = 0, threatRad = 0;
  for (let k = 0, n = solids.length; k < n; k++){
    const c = solids[k];
    if (c.climbable || c.y0) continue;   // shallow steps (the temple dais) and hills are walked OVER, slabs under
    const ox = c.x - x, oz = c.z - z, od2 = ox*ox + oz*oz;
    // (hx + hz ≥ hypot(hx, hz): a bound on the reach that needs no root, so the far solids cost one compare)
    const far = (c.box ? c.hx + c.hz : c.r) + er + 5.5;
    if (od2 > far * far) continue;
    const od = Math.sqrt(od2) || 1;
    const orad = (c.box ? Math.sqrt(c.hx*c.hx + c.hz*c.hz) : c.r) + er + 0.5;
    const look = orad + 5;
    if (od > look) continue;
    const ahead = (ox/od)*hx + (oz/od)*hz;       // is the solid in front of us?
    if (ahead <= 0.15) continue;                 // beside/behind — not in the way
    const perp = -ox*hz + oz*hx;                 // signed lateral offset from our heading
    if (Math.abs(perp) > orad) continue;         // our path already clears it
    const str = (1 - od/look) * ahead;
    if (str > threatStr){ threatStr = str; threat = c; threatPerp = perp; threatOd = od; threatRad = orad; }
  }
  out.str = threatStr; out.perp = threatPerp; out.od = threatOd; out.rad = threatRad;
  return threat;
}

/* is there real cover between a melee foe and its target, tall enough that a swing can't reach over it? A solid the
   target is standing ON doesn't count (the high-ground rule in hurtPlayer handles that) */
function wallBetween(ax, az, b){
  return !!segBlockedTall(ax, az, b.x, b.z, Math.max(1.3, b.y + 0.5));   // low walls you can still be struck over (whichever of them comes first)
}

// a wall tall enough to stop the bolt, right in front of whoever is about to fire it?
function ownCover(p, at){
  const k = FIRING.muzzle;
  return !clearShot(p.x, p.z, p.y, { x: p.x + (at.x - p.x) * k, y: at.y, z: p.z + (at.z - p.z) * k });
}

/* COMMITTED SWINGS (data/enemies.js ENGAGE.commit) — a plain melee foe of a listed type locks its facing late in the
   wind-up and swings down that line, so stepping out to the side gets you clear. Null: it tracks its target all the way. */
// TWO AGAINST ONE (data/enemies.js ENGAGE.trade spread): the one waiting circles so it stands off its partner's side, not
// behind it and not behind you
function deckSide(e, hp){
  const o = tradesWith(e).group.position, p = e.group.position, S = ENGAGE.trade.spread;
  const a = Math.atan2(p.z - hp.z, p.x - hp.x) - Math.atan2(o.z - hp.z, o.x - hp.x), w = Math.atan2(Math.sin(a), Math.cos(a)), d = Math.abs(w) * 180 / Math.PI;
  if (d < S[0]) e.circle = w >= 0 ? -1 : 1;        // (circle -1 goes round the way the angle grows)
  else if (d > S[1]) e.circle = w >= 0 ? 1 : -1;
}
const commitOf = e => e.plan && e.plan.c && e.plan.c.aim && skilled(e) ? ENGAGE.commit[e.plan.c.aim] : !e.warbringer && !e.t.ranged && ENGAGE.commit[e.arm === 'sword' ? 'bruteBlade' : e.type] || null;
// the line a committed foe is aimed down (e.faceY), picked up from how it stands as its attack begins; a planned cut's
// body turn (duel.js cutYaw) goes on top of it each frame
function commitFace(e, g){
  if (!e.cmOn){ e.cmOn = true; e.faceY = g.rotation.y; }
  g.rotation.y = e.faceY;
}
// is the target inside the swing: within `arc` degrees of the line (fx, fz) from the foe, give or take its own body?
function inSwingArc(g, tgt, fx, fz, cm){
  const rx = tgt.x - g.position.x, rz = tgt.z - g.position.z, d = Math.hypot(rx, rz);
  if (d < 0.05) return true;
  const off = Math.acos(clamp((rx * fx + rz * fz) / d, -1, 1));
  return off <= cm.arc * Math.PI / 180 + Math.asin(Math.min(1, ENGAGE.commit.pad / d));
}

/* THE SWING'S SHAPE (0 → 1): the wind-up gathers, tops out at 70% and creeps on through the hold; the cut gathers, is
   quickest as the blow lands half way, and runs out into its follow-through. `lead`: the body, a beat ahead of the arm */
const ease3 = k => k * k * (3 - 2 * k);
const LAID = { keys: true };   // (a blow drawn by its keys: enemies/cut-lay.js)
const windShape = k => 0.95 * ease3(Math.min(1, k / 0.7)) + 0.05 * k;
const lead = k => ease3(Math.min(1, k * 1.3));
const CORPSE = 1.4;   // seconds a body still counts as part of the fight, down (then enemies/fallen.js has it)
const NO_REACT = { ragdoll: 1, knockdown: 1, getup: 1, fade: 1, spawn: 1, lock: 1, lunge: 1, grasped: 1, yield: 1, spared: 1, held: 1 };   // states that own the whole body
const NUDGE_RATE = 20;   // 1/s: a knocked step covers ~85% of its ground in 0.1 s (damage.js nudgeFoe)
const NO_SKID = { ragdoll: 1, knockdown: 1, fade: 1, spawn: 1, lock: 1, grasped: 1, stasis: 1, yield: 1, spared: 1, held: 1 };   // states a shove's skid stops in (they place the body themselves)
const LUNGING = { lungewind: 1, lunge: 1 };
const HOLD_DROP = { windup: 1, strike: 1, lungewind: 1, leapwind: 1, order: 1, cast: 1 };   // what a held foe (e.aiHold) lets go of
const NO_FEET = { ragdoll: 1, knockdown: 1, getup: 1, fade: 1, spawn: 1, grasped: 1, yield: 1, spared: 1, held: 1 };   // (yield, spared: on its knees, game/alignment.js)   // states the legs don't stand in (enemies/gait.js)
// turn toward a heading at a capped rate (the hero's turning weight, data/movement.js MOVE.turnRate)
function turnToward(g, want, rate, dt){
  const d = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y));
  g.rotation.y += clamp(d, -rate * dt, rate * dt);
}
// a big one's own health bar over its head, `up` metres off its feet, turned to the lens
function floatBar(e, up){
  const g = e.group;
  e.hpBar.visible = !e.dead && e.state !== 'fade' && !e.plated && !e.veil;   // (veil: hiding among its echoes, game/twists/voices.js)
  if (!e.hpBar.visible) return;
  e.hpBar.position.set(g.position.x, g.position.y + up, g.position.z);
  e.hpBar.quaternion.copy(camera.quaternion);
  const frac = clamp(e.hp / (e.maxHp || e.hp), 0, 1);
  e.hpBarFill.scale.x = Math.max(0.001, frac);
  e.hpBarFill.position.x = -(1 - frac) * 1.13;
  e.hpBarFill.material.color.setHex(frac > 0.5 ? MARKS.foe.hi : frac > 0.22 ? MARKS.foe.mid : MARKS.foe.low);
}
// flying bodies hit other enemies
function bowlOver(e){
  if (e.vel.length() > 10){
    for (const o of enemies){
      if (o === e || o.dead || o.state === 'ragdoll') continue;
      if (e.group.position.distanceTo(o.group.position) < 1.6){
        if (o.t.beast){ if (e.bowled > G.gt || e.beast === o) continue; e.bowled = G.gt + 1; }   // (a beast isn't knocked clear of it: once a flight, and never by a man it threw itself)
        damageEnemy(o, 25, e.vel.clone().setY(0).normalize(), 18, false, false, e.beastT > G.gt ? { ally: true, wild: true } : undefined);   // (thrown by a beast: not the hero's doing)
      }
    }
  }
}
export function updateEnemies(dtAll){
  const pp = playerPos();
  routesFrame(); firingFrame();   // one route and one look for a place to shoot from, a frame (route.js, firing.js)
  watchSwings();           // whether your last cut hit anything (duel-intent.js)
  watchRunning(dtAll);     // which way each hero is running (intercept.js)
  updateNav(dtAll, pp);    // refresh the flow field toward the player (nav.js)
  updateBubble();       // who is in a 1v1 duel, so the troops round it give it room (bubble.js)
  updateWays(dtAll);       // each side's own way of fighting: who has a part to play, and where it is sent (ways.js)
  updatePlans(dtAll);      // ...and what a group of the Empire's does together: who is sent where, and who called it (plans.js)
  updateJediEngagements();  // divide reachable ordinary threats among Jedi before selecting targets
  updateDirector(dtAll);   // hand out attack tokens before anyone decides to swing
  for (const e of enemies) flowReset(e);   // every pose back as the AI left it, before anything reads it (enemies/flow.js)
  updateSaberLock(dtAll);  // a bind in progress (duel.js) runs before the foe it holds
  for (let i = enemies.length-1; i >= 0; i--){
    const e = enemies[i], g = e.group, t = e.t;
    // a foe held in a co-op blow's freeze (damage.js foeFreeze) runs at a crawl for it, as the whole fight does solo
    let dt = dtAll;
    if (e.freezeT > 0){ e.freezeT -= dtAll; dt *= 0.08; }
    e.st -= dt;
    if (e.hrA){ g.rotation.x -= e.hrA.x; g.rotation.z -= e.hrA.z; g.rotation.y -= e.hrA.y; e.hrA = null; }   // lift last frame's hit reaction off
    if (g.userData.eliteRing) g.userData.eliteRing.rotation.z += dt * 2.5;   // elite halo spins
    if (e.converted && !e.dead){
      e.convT -= dt;
      if (e.convT <= 0) damageEnemy(e, 9999, V3(0,0,1), 4);   // their service ends
    }
    if (e.flash > 0){
      e.flash -= dt;
      g.userData.bodyMat.emissive.setHex(0x66aaff);
      g.userData.bodyMat.emissiveIntensity = 2;
    } else if (e.state === 'stasis' || (e.state === 'grasped' && !e.clinched)){   // (a Mando's clinch is a hand, not the Force: no glow)   // held in the Force (grasped: player/jedi/grasp.js drives the body)
      g.userData.bodyMat.emissive.setHex(0x2288ff);
      g.userData.bodyMat.emissiveIntensity = 0.9 + Math.sin(G.gt*10)*0.3;
    } else if (e.state !== 'windup') g.userData.bodyMat.emissiveIntensity = 0;
    if (e.hitCd > 0) e.hitCd -= dt;
    if (t.beast){ if (!updateBeast(e, dt)){ removeEnemy(e); enemies.splice(i, 1); } else if (e.hpBar) floatBar(e, t.tall); continue; }   // a wild animal: nothing below is its own (beasts/brain.js)
    if (e.raid && raiderStep(e, dt)) continue;   // ...or over open country (speeder/raiders.js)
    if ((e.saddle || e.swept) && riderStep(e, dt)) continue;   // on a speeder: nothing below is his till he's off it (speeder/riders.js)
    if (e.t.officer || e.t.lancer) tickTactics(e, dt);   // order / lunge cooldowns (tactics.js)
    if (e.stunT > 0) e.stunT -= dt;
    stepHaul(e, dt);   // lifted by an unarmed takedown (haul.js)
    // HELD (e.aiHold: a duel's mirror on its mark through the count and between rounds, game/duel-mode.js): a blow it had
    // started is let go, and in the chase it stands its post (e.home) like a training dummy until it's let loose
    if (e.aiHold && !e.dead && HOLD_DROP[e.state]){
      e.state = 'recover'; e.st = Math.min(e.st, 0.2); e.plan = null; e.troop = null; e.counterQueued = false; e.feintAgain = false;
      if (e.aimLine) e.aimLine.visible = false;
    }
    if (e.aimLine && e.state !== 'windup' && e.state !== 'gear') e.aimLine.visible = false;   // the marksman's beam only shows while charging

    // pick a target: a hero (solo, always this browser's; in co-op, whichever one this foe picked: targets.js),
    // or — for mind-tricked units — their old allies. A partner's hero is a puppet here: what this foe does to it
    // is only for show until the shared fight (co-op phase 2) lets their own browser take the blow.
    const engagement=jediEngagementFor(e);
    const hero = engagement && !engagement.group ? (e.hero=engagement) : heroFor(e), hp = hero.pos, remote = !hero.local;
    let tgtPos = hp, tgtEnemy = null, tgtBoss = false;
    // a MISSION foe with a goal (game/mission.js: the ramp during the hold) marches on it, and only turns on the hero
    // when the hero is in its way (within goal.aggro). At the goal it stays and attacks what's there.
    // (nor when it has a part to play in its side's way of fighting: that is done to the hero, enemies/ways.js)
    if (e.goal && !e.converted && !e.wayBusy && Math.hypot(hp.x - g.position.x, hp.z - g.position.z) > e.goal.aggro) tgtPos = e.goal.pos;
    if (e.converted){
      const tt = hostileTargetFor(e);
      if (tt){ tgtPos = tt.pos; tgtEnemy = tt.enemy; tgtBoss = tt.boss; }
      else tgtPos = null;
    }
    // SQUADMATES — a trooper with one of the hero's squad clearly nearer may turn on it instead (allies/squad.js:
    // only the rank and file, and never more than a share of them). It fights it straight: no attack turns, no tricks.
    // THE DUEL BUBBLE — its hero is in a 1v1 (a boss, a champion, a duellist on its turn): the rank and file give it room
    // (bubble.js, data/duel-bubble.js). They'd rather fight the squad, and hold back from the duel when they can't
    const inDuel = !!heldBy(e, hero);
    // (one with a part in its side's way of fighting is after the hero: enemies/ways.js)
    // (one of a row of the moving front keeps to it, and to the men across from him, until a hero is on him: enemies/line.js)
    if (e.line) lineTick(e, dt);
    const inRow = inLine(e);
    if (e.wayBusy || (e.groupPart && e.state !== 'windup' && e.state !== 'strike')) e.onAlly = false;   // (a part in its group's plan, too, once a blow at somebody else is done: enemies/plans.js)
    const wild = e.dead || inDuel ? null : beastFor(e);   // a beast has had a go at it, or is about to (beasts/wilds.js)
    const tgtAlly = e.wayBusy || (e.groupPart && !e.onAlly) ? null : inRow ? lineTarget(e) : wild || (engagement ? applyJediEngagement(e, engagement) : foeAllyTarget(e, hp, inDuel)), onAlly = !!tgtAlly;
    if (wild && tgtAlly === wild){ e.onAlly = true; e.jediEngagement = null; }   // a real beast engagement takes precedence
    const W = habitOf(e);   // how its side carries itself (data/ways.js habit), or null: as the Empire does
    if (onAlly) tgtPos = tgtAlly === wild ? beastAim(wild) : tgtAlly.group.position;
    else if (inRow && e.state === 'chase') tgtPos = e.line.aim || null;
    // THE PEOPLE BEING GOT OUT — a trooper sent at them (game/mission.js civHunt) shoots at the line instead, until the
    // hero comes close enough to make it deal with them first (game/civilians.js)
    let tgtCiv = null;
    if (e.civHunt && !e.converted && !onAlly && t.ranged && Math.hypot(hp.x - g.position.x, hp.z - g.position.z) > CIV_TUNE.hunt.aggro){
      tgtCiv = civTarget(g.position.x, g.position.z, 80, CIV_AIM);
      if (tgtCiv){
        const lead = Math.hypot(CIV_AIM.x - g.position.x, CIV_AIM.z - g.position.z) / (t.boltSpeed || 20) * CIV_TUNE.hunt.lead;
        CIV_AIM.x += (tgtCiv.vx || 0) * lead; CIV_AIM.z += (tgtCiv.vz || 0) * lead;
        CIV_AIM.y = -0.45;   // (fireAt aims 1.4 up from here: a child's chest, not over its head)
        tgtPos = CIV_AIM;
      }
    }
    const held = inDuel && !onAlly && !tgtCiv && !(e.goal && tgtPos === e.goal.pos);   // (one marching on a mission goal keeps marching)
    let tx = 0, tz = 0, dist = 999;
    if (tgtPos){
      TMP.subVectors(tgtPos, g.position); TMP.y = 0;
      dist = TMP.length();
      if (dist > 0.001){ TMP.normalize(); tx = TMP.x; tz = TMP.z; }
    }

    // momentum belongs to the chase: any other state (a windup, a stagger, a knockdown) starts it again from a standstill
    // (a duellist's feet carry their speed over, in and out of it: enemies/duel-ground.js)
    if (e.fw && e.mv && !(e.stunT > 0)){
      if (e.state === 'chase'){ if (e.fwOn){ e.mv.x = e.fw.x; e.mv.z = e.fw.z; } }
      else if (!e.fwOn && lightFeet(e)){ const v = Math.hypot(e.mv.x, e.mv.z), k = v > 2.5 ? 2.5 / v : 1; e.fw.x = e.mv.x * k; e.fw.z = e.mv.z * k; }
      e.fwOn = e.state !== 'chase';
    }
    if (e.stunT > 0 || e.state !== 'chase' && e.state !== 'windup' && e.state !== 'recover') dropSteps(e);
    else carrySteps(e, e.state === 'chase');   // (a shooter's feet: enemies/strafe.js)
    if (e.mv && (e.state !== 'chase' || e.stunT > 0)){ e.mv.x = e.mv.z = 0; e.pivotT = 0; }
    e.walking = false;
    const pressureAlly = (e.state==='chase'||e.state==='recover') && !tgtCiv && !held && !e.way &&
      (e.type==='acolyte'||e.type==='duelist') ? sharedDuelFlanker(e,hero) : null;
    const secondBlade = pressureAlly && (!onAlly||tgtAlly===pressureAlly) ? (onAlly?hp:pressureAlly.group.position) : null;
    if (e.state === 'recover' && secondBlade && tgtPos && lightFeet(e)){
      // Notice the second sword while the current opening still exists.
      // Only the next free chase beat is allowed to react.
      if(e.flankDefense)e.flankDefense.until=0;
      readFlankDefense(e,tgtPos,secondBlade);
    } else if (e.state !== 'chase' && e.flankDefense) clearFlankDefense(e);
    if (e.cmOn && e.state !== 'windup' && e.state !== 'strike') e.cmOn = false;   // (a committed swing's line ends with the attack)
    // may its feet move while it aims, or once it has fired or swung? (a duellist has footwork of its own; not from behind its cover, nor one that is held, or walks in as its side does)
    const freeSteps = (e.state === 'windup' || e.state === 'recover') && (t.ranged || e.state === 'recover' && !e.dp && !(e.openUntil > G.gt) && !(e.wideUntil > G.gt)) && !e.converted && !onAlly && !e.cv && !e.rooted && !(e.stunT > 0) && !e.dummy && !e.aiHold && !e.hyper && !e.waySpot && !e.wayBusy && !!tgtPos && dist < t.range * 1.2 && !(W && (W.walkIn || W.still)) && !(e.give || e.skid);
    switch (e.state){
      case 'spawn':
        g.position.y = (e.floorY || 0) + Math.min(0, -e.st * 6);
        if (e.st <= 0){ g.position.y = e.floorY || 0; e.state = 'chase'; }
        break;
      case 'chase': {
        if (e.patrol && patrolStep(e, dt)) break;   // a guard on his beat who hasn't seen you (enemies/patrol.js): no fight yet
        if (e.line && !(e.stunT > 0) && !e.aiHold && !e.dummy && !(e.routT > G.gt) && !(e.aweT > G.gt) && !(e.panicT > G.gt)){
          const does = lineStep(e, dt, hero, hp);
          if (does === 1) break;
          if (does === 2){   // a shot at the hero from his place in the row: the same tell as any trooper's
            e.wu = e.st = t.windup * diffTellMul(); e.state = 'windup'; telegraphWindup(e); e.heldTell = false;
            e.troop = null; e.plan = null; e.volley = false; e.civShot = false; planShot(e);
            break;
          }
          if (!tgtPos){ tgtPos = hp; tx = hp.x - g.position.x; tz = hp.z - g.position.z; dist = Math.hypot(tx, tz); if (dist > 0.001){ tx /= dist; tz /= dist; } }   // (on his way to it, or done with it: he has the hero to think of)
        }
        const looksAhead = e.waySpot && e.waySpot.face && e.mv && e.mv.x * e.mv.x + e.mv.z * e.mv.z > 9;   // (sent somewhere at a run: it looks where it is going)
        if (looksAhead) turnToward(g, Math.atan2(e.mv.x, e.mv.z), MOVE.combatTurnRate, dt);
        else if (tgtPos && !flankDefenseActive(e)) turnToward(g, Math.atan2(tx, tz), dist < t.range + ENGAGE.ringPad + 3 ? MOVE.combatTurnRate : MOVE.turnRate, dt);
        if (e.stunT > 0) break;   // reeling from a saber hit — no step, no swing this beat
        if (saluting(e)) break;   // answering your flourish with its own: it stands its ground (enemies/salute.js)
        if (e.dummy || e.aiHold){   // TRAINING target (or a held foe: e.aiHold above): it stands and takes it, and walks back to its post when knocked off it
          if (t.kit && !e.dummy && tgtPos === hp && !onAlly && tryGear(e, dt, dist, hp, hero)) break;   // (Kael holds the ring, and has a rifle and a cord for whoever stands off from it: beskar.js)
          const hx = e.home.x - g.position.x, hz = e.home.z - g.position.z, hd = Math.hypot(hx, hz);
          if (hd > 0.5){ g.position.x += hx / hd * e.spd * 0.7 * dt; g.position.z += hz / hd * e.spd * 0.7 * dt; g.rotation.y = Math.atan2(hx, hz); }
          break;
        }
        if (e.routT > G.gt && !e.converted && routStep(e, dt, hp)) break;   // its leader fell: it runs (rout.js)
        if (e.aweT > G.gt && !e.converted && aweStep(e, dt, hp)) break;   // you are walking at him, and he has seen what you do (game/aura.js)
        if (e.panicT > G.gt && panicStep(e, dt, hp)) break;   // on fire: it runs, whatever it was doing (burning.js)
        // DUELLING — a foe that just turned your blade answers at once (duel.js), if a turn is free for it
        if (e.counterQueued && tgtPos && !e.converted && !onAlly){
          e.counterQueued = false;
          const wind = (e.exchWind || DUEL.counterWindup * diffTellMul()) * tiredDrag(e); e.exchWind = 0;   // (the exchange's next beat comes quicker: duel.js rallyParry)
          if (dist < t.range + 1.2 && claimToken(e)){ e.counterAt = G.gt; quickStrike(e, wind); break; }
          e.riposteNext = false;   // (no turn for it: the answer is gone)
        }
        // a trooper that FEINTED comes again straight away, fast (tactics.js)
        if (e.feintAgain && tgtPos && !e.converted && !onAlly){
          e.feintAgain = false;
          if (dist < t.range + 0.8 && claimToken(e)){
            e.state = 'windup'; e.wu = e.st = TROOP_MELEE.feintWindup; e.plan = null; e.troop = null;
            telegraphWindup(e); G.lastMeleeWindupT = G.gt;
            break;
          }
        }
        // OFFICER — calls a volley or a flank with you in sight (tactics.js) · LANCER — plants and lunges from mid range
        // (a side with a way of its own has that instead of the Empire's orders: enemies/ways.js)
        if (t.officer && !e.way && tgtPos && !onAlly && !held && tryOrder(e, dt, dist, tgtPos)) break;   // (no volley called on a duel)
        // (a lancer circling in the ring waits its turn like the rest: it lunges with a token, or to close from afar)
        if (t.lancer && tgtPos && !held && !e.wayBusy && !e.wayHold && !(e.supHold > G.gt) && (e.token || dist > t.range + ENGAGE.ringPad + 1) && tryLunge(e, dt, dist, tgtPos)) break;
        // A NAMED MANDALORIAN — a gun or a gadget between exchanges (enemies/beskar.js)
        if (t.kit && tgtPos === hp && !onAlly && tryGear(e, dt, dist, hp, hero)) break;
        // THE FORCE — a duellist's push when you crowd him, a pull when you stand off (enemies/foe-cast.js)
        if (e.ff && tgtPos === hp && !onAlly && tryCast(e, dist, hero, tx, tz)) break;
        // WARBRINGER mid-boss — periodically LEAPS and quakes the ground where you stand (dash/jump it)
        if (e.warbringer && !e.converted && !e.winded && dist > 4.5 && dist < 17 && (e.leapCd = (e.leapCd || 3) - dt) <= 0){
          e.state = 'leapwind'; e.st = 0.55;
          e.leapTarget = { x: hp.x, z: hp.z }; e.leapFrom = { x: g.position.x, z: g.position.z };
          tellFx('dodge', hp, 5, 0.55);   // the shared dodge-only tell marks the landing zone
          break;
        }
        // PATHING — a grounded foe hunting the player checks its route a few times a second: straight in when the way
        // is open, otherwise along the flow field around cover and live hazards (nav.js). While it's routing, the
        // stalking ring, cover-hugging and local avoidance below stand aside so nothing pulls it back into the wall.
        // An ordinary duellist under actual two-Jedi pressure gets an
        // occasional bounded defensive step before resuming the exchange.
        // No committed wind-up, strike, counter, or recovery is redirected.
        if (secondBlade && !e.waySpot && tgtPos){
          if (flankDefenseStep(e,dt,tgtPos,secondBlade)) break;
        } else if(e.flankDefense) clearFlankDefense(e);
        const er = 0.7 * (t.scale || 1);
        let pathing = false, wx = tx, wz = tz;
        // (the flow field leads to this browser's hero: a foe after anybody else, or sent at a mission's goal, has a route of its own: route.js)
        if (tgtPos && !t.fly){
          if ((e.navT = (e.navT || 0) - dt) <= 0){
            e.navT = NAV_EVERY * rand(0.8, 1.2);
            e.navDirect = wayTo(e, g.position, tgtPos.x, tgtPos.z, navClass(er), NAV_EVERY, tgtPos === hp && !remote, steer);
            e.navX = steer.x; e.navZ = steer.z;
          }
          if (!e.navDirect){ pathing = true; wx = e.navX; wz = e.navZ; }
        }
        // ON THE RUN — a blade makes for where you are going, if it can walk straight there (intercept.js)
        if (!pathing && !t.ranged && !t.bomber && !onAlly && !e.converted && tgtPos === hp && dist > t.range + ENGAGE.cutOff.near && cutOff(g.position, hero, dist, e.spd, FIRE)
          && navLineClear(g.position.x, g.position.z, FIRE.x, FIRE.z, navClass(er))){ const cx = FIRE.x - g.position.x, cz = FIRE.z - g.position.z, cl = Math.hypot(cx, cz) || 1; wx = cx / cl; wz = cz / cl; }
        // PINCER — a token holder sent wide comes at you from an angle off the others (tactics.js)
        if (!pathing && !onAlly && e.appr && tgtPos && approachSteer(e, dt, tgtPos, dist, appr)){ wx = appr.x; wz = appr.z; }
        // ON ITS WAY IN with its turn, a blade swings round you as its kind does (strafe.js)
        if (!pathing && !t.ranged && !onAlly && !e.converted && !e.appr && e.token && tgtPos && dist > t.range && dist < t.range + ENGAGE.ringPad + 1 && strafeOf(e).curve){
          const c = strafeOf(e).curve * clamp((dist - t.range) / 1.5, 0, 1) * (e.sf ? e.sf.side : 1), l = Math.hypot(1, c), ax = (wx - tz * c) / l, az = (wz + tx * c) / l;
          wx = ax; wz = az;
        }
        let mx = wx, mz = wz;
        // separation from other enemies
        separation(e, g.position.x, g.position.z, SEP); mx += SEP.x; mz += SEP.z;
        // STALKING — a melee foe without an attack token holds a ring just outside its reach and circles,
        // so a crowd takes turns instead of piling into one wall of swings (see ENGAGE / director.js)
        // (in a DUEL BUBBLE the melee troops and the saboteurs prowl its edge instead: data/duel-bubble.js hold)
        const stalking = !!tgtPos && !onAlly && !e.wayBusy && ((usesToken(e) && !e.token) || (held && !t.ranged));
        // FOOTWORK — a duellist with its turn measures you from just outside its reach for a beat first (duel.js)
        const measure = !stalking && !!tgtPos && !onAlly && !e.converted && measuring(e, dt, dist);
        const round = measure ? plotTurn(e, dt, dist, hero, tx, tz) : 0;   // ...and may swing round to your open side in it, or press you (duel-intent.js)
        const deck = stalking && !held && tgtPos === hp && onDeck(e);   // two against one: it waits its turn close by, off to the side (director.js)
        let paceMul = 1;
        if ((stalking || measure) && !pathing){
          const ring = measure ? t.range + footReach(e) + FOOTWORK.measure : held ? Math.max(BUBBLE.hold, t.range + ENGAGE.ringPad) : t.range + (deck ? ENGAGE.trade.ring : W ? W.ring : ENGAGE.ringPad * ringMul(e, hero));
          const ST = strafeOf(e), step = round || strafeSide(e, dt, tx, tz, null);   // (its own way of circling: data/foe-strafe.js)
          e.circle = step || e.sf.side;
          if (round && e.sf) e.sf.side = round;
          if (deck){ deckSide(e, tgtPos); e.sf.side = e.circle; }
          // (a hero at WORK has a whole way round to run: they keep outside all of it, and get off it if they are on it)
          const room = held && !measure ? roomOf(hero) : null;
          if (room){
            const rx = room.x - g.position.x, rz = room.z - g.position.z, rd = Math.hypot(rx, rz) || 1e-3, rr = room.ring + ROOM.hold, k = clamp((rd - rr) / 1.5, -1, 1), side = 0.85 * (1 - Math.abs(k) * 0.5);
            mx = (rx * k - rz * e.circle * side) / rd + mx - tx; mz = (rz * k + rx * e.circle * side) / rd + mz - tz;
            if (rd > rr - 1.5 && rd < rr + 3) paceMul = ENGAGE.stalkSpeed;
          } else {
          const radial = clamp((dist - ring) / 1.5, -1, 1) * (measure && dist < ring + 1 ? FEET.measure : 1);   // >0 too far: close in · <0 too close: give ground
          const sepX = mx - tx, sepZ = mz - tz;
          const still = !!(W && W.still) && !measure, side = still || !step ? 0 : 0.85 * (1 - Math.abs(radial) * 0.5);
          const support = stalking && !deck && !measure && !still && tgtPos===hp ? planSide(e,hero) ?? packSide(e,hero,ring) : null;
          const tangent = support==null ? e.circle*side : support + step*ST.sway;
          mx = tx*radial - tz*tangent + sepX;
          mz = tz*radial + tx*tangent + sepZ;
          if (dist < ring + 3) paceMul = W && !measure ? W.stalk : round ? INTENT.circle.pace : measure ? ENGAGE.stalkSpeed : Math.abs(dist - ring) < 0.9 ? strafePace(e, ST.pace) : ST.pace;   // a wary prowl near the fight, a run to rejoin it
          if (still || !step || support!=null) paceMul *= Math.min(1, Math.hypot(mx,mz));   // (it stands there and waits: the Choir)
          }
        }
        const walker = walksIn(e, W) && !held && !onAlly && !e.converted;   // (a side whose gunners come at you instead of keeping their distance: data/ways.js walkIn)
        const keepR = walker ? W.walkIn * 0.5 : Math.max(t.standoff || (t.sniper ? 12 : t.range * 0.7), held ? Math.min(BUBBLE.gunHold, t.range * 0.9) : 0) * (!held && !t.sniper && !t.officer && e.closeIn || 1);   // snipers & officers hold a fixed standoff (and a duel's gunners, its edge)
        // COVER — ranged ground troops (not flyers, who stay airborne by design; not converted allies) check LOS to
        // their target each frame. No clear shot → steer toward the near side of whatever's in the way and hold
        // there (peek) instead of standing exposed in the open. ANTI-TURTLE: after 3s with no shot, give up hiding
        // and path around the cover for a clear shot, so they can't camp forever behind it.
        let exposed = true, lobOk = true;
        if (t.ranged && !t.fly && !e.converted){
          exposed = !tgtPos || (tgtPos === hp ? seesHero(g.position.x, g.position.z, g.position.y, hero) : clearShot(g.position.x, g.position.z, g.position.y, tgtPos));   // (over low cover: firing.js)
          // a grenadier is happy to lob from behind cover, over cover: never over a wall too tall to see past
          // (GRENADE.overCover), nor one the lob would strike (enemies/grenades.js lobClear). Then it flanks like any trooper
          lobOk = exposed || !t.grenade || !tgtPos || !segBlockedTall(g.position.x, g.position.z, tgtPos.x, tgtPos.z, GRENADE.overCover) && lobClear(LOB_FROM.set(g.position.x + tx*0.4, g.position.y + 2.2, g.position.z + tz*0.4), tgtPos);
          e.hideT = (exposed || (t.grenade && lobOk)) ? 0 : (e.hideT || 0) + dt;
        }
        // out of firing range there's nothing to hide from yet: advance. Once a trooper gives up hiding it commits to
        // flanking for a few seconds instead of ducking back behind the first wall it passes
        if ((e.hideT || 0) > 3.0){ e.flankT = 4; e.hideT = 0; }
        if (e.flankT > 0) e.flankT -= dt;
        let toPlace = false;
        const forceExposed = e.flankT > 0 || (tgtPos && dist > t.range) || !!(W && W.noCover);
        if (t.ranged && !t.fly && !e.converted && !exposed && forceExposed){
          // ANTI-TURTLE: done hiding, and firing into the wall is pointless — work around to a clear shot instead
          mx = wx; mz = wz;
        } else if (t.ranged && !t.fly && !e.converted && !exposed){
          const cv = segBlockedTall(g.position.x, g.position.z, tgtPos.x, tgtPos.z, 0) || tgtPos;
          const cr = cv.box ? Math.hypot(cv.hx, cv.hz) : cv.r || 0;
          const awayX = cv.x - tgtPos.x, awayZ = cv.z - tgtPos.z, awayL = Math.hypot(awayX, awayZ) || 1;
          const coverX = cv.x + (awayX/awayL)*(cr + 1.0), coverZ = cv.z + (awayZ/awayL)*(cr + 1.0);
          const toX = coverX - g.position.x, toZ = coverZ - g.position.z, toL = Math.hypot(toX, toZ) || 1;
          mx = toL > 0.6 ? toX/toL : 0; mz = toL > 0.6 ? toZ/toL : 0;
        } else if (t.ranged && dist < keepR){ mx = -tx; mz = -tz; }   // exposed (or flyer) & too close — keep distance
        else if (walker && dist < t.range){   // it keeps coming, and stands its ground when it is near enough
          if (dist > W.walkIn) paceMul = W.pace ? 1 : 0.6; else { mx -= wx; mz -= wz; paceMul = 0.6 * Math.min(1, Math.hypot(mx, mz)); }
        } else if (t.ranged && !t.fly && !e.converted && dist < t.range){
          // in firing range, waiting on a shot — SIDESTEP instead of standing still as a turret
          // (each kind to its own rhythm: strafe.js)
          const step = strafeSide(e, dt, tx, tz, tgtPos === hp ? hero : null) * ENGAGE.strafe;
          mx = (mx - wx) + tx*0.1 - tz*step; mz = (mz - wz) + tz*0.1 + tx*step;
          paceMul = strafePace(e, strafeOf(e).pace) * Math.min(1, Math.hypot(mx, mz) / ENGAGE.strafe);
        }
        // THE COVER FIGHT (against the ARC trooper): its own cover spot, the peek for a shot, the flank round his cover
        // (first of all, out from under the trooper's grenade or barrage: enemies/danger.js)
        DNG.x = mx; DNG.z = mz;
        const fleeing = !e.converted && dangerSteer(e, DNG, CVS);
        mx = DNG.x; mz = DNG.z;
        if (fleeing){ mx = CVS.x; mz = CVS.z; paceMul = 1.2; e.cvHold = false; }
        // SENT SOMEWHERE by its side's way of fighting (ways.js): to the hero's flank, to its place in a rank, to a man down
        else if (e.waySpot && waySteer(e, dt, hp, WAY)){ mx = WAY.x + SEP.x * 0.4 * WAY.pace; mz = WAY.z + SEP.z * 0.4 * WAY.pace; paceMul = WAY.pace; pathing = !!e.waySpot.path; e.cvHold = false; }
        else if (!onAlly && !tgtCiv && tgtPos === hp && !held && !(W && W.noCover) && coverSteer(e, dt, hero, dist, CVS)){ mx = CVS.x; mz = CVS.z; paceMul = CVS.pace ?? 1; e.firing = null; }
        else {
          e.cvHold = false;
          // ITS PLACE IN THE FIRING LINE: open ground of its own with a clear line to you (firing.js)
          if (t.ranged && !t.fly && !e.converted && !onAlly && !tgtCiv && tgtPos === hp && !e.rooted && !walker && !(W && W.noCover) && fireSteer(e, dt, hero, dist, keepR, FIRE)){
            mx = FIRE.x + SEP.x * 0.4; mz = FIRE.z + SEP.z * 0.4; paceMul = FIRE.pace; pathing = FIRE.routed; toPlace = true;
          }
        }
        // OBSTACLE AVOIDANCE — arc around pillars & crates instead of grinding into them.
        // Steer around only the SINGLE most-threatening solid and LOCK the turn direction while we're
        // engaged with it (hysteresis). The old per-solid steering flip-flopped frame to frame, which
        // is what pinned foes against cover; committing to one side lets them flow around it.
        if (!pathing){
          let hx = mx, hz = mz; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
          const threat = solidThreat(g.position.x, g.position.z, hx, hz, er, AV);
          const threatStr = AV.str, threatPerp = AV.perp, threatOd = AV.od, threatRad = AV.rad;
          if (threat){
            // commit to a side: keep steering the same way until this obstacle is behind us
            if (e.avoid !== threat){ e.avoid = threat; e.avoidSide = threatPerp >= 0 ? 1 : -1; }
            const s = e.avoidSide, strength = threatStr * 4.5;
            mx += s * hz * strength; mz += s * -hx * strength;
            // head-on & close → BRAKE (don't ram) so the turn has room to bite
            if (Math.abs(threatPerp) < threatRad * 0.5 && threatOd < threatRad + 1.6){ mx -= hx * 0.7; mz -= hz * 0.7; }
          } else e.avoid = null;
        }
        // THE PEOPLE BEING GOT OUT — a grounded foe gives them room and goes round them, never through (game/civilians.js)
        if (!t.fly && CIV.list.length){ civSteer(e, g.position.x, g.position.z, mx, mz, er, civNudge); mx += civNudge.x; mz += civNudge.z; }
        // JET TROOPER ORBIT — strafe perpendicular to the player so it's a moving aerial threat, not a turret
        if (t.fly){
          e.orbit = strafeSide(e, dt, tx, tz, null) || e.sf.side;
          const pl = Math.hypot(tx, tz) || 1;
          mx += (-tz/pl) * e.orbit * 0.85; mz += (tx/pl) * e.orbit * 0.85;
        }
        // UNSTICK — pinned for a beat (a corner, a crowd at a gap): sidestep toward the open side, then re-route
        if (e.unstickT > 0){
          e.unstickT -= dt;
          const hl = Math.hypot(mx, mz) || 1, ux = mx/hl, uz = mz/hl;
          mx = ux - uz * e.unstickSide * 1.4; mz = uz + ux * e.unstickSide * 1.4;
        }
        const ml = Math.hypot(mx, mz) || 1;
        const slow = W && W.pace && !e.waySpot && dist < W.paceIn && !(e.token && dist < t.range + 4) ? W.pace : 1;   // (a side that walks at you, until one of them has its turn: the Choir)
        const esp = e.rooted ? 0 : e.spd * paceMul * slow * (e.wayPace ?? 1) * (mutOn('berserk') ? 1.3 : 1) * suppSlow(e);   // PINNED (the ARC trooper's SUPPRESS): a crawl · BERSERK mutator: enemies surge in faster · a ROOTED training foe holds its spot
        // MOMENTUM — the hero's ground handling (data/movement.js MOVE): speed builds at `accel`, stopping or turning
        // back against the momentum brakes harder, and reversing hard at speed plants the feet for a beat (a pivot)
        const mv = e.mv || (e.mv = { x: 0, z: 0 });
        let wantX = (mx/ml) * esp, wantZ = (mz/ml) * esp;
        const msp = Math.hypot(mv.x, mv.z);
        if (e.pivotT > 0) e.pivotT -= dt;
        else if (msp > MOVE.pivotMinSpeed && esp > 0 && wantX*mv.x + wantZ*mv.z < Math.cos(MOVE.pivotAngle) * esp * msp) e.pivotT = MOVE.pivotTime;
        if (e.pivotT > 0) wantX = wantZ = 0;
        const dvx = wantX - mv.x, dvz = wantZ - mv.z, dvl = Math.hypot(dvx, dvz);
        const against = esp === 0 || wantX*mv.x + wantZ*mv.z < 0 || e.pivotT > 0;
        if (dvl > 1e-3){ const a = Math.min(dvl, (against ? MOVE.brake : MOVE.accel) * dt) / dvl; mv.x += dvx * a; mv.z += dvz * a; }
        g.position.x += mv.x * dt;
        g.position.z += mv.z * dt;
        e.walking = paceMul * slow < 1 && esp < STRAFE_FEEL.run;   // the wary prowl is a walk; the run to rejoin, or a quick strafe, a run
        // remember where this step started, to check after collision whether it went anywhere (out of the scrum only:
        // stalkers circling at the ring are meant to hold their ground)
        e.stepX = g.position.x - mv.x * dt; e.stepZ = g.position.z - mv.z * dt;
        e.stepWant = (!t.fly && (toPlace || dist > t.range + ENGAGE.ringPad + 1.5)) ? esp * dt : 0;
        // (grounded y comes from the surface height set after collision — so foes can WALK UP the dais; flyers hover)
        if (dist < t.range + footReach(e) && !stalking && !measure && !fleeing){
          if (t.bomber){ e.state = 'fuse'; e.st = t.fuse; tellFx('area', g.position, t.blastR, t.fuse); }   // light the fuse
          else if (e.wayBusy || e.wayHold){ /* it has a part to play, or holds its blow while others play theirs (ways.js) */ }
          // COVER GATE: a hidden ranged ground trooper won't commit to a windup it can't land — it just keeps
          // peeking (cover-seeking movement above) until exposed or the anti-turtle valve kicks in.
          else if (t.ranged && !t.fly && !e.converted && !exposed && (!t.grenade || !lobOk)){ /* no clear shot (or lob) — keep peeking, or flank for one */ }
          // the cover fight: ducked behind its cover (or pinned there by his fire), it keeps its head down (enemies/coverfight.js)
          else if (e.cvHold && !t.grenade){ /* down behind cover */ }
          // a melee foe on the far side of tall cover doesn't swing at the wall — it keeps routing around
          else if (!t.ranged && !e.converted && wallBetween(g.position.x, g.position.z, tgtPos)){ /* go around */ }
          // the hero is DOWN (game/revive.js): a blade doesn't finish them, it circles and waits; the squad is coming
          else if (!t.ranged && !e.converted && !onAlly && hero.down){ /* hold */ }
          // DISARMED (Shii-Cho's Disarming Slash, player/jedi/combat.js): its blaster is on the ground for a few seconds
          // (or a duellist's blade, bound and taken by Makashi: enemies/disarm.js, until it calls it back to its hand)
          else if (!e.converted && (t.ranged ? e.disarmUntil > G.gt : !!e.disarm)){ /* empty-handed — keeps its distance */ }
          // RANGED SLOTS: only a few troopers aim at once, so a firing line staggers its shots
          else if (t.ranged && !e.converted && !onAlly && !tgtCiv && !rangedSlotFree(t, hero)){ /* hold — sidestep and wait */ }
          // another foe is standing in the way of the shot, or it is still shoulder to shoulder with one on the way to its place: it
          // gets clear first, and doesn't wait for ever (firing.js)
          else if (t.ranged && !t.fly && !t.grenade && !e.converted && !onAlly && !tgtCiv && (e.lineT = toPlace && (SEP.x || SEP.z) || mateInLine(e, g.position.x, g.position.z, tgtPos) ? (e.lineT || 0) + dt : 0) > 0 && e.lineT < FIRING.patience){ /* holds its fire */ }
          // a DUEL BUBBLE: no detonators lobbed into a duel (data/duel-bubble.js)
          else if (held && t.grenade){ /* waits for the squad, or the duel's end */ }
          // the Warbringer out of breath can't swing: it stands blowing until it has recovered (duel.js)
          else if (e.winded && !e.converted){ /* catching its breath */ }
          // MELEE WINDUP STAGGER: hostile (non-converted) melee foes share a cooldown so a crowd doesn't all coil &
          // swing at once — ranged/converted foes are unaffected (already standoff/ally-targeted, not a swarm problem).
          else if (t.ranged || e.converted || onAlly || G.gt - (G.lastMeleeWindupT ?? -9) >= MELEE_WINDUP_GAP){
            // a swing coiled BEHIND the camera gets a longer tell, so off-screen hits stay fair
            const rear = !e.converted && !onAlly && !remote && (!t.ranged || t.grenade) && behindCamera(g.position);   // (a grenadier's throw too)
            e.wu = t.windup * (rear ? (t.grenade ? GRENADE.rearWindup : ENGAGE.rearWindup) : 1) * (e.converted || onAlly ? 1 : diffTellMul());   // DIFFICULTY: longer tells on Padawan
            if (e.suppT > G.gt && t.ranged) e.wu *= TROOPER.command.suppress.windup;   // PINNED: it takes its time over the shot
            e.state = 'windup'; e.st = e.wu; telegraphWindup(e); e.heldTell = false;
            if (!e.converted && !onAlly && !tgtCiv) noteAim(e, hero);   // (the next one waits a beat: director.js)
            if (t.grenade && !e.converted && !onAlly) grenadeTell(e, hero);
            // a duellist picks its line, and whether this one is a feint, a held strike or the start of a string; a plain
            // trooper may hold or feint (tactics.js); a line trooper plans a double-tap or a held aim
            e.troop = null; e.volley = false;
            if (onAlly) e.plan = null;   // a plain blow or a plain shot at a squadmate
            else if (e.dp && !e.dp.brace && !t.ranged && !e.converted) planAttack(e);   // (the Warbringer keeps the brute's held overhead: tactics.js)
            else { e.plan = null; if (t.ranged) planShot(e); else planTroopMelee(e); }
            // a shot at the people being got out: one bolt, a slow wind-up and a line painted all the way to them, so
            // there's time to get in its way or put it down (game/civilians.js)
            e.civShot = !!tgtCiv;
            if (tgtCiv){ e.burstPlan = 0; e.troop = null; e.wu = e.st = e.wu * CIV_TUNE.hunt.tell; if (CIV.onAim) CIV.onAim(e, tgtCiv); }
            if (!t.ranged && !e.converted && !onAlly) G.lastMeleeWindupT = G.gt;
          }
          // else: another melee foe just committed to a swing — hold in chase this frame and retry next frame
        }
        break;
      }
      case 'fuse': {
        // SABOTEUR — still rushing, but now armed: blink/whine faster as the fuse burns, then DETONATE.
        if (tgtPos) g.rotation.y = Math.atan2(tx, tz);
        const burn = 1 - Math.max(e.st, 0) / t.fuse;     // 0→1
        const fx = e.navDirect === false ? e.navX : tx, fz = e.navDirect === false ? e.navZ : tz;   // around cover, not into it
        g.position.x += fx * e.spd * 1.05 * dt; g.position.z += fz * e.spd * 1.05 * dt;   // lunges the last step in
        const blink = (Math.sin(G.gt * (10 + burn*40)) * 0.5 + 0.5);
        if (g.userData.bombCore){ g.userData.bombCore.scale.setScalar(1 + burn*0.8 + blink*0.4); g.userData.bombCore.material.color.setHex(blink > 0.5 ? 0xffffff : t.eye); }
        g.userData.bodyMat.emissive.setHex(0xff7a1a); g.userData.bodyMat.emissiveIntensity = burn * 1.8 * blink;
        if ((e.fuseBeep = (e.fuseBeep || 0) - dt) <= 0){ S.fuse(g.position, burn, onMe(e)); e.fuseBeep = 0.22 - burn*0.14; }
        if (e.st <= 0 && !e.dead){ bomberExplode(e); e.hp = 0; damageEnemy(e, 9999, V3(tx,0,tz), 2); }   // consumed by its own blast
        break;
      }
      case 'windup': {
        // a COMMITTED swing turns with its target at a capped rate, then locks where it's aimed a beat before it comes
        const cm = commitOf(e);
        if (!cm){
          // (a wide cut straight after one that went by you: it comes round, it doesn't snap round)
          if (e.cmOn && e.plan){ turnToward(g, Math.atan2(tx, tz), 11, dt); if (Math.sin(g.rotation.y) * tx + Math.cos(g.rotation.y) * tz > 0.995) e.cmOn = false; }
          else g.rotation.y = Math.atan2(tx, tz);
        } else {
          commitFace(e, g);
          if (tgtPos && e.st > cm.lock * (e.converted || onAlly ? 1 : diffTellMul())){ turnToward(g, Math.atan2(tx, tz), cm.turn, dt); e.faceY = g.rotation.y; }
        }
        walkOn(e, W, tx, tz, dist, dt);   // (a gunner of a side that never stops coming: ways.js)
        if (freeSteps) aimSteps(e, dt, tx, tz, tgtPos === hp ? hero : null, false, e.st, suppSlow(e));   // it keeps moving as it aims, if its kind does (strafe.js)
        const heavy = !!t.heavy;
        g.userData.bodyMat.emissive.setHex(e.converted ? 0x33cc55 : (e.plan && e.plan.side === 'T') ? 0xfff0e0 : blowTier(e) ? 0xffa020 : 0xff2a18);   // a thrust white, a heavy cut and a string's finisher amber
        // (a held strike's extra beat sits at the apex: the coil completes over the base wind-up, then waits)
        const wk = (e.plan || e.troop) ? clamp((e.wu - Math.max(e.st,0)) / (e.wuBase || e.wu), 0, 1) : 1 - Math.max(e.st,0)/(e.wu || t.windup);
        if (e.plan && maybeFeint(e, wk)) break;   // a FEINT: it snaps to the other side and comes in fast
        if (e.troop && troopFeint(e, wk)) break;  // a trooper's feint: it checks the swing, then comes again fast
        // anticipation: COIL hard and fast, then hold at the apex (a readable pause before the blow)
        const coil = windShape(wk), charge = Math.pow(wk, 0.5);
        g.userData.bodyMat.emissiveIntensity = (0.4 + charge * charge * 2.4) + Math.sin(G.gt*30)*0.25*charge;   // pulsing charge
        // the whole body COILS away from the strike — leans back & loads down onto the rear foot
        // (a shooter settles forward into its weapon instead)
        g.rotation.x = t.ranged && !t.grenade ? coil * 0.07 : -coil * (heavy ? 0.55 : 0.4);
        // (vertical position is owned by the surface-height step after collision — keep the coil/lean tell only)
        // eyes flare wide as the strike charges
        if (g.userData.eye){ const eg = g.userData.eye.geometry, lens = eg && eg.userData.lens ? 0.1 : 1, s = 1 + charge*(heavy?1.4:0.9)*lens; g.userData.eye.scale.set(g.userData.eyeBase.x*s, g.userData.eyeBase.y*(1+charge*1.6*lens), g.userData.eyeBase.z); }   // (a whole visor swells within its helmet; an eye can be a group, with no geometry)
        e.coil = coil;
        // the weapon REARS BACK & HIGH — a huge, unmistakable tell (a duellist's shows the line it will come in on)
        if (e.plan){
          windupPose(e, coil);
          // FOOTWORK — a duellist that wound up from the edge of your reach steps in through the wind-up (duel.js)
          // ...and one already in reach keeps its feet moving until the blade is about to come (duel-ground.js)
          if (!onAlly && !tgtCiv && tgtPos && dist <= t.range * 0.9 && dist < DUEL.guardRange && lightFeet(e)) footwork(e, dt, dist, tx, tz, e.st > Math.max(FEET.still, cm ? cm.lock * diffTellMul() : 0) ? FEET.windup * suppSlow(e) : 0, !remote);
          else if (e.fw) e.fw.x = e.fw.z = 0;   // (stepping straight in: no old sideways step left over for when it gets there)
          if (footReach(e) && dist > t.range * 0.9 && !e.converted){ const v = (e.plan.press ? INTENT.press.inSpeed : FOOTWORK.inSpeed) * dt; g.position.x += tx * v; g.position.z += tz * v; }
        } else if (g.userData.staff){
          g.userData.staff.rotation.z = 0.5 - coil * 2.9;
          g.userData.staff.rotation.x = 0.3 + coil * 0.9;
        } else if (g.userData.weaponArm && t.officer){
          g.userData.weaponArm.rotation.x = carryOf(g.userData)[0] * (1 - coil) - coil * 1.5;   // the officer levels its sidearm
          g.userData.weaponArm.rotation.z = carryOf(g.userData)[1] * (1 - coil) - coil * 0.1;
        } else if (g.userData.weaponArm){
          g.userData.weaponArm.rotation.x = carryOf(g.userData)[0] * (1 - coil) - coil * (heavy ? 3.05 : 2.45);   // brute hauls the maul way overhead (a grenadier: the throw)
          g.userData.weaponArm.rotation.z = carryOf(g.userData)[1] * (1 - coil) + coil * (heavy ? 0.9 : 0.6);
        }
        holdTremble(e, wk);   // a held swing shakes at the apex
        // the Warbringer's overhead comes down unblockable: the shared parry-or-dodge tell flares as the hold LETS GO, a
        // fixed beat before the maul lands (data/duel.js WARBRINGER.swing.cue), so the parry is read off it, not guessed
        if (e.dp && e.dp.brace && e.st <= ((e.swing && e.swing.cue) || 0.2) && !e.heldTell){ e.heldTell = true; tellFx('parry', g.position, 3.6, 0.5); }
        // charging embers stream off the weapon near the apex
        if (charge > 0.6 && Math.random() < (heavy ? 0.5 : 0.32))
          burst(V3(g.position.x + tx*0.3, g.position.y + (heavy?3.0:2.3), g.position.z + tz*0.3), heavy ? 0xff5522 : t.eye, 1, 3, 4, 0.7);
        // MARKSMAN — paint a laser sight on the player that brightens to white as the shot charges (the dodge tell)
        if ((t.sniper || e.civShot) && tgtPos)
          updateAimLine(e, V3(g.position.x, g.position.y+1.4, g.position.z), V3(tgtPos.x, tgtPos.y+1.4, tgtPos.z), wk);
        if (e.st <= 0){
          if (t.ranged){
            if (tgtPos && t.grenade){
              // GRENADIER — lob a detonator where the target will be (a little lead, a little scatter)
              const v = e.converted || onAlly ? null : hero.vel, L = GRENADE.lead, sc = GRENADE.scatter;
              const at = V3(tgtPos.x + (v ? v.x * L : 0) + rand(-sc, sc), 0, tgtPos.z + (v ? v.z * L : 0) + rand(-sc, sc));
              throwGrenade(e, V3(g.position.x + tx*0.4, g.position.y + 2.2, g.position.z + tz*0.4), at, e.converted);
              if (!e.converted && !onAlly) noteGrenade(hero);   // the next grenadier waits its turn (enemies/director.js)
              if (g.userData.weaponArm) g.userData.weaponArm.rotation.x = 0.5;   // the arm follows through
            } else if (tgtPos && !t.fly && !e.converted && ownCover(g.position, tgtPos)){ e.burstPlan = 0;   // it has been shoved, or you have gone, and there is a wall at its muzzle
            } else if (tgtPos){
              fireAt(e, tgtPos, 0, held); e.shotAt = G.gt;
              if (e.burstPlan && !e.civShot){ e.burstLeft = e.burstPlan; e.burstT = TROOP_FIRE.burstGap; }   // a double-tap: one more behind it
            }
            e.volley = false;
            if (!e.dead){ e.state = 'recover'; e.st = t.recover; }
            g.userData.bodyMat.emissiveIntensity = 0;
          } else {
            // melee: commit to a visible swing the player can time a parry against
            e.state = 'strike'; e.st = e.swDur = (t.swing || 0.16) * (e.plan && e.plan.swingMul || 1); e.struck = false; e.whiffT = 0; e.lunged = 0;
            if (e.plan) startCut(e, cm ? dist * Math.max(0, tx * Math.sin(e.faceY) + tz * Math.cos(e.faceY)) : dist);   // its step in, spread through the strike (duel.js); a committed cut steps down its own line
            if (e.form || t.weapon === 'saber') S.swing(e.form || 'niman', g.position); else S.whoosh(g.position, heavy, onMe(e));   // (a lightsaber foe: the saber's swing, placed)   // the whoosh of the swing starting (a form master's blade in its form's voice)
          }
        }
        break;
      }
      case 'strike': {
        const cm = commitOf(e);   // a committed swing keeps the line it locked in the wind-up
        if (cm) commitFace(e, g); else g.rotation.y = Math.atan2(tx, tz);
        const sx = cm ? Math.sin(e.faceY) : tx, sz = cm ? Math.cos(e.faceY) : tz;
        const heavy = !!t.heavy;
        const sw = e.swDur || t.swing || 0.16;
        const k = clamp(1 - Math.max(e.st,0)/sw, 0, 1);   // 0→1 through the chop
        const chop = e.plan && e.plan.c && e.plan.c.yaw ? spinChop(k, e.plan.hitK) : ease3(k), body = lead(k);   // the hips and the chest go first, the arm whips through after them
        g.userData.bodyMat.emissive.setHex(e.converted ? 0x33cc55 : 0xff6633);
        g.userData.bodyMat.emissiveIntensity = (1 - k) * 1.6;
        // body whips from the coiled lean-back through to a committed forward pitch
        g.rotation.x = (heavy ? -0.55 : -0.4)*(1-body) + (heavy ? 0.32 : 0.22)*body;
        if (g.userData.eye) g.userData.eye.scale.copy(g.userData.eyeBase);
        if (e.plan) strikePose(e, chop, body);
        else if (g.userData.staff){
          g.userData.staff.rotation.z = -2.4 + chop * 3.4;   // whip the staff down across the body
          g.userData.staff.rotation.x = 0.9;
        } else if (g.userData.weaponArm){
          g.userData.weaponArm.rotation.x = (-0.35 - (heavy?2.7:2.1)) + chop * (heavy ? 4.0 : 3.4);   // chop forward & down, fast
          g.userData.weaponArm.rotation.z = (1 - chop) * (heavy ? 0.9 : 0.6);
        }
        if (!e.plan && strokeOn(e)) paceCut(e, LAID, tgtPos);
        else if (e.plan && e.plan.c && e.plan.c.yaw && strokeOn(e)) putSpin(e, chop);
        else if (e.dp && e.plan) paceCut(e, cutArc(e), tgtPos);   // (its blade where it will be shown, for the judging: a parry goes to meet it)
        // the blow lands at the apex of the swing — parry by clicking RMB right here
        let lunge = e.plan && !e.struck ? cutStep(e, k, sx, sz) : 0;   // a duellist's cut carries its feet in (duel.js)
        // a plain trooper's lunge: carried in over the swing up to the blow, never into the body
        const ahead = dist * (cm ? tx*sx + tz*sz : 1);
        if (!e.plan && !e.struck){
          const L = Math.min((heavy ? 0.9 : 0.5) * Math.min(1, k / 0.5) - (e.lunged || 0), Math.max(0, ahead - closest(e)));
          if (L > 0){ g.position.x += sx*L; g.position.z += sz*L; e.lunged = (e.lunged || 0) + L; lunge = L; }
        }
        if (!e.struck && k >= (e.plan ? e.plan.hitK : 0.5)){
          e.struck = true; e.struckTier = blowTier(e); if (e.struckTier === 1) e.cutRes = null; e.missK = null;   // (missK: how this blow missed, if it did: duel.js missedYou)
          const thrust = !!(e.plan && e.plan.side === 'T');
          if (e.plan) cutLands(e);
          const pressed = e.plan && e.plan.press ? 'gone' : null;   // (a press got away from leaves no opening: duel.js pressEnd)
          const unblockable = thrust || !!(e.dp && e.dp.brace);   // a thrust, or the Warbringer's overhead
          // REACH — the blow lands only if the weapon really gets there: the lunge closes in (never into the body), then
          // the target has to be inside the weapon's reach. Step back out of a slow wind-up and it whiffs.
          // (a committed swing lunges down its own line: how far the target is along it, not how far away. `lunge`: this frame's part)
          let reached = (cm && tgtPos ? Math.hypot(tgtPos.x - g.position.x, tgtPos.z - g.position.z) : dist - lunge) <= t.range * ENGAGE.reach + (thrust ? ENGAGE.thrustReach : 0);
          let wide = !!(reached && cm && tgtPos && !inSwingArc(g, tgtPos, sx, sz, cm));
          // YOUR DUEL STEP against it (player/jedi/step.js): slipped clean, only got away from, or read and followed
          const line = e.dp && e.plan ? e.plan.side : null, yours = !e.converted && !onAlly && !remote && tgtPos === hp;   // (a duellist's strike comes in on a line: your guard meets it there, player/jedi/guardline.js)
          const read = e.plan && e.plan.read, slip = yours ? slipBlow(e, reached && !wide, line, read) : null;
          if (slip === 'caught' && dist - lunge <= t.range * ENGAGE.reach + (thrust ? ENGAGE.thrustReach : 0) + MOBILITY.step.read.reach){ reached = true; wide = false; }
          if (!reached) e.missK = 'back';   // you were out of its reach
          // SIDESTEPPED — in reach, but out to the side of where the swing was aimed: it cuts air (the maul, the ground)
          // and the foe is left facing where you were, a little longer in its recovery
          if (wide){
            if (slip !== 'safe') e.whiffT = cm.whiff;
            e.missK = 'side';
            if (heavy && !e.plan){ G.shake = Math.max(G.shake, 0.12); burst(V3(g.position.x+sx*1.6, 0.3, g.position.z+sz*1.6), 0xbbbbbb, 6, 6, 3); }
            if (!e.converted && !onAlly && !remote && tgtPos === hp && !slip) floater(V3(g.position.x, g.position.y + 1.2, g.position.z), 'SIDESTEPPED', '#9fe6ff');
          } else if (reached){
            if (heavy && e.plan) G.shake = Math.max(G.shake, 0.2);   // (a brute's sword: no floor struck)
            else if (heavy){ G.shake = Math.max(G.shake, 0.3); burst(V3(g.position.x+sx, 0.3, g.position.z+sz), 0xbbbbbb, 6, 6, 3); }
            if (e.converted){
              if (tgtEnemy) damageEnemy(tgtEnemy, t.dmg * CFG.convertDmgMult, V3(tx,0,tz), 10);
              else if (tgtBoss) damageBoss(t.dmg * CFG.convertDmgMult);
            } else if (onAlly){
              if (tgtAlly === wild) foeStrikes(e, wild, t.dmg); else hurtAlly(tgtAlly, t.dmg * enemyDmgScale(), g.position);
            } else if (remote){
              if (hooks.hurt) hooks.hurt(e, t.dmg * enemyDmgScale() * (thrust ? DUEL.thrustDmg : 1) * (e.plan && e.plan.dmg || 1), g.position, thrust ? 'thrust' : e.dp && e.dp.brace ? 'brace' : 'melee', unblockable, 0, 0, null, read);   // their browser parries or takes it
            } else {
              // a THRUST drives through a held guard: parry it or get out of the way
              const rip = e.riposteNext && e.dp && e.dp.riposte || 1; e.riposteNext = false;   // a Djem So master's answer to a block (data/foe-forms.js)
              const res = hurtPlayer(t.dmg * enemyDmgScale() * (thrust ? DUEL.thrustDmg : 1) * (e.plan && e.plan.dmg || 1) * rip, g.position, false, true, false, { unblockable, line, by: e, tier: e.struckTier });   // melee — blocked by high ground
              if (res === 'none' && dashSafe()) e.missK = 'side';   // dashed through it
              if (e.dp && e.plan && (res === 'parried' || res === 'blocked')) catchCut(e, cutArc(e), res === 'parried');
              e.cutRes = res;   // (a twist that called this cut wants to know how you met it: game/twists/threecuts.js)
              if (res === 'parried'){
                // perfectly parried — the weapon is knocked wide and the foe STUMBLES, wide open
                // the Warbringer's posture takes the parry; a full bar breaks it open (duel.js), otherwise it reels as any brute does
                // a duellist may keep the EXCHANGE going: it recovers to meet your riposte instead of reeling (duel.js)
                // VAAPAD finds the SHATTERPOINT: the next cut on this foe lands double (player/jedi/combat.js)
                if (!isGunner() && stance().shatter){ e.shatterUntil = G.gt + 4; burst(V3(g.position.x, 1.6, g.position.z), 0xd08bff, 10, 3, 2); }
                // MAKASHI binds a duellist's blade: no exchange, and the riposte off the bind disarms it (disarm.js)
                // (held there, open, rather than reeling: the answer is the riposte, not a finisher)
                // (a skilled blade is bound only once its guard is worn: data/duel.js PERFECT.bindAt)
                const sk = skilled(e), worn = !sk || e.sparring || e.posture >= e.dp.posture * PERFECT.bindAt;   // (a training partner is always bound: the lesson is the move)
                const bound = !isGunner() && !!stance().bind && worn && bindBlade(e);
                // A SKILLED BLADE: the parry strains its guard and the duel goes on; only a guard it breaks is thrown open (duel.js)
                if (!bound && sk){ parriedBlade(e, -tx, -tz); break; }
                if (!bound && rallyOnParry(e)) break;
                if (bound){ e.state = 'recover'; e.st = BIND.window; e.openUntil = G.gt + BIND.window; }
                else if (!(e.dp && e.dp.brace && addPosture(e, DUEL.posture.parry, -tx, -tz))){ staggerEnemy(e, -tx, -tz); e.st *= STAGGER.parried[TIER[e.struckTier]] || 1; }
                drainBreath(e, DUEL.breath.parried);
                break;
              } else if (res === 'blocked'){
                blockedOnBlade(e);   // its weapon rebounds off your guard (player/jedi/clash.js)
                // SORESU wears the attacker out: a duellist loses breath on every blocked blow, a plain trooper reels
                // after a few (STANCES.soresu blockTire)
                const tire = !isGunner() ? stance().blockTire : 0;
                if (tire){
                  if (e.breath != null) drainBreath(e, tire);
                  else if ((e.tireN = (e.tireN || 0) + 1) >= 3){ e.tireN = 0; staggerEnemy(e, -tx, -tz); }
                }
              } else if (res === 'hit'){
                burst(V3(hp.x, 1.5, hp.z), 0xff5533, 6, 5, 3);
              }
            }
          }
          if (slip === 'clean') openSlipped(e, slipOpens());   // slipped: it is open, and its string ends there
          else if (slip === 'safe') e.missK = pressed;         // got away with it: nothing won
          else if (remote && e.missK && hooks.past && hooks.past(e, line, read)) e.missK = pressed;   // (a guest's own screen says how it slipped it: net/foefire.js)
        }
        if (e.st <= 0 && e.state === 'strike'){
          if (chainNext(e)) break;   // a duellist's STRING: the next cut winds up straight out of this one
          const how = e.plan && e.plan.press ? pressEnd(e) : e.missK, miss = how && !e.dead && !e.converted && !onAlly ? missedYou(e, how) : 0; e.missK = null;   // its last blow found nobody, or it pressed you to the end: open (duel.js)
          if (miss){ e.state = 'recover'; e.st = miss; e.openUntil = how === 'spent' ? 0 : G.gt + miss; e.whiffT = 0; if (e.token) dropToken(e, true); g.userData.bodyMat.emissiveIntensity = 0; break; }
          if (e.plan && !e.dead) stringDone(e);   // the string is over: a duellist skips back out of reach (duel.js)
          const whiff = e.whiffT || 0; e.whiffT = 0;   // (a sidestepped swing: longer getting its weapon back)
          if (!e.dead){ e.state = 'recover'; e.st = t.recover + whiff; }
          if (!e.dead && !e.converted) e.openUntil = G.gt + (t.recover + whiff) * DUEL.open.share;   // OPENING: it has swung, it's open (data/duel.js)
          if (e.token) dropToken(e, true);   // swung — step back into the ring and let the next foe in
          g.userData.bodyMat.emissiveIntensity = 0;
        }
        break;
      }
      case 'recover':
        if (e.burstLeft > 0 && (e.burstT -= dt) <= 0){   // the double-tap's second bolt
          e.burstLeft--; e.burstT = TROOP_FIRE.burstGap;
          if (tgtPos && !e.dead) fireAt(e, tgtPos, TROOP_FIRE.burstSpread, held);
        }
        if (!(e.openUntil > G.gt)) walkOn(e, W, tx, tz, dist, dt);
        if (freeSteps){ aimSteps(e, dt, tx, tz, tgtPos === hp ? hero : null, true, 0, suppSlow(e)); turnToward(g, Math.atan2(tx, tz), FEET.turn, dt); }
        // squared off between strikes: it circles, presses or gives ground (duel-ground.js); standing open, it only shuffles
        if (!onAlly && !tgtCiv && tgtPos && dist < DUEL.guardRange && lightFeet(e)){
          const open = e.openUntil > G.gt || e.wideUntil > G.gt;
          footwork(e, dt, dist, tx, tz, (open ? FEET.open : 1) * suppSlow(e), !remote);
          if (!open && !e.fw.group) turnToward(g, Math.atan2(tx, tz), FEET.turn, dt);
        }
        if (!e.dp || unguarded(e) || dist >= DUEL.guardRange) easeWeaponHome(g, dt);   // (a duellist settles into its guard instead: duel.js)
        g.rotation.x = dampToward(g.rotation.x, 0, dt, 10);
        if (g.userData.eye) g.userData.eye.scale.copy(g.userData.eyeBase);
        if (e.st <= 0){ e.state = 'chase'; g.rotation.x = 0; }
        break;
      case 'leapwind': {   // WARBRINGER — coil down hard, weapon hauled overhead, before the pounce
        g.rotation.y = Math.atan2(tx, tz);
        const k = 1 - Math.max(e.st, 0)/0.55;
        g.userData.bodyMat.emissive.setHex(0xff3a1a); g.userData.bodyMat.emissiveIntensity = k*2.2;
        g.rotation.x = -0.4*k;
        if (g.userData.weaponArm){ g.userData.weaponArm.rotation.x = carryOf(g.userData)[0] * (1 - k) - k*2.95; g.userData.weaponArm.rotation.z = carryOf(g.userData)[1] * (1 - k) + k*0.6; }
        if (k > 0.5 && Math.random() < 0.4) burst(V3(g.position.x, g.position.y+3.2, g.position.z), 0xff5a3a, 1, 4, 4, 0.7);
        if (e.st <= 0){ e.state = 'leap'; e.st = 0.5; S.whoosh(g.position, true, true); }
        break;
      }
      case 'leap': {   // WARBRINGER — a tall arc onto the marked landing spot, then a quaking SLAM
        const k = clamp(1 - Math.max(e.st, 0)/0.5, 0, 1);
        g.position.x = e.leapFrom.x + (e.leapTarget.x - e.leapFrom.x) * k;
        g.position.z = e.leapFrom.z + (e.leapTarget.z - e.leapFrom.z) * k;
        g.position.y = underfoot(e) + Math.sin(k * Math.PI) * 4.8;
        g.rotation.x = 0.25 * Math.sin(k * Math.PI);
        if (g.userData.weaponArm) g.userData.weaponArm.rotation.x = -2.9 + k*3.4;   // chop the maul down through the arc
        if (k >= 1 && e.state === 'leap'){
          g.position.y = underfoot(e); g.rotation.x = 0;
          warbringerSlam(e, g.position.clone());
          e.state = 'recover'; e.st = 0.6; e.leapCd = rand(4.5, 7);
          easeWeaponHome(g, 0.5);
        }
        break;
      }
      case 'stagger': {
        if (e.slump && e.st < FLUNG.slump.up) e.slump = 0;   // up off the wall (enemies/flung.js)
        // a parried foe reels — leans back, weapon flung up, fully exposed
        g.userData.bodyMat.emissive.setHex(0xffcc44);
        g.userData.bodyMat.emissiveIntensity = Math.max(0, e.st) * 0.9;
        if (g.userData.weaponArm) g.userData.weaponArm.rotation.x = dampToward(g.userData.weaponArm.rotation.x, 0.9, dt, 9);
        if (g.userData.staff){ g.userData.staff.rotation.z = dampToward(g.userData.staff.rotation.z, 1.7, dt, 9); }
        g.rotation.x = (e.slump ? -0.1 : -0.34) * Math.min(1, Math.max(e.st,0) * 2.2);   // recoil back, then recover upright
        if (e.stumble > 0){ e.stumble -= dt; g.position.x += tx * -3.4 * dt; g.position.z += tz * -3.4 * dt; }
        if (e.st <= 0){ e.state = 'recover'; e.st = 0.4; g.rotation.x = 0; g.userData.bodyMat.emissiveIntensity = 0; }
        break;
      }
      case 'lock':   // blade to blade with the hero: duel.js drives the bind
        break;
      case 'order':      // OFFICER — arm up, calling it (tactics.js)
        updateOrder(e, dt, tx, tz);
        break;
      case 'gear':       // A NAMED MANDALORIAN — one of its guns or gadgets (beskar.js)
        updateGear(e, dt, hero, tx, tz);
        break;
      case 'cast':       // A DUELLIST'S PUSH OR PULL (foe-cast.js)
        updateCast(e, dt, dist, hero, tx, tz);
        break;
      case 'lungewind':  // LANCER — planted, marking the line (tactics.js)
        if (tgtPos) updateLungeWind(e, dt, tgtPos); else e.state = 'chase';
        break;
      case 'lunge':
        updateLunge(e, dt, hp, remote);
        break;
      case 'grasped': break;
      case 'sig': break;   // a final boss's signature move: boss/finale.js runs the body   // the Jedi's grasp moves the body (player/jedi/grasp.js)
      case 'stasis':
        if (e.st <= 0){
          e.state = 'chase';
          g.rotation.x = 0; g.rotation.z = 0;
          if (!e.dead) g.position.y = underfoot(e);
          g.userData.bodyMat.emissiveIntensity = 0;
        }
        break;
      case 'ragdoll': {
        if (e.slump){   // thrown dead into a wall: down it slides, and it is left sitting there (enemies/flung.js)
          e.vel.y -= 14 * dt; const fl = underfoot(e); g.position.y = Math.max(fl, g.position.y + e.vel.y * dt);
          if (g.position.y <= fl){ e.vel.set(0, 0, 0); e.state = 'fade'; e.st = CORPSE; }
          break;
        }
        // a reaction to what the killing cut took (enemies/defeat.js) owns the body until it lets go
        if (ragReel(e, dt)) break;   // (driven back a step on his feet first: enemies/ragdoll.js)
        if (ragTakes(e)){            // the body gone limp
          ragStep(e, dt);
          if (ragDown(e)){ e.state = 'fade'; e.st = CORPSE; }
          bowlOver(e);
          break;
        }
        const dm = defeatMotion(e, g, dt);
        if (dm === 'down'){ e.state = 'fade'; e.st = CORPSE; break; }
        if (dm) break;
        const wasY = g.position.y; e.vel.y -= 22 * (shared.gravMul ?? 1) * dt;
        g.position.addScaledVector(e.vel, dt); const fl = underfoot(e, wasY);
        if (e.crumple){
          // CRUMPLE — a foe dropped by a fist or a knee buckles and falls onto its back where it stood
          const to = e.crumple === 'front' ? 1.5 : -1.5;   // (shot from behind: down on its face)
          g.rotation.x = dampToward(g.rotation.x, to, dt, 5); g.rotation.z = dampToward(g.rotation.z, 0, dt, 8);
          if (e.crumpleYaw) g.rotation.y += e.crumpleYaw * dt * Math.max(0, 1 - Math.abs(g.rotation.x) / 1.4);   // (spun by a string of hits)
          if (g.position.y <= fl){
            g.position.y = fl; e.vel.y = 0; e.vel.x *= Math.max(0, 1 - dt * 8); e.vel.z *= Math.max(0, 1 - dt * 8);
            if (Math.abs(g.rotation.x) > 1.4){ e.vel.set(0,0,0); e.state = 'fade'; e.st = CORPSE; }
          }
          break;
        }
        /* THE FALL — the body goes the way the blow threw it, in its own frame (the group turns YXZ: enemies/mesh.js):
           driven back from the front it topples onto its back, from behind onto its face, twisting a little off the
           line; a big launch flips it over once in the air. The limbs fold as it goes (enemies/gait.js, upper.js
           fallPose). Where it flies and lands is unchanged. */
        if (!e.fall){
          const sy = Math.sin(g.rotation.y), cy = Math.cos(g.rotation.y), sp = Math.hypot(e.vel.x, e.vel.z);
          const fw = e.vel.x * sy + e.vel.z * cy, sd = e.vel.x * cy - e.vel.z * sy;
          e.fall = { s: fw > 0.3 * sp ? 1 : -1, roll: clamp(-sd / Math.max(sp, 1), -1, 1) * 0.35 + (Math.random() - 0.5) * 0.2,
                     flip: sp > 11 && e.vel.y > 4, yaw: e.fallYaw ?? (Math.random() - 0.5) * (sp > 8 ? 2.4 : 0.8) };   // (fallYaw: a sideways sweep spins it, enemies/damage.js)
        }
        const F = e.fall, up = g.position.y > fl + 0.05;
        if (F.flip && up){ g.rotation.x += F.s * dt * 7.5; g.rotation.y += F.yaw * dt; }
        else {
          if (F.flip){ g.rotation.x = Math.atan2(Math.sin(g.rotation.x), Math.cos(g.rotation.x)); F.s = g.rotation.x >= 0 ? 1 : -1; F.flip = false; }   // landed: onto whichever side it came down on
          g.rotation.x = dampToward(g.rotation.x, F.s * 1.5, dt, up ? 4 : 9);
          if (up) g.rotation.y += F.yaw * dt * 0.6;
        }
        g.rotation.z = dampToward(g.rotation.z, F.roll, dt, 5);
        if (g.position.y < fl){
          g.position.y = fl;
          if (Math.abs(e.vel.y) > 3){ e.vel.y *= -0.35; e.vel.x *= 0.6; e.vel.z *= 0.6; burst(g.position, 0x888888, 3, 3, 2); }
          else {
            e.vel.x *= Math.max(0, 1 - dt * 10); e.vel.z *= Math.max(0, 1 - dt * 10); e.vel.y = 0;   // a short skid, not a dead stop
            if (Math.abs(g.rotation.x - F.s * 1.5) < 0.2 && e.vel.x * e.vel.x + e.vel.z * e.vel.z < 0.5){
              e.vel.set(0,0,0);
              if (e.dead){ e.state = 'fade'; e.st = CORPSE; }
              else { e.state = 'chase'; g.rotation.x = 0; g.rotation.z = 0; e.fall = null; }
            }
          }
        }
        bowlOver(e);
        break;
      }
      // LIVE KNOCKDOWN — a CONTROLLED floor: the body tips onto its back (capped, never upside-down or on its
      // side), arcs to the ground, lies stunned (no moving/attacking), then GETS UP. Y is clamped so it can't
      // sink through the floor.
      case 'knockdown': {
        const wasY = g.position.y; e.vel.y -= 22 * (shared.gravMul ?? 1) * dt;
        g.position.addScaledVector(e.vel, dt); const fl = underfoot(e, wasY);
        g.rotation.x = dampToward(g.rotation.x, -1.15, dt, 7);   // tip onto the back, capped
        g.rotation.z = dampToward(g.rotation.z, 0, dt, 9);       // never roll onto the side
        if (g.position.y <= fl){
          g.position.y = fl;
          if (e.t.fly) breakJetpack(e);   // a jet trooper slammed into the floor: on foot from here
          if (e.vel.y < -4){ e.vel.y *= -0.3; e.vel.x *= 0.55; e.vel.z *= 0.55; burst(g.position, 0x888888, 3, 3, 2); }   // one small bounce
          else { e.vel.set(0,0,0); if (e.st <= 0){ e.state = 'getup'; e.st = 0.5; } }
        }
        if (g.position.y < fl) g.position.y = fl;
        break;
      }
      case 'getup': {   // rise back to a clean upright stance, then resume the fight
        e.vel.set(0,0,0); g.position.y = underfoot(e);
        g.rotation.x = dampToward(g.rotation.x, 0, dt, 9);
        g.rotation.z = dampToward(g.rotation.z, 0, dt, 9);
        if (g.userData.bodyMat) g.userData.bodyMat.emissiveIntensity = 0;
        if (e.st <= 0){ e.state = 'chase'; g.rotation.set(0, g.rotation.y, 0); }
        break;
      }
      // YIELDED (game/alignment.js): on its knees, blade thrown down, until it is spared, struck down or takes it back
      case 'yield':
        e.vel.set(0, 0, 0); e.kneel = Math.min(1, (e.kneel || 0) + dt * 3);
        if (e.st <= 0){ e.kneel = 0; e.yielding = false; e.state = 'getup'; e.st = 0.6; }
        break;
      // BEATEN IN A TEST, a blade at the neck: how it kneels is game/held-strike.js
      case 'held': e.vel.set(0, 0, 0); break;
      // SPARED: it bows its head on its knees, and then it is gone from the fight in a breath of the Force
      case 'spared':
        e.vel.set(0, 0, 0); e.kneel = Math.min(1, (e.kneel || 0) + dt * 3);
        g.rotation.x = dampToward(g.rotation.x, 0.32, dt, 4);
        if (e.st <= 0){
          if (!e.leaves) burst(V3(g.position.x, g.position.y + 1.1, g.position.z), 0x9fd8ff, 14, 2.5, 2.5, 0.9);   // (one who gets up and walks home: game/kesh-turn.js)
          removeEnemy(e); enemies.splice(i, 1);
        }
        break;
      case 'fade':
        // cleared off the field with no blow (a boss down, his men with him): they go limp where they stand
        if (!e.rag && e.dead && ragTakes(e)){ e.vel.set(0, 0, 0); e.swept = true; }
        if (e.rag) ragStep(e, dt);
        else if (e.st < 0.6 && !lies(e)) g.position.y -= dt * 1.1;   // (what can't lie there sinks away into the ground)
        // out of the fight, but not off the floor: the body is left where it fell (enemies/fallen.js)
        if (e.st <= 0){ if (lies(e)) layDown(e); else removeEnemy(e); enemies.splice(i,1); }
        break;
    }
    if ((e.bindSaid || e.bindSeen) && LOCK.foe !== e) seenBind(e, dt);   // (co-op: bound with another player's blades, enemies/bind.js)
    if (e.dp && !e.dead) updateDuel(e, dt, dist);   // guard, posture, the guard arc (duel.js)
    else { if (e.postBar) e.postBar.visible = false; if (e.formTag) e.formTag.visible = false; if (g.userData.guardArc) g.userData.guardArc.visible = false; }  // the dead don't keep a posture bar (or a form tag) up through the ragdoll
    // VAAPAD's mark: the Shatterpoint it found glints violet on the foe until the strike comes (player/jedi/combat.js)
    if (e.shatterUntil > G.gt && !e.dead && Math.random() < dt * 10) burst(V3(g.position.x + rand(-0.15, 0.15), g.position.y + 1.35 + rand(-0.2, 0.2), g.position.z + rand(-0.15, 0.15)), 0xd08bff, 1, 0.6, 0.4, 0.55);
    if (e.lungeLine && e.lungeLine.visible && !LUNGING[e.state]) dropLungeLine(e);   // knocked out of a lunge: the line goes
    // ranged-hit recoil — a quick backward flinch that reads as "I felt that"
    if (e.flinch > 0){
      e.flinch -= dt;
      if (!e.dead && (e.state === 'chase' || e.state === 'recover')){
        const k = Math.max(0, e.flinch) / 0.15;
        // driven the way the hit pushes: back from the front, forward from behind, sideways from the flank
        g.userData.bodyMat.emissiveIntensity = Math.max(g.userData.bodyMat.emissiveIntensity, k);
      }
    }
    // HIT REACTION spring (damage.js hitReact): rock with the blow, overshoot a touch, settle; laid over the pose
    if (e.hr){
      const r = e.hr, free = !e.dead && !NO_REACT[e.state];
      if (!free){ r.x = r.z = r.y = r.vx = r.vz = r.vy = 0; }
      else if (r.x || r.z || r.y || r.vx || r.vz || r.vy){
        const K = 320, C = 16, h = Math.min(dt, 1 / 30);
        r.vx += (-K * r.x - C * r.vx) * h; r.x = clamp(r.x + r.vx * h, -0.6, 0.6);
        r.vz += (-K * r.z - C * r.vz) * h; r.z = clamp(r.z + r.vz * h, -0.5, 0.5);
        r.vy += (-K * r.y - C * r.vy) * h; r.y = clamp(r.y + r.vy * h, -0.5, 0.5);
        if (Math.abs(r.x) + Math.abs(r.z) + Math.abs(r.y) + Math.abs(r.vx) + Math.abs(r.vz) + Math.abs(r.vy) < 1e-3){ r.x = r.z = r.y = r.vx = r.vz = r.vy = 0; }
        g.rotation.x += r.x; g.rotation.z += r.z; g.rotation.y += r.y; e.hrA = { x: r.x, z: r.z, y: r.y };
      }
    }
    // JET TROOPER hover — drive altitude to ~1.5 above the player (so flying up never escapes it) with a gentle bob.
    // Death (ragdoll) and a knockdown are exempt, so a slain or floored flyer falls under gravity instead of the hover
    // holding it up against the knock (that fight left it skidding on its back across the arena, never shooting).
    if (e.t.fly && !e.dead && e.state !== 'ragdoll' && e.state !== 'knockdown' && e.state !== 'fade' && e.state !== 'spawn' && e.state !== 'grasped'){
      const flyH = clamp(heroFor(e).pos.y + 1.5, 2.4, 9) + Math.sin(G.gt*2 + i) * 0.22;
      g.position.y = dampToward(g.position.y, flyH, dt, 4);
      if (g.userData.thrusters){ const fl = 0.7 + Math.abs(Math.sin(G.gt*18 + i)) * 0.5; for (const th of g.userData.thrusters) th.material.opacity = fl; }
    }
    // KNOCKED A STEP: a blow's short shove (a bolt's flinch, a kick, a brute rocked back: damage.js nudgeFoe) is covered
    // over a few frames, fast off the blow and easing to a stop, instead of the body jumping there in one
    if (e.nudge){
      if (e.dead || NO_SKID[e.state]) e.nudge = null;
      else {
        const k = 1 - Math.exp(-NUDGE_RATE * dt);
        g.position.x += e.nudge.x * k; g.position.z += e.nudge.z * k;
        e.nudge.x *= 1 - k; e.nudge.z *= 1 - k;
        if (e.nudge.x * e.nudge.x + e.nudge.z * e.nudge.z < 1e-4) e.nudge = null;
      }
    }
    slideBack(e, dt, !!NO_SKID[e.state]);   // DRIVEN BACK by a blow in a duel (enemies/duel-ground.js)
    // SHOVED: a Force shove too light to floor it skids it back on its feet, easing to a stop (damage.js shoveSlide).
    // Run before the solids below, so a pillar or crate in the way stops the skid
    if (e.skid){
      if (e.dead || NO_SKID[e.state]) e.skid = null;
      else {
        g.position.x += e.skid.x * dt; g.position.z += e.skid.z * dt;
        const k = Math.exp(-CFG.abilities.shove.decay * dt);
        e.skid.x *= k; e.skid.z *= k;
        if (e.skid.x * e.skid.x + e.skid.z * e.skid.z < 0.04) e.skid = null;
        else if (!e.t.fly && Math.random() < dt * 14) burst(V3(g.position.x + rand(-0.2, 0.2), g.position.y + 0.08, g.position.z + rand(-0.2, 0.2)), 0x9a9080, 1, 1.2, 0.8, 0.4);   // the feet drag a trail of dust
      }
    }
    // grounded, living foes can't walk through solid pillars/crates — they path around (skip while airborne-knocked /
    // flying). climb=true lets them MOUNT shallow steps (the temple dais) so they pursue you up it; the support
    // height is then applied so they STAND on the surface underfoot (flat floor = 0). Tall sheer crates still block.
    if (e.rails && e.state === 'sig' && !e.dead){ if (e.flyY != null) g.position.y = e.flyY; }   // (running from somebody: its route takes it over things, game/runner.js)
    else if (!e.dead && !e.t.fly && e.state !== 'ragdoll' && e.state !== 'knockdown' && e.state !== 'fade' && e.state !== 'spawn' && e.state !== 'leap' && e.state !== 'grasped'){
      heroRoom(e, dt);   // (nor through a hero: enemies/heroroom.js)
      if (CIV.list.length) civSeparate(g, 0.7 * (e.t.scale || 1));   // (never through someone being got out: game/civilians.js)
      const wx = g.position.x, wz = g.position.z;
      const sup = collideSolids(g.position, 0.7 * (e.t.scale || 1), true);
      if (e.skid && e.wallT > G.gt){   // skidding from a Push into something solid
        const ox = g.position.x - wx, oz = g.position.z - wz, ol = Math.hypot(ox, oz);
        if (ol > 1e-3) hitsWall(e, ox / ol, oz / ol, -(e.skid.x * ox + e.skid.z * oz) / ol);
      }
      g.position.y = e.flyY != null ? e.flyY : sup + (e.flipY || 0);   // (flyY: held at one height over whatever is under it, boss/magistrate-sky.js. the stride's bob is the legs': enemies/gait.js; an Ataru master's backflip lifts it: duel.js)
    }
    // STUCK CHECK — over a short window, a chasing foe that covered under a third of the ground it tried to (pinned in
    // a corner, or jittering back and forth against one) picks the more open side, sidesteps there and re-routes
    if (e.stepWant > 0 && e.state === 'chase'){
      if (!(e.progT > 0)){ e.progX = e.stepX; e.progZ = e.stepZ; e.progWant = 0; e.progT = 0; }
      e.progT += dt; e.progWant += e.stepWant;
      if (e.progT >= STUCK_AFTER){
        const moved = Math.hypot(g.position.x - e.progX, g.position.z - e.progZ);
        if (moved < e.progWant * 0.3 && !(e.unstickT > 0)){
          const l = navClearance(g.position.x - tz*1.6, g.position.z + tx*1.6), r = navClearance(g.position.x + tz*1.6, g.position.z - tx*1.6);
          e.unstickSide = l >= r ? 1 : -1;   // the side of the line to the target with more room
          e.unstickT = 0.6; e.navT = 0;
        }
        e.progT = 0;
      }
    } else e.progT = 0;
    e.stepWant = 0;
    // MID-BOSS health bar — float it overhead, billboard to the camera, scale the fill left-anchored
    if (e.hpBar) floatBar(e, 2.7 * g.scale.x);
    // a flung or floored body can't pass through a pillar or crate: it is pushed out and rebounds off the face
    if ((e.state === 'ragdoll' || e.state === 'knockdown') && !e.t.fly){
      const bx = g.position.x, bz = g.position.z, by = g.position.y;
      collideSolids(g.position, 0.5 * (e.t.scale || 1), false);
      g.position.y = by;
      const mx = g.position.x - bx, mz = g.position.z - bz;
      if (mx || mz){ const m = Math.hypot(mx, mz), nx = mx / m, nz = mz / m, vn = e.vel.x * nx + e.vel.z * nz; if (vn < 0){ if (vn < -3) hurlWall(e, nx, nz); if (slumpDead(e, nx, nz, -vn)) e.wallT = 0; if (e.state === 'knockdown') hitsWall(e, nx, nz, -vn); e.vel.x -= nx * vn * 1.4; e.vel.z -= nz * vn * 1.4; } }
    }
    if (e.hurlT > G.gt && (e.state === 'ragdoll' || e.state === 'knockdown')) hurlBodies(e);
    const ax = g.position.x, az = g.position.z, thrown = hurlFlying(e), go = e.wallT > G.gt && (e.skid || e.state === 'knockdown' && e.vel), gx = go ? go.x : 0, gz = go ? go.z : 0;
    clampToArena(g.position, (e.state === 'ragdoll' || e.state === 'knockdown') ? e.vel : null, e);
    if (thrown && (ax !== g.position.x || az !== g.position.z)) hurlWall(e, Math.sign(g.position.x - ax), Math.sign(g.position.z - az), true);   // (the edge of the arena is a wall too)
    if (go && (ax !== g.position.x || az !== g.position.z)) hitsWall(e, Math.sign(g.position.x - ax), Math.sign(g.position.z - az), ax !== g.position.x ? Math.abs(gx) : Math.abs(gz));
    // SAFETY — a LIVING foe must never be stuck under the floor or pitched into a broken (side/upside-down) angle.
    if (!e.dead){
      if (g.position.y < 0) g.position.y = 0;
      if (e.state !== 'knockdown' && e.state !== 'getup' && e.state !== 'ragdoll' && e.state !== 'grasped'){
        if (g.rotation.x > 1.7 || g.rotation.x < -1.7) g.rotation.x = 0;   // not a pose any normal state uses
        if (g.rotation.z > 1.0 || g.rotation.z < -1.0) g.rotation.z = 0;
      }
    }
    // LEGS — the hero's planted-foot gait on what the unit actually did this frame (enemies/gait.js)
    if (t.kit) gearFrame(e, dt);
    if (e.ff) castFrame(e, dt, tgtPos === hp ? hero : null, dist);
    flowPose(e, g, dt);   // one move runs into the next (enemies/flow.js)
    meetCut(e, dt);       // ...and a duellist's weapon goes to meet your blade (enemies/meet.js)
    flungPose(e, g, dt);
    updateLegs(e, g, dt, e.legMode || flungLegs(e) || (e.reelT > 0 && e.dead ? 'ground' : e.dead || NO_FEET[e.state] ? 'off' : (t.fly || e.state === 'leap') ? 'air' : e.walking ? 'walk' : 'ground'));   // (legMode: a final boss's move sets it, boss/finale.js)
    // UPPER BODY — aim, look, breathe, kick and flinch over the pose (enemies/upper.js)
    const off = unaware(e);   // (a guard who hasn't seen you isn't looking at you: he looks where he faces, and stands easy)
    e.atEase = off && !e.patrol.look;
    updateUpper(e, g, dt, off ? null : tgtPos, e.upperMode || (e.state === 'stasis' ? 'hold' : e.dead || NO_REACT[e.state] && !e.bind ? 'off' : 'on'));   // (e.bind: a saber lock held in both its hands, data/binds.js)
    if (e.dp && (e.state === 'strike' || e.held) && !(e.cutLay && e.cutLay.laid)) paceCut(e, cutArc(e), tgtPos);   // its blade is on you, or on yours, as its blow lands (cut-reach.js)
    flowArms(e, dt);
    if (t.kit) gearArms(e, dt);
    if (e.ff) castArms(e, dt);
    if (e.rag) ragPose(e, true);   // limp: every joint where the fall has put it (enemies/ragdoll.js)
    if (e.dead) defeatLife(e, g, dt);   // the knees, a droid's throes, the dropped blaster (enemies/defeat.js)
  }
  drawWays(dtAll);   // what each side is up to, as every screen shows it (ways.js)
  drawPlans(dtAll);  // ...and a group's shout, and its gunners on one knee (plans.js)
}
