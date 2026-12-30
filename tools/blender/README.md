# Blender pass for the hero models

The heroes are still built in code (`src/player/model/jedi.js`, `mando.js`, `trooper.js`): the rig, the outfits,
the customizer, the skin weights and the ink outlines all stay there. Blender only refines the **shape** of each part.
The result ships as `src/player/model/hero-refine.glb`, and `src/player/model/refine.js` swaps a part for its refined
twin as the hero is built (matched by a hash of the part's procedural shape). A part with no twin, such as a new
variant or a part whose code changed, simply draws as before, so the file can never break a hero.

Compare in any page with `?refine=0` (procedural shapes only).

## Regenerate (after changing an outfit's code)

1. Blender 5+ (4.x cuts names at 63 letters, which breaks the longer piece names; or the `bpy` module: `python3.11 -m venv v && v/bin/pip install bpy`).
2. `npx vite --port 5181 &`
3. `npm run blender:capture`: builds every hero (default look and each sample look) and writes every part to
   `tools/blender/out/parts.json` (git-ignored).
4. `blender -b -P tools/blender/refine.py` (or `v/bin/python tools/blender/refine.py`): writes `hero-refine.glb`.

## What refine.py does

- Every part over 9 cm: welded, joined back into quads, its hard edges creased (armour most, cloth and skin only
  the sharpest folds), subdivided once, then drawn halfway back to the procedural surface so sizes, joints and the
  small details sitting on it stay put. Smaller parts (studs, slits, vents, eyes) are left alone.
- Hand sculpts (`SCULPT`) for the headpieces: the Mando bucket's flat face plate and flared rim, the Phase II
  shell's flare and crown keel, the Jedi skull's cheekbones, jaw and temples. Add a function there to shape
  another part; it is matched by hero/slot, material and vertex count.

## Seeing it

`tools/shots/lineup/?row=heroes&only=mando&focus=upper&turn=0.8` (and `&refine=0` for before).

## Smooth bends and twists (`deform.py`)

The rig has one joint per limb segment, so on its own the skinned body wrung its wrists thin when a hand turned over,
caved its shoulders in when an arm rolled or went overhead, and pinched elbows and knees. `deform.py` adds the helper
joints a game rig uses for that (forearm and upper-arm twist joints, and half-bend joints at the shoulder, elbow, hip
and knee) and re-weights the body and every outfit piece onto them; armour twists as one piece rather than shearing.
The game turns each helper from its joint every frame (`src/player/model/body.js` `bodyHelpers`), so no animation
code changes. `body.py` runs it before it exports; to re-weight an exported body on its own:
`python tools/blender/deform.py -- src/player/model/hero-body.glb`. Check it with the range-of-motion page:
`npx vite --port 5181 &  node tools/shots/rom.mjs <out-dir>` (heroes held in the poses that bend a body hardest), and
in motion with `node tools/shots/skin.mjs <out-dir> <hero>` after a build (`PROBE=1` prints how thin each joint gets).

## The figure's proportions

Every file here is modelled on one skeleton (`BUILT` in `src/player/model/rig.js`, the same numbers as `DIM` in `body.py`), and the
game plays another (`DIM` in `rig.js`: longer legs and arms, a shorter trunk, broader shoulders, smaller helmets).
`src/player/model/proportion.js` reshapes every vertex from the one to the other as the files load, so limb lengths, shoulder width
and head size are tuned there, with nothing to regenerate. Keep modelling on `BUILT`, and check pieces in the game or with
`tools/shots/hero-sheet.mjs` (`QS=proportions=old` shows them as modelled). `npc.py` reads the files as modelled.

The same file holds the **flesh** (`MUSCLE`, `fleshTrunk`): the outline of muscle a limb and the shoulders have under what is worn, since
outfits are laid over a smoothed body. It moves everything worn with it. `QS=flesh=0` compares.

## A hero's own outfit (`kitlib.py`, `mando.py`)

`mando.py` models the whole Mandalorian outfit piece by piece on the hero body and writes `src/player/model/hero-mando.glb`
(about 6 seconds): `python3 tools/blender/mando.py`. `kitlib.py` is the kit it is built from (pressed plates drawn as an
outline and laid on the body, lofts, limb frames, baked contact shadow, export), ready for the other heroes. A new hero's
file is listed in `OUTFITS` (`model/body.js`). `hero-body.glb` holds the body alone: every playable hero has a file of his own
(the pieces `outfits.py` once cut for them are gone from it).

- **Names:** `hero__material__piece__slot-variant+variant`. No tag: always worn. `slot-variant&slot-variant`: needs both (a
  signet is shaped to the shoulder it sits on). A piece named `body` is the hero's whole suit and stands in for the shared one.
- **Vertex colour (linear):** red is painted light and shadow over the piece's palette colour (0.5: unchanged, 1: twice as
  bright). Green is the ink line's width (0.5: the usual, 0: none). Blue is shadow bias (0.5: none).
