// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AN OPEN ZONE'S GATE AND KIT, from this hero's own story so far (game/zone.js plays the zone; data/zones.js has them).
//
//   · THE GATE: a zone names the campaign chapter that opens it (data/zones.js `opensAfter`). It opens for a hero once
//     THAT hero has closed that chapter (in their own story, or a partner's in co-op), or beaten their campaign. Until
//     then the hub stations show it locked, with the chapter to reach. A co-op guest may go along with a host who has it
//     open, whatever their own save says (the host chose; the guest still carries only their own kit).
//   · THE KIT: what this hero has earned in the story, no more: each form, power, gun and piece of gear the campaign hands
//     out at a chapter's close (data/store.js, data/forms.js FORM_PATH, data/force-level.js) is in hand once this hero has
//     closed that chapter. Nothing by rank and nothing from another hero's save.
//
// A chapter counts as closed by the hero's profile (game/profile.js noteChapterCleared: every close, host or guest) or
// the older record of the chapters a run moved past (game/wardrobe.js chapterEarned, which saves from before the profile
// still have), so an existing save opens what it has already reached.

import { KEY as SHIP } from '../data/remainder.js';
import { herShip } from './war.js';
import { G, recordOf } from '../state.js';
import { closesFor } from '../data/campaign-six.js';
import { ZONES } from '../data/zones.js';
import { CHAPTERS, chapterOrder, chapterNo } from '../data/campaign.js';
import { GATE_CHAPTERS } from '../data/campaign-gate.js';
import { FORM_PATH, FORMS, STARTING_FORMS, forkClosed } from '../data/forms.js';
import { profileOf, track, rankIndex, sideWon, apprenticeOf } from './profile.js';
import { TRIAL_LESSONS } from '../data/tavi-lessons.js';
import { SIDE_BY_ID, SIDE_PREFIX } from '../data/side-quests.js';
import { chapterEarned, campaignBeaten } from './wardrobe.js';
import { practiceOf } from './practice.js';
import { JEDI_STORE, SIX_STORE, MANDO_STORE } from '../data/store.js';
import { crossedOver } from '../data/force-sides.js';
import { knightCloses } from '../data/knight-road.js';
import { FORCE_LEVELS } from '../data/force-level.js';
import { TROOPER_STORE } from '../data/trooper-progression.js';

const heroOf = (h) => h || G.hero;
const sixes = (hero) => recordOf(hero) === 'six';
// has this hero closed chapter `id` (a chapter slot's id: every story lays its own chapter over the same slots)?
export function heroCleared(id, hero){
  hero = heroOf(hero);
  if (!id) return false;
  if (sixes(hero)){ const p = profileOf(hero).cleared || {}; return !!(p[closesFor(id)] || p[id]); }   // (Six's own chapters stand for the Jedi's: data/campaign-six.js)
  try { const p = profileOf(hero); if (p.won || (p.cleared && (p.cleared[id] || hero === 'jedi' && p.cleared[knightCloses(id)]))) return true; } catch(e){}
  return chapterEarned(hero, id) || campaignBeaten(hero);
}
const beaten = (hero) => { if (sixes(hero)) return false; try { return !!profileOf(hero).won || campaignBeaten(hero); } catch(e){ return campaignBeaten(hero); } };

