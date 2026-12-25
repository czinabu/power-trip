// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TEACHINGS (data/teachings.js): which way each power works for the hero in play. A teaching is learned by passing its
   master's lesson (sw_lesson_<hero>_<id>, game/tutorial.js) and picked per power (sw_teach_<hero>: { power: id }), both
   the save file's own. data/mastery.js abil() asks taughtRow() every time a power reads its numbers, so a pick works at
   once in every mode. Two places don't use the pick: a duel between players (every power is the ordinary one) and the
   training grounds, whose lessons each lend the way they teach. */

import { G } from '../state.js';
import { onFileSwitch } from '../engine/save-files.js';
import { TEACHING, teachingsOf } from '../data/teachings.js';

const picks = {};   // hero → { power: id }, read once a save file
let lent = null;    // the teaching the lesson in play lends (training only)
onFileSwitch(() => { for (const h in picks) delete picks[h]; });
const get = (k) => { try { return localStorage.getItem(k); } catch(e){ return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };
const lessonKey = (t) => 'sw_lesson_' + t.hero + '_' + t.id;

export const learned = (id) => { const t = TEACHING[id]; return !!t && get(lessonKey(t)) === '1'; };
function picksOf(hero){
  if (picks[hero]) return picks[hero];
  let v = null; try { v = JSON.parse(get('sw_teach_' + hero)); } catch(e){}
  const out = {};
  for (const t of teachingsOf(hero)) if (v && v[t.power] === t.id && learned(t.id)) out[t.power] = t.id;
  return picks[hero] = out;
}
// the way a power is set to work ('' : the ordinary way)
export const pickOf = (hero, power) => picksOf(hero)[power] || '';
export function pickTeaching(hero, power, id){
  const p = picksOf(hero), t = TEACHING[id];
  if (id && (!t || t.hero !== hero || t.power !== power || !learned(id))) return false;
  if (id) p[power] = id; else delete p[power];
  put('sw_teach_' + hero, JSON.stringify(p));
  return true;
}
// a master's lesson passed: theirs is the way it works from now on. True the first time
export function learnTeaching(id){
  const t = TEACHING[id]; if (!t) return false;
  const first = !learned(id);
  put(lessonKey(t), '1');
  if (first) pickTeaching(t.hero, t.power, id);
  return first;
}
export const lendTeaching = (id) => { lent = id || null; };

// the row laid over this power's numbers right now, or null for the ordinary way
export function taughtRow(power){
  if (G.duel) return null;
  if (G.training) return lent && TEACHING[lent].power === power ? TEACHING[lent] : null;
  const id = picksOf(G.hero)[power];
  return id ? TEACHING[id] : null;
}
