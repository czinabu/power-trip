// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Entry point: imports every module in the original load order, then runs the main loop (tick) and exposes window.GAME.

import './engine/fastmath.js';     // first of all: a fast Math.hypot (engine/fastmath.js)
import { SALUTES, SALUTE, FOE_SALUTE } from './data/salutes.js';
import './ui/crash-report.js';     // the net under everything after it: an error is caught and can be reported (ui/crash-report.js)
import './engine/save-files.js';   // before anything reads localStorage: the active save file's keys (engine/save-files.js)
import './ui/boot.js';   // first: the loading screen hears that the game's code is in (ui/boot.js)
import './engine/photo-keys.js';   // photo mode hears every key before anyone while it is up (engine/photo-keys.js)
import './engine/rebind.js';   // the player's own keys: its listeners are the first on the window (engine/rebind.js)
import './flight/keys.js';   // ...and the hands on a ship's stick right behind them: while she is flown the fight's keys never hear a press (flight/keys.js)
{ const bv = document.getElementById('buildver'); if (bv && typeof __BUILD_LABEL__ !== 'undefined') bv.textContent = __BUILD_LABEL__; }   // build label on the main menu (vite.config.js)
import { BLADE_U } from './fx/blade-glow.js';
import { switchWeapon, beskarPress } from './player/mando/weapons.js';
import { setKit, grantGun } from './game/armory.js';
import { heroAim, aimFrom, crosshairPoint, inAim, bossInAim, lastAim } from './player/aim.js';
import { CFG } from './data/config.js';
import { STANCES } from './data/stances.js';
import { ENEMY_TYPES } from './data/enemies.js';
import { LEVELS } from './data/levels.js';
import { BOSS_CFG, BOSS_MANDO } from './data/bosses.js';
import { camera, composer, renderer, scene, drawFrame } from './engine/renderer.js';
import { links } from './engine/links.js';
import { cycleQuality, qualityGovernor, frameStart, resolutionInfo, setOnStand } from './engine/quality.js';
import './engine/hitches.js';   // ?hitches: a recorder of late frames (nothing at all without it)
import { audioInit } from './audio/sfx.js';
import { MUSIC } from './audio/music.js';
import { updateAudio } from './audio/director.js';
import { bindWalls, spaceInfo } from './audio/space.js';
import './utils.js';
import { updateParticles } from './fx/particles.js';
import { updateRide, roadBuilt } from './speeder/drive.js';
import { updateFree } from './speeder/free.js';
import { updateRaids } from './speeder/raiders.js';
import './speeder/mates.js';   // (whoever rides with you)
import { SPEEDER } from './speeder/for-tests.js';
import './fx/floaters.js';
import {
  shared, G, rockets, enemies, bolts, rings, pillars, solids, hazardZones, keys, player
} from './state.js';
import { MANDO, MANDO_WEAPONS } from './data/mando.js';
import './fx/lights.js';
import './engine/prewarm.js';
import './player/mesh.js';
import { refreshWorn } from './game/wardrobe.js';
import { portraitNow } from './ui/portrait.js';   // your own hero on the loading screen
import { loadInto, nothingToSee } from './ui/loading.js';
import { setHero, pickWho } from './player/hero.js';
import { updateTrail, trailInfo, TRAIL_TUNE } from './fx/trail.js';
import { stance } from './player/helpers.js';
import { switchStance } from './player/jedi/stance.js';
import { updateJudgeFX } from './player/jedi/judgement-fx.js';
import './enemies/mesh.js';
import { enemyHpScale, ELITES, eliteChance } from './enemies/elites.js';
import { bomberExplode } from './enemies/specials.js';
import { spawnEnemy } from './enemies/spawn.js';
import { damageEnemy } from './enemies/damage.js';
import { updateEnemies } from './enemies/ai.js';
import { updateBolts, updateOrbs, fireBolt } from './enemies/bolts.js';
import { updateGrenades, grenades, pushGrenades, throwGrenade } from './enemies/grenades.js';
import { RAMP, TROOP_MELEE, TROOP_FIRE, PINCER, ORDERS, GRENADE, LUNGE } from './data/tactics.js';
import { tacticsRamp } from './enemies/tactics.js';
import './boss/light.js';
import { updateVents, updateBarrels, hazardContains, updateHazardZones } from './world/hazards.js';
import { updateLoose } from './world/loose.js';
import { spawnBoss, damageBoss, bossStagger, updateBoss, updateRings } from './boss/boss.js';
import { updateFinale, finaleMove, spawnFinale } from './boss/finale.js';
import { startGear } from './enemies/beskar.js';
import { startCast } from './enemies/foe-cast.js';
import { lastBlowNow, lastBlowState } from './boss/last-blow.js';
import * as VEXIS_ROOM from './boss/vexis-room.js';
import * as VEXIS_STORM from './boss/vexis-storm.js';
import { orderInfo } from './boss/marshal-order.js';
import { reachState } from './boss/order-reach.js';
import { gateInfo } from './boss/kharel-gate.js';
import { skyInfo } from './boss/magistrate-sky.js';
import * as ATMOS from './world/atmosphere.js';
import * as VEXIS_NUM from './data/vexis-room.js';
import { FOCUS, focusTier, focusDmgMul, focusRegenMul, addFocus, updateFocus } from './player/jedi/focus.js';
import { tryAttack, applySwingDamage } from './player/jedi/combat.js';
import { cutHeight } from './player/jedi/cutaim.js';
import {
  castGesture, saberThrow, forcePush, forceSlam, updateSaberThrow, forceRepulse, forceBarrier, forceMend
} from './player/jedi/force.js';
import { updateVFX } from './fx/vfx.js';
import './player/movement.js';
import './world/collision.js';
import { updateRockets, updateBirds, updateDetos, updateGrapple } from './player/mando/gadgets.js';
import { detos } from './state.js';
import { updatePairings } from './player/mando/pairings.js';
import { updateBurning } from './enemies/burning.js';
import { mandoWeapon, spawnBlasterBolt, hitMarker } from './player/mando/weapons.js';
import './player/mando/darksaber.js';
import { hurtPlayer } from './player/damage.js';
import { updatePlayer } from './player/update.js';
import './world/arena.js';
import './world/textures.js';
import { updateAmbient } from './fx/ambient.js';
import { stepWind, gust, setBreeze } from './fx/wind.js';
import { updateScorch } from './fx/scorch.js';
import { updateFallen, clearFallen, mostFallen, FALLEN_NOW } from './enemies/fallen.js';
import { groundAt } from './world/collision.js';
import { RAG } from './data/ragdoll.js';
import { updateSevered, scarBody, severLimbs, applyCuts, placeAt, clearSevered } from './enemies/scars.js';
import './world/arenas/temple.js';
import './world/arenas/foundry.js';
import './world/arenas/plains.js';
import { queueSpawn, startLevel, checkUnlocks, startWave, updateFlow } from './game/flow.js';
import { startTutorial, updateTutorial, trainOnLesson, skipStep, trainingProgress, lessonList, openLessonBoard } from './game/tutorial.js';
import { startCampaign, campaignWon, startChapter, nextChapter, chapters } from './game/campaign.js';
import { startMission, updateMission, skipObjective, missionState, missionLine, holdingHere, missionChecklist, objectiveTarget, retryMission } from './game/mission.js';
import { twistState } from './game/twists.js';
import { walkerState, walkerSkipStep } from './game/walker.js';
import { chaseState } from './game/zone-chase.js';
import { startSandbox, updateSandbox, sandboxSpawn, sandboxClear, setSandboxKit, sandboxKitAll, sandboxFront } from './game/sandbox.js';
import {
  enemyDmgScale, genEndlessWave, spawnChampion, startEndless, startEndlessWave
} from './game/survival.js';
import { MUTATORS } from './data/mutators.js';
import { SKILLS } from './data/skills.js';
import { nextStoreGoal, buyPower } from './game/progression.js';
import { trainAbility, masteryNext, earnWavePoint } from './game/upgrades.js';
import { abil, MASTERY_JEDI, MASTERY_MANDO } from './data/mastery.js';
import { ENDLESS_POWERS } from './data/store.js';
import { openSkillTree } from './ui/store-ui.js';
import { BOONS, BOON_BY_ID } from './data/boons.js';
import { rollBoons, pickBoon } from './game/boons.js';
import { endRun } from './game/summary.js';
import './ui/banners.js';
import './ui/threats.js';
import { updateHud } from './ui/hud.js';
import { objectiveInfo, holdObjectiveView, renderObjectiveView } from './ui/objective-view.js';
import { setOverlayState, hubLaunch } from './ui/menus.js';
import './ui/roadmap.js';   // the ROADMAP panel (its button on the main menu)
import './ui/codex-ui.js';   // the CODEX page: everyone met (its button on the main menu and pause)
import './ui/forms-ui.js';   // the FORMS page: before the fight (BEGIN) and on the pause screen
import { showcaseActive, renderShowcase, leaveShowcase } from './ui/showcase.js';
import { bootFrame } from './ui/boot.js';
import './ui/customizer.js';
import './data/difficulty.js';
import './engine/input.js';
import { mouseFrame } from './engine/mouse-clean.js';
import { watchView, viewReport } from './engine/view-log.js';
import './engine/gamepad.js';
import { updateCamera, resetCameraRig, duelFoe, playLens } from './engine/camera.js';
import { KC, killCam, killCamOn } from './engine/killcam.js';
import { updateCharFade, charFadeState, CHAR_SEE } from './world/charfade.js';
import { updateCutscene } from './game/cutscene.js';
import { stepFoeFigures } from './game/foe-figure.js';
import { updateBarks } from './fx/barks.js';
import { SEE } from './world/ink.js';
import { NAV, buildNav, updateNav, navSteer, navDist, navRoute, navClearance } from './enemies/nav.js';
import { foeType, setFoeLook } from './enemies/look.js';
import { factionOf, FACTIONS } from './data/factions.js';
import { trapInfo } from './enemies/ways/trapper.js';
import { netted } from './player/netted.js';
import { WAYS } from './data/ways.js';
import { DUEL, PERFECT, FOE_CUTS, FOE_STRINGS, DUEL_PROFILES, MANDO_MELEE } from './data/duel.js';
import * as BINDS from './data/binds.js';
import { LOCK, startLock, endLock, duelDefend, duelRec, netProfile, netGuardHit, chainNext, eliteRamp, lockPush, baitGuards } from './enemies/duel.js';
import { guardMeets, guardState } from './player/jedi/guardline.js';
import { pvpOn } from './game/pvp-rules.js';
import { foeBlade, bossBlade, contactPoint } from './player/jedi/clash.js';
import { bladeSegment, farBladeSegment, offBladeSegment } from './player/jedi/bladehit.js';
import { partnerLines } from './net/partner-fx.js';
import { updateCoop, partnerShown, partnerInfo, partnerMate } from './net/partner.js';
import { updateApprentice } from './allies/apprentice.js';
import { farShadows } from './engine/far-shadow.js';
import { allies, updateSquad, updateSquadHud, squadWanted, spawnSquad, addSquadmate, dismissSquadmate, squadOrder, hurtAlly, giveOrder, squadOrderName, squadFormation, grenadeLeft, duelRingOn, squadStance, setSquadStance, engageCode, orderLabel } from './allies/squad.js';
import { aimed, bestFor, onPost } from './allies/stations.js';
import { updateWheel, wheelOpen } from './allies/wheel.js';
import { downed, heroCanGoDown } from './game/revive.js';
import { updateComms, clearComms, commsBusy, storyBeat, comms } from './game/story.js';
import { updateHearing } from './game/hear.js';
import { placeStrip, facesNow } from './game/say-place.js';
import './enemies/lamps.js';   // the troops' little lights, in one draw
import './ui/body-flags.js';   // what is up on the screen, as classes on the body
import { updateHudStage } from './ui/hud-stage.js';
import { updateHudShow } from './ui/hud-show.js';
import { updateSpeakerArrow } from './ui/speaker-arrow.js';
import { updateCaptions } from './ui/captions.js';
import './ui/first-card.js';   // text size, subtitles and captions, asked once
import { updateGlance } from './game/glance.js';
import { lookNow } from './game/look.js';
import { updateTalk } from './game/talk.js';
import { updateHub, startHub, goWing, curHub } from './game/hub.js';
import { hubPoint, hubLocal, hubHalf, linkedHub } from './data/temple-link.js';
import { fight, beginFight } from './flight/fight.js';
import { flightOn, updateFlight, startFlight, skipLift, ashore, endFlight, flightState, flightRun, tripNow } from './flight/flight.js';
import { onPad } from './flight/pad.js';
import { clearWay, standsOn, buildGround, dropGround } from './flight/ground.js';
import { arriveAt } from './game/ship-nav.js';
import { buildPlace, lens as shipLens } from './flight/space.js';
import { GALAXY } from './data/hero-ships.js';
import { stepSoon, makingSoon } from './game/soon.js';
import { updateZone, startZone, travelTo, zoneDistrict, stonesTouched, keshNow, kheldarNow, thaneNow, tessarilNow, vellNow, vorranNow, jakkuNow, remainderNow } from './game/zone.js';
import * as WARS from './game/war.js';
import { openGalaxy } from './ui/hub-ui.js';
import { zoneDef } from './game/zone.js';
import * as MARROWS from './game/marrow.js';
import { warRecord, playAgain, isAgain } from './game/profile.js';
import { zoneQuest, dropQuest, zoneGivers, zoneQuestMarks } from './game/zone-quests.js';
import { noteZone } from './game/profile.js';
import { zonePatrols, patrolNow } from './game/zone-fights.js';
import { valleyNow, groveNow } from './game/valley.js';
import { zoneStreamInfo, buildAllChunks, updateZoneStream, zoneStream, zonePlan } from './world/zone-stream.js';
import { welcomeState, welcomeStops, forgetWelcome, replayWelcome, replayTour } from './game/hub-welcome.js';
import { newsNoted, forgetNews } from './game/hub-news.js';   // the guide's news on coming home, for tests
import { homePlaces } from './world/arenas/tython-folk.js';   // (who is home, for the tests)
import { homeCard } from './game/home-folk.js';
import { newsSteps } from './game/hub-quests.js';
import { forgetGrowthNews } from './game/hub-growth.js';
import { updateSecrets, secretsPlaced } from './game/secrets.js';
import { updateCurios, curiosPlaced } from './game/curios.js';
import { updateAlignment } from './game/alignment.js';
import { updateHeldStrike, heldState } from './game/held-strike.js';
import { updateLeanAura, leanTheirs } from './game/lean-aura.js';
import { showLean, auraShare } from './player/model/lean-look.js';
import { updateJediPath } from './game/jedi-path-show.js';
import * as JEDI_PATH from './game/jedi-path.js';
import * as PATH_DATA from './data/jedi-paths.js';
import './ui/jedi-path-ui.js';   // the Jedi's path on the profile
import './ui/side-tile.js';   // whose powers, for whoever has been on both sides
import './ui/hub-ui.js';
import './ui/zone-ui.js';   // the waystone panel in an open zone
import { updateZoneMap, openZoneMap, closeZoneMap, zoneMapInfo } from './ui/zone-map.js';   // an open zone's minimap and full map (M)
import { HUBS, ALL_WINGS } from './data/hub.js';
import { updateOnSet, onSetFigures } from './game/onset.js';
import { findingInScene, findingApi } from './game/finding.js';
import { wordState } from './game/word.js';
import { snatchApi } from './game/snatch.js';
import { trailApi } from './game/trail.js';
import { updateKeepsake, keepsakeApi } from './game/keepsake.js';
import { updateThrone, throneState } from './game/throne.js';
import { updateHomecoming, homeApi } from './game/homecoming.js';
import { updateDawn, dawnApi } from './game/dawn.js';
import { updateDocks, docksApi } from './game/docks.js';
import { updateSteps, stepsState } from './game/steps.js';
import { updateFirstBlade, firstBlade, stageArm } from './game/first-blade.js';
import { updateAura, auraState, clearAura, dread, awed } from './game/aura.js';
import { AURA } from './data/aura.js';
import { riseApi } from './game/rise.js';
import { updateQuiet, quietApi } from './game/quiet.js';
import { taviMeetApi } from './game/tavi-meet.js';
import { updateInHand, handApi } from './game/in-hand.js';
import { warshipState } from './game/warship.js';
import * as WARSHIP from './data/warship.js';
import { updateLesson, startLesson, lessonState, clearLesson } from './game/lesson.js';
import { playDay } from './game/tavi-scenes.js';
import { updateTaviHome, taviHomeApi } from './game/tavi-home.js';
import { updateTrial, trialNow } from './game/tavi-trial.js';
import { lessonsNow, taviPath } from './allies/tavi-lessons.js';
import { friendState } from './game/friend-opens.js';
import { updateReturnRoom, returnState } from './game/returns.js';
import { updateRollCall, rollState } from './game/roll-call.js';
import { profileOf } from './game/profile.js';
import { updateGrows, growsState } from './game/battalion-grows.js';
import { BLOCK, CRATE, CAMP } from './data/battalion-grows.js';
import { updateKit, kitNow, rollOf, chooseKit } from './allies/kit.js';
import { gateOpenness } from './world/pilgrim-gate.js';
import './game/pages.js';
import { runState } from './game/her-run.js';
import { heroHeld } from './game/held.js';
import { callState } from './game/throne-calls.js';
import './game/film-throne.js';
import { updateRunIn, runInState } from './game/run-in.js';
import { updateAftermath, calmOn, calmTarget } from './game/aftermath.js';
import { updateDoorway, doorState, goThrough, doorDark, setPaint, holdPicture, liftFade } from './world/doorway.js';
import { CALM_CFG } from './data/calm.js';
import { lastInvite, arrive as coopArrive } from './ui/coop-ui.js';
import { parseInvite } from './net/invite.js';
import './ui/profile-ui.js';
import * as PROFILE_MOD from './game/profile.js';
import { sideLock, sideLockLine } from './game/zone-gate.js';
import { recruits, groupsHome, crossedHome } from './game/hoth-home.js';
const PROFILE = { ...PROFILE_MOD, sideLock, sideLockLine };   // (a side mission's lock lives with the story gates now: game/zone-gate.js)
import * as MEDALS from './game/medals.js';
import * as MEDAL_DATA from './data/medals.js';
import { MISSIONS as MISSION_LIST } from './data/missions.js';
import { SIDE_QUESTS as SIDE_ALL, SIDE_PREFIX as SIDE_PFX, sideQuest, cutLevel } from './data/side-quests.js';
import { missionById as defById, randomArcadeId } from './data/arcade.js';
import { weeklyRemixId, remixIdFor, REMIX_POOL } from './data/remixes.js';
import { infiltrateInfo } from './game/infiltrate.js';
import { INFIL } from './data/infiltrate.js';
import { DECK as TWIST_DECK } from './data/twist-deck.js';
import * as GROWTH from './game/hub-growth.js';
import { growthStreaming } from './world/arenas/growth-kit.js';
import * as NGPLUS from './data/ngplus.js';   // NEW GAME+ (window.GAME.NGPLUS, for the tests)
import * as ALIGNMENT from './game/alignment.js';
import { updateFoes, updatePuppets, coopLive } from './net/foes.js';
import { updateWaits } from './net/waits.js';
import { updateWaiting, waitingUp } from './ui/waiting.js';
import { voteState } from './game/group-choice.js';
import './net/foefire.js';
import { pvpTestBlow, guardAgo as pvpGuardAgo, pvpInfo } from './net/pvp.js';   // duel mode's blows between players
import { updateDuel, duelInfo, startPractice, challenge as duelChallenge, answer as duelAnswer, rematch as duelRematch, leaveDuel, toBalcony, honours as duelHonours } from './game/duel-mode.js';
import { updateDuelUi, openChallenge } from './ui/duel-ui.js';
import { updateSquadNet } from './net/squad.js';
import { updatePings, pingHere, pingInfo } from './net/ping.js';
import { updateTeamups, updateTeamupFlight, updateTeamupFx, teamupInfo, teamupPress, resetTeamups } from './game/teamup.js';
import { TEAMUP, TEAMUPS } from './data/teamups.js';
import { dropLink as coopDrop, net as coopNet } from './net/session.js';
import { hooks as coopHooks, coopRun } from './net/run.js';
import { continueOnLaunch } from './ui/saves-ui.js';
import './ui/exit-game.js';   // EXIT GAME on the title and pause screens, in the desktop app only
import './ui/update-button.js';   // CHECK FOR UPDATES on the SYSTEM tab, in the desktop app only
import './ui/menubar.js';   // the bar that ties the home screen's tabs and every menu page together
import './ui/files-ui.js';   // the title screen's save file line and the files panel   // NEW GAME / SAVE GAME / LOAD GAME and the save-slot panel
import { KILLCAM } from './data/killcam.js';
import { updateFilm, filmDraw, filmNow, forceFilm } from './engine/film-look.js';   // a scene's soft background, colour and grain
import { standing } from './world/persons.js';
import { buildCivilian } from './enemies/civilian.js';
import { makeFigure } from './game/cast.js';
import { crowdOf } from './fx/crowd.js';
import { updateMood, moodDraw, moodInfo } from './fx/mood-light.js';   // the blade lights a big moment
import { endingState } from './game/endings.js';
import { aboardState } from './game/all-aboard.js';
import { woodOn, woodWanted, setWood } from './game/wood.js';
import { woodInfo } from './fx/wood-blade.js';
import { S as WOOD_S } from './audio/sfx.js';

