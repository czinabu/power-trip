// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CAMPAIGN: three acts of chapters (data/campaign.js), one run carried from the first to the last. A chapter is a
// stretch of a wave level (game/flow.js) or a story mission played with the run's build (game/mission.js). Each opens on
// a chapter card: where you are in the story, the voice's briefing and the act's chapters so far. Between Act I and
// Act II the card asks which pair of chapters comes first.

import { refreshWorn } from './wardrobe.js';
import { setPhase } from './run-state.js';
import { autosave, saveAtClose } from './autosave.js';
import { G, shared, heroKey, player } from '../state.js';
import { CFG } from '../data/config.js';
import { missionById } from '../data/arcade.js';
import { buildArena } from '../world/arena.js';
import { spreadDef } from '../world/spread.js';
import { findClearSpawn } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { MISSIONS } from '../data/missions.js';
import { ERA, eraLine } from '../data/era.js';
import { renderer } from '../engine/renderer.js';
import { killCamOn } from '../engine/killcam.js';
import { audioInit, S } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';
import { LEVELS } from '../data/levels.js';
import { ACT_TWO, actTwoAt, CHAPTER_OF_LEVEL, chapterOrder, chapterNo, forHero, storyVoice, actTitle, actOpen, actTwoLine, actTwoLabel, epilogueText, lastWords, storyHero } from '../data/campaign.js';
import { startLevel, checkUnlocks, chapterRewards, releaseUnlockBanners } from './flow.js';
import { startMission } from './mission.js';
import { openSkillTree } from '../ui/store-ui.js';
import { earnWavePoint } from './upgrades.js';
import { showBanner } from '../ui/banners.js';
import { storyBeat, clearComms, comms, commsBusy } from './story.js';
import { stageHolds } from '../ui/hud-stage.js';
import { playOpening, resetScenes, playScene } from './cutscene.js';
import { recordChapters } from './sandbox-unlocks.js';
import { choiceAfter, stands, choose, resetStory, storyChoices, answer, answered, storyWords } from './choices.js';
import { inHand } from './in-hand.js';
import { sideTag, wordsFor } from '../ui/side-mark.js';
import { alignChoice, askGuests, askHeard, setOwnChoice } from './alignment.js';
import { groupVote, castVote, openVote } from './group-choice.js';
import { LAST_BLOW } from '../data/last-blow.js';
import { victory } from './summary.js';
import { JEDI_ACT_TWO_WARN } from '../data/campaign-jedi.js';
import { resetSet } from './onset.js';
import { startCalm, guestCalm, endCalm, CALM_TAG } from './aftermath.js';
import { armRunIn, runInDue, runInHolds, runInto, runInBuild, runInState } from './run-in.js';
import { homecoming } from './homecoming.js';
import { dawn } from './dawn.js';
import { docks } from './docks.js';
import { pad } from '../engine/gamepad.js';
import { gateRecapHtml, gateEpilogueHtml, veteranKit } from './gate.js';
import { PAD_GLYPHS } from '../data/gamepad.js';
import { chapterMutators, mutatorById, NG_WORDS } from '../data/ngplus.js';
import { abilityCardsPending, showCard as showUnlock } from '../ui/ability-card.js';
import { meditationPending } from './meditation.js';
import { armoryPending } from '../ui/armory-ui.js';
import { coopRun } from '../net/run.js';
import { doorFading, holdPicture } from '../world/doorway.js';
import { loadingNow } from '../ui/loading.js';
import { payoffBegin } from './payoff.js';
import { chapterPays } from './chapter-pays.js';
import { REWARD_KIT } from '../data/reward-words.js';
import { svgIcon } from '../ui/icons.js';
import { staysHome } from '../allies/apprentice.js';
import { track } from './profile.js';
import { toBeContinuedCard } from './six-run.js';
import { tell, onTold } from './story-wire.js';
import { lastKeepsakes } from './keepsakes.js';
import { homeDue, flyHome } from './go-home.js';
import { leaveBy, hopBy } from './ship-trips.js';

const ROMAN = ['I', 'II', 'III', 'IV'];   // (IV: the Sith gate, game/gate.js)
export const chapters = () => chapterOrder(G.actTwo);
export const chapterAt = (pos) => chapters()[pos];
export const inChapters = () => G.chapter >= 0;
export const chapterTitle = (c) => forHero(c.title, G.hero);
// 'CHAPTER 3 · THE LAST EVACUATION', for the pause screen, the save slots and the menu's CONTINUE line
export function chapterLabel(pos = G.chapter){
  const c = chapterAt(pos);
  return c ? chapterNo(pos) + ' · ' + chapterTitle(c) : '';
}

