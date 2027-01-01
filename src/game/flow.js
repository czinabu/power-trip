// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Level and wave flow: startLevel, startWave, updateFlow, ability unlock gates.

import { chapterLooks, looksLess } from './look-unlocks.js';
import { forgeBefore, forgeAfter } from './armorer.js';
import { promotionBeat, KIT_CARD } from './promotion.js';
import { noteChapterCleared, takeRankCards, noteFork } from './profile.js';
import { attune } from './saber-bench.js';
import { autosave, saveAtClose } from './autosave.js';
import { endLock } from '../enemies/duel.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { clearFallen } from '../enemies/fallen.js';
import { clearGrenades } from '../enemies/grenades.js';
import { resetMandoMelee } from '../player/mando/melee.js';
import { startAtEase } from '../player/holster.js';
import { CFG } from '../data/config.js';
import { SCALE, heroScale } from '../data/coop.js';
import { heroesHere } from '../player/players.js';
import { LEVELS } from '../data/levels.js';
import { scene } from '../engine/renderer.js';
import { S } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';
import { V3 } from '../utils.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { resetTrooperKit } from '../player/trooper/kit.js';
import { shared, G, rockets, birds, detos, enemies, bolts, orbs, rings, vfx, player, isGunner, isTrooper, ownsPack } from '../state.js';
import { weaponUnlocked, RUN_KIT } from '../data/mando.js';
import { missionKit } from './armory.js';
import { tickArmory, clearArmory, armoryPending } from '../ui/armory-ui.js';
import { setHero } from '../player/hero.js';
import { playerPos, maxHp, maxStam } from '../player/helpers.js';
import { setStanceHud, switchStance, carryForms } from '../player/jedi/stance.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { damageEnemy } from '../enemies/damage.js';
import { spawnBoss } from '../boss/boss.js';
import { dropFinale } from '../boss/finale.js';
import { findClearSpawn, edgeSpawn } from '../world/collision.js';
import { buildArena } from '../world/arena.js';
import { spawnChampion, startEndlessWave, endlessWaveCleared } from './survival.js';
import { applyJetTier, payWaveClear, carryPowers } from './progression.js';
import { MANDO_AUTO, JEDI_AUTO } from '../data/store.js';
import { TROOPER_AUTO } from '../data/trooper-progression.js';
import { FORMS, DEFAULT_LOADOUT, RUN_LOADOUT, STARTING_FORMS, FORM_PATH } from '../data/forms.js';
import { FORCE_LEVELS, FORCE_MAX, RISEN, growthLine, FEATS, powerArrives, forceShare, forceReady, FORM_MASTERY, bestRanks } from '../data/force-level.js';
import { storyForceLevel } from './sandbox-unlocks.js';
import { zoneReached, storyCarries, loneMission, zoneFork, zoneDepth } from './zone-gate.js';
import { STANCES, stanceUnlocked } from '../data/stances.js';
import { queueAbilityCards, tickAbilityCards, clearAbilityCards, hasAbilityCard, abilityChoicePending, abilityCardsPending } from '../ui/ability-card.js';
import { queueForceToast, tickForceToast, clearForceToast, forceToastHolds } from '../ui/force-toast.js';
import { pickList, CARRY_KEY } from './equipped.js';
import { queueMeditation, formsTaught, carriedLoadout, tickMeditation, clearMeditation, openFormsWindow, tickFormsWindow, meditationPending } from './meditation.js';
import { chapterOrder, storyHero } from '../data/campaign.js';
import { closesFor, partyReady, guestHolds } from '../data/campaign-six.js';
import { knightCloses } from '../data/knight-road.js';
import { answer } from './choices.js';
import { openSkillTree } from '../ui/store-ui.js';
import { earnWavePoint, noteWavePoint, resetUpgrades, bringPractice, upToast } from './upgrades.js';
import { inCombat } from '../player/mobility.js';
import { showBanner } from '../ui/banners.js';
import { diffBossCheckpoint } from '../data/difficulty.js';
import { catchDarksaber } from '../player/mando/darksaber.js';
import { resetGrasp, graspOpen } from '../player/jedi/grasp.js';
import { resetAirCut } from '../player/jedi/aerial.js';
import { resetLeap } from '../player/jedi/leap.js';
import { hideThrownSaber, stowHandSaber } from '../player/jedi/force.js';
import { runInDue } from './run-in.js';
import { trooperFork } from './wardrobe.js';
import { clearSquad, trooperSquad, addSquadmate, noteGuests, carrying } from '../allies/squad.js';
import { dressAs } from './tavi-trial.js';
import { clearLesson } from './lesson.js';
import { planApprentice } from '../allies/apprentice.js';
import { clearDowned } from './revive.js';
import { playBossIntro } from './cutscene.js';
import { coopRun } from '../net/run.js';
import { resetReadout, beginWave } from './readout.js';
import { nextChapter, askAtClose, tickChoice, retryChapter, chapterAt } from './campaign.js';
import { clearHome } from './homecoming.js';
import { clearDawn } from './dawn.js';
import { clearDocks } from './docks.js';
import { clearQuiet, quietFirst } from './quiet.js';
import { clearInHand } from './in-hand.js';
import { clearAura } from './aura.js';
import { clearHeld } from './held.js';
import { startCalm } from './aftermath.js';
import { storyBeat, clearComms, commsBusy } from './story.js';
import { stageHolds } from '../ui/hud-stage.js';
import { setFoeLook } from '../enemies/look.js';
import { queueSecrets } from './secrets.js';
import { resetGunMoves } from '../player/gun-moves.js';
import { resetGunHeat } from '../player/mando/gunheat.js';
import { setPhase, homePhase } from './run-state.js';
import { fadeTo, liftFade, fadedOut, doorDark, holdPicture } from '../world/doorway.js';
import { resetMomentum } from '../player/mando/momentum.js';
import { gateOpen } from './pacing.js';
import { arrange, leanList } from './lineups.js';
import { SURGE } from '../data/pacing.js';
import { payoffBegin } from './payoff.js';
import { noteKeepsakes } from './keepsakes.js';
import { ceremonyAfter } from './ceremony.js';
import { closeRun } from './commendations.js';
import { resetPlans } from '../enemies/plans.js';

/* ============================================================
   LEVEL / WAVE FLOW
   ============================================================ */
// opts.at() picks where it arrives (default: anywhere on the edge ring) · opts.then(e) is handed the new foe
export function queueSpawn(typeName, opts){
  G.spawnQueue.push({ type: typeName, t: G.spawnQueue.length * 0.22, at: opts && opts.at, then: opts && opts.then });
}