/* ---------- the gate ---------- */
// an Act IV chapter (data/campaign-gate.js) opens a zone only once it is closed itself: beating your own story opens Act
// IV, not what lies past its chapters
const gateChapter = (id) => GATE_CHAPTERS.some(c => c.id === id);
function gateCleared(id, hero){ try { const p = profileOf(hero); return !!((p.cleared && p.cleared[id]) || (p.missions && p.missions[id])); } catch(e){ return false; } }   // (closed in Act IV, or won from the Missions page)
// the chapter that opens it for this hero (a zone may name one for each, or none: open from the start)
const opener = (Z, hero) => Z.opensAfter && typeof Z.opensAfter === 'object' ? Z.opensAfter[heroOf(hero)] : Z.opensAfter;
// a zone that has no part in this hero's story, so none of their tables list it (data/zones.js `without`: the Sith's have neither Act
// IV's city nor the valley the Jedi hide in). A guest still goes along with a host who has it
export const zoneAway = (key, hero) => key === SHIP && !herShip() || !!(ZONES[key] && ZONES[key].without || []).includes(recordOf(heroOf(hero)));   // (Marrow's ship: nobody can get you aboard until enough worlds are free)
export const zoneCalled = (Z) => (Z.called || 'OPEN ZONE') + ' · ';   // (what a list puts in front of its name: data/zones.js `called`)
export function zoneOpen(key, hero){
  const Z = ZONES[key]; if (!Z || zoneAway(key, hero)) return false;
  const id = opener(Z, hero);
  if (!id) return true;
  return gateChapter(id) ? gateCleared(id, heroOf(hero)) : heroCleared(id, heroOf(hero));
}
// a zone still shut that waits on Act IV (past the hero's own whole campaign): the hub's mission tables fold it into
// their MORE TO COME line with the other far-off locks (ui/hub-ui.js foldLater), rather than a button of its own
export function zoneLate(key, hero){ const Z = ZONES[key]; return !!Z && !zoneOpen(key, hero) && gateChapter(opener(Z, hero)); }
// the hub's locked line for a zone not open yet: 'Finish Act I of your campaign (chapter 4, TRIAL OF THE WALL)' (null when it's open)
export function zoneLock(key, hero){
  hero = heroOf(hero);
  if (zoneOpen(key, hero)) return null;
  if (zoneAway(key, hero)) return 'No road leads there from here';
  const id = opener(ZONES[key], hero);
  if (gateChapter(id)){   // 'Clear chapter 1 of Act IV, THE GATE WAKES'
    const at = GATE_CHAPTERS.findIndex(c => c.id === id), c = GATE_CHAPTERS[at];
    return 'Clear chapter ' + (at + 1) + ' of Act IV, ' + (typeof c.title === 'object' ? (c.title[hero] || c.title.jedi) : c.title);
  }
  return chapterLock(id, hero);
}
// the words for a story chapter still to clear: 'Finish Act I of your campaign (chapter 5, TRIAL OF THE WALL)' or 'Clear
// chapter 9 of your campaign, TRIAL OF GENERAL KAST' (a zone's gate above, a side mission's: game/profile.js sideLock)
export function chapterLock(id, hero){
  hero = heroOf(hero);
  if (sixes(hero)) id = closesFor(id) === 'later' ? id : closesFor(id);
  const list = chapterOrder(null, recordOf(hero)), at = list.findIndex(c => c.id === id), c = list[at];
  if (!c) return 'Play further into your campaign';
  const last = !list.some((d, i) => i > at && d.act === c.act);   // the act's last chapter: say the act
  const no = chapterNo(at, list).toLowerCase(), nm = chapterTitle(id, hero) ? ', ' + chapterTitle(id, hero) : '';
  return last ? 'Finish Act ' + ['I', 'II', 'III', 'IV'][c.act] + ' of your campaign (' + no + nm + ')' : 'Clear ' + no + ' of your campaign' + nm;
}
// a chapter slot's title in this hero's own story ('THE PENS' for the Jedi, 'THE GALLOWS' for the Mando), '' if it has none
export function chapterTitle(id, hero){
  hero = heroOf(hero);
  const c = chapterOrder(null, recordOf(hero)).find(d => d.id === id || sixes(hero) && d.id === closesFor(id));
  return !c ? '' : typeof c.title === 'object' ? (c.title[hero] || c.title.jedi) : c.title || '';
}