setHero(G.hero);   // initialise control text + crosshair for the default hero
continueOnLaunch();   // a saved campaign run: the title screen opens on CONTINUE CAMPAIGN, as its hero

/* ============================================================
   MAIN LOOP
   ============================================================ */
/* the frame's time step comes from the browser's frame timestamp (when this frame will be shown, on the display's beat),
   not from a clock read when the script happens to start: that read wobbles by a millisecond or two with whatever ran
   before it, and every move in the game, the camera's most of all, stuttered with the wobble */
let lastFrameT = -1;
const bossLike = (e) => !!(e.champion || e.fin || e.warbringer || (e.t && e.t.boss));   // (always cast: few, and the fight is about them)
const drawMood = () => moodDraw(drawFrame), filmed = () => filmDraw(drawMood);
function tick(ts){
  requestAnimationFrame(tick);
  if (!frameStart()) return;   // the FRAME RATE cap holds this one back (engine/quality.js)
  solidsChanged();   // the collision queries read the solids afresh once a frame (world/collision.js)
  const frameT = typeof ts === 'number' ? ts : performance.now();
  const rawDt = lastFrameT < 0 ? 0 : Math.max(0, Math.min((frameT - lastFrameT) / 1000, 0.05));
  lastFrameT = frameT; mouseFrame(rawDt);
  // your own ship in your hands: space is drawn in the hub's place, and the hub behind it stands still (flight/flight.js)
  ashore();
  if (flightOn()){
    updateFlight(rawDt); updateCoop(rawDt); updateWaits(); updateWaiting(rawDt); MUSIC.updateState(); updateAudio(rawDt);
    bootFrame(); qualityGovernor(!G.paused && !G.skillSelect && G.mode === 'play');
    if (flightOn()) return;
  }
  let dt = rawDt;
  updateWheel();   // the squad's command wheel: opens on a held H and slows the world while it's up (allies/wheel.js)
  if (G.slowmoT > 0){
    G.slowmoT -= rawDt;
    if (G.slowmoT <= 0 && (!shared.boss || shared.boss.state !== 'dying')) G.slowmo = 1;
  }
  if (G.hitstop > 0){ G.hitstop -= dt; dt *= 0.08; }
  dt *= G.slowmo;
  // overlay up: freeze the simulation entirely (still renders). In a shared fight the OTHER hero is still playing, so only
  // this hero stops (and feels their own hitstop and slow motion): the foes, their shots and the waves run on real time
  const frozen = G.paused || G.skillSelect || G.cutscene, live = coopLive();
  // a cutscene (either hero's, in co-op) holds the whole fight: foes, shots and waves stand still until it ends
  const wdt = G.cutscene || coopRun.guestScene ? 0 : live ? rawDt : frozen ? 0 : dt;
  if (frozen) dt = 0;
  updateRunIn();   // a mission that walks straight into its trial, and the cut between them (game/run-in.js)
  updateRide(G.paused || G.skillSelect ? (live ? wdt : 0) : G.mode === 'play' && !G.cutscene ? wdt : rawDt, !frozen); updateFree(frozen ? 0 : dt); updateRaids(frozen ? 0 : dt);   // the speeder chase: the road goes by, whatever else is happening (speeder/drive.js)
  if ((!frozen || live) && (G.mode === 'play' || G.mode === 'dead')){
    G.gt += wdt;
    if (G.mode === 'play'){
      updateTeamups(dt);       // team-up moves: the prompt, the two presses, the move as it plays (game/teamup.js)
      updatePlayer(dt);
      updateTeamupFlight(dt);  // ...and a team-up's scripted flight, over the hero's own movement (the jetpack drop)
      updateFlow(wdt);
      updateMission(dt);
      updateDoorway(dt);     // the temple doors swinging open, and the walk through them (world/doorway.js)
      updateAftermath(dt);   // the calm after a chapter's last fight: a walk back to the rally point (game/aftermath.js)
      updateGlance(dt);   // an objective's hand-off turns the view to the next one, for a moment (game/glance.js)
      updateSandbox(dt);
      updateWilds(dt);   // the beasts that live on the map, and the pack that hears the fight (game/wilds.js)
      updateSquad(dt);   // the hero's squad, and anyone downed waiting to be got up (allies/squad.js, game/revive.js)
      updateApprentice(dt);   // the Padawan's powers, the foundling's eye, the trooper's second; and in the hub, at their post (allies/apprentice.js)
    }
    if (G.coopGuest) updatePuppets(wdt); else updateEnemies(wdt);   // co-op guest: the host's foes, followed rather than thought for (net/foes.js)
    updateAura(dt);   // the ones who back away (game/aura.js)
    updateBolts(wdt);
    updateGrenades(wdt);
    updateOrbs(dt);
    updateBoss(live && shared.boss && shared.boss.state === 'dying' ? wdt : dt);   // co-op: a felled boss finishes dying even while this hero picks upgrades, so the partner's fight ends
    updateHeldStrike(wdt);   // a test won, and your blade at their neck (game/held-strike.js)
    updateFinale(wdt);   // a final boss on a duellist's body: his phases, his moves, his bar (boss/finale.js)
    updateRings(dt);
    updateVents(dt);
    updateBarrels(dt); updateLoose(dt);   // (and the loose stones and canisters: world/loose.js)
    updateHazardZones(dt);
    updateSaberThrow(dt);
    updateRockets(dt);
    updateBirds(dt); updateDetos(dt); updateGrapple(dt); updatePairings();
    updateBurning(wdt);
    if (G.streakT > 0){
      G.streakT -= dt;
      if (G.streakT <= 0){ G.streak = 0; document.getElementById('streak').style.opacity = '0'; }
    }
    updateHud();
  }
  updateHudShow();   // which parts of the HUD are up: each while it matters (ui/hud-show.js)
  updateSquadHud();
  renderObjectiveView();   // HOLD O (a pad: LB + D-pad right): the objective, its step and the progress (ui/objective-view.js)
  updateComms(G.paused || G.skillSelect || G.cutscene ? 0 : rawDt);   // the voice in your ear during a campaign chapter (game/story.js)
  updateHearing();   // ...and a hero a scene has hold of takes it in (game/hear.js)
  updateCaptions();   // the sounds that matter, in words, if they're wanted (ui/captions.js)
  updateSpeakerArrow();   // ...and which way they are, if they're on the field and out of view (ui/speaker-arrow.js)
  updateHudStage(G.paused || G.skillSelect || G.cutscene ? 0 : rawDt, G.mode === 'play');   // the words on the lower middle keep one column and take turns (ui/hud-stage.js)
  updateTalk(G.paused || G.skillSelect || G.cutscene ? 0 : rawDt);    // walk-up lines from the people on your side, in a lull (game/talk.js)
  updateJediPath(rawDt);   // Guardian, Consular, Sentinel: the thread on the robes (game/jedi-path-show.js)
  updateAlignment(G.paused || G.skillSelect || G.cutscene ? 0 : rawDt);   // light and dark: the SPARE prompt, the blades thrown down, the look (game/alignment.js)
  updateSecrets(G.paused || G.skillSelect || G.cutscene ? 0 : rawDt);   // the story maps' hidden holocrons, caves and meditation spots (game/secrets.js)
  updateCurios(G.paused || G.skillSelect || G.cutscene ? 0 : rawDt);   // the odd things left lying at the edges of the maps (game/curios.js)
  updateHub(G.paused || G.skillSelect ? 0 : rawDt);   // the hidden temple: its stations, its doors, its turning holograms (game/hub.js)
  updateZone(G.paused || G.skillSelect ? (coopLive() ? rawDt : 0) : rawDt);   // an open zone: its streets streamed in and out, its waystones and districts (game/zone.js) (in a shared zone the host's patrols run on behind a card)
  stepSoon(G.paused || G.skillSelect ? 0 : rawDt);   // whoever you are walking toward there, put together a little each frame (game/soon.js)
  updateZoneMap(rawDt);   // ...and its minimap and full map (ui/zone-map.js)
  updateRollCall(G.paused || G.skillSelect || G.cutscene ? 0 : dt);   // the names in the Ledger, called (game/roll-call.js)
  updateKit(rawDt);   // what the Doorkeepers wear, told to the party (allies/kit.js)
  updateGrows(G.paused || G.skillSelect || G.cutscene ? 0 : dt);   // the clones in the pens, and the crate on Jakku (game/battalion-grows.js)
  updateFirstBlade(G.paused || G.skillSelect ? 0 : dt);   // what a Jedi holds before they have built a lightsaber (game/first-blade.js)
  updateSteps(G.paused || G.skillSelect || G.cutscene ? 0 : dt);   // the temple steps: Ilsa beside you, and the gate (game/steps.js)
  updateOnSet(G.paused || G.skillSelect || G.cutscene ? 0 : rawDt);   // the story's voice, staying on the field after a chapter's opening (game/onset.js)
  findingInScene();   // ...and Rook, who steps off it while a scene has him (game/finding.js)
  updateKeepsake(G.paused || G.skillSelect ? 0 : rawDt);   // his bucket, on the Mandalorian's belt until it goes back on him (game/keepsake.js)
  updateThrone(G.paused || G.skillSelect ? 0 : rawDt);   // the last chapter's throne: who sits on it, who stands beside it, and the shield over them (game/throne.js)
  updateReturnRoom(G.paused || G.skillSelect ? 0 : rawDt);   // and what his guard are wearing (game/returns/guard.js)
  updateHomecoming(rawDt);   // ...and the way home from it: the walk up to him, and the forge a season later (game/homecoming.js)
  updateDocks(rawDt);   // ...or the ARC trooper's: the docks, a year on (game/docks.js)
  updateDawn(rawDt);   // ...or the Jedi's: the temple steps, a year on (game/dawn.js)
  updateLesson(G.paused || G.skillSelect || G.cutscene ? 0 : dt);   // a lesson for Tavi, on the mat (game/lesson.js)
  updateTaviHome(dt);   // the farm on Thane, and the set Tavi sings back with (game/tavi-home.js)
  updateTrial();   // Tavi's own trial, played as Tavi (game/tavi-trial.js)
  updateQuiet(rawDt);   // the quiet scene some chapters close on: the dark before it, and its place (game/quiet.js)
  updateInHand(rawDt);   // a scene with something in it for your hands to do: the Jedi's story (game/in-hand.js)
  updateTutorial(G.paused || G.skillSelect || G.cutscene ? 0 : dt);   // the training lessons, and the unlock drills in a real run
  updateFoes();
  updateWaits();          // who a shared run is waiting on between chapters (net/waits.js)
  updateWaiting(rawDt);   // and the card on the dark that names them (ui/waiting.js)
  updateSquadNet();   // online co-op: the host's squad, sent to the guest and commanded from both screens (net/squad.js)
  updateCoop(rawDt);     // online co-op: send my pose, pose the partner's hero (net/partner.js)
  updateDuel();          // duel mode: the match, its referee's clock, the ring (game/duel-mode.js)
  updateGlints(); updateDuelPlate();   // a duel's own signs: on the foe's blade, and the plate for a named one
  updateDuelUi();        // ...its prompt, cards and score bar (ui/duel-ui.js)
  updatePings();         // pings: yours and the other players' (net/ping.js)
  if (G.mode !== 'play') updateTeamups(0);   // (out of the fight: a team-up still playing is dropped, its prompt put away)
  // the fight's leftover flourishes (a blade's trail, sparks, a push's rings, a severed limb) play out on real time under a
  // cutscene: frozen, they'd hang in its shots as a still of the last action beat
  const fxDt = G.cutscene && !G.paused && !G.skillSelect ? rawDt : dt;
  updateJudgeFX();
  updateAmbient(G.paused ? 0 : rawDt);
  stepWind(fxDt);   // the breeze and the gusts that blow the cloth (fx/wind.js)
  updateScorch(dt);
  updateStrikeFx(dt);   // the trooper's artillery, gunship, breach and ion, yours or a partner's (fx/strikes.js)
  updateFallen(fxDt);   // the bodies left lying where they fell (enemies/fallen.js)
  updateSevered(fxDt);
  updateParticles(fxDt);
  updateTeamupFx(fxDt);   // a team-up's tracers (game/teamup.js)
  updateVFX(fxDt);
  updateCutscene();   // a cutscene's lens, actors and words (game/cutscene.js); the play camera stands down while one is on
  stepFoeFigures(fxDt);   // the people you duel, drawn as their cutscene figures over the bodies that fight (game/foe-figure.js)
  updateLeanAura(fxDt);   // light or dark, on the hero (game/lean-aura.js)
  updateCamera(dt); watchView(); updateBladeDim(dt);   // (your own blade burns lower in a duel: player/blade-dim.js)
  placeStrip(rawDt);   // a scene's words beside whoever says them (game/say-place.js)
  watchRun(rawDt, heroesNow.filter(p => p.here && !p.local).map(p => p.slot), !frozen && holdingHere());   // co-op: what this hero does in the run, for the thanks at its end (game/commendations.js)
  updateWork(frozen ? 0 : dt);   // what the hero's hands are on: a console, a door, a jammed ramp (game/handwork.js)
  updateRoutes(frozen ? 0 : dt);   // the hero's own way through the map: the high line, the Force path, the squad's positions (game/routes.js)
  updateBarks(G.paused || G.skillSelect ? 0 : rawDt, G.mode === 'play' && !G.cutscene && !G.paused && !G.skillSelect && !showcaseActive());   // mid-fight lines over the speakers' heads (fx/barks.js)
  // squadmates, foes, a boss or a partner standing between the lens and the hero turn see-through (world/charfade.js)
  { const pp = player.group.position; updateCharFade(camera.position, pp.x, pp.y, pp.z, shared.lensCut ? 1 : rawDt, G.mode === 'play' && (!G.cutscene || shared.opening.shot) && !heroHeld() && !G.paused && !G.sbPlan && !G.sbMenu && !killCamOn(), duelFoe(pp)); shared.lensCut = false; }
  MUSIC.updateState();   // adaptive score follows the fight (menu → combat → boss surge → victory/death)
  updateAudio(rawDt);    // saber hum, jetpack, flamethrower, ambience, muffle
  // the blades' streaks last of all, off every blade where it is now (posed, cut-scened, framed), so a streak never
  // lags the blade the eye sees (fx/trail.js)
  updateTrail(fxDt);
  // the title screen draws its own stage (painted backdrop + the hero on a turntable) instead of the arena
  // far foes and squadmates stop casting shadows (engine/far-shadow.js): most of what a co-op fight's bigger waves cost
  if (!showcaseActive() && G.mode !== 'menu'){ farShadows(enemies, bossLike); farShadows(allies); }
  setOnStand(showcaseActive());   // (the stand is drawn at full resolution whatever the last fight settled on)
  updatePhoto();   // photo mode: its panel, its filters, its lamp (ui/photo-mode.js), and below its draw, without the bars and markers
  links.film = !!G.cutscene;   // (a scene's people are there from its first frame: engine/links.js)
  if (showcaseActive()) renderShowcase(rawDt); else if (!nothingToSee()){ leaveShowcase(); updateMood(rawDt); updateFilm(rawDt); photoDraw(filmed); playLens(); }
  bootFrame();   // the loading screen lifts once the first frames are drawn (ui/boot.js)
  qualityGovernor(!showcaseActive() && !G.paused && !G.skillSelect && !G.cutscene && G.mode === 'play');
}
setPaint(() => { if (showcaseActive() || G.mode === 'menu') return null; moodDraw(drawFrame); return renderer.domElement; });   // (the old place's last picture, wiped off the next: world/doorway.js)
tick();