- **Weights:** plates on the trunk ride the trunk alone. Gloves take the hand's own weights, not the nearest skin (at rest the
  hands hang against the thighs).
- **A new option:** add the piece under a new variant, name the variant in `MANDO_PARTS` (`model/mando.js`), and add the row in
  `data/customize.js` (a new slot also needs its default in `model/appearance.js`).
- **A fifth part of the name**, `slot-variant` or `!slot-variant`, asks for or bars a choice in another slot
  (`jedi__clonewar__bellR__torso-armour__!robe-outer`: the shoulder bells come off under the outer robe). Two are joined by `&`.
- **The fine work** (seams, stitching, laces, panel lines, bolts, straps) is drawn on the finished pieces at the end, with
  `detail.py`: `Lay('chest')` is a piece to draw on, and `groove`, `cord`, `stitch`, `rivet`, `patch` and `band` lay a mark along points
  on it. A mark takes the weights of what it lies on, so it bends with it. Each hero's own list: `jedi_detail.py`,
  `mando_detail.py`, `trooper/detail_trooper.py`. Give `limb='armR'` where an arm or leg lies close to something else, or a
  mark can catch the neighbour too and stretch between them.
- **Weights gone wrong** show as cloth stretched between two joints when he moves. `python3 tools/blender/stretch.py
  src/player/model/hero-<name>.glb` bends the arms, knees and head and lists the pieces that tear.
- **Calm faces:** `piece(..., normals=[...])` ships a piece's own normals (as `_NRM`), which the game then keeps.
- **Looking at it:** `node tools/shots/hero-sheet.mjs <out-dir> mando [looks.json] [views]` shoots any looks from any side.

### The Jedi (`jedi.py`)

