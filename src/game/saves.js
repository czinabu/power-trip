// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SAVE SLOTS: three local slots, each a snapshot of the player's progress, plus the campaign run when saved mid-campaign.
// (reading them, and which run the menu goes on with: game/saved-runs.js, which the menu needs before this file is in)

import { HUBS, hubOf } from '../data/hub.js';
import { captureHubSpot } from './hub-save.js';
import { connected, net } from '../net/session.js';
import { attune } from './saber-bench.js';
import { clearKept } from './wardrobe.js';
import { G, player, asSix } from '../state.js';
import { LEVELS } from '../data/levels.js';
import { missionById, isArcadeId } from '../data/arcade.js';
import { switchStance } from '../player/jedi/stance.js';
import { resumeChapter, resumeAtClose, resumeFromHome, chapterLabel } from './campaign.js';
import { chapterOrder, forHero } from '../data/campaign.js';
import { AUTO, slotKey, clone, readSlot, placeOf, runPos, runKey, keptRuns, canResume, latestRun, savedChapter, clearParked, NEWGAME_AT } from './saved-runs.js';
import { DEFAULT_LOADOUT, STARTING_FORMS, cleanLoadout, migrateForm } from '../data/forms.js';
import { clearMeditation, carriedLoadout } from './meditation.js';
import { formInHand, equippedNow, equipFrom } from './equipped.js';
import { noteRunPicks } from './progression.js';
import { MANDO_WEAPONS, RUN_KIT, cleanKit } from '../data/mando.js';
import { flushToDisk } from '../engine/save-files.js';
import { bringPractice, restorePoints } from './upgrades.js';

/* PROGRESS lives in localStorage keys spread across the game (campaign/mission/training wins, bests, the customizer's
   look, the sandbox's picks). A slot copies those keys, so loading one puts every mode's locks and ticks back exactly.
   Settings (volume, sensitivity, FOV, graphics, fullscreen) are the player's, not the save's, and stay as they are. */
const PROGRESS = /^sw_(camp_|scar_|trained_|lesson_|best_|sandbox_|arcade_won_|mission_.+_(jedi|mando|trooper|six)$)|^sw_(asktrain|look|codex)$/;
// what NEW GAME clears: everything above but the hero's look and the sandbox's map/kit picks
const FRESH_KEEP = /^sw_(look|sandbox_)/;

function progressKeys(){
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (PROGRESS.test(k)) out.push(k); } } catch(e){}
  return out;
}

/* THE CAMPAIGN RUN — the build carried from chapter to chapter. A loaded run restarts the saved chapter from its
   checkpoint (the same way a retry after a death does), with every upgrade, boon and unlock it had. */
