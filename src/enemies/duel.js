// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Duelling foes: guards and posture, feints, delayed strikes, strings, counters, bolt deflection, and the saber lock.

import { guardHeld, takePlot } from './duel-intent.js';
import { INTENT } from '../data/duel-intent.js';
import * as THREE from 'three';
import { CFG } from '../data/config.js';
import { stamDelay } from '../player/stamina.js';
import { PERFECT, DUEL, DUEL_PROFILES, WARBRINGER, WARBRINGER_PROFILE, GUARD_POSE, BLOCK_POSE, WIND, FOE_CUTS, FOE_STRINGS, FOOTWORK, STRING_DIFF } from '../data/duel.js';
import { scene, camera } from '../engine/renderer.js';
import { sfx, S } from '../audio/sfx.js';
import { BLADE_AUDIO } from '../audio/saber.js';
import { event } from '../audio/events.js';
import { V3, rand, clamp, TMP, dampToward, dampAngle } from '../utils.js';
import { burst } from '../fx/particles.js';
import { floater, callout, screenFlash } from '../fx/floaters.js';
import { sparks, clashFlash, clashSparks } from '../fx/ink.js';
import { spawnHitSpark, spawnGroundShock } from '../fx/vfx.js';
import { G, enemies, player, isGunner } from '../state.js';
import { fwd, playerPos, stance, heldGrip } from '../player/helpers.js';
import { formPostureMul } from '../player/jedi/fury.js';
import { DROPS, staggerEnemy, damageEnemy, flinchEnemy, windupSound } from './damage.js';
import { hurtPlayer } from '../player/damage.js';
import { readStep } from '../player/jedi/step.js';
import { enemyDmgScale } from '../game/survival.js';
import { showBanner } from '../ui/banners.js';
import { tacticsRamp } from './tactics.js';
import { tutEvent } from '../game/tutor-bus.js';
import { dropShield } from './shield-cuts.js';
import { dropToken } from './director.js';
import { tellFx } from '../fx/tells.js';
import { heroesHere } from '../player/players.js';
import { hooks } from '../net/run.js';
import { matchup, sealOf, updateFormTag, updateFormSwitch, arcColor } from './foeform.js';
import { pushKnock } from '../player/jedi/force.js';
import { gapKnock } from '../data/foe-force.js';
import { foeBlade, knockWeapon } from '../player/jedi/clash.js';
import { holdCut, knockAfter, knockDue } from './cut-reach.js';
import { strokeOn } from './cut-lay.js';
import { guardArm, windAdd, gripKey, updateStance } from './foestance.js';
import { bindOf, bindPoints, bindSpots, layBind, sayBind, HERO_SIZE } from './bind.js';
import { BIND_MOVE, BIND_DIST } from '../data/binds.js';
import { saberIsDual, saberIsStaff } from '../player/model/weapons.js';
import { offGrip } from '../data/forms.js';
import { BLOCK_ANG, DIR_LINE } from '../data/blocks.js';
import { READY_FAR } from '../data/foe-stances.js';
import { READY_RUN } from '../data/idles.js';
import { ringOpacity, bladeCue, minimalCues } from './guardcue.js';
import { watchFeint, watchHeavy, watchTurn } from './blade-glint.js';
import { cutMul } from '../player/jedi/weight.js';
import { forceCostMul } from '../data/force-level.js';
import { updateDisarm, endDisarm } from './disarm.js';
import { GUARD_AIM, FEINT, DUEL_PVP } from '../data/duel-guard.js';
import { pvpOn } from '../game/pvp-rules.js';
import { diffTellMul } from '../data/difficulty.js';
import { DUEL_PARTS } from '../data/duel-parts.js';
import { updateParts } from './duel-parts.js';
import { TIRE } from '../data/duel-tire.js';
import { FORM_FAMILY } from '../data/foe-forms.js';
import { strikeAt } from '../data/poses.js';
import { foeGives, heroGives, blowMul } from './duel-ground.js';
import { woodOn } from '../game/wood.js';
import { cadenceOf, cadenceDraw, retreatChance } from '../data/duel-cadence.js';
import { STAGGER, TIER } from '../data/heavy-stagger.js';
import { blowTier, goesHeavy, rockFoe, rocked } from './stagger.js';
import { cutTier, myStagger } from '../player/jedi/stagger.js';
// a light cut strains a guard a little less, a heavy one far more (player/jedi/weight.js); other blows keep their own
const weighed = kind => kind === 'cut' || kind === 'finisher' ? cutMul(player.swing, 'posture') : 1;

const LINES = ['L', 'R', 'H', 'Lo'];   // the lines a guard covers (Lo: the legs)
const SIDES = ['L', 'R', 'H'];         // the lines a foe strikes from
const GUARDING = { chase: 1, recover: 1 };
const GUARD_ANG = { R: 0, H: 90, L: 180, Lo: 270 };   // where on the clock each guard's arc is centred (DUEL.arc)
const angDist = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
/* where on the clock round the body an angle cut arrives (DUEL.arc): its angle, carried toward the top for a high flat
   cut and the bottom for a low one; null for a keyed cut (thrust, back strike, the string's own finisher, riposte), which keeps its line */
export function arrival(sw){
  const pat = sw && sw.pat;
  if (!pat || pat.ang == null || sw.riposte) return null;
  const A = DUEL.arc, c = Math.abs(Math.cos(pat.ang * Math.PI / 180));
  const to = pat.h === 'high' ? 90 : pat.h === 'low' ? 270 : null;
  if (to == null) return pat.ang;
  const d = ((((to - pat.ang) % 360) + 540) % 360) - 180;   // the short way round toward it
  return (pat.ang + Math.sign(d) * Math.min(Math.abs(d), (pat.h === 'high' ? A.high : A.low) * c) + 360) % 360;
}
const DIFF_MUL = { padawan: 0.7, knight: 1, master: 1.15 };
const diffMul = () => DIFF_MUL[G.diff] || 1;

/* ELITE RAMP (DUEL.eliteRamp) — how far a duellist's skill has grown this deep into the run. 1 = as listed. */
export function eliteRamp(){
  if (pvpOn() && !DUEL_PVP.ramp) return 1;   // a sparring duel: everyone at their listed skill (game/pvp-rules.js)
  const R = DUEL.eliteRamp, n = G.endless ? (G.endlessWave || 0) : (G.waveTotal || 0);
  if (n <= R.full) return R.from + (1 - R.from) * clamp((n - 1) / (R.full - 1), 0, 1);
  return 1 + (R.max - 1) * clamp((n - R.full) / (R.top - R.full), 0, 1);
}
const skill = e => (e.dp && e.dp.elite ? eliteRamp() : 1);

/* ---------------- breath (DUEL.breath): a duellist's own stamina ---------------- */
// a skilled blade's breath is paced for a long duel: everything costs it less (data/duel.js PERFECT.breath)
const breathMul = e => (e.dp && !e.dp.brace && e.dp.block >= PERFECT.guard ? perfectFor(e, 'breath') : 1);
// spend `amt` if it has it (true), or come up short (false). A foe without a breath pool always has it.
function spend(e, amt){
  if (e.breath == null) return true;
  amt *= breathMul(e);
  if (e.winded || e.breath < amt) return false;
  e.breath -= amt; e.breathAt = G.gt;
  if (e.breath < e.breathMax * DUEL.breath.winded) wind(e);
  return true;
}
// run it dry: no guard, no answer; it gives up its turn and backs off to catch its breath
function wind(e){
  if (e.winded || e.dead) return;
  e.winded = true; e.counterQueued = false;
  if (e.token) dropToken(e, true);
  const g = e.group;
  floater(V3(g.position.x, g.position.y + 1.5, g.position.z), 'WINDED', '#9fd8ff');
}
// your pressure drains it: a parried swing, a lock lost (no-op on foes without breath)
export function drainBreath(e, amt){
  if (e.breath == null || e.dead) return;
  e.breath = Math.max(0, e.breath - amt * breathMul(e)); e.breathAt = G.gt;
  if (e.breath < e.breathMax * DUEL.breath.winded) wind(e);
}

/* which line a cut comes in on, from where the blade starts (screen left / right / overhead). The strafe cuts start on
   the far side (D sweeps left → right, so it arrives on the LEFT), the overhead and finisher come down HIGH. */
export function cutLine(sw){
  if (!sw || !sw.pat) return 'H';
  if (sw.riposte && !sw.ripLine) return 'H';
  return patLine(sw.pat);   // (the third cut too, when you aimed it: it was answered as an overhead whatever side it came from)
}
/* the nearest of the nine directions it comes from (data/blocks.js), always on that line: only which block is shown for it
   goes by this (enemies/meet.js) */
const PAT_DIR = { diagL: 'HR', diagR: 'HL', riseL: 'LR', riseR: 'LL', thrust: 'T' };
export function cutDir(sw){
  const line = cutLine(sw), pat = sw && sw.pat, a = arrival(sw);
  if (!pat || sw.riposte) return line;
  const d = a == null ? PAT_DIR[pat.id] : Object.keys(BLOCK_ANG).find(k => BLOCK_ANG[k] === Math.round(a / 45) % 8 * 45);
  return d === 'T' || DIR_LINE[d] === line ? d : line;
}
// the line a cut pattern comes in on, whatever the swing
function patLine(pat){
  if (pat.line) return pat.line;   // an angle cut knows its own (player/jedi/cutaim.js anglePattern)
  if (pat.h === 'low' && !/^rise/.test(pat.id)) return 'Lo';   // a sweep at the knees or a thrust aimed low (the rising cuts come up across a side)
  return pat.yF < -0.5 ? 'L' : pat.yF > 0.5 ? 'R' : 'H';
}

/* ============================================================
   THE EXCHANGE (DUEL.exchange) — parry, riposte, re-parry, strike back: the back and forth of a prequel duel.
   ============================================================ */
// you parried its strike: does it keep the exchange going (true: it recovers to meet your riposte) or reel (false)?
export function rallyOnParry(e){
  const p = e.dp, X = DUEL.exchange;
  if (!p || !p.rally || p.brace || e.dead || e.converted) return false;
  const n = e.exch && G.gt - e.exch.at < X.gap ? e.exch.n : 0;
  // the beats have run long: the blades bind
  if (n >= X.lockAt && p.lock && startLock(e, 'body')){ e.exch = null; e.rallyT = 0; return true; }
  if (Math.random() >= p.rally * left(e, 'counter') * diffMul() * skill(e) * Math.pow(X.decay, n) || !spend(e, X.breath)){
    if (n >= 1) e.flourishNext = G.gt + DUEL.flourish.after;   // the exchange is over: it resets with a twirl
    e.exch = null; return false;
  }
  e.exch = { n: n + 1, at: G.gt };
  e.rallyT = G.gt + X.window;
  e.state = 'recover'; e.st = X.recover; e.plan = null; e.counterQueued = false;
  e.group.userData.bodyMat.emissiveIntensity = 0;
  const g = e.group;
  if (n >= 1) floater(V3(g.position.x, g.position.y + 1.7, g.position.z), 'EXCHANGE ×' + (n + 1), '#ffe9a8');
  return true;
}
// your riposte meets a foe still in the exchange: its weapon is there on the riposte's line, it turns it and comes
// straight back at you, a little faster than the beat before
export function rallyParry(e, sw, at){
  if (!e.exch || !(e.rallyT > G.gt) || e.dead || e.state === 'stagger' || e.state === 'lock') return false;
  const X = DUEL.exchange, n = e.exch.n;
  e.rallyT = 0; e.exch.at = G.gt;
  const line = sw && sw.pat ? patLine(sw.pat) : 'H';
  e.guard = e.blockLine = line; e.blockAt = G.gt; e.blockLate = false;
  const g = e.group, pp = playerPos(), dx = pp.x - g.position.x, dz = pp.z - g.position.z, dl = Math.hypot(dx, dz) || 1;
  const cp = at || V3(g.position.x + dx / dl * 0.7, g.position.y + 1.5, g.position.z + dz / dl * 0.7);
  clashFlash(cp, isGunner() ? 0xffd28a : stance().blade, true);
  clashSparks(cp, 0xffe9b0, 5);
  S.clash(cp, true, e.form);
  G.hitstop = Math.max(G.hitstop, 0.07); G.shake = Math.max(G.shake, 0.35);
  G.slowmo = Math.min(G.slowmo, 0.55); G.slowmoT = Math.max(G.slowmoT, 0.1);
  floater(V3(g.position.x, g.position.y + 1.3, g.position.z), 'RE-PARRIED', '#ffd24a');
  // and back at you: the next strike of the exchange, quicker each beat (ai.js fires it once a turn is free)
  e.exchWind = X.windup[Math.min(n - 1, X.windup.length - 1)];
  e.counterQueued = true; e.counterAt = -9;
  e.state = 'recover'; e.st = Math.min(e.st, 0.05);
  return true;
}

/* ---------------- setup ---------------- */
export function initDuel(e, profile){
  const p = profile || DUEL_PROFILES[e.type];
  if (!p) return;
  e.dp = p;
  e.posture = 0; e.postureAt = -9;
  e.guard = LINES[(Math.random() * LINES.length) | 0];
  e.guardT = rand(DUEL.guardShift[0], DUEL.guardShift[1]);
  e.lineStreak = 0; e.lastLine = null;
  e.counterAt = -9;
  e.lastSide = null;
  e.rhyN = 0; e.rhyAt = -9;   // your cutting rhythm at it (DUEL.rhythm)
  if (p.stam){ e.breathMax = e.breath = p.stam * skill(e); e.breathAt = -9; e.winded = false; }
}
// the Warbringer: posture and breath on a brute's body, and its swing held longer (data/duel.js WARBRINGER). Co-op
// raises the bar: each extra hero adds WARBRINGER.coop of it again.
export function initWarbringer(e){
  initDuel(e, { ...WARBRINGER_PROFILE, posture: Math.round(WARBRINGER.posture * (1 + WARBRINGER.coop * (heroesHere() - 1))) });
  e.swing = WARBRINGER.swing;
}
// a foe that swings planned cuts but never holds a guard (a brute's vibrosword: data/duel.js BRUTE_BLADE_PROFILE)
export const unguarded = e => !!(e.dp && e.dp.open);
const showsGuard = e => e.dp && e.dp.block >= 0.4;
/* A SKILLED BLADE (data/duel.js PERFECT): a duellist that holds a guard, on the host's screen or a guest's (the puppet's
   profile comes with the snapshot). Its duels are fought on the blades and end on a perfect strike. */
export const skilled = e => !!e && !!e.dp && !e.dp.brace && e.dp.block >= PERFECT.guard && !e.converted;
export const named = e => !!(e.champion || e.boss || e.warbringer || e.named);   // (e.named: a guest's puppet of the host's champion, net/foes.js)
/* A FOE YOU MUST AIM YOUR BLOCK AT (data/duel-guard.js GUARD_AIM): a skilled blade of Knight rank or over, or a named one.
   Reads the same on a guest's puppet. Not between players, nor for the gunners, whose guards hold every side. */
export const mustAim = e => G.aimBlock !== false && !isGunner() && !player.holstered && skilled(e) && !e.sparring && (named(e) || GUARD_AIM.ranks.includes(e.rank));
// two against one: it has just been handed the turn (enemies/director.js)
const justTurned = e => e.turnAt != null && G.gt - e.turnAt >= 0 && G.gt - e.turnAt < 0.3;
// a PERFECT number for this skilled blade: the rank and file's gentler one (PERFECT.rank), or a named one's/boss's own
// (or its own while it is met one on one: PERFECT.solo). A final boss can carry his own over all of them (e.perfect:
// data/bosses.js `perfect`)
export const perfectFor = (e, k) => e && e.perfect && e.perfect[k] != null ? e.perfect[k] : (!e || named(e) ? PERFECT[k] : (solo(e) ? PERFECT.solo[k] : null) ?? PERFECT.rank[k] ?? PERFECT[k]);
/* ONE ON ONE — a rank-and-file blade with nobody beside it. Once it has had company, or you have, it stays a crowd's
   fighter to the end, so the last one of a pack falls as it always has. A guest reads it off the snapshot. */
const solo = e => skilled(e) && !e.sparring && !G.training && (e.net ? !!(e.ng && e.ng[NG.solo]) : e.soloOk === true);
function watchSolo(e){
  if (e.soloOk === false || G.gt < (e.soloAt || 0)) return;
  e.soloAt = G.gt + 0.4;
  const p = e.group.position, R = PERFECT.solo.alone;
  e.soloOk = heroesHere() < 2 && !enemies.some(o => o !== e && !o.dead && !o.t.beast && !o.converted && Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) < R);
}
/* AN AIMED CUT (data/duel.js DUEL.aim) — one you gave a direction: a movement key held, a mouse flick, or a riposte. A bare
   press walks the form's string by itself, so a skilled blade doesn't count its angles as yours. (Fists have no string.) */
const aimed = () => { const sw = player.swing; return !sw || !sw.dir || sw.dir !== 'neutral' || !!(sw.flick || sw.riposte || sw.mom); };
const isCut = kind => kind === 'cut' || kind === 'finisher';
/* A GUARD THAT TIRES (data/duel-tire.js) — how far a strained guard has begun to give, 0-1: from here its weapon sags,
   its answers slow and cuts start to slip in. Its form's family says when it starts and what goes first. */
const tireOf = e => TIRE.family[FORM_FAMILY[e.ff]] || TIRE.family.none;
export const tiredOf = e => { if (!e.dp || e.dp.brace) return 0; const from = skilled(e) ? tireOf(e).from : DUEL.press.sag.from; return clamp((strainOf(e) - from) / (1 - from), 0, 1); };
// what is left of one of its answers ('dodge' | 'parry' | 'counter') now that it is tired, and how much longer one takes
const left = (e, k) => skilled(e) ? 1 - tireOf(e)[k] * tiredOf(e) : 1;
export const tiredDrag = e => skilled(e) ? 1 + tireOf(e).drag * tiredOf(e) : 1;
// does a cut slip in past a tired guard? `where`: 'on' the line it covers, 'off' it, or 'open' (a riposte, its recovery)
function tooSlow(e, line, where){
  const k = skilled(e) ? tiredOf(e) : 0;
  if (!(k > 0) || G.gt < (e.lateNext || 0)) return false;
  const odds = TIRE.slip[where] * tireOf(e).slip * Math.pow(k, TIRE.slip.curve) * (!aimed() || sameCut(e, line, arrival(player.swing)) ? TIRE.slip.repeat : 1);
  // (no dice: each cut's share adds up until one is in, so a press on a tired guard always pays, and as often as it did)
  e.slipSum = (e.slipSum ?? 0.5) + odds;
  if (e.slipSum < 1) return false;
  e.slipSum -= 1;
  return true;
}
// it does: the weapon is still on its way as the blade goes by (perfectStrike makes it a late cut's wound)
function slipIn(e, line, unmet = false){
  e.lateSw = player.swing; e.lateUnmet = unmet;
  pressGuard(e, line, arrival(player.swing), true);
  e.lateNext = G.gt + (named(e) ? TIRE.restNamed : TIRE.rest); e.lateHit = G.gt;
  e.blockLine = line; e.blockAt = G.gt; e.blockLate = true; e.lineStreak = 0;
  // struck, but not beaten: it comes back at you as often as it does off a block (duelDefend)
  if (unmet && !e.net && (GUARDING[e.state] || e.state === 'cast') && e.breath != null && !e.winded && G.gt - e.counterAt > DUEL.counterCd && Math.random() < e.dp.counter * diffMul() * skill(e) * left(e, 'counter')) e.counterQueued = true;
  return null;
}
const strainOf = e => e.net ? (e.ng ? e.ng[NG.posture] / 100 : 0) : clamp((e.posture || 0) / ((e.dp && e.dp.posture) || 1), 0, 1);

