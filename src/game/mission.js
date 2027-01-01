// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STORY MISSIONS: runs a mission (data/missions.js) objective by objective: hold a spot, slice consoles, take posts,
// walk someone across the field, chase a quarry, win a duel.
// Built from the objective kit (game/objectives.js) so later modes can reuse the same pieces.

import { makeNamed, enrageNamed } from './named-foe.js';
import { setScreen } from './run-state.js';
import { autosave } from './autosave.js';
import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { S } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';
import { eventAll, goingAll } from '../audio/events.js';
import { V3, clamp } from '../utils.js';
import { STANCES } from '../data/stances.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { shared, G, enemies, player, solids, isGunner, isMando, heroKey, recordOf } from '../state.js';
import { CFG } from '../data/config.js';
import { playerPos, maxHp } from '../player/helpers.js';
import { heroesHere } from '../player/players.js';
import { hurtPlayer } from '../player/damage.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { castId } from '../data/saber-cast.js';
import { namedDress } from '../data/named-looks.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { spawnEnemy, makeBossBar } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { findClearSpawn, standY } from '../world/collision.js';
import { patchSolids } from '../enemies/nav.js';
import { setDoorsOpen, doorsOpen, doorAt } from '../world/doors.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { animateCivilian, reachArms } from '../enemies/civilian.js';
import { startLevel, queueSpawn, checkUnlocks, partyWave } from './flow.js';
import { endRun } from './summary.js';
import { buildCrawler } from '../world/craft/crawler.js';
import { showBanner, bannerTap } from '../ui/banners.js';
import { storyBeat, comms, commsBusy, clearWords } from './story.js';
import { stageCard } from '../ui/hud-stage.js';
import { glanceAt, cancelGlance } from './glance.js';
import { hooks, coopRun } from '../net/run.js';
import { overlay, setOverlayState } from '../ui/menus.js';
import { showPanel, hidePanel, makeBeacon, makeConsole, setMarkerColor, pulseMarker, removeMarker,
         heroIn, nearHero, hostilesIn, hostilesAlive, setObjectiveHud, objectiveHud, mmss } from './objectives.js';
import { MISSIONS, MISSION_VOICE, MISSION_COLOR } from '../data/missions.js';
import { missionById, noteArcadeWin } from '../data/arcade.js';
import { readyFigures } from './foe-figure.js';
import { spreadDef } from '../world/spread.js';
import { storyVoice } from '../data/campaign.js';
import { homeGone } from './home-folk.js';
import { rollOf } from '../allies/kit.js';
import { voiceFrom, markVoice } from './voice-from.js';
import { chapterAt, askChoice } from './campaign.js';
import { sideChoice, sideChoiceDue } from './alignment.js';
import { SIDE_BY_ID } from '../data/side-quests.js';
import { ALLY_COLOR, addFriendRing, updateFriendRing, makeFriendTag } from '../fx/friend.js';
import { spawnSquad, addSquadmate, noteGuests, squadAides, squadIn, squadWanted, squadStanding, allies, regroupSquad } from '../allies/squad.js';
import { SQUAD } from '../data/allies.js';
import { collideSolids } from '../world/collision.js';
import { players, targetable } from '../player/players.js';
import { LOCK, lockRate } from './locks.js';
import { diffDmgMul, diffBossCheckpoint } from '../data/difficulty.js';
import { startBattleFx, stopBattleFx, updateBattleFx } from '../fx/battle.js';
import { roomToLook } from './blocking.js';
import { connected } from '../net/session.js';
import { runInTalk } from './run-in.js';
import { stepIn } from './duel-draw.js';
import { playDuelIntro, resetScenes, playScene, sceneOn, guestsAnswering } from './cutscene.js';
import { spawnFinale, dropFinale, phaseReached, guestPhase } from '../boss/finale.js';
import { reinIn, letGo, runSpeed, caughtBy, stumble, steady, standing, breath } from './runner.js';
import { ready } from './twists/foehand.js';
import { forgetRise } from './twists/getup.js';
import { inHand, playInHand } from './in-hand.js';
import { CHASE } from '../data/chases.js';
import { beginTwist, twistCast, updateTwist, endTwist, twistGate, twistTarget, twistStatus, twistNote, twistSnap, twistSync } from './twists.js';
import { beginHerRun, updateHerRun, endHerRun, herRunSnap, herRunSync, nameNow } from './her-run.js';
import { TAUNTS, SCARRED, SCARS, scarOf, pickLine } from '../data/duel-taunts.js';
import { punchIn } from '../engine/camera.js';
import { scarBody, markHit } from '../enemies/scars.js';
import { SCARS as CUTS } from '../enemies/kit.js';
import { puppetOf } from '../net/foes.js';
import { CIV, CIV_TUNE } from './civilians.js';
import { LANE, pickLanes, setLanes, clearLanes, warnLane, updateLanes, laneSpawn, safeSpot, firstWarning, lanesSnap, lanesSync } from './lanes.js';
import { noteMissionWon, noteSideWon, noteRaidWon } from './profile.js';
import { grantEarned } from './zone-gate.js';
import { grantFree } from './progression.js';
import { RAIDS } from '../data/raids.js';
import { medalsBegin, medalsEnd, medalNote, medalsTick, medalsHold, medalsMissed, medalsHostMissed, medalsResult } from './medals.js';
import { noteMedals, noteAssignment } from './profile.js';
import { sliceRate } from './slice-ways.js';
import { SLICE_WAY, SLICE_TEXT, CHARGE_COLOR } from '../data/slice-ways.js';
import { showMedals } from '../ui/medals-ui.js';
import { INFILTRATE, setInfiltrateKit, endInfiltrate, infiltrateFrac, infiltrateSnap, infiltrateGuestBegin, infiltrateGuestFrame } from './infiltrate.js';
import { INFIL } from '../data/infiltrate.js';
import { WALKER_KIND, bindWalker, clearWalker, walkerSnap, walkerSync, updateWalkerGuest, walkerWreck, walkerSkip, walkerComing } from './walker.js';
import { armDropIn } from './drop-in.js';
import { newPace, paceTick, paceSent } from './pacing.js';
import { PACE } from '../data/pacing.js';
import { HELD } from '../data/held-strike.js';
import { dealGroup, castGroup, letIn, costOf, resetLineups } from './lineups.js';
import { HAND, POST, TROUBLE, TROUBLE_WORDS, DOOR, DOOR_WORDS } from '../data/handwork.js';
import { navRoute } from '../enemies/nav.js';
import { offerWork, takeWork, takeCall, resetWork, workSnap, workGuest } from './handwork.js';
import { ADVANCE_KIND, FLEE_KIND, bindJourney, journeyAfter, updateJourney, journeySnap, journeySync, clearJourney, journeySpot, journeyPlace } from './journey.js';
import { KNOCK_KIND, STROLL_KIND, bindFinding, updateFinding, findingSnap, findingSync, findingSpot, findingFrac, clearFinding } from './finding.js';
import './film-found.js';
import { taviWaits } from './tavi-meet.js';
import { LAST_KIND, bindLastShip, lastShipSpot } from './last-ship.js';
import { bindReturns, updateReturns, clearReturns } from './returns.js';
import { TROOPER_KINDS, bindTrooperStory, updateTrooperStory, clearTrooperStory, skipTrooperStory, trooperSpot, trooperFrac, trooperEscape } from './trooper-story.js';
import { clearInHand } from './in-hand.js';
import { SNATCH_KIND, bindSnatch, updateSnatch, snatchSnap, snatchSync, snatchStart, snatchFrac, clearSnatch } from './snatch.js';
import { updateTrail, trailSnap, trailSync, clearTrail, trailTake, trailTaking } from './trail.js';
import { EXTRACT_KIND, ESCAPE_KIND, bindEndings, updateEndings, endingAfter, endingSnap, endingSync, endingSpot, clearEndings } from './endings.js';
import { RIDE_KIND, bindRide, setupRide, clearRide, rideFrac, skipRide, rideSnap, rideSync } from './ride.js';
import { payoffBegin } from './payoff.js';
import { clearsAfter, mopUp, mopping, endMop, mopSpots } from './mopup.js';
import { MOPUP_WORDS } from '../data/mopup.js';
import { HEAVYDOOR_KIND, RELAY_KIND, bindHeavyDoor, updateHeavyDoor, underFrac, doorSnap, doorSync, clearHeavyDoor } from './heavy-door.js';
import { noteHoth, HOTH_WON } from './hoth-home.js';
import { FRONT_KIND, bindFront, setupFront, updateFront, clearFront, postFront, frontFrac, frontSkip, frontSnap, frontSync, frontSpot } from './front.js';
import { routePlan } from '../world/routes.js';
import { chapterCharge } from '../ui/assignments-ui.js';
import { makeGuardian, stepGuardian, dropGuardian, guardianWire } from '../allies/guardian.js';
import { readyAllies } from '../allies/hero-ally.js';
import { dockDue, playDock, dockOn } from './dock.js';
import { crossDue, playCross, crossOn } from './dock-cross.js';
import { TRIAL_KIND, bindKnighting, updateKnighting, clearKnighting, skipTrial, trialFrac } from './knighting.js';
import { ABOARD_KIND, bindFerry, updateFerry, clearFerry, skipFerry, ferrySpot, ferryFrac, ferryPull } from './last-ferry.js';
import { TONE_KIND, ROLL_KIND, bindOpenDoor, updateOpenDoor, clearOpenDoor, skipOpenDoor, openDoorSpot, openDoorFrac } from './open-door.js';
import { NINE_KIND, COUNTED_KIND, bindQuietShip, updateQuietShip, clearQuietShip, skipQuietShip, quietFrac, quietSpot } from './quiet-ship.js';
import { UNDER_KIND, DAYBOOK_KIND, SEVEN_KIND, bindOtherDoor, updateOtherDoor, clearOtherDoor, skipOtherDoor, otherSpot } from './other-door.js';
import { BEDS_KIND, LAMP_KIND as SEVENLAMP_KIND, bindSeven, updateSeven, clearSeven, skipSeven, sevenSpot } from './seven.js';
import { SIT_KIND, GUARD_KIND, FARMROAD_KIND, BACK_KIND, bindThirtieth, updateThirtieth, clearThirtieth, skipThirtieth, thirtiethSpot } from './thirtieth-night.js';
import { CELLS_KIND, CRANE_KIND, DOOR_KIND, bindVaelsNight, updateVaelsNight, clearVaelsNight, skipVaelsNight, vaelsNightSpot } from './vaels-night.js';
import { ROADFIRE_KIND, ROADLAMP_KIND, ROADFIELD_KIND, bindRoad, updateRoad, clearRoad, skipRoad, roadSpot } from './middle-road.js';
import { updateKnightRoad } from './knight-road.js';
import { CROSSED_KINDS, bindCrossed, updateCrossed, clearCrossed, skipCrossed, crossedSpot } from './crossed.js';
import './spearhead-six.js';
import './chains-six.js';
import './throne-six.js';
import { bindEnds, updateEnds, clearEnds, skipEnds, endsSpot } from './crossed-ends.js';
import { JEDHASTEPS_KIND, JEDHAWINDOW_KIND, bindJedhaSix, updateJedhaSix, clearJedhaSix, skipJedhaSix, jedhaSixSpot } from './jedha-six.js';
import { DOORROAD_KIND, DOORFIRE_KIND, bindDoorSix, updateDoorSix, clearDoorSix, skipDoorSix, doorSixSpot } from './door-six.js';
import { LASTLAMP_KIND, bindLastLamp, updateLastLamp, clearLastLamp, skipLastLamp, lastLampSpot } from './last-lamp.js';
import { CHAIRHALL_KIND, CHAIRWAKE_KIND, bindChair, updateChair, clearChair, skipChair, chairSpot } from './empty-chair.js';
import { NIGHTMARKS_KIND, bindNights, updateNights, clearNights, skipNights, nightsSpot } from './twenty-seven.js';
import { ROADSIDE_KIND, GATEHOLD_KIND, FALL_KIND, bindShips, updateShips, clearShips, skipShips, shipsSpot } from './black-ships.js';
import { TRIALS_KIND, STAY_KIND, bindStays, updateStays, clearStays, skipStays, staysSpot } from './whoever-stays.js';
import { HIDE_KIND, ROUND_KIND, CALL_KIND, bindCount, updateCount, clearCount, skipCount, countSpot } from './empires-count.js';
import { HANDS_KIND, GATE_STAND_KIND, bindKeeper, updateKeeper, clearKeeper, skipKeeper, keeperSpot } from './keeper.js';
import { GATE_KIND, DAY_KIND, VALLEY_KIND, STAND_KIND, KNOCK_KIND as HOUSE_KNOCK_KIND, bindQuietHouse, updateQuietHouse, clearQuietHouse, skipQuietHouse, houseSpot } from './quiet-house.js';
import { HUNT_KIND, HUNTERS_KIND, bindTove, updateTove, clearTove, skipTove, toveSpot } from './tove.js';
import { COUNT_KIND as CLERKCOUNT_KIND, DESK_KIND, bindWardensClerk, updateWardensClerk, clearWardensClerk, skipWardensClerk, clerkSpot } from './wardens-clerk.js';
import { ROAD_KIND, RIVER_KIND, GATE_KIND as ASHGATE_KIND, bindAshRoad, updateAshRoad, clearAshRoad, skipAshRoad, ashFrac, ashSpot } from './ash-road.js';
import { LAMP_KIND, bindLamp, updateLamp, clearLamp, skipLamp, lampFrac } from './the-lamp.js';
import { REACH_KIND, RAMPS_KIND, bindAfterYou, updateAfterYou, clearAfterYou, skipAfterYou, afterYouSpot, afterYouFrac } from './after-you.js';
import { CRADLE_KIND, bindWarship, updateWarship, clearWarship, skipWarship, cradleSpot, cradleFrac } from './warship.js';

const RED = 0xff4a3a, GREEN = 0x7bffae;
const M = { on: false, def: null, i: 0, o: null, s: null, markers: [], props: [], fx: [], panelT: 0, waitT: 0, endT: 0, won: false, over: false,
            failT: 0, quarry: null, qHp: 0, vip: null,
            straight: false,   // a trial walked straight into (game/run-in.js): no banner and no wait, and whoever it is stands there already
            run: 0, guest: false, begun: -1, net: null };   // run counts restarts (a co-op guest follows it); guest: following the host's mission

// an objective as this hero plays it: its `hero` overrides laid over it, and per-hero words picked
const heroText = (v) => v && typeof v === 'object' ? heroKey(v) : v;
function forHero(o){
  const h = o.hero && heroKey(o.hero), r = h ? { ...o, ...h } : { ...o };
  if (r.title && typeof r.title === 'object') r.title = heroKey(r.title);
  return r;
}

export function missionDone(id, hero){ try { return localStorage.getItem('sw_mission_' + id + '_' + recordOf(hero)) === '1'; } catch(e){ return false; } }

// start a mission from the top, or (retry) from the objective you fell on. opts.chapter: a campaign chapter (game/campaign.js)
// plays it with the run's own build (no fixed kit, no grants, foes as tough as the run has got) and its chapter's name
export function startMission(id = 'refuge', fromObjective = 0, guest = false, opts = {}){
  let def = missionById(id) || MISSIONS.refuge; const ch = opts.chapter || null;   // a story mission, or an arcade contract (data/arcade.js)
  clearMission();
  if (!ch) payoffBegin('m:' + def.id, !!opts.retry);   // what this mission pays, for its results (game/payoff.js); a chapter's opens with the chapter
  if (!opts.retry) rageCk = null;   // (a fresh start fights every duel from the top: retryMission)
  if (!opts.retry){ forgetRise(); M.owed = false; }
  if (!opts.retry) resetScenes();   // a fresh start plays the mission's scenes again (a retry after a death or an escape doesn't)
  if (!opts.retry) M.wayTold = false;   // (the hero's own way with a console is taught once a mission: data/slice-ways.js)
  const sub = def.level.sub && typeof def.level.sub === 'object' ? heroKey(def.level.sub) : def.level.sub;
  const plan = routePlan(def);   // (the places it sends you to: the heroes' own routes are laid round them, world/routes.js)
  if (ch){
    startLevel(G.levelIdx, { level: { ...def.level, plan, ...ch.arena, name: ch.name, sub: ch.sub || sub }, mission: true, missionId: def.id, again: !!opts.retry, resume: !ch.fresh, chapter: true, foeLook: def.foeLook, squadCap: def.squadCap });   // the run's hero and build, on the mission's arena (or the chapter's own; fresh: a new run that opens on a mission, a story's prologue, starts a new build)
  } else {
    startLevel(0, { level: { ...def.level, plan, sub }, mission: true, missionId: def.id, again: !!opts.retry, foeLook: def.foeLook, squadCap: def.squadCap });   // fresh hero, kit and stats, on the mission's arena
    for (const k of (def.grant && heroKey(def.grant)) || []) if (grantEarned(k) && grantFree(k)) G.unlocked[k] = true;   // (only what this hero's story has handed out: game/zone-gate.js)
    G.waveTotal = def.kit; checkUnlocks();                 // a mid-run kit: forms, Force jump / jetpack boosters, dual blasters
    G.waveTotal = def.foeTier || 0;   // ...but foes as tough as the first wave (HP and elite odds climb with waveTotal); an arcade contract's threat sets its own
  }
  const straight = !!(ch && ch.straight && !opts.retry);
  if (opts.retry || straight) shared.opening.stop();   // (a place they know: no first picture of it, game/first-picture.js)
  resetLineups(!!opts.retry);   // (game/lineups.js: a fresh deck, nobody met yet)
  const rawDef = def;   // (the medals' par is worked out on the mission as written: data/medals.js spreads it itself)
  def = spreadDef(def);   // on a map built wider than it was laid out, its points move with the map (world/spread.js)
  const title = typeof def.title === 'object' ? heroKey(def.title) : def.title;
  G.arcadeDmg = def.dmgMul || 1;   // an arcade twist can make foes hit harder (game/survival.js enemyDmgScale)
  if (!ch) G.ngMuts = def.muts ? [...def.muts] : [];   // a veteran side mission's mutators (data/side-quests.js `muts`, data/ngplus.js); a chapter's are its own (game/campaign.js)
  Object.assign(M, { on: true, def, i: fromObjective, o: null, s: null, fx: [], panelT: 0, endT: 0, won: false, failT: 0, quarry: null, qHp: 0, vip: null, run: M.run + 1, straight, carry: (opts.retry && M.carry) || {}, guest, begun: -1, net: null,
                     alarmed: opts.retry ? !!M.alarmed : false, chapter: ch, title, kick: ch ? ch.kicker : (def.raid ? 'RAID · ' : def.arcade ? 'CHALLENGE · ' : def.side ? 'SIDE MISSION · ' : 'MISSION · ') + title });
  medalsBegin(rawDef, !!opts.retry);   // the medals' count (game/medals.js): a retry keeps it running
  const at = (straight && ch.from) || (fromObjective && def.objectives[fromObjective].start) || def.start, st = at && roomToLook(at);   // a retry may begin further along (and room for the camera behind them: game/blocking.js)
  shared.secretFrom = def.start || st || null;   // where the map's secrets are walked out from (game/secrets.js): the same for every player and every retry
  if (st){ playerPos().set(st[0], standY(st[0], st[1]), st[1]); G.yaw = player.faceYaw = st[2] || 0; regroupSquad(); }   // (the trooper's clones come along: startLevel called them in where the map begins)
  if (ch && ch.shipGone) shipGone();   // (the refuge after its last transport left: the Jedi's first trial)
  readyFigures(def.objectives.map(o => forHero(o)), id);   // (whoever its duels are with, as their cutscene figure: game/foe-figure.js)
  noteGuests((ch && ch.guests) || def.guests);   // (both screens: a co-op guest draws them by name, allies/squad.js syncNetSquad)
  // whoever joins you part-way as a hero (a co-op guest hears of every one of them part-way)
  readyAllies([...((ch && ch.guests) || def.guests || []).filter(d => guest || (d.joins && d.joins.at >= fromObjective)), ...def.objectives.slice(fromObjective).flatMap(o => twistCast(forHero(o)))]);
  if (guest){   // co-op guest: the host runs the objectives; this browser shows them (coopMissionSync)
    const fresh = G.coopJoin;   // (joining from the menu, not back in after a dropped link)
    G.coopGuest = true; G.coopWasGuest = true; G.coopJoin = false;
    M.i = -1; M.run = -1;
    if (def.battle) startBattleFx(isMando() ? 0xffa040 : 0x4aa8ff);
    if (straight) hush(); else showBanner('CO-OP MISSION', 'Fighting alongside the host.', 3.0);
    // joined after the host moved on: set down with the party, or at the objective they're on (game/drop-in.js)
    if (fresh) armDropIn('mission', { fallback: () => { const o = M.def && M.net && M.net.i > 0 && M.def.objectives[M.net.i]; return o && o.start ? o.start : null; } });
    return;
  }
  if (def.quarry) placeQuarry(def.objectives[fromObjective], fromObjective);
  if (def.escort) placeVip(fromObjective);
  // a STRIKE TEAM mission: the squad forms up beside the hero (allies/squad.js), and the wider battle rages past the walls
  if (def.squad && fromObjective >= (def.squadFrom || 0)) spawnSquad(def.squadCap ? Math.max(0, def.squadCap - allies.length) : def.squad, st, def.squadMen);   // (a capped squad counts the trooper's own, already called in)
  // a story's guest fighters for the chapter (the Jedi's Jakku: the Mandalorian after the same cores), beside the squad
  // (one who `leaves` part-way is not back for a retry past that: game/onset.js sees them off)
  if (ch && ch.guests) ch.guests.filter(d => !(d.joins && fromObjective < d.joins.at)).filter(d => !(ch.leaves && ch.leaves.who === d.name && fromObjective >= ch.leaves.at)).forEach((d, i) => addSquadmate(d.post ? { x: d.post[0], z: d.post[1] } : st && { x: st[0] + (i % 2 ? 2.2 : -2.2), z: st[1] - 1.5 }, { def: d, cap: 99 }));
  if (def.battle && fromObjective >= (def.ahead || 0)) startBattleFx(isMando() ? 0xffa040 : 0x4aa8ff);
  // retrying past the evacuation: the transport has already gone
  if (def.objectives.slice(0, fromObjective).some(o => o.kind === 'hold' && o.evacuees)) shipGone();
  // retrying past the walker: it already lies where it fell (game/walker.js)
  const wi = def.objectives.findIndex((o, k) => k < fromObjective && o.kind === 'walker');
  if (wi >= 0) walkerWreck(forHero(def.objectives[wi]), wi);
  frontUp(fromObjective);
  setupRide(def, fromObjective);
  // the opening banner (startLevel's) gets its moment before the first objective begins
  M.waitT = straight ? (connected() ? 1.2 : 0.02) : 2.8;   // (a party: each guest's screen builds the place too, before its entrance is called)
  if (straight) hush();
  setObjectiveHud({ kicker: M.kick, title: forHero(def.objectives[fromObjective]).title, status: 'STAND READY', frac: null });
}
// the two armies of a moving front (game/front.js) are on the field from the first moment, and yours is still there after it
// (a mission may have two of them: the one it is at, or came to last)
const frontAt = (i = M.i) => { let at = -1; M.def.objectives.forEach((o, k) => { if (o.kind === 'front' && (at < 0 || k <= i)) at = k; }); return at; };
const menAt = (i) => Math.max(0, M.def.objectives[i].men ?? i - frontAt(i) - 1);   // which of its posts they are at for objective i (data/front.js garrison)
const swarmed = () => M.def.twist === 'swarm' ? 2 : 0;   // (an arcade contract's SWARM: more of them to a row)
function frontUp(i){
  const at = frontAt(i);
  if (at >= 0 && !(i < at && M.def.objectives[at].later)) setupFront(M.def.objectives[at].map, i <= at ? 'front' : 'after', true, i > at ? menAt(i) : 0, swarmed());
}
export function startCoopMission(id){ startMission(id, 0, true); }
/* THE DUEL'S SECOND HALF IS A CHECKPOINT — fall after a duel foe's rage and the retry begins it already raged, at its
   rage threshold (on the difficulties that keep a boss checkpoint: data/difficulty.js). The first half stays won. A final
   boss (the Marshal, Kharel, a raid's) comes back at the start of the phase he had reached (boss/finale.js phaseReached). */
let rageCk = null;   // { id, i, phase }: the mission and the duel objective whose rage was reached, or how far into a final boss (his phase)
export function retryMission(){
  medalNote('fell');   // (a retry is a fall: the bonus goal that asks for none is missed)
  const phase = retryPhase(), s = M.s, o = M.o;
  rageCk = phase > 1 || (M.def && o && o.kind === 'duel' && s && s.raged && o.rage && diffBossCheckpoint()) ? { id: M.def.id, i: M.i, phase } : null;
  M.owed = !!(M.def && !M.guest && mopping() && s && s.tavi === 'clear' && o.kind !== 'duel');   // (...but somebody still has something to ask him: back to that, with the rest of it done)
  const past = M.def && !M.guest && !M.owed && mopping() && !(o && o.kind === 'extract') && M.i + 1 < M.def.objectives.length ? 1 : 0;   // (it was done, and only the last of them were left: on to the next one)
  startMission(M.def ? M.def.id : (G.missionId || 'refuge'), M.def ? M.i + past : 0, false, { chapter: M.chapter, retry: true }); }
