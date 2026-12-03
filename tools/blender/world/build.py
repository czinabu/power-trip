# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE WORLD DRESSING KIT: the Blender-modelled pieces world/dress.js sets on every arena's props as it bakes them
# (column bases and capitals, collars, rubble, vents, pipe runs). Written to src/world/dress.glb.
#   v/bin/python tools/blender/world/build.py      (or blender -b -P tools/blender/world/build.py)
# Every piece is a unit piece, origin at its foot, y up, sized 1 across (dress.js scales it to the prop it dresses), in
# one of three tones of its host's material: 'host', 'dark' (a value below), 'lit' (a value above). No boolean cuts:
# the arena's ink hull is built from the merged mesh, so a carved groove would streak (see the gear kit's note).
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'gear'))
import bpy, bmesh
import kit
from kit import Gear, box, lathe, prism, torus, place, _obj
OUT = os.environ.get('DRESS_OUT') or os.path.join(HERE, '..', '..', '..', 'src', 'world', 'dress.glb')

def rock(seed, n=0):
    """a chiselled stone: an icosphere pushed about at random, flattened a little, sat on its base"""
    R = random.Random(seed)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.5)
    sx, sy, sz = R.uniform(0.8, 1.15), R.uniform(0.45, 0.75), R.uniform(0.75, 1.1)
    for v in bm.verts:
        k = R.uniform(0.82, 1.12)
        v.co.x *= sx * k; v.co.y *= sy * k; v.co.z *= sz * k
    # a flat cut underneath so it sits on the floor
    lo = min(v.co.y for v in bm.verts)
    for v in bm.verts:
        if v.co.y < lo + 0.12: v.co.y = lo + 0.12
    for v in bm.verts: v.co.y -= lo + 0.12
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'rock')

kit.reset()
for i in range(6):
    g = Gear(f'rubble{i}'); g(rock(11 + i * 7), 'host')

# COLUMNS (unit radius 1: dress.js scales by the column's radius; heights are in radii too)
g = Gear('col-base-stone')
g(box(2.5, 0.22, 2.5, pos=(0, 0.11, 0), bev=0.04), 'dark')                                     # the square plinth
g(lathe([(1.18, 0.22), (1.22, 0.29), (1.08, 0.36), (1.12, 0.41), (1.0, 0.47)], n=12), 'host')   # torus, scotia, fillet
g = Gear('col-cap-stone')   # its origin is the shaft's TOP: it rises from 0
g(lathe([(1.0, 0.0), (1.0, 0.08), (0.96, 0.1), (1.12, 0.2), (1.28, 0.3)], n=12), 'host')   # necking and echinus
g(box(2.7, 0.2, 2.7, pos=(0, 0.4, 0), bev=0.04), 'dark')                                        # the abacus
g = Gear('col-band-metal')  # a bolted collar, centred on its origin
g(lathe([(1.08, -0.1), (1.12, -0.07), (1.12, 0.07), (1.08, 0.1)], n=12), 'dark')
for i in range(4):   # its bolt heads
    a = i * math.pi / 2 + math.pi / 4
    g(place(box(0.1, 0.1, 0.05), (math.sin(a) * 1.14, 0, math.cos(a) * 1.14), (0, a, 0)), 'host', False)
g = Gear('col-foot-metal')  # a heavy footing: a square base plate with a chamfered collar
g(box(2.6, 0.16, 2.6, pos=(0, 0.08, 0), bev=0.04), 'dark')
g(lathe([(1.3, 0.16), (1.18, 0.4), (1.0, 0.46)], n=12), 'host')

# METAL FACES (unit 1 x 1 on the face, depth along +z out of it)
g = Gear('vent')   # a louvred grille in a frame, 1 wide, 1 tall
g(prism([(-0.5, 0.0), (0.5, 0.0), (0.5, 1.0), (-0.5, 1.0)], 0.06, axis='z', pos=(0, 0, 0.03), bev=0.012), 'dark')
for i in range(6): g(place(box(0.84, 0.05, 0.12), (0, 0.15 + i * 0.14, 0.07), (-0.5, 0, 0)), 'host')
g = Gear('pipes')  # a run of three pipes up a wall, 1 tall, with two brackets
for x, r in ((-0.22, 0.09), (0.0, 0.12), (0.24, 0.07)): g(lathe([(r, 0.0), (r, 1.0)], n=6, pos=(x, 0, r + 0.04), caps=False), 'host')
for y in (0.15, 0.85): g(box(0.7, 0.06, 0.3, pos=(0, y, 0.12), bev=0.01), 'dark')
g = Gear('panel')  # a raised hatch panel with a handle bar, 1 x 1
g(box(1.0, 1.0, 0.05, pos=(0, 0.5, 0.025), bev=0.015), 'lit')
g(box(0.5, 0.06, 0.06, pos=(0, 0.75, 0.08), bev=0.01), 'dark', False)

obs = kit.finish()
for o in obs: print(f'  {o.name}: {len(o.data.polygons)} tris')
tris = kit.export(os.path.abspath(OUT))
print(f'dress.glb: {len(obs)} meshes, {tris} tris, {os.path.getsize(OUT) // 1024} KB')