// opts.level runs another level definition in place of LEVELS[idx] (the training grounds, game/tutorial.js; a story
// mission, game/mission.js, which also passes opts.mission; the sandbox, game/sandbox.js, with opts.sandbox);
// opts.retry restarts the level from its checkpoint after a death (see the CHECKPOINT note below); opts.resume keeps
// the build a loaded save put back (game/saves.js), even on level 1; opts.chapter: a campaign chapter (game/campaign.js)
// is starting, which keeps G.chapter (anything else leaves the chapters); opts.waves: [from, to] plays only that stretch
// of the level's waves (to is exclusive)
// the boss steps in after a beat; in a shared run it waits for both heroes to close their upgrade screens first
// phase: the one he comes back in on a retry (G.checkpoint.phase, noteBossPhase below)
function spawnBossWhenReady(still, ms, phase = 1){
  setTimeout(function go(){
    if (!still()) return;
    if (coopRun.live && (G.skillSelect || coopRun.guestPicking)) return void setTimeout(go, 500);
    spawnBoss(phase);
    playBossIntro();   // his entrance (game/cutscene.js): with the story's words in the campaign, without them anywhere else
  }, ms);
}
// called as any level but a hub's starts, before it builds (a hook, so this file needn't import its listeners)
// (a function's own list, not a const: a listener can register while this file is still loading, in an import cycle)
function runHooks(){ return runHooks.list || (runHooks.list = []); }
export function onRunStart(fn){ runHooks().push(fn); }
export function startLevel(idx, opts){
  const fresh = idx === 0 && !(opts && opts.resume);   // a brand-new campaign: reset the hero's build
  G.levelIdx = idx;
  if (!(opts && opts.chapter)){ if (!G.coopJoin) G.storyLed = false; G.chapter = -1; G.ngMuts = []; if (G.storyHero === 'six') G.storyHero = null; }   // (a chapter's NEW GAME+ mutators are set as it starts: game/campaign.js)
  clearComms();
  G.endless = false; G.mut = null;   // campaign — never in survival mode (startEndless re-flags after this)
  G.coopGuest = false;               // and not following a host's run until a join says so (startEndless)
  G.training = !!(opts && opts.training);
  G.mission = !!(opts && opts.mission);
  G.sandbox = !!(opts && opts.sandbox);
  G.hub = !!(opts && opts.hub);   // the hidden temple (game/hub.js): no foes, no waves, no run
  G.templeLinked = !!(G.hub && opts?.level?.templeLinked);
  G.templeStream = G.templeLinked ? opts?.level?.templeStream||null : null;
  G.zone = (opts && opts.zone) || null; G.zoneFallT = 0;   // an open zone (game/zone.js): a mission's kit, no objectives of its own, roaming fights
  clearLesson();   // (a lesson for Tavi: game/lesson.js)
  clearHeld(); clearInHand();   // (a scene your hands were in: game/in-hand.js)
  clearAura();
  clearHome(); clearDawn(); clearDocks(); clearQuiet();   // (the end of one of the three stories, if that is where this starts from: game/homecoming.js, game/dawn.js, game/docks.js)
  if (!G.hub) for (const fn of runHooks()) fn();   // a run setting off (the hub's welcome tour ends: game/hub-welcome.js), before this mode puts up a panel of its own
  setFoeLook(opts && opts.foeLook);   // a story mission's uniform for the foes it sends (enemies/look.js), or none
  G.squadCap = (opts && opts.squadCap) || 0;   // and the most squadmates its story has (allies/squad.js trooperSquad), or no cap
  const L = (opts && opts.level) || LEVELS[idx];
  // clear battlefield
  for (const e of enemies) removeEnemy(e);
  enemies.length = 0; clearFallen();
  clearSquad(); clearDowned();   // the squad and anyone downed don't carry into a new level (a mode calls its own squad in)
  planApprentice(opts);   // the Padawan, the foundling or the trooper's second: along for this one? (allies/apprentice.js; solo only)
  endLock();
  for (const b of bolts) scene.remove(b.mesh);
  bolts.length = 0;
  clearGrenades();
  G.flankUntil = 0; G.orderBusy = 0; resetPlans();
  for (const o of orbs) scene.remove(o.mesh);
  orbs.length = 0;
  for (const r of rings) scene.remove(r.mesh);
  rings.length = 0;
  for (const v of vfx){ if (v.mesh) scene.remove(v.mesh); if (v.light){ if (v.pooled) v.light.intensity = 0; else scene.remove(v.light); } }
  vfx.length = 0;
  if (shared.boss){ scene.remove(shared.boss.group); shared.boss = null; }
  dropFinale();   // (a final boss on a duellist's body went with the foes above: boss/finale.js)
  if (shared.bossLight) shared.bossLight.visible = false;
  document.getElementById('bosswrap').style.display = 'none';
  if (shared.saberProj){ hideThrownSaber(); shared.saberProj = null; stowHandSaber(false); }
  if (shared.offProj) hideThrownSaber();   // (Jar'Kai's left saber in flight on its own)
  for (const rk of rockets) scene.remove(rk.mesh);
  rockets.length = 0;
  G.spawnQueue.length = 0;
  // reset transient combat state
  player.slamming = false; player.slamWind = 0; player.slamBig = false; resetAirCut(); resetLeap();
  resetGrasp();
  player.doubleJumped = false;
  player.firing = false; player.trigHeld = false; player.guardDropT = 0; player.fireCd = 0; player.flaming = false; player.jetActive = false; player.boosting = false; player.meleeT = 0; player.lockOn = false;
  catchDarksaber(true);   // a thrown Darksaber goes back in the hand before the next fight
  player.darkT = 0; player.darkApplied = false; if (player.darksaberMesh) player.darksaberMesh.visible = false;
  player.zoom = false; player.scopeT = 0; player.aiming = 0; player.recoilKick = 0; player.stabT = 0; player.stabQ = false; player.stabCdT = 0; player.missileT = 0; player.heat = 0; player.overheat = false; player.ventT = 0;
  player.spin = 0; player.burstLeft = 0; player.burstQ = false; player.gunSlow = 1; player.beskarT = 0; player.beskarLockT = 0; player.beskarPose = 0;   // the repeater's spin, a carbine burst, the beskar parry
  resetGunHeat();   // every gun cold again (player/mando/gunheat.js)
  player.gadget = null;
  resetGunMoves();   // the guns' signature moves: a plant, a held breath, a charge, the tags (player/gun-moves.js)
  player.jet = player.jetMax;
  // a fresh campaign starts with the basic blasters; mid-campaign keep the equipped (if still unlocked)
  if (fresh || !weaponUnlocked(player.weapon)) player.weapon = G.hero === 'trooper' ? 'rifle' : 'single';
  resetTrooperKit();   // the trooper's frag charges (player/trooper/kit.js)
  player.grappleActive = null;
  for (const bd of birds) scene.remove(bd.mesh); birds.length = 0;
  for (const dt2 of detos) scene.remove(dt2.mesh); detos.length = 0;
  if (shared._grappleLine) shared._grappleLine.visible = false;
  dressAs(L);   // (Tavi's trial is played as Tavi: game/tavi-trial.js)
  setHero(G.hero);   // make sure the rig + HUD match the chosen hero on (re)start

  buildArena(L);
  queueSecrets();   // the story map's hidden holocrons, caves and meditation spots, placed once the hero stands in it (game/secrets.js)
  { const spot = findClearSpawn(0, shared.arenaHalf*0.5, CFG.player.radius + 1.0); playerPos().set(spot.x, 0, spot.z); }
  player.hp = maxHp();
  player.force = CFG.player.maxForce;
  player.vel.set(0,0,0);
  player.moveVel.set(0,0,0);
  player.atkT = 0;
  player.flip = null;
  player.queuedAtk = false;
  player.vis.rotation.set(0,0,0);
  player.vis.position.y = 0;
  player.stam = maxStam();
  player.exhausted = false; player.gbT = 0; player.guardTire = 0;
  document.getElementById('stamvig').style.opacity = '0';
  player.blockHeld = false;
  player.parryT = 0; player.parryLockT = 0;
  player.riposteT = 0;
  player.formDodge = null; player.stepGuardUntil = player.dashSoftUntil = 0; player.dodgeRun = 0; player.dodgeRunAt = player.formDodgeAt = player.aimedAt = player.lastHurt = player.lastStrikeT = -99; player.flowN = 0; player.flowLast = null;
  player.mantle = null; player.wallRun = null; player.wallRunUsed = false; player.landStagT = 0;   // parkour state
  player.jetCharges = null; player.dodgeKind = null;   // the Mando's air-dodge charges refill to full
  player.hang = null; player.ride = null; player.slideT = 0; player.sprinting = false; player._sprK = 0; player.sprintOn = true; player.strafeLatch = player.duelStrafe = player.duelStrafeOff = false; player.pivotT = 0; player.flinchT = 0; player.reelT = 0; player.reelFree = 0; player.thrown = null;
  player.lockTarget = null;
  resetMandoMelee();
  player.judgeT = 0;
  player.palmT = 0; player.palm = null; player.palmQueued = false; player.palmHold = null; player.wardHit = null; player.stompLandT = 0; player.pullStrikeT = 0; player.stomp = false;   // the holstered string (jedi/palm.js)
  startAtEase();   // every start: the blade out, the hilt on the belt, lit when foes close in (player/holster.js)
  player.judgeTargets = [];
  player.barrierT = 0;
  player.mendT = 0; player.dreadT = 0; player.drainT = 0; player.drainOn = null;
  player.cancelDR = 0; player.swingLock = 0; player.dashCharges = null; player.dashRecharge = 0; player.cancelRiposte = false;
  player.step = null; player.dashOpen = null; player.dodgeRunAt = -99;
  player.cds.mend = 0;
  // a lone mission and the sandbox hand out their kit up front; a run (a story's prologue too: a mission chapter that starts the
  // run is still the run) and the training grounds start on Form I
  const kitUpFront = (G.mission && G.chapter < 0) || G.sandbox;
  if (fresh) switchStance(kitUpFront ? 'niman' : STARTING_FORMS[0], true);
  setStanceHud();
  G.yaw = Math.PI;  // face arena center
  player.faceYaw = Math.PI;
  G.wave = G.waveFrom = (opts && opts.waves) ? opts.waves[0] : 0;
  G.waveEnd = (opts && opts.waves) ? opts.waves[1] : L.waves.length;
  G.streak = 0;
  document.getElementById('streak').style.opacity = '0';
  if (fresh){
    // fresh campaign — STARTING KIT only; the rest auto-unlocks or is bought with XP.
    //  Jedi: Saber + Block + Push + Dash (Pull auto-unlocks after wave 2).  Mando: Single blaster + weak jetpack +
    //  Brace (RMB) + Rocket (Dual auto-unlocks after wave 1, Flame after wave 2).
    G.unlocked = G.hero === 'jedi' ? { push: true, dash: true } : G.hero === 'trooper' ? {} : { rocket: true };
    G.stanceUnlocked = {};   // SHII-CHO is known from the start; the rest is learned (data/forms.js FORM_PATH). The training grounds add what the story has taught (game/tutorial.js)
    G.formFork = null; clearMeditation(); clearAbilityCards(); clearForceToast(); clearArmory();
    G.mandoKit = { ...RUN_KIT };   // the Mando's guns on 1 / 2: the blaster pistol alone, until the run hands out more (data/mando.js ARMORY_PATH)   // the run's Form VII choice; nothing left waiting from the last run
    // a run (campaign or survival) and the training grounds start on the forms the hero knows and grow (each lesson slots
    // its own: game/tutorial.js); the missions keep the old three (a mission then slots what its kit teaches)
    G.loadout = [...(kitUpFront ? DEFAULT_LOADOUT : RUN_LOADOUT)];
    G.waveTotal = -1; G.mandoChoiceShown = false;
    G.xp = 0; G.xpEarned = 0; G.skillPoints = 0; G.powerLv = {}; G.mastery = {}; G.seenTypes = {}; resetUpgrades();
    G.forceLevel = 1; G.formRank = {}; G.formUse = {}; G.formSince = {};   // the Jedi's Force Level and form mastery (data/force-level.js)
    bringPractice(); G.storyDepth = zoneDepth();   // (the ranks and the practice this hero has earned in any mode: game/practice.js; how deep their own story is, game/upgrades.js rankOpen)
    G.gunRank = {}; G.gunUse = {}; G.gunMoves = {};   // the gunners' gun mastery (data/gun-moves.js)
    G.boonOffer = null; G.boonPicked = false;
    player.up = freshUp();
    player.boon = {}; player.boons = {}; player.momentumStacks = 0; player.momentumT = 0; player.phoenixReady = false;   // ROGUELITE BOONS
    player.focus = 0; player.focusHitT = 0; player._focusTier = 0; player.flow = 0; player.flowReady = false; player._flowTier = 0; player.flowSig = null;   // FORCE FOCUS meter
    player.skills = {};
    G.skillPoints = 0; G.skillSpent = 0;
    // RUN STATS — drive the end-of-run summary + score. Reset only on a fresh campaign (idx 0).
    resetReadout();
    G.stats = { kills: 0, dmgTaken: 0, parries: 0, deflects: 0, perfectDodges: 0, flawless: 0, cleanWaves: 0, shotsFired: 0, shotsHit: 0, bestStreak: 0, bossKilled: false, startGt: G.gt, summary: null };
  }
  attune();   // the Jedi's kyber crystal: its small sidegrade on the run's numbers, never stacked (game/saber-bench.js)
  /* CHECKPOINT — a retry puts the run back where the level began: the same wave count, so the army isn't tougher
     and more elite for every death (enemy HP and elite odds climb with waveTotal). Died to the boss on Padawan or
     Knight → the retry goes straight to the boss instead of replaying all four waves, at the phase you had taken him to. */
  const cp = G.checkpoint, retry = !!(opts && opts.retry) && !G.training && !G.mission && !G.sandbox && !G.hub && cp && cp.idx === idx && (cp.ch == null || cp.ch === G.chapter);
  const bossRetry = retry && cp.boss;
  if (retry) G.waveTotal = bossRetry ? cp.bossWaveTotal : cp.waveTotal;
  else if (!G.training && !G.mission && !G.sandbox && !G.hub && !(opts && opts.sweep)){ G.checkpoint = { idx, ch: G.chapter, waveTotal: G.waveTotal, boss: false }; if (!G.endless) autosave('level'); }   // (a sweep on the way back to the menu is no checkpoint: its save would write over the one the run left)
  applyJetTier();   // size the jetpack to the current booster tier
  document.getElementById('xpval').textContent = (G.xp || 0);
  checkUnlocks();
  setPhase(homePhase(), 2.6, { enter: true });   // training, missions and the sandbox run their own steps, no waves
  { const [lvl, place] = L.name.split('—').map(t => t.trim());   // 'LEVEL 1 — TEMPLE STEPS' → tag + headline
    showBanner(place || lvl, L.sub, 2.6, place ? { kicker: lvl } : null); }
  if (bossRetry){
    G.wave = G.waveEnd; setPhase('bossfight', undefined, { enter: true, why: 'boss retry' });
    spawnBossWhenReady(() => G.mode === 'play' && G.levelIdx === idx && shared.levelPhase === 'bossfight' && !shared.boss && !shared.finale, 2600, cp.phase || 1);
  }
  if (!G.hub) trooperSquad();   // the ARC trooper's clones (allies/squad.js); the temple is peaceful, no squad
  // a story's guest fighters for a wave chapter (the ARC trooper's Hoth: a Jedi on the line), beside the squad and not
  // counted in it (a mission chapter's are game/mission.js's)
  noteGuests(opts && opts.guests);   // (both screens: a co-op guest draws them by name, allies/squad.js syncNetSquad; one joining
  // the host's chapter isn't G.coopGuest yet as it builds, opts.coopGuest: game/campaign.js, and calls in none of its own)
  if (opts && opts.guests && !G.coopGuest && !opts.coopGuest) opts.guests.forEach(d => addSquadmate(null, { def: d, cap: 99 }));
  if (G.chapter >= 0) openFormsWindow();   // a chapter's start: the three can be re-picked until its fight is on (meditation.js)
}
// a fresh run's numbers: no upgrade, skill, crystal or perk on them (a duel levels both fighters to these: game/duel-mode.js)
export const freshUp = () => ({ dmg: 1, forceRegen: 1, move: 1, knock: 1, parry: 0, lifesteal: 0, hpMax: 0, dashCdMult: 1, stamRegen: 1, maxStam: 0,
  atkSpeed: 1, dr: 0, blockStam: 1, riposte: 1, parryForce: 0,
  fireRate: 1, fuelEff: 1, flameDmg: 1, flameRange: 1, rocketDmg: 1, rocketR: 1, braceDR: 0, aim: 0, darksaber: false, abilityCostMul: 1,
  jetTier: 0, jetPow: 0.62, fjTier: 0, cellTier: 0, heatCap: 1, heatCool: 1 });