/* ---------- the kit (game/flow.js checkUnlocks asks this in a zone, for every auto-unlock and Force Level) ---------- */
// THE SAVE CARRIES INTO EVERY MODE: away from the campaign (whose run keeps its own build) and a zone (which hands out this
// and nothing else), a mode that hands out a kit of its own also hands over everything this hero's story has earned, by
// the same rule as a zone: a lone mission, an arcade contract, a raid and a side mission (that and no more: loneMission),
// survival (from its first wave, and it still climbs from there) and the hub. The training grounds and the sandbox
// already follow the story (game/sandbox-unlocks.js). Co-op: each screen carries its own hero's save, never the host's.
// A LONE MISSION (a story mission off the Missions page, a side mission, an arcade contract, a raid) hands out what this
// hero's story has earned and nothing more, like a zone: a mission's own stage kit and `grant` stop at the story, so a
// power the campaign hasn't given yet (Force Pull before the siege, the Jump Attack before Sera Quill's trial) is never in
// hand there (game/flow.js checkUnlocks, game/mission.js). Co-op: each screen goes by its own hero's save
export const loneMission = () => !!G.mission && G.chapter < 0 && !G.zone && !G.training && !G.sandbox;
export const storyCarries = () => G.chapter < 0 && !G.zone && !G.training && !G.sandbox && (!!G.mission || !!G.endless || !!G.hub);
// a form a chapter of another story stands in for (FORM_PATH `alt`): counts only when this hero reached it that way,
// i.e. they have none of their own story's chapters of that act (a Jedi guest in a Mando or trooper story)
const ownActChapters = (hero, act) => CHAPTERS.filter(c => c.story === hero && c.act === act && !c.prologue);
function formReached(p, hero){
  if (heroCleared(p.chapter, hero) || (p.hothFirst && heroCleared(p.hothFirst, hero))) return true;
  if (!p.alt || !heroCleared(p.alt, hero)) return false;
  const alt = CHAPTERS.find(c => c.id === p.alt);
  return !alt || !ownActChapters(hero, alt.act).some(c => heroCleared(c.id, hero));
}
export function zoneReached(u, hero){
  hero = heroOf(hero);
  if (beaten(hero)) return true;
  if (u.form){ const p = FORM_PATH.find(q => q.form === u.key); return !!p && formReached(p, hero); }
  if (u.chapter) return heroCleared(u.chapter, hero) || !!u.was && !!(profileOf(hero).forks || {}).t_sig && heroCleared(u.was, hero);   // (was: the chapter that handed it out before it moved)
  return !(u.stage > 0);   // (no chapter hands it out: the starting kit, e.g. the Mando's wrist rocket)
}
// Form VII: the one this Jedi kept (game/profile.js noteFork), once the chapter that offers it is behind them
export function zoneFork(){
  if (G.hero !== 'jedi') return null;
  let kept = null;
  try { kept = (profileOf('jedi').forks || {}).f7 || practiceOf('jedi').formFork || null; } catch(e){}
  const p = kept && FORM_PATH.find(q => q.form === kept);
  return p && FORMS[kept] && FORMS[kept].fork && formReached(p, 'jedi') ? kept : null;
}
// how deep into a run this hero's story is (a wave apiece, a mission its steps): a Mando's pick of guns follows it
// (game/armory.js missionKit). Form mastery does not: it is only ever earned (game/flow.js missionFormRanks)
export function zoneDepth(hero){
  hero = heroOf(hero);
  return chapterOrder(null, recordOf(hero)).filter(c => heroCleared(c.id, hero))
    .reduce((n, c) => n + (c.kind === 'waves' ? c.waves[1] - c.waves[0] : c.steps ?? 1), 0);
}
// THE FORCE LEVEL this Jedi's own story has reached: what every mode away from the campaign fights at
export const ownForceLevel = () => 1 + FORCE_LEVELS.filter(u => zoneReached(u, 'jedi')).length;
// has this Jedi's own story taught them form `id`? (both of Form VII until one is kept, then that one)
export function ownForm(id){
  const F = FORMS[id]; if (!F || !F.ready) return false;
  return STARTING_FORMS.includes(id) || (zoneReached({ form: true, key: id }, 'jedi') && !forkClosed(id, zoneFork()));
}
// the store's row for a mission's `grant` key
export function grantNode(key, hero){
  hero = heroOf(hero);
  const id = (GRANT_NODE[key] && GRANT_NODE[key][hero]) || key;
  return (sixes(hero) && !crossedOver() ? SIX_STORE : hero === 'jedi' ? JEDI_STORE : hero === 'trooper' ? TROOPER_STORE : MANDO_STORE).find(s => s.id === id);
}
// a mission's `grant` (data/missions.js: 'throw', 'slam', 'grapple', 'birds'), by the story chapter that hands its power
// out (data/store.js): a lone mission gives it only once this hero's story has (Jump Attack after Sera Quill's trial)
const GRANT_NODE = { slam: { jedi: 'jslam', mando: 'mslam' } };
export function grantEarned(key, hero){
  hero = heroOf(hero);
  const n = grantNode(key, hero);
  return n ? zoneReached(n, hero) : beaten(hero);
}