/* expose configs + API for live tweaking and future edits (dev console) */
window.GAME = { flight: { trip: tripNow, at: (id) => { arriveAt(id); ashore(true); }, clear: clearWay, stand: (id) => { if (standsOn(id)){ buildGround(id, flightState.ship); dropGround(); } }, on: flightOn, start: startFlight, skip: skipLift, end: endFlight, state: flightState, lens: shipLens, run: flightRun, fight, wave: (w) => beginFight(flightState, w), pad: onPad, worlds: GALAXY, build: (id) => buildPlace(id, flightState.dir) }, JEDI_PATH, PATH_DATA, restyle: refreshWorn, portrait: portraitNow, loadInto, run: RUN_STATE, PROFILE, MEDALS, MEDAL_DATA, arcadeId: () => randomArcadeId(), missionById: defById,
  remixes: { weekly: weeklyRemixId, idFor: remixIdFor, pool: () => REMIX_POOL().map(m => m.id) }, TWIST_DECK, infiltrate: { info: infiltrateInfo, INFIL },
  missionDefs: () => ({ ...MISSION_LIST, ...Object.fromEntries(SIDE_ALL.map(q => [SIDE_PFX + q.slug, defById(SIDE_PFX + q.slug)])) }),
  NGPLUS, ALIGNMENT, shared, coopRun, coopHooks, partnerShown, partnerInfo, partnerMate, partnerLines, teamup: { info: teamupInfo, press: teamupPress, reset: resetTeamups, TEAMUP, TEAMUPS }, CFG, ENEMY_TYPES, LEVELS, BOSS_CFG, BOSS_MANDO, STANCES, SKILLS, MANDO, MANDO_WEAPONS, G, enemies, player, pillars, solids, rockets, detos, bolts,
  startLevel, startWave, checkUnlocks, spawnEnemy, startTutorial, startMission, skipObjective, startSandbox, sandboxSpawn, sandboxClear, setSandboxKit, sandboxKitAll, missionState, twistState, skipStep, trainingProgress, lessonList, openLessonBoard, spawnBoss, queueSpawn, checkUnlocks, switchStance, setHero,
  strikes: strikesLive, openSkillTree, damageEnemy, damageBoss, updateHud, nextStoreGoal, enemyHpScale, eliteChance, ELITES, cycleQuality, forceBarrier, forceMend, updatePlayer, updateEnemies, updateBolts, fireBolt, endRun, updateFlow, startEndless, startEndlessWave, genEndlessWave, MUTATORS, ENDLESS_POWERS, buyPower, keys, camera, SEE, charFadeState, CHAR_SEE,
  tryAttack, castGesture, saberThrow, forcePush, forceSlam, forceRepulse, stance, applySwingDamage, spawnChampion, startWave, bomberExplode, MUSIC, audioInit,
  spawnBoss, updateBoss, bossStagger, BOSS_CFG, BOSS_MANDO, rings, finaleMove, spawnFinale, foeGear: startGear, foeCast: startCast, lastBlow: lastBlowNow, lastBlowState, heldState,
  BOONS, BOON_BY_ID, rollBoons, pickBoon, hurtPlayer, abil, MASTERY_JEDI, MASTERY_MANDO, trainAbility, masteryNext, earnWavePoint,
  FOCUS, focusTier, focusDmgMul, focusRegenMul, addFocus, updateFocus, enemyDmgScale, applySwingDamage,
  hitMarker, spawnBlasterBolt, mandoWeapon, updateBolts, updateHud,
  hazardZones, updateHazardZones, hazardContains, setOverlayState, nav: { NAV, buildNav, updateNav, navSteer, navDist },
  duel: { DUEL, BINDS, PERFECT, FOE_CUTS, DUEL_PROFILES, MANDO_MELEE, LOCK, startLock, endLock, duelDefend, duelRec, netProfile, netGuardHit, chainNext, STAGGER, eliteRamp, foeBlade, bossBlade, contactPoint, bladeSegment, farBladeSegment, offBladeSegment, lockPush },
  firstBlade, stageArm, wood: { woodOn, woodWanted, setWood, woodInfo, sounds: WOOD_S },
  fallen: { RAG, list: FALLEN_NOW, clear: clearFallen, most: mostFallen, floor: p => groundAt(p.x, p.z, p.y + 0.3) },
  scars: { scarBody, severLimbs, applyCuts, placeAt, clear: clearSevered }, aura: { AURA, state: auraState, clear: clearAura, dread, awed }, rise: riseApi,
  tactics: { RAMP, TROOP_MELEE, TROOP_FIRE, PINCER, ORDERS, GRENADE, LUNGE, tacticsRamp, grenades, pushGrenades, throwGrenade },
  squad: { allies, squadWanted, spawnSquad, addSquadmate, dismissSquadmate, squadOrder, hurtAlly, giveOrder, squadOrderName, squadFormation, grenadeLeft, wheelOpen, downed, duelRingOn, squadStance, setSquadStance, engageCode, orderLabel, aimed, bestFor, onPost, heroAllyDef, heroCanGoDown },
  aim: { heroAim, aimFrom, crosshairPoint, inAim, bossInAim, lastAim },
  zoneMap: { open: openZoneMap, close: closeZoneMap, info: zoneMapInfo },
  war: { ...WARS, ...MARROWS, record: warRecord, playAgain, isAgain },
  zone: { makingSoon, startZone, travelTo, zoneDistrict, stonesTouched, zoneStreamInfo, buildAllChunks, updateZoneStream, zoneStream, zoneQuest, dropQuest, zoneGivers, zonePatrols, patrolNow, gate: () => zoneDef().waystones.find(w => w.gate), zoneQuestMarks, note: (kind, id) => noteZone(G.zone, kind, id), keshNow, kheldarNow, thaneNow, tessarilNow, vellNow, vorranNow, jakkuNow, valleyNow, groveNow },
  get boss(){ return shared.boss; }, get finale(){ return shared.finale; }, get saberProj(){ return shared.saberProj; }, get darkProj(){ return shared.darkProj; } };