// after a death: restart this level from its checkpoint (the boss itself, if that's what killed you)
export function retryLevel(){ if (G.chapter >= 0) retryChapter(); else startLevel(G.levelIdx, { retry: true }); }
// a final boss has risen in his next phase (boss/finale.js): a fall from here on comes back to the start of it, and so does the save
export function noteBossPhase(p){ if (retryIsBoss()){ G.checkpoint.phase = p; autosave('boss phase'); } }
export function retryIsBoss(){ return !!(G.checkpoint && G.checkpoint.boss && G.checkpoint.idx === G.levelIdx && !G.endless && !G.training && !G.mission && !G.sandbox && !G.hub); }

/* ---------- HUD chip sync + AUTOMATIC unlocks (weapons/stances/jetpack) ---------- */
// [unlock-key, chip-id] — 'slam' uses ab-mslam to avoid colliding with the Jedi ab-slam.
// Abilities are PURCHASED in the XP store; these just reveal the matching HUD chip once owned.
const MANDO_GATED = [['grapple','ab-grapple'],['flame','ab-flame'],['rocket','ab-rocket'],['birds','ab-birds'],
                     ['deto','ab-deto'],['slam','ab-mslam'],['dark','ab-dark'],['dark','ab-dthrow'],['jetmissile','ab-missile'],['bacta','ab-bacta']];
