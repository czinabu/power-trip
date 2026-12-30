// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE JEDI HAS EQUIPPED, once per save file: the three forms they carry and the one in hand. Every mode starts with
// them (player/jedi/stance.js carryForms, game/saves.js restoreRun) and writes back what the player changes there: a
// chapter's meditation, the forms page, the sandbox's slots, 1 / 2 / 3, the wheel, G. The training's lessons hand out
// their own and never write here. (The powers chosen are the profile's: game/progression.js carryPowers.)
//
// A slot saved as '' was emptied on purpose (the ✕ on a slot): it stays empty. A null (a pick from before a form was
// learned) takes the most advanced learned form not yet in, so there are three when three are known.

import { G, isGunner, sixRun } from '../state.js';
import { FORMS, LOADOUT_SLOTS, STARTING_FORMS, cleanLoadout, forkClosed, migrateForm } from '../data/forms.js';
import { stanceUnlocked } from '../data/stances.js';
import { savedRuns } from './practice.js';

export const CARRY_KEY = 'sw_mission_forms';   // (its name from when only missions asked)
const HAND_KEY = 'sw_form_hand';
const read = (k) => { try { return localStorage.getItem(k); } catch(e){ return null; } };
const own = (k) => sixRun() ? k + '_six' : k;   // (Six carries their own: data/campaign-six.js)
const put = (k, v) => { try { if (localStorage.getItem(k) !== v) localStorage.setItem(k, v); } catch(e){} };
export function pickList(key){ try { const v = JSON.parse(read(key)); if (Array.isArray(v)) return v; } catch(e){} return null; }
// (a save from before the three were shared starts from its newest campaign run)
const lastRun = () => !sixRun() && savedRuns('jedi')[0] || {};
const saved = () => pickList(own(CARRY_KEY)) || lastRun().loadout || null;
export const formInHand = () => read(own(HAND_KEY)) || migrateForm(lastRun().stance) || null;

// the three this Jedi carries, out of the forms `known` here (in lore order), and which slots were emptied on purpose
export function carriedThree(fallback, known){
  let three = saved() || fallback;
  const cleared = Array.from({ length: LOADOUT_SLOTS }, (_, i) => three[i] === '');
  three = cleanLoadout(three).map(id => id && known.includes(id) ? id : null);
  if (!three.some(Boolean)){ three[0] = STARTING_FORMS[0]; cleared[0] = false; }
  const open = () => three.findIndex((id, i) => !id && !cleared[i]);
  for (const id of known.slice().reverse()){
    const at = open(); if (at < 0) break;
    three = slotIn(three, at, id);
  }
  return { loadout: three, cleared };
}
// `id` put in slot `at`, or the same three when the rules keep it out (none twice, one Form V, one Form VII)
function slotIn(three, at, id){
  if (three.includes(id)) return three;
  const clean = cleanLoadout(three.map((x, i) => i === at ? id : x));
  return clean.includes(id) && clean.filter(Boolean).length > three.filter(Boolean).length ? clean : three;
}
const mine = () => !isGunner() && !G.training;
const knownHere = (id) => !!FORMS[id] && FORMS[id].ready && stanceUnlocked(id) && !forkClosed(id, G.formFork);
// the slots were changed by hand (G.loadout holds them). An empty one keeps the form it held elsewhere when this run hasn't
// learned that form yet (a campaign begun again knows only the first ones); with a form to spare, it was emptied on purpose
export function rememberThree(){
  if (!mine()) return;
  const was = saved() || [];
  let out = G.loadout.slice();
  const spare = Object.keys(FORMS).some(id => knownHere(id) && G.loadout.some((x, i) => !x && slotIn(G.loadout, i, id) !== G.loadout));
  for (let i = 0; i < LOADOUT_SLOTS; i++) if (!out[i] && was[i] && FORMS[was[i]] && !knownHere(was[i])) out = slotIn(out, i, was[i]);
  put(own(CARRY_KEY), JSON.stringify(out.map((id, i) => id || (spare || was[i] === '' ? '' : null))));
  rememberHand();
}
export function rememberHand(){ if (mine() && G.stance) put(own(HAND_KEY), G.stance); }

// a save slot keeps what was equipped as it was made (game/saves.js); one from before that has its campaign run's
export const equippedNow = () => sixRun() ? { three: pickList(CARRY_KEY), hand: read(HAND_KEY) } : { three: saved(), hand: formInHand() };   // (the Jedi's own three, whoever is playing)
export function equipFrom(data){
  const run = data.hero === 'jedi' && data.run && data.run.tale !== 'six' ? data.run : null, e = data.equipped || (run && { three: run.loadout, hand: migrateForm(run.stance) });
  if (!e) return;
  if (Array.isArray(e.three)) put(CARRY_KEY, JSON.stringify(e.three));
  if (e.hand) put(HAND_KEY, e.hand);
}