const ownTale = (s) => s === 'gate' || s === 'six' ? s : null;
export function inCampaignRun(){ return G.mode === 'play' && (G.chapter >= 0 || (!G.endless && !G.training && !G.mission && !G.sandbox && !G.hub)); }
function snapshotRun(){
  return {
    idx: G.levelIdx, chapter: G.chapter, tale: G.chapter >= 0 && ownTale(G.storyHero) || undefined, /* (a run of Act IV, game/gate.js, or of CROSSED OUT, game/six-run.js) */ chapterId: G.chapter >= 0 ? (chapterOrder(G.actTwo)[G.chapter] || {}).id : null, actTwo: G.actTwo, story: clone(G.story) || {}, checkpoint: clone(G.checkpoint), stance: G.stance, loadout: [...G.loadout], mandoKit: { ...(G.mandoKit || RUN_KIT) }, weapon: player.weapon, rifleMod: player.rifleMod || 'burst',
    unlocked: clone(G.unlocked), stanceUnlocked: clone(G.stanceUnlocked), formFork: G.formFork || null, mandoChoiceShown: G.mandoChoiceShown,
    xp: G.xp, xpEarned: G.xpEarned, skillPoints: G.skillPoints, skillSpent: G.skillSpent,
    powerLv: clone(G.powerLv), mastery: clone(G.mastery), masteryUse: clone(G.masteryUse),
    forceLevel: G.forceLevel, formRank: clone(G.formRank), formUse: clone(G.formUse), formSince: clone(G.formSince), gunRank: clone(G.gunRank), gunUse: clone(G.gunUse), gunMoves: clone(G.gunMoves), xpPoints: G.xpPoints, xpPaid: G.xpPaid, seenTypes: clone(G.seenTypes),
    up: clone(player.up), phoenixReady: !!player.phoenixReady, boon: clone(player.boon), boons: clone(player.boons), skills: clone(player.skills),
    stats: G.stats ? { ...clone({ ...G.stats, summary: null }), elapsed: G.gt - (G.stats.startGt || 0) } : null,
    // saved as its chapter closes (the unlock screen's TRAIN, game/meditation.js): the trial is won, so the run picks up at
    // that close (its upgrade page, then the next chapter) instead of fighting it again; waveTotal already counts it
    closed: G.chapter >= 0 && G.chapterClosed === G.chapter, quiet: G.chapter >= 0 && G.quietDone === G.chapter || undefined, home: G.chapter >= 0 && G.homeDone === G.chapter || undefined, /* (gone home since: game/go-home.js) */ waveTotal: G.waveTotal,
    kitDue: G.gateKitDue || undefined,   // (Act IV's upgrade page, still owed: left from its first card, game/gate.js)
    ng: G.ngPlus || 0,   // NEW GAME+'s tier (data/ngplus.js): 0 on a first run
  };
}
// the run as it stands, shaped like a loaded save's (G.resumeRun): the menu's CONTINUE CAMPAIGN picks it up
export const captureRun = () => ({ ...snapshotRun(), hero: G.hero });
// put a saved build back (called right before its chapter starts again, game/campaign.js resumeChapter; the saber form goes
// back after it, with switchStance)
export function restoreRun(run){
  G.levelIdx = run.idx; G.checkpoint = clone(run.checkpoint) || { idx: run.idx, waveTotal: -1, boss: false };
  G.waveTotal = G.checkpoint.waveTotal;
  player.weapon = run.weapon || (run.hero === 'trooper' ? 'rifle' : 'single');
  player.rifleMod = run.rifleMod || 'burst';   // the DC-15's fitted module (data/trooper.js RIFLE_MODS)
  G.unlocked = clone(run.unlocked) || {}; G.stanceUnlocked = migrateUnlocked(run.stanceUnlocked);
  if (oldNimanRun(run)) G.stanceUnlocked.niman = true;   // a run saved when every hero started on Niman keeps it
  G.loadout = cleanLoadout(run.loadout || DEFAULT_LOADOUT); G.mandoChoiceShown = !!run.mandoChoiceShown;
  // a chapter run only ever slots forms it has learned. A Jedi story begun before the prologue fix was handed a lone mission's
  // three (Ataru, Niman, Djem So) on its first chapter: those go, so the run is back on just what it has learned
  if (run.chapterId && run.hero === 'jedi'){
    G.loadout = G.loadout.map(id => id && knownIn(G.stanceUnlocked, id) ? id : null);
    if (!G.loadout.some(Boolean)) G.loadout[0] = STARTING_FORMS[0];
  }
  // the Mando's guns: a save from before the loadouts carried both pistols, so it keeps whichever was in hand (the run
  // hands out the primaries again as it goes on: game/flow.js checkUnlocks)
  G.mandoKit = cleanKit(run.mandoKit || { sidearm: run.weapon === 'dual' ? 'dual' : 'single', primary: null });
  { const W = MANDO_WEAPONS[player.weapon]; if (W && W.slot && G.mandoKit[W.slot] !== player.weapon) player.weapon = G.mandoKit.sidearm; }
  G.story = clone(run.story) || {};   // the story's choices so far (game/choices.js)
  G.gateKitDue = !!run.kitDue;
  G.ngPlus = run.ng || 0; G.ngNext = null;   // NEW GAME+'s tier (data/ngplus.js; a save from before it: a first run)
  G.formFork = run.formFork || null; clearMeditation();   // (forms the saved chapter has passed are taught again as it starts)
  G.xp = Math.round(run.xp || 0); G.xpEarned = Math.round(run.xpEarned || 0);   // (whole XP: a save from before XP was rounded)
  G.skillPoints = run.skillPoints || 0; G.skillSpent = run.skillSpent || 0;
  G.powerLv = clone(run.powerLv) || {}; G.mastery = clone(run.mastery) || {}; G.seenTypes = clone(run.seenTypes) || {};
  G.masteryUse = clone(run.masteryUse) || {};
  G.forceLevel = run.forceLevel || 1; G.formRank = clone(run.formRank) || {}; G.formUse = clone(run.formUse) || {}; G.formSince = clone(run.formSince) || {}; G.gunRank = clone(run.gunRank) || {}; G.gunUse = clone(run.gunUse) || {}; G.gunMoves = clone(run.gunMoves) || {};   // (an older save: level 1, recomputed by checkUnlocks on load)
  // the three this Jedi carries now, wherever they were last chosen, out of what the run has learned (game/equipped.js)
  if (run.chapterId && run.hero === 'jedi') G.loadout = carriedLoadout();
  bringPractice();   // (and what this hero has practised in every other mode since: game/practice.js)
  restorePoints(run);   // (the XP that has paid for points, an older save's too: game/upgrades.js)
  G.boonOffer = null; G.boonPicked = false;
  Object.assign(player.up, clone(run.up));
  noteRunPicks();   // (the run's side of each pair of powers is this hero's in every mode again)
  attune();   // (a save from another crystal takes that one off and puts the fitted one on: game/saber-bench.js)
  player.boon = clone(run.boon) || {}; player.boons = clone(run.boons) || {}; player.skills = clone(run.skills) || {};
  player.momentumStacks = 0; player.momentumT = 0; player.phoenixReady = !!run.phoenixReady;
  player.focus = 0; player.focusHitT = 0; player._focusTier = 0; player.flow = 0; player.flowReady = false; player._flowTier = 0; player.flowSig = null;
  if (run.stats){ const { elapsed, ...st } = run.stats; G.stats = { ...st, startGt: G.gt - (elapsed || 0), summary: null }; }
}