const JEDI_GATED  = [['slam','ab-slam'],['throw','ab-throw'],['pull','ab-pull'],['judge','ab-judge'],
                     ['repulse','ab-repulse'],['barrier','ab-barrier'],['mend','ab-mend'],
                     ['dread','ab-dread'],['drain','ab-drain'],['lightning','ab-lightning']];
// the ARC trooper's chips (player/trooper/abilities.js): only what it owns; the Mando's stay hidden (styles/hud.css)
const TROOPER_GATED = [['scan','ab-scan'],['bshield','ab-bshield'],['ion','ab-ion'],['breach','ab-breach'],['artillery','ab-artillery'],['strafe','ab-strafe']];
export function syncTrooperChips(){
  for (const [key, id] of TROOPER_GATED){ const chip = document.getElementById(id); if (chip) chip.style.display = G.unlocked[key] ? '' : 'none'; }
}
export function syncMandoChips(){   // reveal exactly the ability chips the Mando owns
  if (isTrooper()){ syncTrooperChips(); return; }   // (the trooper's own: its Mando chips are hidden by styles/hud.css)
  for (const [key, id] of MANDO_GATED){
    const chip = document.getElementById(id);
    if (chip) chip.style.display = (key === 'dark' ? player.up.darksaber : G.unlocked[key]) ? '' : 'none';
  }
  const jet = document.getElementById('ab-jet'); if (jet) jet.style.display = ownsPack() ? '' : 'none';   // the jetpack: once the Armorer forges it (game/pack.js)
}
export function syncJediChips(){
  for (const [key, id] of JEDI_GATED){
    const chip = document.getElementById(id);
    if (chip) chip.style.display = G.unlocked[key] ? '' : 'none';
  }
}
// Weapons / stances / jetpack tiers unlock AUTOMATICALLY as the run deepens — no store, no choice. Abilities
// stay customised (the XP store). This keeps gear progression effortless and the build choices deliberate.
// closing: the chapter has just been won (game/campaign.js chapterCleared, the wave chapter's clear below): what it hands
// over is shown now, at its end, not as the next one opens. Its screens wait out the CHAPTER COMPLETE banner (bannerDelay).
// THE ARMORER FORGES THE JETPACK (the Mando's close of Act I, data/store.js 'jet1'): her beat (ui/force-toast.js), as the
// pack goes on his back (game/pack.js)
const PACK_FORGED = { kind: 'forge', lead: true, name: 'JETPACK', what: 'FORGED FROM THE COVERT\'S BESKAR',
  note: 'Hold SPACE to fly. It burns fuel in the air: land to refill.', covers: [] };
const PACK_LINE = { mando: 'VX-7 flew out of here with Rook. The next time something flies away from you, you follow.',
                    other: 'A Mandalorian is not meant to be held to the ground. Wear it. This is the Way.' };
