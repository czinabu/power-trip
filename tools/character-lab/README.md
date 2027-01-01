# Character lab

Phase 1 of the new player character: only a body, judged by eye against a reference. **Nothing here is used by the game**, and nothing
in the game was changed for it. The plan, pictures, `.blend` and `.glb` files are kept with the project, not in this repository.

| File | What it does |
|---|---|
| `measure_reference.py` | Cuts the four figures out of the reference picture and measures them |
| `measure.py`, `compare.py` | The same measurements on any body, and the table against the reference |
| `pose.py` | One simple skeleton and one relaxed stance for every body. The modelling pose stays: set the skeleton to Rest Position |
| `shorts.py` | Fitted shorts made from the body's own surface |
| `studio.py` | The clay studio: same light, lens, height and views for every body, no perspective. `--normal picture.png` puts the light body's picture on it, `--wire` draws the triangles |
| `sheets.py`, `export_glb.py` | Labelled comparison sheets, plain GLB previews |
| `viewer/` | A page where he can be turned round by hand, in the studio's light. `pack.py <body.blend> round-3.json 3` packs a body for it, `pack.py light-body.glb light-body.json` the jointed one with its moves; put `three.min.js` (three 0.160) beside `index.html` |
| `fit_stance.py` | Finds the stance the reference stands in, by its outline |
| `fit_a.py`, `candidate_a.py` | Candidate A: MakeHuman's man, with only MakeHuman's own sliders, solved against the measurements |
| `extract_c.py`, `candidate_c.py` | Candidate C: Blender Studio's realistic male |
| `build_c.py` | C built up: size added muscle by muscle as shape keys, amounts solved from the outline |
| `define_c.py` | C's muscle definition: his own faint relief brought up area by area, then a sculptor's strokes, on the fine skin |
| `light.py` | The light body for a game: the approved skin in 51 thousand triangles, one flat layout, and the fine muscle written into one picture |
| `pairs.py` | Two bodies one above the other in the same views |
| `anatomy.py`, `strokes.py`, `recipes/` | A map of his muscles drawn over the front, back and sides, and strokes of a sculptor's tools; `recipes/` holds the numbers of each round |
| `skin.py` | Small helpers for working on a skin of points and quads |
| `motion/` | C with joints in him, moving: see below |
| `dress/` | The light body in copies of the Jedi's clothes, beside today's hero: see below |
| `cloth/` | New clothes cut to his size, which fall by themselves: see below. These replaced the copies |
| `game/` | Him and his clothes as the one file the game's hidden link (`?body=new`) loads: see below |
| `woman/` | The woman's body, made the way his was, on the same net and the same joints: see below |
| `before.py` | PR 1186's body in the same studio, for comparison |

Run with Blender's Python (`pip install bpy pillow numpy` on Python 3.11); each script says how in its first lines.

## The light body (`light.py`)

