// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// hurtPlayer() and kill streaks.

import { FINISHER } from '../data/finishers.js';
import { setScreen } from '../game/run-state.js';
import { matchup } from '../enemies/foeform.js';
import { CFG } from '../data/config.js';
import { stamDelay } from './stamina.js';
import { abil } from '../data/mastery.js';
import { sfx, S } from '../audio/sfx.js';
import { V3, rand, clamp, TMP } from '../utils.js';
import { burst } from '../fx/particles.js';
import { floater, callout, screenFlash } from '../fx/floaters.js';
import { shared, G, enemies, player, isGunner } from '../state.js';
import { trooperHurtMul } from './trooper/cover.js';
import { MANDO, BESKAR_GUARD } from '../data/mando.js';
import { fwd, playerPos, stance, maxHp, maxStam } from './helpers.js';
import { damageEnemy, flinchEnemy, staggerEnemy } from '../enemies/damage.js';
import { FORCE_FOES } from '../data/force-foes.js';
import { FOCUS, addFocus, focusHurt, riposteWindow } from './jedi/focus.js';
import { addFury } from './jedi/fury.js';
import { earnForce } from './jedi/earn.js';
import { deflectAnim, cancelSwing } from './jedi/combat.js';
import { wakeBlade } from './holster.js';
import { clashFlash, clashSparks } from '../fx/ink.js';
import { TELLS, tellCss } from '../fx/tells.js';
import { spawnHitSpark, spawnParryFlash, spawnGroundShock } from '../fx/vfx.js';
import { updateBoonStrip } from '../game/boons.js';
import { endRun } from '../game/summary.js';
import { showBanner } from '../ui/banners.js';
import { overlay, setOverlayState } from '../ui/menus.js';
import { diffDmgMul, diffWindow } from '../data/difficulty.js';
import { masteryXp } from '../game/progression.js';
import { DUEL } from '../data/duel.js';
import { startLock, lockKindAt, skilled, addPosture, perfectFor } from '../enemies/duel.js';
import { contactPoint, parryContact, recoilSwing, knockWeapon, formWeight, theirSparks, meetsWeapon } from './jedi/clash.js';
import { mandoCatch } from './mando/melee.js';
import { tutEvent } from '../game/tutor-bus.js';
import { mandoGuarding, beskarBlock, beskarCrushed, beskarTurn } from './mando/weapons.js';
import { MOBILITY, MANDO_MOBILITY } from '../data/mobility.js';
import { refundCharge, airGuardLost, airParryOk, airDamageMul, airborneInCombat, knockOutOfAir } from './mobility.js';
import { noteDamage, noteDefense } from '../game/readout.js';
import { pathParry, pathSlip, guardedMul } from '../game/jedi-path.js';
import { heroCanGoDown, downHero, hitDownedHero, heroCanSitOut, sitOut } from '../game/revive.js';
import { coopRun } from '../net/run.js';
import { flowHurt } from './gunner-flow.js';
import { duelHooks } from '../game/duel-hooks.js';
import { guardMeets, guardFlash } from './jedi/guardline.js';
import { GUARD_TURN, GUARD_AIM } from '../data/duel-guard.js';
import { seenWrongSide, seenAimBlock, noteAimBlock, noteWrongSide } from '../enemies/guardcue.js';
import { noteGuardMeet } from '../game/cue-level.js';
import { storeBlow } from './jedi/form-dodge.js';
import { rightWay, stepCrush, stepSafe, teachWay } from './jedi/step.js';
import { guardUp, dashSafe } from './helpers.js';
import { tireGuard, parryRests, tiredCost } from './jedi/guard-tire.js';
import { BACK_GUARD, SPLIT_GUARD } from '../data/two-blades.js';
import { backGuardUp, caughtBehind, splitHolds, splitCaught } from './jedi/two-blades.js';
import { wardStruck } from './jedi/ward.js';
import { heroGives, heroHolds } from '../enemies/duel-ground.js';
import { GIVE } from '../data/duel-ground.js';
import { woodOn } from '../game/wood.js';
import { STAGGER, TIER } from '../data/heavy-stagger.js';
import { heroStaggered, endStagger } from './jedi/stagger.js';

/* SHIEN — pressed by several blades (STANCES crowdRiposte { n, r }): at least n duellists within r m of you, so a blow
   taken on the held guard readies its wheeling riposte, as Djem So's guard always does */
function pressed(cr){
  if (!cr) return false;
  const pp = playerPos(); let n = 0;
  for (const e of enemies) if (!e.dead && !e.converted && e.dp && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) < cr.r && ++n >= cr.n) return true;
  return false;
}
const MELEE_REACH_UP = 1.7;   // a melee foe can't strike you if you're perched higher than this above their feet
const AWAY_GRACE = 800;   // ms (wall clock) after a co-op menu closes before a blow can land (the fight ran on while it was open)
/* PERFECT DODGE — a blow that arrives in the first instant of a dash: time slows, the dash is refunded and (Jedi)
   the next cut is a riposte. Called by anything that would have hit you while the dash's i-frames were up. */
/* A Jedi's duel step has to go the right way too (`line`: the side the blow comes from), and one of many in a row has less of the
   window (jedi/step.js). Its answer is a crushing one for Makashi, and for Djem So stepping in. */