/* ---------- starting and moving through the run ---------- */
// CO-OP: the story a guest follows is the host's (whose it is, what has been chosen in it, its NEW GAME+ tier), before any of it is built:
// which chapters there are, and every word in them, goes by it. The hero, the side and the powers stay the guest's own (G.storyLed)
export function hostStory(sh, st, ng){ G.storyHero = sh || null; if (st) G.story = st; G.ngPlus = ng | 0; G.storyLed = true; }
// BEGIN CAMPAIGN: a fresh build on chapter 1
export function startCampaign(){
  if (G.ngNext != null){ G.ngPlus = G.ngNext; G.ngNext = null; }   // NEW GAME+ (data/ngplus.js), armed by its button; a restart keeps the run's tier
  G.gateKitDue = false;   // (Act IV's veteran page: game/gate.js)
  G.storyLed = false; G.actTwo = null; G.storyHero = null;   // (the story is this hero's own: data/campaign.js storyHero; the ARC trooper's opens on its prologue)
  resetStory();   // (and nothing in it has been chosen yet: game/choices.js)
  G.levelIdx = 0; G.waveTotal = -1;   // (as a fresh build starts: a prologue's checkpoint is taken before its build resets)
  startChapter(0, { fresh: true });
}
// opts: fresh (a brand-new run: reset the build) · retry (after a death, or a loaded save: back to the chapter's
// checkpoint, no card unless opts.card) · guest (co-op: follow the host's chapter, the host runs it)
export function startChapter(pos, opts = {}){
  const c = chapterAt(pos);
  if (!c) return;
  const run = runInto(pos, opts);   // straight on out of the mission before it: no card (game/run-in.js)
  if (run) runInBuild();
  MUSIC.setAct(c.act, c.id);   // how much of the hero's theme the story has earned (audio/music.js grown)
  payoffBegin('ch:' + storyHero() + ':' + c.id, !!opts.retry);   // what this chapter pays (game/payoff.js): a retry keeps what it has paid
  G.chapter = pos; G.chapterClosed = null; G.quietDone = null; G.homeDone = null;   // (set again when it closes: game/flow.js chapterClosed)
  shared.askFirst = null;   // (a co-op guest whose host moved on before it was asked)
  G.ngMuts = chapterMutators(c.id, G.ngPlus);   // a NEW GAME+ chapter's mutators (data/ngplus.js): the same for a retry, a reload and every co-op player
  refreshWorn();   // the looks the last chapter unlocked go on as this one starts (the trooper's ARC kit: game/look-unlocks.js)
  endCalm(true);   // (a calm still running from the last chapter, or a retry from inside one: game/aftermath.js)
  resetSet(pos, !!opts.retry);   // the story's voice that stayed on set (game/onset.js): back behind the hero on a retry of this chapter
  if (!opts.guest) recordChapters(pos);   // the sandbox follows the story (a co-op guest's is followChapter's)
  const title = chapterTitle(c), no = chapterNo(pos), name = no + ' — ' + title, sub = 'ACT ' + ROMAN[c.act] + ' · ' + c.world;
  if (opts.retry && G.checkpoint && G.checkpoint.ch === pos) G.waveTotal = G.checkpoint.waveTotal;
  if (c.kind === 'waves'){
    startLevel(c.level, { level: { ...LEVELS[c.level], ...c.arena, name, sub }, waves: c.waves, resume: !opts.fresh, retry: opts.retry, chapter: true, foeLook: c.foeLook, guests: c.guests && c.guests.filter(stands), coopGuest: !!opts.guest });   // (a story can dress the level's foes in its own uniform)
  } else {
    if (!opts.retry){ G.checkpoint = { idx: G.levelIdx, ch: pos, waveTotal: G.waveTotal, boss: false }; autosave('chapter'); }
    startMission(c.mission, 0, !!opts.guest, { retry: !!opts.retry, chapter: { name, sub, arena: c.arena, fresh: !!opts.fresh, guests: c.guests && c.guests.filter(stands), leaves: c.leaves, evacuees: c.evacuees, shipGone: !!c.shipGone, straight: run, from: run && runInState().from, harder: !!(c.harder && G.actTwo && c.harder === G.actTwo), kicker: no + ' · ' + title, clear: () => { const k = chapterAt(pos); return (k && k.lines && forHero(k.lines.clear, G.hero)) || null; }, done: chapterCleared } });
  }
  if (opts.guest){ G.coopGuest = true; G.coopWasGuest = true; G.coopJoin = false; setPhase(G.mission ? 'mission' : 'between', 0, { sync: true }); }
  if ((!opts.retry && !run) || opts.card) showCard(pos);
}
// after a death: the chapter again from its checkpoint (a wave chapter from its first wave, or the boss)
export function retryChapter(){ startChapter(G.chapter, { retry: true }); }
// RESTART CHAPTER (the pause and end screens): this chapter again from its opening, as it was first reached. The run stays
// where it is in the story, so CONTINUE CAMPAIGN still picks it up here (it used to start the whole campaign over)
export function restartChapter(){ startChapter(G.chapter); }
// a loaded save: back on its chapter, with the card to say where the story was. A save from before the chapters
// (it knew only the level) picks up on the chapter that opens that level.
export function resumeChapter(run){
  G.storyLed = false; G.actTwo = run.actTwo || null; G.storyHero = run.tale || null;   // (tale: a run of a shared story, Act IV's 'gate')
  const pos = run.chapter != null && run.chapter >= 0 ? run.chapter : CHAPTER_OF_LEVEL[run.idx] || 0;
  if (G.checkpoint && !(G.checkpoint.ch >= 0)) G.checkpoint.ch = pos;
  startChapter(pos, { retry: true, card: true });
}
// the field of a chapter already won, empty, with the hero back at its start: something to stand on (and to wipe from)
// while its close plays. Off a fresh page there is no map at all yet, and the hero stood in the black
function standOnField(c){
  if (!c) return;
  const def = c.kind === 'waves' ? null : missionById(c.mission) || MISSIONS.refuge;
  buildArena({ ...(def ? def.level : LEVELS[c.level]), ...c.arena });
  shared.opening.stop();   // (won already: nothing starts here, game/first-picture.js)
  const st = def && spreadDef(def).start, at = st ? { x: st[0], z: st[1] } : findClearSpawn(0, shared.arenaHalf * 0.5, CFG.player.radius + 1.0);
  playerPos().set(at.x, 0, at.z); G.yaw = player.faceYaw = st ? st[2] || 0 : Math.PI;
  player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0;
}
// a run saved as its chapter closed (it left for training from the unlock screen): the chapter stays won. Back at its
// close: the upgrade page it hadn't reached yet, then the road on to the next chapter (game/flow.js 'chapterdone')
export function resumeAtClose(run){
  G.storyLed = false; G.actTwo = run.actTwo || null; G.storyHero = run.tale || null;
  G.chapter = run.chapter; G.chapterClosed = run.chapter; G.quietDone = run.quiet ? run.chapter : null;   // (its quiet scene seen already: game/quiet.js)
  MUSIC.setAct((chapterAt(run.chapter) || {}).act, (chapterAt(run.chapter) || {}).id);
  refreshWorn();
  standOnField(chapterAt(run.chapter));
  setPhase('chapterdone', 0.4, { enter: true, why: 'resume at close' });
  askAtClose();   // (its choice, if the game was closed before it was made)
  showBanner('', 'BACK TO THE STORY', 1.6);
}
// a run that went home at the end of its chapter (game/go-home.js): nothing of that close is left to see, so on to the next one
export function resumeFromHome(run){
  G.storyLed = false; G.actTwo = run.actTwo || null; G.storyHero = run.tale || null;
  G.chapter = G.chapterClosed = G.quietDone = G.homeDone = run.chapter;
  if (run.chapter + 1 === actTwoAt() && !G.actTwo) standOnField(chapterAt(run.chapter));   // (the pick is asked over the field it was left from)
  nextChapter();
}
// co-op: a guest joins the host's campaign on its chapter, with the kit that far into a run earns
export function joinCampaign(pos, actTwo, wave, waveTotal){
  const gate = storyHero() === 'gate';   // Act IV: every story's kit at once, without the fanfare (game/gate.js)
  G.kitQuiet = gate;
  try {
    const tale = G.storyHero;
    startLevel(0);   // a full fresh setup (kit, build, stats)
    G.storyHero = tale; G.waveTotal = waveTotal; G.actTwo = actTwo || null;   // (the host's run: its order of chapters; G.storyHero is set with it, net/foes.js)
    startChapter(pos, { guest: true });
    if (!G.mission) G.wave = wave;
    if (gate) veteranKit(true);
  } finally { G.kitQuiet = false; }
  checkUnlocks();
}
// co-op guest: the host moved on to another chapter
export function followChapter(pos, actTwo){
  G.actTwo = actTwo || null;
  recordChapters(pos, true);   // the chapter played alongside the host
  const straight = runInDue() && pos === G.chapter + 1;   // (with the host, into a trial: game/run-in.js)
  if (!straight) holdPicture();   // (the place they leave, wiped off the next: world/doorway.js)
  startChapter(pos, { guest: true });
  if (!straight) showBanner('', 'THE HOST MOVES ON', 1.6);
}

