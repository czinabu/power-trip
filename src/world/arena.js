// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Arena group and buildArena(), which dispatches to the arena builders.

import { DRESS, dressKind } from './dress.js';
import { OUTSKIRTS_STYLE } from '../data/outskirts.js';
import * as THREE from 'three';
import { renderer, scene, camera, hemi, sun } from '../engine/renderer.js';
import { V3, rand } from '../utils.js';
import { shared, player, barrels, vents, pillars, solids, hazardZones } from '../state.js';
import { spawnVent, spawnBarrel, setHazardStyle } from './hazards.js';
import { makeFloorTex, makeSkyTex } from './textures.js';
import { buildAmbient } from '../fx/ambient.js';
import { themeFor, WORLD } from '../data/worlds.js';
import { paintSky, paintFloor } from './paint.js';
import { buildBackdrop } from './backdrop.js';
import { setSurfaces } from './surface.js';
import { setMatter, nameSolids } from './matter.js';
import { paintGroundPlan } from './groundplan.js';
import { raiseRoom } from './headroom.js';
import { remodel } from './remodel.js';
import { bakeArena, toon, toonGround, farHaze } from './ink.js';
import { cancelRoomStreams } from './temple-room-stream.js';
import { cancelGrowthStreams } from './arenas/growth-kit.js';
import { resetCamBlockers } from './camblock.js';
import { resetDoorway } from './doorway.js';
import { resetPilgrimGate } from './pilgrim-gate.js';
import { buildPerches } from './perches.js';
import { resetSpots, spot } from './spots.js';
import { ROOM } from '../data/coop.js';
import { JET_CEILING } from '../data/map-rules.js';
import { net } from '../net/session.js';
import { coopRun } from '../net/run.js';
import { applyAtmosphere, clearAtmosphere } from './atmosphere.js';
import { buildTempleArena } from './arenas/temple.js';
import { buildFoundryArena } from './arenas/foundry.js';
import { buildPlainsArena } from './arenas/plains.js';
import { buildHallArena } from './arenas/hall.js';
import { buildForgeArena } from './arenas/forge.js';
import { buildRefugeArena } from './arenas/refuge.js';
import { buildPursuitArena } from './arenas/pursuit.js';
import { buildDojoArena } from './arenas/dojo.js';
import { buildThroneArena } from './arenas/throne.js';
import { buildGrasslandArena } from './arenas/grassland.js';
import { buildIcefrontArena } from './arenas/icefront.js';
import { buildUndericeArena } from './arenas/underice.js';
import { buildWhitefieldArena } from './arenas/whitefield.js';
import { buildGraveyardArena } from './arenas/graveyard.js';
import { buildArchiveArena } from './arenas/archive.js';
import { buildOutpostArena } from './arenas/outpost.js';
import { buildCovertArena } from './arenas/covert.js';
import { buildSaltFlatsArena } from './arenas/saltflats.js';
import { buildPensArena } from './arenas/pens.js';
import { buildBargeArena } from './arenas/barge.js';
import { buildHoldfastArena } from './arenas/holdfast.js';
import { buildCitadelArena } from './arenas/citadel.js';
import { buildJedhaNightArena } from './arenas/jedha-night.js';
import { buildSithGateArena } from './arenas/sith-gate.js';
import { buildPrisonArena } from './arenas/prison.js';
import { buildHangarArena } from './arenas/hangar.js';
import { buildSithArena } from './arenas/sith.js';
import { buildJungleArena } from './arenas/jungle.js';
import { buildShipyardArena } from './arenas/shipyard.js';
import { buildGarrisonArena } from './arenas/garrison.js';
import { buildFrigateArena } from './arenas/frigate.js';
import { buildDestroyerArena } from './arenas/destroyer.js';
import { buildKaminoArena } from './arenas/kamino.js';
import { buildChipworksArena } from './arenas/chipworks.js';
import { buildWarcampArena } from './arenas/warcamp.js';
import { buildCanyonArena } from './arenas/canyon.js';
import { buildRelayArena } from './arenas/relay.js';
import { buildTythonArena } from './arenas/tython.js';
import { buildLinkedTemple, finishLinkedTemple, captureLinkedAutoOwners } from './arenas/temple-link.js';
import { clearTempleFolk } from './arenas/tython-folk.js';
import { buildHeroShip } from './arenas/hero-ship.js';
import { buildCloneCitadel } from './arenas/clone-citadel.js';
import { buildCovertHubArena } from './arenas/covert-hub.js';
import { buildAcademyHub } from './arenas/academy-hub.js';
import { buildZoneArena, clearZoneStream } from './zone-stream.js';
import { resetDoors } from './doors.js';
import { buildNav } from '../enemies/nav.js';
import { solidsChanged } from './collision.js';
import { clearScorch } from '../fx/scorch.js';
import { clearSevered } from '../enemies/scars.js';
import { clearFallen } from '../enemies/fallen.js';
import { buildAir, clearAir } from './air.js';
import { buildWarfront, clearWarfront, warState } from './warfront.js';
import { addGiant, clearGiants } from './giants.js';
import { setSoil } from '../fx/billows.js';
import { LAND_GROUND, layLand } from './beyond.js';
import { buildFolk, clearFolk, noteTall } from './folk.js';
import { setTracks } from '../fx/tracks.js';
import { setTrails } from '../fx/trails.js';
import { buildLife, clearLife } from './life.js';
import { buildSkywar } from './skywar.js';
import { buildGrass, clearGrass } from './grass.js';
import { spreadMark, spreadBuilt } from './spread.js';
import { buildLoose } from './loose.js';
import { fillCover } from './coverfill.js';
import { buildCurios } from './curios.js';
import { SPREAD, GROW } from '../data/map-scale.js';
import { buildLandmarks } from './landmarks.js';
import { autoSolids } from './autosolid.js';
import { setBreeze } from '../fx/wind.js';
import { resetStrikeFx } from '../fx/strikes.js';
import { lamps } from './lamps.js';
import { buildArchiveRouteArena } from './arenas/archive-route.js';
import { buildRoutes } from './routes.js';
import { buildRunArena } from './arenas/run.js';
import { buildSallowArena } from './arenas/sallow.js';
import { buildFarmhouseArena } from './arenas/farmhouse.js';
import { buildLongwaterArena } from './arenas/longwater.js';
import { buildMarrowmereArena } from './arenas/marrowmere.js';
import { RECUT_BUILDERS } from './arenas/recuts/index.js';
import { recutOf } from '../data/recuts.js';

