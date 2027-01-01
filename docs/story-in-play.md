# Telling a story in play

How the three campaigns are told with the player's hands on them, and the pieces they leave behind for the next story. The words, times and places are all in `src/data/`; each file's head says what its fields mean.

The game takes place eight years after Order 66. What that allows and rules out in a line, a place or a uniform is at the top of
`src/data/era.js`.

## The Mandalorian's

One boy, one sound. Rook bangs **three knocks** on whatever is nearest, always at the same beat (`data/rook.js KNOCK`), and
draws **one crooked arrow**. Everything below is those two things again.

| Part | Where in the story | What the player does | Files |
| --- | --- | --- | --- |
| Someone to lose | the prologue, chapters `finding` and `finding-day` | follows the knocking to a locker and opens it; five years on, races him, cuts his height in the wall, kneels at the locker, hits what he points at, knocks on his bucket, learns that three knocks mean "it is about to open" | `game/finding.js`, `game/word.js`, `twists/calls.js`, `twists/plates.js`, `data/missions-finding.js` |
| The loss | the end of `refuge` | beats VX-7 with his help (`twists/tells.js`), sees him taken, chases it, gets a line on him and holds on, picks up his bucket | `game/snatch.js`, `game/hunter.js`, `fx/rope.js`, `data/rook-taken.js` |
| His trail | `lothal`, `hoth`, `jakku`, `mustafar`, `chase`, `spearhead` | goes to what he left in each place, in the quiet after the fight or in the middle of the way out | `game/trail.js`, `game/trail-marks.js`, `data/trail.js` |
| The fight that turns on him | `exegol` | waits for his three knocks: the armour opens one beat after the last | `game/throne.js`, `game/throne-calls.js`, `data/throne.js` |
| The way home | after the last blow | walks to him, kneels, lifts the helmet off; a season later puts his own on him, and knocks | `game/homecoming.js`, `homecoming-throne.js`, `homecoming-forge.js`, `data/homecoming.js` |

His bucket hangs on the hero's belt from the loss to the way home (`game/keepsake.js`), in the fights, the covert and the scenes.

## The Jedi's

One friend, one count. Ilsa Venn cuts **one, two, wait, three**, always at the same beat (`data/ilsa.js`), and tells you that you drop
your guard when you are tired. Everything below is those two things again, and the names of three children.

| Part | Where in the story | What the player does | Files |
| --- | --- | --- | --- |
| Her count | the lesson in the dojo, then the duel in the vault | learns it with the numbers called, and has nothing but the beat to know her by when she wears a mask | `game/her-run.js`, `data/ilsa.js` |
| Vael's three trials | the rest of the lesson in the dojo | sees her yield and walk out; turns the remotes' bolts (the last with the lamps out), raises three stones (the last with Vael on it), stands still under his blade three times | `game/knighting.js`, `data/knighting.js`, `game/twists/remotes.js` |
| Made a Knight | The Burning Archive is won | is met on the terrace by Vael, builds a lightsaber there out of their friends' pieces, and kneels among the lightsabers of seven dead friends, which hung on the dojo wall the night before and which Vael has carried out of the fire, before the Ledger | `knightFirst()` in `game/knighting.js`, `buildFirst()` in `game/ceremony.js` |
| Before the lightsaber | `last-lesson`, `siege`, `archive` | fights the bout with practice blades, sends the remotes' bolts back with Vael's own lightsaber and hands it over again, and goes through the siege and the vault with a vibrosword, which stops a lightsaber and can't send a bolt back. It breaks as the Inquisitor goes. A Jedi who has built a lightsaber already keeps it, but for the bout | `game/first-blade.js` (`G.arm`), `game/wood.js`, `fx/wood-blade.js`, `audio/steel.js` |
| Someone to lose | the temple steps (`siege`) | holds the first wave beside her; she leaves the third of a big one to you, and goes to a gate alone | `game/steps.js`, `world/pilgrim-gate.js`, `data/temple-steps.js` |
| The names | the end of `archive`, before the choice | kneels over the open Ledger and turns two leaves of it: Pell, Joss, and Ilsa is the first one in it | `game/pages.js`, `world/ledger-book.js`, `data/pages.js` |
| The names come back | `lothal`, `chains` | follows a tune to a cell and calls her by her name; tells a boy who says he is Fourteen who he is | `game/roll-call.js`, `audio/hum.js`, `data/roll-call.js` |
| The clones who left | `after-you`, the first chapter of Act II | follows small footprints beside big ones to a door, and knocks; holds a wall and takes a landing with the men behind it; takes their commander's hand | `game/after-you.js`, `data/after-you.js`, `world/arenas/sallow.js` |
| The men who said no | `lothal`, `hoth`, `trial-knight`, `jakku` | opens a block with clones in it as well as children, who walk out hand in hand; holds a trench beside two flags; opens a crate of armour nobody ever wore | `game/battalion-grows.js`, `data/battalion-grows.js`, `allies/kit.js`, `data/front.js` |
| The loss in your hands | the end of `mustafar` | holds up a door that only shuts from Vael's side, until he asks for it to be let go | `game/last-ship.js`, `world/last-door.js`, `fx/haze.js`, `data/last-ship.js` |
| The choice | the end of `chase` | stands over her with the blade lit: a press strikes, F held puts it out and leaves a hand where it was | `game/dock.js`, `ui/two-ways.js`, `data/dock.js` |
| What it cost | `open-door`, the chapter before Jedha | holds three stretches of a dyke with the whole battalion; puts the blade out and walks up to a man who is aiming at them; calls the charge; stands at the roll and gives a lightsaber away | `game/open-door.js`, `data/open-door.js`, `world/arenas/longwater.js`, `data/front.js` |
| The fight that turns on it | the third phase of Vexis | uses the opening Ilsa's count makes, or General Kast's if she is dead | `game/friend-opens.js`, `data/friend-opens.js` |
| The morning | after the last blow, a year on | walks in with her practice blade and does one, two, wait, three with her; or gives the count to a class she isn't in | `game/dawn.js`, `data/dawn.js` |

Vael fights beside you through `mustafar` (`data/missions-jedi.js`: the campaign's own copy of a mission, so the Missions page keeps
the plain one).

**The trials and the knighting.** Nobody is a Knight before the Inquisitor has been met: the trials are the first night, the knighting is the night of the fire. Each of Vael's trials is an objective of its own (`kind: 'trial'`). None of them can put you down, a miss is only done again, and each lets you by in
the end. A sparring foe (`spar: true` on a duel) yields: nobody is asked whether she lives, and she takes no cuts. In co-op anybody can turn a bolt or
raise a stone, and it is the host's hero who is tested by the blade.
On the terrace the host is met, builds and is knighted while everyone else watches; a guest is told when the host is building, and a Jedi guest builds
their own with the rest of what the chapter hands over. Somebody who has built one before skips the pieces. Tests: `npm run smoke:ilsa` and
`npm run smoke:coop-ilsa` with `ONLY=lesson,terrace` and `ONLY=lesson,knighting`.

**The Doorkeepers** are clones who defected: white plate with a yellow line over the helmet (`door` in a look: `enemies/outfit.js`). HINGE and
WICK join the Jedi as squadmates at the end of the scene at the door, and the Jedi calls them only as a whole (`allies/battalion.js`).
The chapter has two moving fronts, one after the other (`data/front.js` `sallowYard`, `sallowLanding`).

![The search, the door, the wall and the ramp](screenshots/after-you.jpg)

**The battalion grows** in the three chapters after it. Act II's two worlds go in either order, so each brings fewer men if it is second
(`MEN`, `joins()`). Until the crate on Jakku every man keeps his old paint; after it they wear one colour and one line, in every mode
(`allies/kit.js` `inKit`: ask it for the look of anybody with the line on him). The Jedi's profile keeps the choice (`battalion`), made at
the paint pots of their yard on Tython (`game/clone-yard.js`). In co-op the host's colours are on every screen.
Tests: `npm run smoke:battalion-grows`, `npm run smoke:coop-battalion-grows`.

**The Open Door** is what it costs. Everything it remembers is in the run's story (`G.story`), so later words ask it with `by`:

| Key | What it is |
| --- | --- |
| `chips` | the night before: `stand` (thirty-one men with their chips still in hold the line with you) or `keep` (they wait aboard the last ship). A choice marked `late: true` is asked on a card of its own once the chapter before it is quite over, by `nextChapter` |
| `fallen` | names. A stretch that gives ground costs a few of the men who held it (`LOSS.falls`) |
| `sexton`, `needle`, `wick`, `hollis` | `'lost'`, when the stretch they lead stays taken for `LOSS.time` seconds with no hero near it. You are told at `LOSS.warn` |
| `roll` | `whole`, `few` or `many`, worked out from the rest (`rollOfNames`): the endings and Spearhead read this one |
| `hilt` | who has the General's lightsaber: `sera` or `his` |