// a mission chapter's last objective fell (a wave chapter's last wave is game/flow.js's): the clear's XP and second
// wind, the upgrade screen, then the next chapter. A co-op guest waits for the host to move the run on.
function chapterCleared(){
  const c = chapterAt(G.chapter);
  G.waveTotal += c?.steps ?? 1;   // a mission counts as a step deeper into the run (foes, store tiers and the Mando's gear follow it); `steps` when it stands for a level's waves
  // a mission standing in for a level's waves (Mustafar): the run is as far into that level as its waves would have taken it
  if (c && c.level != null && c.waves){ G.levelIdx = c.level; G.wave = c.waves[1]; }
  G.chapterClosed = G.chapter;   // what it hands out is shown at its close, and its closing page offers its powers (game/flow.js chapterClosed)
  chapterRewards();
  earnWavePoint();   // a mission chapter's skill point (game/upgrades.js), spent on the page that opens next
  storyBeat('clear', { afterCard: !!G.mission, brisk: true, tag: CALM_TAG });   // (a mission's closing words begin on its Chapter complete card: game/mission.js. The rest are said here)
  // a story whose last chapter is a mission (the trooper's broadcast): clearing it ends the campaign, as the last boss does
  if (c && !chapterAt(G.chapter + 1) && c.story !== 'six'){ victory(); return; }   // (Six's story isn't finished yet: its last chapter closes like any other, game/six-run.js)
  armRunIn();   // (does it walk straight into a trial? game/run-in.js)
  askAtClose();
  if (G.coopGuest){ checkUnlocks(1600, true); saveAtClose(); guestCalm(() => { if (!runInHolds()) openSkillTree(); }); return; }   // (its own save at the close: its progress, the host's run stays the host's)   // (after the host's calm, if it has one: game/aftermath.js; a guest's new powers show at the close too)
  // after a duel or a hold: a calm walk back to the rally point first (game/aftermath.js), then the voice's last word, the
  // upgrade screen and the road on (game/flow.js)
  if (!startCalm()) setPhase('chapterdone', 2.6);
  checkUnlocks(1600, true);   // the powers and forms this chapter hands over: their screens now, at its end (not as the next chapter opens)
  saveAtClose();   // the chapter won (its boss with it) is saved now, with what it handed over (game/autosave.js)
}
/* THE CHOICE A CHAPTER ENDS ON (game/choices.js) is asked right there, while what led up to it is still in front of you:
   once the closing words are said and the Chapter complete card is read. Everything else the close has to show waits for
   it (shared.askFirst): the pop-ups (net/foes.js holdPopups), the calm's marker and its exchange, which can then answer
   what was chosen (game/aftermath.js), and the upgrade page (game/flow.js 'chapterdone').
   Co-op: the host's card brings the guests theirs (askGuests). A guest holds its own close the same way until it has
   answered, or for ASK.guest quiet seconds when the host never asks; one left on its own by then asks itself. */