/* ============================================================
   ARENA
   ============================================================ */

/* an arena wider than this is a BATTLE MAP (data/battlemaps.js): far bigger than the sun's shadow box and the reach of
   one flow field, so the light, the sky dome, enemy arrivals and pathing all work around wherever the hero is */
export const BIG_ARENA = 100;
export const arenaBuilt = [];   // callbacks run when a build finishes (engine/prewarm.js compiles what the fight will need)

scene.add(shared.arenaGroup);

/* how much wider than authored this build is: co-op with enough heroes builds a bigger room (data/coop.js ROOM) */
export function arenaScaleFor(L){
  if (!L || L.cut || !(L.arena <= ROOM.upTo) || (L.arenaZ && L.arenaZ !== L.arena) || ROOM.keep.includes(L.layout)) return 1;
  if (net.role === 'guest') return coopRun.on && coopRun.as > 0 ? coopRun.as : 1;   // the host's walls, whatever it built them for
  if (net.role === 'host' && net.guests + 1 >= ROOM.from) return ROOM.scale;
  return 1;
}

/* the jetpack's ceiling on this arena: its tallest standable top plus a margin; none on a battle map or the long route */
function jetCeilingFor(L){
  if (L.templeLinked) return 12;  // bounded indoor flight: the room perimeter is not a battle map
  if (L.jetCeiling) return L.jetCeiling;   // (a long route with roofs over it: the archive's)
  if (shared.arenaBig || (L.arenaZ && L.arenaZ > L.arena)) return null;
  const hx = shared.arenaHalf, hz = shared.arenaHalfZ;
  let top = 0;
  for (const c of solids){
    if (c.mound || c.route || c.h > 16 || Math.abs(c.x) > hx || Math.abs(c.z) > hz) continue;   // (c.route: a mast of the high line, world/routes.js)
    if (c.auto && c.y0) continue;   // (an auto slab up on a roof's edge is something to land on if you get there, not a reason to fly higher)
    if (c.box ? Math.max(c.hx, c.hz) > hx * 0.8 : false) continue;   // a ceiling beam spanning the room isn't somewhere to land
    top = Math.max(top, c.h);
  }
  return Math.max(JET_CEILING.min, top + JET_CEILING.over);
}

/* the width a level's layout is built at: a GROW layout (data/map-scale.js) never smaller than its floor */
export function grownLevel(L){
  const g = L && !L.cut && !(L.arenaZ && L.arenaZ !== L.arena) && GROW[L.layout];
  return g && L.arena < g ? { ...L, arena: g } : L;
}