export function perfectDodge(fromPos, line){
  const P = CFG.player.perfectDodge;
  if (G.mode !== 'play' || !fromPos) return false;
  // the same timed window as a parry (opens at the press, same form/skill/difficulty bonuses): a blow that lands in it is perfect
  const win = CFG.player.parryWindow + P.bonus + (!isGunner() ? (stance().parryBonus || 0) + (player.up.parry || 0) : 0) + diffWindow();
  const step = !isGunner() && player.dodgeKind === 'roll' && player.step;
  if (G.gt - (player.dashStartT ?? -9) > win * (step ? stepSafe(step.n) : 1) || G.gt - (player.lastPerfectT ?? -9) < P.cd) return false;
  if (step && !rightWay(line, fromPos)){ teachWay(line); return false; }
  player.lastPerfectT = G.gt;
  G.slowmo = Math.min(G.slowmo, P.slowmo); G.slowmoT = Math.max(G.slowmoT, P.slowT);
  if (isGunner()){
    player.jet = Math.min(player.jetMax, player.jet + MANDO.boostDash.fuel * P.refund);
    if (player.chargeSpent) player.jetCharges = Math.min(MANDO_MOBILITY.airDodge.charges, (player.jetCharges ?? 0) + 1);   // the charge back
    player.chargeSpent = false;
    player.cds.roll = 0; player.cds.airDodge = 0;
  }
  else {
    // a dash or guard flip that cost a charge gets it back (and the dash its Force); a step was free to begin with
    if (player.dashSpent){ refundCharge(); player.dashSpent = false; }
    if (player.dodgeKind === 'dash') player.force = clamp(player.force + MOBILITY.dash.cost * P.refund, 0, CFG.player.maxForce);
    player.riposteT = riposteWindow(CFG.player.riposteTime); player.fluidRip = false;   // the next cut answers it, and goes at once
    player.cancelRiposte = !!step && stepCrush(fromPos);
    if (step){ step.hold = false; player.swingLock = 0; }
    player.dashOpen = null;
    player.cds.dash = 0; player.cds.roll = 0; player.dodgeRun = 0;
    if (storeBlow(fromPos)) addFury(stance().furyParry);   // VAAPAD: the slipped blow is kept (jedi/form-dodge.js)
    addFocus(FOCUS.gainParry);
  }
  const pp = playerPos();
  burst(V3(pp.x, 1.3, pp.z), 0x9fe6ff, 14, 7, 3, 0.8);
  screenFlash('radial-gradient(ellipse at center, transparent 45%, rgba(140,210,255,.35) 100%)', 0.8, 0.4);
  floater(pp, 'PERFECT DODGE', '#9fe6ff');
  sfx(1400, 0.1, 'sine', 0.05, 700); sfx(300, 0.25, 'sine', 0.06, 150);
  if (G.stats) G.stats.perfectDodges = (G.stats.perfectDodges || 0) + 1;
  noteDefense('dodges');
  if (!isGunner()) pathSlip();   // SENTINEL (game/jedi-path.js)
  masteryXp('perfectDodge');
  tutEvent('perfectDodge');
  return true;
}

/* GUARD BREAK — a heavy MELEE blow that finds the guard empty (no stamina) smashes it open: a short stagger, and for
   CFG.player.guardBreak.window nothing guards, so the next hit lands in full. Bolts never do this; a held block
   against them stays the cheap stamina cost. Same for the beskar brace and the darksaber. */
function guardBreak(fromPos){
  const GB = CFG.player.guardBreak, pp = playerPos();
  player.gbT = GB.window;
  player.blockHeld = false; player.parryT = 0; player.zoom = false; player.scopeT = 0;
  player.flinchT = player.flinchMax = Math.max(player.flinchT || 0, GB.stagger * formWeight());   // a heavy form reels a little longer
  player.flinchAt = G.gt; player.flinchHeavy = true;
  cancelSwing();
  TMP.subVectors(pp, fromPos); TMP.y = 0;
  if (TMP.lengthSq() > 0.001){
    player.flinchDir = { x: TMP.x / TMP.length(), z: TMP.z / TMP.length() };
    player.vel.addScaledVector(TMP.normalize(), CFG.player.flinch.knock * 1.6);
  }
  const col = TELLS.dodge.color;
  floater(pp, 'GUARD BROKEN', tellCss('dodge'));
  burst(V3(pp.x + fwd().x, 1.5, pp.z + fwd().z), col, 14, 8, 4, 0.8);
  G.shake = Math.max(G.shake, 0.8); G.hitstop = Math.max(G.hitstop, 0.08);
  sfx(68, 0.45, 'sawtooth', 0.2, 28); sfx(200, 0.25, 'square', 0.09, 60);
}

/* BLADE JAR — the breath a blade-on-blade contact costs. A crowd's blows can all land inside one swing, so contacts
   within DUEL.jarGap of the last one are free: one swing costs at most one jar, never a stack of them (this was the
   "stamina vanishes in a melee" drain). */
export function jarStamina(n){
  if (G.gt - (player._jarT || -9) < DUEL.jarGap) return;
  player._jarT = G.gt;
  player.stam = Math.max(0, player.stam - n); player.stamDelay = stamDelay();
}

/* BLADE CLASH — your cut is mid-arc when a foe's strike lands from in front: the blades meet, neither blow lands,
   and both fighters are thrown apart. Heavy forms (Djem So, the darksaber) win the clash and stagger the foe.
   `foe` and `at` come from player/jedi/clash.js when the two blades were seen to cross (else the nearest foe to the
   blow, meeting in front of you). Your swing kicks back off theirs (clash.js recoilSwing). The boss clashes too: he
   is thrown back a step and his chain presses on (boss/boss.js), so the parry stays the bigger answer. */