const ASK = { most: 20, guest: 30 };   // s: the longest the words and the last of the fight hold it back · how long a guest waits for the host's once nothing is being said or shown
let askT = 0;
export const BEFORE_CHOICE = {};   // choice id → a scene that comes before its card (game/pages.js): true for as long as the card has to wait
// (a scene that breaks is reported, and the card comes without it: it can't hold up the story)
let broke = -1;
function sceneFirst(id){
  if (!Object.hasOwn(BEFORE_CHOICE, id) || broke === shared.askN) return false;
  try { return BEFORE_CHOICE[id](); } catch(e){ broke = shared.askN; reportError(e); return false; }
}
export function askAtClose(){
  const c = chapterAt(G.chapter), ch = c && choiceAfter(c.story, c.id);
  shared.askFirst = ch ? ch.id : null; shared.askN = (shared.askN || 0) + 1; askT = 0;   // (askN: which close this is, for a scene that has been seen once in it)
}
// game/flow.js, once a frame of play
export function tickChoice(dt){
  const id = shared.askFirst;
  if (!id || cardUp()) return;
  if (G.chapter < 0 || G.chapterClosed !== G.chapter || answered(id)) return void choiceMade();   // (the run went elsewhere, or a guest's host went on without its pick)
  if (!G.coopGuest || !(commsBusy() || stageHolds() || inHand() || performance.now() < (shared.forgeT || 0))) askT += dt;   // (a guest counts only the quiet: the host can't ask before the closing words, the scenes after them and his own lightsaber are over)
  if (G.coopGuest){ if (askT > ASK.guest) choiceMade(); return; }   // (it comes with the host's: setOwnChoice below)
  if (!screenClear() || (askT < ASK.most && (coopRun.fight || commsBusy() || stageHolds()))) return;
  if (sceneFirst(id)) return;
  const ch = storyChoices(storyHero()).find(x => x.id === id);
  if (ch) showChoice(ch, choiceMade, false, true); else choiceMade();
}
function choiceMade(){
  shared.askFirst = null;
  if (shared.levelPhase === 'chapterdone') shared.phaseT = Math.max(shared.phaseT, 0.8);   // a breath, then what the chapter hands over
}
// the 'travel' beat ran out (game/flow.js): the next chapter, or Act II's pick when it's due
export function nextChapter(){
  const pos = G.chapter + 1;
  if (!chapterAt(pos)){ if (storyHero() === 'six') toBeContinued(); return; }
  // a story's choice that follows the chapter just cleared, if its close never got to ask it (askAtClose above)
  const done = chapterAt(G.chapter), choice = !G.coopGuest && done && choiceAfter(done.story, done.id, true);
  if (choice) return void showChoice(choice, nextChapter);
  // home, or straight on: asked aboard the ship, where the story has a home to go to (game/go-home.js, game/ship-trips.js)
  const next = pos === actTwoAt() && !G.actTwo ? null : chapterAt(pos);
  if (homeDue(done)) return void leaveBy(done, next, flyHome, () => { G.homeDone = G.chapter; nextChapter(); });
  if (hopBy(done, next, () => startChapter(pos))) return;
  if (pos === actTwoAt() && !G.actTwo) return void showPick(pos, recordChapters(pos));
  startChapter(pos);
}

// CROSSED OUT as far as it goes today (game/six-run.js): the run is kept at its close, so CONTINUE goes on from here when there is more
// (a party has it on every screen)
onTold('six:end', function last(){ if (!G.coopGuest) return; if (cardUp() || G.skillSelect || inHand()) return void setTimeout(last, 300); toBeContinued(); });
function toBeContinued(){ tell('six:end', 1); openCard(toBeContinuedCard(groupVote()), (go) => { closeCard(true); window.dispatchEvent(new CustomEvent('six-menu', { detail: go })); }); }

/* ---------- the chapter card ---------- */
const card = document.getElementById('chapcard');
let onGo = null;
export const cardUp = () => card.classList.contains('open');
function openCard(html, go){
  card.innerHTML = html;
  card.classList.add('open');
  window.dispatchEvent(new Event('chapcard-open'));   // (ui/menus.js lifts the pause screen if the card came up under it: a co-op host moved the run on)
  G.skillSelect = true;   // freezes the sim and keeps the pause screen away while the cursor is free (see ui/menus.js)
  G.cardUp = true;
  document.body.classList.add('chapcard-up');   // the fight's HUD stays hidden behind the card until it closes (styles/hud.css)
  onGo = go;
  document.getElementById('banner').style.opacity = '0';
  document.exitPointerLock();
  for (const b of card.querySelectorAll('[data-go]')) b.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); if (onGo) onGo(b.dataset.go); });
}
// shut the card (also the main menu's way out: quiet skips the pointer lock and the held banners)
export function closeCard(quiet){
  if (!cardUp()) return;
  card.classList.remove('open');
  G.cardUp = false; onGo = null;
  document.body.classList.remove('chapcard-up');
  if (G.skillSelect && !document.getElementById('skilltree').style.display.includes('flex')) G.skillSelect = false;
  if (quiet) return;
  if (!shared.lockFallback){ try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch(e){} }
  releaseUnlockBanners();
}
// redraw the open card in place (a group choice's count and result: game/group-choice.js)
function paintCard(html, go){
  if (!cardUp()) return openCard(html, go);
  card.innerHTML = html; onGo = go;
  for (const b of card.querySelectorAll('[data-go]')) b.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); if (onGo) onGo(b.dataset.go); });
}
const esc = (t) => String(t).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);
// 'GET THE CHILDREN OUT' reads Get the Children Out: easier on the eye than a line of capitals (VX-7 and ACT IV keep theirs)
const SMALL = /^(a|an|and|at|for|from|in|of|on|or|the|to|with)$/;
export const titled = (t) => String(t).split(' ').map((w, i, all) => /\d/.test(w) || /^[IVX]+$/.test(w) ? w
  : i && SMALL.test(w.toLowerCase()) && !/[.:]$/.test(all[i - 1]) ? w.toLowerCase()
  : w.toLowerCase().replace(/^([^a-z]*)([a-z])/, (_, p, c) => p + c.toUpperCase()).replace(/-([a-z])/g, (_, c) => '-' + c.toUpperCase())).join(' ');
