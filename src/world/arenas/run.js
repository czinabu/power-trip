// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LONG ROAD (data/missions.js hardride): nothing here stands still. The arena is the few metres round the riders, and the
// canyon, the flats and the mine run past under them (speeder/road.js, speeder/scenery.js). Nothing solid is built: what stands
// in the road is the road's own (road.js blockIn).

import { shared } from '../../state.js';
import { buildScenery, warmScenery, layScenery } from '../../speeder/scenery.js';
import { startRoad } from '../../speeder/road.js';

export function buildRunArena(){
  buildScenery(shared.arenaGroup); warmScenery();
  startRoad(1 + Math.floor(Math.random() * 9000)); layScenery();
}
