// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// OPEN ZONES: big places to roam between missions, far larger than any arena, reached from every hero's hub (a station in
// each: data/hub.js) and from the galaxy map on every hero's ship (data/hero-ships.js). The first is the OLD CITY OF
// JEDHA (open after Act I); the second is the RUINS OF THE SITH GATE, the dead city on the far side of the gate under
// Jedha (open after Act IV's first chapter). A zone is one level (world/arena.js builds its zo* layout
// through world/zone-stream.js) cut into square CHUNKS: every wall and roof is solid from the start (collision is plain
// data, and cheap), but a chunk's meshes are only built while someone is near it and thrown away once they are far, so
// phones and co-op hosts only ever draw the streets round them. game/zone.js runs the mode. Edit the words freely.
//
// A ZONE: { name, place, blurb, opensAfter (the chapter that opens it, or one per hero: { mando: id }; a hero with none has it from the start: game/zone-gate.js), size (metres across, square), chunk (metres across a chunk), seed, level (what buildArena
//   reads), spawn [x, z, yaw] where you land, districts, waystones, life (its patrols, people and secrets: data/zone-jedha.js),
//   foeLook (optional: the uniform its foes wear, as a story mission's: enemies/look.js), home (optional: the waystone
//   panel's line for the way home), door (optional: { hub, wing, x0, z0, x1, z1, y }, the way in from a hub on foot: up on it, back
//   through it. You land at `spawn` at height `y`, not on the ground: game/zone.js), speeder (optional: [x, z, yaw], where your speeder
//   waits as you land: speeder/free.js) }
// A DISTRICT: { id, name, kicker, x0, z0, x1, z1 (its rectangle; north is −z), line (the banner's line as you walk in) }.
//   A spot belongs to the first district whose rectangle holds it.
// A WAYSTONE: { id, name, x, z, district }: fast travel between the ones you have touched, and where you wake after a fall.
//   `gate` is the way out (back to the hub): the shuttle on the landing pad stands beside it.

import { LIFE as SHIP_LIFE, SIZE as SHIP_SIZE } from './remainder.js';
import { JEDHA_LIFE } from './zone-jedha.js';
import { RUINS_LIFE } from './zone-ruins.js';
import { TYTHON_LIFE } from './zone-tython.js';
import { KESH_LIFE, SIZE as KESH_SIZE } from './zone-kesh.js';
import { KHELDAR_QUESTS, AFTER as KHELDAR_AFTER } from './kheldar-quests.js';
import { KHELDAR_LIFE, SIZE as KHELDAR_SIZE } from './zone-kheldar.js';
import { THANE_QUESTS, AFTER as THANE_AFTER } from './thane-quests.js';
import { THANE_LIFE, SIZE as THANE_SIZE } from './zone-thane.js';
import { TESSARIL_LIFE, SIZE as TESSARIL_SIZE } from './zone-tessaril.js';
import { TESSARIL_QUESTS, AFTER as TESSARIL_AFTER } from './tessaril-quests.js';
import { VELL_LIFE, SIZE as VELL_SIZE } from './zone-vell.js';
import { VORRAN_LIFE, SIZE as VORRAN_SIZE } from './zone-vorran.js';
import { JAKKU_LIFE, SIZE as JAKKU_SIZE } from './zone-jakku.js';
import { JAKKU_QUESTS, AFTER as JAKKU_AFTER } from './jakku-quests.js';
import { VELL_QUESTS, AFTER as VELL_AFTER } from './vell-quests.js';
import { VORRAN_QUESTS, AFTER as VORRAN_AFTER } from './vorran-quests.js';
import { KESH_QUESTS, AFTER as KESH_AFTER } from './kesh-quests.js';
import { ORVANE_LIFE, SPEEDER_AT, SIZE as ORVANE_SIZE } from './zone-orvane.js';
import { CHOIR, CREWS, PIRATES, PURGE, TRAPPERS, TURNED } from './factions.js';

export const ZONE_PREFIX = 'zone:';
export const ZONE_TUNE = {
  build: 84,        // m: a chunk whose square comes this close to the camera is built (High and Medium quality)
  buildLow: 64,     // ...on Low quality (phones)
  drop: 112,        // m: a built chunk this far from every camera it serves is thrown away (a gap over `build`, so a hero
  dropLow: 88,      //    pacing along a chunk's edge doesn't build and drop it over and over)
  frameMs: 5,       // ms a frame may spend drawing the chunk being built, nearest first (the ones round the spawn are built at once)
  rush: 36,         // m: ...unless one is still missing this close to a camera: then it's built whole in one frame
  warm: 40,         // m: on arrival, every chunk this close is built before the loading screen lifts
  reach: 2.6,       // m: close enough to a waystone to use it
  respawn: 2.4,     // s from a fall to waking at the nearest touched waystone
  districtHold: 3,  // s a district's banner waits before another may show (walking a border doesn't flicker)
};

