// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FLOOR A STORY DUEL IS FOUGHT ON (numbers: data/map-scale.js DUEL_FLOOR). Where the missions on a map stage their duels, read
// from their data, so whatever a map is given by rule after its builder has run keeps off it: cover (coverfill.js), raised decks
// (perches.js), landmarks (landmarks.js). A SPREAD map pushes its own small props out too (spread.js).
// The same in every mode that builds the map, so co-op screens agree.

import { shared } from '../state.js';
import { MISSIONS } from '../data/missions.js';
import { sideQuest, SIDE_PREFIX } from '../data/side-quests.js';
import { DUEL_FLOOR, GROW } from '../data/map-scale.js';

/* where they are, [x, z], as the map was laid out. Only on the maps given the room for it (GROW): on a smaller one, cover kept off the spot
   is cover pushed into the middle of the sandbox's own fights */
export function duelSpots(layout, cut){
  const out = [], add = at => { if (Array.isArray(at) && typeof at[0] === 'number' && !out.some(p => p[0] === at[0] && p[1] === at[1])) out.push([at[0], at[1]]); };
  if (!GROW[layout]) return [];
  const from = cut ? [sideQuest(SIDE_PREFIX + cut)] : Object.values(MISSIONS).filter(m => m && m.level && m.level.layout === layout);
  for (const m of from) for (const o of (m && m.objectives) || []){
    if (o.kind === 'duel' && o.at) Array.isArray(o.at) ? add(o.at) : Object.values(o.at).forEach(add);   // (a place of its own for each hero)
    else if (o.twist && o.twist.kind === 'draw') add(o.posts[0].at);   // (the street a draw is fought across: he has to see you down it, game/twists/draw.js)
  }
  return out;
}

/* ...and as they stand on this build, with the room each keeps: [x, z, r] */
export const duelFloors = (layout, cut) => duelSpots(layout, cut).map(([x, z]) => [...(shared.spreadAt ? shared.spreadAt(x, z) : [x, z]), DUEL_FLOOR.r]);
