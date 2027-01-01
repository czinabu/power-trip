# State machines

Where the game keeps "what is going on right now", which of those are written down as real state machines, and
which are still plain flags. Read this before adding a mode, a screen, a phase or a flag that means "we are in X".

## The rule

- **A screen or a level phase is only ever set through `setScreen` / `setPhase`** (`src/game/run-state.js`). Never
  assign `G.mode` or `shared.levelPhase` directly. Reading them is fine, anywhere.
- A new state or a new move goes in the table first (`SCREENS`, `PHASES`), with its one-line `doc`.
- A move the table doesn't know is still made (nothing blocks play), warns once in the console, and lands in
  `GAME.run.illegal`. The main smoke test (`npm run smoke`) fails on any.

## Looking at it live

In the browser console, or from a smoke test's `page.evaluate`:

| Call | Gives |
| --- | --- |
| `GAME.run.now()` | `{ screen, kind, phase, phaseT, holds, chapter, guest, origin, pick, resumable }` |
| `GAME.run.trace` | the last 60 moves of both machines, each with why, game time and run kind |
| `GAME.run.illegal` | the moves no table allows |
| `GAME.run.holds()` | which overlays hold the sim right now |
| `GAME.run.SCREENS`, `PHASES`, `KINDS`, `HOLDS` | the tables, with their docs |

## Explicit machines (`src/game/run-state.js`)

### Screen: `G.mode`

```
menu ──launch──▶ play ──hero fell──▶ dead ──retry──▶ play
  ▲                │                   │
  │                ├──run won──▶ victory ──play again──▶ play
  └──quit / hub────┴───────────────────┴──────────────▶ menu
```

Going to the hub from a run passes through `menu` and launches again (`ui/menus.js goTemple`).

### Level phase: `shared.levelPhase` (clock: `shared.phaseT`)

```
            ┌────────────────────────────┐
            ▼                            │ wave cleared
(enter) ─▶ between ──phaseT runs out──▶ fighting ──last wave, boss due──▶ bossfight
                                         │  │                               │
                     old level run ◀─────┘  └──chapter's last wave──┐       │
                           │                                        ▼       ▼
                           ▼                               aftermath ─▶ chapterdone
                        travel ◀──────────upgrade page────────────────────┘
                           │
                           ▼
                         idle ──(enter: the next chapter or level)
```

`hub`, `zone`, `training`, `mission` and `sandbox` are one-phase modes: they run their own steps, and leave only when
the next level starts. A mission that is a campaign chapter closes like one (`mission → aftermath | chapterdone`).

What a chapter's close shows, in order (each step waits for the one before it, in `aftermath` and `chapterdone` alike):

1. **Its closing words** (`lines.clear`): the first speaker's on the Chapter complete card, the rest said aloud
   (`clearWords` in `src/game/story.js`). Every line is shown once. What the fight was still holding back is not said over
   them: it goes to the story log.