export const ZONES = {
  jedha: {
    name: 'THE OLD CITY OF JEDHA', place: 'JEDHA', short: 'OLD CITY',
    blurb: 'The holy city\'s oldest streets, half empty since the occupation. Pilgrims still come. So do the patrols.',
    // THE GATE (game/zone-gate.js): the chapter whose close opens it, per hero. 'trial-first' is Act I's last chapter in
    // every story (the Jedi's TRIAL OF THE WALL, the Mando's THE EXILE'S CHALLENGE, the trooper's BROTHERS IN ARMS).
    // Change it to any chapter id in data/campaign.js (e.g. 'mustafar', the end of Act II), or delete it to open it from the start.
    opensAfter: 'trial-first',
    size: 240, chunk: 48, seed: 1607, life: JEDHA_LIFE,
    level: { name: 'OPEN ZONE — THE OLD CITY OF JEDHA', sub: 'Roam the old city. The shuttle on the pad takes you home.', arena: 240, layout: 'zoJedha', waves: [], hazards: {} },
    spawn: [0, 96, Math.PI],
    districts: [
      { id: 'gate', name: 'THE PILGRIMS\' GATE', kicker: 'SOUTH', x0: -40, z0: 40, x1: 40, z1: 120,
        line: 'The landing pad, the old gatehouse and the caravan yard. The patrols leave pilgrims be here.' },
      { id: 'silent', name: 'THE SILENT QUARTER', kicker: 'SOUTH-WEST', x0: -120, z0: 40, x1: -40, z1: 120,
        line: 'Whole streets left empty when the occupation came. Some of the roofs have fallen in.' },
      { id: 'cistern', name: 'THE DROWNED CISTERN', kicker: 'SOUTH-EAST', x0: 40, z0: 40, x1: 120, z1: 120,
        line: 'The city\'s old water stair, flooded since the dam above it cracked. Something glows under the rock.' },
      { id: 'square', name: 'THE PILLAR SQUARE', kicker: 'THE MIDDLE', x0: -40, z0: -40, x1: 40, z1: 40,
        line: 'The crossroads of the old city, where the Guardian fell. Every road runs through here.' },
      { id: 'bazaar', name: 'THE LOWER BAZAAR', kicker: 'WEST', x0: -120, z0: -40, x1: -40, z1: 40,
        line: 'Awnings, stalls and the smell of spice. The traders stayed, and so did the people watching them.' },
      { id: 'garrison', name: 'THE GARRISON', kicker: 'EAST', x0: 40, z0: -40, x1: 120, z1: 40,
        line: 'The occupation\'s walled compound, built over the old guild halls. Every patrol in the city starts here.' },
      { id: 'workings', name: 'THE KYBER WORKINGS', kicker: 'NORTH-WEST', x0: -120, z0: -120, x1: -40, z1: -40,
        line: 'Quarry pits and catacomb mouths, dug for crystal long before the Republic. Mostly dug out. Mostly.' },
      { id: 'temple', name: 'THE TEMPLE OF THE FIRST LIGHT', kicker: 'NORTH', x0: -40, z0: -120, x1: 40, z1: -40,
        line: 'The oldest temple in the city, broken open but still standing. The quiet here is very old.' },
      { id: 'shrines', name: 'THE HOLLOW SHRINES', kicker: 'NORTH-EAST', x0: 40, z0: -120, x1: 120, z1: -40,
        line: 'A field of standing stones and little domed shrines, one for every pilgrim who never went home.' },
    ],
    waystones: [
      { id: 'gate', name: 'PILGRIMS\' GATE', x: 10, z: 84, district: 'gate', gate: true },
      { id: 'square', name: 'PILLAR SQUARE', x: 12, z: 18, district: 'square' },
      { id: 'bazaar', name: 'LOWER BAZAAR', x: -78, z: 12, district: 'bazaar' },
      { id: 'temple', name: 'TEMPLE STEPS', x: 12, z: -50, district: 'temple' },
      { id: 'cistern', name: 'CISTERN STAIR', x: 62, z: 62, district: 'cistern' },
      { id: 'shrines', name: 'HOLLOW SHRINES', x: 64, z: -62, district: 'shrines' },
      { id: 'workings', name: 'KYBER WORKINGS', x: -62, z: -60, district: 'workings' },
      { id: 'silent', name: 'SILENT QUARTER', x: -60, z: 64, district: 'silent' },
    ],
  },
  // THE RUINS OF THE SITH GATE (world/zones/ruins-plan.js): Darth Kharel's dead city, a thousand years buried on the far
  // side of the gate under the Jedha temple. General Kast's camp holds the threshold; the Hollow Choir holds the rest.
  // It opens with the gate: once this hero has closed THE GATE WAKES, Act IV's first chapter (game/zone-gate.js).
  ruins: {
    name: 'THE RUINS OF THE SITH GATE', place: 'THE SITH GATE', short: 'GATE RUINS',
    blurb: 'Kharel\'s dead city, through the gate under Jedha. The old legion holds the threshold. The Hollow Choir holds the rest.',
    opensAfter: 'gate-wake', without: ['six'],
    size: 240, chunk: 48, seed: 4113, life: RUINS_LIFE, foeLook: CHOIR,
    home: { line: 'Walk back through the gate to Jedha, and home. You can come back any time.', guest: 'Walk back through the gate and home. The rest of the party stays in the ruins.' },
    level: { name: 'OPEN ZONE — THE RUINS OF THE SITH GATE', sub: 'Roam the dead city. The gate behind you leads home.', arena: 240, layout: 'zoRuins', waves: [], hazards: {} },
    spawn: [0, 93, Math.PI],
    districts: [
      { id: 'threshold', name: 'THE THRESHOLD', kicker: 'SOUTH', x0: -40, z0: 40, x1: 40, z1: 120,
        line: 'The gate\'s far side, and the old legion\'s camp in its forecourt. The Choir keeps clear of the soldiers here.' },
      { id: 'barrows', name: 'THE BARROW FIELD', kicker: 'SOUTH-WEST', x0: -120, z0: 40, x1: -40, z1: 120,
        line: 'Grave mounds and tombs: the Jedi who fell burying him, laid down where they fell.' },
      { id: 'mere', name: 'THE BLACK MERE', kicker: 'SOUTH-EAST', x0: 40, z0: 40, x1: 120, z1: 120,
        line: 'A drowned court of the old city. The water is black, and perfectly still, and it hums.' },
      { id: 'avenue', name: 'THE AVENUE OF THE UNBURIED', kicker: 'THE MIDDLE', x0: -40, z0: -40, x1: 40, z1: 40,
        line: 'His statues line the road to his tomb, every one with the same worn-away face. The Jedi pulled the biggest down.' },
      { id: 'cloister', name: 'THE CHOIR\'S CLOISTER', kicker: 'WEST', x0: -120, z0: -40, x1: -40, z1: 40,
        line: 'Where the Hollow Choir slept and sang. Some of the stones are still singing.' },
      { id: 'bastion', name: 'THE CHOIR\'S BASTION', kicker: 'EAST', x0: 40, z0: -40, x1: 120, z1: 40,
        line: 'The Choir\'s walled hold, raised over the dead city\'s barracks. Every patrol in the ruins marches out of it.' },
      { id: 'scar', name: 'THE BLEEDING SCAR', kicker: 'NORTH-WEST', x0: -120, z0: -120, x1: -40, z1: -40,
        line: 'The Choir\'s quarry, dug for crystal close to his tomb. Every crystal they found had turned red.' },
      { id: 'tomb', name: 'THE TOMB OF KHAREL', kicker: 'NORTH', x0: -40, z0: -120, x1: 40, z1: -40,
        line: 'The barrow-temple the Jedi raised over his grave, broken open from the inside. It is empty now. Mostly.' },
      { id: 'masks', name: 'THE FIELD OF MASKS', kicker: 'NORTH-EAST', x0: 40, z0: -120, x1: 120, z1: -40,
        line: 'The Choir bury their dead standing, a mask on every stone. There are a great many stones.' },
    ],
    waystones: [
      { id: 'threshold', name: 'THE THRESHOLD', x: 10, z: 84, district: 'threshold', gate: true },
      { id: 'avenue', name: 'PLAZA OF THE FALLEN', x: 12, z: 18, district: 'avenue' },
      { id: 'cloister', name: 'CLOISTER COURT', x: -78, z: 4, district: 'cloister' },
      { id: 'tomb', name: 'TOMB STEPS', x: 12, z: -50, district: 'tomb' },
      { id: 'mere', name: 'MERE STAIR', x: 62, z: 62, district: 'mere' },
      { id: 'masks', name: 'FIELD OF MASKS', x: 64, z: -62, district: 'masks' },
      { id: 'scar', name: 'BLEEDING SCAR', x: -62, z: -60, district: 'scar' },
      { id: 'barrows', name: 'BARROW FIELD', x: -60, z: 70, district: 'barrows' },
    ],
  },
  // THE VALLEY OUTSIDE THE HIDDEN TEMPLE (world/zones/tython-plan.js, game/valley.js): down the stair from the temple's landing
  // platform. The Jedi walks out to it from the start; the other two only hear of it once the three stories meet in Act IV.
  // Four of its places have nothing to do in them yet (the library, the field of names, the seeing stone, the first forge).
  tython: {
    name: 'THE HIDDEN VALLEY OF TYTHON', place: 'TYTHON', short: 'HIDDEN VALLEY',
    blurb: 'The green valley outside the hidden temple. No patrols, no Empire. Something has the beasts frightened.',
    opensAfter: { mando: 'gate-wake', trooper: 'gate-wake' }, without: ['six'],   // (a Sith hasn't found it: game/zone-gate.js zoneAway)
    size: 384, chunk: 48, seed: 7741, far: true, life: TYTHON_LIFE,
    home: { line: 'Back up the stair and into the temple. The valley will be here.', guest: 'Back up the stair and home. The rest of the party stays in the valley.' },
    door: { hub: 'temple', wing: 'hall', x0: -14, z0: 181, x1: 14, z1: 188, y: 18 },
    level: { name: 'OPEN ZONE — THE HIDDEN VALLEY OF TYTHON', sub: 'Walk the valley. The stair behind you leads back to the temple.', arena: 384, layout: 'zoTython', waves: [], hazards: {} },
    spawn: [0, 175.6, Math.PI],
    districts: [
      { id: 'stair', name: 'THE TEMPLE STAIR', kicker: 'SOUTH', x0: -18, z0: 104, x1: 100, z1: 192,
        line: 'The temple\'s own front step, worn hollow by a thousand years of feet. Yours are the first in a while.' },
      { id: 'grove', name: 'THE YOUNG GROVE', kicker: 'SOUTH-WEST', x0: -66, z0: 104, x1: -18, z1: 192,
        line: 'Rings of stone, most of them empty. Everyone who finds their way home plants a tree here.' },
      { id: 'meadow', name: 'GREATHORN MEADOW', kicker: 'WEST', x0: -192, z0: 22, x1: -66, z1: 192,
        line: 'Long grass and old standing rock. The herd is keeping to the far side of it.' },
      { id: 'ridge', name: 'HOWLING RIDGE', kicker: 'NORTH-WEST', x0: -192, z0: -192, x1: -64, z1: 22,
        line: 'You can hear them from here. They do not sound like they are hunting.' },
      { id: 'library', name: 'THE DROWNED LIBRARY', kicker: 'EAST', x0: 62, z0: -4, x1: 192, z1: 76,
        line: 'The lake came up and the library stayed where it was. Its lamps have been out for a very long time.' },
      { id: 'names', name: 'THE FIELD OF NAMES', kicker: 'SOUTH-EAST', x0: 100, z0: 76, x1: 192, z1: 192,
        line: 'A stone for every Jedi the temple has buried. Some of the newest have no name yet.' },
      { id: 'forge', name: 'THE FIRST FORGE', kicker: 'NORTH-EAST', x0: 70, z0: -192, x1: 192, z1: -48,
        line: 'They say the first lightsaber was lit here. The hearth is cold.' },
      { id: 'seeing', name: 'THE SEEING STONE', kicker: 'NORTH', x0: -64, z0: -192, x1: 70, z1: -100,
        line: 'One stone on a bare hill, older than the temple. The wind stops when you stand beside it.' },
      { id: 'heart', name: 'THE LONG VALLEY', kicker: 'THE MIDDLE', x0: -192, z0: -192, x1: 192, z1: 192,
        line: 'The river, the pines, and one old road up the middle of it.' },
    ],
    waystones: [
      { id: 'stair', name: 'TEMPLE STAIR', x: 13, z: 131, district: 'stair', gate: true },
      { id: 'meadow', name: 'MEADOW EDGE', x: -62, z: 66, district: 'heart' },
      { id: 'bridge', name: 'THE OLD BRIDGE', x: 16, z: 8, district: 'heart' },
      { id: 'ridge', name: 'FOOT OF THE RIDGE', x: -100, z: -10, district: 'ridge' },
      { id: 'lake', name: 'THE LAKE SHORE', x: 62, z: 57, district: 'library' },
      { id: 'seeing', name: 'BELOW THE STONE', x: 15, z: -92, district: 'seeing' },
      { id: 'forge', name: 'THE COLD HEARTH', x: 96, z: -84, district: 'forge' },
    ],
  },
  // THE SALT FLATS OF ORVANE (world/zones/orvane-plan.js): Salt Hollow and the country round it, nine hundred metres of it, for a
  // speeder (speeder/free.js). It opens once a hero's own story is over (data/zone-orvane.js has where everything stands).
  orvane: {
    name: 'THE SALT FLATS OF ORVANE', place: 'ORVANE', short: 'SALT FLATS',
    blurb: 'Salt Hollow, and the white country round it. Your speeder is by the landing pad.',
    opensAfter: 'exegol',   // (the last chapter of every hero's own story)
    size: ORVANE_SIZE, chunk: 80, seed: 2207, far: true, life: ORVANE_LIFE, speeder: SPEEDER_AT, foeLook: PIRATES,
    level: { name: 'OPEN ZONE — THE SALT FLATS OF ORVANE', sub: 'Ride where you like. The ship on the pad takes you home.', arena: ORVANE_SIZE, layout: 'zoOrvane', waves: [], hazards: {} },
    spawn: [6, 18, Math.PI],
    districts: [
      { id: 'hollow', name: 'SALT HOLLOW', kicker: 'THE MIDDLE', x0: -66, z0: -66, x1: 66, z1: 66,
        line: 'One street, one well and a cantina. Everybody here cuts salt, or sells to somebody who does.' },
      { id: 'works', name: 'THE SALT WORKS', kicker: 'WEST', x0: -240, z0: -90, x1: -66, z1: 90,
        line: 'The ponds go from green to pink as they dry. A widow runs it, and she runs it well.' },
      { id: 'yard', name: 'THE SKIFF YARD', kicker: 'NORTH-WEST', x0: -480, z0: -480, x1: -230, z1: -150,
        line: 'War skiffs, stripped down and sold on. The pirates mind it now.' },
      { id: 'bones', name: 'THE LONG BONES', kicker: 'NORTH', x0: -130, z0: -420, x1: 170, z1: -268,
        line: 'This was a sea once, and this swam in it. The road goes in at the ribs.' },
      { id: 'wreck', name: 'THE FREIGHTER', kicker: 'NORTH-EAST', x0: 190, z0: -320, x1: 340, z1: -160,
        line: 'It came down six years ago with everyone aboard but one. The salt pickers have had most of it since.' },
      { id: 'mine', name: 'THE RED MINE', kicker: 'SOUTH-EAST', x0: 230, z0: 120, x1: 480, z1: 330,
        line: 'They dug for the red under the salt until the roof started talking. It runs a long way in.' },
      { id: 'covert', name: 'THE BURNED COVERT', kicker: 'SOUTH-WEST', x0: -400, z0: 220, x1: -170, z1: 400,
        line: 'A clan lived in this canyon. Somebody comes back to sweep the salt off the names.' },
      { id: 'mirror', name: 'THE MIRROR', kicker: 'SOUTH', x0: -110, z0: 240, x1: 170, z1: 420,
        line: 'A hand of brine on flat salt. There is as much sky under you as over you.' },
      { id: 'flats', name: 'THE OPEN FLATS', kicker: 'ORVANE', x0: -480, z0: -480, x1: 480, z1: 480,
        line: 'White salt, red under it. Whatever crosses it leaves a line anyone can follow.' },
    ],
    waystones: [
      { id: 'hollow', name: 'SALT HOLLOW', x: -12.5, z: 21, district: 'hollow', gate: true },
      { id: 'works', name: 'THE WIDOW\'S DOOR', x: -206, z: 14, district: 'works' },
      { id: 'yard', name: 'THE SKIFF YARD', x: -307, z: -202, district: 'yard' },
      { id: 'bones', name: 'UNDER THE BONES', x: 29, z: -284, district: 'bones' },
      { id: 'wreck', name: 'THE FURROW', x: 259, z: -181, district: 'wreck' },
      { id: 'mine', name: 'THE MINE ROAD', x: 304, z: 166, district: 'mine' },
      { id: 'covert', name: 'THE CANYON MOUTH', x: -226, z: 249, district: 'covert' },
      { id: 'mirror', name: 'THE MIRROR\'S EDGE', x: 7, z: 246, district: 'mirror' },
    ],
  },
  // THE RED CANYONS OF KESH (world/zones/kesh-plan.js): the Marshal's garrison, still sat round its fires under his dead spire. It opens once
  // a hero's own story is over, as Orvane does (data/zone-kesh.js has where everything stands).
  kesh: {
    name: 'THE RED CANYONS OF KESH', place: 'KESH', short: 'RED CANYONS',
    blurb: 'The Marshal\'s garrison is still there. Nobody told them to go home.',
    opensAfter: 'exegol',
    size: KESH_SIZE, chunk: 48, seed: 6601, far: true, life: { ...KESH_LIFE, quests: KESH_QUESTS, after: { quest: 'quiet', threat: KESH_AFTER.threat } }, foeLook: TURNED,
    level: { name: 'OPEN ZONE — THE RED CANYONS OF KESH', sub: 'The fires are over the rise. The shuttle takes you home.', arena: KESH_SIZE, layout: 'zoKesh', waves: [], hazards: {} },
    spawn: [2, 187, Math.PI],
    districts: [
      { id: 'landing', name: 'THE SOUTH LANDING', kicker: 'SOUTH', x0: -36, z0: 128, x1: 40, z1: 240,
        line: 'Out of sight of everything. Whoever set a pad down here did not want it on a list.' },
      { id: 'narrows', name: 'THE NARROWS', kicker: 'SOUTH-WEST', x0: -166, z0: 104, x1: -36, z1: 160,
        line: 'Water cut this, and it took its time. You can touch both walls.' },
      { id: 'trail', name: 'THE LAST CAMP', kicker: 'WEST', x0: -240, z0: 8, x1: -92, z1: 200,
        line: 'You hunted him up this canyon once. His tents are still standing.' },
      { id: 'well', name: 'THE SWEET WELL', kicker: 'SOUTH-EAST', x0: 40, z0: 64, x1: 240, z1: 200,
        line: 'The only sweet water for a day\'s walk. Everybody who fights over it drinks here first.' },
      { id: 'houses', name: 'THE CLIFF HOUSES', kicker: 'EAST', x0: 100, z0: -44, x1: 240, z1: 64,
        line: 'Kesh was never in the Republic, and it did not ask for the Empire. It built upwards, and waited.' },
      { id: 'stock', name: 'THE STOCKADE', kicker: 'NORTH-EAST', x0: 92, z0: -190, x1: 240, z1: -44,
        line: 'The men who said no out loud were put in here. It is empty. Nobody will tell you why.' },
      { id: 'pool', name: 'THE MOTOR POOL', kicker: 'NORTH-WEST', x0: -240, z0: -184, x1: -84, z1: 8,
        line: 'Walkers and gunships from the old war. They still get polished.' },
      { id: 'shore', name: 'THE DEAD SPIRE', kicker: 'NORTH', x0: -240, z0: -240, x1: 240, z1: -140,
        line: 'Every order they ever took came down from this. It has not said a word since you were last here.' },
      { id: 'fires', name: 'A THOUSAND FIRES', kicker: 'THE GARRISON', x0: -240, z0: -240, x1: 240, z1: 240,
        line: 'Clones, eight years on. Nobody told them to stop, so they have not.' },
    ],
    waystones: [
      { id: 'landing', name: 'THE SOUTH LANDING', x: -7, z: 181, district: 'landing', gate: true },
      { id: 'fires', name: 'THE EDGE OF THE FIRES', x: 14, z: 60, district: 'fires' },
      { id: 'trail', name: 'THE LAST CAMP', x: -176, z: 128, district: 'trail' },
      { id: 'well', name: 'THE SWEET WELL', x: 134, z: 114, district: 'well' },
      { id: 'houses', name: 'UNDER THE CLIFF HOUSES', x: 150, z: -8, district: 'houses' },
      { id: 'pool', name: 'THE MOTOR POOL', x: -118, z: -92, district: 'pool' },
      { id: 'stock', name: 'THE STOCKADE ROAD', x: 166, z: -92, district: 'stock' },
      { id: 'shore', name: 'THE BLACK BEACH', x: -8, z: -176, district: 'shore' },
    ],
  },
  // KHEL DAR BY NIGHT (world/zones/kheldar-plan.js): a port city under a Star Destroyer, where nobody looks at you twice until you run. It opens
  // once a hero's own story is over, as Orvane and Kesh do (data/zone-kheldar.js has where everything stands).
  kheldar: {
    name: 'KHEL DAR BY NIGHT', place: 'KHEL DAR', short: 'THE PORT',
    blurb: 'Nobody here asks questions. The Star Destroyer over the market makes sure of it.',
    opensAfter: 'exegol',
    size: KHELDAR_SIZE, chunk: 48, seed: 7204, far: true, life: { ...KHELDAR_LIFE, quests: KHELDAR_QUESTS, after: { quest: 'fall', threat: KHELDAR_AFTER.threat } },
    level: { name: 'OPEN ZONE — KHEL DAR BY NIGHT', sub: 'Walk. Do not run. The shuttle takes you home.', arena: KHELDAR_SIZE, layout: 'zoKheldar', waves: [], hazards: {} },
    spawn: [0, 196, Math.PI],
    districts: [
      { id: 'landing', name: 'THE HUMPBACK BRIDGE', kicker: 'SOUTH', x0: -58, z0: 104, x1: 60, z1: 240,
        line: 'Everybody who comes to Khel Dar crosses it once, and stops at the top.' },
      { id: 'market', name: 'THE NIGHT MARKET', kicker: 'UNDER THE SHIP', x0: -62, z0: -50, x1: 62, z1: 42,
        line: 'It used to close at dawn. Under the ship there is no dawn, so it does not close.' },
      { id: 'sinks', name: 'THE LOW TOWN', kicker: 'WEST', x0: -240, z0: -112, x1: -118, z1: 104,
        line: 'Eleven streets under water, since the governor switched the pumps off to save the money.' },
      { id: 'docks', name: 'THE BERTHS', kicker: 'EAST', x0: 118, z0: -112, x1: 240, z1: 104,
        line: 'Half of what lands here is not on a list. The other half paid to be on one.' },
      { id: 'old', name: 'OLD KHEL DAR', kicker: 'NORTH-WEST', x0: -240, z0: -240, x1: -58, z1: -112,
        line: 'The sandstone town the port grew up round. Thick walls, bad doors, and nobody has ever counted the rooms.' },
      { id: 'odds', name: 'THE LONG ODDS', kicker: 'NORTH-EAST', x0: 62, z0: -240, x1: 240, z1: -112,
        line: 'The house always wins. The governor has been told this, and does not believe it.' },
      { id: 'stacks', name: 'THE STACKS', kicker: 'SOUTH-WEST', x0: -240, z0: 104, x1: -58, z1: 240,
        line: 'The boxes came off freighters. So did the people in them.' },
      { id: 'guild', name: 'GUILD ROW', kicker: 'SOUTH-EAST', x0: 60, z0: 104, x1: 240, z1: 240,
        line: 'Hunters drink here, and leave the work at the door. It is the only law on Khel Dar anybody keeps.' },
      { id: 'seat', name: 'THE GOVERNOR\'S SEAT', kicker: 'NORTH', x0: -58, z0: -240, x1: 62, z1: -140,
        line: 'The only straight thing in the city, and the only dry floor.' },
      { id: 'avenue', name: 'KHEL DAR', kicker: 'THE AVENUE', x0: -240, z0: -240, x1: 240, z1: 240,
        line: 'Every sign on it says something different, and all of them mean come in.' },
    ],
    waystones: [
      { id: 'landing', name: 'THE LANDING', x: -13, z: 192, district: 'landing', gate: true },
      { id: 'market', name: 'THE EDGE OF THE MARKET', x: 13, z: 44, district: 'market' },
      { id: 'sinks', name: 'THE DRY STEPS', x: -118, z: 14, district: 'sinks' },
      { id: 'docks', name: 'THE BERTHS', x: 137, z: -6, district: 'docks' },
      { id: 'old', name: 'THE OLD GATE', x: -122, z: -134, district: 'old' },
      { id: 'odds', name: 'THE LONG ODDS', x: 128, z: -116.5, district: 'odds' },
      { id: 'stacks', name: 'THE STACKS', x: -118, z: 188, district: 'stacks' },
      { id: 'guild', name: 'GUILD ROW', x: 122, z: 140, district: 'guild' },
      { id: 'seat', name: 'THE GOVERNOR\'S ROAD', x: 14, z: -150, district: 'seat' },
    ],
  },
  // THE HIGH FOREST OF THANE (world/zones/thane-plan.js): a road hung between the great cedars, and trappers under it who never look up. It
  // opens once a hero's own story is over, as the others do (data/zone-thane.js has where everything stands).
  thane: {
    name: 'THE HIGH FOREST OF THANE', place: 'THANE', short: 'THE HIGH FOREST',
    blurb: 'A road hung between the great cedars, eighty feet up. The trappers underneath have never looked.',
    opensAfter: 'exegol',
    size: THANE_SIZE, chunk: 48, seed: 7205, far: true, life: { ...THANE_LIFE, quests: THANE_QUESTS, after: { quest: 'worth', threat: THANE_AFTER.threat } }, foeLook: TRAPPERS,
    level: { name: 'OPEN ZONE — THE HIGH FOREST OF THANE', sub: 'Stay up where you can. The shuttle takes you home.', arena: THANE_SIZE, layout: 'zoThane', waves: [], hazards: {} },
    spawn: [0, 199, Math.PI],
    districts: [
      { id: 'landing', name: 'THE FALLEN GIANT', kicker: 'SOUTH', x0: -50, z0: 138, x1: 50, z1: 240,
        line: 'She came down before there were people here to hear it. Everybody who arrives walks through her.' },
      { id: 'village', name: 'THE MOTHER CEDAR', kicker: 'THE VILLAGE', x0: -62, z0: -64, x1: 62, z1: 52,
        line: 'Forty families, one tree. Nobody up there has ever asked who owns it.' },
      { id: 'fort', name: 'THE OLD HOLDFAST', kicker: 'WEST', x0: -240, z0: -60, x1: -112, z1: 60,
        line: 'Somebody built it to hold the forest. The forest has been very patient about it.' },
      { id: 'farm', name: 'THE HILL FARM', kicker: 'NORTH-WEST', x0: -240, z0: -240, x1: -112, z1: -84,
        line: 'The door is open and the rows are straight. Whoever kept it meant to come back.' },
      { id: 'cutting', name: 'THE CUTTING', kicker: 'NORTH', x0: -112, z0: -240, x1: 112, z1: -150,
        line: 'You can count the rings, if you have a week. They took each one down in a morning.' },
      { id: 'camp', name: 'THE TRAPPERS\' CAMP', kicker: 'NORTH-EAST', x0: 100, z0: -240, x1: 240, z1: -100,
        line: 'Paid by the head, and not particular whose.' },
      { id: 'fall', name: 'THE LONG FALL', kicker: 'EAST', x0: 150, z0: -100, x1: 240, z1: 84,
        line: 'It is loud enough to hide behind. Something has.' },
      { id: 'glade', name: 'THE SALT GLADE', kicker: 'SOUTH-EAST', x0: 92, z0: 84, x1: 240, z1: 240,
        line: 'The greathorns come for the salt, and the quiet. Bring the second.' },
      { id: 'roots', name: 'THE DARK ROOTS', kicker: 'SOUTH-WEST', x0: -240, z0: 84, x1: -92, z1: 240,
        line: 'The light stops halfway down. What lives under it has never missed it.' },
      { id: 'forest', name: 'THE HIGH FOREST', kicker: 'THANE', x0: -240, z0: -240, x1: 240, z1: 240,
        line: 'There are two roads through it. The people who live here only use the upper one.' },
    ],
    waystones: [
      { id: 'landing', name: 'THE FALLEN GIANT', x: -13, z: 192, district: 'landing', gate: true },
      { id: 'village', name: 'UNDER THE MOTHER CEDAR', x: 18, z: 12, district: 'village' },
      { id: 'fort', name: 'THE HOLDFAST GATE', x: -116, z: 8, district: 'fort' },
      { id: 'farm', name: 'THE HILL FARM', x: -128, z: -128, district: 'farm' },
      { id: 'cutting', name: 'THE EDGE OF THE CUTTING', x: 12, z: -146, district: 'cutting' },
      { id: 'camp', name: 'ABOVE THE CAMP', x: 112, z: -122, district: 'camp' },
      { id: 'fall', name: 'THE POOL', x: 160, z: 26, district: 'fall' },
      { id: 'glade', name: 'THE SALT GLADE', x: 122, z: 128, district: 'glade' },
      { id: 'roots', name: 'WHERE THE LIGHT STOPS', x: -112, z: 118, district: 'roots' },
    ],
  },
  // THE WELL OF TESSARIL (world/zones/tessaril-plan.js): the prison moon. A pit in four steps, two thousand cells, and one lamp on a tower that looks at all
  // of it once in twenty-one seconds. It opens once a hero's own story is over, as the others do (data/zone-tessaril.js has where everything stands).
  tessaril: {
    name: 'THE WELL OF TESSARIL', place: 'TESSARIL', short: 'THE WELL',
    blurb: 'Two thousand cells, one lamp, and no sun. The lamp looks at everything once in twenty-one seconds.',
    opensAfter: 'exegol',
    size: TESSARIL_SIZE, chunk: 48, seed: 7306, far: true, life: { ...TESSARIL_LIFE, quests: TESSARIL_QUESTS, after: { quest: 'full', threat: TESSARIL_AFTER.threat } }, foeLook: PURGE,
    level: { name: 'OPEN ZONE — THE WELL OF TESSARIL', sub: 'Stay out of the light. The shuttle takes you home.', arena: TESSARIL_SIZE, layout: 'zoTessaril', waves: [], hazards: {} },
    spawn: [0, 201, Math.PI],
    // (the first that fits is where you are: the fallen corner lies across the steps, and the steps lie one inside the other)
    districts: [
      { id: 'fallen', name: 'THE FALLEN CORNER', kicker: 'NORTH-WEST', x0: -240, z0: -240, x1: -88, z1: -88,
        line: 'The rock came down two winters ago and took forty cells with it. Nobody has put it in a report.' },
      { id: 'water', name: 'THE BLACK WATER', kicker: 'THE BOTTOM', x0: -42, z0: -42, x1: 42, z1: 42,
        line: 'It is lower than the sea. You can hear the sea thinking about it.' },
      { id: 'deep', name: 'THE DEEP CELLS', kicker: 'THE FIRST STEP', x0: -80, z0: -80, x1: 80, z1: 80,
        line: 'The ones they are most afraid of. A schoolteacher, mostly, and people like her.' },
      { id: 'yard', name: 'THE YARD', kicker: 'THE SECOND STEP', x0: -122, z0: -122, x1: 122, z1: 122,
        line: 'An hour a day, in a square, and nobody has ever been told which way to walk.' },
      { id: 'upper', name: 'THE UPPER CELLS', kicker: 'THE THIRD STEP', x0: -166, z0: -166, x1: 166, z1: 166,
        line: 'White lamp, grey door. White lamp, grey door. It is a while before you hear them breathing.' },
      { id: 'dock', name: 'THE VISITORS\' DOCK', kicker: 'SOUTH', x0: -50, z0: 166, x1: 58, z1: 240,
        line: 'Every tenth day a boat. This far, and no further.' },
      { id: 'waiting', name: 'THE WAITING', kicker: 'SOUTH-WEST', x0: -240, z0: 166, x1: -50, z1: 240,
        line: 'They were told a week. Some of them have put in shelves.' },
      { id: 'landing', name: 'THE LANDING DECK', kicker: 'NORTH-EAST', x0: 110, z0: -240, x1: 240, z1: -60,
        line: 'The pods come in full. You could learn a lot from how high they sit when they leave.' },
      { id: 'pens', name: 'THE OLD PENS', kicker: 'NORTH', x0: -60, z0: -240, x1: 110, z1: -166,
        line: 'Every door is open. Somebody opened them, and nobody here has had the heart to shut them.' },
      { id: 'pumps', name: 'THE SEA PUMPS', kicker: 'EAST', x0: 166, z0: -60, x1: 240, z1: 100,
        line: 'If they stop, the sea comes in at the bottom and works its way up. So they do not stop.' },
      { id: 'stones', name: 'THE NUMBERED STONES', kicker: 'WEST', x0: -240, z0: -88, x1: -166, z1: 100,
        line: 'They kept the numbers going. It saved thinking up anything else.' },
      { id: 'rim', name: 'THE RIM', kicker: 'TESSARIL', x0: -240, z0: -240, x1: 240, z1: 240,
        line: 'Wind, rain, rock and the edge of it. The light comes by and does not stop.' },
    ],
    waystones: [
      { id: 'dock', name: 'THE VISITORS\' DOCK', x: -13, z: 214, district: 'dock', gate: true },
      { id: 'waiting', name: 'THE WAITING', x: -96, z: 190, district: 'waiting' },
      { id: 'upper', name: 'THE UPPER CELLS', x: -26, z: 142, district: 'upper' },
      { id: 'yard', name: 'THE YARD', x: 104, z: 26, district: 'yard' },
      { id: 'water', name: 'THE BLACK WATER', x: 24, z: 14, district: 'water' },
      { id: 'pumps', name: 'THE SEA PUMPS', x: 178, z: -12, district: 'pumps' },
      { id: 'landing', name: 'THE LANDING DECK', x: 150, z: -178, district: 'landing' },
      { id: 'pens', name: 'THE OLD PENS', x: 0, z: -180, district: 'pens' },
      { id: 'fallen', name: 'THE TOP OF THE SLIDE', x: -196, z: -168, district: 'fallen' },
      { id: 'stones', name: 'THE NUMBERED STONES', x: -178, z: 40, district: 'stones' },
    ],
  },
  // JAKKU, THE GRAVEYARD OF SHIPS (world/zones/jakku-plan.js): moving sand with the ships of the last war in it, and you go inside them. A cruiser stands
  // on her nose in the middle, floors all the way up; a storm crosses every few minutes and moves the dunes, and what they bury (data/zone-jakku.js).
  jakku: {
    name: 'THE GRAVEYARD OF SHIPS', place: 'JAKKU', short: 'THE GRAVEYARD',
    blurb: 'A dead cruiser stands on her nose in the sand, and you climb her from the inside. When the horn goes, get under something: the desert is about to move.',
    opensAfter: 'exegol',
    size: JAKKU_SIZE, chunk: 60, seed: 9040, far: true, life: Object.assign(JAKKU_LIFE, { quests: JAKKU_QUESTS, after: { quest: 'light', threat: JAKKU_AFTER.threat, lines: JAKKU_AFTER.lines } }), speeder: [6, 262, Math.PI], foeLook: CREWS,
    level: { name: 'OPEN ZONE — THE GRAVEYARD OF SHIPS', sub: 'Go inside. The ship on the pad takes you home.', arena: JAKKU_SIZE, layout: 'zoJakku', waves: [], hazards: {} },
    spawn: [0, 296, Math.PI],
    // (the first that fits is where you are)
    districts: [
      { id: 'stead', name: 'THE STEADFAST', kicker: 'IN THE MIDDLE', x0: -34, z0: -66, x1: 60, z1: 30,
        line: 'A hundred and seventy metres of Republic cruiser, standing on her nose. Somebody put her there on purpose.' },
      { id: 'shade', name: 'THE SHADE', kicker: 'NORTH-WEST', x0: -138, z0: -178, x1: -32, z1: -72,
        line: 'A town that lives in her shadow, and gets up and follows it four times a day.' },
      { id: 'red', name: 'THE RED ONE', kicker: 'SOUTH-EAST', x0: 90, z0: 196, x1: 136, z1: 262,
        line: 'You have to be here on the right day.' },
      { id: 'landing', name: 'THE PILGRIMS\' END', kicker: 'SOUTH', x0: -100, z0: 222, x1: 60, z1: 360,
        line: 'The road stops here. So do most people.' },
      { id: 'hold', name: 'THE LONG HOLD', kicker: 'WEST', x0: -276, z0: 90, x1: -140, z1: 150,
        line: 'Six hundred soldiers came down in this. They sat in it for forty-one days.' },
      { id: 'core', name: 'THE CORE', kicker: 'EAST', x0: 166, z0: 10, x1: 262, z1: 112,
        line: 'The middle of a droid ship. Everybody whispers.' },
      { id: 'ribs', name: 'THE RIBS', kicker: 'NORTH-WEST', x0: -256, z0: -310, x1: -176, z1: -74,
        line: 'They started on this one at the front, and they are nearly done. Then they go on to the next.' },
      { id: 'cells', name: 'THE CELLS', kicker: 'WEST', x0: -332, z0: -62, x1: -252, z1: 22,
        line: 'Seven people who came here to be left alone, and soup.' },
      { id: 'plateau', name: 'THE PLATEAU', kicker: 'NORTH-EAST', x0: 200, z0: -360, x1: 350, z1: -224,
        line: 'No wrecks up here. Nothing fell here. You start to wonder why.' },
      { id: 'sands', name: 'THE MOVING SANDS', kicker: 'JAKKU', x0: -360, z0: -360, x1: 360, z1: 360,
        line: 'Do not learn it. It will not be here tomorrow.' },
    ],
    waystones: [
      { id: 'landing', name: 'THE PILGRIMS\' END', x: -9, z: 292, district: 'landing', gate: true },
      { id: 'stead', name: 'THE STEADFAST', x: -14, z: 22, district: 'stead' },
      { id: 'shade', name: 'THE SHADE', x: -58, z: -110, district: 'shade' },
      { id: 'hold', name: 'THE LONG HOLD', x: -146, z: 102, district: 'hold' },
      { id: 'core', name: 'THE CORE', x: 180, z: 92, district: 'core' },
      { id: 'ribs', name: 'THE RIBS', x: -196, z: -100, district: 'ribs' },
      { id: 'cells', name: 'THE CELLS', x: -272, z: 3, district: 'cells' },
      { id: 'plateau', name: 'THE PLATEAU', x: 240, z: -248, district: 'plateau' },
    ],
  },
  // VORRAN, THE SHIPYARD (world/zones/vorran-plan.js): half a cruiser hung in her slip with her open end over the road, five decks one over another;
  // you climb her by stepping on what the cranes are lifting. The ground is flat and everything else is up (data/zone-vorran.js).
  vorran: {
    name: 'THE SHIPYARD OF VORRAN', place: 'VORRAN', short: 'THE SHIPYARD',
    blurb: 'Half a cruiser hangs open over your head, every deck of her lit. Step on a hull plate and the crane takes you up.',
    opensAfter: 'exegol',
    size: VORRAN_SIZE, chunk: 48, seed: 8111, far: true, life: Object.assign(VORRAN_LIFE, { quests: VORRAN_QUESTS, after: { quest: 'weigh', threat: VORRAN_AFTER.threat, lines: VORRAN_AFTER.lines } }),
    level: { name: 'OPEN ZONE — THE SHIPYARD OF VORRAN', sub: 'Stand on what is being lifted. The shuttle takes you home.', arena: VORRAN_SIZE, layout: 'zoVorran', waves: [], hazards: {} },
    spawn: [0, 130, Math.PI],
    // (the first that fits is where you are)
    districts: [
      { id: 'slip', name: 'THE SLIP', kicker: 'UNDER HER', x0: -72, z0: -196, x1: 72, z1: 66,
        line: 'Half of her, hung up like washing. The other half goes on in the spring.' },
      { id: 'landing', name: 'THE FREIGHT APRON', kicker: 'SOUTH', x0: -72, z0: 66, x1: 72, z1: 240,
        line: 'Everything she is made of comes through here, and so does everybody who makes her.' },
      { id: 'row', name: 'THE ROW', kicker: 'SOUTH-WEST', x0: -240, z0: 122, x1: -84, z1: 240,
        line: 'Freight boxes, four high, with curtains.' },
      { id: 'plates', name: 'THE PLATE YARD', kicker: 'WEST', x0: -240, z0: -96, x1: -72, z1: 122,
        line: 'Her skin, in squares, with the old colours still on some of them.' },
      { id: 'breaking', name: 'THE BREAKING GROUND', kicker: 'SOUTH-EAST', x0: 72, z0: 22, x1: 240, z1: 240,
        line: 'The last war comes in here by sea, and leaves in pieces two metres by three.' },
      { id: 'forge', name: 'THE MELT SHOP', kicker: 'EAST', x0: 72, z0: -124, x1: 240, z1: 22,
        line: 'It has not been let go out in thirty years.' },
      { id: 'block', name: 'THE GARRISON BLOCK', kicker: 'NORTH-WEST', x0: -240, z0: -240, x1: -84, z1: -96,
        line: 'Four buildings with numbers on, and one without.' },
      { id: 'quay', name: 'THE SEA QUAY', kicker: 'NORTH', x0: -240, z0: -240, x1: 240, z1: -124,
        line: 'She goes out this way, if she ever goes. The old ones are standing in the water, watching.' },
      { id: 'yard', name: 'THE YARD', kicker: 'VORRAN', x0: -240, z0: -240, x1: 240, z1: 240,
        line: 'You can see her from here. You can see her from everywhere.' },
    ],
    waystones: [
      { id: 'landing', name: 'THE FREIGHT APRON', x: -8, z: 124, district: 'landing', gate: true },
      { id: 'row', name: 'THE ROW', x: -136, z: 168, district: 'row' },
      { id: 'plates', name: 'THE PLATE YARD', x: -96, z: 44, district: 'plates' },
      { id: 'breaking', name: 'THE BREAKING GROUND', x: 118, z: 150, district: 'breaking' },
      { id: 'forge', name: 'THE MELT SHOP', x: 118, z: -44, district: 'forge' },
      { id: 'block', name: 'THE GARRISON BLOCK', x: -120, z: -156, district: 'block' },
      { id: 'quay', name: 'THE SEA QUAY', x: 7, z: -200, district: 'quay' },
    ],
  },
  // THE REMAINDER, Auditor Marrow's own ship (data/remainder.js, world/zones/remainder-kit.js): the last mission of the war. Only there once four worlds are
  // free (game/zone-gate.js), out in deep space on the galaxy map. Four rooms one after another, and a hall whose walls move.
  remainder: {
    name: 'THE REMAINDER', place: 'THE REMAINDER', short: 'HER SHIP', called: 'THE LAST MISSION',
    blurb: 'The ship of the one who counts. Eight moving stacks of files, sixty metres long, and one thin book at the far end of them.',
    opensAfter: 'exegol',
    size: SHIP_SIZE, chunk: 48, seed: 1919, far: true, life: SHIP_LIFE, foeLook: PURGE,
    level: { name: 'THE REMAINDER — THE LAST PAGE', sub: 'Get to her desk, before she sends it.', arena: SHIP_SIZE, layout: 'zoRemainder', waves: [], hazards: {} },
    spawn: [0, 176, Math.PI],
    districts: [
      { id: 'dock', name: 'HER DOCK', kicker: 'THE REMAINDER', x0: -44, z0: 128, x1: 44, z1: 192,
        line: 'Somebody has polished the floor of a hangar.' },
      { id: 'desks', name: 'THE COUNTING ROOM', kicker: 'THE REMAINDER', x0: -44, z0: 97, x1: 44, z1: 128,
        line: 'Fifty-six people, and the only sound is pens.' },
      { id: 'hall', name: 'THE HALL OF FILES', kicker: 'THE REMAINDER', x0: -44, z0: -104, x1: 44, z1: 97,
        line: 'Eight worlds, sixty metres each. They move when somebody asks for one.' },
      { id: 'reading', name: 'THE READING ROOM', kicker: 'THE REMAINDER', x0: -44, z0: -150, x1: 44, z1: -104,
        line: 'It says QUIET, PLEASE. The Purge are being very quiet.' },
      { id: 'office', name: 'HER ROOM', kicker: 'THE REMAINDER', x0: -18, z0: -188, x1: 18, z1: -150,
        line: 'One desk, one lamp, one book.' },
    ],
    waystones: [{ id: 'dock', name: 'HER DOCK', x: -8, z: 181, district: 'dock', gate: true }],
  },
  // VELL, THE STORM SEA (world/zones/vell-plan.js): open water with real waves on it, crossed in a boat of your own; a prison ship at anchor in the
  // middle of it; and one wave far bigger than the rest that crosses the whole of it every few minutes. Every place has a height, and the sea has one
  // too, which moves (data/zone-vell.js).
  vell: {
    name: 'THE STORM SEA OF VELL', place: 'VELL', short: 'THE STORM SEA',
    blurb: 'Real waves, your own boat, and a prison ship at anchor in the middle. Every few minutes one wave goes by that is taller than the ship.',
    opensAfter: 'exegol',
    size: VELL_SIZE, chunk: 48, seed: 7307, far: true, life: { ...VELL_LIFE, quests: VELL_QUESTS, after: { quest: 'over', threat: VELL_AFTER.threat } },
    level: { name: 'OPEN ZONE — THE STORM SEA OF VELL', sub: 'Take a boat. Point your nose at the big one. The shuttle takes you home.', arena: VELL_SIZE, layout: 'zoVell', waves: [], hazards: {} },
    spawn: [-60, 343.6, Math.PI], speeder: [-33.2, 416, Math.PI],
    // (the first that fits is where you are: the places first, then the water between them)
    districts: [
      { id: 'landing', name: 'TULL\'S LANDING', kicker: 'SOUTH', x0: -124, z0: 316, x1: 4, z1: 436,
        line: 'Thirteen roofs with stones on them, and a bell. Everybody here can sail, and nobody is allowed to.' },
      { id: 'gallows', name: 'THE GALLOWS', kicker: 'AT ANCHOR', x0: -46, z0: -118, x1: 46, z1: 40,
        line: 'Eleven hundred people, and one rail to hold on to.' },
      { id: 'breakwater', name: 'THE BREAKWATER', kicker: 'NORTH', x0: -112, z0: -206, x1: 112, z1: -140,
        line: 'They built a wall in the sea so that one ship could lie still. The sea has been thinking about it ever since.' },
      { id: 'glass', name: 'THE GLASS', kicker: 'NORTH-EAST', x0: 270, z0: -312, x1: 350, z1: -226,
        line: 'Where the Empire asks what the weather is going to do, and then tells it.' },
      { id: 'darklight', name: 'THE DARK LIGHT', kicker: 'WEST', x0: -378, z0: 44, x1: -302, z1: 138,
        line: 'Four hundred years it burned. The glass is still clean.' },
      { id: 'teeth', name: 'THE TEETH', kicker: 'NORTH-WEST', x0: -384, z0: -340, x1: -196, z1: -226,
        line: 'One hundred and six passengers, two hundred lamps, and nobody to light one.' },
      { id: 'crown', name: 'THE CROWN', kicker: 'EAST', x0: 98, z0: 48, x1: 382, z1: 332,
        line: 'Not on any chart of theirs. The wind goes over the top of it and does not look down.' },
      { id: 'deep', name: 'THE OPEN SEA', kicker: 'NORTH', x0: -480, z0: -480, x1: 480, z1: -206,
        line: 'This is where he comes from.' },
      { id: 'west', name: 'THE WEST WATER', kicker: 'VELL', x0: -480, z0: -206, x1: -112, z1: 480,
        line: 'Hills of it, one behind another, all of them going the other way.' },
      { id: 'east', name: 'THE EAST WATER', kicker: 'VELL', x0: 112, z0: -206, x1: 480, z1: 480,
        line: 'There is a road out here. It is only that nobody can see it but the pilots.' },
      { id: 'roads', name: 'GALLOWS ROADS', kicker: 'VELL', x0: -480, z0: -480, x1: 480, z1: 480,
        line: 'You can see her lights from here. She was put where everybody could.' },
    ],
    waystones: [
      { id: 'landing', name: 'TULL\'S LANDING', x: -62, z: 351.4, district: 'landing', gate: true },
      { id: 'quay', name: 'THE QUAY', x: -20, z: 393, district: 'landing' },
      { id: 'breakwater', name: 'THE BREAKWATER', x: -56, z: -174, district: 'breakwater' },
      { id: 'glass', name: 'THE GLASS', x: 291, z: -259, district: 'glass' },
      { id: 'darklight', name: 'THE DARK LIGHT', x: -360, z: 98, district: 'darklight' },
      { id: 'teeth', name: 'THE MERIDIAN HONOUR', x: -290, z: -279, district: 'teeth' },
      { id: 'crown', name: 'THE CROWN', x: 233, z: 263, district: 'crown' },
    ],
  },
};

export const isZoneId = (id) => typeof id === 'string' && id.startsWith(ZONE_PREFIX);
export const zoneOf = (id) => ZONES[isZoneId(id) ? id.slice(ZONE_PREFIX.length) : id] || null;
export const zoneByLayout = (layout) => Object.values(ZONES).find(Z => Z.level.layout === layout) || null;
export function districtAt(Z, x, z){
  for (const d of Z.districts) if (x >= d.x0 && x < d.x1 && z >= d.z0 && z < d.z1) return d;
  return null;
}
