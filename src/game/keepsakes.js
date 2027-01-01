// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RECORD OF WHAT THE STORIES LEFT YOU (data/keepsakes.js has the objects and their words). It is on the hero's profile
// (game/profile.js), so it outlives every run and NEW GAME:
//   p.tales[story] = { did: { chapter: times }, picks: { choice: answer }, got: { keepsake: { d: day, w: [names] } } }
// Nothing else is saved: what a keepsake is, what it is called and what it says are read from those each time, so a story played
// again with other choices changes what stands on the shelf.
//   · A chapter's close writes it down and hands over a card (noteKeepsakes, from game/flow.js checkUnlocks). The chapter's own
//     choice is asked after that, so the card reads the answers when it opens, not when it is made.
//   · The last chapter ends in the epilogue instead: its card comes after that (lastKeepsakes, from game/campaign.js).
//   · CO-OP: the story is the host's, so everybody in it is given the host's keepsake for their own record, with who was there.
import { G } from '../state.js';
import { KEEPSAKES, KEEPSAKE_STORIES, KEEPSAKE_WORDS, readKeepsake, keepsakeAfter, keepsakeOf, tell } from '../data/keepsakes.js';
import { EARNABLE } from '../data/saber-parts.js';
import { storyHero } from '../data/campaign.js';
import { onChoose } from './choices.js';
import { runEarns } from './run-state.js';
import { profileOf, saveProfile } from './profile.js';
import { connected } from '../net/session.js';
import { partnerCards } from '../net/partner.js';
import { cleanName } from '../net/names.js';

const HEROES = ['jedi', 'mando', 'trooper'];
const day = () => Math.floor(Date.now() / 86400000);
const live = () => G.mode === 'play' && G.chapter >= 0 && !G.training && !G.sandbox && !G.hub && runEarns() && KEEPSAKE_STORIES.includes(storyHero());
const mates = () => connected() ? partnerCards().map(c => cleanName(c.name)).filter(Boolean).slice(0, 3) : [];

/* A PROFILE FROM BEFORE KEEPSAKES: its own story's cleared chapters left theirs, with no day on them, and the choices it last
   ended on are known (game/gate.js noteEnding keeps them). What it did in a friend's story was never written down */
// (closing: the chapter that is closing right now. The profile has it as cleared already, and what it leaves is still to come)
function talesOf(hero, closing = null){
  const p = profileOf(hero);
  if (p.tales) return p.tales;
  const own = KEEPSAKES[hero] || [], did = {}, got = {};
  for (const id in p.cleared || {}) if (id !== closing || p.cleared[id] > 1) did[id] = p.cleared[id] - (id === closing ? 1 : 0);
  for (const K of own) if (K.after && did[K.after]) got[K.id] = { d: 0, w: [] };
  let picks = {}; try { const e = JSON.parse(localStorage.getItem('sw_camp_ends')); if (e && e[hero] && p.won > 0){ picks = { ...e[hero] }; delete picks.title; } } catch(e){}
  p.tales = { [hero]: { did, picks, got } };
  p.keepNews = Object.keys(got).map(id => hero + ':' + id);
  saveProfile();
  return p.tales;
}
export const taleOf = (hero, story = hero) => talesOf(hero)[story] || { did: {}, picks: {}, got: {} };
const write = (hero, story) => talesOf(hero)[story] ||= { did: {}, picks: {}, got: {} };
const gearOf = (K, T) => tell(K.gear, T.picks);

/* what a hero has: every keepsake of a story in its order, `got` null while it is still ahead */
export function shelfOf(hero = G.hero, story = hero){
  const T = taleOf(hero, story);
  return (KEEPSAKES[story] || []).map(K => ({ ...readKeepsake(story, K, T), made: !!K.made, after: K.after, got: T.got[K.id] || null }));
}
// the ones kept from somebody else's story
export const guestShelf = (hero = G.hero) => HEROES.filter(s => s !== hero).flatMap(s => shelfOf(hero, s)).filter(k => k.got);
export const keepNews = (hero = G.hero) => { talesOf(hero); return profileOf(hero).keepNews || []; };
export function seeKeepNews(hero = G.hero){ const p = profileOf(hero); if (p.keepNews && p.keepNews.length){ p.keepNews = []; saveProfile(); } }

