// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SANDBOX'S UNLOCKS: the sandbox opens once Act I of the campaign is cleared (with any hero), and offers only
// what the story has shown so far: the foes met, the powers and forms the run could have earned, the worlds visited.
// Beating the campaign with any hero opens everything. Nothing here is a list to keep in sync by hand: it is all
// read from the chapters (data/campaign.js), their levels and missions, and the progression tables (data/store.js).
//
// Progress is the set of chapter ids cleared, per hero (localStorage sw_camp_ch_<hero>, kept by the save slots like
// the other sw_camp_ keys). The sandbox offers what any hero has reached (the ARC trooper's story lays its chapters over
// the same slots, so its progress counts too).

import { G, isGunner, recordOf, asSix } from '../state.js';
import { profileOf } from './profile.js';
import { closesFor } from '../data/campaign-six.js';
import { sixMissionOpen, SIX_MISSIONS } from '../data/six-missions.js';
import { onFileSwitch } from '../engine/save-files.js';
import { raidsOpen } from '../data/raids.js';
import { CHAPTERS as ALL_CHAPTERS, chapterOrder, chapterNo, storyMissions } from '../data/campaign.js';
import { LEVELS } from '../data/levels.js';
import { MISSIONS } from '../data/missions.js';
import { WILDS, WILD_MISSIONS } from '../data/wilds.js';
import { SANDBOX_DUELLISTS, isDuellist, duelEntry } from '../data/sandbox-duellists.js';
import { ENEMY_TYPES, rowType } from '../data/enemies.js';
import { BEAST_TYPES, BEAST_KIT } from '../data/beasts.js';
import { SANDBOX_GROUNDS } from '../data/battlemaps.js';
import { FORMS, STARTING_FORMS } from '../data/forms.js';
import { JEDI_AUTO, MANDO_AUTO, JEDI_STORE, MANDO_STORE } from '../data/store.js';
import { STORE_TIER_STAGE } from './progression.js';
import { FORCE_LEVELS, FORCE_MAX } from '../data/force-level.js';
import { factionOfLook } from '../data/factions.js';

const HEROES = ['jedi', 'mando', 'trooper'];
const SIX_OPENS = 'seven';   // (Six's chapter that opens the sandbox, as Act I does for the others)
const CHAPTERS = ALL_CHAPTERS.filter(c => !c.story);   // the story every hero shares (a story's own chapter, the ARC trooper's prologue, isn't a gate)
const key = (hero) => 'sw_camp_ch_' + hero;
function read(hero){
  try { const v = JSON.parse(localStorage.getItem(key(hero))); if (Array.isArray(v)) return v; } catch(e){}
  return [];
}
// the campaign beaten with any hero (game/summary.js victory) opens everything
export function sandboxFull(){
  try { return HEROES.some(h => localStorage.getItem('sw_camp_' + h) === '1'); } catch(e){ return false; }
}
// every chapter id any hero has cleared
// (with Six in hand, also those Six's own chapters stand for: data/campaign-six.js CLOSES)
const sixDone = () => asSix() ? profileOf('jedi').cleared || {} : {};
function cleared(){ const six = sixDone(); return new Set([...HEROES.flatMap(read), ...CHAPTERS.map(c => c.id).filter(id => six[closesFor(id)])]); }
const actOneDone = (done) => CHAPTERS.filter(c => c.act === 0).every(c => done.has(c.id));
export function sandboxUnlocked(){ return sandboxFull() || actOneDone(cleared()) || !!sixDone()[SIX_OPENS]; }
// for the menu's card: how far the story is that the sandbox follows
export function sandboxProgress(){ const done = cleared(); return { n: CHAPTERS.filter(c => done.has(c.id)).length, of: CHAPTERS.length }; }

// game/campaign.js: chapter `pos` of this run is starting, so every chapter before it is cleared (onlyLast: just the one
// before it, for a co-op guest who joined partway and only played on from there). True when this opened the sandbox.
export function recordChapters(pos, onlyLast){
  if (!(pos > 0) || G.storyHero === 'six') return false;   // (Six's story opens nothing of the others')
  const was = sandboxUnlocked();
  const hero = recordOf(), list = chapterOrder(G.actTwo).slice(onlyLast ? pos - 1 : 0, pos).map(c => c.id);
  const have = read(hero), add = list.filter(id => !have.includes(id));
  if (add.length){ try { localStorage.setItem(key(hero), JSON.stringify([...have, ...add])); } catch(e){} }
  return !was && sandboxUnlocked();
}

