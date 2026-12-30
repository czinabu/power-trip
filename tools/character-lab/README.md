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

## Where the bodies come from

- **MakeHuman** base mesh and morph targets: CC0 since 2020. `targets.npz` from the PyPI package `makehuman` 1.3.2, `base.npz` from
  Ubuntu's `makehuman-data` package.
- **Blender Studio Human Base Meshes 1.4.1**, "Body Male - Realistic" by Dan Ulrich: CC0, as marked inside the file.
  https://download.blender.org/demo/asset-bundles/human-base-meshes/
- **The reference picture** is another artist's work. It guides the build of the body only, never the face, and neither it nor anything
  cut from it may be committed here.
