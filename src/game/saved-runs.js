// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// READING THE SAVES: which campaign runs the slots hold, and which one the menu offers to go on with. Putting a run back and
// writing a slot is game/saves.js.
//
// LOAD ORDER: the menu draws itself (its CONTINUE, its ACT IV tile) as its own module loads, before game/saves.js has run:
// the two import each other the long way round. So this file imports only what never leads back to the menu (state, data),
// which puts it in before both, whatever imports what. Keep it that way: `npm run smoke:start` boots the game on every kind
// of save, from its source files and built.

import { G, asSix, recordOf } from '../state.js';
import { LEVELS } from '../data/levels.js';
import { chapterOrder, chapterNo, forHero, CHAPTER_OF_LEVEL } from '../data/campaign.js';
import { partyReady } from '../data/campaign-six.js';

export const SLOTS = 3;
export const AUTO = 'auto';   // the autosave's own slot (game/autosave.js): shown beside the three, loadable but never saved to by hand
export const slotKey = (i) => 'sw_save_' + i;
export const clone = (v) => v == null ? v : JSON.parse(JSON.stringify(v));
export function readSlot(i){
  try { const d = JSON.parse(localStorage.getItem(slotKey(i))); return d && d.v === 1 ? d : null; } catch(e){ return null; }
}

// a level's place, in its name
export const placeOf = (L) => (L && L.name.split('—').map(t => t.trim())[1]) || '';
// the chapters of a saved run, by its own answers (some are only there after one: data/campaign-six.js `when`)
export const orderOf = (run, hero = run.hero) => chapterOrder(run.actTwo, run.tale || hero, run.story || {});
// where a saved run's chapter is now: by its id (chapters a story adds later shift the positions), else by its place.
// A save from before the Jedi's own chapters (the prologue, Return to Jedha) counted only the shared ones.
export function runPos(run, hero = run.hero){
  if (!(run.chapter != null && run.chapter >= 0)) return CHAPTER_OF_LEVEL[run.idx] || 0;
  const list = orderOf(run, hero);
  let i = -1;
  if (run.chapterId) i = list.findIndex(c => c.id === run.chapterId);
  else if (hero === 'jedi'){ const old = list.filter(c => !c.story)[run.chapter]; i = old ? list.indexOf(old) : -1; }
  return i >= 0 ? i : run.chapter;
}
// the chapter a saved run plays next: its own, or the one after it when it was saved at its close
function nextPos(run, hero = run.hero){
  const pos = runPos(run, hero);
  return run.closed && orderOf(run, hero)[pos + 1] ? pos + 1 : pos;
}
// …as its id in the story ('hoth')
export function nextId(run){ const c = run && orderOf(run)[nextPos(run)]; return c ? c.id : null; }
// a loaded save's run waits on the menu (G.resumeRun) until BEGIN picks it up, as long as the same hero is picked
// (Six and the Jedi share a body, so a run's hero is 'jedi' for both: CROSSED OUT's is Six's alone, every other one the Jedi's)
const mineRun = (run) => run.hero === G.hero && (run.tale === 'six') === asSix();
const ownTale = (hero) => hero === 'jedi' && asSix() ? 'six' : null;   // (the story of a hero's own, as its runs name it)
export function canResume(){ return !!(G.resumeRun && mineRun(G.resumeRun)); }
export const resumeLabel = () => savedChapter(G.resumeRun, G.hero);
// the chapter BEGIN / CONTINUE CAMPAIGN plays next for the hero in hand: the saved run's, or the story's first
// (the ship's helm puts it up as NEXT IN YOUR STORY and jumps to its world: ui/galaxy-ui.js)
export function nextChapter(){
  const run = canResume() ? G.resumeRun : null;
  const list = run ? orderOf(run) : chapterOrder(null, recordOf()), pos = run ? nextPos(run) : 0;
  return list[pos] ? { c: list[pos], no: chapterNo(pos, list), resume: !!run } : null;
}
// 'ACT II · CH 6' for the saved run the menu would continue (the campaign tile)
export function resumeProgress(){
  const run = G.resumeRun; if (!run) return '';
  const pos = nextPos(run), list = orderOf(run), c = list[pos];
  return c ? (run.ng > 0 ? 'NG+ ' + ['', 'I', 'II', 'III'][run.ng] + ' · ' : '') + 'ACT ' + ['I', 'II', 'III', 'IV'][c.act] + ' · ' + chapterNo(pos, list).replace('CHAPTER', 'CH') : '';
}
// THE RUN WAITING ON THE MENU, per hero: on launch the newest saved campaign run (any slot, the autosave included) is put
// back on the menu, with its hero picked, so CONTINUE CAMPAIGN is the title screen's default; switching hero there swaps in
// that hero's own newest run (a run set aside by the switch comes back when its hero is picked again). Saves from before
// the last NEW GAME are left for LOAD GAME (the slots are kept, but a fresh start shouldn't offer their runs).
export const NEWGAME_AT = 'sw_newgame_at';
const parked = {};
/* EVERY RUN UNDER WAY KEEPS ITS PLACE. A hero can be partway through their own story and through Act IV at once, and so can the
   others; a slot holds one run. So the autosave carries them all beside it: `kept`, one { hero, run, at } for each hero's story
   and each hero's Act IV, `at` the last time that run was played (a save made elsewhere doesn't move it). It is written by
   game/saves.js writeSlot, and a won campaign takes its own away. An autosave from before this holds only the one */
