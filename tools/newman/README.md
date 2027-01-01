# The new man

Since 2026-12-31 the approved new body is every player's Jedi and Sith: in play, as a co-op partner, in the scenes and on every stand in the menus (`own` in `buildHeroModel`,
`src/player/model/index.js`). `?body=before` in the address shows the hero before him, the old hero below (`?body=old` the code-built one before that). That one is still what the game moves, unseen beneath him, and stands in
where a file of his can't be had.

The customizer's other body is a woman: `WOMAN.md`.

## His files

They are in `src/player/model/newman/bin/`; `file.js` beside it opens them, and says how they are written. On the web they lie beside the page, under names that change with
them; every other build has them in the page like the rest of the game, so that it still opens with a double-click (`manBeside` in `vite.config.js`).

- `cloth.bin` (29 KB): the program that moves his clothes, and how its records lie. Every other file needs it.
- `jedi.bin` (1.8 MB): his joints and how they answer the hero's, his pieces, and his tunic with its strips. A piece with `when` goes with one pick of
  his look only: the wraps on his forearms or the bracers.
- `robe.bin` (3.0 MB): what goes over the tunic: the outer robe with its hood `down` or `up`, and a `hood` worn without it. `beneath` says for each of the three
  what of the tunic is still seen under it, and what keeps the two apart.
- `plain.bin` (1.3 MB): the plain tunic, with a leather strap over one shoulder instead of the strips, and the same `beneath` for it.
- `armour.bin` (1.9 MB): the four armours: the shirt beneath them, with strips from the belt down only, and every plate, strap and buckle as a piece of its own.
  `plates` says for each armour, alone and under each robe or hood, how it holds the shirt, what of the shirt is still seen, and how much further out a robe lies over it.
- `prizes.bin` (0.9 MB): two of the things the ranks bring, as pieces: the battlemaster's shoulder guard and the traveller's scarf. `holds` says the same as
  `plates` for each set of clothes with the guard on, and `knot` where the scarf's two ends hang from, over a tunic and over armour.

**A game starts with what its player wears and no more** (`files.js`): 1.9 MB in the tunic, all of it 9 MB. The page waits for that before it builds him, 10 seconds at most
(`LATE`). The rest comes in as the customizer opens or another player joins. Each file is opened on a thread of its own (`kits.js`, `worker.js`). While something a look needs is still
to come, whoever stands there stays as he is, and where nobody stands yet the old hero takes his place (`target.lacks`); the document hears `new-man` when it is here, and the player,
the figure on the stand and a partner are built anew. A file that can't be had leaves the old hero, and is asked for again after 20 seconds.

## In the game

He is `src/player/model/newman/`: `man.js` puts him on, `pose.js` lays the hero's pose on his joints, `clothes.js` with `run.js` and `worker.js` keep his clothes moving on a second
thread, `belt.js` and `hilt.js` hang the saber outside his skirt.

- **His build** (`build.js`): lean and broad are drawn by his joints. Each takes what hangs on it further out from its bone, or closer in, and his trunk goes wider and deeper:
  skin, cloth and plates alike. So nothing is cut anew, his bones stay as long as they are, and the cloth program knows only of the shoulders.
- **His head** is the old hero's, a little larger, so he wears the game's faces, hair, beards and marks, whichever are picked, and nothing of them is in his file:
  `head.js` takes them from the hero's own (`src/player/model/hero-jedi.glb`), hangs them on him and moves them as the hero's move. A new hairstyle, beard or mark in the
  customizer reaches him by itself. Under a raised hood his hair is pressed flat. Long hair ends on his shoulders, or inside the collar of a robe whose hood is down, or inside the siege armour's throat guard.
- **His hands** stay out of his thighs, which are thicker than the hero's (`HANDS` in `pose.js`), and ease off them again. A hand that flies past the hilt in a dodge does not take hold of it.
- **What he wears** is picked in `outfitOf` (`clothes.js`): any of the tunics, and over it any of the robes or none. The skirt is drawn a little nearer than it is, so that a leg
  that is quicker than the cloth never shows through it, and the strips on it a little nearer still.
- **Armour** is the old hero's plates laid on him. Each goes with one joint and stays the shape it was drawn as; the shirt beneath is held to it and goes with it, easing over a few centimetres
  into cloth that hangs freely. Under a robe or a hood the outer edge of the plate there sinks into him (a second piece, picked by `when`), or it comes through the cloth when he twists.
- **The shoulder guard** goes on last, over his robe too: whatever is beneath its strap and its plates is pressed in. Where the strap holds a robe or a hood down on armour, both are
  drawn a little nearer (`CLOTH.pressed`), for the corners of the plates stand up beside it. A lowered hood lies over the strap.
- **The scarf's two ends and the veil's two ties** are the game's own small cloths (`src/player/model/cloth.js`). `ends.js` lays them over whatever he wears on his back, and they rest on
  that as it moves. Under a raised hood they are tucked away.
- **The patterns along his hems** are the robe trims of `src/player/model/trim.js`, and so is the thread in his path's colour. Each cloth in his files carries `hems`: for every point, how far
  it is along the hem and up from it, and on a robe also how far in from its open front and up along that.
- **A robe** is a net of its own over the tunic's. Both feel his body and the air; the robe's long folds are drawn on it and not worked out, which keeps it calm in a
  fight. Whatever of the tunic would stand out through it is pressed in beneath it as the two are drawn (`tuck` in `live.c`). It is one sheet, seen from inside too: at a lifted hem, in the
  hood, at the sleeves. Its inside is a mesh of its own, darker, drawn a little further off than it is (`drape` in `clothes.js`). There its ink has to go back past it (`lined`), or the inside is
  black, and what HIGH draws once more for corners and shining floors has to hold both its faces (`twoSided`), or the shine of the floor behind it lies on the cloth. So look at a change on HIGH too.
