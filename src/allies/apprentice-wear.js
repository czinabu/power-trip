// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT YOUR APPRENTICE WEARS: what has been earned (data/apprentice-wardrobe.js), what you picked out of it at their post
// (ui/apprentice-wardrobe.js), and that laid over the look of their stage. Everything that builds them asks here: the field,
// the hub and the scenes (allies/apprentice.js), the trial (game/tavi-trial.js), the farm (game/tavi-home.js), and the
// trooper's squad (allies/squad.js). The picks live on the hero's profile, `apprentice.wear`.

import { G } from '../state.js';
import { WARDROBE } from '../data/apprentice-wardrobe.js';
import { APPRENTICES } from '../data/apprentices.js';
import { LESSON } from '../data/tavi-lessons.js';
import { TRIAL_ID } from '../data/tavi-trial.js';
import { HOME_ID } from '../data/tavi-home.js';
import { mergeLook } from '../player/model/appearance.js';
import { apprenticeOf, saveProfile, sideWon } from '../game/profile.js';

/* the stage they LOOK. THE DAYS (data/tavi-scenes.js): the braid, the blade and the knighting are scenes you play at Tavi's post, and
   they look the way each leaves them from then on. A Tavi taken on before there were any (no `grown`) keeps the look they had */
export const days = (st) => st.days ||= {};
export function lookStage(hero){
  const st = apprenticeOf(hero), s = st.stage || 0;
  if (hero !== 'jedi' || !st.grown) return s;
  const d = days(st); return Math.min(s, !d.braid ? 0 : !d.blade ? 1 : !d.knight ? 2 : 3);
}

/* ---------- what is earned ---------- */
// what an option still waits for, first thing first, or null once it is theirs: { stage } · { lesson } · { trial } · { home } · { xp }
export function wants(o, hero = G.hero){
  const E = o.earn || {}, st = apprenticeOf(hero), known = st.lessons || [];
  if (E.stage > lookStage(hero)) return { stage: E.stage };
  const l = (E.lessons || []).find(id => !known.includes(id)); if (l) return { lesson: l };
  if (E.trial && !sideWon(TRIAL_ID, 'jedi')) return { trial: 1 };
  if (E.home && !sideWon(HOME_ID, 'jedi')) return { home: 1 };
  return E.xp > (st.xp || 0) ? { xp: E.xp } : null;
}
const say = (t) => t.split(' · ').pop().toLowerCase().replace(/(^|[\s-])(?!of |the )\w/g, c => c.toUpperCase());
// ...in words, for the panel's foot
export function wantsLine(o, hero = G.hero){
  const w = wants(o, hero); if (!w) return null;
  if (w.stage) return 'Comes with ' + say(APPRENTICES[hero].stages[w.stage].nm);
  if (w.lesson) return 'Teach ' + say(LESSON[w.lesson].name);
  if (w.trial) return 'Win Tavi\'s trial';
  if (w.home) return days(apprenticeOf(hero)).tune ? 'Win the mission Tavi\'s Family' : 'From a mission still to come';
  return Math.floor(apprenticeOf(hero).xp || 0) + ' of ' + w.xp + ' experience';
}

/* ---------- what is picked ---------- */
let trying = null;   // { row: id }: laid over the picks while a picture of something not worn is taken (tryOn)
export const tryOn = (picks, fn) => { trying = picks; try { return fn(); } finally { trying = null; } };
export const wearRow = (id, hero = G.hero) => (WARDROBE[hero] || []).find(r => r.id === id);
// the option on now. One no longer earned (the trooper named a new second) is as if never picked
export function pickOf(row, hero = G.hero){
  const t = trying && trying[row.id], id = t || (apprenticeOf(hero).wear || {})[row.id], o = row.options.find(x => x.id === id);
  return o && (t || !wants(o, hero)) ? o : row.options[0];
}
export function chooseWear(rowId, id, hero = G.hero){
  const row = wearRow(rowId, hero), o = row && row.options.find(x => x.id === id);
  if (!o || wants(o, hero)) return false;
  const W = apprenticeOf(hero).wear ||= {};
  if (o === row.options[0]) delete W[rowId]; else W[rowId] = id;
  saveProfile();
  return true;
}
const on = (hero) => (WARDROBE[hero] || []).map(r => [r, pickOf(r, hero)]);
export const wearKey = (hero = G.hero) => on(hero).map(([, o]) => o.id).join('.');

/* ---------- worn ---------- */
// base: the stage's own look. saber: only the lightsaber (a scene about an earlier day keeps the clothes of that day)
export const wearLook = (hero, base, saber = false) => on(hero).reduce((l, [r, o]) => o.look && (!saber || r.id === 'hilt') ? mergeLook(l, o.look) : l, base);
export const wornBlade = () => { const r = wearRow('blade', 'jedi'); return pickOf(r, 'jedi').blade ?? null; };
// the trooper's second: what to change of the squad figure's build, { cloth, variant }, or null
export function wornFoe(hero = 'trooper'){ const f = Object.assign({}, ...on(hero).map(([, o]) => o.foe || {})); return Object.keys(f).length ? f : null; }

/* ---------- something new to wear ---------- */
// true once for each time there is (the corner note: allies/apprentice.js). What came with them at the start is not news
export function newLooks(hero = G.hero){
  const st = apprenticeOf(hero), n = (WARDROBE[hero] || []).flatMap(r => r.options).filter(o => o.earn && Object.values(o.earn)[0] !== 0 && !wants(o, hero)).length;
  if (n === (st.looks || 0)) return false;
  const more = n > (st.looks || 0); st.looks = n; saveProfile();
  return more;
}
