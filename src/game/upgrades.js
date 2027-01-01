// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LEARN BY DOING: what a run earns in the fight itself, without stopping it.
//  · MASTERY — every power you own ranks up from using it in a fight (data/mastery.js `uses`). No XP, no screen: a
//    small note in the corner names what changed.
//  · SKILL POINTS — the story pays one each time the XP for it is in, each dearer than the last (pointCost: kills, clears, parries and the rest all count);
//    survival pays one per wave cleared. A point is only noted mid-fight; it is spent on the upgrade page
//    (ui/store-ui.js), which opens once at a chapter's close (every SURVIVAL_EVERY waves in survival).

import { pushPopup } from '../ui/popups.js';
import { S } from '../audio/sfx.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { G, shared, enemies, isGunner, bossUp } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { masterySet, masteryRank } from '../data/mastery.js';
import { FORM_MASTERY, FORM_RANKS, formRank, noteBestRank, bestRanks, forceShare } from '../data/force-level.js';
import { STANCES } from '../data/stances.js';
import { noteFormRank, notePowerRank } from './profile.js';
import { practiceOf, notePractice, flushPractice, keepMost } from './practice.js';
import { pathFight, pathCast } from './jedi-path.js';

export const SURVIVAL_EVERY = 3;     // survival: the upgrade page opens every 3rd wave cleared
const RANK_NUM = ['', 'I', 'II', 'III'];

// the training grounds and the sandbox hand powers out; every real fight (campaign, survival, missions, co-op) teaches
const learning = () => G.mode === 'play' && !G.training && !G.sandbox && !G.hub;
// a cast only teaches when there is something to use it on
function inFight(){
  if (bossUp()) return true;
  for (const e of enemies) if (!e.dead && !e.t.beast && !e.converted) return true;
  return false;
}

/* ---------------- corner notes ----------------
   One at a time, through the pop-up queue (ui/popups.js): a reward note waits for a lull and the same note twice is one;
   a first-sighting foe tip ('foe') is about the fight in hand, so it goes first and doesn't wait for the lull. */
let toastWrap = null;
function cornerNote(head, line, kind){
  if (!toastWrap) toastWrap = document.getElementById('uptoasts');
  if (!toastWrap) return () => {};
  const t = document.createElement('div');
  t.className = 'uptoast ' + (kind || '');
  t.innerHTML = '<b></b><span></span>';
  t.firstChild.textContent = head; t.lastChild.textContent = line || '';
  toastWrap.appendChild(t);
  return () => { t.classList.add('out'); setTimeout(() => t.remove(), 600); };
}
export function upToast(head, line, kind){
  pushPopup({ kind: kind === 'foe' ? 'info' : 'reward', key: kind === 'sp' ? 'sp' : 'n:' + head, dur: 4.2,
    show(){ return cornerNote(this.head, this.line, kind); }, head, line });   // (a later skill-point note replaces the waiting one: it has the count)
}

// first-sighting foe tips: kept to a sentence (the queue shows them one at a time, so a mixed wave never stacks them)
export function foeTipToast(head, line){
  upToast(head, (line || '').split(/(?<=[.!?]) /)[0], 'foe');
}

/* ---------------- mastery by use ---------------- */
const masteryOf = (id) => masterySet().find(m => m.id === id);
// rank II also waits for its `r2` wave, so an early power still can't be maxed in the first level. Away from the campaign
// this hero's own story counts as waves fought (a lone mission and a zone have none of their own)
const rankOpen = (m, rank) => rank < 1 || m.r2 == null || (G.waveTotal || 0) >= m.r2 || (!(G.chapter >= 0) && (G.storyDepth || 0) >= m.r2);
/* ONE HERO, ONE PRACTICE (game/practice.js): a run starts, or is loaded, with every rank and all the practice this hero has
   earned in any mode. Which powers and forms are in hand is the mode's to say (game/flow.js checkUnlocks): a rank only
   shows once its power is */