- **How often his cloth moves** (`CLOTH` in `clothes.js`): up to 75 times a second, less often where that would take more than 0.9 of a processor core. On the LOW setting, or with four
  processors or fewer, it takes at most 0.4 of one, in fewer small steps (`light`). In a robe it still takes all of them, unless a moment then has the thread for too long (`full`): with fewer a
  boot comes through it on a run in a curve. If he is moved faster than legs go (a leap, a slow computer's long picture) his clothes go with him and are led there in
  a few moments (`carry` in `run.js`); only when he is dressed do they start anew, slowly, or a corner of the skirt stays folded up.
- **When he is dressed in the middle of play** his programs for the graphics card are asked for at once (`dressPlayer` in `src/ui/customizer.js`): `src/engine/links.js` leaves out of the picture
  whatever still waits for one, and he would stand there without clothes for a moment.

## The Mandalorian and the ARC trooper

They are the same man (`gunner.js`), in the old heroes' gear. Nothing of theirs is made anew or packed piece by piece: every suit, plate, strap and boot of `bin/` in the model's own folder is laid on him as he is built, so a new
piece of gear needs no work here.

- **`bin/suit.bin`** (72 KB) says where 6141 places on the old hero's skin are on him. `armour.js` lays a piece with it: suit, cloth and straps bend with his skin, a plate keeps its shape and goes with one joint, and cloth
  beneath a plate goes with the plate (`beneath`), or a lifted leg comes through it. Each piece stays a piece of its own, with its name.
- **What is built in code** (the jetpack, pouches, cape, kama, hoses, lamps) hangs on a rig of stand-ins on his bones (`standIns`), which `mando.js` and `trooper.js` dress as they would the hero's.
- **What he carries** hangs there too: ask `socketOf` for a holster, the belt or the back, and `jointOf` for his hips, chest or right forearm. Something put on `player.rig` itself goes with the unseen hero and floats beside him.
- **His hands** close on whatever gun he holds (`guns` in `pose.js`); his gloves are his own hands, a little thicker.
- Without `suit.bin` or `jedi.bin` the heroes before him step in. `?body=before` shows them.

`suit.bin` is packed by `game/pack_suit.py` in the lab, from the old hero's skin laid on his body. The fit it starts from stays out of the repo.

## The cloth program

Here is its source: `live.c`, which includes `solver.c`. To build it:

    clang --target=wasm32 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry $(for f in off begin frame draw shift shape tuck give \
      __heap_base; do echo -Wl,--export=$f; done) -Wl,--import-memory -Wl,-z,stack-size=131072 -w -o live.wasm live.c

**A leg and the robe** (`legs`, `aside_`, `stout` and `drawn` in `solver.c`, their numbers in `kick` in the files): the robe's net is about 4 cm wide, and a leg in a cut or a sprint goes much
further than that between two steps. So each thread keeps to its side of the line down the middle of a thigh, a calf and a foot, each point is pushed out of the leg on the side where it is, and a
leg that holds threads drawn out to twice their length for 0.04 seconds lets go of them. Without the first two a leg comes through the back of the robe in a fight, without the last a boot
hooks the hem and drags it out. Where he kneels or sits low his hem lies on the floor: it is drawn just above it, one layer over the other (`LIES`), or its folds sink in and it looks torn. A hood worn without a robe is a short cape about his arms, so there the arms take the place of the legs (`arm` in `live.c`), and it hangs looser on him
(`SHORT` in the lab's `cloth/robe.py`), or an arm goes through it in about one picture of five in a fight.

**How heavy it looks** (the clothes moved like rubber until 2027-01-01). Three things make cloth look like cloth and not like elastic:

- **It does not stretch.** His skin, the other cloth and his legs pull threads long again after they were put right, so each small step ends with two more rounds of them (`TAUT` in `solver.c`), and what lay on his skin is
  put back onto it. That costs about a sixth more of the cloth's own thread, and none of the game's.
- **It rubs in itself** (`RUB`): a point takes on the speed of those about it, or a robe trembles like jelly.
- **It comes to rest.** `CALM` in `run.js` says how quickly cloth loses its speed against him and how a robe is drawn back to how it is worn, for the man and the woman. These numbers go before the ones packed in the files
  (`damp`, `back`, `flow`). It is slowed against him as he turns (`spin`), so a robe is not left behind in a spin.

To change the program alone: `node tools/newman/pack-cloth.mjs` builds it and puts it into `bin/cloth.bin`.

**Where he is made**: the body, the cut of the clothes and the packing (`game/pack_game.py`, `game/pack_over.py` for the robes, the plain tunic, the armours, the guard and the scarf) are in
`tools/character-lab/` on the branch `claude/character-lab-1798617708`; its README says how to go on. Change the cloth program there first, pack all of it, then copy it here (`live.c` to this folder, the files to `bin/`).

The body is Blender Studio's Human Base Meshes 1.4.1, "Body Male - Realistic" by Dan Ulrich (CC0), made into a hero.

## To take him out again

Remove `src/player/model/newman/`, this folder and `manBeside` in `vite.config.js`; then what is imported from `newman/` elsewhere and the lines that use it, the places that name `.man` (as in `target.man`, `player.man`),
`lacks`, `standWaits` or the event `new-man`, and `own:` as `buildHeroModel` is given it.
