// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* REMODEL: the last look pass over an arena, for the worlds whose signature buildings have been redrawn. It runs once the
   layout is finished (every solid placed, spread and audited: world/arena.js), so it can swap a box for a proper building
   and hang things on it without moving a wall, a lane or a perch. A builder names the meshes it wants redrawn in
   shared.anchors; the layout's own remodeller (below) finds them where they ended up. `?look=old` shows a map without it. */

import { shared } from '../state.js';
import { remodelSaltHollow } from './arenas/outpost-look.js';
import { remodelCovert } from './arenas/covert-look.js';
import { remodelSaltFlats } from './arenas/saltflats-look.js';
import { remodelBarge } from './arenas/barge-look.js';
import { remodelHoldfast } from './arenas/holdfast-look.js';
import { remodelCitadel } from './arenas/citadel-look.js';
import { remodelMeltworks } from './arenas/meltworks-look.js';
import { remodelIronRoad } from './arenas/ironroad-look.js';
import { remodelGraveyard } from './arenas/graveyard-look.js';
import { remodelKhelDar } from './arenas/pursuit-look.js';
import { remodelIceFront } from './arenas/icefront-look.js';
import { remodelTemple } from './arenas/temple-look.js';
import { remodelArchive } from './arenas/archive-look.js';
import { remodelRefuge } from './arenas/refuge-look.js';
import { remodelGrassSea } from './arenas/grassland-look.js';
import { remodelApproach } from './arenas/approach-look.js';
import { remodelSith } from './arenas/sith-look.js';
import { remodelPrison } from './arenas/prison-look.js';
import { remodelPens } from './arenas/pens-look.js';
import { remodelHangar } from './arenas/hangar-look.js';
import { remodelForgeworks } from './arenas/foundry-look.js';
import { remodelDojo } from './arenas/dojo-look.js';
import { remodelPlains } from './arenas/plains-look.js';
import { remodelJungle } from './arenas/jungle-look.js';
import { remodelKamino } from './arenas/kamino-look.js';
import { remodelGarrison } from './arenas/garrison-look.js';
import { remodelFrigate } from './arenas/frigate-look.js';
import { remodelChipworks } from './arenas/chipworks-look.js';
import { remodelWarcamp } from './arenas/warcamp-look.js';
import { remodelCanyon } from './arenas/canyon-look.js';
import { remodelRelay } from './arenas/relay-look.js';
import { remodelShipyard } from './arenas/shipyard-look.js';
import { remodelDestroyer } from './arenas/destroyer-look.js';
import { remodelSithGate } from './arenas/sith-gate-look.js';
import { remodelThrone } from './arenas/throne-look.js';
import { remodelHall } from './arenas/hall-look.js';
import { remodelForge } from './arenas/forge-look.js';
import { remodelTython } from './arenas/tython-look.js';
import { remodelCovertHub } from './arenas/covert-hub-look.js';
import { remodelCloneCitadel } from './arenas/clone-citadel-look.js';
import { remodelHeroShip } from './arenas/hero-ship-look.js';
import { paintOrvaneSets } from './zones/orvane-sets.js';
import { zoneGround } from './zones/zone-look.js';
import { zonePlan, paintSkyline } from './zone-stream.js';
import { remodelSallow } from './arenas/sallow.js';
import { remodelLongwater } from './arenas/longwater.js';
import { remodelMarrowmere } from './arenas/marrowmere.js';

const paintZone = (group, at, T) => { if (T.surf){ paintSkyline(); zoneGround(zonePlan(), T.pal); } };   // (an open zone's pieces are drawn chunk by chunk: world/zone-stream.js)

const paintOrvane = (group, at, T) => { paintOrvaneSets(); paintZone(group, at, T); };   // (Salt Hollow and the wreck, then the rest)

const LOOKS = { crashnight: remodelSaltFlats, saltflats: remodelSaltFlats, outpost: remodelSaltHollow, covert: remodelCovert, barge: remodelBarge, holdfast: remodelHoldfast, citadel: remodelCitadel,
  meltworks: remodelMeltworks, ironroad: remodelIronRoad, graveyard: remodelGraveyard, pursuit: remodelKhelDar, icefront: remodelIceFront, whitefield: remodelIceFront, underice: remodelIceFront,
  temple: remodelTemple, archive: remodelArchive, archiveRoute: remodelArchive, jedhaNight: remodelTemple, refuge: remodelRefuge,
  grassland: remodelGrassSea, prison: remodelPrison, foundry: remodelForgeworks, pens: remodelPens, hangar: remodelHangar, approach: remodelApproach, sith: remodelSith,
  dojo: remodelDojo, plains: remodelPlains, jungle: remodelJungle, kamino: remodelKamino,
  garrison: remodelGarrison, frigate: remodelFrigate, chipworks: remodelChipworks,
  warcamp: remodelWarcamp, canyon: remodelCanyon, relay: remodelRelay, shipyard: remodelShipyard,
  destroyer: remodelDestroyer, sithGate: remodelSithGate, throne: remodelThrone, hall: remodelHall, forge: remodelForge,
  tyHall: remodelTython, tyCouncil: remodelTython, tyLanding: remodelTython, tyTraining: remodelTython, tyArchive: remodelTython, tyTrophy: remodelTython, tyForge: remodelTython,
  mfForge: remodelCovertHub, mfClan: remodelCovertHub, mfPit: remodelCovertHub, mfVault: remodelCovertHub, mfHangar: remodelCovertHub,
  kmDeck: remodelCloneCitadel, kmWar: remodelCloneCitadel, kmRange: remodelCloneCitadel, kmHalls: remodelCloneCitadel, kmArmory: remodelCloneCitadel,
  shJedi: remodelHeroShip, shTrooper: remodelHeroShip, shMando: remodelHeroShip, shSith: remodelHeroShip,
  sallow: remodelSallow, longwater: remodelLongwater, marrowmere: remodelMarrowmere,
  zoJedha: paintZone, zoRuins: paintZone, zoTython: paintZone, zoOrvane: paintOrvane, zoKesh: paintZone, zoKheldar: paintZone, zoThane: paintZone, zoTessaril: paintZone, zoVell: paintZone, zoVorran: paintZone, zoJakku: paintZone, zoRemainder: paintZone };
export const LOOK_OLD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') === 'old';

export function remodel(L, T){
  const fn = LOOKS[L.layout], at = shared.anchors || {};
  shared.anchors = shared.groundPools = null;   // (done: the layout has drawn all of itself already)
  if (fn && !LOOK_OLD && !at.done) fn(shared.arenaGroup, at, T);
  shared.wingDim = null;
}