// where this chapter sits in its act: a pip per chapter (cleared, this one, ahead)
function pips(act, pos){
  const mine = chapters().map((c, i) => [c, i]).filter(([c]) => c.act === act), at = mine.findIndex(([, i]) => i === pos) + 1;
  return '<span class="pips" role="img" aria-label="' + at + ' of ' + mine.length + ' in this act">' + mine.map(([, i]) => '<i class="' + (i < pos ? 'done' : i === pos ? 'now' : '') + '"></i>').join('') + '</span>';
}
// the key that begins, on the button itself: Space (or Enter), the pad's A (or MENU: engine/gamepad.js); nothing on a touch screen
const beginKey = () => '<span class="cc-key"><kbd class="kbonly">Space</kbd><kbd class="pg padonly" data-b="A">' + PAD_GLYPHS[pad.family].A + '</kbd></span>';
// NEW GAME+: the tier and this chapter's mutators, on a strip over the briefing (data/ngplus.js)
export function ngStrip(){
  if (!(G.ngPlus > 0)) return '';
  const muts = G.ngMuts.map(mutatorById).filter(Boolean);
  return '<div class="cc-ng"><b>' + esc(NG_WORDS.strip(G.ngPlus)) + '</b>' + muts.map(m => '<span style="color:' + m.col + '" title="' + esc(m.tip) + '">' + esc(m.name) + '<i>' + esc(m.tip) + '</i></span>').join('') + '</div>';
}
function head(c, pos){
  const era = eraLine(storyHero(), c.id);
  return ngStrip() + '<div class="cc-act">Act ' + ROMAN[c.act] + ' · ' + titled(chapterNo(pos)) + (c.trial ? ' · Trial' : '') + pips(c.act, pos) + '</div>' +
    '<h1 class="cc-title">' + esc(chapterTitle(c)) + '</h1><div class="cc-world">' + esc(titled(c.world)) + '</div>' + (era ? '<div class="cc-era">' + era + '</div>' : '');
}
function voice(lines, who){
  return '<div class="cc-voice"><div class="cc-who">' + esc(who || storyVoice(undefined, chapterAt(G.chapter))) + '</div>' + lines.map(l => '<p>' + esc(l) + '</p>').join('') + '</div>';
}
// WHAT TO DO: a mission chapter's objectives by their short titles (data/missions.js), numbered in the order they come, or a
// wave chapter's waves and its boss. Two legs of one job (both GET THE CRAWLER HOME) are one step here
function goals(c){
  const def = c.kind === 'mission' && MISSIONS[c.mission], said = (v) => typeof v === 'string' ? v : heroKey(v);   // (a mission's words are plain, or one per hero)
  const n = c.waves ? c.waves[1] - c.waves[0] : 0, L = LEVELS[c.level];
  const list = def ? def.objectives.map(o => said(o.title) || said(o.task)).filter((t, i, all) => t && t !== all[i - 1]).map(titled)
    : n ? ['Survive ' + n + ' wave' + (n === 1 ? '' : 's') + ' of enemies', ...(L && L.boss && c.waves[1] >= L.waves.length ? ['Defeat the boss'] : [])] : [];
  if (!list.length) return '';
  return '<section class="cc-goals"><h2>What to do</h2><ol>' + list.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol></section>';
}
// WHAT YOU EARN for it (game/chapter-pays.js): each power by name with what it does (data/reward-words.js), then parts, looks,
// and the rank XP with a rank it reaches
function pays(c, pos){
  const w = chapterPays(c, pos === chapters().length - 1), kit = REWARD_KIT[G.hero] || REWARD_KIT.jedi, unit = track().unit.toLowerCase().replace('xp', 'XP');
  const rows = [...w.rows, ...(w.parts.length ? [{ ico: 'wrench', nm: w.parts.length + ' new ' + kit.part + (w.parts.length === 1 ? '' : 's'), say: w.parts.join(', ') }] : []),
    ...(w.looks ? [{ ico: 'user', nm: w.looks + ' new look' + (w.looks === 1 ? '' : 's'), say: kit.looks }] : []),
    { ico: 'spark', nm: '+' + w.xp + ' ' + unit, say: w.rank ? 'Raises your rank to ' + titled(w.rank) : '' }];
  if (storyHero() === 'six'){ rows.length = w.rows.length; if (!rows.length) return ''; }   // (no ranks, parts or looks in it)
  return '<section class="cc-pays"><h2>What you earn</h2><ul>' + rows.map(r => '<li>' + svgIcon(r.ico) + '<b>' + esc(r.nm) + '</b>' + (r.say ? '<span>' + esc(r.say) + '</span>' : '') + '</li>').join('') + '</ul></section>';
}
// A MISSION YOU WALK INTO ALONE: who stays behind (data/apprentices.js ALONE)
function alone(c){ const s = c.kind === 'mission' && staysHome(c.mission); return s ? '<p class="cc-alone">' + esc(s) + '.</p>' : ''; }
// THE STORY, kept light: one line of it in view (keep: which), the rest of the voice's words and the scene between chapters
// (a `talk`: where, then who says what) folded under "MORE STORY" for whoever wants it. Act II's pick and a story's choice
// use it; a chapter's briefing says its one line plainly (showCard)
function lore(lines, who, opts = {}){
  const keep = opts.keep === 'last' ? lines.length - 1 : opts.keep || 0, t = opts.talk, said = t && t.lines && t.lines.length;
  const rest = lines.filter((l, i) => i !== keep);
  return '<div class="cc-scene"><div class="cc-who">' + esc(who) + '</div><p class="nar">' + esc(lines[keep] || '') + '</p>' +
    (rest.length || said ? '<details class="cc-more"><summary>MORE STORY</summary>' + rest.map(l => '<p class="nar">' + esc(l) + '</p>').join('') +
      (said ? '<div class="cc-talk">' + (t.where && t.where !== opts.world ? '<div class="cc-where">' + esc(t.where) + '</div>' : '') +
        t.lines.map(([w, say]) => '<p' + (w === 'YOU' ? ' class="you"' : '') + '><b>' + esc(w) + '</b><span>' + esc(say) + '</span></p>').join('') + '</div>' : '') +
      '</details>' : '') + '</div>';
}
// the briefing's BACK TO THE TEMPLE (citadel, covert, academy): the hero's own hub instead of the chapter, for now, in every act. Not for
// a co-op guest (it is the host's run). Its name is the hub's own (shared.hubHome, set by ui/menus.js: the two files load in a loop)
const hubWay = () => !G.coopGuest;
// THE BRIEFING, in the order somebody new asks: where am I, why, what do I do, what do I get. One line of the story, no box. The rest of the story isn't on the card (it would give
// away the opening scene's words): the chapter's talk is heard as it starts
export function showCard(pos){
  const c = chapterAt(pos), list = chapters();
  const opensAct = !c.prologue && (pos === 0 || list[pos - 1].act !== c.act || list[pos - 1].prologue);   // (a prologue is before the act: its opening line waits for chapter 1)
  const lines = [...(opensAct && pos !== actTwoAt() ? [actOpen(c.act)] : []), ...storyWords(forHero(c.brief, G.hero))];   // (Act II's opening line was on its pick)
  const line = lines[lines.length > 1 && opensAct && pos !== actTwoAt() ? 1 : 0];
  openCard('<div class="cc-inner cc-brief hero-' + G.hero + '">' + head(c, pos) +
    (line ? '<div class="cc-scene"><p class="nar"><b>' + esc(titled(storyVoice(undefined, c))) + ':</b> ' + esc(line) + '</p></div>' : '') + (c.recap ? gateRecapHtml() : '') +
    '<div class="cc-cols">' + goals(c) + pays(c, pos) + '</div>' + alone(c) +
    '<div class="cc-btns"><div class="btn primary go" data-go="1">' + (G.coopGuest ? 'READY' : 'BEGIN') + beginKey() + '</div>' +
    (hubWay() ? '<div class="btn cc-hub" data-go="hub">Back to ' + esc(shared.hubHome ? titled(shared.hubHome()).replace(/^The /, 'the ') : 'the hub') + '</div>' : '') + '</div></div>', (k) => {
      // THE WAY HOME between chapters: the run is kept where it stands (this chapter, not yet begun) and CONTINUE picks it up
      // here again (ui/menus.js 'chapcard-hub'; an event, as the two files load in a loop)
      if (k === 'hub'){ if (hubWay()) window.dispatchEvent(new Event('chapcard-hub')); return; }
      closeCard(); S.reward(1);
      // Act IV's veteran: the upgrade page first, its free pairs and its skill points (game/gate.js veteranKit)
      if (G.gateKitDue){ G.gateKitDue = false; setTimeout(() => { if (G.mode === 'play' && G.chapter === pos) openSkillTree(); }, 300); }
      playOpening(c.id, { k: c.prologue ? 'PROLOGUE' : chapterNo(pos) + ' · ACT ' + ROMAN[c.act], h: chapterTitle(c), p: c.world, e: eraLine(storyHero(), c.id) }, c.opening);   // the chapter's opening scene (game/cutscene.js)
      storyBeat('chapter');
      // the scene's talk, when the opening scene didn't stage it (G.talkStaged: game/cutscene.js): it plays on the comms strip as
      // the chapter gets going (the host's goes to a co-op guest too)
      if (!G.coopGuest && G.talkStaged !== c.id && c.talk && c.talk.lines) comms(c.talk.lines.map(([who, say]) => ({ who, say })));
    });
  resetScenes();   // a new visit to the chapter: its scenes play again
  MUSIC.unlockSting();
}
// sandboxOpened: clearing Act I just opened the sandbox, so the card says so
function showPick(pos, sandboxOpened){
  const c = chapterAt(pos);
  openCard('<div class="cc-inner hero-' + G.hero + '">' +
    '<div class="cc-act">ACT ' + ROMAN[c.act] + '</div><h1 class="cc-title">' + esc(actTitle(c.act)) + '</h1>' +
    lore([actOpen(c.act), ...(storyHero() === 'jedi' ? [JEDI_ACT_TWO_WARN] : []), 'Which first is yours to choose.'], storyVoice(undefined, chapterAt(G.chapter)), { keep: 'last' }) +
    (sandboxOpened ? '<div class="cc-unlock">★ SANDBOX UNLOCKED · try the foes and powers you have met so far, from the main menu</div>' : '') +
    '<div class="cc-pick">' + Object.keys(ACT_TWO).map(k => '<div class="cc-opt brk" data-go="' + k + '"><b>' + esc(actTwoLabel(k)) + '</b><span>' + esc(actTwoLine(k)) + '</span></div>').join('') + '</div>' +
    '</div>', (k) => { if (!ACT_TWO[k]) return; G.actTwo = k; S.reward(1); startChapter(pos); });
  MUSIC.unlockSting();
}
// A STORY'S CHOICE (game/choices.js): the question, who asks it and the two answers. A click picks (no Enter: it has to
// be meant). then: what follows once it's made (the chapter's close, or the epilogue). Each pick moves this player's own
// light and dark (game/alignment.js). In co-op it's a GROUP CHOICE (game/group-choice.js): everyone is asked at once
// (`own`: a guest's copy), the card waits for every pick, shows them all, and a roll settles a split. The winner is the
// story on every screen; the host saves it. `back`: the hero is back in hand after it (the pointer is taken back)
function showChoice(ch, then, own = false, back = own){
  const c = chapterAt(G.chapter), group = groupVote(), T = group && ch.together;   // (together: how it reads when there is more than one of you)
  if (!own){ askGuests(ch.id); openVote(ch.id); }
  const hint = group ? 'Everyone picks at once. If you differ, a roll decides the story. Your own pick moves your own ' + alignWords()
    : 'This choice stays with you for the rest of the story';
  // (one that is asked in play has only what is at stake to say for itself, when the objective it is asked in was skipped)
  askChoice({ kicker: 'ACT ' + ROMAN[c ? c.act : 2] + ' · ' + (group ? 'A GROUP CHOICE' : 'A CHOICE'), title: ch.title, lines: storyWords((T && T.lines) || ch.lines || [ch.stake]), who: ch.who || storyVoice(undefined, chapterAt(G.chapter)),
    options: T ? ch.options.map(q => T[q.key] ? { ...q, line: T[q.key] } : q) : ch.options, hint, keep: group, sided: true },
    (k) => {
      alignChoice(ch.id, k);   // (this player's own pick, whatever the group's comes to)
      const settle = (win) => {
        if (G.coopGuest){ askHeard(ch.id); choose(ch.id, win); if (cardUp()) closeCard(!back); if (then) then(); return; }   // (the host's run carries it too: net/foes.js)
        choose(ch.id, win);
        autosave('choice', { finished: ch.after === 'end' });   // (a story's last one is made with the campaign already won: game/summary.js recordWin)
        if (cardUp()) closeCard(!back);
        if (then) then();
      };
      if (group) castVote(ch, k, paintCard, settle); else settle(k);
    }, back);
}
const alignWords = () => { const W = wordsFor(G.hero); return W.light.toLowerCase() + ' and ' + W.dark.toLowerCase(); };
// a guest is asked the host's choice (game/alignment.js): its own card, its own meter
setOwnChoice((id) => {
  const ch = storyChoices(storyHero()).find(x => x.id === id), fate = !!ch && (!!LAST_BLOW.fates[id] || shared.sceneAsk === id);   // (the last boss's fate is asked while he kneels there, not after)
  if (!(fate || shared.askFirst ? screenClear() : choiceClear())) return false;   // (asked again next frame: game/alignment.js)
  if (ch && (fate || ch.after !== 'end') && !cardUp()) showChoice(ch, fate ? null : choiceMade, true);
});
/* THE LAST BOSS'S FATE is asked in the fight itself: he is on his knees, and the blow or the mercy is the answer
   (boss/last-blow.js), so campaignWon has no card left to ask it with.
     runEnds     this run's campaign is over once this chapter's boss is down
     fateChoice  the story's last choice, if it is about this boss and this is where it's made; null: only the blow
     settleFate  made alone, with a blade or without one: this player's own light and dark, the story, the save
     askFate     in co-op the group picks on its cards first (then done(answer)) */