`python3 tools/blender/jedi.py` writes `hero-jedi.glb` (about 20 seconds). `jedi.py` holds the body, the tunic (grown from the
body's own surface with `grown()`, then folded), the obi, belt, bracers and boots, and runs the rest in turn:

- `jedi_hands.py`: his hands, cut finer at the knuckles, joints and nails, then sculpted and painted. The finger joints stay
  the body's; the poses are `CLOSED`, `LOOSE` and `OPEN` in `model/jedi.js` (film them with `tools/shots/hands.mjs`).
- `jedi_head.py`: the sculpted face, eyes, lids, brows and jaw. It is drawn finer once (`finer()`), ships its own calm normals, and the dark of the mouth (`maw`) hangs from the backs of the lips. See every
  expression with `tools/shots/faces.mjs`. The fine lines are `CREASE`, the neck and collarbones `neck_form`; the redness of lips and cheeks is `flush` in `model/face.js`. The thinned heads of everyone else: `faces-npc.mjs`. The game moves the last three (`model/jedi.js` `faceJoints`,
  `model/life.js`), so a new piece that sits on them needs their weights.
- `jedi_hair.py`: every hairstyle and beard. A full beard's cheek line is `CHEEK`, and a see-through film (`shadefilm`) carries it a little further so it doesn't end like a sheet. Under a raised hood the long ones swap to `swept` (`model/index.js`). `long`, `waves` and `locs` hang loose: the
  game sorts what falls below the ears into simulated strands (`model/hair.js`), so a new loose style only needs a line in its `HAIR`.
  It always lies outside the outfit: `model/shell.js` reads the surface off whatever is worn, so a new outfit needs no setup. Check it with
  `tools/shots/hair-clip.mjs` (the Jedi) and `npc-hair.mjs` (everyone else, `enemies/loosehair.js`).
- `jedi_extras.py`: scars, tattoos and horns (`film()`: a mark drawn as a function over the face), wraps, sash, armour.
- `jedi_robe.py`: the outer robe and hood, last, because it is pushed clear of everything under it. The robe is modelled with his
  arms held out, one skin over what he wears, then folded down, so its armpits stay open cloth when he raises them. Its long
  folds (`pleat`) run on into the cloth skirts, which `outerRobe` in `src/player/model/jedi.js` hangs: change the two together.
  The body stops just under the belt (`HEMY`), carried there by the hips alone, and the game pins the skirts to that edge as it finds it on each build (`k.edgeOf`,
  `model/index.js`); the NPCs' skinned `robeskirt` in `npc.py` starts there too.
  Under it he wears `tunicin`, the tunic cut back to what the open front and cuffs show. The hood is a fan of arches hinged at
  the collarbones when up, resting on his scalp (`hoodb`) or his hair (`hood`), and a roll round the neck with folds to mid back when down. Without the outer robe the raised hood
  falls into a short mantle (`mantle`, pieces `cowl*`): its front edges leave from the hood's corners and meet in a V; one cut for cloth, one for
  the armours, and one of each that clears the Battlemaster's strap. See the join with hero-sheet's `throat` views. The saber cast, the Choir and the civilians
  wear the same pieces, so run `npc.py` after it.

The skirts and tabard tails are cloth made in code (`model/jedi.js`, `model/cloth.js`).

### His other Clone Wars armours (`armour_jedi.py`)

The general's plate is part of `jedi.py`. `armour_jedi.py` models the clone-pattern, siege and half plate on the finished outfit and
writes `hero-armour-jedi.glb` (about 30 seconds). A piece is tagged `torso-armour` and, in the fifth part, `plate-<which>`; the OUTFIT
row in `src/data/customize.js` picks both. `clonewar` is the plate's colour, `cwmark` the paint on it (drawn as plate when unpainted).
Run `prizes_jedi.py` after it: the Battlemaster's guard is laid on each armour.

### What the ranks and the long ladders bring (`prizes_<hero>.py`)

`prizes_jedi.py`, `prizes_mando.py` and `prizes_trooper.py` each write a small file of their own, `hero-prizes-<hero>.glb`,
which `model/body.js` loads beside the hero's outfit (15 to 20 seconds each, same names and rules as above). They build the
outfit first, so a new piece lies on it and takes its shadow, and ship only the new pieces. Adding a prize never means
making a hero's whole outfit again.

Every outfit script ends in `packglb.py`: weights and paint as bytes, places rounded to an eighth of a millimetre. It also
runs by itself on a file that is already there (`python3 tools/blender/packglb.py <file.glb>`).

## The trooper's armour

Modelled on its own in `trooper/` (see its README) and shipped as `hero-trooper.glb`.

## The NPCs' outfits (`npc.py`)

`v/bin/python tools/blender/npc.py` makes `src/enemies/npc.glb`: the heroes' own armour, thinned for a crowd (about 10k
triangles a unit, a hero has about 160k) and refitted from the hero's joints to the NPC body's. It reads the shipped
`hero-trooper.glb` and `hero-mando.glb`, so run it again after either changes. `SETS` lists each outfit's pieces with the
palette colour each takes, the share of its triangles kept, and the part it belongs to (`base`, `helmet`, or an extra some
variants wear). `THIN` is the budget for everything off the helmet.