/* ---------------- per-frame (called from ai.js for every living duelling foe) ---------------- */
export function updateDuel(e, dt, dist){
  const g = e.group, p = e.dp;
  knockDue(e);
  if (!named(e)) watchSolo(e);
  watchTurn(e, justTurned(e)); e.aimAt = mustAim(e);
  watchHeavy(e, blowTier(e));
  watchFeint(e, e.plan ? e.plan.side : null);   // a feint's switch flashes on its blade (enemies/blade-glint.js)
  if (e.disarm) updateDisarm(e, dt);   // MAKASHI took its blade: the hilt in flight, on the floor, or coming back (disarm.js)
  // posture drains back once the foe has been left alone for a moment
  // (a skilled blade of the rank and file keeps its strain longer: data/duel.js PERFECT.rank regen)
  if (e.posture > 0 && G.gt - e.postureAt > DUEL.posture.regenDelay) e.posture = Math.max(0, e.posture - DUEL.posture.regen * (skilled(e) ? perfectFor(e, 'regen') : 1) * dt);
  // breath comes back once it stops spending; winded, it stays out of the fight until it has enough of it again
  if (e.breath != null){
    const B = DUEL.breath;
    if (e.breath < e.breathMax && G.gt - e.breathAt > B.regenDelay) e.breath = Math.min(e.breathMax, e.breath + B.regen * (e.winded ? 1.25 : 1) * dt);
    if (e.winded){
      if (e.breath >= e.breathMax * B.recover) e.winded = false;
      else e.tokenRest = Math.max(e.tokenRest || 0, B.retreat);   // no turn while it gets its wind back: it holds the ring
    }
  }
  // the guard shifts lines every so often (and after a hit lands on a line it wasn't covering)
  if ((e.guardT -= dt) <= 0){
    e.guardT = rand(DUEL.guardShift[0], DUEL.guardShift[1]);
    if (!(e.lineStreak >= DUEL.adaptAfter)){ const o = LINES.filter(l => l !== e.guard); e.guard = o[(Math.random() * o.length) | 0]; }
  }
  // a slipped cut: the backstep carries it clear
  if (e.dodgeT > 0){
    e.dodgeT -= dt;
    if (p.flip){   // ATARU: a backflip clear, up and over (data/foe-forms.js FORM_STYLE flip)
      const k = clamp(1 - e.dodgeT / DUEL.flipTime, 0, 1), step = (DUEL.dodgeStep * 0.3 + p.flip) / DUEL.flipTime;
      g.position.x += e.dodgeX * step * dt; g.position.z += e.dodgeZ * step * dt;
      e.flipY = Math.sin(k * Math.PI) * DUEL.flipHeight;   // (ai.js puts it on top of the ground under it)
      g.rotation.x = Math.atan2(Math.sin(-k * Math.PI * 2), Math.cos(k * Math.PI * 2));   // one full turn back, kept in ±π (net/foes.js turns puppets the short way)
      if (e.dodgeT <= 0){ e.flipY = 0; g.rotation.x = 0; }
    } else {
      g.position.x += e.dodgeX * DUEL.dodgeStep * dt; g.position.z += e.dodgeZ * DUEL.dodgeStep * dt;
      if (e.dodgeSide) g.rotation.z = -0.22 * e.dodgeSide * Math.max(0, e.dodgeT) / 0.3;   // leaning out the way it steps
      else g.rotation.x = -0.25 * Math.max(0, e.dodgeT) / 0.3;
      if (e.dodgeT <= 0) g.rotation.z = 0;
    }
  }
  // out of a cut: the hips come back up, the chest squares, a low sweep's yaw unwinds; a finished string skips back out
  if (e.state !== 'windup' && e.state !== 'strike'){
    if (e.cutDrop) e.cutDrop = dampToward(e.cutDrop, 0, dt, 10);
    if (e.cutTwist) e.cutTwist = dampToward(e.cutTwist, 0, dt, 10);
    e.cutYaw = 0;
    const arm = g.userData.staff || g.userData.weaponArm;   // (a staff turned onto your blade too: enemies/meet.js)
    if (arm && arm.rotation.y) arm.rotation.y = dampToward(arm.rotation.y, 0, dt, 12);
  }
  if (e.skipT > 0){
    e.skipT -= dt;
    if (e.state === 'recover' && !(e.dodgeT > 0)){
      const pp = playerPos(), ax = g.position.x - pp.x, az = g.position.z - pp.z, al = Math.hypot(ax, az) || 1;
      const v = FOOTWORK.back / FOOTWORK.backT;
      g.position.x += ax / al * v * dt; g.position.z += az / al * v * dt;
    } else e.skipT = 0;
  }
  // a named duellist that took a perfect strike is thrown clear and comes back on guard: one opening, one wound
  if (e.woundT != null && !e.dead && !e.hand){   // (hand: a mission twist is moving it, game/twists/foehand.js; it waits)
    if (G.gt > e.woundT){
      e.woundT = null; e.posture = 0; e.openUntil = 0; e.counterQueued = false; e.plan = null;
      e.state = 'recover'; e.st = PERFECT.reset; e.skipT = FOOTWORK.backT * 1.6;
      g.userData.bodyMat.emissiveIntensity = 0;
      if (e.token) dropToken(e, true);
    }
  }
  // a named duel's second part (enemies/duel-parts.js): it gives ground, twirls, and comes back fighting another way
  if (e.parts && !e.dead && !e.hand && updateParts(e)){
    e.posture = 0; e.counterQueued = false; e.plan = null; e.exch = null; e.rallyT = 0;
    e.state = 'recover'; e.st = DUEL_PARTS.beat; e.skipT = FOOTWORK.backT * 1.6; e.flourishNext = G.gt + FOOTWORK.backT;
    g.userData.bodyMat.emissiveIntensity = 0;
    if (e.token) dropToken(e, true);
  }
  const guarding = !p.brace && !p.open && !!GUARDING[e.state] && dist < DUEL.guardRange && !e.converted && !e.disarm;   // (a bracing foe holds no guard: no pose, no arc; nor a disarmed one, empty-handed)
  // hold the weapon on the guarded line (the readable tell), back to the carry otherwise
  if (guarding && !(e.dodgeT > 0)){
    readCut(e, dist);
    if (!flourish(e, dt, dist)) guardPose(e, dt);
  } else if (e.flourishT > 0 || e.fl0) endFlourish(e);
  // its form's stance: the body's turn and crouch, the saber in its fist, the free hand (enemies/foestance.js). Out of reach
  // it squares up to you in the form's own ready stance, and takes up a guard on a line as you close
  if (e.ff){
    const up = guarding && !(e.dodgeT > 0) && !e.winded, sq = !up && squaredUp(e, dist);
    const easy = !up && !sq && !!e.atEase && standsEasy(e);   // (nobody to fight: it waits in its form's stance)
    e.holdSag = up ? tiredOf(e) : 0;
    updateStance(e, dt, up || sq || easy, sq || easy ? 'ready' : e.blockLine && G.gt - e.blockAt < DUEL.read.hold ? e.blockLine : e.guard);
  }
  // the guard arc: a crescent on the covered side in its form family's colour, brighter as you close in. The blade is
  // the real tell (data/foe-stances.js), so the crescent fades as you learn to read it (GUARD RINGS: enemies/guardcue.js)
  e.arcFlash = Math.max(0, (e.arcFlash || 0) - dt * 4);
  if (showsGuard(e)){
    if (!g.userData.guardArc) makeGuardArc(e);
    const a = g.userData.guardArc, up = guarding && !e.dead && !e.winded;   // (disarmed: no guard, so no arc)   // winded: the guard is down
    const read = up && e.lineStreak >= DUEL.adaptAfter;
    if (e.baitLine && G.gt < (e.baitUntil || 0)) e.arcFlash = Math.max(e.arcFlash, 0.45);   // fooled by your feint: the crescent burns for as long as the opening lasts
    if (up){
      const want = e.guard === 'R' ? 0 : e.guard === 'L' ? Math.PI : e.guard === 'Lo' ? -Math.PI / 2 : Math.PI / 2;
      a.rotation.z = dampToward(a.rotation.z, want, dt, 14);
      a.material.opacity = ringOpacity(clamp(1 - dist / DUEL.guardRange, 0.15, 0.6), e.arcFlash);
      a.material.color.copy(arcColor(e, read, dt));   // its form's family; white-hot and pulsing: it has read your cut
    }
    a.visible = up && a.material.opacity > 0.01;
    bladeCue(e, read, e.arcFlash / 0.6, dt);   // the same tells on the blade itself: it swells hot when it has read you
  }
  // posture bar over the head while the guard is under pressure, and its breath under it once it has spent some
  const spent = e.breath != null && e.breath < e.breathMax - 0.5;
  // (and always over the duellist you are locked on to, or one squared up to you with its guard: its meters are the duel)
  const watched = (player.lockTarget === e && !unguarded(e)) || (showsGuard(e) && dist < DUEL.guardRange);
  // DUEL CUES · MINIMAL (data/guard-rings.js): one thin line, and only while its guard is under strain
  const lean = minimalCues() && !p.brace;
  if ((lean ? e.posture > 0.5 : e.posture > 0.5 || spent || p.brace || watched) && !e.dead && !e.plated && !e.veil && !e.beaten && (p.brace || dist < DUEL.guardRange * 2)){   // (plated: the duel plate has its meters, ui/duel-plate.js) the Warbringer's bar is always up, like its health bar
    if (!e.postBar) makePostureBar(e);
    const b = e.postBar, k = clamp(e.posture / p.posture, 0, 1);
    b.visible = true; barLook(b, lean);
    // the Warbringer's bar hangs just under its health bar, a little wider so it reads from across the arena
    if (p.brace) b.position.set(g.position.x, g.position.y + 2.7 * g.scale.x - 0.38, g.position.z);
    else b.position.set(g.position.x, g.position.y + 2.55 * g.scale.x, g.position.z);   // (the group's scale: a champion's and an elite's growth too)
    if (p.brace) b.scale.set(1.9, 1.9, 1);
    b.quaternion.copy(camera.quaternion);
    b.userData.fill.scale.x = Math.max(0.001, k);
    b.userData.fill.position.x = -(1 - k) * 0.55;
    b.userData.fill.material.color.setHex(e.state === 'stagger' && p.brace ? 0xffffff : (p.brace ? k > 0.75 : tiredOf(e) > 0) ? 0xff6a3a : 0xffd24a);   // broken: the bar flashes white, the opening to punish. Orange: tired, cuts can slip in
    const br = b.userData.breath;
    br.visible = e.breath != null && !lean;
    if (br.visible){
      const kb = clamp(e.breath / e.breathMax, 0, 1);
      br.scale.x = Math.max(0.001, kb);
      br.position.x = -(1 - kb) * 0.55;
      br.material.color.setHex(e.winded ? 0x3a5a8a : 0x9fd8ff);
    }
  } else if (e.postBar) e.postBar.visible = false;
  // its form and rank, and whether your form counters it (enemies/foeform.js)
  updateFormSwitch(e, dt);   // a master changes form on you (enemies/foeform.js)
  updateFormTag(e, !e.dead && !e.converted && dist < DUEL.guardRange * 1.6);
}

export function cleanupDuel(e){
  endDisarm(e);   // (a hilt still lying where Makashi sent it goes with the body)
  if (e.postBar){ scene.remove(e.postBar); e.postBar = null; }
  if (e.formTag){ e.formTag.material.map.dispose(); e.formTag.material.dispose(); e.formTag = null; }   // (it rides the body, which goes with it)
}

// (short and slim, close in to the body: it says which side, and stays out of the way of the blades)
function makeGuardArc(e){
  const geo = new THREE.RingGeometry(0.75, 0.805, 16, 1, -0.45, 0.9);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.4, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.position.set(0, 1.35, 0.3);
  m.renderOrder = 5;
  e.group.add(m); e.group.userData.guardArc = m;
}
function makePostureBar(e, hasBreath = !!e.dp.stam){
  const grp = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.11), new THREE.MeshBasicMaterial({ color: 0x140d04, transparent: true, opacity: 0.75, depthTest: false }));
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.06), new THREE.MeshBasicMaterial({ color: 0xffd24a, depthTest: false, toneMapped: false }));
  fill.position.z = 0.01;
  // breath: a thin pale strip under the posture bar
  const bbg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.06), new THREE.MeshBasicMaterial({ color: 0x0a1018, transparent: true, opacity: 0.75, depthTest: false }));
  bbg.position.y = -0.1;
  const breath = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.03), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, depthTest: false, toneMapped: false }));
  breath.position.set(0, -0.1, 0.01);
  grp.add(bg, fill, bbg, breath); grp.renderOrder = 998; grp.userData.fill = fill; grp.userData.breath = breath;
  grp.userData.bg = bg; grp.userData.bbg = bbg; grp.userData.hasBreath = hasBreath;
  bbg.visible = hasBreath;
  scene.add(grp); e.postBar = grp;
}

// the bar's dress: the full meter (posture over breath, on their plates), or MINIMAL's one thin line with nothing behind it
function barLook(b, lean){
  const u = b.userData;
  if (u.lean === lean) return;
  u.lean = lean;
  u.bg.visible = !lean; u.bbg.visible = !lean && u.hasBreath;
  u.fill.scale.y = lean ? 0.4 : 1;
}

/* ---------------- weapon poses ---------------- */
const standsEasy = e => { const L = e.legs; return !!GUARDING[e.state] && !e.dead && !e.way && !e.converted && !e.disarm && !(L && Math.hypot(L.vx, L.vz) > 0.6); };
// squared up to you, but too far off to trade blows: it stands in its form (at a walk: running at you it lets go of it)
function squaredUp(e, dist){
  const u = e.group.userData, L = e.legs;
  return !!GUARDING[e.state] && !e.dead && !e.way && !u.staff && dist >= DUEL.guardRange && dist < READY_FAR && !e.converted && !e.disarm && !(e.dodgeT > 0) && !e.winded
    && !(L && Math.hypot(L.vx, L.vz) > READY_RUN[1]);
}
// the guard on its line, or (a cut read and about to be met: readCut) the block out on the cut's line, snapped there fast
function guardPose(e, dt){
  const u = e.group.userData;
  // knocked WIDE (pressGuard): the weapon is flung out to the side and hangs there while the opening lasts. A strained
  // guard sags on its way to breaking (data/duel.js press)
  const blk = e.blockLine && G.gt - e.blockAt < DUEL.read.hold, X = DUEL.press, tired = tiredOf(e);
  const wide = G.gt < (e.wideUntil || 0) || (!blk && G.gt < (e.flungUntil || 0));   // (flungUntil: thrown off a parry, enemies/cut-reach.js)
  const P = blk ? BLOCK_POSE : GUARD_POSE, line = blk ? e.blockLine : e.guard, k = blk ? (e.blockLate ? TIRE.late : DUEL.read.rate * (skilled(e) ? 1 - TIRE.slow * tired : 1)) : 9;
  // (its form's own guard on the line: enemies/foestance.js. A line with no pose of its own, an angle cut's or a
  // thrust's, takes the high guard)
  let p = guardArm(e, P, line, blk);
  if (wide || tired > 0){
    const o = wide ? X.wide : X.sag, a = u.staff ? o.staff : o.arm, s = wide ? 1 : tired * (blk ? 0.35 : 1);
    p = [p[0] + a[0] * s, p[1] + a[1] * s * (u.staff || p[1] >= 0 ? 1 : -1)];
  }
  if (u.staff){
    u.staff.rotation.z = dampToward(u.staff.rotation.z, p[0], dt, k);
    u.staff.rotation.x = dampToward(u.staff.rotation.x, p[1], dt, k);
  } else if (u.weaponArm){
    const a = u.weaponArm;
    // Recover from a lowered strike by lifting the elbow in front first,
    // then crossing the hilt onto the left guard. Crossing at belt height
    // folds the forearm straight through the breastplate.
    let az = p[1];
    if (e.state === 'recover' && !blk && az < -0.25 && p[0] < -1.0){
      const raised = clamp((-a.rotation.x - 0.60) / 0.62, 0, 1);
      az = lerp(Math.max(az, 0.08), az, raised * raised * (3 - 2 * raised));
    }
    a.rotation.x = dampToward(a.rotation.x, p[0], dt, k);
    a.rotation.z = dampToward(a.rotation.z, az, dt, k);
  }
}

/* FLOURISH — a duellist between exchanges twirls its blade in a circle off its guard (a staff spins whole turns) and
   settles back into the stance (DUEL.flourish). Anything it has to answer cuts it short. */
