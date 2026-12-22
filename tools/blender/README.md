# Blender pass for the hero models

The heroes are still built in code (`src/player/model/jedi.js`, `mando.js`, `trooper.js`): the rig, the outfits,
the customizer, the skin weights and the ink outlines all stay there. Blender only refines the **shape** of each part.
The result ships as `src/player/model/hero-refine.glb`, and `src/player/model/refine.js` swaps a part for its refined
twin as the hero is built (matched by a hash of the part's procedural shape). A part with no twin, such as a new
variant or a part whose code changed, simply draws as before, so the file can never break a hero.

Compare in any page with `?refine=0` (procedural shapes only).

## Regenerate (after changing an outfit's code)

1. Blender 4.2+ (or the `bpy` module: `python3.11 -m venv v && v/bin/pip install bpy`).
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

## The trooper's armour

Modelled on its own in `trooper/` (see its README) and shipped as `hero-trooper.glb`.
