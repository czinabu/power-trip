// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Main menu: hero, mode and difficulty pickers (the mission list has its own page: ui/missions-ui.js), pause, restart, return to menu and fullscreen.

import { resetChoices } from './choice-row.js';
import { resetBinds } from '../engine/rebind.js';
import { heroName, refreshWorn } from '../game/wardrobe.js';
import { setScreen } from '../game/run-state.js';
import { renderer } from '../engine/renderer.js';
import { cycleQuality, resetQuality, FRAME_CAPS, frameCapNow, setFrameCap, autoResNow, setAutoRes, fpsCounterNow, setFpsCounter } from '../engine/quality.js';
import { audioInit, setMasterVol, setMusicVol, setSfxVol, S } from '../audio/sfx.js';
import { AE } from '../audio/engine.js';
import { shared, G, player, isGunner, isTrooper, sixRun, asSix, recordOf } from '../state.js';
import { applySaberGrip } from '../player/model/weapons.js';
import { pickWho } from '../player/hero.js';
import { setStrafeMode } from '../player/strafe.js';
import { setAutoStrafe } from '../player/duel-strafe.js';
import { CAMERA_STYLES, DEFAULT_CAMERA_STYLE, CAM_SWAY } from '../data/camera-style.js';
import { viewJumps } from '../engine/view-log.js';
import { crashReport } from './crash-report.js';
import './settings-tabs.js';   // Settings a tab at a time, each one explained beside the list
import './binds-ui.js';   // ...and KEYS AND BUTTONS
import './story-log-ui.js';   // STORY LOG on the pause screen
import { startLevel, retryLevel, retryIsBoss, startCoopCampaign } from '../game/flow.js';
import { coopRun } from '../net/run.js';
import { startEndless } from '../game/survival.js';
import { startTutorial, retryTutorial, skipStep, setTrainingExit, setStoryReturn, trainingDone, openLessonBoard, trainOnForm, trainOnLesson } from '../game/tutorial.js';
import { setTrainHook } from '../game/meditation.js';
import { startMission, startCoopMission, retryMission, retryPhase, missionTitle } from '../game/mission.js';
import { isArcadeId, randomArcadeId } from '../data/arcade.js';
import { isRaidId, parseRaidId, raidIdFor, today } from '../data/raids.js';
import { isSideId } from '../data/side-quests.js';
import { isRemixId, parseRemixId, weeklyRemixId } from '../data/remixes.js';
import { startSandbox, sandboxUnlocked, setRoomDoor } from '../game/sandbox.js';
import { battleArmed, leaveSetup } from '../game/battlesim.js';
import { SF } from '../game/sandbox-front.js';
import { sandboxFull, sandboxProgress } from '../game/sandbox-unlocks.js';
import { closeSandboxPanel } from './sandbox-ui.js';
import { missionOpen, setMission, refreshMissionMark, refreshTile, openMissionPage, closeMissionPage } from './missions-ui.js';
export { setMission };   // (ui/saves-ui.js picks a loaded save's mission through the menu)
import { closeProgress } from './store-ui.js';
import { DIFFS } from '../data/difficulty.js';
import { renderControls, toggleControlsDetail, setControlsDevice } from './controls.js';
import { homeChapter } from './home-view.js';
import { svgIcon } from './icons.js';
import { enterFullscreenIfWanted, escapeIsOurs } from './fullscreen.js';
import { CFG } from '../data/config.js';
import { LEVELS } from '../data/levels.js';
import { buildArena } from '../world/arena.js';
import { findClearSpawn } from '../world/collision.js';
import { playerPos, heldGrip } from '../player/helpers.js';
import { resumeRun, captureRun } from '../game/saves.js';
import { canResume, resumeLabel, resumeProgress, followHero, furthestRun, nextId, gateRun, gateNext, sixSaved, sixOver, sixHostable } from '../game/saved-runs.js';   // (its own file: the menu draws before saves.js is in)
import { startGate, gateOpen, gateBeaten } from '../game/gate.js';
import { storyHero, chapterOrder } from '../data/campaign.js';
import { startSix, playSix } from '../game/six-run.js';
import { autosave, saveLeaving } from '../game/autosave.js';
import { startCampaign, joinCampaign, hostStory, closeCard, chapterLabel, restartChapter } from '../game/campaign.js';
import { pad } from '../engine/gamepad.js';
import { openPrefight } from './forms-ui.js';
import { startZone } from '../game/zone.js';
import { ZONE_PREFIX } from '../data/zones.js';
import { loadInto, dipInto, loadingNow } from './loading.js';
import { openArmoryPrefight } from './armory-ui.js';
import { GUARD_RINGS } from '../data/guard-rings.js';
import { SABER_ASSIST } from '../data/saber-assist.js';
import { startHub, setPartyHooks, setAnnexDoor, curHub, hubIdFor, keepHubSpot, forgetHubSpot } from '../game/hub.js';
import { HUBS } from '../data/hub.js';
import { SHIP_WING, shipOf } from '../data/hero-ships.js';
import { net } from '../net/session.js';
import { runLabel } from '../game/hub.js';
import { BY_SHIP, landing } from '../game/go-home.js';
import { flyIn } from '../game/ship-trips.js';
import { nextMission, winPays } from '../game/next-up.js';
import { missionById } from '../data/arcade.js';
import { showBanner } from './banners.js';
import { ngNextTier, track } from '../game/profile.js';
import { tierName } from '../data/ngplus.js';
import { openPhoto, canPhoto } from './photo-mode.js';
// the temple's station panel (ui/hub-ui.js registers its closer: it imports this file, so this one can't import it)
let closeHubPanel = () => {};
export function setHubPanelCloser(fn){ closeHubPanel = fn; }

/* ============================================================
   INPUT
   ============================================================ */
export const overlay = document.getElementById('overlay');

/* OVERLAY STATE — one screen, four faces: 'menu' (first run), 'pause', 'dead', 'victory'. Each sets the headline,
   the primary button's label and which blocks show (hero/mode setup only where picking makes sense). */
let _ovState = 'menu';
let _deadAt = 0;   // when the fallen screen came up (its R to retry waits a moment)
// (declared up here: setOverlayState runs while this file is still loading, and reads them: BY ITSELF below)
const HOME_IN = 20, JOIN_IN = 4;   // s: a hub run's results before the way home is taken by itself (time to read what it paid) · a party guest's before they follow the host on
let _count = null, _stay = false;   // the main button's countdown { left, timer }, and whether the player has asked for the screen to stay
export const isMenuState = () => _ovState === 'menu';
/* THE RESULTS SCREEN'S CHANGE PANEL — the victory screen leads with the results and the next run's actions; the mode,
   hero and difficulty pickers fold away behind one line (NEXT: CHALLENGE · ONE ON ONE · JEDI · KNIGHT   CHANGE) and open
   as the home screen's own modes and ready step. _endPick is what was just played, so PLAY AGAIN stays PLAY AGAIN until the
   pick really changes (then the button names what it begins). */
