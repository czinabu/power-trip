// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NOT YET: the two things the Mandalorian's story keeps for later, and which no page may give away before it does: the
// JETPACK (the Armorer forges it at the close of Act I) and the DARKSABER (Mustafar's choice). A page that lists what he can
// have, does or wears asks here first, and shows nothing in their place: no name, no lock, no count.
//
//   packKnown(), darkKnown()   has HIS story handed it out (another hero's doesn't count), or has he ever beaten it, or is it
//                              in his hands in the run being played (a lone mission, survival, the sandbox)?
//   veil(text)                 a line with whatever gives an unknown one away taken out: the brackets, the point (between
//                              ' · ') or the whole line that names it. '' when nothing is left: leave the row out
//   shownPart(row, id)         may this piece of the forge be listed yet?
//
// NEW GAME hides them again until that run earns them, unless the story was beaten before. What the pack looks like on his
// back in play is game/pack.js; the tests are in tools/smoke/not-yet.mjs.

import { G, player, isMando, ownsPack } from '../state.js';
import { chapterEarned, partOpen } from './wardrobe.js';

const PACK_AT = 'trial-first', DARK_AT = 'mustafar';   // (data/store.js 'jet1' and 'darksaber': the chapters that hand them out)
const told = (id) => chapterEarned('mando', id) || partOpen('mando', { won: 1 });
const inRun = () => G.mode !== 'menu' && isMando();
export const packKnown = () => inRun() && ownsPack() || told(PACK_AT);
export const darkKnown = () => inRun() && !!player.up.darksaber || told(DARK_AT);

// words that name only one half of a pair, and so lose that half and keep the other
const HALVES = [
  [packKnown, / (?:or|\/) Jetpack Slam/gi, ''], [darkKnown, / or Darksaber/g, ''],
  [packKnown, ' · hold for jetpack', ''], [packKnown, 'helmet mod, jetpack, vambraces', 'helmet mod, vambraces'],
  [packKnown, 'Vaults, climbs and slides refuel the jetpack; shots', 'Shots'],
];
const NAMES = [[packKnown, /jet ?pack|jet fuel/i], [darkKnown, /darksaber/i]];
export function veil(text){
  if (!text) return text;
  let t = String(text);
  for (const [known, re] of NAMES){
    if (!re.test(t) || known()) continue;
    for (const [k, from, to] of HALVES) if (k === known) t = t.replace(from, to);
    t = t.replace(/ ?\([^()]*\)/g, (m) => re.test(m) ? '' : m);
    t = t.split(' · ').filter(s => !re.test(s)).join(' · ');
  }
  return t;
}

// the forge's pieces that are the pack, or for it (data/beskar-forge.js)
export const shownPart = (row, id) => !(row === 'jetpack' || row === 'forged' && id === 'vented') || packKnown();
// a power, by its id in data/store.js
const OF_PACK = ['jet1', 'jet2', 'jet3', 'mslam', 'jetmissile'], OF_DARK = ['darksaber', 'dark'];
export const shownPower = (id) => OF_PACK.includes(id) ? packKnown() : OF_DARK.includes(id) ? darkKnown() : true;