function flourish(e, dt, dist){
  const F = DUEL.flourish, u = e.group.userData;
  if (!e.dp.lock) return false;   // only the true duellists show off
  if (e.flourishNext == null) e.flourishNext = G.gt + rand(F.every[0], F.every[1]);
  const busy = (e.blockLine && G.gt - e.blockAt < DUEL.read.hold) || e.counterQueued || e.winded || e.rallyT > G.gt;
  if (!(e.flourishT > 0)){
    if (busy || G.gt < e.flourishNext || dist < F.range[0] || dist > F.range[1]) return false;
    e.flourishT = F.dur; e.flourishNext = G.gt + F.dur + rand(F.every[0], F.every[1]);
    e.fl0 = u.staff ? [u.staff.rotation.z, u.staff.rotation.x] : u.weaponArm ? [u.weaponArm.rotation.x, u.weaponArm.rotation.z] : [0, 0];
    const p = e.group.position; event('whirl', V3(p.x, p.y + 1.3, p.z));   // the hum of the blade whirling
  }
  if (busy){ endFlourish(e); return false; }
  e.flourishT -= dt;
  const k = 1 - Math.max(0, e.flourishT) / F.dur, w = Math.sin(Math.PI * k), a = k * Math.PI * 2;
  if (u.staff){
    // two whole turns, eased in and out, then back to where it started
    u.staff.rotation.z = e.fl0[0] + (k * k * (3 - 2 * k)) * Math.PI * 4;
    u.staff.rotation.x = e.fl0[1] + (0.3 - e.fl0[1]) * w;
  } else if (u.weaponArm){
    // the blade drawn up and round in a circle off the guard, twice, and back
    u.weaponArm.rotation.x = e.fl0[0] + (-1.45 - e.fl0[0]) * w + Math.sin(a * 2) * 0.55 * w;
    u.weaponArm.rotation.z = e.fl0[1] + (Math.cos(a * 2) - 1) * 0.5 * w;
  }
  if (e.flourishT <= 0) endFlourish(e);
  return true;
}
function endFlourish(e){
  const u = e.group.userData;
  if (e.flourishT > 0 || e.fl0){
    // a spun staff comes back to the same angle less its whole turns, so the guard doesn't unwind it
    if (u.staff) u.staff.rotation.z = e.fl0 ? e.fl0[0] + (((u.staff.rotation.z - e.fl0[0]) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI : u.staff.rotation.z;
  }
  e.flourishT = 0; e.fl0 = null;
}

/* READ — your cut is still in its chamber and this guard has seen which line it's on (DUEL.read). The block is decided
   now, with the same odds it would have at contact (decide), and a block or parry sends the weapon out onto that line
   (guardPose) to be there when the blade arrives. The decision rides on the swing (sw.reads) for duelDefend to use. */
function readCut(e, dist){
  const sw = player.swing, Rd = DUEL.read;
  // the cut it means to slip is loose: it goes now, so the blade passes where it was (not once the blade is in it)
  const due = sw && sw.reads && sw.reads.get(e);
  if (due && due.dec === 'dodge' && !sw.recoil && sw.t / sw.dur >= ((sw.anim && sw.anim.tc) || 0.25) * 0.6 && canGuard(e) && spend(e, DUEL.breath.dodge)){
    const pp = playerPos(), ax = pp.x - e.group.position.x, az = pp.z - e.group.position.z, al = Math.hypot(ax, az) || 1;
    due.dec = null; due.line = null;
    slip(e, ax / al, az / al);
    return;
  }
  if (!sw || sw.riposte || sw.back || sw.recoil || dist > Rd.range || sw.t > sw.dur * Rd.by * strikeAt(sw, isGunner() ? 'darksaber' : stance().form)) return;
  if (sw.reads && sw.reads.has(e)) return;
  if (!canGuard(e)) return;
  const g = e.group, pp = playerPos(), f = fwd();
  const dx = g.position.x - pp.x, dz = g.position.z - pp.z, dl = Math.hypot(dx, dz) || 1;
  if ((f.x * dx + f.z * dz) / dl < Rd.face) return;   // the cut isn't aimed at it
  const line = cutLine(sw), kind = sw.step === 2 ? 'finisher' : 'cut';
  const dec = decide(e, line, kind, G.gt - e.rhyAt < DUEL.rhythm.gap ? e.rhyN + 1 : 1);
  (sw.reads || (sw.reads = new Map())).set(e, { line, dec });
  if (dec === 'block' || dec === 'parry' || dec === 'late'){ e.blockLine = line; e.blockAt = G.gt; e.blockLate = dec === 'late'; }   // (late: tired, its weapon sets off after the cut and doesn't get there)
}
/* THE CUT IN MOTION (data/duel.js FOE_CUTS) — the weapon travels from wherever it was when the wind-up began (the
   guard, or the end of the last cut in a string, so a string flows) back to the cut's wind-up, then through it to the
   follow-through. The chest turns with it, the body leans, the hips sink under a low cut, the spin turns the whole body.
   A plan without a cut (the old three lines) takes the line's WIND pose. */
const lerp = (a, b, k) => a + (b - a) * k;
const STAFF_END = { L: [-1.6, 0.9], R: [1.7, 0.9], H: [0.9, 0.9], T: [-1.5, -0.3], Lo: [-1.2, -1.0] };   // where a staff's cut on each line ends
function armNow(e){
  const u = e.group.userData;
  if (u.staff) return [u.staff.rotation.z, u.staff.rotation.x];
  if (u.weaponArm) return [u.weaponArm.rotation.x, u.weaponArm.rotation.z, u.weaponArm.rotation.y];
  return null;
}
function cutFrom(e){
  const pl = e.plan, c = pl.c, u = e.group.userData;
  if (u.staff) return c && c.staff ? c.staff.from : WIND.staff[pl.side] || WIND.staff.H;
  const f = c ? c.from : WIND.sword[pl.side] || WIND.sword.H, w = windAdd(e);   // its form's chamber: higher, lower (enemies/foestance.js)
  return w[0] || w[1] ? [f[0] + w[0], f[1] + w[1], f[2] || 0] : f;
}
function setArm(e, p){
  const u = e.group.userData;
  if (u.staff){ u.staff.rotation.z = p[0]; u.staff.rotation.x = p[1]; }
  else if (u.weaponArm){ u.weaponArm.rotation.x = p[0]; u.weaponArm.rotation.z = p[1]; u.weaponArm.rotation.y = p[2] || 0; }
}
export function windupPose(e, coil){
  e.coil = coil;   // (how far back it is drawn: enemies/cut-lay.js)
  const pl = e.plan, c = pl.c, s = pl.side, u = e.group.userData;
  const w = cutFrom(e), w0 = pl.w0 || (u.staff ? [0.5, 0.3] : [-0.35, 0, 0]);
  setArm(e, (u.staff ? [0, 1] : [0, 1, 2]).map(i => lerp(w0[i] || 0, w[i] || 0, coil)));
  if (!c){ if (s === 'T') e.group.rotation.x = -coil * 0.25; return; }   // a thrust loads back onto the rear foot, low
  e.group.rotation.x = (c.lean[0] - (pl.heavy ? STAGGER.foe.draw : 0)) * coil;
  e.cutTwist = c.twist[0] * coil;
  e.cutDrop = c.slam ? 0 : (c.drop || 0) * coil;
  e.cutYaw = c.yaw ? c.yaw[0] * coil : 0;
  e.group.rotation.y += e.cutYaw;   // (ai.js has just squared it to the target)
}
// strike: from the wind-up through to the far side of the body (a thrust drives straight out)
// (`body`: how far the hips and chest have come through, a beat ahead of the arm)
const wideTo = e => e.t.weapon !== 'greatsword' ? null : e.plan.cut === 'flatR' ? [-1.3, -0.65] : e.plan.cut === 'diagR' ? [-1.12, -0.65] : null;   // (strikePose, below)
export function strikePose(e, chop, body = chop){
  const pl = e.plan, c = pl.c, u = e.group.userData, s = pl.side;
  if (!c){
    if (u.staff){
      const w = WIND.staff[s];
      const endZ = s === 'L' ? -1.6 : s === 'R' ? 1.7 : s === 'T' ? -1.5 : 0.9;
      u.staff.rotation.z = w[0] + (endZ - w[0]) * chop;
      u.staff.rotation.x = s === 'T' ? -0.4 + chop * 0.1 : 0.9;
    } else if (u.weaponArm){
      const w = WIND.sword[s];
      if (s === 'T'){ u.weaponArm.rotation.x = w[0] + (-1.55 - w[0]) * chop; u.weaponArm.rotation.z = 0; }
      else {
        u.weaponArm.rotation.x = w[0] + ((s === 'H' ? 0.75 : -0.9) - w[0]) * chop;
        u.weaponArm.rotation.z = w[1] + ((s === 'H' ? 0 : -w[1] * 0.8) - w[1]) * chop;
      }
    }
    e.group.rotation.x = s === 'T' ? -0.25 + body * 0.55 : -0.4 * (1 - body) + 0.22 * body;
    return;
  }
  // the spin throws the arm straight out and lets the body's turn carry the blade round
  const ka = c.yaw ? Math.min(1, chop * 4) : chop;
  const from = cutFrom(e);
  // A greatsword's wide armored wearer needs its crossing follow-through in front
  // of the breastplate; keep the same wind-up, direction and strike clock.
  const to = u.staff ? (c.staff ? c.staff.to : STAFF_END[s]) : wideTo(e) || c.to;
  setArm(e, (u.staff ? [0, 1] : [0, 1, 2]).map(i => lerp(from[i] || 0, to[i] || 0, ka)));
  e.group.rotation.x = lerp(c.lean[0], c.lean[1], body);
  e.cutTwist = lerp(c.twist[0], c.twist[1], body);
  e.cutDrop = (c.drop || 0) * (c.line === 'Lo' ? 1 - 0.3 * chop : c.slam ? chop : 1 - chop);
  e.cutYaw = c.yaw ? lerp(c.yaw[0], c.yaw[1], chop) : 0;
  const face = e.group.rotation.y;
  e.group.rotation.y = face + e.cutYaw;
  // footwork: the step goes the way the cut sweeps, a little at a time through the strike
  if (c.side){
    const want = c.side * 0.35 * chop, d = want - (pl.sideDone || 0);
    e.group.position.x += Math.cos(face) * d; e.group.position.z -= Math.sin(face) * d;
    pl.sideDone = want;
  }
}
// how near a blow's step brings it: a big one stops further out, or its fist is past you before its weapon is on you
export const closest = e => 1.2 * Math.max(1, e.group.scale.x / 1.2);
const LAID = { keys: true };   // (drawn by its keys: enemies/cut-lay.js)
/* the arm's path through the cut it is making: { from, to } (a spin's is the body's turn, not the arm's: null) */
export function cutArc(e){
  const pl = e.plan, c = pl && pl.c, u = e.group.userData;
  if (!c || c.yaw) return null;
  if (strokeOn(e)) return LAID;
  const from = cutFrom(e), to = u.staff ? (c.staff ? c.staff.to : STAFF_END[pl.side]) : wideTo(e) || c.to;
  return { from: u.staff ? from.slice(0, 2) : [from[0], from[1], from[2] || 0], to };
}
// the strike begins: how far its step carries it in (spread over the strike up to the blow: ai.js)
export function startCut(e, dist){
  const pl = e.plan, c = pl.c;
  const base = pl.side === 'T' ? 1.4 : e.t.heavy ? 0.9 : 0.5;
  pl.lunge = Math.min(base + (c ? c.step : 0), Math.max(0, dist - closest(e)));
  pl.lunged = 0; pl.sideDone = 0;
  if (c && c.yaw){ const p = e.group.position; event('whirl', V3(p.x, p.y + 1.3, p.z), { k: 1.3 }); }   // the spin's rising hum
}
// one strike frame's share of the step in; returns how far it moved this frame
export function cutStep(e, k, tx, tz){
  const pl = e.plan;
  if (!pl || !(pl.lunge > 0)) return 0;
  const want = pl.lunge * Math.min(1, k / (pl.hitK || 0.5)), d = want - pl.lunged;
  if (d <= 0) return 0;
  e.group.position.x += tx * d; e.group.position.z += tz * d;
  pl.lunged = want;
  return d;
}
// the blow lands: a slam drives into the ground
export function cutLands(e){
  const c = e.plan && e.plan.c;
  if (!c || !c.slam) return;
  const g = e.group, f = g.rotation.y - (e.cutYaw || 0);
  const at = V3(g.position.x + Math.sin(f) * 1.6, 0.05, g.position.z + Math.cos(f) * 1.6);
  spawnGroundShock(at, e.form ? 0xffd27a : e.t.eye, 2.6, 0.35, 0.7);
  sparks(V3(at.x, 0.2, at.z), 0xffe0a0, 10, 9, { life: 0.3 });
  G.shake = Math.max(G.shake, 0.4);
}

/* is this foe facing a guard that has been held up too long (data/duel.js siege)? A co-op partner's guard counts the same */
function besieging(e){
  const h = e.hero, X = DUEL.siege, local = !h || h.local;
  if (e.sparring) return false;
  const held = local ? (isGunner() ? 0 : player.siegeT || 0) : h.guardAt != null ? G.gt - h.guardAt : 0;
  const wall = local && G.stance === 'soresu' ? X.wall : 1;
  return held > X.after * wall * (G.diff === 'padawan' ? X.padawan : 1);
}
/* ---------------- offence: plan a wind-up ---------------- */
// called the moment a duelling foe commits to a swing (ai.js has set e.wu / e.st / the telegraph)
export function planAttack(e, quick){
  const p = e.dp, m = diffMul();
  const sides = SIDES.filter(l => l !== e.lastSide);
  const plan = { side: sides[(Math.random() * sides.length) | 0], cut: null, c: null, feint: false, hold: 0, chain: 0, thrust: false, n: 1, w0: armNow(e) };
  spend(e, quick ? DUEL.breath.counter : DUEL.breath.swing);   // (it swings on an empty tank too, but the tank shows it)
  let plot = null;
  if (!quick){
    e.measT = null;   // its next turn measures the distance afresh (FOOTWORK)
    // ONE TRICK AT A TIME (data/duel.js DUEL.tricks): after a tricked swing the next one is honest, and tricks never stack
    // (nor does one that presses you, or has swung round you: what it shows is what comes, enemies/duel-intent.js. A guard held
    // too long is still answered with the thrust: siege)
    plot = takePlot(e);
    const honest = !!plot || !!e.tricked && DUEL.tricks.honestAfter[G.diff] !== false;
    plan.thrust = !honest && Math.random() < p.thrust * m;
    const r = p.ramp ? tacticsRamp() : 1;   // the rank and file pick up their tricks as the run deepens (tactics.js)
    const rd = (!isGunner() ? stance().readMul || 1 : 1) * matchup(e).tricks;   // Makashi reads intent: fewer feints and held strikes get through; so does a form that counters its own (enemies/foeform.js)
    plan.feint = !honest && !plan.thrust && Math.random() < p.feint * m * r * rd;
    plan.hold = !honest && !plan.feint && !plan.thrust && Math.random() < p.delay * m * r * rd
      ? DUEL.delayHold[0] + (DUEL.delayHold[1] - DUEL.delayHold[0]) * cadenceDraw(G.training ? null : cadenceOf(e), 'hold', Math.random()) : 0;
    if (!(plot && plot.line) && !plan.thrust && Math.abs(G.gt - (G.siegeAt ?? -99)) > DUEL.siege.every && besieging(e)){ plan.thrust = true; plan.feint = false; plan.hold = 0; G.siegeAt = G.gt; }
    e.tricked = plan.feint || plan.hold > 0 || plan.thrust;
    plan.chain = stringLen(e);
    if (plot && plot.cuts && !e.winded && !plan.thrust){ plan.press = plot.w; plan.chain = plot.cuts - 1; }
    if (e.winded) plan.chain = 0;
    // or ONE HEAVY CUT, wound up long and plain to see (data/heavy-stagger.js)
    plan.heavy = !plot && !plan.thrust && !plan.feint && !plan.hold && !e.winded && goesHeavy(e, guardHeld(e.hero || { local: true }));
    if (plan.heavy) plan.chain = 0;
  }
  setCut(plan, plan.thrust ? 'thrust' : nextCut(e, null));
  if (plot && plot.line && plan.side !== plot.line) cutFromSide(e, plan, plot.line);
  if (!quick) cutTheStep(e, plan);
  if (plan.thrust){ plan.side = 'T'; plan.chain = 0; thrustTell(e); }
  if (plan.heavy && plan.thrust) plan.heavy = false;   // (it read your step back, and thrusts after you)
  if (plan.heavy){ plan.dmg *= STAGGER.foe.dmg; e.wu *= STAGGER.foe.wind; windupSound(e, e.group.position, true); }
  e.plan = plan;
  e.lastSide = plan.side;
  e.wuBase = e.wu;
  e.wu += plan.hold; e.st = e.wu;
}
// how many more cuts this string runs to: up to the profile's chain, shorter on Padawan, longer for a Master's duellists
function stringLen(e){
  const p = e.dp;
  if (!p.chain) return 0;
  const d = STRING_DIFF[G.diff] || 0;
  const max = Math.max(0, p.chain + (d > 0 && !p.elite ? 0 : d));
  return (cadenceDraw(G.training ? null : cadenceOf(e), 'string', Math.random()) * (max + 1)) | 0;
}
// the next cut of its string (FOE_STRINGS), one that doesn't come in on `avoid`; null for a foe with no string
function nextCut(e, avoid){
  const S = e.dp && FOE_STRINGS[e.dp.moves];
  if (!S) return null;
  if (e.strI == null || G.gt - (e.strAt || -9) > FOE_STRINGS.reset) e.strI = (Math.random() * S.cuts.length) | 0;   // a new string starts somewhere new
  let id = S.cuts[e.strI % S.cuts.length];
  for (let n = 0; n < S.cuts.length; n++){
    const c = S.cuts[(e.strI + n) % S.cuts.length];
    if (FOE_CUTS[c].line !== avoid){ id = c; e.strI += n; break; }
  }
  e.strI++; e.strAt = G.gt;
  return id;
}
function setCut(plan, id){
  const c = id && FOE_CUTS[id];
  plan.cut = c ? id : null; plan.c = c || null;
  plan.hitK = c && c.hitK || 0.5; plan.swingMul = c && c.swing || 1; plan.dmg = c && c.dmg || 1;
  plan.fin = !!(c && c.fin);
  if (c) plan.side = c.line;
  if (plan.press) plan.dmg *= INTENT.press.dmg;
}
/* IT HAS READ YOUR STEP (player/jedi/step.js readStep): this cut comes from the side you keep going to, and no trick with it. Always
   going back, it thrusts after you. plan.read: the way it follows you if you go there again. */
function cutTheStep(e, plan){
  const way = readStep(e);
  if (!way) return;
  plan.feint = false; plan.read = way;
  if (way === 'B'){ plan.thrust = true; plan.hold = 0; setCut(plan, 'thrust'); plan.side = 'T'; return; }
  plan.thrust = false;
  cutFromSide(e, plan, way);
}
// one of its own string's cuts that comes in from `side` (L or R), or a plain flat one
function cutFromSide(e, plan, side){
  const S = e.dp && FOE_STRINGS[e.dp.moves];
  setCut(plan, (S && S.cuts.find(c => FOE_CUTS[c].line === side)) || (S ? side === 'L' ? 'flatL' : 'flatR' : null));
  plan.side = side;
}
// a THRUST can't be stopped by a held guard: the shared parry-or-dodge tell (fx/tells.js)
function thrustTell(e){ tellFx('parry', e.group.position, 2.6); }
// a quick strike out of turn order: the answer to a blocked cut, or a riposte after a dodge (it still needs a free turn: ai.js)
export function quickStrike(e, wind){
  e.state = 'windup'; e.wu = wind; e.st = wind;
  planAttack(e, true);
  windupSound(e, e.group.position, false);
  if (e.riposteNext) floater(V3(e.group.position.x, e.group.position.y + 1.5, e.group.position.z), 'RIPOSTE', '#ffb35a');
  e.group.userData.bodyMat.emissive.setHex(0xff2a18);
}
// the feint check, run every wind-up frame: past the break point it snaps to the other side and comes in fast
export function maybeFeint(e, wk){
  const pl = e.plan;
  if (!pl || !pl.feint || wk < DUEL.feintAt) return false;
  pl.feint = false;
  const was = pl.side;
  setCut(pl, nextCut(e, was));
  if (!pl.c || pl.side === was || pl.side === 'T'){   // (no string, or it only had the one line: the old switch)
    const o = ['L', 'R', 'H'].filter(l => l !== was);
    setCut(pl, null); pl.side = o[(Math.random() * o.length) | 0];
  }
  pl.w0 = armNow(e);
  pl.feinted = true;
  e.lastSide = pl.side;
  e.wu = e.wuBase = DUEL.feintRewind * diffTellMul(); e.st = e.wu;
  // it says so: the switch is called out over its head, and your strike mark flashes on the new side (player/jedi/guardline.js)
  floater(V3(e.group.position.x, e.group.position.y + 1.75, e.group.position.z), 'FEINT', '#ffb35a');
  if (e.form || (e.t && e.t.weapon === 'saber')) S.swing(e.form || 'niman', e.group.position); else S.whoosh(e.group.position, false);
  sparks(V3(e.group.position.x, 1.9, e.group.position.z), e.t.eye, 4, 5, { life: 0.2 });
  return true;
}
// after a strike: another cut in the string? (returns true if it chained). The last cut of a long enough string may be
// its FINISHER (the spin, the slam: FOE_STRINGS fin), wound up longer and lit amber so it reads
export function chainNext(e){
  const pl = e.plan;
  if (pl && pl.heavy && e.cutRes === 'blocked'){ pl.heavy = false; pl.dmg /= STAGGER.foe.dmg; pl.chain = STAGGER.foe.follow; }   // its heavy jarred your guard: it comes on
  if (!pl || pl.chain <= 0 || e.dead) return false;
  pl.chain--;
  if (!spend(e, DUEL.breath.chain)){ pl.chain = 0; return false; }   // out of breath: the string ends here
  const Str = FOE_STRINGS[e.dp.moves], p = e.dp;
  const fin = pl.chain === 0 && Str && Str.fin && p.finisher && G.diff !== 'padawan' && pl.n + 1 >= Str.finAfter
    && Math.random() < p.finisher * skill(e);
  const was = pl.side;
  pl.w0 = armNow(e);
  setCut(pl, fin ? Str.fin : nextCut(e, was));
  if (!pl.c){ const o = ['L', 'R', 'H'].filter(l => l !== was); pl.side = o[(Math.random() * o.length) | 0]; }
  pl.read = null;
  if (!pl.fin) cutTheStep(e, pl);
  pl.n++;
  e.lastSide = pl.side;
  pl.hold = 0; pl.feint = false;
  const cw = DUEL.chainWindup * diffTellMul();
  const wu = pl.fin ? Math.max(cw, e.t.windup * 0.8) * (pl.c.wind || 1) : cw;
  e.state = 'windup'; e.wu = e.wuBase = wu; e.st = e.wu;
  if (pl.side === 'T') thrustTell(e);
  windupSound(e, e.group.position, pl.fin);
  return true;
}

/* ---------------- footwork (data/duel.js FOOTWORK) ---------------- */
// with its turn, a duellist holds just outside its reach for a beat before it steps in (true while it measures)
export function measuring(e, dt, dist){
  const F = FOOTWORK;
  if (!e.dp || !e.dp.footwork || !e.token || e.winded){ e.measT = null; return false; }
  if (e.measT == null){
    if (dist > e.t.range + F.reachIn + F.measure + 1.5) return false;
    const beat = F.beat[0] + (F.beat[1] - F.beat[0]) * cadenceDraw(G.training ? null : cadenceOf(e), 'measure', Math.random());
    e.measT = beat * (G.diff === 'padawan' ? F.padawan : 1) * (besieging(e) ? DUEL.siege.beat : 1);
  }
  if (e.measT > 0){ e.measT -= dt; return true; }
  return false;
}
// how much further out than a plain trooper it may start its wind-up (its cut steps in to close it)
export const footReach = e => e.dp && e.dp.footwork && !e.winded ? FOOTWORK.reachIn : 0;
// its string is over: it skips back out of your reach (not after a finisher: that one leaves it standing there, open)
export function stringDone(e){
  if (e.dp && e.dp.footwork && !(e.plan && e.plan.fin) && Math.random() < retreatChance(G.training ? null : cadenceOf(e))) e.skipT = FOOTWORK.backT;
}

/* ---------------- defence: does this blow get turned? ---------------- */
// kind: 'cut' | 'finisher' | 'punch' | 'punchHeavy'. Returns 'block', 'dodge', 'break' (guard shattered, blow lands)
// or null (it lands normally).
// `unmet`: the blade has reached its body without crossing its weapon (enemies/meet.js), so nothing is there to turn it:
// it can still have slipped clear, but it can't block
export function duelDefend(e, line, kind, heavy, at, unmet = false){
  if (e.net) return netDefend(e, line, kind, heavy, at, unmet);   // a co-op guest's blow on the host's duellist (below)
  const p = e.dp;
  if (!p || p.open || e.dead || e.converted) return null;
  const g = e.group, pp = playerPos();
  const efx = Math.sin(g.rotation.y), efz = Math.cos(g.rotation.y);
  const dx = pp.x - g.position.x, dz = pp.z - g.position.z, dl = Math.hypot(dx, dz) || 1;
  const sk = skilled(e), front = (efx * dx + efz * dz) / dl >= (sk ? PERFECT.flank : 0.35);
  // A SKILLED BLADE (data/duel.js PERFECT) can't be cut out of its own attack from the front: its blade beats yours
  // aside and its strike comes on. Slipping clear of a cut, it is simply gone
  if (sk && e.boundUntil > G.gt) return null;   // MAKASHI holds its blade: the riposte off the bind lands (enemies/disarm.js)
  if (front && openWide(e)) return null;   // knocked WIDE by a run of different cuts (pressGuard): this one lands
  if (sk && front && !e.disarm && !(e.stunT > 0)){
    if (e.dodgeT > 0) return 'dodge';
    if (cutsOff(e)){ breakHeavy(e, at, dx / dl, dz / dl); return unmet ? slipIn(e, line, true) : 'block'; }
    if (e.state === 'windup' || (e.state === 'strike' && !e.struck)) return unmet ? slipIn(e, line, true) : beatAside(e, at, dx / dl, dz / dl, kind, heavy);
  }
  if (sk && front && e.state === 'cast' && !e.disarm) return slipIn(e, line, true);   // his hand is out and his blade isn't on guard: cut through, not the whole duel (enemies/foe-cast.js)
  if (!GUARDING[e.state] || e.stunT > 0 || e.dodgeT > 0 || e.disarm) return null;
  // RHYTHM — how quickly this blow follows your last one at it (DUEL.rhythm): a mash builds a streak it can read
  const R = DUEL.rhythm;
  e.rhyN = G.gt - e.rhyAt < R.gap ? e.rhyN + 1 : 1; e.rhyAt = G.gt;
  if (!front) return null;   // a blow from the flank or behind always lands
  // BRACING (the Warbringer): it turns nothing, the blow lands, but the strain builds: light cuts a little, a finisher,
  // heavy punch or Djem So cut in full (the stance's own multiplier), and every blow takes a little breath
  if (p.brace){
    const P = DUEL.posture, W = WARBRINGER, light = kind === 'cut' || kind === 'punch';
    const base = kind === 'finisher' ? P.finisher : kind === 'punchHeavy' ? P.punchHeavy : kind === 'punch' ? P.punch : P.cut;
    drainBreath(e, kind === 'finisher' ? W.drain.finisher : W.drain.cut);
    addPosture(e, base * (light ? W.cut : 1) * (!isGunner() ? formPostureMul() : heavy ? P.heavyMul : 1) * weighed(kind), dx / dl, dz / dl);
    return null;
  }
  if (e.winded) return null;                             // out of breath: nothing left to guard with
  // caught recovering from its own swing: the guard isn't up yet (a skilled blade still gets its weapon there, late)
  if (sk && G.gt < (e.openUntil || 0) && (unmet || tooSlow(e, line, 'open'))) return slipIn(e, line, unmet);
  if (G.gt < (e.openUntil || 0)) return sk ? lateBlock(e, line, kind, heavy, at, dx / dl, dz / dl, PERFECT.open) : null;
  const m = diffMul() * skill(e);
  // what it does with this blow: the call it made when it read the cut in the chamber (readCut), else made now
  const sw = player.swing, rd = sw && sw.reads && sw.reads.get(e);
  const fooled = fooledBy(e, line);   // the real cut after your feint: in on the side it left open
  // (your riposte: no reading it, the guard only just gets there)
  const dec = fooled || kind === 'riposte' ? null : rd && rd.line === line ? rd.dec : decide(e, line, kind, e.rhyN);
  if (rd) sw.reads.set(e, { line: null, dec: null });   // spent: a second contact on the same swing rolls afresh
  if (fooled){ e.lineStreak = 0; return null; }
  if (dec === 'late' || (kind === 'riposte' && tooSlow(e, line, 'open'))) return slipIn(e, line);   // tired: its blade isn't there in time
  // a light cut seen coming: the agile ones slip it with a backstep
  if (dec === 'dodge' && spend(e, DUEL.breath.dodge)){
    slip(e, dx / dl, dz / dl);
    return 'dodge';
  }
  // nothing in the way of it: it lands, and the guard comes over to that side
  if (unmet){
    e.guard = LINES.includes(line) ? line : e.guard; e.guardT = rand(DUEL.guardShift[0], DUEL.guardShift[1]); e.lineStreak = 0;
    return sk ? slipIn(e, line, true) : null;
  }
  // PARRY — a mash is read, whatever line it comes in on: the blade is thrown off and it answers at once
  if (dec === 'parry' && spend(e, DUEL.breath.block)){
    e.rhyN = 0; e.counterQueued = true; e.guard = line; e.prFresh = false;
    heroGives('mashed', dx, dz);   // (it holds its ground; you don't: data/duel-ground.js)
    const cp = at || V3(g.position.x + dx / dl * 0.7, g.position.y + 1.5, g.position.z + dz / dl * 0.7);
    punishMash(cp, e.form);
    floater(V3(g.position.x, g.position.y + 1.3, g.position.z), 'PARRIED', '#ff8a5a');
    return 'block';
  }
  const ang = kind === 'cut' || kind === 'finisher' ? arrival(sw) : null;
  if (sk && dec !== 'block') return lateBlock(e, line, kind, heavy, at, dx / dl, dz / dl, kind === 'riposte' ? PERFECT.riposte : PERFECT.beaten);
  if (dec !== 'block' || !spend(e, DUEL.breath.block)){
    // it lands: the guard swings over to cover that line next time
    if (Math.random() < 0.6){ e.guard = line; e.guardT = rand(DUEL.guardShift[0], DUEL.guardShift[1]); }
    e.lineStreak = 0;
    return null;
  }
  // BLOCKED — the guard turns it; posture takes the strain. The same cut again (the same line, or an angle cut within
  // DUEL.arc.repeat of the last) builds its read of you
  const same = ang != null && e.lastAng != null ? angDist(ang, e.lastAng) < DUEL.arc.repeat : e.lastLine === line;
  e.lineStreak = same ? e.lineStreak + 1 : 1;
  e.lastLine = line; e.lastAng = ang; e.guard = line;
  const pressed = (ang != null || (sk && isCut(kind))) && pressGuard(e, line, ang, false);
  if (sk && isCut(kind)) e.lineStreak = e.prSame > 0 ? DUEL.adaptAfter : Math.min(e.lineStreak, DUEL.adaptAfter - 1);   // (it has read you when the same cut again will be parried: decide)
  const P = DUEL.posture;
  const cost = strainFor(e, kind, heavy) * (sk && isCut(kind) ? freshMul(e) : 1);   // (× the form counter: a form that beats its own breaks it faster)   // saber forms set their own strain (Ataru 0.8, Niman 1, Djem So 1.5); fists and the darksaber keep the heavy multiplier
  // the flash goes where the blades cross (`at`, from player/jedi/clash.js), else just in front of the foe
  const cp = at || V3(g.position.x + dx / dl * 0.7, g.position.y + 1.5, g.position.z + dz / dl * 0.7);
  if (addPosture(e, cost, dx / dl, dz / dl)) return 'break';
  foeGives(e, 'block', -dx, -dz, blowMul(kind, blowWeight(heavy)) * pushedBy(kind));   // the guard holds, and the blow drives it back a step
  e.arcFlash = 0.6;
  clashFlash(cp, isGunner() ? 0xffd28a : stance().blade, false);
  clashSparks(cp, 0xffe9b0, 4);
  S.clash(cp, false, e.form, strainRing(e));
  G.hitstop = Math.max(G.hitstop, DUEL.clash.hitstop); G.shake = Math.max(G.shake, 0.2);
  if (p.tire && !isGunner()){ player.stam = Math.max(0, player.stam - p.tire); player.stamDelay = stamDelay(); }   // SORESU: the wall wears you out
  if (pressed) return throwWide(e, cp);
  if (rockedBy(e, kind)) return 'block';   // a heavy one: no answer to it
  if (e.lineStreak >= DUEL.adaptAfter) floater(V3(g.position.x, g.position.y + 1.3, g.position.z), 'READ YOU', '#ffb35a');
  // (a cut back in on the line you just faked: the guard you fooled is standing right there)
  else callout(V3(g.position.x, g.position.y + 2.2, g.position.z), e.baitLine === line && G.gt < (e.baitUntil || 0) ? 'SAME SIDE' : 'BLOCKED', '#c8d4e0');
  // and the answer: a fast riposte, if it has the skill and the breath
  if (G.gt - e.counterAt > DUEL.counterCd && Math.random() < p.counter * m * left(e, 'counter') * (e.lineStreak >= DUEL.adaptAfter ? 1.5 : 1)
      && (e.breath == null || e.breath >= DUEL.breath.counter)){ e.counterQueued = true; if (p.riposte) e.riposteNext = true; }   // DJEM SO: the answer lands harder
  return 'block';
}

/* it slips the cut: a backstep, a sidestep or a flip clear. (ax, az): from it toward you */
function slip(e, ax, az){
  const p = e.dp, g = e.group;
  e.dodgeT = p.flip ? DUEL.flipTime : 0.3; e.dodgeX = -ax; e.dodgeZ = -az;
  // a SIDESTEP: out to one side of the cut and round you a little, instead of straight back
  e.dodgeSide = !p.flip && Math.random() < (p.side || 0) ? (Math.random() < 0.5 ? 1 : -1) : 0;
  if (e.dodgeSide){ const sx = -az * e.dodgeSide - ax * 0.35, sz = ax * e.dodgeSide - az * 0.35, sl = Math.hypot(sx, sz); e.dodgeX = sx / sl; e.dodgeZ = sz / sl; }
  e.state = 'recover'; e.st = Math.max(e.st, e.dodgeT + 0.05);
  floater(V3(g.position.x, g.position.y + 1.2, g.position.z), p.flip ? 'FLIPPED CLEAR' : e.dodgeSide ? 'SIDESTEP' : 'SLIPPED', '#c8d4e0');
  S.dash();
  if (Math.random() < p.counter * diffMul() * skill(e) * left(e, 'counter')) e.counterQueued = true;
}
// what a blow costs the guard that turns it (DUEL.posture), by its kind, your form's weight and the form counter
const blowWeight = heavy => !isGunner() ? formPostureMul() : heavy ? DUEL.posture.heavyMul : 1;   // how hard this hero's blow drives a guard back
function strainFor(e, kind, heavy){
  const P = DUEL.posture;
  const k = kind === 'riposte' ? 'cut' : kind;
  return (k === 'finisher' ? P.finisher : k === 'punchHeavy' ? P.punchHeavy : k === 'punch' ? P.punch : P.cut) * strainMul(e, heavy) * weighed(k) * (skilled(e) ? perfectFor(e, 'strain') : 1);
}
// your form's weight and the form counter together, kept inside TIRE.rate on a skilled blade
function strainMul(e, heavy){
  const k = (!isGunner() ? formPostureMul() : heavy ? DUEL.posture.heavyMul : 1) * matchup(e).posture;
  return skilled(e) ? clamp(k, TIRE.rate[0], TIRE.rate[1]) : k;
}
// a cut on a new side tires a guard, the same one again barely does (pressGuard has just judged it)
const freshMul = e => e.prBare ? TIRE.bare[G.diff] ?? TIRE.bare.knight : e.prFresh ? TIRE.varied : TIRE.same;
/* A LATE BLOCK (data/duel.js PERFECT) — a skilled blade's guard was not on this cut (the open side, a riposte, a cut into
   its recovery), but it still gets its weapon across: the blades meet and nothing lands, at `mul` × the strain of a cut
   it had covered. Out of breath it can't: the cut lands (null). A guard this breaks is 'break': the perfect strike. */
function lateBlock(e, line, kind, heavy, at, ax, az, mul){
  if (!spend(e, DUEL.breath.block)){ drainBreath(e, DUEL.breath.block); return null; }
  const g = e.group;
  if (isCut(kind) && !aimed()) mul = 1;   // (the open side, but not because you picked it)
  const pressed = isCut(kind) && pressGuard(e, line, arrival(player.swing), true);
  e.lineStreak = 0; e.lastLine = line; e.lastAng = null;
  coverNext(e, line);
  e.blockLine = line; e.blockAt = G.gt; e.blockLate = false;   // its weapon whips over onto the line (guardPose)
  const cp = at || V3(g.position.x + ax * 0.7, g.position.y + 1.5, g.position.z + az * 0.7);
  if (addPosture(e, strainFor(e, kind, heavy) * mul * (kind === 'cut' || kind === 'finisher' ? freshMul(e) : 1), ax, az)) return 'break';
  foeGives(e, 'late', -ax, -az, blowMul(kind, blowWeight(heavy)) * pushedBy(kind));
  e.arcFlash = 0.6;
  clashFlash(cp, isGunner() ? 0xffd28a : stance().blade, true);
  clashSparks(cp, 0xffe9b0, 6);
  S.clash(cp, true, e.form, strainRing(e));
  G.hitstop = Math.max(G.hitstop, DUEL.clash.hitstopLate); G.shake = Math.max(G.shake, 0.28);
  if (e.dp.tire && !isGunner()){ player.stam = Math.max(0, player.stam - e.dp.tire); player.stamDelay = stamDelay(); }
  if (pressed) return throwWide(e, cp);
  rockedBy(e, kind);
  return 'block';
}
/* A HEAVY CUT (data/heavy-stagger.js) on its guard jars it: it can't answer. So does a heavy punch, as long as a kick does. */
const rockedBy = (e, kind) => rockFoe(e, kind === 'punchHeavy' ? myStagger(3, e.ff) : isCut(kind) ? myStagger(cutTier(player.swing), e.ff) : 0);
const pushedBy = kind => isCut(kind) ? STAGGER.ground[TIER[cutTier(player.swing)]] || 1 : 1;   // × the step back it costs
// a cut you aimed, into the wind-up of its HEAVY and there in good time: the heavy is broken off
const cutsOff = e => e.state === 'windup' && (e.net ? netTier(e) : blowTier(e)) > 0 && aimed() && (strikeEta(e) ?? 0) > STAGGER.cutOff.left;
function breakHeavy(e, at, ax, az){
  const g = e.group, cp = at || V3(g.position.x + ax * 0.7, g.position.y + 1.5, g.position.z + az * 0.7);
  e.prFresh = true;
  if (e.net){ if (hooks.guard) hooks.guard(e, 'cutoff', 1, line0(e)); } else heavyOff(e);
  clashFlash(cp, 0xffd24a, true); clashSparks(cp, 0xffe9b0, 6); S.clash(cp, true, e.form); knockWeapon(e, 0.7);
  G.hitstop = Math.max(G.hitstop, DUEL.clash.hitstopLate); G.shake = Math.max(G.shake, 0.25);
  floater(V3(g.position.x, g.position.y + 1.5, g.position.z), 'CUT OFF', '#ffd24a');
}
// (the host's own foe)
function heavyOff(e){
  if (e.state !== 'windup') return;
  e.state = 'recover'; e.st = STAGGER.cutOff.st; e.plan = null; e.counterQueued = false; e.riposteNext = false; e.openUntil = 0;
  e.group.userData.bodyMat.emissiveIntensity = 0;
  if (e.token) dropToken(e, true);
}
/* PRESSING A GUARD (data/duel.js press) — called for each cut a guard turns. Counts the different cuts in a row, and
   says on the foe (`prFresh`) whether this one was new, which is what keeps your string going (player/jedi/clash.js
   bounceOff). True when this cut is the one that knocks the guard wide. */
const sameCut = (e, line, ang) => G.gt - (e.prAt ?? -9) < DUEL.press.memory && (ang != null && e.prAng != null ? angDist(ang, e.prAng) < DUEL.arc.repeat : e.prLine === line);
// (`right`: it came in where the guard wasn't. On a skilled blade only a run of those counts, and only cuts you aimed:
// neither a bare press nor one into the covered side adds to it)
function pressGuard(e, line, ang, right){
  const X = DUEL.press, now = G.gt, live = now - (e.prAt ?? -9) < X.memory;
  e.prBare = skilled(e) && !aimed();
  if (e.prBare){ e.prFresh = false; return false; }
  const same = sameCut(e, line, ang);
  e.prSame = same ? (e.prSame || 0) + 1 : 0;
  if (skilled(e) && !right){ e.prN = live ? e.prN || 0 : 0; e.prAt = now; e.prLine = line; e.prAng = ang; e.prFresh = !same; return false; }
  e.prN = live && !same ? (e.prN || 0) + 1 : 1;
  e.prAt = now; e.prLine = line; e.prAng = ang; e.prFresh = !same;
  return e.prN >= (skilled(e) && !named(e) ? X.cutsRank : X.cuts) && now >= (e.wideNext || 0);
}
/* where its guard goes after a cut it had to come across for: onto that side. A NAMED duellist is wise to a cut left, cut
   right, cut left again: from the second different side on it goes back to cover the one before, so the next opening has
   to be read off its blade and not learnt by heart. */
function coverNext(e, line){
  if (!LINES.includes(line)) return;
  const was = e.cvLine, live = G.gt - (e.cvAt ?? -9) < DUEL.press.memory;
  e.cvLine = line; e.cvAt = G.gt;
  e.guard = named(e) && G.diff !== 'padawan' && live && was && was !== line ? was : line;
  e.guardT = rand(DUEL.guardShift[0], DUEL.guardShift[1]);
}
/* IT MISSED YOU (enemies/ai.js; data/duel.js DUEL.miss) — the last blow of its attack hit nothing: its weapon has run on past you,
   and the first cut in lands, as on a guard knocked wide. Returns how long it takes to get it back (0: not a skilled blade). */
export function missedYou(e, how){
  const X = DUEL.miss[how];
  if (!X || !skilled(e) || e.fin && e.fin.sig) return 0;
  const T = (X[G.diff] ?? X.knight) * (e.slipMul || 1), g = e.group;   // (slipMul: slipped by a clean step, player/jedi/step.js)
  e.slipMul = 0;
  e.wideUntil = e.missUntil = G.gt + T; e.wideLess = how === 'spent' || how === 'pressed'; e.blockLine = null; e.counterQueued = false;
  floater(V3(g.position.x, g.position.y + 1.4, g.position.z), 'OPENING', '#ffd24a');
  return T;
}
// how a press that ran its course leaves it: open, if you stood up to it. Backing away (it came for that, or you were out of its reach)
// or sitting behind a guard too long earns nothing: step round it, or parry it
export const pressEnd = e => e.missK === 'side' ? 'side' : e.missK || e.plan.press === 'back' || besieging(e) ? null : 'spent';
// the guard is knocked wide: it can't answer for a moment. (On a co-op guest's screen the puppet carries it, as a feint's bait)
function throwWide(e, cp){
  const X = DUEL.press, g = e.group;
  foeGives(e, 'wide', g.position.x - playerPos().x, g.position.z - playerPos().z);
  e.prN = 0; e.wideUntil = G.gt + X.open; e.wideLess = false; e.wideNext = G.gt + (named(e) ? X.restNamed : X.rest);
  e.lineStreak = 0; e.blockLine = null; e.counterQueued = false; e.riposteNext = false;
  if (!e.net){ e.state = 'recover'; e.st = Math.max(e.st || 0, X.open); e.plan = null; g.userData.bodyMat.emissiveIntensity = 0; }
  clashSparks(cp, 0xffd24a, 7); clashFlash(cp, 0xffd24a, true);
  knockWeapon(e, 0.9);
  G.shake = Math.max(G.shake, 0.4);
  floater(V3(g.position.x, g.position.y + 1.4, g.position.z), 'OPENING', '#ffd24a');
  tutEvent('pressOpen', e);
  return 'block';
}
// the cut into a guard knocked wide: it lands, and the opening is spent
function openWide(e){
  if (!(G.gt < (e.wideUntil || 0) || G.gt < (e.pullOpen || 0))) return false;   // (pullOpen: dragged off its footing by a Force Pull, data/force-foes.js)
  e.wideUntil = 0; e.pullOpen = 0; e.wideHit = G.gt;
  return true;
}
// how much higher the clash rings off a guard about to give
const strainRing = e => 1 + DUEL.press.sag.pitch * tiredOf(e);
// a cut into a skilled blade's own attack: beaten aside, its strike comes on. It jars the arm (TIRE.into), but this is
// not how a guard breaks
const jar = (e, amt) => { e.posture = Math.max(e.posture, Math.min(e.dp.posture - 1, e.posture + amt)); e.postureAt = G.gt; };
function beatAside(e, at, ax, az, kind, heavy){
  const g = e.group, cp = at || V3(g.position.x + ax * 0.7, g.position.y + 1.5, g.position.z + az * 0.7);
  e.prFresh = false;   // (its attack beat your cut aside: the string breaks)
  if (!e.net) jar(e, strainFor(e, kind, heavy) * TIRE.into);
  else if (hooks.guard) hooks.guard(e, kind, strainMul(e, heavy) * weighed(kind) * TIRE.into, line0(e));
  heroGives('aside', -ax, -az);
  floater(V3(g.position.x, g.position.y + 1.5, g.position.z), 'PARRY THIS', '#c8d4e0');   // (why it did so little: its attack has to be answered first)
  clashFlash(cp, isGunner() ? 0xffd28a : stance().blade, false);
  clashSparks(cp, 0xffe9b0, 3);
  S.clash(cp, false, e.form);
  G.hitstop = Math.max(G.hitstop, DUEL.clash.hitstop);
  return 'block';
}
/* YOU PARRIED A SKILLED BLADE'S STRIKE (enemies/ai.js) — the parry strains its guard hard; it does not floor it. A guard
   the parry breaks is thrown open (true). Otherwise the duel goes on: it keeps the exchange going if it can (meets your
   riposte and comes back at you), or gives a step and is back on guard. Returns true once it has been dealt with. */
export function parriedBlade(e, ax, az){
  if (!skilled(e)) return false;
  drainBreath(e, DUEL.breath.parried);
  const tier = TIER[e.struckTier || 0], longer = STAGGER.parried[tier] || 1; e.struckTier = 0;   // (a heavy one: it had everything behind it)
  if (addPosture(e, DUEL.posture.parry * perfectFor(e, 'parry') * matchup(e).posture, ax, az)) return true;
  if (e.winded){ staggerEnemy(e, ax, az); return true; }   // nothing left: the parry lays it open
  const spent = e.plan && e.plan.press ? missedYou(e, 'pressed') : 0;   // it was pressing you: it had put everything into it
  if (spent){
    foeGives(e, 'rally', ax, az);
    e.state = 'recover'; e.st = spent; e.openUntil = 0; e.plan = null; e.group.userData.bodyMat.emissiveIntensity = 0;
    if (e.token) dropToken(e, true);
    knockAfter(e, 0.6);
    return true;
  }
  if (!tier && rallyOnParry(e)){ foeGives(e, 'rally', ax, az); return true; }
  foeGives(e, 'parried', ax, az);
  if (tier) openParried(e, tier);
  e.state = 'recover'; e.st = PERFECT.reset * longer; e.plan = null; e.counterQueued = false; e.openUntil = 0;
  e.group.userData.bodyMat.emissiveIntensity = 0;
  knockAfter(e, 0.6);
  return true;
}
/* THE PERFECT STRIKE (data/duel.js PERFECT) — a blade (or a fist) has landed on a skilled blade: its guard was broken,
   winded, fooled, disarmed or got round. Returns the damage the blow should do: the duel for a duellist, a third of it
   for a named one, who is then thrown clear and back on guard (so one opening is one wound). */
export function perfectStrike(e, dmg, ax, az){
  if (!skilled(e) || e.dead || e.dmgRule || !(dmg > 0)) return dmg;
  const W = PERFECT.wound, big = named(e), max = e.maxHp || e.hp || dmg;
  // (a staggered or frozen foe already takes × 1.5: enemies/damage.js)
  // (an opening made by pressing its guard, not breaking it, is worth less: data/duel.js press.wound)
  // (a cut that slipped past a tired guard is worth less again, and the duel goes straight on: data/duel-tire.js)
  // (the second blade of the same swing, Jar'Kai's, adds its own cut and no more)
  if (e.lateSw && e.lateSw === player.swing && G.gt - e.lateHit >= 0.05 && e.state !== 'stagger') return dmg;
  if (G.gt - (e.lateHit ?? -9) < 0.05 && e.state !== 'stagger'){ const L = e.lateUnmet ? DUEL.meet.wound : TIRE.wound; foeGives(e, e.lateUnmet ? 'past' : 'cut', ax, az); return lateCut(e, dmg, max * (big ? L.named : L.rank)); }
  const part = G.gt - (e.wideHit ?? -9) < 0.05 ? DUEL.press.wound * (e.wideLess ? DUEL.miss.less : 1) : 1;
  const need = max * (big ? W.named : W.rank) * part / (e.state === 'stagger' || e.state === 'stasis' ? 1.5 : 1);
  const g = e.group, cp = V3(g.position.x, g.position.y + 1.5, g.position.z);
  floater(V3(g.position.x, g.position.y + 1.9, g.position.z), 'PERFECT STRIKE', '#fff2b0', big ? 'decisive' : 'routine');   // (a named blade's is the news; on the rank and file the flash and the freeze say it)
  clashFlash(cp, 0xfff2b0, true);
  screenFlash('radial-gradient(ellipse at center, rgba(255,244,200,.18), transparent 45%)', 0.45, 0.2);
  G.hitstop = Math.max(G.hitstop, 0.14); G.slowmo = Math.min(G.slowmo, 0.35); G.slowmoT = Math.max(G.slowmoT, 0.3);
  tutEvent('perfectStrike', e);
  if (G.stats) G.stats.perfectStrikes = (G.stats.perfectStrikes || 0) + 1;
  if (big && !e.net){ e.woundT = G.gt; e.woundX = ax || 0; e.woundZ = az || 0; }   // (updateDuel throws it clear once the blow has landed)
  return Math.max(dmg, need);
}

// it has just taken a cut its weapon never met (slipIn `unmet`): it is hurt, not stopped, and its own strike comes on
export const cutPast = e => !!e.lateUnmet && G.gt - (e.lateHit ?? -9) < 0.05;
// a cut that got in because the guard was too slow: called out, a short catch of the breath, no throw
function lateCut(e, dmg, need){
  const p = e.group.position;
  floater(V3(p.x, p.y + 1.9, p.z), e.lateUnmet ? 'CUT THROUGH' : 'LATE BLOCK', '#ffd24a');
  clashFlash(V3(p.x, p.y + 1.5, p.z), 0xffd24a, true);
  G.hitstop = Math.max(G.hitstop, 0.09);
  return Math.max(dmg, need);
}

/* the roll behind a guard's answer to a blow on `line` ('dodge' | 'parry' | 'block' | 'late': too tired to get there | null), with no side effects: the
   agile slip a light blow, a mash (rhyN quick blows in a row) gets parried, and otherwise the guard holds by its odds on
   the line it covers (block), much worse off it (offLine), near certain on a line you keep repeating (adaptAfter) */
function decide(e, line, kind, rhyN){
  if (baited(e, line)) return null;   // it bit on your feint: its guard is still on the line you faked
  if (skilled(e) && isCut(kind)) return judge(e, line, kind, rhyN);
  const p = e.dp, m = diffMul() * skill(e), R = DUEL.rhythm;
  const has = amt => e.breath == null || (!e.winded && e.breath >= amt);
  if (p.dodge && (kind === 'cut' || kind === 'punch') && Math.random() < p.dodge * m * left(e, 'dodge') && has(DUEL.breath.dodge)) return 'dodge';
  const M = matchup(e);   // the form counter (enemies/foeform.js): your form against its form
  if (p.parry && rhyN > R.after && kind !== 'finisher' && Math.random() < p.parry * m * M.parry * left(e, 'parry') && has(DUEL.breath.block)) return 'parry';
  // how squarely the guard covers it: on the line, or (an angle cut) how far inside its arc it arrives (DUEL.arc)
  const ang = kind === 'cut' || kind === 'finisher' ? arrival(player.swing) : null;
  let cover = line === e.guard ? 1 : 0;
  if (ang != null){
    const A = DUEL.arc, d = angDist(ang, GUARD_ANG[e.guard] ?? 90);
    cover = 1 - THREE.MathUtils.smoothstep(d, A.cover, A.cover + A.feather);
  }
  // SEALED ARC — a cut that arrives inside the glowing crescent (the side it is guarding) never gets through: flank it to the
  // open side, or break its guard (kick, parry, saber lock, posture) / wait out its shift. Winded or caught open it has no arc.
  // (its rank's seal: an initiate's crescent can be beaten even on its line; a form that counters its own gets through more)
  const onLine = cover > 0.5;
  if (tooSlow(e, line, onLine ? 'on' : 'off')) return 'late';   // tired: the blade comes over too late, even on its own line
  if (onLine && has(DUEL.breath.block) && Math.random() < sealOf(e)) return 'block';
  let chance = p.block * (DUEL.offLine + (1 - DUEL.offLine) * cover) * M.block;
  if (onLine && e.lineStreak >= DUEL.adaptAfter) chance = 0.95;   // it has your rhythm: same cut, same answer
  if (kind === 'finisher') chance *= 0.75;
  if (!isGunner()) chance *= stance().duelBlockMul || 1;   // Shii-Cho's broad cuts are easy to read
  return Math.random() < Math.min(0.95, chance * m) && has(DUEL.breath.block) ? 'block' : null;
}
/* A SKILLED BLADE'S ANSWER TO A CUT — no dice on whether it is turned: where you put the cut decides it.
     the side it covers   always blocked (or slipped, by the agile ones)
     the open side        it has to come across: its guard is strained, and once it tires some land (null / 'late')
     the same cut again   blocked once, then PARRIED (DUEL.aim.repeat)
     bare presses in a hurry   the `mash`th in a row is PARRIED: they are its to read, not yours to vary
   Aimed cuts that keep changing are never parried. Works on a co-op guest's puppet as on the host's own foe. */
function judge(e, line, kind, rhyN){
  const p = e.dp, m = diffMul() * skill(e), A = DUEL.arc, own = aimed(), ang = arrival(player.swing), at = d => d[G.diff] ?? d.knight;
  const has = amt => e.breath == null || (!e.winded && e.breath >= amt);
  const guard = e.net ? line0(e) : e.guard;
  const covered = ang != null ? angDist(ang, GUARD_ANG[guard] ?? 90) < A.cover + A.feather / 2 : line === guard;
  if (p.parry && kind !== 'finisher' && has(DUEL.breath.block)
    && (own ? sameCut(e, line, ang) && (e.prSame || 0) >= at(DUEL.aim.repeat) : rhyN >= at(DUEL.aim.mash))) return 'parry';
  if (p.dodge && kind === 'cut' && (covered || !own) && Math.random() < p.dodge * m * left(e, 'dodge') && has(DUEL.breath.dodge)) return 'dodge';
  if (covered) return has(DUEL.breath.block) ? 'block' : null;
  return tooSlow(e, line, 'off') ? 'late' : null;
}
/* YOUR FEINT (data/duel-guard.js FEINT) — a cut on `line` broken off early into your guard (player/jedi/combat.js
   cancelSwing). Every guard close in front of you that reads blades may BITE: it swings over to the faked line and
   holds it FEINT.bait s, and a real cut in on another line in that time gets through clean (decide, fooledBy). A guard
   that has been fooled lately bites less (FEINT.wary), and so does a sharper one (its skill, the difficulty). Works on a
   co-op guest too: the puppet keeps the bait on this screen, where this player's cuts are judged (netDefend).
   Returns how many bit. */
export function baitGuards(line){
  const F = FEINT, pp = playerPos(), f = fwd();
  let n = 0;
  for (const e of enemies){
    if (e.dead || e.converted || !isGuarding(e)) continue;
    const reads = e.net ? !!(e.ng && e.ng[NG.block] >= 40 && !e.ng[NG.brace]) : !!(showsGuard(e) && !e.dp.brace && canGuard(e));
    if (!reads) continue;
    const g = e.group, dx = g.position.x - pp.x, dz = g.position.z - pp.z, dl = Math.hypot(dx, dz) || 1;
    if (dl > F.reach || (f.x * dx + f.z * dz) / dl < F.face) continue;
    const recent = G.gt - (e.feintAt ?? -99) < F.memory ? (e.feintN || 0) : 0;
    const sharp = diffMul() * (e.net ? (e.dp && e.dp.elite ? eliteRamp() : 1) : skill(e));
    const at = V3(g.position.x, g.position.y + 1.45, g.position.z);
    // (a training partner always bites: the lesson is the move, not the dice. A feint it saw through doesn't make it warier)
    // (a skilled blade with a fresh guard sees through it; the more its guard is strained, the more it bites: PERFECT.composed)
    const calm = skilled(e) ? PERFECT.composed + (1 - PERFECT.composed) * strainOf(e) : 1;
    if (!e.sparring && !(Math.random() < F.bite * calm * Math.pow(F.wary, recent) / Math.max(0.5, sharp))){ floater(at, 'NOT FOOLED', '#c8d4e0'); continue; }
    e.feintN = recent + 1; e.feintAt = G.gt;
    e.baitLine = line; e.baitUntil = G.gt + F.bait;
    if (!e.net){
      if (LINES.includes(line)){ e.guard = line; e.guardT = Math.max(e.guardT, F.bait); }   // the crescent swings over to the fake
      e.blockLine = line; e.blockAt = G.gt; e.blockLate = false; e.lineStreak = 0;
    }
    e.arcFlash = 0.6;
    floater(at, 'BAITED', '#ffd27a');
    n++;
  }
  if (n) tutEvent('feint');
  return n;
}
// is there a guard close in front of you that a feint could fool right now? (for the "too late" note: jedi/combat.js)
export function canBait(){
  const F = FEINT, pp = playerPos(), f = fwd();
  for (const e of enemies){
    if (e.dead || e.converted || !isGuarding(e)) continue;
    if (!(e.net ? !!(e.ng && e.ng[NG.block] >= 40 && !e.ng[NG.brace]) : !!(showsGuard(e) && !e.dp.brace && canGuard(e)))) continue;
    const g = e.group, dx = g.position.x - pp.x, dz = g.position.z - pp.z, dl = Math.hypot(dx, dz) || 1;
    if (dl <= F.reach && (f.x * dx + f.z * dz) / dl >= F.face) return true;
  }
  return false;
}
// is its guard still stuck on your feint's line (a cut on `line` won't be turned)?
const baited = (e, line) => !!e.baitLine && G.gt < (e.baitUntil || 0) && line !== e.baitLine;
// the cut that lands in the opening your feint made: called out once, and the bait is spent
function fooledBy(e, line){
  if (!e.baitLine || G.gt > (e.baitUntil || 0) + 0.3 || line === e.baitLine) return false;   // (a beat of grace: the cut was read while it bit)
  e.baitLine = null; e.baitUntil = 0;
  const g = e.group;
  floater(V3(g.position.x, g.position.y + 1.3, g.position.z), 'FEINTED', '#ffd27a');
  tutEvent('feintHit');
  return true;
}
// can it answer a blow from you at all right now (facing you, guard up, not caught open or winded, not a brace)?
function canGuard(e){
  const p = e.dp;
  if (!p || p.brace || p.open || e.dead || e.converted || !GUARDING[e.state] || e.stunT > 0 || e.dodgeT > 0 || e.disarm) return false;
  if (G.gt < (e.openUntil || 0) || e.winded) return false;
  const g = e.group, pp = playerPos();
  const dx = pp.x - g.position.x, dz = pp.z - g.position.z, dl = Math.hypot(dx, dz) || 1;
  return (Math.sin(g.rotation.y) * dx + Math.cos(g.rotation.y) * dz) / dl >= (skilled(e) ? PERFECT.flank : 0.35);
}

/* IS IT GOING FOR YOUR BLADE (enemies/meet.js), and how quick: { wait, time } in seconds (DUEL.meet), or null. What it
   decided when it read the cut (readCut) stands: one it slips, was fooled by or is too tired for, it doesn't go to meet. A
   skilled blade goes for every cut, slower on the side it wasn't covering. */
const MEET = { wait: 0, time: 0, line: 'H' };
export const blockArm = (e, line) => guardArm(e, BLOCK_POSE, line, true);   // where its weapon waits for a cut on `line`
export function meets(e, sw){
  const p = e.dp, X = DUEL.meet, n = e.net ? e.ng : null;
  if (!p || p.brace || p.open || e.dead || e.converted || e.disarm || e.stunT > 0 || e.dodgeT > 0 || !(player.atkT > 0)) return null;
  if (sw.recoil || sw.back || sw.finBeat || sw.stomp || (sw.met && sw.met.has(e)) || (sw.cutSet && sw.cutSet.has(e))) return null;
  if (e.net ? !n || n[NG.winded] : e.winded) return null;
  if (e.boundUntil > G.gt || G.gt < (e.wideUntil || 0) || G.gt < (e.pullOpen || 0)) return null;
  const sk = skilled(e), windup = e.state === 'windup';
  if (!(GUARDING[e.state] || (windup && sk)) || (sw.riposte && !sk)) return null;
  const g = e.group, pp = playerPos(), f = fwd(), dx = g.position.x - pp.x, dz = g.position.z - pp.z, dl = Math.hypot(dx, dz) || 1;
  if (dl > DUEL.read.range || -(Math.sin(g.rotation.y) * dx + Math.cos(g.rotation.y) * dz) / dl < (sk ? PERFECT.flank : 0.35)) return null;
  if ((f.x * dx + f.z * dz) / dl < 0) return null;
  const line = cutLine(sw), rd = sw.reads && sw.reads.get(e);
  if (baited(e, line) || (rd && (rd.dec === 'late' || rd.dec === 'dodge'))) return null;
  const read = rd && (rd.dec === 'block' || rd.dec === 'parry');
  if (!sk && !read && !(e.net && n[NG.up])) return null;
  let k;
  if (windup){ if ((strikeEta(e) ?? 1) < X.commit) return null; k = X.windup; }
  else if (sw.riposte ? !(e.exch && e.rallyT > G.gt) : e.net ? !n[NG.up] : G.gt < (e.openUntil || 0)) k = X.open;
  else k = read || line === (e.net ? line0(e) : e.guard) ? X.on : X.off;
  const slow = (sk ? 1 / (1 - TIRE.slow * tiredOf(e)) : 1) * (sk && !aimed() ? X.bare : 1);   // (a bare press: it knows where that one goes)
  MEET.wait = k.wait * slow; MEET.time = k.time * slow; MEET.line = line;
  return MEET;
}

// its heavy parried: its blade is far out of the way, and the first cut in lands (as after a miss, worth less than a broken guard)
function openParried(e, tier){
  const g = e.group;
  e.wideUntil = e.missUntil = G.gt + PERFECT.reset * STAGGER.parried[tier]; e.wideLess = tier !== 'top'; e.blockLine = null;
  floater(V3(g.position.x, g.position.y + 1.4, g.position.z), 'OPENING', '#ffd24a');
}

// your mashed cut is parried: the swing is thrown wide, the arm jars and the breath goes out of you
function punishMash(cp, form){
  const R = DUEL.rhythm;
  player.stam = Math.max(0, player.stam - R.stam); player.stamDelay = stamDelay();
  player.flinchT = player.flinchMax = Math.max(player.flinchT || 0, R.flinch * (STAGGER.parried[TIER[cutTier(player.swing)]] || 1));   // (a heavy thrown off costs more)
  player.queuedAtk = false;
  clashFlash(cp, 0xff8a5a, true);
  clashSparks(cp, 0xffc890, 5);
  S.parry(cp, form);
  G.hitstop = Math.max(G.hitstop, 0.09); G.shake = Math.max(G.shake, 0.45);
}

// add guard strain; past the profile's posture the guard BREAKS (staggered, wide open). Returns true on a break.
export function addPosture(e, amt, awayX, awayZ){
  if (!e.dp || e.dead) return false;
  e.posture += amt; e.postureAt = G.gt;
  if (e.posture < e.dp.posture) return false;
  e.posture = 0; e.lineStreak = 0; e.counterQueued = false; e.digN = 0;   // (nor is it dug in any more: enemies/brace.js)
  staggerEnemy(e, awayX, awayZ, e.dp.brace ? 'POSTURE BROKEN' : 'GUARD BROKEN');
  tutEvent('guardBreak', e);
  e.st += 0.3;   // a broken guard stays open a touch longer than a parried swing
  if (e.dp.brace){ e.st = WARBRINGER.open; e.openUntil = G.gt + e.st; }   // the Warbringer's break: a long opening, every blow lands harder
  const g = e.group, cp = V3(g.position.x, g.position.y + 1.6, g.position.z);
  clashFlash(cp, 0xffd24a, true);
  clashSparks(cp, 0xffd24a, 6);
  G.hitstop = Math.max(G.hitstop, 0.12); G.shake = Math.max(G.shake, 0.6);
  G.slowmo = Math.min(G.slowmo, 0.4); G.slowmoT = Math.max(G.slowmoT, 0.15);
  return true;
}
// a kick or shoulder-check into a guard: no block roll, just posture (JA: the kick is the answer to a turtle)
export function guardImpact(e, amt){
  if (e.net){ if (isGuarding(e) && hooks.guard) hooks.guard(e, 'impact', amt, line0(e)); return false; }   // co-op guest: the host's foe takes it
  if (!e.dp || !GUARDING[e.state]) return false;
  const pp = playerPos(), g = e.group;
  const dx = g.position.x - pp.x, dz = g.position.z - pp.z, dl = Math.hypot(dx, dz) || 1;
  return addPosture(e, amt, dx / dl, dz / dl);
}
// is this foe holding a guard right now (facing you, not mid-swing)?
export const isGuarding = e => e.net ? !!(e.ng && e.ng[1]) && !e.dead : !!e.dp && !!GUARDING[e.state] && !e.converted && !e.dead && !e.disarm;

/* ---------------- a saber user bats your blaster bolt straight back ---------------- */
export function deflectPlayerBolt(e, b){
  const p = e.dp;
  if (!p || !p.deflect || e.dead || e.converted || e.disarm || !(GUARDING[e.state] || e.state === 'windup')) return false;
  const g = e.group;
  const efx = Math.sin(g.rotation.y), efz = Math.cos(g.rotation.y);
  if (-(b.dir.x * efx + b.dir.z * efz) < 0.4) return false;   // only what comes at its front
  if (Math.random() >= p.deflect * diffMul()) return false;
  const pp = playerPos(), from = b.mesh.position.clone();
  if (b.sent){   // one of a volley thrown back off a FORCE BARRIER: it is turned wide, never home again
    b.dir.set(rand(-1, 1), rand(0.5, 1.2), rand(-1, 1)).normalize(); b.mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), b.dir); b.ghost = true; b.to = null; b.life = 0.5;
    e.guard = 'H'; e.arcFlash = 0.5; clashFlash(from, e.t.eye, false); S.deflect(from);
    if (!e.net) addPosture(e, DUEL.posture.parry * 0.25, b.dir.x, b.dir.z);   // (turning a volley wears its guard: four of them count as one parry)
    return true;
  }
  const aim = V3(pp.x + rand(-0.7, 0.7), pp.y + 1.3 + rand(-0.4, 0.4), pp.z + rand(-0.7, 0.7)).sub(from).normalize();
  b.dir.copy(aim); b.friendly = false; b.playerShot = false; b.life = 3; b.dmg *= 0.7;
  b.mesh.material.color.setHex(0xff3322);
  b.mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), aim);
  b.mesh.position.addScaledVector(aim, 0.6);
  e.guard = 'H'; e.arcFlash = 0.5;
  if (e.group.userData.weaponArm) e.group.userData.weaponArm.rotation.z = rand(-1, 1);
  clashFlash(from, e.t.eye, false);
  S.deflect(from);
  floater(V3(g.position.x, g.position.y + 1.2, g.position.z), 'DEFLECTED', '#ff8a7a');
  return true;
}

