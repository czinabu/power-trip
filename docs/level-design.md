# Level design guide

What expert level designers agree makes a good combat space, how Power Trip's maps measure up against it, and the
checklist a new map should pass. The layout rules that are about the art (palettes, backdrops, scale) live in
`docs/world-guidelines.md`; this file is about play.

## Sources

- Dan Taylor, *Ten Principles for Good Level Design* (GDC 2013): fun to navigate; driven by the mechanics; aimed at a
  feeling; shows rather than tells; gives goals, not instructions; keeps teaching; surprises; lets the player pick
  their difficulty (risk and reward); efficient, two-way, modular spaces; immersion and agency.
- *Anatomy of a Combat Zone* (Game Developer): every fight needs a **kill zone** paired with **defensive cover**;
  cover spaced for the player's sprint and jump; **flanking routes**; several **lanes** for different play styles;
  **height**; reinforcements arriving from **alternate positions** and as a **noticeable event**; risk-reward pickups
  inside the kill zone; layouts that make sense in the fiction.
- *The Level Design Book*, "Cover": low cover (waist high) keeps the player aware of the fight, knee height is not
  cover; less cover is usually better; open space suits bosses and set pieces; standardised, evenly spaced boxes look
  artificial, so vary them.

## What that means here

Everyone is about 1.5× life size, so the book's metrics scale by 1.5: waist-high cover is 1.5 to 1.9 m (still under
the 1.93 single-jump vault), knee height is about 0.75 m.

| Principle | In Power Trip |
|---|---|
| Kill zone + cover | The open ring between the cover pods and the edge is where foes arrive; the pods face it. Keep an exposed band there. |
| Lanes and flanks | At least two routes from the arrival ring to the hero's side of every big piece of cover; nothing a brute (radius ~1.1) can't fit through. |
| Height | Every arena has a climb (the overwatch gantry, a ruin, a hull) that the Mando reaches by jetpack and the Jedi by chained jumps. It is a vantage point, never a safe spot: snipers and flyers reach it. |
| No safe pockets | No floor a hero can reach that no grounded foe can (`map-audit` marks them cyan). |
| Reinforcements | Each surge comes in from one side, a new side each time, with the odd flanker, and never on top of a hero (the spawn director, below). An off-screen surge gets a pale arrow at the screen edge. |
| Risk and reward | Fuel drums sit where foes bunch up on their way in, not by the hero's spawn; hazards punish camping (the Jedha summit brazier), never walking through. |
| Corners | A square arena's corners lie past the round edge ring. Give each one a **bastion** (`kit.js`): two climbable steps behind a 1.6 wall and a wall-kick column, a raised fall-back spot that is still a corner. |
| Readability | A landmark to orient by (the brazier, the smelter, the altar); a spawn that faces the fight; one look per arena's hazards, always with the amber warning. |
| Open space for duels | Boss floors, trials and the sandbox rooms stay open on purpose. |

## The spawn director (world/collision.js `edgeSpawn`)

Every wave in the campaign, survival, a mission's edge arrivals and co-op goes through it.

- **Never on top of a hero.** A foe arrives at least 9 m, or half the arena, from every hero in the fight (co-op
  partners included). Only if the whole ring is blocked is that let go.
- **A front per surge.** A wave already arrives in surges (game/flow.js deals it in pulses). The first spawn after a
  1.5 s quiet spell picks the surge's side: well away from the heroes, and at least ~70° round from the last side, so
  each surge makes the player turn to face it. A quarter of a surge comes in on a flank, square to the front.
- **Battle maps** (any arena over 100 m) keep their ring round the hero (28 to 40 m out), but every front lies on the
  enemy's half of the field (south), so a wave rolls in from the Imperial lines and never out of the allies' backs.
- **Arrival markers** (ui/threats.js): a foe that arrived in the last 2.6 s off-screen shows a pale arrow at the edge
  of the screen, one per direction. Danger markers (a sniper's aim, a bomber, the boss) stay red and orange.

## Checking a map

`npm run build && node tools/shots/map-audit.mjs [outDir] [map,map,...]` draws a top-down plan of every map
(north, the spawn side, up) and writes `audit.json`:

- floor shaded by **exposure**: green within 3 m of cover, gold 3 to 8 m, red over 8 m;
- solids by role: grey steps, tan low cover (under 1.5), gold vaultable cover (1.5 to 1.93), white hard cover with its
  height, blue columns, dashed overhead slabs; red hazard outlines; the green dot is the hero's spawn; the dashed
  rings are the enemy edge ring;
- **cyan**: floor no grounded foe can reach (a safe pocket); **magenta**: open floor a brute can't get to.

The numbers: `exposedPct` (floor over 8 m from cover), `shelteredPct` (within 3 m), `meanCoverDist`, `heights` (the
distinct standable heights: more than three or four layers means real verticality), `pocketCells`, `chokeCells`,
`spawnCoverDist` (how far the spawn is from the nearest cover).

### Audit, 31 Oct 2026 (before → after the layout pass)

| Map | Exposed | Sheltered | Pockets | Notes |
|---|---|---|---|---|
| temple (Jedha, survival) | 35% → 11% | 28% → 40% | 0 | Symmetric, readable, landmark brazier. Corners were dead floor 18 m from cover: now a bastion in each. |
| foundry (Mustafar, survival) | 44% → 19% | 19% → 27% | 0 | Safe cardinals, dangerous diagonals. Corner bastions added. |
| plains (Exegol, survival) | 55% → 33% | 12% → 22% | 1 | The duelling ground stays open; the 20 m of bare floor round it now has a middle ring of cover, the altar lane is split, and the corners have bastions. |
| sith (Throne of Exegol) | 33% | 20% | 0 | The spawn looks straight down an open lane to the altar (a shooting gallery). |
| archive (Burning Archive) | 20% | 33% | 0 | Good: burning shelves flare along their faces, punishing hiding there too long. |
| hall / forge (training) | 16% / 1% | 29% / 55% | 0 | Fine for courses. |
| dojo / throne (sandbox rooms) | 100% / 61% | 0 / 12% | 0 | Open middles on purpose. The Mando's room now has planters at the three cover heights (west wall) and a jump/jetpack climb (east wall). |
| hangar (trial, sandbox) | 28% | 25% | 0 | Spawns in the open centre lane (fine for a duel). |
| refuge, prison | 15%, 17% | 31%, 34% | 0 | Good. |
| pens (Tessaril) | 9% | 46% | 20 | A sealed pocket inside the rock spine (about x 18, z 3). |
| outpost, covert (Mando) | 8%, 6% | 39%, 44% | 1, 0 | Dense; fine. |
| grassland / icefront / graveyard | 36–47% | 17–20% | 0 | Good fronts. Ridges, barricades, scrap and debris raised from 1.2–1.5 to 1.55 m so they stop a bolt (still vaultable). |

**Cover heights.** Enemy bolts fly at about 1.4–1.5 m, so cover under that doesn't stop a shot that is fired; the
standard heights are now a step (0.5–0.75, walk up), waist cover (1.55–1.7: stops a bolt, still vaulted under the
1.93 apex) and hard cover (2.4 and up). Before the pass: The AI already treats any
non-step solid as blocking its line of fire (it repositions instead of shooting into a wall), so low cover works as
cover in practice; new cover should still be 1.5 m or more where it's meant to stop fire.

## Checklist for a new map

1. A kill zone where foes arrive, and cover facing it; less cover rather than more.
2. Two or more lanes past every large piece of cover; every gap at least brute-wide.
3. One climb to a vantage point that snipers and flyers can still reach.
4. `map-audit`: no cyan pockets; no magenta unless meant; the spawn within reach of cover and facing the fight.
5. A landmark to orient by, and the spawn looking toward it.
6. Hazards with the amber warning, placed to punish camping or reward luring, never on the only route.
7. Fuel drums where foes bunch up, not by the spawn.
8. It works in every mode that can load it (campaign, survival, missions, sandbox, co-op).

## Pacing and line-ups (when foes come, and in what company)

- **Pacing** (`game/pacing.js`, numbers in `data/pacing.js`). A hold, console, post, escort, walker or raised alarm sends its
  groups in climbs: up to three, close together, then nobody until the field is nearly clear, then a few seconds' rest.
  An empty field is met sooner, a crowded one or a hurt hero later. An objective's `every` and `cap` still set how much
  comes: a ledger keeps the total within what the plain clock would have sent. The last stretch takes no rests.
- **Surges.** Campaign and survival waves come in up to three surges. The next steps in when the last is thinned out, or
  after a few seconds (`SURGE`).
- **Line-ups** (`data/lineups.js`). A trickle written as grunts and blasters is a *plain* group: each climb opens with it
  and the rest are dealt from the named line-ups, by weight (`FOE_COST`). A group with anything else in it is sent as written.
- **Who comes for whom** (`LEAN` in `data/lineups.js`). Every group, console guard, room and wave is then leaned toward the hero it
  is for: more guns for the Mandalorian and the trooper, more duellists (and fewer guns) for the Jedi. Write a mission once, for anybody,
  and don't do this by hand. It is a lean: some blades still rush a gunner and some guns still fire on a Jedi. In a story it goes by
  whose story it is, elsewhere by the heroes in the fight; a party of both kinds gets no lean. At most two duellists near a Jedi before
  a pair of troopers stays a pair (Padawan: one). A side with a way of its own (Purge, Choir, Turned, Drill, pirates) sends a pike
  instead, since its group moves wait for a duel to end, and nobody new to duel comes while a walker is being tied. Left as
  written: named foes, their duel's troops, patrols on a beat, a battle's rows, the sandbox and training. While the Jedi has only a vibrosword
  (`game/first-blade.js`), most of the guns still left come with a blade instead (`LEAN.blades.steel`). Test: `npm run smoke:foe-mix`.
  Balance: the `mix` plan of the duel, mando and trooper sims, and the duel sim's `vibro`.
- **First meetings.** On a first run through a story, each chapter lets in the foes `DEBUTS` lists for it. Anyone not met yet
  is stood in for by a grunt or a blaster. A new mission's chapter needs no work; to introduce a foe, edit `DEBUTS`.
  New Game+, Act IV and the Missions page hold nobody back.

## Objectives you work with your hands (`game/handwork.js`, `data/handwork.js`)

No objective should be only "stand here". An objective offers its spots each frame (`offerWork`) and collects what the
heroes did there (`takeWork`, `takeCall`); the prompt, the needle and co-op come with it.

- **Consoles, cells, a room's terminal:** a needle sweeps a bar and F on the mark jumps the work ahead; a miss slips it.
  Standing there still finishes it, at half the pace. A foe on top of the hero takes their hands off it and gives F back
  to their own power. The heroes' own ways (`data/slice-ways.js`) and the styled locks still set the pace.
- **Doors:** the Jedi cuts through with no fuse; the Mando plants a charge, backs off and blows it by hand, and the room
  reels longer; the trooper stacks the squad and calls it. A charge nobody calls goes off by itself.
- **Posts:** each foe beaten on a post turns a piece of it (`POST.kill`). Holding it clear only finishes the job.
- **The walker:** hook the cable at a tow point, run it round the leg, and heave (`F`) as that foot comes up: the needle is the
  foot's own step, and the mark is the top of it. Wound on, hold `F` to pull it tight. The same cable then goes on to the next
  leg: bring it close and it goes on by itself, and from there you run it round that leg and every leg already caught. The feet
  are dragged together as it winds on, until three are tied and it trips. Running alone gets there too, slower. Let
  it out too far and it slips. From the air it winds faster, a Jedi's heave has the Force in it, and the trooper's squad hauls
  with him. A heave cuts the walker's step short, a leg caught makes it stumble, and it lists to that side from then on. The
  work and the look of the cable are in `game/walker-cable.js`, the walker's body in `game/walker-mesh.js`, the numbers in
  `data/handwork.js` (`CABLE`) and `data/walker.js`.
  **Room to work:** whoever hooks, winds or sets the charge gets the ease of a duel's bubble (`giveRoom` in `enemies/bubble.js`,
  numbers in `ROOM`, `data/duel-bubble.js`). Troops ring outside the whole way round and nobody steps in to swing, they take on
  the squad or a partner first, one gunner aims at a time and mostly wide, the walker's shells fall to the outer side, and no new
  troops drop on the spot. It lasts a few seconds more while the cable is carried to the next leg. The battle goes on around it.
