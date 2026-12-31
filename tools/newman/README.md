# The new man, on trial behind `?body=new`

Since 2026-12-30 the approved new body stands in the game as the player's Jedi, but only for who opens it with `?body=new` in the address.
Without it nothing of him is loaded and nothing changes.

- **His file** is `public/newman/jedi.bin` (1.8 MB): his joints and how they answer the hero's, his pieces, his clothes and the program that moves them.
  It is served beside the page and not built into it. `src/player/model/newman/file.js` opens it, and says how it is written.
- **In the game** he is `src/player/model/newman/`: `man.js` puts him on, `pose.js` lays the hero's pose on his joints, `clothes.js` with `run.js` and
  `worker.js` keep his clothes moving on a second thread, `belt.js` hangs the saber outside his skirt.
- **His head** is today's hero's, a little larger, so he wears today's faces, hair, beards and marks, whichever are picked, and nothing of them is in his file:
  `head.js` takes them from the hero's own (`src/player/model/hero-jedi.glb`), hangs them on him and moves them as the hero's move. A new hairstyle, beard or mark in the
  customizer reaches him by itself. He has no hood yet, so a raised one shows his hair.
- **Here** is the source of the cloth program in his file: `live.c`, which includes `solver.c`. To build it:

      clang --target=wasm32 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--export=off -Wl,--export=begin \
        -Wl,--export=frame -Wl,--export=draw -Wl,--export=shift -Wl,--export=__heap_base -Wl,--import-memory -Wl,-z,stack-size=131072 -w -o live.wasm live.c

- **Where he is made**: the body, the cut of the clothes and the packing (`game/pack_game.py`) are in `tools/character-lab/` on the branch
  `claude/character-lab-1798617708`; its README says how to go on. Change the cloth program there first, then copy it here.

The body is Blender Studio's Human Base Meshes 1.4.1, "Body Male - Realistic" by Dan Ulrich (CC0), made into a hero.

To take him out again: remove `src/player/model/newman/`, `public/newman/` and this folder, and the places that name `newMan`, `target.man` or `own:`.