/* the battle maps (data/battlemaps.js): what's built and what it costs, for the console and tools/smoke/maps.mjs */
import { arenaInfo } from './world/arena.js';
import { ENDLESS_ARENAS } from './game/survival.js';
import { BATTLE_MAPS } from './data/battlemaps.js';
import { setSandboxMap } from './game/sandbox.js';
Object.assign(window.GAME, { cutHeight, pingHere, pingInfo, coopDrop, coopNet, arena: arenaInfo, ENDLESS_ARENAS, BATTLE_MAPS, setSandboxMap, gfx: { links, renderer, composer, scene, resolution: resolutionInfo }, viewReport, killcam: { KC, killCam, on: killCamOn, tune: KILLCAM }, mood: moodInfo });
import * as APPRENTICE from './allies/apprentice.js';
import { padawanNow } from './allies/padawan-duel.js';
Object.assign(window.GAME, { growth: { ...GROWTH, streaming: growthStreaming } });   // the hub that grows with your group (game/hub-growth.js), for tests
import { updatePhoto, photoDraw, openPhoto, closePhoto, photoOpen, savePhoto, photoNow, change as photoSet } from './ui/photo-mode.js';
import { lookPasses } from './engine/photo-fx.js';
import { lens as photoLens } from './engine/photo-cam.js';
window.GAME.leanAura = { show: showLean, share: auraShare, theirs: leanTheirs };
window.GAME.film = { now: filmNow, force: forceFilm };   // a scene's film look (engine/film-look.js), for tests
Object.assign(window.GAME, { photo: { open: openPhoto, close: closePhoto, on: photoOpen, save: savePhoto, now: photoNow, set: photoSet, lens: photoLens, passes: lookPasses } });   // photo mode (ui/photo-mode.js), for tests
import { SIM_WATCH } from './game/sim-watch.js';
Object.assign(window.GAME, { simWatch: SIM_WATCH });
import { heroAllyDef } from './data/hero-allies.js';
Object.assign(window.GAME, { invite: { last: lastInvite, open: (link) => coopArrive(parseInvite(link)) } });   // co-op invite links (net/invite.js), for tests   // the combat sims' listeners (tools/duel-sim, trooper-sim, mando-sim)
import { BLOCK_ANG, BLOW_WAY, BLOCK_DIRS, CUT_FROM } from './data/blocks.js';
import { NAMED_LOOKS } from './data/named-looks.js';
Object.assign(window.GAME, { BLOCK_ANG, BLOW_WAY, BLOCK_DIRS, CUT_FROM, FOE_STRINGS, NAMED_LOOKS });   // the directions a block covers (data/blocks.js), for tests
Object.assign(window.GAME, { TAVI: { startLesson, lessonState, clearLesson, playDay, trialNow, lessonsNow, taviPath } });
Object.assign(window.GAME, { APPRENTICE, padawanNow });   // the Padawan, the foundling, the trooper's second (allies/apprentice.js), for tests
Object.assign(window.GAME, { wind: { gust, setBreeze } });   // the air the cloth moves in, for tools/shots/cloth.mjs
Object.assign(window.GAME, { hearing: spaceInfo });   // the room as the echo has it (audio/space.js), for tests
Object.assign(window.GAME, { endings: endingState, aboard: aboardState, missionHud: { list: missionChecklist, target: objectiveTarget, retry: retryMission } });   // the ship, the prize and the gunships (game/endings.js), for tests
Object.assign(window.GAME, { persons: { standing, civilian: buildCivilian, figure: makeFigure, crowd: crowdOf, scene } });   // whoever takes up room (world/persons.js), for tests
Object.assign(window.GAME, { work: workInfo });   // the handwork prompt (game/handwork.js), for tests
import { frontState, setupFront, clearFront, frontSec, frontPush } from './game/front.js';
import { FRONT } from './data/front.js';
import { lineMen } from './allies/line.js';
Object.assign(window.GAME, { hothHome: { crossed: crossedHome, recruits, groups: groupsHome } });   // (game/hoth-home.js, for tests)
Object.assign(window.GAME, { front: { frontSec, frontPush, state: frontState, setup: setupFront, clear: clearFront, FRONT, men: lineMen, sandbox: sandboxFront } });   // the moving front (game/front.js), for tests
Object.assign(window.GAME, { bladeLook: BLADE_U });   // the lightsaber glow's live tuning (fx/blade-glow.js), for tests
Object.assign(window.GAME.duel, { info: duelInfo, practice: startPractice, challenge: duelChallenge, answer: duelAnswer, rematch: duelRematch, leave: leaveDuel, balcony: toBalcony, honours: duelHonours, open: openChallenge, testBlow: pvpTestBlow, guardAgo: pvpGuardAgo, strikeMark, startParts, lastPart, pvp: pvpInfo });   // duel mode (game/duel-mode.js), for tests
Object.assign(window.GAME, { walker: { state: walkerState, skipStep: walkerSkipStep }, chase: { state: chaseState } });   // the walker takedown (game/walker.js) and the zone chase (game/zone-chase.js), for tests
import { huntState, huntBoard, huntAct, openBoard } from './game/bounty.js';
import { quarryOver } from './game/bounty-quarry.js';
import { dealHunt } from './game/bounty-deal.js';
import { TARGETS } from './data/bounties.js';
Object.assign(window.GAME, { hunt: { state: huntState, board: huntBoard, act: huntAct, open: openBoard, over: quarryOver, deal: dealHunt, TARGETS } });   // the bounty hunts (game/bounty.js), for tests
Object.assign(window.GAME, { startCampaign, startChapter, nextChapter, chapters, campaignWon });
Object.assign(window.GAME, { gate: { start: startGate, open: gateOpen, veteranKit, finale: () => shared.finale, epilogue: gateEpilogue } });   // ACT IV (game/gate.js), for tests
import { BS as battleSim, placeAt as battlePlace, enterSetup as battleEnter, startBattle, replayBattle, saveSetup as battleSave, loadSetup as battleLoad, clearSetup as battleClear } from './game/battlesim.js';
import { openBattleSetup } from './ui/battlesim-ui.js';
Object.assign(window.GAME, { battle: { BS: battleSim, open: openBattleSetup, enter: battleEnter, place: battlePlace, start: startBattle, replay: replayBattle, save: battleSave, load: battleLoad, clear: battleClear } });   // the sandbox's battle simulator (game/battlesim.js), for tests
Object.assign(window.GAME, { switchWeapon, setKit, grantGun, beskarPress });   // the Mando's loadout and beskar parry (game/armory.js, mando/weapons.js), for tests   // the campaign's chapters (game/campaign.js), for tests
import { strikeMark } from './player/jedi/guardline.js';
import { startParts, lastPart } from './enemies/duel-parts.js';   // (for tests and the duel sim)
import { queueMeditation } from './game/meditation.js';
import { queueAbilityCards, queueAbilityChoice, abilityCardUp } from './ui/ability-card.js';
Object.assign(window.GAME, { meditation: { queue: queueMeditation }, abilityCards: { queue: queueAbilityCards, choice: queueAbilityChoice, up: abilityCardUp } });   // a form learned in a run: the unlock card and the loadout (game/meditation.js), for tests
Object.assign(window.GAME, { finding: findingApi, word: { state: wordState } });   // the day you found Rook, and Rook himself (game/finding.js, game/rook.js), for tests
import { knightingState } from './game/knighting.js';
Object.assign(window.GAME, { knighting: knightingState, herRun: runState, steps: stepsState, roll: rollState, gateOpen: gateOpenness });   // the Jedi's story (game/her-run.js, game/steps.js), for tests
Object.assign(window.GAME, { taviMeet: taviMeetApi, taviHome: taviHomeApi, warship: { state: warshipState, D: WARSHIP }, home: homeApi, dawn: dawnApi, docks: docksApi, quiet: quietApi, hand: handApi, friend: friendState });   // the end of the Mandalorian's story (game/homecoming.js), for tests
import { trooperApi } from './game/trooper-story.js';
Object.assign(window.GAME, { trooper: trooperApi, reach: reachState, returns: returnState });   // the ARC trooper's story, on the field (game/trooper-story.js), for tests
Object.assign(window.GAME, { trail: trailApi });   // what he leaves behind him on the way (game/trail.js)
Object.assign(window.GAME, { snatch: snatchApi, keepsake: keepsakeApi, throne: throneState, throneCalls: callState });   // and the day it took him (game/snatch.js), and what he left (game/keepsake.js)
Object.assign(window.GAME, { onSet: onSetFigures, calm: { on: calmOn, target: calmTarget, cfg: CALM_CFG } });   // the story's voice on set (game/onset.js) and the calm after a chapter (game/aftermath.js), for tests
Object.assign(window.GAME, { popups: { push: pushPopup, up: popupUp, waiting: popupsWaiting, toast: upToast, banner: showBanner, cfg: POPUPS } });   // one pop-up at a time (ui/popups.js), for tests
Object.assign(window.GAME, { sayFaces: facesNow, clearComms, updateComms, commsBusy, storyBeat, comms, doorState, calmOn, calmTarget, goThrough, doorDark, waitingUp, voteState });   // the story's voice lines (game/story.js), for tests
import { answerSalute } from './enemies/salute.js';
import { duelActor } from './game/duel-draw.js';
import { setFoeForm } from './enemies/foeform.js';
import { playScene, playOpening, playDuelIntro, playBossIntro, skipScene, sceneOn, shotInfo, shotNow, gapsNow } from './game/cutscene.js';
Object.assign(window.GAME, { cutscene: { playScene, playOpening, playDuelIntro, playBossIntro, skipScene, sceneOn, shotInfo, shotNow, gapsNow }, places: { holdPicture, liftFade } });   // the cutscenes (game/cutscene.js), for tests
Object.assign(window.GAME, { objectiveInfo, holdObjectiveView });
Object.assign(window.GAME, { trails: { info: trailInfo, tune: TRAIL_TUNE } });   // every blade's streak (fx/trail.js), for tests and tuning   // HOLD O: the objective view (ui/objective-view.js), for tests