export const runEnds = () => G.chapter >= 0 && storyHero() !== 'six' && !!chapterAt(G.chapter) && !chapterAt(G.chapter + 1);
export const fateChoice = (id) => (LAST_BLOW.fates[id] && ((runEnds() && storyChoices(storyHero()).find(ch => ch.after === 'end' && ch.id === id)) || (storyHero() === 'six' && sceneChoice(id)))) || null;   // (Six's story goes on past him: asked in the chapter he falls in)
export function settleFate(ch, key){ alignChoice(ch.id, key); choose(ch.id, key); autosave('choice', { finished: ch.after === 'end' }); }
/* and one that a chapter ends on can be answered in a scene of it, before its close comes to ask (game/dock.js): the choice, if
   it is this chapter's and still open; settled alone (settleFate's way); or put to the party over the scene (shared.sceneAsk) */
export const sceneChoice = (id) => { const c = G.chapter >= 0 && chapterAt(G.chapter); return c && !answered(id) && storyChoices(storyHero()).find(ch => ch.id === id && ch.after === c.id && stands(ch)) || null; };
export const settleChoice = settleFate;
// (answered by the time the screen is clear: a guest whose card came with the host's word for it, setOwnChoice below)
export function askInScene(ch, done){
  (function wait(){ if (shared.sceneAsk !== ch.id && shared.sceneAsk !== null) return; if (answered(ch.id)) return void done(answer(ch.id)); if (screenClear()) showChoice(ch, () => done(answer(ch.id)), false, true); else setTimeout(wait, 300); })();
}
export function askFate(ch, done){
  (function wait(){
    if (!shared.lastBlow) return;
    if (screenClear()) showChoice(ch, () => done(answer(ch.id)), false, true); else setTimeout(wait, 300);
  })();
}
/* A STORY'S CHOICE comes when the screen is clear: nothing else on it, no fade or loading screen, and no kill cam still on (a
   partner's shot of a boss's fall can run a moment longer than the host's). The one a chapter ends on comes ahead of the
   pop-ups (askAtClose above), and so does the last boss's fate, asked over him while the ones his fight earned are still held
   back. A last one that is about something else (Act IV's), which each screen asks after the boss, and a guest's copy of one
   that comes late, wait for the fight to be over, its closing card read and its pop-ups seen as well (a new power, a learned
   form, a found gun) */
