# Blender gear pass: the heroes' weapons and gadgets

Every hand-held weapon and the Mando's gadgets are modelled in Blender by the scripts here and ship as one file,
`src/player/model/gear.glb` (inlined into the single-file build). `src/player/model/gear.js` loads it, and each weapon's
build (`weapons.js`, `hilt.js`, `mando.js`) draws the Blender model in place of its procedural shell. A gear the file
lacks draws its procedural shape as before. Compare with `?gear=0`.

What stays the build's own: the blades and glows, lit emitters, cells, lenses and LEDs, the jetpack's nozzle glow and
seams, the repeater's spinner group, the DC-15's module groups and finish overlays. So every hook the game drives works
the same, and the customizer's palette and hilt finishes still paint the models (parts are tagged with palette keys or
roles, not baked colours).

## Rules every model keeps
- Built in the mount's own frame (x right, y up, z to the muzzle; Blender's axes exported as they are), origin on the
  grip point (`weapons.js` FIST), same grip angle and same grip girth, so the hands (old and the new body, PR #752)
  close on it unchanged. `tools/shots/hand-clip.mjs` (from the new body's branch) checks it.
- Small cut details: a part carved with `cut()` draws its ink outline from its uncarved shell (see kit.py), so groove
  walls don't streak.

## Regenerate
1. `python3.11 -m venv v && v/bin/pip install bpy` (or Blender 4.2+).
2. `v/bin/python tools/blender/gear/build.py` (or `blender -b -P tools/blender/gear/build.py`): writes gear.glb and lists
   each mesh's triangles. `GEAR_ONLY=<name>` builds one function; `GEAR_OUT=<path>` writes elsewhere.

3. `GEAR_SET=prizes v/bin/python tools/blender/gear/build.py` writes the second file, `gear-prizes.glb`: what the longer
   ladders hand out and what the heroes find on the maps. `gear.js` loads both, so a new prize goes in the second one and the
   first weapons' models stay as they are.

4. `GEAR_SET=keepsakes v/bin/python tools/blender/gear/build.py` writes the third, `gear-keepsakes.glb`: what the stories leave
   behind (`keepsakes.py`, drawn by `src/world/keepsake-props.js`) and the six plain saber parts of the ceremony (`firstsaber.py`).

Files: `kit.py` (the modelling vocabulary: box, lathe, prism, torus, cut, Gear tags), `pistols.py`, `rifles.py`,
`hilts.py` (each workbench body / emitter / pommel), `sabers.py` (darksaber), `gadgets.py` (jetpacks, missile, vambraces);
for the second file `prizes.py` (saber parts, jetpacks, stocks) and `finds.py` (holocrons, cairns, graves, boxes and what
was left beside them; `src/world/find-props.js` stands them on the maps).

## Seeing it
`npx vite --port 5181 &` then `node tools/shots/gear.mjs <out> [sidearms longguns sabers hilts packs]` shoots each set
before (`?gear=0`) and after, in the game's own renderer. Or open `tools/shots/gear/?set=hilts` in the dev server. The
second file's sets are `hilts2`, `packs2`, `rifles2`, `blasters2` (the Mando's gun finishes), `blades` (lit crystals), and
`finds`, `beskar`, `brothers`.
