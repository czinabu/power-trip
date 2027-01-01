# Development guide

How the code fits together, and where to make the most common kinds of change. The project layout and the commands to
run, build and test are in the [README](../README.md); house rules for contributors are in [CLAUDE.md](../CLAUDE.md).

## How the code fits together

**One page, many modules.** `index.html` holds the HUD and menu markup; `src/main.js` imports every module in load
order and runs the main loop. `npm run build` inlines everything into one self-contained `dist/index.html`.

**Shared state.** Objects like `G`, `player`, `CFG` and the entity arrays are exported and mutated in place from any
file. A few values get *reassigned* during play (`boss`, `saberProj`, `levelPhase`, `phaseT`, `arenaGroup`,
`arenaHalf`, the audio context, …). ES module imports are read-only, so those live on the `shared` object in
`src/state.js` and are used as `shared.boss`, `shared.levelPhase`, and so on. A new variable that other files need to
reassign belongs there too. (It's called `shared` because `state` is already a local name in the music code.)

**Screens and level phases.** Never assign `G.mode` or `shared.levelPhase` directly: use `setScreen` / `setPhase` from
`src/game/run-state.js`, adding a new state or move to its tables first. See [state-machines.md](state-machines.md).

**Load order.** Module top-level code runs once at startup in the order `src/main.js` imports it. Keep new top-level
code to declarations where possible and do setup in functions. The menu is the exception to watch: it draws itself as
`src/ui/menus.js` loads, before most of the game is in, and what it asks for depends on the save. Whatever that first
draw reads belongs in a file that never imports its way back to the menu (`src/game/saved-runs.js`, not `saves.js`).
`npm run smoke:start` starts the game on every kind of save, from its source files and built.
`npm run smoke:portrait` checks your own hero on the loading screen (`src/ui/portrait.js`).

**Data first.** Tuning and content live in `src/data/` (heroes, forms, enemies, levels, missions, campaigns, cutscene
words, upgrades, looks, co-op tuning…). Balance changes usually only touch that folder; run `npm run balance:check`
after big ones.

**Live tweaking.** `window.GAME` in the browser console exposes the config tables and most game functions.

## Where to make common changes

**An ability.** Its function goes under the hero's kit (`src/player/jedi/`, `mando/` or `trooper/`), with a HUD slot
(`#ab-*` in `index.html`), a keybind (`src/engine/input.js`, and the pad layout in `src/data/controls-pad.js`), a
Controls row (`src/ui/controls.js`), an unlock entry (`src/data/store.js`) and a cooldown row (`src/ui/hud.js`). Ability
code reads its tuning through `abil(id)`, so a mastery rank is a multiplier or bonus on a field of its config entry
(`src/data/mastery.js`). Check it works in every mode: story, missions, arcade, survival, sandbox, training and co-op.

**A hero's look.** The CUSTOMIZE screen (`src/ui/customizer.js`) offers the rows and options in
`src/data/customize.js`; each option is a partial look. `LOOK_TABS` there says which tab a row is on (a row on none lands on the last). Everything a look can change lives in
`src/player/model/appearance.js` as plain data. New outfit pieces are a function under a slot in `jedi.js` /
`mando.js`: `k.add()` hangs a rigid piece on one joint, `k.skin()` lays one continuous skinned surface over a run of
joints (`skin.js`), and `k.cloth()` hangs simulated cloth from a joint (`cloth.js`). New weapons are an entry in
`weapons.js` (its `grip` decides how it's held). Preview them in `/tools/model-lab.html` under `npm run dev`
(`?look=hooded` for a sample alternate look, `?style=shard|forged` for the other render styles).

**Sounds.** Every sound effect is synthesized. One-shots are recipes in the `S` bank in `src/audio/sfx.js`; continuous
sounds (saber hums, jetpack, flamethrower) live in `src/audio/director.js`. One that's turned down to 0 is unplugged and costs
nothing, so make it once and steer it (`loop` in `src/audio/engine.js`). Each gun's shot is an entry in
`src/data/gun-voices.js`. Anything that says "this is about to hit you" goes in `src/audio/warnings.js`: warnings have
their own bus, the score and the rest of the fight step back under them (`focus`), and one meant for somebody else plays
quietly (`onMe` in `src/enemies/damage.js`). A new `sound` in `src/data/worlds.js` needs a room (`ROOMS` in
`src/audio/engine.js`). Audition them all in `/tools/sound-lab.html`.

**What a place sounds like.** Every map has a line in `src/data/soundscapes.js`: the air in it (wind, rain, a warship's
drive) and what happens in the distance now and then (a bird, a hull groaning). A fire, a generator or a flag has a sound
of its own: the arena builder calls `spot('fire', x, y, z)` (`src/world/spots.js`) next to the prop, and the nearest few
are heard from where they stand (`src/audio/places.js`). When you add a prop that should make a noise, add its `spot`.
The long textures (rain, leaves, fire) are written into buffers by `src/audio/textures.js`; nothing is recorded.
`npm run sounds:check` checks that every map has a soundscape and that every name used is real.

**What hits what.** A bolt, a fist, a boot or a blade sounds like the thing it met. `src/data/matter.js` lists the stuffs
(stone, metal, sand, a trooper's armor, a droid's shell) and says which one each paint, floor and enemy body is;
`src/world/matter.js` works out what a wall or a spot of ground is from its color, so an arena builder has nothing to
add. `src/audio/takes.js` writes each blow on each stuff into a short buffer, a few takes of each, and `hit(blow, stuff,
{ pos })` in `src/audio/hits.js` plays one. A new paint, floor kind or enemy model needs its line in `matter.js`
(`sounds:check` fails without it). If a collider matches no mesh, set `c.matter` on it.

**Who sounds like what.** Enemies, bosses and the squad have voices, and none of them says a word. `src/data/voices.js`
has a voice for each body (a trooper's helmet radio, a droid's tin throat) and for each named boss, and the lines they
share as shapes: how many syllables, how long, where the pitch goes. `src/audio/throat.js` writes one saying the other,
and `src/audio/voices.js` listens to the fight and picks the moment. It reads what each foe is doing, so a co-op guest
hears the same and the AI needs no calls. A new enemy model needs a voice there (`sounds:check` fails without one). A
new boss can have its own roar by adding its name; without one it borrows its body's.

**What goes past.** Everything that flies, hovers or drives by has an engine. Whoever draws one calls
`engine(mesh, 'tie')` (`src/audio/sky.js`) once, and it is heard for as long as it is in the scene and showing: from
where it is, its pitch bending as it comes and goes, with the air torn behind one that passes close. The loudest four are
heard at once. `src/data/engines.js` says what each kind sounds like and how far it carries, and a new flyer needs its
line there (`sounds:check` fails without one). A walker's steps are in `src/audio/stride.js`.

**What a mission is about.** A cable parting, a press winding up, a charge ticking on a door: `event(name, pos)` in
`src/audio/events.js` plays one from where it happens, and `going(name, pos, u)`, called every frame, one that lasts. Use
`eventAll` and `goingAll` in code only the host runs, so a co-op partner hears it too. Something about to hurt you is a
warning instead (`src/audio/warnings.js`). A floor hazard is heard by its `snd` (`src/world/hazards.js`). `hush(secs)` in
`src/audio/engine.js` takes everything but your blade and the warnings away for a breath before a big blow; the blast or
the roar brings it back. `sounds:check` fails on a name that isn't written.

**How it reaches you.** A sound given a `pos` comes from there, and nothing else is needed. `place` in
`src/audio/engine.js` makes it quieter, duller, wetter and later the further off it is. `src/audio/space.js` muffles one
behind a wall, and sets the echo from where your hero stands: a corridor snaps back, a hall rings, open ground hardly
answers. It works from the arena's solids, so an arena builder has nothing to add. `reach` is how well a sound carries
and `far` where it stops (70 m unless it says so). A warning skips all of it: one from behind a wall still has to be
heard. `GAME.hearing()` says what the room is taken for.

**Music.** It is scored like a film: strings, horns, woodwinds and choir carry it, and a drum is only punctuation. Three
files. `src/data/score.js` has the tunes: a palette per kind of place (`PLACES` maps every level layout to one), each hero's
and villain's theme, `TUNES` for a kind of moment (a chase, survival), and the order phrases run in (`FORMS`). Each has three tunes (`a`, `b`, `c`), and `by: 1` in a
form hands a phrase to the mood's `also` voices. A section goes on from where it last stopped, so no two fights open alike. An
objective in trouble plays the alarm for 20 seconds (`ALARM`), then the place's own tune again. A palette with `home` plays the theme
of whoever lives there, so only homes may have one.
`src/data/moods.js` has the feeling each place, map, moment and scene should give, and who plays it. `src/audio/arranger.js`
turns the two into an orchestra, and `src/audio/music.js` decides which one plays and follows the fight. A new map needs a
line in `PLACES`; give it one in `MAP_MOODS` too if it should feel different from the place it borrows from. A mission
objective asks for a tune by returning `cue` from its `music()` (`CUES`); in co-op the host's cue is sent along. A cutscene
follows how its lines feel (`src/data/feelings.js`), starting from `CHAPTER_MOOD`. The recorded notes are
`src/audio/orchestra.js` and `orchestra.mp3`, made by `tools/orchestra/build.py`; `?orchestra=0` falls back to synths.
`npm run score:check` checks the notes and that everything has a feeling, `npm run score:hours` plays whole sittings in a second and
fails when one tune has too much of them, `npm run smoke:score` which music each part of the
game picks, and `/tools/sound-lab.html` plays all of it (restart the dev server after an edit, or the audio modules load
twice). Keep every tune original.

**Progression.** Prices and unlocks are in `src/data/store.js`, `mastery.js` and `skills.js`, with each hero's
upgrade tree and ranks in the `src/data/` files named for them (`force-level.js`, `trooper-progression.js`,
`profile.js`…). Check prices against what a campaign pays out in `/tools/progression-lab.html`.

**Whose power it is.** Most Force powers are anyone's. Four pairs belong to a side (`src/data/force-sides.js`): Barrier or
Dread on V, Mend or Drain on X, Judgement or Lightning on R, three held or one choked on C. Each half has the same key, level
and mastery as the other. The Sith's are in `src/player/jedi/sith.js` (Choke: `grasp.js`, fear: `src/enemies/fear.js`) and for
now only in the sandbox, under SIDE. Tests: `smoke:sith-powers`, `smoke:coop-sith`. Do not confuse Dread, the power, with
`dread()` in `src/game/aura.js`, soldiers backing off a hero who just cut down three.

**How strong the Force is.** Force powers climb with the Force Level (`src/data/force-level.js`, THE CLIMB): at the start a
Push only staggers, at 4 it can put one man down, from 5 it throws a squad and a man can be lifted. Force users have a level
of their own by rank (`src/data/foe-force.js`); a Push, Pull or Repulse moves them by the gap between you, and at yours or
above they brace. Everyone else is level 0. The top has a
ceiling (`src/data/force-foes.js`, `footing` and `judge.heavy`): a squad can't be kept on the floor, and no cast ends a brute. The story brings
a Jedi to 7; The Rise, in Spearhead's last stand (`src/game/twists/getup.js`), takes them to 10 at once and for good, and ten is
the top. `npm run smoke:force-climb` prints who falls at every level and holds it to that.

**How fast a run gets powerful.** In the story a training point costs more XP each time (`POINT_COST` in
`src/game/upgrades.js`), so a run ends on about 13 to 16: 3 or 4 when Act I closes, about 10 by Mustafar. Foes gain 5% health a
stage, and skill damage should stay near that (about 0.9 to 1.4 times it). A flat 500 XP a point paid 43 to 61 and reached 2 to
2.5 times it. Anything that pays XP, or a new damage card, moves this. Survival pays a point a wave. Test: `npm run smoke:pace`.

**One save, every mode.** Which powers, forms and Force Level a hero has comes from their own story (`src/game/zone-gate.js`),
with the side they took of each pair and the Form VII they kept (`profile.js` `forks`, handed over by `progression.js`
`carryPowers`). What they have practised is one record per save file (`src/game/practice.js`): every run starts with it and
adds to it. The three forms they carry and the one in hand are one record too (`src/game/equipped.js`): a
mode starts with `carryForms`, a loaded run takes them out of what it has learned, and every change the player makes writes
back, so code that slots forms for its own ends (a lesson) uses `setLoadout` and a silent `switchStance`, which don't. The
sandbox opens with the chosen side of each pair of powers; the other can be tried there for the visit. The campaign
still teaches powers, forms and Force Levels chapter by chapter, and a duel between players stays level.
Nothing hands the Force Jump out ahead of the hero's own story, survival's waves included (`story: true` on `fj1` and `fj2` in
`src/data/store.js`): until the chapter that teaches it closes, a held SPACE is a plain jump (`forceJumpKnown`, `src/data/mando.js`).
So nothing in a mission before that may need more than a double jump to reach.
`npm run smoke:one-save` checks all of it.

**The Jedi's paths.** Guardian, Consular and Sentinel are soft: nobody picks one and nothing locks. `src/data/jedi-paths.js`
has the deeds, their points, the perks and the words; `src/game/jedi-path.js` keeps the record on the Jedi's profile and
answers `pathOf()` for anyone who wants to know. To make something count, add a deed to `DEEDS` and call `pathDeed('it')`
where it happens. Only real fights move a path (not training, the sandbox, the hub or duels). A perk is one small function
asked where it counts, off in player duels, and small enough that every saber form works on every path.
`src/game/jedi-path-show.js` dyes the hem, `src/ui/jedi-path-ui.js` draws the profile's tile. `npm run smoke:jedi-path`.

**What a win pays.** Everything a run adds to a hero's profile goes through `src/game/profile.js`, which also writes it in
the run's ledger (`src/game/payoff.js`). The results screen (`src/ui/payoff-ui.js`) shows that ledger and nothing else, in
every mode and on each co-op screen. So a new kind of payment is a number in `RANK_XP` (`src/data/profile.js`) and a line in
`PAID` (`src/data/payoff.js`); a new kind of run calls `payoffBegin()` where it starts; a new bench part needs only its
`earn` rule, and a camera in `VIEWS` (`src/ui/prize-shots.js`) if its row is new. What a win *would* pay, the closest prize and
the next mission are worked out from the same rules in `src/game/next-up.js` (cards, panels, the hub's lists) and
`src/game/chapter-pays.js` (the briefing), so never write a prize into a mission's own data. `npm run smoke:payoff` checks it.

**Ranks and prizes.** A hero's ladder is data in `src/data/profile.js`. The big ranks (`ranks`) open cards and are what the
rest of the game asks for; the small ones between them (`steps`) ask for rank XP alone and bring only a look, so they can be
added, moved or renamed freely. Past the top rank the crest gains a level for every `CREST.step` XP (`src/data/crest.js`
draws it). What a rank brings to wear is in `src/data/rank-looks.js`. The rule for all of it: a prize is a look, never a
number, so two players in co-op stand level whatever they have won.
- *A new prize* is one option with an `earn` rule on its row (`src/data/saber-parts.js` lists the rules; the Mando's and the
  trooper's rows are in `beskar-forge.js` and `trooper-locker.js`), and its model
  ([tools/blender](../tools/blender/README.md)). The notes, the results screen and PROFILE › PRIZES (`src/ui/prizes-ui.js`)
  pick it up by themselves.
- *Something new to count* (a kind of win) also needs a row in `src/data/prize-rows.js`. One that isn't a number (a chapter, a scene) also needs
  its own words in `src/ui/prizes-ui.js` (`askShort`, `rowNow`).
- *What the maps hide* depends on the hero (`src/data/finds.js`): the Jedi's holocrons and kyber, the Mando's lost beskar and
  lockboxes, the trooper's fallen brothers and supply caches, all at the same spots (`src/data/secrets.js`). The game picks
  the spots itself; where a rock is drawn wider than what stops you, add it to the map's `keepOff` so none ends up inside it.

- *A place's prize* is a finish over the hero's own robes, beskar or armour, won with every medal on every mission set there.
  A row in `src/data/places.js` (its missions, a name, a line) and a drawing of the same id in `src/player/model/finish.js`
  are all a new one takes. The Jedi's have a name, a line (`jedi` on the row) and a drawing of their own
  (`src/player/model/finish-jedi.js`): the same place, told as embroidery and dye. See one with `tools/shots/hero-sheet.mjs`
  and the look `{"x":{"jedi":{"world":"<id>"}}}`, once as he is and once with `"parts":{"robe":"outer"}` for the long robe. A mission added to a place later never takes a finish back.
- *Assignments* are runs of three missions with one ask kept through all of them: a Council charge, a bounty puck, orders.
  One is a row in `src/data/assignments.js`; `src/game/assignments.js` deals the three on offer from the missions open to the
  hero, and `noteAssignment` (`src/game/profile.js`) counts a win from the same result the medals use, so every way to win a
  mission counts: the Missions page, a hub, a campaign chapter, co-op (each player their own). None of them has a clock on it.
  They pay rank XP, and the count of them brings the pieces on the belt (`src/player/model/tally.js`).

- *A keepsake* is what a story leaves in the hero's hands: six to a story, told by the choices made in it. It pays nothing and
  asks nothing. One is a row in `src/data/keepsakes.js` and a model in `tools/blender/gear/keepsakes.py`; the card at the
  chapter's close, PROFILE › KEEPSAKES and the shelf in the hub pick it up by themselves. Its `else` words must be true
  whatever was chosen, because older records don't say. In co-op everyone is given the host's story's.
- *The saber builder* and its *ceremony* (`src/data/ceremony.js`, `src/game/ceremony.js`, `src/ui/ceremony-stage.js`) are the
  saber's four picks, any at once or as a scene (and, in the builder alone, Jar'Kai's second saber: a shoto or full length, `OFF_SABERS` in `src/data/saber-parts.js`); the shelf's pictures are `src/ui/saber-shelf.js`. A new part turns up in both by itself; one with `earn: { built: 1 }`
  lies on the floor from the first time.

- *A master's teaching* is either something the hero has nothing like, or a direct upgrade of a power they already have: it does all it did, does more, and is stronger. Either way it has a move of its own. Three masters a hero wait at the training
  grounds, one after each chapter from the close of Act II (Mustafar, the chase, the Spearhead), the strongest last; winning the challenge teaches it, and PROFILE › MASTERS switches between the two ways
  at any time. One is a row in `src/data/teachings.js`: who teaches it, the chapter (`at`) that brings them, the numbers it
  lays over the power (`mul`, `add`, `set`, after the hero's ranks) and the lesson, step by step. `src/data/mastery.js`
  `abil()` reads the pick, so a change of numbers alone needs no code; a power that does something new has it in
  `src/player/teachings/`, asked for with `abil(power).taught`. Where the master's way can share the key with the ordinary one, let it: Sera's Circling Blade is a
  held throw, and a tap still throws (two ways fighting over one press is what players trip on). Each row says what stays in `keep`, and
  `smoke:teachings` holds it to that and to being stronger. A duel between players always has the ordinary powers.

`npm run smoke:keepsakes` checks the keepsakes and builds the saber with the keys, a touch and a controller;
`npm run smoke:coop-keepsakes` does it with a friend. `npm run smoke:teachings` measures each teaching against the ordinary way,
plays every master's lesson and works the page; `npm run smoke:coop-teachings` has a guest use three of them. `npm run smoke:assignments` plays the places and assignments, as each hero. `npm run smoke:prizes` checks the page, what each prize asks, and that an older profile keeps everything it had.

**Movement and combat feel.** Grounded movement and parkour (air control, landings, mantle and vault, ledge hang,
wall-run, sprint and slide, turning), the gait and standing footwork are tuned in `src/data/movement.js`; the code is
`src/player/parkour.js` and `locomotion.js`. How each hero runs, stops, jumps
and lands is `src/data/strides.js`; flips and saber cuts are shaped by motion capture (`src/data/mocap.js`; see
[animation-guidelines.md](animation-guidelines.md)). Parry
and block windows, swing arcs, lunges, hit flinch, dodges, clashes and lock-on are in `CFG.player`
(`src/data/config.js`); lock-on is `src/player/lockon.js`. How sword-armed foes duel back (guards, posture, feints,
strings, counters, saber locks) is tuned in `src/data/duel.js` and coded in `src/enemies/duel.js`
(see [enemy-ai.md](enemy-ai.md)).

**Missions.** Missions are data in `src/data/missions.js` (hold, sabotage, capture, escort, pursuit and duel
objectives), built from reusable objective pieces in `src/game/objectives.js`. An arena can be long instead of square
(`arenaZ` in its level); bounds, pathing, shadows and the sky follow it. Map rules are in
[level-design.md](level-design.md) and [world-guidelines.md](world-guidelines.md).

**Training.** Each hero's lessons are data in `src/data/tutorial.js`: the teacher's line, the keys, what counts as done
and what to set up. A lesson counts moves the game reports through `src/game/tutor-bus.js` (`tutEvent('parry')` and so
on), so a new kind of lesson needs one `tutEvent` call where that move succeeds.

**The roadmap.** One file per entry in `src/data/roadmap/`; read its README first. `npm run build` fails on overlaps.

## Online co-op

Up to four browsers (or the desktop app) connect directly over WebRTC through the free PeerJS broker, using a 5-letter
room code (`src/net/session.js`).

- **Players list.** `src/player/players.js` holds every hero in the fight: `players[0]` is always this browser's hero
  (`player`), and each partner is one more entry. Code that needs "a hero" rather than "my hero" goes through it.
- **What each player did** (`game/commendations.js`, the deeds in `data/commendations.js`). Each browser counts its own hero's
  deeds over a run (a payoff ledger: a mission with its retries, a Survival run, one chapter) with `deed(id)`; what only another
  browser can see goes to its owner with `credit(seat, id)`. At the end everyone sends their numbers, and every screen works out
  the same lines from them (given out again when somebody's come in late, so the order they arrive in doesn't matter). A new deed is a row in the table and one call where it happens. `G.stats.kills` is each player's own.
  `npm run smoke:coop-commend` plays a mission and a chapter for two, and `smoke:coop-four` ends a Survival run.
- **The partner's pose.** Each browser sends its hero's finished pose about 20 times a second (`src/net/pose.js`):
  every rig joint, the weapon and its glows. The partner's puppet eases between poses, so animation code never needs
  to know about a second hero.
- **Shared fights.** The host runs the enemies; guests show them as puppets and send their blows to the host
  (`src/net/foes.js`, `run.js`, `squad.js`). Each foe picks which hero to go after (`src/enemies/targets.js`), and
  attack turns are per hero. Co-op tuning lives in `src/data/coop.js`; the revive rules in `src/game/revive.js` work
  the same for squadmates and partners.
- **Frame rate.** A co-op screen draws more bodies than a solo one: waves grow by half for each extra hero, and every
  partner and squad is drawn too. Each foe costs about two dozen draw calls, half of them in the shadow pass, so far
  foes, squadmates and partners stop casting shadows (`src/engine/far-shadow.js`, closer on lower tiers), and the
  frame-rate governor in `src/engine/quality.js` steps the tier down when the crowd, not the pixels, is what is slow.
  The network side is small: a 70-foe snapshot is about 7 KB.
- `?peerhost=host&peerport=9000` in the page URL uses your own PeerServer (`npx peerjs --port 9000`) instead of the
  cloud broker.
- `api/turn.js` is a Vercel function that hands out Cloudflare TURN relay credentials for strict networks. Set
  `CF_TURN_KEY_ID` and `CF_TURN_API_TOKEN` on the Vercel project to turn it on; without them the game uses STUN only.
  The desktop app asks the live site (`POWER_TRIP_WEB_URL`) for the same credentials.
- The `smoke:coop*` suites in `package.json` cover connecting, shared runs, the campaign, missions, bosses, raids,
  open zones, duels, and three- and four-player rooms (including a host leaving).

## Checks and releases

- A pull request's checks stop when it is merged or closed: `main`'s own cover it from there.
- A pull request plays only the suites that have to do with what it changes, in about ten minutes; `main` plays the whole set after
  every merge. `tools/smoke/pick.mjs` chooses: a few quick ones always, each suite the pull request adds or changes, and the likeliest
  for its source files (what changed together in earlier merges, and names). There is no list to keep. Run it on your branch to see
  what would be played, and put `[full checks]` in a pull request's title before pushing to play everything on it. How long suites
  take is in `tools/smoke/minutes.json` (seconds, from `main`'s logs); one that is missing counts as four minutes.
- On `main`, `.github/workflows/check.yml` runs the smoke suites in groups, each on its own machine, so one failure doesn't hide
  the others. Its last job, `check`, passes only when every group did. Add a new suite to the group it belongs with.
- The groups run through `tools/smoke/run.mjs`. With no graphics card the drawing is most of a suite's time, so the play view
  is drawn for only a tenth of it (`tools/smoke/draw-less.mjs`); a stuck suite is stopped after 25 minutes, and the log ends
  with how long each took. The game then runs at its real speed, so a test can't count on it crawling: a hero nobody plays
  can be beaten while the test looks elsewhere. `node tools/smoke/run.mjs smoke:coop` runs a suite the same way here.
- The scheduled Windows release (`desktop-release.yml`) releases the newest commit on `main` that passed `check`,
  even if later ones are still waiting. Starting the workflow by hand releases `main` as it is, checked or not.
- Run co-op suites one at a time on a small machine: each opens several games at once, and two together time out.

## Backups and crash reports

- `src/engine/save-files.js` writes and reads the backup files made in the SAVE FILES panel (`exportFile`, `readBackup`,
  `importFile`). `npm run smoke:files` covers them.
- `src/ui/crash-report.js` shows a card when the game hits an error, with a report to copy. Nothing is sent anywhere.
  Its `Where:` line names the chapter or mission being played and where the hero stood. `npm run smoke:crash` covers it.