export function bringPractice(){
  flushPractice();
  const b = practiceOf(G.hero);
  G.mastery = keepMost(G.mastery || {}, b.power);
  G.masteryUse = keepMost(G.masteryUse || {}, b.powerUse);
  if (isGunner()) return;
  G.formRank = keepMost(G.formRank || {}, bestRanks());
  G.formUse = keepMost(G.formUse || {}, b.formUse);
  for (const id in G.formRank) if (G.formRank[id] > 0) G.formUse[id] = Math.max(G.formUse[id] || 0, FORM_RANKS.need[Math.min(3, G.formRank[id]) - 1]);   // (a rank from before the record: its practice was done)
}
export function masteryUses(id){ return (G.masteryUse && G.masteryUse[id]) || 0; }
// how far the next rank is: { need, have, open } (need is the total uses that rank asks for), or null when maxed
export function masteryNext(m){
  const r = masteryRank(m.id);
  if (r >= m.ranks.length) return null;
  return { rank: r, need: m.uses[r], have: Math.min(masteryUses(m.id), m.uses[r]), open: rankOpen(m, r) };
}
function rankUp(m){
  const r = masteryRank(m.id);
  if (!G.mastery) G.mastery = {};
  G.mastery[m.id] = r + 1;
  keepMost(practiceOf(G.hero).power, { [m.id]: r + 1 }); notePractice(G.hero, true);
  const pp = playerPos();
  floater(pp, m.nm + ' ' + RANK_NUM[r + 1], '#ffd24a');
  burst(pp.clone().setY(1.6), 0xffd24a, 12, 5, 4);
  S.reward(r + 1 >= m.ranks.length ? 2 : 1);
  upToast(m.nm + ' MASTERED ' + RANK_NUM[r + 1], m.ranks[r].ds, 'mast');
  notePowerRank();   // (rank XP for your profile: game/profile.js)
  if (powerRankHook) powerRankHook(m.id, r + 1);   // (a rank can open something: Force Pull's rank I, the Grasp, player/jedi/grasp.js)
}
let powerRankHook = null;
export const onPowerRank = (fn) => { powerRankHook = fn; };
function settle(m){
  const n = masteryNext(m);
  if (n && n.open && masteryUses(m.id) >= n.need){ rankUp(m); settle(m); }
}
// a power was used (player/jedi/force.js, player/mando/gadgets.js …). id is its mastery id (data/mastery.js)
export function trainAbility(id){
  pathCast();   // (a Sentinel's next cut: game/jedi-path.js)
  if (!learning() || !inFight()) return;
  trainForm('cast', { id });   // (Niman's signature: a power cast in the fight)
  const m = masteryOf(id);
  if (!m || !m.owned() || !masteryNext(m)) return;
  if (!G.masteryUse) G.masteryUse = {};
  G.masteryUse[id] = masteryUses(id) + 1;
  keepMost(practiceOf(G.hero).powerUse, { [id]: G.masteryUse[id] }); notePractice(G.hero);
  settle(m);
}
// a held power (the flamethrower) teaches by the second it spends on foes
let heldT = {};
export function trainHeld(id, dt){
  heldT[id] = (heldT[id] || 0) + dt;
  if (heldT[id] >= 1){ heldT[id] -= 1; trainAbility(id); }
}
// a rank II that was earned before its wave opened lands as soon as it does (called at each wave clear)
export function settleMastery(){
  for (const m of masterySet()) if (m.owned()) settle(m);
  if (!isGunner() && G.formUse) for (const id in G.formUse) settleForm(id);
}

/* ---------------- form mastery by use (data/force-level.js) ---------------- */
// what a moment of the fight is worth to the form in hand: a cut that lands 1, a kill 2 more, a block, parry or deflect 1;
// the form's signature (FORM_MASTERY sig) 2 more on top. kind: hit | kill | parries | blocks | deflects | cast
const SIG = {
  finisher: (k, c) => !!c.finisher,
  blade:    (k, c) => !!c.blade,
  guard:    (k) => k === 'parries' || k === 'blocks' || k === 'deflects',
  deflect:  (k) => k === 'deflects',
  air:      (k, c) => !!(c.air || c.backLine),
  heavy:    (k, c) => !!(c.heavy || c.finisher),
  cast:     (k) => k === 'cast',
};
export function trainForm(kind, ctx = {}){
  if (isGunner() || !learning() || !inFight()) return;
  pathFight(kind, ctx);   // GUARDIAN, CONSULAR, SENTINEL: every moment of the fight leans the Jedi one way (game/jedi-path.js)
  const id = G.stance, m = FORM_MASTERY[id];
  if (!m || kind === 'dodges') return;
  const r = formRank(id);
  if (r >= 3) return;
  const sig = SIG[m.sig] && SIG[m.sig](kind, ctx);
  if (kind === 'cast' && !sig) return;   // a cast only counts for the form that is built on it
  const pts = (kind === 'kill' ? 3 : 1) + (sig ? 2 : 0);
  G.formUse = G.formUse || {}; G.formSince = G.formSince || {};
  if (G.formSince[id] == null) G.formSince[id] = G.waveTotal || 0;   // practice starts the first time it is used
  G.formUse[id] = (G.formUse[id] || 0) + pts;
  keepMost(practiceOf(G.hero).formUse, { [id]: G.formUse[id] }); notePractice(G.hero);
  settleForm(id);
}
// practice is in but the form is too new to this run: only where a run has stages to wait for (the campaign and survival; a
// lone mission and a zone never move on a stage, so there the practice alone decides)
export const formWaits = (id, r = formRank(id)) => (G.chapter >= 0 || G.endless || !(G.mission || G.zone)) && (G.waveTotal || 0) < ((G.formSince && G.formSince[id]) || 0) + FORM_RANKS.gap * (r + 1);
// a rank lands once its practice is in and its stages have passed (also checked at each wave clear: settleMastery)
function settleForm(id){
  const r = formRank(id), m = FORM_MASTERY[id];
  if (!m || r >= 3) return;
  if ((G.formUse && G.formUse[id] || 0) < FORM_RANKS.need[r]) return;
  if (formWaits(id, r)) return;
  G.formRank = G.formRank || {};
  G.formRank[id] = r + 1;
  noteBestRank(id, r + 1);
  const nm = STANCES[id].name.split(' —')[0], pp = playerPos();
  floater(pp, nm + ' ' + FORM_RANKS.names[r + 1], '#ffd24a');
  burst(pp.clone().setY(1.6), 0xffd24a, 14, 5, 4);
  S.reward(r + 1 >= 3 ? 2 : 1);
  upToast(nm + ' · ' + FORM_RANKS.names[r + 1], m.lines.slice(0, 2).join(' · ') + ' · Force share ' + Math.round(forceShare(id) * 100) + '%', 'mast');
  formRankHook && formRankHook();
  noteFormRank();   // (rank XP for your profile: game/profile.js)
}
let formRankHook = null;   // the stance strip redraws its stars (player/jedi/stance.js)
export const onFormRank = (fn) => { formRankHook = fn; };

