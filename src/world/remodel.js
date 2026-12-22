// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* REMODEL: the last look pass over an arena, for the worlds whose signature buildings have been redrawn. It runs once the
   layout is finished (every solid placed, spread and audited: world/arena.js), so it can swap a box for a proper building
   and hang things on it without moving a wall, a lane or a perch. A builder names the meshes it wants redrawn with
   anchor(); the layout's own remodeller (below) finds them where they ended up. `?look=old` shows a map without it. */

import { shared } from '../state.js';
import { remodelSaltHollow } from './arenas/outpost-look.js';

const LOOKS = { outpost: remodelSaltHollow };
export const LOOK_OLD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') === 'old';

export function remodel(L, T){
  const fn = LOOKS[L.layout], at = shared.anchors || {};
  shared.anchors = null;
  if (fn && !LOOK_OLD) fn(shared.arenaGroup, at, T);
}