export const runKey = (hero, tale) => hero + (tale ? ':' + tale : '');
export function keptRuns(d = readSlot(AUTO)){
  if (!d) return {};
  if (d.kept) return { ...d.kept };
  return d.run ? { [runKey(d.hero, d.run.tale)]: { hero: d.hero, run: d.run, at: d.at || 0 } } : {};
}
// every saved run: { hero, run, at, away } (away: carried by a save made somewhere else, so `at` isn't when it was played)
function savedRuns(){
  let since = 0; try { since = +localStorage.getItem(NEWGAME_AT) || 0; } catch(e){}
  const out = [];
  for (const i of [AUTO, ...Array.from({ length: SLOTS }, (_, k) => k)]){
    const d = readSlot(i); if (!d) continue;
    if (d.run) out.push({ hero: d.hero, run: d.run, at: d.at || 0, away: !!d.away });
    if (i === AUTO) for (const k of Object.values(keptRuns(d))) out.push({ hero: k.hero, run: k.run, at: k.at || 0, away: false });
  }
  return out.filter(r => r.at >= since);
}
// when a hero's story (or, with tale 'gate', their Act IV) was last played; 0: never, or before the last NEW GAME
export const playedAt = (hero, tale = ownTale(hero)) => Math.max(0, ...savedRuns().filter(r => !r.away && r.hero === hero && (r.run.tale || null) === tale).map(r => r.at));
// tale: Act IV's runs ('gate') are kept apart from the stories' (the STORY tiles each continue their own)
export function latestRun(hero, tale = ownTale(hero)){
  let best = null;
  for (const r of savedRuns()){
    if ((hero && r.hero !== hero) || (r.run.tale || null) !== tale) continue;
    if (!best || r.at > best.at) best = r;
  }
  return best ? { ...clone(best.run), hero: best.hero } : null;
}
// ACT IV's run for the hero in hand: the one a loaded save put on the menu, else the newest saved
export const gateRun = () => asSix() ? null : canResume() && G.resumeRun.tale === 'gate' ? G.resumeRun : latestRun(G.hero, 'gate');
// CROSSED OUT's run (game/six-run.js), whoever is in hand
export const sixSaved = () => G.resumeRun && G.resumeRun.tale === 'six' ? G.resumeRun : parked.six || latestRun('jedi', 'six');
export const letSixGo = () => { delete parked.six; if (G.resumeRun && G.resumeRun.tale === 'six') G.resumeRun = null; };
// is there no more of it to play?
export const sixOver = (run = sixSaved()) => !!run && !!run.closed && !orderOf(run)[nextPos(run) + 1] && nextPos(run) === run.chapter;
// CO-OP: is the chapter it goes on from one that a party can play? (data/campaign-six.js partyReady; the ones before it are for one player)
export const sixHostable = (run = sixSaved()) => !!run && !sixOver(run) && partyReady(orderOf(run)[nextPos(run)]);
// …and is it what this hero was last playing? (then it is what CONTINUE and the hub's tables offer first, ahead of a story under way)
export const gateNext = () => !!gateRun() && (!latestRun(G.hero) || playedAt(G.hero, 'gate') > playedAt(G.hero));
// THE FURTHEST STORY RUN for a hero (the title screen's CONTINUE): of the runs saved since the last NEW GAME, and the one
// waiting on the menu, the one furthest into the campaign. A higher NEW GAME+ tier is further on; then the later chapter;
// a tie goes to the run on the menu, then the newest save
export function furthestRun(hero = G.hero){
  let best = null, bestKey = null;
  const consider = (run, at) => {
    if (!run || (run.tale || null) !== ownTale(hero)) return;   // (Act IV's runs are its own: the gate tile)
    const key = [run.ng | 0, nextPos(run, hero), at];
    const k = bestKey ? key.findIndex((v, j) => v !== bestKey[j]) : 0;
    if (!best || (k >= 0 && key[k] > bestKey[k])){ best = run; bestKey = key; }
  };
  if (G.resumeRun && G.resumeRun.hero === hero) consider(G.resumeRun, Infinity);
  if (parked[recordOf(hero)]) consider(parked[recordOf(hero)], Infinity);   // (set aside by a switch of hero on the menu)
  for (const r of savedRuns()) if (r.hero === hero) consider({ ...clone(r.run), hero }, r.at);
  return best;
}
export function followHero(){
  if (canResume()) return;
  if (G.resumeRun) parked[G.resumeRun.tale === 'six' ? 'six' : G.resumeRun.hero] = G.resumeRun;
  G.resumeRun = parked[recordOf()] || latestRun(G.hero);
  delete parked[recordOf()];
}
export function clearParked(){ for (const k in parked) delete parked[k]; }
export const hasSaves = () => { for (const i of [0, 1, 2, AUTO]) if (readSlot(i)) return true; return false; };
// 'CHAPTER 3 · THE LAST EVACUATION' for a saved run, without starting it
export function savedChapter(run, hero){
  const pos = nextPos(run, hero), list = orderOf(run, hero), c = list[pos];
  return c ? chapterNo(pos, list) + ' · ' + forHero(c.title, hero) : 'LEVEL ' + (run.idx + 1) + ' · ' + placeOf(LEVELS[run.idx]);
}
