// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S PATH, seen in play (game/jedi-path.js keeps it): the note when it changes, and the THREAD in the path's colour
// along the edges of their robes, on this hero and on every co-op partner (their profile card carries theirs).

import { G, player } from '../state.js';
import { PATHS } from '../data/jedi-paths.js';
import { onPath, pathOf, setGuards } from './jedi-path.js';
import { partnerCards, partnerPuppet } from '../net/partner.js';
import { dyeThread } from '../player/model/trim.js';
import { upToast } from './upgrades.js';

onPath((id, deep, was) => {
  if (!id || G.mode !== 'play') return;
  const P = PATHS[id];
  if (id !== was) upToast(P.title, P.lean, 'mast');
  else if (deep) upToast(P.title, P.deep, 'mast');
});

let t = 0;
export function updateJediPath(dt){   // once a frame (main.js)
  if ((t -= dt) > 0) return;
  t = 0.4;
  const own = pathOf(), guards = [];
  dyeThread(player, own.id && PATHS[own.id].dye, own.deep);
  for (const c of partnerCards()){
    const P = c.card && c.card.h === 'jedi' && partnerPuppet(c.slot);
    if (!P) continue;
    dyeThread(P, c.card.w && PATHS[c.card.w].dye, !!c.card.wd);
    if (c.card.w === 'guardian' && c.card.wd && P.group.visible) guards.push(P.group.position);
  }
  setGuards(guards);
}