// a save from before the chapters had ids (and before Shii-Cho was the only starting form) that carried Niman
export const oldNimanRun = (run) => !run.chapterId && ((run.loadout || []).includes('niman') || run.stance === 'niman');
const knownIn = (su, id) => STARTING_FORMS.includes(id) || !!(su && su[id]);
// the form a loaded run goes back to: the one this Jedi last held, or the one the run was in, if it carries it, else its first
function runStance(run){
  const hand = formInHand(), id = G.loadout.includes(hand) ? hand : migrateForm(run.stance) || STARTING_FORMS[0];
  return G.loadout.includes(id) ? id : (G.loadout.find(Boolean) || STARTING_FORMS[0]);
}

// earned forms, keyed by form id (saves from before the forms had ids keyed them fast / strong)
function migrateUnlocked(su){
  const out = {};
  for (const k in su || {}) if (su[k]) out[migrateForm(k)] = true;
  return out;
}

export function resumeRun(){
  const run = G.resumeRun; G.resumeRun = null;
  G.storyLed = false;
  if (run.tale === 'six'){ G.storyHero = 'six'; G.chapter = run.chapter; }   // (so what is put back is Six's: state.js recordOf)
  else if (G.storyHero === 'six') G.storyHero = null;
  if (run.chapter != null && run.chapter >= 0){
    const was = run.chapter; run.chapter = runPos(run);
    if (run.checkpoint && run.checkpoint.ch === was) run.checkpoint.ch = run.chapter;   // (its checkpoint is that chapter's)
  }
  restoreRun(run);
  if (run.closed && run.chapter >= 0){ if (run.waveTotal != null) G.waveTotal = run.waveTotal; (run.home ? resumeFromHome : resumeAtClose)(run); }   // the trial is behind it: on from its close
  else resumeChapter(run);   // (a save from before the chapters picks up on the chapter that opens its level)
  switchStance(runStance(run), true);
}
/* ---------- slots ---------- */
// opts.auto: the autosave. A co-op guest's run is the host's, so only its progress is kept; away from a campaign run (training,
// a mission, survival…) the slot keeps the campaign run it already had, unless opts.finished (the campaign was won) lets it go
// AWAY FROM A RUN OF ITS OWN (a mission, a contract, a raid, survival, the hub, a zone, the menu, the training grounds, a co-op
// guest in the host's story) a save still carries this hero's campaign run as it waits on the menu, so no save ever loses
// the story's place: loading it goes back to the mode it was made in (`away`), with CONTINUE CAMPAIGN ready behind it
const waitingRun = () => canResume() ? G.resumeRun : latestRun(G.hero);
export function writeSlot(i, opts = {}){
  const progress = {};
  try { for (const k of progressKeys()) progress[k] = localStorage.getItem(k); } catch(e){}
  let run, where = whereNow(), hero = G.hero, away = false;
  if (opts.finished){ run = null; where = 'MAIN MENU'; }   // (the campaign is won: written as its last boss falls, its epilogue still to play)
  else if (inCampaignRun() && !G.coopGuest) run = snapshotRun();
  else { run = waitingRun(); away = !(G.mode === 'menu' || G.training); }   // (the menu, or training from the story: the run is what it waits on)
  if (run) run = clone({ ...run, hero: undefined });
  const prev = opts.auto ? readSlot(i) : null;
  if (opts.auto && !run && !opts.finished && prev && prev.run && !prev.run.tale){ run = prev.run; hero = prev.hero; }   // (another hero's run, kept)
  const data = { v: 1, at: Date.now(), hero, diff: G.diff, modeSel: G.modeSel, missionId: G.missionId, progress, where, run, equipped: equippedNow() };
  if (away) data.away = true;
  if (hero === G.hero && asSix()) data.who = 'six';   // (whose save it is: Six is on the Jedi's body)
  // A guest's host-owned temple must not overwrite the guest's own return spot.
  if (!opts.finished && !asSix() && hero === G.hero && hubOf(G.hero) === G.hubId && !(connected() && net.role === 'guest')){
    const spot = captureHubSpot(G, player.group.position, player.faceYaw);
    if (spot) data.hubSpot = spot;
  }
  if (opts.auto){ data.auto = true; data.kept = keepRuns(prev, run, opts.finished); }
  try { localStorage.setItem(slotKey(i), JSON.stringify(data)); } catch(e){ return false; }
  flushToDisk();
  return true;
}
// every run under way, as the autosave carries them (game/saved-runs.js keptRuns): the one being played is as of now, one waiting
// on the menu goes in as it stands there, a won one is done with, and the rest stay as they were
function keepRuns(prev, run, won){
  const kept = keptRuns(prev), playing = inCampaignRun() && !G.coopGuest;
  if (won) delete kept[runKey(G.hero, ownTale(G.storyHero))];
  else if (playing || canResume()){ const k = runKey(G.hero, run.tale); kept[k] = { hero: G.hero, run, at: !playing && kept[k] ? kept[k].at : Date.now() }; }
  return kept;
}
export function deleteSlot(i){ try { localStorage.removeItem(slotKey(i)); } catch(e){} }
// swap the live progress for a slot's (the menu then refreshes its locks, picks and look: ui/saves-ui.js)
export function loadSlotProgress(data){
  try {
    for (const k of progressKeys()) localStorage.removeItem(k);
    for (const k in data.progress) if (PROGRESS.test(k)) localStorage.setItem(k, data.progress[k]);
  } catch(e){}
  if (!data.auto) equipFrom(data);   // (the autosave is this same game: what is equipped now stays)
}
// NEW GAME: wipe the wins, bests and training ticks (the look and the saved slots stay)
export function clearProgress(){
  try { for (const k of progressKeys()) if (!FRESH_KEEP.test(k)) localStorage.removeItem(k); } catch(e){}
  try { localStorage.setItem(NEWGAME_AT, String(Date.now())); } catch(e){}
  clearParked();
  clearKept();   // (and the customizer back to its basics: game/wardrobe.js)
}

