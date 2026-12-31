// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A HERO HAS PRACTISED, once per save file: every mode reads it as a run starts and adds to it as they fight, so a
// power mastered in survival is mastered in a mission, the hub and the story too, and practice part of the way to a rank
// is never lost with the run it was earned in (game/upgrades.js bringPractice and the train* calls).
//
//   sw_practice_<hero>  { v, power: { id: rank }, powerUse: { id: uses }, formUse: { id: points }, unlocked, formFork }
//
// A form's best rank keeps its own older key (data/force-level.js bestRanks). A save from before this record starts it from
// its saved campaign runs, newest first: their ranks and practice, and which side of each power choice they took
// (`unlocked`, `formFork`: only read where the profile has no pick written down, game/progression.js keptSide).

import { onFileSwitch } from '../engine/save-files.js';
import { recordOf } from '../state.js';

const key = (hero) => 'sw_practice_' + hero;
const books = {}, stale = new Set();
const EVERY = 4000;   // ms between writes while fighting: practice comes with every cut, a write each time would stutter
let wroteAt = 0;
onFileSwitch(() => { for (const h in books) delete books[h]; stale.clear(); });
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export function keepMost(into, from){ for (const id in obj(from)) if (from[id] > (into[id] || 0)) into[id] = from[id]; return into; }

export function savedRuns(hero){
  const out = [];
  for (const i of ['auto', 0, 1, 2]){ try { const d = JSON.parse(localStorage.getItem('sw_save_' + i)); if (d && d.run && d.hero === hero && d.run.tale !== 'six' && d.who !== 'six') out.push(d); } catch(e){} }
  return out.sort((a, b) => (b.at || 0) - (a.at || 0)).map(d => d.run);
}
export function practiceOf(hero){
  hero = recordOf(hero);
  if (books[hero]) return books[hero];
  let b = null; try { b = JSON.parse(localStorage.getItem(key(hero))); } catch(e){}
  const fresh = !b || b.v !== 1;
  b = fresh ? { v: 1 } : b;
  for (const k of ['power', 'powerUse', 'formUse', 'unlocked']) b[k] = obj(b[k]);
  if (fresh) for (const run of savedRuns(hero)){
    keepMost(b.power, run.mastery); keepMost(b.powerUse, run.masteryUse); keepMost(b.formUse, run.formUse);
    if (!Object.keys(b.unlocked).length) b.unlocked = { ...obj(run.unlocked) };
    b.formFork ||= run.formFork || null;
  }
  books[hero] = b;
  if (fresh) notePractice(hero, true);
  return b;
}
// the record changed: written now, or with the next few seconds' worth
export function notePractice(hero, now){
  stale.add(recordOf(hero));
  if (now || performance.now() - wroteAt > EVERY) flushPractice();
}
export function flushPractice(){
  for (const h of stale){ try { localStorage.setItem(key(h), JSON.stringify(books[h])); } catch(e){} }
  stale.clear(); wroteAt = performance.now();
}
if (typeof window !== 'undefined') window.addEventListener('pagehide', flushPractice);