/* the battle past the edge (world/warfront.js), for tests and the art capture: what it's running, and a step to run it on */
import { warfrontInfo, updateWarfront } from './world/warfront.js';
Object.assign(window.GAME, { warfront: { info: warfrontInfo, step: updateWarfront } });
import { skywarInfo, skywarCue, updateSkywar, skywarState } from './world/skywar.js';
Object.assign(window.GAME, { skywar: { info: skywarInfo, cue: skywarCue, step: updateSkywar, state: skywarState } });

/* the form loadout (data/forms.js): the seven forms and what sits on 1 / 2 / 3 */
import { FORMS } from './data/forms.js';
import { setLoadout } from './player/jedi/stance.js';
Object.assign(window.GAME, { FORMS, setLoadout });

/* every map's level, for the art capture tool (tools/shots/maps.mjs): build any arena in place and frame it */
import { buildArena, arenaBuilt } from './world/arena.js';
arenaBuilt.push(roadBuilt);   // (off the speeder, or onto it: speeder/drive.js)
arenaBuilt.push(resetCameraRig);   // (a new place: the view cuts to the hero in it)
import { aimPicture, giantPicture, pictureAt, pictureNow, armPicture } from './game/first-picture.js';
arenaBuilt.push(armPicture);   // (...and it opens on a picture of the place)
Object.assign(window.GAME, { look: lookNow, picture: { aim: aimPicture, giant: giantPicture, at: pictureAt, now: pictureNow } });   // (for tests)
import { findClearSpawn, edgeSpawn, solidsChanged, spotBlocked, sweepSolids, sweepT } from './world/collision.js';
bindWalls((ax, ay, az, bx, by, bz) => sweepSolids(ax, ay, az, bx, by, bz) ? sweepT : 1);   // what stands between you and a sound (audio/space.js)
import { TRAINING_LEVELS } from './data/tutorial.js';
import { SANDBOX_LEVELS } from './data/sandbox.js';
import { MISSIONS } from './data/missions.js';
import { journeyState } from './game/journey.js';
import { doorsOpen } from './world/doors.js';
import { startGate, epilogue as gateEpilogue, gateOpen, veteranKit } from './game/gate.js';
const byLayout = id => Object.values(MISSIONS).find(m => m.level && m.level.layout === id).level;
import { caption } from './audio/captions.js';
import { bindKey, bindPad, keyFor, padFor } from './engine/rebind.js';
import { MARKS } from './fx/marks-palette.js';
Object.assign(window.GAME, { caption, binds: { bindKey, bindPad, keyFor, padFor }, MARKS });   // Settings · sound captions, keys and buttons, marker colours, for tests
Object.assign(window.GAME, { MISSIONS, journey: { state: journeyState }, doorsOpen });   // dev console / tests: the story missions as data
import { RUN_LEVEL } from './data/speeder.js';
import { RECUTS } from './data/recuts.js';
Object.assign(window.GAME, { speeder: SPEEDER });
Object.assign(window.GAME, { buildArena, findClearSpawn, edgeSpawn, mapLevels: () => ({
  temple: LEVELS[0], foundry: LEVELS[1], plains: LEVELS[2],
  archive: { ...LEVELS[0], layout: 'archive', arena: 60 }, archiveRoute: MISSIONS.vault.level, sith: { ...LEVELS[2], layout: 'sith', arena: 64 },
  hall: TRAINING_LEVELS.jedi, forge: TRAINING_LEVELS.mando, dojo: SANDBOX_LEVELS.jedi, throne: SANDBOX_LEVELS.mando,
  refuge: MISSIONS.refuge.level, pursuit: MISSIONS.pursuit.level, prison: byLayout('prison'), pens: MISSIONS.pens.level, jedhaNight: MISSIONS['jedha-night'].level, sallow: MISSIONS['after-you'].level, farmhouse: MISSIONS['the-lamp'].level, longwater: MISSIONS['open-door'].level, marrowmere: MISSIONS.marrowmere.level,
  hangar: byLayout('hangar'), approach: MISSIONS['strike-exegol'].level,
  outpost: { ...LEVELS[0], layout: 'outpost', arena: 60 }, covert: MISSIONS.covert.level, crashnight: MISSIONS.finding.level, saltflats: MISSIONS['finding-day'].level,   // (the Mando's story: data/campaign-mando.js)
  jungle: MISSIONS.order66.level, shipyard: { ...LEVELS[0], layout: 'shipyard', arena: 84 }, garrison: MISSIONS.killhouse.level, frigate: MISSIONS.chipfiles.level,   // (the ARC trooper's story: data/campaign-trooper.js)
  kamino: MISSIONS.drowned.level, chipworks: MISSIONS.chipworks.level, warcamp: MISSIONS.warcamp.level, canyon: MISSIONS.hunt.level, relay: MISSIONS.broadcast.level,
  barge: MISSIONS.gallows.level, holdfast: MISSIONS.holdfast.level, citadel: { ...LEVELS[2], layout: 'citadel', arena: 64 },
  ...Object.fromEntries(Object.keys(RECUTS).map(k => [k, cutLevel(k)])),   // the calls for aid's own plans, and Six's (data/recuts.js)
  meltworks: MISSIONS.meltworks.level, ironroad: MISSIONS['iron-road'].level, sithGate: MISSIONS['gate-heart'].level, destroyer: MISSIONS['gate-warship'].level,
  ...Object.fromEntries(ALL_WINGS.map(({ W }) => [W.level.layout, W.level])),   // every hub's wings: the temple's, the citadel's… (data/hub.js)
  run: RUN_LEVEL,
  grassland: BATTLE_MAPS.grassland.level, icefront: BATTLE_MAPS.icefront.level, graveyard: BATTLE_MAPS.graveyard.level, whitefield: BATTLE_MAPS.whitefield.level,
}) });
import { arcadeContract, arcadeBoard, missionById } from './data/arcade.js';
Object.assign(window.GAME, { arcade: { arcadeContract, arcadeBoard, missionById }, secrets: { placed: secretsPlaced }, curios: { placed: curiosPlaced } });   // the arcade's dealt contracts (data/arcade.js), for tests
Object.assign(window.GAME, { sides: { set: (key) => setFoeLook(factionOf(key).look), FACTIONS, WAYS, trapInfo, netted } });   // whose troops, and how each side fights (data/factions.js, data/ways.js), for tests
Object.assign(window.GAME, { navRoute, navClearance, spotBlocked, foeType });   // (tests: can a spot be walked to, and how a foe type is dressed here: tools/smoke/zone-ruins.mjs)
import { PLANS, CALLS } from './data/plans.js';
import { planNow, planOn, planTarget } from './enemies/plans.js';
import { wayTarget } from './enemies/ways.js';
Object.assign(window.GAME, { plans: { PLANS, CALLS, now: planNow, on: planOn, target: (live, h) => planTarget(live, h) || wayTarget(live, h) } });   // what a group is up to (enemies/plans.js), for tests
import * as keshData from './data/zone-kesh.js';
import * as kheldarData from './data/zone-kheldar.js';
import * as kheldarCon from './data/kheldar-quests.js';
import * as thaneData from './data/zone-thane.js';
import * as thaneHunt from './data/thane-quests.js';
import * as tessarilData from './data/zone-tessaril.js';
import * as tessarilKit from './world/zones/tessaril-kit.js';
import * as tessarilLamp from './game/tessaril-lamp.js';
import * as tessarilQuests from './data/tessaril-quests.js';
import { setCount } from './game/tessaril-count.js';
import * as thaneKit from './world/zones/thane-kit.js';
import { ZONES as zoneData } from './data/zones.js';
import { commsSpeaker } from './game/story.js';
Object.assign(window.GAME, { kesh: { ...keshData, stones: zoneData.kesh.waystones }, commsNow: commsSpeaker, kheldar: { ...kheldarData, ...kheldarCon, stones: zoneData.kheldar.waystones }, thane: { ...thaneData, ...thaneHunt, ...thaneKit, stones: zoneData.thane.waystones } });   // the canyons of Kesh (data/zone-kesh.js) and whose line is up, for tests
import * as vellData from './data/zone-vell.js';
import * as vellKit from './world/zones/vell-kit.js';
import * as vellQuests from './data/vell-quests.js';
import { shipNow, takeWheel } from './game/vell-ship.js';
Object.assign(window.GAME, { tessaril: { plan: () => zonePlan(zoneData.tessaril), ...tessarilData, ...tessarilKit, ...tessarilLamp, ...tessarilQuests, setCount, stones: zoneData.tessaril.waystones } });
Object.assign(window.GAME, { vell: { plan: () => zonePlan(zoneData.vell), ...vellData, ...vellKit, ...vellQuests, shipNow, takeWheel, stones: zoneData.vell.waystones } });
import * as vorranData from './data/zone-vorran.js';
import * as vorranKit from './world/zones/vorran-kit.js';
import * as vorranQuests from './data/vorran-quests.js';
Object.assign(window.GAME, { vorran: { plan: () => zonePlan(zoneData.vorran), ...vorranData, ...vorranKit, ...vorranQuests, stones: zoneData.vorran.waystones } });
import * as shipData from './data/remainder.js';
import * as shipSets from './world/zones/remainder-sets.js';
Object.assign(window.GAME, { remainder: { plan: () => zonePlan(zoneData.remainder), ...shipData, ...shipSets, now: remainderNow, stones: zoneData.remainder.waystones } });
import * as jakkuData from './data/zone-jakku.js';
import * as jakkuKit from './world/zones/jakku-kit.js';
import * as jakkuQuests from './data/jakku-quests.js';
Object.assign(window.GAME, { jakku: { plan: () => zonePlan(zoneData.jakku), ...jakkuData, ...jakkuKit, ...jakkuQuests, stones: zoneData.jakku.waystones } });
import * as forceLevelData from './data/force-level.js';
import { lookLevel } from './data/force-grand.js';
import { trainForm } from './game/upgrades.js';
Object.assign(window.GAME, { force: { ...forceLevelData, trainForm, lookLevel } });   // the Jedi's Force Level, form shares and form mastery (data/force-level.js), for tests
import { duelOf as bubbleDuelOf } from './enemies/bubble.js';
import { BUBBLE as BUBBLE_CFG } from './data/duel-bubble.js';
import { dealGroup, castGroup, leanList, leanSide } from './game/lineups.js';
Object.assign(window.GAME, { lineups: { dealGroup, castGroup, leanList, leanSide } });   // who comes for whom (data/lineups.js LEAN): tools/smoke/foe-mix.mjs
import { localPlayer as bubbleHero, players as heroesNow } from './player/players.js';
import { sightClear } from './world/camblock.js';
Object.assign(window.GAME, { bubble: { cfg: BUBBLE_CFG, duelOf: bubbleDuelOf, get on(){ return !!bubbleDuelOf(bubbleHero); } } });   // the duel bubble (enemies/bubble.js), for tests
/* the ARC trooper's cover fight (player/trooper/cover.js, enemies/coverfight.js), for tests and tools/trooper-sim */
import * as TROOPER_COVER from './player/trooper/cover.js';
import * as COVER_FIGHT from './enemies/coverfight.js';
import { TROOPER_STORE, TROOPER_SKILLS } from './data/trooper-progression.js';
import { clearSquad } from './allies/squad.js';
Object.assign(window.GAME, { cover: TROOPER_COVER, coverFight: COVER_FIGHT, trooperProg: { TROOPER_STORE, TROOPER_SKILLS } });
window.GAME.squad.clearSquad = clearSquad;
window.GAME.duelView = { glintsUp, bladeGlint, duelPlate, cueLevel, bladeDim };
window.GAME.salutes = SALUTES; window.GAME.saluteRules = SALUTE; window.GAME.foeSaluteRules = FOE_SALUTE; window.GAME.answerSalute = answerSalute; window.GAME.duelActor = duelActor; window.GAME.setFoeForm = setFoeForm;   // (tests and films: data/salutes.js, enemies/salute.js)
window.GAME.guard = { guardMeets, guardState, baitGuards, pvpOn };   // the soft directional block and the feint (player/jedi/guardline.js, enemies/duel.js)
import { standInfo } from './ui/showcase.js';
import { homeChapter } from './ui/home-view.js';
Object.assign(window.GAME, { homeStage: { info: standInfo, chapter: homeChapter, menu: () => setOverlayState('menu') } });   // the hero and the place on the home screen, for tests
Object.assign(window.GAME, { hub: { startHub, goWing, galaxy: openGalaxy, hubs: HUBS, point:(wing,x,z)=>hubPoint(G,wing,x,z), local:(x,z)=>hubLocal(G,x,z), get half(){return hubHalf(G,shared.arenaHalf);}, get linked(){return linkedHub(G);}, get wings(){ return curHub().wings; }, get id(){ return GAME.G.hubId; }, welcome: { get state(){ return welcomeState(); }, get stops(){ return welcomeStops(); }, get target(){ return welcomeState().target; }, forget: forgetWelcome, open: replayWelcome, tour: replayTour }, news: { get noted(){ return newsNoted(); }, forget: forgetNews }, launch: hubLaunch, home: homePlaces, homeCard: () => homeCard(GAME.G.hero), quests: () => newsSteps(GAME.G.hubId), forgetHome: forgetGrowthNews } });   // the hubs (game/hub.js), for tests and shots: wings are the current hub's
// the post-game (data/ngplus.js, game/profile.js): what the NEW GAME+ smoke suite (tools/smoke/ngplus.mjs) reads
import { CUSTOMIZE as CUSTOMIZE_ROWS } from './data/customize.js';
import { optionOpen as lookOpen } from './game/wardrobe.js';
import { captureRun as captureCampaignRun, resumeRun, writeSlot, loadSlotProgress } from './game/saves.js';
import { readSlot } from './game/saved-runs.js';
import { openFormsWindow, repickForms } from './game/meditation.js';
import { switchSlot, swapVariant } from './player/jedi/stance.js';
import { cycleSandboxSlot } from './game/sandbox.js';
Object.assign(window.GAME, { cycleSandboxSlot, resumeRun, saves: { readSlot, writeSlot, loadSlotProgress }, equipped: { switchSlot, swapVariant, pick: (three) => { openFormsWindow(); repickForms(three); } } });   // what is equipped, for smoke:one-save
import { SIDE_QUESTS as SIDE_LIST } from './data/side-quests.js';
import { pushPopup, popupUp, popupsWaiting, POPUPS } from './ui/popups.js';   // one pop-up at a time
import { showBanner } from './ui/banners.js';
import { upToast } from './game/upgrades.js';
Object.assign(window.GAME, { CUSTOMIZE: CUSTOMIZE_ROWS, optionOpen: lookOpen, captureRun: captureCampaignRun, SIDE_QUESTS: SIDE_LIST });
import * as GUN_MOVES_RT from './player/gun-moves.js';
import { GUN_MOVES as GUN_MOVES_DATA } from './data/gun-moves.js';
import { crosshairRay as XRAY } from './player/aim.js';
Object.assign(window.GAME, { gunMoves: { ...GUN_MOVES_RT, DATA: GUN_MOVES_DATA, ray: XRAY } });   // the guns' signature moves and mastery (player/gun-moves.js), for tests
import * as CREED_RT from './game/creed.js';
import { MANDO_SKILLS } from './data/skills.js';
import { PATH_TREE, PATH_WORDS } from './data/alignment.js';
Object.assign(window.GAME, { creed: { ...CREED_RT, MANDO_SKILLS, TROOPER_SKILLS, PATH_TREE, PATH_WORDS } });   // the gunners' light and dark cards (game/creed.js), for tests
Object.assign(window.GAME, { orderInfo, gateInfo, skyInfo, vexisRoom: VEXIS_ROOM, vexisStorm: VEXIS_STORM, atmos: ATMOS, vexisNum: VEXIS_NUM, heroes: heroesNow, sightClear });   // Darth Vexis's great pillars and his last storm (boss/vexis-room.js, vexis-storm.js) and who is in the fight, for tests and the duel bot
import * as RAIDS_RT from './data/raids.js';
import * as RUN_STATE from './game/run-state.js';
import './fx/cues.js';   // what a quiet callout does instead of its word (data/callouts.js)
import { resetReadout, noteDamage, beatenBy } from './game/readout.js';
import { wordUp, wordStats, clearWords, hitNumber, floater as sayWord, callout as sayBig } from './fx/floaters.js';
import { CALL as CALLOUTS, rankOf as calloutRank } from './data/callouts.js';
import { updateStrikeFx, strikesLive } from './fx/strikes.js';
import { updateGlints, glintsUp, bladeGlint } from './enemies/blade-glint.js';   // a feint, a thrust or an unblockable flashes on the foe's blade
import { updateDuelPlate, duelPlate } from './ui/duel-plate.js';   // the named duellist you face, at the top of the screen
import { cueLevel } from './game/cue-level.js';
import { updateBladeDim, bladeDim } from './player/blade-dim.js';
import { updateWork, workInfo } from './game/handwork.js';
Object.assign(window.GAME, { raids: RAIDS_RT });   // the raids (data/raids.js): what the raid smoke suite (tools/smoke/raid.mjs) reads
Object.assign(window.GAME, { readout: { reset: resetReadout, hit: (n, by) => noteDamage(n, null, by ? { src: by } : null), beatenBy } });   // what beat you (tools/smoke/payoff.mjs)
Object.assign(window.GAME, { words: { up: wordUp, stats: wordStats, clear: clearWords, say: sayWord, big: sayBig, hit: hitNumber, rank: calloutRank, cfg: CALLOUTS } });   // one word at a time (fx/floaters.js, data/callouts.js), for tests
import './ui/payoff-ui.js';   // what a run paid, on its results screen, and the closest prize (game/payoff.js, game/next-up.js)
import { book as prizeBook } from './ui/prizes-ui.js';   // every prize a hero can win, and what each asks (PROFILE › PRIZES)
import { payoff } from './game/payoff.js';
import { closestPrize, nextMission, winPays, payLine } from './game/next-up.js';
import { chapterPays } from './game/chapter-pays.js';
import { prizeShots } from './ui/prize-shots.js';
import * as ASSIGN from './game/assignments.js';
import { PLACES } from './data/places.js';
import { missionOpen as mpOpen } from './ui/missions-ui.js';
import { victory } from './game/summary.js';
Object.assign(window.GAME, { assign: { ...ASSIGN, open: mpOpen }, PLACES });   // for tests (tools/smoke/assignments.mjs)
Object.assign(window.GAME, { payoff: { get ledger(){ return payoff(); }, closestPrize, nextMission, winPays, payLine, chapterPays, prizeShots, victory }, prizeBook });   // for tests (tools/smoke/payoff.mjs, prizes.mjs)
import * as routeData from './data/routes.js';
import { routePlan, hasRoutes } from './world/routes.js';
import { updateRoutes, resetRoutes, routesInfo } from './game/routes.js';
import { updateWilds, wildsInfo, hurryWilds } from './game/wilds.js';
import { mind, quitField } from './beasts/brain.js';
import { soothe } from './beasts/wilds.js';
import { BEAST_TYPES } from './data/beasts.js';
import { WILDS } from './data/wilds.js';
import { postsInfo } from './game/routes/posts.js';
Object.assign(window.GAME, { routes: { ...routeData, routePlan, hasRoutes, reset: resetRoutes, sweep: sweepSolids, posts: postsInfo }, routesInfo, wildsInfo, hurryWilds, beasts: { mind, soothe, quitField, BEAST_TYPES, WILDS } });   // the heroes' own ways through a map (data/routes.js), for tests
import { keepsakeShot, keepsakeView } from './ui/keepsake-view.js';
import { setProfile } from './ui/profile-ui.js';
import { sithStore } from './data/force-sides.js';
import { openCeremony, openBuilder, ceremonyOn, clearCeremony } from './game/ceremony.js';
import { stepStage, stageState, pieceAt } from './ui/ceremony-stage.js';
import './ui/keepsakes-ui.js';   // PROFILE > KEEPSAKES
import * as KEEPS from './game/keepsakes.js';
import { KEEPSAKES } from './data/keepsakes.js';
Object.assign(window.GAME, { sithStore, sidePage: (of) => setProfile(true, 'home', of) });
Object.assign(window.GAME, { keepsakes: { ...KEEPS, all: KEEPSAKES, page: (of) => setProfile(true, 'keeps', of), shot: keepsakeShot, view: keepsakeView } });   // what the stories leave behind (game/keepsakes.js), for tests (tools/smoke/keepsakes.mjs)
window.GAME.ceremony = { open: openCeremony, builder: openBuilder, on: ceremonyOn, clear: clearCeremony, step: stepStage, stage: stageState, pieceAt };   // the saber built by hand (game/ceremony.js)
import { apprenticeTile } from './ui/apprentice-ui.js';   // the apprentice's tile on the PROFILE
window.GAME.APPRENTICE_UI = { apprenticeTile };   // (for tests: tools/smoke/apprentice.mjs)
import './ui/teachings-ui.js';   // PROFILE > MASTERS
import * as TEACH from './game/teachings.js';
import { TEACHINGS } from './data/teachings.js';
import { mastersOf, taughtBy } from './game/masters.js';
import { groundFires } from './player/teachings/mando.js';
import { birds } from './state.js';
Object.assign(window.GAME, { teachings: { ...TEACH, all: TEACHINGS, of: mastersOf, taughtBy, page: (of) => setProfile(true, 'masters', of), fires: groundFires, birds, openOn: trainOnLesson } });   // the masters and their ways (tools/smoke/teachings.mjs)
import * as COMMEND from './game/commendations.js';
import { watchRun } from './game/commendations.js';
import { friendsTile } from './ui/commendations-ui.js';
Object.assign(window.GAME, { commend: { ...COMMEND, tile: friendsTile } });   // what each player did in a shared run, and the thanks for it (tools/smoke/coop-commend.mjs)
import * as BATTALION from './allies/battalion.js';
import { BATTALION as BATTALION_DATA } from './data/battalion.js';
Object.assign(window.GAME, { battalion: { ...BATTALION, D: BATTALION_DATA } });   // the Jedi's calls to the clones as a whole, for tests (tools/smoke/battalion.mjs)
import { afterYouState } from './game/after-you.js';
import { lampApi } from './game/the-lamp.js';
import { quietShipApi } from './game/quiet-ship.js';
import { startSix, playSix } from './game/six-run.js';
import { otherDoorApi } from './game/other-door.js';
import { ashRoadApi } from './game/ash-road.js';
import { wardensClerkApi } from './game/wardens-clerk.js';
import * as CLERK_DATA from './data/wardens-clerk.js';
import { toveApi } from './game/tove.js';
import * as TOVE_DATA from './data/tove.js';
import { keeperApi } from './game/keeper.js';
import { staysApi } from './game/whoever-stays.js';
import { shipsApi } from './game/black-ships.js';
import * as SHIPS_DATA from './data/black-ships.js';
import { nightsApi } from './game/twenty-seven.js';
import * as NIGHTS_DATA from './data/twenty-seven.js';
import { roadApi } from './game/middle-road.js';
import * as ROAD_DATA from './data/middle-road.js';
import { chairApi } from './game/empty-chair.js';
import { lastLampApi } from './game/last-lamp.js';
import { jedhaSixApi } from './game/jedha-six.js';
import { crossedApi } from './game/crossed.js';
import { endsState } from './game/crossed-ends.js';
import { doorSixApi } from './game/door-six.js';
import * as DOOR_SIX_DATA from './data/door-six.js';
import * as LAST_DATA from './data/last-lamp.js';
import * as CHAIR_DATA from './data/empty-chair.js';
import * as STAYS_DATA from './data/whoever-stays.js';
import { thirtiethApi } from './game/thirtieth-night.js';
import * as THIRTY_DATA from './data/thirtieth-night.js';
import { vaelsNightApi } from './game/vaels-night.js';
import * as VNIGHT_DATA from './data/vaels-night.js';
import { countApi } from './game/empires-count.js';
import * as KEEPER_DATA from './data/keeper.js';
import * as COUNT_DATA from './data/empires-count.js';
import { houseApi } from './game/quiet-house.js';
import * as HOUSE_DATA from './data/quiet-house.js';
import { sevenApi } from './game/seven.js';
import * as SEVEN_DATA from './data/seven.js';
import * as ASH_DATA from './data/ash-road.js';
import * as OTHER_DATA from './data/other-door.js';
import * as QUIET_DATA from './data/quiet-ship.js';
import { CUT_SPOTS as QUIET_SPOTS } from './data/recuts.js';
import { sixSaved, sixOver, sixHostable, latestRun as latestSaved } from './game/saved-runs.js';
import { storeSet as storeNow } from './game/progression.js';
import { runKind as kindOfRun } from './net/foes.js';
Object.assign(window.GAME, { crossed: crossedApi, crossedEnds: endsState, six: { who: () => { pickWho('six'); GAME.G.storyHero = 'six'; }, start: startSix, play: playSix, saved: sixSaved, over: sixOver, hostable: sixHostable, store: storeNow, kind: kindOfRun, jediRun: () => latestSaved('jedi', null) }, ashRoad: { ...ashRoadApi, D: ASH_DATA }, stays: { ...staysApi, D: STAYS_DATA }, ships: { ...shipsApi, D: SHIPS_DATA }, nights: { ...nightsApi, D: NIGHTS_DATA }, road: { ...roadApi, D: ROAD_DATA }, chair: { ...chairApi, D: CHAIR_DATA }, last: { ...lastLampApi, D: LAST_DATA }, jedhaSix: jedhaSixApi, doorSix: { ...doorSixApi, D: DOOR_SIX_DATA }, seven: { ...sevenApi, D: SEVEN_DATA }, wardensClerk: { ...wardensClerkApi, D: CLERK_DATA }, tove: { ...toveApi, D: TOVE_DATA }, quietHouse: { ...houseApi, D: HOUSE_DATA }, keeper: { ...keeperApi, D: KEEPER_DATA }, count: { ...countApi, D: COUNT_DATA }, thirtieth: { ...thirtiethApi, D: THIRTY_DATA }, vaelsNight: { ...vaelsNightApi, D: VNIGHT_DATA }, otherDoor: { ...otherDoorApi, D: OTHER_DATA }, quietShip: { ...quietShipApi, D: QUIET_DATA, P: QUIET_SPOTS.quiet } });   // CROSSED OUT (tools/smoke/quiet-ship.mjs)
import { missionShelves, missionForHero } from './data/mission-groups.js';
import { remixable } from './data/remixes.js';
import * as OPEN_DOOR from './game/open-door.js';
import * as OPEN_DOOR_DATA from './data/open-door.js';
import { PORT } from './world/arenas/longwater.js';
Object.assign(window.GAME, { openDoor: { ...OPEN_DOOR, D: OPEN_DOOR_DATA, port: PORT } });   // the Jedi's last stand at Longwater (tools/smoke/open-door.mjs)
import * as LAST_FERRY from './game/last-ferry.js';
import * as LAST_FERRY_DATA from './data/last-ferry.js';
import { FERRY } from './world/arenas/marrowmere.js';
Object.assign(window.GAME, { lastFerry: { ...LAST_FERRY, D: LAST_FERRY_DATA, boat: FERRY } });   // THE LAST FERRY (tools/smoke/last-ferry.mjs)
import * as AFTER_YOU from './data/after-you.js';
import { STAGGER } from './data/heavy-stagger.js';
Object.assign(window.GAME, { battalionGrows: { profile: profileOf, state: growsState, line: missionLine, B: BLOCK, C: CRATE, camp: CAMP, kit: kitNow, roll: rollOf, choose: chooseKit }, lamp: lampApi, lampPage: { open: () => mpOpen('the-lamp'), shelf: (h) => missionShelves(h).some(s => s.id === 'crossed' && s.groups[0].missions.some(m => m.id === 'the-lamp')), elsewhere: (h) => missionForHero(MISSIONS['the-lamp'], h) || remixable(MISSIONS['the-lamp']) }, afterYou: { state: afterYouState, D: AFTER_YOU } });   // the Jedi's chapter with the clones, for tests (tools/smoke/after-you.mjs)

// how fast a story run gets powerful (tools/smoke/pace.mjs)
import { gainXp, skillSet as treeCards, skillEligible, capstoneWait } from './game/progression.js';
import { nextPointCost, xpTowardPoint } from './game/upgrades.js';
import { restoreRun } from './game/saves.js';
Object.assign(window.GAME, { pace: { gainXp, treeCards, skillEligible, capstoneWait, nextPointCost, xpTowardPoint, restoreRun } });