const packForged = () => ({ ...PACK_FORGED, line: storyHero() === 'mando' ? PACK_LINE.mando : PACK_LINE.other });
export function checkUnlocks(bannerDelay, closing){
  // an ARRAY, not a single slot — two unlocks can share the same trigger (e.g. FORCE PULL + FAST FORM both land at
  // level0/wave2; Mando's FLAMETHROWER + WRIST ROCKET both land at stage0) and the old single-`announce` version
  // only ever showed the FIRST one found, leaving the other granted but silently un-announced — no banner, ever.
  const announce = [];
  let forceUp = 0, forceWas = 1, promoted = null;
  const storyClose = closing && G.chapter >= 0, closeId = storyClose ? (chapterOrder(G.actTwo)[G.chapter] || {}).id : null;
  const forging = storyClose && forgeBefore(closeId);   // the Mando's beskar: the piece this chapter forges (game/armorer.js)
  // YOUR SAVE COMES WITH YOU (game/zone-gate.js storyCarries): a lone mission, an arcade contract, a raid, survival and the
  // hub hand over everything this hero's own story has earned on top of what the mode itself hands out
  const carry = storyCarries(), story = (u) => carry && zoneReached(u);
  // a zone and a lone mission (game/zone-gate.js loneMission): the story's kit and nothing past it, whatever the mode's stage
  const storyOnly = !!G.zone || loneMission();
  if (isTrooper()){
    for (const u of TROOPER_AUTO){
      const reached = storyOnly ? zoneReached(u) : ((u.chapter && G.chapter >= 0) ? chapterClosed(u.chapter) : (G.waveTotal || 0) >= u.stage) || story(u);   // (an open zone: what this hero's story has handed out, game/zone-gate.js)
      if (!reached || u.has()) continue;
      if (G.hub) carrying(u.grant); else u.grant();   // (a peaceful hub: the clone it adds waits for the next fight)
      // a rank's order, at its chapter's close: it rides the promotion's ceremony (game/promotion.js), not a banner
      if (u.promo && storyClose && u.chapter === closeId) promoted = u;
      else announce.push(u.promo ? { ...u, kicker: 'ORDERS' } : u);
    }
    if (carry || storyOnly) carryPowers();   // (the powers its story has handed out, and the sides taken)
    syncTrooperChips();
  } else if (isGunner()){
    for (const u of MANDO_AUTO){
      // (`always`, the jetpack: in hand from the start outside the story, but the hub and the training grounds go by the
      // story, and the sandbox by its own panel: game/sandbox.js)
      const outside = (u) => u.always ? !G.hub && !G.training && !G.sandbox : (G.waveTotal || 0) >= u.stage;
      const reached = storyOnly ? zoneReached(u) : ((u.chapter && G.chapter >= 0) ? chapterClosed(u.chapter) : outside(u)) || story(u);   // the campaign: the chapter that hands it over (data/store.js)
      if (reached && !u.has()){
        u.grant();
        if (!u.always || (u.chapter && G.chapter >= 0)) announce.push(u);   // (on his back from the start outside the story: no card for it)
        // THE ARMORER FORGES THE JETPACK at the close of Act I: struck onto his back with the forge's beat, its card after
        if (u.key === 'jet1' && storyClose && u.chapter === closeId && !G.kitQuiet) queueForceToast(packForged());
      }
    }
    if (carry || storyOnly) carryPowers();
    syncMandoChips();
  } else {
    const meditates = formsTaught();
    const modeReached = (u) => (G.endless || (G.mission && G.chapter < 0)) ? (!u.story && (G.waveTotal || 0) >= u.stage)   // (a campaign chapter keeps the campaign's level/wave gates)
                                : (u.chapter && G.chapter >= 0) ? chapterClosed(u.chapter)           // a form or a power: the chapter that teaches it, at its close
                                : (G.levelIdx > u.level || (G.levelIdx === u.level && G.wave >= u.wave));
    const jediReached = (u) => storyOnly ? zoneReached(u) : modeReached(u) || story(u);   // (an open zone: what this Jedi's story has handed out, game/zone-gate.js)
    // THE FORCE LEVEL rides the same gates (data/force-level.js): a run only climbs; the training grounds and the sandbox
    // fight at the level the story has reached (the sandbox's slider overrides it). Set first: a power waits for its level
    // (a level the save carries in is in hand from the start, no rise to show for it: only the mode's own climb past it)
    const was = Math.max(G.forceLevel || 1, carry ? 1 + FORCE_LEVELS.filter(story).length : 1);
    G.forceLevel = storyOnly ? 1 + FORCE_LEVELS.filter(jediReached).length : (G.sandbox || G.training) ? storyForceLevel() : G.hub ? was : Math.max(was, 1 + FORCE_LEVELS.filter(jediReached).length);
    if (G.forceLevel > was && !G.sandbox && !G.training && !G.hub){ forceUp = G.forceLevel; forceWas = was; }
    if (forceUp && forceWas < powerArrives('grasp') && graspOpen()) announce.push({ key: 'grasp' });   // (Force Pull was mastered before he was strong enough to lift anybody: now he is)
    // FORM VII comes along too: the one this Jedi kept, or, with none on record, the one just picked for this mission
    if (carry && !G.formFork){
      const f = zoneFork() || (loneMission() && (pickList(CARRY_KEY) || []).find(id => id && FORMS[id].fork && zoneReached({ form: true, key: id })));
      if (f){ G.formFork = f; (G.stanceUnlocked = G.stanceUnlocked || {})[f] = true; }
    }
    for (const u of JEDI_AUTO){
      const reached = jediReached(u);
      if (!reached || u.has() || !forceReady(u.force)) continue;
      if (u.fork && !meditates) continue;   // Form VII is a choice: only a run that can stop to make it offers it
      u.grant(); announce.push(u);
    }
    if (carry || storyOnly) carryPowers();
    if (G.mission && G.chapter < 0) missionFormRanks();
    syncJediChips();
    setStanceHud();
  }
  // a Mando mission: the guns picked before the fight, else the best of what its kit hands out (game/armory.js)
  if (G.hero === 'mando' && G.mission && G.chapter < 0) missionKit();
  // a mission's forms come with its kit, already in hand: slot the best of them (no meditation, no fanfare)
  if (!isGunner() && G.mission && G.chapter < 0){
    carryForms(carriedLoadout());   // (chosen before the fight, ui/forms-ui.js, or anywhere since: game/equipped.js)
  }
  if (G.training || (G.mission && G.chapter < 0) || G.sandbox || G.hub || G.kitQuiet) return;   // (and a veteran's kit, handed over at once in Act IV: game/gate.js)   // (the temple: no fanfare either) the training grounds teach the starting kit, a mission and the sandbox hand out their kit up front: no fanfare
  // the Force Level rose (ui/force-toast.js): FORCE LEVEL N across the screen with a Force pulse round the hero, in play.
  // At a chapter's close, or with a power that has its own card, it leads: those screens open after the rise
  if (forceUp && (closing || G.endless)){
    const rise = forceRise(forceUp, forceWas);
    rise.lead = closing || announce.some(u => !u.form && hasAbilityCard(u));   // (a chapter's close: before its forms, its upgrade page and its picks too)
    queueForceToast(rise);
  }
  // your profile (game/profile.js): the chapter counts toward your rank, once a run; a rank it raises you to is its own card
  let rankCards = [], kept = [];
  if (storyClose){
    const id = closeId;
    closeRun();   // (a shared chapter: what each player did in it, for the upgrade page: game/commendations.js)
    G.profClosed = G.profClosed || {};
    if (id && !G.profClosed[id]){ G.profClosed[id] = true; noteChapterCleared(id); kept = [...noteKeepsakes(id), ...ceremonyAfter(id)]; }   // (and what the chapter leaves in your hands: game/keepsakes.js, game/ceremony.js)
    if (G.formFork) noteFork('f7', G.formFork);   // (Form VII's pick, kept on the profile)
    rankCards = takeRankCards();
  }
  if (storyClose){
    const looks = chapterLooks(closeId);   // its new looks (game/look-unlocks.js)
    // THE TROOPER'S PROMOTION: a ceremony with the order it brings (game/promotion.js); the kit ranks keep their card after it (but not one he is stood there wearing: game/corps.js)
    const promo = looks.find(u => /^promote-/.test(u.key)), rank = promo && promo.key.slice(8);
    const beat = rank && promotionBeat(rank, promoted);
    if (beat){ queueForceToast(beat); if (!KIT_CARD[rank] || rank !== 'captain' && trooperFork()) looks.splice(looks.indexOf(promo), 1); }
    else if (promoted) announce.push({ ...promoted, kicker: 'ORDERS' });
    // THE ARMORER FORGES: the Mando's new piece, struck on and worn now (game/armorer.js); its own card and look line go
    const forged = forgeAfter(forging);
    if (forged){
      queueForceToast(forged);
      rankCards = rankCards.filter(u => !forged.covers.some(k => u.key === 'part-mando-' + k));
    }
    announce.push(...looksLess(looks, forged ? forged.covers : []), ...rankCards);
    announce.unshift(...kept);   // (first: it is still the story talking)
  }
  if (G.cardUp){ heldUnlocks.push(...announce); return; }   // a chapter card is up: they wait for it to close (releaseUnlockBanners)
  if (closing && announce.length) shared.unlockHold = performance.now() + (bannerDelay || 0);   // (ui/ability-card.js, meditation.js, ui/armory-ui.js wait for it)
  announceUnlocks(announce, bannerDelay, closing);
}
// FORM MASTERY IS EARNED, NEVER HANDED OUT: a mode that carries the save in (a lone mission, an arcade contract, a raid,
// survival, the hub) fights each form at the best rank it has truly reached by fighting in it in any run (data/force-level.js
// bestRanks, the same record the training grounds and the sandbox read). How far the story has gone gives no ranks of its own.
export function missionFormRanks(){
  G.formRank = G.formRank || {};
  const best = bestRanks();
  for (const id of [...STARTING_FORMS, ...FORM_PATH.map(p => p.form)]){
    if (!FORM_MASTERY[id] || !(STARTING_FORMS.includes(id) || (G.stanceUnlocked && G.stanceUnlocked[id]))) continue;
    const r = Math.max(0, Math.min(3, best[id] || 0));
    if (r > (G.formRank[id] || 0)) G.formRank[id] = r;
  }
}
// what a Force Level's rise brought, for the powers and Force moves in hand, in the form in hand (ui/force-toast.js)
const FORCE_OWNED = { push: 'push', palm: null, pull: 'pull', grasp: 'pull', throw: 'throw', barrier: 'barrier', jslam: 'slam', mend: 'mend', judge: 'judge', repulse: 'repulse' };
const SHORT = { push: 'Push', palm: 'Strikes', pull: 'Pull', grasp: 'Grasp', throw: 'Saber Throw', barrier: 'Barrier', jslam: 'Jump Attack', mend: 'Mend', judge: 'Judgement', repulse: 'Repulse' };
// THE RISE before the Citadel (game/rise.js): every Jedi in it gets up at RISEN, and it is theirs from then on
export function riseInForce(){
  const was = G.forceLevel || 1; if (was >= RISEN || G.sandbox || G.training) return;
  G.forceLevel = RISEN; setStanceHud(); queueForceToast({ ...forceRise(RISEN, Math.max(2, was)), lead: true, now: true });
}
function forceRise(lv, was){
  const grew = Object.keys(FORCE_OWNED).filter(id => (!FORCE_OWNED[id] || (G.unlocked && G.unlocked[FORCE_OWNED[id]])) && growthLine(id, lv)).map(id => SHORT[id]);
  if (growthLine('jump', lv)) grew.push('Jump & Dash');
  if (lv > 1) grew.push('Guard');   // the blade's front and reach against fire (data/force-level.js GUARD_GROWTH)
  const form = STANCES[G.stance];
  return { lv, max: lv >= FORCE_MAX, first: was <= 1, grew, feat: FEATS[lv],
           form: form ? form.name.split(' —')[0] : '', blade: form ? form.blade : 0x5cc0ff, share: Math.round(forceShare() * 100) };
}
// a chapter of this run (by id) is behind the hero: the run is on a later chapter, or it has just closed (G.chapterClosed):
// what it hands out is granted and shown at its close, and its closing upgrade page offers its powers (data/store.js)
// (Six's story hands the Jedi's climb out at its own chapters: data/campaign-six.js CLOSES)
const chapterPos = (id) => { const own = storyHero() === 'six' ? closesFor(id) : answer('cross') === 'went' && storyHero() === 'jedi' ? knightCloses(id) : id; return chapterOrder(G.actTwo).findIndex(c => c.id === own); };
// ACT IV (game/gate.js) is played by heroes who have finished a story: every chapter of the three is behind them
export function chapterClosed(id){ const at = chapterPos(id); if (at < 0 && G.chapter >= 0 && storyHero() === 'gate') return true;
  if (at < 0 && G.storyLed && G.chapter >= 0 && storyHero() === 'six') return guestHolds(id, chapterOrder(G.actTwo).filter((c, i) => partyReady(c) && (i < G.chapter || i === G.chapterClosed)).length);   // (a guest in Six's story)
  return at >= 0 && (G.chapter > at || (G.chapter === at && G.chapterClosed === at)); }
