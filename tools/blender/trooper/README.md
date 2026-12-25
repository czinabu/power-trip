# The clone trooper's armour

The playable trooper's armour (Phase II, captain, ARC, Commando, the Phase I bucket, and every locker look) is modelled
here in Python for Blender and ships as `src/player/model/hero-trooper.glb`. Each piece is skinned to the hero rig, so
it moves with every animation already in the game. `src/player/model/body.js` loads it; a slot Blender has pieces for
replaces the shape built in `trooper.js`, which stays as the fallback (`?body=old`).

    python3 tools/blender/trooper/armour.py            # needs the bpy module (pip install bpy); about ten seconds
    FAST=1 python3 tools/blender/trooper/armour.py     # leaves out the painted shade in the creases, for quick looks

- `kit.py`: the modelling kit. A plate is a shape drawn on a surface (a limb, the trunk, the bucket), pressed, given
  thickness and a rounded edge. A `film` is a painted mark or drawn line lying on a plate, with no ink line of its own.
- `armour.py`: the trunk, legs and arms, the painted shade, and the export.
- `helmets.py`, `commando.py`, `options.py`: the buckets, the Katarn kit, and the locker's markings, helmet gear, packs and
  the full legion paint.

A piece's name says when it is worn: `trooper__<material>__<piece>__<slot>-<variant>+<variant>`. The slots and variants are
the ones in `trooper.js`, so a new look is a new variant name here, one there, and a row in `src/data/customize.js`.
The vertex colour carries painted shade (red, 0.5 is unchanged), ink width (green) and shadow bias (blue, 0.5 is neutral).

The Commando's own pack carries `__backpack-standard`: it comes off when the locker straps another one on.

The longer ladders' pieces (markings, helmet gear, backpacks, the command cloak's collar) are in `../prizes_trooper.py`,
which builds this armour first and ships only what is new, as `hero-prizes-trooper.glb`.

The kama is not in here: it is simulated cloth (`trooper.js` `kama`), its trims drawn in the shader.

See it with `npx vite --port 5181 &` then `node tools/shots/trooper-sheet.mjs <out-dir> arc:0.5:full:stand:hgear=macro`.
