# Hero UI

The UI wears the look of the hero being played. The full proposal, with mockups, is the "Hero UI Direction" doc
in the project files (`hero-ui/hero-ui-direction.html`).

## How it works

- `player/hero.js` sets `data-hero="jedi|mando|trooper"` on `<body>` whenever the hero changes, in every mode and on
  each co-op screen for its own hero. Cards built for one hero (the chapter card) also carry `.hero-<id>`.
- `styles/heroes/tokens.css` fills the `--hx-*` tokens per hero (and a neutral "house" set on `:root`).
  Components read only these tokens, so a new surface works for every hero.
- `styles/heroes/ink.css` holds the rules every hero shares. Area files: `tracker.css` (objectives, HOLD O, the run
  line), `briefing.css` (chapter card, lesson board), `screens.css` (pause, results), `profile.css` (the profile page,
  which wears the look of the hero tab it shows), `mastery.css` (the Jedi's FORMS & MASTERY and the gunners' ARMORY,
  laid out like the profile: who you are on the left, a grid of tiles, one thing's detail beside it in short tabs; the
  parts they share are in `ui/mastery-kit.js`), `meditation.css` (the Jedi's meditation after learning a form, in
  the same holocron parts), `menus.css` (settings, controls, load / save, save files, co-op, codex,
  roadmap, the sandbox panel and battle setup, the confirms, and the title screen).
- Menus: inside a menu the old tokens (`--ink`, `--accent`, `--edge`, ...) point at the hero's `--hx-*` ones, so the
  older rules recolour on their own; `menus.css` then paints only (no sizes or layout), so phones and the pad ring keep
  working. A new panel joins by adding its id to the selector lists there. The title screen wears the hero on the stand
  (the last one picked); the POWER TRIP logo keeps the house look. The loading screen (`styles/boot.css`)
  shows all three heroes on the first load, and into a mode only the one being played, over a bar of their own. They are
  the player's own heroes: `src/ui/portrait.js` takes a picture of each in the look they wear whenever it changes, lit by
  `src/ui/portrait-art.js` (`tools/shots/boot-art.mjs` takes the set pictures with it too). A hero
  nobody has dressed yet, or a browser that can't keep a picture, shows the set one. Check with `npm run smoke:portrait`.

## The looks

| Hero | Materials | Display face | Accent |
| --- | --- | --- | --- |
| Jedi | holocron page: night blue, gold double hairline, diamond studs | Cinzel | gold; saber blue for what is live |
| Mandalorian | beskar plate: brushed charcoal, chamfered corners, ember top strip | Georgia, wide-spaced caps | ember orange |
| Trooper | orders readout: matte black, hazard stripe; story lines on the tan field file | IBM Plex Mono | hazard amber |

## Shared rules

1. **Ink the edges.** Panels, bars and buttons get the models' outline colour (`--hx-ink`, 2px). Flat fills or one
   hard highlight band. No backdrop blur, no glossy gradients.
2. **Snap, don't float.** Short stepped animations (`steps()`), then hold.
3. **Shout once per screen.** One display face for titles; reading text stays Barlow.
4. **Shared meaning colours.** Health, danger, ally, enemy and the objective marker are the same for every hero.
5. **No left rails, no pills.** Each hero has its own frame and button shape. Also never: a coloured stripe down one side of a
   box, a tiny spaced-out label over a title (labels are 11px or more, at most `.04em` apart), a box inside a box, or a paragraph
   that says what the page already shows.
6. **Readable first.** 4.5:1 for reading text, nothing under 12px in the HUD at 720p, the controller focus ring in
   the hero's colour (`.padfocus`). Lay a HUD piece out in the px of a 720p screen and add its id to the `zoom:var(--ui)`
   list in `styles/readable.css`: it then grows with the screen and with Settings · SCREEN TEXT (`ui/readability.js`).
   JS that places such a box in screen px divides by `uiScale()`.
7. **Keep the fight visible.** The centre stays clear. In a fight (`body.hx-fight`, `ui/hud.js`) the objective
   tracker keeps only the objective in hand. No hero frame is bigger than the piece it replaced.