- **Trouble in a hold:** partway through, the ramp jams or the relay drops, a run away from the spot. The hold crawls
  until a hero (or the squad, H) puts it right. Holds with a twist or a named foe get none; `trouble: false` turns it
  off for one, `trouble: 'ramp' | 'relay'` picks the words.

![A console worked by hand](screenshots/handwork.jpg)

`npm run smoke:handwork` plays each of them.

## A mission that is a journey (`game/journey.js`, `data/journey.js`)

Most missions fill one room. The Burning Archive (`vault`) is the trial of the other way: one long map, five places, each
with one job and a different mood from the last: a fight, a quiet stretch, a rescue, a fall, a duel, a run. What it leans on:

- **One long arena** (`arenaZ`), built south to north in `world/arenas/archive-route.js`. A place that is "below" or
  "inside" in the story can stand beside the others on the map if the way there goes dark (the fall does).
- **`advance`**: get through a place. `groups` step in as you go, each on its `spots`, the next when the last has thinned out
  or as you pass its `z`. A `door` at the end opens each hero's own way. With no `groups` it is a quiet stretch to `to`.
- **`flee`**: take something and get out, with the `collapse` twist behind you.
- **`after: 'fall'`** on an objective drops the floor once it is done. Every objective past the drop is `below: true`, so a
  hero who joins late or retries is put down there.
- **Hide the big room.** The stacks never show the hall until you are in its doorway.
- **Few kinds of foe.** Three (grunt, blaster, officer) and the duellist, so the places carry the variety.
- `smoke:journey` walks all of it with the keys as each hero; `smoke:coop-journey` plays the fall and the run as two.

## How a mission ends (`game/endings.js`, `data/endings.js`)

A ship that takes the hero off waits for the squad too (`game/all-aboard.js`, numbers in `ABOARD`): everyone walks up the ramp,
the downed get up first, and after 8 seconds at most she goes with them inside. Chapter `mustafar` leaves the same way (`liftAway`, `game/last-ship.js`).

Keep a closing duel for the fights the story needs (the Inquisitor, Vexis, a rival met before). Everywhere else pick one of these,
so two missions in a row don't finish the same way:

- **Extract** (`kind: 'extract'`): take the `prize`, then fight back to the `pickup` while the `pulses` close up; the ship is down
  `time` seconds after you take it. `hunter` sends a named foe after you, who needn't be beaten.
- **Escape** (`kind: 'flee'` with a `pickup` and the `flood` twist): the ground goes from the far side in and closes on the ship.
  It hurries when you are far ahead and eases off when it is at your heels.
- **The field is cleared first** (`game/mopup.js`, `data/mopup.js`): an objective that ends the mission or leads into a duel waits
  until the last foe is down. Nobody else is sent, the waypoint points at whoever is left, and somebody nobody can reach runs after a
  while. Beasts, turned foes and guards who saw nothing don't count. A getaway says `hot: true`; an `extract` is hot unless it says
  `clear: true` (the pens). Chases, escapes and fronts end their own way. An objective with `tavi` is cleared before that scene begins,
  whatever comes after it.
- **They board first**: an evacuation's ship waits for the last of the line, and a child you went back for goes up the ramp before you.
- **Last stand** (a `hold` with `after: 'relief'`): the clock runs out and gunships clear the field over your head. `boss` brings a
  named foe in part-way; `passing: true` lets the gunships finish him.
- **Bring it down** (`kind: 'walker'`): one big target on its way to something you have to keep.

The ship lands on flat, open ground: keep 4 m each side of its spot and 12 m off its ramp clear, and leave it a gap in the sky.
In co-op it holds a few seconds for whoever is behind. In a story chapter the view then holds over the field for the last words.
`smoke:endings` plays every one on foot; `smoke:coop-endings` plays three of them as two.

## A moment for every mission (`game/twists/`)

Every story mission has one thing a player will tell somebody about, and it fits in a sentence: "the one where the crane comes
down and the children lift it". It is an objective's `twist` in `data/missions.js`, one file per kind in `game/twists/`.

| Mission | The one where… | Ways to answer it |
| --- | --- | --- |
| The Last Lesson | Ilsa whistles up two training remotes (`remotes`) | send their bolts back, cut them down, shove them |
| Trial of the Wall, The Challenge | he won't leave his doorstep (`doorstep`) | draw him off it, or take it from him a third at a time |
| Trials of Sera Quill and the Acrobat | they make you chase them (`tag`) | touch, hit or pull them in time, or dodge the dive |
| The Jet Ace | he goes up on his jets (`tag` with `air`) | fly up to him, shoot him down, or dodge the dive |
| Trial of the Knight, The Clan Champion | three cuts, each one called (`threecuts`) | parry, slip or block; each clean one leaves her open longer |
| The Gate Wakes | three of the Cantor, and one is singing (`voices`) | listen, or watch the rings |
| The Buyer | the crane's magnet takes his armour (`magnet`) | lead him under it, hold him there, shove him in |
| Who Gave the Order | it hums, and your squad turns on you (`turned`) | hit it before the third note, or shake them out of it |
| The Warship | the gravity goes (`nograv`) | cut them down adrift, knock them out of the hangar, stay low |
| Brothers in Arms | the Captain lies down and calls himself hit (`mandown`) | go for him, send the squad, or break the wave first |
| The Ice Front | the transports lift over your head (`transports`) | go over the top for the rocket team, shoot, send the squad |
| A Job in Salt Hollow | a gunman wants it done the old way (`draw`) | outdraw him, or shoot first and have a plain fight |
| The Old Kill House | you race the Marshal's record (`ghost`) | send the squad ahead, or take each post faster |
| The Ember Academy | the children lift a crane (`lift`) | guard them, or lend a hand; lead the troops in under it |
| The Kill House | your brothers cut the lights (`lightsout`) | hit from the dark, stay out of the torches |
| The Long Chase | it throws the street at you (`throws`) | jump, side-step, cut or shoot each crate |
| The Iron Road | the Warden rides a convoy with a gun on it (`convoy`) | weave, shoot the gun out, keep up |

The older missions' twists are listed at the top of `game/twists.js`. Rules for a new one:

- **At least two answers for every hero, and none that fails the mission.** Getting it wrong costs health, time or an
  opening. Getting it right opens the foe, thins the field or gains a few seconds.
- **Show it before it bites.** A ring, a lane or a call on both screens first, then the hit where it was drawn.
- **Start it when the player is ready for it**: at a share of the foe's health (`marks`), or at a share of the hold's clock.
- **No fixed map spots in the trials.** The Mando's story stages them on other maps, so take places from the objective
  (`ctx.o.at`) and the foe. On a map in `data/map-scale.js`, any list of two or more numbers in mission data is scaled as a
  place, unless its key is in `NOT_PLACES` (`world/spread.js`).
- **Facing is `(sin yaw, cos yaw)`** (`fwd()`), and a hero's running speed is `player.moveVel`, not `player.vel` (`paceOf()`).
- **Taking a foe out of the fight** for a leap or a trick is `foehand.js` (`takeFoe`, `hop`, `openFoe`, `giveFoe`). Always hand it back.
- **Two players.** The host runs it and sends its state (`snap`, `sync`) and its events. What a hero does about it on
  their own screen is told with `tell()` and answered in `heard()`, so a guest's shot counts as much as the host's.

`npm run smoke:moments` plays all of these (each mission once, the heroes taking turns; `HERO=jedi,mando,trooper` for every hero in
every one). `npm run smoke:coop-moments` plays them as two, and `npm run smoke:twists` runs the older ones.

The Mandalorian's own moments (`calls`, `plates`, `tells`, the snatch, the trail, the throne and the way home) are one thread through
his whole story, and Ilsa's count, the names in the Ledger and the last ship are the Jedi's. How they are built is in
`docs/story-in-play.md`.

## Room to fight, and a sense of space

- The heroes are 2.7 m tall, so a 60 m room reads as small. Every plain story map is built 86 to 98 m wide (`GROW` in `data/map-scale.js`), in every
  mode. 100 m is the ceiling: from there a map is run as a battle map.
- A story duel gets open floor: nothing the game adds by itself stands within 10 m of the mission's `at`, and the builder's small props are pushed
  out (`DUEL_FLOOR`, `world/duel-floor.js`). Walls and buildings stay, so give a new duel a spot away from them.
  The street of a draw (`game/twists/draw.js`) counts as one.
- A wider floor under a low roof still feels cramped. `HEADROOM` draws a closed room's walls and overhead frames up (`world/headroom.js`). It is only
  looks: nothing below 6.9 m moves. Landmarks over 16 m, and walkers, grow with the floor by themselves (`world/landmarks.js`).
- The camera is the other half: `ja.range` and `mandoDist` in `data/config.js`. After a change there, run `smoke:camera`: BESIDE has numbers of its own.

![Before on the left, after on the right](screenshots/room-to-fight.jpg)

## A route for each hero (`data/routes.js`, `world/routes.js`, `game/routes/`)

The same map plays differently with each hero, because each has a way through it that the other two can't take. All three
are built on every map from the same list: the places the mission sends you to, in order (its *stops*).

![Two pictures a hero: the high line, the Force path and the squad positions](level-design/hero-routes.jpg)