2. **Its choice**, if the story asks one here (`askAtClose` in `src/game/campaign.js`). `shared.askFirst` holds the choice's
   id until it is made, and everything below waits for it.
   A scene can come before its card (`BEFORE_CHOICE`, the open Ledger: `src/game/pages.js`; in the Jedi's story the saber ceremony and the
   knighting come before that, `knightFirst()` in `src/game/knighting.js`), or be how it is answered, before
   the chapter has closed at all (`sceneChoice`, the dock: `src/game/dock.js`).
   One marked `late: true` isn't asked here at all: `nextChapter` puts it on a card of its own, after everything below and before the next
   chapter's card.
   (In the Mandalorian's story, what Rook left in a place comes next: `src/game/trail.js`, `docs/story-in-play.md`.)
3. **The walk** (`aftermath` only): the marker and its exchange, which can answer the choice (`src/data/calm.js`).
4. **What it hands over**, one at a time, never over a line that is still being said. First what the story itself leaves:
   the chapter's keepsake (`src/game/keepsakes.js`, whose card is worded by the choice just made) and, for a Jedi guest,
   once, the saber ceremony (`src/game/ceremony.js`; the host's came before the choice), a scene that takes its turn in the same line as the cards (`play` in
   `src/ui/ability-card.js`). Then new powers, forms and guns.
5. **Its quiet scene**, in nine chapters (`src/game/quiet.js`, words in `src/data/quiet.js`): `quietFirst()` in `src/game/flow.js` holds
   `chapterdone` until it is over, and leaves the screen dark. `G.quietDone` says it was seen, and is kept with the run.
6. **The upgrade page, and the road on.**
7. **Home**, for the Jedi's chapters listed in `src/data/way-home.js` (see below). Every other chapter goes on to the next one's card.

### Home between missions (`src/game/go-home.js`)

`nextChapter` asks `homeDue` after a late choice and before Act II's pick. If the chapter ends at home, the run is kept as it stands and the
hub comes up on the landing platform (`story-home` in `src/ui/menus.js`), with the guide's word for that chapter and the last step of the
questline leading to the marked spot (the station `depart`). One press there goes straight to the next briefing. `G.homeDone` says the trip was
made; it is saved as the run's `home`, so picking the run up goes on (`resumeFromHome`) and never back to the close.

- **Straight on, no trip:** a mission into its trial, cliffhangers, everything before there is a temple to go to, any chapter not in the table.
- **Asked aboard the ship:** a mission that could end at home ends with her climbing away, and you say where to: home, or straight on (`game/ship-trips.js`, `docs/flight.md`). The first way home is not asked about. **A party** goes straight on; the host can go home from the card.
- **Every trip shows something new:** people in `src/data/home-folk.js` (add stages at the end of a list, never in the middle) and news. The
  newest step comes first. A new trip for another hero is a new entry in the table.

![Landing at home before Mustafar: Vael is packed and waiting](screenshots/go-home.jpg)

`npm run smoke:go-home` makes every trip (`ONLY=first,trips,again,coop`, `SHOTS=dir`).

A mission whose way on has an `into` (the Jedi's refuge, prison moon and Hoth) **goes straight into its trial** from step 3
(`src/game/run-in.js`): whoever gives it walks up to you, with no marker, no step 4 and no chapter card, and the duel's entrance is the next thing on the screen. What step 4 would have
handed over waits for the trial's own close. `npm run smoke:runin` checks it, and `npm run smoke:coop-runin` checks it for two.

`npm run smoke:closes` plays every mission chapter of every story to its end and checks this.

A story's **end** starts at `campaignWon` (`src/game/campaign.js`), with the screen still `play` and the phase still `bossfight`: the
last words, then either a scene (`epilogue`) or a way home the player walks (`src/game/homecoming.js`: `WALK → AT_THRONE → CUT →
AT_FORGE → DONE`, states of its own), then the story's last card and the keepsake it leaves (`lastKeepsakes`), and only then the `victory` screen.

Two kinds of move skip the table on purpose, and say so in the trace:

- `enter`: a level starts (`startLevel`), a boss checkpoint is retried, or a save puts a closed chapter back.
- `sync`: a co-op guest takes the host's phase, or a host leaving hands this browser the fight.

### Run kind: derived, not stored

`runKind()` names the mode being played from the flags, first match wins:
`hub → zone → training → mission → sandbox → survival → campaign`. The flags are **not** exclusive (a campaign
chapter can be a mission; a zone flies a mission's kit), which is why the order matters. `homePhase()` is the phase a
level of that kind starts in.

A kind can be marked `earns: false` (today: `training`). `runEarns()` is false there, and every progression hook checks
it: run XP, profile rank XP, form/power/gun mastery, the best form and gun ranks, duel wins, best scores. A new hook that
pays out progression should check `runEarns()` too, so practice never counts. The training's own lesson ticks still count.

Co-op has its own one-letter kind for the wire (`net/foes.js runKind`: `z e c m`), which answers a different
question ("is this a run a guest can follow?"). Keep the two apart.

### Holds: listed, still flags

`HOLDS` names every overlay that stops or owns the fight (`paused`, `photo` ([photo-mode.md](photo-mode.md)), `skillSelect`, `cutscene`, `cardUp`, `sbMenu`,
`sbPlan`, `flying` ([flight.md](flight.md)), `calm`) and who owns it. They are still booleans on `G`.

### Flying the ship: its own small table

`src/flight/flight.js PHASES`: `lift` to `rise` to `fly` when she takes off from a world (or `lift` straight to `fly`,
skipped), then `fly` to `spool` to `tunnel` to `out` and back to `fly`. Only its `go(to)` moves it, and a
move the table doesn't list throws. `G.mode` stays `play` and `G.hub` stays set the whole time: `G.flying` is the hold.
A fight in space (`src/flight/fight.js NEXT`) is one more, inside `fly`: `wait` to `on`, then `wait`, `won` or `lost`.

### Launch: what BEGIN starts (`ui/menus.js LAUNCH`)

One row per `G.modeSel` (`temple`, `zone`, `campaign`, `gate`, `mission`, `endless`, `training`, `sandbox`), each with
`locked()` (BEGIN falls back to the campaign), `start()` and, where a co-op guest starts differently, `join()`. A new
mode is a new row. RETRY (after a fall) and RESTART pick by the run's kind and are still chains, next to it.

### Run origin: derived (`runOrigin()`)

`menu | hub | party`, read off `G.fromHub` and `G.partyRun` (`ORIGINS` in `run-state.js`). It decides whether a run's
pause and end screens offer RETURN TO the hub. `goHome()` clears it, so anything that uses `goHome()` as a reset on
the way into another run must put it back (RETURN TO STORY from training does).

**Every run under way keeps its place.** A hero can be partway through their own story and Act IV at once. A slot holds one run, so the
autosave carries all of them in `kept`, one for each hero's story and each hero's Act IV (`game/saved-runs.js` `keptRuns`, written by
`game/saves.js` `keepRuns`). `gateRun()` is the hero's Act IV run and `gateNext()` says whether it was played after their story, which
is what CONTINUE and the hub's tables go by. When a host goes home, the guests in their run are called along, however they joined
(`game/hub.js` `hubcall`).

## Already explicit elsewhere

- **Enemy AI**: `e.state` strings (`chase`, `think`, `windup`, `recover`…), `enemies/ai.js`, documented in
  `docs/enemy-ai.md`.
- **Bosses**: `boss.state` (`boss/boss.js`), and the duellist bosses on the same AI (`boss/finale.js`).
- **A final boss's end** (`boss/last-blow.js`): `fall → wait → blow → fell`, or `wait → spare`, then `over`. While he kneels
  `shared.lastBlow` is set and he is out of the fight (`e.converted`, `e.beaten`), but the level or the duel isn't over yet:
  ask `shared.lastBlow` before you treat an empty field as a won one. `GAME.lastBlowState()` prints it,
  `GAME.lastBlow('strike' | 'spare')` ends it, and `npm run smoke:lastblow` plays every boss through it. The blow that puts him on
  his knees drives him back out of reach of a blade at rest, and nobody comes nearer while a shot of it is up or he waits
  (`boss/stand-clear.js`): a new staged shot of a boss and a hero goes through its `cutClear`, which stands the hero clear of him and
  has the picture open on a still pose, on `'guard'` or with the blade `'low'` (for a shot in which he has an arm out).
- **A test's end, the held strike** (`game/held-strike.js`, numbers in `data/held-strike.js`): `sink → come → swing → hold`, then `ask → lower`
  or `strike → fell` where the story asks, and `give → lower` where it doesn't. The foe (`test: true` on the mission's duel) is alive on one
  health with `e.state === 'held'`, and `shared.heldStrike` is set from the winning blow until the blade is down. `GAME.heldState()` prints it,
  and `npm run smoke:held` plays it for every hero and saber form (`smoke:coop-held` for two).
- **Darth Vexis's own fight** (`boss/vexis-finale.js`): each great pillar is `up → crack → tip → down`, with `rise` and `sink` for
  the four he brings himself (`GAME.vexisRoom.roomPillars()`); his last storm is `gone → wind → pour → back`, and he is beaten, or
  `pour → spent`, and the fight goes on (`GAME.vexisStorm.stormInfo()`). `npm run smoke:vexis` and `smoke:coop-vexis` play them.
- **The Marshal's own fight** (`boss/marshal-finale.js`): his last order (`boss/marshal-order.js`) is `wind → hold → volley`, and he is
  beaten, or `hold → spent`, and the fight goes on (`GAME.orderInfo()`). A squadmate it holds has `a.held` and `a.turn`; you free him
  by standing with him. With no squad beside you he makes his older last stand. `npm run smoke:marshal` and `smoke:coop-marshal` play it.
- **Darth Kharel's own fight** (`boss/kharel-finale.js`): the gate he opens (`boss/kharel-gate.js`) is `gone → wind → pull → taken → hung`, and he
  is beaten, or `pull → spent`, and the fight goes on (`GAME.gateInfo()`). His chains aren't foes: what this hero does to them is looked for
  in `strikes()` there, and a blast of a hero's tells it with `shared.blasted(pos, radius)`. Where there is no clear run of floor for a gate he
  makes his older last stand. `npm run smoke:kharel` (`maps` for every map) and `smoke:coop-kharel` play it.
- **The Iron Magistrate's own fight** (`boss/magistrate-finale.js`): once, at the last of his bar, he burns the floor and flies (`boss/magistrate-sky.js`):
  `burn → round ⇄ tell → run → climb` in the air, then `fall → down → up → round` the first time he is brought down and `fall → end → hung` the second,
  or `spent` when his fuel is gone. One count brings him down: the cord (`shared.cordAt`: X for a Mandalorian, a Jedi's Pull) or whatever lands on
  him up there. With no room to fly (`half` in `data/magistrate-sky.js`) he makes his older last charge. `npm run smoke:magistrate` (`maps` for
  every map) and `smoke:coop-magistrate` play it.
- **A phase turn's staged shot** (`boss/turn-shot.js`): for any final boss whose `beat` has `clear: true`.
- **Missions**: an objective index and per-objective kinds (`game/mission.js missionState()`), data in
  `data/missions.js`.
- **Training**: step list (`game/tutorial.js`, `data/tutorial.js`).
- **Cutscenes**: shot list with a cursor (`game/cutscene.js`).

## Still implicit (the audit)

Ordered by how much trouble they can cause. None of these were changed.

| # | Machine | Lives in | Why it is fragile |
| --- | --- | --- | --- |
| 1 | **Retry and restart** | `ui/menus.js` `beginPlay` (dead branch) and `restartRun` | Two more chains over the run-kind flags, in different orders. The launch itself is a table now. |
| 2 | **The run waiting on the menu** | `G.resumeRun`, written in 12 places over 5 files, plus `parked` and `latestRun` in `game/saved-runs.js` | `resumeRun()` uses the run up as it begins, and every way back to the menu must put one back (`followHero`). A route that forgets leaves no CONTINUE. |
| 3 | **Where a run came from, and the way home** | `G.fromHub`, `G.partyRun`, `G.hubArrive`, `G.hubWing`, `G.modeSel === 'temple'` | The RETURN TO button shows for a run with `G.fromHub`, and for any chapter of a story that isn't a co-op guest's (`ownChapter`). `goHome` clears `fromHub`; `leaveHub`, `followHostRun` set it. Now named by `runOrigin()`, still two flags. |
| 4 | **Co-op role in a run** | `net.role`, `net.status`, `G.coopGuest` (11 writes, 6 files), `G.coopWasGuest` (9), `G.coopJoin` (8) | Three booleans encode solo / joining / following / fell out of the host's fight / host. The "back in the host's fight" check re-derives the run kind by hand. |
| 5 | **Overlays** | `G.paused` (21 writes), `G.skillSelect` (29 writes, 14 files), `G.cardUp` (10), `G.sbMenu`, `G.sbPlan`, plus `setOverlayState` and the menu step in `ui/menus.js` | Many screens each flip the same flags; closing one can unfreeze under another. `HOLDS` lists them now, nothing owns them yet. |
| 6 | **Campaign position** | `G.chapter`, `G.chapterClosed`, `G.checkpoint`, `G.actTwo`, `G.storyHero`, `G.ngPlus`, `G.ngNext` | The save's `closed` flag and `G.chapterClosed` say the same thing in two places. |
| 7 | **What is unlocked in this run** | `G.unlocked`, `G.waveTotal`, story progress, per-mode gates (`game/sandbox-unlocks.js`, `game/zone-gate.js`, `game/locks.js`) | Each mode decides its own kit from a different source. |
| 8 | **Hub welcome and news** | `W` in `game/hub-welcome.js` (`home`, `wait`, `Q`), what is left to do in `game/hub-quests.js` (saved) | `welcomeArrive` runs on every wing load; `W.home` tells arriving at the hub from walking through a door. A real run starting closes the starter questline, practice doesn't. |

### How the reported bugs map onto these

Leads only: none of these were reproduced or fixed here.

- *A campaign that can't be resumed* → #2. Look for a way back to the menu that doesn't end in `followHero()`, and
  for a start that sets `G.resumeRun = null` without a save behind it.
- *Mission runs with no route back to the temple* → #3. One cause found and fixed: RETURN TO STORY from the training
  grounds went through `goHome()`, which cleared `G.fromHub`, so a campaign started at a hub lost its way back after a
  training detour. Other causes may remain.
- *Side missions granting locked abilities* → #7.
- *A screen popping up on scene changes in the Mando hub* → #8.

### Suggested order for the next passes

1. **Retry and restart** (#1) as rows on the run kinds, beside `LAUNCH`.
2. **Run origin** (#3) as one stored value set by the launcher, in place of the two flags.
3. **The waiting run** (#2) behind `takeRun()` / `offerRun()` in `game/saves.js`, so no caller touches `G.resumeRun`.
4. **Co-op role** (#4) as `coopRole(): 'solo' | 'host' | 'joining' | 'guest' | 'dropped'`.
5. **Overlays** (#5) as a stack, so closing one screen can't unfreeze another.