A retry puts back what was so when that objective began. At home the names go on the door in the yard (`profile.battalion.wall`, written as the
roll ends; Latch and Index are on it from the start), whoever is lost isn't there (`battalion.gone`), and Wick's tent, tied from the outside
until then, is open.

**The trooper's side of it.** The two stories are one save's: `rollOf()` (`allies/kit.js`) reads the ARC trooper's profile too. `heard` is the
Halcyon's list read out (the Commander still has the recording); `captain` is the trooper's story finished, and the Captain sits with Wick in the
yard (`duo` in `data/battalion-grows.js`: what two people say the first time you walk up). In the Broadcast itself Sexton is on the open channel,
at the same minute as the stand at Longwater. **The Last Ferry** (`side:last-ferry`, after any hero's story, alone or in a party) is where they
all meet: `game/last-ferry.js`, words and lenses in `data/last-ferry.js`. If the Commander died at Longwater, Hinge is there in his place.

![The wall, the boat, a winch, and the last crossing](screenshots/last-ferry.jpg)

![The dyke, the tone on the road and on the ramp, the walker, the roll of names, the saber](screenshots/open-door.jpg)

![The pens, the trench on Hoth, the crate and the yard](screenshots/battalion-grows.jpg)

**Who tests you has been in the mission with you.** Tarn keeps the refuge's ramp, Sera comes out of the cell you open, and Kast is
in the trench on Hoth. When it is won they put their blade away and walk up to you while the closing words are said, with no marker
and no prompt, and once they are there it cuts to the two of you face to face: what the trial's card would have had them say is the
first part of the duel's entrance, and the blades come out at the end of it (`src/game/run-in.js`; what waits, and until when:
`docs/state-machines.md`). To do it for another trial: the guest on the mission (`guests`, with `post: [x, z]` for one who keeps their
ground or `joins: { at, from, line }` for one who comes in part-way), an `into` on the mission's `doorway` (with `from`, where you stand for the talk), and a `talk` on the trial.

![Tarn walks up, and the two of you talk before the blades come out](screenshots/trial-meeting.jpg)

## The trooper's

One hand on a shoulder, and one question: was it ever your choice? **"You feel my hand, you go"** is how two brothers take a door
(`data/midnight.js`). Everything below is that hand again, and somebody deciding whether to do as he is told.

| Part | Where in the story | What the player does | Files |
| --- | --- | --- | --- |
| Someone to lose | the prologue (`order`), ten minutes before midnight | goes from wall to wall behind the Marshal when he was your brother, feels his hand, and turns round when it closes | `game/midnight.js`, `data/midnight.js` |
| He argues back | the end of the war camp (`mustafar`) | puts a hand on his shoulder, and for one breath he is there | `game/ramp.js`, `data/ramp.js` |
| The loss in your hands | the same | runs for the ramp they are dragging the Captain up, while the Captain and the objective both say STAND DOWN | `game/ramp.js` |
| Nobody answers | The Hunt (`chase`) | reports at every camp, as always, to nobody; then cuts him loose | `game/no-answer.js`, `data/no-answer.js` |
| Who do you want to be | the end of The Hunt | is asked, for once: walks up to the Captain's old ARC kit, or to the empty place in Harrow Squad's line, and puts it on | `game/corps.js`, `data/corps.js` |
| The word | the start of The Last Assault | raises a hand, and a gun goes up when he says so: his battery and his volunteers, or Harrow's charges and Harrow | `game/the-word.js`, `data/the-word.js` |
| The list comes back | The Last Assault (`spearhead`) | is joined at the lift door by whoever they warned, or fights men who wear their numbers | `game/the-list.js`, `data/the-list.js` |
| What he never told you | before the last fight (`exegol`) | stacks up on the lift door with the Captain's hand on his shoulder: nobody switched his chip off | `game/lift-door.js`, `data/lift-door.js` |
| The order reaches you | the Marshal's last order | is told by the game to fire on the squad, and keeps his hands still until it runs out of words | `boss/order-reach.js`, `data/order-reach.js` |
| The morning | after the last blow, a year on | walks down the docks past whoever is left, to a door that takes two: him, or his helmet on a peg | `game/docks.js`, `data/docks.js` |

Three times the HUD itself gives an order, and three times the story is better for not obeying it: STAND DOWN on the ramp, REPORT with
nobody there, and FIRE ON YOUR SQUAD. Say it in the HUD's own voice, never with a wink, and let doing nothing (or doing as told) play
through to the end as well. The Marshal's fight outside this story is what it was: `reachFits()` says when the order may reach you.

**ARC trooper or clone commando** is the signature pair of powers (`data/trooper-progression.js` t_sig, `chapter: 'chase'`), taken in the
world and not off a card. `G.story.corps` is `'arc'` or `'commando'`, kept in step with whichever power he owns, so any words can turn on it:
`{ by: 'corps', arc: …, commando: …, else: … }`. The card still asks at the chapter's close whoever the scene could not (a skipped
objective, a guest's own trooper), and somebody who chose before the story asked (`was` in the same file) is not asked again. The two are
meant to be as strong as each other: change what one of them gets in The Last Assault and change the other's.

The mission reaches all of it through one door, `game/trooper-story.js`: its objective kinds, what runs every frame, and what puts it away.

## Act IV's: the warship

Chapter 5 of Act IV, for whoever is playing it: `gate-warship` in `src/data/campaign-gate.js`, the mission itself in
`src/data/missions-boarding.js`, and everything special about it in `src/data/warship.js` (words, lenses, numbers) and
`src/game/warship.js`.

- **The way up** (`game/film-warship.js`): the ship over Jedha, filmed on a small model of it with the arena hidden. `dropWarship()` takes it
  down again, and it is always called when no scene is on.
- **The guns** fire on the temple while you cut their couplings: three at a time, then two, then one, further apart each time (`GUNS`).
  They can't hurt you. The reactor dims the deck as it draws breath, and Kast says what each one did, from under it.
- **The empty hold** (objective kind `cradle`): you put your hand where the vessel's was, and Kharel speaks for the first time, a
  different thing to each hero. A party hears what he says to the host's.
- **Kast, before the last stair** (a quiet scene, `QUIET.gate`): she is humming his three notes, and gives you her lightsaber. That is
  left in the story as `kast: 'held'` (`leaves` on a quiet scene), and the last choice and the ending say so. A run that was past
  this chapter before it was there hasn't got it, and hears the words as they were.
- The mission alone, from the Missions page, has the guns and the hold but not the scene on the steps.

`npm run smoke:warship` plays it for all three heroes, `npm run smoke:coop-warship` as two.