8. **Up while it matters.** `ui/hud-show.js` decides what shows: vitals go when full and quiet, powers and weapons outside a
   fight, XP shows as it is earned, one button hint at a time until learned; HOLD O brings it all back. A new
   HUD piece gets its rule there. Settings · SCREEN ELEMENTS picks SMART, FULL or MINIMAL.
   With nobody right on you HOLD O also turns the view to the objective (`src/game/look.js`, `body.looking`): the card shrinks to what
   and how far, and whatever sits in the middle or marks an aim steps aside.
   **Quiet by default** (`body.hv-quiet`, `styles/quiet.css`): SMART and MINIMAL draw the HUD with no panels and no labels. The
   hero frames below are what FULL and HOLD O show, and what the menus wear. Before a new piece goes on screen, ask:
   - *Would the player do something different in the next few seconds for knowing it?* If not, it belongs under HOLD O.
   - *Does something else on screen already say it?* One thing points the way (the mark in the world on a mission, the
     compass in a hub, the corner map in an open zone), and an objective is announced, then tracked, never both at once.
   - *Is it a name for something the player already knows?* Show it the first few times (`powerUsed`), then only the icon.
9. **Subtitles** go through `ui/subtitles.js`: two short rows at most, a long line in pieces with its words unchanged, never
   italic. In a story scene they sit beside the head of whoever says them (beside the hero's wrist for a voice on the
   comlink), with no box, never over a face, and in the lower bar only when there is no room or nobody to put them by
   (`ui/scene-say.js`, `game/say-place.js`; the player can choose the bar, STORY CAPTIONS in Settings). A scene that builds
   its own figure calls `joinCast` so its words find it. In play they are on a dark plate, low and clear of the corners.
   *Where the voice is* shows by the name (`game/voice-from.js`, words and exceptions in `data/voice-from.js`): somebody
   near you has no mark, somebody on the comlink a small comlink with a click of the comm, Vexis, Kharel and the Cantor
   from afar the Force's. The word goes with it the first time per speaker in a chapter only. It is worked out from who
   stands on the field, so a new line needs nothing; `from: 'here'` or `'comm'` on a line overrules it. A line on the
   comlink must not see or hear what only somebody on the spot could.
10. **One pop-up at a time.** Every corner note goes through `ui/popups.js`: one on screen at a time, a banner cuts
   in first, foe tips next, rewards (skill points, masteries, unlocks, codex) wait for a lull and repeats merge.
   New pop-ups should use `pushPopup` (or `upToast`), never put their own element up directly.
11. **At home, the questline** (`#questline`, `ui/questline.js`, `styles/heroes/questline.css`): what there is to do in a hub, top right,
   as studs on one drawn line, no panel. First the starter questline (`data/hub-welcome.js` `tour`: a few stations, then the first
   run, which closes it), then whatever the story has newly opened (`data/hub-news.js`, `data/hub-growth.js`), three at most, each
   until the hero has been to it. It opens as a step comes up and folds to the step in hand after a few seconds. The studs are the
   hero's own (temple diamonds, beskar ingots, the squares of an order sheet). A new kind of news needs a `task`: a short line,
   a verb first, in sentence case. `game/hub-quests.js` keeps the list per save file; test: `npm run smoke:welcome`.

## The tree keeps its secrets

A card on a hero's tree that is too far off to plan for is an empty, dark circle: no name, no picture, and pointing at it says only
what opens it. FOUNDATION and DISCIPLINE are always named, so the next step can be planned. Blank are the capstones until they can be
trained, a rank's card more than one rank ahead, and the light and dark cards until you lean that way, when that side names itself. A
card lights up as its name comes, and keeps it. A card closed by a choice is crossed out; one that only waits says what for (`shut`
and `waits` in `data/skills.js`). The rule is `isBlank` in `ui/profile-ui.js`, the same at a chapter's close and on the PROFILE.
Test: `npm run smoke:tree-names`.

A story run carries two capstones at most: one once Act II is done, a second after Spearhead (`CAPSTONES` in `data/skills.js`,
`capstoneWait` in `game/progression.js`). The card says which of the two it waits for. Survival has no limit.

![The Force Tree in Act II, its capstones and THE PATH still blank](screenshots/tree-blanks.jpg)

## Light or dark, at once

The moment a choice or a deed counts for light or dark, `ui/side-mark.js` says which: one word in the hero's own terms, over the
profile's meter with the mark sliding to where they stand now, and a sound. A choice also tints the edges of the screen; a foe spared or struck
down gets a small, short one. Anything new that moves the meter goes through `moveMeter`
(`game/alignment.js`) and gets it for free. Test: `npm run smoke:alignment`.

![The answer, light and dark, for each hero](screenshots/side-mark.jpg)

Before the answer, every option that moves the meter carries the same word (`sideTag`), on the cards, on the two plates of a
choice made in a scene or over a beaten boss, and on SPARE. One that moves nothing (practice, a boss outside his story) has none.
The plates (`ui/two-ways.js`) also say what each does, and a scene says what is at stake above them: `stake` on the choice and
`short` on the option, in the hero's campaign file. Neither gives away what comes of it later. Tests: `smoke:lastblow`, `smoke:coop-choice`.