export function bladeClash(fromPos, foe, at){
  const C = CFG.player.clash;
  const boss = shared.boss && shared.boss.hp > 0 && shared.boss.group.position.distanceTo(fromPos) < 0.01 ? shared.boss : null;
  if (!foe && !boss){
    let bd = 1.3;
    for (const e of enemies){
      if (e.dead || e.converted) continue;
      const d = Math.hypot(e.group.position.x - fromPos.x, e.group.position.z - fromPos.z);
      if (d < bd){ bd = d; foe = e; }
    }
    if (!foe) return false;
  }
  // a duellist's blade BINDS with yours instead: a saber lock (enemies/duel.js)
  if (foe && foe.dp && foe.dp.lock && Math.random() < DUEL.lock.chance && startLock(foe, lockKindAt(at))) return true;
  const pp = playerPos();
  TMP.subVectors(fromPos, pp); TMP.y = 0; TMP.normalize();
  const dir = TMP.clone();
  const cp = at || (foe || boss ? contactPoint(foe || boss) : V3(pp.x + dir.x * 1.2, pp.y + 1.5, pp.z + dir.z * 1.2));
  if (player.swing && player.atkT > 0){ recoilSwing(cp); player.cancelT = G.gt; }
  else cancelSwing();
  player.vel.addScaledVector(dir, -C.push * (boss ? 1.4 : 1) / formWeight());   // a heavy form gives less ground
  jarStamina(C.stam);
  const heavy = !!foe && ((!isGunner() && G.stance === 'djemso') || isGunner());
  // (a SKILLED BLADE isn't floored by a clash: it strains its guard, and only a worn one breaks. data/duel.js PERFECT)
  if (heavy && skilled(foe) && !foe.net){ if (!addPosture(foe, DUEL.posture.parry, dir.x, dir.z)){ flinchEnemy(foe, dir, C.knock * 0.12); knockWeapon(foe, 0.7); floater(playerPos(), 'CLASH!', '#ffe9b0'); } }
  else if (heavy) staggerEnemy(foe, dir.x, dir.z, 'CLASH!');
  else {
    if (foe){ flinchEnemy(foe, dir, C.knock * 0.12); knockWeapon(foe, 0.7); }
    floater(playerPos(), 'CLASH', '#ffe9b0');
  }
  clashFlash(cp, stance().blade, true);
  clashSparks(cp, 0xffe9b0, 4);
  theirSparks(foe, cp);
  G.hitstop = Math.max(G.hitstop, 0.08); G.shake = Math.max(G.shake, boss ? 0.6 : 0.45);
  S.clash(cp, true);
  if (G.stats) G.stats.clashes = (G.stats.clashes || 0) + 1;
  masteryXp('clash');
  tutEvent('clash');
  return true;
}