/* ============================================================
   SABER LOCK — blades bind. The foe drives into you in waves: press LMB as each one lands to turn it back (DUEL.lock.surge;
   your form decides how hard a press pushes), or hold LMB with the HOLD setting. Break it with a kick (E) for stamina or a
   Force push (F) for Force. Win: the foe reels, guard broken, your riposte is up. Lose: its
   blade gets through. Hold too long and the bind breaks apart. Where the blades met sets the kind of bind (high, low,
   mid, or body to body out of a long exchange: DUEL.lockKinds), how it looks, how hard it bears down and how it ends.
   ============================================================ */
export const LOCK = { foe: null, bal: 0, t: 0, fx: 0, buzz: 0, kind: 'mid', next: 0, tell: 0, surge: 0, ans: null, word: '', wordT: 0, show: 0, pulse: 0, bind: null };
const lockKind = () => DUEL.lockKinds[LOCK.kind] || DUEL.lockKinds.mid;
// how far apart you stand in the bind: a blade held out on the arm (not a staff held in the middle) stands a little
// further off, so its length can cross yours out in front of you instead of reaching through you (not hilt to hilt)
const lockDist = (e, K) => LOCK.bind && LOCK.bind.foe ? BIND_DIST[LOCK.kind] : K.dist + (e && !e.group.userData.staff && K !== DUEL.lockKinds.body ? DUEL.lock.armDist : 0);
// the kind of bind a clash at `at` makes (no contact point: the height of your cut)
export function lockKindAt(at){
  const A = DUEL.lockKinds.at, sw = player.swing;
  if (!at) return sw && sw.h === 'high' ? 'high' : sw && sw.h === 'low' ? 'low' : 'mid';
  const y = at.y - playerPos().y;
  return y > A.high ? 'high' : y < A.low ? 'low' : 'mid';
}
/* THE BAR — the balance on screen: the marker glides after it (no 22 px jump per press), the side that's winning fills
   from the middle in its colour, each press kicks the marker, and the line under the track runs down to the end of
   the bind (when it runs out, whoever is ahead takes it) */