// ...and it is the one that just closed (the upgrade page marks what it taught as NEW)
export function chapterJustClosed(id){ const at = chapterPos(id); return at >= 0 && G.chapter === at && G.chapterClosed === at; }
// unlocks that landed while a chapter card was up (game/campaign.js), announced once it closes
const heldUnlocks = [];
export function releaseUnlockBanners(){ announceUnlocks(heldUnlocks.splice(0), 1200); }
function announceUnlocks(announce, bannerDelay, closing){
  // a learned form isn't a banner: it's a moment of meditation, where the hero can re-slot the loadout (meditation.js)
  const forms = announce.filter(u => u.form);
  if (forms.length) queueMeditation(forms.map(u => u.key));
  announce = announce.filter(u => !u.form);
  // an ability with a card (data/ability-cards.js) gets its own small screen; the rest keep the banner
  queueAbilityCards(announce.filter(hasAbilityCard));
  announce = announce.filter(u => !hasAbilityCard(u));
  // a chapter's close: its upgrade page waits until the last banner has had its beat (it hides the banner when it opens)
  if (closing && announce.length && shared.levelPhase === 'chapterdone') shared.phaseT = Math.max(shared.phaseT, (bannerDelay || 0) / 1000 + announce.length * 3.2);
  announce.forEach((u, i) => {
    setTimeout(() => { if (G.mode !== 'play') return;
      showBanner(u.name, u.sub != null ? u.sub : /^HOLD /.test(u.hud) ? '' : 'PRESS', 3.0, { kicker: u.kicker || 'UNLOCKED', key: u.hud });
      MUSIC.unlockSting(); S.reward(1);
    }, (bannerDelay || 0) + i * 3200);   // stagger 3.2s apart (just past the 3.0s display dur) so each gets its own beat
  });
}

// A LONG wave is split in two with a deliberate lull: the first half spawns as usual, and once it is cleared the rest
// is held for LULL seconds behind a "SECOND WAVE" beat (updateFlow). Call it right after queueing a wave's foes.
export const LULL = 3.6;
export function splitWaveWithLull(fromIdx){
  const q = G.spawnQueue, n = q.length - fromIdx;
  if (n < 6) return;
  let at = fromIdx + Math.ceil(n / 2);
  while (at < q.length - 1 && q[at].gate === q[at - 1].gate) at++;   // (between two surges, not through one)
  if (q[at].gate === q[at - 1].gate) return;
  for (let i = at; i < q.length; i++) q[i].held = true;
  q.splice(at, 0, { type: '__lull', barrier: true, t: 0, hold: LULL });
}

// A wave for a party: about half a wave more foes for each extra hero, drawn from the same mix (so the types stay as authored).
// Solo (one hero here) returns the list as it is. The host runs every wave, so a guest's browser never gets here.
export function partyWave(list){
  const extra = Math.round(list.length * (heroScale(SCALE.waves, heroesHere()) - 1));
  for (let i = 0; i < extra && list.length; i++) list.push(list[(Math.random() * list.length) | 0]);
  return list;
}