// the phase a retry of this objective would start a final boss at (1: from the top, or no final boss)
export function retryPhase(){
  const o = M.o, s = M.s;
  return M.def && !M.guest && o && o.kind === 'duel' && o.finale && s && diffBossCheckpoint() ? phaseReached(s.foe) : 1;
}
export function missionTitle(id, hero = G.hero){ const t = (missionById(id) || MISSIONS.refuge).title; return typeof t === 'object' ? heroKey(t, hero) : t; }   // (a hero with no title of its own takes heroKey's fallback)
function clearMission(){
  cancelGlance(); M.told = -1;
  for (const m of M.markers) removeMarker(m);
  M.markers = [];
  for (const p of M.props) scene.remove(p);
  M.props = []; M.fx = []; M.quarry = null; dropVip(); M.guest = false; M.net = null; M.begun = -1; M.pn = null; M.pnSeen = undefined; M.gk = null; M.over = false;
  CIV.list.length = 0; CIV.onAim = null;
  clearLanes();
  endTwist(true); endHerRun();
  endInfiltrate();
  clearWalker();
  clearJourney();
  clearSnatch();
  clearFinding();
  clearTrail();
  clearTrooperStory(); clearReturns(); clearAfterYou(); clearOpenDoor(); clearFerry(); clearWarship(); clearKnighting(); clearLamp(); clearQuietShip(); clearOtherDoor(); clearAshRoad(); clearSeven(); clearWardensClerk(); clearTove(); clearQuietHouse(); clearKeeper(); clearCount(); clearVaelsNight(); clearThirtieth(); clearStays(); clearShips(); clearNights(); clearRoad(); clearChair(); clearLastLamp(); clearDoorSix(); clearJedhaSix(); clearCrossed(); clearEnds();
  clearEndings(); endMop();
  clearFront(); clearHeavyDoor();
  clearRide();
  resetWork();
  stopBattleFx();
  if (M.on) hidePanel();
  M.on = false;
  MUSIC.setCue(null);
  setObjectiveHud(null);
}
export function endMission(){ medalsEnd(); readyAllies([]); if (M.on || M.markers.length) clearMission(); }
// co-op HOST HANDOFF (net/foes.js takeOver): this guest now runs the mission, from the objective the old host was on
// (beaten: its final boss was on his knees by then)
export function takeOverMission(beaten = false){
  if (!M.on || !M.guest || !M.def) return false;
  const id = M.def.id, i = Math.max(0, M.i), chapter = M.chapter, o = M.def.objectives[i];
  rageCk = o && o.finale && (beaten || guestPhase() > 1) ? { id, i, phase: beaten ? 3 : guestPhase(), beaten } : null;   // (the old host's boss had got this far)
  clearMission();
  startMission(id, i, false, { chapter, retry: true });
  return true;
}

// who speaks a mission's lines: in the campaign, the story's voice for the chapter (Master Vael, then General Kast, in
// the Jedi's); in the Missions list, the hero's own
// (...unless the campaign has them a prisoner right now, as home shows it too: whoever took over their comlink speaks)
// (the fourth: the home place of whoever that is, in case the story has killed them, and who it is then)
const TAKEN = { jedi: ['temple', 'vael', 'GENERAL KAST', 'kast', () => rollOf().gone.sexton ? 'HINGE' : 'COMMANDER SEXTON'], trooper: ['kamino', 'captain', 'SGT. VANT'] };
const standingVoice = () => { const t = TAKEN[G.hero]; return t && homeGone(t[0], t[1]) ? t[3] && homeGone(t[0], t[3]) ? t[4]() : t[2] : heroKey(MISSION_VOICE); };
const missionVoice = () => { const c = G.chapter >= 0 && chapterAt(G.chapter); return c ? storyVoice(undefined, c) : (M.def && M.def.voice) || standingVoice(); };   // (an arcade contract: DISPATCH)
// an objective's line: a campaign chapter's story can say it its own way (its `says`, by objective: data/campaign-jedi.js).
// i: which objective it is (o is this run's own copy of it: forHero, so it can't be looked up in the mission's list)
function sayLine(o, i){
  const c = G.chapter >= 0 && chapterAt(G.chapter);
  return (c && c.says && c.says[i]) || heroText(o.say);
}
// a hold's evacuees, as the campaign chapter's story has them (the Jedi's Lothal: the pens' children, not prisoners)
const evac = (o) => M.chapter && M.chapter.evacuees ? { ...o.evacuees, ...M.chapter.evacuees } : o.evacuees;
// An objective's words: its task is on the objectives list (top right, it flashes as the objective begins: ui/hud.js) and on
// the objective banner, so no card repeats it over the hero. Its line is said on the comms strip, after anything the strip is
// already saying (a chapter's opening lines). opts.told: the hand-off already said it (handOff)
function say(o, opts = {}){
  const line = opts.told ? '' : sayLine(o, M.i);
  if (line) comms({ who: missionVoice(), say: line }, { remote: true, front: !commsBusy() });   // (each screen says its own: a co-op guest runs say too)
}
function fieldSpawn(type, x, z, opts){
  if (!opts) type = letIn(type, M.i);   // (a story's first run: nobody before their chapter, game/lineups.js)
  const s = findClearSpawn(x, z, 1.0);
  spawnEnemy(type, V3(s.x, 0, s.z), opts);
  return enemies[enemies.length - 1];
}
// a story chapter played late (the Act II world left for second: a chapter's `harder`, data/campaign-jedi.js) has its foes dug in:
// one more of each group's first kind
// (a party gets half a group more for each extra hero, from the same kinds: game/flow.js partyWave)
// (opts.pace: the pace that called it in, game/pacing.js: a plain group becomes a line-up from its second one on, and what
// it weighed is charged to the pace. Every group passes the story's first meetings: game/lineups.js)
function queueGroup(g, opts){
  const list = [], P = opts && opts.pace;
  g = dealGroup(g, { objective: M.i, nth: P ? P.n : 0, duel: !!M.o && M.o.kind === 'duel', duels: !(M.o && M.o.kind === 'walker') });   // (nobody to cross blades with while his hands are on the cable: a duellist wouldn't wait for him, data/duel-bubble.js ROOM)
  if (P) paceSent(P, costOf(g));
  for (const t in g) for (let n = 0; n < g[t]; n++) list.push(t);
  for (const t of partyWave(list)) queueSpawn(t, opts);
  const first = Object.keys(g).find(t => t !== 'duelist' && t !== 'acolyte') || 'grunt';   // (never one more duellist)
  if (M.chapter && M.chapter.harder && first) queueSpawn(first, opts);
  if (M.alarmed && first) for (let k = 0; k < INFIL.after; k++) queueSpawn(first, opts);   // the alarm went up on an infiltrate (game/infiltrate.js): they send more from then on
}
// a clear spot on the edge ring, within an arc of it, never in reach of a hero or the people being protected (game/lanes.js)
function arcSpawn(a0, a1){ return safeSpot(() => arcPoint(a0, a1)); }
function arcPoint(a0, a1){
  const a = a0 + Math.random() * (a1 - a0);
  let x, z;
  if (shared.arenaBig){   // a battle map's edge is a minute's run away: come in from that side of the hero instead
    const p = playerPos(), r = 28 + Math.random() * 12, hx = shared.arenaHalf - 4, hz = shared.arenaHalfZ - 4;
    x = Math.max(-hx, Math.min(hx, p.x + Math.cos(a) * r)); z = Math.max(-hz, Math.min(hz, p.z + Math.sin(a) * r));
  } else { const r = shared.arenaHalf * (0.74 + Math.random() * 0.14); x = Math.cos(a) * r; z = Math.sin(a) * r; }
  const s = findClearSpawn(x, z, 0.9);
  return V3(s.x, 0, s.z);
}
// sweep what's left of the field (between objectives) without counting it as kills
function sweepField(){
  for (const e of enemies){
    if (!e.dead) burst(V3(e.group.position.x, 1.2, e.group.position.z), 0xffd28a, 10, 4, 3, 0.8);
    removeEnemy(e);
  }
  enemies.length = 0;
  G.spawnQueue.length = 0;
}
function patchUp(){
  if (player.hp > 0 && player.hp < maxHp()){
    const healed = Math.round((maxHp() - player.hp) * 0.6);
    player.hp += healed;
    floater(V3(playerPos().x, 1.0, playerPos().z), '+' + healed, '#7bffae');
  }
  player.force = CFG.player.maxForce;
  if (isGunner()) player.jet = player.jetMax;
}

/* ============================================================
   OBJECTIVES — each kind has a begin and an update
   ============================================================ */
/* Each kind also names the music CUE it plays (audio/music.js CUES; an objective's `music` field overrides it) and
   music(o, s) reports how it's going: { urgency 0..1, danger, focus }. */
/* THE FOE STEPS IN ONLY ONCE EVERY SCREEN'S ENTRANCE IS OVER. The entrance has a stand-in walk up to the mark (game/cutscene.js
   playDuelIntro), and the real foe takes its place when the scene ends. In a shared fight this objective keeps running under
   a scene (the world only holds), so without this the real one stepped in on the next frame, beside the stand-in, on the
   host's screen and the guests' alike: two bosses in the entrance, one in the fight. So it waits while this screen's scene
   plays, while any guest's copy of it still plays (coopRun.guestScene), until every guest has answered the word to play it
   (game/cutscene.js guestsAnswering: on a slow link the answer can take longer than the grace), and a moment after for a
   guest whose copy started late; never longer than INTRO_HOLD.max (a word lost on the link can't hold the fight off for good) */
const INTRO_HOLD = { grace: 1.2, max: 45 };   // (s, on the wall clock: a background tab's frames come slow and capped)
function introHeld(s){
  if (!(s.sceneHold > 0)) return false;
  const now = performance.now() / 1000;
  if (sceneOn() || coopRun.guestScene || guestsAnswering()){ s.graceAt = now + INTRO_HOLD.grace; s.holdAt = s.holdAt || now; return true; }
  if (!coopRun.live || now - (s.holdAt || now) > INTRO_HOLD.max || now >= (s.graceAt || 0)){ s.sceneHold = 0; return false; }
  return true;
}

// a console done: lit green, its line, and anything it was hiding
// a console or a door being worked, heard at it: how (game/slice-ways.js, data/handwork.js DOOR), and how far along
const doorSpot = o => { const d = doorAt(o.door), [x, z] = d ? d.at : o.stack; return V3(x, 1.2, z); };
function worked(c, way, was, now, time){
  const at = V3(c.x, 1.2, c.z), u = now / time;
  if (way === 'rip' || way === 'cut') goingAll(way === 'cut' ? 'torch' : 'rip', at, u);
  else if (Math.floor(now * 4) !== Math.floor(was * 4)) eventAll(way === 'charge' ? 'tick' : way === 'stack' ? 'brace' : 'work', at, { u });
}
function finishConsole(o, c){
  if (c.done) return;
  c.done = true;
  setMarkerColor(c.m, GREEN); c.m.userData.beam.visible = false; c.m.userData.done = true;
  burst(V3(c.x, 1.2, c.z), GREEN, 16, 6, 4, 0.8); S.reward(1);
  floater(V3(c.x, 1.8, c.z), o.consoleName ? o.consoleName + ' ' + (o.consoleDone || (o.consoleName === 'CHARGE' ? 'SET' : 'SECURED')) : 'UPLINK DOWN', '#7bffae');
  // a console can hold something more than its objective (the Jakku cruiser's holocron): its own banner
  const found = c.def.found && (heroKey(c.def.found) !== undefined ? heroKey(c.def.found) : c.def.found);
  if (found) showBanner(found[0], found[1] || '', 2.6, { kicker: 'FOUND' });
}
// an objective's reinforcements, by its pace (game/pacing.js): true when a group should be sent now. The last half of the
// last console or post, and the last stretch of an escort, get no more rests
function trickles(o, s, dt){
  const last = o.kind === 'sabotage' ? s.cons.filter(c => !c.done && c.prog < o.time * 0.5).length === 0
    : o.kind === 'capture' ? s.k === o.posts.length - 1 && !!s.cur && s.cur.prog > o.time * 0.5 : objectiveFrac(o, s) >= PACE.finale;
  return paceTick(s.pace, dt, { every: o.trickle.every, cap: o.trickle.cap, alive: hostilesAlive() + G.spawnQueue.length, last });
}
/* TROUBLE partway through a hold (data/handwork.js): the ramp jams, the relay drops. Host only: a guest is shown its marker
   and can put it right with its own hands. Returns what the HUD says while it's wrong ({ hud, on }), or null */