let lockEl = null, lockFill = null, lockYou = null, lockFoe = null, lockTime = null, lockIn = null, lockWord = null, lockDo = null;
function lockBar(show){
  if (!lockEl){
    lockEl = document.getElementById('lockbar');
    if (lockEl){ lockFill = lockEl.querySelector('.lb-fill'); lockYou = lockEl.querySelector('.lb-you'); lockFoe = lockEl.querySelector('.lb-foe'); lockTime = lockEl.querySelector('.lb-time i'); lockIn = lockEl.querySelector('.lb-in'); lockWord = lockEl.querySelector('.lb-k'); lockDo = lockEl.querySelector('.lb-do'); }
  }
  if (lockEl) lockEl.classList.toggle('on', show);
  if (lockEl && !show) lockEl.classList.remove('tell', 'surge', 'win', 'lose', 'good', 'bad');
  if (show){ if (lockDo) lockDo.textContent = holding() ? 'hold' : 'as the marks meet'; drawLockBar(); }
}
function drawLockBar(){
  if (!lockEl) return;
  const b = clamp(LOCK.show, -1, 1);
  if (lockFill){ lockFill.style.left = (50 + b * 50) + '%'; lockFill.style.transform = 'scale(' + (1 + LOCK.pulse * 0.55).toFixed(3) + ',' + (1 + LOCK.pulse * 0.3).toFixed(3) + ')'; }
  if (lockYou) lockYou.style.width = Math.max(0, b) * 50 + '%';
  if (lockFoe) lockFoe.style.width = Math.max(0, -b) * 50 + '%';
  if (lockTime) lockTime.style.transform = 'scaleX(' + clamp(1 - LOCK.t / DUEL.lock.time, 0, 1).toFixed(3) + ')';
  // THE BEAT: two marks close on the marker as it gathers itself, and meet as the drive lands
  if (lockIn){
    const up = !holding() && !LOCK.ans && (LOCK.tell > 0 || LOCK.surge > 0), k = LOCK.tell > 0 ? LOCK.tell / DUEL.lock.surge.tell : 0;
    lockIn.style.left = (50 + b * 50) + '%'; lockIn.style.opacity = up ? 1 : 0; lockIn.style.width = (14 + k * 150).toFixed(1) + 'px';
  }
  const w = LOCK.wordT > 0 ? LOCK.word : 'SABER LOCK';
  if (lockWord && lockWord.textContent !== w) lockWord.textContent = w;
  lockEl.classList.toggle('good', LOCK.wordT > 0 && (LOCK.ans === 'good' || LOCK.ans === 'perfect')); lockEl.classList.toggle('bad', LOCK.wordT > 0 && (LOCK.ans === 'early' || LOCK.ans === 'late'));
  lockEl.classList.toggle('win', b > 0.6); lockEl.classList.toggle('lose', b < -0.6);
}
/* THE LOCK CAMERA — what engine/camera.js frames while the blades are bound (DUEL.lock.cam): a three-quarter side shot
   of the pair with the bind in the middle. `side` is picked once, the side of the pair the lens already stands on, so
   it swings the short way round. The camera keeps the last shot after the bind ends, to ease back out of it. */
