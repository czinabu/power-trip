# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE WORLD DRESSING KIT: the Blender-modelled pieces world/dress.js sets on every arena's props as it bakes them
# (column bases and capitals, collars, rubble, vents, pipe runs) and the set pieces it skins props with (the set-*
# ids: see dress.js). Written to src/world/dress.glb.
#   v/bin/python tools/blender/world/build.py      (or blender -b -P tools/blender/world/build.py)
# Every piece is a unit piece, origin at its foot, y up, sized 1 across (dress.js scales it to the prop it dresses), in
# one of three tones of its host's material: 'host', 'dark' (a value below), 'lit' (a value above). No boolean cuts:
# the arena's ink hull is built from the merged mesh, so a carved groove would streak (see the gear kit's note).
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'gear'))
import bpy, bmesh
from mathutils import Vector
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
            ob = box(x1 - x - 0.012, hh - 0.012, dd, pos=((x + x1) / 2, y0 + hh / 2, R.uniform(-0.012, 0.012)), bev=0.022 if top else 0.0)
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


# GENERIC SETS (any world: the cover pass, the field kit, the cargo and the forests)

def bark(r0, r1, h, n=14, seed=1, rings=5, ridge=0.07):
    """a trunk or a log: an irregular ridged section swept from radius r0 to r1 over h"""
    R = random.Random(seed); prof = [1 - (ridge if i % 2 else 0) * R.uniform(0.4, 1.0) for i in range(n)]
    bm = bmesh.new(); rr = []
    for k in range(rings):
        t = k / (rings - 1); r = r0 + (r1 - r0) * t; tw = 0.12 * t
        ring = []
        for i in range(n):
            a = i * 2 * math.pi / n + tw
            q = r * prof[i] * (1 + R.uniform(-0.015, 0.015))
            ring.append(bm.verts.new((math.sin(a) * q, t * h, math.cos(a) * q)))
        rr.append(ring)
    for A, B in zip(rr, rr[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((A[i], A[j], B[j], B[i]))
    bm.faces.new(list(reversed(rr[0]))); bm.faces.new(rr[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'bark')

def boulder(seed, sub=1, push=0.22):
    """a faceted boulder: an icosphere knocked about, a few faces planed flat (the cel bands read them as chisel cuts)"""
    R = random.Random(seed)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub + 1, radius=0.5)
    planes = [(Vector((R.uniform(-1, 1), R.uniform(-0.3, 1), R.uniform(-1, 1))).normalized(), R.uniform(0.34, 0.42)) for _ in range(4)]
    for v in bm.verts:
        v.co *= 1 + R.uniform(-push, push) * 0.6
        for nrm, d in planes:
            e = v.co.dot(nrm) - d
            if e > 0: v.co -= nrm * e
    lo = min(v.co.y for v in bm.verts)
    for v in bm.verts:
        if v.co.y < lo + 0.08: v.co.y = lo + 0.08
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'boulder')

for i in range(3):
    g = Gear(f'set-rock{i}')
    g(boulder(70 + i * 13), 'host')
    g(place(boulder(90 + i * 7, sub=0), (0.18 - i * 0.1, 0.22, -0.12), (0, i, 0), (0.5, 0.45, 0.5)), 'dark')

g = Gear('set-log')            # a felled trunk along y, its sawn ends showing rings
g(bark(0.5, 0.47, 1.0, n=12, seed=3), 'host')
for y, s in ((-0.002, -1), (1.002, 1)):
    g(lathe([(0.0, 0), (0.42, 0)], n=12, pos=(0, y, 0), rot=(0 if s > 0 else math.pi, 0, 0), caps=False), 'lit', False)
    g(torus(0.24, 0.012, n=12, m=3, pos=(0, y + s * 0.004, 0)), 'dark', False)
g = Gear('set-trunk')          # a standing trunk, base radius 1, top 0.7 (the jungle's taper), ridged bark, a slight twist
g(bark(1.0, 0.7, 1.0, n=16, seed=5, rings=6, ridge=0.09), 'host')
g = Gear('set-trunk-slim')     # a cedar's, top 0.55
g(bark(1.0, 0.55, 1.0, n=14, seed=8, rings=6, ridge=0.09), 'host')

def crate(g, w=1.0, h=1.0, d=1.0, bar=0.09, brace=True):
    g(box(w - bar * 0.6, h - bar * 0.6, d - bar * 0.6, pos=(0, h / 2, 0)), 'dark')
    for sx in (-1, 1):
        for sz in (-1, 1):
            g(box(bar, h, bar, pos=(sx * (w - bar) / 2, h / 2, sz * (d - bar) / 2)), 'host')
        for y in (bar / 2, h - bar / 2):
            g(box(bar, bar, d - bar * 2, pos=(sx * (w - bar) / 2, y, 0)), 'host')
            g(box(w - bar * 2, bar, bar, pos=(0, y, sx * (d - bar) / 2)), 'host')
    if brace:
        L = math.hypot(w - bar * 2, h - bar * 2); a = math.atan2(h - bar * 2, w - bar * 2)
        for sz in (-1, 1): g(box(L, bar * 0.8, bar * 0.5, pos=(0, h / 2, sz * (d / 2 - bar * 0.35)), rot=(0, 0, a * sz)), 'host')
        L = math.hypot(d - bar * 2, h - bar * 2); a = math.atan2(h - bar * 2, d - bar * 2)
        for sx in (-1, 1): g(box(bar * 0.5, bar * 0.8, L, pos=(sx * (w / 2 - bar * 0.35), h / 2, 0), rot=(a * sx, 0, 0)), 'host')
crate(Gear('set-crate'))

g = Gear('set-container')      # a cargo container, 6 long (x), 2.6 tall, 2.4 deep: ribbed sides, corner posts, end doors
W, H, D = 6.0, 2.6, 2.4
g(box(W - 0.2, H - 0.2, D - 0.16, pos=(0, H / 2, 0)), 'host')
for i in range(15):
    x = -W / 2 + 0.4 + i * (W - 0.8) / 14
    for sz in (-1, 1): g(box(0.14, H - 0.36, 0.06, pos=(x, H / 2, sz * (D / 2 - 0.05))), 'host')
for sx in (-1, 1):
    for sz in (-1, 1): g(box(0.18, H, 0.18, pos=(sx * (W / 2 - 0.09), H / 2, sz * (D / 2 - 0.09)), bev=0.02), 'dark')
    for y in (0.09, H - 0.09): g(box(0.18, 0.18, D, pos=(sx * (W / 2 - 0.09), y, 0)), 'dark')
    for sz in (-1, 1): g(box(W, 0.18, 0.18, pos=(0, 0.09 if sx < 0 else H - 0.09, sz * (D / 2 - 0.09))), 'dark')
for z in (-0.35, 0.35): g(box(0.06, H - 0.5, 0.06, pos=(W / 2 + 0.01, H / 2, z)), 'lit', False)   # the door bars
g = Gear('set-tank')           # an upright tank, radius 1, 1 tall: a banded shell and a service ladder
g(lathe([(0.96, 0.0), (1.0, 0.02), (1.0, 0.97), (0.97, 1.0), (0.0, 1.0)], n=18), 'host')   # (the builders cap it with their own dome)
for y in (0.18, 0.45, 0.72): g(lathe([(1.025, y - 0.02), (1.025, y + 0.02)], n=18), 'dark', False)
for sx in (-1, 1): g(box(0.03, 0.82, 0.04, pos=(sx * 0.11, 0.43, 1.02)), 'dark', False)
for k in range(8): g(box(0.22, 0.02, 0.03, pos=(0, 0.1 + k * 0.1, 1.02)), 'dark', False)
g = Gear('set-machine')        # an industrial block, 1 cube: panelled faces with vents, a pipe stack on top
g(box(0.94, 0.92, 0.94, pos=(0, 0.46, 0), bev=0.02), 'host')
g(box(1.0, 0.1, 1.0, pos=(0, 0.05, 0), bev=0.01), 'dark')
for rot in (0, math.pi / 2, math.pi, -math.pi / 2):
    g(place(box(0.6, 0.42, 0.03, pos=(-0.08, 0.5, 0.48), bev=0.01), (0, 0, 0), (0, rot, 0)), 'dark')
    for k in range(4): g(place(box(0.46, 0.04, 0.04, pos=(-0.08, 0.36 + k * 0.09, 0.5)), (0, 0, 0), (0, rot, 0)), 'host', False)
    g(place(box(0.08, 0.7, 0.05, pos=(0.36, 0.48, 0.49)), (0, 0, 0), (0, rot, 0)), 'lit', False)
for x, r in ((-0.22, 0.08), (0.18, 0.11)): g(lathe([(r, 0.92), (r, 1.0)], n=8, pos=(x, 0, 0.1)), 'dark')
g = Gear('set-girder')         # an I-beam column, 1 tall: flanges, a web, base and head plates, rivet strips
g(box(0.9, 1.0, 0.12, pos=(0, 0.5, 0.39)), 'host'); g(box(0.9, 1.0, 0.12, pos=(0, 0.5, -0.39)), 'host')
g(box(0.12, 1.0, 0.7, pos=(0, 0.5, 0)), 'dark')
for y in (0.03, 0.97): g(box(1.0, 0.06, 1.0, pos=(0, y, 0), bev=0.01), 'dark')
for k in range(5): g(box(0.5, 0.025, 0.6, pos=(0, 0.12 + k * 0.19, 0), rot=(0, 0, 0.5 if k % 2 else -0.5)), 'host', False)
g = Gear('set-pillar-broken')  # a stone column snapped off: a fluted shaft with a jagged crown, base radius 1, 1 tall
g(fluted(1.0, 0.88, 0.82, flutes=16), 'host')
R_ = random.Random(4)
for k in range(5):
    a = k * 2 * math.pi / 5 + R_.uniform(-0.3, 0.3); hh = R_.uniform(0.06, 0.18)
    g(place(box(0.55, hh, 0.4, bev=0.015), (math.sin(a) * 0.45, 0.82 + hh / 2, math.cos(a) * 0.45), (R_.uniform(-0.2, 0.2), a, R_.uniform(-0.2, 0.2))), 'host')
g = Gear('set-sandbags')       # a sandbag wall, 3 long (x), 1 tall, 0.9 deep: three courses of bags, offset
for c in range(3):
    y = 0.17 + c * 0.33; n = 5 - (c % 2); off = 0 if c % 2 == 0 else 0.3
    for i in range(n):
        x = -1.5 + 0.3 + off + i * 0.6
        bag = lathe([(0.0, -0.29), (0.17, -0.2), (0.18, 0.2), (0.0, 0.29)], n=5, sx=1.6, phase=0.3)
        g(place(bag, (x, y, ((i + c) % 2) * 0.06 - 0.03), (0, 0, math.pi / 2), (1, 1, 2.0)), 'dark' if (i * 3 + c) % 5 == 0 else 'host')

obs = kit.finish()
for o in obs: print(f'  {o.name}: {len(o.data.polygons)} tris')
tris = kit.export(os.path.abspath(OUT))
print(f'dress.glb: {len(obs)} meshes, {tris} tris, {os.path.getsize(OUT) // 1024} KB')