| Hero | The way | What it's for | What stops it being a safe seat |
| --- | --- | --- | --- |
| Mandalorian | **The high line.** `F` at a mast winches him up; `F` again, or running off the deck, rides the cable to the next | A ride costs no fuel and pays some back, shots off it hit harder, and a slam out of it is free | Shooters and jet troopers reach a deck, and one sat on for eight seconds gets a detonator lobbed up |
| Jedi | **The Force path.** From late in the story (after the chase, `data/store.js` `path`), `F` where the ground is cracked tears a piece of it up under them; hold `W` and another comes up ahead of every leap, wherever they look (look up to climb), throwing whoever stands there | It goes anywhere over cover and everyone's heads. `E` kicks the stone underfoot at a foe, a Force Push bowls one along the floor through a group, the jump attack brings one down with them, and a cut or a dive goes out of any leap | Each stone bears them about a second, then falls; a run is 12 stones at most (the last one's edge glows amber), and the start rests a while after. Each is cut from the floor it came out of (`world/chunks.js`: turf over soil, snow over ice, paving over rubble, deck plate over beams), so a new map needs nothing for it |
| ARC trooper | **Squad positions.** A blue figure kneels wherever a clone does the most good; look at one and tap the orders button | OVERWATCH up a mast sees over cover, the GUN LINE's fire pins, big foes turn on the man on the FLANK, and two men on one stop make a crossfire | He is without that man at his side, and a man up there can still be shot down |

Coming down among foes off your own route catches them out, once an objective or wave (`ARRIVE`).

- **Placed by rule, never by hand.** `routePlan(def)` reads a mission's stops, every other spot it uses and the lanes its
  people walk. `buildRoutes` (last in `world/arena.js`) sets the masts, stones and positions round them, clear of doors,
  hazards, spawns and those lanes. No randomness, so both co-op screens build the same. A new mission or map gets its
  routes with no work; a map with no mission uses four stops round its middle.
- **Nobody needs one.** They are a faster or stronger way to do what can be done on foot. Never put an objective, a pickup
  or a secret where only one hero can get to it.
- **Where there are none** (`NO_ROUTES`, and `none` in a plan): the long chase, the Jedi's dojo (an open floor to spar on), the hubs, the heroes' own
  ships, the open zones, the missions that are only a duel, and one that says `routes: false` (the Mandalorian's prologue, where the story
  has the floor).
- **Ground that has to be seen whole** (`clear: [[ax, az, bx, bz, half width], …]` on a mission): no mast, no stone and no cable
  over that lane. The scrap yard's keeps them off the arrow Rook left there, which is read from the air.
- **The masts and the cracked ground are there for every hero**, so two heroes share one map. Only the marks and the use are each hero's
  own. A training room has its own hero's alone (`roomPlan`), and each hero has a lesson on theirs (`data/tutorial.js`:
  `path`, `line`, `posts`).
- **Two players.** A hero's ride goes over with their pose, a path with `rpath`, `rdrop` and `rfly`, and an arrival with `rarr`. The
  squad runs on the host's browser, so a guest's order goes there and his men come back as puppets (`allies/stations.js`).

`npm run smoke:routes` checks where they are on every mission and map, plays each hero's and passes the three lessons.
`npm run smoke:coop-routes` plays them as two. What the positions are worth, from scripted fights in the sandbox: a trooper
who uses them loses about a third less health than one who doesn't, and takes about as long to win.

## A front line that moves (`game/front.js`, `data/front.js`)

The Battle of the Grass Sea (`strike`, and `strike-exegol` in the campaign) opens on an objective of kind `front`: two rows of
soldiers across the whole field, in three stretches, neither able to shift the other. The hero is what moves them.

- **One thing holds each row of theirs together**, standing where you can see it: an officer, a heavy gun behind a plate, or a wall
  of light. Bring it down and the row runs for its next line, and yours take the ground. Each asks for something else, and each
  has more than one answer.
- **They push back where you are not.** A horn says where, and a marker stands on it. Meet it (or send two of the squad) and it breaks,
  and your men go after it. Leave it and that stretch loses a line: never its first, and never the mission.
- **Go deep or go wide.** A stretch two lines behind its neighbour is outflanked and pulls back by itself.
- **The last push is everybody.** With every stretch three lines on, the whole army goes, and it holds the ground round you through the
  objectives after it (`garrison`).