export const LOCK_CAM = { on: false, hero: new THREE.Vector3(), foe: new THREE.Vector3(), at: new THREE.Vector3(), side: 1, bal: 0, surge: false };
function lockCamFrame(cp){
  const pp = playerPos(), q = LOCK.foe.group.position;
  LOCK_CAM.hero.copy(pp); LOCK_CAM.foe.copy(q); LOCK_CAM.at.copy(cp);
  LOCK_CAM.bal = clamp(LOCK.show, -1, 1); LOCK_CAM.surge = LOCK.surge > 0;
}
/* BOTH BLADES (data/binds.js, enemies/bind.js): with two sabers on either side the blades meet at a point of their own, and the arms of
   both are laid onto it. LOCK.bind: the two holds; null: one blade on one, posed as below */
const SPOTS = bindSpots();
const bladed = () => !isGunner() || player.weapon === 'darksaber';   // (the Mando's Darksaber binds as a saber does; a gun has no place in it)
const grips = () => isGunner() ? bladed() ? 'regular' : null : saberIsDual(player) && !player.offAway ? heldGrip() + '/' + offGrip(G.stance) : saberIsStaff(player) ? 'staff' : heldGrip();
function stepBind(e, shake, lift){
  const B = LOCK.bind = bindOf(e, grips(), LOCK.kind, SPOTS);
  if (B) bindPoints(B, playerPos(), player.group.scale.x * HERO_SIZE, e.group.position, e.group.scale.x, clamp(LOCK.bal, -1, 1), DUEL.lock.press3d.slide, shake, lift);
  layBind(e, B);
  e.bindSaid = e.bind ? sayBind(LOCK.kind, grips() || 'regular', clamp(LOCK.bal, -1, 1)) : 0;   // (for the others' screens, in co-op)
}
export function startLock(e, kind){
  if (LOCK.foe || !e.dp || !e.dp.lock) return false;
  LOCK.foe = e; LOCK.bal = 0; LOCK.t = 0; LOCK.fx = 0; LOCK.buzz = 0; LOCK.kind = DUEL.lockKinds[kind] ? kind : 'mid';
  LOCK.next = rand(DUEL.lock.surge.first[0], DUEL.lock.surge.first[1]); LOCK.tell = LOCK.surge = 0; LOCK.ans = null; LOCK.wordT = 0; LOCK.show = 0; LOCK.pulse = 0;
  const K = lockKind();
  e.flourishT = 0; e.fl0 = null; e.lockA = null;
  e.state = 'lock'; e.st = 99; e.plan = null;
  player.saberLock = true; player.atkT = 0; player.swing = null; player.queuedAtk = false; player.parryT = 0;
  const pp = playerPos(), g = e.group;
  TMP.subVectors(g.position, pp); TMP.y = 0; const d = TMP.length() || 1; TMP.divideScalar(d);
  LOCK.bind = bindOf(e, grips(), LOCK.kind, SPOTS);
  const D = lockDist(e, K);
  g.position.x = pp.x + TMP.x * D; g.position.z = pp.z + TMP.z * D;   // close in, blade to blade (body to body)
  g.rotation.y = Math.atan2(-TMP.x, -TMP.z);
  player.lockFace = player.faceYaw = Math.atan2(TMP.x, TMP.z);   // squared to it for the whole bind (player/animation.js)
  stepBind(e, 0, 0);
  if (bladed()) player.deflectAnim = lockCatch(K);   // (whatever catch or swing the blade was in, the bind takes it over from here)
  const cp = lockContact();
  // the lens swings out to the side of the pair it already stands on (engine/camera.js)
  const ax = g.position.x - pp.x, az = g.position.z - pp.z, al = Math.hypot(ax, az) || 1;
  LOCK_CAM.side = ((camera.position.x - pp.x) * (-az / al) + (camera.position.z - pp.z) * (ax / al)) < 0 ? -1 : 1;
  lockCamFrame(cp); LOCK_CAM.on = true;
  clashFlash(cp, stance().blade, true);
  clashSparks(cp, 0xffe9b0, 6);
  S.clash(cp, true, e.form);
  G.hitstop = Math.max(G.hitstop, 0.12); G.shake = Math.max(G.shake, 0.6);
  G.slowmo = Math.min(G.slowmo, 0.35); G.slowmoT = Math.max(G.slowmoT, 0.25);
  if (!G.seenLock){ G.seenLock = true; showBanner('SABER LOCK', (holding() ? 'Hold LMB to drive through' : 'Press LMB as the two marks meet') + ' · E to kick out · F to Force-shove', 2.6); }
  if (K.label) floater(V3(cp.x, cp.y + 0.45, cp.z), K.label, '#ffe9a8', 'key');
  lockBar(true);
  if (G.stats) G.stats.locks = (G.stats.locks || 0) + 1;
  return true;
}
// where the blades should cross: just in front of you at the bind's height, slid toward whoever is giving ground
function lockPoint(){
  const pp = playerPos(), q = LOCK.foe ? LOCK.foe.group.position : pp, K = lockKind();
  const d = Math.hypot(q.x - pp.x, q.z - pp.z) || 1;
  const k = Math.min(DUEL.lock.reach, lockDist(LOCK.foe, K) * 0.55) / d + clamp(LOCK.bal, -1, 1) * DUEL.lock.press3d.slide;
  return V3(pp.x + (q.x - pp.x) * k, pp.y + K.y, pp.z + (q.z - pp.z) * k);
}
/* where they DO cross: the point on the foe's weapon nearest that spot. Your saber is fitted onto it every frame
   (anim/saber.js deflectPose), and the sparks, flashes and the shove's burst all come off it, so the two blades meet at
   one point for the whole bind however the struggle sways it. */
const LB = new THREE.Vector3(), LT = new THREE.Vector3();
function lockContact(){
  const B = LOCK.bind; if (B && B.foe) return SPOTS.at.clone();
  const at = weaponContact();
  if (B){   // (a staff or a pike binds as it ever did, and his two close on it where that is, the fists going along)
    TMP.subVectors(at, SPOTS.at); TMP.x *= 0.4; TMP.z *= 0.4; SPOTS.hero.add(TMP); SPOTS.heroOff.add(TMP); SPOTS.at.copy(at); SPOTS.off.copy(at);
  }
  return at;
}
function weaponContact(){
  const want = lockPoint(), e = LOCK.foe;
  if (!e || !foeBlade(e, LB, LT)) return want;
  const abx = LT.x - LB.x, aby = LT.y - LB.y, abz = LT.z - LB.z, L = abx * abx + aby * aby + abz * abz || 1;
  const k = clamp(((want.x - LB.x) * abx + (want.y - LB.y) * aby + (want.z - LB.z) * abz) / L, 0.12, 0.95);   // on the blade, off the hilt
  return want.set(LB.x + abx * k, LB.y + aby * k, LB.z + abz * k);
}
/* ITS WEAPON AT THE BIND — its blade runs on from its arm (or its staff turns about its hands), so where the arm points
   is where the blade goes. Its pose at the bind is the one that lays its blade across the spot just in front of you
   where your own blade meets it (lockPoint: bind height, DUEL.lock.reach out from you), keeps its whole length clear
   of your body (no point run through you), and leans it the kind's `aim` way (DUEL.lockKinds: in its own frame, toward
   its weapon arm, up, toward you). Found once per model, weapon and kind of bind by a sweep over the joint's two angles
   (cached), then kept on the spot every frame by a small step search, as its body sways, leans and gives ground. */
