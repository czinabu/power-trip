// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MAP SCALE: which authored arenas are built wider than they were laid out, and the real cover laid into the open gaps
// of a map (the cover pass). Edit freely.

/* SPREAD — layout: the width (m) its builder was authored at. A level on that layout with a bigger `arena` is built at
   the authored size and pulled apart to fit (world/spread.js): the lanes and yards grow, the props keep their size, and
   the story missions' points move with them. How wide each is built is GROW, below. */
export const SPREAD = {
  jungle: 76, shipyard: 64, garrison: 60, frigate: 56, kamino: 60, chipworks: 60, warcamp: 64, canyon: 64, relay: 64,
  // the Mandalorian's story maps, grown the same way (see GROW)
  outpost: 60, covert: 60, barge: 60, holdfast: 60, citadel: 64,
  // Act IV's warship (built at its own width alone; a bigger co-op room pulls it apart like the rest)
  destroyer: 64,
};

/* GROW — layout: the width (m) it is always built at, at the least, whatever width the level or chapter asks for (world/arena.js
   grownLevel), pulled apart by SPREAD, in every mode that builds it (story, survival, sandbox, co-op). First done for the
   Mandalorian's 60 m courtyards; every story map since (Caleb, Dec 2026: "i need more room for these fights"). A co-op room for
   more heroes still grows on top (data/coop.js ROOM), up to the 100 m where a map turns into a battle map. */
export const GROW = {
  outpost: 96, covert: 96, barge: 92, holdfast: 96, citadel: 96,
  jungle: 98, shipyard: 98, garrison: 94, frigate: 86, kamino: 96, chipworks: 94, warcamp: 98, canyon: 98, relay: 98,
  destroyer: 96,
};

/* DUEL FLOOR — open floor round the spot where a story duel is fought (the mission's `at`), on every map in GROW that has one. Nothing the
   game adds to a map by itself goes inside `r` m of it: no cover, raised deck or landmark. On a SPREAD map the builder's own
   smaller props are pushed out as well, to `push` m from it, as long as they are no wider than `most` m and find free floor there;
   walls and buildings stay where they are. */
export const DUEL_FLOOR = { r: 10, push: 9, most: 7 };

/* HEADROOM — layout: how much taller what closes a room in stands (world/headroom.js): its outer walls and the frames overhead, from
   `from` m up, × this. Nothing a body reaches is changed: decks, cover and masts end under that, or are left out. For the rooms
   whose walls and roof stood a few body heights over the hero, however wide the floor was (Caleb, Dec 2026: "the sense of space isnt
   really there", of the warship). `wide`, `tall`: what counts as part of the room (m): a piece at least that long, or reaching that high */
export const HEADROOM = { from: 6.9, wide: 20, tall: 15, by: { destroyer: 3, frigate: 2.6, kamino: 1.8 } };

/* COVER FILL — real cover (something to put your back to: TROOPER.cover, player/trooper/cover.js) laid into the holes
   of a map, after its own builder and before the perches and the pathing grid (world/coverfill.js). It looks for the
   open floor furthest from any cover face at least 2 m long, and stands a piece there until no floor inside `ring`
   (share of the half size) is more than `hole` m from cover, or `max` pieces are down. Pieces keep `lane` m clear of
   every other solid (no new chokes for the brutes or the pathing grid), `keep` m clear of every mission point, the
   spawn, hazards and doors, and stand across the line to the middle, so they shelter you from the fight.
     style  what they are (world/coverfill.js STYLES): barricade · crates · sandbags · rocks · stone · plates · ice · logs
     big    the battle maps: longer walls, taller stacks, a coarser search
     sight  (m) nothing tall this near the middle line (x 0): for a room whose far end is there to be seen
   Layouts not listed get none (the walled training rooms and the sandbox rooms, the long chase, the hub). */
export const COVER_FILL = {
  // the ARC trooper's story
  jungle:    { style: 'logs',      hole: 6, max: 22 },
  shipyard:  { style: 'crates',    hole: 6, max: 24 },
  garrison:  { style: 'barricade', hole: 6, max: 22 },
  frigate:   { style: 'crates',    hole: 6, max: 22 },
  destroyer: { style: 'crates',    hole: 7,   max: 10 },
  kamino:    { style: 'barricade', hole: 6, max: 22 },
  chipworks: { style: 'crates',    hole: 6, max: 22 },
  warcamp:   { style: 'sandbags',  hole: 6, max: 24 },
  canyon:    { style: 'rocks',     hole: 6, max: 24 },
  relay:     { style: 'barricade', hole: 6, max: 24 },
  // the Mandalorian's story (grown to the trooper's scale: GROW above)
  crashnight: { style: 'plates',   hole: 6.5, max: 10 },
  saltflats: { style: 'plates',    hole: 6.5, max: 10 },
  outpost:   { style: 'stone',     hole: 6, max: 22 },
  covert:    { style: 'rocks',     hole: 6, max: 22 },
  barge:     { style: 'crates',    hole: 6, max: 20 },
  holdfast:  { style: 'logs',      hole: 6, max: 22 },
  citadel:   { style: 'barricade', hole: 6, max: 20, sight: 3.6 },
  // the trooper's sandbox room
  hangar:    { style: 'crates',    hole: 5.5, max: 10 },
  // survival's rotation (the campaign arenas every hero fights on)
  temple:    { style: 'stone',     hole: 6,   max: 10 },
  foundry:   { style: 'barricade', hole: 6,   max: 12 },
  plains:    { style: 'stone',     hole: 6,   max: 16 },
  // the battle maps (and the chapters staged on their plans)
  grassland: { style: 'sandbags',  hole: 7,   max: 40, big: true },
  approach:  { style: 'stone',     hole: 7,   max: 40, big: true },
  ironroad:  { style: 'barricade', hole: 7,   max: 40, big: true },
  icefront:  { style: 'ice',       hole: 7,   max: 40, big: true },
  graveyard: { style: 'plates',    hole: 7,   max: 50, big: true },
};
