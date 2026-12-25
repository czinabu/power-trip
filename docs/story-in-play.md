# Telling a story in play

How the Mandalorian's campaign is told with the player's hands on it, and the pieces it leaves behind for the next hero's.
The words, times and places are all in `src/data/`; each file's head says what its fields mean.

## The shape of it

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

## Pieces to build with

- **Beats** (`game/beats.js`): a list of `{ who, say }`, `{ for }`, `shot`, `act`, `ask`, laid out on a clock. `stepBeats` gives you
  every beat the clock has come to, however far it jumped, so a scene can be skipped, resumed or followed from another screen.
- **Hands full** (`game/held.js`): `holdHero(lens, { ride, ease })` and `freeHero()`. Nothing but F and the menus answers, the fight's
  half of the HUD is down, and the lens is yours. Always one that lets go by itself in the end.
- **F, held** (`game/handwork.js`, kind `hold`): the work goes as far as the player holds it and runs back when they let go.
  `workFill(id)` is how far, so the thing on screen moves with their hand and not after it. `own: true` is work on this screen alone.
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

## Rules it keeps

- **Teach it where it is safe, then lean on it.** The prologue's knocks are free. VX-7's cost a hit. The Magistrate's decide the fight.
- **Never take the view before the player has got there themselves.** The walk to Rook is theirs. The lens comes with the kneeling.
- **Nothing waits for ever.** What the player doesn't do is done in the end, and F held (with nothing of its own to do) goes on.
- **Lenses cut; they don't drift.** No swing of the field of view in play.
- **If it has to be seen, it has a lens.** From the play camera the hero's own back hides whoever stands in front of them, and the glance
  (`game/glance.js`) only turns the view in the CINEMATIC style. The grab, the talks with Rook and all six marks bring their own.
- **The hero says little, and answers something.** Every line at the end answers one from the day he was found or taken.
- **A choice changes a thing on the field**, not only a line: freeing the smiths opens the Magistrate's armour a phase sooner.
- **Every screen plays all of it.** The host sends a part, a clock and what the hands are doing; each screen draws the rest and stands its
  own hero in a place of their own. Anybody can go to Rook. A host who leaves, or goes quiet, hands the rest of it over.

## Checking it

- `npm run smoke:rook` plays every part alone (`ONLY=night,loss,arrow,throne,home` for some of them).
- `npm run smoke:coop-rook` plays them as two, with the host leaving in the middle of the ending as well.
- `npm run smoke:closes` checks that every line of every chapter's close is said once, and that a find comes before what the chapter
  hands over. `SHOW=1` prints a whole story in order: the quickest way to read one.

![The way home, in six pictures](screenshots/way-home.jpg)
