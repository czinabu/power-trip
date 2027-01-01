// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STORY CHOICES: the campaign's decisions that carry forward (save the Ledger or burn it, spare Ilsa or strike her down…).
// A story lists its choices (data/campaign-jedi.js JEDI_CHOICES, data/campaign-mando.js MANDO_CHOICES), each asked on a card after a chapter is cleared, or
// after the last boss (`after: 'end'`). The answers live in G.story ({ choice id: answer key }), saved with the run
// (game/saves.js) and sent to a co-op guest with the host's run (net/foes.js), so both screens tell the same story.
//
// Words that change with a choice are written `{ by: <choice id>, <answer>: …, else: … }` anywhere a line, a list of
// lines or a title goes; storyWords resolves them. `actTwo` (Act II's pick: lothal / hoth) counts as a choice too.

import { G } from '../state.js';
import { JEDI_CHOICES } from '../data/campaign-jedi.js';
import { TROOPER_CHOICES } from '../data/campaign-trooper.js';
import { GATE_CHOICES } from '../data/campaign-gate.js';
import { MANDO_CHOICES } from '../data/campaign-mando.js';
import { SIX_CHOICES } from '../data/campaign-six.js';
import { CHOICE_WEIGHT } from '../data/alignment.js';

const CHOICES = { jedi: JEDI_CHOICES, mando: MANDO_CHOICES, trooper: TROOPER_CHOICES, gate: GATE_CHOICES, six: SIX_CHOICES };

// the answer to a choice so far: before it's made (or on a save from before it was asked), the choice's `default`
const CHOICE = {};
for (const s in CHOICES) for (const c of CHOICES[s]) CHOICE[c.id] = c;
// the side each answer is on, from what it is worth (data/alignment.js): what the option says before you pick it (ui/side-mark.js sideTag)
// (every story's own options: two stories may ask about the same man, as the Jedi's and Six's both do about Vexis)
for (const s in CHOICES) for (const c of CHOICES[s]) for (const o of c.options){ const w = (CHOICE_WEIGHT[c.id] || {})[o.key]; if (w) o.side = w > 0 ? 'light' : 'dark'; }
let swordSaid = () => 'own';
export const onSword = (fn) => { swordSaid = fn; };
export const answered = (id) => !!(G.story && G.story[id]);
// outside any story (the hub, a mission off the list): what this player's Jedi did, for the one thing those go by (data/after-kast.js):
// whether General Kast is alive, and who has her place if she isn't (allies/kit.js says)
let lived = () => null;
export const bindLived = (fn) => { lived = fn; };
export function answer(id){
  if (id === 'sword') return swordSaid();   // (not a choice: 'lent' while the Jedi has no lightsaber of their own yet, else 'own': game/first-blade.js)
  if (id === 'actTwo') return G.actTwo || 'lothal';   // (Lothal first until the pick is made, as the chapters run)
  return (G.story && G.story[id]) || (G.chapter < 0 && lived(id)) || (CHOICE[id] && CHOICE[id].default) || null;
}
// (the same, by the answers of a saved run instead of this one's)
export const answerOf = (id, said) => said ? said[id] || (CHOICE[id] && CHOICE[id].default) || null : answer(id);
// (a party is playing: game/group-choice.js)
let party = () => false;
export const bindParty = (fn) => { party = fn; };
export const inParty = () => party();
let chosen = null;
export const onChoose = (fn) => { chosen = fn; };   // (game/keepsakes.js: what it leaves behind is told by it)
export function choose(id, key){ G.story = { ...(G.story || {}), [id]: key }; if (chosen) chosen(id, key); }
export const resetStory = () => { G.story = {}; };
// (Six's story marks no answer as either)
for (const c of SIX_CHOICES) for (const o of c.options) delete o.side;

// words with the run's choices filled in, all the way down: `{ by }` picks its answer's entry (or `else`), lists drop
// what resolves to nothing (but keep their places when `keep`: a list indexed by wave or objective)
export function storyWords(v, keep = false){
  if (v == null || typeof v !== 'object') return v;
  if (Array.isArray(v)){ const out = v.map(x => storyWords(x)); return keep ? out : out.filter(x => x != null); }
  if (v.by){ const a = answer(v.by); return storyWords(a != null && a in v ? v[a] : v.else, keep); }
  const out = {};
  for (const k in v) out[k] = storyWords(v[k], k === 'wave' || k === 'says');
  return out;
}

// something the story only has while nobody it needs is dead: `unless: { sera: 'struck' }` on a choice, or on a chapter's guest
export const stands = (c) => !c.unless || !Object.keys(c.unless).some(k => answer(k) === c.unless[k]);
// the choice a story asks after this chapter (or 'end'), if it hasn't been answered yet
// (`late`: one that isn't part of the chapter's close, but comes on its own once all of that is done: game/campaign.js nextChapter)
export function choiceAfter(story, after, late = false){
  return storyChoices(story).find(c => c.after === after && !c.inFight && stands(c) && (late || !c.late) && !(c.solo && party()) && !answered(c.id)) || null;
}
// every choice a story has, answered or not (the epilogue's recap), in the words this run has for it
// (`when`: one that is only asked of whoever gave those answers)
export const storyChoices = (story) => storyWords((CHOICES[story] || []).filter(c => !c.when || Object.entries(c.when).every(([id, key]) => answer(id) === key)));