export function buildArena(L){
  L = grownLevel(L);
  { const s = arenaScaleFor(L);
    shared.arenaScale = s;
    if (s !== 1) L = { ...L, arena: Math.min(BIG_ARENA, Math.round(L.arena * s / 2) * 2) }; }   // (any wider and it would be run as a battle map)
  lamps(1);   // (a fight in the dark gives the last arena's lamps their light back: some of them are shared with this one)
  resetStrikeFx();
  clearScorch();   // last arena's burn marks
  clearFallen();   // the bodies left lying (enemies/fallen.js)
  clearSevered();  // and any severed arms still lying about
  clearAir();
  clearWarfront();
  clearGiants();
  clearLife();
  clearFolk(); shared.templeRooms?.session?.destroy(); cancelRoomStreams(shared.templeRooms); cancelGrowthStreams(shared.arenaGroup);clearTempleFolk(); shared.templeRooms=null;
  scene.remove(shared.arenaGroup);
  disposeArena(shared.arenaGroup);
  shared.arenaGroup = new THREE.Group();
  scene.add(shared.arenaGroup);
  resetCamBlockers();
  shared.arenaHalf = L.arena / 2;
  shared.arenaHalfZ = (L.arenaZ || L.arena) / 2;   // L.arenaZ: a long arena, deeper north–south than it is wide
  shared.arenaLevel = L;
  shared.arenaBig = !L.templeLinked && L.arena > BIG_ARENA;            // a battle map: spawns, pathing, light and sky work around the hero (see BIG_ARENA)
  shared.ambient = null; shared.mist = null;
  shared.heavyDoor = null;   // (the door under the ice on Hoth: game/heavy-door.js)
  shared.wreck = null;   // (the salt flats' freighter: what burns, its locker's door, Skye's ship: game/finding.js)
  shared.archive = null; shared.pit = null;   // (the archive's route: the pieces its set pieces move, and the hole in its floor: game/journey.js)
  shared.arenaWalled = false;    // a room walled in on all four sides (the sandbox rooms): bolts stop at its walls
  shared.arenaVault = false;     // a vaulted hall stands over it (world/sanctum.js): it rings like one, open sides or not (audio/space.js)
  shared.arenaWallFace = null;   // …and how far from the centre its walls' inner faces stand (the wall-run runs on them)
  shared.roomDoor = null;         // the sandbox room's way out on foot (the dojo's door back to the training wing: game/sandbox.js)
  shared.dojoRemotes = null;      // the sandbox room's hovering remotes (world/arenas/dojo.js)
  shared.templeBrazier = null;
  shared.farm = shared.room = shared.quiet = shared.other = shared.ash = shared.seven = shared.clerk = shared.tove = shared.house = shared.count = null;   // (the farmhouse's door, lamp and chalk: world/arenas/farmhouse.js, and the prison ship's fields: recuts/quiet-ship.js)
  shared.gateWards = null;   // (the Sith gate's arena sets its guardian's ward spots: world/arenas/sith-gate.js)
  shared.throneFloor = null; shared.greatPillars = null; shared.signalMast = null;   // (the amphitheatre's, where Darth Vexis's lightning can bring them down: world/arenas/sith.js)
  shared.openGround = null;   // (floor a map keeps clear, where a raised deck would otherwise go: world/perches.js)
  shared.hubAnim = null;   // the hub's turning holograms (world/arenas/tython.js)
  resetSpots();            // what in the arena makes a sound of its own (world/spots.js)
  clearZoneStream();       // an open zone's chunks went with the old arena group (world/zone-stream.js)
  resetPilgrimGate(); resetDoorway();   // (the temple layout builds its doors again; a screen that went dark through them comes back up)
  shared.grassClear = null; shared.grassMounds = null; clearGrass();   // (an arena builder may set these: world/grass.js)   // cleared each rebuild; the temple layout re-assigns it (so we never flicker a stale mesh)
  pillars.length = 0;
  shared.autoSolids = [];         // (the auto colliders laid this build: world/autosolid.js)
  solids.length = 0;              // (cleared before the world: its backdrop hills that run into the play space are ground)

  const T = themeFor(L);
  shared.arenaLayout = (T && T.sound) || L.layout || 'temple';   // the training grounds borrow a campaign arena's sound
  shared.placeLayout = L.layout || 'temple';   // the layout itself: which place's score plays (data/score.js PLACES)
  setHazardStyle(T && (T.hazards || {}));
  setSurfaces(T);   // (which colours take a painted surface: world/surface.js)
  setMatter(T, L);   // (...and what each is made of, for the ear: world/matter.js)
  setBreeze(T && T.ground ? T.ground.wind : 0.6, T && T.mist !== false ? 1.8 : 0);   // a light breeze outdoors, for every cape and robe (fx/wind.js)
  setSoil(T, shared.arenaLayout);   // (...and what its floor gives up when something stirs it: fx/billows.js)
  shared.floorLook = null;
  setTracks(T && T.land && T.land.tracks); setTrails(/^zo/.test(L.layout || '') && T && T.land && T.land.tracks);   // (ground that takes a footprint: fx/tracks.js)
  if (T) buildWorld(L, T);
  else {
  clearAtmosphere();
  scene.fog = new THREE.Fog(L.fog, L.arena*(L.fogStart || 0.5), L.arena*1.9);
  renderer.setClearColor(L.sky);
  sun.color.setHex(L.sun || 0xfff2dd);
  // per-level brightness — the later arenas were too dark to read enemies; lift the ambient fill + key light there
  hemi.intensity = L.fill || 0.62;
  sun.intensity = L.sunI || 1.55;

  // sky dome with stars
  const skyTex = makeSkyTex(L.skyTop || 0x05070d, L.fog);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(L.arena*1.7, 20, 12),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
  shared.arenaGroup.add(sky);

  // textured battlefield floor
  const floorTex = makeFloorTex(L.floor);
  floorTex.repeat.set(L.arena/9, L.arena/9);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L.arena, L.arena, 8, 8),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95 }));
  floor.rotation.x = -Math.PI/2;
  floor.receiveShadow = true;
  shared.arenaGroup.add(floor);

  // boundary glow grid (subtle) — warm sandstone-gold under the temple, cool blue elsewhere
  const gc = L.layout === 'temple' ? [0x6a572c, 0x46391d] : [0x336688, 0x224455];
  const grid = new THREE.GridHelper(L.arena, Math.floor(L.arena/4), gc[0], gc[1]);
  grid.position.y = 0.02;
  grid.material.transparent = true;
  grid.material.opacity = 0.3;
  shared.arenaGroup.add(grid);
  }

  buildAmbient(T ? { ...L, ambient: T.ambient } : L);

  // scattered pillars — atmosphere AND solid wall-jump surfaces for parkour.
  // Tall ones ring the edge for depth; squat ones sit in the play space, low enough to
  // leap onto and fight from.
  // clear hazards up-front so AUTHORED builders can place their own (the random fallback at the end is non-authored only)
  for (const v of vents) scene.remove(v.group); vents.length = 0;
  for (const b of barrels) scene.remove(b.mesh); barrels.length = 0;
  hazardZones.length = 0;
  // AUTHORED per-level layouts get their own builder; everything else uses the scattered procedural cover below.
  let LP = { ...L, pal: (T && T.pal) || {} };   // builders read their colours from the world's palette
  resetDoors();   // (an arena with breachable doors registers them as it builds: world/doors.js)
  // a SPREAD layout (data/map-scale.js) builds at the size it was authored at, then is pulled apart to this arena's
  // width (world/spread.js): its builder sees the authored size while it runs
  const authored = !L.cut && !(L.arenaZ && L.arenaZ !== L.arena) && SPREAD[L.layout], spreadS = authored && L.arena > authored ? L.arena / authored : 1;
  const spread0 = spreadMark();
  shared.spreadAt = null;
  if (spreadS > 1){ LP = { ...LP, arena: authored }; shared.arenaHalf = shared.arenaHalfZ = authored / 2; }
  if (L.cut){ RECUT_BUILDERS[L.cut](LP); }   // a call for aid's own plan of a map you know (data/recuts.js)
  else if (L.layout === 'temple'){ buildTempleArena(LP); }
  else if (L.layout === 'foundry'){ buildFoundryArena(LP); }
  else if (L.layout === 'plains'){ buildPlainsArena(LP); }
  else if (L.layout === 'hall'){ buildHallArena(LP); }
  else if (L.layout === 'forge'){ buildForgeArena(LP); }
  else if (L.layout === 'refuge'){ buildRefugeArena(LP); }
  else if (L.layout === 'pursuit'){ buildPursuitArena(LP); }
  else if (L.layout === 'dojo'){ buildDojoArena(LP); }
  else if (L.layout === 'throne'){ buildThroneArena(LP); }
  else if (L.layout === 'grassland'){ buildGrasslandArena(LP); }
  else if (L.layout === 'icefront'){ buildIcefrontArena(LP); }
  else if (L.layout === 'underice'){ buildUndericeArena(LP); }   // Hoth, the tunnels under the enclave (data/missions-hoth.js)
  else if (L.layout === 'whitefield'){ buildWhitefieldArena(LP); }   // Hoth again, bare: the attack on the old base (data/missions-hoth.js)
  else if (L.layout === 'graveyard'){ buildGraveyardArena(LP); }
  else if (L.layout === 'approach'){ buildGrasslandArena(LP); }   // the Grass Sea's plan, in Exegol's ash (the spearhead chapter)
  else if (L.layout === 'archive'){ buildArchiveArena(LP); }
  else if (L.layout === 'archiveRoute'){ buildArchiveRouteArena(LP); }   // the Burning Archive as a journey (data/missions.js vault)
  else if (L.layout === 'outpost'){ buildOutpostArena(LP); }   // the Mando's story: Salt Hollow on Orvane
  else if (L.layout === 'covert'){ buildCovertArena(LP); }     // the Mando's story: the clan's covert
  else if (L.layout === 'crashnight' || L.layout === 'saltflats'){ buildSaltFlatsArena(LP); }   // the Mando's prologue: the wreck on Orvane, the night it fell and five years on (data/missions-finding.js)
  else if (L.layout === 'barge'){ buildBargeArena(LP); }       // the Mando's story: the Magistrate's prison barge
  else if (L.layout === 'holdfast'){ buildHoldfastArena(LP); } // the Mando's story: the old holdfast on Thane
  else if (L.layout === 'citadel'){ buildCitadelArena(LP); }   // the Mando's story: the Iron Citadel on Duren
  else if (L.layout === 'meltworks'){ buildFoundryArena(LP); } // the Mando's story: the foundry's plan, in Caldus's ice
  else if (L.layout === 'ironroad'){ buildGrasslandArena(LP); } // the Mando's story: the Grass Sea's plan, on Duren's iron plain
  else if (L.layout === 'prison'){ buildPrisonArena(LP); }
  else if (L.layout === 'pens'){ buildPensArena(LP); }
  else if (L.layout === 'farmhouse'){ buildFarmhouseArena(LP); }   // the Sith story's prologue: one room in the fields (data/the-lamp.js)
  else if (L.layout === 'sallow'){ buildSallowArena(LP); }   // the Jedi's story: Sallow Reach, where the clones are (data/after-you.js)
  else if (L.layout === 'marrowmere'){ buildMarrowmereArena(LP); }   // a side mission: one boat, and a village to get over the water (data/last-ferry.js)
  else if (L.layout === 'longwater'){ buildLongwaterArena(LP); }   // the Jedi's story: the Path's last port (data/open-door.js)
  else if (L.layout === 'jedhaNight'){ buildJedhaNightArena(LP); }
  else if (L.layout === 'sithGate'){ buildSithGateArena(LP); }   // Act IV: the heart of the Sith gate (data/missions-gate.js)
  else if (L.layout === 'hangar'){ buildHangarArena(LP); }
  else if (L.layout === 'sith'){ buildSithArena(LP); }
  else if (L.layout === 'jungle'){ buildJungleArena(LP); }
  else if (L.layout === 'shipyard'){ buildShipyardArena(LP); }
  else if (L.layout === 'garrison'){ buildGarrisonArena(LP); }
  else if (L.layout === 'frigate'){ buildFrigateArena(LP); }
  else if (L.layout === 'destroyer'){ buildDestroyerArena(LP); }   // Act IV: the warship's hangar and reactor deck (data/missions-boarding.js)
  else if (L.layout === 'kamino'){ buildKaminoArena(LP); }
  else if (L.layout === 'chipworks'){ buildChipworksArena(LP); }
  else if (L.layout === 'warcamp'){ buildWarcampArena(LP); }
  else if (L.layout === 'canyon'){ buildCanyonArena(LP); }
  else if (L.layout === 'relay'){ buildRelayArena(LP); }
  else if (L.layout === 'run'){ buildRunArena(LP); }   // the speeder chase's road (speeder/road.js)
  else if (L.templeLinked){ buildLinkedTemple(LP); }
  else if (/^ty[A-Z]/.test(L.layout)){ buildTythonArena(LP); }   // the hidden temple on Tython, the Jedi's hub (data/hub.js)
  else if (/^km[A-Z]/.test(L.layout)){ buildCloneCitadel(LP); }   // the clone citadel on Kamino, the trooper's hub
  else if (/^ac[A-Z]/.test(L.layout)){ buildAcademyHub(LP); }   // the academy on Mustafar, the Sith's hub (data/hub-academy.js)
  else if (/^mf[A-Z]/.test(L.layout)){ buildCovertHubArena(LP); }   // the hidden covert, the Mando's hub (data/hub-covert.js)
  else if (/^sh[A-Z]/.test(L.layout)){ buildHeroShip(LP); }   // a hero's ship, a wing of their hub (data/hero-ships.js)
  else if (/^zo[A-Z]/.test(L.layout)){ buildZoneArena({ ...LP, ink: T && T.ink, painted: !!(T && T.surf) }); }   // an open zone, streamed in chunks (world/zone-stream.js, data/zones.js)
  else {
  // pick a spot at least `gap` clear of every other obstacle so cover stays SPREAD OUT — clustered obstacles
  // form walls that trap the enemy AI. Returns null if no open spot is found (so we just place fewer).
  function farSpot(minR, maxR, gap, tries){
    for (let t = 0; t < (tries || 18); t++){
      const a = Math.random()*Math.PI*2, r = rand(minR, maxR);
      const x = Math.cos(a)*r, z = Math.sin(a)*r;
      let ok = true;
      for (const s of solids){
        const sr = s.box ? Math.hypot(s.hx, s.hz) : s.r;
        if (Math.hypot(x - s.x, z - s.z) < gap + sr){ ok = false; break; }
      }
      if (ok) return { x, z };
    }
    return null;
  }
  const pillarCount = Math.floor(L.arena/7);   // fewer pillars, well separated
  const stoneMat = new THREE.MeshStandardMaterial({ color: L.floor, roughness: 0.95, metalness: 0.1 });
  for (let i = 0; i < pillarCount; i++){
    const inPlay = i % 4 < 1;   // mostly ring the edge; only ~1 in 4 sits in the play space
    const spot = farSpot(inPlay ? shared.arenaHalf*0.3 : shared.arenaHalf*0.6, inPlay ? shared.arenaHalf*0.55 : shared.arenaHalf*0.92, 7.5);
    if (!spot) continue;
    const h = inPlay ? rand(2.0, 3.4) : rand(4.5, 8.5);   // in-play pillars are mountable
    const rad = rand(0.8, 1.3);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(rad*0.9, rad, h, 8), stoneMat);
    p.position.set(spot.x, h/2, spot.z);
    p.castShadow = true; p.receiveShadow = true;
    shared.arenaGroup.add(p);
    pillars.push({ x: spot.x, z: spot.z, r: rad, h });
    solids.push({ x: spot.x, z: spot.z, r: rad, h });
  }

  // CRATES & STEPPED PLATFORMS — solid boxes to jump on, fight from, and chain off of.
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x57606e, roughness: 0.8, metalness: 0.25 });
  const crateMat2 = new THREE.MeshStandardMaterial({ color: 0x6a5340, roughness: 0.85, metalness: 0.15 });
  function addCrate(x, z, hx, hz, h, mat){
    const m = new THREE.Mesh(new THREE.BoxGeometry(hx*2, h, hz*2), mat);
    m.position.set(x, h/2, z); m.castShadow = true; m.receiveShadow = true;
    // subtle edge frame so the platform reads clearly
    const edge = new THREE.Mesh(new THREE.BoxGeometry(hx*2+0.04, 0.06, hz*2+0.04),
      new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.6, metalness: 0.4 }));
    edge.position.y = h/2; m.add(edge);
    shared.arenaGroup.add(m);
    solids.push({ x, z, hx, hz, h, box: true });
  }
  const crateCount = Math.floor(L.arena/12);   // fewer crates, spaced clear of the pillars and each other
  for (let i = 0; i < crateCount; i++){
    const spot = farSpot(shared.arenaHalf*0.2, shared.arenaHalf*0.62, 6.5);
    if (!spot) continue;
    const x = spot.x, z = spot.z, a = Math.atan2(z, x);
    if (Math.random() < 0.4){
      // a two-step ziggurat — a low crate beside a taller one so you can climb up (kept as a tight, climbable pair)
      const lo = rand(1.0, 1.5), hi = lo + rand(0.9, 1.5);
      addCrate(x, z, rand(1.1,1.5), rand(1.1,1.5), hi, crateMat);
      const off = rand(1.7, 2.2), oa = a + rand(-0.7, 0.7);
      addCrate(x + Math.cos(oa)*off, z + Math.sin(oa)*off, rand(0.9,1.3), rand(0.9,1.3), lo, crateMat2);
    } else {
      addCrate(x, z, rand(1.0,1.6), rand(1.0,1.6), rand(1.1, 2.4), Math.random()<0.5?crateMat:crateMat2);
    }
  }
  }   // end procedural (non-authored) layout
  if (spreadS > 1){ shared.arenaHalf = shared.arenaHalfZ = L.arena / 2; LP = { ...LP, arena: L.arena }; spreadBuilt(spreadS, authored, spread0, L.layout); }

  // RANDOM hazards — non-authored levels only (the authored builders place theirs intentionally, already done above)
  if (!L.layout){
    const hz = L.hazards || {};
    for (let i = 0; i < (hz.vents||0); i++){
      const a = (i / hz.vents) * Math.PI*2 + rand(-0.4,0.4);
      const r = rand(shared.arenaHalf*0.3, shared.arenaHalf*0.7);
      spawnVent(V3(Math.cos(a)*r, 0, Math.sin(a)*r));
    }
    for (let i = 0; i < (hz.barrels||0); i++){
      const a = Math.random()*Math.PI*2;
      const r = rand(shared.arenaHalf*0.2, shared.arenaHalf*0.8);
      spawnBarrel(V3(Math.cos(a)*r, 0, Math.sin(a)*r));
    }
  }
  for (const v of vents) spot('vent', v.group.position.x, 0.3, v.group.position.z);
  if (!L.ride) buildLandmarks(LP);   // the colossal pieces among the fight: a parked walker, a pylon, a forest giant (world/landmarks.js)
  if (!shared.noAutoSolids && !L.ride) shared.autoSolids.push(...autoSolids(shared.arenaGroup));   // every solid-looking prop the builders left without a collider gets one (world/autosolid.js)
  shared.perches = null;
  const fought = !L.ride && !L.quiet;   // (L.quiet: nobody is going to fight here: data/dawn.js)
  if (fought && !(L.cut && recutOf(L).perches === false)) buildPerches(LP);
  if (fought) fillCover(LP);   // real cover in the open holes of the map, clear of the perches (world/coverfill.js, data/map-scale.js COVER_FILL)
  if (L.quiet) shared.routes = null; else buildRoutes(LP);   // each hero's own way through: masts and cables, Force stones, squad positions (world/routes.js)
  buildCurios(LP);   // one odd thing at the edge of it, for whoever knows their Star Wars (world/curios.js)
  if (!shared.noAutoSolids && !L.ride) shared.autoSolids.push(...autoSolids(shared.arenaGroup));   // (and the perches and cover just put down)
  nameSolids(shared.arenaGroup);   // what each one is made of, read off its mesh while it still has one (world/matter.js)
  if(L.templeLinked)captureLinkedAutoOwners();
  shared.jetCeiling = jetCeilingFor(L);   // how high the Mando's pack climbs here (data/map-rules.js JET_CEILING)   // the second storey: raised decks round the outer ring of a campaign or story arena (world/perches.js)
  if (T) buildGrass(T, L);   // tall grass in the wind, where the world has it (world/grass.js)
  solidsChanged();   // (the collision queries' packed copy of the solids is read again: world/collision.js)
  buildNav();   // the enemy pathing grid follows the new layout (enemies/nav.js)
  // INK: cel-shade every static prop and merge them into a handful of draw calls (glows and hazards stay live)
  if (T) DRESS.kind = dressKind(T.floor && T.floor.kind, L.layout);   // stone or metal dressing (world/dress.js)
  // the look's last pass, once every solid stands where it will: the signature buildings remodelled over their colliders, and the
  // ground painted from the layout
  if (T && !shared.auditBuild && !L.templeLinked){ remodel(LP, T); raiseRoom(shared.arenaGroup, L.layout); }   // (...and the walls and roof of a low room drawn up over it: world/headroom.js)
  if (T && T.ground){ const P = T.land && T.land.plan; PLAN.tex.value = paintGroundPlan(T, P || L.arena, P || L.arenaZ || L.arena); PLAN.size.value.set(P || L.arena, P || L.arenaZ || L.arena); }
  if (T && !shared.auditBuild) shared.arenaBake = L.templeLinked ? finishLinkedTemple(T) : bakeArena(shared.arenaGroup, T.ink ?? 0.045, false, !!T.surf);   // (the collision audit reads every prop as its own mesh: tools/collision-audit.js)
  player.grime = 0;   // a fresh field: the soot of the last fight comes off the hero (player/model/wear.js)
  if (!L.ride && !L.bare) buildLoose();   // stones or canisters along the walls, for the Force to throw (world/loose.js)
  for (const f of arenaBuilt) f();
}