/* ---------- written down ---------- */
function take(hero, story, K, T){
  const first = !T.got[K.id];
  if (first){
    T.got[K.id] = { d: day(), w: mates() };
    const p = profileOf(hero); (p.keepNews ||= []).push(story + ':' + K.id); p.fresh = true;
  }
  return first;
}
// this run's answers, as far as it has any
function syncPicks(T){ for (const id in G.story || {}) if (G.story[id]) T.picks[id] = G.story[id]; }
onChoose(() => { if (!live()) return; const T = write(G.hero, storyHero()); syncPicks(T); saveProfile(); });

// a chapter of this run has closed → the cards for what it left (ui/ability-card.js queues them)
export function noteKeepsakes(chapter){
  if (!chapter || !live()) return [];
  const hero = G.hero, story = storyHero(); talesOf(hero, chapter); const T = write(hero, story), was = {};
  for (const K of keepsakeAfter(story, chapter)) was[K.id] = T.got[K.id] ? gearOf(K, T) : null;
  T.did[chapter] = (T.did[chapter] || 0) + 1; syncPicks(T);
  const cards = keepsakeAfter(story, chapter).map(K => { take(hero, story, K, T); return cardOf(hero, story, K, was[K.id]); });
  saveProfile();
  return cards;
}
export const firstCard = (story) => cardOf(story, story, KEEPSAKES[story][0], null);   // (for pictures: tools/shots/reward-cards.mjs)
// had: the object that stood there before (null: nothing did). A story told the same way twice says nothing the second time
function cardOf(hero, story, K, had){
  const now = () => { const T = write(hero, story); syncPicks(T); return readKeepsake(story, K, T); };
  return { key: 'keep-' + story + '-' + K.id, hud: '', skip: () => had !== null && now().gear === had,
    get card(){ const k = now(); return { kicker: had === null ? KEEPSAKE_WORDS.kicker : KEEPSAKE_WORDS.again, name: k.name, keep: k, lines: k.lines, foot: KEEPSAKE_WORDS.stands }; } };
}
// the last chapter was written down as its boss fell (game/summary.js recordWin): its card, once the epilogue is read
let last = [];
export const holdLast = (cards) => { last = cards; };
export const lastKeepsakes = () => last.splice(0).filter(u => !u.skip());

// the Jedi has built their lightsaber by hand (game/ceremony.js): from a run or from the forge at home
export const saberBuilt = (hero = 'jedi') => !!taleOf(hero, 'jedi').got.saber;
export function noteSaberBuilt(){
  const T = write('jedi', 'jedi'), K = keepsakeOf('jedi', 'saber'), first = take('jedi', 'jedi', K, T), p = profileOf('jedi');
  // the parts that lay beside it on the floor are theirs with it, and nothing announces them: they were all there to pick from
  for (const [row, part] of EARNABLE) if (part.earn.built && !p.parts.includes(row + ':' + part.id)) p.parts.push(row + ':' + part.id);
  saveProfile();
  return first;
}

/* ---------- the shelf in the hall (world/arenas/keepsake-shelf.js), and its small copy for a guest (game/hub-growth.js) ---------- */
// the model on each of the six stands, or null
export const shelfCard = (hero) => shelfOf(hero).map(k => k.got ? k.gear : null);
const GEARS = Object.fromEntries(HEROES.map(h => [h, KEEPSAKES[h].map(K => typeof K.gear === 'string' ? [K.gear] : Object.keys(K.gear).filter(k => k !== 'by').map(k => K.gear[k]))]));
export const cleanShelf = (list, hero) => (GEARS[hero] || []).map((ok, i) => Array.isArray(list) && ok.includes(list[i]) ? list[i] : null);