/* ---------- labels ---------- */
// where the player is right now, in a few words for the slot card
function whereNow(){
  if (inCampaignRun()) return 'CAMPAIGN · ' + (G.chapter >= 0 && G.ngPlus > 0 ? 'NG+ ' + ['', 'I', 'II', 'III'][G.ngPlus] + ' · ' : '') + (G.chapter >= 0 ? chapterLabel() : 'LEVEL ' + (G.levelIdx + 1) + ' · ' + placeOf(LEVELS[G.levelIdx]));
  if ((G.mode === 'menu' || G.training) && canResume()) return 'CAMPAIGN · ' + savedChapter(G.resumeRun, G.resumeRun.hero);
  if (G.mode === 'play' && G.mission) return (isArcadeId(G.missionId) ? 'CHALLENGE · ' : G.missionId && G.missionId.startsWith('remix:') ? 'REMIX · ' : G.missionId && G.missionId.startsWith('raid:') ? 'RAID · ' : 'MISSION · ') + forHero((missionById(G.missionId) || {}).title || '', G.hero);
  if (G.mode === 'play' && G.endless) return 'SURVIVAL';
  if (G.mode === 'play' && G.training) return 'TRAINING';
  if (G.mode === 'play' && G.sandbox) return 'SANDBOX';
  if (G.mode === 'play' && G.hub) return (HUBS[G.hubId] || HUBS.temple).name;
  return 'MAIN MENU';
}
// what the slot holds: wins across the campaign, missions and training
export function slotSummary(data){
  const p = data.progress || {}, on = (k) => p[k] === '1';
  const camp = ['jedi', 'mando', 'trooper'].filter(h => on('sw_camp_' + h)).length;
  const msn = Object.keys(p).filter(k => /^sw_mission_.+_(jedi|mando|trooper|six)$/.test(k) && p[k] === '1').length;
  const parts = [];
  if (camp) parts.push('Campaign won ×' + camp);
  if (msn) parts.push(msn + ' mission win' + (msn === 1 ? '' : 's'));
  if (on('sw_trained_jedi') || on('sw_trained_mando') || on('sw_trained_trooper')) parts.push('trained');
  return parts.join(' · ') || (data.run ? 'First campaign under way' : 'Fresh start');
}