/* THE SURGES: a wave comes as about three, each a set of line-ups (game/lineups.js), the hardest last. The next one steps
   in when the last is thinned out, sooner for a hero who clears it fast, and after a few seconds whatever happens
   (data/pacing.js SURGE, game/pacing.js gateOpen). tight 0…1: how far a deep survival wave closes the gaps. */
export function dealSurges(list, tight = 0){
  const sets = arrange(list, Math.min(3, Math.max(1, Math.floor(list.length / 4)))), k = 1 - SURGE.tight * tight;
  sets.forEach((set, i) => {
    const last = i > 0 && i === sets.length - 1, before = i ? sets[i - 1].length : 0;
    const gate = { k: i, open: i === 0, t: 0, min: SURGE.min * k, max: (last ? SURGE.lastMax : SURGE.max) * k, need: Math.max(1, Math.round(before * (last ? SURGE.last : SURGE.left))) };
    set.forEach((type, j) => G.spawnQueue.push({ type, t: 0.2 * (j + 1), gate }));
  });
}

export function startWave(){
  const L = LEVELS[G.levelIdx];
  const w = L.waves[G.wave];
  // flatten the wave into a list; dealSurges puts it in line-ups, so each surge is a mix that works together
  let list = [];
  for (const tn in w) for (let i = 0; i < w[tn]; i++) list.push(tn);
  list = leanList(list, { objective: G.wave - (G.waveFrom || 0) });   // (more guns for a gunner, more blades for a Jedi: data/lineups.js LEAN)
  partyWave(list);
  const q0 = G.spawnQueue.length;
  dealSurges(list);
  if (L.lullWaves && L.lullWaves.includes(G.wave)) splitWaveWithLull(q0);   // the longest campaign waves breathe halfway
  setPhase('fighting');
  G.waveHits = 0; G.waveDmg = 0;   // how cleanly this wave is fought (payWaveClear)
  beginWave('L' + (G.levelIdx + 1) + ' · WAVE ' + (G.wave + 1));
  G.waveTotal++;   // cumulative wave count drives Mando ability unlocks
  showBanner('', waveLine(), 1.5);
  MUSIC.waveSting();
  checkUnlocks(1600);
  storyBeat('wave', { n: G.wave - (G.waveFrom || 0) });   // the chapter's line for this wave, if it has one (game/story.js)
}
// 'WAVE 2 / 4', counted within the chapter's stretch of the level
const waveLine = () => 'WAVE ' + (G.wave - (G.waveFrom || 0) + 1) + ' / ' + ((G.waveEnd ?? LEVELS[G.levelIdx].waves.length) - (G.waveFrom || 0));
const chapterEnds = () => G.wave >= (G.waveEnd ?? LEVELS[G.levelIdx].waves.length);
const bossDue = (L) => L.boss && (G.waveEnd ?? L.waves.length) >= L.waves.length;

// a campaign wave is cleared: its XP and a second wind (also what a co-op guest does when the host's wave ends, and a
// mission chapter's close, game/campaign.js)
export function chapterRewards(){ campaignWaveRewards(); }
function campaignWaveRewards(){
  MUSIC.clearSting();
  payWaveClear(140 + (G.waveTotal + 1) * 28);   // WAVE CLEAR — the main XP source (more for a clean wave), scales as the run deepens
  // a real second wind on each wave clear — a meaningful patch-up + a Force / jetpack top-off
  if (player.hp > 0 && player.hp < maxHp()){
    const healed = Math.min(maxHp() - player.hp, Math.round(maxHp() * ((player.boon && player.boon.secwind) ? 0.68 : 0.38)));   // SECOND WIND boon heals extra
    player.hp += healed;
    const pp0 = playerPos();
    floater(V3(pp0.x, 1.0, pp0.z), '+' + healed, '#7bffae');
    burst(V3(pp0.x, 1.2, pp0.z), 0x7bffae, 12, 5, 4);
  }
  player.force = CFG.player.maxForce;                                       // top off the Force
  if (isGunner()) player.jet = Math.min(player.jetMax, player.jet + player.jetMax * 0.6);   // refuel the jetpack
}

/* CO-OP CAMPAIGN (net/foes.js) — the host runs the level's waves; a guest follows. Joining puts the guest on the host's
   level (their build starts from the kit that wave count earns); each wave and level change after that follows the host. */
export function startCoopCampaign(lv, wave, waveTotal){
  payoffBegin('c');   // (what this run pays, for its results: game/payoff.js)
  startLevel(0);   // a full fresh setup (kit, build, stats)
  G.waveTotal = waveTotal;
  if (lv > 0) startLevel(lv, { resume: true });   // the same level as the host, keeping that build
  G.coopGuest = true; G.coopWasGuest = true; G.coopJoin = false;
  G.wave = wave; setPhase('between', 0, { sync: true });
  checkUnlocks();
  showBanner('CO-OP CAMPAIGN', 'Fighting alongside the host.', 3.0);
}
// the host's wave began (campaign): this browser's wave banner and readout
export function coopCampaignWave(wave, waveTotal){
  G.wave = wave; G.waveTotal = waveTotal;
  setPhase('fighting', undefined, { sync: true }); G.waveHits = 0; G.waveDmg = 0;
  beginWave('L' + (G.levelIdx + 1) + ' · WAVE ' + (wave + 1));
  showBanner('', waveLine(), 1.5);
  MUSIC.waveSting();
  checkUnlocks(1600);
}
// the host's wave is down (campaign): this browser's own clear bonus and skill point, and its upgrade page at the chapter's close
export function coopCampaignCleared(){
  const L = LEVELS[G.levelIdx];
  G.wave++;
  campaignWaveRewards();
  earnWavePoint();
  setPhase('between', undefined, { sync: true });
  if (chapterEnds() && !bossDue(L)){
    G.chapterClosed = G.chapter; showBanner(G.chapter >= 0 ? 'CHAPTER COMPLETE' : 'AREA CLEARED', 'The Force flows onward.', 1.6);
    if (G.chapter >= 0){ checkUnlocks(1600, true); saveAtClose(); }   // what the chapter hands over, at its end (each screen waits for the upgrade page), and saved there
    openSkillTree();
  }
  else noteWavePoint();
}

/* THE ROAD ON: the next chapter (or level) is built under the old place's last picture, and wiped on over it (ui/wipe.js),
   so the build's hold is never seen and the new one doesn't pop in. A chapter that walked through a doorway is already dark
   (world/doorway.js); any other keeps its picture up. The new arena wipes it off as it's built (world/arena.js
   resetDoorway), under the next chapter's briefing card. A story's choice or Act II's pick comes up over the black, and
   the build after it lifts it; anything that builds nothing lifts it here. */
const DARK_IN = 0.55;
function onTheDark(go){
  const run = () => {
    go();
    if (fadedOut() && !G.cardUp && !G.skillSelect) liftFade();   // (nothing was built: don't leave the screen black)
  };
  if (fadedOut() || doorDark() || G.coopGuest){ run(); return; }
  const held = holdPicture(), dark = held ? 60 : DARK_IN * 1000;   // (no picture to keep: the old fade to black)
  if (!held) fadeTo(1, DARK_IN);
  const t0 = performance.now();
  (function wait(){
    if (G.mode !== 'play'){ liftFade(); return; }   // (left for the menu meanwhile)
    if (G.paused || performance.now() - t0 < dark + 60) return void setTimeout(wait, 60);
    run();
  })();
}

