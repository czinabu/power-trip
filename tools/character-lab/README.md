# Character lab

Phase 1 of the new player character: only a body, judged by eye against a reference. **Nothing here is used by the game**, and nothing
in the game was changed for it. The plan, pictures, `.blend` and `.glb` files are kept with the project, not in this repository.

| File | What it does |
|---|---|
| `measure_reference.py` | Cuts the four figures out of the reference picture and measures them |
| `measure.py`, `compare.py` | The same measurements on any body, and the table against the reference |
| `pose.py` | One simple skeleton and one relaxed stance for every body. The modelling pose stays: set the skeleton to Rest Position |
| `shorts.py` | Fitted shorts made from the body's own surface |
| `studio.py` | The clay studio: same light, lens, height and views for every body, no perspective |
| `sheets.py`, `export_glb.py` | Labelled comparison sheets, plain GLB previews |
| `fit_stance.py` | Finds the stance the reference stands in, by its outline |
| `fit_a.py`, `candidate_a.py` | Candidate A: MakeHuman's man, with only MakeHuman's own sliders, solved against the measurements |
| `extract_c.py`, `candidate_c.py` | Candidate C: Blender Studio's realistic male |
| `build_c.py` | C built up: size added muscle by muscle as shape keys, amounts solved from the outline |
| `define_c.py` | C's muscle definition: his own faint relief brought up area by area, then a sculptor's strokes, on the fine skin |
| `strokes.py`, `recipes/` | Those strokes, with their places read off the reference |
| `before.py` | PR 1186's body in the same studio, for comparison |

Run with Blender's Python (`pip install bpy pillow numpy` on Python 3.11); each script says how in its first lines.

## Where the bodies come from

- **MakeHuman** base mesh and morph targets: CC0 since 2020. `targets.npz` from the PyPI package `makehuman` 1.3.2, `base.npz` from
  Ubuntu's `makehuman-data` package.
- **Blender Studio Human Base Meshes 1.4.1**, "Body Male - Realistic" by Dan Ulrich: CC0, as marked inside the file.
  https://download.blender.org/demo/asset-bundles/human-base-meshes/
- **The reference picture** is another artist's work. It guides the build of the body only, never the face, and neither it nor anything
  cut from it may be committed here.