`python light.py <C.blend> <out folder>` (Blender's Python, about 50 seconds) writes `light.blend` and `light-normal.png`. What to know before changing it:

- It is his own cage with the wide squares cut in four, so the rings round his joints are still there. Then the points are moved so that the
  light skin lies as close to the fine one as it can (0.2 mm typically), never along the skin.
- The picture is a copy of which way the fine skin faces. There is no strength to set, and nothing is added to it.
- A game shows at most four joints a point, and cutting the others off left a line down his neck and creases at his shoulders. `rig_c.py`
  (`trim`, `four`) thins the shares out before that, so nothing has to be cut off. Everything above the jaw goes with the head alone.
- The shorts are only there to look at him in the lab.

To look at it: `motion/dump_light.py <body-round-3.npz> <light folder> <body-light.npz>` makes the jointed body, which goes wherever `body.npz`
goes below. `motion/stood.py <body-light.npz> <light.blend> <out.blend> <stance.json>` stands it on those joints in the approved stance for
`studio.py`, so that the pictures show what a game would draw.

## Moving pictures of C (`motion/`)

To see how the body bends, and what a move of the game's looks like on a real build. Only for looking: nothing here is loaded by the game.

1. `dump_c.py <C.blend> <body.npz>` (Blender's Python): his points, weights, shorts and joints.
2. `game/record.mjs <dist/index.html> <take.json> <hero> <form, gun or hands> <moves>` (Node): plays moves in a built game on a held clock
   and writes down where every joint and the blade is. The moves it knows are the `MOVES` table at its top.
3. `cut.py <body.npz> <take.json> <move> <out.glb> [bare]`: that move on C, the hilt in his hand and the other hand on it when the hero's was.
   One unit of the game is 0.71 m for him. `moves.py` makes the demo set, recorded people included; with an out name that ends in `.glb`
   all its moves go into that one file, each a clip that loops (the page in `viewer/` plays them).
4. `view/film.mjs <file.glb> <out folder> <clip[:from-to]> <views> [--sheet n] [--look night]` (Node): a film, or a strip of stills.

`rig_c.py` puts the joints in (with helpers that keep knees and elbows full when they fold), `man.py` has the hands and the leg and arm
solving, `play.py` carries a take over, `cycle.py` averages strides out of recordings, `gaitcheck.py` measures a stride.
Recorded people are the Carnegie Mellon motion capture database (mocap.cs.cmu.edu), not kept here; `capture.py` says where to get it.

## In the Jedi's clothes (`dress/`)

(The first try. The clothes themselves are replaced by those in `cloth/`; the stage, the belt, the boots and the bracers are still these.) Copies of everything today's Jedi wears, laid on the light body, and both heroes side by side in the game's own light, materials, ink and cloth.
It reads the game and changes nothing in it.

1. `GAME=<checkout with node_modules> <game>/node_modules/.bin/vite --config dress/vite.config.mjs --port 5182` serves the game and the lab's page.
2. `wardrobe.mjs <address> jedi.json` (Node): every piece as the game puts it on, with its colours, ink and weights, and the loose cloths.
3. `fit.py jedi.json body-light.npz fit.npz` (Blender's Python, as all of these): today's body laid over him point by point. Where the skin goes, the clothes go (`carry.py`).
4. `motion/game/record.mjs` with `all` as its last word, twice: `hands` (idle, run) and `djemso` (idle, ready, cuts). It writes every joint of today's hero down, so that he can be drawn as he was.
5. `pack.py jedi.json body-light.npz fit.npz <takes> him.json`: `dress.py` hangs the clothes on his own joints, `rounds.py` fits the solids his skirt lies on, and all of it goes into one file with the moves.
6. `stage.mjs` takes pictures, `film.mjs` films both men from the same side, `measure.mjs` counts how often a leg comes through the skirt and how far the skirt is pushed up over the belt, `folds.mjs` how crumpled it gets, `through.mjs` counts what comes through what. Each says how in its first lines.

What to know before changing it:

- Only the skirt and the four tails are cloth that moves by itself, by the game's `makeCloth`. Everything else rides on his joints.
- Cloth is pushed out of the solids point by point. So the solids must follow what he wears in every pose, not only standing: a hanging thigh stands 3 cm further out in front than a raised one,
  and solids made for the hanging one push the skirt up over the belt when the knee comes up. His seat moves out when a leg goes back.
- The game keeps every point of a cloth within `slack` of its own length from where it would hang if he stood. At today's 0.58 a raised thigh of his size cannot
  lift the front of the skirt, which then bunches up beside it at a run. So here the front may go 1.2 of its length and the back still 0.58, and the front tabards 1.2 with a
  stronger draw back, or they knot up in a cut (`front`, `tabF`, `tabPull` in `stage.js`). In the game `makeCloth` would have to take a `slack` that differs round him.
- The skirt widens evenly from belt to hem. When it fell straight from the hips, they looked like the widest part of him.
- Judge it moving. A skirt that is right in a stand can still tear at a run, and a still from the front hides what happens behind.

## New clothes that fall by themselves (`cloth/`)

Copies of today's clothes stretched over him looked scrunched up and sat badly, because their creases were sculpted for another body. So he gets
new ones of the same design: cut plain to his own size, without a single crease, and a cloth simulation drapes them. Everything is worked out
beforehand and played back on the stage of `dress/`. The game is not touched.

1. `SQUARES=8800 python tailor.py body-light.npz cut.npz` (Blender's Python, 20 s): the cut, as squares of cloth on a smooth form round him. `SQUARES=2600` is the size a game could think of.
2. `python wear.py cut.npz body-light.npz dressed.npz.pkl him.json <takes> out.json idle,run,cuts`: makes the clothes up, lets them settle on him, plays each move and
   packs the lot for `dress/stage.mjs` and `dress/film.mjs`. `him.json`, `dressed.npz.pkl` and the takes come from `dress/pack.py` (above). One to three minutes a move; run the moves side by side.
3. The light version, for something that runs live: `python live.py cut.npz body-light.npz dressed.npz.pkl <takes> <folder> 8` packs everything the clothes need beside his joints
   (`SQUARES=2600` cut, 8 small steps a frame), and `node live.mjs <folder>` builds the whole chain for the browser and times it there. `runtime.js` is how a page wears it.
   `python live_film.py cut.npz body-light.npz dressed.npz.pkl him.json <takes> out.json idle,run,cuts` packs the same for the stage.
4. The live page (`page/`): `python page/pack_page.py cut.npz body-light.npz dressed.npz.pkl him.json <takes> <folder> <out folder>` packs him and the clothes, and
   `GAME=<checkout with node_modules> OUT=<folder> <game>/node_modules/.bin/vite build --config page/vite.config.mjs` builds the page. Put `page/index.html` and the packed files beside it.
   The clothes run on a second thread, and he is drawn only once the cloth for that very pose is there. `page/look.mjs` and `page/film.mjs` take pictures of it frame by frame.

| File | What |
|---|---|
| `shell.py` | smooth forms, their surface, scissors |
| `tailor.py`, `quads.py` | the tunic with sleeves and skirt, its slits |
| `outfit.py` | which cloth each piece is, how wide it is cut, where it is held; the strips over his shoulders |
| `lap.py` | where the front of the skirt lies on his thighs; what keeps heavy cloth from crumpling |
| `sew.py` | sash, collar, under-shirt, stitches, and the rounding of the net before it is drawn |
| `garment.py`, `solver.c` | the nets on a moving body, and the solver (many small steps of extended position based dynamics) |
| `wear.py` | makes them up, plays the moves, packs them |
| `live.c` (with `solver.c`), `live.py` | the light version: everything from his joints to the points that are drawn, in one C file, once a frame |
| `runtime.js`, `live.mjs`, `live_film.py` | wearing it in a page, timing it in a browser, filming it on the stage |
| `page/` | the page where he stands, runs and fights while his clothes are worked out (`../dress/man.js` builds him, for the stage too) |
| `over.py`, `robe.py`, `cowl.py`, `robe_live.py`, `worn.py` | the outer robe, its hood raised, down or by itself, and one thing worn over another |
| `strap.py`, `held.py` | the plain tunic's leather strap; the shirt held beneath armour |
| `seen.py`, `seen.c` | counts from eight sides how much of the inside of sleeves and shirt shows, with pictures of the worst moments |

What to know before changing it:

- The shirt runs straight from his chest to the belt with every hollow bridged. A form that follows his muscles, or puffs out over the belt, reads as deformed cloth.
- The skirt is open at both sides, as a martial arts jacket is, or a lunge pushes it up to the belt. It widens evenly from belt to hem.
- The game's cuts throw his hips about at ten times gravity. The cloth is worked out as seen from his hips and feels only so much of that (`FEEL` in `garment.py`), or it flies up to the belt.
- His skin folds up in the crease of his hip when a thigh rises, so cloth kept near his skin crumples there. `lap.py` lays the front over the crease instead, each half with its own leg and as long as it is cut.
- Look for the nearest place on him afresh at every frame, from where he was when the frame began. Following it from the last one loses his arm in a fast swing, and the sleeve sinks into it and crumples.
- The strips lead and the shirt underneath gives way. When both give way, the strips' edges tear.
- Cloth that has to look heavy needs to be told not to fold up (`struts`), as well as being stiff.
- A sleeve feels only the arm, the shirt's body only his trunk, but for a hand's breadth round the armhole, and the two do not push each other. Where he presses an arm to his chest there is no room between them, and cloth that felt both was torn to and fro and left a ragged crease.
- What lies beneath the strips is pressed in under them when it is drawn (`beneath` in `wear.py`, `press` in `live.c`), or the collar and shirt come through along their edges.
- Two spots of one cloth that face each other are either a crease (it goes in, so their outsides meet) or a ridge (it stands out, so their insides meet). `between` in `garment.py` and `live.c` tells them apart. Taken for a crease, a ridge is pushed through itself and shows its inside.
- In the light version the shirt under the strips and the sash is not worked out (`unseen` in `live.py`). Only what lies well in from a strip's edge is left out of the drawing too: a strip slides 2 to 3 cm in a fight, and there was a hole beside it. The threads are worked four at a time, so no point may be in two of the same four (`fours` in `garment.py`).
- One point in eight looks all round it for the nearest place on him, the rest take over what their neighbours found. Each following only its own last place loses his arm in a fast swing.
- Judge it moving, with a contact sheet of the whole move. The numbers looked right when the pictures did not.
- Compare the browser's points with the native program's, one by one, after a change to what is packed. A list left out by mistake gave cloth with sound numbers that was torn apart.
- The cut and everything worn is his body's shape, so it is not kept here: this repository is public.

## Everything else he can wear (`cloth/`, `dress/`)

The robe, the hoods, the plain tunic, the wraps, the armours, the patterns along his hems, the shoulder guard and the scarf, since 2026-12-31 all in the game behind the link.

1. **The robe and the hoods.** `python cloth/over.py <body-light.npz> <kit of his clothes> <man.json> <over.npz>` finds how much further out than his skin he reaches when he is dressed, at rest. `python cloth/robe.py
   <body-light.npz> <over.npz> <out.pkl> [squares] [up | alone]` cuts the outer robe over that, with the hood down (`cowl.py`: a shape of its own), raised (`up`), or the hood by itself (`alone`: a short mantle, cut with
   his arms nearly hanging, or it stands off his shoulders). The packer takes those three `.pkl`; it hangs each on him first (`robe_live.py`, `worn.py`) and writes down what `live.c` needs of it.
2. **Clothes of their own.** `live.py ... 8 <style>` makes a kit (a folder) of his clothes in another way of wearing them: `strips` (the tabards), `plain` (with the leather strap of `strap.py`), `ends` (strips from
   the belt down only: beneath armour) and `bare`.
3. **The wraps.** `python dress/wraps.py <body-light.npz> <dressed.npz.pkl> <out.pkl>`, handed to `pack_game.py` as more pieces.
4. **The armours.** `dress/wardrobe.mjs` takes each of the four out of the game, alone and with the robe on (`general.json`, `general-robed.json`, `clone...`, `siege...`, `half...`), then
   `python dress/armour.py <that folder> <body-light.npz> <fit.npz> <dressed.npz.pkl> <cut.npz> set.pkl` lays them on him. Ten seconds.
5. **The battlemaster's shoulder guard.** `python dress/guard.py <today's hero with it on, .json> <body-light.npz> <fit.npz> <dressed.npz.pkl> <cut.npz> set.pkl <the three robe .pkl> <the three kits> guard.pkl`, after the
   armours. A minute and a half: it finds how everything he can wear gives way beneath it.
6. **The traveller's scarf.** `python dress/scarf.py <body-light.npz> <fit.npz> <dressed.npz.pkl> <cut.npz> <head-pts.json> set.pkl <the three kits> scarf.pkl`: its two turns, its knot, and where its two ends hang from.
   The ends themselves, and the veil's ties, are the game's own small cloths (`newman/ends.js`). A quarter of a minute.
7. **Packing.** `python game/pack_over.py <hood down.pkl> <hood up.pkl> <hood alone.pkl> <man.json> <live.wasm> robe.bin tunic=<kit> plain=<kit>:plain.bin armour=<kit>:armour.bin:set.pkl:<body-light.npz>:<fit.npz>
   prizes=guard.pkl,scarf.pkl:prizes.bin` writes the robe's file, one for each set of clothes that has its own, and `cloth.bin` beside the robe's: the cloth program with how its records lie, which the game needs whatever he wears. `game/hems.py` measures on each cloth how every point lies to its hem, for the game's woven patterns. The first is in `jedi.bin` (`pack_game.py`). All of them have to be packed again when `live.c`, a robe or a kit changes. Under a minute.

What to know before changing it:

- One thing over another is two nets side by side (`worn.py`). The robe goes first in every frame, what lies beneath stays within it, and whatever of it would still stand out is pressed in as the two are drawn (`tuck`).
- The robe's long folds are drawn and not worked out, which keeps it calm in a fight. Wool has no shine: the game's light along edges made satin of it (`CLOTH.wool` in the game's `clothes.js`).
- A plate goes with one joint and never bends. The shirt gives way: `held.py` finds, as he stands at rest, which of its points lie beneath a plate or a strap, presses them in just enough and hands them that plate's
  joint, easing over a few centimetres into cloth that hangs freely. What lies well in from a plate's edge isn't drawn. The collar and the seams are sewn on the shirt and have to be counted too, or they come out in specks.
- Beside a shoulder's plate the sleeve is left whole for 4 cm: it slides that far when an arm goes up, and there was a hole.
- Under a robe or a hood a plate's outer edge sinks into him, and what has sunk well beneath the shirt is left out (`SINK`, `BEHIND`, `GONE` in `armour.py`). When he twists, his arm takes the cloth off it, and the plate
  comes through. Those are second pieces, picked by `when` (`robe-outer`, `head-hood`).
- How much further out a robe lies over plates is found as he stands at rest as well (`Over` in `held.py`).
- Look from behind and at a sprint, not only from the front: that is where a robe goes wrong.
- A hem's corners are found where its edge turns sharply. A pattern has to turn there too, and to close behind him: count a whole number of repeats from his front edge to the middle of his back.
- The guard's strap goes on over the robe. Beside it the corners of a plate stand up through wool that is held down, so the game draws robe and strap a little nearer there (`CLOTH.pressed`).
- The scarf is laid in half planes round his neck, over whatever lies there, so it can't sink in. The slopes of his shoulders are the hard part: a turn has to rise over them, not cut through.
- A scarf's end on a plate's edge crumples when it is pushed off the edge sideways. Bring cloth straight back, over the outermost of what is near it, as wool bridges a step.

## Into the game (`game/`)

Since 2026-12-30 he stands in the game behind a hidden link, `?body=new`. The game's side of it is on the game's own branches: `src/player/model/newman/`, his file in
`public/newman/jedi.bin`, and the cloth program's source in `tools/newman/` (a copy of `cloth/live.c` and `cloth/solver.c`: change them here first, then copy them).

`python game/pack_game.py <man.json> <folder with live.json, live.bin> <body-light.npz> <jedi.json> <dressed.npz.pkl> <out.bin>` packs it in a few seconds. `man.json` comes from
`cloth/page/pack_page.py`, the folder from `cloth/live.py`, `jedi.json` and `dressed.npz.pkl` from `dress/`. The cut cloth, the body, `man.json` and what `dress/` makes stay out
of this repository.

His head is today's, laid on him whole down to the jaw by `dress/fit.py`, 3.6 percent larger and tipped up 3.75 degrees. So the packer leaves his eyes, brows and lids out and writes down instead where a spot of today's
head lies on him (`rig.face.laid`), how far his own throat and nape are from there (`shift`), and which of the face's joints carry his skin. The game (`newman/head.js`) then hangs today's faces, hair and beards on him.

What the game asked of the cloth program (`cloth/live.c`):

- `skin`: the points come back as the cloth would lie on him in the modelling pose, each with four joints and shares. The graphics card puts them on his joints as they are when the picture is drawn,
  so cloth that is a picture late still sits on him (`shares` in `live.py` evens the shares out, or two spots side by side would part).
- `begin` and `off`: he puts the clothes on, and takes them off, in any pose and place.
- `ground`: the floor, for when he kneels or falls.

## Her (`woman/`)

The woman's body in grey clay, made the way his was. Nothing of it is in the game. She is an adult and never stands in a picture or a file without
shorts and a sports top; what they cover is made plain on the model itself.

`woman/make.sh <work folder>` makes her from the start: about seven minutes for the body, and `pictures`, `film` and `out` for the rest. `woman/work.py`
lists what has to lie in the work folder before, and what every file that comes out of it is.

| File | What |
|---|---|
| `dump_base.py`, `him.py`, `same_net.py` | What she takes over from him. Her base and his are one net point for point, so his joints, their shares and the map of his muscles lie on her |
| `pictures.py` | The outlines of the figures in the two pictures, and the spots read off them |
| `fit.py`, `shape.py`, `her.py` | Cameras, stance, lengths and a smooth change of shape solved together until her outline lies on the picture's; then laid on every level of the net |
| `plain.py`, `muscles.py` | What her clothes cover made plain; her own faint relief and his map, ready to be used at a share |
| `clay.py`, `volume.py` | The picture's light, and what it says about how full each part is between the outlines |
| `drawing.py`, `recipes/` | Collarbones, spine, elbows, knees and the like, drawn on her. The recipe holds the 59 shapes and every share |
| `body.py` | Her, put together. By itself it shows any part of her beside the sculpt, in the sculpt's own light: the thing to look at after every change |
| `settle.py`, `finish.py`, `sizes.py`, `sheets.py` | Laid into the pictures once more; dressed for the studio; the man's 27 sizes; the sheets |
| `sportswear.py`, `model.py`, `show.py`, `page.py` | Her shorts and top; the Blender file with her joints; a file for the studio; the page to turn her round |
| `thin.py`, `jointed.py`, `light_sheets.py` | For her light version: her clothes in a tenth of the triangles, what `motion/` has to know of her, the sheets beside the full body |

What to know before changing her:

- For a new round, copy the recipe under a new name and give it as `WOMAN_RECIPE`. More muscle is `share` (his map, by area); how fine or smooth her own skin is, `own`.
- Look at her in the sculpt's light and in the studio's. The studio's is harder and comes from above: knees that matched in the first looked lumpy in the second.
- Where the legs part has to be held as a point of its own. The outline alone left it 2 cm too low.
- Her depths come from the coloured picture, which is another figure than the sculpt. Chest and waist stay about 1 cm shallower than there, the thigh 1 cm deeper.
- In the Blender file her clothes go with her joints. A strongly raised leg still shows specks of skin at the crease of the hip.

`woman/make.sh <work folder> light <folder>` makes her light version with the scripts that made his (`light.py`, `motion/`), her studio pictures and three sheets, in
seven minutes. The `body-light.npz` it writes goes wherever his goes, and `motion/moves.py <body-light.npz> <cmu.h5> <xml> <takes> <out.glb> stand idle walk run combo`
puts the moves on her (`<takes>`: `run.json` and `djemso.json` from `record.mjs`, and the `stance.json` that lies beside her light body). What to know:

- Clothes go with the very spot of skin they lie on (`beneath` in `rig_c.py`). Shares averaged over the points near by gave ragged edges and specks of skin.
- The skin beneath them is left out of the drawing, but for a strip along each border. Beneath the straps it stays: they stand off, and one could look right through her.
- The balls of her shoulders are put where a woman's are, 4.5 cm beneath the skin. Where the net has them, 2 cm deeper, her forearms went through her hips at every step.
  Her Blender file still has them there.
- Five bones meet at the throat. Trimmed to three a point, as he is, the head took most of it, and a nod drew her slender throat in by 1 cm. `neck` in `rig_c.py`
  shares it out for her. It only showed in pictures of her on her moving joints, so judge her on those (`light/stood.blend`), not on Blender's.
- What a move was recorded from has wide shoulders. On hers the upper arms hang 6 degrees further out and the forearms 3 further in (`apart` in `rig_c.py`), or they brush her hips.
- His lines, planes and axes set by hand (`rig_c.py`) are carried over to her by the net, so a change of his has to be followed by `jointed.py` again.

## Her face and hair (`woman/head/`)

Her own face on her own head, in the look of the game's heroes: eyes, brows, lashes, teeth, tongue and three hairstyles (tied back, bob, natural curls). Nothing of it is in the
game. `woman/head/make.sh <work folder>` makes it from the start in under a minute, once her light body lies there; its first lines say what else it needs. `make.sh <work folder> stage
<game>` opens the stage, the game's own page with her in it, and `make.sh <work folder> shots hair` (`tones`, `moods`, `beside`, `film`) takes the pictures. Stop the stage with the two
numbers it leaves in `vite.pid` and `stage.pid`.

| File | What |
|---|---|
| `cut.py`, `loops.py`, `light_head.py` | Her head out of the full and the light body; which of it lies inside mouth, nose and lids; the layout of the face's picture |
| `own.py` | Her face: every change to the free model's face, as smooth pushes, and the measures they go for |
| `joints.py` | The joints of the heroes' faces, by the same names, at their places on her, and how much of each every spot takes |
| `ao.py`, `paint.py`, `folds.py` | One picture for all skin tones (light and dark, blood, hair) and one for the lines a smile, a frown and raised brows draw |
| `eyes.py`, `hairs.py`, `jaw.py`, `teeth.py` | Eyes; brows and lashes hair by hair; teeth and gums out of Blender Studio's free jaw, and a tongue |
| `hairkit.py`, `tied.py`, `bob.py`, `curls.py`, `curlpic.py` | The hairline and the locks hair is built of; the three styles; the picture of small coils |
| `figure.py`, `pack.py`, `glb.py` | All of it on the light body, with joints down the tail, in one file for the stage |
| `stage.js`, `serve.mjs`, `shots/`, `sheets.py` | The stage in the game's own materials, ink and light; the page kept open; the lists of pictures; the sheets |
| `page/` | The live page: she is turned round, recoloured and made to talk in the browser, with none of the game's models. `vite.config.mjs` builds it, `pack.py` packs `figure.json` for it, `puppet.js` stands in for the hero |

What to know before changing her head:

- Her face is moved by the game. `stage.js` lets the game act on a hero nobody sees and puts her joints where his are (`wear`, `TUNE`), so new moods and lines reach her by themselves.
- Joints and ink are laid by her measures before the lower half of her face was shortened (`own(P, False)`). A change of the mouth's height goes into `short` or it has to be made in `joints.py` too.
- After any change to her mouth look at it open (`shots moods`: laughing, "oh"). Once the lips had been closed for good, the upper lip was taken for the lower one, and she talked with her mouth shut.
- Her upper teeth reach down to the line where the lips meet (`teeth.py`). 2 mm higher, only the points of the side ones showed, like fangs.
- Skin under her clothes is drawn only next to skin that shows (`under` in `figure.py`). Along the seam of waistband and shorts it came through at the crease of a raised leg.
- Her lips and lids are cut by the net's own borders (`loops.py`), never by height: the two lips lie on one line.
- The hull of ink must be 0 wide only where nothing is drawn twice: on a sheet of hair, seen from both sides, a hull without width leaves black specks (`hairInk`).
- Hair in motion: only the tail swings, as one weight on a string whose links take its swing one after the other. A chain of springs crumpled and then whipped itself up.

## Her Jedi clothes (`woman/dress/`)

The man's Jedi clothes, cut to her by the same scripts, on her own head, hair and hands: the tunic, the plain tunic with its strap and arm wraps, the outer robe with its hood down or raised, the hood by itself,
the four armours, the battlemaster's shoulder guard, the traveller's scarf and the shadow's veil. They come out as files in the game's own format (`robe.bin`, `tunic.bin`, `plain.bin`, `armour.bin`, `prizes.bin`),
and her page moves them with the game's own cloth code. Nothing of it is in the game.
`woman/dress/make.sh <folder> <body-light.npz> <jedi.json> <armours> <takes> <figure.json> <game>` makes them from the start in about six minutes; its first lines say what each of those is.
`page` as its last word makes only the page again.

| File | What |
|---|---|
| `../dress/sizes.py` | Whom the scripts of `dress/` and `cloth/` dress. `WEARER=her` turns every height and width written for him into the same place on her (`Hz`, `Wx`), and picks her number where she needs another (`her(his, hers)`). Without it nothing changes for him |
| `woman/dress/pack.py` | What her page needs besides the cloth: what is hers, what stays still on her, and how she moves |
| `woman/dress/veil.py` | The shadow's veil, cut to her own face: taut from the bridge of her nose over her cheeks to a knot behind her head, loose below her chin. Two of it: one lies on hair that is swept back, one on her skin, beneath a bob or curls |
| `woman/dress/page/hair.js` | Her hair with a hood: under a raised one it is swept back and pressed flat, the tail tucked in; on a lowered one the tail lies on the cloth |
| `woman/dress/page/` | The live page. `shots.mjs` takes pictures and films of it frame by frame, by the lists in `shots.json`; `sheets.py` lays them out |

What to know before changing them:

- Her arms hang closer to her sides than his, and her sleeves came out crushed between arm and breast. So her clothes are cut with the arms held 14 degrees further out (`LIFT` in `dress/closet.py`). There are two figures in the page: one wears the clothes, one is her own skin, and `rest` in `dress.json` turns a pose from the one to the other.
- An arm that reaches across the chest takes its shoulder forward (`forward` in `dress/pack.py`, only for her). The game's hero does not do that. Without it her upper arm went 5 to 6 cm into her breast in every such cut, and the shirt between the two creased as if torn. In the game `pose.js` would have to do the same.
- Weave, stains and wear are drawn by where a spot lies on the cloth as it was cut (`still` in `page.js`). By where it is now, the stains wander over the cloth as she moves.
- Her tail hangs on what she wears, not on her back: `back` in `dress.json` is how far her clothes stand off it. In a cut it wants to stand on end or coil up, so it has limits (`TAIL` in `head/stage.js`).
- Her body is a step ahead of the cloth that was asked for. A picture taken without waiting for that cloth shows bare forearms beside empty sleeves (`shots.mjs` waits).
- Her clothes are her body's shape, as his are his: neither is kept here.
- A hood worn by itself lies on her shoulders where a wide cut takes her arm: held as near to her body as his is, the arm went through it in 109 of 740 pictures. Its mantle may go three times as far from where the
  body would carry it, and is drawn home more gently (`SHORT` in `cloth/robe.py`): 1 of 740. The hood on her head keeps its place, or it slides over her face. Try such a change at many speeds of the cuts and on more than one
  cut of the hood: one number that looked cured at three speeds let the arm hang in it for 40 pictures at the next. His arm goes through his in about 45 of 1,000. Her numbers would mend that, but his mantle then flies up by as much as 45 cm (hers 30).
- The inside of a robe or a hood is drawn further off than it is, and its ink is not, so in the game the ink covers it and one looks into plain black. Her page draws that ink further off as well (`LINED` in `page.js`), and one sees
  the cloth in shadow. The game's `clothes.js` needs the same, for him too.
- The side straps of the armours must end beneath a plate, in front and behind. Her plates are narrower than his, so hers run on further round her (`FAR`, `RISE` in `dress/armour.py`). Look from close by, from a standing woman's side:
  from further off a strap that stops a finger short is easily missed. Just behind her arm they stand off her a little more (`PROUD`): the shirt there goes with the arm and lay over them in ragged bits.
- The throat guard of the siege armour stands round her collar, not in it: its two front ends are bent out by 12 mm (`OPEN` in `dress/armour.py`).
- The shoulder guard's strap crosses the upper slope of her breast and has to go in beneath the other sleeve. Over a robe it does so lower down than on him (`PLANE` in `dress/guard.py`), where that sleeve's own fold covers it:
  further up it ended on flat cloth, like a strip cut off. Lower still it lay over her belt, and the belt came through the robe as a dark ragged patch. So below the strap the robe is let go of (`LOW`, and `low` in `cloth/held.py`).
- Look at it from behind as well: that is where the game's camera is. Down her back a robe hangs 6 to 15 cm off her, and the strap, which lies close on her, sank into it: below a lowered hood only a black scrap of it was left,
  like a hole in the cloth. Now it draws in all that hangs behind it (`back` in `cloth/held.py`), straight toward her (`even`: its rounded edges gathered cloth from beside it, which then lay over it), and leaves the lowered hood alone (`bag`),
  which hangs down over it. The man's strap has the same small fault and is as it was: the same three would mend it.
- The veil goes with her face, but her lips don't pull it: with their joints on it they came through in an "oh" and in a smile. It has room there instead (`ROOM` in `veil.py`). Look at it while she talks, from the side as well.
- The guard, the scarf's knot and its ends lie on top of a robe, so they are drawn apart from what lies beneath it (`last` in `dress/man.js`).
- After a change to a script both of them use, make his things again without `WEARER` and compare the files. On 2026-12-31 his robe, hoods, armours, scarf, guard and arm wraps came out the same, byte for byte, as with the lab's own scripts
  from before her, and his plain tunic the same but for rounding (five thousandths of a millimetre). The guard in his kit is older than that: under a robe those scripts lay it up to 3 cm elsewhere, for him as for her.
- claude.ai, where the live pages are shown, serves no `.bin`, `.glb` or `.dat` file (it answers 415), and a page that works at home stands empty there. So a page's files of numbers lie beside it as text
  (`woman/head/page/as_text.py`) and are bytes again when it starts (`text.js` there). Look at a new page in that viewer before showing it.
- Tiny bright dots, one pixel large, show on a dark robe seen from the side. The robe's net has no gaps; they come with the smoothing of edges (without it 3 of 12 are left), where its triangles are smaller than two pixels.
  Seen on a rented machine that draws without a graphics card; whether a real one shows them is not known.

## Where the bodies come from

- **MakeHuman** base mesh and morph targets: CC0 since 2020. `targets.npz` from the PyPI package `makehuman` 1.3.2, `base.npz` from
  Ubuntu's `makehuman-data` package.
- **Blender Studio Human Base Meshes 1.4.1**, "Body Male - Realistic" by Dan Ulrich: CC0, as marked inside the file.
  https://download.blender.org/demo/asset-bundles/human-base-meshes/
- **Hers** is "Body Female - Realistic" from the same file, CC0 as well.
- **The reference pictures**, his and her two, are other artists' work. They guide the build of the body only, never the face, and neither they nor
  anything cut from them may be committed here.