/* what's built and what it costs to draw (the battle-map smoke test reads it: tools/smoke/maps.mjs) */
export function arenaInfo(){
  const L = shared.arenaLevel || {};
  let calls = 0, tris = 0;
  shared.arenaGroup.traverse(o => { if (!o.isMesh || !o.visible) return; calls++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; });
  return { layout: L.layout, half: shared.arenaHalf, halfZ: shared.arenaHalfZ, big: shared.arenaBig, solids: solids.length, calls, tris: Math.round(tris) };
}

// painted textures are drawn once per theme and reused on every rebuild (survival rotates arenas mid-run)
const paintCache = new WeakMap();
function painted(T, make){ if (!paintCache.has(T)) paintCache.set(T, make()); return paintCache.get(T); }

/* free the previous arena's GPU geometry (materials and painted textures are shared caches, so they stay) */
function disposeArena(g){
  g.traverse(o => { if (o.geometry && !o.userData.keepGeo) o.geometry.dispose(); });
}

/* a themed world: painted sky, lights + fog (atmosphere.js), painted floor, an outer ground that runs out to the
   horizon, and the backdrop landmarks (baked here with a thicker outline so they read at distance) */
const ORGANIC = new Set(['sand', 'snow', 'ice', 'grass', 'ash', 'basalt', 'salt']);   // ground without a laid-out grid: its tile can be turned to break the repeat
export function outskirtsStyle(L, T){
  const e = OUTSKIRTS_STYLE[L.layout], st = e && typeof e === 'object' ? e[WORLD] : e;   // (some layouts change planet with the world)
  if (st) return st;
  const kinds = new Set((T.backdrop || []).map(b => b.kind));
  if (kinds.has('district') || kinds.has('towers') || kinds.has('stacks')) return 'city';
  if (kinds.has('giants') || (T.floor && T.floor.kind === 'grass')) return 'forest';
  return 'rocks';
}
const PLAN = { tex: { value: null }, size: { value: new THREE.Vector2(1, 1) } };   // the ground plan's uniforms, shared by every build
const FLOOR = { value: new THREE.Vector2(1, 1) };
/* a world's painted sky and floor (also for the shot of your ship taking off from it: flight/ground.js) */
export function paintsOf(T){
  const sunSpec = T.sky.sun && { ...T.sky.sun, az: T.sky.sun.az ?? Math.atan2(T.light.dir[2], T.light.dir[0]) };
  return { sunSpec, ...painted(T, () => ({ sky: paintSky({ ...T.sky, sun: sunSpec }), floor: paintFloor(T.floor) })) };
}
function buildWorld(L, T){
  const tx = paintsOf(T), sunSpec = tx.sunSpec;
  const W = L.arena, D = L.arenaZ || L.arena, long = D > W, roam = long || W > BIG_ARENA || !!L.ride;
  // a long arena's or a battle map's dome rides along with the camera (atmosphere.js), so it never has to reach past
  // the far plane
  const skyR = roam ? 300 : L.arena*1.7;   // (grown below to clear the backdrop)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(skyR, 32, 16),
    new THREE.MeshBasicMaterial({ map: tx.sky, side: THREE.BackSide, fog: false }));
  sky.userData.noBake = true;
  shared.arenaGroup.add(sky);
  applyAtmosphere(T, L, sky);
  const sunDir = sunSpec ? new THREE.Vector3(Math.cos(sunSpec.az) * Math.cos(sunSpec.el), Math.sin(sunSpec.el), Math.sin(sunSpec.az) * Math.cos(sunSpec.el)) : null;
  buildAir(T, L, sky, sunDir);   // drifting clouds, ground mist, light shafts (world/air.js)
  if (L.ride){ shared.rideSky = sky; sky.scale.setScalar(5); camera.far = 4000; camera.updateProjectionMatrix(); return; }   // (a road that runs past under you: it brings its own ground, and there is no edge: speeder/scenery.js)

  const floorTex = tx.floor;
  floorTex.repeat.set(W/9, D/9);
  const ground = { map: floorTex, mix: ORGANIC.has(T.floor.kind), macro: T.ground?.macro, terrain: T.ground?.terrain, surf: T.surf, plan: T.ground && PLAN, land: T.land && LAND_GROUND };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D, 8, long ? 40 : 8), toonGround(0xffffff, ground));
  FLOOR.value.set(W, D);
  shared.floorLook = { floor: T.floor, mat: () => toonGround(0xffffff, { ...ground, chunk: FLOOR }) };   // (a piece torn out of it: game/routes/forcepath.js)
  floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; floor.userData.noBake = true;
  shared.arenaGroup.add(floor); shared.floorMesh = floor;
  // the ground past the edge: a plain ring (no outline), a hair lower so the floor always wins where they overlap
  const outerR = Math.max(W, D)*(roam && !long ? 1.6 : 1.2);
  const outer = new THREE.Mesh(new THREE.RingGeometry(W*0.5, outerR, 48, 1), T.land ? toonGround(0xffffff, { map: floorTex, mix: ORGANIC.has(T.floor.kind), surf: T.surf, land: LAND_GROUND })
    : toonGround(T.outer ?? T.floor.base, { macro: 0.1, surf: T.surf }));
  if (T.land) layLand(T, T.land.inner || W, T.land.inner || D);   // (the country past the edge: world/beyond.js)
  outer.rotation.x = -Math.PI/2; outer.position.y = -0.04; outer.receiveShadow = true; outer.userData.noBake = true;
  shared.arenaGroup.add(outer);
  // a dark ink line marks the playable edge (the same square the movement clamp uses; a long arena is walled in instead)
  if (!long && !T.land){
  const edge = new THREE.Mesh(new THREE.RingGeometry(L.arena*0.5 - 0.12, L.arena*0.5 + 0.12, 4, 1, Math.PI/4),
    new THREE.MeshBasicMaterial({ color: 0x07060a, transparent: true, opacity: 0.35 }));
  edge.rotation.x = -Math.PI/2; edge.rotation.z = 0; edge.scale.setScalar(Math.SQRT2); edge.position.y = 0.02;
  shared.arenaGroup.add(edge);
  }

  // the OUTSKIRTS (data/outskirts.js): the world past the edge, laid in with the backdrop. Not on a long chase or a
  // battle map (their own land already runs out to the horizon), nor in the indoor rooms
  const os = !roam && T.outskirts !== false ? outskirtsStyle(L, T) : 'none';
  const back = buildBackdrop(os !== 'none' ? [...(T.backdrop || []), { kind: 'outskirts', style: os, T }] : T.backdrop, L.arena/2, T.seed || 1, D/2);
  shared.arenaGroup.add(back);
  back.userData.backdrop = true;   // (no auto colliders past the edge: world/autosolid.js)
  solids.push(...back.userData.solids);   // the edge's hills, where they run in over the play space
  const tall = T.land && noteTall(back);
  if (!shared.auditBuild) bakeArena(back, T.inkFar ?? 0.16, true, !!T.surf);
  // the backdrop stands far past the arena's fog: it takes the far haze instead (world/ink.js), glows included
  back.traverse(o => { if (o.isMesh || o.isPoints) o.material = farHaze(o.material); });
  // the HORIZON: the sky dome and the ground run out past the furthest landmark
  const reach = new THREE.Box3().setFromObject(back);
  const far = Math.max(T.horizon || 0, reach.isEmpty() ? 0 : Math.max(-reach.min.x, reach.max.x, -reach.min.z, reach.max.z) * 1.15);   // (horizon: how far off a world's own sets stand, m)
  if (far > skyR){ sky.scale.setScalar(far / skyR); }
  camera.far = Math.max(4000, far * 1.3); camera.updateProjectionMatrix();
  if (far > outerR){
    outer.geometry.dispose();
    outer.geometry = new THREE.RingGeometry(W*0.5, far, 64, 1);
    outer.material = farHaze(outer.material);
  }
  shared.skyR = skyR * sky.scale.x;   // (the sky war's capital ships hang just inside it: world/skywar.js)
  if (!roam) buildLife(T, L, os);   // and the life in the outskirts (world/life.js)
  if (T.land) buildFolk(T, L, back, tall);   // who lives out there (world/folk.js)
  buildWarfront(T, L);   // the war beyond the walls (world/warfront.js)
  if (warState.on) for (const w of warState.walkers) addGiant('walker', [w.g], w.g);   // (and its walkers stride: world/giants.js)
  buildSkywar(T, back);  // and its trailer moments: capital ships, gunships, shootdowns (world/skywar.js)
}