function trouble(o, s, dt){
  if (o.trouble === false || o.twist || o.boss || o.time < (o.evacuees ? TROUBLE.line : TROUBLE.from)) return null;
  let T = s.trouble;
  if (!T){
    if (s.prog < o.time * TROUBLE.at) return null;
    // a spot a run away from the zone, off the evacuees' walk and out of the lanes' mouths
    const path = o.evacuees && o.evacuees.path || [], far = (x, z, list, d) => list.every(q => Math.hypot(q[0] - x, q[1] - z) > d);
    let at = null; s.trFrom = findClearSpawn(o.at[0], o.at[1], 0.8);
    for (let i = 0; i < 24 && !at; i++){
      const a = Math.random() * Math.PI * 2, d = TROUBLE.dist[0] + Math.random() * (TROUBLE.dist[1] - TROUBLE.dist[0]);
      const p = findClearSpawn(o.at[0] + Math.sin(a) * d, o.at[1] + Math.cos(a) * d, 1.4), off = Math.hypot(p.x - o.at[0], p.z - o.at[1]);
      if (off > TROUBLE.dist[0] - 2 && off < TROUBLE.dist[1] + 3 && far(p.x, p.z, path, 4) && far(p.x, p.z, s.lanes.map(l => [l.x, l.z]), 7) && !!navRoute(s.trFrom.x, s.trFrom.z, p.x, p.z)) at = p;
    }
    if (!at){ s.trouble = { done: true }; return null; }
    const W = TROUBLE_WORDS[o.trouble || (o.evacuees ? 'ramp' : 'relay')];
    const m = makeConsole(at.x, at.z, Math.atan2(o.at[0] - at.x, o.at[1] - at.z), TROUBLE.color, 0);
    M.markers.push(m);
    T = s.trouble = { x: at.x, z: at.z, m, prog: 0, done: false, W };
    showBanner(W.name, W.task, 3.2, { kicker: 'TROUBLE' });
    burst(V3(at.x, 1, at.z), TROUBLE.color, 24, 7, 4, 0.9); S.boom(V3(at.x, 1, at.z), 0.5);
  }
  if (T.done) return null;
  const id = 't' + M.i, on = heroIn(T.x, T.z, TROUBLE.r);
  offerWork({ id, x: T.x, z: T.z, r: TROUBLE.r, kind: 'beat', what: 'fix' });
  T.prog = Math.max(0, T.prog + (on ? dt * HAND.idle : squadIn(T.x, T.z, TROUBLE.r + 1.5) ? dt * TROUBLE.squad : 0) + takeWork(id));
  pulseMarker(T.m, dt, G.gt); T.m.userData.beam.visible = !on;
  if (T.prog >= TROUBLE.time){
    T.done = true; setMarkerColor(T.m, GREEN); T.m.userData.done = true; T.m.userData.beam.visible = false;
    showBanner('', T.W.done, 1.6); S.reward(1); burst(V3(T.x, 1.2, T.z), GREEN, 16, 6, 4, 0.8);
    return null;
  }
  return { hud: T.W.hud, on };
}
const KINDS = {
  hold: {
    cue: 'defend',
    music: (o, s) => ({ urgency: s.prog / o.time, danger: s.rate === 0, focus: s.inZone }),
    begin(o, s){
      s.prog = 0; s.pulse = 0; CIV.onAim = o.evacuees ? (e) => huntAim(o, s, e) : null; s.pace = newPace(2.5, o.pulses.reduce((a, g) => a + costOf(g), 0) / o.pulses.length); s.stage = 0;
      if (o.twist && o.twist.zones) o.at = o.twist.zones[0];   // a hold that falls back (the heat twist): its first stand (o is this run's copy)
      // the routes its waves come in by, well away from the people being got out (game/lanes.js), and the waves on their way
      s.lanes = pickLanes(o, o.evacuees ? evac(o).path : null); s.laneAt = o.at; s.inc = []; s.lastLane = -1;
      // a hold with a line (every 'get them out'): the zone is the line itself, from where it starts to the way out, and
      // the troops come for the people, not a spot on the floor (its lanes are still picked round o.at in the data)
      s.escort = !!(o.evacuees && evac(o).escort !== false) && !(o.twist && o.twist.zones);   // (every line walks out, unless its data says not: escort false)
      if (s.escort){ const p0 = evac(o).path[0]; s.at = [p0[0], p0[1]]; o.at = s.at; }   // (o is this run's copy; its own array, so the data's stays put)
      s.goalPos = V3(o.at[0], 0, o.at[1]);
      M.markers.push(s.zone = makeBeacon(o.at[0], o.at[1], o.y || 0, heroKey(MISSION_COLOR), o.r / 0.9));
      if (o.evacuees) beginEvacuees(evac(o), s);
      setLanes(s.lanes);
    },
    update(o, s, dt){
      if (inHand()) return;   // (a scene in his hands on the hold itself, game/twists/getup.js: nothing comes, and no time goes by)
      if (s.tavi === 'clear' && s.kids) updateEvacuees(evac(o), s, dt, 1, 1);   // (the last of the line goes on aboard meanwhile)
      if ((s.tavi === 'clear' || s.tavi === 'on') && taviAsks(o, s, dt)) return;
      if (o.twist && o.twist.zones) fallBack(o, s);
      if (o.twist && o.twist.zones && s.laneAt !== o.at){ s.laneAt = o.at; s.lanes = pickLanes(o, o.evacuees ? evac(o).path : null); setLanes(s.lanes); }   // (the stand moved: so do its lanes)
      if (s.escort) followLine(o, s, dt);
      const officers = enemies.some(e => !e.dead && !e.converted && e.type === 'officer');
      const alive = hostilesAlive() + G.spawnQueue.length + s.inc.reduce((n, w) => n + w.n, 0);
      // climb: the pressure rises as the clock runs (the waves come quicker, and more of them are let on at once)
      const climbF = o.climb ? o.climb * Math.min(1, s.prog / o.time) : 0;
      const last = s.prog >= o.time * PACE.finale;
      const send = paceTick(s.pace, dt, { every: o.every[officers ? 0 : 1] * (1 - climbF * 0.55), cap: o.cap + Math.round(climbF * 4), alive, last });
      if (s.pace.turned === 'breath' && s.prog < o.time * 0.9) showBanner('', 'THEY FALL BACK · CATCH YOUR BREATH', 1.8);
      if (last && !s.lastStand){ s.lastStand = true; if (o.time > 20) showBanner('', 'THE LAST PUSH', 1.6); }
      if (send){
        if (s.lanes.length){
          // the wave is called in: its lane lights up first, and the troops step out of it LANE.warn seconds later
          const wave = ++s.pulse, g = o.pulses[(wave - 1) % o.pulses.length];
          const pick = s.lanes.length > 1 ? s.lanes.filter(l => l.i !== s.lastLane) : s.lanes, lane = pick[Math.floor(Math.random() * pick.length)];
          s.lastLane = lane.i;
          warnLane(lane);
          s.inc.push({ lane, wave, g, t: LANE.warn, n: Object.values(g).reduce((a, b) => a + b, 0) });
          const who = o.evacuees ? heroKey(evac(o).name) || 'LINE' : '';
          if (firstWarning()) showBanner('INCOMING', 'The red lane is where they come in. Meet them there' + (who ? ', before they reach the ' + who.toLowerCase() : '') + '.', 3, { kicker: 'WATCH THE LANES' });
          else showBanner('', officers ? 'AN OFFICER CALLS IN REINFORCEMENTS' : 'REINFORCEMENTS INCOMING', 1.4);
        }
      }
      for (let i = s.inc.length - 1; i >= 0; i--){
        const w = s.inc[i];
        if ((w.t -= dt) > 0) continue;
        s.inc.splice(i, 1);
        const goal = { pos: s.escort ? s.goalPos : V3(o.at[0], 0, o.at[1]), aggro: o.aggro };   // they come for the ramp (or the line), not for you
        queueGroup(w.g, { pace: s.pace, at: () => laneSpawn(w.lane), then: e => {
          if (!e) return;
          e.goal = goal;
          // from the second wave on, one rifle at a time is sent at the people being got out (game/civilians.js)
          if (s.kids && w.wave >= CIV_TUNE.hunt.every && e.t.ranged && !e.t.grenade && !enemies.some(f => f !== e && !f.dead && !f.converted && f.civHunt)) e.civHunt = true;
        } });
      }
      updateLanes(dt, G.gt);
      const inZone = heroIn(o.at[0], o.at[1], o.r), foes = hostilesIn(o.at[0], o.at[1], o.r);
      // the zone covers the people too: a hero standing by someone in the line (outside the zone) is holding it, so
      // guarding them never costs the hold (a foe left standing in the zone still halves it)
      const byLine = !inZone && s.kids && s.kids.some(k => k.m.visible && heroIn(k.m.position.x, k.m.position.z, EVAC_HIT.guard));
      // squadRate: squadmates ordered onto the zone (H) keep it ticking while you're away; a foe in it halves that
      const mates = o.squadRate ? squadIn(o.at[0], o.at[1], o.r) : 0;
      if (o.squadRate && !inZone) squadWanted(o.at[0], o.at[1], o.r);   // (a Jedi's or a Mandalorian's squad goes unasked)
      let rate = inZone ? 1 : byLine ? (foes ? 0.5 : 1) : mates ? o.squadRate * (foes ? 0.5 : 1) : foes ? 0 : o.awayRate ?? 0;
      const gate = o.twist && twistGate(o.at[0], o.at[1], twistCtx);   // its twist can hold it up (game/twists.js)
      if (gate) rate *= gate.rate;
      if (o.boat) rate *= ferryPull();   // (it is the ferry they are holding for: as fast as its winches turn, game/last-ferry.js)
      const bad = trouble(o, s, dt);   // something away from the spot has gone wrong (data/handwork.js TROUBLE)
      if (bad) rate *= TROUBLE.slow;
      // one of the line is down (shot, or caught in a blast): nobody gets aboard until they're up again
      const hurt = s.kids ? s.kids.filter(k => k.down > 0).length : 0;
      if (hurt) rate = 0;
      // boss: someone comes for the zone in person this far in, and it can't be finished while they're standing
      const B = o.boss;
      if (B && !s.boss && s.prog >= o.time * (B.frac ?? 0.75)){
        const [bx, bz] = B.from || o.at;
        s.boss = spawnInquisitor(forHero(B), [bx, bz], { line: heroText(forHero(B).line), kicker: B.kicker });
        storyBeat('duel', { name: B.name, quarry: false });   // (a chapter's rival line for him, as a duel's would be)
        if (s.boss) s.boss.goal = { pos: V3(o.at[0], 0, o.at[1]), aggro: o.aggro || 8 };
      }
      const bossUp = s.boss && !s.boss.dead && enemies.includes(s.boss);
      if (bossUp && !B.passing && s.prog + dt * rate >= o.time * 0.97) rate = 0;   // (the last of it waits on him; `passing`: help is on its way for that one too)
      s.prog += dt * rate; s.rate = rate; s.inZone = inZone;
      if (s.kids) updateEvacuees(evac(o), s, dt, Math.min(1, s.prog / o.time), rate);
      setMarkerColor(s.zone, rate === 0 ? RED : heroKey(MISSION_COLOR));
      s.zone.userData.beam.visible = !inZone;   // the column guides you back; standing in it, it would only fill the screen
      pulseMarker(s.zone, dt, G.gt);
      const note = o.twist && twistNote(), total = (note ? ' · ' + note : '') + (alive ? ' · ' + alive + ' HOSTILE' + (alive === 1 ? '' : 'S') : '');
      const who = o.evacuees ? heroKey(evac(o).name) + ' ' + (evac(o).verb || 'ABOARD') + ' ' + s.aboard + ' / ' + evac(o).count : (o.holding || 'HOLDING');
      setObjectiveHud({ kicker: o.boat && o.kicker || M.kick, title: o.title, frac: s.prog / o.time,
        status: bossUp && !B.passing && s.prog >= o.time * 0.96 ? (B.status || 'PUT ' + B.name + ' DOWN') + total : (hurt ? hurtStatus(evac(o), hurt) : gate && gate.status ? gate.status : bad ? bad.hud + (bad.on ? ' · HIT THE MARK' : '') + ' · ' + mmss(o.time - s.prog) : rate === 0 ? 'OVERRUN: ' + (o.overrun || (s.escort ? 'CLEAR THEM OFF THE LINE' : 'RETAKE THE RAMP')) : inZone ? who + ' · ' + mmss(o.time - s.prog)
               : byLine ? 'GUARDING THE LINE · ' + who + ' · ' + mmss(o.time - s.prog)
               : mates ? 'SQUAD HOLDING ' + mmss(o.time - s.prog) : (o.unguarded || (s.escort ? (heroKey(evac(o).name) || 'LINE') + ' UNGUARDED' : 'RAMP UNGUARDED')) + ' ' + mmss(o.time - s.prog)) + total,
        warn: rate === 0 || !!bad || !!(gate && gate.warn) });
      if (s.prog >= o.time && !s.skipped && s.kids && s.kids.some(k => k.d < s.len - 0.05) && (s.late = (s.late || 0) + dt) < 12){   // (nothing leaves until the last of them is in)
        setObjectiveHud({ kicker: M.kick, title: o.title, frac: 1, status: MOPUP_WORDS.aboard }); return;
      }
      if (s.prog >= o.time){
        if (taviAsks(o, s, dt)) return;   // (one of them has something to ask you first)
        for (const e of enemies) e.civHunt = false;
        showBanner(o.doneLine || 'TRANSPORT AWAY', o.doneLine ? (o.doneSub || '') : 'Its guns clear the field as it climbs.', 2.4);
        G.shake = Math.max(G.shake, 0.6);
        if (shared.refugeShip) liftOff();
        for (const e of enemies) e.goal = null;
        return true;
      }
    },
  },

  sabotage: {
    cue: 'infiltrate',
    music: (o, s) => ({ urgency: s.cons.reduce((a, c) => a + (c.done ? 1 : c.prog / o.time), 0) / s.cons.length, focus: !!s.at }),
    begin(o, s){
      s.cons = o.consoles.map(c => {
        const spot = c.y ? { x: c.at[0], z: c.at[1] } : findClearSpawn(c.at[0], c.at[1], 1.4);   // (one up on a deck stays put: it's on top of the solid)
        const m = makeConsole(spot.x, spot.z, Math.atan2(-spot.x, -spot.z), c.style ? LOCK.color[c.style] : RED, c.y || 0);
        M.markers.push(m);
        const guard = castGroup(c.guards || {}, M.i);   // (game/lineups.js)
        for (const t in guard) for (let n = 0; n < guard[t]; n++)
          fieldSpawn(t, spot.x + (Math.random() - 0.5) * 5, spot.z + (Math.random() - 0.5) * 5);
        return { x: spot.x, z: spot.z, m, prog: 0, done: false, def: c };
      });
      s.pace = newPace(o.trickle.every, costOf(o.trickle.group)); s.hurtAt = player.lastHurt;
    },
    update(o, s, dt){
      if (trickles(o, s, dt)){
        queueGroup(o.trickle.group, { pace: s.pace, at: o.from && (() => arcSpawn(o.from[0], o.from[1])) });
      }
      const hit = player.lastHurt !== s.hurtAt; s.hurtAt = player.lastHurt;
      let left = 0, at = null, gate = null;
      for (const [ci, c] of s.cons.entries()){
        if (c.done) continue;
        left++;
        pulseMarker(c.m, dt, G.gt);
        // worked by hand (game/handwork.js): standing on it is the slow way, the needle the fast one
        offerWork({ id: 'c' + M.i + '.' + ci, x: c.x, z: c.z, r: o.r, y: c.def.y || 0, kind: 'beat', what: 'slice' });
        const hands = heroIn(c.x, c.z, o.r) ? HAND.idle : 1, work = takeWork('c' + M.i + '.' + ci);
        // a STYLED LOCK (Act IV: game/locks.js) is worked by every hero on it, faster in the way it was built for; a plain
        // console by anyone standing at it
        // a plain one by each hero their own way (game/slice-ways.js: the Jedi tears it open with the Force, the Mando
        // sets a charge that burns down on its own, the trooper's squad slices it with him or alone)
        const st = c.def.style;
        let pace, onIt = true;
        if (st || c.def.y) pace = lockRate(c.x, c.z, o.r, st, c.def.y || 0);
        else {
          const R = sliceRate(c, o.r, o.time, dt);
          pace = R.pace; onIt = R.on; c.way = R.way;
          if (c.charged === 'new'){
            c.charged = true; setMarkerColor(c.m, CHARGE_COLOR);
            floater(V3(c.x, 1.8, c.z), 'CHARGE SET', '#ffb060'); eventAll('charge', V3(c.x, 1.1, c.z));
          }
          if (onIt && !M.wayTold && Math.hypot(playerPos().x - c.x, playerPos().z - c.z) < o.r){
            const T = SLICE_TEXT[SLICE_WAY[G.hero] ? SLICE_WAY[G.hero].kind : 'rip'];
            M.wayTold = true; showBanner(T.title, T.hint, 3.6, { kicker: 'YOUR WAY' });
          }
          if (!onIt && pace){   // nobody on it: a set charge burning down (or being pulled), or the squad slicing it alone
            if (c.way === 'charge') s.burn = c;
            const g = pace > 0 && o.twist && twistGate(c.x, c.z, twistCtx);
            c.prog = Math.max(0, c.prog + dt * pace * (g ? g.rate : 1));
          }
        }
        if (!pace || !onIt){ if (c.prog >= o.time) finishConsole(o, c); if (c.done) left--; continue; }
        at = c; c.pace = pace;
        if (st && !s.told?.[st]){ (s.told ||= {})[st] = true; showBanner(LOCK.name[st], LOCK.hint[st], 3.2, { kicker: 'EVERY HERO HAS A WAY' }); }
        // a hit sets the work back, once a second at most: a sniper and two blasters on you shouldn't pin it at zero forever
        if (hit && c.prog > 0 && G.gt - (s.lossAt ?? -9) > 1){ s.lossAt = G.gt; medalNote('slice'); c.prog = Math.max(0, c.prog - o.hitLoss); floater(V3(c.x, 1.6, c.z), 'INTERRUPTED', '#ff9a8a'); }
        gate = o.twist && twistGate(c.x, c.z, twistCtx);   // its twist can hold it up (game/twists.js)
        const was = c.prog;
        c.prog = Math.max(0, c.prog + (dt * pace * hands + work) * (gate ? gate.rate : 1));
        if (c.prog > was) worked(c, c.way, was, c.prog, o.time);
        if (c.prog >= o.time){ finishConsole(o, c); left--; at = null; }
      }
      const n = s.cons.length; s.at = at;
      const burning = !at && s.burn && !s.burn.done ? s.burn : null; s.burn = null;   // a Mando's charge burning down with nobody on it
      setObjectiveHud({ kicker: M.kick, title: o.title,
        frac: at ? at.prog / o.time : burning ? burning.prog / o.time : (n - left) / n,
        status: at && gate && gate.status ? gate.status : at && at.def.style ? LOCK.name[at.def.style] + ' · WORKING' + (at.pace > 1.01 ? ' ×' + at.pace.toFixed(1) : '') + ' · HIT THE MARK'
                   : burning ? (hostilesIn(burning.x, burning.z, SLICE_WAY.mando.guard) ? 'THEY\'RE PULLING THE CHARGE · GET BACK TO IT' : 'CHARGE BURNING · KEEP THEM OFF IT')
                   : at && at.way ? SLICE_TEXT[at.way].hud + (at.pace > 1.01 ? ' ×' + at.pace.toFixed(1) : '') + ' · ' + (at.way === 'charge' ? 'IT BURNS ON ITS OWN' : 'HIT THE MARK')
                   : at ? (o.consoleName ? 'WORKING… HIT THE MARK' : 'SLICING… HIT THE MARK')
                   : (n - left) + ' / ' + n + (o.consoleName ? ' ' + o.consoleName + 'S DONE' : ' UPLINKS DOWN'), warn: !!(at && gate && gate.warn) });
      if (!left){ showBanner(o.doneLine || 'UPLINKS SILENCED', o.doneLine ? (o.doneSub || '') : 'The bombardment never comes.', 2.2); return true; }
    },
  },

  /* CAPTURE: take a line of posts one after another. A post's guard holds it; stand in it (or put the squad on it,
     H) with no foe inside and it turns. Each squadmate in it speeds it up. Fresh troops march on the post you're
     taking while it's contested. */
  capture: {
    cue: 'battle',
    music: (o, s) => ({ urgency: (s.k + (s.cur ? s.cur.prog / o.time : 0)) / o.posts.length, danger: s.contested, focus: s.inZone }),
    begin(o, s){ s.k = 0; s.pace = o.trickle && newPace(o.trickle.every * 0.5, costOf(o.trickle.group)); startPost(o, s); },
    update(o, s, dt){
      const P = s.cur;
      if (o.trickle && trickles(o, s, dt)){
        const goal = { pos: V3(P.x, 0, P.z), aggro: o.aggro || 9 };
        queueGroup(o.trickle.group, { pace: s.pace, at: o.from && (() => arcSpawn(o.from[0], o.from[1])), then: e => { if (e) e.goal = goal; } });
      }
      const inZone = heroIn(P.x, P.z, o.r), mates = squadIn(P.x, P.z, o.r), foes = hostilesIn(P.x, P.z, o.r);
      if (!inZone) squadWanted(P.x, P.z, o.r);
      const rate = foes ? 0 : (inZone ? POST.hold : mates ? (o.squadRate ?? POST.squad) * POST.hold : 0) * (1 + (o.perMate || 0) * mates);
      // beating the foes on it is what takes it (data/handwork.js POST): each one that falls there turns a piece of it
      let beat = 0;
      for (const e of enemies){
        const d = Math.hypot(e.group.position.x - P.x, e.group.position.z - P.z) < o.r * POST.reach;
        if (!e.dead && !e.converted && d) P.on.add(e);
        else if ((e.dead || e.converted || e.state === 'spared') && P.on.delete(e) && d) beat++;
      }
      if (beat){
        P.prog += o.time * POST.kill * beat;
        floater(V3(P.x, 2, P.z), 'THEY LOSE GROUND', '#7bffae'); eventAll('radio', V3(P.x, 1.2, P.z));
        burst(V3(P.x, 1.2, P.z), heroKey(MISSION_COLOR), 10, 5, 3, 0.6);
      }
      P.prog = Math.min(o.time * (foes ? 0.97 : 1), P.prog + dt * rate);
      s.inZone = inZone; s.contested = foes > 0 && (inZone || mates > 0);
      setMarkerColor(P.m, foes ? RED : heroKey(MISSION_COLOR));
      P.m.userData.beam.visible = !inZone;
      pulseMarker(P.m, dt, G.gt);
      const alive = hostilesAlive() + G.spawnQueue.length, n = o.posts.length, note = o.twist && twistNote();
      setObjectiveHud({ kicker: M.kick, title: o.title, frac: P.prog / o.time,
        status: (o.twist && twistStatus()) || (foes ? 'POST ' + (s.k + 1) + ' / ' + n + ' · BEAT THEM OFF IT: ' + foes + ' ON THE POST'
               : rate > 0 ? 'TAKING POST ' + (s.k + 1) + ' / ' + n + (mates ? ' · SQUAD ×' + mates : '')
               : 'POST ' + (s.k + 1) + ' / ' + n + (G.hero === 'trooper' ? ' · GET ON IT, OR SEND THE SQUAD (H)' : ' · GET ON IT, OR CLOSE ENOUGH FOR THE SQUAD TO')) + (note ? ' · ' + note : alive ? ' · ' + alive + ' HOSTILE' + (alive === 1 ? '' : 'S') : ''),
        warn: foes > 0 });
      if (P.prog >= o.time){
        setMarkerColor(P.m, GREEN); P.m.userData.beam.visible = false; P.m.userData.done = true;
        burst(V3(P.x, 1.2, P.z), GREEN, 16, 6, 4, 0.8); S.reward(1);
        floater(V3(P.x, 1.8, P.z), (o.postName || 'POST') + ' TAKEN', '#7bffae');
        for (const e of enemies) if (e.goal) e.goal = null;
        if (++s.k >= n){ showBanner(o.doneLine || 'THE LINE IS BROKEN', o.doneSub || '', 2.2); return true; }
        showBanner('', (o.postName || 'POST') + ' ' + s.k + ' / ' + n + ' TAKEN · PUSH ON', 1.6);
        startPost(o, s);
      }
    },
  },

  /* ESCORT: walk the mission's escort along a path. It walks while you're near and nothing is on it; foes close to
     it pin it down and wear it away. Troops are sent at it as it passes their ground. */
  escort: {
    cue: 'battle',
    music: (o, s) => ({ urgency: s.d / s.P.len, danger: s.pinned > 0, focus: s.near }),
    begin(o, s){
      s.P = pathOf(o.path); s.d = 0; s.pinned = 0; s.near = true; s.hitT = 0; s.pace = o.trickle && newPace(o.trickle.every * 0.6, costOf(o.trickle.group));
      s.amb = (o.ambush || []).map(a => ({ ...a, d: projectPath(s.P, a.at[0], a.at[1]), fired: false }));
      s.goal = { pos: M.vip.g.position, aggro: o.aggro || 7 };   // the foes sent at it march on it (the live position)
      const [ex, ez] = o.path[o.path.length - 1];
      M.markers.push(s.dest = makeBeacon(ex, ez, 0, heroKey(MISSION_COLOR), 1.6));   // where it's going
      walkVip(s, 0);
    },
    update(o, s, dt){
      const v = M.vip, vp = v.g.position, pp = nearHero(vp.x, vp.z).pos;
      const send = (g, from, pace) => queueGroup(g, { pace, at: from && (() => arcSpawn(from[0], from[1])), then: e => { if (e) e.goal = s.goal; } });
      for (const a of s.amb){
        if (a.fired || s.d < a.d) continue;
        a.fired = true;
        if (hostilesAlive() + G.spawnQueue.length > 10) continue;
        send(squadAides() ? { ...a.group, grunt: (a.group.grunt || 0) + 1, blaster: (a.group.blaster || 0) + 1 } : a.group, a.from || o.from);   // (two more of them where a master fights beside you: data/allies.js `elder`)
        showBanner('', o.ambushLine || 'TROOPS MOVING ON THE ' + (v.def.kicker || v.def.name), 1.4);
      }
      if (o.trickle && trickles(o, s, dt)) send(o.trickle.group, o.from, s.pace);
      // pinned: foes at it stop it and wear it down; otherwise it walks on, as long as you're with it
      let pinned = 0;
      for (const e of enemies) if (!e.dead && !e.t.beast && !e.converted && Math.hypot(e.group.position.x - vp.x, e.group.position.z - vp.z) < o.threat) pinned++;
      s.pinned = pinned;
      s.near = Math.hypot(pp.x - vp.x, pp.z - vp.z) < o.leash;
      if (pinned){
        v.hp -= pinned * o.dps * diffDmgMul() * dt;
        if ((s.hitT -= dt) <= 0){
          s.hitT = 0.35 + Math.random() * 0.3;
          burst(V3(vp.x + (Math.random() - 0.5) * 0.6, 1.0 + Math.random() * 0.6, vp.z + (Math.random() - 0.5) * 0.6), 0xffb050, 6, 5, 2, 0.4);
          eventAll('struck', V3(vp.x, 1.2, vp.z));
        }
      } else v.hp = Math.min(v.maxHp, v.hp + (o.regen || 0) * dt);
      v.tag.material.color.setHex(pinned ? RED : ALLY_COLOR);
      updateFriendRing(v.g, !!pinned);
      const gate = o.twist && twistGate(vp.x, vp.z, twistCtx);   // its twist can stop the walk (a crane across the lane: game/twists/lift.js)
      const walking = !pinned && s.near && s.d < s.P.len && !(gate && !gate.rate);
      walkVip(s, walking ? dt : 0, walking ? o.speed : 0, dt);
      pulseMarker(s.dest, dt, G.gt);
      if (v.hp <= 0){ vipDown(); return; }
      const hp = Math.round(100 * v.hp / v.maxHp) + '%', left = Math.max(0, Math.round(s.P.len - s.d));
      setObjectiveHud({ kicker: M.kick, title: o.title, frac: s.d / s.P.len,
        status: (pinned ? 'UNDER FIRE · DRIVE THEM OFF IT' : gate ? gate.status : !s.near ? v.def.name + ' WAITS FOR YOU' : 'MOVING · ' + left + ' M TO GO')
              + ' · ' + v.def.name + ' ' + hp, warn: pinned > 0 || v.hp < v.maxHp * 0.3 });
      if (s.d >= s.P.len){
        for (const e of enemies) if (e.goal === s.goal) e.goal = null;
        showBanner('', v.def.name + ' IS THROUGH', 1.4);
        return true;
      }
    },
  },

  pursuit: {
    cue: 'chase',
    // urgency: how far along the leg it is (or how hurt it is, while it fights) · danger: it's out of sight and the clock runs
    music: (o, s) => ({ urgency: s.clash ? 1 - s.clash.hp / s.clash.maxHp : s.P ? s.d / s.P.len : 0,
                        danger: !s.seen && !s.hold, focus: !!(s.clash || s.hold || s.seen) }),
    begin(o, s){
      s.P = legPath(o.leg);
      s.d = 0; s.y = M.quarry.g.position.y; s.vy = 0; s.yaw = M.quarry.g.rotation.y;
      s.lostT = 0; s.seen = true; s.sweepT = 0;
      s.amb = (o.ambush || []).map(a => ({ ...a, d: projectPath(s.P, a.at[0], a.at[1]), fired: false }));
      s.stand = (o.standoff || []).map(a => ({ ...a, d: projectPath(s.P, a.at[0], a.at[1]), done: false }));
      s.hold = null; s.holdT = 0; s.clash = null; s.clashT = 0;
      s.cuts = (o.shortcuts || []).map(c => ({ ...c, beacon: makeBeacon(c.at[0], c.at[1], 0, GREEN, 1.6), told: false }));
      for (const c of s.cuts) M.markers.push(c.beacon);
      s.onCut = false;
      M.markers.push(s.last = makeBeacon(0, 0, 0, RED, 1.2)); s.last.visible = false;   // where it was last seen
      if (M.quarry.hidden){ M.quarry.hidden = false; M.quarry.g.visible = true; burst(V3(M.quarry.g.position.x, 1.2, M.quarry.g.position.z), 0xb46bff, 18, 6, 4, 0.8); }   // (it steps out now)
      s.run = quarryBody(true);   // (off with a start on you) from here on it is a real foe: whatever you hit it with counts (game/runner.js)
      placeOnPath(s, M.quarry);
    },
    update(o, s, dt){
      if (s.clash) return clashUpdate(o, s, dt);
      if (!standing(M.quarry.e)) s.run = quarryBody();   // (taken off the field somehow: it is back on its line)
      const q = M.quarry, qp = q.g.position, pp = leadHero(s.P).pos, np = nearHero(qp.x, qp.z).pos;   // (co-op: the one furthest along sets the pace, the nearest one sees it)
      const pd = projectPath(s.P, pp.x, pp.z), gap = s.d - pd, R = s.run, dist = Math.hypot(qp.x - np.x, qp.y - np.y, qp.z - np.z), up = steady(R);
      G.chaseSurgeT = G.gt + 0.25;   // parkour on the run surges you forward (player/parkour.js flowLink)
      // on a shortcut lane: off its line, cutting the corner — the clock holds while you're in it
      const cut = s.cuts.find(c => pp.x > c.zone[0] && pp.x < c.zone[1] && pp.z > c.zone[2] && pp.z < c.zone[3]);
      if (cut && !cut.told){ cut.told = true; showBanner('', 'SHORTCUT · CUT IT OFF', 1.2); }
      s.onCut = !!cut;
      // a standoff: it stops to cut through a sealed way, and leaves a squad to hold you off until it's through
      if (!s.hold){ const st = s.stand.find(t => !t.done && s.d >= t.d); if (st){ beginStandoff(o, s, st); s.holdGap = Math.min(0, gap); } }
      if (s.hold){
        s.holdT += dt;
        if (s.deck) placeOnPath(s, q, dt);   // (it stands on its truck: game/twists/convoy.js)
        else if (Math.random() < dt * 8) burst(V3(qp.x + Math.sin(s.yaw) * 0.9, qp.y + 1.3, qp.z + Math.cos(s.yaw) * 0.9), 0xffaa33, 3, 5, 3, 0.4);
        // through once its guard is down (a last straggler off in a doorway doesn't keep it waiting long)
        const left = othersUp() + G.spawnQueue.length;
        if (s.holdT > 1.5 && left === 0 || s.holdT > 14 && left <= 1 || s.holdT > 30) endStandoff(s, q.def.name + ' BREAKS THROUGH');
        else if (gap < s.holdGap - 10) endStandoff(s, q.def.name + ' BOLTS');   // you went round its guard: it runs for it
      } else if (s.d >= s.P.len) faceHero(q, dt);   // at the end of the leg: it stops and looks back for you
      else {
        // it runs at the pace the gap calls for: easing off when you fall behind, flat out when you close in
        // (and for as long as its wind holds out: game/runner.js)
        if (s.trip > 0){ stumble(R, s.trip, CHASE.hit.wind * 2); s.trip = 0; }   // (tripped by its own crate sent back: game/twists/throws.js)
        const spd = up ? runSpeed(R, paceAt(o.pace, gap), s.deck ? 99 : dist, gap < -1, dt) : 0;
        if (R.back > 0){ const b = Math.min(R.back, dt * 14); R.back -= b; s.d = Math.max(0, s.d - b); }
        s.d = Math.min(s.P.len, s.d + spd * dt);
        s.tripT = R.tripT;
        if (up) placeOnPath(s, q, dt, spd);
        else { s.d = Math.min(s.P.len, Math.max(s.d, projectPath(s.P, qp.x, qp.z))); s.from = { x: qp.x, z: qp.z, t: 0 }; tagOver(q); }   // (floored on the last steps of a leg: up it gets, and on)
      }
      // can you see it: close enough, and nothing taller than the line of sight in between
      const seen = dist < o.sight && !sightBlocked(np.x, np.y + 1.5, np.z, qp.x, qp.y + 1.4, qp.z);
      if (!seen && s.seen){ s.last.position.set(qp.x, 0, qp.z); s.last.visible = true; }
      if (seen) s.last.visible = false;
      s.seen = seen;
      // (standing still, it can't slip away; nor can it while you're on a shortcut or just ahead of it, cutting it off.
      // Far out ahead you've overshot it: that loses it as surely as falling behind)
      const overshot = gap < -30, atEnd = s.d >= s.P.len;
      s.lostT = seen ? Math.max(0, s.lostT - dt * 2) : (s.hold || s.onCut || gap <= 0) && !overshot && !atEnd ? s.lostT : s.lostT + dt;
      q.tag.visible = seen; q.e.veil = !seen;   // (and its health over it)
      if (s.last.visible) pulseMarker(s.last, dt, G.gt);
      if (s.lostT >= o.lost){ quarryEscaped(); return; }
      // CAUGHT: a blow lands, it is knocked off its feet, you hurt it enough on the run, or you stay within reach of it. It
      // turns and fights until you've hurt it enough, then breaks away with a lead. Cut it off (stand in its way on its line)
      // and it's caught from further off. Not in the middle of a leap, and not on the last few steps of a leg (the leg's end
      // is where it stops)
      const how = caughtBy(R, seen ? dist : 99, gap < -1 ? o.shove + 3 : o.shove, dt);
      if (how && (s.y < 0.6 || s.deck || !up)){
        if (s.d < s.P.len - 8 || !up){ beginClash(o, s, how, gap < -1); return; }
        R.how = null;
      }
      // troops step out to cover its run as it passes their doorway
      for (const a of s.amb){
        if (a.fired || s.d < a.d) continue;
        a.fired = true;
        if (othersUp() + G.spawnQueue.length > 9) continue;
        let k = 0;
        queueGroup(a.group, { at: () => { const [x, z] = a.spots[k++ % a.spots.length], c = findClearSpawn(x, z, 0.9); return V3(c.x, 0, c.z); } });
        showBanner('', o.ambushLine || (q.def.name + ' CALLS FOR COVER'), 1.4);
      }
      // foes left far behind stop counting (they'd never catch up, and the route is long)
      if ((s.sweepT -= dt) <= 0){
        s.sweepT = 0.5;
        for (let i = enemies.length - 1; i >= 0; i--){
          const e = enemies[i];
          if (e.dead || e === q.e || projectPath(s.P, e.group.position.x, e.group.position.z) > pd - 40) continue;
          dropFoe(e); enemies.splice(i, 1);
        }
      }
      for (const c of s.cuts) if (c.beacon.visible) pulseMarker(c.beacon, dt, G.gt);
      const note = o.twist && twistNote();
      setObjectiveHud({ kicker: M.kick, title: o.title, frac: s.d / s.P.len,
        status: s.hold ? 'CLEAR ITS GUARD · ' + (othersUp() + G.spawnQueue.length) + ' LEFT'
              : s.onCut ? 'SHORTCUT · CUT IT OFF'
              : !seen && overshot ? 'TOO FAR AHEAD · LET IT COME TO YOU ' + Math.max(0, o.lost - s.lostT).toFixed(1) + 'S'
              : !seen && gap <= 0 && !atEnd ? 'AHEAD OF IT · CUT IT OFF'
              : seen ? q.def.name + ' IN SIGHT · ' + Math.round(dist) + ' M' + (breath(R) ? ' · ' + breath(R) : note ? ' · ' + note : '') : 'OUT OF SIGHT · FIND IT ' + Math.max(0, o.lost - s.lostT).toFixed(1) + 'S',
        warn: !seen && !s.hold && !s.onCut && (gap > 0 || overshot || atEnd) });
      // the end of the leg: it waits there only for you to catch sight of it (out of sight, the escape clock still runs)
      if (atEnd && (seen || dist < 24)){
        q.tag.visible = false;
        if (o.leg < M.def.route.length - 1) showBanner('CHECKPOINT', 'Still on its heels. Keep going.', 2.0);
        return true;
      }
    },
  },

  /* BREACH: stack up on a door, set the charge, and clear the room behind it before they recover. The door blows on a
     fuse (the squad stacked with you sets it faster), the world slows for a beat, and the room's guards are caught
     reeling. Doors are the arena's, in order (world/doors.js): this objective's `door` and every one before it. */
  breach: {
    cue: 'infiltrate',
    music: (o, s) => ({ urgency: s.phase === 'clear' ? 1 - s.left / Math.max(1, s.n) : s.prog / o.time, danger: s.phase === 'clear', focus: s.phase !== 'clear' || s.left > 0 }),
    begin(o, s){
      setDoorsOpen(o.door);
      s.phase = 'stack'; s.prog = 0; s.fuse = 0; s.foes = []; s.n = 0; s.left = 0;
      M.markers.push(s.mark = makeBeacon(o.stack[0], o.stack[1], 0, heroKey(MISSION_COLOR), 1.6));
    },
    update(o, s, dt){
      // every hero opens a door their own way (data/handwork.js DOOR), by whoever is at it: the Jedi cuts it, the Mando plants
      // a charge, backs off and blows it by hand, the trooper stacks the squad and calls it
      if (s.phase === 'stack'){
        const [sx, sz] = o.stack, inZone = heroIn(sx, sz, 2.0), mates = squadIn(sx, sz, 4.5), id = 'd' + M.i;
        if (inZone){ const h = nearHero(sx, sz); s.way = DOOR[h.local ? G.hero : h.hero] ? (h.local ? G.hero : h.hero) : 'jedi'; }
        const D = DOOR[s.way || G.hero] || DOOR.jedi, W = DOOR_WORDS[D.kind], time = o.time * D.time;
        offerWork({ id, x: sx, z: sz, r: 2.0, kind: 'beat', what: 'door' });
        const was = s.prog;
        s.prog = Math.max(0, inZone ? s.prog + dt * HAND.idle * (1 + 0.35 * mates) + takeWork(id) : s.prog - dt * 0.2);
        if (s.prog > was){ const d = doorAt(o.door), [dx, dz] = d ? d.at : o.stack; worked({ x: dx, z: dz }, D.kind, was, s.prog, time); }
        if (inZone && D.kind === 'cut' && Math.random() < dt * 14){   // the cut, running up the door
          const d = doorAt(o.door), [dx, dz] = d ? d.at : o.stack; burst(V3(dx + (sx - dx) * 0.2, 0.4 + 1.8 * s.prog / time, dz + (sz - dz) * 0.2), 0xffb050, 3, 4, 3, 0.4);
        }
        pulseMarker(s.mark, dt, G.gt); s.mark.userData.beam.visible = !inZone;
        setObjectiveHud({ kicker: M.kick, title: o.title, frac: Math.min(1, s.prog / time),
          status: inZone ? W.hud + ' · HIT THE MARK' + (mates ? ' · SQUAD STACKED ×' + mates : D.kind === 'stack' ? ' · STACK THE SQUAD UP (H)' : '') : 'GET TO THE DOOR' });
        if (s.prog >= time){
          s.mark.visible = false; s.mates = mates; s.wait = DOOR.wait;
          s.stun = D.stun * (1 + (D.perMate || 0) * mates);
          if (D.kind === 'cut'){ s.phase = 'fuse'; s.fuse = 0.15; }
          else { s.phase = 'call'; showBanner('', o.fuseLine || W.line, 1.4); }
        }
        return;
      }
      if (s.phase === 'call'){
        const D = DOOR[s.way] || DOOR.jedi, W = DOOR_WORDS[D.kind], [sx, sz] = o.stack, id = 'b' + M.i;
        const back = !D.clear || !heroIn(sx, sz, D.clear);
        s.wait -= dt;
        if (back) offerWork({ id, x: sx, z: sz, r: 24, kind: 'call', what: 'call' });
        setObjectiveHud({ kicker: M.kick, title: o.title, frac: Math.max(0, s.wait / DOOR.wait), status: back ? W.call : W.back, warn: !back });
        const called = takeCall(id);
        if (Math.ceil(s.wait * 2) !== Math.ceil((s.wait + dt) * 2)) eventAll('tick', doorSpot(o), { u: 1 - s.wait / DOOR.wait });
        if (called || s.wait <= 0){
          if (!called) s.stun = 1;   // it went on its own: they were ready for it
          s.phase = 'fuse'; s.fuse = DOOR.fuse; eventAll('breath', doorSpot(o), { secs: DOOR.fuse });   // the ticking stops
        }
        return;
      }
      if (s.phase === 'fuse'){
        if ((s.fuse -= dt) > 0) return;
        const d = doorAt(o.door), [dx, dz] = d ? d.at : o.stack;
        setDoorsOpen(o.door + 1);
        burst(V3(dx, 1.4, dz), 0xffb050, 40, 12, 7, 1.0); burst(V3(dx, 1.0, dz), 0x9a9a9a, 24, 6, 4, 1.4);
        eventAll('boom', V3(dx, 1, dz), { k: 1.2 });
        G.shake = Math.max(G.shake, 0.9);
        G.slowmo = 0.4; G.slowmoT = o.slow ?? 1.2;   // the beat after the door goes: the room, frozen
        // the room's guards, caught reeling by the blast
        let k = 0; const guard = castGroup(o.guards || {}, M.i);
        for (const t in guard) for (let n = 0; n < guard[t]; n++){
          const [x, z] = o.spots[k++ % o.spots.length];
          const e = fieldSpawn(t, x + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8);
          if (e){ e.stunT = Math.max(e.stunT || 0, (o.stun ?? 1.4) * (s.stun || 1)); e.state = 'chase'; s.foes.push(e); }
        }
        s.n = s.foes.length; s.phase = 'clear';
        showBanner(o.breachLine || 'BREACH', o.breachSub || '', 1.2);
        storyBeat('breach', { door: o.door });
        return;
      }
      s.left = s.foes.filter(e => !e.dead && enemies.includes(e)).length;
      const al = o.alarm, gr = o.grab;
      // an ALARM: the room's on the comm the moment the door goes. Clear it before the count runs out, or more come in
      // through its back hatches (once)
      if (al && !s.rang && s.left){
        if (s.alarmT == null){ s.alarmT = al.time; showBanner('', al.startLine || 'THEY\'RE CALLING IT IN', 1.6); }
        if (Math.ceil(s.alarmT) !== Math.ceil(s.alarmT - dt) && s.alarmT < 5){ const e = s.foes.find(f => !f.dead); if (e) eventAll('radio', V3(e.group.position.x, 1.7, e.group.position.z)); }   // (whoever's on the comm)
        if ((s.alarmT -= dt) <= 0){
          s.rang = true; let k = 0;
          const more = castGroup(al.group, M.i);
          for (const t in more) for (let n = 0; n < more[t]; n++){
            const [x, z] = al.at[k++ % al.at.length];
            const e = fieldSpawn(t, x + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8);
            if (e){ e.state = 'chase'; s.foes.push(e); s.n++; s.left++; }
          }
          showBanner('ALARM', al.line || 'More of them, through the back.', 2.0, { kicker: 'TOO SLOW' }); eventAll('klaxon', V3(al.at[0][0], 4, al.at[0][1]));
        }
      }
      // a GRAB: something in the room to get to while they're still fighting for it (the contract on the vault's
      // terminal). Stand at it to pull it; it slips back while you're away, and goes slower with foes on top of it
      if (gr && !s.got){
        if (!s.grab){ s.gp = 0; M.markers.push(s.grab = makeBeacon(gr.at[0], gr.at[1], 0, heroKey(MISSION_COLOR), gr.r ?? 1.3)); }
        const on = heroIn(gr.at[0], gr.at[1], (gr.r ?? 1.3) + 0.4), pressed = on && hostilesIn(gr.at[0], gr.at[1], 3.5) > 0;
        offerWork({ id: 'g' + M.i, x: gr.at[0], z: gr.at[1], r: (gr.r ?? 1.3) + 0.4, kind: 'beat', what: 'slice' });
        s.gp = Math.max(0, on ? s.gp + dt * (pressed ? 0.45 : 1) * HAND.idle + takeWork('g' + M.i) : s.gp - dt * 0.35);
        pulseMarker(s.grab, dt, G.gt); s.grab.userData.beam.visible = !on;
        if (s.gp >= gr.time){ s.got = true; s.grab.visible = false; showBanner('', gr.line || 'GOT IT', 1.6); S.reward(1); }
      }
      const pull = gr && !s.got, note = o.twist && twistNote();
      setObjectiveHud({ kicker: M.kick, title: o.title, frac: pull ? s.gp / gr.time : 1 - s.left / Math.max(1, s.n),
        status: (pull ? (gr.status || 'GET TO THE TERMINAL') + (s.left ? ' · ' + s.left + ' LEFT' : '') : 'CLEAR THE ROOM · ' + s.left + ' LEFT')
              + (note ? ' · ' + note : '')
              + (al && !s.rang && s.left && s.alarmT != null ? ' · ALARM ' + Math.max(0, Math.ceil(s.alarmT)) : ''), warn: s.left > 0 });
      if (!s.left && !pull){
        if (o.opens != null) setDoorsOpen(o.opens);   // (the last room can open more: a cell, the way back out)
        if (o.joins){   // someone freed in there takes their place in the squad
          G.squadCap = Math.min(SQUAD.max, Math.max(G.squadCap || 0, allies.length + o.joins));
          spawnSquad(o.joins, o.joinAt);
        }
        showBanner(o.doneLine || 'ROOM CLEAR', o.doneSub || '', 1.8);
        S.reward(1);
        return true;
      }
    },
  },

  duel: {
    cue: 'duel',
    // the rage is tense until the foe is nearly beaten; then the hero's theme takes over
    music: (o, s) => { const e = s.foe, u = e ? 1 - Math.max(0, e.hp) / e.maxHp : 0; return { urgency: u, danger: s.raged && u < 0.75, focus: !!e }; },
    begin(o, s){
      sweepField(); const near = M.straight; M.straight = false;   // (near: they are standing there: game/run-in.js)
      if (o.quarry) o.name = heroKey(M.def.quarry).name;   // (o is this run's copy: forHero)
      s.foe = null; s.near = near; s.dropT = near ? 0 : o.quarry ? 1.6 : 2.4; s.raged = false; s.scar = null;
      if (o.quarry){ const q = heroKey(M.def.quarry); showBanner(q.name, 'Nowhere left to run.', 2.0, { kicker: 'CORNERED' }); }
      else if (!near) showBanner('', heroText(o.enter) || 'The field goes quiet. Somebody is still coming.', 2.4);
    },
    update(o, s, dt){
      if (!s.foe){
        if ((s.dropT -= dt) > 0) return;
        if (!s.intro && sceneOn()) return;   // (another scene still up, in a shared fight: its entrance waits its turn)
        if (!s.intro){   // its entrance first (game/cutscene.js): the sim holds while it plays, so the foe steps in right after
          s.intro = true;
          const q = o.quarry && heroKey(M.def.quarry);
          if (playDuelIntro(q ? { mid: M.def.id, quarry: true, name: q.name, kicker: q.kicker, scale: q.scale, line: heroText(o.line) }
                              : { mid: M.def.id, near: s.near || undefined, talk: (s.near && runInTalk()) || undefined, finale: !!o.finale, foe: o.foe, dress: o.dress, name: o.name, called: o.called, form: o.form, kicker: o.kicker, tint: o.tint, blade: o.form ? STANCES[o.form].blade : null, scale: o.scale, at: o.at, line: heroText(o.line) })){ s.sceneHold = 1; s.holdAt = 0; s.graceAt = performance.now() / 1000 + INTRO_HOLD.grace; return; }
        }
        if (introHeld(s)) return;
        if (o.quarry && M.qHp) M.qHp = Math.max(CHASE.floor, M.qHp);   // the run wore it down, but it still has a fight in it
        // a FINAL BOSS on the final boss layer (boss/finale.js: the trooper's Marshal at the Broadcast): his own
        // phases, moves and defeat; the duel only waits for him to fall
        if (o.finale){
          if (M.def.raid) raidAllies();   // a raid alone or as two: the squad comes too (data/raids.js `allies`)
          const ck = rageCk && rageCk.id === M.def.id && rageCk.i === M.i ? rageCk : null; rageCk = null;   // (a retry: from the phase reached)
          s.foe = spawnFinale(o.finale, { x: o.at[0], z: o.at[1] }, { mission: true, raid: M.def.raid, phase: ck ? ck.phase : 1, beaten: !!(ck && ck.beaten) });
          storyBeat('duel', { name: o.name, quarry: false });
          return;
        }
        // a rematch: it still wears the wounds you gave it when it got away (SCARS, data/duel-taunts.js)
        const edge = M.carry && M.carry.edge && o.edge, sc = s.scar = scarsOn(o.name), q = o.quarry && heroKey(M.def.quarry), kick = q ? q.kicker : o.kicker;
        const scarKick = sc && (kick ? kick + ' · ' : '') + 'WOUNDED AT ' + sc.where.toUpperCase();
        s.foe = o.quarry ? spawnQuarryFoe(o, null, scarKick) : spawnInquisitor(o, o.at, { line: heroText((edge && edge.line) || o.line), kicker: scarKick || o.kicker });
        stepIn(s.foe); if (o.spar) s.foe.spar = s.foe.leaves = true;   // (a bout, not a fight: beaten, she yields. enemies/damage.js)
        else if (o.test) s.foe.test = true;   // (a test: your last swing is held at the neck. game/held-strike.js)
        if (edge && edge.hp) s.foe.hp = Math.round(s.foe.maxHp * edge.hp);   // (won before it began: the objective before it said so)
        if (sc) woundFoe(s.foe, o, sc);
        if (rageCk && rageCk.id === M.def.id && rageCk.i === M.i){   // the second half, again (retryMission)
          rageCk = null;
          s.foe.hp = Math.min(s.foe.hp, Math.max(1, s.foe.maxHp * o.rage));
          floater(V3(s.foe.group.position.x, 3.2 * s.foe.group.scale.y, s.foe.group.position.z), 'CHECKPOINT · ITS SECOND HALF', '#ffd45a');
        }
        if (o.escape) s.foe.hpFloor = Math.max(1, s.foe.maxHp * o.escape);   // it won't fall here: at this much left it breaks off (escapeDuel)
        storyBeat('duel', { name: o.name, quarry: !!o.quarry });
      }
      if (s.handed) return inHand() !== o.yields;   // (beaten, and the rest of it is a scene in your hands: data/other-door.js)
      if (s.dock){ if (dockOn() || crossOn()) return false; if (!s.crossed){ s.crossed = true; if (crossDue() && playCross()) return false; } return true; }   // (she is on her knees, and what comes of it is in your hands)
      const e = s.foe, gone = e.dead || !enemies.includes(e);
      if (o.yields && !gone){ e.hpFloor = 1; if (e.hp <= 1.01){ clearScars(o.name); removeEnemy(e); enemies.splice(enemies.indexOf(e), 1); setObjectiveHud(null); if (playInHand(o.yields)){ s.handed = true; endTwist(); return false; } return true; } }
      if (o.quarry && !gone && dockDue()){ e.hpFloor = 1; if (e.hp <= 1.01){ clearScars(o.name); if (playDock()){ s.dock = true; return false; } return true; } }
      if (o.finale){
        // his bar is the boss bar; the objective keeps the squad's side of it (the trooper's last stand)
        if (o.trickle && !gone && !e.fin.over && !(e.fin.sig && e.fin.sig.mv.alone) && (s.trickT = (s.trickT ?? o.trickle.every) - dt) <= 0){
          s.trickT = o.trickle.every;
          if (hostilesAlive() + G.spawnQueue.length < o.trickle.cap + 1) queueGroup(o.trickle.group, { at: o.from && (() => arcSpawn(o.from[0], o.from[1])) });
        }
        setObjectiveHud({ kicker: M.kick, title: o.title, frac: gone || e.beaten ? 0 : e.hp / e.maxHp, status: e.beaten ? 'HE IS BEATEN' : o.name, warn: true });   // (beaten: on his knees, waiting on the last blow, and then done: boss/last-blow.js)
        if (gone && (s.doneT = (s.doneT ?? 1.2) - dt) <= 0){ dropFinale(); clearScars(o.name); return true; }   // (his fall plays out first)
        return;
      }
      if (o.escape && !gone && e.hp <= e.hpFloor + 0.01){ escapeDuel(o, e); return true; }
      if (shared.heldStrike && shared.heldStrike.e === e){   // (won: what becomes of them is in your hands)
        if (!s.held){ s.held = true; endTwist(); }
        setObjectiveHud({ kicker: M.kick, title: o.title, frac: 0, status: HELD.words.beaten, warn: true }); return;
      }
      if (!s.raged && !gone && e.hp <= e.maxHp * o.rage){
        s.raged = true;
        enrageNamed(e, o);
        rageTurn(o, s, e);
      }
      if (s.scar && !gone) bleed(s, e, dt);
      // trickle: troops keep coming for the squad to hold off while you take the duel (a strike team's last stand)
      if (o.trickle && !gone && (s.trickT = (s.trickT ?? o.trickle.every) - dt) <= 0){
        s.trickT = o.trickle.every;
        if (hostilesAlive() + G.spawnQueue.length < o.trickle.cap + 1) queueGroup(o.trickle.group, { at: o.from && (() => arcSpawn(o.from[0], o.from[1])) });
      }
      setObjectiveHud({ kicker: M.kick, title: o.title, frac: gone ? 0 : e.hp / e.maxHp, status: (o.twist && twistStatus()) || nameNow(o), warn: true });
      if (gone && (o.spar || e.spared) && (s.bowT = (s.bowT ?? 1.5) - dt) > 0) return;   // (on her knees, and nobody the worse for it)
      if (gone){ showBanner(nameNow(o) + (o.spar || e.spared ? ' YIELDS' : ' FALLS'), '', 2.2); clearScars(o.name); return true; }
    },
  },
  infiltrate: INFILTRATE,   // get in unseen: guards, cameras and lights with sight cones, and the alarm (game/infiltrate.js)
};
// what the infiltrate objective borrows from here (game/infiltrate.js)
setInfiltrateKit({
  fieldSpawn, sightBlocked, puppet: puppetOf,
  beacon(x, z, col, r){ const m = makeBeacon(x, z, 0, col, r); M.markers.push(m); return m; },
  edgeSpawn(t){ const p = arcSpawn(-Math.PI, Math.PI); return fieldSpawn(t, p.x, p.z); },
  queue: (g, pace) => queueGroup(g, { pace }),
  hostiles: () => hostilesAlive() + G.spawnQueue.length,
  setAlarmed(){ M.alarmed = true; },
  color: () => heroKey(MISSION_COLOR),
  kick: () => M.kick,
});