Who is real: one of theirs within 34 m of a hero (or in a gunner's sights) is a whole foe in his place in the row
(`enemies/line.js`), 14 at most, whoever is pushing first. Everybody else is a figure in one draw call a side (`fx/crowd.js`).
Yours are always for show: their shots hardly hurt, and nothing they do decides anything, so a guest's screen runs its own.

**A line you hold** (Hoth's `icefront`, `hold` in `FRONTS`) is the same battle the other way up. Your men start on the firing step of the
forward trench and theirs come, a stretch at a time and then two at once, six pushes in all. Two ways to settle a stretch: break both its pushes on
the trench, or cross the snow and bring down whatever sends them. One left alone falls back to the rear trench, an officer sits down in
the one it lost, and it has to be taken back before the walker comes. That is all it costs.

On a small map (the Jedi's `after-you`) crossing the mud is too short a run to be worth a whole stretch, so there `relief` is set: an officer down is one
attack fewer, and another takes his place. `near` says how close counts as being there. A mission can hold two fronts (`later: true` on
an objective whose front comes after another part of it), and `FRONT_LOOKS` says whose colours your men wear.

Longwater (`longwaterHold`, `longwaterCharge`) is the largest of them: `pushes` may be a list, one number to a stretch; `more` is how many extra
men there is room for in a row, sent up by `frontMore(i, n)` as a ship gets away and frees them; and `short` is the same map with whatever it
names changed, for a story in which fewer men stand there. `story` says whose men hold each stretch in a campaign, and can be kept to one hero's.

Marrowmere (`ferryWall`, `ferryLane`) is where both ways of commanding men matter at once. A boat goes over on two winches behind the wall
(`game/last-ferry.js`), and the wall isn't let go until it has been twice (`frontWait`). `hands()` says how fast each turns: a hero stood at it,
one squadmate sent to it, or the Jedi's HOLD THE LINE, 1; the line's own men, `BOAT.line`; nobody, while that end of the wall is pushed. It is
never lost, only slower: about 100 s with orders given. The landing at the end (`boat: true` on a hold) is held as fast as the same two turn, and
whoever is left on the shore has to be beaten before anybody goes aboard (`data/mopup.js`).
Tests: `npm run smoke:last-ferry`, `npm run smoke:coop-last-ferry`.

**A gun to a stretch** (the trooper's `lastassault`, kind `battery`): the company is pinned on the beach, and each stretch is held by a gun that
shells you while it is theirs and them once it is yours (`game/twists/guns.js`). They try to take the guns back (`tries`) before the army goes.

![The trench manned, a stretch of it falling back, the same men under the walker, and a gun being taken at the relay](level-design/moving-front-hoth.jpg)

To put one on another map, add it to `FRONTS`: the stretches, the z of each line, what holds each, and where your men kneel
afterwards. Heroes' routes keep off those places and lead to its `stops`. The sandbox starts one from BATTLE SIMULATOR
(`game/sandbox-front.js`), and the arcade deals it (SWARM puts more of them in a row).

![Two armies across the field, the line moving up, breaking an officer's row, and the whole line going](level-design/moving-front.jpg)

`npm run smoke:front` plays every part of it alone, `npm run smoke:coop-front` as two.

## Under the ice, and the White Field (`data/missions-hoth.js`)

Two side missions in a row, open once the hero's own story is over (`post`), and the second only once the first is won (`needs` and
`then`, `data/side-quests.js`). `then` puts it first on the results screen (`game/next-up.js`).

- **NEVER UP** (`world/arenas/underice.js`): a rescue. Its door (`game/heavy-door.js`, kind `heavydoor`) stays up only while a hero stands
  under it, and somebody else sets the lock on the far side: your Padawan, foundling or second, another player in a party, or, with
  nobody along, whoever was tapping. `relay` is a place to hold while a call goes out.
- **THE WHITE FIELD** (`world/arenas/whitefield.js`, 230 m of open snow): a moving front with somebody to get over the ground it takes
  (`game/twists/crossing.js`). A line past a shaft brings its wounded up, and a push comes for them. If that line falls back while they
  are out, that group is lost. You can leave your companion at a stretch's flag to hold it. The last charge waits until every group is
  home or lost.
- **THE RISE** (`game/rise.js`, numbers and keys in `data/rise.js`): the turn of The White Field, once everybody is home or lost and just
  before the last charge. The hero is beaten to their knees, the player holds to get up, and each hero does it their own way. The fight
  comes back stronger for `RISE.power` seconds. `riseAt(x, z, yaw, …)` can play it on another field.
- **What it leaves** (`game/hoth-home.js`): the teacher lives in the hero's hub and takes a place in the squad you call, never in a
  story chapter. The clones in the hub are the groups you got across: play it again to bring home one you lost.
- **People who are only there:** `folk` on a mission, `lie` for somebody on a cot (`game/finding.js`).
- **Tests:** `npm run smoke:hoth` (one player), `npm run smoke:coop-hoth` (two).

## Fresh maps for the calls for aid (`data/recuts.js`, `world/arenas/recuts/`)

A call for aid goes back to a world a story mission already fought on. Nine of them used that mission's own map and its own
objectives, so they played the same. Each now has that world laid out afresh for what the call asks, and the story mission's
map is untouched. (Never Up and the White Field have maps of their own already.)

| Call | World | The ground | What it makes you do |
|---|---|---|---|
| The Forest Shrine | the Old Holdfast | a hill of three terraces, the shrine on top | light three fires in the woods, then hold the hilltop |
| A Name in the Ledger | the Pens on Tessaril | three yards, the ways through at opposite ends | sneak in by a zigzag, bring the child out by it |
| The Keeper's Droid | the Grass Sea on Lothal | a riverbed 2.7 m under the plain | walk the droid along it with foes on both banks |
| The Relic Thief | the spaceport at Khel Dar | a market town in a spiral, yards to cut the corners | chase it round and in, to a square with no way out |
| The Drowned Holocron | Kamino | dry decks over a flooded hall | go deck to deck while the water rises |
| The Grave Knight | the burned temple on Jedha | rows of tombs round an open ring | break three seals, then duel in the ring |
| The Long Trench | Hoth | one winding gorge, three trenches across it | fall back from line to line |
| The Forge Rekindled | Mustafar | banks of rock between two burning rivers | cross by the bridges, and come back the same way |
| The Wreckers' Toll | ship graveyard | the inside of a broken warship | pull the cores from its holds, then walk the crawler out down its spine |
| The Rest of the Tune (at Tavi's post, on no list) | the Old Holdfast | a hill farm: grain, a garden step, the yard before the house | silence three masts, hold the yard, and be there when the door opens |

How it works:
- `level.cut` names the plan; `level.layout` stays the world's. Sky, colours, sound, creatures and prizes are keyed by layout
  and come along. Whatever is keyed by **where things stand** asks `L.cut` first: landmarks, troops, perches, cover fill, ground paths.
- Every place a mission uses is in `CUT_SPOTS`, read by the mission (`data/side-quests.js`) and by the builder, so the two can't drift apart.
- A plan is built as drawn. It never grows or spreads for co-op or a harder run, because its stairs and bridges have to meet.
- Raised ground: `standY(x, z)` (world/collision.js) is the floor's height at a spot. Spawns, squads, a hero's start and
  a hold's beacon use it. A burn zone or the tide has a `top`: whoever stands above it isn't touched, and enemies walk the bridge over it.

To add one: its places in `CUT_SPOTS`, a row in `RECUTS`, a builder in `world/arenas/recuts/` (start from `kit.js`:
`terrace`, `stairs`, `land` for everything that isn't street, `burn`), a line in `recuts/index.js`, and `cut: '<slug>'` on the call.
If a hero's own route finds no room (`smoke:routes` says so), give an objective `by: [[x, z]]`: a place on the way worth leading one to.
It is then in `GAME.mapLevels()`, so these cover it by its slug:

    npm run smoke:pathing -- <slug>
    MAPS=<slug> npm run smoke:collision
    HERO=maps npm run smoke:routes

## The hidden temple's floor plan (`data/hub.js` TEMPLE_WINGS)

The **Grand Hall** is the front of the temple: its great north door stands open on the valley, and the other rooms stand round it in a square. North is up, as on the map and the
compass; `data/hub.js` has the same drawing over the wings.

- **North**: the great door, and the stair down to the valley. **East**: training. **West**: the archives. **South**: the council, and past it
  the landing platform with the ship.
- The two corners join their neighbours: the trophy hall sits between the archives (what the Order knows) and the council (the raids it
  sends you on), the saber forge between training and the council. So no room
  but the landing platform is a dead end, and none is more than two doors from the hall.
- The way out to the valley stays on the hall's north side: the valley's stair comes up to it from the north (`data/zones.js` `door`), so the way
  you were walking and the compass still agree on the far side of the door.
- A door stands in the middle of its wall. Before giving a wall one, clear what stands within 4 m of the middle on both sides of it.
- **The dojo** is the sandbox's room (`data/sandbox.js`, `world/arenas/dojo.js`), joined to the training wing's north door by the wing's `annex`:
  walk in and the sandbox is on, walk out of the dojo's own door and you are back in the wing. The door keeps you in while foes are up. The
  dojo in the Jedi's prologue is another one, on Jedha by night: same builder, no `way` out and no `theme` of its own.

![The dojo from the training wing, and its door back](screenshots/temple-dojo.jpg)

- The map (`ui/hub-map.js`) lines a room up with every door it has. After moving a door, take the pictures again: `tools/shots/hub-plans.mjs`.
- Tested by smoke:temple, which walks the whole way round.

![The temple map before and after](screenshots/temple-floor-plan.jpg)

## The valley outside the temple (`data/zones.js` ZONES.tython, `game/valley.js`)

![The way out of the temple, the way back in, the great falls, the seeing stone on its hill](screenshots/tython-valley.jpg)

The third open zone is walked into. The Jedi temple's Grand Hall has a way `out` (`data/hub.js`): through its great door and the zone
starts (`game/hub.js` setWayOut), at the top of the stair. The zone's `door` is the other end: alone and at home, walking into it
goes straight back to the hall; a party, or another hero, gets the way home's panel. The other two heroes reach it from
their mode table after THE GATE WAKES. In co-op the host leads, as out of any hub.

The rule for anything put out there: **it leaves something changed that you can see.** No kill counts, nothing to collect, no
patrols of the Empire's (the temple is hidden).

- **The ground**: `world/zones/tython-plan.js` (what stands where), `tython-kit.js` (what is solid), `tython-look.js` (the drawing).
- **The words and places**: `data/zone-tython.js`.
- **The Young Grove**: `grove.trees`. Each has `for` (heroes), `when` (a key of HOME in `game/valley.js`, read off the hero's
  profile) and `folk` (who stands there until you help). Someone new comes home in a later story: add a row and, if needed, a key.
- **Howling Ridge**: an ordinary quest. While it isn't done, a Force storm hangs over burnt ground and packs roam (`quiet` names the
  quest that ends them); after it the storm lifts and `children` come out.
- **Greathorn Meadow**: a quest step of kind `wild`, which can end two ways (`doneBy`). The beast is `gentle`: a squad or a
  Padawan does a fifth of the damage, so they don't choose for you. The ending is kept in the profile's `zones.tython.deeds` as
  `meadow:calmed` or `meadow:killed`. Calmed, the herd lives by the stair and the Padawan calms beasts (`allies/apprentice.js` calms).
- **The clones' yard** (`YARD`, the flat ground by the stair): a Jedi's after the chapter After You, and it fills up as the battalion does.
  Tents, people, their lines and the paint pots are `CAMP` in `data/battalion-grows.js`; `game/clone-yard.js` puts them up. `need` on a row is
  how far the battalion has come. Men with nothing to say are a crowd (`rows`), so a full yard stays cheap.
  `wall` is the door with the names on it.
![The lake standing up round the drowned library, the lamp on the temple's tower, the field with its lights up, the seeing stone](screenshots/tython-places.jpg)

- **The Field of Names** (`game/valley-names.js`): a stone for each person this hero's own story lost, and nobody else. What you say
  is cut into it and kept (`zones.tython.names`). Every stone spoken to, the lights come up over the whole hill, for good.
- **The Drowned Library** (`game/valley-library.js`): the quest `library`, with steps of kind `work` (F held, `data/handwork.js`). The
  lake stands up as a wall of water, and stays up. What it shows is read off the quest each frame, so a guest who joins halfway sees
  it as it is. The lamp then burns on the temple's tower, and one more of `LOST` comes in to it each time you come back.
- **The Seeing Stone** (`game/valley-seeing.js`): somebody different answers for each stretch of the story, once each. The last one is
  really there, at the falls, and is walked home behind you.

The words of these three, and who they are for, are in `data/tython-places.js`. `when` on a row reads the hero's own story
(`holds` in `game/valley-kit.js`): a chapter finished, one not finished yet, a choice made. Give every row an `alone` line: nobody has
to have a companion. A new chapter or choice that costs somebody their life wants a stone here.
- **Kept free**: the First Forge (north-east).

**What makes it feel big** (Caleb: "we need to give it a bigger sense of scale"). Keep these when adding to it:
- You arrive eighteen metres up and look down an open middle; the woods stand at the sides (`open` in the plan). Keep that view clear.
- Everything huge carries something small you know the size of: steps, doors and windows on the temple, full-grown pines on the cliffs' rim
  (`scarp`), a few `elder` trees standing alone.
- The distance comes in layers, each paler: far trees, cliffs (`cliffTop`), three rows of peaks (`data/worlds.js`), the old ship in the
  mountains' haze.
- The ground rolls. A row in `HILLS` (`data/zone-tython.js`) is a hill you walk over, drawn in the floor's own surface so paths run up it;
  `landY(x, z)` is its height. Keep hills off water, waystones and quest ground.
- A zone with `far: true` shows its tall things past the streamed chunks too (`world/zones/far.js`): give a new tall kind a row in `FAR`.

**From Star Wars**: the Tho Yor over its tower, the pyramid ships that brought the first Jedi; the seeing stone in its ring; the moons
Ashla and Bogan; a library of the first Jedi, as Kaleth's was on Tython; a beacon on the temple, which once told Jedi to stay away
and here calls them in; storms where the Force is out of balance; a ridge burnt black; greathorns as kin to the uxibeasts.

**Co-op**: the quests are the party's, the valley is each player's own (their grove, their herd, their storm, their stones and whoever answers them, from their profile).

Tests: `smoke:valley` (PARTS=door,grove,ridge,meadow,padawan · HEROES=…), `smoke:valley-places` (PARTS=names,library,seeing),
`smoke:coop-valley` (PARTS=meadow,library).

## Curiosities: things for people who know their Star Wars (`data/curios.js`, `world/curios.js`, `game/curios.js`)

One odd thing left lying at the edge of a map: it is there to be noticed, so nothing points at it. No marker, no hum, no place on
the map screen, no reward, and the codex lists only the ones already seen and never says how many there are. Keep it that way.

- **Adding one** is a row in `data/curios.js` (where, what it says, where it comes from) and a shape in `MAKE`
  (`world/curio-models.js`), front toward +z, with its own colliders. It stands on every mode's build of that layout, except a call for
  aid's own plan of it. Say in `from` whether it is canon or Legends, and check it against a source.
- **It must fit** the world it lies on and the year (`data/era.js`: eight years after Order 66, so nothing of the Rebellion or later).
  The words never name a film, and must read well to somebody who doesn't get it.
- **Its spot is a hint.** The build looks outward from it for level ground a lane clear of every wall, mission point, door and hazard, so
  a map can be changed without burying it. `npm run smoke:curios` fails if one found no room, can't be walked to or isn't offered;
  `SHOTS=dir` pictures each, near and far.

## Bounty hunts in the open zones (`game/bounty.js`, `data/bounties.js`)

A reason to cross the big maps: somebody is hiding in them. One hunt is about four to six minutes.

1. **The board** by the zone's gate offers three names out of the zone's four, the ones not yet brought in alive first. A
   hunt and a side quest share the one place: one at a time. The covert's bounty board flies you straight to it.
2. **The trail.** Three clues, 42 to 132 m apart, each in another district. The first is always a person, and it is the only
   one on the compass: after that you follow boot prints. Each clue gives one thing about them: a coat, a head, a build.
3. **The crowd.** Five people, one right answer. Everyone shares something with the target, so one clue is never enough.
   You can pick at any time. Right: they stand there caught cold for 2.4 s. Wrong: they bolt with a head start.
4. **The run.** A real foe, so a shot, a pull, a grapple or a leap all work on them. Sprinting alone just catches them. Caught
   on the way, they are alone. Let them get where they are going and there are three friends there. Out of sight, their
   tracks still lead to them.
5. **Alive or not.** Beaten, they kneel for 11 s. F binds them (the light); a blow ends it (the dark, half the pay). Left
   alone, they get up and fight on. A squadmate never shoots a kneeling one.
6. **The walk.** The prisoner walks at the left of whoever is nearest, in the picture, to a waystone 26 to 95 m off. Halfway, friends come to take them back.

![The board by the gate, following tracks, the crowd, the target bolting, on their knees, and walked in](level-design/bounty-hunts.jpg)

Nothing in it can be failed, and nothing is timed. A hunt is dealt from one number (`game/bounty-deal.js`), so co-op sends
only that number and both screens build the same one; the host runs the target (`game/bounty-quarry.js`), and each player is
paid on their own profile.

- **Add a target:** a row in `data/bounties.js` TARGETS. **Add a place:** a row in `data/bounty-spots.js`.
- Kept out on purpose: a timer, a way to lose the target for good, stealth.
- `npm run smoke:bounty` deals 320 hunts and checks each has one answer and can be walked, then plays three whole ones.
  `npm run smoke:coop-bounty` plays one with two players.

## Running somebody down (`game/runner.js`, `data/chases.js`)

Whoever runs from you is a real foe while it runs: the chase only moves its body along the route. So a swing, a bolt, a pull, a
grapple or a co-op partner's blow does to it what it does to anyone, and it can be caught at any time. The story chases (`pursuit` in
`data/missions.js`) and Jedha's courier (`game/zone-chase.js`) run on it; a bounty's target borrows its breath and has its own pace
(`data/bounties.js`).

![A hit trips the runner up, and caught, it turns and fights](level-design/chases.jpg)

- **You can't just outrun it.** Close behind it goes flat out, faster than a sprint, and springs clear when you are almost on it.
- **It tires.** Both cost it its wind. Stay close, or hit it, and it runs out of breath: a jog for nearly three seconds.
- **A hit trips it up**, a pull hauls it back, a shockwave staggers it. A squadmate's shots only sting it: the catch is yours.
- **Caught**: a blow lands at arm's length, it is knocked off its feet, it has lost enough on the run, you stay within reach, or you
  cut it off. It turns and fights; hurt enough, it breaks away with a real lead (about 15 m on somebody running).
- **What you did to it lasts** into the duel at the end of the chase, down to `floor` of its health.
- A leg's `pace` is how fast it runs at each distance. Leave the far end slower than a walk-on jog (6.4 m/s), so nobody is lost for good.

A scripted player who sprints, dashes and hits catches it two to four times in a story chase. `smoke:runner` plays each hero after one.

## Creatures as a third side (`game/wilds.js`, `data/wilds.js`, `data/beasts.js`, `src/beasts/`)

Somebody on the field who is on nobody's side. They are a tool as much as a threat: every one of them can be turned on the
enemy, dodged, or walked round.

| | What it does | How to use it | How to be rid of it |
|---|---|---|---|
| **Ridgeback hound**, a pack of 3 to 5 | Hears a fight and comes to it. Rings whoever is nearest, and leaps in one or two at a time | Keep the enemy between you and the pack | Parry a leap and it goes over. Drop half and the rest go home |
| **Greathorn**, alone | Grazes until it is hurt, crowded or startled, then charges whoever did it, through whatever is between | Stand behind a row of troops, hit it, step off the line | A wall behind you: it stuns itself. Or walk round it |
| **Longarm**, alone | Holds one patch of ground. Swipes, slams, and throws men | Bring them onto its ground and back off | Leave its ground and it lets you go |

- **Where:** by the map's layout (`WILDS`), so story, side missions, campaign waves and survival all have them; each open zone has its own by
  district (`WILD_ZONES`). In the sandbox and battle simulator they are on the list to call in. None in training, duels,
  the hubs, or a mission in `WILD_MISSIONS` that wants the map to itself.
- **When:** the big ones are there from the start, off by themselves near where the fighting will be. A pack comes after 20
  to 34 seconds of fighting, never while more than 14 of the enemy are up, two in a mission at most. A howl first, then over the
  edge (down off the wall, where there is one). Seven seconds after the fight they go home.
- **Never in the way:** no wave, objective, post or battle counts them or waits for them, and they clear off before a duel or a boss.
- **The enemy turns on them.** A bolt that meets one stops in it, whoever it was meant for, and it remembers who fired.
- **Each hero's own answer:** a Jedi holds PULL on one to calm it (a hound's whole pack with it): it lets the hero's side be and goes on
  with the others. The Mandalorian's fire sends them running. A trooper's squad shoots what is after them.

![A pack ringing the hero, a greathorn through a row of troops, a longarm on its ground, and a pack coming down a wall](level-design/creatures.jpg)

- **Add them to a map:** a row in `WILDS`. **Add a beast:** a row in `data/beasts.js`, a body in `tools/blender/beasts.py`, its poses in
  `beasts/pose.js`, its page in `data/codex-beasts.js`.
- Kept out on purpose: a map where you have to deal with one, and a beast that only ever hunts the hero.
- `npm run smoke:wilds` fights each of them as each hero and finds them on their maps; `npm run smoke:coop-wilds` does it with two players.

## A speeder chase (`src/speeder/`, `game/ride.js`, `data/speeder.js`)

`hardride` is a mission nobody walks a step of: three legs of one road, each a checkpoint, about two minutes in all.

![The canyon, the war skiff on the flats, the old mine](level-design/speeder-chase.jpg)

| Leg | What happens | Ways to answer it |
| --- | --- | --- |
| The narrows (`canyon`) | riders come in waves: some ahead shooting back, some alongside throwing themselves at you, some laying charges | shoot or cut them off, send their bolts back, ram them into the wall, hop, guard, leap onto one |
| The war skiff (`flats`) | it rides ahead rolling charges off its stern, then drops back beside you for a broadside, by turns | it has no health of its own: clear its crew three times over, any way you like, or slam its side to rock them all |
| The courier (`mine`, then `out`) | he keeps his distance and has a second wind | close on him (he slows when he is hit, and the boost gains on him), then leap onto his speeder, or shoot him off it |

**How it works.** The hero stays near the middle of the world and the road runs back under him at `ROAD.v`. A place on it is
`x` across (+ is his left) and `a` metres ahead of the middle; `at(x, a)` in `speeder/road.js` turns that into the world, bends
and all. The road is dealt in rows from one seed, so two players get the same rocks. The hero's speeder is a ride
(`player/ride.js`): it has his feet and nothing else, so his blade, guns, powers and gadgets work as they do on foot. The riders
are ordinary foes with a saddle (`e.saddle`), so everything that works on a foe works on them; whatever puts one on the ground
ends him.

**The keys.** A and D steer, W and S move up and back, SPACE hops, SHIFT with a direction throws the speeder sideways, SHIFT
alone is the boost, F beside a rider leaps onto his speeder. A swing of the saber pulls the Jedi in close by itself.

**Rules to keep.**
- The road is the first enemy and it is always fair: what is in the way is seen from 100 m off, and there is always a way past.
- No more than two riders attack at once (`RIDER.busy`), and each shows it first: a lamp, a swing out wide, a charge that blinks.
- Never an empty road for long, and never a full one: `calm` brings the next wave early, `busy` holds it back.
- Two answers at least to everything, for every hero.
- Nothing here has to be learnt from a menu: a hero's first ride says how to steer and how to ram, once.

**To add a leg:** an entry in `LEGS`, its `begin` and `update` in `game/ride.js`, a par time in `data/medals.js`, and, if it needs
a new stretch of country, a kind in `STRETCH` and its two sides in `speeder/scenery.js`.

**Where it is:** Side missions on the MISSIONS page, arcade contracts, and the sandbox's map THE LONG ROAD (whoever you send in
there rides). Not survival, not training, no set-up battles: there is nowhere to stand.

**Who comes along:** your Padawan, foundling or second, on a speeder of their own (`speeder/mates.js`, numbers in `MATE`). They keep a
place beside you, steer round rocks, and Tavi goes alongside a rider to use the blade. Hurt, they hang on behind you until they are up.
The rest of a squad stays behind in the mission, and rides too when the sandbox turns into the road around them. Alone only, as ever.

**Two players:** the host runs the road, the riders, the skiff and the courier; each screen drives, dodges, slams and leaps for its
own hero and tells the host (`NET_RIDE`). A partner's speeder is `net/partner-bike.js`. Ride beside a fallen partner to get them up.

`smoke:speeder` (`ONLY=mate` for whoever rides with you) drives, rams, leaps, presses every key from every saddle and plays the mission as each hero;
`smoke:coop-speeder` plays it as two.

## The salt flats of Orvane, and a speeder you ride freely (`data/zone-orvane.js`, `speeder/free.js`)

The first world that opens up once a hero's own story is over: an open zone of 960 m (the others are 240 to 384), reached from the ship
in every hub. Salt Hollow is the very town of the Mandalorian's story, set in the middle, and the freighter of his prologue lies to the
north-east (`world/zones/orvane-sets.js` runs the missions' own builders and carries them out). Pirates hold the country round it.

- **The layout:** everything is placed by `data/zone-orvane.js` and laid by `world/zones/orvane-plan.js`. Eight places, each a landmark you
  can see from the last one, joined by roads marked with posts. Keep a road clear for its width and 3 m more: `smoke:orvane` rides every one
  end to end. The swells of salt (`HILLS`) are for jumping. The middle distance is left empty on purpose: that is what makes it feel big.
- **The speeder:** a zone has one when it names where it waits (`speeder` in data/zones.js). It goes over the ground, where the chase's
  stays put while the road runs back under it; the seat, the bikes, the hero's body and the companions' are shared (`D`, `speeder/seat.js`,
  `speeder/mates.js`). Numbers and words are in `data/free-ride.js`. A and D turn the nose and the view together; the mouse still aims.
  F gets on, and off once it is slow; out in the open F calls it, unless there are foes about. It is beside you at a waystone and after a fall.
- **Fairness:** a crash costs health and speed but never the last of it, a post is brushed past, and the map's edge turns you round.
- **Trails** (`fx/trails.js`): `layTrail(who, …)` cuts the crust for as long as you are in the zone (`fx/tracks.js` is the footprints that
  fade), and `trailPoints(who)` gives back where they went, for a trail to be read or faked later.
- **Paths for foes:** past 500 m across, the walking grid (`enemies/nav.js`) covers a window round the hero and slides along with them.
- **Raiders** (`speeder/raiders.js`, numbers in `data/raiders.js`): foes on speeders over open ground. `gun` rides beside you and fires,
  `ram` winds up and comes straight through (a rock behind you is the end of him), `boss` leads. A district sends them with `ride` in its
  threat, from a hundred metres off; a quest with `'ride:gun'` among its foes. They stay out of the town, and give up after a while.
- **A trail to read** (`game/salt-trail.js`, a quest step of kind `trail`): the true line is cut deep, the `others` leave it on the way,
  lighter, and end in nothing. Only the start is marked, and the way back once you have lost it. Keep the lines off the mirror and clear of
  the tables: a trail through a rock reads as a mistake.
- **War skiffs** (`speeder/war-skiff.js`, `WARSKIFF` in `data/raiders.js`): a `skiff` in a `ride` band. It has no health: its crew are
  ordinary foes standing on its deck, and with the last of them off it goes down. Ride into its side to rock them. `noSkiffs` names the quest
  that grounds them all.
- **A trail to brush out** (`wipe`) **and one of your own** (`lay`): both in `game/salt-trail.js`, with `tow: 'brush' | 'sled'` for what goes
  behind the speeder (`speeder/tow.js`). `riders` on a `wipe` step come looking halfway along. `laidPath()` is the way you took.
- **The thin salt** (`game/salt-crust.js`, `world/zones/thin-salt.js`, `CRUST`): a `spring` step sends the fleet down that path, and each skiff
  goes through at its own pit. A pit is a real hole: the floor is laid again without it. The holes are there on every later visit.
- **A quest that waits for others:** `needs: { of, n, until }`. **A place changed for good:** `after: { quest, threat }` swaps who is out there.
- **Nothing loose stands on a quest's trail:** `orvane-plan.js` clears stones and masts from every `line` and off the thin salt.
- **A giver with something else to say to each hero:** `byHero` on a quest, with its own `ask` and `choice` (the stones at the covert).
- **Two players:** each has their own speeder, ridden or parked (`net/partner-bike.js`). The host flies the skiffs and keeps the holes in the salt; anybody can lay
  or brush out the trail.

`smoke:orvane` (`HEROES=`) rides it as each hero in about a minute each, `smoke:orvane-pirates` does the raiders, trails and quests, `smoke:orvane-crust` the war skiffs and the ending, `smoke:coop-orvane` as two. `tools/shots/zone-views.mjs` pictures any
spot in a zone, and `tools/shots/free-ride.mjs` what you see from the saddle.

## The red canyons of Kesh (`data/zone-kesh.js`, `world/zones/kesh-*.js`, `game/kesh.js`)

The second world after the stories: the Marshal's own garrison, clones who were never sent home, camped at dusk under a dead spire. An open
zone of 480 m, reached from the ship in every hub. Where Orvane is open to the horizon, Kesh is cut out of solid rock: you see a place all at once.

- **The rock:** `CUTS` in `data/zone-kesh.js` are the canyons as lines of `[x, z, half width]`, `BOWL` the camp. `rockIn(x, z)` says how far
  into the rock a spot is (under zero on the floor), and the walls, their collision, the map picture and the plan all read it. To add a
  canyon, add a line. `kesh-walls.js` draws the walls as terraces (`rockY` is their height) and lays rounds and boxes along the foot.
- **The camera** stays out of the walls by invisible boxes marked `lensWall` (`world/camblock.js`): the drawn rock is too fine to test.
- **The rise** (`HILLS`): the road from the landing climbs before the bowl, so the fires, the ledges and the spire appear together. Keep it clear.
- **A thousand fires** (`kesh-sets.js`): one draw for the flames, one for the glow, one for the tents on the ledges. A flame has few faces on
  purpose. `HEARTHS` are the ones on the floor, with men round them.
- **The men** (`game/kesh.js`): those at the fires are two crowds (`fx/crowd.js`, clips `sit` and `nod`), coarse far off and finer for the ten
  nearest. `MEN` are the ones you can talk to; the first thing each says depends on which hero walks up. `SIGHTS` are places worth finding,
  with a line `byHero`.
- **Who fights:** the men at the fires never do, and nothing is sent to the landing, the fires or the cliff houses. Clones who still obey
  (`TURNED`) patrol the canyons. Keep every `ROADS` line clear: `smoke:kesh` walks all of them.

- **Told it is over** (`game/kesh-turn.js`, `TURN` in `data/kesh-quests.js`): on Kesh a beaten clone kneels instead of falling, unless an officer
  is up within 26 m or the blow is a finisher. It is the game's own mercy (`game/alignment.js`), with his words on the prompt. Told, he walks home.
- **The quests** (`data/kesh-quests.js`): the cook's (`sway`, a step that ends when each man has been told or has fallen; how it went picks the thanks),
  the sleepless man's and the lookout's. Any two open ALL QUIET ON KESH. A giver with `clone` gets a clone's body, and `small` is what he says otherwise.
- **The night they walk out** (`game/kesh-night.js`, a `leave` step): the men rise, a column goes over the pass on `NIGHT.road`, gunships lift out, and
  the step's `bands` come one after another. Each screen plays its own from the moment the step begins. Afterwards: fires, helmets, and two who stayed.

The walls' collision is rounds along the foot, boxes behind, and small rounds in whatever notches those leave (`keshSolids`). `smoke:kesh`
walks a body into every one and fails if it gets 0.8 m into the rock.

`smoke:kesh-turn` (`HEROES=`) plays all four quests in about a minute. `smoke:kesh` (`HEROES=`) goes through it as each hero in about a minute and a half each, `smoke:coop-kesh` as two (slow, not on GitHub).
After a change to the rock, also run `MAPS=zoKesh npm run smoke:collision`.

## Khel Dar by night (`data/zone-kheldar.js`, `world/zones/kheldar-*.js`, `game/kheldar.js`, `game/kheldar-watch.js`)

The third world after the stories: a port city in the rain, 480 m across, with a Star Destroyer over its night market. Orvane is open and Kesh is
carved; Khel Dar is built. You are one face in a crowd, and that is the play: soldiers walk past you until you give them a reason not to.

- **The layout:** `ROADS`, `MARKET`, `LINE` and the rest in `data/zone-kheldar.js` are kept clear, and `kheldar-plan.js` cuts what is left into lots and
  builds on every one, each quarter in its own way (`STYLE`). To change a street, change its line: the buildings move out of the way.
- **The city is one draw** (`kheldar-sets.js`): every tower in the zone and hundreds past its edge are boxes whose windows, floors and wet edges are
  worked out in the shader. The street level (`kheldar-look.js`: shopfronts, awnings, doors) is streamed round the hero like any zone's.
- **The wet street** (`kheldar-signs.js`): the signs are drawn a second time, mirrored in the ground. It is a real mirror image, not a smear, so
  it slides as you walk. A new sign gets its reflection by being in the list.
- **The rain** is its own, and none falls under the ship. `reach` in `data/worlds-kheldar.js` is how far the sky, the ground and the camera go.
- **The people** (`game/kheldar.js`, `CROWD`): about two thousand, each a place on a lane. The hundred or so nearest are drawn, as crowds
  (`fx/crowd.js`). They step round you, stop to talk, and run from a fight.
- **The soldiers** (`game/kheldar-watch.js`, `BEATS`, `WATCH`): they walk the same streets with the patrol of the stealth missions
  (`enemies/patrol.js`). Running, a lit blade, being off the ground, a shot, or standing in a man's way fill the eye on the HUD. Full, and he shouts:
  his patrol, the others near and the district's own (`calm` in a zone's `threat`: nobody is sent until then) come for you, and give up once nobody has
  had sight of you for `cool` seconds. A foe who has not noticed you (`unaware`) is no fight anywhere: the blade stays on the belt, the music stays low.
- **In co-op** the host owns the soldiers and each player's own screen says what they are doing. One seen, all hunted.

### The con (`data/kheldar-quests.js`, `game/kheldar-con.js`)

Nobody beats the governor in a fight. Three things are moved from one pocket to another, any two open the ending, and her own side takes her away.

- **A step of a zone's own kind:** `STEPS[kind]` in `game/zone-quests.js` lets one zone add a quest step without touching the rest (`begin`, `step`,
  `guest`, `words`, `marks`, `end`). Khel Dar's are `tail`, `pocket`, `hunter` and `fall`. A `work` step with `quiet: true` can't be worked while you are hunted.
- **Following (`TAIL`):** he always slows down before he turns, so it is a rule and not a guess. Seen or lost, he goes back to his last stop, not to the start.
- **Pockets (`LIFT`, `PURSE`):** only from behind. After one, F does nothing for a moment, or a second press would be a power in the man's back.
- **Hunters (`HUNTERS`, `HUNTER`):** one at a time, in the Mandalorian foes' kits. They walk up and wait to be paid, and think again once at `think` of their
  health. In a quest, or now and then after soldiers have lost you.
- **The fall (`SHOW`):** everything in it is worked out from one clock, so it is the same on every screen. It stops while nobody is there to see it. `kheldarTurn`
  in `kheldar-sets.js` moves what belongs to the city: the ship, her light, the rain over the market, the low town's water.
- **Afterwards (`AFTER`):** fewer beats, small patrols, new things said. Each player's own profile says which Khel Dar they see.
- **In co-op** the host keeps all of it and a guest can do every part. Purses are the party's.

`smoke:kheldar-con` (`HEROES=`) plays all of it as each hero in about a minute and a half each, `smoke:coop-kheldar-con` as two (about seven minutes, not on
GitHub). `smoke:kheldar` (`HEROES=`) goes through it as each hero in about a minute each, `smoke:coop-kheldar` as two (about five minutes, not on GitHub). After
moving a street or a building, also run `MAPS=zoKheldar npm run smoke:collision`.


## The high forest of Thane (`data/zone-thane.js`, `world/zones/thane-*.js`, `game/thane.js`)

The fourth world after the stories, 480 m across, and the first with two floors: a road hung between the great cedars some twenty metres up, and the
ground, which belongs to the trappers. They see anybody who walks under the trees and nobody over their heads, so the play is choosing your floor.

- **The high road** is all in `data/zone-thane.js`: the great trees (`DECKS`), the rope bridges, the long ropes, the stairs and the hoists. `thane-kit.js`
  turns each into its planks, its solids and its gaps in the rail (`bridgeLay`, `ropeLay`, `stairLay`, `hoistLay`, `gapsOf`), and the drawing, the
  collision, the map and the tests all read those. Move a tree and its bridges follow. A stair's step must be solid for more than its own rise
  under it, or a climber passes beneath the next one.
- **A rope or a hoist** is a ride (`player/ride.js`) with a `line`, as the Mandalorian's cable is. Any hero hangs from one: the Jedi's pose is `onRope`
  in `player/animation.js`.
- **The forest** (`thane-sets.js`): every trunk in the zone is two draws and every crown a few, the bars of sun are one, and it goes on past the edge as two more.
  To the north it does not: that is where the machine has been.
- **Under the dark roots** the light goes down as you walk in (`gloom` in `game/thane.js`, by the mood in `world/atmosphere.js`), and it is day again up in the branches.
- **The trappers** are Khel Dar's watch with Thane's own numbers (`startWatch(on, cfg)`): `seen` is how fast being in plain sight gives you away, and `high`
  is how far over a man's head you are not there at all. Going up is how you lose them.
- **Everything you can use has a height** (`y` in `FOLK` and `SIGHTS`): what is on one floor is not offered on the other.

### The hunt (`data/thane-quests.js`, `game/thane-hunt.js`)

Three things hold Thane: the rounds under the village, the camp that takes the beasts and the machine that takes the trees. Any two done open the
ending, where the forest is made to look as if it is not worth the men. What you took away first is gone from what is left.

- **Snares from the bridges.** A round passes under a bridge at the places in `SNARE.at`. F drops a snare on the man below, and he hangs there. The others look for
  him along the ground, and never up. Take enough of them and one comes with a lamp who does look up: be still while it is on you.
- **The cages.** Work done with nobody after you. The beasts go for the men who shut them in and leave the heroes alone (`wrong` in `beasts/brain.js`).
  A beast a quest lets out is `called`, never `came`: `game/wilds.js` sends one that `came` home as soon as things are quiet.
- **The machine.** Nothing you carry stops it. The greathorn runs at you, you step aside, and what is behind you takes it (`CRASH.on` in `beasts/brain.js`). After every run, hit or miss, it
  goes back to where it began, because from beside the machine it would only ever run past it. It is `solo`: it has no quarrel with other beasts.
- **The ending** is a horn at three places, eyes round the camp, more with each one, the light going, and two people talking themselves into leaving. Afterwards the
  rounds that are left are the far ones (`AFTER.beats`).
- **In two-player** the host decides and says so (`th`, `thw`), and a guest's snare is asked for (`thf`).

## The Well of Tessaril (`data/zone-tessaril.js`, `world/zones/tessaril-*.js`, `game/tessaril.js`, `game/tessaril-lamp.js`)

The fifth world after the stories, 480 m across: a prison dug into a moon with no sun, a square pit going down in four steps to black water. The one
light there is stands on a tower in the middle and goes round the whole of it once in twenty-one seconds. The play is that light: you can see it
coming from the far side, so every crossing is a matter of when.

- **The ground has levels** (`LEVELS`, `EDGES`, `landY`), and it is a solid with `land` on it (`world/collision.js`): standing, falling, foes and the way-finding all ask the
  same height. A piece of the plan says which step it stands on with `gy`.
- **Ways up and down** are ramps, the fallen corner and chain lifts, all lists in the data (`RAMPS`, `LIFTS`). `tessaril-kit.js` lays them out, and the drawing, the solids, the map
  and the tests read that.
- **The lamp** (`LAMP`): `inLight(p)` asks for a clear line from the lantern to your chest. The picture is cut from the same solids: `lightWell()` draws every shadow
  once into a map of the ground, and the light sheet multiplies what is under it, so what looks dark is where you are not seen. `smoke:tessaril` compares the two at 1,500 places.
  Anything new taller than a hero hides him and throws a shadow by itself. Nothing may be put down after the world has started, or its shadow is missing.
- **Being lit** is Khel Dar's watch with one more eye (`glare` in `startWatch`). Once they know about you the lamp stops going round and goes to where you were last seen. The covered walks,
  the blinds and the foot of every step lose it. By the visitors' dock (`allowed`) it does not matter.
- **The prisoners** walk one long loop (`MARCH`). Nothing solid may stand in it.
- **A kind of piece needs a name no other world uses**: `KINDS` and `LOOKS` of every zone are merged by name, so a second `crane` would replace Orvane's.
- **In two-player** the host's lamp is the lamp. Its angle and where it is looking go out with the watch's news (`b`, `l`), and a guest's turns on between.

### The count (`data/tessaril-quests.js`, `game/tessaril-count.js`)

A horn goes, every cell lamp goes out, and each lights again when somebody inside presses a plate. They count lamps, so a bowl under a leak will do as well as a
man. Three jobs, any two open the ending, and nothing about it is told by a number that has to go up.

- **The horn is always there** (`COUNTS.idle`), quest or no quest. `WELL.count` is the seconds since it went, and the lamps and their glow work out the rest in the shader
  (`answer` in `tessaril-sets.js`). `answersAt(x, z)` is the same sum in the game: the two have to stay alike. The round starts by the kitchen (`COUNT.from`), so a cell
  there has to have its bowl full before the horn, and cell forty is nearly the last.
- **The bowls**: `cellLay` is the doors that open (`CELLS`). They draw their own lamp, because theirs can fail. Whoever is let out walks where the hero who did it has walked, worked out
  on each screen by itself. The lamp takes people in grey for the yard, so leading them is not a second sneaking game.
- **The crank**: the lamp follows your view (`handLamp`). The people below are on three sides at once (`RUNS`), so there is no safe place to leave it. `CRANK` has how long it may
  hang in one place and how long it may touch them.
- **The orders**: `BOARDS` says which rounds each board ends. Those guards get up and go, and are not replaced.
- **The night** is one clock (`NIGHT`): everything on it is a sum of the time, so two screens agree without being told where anybody is. A late last bowl is written down as late, and nothing is lost.
  The roads out are looked up one at a time while you are still at the bars.
- **Afterwards** (`AFTER`): empty cells with the lamps still lit, doors ajar, a full bowl on each plate, and a third of the guards.
- **A crowd is posed on a floor of its own** (`flat` in `fx/crowd.js`). Without it the feet reach for whatever stands in the middle of the world's map.

## The storm sea of Vell (`data/zone-vell.js`, `data/sea-ride.js`, `world/zones/vell-*.js`, `game/vell.js`, `game/vell-tide.js`)

The sixth world after the stories, 960 m across, and nearly all of it is water that moves. You cross it in a boat of your own, seven places stand in it, and a prison ship
lies at anchor in the middle. The play is the sea: hills of it going south all the time, and every two and three quarter minutes one that is taller than the ship.

- **One sea, worked out twice.** `seaY(x, z)` in the data and `SEA_GLSL` in `vell-sea.js` are the same sum (four `SWELLS`, the great wave, and the lee), so what lifts a boat is what you see.
  Change one and change the other. `CLOCK.t` is the only thing that moves it, and in a party the host's clock is everybody's (it goes out with the watch's news, `b`).
- **The lee** (`leeMaps`): still water behind anything that stands in the sea, worked out once from the land. Every mooring is in one. `SHELTER` is how much of the great wave it keeps off.
- **The great wave** (`TOLL`) is called the Tollman. The horn goes nine seconds after he sets out, the village bell a little later, and the village walks up off its quay. In a boat you
  meet him with your nose, run before him faster than 15 m/s, or sit in a lee; anything else and he rolls you (`SEA_RIDE.roll`). It hurts and never kills.
- **The boat is the speeder** (`speeder/free.js`) with another set of numbers and words (`SEA_RIDE`, `SEA_SAY`). `speeder/water.js` is the one place that asks whether it is on water: whatever
  rides by the speeder's rules (raiders, the war skiff, the squad, a partner) gets its height and the shore from there. Slopes hold it back and help it along (`hill`).
- **You only get off at a mooring** (`MOORINGS`), and only get on at one, with one exception: over the side of anything, and Skip, the droid in the bow, has the boat under you before you
  have gone under (`catchHero`). So a jump off the prison ship is a way out for every hero. Anybody of the Empire's who goes over the side is gone. They do not step off by themselves.
- **The Empire's boats** are Orvane's raiders and war skiff on water (`SEA_RAIDER`, `SEA_SKIFF`), sent by the open-water districts (`VELL_LIFE.threat` with `ride`). None put out while the great wave is on its way.
- **Water is not ground to foes**: the land solid says where it is (`water`), and `enemies/nav.js` closes those cells. The way-finding is only laid 210 m round a hero here, so a test that asks for a route
  has to stand there, with somebody about.
- **Wakes** (`fx/wake.js`) lie on the swells and are one mesh for everybody's.

### Taking the Gallows (`data/vell-quests.js`, `game/vell-ship.js`)

Nobody can be let out of a prison with sea all round it, so the prison itself leaves. Three jobs, any two open the ending, and whichever is left undone changes the voyage: chains still on her
have to part, without the lamps nobody has marked the gap, and with the glass still true three cutters come after her.

- **The chains** (`SLIP`): `pullAt(t)` is how hard they pull, and it is also how they hang in `vell-sets.js`. A pin moves only in the slack; ring it twice in the tight and the guards come.
- **The lamp buoys** (`BUOYS`): sail close to one and it is on your rope. `V.drag` is what it costs the boat.
- **The glass** (`HUSH`): held long enough, `callToll(z)` sets the great wave out from where he is wanted, and `HORN.held` keeps the horn, the bell and the village quiet.
- **Where the ship is** (`HARBOUR.at`: `anchor`, `sea`, `home`) is asked by everything: `dryY`, the lee, the map, her ladders and moorings, her walls. `berthShip(at)` is the one way to change it. All of
  her is one group (`vell-ship`) baked by itself: her pieces in the plan have `own: true` and her solids `ship: true`. Places on her are written as she lies at anchor; `homeward` turns them round for the Crown.
- **The voyage** (`VOYAGE`) can be slow or clumsy and cannot be lost. Touch something and she is brought off it by herself, whichever way is clear. In the last straight Tull has a hand on the wheel as well.
  To try a change to the steering without a browser, run `helm` in node with random hands: it needs nothing but the data.
- **The lens** (`shared.seatView`) is over her stern while you steer, and three pictures of its own once the great wave is behind her. The sea in the gap is let in while she is at sea (`leeMaps`).
- **In a party** the host has the ship and whoever took the wheel steers her; everybody else rides. Where she lies is the host's, so a guest who has already done it finds her as the host has her.

## The shipyard of Vorran (`data/zone-vorran.js`, `world/zones/vorran-*.js`, `game/vorran.js`)

The seventh world after the stories, 480 m of flat steel with the front half of a cruiser hung over the middle of it, her open end over the road where you land. The ground is one floor;
she is five more (`DECKS`, 27 to 57 m up, the house on top of that). The play is the yard itself: it never stops moving, and what moves carries you.

- **A lift is a floor that moves.** Three cranes and a winch (`LIFTS`) are always going round. Where each is hangs on the clock alone (`liftAt(c, t)`), so both screens of a party have it in the same
  place; the host's clock is everybody's, sent with the watch's news as Vell's is. `stepVorran` moves the load and its solid, and `lifts()` in the game file moves whoever is standing on it by as much.
  No button: step on, step off, jump whenever. Cages (`CAGES`) are for anybody in a hurry, the staging up her west side for anybody who would rather walk.
- **What stands on a deck** is a plan's piece with `gy` (how high) and `deck: true`: its solids start at its own foot instead of at the ground (`footed` in `world/zone-stream.js`), so you can walk under it.
- **The wardens** (`POSTS`) keep to their own deck, inside a rectangle of it. It is too loud to hear anything: a post knows of you when one of them sees you or is hit, and the next deck never does.
  Only the posts nearest a hero are out. Foes have no way-finding up there (`enemies/nav.js` maps the ground), so they are held on their deck by `onDeck`; keep the floor of a deck open.
- **Up high there is an edge.** A foe with `high` lies where it falls on whatever deck is under it (`enemies/footing.js`), and pushed, thrown or cut off the edge it goes all the way down and is dead.
- **Nobody on the ground is sent after a hero over `high`** (`VORRAN_LIFE.high`, m), whatever the district under them says.
- **A squad left behind** comes up behind the hero a moment after they have been standing on a deck (`strays`).
- **`horizon`** in a world's data (m) sets the sky out past what its own sets put on the skyline; without it the dome hides the dead ships in the sea.
- **From her decks the whole yard shows**, so every kind of thing in its rows has a far shape (`FAR` in `world/zones/far.js`).

### Her own weight (`data/vorran-quests.js`, `game/vorran-launch.js`)

Nobody can blow her up without four hundred people paying for it, so she has to break by herself, in front of an admiral. Three jobs, any two open the ending, and whichever is left undone changes it:
with her seams whole there are three cuts to make on her back instead of one, without the accidents wardens come up after you, and good steel gets hot where salted steel does not.

- **A cut** (`CUTTING`): F strikes the torch and F lifts it. Left on, it goes white, she screams, and that deck comes (`deckHears`). Whoever struck it has to stay by it.
- **A load** (`DROP`): the pin comes out only on the way up and over `low` m. The plate falls (and is worth staying out from under), its crane goes on round bare (`c.bare`), and you ride the hook up.
- **A ladle** (`LADLES`): `lidAt(i, t)` is on the yard's clock, so both screens see the same lid.
- **Where the front of her is** (`HER.at`: `whole`, `going`, `gone`) is asked by everything: solids, wardens, cages, sights, what people say, the map. `berthBow(at)` is the one way to change it.
  Everything of hers is built in one piece and parted at `CUT` (`parted` in `vorran-sets.js`), so a change to her hull needs nothing done for the break. Solids north of it have `ship: 'bow'`, pieces in the
  plan `own: 'bow'`; what is only there afterwards (the tin houses on her decks) is `own: 'home'`.
- **Her way down** is `BOWS`, a line of keys that `bowPose(t)` runs smoothly through. Every screen plays it for itself from the moment it is told. `BEATS` is what happens at which second.
- **Whoever is on the wrong side** when she goes jumps back over the line, or out from under her (`wayOut`), and everybody then stands and watches (`shared.seatView`). A ride that is `safe` cannot be hurt,
  and `body.wide-shot` takes the screen down to what is said.

## Jakku, the graveyard of ships (`data/zone-jakku.js`, `world/zones/jakku-*.js`, `game/jakku.js`)

The eighth world after the stories, 720 m of sand with the ships of the last war in it, and the only one whose places are inside things. The Steadfast, a Republic cruiser, stands on her nose
in the middle of it: her bulkheads are floors, her hangar is a well with the gunships still hanging in it, and every table in her sticks out of a wall.

- **Inside her** is `FLOORS`, `FLIGHTS` (planks, one storey each, never one over another), `WELL` (the hangar, cut through five floors), `INNER` (walls with doors) and `OPEN` (where she has no side).
  `jakku-kit.js` makes the solids out of these and `jakku-sets.js` draws the same lists, so what you walk on and what you see can't differ. She leans: `midX(y)` is her middle at that height.
- **The sand is two maps of heights** (`sandGrids`), and `SHIFT.k` says how far it is from the first to the second. Walking, drawing, the map on M and the townsfolk all read `sandAt`. `FLATS` keep still;
  `HEAPS` are what buries a door, in one lie or in both. A way in is open in one of them or in neither, and the red courier's only in the second. After changing either, run `GEO=1 npm run smoke:jakku`, which tries every door in both.
- **The breath of R'iia** (`BREATH`, `breathAt(t)`) hangs on the clock alone, so a party has one storm. A horn, a wall of sand you can see for half a minute, then half a minute of it. Out in it, it hurts,
  and never takes you under `BREATH.floor` of your health; inside a wreck (`within`) it does nothing, and behind a wall to the west of you (`BREATH.lee`) a third of it. The sand moves while you can't see it.
- **A rope** (`ROPES`) hangs at the top until somebody lets it down, and then it stays down, in the save.
- **The crews** (`POSTS`) keep to one floor each, as Vorran's wardens do: both use `game/posts.js`. A squad left behind comes up behind you (`game/strays.js`, both again).
- **Light inside** is a lamp that goes with the hero (`holdPoolLight`), faded in by `K.dark`. The shafts of sun are drawn, not lit, and go out in the storm.

### One more time (`data/jakku-quests.js`, `game/jakku-torch.js`, `game/jakku-sled.js`)

Three jobs, any two of which open the ending, and the third changes it. The host decides, the guests hear it (`HEAR`), and `yj` tells them where everything is.

- **The bombs** (`BOMBS`, `FUSE`): off the wall, twenty seconds, out of the hole on that floor. Too late and there is another behind it. Left on her walls, the ending has two engines to light by hand and people on the planks.
- **The sled** (`SLED`) goes when the storm does. Raising the sail sets the clock to just before a storm, and `holdStorm` keeps it from passing you. The lane's poles, ramps and deflecting sides are one list; keep `jakku-plan.js`
  clear of it. Not done, all four engines have to be lit and the fire is thin.
- **The eyes** (`EYES`, `eyesAt`) hang on the zone's clock. Only your own feet count, and only while they are lit. Not done, nobody comes out to clear the road, and you blow the storm horn.
- **The burn** is `burning(dt)` and `view()`: four shots while the hero stands where they are, on a `safe` ride. `glare()` darkens the sun, sky and fog behind it (`MOOD` in `jakku.js`), which is what lets the fire read as blue.
- **Afterwards** `life.after` has the words, `open` on a post shuts the crews out, and `HOMES` is where the town lives inside her.

`npm run smoke:jakku-light` plays all of it (`ONLY=sail`, `ONLY=no-bombs`), and `npm run smoke:coop-jakku-light` with two.

## The war, and who is counting it (`data/marrow.js`, `game/war.js`, `game/marrow.js`, `ui/war-file.js`)

Eight open worlds can be taken from the Empire (Orvane, Kesh, Khel Dar, Thane, Tessaril, Vell, Vorran, Jakku), each with an ending the Empire is glad to believe. Auditor Marrow is not. Nothing here
is counted for the player, there is no bar to fill, and nothing she does touches a hero's powers, weapons or health.

- **One war for every hero in a save.** `warRecord()` in `game/profile.js` holds each world's `quests` and `deeds`, and every hero's `zoneMemo(...)` for those worlds points at the same two objects. Stones and places
  found stay each hero's own, and so do the `moment` quests, which are a choice for the hero who is asked. A save from before this is gathered the first time it is read.
- **How you win.** `warBlow` puts each man a hero beats on such a world in one column: near, far, power (the Force, a blast), above, quiet (dead within `WAR_TUNE.hush` of the first blow, before he had seen anybody), and `away` for a
  patrol nobody stopped for. `game/war-watch.js` is where the fights call it from; it imports nothing. Freeing a world writes a page (`file`) with the column that weighs most, never the same as the last one, and starts again.
- **One change** is then in force on every world that is held and not begun (`orders`). A world you have started on keeps what it had. `DOES` in `game/war.js` is what each does to a patrol, and `HABITS` in the data what the map says it does:
  **keep the two true to each other**, and give each one a way it shuts and a way it opens. Patrols (`zone-fights.js`), rounds (`kheldar-watch.js`), crews indoors (`posts.js`) and riders (`underRiders`) ask `ordersFor()`; what a job sends does not.
- **You are told before you land**: on the galaxy map, at the helm, on the hub's list of open zones, and by a banner a few seconds after landing.
- **Her visit** plays as a hero goes home alone by the gate's waystone, once a world: `leaving(go)` in `game/marrow.js`. It is a film scene with its own people (`playScene(..., { actors, bare })`, and `eyes` on each says where they look),
  a few steps in front of where you land. `STAGE` moves it, if a world's landing is ever built over. In a party it waits for another time.
- **THE WAY IT WAS** (`playAgain`) gives one hero a free world's story over again on a record of their own. The war keeps it free, she writes nothing, and its ending puts the hero back in the world as it is.
- **Co-op**: the war being played is the host's. The host's snapshot carries `zoneWord` (what is done there, and her change), and a guest's `zoneMemo` reads that until they leave (`visitZone`). What the two of them do is also written into the guest's own war.

To add a world: a row in `WAR` with its ending quest, somebody who lives there and what is said. `npm run smoke:war` (`HEROES=`, `ONLY=save,count,change,visit,map`) and `npm run smoke:coop-war`.

## The last page (`data/remainder.js`, `game/remainder.js`, `world/zones/remainder-*.js`)

The end of the war: Auditor Marrow's own ship, the Remainder, out in deep space on the galaxy map once `NEED` (four) worlds are free. It is built as an open zone with one quest in it that is a `mission`
(`game/zone-quests.js`): nobody asks for it, it begins as you land, and it can be played again. She is never fought.

- **Whoever you set free is there** (`GIFTS`), two worlds to each of four doors: the dock, the shutter, the hall, the guard. What each of them has done is a real change to how that door is played, and **every door can be done
  with nobody**. The map's card says who is waiting where, before you go. To change a gift, change its line on the card with it.
- **The hall of files** is eight stacks on rails, a world each. `gapOf(i)` is the only truth about where a way through is: what you walk on (`carriageSolids`), what is drawn, the droids who push and the marker all ask it. The clock (`CLOCK`)
  goes with the watch's, so both screens of a party agree. Nothing here can crush you: a gap takes whoever is in it along, a stack carries whoever is on top, and none closes past `OUT.prop` with somebody inside.
- **Two ways out.** Burn the file, and the fire comes up behind the *last* of you (never nearer than `OUT.near`), putting the stacks over one by one. Carry it, and the stacks shut from her room toward the dock; one is held open for you
  if anybody came, and a wheel winds a shut one open, so being slow costs time and never the mission.
- **It ends** (`warEnds`). No more changes, no more visits; what you freed stays free. The choice is kept in the war (`end: { how, by }`), and playing it again can change it.
- **Co-op**: the host's war says who is there, the host is asked at the desk, and `lpg`, `lpgw` and `lpgf` carry the rest. A guest keeps the ending if four worlds are free in their own save.

`npm run smoke:remainder` (`HEROES=`; each hero has other people to help and another way out) and `npm run smoke:coop-remainder` (`HOW=burn|carry`).

## Protect missions (holds with people to get out: game/lanes.js)

A hold with evacuees (the refuge's younglings, the archivists, the pens' children, the barge's prisoners) is only fair
if the player can stand in the zone and still protect the line. Every hold now follows these rules, checked by
`npm run smoke:holds`:

- **Lanes away from the walk.** Each hold's waves come in by two or three approach lanes (`lanes` or `from` in
  data/missions.js), spread at least ~45° apart round the zone. No lane mouth is within 13 m of any point of the
  evacuees' path, from the shelter door to the hatch; if a mission's arcs have none that far, the whole ring is
  searched instead, so bad data can't put a wave on top of the line. No mission spawn of any kind (a trickle, an
  ambush, a twist's group) lands within 11 m of anyone being protected or 8 m of a hero.
- **The zone stands between the lanes and the line.** Lay the path so it runs through or beside the zone and put the
  lanes on the far side of the zone from it. Then the troops have to come through the player to reach the line.
- **Out of sight.** Lanes behind tall cover (as seen from the zone) are preferred, so troops step out from behind a
  stack or a wall instead of popping in in the open.
- **Telegraphed.** A wave's lane lights up red for 3.2 s before it steps out: a ring at the mouth, chevrons running
  to the zone and a red arrow at the screen edge when the lane is behind the camera. Between waves the lanes stay
  faintly marked, so the routes are learnable.
- **The zone covers the line.** A hero within 3.2 m of someone in the line counts as holding the zone (half speed if a
  foe stands in the zone), so leaving the circle to guard them never costs the hold.
- **They hurry.** The hold's `time` sets the line's pace (the way it has to go, over the time), and `speed` is only the
  most anyone can do to catch up. Aim for about 2 m/s on a long walk and 1.5 m/s on a short one to a ramp: slower than
  that and the player is waiting on them. A shorter `time` wants a shorter `every`, or the troops barely show.

The audit as it stands (2026-11-02, `npm run smoke:holds`): nearest lane mouth to the walk / nearest arrival to the line.

| Hold | Lanes (out of sight) | Lane → walk | Arrival → line |
|---|---|---|---|
| The Last Evacuation, hold the ramp | 3 (0) | 22.5 m | 31.7 m |
| The Last Ship, hold the ramp | 2 (2) | 22.4 m | 33.2 m |
| The Burning Archive, get the archivists out | 2 (2) | 15.3 m | 25.6 m (was under 1 m) |
| The Ember Academy, get the children out | 2 (2) | 21.8 m | 43.2 m |
| The Gallows, get them aboard | 2 (2) | 23.9 m | 34.5 m |
| The Lothal Breakout, hold the gate | 3 (3) | 24.6 m | 36.4 m |
| The Pens on Tessaril, hold the gate | 2 (1) | 18.6 m | 18.5 m |
| Vael's Chains, get the children out | 3 (3) | 22.9 m | 22.3 m (was under 2 m) |

## A chapter that opens aboard the hero's ship

Give the chapter a `ship` in `src/data/cutscene-stage.js`: the ship passes the lens, the lens chases it down onto the field, and
it pulls away over the hero (`src/game/ship-shots.js`). The way in must miss the map's cliffs and towers:
`node tools/shots/ship-path.mjs <hero> <chapter,...>` lists the ones that do. A field ringed by cliffs takes `chase: false`.