`src/enemies/outfit.js` loads the file and `src/enemies/mesh.js` (`outfitBody`, `outfitHead`, `dress`) puts it on: the
clones, the Marshal, the Mandalorians, the Imperials, the officer and the saber cast. The joints keep the heights the old bodies had, so gait, holds, cuts and
hit marks work unchanged. A unit still draws in five calls.

What the heroes' files don't have is made in the same run. `imperial.py` models the Imperial helmets (storm, scout, shore, purge) with
the trooper's kit. `uniform()` cuts the officer's tunic, breeches and boots from the body. `robes()` adds the saber cast's skirts,
mantle and collar to the Jedi's clothes; skirts are skinned to the thighs (`hang`), as a crowd can't afford real cloth.
`src/enemies/saberist.js` (`buildRobed`) picks a look's parts. `hand()` bakes the hero's hand half closed, for an arm that holds
nothing. Capes are pleated in code (`mesh.js` `folds`).

The bare heads come from `hero-jedi.glb` in the same run, as `man` and `woman` (the same head reshaped by `womanly()`), with one
part per hairstyle, beard and mark. `src/enemies/detail.js` (`sculpted`) picks the parts from a look's options, the same ones the
code-built face took. The chin hangs from `jaw` and the lids from `lids`, so units still blink and talk.

Two files model straight onto the NPC's own joints instead, from nothing, with `kitlib.py`. `droid.py` makes the battle droid
(`b1`) and the staff guard (`magna`): every plate rides one joint, as they are machines. `boss.py` makes what the two gunner
bosses wear over a hero's armour (set `boss`: `warlord` for the Iron Magistrate; `rig`, `kama`, `halfcape` for the Marshal). The civilians
(`src/enemies/civilian.js` `clothed`) wear the saber cast's robes; the prisoner's are all one colour with no belt.

The brute (set `heavy`) is the one body with a frame of its own: a real man, only far bigger, not a trooper let out sideways. `GIANT`
in `npc.py` holds his joints (longer legs, wider hips and shoulders) and `STOUT` how much flesh and plate each part gains; his bones
are the `G_` ones in the shared armature. `GIANT` in `src/enemies/mesh.js` has the same numbers and must be kept the same.
He is about 7 3/4 heads tall, and `size` draws him back down to the height his hit boxes fit.
`userData.frame` tells the gait, the ragdoll and the planted weapons about it (`legScale` is the whole body's size). Plated: chest, belly, shoulders, forearms, knees,
shins. Bare or cloth: upper arms, back, thighs, and the head on half his looks.

## The creatures (`beasts.py`)

`python tools/blender/beasts.py` builds the three wild ones (hound, greathorn, longarm) from scratch, skinned to a small skeleton of
their own, and writes `src/beasts/beasts.glb`. It holds shape only: their colours are `coats` in `src/data/beasts.js`, and how they stand
and run is `src/beasts/pose.js`.

## The new body (on trial)

`hero_body.py` builds `src/player/model/hero-body-new.glb`: one man, straight at the game's own proportions and on the game's own
joints, muscled, in shorts. See it in the game with `?body=new`, and today's body in the same shorts with `?body=plain`.

`v/bin/python tools/blender/hero_body.py -- <folder> [out.glb]`, about two seconds. The folder holds three MakeHuman files, which are not in this repository
(MakeHuman released its base mesh and targets as CC0 in 2020): `targets.npz` from the PyPI wheel `makehuman` 1.3.2, and `base.npz` (`data/3dobjs`) and
`default_weights.mhw` from Ubuntu's package `makehuman-data` 1.1.1.

- The sizes to tune are at the top of the script. `RELIEF` and `GROOVE` set how far the muscles stand out and how dark the hollows are painted; `carve()` draws the abs and ribs.
- It is shaped with the arms half out, then turned to rest by undoing the game's own skinning (`to_rest`), so an armpit opens clean. Its normals
  travel with it (`_NRM`): worked out from the rest shape they would be wrong, for there the armpit is folded.
- Prove a new shape leaves the moves alone: `JOINTS=a.json` and `QUERY=body=new JOINTS=b.json` with `tools/shots/pose-audit.mjs`, then compare the two files.