// where a guard's result is called out: between the two fighters, head high (fx/floaters.js callout)
const between = (pp, from) => from ? V3((pp.x + from.x) / 2, pp.y + 2.05, (pp.z + from.z) / 2) : V3(pp.x + fwd().x * 1.2, pp.y + 2.05, pp.z + fwd().z * 1.2);
export function hurtPlayer(dmg, fromPos, silent, melee, chip, opts){
  const pierce = !!(opts && opts.unblockable);   // a THRUST (or a lost lock): a held guard can't stop it, only a parry
  if (G.mode !== 'play') return 'none';
  if (player.downed){ hitDownedHero(); return 'none'; }   // down: a blow drains the time left instead (game/revive.js)
  if (G.gt < (player.reviveGuardT || 0)) return 'none';   // just got up: a moment's grace
  if (G.duel && G.duel.fighting && G.duel.phase !== 'fight') return 'none';   // a duel: nothing lands before the FIGHT or after a round is called (game/duel-mode.js)
  if (player.ride && player.ride.safe) return 'none';   // (you are watching something: game/vorran-launch.js)
  if (shared.riding) return 'none';   // aboard, and away (game/endings.js)
  if (shared.heldStrike) return 'none';   // a test is over, and your blade is at their neck (game/held-strike.js)
  if (shared.lastBlow && !G.sandbox) return 'none';   // the last boss is on his knees: the fight is over (boss/last-blow.js)
  if (shared.teamupFly && shared.teamupFly()) return 'none';   // carried by a team-up (game/teamup.js)
  if (G.zoneFallT > 0) return 'none';   // fallen in an open zone: on the way back to a waystone (game/zone.js)
  // co-op: the fight runs on while you're in a menu (paused, picking upgrades). Nothing lands while it's open, nor for a
  // moment after (net/foes.js stamps awayAt); foes leave you be meanwhile (player/players.js huntable)
  if (coopRun.live && (G.paused || G.skillSelect || performance.now() - (player.awayAt ?? -1e9) < AWAY_GRACE)) return 'none';
  if (!silent) wakeBlade();   // the blade was put out (5): a blow lights it on reflex, too late to guard this one (player/holster.js)
  if (dashSafe()){ if (!silent) perfectDodge(fromPos, opts && (opts.line || opts.stepLine)); if (melee && shared.tavi && opts && opts.by) shared.tavi.dodged(opts.by); return 'none'; }   // (Tavi strikes whoever missed: allies/tavi-lessons.js)
  if (melee && opts && opts.by && opts.by.ff) dmg *= matchup(opts.by).hurt;   // the form counter: a blade whose form beats yours cuts deeper (enemies/foeform.js)
  const raw = dmg;
  // FORCE BARRIER, caught as it snaps up: a melee blow in its first beat is thrown back at whoever swung it
  if (melee && fromPos && !silent && !chip && player.barrierT > 0 && G.gt - (player.barrierAt ?? -9) < FORCE_FOES.barrier.catch){
    const by = opts && opts.by, pp = playerPos();
    TMP.subVectors(fromPos, pp).setY(0); if (TMP.lengthSq() < 1e-4) TMP.copy(fwd()); TMP.normalize();
    const d = TMP.clone(), at = V3(pp.x + d.x * 1.3, pp.y + 1.4, pp.z + d.z * 1.3);
    spawnHitSpark(at, 0x6fd0ff, 1.6); spawnGroundShock(pp.clone().setY(pp.y + 0.1), 0x6fd0ff, 4, 0.3, 0.7); S.deflect(at);
    floater(pp, 'THROWN BACK', '#bfe8ff', 'key');
    G.hitstop = Math.max(G.hitstop, 0.09); G.shake = Math.max(G.shake, 0.45);
    if (by && by !== shared.boss && !by.dead && enemies.includes(by)) damageEnemy(by, Math.max(FORCE_FOES.barrier.min, raw * FORCE_FOES.barrier.back), d, 0, false, false, { hurl: true });
    return 'parried';
  }
  // A SKILLED BLADE's blow (a guard-holding duellist's, or another player's in a duel): the duel is fought on the blades
  // (data/duel.js PERFECT). A held guard takes it on breath alone, and one that lands clean is its perfect strike
  const pvpBlow = !!(opts && opts.pvp);
  const duelBlow = !!(melee && !silent && !chip && opts && (pvpBlow || skilled(opts.by)) && (!isGunner() || player.weapon === 'darksaber'));   // (blade against blade: the gunners keep their beskar and their cover)
  const open = player.gbT > 0;   // guard just broken: no soak, catch, block or parry until it passes
  // an empty guard (dry, or already shattered by running dry) meets a heavy melee blow from the front
  let broke = false, soaked = false, past = false;
  const heavyMelee = !!(melee && fromPos && !silent && !chip && !pierce && !open && raw >= CFG.player.flinch.heavyDmg * (!isGunner() && stance().breakRes || 1));   // (Makashi stands its ground)
  // JAR'KAI, one saber cutting and the other on guard (jedi/two-blades.js): a blow from anyone but the one he cuts at is the guard's
  const split = !!(melee && fromPos && !silent && !pierce && !open && !(opts && opts.blast) && splitHolds(opts && opts.by, fromPos));
  // a cut in flight meets a melee strike from in front: CLASH (before any guard, since a swing can't be guarding)
  if (melee && fromPos && !silent && !split && !(opts && opts.noClash) && player.swing && !player.swing.recoil && !player.fin && player.atkT > 0 && (!isGunner() || player.weapon === 'darksaber')){
    const k = player.swing.t / player.swing.dur, C = CFG.player.clash;
    TMP.subVectors(fromPos, playerPos()); TMP.y = 0;
    if (k >= C.from && k <= C.to && TMP.lengthSq() > 0.001 && TMP.normalize().dot(fwd()) > 0.2 && meetsWeapon(opts && opts.by) && bladeClash(fromPos)) return 'clashed';   // (a brute's maul: only its head stops a saber)
  }
  // perched on high ground — a grounded melee attacker simply can't reach up to you
  if (melee && fromPos && playerPos().y - fromPos.y > MELEE_REACH_UP){
    if (!silent) floater(playerPos(), 'OUT OF REACH', '#bfe8ff');
    return 'none';
  }
  // BACK TO BACK (a team-up, game/teamup.js): for a while after it, a melee blow from behind you is turned by the partner
  // at your back (online, they're on their own screen; this one only knows they've got it)
  if (melee && fromPos && !silent && !pierce && G.gt < (player.backT || 0)){
    TMP.subVectors(fromPos, playerPos()); TMP.y = 0;
    if (TMP.lengthSq() > 0.001 && TMP.normalize().dot(fwd()) < -0.2){
      const pp = playerPos();
      spawnHitSpark(V3(pp.x + TMP.x * 0.7, 1.4, pp.z + TMP.z * 0.7), 0xffd24a, 1);
      floater(pp, 'COVERED', '#ffd24a'); S.block(pp);
      return 'blocked';
    }
  }
  // a blow from behind you, and the Padawan you taught to stand there (allies/tavi-lessons.js)
  if (melee && fromPos && !silent && !chip && !pierce && !G.duel && shared.tavi && shared.tavi.guard(fromPos, opts && opts.by)) return 'blocked';
  // MANDO — THE BESKAR GUARD (data/mando.js BESKAR_GUARD): hold RMB and the vambrace soaks what comes from the front.
  // DEFENSE IS A SINGLE-BLASTER PRIVILEGE (and his bare hands'): DUAL bracing is purely offensive — an aggressive
  // gunslinger stance with NO damage reduction. The DARKSABER skips this and uses the full lightsaber block/parry
  // path below instead (it guards & parries just like the Jedi medium stance).
  // MANDO — a blow TURNED ON THE BESKAR: one that lands just after a tap of RMB (the beskar parry: mando/weapons.js
  // beskarPress) or just after E (the vambrace catch: mando/melee.js) is caught on the vambrace, and the attacker reels
  if (isGunner() && melee && fromPos && !silent && !open && (player.catchT > 0 || (player.beskarT > 0 && !(opts && opts.blast)))){
    TMP.subVectors(fromPos, playerPos()); TMP.y = 0;
    const ahead = TMP.lengthSq() < 0.001 ? 1 : TMP.normalize().dot(fwd());
    const tapped = player.beskarT > 0 && !(opts && opts.blast) && ahead > 0.1;
    if (tapped || (player.catchT > 0 && ahead > -0.2)){ if (tapped) beskarTurn(); parryRests(); mandoCatch(fromPos); heroHolds(playerPos().x - fromPos.x, playerPos().z - fromPos.z); return 'parried'; }
  }
  if (isGunner() && player.weapon !== 'darksaber'){
    if (!silent && !pierce && !open && mandoGuarding() && fromPos){
      TMP.subVectors(fromPos, playerPos()); TMP.y = 0;
      if (TMP.lengthSq() < 0.001 || TMP.normalize().dot(fwd()) > (melee ? BESKAR_GUARD.blows : BESKAR_GUARD.bolts)){
        // STAMINA-GATED like the bolts it stops (enemies/bolts.js) and like the Jedi's block: a heavy blow costs
        // more, a duellist's blade more again (the beskar holds; the arm behind it tires). Runs dry → the arm can't
        // take this swing, full damage goes through, and a heavy one breaks the guard open.
        if (player.stam > 0){
          const BG = BESKAR_GUARD, heavy = melee ? Math.max(1, raw / CFG.player.blockHeavy) : 1;
          const blade = melee && opts && (opts.line || (opts.by && opts.by.ff)) ? BG.saber : 1;
          const dr = MANDO.braceDR + (player.up.braceDR || 0);   // skill can push the soak higher
          dmg *= (1 - Math.min(0.88, dr));
          soaked = melee;
          if (melee) heroGives('beskar', -TMP.x, -TMP.z, Math.min(GIVE.hero.heavy, heavy));   // the blow drives him back a step
          player.stam = Math.max(0, player.stam - BG.blow * heavy * blade * player.up.blockStam * (blade > 1 ? tiredCost() : 1));
          if (blade > 1) tireGuard('covered');   // (a duellist's blade tires the arm behind the beskar too: jedi/guard-tire.js)
          noteDefense('blocks', fromPos, opts);
          player.stamDelay = stamDelay();
          beskarBlock(melee ? Math.min(2, 1.4 * heavy * (blade > 1 ? 1.2 : 1)) : 1);   // gold sparks off the vambrace, the ring of beskar
          player.braceFlash = 0.12;   // chest plate glints (drawn in updatePlayer)
          if (melee && G.gt - (player.guardSaidAt ?? -9) > 0.5){ player.guardSaidAt = G.gt; floater(playerPos(), 'BLOCK', '#ffd08a'); }
        } else {
          beskarCrushed();   // GUARD CRUSHED — dim spark, no soak
          if (heavyMelee){ guardBreak(fromPos); broke = true; }
        }
      }
    }
  }
  // defense: hold RMB to BLOCK (absorb only); a freshly-timed RMB CLICK opens the parry window (a blast can't be parried)
  // MID-AIR in a fight the guard can't hold: only Ataru keeps a timed parry up there (player/mobility.js)
  else if (!silent && !open && !(opts && opts.blast) && ((guardUp() && !airGuardLost()) || (player.parryT > 0 && airParryOk())) && fromPos){
    TMP.subVectors(fromPos, playerPos()); TMP.y = 0;
    const guard = guardUp() && !airGuardLost() && (split || !melee || !(player.atkT > 0));   // (behind a cut it holds only what the other saber does)
    const contact = opts && opts.by ? parryContact(opts.by) : null;   // where the foe's blade really is: our blade goes to meet it there
    // (past the front: the staff's far blade takes a blow from behind, and Jar'Kai's saber on guard one from a little round the side)
    const front = TMP.lengthSq() > 0.001 && TMP.normalize().dot(fwd()) > (opts && opts.arc != null ? opts.arc : 0.1), behind = !front && !split && melee && !pierce && TMP.lengthSq() > 0.001 && backGuardUp();
    if (front || behind || split){   // (a bolt: the front the Jedi's blade covers at his Force Level, enemies/bolts.js)
      const pp = playerPos();
      // the form counter (data/foe-forms.js MATCHUP): a blade whose form beats yours leaves a narrower parry window and
      // bears down harder on the block. A click that would have parried anything else is too early for it: blocked or hit
      const M = melee && opts && opts.by && opts.by.ff ? matchup(opts.by) : null;
      const parryOk = player.parryT > 0 && !behind && !split && !(M && M.window < 1 && player.parryOpen > 0 && player.parryOpen - player.parryT > player.parryOpen * M.window);
      // THE AIMED BLOCK (data/duel-guard.js GUARD_AIM): a strong duellist's cut on a side the guard isn't on goes past it
      const meet = guard && !pierce && melee && !player.holstered && !behind && !split ? guardMeets(opts && opts.line, opts && opts.by) : 'covered';
      if (behind) caughtBehind(opts && opts.by, fromPos, opts && opts.line);
      else if (split) splitCaught(opts && opts.by);
      else if (parryOk || (guard && player.stam > 0 && meet !== 'open')) deflectAnim(contact || V3(fromPos.x, pp.y + 1.4, fromPos.z), opts && opts.line, contact, opts && opts.by, opts && opts.dir);   // (a duellist's strike: caught on its line)
      if (parryOk){
        player.parryT = 0;   // a parry consumes the window
        endStagger();
        parryRests();        // ...and steadies a tired guard (jedi/guard-tire.js)
        if (melee) heroHolds(pp.x - fromPos.x, pp.z - fromPos.z);   // ...and holds your ground (enemies/duel-ground.js)
        player.riposteT = riposteWindow(CFG.player.riposteTime); player.fluidRip = false;
        player.cancelRiposte = (G.gt - (player.cancelT || -9)) < 0.45;   // parried straight out of a swing-cancel → a stronger answer
        player.ripLine = (opts && opts.line) || null;   // a duellist's strike: the riposte cuts back on the line it left open (jedi/guardline.js)
        player.force = clamp(player.force + 12 + player.up.parryForce + (stance().parryRefund || 0), 0, CFG.player.maxForce);   // skillful defense feeds the Force (NIMAN refunds extra)
        if (!isGunner() && stance().parryBreath) player.stam = Math.min(maxStam(), player.stam + stance().parryBreath);   // NIMAN: a clean parry steadies the breath too
        pathParry();   // GUARDIAN: a parry steadies the breath (game/jedi-path.js)
        if (player.up.parryHeal) player.hp = clamp(player.hp + player.up.parryHeal, 0, maxHp());   // the light path's THE LIGHT ENDURES (data/alignment.js)
        G.hitstop = Math.max(G.hitstop, 0.1);
        G.shake = Math.max(G.shake, 0.35);
        G.slowmo = Math.min(G.slowmo, 0.5); G.slowmoT = Math.max(G.slowmoT, 0.14);   // a brief beat of clarity on a perfect parry
        const fp = contact || V3(pp.x + fwd().x, 1.6, pp.z + fwd().z);   // the clash is where the blades meet
        clashSparks(fp, 0xffe9a8, 5);
        spawnParryFlash(fp, 0xffd24a);
        screenFlash('radial-gradient(ellipse at center, rgba(255,240,180,.12), transparent 40%)', 0.35, 0.16);
        if (!isGunner() && player.holstered){   // a Force parry: the blow is turned aside, its owner rocked, and the next strike is a free COUNTER
          const by = opts && opts.by;
          if (by && !by.dead && !by.net){ TMP.subVectors(by.group.position, pp); TMP.y = 0; flinchEnemy(by, TMP.lengthSq() > 0.001 ? TMP.normalize() : fwd(), 1.0); }
          callout(between(pp, fromPos), 'FORCE PARRY ⟲ COUNTER READY', '#ffe27a');
        } else
        callout(between(pp, fromPos), (player.cancelRiposte ? 'PARRY! ⟲ CRUSHING RIPOSTE' : 'PARRY! ⟲ RIPOSTE READY'), '#ffe27a');
        S.parry(fp);   // a bright ringing clash
        if (G.stats) G.stats.parries++;
        noteDefense('parries', fromPos, opts);
        masteryXp('parry');
        earnForce('parry');
        addFocus(FOCUS.gainParry);   // a perfect parry is the biggest FOCUS spike
        tutEvent('parry');
        addFury(stance().furyParry);   // VAAPAD feeds on the attack it turned
        return 'parried';
      }
      if (meet === 'open'){
        past = true; guardFlash('beaten'); noteGuardMeet('beaten'); tutEvent('wrongSide');
        callout(between(pp, fromPos), 'PAST YOUR GUARD', '#ff6a3a'); sfx(150, 0.1, 'square', 0.05, 80);
        if (!seenAimBlock()){ noteAimBlock(); showBanner('AIM YOUR BLOCK', 'Gold brackets mark a duellist your guard will not follow. Hold your block and press toward the side the cut comes from (A, D, W, S or a flick). A timed parry catches any side.', 5); }
      } else if (guard && pierce){
        callout(between(pp, fromPos), 'GUARD PIERCED', '#ff6a3a');   // it drove straight through the block: full force
        sfx(160, 0.12, 'square', 0.06, 70);
      } else if (guard && player.stam > 0){
        // a heavy blow (a brute's maul) jars the guard far harder than a grunt's chop
        const heavy = Math.max(1, dmg / CFG.player.blockHeavy);
        const second = behind ? BACK_GUARD.stam : split ? SPLIT_GUARD.stam * (heavyMelee ? SPLIT_GUARD.heavy : 1) : 1;   // (one blade, or one end, behind it)
        const crush = M ? M.guard : 1;   // the form counter bears down on the block (data/foe-forms.js MATCHUP)
        // THE GUARD TURNS (jedi/guardline.js): a strike on a line the guard covers is blocked as ever; on the line you
        // steered it to by hand it's a CLEAN block (cheaper); on a side it hasn't reached yet it is BEATEN (it holds, barely)
        const GT = meet === 'clean' ? GUARD_TURN.clean : meet === 'beaten' ? GUARD_TURN.beaten : null;
        player.stam = Math.max(0, player.stam - CFG.player.blockStamCost * heavy * player.up.blockStam * (stance().blockStamMul || 1) * crush * (!isGunner() && player.holstered ? CFG.holster.ward.stamMul : 1) * (GT ? GT.stam : 1) * (duelBlow && !pvpBlow ? perfectFor(opts.by, 'guardStam') : 1) * (duelBlow ? tiredCost() : 1) * second);   // (a Force ward breathes harder than a blade's guard)
        player.stamDelay = stamDelay();
        if (duelBlow) G.hitstop = Math.max(G.hitstop, DUEL.clash.hitstopLate);   // (the two blades hold where they met for a beat)
        // A HEAVY CUT on it (data/heavy-stagger.js): it holds, and the blow goes up your arms
        const tier = melee && opts && opts.tier || 0, blow = TIER[tier];
        if (duelBlow) tireGuard(meet, crush * (STAGGER.tire[blow] || 1));   // a duellist's blow on it: your arms tire (jedi/guard-tire.js)
        const met = (behind || split) && opts && opts.by ? contactPoint(opts.by) : null;   // (out at the blade that took it)
        clashFlash(met || V3(pp.x + fwd().x * 0.8, 1.5, pp.z + fwd().z * 0.8), meet === 'beaten' ? 0xff6a3a : stance().blade, meet === 'beaten');   // the blow meets the blade
        G.shake = Math.max(G.shake, 0.15 * heavy * (meet === 'beaten' ? 2 : 1));
        // the blow drives you back a step, less if you met it square (data/duel-ground.js)
        if (melee) heroGives(meet === 'covered' ? 'block' : meet, pp.x - fromPos.x, pp.z - fromPos.z, Math.min(GIVE.hero.heavy, heavy * (STAGGER.ground[blow] || 1)));
        else player.vel.addScaledVector(fwd(), -2.5 * heavy);
        if (behind || split) tutEvent(behind ? 'backGuard' : 'splitBlock');
        else if (melee && opts && opts.line){ guardFlash(meet); noteGuardMeet(meet); }
        if (meet === 'beaten'){
          callout(between(pp, fromPos), 'WRONG SIDE', '#ff6a3a'); sfx(150, 0.1, 'square', 0.05, 80); tutEvent('wrongSide');
          if (!seenWrongSide()){ noteWrongSide(); showBanner('WRONG SIDE', 'A feint beat your guard. When arrows flash on its blade, press the way they point (or flick) to send your guard there.', 3.6); }
        }
        else if (meet === 'clean'){ callout(between(pp, fromPos), 'CLEAN BLOCK', '#ffe08a'); tutEvent('cleanBlock'); }
        else if (melee && opts && opts.line) tutEvent('lineBlock');
        S.deflect(met || contact || V3(pp.x + fwd().x * 0.8, 1.5, pp.z + fwd().z * 0.8));   // the one blade-contact sound (clash + pyew), whatever weapon it was
        noteDefense('blocks', fromPos, opts);
        // a block is not a parry: some of a melee blow still gets through the guard
        // DJEM SO (and SHIEN) — FLUID RIPOSTE: a blow taken square on the held guard readies a counter (a lighter one than a parry's)
        if (melee && !isGunner() && (stance().blockRiposte || pressed(stance().crowdRiposte)) && !(player.riposteT > 0)){
          player.riposteT = riposteWindow(CFG.player.riposteTime * 0.7); player.fluidRip = true;
          player.ripLine = (opts && opts.line) || null;
          if (!tier) floater(pp, stance().riposteSweep ? 'WHEELING RIPOSTE' : 'FLUID RIPOSTE', '#c9a0ff');   // (SHIEN's wheels round: jedi/combat.js)
        }
        if (tier && heroStaggered(tier, opts.from || (opts.by && opts.by.ff), meet === 'clean', pp.x - fromPos.x, pp.z - fromPos.z)){ G.shake = Math.max(G.shake, 0.3); floater(pp, 'STAGGERED', '#ffcf7a'); tutEvent('staggered'); }
        const chipMul = !isGunner() ? stance().chipMul ?? 1 : 1;   // (Soresu's guard lets only a sliver through)
        if (melee && !duelBlow && CFG.player.blockChip > 0 && chipMul > 0) hurtPlayer(dmg * CFG.player.blockChip * chipMul * crush * (GT ? GT.chip : 1), null, true, false, true);
        addFury(stance().furyBlock);
        if (meet === 'beaten' && player.stam <= 0 && player.hp > 0 && !broke){ guardBreak(fromPos); broke = true; }   // beaten on an empty tank: the guard gives way
        return 'blocked';
      }
      else if (guard){
        dmg *= duelBlow ? (pvpBlow ? 1 : perfectFor(opts.by, 'crushed') ?? 1) : 0.5;   // guard crushed (out of stamina) — half damage bleeds through (a named skilled blade's lands in full)
        if (heavyMelee){ guardBreak(fromPos); broke = true; }
      }
    }
  }
  // already exhausted (the guard dropped when the bar ran dry): the same heavy blow from the front breaks it too
  if (heavyMelee && !broke && player.exhausted){
    TMP.subVectors(fromPos, playerPos()); TMP.y = 0;
    if (TMP.lengthSq() < 0.001 || TMP.normalize().dot(fwd()) > 0.1){ guardBreak(fromPos); broke = true; }
  }
  if (open && !silent && !chip){ player.gbT = 0; }   // the next hit lands in full: the window closes on it
  // THE PERFECT STRIKE on you: a skilled duellist's blade got past your guard (not a sparring partner's: the duel mode scores those)
  if (duelBlow && !pvpBlow && !G.duel && !opts.palm) dmg = Math.max(dmg, maxHp() * perfectFor(opts.by, 'hurt'));   // (the rank and file's floor is 0: PERFECT.rank. `palm`: an open hand, not his blade)
  if (past) dmg *= GUARD_AIM.graze;   // (your guard was up, only on the wrong side: it takes the worst off it)
  dmg *= (1 - (player.up.dr || 0));   // UNSTOPPABLE damage reduction
  if (!chip) dmg *= guardedMul(playerPos(), true);   // a co-op partner deep on the Guardian's path stands near (game/jedi-path.js)
  if (!chip) dmg *= trooperHurtMul(fromPos, melee);   // THE ARC TROOPER: thin plate in the open, the face soaking it in cover (trooper/cover.js)
  if (player.boon && player.boon.adrenal && player.hp < maxHp()*0.35) dmg *= 0.75;   // ADRENALINE boon — tougher when cornered
  // DJEM SO: armored commitment mid-swing, and a HEAVY cut is HYPER-ARMOURED: it soaks far more and nothing knocks it loose
  const hyper = player.atkT > 0 && !isGunner() && !!stance().heavyArmor && !!(player.swing && player.swing.heavy);
  if (hyper) dmg *= (1 - stance().heavyArmor);
  else if (player.atkT > 0 && !isGunner() && stance().atkDR) dmg *= (1 - stance().atkDR);
  if (!isGunner() && stance().dmgTaken) dmg *= stance().dmgTaken;   // FORM VII gives its defence away for its fury
  if (!isGunner() && stance().furyTaken) dmg *= 1 + (player.fury || 0) * (stance().furyTaken - 1);   // FORM VII: the fuller the fury, the nearer the edge
  if (player.fin) dmg *= FINISHER.hurt;   // mid-FINISHER: you can still be hit, at half (data/finishers.js)
  if (player.cancelDR > 0) dmg *= 0.55;   // DJEM SO heavy cancel — soaks the blow during its committed recovery
  if (player.barrierT > 0){            // FORCE BARRIER soaks most of what gets through
    dmg *= (1 - abil('barrier').dr);
    if (!silent && fromPos){
      wardStruck(fromPos);
      const by = melee && !chip && opts && opts.by;   // an ordinary foe's blow runs into it and throws him off his stride
      if (by && by !== shared.boss && !by.dead && !by.t.heavy && !skilled(by) && enemies.includes(by)) damageEnemy(by, 1, V3(by.group.position.x - playerPos().x, 0, by.group.position.z - playerPos().z).normalize(), FORCE_FOES.barrier.jar, false, false, { slide: true, power: 'barrier' });
    }
  }
  dmg *= airDamageMul();   // caught MID-AIR in a fight: the blow lands harder (player/mobility.js)
  dmg *= diffDmgMul();   // DIFFICULTY scales all incoming damage (enemies, boss, blasts)
  player.hp -= dmg;
  player.grime = Math.min(1, (player.grime || 0) + 0.04 + dmg * 0.004);   // soot builds on the hero as it takes hits (model/wear.js)
  if (G.stats) G.stats.dmgTaken += dmg;
  noteDamage(dmg, fromPos, opts, chip, silent);
  G.waveDmg = (G.waveDmg || 0) + dmg; if (!chip) G.waveHits = (G.waveHits || 0) + 1;   // a blocked blow's chip doesn't spoil a flawless wave
  player.lastHurt = G.gt;
  if (!isGunner() && !chip) focusHurt();
  if (isGunner() && !chip && dmg > 0) flowHurt();   // the gunners' flow meters (player/gunner-flow.js)   // FORCE FOCUS — a clean trade is broken when you're hit (not by block chip)
  if (fromPos){ player.hitFrom = V3(fromPos.x, 1.4, fromPos.z); player.dmgIndT = 1.0; }   // THREAT — point the damage arc at the source
  // HIT REACTION — a blow that lands knocks the swing loose and slows your feet for a beat. A short immunity after
  // each flinch stops a pack from stun-locking you, and Djem So's armored commitment shrugs off light hits mid-swing.
  if (!silent && !chip && fromPos){
    const F = CFG.player.flinch, heavyHit = raw >= F.heavyDmg;
    // (a SABER FINISHER rides out light blows too: only a heavy one knocks it loose, jedi/finisher.js)
    const armored = (((player.atkT > 0 && !isGunner() && stance().atkDR) || player.fin) && !heavyHit) || hyper;   // (a hyper-armoured heavy rides out any blow)
    if (!broke && !armored && G.gt - (player.flinchAt ?? -9) > F.immune){
      player.flinchT = player.flinchMax = melee ? (heavyHit ? F.heavy : F.light) : F.ranged;
      player.flinchAt = G.gt;
      // which way the blow drives the body (animation.js reels it that way, not always backwards)
      TMP.subVectors(playerPos(), fromPos); TMP.y = 0;
      player.flinchDir = TMP.lengthSq() > 0.001 ? { x: TMP.x / TMP.length(), z: TMP.z / TMP.length() } : null;
      player.flinchHeavy = melee && heavyHit;
      if (airborneInCombat()){ knockOutOfAir(); if (!silent) floater(playerPos(), 'CAUGHT MID-AIR', '#ff9a6a'); }
      if (melee){
        if (player.atkT > 0 || player.darkT > 0) cancelSwing();
        TMP.subVectors(playerPos(), fromPos); TMP.y = 0;
        if (TMP.lengthSq() > 0.001) heroGives(soaked ? 'beskar' : 'hit', TMP.x, TMP.z, heavyHit ? 1.4 : 1);   // (on the beskar: no more than the guard gave)
      }
    }
  }
  if (!silent){
    G.shake = Math.max(G.shake, 0.45);
    if (fromPos){ player.camKickT = G.gt; player.camKickX = fromPos.x; player.camKickZ = fromPos.z; }   // the camera recoils away from the blow
    S.hurt(!melee && !!fromPos);
    // cut by a foe's lightsaber: the same blade-contact sound as your own blade landing (the clash), in its form's voice
    const by = opts && opts.by;
    if (melee && by && by.t && by.t.weapon === 'saber' && fromPos) S.saberHit(V3((fromPos.x + playerPos().x) / 2, 1.4, (fromPos.z + playerPos().z) / 2), raw >= CFG.player.flinch.heavyDmg ? 1.4 : 1, by.form);
    const v = document.getElementById('vig');
    v.style.opacity = '1';
    setTimeout(()=>{ v.style.opacity = '0'; }, 120);
  }
  // DUEL MODE (game/duel-mode.js): the blow is counted for the match, and nobody falls in the ring (the match decides)
  if (G.duel){ if (duelHooks.taken) duelHooks.taken(dmg, opts, !!chip || !!silent); if (player.hp < 0.01) player.hp = 0.01; }
  // TRAINING — nobody dies in the training grounds: the teacher pulls you back up
  if (G.training && player.hp < 1){ player.hp = maxHp() * 0.4; floater(playerPos(), 'AGAIN', '#ffe27a'); }
  // SANDBOX god mode (game/sandbox.js): the blow lands, the hero stays up
  if (G.sandbox && G.sandboxGod && player.hp < 1) player.hp = maxHp();
  // WOODEN SABERS (game/wood.js): beaten, not killed. You get your breath back, and they give you the room to
  if (woodOn() && !G.duel && player.hp < 1){
    player.hp = maxHp(); player.stam = maxStam(); showBanner('BEATEN', 'Catch your breath, then go again', 1.8);
    for (const e of enemies) if (!e.dead && !e.net && !e.converted && e.dp){ e.state = 'recover'; e.st = 1.6; }
  }
  // THE CALM after a chapter's last fight (game/aftermath.js): the chapter is already won, so a stray hazard can't undo it
  if (G.calm && player.hp < 1) player.hp = 1;
  if (player.hp <= 0 && G.mode === 'play'){
    // PHOENIX boon — cheat death once per run: revive at half vitality and blow the field back
    if (player.phoenixReady){
      player.phoenixReady = false; player.hp = maxHp()*0.5;
      G.hitstop = Math.max(G.hitstop, 0.2); G.slowmo = 0.3; G.slowmoT = 0.8; G.shake = 1.4;
      const pp0 = playerPos();
      burst(V3(pp0.x,1.4,pp0.z), 0xffd24a, 40, 14, 8); burst(V3(pp0.x,1.4,pp0.z), 0xffffff, 24, 16, 6);
      spawnGroundShock(V3(pp0.x,0.1,pp0.z), 0xffd24a, 7, 0.7, 0.6);
      screenFlash('radial-gradient(ellipse at center, rgba(255,230,150,.8), rgba(255,200,80,.2) 50%, transparent 72%)', 1.0, 0.6);
      floater(pp0, 'PHOENIX — RISE AGAIN!', '#ffd24a'); S.stun(); sfx(300,0.3,'sine',0.18,1200); sfx(700,0.2,'triangle',0.1,1600);
      for (const e of enemies){ if (e.dead) continue; const d = e.group.position.clone().sub(pp0).setY(0); if (d.length() < 7) flinchEnemy(e, d, 1.2); }
      updateBoonStrip();
      return 'phoenix';
    }
    // HOLD ON — your Padawan (or, at Tavi's own trial, what you taught them) won't let you fall, once a level (allies/tavi-lessons.js)
    if (shared.tavi && !G.duel && shared.tavi.fall()) return 'held';
    // DOWNED — with a squadmate standing (and a second chance left this wave), you drop instead (game/revive.js)
    if (heroCanGoDown()){ downHero(); return 'downed'; }
    // OUT — co-op, no second chance left but a teammate still standing: out of this fight, not the run (game/revive.js)
    if (heroCanSitOut()){ sitOut(); return 'downed'; }
    killHero();
  }
  return 'hit';
}
// the end of the run: the hero falls for good
// an open zone has no end screen: a fall wakes the hero at a waystone instead (game/zone.js sets it)
let fallHook = null;
export function onHeroFall(fn){ fallHook = fn; }
export function killHero(){
  if (fallHook && fallHook()) return;
  player.hp = 0;
  setScreen('dead', 'hero fell');
  G.slowmo = 0.2;
  endRun(false);
  showBanner(isGunner() ? 'THE HUNT IS OVER' : 'THE FORCE FALLS SILENT', '', 999);
  setTimeout(()=>{
    if (G.mode !== 'dead') return;
    document.exitPointerLock();
    if (shared.lockFallback){
      overlay.style.display = 'flex';
      setOverlayState('dead');
    }
  }, 1200);
}

export function addStreak(n){
  G.streak += n; G.streakT = CFG.killStreakTimeout;
  if (G.stats && G.streak > G.stats.bestStreak) G.stats.bestStreak = G.streak;
  const el = document.getElementById('streak');
  if (G.streak >= 3){
    const label = G.streak >= 20 ? 'LEGENDARY' : G.streak >= 12 ? 'UNSTOPPABLE' : G.streak >= 6 ? 'RAMPAGE' : 'FLOW STATE';
    el.textContent = '×' + G.streak + '  ' + label;
    el.style.opacity = '1';
  }
}
