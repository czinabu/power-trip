# World guidelines

The arenas are drawn in the same **Ink** look as the heroes, enemies and effects: cel-shaded bands, a dark ink
outline, flat painted skies. The campaign runs **Jedha → Mustafar → Exegol** ("Road to the Sith"), and each world
gets darker and more dangerous on the way to the boss.

| Level | World | Landmark | Mood | Hazards dressed as |
|---|---|---|---|---|
| 1 | Holy City of Jedha | toppled Jedi colossus, a Star Destroyer over the city | golden hour, dust | temple brazier eruption |
| 2 | Mustafar Forge | volcano, lava rivers, smokestacks | fire and ash, embers | lava channels, lava-geyser vents |
| 3 | Throne of Exegol | Sith pyramid behind the Herald's altar | lightning storm, falling ash | Sith altar pulse, violet vents |

Survival mode rotates through the same three worlds.

## What lives where

| File | Holds |
|---|---|
| `src/data/worlds.js` | Every world's look: sky, light, fog, floor, prop palette, backdrop, particles, storm, mood beats. Purely visual. `WORLD` picks the direction (`worlds`); `siege` and `frozen` are the two alternatives that were prototyped. `TRAINING_WORLDS`, `MISSION_WORLDS` and `BATTLE_WORLDS` keep their own look whatever direction is picked. |
| `src/world/arenas/*.js` | The layouts: collision, cover, climbables, hazard zones. Colours come from the world's `pal`. The battle maps share `field.js`. |
| `src/world/ink.js` | `bakeArena()` turns every static prop into toon materials, merges them per material and adds one outline hull per material. `toon()`, `inkify()` for live objects. |
| `src/world/paint.js` | Painted textures: `paintSky()` (hard colour bands, flat clouds, horizon ridges, sun or moon, aurora) and `paintFloor()` (flagstone, sand, basalt, deck, ash, snow, ice). |
| `src/world/backdrop.js` | Everything past the arena edge: mesas, spires, cliffs, towers, smokestacks, crystals, ramparts, dunes, lava rivers, and the landmarks (statue, temple, volcano, pyramid, walker, Star Destroyer). |
| `src/world/surface.js` | The painted surfaces (plaster, rock, wood, metal, cloth, stone, bark, leaf) a world opts into with `surf`. |
| `src/world/groundplan.js` | The worn streets, plaza, footings and drifts painted over the floor from the layout, opted into with `ground`. |
| `src/world/remodel.js`, `src/world/remodel-kit.js`, `src/world/shapes.js`, `src/world/arenas/*-look.js` | The richer building shapes put over a finished layout, and the kit they are made of. |
| `src/world/land.js` | The richer backdrop kinds: `buttes`, `arch`, `souk`, `palms`. |
| `src/world/atmosphere.js` | Applies a world's lights and fog, then runs it live: mood beats and lightning. |
| `src/world/lamps.js` | A place's own glows (lit strips, windows, fires, beacons), turned down together by a mood that puts the lights out (`MOOD.lamps`) and given back after. A material that something else drives sets `userData.ownGlow`. |
| `src/world/arenas/great-pillar.js` | A pillar that can come down in a fight: how it stands, cracks and falls, and the stump and two lengths it leaves (`boss/vexis-room.js` decides when). |

## Rules

- **North is −z, east is +x.** That is what the HUD compass reads (`ui/compass.js`) and how the hub names its doors
  (`data/hub.js` SIDE_OUT); yaw π faces north. Some older arena comments call +z north: trust the compass, not them.
  Words the player reads (a lesson, an objective, a briefing) should name a landmark they can see (the watchtower,
  the slide gate, the roofline lane) rather than lean on a bare direction.
- **Gameplay never changes with the look.** Layouts, `solids`, `hazardZones`, spawns and timings are identical in
  every world. A theme may recolour a hazard but keeps its telegraph: the warning state is always amber.