let _endPick = null;
const pickKey = () => G.modeSel + '|' + (G.modeSel === 'mission' ? G.missionId : '');
const pickChanged = () => _endPick !== null && pickKey() !== _endPick;
// the player is choosing for themselves (CHANGE is open, or has changed something): the main button begins that pick
const choosing = () => pickChanged() || overlay.classList.contains('vpicking');
export const isPickingState = () => _ovState === 'menu' || (_ovState === 'victory' && overlay.classList.contains('vpicking'));
// the menu and the results screen both follow a new pick: the headline / button and the NEXT line
export function refreshPicks(){ if (_ovState === 'menu' || _ovState === 'victory') setOverlayState(_ovState); }
function setPicking(on){
  overlay.classList.toggle('vpicking', on); placeHeroes();
  document.getElementById('vchange').textContent = on ? 'DONE' : 'CHANGE';
  if (on){ closeMissionPage(); showMenuStep('mode'); document.getElementById('nextrun').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  else { closeMissionPage(); overlay.scrollTop = 0; }
  refreshPicks();
}
// the three hero cards stand in the dock under the hero, on every home tab; the CHANGE panel has no stand, so there they
// sit in its own ready step
function placeHeroes(){
  const cards = document.getElementById('heroselect'), to = document.getElementById(overlay.classList.contains('vpicking') ? 'heroslot' : 'herodock');
  if (cards.parentElement !== to) to.appendChild(cards);
}
export const DIFF_NAME = { padawan: 'GENTLE', knight: 'STANDARD', master: 'BRUTAL' };
const missionLine = (id) => (isArcadeId(id) ? 'CHALLENGE · ' : isRemixId(id) ? 'REMIX · ' : isSideId(id) ? 'SIDE MISSION · ' : isRaidId(id) ? 'RAID · ' : 'MISSION · ') + missionTitle(id);
// the results screen's NEXT line: what the main button (or NEXT MISSION beside the way home) begins, and what a win of it pays
function refreshNextRun(){
  const el = document.getElementById('nrWhat'); if (!el || _ovState !== 'victory') return;
  const who = heroName(G.hero).replace(/ /g, '\u00a0'), own = [who, DIFF_NAME[G.diff] || 'STANDARD'], n = choosing() ? null : nextUp();
  let id = G.modeSel === 'mission' ? G.missionId : null, words;
  if (hosted()){ el.textContent = joinable() ? 'THE HOST IS ON ' + runLabel() : 'THE HOST PICKS THE NEXT RUN'; return; }
  if (n){
    id = n.id;
    words = n.m === 'mission' ? [missionLine(id), ...own] : n.m === 'ng' ? [tierName(n.tier), 'THE CAMPAIGN AGAIN, HARDER', who]
      : n.m === 'gate' ? [STEP_NAME.gate, ...own] : ['CAMPAIGN', n.run ? resumeProgressOf(n.run) : 'THE STORY, FROM THE START', ...own];
  } else if (!choosing() && id && isArcadeId(id)) words = ['CHALLENGE · A NEW RANDOM ONE', ...own];
  else words = [id ? missionLine(id) : STEP_NAME[G.modeSel] || 'CAMPAIGN', ...own];
  el.textContent = words.join('\u00a0· ');   // (a line breaks after a dot, never before one or inside the hero's name)
  if (!id || !missionOpen(id)) return;
  const pay = document.createElement('b');
  pay.className = 'nr-pay'; pay.textContent = '+' + winPays(id).xp + ' ' + track().unit;
  el.append(' ', pay);
}
// the title screen's BEGIN label for the picked mode (its second step and the Missions page)
// the hub's name wherever the menus say it: the mode tile, the way back from a run, the co-op join button
function hubWords(){
  const next = nextHub(), back = G.fromHub && G.hubId ? HUBS[G.hubId] || next : next;
  const tile = document.getElementById('mode-temple');
  tile.querySelector('.mt').textContent = next.name; tile.querySelector('.md').textContent = next.tile;
  // a run launched from the hero's ship goes back aboard it (its name on the button), with the hub itself a button beside
  const aboard = G.fromHub && G.hubWing === SHIP_WING;
  document.getElementById('templeBtn').textContent = 'RETURN TO ' + (aboard ? shipOf(G.hubId).name : back.home);
  document.getElementById('templeHomeBtn').textContent = 'STRAIGHT TO ' + back.home;
  document.getElementById('stepTemple').textContent = '‹ ' + back.home.replace(/^THE /, '');
  document.getElementById('coopjointemple').textContent = 'JOIN THEM IN ' + next.home;
  if (_step === 'hero' && G.modeSel === 'temple') document.getElementById('stepMode').textContent = next.name;
}
// the hub the temple tile goes into: the picked hero's (or, for a co-op guest, the host's: game/hub.js hubIdFor)
const nextHub = () => HUBS[hubIdFor()];
const beginLabel = () => G.modeSel === 'temple' ? 'ENTER ' + nextHub().home : G.modeSel === 'endless' ? 'BEGIN SURVIVAL' : G.modeSel === 'training' ? 'BEGIN TRAINING' : G.modeSel === 'mission' ? 'BEGIN MISSION' : G.modeSel === 'sandbox' ? 'ENTER THE SANDBOX' : G.modeSel === 'six' ? (sixSaved() && !sixOver() ? 'CONTINUE CROSSED OUT' : 'BEGIN CROSSED OUT') : G.modeSel === 'campaign' && G.ngNext > 0 ? 'BEGIN ' + tierName(G.ngNext) : G.modeSel === 'campaign' && canResume() ? 'CONTINUE CAMPAIGN' : G.modeSel === 'gate' ? (gateRun() ? 'CONTINUE ACT IV' : 'BEGIN ACT IV') : 'BEGIN CAMPAIGN';
/* WHAT COMES NEXT — after a win the main button goes on instead of round again: the next mission this hero hasn't won
   (game/next-up.js), or the story once they all are; after a campaign, Act IV, then the next NEW GAME+ tier. With nothing
   new to go on to it is PLAY AGAIN, and a won challenge deals another (beginPlay). A run from the hub keeps the way home
   there, with this beside it (#nextBtn). It is worked out as the screen draws and only picked as the button is pressed
   (takeNext), so CHANGE still opens on what was just played. The forms and the kit picked for the last run carry on, as
   PLAY AGAIN's do */
const again = () => G.mission && G.chapter < 0 && isArcadeId(G.missionId) ? 'NEXT RANDOM MISSION' : 'PLAY AGAIN';
function nextUp(){
  if (G.mode !== 'victory' || hosted()) return null;
  if (asSix() && !G.mission) return null;
  const story = () => ({ m: 'campaign', run: furthestRun(G.hero) }), ng = asSix() ? 0 : ngNextTier(G.hero);
  if (G.chapter >= 0){
    if (storyHero() !== 'gate' && gateOpen() && localStorage.getItem('sw_camp_gate_' + G.hero) !== '1') return { m: 'gate' };
    return ng ? { m: 'ng', tier: ng } : story();
  }
  if (!G.mission || isArcadeId(G.missionId) || isRaidId(G.missionId)) return null;   // (a raid is once a day: PLAY AGAIN)
  const id = nextMission(G.missionId, missionOpen, G.hero);
  if (id) return { m: 'mission', id };
  const to = story();
  return to.run || !ng ? to : null;
}
const nextWord = (n) => !n ? again() : n.m === 'mission' ? 'NEXT MISSION' : n.m === 'ng' ? 'BEGIN ' + tierName(n.tier) : n.m === 'gate' ? (gateRun() ? 'CONTINUE ACT IV' : 'BEGIN ACT IV') : n.run ? 'CONTINUE CAMPAIGN' : 'BEGIN CAMPAIGN';
function takeNext(){
  const n = nextUp(); if (!n) return;
  if (n.m === 'mission') setMission(n.id);
  else { G.missionKit = null; G.ngNext = null; }
  if (n.m === 'ng'){ G.resumeRun = null; G.ngNext = n.tier; }
  if (n.m === 'campaign') G.resumeRun = n.run;
  setModeSel(n.m === 'ng' ? 'campaign' : n.m);
}
/* A CO-OP GUEST'S NEXT RUN is the host's: their main button goes after the host into the run under way, or says it is waiting
   for one (a guest who has lost the room is on their own again, with a next mission of their own) */
const hosted = () => !!(G.stats && G.stats.guest) && net.role === 'guest' && net.status === 'connected';
const joinable = () => coopRun.on && !G.coopGuest;
/* THE HOME SCREEN'S PLAY TAB — 'mode' (CONTINUE, the hub and every mode in the open) and then 'hero', the ready step: the
   difficulty, the saves and BEGIN for the mode picked. The hero is picked in the dock under the stand at any time.
   MISSIONS and CHALLENGES open their own page straight from the modes. (The tabs: ui/menubar.js) */
let _step = 'mode';
export const menuStep = () => _step;
const STEP_NAME = { campaign: 'CAMPAIGN', gate: 'ACT IV · THE SITH GATE', six: 'CROSSED OUT', endless: 'SURVIVAL', training: 'TRAINING', sandbox: 'SANDBOX', mission: 'MISSION', temple: 'THE HIDDEN TEMPLE', zone: 'OPEN ZONE' };
export function showMenuStep(step){
  _step = step === 'hero' ? 'hero' : 'mode';
  setMenuTab('play');
  overlay.classList.toggle('step-mode', _step === 'mode');
  overlay.classList.toggle('step-hero', _step === 'hero');
  document.getElementById('stepMode').textContent = STEP_NAME[G.modeSel] || 'CAMPAIGN';
  if (_ovState === 'menu'){ setOverlayState('menu'); overlay.scrollTop = 0; }   // the headline and BEGIN follow the step
  else refreshPicks();   // (the results screen's CHANGE panel stays where it is)
}
/* THE HOME TABS — PLAY (above), HERO (the hero's look, bench, mastery, profile, codex) and SYSTEM (settings, controls, save
   files, roadmap, fullscreen, exit). ONLINE is the co-op panel. Each tab shows its own part of the one column (styles/heroes/home.css) */
export const MENU_TABS = ['play', 'hero', 'system'];
let _tab = 'play';
export const menuTab = () => _tab;
export function setMenuTab(t){
  _tab = MENU_TABS.includes(t) ? t : 'play';
  for (const k of MENU_TABS) overlay.classList.toggle('tab-' + k, _tab === k);
}
// CHALLENGES and MISSIONS are both G.modeSel 'mission': which of the two tiles is the picked one
function refreshTiles(){
  const arc = G.modeSel === 'mission' && isArcadeId(G.missionId);
  document.getElementById('mode-arcade').classList.toggle('sel', arc);
  document.getElementById('mode-mission').classList.toggle('sel', G.modeSel === 'mission' && !arc);
}
/* the pages' buttons (the tiles on the HERO and SYSTEM tabs) wear an icon beside their name on the home screen
   (styles/heroes/home.css); the pause screen keeps just the words */
const BTN_ICON = { cztoggle: 'helm', formsBtn: 'sabers', settoggle: 'gear', ctltoggle: 'pad', cxtoggle: 'book', logBtn: 'list', pfBtn: 'user', wbBtn: 'wrench', filesBtn: 'list', rmtoggle: 'map', updBtn: 'update', exitBtn: 'door', photoBtn: 'camera' };
function setBtnLabel(el, text){ const l = el.querySelector('.bl'); if (l) l.textContent = text; else el.textContent = text; }
for (const id in BTN_ICON){
  const el = document.getElementById(id); if (!el) continue;
  const l = document.createElement('span'); l.className = 'bl';
  for (const n of [...el.childNodes]) if (n.nodeType === 3){ l.textContent += n.textContent; n.remove(); }
  el.insertAdjacentHTML('afterbegin', svgIcon(BTN_ICON[id], 'bi'));
  el.querySelector('.bi').after(l);
  el.classList.add('icbtn');
}
export function setOverlayState(state){
  if (state === 'victory' && _endPick === null){ _endPick = pickKey(); _stay = false; }   // a fresh results screen: what was just played
  if (state !== 'victory'){ _endPick = null; overlay.classList.remove('vpicking'); stopCount(); }
  _ovState = state;
  placeHeroes(); hubWords(); refreshTiles(); refreshContinue(state);
  overlay.classList.remove('st-menu', 'st-pause', 'st-dead', 'st-victory', 'confirming', 'newconfirming', 'exitconfirming', 'hosted');
  overlay.classList.add('st-' + state);
  document.body.classList.toggle('in-menu', state === 'menu');
  document.getElementById('banner').style.opacity = '0';   // the overlay carries the message; don't let a banner ghost through it
  overlay.classList.remove('asktrain');
  if (state === 'menu') refreshWorn();   // back on the menu: dressed in whatever the campaign has unlocked since (ui/customizer.js)
  if (state !== 'pause') document.getElementById('ovctx').textContent = '';
  document.getElementById('restartBtn').style.display = state === 'menu' || G.hub ? 'none' : 'inline-flex';
  document.getElementById('templeBtn').style.display = state !== 'menu' && !G.hub && (G.fromHub || (state !== 'victory' && ownChapter())) ? 'inline-flex' : 'none';   // a run started from the temple goes back to it, and so does any chapter of a story
  document.getElementById('templeHomeBtn').style.display = state !== 'menu' && G.fromHub && !G.hub && G.hubWing === SHIP_WING ? 'inline-flex' : 'none';   // (from the ship: or skip it, down the ramp into the hub)
  document.getElementById('stepTemple').style.display = state === 'menu' && G.fromHub ? '' : 'none';
  document.getElementById('restartBtn').textContent = G.chapter >= 0 && state !== 'victory' ? '↻ RESTART CHAPTER' : state === 'pause' ? '↻ RESTART' : G.training ? '↻ RESTART TRAINING' : state === 'victory' ? '↻ PLAY IT AGAIN' : G.mission && G.chapter < 0 ? '↻ RESTART MISSION' : '↻ RESTART RUN';
  document.getElementById('logBtn').style.display = state === 'pause' ? 'inline-flex' : 'none';
  document.getElementById('skipBtn').style.display = state === 'pause' && G.training ? 'inline-flex' : 'none';
  document.getElementById('lessonsBtn').style.display = state === 'pause' && G.training ? 'inline-flex' : 'none';
  document.getElementById('pzTrain').style.display = state === 'pause' && G.training ? '' : 'none';   // the pause screen's TRAINING label
  document.getElementById('formsBtn').style.display = '';
  setBtnLabel(document.getElementById('formsBtn'), state === 'menu' && !isGunner() ? 'MASTERY' : G.hero === 'mando' || G.hero === 'trooper' ? 'ARMORY' : 'FORMS & MASTERY');   // the Jedi's forms page with the Force and mastery (ui/forms-ui.js), the gunners' guns, their moves and mastery (ui/armory-ui.js)
  const go = document.getElementById('goText'), sub = document.getElementById('ovsub');
  delete go.dataset.key; overlay.classList.remove('more');
  go.classList.remove('cant'); document.getElementById('nextBtn').style.display = 'none';
  const firstStep = _step === 'mode' && !overlay.classList.contains('mpage');   // (the Missions page opens from the first step and names its mission)
  if (state === 'menu' && G.modeSel === 'campaign' && canResume()){   // a loaded save picks the campaign up where it was
    go.textContent = 'CONTINUE CAMPAIGN'; sub.textContent = firstStep ? '' : resumeLabel();
  } else if (state === 'menu' && firstStep){
    go.textContent = 'BEGIN'; sub.textContent = '';
  } else if (state === 'menu'){
    go.textContent = beginLabel();
    sub.textContent = G.modeSel === 'mission' ? (missionOpen(G.missionId) ? missionTitle(G.missionId) : 'LOCKED MISSION') : '';   // (a name when there is one to give, never a tagline)
  } else if (state === 'pause'){
    go.textContent = 'RESUME'; sub.textContent = 'PAUSED';
    const where = G.hub ? curHub().name + ' · ' + ((shared.arenaLevel && shared.arenaLevel.name.split('—')[1]) || '').trim() : G.chapter >= 0 ? (storyHero() === 'gate' ? 'ACT IV · ' : sixRun() ? 'CROSSED OUT · ' : 'CAMPAIGN · ') + chapterLabel() : G.training ? 'TRAINING' : G.sandbox ? 'SANDBOX' : G.mission ? (isArcadeId(G.missionId) ? 'CHALLENGE · ' : isRaidId(G.missionId) ? 'RAID · ' : '') + missionTitle(G.missionId) : G.endless ? 'SURVIVAL' : 'CAMPAIGN';
    document.getElementById('ovctx').textContent = where + ' · ' + heroName(G.hero);
  } else if (state === 'dead'){
    const at = G.mission ? retryPhase() : retryIsBoss() ? G.checkpoint.phase || 1 : 1;   // (a final boss comes back at the phase you took him to)
    go.textContent = at > 1 && !G.endless ? 'RETRY FROM PHASE ' + ['', 'I', 'II', 'III'][at] : G.endless ? 'NEW SURVIVAL RUN' : G.mission ? 'RETRY THIS OBJECTIVE' : G.sandbox ? (battleArmed() || SF.live ? 'REPLAY THE BATTLE' : 'BACK TO THE SANDBOX') : retryIsBoss() ? 'RETRY THE BOSS' : G.chapter >= 0 ? 'RETRY THIS CHAPTER' : 'RETRY THIS LEVEL';
    sub.textContent = '';   // (the run summary's own title carries the moment)
    if (!pad.active) go.dataset.key = 'R';   // the quick way back (below), on the button itself
    if (G.endless) document.getElementById('restartBtn').style.display = 'none';   // (the main button is the same thing)
    _deadAt = performance.now();
  } else if (state === 'victory'){
    const n = nextUp(), home = homeBound(), wait = hosted() && !joinable();
    overlay.classList.toggle('hosted', hosted());   // (no CHANGE and no PLAY IT AGAIN for a guest: the host picks. styles/heroes/payoff.css)
    if (home) document.getElementById('templeBtn').style.display = 'none';
    if (!choosing()) if (home) countDown(HOME_IN, goTemple); else if (hosted() && G.partyRun && !wait) countDown(JOIN_IN, joinOn);
    go.textContent = mainWord(n); go.classList.toggle('cant', wait);
    const beside = document.getElementById('nextBtn');
    if (home && !choosing()){ beside.textContent = nextWord(n); beside.style.display = 'inline-flex'; }
    if (!home && !choosing() && !hosted() && !n && again() === 'PLAY AGAIN') document.getElementById('restartBtn').style.display = 'none';   // (the main button says the same)
    if (home && !n && again() === 'PLAY AGAIN') beside.style.display = 'none';
    refreshNextRun();
  }
  queueFit();
  document.dispatchEvent(new CustomEvent('overlaystate', { detail: state }));   // (what the run paid: ui/payoff-ui.js)
}
// the results screen's main button: the new pick · the host's run · the way home · what comes next
const mainWord = (n = nextUp()) => (choosing() ? beginLabel() : hosted() ? (joinable() ? 'JOIN THE HOST' : 'WAITING FOR THE HOST') : homeBound() ? homeWord() : nextWord(n)) +
  (_count && !choosing() ? ' · ' + _count.left : '');

/* FIT THE MENU — the home screen's column is scaled down a little when the window is too short for it, never so far that the
   words get hard to read: past MIN_FIT it scrolls. The long lists (the missions, the customizer's rows) scroll on their own.
   Other screens scroll as before. */
const MIN_FIT = 0.84;
let _fitQueued = false;
function queueFit(){ if (!_fitQueued){ _fitQueued = true; requestAnimationFrame(fitMenu); } }
function fitMenu(){
  _fitQueued = false;
  const inner = overlay.querySelector('.ov-inner');
  inner.style.zoom = '';
  if (_ovState !== 'menu') return;
  const z = Math.min(1, window.innerHeight / inner.offsetHeight);   // (its padding keeps the bar and the hints clear)
  if (z < 0.995) inner.style.zoom = Math.max(MIN_FIT, z).toFixed(3);
}
window.addEventListener('resize', queueFit);
new MutationObserver(queueFit).observe(overlay, { attributes: true, attributeFilter: ['class'] });   // customizing on and off

/* CONTINUE — the title screen's first tile: one click back into the story, at the furthest chapter this hero's campaign
   has reached (game/saves.js furthestRun: of the saves since the last NEW GAME, the furthest one, not just the newest).
   With no story run to go on with, Act IV's run if one is under way; with neither (the story beaten, say), the last thing
   played: the hub (or an open zone, reached through it), a mission, survival or the sandbox. The training grounds and a
   co-op guest's runs leave that note as it was (practice, and the host's run). Kept per save file (engine/save-files.js).
   It skips the Forms page and the training offer: the run's own loadout is already saved, as RESUME and a retry do. */
const LAST_PLAY = 'sw_last_play';
const CONTINUES = ['campaign', 'gate', 'six', 'mission', 'endless', 'sandbox', 'temple'];
function noteLastPlay(){
  const m = G.modeSel === 'zone' ? 'temple' : G.modeSel;
  if (!CONTINUES.includes(m)) return;
  const rec = m === 'mission' ? { m, id: G.missionId } : { m };
  try { localStorage.setItem(LAST_PLAY, JSON.stringify(rec)); } catch(e){}
}
function lastPlay(){
  let raw = null; try { raw = localStorage.getItem(LAST_PLAY); } catch(e){}
  if (!raw) return null;
  // a note from before: just the mode. Its 'temple' also stood for any run started from the hub, so a saved story run wins
  if (/^[a-z]+$/.test(raw)) return raw === 'temple' && canResume() ? { m: 'campaign' } : CONTINUES.includes(raw) ? { m: raw } : null;
  try { const r = JSON.parse(raw); return r && CONTINUES.includes(r.m) ? r : null; } catch(e){ return null; }
}
// the mission a noted one plays now: a challenge is a fresh random contract, a raid is today's rotation of it
function continueMission(id){
  if (!id) return null;
  if (isArcadeId(id)) return randomArcadeId();
  if (isRaidId(id)){ const r = parseRaidId(id); return r ? raidIdFor(r.raid) : null; }
  if (isRemixId(id) && parseRemixId(id).week != null) id = weeklyRemixId() || id;   // (last week's remix of the week: this week's)
  return missionOpen(id) ? id : null;
}
// where CONTINUE goes: { m, id?, run? }, or null. The furthest story run or Act IV's, whichever of the two was played last, then the
// last stop if it can still be played
function continueTarget(){
  if (asSix()){ const run = sixSaved(); if (run && !sixOver(run) && sixOpen()) return { m: 'six' }; return lastStop(); }
  const run = furthestRun(G.hero);
  if (gateOpen() && (gateNext() || (!run && gateRun()))) return { m: 'gate' };
  if (run) return { m: 'campaign', run };
  return lastStop();
}
function lastStop(){
  const last = lastPlay();
  if (last){
    if (last.m === 'temple') return last;
    if (last.m === 'endless' && survivalUnlocked()) return last;
    if (last.m === 'sandbox' && sandboxUnlocked()) return last;
    if (last.m === 'mission'){ const id = continueMission(last.id); if (id) return { m: 'mission', id, arcade: isArcadeId(last.id) }; }
  }
  return null;
}
const dedupe = (s) => s.split(' · ').filter((w, i, a) => w !== a[i - 1]).join(' · ');   // ('PROLOGUE · PROLOGUE' said once)
function continueLine(to){
  switch (to.m){
    case 'temple':  return 'Back to ' + nextHub().name;
    case 'six':     return dedupe('Crossed Out · ' + resumeProgressOf(sixSaved()));
    case 'gate':    return resumeProgressOf(gateRun()).replace('ACT IV', 'Act IV');
    case 'mission': return to.arcade ? 'Challenges · a new random contract' : 'Mission · ' + missionTitle(to.id);
    case 'endless': return 'Survival';
    case 'sandbox': return 'Sandbox';
    default:        return dedupe('Story · ' + resumeProgressOf(to.run));
  }
}
function refreshContinue(state = _ovState){
  const el = document.getElementById('mode-continue'); if (!el) return;
  const to = state === 'menu' && G.mode === 'menu' && !G.coopJoin ? continueTarget() : null;
  el.hidden = !to;
  if (state === 'menu') homeChapter(recordOf(), !to ? null : to.m === 'campaign' ? nextId(to.run) : to.m === 'gate' ? nextId(gateRun()) : to.m === 'six' ? nextId(sixSaved()) : null);   // (day or night behind the hero)
  // the temple row steps aside while CONTINUE already goes there, and is the marked way in while there's no CONTINUE
  const temple = document.getElementById('mode-temple');
  temple.hidden = !!to && to.m === 'temple';
  temple.classList.toggle('wayin', !to);
  if (to) document.getElementById('contMd').textContent = continueLine(to);
}
document.getElementById('mode-continue').addEventListener('click', (e) => {
  e.stopPropagation(); audioInit();
  const to = continueTarget(); if (!to) return refreshContinue();
  if (to.m === 'campaign'){ G.resumeRun = to.run; G.ngNext = null; pickUpSavedRun(); }   // (the furthest run, on the menu in place of the newest)
  if (to.m === 'mission') setMission(to.id);
  if (!setModeSel(to.m)) return;
  G.missionKit = null;
  launch();
});
document.addEventListener('campaignmark', () => refreshContinue());   // (the hero or the saved run changed)
/* WHAT BEGIN STARTS: one row per G.modeSel (the menu's pick, a hub station's, or the host's run a guest follows).
   locked(): the pick can't launch as things stand, so BEGIN starts the campaign instead · start(): the mode, alone or
   hosting · join(): the same mode as a co-op guest after the host (G.coopJoin), where that differs from start().
   A pick with no row starts the campaign. (docs/state-machines.md) */
let byDoor = false;   // (walked into the dojo from the training wing: setAnnexDoor)
const LAUNCH = {
  temple:   { start: () => { const from = G.hubArrive; G.hubArrive = null; startHub(G.hubWing, from); if (from === BY_SHIP) flyIn(); } },   // the hub: the hero's own (game/hub.js); home from a mission, she lands first
  zone:     { start: () => startZone(G.zoneSel, { guest: G.coopJoin }) },   // an open zone (game/zone.js), alone or after the host
  campaign: { start: () => { if (canResume() && G.ngNext == null) resumeRun(); else startCampaign(); },   // (NEW GAME+ armed: a fresh run at its tier, game/campaign.js)
              join: () => { if (coopRun.ch >= 0){ hostStory(coopRun.sh, coopRun.st, coopRun.ng); joinCampaign(coopRun.ch, coopRun.a2, coopRun.w, coopRun.wt); } else startCoopCampaign(coopRun.lv, coopRun.w, coopRun.wt); } },
  gate:     { locked: () => !gateOpen() && !G.coopJoin, start: () => beginGate() },
  six:      { locked: () => !sixOpen(), start: () => { if (sixOver()) startSix(); else playSix(); } },   // CROSSED OUT (game/six-run.js): hosted from chapter 12 on
  mission:  { locked: () => !G.coopJoin && !missionOpen(G.missionId), start: () => startMission(G.missionId), join: () => startCoopMission(G.missionId) },
  endless:  { locked: () => !survivalUnlocked() && !G.coopJoin, start: () => startEndless() },
  training: { start: () => startTutorial() },
  sandbox:  { locked: () => !sandboxUnlocked(), start: () => { const door = byDoor; byDoor = false; startSandbox({ door }); } },
};
const launchRow = () => LAUNCH[G.modeSel] || LAUNCH.campaign;
function beginPlay(){
  overlay.style.display = 'none';
  document.getElementById('banner').style.opacity = '0';
  // leaving the end screen → re-arm the summary for the next run
  if (G.stats){ G.stats._ended = false; G.stats.summary = null; }
  document.getElementById('runsummary').style.display = 'none';
  const repick = pickChanged();   // (read before the results screen lets go of what was played)
  _endPick = null; overlay.classList.remove('vpicking');
  document.body.classList.remove('in-menu');
  setHowTo(false); setSettings(false);
  if (launchRow().locked && launchRow().locked()) G.modeSel = 'campaign';   // safety: a locked mode (or mission) never launches
  if (G.mode === 'victory' && !repick && G.modeSel === 'mission' && isArcadeId(G.missionId) && !G.coopJoin && !G.coopWasGuest) setMission(randomArcadeId());   // CHALLENGES: a won one's main button is the next random one
  if (G.modeSel === 'mission' && isRaidId(G.missionId) && !G.coopJoin && !G.coopWasGuest){ const r = parseRaidId(G.missionId); if (r && r.day !== today()) setMission(raidIdFor(r.raid)); }   // a RAID played again is today's rotation
  // a new run (or a retry) builds its level behind the loading screen (ui/loading.js): the screen paints first, then the
  // build, which holds the page for a moment. The sim stays held until it's in; backing out to the menu meanwhile skips it
  const from = G.mode, stillWanted = () => G.mode === from && overlay.style.display !== 'flex';
  if (G.mode === 'menu' || G.mode === 'victory'){
    G.paused = true;
    if (G.mode === 'menu' && !G.coopJoin) noteLastPlay();
    loadInto(() => {
      refreshWorn();   // (a part fitted on the results screen goes on here, behind the loading screen: ui/payoff-ui.js)
      setScreen('play', 'launch'); G.slowmo = 1;
      const row = launchRow();
      if (G.modeSel !== 'temple'){ G.hub = false; forgetHubSpot(); }   // (a run: coming back from it is a fresh arrival, not the spot left for it)
      if (G.coopJoin && row.join) row.join(); else row.start();
      G.paused = false;   // unfreeze the sim on entering play
    }, stillWanted);
  } else if (G.mode === 'dead'){
    G.paused = true;
    // the same map again: a quick dip to black, not the loading screen (ui/loading.js dipInto)
    dipInto(() => {
      if (G.endless) refreshWorn();   // (Survival's end is a results screen too)
      setScreen('play', 'retry'); G.slowmo = 1;
      if (G.zone) startZone(G.zone); else if (G.endless) startEndless(); else if (G.training) retryTutorial(); else if (G.mission) retryMission(); else if (G.sandbox) startSandbox({ replay: true }); else retryLevel();   // survival retry = a fresh survival run
      shared.opening.stop();   // (the same place again: straight back in, no first picture of it, game/first-picture.js)
      G.paused = false;
    }, stillWanted);
  } else {
    if (G.mode === 'play') overlay.style.display = 'none';  // resume from pause
    G.paused = false;   // unfreeze the sim on (re)entering play
  }
}
// hero picker — select only (don't ignite); the player clicks elsewhere / GO to launch
for (const h of ['jedi', 'mando', 'trooper', 'six']) document.getElementById('hero-' + h).addEventListener('click', (e) => { e.stopPropagation(); pickWho(h); document.dispatchEvent(new Event('who-picked')); heroPicked(); });
// a hero picked on the title screen brings back that hero's own saved run (game/saves.js followHero), so the campaign
// tile and CONTINUE CAMPAIGN follow the pick
export function heroPicked(){
  if (G.modeSel === (asSix() ? 'campaign' : 'six')) setModeSel(asSix() ? 'six' : 'campaign');   // (CAMPAIGN is whoever's in hand: Six's is CROSSED OUT)
  refreshTrainingMark();
  if (G.mode === 'menu' && !G.coopJoin){ followHero(); refreshCampaignMark(); refreshPicks(); }
  refreshMissionMark(); refreshNextRun();
}
// mode picker — campaign vs survival
// SURVIVAL is LOCKED until the campaign has been cleared as BOTH heroes (any difficulty).
export function survivalUnlocked(){ try { return localStorage.getItem('sw_camp_jedi') === '1' && localStorage.getItem('sw_camp_mando') === '1'; } catch(e){ return false; } }
export function refreshSurvivalLock(){
  const el = document.getElementById('mode-endless'); if (!el) return;
  const un = survivalUnlocked(), md = el.querySelector('.md');
  el.classList.toggle('locked', !un);
  if (md){
    if (un){ md.textContent = 'Endless waves, one high score'; el.title = ''; }
    else { const j = localStorage.getItem('sw_camp_jedi') === '1', m = localStorage.getItem('sw_camp_mando') === '1';
      // what's left to do, not a row of red crosses: a LOCKED tag and the one line that opens it
      md.innerHTML = lockTag() + (j && !m ? 'Now beat the campaign as the Mando' : m && !j ? 'Now beat the campaign as the Jedi' : 'Beat the campaign as Jedi and Mando');
      el.title = 'Survival unlocks once you have beaten the campaign with both heroes'; }
  }
}
const lockTag = () => '<span class="lockt">' + svgIcon('lock', 'lk') + 'LOCKED</span>';
// SANDBOX is LOCKED until Act I of the campaign has been cleared with either hero, then offers the story so far, and
// everything once the campaign is beaten (game/sandbox-unlocks.js)
export function refreshSandboxLock(){
  const el = document.getElementById('mode-sandbox'); if (!el) return;
  const un = sandboxUnlocked(), full = un && sandboxFull(), md = el.querySelector('.md');
  el.classList.toggle('locked', !un);
  if (md) md.innerHTML = full ? 'Any foe, any power' : un ? 'The story so far · ' + sandboxProgress().n + '/' + sandboxProgress().of : lockTag() + (asSix() ? 'Clear Seven, chapter 4' : 'Clear Act I of the campaign');
  el.title = full ? '' : un ? 'The foes, powers and forms you have met in the campaign. Beat it to open everything'
                            : 'The sandbox unlocks once you have cleared Act I of the campaign with either hero';
}
// ACT IV: its saved run for this hero, else a new one (the story's run waiting on the menu is put back after: followHero)
function beginGate(){
  const run = gateRun();
  if (!run) return void startGate();
  G.resumeRun = run; resumeRun();
}
// CROSSED OUT: its tile, and the two ways out of its last page (game/campaign.js toBeContinued)
const partied = () => net.status === 'connected', sixOpen = () => !partied() || sixHostable();
export function refreshSixTile(md = asSix() && document.querySelector('#mode-campaign .md')){
  if (!md) return; const run = sixSaved(), n = chapterOrder(null, 'six').length;
  md.textContent = run && !sixOver(run) ? 'Crossed Out · ' + resumeProgressOf(run) : 'Crossed Out · ' + n + ' chapters so far';
  refreshTiles(); document.dispatchEvent(new Event('campaignmark'));
}
window.addEventListener('six-menu', (e) => { if (e.detail === 'home') return void goTemple(); goHome(); refreshCampaignMark(); if (e.detail === 'again' && setModeSel('six')) launch(); });
// ACT IV · THE SITH GATE is LOCKED until any one hero's campaign is beaten (game/gate.js)
export function refreshGateLock(){
  const el = document.getElementById('mode-gate'); if (!el) return;
  const un = gateOpen(), md = el.querySelector('.md'), run = un && gateRun();
  el.classList.toggle('locked', !un);
  if (md) md.innerHTML = !un ? lockTag() + 'Beat any campaign' : run ? 'Continue · ' + resumeProgressOf(run) : '6 chapters' + (gateBeaten() ? ' · <span class="ok">✓</span> beaten' : ', 1 to 4 heroes');
  el.title = un ? 'The shared campaign after the three stories, for any mix of heroes' : 'Act IV opens once you have beaten the campaign with any hero';
}
const resumeProgressOf = (run) => { const was = G.resumeRun; G.resumeRun = run; try { return resumeProgress() + ' · ' + resumeLabel().replace(/^CHAPTER \d+ · /, ''); } finally { G.resumeRun = was; } };
export function setModeSel(m){
  if (m === 'campaign' && asSix()) m = 'six';
  else if (m === 'six' && !asSix()){ pickWho('six'); document.dispatchEvent(new Event('who-picked')); }
  if (m === 'gate' && asSix()){ S.uiDeny(); showBanner('NOT YET', 'The Sith has no part in Act IV so far', 2.6); return false; }
  if (m === 'six' && !sixOpen()){ S.uiDeny(); showBanner('ONLY OUTSIDE A PARTY', 'Crossed Out is played alone as far as the wall, chapter 11', 2.8); return false; }
  if ((m === 'endless' && !survivalUnlocked()) || (m === 'sandbox' && !sandboxUnlocked()) || (m === 'gate' && !gateOpen())){   // can't pick a locked mode
    S.uiDeny();
    const el = document.getElementById('mode-' + m); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    return false;
  }
  G.modeSel = m;
  for (const k of ['campaign', 'gate', 'mission', 'endless', 'training', 'sandbox', 'temple']) document.getElementById('mode-' + k).classList.toggle('sel', m === k || m === 'six' && k === 'campaign');
  document.getElementById('setup').classList.toggle('camp', m === 'campaign');
  refreshTile(); refreshTiles();
  document.dispatchEvent(new Event('campaignmark'));   // (the NEW GAME+ button follows the mode: ui/saves-ui.js)
  document.getElementById('stepMode').textContent = m === 'temple' ? nextHub().name : STEP_NAME[m] || 'CAMPAIGN';
  refreshPicks();   // headline + button follow the mode
  return true;
}
// a mode tile picks the mode and moves on to the hero step (a locked one shakes and stays put)
for (const m of ['campaign', 'gate', 'endless', 'training', 'sandbox', 'temple'])
  document.getElementById('mode-' + m).addEventListener('click', (e) => { e.stopPropagation(); audioInit(); if (m === 'campaign') pickUpSavedRun(); if (setModeSel(m)) showMenuStep('hero'); });
// CAMPAIGN on the title screen opens on CONTINUE CAMPAIGN whenever the picked hero has a saved run: a run played from the
// menu is used up as it starts (game/saves.js resumeRun), so back on the menu that hero's newest save is put back first
function pickUpSavedRun(){
  if (G.mode !== 'menu' || G.coopJoin) return;
  followHero();
  refreshCampaignMark(); refreshMissionMark(); refreshNextRun();
}
document.getElementById('mode-mission').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setModeSel('mission'); openMissionPage(false); refreshTiles(); });   // its own page: ui/missions-ui.js
// ARCADE: the same page with only the board of random contracts
document.getElementById('mode-arcade').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setModeSel('mission'); openMissionPage(true); refreshTiles(); });
// back to the modes: the ‹ MODES button, Esc, or the pad's B (engine/gamepad.js). Runs in the capture phase so it sees the
// screen before Esc closes the customizer or a panel on top of it (then that Esc is theirs, not a step back)
document.getElementById('vchange').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setPicking(!overlay.classList.contains('vpicking')); });
document.getElementById('stepBack').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); showMenuStep('mode'); });
window.addEventListener('keydown', (e) => {
  const picking = _ovState === 'victory' && overlay.classList.contains('vpicking');
  // the results screen's CHANGE panel on its first step: Esc (the pad's B) folds it away again, back to the results
  if (e.key === 'Escape' && picking && _step === 'mode' && overlay.style.display !== 'none' && !panelOpen() && !/\bmpage\b/.test(overlay.className)){ setPicking(false); return; }
  if (e.key !== 'Escape' || _step !== 'hero' || (_ovState !== 'menu' && !picking) || overlay.style.display === 'none' || panelOpen()) return;
  if (/\b(customizing|mpage)\b/.test(overlay.className) || (G.mode !== 'menu' && !picking)) return;
  showMenuStep('mode');
}, true);
// CO-OP is a tile but not a mode: it opens the room panel (ui/coop-ui.js)
// MISSIONS: the mode tile opens the Missions page (ui/missions-ui.js); the picked mission is remembered
{ let id; try { id = localStorage.getItem('sw_mission'); } catch(e){} setMission(id || G.missionId); }
refreshSurvivalLock(); refreshSandboxLock(); refreshGateLock(); refreshCampaignMark();
// CAMPAIGN shows how far this hero's saved run is, else the shape of the story
function refreshCampaignMark(){
  const md = document.querySelector('#mode-campaign .md'); if (!md) return;
  if (asSix()) return void refreshSixTile(md);
  const done = localStorage.getItem('sw_camp_' + recordOf()) === '1';
  md.innerHTML = canResume() ? resumeProgress() + ' · ' + resumeLabel().replace(/^CHAPTER \d+ · /, '')
               : '13 chapters' + (done ? ' · <span class="ok">✓</span> beaten' : '');
  refreshTiles();
  document.dispatchEvent(new Event('campaignmark'));   // (the NEW GAME+ button follows the hero: ui/saves-ui.js)
}
// TRAINING marks which heroes have finished it
function refreshTrainingMark(){
  const md = document.querySelector('#mode-training .md'); if (!md) return;
  const who = asSix() ? 'Sith ' : 'Jedi ', j = trainingDone('jedi'), m = trainingDone('mando');
  md.innerHTML = (j || m) ? who + (j ? '<span class="ok">✓</span>' : '–') + ' · Mando ' + (m ? '<span class="ok">✓</span>' : '–')
                          : 'Learn the controls and powers';
}
refreshTrainingMark();
// FIRST CAMPAIGN — once, a hero who hasn't trained (or beaten the campaign) is offered the training grounds first
function shouldOfferTraining(){
  if (_ovState !== 'menu' || G.modeSel !== 'campaign' || trainingDone(G.hero) || canResume()) return false;
  try { return localStorage.getItem('sw_asktrain') !== '1' && localStorage.getItem('sw_camp_' + G.hero) !== '1'; } catch(e){ return false; }
}
export function setDiff(d){
  G.diff = d; try { localStorage.setItem('sw_diff', d); } catch(e){}
  for (const k in DIFFS) document.getElementById('diff-' + k).classList.toggle('sel', k === d);
  refreshNextRun();
}
for (const k in DIFFS) document.getElementById('diff-' + k).addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setDiff(k); });
setDiff(localStorage.getItem('sw_diff') || 'knight');
// SWING HANDEDNESS — some players find the directional cut more natural mirrored (strafe-L sweeps right, strafe-R
// sweeps left); a pure preference toggle, not a balance change. Persists like difficulty/graphics.
function setSwingMirror(on){
  G.swingMirror = on; try { localStorage.setItem('sw_swingmirror', on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById('swingval'); if (sv) sv.textContent = on ? 'MIRRORED' : 'NORMAL';
}
setSwingMirror(localStorage.getItem('sw_swingmirror') === '1');
document.getElementById('swingctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setSwingMirror(!G.swingMirror); });
// AIM HINT — the Jedi's crosshair turns red when it is on a foe (ui/hud.js); on by default, off for a challenge
function setAimHint(on){
  G.aimHint = on; try { localStorage.setItem('sw_aimhint', on ? '1' : '0'); } catch(e){}
  const v = document.getElementById('aimhintval'); if (v) v.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_aimhint'); } catch(e){} setAimHint(v !== '0'); }
document.getElementById('aimhintctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setAimHint(!G.aimHint); });
// DUEL CUES — how much is drawn over a duel: GUIDED (the default: what training teaches with, going as you win duels),
// MINIMAL (the blades alone) or FULL (data/guard-rings.js). Saved only once picked
function setGuardRings(m, save){
  G.guardRings = GUARD_RINGS.modes.includes(m) ? m : 'fading';
  if (save) try { localStorage.setItem('sw_duelcues', G.guardRings); } catch(e){}
  const v = document.getElementById('guardringval'); if (v) v.textContent = GUARD_RINGS.names[G.guardRings];
}
{ let v; try { v = localStorage.getItem('sw_duelcues'); } catch(e){} setGuardRings(v); }
document.getElementById('guardringctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); const M = GUARD_RINGS.modes; setGuardRings(M[(M.indexOf(G.guardRings) + 1) % M.length], true); });
// SABER LOCK — TIMED (a press as each push lands) or HOLD (the button held, for hands that can't: data/duel.js lock.hold)
function setLockMode(m){
  G.lockMode = m === 'hold' ? 'hold' : 'timed'; try { localStorage.setItem('sw_lockmode', G.lockMode); } catch(e){}
  const v = document.getElementById('lockmodeval'); if (v) v.textContent = G.lockMode === 'hold' ? 'HOLD' : 'TIMED';
}
{ let v; try { v = localStorage.getItem('sw_lockmode'); } catch(e){} setLockMode(v); }
document.getElementById('lockmodectl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setLockMode(G.lockMode === 'hold' ? 'timed' : 'hold'); });
// STRAFE — ALT toggles strafe on and off (the default), or strafes only while held (player/strafe.js)
setStrafeMode(localStorage.getItem('sw_strafemode') || 'toggle');
document.getElementById('strafectl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setStrafeMode(G.strafeMode === 'hold' ? 'toggle' : 'hold'); });
// DUEL STRAFE — AUTO (the default): a one on one strafes by itself; OFF: only ALT does (player/duel-strafe.js)
setAutoStrafe(localStorage.getItem('sw_autostrafe') !== '0');
document.getElementById('autostrafectl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setAutoStrafe(!G.autoStrafe); });
// AIMED BLOCK — STRONG FOES (the default): a Knight, a Master or a named blade must be blocked on the side it cuts from; OFF: the
// guard finds the side by itself against everyone (data/duel-guard.js GUARD_AIM)
function setAimBlock(on){
  G.aimBlock = on; try { localStorage.setItem('sw_aimblock', on ? '1' : '0'); } catch(e){}
  const v = document.getElementById('aimblockval'); if (v) v.textContent = on ? 'STRONG FOES' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_aimblock'); } catch(e){} setAimBlock(v !== '0'); }
document.getElementById('aimblockctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setAimBlock(!G.aimBlock); });
// LOCK-ON — ON (the default): the lock button locks on and holds the fight in place; OFF: no lock-on. Nothing ever locks on
// by itself (player/lockon.js); an old AUTO or MANUAL choice reads as ON
function setDuelFocus(m){
  G.duelFocus = m === 'off' ? 'off' : 'on'; try { localStorage.setItem('sw_duelfocus', G.duelFocus); } catch(e){}
  const v = document.getElementById('duelfocusval'); if (v) v.textContent = G.duelFocus.toUpperCase();
}
{ let v; try { v = localStorage.getItem('sw_duelfocus'); } catch(e){} setDuelFocus(v); }
document.getElementById('duelfocusctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setDuelFocus(G.duelFocus === 'off' ? 'on' : 'off'); });
// CUT AIM — the keys pick the cut's angle (the default), or a mouse flick just before the press does (player/jedi/cutaim.js).
// (sw_cutaim, not the old sw_cutmouse: that one was saved as MOUSE on every load while mouse was the default.)
function setCutMouse(on){
  G.cutMouse = on; try { localStorage.setItem('sw_cutaim', on ? 'mouse' : 'keys'); } catch(e){}
  const v = document.getElementById('cutaimval'); if (v) v.textContent = on ? 'MOUSE' : 'KEYS';
}
setCutMouse(localStorage.getItem('sw_cutaim') === 'mouse');
document.getElementById('cutaimctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setCutMouse(!G.cutMouse); });
// SABER ASSIST — the per-cut aim assist: LOW (the default), NORMAL or OFF (data/saber-assist.js, player/jedi/saberassist.js)
function setSaberAssist(m){
  G.saberAssist = SABER_ASSIST.modes.includes(m) ? m : 'low';
  try { localStorage.setItem('sw_saberassist', G.saberAssist); } catch(e){}
  const v = document.getElementById('assistval'); if (v) v.textContent = G.saberAssist.toUpperCase();
}
{ let v; try { v = localStorage.getItem('sw_saberassist'); } catch(e){} setSaberAssist(v); }
document.getElementById('assistctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); const M = SABER_ASSIST.modes; setSaberAssist(M[(M.indexOf(G.saberAssist) + 1) % M.length]); });
// SABER GRIP — regular or reverse grip for Niman (and the Mando); a look preference, swings hit the same either way.
// The other forms hold their own grip (data/forms.js): Shien reverse, the rest forward
export function setSaberGrip(grip){
  G.saberGrip = grip === 'reverse' ? 'reverse' : 'regular';
  try { localStorage.setItem('sw_sabergrip', G.saberGrip); } catch(e){}
  applySaberGrip(player, heldGrip(), G.mode !== 'play');
  const gv = document.getElementById('gripval'); if (gv) gv.textContent = G.saberGrip.toUpperCase();
}
setSaberGrip(localStorage.getItem('sw_sabergrip') || 'regular');
document.getElementById('gripctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setSaberGrip(G.saberGrip === 'reverse' ? 'regular' : 'reverse'); });
// SETTINGS sliders — mouse sensitivity + master volume. stopPropagation on both click & pointerdown so dragging
// the thumb never bubbles into the overlay's click-to-resume/launch handler.
function setMouseSens(v){
  G.mouseSens = Math.max(0.4, Math.min(2.2, v));
  try { localStorage.setItem('sw_sens', G.mouseSens); } catch(e){}
  const sv = document.getElementById('sensval'); if (sv) sv.textContent = G.mouseSens.toFixed(2) + '×';
  const sl = document.getElementById('senssl'); if (sl && +sl.value !== G.mouseSens) sl.value = G.mouseSens;
}
setMouseSens(parseFloat(localStorage.getItem('sw_sens')) || 1);
// SCOPE SENSITIVITY — mouse look while the disruptor is scoped in (engine/input.js), a share of the normal one
function setAdsSens(v){
  G.adsSens = Math.max(0.1, Math.min(1, isNaN(v) ? 0.4 : v));
  try { localStorage.setItem('sw_adssens', G.adsSens); } catch(e){}
  const sv = document.getElementById('adsval'); if (sv) sv.textContent = Math.round(G.adsSens * 100) + '%';
  const sl = document.getElementById('adssl'); if (sl && +sl.value !== G.adsSens) sl.value = G.adsSens;
}
{ let v; try { v = parseFloat(localStorage.getItem('sw_adssens')); } catch(e){} setAdsSens(v); }
// CONTROLLER — right-stick look speed and up/down invert (engine/gamepad.js)
function setPadSens(v){
  G.padSens = Math.max(0.4, Math.min(2.2, isNaN(v) ? 1 : v));
  try { localStorage.setItem('sw_padsens', G.padSens); } catch(e){}
  const sv = document.getElementById('padval'); if (sv) sv.textContent = G.padSens.toFixed(2) + '×';
  const sl = document.getElementById('padsl'); if (sl && +sl.value !== G.padSens) sl.value = G.padSens;
}
{ let v; try { v = parseFloat(localStorage.getItem('sw_padsens')); } catch(e){} setPadSens(v); }
function setPadInvert(on){
  G.padInvert = on;
  try { localStorage.setItem('sw_padinv', on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById('padinvval'); if (sv) sv.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_padinv'); } catch(e){} setPadInvert(v === '1'); }
document.getElementById('padinvctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setPadInvert(!G.padInvert); });
// CONTROLLER AIM ASSIST for the blasters (player/aim-assist.js): on by default
function setPadAssist(on){
  G.padAssist = on;
  try { localStorage.setItem('sw_padassist', on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById('padassistval'); if (sv) sv.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_padassist'); } catch(e){} setPadAssist(v !== '0'); }
document.getElementById('padassistctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setPadAssist(!G.padAssist); });
// CONTROLLER RECENTRING (engine/recentre.js): off by default
function setPadRecentre(on){
  G.padRecentre = on;
  try { localStorage.setItem('sw_padrecentre', on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById('padrecentreval'); if (sv) sv.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_padrecentre'); } catch(e){} setPadRecentre(v === '1'); }
document.getElementById('padrecentrectl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setPadRecentre(!G.padRecentre); });
{ const sl = document.getElementById('padsl');
  sl.addEventListener('pointerdown', (e) => e.stopPropagation());
  sl.addEventListener('click', (e) => e.stopPropagation());
  sl.addEventListener('input', (e) => setPadSens(parseFloat(e.target.value))); }
// SABER FINISHERS — the killing blow's slow-motion dip and the camera's push in (player/jedi/finisher.js, engine/camera.js)
function setFinToggle(key, on){
  G[key] = on;
  try { localStorage.setItem('sw_' + key, on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById(key.toLowerCase() + 'val'); if (sv) sv.textContent = on ? 'ON' : 'OFF';
}
// (and THE KILL CAM: a big kill's cinematic shot, engine/killcam.js)
for (const [key, id] of [['finSlow', 'finslowctl'], ['finCam', 'fincamctl'], ['killCam', 'killcamctl']]){
  let v; try { v = localStorage.getItem('sw_' + key); } catch(e){}
  setFinToggle(key, v !== '0');
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setFinToggle(key, !G[key]); });
}
// COMPASS — the strip along the top of the HUD (ui/compass.js)
function setCompass(on){
  G.compass = on; try { localStorage.setItem('sw_compass', on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById('compassval'); if (sv) sv.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_compass'); } catch(e){} setCompass(v !== '0'); }
document.getElementById('compassctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setCompass(!G.compass); });
// MINIMAP — the corner map in an open zone, a big story map and a hub (ui/zone-map.js, ui/area-map.js); the full map on M is there either way
function setMinimap(on){
  G.minimap = on; try { localStorage.setItem('sw_minimap', on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById('minimapval'); if (sv) sv.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_minimap'); } catch(e){} setMinimap(v !== '0'); }
document.getElementById('minimapctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setMinimap(!G.minimap); });
// SKY BATTLE — how much of the trailer layer over the war beyond the walls plays (world/skywar.js)
const SKYWAR = ['auto', 'full', 'light', 'off'];
function setSkywar(v){
  G.skywar = SKYWAR.includes(v) ? v : 'auto';
  try { localStorage.setItem('sw_skywar', G.skywar); } catch(e){}
  const sv = document.getElementById('skywarval'); if (sv) sv.textContent = G.skywar.toUpperCase();
}
{ let v; try { v = localStorage.getItem('sw_skywar'); } catch(e){} setSkywar(v); }
document.getElementById('skywarctl')?.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setSkywar(SKYWAR[(SKYWAR.indexOf(G.skywar) + 1) % SKYWAR.length]); });
// SCREEN SHAKE — scales every camera shake, roll and hit kick (0 turns them off)
function setShakeScale(v){
  G.shakeScale = Math.max(0, Math.min(1.5, isNaN(v) ? 1 : v));
  try { localStorage.setItem('sw_shake', G.shakeScale); } catch(e){}
  const sv = document.getElementById('shakeval'); if (sv) sv.textContent = G.shakeScale ? Math.round(G.shakeScale * 100) + '%' : 'OFF';
  const sl = document.getElementById('shakesl'); if (sl && +sl.value !== G.shakeScale) sl.value = G.shakeScale;
}
{ let v; try { v = parseFloat(localStorage.getItem('sw_shake')); } catch(e){} setShakeScale(isNaN(v) ? 1 : v); }
// RUMBLE — scales the controller's rumble (engine/rumble.js); 0 turns it off
function setRumble(v){
  G.rumble = Math.max(0, Math.min(1.5, isNaN(v) ? 1 : v));
  try { localStorage.setItem('sw_rumble', G.rumble); } catch(e){}
  const sv = document.getElementById('rumbleval'); if (sv) sv.textContent = G.rumble ? Math.round(G.rumble * 100) + '%' : 'OFF';
  const sl = document.getElementById('rumblesl'); if (sl && +sl.value !== G.rumble) sl.value = G.rumble;
}
{ let v; try { v = parseFloat(localStorage.getItem('sw_rumble')); } catch(e){} setRumble(isNaN(v) ? 1 : v); }
{ const sl = document.getElementById('rumblesl');
  if (sl){ sl.addEventListener('pointerdown', (e) => e.stopPropagation()); sl.addEventListener('click', (e) => e.stopPropagation());
    sl.addEventListener('input', (e) => setRumble(parseFloat(e.target.value))); } }
// CAMERA — how much the camera moves on its own: COMFORT, STANDARD (the default) or CINEMATIC (data/camera-style.js)
function setCamStyle(v){
  G.camStyle = CAMERA_STYLES.includes(v) ? v : DEFAULT_CAMERA_STYLE;
  try { localStorage.setItem('sw_camstyle', G.camStyle); } catch(e){}
  const sv = document.getElementById('camstyleval'); if (sv) sv.textContent = G.camStyle.toUpperCase();
}
{ let v; try { v = localStorage.getItem('sw_camstyle'); } catch(e){} setCamStyle(v); }
document.getElementById('camstylectl')?.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setCamStyle(CAMERA_STYLES[(CAMERA_STYLES.indexOf(G.camStyle) + 1) % CAMERA_STYLES.length]); });
// FILM LOOK: a soft background, deeper colour and a light grain, in scenes only (engine/film-look.js)
function setFilmLook(on){
  G.filmLook = !!on;
  try { localStorage.setItem('sw_filmlook', on ? '1' : '0'); } catch(e){}
  const sv = document.getElementById('filmlookval'); if (sv) sv.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_filmlook'); } catch(e){} setFilmLook(v !== '0'); }
document.getElementById('filmlookctl')?.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setFilmLook(!G.filmLook); });
// CAMERA SWAY — how much the Jedi's camera trails him as he moves (engine/camera.js): 100% is Jedi Academy's lag
function setCamSway(v){
  G.camSway = Math.max(0, Math.min(1.5, isNaN(v) ? CAM_SWAY : v));
  try { localStorage.setItem('sw_sway', G.camSway); } catch(e){}
  const sv = document.getElementById('swayval'); if (sv) sv.textContent = G.camSway ? Math.round(G.camSway * 100) + '%' : 'OFF';
  const sl = document.getElementById('swaysl'); if (sl && +sl.value !== G.camSway) sl.value = G.camSway;
}
// (once: a sway saved before 80% was settled as the default goes back to it, so every player starts there)
// (and once more, sw_sway_v 3: the default dropped to 30%; a sway still on the old 80% default moves with it, any other
// value was the player's own pick and stays)
{ let v; try { if (localStorage.getItem('sw_sway_v') !== '2'){ localStorage.removeItem('sw_sway'); localStorage.setItem('sw_sway_v', '2'); }
    if (localStorage.getItem('sw_sway_v') !== '3'){ if (parseFloat(localStorage.getItem('sw_sway')) === 0.8) localStorage.removeItem('sw_sway'); localStorage.setItem('sw_sway_v', '3'); }
    v = parseFloat(localStorage.getItem('sw_sway')); } catch(e){} setCamSway(isNaN(v) ? CAM_SWAY : v); }
{ const sl = document.getElementById('swaysl');
  if (sl){ sl.addEventListener('pointerdown', (e) => e.stopPropagation()); sl.addEventListener('click', (e) => e.stopPropagation());
    sl.addEventListener('input', (e) => setCamSway(parseFloat(e.target.value))); } }
// SCREEN FLASHES — scales every full-screen flash (fx/floaters.js screenFlash); 0 turns them off
function setFlashScale(v){
  G.flashScale = Math.max(0, Math.min(1.5, isNaN(v) ? 1 : v));
  try { localStorage.setItem('sw_flash', G.flashScale); } catch(e){}
  const sv = document.getElementById('flashval'); if (sv) sv.textContent = G.flashScale ? Math.round(G.flashScale * 100) + '%' : 'OFF';
  const sl = document.getElementById('flashsl'); if (sl && +sl.value !== G.flashScale) sl.value = G.flashScale;
}
{ let v; try { v = parseFloat(localStorage.getItem('sw_flash')); } catch(e){} setFlashScale(isNaN(v) ? 1 : v); }
{ const sl = document.getElementById('flashsl');
  sl.addEventListener('pointerdown', (e) => e.stopPropagation());
  sl.addEventListener('click', (e) => e.stopPropagation());
  sl.addEventListener('input', (e) => setFlashScale(parseFloat(e.target.value))); }
// FIELD OF VIEW — the resting vertical FOV the camera eases toward (dash kicks and disruptor zoom still ride on top)
function setFov(v){
  G.fov = Math.round(Math.max(50, Math.min(90, isNaN(v) ? CFG.camera.fov : v)));
  try { localStorage.setItem('sw_fov', G.fov); } catch(e){}
  const sv = document.getElementById('fovval'); if (sv) sv.textContent = G.fov + '°';
  const sl = document.getElementById('fovsl'); if (sl && +sl.value !== G.fov) sl.value = G.fov;
}
// (sw_fov_v: the default moved to 72, then to 64 with the scale pass; a setting saved before then was most likely the
// old default, so it resets once)
// (sw_fov_v 4: the default widened from 64 to 70; a FOV still on 64 moves with it, any other was picked and stays)
{ let v; try { v = parseFloat(localStorage.getItem('sw_fov')); if (localStorage.getItem('sw_fov_v') !== '3'){ v = NaN; localStorage.setItem('sw_fov_v', '3'); }
    if (localStorage.getItem('sw_fov_v') !== '4'){ if (v === 64) v = NaN; localStorage.setItem('sw_fov_v', '4'); } } catch(e){}
  setFov(isNaN(v) ? CFG.camera.fov : v); }
// LIGHT AND DARK GLOW — the side you lean to, on the hero (game/lean-aura.js)
function setLeanGlow(on){
  G.leanGlow = !!on;
  try { localStorage.setItem('sw_leanglow', on ? '1' : '0'); } catch(e){}
  const v = document.getElementById('leanglowval'); if (v) v.textContent = on ? 'ON' : 'OFF';
}
{ let v; try { v = localStorage.getItem('sw_leanglow'); } catch(e){} setLeanGlow(v !== '0'); }
document.getElementById('leanglowctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setLeanGlow(!G.leanGlow); });
// VIEW JUMPS — the note of what turned the view by itself (engine/view-log.js), copied to send on
{ const v = document.getElementById('viewjumpval'), tell = () => { v.textContent = viewJumps() ? 'COPY ' + viewJumps() : 'NONE'; };
  document.addEventListener('view-jump', tell);
  document.getElementById('viewjumpctl').addEventListener('click', async (e) => { e.stopPropagation(); if (!viewJumps()) return;
    let ok = false; try { await navigator.clipboard.writeText(crashReport()); ok = true; } catch(err){}
    v.textContent = ok ? 'COPIED' : "CAN'T COPY"; setTimeout(tell, 1600); }); }
// DUEL VIEW — the Jedi's view in a one on one: CENTRED behind the hero (the default) or BESIDE, off to one side (engine/camera.js)
function setDuelView(m){
  G.duelView = m === 'beside' ? 'beside' : 'centred';
  try { localStorage.setItem('sw_duelview', G.duelView); } catch(e){}
  const v = document.getElementById('duelviewval'); if (v) v.textContent = G.duelView.toUpperCase();
}
{ let v; try { v = localStorage.getItem('sw_duelview'); } catch(e){} setDuelView(v); }
document.getElementById('duelviewctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setDuelView(G.duelView === 'beside' ? 'centred' : 'beside'); });
// IGNITE FLOURISH — a form's full way of lighting its blade, when there is time for it (player/holster.js); SHORT is always the quick draw
function setIgniteShow(on){
  G.igniteShow = !!on;
  try { localStorage.setItem('sw_igniteshow', on ? '1' : '0'); } catch(e){}
  const v = document.getElementById('igniteshowval'); if (v) v.textContent = on ? 'FULL' : 'SHORT';
}
{ let v; try { v = localStorage.getItem('sw_igniteshow'); } catch(e){} setIgniteShow(v !== '0'); }
document.getElementById('igniteshowctl').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); setIgniteShow(!G.igniteShow); });
// CAMERA DISTANCE — how far back the play camera rests, a share of the normal distance (engine/camera.js)
function setCamDist(v){
  G.camDist = Math.round(Math.max(0.8, Math.min(1.5, isNaN(v) ? 1 : v)) * 100) / 100;
  try { localStorage.setItem('sw_camdist', G.camDist); } catch(e){}
  const sv = document.getElementById('camdistval'); if (sv) sv.textContent = Math.round(G.camDist * 100) + '%';
  const sl = document.getElementById('camdistsl'); if (sl && +sl.value !== G.camDist) sl.value = G.camDist;
}
{ let v; try { v = parseFloat(localStorage.getItem('sw_camdist')); } catch(e){} setCamDist(v); }
setMasterVol(shared.masterVol);   // sync the sliders/labels to the values already loaded from localStorage
setMusicVol(AE.vol.music); setSfxVol(AE.vol.sfx);
const senssl = document.getElementById('senssl'), volsl = document.getElementById('volsl');
senssl.addEventListener('pointerdown', (e) => e.stopPropagation());
senssl.addEventListener('click', (e) => e.stopPropagation());
senssl.addEventListener('input', (e) => setMouseSens(parseFloat(e.target.value)));
{ const adssl = document.getElementById('adssl');
  adssl.addEventListener('pointerdown', (e) => e.stopPropagation()); adssl.addEventListener('click', (e) => e.stopPropagation());
  adssl.addEventListener('input', (e) => setAdsSens(parseFloat(e.target.value))); }
volsl.addEventListener('pointerdown', (e) => e.stopPropagation());
volsl.addEventListener('click', (e) => e.stopPropagation());
volsl.addEventListener('input', (e) => { audioInit(); setMasterVol(parseFloat(e.target.value)); });
{ const sl = document.getElementById('shakesl');
  sl.addEventListener('pointerdown', (e) => e.stopPropagation());
  sl.addEventListener('click', (e) => e.stopPropagation());
  sl.addEventListener('input', (e) => setShakeScale(parseFloat(e.target.value))); }
// LIVE PREVIEW (field of view, camera distance) — while the slider is held (or nudged with the arrow keys) the settings fade
// away and the live in-game view shows through, so you can see the new view as you pick it
for (const [id, set] of [['fovsl', setFov], ['camdistsl', setCamDist]]){
  const sl = document.getElementById(id);
  let held = false, idle = 0;
  const preview = (on) => {
    // from the title screen before any run there's no arena yet: raise the first one so there's a view to judge
    if (on && G.mode === 'menu' && !shared.arenaGroup.children.length){
      buildArena(LEVELS[0]);
      const spot = findClearSpawn(0, shared.arenaHalf * 0.5, CFG.player.radius + 1.0); playerPos().set(spot.x, 0, spot.z);
    }
    if (on) for (const p of document.querySelectorAll('.livepill')) p.classList.toggle('live', p.contains(sl));
    G.fovPreview = on; document.body.classList.toggle('fovpreview', on);
  };
  const release = () => { if (!held) return; held = false; preview(false); };
  sl.addEventListener('pointerdown', (e) => { e.stopPropagation(); held = true; clearTimeout(idle); preview(true); });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  sl.addEventListener('click', (e) => e.stopPropagation());
  sl.addEventListener('input', (e) => {
    set(parseFloat(e.target.value));
    if (!held){ preview(true); clearTimeout(idle); idle = setTimeout(() => preview(false), 900); }   // keyboard nudges
  });
}
for (const [id, set] of [['mussl', setMusicVol], ['fxsl', setSfxVol]]){
  const sl = document.getElementById(id); if (!sl) continue;
  sl.addEventListener('pointerdown', (e) => e.stopPropagation());
  sl.addEventListener('click', (e) => e.stopPropagation());
  sl.addEventListener('input', (e) => { audioInit(); set(parseFloat(e.target.value)); });
  sl.addEventListener('change', () => S.uiClick());   // a blip at the new level when you let go
}
document.addEventListener('pointerdown', audioInit);   // first gesture anywhere lights up the audio ctx + menu score (autoplay policy)
document.addEventListener('keydown', audioInit);       // a key press counts as that gesture too, so keyboard players hear the menu
// a click or key press during the loading screen (before these listeners existed) still counts: the page already has
// the player's activation, so the audio can start now and the menu theme plays as soon as the menu is up
if (navigator.userActivation && navigator.userActivation.hasBeenActive) audioInit();
// CONTROLS — a panel over the menu; opens on the current hero, with tabs to read the other one's controls
const howto = document.getElementById('howto');
function setHowTo(open){
  howto.classList.toggle('open', open);
  if (open){ setControlsDevice(pad.active || pad.connected ? 'pad' : 'kb'); renderControls(G.hero); }
}
document.getElementById('ctltoggle').addEventListener('click', (e) => { e.stopPropagation(); setHowTo(true); });
document.getElementById('howtoclose').addEventListener('click', (e) => { e.stopPropagation(); setHowTo(false); });
howto.addEventListener('click', (e) => {
  e.stopPropagation();   // reading the help must never launch or resume the game
  const tab = e.target.closest('[data-h]'), dev = e.target.closest('[data-dev]');
  if (tab) renderControls(tab.dataset.h);
  else if (dev){ setControlsDevice(dev.dataset.dev); renderControls(document.querySelector('#howtohero .on').dataset.h); }
  else if (e.target.id === 'howtomore') toggleControlsDetail(document.querySelector('#howtohero .on').dataset.h);
  else if (e.target === howto) setHowTo(false);   // click the backdrop to close
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && howto.classList.contains('open')) setHowTo(false); });
// SETTINGS — every option lives in this panel so the main menu and pause screen stay clean; it opens from either
const settings = document.getElementById('settings');
function setSettings(open){ settings.classList.toggle('open', open); if (!open) setResetConfirm(false); }
document.getElementById('settoggle').addEventListener('click', (e) => { e.stopPropagation(); setSettings(true); });
document.getElementById('setclose').addEventListener('click', (e) => { e.stopPropagation(); setSettings(false); });
settings.addEventListener('click', (e) => {
  e.stopPropagation();   // changing a setting must never launch or resume the game
  if (e.target === settings) setSettings(false);   // click the backdrop to close
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && settings.classList.contains('open')) setSettings(false); });
// RESET TO DEFAULTS — every option in the panel back to its stock value, after a confirm. Settings only: saves,
// progress, mastery, difficulty and the look/loadout choices are never touched. Fullscreen is the browser's, so it stays.
const resetBox = document.getElementById('setreset');
const setResetConfirm = (on) => resetBox.classList.toggle('confirming', on);
function resetSettings(){
  setMasterVol(1); setMusicVol(0.8); setSfxVol(1);
  setMouseSens(1); setAdsSens(0.4); setPadSens(1); setPadInvert(false); setPadAssist(true); setPadRecentre(false);
  setShakeScale(1); setRumble(1); setFlashScale(1); setCamSway(CAM_SWAY); setCamStyle(DEFAULT_CAMERA_STYLE); setFilmLook(true); setFov(CFG.camera.fov); setCamDist(1); setDuelView('centred'); setLeanGlow(true); setIgniteShow(true);
  setFinToggle('finSlow', true); setFinToggle('finCam', true); setFinToggle('killCam', true); setSkywar('auto'); setCompass(true); setMinimap(true);
  setStrafeMode('toggle'); setAutoStrafe(true); setAimBlock(true); setCutMouse(false); setSaberAssist('low'); setGuardRings('fading'); setLockMode('timed');
  setAimHint(true); setSwingMirror(false); setSaberGrip('regular');
  resetQuality(); resetChoices(); resetBinds();
}
document.getElementById('setresetbtn').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); S.uiClick(); setResetConfirm(true); });
document.getElementById('setresetno').addEventListener('click', (e) => { e.stopPropagation(); setResetConfirm(false); });
document.getElementById('setresetyes').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); resetSettings(); setResetConfirm(false); S.uiClick(); });
showMenuStep('mode');

// UI SOUND — a soft tick when the pointer lands on something you can pick, a firmer blip when you pick it
const UI_PICK = '.mb-tab, .mb-back, .herocard, .modeopt, .btn, .setpill, .card, .howto-hero span, .howto-x, .cz-open, .cz-sw, .cz-chip, .cz-tabs span';
let _hoverEl = null;
document.addEventListener('pointerover', (e) => {
  const el = e.target.closest(UI_PICK);
  if (el === _hoverEl) return;
  _hoverEl = el;
  if (el && !el.classList.contains('cant') && !el.classList.contains('locked')) S.uiHover();
});
document.addEventListener('click', (e) => {
  const el = e.target.closest(UI_PICK); if (!el) return;
  if (el.classList.contains('cant') || el.classList.contains('locked')) S.uiDeny();   // can't take it
  else S.uiClick();
}, true);
overlay.addEventListener('click', (e) => {
  // only the primary button launches/resumes — a click on empty backdrop, a label, a card or a setting must not
  if (!e.target.closest('#goText')) return;
  if (_ovState === 'victory' && !choosing()){
    stopCount();
    if (hosted()){ audioInit(); if (joinable()) joinOn(); return; }   // (A CO-OP GUEST'S NEXT RUN above)
    if (homeBound()){ e.stopPropagation(); audioInit(); goTemple(); return; }   // (BY ITSELF below)
    takeNext();
  }
  if (overlay.classList.contains('customizing')) return;   // the stage turns the hero while customizing (ui/customizer.js)
  if (overlay.classList.contains('newconfirming')) return;
  beginFromMenu();
});
document.getElementById('nextBtn').addEventListener('click', (e) => { e.stopPropagation(); stopCount(); takeNext(); beginFromMenu(); });
// BEGIN from the title screen: a hero who hasn't trained is offered the training grounds first
export function beginFromMenu(){
  if (G.modeSel === 'mission' && tale() && tale().alone && net.status === 'connected'){ showBanner('ONLY OUTSIDE A PARTY', missionTitle(G.missionId) + ' is played alone', 2.6); return; }
  if (shouldOfferTraining()){
    try { localStorage.setItem('sw_asktrain', '1'); } catch(err){}
    overlay.classList.add('asktrain');
    return;
  }
  launchFromMenu();
}
const tale = () => { const d = missionById(G.missionId); return d && d.tale ? d : null; };   // (data/the-lamp.js)
// a Jedi starting a mode from the title screen sees the forms page first (ui/forms-ui.js): what each form does, and the
// three to carry; its FIGHT launches. A Mando starting a mission sees the armory: the sidearm and primary to carry
// (ui/armory-ui.js). RESUME, a retry and PLAY AGAIN go straight back in
function launchFromMenu(){
  if (G.modeSel === 'temple'){ launch(); return; }   // the temple: no fight to get ready for
  if (G.modeSel === 'mission' && tale()){ G.missionKit = null; launch(); return; }   // (nor a story with nobody to fight in it)
  if (G.mode === 'menu' && !isGunner() && !G.coopJoin) openPrefight(launch);
  else if (G.mode === 'menu' && G.hero === 'mando' && G.modeSel === 'mission' && !G.coopJoin) openArmoryPrefight(launch);
  else { if (G.mode === 'menu') G.missionKit = null; launch(); }
}
document.getElementById('trainYes').addEventListener('click', (e) => { e.stopPropagation(); overlay.classList.remove('asktrain'); setModeSel('training'); launchFromMenu(); });
document.getElementById('trainNo').addEventListener('click', (e) => { e.stopPropagation(); overlay.classList.remove('asktrain'); launchFromMenu(); });
// co-op guest: start a run that follows the host's (net/foes.js): Survival (startEndless sees G.coopJoin) or the campaign's level
export function launchCoopRun(){
  G.coopJoin = true; G.missionKit = null; G.modeSel = coopRun.k === 'm' ? 'mission' : coopRun.k === 'c' ? 'campaign' : coopRun.k === 'z' ? 'zone' : 'endless';
  if (coopRun.k === 'm') G.missionId = coopRun.mid;
  if (coopRun.k === 'z') G.zoneSel = coopRun.mid.slice(ZONE_PREFIX.length);
  setOverlayState('menu');
  launch();
}
// take the pointer lock and start (or resume) play; where the lock never works, play unlocked
function launch(){
  audioInit();
  // a card or the upgrade page came up under the pause screen (in co-op the host can move the run on while this player is
  // paused): it owns the cursor, so there's no lock to take. Just lift the pause screen and hand it the click; asking for
  // the lock here would be let go at once (pointerlockchange) and leave RESUME asking for another click forever
  if (G.mode === 'play' && G.skillSelect && overlay.style.display === 'flex'){ beginPlay(); return; }
  if (pad.active){ shared.lockFallback = true; beginPlay(); return; }   // a pad press can't take the pointer lock: play unlocked (engine/gamepad.js)
  requestLock();
  enterFullscreenIfWanted();   // after the lock request: entering fullscreen uses up the click's user gesture
  setTimeout(() => {
    if (document.pointerLockElement === renderer.domElement) return;
    if (shared.lockWorked){
      // the lock works here but this request was refused — usually the browser's ~1s cooldown after Esc. Stay on the
      // overlay and ask for another click rather than dropping into the unlocked fallback with a loose cursor.
      document.getElementById('ovsub').textContent = 'CLICK AGAIN TO LOCK THE CURSOR';
      return;
    }
    shared.lockFallback = true;   // pointer lock never worked on this page (e.g. an embedded preview) — play unlocked
    beginPlay();
  }, 350);
}
// POINTER LOCK — newer browsers return a promise that rejects on refusal; swallow it (the overlay handles the outcome)
function requestLock(){
  try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch(e){}
}
// a refused lock while a fight is running (restart / R / closing the upgrade screen too soon after Esc) would leave the
// game live with a free cursor and dead mouse-look — pause instead, so one click on RESUME takes the lock again
document.addEventListener('pointerlockerror', () => {
  if (document.pointerLockElement || shared.lockFallback || G.skillSelect || G.mode !== 'play' || overlay.style.display === 'flex') return;
  overlay.style.display = 'flex';
  G.paused = true;
  setOverlayState('pause');
  if (shared.lockWorked) document.getElementById('ovsub').textContent = 'CLICK RESUME TO LOCK THE CURSOR';
});
// PAUSE KEYS — Tab pauses and resumes in every browser (Esc exits fullscreen where it isn't locked). Enter resumes from the pause screen in every browser. Where Esc is locked to the game (fullscreen in
// Chrome / Edge, see fullscreen.js) a quick Esc pauses and resumes too, so closing the pause screen with Esc no longer
// drops you out of fullscreen. Runs in the capture phase so it sees the screen before Esc closes a panel on top of it.
export const panelOpen = () => howto.classList.contains('open') || settings.classList.contains('open') || document.getElementById('saves').classList.contains('open') || overlay.classList.contains('newconfirming') || overlay.classList.contains('exitconfirming') ||
  document.getElementById('roadmap').classList.contains('open') || document.getElementById('storylog').classList.contains('open') || document.getElementById('readcard').classList.contains('open') || document.getElementById('files').classList.contains('open') || document.getElementById('profile').classList.contains('open') || document.getElementById('codex').classList.contains('open') || document.getElementById('forms').classList.contains('open') || document.getElementById('coop').classList.contains('open') || overlay.classList.contains('confirming') || overlay.classList.contains('asktrain');
window.addEventListener('keydown', (e) => {
  if (e.repeat || (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== 'Tab')) return;
  const tab = e.key === 'Tab', esc = e.key === 'Escape' || tab;   // Tab pauses exactly as a quick Esc does
  if (e.key === 'Escape' && !escapeIsOurs()) return;   // the browser owns Esc here (pointer lock / fullscreen exit)
  if (tab && (panelOpen() || document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) return;
  if (esc) e.preventDefault();
  const shown = overlay.style.display === 'flex';
  if (shown && _ovState === 'pause' && G.mode === 'play' && !panelOpen()){ e.preventDefault(); launch(); return; }
  if (esc && !shown && G.mode === 'play' && !G.skillSelect){
    if (document.pointerLockElement) document.exitPointerLock();   // pointerlockchange shows the pause screen
    else if (shared.lockFallback){ overlay.style.display = 'flex'; G.paused = true; setOverlayState('pause'); }
  }
}, true);
// PHOTO MODE (ui/photo-mode.js): its button on the pause screen, which it goes back to, or F2 at any moment, which freezes the
// fight there and then and goes straight back into it. The pause screen is up under it either way, so a pause is a pause
document.getElementById('photoBtn').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); openPhoto(); });
window.addEventListener('keydown', (e) => {
  if (e.key !== 'F2' || e.repeat || G.mode !== 'play' || !canPhoto()) return;
  const shown = overlay.style.display === 'flex';
  if (shown && (_ovState !== 'pause' || panelOpen())) return;
  e.preventDefault(); audioInit();
  if (shown){ openPhoto(); return; }
  overlay.style.display = 'flex'; G.paused = true; setOverlayState('pause');
  openPhoto(() => { document.body.classList.add('photo-out'); setTimeout(() => document.body.classList.remove('photo-out'), 450); launch(); });   // (photo-out: no flash of the pause screen while the cursor locks again)
  if (document.pointerLockElement) document.exitPointerLock();
}, true);
// R (or Enter) on the fallen screen retries at once, as its button does. Not in the first moment it's up, so a key still
// held from the fight (a gunner's reload) doesn't retry by accident
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.defaultPrevented || (e.key !== 'r' && e.key !== 'R' && e.key !== 'Enter') || G.mode !== 'dead' || _ovState !== 'dead' || overlay.style.display !== 'flex') return;
  if (panelOpen() || /\b(confirming|exitconfirming)\b/.test(overlay.className) || performance.now() - _deadAt < 600) return;
  if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
  e.preventDefault(); audioInit(); launch();
});
// ENTER on the title screen presses its primary button (CONTINUE CAMPAIGN when a run is saved, else BEGIN), as the pad's A
// does with the focus ring on it. Runs last (bubble phase), after the Forms page, armory and text boxes have had theirs.
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.repeat || e.defaultPrevented || G.mode !== 'menu' || _ovState !== 'menu' || overlay.style.display === 'none') return;
  if (panelOpen() || /\b(customizing|newconfirming|confirming|asktrain)\b/.test(overlay.className)) return;
  if (document.activeElement && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(document.activeElement.tagName)) return;
  const cont = document.getElementById('mode-continue');
  if (cont && cont.offsetParent && _step === 'mode'){ e.preventDefault(); cont.click(); return; }   // the modes step: CONTINUE, when it's there
  const go = document.getElementById('goText'); if (!go || !go.offsetParent) return;   // (only where the button shows: not on the modes step)
  e.preventDefault(); audioInit(); beginFromMenu();
});
// ...and on the results screen (NEXT MISSION, the way home, JOIN THE HOST)
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.repeat || e.defaultPrevented || _ovState !== 'victory' || overlay.style.display !== 'flex' || panelOpen() || /\b(confirming|exitconfirming)\b/.test(overlay.className)) return;
  if (document.activeElement && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(document.activeElement.tagName)) return;
  e.preventDefault(); document.getElementById('goText').click();
});
// in the unlocked fallback, keep offering the real lock: a click on the game takes it if the browser now allows it
renderer.domElement.addEventListener('mousedown', () => { if (shared.lockFallback && G.mode === 'play' && !cursorOwned()) requestLock(); });
// a card, the upgrade page or a panel is up over the fight and needs the cursor. The browser answers a lock request in its
// own time, so one can land after that screen has already let go of the cursor (pointerlockchange below hands it back). And
// however a lock came to be held under one, the first move of the mouse frees it
const cursorOwned = () => G.cardUp || (G.mode === 'play' && G.skillSelect);
document.addEventListener('mousemove', () => { if (document.pointerLockElement === renderer.domElement && cursorOwned()) document.exitPointerLock(); }, true);
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (G.skillSelect && !locked) return;   // skill tree owns the cursor — don't show the pause overlay
  if (locked && cursorOwned()){ shared.lockWorked = true; shared.lockFallback = false; document.exitPointerLock(); return; }   // a lock that lands late (the click that closed the last card asked for it) is let go so the cursor stays free
  if (locked){
    shared.lockFallback = false;
    shared.lockWorked = true;
    // the lock landing while a hub wing loads (the waystone click's request): the load unpauses when it's in, not this
    if (loadingNow() && G.mode === 'play' && G.hub){ overlay.style.display = 'none'; return; }
    beginPlay();
  } else if (!shared.lockFallback){
    overlay.style.display = 'flex';
    if (G.mode === 'play'){
      G.paused = true;   // ESC released the cursor — freeze the game behind the overlay
      setOverlayState('pause');
    }
    else if (G.mode === 'dead' || G.mode === 'victory') setOverlayState(G.mode);
    else setOverlayState('menu');
  }
});
// RESTART — the mode again from its start; in the campaign that is this chapter's start (a won campaign's starts it over)
function restartRun(toTraining, after){
  const won = G.mode === 'victory';
  overlay.style.display = 'none';
  _endPick = null; overlay.classList.remove('vpicking');
  document.getElementById('restartBtn').style.display = 'none';
  document.getElementById('banner').style.opacity = '0';
  document.getElementById('skilltree').style.display = 'none';
  G.skillSelect = false; G.sbMenu = false;
  setScreen('play', 'restart'); G.slowmo = 1; G.paused = false;
  document.body.classList.remove('in-menu'); setHowTo(false); setSettings(false);
  closeCard(true);
  // the fresh level builds behind the loading screen (ui/loading.js), the old one held still under it
  G.paused = true;
  loadInto(() => {
    if (won || G.endless) refreshWorn();
    G.paused = false;
    if (toTraining) startTutorial(); else if (G.zone) startZone(G.zone); else if (G.chapter >= 0 && !won) restartChapter(); else if (G.chapter >= 0){ if (storyHero() === 'gate') startGate(); else if (storyHero() === 'six') startSix(); else startCampaign(); } else if (G.endless) startEndless(); else if (G.training) startTutorial(); else if (G.mission) startMission(G.missionId); else if (G.sandbox) startSandbox({ replay: true }); else startCampaign();   // a survival run restarts as survival, not the campaign
    if (after) after();
  });
  if (!shared.lockFallback) requestLock();
}
// MORE on the defeat screen: the panels (settings, controls, codex...) stay behind it, so a fall offers the way back first
document.getElementById('moreBtn').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); overlay.classList.add('more'); });
document.getElementById('restartBtn').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); restartRun(); });
// the stance unlock screen's TRAIN button (game/meditation.js): the campaign run is kept for CONTINUE CAMPAIGN, and the
// training opens on the lesson for the form just learned; leaving training lands back on the menu with the run waiting
// a chapter card opening under the pause screen (the host moved a co-op run on): the scene changed, so the pause screen
// goes and the card is in front (a panel open on it, settings or the like, is left alone: RESUME then reaches the card)
// (an event, not a hook: game/campaign.js and this file load in a loop, and a hook set from here could be reset as it loads)
window.addEventListener('chapcard-open', () => { if (G.mode === 'play' && overlay.style.display === 'flex' && _ovState === 'pause' && !panelOpen()) beginPlay(); });
// the chapter card's BACK TO THE TEMPLE (game/campaign.js showCard): between chapters, home to the hub. The run waits on
// the menu as it stands, on this chapter, so the hub's campaign table and CONTINUE go on from here (a reload too: autosave)
// (Act IV's run isn't the one that waits there: the autosave keeps it, for ACT IV on the title screen and the hub's tables)
shared.hubHome = () => nextHub().home;
window.addEventListener('chapcard-hub', () => {
  if (G.mode !== 'play' || !ownChapter()) return;
  saveLeaving(true);
  if (storyHero() !== 'gate' && !sixRun()) G.resumeRun = captureRun();
  goTemple();
});
// a chapter that ends at home (game/go-home.js): the same, with nothing to click, onto the landing platform
window.addEventListener('story-home', () => {
  if (G.mode !== 'play' || !ownChapter()) return;
  saveLeaving(true);
  G.resumeRun = captureRun();
  const W = landing(hubIdFor()); if (W) G.hubWing = W.wing;
  G.hubArrive = BY_SHIP; goTemple(true);
});
setTrainHook((formId) => {
  G.resumeRun = captureRun();   // (saved at the chapter's close: the trial stays won, game/saves.js resumeRun)
  trainOnForm(formId);
  setModeSel('training');
  restartRun(true, () => autosave('training from the story'));   // the autosave keeps the run as it left, so a reload doesn't replay the trial
});
// the lesson board's RETURN TO STORY (game/tutorial.js): straight back into the waiting run, as CONTINUE CAMPAIGN would
setStoryReturn({
  waiting: () => canResume(),
  go: () => { const origin = G.fromHub; setModeSel('campaign'); goHome(); G.fromHub = origin; launch(); },   // (goHome is the reset here, not a walk to the title screen: a run from the hub still has its way back)
});
// MAIN MENU — abandon the run and go back to the title screen. From pause it asks first (a run is easy to lose
// by accident); from the fallen/victory screens the run is already over, so it goes straight there.
export function goHome(){
  overlay.classList.remove('hubpage'); hubPage = null;
  overlay.classList.remove('confirming');
  closeMissionPage();   // MAIN MENU is the menu itself, not the Missions page a mission was started from
  closeSandboxPanel(false); closeHubPanel(false);
  leaveSetup(false);   // the sandbox's battle setup, if it's up (game/battlesim.js)
  closeCard(true);
  keepHubSpot();   // (from the hub: ENTER it again and you're back where you stood, game/hub.js)
  document.getElementById('skilltree').style.display = 'none';
  G.skillSelect = false; G.sbMenu = false;
  if (G.stats){ G.stats._ended = false; G.stats.summary = null; }
  document.getElementById('runsummary').style.display = 'none';
  startLevel(0, { sweep: true });   // sweep the battlefield and reset the hero + kit, exactly as a fresh campaign would (no checkpoint: nothing is being played)
  setScreen('menu', 'quit'); G.coopWasGuest = false; G.paused = false; G.slowmo = 1; G.slowmoT = 0; G.hitstop = 0; G.fromHub = false;
  G.ngPlus = 0; G.ngNext = null;   // (a NEW GAME+ run is over: CONTINUE brings its tier back from the save, game/saves.js restoreRun)
  overlay.style.display = 'flex';
  if (!G.coopJoin) followHero();   // the run just played was used up as it began: this hero's newest save waits again for CONTINUE CAMPAIGN
  showMenuStep('mode');   // the title screen opens on its first step
  refreshMenu();
  overlay.scrollTop = 0;
}
// the title screen's locks, ticks and headline, after anything that changes progress (a run ending, a loaded save, NEW GAME)
export function refreshMenu(){
  refreshSurvivalLock(); refreshSandboxLock(); refreshGateLock(); refreshCampaignMark(); refreshTrainingMark(); refreshMissionMark();
  setOverlayState('menu');
}
// finishing the training grounds hands you back to the menu, with the campaign picked
setTrainingExit(() => {
  if (document.pointerLockElement) document.exitPointerLock();
  setModeSel('campaign');
  goHome();
  showMenuStep('hero');   // the campaign picked and ready to begin
});
document.getElementById('skipBtn').addEventListener('click', () => skipStep());
// LESSON BOARD: back into the fight's frame, then the board over it (game/tutorial.js)
document.getElementById('lessonsBtn').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); document.getElementById('goText').click(); openLessonBoard(); });
document.getElementById('homeBtn').addEventListener('click', (e) => {
  e.stopPropagation(); audioInit();
  if (_ovState === 'pause' && !G.hub){ templeAsk = false; askLeave(); } else goHome();
});
document.getElementById('homeYes').addEventListener('click', (e) => { e.stopPropagation(); if (templeAsk){ overlay.classList.remove('confirming'); if (templeHome) offTheShip(); goTemple(); } else goHome(); });
document.getElementById('homeNo').addEventListener('click', (e) => { e.stopPropagation(); overlay.classList.remove('confirming'); templeHome = false; });
// a chapter of this player's own story, or of Act IV: left partway it is saved, and starts again (or, once won, goes on from there)
const ownChapter = () => G.chapter >= 0 && !G.coopGuest;
// what leaving from pause costs, said plainly
function askLeave(){
  document.querySelector('#homeconfirm .hc-q').textContent = !ownChapter() ? 'Leave this run? Your progress in it will be lost.'
    : G.chapterClosed === G.chapter ? 'Leave for now? This chapter is won, and your story goes on from here.'
    : 'Leave for now? Your story is saved, and this chapter starts again when you come back.';
  overlay.classList.add('confirming');
  document.getElementById('homeconfirm').scrollIntoView({ block: 'nearest' });   // on a short window it stands below the fold
}
// RETURN TO THE TEMPLE: a run started from the temple goes back to it (from pause it asks first, as MAIN MENU does)
let templeAsk = false, templeHome = false;
document.getElementById('templeBtn').addEventListener('click', (e) => {
  e.stopPropagation(); audioInit(); templeHome = false;
  if (_ovState === 'pause'){ templeAsk = true; askLeave(); } else goTemple();
});
// STRAIGHT TO THE TEMPLE: a run launched from the ship, back to the hub at the foot of its ramp instead of aboard
const offTheShip = () => { templeHome = false; if (G.hubWing === SHIP_WING){ G.hubWing = shipOf(G.hubId).exit; G.hubArrive = SHIP_WING; } };
document.getElementById('templeHomeBtn').addEventListener('click', (e) => {
  e.stopPropagation(); audioInit();
  if (_ovState === 'pause'){ templeAsk = true; templeHome = true; askLeave(); } else { offTheShip(); goTemple(); }
});
document.getElementById('stepTemple').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); goTemple(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.classList.contains('confirming')) overlay.classList.remove('confirming'); });
document.querySelectorAll('.fsctl').forEach((el) => el.addEventListener('click', audioInit));   // fullscreen.js does the toggling
document.getElementById('continueBtn').addEventListener('click', (e) => { e.stopPropagation(); closeProgress(); });
// GRAPHICS selector on the overlay — cycle quality without resuming/launching (stop the click bubbling to the overlay)
document.getElementById('gfxctl').addEventListener('click', (e) => { e.stopPropagation(); cycleQuality(); });
// FRAME RATE (cap), RESOLUTION (auto scaling) and FPS COUNTER: engine/quality.js keeps them and their labels
document.getElementById('fpscapctl').addEventListener('click', (e) => { e.stopPropagation(); setFrameCap(FRAME_CAPS[(FRAME_CAPS.indexOf(frameCapNow()) + 1) % FRAME_CAPS.length]); });
document.getElementById('resctl').addEventListener('click', (e) => { e.stopPropagation(); setAutoRes(!autoResNow()); });
document.getElementById('fpsctl').addEventListener('click', (e) => { e.stopPropagation(); setFpsCounter(!fpsCounterNow()); });

