// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The calls for aid's own plans of the maps you know (data/recuts.js), by slug. world/arena.js builds them.
import { buildShrine } from './forest-shrine.js';
import { buildLedgerYards } from './ledger-child.js';
import { buildSunkenRoad } from './temple-droid.js';
import { buildSpiralMarket } from './relic-thief.js';
import { buildDrownedDecks } from './drowned-holocron.js';
import { buildKnightsGraves } from './grave-knight.js';
import { buildIceGorge } from './long-trench.js';
import { buildLavaIslands } from './forge-rekindled.js';
import { buildHillFarm } from './tavi-home.js';
import { buildBrokenHull } from './wreckers-toll.js';
import { buildQuietShip } from './quiet-ship.js';
import { buildOtherDoor } from './other-door.js';
import { buildAshRoad } from './ash-road.js';
import { buildSeven } from './seven.js';
import { buildWardensClerk } from './wardens-clerk.js';
import { buildToveWreck } from './tove.js';
import { buildQuietHouse } from './quiet-house.js';
import { buildCitadelNight } from './citadel-night.js';
import { buildMiddleRoad } from './middle-road.js';
import { buildEmptyChair } from './empty-chair.js';

export const RECUT_BUILDERS = {
  'forest-shrine': buildShrine, 'ledger-child': buildLedgerYards, 'temple-droid': buildSunkenRoad,
  'relic-thief': buildSpiralMarket, 'drowned-holocron': buildDrownedDecks, 'grave-knight': buildKnightsGraves,
  'long-trench': buildIceGorge, 'forge-rekindled': buildLavaIslands, 'wreckers-toll': buildBrokenHull, 'tavi-home': buildHillFarm, 'quiet-ship': buildQuietShip, 'other-door': buildOtherDoor, 'ash-road': buildAshRoad, 'seven': buildSeven, 'wardens-clerk': buildWardensClerk, 'tove': buildToveWreck, 'quiet-house': buildQuietHouse, 'keeper': buildQuietHouse, 'empires-count': buildSeven, 'whoever-stays': buildSeven, 'black-ships': buildAshRoad, 'middle-road': buildMiddleRoad, 'empty-chair': buildEmptyChair, 'twenty-seven-nights': buildCitadelNight,
};