![The way up, the guns, the empty hold, and Kast's lightsaber](screenshots/warship-chapter.jpg)

## Pieces to build with

- **Beats** (`game/beats.js`): a list of `{ who, say }`, `{ for }`, `shot`, `act`, `ask`, laid out on a clock. `stepBeats` gives you
  every beat the clock has come to, however far it jumped, so a scene can be skipped, resumed or followed from another screen.
- **Hands full** (`game/held.js`): `holdHero(lens, { ride, ease })` and `freeHero()`. Nothing but F and the menus answers, the fight's
  half of the HUD is down, and the lens is yours. Always one that lets go by itself in the end.
- **A body with no mind** (`game/bodies.js`): `castBody(who, x, z, yaw)` stands anybody up from the cast for a scene, `stepBody` has him look,
  talk and breathe, `bind` puts his hands behind him, and `squadAt` posts the squad round a scene and `letGo` gives them back.
- **A hand on a shoulder** (`game/shoulder.js`): `shoulderOf(who, side)` is where it goes, `reachFor` takes a body's hand there and
  `youReach` the hero's.
- **F, held** (`game/handwork.js`, kind `hold`): the work goes as far as the player holds it and runs back when they let go.
  `workFill(id)` is how far, so the thing on screen moves with their hand and not after it. `own: true` is work on this screen alone. `workHeld(id)` is
  whether F is down on it: `keys.f` isn't, because the press went to the work.
- **A scene in your hands** (`game/in-hand.js`): `sceneBook(id, make)` says what it is in one place (beats, lenses, where everybody stands,
  what each `act` does) and `playInHand(id)` plays it on every screen. A beat can `ask` for a press or a hold, or `wait` for as long as
  you say. The book, the door, the dock, Pell and the morning are all one of these. `then` holds what comes after each answer.
- **An answer given with the hands** (`ui/two-ways.js`, `sceneChoice` and `askInScene` in `game/campaign.js`): a story choice made in the
  scene instead of on a card. A party still votes on its cards, over the same picture, and the host's hands do what they said.
- **Room for a scene** (`game/clearing.js`): `roomFor(data, hero, yaw)` finds where near a hero a scene can be played, on the floor
  they are on, and gives null when there is nowhere. Use it for a scene that happens wherever the hero is stood: `findClearSpawn`
  takes a raised floor (a terrace, a deck, a pad) for something in the way and looks past its edge. A test of such a scene has to
  stand where the chapter really ends, not where skipping its objectives leaves you. A scene that breaks as it starts is reported
  and passed over: `playInHand` returns false, and every caller has to go on without it.
- **A scene before a choice's card** (`BEFORE_CHOICE` in `game/campaign.js`) and **before a prize is taken** (`BEFORE_TAKE` in `game/endings.js`).
- **Somebody from the story, in the fight** (`allies/company.js`): `bringMate(def, x, z, yaw)` and `sendOff(name)`. `hand` on them is yours to
  steer them with, and a guest sees them like any squadmate. `heroCut(mate, i, dir)` makes one swing.
- **One word to every screen** (`game/story-wire.js`): `tell(key, value)` from the host, `onTold(key, fn)` on a guest, `follows()` for whether
  this screen is one.
- **On their knees** (`game/kneeling.js`), for a figure of the cast rather than a hero.
- **A word with somebody** (`game/word.js`): a few seconds of beats on the spot, with lenses of their own and your hands in the middle of
  it (`told` on a stop in `data/missions-finding.js`). Everything is placed in the spot's own frame: him, up to four players, every lens.
- **Seeing out of a helmet** (`ui/helm-view.js`): the T of a visor, or two ragged holes in a bucket. `rookUnseen(true)` while the lens
  is where his eyes are.
- **Bodies that touch**: `player.touch` (a hand on a point), `player.kneel`, `player.grip` and `rookReach` are asked for every frame
  and solved on whatever pose the body is in. A co-op partner's figure carries all of them.
- **The hard cut** (`freezePicture()` and `cutTo()`, `world/doorway.js`): the last picture stays up while the next place is built under
  it. End on a close thing and begin on its match.
- **Rook** (`game/rook.js`): stands, sits, runs ahead, points, is carried, wears one of three helmets. `knock()` is always the same knock.
- **Faces** (`game/hear.js`): whoever a scene puts on set says and hears each line with his face and his head. Call `hear(target, name)`
  each frame before the pose. What a line feels like is in `data/feelings.js`: read a new one there, because the words alone
  often get it wrong (Rook, excited, came out worried).
- **Somebody at the end of a line** (`fx/rope.js`, `player/anim/haul.js`).
- **An opening with a child in it** (`empty` in `data/cutscene-stage.js`): the Mandalorian's guns are put away for the talk and are back in hand
  as the lens cuts to the field. A child's line is always a close on the child, never a frame shared with a grown-up.
- **A ship's way in** (`ship`, same file) can fly the lens through a map's cliffs. Look at it once on every map, and use `chase: false`
  over ground ringed by them.
- **An opening filmed on the field** (`film` in `data/cutscene-stage.js`: `game/film-found.js`, `game/film-throne.js`): the people who are
  there already, instead of a cast stood round the hero. `whole: true` on a picture keeps what stands in it solid: a scene's lens turns
  anything between it and what it looks at half see-through.
- **When the words come**: `tellAt` on an objective holds its title and first line back until the moment before it has been seen, and
  notes and unlocks wait for a scene, for full hands and for `shared.unlockHold` (`ui/popups.js`).

## Choices that come back

Each story choice puts something on the field in a later chapter, whichever way it was answered. The rows are in `data/returns.js`
(which chapter, from how far into it, and the numbers), the engine is `game/returns.js`, and each kind of return is a file in
`game/returns/`.

| Choice | Comes back in | One way | The other way |
|---|---|---|---|
| The Ledger | the children out of the pens, and out of the Citadel | their names over their heads | only numbers, until you walk beside them and they tell you |
| Ossik Vane | the iron road | he lands and patches you up at his ramp | he makes one bombing run for you and is hit |
| The smiths of Caldus | the throne room | chalk crosses where the armour is thin: a hit does more | bare armour out of the mould, and less of it |
| Captain Vorn | holding the Marshal's gate | he turns the gate's guns round, for 4.5 s of every 12 | he comes at you, burned |
| Vexis | the stones under the throne | walked in in cuffs, he silences one himself | an echo of him keeps it until you beat it |
| The Iron Magistrate | the Buyer's moulds | walked in in cuffs, he opens one himself | the last of his guard hold it |
| The Marshal | the sealed archive | he is at the door, and stays to the end | FLINT and CASS of his company are |

The last three go by the endings of stories the host has finished: a story nobody has finished says nothing. Ilsa, the Halcyon's list and
the trooper's own road came back already (`game/friend-opens.js`, `game/the-list.js`, `game/the-word.js`).

- **Adding one**: a row, and a play with `begin`, `step` (return `false` when it is over), `snap` and `sync` for a guest, and `end` to take
  it all away again. The host says the words. `from` is always how far through the objective it begins.
- **`patient: true`** waits for the objective's own briefing. Lines said with `next` go ahead of a story line that is waiting for a lull.
- Somebody brought in as a prisoner is made with `castBody(who, x, z, yaw, { empty: true })`: nothing in their hands.

## Tests, and the recruits you can kill

A duel that is a **test** (`test: true` on its objective in `data/missions.js`) never kills by itself. The winning blow puts them on one
knee, the hero's own finishing move stops at their neck, they let go of their weapon and yield (`game/held-strike.js`). A fight to the
death keeps its killing blow.

Where the story has a choice with `inFight: true` after that chapter, it is asked there, with the blade still at the neck. The Jedi's
`tarn`, `sera` and `general` (General Kast: Act IV already uses `kast` for something else) are answered `spared` (the default, and what every older save has) or `struck`. A recruit you can kill must be dead
everywhere afterwards, together with any of the others:

- **Words**: `{ by: 'tarn', struck: …, else: … }` on every later line they say or that speaks of them as alive. Somebody else says what
  the player still needs to hear: Vael while he is free, then Sera or Kast. With Kast dead the last act's voice is Commander Sexton, or
  Hinge once Sexton is lost at Longwater (`CLONE` and `JEDI_VOICE_LATE` in `data/campaign-jedi.js`). The trips by ship count too
  (`data/way-home.js`, `data/ship-trips.js`).
- **Home** (`data/home-folk.js`): `if: { tarn: 'struck' }` stages. Their place stays, `gone: true`, and the others answer for it.
- **Their lesson** (`data/teachings.js`): `heirs` names who teaches it instead, the first of them still alive, and Vael if nobody is, so that no power is lost.
- **Quiet scenes**: a `by` can sit inside another `by`, for a scene that turns on two answers.
- **Whoever fights beside you, and later choices about them**: `unless: { sera: 'struck' }` on a chapter's guest or on a choice
  (`stands` in `game/choices.js`). The scene that would have asked goes on with the choice's `default`.

`PARTS=words npm run smoke:held` goes through every way the story can run and fails if the dead speak. It needs no browser.
Act IV and the two Hoth rescues belong to every hero, so there it goes by what this player's own Jedi did: `GUARD`, `CLONE` and `hersOr` in
`data/after-kast.js` say who speaks for her (`game/gate.js` carries the answers into Act IV, `bindLived` in `game/choices.js` has them for a
mission off the list). Before the last stair Commander Sexton, or Hinge, hands you the lightsaber she left.

![The blade held at Tarn's neck, and after he has yielded](screenshots/held-strike.jpg)

## The quiet scenes, and a hero who speaks

One chapter an act (three in the Jedi's Act II) closes on two people, something small to do with your hands, and nobody to fight. About a minute, and then the
upgrade page. The words, the lenses and the places are in `src/data/quiet.js`; `src/game/quiet-sets.js` lays the table;
`src/game/quiet.js` plays them, on the scene engine of `src/game/in-hand.js`.

| Story | At the close of | With | What it is about |
|---|---|---|---|
| Jedi | The first trial | Master Vael | the second cup he puts out for Vexis, and you drink it |
| Jedi | Trial of Sera Quill | Tavi, through a pipe | a child who gave themself up, and a name nobody has thought of yet |
| Jedi | Jakku | Sera Quill and Commander Sexton | a Padawan who ran from clones, a clone who kept a dead General's lightsaber |
| Jedi | The Ember Academy | Pell | the names of thirty children, and the one left out |
| Jedi | Return to Jedha | Ilsa, or Tarn if you struck her down | two hundred and twelve steps |
| Mandalorian | The first trial | the Armorer | "He will ask me if you ate." |
| Mandalorian | Mustafar | Nell, Ossik's girl | knocking, so you know nobody has gone anywhere |
| Mandalorian | The chase | Brakka | the dent in Rook's bucket |
| ARC trooper | The archive | Brisk | a ration bar he can't open |
| ARC trooper | Mustafar | Vant | the Captain's rifle, clean since the first time |
| ARC trooper | Spearhead | General Kast | why she chose the three of you |
| Act IV | The Warship | General Kast | a tune she doesn't know she is humming |

- **Adding one**: an entry under its story and chapter id, and a set. A beat's `act` goes to the set; `ask` is F, by the names in
  `data/handwork.js`. `leaves: { id: key }` is what a scene leaves in the story, as a choice's answer is. `{ by: 'ossik', trusted: beat, else: beat }` is a beat that goes by a choice; a whole scene can too (`by` on the entry).
- **Hands follow things, never the other way round**: move the cup, and `C.you.hand(1, on(cup))` keeps up with it. A hand reaches 0.7 m;
  past that the body leans.
- The place is the chapter's own map with most of its light taken out (`night`), or the hero's ship. `dim: false` leaves the light alone.
- Nobody in them says what they feel. How a line is said is in `data/feelings-quiet.js`.
- **The hero speaks at the turning points** now, in a few words, and the mentors lost the lines that explained what you had just seen. Fit a
  new line in by cutting one: a close gives its words about 14 seconds.
- A figure's lit blade goes through `drawBlade` (`game/cast.js`): in the hand and lit, or out and on the belt. In the last scene of the
  Jedi's story you, the teacher and the class are posed off the one count (`you` in `game/dawn.js`, `player.pose`).

![Six of the quiet scenes](screenshots/quiet-scenes.jpg)

## Home tells the story

What a story did to its people shows in that hero's hub. Whoever you win over moves in; whoever is taken leaves a place
with a light by it; what you chose decides who is there at the end. The files:

| File | What |
| --- | --- |
| `src/data/home-folk.js` | Every place: who, which wing, what they do, what is beside them, and the stages of their story with their lines. Its header is the manual |
| `src/game/home-folk.js` | Which stage holds, worked out each time from the hero's record (`p.tales`, game/keepsakes.js). Nothing of its own is saved |
| `src/game/home-talk.js` | F at each of them (TALK, or LOOK at an empty place), and the one time each stage speaks first |
| `src/world/arenas/home-figures.js`, `home-props.js` | Their bodies and what their hands are doing; the lectern, the rail of practice blades, the cell, the kit crates and the rest |
| `src/world/arenas/tython-folk.js` | Stands them among the hub's other people, live up close and folded from afar |

- The LAST stage in a place's list whose conditions hold is the one shown. A stage with `win: [taken, back]` beats them all
  while that person is missing, and a story played again takes them away again (it reads the run in progress).
- Coming home, the questline sends you to somebody new, two at a time at most (`news`). A save from before all this is told
  once, for everybody: "See who has come home".
- CO-OP: the hub is the host's, so its people are the host's story. Who is home rides on the growth card a host sends
  (`p`, game/hub-growth.js). A guest who plays another hero hears that hero's own lines under the host's hero.
- Keep a place at least 2.6 m from any station, out of the walk between the doors, and off the training mat at (-6, -18),
  which Tavi's lessons use: whoever stands on it steps out while one is on.
- The far figures carry a merged body's own colours and ink. A new vertex attribute that the hero shader needs has to be
  named in `INK_AT` (tython-folk.js), or people turn black from across the room.

`npm run smoke:home-story` visits every stage of every place for every hero; `npm run smoke:home-news` comes home to the
questline and tries old and new saves; `npm run smoke:coop-home-story` puts a guest with another story in the host's hub (`HOST=`).

## Rules it keeps

- **Teach it where it is safe, then lean on it.** The prologue's knocks are free. VX-7's cost a hit. The Magistrate's decide the fight.
- **Never take the view before the player has got there themselves.** The walk to Rook is theirs. The lens comes with the kneeling.
- **Nothing waits for ever.** What the player doesn't do is done in the end, and F held (with nothing of its own to do) goes on.
- **Lenses cut; they don't drift.** No swing of the field of view in play.
- **If it has to be seen, it has a lens.** From the play camera the hero's own back hides whoever stands in front of them, and the glance
  (`game/glance.js`) only turns the view in the CINEMATIC style. The grab, the talks with Rook and all six marks bring their own.
- **The hero says little, and answers something.** Every line at the end answers one from the day he was found or taken.
- **A choice changes a thing on the field**, not only a line: freeing the smiths opens the Magistrate's armour a phase sooner.
- **F belongs to the scene.** While the hands are full nothing else near by answers it: no squadmate to talk to, no stones to raise
  (`onInteract`'s third argument, `game/interact.js`).
- **A question can wait for ever; nothing else does.** The dock stands until it is answered, and F goes as far as the question.
- **Every screen plays all of it.** The host sends a part, a clock and what the hands are doing; each screen draws the rest and stands its
  own hero in a place of their own. Anybody can go to Rook. A host who leaves, or goes quiet, hands the rest of it over.

## Checking it

- `npm run smoke:rook` plays every part alone (`ONLY=night,loss,arrow,throne,home` for some of them).
- `npm run smoke:coop-rook` plays them as two, with the host leaving in the middle of the ending as well.
- `npm run smoke:ilsa` and `npm run smoke:coop-ilsa` are the same for the Jedi's (`ONLY=steps,pages,ship,dock,pell,joss,friend,dawn`).
- `npm run smoke:after-you` and `npm run smoke:coop-after-you` play the chapter with the clones (`ONLY=search,wall,landing,ramp,…`).
- `npm run smoke:open-door` and `npm run smoke:coop-open-door` play the battalion's stand (`ONLY=ask,hold,lost,stand,keep,charge,roll,names,…`).
- `npm run smoke:brothers` and `npm run smoke:coop-brothers` are the same for the trooper's (`ONLY=night,ramp,stay,calls,loose,door,order,warned,left,home,ended`).
- `npm run smoke:returns` and `npm run smoke:coop-returns` play every choice that comes back, both ways (`ONLY=pens-saved,road-marked,…`).
- `npm run smoke:held` and `npm run smoke:coop-held` play the trials that end in a yield (`PARTS=words,jedi,mando,trooper`).
- `npm run smoke:quiet` and `npm run smoke:coop-quiet` play the quiet scenes, alone and as two (`ONLY=tea,skip,…`, `HOST=mando`).
- `npm run smoke:closes` checks that every line of every chapter's close is said once, and that a find comes before what the chapter
  hands over. `SHOW=1` prints a whole story in order: the quickest way to read one.

![The way home, in six pictures](screenshots/way-home.jpg)

## The Sith side: The Lamp

The first piece of the story told from the other side. You are Six at twelve, in the farmhouse where a Jedi left them. It stands on the
Missions page (shelf CROSSED OUT, for the Jedi, open from the start) and opens the campaign below. Nobody in it says who either visitor is.

| Part | What the player does | Files |
| --- | --- | --- |
| Six | the look and the size of the child; the size is put on by `dressAs` (`game/tavi-trial.js`) | `data/six.js` |
| The nights | lights the lamp, marks the wall, goes to bed: nights 1, 3, 12, 29 and 30, with the wall counting the rest | `game/the-lamp.js`, `data/the-lamp.js` |
| The house | one room, built from the plan `HOUSE` and scaled by `U`, because people here are about 1.4 times real size | `world/arenas/farmhouse.js`, `data/worlds-farm.js` |

`tale: true` on a mission means no threat, no medals and no score, and `alone: true` keeps it out of a party. While `shared.child` is set the
keys for fighting, jumping and powers do nothing and nobody can join. Test: `npm run smoke:lamp`.

## The Sith side: Crossed Out, the campaign

CAMPAIGN on the title screen while Six is the hero picked ("Six as a hero" below). An ordinary run of chapters on the Jedi's body, telling the story `six` (`G.storyHero`), as Act IV's tells
`gate`. Chapters 1 to 11 are for one player: `runKind` gives nothing, so nobody can join, and the tile won't open in a party. From chapter 12 on
it is played in a party as well (`partyReady`, `sixHostable`): see "Crossed Out in a party" below.

- **The chapters** are `SIX_CHAPTERS` in `data/campaign-six.js`. The last one there is closes like any other and then says "To be
  continued" (`game/six-run.js`). The save waits at that close, so adding a chapter to the end of the list is enough for it to go on.
- **Its save** stands beside the Jedi's own (`runKey` 'jedi:six', `sixSaved` in `game/saved-runs.js`), and only Six goes on with it.
- **What Six learns** is Six's: while `asSix()` is true, `recordOf()` (`state.js`) sends profile, practice and equipment to the record 'six'.
- **The powers** are the Jedi's shop with the Sith's half of each pair (`SIX_STORE`, `data/store.js`). Whatever is handed out by a Jedi chapter
  comes at the chapter of Six's that `CLOSES` names (`data/campaign-six.js`): give every new chapter its line there.
- **The look** is `SIX.grown` (`data/six.js`), put on by `dressAs` for every level of the run that doesn't say `as`.

### Six as a hero

The fourth card on the hero select. The body, the saber forms and the movement are the Jedi's, so `G.hero` stays `'jedi'` and `G.who` is
`'six'`. Code about the body goes on asking for `'jedi'`. Code about whose record, look, powers or voice it is asks `asSix()` or
`recordOf()` (`state.js`), and `heroKey` takes an object's `six` if it has one.

| What | Where |
| --- | --- |
| Picking a hero | `pickWho(who)` (`player/hero.js`), then the event `who-picked`. `setHero` alone never changes who is in the Jedi's body |
| The price | short of the Force, a power takes the rest from Six's health, down to a floor, and it hits harder the more hurt they are: `canPay`, `payForce`, `rageMul` (`player/jedi/blood.js`), numbers `BLOOD` (`data/six.js`). Off in duels between players. A new Force power must pay through these |
| Powers | a Sith's half of each pair only: `SIX_STORE`, `SANDBOX_KIT.six` |
| Wardrobe, ranks, prizes | `data/customize-six.js`, `six` in `data/profile.js` and `data/rank-looks.js` |
| Missions | `data/six-missions.js`: only those, with Vexis's words |
| Training | the Jedi's lessons in Vexis's words, `data/six-lessons.js` |
| Colours | `body.six`, `styles/heroes/six.css` |

| Home | the academy on Mustafar, below |

There is no part in Act IV for Six, and no Padawan or path. Test: `npm run smoke:six-hero`.

### The academy, the Sith's home

`HERO_HUB.six` (`data/hub.js`): five rooms and a ship, on the same plan as the other homes. `hubOf` goes by whose record is in hand
(`homeOf(recordOf())`), so a Jedi and a Sith on the same body go to different homes, and a party goes to the host's.

| What | Where |
| --- | --- |
| The rooms, doors, stations and beds | `data/hub-academy.js` |
| How they are built | `world/arenas/academy-hub.js`, the `ac*` layouts. Colours: `data/worlds-academy.js` |
| The ship, the Wick | `data/hero-ships.js`, layout `shSith`. It has no calls for aid: nobody calls this house |
| Who lives there, and what they say | `data/home-academy.js`: Vexis, Ilsa until she leaves, the nine, the daybook, the clerk, and Tove or her empty bed. A stage may ask `if: { actTwo }`, which of a pair came first |
| How it grows | `GROWTH.academy` (`data/hub-growth.js`). Its steps wait on chapters (`tale`), not on rank |
| Its pictures on the map | `node tools/shots/hub-plans.mjs six` after a room changes |

A new chapter of Six's adds its stages to `data/home-academy.js` and its visits to `VISITS.six` in `tools/smoke/home-story.mjs`. Tests: `HEROES=six` with
`smoke:temple`, `smoke:home-story` and `smoke:way-home`, and `HOST=six` with `smoke:coop-home-story`.

### Chapter 1, The Quiet Ship

| Part | What the player does | Files |
| --- | --- | --- |
| The locks | opens three cell blocks, and nobody comes out | `data/quiet-ship.js`, `world/arenas/recuts/quiet-ship.js` |
| The nine | puts the blade away, holds out a hand and walks them to the ship. A lit blade or a guard sends them back; nothing can hurt them | `game/quiet-ship.js` (`nine`), names in `data/the-nine.js` |
| The keeper | a duel | |
| The ramp | Wen asks what you are | `game/quiet-ship.js` (`counted`), `RAMP_SCENE` |

A foe closing in lights the blade by itself (`player/holster.js`), so every ambush frightens them twice. Someone who never puts it away is
not stuck: the children come after `WALK.nag` seconds. A plan can change its world's sky, light and floor with `look` (`data/recuts.js`).
Test: `npm run smoke:quiet-ship`.

### Chapter 2, The Other Door

The night the temple falls, from underneath. The three seals set here are the ones the Jedi breaks in Return to Jedha, and Ilsa is the one
who opens the front. Nobody in the chapter may say who hid Six, or that Vexis was watching from the third night.

| Part | What the player does | Files |
| --- | --- | --- |
| The undercroft | walks north while the Jedi's story goes on overhead. The lines wait their turn, however fast you run | `ABOVE` in `data/other-door.js`, `under` in `game/other-door.js` |
| The gate | sets three seals unseen (`infiltrate`) | `world/arenas/recuts/other-door.js` |
| The last stacks | reads the daybook under the lamp: the children on the road, some with a line through the name, one scribbled out | `BOOK`, `DESK`; a page is a `list` in `world/ledger-book.js` |
| The Lamplighter | a duel that ends on a knee, and then the choice about the book (`daybook`: HOLD ON takes it, LET GO lets it burn) | `AFTER`, `SIX_CHOICES` in `data/campaign-six.js` |
| Seven | finds Ilsa at the gate, counting | `SEVEN` |

A duel with `yields: 'scene id'` hands its foe over to that scene (`game/in-hand.js`) at the last breath. A layout that draws all of itself says
so with `shared.anchors = { done: true }`, and a wall with `userData.noWindows` is given no windows. Test: `npm run smoke:other-door`.

### Chapter 3, The Ash Road

The children off the quiet ship, on foot across Mustafar to the academy. On the ship the lit blade was what they ran from; out here it is the
only light they can follow. Everybody Vexis brought home walked this road, and it never says whether that was kindness.

| Part | What the player does | Files |
| --- | --- | --- |
| The road | leads nine children in pairs. In the ash (`ROAD.ash`) an unlit blade stops them where they are; after `ROAD.nag` seconds they come on anyway. Nothing can hurt them | `lead`, `weather` in `game/ash-road.js` |
| The river | raises three stones out of the lava. A stone's floor is only in `solids` while it is up | `shared.ash.stones`, `world/arenas/recuts/ash-road.js` |
| Bex | goes back for the one who stopped, and chooses (`bex`: HOLD ON teaches Bex to be angry, LET GO carries Bex while the others wait in the heat) | `BEX`, `SIX_CHOICES` |
| The yard | holds it against a patrol that followed them | a plain `hold` |
| The gate | Vexis counts them in, and lights the window. What is said depends on `bex` and on the `daybook` | `GATE` |

Test: `npm run smoke:ash-road`.

### Chapter 4: Seven

One night inside the academy (`data/seven.js`, `game/seven.js`, `world/arenas/recuts/seven.js`). Ilsa goes out to the vault in the morning, and Vexis wants the wait out of her count so nobody knows her by it.

| Part | What it does | Where |
| --- | --- | --- |
| The long room | nine children in thirteen beds, Ilsa's count coming through the wall, one blanket to pull up, and one child out of bed: Bex if you taught them, Dov if you carried Bex | `BEDS_KIND` |
| The duel | her run (`game/her-run.js`) three ways: `run.waits` is the length of the breath each time (0 is none), `run.words` what is said round it. The iron door shuts while you fight | `SEVEN_MISSION`, `door()` |
| The hand | she yields at the last breath and you get her up | `sevenhand` |
| The lamp | the bench under the window: whether you ever went back to look. You lie to Vexis at the end of it, which is why the Knight can know her in the vault | `sevenlamp` |

The children themselves, Bex's eyes and Dov's bandaged hands are `game/the-nine.js`, for every chapter that has them.

Test: `npm run smoke:seven`.

### Chapter 5: The Warden's Clerk

Tessaril, months before the Jedi gets there (`data/wardens-clerk.js`, `game/wardens-clerk.js`, `world/arenas/recuts/wardens-clerk.js`). Children go missing off it, and Vexis wants whoever is that good at hiding them. It is the clerk who writes everybody down as in.

| Part | What it does | Where |
| --- | --- | --- |
| The count | five cells to look in at, three of them empty, and Sera Quill in a sixth, who could leave and won't | `COUNT_KIND`, `clerkcell` |
| The grates | three ways out of the yard to lift unseen: an ordinary `infiltrate`. They swing open as each is done | `CLERK_MISSION` |
| The Turnkey | an ordinary `duel` with the guard who counts the bowls | `CLERK_MISSION` |
| The desk | two children go down the nearest grate, then the clerk: a press drags him out to Vexis, F held leaves him (the choice `clerk`: `dragged` or `left`) | `DESK_KIND`, `clerkdesk` |

What has to stay true for the Jedi's story: Sera is still in her cell afterwards, and the Warden is alive and never saw Six.

Test: `npm run smoke:wardens-clerk`.

### Chapter 6: Tove

Jakku at sundown, before the Jedi gets there (`data/tove.js`, `game/tove.js`, `world/arenas/recuts/tove.js`). Vexis's third student walked out a year ago, and Six is sent to bring her home.

| Part | What it does | Where |
| --- | --- | --- |
| The hunt | three forks of tracks (`CUT_SPOTS.tove.forks`, hers first). Hers drag the left foot, and at the last fork she has swept them. Stoop to each, or just follow one: a false set ends in a flash, a word from her and whoever heard it. The pointer never says which are hers; Six does, after `HUNT.nag` seconds | `HUNT_KIND` |
| The Empire | they followed Six. Two groups (`HUNTERS`), and none may leave | `HUNTERS_KIND` |
| The duel | Shien, and she goes behind the sand: the `stalker` twist with its own `dust`, `named` and `quiet` | `TOVE_MISSION` |
| Under the window | a press brings her back, F held lets her run (the choice `tove`: `back` or `run`). If she runs, you light her lamp so that the Empire looks there | `tovetalk` |

Chapters 5 and 6 are a pair, played in either order: the first of them opens Act II with the pick, as in the other stories. Every story's two pairs go by the same two names,
`lothal` and `hoth` (`pair` on the chapter, `SIX_ACT_TWO` for the words), so saves and co-op need nothing of their own. A run saved past chapter 5 before there was a pick counts as clerk first.
"One", the First Blade, is only spoken of here.

Test: `npm run smoke:tove`.

### Chapter 7: The Quiet House

The high cedars of Thane, at the end of a cold spring (`data/quiet-house.js`, `game/quiet-house.js`, `world/arenas/recuts/quiet-house.js`). A house of people who use the Force and take no
side, and the village under its hedge, burned last winter because nobody in it would tell the Empire where the House was. They came up the hill and knocked, and the House sat still.

| Part | What it does | Where |
| --- | --- | --- |
| The gate | you leave your blade on their shelf. `shared.noBlade` is up until you call it: no drawing (`player/holster.js`), no hint for it (`ui/hud.js`) | `quietgate` |
| Their day | a bowl of water that spills if you hurry (`WATER`), sitting still for `SIT.still` seconds (any key starts it again), a knocking that is louder nearer the gallery, and the shutters | `DAY_KIND`, `quietsit`, `quietview` |
| The village | three things to look at in any order, and who lives in the cellar | `VALLEY_KIND` |
| The stand | two waves by hand (`FIGHT`), then hold F and the blade comes down the hill. The House watches from the gallery | `STAND_KIND` |
| The knock | three people up to a shut gate with the winter's hands on it, and you tear it open | `quietknock` |

There is no choice in it, and it is not paired: chapter 8 starts where it stops, with the Keeper reaching for the first hilt on the shelf. Everybody in the House is kind and none of them lies.
It teaches what the Jedi learns on Mustafar (`CLOSES` in `data/campaign-six.js`).

Test: `npm run smoke:quiet-house`.

### Chapter 8: The Keeper

The next evening on the same ground (`data/keeper.js`, `game/keeper.js`; the plan is the Quiet House's, near dark, `RECUTS.keeper`). Who stands where is shared by both chapters: `game/house-folk.js`.

| Part | What it does | Where |
| --- | --- | --- |
| The gate | whose hands are on it: three to look at, in any order, and then the ring | `HANDS_KIND`, `keeperterms` |
| The duel | she never strikes first. Stand still within 7 m and she stands too, and listens; when it knocks she loses her breath and is wide open. Stir, and she answers, and nearly every cut is turned | `game/twists/stillness.js` |
| After it | what she once refused a Jedi with fifteen children, and your blade lowered | `keeperknees` (`yields`) |
| The stand | three waves at a gate that does not shut, with the Keeper beside you (`KEEPER_FIGHTS`). With the last of them the House puts its hands up: hold F and push with them | `GATE_STAND_KIND`, `keeperafter` |

Nobody says who the Jedi was, or which child, and Vexis does not answer when he is told. There is no choice in it. The House has to leave, so nobody is left who could hide the nine: chapter 9 starts there.
A chapter's `guests` belong to the chapter, not only the mission: in a campaign the mission's own list is not read. `mum` on one keeps the squad's callouts out of their mouth.

Test: `npm run smoke:keeper`.

### Chapter 9: The Empire's Count

The Empire comes to count what is in the academy, and nine children have to be nobody for an hour (`data/empires-count.js`, `game/empires-count.js`; the rooms are chapter 4's by day, with a few things more in them, `RECUTS['empires-count']`).

| Part | What it does | Where |
| --- | --- | --- |
| The house put away | the nine in threes (`THREES`): each three has something that gives it away, and one of the three places hides that (`best`). Any place is allowed | `HIDE_KIND` |
| The round | the party walks `ROUND` with a red light in front of it. Stay out of the light and ahead of them: nine cups, nine pairs of shoes, and whoever was put in the wrong place (`TROUBLE`). Then her mask, off its peg | `ROUND_KIND` |
| Fighting as Seven | the Examiner has read how she fights: one, two, wait, three. Any other cut he turns | `countcalled`, `game/twists/hercount.js`, `counttold` (`yields`) |
| Nine names | they come out when they hear their names, and one of them is not where you put them | `CALL_KIND`, `countafter` |

Nothing in it fails. Seen, or late, and Vexis covers for you (`COVERS`); the second time one of the guards dies of it, and he tells you so by the lamp.
The hiding works too well: the Empire does not keep beds empty, so thirty children are on their way in cells, and Vexis says that he wants them. That is what the Jedi finds there. Nobody excuses it, and nobody says who hid Six.
There is no choice in it. It teaches the saber staff (`CLOSES` in `data/campaign-six.js`). `finds: false` on a level keeps the hidden finds and their caves out of it.

Test: `npm run smoke:empires-count`.

### Chapter 10: The Night Vael Came

The Jedi's Ember Academy from the other side of the door (`data/vaels-night.js`, `game/vaels-night.js`), on the same forge floor with the same hangar (`lastShip`). You go a few minutes ahead of the Jedi and make it easy, and nobody is to know.

| Part | What it does | Where |
| --- | --- | --- |
| The locks | three cells, each with guards, a child at the bars and a lock to weaken | `CELLS`, `CELLS_KIND` |
| The crane | the one the children lift in the Jedi's story (`game/twists/lift.js`). You hold most of it, from the smoke; it settles while you fight. The children go under, then the Jedi, and Vael stops and asks if somebody is there | `CRANE`, `CRANE_KIND` |
| The door | Vael beaten, the last hand's breadth of the door, and Vexis leaves him with you | `DOOR_KIND`, `vaelfell` |
| The duel | he only wants the wheel that lifts the door. He turns every cut until he turns his back on you | `game/twists/thedoor.js`, `vaelknees` (`yields`) |

What must agree with the Jedi's story: all thirty get out, the children think that they lifted the crane, the door only shuts from Vael's side, and he is taken alive. Vexis lets the thirty go because he wants Vael more, and says so.
Vael knows who this is at the very end ("The farmhouse"), and what he did there is chapter 11's. The scene asks what became of the page (`daybook`). There is no choice in it, and it teaches nothing.

Test: `npm run smoke:vaels-night`.

### Chapter 11: The Thirtieth Night

The middle of the story (`data/thirtieth-night.js`, `game/thirtieth-night.js`). Two places on one ground: the farmhouse of The Lamp with `later` on the level (`world/arenas/farmhouse.js`: the door opens, you can walk round it, and there is chalk on the outside of the back wall), and behind it a closed set for the cell (`world/arenas/vael-cell.js`), which `show()` puts up and takes away.

| Part | What it does | Where |
| --- | --- | --- |
| Sit up with him | light the lamp, bring him water, sit down. He says what he did and why, and asks for nothing | `WATCH`, `vaeltells` |
| Nobody comes in | the lights go out and the Empire comes for him without asking Vexis. He says which door before it opens | `GUARD` |
| The farmhouse | black, then the road, the door, the lamp where Vexis put it and the thirty marks inside | `STEPS`, `WHERE` |
| The outside of the wall | twenty-seven marks, higher than a child can reach, and then the choice | `WALL`, `farmask` |

The choice is `wall`: `back` (hold on: for the nine, not for him) or `away` (let go). Both end at the last page for now. `away` is where the switch into the Jedi's second half will start, and `back` is where chapter 12 does. Vael never says what the marks mean, and nobody says that one man makes up for the other.
What later chapters must agree with: ten of Vael's fifteen lived; he went back once, three years late, and got as far as the yard; the soldiers who came down the passage never reported back, so the Empire will ask.

Test: `npm run smoke:thirtieth-night`, which also checks the last page of `away`, until the switch is built.

### Chapter 12: Whoever Stays (`wall: back`)

From here on a chapter can have `when` (`data/campaign-six.js`), the answers it needs; `chapterOrder` leaves out the ones that don't fit. The academy by day, in the rooms of chapter 4 (`data/whoever-stays.js`, `game/whoever-stays.js`; places: `CUT_SPOTS.stays`). One ship can make the road to Exegol. It has nine seats and four are taken, so there are five for nine children, and Vexis has asked his oldest student to choose.

| Part | What it does | Where |
| --- | --- | --- |
| What One asks | lift Toma's stone while One's back is turned, stay where Sefa can see you, nod to Dov in the breath before the third swing. Nothing fails | `TRIAL`, `TRIALS_KIND`, `staylist` |
| The duel | four of them stand round it. One leaves you for whoever is farthest: be in the way and One is wide open, or that child sits down | `game/twists/whostays.js`, `staytold` (`yields`) |
| The lamp | Rua's chalk, the lamp lit, and all of you by it | `STAY_KIND`, `staynight` |

One is THE FIRST BLADE, never he or she, in a mask nobody has seen under (`game/cast-mask.js`). There is no choice in it, and it teaches nothing. What later chapters must agree with: Vexis, One and Vael are on Exegol and six seats went empty; he said three nights, to the nine; Six stays with all nine (and Tove, and the clerk, if they are there) and will have no marks on the wall; "Two" was slow at the river. At home Vexis is gone from the hall and Harl is the guide (`standIn`, `data/hub-welcome.js`).

Test: `npm run smoke:whoever-stays`.

### Chapter 13: The Black Ships (`wall: back`)

The second night of three, on the ground of The Ash Road by night (`data/black-ships.js`, `game/black-ships.js`; the night is `RECUTS['black-ships']`). The Empire has worked out what thirteen beds and two people means.

| Part | What it does | Where |
| --- | --- | --- |
| The road | the ship talks to you across the river, you sink the three stones you once raised, and the lamp stays on | `shipsmeet`, `ROADSIDE_KIND` |
| The gate | two at a time leave you and cut at it, and the nine hold it from inside. One of them calls where the next lot come from. Cut through, the nine shut it again and throw everybody off the steps, so it is never lost | `HOLD`, `GATEHOLD_KIND` |
| The ship | hold F to pull it down while its light is off you. Three more children come out at each quarter, though you told them to stay in. With all nine there you don't let go | `FALL`, `FALL_KIND`, `shipsafter` |

There were people in it, and the scene says so. Nobody says that it was all right or that it was wrong. There is no choice in it, and it teaches nothing. What later chapters must agree with: Vexis came back a night early; the small ones sit two to a seat, which nobody had asked them, so nobody ever had to be left; everybody (Tove and the clerk too) is on Exegol, and the lamp was left on. At home nobody is in, and what is left of each of them is a thing (`data/home-academy.js`).

Test: `npm run smoke:black-ships`.

### Chapter 14: Twenty-Seven Nights (`wall: back`)

The Citadel at night, with the nine asleep behind a door in the stands (`data/twenty-seven.js`, `game/twenty-seven.js`; the wall, the door and the lamp are `world/arenas/recuts/citadel-night.js`). Six draws on a wall what was on the outside of the farmhouse, and asks Vexis why.

| Part | What it does | Where |
| --- | --- | --- |
| The marks | light the lamp, and hold F to put the twenty-seven back: your hand goes along the wall as you do | `CHALK`, `NIGHTMARKS_KIND` |
| The asking | he doesn't deny it. He waited until there was room for him | `nightsask` |
| The duel | three times he leaves the light and stands out in the dark. Chalk goes down round the lamp, a stroke a night, and he will wait for longer than you can. Walk out to his eyes and he is wide open, and answers what he is asked. Stay by the lamp until the thirtieth and he comes in when you have stopped looking | `game/twists/nights.js`, `ASKED` |
| After | he would do it again, and he is sorry. The Jedi have found the road | `nightsend` |

Nobody forgives anybody, there is no choice, and it teaches nothing. What later chapters must agree with: he goes down to meet the Jedi and has Vael chained before the throne, so that they come to him and not to the children (the Jedi's VAEL'S CHAINS); a road behind the Citadel goes down to an old landing field, and Six is to take all nine down it; "Don't wait for me. Not for one night." And he knocks on their door, which he has never done.

Test: `npm run smoke:twenty-seven`. The later chapters' tests go on from a saved run (`tools/six-page.mjs`, `K.resume`) and don't play everything before them.

### Chapter 15: The Middle of the Road (`wall: back`)

The road behind the Citadel, with One's people in the ditch on one side and General Kast's on the other, and orders on both that nobody leaves (`data/middle-road.js`, `game/middle-road.js`, `world/arenas/recuts/middle-road.js`). Each takes the children for the other's.

| Part | What it does | Where |
| --- | --- | --- |
| The wrecks | say when, and the nine walk to the next one two by two. A ditch lights up, then fires: be on that side of them. Nobody there and they go down in the road; three times on one stretch and they run back. From the third stretch it is both sides at once, and F tears up a plate that stands on the side you don't. One's guards come after them at the second wreck and the fourth | `FIRE`, `GUARDS`, `ROADFIRE_KIND` |
| The last of it | no more wrecks. They can only see your blade: put it out, light the lamp, and walk with all nine round you. The shooting goes wide, and stops. Light the blade again and it comes back | `LAMP`, `ROADLAMP_KIND`, `roadkast` |
| The old field | ten names on the seats. The storm stops (`shared.stormStill`) | `ROADFIELD_KIND`, `roadend` |

The soldiers are `fx/crowd.js`, and nobody in the ditches can be hurt. There is no choice in it. What later chapters must agree with: Kast let them by and was asked to write it down; One could have given the word and didn't; the nine (with Tove and the clerk) are aboard on the old field with the lamp in the window; nobody there knows if Vexis is dead; One means to sit in the chair and send for the nine; Six said "before the oil goes".

Test: `npm run smoke:middle-road`.

### Chapter 16: The Empty Chair (`wall: back`, the last)

The floor of the Citadel in the morning, with nobody in the chair and something under it that talks (`data/empty-chair.js`, `game/empty-chair.js`, `world/arenas/recuts/empty-chair.js`). What it says is kind, and it says it to anybody.

| Part | What it does | Where |
| --- | --- | --- |
| Nobody there | Vael's chains, cut, and the floor in front of the chair | `CHAIRHALL_KIND` |
| They can hear it | ten of the Citadel's people walk to it in their sleep, from three sides: F next to one wakes them. One who gets there kneels, and rings go out over the whole floor until you pull them off it | `WAKE`, `RING`, `CHAIRWAKE_KIND`, `game/chair-rings.js`, `chairmeet` |
| The duel | worn down, One turns and goes for the chair. Be in the way, or One sits: jump the rings, go up the steps and One is off it, wide open. Left there, One gets up better | `game/twists/chair.js` |

Choice `chair`, asked after the duel and played out to the end at once (`chairask`): **sat** (HOLD ON, F held) puts Six in the chair, everybody on one knee, and somebody is sent for the nine; **broke** (LET GO) cuts it in two, people leave one at a time, and One puts the mask down on the step.

Must stay true: nobody finds out whose voice it is (that is Act IV's) or what became of Vexis (the Jedi's story says); Vexis never listened to it and slept on the steps sooner than sit; there were two at the river, One and Two, and he had two hands and the lamp was in one of them; One is alive in both; neither answer is called the good one.

Test: `npm run smoke:empty-chair`.

### How it ends: the last lamp (`wall: back`)

One short place by the answer to the chair, with EPILOGUE for a number (`epilogue: true` on the chapter, `chapterNo`). The same thing in both: light a lamp, and somebody comes (`data/last-lamp.js`, `game/last-lamp.js`, one objective `lastlamp` and one scene of the same name).

| Answer | Where | What comes |
| --- | --- | --- |
| **sat** | the Citadel, thirty nights on (chapter 14's ground) | the lamp goes by the door and the door is left open. One brings two children who asked for the place with the lamp; the voice says that you are good at this |
| **broke** | the farmhouse (chapter 11's, `later`) | the lamp goes in the window and you sit down. A knock: One, without the mask, and never seen from the front. Eleven set out and four are at the gate |

Then the last page (`LAST_PAGE`), in place of "To be continued", which only `wall: away` still has. Must stay true: neither ending is called the good one, the voice isn't named, and One's name isn't said.

Test: `npm run smoke:last-lamp`.

### The switch: The Open Door, as Six (`wall: away`, chapter 12)

Whoever walked away in chapter 11 plays the Jedi's own missions from here, as Six. Each has its own entry in `data/campaign-six.js` (`when: { wall: 'away' }`) and its own mission made from the Jedi's; `G.storyHero` stays `six`, so nothing marked for the Jedi's story fires by itself. The Knight (your own Jedi's look) fights beside you.

| Part | What it does | Where |
| --- | --- | --- |
| The road | up to the dyke before it is light. A lit blade is shot at and the way is lost; put it out and walk | `ROAD`, `game/door-six.js` |
| General Kast | a blade at your throat, and one question | `data/door-six.js` |
| The morning | the dyke, the tone, the charge and the walker, as the Jedi plays them (`game/open-door.js`), in other words | `doorSix()` |
| The fire | what is left of the night after it, and the trade | `FIRE`, `game/side-trade.js` |

**The trade** (`crossOver`): each of Six's own powers in hand becomes its partner from `data/force-sides.js` on the same key, at the same mastery. What both sides have stays. A power never chosen is not handed out. `G.story.side` is `light` from then on, in the save, and it goes one way for that story; home and the other modes keep what Six has always had (`crossedOver`). Skipping the fire makes the trade too. A co-op guest keeps their own.

Must stay true: Kast has gone to Kesh by the morning; nobody calls the Knight he or she; Six says where the nine are, and that Six left them there; nobody here forgives anybody.

Test: `npm run smoke:door-six`, which also checks that the Jedi's own Open Door is as it was.

### The switch: Return to Jedha, as Six (`wall: away`, chapter 13)

The Jedi's night at the burned temple, from the side that told them about the gate. Ilsa and the Knight are with you (`data/jedha-six.js`, `game/jedha-six.js`).

| Part | What it does | Where |
| --- | --- | --- |
| The steps | Ilsa is waiting. Both of you left nine children behind, and she says it first | `AGAIN` |
| The seals and the dais | as the Jedi plays them, in other words | `jedhaSix()` |
| Nine lamps | the echo at the gate reaches for a lamp at a time. The more are out, the less a blow does to it. Get to the one it reaches for and it is wide open; stand at a dark one and it lights again | `LAMPS`, `game/twists/ninelamps.js` |
| The window | the gate is open, and somebody on the other side has left a light on | `jedhawindow` |

Must stay true: Ilsa left the academy the morning of the dock and had told Harl she would be back; the nine are on Exegol and don't know that Six is coming; nobody says where Exegol is.

Test: `npm run smoke:jedha-six`.

### The switch: Spearhead, as Six (`wall: away`, chapter 14)

The Jedi's battle on the road to the Citadel, with two parts of its own round it. How such a part goes (who stands where, the walk up, the scene) is `game/crossed.js`, for this chapter and the two after it.

| Part | What it does | Where |
| --- | --- | --- |
| The list | the hour before. Commander Sexton puts Six down on his, so that he can count everybody back | `LIST`, `data/spearhead-six.js` |
| The line, the gate and the rise | as the Jedi plays them | the mission's own `phases` |
| The red blade | the gate is yours. Choice `blade`: leave it `red`, or make it `white` | `RED`, `game/spearhead-six.js` |

A healed blade is white from then on in this story (`healedBlade`, `player/helpers.js`) and nowhere else. Must stay true: the nine followed the red one through the ash, so there is a good reason to leave it; neither answer is called the good one.

Test: `npm run smoke:spearhead-six`.

### The switch: Vael's Chains, as Six (`wall: away`, chapter 15)

The Jedi's chapter in the Citadel, with two parts of its own (`data/chains-six.js`).

| Part | What it does | Where |
| --- | --- | --- |
| The last chain | Vael can nearly stand, and knows how many marks there are on the wall | `FREED` |
| The nine | at the gate, once everybody is out. Six left them without a word and they have been counting. What became of the blade is seen here | `COUNTED` |

Must stay true: it has been nineteen nights since Six walked away; Vael got as far as the yard; nobody forgives anybody.

Test: `npm run smoke:chains-six`.

### The switch: Throne of Exegol, as Six (`wall: away`, chapter 16)

The last of Vexis's guard, a word with Vael and the Knight at the foot of the steps (`FOOT`, `data/throne-six.js`), and then the whole of the Vexis fight. What becomes of him is asked over him on his knees, as choice `vexis` (`fateChoice`, `game/campaign.js`): `vael` takes him back to the cell, `ended` ends him.

Must stay true: Vexis came for Six and stood outside for twenty-seven nights first; what he says about Vael is right, and Vael says so; what is under the throne is not spoken of here.

Test: `npm run smoke:throne-six`.

### The switch: how it ends (`wall: away`, by what became of Vexis)

One short place by the choice `vexis`, with EPILOGUE for a number. Then the last page, which every road of Six's story now has (`data/crossed-ends.js`, `game/crossed-ends.js`).

| Chapter | When | What happens |
| --- | --- | --- |
| `thirty-nights` | `vexis: vael` | the cell under the temple, on the thirtieth night. Light the lamp before it is dark, and sit down |
| `other-side` | `vexis: ended` | the back of the farmhouse, some weeks later. Vael has written the names out again, with a line through one |

Must stay true: neither is the good one; what Six was called before is never said, only that there was a name.

Test: `npm run smoke:crossed-ends`.

### The Knight's crossing (`cross: went`)

The same switch from the other side. On the dock, after what becomes of Ilsa, the comm on her wrist goes and Darth Vexis asks for the Knight in her place, so that Vael lives (`data/dock.js` CROSS, `game/dock-cross.js`). **Stay** and the story is as it always was. **Go** and the rest of it is the road through the Citadel, with Six beside the Knight (`data/knight-road.js`).

| Chapter | Is | What is the Knight's own in it |
| --- | --- | --- |
| `knight-stays` | `whoever-stays` | nobody puts them in chains, and nine children ask who they are |
| `knight-ships` | `black-ships` | two of them hold the gate; Vexis asks why there is still a Jedi in his yard |
| `knight-nights` | `twenty-seven-nights` | Six can't draw the marks, so the Knight does; Six asks him why, and the Knight asks the rest |
| `knight-middle` | `middle-road` | Six leads the nine; one of the two ditches is the Knight's own side; Kast offers the way home |
| `knight-chair` | `empty-chair` | Tarn has taken Vael home, and the voice has something kind to say about that |
| `knight-hall` / `knight-steps` | (`chair: sat` / `broke`) | how it ends: Vael comes in at the open door; or Tarn, on the temple steps (`data/knight-ends.js`) |

How it works: each of the first five is Six's own mission with the Knight's words, places and lenses laid over it (`told()`), and `tells` on the mission names the one whose game file plays it. So a change to one of Six's chapters is a change to the Knight's as well: run both plays of its test. What a chapter's data leaves out is Six's.

The trade goes the other way (`crossOver('dark')`), the first time one of these chapters begins. The blade stays blue. A choice with `when` is only asked of whoever gave those answers.

In a party everybody is asked on the dock (Caleb's pick, 2027-01-01), and everybody goes: the host's Jedi is the one who changes sides, and the guests come along as who they are. What is said differently then is `together` on the choice and `party` in `data/dock.js` CROSS.

Must stay true: the Knight turned on nobody, and isn't turned in a night; they wouldn't let go of somebody, for the second time. Nobody calls either answer the right one, and nobody forgives anybody. Six stays with the nine, and the Knight goes back up. Nobody knows if Vexis is dead, so he isn't asked about at the end.

Tests: `ONLY=knight` of `smoke:whoever-stays`, `smoke:black-ships`, `smoke:twenty-seven`, `smoke:middle-road` and `smoke:empty-chair`; `smoke:knight-ends`; `ONLY=dock npm run smoke:ilsa`.

### Crossed Out in a party (`game/chapter-wire.js`)

Chapters 12 to 16, the five for whoever walked away, every ending and the Knight's road are played as host and guests. The host's answers move the story. A guest keeps their own hero, powers, side and save (`G.storyLed`).

- A chapter's file says once what there is to know of its field (`shareChapter`), and calls `share(dt, def, i)` from its own update. The host tells it, a guest's copy is put right by it, and `following()` is true on a guest's screen. Its update also runs for guests: `updateMissionGuest` in `game/mission.js`.
- Nothing that hurts is sent as a hit. A volley, a ring or a shot is told, and each screen judges its own hero.
- Anything that counts who is near (the line, the lamp, One's eyes, the ship's light) asks `heroes()`, so a guest counts. Only the host's own blade holds the story up; a guest's lit blade is shot at on the guest's screen.
- A hold that has no end asks `workAny`: a guest's hands are as good as the host's.
- A choice inside a scene goes through `sceneAnswer` (`game/scene-choice.js`): two keys alone, the vote cards in a party, and a guest's screen never answers for the story.
- A scene needs a place for each guest (`party`, three of them, out of the shots and two metres from anybody); one without gets them stood well back (`partySpot`, `game/in-hand.js`).
- A new chapter here needs its update in `updateMissionGuest`, a `shareChapter`, and a play in `npm run smoke:coop-six`.

### Either side, anywhere (`game/side-pick.js`)

Whoever has finished a story in which they changed sides can take either half of each pair into every mode but a story of their own: WHOSE POWERS on the profile (`ui/side-tile.js`), kept there as `side`, one for the Jedi and one for Six. Act IV counts as everywhere else. A run that has one half in hand goes on with that side. Nothing on the profile says so before it is earned.

What decides which half is handed out is one function, `sithStore()` in `data/force-sides.js`.

Test: `npm run smoke:side-pick`.

### Act IV, for Six

Six plays it as the other three do. What is their own: the words of the chapter under the throne, the last line, and a fourth card in the recap once their story is over (`sixEnd()` in `game/gate.js` reads how). A hero's words in `data/campaign-gate.js` that have a `six` are said to Six; the rest are the Jedi's. Finishing Six's story opens Act IV, as any other does.