- **Fighters must read.** Enemies are white, grey and red armour with ink outlines, so floors stay mid-value and
  never white (that is what sank the frozen direction's level 1). Light comes from behind the default camera, so
  heroes and enemies are front-lit; the sun disc in the sky follows the light direction.
- **Backdrops stay outside the playable square** (`arenaHalf`). They have no collision. They are authored in a ring
  1.5 to 2.7 × `arenaHalf` out, then `buildBackdrop` sends them to their real distance (see **Scale** below); the sky
  dome, the outer ground and the camera's far plane grow to clear the furthest one.
- **Mood follows the fight.** `beats` eases fog, fill and sky tint from the first wave to the last, and the boss
  pushes it all the way. `storm` throws a lightning strike plus a double flash, more often as the waves climb.
- **Form shading:** every baked prop darkens toward its foot, lifts a little toward the sky on tall pieces, and takes
  a small per-prop value nudge (`PROP_SHADE` in `world/ink.js`), so a courtyard of one material still separates into
  walls, crates and columns and everything sits on the ground even without ambient occlusion. Keep floors a value away
  from the walls round them (Jedha's floor is a greyer stone than its sandstone city) and a value below white armour.
- **Ink outlines:** `ink` (default 0.045) for arena props, `inkFar` (default 0.16) for the backdrop so it still
  reads at distance. Double-sided cloth (banners) is baked without an outline.

## Layouts

Each arena is authored, not rolled (`src/world/arenas/kit.js` gives a seeded random so details look the same every
run). The three plans grow with the campaign:

| Level | Plan | Hazards |
|---|---|---|
| 1 Jedha (half 28) | symmetric courtyard: walkable ziggurat, 8 columns at r 13, east/west walls, 4 L-ruins, gantry SE, a bastion in each corner | summit brazier eruption, 3 drums by the walls |
| 2 Mustafar (half 34) | safe cardinal lanes, danger diagonals: smelter, 4 molten channels each ending in a vent, 8 machine blocks, 2 catwalks, 6 girders, crane S, a bastion in each corner | 4 channels, 4 vents, 6 drums inside the blocks |
| 3 Exegol (half 43) | open duelling ground (r < 11) for the boss, 7 cover pods at r 22, a middle ring at r 17–19 (walls on the 2 ruin platforms, NE/SW wall-and-step, 2 stubs across the altar lane), columns at r 26, altar S, a bastion in each corner | altar pulse, 4 vents at r 12, 7 drums |

- The three plans are authored at 42, 52 and 72 m across (the radii above are at that size) and spread out to the
  level's `arena` (56, 68, 86): every piece moves out by `arena / authored`, its size unchanged, so the lanes between
  cover open up while heights, vaults and climbs stay what they were.
- Every solid is axis-aligned (collision is boxes and columns). Anything visible on the floor is either solid or a
  low **climbable** step under `STEP_UP`; nothing is decoration you walk through.
- **The auto colliders are the safety net** (`world/autosolid.js`): after every build, any solid-looking mesh in the play
  space that the hand-placed `solids` don't hold gets colliders of its own (boxes, or one column for a round prop; a
  slab for something overhead). Give real props their own colliders anyway; the auto ones are a staircase of boxes.
  Mark decoration you mean to pass through with `userData.passThrough` (canopies, cloth, holograms, signs), and a live
  prop that moves (`userData.noBake`) keeps its own collision. `npm run smoke:collision` audits every map, hub wing and
  zone, and prints how many auto colliders each needed.
- Vaultable cover stays under the 1.93 single-jump apex. The gantry tiers are above it on purpose.
- Gaps between solids are wide enough for a brute (radius about 1.1); keep that when adding cover.
- The north lane (the player's spawn side) stays clear. Enemy spawns use `edgeSpawn()` in `collision.js`, which
  picks a ring spot clear of solids, vents and hazard zones.
- Drums never sit in a hazard zone or vent radius, and vents never overlap each other.
- A prop between the camera and the hero turns see-through, and one the camera would end up inside pulls it in
  (`cameraClearance()`). Both go by the baked props. Something solid that is never baked because it leaves or opens (a parked
  ship, a blast door) has to be handed over with `liveProp(group, its colliders, parts that stay solid)` from
  `world/camblock.js`, or backing up to it fills the screen with its hull.
- Leave the camera about 5 m behind a mission's `start`. One with its back to a wall or a ship is walked out, the way the
  hero faces, until the lens fits (`game/blocking.js` `roomToLook`), but only as far as there is open floor ahead.
- Every mission, map, hub and zone opens on a **first picture**: the hero from low behind, a third of the way across the frame, with
  the place rising over them (`game/first-picture.js`). The game finds it by itself. It tries both sides, further round, closer in and
  higher up, and shows none if nothing there has a clear view. So leave about 7 m of open floor behind a `start` on one side at
  least and 4 m to either side, where the squad stands as it opens (`allies/squad.js` `squadInPlace`), and give it something worth
  looking at ahead. `GAME.picture.aim(GAME.G.yaw)` in the console says what it found (`k`: 1 is a clear view, under 0.7 isn't
  shown). A place that wants a lens of its own goes in `PICTURES` (`data/first-picture.js`).
- **Giants.** A walker, a warship, a colossus or a great statue (`GIANT_KINDS` in `world/giants.js`) is noted as the map is built, and
  where one stands over the hero the first picture and a chapter's title shot go down near the ground and tip up to the top of it
  (`GIANT` in `data/first-picture.js`). It counts when it reaches 28 degrees over the horizon from the `start`, within about 60
  degrees of the way the hero faces, with a third of its upper part in plain sight. Too far off for that (the ice front's walkers),
  its chapter sets the lens down by hand: `giant` in `data/cutscene-stage.js`. In play nothing turns the view to one.

## Scale

Everyone in the game is about 1.5× life size (heroes ~2.7 m, a trooper 2.6 m), so lore sizes are scaled by
`HERO_SCALE` (1.5) in `world/backdrop.js`.

- **Depth.** Each backdrop kind stretches the gap past the arena edge by its `DEPTH` (mesas 4, spires 3.5, cliffs 2.5,
  towers 2…): a piece authored at 1 + x half-widths stands at 1 + x·depth, growing so it keeps its size on screen
  from the middle. It reads as far because it barely moves as you cross the arena. Dunes, ramparts, lava and crystals
  stay put; walkers (already film size) step back a little. An entry can set its own `depth`.
- **Film size.** A landmark with `size` (longest ground-plan extent, metres) is built to that size and sent out by
  the same factor: Star Destroyers 2,400 m (1.6 km × 1.5, the default for `destroyer`), the Mustafar peak 3,000 m, the
  Sith Citadel 1,500 m, the Jedi Temple 600 m, the Inflictor wreck on Jakku 2,400 m. AT-ATs stand ~34 m.
- **Haze.** The backdrop swaps scene fog for aerial perspective (`farHaze` in `world/ink.js`): it builds from the fog's
  near distance toward `haze.max` (0.8) over `haze.len` metres (3 × arena), in the fog's colour, so silhouettes
  survive kilometres out. Outlines on the backdrop thicken with distance so they still read.
- **Camera.** The lens rides low and level over the right shoulder (`camera.ja`, `mandoLensUp`, a 64° FOV), so the
  skyline rises out of frame instead of being looked down on. With nobody to fight it settles lower and closer still
  (`engine/calm-view.js`), so look at a hub or a quiet stretch from down there too.

### Making a small map sit in a huge place

Caleb's ask: every world needs a bigger sense of scale. `data/scale.js` says, per layout, what stands past the edge in METRES;
`grow()` lays it over the world's own `backdrop` (`drop` takes old kinds out, `set` changes one, `add` puts pieces in) and lengthens
its `haze`. The builders are in `world/scale.js`. It is look only: no collision, and the play space keeps its size.

- **`ranges`**: three rows of land that overlap, each farther, several times larger and paler (`rows3` is the usual set: about
  170, 400 and 800 m tall). `shape` is `butte`, `needle` or `peak`. Peaks nearer than about 250 m read as a blank wall.
- **The giant**: every world with rows also gets one landform of its own rock up to 2 km tall, and a lesser one opposite. `giant` sets
  its bearing (or `false`); left out, it stands a little left of the way you face as you land, clear of the landmarks.
- **`rulers`**: things whose size everyone knows (`house`, `hut`, `bunker`, `mast`, `tree`, `stone`), tiny, at the foot of the
  near rows and along their rims. This is what tells the eye how big the rock is, so never leave it out. Lit only with `night`.
- **`pinnacles`**: stepped towers with lit storeys, for the worlds of steel. **`leviathan`**: the skeleton across Orvane's salt.
- Rows keep off the bearings of landmarks (`LANDMARK`): a destroyer, a pyramid or a volcano keeps its sky. Use `skip` for the rest.
- One landmark only this world has, not three. Leave the middle distance open: size needs empty ground in front of it.
- A new world gets an entry here too. Interiors, the hub on Tython and its valley (their own sizes) have none.

## The war beyond the walls

`world/warfront.js` runs a battle past the arena edge, from a world's `warfront` entry (data/worlds.js), true to its
place in the films: TIE patrols over occupied Jedha, shuttles over the Mustafar works, X-wings against the Sith fleet
on Exegol, AT-ATs marching on Hoth with snowspeeders circling them, a quiet aftermath on Jakku. Worlds without one (the
training grounds, the indoor sandbox rooms) stay quiet.

- `flyers`: `{ kind: tie | xwing | speeder | dropship | freighter | gunship, count, wing, alt, speed, every, fire }`, each a
  formation that crosses the sky and comes back on a new heading. `walkers`, `walkerAz`, `speedersPer`.
- `blasts` (per second), `blastSize`, `flash`; `tracers: { rate, colors }`; `columns` (burning plumes), `smoke`, `wind`.
- Ground action fills a ring `reach` [1.5, 4.5] half-widths out. Everything picks up as the fight climbs (the same
  progress the mood beats use), and a blast thuds in after its flash (`distantBoom`).
- The craft are built in `world/craft/` (`fighters`, `transports`, `capital`, `traffic`, `crawler`, `truck`), one shape each,
  shared by every sky: `craftMesh(kind)` for one that flies past, `craftGeo(kind)` for the parts. `near` gives the sharper
  finish for one seen up close (the Marshal's gunship, a landing). Half the freighters fly as the smaller `lighter`.
- A new craft: draw it with `yard()` (`craft/kit.js`), list it in `craft/index.js`, and look at it in the craft lab
  (`npx vite`, then `/tools/craft-lab.html`).
- Passes bend and the ship leans into the turn; TIE flights chase the X-wings where both fly. None of it has collision.
- Cost: three meshes a ship (hull, ink, engine flames), about 1,600 to 4,000 triangles; five meshes per walker, three
  instanced pools (tracers, flashes, smoke).

## Land that carries on

A world's `land` (data/lands.js; Salt Hollow and Orvane's salt flats so far) makes the map a piece of a bigger place
rather than a set. It is look only: nothing in it has collision, and it works at any `arenaHalf`.

- **Ground** (`world/beyond.js`): the floor's own tile runs on past the edge with no seam, breaks into plates, and turns to
  the `far` colour over `reach`. `road` runs worn roads out of the map's side middles. `open: ['w']` leaves a side with no
  town or wall in front of the horizon (keep the layout's edge there low, and its solids as they were).
- **In an open zone** (`data/worlds-orvane.js`) the same land is under your feet: `inner` is how far from the middle the town's own floor
  goes before the land takes over, `plan` how wide that floor's drawing is, and `road.web` a list of roads ([points, half width]) in
  place of the four straight ones. Pieces out there are the zone's own (`world/zones/`), with collision.
- **Life** (`world/folk.js`): `folk` walk the roads and run for cover while there are foes, `herd` is a pack caravan, `skiffs`
  and `devils` raise dust. Fewer on LOW. None of them can be hit, and none go inside the play space.
- **Tracks** (`fx/tracks.js`): `track(pos, yaw, { kind: 'foot' | 'skid', size, k })` is the ONE place that marks the ground. Anyone
  may call it (heroes, partners and foes do, from `footDust`); a mark lasts about 75 seconds, and only worlds with `land.tracks` show any.
- **Sky:** `sky.worlds` paints planets and moons, with rings if asked; `land.clouds` sends cloud shadows over the ground.
- Say where a world's design comes from in its comment (data/lands.js), and put in only what fits the story there: no Imperial flags or
  garrison at Salt Hollow, whose trouble is paid pirates.

## The district

A `district` backdrop entry packs tall blocks along every side of the play space, `gap` metres past the edge (kept
beyond the camera's reach behind a hero at the edge, since backdrops have no collision), with streets on the
cardinals and the odd alley: Jedha's sandstone city, the Mustafar plant halls, Exegol's monoliths, the town round the
Khel Dar route. Layouts inside the arenas, and their collision, don't change. The battle maps stay open fields, as in
the films.

## Battle maps

Three large open fields for big battles with allied squads (`data/battlemaps.js`, looks in `BATTLE_WORLDS`). Any arena
wider than `BIG_ARENA` (100, `world/arena.js`) counts as one, and `shared.arenaBig` is set while it's up.

| Map | Size | Plan (north = allies, south = enemy) | Hazards |
|---|---|---|---|
| Grass Sea of Lothal (`grassland`) | 150 | landing pad and sandbag line (z +40); three broken ridge lines (z +18, −2, −20) with spires and boulders; a downed walker west of centre (crate, leg stump, hull 4.2); Imperial outpost behind a wall with three gates, a bunker, mast and gantry | 3 mortar craters (amber warning 1.8 s, blast), 6 drums |
| Ice Front on Hoth (`icefront`) | 140 | shield generator and ion cannon; two trench lines of sandbagged berms (z +32, +10) whose gaps never line up; no-man's land of boulders, drifts, a wrecked speeder and a downed walker; Imperial barricades, a drop-ship pad and gantry | 3 walker-cannon craters, 6 drums |
| Starship Graveyard of Jakku (`graveyard`) | 160 | scavenger camp and freighter behind a scrap line (z +38); standing hull plates (4–6, hard cover) and low debris; a buried engine bell (step, step, rim 5); a crashed TIE and a downed fighter; Imperial salvage yard of container stacks and a crane gantry | 3 plasma vents by the engine, 6 drums |

- Each map's layout is a `PLAN` at the top of its file. Its `*_SPOTS` export is worked out from the same PLAN at load
  time: `allyStart` [x, z, yaw], `enemyStart`, `fronts` (the line the fight moves along), `points` (spots worth holding),
  `cover` (behind every east–west wall, facing south) and `enemyCover` (the other face, facing north). Move a wall and
  the cover spots move with it. Shared pieces (walls, rocks, spires, drifts, craters, crate stacks, the walker hulk)
  are in `world/arenas/field.js`.
- Every gap between solids is at least 3 m so squads and brutes path anywhere a trooper can; walls under 1.93 can be
  vaulted, and the high ground (walker hull, bunker, engine rim, gantries) is a chain of hops.
- What follows the hero there: the sun and its 120 m shadow box, the sky dome (300 m and up, grown to clear the backdrop, like the pursuit route), the
  drifting dust/snow (a 72 m box round the hero), wave arrivals (`edgeSpawn` picks a ring 28–40 m out, clamped inside
  the map), and the flow field (filled 46 m of walking distance out; foes beyond that walk straight in).
- Fog starts nearer as a share of the arena (`fogStart` 0.3–0.45) so the far side softens into the haze.

## The look

One set of numbers draws the whole game: `src/data/render-look.js` (ink, light, air, floors, the final picture), handed to
every surface by `src/engine/render-look.js`. It changes three.js's own shader pieces, so it covers every material without a
new program or draw call, and it must be imported before any material is made. A shader of your own that wants the
same haze or line takes `LOOK_PARS`, `LOOK_INK` and `lookFog` from there.

- **Ink:** a dark warm brown, never black; thin on the sunny side, thicker in shade, and gone with distance.
- **Light:** a soft turn from lit to dark, and shadows filled with light off the ground and the sky, so they are coloured
  rather than black. Figures get more of it (`cast`), so whoever you fight reads in the dark.
- **Air:** a little haze with distance that leans to the sun's colour, before a world's own fog.
- **Floors that shine:** HIGH only (`src/engine/reflections.js`), by what the floor is made of (`GLOSS`). Sand and dust
  dull it. A world can say for itself with `gloss` in `data/worlds.js`: 0 none, 1 a wet deck.

## The painted look

A richer look inside the same ink style, so far on every story map of the Mandalorian's, the Jedi's and the trooper's, in both training rooms, aboard the three heroes' ships (`shJedi`, `shTrooper`, `shMando` in `hero-ship-look.js`; the ships on their pads in `parked-ships-look.js`), in both open zones (the Old City of Jedha, `zoJedha`, and the ruins of the Sith Gate, `zoRuins`, drawn piece by piece in `src/world/zones/zone-look.js` as its chunks stream in), and across all three hubs (the hidden temple's seven wings, `tyHall`… in `tython-look.js`; the hidden covert's five halls, `mfForge`… in `covert-hub-look.js`; the clone citadel's five wings, `kmDeck`… in `clone-citadel-look.js`; `hall`, `forge`; `throne`; `warcamp`, `canyon`, `relay`, `shipyard`, `jungle`, `kamino`, `garrison`, `frigate`, `chipworks`; `destroyer`, `sithGate`; `dojo`, `plains` as Exegol, `approach`, `sith`, `pens`, `hangar`, `grassland`, `prison`, `foundry` as Mustafar, `temple`, `archive`, `jedhaNight`, `refuge`, `icefront`, `pursuit`, `meltworks`, `ironroad`, `graveyard`, `outpost`, `covert`, `barge`,
`holdfast`, `citadel`). Nothing changes for a world that doesn't ask for it. A world opts in with these keys in `data/worlds.js`:

- `surf`: which palette colours are plaster, rock, wood and so on. They get a painted texture projected in world
  space (no UVs needed), dust at the foot, and cool hatched shadows. The world's outlines also bake into one mesh.
- `ground`: the colours of the ground plan, which is drawn from the arena's own `solids`.
  It can also hold a `plaza`, a laid `way`, `puddles`, and the pools of light a remodeller adds.
- `sky.painted`: streaks, stacked cumulus and distant tablelands in place of the flat bands.

Shapes are swapped by `remodel()`, which runs after the layout, the auto colliders and the cover fill, just before the
bake. So it can never change collision: **keep each new shape inside the collider it stands for**, and compare
`solids` before and after. `?look=old` skips this step only. Flag trim with `propOf` (it fades with its building) and
anything strung overhead with `noLens`
(`remodel-kit.js` does both: `K.host` and `high`) (it never pulls the camera in). Run `npm run smoke:collision` after touching a
backdrop kind: a palm crown over the edge counts as a prop you would walk through.

## Performance

- An arena's static props bake into one mesh per material plus one outline hull each: the Jedha courtyard goes from
  66 separate meshes to 8 draw calls, and the backdrop bakes the same way.
- Static glows (opaque plain-colour `MeshBasicMaterial`: windows, lamps, beacons, molten channels) merge per material
  in the same bake, without an outline: the Jedha pursuit route's ~250 window panes and lamps are a handful of draw
  calls. **Anything the game moves, scales, hides or swaps later must be flagged `userData.noBake`** (as the temple
  brazier is), or it is merged away with the rest.
- Plain colours share one material in that bake: the colour rides in the vertices (`plain` in world/ink.js), so a world in
  thirty colours costs a few draws, not thirty. A merged glow still follows its own material's `color` if the game changes it.
- An open zone's chunk is baked in shares, so no frame builds too much at once, and the shares are then joined into one mesh
  per material (`joinBaked` in world/ink.js). A crowd's bodies (`crowdOf`) are taken while the loading screen is up: each is a
  short freeze the first time.
- What limits the frame rate on a good graphics card is the processor: the number of draws and material changes, not
  triangles. A see-through double-sided effect draws once (engine/one-pass.js), where three.js would draw it twice.
- The troops' small box lights (eyes, chest lights, rifle cells) are drawn as one instanced box (enemies/lamps.js), and a map's
  scorch marks as one mesh (`userData.groundMark`): flag any other flat mark that never moves the same way.
- Never write `body:has(…)` or `#hud:has(…)` in the styles: the browser then checks the whole display again on every change
  to it, each frame of a fight. Use a flag on the body instead (`mirror`, ui/body-flags.js).
- **Whatever slides on the display, or rides along with the view, is written through ui/pixels.js** (`fillBar`, `shade`, `shift`): a change of a
  width, a place or a `--variable` in every frame has the browser lay the page out again, about half a millisecond a frame each, for an edge that
  mostly moved by a tenth of a pixel. A word is written once a frame at most, and only when it changed: written one way and then another it is a
  change every time. `npm run smoke:steady-frame` checks this and the three rules below.
- The sun's shadow map is drawn once a frame: the ambient-occlusion pass (High) reuses it instead of redrawing it. That pass draws its depth and
  normals from the picture's own list, too, and never walks the scene by itself (engine/renderer.js).
- Several `InstancedMesh`es of one shape (the tiles of a field of grass) each get a `twin()` of it (engine/send.js): sharing the shape itself, they set
  it up again at every draw.
- **A matrix is filled from plain lists.** One that a worker sent, or that came out of `JSON` with other things in it, is boxed, and every sum with it is
  several times slower: copy it number by number into a list that began with a fraction (`const b = [0.5]; b.length = 0;`).
- Every program bakes in the scene's point-light count. The count an arena was compiled with holds for the whole
  fight (fx/lights.js): when a boss, the darksaber or a partner brings extra lights, as many pooled flash lights
  stand down. So no second set of programs is built for the boss, and `compileLive` always compiles with fog on, as
  every arena draws. `npm run perf` times each world's build, first frame and per-frame passes.
- Painted textures are drawn once per world and reused on every rebuild (survival rotates arenas mid-run). Old arena
  geometry is disposed on rebuild.
- Fuel drums are one vertex-coloured mesh plus one hull, built once per colour.
- The lightning strike is one preallocated ribbon, rewritten in place. No lights are added at runtime.
- The camera's see-through fade and clearance tests skip props whose bounding sphere is nowhere near the hero and the
  lens, so a battle map's few hundred props cost about what a campaign arena's do.
- A battle map is 38–58 draw calls and 18–49k triangles for the arena (the sandbag rows are most of it), about 70 solids, and a flow-field refresh on the
  same order as Exegol's (`npm run smoke:maps` prints all of it).

### No late frames

A single frame that takes 60 ms is felt more than a whole fight that runs a little slower. So during play:

- **Nothing long runs in one go.** Building a person, a street or a room is written once, as a generator that `yield`s between its pieces:
  `soon()` (game/soon.js) steps it a small share of each frame, and `through()` (engine/slowly.js) runs it to its end where nobody waits, behind
  the loading screen (`unseen()`, engine/send.js). The world's first steps belong behind it too: whoever starts a load lets go of `G.paused` in the
  load itself. Hold no shared scratch (a module's own `_v`, `_m`) across a `yield`: somebody else may use it in between.
- **No program is waited for.** The graphics card takes 50 to 400 ms to build one on Windows. A look that a fight can bring belongs in
  engine/prewarm.js; what a run adds after that (a mission's ships, its front line) is asked for just before the place's first picture (engine/send.js).
  Whatever still comes as a surprise is left out of the picture until its program is ready, and a program once built is kept (engine/links.js).
- **Whole numbers are never given to a program that asks for decimals** (an attribute that is a `vec4` in the shader and a `Uint16Array` in the
  shape, not normalized). Windows then builds that program again the first time it draws, ready or not. Bone numbers are taken care of
  (engine/bone-numbers.js), and `npm run smoke:links` checks this and the rule above.
- **Shapes go to the card behind the loading screen, or a little a frame.** No clock in the page sees what that costs: on Caleb's PC 1.1 ms a
  megabyte and 0.04 ms a list, so 15 ms for one new person. The enemies a level can send (engine/prewarm.js) go with the load, and whatever stands
  in a new place goes just before its first picture, which is always drawn under something (engine/send.js). What is made during play goes in
  slices (`sendSlowly`), and whoever steps it stops for the frame when `cardFull()`; `npm run smoke:links` checks that. Bodies share their corners
  (engine/weld.js), so there is less to send.
- **A picture painted for something that turns up during play is drawn on `paper()`** (engine/paper.js), not on an ordinary canvas. The card paints that
  one itself, and Windows has to read it back before it can go on anything: 55 ms for 2048 x 2048. A big one goes over in strips (`sendPicture`,
  engine/send.js).
- **Sounds are written by a thread of their own** (audio/writers.js, audio/writer-thread.js).
- **What is slow the first time is practised.** Code runs several times slower until it has run a few times: the first swing and the first cut of a
  fight are rehearsed behind the loading screen (engine/rehearse.js).
- **The game's records keep their shape.** The browser writes quick code for `player`, `G`, `shared` and `keys` as they stand, and throws it away, up
  to a hundred functions at once, when one gets a field it never had. The build names every field from the start (tools/whole-state.mjs), so
  `player.something = ` needs nothing from you. If you write one through another name (`T.leanFlare` in a function that is handed the player), name it
  in src/state.js. Never `delete` a field of theirs: set it to `undefined` or `false`.
- **Only numbers go in a vector**, never `undefined`, `true` or `null`: one slip slows every function that works with vectors for the rest of the game.
- **No record of two fields that begins with `value`** and changes it later (`{ value: 0, more }`): the browser takes it for the step of a loop, and
  its first change throws away all quick code with a loop over a list in it. Put another field first.

To find a late frame, play with `?hitches` in the address: every one is written down with what it was doing, and F9 copies the list (engine/hitches.js).

## Previewing

`npm run build && npm run shots:maps -- shots temple,icefront` saves two gameplay-camera shots of each named map (all of
them when the list is left out) with troopers standing in front of the hero: use it for before/after on an art change.

`npm run dev`, then open the game with `?world=worlds` (default), `?world=siege` or `?world=frozen` to play any
direction. To add a world, copy a block in `WORLD_DIRECTIONS`, change the colours and the `backdrop` list, and point
`WORLD` at it.