const ARM_POSE = new Map(), LA = new THREE.Vector3(), LP = new THREE.Vector3(), LON = new THREE.Vector3();
const LC = { at: new THREE.Vector3(), hero: new THREE.Vector3(), want: new THREE.Vector3(), clear: 0, staff: false };
function armCtx(e, K, staff){
  const g = e.group, pp = playerPos();
  LC.at.copy(lockPoint()); LC.hero.copy(pp); LC.staff = staff; LC.clear = K.clear ?? DUEL.lock.clear;
  const fx = pp.x - g.position.x, fz = pp.z - g.position.z, fl = Math.hypot(fx, fz) || 1;
  // its weapon side: the side of it its weapon arm's shoulder is on
  const u = g.userData, sh = (u.weaponArm || u.staff).getWorldPosition(LP);
  const sd = Math.sign((sh.x - g.position.x) * (fz / fl) - (sh.z - g.position.z) * (fx / fl)) || 1;
  LC.want.set(fz / fl * sd * K.aim[0] + fx / fl * K.aim[2], K.aim[1], -fx / fl * sd * K.aim[0] + fz / fl * K.aim[2]).normalize();
}
function armScore(e, node, a, b){
  if (LC.staff){ node.rotation.z = a; node.rotation.x = b; } else { node.rotation.x = a; node.rotation.z = b; }
  if (!foeBlade(e, LB, LT)) return -Infinity;
  const L = LA.subVectors(LT, LB).length() || 1, dir = LA.divideScalar(L);
  // across the meeting spot (on the blade, off the hilt)...
  const k = clamp(LON.subVectors(LC.at, LB).dot(dir) / L, 0.12, 0.95);
  const miss = LON.copy(LB).addScaledVector(dir, k * L).distanceTo(LC.at);
  // ...with none of it inside your body
  let near = Infinity;
  for (let i = 0; i <= 10; i++){
    LP.copy(LB).addScaledVector(dir, L * i / 10);
    if (LP.y - LC.hero.y > 0.1 && LP.y - LC.hero.y < 2) near = Math.min(near, Math.hypot(LP.x - LC.hero.x, LP.z - LC.hero.z));
  }
  return 0.6 * dir.dot(LC.want) - 3 * miss - 4 * Math.max(0, LC.clear - near);
}
function lockArm(e, K){
  const u = e.group.userData, staff = !!u.staff, node = staff ? u.staff : u.weaponArm;
  if (!node || !K.aim) return staff ? K.staff : K.arm;
  const r0x = node.rotation.x, r0z = node.rotation.z;
  armCtx(e, K, staff);
  if (!e.lockA){
    const key = (e.type || '') + ':' + (staff ? 'staff' : e.t.weapon || 'maul') + ':' + LOCK.kind + ':' + gripKey(e);   // (a reverse grip binds its own way)
    if (!ARM_POSE.has(key)){
      let best = -Infinity, pose = staff ? K.staff : K.arm;
      for (let a = -3.2; a <= 1.6; a += 0.08) for (let b = -1.6; b <= 1.6; b += 0.08){
        const sc = armScore(e, node, a, b);
        if (sc > best){ best = sc; pose = [a, b]; }
      }
      ARM_POSE.set(key, pose);
    }
    e.lockA = ARM_POSE.get(key).slice();
  }
  // keep it on the spot: a step each way on each angle, take the best (a few evaluations a frame)
  const A = e.lockA, st = 0.03;
  let best = armScore(e, node, A[0], A[1]), ba = A[0], bb = A[1];
  for (const [da, db] of [[st, 0], [-st, 0], [0, st], [0, -st]]){
    const sc = armScore(e, node, A[0] + da, A[1] + db);
    if (sc > best){ best = sc; ba = A[0] + da; bb = A[1] + db; }
  }
  A[0] = ba; A[1] = bb;
  node.rotation.x = r0x; node.rotation.z = r0z;
  return A;
}
// your blade's part in the bind: the kind's own cover (DUEL.lockKinds cover), held on the contact, no flick
const lockCatch = K => bindCatch({ t: 0, dur: 99, pose: null, lock: true, fixed: K.cover || 'midR', contact: lockContact() });
// ...and his half of a bind with two blades in it
function bindCatch(d){ const B = LOCK.bind; d.bind = B && B.hero; d.spots = SPOTS; return d; }
export function updateSaberLock(dt){
  const e = LOCK.foe;
  if (!e) return;
  if (e.dead || e.state !== 'lock' || G.mode !== 'play'){ endLock(); return; }
  if (player.dashT > 0 || player.flinchT > 0.3){ splitLock(); return; }   // dashed (or knocked) out of it
  LOCK.t += dt;
  const K = lockKind(), L = DUEL.lock, Sg = L.surge, P3 = L.press3d;
  // THE SURGE — it gathers itself (it rears back, its body flares, the bar's marks close in: the tell), then drives. Met on
  // the beat, the wave turns back on it (lockPress); let through, the bind slides your way
  if (LOCK.wordT > 0) LOCK.wordT -= dt;
  const late = Sg.late * wideOf(), hold = holding() && lmb;
  if (LOCK.surge > 0){
    LOCK.surge -= dt;
    if (!LOCK.ans && Sg.dur - LOCK.surge > late) lockSlide('late', e, K);
    if (LOCK.surge <= 0) LOCK.next = rand(Sg.every[0], Sg.every[1]);
  } else if (LOCK.tell > 0){
    if ((LOCK.tell -= dt) <= 0){
      LOCK.surge = Sg.dur; LOCK.tell = 0;
      if (LOCK.ans === 'early') lockSlide('early', e, K);
      else if (holding()) lockSlide(hold ? 'held' : 'late', e, K);
      S.lockArc(lockContact(), true);   // the grind of it bearing down: a heavy arc spits out of the bind
      G.shake = Math.max(G.shake, 0.4);
    }
  } else if ((LOCK.next -= dt) <= 0 && L.time - LOCK.t > Sg.tell + late){   // (never a wave the bind is too short to answer)
    LOCK.tell = Sg.tell; LOCK.ans = null; LOCK.wordT = 0;
    event('bear', lockContact(), { secs: Sg.tell });   // the rising whine, topping out as it drives
  }
  if (hold){   // HOLD: a steady drive for as long as the button and your breath last
    const dry = player.stam < 1;
    LOCK.bal += L.hold.rate * lockForm() * dt * (dry ? 0.3 : 1);
    player.stam = Math.max(0, player.stam - L.hold.stam * dt); player.stamDelay = stamDelay();
  }
  if (lockEl){ lockEl.classList.toggle('tell', LOCK.tell > 0); lockEl.classList.toggle('surge', LOCK.surge > 0 && LOCK.ans !== 'good' && LOCK.ans !== 'perfect'); }
  const surging = LOCK.surge > 0, gather = LOCK.tell > 0 ? 1 - LOCK.tell / Sg.tell : 0;
  LOCK.bal -= Sg.creep * lockWeight(e, K) * dt;
  const g = e.group, pp = playerPos(), u = g.userData;
  // face to face, weapon on the bind's line; whoever is winning leans in, the loser bends back (body to body: chest to chest)
  const ax = g.position.x - pp.x, az = g.position.z - pp.z, ad = Math.hypot(ax, az) || 1;
  g.rotation.y = Math.atan2(-ax, -az);
  player.lockFace = Math.atan2(ax, az);
  const b = clamp(LOCK.bal, -1, 1);
  const want = lockDist(e, K) + b * P3.give;   // driven back as you win, crowding you as it does
  g.position.x = pp.x + ax / ad * dampToward(ad, want, dt, 6); g.position.z = pp.z + az / ad * dampToward(ad, want, dt, 6);
  g.rotation.x = dampToward(g.rotation.x, (LOCK.bind && LOCK.bind.foe ? 0.07 : LOCK.kind === 'body' ? 0.24 : 0.14) - b * P3.lean + (surging ? 0.12 : 0) - gather * 0.16, dt, surging ? 18 : 10);   // (it rears back to gather, then throws its weight in)
  const tr = Math.sin(G.gt * 31) * (0.04 + (surging ? 0.05 : 0));   // the blades tremble against each other, worse in a surge
  if (player.lockPush > 0) player.lockPush -= dt;
  const jolt = Math.max(0, player.lockPush || 0) * 1.2;   // each press of yours heaves its blade up a touch (yours rides with it)
  stepBind(e, Math.sin(G.gt * 31) * (BIND_MOVE.shake + (surging ? BIND_MOVE.surge : 0)), jolt * BIND_MOVE.jolt);
  const A = e.bind ? K.arm : lockArm(e, K);
  if (u.staff){ u.staff.rotation.z = dampToward(u.staff.rotation.z, A[0] + tr - b * P3.arm - jolt, dt, 14); u.staff.rotation.x = dampToward(u.staff.rotation.x, A[1], dt, 14); }
  if (u.staff && u.weaponArm){ u.weaponArm.rotation.x = dampToward(u.weaponArm.rotation.x, K.arm[0] + tr - b * P3.arm, dt, 14); u.weaponArm.rotation.z = dampToward(u.weaponArm.rotation.z, K.arm[1], dt, 14); }
  else if (u.weaponArm){ u.weaponArm.rotation.x = dampToward(u.weaponArm.rotation.x, A[0] + tr - b * P3.arm - jolt, dt, 14); u.weaponArm.rotation.z = dampToward(u.weaponArm.rotation.z, A[1], dt, 14); }
  const flare = LOCK.tell > 0 ? 0.6 + Math.sin(G.gt * 40) * 0.4 : 0;
  g.userData.bodyMat.emissive.setHex(flare ? 0xffd0a0 : 0xff3a1a); g.userData.bodyMat.emissiveIntensity = 0.3 + Math.max(0, -b) * 0.8 + flare + (surging ? 0.5 : 0);
  // your blade braced against it: the bind's cover, fitted every frame onto the point where its blade is (anim/saber.js),
  // so it rides the struggle (driven down as you lose, up over it as you win) without ever coming off the contact
  const cp = lockContact();
  if (bladed()){
    if (!player.deflectAnim || !player.deflectAnim.lock) player.deflectAnim = lockCatch(K);   // (a bolt's catch took the blade: back on the bind)
    player.deflectAnim.contact = cp; bindCatch(player.deflectAnim);
  }
  // the bind sizzles: sparks spit from the contact, a crackling buzz, the lens trembles (all of it harder in a surge)
  if ((LOCK.fx -= dt) <= 0){ LOCK.fx = surging ? 0.025 : 0.05; if (!woodOn()) sparks(cp, Math.random() < 0.5 ? 0xffe9b0 : stance().blade, surging ? 3 : 2, surging ? 8 : 6, { life: 0.16, size: 0.34 }); }
  // the grind itself is a held loop (audio/director.js) fed from here: how hard it's bearing down, where the blades meet
  const BL = BLADE_AUDIO.lock || (BLADE_AUDIO.lock = { pos: V3(0, 0, 0) });
  BL.pos.copy(cp); BL.surge = surging; BL.tell = LOCK.tell > 0; BL.bal = clamp(LOCK.bal, -1, 1); BL.at = G.gt;
  if ((LOCK.buzz -= dt) <= 0){ LOCK.buzz = rand(0.06, 0.2) * (surging ? 0.5 : 1); S.lockArc(cp, false); }   // random arcs and pops spit out of it
  G.shake = Math.max(G.shake, 0.1 + Math.abs(LOCK.bal) * 0.15 + (surging ? 0.15 : 0));
  // the bar's marker glides after the balance (fast enough that every press still reads), each press kicks it
  LOCK.show += (LOCK.bal - LOCK.show) * Math.min(1, dt * 22);
  LOCK.pulse = Math.max(0, LOCK.pulse - dt * 7);
  drawLockBar();
  lockCamFrame(cp);
  // the view behind it turns to square up with the foe, so the lens comes back out of the side shot behind you, facing it
  G.yaw = dampAngle(G.yaw, player.lockFace, 6, dt);
  if (LOCK.bal >= 1) winLock(K.win, undefined, false, true);
  else if (LOCK.bal <= -1) loseLock();
  else if (LOCK.t > L.time){   // out of time: whoever is ahead takes it; dead even, the blades spring apart
    if (LOCK.bal > L.decide) winLock(K.win, undefined, false, true);
    else if (LOCK.bal < -L.decide) loseLock();
    else splitLock();
  }
}
/* ---- answering a wave ---- */
let lmb = false;   // LMB (or the pad's trigger) is down: what the HOLD setting reads, even if it was down before the blades bound
document.addEventListener('mousedown', (ev) => { if (ev.button === 0) lmb = true; }, true);
document.addEventListener('mouseup', (ev) => { if (ev.button === 0) lmb = false; }, true);
window.addEventListener('blur', () => { lmb = false; });
const holding = () => G.lockMode === 'hold';
const wideOf = () => DUEL.lock.surge.wide[G.diff] || 1;
const lockWeight = (e, K) => clamp(e.dp.push / DUEL.lock.surge.norm, 0.6, 1.5) * K.push * diffMul();
const lockForm = () => isGunner() ? 1.1 : G.stance === 'djemso' ? DUEL.lock.heavyPress : G.stance === 'ataru' ? DUEL.lock.fastPress : 1;
function lockSay(ans, word){ LOCK.ans = ans; LOCK.word = word; LOCK.wordT = 0.6; }
// a wave that got through (all of it, or the share left by a press made too soon or a held brace)
function lockSlide(how, e, K){
  const L = DUEL.lock, Sg = L.surge;
  LOCK.bal -= Sg.slide * lockWeight(e, K) * (how === 'early' ? Sg.soon : how === 'held' ? L.hold.brace : 1);
  if (how === 'late') lockSay('late', 'DRIVEN BACK'); else LOCK.ans = how;
  G.shake = Math.max(G.shake, how === 'held' ? 0.25 : 0.5);
}
// LMB in a lock: one press answers each wave. On the beat it turns the wave back; while the foe is still gathering it is
// too soon; between waves it does nothing
export function lockPress(){
  if (!LOCK.foe || holding() || LOCK.ans) return;
  const L = DUEL.lock, Sg = L.surge, off = LOCK.tell > 0 ? -LOCK.tell : LOCK.surge > 0 ? Sg.dur - LOCK.surge : null;   // s from the beat
  player.lockPush = 0.12;   // each shove jolts your blade up into its (updateSaberLock)
  if (off == null){ LOCK.pulse = 0.4; return; }
  const dry = player.stam < L.stam, exact = Math.abs(off) <= Sg.exact * wideOf();
  if (!exact){ player.stam = Math.max(0, player.stam - L.stam); player.stamDelay = stamDelay(); }
  if (off < -Sg.early * wideOf()){ lockSay('early', 'TOO SOON'); LOCK.pulse = 0.4; sfx(160, 0.08, 'square', 0.03, 110); return; }
  LOCK.bal += (exact ? L.perfect : L.good) * lockForm() * (dry && !exact ? 0.5 : 1);
  lockSay(exact ? 'perfect' : 'good', exact ? 'PERFECT' : 'MET IT');
  LOCK.pulse = 1;   // ...and kicks the bar's marker
  const cp = lockContact();
  G.shake = Math.max(G.shake, 0.32); G.hitstop = Math.max(G.hitstop, exact ? 0.07 : 0.04);
  clashFlash(cp, stance().blade, exact); if (!woodOn()) sparks(cp, 0xffffff, exact ? 8 : 4, 10, { life: 0.2, size: 0.42 });
  S.clash(cp, exact, LOCK.foe.form);
}
// E in a lock: a boot to the gut ends it — if you have the stamina
export function lockKick(){
  if (!LOCK.foe) return;
  if (player.stam < DUEL.lock.kickStam){ floater(playerPos(), 'WINDED', '#ffaa66'); return; }
  player.stam -= DUEL.lock.kickStam; player.stamDelay = stamDelay();
  if (!isGunner()){ player.kickT = player.kickMax = 0.4; player.kickKind = 'front'; player.kickSide = 1; player.kickReply = false; player.spinLanded = true; }   // visual only: winLock owns this contact
  else { player.meleeT = player.meleeMax = 0.4; player.meleeKind = 'knee'; }
  // under the bar that floors a foe: it reels a step or two, and the Force shove is the one that throws. (A foe the host owns
  // takes it there as an ordinary kick, which steps it back: enemies/damage.js)
  winLock('KICKED LOOSE', LOCK.foe.net ? CFG.player.kickStagger.knock : 10, false, false, true);
}
// F in a lock: a Force shove at point-blank range
export function lockPush(){
  if (!LOCK.foe || isGunner()) return false;
  const pushCost = DUEL.lock.pushCost * forceCostMul('push');   // a Force push's cost, falling with the Force Level as a push's does
  if (player.force < pushCost) return false;
  player.force -= pushCost;
  player.castT = player.castMax = 0.3; player.castKind = 'push';
  S.push();
  // thrown exactly as hard as a Force push at this range throws it (player/jedi/force.js pushKnock): same knock, same
  // ranks, no extra stumble or bind bonus on top, so the shove out of a lock carries it no further than a push would
  const g = LOCK.foe.group, pp = playerPos();
  winLock('FORCE SHOVE', gapKnock(LOCK.foe, pushKnock(Math.hypot(g.position.x - pp.x, g.position.z - pp.z))), true);
  return true;
}
// A real win (the timing/hold contest, including winning on time) opens
// even a fresh skilled blade. Paid kick/push exits keep their old balance.
// Guest puppets remain on their existing network path until peer verification.
const lockBreakable = e => !!(e && !e.net && e.dp?.lock && !e.dead && !e.converted && !e.hyper && !e.t?.beast);
function breakWonLock(e, K, ax, az){
  if (!lockBreakable(e) || !addPosture(e, e.dp.posture, ax, az)) return false;
  if (K.side && !e.t.heavy) e.buckle = 0.4;
  e.st += 0.4 + (K.open || 0);
  return true;
}
function winLock(label, knock, exact, earned = false, kick = false){
  const e = LOCK.foe, pp = playerPos(), g = e.group, K = lockKind();
  const dx = g.position.x - pp.x, dz = g.position.z - pp.z, dl = Math.hypot(dx, dz) || 1;
  const cp = lockContact();   // (taken before the bind is let go: the burst comes off the blades, not your feet)
  endLock();
  if (e.net && hooks.guard) hooks.guard(e, 'lockwin', 0, '');   // co-op guest: the host's foe loses its wind (net/foefire.js)
  e.state = 'recover';
  // a low bind won throws it aside, off its feet's line, with its knees giving; the others drive it straight back
  const sd = K.side ? (Math.random() < 0.5 ? 1 : -1) : 0;
  const sx = dx / dl - dz / dl * sd * 0.9, sz = dz / dl + dx / dl * sd * 0.9, sl = Math.hypot(sx, sz) || 1;
  drainBreath(e, DUEL.breath.lock);   // a bind lost takes the wind out of it
  // A SKILLED BLADE (data/duel.js PERFECT): the bind it loses strains its guard hard, and only breaks one already worn
  // down. Otherwise it is shoved off and back on guard: the duel goes on
  const legacyHeld = skilled(e) && !e.net && !e.winded && e.posture + e.dp.posture * PERFECT.lock < e.dp.posture;
  const broke = earned && breakWonLock(e, K, sx / sl, sz / sl);
  const held = !broke && skilled(e) && !e.net && !e.winded && !addPosture(e, e.dp.posture * PERFECT.lock, sx / sl, sz / sl);
  if (held){
    e.st = PERFECT.reset; e.openUntil = 0;
    flinchEnemy(e, V3(sx / sl, 0, sz / sl), 1.4);
    floater(V3(g.position.x, g.position.y + 1.7, g.position.z), label, '#ffe27a', 'key');
  } else if (!broke) {
    if (e.state !== 'stagger') staggerEnemy(e, sx / sl, sz / sl, label);
    if (exact) e.stumble = 0;   // (the stagger's own stumble back would carry it past where the push leaves it)
    if (K.side && !e.t.heavy) e.buckle = 0.4;
    e.st += 0.4 + (K.open || 0); e.posture = 0;
    tutEvent('guardBreak', e);   // winning the bind breaks its guard too
  }
  if (!exact && !kick) knock = Math.max(knock || 0, K.knock || 0);
  // The body-bind shove already had 8 damage. If this guard previously
  // would have held, offset the standard stagger x1.5 so a win gives
  // an opening, not extra free shove damage.
  if (knock) damageEnemy(e, broke && legacyHeld ? 8 / 1.5 : 8, V3(dx / dl, 0, dz / dl), knock, false, false, exact ? { slide: true } : kick ? DROPS : undefined);   // (a Force shove too light to floor it still skids it back, as a push's does)
  player.riposteT = CFG.player.riposteTime + 0.3; player.ripLine = null;
  clashFlash(cp, 0xffd24a, true);
  clashSparks(cp, 0xffe27a, 6, { dir: V3(dx / dl, 0.2, dz / dl), cone: 0.8 });
  screenFlash('radial-gradient(ellipse at center, rgba(255,240,180,.22), transparent 45%)', 0.5, 0.2);
  G.hitstop = Math.max(G.hitstop, 0.16); G.slowmo = Math.min(G.slowmo, 0.3); G.slowmoT = Math.max(G.slowmoT, 0.3);
  S.parry(cp, e.form);
  if (G.stats) G.stats.locksWon = (G.stats.locksWon || 0) + 1;
}
function loseLock(){
  const e = LOCK.foe, g = e.group, K = lockKind();
  endLock();
  if (e.net && hooks.guard) hooks.guard(e, 'lockloss', 0, '');   // co-op guest: the host's foe answers
  e.state = 'recover'; e.st = 0.6;   // its blade got through: that one blow is the cost (no second hit queued straight after it)
  player.parryT = 0;
  hurtPlayer(DUEL.lock.loseDmg * enemyDmgScale(), g.position, false, true, false, { unblockable: true, noClash: true });
  player.flinchT = player.flinchMax = CFG.player.flinch.heavy; player.flinchHeavy = true;
  floater(playerPos(), K.lose, '#ff6a3a', 'decisive');
}
function splitLock(){
  const e = LOCK.foe, pp = playerPos(), g = e.group;
  const dx = g.position.x - pp.x, dz = g.position.z - pp.z, dl = Math.hypot(dx, dz) || 1;
  const cp = lockContact();
  endLock();
  e.state = 'recover'; e.st = 0.5;
  flinchEnemy(e, V3(dx / dl, 0, dz / dl), 1.2);
  player.vel.x -= dx / dl * 6; player.vel.z -= dz / dl * 6;
  S.clash(cp, false, e.form);
}
// somebody at your side cuts into it while it's bound (allies/padawan-duel.js): the bind tips your way
export function lockHelp(e, amt){ if (LOCK.foe === e){ LOCK.bal = Math.min(0.95, LOCK.bal + amt); LOCK.pulse = 0.4; } }
export function endLock(){
  const e = LOCK.foe;
  if (e && BLADE_AUDIO.lock){ S.lockSnap(BLADE_AUDIO.lock.pos); }   // "...SZS-SNAP!": the bind tearing apart
  BLADE_AUDIO.lock = null;
  LOCK.foe = null; LOCK.bind = null; if (e){ e.bindSaid = 0; if (e.bind){ e.bind = null; e.boundAt = G.gt; } }
  player.saberLock = false; player.lockFace = null;
  player.deflectAnim = null;
  if (e) player.lockGrace = G.gt + DUEL.lock.grace;   // the tail of the mash doesn't fire a stray cut (engine/input.js)
  LOCK_CAM.on = false;
  lockBar(false);
  if (e && e.state === 'lock' && !e.dead){ e.state = 'recover'; e.st = 0.4; }
  if (e) e.flourishNext = G.gt + DUEL.flourish.after + 0.6;   // the bind broken, it resets its stance with a twirl
}

/* ---------------- online co-op: the host's duellists on the guest's screen ----------------
   The host runs every duellist (net/foes.js), so its guard, posture and breath live there. Each snapshot carries a
   foe's guard as `duelRec`; the guest keeps it on the puppet (e.ng) to draw the crescent and the posture bar, and to
   meet its own cuts with the same rules a solo fight has (the sealed arc, the off-line odds). A cut the guest's screen
   turns is sent back (hooks.guard), and the host puts the posture and breath it costs on the real foe. */
const NG = { line: 0, up: 1, posture: 2, breath: 3, read: 4, block: 5, brace: 6, winded: 7,
  lock: 8, push: 9, deflect: 10, dodge: 11, parry: 12, flip: 13, side: 14, max: 15, elite: 16, strike: 17, shield: 18, dig: 19,
  eta: 20, seat: 21, part: 22, plan: 23, solo: 24, miss: 25, turn: 26, cut: 28, heavy: 29 };   // (17: the line its wind-up comes in on, for this player's guard: player/jedi/guardline.js)