![Before the answer, for each hero](screenshots/side-tags.jpg)

## The side you lean to, on the hero

The further the meter goes, the more of it shows on the hero. The Jedi's comes off
their own body (`fx/lean-aurora.js`: one mesh, one draw, worked out from the bones, so it follows every limb through every pose). In the
light they are a beacon: a thin, pale haze with soft rays that flow out from the chest. In the dark they are a shadow: their own clothes
darken, and darkness clings to the limbs and pulls off them in tongues, upward and behind as they move. It is meant to be felt more than
seen: never a line round the body, never vivid, never sparkling, and a foe behind it must still show. The
Mandalorian and the trooper, who have no Force, wear theirs on their armour (a gleam that crosses clean plates, or soot with smouldering
edges and a red visor), which adds no draw. It flares with a power, a finishing move or a run of kills, and Force Level makes the Jedi's
stronger. `game/lean-aura.js` drives it for you, co-op partners and the menu's stand through `player/model/lean-look.js`. Every number is
in `data/lean-aura.js`; Settings · LIGHT AND DARK GLOW turns it off. Tests: `npm run smoke:alignment`, `smoke:coop-lean-aura`.

![The Jedi's aura, light and dark](screenshots/lean-aurora.jpg)

![Honour, mercy and ruthlessness on armour](screenshots/lean-aura.jpg)

## The menus

A mode card on the home screen is its name; the one pointed at (mouse, arrows or stick) says more in the same space, so its
line must fit on one row. CONTINUE always says where you were, a locked card always says LOCKED and what opens it when pointed
at, and a touch screen shows every line. The lesson board leads with the next lesson in full; the others are names, and the
one pointed at says what it teaches under the list. What the story hasn't taught is counted, never named.

One menu system, drawn three ways. `ui/menubar.js` owns the bar; `styles/heroes/home.css` owns the home screen's layout
and each hero's version of it.

- **Four tabs: PLAY, HERO, ONLINE, SYSTEM.** Every mode sits on PLAY in the open, CONTINUE first. No mode hides behind a group.
- **Pages have neighbours.** A page opened from HERO or SYSTEM turns the bar into a row of the pages beside it, with the
  way back at its left. Over the pause screen the same bar shows only the pages that belong there. A new page is one line in
  `PAGES` in `ui/menubar.js`; the bar, the keys and the controller follow.
- **The hero switch stays in view** under the stand, on every tab, and the whole menu changes with it.
- **The same moves everywhere.** Q / E or LB / RB turn tabs and pages, 1 2 3 or LT / RT pick the hero, the arrows or the
  stick move the ring, Enter or A selects, Esc or B goes back one step. The hints at the foot follow what is in hand.
- **The customizer is one window tall** (`ui/customizer.js`): four tabs of rows, what is locked folded behind a count, and RANDOMIZE,
  RESET, UNDO and DONE always in reach. The first tab comes in close on the head. Under the hero: TURNTABLE (off: they stand still, the
  ring goes, a drag or the pad's right stick still turns them; kept on the device, and the locker and forge follow it), CLOSE-UP
  (or the wheel) and the Jedi's SABER, put out at first so it hides nothing. LT / RT turn the tabs.
- `npm run smoke:menus` walks all of it as each hero.

### The place behind the hero

The hero on the home screen stands in a real place from the game (`src/data/home-view.js`): the temple steps in Tython's valley, the
covert's canyon, a landing platform on Kamino. By day it is day there; while the chapter CONTINUE would play is one of `DARK`, it is night.
A new chapter that is dark for a hero goes in that list.

- **The pictures are filmed from the game** (`src/assets/home/`: day, night, depth). Changed one of those places? Run `npm run build`,
  then `PW_CHROMIUM=<chromium> node tools/shots/home-views.mjs [heroes]`, and commit them. The depth picture bends the
  view into relief, so the slow drift of the camera shows near things pass far ones (`ui/home-view.js`).
- **The night is the day picture recoloured** (`dusk`), and `day` / `night` hold the lights on the hero, matched by eye to each.
- **Feet stay planted** (`standFeet` in `ui/showcase.js`): a pose says where it wants the feet, and they are put there level, held
  while the hips move, and moved only by a short step. A new stance on the stand sets `stance`; never turn the legs by hand after it.
- **The blade is turned to be seen from its side** (`faceBlade`): pointed at the lens it reads as a thick white tube.
- The turntable ring shows only while customizing. The benches and the drawn portraits keep the studio's lights.

### Settings, keys and what the player chose

- **A new setting** is a row in `index.html` on the tab it belongs to. Its `title` is the explanation shown beside the list
  (`ui/settings-tabs.js`); a row without one fails `npm run smoke:settings`. One that steps through choices is one
  `choiceRow()` (`ui/choice-row.js`), and RESET covers it. Its `sw_` key goes in `GLOBAL` in `engine/save-files.js`, so every save file shares it.
- **Keys can move.** The code still listens for the game's own keys; `engine/rebind.js` turns the player's into those. A new
  key is added to `data/key-binds.js` too. Never write a key on screen by hand: use `inputKeys('F')` (`engine/gamepad.js`),
  which says the player's own key or the controller's button.
- **Colours that mean foe, ally or danger** come from `MARKS` (`fx/marks-palette.js`) or `--mk-foe`, `--mk-ally`, `--mk-dodge` and `--mk-area`, never a fixed red.
- **A sound that warns the player** calls `caption(kind, pos)` where it plays; its words are in `ui/captions.js`.
- **Every spoken line** goes in the story log (`game/story-log.js`) from the voice strip and the scenes; nothing else to do.

### The panels at home

A hub's stations, the galaxy map, the helm, a zone's waystones and the duel ring share one panel (`ui/hub-cards.js`,
`styles/heroes/hub.css`, `galaxy.css`).

- **One frame, nothing framed inside it.** A row is an icon and a name. Related rows stand together under a short heading.
- **What a row is for is said once**, in the line at the panel's foot, for the row pointed at. A touch screen shows it under each name.
- **A station that leads to one page opens that page.** No list of one (`ONE_PAGE` in `ui/hub-ui.js`).
- **The map is the place itself** (`ui/hub-map.js`): each room photographed from straight above with its roof off
  (`src/assets/hub/`), to scale, joined at its doors, with you where you stand. After changing a room or adding one (it needs an
  entry in `data/hub.js`), run `npm run build && node tools/shots/hub-plans.mjs`. A room with no picture shows as a plain floor.
- **M at home is one room, close up** (`ui/area-map.js` `roomPanel`): the same photograph, large, with its stations and doors
  named on it, and a small plan of the hub beside it to look into the other rooms. Click in the room for a waypoint. In the temple
  that works in any joined room; elsewhere only in the room you are in, because the others are not loaded.
- `node tools/shots/hub-panels.mjs [outDir] [heroes]` takes a picture of every one (`PHONE=1` sideways, `PHONE=up` upright).

![The temple map before and after](screenshots/hub-map-before-after.jpg)
![Two stations before and after](screenshots/hub-stations-before-after.jpg)

## A chapter's briefing

The card before each story chapter (`game/campaign.js` `showCard`, `styles/heroes/chapter-brief.css`) answers a newcomer's questions
in order: where am I (the title and the place), why (one line, with who says it), what do I do (numbered steps), what do I get, BEGIN.

- **No boxes.** The words stand on a shade that is solid under them and clears to the right, where the place itself shows.
- **A reward says what it is.** Every power, form and gun a chapter hands over has an icon and a few plain words in
  `data/reward-words.js`; a new one without them fails `npm run smoke:payoff`.
- **Steps are the objectives' own titles**, in Title Case (`titled`), so a title should say what to do: verb first.
- **The key is on the button** (Space, or the pad's A), not in a line under it. Anything else about the act stays off the card.
- **There is always a way home.** Every chapter of every act, Act IV too, offers the hero's own hub beside BEGIN (not to a co-op
  guest). So does the pause screen partway through one, wherever the run was started; it says the chapter starts again.
  The Jedi's missions end there by themselves (`docs/state-machines.md`, "Home between missions").
- Check it with `node tools/shots/chapter-cards.mjs . <out dir> <tag>`, and the way home with `npm run smoke:way-home`.

![The briefing before and after](screenshots/chapter-brief.jpg)

## The results screen

`game/summary.js` lays it out, `ui/payoff-ui.js` fills in what was earned, `styles/heroes/payoff.css` draws it.

- **What you earned comes first**, the fight's numbers beside it (folded under one line where there is no room for two columns).
- **The reveal only holds things back.** The page is whole from the start, any key or click finishes it, and reduce motion skips it.
- **One main button, and it goes on:** NEXT MISSION, or the way home for a run from a hub (by itself after a count, unless
  something is pressed), or JOIN THE HOST for a co-op guest. The line above it names what it starts and what that pays.
- **A fall leads with the way back.** What beat you in one line (`game/readout.js` `beatenBy`, by codex name), RETRY, and
  the score, numbers and damage folded under THE FIGHT. The panels (settings, controls, codex...) wait behind MORE. Survival's
  end is a result as well, so its score and what it paid stay up.
- **Nothing is said twice.** What stands on the screen drops its corner note (`dropPopups`).

![A win that reached a rank and earned a part](screenshots/results-screen.jpg)
![The campaign's end, a defeat, a co-op guest and the mission cards](screenshots/results-more.jpg)

## What you earned

A rank, a part, a power or a keepsake takes the whole screen at a chapter's close: the words on the left, the thing itself large on
the right (`ui/ability-card.js`, `styles/heroes/rewards.css`).

![A rank for each hero, and a saber part](screenshots/reward-cards.jpg)

- **A rank shows your hero**, live, outside their home, wearing what the rank brings (`raiseStand` in `ui/showcase.js`). A look that hangs
  behind starts with their back to you. Dragging turns them.
- **The title comes first**, with no label over it. Under it: where you are on the climb and what comes next, one or two lines of story,
  then each gift as a picture, a name and a line.
- **WEAR IT NOW / FIT IT NOW** puts it on there and then, in every mode. A part that changes the fight says where to choose it instead.
- New words for a card go in its data (`rankCard` and `partCard` in `game/profile.js`, `data/ability-cards.js`). Leave out anything true of
  every card, such as "it stays yours in every mode".
- Look at a change with `npm run build && node tools/shots/reward-cards.mjs <out> jedi:knight mando:rally trooper:part.<row>.<id>`.

## Your team

A shared run's end tells each player what the others did best in it, with a THANK button on every friend's line
(`ui/commendations-ui.js`, `styles/heroes/commendations.css`; the words are in `data/commendations.js`).

- **It is about the person, not a score.** One line each, what was done *for* somebody first, and never the same line twice. No
  ranking, no count of thanks, nothing paid.
- **It stands where everybody has stopped already:** the results screen, a chapter's upgrade page, or the next chapter's card when
  there was nothing to upgrade. It never comes up in a fight, and never for a run played alone.
- **A thanks is one press and shows on every screen.** PROFILE > OVERVIEW keeps the last few a hero was given.

![What each player did, on the results screen, and the thanks a hero keeps](screenshots/your-team.jpg)

## The profile

`ui/profile-ui.js`, `styles/heroes/overview.css` (the top row and the OVERVIEW), `styles/heroes/profile.css` (the tree). Five pages: OVERVIEW,
the hero's TREE, MASTERS, PRIZES, KEEPSAKES. Whose profile it is stands at the right of the same row.

- **One page at a time, the full width.** Nothing stands beside every page, so nothing is said twice. A thing with a page of its own gets
  no block on the OVERVIEW: a dot on its tab says something new is there.
- **The OVERVIEW answers four questions**: what rank am I (every rank on one line, tap one for what it asks), what comes next, which way do
  I lean, what have I done. It fits a 1280x720 window without scrolling. Blocks stand side by side with a hairline between, never in boxes.
- **Light and dark cards live on the tree**, on its far branch. The meter counts them and SEE THE CARDS goes there.
- A new page joins with `addProfileView` (and its place in `PAGE_ORDER`), a new block with `addHomeTile`. Pictures: `tools/shots/profile.mjs`.

![The profile before and after](screenshots/profile-before-after.jpg)

## The Jedi's path

PROFILE › OVERVIEW, YOUR PATH (`ui/jedi-path-ui.js`): the Jedi's three paths as a drawn triangle with a stone where they stand,
their title and two short lines. No menu: a path is walked, never picked.

![The path on the profile, and its colour on the hem](screenshots/jedi-paths.jpg)

## The prizes page

PROFILE › PRIZES: every part and look a hero can win. `data/prize-rows.js` names the rows, `ui/prizes-ui.js` fills them from
the benches' own `earn` rules, `styles/heroes/prizes.css` draws them. It joins the profile through `addProfileView`
(`ui/profile-ui.js`), which is how to add another page there.

- **Nothing is hidden.** A prize still to win is dimmed, with its picture, what it asks and how far along it is.
- **The nearest one in each row is lit** and carries the row's bar, so there is always a next thing.
- **NEW stays on a prize until this page has been open**, and the PRIZES tab carries a dot until then.
- **A picture is drawn once its row is on screen**, by the same photographer as the results screen (`ui/prize-shots.js`:
  `VIEWS` is where the camera stands for each row, `SHARE` which prizes may stand on one figure).

- **A place's prize lists its missions** with the medals won on each, so what is left is never a guess.

![The prizes page, as each hero sees it](screenshots/prizes-page.jpg)
![Prizes worn in play, two of each hero](screenshots/prizes-worn.jpg)

![Six of the places' finishes, worn in play](screenshots/place-prizes.jpg)

## Masters

PROFILE › MASTERS (`ui/teachings-ui.js`, `styles/heroes/masters.css`): the hero's three masters, and the two ways each one's
power can work (`data/teachings.js`).

- **Two ways, side by side.** The lit one is in use; press the other to switch. The usual way is always there to go back to.
- **It says what is new and what you keep**, one line each, before you train for it.
- **A master the story hasn't reached is sealed and unnamed**, like a chapter not played yet.
- **In play it adds nothing to the HUD.** The power's own look says which way it works: Held Breath's grit is gold and hangs far out,
  the birds circle, the floor burns.

![The masters' page, as each hero sees it](screenshots/masters-page.jpg)
![Each hero's three new ways, in play](screenshots/masters-in-play.jpg)

## Getting an apprentice

The Jedi's Padawan, the Mandalorian's foundling and the trooper's second (`data/apprentices.js`, `ui/apprentice-ui.js`).

- **How to get one is never a secret. Who they are is.** Until they've come to you, only `sign`, `goal`, `promise` and the
  steps show: no name, no face.
- **The same steps everywhere** (`allies/apprentice.js` `apprenticeSteps`): their post in the hub, whose button starts the next
  step, and a tile on the PROFILE's overview. The side mission that brings the Padawan says so on its card.
- **Once they've come**, the results screen, the hub's guide and one note in the next fight say where they wait.

### The panel at their post

`ui/apprentice-panel.js`, words in `data/apprentice-panel.js`, look in `styles/heroes/apprentice.css`. The same panel for the Padawan, the
foundling and the second, laid out by what you want to know:

- **Left, who they are now**: a photograph of the one standing there (`allies/apprentice.js` `postFigure`, so stage, robe and blade are
  always right), their stage, the four stages as a line filled up to today, what the next one takes, and one thing they say.
- **Right, what to do**: whatever is waiting to be done together in the accent, then what they can do, a plain name and what it does.
  A lesson still to teach or an ability still to come says what it is, never only that it is locked; when the next opens is said once, by
  the heading. TALK and leaving them home come last.
- `ui/hub-ui.js` `apprenticeOptions` says what each row does, and `at` where it goes. The rules (solo play, their squad place) are in the
  line at the foot. It grows with the screen, as the chapter's briefing does.

![Before and after](screenshots/apprentice-panel.jpg)

**CHANGE LOOK**, across the foot of their picture, opens the wardrobe (`ui/apprentice-wardrobe.js`): the big picture is them as you dress
them, a tab for each part, and a tile for each look with a picture of them in it. A locked one stands there dimmed, and the line at the foot
says what earns it. Looks only, never a number.

- What there is and what earns it: `data/apprentice-wardrobe.js` (a stage, lessons, the trial, the family's mission, or experience in all).
  Add a line there and it has its tile, its picture and its lock.
- What is picked is on the profile (`apprentice.wear`) and laid over their stage's look by `allies/apprentice-wear.js`, which everything that
  builds them asks: the field, the hub, the trial, the farm, the trooper's squad. A scene about an earlier day keeps that day's clothes.
- The first look of every part, Usual, is what they wear by themselves and still grows with them.
- **Tavi's lightsaber is out, on the belt, until there is a fight** (`allies/ally-blade.js`): it lights as foes close in or with any fight
  move, and goes out after a moment's calm, as yours does. Lessons and scenes on the mat say for themselves.

Test: `npm run smoke:apprentice-look`.

![The wardrobe](screenshots/apprentice-wardrobe.jpg)

## Raising Tavi

What the Jedi does with Tavi once they are taken on. All of it waits at Tavi's post in the training wing, alone only.

![Tavi's days](screenshots/raising-tavi.jpg)

- **Six lessons** (`data/tavi-lessons.js`), played on the mat with your own keys (`game/lesson.js`), one for each stage Tavi has
  reached and the rest once they are a Knight. Each is one thing Tavi then does unasked in a fight (`allies/tavi-lessons.js`,
  run by `allies/apprentice.js`, reached from `player/damage.js` through `shared.tavi`). On a boss they help and never win it (HELP).
- **Tavi's path** (`taviPath`): yours on the day you took them, until two lessons of one path make it their own. It is on their hem.
- **Six days** (`data/tavi-scenes.js`, `game/tavi-scenes.js`): taken on, the braid, the blade, the knighting, and the two round Tavi's family (below). Tavi looks the part
  only once the day has been seen (`lookStage`); a Tavi from an older save keeps what they had.
- **The trial** (`data/tavi-trial.js`, `game/tavi-trial.js`): `side:tavi-trial`, on no list, played as Tavi (`level.as`) with no squad.
  XP alone makes nobody a Knight: three lessons, the trial, then the knighting.
- **Met early** (`data/tavi-meet.js`, `game/tavi-meet.js`): Tavi asks your name at the refuge's ramp (Act I, before the transport lifts),
  is heard through a pipe after Sera Quill's trial (a quiet scene, `data/quiet.js`), and is fetched in A NAME IN THE LEDGER, which waits
  for both of Act II's trials (`after` and `also`). An objective with `tavi: <id>` ends with the scene. A child until the braid: `build.child`.
- **Three missions without Tavi** (`data/apprentices.js` `ALONE`): The Ember Academy, The Long Chase and Return to Jedha, as chapters or from the
  missions page. The card says Tavi stays at the temple, Tavi says why once as you set off, and a retry doesn't repeat it. To add one, give its
  mission id a line there. Test: `ONLY=alone` in `smoke:tavi-early`.
- **Tavi's family** (`data/tavi-home.js`, `game/tavi-home.js`): once the braid is tied, a day at the post (`tune`) opens `side:tavi-home`, on no list,
  alone with Tavi, who comes even if you had left them home (`A.must`). Its ground is a hill farm of its own (`data/recuts.js`). The last objective ends
  with the scene at the door (`tavi: 'home'`). The day after (`answer`) leaves a transmitter at the post, and what you told Tavi there
  (`homeSaid`) changes what they say. The tune is notes in `TUNE`; `sing()` plays it in anybody's voice. Test: `smoke:tavi-home`.
- **On The Long Road** Tavi has a speeder, as Rin and the trooper's second do (`speeder/mates.js`).

![Meeting Tavi: the ramp, the pipe, the cell](screenshots/meeting-tavi.jpg)

![Tavi's family](screenshots/tavis-family.jpg)

- **Traps:** a cut's `onStrike` runs while `player` is the figure being posed (`player/stand-in.js`), so note it and act after. A look
  passed to `setPlayAs` is a resolved one: `wear` is a number there, and a word turns the whole model black.
- **Test:** `npm run smoke:tavi` (PARTS=temple,fights,trial), `smoke:tavi-early` (the ramp and the cell), `smoke:coop-tavi` (the ramp as two).

## Keepsakes, the saber builder and the ceremony

PROFILE › KEEPSAKES (`ui/keepsakes-ui.js`), the card a chapter closes with (`ui/ability-card.js`) and the shelf in each hub
(`world/arenas/keepsake-shelf.js`) show the same objects (`data/keepsakes.js`), on `styles/heroes/keepsakes.css`.

- **It is a thing, not a badge.** It turns in your hands, and the words say how you came by it, in one or two plain lines.
- **It never asks for anything.** No count, no bar, no "3 of 6". A place still empty says only that something is ahead.
- **It remembers what you chose**, and the story adds a line to it later.

![Keepsakes: the card, the page and the shelf](screenshots/keepsakes.jpg)

The saber builder (`game/ceremony.js`, `styles/heroes/ceremony.css`) is the only place the Jedi's saber is changed: SABER on the menu,
and the temple's forge. There is no separate workbench. Every part has a note of its own, and the score stands aside for them (`MUSIC.aside`) until it closes.

- **Any piece at once.** Click it in the air, or its place in the bar. Every change is kept, however you leave.
- **The shelf is pictures.** Won parts first, the rest dimmed with a lock. One still to earn can be tried on, says how it is
  earned and how far along you are, and comes off when you move on.
- **LIGHT IT** puts the saber together in hand; parts still change while it burns.
- **Its shapes are its own copies** (`setStageSaber`), because the shelf's pictures throw the shared ones away.

![The saber builder](screenshots/saber-builder.jpg)

The ceremony, from the story, BUILD IT BY HAND or KEEPSAKES, is the same room as one held button, four choices and one held button. The saber stays in the middle
of the screen and the words keep to the bottom of it. Nothing changes until TAKE IT. In the story it stands on the temple's terrace, on the night of
The Burning Archive (`story` in `data/ceremony.js`), and its way out is BUILD A PLAIN ONE: nobody is knighted without a saber.

![The Jedi building their lightsaber](screenshots/ceremony.jpg)

## Assignments

`ui/assignments-ui.js` draws them on `styles/heroes/assignments.css`: the head of the MISSIONS page, a tag on a mission's
card, a row in its panel, a strip on the results screen.

- **There is always a short goal in reach.** Three to pick from, or the one in hand with its three missions. The page opens on it.
- **It never nags.** No clock, no count of days, nothing lost by leaving it. Handing one back asks first only if something is done.
- **A win that didn't count says why**, in one line, with what would.
- **Each hero has their own words for it** (`CALLED` in `data/assignments.js`). Never write "assignment" where the hero's word fits.

![Picking an assignment, and one in hand](screenshots/assignments.jpg)

**The crest** (`src/data/crest.js`) stands beside a hero's name once the top rank is reached, and grows with every level up to 20.

![How the crest grows for each hero](screenshots/crest.jpg)

## Phases

0. Tokens, `data-hero`, the ink rules, the pop-up queue. **Done.**
1. Chapter card, objective tracker, HOLD O, pause, results. **Done.**
2. The live HUD: vitals and meters, the ability and stance/loadout cluster (bottom right), banners,
   compass, squad panel, co-op chips. Captions, text sizes and what shows when are **done**.
3. Menus: profile **done**; settings, controls, saves, save files, co-op, codex, roadmap, sandbox, battle setup,
   confirms, the home screen and its tab bar in each hero's look **done** (settings, controls, saves and the roadmap follow the
   hero too, not the house look). Still to do: ability cards, the store; the forge onto the
   shared tokens. The hub and zone panels and the hub maps are **done**.

## Marks in a fight

On a quiet screen (SCREEN ELEMENTS on SMART or MINIMAL, `ui/quiet.js`), a mark stays if it warns and goes if it only reports.

- **Words** (`data/callouts.js`): your own move, named, is MINOR and shows twice a session. "Why nothing happened" is `why`: once in
  `CALL.nag` s. A foe's warning (FEINT, BIND) and an instruction come through every time. Training says everything.
- **Damage numbers** go through `hitNumber(foe, ...)`, never `floater`: quick hits on one foe are one sum. Settings · DAMAGE NUMBERS:
  AUTO shows them on FULL only.
- **Arrows** (`ui/threats.js`): one a direction. Every blow winding up out of view keeps its arrow; anything else fills up to
  three. New arrivals get one only while no foe is in view.

- **A twist's banner** (`game/twists/`, `opts.twist`) is a title and one line that says what to do, 62 letters at most
  (`smoke:twists` checks it). The tag above it shows on FULL only.

## Reading a duel

- **Sides are named as you see them.** A line `R` comes in from the right of your screen, `L` from the left: foes' guards and cuts, your guard, the dial, bosses and hero duels alike (a rival's cut is flipped on arrival in `net/pvp.js`).
- **Blade glints** (`enemies/blade-glint.js`): arrows for a feint's switch, a star for a thrust, a cross for an unblockable. On for every hero and every DUEL CUES setting.
- **DUEL CUES** (`game/cue-level.js`, numbers in `data/guard-rings.js`): GUIDED, the default, fades the markers as duels are won and brings them back after three wrong-side blocks running. MINIMAL and FULL stay as picked. Ask `cueLevel()`, never the setting itself.
- **The strike mark** (`player/jedi/guardline.js`): one thin sliver on the path the blow is really taking (nine directions, `BLOW_WAY` in `data/blocks.js`, measured by `tools/shots/foe-swings.mjs`), its point sliding in to where it lands on you. Orange while that side is open, pale once covered; a thrust is a small ring. Your own guard shows only in the blade and the thin arc on the crosshair. To see every direction: `tools/shots/strike-mark.mjs`. Every hero gets it (a gunner steers no guard, so it turns pale while his beskar or Darksaber guard is up), a co-op guest gets its timing from the snapshot, and a duel between players always shows it. Don't add a second cue for the same thing.
- **The duel plate** (`ui/duel-plate.js`): one for the named foe you face, each health block one perfect strike. It hides the bars over that foe's head (`e.plated`) and hangs under a final boss's own bar.
- **The saber lock** (`enemies/duel.js`, numbers in `data/duel.js` `lock`): one press answers each wave, on the beat the bar's two marks meet. Settings · SABER LOCK · HOLD (`G.lockMode`) needs no timing.
- **The duel view** (`data/config.js` `camera.ja.duelTilt`): the Jedi's view tips down onto the pair, slowly and without leaving the centre, and `player/blade-dim.js` lowers your own blade's glow.
- **The left column** (`ui/hud-stage.js` `placeLeft`): the wave line, then the squad's health bars and its calls, then streak, notes and boons, each under the last. On a narrow screen the column starts below a boss's bar.

## What a page may not give away

The Mandalorian's jetpack (the close of Act I) and his Darksaber (Mustafar) stay out of every page until his own story has
handed them over, or it has ever been beaten: no name, no lock, no count, and a bare back on his figure. A page that lists
what he has, does or wears asks `src/game/not-yet.js` (`packKnown`, `darkKnown`, `veil` for a line of words). The sandbox's
panel names both on purpose. `npm run smoke:not-yet` reads every page for them.