/* ---------- a side mission's gate (data/side-quests.js) ---------- */
// the chapters it follows (`after`, and `also`: Act II is played in either order), and the first of them still to clear. One won already is never shut again
export const sideChapters = (q) => [q.after, q.also].filter(Boolean);
const sideWaits = (q, hero) => sideChapters(q).find((id, i) => !heroCleared(id, hero) && !(i && sideWon(SIDE_PREFIX + q.slug, hero)));
// what a side mission (data/side-quests.js) still waits for, in words ('CLEAR TRIAL OF GENERAL KAST', 'REACH KNIGHT', 'BEAT THE
// CAMPAIGN'), or null: open. The story comes first: its `after` chapter, cleared in this hero's own campaign, then its rank.
// The temple's CALLS FOR AID stone, the galaxy map and the Missions page all ask this
export function sideLock(q, hero = G.hero){
  if (!q) return 'UNKNOWN';
  if (sixes(hero)) return 'NOT SIX\'S WORK';   // (the side missions are the other three heroes': ui/missions-ui.js leaves them off Six's page)
  if (q.tavi && (hero !== 'jedi' || (apprenticeOf('jedi').lessons || []).length < TRIAL_LESSONS)) return 'TEACH TAVI THREE LESSONS';   // (Tavi's trial: data/tavi-trial.js)
  if (q.family) return hero === 'jedi' && (apprenticeOf('jedi').days || {}).tune ? null : 'HEAR TAVI OUT AT THE TEMPLE';   // (Tavi's family: data/tavi-home.js)
  if (q.post && !(profileOf(hero).won > 0)) return 'BEAT THE CAMPAIGN';
  if (q.needs && !sideWon(SIDE_PREFIX + q.needs, hero)) return 'WIN ' + SIDE_BY_ID[SIDE_PREFIX + q.needs].title;
  const ch = sideWaits(q, hero);
  if (ch) return 'CLEAR ' + (chapterTitle(ch, hero) || 'MORE OF THE CAMPAIGN');
  const T = track(hero);
  return rankIndex(hero) < q.rank ? 'REACH ' + T.ranks[Math.min(q.rank, T.ranks.length - 1)].nm : null;
}
// the same, as a line for a locked button: 'Clear chapter 9 of your campaign, TRIAL OF GENERAL KAST', 'Reach KNIGHT', 'Beat the campaign'
export function sideLockLine(q, hero = G.hero){
  const need = sideLock(q, hero);
  if (!need) return null;
  if (need.startsWith('NOT ')) return 'Not a Sith\'s work';
  if (need.startsWith('WIN ')) return 'Win the side mission ' + need.slice(4);
  if (need.startsWith('TEACH ')) return 'Teach Tavi three lessons at the temple';
  if (need.startsWith('REACH ')) return 'Reach ' + need.slice(6);
  if (need.startsWith('CLEAR ')) return chapterLock(sideWaits(q, hero), hero);
  return 'Beat the campaign';
}
