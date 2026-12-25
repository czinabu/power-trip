# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE GEAR PASS: models every hero weapon and gadget and writes src/player/model/gear.glb (see README.md).
#   blender -b -P tools/blender/gear/build.py      (or the bpy module: v/bin/python tools/blender/gear/build.py)
#   GEAR_SET=prizes writes the long ladders' gear and the finds instead (prizes.py, finds.py -> gear-prizes.glb)
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit, pistols, rifles, hilts, sabers, gadgets, prizes, finds
PRIZES = os.environ.get('GEAR_SET') == 'prizes'
OUT = os.environ.get('GEAR_OUT') or os.path.join(HERE, '..', '..', '..', 'src', 'player', 'model', 'gear-prizes.glb' if PRIZES else 'gear.glb')
ONLY = os.environ.get('GEAR_ONLY', '')

kit.reset()
for fn in ([*prizes.ALL, *finds.ALL] if PRIZES else [*pistols.ALL, *rifles.ALL, *hilts.ALL, *sabers.ALL, *gadgets.ALL]):
    if ONLY and ONLY not in fn.__name__: continue
    fn()
obs = kit.finish()
for o in obs: print(f'  {o.name}: {len(o.data.polygons)} tris')
tris = kit.export(os.path.abspath(OUT))
print(f'{os.path.basename(OUT)}: {len(obs)} meshes, {tris} tris, {os.path.getsize(OUT) // 1024} KB')