const STRIKE_LINES = ['L', 'R', 'H', 'Lo', 'T'];   // (8 on: its profile, for the puppet's e.dp)
const CUT_IDS = Object.keys(FOE_CUTS);
// the cut a duellist is winding up or making (a name in FOE_CUTS), on the host's screen or a guest's; null: none, or an older host didn't say
export const strikeCut = e => (e.net ? (e.ng && CUT_IDS[e.ng[NG.cut] - 1]) || null : (e.plan && e.plan.cut) || null);
const netTier = e => (e.ng && e.ng[NG.heavy]) || 0;   // (29: how heavy the blow it is making is; an older host doesn't say)
const line0 = e => LINES[e.ng ? e.ng[NG.line] : 2] || 'H';
// host: a duellist's guard as the snapshot sends it, or 0
export function duelRec(e){
  const p = e.dp;
  if (!p) return 0;
  const up = !p.brace && !p.open && GUARDING[e.state] && !e.converted && !e.disarm && !(e.stunT > 0) && !(e.dodgeT > 0) && !(G.gt < (e.openUntil || 0)) && !e.winded;
  return [Math.max(0, LINES.indexOf(e.guard)), up ? 1 : 0, Math.round(clamp(e.posture / p.posture, 0, 1) * 100),
    e.breath != null ? Math.round(clamp(e.breath / e.breathMax, 0, 1) * 100) : -1, e.lineStreak >= DUEL.adaptAfter ? 1 : 0,
    Math.round((p.block || 0) * 100), p.brace ? 1 : 0, e.winded ? 1 : 0,
    p.lock ? 1 : 0, Math.round((p.push || 0) * 100), Math.round((p.deflect || 0) * 100), Math.round((p.dodge || 0) * 100),
    Math.round((p.parry || 0) * 100), Math.round((p.flip || 0) * 100), Math.round((p.side || 0) * 100), p.posture || 0, p.elite ? 1 : 0,
    (e.state === 'windup' || e.state === 'strike') && e.plan ? STRIKE_LINES.indexOf(e.plan.side) : -1,
    e.t.shield && !e.shieldBroken ? (G.gt - (e.shieldAt ?? -9) < 0.25 ? 2 : 1) : 0, e.digT > 0 ? 1 : 0,
    // (20: ms until its strike lands · 21: the seat of the hero it is for · 22, 23: a named duel's part and plan · 24: met one on one · 25: ms it is still open for having missed, below 0 if that cut is worth less)
    e.plan && (e.state === 'windup' || e.state === 'strike') ? Math.round(strikeEta(e) * 1000) : -1, (e.hero && e.hero.slot) || 0,
    e.part || 0, e.partPlan ?? -1, solo(e) ? 1 : 0, Math.max(0, Math.round(((e.wideUntil && e.missUntil || 0) - G.gt) * 1000)) * (e.wideLess ? -1 : 1), justTurned(e) ? 1 : 0, e.state === 'stagger' ? Math.round((e.guardReel || 0) * 1000) : 0,
    (e.state === 'windup' || e.state === 'strike') && e.plan ? CUT_IDS.indexOf(e.plan.cut) + 1 : 0,
    e.state === 'windup' || e.state === 'strike' ? blowTier(e) : 0];   // (28: which cut it is, 1 on, for the direction their block takes: player/jedi/blockdir.js)
     // (27: visual guard-break reel, ms; 26: of two on one hero, its turn has just come)
}
// s until a duellist's strike lands: the rest of the wind-up, then the strike up to the blow (enemies/ai.js)
export function strikeEta(e){
  if (e.net){ const n = e.ng; return n && n[NG.eta] >= 0 ? Math.max(0, n[NG.eta] / 1000 - (G.gt - (e.ngAt ?? G.gt))) : null; }
  const p = e.plan || {}, sw = (e.t.swing || 0.16) * (p.swingMul || 1), hit = sw * (p.hitK || 0.5);   // (no plan: a plain blow at a squadmate, enemies/ai.js)
  return e.state === 'strike' ? (e.struck ? 0 : Math.max(0, hit - ((e.swDur || sw) - Math.max(e.st, 0)))) : Math.max(e.st, 0) + hit;
}
// guest: the seat of the hero a host's duellist is striking at (an older host sends none: null)
export const netStrikeSeat = e => (e.ng ? e.ng[NG.seat] ?? null : null);
// a named duel's part (1 … 3, 0: it has none) and the plan its second part goes by (-1: it changed form)
export const partOf = e => (e.net ? { n: (e.ng && e.ng[NG.part]) || 0, plan: e.ng ? e.ng[NG.plan] ?? -1 : -1 } : { n: e.part || 0, plan: e.partPlan ?? -1 });
// guest: the line a host's duellist is winding up on (null: not striking), from the snapshot
export const netStrikeLine = e => (e.ng && e.ng[NG.strike] >= 0 ? STRIKE_LINES[e.ng[NG.strike]] : null);
/* THE DUEL PLATE (ui/duel-plate.js): a named duellist that holds a guard gets one, and what it shows, on the host's screen
   or a guest's: strain and breath 0 … 1 (breath null: it has none), winded, open (its guard is broken: hit it) */
export const plateFoe = e => skilled(e) && named(e) && !e.warbringer;
export function duelMeters(e){
  const n = e.net ? e.ng : null, open = e.state === 'stagger' || (!e.net && G.gt < (e.openUntil || 0));
  if (e.net) return { strain: n ? n[NG.posture] / 100 : 0, breath: n && n[NG.breath] >= 0 ? n[NG.breath] / 100 : null, winded: !!(n && n[NG.winded]), open, tired: tiredOf(e) };
  return { strain: strainOf(e), breath: e.breath != null ? clamp(e.breath / e.breathMax, 0, 1) : null, winded: !!e.winded, open, tired: tiredOf(e) };
}
// guest: the puppet's own copy of the profile, from the snapshot (what its bolt deflection, the saber lock and the
// Makashi bonus read), rebuilt only when it changes
export function netProfile(e){
  const n = e.ng;
  if (n && n[NG.dig]) e.digT = Math.max(e.digT || 0, 0.2);   // (bracing against a shove: enemies/brace.js)
  const ms = n && n[NG.miss] || 0;   // (it has just swung and missed: open on this screen too, once: missedYou; below 0 it is one worth less)
  if (ms && !e.msSeen){ const p = e.group.position; e.wideUntil = G.gt + Math.abs(ms) / 1000; e.wideLess = ms < 0; floater(V3(p.x, p.y + 1.4, p.z), 'OPENING', '#ffd24a'); }
  e.msSeen = !!ms;
  if (n && n[NG.shield] === 2) e.shieldAt = G.gt;   // (just struck)
  const up = !!(n && n[NG.shield]);
  if (e.shieldUp && !up && n) dropShield(e, true);   // (it has come apart on the host's screen: here too)
  e.shieldUp = up;   // (a sentinel's shield: enemies/holdfast.js)
  if (!n || n.length <= NG.elite){ e.dp = null; e.dpKey = ''; return; }
  const key = n.slice(NG.block, NG.elite + 1).join();
  if (key === e.dpKey) return;
  e.dpKey = key;
  e.dp = { open: e.arm === 'sword', block: n[NG.block] / 100, brace: !!n[NG.brace], lock: !!n[NG.lock], push: n[NG.push] / 100, deflect: n[NG.deflect] / 100,
    dodge: n[NG.dodge] / 100, parry: n[NG.parry] / 100, flip: n[NG.flip] / 100, side: n[NG.side] / 100, posture: n[NG.max], elite: !!n[NG.elite] };
}
// guest: does the host's duellist turn this blow? Same rules as duelDefend, read off the snapshot
function netDefend(e, line, kind, heavy, at, unmet){
  const n = e.ng;
  if (!n || e.dead) return null;
  const g = e.group, pp = playerPos();
  const dx = pp.x - g.position.x, dz = pp.z - g.position.z, dl = Math.hypot(dx, dz) || 1;
  const R = DUEL.rhythm;   // your rhythm at it, kept here: a mash builds a streak it can read
  e.rhyN = G.gt - (e.rhyAt ?? -9) < R.gap ? (e.rhyN || 0) + 1 : 1; e.rhyAt = G.gt;
  if ((Math.sin(g.rotation.y) * dx + Math.cos(g.rotation.y) * dz) / dl < (skilled(e) ? PERFECT.flank : 0.35)) return null;   // the flank or the back always lands
  if (!n[NG.brace] && openWide(e)) return null;       // knocked wide by a run of different cuts (pressGuard)
  if (!n[NG.brace] && fooledBy(e, line)) return null;   // it bit on your feint (baitGuards): the real cut gets through
  const P = DUEL.posture;
  const M = matchup(e);   // the form counter (enemies/foeform.js), from the puppet's form
  const mul = (n[NG.brace] ? (!isGunner() ? formPostureMul() : heavy ? P.heavyMul : 1) : strainMul(e, heavy)) * weighed(kind);
  if (n[NG.brace]){ if (hooks.guard) hooks.guard(e, kind, mul, line); return null; }   // the Warbringer braces: the strain builds on the host
  // A SKILLED BLADE (data/duel.js PERFECT), as duelDefend judges it on the host: a cut into its attack is beaten aside,
  // and a cut its guard was not on is turned late (the host puts the heavier strain on the real foe)
  const sk = skilled(e);
  const late = (k) => {
    if (isCut(kind) && !aimed()) k = 1;
    const pressed = isCut(kind) && pressGuard(e, line, arrival(player.swing), true);
    if (hooks.guard) hooks.guard(e, kind, mul * k * (kind === 'cut' || kind === 'finisher' ? freshMul(e) : 1), line);
    e.arcFlash = 0.6;
    const cp = at || V3(g.position.x + dx / dl * 0.7, g.position.y + 1.5, g.position.z + dz / dl * 0.7);
    clashFlash(cp, isGunner() ? 0xffd28a : stance().blade, true); clashSparks(cp, 0xffe9b0, 6); S.clash(cp, true, e.form, strainRing(e));
    G.hitstop = Math.max(G.hitstop, DUEL.clash.hitstopLate); G.shake = Math.max(G.shake, 0.28);
    if (pressed) return throwWide(e, cp);
    rockedBy(e, kind);
    return 'block';
  };
  if (sk && unmet && !n[NG.winded] && (GUARDING[e.state] || e.state === 'windup' || e.state === 'strike') || sk && e.state === 'cast'){ if (cutsOff(e)) breakHeavy(e, at, dx / dl, dz / dl); return slipIn(e, line, true); }
  if (unmet) return null;
  if (sk && (e.state === 'windup' || e.state === 'strike')) return cutsOff(e) ? (breakHeavy(e, at, dx / dl, dz / dl), 'block') : beatAside(e, at, dx / dl, dz / dl, kind, heavy);
  if (sk && !n[NG.winded] && GUARDING[e.state] && (kind === 'riposte' || !n[NG.up]) && tooSlow(e, line, 'open')) return slipIn(e, line);
  if (!n[NG.up]) return sk && GUARDING[e.state] && !n[NG.winded] && n[NG.posture] < 100 ? late(PERFECT.open) : null;
  if (sk && kind === 'riposte') return late(PERFECT.riposte);
  const p = e.dp || {}, m = diffMul() * (p.elite ? eliteRamp() : 1), fresh = !n[NG.winded];
  const dec = sk && isCut(kind) ? judge(e, line, kind, e.rhyN) : undefined;   // (undefined: by the odds, below)
  // a light blow seen coming: the agile ones slip it (the host moves the foe: the next snapshot shows the step or the flip)
  if (dec !== undefined ? dec === 'dodge' : p.dodge && (kind === 'cut' || kind === 'punch') && fresh && Math.random() < p.dodge * m * left(e, 'dodge')){
    if (hooks.guard) hooks.guard(e, 'dodge', 0, line);
    floater(V3(g.position.x, g.position.y + 1.2, g.position.z), p.flip ? 'FLIPPED CLEAR' : 'SLIPPED', '#c8d4e0');
    S.dash();
    return 'dodge';
  }
  // a mash is read and thrown off, whatever line it comes in on
  if (dec !== undefined ? dec === 'parry' : p.parry && e.rhyN > R.after && kind !== 'finisher' && fresh && Math.random() < p.parry * m * M.parry * left(e, 'parry')){
    if (hooks.guard) hooks.guard(e, 'parry', 0, line);
    e.rhyN = 0; e.prFresh = false; heroGives('mashed', dx, dz);
    punishMash(at || V3(g.position.x + dx / dl * 0.7, g.position.y + 1.5, g.position.z + dz / dl * 0.7), e.form);
    floater(V3(g.position.x, g.position.y + 1.3, g.position.z), 'PARRIED', '#ff8a5a');
    return 'block';
  }
  const ang = kind === 'cut' || kind === 'finisher' ? arrival(player.swing) : null;
  const guard = LINES[n[NG.line]] || 'H';
  let cover = line === guard ? 1 : 0;
  if (ang != null){ const A = DUEL.arc, d = angDist(ang, GUARD_ANG[guard] ?? 90); cover = 1 - THREE.MathUtils.smoothstep(d, A.cover, A.cover + A.feather); }
  const onLine = cover > 0.5;   // the SEALED ARC: inside the crescent it is always turned
  if (dec !== undefined ? dec === 'late' : tooSlow(e, line, onLine ? 'on' : 'off')) return slipIn(e, line);   // tired (as decide)
  let chance = n[NG.block] / 100 * (DUEL.offLine + (1 - DUEL.offLine) * cover) * m * M.block;
  if (kind === 'finisher') chance *= 0.75;
  if (!isGunner()) chance *= stance().duelBlockMul || 1;
  if (dec !== undefined ? dec !== 'block' : onLine ? !(Math.random() < sealOf(e)) : !(Math.random() < Math.min(0.95, chance))) return sk ? late(PERFECT.beaten) : null;
  const pressed = (ang != null || dec !== undefined) && pressGuard(e, line, ang, false);
  if (hooks.guard) hooks.guard(e, kind, mul * (sk && isCut(kind) ? freshMul(e) : 1), line);
  e.arcFlash = 0.6;
  const cp = at || V3(g.position.x + dx / dl * 0.7, g.position.y + 1.5, g.position.z + dz / dl * 0.7);
  clashFlash(cp, isGunner() ? 0xffd28a : stance().blade, false);
  clashSparks(cp, 0xffe9b0, 4);
  S.clash(cp, false, e.form, strainRing(e));
  G.hitstop = Math.max(G.hitstop, DUEL.clash.hitstop); G.shake = Math.max(G.shake, 0.2);
  if (pressed) return throwWide(e, cp);
  if (rockedBy(e, kind)) return 'block';
  callout(V3(g.position.x, g.position.y + 2.2, g.position.z), n[NG.read] ? 'READ YOU' : 'BLOCKED', n[NG.read] ? '#ffb35a' : '#c8d4e0');
  return 'block';
}
// host: the guest's blow met this duellist's guard (kind 'impact': a kick, a shove or a fall into it, amt its posture;
// 'dodge' / 'parry': the guest's screen saw it slip or throw off the blow; 'lockwin' / 'lockloss': a saber lock with the
// guest ended). (ax, az): away from the guest's hero
export function netGuardHit(e, kind, amt, line, ax, az){
  const p = e.dp;
  if (!p || e.dead) return;
  const P = DUEL.posture;
  if (kind === 'rock'){ rocked(e, Math.min(0.8, amt)); return; }   // jarred by the guest's heavy cut or kick (data/heavy-stagger.js)
  if (kind === 'cutoff'){ if (blowTier(e)) heavyOff(e); return; }   // ...and its own heavy broken off by one of theirs
  if (kind === 'impact'){ if (GUARDING[e.state]) addPosture(e, amt, ax, az); return; }
  if (kind === 'dodge'){
    if (!spend(e, DUEL.breath.dodge)) return;
    e.dodgeT = p.flip ? DUEL.flipTime : 0.3; e.dodgeX = ax; e.dodgeZ = az;
    e.dodgeSide = !p.flip && Math.random() < (p.side || 0) ? (Math.random() < 0.5 ? 1 : -1) : 0;
    if (e.dodgeSide){ const sx = az * e.dodgeSide + ax * 0.35, sz = -ax * e.dodgeSide + az * 0.35, sl = Math.hypot(sx, sz) || 1; e.dodgeX = sx / sl; e.dodgeZ = sz / sl; }
    e.state = 'recover'; e.st = Math.max(e.st, e.dodgeT + 0.05);
    if (Math.random() < p.counter * diffMul() * skill(e) * left(e, 'counter')) e.counterQueued = true;
    return;
  }
  if (kind === 'parry'){ if (spend(e, DUEL.breath.block)){ e.rhyN = 0; e.counterQueued = true; if (LINES.includes(line)) e.guard = line; } return; }
  if (kind === 'lockwin'){
    drainBreath(e, DUEL.breath.lock); e.flourishNext = G.gt + DUEL.flourish.after + 0.6;
    if (skilled(e) && !e.winded) addPosture(e, p.posture * PERFECT.lock, ax, az); else e.posture = 0;   // (a skilled blade: strained, not thrown open: PERFECT.lock)
    return;
  }
  if (kind === 'lockloss'){ e.counterQueued = true; e.flourishNext = G.gt + DUEL.flourish.after + 0.6; return; }
  const base = kind === 'finisher' ? P.finisher : kind === 'punchHeavy' ? P.punchHeavy : kind === 'punch' ? P.punch : P.cut;
  if (p.brace){
    const W = WARBRINGER, light = kind === 'cut' || kind === 'punch';
    drainBreath(e, kind === 'finisher' ? W.drain.finisher : W.drain.cut);
    addPosture(e, base * (light ? W.cut : 1) * amt, ax, az);
    return;
  }
  // (a skilled blade's strain is paced on the host as it is for its own cuts; one that met its attack only jars it)
  const load = base * amt * (skilled(e) ? perfectFor(e, 'strain') : 1);
  if (skilled(e) && (e.state === 'windup' || e.state === 'strike')){ jar(e, load); return; }
  spend(e, DUEL.breath.block);
  if (LINES.includes(line)){ e.lineStreak = e.lastLine === line ? e.lineStreak + 1 : 1; e.lastLine = line; if (skilled(e)) coverNext(e, line); else e.guard = line; }
  e.arcFlash = 0.6;
  if (!addPosture(e, load, ax, az)) foeGives(e, 'block', ax, az, blowMul(kind, amt));
}
// guest: its form's stance, from the snapshot. Before the frame's pose is set, as on the host: laid after it, the sword arm would be lifted
// straight back out of its hold (foestance.js liftHold), and only the off hand kept its guard on a guest's screen
export function puppetStance(e, dt){
  const n = e.ng; if (!n || !e.ff) return;
  const g = e.group, pp = playerPos(), dist = Math.hypot(pp.x - g.position.x, pp.z - g.position.z);
  const up = !!n[NG.up] && !e.dead && !n[NG.winded], sq = !up && !n[NG.winded] && squaredUp(e, dist);
  e.holdSag = up ? tiredOf(e) : 0; updateStance(e, dt, up || sq, sq ? 'ready' : LINES[n[NG.line]] || 'H');
}
// guest: the crescent and the posture bar over a host's duellist, from the snapshot (updateDuel draws them for the host)
export function updatePuppetDuel(e, dt){
  const n = e.ng, g = e.group, a = g.userData.guardArc;
  holdCut(e);
  if (!n){ if (a) a.visible = false; if (e.postBar) e.postBar.visible = false; updateFormTag(e, false); return; }
  watchTurn(e, !!n[NG.turn]); e.aimAt = mustAim(e);
  watchHeavy(e, netTier(e));
  watchFeint(e, netStrikeLine(e));
  const pp = playerPos(), dist = Math.hypot(pp.x - g.position.x, pp.z - g.position.z);
  if (n[NG.block] >= 40){
    if (!a) makeGuardArc(e);
    const arc = g.userData.guardArc, up = !!n[NG.up] && !e.dead && dist < DUEL.guardRange, read = up && !!n[NG.read];
    e.arcFlash = Math.max(0, (e.arcFlash || 0) - dt * 4);
    if (e.baitLine && G.gt < (e.baitUntil || 0)) e.arcFlash = Math.max(e.arcFlash, 0.45);   // fooled by this player's feint (as updateDuel)
    if (up){
      const L = LINES[n[NG.line]];
      const want = L === 'R' ? 0 : L === 'L' ? Math.PI : L === 'Lo' ? -Math.PI / 2 : Math.PI / 2;
      arc.rotation.z = dampToward(arc.rotation.z, want, dt, 14);
      arc.material.opacity = ringOpacity(clamp(1 - dist / DUEL.guardRange, 0.15, 0.6), e.arcFlash);   // (this player's own GUARD RINGS setting)
      arc.material.color.copy(arcColor(e, read, dt));
    }
    arc.visible = up && arc.material.opacity > 0.01;
    bladeCue(e, read, e.arcFlash / 0.6, dt);
  }
  const brace = !!n[NG.brace], hasBreath = n[NG.breath] >= 0, spent = hasBreath && n[NG.breath] < 99;
  const watched = (player.lockTarget === e && !unguarded(e)) || (n[NG.block] >= 40 && dist < DUEL.guardRange);   // (as the host's: updateDuel)
  const lean = minimalCues() && !brace;   // (as updateDuel: MINIMAL's one thin line)
  if ((lean ? n[NG.posture] > 0 : n[NG.posture] > 0 || spent || brace || watched) && !e.dead && !e.plated && !e.veil && !e.beaten && (brace || dist < DUEL.guardRange * 2)){
    if (!e.postBar) makePostureBar(e, hasBreath);
    const b = e.postBar, k = n[NG.posture] / 100;
    b.visible = true; barLook(b, lean);
    if (brace){ b.position.set(g.position.x, g.position.y + 2.7 * g.scale.x - 0.38, g.position.z); b.scale.set(1.9, 1.9, 1); }
    else b.position.set(g.position.x, g.position.y + 2.55 * g.scale.x, g.position.z);   // (the group's scale: a champion's and an elite's growth too)
    b.quaternion.copy(camera.quaternion);
    b.userData.fill.scale.x = Math.max(0.001, k);
    b.userData.fill.position.x = -(1 - k) * 0.55;
    b.userData.fill.material.color.setHex(e.state === 'stagger' && brace ? 0xffffff : (brace ? k > 0.75 : tiredOf(e) > 0) ? 0xff6a3a : 0xffd24a);
    const br = b.userData.breath;
    br.visible = hasBreath && !lean;
    if (hasBreath){
      const kb = n[NG.breath] / 100;
      br.scale.x = Math.max(0.001, kb);
      br.position.x = -(1 - kb) * 0.55;
      br.material.color.setHex(n[NG.winded] ? 0x3a5a8a : 0x9fd8ff);
    }
  } else if (e.postBar) e.postBar.visible = false;
  updateFormTag(e, !e.dead && dist < DUEL.guardRange * 1.6);   // its form and rank (the host's, from the snapshot)
}