/* ---------------- skill points ---------------- */
// the story campaign: XP earned turns into skill points, the one thing its upgrade page spends (powers
// come with the chapters, data/store.js). Survival (and the old level-by-level run) pays a point per wave cleared
// instead and keeps XP as a currency of its own (abilities and survival powers).
// THE PACE: point n costs base + step × n XP, so a story ends on about 13 to 16 points: 3 or 4 when Act I closes, about 10
// by Mustafar. (A flat 500 paid 43 to 61, more than the tree holds, and left the foes behind: docs/development.md.)
export const POINT_COST = { base: 700, step: 125 };
export const pointCost = (n) => POINT_COST.base + POINT_COST.step * n;
export const storyRun = () => G.chapter >= 0 && !G.training && !G.sandbox;
// G.xpPoints: how many this run's XP has paid for; G.xpPaid: the XP that went into them
export function nextPointCost(){ return pointCost((G.xpPoints || 0) + 1); }
export function xpTowardPoint(){ return Math.max(0, (G.xpEarned || 0) - (G.xpPaid || 0)); }
// a saved run put back (game/saves.js). One from when a point cost a flat 500 keeps every point it has, and how far it was to
// the next; one from before XP paid in points at all starts counting from here
export function restorePoints(run){
  const earned = G.xpEarned || 0;
  G.xpPoints = run.xpPoints != null ? run.xpPoints : (run.skillPoints || 0) + (run.skillSpent || 0);
  G.xpPaid = run.xpPaid != null ? run.xpPaid : run.xpPoints != null ? Math.min(earned, run.xpPoints * 500) : earned;
}
// progression.js gainXp, after every payout
export function xpPointCheck(){
  if (!storyRun() || G.mode !== 'play') return;
  let won = 0;
  while (xpTowardPoint() >= nextPointCost()){ G.xpPaid = (G.xpPaid || 0) + nextPointCost(); G.xpPoints = (G.xpPoints || 0) + 1; won++; }
  if (!won) return;
  G.skillPoints = (G.skillPoints || 0) + won;
  const sp = G.skillPoints;
  upToast(sp > 1 ? sp + ' TRAINING POINTS READY' : 'TRAINING POINT READY', 'Spend ' + (sp > 1 ? 'them' : 'it') + ' when the chapter ends', 'sp');
}
// one wave cleared: outside the story it pays a point (survival also owes a boon pick); everywhere it settles mastery
export function earnWavePoint(){
  if (!storyRun()) G.skillPoints = (G.skillPoints || 0) + 1;
  if (G.endless) G.boonsOwed = (G.boonsOwed || 0) + 1;
  settleMastery();
  return G.skillPoints;
}
// survival, between the pages: say what the clear earned
export function noteWavePoint(){
  if (storyRun()) return;
  const sp = G.skillPoints || 0;
  upToast(sp > 1 ? sp + ' TRAINING POINTS READY' : 'TRAINING POINT READY', !G.endless ? 'Spend ' + (sp > 1 ? 'them' : 'it') + ' when the area is cleared'
    : 'Spend ' + (sp > 1 ? 'them' : 'it') + ' after wave ' + (Math.ceil(((G.endlessWave || 0) + 1) / SURVIVAL_EVERY) * SURVIVAL_EVERY), 'sp');
}
// a fresh run
export function resetUpgrades(){ G.masteryUse = {}; G.xpPoints = 0; G.xpPaid = 0; G.boonsOwed = 0; G.profClosed = {}; heldT = {}; }