const screenClear = () => G.mode === 'play' && !G.skillSelect && !G.cardUp && !G.cutscene && !G.paused && !killCamOn() && !doorFading() && !loadingNow();
const choiceClear = () => screenClear() && !coopRun.holdPopups && !stageHolds() && !abilityCardsPending() && !meditationPending() && !armoryPending();
function whenChoiceClear(fn){ (function wait(){ if (G.mode !== 'play' || choiceClear()) fn(); else setTimeout(wait, 300); })(); }   // (the last one each screen asks itself: campaignWon)
// ANY CHOICE CARD: the campaign's, and a side mission's (game/mission.js). onPick(key) once one is clicked; `resume`
// takes the pointer back after (in a fight), else the card closes quietly. `keep`: the card stays up after the pick (a
// group choice draws its count on it), `sided`: it counts for light or dark, so the answer has its own sound (ui/side-mark.js)
export function askChoice(q, onPick, resume = false){
  openCard('<div class="cc-inner cc-choice hero-' + G.hero + '">' +
    '<div class="cc-act">' + esc(q.kicker) + '</div><h1 class="cc-title">' + esc(q.title) + '</h1>' +
    lore(q.lines, q.who) +
    '<div class="cc-pick">' + q.options.map(o => '<div class="cc-opt brk' + (o.side ? ' al-' + o.side : '') + '" data-go="' + o.key + '">' + sideTag(o.side) + '<b>' + esc(o.label) + '</b><span>' + esc(o.line) + '</span></div>').join('') + '</div>' +
    '<div class="cc-hint">' + esc(q.hint || '') + '</div>' +
    '</div>', (k) => {
      if (!q.options.some(o => o.key === k)) return;
      if (!q.sided) S.reward(1); if (!q.keep) closeCard(!resume); onPick(k);
    });
  MUSIC.unlockSting();
}
// the epilogue's line under its number: what this run chose (LEDGER SAVED · ILSA SPARED…)
function choicesRecap(){
  const list = storyChoices(storyHero()).filter(ch => ch.options.length && stands(ch));
  return list.map(ch => { const o = ch.options.find(o => o.key === answer(ch.id)); return o ? o.label : ''; }).filter(Boolean).join(' · ');
}
// THE END: the last chapter's boss is down. The epilogue's card, then the victory screen (game/summary.js victory)
export function campaignWon(won){
  const then = () => { const [u] = G.mode === 'play' ? lastKeepsakes() : []; showUnlock(u, won); };   // (what the last chapter leaves in your hands, once its epilogue is read: game/keepsakes.js)
  storyBeat('epilogue');
  clearComms();
  G.slowmo = 1; G.slowmoT = 0;
  // the last page's music, through to the victory screen: a hard ending opens in minor (asked once the last choice is in)
  const card = () => { const s = storyHero(), hard = s === 'jedi' ? answer('ilsa') === 'struck' : s === 'trooper' ? answer('marshal') === 'ended' : s === 'gate' && answer('gate') === 'kept';
    MUSIC.ending(hard ? 'dark' : 'light'); if (G.mode === 'play') showEpilogue(then); else then(); };
  // a last look at the hero (game/cutscene.js), then the card. Each screen plays its own in co-op (both get here). A story's
  // last choice (the Jedi's: what becomes of Vexis) comes first; a co-op guest takes the host's
  // (and the three heroes' own are no scenes: you go there yourself. game/homecoming.js, game/dawn.js, game/docks.js)
  const scene = () => { if (storyHero() === 'jedi' && answer('cross') === 'went') return card();   // (it has just been played: data/knight-ends.js)
    if (homecoming(card) || dawn(card) || docks(card)) return; if (G.mode !== 'play' || !playScene('epilogue', { onDone: card, share: false, lines: lastWords() })) card(); };
  // (a co-op guest asks it too, on its own card: a group choice, game/group-choice.js). What becomes of the last boss was
  // settled over him, in the fight (fateChoice above)
  const last = G.coopGuest ? storyChoices(storyHero()).find(ch => ch.after === 'end' && !(LAST_BLOW.fates[ch.id] && answered(ch.id))) : choiceAfter(storyHero(), 'end');
  setTimeout(() => whenChoiceClear(() => { if (last && G.mode === 'play') showChoice(last, scene, !!G.coopGuest); else scene(); }), 1200);
}
function showEpilogue(then){
  const gate = storyHero() === 'gate';   // Act IV: one act, no pick (its words are this screen's own: game/gate.js)
  if (gate){   // its own card, carved in the gate's stone (game/gate.js, styles/gate.css)
    openCard(gateEpilogueHtml(choicesRecap()), () => { closeCard(true); then(); });
    return void MUSIC.unlockSting();
  }
  openCard('<div class="cc-inner hero-' + G.hero + '">' +
    '<div class="cc-act">' + (gate ? 'ACT IV · EPILOGUE' : 'EPILOGUE') + '</div><div class="cc-num">' + chapters().filter(c => !c.prologue).length + ' CHAPTERS' + (gate ? '' : ' · ' + esc(actTwoLabel(G.actTwo || 'lothal'))) +
    (choicesRecap() ? ' · ' + esc(choicesRecap()) : '') + '</div>' +
    '<h1 class="cc-title">' + esc(epilogueText('title')) + '</h1><div class="cc-world">' + esc(epilogueText('world')) + '</div>' +
    voice(epilogueText('lines')) +
    '<div class="cc-acts">' + (gate ? ['ACT IV'] : ['ACT I', 'ACT II', 'ACT III']).map((a, k) => '<div class="cc-done"><b>' + a + '</b> ' + esc(actTitle(gate ? 3 : k)) + '</div>').join('') + '</div>' +
    '<div class="cc-btns"><div class="btn primary go" data-go="1">CONTINUE</div></div>' +
    '<div class="cc-hint">Enter or click to continue</div></div>', () => { closeCard(true); then(); });
  MUSIC.unlockSting();
}

// Enter (or Space) takes the card's one button; the pick needs a click
window.addEventListener('keydown', (e) => {
  if (!cardUp() || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
  if (!card.querySelector('.go')) return;
  e.preventDefault(); e.stopPropagation();
  if (onGo) onGo('1');
}, true);
