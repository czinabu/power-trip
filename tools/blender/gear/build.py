# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE GEAR PASS: models every hero weapon and gadget and writes src/player/model/gear.glb (see README.md).
#   blender -b -P tools/blender/gear/build.py      (or the bpy module: v/bin/python tools/blender/gear/build.py)
#   GEAR_SET=prizes writes the long ladders' gear and the finds instead (prizes.py, finds.py -> gear-prizes.glb)
#   GEAR_SET=keepsakes writes what the stories leave behind, and the first saber's own parts (keepsakes.py, firstsaber.py -> gear-keepsakes.glb)
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit, pistols, rifles, hilts, sabers, gadgets, prizes, finds, keepsakes, firstsaber
SET = os.environ.get('GEAR_SET', '')
OUT = os.environ.get('GEAR_OUT') or os.path.join(HERE, '..', '..', '..', 'src', 'player', 'model', f'gear-{SET}.glb' if SET else 'gear.glb')
ONLY = os.environ.get('GEAR_ONLY', '')

kit.reset()
for fn in ([*prizes.ALL, *finds.ALL] if SET == 'prizes' else [*keepsakes.ALL, *firstsaber.ALL] if SET == 'keepsakes' else [*pistols.ALL, *rifles.ALL, *hilts.ALL, *sabers.ALL, *gadgets.ALL]):
    if ONLY and ONLY not in fn.__name__: continue
    fn()
obs = kit.finish()
for o in obs: print(f'  {o.name}: {len(o.data.polygons)} tris')
tris = kit.export(os.path.abspath(OUT))
print(f'{os.path.basename(OUT)}: {len(obs)} meshes, {tris} tris, {os.path.getsize(OUT) // 1024} KB')
