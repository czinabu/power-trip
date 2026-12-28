// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// READING THE SAVES: which campaign runs the slots hold, and which one the menu offers to go on with. Putting a run back and
// writing a slot is game/saves.js.
//
// LOAD ORDER: the menu draws itself (its CONTINUE, its ACT IV tile) as its own module loads, before game/saves.js has run:
// the two import each other the long way round. So this file imports only what never leads back to the menu (state, data),
// which puts it in before both, whatever imports what. Keep it that way: `npm run smoke:start` boots the game on every kind
// of save, from its source files and built.

import { G } from '../state.js';
import { LEVELS } from '../data/levels.js';
import { chapterOrder, chapterNo, forHero, CHAPTER_OF_LEVEL } from '../data/campaign.js';

export const SLOTS = 3;
export const AUTO = 'auto';   // the autosave's own slot (game/autosave.js): shown beside the three, loadable but never saved to by hand
export const slotKey = (i) => 'sw_save_' + i;
export const clone = (v) => v == null ? v : JSON.parse(JSON.stringify(v));
export function readSlot(i){
  try { const d = JSON.parse(localStorage.getItem(slotKey(i))); return d && d.v === 1 ? d : null; } catch(e){ return null; }
}

// a level's place, in its name
export const placeOf = (L) => (L && L.name.split('—').map(t => t.trim())[1]) || '';
// where a saved run's chapter is now: by its id (chapters a story adds later shift the positions), else by its place.
// A save from before the Jedi's own chapters (the prologue, Return to Jedha) counted only the shared ones.
export function runPos(run, hero = run.hero){
  if (!(run.chapter != null && run.chapter >= 0)) return CHAPTER_OF_LEVEL[run.idx] || 0;
  const list = chapterOrder(run.actTwo, run.tale || hero);
  let i = -1;
  if (run.chapterId) i = list.findIndex(c => c.id === run.chapterId);
  else if (hero === 'jedi'){ const old = list.filter(c => !c.story)[run.chapter]; i = old ? list.indexOf(old) : -1; }
  return i >= 0 ? i : run.chapter;
}
// the chapter a saved run plays next: its own, or the one after it when it was saved at its close
function nextPos(run, hero = run.hero){
  const pos = runPos(run, hero);
  return run.closed && chapterOrder(run.actTwo, run.tale || hero)[pos + 1] ? pos + 1 : pos;
}
// …as its id in the story ('hoth')
export function nextId(run){ const c = run && chapterOrder(run.actTwo, run.tale || run.hero)[nextPos(run)]; return c ? c.id : null; }
// a loaded save's run waits on the menu (G.resumeRun) until BEGIN picks it up, as long as the same hero is picked
export function canResume(){ return !!(G.resumeRun && G.resumeRun.hero === G.hero); }
export const resumeLabel = () => savedChapter(G.resumeRun, G.hero);
// the chapter BEGIN / CONTINUE CAMPAIGN plays next for the hero in hand: the saved run's, or the story's first
// (the ship's helm puts it up as NEXT IN YOUR STORY and jumps to its world: ui/galaxy-ui.js)
export function nextChapter(){
  const run = canResume() ? G.resumeRun : null;
  const list = run ? chapterOrder(run.actTwo, run.tale || run.hero) : chapterOrder(null, G.hero), pos = run ? nextPos(run) : 0;
  return list[pos] ? { c: list[pos], no: chapterNo(pos, list), resume: !!run } : null;
}
// 'ACT II · CH 6' for the saved run the menu would continue (the campaign tile)
export function resumeProgress(){
  const run = G.resumeRun; if (!run) return '';
  const pos = nextPos(run), list = chapterOrder(run.actTwo, run.tale || run.hero), c = list[pos];
  return c ? (run.ng > 0 ? 'NG+ ' + ['', 'I', 'II', 'III'][run.ng] + ' · ' : '') + 'ACT ' + ['I', 'II', 'III', 'IV'][c.act] + ' · ' + chapterNo(pos, list).replace('CHAPTER', 'CH') : '';
}
// THE RUN WAITING ON THE MENU, per hero: on launch the newest saved campaign run (any slot, the autosave included) is put
// back on the menu, with its hero picked, so CONTINUE CAMPAIGN is the title screen's default; switching hero there swaps in
// that hero's own newest run (a run set aside by the switch comes back when its hero is picked again). Saves from before
// the last NEW GAME are left for LOAD GAME (the slots are kept, but a fresh start shouldn't offer their runs).
export const NEWGAME_AT = 'sw_newgame_at';
const parked = {};
// tale: Act IV's runs ('gate') are kept apart from the stories' (the STORY tiles each continue their own)
export function latestRun(hero, tale = null){
  let since = 0; try { since = +localStorage.getItem(NEWGAME_AT) || 0; } catch(e){}
  let best = null;
  for (const i of [AUTO, ...Array.from({ length: SLOTS }, (_, k) => k)]){
    const d = readSlot(i);
    if (!d || !d.run || (d.at || 0) < since || (hero && d.hero !== hero) || (d.run.tale || null) !== tale) continue;
    if (!best || (d.at || 0) > (best.at || 0)) best = d;
  }
  return best ? { ...clone(best.run), hero: best.hero } : null;
}
// THE FURTHEST STORY RUN for a hero (the title screen's CONTINUE): of the runs saved since the last NEW GAME, and the one
// waiting on the menu, the one furthest into the campaign. A higher NEW GAME+ tier is further on; then the later chapter;
// a tie goes to the run on the menu, then the newest save
export function furthestRun(hero = G.hero){
  let since = 0; try { since = +localStorage.getItem(NEWGAME_AT) || 0; } catch(e){}
  let best = null, bestKey = null;
  const consider = (run, at) => {
    if (!run || run.tale) return;   // (Act IV's runs are its own: the gate tile)
    const key = [run.ng | 0, nextPos(run, hero), at];
    const k = bestKey ? key.findIndex((v, j) => v !== bestKey[j]) : 0;
    if (!best || (k >= 0 && key[k] > bestKey[k])){ best = run; bestKey = key; }
  };
  if (G.resumeRun && G.resumeRun.hero === hero) consider(G.resumeRun, Infinity);
  if (parked[hero]) consider(parked[hero], Infinity);   // (set aside by a switch of hero on the menu)
  for (const i of [AUTO, ...Array.from({ length: SLOTS }, (_, k) => k)]){
    const d = readSlot(i);
    if (!d || !d.run || (d.at || 0) < since || d.hero !== hero) continue;
    consider({ ...clone(d.run), hero }, d.at || 0);
  }
  return best;
}
export function followHero(){
  if (canResume()) return;
  if (G.resumeRun) parked[G.resumeRun.hero] = G.resumeRun;
  G.resumeRun = parked[G.hero] || latestRun(G.hero);
  delete parked[G.hero];
}
export function clearParked(){ for (const k in parked) delete parked[k]; }
export const hasSaves = () => { for (const i of [0, 1, 2, AUTO]) if (readSlot(i)) return true; return false; };
// 'CHAPTER 3 · THE LAST EVACUATION' for a saved run, without starting it
export function savedChapter(run, hero){
  const pos = nextPos(run, hero), list = chapterOrder(run.actTwo, run.tale || hero), c = list[pos];
  return c ? chapterNo(pos, list) + ' · ' + forHero(c.title, hero) : 'LEVEL ' + (run.idx + 1) + ' · ' + placeOf(LEVELS[run.idx]);
}
