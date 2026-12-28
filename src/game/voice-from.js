// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHERE A VOICE COMES FROM: is whoever says this line standing near the hero, on the comlink, or reaching you through the Force
// (the words, distances and exceptions: data/voice-from.js). Asked as a line comes up, by the voice strip (game/story.js), the
// story scenes (game/cutscene.js), the story log and a chapter's closing card, in every mode and on every screen: a co-op
// guest works it out from where they stand themselves.
//
//   voiceFrom({ who, from, talk })   '' (here), 'comm' or 'force'. from: a line that says so itself ('here', 'comm', 'force')
//   markVoice(el, who, via)          the mark on a subtitle's name, and the word with it the first time in a chapter
//   openComm(via)                    the click of the comm opening, once an exchange
//   updateVoices(dt)                 once a frame: who is near, so somebody who has just left the field still counts as here

import { G, enemies, shared } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { allies } from '../allies/squad.js';
import { castOf, figuresOf } from './cast.js';
import { guardians } from '../allies/guardian.js';
import { VOICE, VIA, UNMASKED, CALLERS, FORCE_VOICES, CHAPTER_VOICES } from '../data/voice-from.js';
import { chapterAt } from './campaign.js';
import { shownName } from '../data/named-looks.js';
import { missionFigures } from './mission.js';
import { squelch } from '../audio/knock.js';

const near = (g, m) => { const p = playerPos(); return !!g && g.visible !== false && Math.hypot(g.position.x - p.x, g.position.z - p.z) <= m; };
const named = (o) => o.name || (o.def && o.def.name);
const foeName = (e) => UNMASKED[e.callName] || shownName(e.callName) || e.name;   // (a duel foe goes by a title: THE WALL is Tarn Odo)
function onField(who){
  if (allies.some(a => named(a) === who && near(a.group, VOICE.near))) return true;
  if (guardians.some(a => a.name === who && near(a.group, VOICE.near))) return true;
  if (figuresOf(who).some(g => near(g, VOICE.near))) return true;
  if (enemies.some(e => foeName(e) === who && near(e.group, VOICE.foe))) return true;
  if (missionFigures().some(f => f.name === who && near(f.g, VOICE.near))) return true;   // (somebody you are walking out)
  // (a final boss fills the whole hall, and is still here while Vexis has gone out of sight in the dark. He goes by his own card's name, the campaign's first two by which one he is. On his knees he still talks)
  const f = shared.finale, b = shared.boss;
  if (f && (f.fin ? f.fin.def.name === who : castOf(who) && castOf(who).foe)) return true;
  return !!b && near(b.group, VOICE.foe) && (b.kind === 'mando' ? 'THE IRON MAGISTRATE' : 'DARTH VEXIS') === who;
}
// the body somebody goes by on the field when they are no figure of the story's: a friend, a foe or a boss (game/say-place.js)
export function bodyOf(who){
  const a = [...allies, ...guardians].find(a => named(a) === who && a.group) || enemies.find(e => foeName(e) === who && !e.gone && e.group);
  if (a) return a.group;
  const b = shared.boss; return b && (b.kind === 'mando' ? 'THE IRON MAGISTRATE' : 'DARTH VEXIS') === who || b && shared.finale && shared.finale.fin && shared.finale.fin.def.name === who ? b.group : null;
}
const seen = new Map();   // name → until when they still count as near (G.gt): a moment for a friend, the whole chapter for somebody you fought
let beat = 0, seenIn = null;
export function updateVoices(dt){
  if ((beat -= dt) > 0) return;
  beat = 0.5;
  if (chapterId() !== seenIn){ seenIn = chapterId(); seen.clear(); }
  for (const a of [...allies, ...guardians]){ const n = named(a); if (n && seen.get(n) !== Infinity && castOf(n) && near(a.group, VOICE.near)) seen.set(n, G.gt + VOICE.recent); }
  for (const e of enemies){ const n = foeName(e); if (n && castOf(n) && near(e.group, VOICE.foe)) seen.set(n, Infinity); }
}
const justHere = (who) => seenIn === chapterId() && seen.get(who) > G.gt;

const chapterId = () => { const c = G.chapter >= 0 && chapterAt(G.chapter); return c ? c.id : ''; };
export function voiceFrom({ who, from, talk }){
  const said = from || (CHAPTER_VOICES[chapterId()] || {})[who];
  if (said) return said === 'here' ? '' : said;
  if (!who || talk) return '';
  if (CALLERS.includes(who)) return 'comm';
  if (!castOf(who) && !FORCE_VOICES.includes(who)) return '';
  if (onField(who) || justHere(who)) return '';
  return farVoice(who);
}
export const farVoice = (who) => FORCE_VOICES.includes(who) ? 'force' : 'comm';

/* ---------- the mark ---------- */
let told = new Set(), toldIn = null;
export function markVoice(el, who, via){
  const at = G.mode === 'menu' ? 'menu' : (G.storyHero || G.hero) + chapterId();
  if (at !== toldIn){ toldIn = at; told = new Set(); }
  if (via) el.dataset.via = via; else delete el.dataset.via;
  const first = via && !told.has(who + via);
  if (first){ told.add(who + via); el.dataset.word = VIA[via]; } else delete el.dataset.word;
}
let shut = -1e9;   // when the last comlink line came up (ms)
export function openComm(via, secs = 0){
  if (via !== 'comm') return;
  const t = performance.now();
  if (t - shut > VOICE.gap * 1000) squelch(undefined, 0.07, 0.55);
  shut = Math.max(shut, t + secs * 1000);
}