/* ============================================================
   THE EVACUATION — the evacuees file from the shelter to the ramp as the hold's progress climbs, and the transport
   lifts off when it's done
   ============================================================ */
// THE WALKER TAKEDOWN, a set piece with a file of its own (game/walker.js): what it borrows from the mission
KINDS.walker = WALKER_KIND;
bindWalker({
  mark(m){ M.markers.push(m); return m; },
  unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); },
  kick: () => M.kick, index: () => M.i,
  group(g, at, pace){ queueGroup(g, { at: at || undefined, pace }); },
  arc: (from) => arcSpawn(from[0], from[1]),
  fail(line, sub){ showBanner(line, sub, 2.6, { kicker: 'MISSION FAILED' }); S.uiDeny(); M.failT = 2.8; },
});
// A FRONT THAT MOVES (game/front.js): two rows of soldiers across the whole field, and the hero is what shifts them
KINDS.front = FRONT_KIND;
bindFront({
  mark(m){ M.markers.push(m); return m; },
  unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); },
  kick: () => M.kick, color: () => heroKey(MISSION_COLOR),
});
// HOW A MISSION ENDS when it isn't a duel (game/endings.js): an extraction, and an escape with a ship waiting
KINDS.extract = EXTRACT_KIND;
bindEndings({
  mark(m){ M.markers.push(m); return m; },
  unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); },
  spawn: (t, x, z) => fieldSpawn(t, x, z), cast: (g) => castGroup(g, M.i), arc: arcSpawn, hero: forHero, find: trailTake, finding: trailTaking,
  group: (g, opts) => queueGroup(g, { ...opts, at: opts.at || undefined }),
  alive: () => hostilesAlive() + G.spawnQueue.length, kick: () => M.kick, color: () => heroKey(MISSION_COLOR),
  named(h){ const e = spawnInquisitor(h, h.at, { line: heroText(h.line), kicker: h.kicker }); storyBeat('duel', { name: h.name, quarry: false }); return e; },
});
// A JOURNEY's kinds (game/journey.js): getting through a place, and getting out of one that's coming down
KINDS.advance = ADVANCE_KIND; KINDS.flee = { cue: FLEE_KIND.cue, music: FLEE_KIND.music, begin: (o, s) => (o.pickup ? ESCAPE_KIND : FLEE_KIND).begin(o, s), update: (o, s, dt) => (o.pickup ? ESCAPE_KIND : FLEE_KIND).update(o, s, dt) };
bindJourney({
  mark(m){ M.markers.push(m); return m; }, breach: KINDS.breach,
  kick: () => M.kick, voice: missionVoice, color: () => heroKey(MISSION_COLOR),
  spawn(t, x, z){ const e = fieldSpawn(t, x, z); return e; }, cast: (g) => castGroup(g, M.i),
  alive: (e) => !e.dead && enemies.includes(e), sweep: sweepField,
});
// UNDER THE ICE (game/heavy-door.js): the door that needs two, and the call that has to get through
KINDS.heavydoor = HEAVYDOOR_KIND; KINDS.relay = RELAY_KIND;
bindHeavyDoor({ mark(m){ M.markers.push(m); return m; }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR), spawn: (t, x, z) => fieldSpawn(t, x, z), cast: (g) => castGroup(g, M.i), alive: (e) => !e.dead && enemies.includes(e), later: (fn) => M.fx.push(fn) });
// THE SPEEDER CHASE (game/ride.js)
KINDS.ride = RIDE_KIND; bindRide({ kick: () => M.kick, bar: makeBossBar });
// THE DAY YOU FOUND HIM (game/finding.js): somebody knocking, and a walk with Rook
KINDS.knock = KNOCK_KIND; KINDS.stroll = STROLL_KIND;
bindFinding({ mark(m){ M.markers.push(m); return m; }, kick: () => M.kick, voice: missionVoice, color: () => heroKey(MISSION_COLOR) });
// ROOK IS TAKEN (game/snatch.js): the chase across the yard, the line, and what he left on the ground
KINDS.snatch = SNATCH_KIND;
// VAEL SHUTS THE DOOR (game/last-ship.js): the run to the last ship at the Ember Academy
KINDS.lastship = LAST_KIND;
// VAEL'S THREE TRIALS, and the knighting (game/knighting.js): the Jedi's prologue, after the bout with Ilsa
KINDS.trial = TRIAL_KIND;
bindKnighting({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR) });
// THE QUIET SHIP (game/quiet-ship.js): nine children who are afraid of your blade
KINDS.nine = NINE_KIND; KINDS.counted = COUNTED_KIND;
bindQuietShip({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }), open: (i) => M.i > 0 || !!(M.s && M.s.cons && M.s.cons[i] && M.s.cons[i].done) });
// THE OTHER DOOR (game/other-door.js): under the temple on the night it falls
KINDS.under = UNDER_KIND; KINDS.daybook = DAYBOOK_KIND; KINDS.seven = SEVEN_KIND;
bindOtherDoor({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), set: (k) => M.i > 1 || M.i === 1 && !!(M.s && M.s.marks && M.s.marks[k] && M.s.marks[k].done) });
// SEVEN (game/seven.js): a night in the academy, and the bench under the lamp
KINDS.sevenbeds = BEDS_KIND; KINDS.sevenlamp = SEVENLAMP_KIND;
// THE WARDEN'S CLERK (game/wardens-clerk.js): the count done again, and the desk it is written at
KINDS.clerkcount = CLERKCOUNT_KIND; KINDS.clerkdesk = DESK_KIND;
bindWardensClerk({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), set: (k) => M.i === 1 && !!(M.s && M.s.marks && M.s.marks[k] && M.s.marks[k].done) });
// THE EMPIRE'S COUNT (game/empires-count.js): nine children hidden, a round to stay ahead of, and nine names
KINDS.sitwith = SIT_KIND; KINDS.guardhim = GUARD_KIND; KINDS.farmdoor = FARMROAD_KIND; KINDS.farmwall = BACK_KIND;   // THE THIRTIETH NIGHT (game/thirtieth-night.js)
KINDS.nightmarks = NIGHTMARKS_KIND;   // TWENTY-SEVEN NIGHTS (game/twenty-seven.js)
bindNights({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
KINDS.roadfire = ROADFIRE_KIND; KINDS.roadlamp = ROADLAMP_KIND; KINDS.roadfield = ROADFIELD_KIND;   // THE MIDDLE OF THE ROAD (game/middle-road.js)
Object.assign(KINDS, CROSSED_KINDS);   // the chapters after the switch (game/crossed.js)
KINDS.jedhasteps = JEDHASTEPS_KIND; KINDS.jedhawindow = JEDHAWINDOW_KIND;   // RETURN TO JEDHA, for Six (game/jedha-six.js)
KINDS.doorroad = DOORROAD_KIND; KINDS.doorfire = DOORFIRE_KIND;   // THE OPEN DOOR, for Six (game/door-six.js)
bindDoorSix({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
bindEnds({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
bindCrossed({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
bindJedhaSix({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
KINDS.lastlamp = LASTLAMP_KIND;   // HOW IT ENDS (game/last-lamp.js)
KINDS.chairhall = CHAIRHALL_KIND; KINDS.chairwake = CHAIRWAKE_KIND;   // THE EMPTY CHAIR (game/empty-chair.js)
bindChair({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
bindLastLamp({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
bindRoad({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
KINDS.shipsroad = ROADSIDE_KIND; KINDS.shipsgate = GATEHOLD_KIND; KINDS.shipsfall = FALL_KIND;   // THE BLACK SHIPS (game/black-ships.js)
bindShips({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
KINDS.staytrials = TRIALS_KIND; KINDS.staylamp = STAY_KIND;   // WHOEVER STAYS (game/whoever-stays.js)
bindStays({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
bindThirtieth({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
KINDS.nightcells = CELLS_KIND; KINDS.nightcrane = CRANE_KIND; KINDS.nightdoor = DOOR_KIND;   // THE NIGHT VAEL CAME (game/vaels-night.js)
bindVaelsNight({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
KINDS.counthide = HIDE_KIND; KINDS.countround = ROUND_KIND; KINDS.countcall = CALL_KIND;
bindCount({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), sight: (...a) => sightBlocked(...a) });
// THE KEEPER (game/keeper.js): the hands on a gate, and the gate held
KINDS.keeperhands = HANDS_KIND; KINDS.keeperstand = GATE_STAND_KIND;
bindKeeper({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
// THE QUIET HOUSE (game/quiet-house.js): a blade left on a shelf, a bowl of water, a burned village, and a shut gate
KINDS.housegate = GATE_KIND; KINDS.houseday = DAY_KIND; KINDS.housevalley = VALLEY_KIND; KINDS.housestand = STAND_KIND; KINDS.houseknock = HOUSE_KNOCK_KIND;
bindQuietHouse({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
// TOVE (game/tove.js): tracks laid for whoever comes after her, and the Empire, who followed yours
KINDS.tovehunt = HUNT_KIND; KINDS.tovehunters = HUNTERS_KIND;
bindTove({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
bindSeven({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
// THE ASH ROAD (game/ash-road.js): nine children across the lava, and the only light they can follow
KINDS.ashroad = ROAD_KIND; KINDS.ashriver = RIVER_KIND; KINDS.ashgate = ASHGATE_KIND;
bindAshRoad({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR), send: (g, at) => queueGroup(g, { at }) });
// THE LAMP (game/the-lamp.js): the Sith story's prologue, a child in a farmhouse and thirty nights
KINDS.lamp = LAMP_KIND; bindLamp({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, color: () => heroKey(MISSION_COLOR) });
// AFTER YOU (game/after-you.js): the search of the landing, and what happens at the ramp when it is won
KINDS.reach = REACH_KIND; KINDS.ramps = RAMPS_KIND;
bindAfterYou({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR), lift: () => { if (shared.refugeShip) liftOff(); }, gone: () => shipGone(),
  // the men take the wall, and two of them you (once the scene at the door is over)
  muster(){ if (M.guest) return; frontUp(M.i + 1); const [x, z] = M.def.objectives[M.i + 1].start; if (!allies.some(a => !a.net)) spawnSquad(M.def.squad, [x, z]); } });
// THE OPEN DOOR (game/open-door.js): the men with a chip still in, and the names at the end of it
KINDS.tone = TONE_KIND; KINDS.roll = ROLL_KIND;
// THE LAST FERRY (game/last-ferry.js): the boat runs under the other objectives, and the last one is on its deck
KINDS.aboard = ABOARD_KIND;
bindFerry({ ashore(){ if (M.vip && M.vip.g) M.vip.g.visible = M.vip.tag.visible = false; }, mark(m){ M.markers.push(m); return m; }, unmark(m){ if (!m) return; removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR), live: () => M.o, frac: () => M.o && M.o.boat && M.s ? (M.s.prog || 0) / M.o.time : 0 });
bindOpenDoor({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR), muster(){ if (!M.guest) frontUp(M.i + 1); } });
bindLastShip({ dropKids(){ if (M.vip && M.vip.g) M.vip.g.visible = M.vip.tag.visible = false; }, mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR) });
// THE WARSHIP (game/warship.js): its guns, and the cradle with nobody in it
KINDS.cradle = CRADLE_KIND;
bindWarship({ mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR) });
// THE ARC TROOPER'S STORY (game/trooper-story.js): the pieces of it that are played on the field
Object.assign(KINDS, TROOPER_KINDS);
bindTrooperStory({
  mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); },
  kick: () => M.kick, color: () => heroKey(MISSION_COLOR), spawn: (t, x, z) => fieldSpawn(t, x, z), vip: () => M.vip, state: () => M.s,
});
// A CHOICE FROM AN EARLIER CHAPTER, come back (game/returns.js)
bindReturns({
  state: () => M.s, objective: () => M.o, frac: () => objectiveFrac(M.o, M.s), goal: () => M.s && M.s.goal, line: () => (M.guest ? M.gk : M.s),
  spawn: (t, x, z, opts) => fieldSpawn(t, x, z, opts), named: (o, at) => spawnInquisitor(o, at, { line: o.line, kicker: o.kicker }),
});
bindSnatch({ mark(m){ M.markers.push(m); return m; }, kick: () => M.kick, color: () => heroKey(MISSION_COLOR) });

function pathPoint(P, d){
  for (let i = 0; i < P.length - 1; i++){
    const [ax, az] = P[i], [bx, bz] = P[i+1], len = Math.hypot(bx - ax, bz - az);
    if (d <= len || i === P.length - 2){ const t = Math.min(1, Math.max(0, d / len)); return [ax + (bx - ax)*t, az + (bz - az)*t, Math.atan2(bx - ax, bz - az)]; }
    d -= len;
  }
}
// the hold's evacuees are people on the field (game/civilians.js): the foes go round them, a bolt or blast meant for
// you that meets one of them puts them down, and the line can't move on until they're up
const EVAC_HIT = {
  down: 2.6,       // seconds a hit one is on the ground (half that with a hero beside them)
  setback: 2.0,    // seconds of the hold's progress each hit costs (never below who's already aboard)
  gap: 0.8,        // a second hit this soon after the last costs no more ground (a burst, a blast through the line)
  shoveBack: 1.4,  // m/s a pushed-aside evacuee steps back into the line
  guard: 3.2,      // m: a hero this close to someone in the line, outside the zone, holds the hold as if in it
};
function beginEvacuees(ev, s){
  s.path = ev.path; s.len = 0;
  for (let i = 0; i < ev.path.length - 1; i++) s.len += Math.hypot(ev.path[i+1][0] - ev.path[i][0], ev.path[i+1][1] - ev.path[i][1]);
  // an escort line walks the whole way, start to end, over the hold: the head steps out as it begins, the last is out as it ends
  s.travel = ev.escort !== false ? s.len + (ev.count - 1) * ev.spacing + ESCORT_HEAD : 0; s.gap = ev.spacing;
  s.aboard = 0;
  s.kids = [];
  const kind = ev.kind || (isMando() ? 'foundling' : 'youngling'), grown = kind === 'prisoner' || kind === 'archivist';
  for (let i = 0; i < ev.count; i++){
    const m = makeEvacuee(kind, ev.who || i);   // (who: somebody in particular, enemies/civilian.js `own`)
    m.rotation.order = 'YXZ';   // (a lean or a fall tips them along the way they face)
    scene.add(m); M.props.push(m);
    // the head of the line is already at the ramp; the rest queue back toward the shelter door
    const k = { m, d: ev.escort !== false ? ESCORT_HEAD - i * ev.spacing : s.len - i * ev.spacing - ev.spacing, ph: Math.random() * 6,
                r: grown ? 0.34 : 0.32, h: grown ? 1.95 : 1.6, down: 0, fall: 0, fy: 0, ox: 0, oz: 0, vx: 0, vz: 0, flinch: 0 };
    k.shove = (dx, dz) => { k.ox += dx; k.oz += dz; k.flinch = 0.5; };
    k.hit = (by, how) => hitEvacuee(s, k, by, how);
    s.kids.push(k);
  }
}
const ESCORT_HEAD = 0.3;   // m along its path the head of an escort line starts (just out of the stacks)
// an escort hold: the zone rides on the line, centred on the ones out and walking (the head, before anyone else is out),
// and the troops' goal with it
function followLine(o, s, dt){
  let x = 0, z = 0, n = 0;
  for (const k of s.kids){ if (!k.m.visible || k.d >= s.len) continue; x += k.m.position.x; z += k.m.position.z; n++; }
  if (!n){ const lead = s.kids.find(k => k.d < s.len); if (!lead) return; const p = pathPoint(s.path, Math.max(0, lead.d)); x = p[0]; z = p[1]; n = 1; }
  const f = Math.min(1, dt * 2.5);
  s.at[0] += (x / n - s.at[0]) * f; s.at[1] += (z / n - s.at[1]) * f;
  s.zone.position.set(s.at[0], 0, s.at[1]);
  s.goalPos.set(s.at[0], 0, s.at[1]);
}
const hurtName = (ev) => { const n = heroKey(ev.name) || 'EVACUEES'; return n === 'CHILDREN' ? 'A CHILD' : (/^[AEIOU]/.test(n) ? 'AN ' : 'A ') + n.replace(/S$/, ''); };
function hurtStatus(ev, n){ return (n > 1 ? n + ' ' + (heroKey(ev.name) || 'EVACUEES') + ' ARE' : hurtName(ev) + ' IS') + ' DOWN · STAND BY THEM'; }
// a hostile bolt or blast found one of the line (game/civilians.js): down they go, and the hold loses ground
function hitEvacuee(s, k, by, how){
  if (k.down > 0 || !M.o || !M.o.evacuees) return;
  const o = M.o, ev = evac(o), p = k.m.position;
  // a line you're walking out has you right beside it, so the fire meant for you comes its way: a stray bolt or a blast
  // (a grenade lobbed at you) only makes them stagger. A shot aimed at them (a trooper sent at the line) puts them down
  if (s.travel && !(how === 'bolt' && by && by.src && by.src.civShot)){
    const d = by && by.dir, bp = by && by.ball && by.ball.position;
    if (d) k.shove(d.x * 0.5, d.z * 0.5);
    else if (bp){ const dx = p.x - bp.x, dz = p.z - bp.z, l = Math.hypot(dx, dz) || 1; k.shove(dx / l * 0.8, dz / l * 0.8); }
    else k.flinch = 0.5;
    return;
  }
  k.down = EVAC_HIT.down; k.flinch = 0;
  medalNote('evacuees');
  const dir = by && by.dir ? by.dir : null;
  k.fy = dir ? Math.atan2(dir.x, dir.z) : how === 'blast' && by && by.ball ? Math.atan2(p.x - by.ball.position.x, p.z - by.ball.position.z) : k.m.rotation.y + Math.PI;
  if (G.gt - (s.hitAt ?? -9) > EVAC_HIT.gap) s.prog = Math.max(outFloor(ev, s) * o.time, s.prog - EVAC_HIT.setback);
  s.hitAt = G.gt;
  floater(V3(p.x, k.h + 0.4, p.z), hurtName(ev) + ' IS HIT', '#ff8a7a');
  burst(V3(p.x, k.h * 0.6, p.z), 0xff6a4a, 8, 4, 3, 0.7);
  eventAll('struck', V3(p.x, k.h * 0.6, p.z), { stuff: 'cloth', down: 1 }); eventAll('gasp', V3(p.x, k.h, p.z));
  if (!s.hitTold){ s.hitTold = true; showBanner(hurtName(ev) + ' IS DOWN', 'The line stops until they are up. Keep them out of the line of fire.', 3, { kicker: 'THE LINE STOPS' }); }
}
// a trooper sent at the line has started its shot (enemies/ai.js): the first time, say so
function huntAim(o, s, e){
  if (e.civTold) return;
  e.civTold = true;
  const p = e.group.position, n = heroKey(evac(o).name) || 'EVACUEES';
  floater(V3(p.x, 2.6, p.z), 'AIMING AT THE ' + n, '#ff6a4a');
  if (!s.huntTold){ s.huntTold = true; showBanner('THEY ARE SHOOTING AT THE ' + n, 'Follow the aim line: get in its way, or drop the shooter.', 3, { kicker: 'PROTECT THE LINE' }); }
}
// the hold's progress (0..1) the ones already out stand for: a setback never walks anyone back in
function outFloor(ev, s){
  if (!s.travel) return s.aboard / ev.count;
  return s.aboard ? (s.len - ESCORT_HEAD + (s.aboard - 1) * ev.spacing) / s.travel : 0;
}
function updateEvacuees(ev, s, dt, frac, rate){
  const boarded = frac * ev.count;
  s.aboard = s.travel ? s.kids.filter(k => k.d >= s.len).length : Math.min(ev.count, Math.floor(boarded + 1e-6));
  s.kids.forEach((k, i) => {
    const ahead = s.kids[i - 1];
    if (k.down > 0){
      // on the ground: up on their own in a moment, sooner with a hero beside them
      const p = k.m.position;
      k.down -= dt * (heroIn(p.x, p.z, 2.4) ? 2 : 1);
      if (k.down <= 0){ k.down = 0; floater(V3(p.x, k.h + 0.3, p.z), 'UP', '#7bffae'); }
    } else {
      let want = s.travel ? ESCORT_HEAD + frac * s.travel - i * ev.spacing : s.len - (i - boarded) * ev.spacing - ev.spacing;   // where this one's place in the line has moved to
      if (ahead && ahead.d < s.len) want = Math.min(want, ahead.d - ev.spacing * 0.75);   // (never through the one in front)
      const step = Math.min(Math.max(0, want - k.d), dt * ev.speed);
      k.d += step; k.step = step;
    }
    // pushed aside by a foe going past: back into the line at a walk
    const ol = Math.hypot(k.ox, k.oz);
    if (ol > 1.6){ k.ox *= 1.6 / ol; k.oz *= 1.6 / ol; }
    if (ol > 1e-3 && !(k.down > 0)){ const back = Math.min(ol, dt * EVAC_HIT.shoveBack) / ol; k.ox -= k.ox * back; k.oz -= k.oz * back; }
    if (k.flinch > 0) k.flinch -= dt;
  });
  poseEvacuees(ev, s, dt, rate);
}
// set each one where they stand, walking, cowering or down (the host's and a co-op guest's picture alike)
function poseEvacuees(ev, s, dt, rate){
  for (const k of s.kids){
    const out = k.d > 0 && k.d < s.len;
    const px = k.m.position.x, pz = k.m.position.z;
    k.m.visible = out;
    if (!out){ k.vx = k.vz = 0; continue; }
    const [x0, z0, yaw] = pathPoint(s.path, k.d), x = x0 + k.ox, z = z0 + k.oz;
    const walking = (k.step || 0) > dt * 0.1 && !(k.down > 0);
    k.fall += ((k.down > 0.4 ? 1 : 0) - k.fall) * Math.min(1, dt * (k.down > 0.4 ? 9 : 5));
    k.ph += dt * (walking ? 11 : rate === 0 || k.flinch > 0 ? 20 : 2);
    const cower = !walking && (rate === 0 || k.flinch > 0) && k.fall < 0.1;
    k.m.position.set(x, ev.ramp !== false && k.d > s.len - 3 ? (k.d - (s.len - 3)) * 0.33 : 0, z);   // (up the ramp at the end; the stride's bob is the gait's)
    if (dt > 0){ k.vx = (x - px) / dt; k.vz = (z - pz) / dt; }
    if (k.fall > 0.02) k.m.rotation.set(k.fall * 1.45, k.fy, 0);   // knocked flat, the way the shot was going
    else k.m.rotation.set(cower ? 0.08 : 0, yaw, cower ? Math.sin(k.ph) * 0.03 : 0);   // huddled and trembling while the ramp is overrun (or a foe shoves past)
    animateCivilian(k.m, k.an || (k.an = {}), dt, k.fall > 0.3, cower ? 1 : 0);   // walking legs, breath, glances; arms over the head while they cower (enemies/civilian.js)
  }
}
// the transport raises its ramp, climbs and is gone (the field is open where it stood)
function liftOff(){
  const sh = shared.refugeShip;
  dropShipSolid();
  for (const p of M.props) scene.remove(p);   // everyone is aboard
  M.props = [];
  let t = 0;
  const y0 = sh.group.position.y, z0 = sh.group.position.z;
  M.fx.push(dt => {
    t += dt;
    sh.ramp.rotation.x = -0.36 + Math.min(1, t / 1.0) * 1.7;
    if (t > 1){
      const u = t - 1;
      sh.group.position.y = y0 + u * u * 2.2;
      sh.group.position.z = z0 + Math.max(0, u - 1.5) * u * 3;
      sh.group.rotation.x = -Math.min(0.25, Math.max(0, u - 1) * 0.12);
      sh.glow.color.setHex(u % 0.2 < 0.1 ? 0xbfe8ff : 0x8ad0ff);
      if (u < 1.2 && Math.random() < 0.5) burst(V3(sh.group.position.x + (Math.random() - 0.5) * 6, 0.3, z0 - 5), 0xcfc0a8, 2, 5, 2, 0.8);
    }
    if (t > 8){ sh.group.visible = false; return false; }
    return true;
  });
}
function dropShipSolid(){
  const sh = shared.refugeShip;
  if (!sh) return;
  const gone = sh.solids.filter(s => solids.includes(s));
  for (const s of gone) solids.splice(solids.indexOf(s), 1);
  patchSolids(gone);
}
function shipGone(){ if (shared.refugeShip){ dropShipSolid(); shared.refugeShip.group.visible = false; } }

/* ============================================================
   THE QUARRY — who you chase in a pursuit: an enemy model run along the route's legs (data/missions.js `route`), not
   a fighting foe until it turns to duel at the end. Its feet follow the ground under it, it vaults low cover, and
   the stretches marked 'leap' are jumped. A red marker over it shows while you can see it.
   ============================================================ */
function legPath(i){
  const pts = M.def.route[i], cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k-1] + Math.hypot(pts[k][0] - pts[k-1][0], pts[k][1] - pts[k-1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
// how far along the leg is the point nearest (x, z)
function projectPath(P, x, z){
  let best = Infinity, at = 0;
  for (let k = 0; k < P.pts.length - 1; k++){
    const [ax, az] = P.pts[k], [bx, bz] = P.pts[k+1], dx = bx - ax, dz = bz - az, l2 = dx*dx + dz*dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax)*dx + (z - az)*dz) / l2)), d = Math.hypot(ax + dx*t - x, az + dz*t - z);
    if (d < best){ best = d; at = P.cum[k] + t * (P.cum[k+1] - P.cum[k]); }
  }
  return at;
}
function paceAt(pace, gap){
  if (gap <= pace[0][0]) return pace[0][1];
  for (let k = 1; k < pace.length; k++) if (gap < pace[k][0]){ const [g0, s0] = pace[k-1], [g1, s1] = pace[k]; return s0 + (s1 - s0) * (gap - g0) / (g1 - g0); }
  return pace[pace.length - 1][1];
}
// the top of whatever low cover is under (x, z): what the quarry's feet stand on (taller solids it never runs into)
function supportAt(x, z){
  let top = 0;
  for (const c of solids){
    if (c.mound || c.y0 || c.carrier || c.h > 3.2 || c.h <= top) continue;   // (a truck of its own is no step up: twists/convoy.js)
    if (c.box ? (Math.abs(x - c.x) < c.hx + 0.25 && Math.abs(z - c.z) < c.hz + 0.25) : Math.hypot(x - c.x, z - c.z) < c.r + 0.25) top = c.h;
  }
  return top;
}
// is the line between two eyes blocked by a solid taller than the line where it crosses?
function sightBlocked(ax, ay, az, bx, by, bz){
  const dx = bx - ax, dz = bz - az, l2 = dx*dx + dz*dz || 1;
  for (const c of solids){
    if (c.mound || c.y0 || c.h < Math.min(ay, by)) continue;   // (the pursuit's awnings and beams: seen under, past)
    let t = null;
    if (c.box){   // slab test against the footprint, shrunk a touch so a glancing corner doesn't count
      let t0 = 0, t1 = 1;
      for (const [o, d, lo, hi] of [[ax, dx, c.x - c.hx + 0.15, c.x + c.hx - 0.15], [az, dz, c.z - c.hz + 0.15, c.z + c.hz - 0.15]]){
        if (Math.abs(d) < 1e-6){ if (o < lo || o > hi){ t0 = 2; break; } continue; }
        let u0 = (lo - o) / d, u1 = (hi - o) / d; if (u0 > u1){ const w = u0; u0 = u1; u1 = w; }
        t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
      }
      if (t0 <= t1) t = t0;
    } else {
      const u = Math.max(0, Math.min(1, ((c.x - ax)*dx + (c.z - az)*dz) / l2));
      if (Math.hypot(ax + dx*u - c.x, az + dz*u - c.z) < c.r * 0.85) t = u;
    }
    if (t !== null && c.h > ay + (by - ay) * t) return true;
  }
  return false;
}
function makeQuarry(q = heroKey(M.def.quarry)){
  const dress = namedDress(q.name), g = buildEnemyMesh(dress ? { ...ENEMY_TYPES[q.foe], ...dress } : ENEMY_TYPES[q.foe], { look: castId(q.name, M.def.id), seed: 7 });   // (seed: the same look on both co-op screens)   // its own face and clothes (data/saber-cast.js)
  g.scale.multiplyScalar(q.scale || 1);
  if (!g.userData.look && !dress) g.userData.bodyMat.color.lerp(new THREE.Color(q.tint), 0.5);
  scene.add(g); M.props.push(g);
  return { g, tag: quarryTag(), def: q };
}
function quarryTag(){
  const tag = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 4),
    new THREE.MeshBasicMaterial({ color: RED, depthTest: false, transparent: true, opacity: 0.9, toneMapped: false }));
  tag.rotation.x = Math.PI; tag.renderOrder = 998; tag.visible = false;
  scene.add(tag); M.props.push(tag);
  return tag;
}
function dropQuarry(){ const q = M.quarry; if (!q) return; if (q.nid && q.e){ q.e.veil = q.e.deck = false; q.e.legMode = null; } scene.remove(q.tag); if (!q.e) scene.remove(q.g); M.props = M.props.filter(p => p !== q.g && p !== q.tag); M.quarry = null; }
// everyone on the field but the one you're chasing
const othersUp = () => hostilesAlive() - (M.quarry && standing(M.quarry.e) ? 1 : 0);
// WHILE IT RUNS it is a real foe, moved along its route (game/runner.js); before a chase and after it, only somebody
// standing there. (Lost off the field somehow, a new one takes its place)
function quarryBody(away){
  const q = M.quarry, isDuel = (x) => x.kind === 'duel' && x.quarry, duel = forHero(M.def.objectives.find(isDuel) || MISSIONS[M.def.source].objectives.find(isDuel));   // (how it fights when it is caught: an arcade contract can be the chase alone, so its mission's own duel says)
  const { g, def } = q, p = g.position, y = p.y, yaw = g.rotation.y;
  dropQuarry();
  const e = spawnQuarryFoe(duel, { x: p.x, z: p.z, yaw });
  e.group.position.set(p.x, y, p.z);
  M.quarry = { g: e.group, tag: quarryTag(), def, e };
  return reinIn(e, away);
}
function quarryMesh(){
  const q = M.quarry, e = q.e;
  if (!e) return;
  M.qHp = Math.max(0.05, e.hp / e.maxHp);   // the wounds carry into the last fight
  const p = q.g.position.clone(), yaw = q.g.rotation.y, i = enemies.indexOf(e);
  dropQuarry();
  if (i >= 0) enemies.splice(i, 1);
  dropFoe(e);
  M.quarry = makeQuarry(q.def); M.quarry.g.position.copy(p); M.quarry.g.rotation.y = yaw;
}
// on (re)start: the quarry waits at the start of the leg you begin on, or where the run ended if you begin at the duel
// (a mission whose chase comes later, after it has done something else: the quarry isn't there yet. It waits out of
// sight at the start of that chase's leg, and steps out as the chase begins)
function placeQuarry(o0, from = 0){
  M.quarry = makeQuarry();
  const later = o0.kind !== 'pursuit' && M.def.objectives.slice(from).find(o => o.kind === 'pursuit');
  const leg = o0.kind === 'pursuit' ? o0.leg : later ? later.leg : M.def.route.length - 1;
  const s = { P: legPath(leg), d: 0, y: 0, vy: 0 };
  if (o0.kind !== 'pursuit' && !later) s.d = s.P.len;
  placeOnPath(s, M.quarry);
  if (later){ M.quarry.hidden = true; M.quarry.g.visible = false; }
}
// stand the quarry at s.d along its leg (dt > 0: moving at spd, so its feet ease over cover and it leans into the run)
function placeOnPath(s, q, dt = 0, spd = 0){
  const P = s.P, d = Math.min(s.d, P.len - 1e-4);
  let k = 0; while (k < P.pts.length - 2 && d > P.cum[k+1]) k++;
  const a = P.pts[k], b = P.pts[k+1], L = P.cum[k+1] - P.cum[k] || 1, t = (d - P.cum[k]) / L;
  let x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y;
  const dir = Math.atan2(b[0] - a[0], b[1] - a[1]);
  if (b[2] === 'leap'){   // a jump: an arc from the ground at one end to the ground at the other
    const y0 = supportAt(a[0], a[1]), y1 = supportAt(b[0], b[1]);
    y = y0 + (y1 - y0) * t + 4 * (0.6 + 0.12 * L) * t * (1 - t); s.vy = 0;
  } else {
    const ax = x + Math.sin(dir) * 0.6, az = z + Math.cos(dir) * 0.6, sup = Math.max(supportAt(x, z), supportAt(ax, az));
    if (!dt || sup >= s.y){ y = dt ? Math.min(sup, s.y + dt * 12) : sup; s.vy = 0; }   // up onto it in a hop
    else { s.vy -= 30 * dt; y = Math.max(sup, s.y + s.vy * dt); if (y <= sup) s.vy = 0; }   // off it under gravity
  }
  s.y = y;
  // carried (s.deck: [x, y, z, how far onto it it is, a leap's height], a truck's bed: game/twists/convoy.js), it stands and watches you
  const g = q.g, B = s.deck;
  if (B){ x += (B[0] - x) * B[3]; y += (B[1] - y) * B[3] + B[4]; z += (B[2] - z) * B[3]; }
  q.deck = !!B && !q.air;
  const np = q.deck && nearHero(x, z).pos, face = np ? Math.atan2(np.x - x, np.z - z) : dir;
  s.yaw = dt ? s.yaw + Math.atan2(Math.sin(face - s.yaw), Math.cos(face - s.yaw)) * Math.min(1, dt * 10) : dir;
  const F = s.from;   // (back onto its line from where it was: a few strides, not a jump)
  if (F){ if (!F.dx && !F.t){ F.dx = F.x - x; F.dz = F.z - z; } const u = 1 - Math.min(1, (F.t += dt) / 0.45); x += F.dx * u; z += F.dz * u; if (!u) s.from = null; }
  g.position.set(x, y, z);
  g.rotation.set(0, s.yaw, 0);
  const legs = b[2] === 'leap' || q.air ? 'air' : 'ground', e = q.e;
  if (e){ e.flyY = y; e.legMode = legs; e.deck = q.deck; e.hrA = e.skid = e.nudge = null; }   // (a real foe: the rest of its body is enemies/ai.js's)
  else {
    updateLegs(q, g, dt, legs);   // its stride, lean and footing are the troopers' (enemies/gait.js)
    updateUpper(q, g, dt, nearHero(g.position.x, g.position.z).pos);   // and it keeps looking back at you (enemies/upper.js)
  }
  tagOver(q);
}
const tagOver = (q) => { const p = q.g.position; q.tag.position.set(p.x, p.y + (q.e ? 3.25 : 2.7) * q.g.scale.x + Math.sin(G.gt * 5) * 0.12, p.z); };   // (over its health, when it has some)
// standing still: turn to face the hero
function faceHero(q, dt){
  const g = q.g, p = nearHero(g.position.x, g.position.z).pos, want = Math.atan2(p.x - g.position.x, p.z - g.position.z);
  g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 5);
  g.rotation.x = 0;
  if (q.e){ q.e.hrA = null; q.e.legMode = null; } else { updateLegs(q, g, dt); updateUpper(q, g, dt, p); }
}
function shove(q){
  const qp = q.g.position, hh = nearHero(qp.x, qp.z), pp = hh.pos, dx = pp.x - qp.x, dz = pp.z - qp.z, l = Math.hypot(dx, dz) || 1, close = l < CHASE.away.near;
  burst(V3(qp.x, 1.2, qp.z), q.def.tint, 18, 9, 3, 0.9);
  if (!close) return;
  if (hh.local){   // (a partner's shove is theirs to feel: only the flash and the sound reach them from here)
    hurtPlayer(6, V3(qp.x, 1, qp.z), false, false);
    player.vel.x += dx / l * 13; player.vel.z += dz / l * 13; player.vel.y = Math.max(player.vel.y, 5);
  }
  G.shake = Math.max(G.shake, 0.5);
  floater(V3(pp.x, 1.8, pp.z), isGunner() ? 'SHOCK BLAST' : 'FORCE SHOVE', '#ff9a8a');
}
// a standoff: the quarry stops at a sealed way and its guard steps out between you
function beginStandoff(o, s, st){
  s.hold = st; s.holdT = 0;
  let k = 0;
  queueGroup(st.group, { at: () => { const [x, z] = st.spots[k++ % st.spots.length], c = findClearSpawn(x, z, 0.9); return V3(c.x, 0, c.z); } });
  showBanner('', st.line || (M.quarry.def.name + ' CUTS THROUGH · ITS GUARD HOLDS YOU OFF'), 1.8);
}
function endStandoff(s, line){
  s.hold.done = true; s.hold = null;
  if (line) showBanner('', line, 1.4);
}
// a running fight: the quarry turns on you, and breaks away once you've hurt it enough (or held it too long)
const CLASH = { blow: 'CAUGHT', down: 'BROUGHT DOWN', bay: 'RUN TO GROUND', reach: 'CAUGHT UP' };
function beginClash(o, s, how = 'reach', cut = false){
  const q = M.quarry, e = q.e;
  letGo(e, how); e.veil = false; e.ward = CHASE.fight.ward;
  e.hpFloor = Math.max(e.maxHp * CHASE.floor, 1, e.hp - e.maxHp * CHASE.fight.dmg);
  s.body = q; q.tag.visible = false; M.quarry = null;   // (nobody is running now)
  s.clash = e; s.clashT = 0; s.last.visible = false;
  showBanner(q.def.name, isGunner() ? 'It turns on you.' : 'It turns to fight.', 2, { kicker: cut ? 'CUT OFF' : CLASH[how] });
  S.roar(e.group.position);
}
function clashUpdate(o, s, dt){
  const e = s.clash, F = CHASE.fight;
  s.clashT += dt;
  const spent = e.hp <= e.hpFloor + 0.01 && s.clashT > F.least || s.clashT > F.time;
  s.spentT = spent ? (s.spentT || 0) + dt : 0;
  if (!standing(e) || spent && (ready(e) || s.spentT > F.over)){ s.spentT = 0; breakAway(o, s); return; }   // (once it is on its feet again)
  setObjectiveHud({ kicker: M.kick, title: o.title, frac: e.hp / e.maxHp,
    status: heroKey(M.def.quarry).name + ' FIGHTS BACK · HURT IT', warn: true });
}
function breakAway(o, s){
  const e = s.clash, p = e.group.position.clone(), yaw = e.group.rotation.y;
  s.clash = null; M.quarry = s.body; s.body = null;
  s.run = standing(e) ? reinIn(e, true) : quarryBody();
  s.d = Math.max(s.d - 4, Math.min(s.d + 6, projectPath(s.P, p.x, p.z)));   // back onto its line, near where it broke off
  s.y = 0; s.vy = 0; s.yaw = yaw; s.from = { x: p.x, z: p.z, t: 0 };
  placeOnPath(s, M.quarry);
  s.seen = true; s.lostT = 0;
  if (s.hold) endStandoff(s);   // fighting free of it ends a standoff too: it bolts through
  shove(M.quarry);
  showBanner('', M.quarry.def.name + ' BREAKS AWAY', 1.4);
}
/* MID-DUEL STORY TURNS (data/duel-taunts.js) — at its rage threshold the foe says its one line, under its name, while
   the lens punches in on it for a beat (engine/camera.js punchIn): no letterbox, no lock, the fight never stops. */
function tauntFor(o, scar){
  const k = scar && SCARRED[scar.key] ? 'scar:' + scar.key : TAUNTS[M.def.id] ? M.def.id : TAUNTS[o.name] ? o.name : o.foe || (M.def.quarry && heroKey(M.def.quarry).foe) || 'duelist';   // (a quarry's own type is on the quarry, not the objective)
  return pickLine(k.startsWith('scar:') ? SCARRED[scar.key] : TAUNTS[k], heroText, k + ':' + G.hero) || 'Enough. Now I fight.';
}
let pnSeq = 0;   // (never reset, so a retry's punch-in still reads as new to a co-op guest)
function rageTurn(o, s, e){
  showBanner(nameNow(o), '\u201c' + tauntFor(o, s.scar) + '\u201d', 2.6, { kicker: 'PRESSES THE ATTACK' });
  S.roar(e.group.position);
  const up = 1.3 * (o.scale || 1);
  punchIn(e.group.position, up);
  G.slowmo = Math.min(G.slowmo, 0.6); G.slowmoT = Math.max(G.slowmoT, 0.35);   // the line lands in a held breath
  M.pn = [++pnSeq, r2(e.group.position.x), r2(e.group.position.z), r2(up)]; M.pnT = 1.6;   // co-op: the guest's lens too (missionSnap)
}

/* SCARS — a foe that breaks off and comes back carries what you did to it. A campaign run keeps them with its story
   (G.story.scars, saved with the run and shared with a co-op partner); a lone mission keeps them per hero in
   localStorage (sw_scar_*, a save slot's progress). Each is the list of missions it got away from; it's cleared once
   the foe falls for good. Arcade contracts and trials neither leave nor take them. */
const scarStore = () => !(M.def.arcade || M.def.trial);
const scarKey = (key) => 'sw_scar_' + key + '_' + G.hero;
function scarList(key){
  if (M.chapter) return (G.story && G.story.scars && G.story.scars[key]) || [];
  try { return JSON.parse(localStorage.getItem(scarKey(key)) || '[]'); } catch(e){ return []; }
}
function setScarList(key, list){
  if (M.chapter){ G.story = { ...(G.story || {}), scars: { ...((G.story && G.story.scars) || {}), [key]: list } }; return; }
  try { if (list.length) localStorage.setItem(scarKey(key), JSON.stringify(list)); else localStorage.removeItem(scarKey(key)); } catch(e){}
}
// the wounds this foe brings to this duel: null, or { key, n, where (the last place it got away from) }
function scarsOn(name){
  const key = scarOf(name);
  if (!key || !scarStore()) return null;
  const S_ = SCARS[key], list = scarList(key).filter(id => id !== M.def.id);   // (not the wound it took here last time: replaying a mission doesn't stack it)
  if (!list.length) return null;
  const last = list[list.length - 1];
  return { key, n: Math.min(S_.max, list.length), where: S_.where[last] || 'your last fight', fx: S_.fx };
}
function markScar(name){
  const key = scarOf(name);
  if (!key || !scarStore()) return false;
  const list = scarList(key).filter(id => id !== M.def.id);
  setScarList(key, [...list, M.def.id]);
  return true;
}
function clearScars(name){ const key = scarOf(name); if (key && scarStore() && scarList(key).length) setScarList(key, []); }
// it comes in down by a share of its health per scar (never so low that it starts already raging)
function woundFoe(e, o, sc){
  const cut = SCARS[sc.key].cut * sc.n, floor = e.maxHp * Math.min(0.95, (o.rage || 0.5) + 0.1);
  e.hp = Math.max(Math.min(floor, e.hp), Math.round(e.hp - e.maxHp * cut));
  e.scarred = sc.n;
  wearScars(e.group, sc);
}
// and wears it where you can see it: a cooled saber cut across the chest per scar (a droid: a cracked head and a dented
// chest plate). Visual only (enemies/scars.js); a co-op guest puts the same marks on its puppet of the foe
function wearScars(g, sc){
  const u = g.userData, W = u.bodyMat && u.bodyMat.userData.wear;
  if (!u.bodySkin || !W) return;
  const yaw = g.rotation.y, f = V3(-Math.sin(yaw), 0, -Math.cos(yaw)), H = g.scale.y || 1, p = g.position;   // f: a blow landing on its front
  if (sc.fx === 'sparks'){
    markHit(g, V3(p.x + Math.sin(yaw) * 0.2 * H, p.y + 1.72 * H, p.z + Math.cos(yaw) * 0.2 * H), f, 'crack', { heavy: true });
    markHit(g, V3(p.x + Math.sin(yaw) * 0.25 * H, p.y + 1.3 * H, p.z + Math.cos(yaw) * 0.25 * H), f, 'dent');
    return;
  }
  for (let i = 0; i < Math.min(3, sc.n + 1); i++){
    scarBody(g, f, i % 2 ? 'left' : 'cut', i === 0);
    const k = ((W.scarNext || 1) - 1) % CUTS;
    if (W.uScar.value[k]) W.uScar.value[k].w -= 600;   // an old wound: already cooled to char, not glowing like a fresh cut
  }
}
// the wound trails off it as it fights: smoke from a cut, sparks from a droid's torn plating
function bleed(s, e, dt){
  if ((s.bleedT = (s.bleedT || 0) - dt) > 0) return;
  const p = e.group.position, sc = e.group.scale.y || 1;
  if (s.scar.fx === 'sparks'){ s.bleedT = 0.35 + Math.random() * 0.5; burst(V3(p.x, 1.35 * sc, p.z), 0xffc860, 3, 3.5, 2.5, 0.22); }
  else {
    s.bleedT = 0.1;
    burst(V3(p.x + (Math.random() - 0.5) * 0.3, 1.25 * sc, p.z + (Math.random() - 0.5) * 0.3), 0x26282c, 1, 0.6, 1.6, 0.75);
    if (Math.random() < 0.25) burst(V3(p.x, 1.2 * sc, p.z), 0xff5a2a, 1, 1.2, 1.5, 0.2);   // (an ember off the wound now and then)
  }
}

// the refuge's Inquisitor: beaten, but not finished. It throws you back and is gone in the smoke (the story needs it
// alive for the Long Chase)
function escapeDuel(o, e){
  const p = e.group.position.clone(), i = enemies.indexOf(e);
  if (i >= 0) enemies.splice(i, 1);
  dropFoe(e);
  burst(V3(p.x, 1.0, p.z), 0x40444c, 34, 7, 3, 1.4);
  burst(V3(p.x, 1.4, p.z), o.tint, 18, 9, 5, 0.8);
  G.shake = Math.max(G.shake, 0.8);
  S.roar(p, false, e);
  const scarred = markScar(o.name);   // the payoff: it carries this into the rematch
  // it isn't leaving: it has what it came for in sight, and nothing takes the field off you while it goes and gets him (game/snatch.js)
  // (what it carries from this fight is told when it is back: SCARS, data/duel-taunts.js)
  const next = M.def.objectives[M.i + 1]; if (next && next.kind === 'snatch') return snatchStart(p, e.group.rotation.y);
  if (trooperEscape(M.def, next, p)) return;   // (nor is the Marshal, at his camp: he has something to say to you first: game/ramp.js)
  showBanner(nameNow(o) + ' ESCAPES', heroText(o.escapeLine) || '', 3.0, scarred ? { kicker: 'WOUNDED · IT WILL CARRY THIS' } : undefined);
  const c = G.chapter >= 0 && chapterAt(G.chapter);
  playScene(o.escapeScene || 'inq-escape', { mark: [p.x, p.z], lines: (c && c.escapeLines) || undefined });   // its parting words (a story's own, if it has them), where it stood (game/cutscene.js)
  storyBeat('escape', { name: o.name });
}
function quarryEscaped(){
  const q = M.quarry.def;
  medalNote('chase');
  showBanner(q.name + ' GOT AWAY', 'Back to where the chase began.', 2.6, { kicker: 'MISSION FAILED' });
  S.uiDeny();
  M.failT = 2.8;
}
// take one foe off the field without counting it as a kill
function dropFoe(e){ removeEnemy(e); }
// the quarry stops running and fights: a champion of its type, standing where it stopped
// (runs: { x, z, yaw } it isn't stopping yet, so it steps in without a word: quarryBody)
function spawnQuarryFoe(o, runs, kicker){
  const q = heroKey(M.def.quarry), p = runs || M.quarry.g.position, yaw = runs ? runs.yaw : M.quarry.g.rotation.y;
  const e = spawnInquisitor({ ...o, foe: q.foe, name: q.name, scale: q.scale, tint: q.tint }, [p.x, p.z],
    { quiet: !!runs, kicker: kicker || q.kicker, line: isGunner() ? 'The hunt ends here.' : 'One blade. No one else.' });
  if (M.qHp) e.hp = Math.round(e.maxHp * M.qHp);   // still carrying what you did to it on the run
  e.state = 'chase'; e.st = 0; e.group.position.y = 0; e.group.rotation.y = yaw;   // no rise from the ground: it was already here
  dropQuarry();
  return e;
}

/* ============================================================
   THE ESCORT — who you walk across the field in an escort (data/missions.js `escort`): a squadmate-style model with a
   marker over it that turns red while it's under fire. It stays where the last escort leg left it (the hold after it
   happens around it).
   ============================================================ */
function pathOf(pts){
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k-1] + Math.hypot(pts[k][0] - pts[k-1][0], pts[k][1] - pts[k-1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
// the hero furthest along a leg: the one the chase's pace follows
function leadHero(P){
  let best = null, bd = -Infinity;
  for (const h of players){
    if (!targetable(h) && !h.local) continue;
    const d = projectPath(P, h.pos.x, h.pos.z);
    if (d > bd){ bd = d; best = h; }
  }
  return best || players[0];
}
const tagY = d => (d.vehicle ? 3.0 : 2.3) * (d.scale || 1);   // how high its marker floats: over its head, or its roof
function buildVip(d){
  const W = d.guardian ? makeGuardian(d.name, 0, 0, 0) : null;   // (a Jedi who fights all the way: allies/guardian.js)
  const g = W ? W.group : d.vehicle ? buildCrawler(d) : d.kids ? buildKids(d)
          : buildEnemyMesh({ model: d.model, color: d.color, eye: d.eye, cloth: d.cloth, scale: d.scale || 1 }, d.person ? { person: d.person } : { seed: 3 });   // (a named escort wears its own look: data/foe-looks.js)
  const tag = makeFriendTag(1.2); addFriendRing(g);
  if (d.ward) carryWard(g, d.ward);
  scene.add(g, tag); M.props.push(g, tag);
  M.vip = { g, tag, def: d, hp: d.hp, maxHp: d.hp, guard: W, face: 0 };
  shared.walking = d.model === 'b1' ? M.vip : null;   // (a droid talks to itself the whole way: audio/voices.js)
  return M.vip;
}
// an escort that is a few children together (escort `kids`: how many, of what kind): the eldest leads, the others close
// behind. They're the stragglers, so they walk as one
function buildKids(d){
  const g = new THREE.Group(), n = d.kids || 3, kind = heroKey(d.kind) || (isMando() ? 'foundling' : 'youngling');
  const at = [[0, 0.35], [-0.55, -0.35], [0.55, -0.4], [0, -0.95]];
  g.userData.kids = [];
  for (let i = 0; i < n; i++){
    const m = makeEvacuee(kind, i); m.position.set(at[i % at.length][0], 0, at[i % at.length][1]);
    g.add(m); g.userData.kids.push(m);
  }
  if (d.scale) g.scale.setScalar(d.scale);
  return g;
}
// the children of an escort walk on their own feet: each is posed where it really stands in the world (the gait plants
// feet there), then put back in its place in the group. userData.reach 0..1: hands up to something heavy (twists/lift.js)
function walkKids(g, dt){
  const c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y), s = g.scale.x || 1;
  for (const k of g.userData.kids){
    const u = k.userData, x = k.position.x, z = k.position.z, st = u.an || (u.an = {});
    k.position.set(g.position.x + (x * c + z * n) * s, g.position.y, g.position.z + (z * c - x * n) * s); k.rotation.y = g.rotation.y;
    animateCivilian(k, st, dt, false, 0);
    if (u.reach) reachArms(k, u.reach, G.gt);
    k.position.set(x, 0, z); k.rotation.y = 0;
  }
}
// the escort's walk, each frame: a person's legs, a crawler's treads
function animVip(v, g, dt){
  if (v.guard) return;   // (on her feet every frame, walking or not: stepVipGuard)
  if (g.userData.roll){ g.userData.roll(dt); return; }
  if (g.userData.kids){ walkKids(g, dt); return; }
  updateLegs(v, g, dt, 'ground'); updateUpper(v, g, dt, null);
}
// what an escort carries on its back (escort `ward`: its colour): a glowing stone in a soft halo, turning, so the one
// you are walking reads at a glance from the squad round it
function carryWard(g, col){
  const s = 1 / (g.scale.x || 1), w = new THREE.Group();
  const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
  stone.scale.y = 1.5;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
  w.add(stone, halo); w.position.set(0, 1.75 * s, -0.38 * s); w.scale.setScalar(s);
  stone.onBeforeRender = () => { stone.rotation.y = G.gt * 1.6; halo.scale.setScalar(1 + Math.sin(G.gt * 3) * 0.12); };
  g.add(w);
}
// an escort who fights (escort `guardian`), every frame of the mission: on her walk, and after it too, holding the ground she reached
function stepVipGuard(dt, act){
  const v = M.vip;
  if (v && v.guard && v.g.visible !== false){ stepGuardian(v.guard, dt, v.face, M.guest, act); v.tag.visible = !shared.handsFull; if (v.g.userData.friendRing) v.g.userData.friendRing.visible = !shared.handsFull; }   // (nobody wears a marker in a scene)
}
function dropVip(){ if (M.vip && M.vip.guard) dropGuardian(M.vip.guard); M.vip = null; }
function placeVip(fromObjective){
  const d = heroKey(M.def.escort), { g, tag } = buildVip(d);
  // it stands where its walk picks up: the start of the first escort leg from here on, or the end of the last one before
  const objs = M.def.objectives, next = objs.slice(fromObjective).find(o => o.kind === 'escort');
  const prev = objs.slice(0, fromObjective).reverse().find(o => o.kind === 'escort');
  const at = next ? next.path[0] : prev ? prev.path[prev.path.length - 1] : (M.def.start || [0, 0]);
  g.position.set(at[0], 0, at[1]);
  const [ax, az] = next ? next.path[0] : at, [bx, bz] = next ? next.path[1] : [at[0], at[1] - 1];
  g.rotation.y = M.vip.face = Math.atan2(bx - ax, bz - az);
  tag.position.set(at[0], tagY(d), at[1]);
}
// move the escort s.d along its leg (spd m/s for dt seconds; dt 0 just places it), sliding off any cover in the way
function walkVip(s, dt, spd = 0, rdt = dt){
  const v = M.vip, g = v.g, P = s.P;
  s.d = Math.min(P.len, s.d + spd * dt);
  const d = Math.min(s.d, P.len - 1e-4);
  let k = 0; while (k < P.pts.length - 2 && d > P.cum[k+1]) k++;
  const a = P.pts[k], b = P.pts[k+1], t = (d - P.cum[k]) / (P.cum[k+1] - P.cum[k] || 1);
  const want = V3(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
  if (dt && v.def.vehicle){   // (something this heavy is eased round what's in its way, never hopped aside)
    const x = want.x, z = want.z, off = v.off ||= { x: 0, z: 0 }, k = 1 - Math.exp(-3 * dt);
    collideSolids(want, 1.25, false);
    off.x += (want.x - x - off.x) * k; off.z += (want.z - z - off.z) * k;
    want.x = x + off.x; want.z = z + off.z;
  } else if (dt) collideSolids(want, 0.6, false);
  else if (v.off){ want.x += v.off.x; want.z += v.off.z; }
  const dir = Math.atan2(b[0] - a[0], b[1] - a[1]);
  g.position.set(want.x, 0, want.z);
  if (v.guard) v.face = dir;
  else g.rotation.y += Math.atan2(Math.sin(dir - g.rotation.y), Math.cos(dir - g.rotation.y)) * Math.min(1, (rdt || 1) * 8);
  animVip(v, g, rdt);
  v.tag.position.set(g.position.x, tagY(v.def) + Math.sin(G.gt * 5) * 0.1, g.position.z);
}
function vipDown(){
  const v = M.vip;
  medalNote('escort');
  burst(V3(v.g.position.x, 1.0, v.g.position.z), 0xffa040, 26, 8, 4, 1);
  showBanner(v.def.name + ' IS DOWN', 'Back to the start of this leg.', 2.6, { kicker: 'MISSION FAILED' });
  S.uiDeny();
  M.failT = 2.8;
}

// the duel's opponent: an existing duellist, scaled up into a champion with its own bar and a sharper profile
const spawnInquisitor = (o, at = o.at, opts = {}) => makeNamed(o, M.def.id, (look) => fieldSpawn(o.foe, at[0], at[1], look), opts);   // (game/named-foe.js)

// the next post of a capture: its beacon, and the guard that holds it
function startPost(o, s){
  const c = o.posts[s.k], spot = findClearSpawn(c.at[0], c.at[1], 1.4);
  const m = makeBeacon(spot.x, spot.z, 0, RED, o.r / 0.9);
  M.markers.push(m);
  const guard = castGroup(c.guards || {}, M.i);
  for (const t in guard) for (let n = 0; n < guard[t]; n++)
    fieldSpawn(t, spot.x + (Math.random() - 0.5) * o.r * 1.4, spot.z + (Math.random() - 0.5) * o.r * 1.4);
  s.cur = { x: spot.x, z: spot.z, m, prog: 0, on: new Set() };
}

// long enough to read mid-fight; the checklist flashes with it (ui/hud.js). An objective that begins on something to watch has
// `tellAt`: so many seconds in, once it has been seen, and only for a moment
const tellObjective = (o) => showBanner(o.title, heroText(o.task) || '', o.tellAt ? 2.4 : 4.5, { kicker: 'OBJECTIVE ' + (M.i + 1) + ' / ' + M.def.objectives.length });
function hush(){ document.getElementById('banner').style.opacity = '0'; }   // (the level's own name, put up as it was built)
// a story's guest who comes in part-way (`joins`: { at: which objective, from: [x, z], line }): the prisoner you have just let out
function joining(i){
  const L = M.chapter ? M.chapter.guests : M.def.guests;   // (a side mission can have its own: data/missions-hoth.js)
  if (M.guest || !L) return;
  for (const d of L){
    if (!d.joins || d.joins.at !== i || allies.some(a => a.def.name === d.name)) continue;
    addSquadmate({ x: d.joins.from[0], z: d.joins.from[1] }, { def: d, cap: 99 });
    if (d.joins.line) comms([{ who: d.name, say: d.joins.line, from: 'here' }]);
  }
}
function beginObjective(){
  const o = forHero(M.def.objectives[M.i]);
  const owed = M.owed; M.owed = false;
  M.o = o; M.s = {};
  if (M.straight && !o.tellAt) o.tellAt = 1.4;   // (its name comes up once the entrance is over)
  if (!o.tellAt && !owed) tellObjective(o);
  say(o, { told: owed || M.told === M.i });
  if (o.doors != null) setDoorsOpen(o.doors);   // the arena's doors as this objective finds them (a retry rebuilds them shut)
  if (o.squad != null && !M.guest){   // the squad as it stands by now (someone freed on the way joined it)
    G.squadCap = Math.min(SQUAD.max, Math.max(G.squadCap || 0, o.squad));
    if (allies.length < o.squad) spawnSquad(o.squad - allies.length, o.start);
  }
  joining(M.i);
  KINDS[o.kind].begin(o, M.s);
  if (o.twist) beginTwist(o, false, twistCtx);   // its signature hook (game/twists.js)
  if (o.kind === 'duel' && !o.quarry && G.chapter >= 0) o.called = (chapterAt(G.chapter) || {}).called;   // (a story that knows who this is: data/campaign-jedi.js)
  beginHerRun(o);   // (and a blade with a string of its own: game/her-run.js)
  if (owed) allButTavi(M.o, M.s);
}
// he fell while the field was being cleared for a scene with Tavi: the objective is done already, and only that is left of it
function allButTavi(o, s){
  sweepField();
  if (o.kind !== 'hold'){ s.over = true; return; }
  s.prog = o.time; for (const k of s.kids || []){ k.d = s.len; k.m.visible = false; }   // (a hold still has its own way to end: the transport lifts)
}
// a hold that falls back as its twist presses in (the forge's heat): the zone steps to its next stand at each step of
// the clock, and the troops marching on it turn for the new spot
function fallBack(o, s){
  const tw = o.twist, f = s.prog / o.time;
  let k = 0; while (k < tw.steps.length && f >= tw.steps[k]) k++;
  k = Math.min(k, tw.zones.length - 1);
  if (k === s.stage) return;
  s.stage = k; o.at = tw.zones[k];
  s.zone.position.set(o.at[0], 0, o.at[1]);
  for (const e of enemies) if (e.goal && e.goal.pos) e.goal.pos.set(o.at[0], 0, o.at[1]);
  showBanner('FALL BACK', (tw.fallLine && heroKey(tw.fallLine)) || 'The heat is coming up. Take the next stand.', 2.2);
  eventAll('klaxon', V3(o.at[0], 6, o.at[1]), { n: 2 });
}
// what a twist needs to know of the objective each frame (host): how far along it is, the duel's foe, the objective and
// its state, the escort, and a hand on the mission's markers (one of its own: the HUD arrow finds it, a guest is sent it)
const twistCtx = { guest: false, frac: 0, foe: () => M.s && M.s.foe && !M.s.foe.dead ? M.s.foe : null,
  get o(){ return M.o; }, get s(){ return M.s; }, get vip(){ return M.vip; }, get quarry(){ return M.quarry; },
  get carry(){ return M.carry; },   // what one objective leaves for the next (a retry keeps it): { edge: true } you go into the duel ahead
  // the line a hold is getting out, walking the whole way (the host's, or the one a co-op guest draws): { kids, path, len, gap }
  get line(){ const L = M.guest ? M.gk : M.s; return L && L.kids && L.travel ? L : null; },
  // more of them, sent for whatever the objective's foes are sent for (from: an arc of the edge)
  send(group, from){ queueGroup(group, { at: from && (() => arcSpawn(from[0], from[1])), then: e => { if (e && M.s && M.s.goal) e.goal = M.s.goal; } }); },
  mark(m){ M.markers.push(m); return m; }, unmark(m){ removeMarker(m); M.markers = M.markers.filter(k => k !== m); } };
// how far along the objective is, 0..1, for its twist
function objectiveFrac(o, s){
  if (!o || !s) return 0;
  switch (o.kind){
    case 'hold': return s.prog / o.time;
    case 'escort': case 'pursuit': return s.P ? clamp(s.d / s.P.len, 0, 1) : 0;
    case 'capture': return s.cur ? (s.k + s.cur.prog / o.time) / o.posts.length : (s.k || 0) / o.posts.length;
    case 'sabotage': return s.cons ? s.cons.filter(c => c.done).length / s.cons.length : 0;
    case 'infiltrate': return infiltrateFrac(o, s);
    case 'advance': return o.groups ? clamp((s.k || 0) / o.groups.length, 0, 1) : 0;
    case 'flee': return s.phase === 'run' ? 0.5 : 0;
    case 'extract': return s.phase === 'take' ? 0 : clamp(s.t / o.time, 0, 1);
    case 'front': return frontFrac();
    case 'heavydoor': case 'relay': return underFrac(o, s);
    case 'knock': case 'stroll': return findingFrac(o, s);
    case 'reach': case 'ramps': return afterYouFrac(o);
    case 'lamp': return lampFrac();
    case 'nine': case 'counted': return quietFrac(o);
    case 'ashroad': return ashFrac(o);
    case 'cradle': return cradleFrac();
    case 'tone': case 'roll': return openDoorFrac(o);
    case 'aboard': return ferryFrac();
    case 'trial': return trialFrac();
    case 'snatch': return snatchFrac();
    case 'brothers': case 'ramp': case 'loose': case 'corps': case 'word': case 'liftdoor': return trooperFrac(o);
    case 'ride': return rideFrac(o, s);
  }
  return 0;
}
// a guest's: the host's progress, and the duel's foe among the foes it's shown
const guestCtx = { guest: true, frac: 0, get o(){ return M.o; }, s: null, get vip(){ return M.vip; }, get quarry(){ return M.quarry; }, mark(){}, unmark(){}, foe: () => {   // (whoever has a name, as the host sends it: a quarry's or the other hero's foe isn't the type written here. Else the toughest of its type)
  if (!M.o || M.o.kind !== 'duel') return null;
  let best = null;
  for (const e of enemies) if (!e.dead && e.callName && (!best || e.maxHp > best.maxHp)) best = e;
  if (!best) for (const e of enemies) if (!e.dead && e.type === M.o.foe && (!best || e.maxHp > best.maxHp)) best = e;
  return best;
} };
// meeting Tavi, as an objective ends (game/tavi-meet.js): once the field is clear, and its marks are put out for as long as that takes
const taviAsks = (o, s, dt) => { const w = taviWaits(o, s, () => s.skipped || clearing(dt)); if (w) for (const m of M.markers) m.visible = false; return w; };
// the last of the fight is finished before the mission is won or a duel begins (game/mopup.js)
function fieldClear(dt){
  return M.s.skipped || !clearsAfter(M.o, M.def.objectives[M.i + 1]) || clearing(dt);
}
function clearing(dt){
  const o = M.o, was = mopping(), n = mopUp(dt);
  if (!n) return true;
  if (!was){   // the objective's own things are put away: only the ones left are pointed at
    endTwist(); endHerRun(); clearLanes();
    for (const m of M.markers) removeMarker(m);
    M.markers = [];
    if (o.kind === 'duel') patchUp();
  }
  medalsHold(dt);   // (the par is for the mission, not for this)
  MUSIC.setCue('battle', { urgency: 0.5 });
  setObjectiveHud({ kicker: M.kick, title: o.title, as: MOPUP_WORDS.as, status: MOPUP_WORDS.left(n), frac: null });
  return false;
}
function completeObjective(){
  endMop();
  if (M.quarry) quarryMesh();   // (the run is over: it stands there and looks back)
  endTwist(); endHerRun();   // (it eases off over the breather)
  endInfiltrate();
  clearLanes();
  for (const m of M.markers) removeMarker(m);
  M.markers = [];
  MUSIC.objectiveSting();
  const front = M.o && M.o.kind === 'front';
  M.o = null;
  if (M.i + 1 >= M.def.objectives.length){ M.endT = 2.4; M.won = true; return; }
  if (M.def.objectives[M.i + 1].kind !== 'duel' && !front && M.def.objectives[M.i + 1].kind !== 'front' && M.def.objectives[M.i].kind !== 'ride') sweepField();   // (a front's own go back by themselves, and are there before it begins)
  hidePanel(); M.panelT = 0;   // the last objective's words go with it: the next one's are on their way (handOff)
  patchUp();
  M.i++;
  M.waitT = 2.6;
  { const at = frontAt(); if (at >= 0 && M.i > at) postFront(menAt(M.i)); }
  handOff(M.i);
}

/* ============================================================
   THE HAND-OFF — between one objective and the next: the done banner says what just happened, then the voice says why
   the next one matters (its line, over comms, which the panel then leaves out) and the view glances at where it is, with
   no letterbox and no loss of control. A duel has its own entrance (game/cutscene.js) and needs neither.
   Host and co-op guest alike: the host's comms line reaches the guest's strip, and each screen glances on its own.
   ============================================================ */
const HANDOFF = { lineAt: 0.7, glanceAt: 1.2 };   // seconds into the wait: after the done banner has been read
function handOff(i, guest = false){
  const raw = M.def.objectives[i];
  if (!raw || raw.kind === 'duel') return;
  const o = forHero(raw);
  M.told = i;
  if (!guest){
    const line = sayLine(o, i), who = missionVoice();
    let t = 0;
    if (line) M.fx.push(dt => { if ((t += dt) < HANDOFF.lineAt) return true; if (M.told === i && M.on) comms({ who, say: line }, { front: true }); return false; });
  }
  const at = nextSpot(o);
  if (at) glanceAt(at[0], at[1], { delay: HANDOFF.glanceAt });
}
// where an objective will be, before its markers are up: a hold's zone, the nearest console, the first post, the door to
// stack on, the escort where it stands, the quarry where it waits
function nextSpot(o){
  const p = playerPos(), near = (list) => list.reduce((b, c) => !b || Math.hypot(c[0] - p.x, c[1] - p.z) < Math.hypot(b[0] - p.x, b[1] - p.z) ? c : b, null);
  switch (o.kind){
    case 'hold': return o.twist && o.twist.zones ? o.twist.zones[0] : o.evacuees && o.evacuees.escort !== false ? o.evacuees.path[0] : o.at;   // (a hold that falls back: its first stand; an escort: where the line starts)
    case 'sabotage': return near(o.consoles.map(c => c.at));
    case 'capture': return o.posts[0] && o.posts[0].at;
    case 'breach': return o.stack;
    case 'infiltrate': return near((o.marks || []).map(m => m.at));
    case 'escort': { const g = M.vip && M.vip.g; return g ? [g.position.x, g.position.z] : o.path && o.path[0]; }
    case 'walker': return o.path && o.path[0];
    case 'advance': case 'flee': return journeySpot(o);
    case 'extract': return endingSpot(o);
    case 'front': return frontSpot();
    case 'heavydoor': case 'relay': return o.at;
    case 'knock': case 'stroll': return findingSpot(o);
    case 'lastship': return lastShipSpot();
    case 'reach': case 'ramps': return afterYouSpot(o);
    case 'nine': case 'counted': return quietSpot(o);
    case 'ashroad': case 'ashriver': case 'ashgate': return ashSpot();
    case 'clerkcount': case 'clerkdesk': return clerkSpot();
    case 'tovehunt': return toveSpot();
    case 'keeperhands': return keeperSpot();
    case 'staytrials': case 'staylamp': return staysSpot();
    case 'nightmarks': return nightsSpot();
    case 'roadfire': case 'roadlamp': case 'roadfield': return roadSpot();
    case 'chairhall': case 'chairwake': return chairSpot();
    case 'doorroad': case 'doorfire': return doorSixSpot(o);
    case 'cellnight': return endsSpot();
    case 'spearlist': case 'spearblade': case 'chainsfreed': case 'chainscounted': case 'thronefoot': case 'wallname': return crossedSpot(o);
    case 'jedhasteps': case 'jedhawindow': return jedhaSixSpot(o);
    case 'lastlamp': return lastLampSpot();
    case 'shipsroad': case 'shipsgate': case 'shipsfall': return shipsSpot();
    case 'sitwith': case 'guardhim': case 'farmdoor': case 'farmwall': return thirtiethSpot();
    case 'nightcells': case 'nightcrane': case 'nightdoor': return vaelsNightSpot();
    case 'counthide': case 'countround': case 'countcall': return countSpot();
    case 'housegate': case 'houseday': case 'housevalley': case 'houseknock': return houseSpot();
    case 'sevenbeds': case 'sevenlamp': return sevenSpot();
    case 'under': case 'daybook': case 'seven': return otherSpot();
    case 'cradle': return cradleSpot();
    case 'tone': case 'roll': return openDoorSpot(o);
    case 'aboard': return ferrySpot();
    case 'brothers': case 'ramp': case 'loose': case 'corps': case 'word': case 'liftdoor': return trooperSpot(o);
    case 'pursuit': { const q = M.quarry ? M.quarry.g.position : M.net && M.net.q ? { x: M.net.q[0], z: M.net.q[2] } : null; return q ? [q.x, q.z] : null; }
  }
  return null;
}
// A RAID alone or as two (data/raids.js `allies`): the squad steps in beside you as the boss steps down, to hold the
// line ward, take on his adds and get you up. Counted by the heroes in the fight right then (a party still loading in
// counts once it's here: the boss scales the same way, boss/finale.js)
function raidAllies(){
  const R = RAIDS[M.def.raid.id]; if (!R) return;
  const want = R.allies[Math.min(4, heroesHere()) - 1] || 0, have = allies.filter(a => !a.net && !a.dead).length;
  if (want > have){ const p = playerPos(); spawnSquad(want - have, [p.x, p.z]); }
}
function missionComplete(){
  const def = M.def;
  // the medals this win took (game/medals.js), kept on the hero's record (a story or side mission's) before the run ends
  const medals = medalsResult(); medalsEnd();
  const freshMedals = medals ? noteMedals(medals) : [];
  if (medals) noteAssignment(medals);   // (one of the three in hand, won as it was asked: data/assignments.js)
  if (def.arcade) noteArcadeWin(G.hero);   // an arcade contract counts toward the hero's tally (and saves nothing: it's a one-off)
  else if (!def.raid) try { localStorage.setItem('sw_mission_' + def.id + '_' + recordOf(), '1'); } catch(e){}
  if (def.raid) noteRaidWon(def.raid);   // a raid (data/raids.js): its count for the rare parts, its own rank XP
  else if (def.side){ noteSideWon(def.id); if (def.id === HOTH_WON) noteHoth(); }   // a side mission from the temple (data/side-quests.js): its own rank XP
  else if (!M.chapter) noteMissionWon(def.id, !!def.arcade);   // rank XP for your profile (game/profile.js; a chapter's counts at its close)
  if (!M.chapter) autosave('mission');   // a mission, contract, side mission or raid won: saved at once (a chapter's win is saved at its close: game/campaign.js)
  // a campaign chapter's card carries the first of the chapter's clear lines, under whoever says them; the rest are said
  // aloud as the chapter closes (game/story.js clearWords)
  const last = clearWords(M.chapter && M.chapter.clear && M.chapter.clear()), clearText = last.card || heroText(def.done);
  const by = last.who || missionVoice(), card = (staged) => { showPanel(by, clearText, '', M.chapter ? 'Chapter complete' : 'Mission complete', { drill: true, done: true, staged }); markVoice(document.querySelector('#tutor .tt-who'), by, voiceFrom({ who: by })); };
  if (!M.guest && hooks.missionDone) hooks.missionDone();   // co-op: the guest's mission ends with it
  if (M.chapter && def.tale){ M.o = null; M.over = true; M.chapter.done(); return; }   // (a tale's end is its own: nothing is called over it. data/the-lamp.js)
  if (M.chapter){   // a campaign chapter: no victory screen, the run carries on into the next chapter (game/campaign.js)
    // the card takes its turn on the HUD stage (ui/hud-stage.js): after a line already on the strip, up for as long as it
    // takes to read, and the calm's exchange and the upgrade screen wait for it
    stageCard(() => card(true), hidePanel, clearText);
    M.panelT = 0; M.o = null; M.over = true;   // (won for good: the list keeps its last tick while the chapter closes)
    showBanner('CHAPTER COMPLETE', M.title, 2.4);
    chapterCharge();
    if (medals && medals.keep) showMedals(medals, freshMedals, true);   // (a chapter's: a note in the corner, the card is the chapter's)
    M.chapter.done();
    return;
  }
  card(false);
  endTwist(true);   // (the sim stops on the victory screen: a twist still easing off would stay half done behind it)
  endRun(true, medals ? { ...medals, fresh: freshMedals } : null);
  setScreen('victory', 'mission won'); G.slowmo = 1; G.slowmoT = 0;
  showBanner(def.raid ? 'RAID CLEARED' : 'MISSION COMPLETE', M.title, 999);
  // a side mission's choice (data/side-quests.js `choice`, light and dark: game/alignment.js), the first time it is won:
  // each screen asks its own, before the results
  const q = def.side && SIDE_BY_ID[def.id], ask = q && sideChoiceDue(def.id, q.choice), title = M.title, who = missionVoice();
  setTimeout(() => {
    if (G.mode !== 'victory') return;
    document.exitPointerLock();
    const results = () => {
      overlay.style.display = 'flex';
      setOverlayState('victory');
      document.getElementById('ovsub').textContent = (def.raid ? 'RAID CLEARED · ' : def.arcade ? 'CHALLENGE · ' : def.side ? 'SIDE MISSION · ' : '') + title;   // (over the title, which says it is won)
    };
    if (!ask) return results();
    askChoice({ kicker: 'SIDE MISSION · A CHOICE', title: q.choice.title, lines: q.choice.lines, who, options: q.choice.options, hint: 'It is asked once.', sided: true },
      (k) => { sideChoice(def.id, q.choice, k); setTimeout(() => { if (G.mode === 'victory') results(); }, 1700); });
  }, 1600);
}

/* called every frame from the main loop while playing (dt is 0 while paused) */
export function updateMission(dt){
  if (!M.on) return;
  if (!G.mission){ readyAllies([]); clearMission(); return; }   // left the mission (main menu, another mode)
  if (M.guest){ updateMissionGuest(dt); return; }
  bannerTap.fn = hooks.mbanner;   // co-op: what this banner says, the guest's screen says too
  try { updateMissionHost(dt); } finally { bannerTap.fn = null; }
}
// who's on the field to be got out, this frame (game/civilians.js): the hold's line, and the escort (a twist adds its own)
const doorPast = () => { const at = M.def.objectives.findIndex(o => o.kind === 'heavydoor'); return at >= 0 && M.i > at; };
function listCivilians(){
  CIV.list.length = 0;
  if (M.o && M.o.kind === 'hold' && M.s && M.s.kids) for (const k of M.s.kids) CIV.list.push(k);
  if (M.vip && M.vip.g.visible !== false){
    if (M.vip.guard) M.vipCiv = M.vip.guard.civ;   // (...but for a Jedi: a bolt that reaches her meets her blade)
    else if (!M.vipCiv || M.vipCiv.m !== M.vip.g) M.vipCiv = { m: M.vip.g, r: 0.45 * (M.vip.def.scale || 1), h: 2.2 * (M.vip.def.scale || 1) };   // (room only: its own fire rules are the escort's)
    CIV.list.push(M.vipCiv);
  }
}
function updateMissionHost(dt){
  listCivilians();
  medalsTick(M.o, M.vip);
  M.fx = M.fx.filter(f => f(dt));
  if (M.pn && (M.pnT -= dt) <= 0) M.pn = null;   // (the guest only needs the punch-in while it's happening)
  updateBattleFx(dt);
  twistCtx.frac = Math.min(1, objectiveFrac(M.o, M.s));
  updateTwist(dt, twistCtx); updateHerRun(dt, twistCtx);
  stepVipGuard(dt);
  walkerComing(M.def.objectives[M.o ? M.i + 1 : M.i], M.o ? twistCtx.frac : 1, dt);
  updateJourney(dt, M.o || M.def.objectives[M.i]);
  updateEndings(dt, M.o || M.def.objectives[M.i]);
  updateFront(dt); updateHeavyDoor(dt, doorPast());
  updateFinding(dt, M.def, M.i, M.s, !!M.o, false);
  updateSnatch(dt, false);
  updateTrooperStory(dt, M.def, M.i, !!M.o, false);
  updateKnightRoad(M.def); updateLamp(dt, M.def); updateQuietShip(dt, M.def, M.i); updateOtherDoor(dt, M.def, M.i); updateAshRoad(dt, M.def, M.i); updateSeven(dt, M.def, M.i); updateWardensClerk(dt, M.def, M.i); updateTove(dt, M.def, M.i); updateQuietHouse(dt, M.def, M.i); updateKeeper(dt, M.def, M.i); updateCount(dt, M.def, M.i); updateVaelsNight(dt, M.def, M.i); updateThirtieth(dt, M.def, M.i); updateStays(dt, M.def, M.i); updateShips(dt, M.def, M.i); updateNights(dt, M.def, M.i); updateRoad(dt, M.def, M.i); updateChair(dt, M.def, M.i); updateLastLamp(dt, M.def); updateDoorSix(dt, M.def, Math.max(0, M.i)); updateCrossed(dt, M.def, M.i); updateEnds(dt, M.def); updateJedhaSix(dt, M.def, Math.max(0, M.i)); updateAfterYou(dt, M.def, M.i); updateOpenDoor(dt, M.def, M.i); updateFerry(dt, M.def, M.i);
  updateWarship(dt, M.def, M.i, M.s, !!M.o); updateKnighting(dt, M.def, M.i, false);
  updateReturns(dt, M.def, M.i, !!M.o, false);   // (a choice from an earlier chapter: game/returns.js)
  updateTrail(dt, false);   // (it goes on after the last objective: what he left there is for the quiet: game/aftermath.js)
  if (M.panelT > 0 && (M.panelT -= dt) <= 0) hidePanel();
  if (M.failT > 0){ if ((M.failT -= dt) <= 0) startMission(M.def.id, M.i, false, { chapter: M.chapter, retry: true }); return; }   // it got away: this leg again
  if (M.quarry && !(M.o && M.o.kind === 'pursuit')) faceHero(M.quarry, dt);   // between legs it stops and looks back
  if (M.won){ if ((M.endT -= dt) <= 0){ M.won = false; missionComplete(); } return; }
  if (M.waitT > 0){
    MUSIC.setCue(/^(snatch|lastship)$/.test(M.def.objectives[M.i].kind) ? 'chase' : 'regroup');
    // a chase leg starts the moment you close on the quarry: it doesn't stand there while you run up and past it
    const next = M.def.objectives[M.i], q = M.quarry && M.quarry.g.position;
    if (next && next.kind === 'pursuit' && q && Math.hypot(nearHero(q.x, q.z).pos.x - q.x, nearHero(q.x, q.z).pos.z - q.z) < 11) M.waitT = 0;
    if ((M.waitT -= dt) <= 0) beginObjective();
    return;
  }
  if (!M.o) return;
  escortFocus(dt);
  const K = KINDS[M.o.kind];
  if (M.o.tellAt && !M.s.over && (M.s.since = (M.s.since || 0) + dt) >= M.o.tellAt && M.s.since - dt < M.o.tellAt) tellObjective(M.o);
  if (M.s.over || K.update(M.o, M.s, dt)){ M.s.over = true; if (!taviAsks(M.o, M.s, dt) && journeyAfter(M.o) && endingAfter(M.o) && fieldClear(dt)) completeObjective(); }   // (something may happen first, once it's done: game/journey.js `after`)
  else { const d = K.music && K.music(M.o, M.s); MUSIC.setCue((d && d.cue) || M.o.music || K.cue || 'battle', d); }   // the score follows the objective
}
/* ESCORT FOCUS: an escort points you at the one you're walking first, not at where they're going. Until this screen's
   hero has reached them, and whenever you fall back past their leash after, the HUD arrow, the compass and the objective
   view point at them, and the destination's beam stays faint. Once you're with them the way on takes over. Each screen
   works out its own (a co-op guest is pointed at the escort by its own distance, not the host's). */
const ESC_MEET = 8, ESC_BEAM = 1, ESC_BEAM_FAINT = 0.2;   // m to count as having reached them · the beam's opacity, lit and faint
function escortDest(o){
  if (M.s && M.s.dest) return M.s.dest;   // (the host's own)
  const e = o.path && o.path[o.path.length - 1];   // a guest: the synced beacon standing at the leg's end
  return e ? M.markers.find(m => m && m.userData.beam && Math.hypot(m.position.x - e[0], m.position.z - e[1]) < 0.2) : null;
}
function escortFocus(dt){
  const o = M.o, v = M.vip;
  if (!o || o.kind !== 'escort' || !v){ M.esc = null; return; }
  if (!M.esc || M.esc.o !== o) M.esc = { o, met: false, with: false };
  const E = M.esc, pp = playerPos(), vp = v.g.position, d = Math.hypot(pp.x - vp.x, pp.z - vp.z);
  if (d < Math.min(ESC_MEET, o.leash || ESC_MEET)) E.met = true;
  E.with = E.met && d < (o.leash || ESC_MEET);
  const m = escortDest(o), mat = m && m.userData.beam.material;
  if (mat) mat.opacity += ((E.with ? ESC_BEAM : ESC_BEAM_FAINT) - mat.opacity) * (1 - Math.exp(-4 * dt));
}
// dev console / smoke test: count the current objective as done
export function skipObjective(){
  if (!M.on || !M.o) return false;
  if (M.s.tavi === 'on') clearInHand();   // (asked again while Tavi is talking: past that as well)
  if (mopping()) sweepField();
  M.s.skipped = true;
  if (M.o.kind === 'hold') M.s.prog = M.o.time;   // let the hold finish its own way (the transport lifts off)
  else if (M.o.kind === 'pursuit'){   // it reaches the end of the leg, with you on its heels
    const S = M.s;
    if (S.clash) breakAway(M.o, S);
    S.d = S.P.len; placeOnPath(S, M.quarry);
    const k = S.P.pts.length - 1, [ax, az] = S.P.pts[k - 1], [bx, bz] = S.P.pts[k], l = Math.hypot(bx - ax, bz - az) || 1, t = Math.max(0, 1 - 8 / l);
    playerPos().set(ax + (bx - ax) * t, 0, az + (bz - az) * t);
    completeObjective();
  }
  else if (M.o.kind === 'escort'){ M.s.d = M.s.P.len; walkVip(M.s, 0); completeObjective(); }   // it reaches the end of its leg
  else if (M.o.kind === 'front'){ frontSkip(); completeObjective(); }
  else if (M.o.kind === 'ride'){ skipRide(M.o, M.s); completeObjective(); }
  else if (M.o.kind === 'walker'){ walkerSkip(); completeObjective(); }   // it lies where it stood, a wreck
  else if (M.o.kind === 'lastship'){ clearInHand(); completeObjective(); }
  else if (skipTrooperStory(M.o.kind)) completeObjective();
  else if (skipLamp(M.o.kind) || skipQuietShip(M.o.kind) || skipOtherDoor(M.o.kind) || skipAshRoad(M.o.kind) || skipSeven(M.o.kind) || skipWardensClerk(M.o.kind) || skipTove(M.o.kind) || skipQuietHouse(M.o.kind) || skipKeeper(M.o.kind) || skipCount(M.o.kind) || skipVaelsNight(M.o.kind) || skipThirtieth(M.o.kind) || skipStays(M.o.kind) || skipShips(M.o.kind) || skipNights(M.o.kind) || skipRoad(M.o.kind) || skipChair(M.o.kind) || skipLastLamp(M.o.kind) || skipDoorSix(M.o.kind) || skipJedhaSix(M.o.kind) || skipCrossed(M.o.kind) || skipEnds(M.o.kind) || skipAfterYou(M.o.kind) || skipOpenDoor(M.o.kind) || skipFerry(M.o.kind)) completeObjective();
  else if (skipWarship(M.o.kind) || skipTrial(M.o.kind)) completeObjective();
  else if (M.o.kind === 'snatch'){ clearSnatch(); clearFinding(); completeObjective(); }   // (it has gone, and him with it)
  else completeObjective();
  return true;
}
// the on-screen checklist: the mission's objectives, ticked off as they fall
// where the live objective is, for the HUD's waypoint arrow (ui/hud.js); null when there's no spot to point at.
// Multi-part objectives (charges, consoles, posts) point at the nearest part still to do: a finished part's marker turns green and is skipped.
// A pursuit points at its quarry, or the spot it was last seen, not at a shortcut lane.
// a finished part: flagged by the host, or (a co-op guest only sees the synced colour) tinted green, within a channel or two since colours round-trip through linear space
const isDoneMarker = k => {
  if (k.userData.done) return true;
  const h = k.userData.ring.material.color.getHex();
  return Math.abs((h >> 16) - (GREEN >> 16)) < 4 && Math.abs(((h >> 8) & 255) - ((GREEN >> 8) & 255)) < 4 && Math.abs((h & 255) - (GREEN & 255)) < 4;
};
// every part of the live objective still to do (charges, consoles, posts), for the HUD compass (ui/compass.js): the
// nearest is objectiveTarget(), the rest show fainter
const mopOn = () => M.guest ? !!(M.net && M.net.mop) : mopping();   // (the last of them are being cleared: game/mopup.js)
export function objectiveMarks(){
  if (!M.on || !M.o || M.won || M.o.kind === 'pursuit') return [];
  if (mopOn()) return mopSpots(playerPos());
  const out = [];
  for (const k of M.markers){
    if (!k || k.visible === false || !k.userData || !k.userData.ring || isDoneMarker(k)) continue;
    out.push(k.position);
  }
  return out;
}
export function objectiveTarget(){
  if (!M.on || !M.o || M.won) return null;
  if (mopOn()) return mopSpots(playerPos())[0] || null;
  if (M.o.kind === 'pursuit'){
    const s = M.s, q = M.quarry;
    if (s && s.last && s.last.visible) return s.last.position;
    return q ? q.g.position : (M.net && M.net.q ? V3(M.net.q[0], 0, M.net.q[2]) : null);
  }
  const tt = twistTarget();   // the twist needs you somewhere first (game/twists.js)
  if (tt) return tt;
  if (M.o.kind === 'escort' && M.vip && !(M.esc && M.esc.with)) return M.vip.g.position;   // an escort: the one you walk, until you're with them
  const pp = playerPos();
  let best = null, bd = Infinity;
  for (const k of M.markers){
    if (!k || k.visible === false || !k.userData || !k.userData.ring || isDoneMarker(k)) continue;
    const d = Math.hypot(k.position.x - pp.x, k.position.z - pp.z);
    if (d < bd){ bd = d; best = k; }
  }
  return best ? best.position : null;
}
export function missionChecklist(){
  if (!M.on) return null;
  const objs = M.def.objectives.map(forHero), live = objectiveHud();
  const items = objs.map((o, k) => {
    // legs of one chase share a title: number them so the list reads as steps
    const same = objs.filter(x => x.title === o.title);
    const now = k === M.i && !M.won;
    if (now && live && live.as) return { text: live.as, done: false, now, sub: [live.status].filter(Boolean), frac: live.frac, warn: live.warn };   // (it has turned into something else on the way: game/snatch.js)
    return { text: o.title + (same.length > 1 ? ' (' + (same.indexOf(o) + 1) + '/' + same.length + ')' : ''), done: k < M.i || M.won, now,
             task: now && !!heroText(o.task), sub: now ? [heroText(o.task), live && live.status].filter(Boolean) : null, frac: now && live ? live.frac : null, warn: now && live && live.warn };
  });
  if (M.over) for (const it of items) Object.assign(it, { done: true, now: false, sub: null, frac: null, warn: false });   // (won for good: every tick stays while the chapter closes)
  return { kicker: M.kick, title: 'OBJECTIVES', items };
}
// the people on your side the mission has on the field, for walk-up lines (game/talk.js): the escort, and anyone being
// got out by a hold (one of the line speaks for them all). { key, name, kind, pos, g }
export function missionFigures(){
  if (!M.on) return [];
  const out = [];
  if (M.vip && M.vip.g.visible !== false) out.push({ key: 'vip', name: M.vip.def.name, pos: M.vip.g.position, g: M.vip.g, h: tagY(M.vip.def) });
  const ev = M.o && M.o.evacuees && M.s && M.s.kids;
  if (ev){
    const kind = evac(M.o).kind || (isMando() ? 'foundling' : 'youngling'), p = playerPos();
    let best = null, bd = Infinity;
    for (const k of ev){ if (!k.m.visible) continue; const d = Math.hypot(k.m.position.x - p.x, k.m.position.z - p.z); if (d < bd){ bd = d; best = k; } }
    if (best) out.push({ key: 'evac', name: heroKey(evac(M.o).name) || kind.toUpperCase(), kind, pos: best.m.position, g: best.m, h: 1.6 });
  }
  return out;
}
export const missionId = () => M.on && M.def ? M.def.id : null;
// dev console / tests: the running mission's state (the quarry, the current objective's state)
export const missionState = () => M;
export const missionLine = () => twistCtx.line;   // the children a hold is walking out, on this screen (game/battalion-grows.js)
// is this browser's hero standing where the objective is being held (on the ground itself, or by the people in its line)?
export function holdingHere(){
  const o = M.o; if (!M.on || M.over || !o || o.kind !== 'hold' || player.downed) return false;
  const p = playerPos(), by = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r, L = M.guest ? M.gk : M.s;
  return !!(o.at && by(o.at[0], o.at[1], o.r)) || !!(L && L.kids && L.kids.some(k => k.m.visible && by(k.m.position.x, k.m.position.z, EVAC_HIT.guard)));
}
// how far through the mission (the atmosphere's mood follows it)
export function missionProgress(){ return M.on ? M.i / Math.max(1, M.def.objectives.length - 1) : 0; }

/* ============================================================
   CO-OP — the host runs the mission; a guest is shown it (net/foes.js carries missionSnap in the host's snapshots)
   ============================================================ */
const r2 = (n) => Math.round(n * 100) / 100;
// what the guest needs to see of this mission right now: which objective, the objective line, the markers, who is running and who is being walked
export function missionSnap(){
  if (!M.on || M.guest) return null;
  const hud = objectiveHud(), q = M.quarry, v = M.vip;
  return { id: M.def.id, run: M.run, hh: G.hero, mop: mopping() ? 1 : undefined, mu: MUSIC.cueSnap(), i: M.i, b: M.o ? 1 : 0, f: M.failT > 0 ? 1 : 0,
    hw: workSnap(), hud: hud ? [hud.status || '', hud.frac == null ? -1 : r2(hud.frac), hud.warn ? 1 : 0, hud.as || undefined] : null,
    mk: M.markers.map(m => [m.userData.con ? 1 : 0, r2(m.position.x), r2(m.position.z), r2(m.userData.r || 1), m.userData.ring.material.color.getHex(),
                            m.userData.beam.visible ? 1 : 0, m.visible ? 1 : 0, r2(m.userData.yaw || 0), r2(m.position.y)]),
    q: q && !q.hidden ? [r2(q.g.position.x), r2(q.g.position.y), r2(q.g.position.z), r2(q.g.rotation.y), q.tag.visible ? 1 : 0, q.e ? q.e.nid : 0, q.e && q.e.legMode === 'air' ? 1 : 0] : null,
    v: v ? [r2(v.g.position.x), r2(v.g.position.z), r2(v.guard ? v.face : v.g.rotation.y), v.guard ? guardianWire(v.guard) : undefined] : null, ev: evacSnap(), ln: lanesSnap(), hd: doorSnap(), md: medalsMissed(), dr: doorsOpen(), rd: rideSnap(), pn: M.pn || undefined, tw: twistSnap(), hr: herRunSnap(), inf: infiltrateSnap(), wk: walkerSnap(), jy: journeySnap(), en: endingSnap(), fr: frontSnap(), fd: findingSnap(), sn: snatchSnap(), tr: trailSnap(),
    sw: M.o && M.o.kind === 'duel' && M.s && M.s.scar && M.s.foe && !M.s.foe.dead ? [M.s.foe.nid, M.s.scar.fx, M.s.scar.n] : undefined };   // a wounded duel foe: the guest wears and trails it too
}
// the hold's line as the guest draws it: per evacuee, how far along, pushed aside how far, and down which way (99: up)
function evacSnap(){
  const s = M.s;
  if (!M.o || M.o.kind !== 'hold' || !s || !s.kids) return undefined;
  const out = [];
  for (const k of s.kids) out.push(r2(k.d), r2(k.ox), r2(k.oz), k.down > 0.4 ? r2(k.fy) : 99, (k.step || 0) > 0 ? 1 : 0);
  return out;
}
// guest: the line the host is getting out, drawn from its snapshot (built when it first arrives, gone when it stops)
function guestEvacuees(ms, dt){
  const w = ms && ms.ev, o = M.o;
  if (M.gk && (!w || M.gk.o !== o)){ for (const k of M.gk.kids) scene.remove(k.m); const gone = new Set(M.gk.kids.map(k => k.m)); M.props = M.props.filter(p => !gone.has(p)); M.gk = null; }
  if (!w || !o || !o.evacuees) return;
  const ev = evac(o);
  if (!M.gk){ M.gk = { o }; beginEvacuees(ev, M.gk); for (let i = 0; i < M.gk.kids.length; i++) if (i * 5 < w.length) M.gk.kids[i].d = w[i * 5]; }
  const g = M.gk, kk = 1 - Math.exp(-12 * dt);
  g.kids.forEach((k, i) => {
    const j = i * 5;
    if (j + 4 >= w.length) return;
    k.d += (w[j] - k.d) * kk; k.ox += (w[j+1] - k.ox) * kk; k.oz += (w[j+2] - k.oz) * kk;
    k.down = w[j+3] < 90 ? 1 : 0; if (k.down) k.fy = w[j+3];
    k.step = w[j+4] ? dt : 0;
  });
  poseEvacuees(ev, g, dt, ms.hud && ms.hud[2] ? 0 : 1);
}
// guest: follow the host's mission
export function coopMissionSync(ms){
  if (!M.on || !M.guest || !ms || M.def.id !== ms.id) return;
  if (ms.run !== M.run){   // the host started the mission (or this leg of it) over
    for (const m of M.markers) removeMarker(m);
    M.markers = [];
    for (const p of M.props) scene.remove(p);
    M.props = []; M.quarry = null; dropVip(); M.gk = null; M.begun = -1; M.i = -1; M.run = ms.run; M.told = -1;
    clearLanes();
    endTwist(true);
    endInfiltrate();
    clearWalker();
    clearFront(); clearEndings(); clearSnatch(); clearFinding(); clearTrail(); clearTrooperStory(); clearReturns(); clearAfterYou(); clearOpenDoor(); clearFerry(); clearWarship(); clearKnighting(); clearLamp(); clearQuietShip(); clearOtherDoor(); clearAshRoad(); clearSeven(); clearWardensClerk(); clearTove(); clearQuietHouse(); clearKeeper(); clearCount(); clearVaelsNight(); clearThirtieth(); clearStays(); clearShips(); clearNights(); clearRoad(); clearChair(); clearLastLamp(); clearDoorSix(); clearJedhaSix(); clearCrossed(); clearEnds(); clearRide(); clearJourney(); journeyPlace();   // (a journey's places are far apart: this hero goes back to where the leg starts too)
  }
  if (ms.i !== M.i){
    const handed = M.i >= 0 && ms.i === M.i + 1;
    if (M.i >= 0){ MUSIC.objectiveSting(); patchUp(); endTwist(); endHerRun(); endInfiltrate(); }   // the last objective is done: this hero's own breather too
    M.i = ms.i;
    if (handed && !ms.b) handOff(ms.i, true);   // the host's hand-off: its line comes over comms, the glance is this screen's own
  }
  if (ms.b && M.begun !== ms.i){
    M.begun = ms.i;
    M.o = forHero(M.def.objectives[ms.i]);
    say(M.o, { told: M.told === ms.i });
    if (M.o.twist) beginTwist(M.o, true, guestCtx);   // the host's twist, on this screen too
    beginHerRun(M.o, true);
    if (M.o.kind === 'infiltrate') infiltrateGuestBegin(M.o);   // its cones and cameras, drawn here from the host's (game/infiltrate.js)
  }
  M.net = ms;
  MUSIC.cueSync(ms.mu);   // the score follows the host's objective here too
  medalsHostMissed(ms.md);   // what the mission itself has missed, as the host saw it (game/medals.js)
  if (ms.tw) twistSync(ms.tw); herRunSync(ms.hr);
  { const wo = ms.wk && M.def.objectives[ms.wk.i]; walkerSync(wo && forHero(wo), ms.wk); }   // the host's walker (game/walker.js)
  journeySync(ms.jy, M.def.objectives[ms.i]);   // the floor going, the Ledger taken (game/journey.js)
  rideSync(ms.rd);   // the road, who is on it and the skiff (game/ride.js)
  endingSync(ms.en, M.def.objectives[ms.i]);   // the ship that comes for you, the prize, the gunships (game/endings.js)
  { const at = frontAt(); if (at >= 0) frontSync(ms.fr, M.def.objectives[at].map, swarmed()); }   // where the line is, and who of theirs is on it (game/front.js)
  findingSync(ms.fd);   // the knocking, the locker's door, Rook (game/finding.js)
  snatchSync(ms.sn);   // the droid that has him, its ship, the line (game/snatch.js)
  trailSync(ms.tr);   // what he left there (game/trail.js)
  doorSync(ms.hd);   // how high the door under the ice hangs (game/heavy-door.js)
  lanesSync(ms.ln);   // the host's approach lanes, lit as its waves are called in
  if (ms.pn && ms.pn[0] !== M.pnSeen){ M.pnSeen = ms.pn[0]; punchIn({ x: ms.pn[1], y: 0, z: ms.pn[2] }, ms.pn[3]); }   // the host's foe hit its rage: this lens punches in too
  if (ms.dr != null) setDoorsOpen(ms.dr);   // the doors the host has breached
  while (M.markers.length > ms.mk.length) removeMarker(M.markers.pop());
  ms.mk.forEach((r, k) => {
    let m = M.markers[k];
    if (m && !!m.userData.con !== !!r[0]){ removeMarker(m); m = null; }
    if (!m) m = M.markers[k] = r[0] ? makeConsole(r[1], r[2], r[7], r[4], r[8] || 0) : makeBeacon(r[1], r[2], r[8] || 0, r[4], r[3] / 0.9);
    m.position.set(r[1], r[8] || 0, r[2]);
    setMarkerColor(m, r[4]);
    m.userData.beam.visible = !!r[5]; m.visible = !!r[6];
  });
  const nid = ms.q ? ms.q[5] || 0 : 0;   // (running, it is one of the host's foes, drawn with the others: only its mark is ours)
  if (M.quarry && (M.quarry.nid || 0) !== nid) dropQuarry();
  if (ms.q && !M.quarry && M.def.quarry){
    const e = nid && puppetOf(nid), def = heroKey(M.def.quarry, ms.hh);
    if (e) M.quarry = { g: e.group, tag: quarryTag(), def, e, nid }; else if (!nid) M.quarry = makeQuarry(def);
  }
  else if (!ms.q && M.quarry) dropQuarry();
  if (ms.v && !M.vip && M.def.escort) buildVip(heroKey(M.def.escort, ms.hh));   // (the host's own: a trooper's is the Mando's where he has none)
  const hud = ms.hud;
  if (M.o && hud) setObjectiveHud({ kicker: M.kick, title: M.o.title, frac: hud[1] < 0 ? null : hud[1], status: hud[0], warn: !!hud[2], as: hud[3] });
}
function updateMissionGuest(dt){
  M.fx = M.fx.filter(f => f(dt));
  medalsTick(M.o, null);
  updateBattleFx(dt);
  if (M.panelT > 0 && (M.panelT -= dt) <= 0) hidePanel();
  const ms = M.net;
  guestCtx.frac = ms && ms.hud && ms.hud[1] >= 0 ? ms.hud[1] : guestCtx.frac;
  updateTwist(dt, guestCtx); updateHerRun(dt, guestCtx);
  walkerComing(M.def.objectives[M.i + 1], guestCtx.frac, dt);
  updateJourney(dt, M.def.objectives[Math.max(0, M.i)], true, M.def);
  updateEndings(dt, M.def.objectives[Math.max(0, M.i)], true);
  updateFront(dt); updateHeavyDoor(dt, doorPast());
  updateFinding(dt, M.def, Math.max(0, M.i), null, false, true);
  updateSnatch(dt, true);
  updateTrooperStory(dt, M.def, Math.max(0, M.i), !!M.o, true);
  updateAfterYou(dt, M.def, Math.max(0, M.i)); updateOpenDoor(dt, M.def, Math.max(0, M.i)); updateFerry(dt, M.def, Math.max(0, M.i));
  { const i = Math.max(0, M.i); updateKnightRoad(M.def); updateStays(dt, M.def, i); updateShips(dt, M.def, i); updateNights(dt, M.def, i); updateRoad(dt, M.def, i); updateChair(dt, M.def, i); updateLastLamp(dt, M.def); updateDoorSix(dt, M.def, i); updateCrossed(dt, M.def, i); updateEnds(dt, M.def); updateJedhaSix(dt, M.def, i); }   // (Crossed Out from chapter 12, and the Knight's road: game/chapter-wire.js)
  updateWarship(dt, M.def, Math.max(0, M.i), null, !!M.o); updateKnighting(dt, M.def, Math.max(0, M.i), true);
  updateReturns(dt, M.def, Math.max(0, M.i), !!M.o, true);
  updateTrail(dt, true);
  guestEvacuees(ms, dt);
  if (M.o && M.o.kind === 'infiltrate') infiltrateGuestFrame(ms && ms.inf, dt);
  updateWalkerGuest(dt);
  workGuest(ms && ms.hw);   // what the host's objective offers a hero's hands (game/handwork.js)
  updateLanes(dt, G.gt);
  escortFocus(dt);
  if (!ms) return;
  for (const m of M.markers) if (m.visible) pulseMarker(m, dt, G.gt);
  const k = 1 - Math.exp(-14 * dt), ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  if (M.quarry && M.quarry.e && ms.q){
    const q = M.quarry, e = puppetOf(q.nid);
    if (!e || e !== q.e) dropQuarry();
    else { q.tag.visible = !!ms.q[4]; e.veil = !ms.q[4]; e.deck = q.deck; e.legMode = ms.q[6] ? 'air' : null; tagOver(q); }
  } else if (M.quarry && ms.q){
    const q = M.quarry, g = q.g, w = ms.q;
    g.position.x += (w[0] - g.position.x) * k; g.position.y += (w[1] - g.position.y) * k; g.position.z += (w[2] - g.position.z) * k;
    g.rotation.y += ang(g.rotation.y, w[3]) * k; g.rotation.x = 0;
    q.tag.visible = !!w[4]; q.tag.position.set(g.position.x, g.position.y + 2.7 * g.scale.x + Math.sin(G.gt * 5) * 0.12, g.position.z);
    updateLegs(q, g, dt, q.air ? 'air' : 'ground'); updateUpper(q, g, dt, nearHero(g.position.x, g.position.z).pos);
  }
  if (ms.sw){   // the host's duel foe still carries its wounds: the same marks and trail on this screen's puppet of it
    const e = puppetOf(ms.sw[0]);
    if (e && !e.dead){
      const sc = { fx: ms.sw[1], n: ms.sw[2] };
      if (!e.scarWorn){ e.scarWorn = true; wearScars(e.group, sc); }
      M.gBleed = M.gBleed && M.gBleed.e === e ? M.gBleed : { e, scar: sc };
      bleed(M.gBleed, e, dt);
    }
  }
  if (M.vip && ms.v){
    const v = M.vip, g = v.g, w = ms.v;
    g.position.x += (w[0] - g.position.x) * k; g.position.z += (w[1] - g.position.z) * k; if (v.guard) v.face = w[2]; else g.rotation.y += ang(g.rotation.y, w[2]) * k;
    v.tag.position.set(g.position.x, tagY(v.def) + Math.sin(G.gt * 5) * 0.1, g.position.z);
    animVip(v, g, dt);
    stepVipGuard(dt, w[3]);
  }
}
// the host finished the mission: this browser's ends too
export function coopMissionDone(){ if (M.on && M.guest && G.mode === 'play') missionComplete(); }
