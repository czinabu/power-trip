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


# ======================================================================================================================
# SET PIECES: whole props an arena builder SKINS onto one of its own boxes or cylinders (dress.js skin(): the piece is
# fitted to that prop's own bounds, so collision, cover and climbing stay the layout's) or stands as scenery
# (dress.js setPiece). Authored at a nominal size; only their bounds matter.
# ======================================================================================================================

def fluted(r0, r1, h, flutes=20, depth=0.07, n_per=3):
    """a fluted column shaft: the scalloped section swept up from radius r0 to r1"""
    bm = bmesh.new(); n = flutes * n_per; rings = []
    for (r, y) in ((r0, 0.0), (r0 * 0.995 + r1 * 0.005, h * 0.04), ((r0 + r1) / 2 * 1.012, h * 0.5), (r1, h)):
        ring = []
        for i in range(n):
            a = i * 2 * math.pi / n; k = i % n_per
            rr = r * (1 - depth * (0.0 if k == 0 else 1.0))
            ring.append(bm.verts.new((math.sin(a) * rr, y, math.cos(a) * rr)))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((A[i], A[j], B[j], B[i]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'fluted')

def masonry(g, W, H, D, courses, seed, tone='host', dark_share=0.18, chip=True):
    """a wall of dressed stone blocks in staggered courses (W along x, H up, D through z, its foot at y 0). The top
    course dips a few centimetres here and there and a corner may be chipped, never above H (what you stand on is the
    layout's own box)"""
    R = random.Random(seed); ch = H / courses
    for c in range(courses):
        x = -W / 2 + (R.uniform(0.2, 0.45) if c % 2 else 0)
        y0 = c * ch
        first = True
        while x < W / 2 - 1e-3:
            L = R.uniform(0.55, 0.95)
            if first and x > -W / 2: L = x + W / 2; x = -W / 2   # (the staggered course's first, short block)
            x1 = min(W / 2, x + L)
            if W / 2 - x1 < 0.25: x1 = W / 2
            top = c == courses - 1
            hh = ch - (R.uniform(0.0, 0.06) if top else 0.0)
            dd = D + R.uniform(-0.03, 0.03)
            if top and chip and x1 >= W / 2 and R.random() < 0.6: hh *= R.uniform(0.55, 0.8)   # a chipped end
            ob = box(x1 - x - 0.012, hh - 0.012, dd, pos=((x + x1) / 2, y0 + hh / 2, R.uniform(-0.012, 0.012)), bev=0.022)
            g(ob, 'dark' if R.random() < dark_share else tone)
            x = x1; first = False


# THE TEMPLE (Jedha): fluted columns with a Doric capital and an Attic base, walls of dressed stone, a fallen drum
g = Gear('set-col-fluted')      # the shaft, base radius 1, top 0.84 (temple.js tapers its columns 0.84), 1 tall
g(fluted(1.0, 0.84, 1.0), 'host')
g = Gear('set-cap-doric')       # fitted to the capital block (2.7 r square, 0.45 tall): echinus, annulets and abacus
g(box(2.7, 0.2, 2.7, pos=(0, 0.35, 0), bev=0.03), 'host')
g(lathe([(0.86, 0.0), (0.9, 0.03), (0.9, 0.06), (0.95, 0.08), (1.12, 0.17), (1.24, 0.25)], n=20), 'host')
g(torus(0.9, 0.025, n=20, m=4, pos=(0, 0.045, 0)), 'dark', False)
g = Gear('set-base-attic')      # fitted to the plinth block (2.4 r square, 0.4 tall): a square plinth, torus, scotia, torus
g(box(2.4, 0.18, 2.4, pos=(0, 0.09, 0), bev=0.03), 'host')
g(lathe([(1.12, 0.18), (1.16, 0.23), (1.08, 0.27), (1.0, 0.3), (1.04, 0.34), (0.98, 0.4)], n=20), 'host')
g = Gear('set-drum-fluted')     # a toppled column drum (on its axis: y), a broken lip at one end
g(fluted(1.0, 0.97, 1.0, flutes=14), 'host')
g(lathe([(0.94, 0.0), (0.7, -0.05), (0.3, -0.07), (0.0, -0.06)], n=14), 'dark', False)
for k, (W, H, D, C) in enumerate(((4.0, 1.5, 0.6, 5), (2.6, 1.65, 0.6, 5), (2.2, 1.2, 0.6, 4))):
    masonry(Gear(f'set-ashlar{k}'), W, H, D, C, 30 + k)
g = Gear('set-brazier')         # a bronze bowl on a fluted stem, fitted to the brazier's foot
g(lathe([(0.3, 0.0), (0.34, 0.06), (0.22, 0.12), (0.2, 0.5), (0.26, 0.56), (0.5, 0.82), (0.56, 0.9), (0.5, 0.92), (0.0, 0.84)], n=14), 'host')
g(torus(0.53, 0.035, n=14, m=4, pos=(0, 0.89, 0)), 'lit', False)

# a robed guardian, hands folded on a lowered saber hilt (1 tall, its foot at 0), on a stepped pedestal
g = Gear('set-guardian')
g(box(0.62, 0.08, 0.5, pos=(0, 0.04, 0), bev=0.01), 'dark')
g(lathe([(0.24, 0.08), (0.25, 0.12), (0.2, 0.4), (0.16, 0.62), (0.155, 0.7)], n=12, sx=1.15), 'host')            # the robe
g(lathe([(0.155, 0.7), (0.19, 0.74), (0.2, 0.79), (0.15, 0.84), (0.07, 0.855)], n=12, sx=1.25), 'host')         # shoulders
g(lathe([(0.0, 0.83), (0.085, 0.85), (0.1, 0.9), (0.095, 0.95), (0.06, 0.99), (0.0, 1.0)], n=10), 'host')        # the hood
g(box(0.11, 0.09, 0.03, pos=(0, 0.9, 0.088)), 'dark', False)                                                     # (the face in shadow)
for sx in (-1, 1):   # sleeves folding in to the hilt
    g(box(0.08, 0.2, 0.09, pos=(sx * 0.13, 0.66, 0.08), rot=(0.5, 0, sx * 0.5), bev=0.01), 'host')
g(lathe([(0.022, 0.36), (0.022, 0.58), (0.03, 0.6), (0.03, 0.64)], n=6, pos=(0, 0, 0.17)), 'dark', False)        # the hilt
g(box(0.09, 0.06, 0.07, pos=(0, 0.6, 0.15), bev=0.01), 'host')                                                    # hands
for sx in (-1, 1): g(box(0.03, 0.3, 0.05, pos=(sx * 0.17, 0.25, 0.14), rot=(0.12, 0, sx * -0.08)), 'dark', False)  # robe folds

obs = kit.finish()
for o in obs: print(f'  {o.name}: {len(o.data.polygons)} tris')
tris = kit.export(os.path.abspath(OUT))
print(f'dress.glb: {len(obs)} meshes, {tris} tris, {os.path.getsize(OUT) // 1024} KB')