export function updateFlow(dt){
  tickChoice(dt);   // the story choice a chapter ends on, before whatever else its close has to show (game/campaign.js)
  tickMeditation();   // a learned form waits for the screens in front of it to close (meditation.js)
  tickFormsWindow(inCombat, upToast);   // the three can be re-picked until the chapter's (or survival wave's) fight is on (meditation.js)
  tickAbilityCards();   // so does a new ability's card (ui/ability-card.js)
  tickForceToast();   // and a Force Level's rise, until the dialogue and the fight are over (ui/force-toast.js)
  tickArmory();   // a new gun for a full slot: choose which to carry, after its card (ui/armory-ui.js)
  if (G.coopGuest) return;   // the host runs this run's spawns and waves: net/foes.js tells this browser what they did
  // the lull: once the first half of a long wave is down, hold the rest behind a short beat, then release it
  const bar = G.spawnQueue.find(s => s.barrier);
  if (bar && !G.spawnQueue.some(s => !s.barrier && !s.held) && !enemies.some(e => !e.dead && !e.t.beast && !e.converted)){
    if (!bar.began){
      bar.began = true;
      showBanner('', 'SECOND WAVE', bar.hold);
      MUSIC.waveSting();
      player.force = CFG.player.maxForce;
    }
    bar.hold -= dt;
    if (bar.hold <= 0){ G.spawnQueue.splice(G.spawnQueue.indexOf(bar), 1); for (const s of G.spawnQueue) s.held = false; }
  }
  // the next surge of a wave waits at its gate until the last is out and thinned
  const next = G.spawnQueue.find(s => s.gate && !s.held);
  if (next && !next.gate.open){ let up = 0; for (const e of enemies) if (!e.dead && !e.t.beast && !e.converted) up++; gateOpen(next.gate, dt, up); }
  // drain spawn queue → spawn at arena edge
  for (let i = G.spawnQueue.length-1; i >= 0; i--){
    const s = G.spawnQueue[i];
    if (s.barrier || s.held || (s.gate && !s.gate.open)) continue;
    s.t -= dt;
    if (s.t <= 0){
      if (s.type === 'warbringer') spawnChampion();   // a campaign mid-boss — picks its own arena-edge spot
      else {
        spawnEnemy(s.type, s.at ? s.at() : edgeSpawn(0.75, 0.92, 0.8));   // a clear spot on the edge ring (never inside cover or a hazard)
        if (s.then) s.then(enemies[enemies.length - 1]);
      }
      G.spawnQueue.splice(i,1);
    }
  }
  shared.phaseT -= dt;
  const L = LEVELS[G.levelIdx];
  // a shared run waits in the lull until both heroes have closed their upgrade screens
  const holdForPicks = (coopRun.live && (G.skillSelect || coopRun.guestPicking)) || abilityChoicePending();   // (and a pick still to make: ui/ability-card.js)
  // a SCENE doesn't change (the upgrade page at a chapter's close, the road on to the next) while this hero still has the
  // pop-ups the fight left to see: a new power's card, a learned form, a found gun. They come up in the lull after the
  // fight (net/foes.js holdPopups), over the dark of a doorway too. In co-op each guest's count as theirs (net/waits.js)
  const popups = abilityCardsPending() || meditationPending() || armoryPending();
  const holdScene = holdForPicks || popups;
  // (the chapter's close opens this hero's upgrade page without waiting for a partner's: everyone picks at once, and the
  // road on ('travel') waits for them all, on the waiting card: ui/waiting.js)
  // (and a chapter that walks straight into its trial stops for none of it: game/run-in.js)
  const straight = runInDue();
  if ((shared.levelPhase === 'between' && holdForPicks) || (shared.levelPhase === 'travel' && holdScene && !straight)) shared.phaseT = Math.max(shared.phaseT, 1.4);   // a beat after the last screen closes
  if (shared.levelPhase === 'between' && shared.phaseT <= 0 && !holdForPicks){
    if (G.endless) startEndlessWave(); else startWave();
  } else if (straight && shared.levelPhase === 'chapterdone' && shared.phaseT <= 0 && !shared.askFirst && !G.skillSelect){
    setPhase('travel', 0);
  } else if (shared.levelPhase === 'chapterdone' && shared.phaseT <= 0 && !shared.askFirst && !G.skillSelect && !abilityChoicePending() && (!popups || shared.phaseT < -40) && !forceToastHolds() && ((!commsBusy() && !stageHolds()) || shared.phaseT < -14)){   // a chapter's close (game/campaign.js): its last line said, its card read (ui/hud-stage.js), its choice made and its Force Level's rise up (ui/force-toast.js), then its quiet scene, if it has one (game/quiet.js), then the upgrade screen
    if (quietFirst()) return;
    setPhase('travel', 1.6);
    openSkillTree();
  } else if (shared.levelPhase === 'travel' && shared.phaseT <= 0 && (straight || !holdScene)){
    setPhase('idle');
    if (straight) nextChapter(); else onTheDark(() => { if (G.chapter >= 0) nextChapter(); else startLevel(G.levelIdx + 1); });
  } else if (shared.levelPhase === 'fighting'){
    let hostiles = 0;
    for (const e of enemies) if (!e.converted && !e.t.beast) hostiles++;
    if (hostiles === 0 && G.spawnQueue.length === 0){
      for (const e of enemies) if (!e.dead && !e.t.beast) damageEnemy(e, 9999, V3(0,0,1), 6);   // converted expire with the wave
      if (enemies.some(e => !e.t.beast)) return;
      if (G.endless){ endlessWaveCleared(); return; }   // survival has its own clear/escalation path
      G.wave++;
      campaignWaveRewards();
      earnWavePoint();   // a skill point for the clear (game/upgrades.js); it is spent when the chapter ends
      if (!chapterEnds()){
        setPhase('between', 2.2);
        player.force = CFG.player.maxForce;
        noteWavePoint();   // no screen mid-chapter: a note in the corner, and the fight goes on
      } else if (bossDue(L)){
        noteWavePoint();
        setPhase('bossfight');
        if (G.checkpoint){ G.checkpoint.boss = diffBossCheckpoint(); G.checkpoint.bossWaveTotal = G.waveTotal; if (!G.endless) autosave('boss checkpoint'); }
        showBanner('', (G.chapter >= 0 && chapterAt(G.chapter).comes) || '...something approaches.', 2.4);   // (comes: a story whose last foe has been in sight all along)
        storyBeat('boss');
        spawnBossWhenReady(() => G.mode === 'play' && !shared.boss && !shared.finale, 2400);
      } else {
        // LEVEL CLEARED — the chapter's upgrade page opens (its skill points + a chance to shop), then the
        // 'travel' beat runs out on sim time (frozen while the overlay is up) and the next world loads.
        showBanner(G.chapter >= 0 ? 'CHAPTER COMPLETE' : 'AREA CLEARED', 'The Force flows onward.', 1.6);
        if (G.chapter >= 0){ G.chapterClosed = G.chapter; storyBeat('clear', { brisk: true }); askAtClose(); if (!startCalm()) setPhase('chapterdone', 2.2); checkUnlocks(1600, true); saveAtClose(); }   // (a chapter: the voice's last word first, and the calm after the hold: game/aftermath.js)
        else { setPhase('travel', 1.6); openSkillTree(); }
      }
    }
  }
  // bossfight phase: boss drives its own flow (adds from summon use the same queue)
}