/* ============================================================
   THE HIDDEN TEMPLE (game/hub.js): its stations launch modes, open pages, and runs come back to it
   ============================================================ */
// start play now, whether or not this moment counts as a click: with the lock already held (or none to be had) it goes
// straight in; otherwise it asks for the lock and, if that's refused, plays unlocked (a click on the game takes it later)
export function launchNow(){
  audioInit();
  if (document.pointerLockElement === renderer.domElement || pad.active || shared.lockFallback){ beginPlay(); return; }
  requestLock();
  setTimeout(() => { if (document.pointerLockElement === renderer.domElement || G.mode !== 'menu') return; shared.lockFallback = true; beginPlay(); }, 350);
}
// leave the temple for the title screen (a station that opens a menu page, or launches a mode through it). The temple's
// build stays where it is until the next mode replaces it; the menu draws its own stage, not the arena
function leaveHub(){
  keepHubSpot();   // (closing the page and walking back in: the spot you left, game/hub.js)
  closeHubPanel(false);
  G.fromHub = true; G.hub = false; setScreen('menu', 'leave hub'); G.paused = false; G.skillSelect = false; G.sbMenu = false;
  G.ngPlus = 0;   // (the temple is between runs: a campaign from here is a first run unless NEW GAME+ arms one)
  overlay.style.display = 'flex';
  if (!G.coopJoin) followHero();
  refreshMenu();
}
export function hubToMenu(step = 'hero'){ leaveHub(); showMenuStep(step); }
// a station's mode, straight in: the forms page (or the armory) first where the title screen would show it
export function hubLaunch(mode, mid){
  if (mode === 'mission' && mid) setMission(mid);
  leaveHub();
  if (!setModeSel(mode)){ showMenuStep('mode'); return false; }
  showMenuStep('hero');
  if (mode === 'campaign') pickUpSavedRun();
  beginFromMenu();
  return true;
}
// the marked spot at home (game/go-home.js): the story goes on, straight to its next briefing
export function hubSetOff(){
  leaveHub();
  if (!setModeSel('campaign')){ showMenuStep('mode'); return; }
  showMenuStep('hero'); pickUpSavedRun(); G.missionKit = null;
  launchNow();
}
// a master's lesson (PROFILE > MASTERS: ui/teachings-ui.js): the training grounds, opening on it, from the hub or the menu
export function trainWith(id){
  trainOnLesson(id);
  if (G.hub){ hubLaunch('training'); return; }
  if (setModeSel('training')) launchFromMenu();
}
// an open zone (game/zone.js): straight in from a hub's station, no forms page or armory first (it hands out the kit your
// rank carries, and you leave by its shuttle)
export function hubLaunchZone(key = 'jedha'){
  G.zoneSel = key;
  leaveHub();
  G.modeSel = 'zone';
  showMenuStep('hero');
  launchNow();
}
// THE DOJO, joined to the temple's training wing (data/hub.js `annex`): walked into and out of like the next room, with no page
// between. False while it's still shut
setAnnexDoor((A) => {
  if (LAUNCH[A.mode].locked()) return false;
  leaveHub(); setModeSel(A.mode); showMenuStep('hero'); byDoor = true;
  launchNow();
  return true;
});
setRoomDoor(() => { G.hubWing = 'training'; G.hubArrive = 'dojo'; goTemple(true); });
// a page that lives on the pause screen (the codex, the profile, the forms): over the temple, paused under it; closing
// it with a click goes straight back to the temple
let hubPage = null;
export function hubOpenPanel(open, isOpen){
  closeHubPanel(false);
  hubPage = isOpen;
  G.paused = true; overlay.style.display = 'flex'; setOverlayState('pause');
  overlay.classList.add('hubpage');   // (just the page over the temple: the pause screen under it stays out of sight, styles/hub.css)
  if (document.pointerLockElement) document.exitPointerLock();
  open();
}
// (capture phase, looked at just after: a page's own close button stops its click going any further. The click is still a
// gesture a moment later, so the lock comes back with it; Esc closing the page isn't one, so that plays unlocked until
// the next click on the game)
const hubPageClosed = (gesture) => setTimeout(() => {
  if (!hubPage || hubPage() || !G.hub || G.mode !== 'play') return;
  hubPage = null; overlay.classList.remove('hubpage');
  if (gesture) launch(); else launchNow();
}, 0);
document.addEventListener('click', () => hubPageClosed(true), true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hubPageClosed(false); }, true);
// back to the temple from wherever this run is (its end screens, pause, the menu): `auto` when nobody clicked (a co-op
// guest called back by the host)
export function goTemple(auto){
  saveLeaving(false);   // (a chapter just reached or just won, and its save still a moment away)
  overlay.classList.remove('confirming', 'hubpage'); hubPage = null;
  closeMissionPage(); closeSandboxPanel(false); closeHubPanel(false); leaveSetup(false); closeCard(true);
  document.getElementById('skilltree').style.display = 'none';
  G.skillSelect = false; G.sbMenu = false;
  if (G.stats){ G.stats._ended = false; G.stats.summary = null; }
  document.getElementById('runsummary').style.display = 'none';
  setScreen('menu', 'to the hub'); G.paused = false; G.slowmo = 1; G.slowmoT = 0; G.hitstop = 0; G.coopJoin = false;
  followHero();   // (this hero's story waits at the hub's tables: they say CONTINUE)
  setModeSel('temple'); setOverlayState('menu');
  if (auto) launchNow(); else launch();
}
/* BY ITSELF — a run started from the hub (the temple, the citadel, the covert, a ship's helm) ends on its results screen
   with the way home as the main button, and goes home on its own after a count unless the player does anything on the
   screen first (reads the readout, fits a part, opens CHANGE, scrolls). A guest who came along with the host's party goes
   on after them the same way once the host has started something (A CO-OP GUEST'S NEXT RUN above) */