// the Missions list keeps a mission locked (and unspoiled) until a hero has cleared it in the campaign: its chapter is
// in the cleared set, or either hero has won it (the campaign marks that, game/mission.js), or the campaign is beaten
// the chapter that opens a mission on the Missions list: the one that plays it, or one that plays its story version (`opens`)
// (in any hero's story: the Mando's plays its own missions in some chapters, data/campaign-mando.js)
const playsMission = (c, id) => storyMissions(c).includes(id) || (c.opens || []).includes(id);
export function missionUnlocked(id){
  const m = MISSIONS[id]; if (!m) return false;
  if (asSix()) return !!m.open || sixMissionOpen(id, (ch) => !!(profileOf('jedi').cleared || {})[ch]);   // (Six's own story opens Six's)
  if (sandboxFull() || m.open) return true;
  const done = cleared(), ch = CHAPTERS.find(c => playsMission(c, id));
  return (!!ch && done.has(ch.id)) || HEROES.some(h => { try { return localStorage.getItem('sw_mission_' + id + '_' + h) === '1'; } catch(e){ return false; } });
}
// 'CHAPTER 3' for the card of a locked mission: where the campaign reaches it ('' when no chapter does)
export function missionChapterNo(id){
  const hero = recordOf(), six = hero === 'six' && SIX_MISSIONS[id], list = chapterOrder(G.actTwo, hero === 'six' ? 'six' : undefined), i = list.findIndex(c => six ? c.id === six.after : playsMission(c, id));
  return i < 0 ? '' : chapterNo(i, list);
}

/* ---------- what the story so far has shown ---------- */
// a mission's foes: every { type: count } group anywhere in its objectives (pulses, guards, ambushes…), and every
// named fighter's `foe` (duels, trials, the quarry, per-hero overrides)
const isFoe = (k) => !!ENEMY_TYPES[k] || k === 'warbringer';
function missionFoes(m, out, depth = 0){
  if (!m || typeof m !== 'object' || depth > 8) return;
  if (Array.isArray(m)){ for (const v of m) missionFoes(v, out, depth + 1); return; }
  const ks = Object.keys(m);
  if (ks.length && ks.every(k => isFoe(k) && typeof m[k] === 'number')){ ks.forEach(k => out.add(k)); return; }
  for (const k of ks){
    if (k === 'foe' && typeof m[k] === 'string'){ out.add(m[k]); if (m.name) out.add(m[k] + ':' + m.name); }   // (and who it was: a named duellist's row)
    else if (k !== 'level') missionFoes(m[k], out, depth + 1);
  }
}

let scope = null;
onFileSwitch(() => { scope = null; });   // (another save file: its own story, read afresh)
// work out what's open from the chapters cleared; game/sandbox.js calls this as the sandbox starts
export function refreshSandboxScope(){
  const full = sandboxFull(), done = cleared();
  const list = CHAPTERS.filter(c => done.has(c.id));
  const foes = new Set(), maps = new Set(['room']), sides = new Set(['empire']);
  const meet = (look) => { const f = factionOfLook(look); if (f) sides.add(f.key); };   // whose troops they were
  let depth = 0;   // the run's waveTotal by the end of these chapters: a wave apiece, a mission counts one
  const reachedWaves = [];   // [level, last wave index] of each wave chapter, for the Jedi's level/wave gates
  for (const c of list){
    if (c.foeLook) meet(c.foeLook);
    if (c.kind === 'waves'){
      const L = LEVELS[c.level]; if (!L) continue;
      const [from, to] = c.waves || [0, L.waves.length];
      for (const w of L.waves.slice(from, to)) for (const t in w) foes.add(t);
      if (L.boss && to >= L.waves.length) foes.add('boss');
      depth += to - from;
      reachedWaves.push([c.level, to - 1]);
    } else {
      const ms = storyMissions(c).map(id => MISSIONS[id]).filter(Boolean); if (!ms.length) continue;
      for (const m of ms){
        missionFoes(m.objectives, foes); meet(m.foeLook);
        const W = WILD_MISSIONS[m.id] !== false && m.level && WILDS[m.level.layout]; if (W) for (const k of [W.comes, W.stays]) if (k) foes.add(k);   // (what lives there)
        for (const id in SANDBOX_GROUNDS) if (m.level && m.level.layout === SANDBOX_GROUNDS[id].level.layout) maps.add(id);
      }
      depth += c.steps || 1;
      if (c.level != null && c.waves) reachedWaves.push([c.level, c.waves[1] - 1]);   // a mission standing in for a level's waves
    }
  }
  const autoReached = (u) => u.chapter ? done.has(u.chapter)   // a form or a power: the chapter that hands it out (data/forms.js FORM_PATH, data/store.js)
    : u.level != null && !isGunner()
    ? reachedWaves.some(([lv, w]) => lv > u.level || (lv === u.level && w >= u.wave))   // the campaign gates the Jedi's by level and wave (game/flow.js)
    : depth >= (u.stage || 0);
  const storeReached = (n) => n.chapter ? done.has(n.chapter) : depth >= (n.stage != null ? n.stage : (STORE_TIER_STAGE[n.tier] || 0));
  scope = { who: recordOf(), full, foes, maps, sides, done, autoReached, storeReached };
  return scope;
}
const S = () => scope && scope.who === recordOf() ? scope : refreshSandboxScope();
export const sandboxIsFull = () => S().full;

// FOES: a regular type, the Warbringer, or 'boss' (the end-boss)
export const foeOffered = (id) => (BEAST_KIT.in || !BEAST_TYPES[id]) && (S().full || S().foes.has(isDuellist(id) ? duelEntry(id).foe + ':' + SANDBOX_DUELLISTS[id].name : rowType(id)) || (id === 'raid' && raidsOpen()));   // (the raid boss: once Act IV is beaten)
export const mapOffered = (id) => S().full || S().maps.has(id);
export const sideOffered = (key) => S().full || S().sides.has(key);   // whose troops (data/factions.js)

// POWERS: a kit row (data/sandbox.js) names where the campaign hands it out with `from` (an auto-unlock key or a store
// id; its own id by default), or `tiers` (auto keys, lowest first). A row with no match anywhere stays open.
function source(id, h){
  const hero = isGunner(h) ? 'mando' : 'jedi';
  const a = (hero === 'mando' ? MANDO_AUTO : JEDI_AUTO).find(u => u.key === id);
  if (a) return { reached: () => S().autoReached(a) };
  const s = (hero === 'mando' ? MANDO_STORE : JEDI_STORE).find(n => n.id === id);
  if (s) return { reached: () => S().storeReached(s) };
  return null;
}
const reached = (id, h) => { const s = source(id, h); return !s || s.reached(); };
// how many of a tiered row's tiers the story has reached (all of them once the campaign is beaten)
export function kitTier(r){
  if (!r.tiers) return 1;
  return S().full ? r.tiers.length : r.tiers.filter(id => reached(id)).length;   // (not filter(reached): the index would land in its hero argument)
}
export function kitOffered(r){
  if (S().full) return true;
  if (r.tiers) return kitTier(r) > 0;
  return reached(r.from || r.id);
}

// FORMS: the Jedi's starting form (Shii-Cho) is always there; a form the campaign hands out (an auto-unlock under the form's id)
// is there once the story reaches it; a ready form the campaign doesn't hand out yet stays open, so it can be tried
// until it has its place in the story
export function formOffered(id){
  if (!FORMS[id] || !FORMS[id].ready) return false;
  if (S().full || STARTING_FORMS.includes(id)) return true;
  const u = JEDI_AUTO.find(a => a.key === id);
  return !u || S().autoReached(u);
}

// TRAINING (game/tutorial.js): has the story reached this form, power or piece of gear yet, for the hero picked? A form
// goes by formOffered; anything else by where the campaign hands it out (an auto-unlock key or a store id)
export function storyReached(id, hero){   // (`hero`: whose kit to look in, the hero in play by default)
  if (FORMS[id]) return formOffered(id);
  return S().full || reached(id, hero);
}

// THE FORCE LEVEL the story has reached (data/force-level.js): the training grounds and the sandbox fight at it
export function storyForceLevel(){ return S().full ? FORCE_MAX : 1 + FORCE_LEVELS.filter(S().autoReached).length; }

// A CHAPTER any hero has cleared (or the whole story): when a master is there to teach (game/masters.js)
export const chapterReached = (id) => S().full || S().done.has(id);