const homeBound = () => G.fromHub && !G.hub && !hosted() && G.mode === 'victory';
const homeWord = () => 'RETURN TO ' + ((G.hubId && HUBS[G.hubId]) || nextHub()).home;
function countDown(n, then){
  if (_count || _stay) return;
  _count = { left: n, timer: setInterval(() => {
    if (_ovState !== 'victory' || overlay.style.display !== 'flex' || overlay.classList.contains('vpicking') || panelOpen()){ stopCount(); return; }
    if (--_count.left <= 0){ stopCount(); then(); return; }
    document.getElementById('goText').textContent = mainWord();
  }, 1000) };
}
function stopCount(){
  if (!_count) return;
  clearInterval(_count.timer); _count = null;
  if (_ovState === 'victory') document.getElementById('goText').textContent = mainWord();
}
// anything done on the results screen but the main button keeps it up
for (const ev of ['pointerdown', 'wheel']) overlay.addEventListener(ev, (e) => { if (_ovState === 'victory' && !(e.target.closest && e.target.closest('#goText'))){ _stay = true; stopCount(); } }, true);
window.addEventListener('keydown', (e) => { if (_ovState === 'victory' && !e.repeat){ _stay = true; stopCount(); } }, true);   // (not a key still held from the fight)
// a co-op guest in the temple follows the host into the run they just started
function followHostRun(party = true){
  closeHubPanel(false);
  if (party){ G.fromHub = true; G.partyRun = true; }
  G.hub = false;
  G.coopJoin = true; G.missionKit = null; G.modeSel = coopRun.k === 'm' ? 'mission' : coopRun.k === 'c' ? 'campaign' : coopRun.k === 'z' ? 'zone' : 'endless';
  if (coopRun.k === 'm') G.missionId = coopRun.mid;
  if (coopRun.k === 'z') G.zoneSel = coopRun.mid.slice(ZONE_PREFIX.length);
  setScreen('menu', 'follow host'); setOverlayState('menu');
  launchNow();
}
export function joinHostRun(){ followHostRun(); }   // (the council table's JOIN, ui/hub-ui.js)
// ...and one still on the results of the last run, with their own way there (a hub's party, or the room's code) as it was
function joinOn(){
  if (!joinable()) return;
  if (G.stats){ G.stats._ended = false; G.stats.summary = null; }
  document.getElementById('runsummary').style.display = 'none';
  followHostRun(!!G.partyRun);
}
setPartyHooks(() => followHostRun(), goTemple);
