# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# WHAT THE HEROES FIND ON THE MAPS (src/data/finds.js says what, src/world/find-props.js stands them there): the Jedi's
# holocrons and kyber, the Mandalorian's lost beskar on its cairn and his lockboxes, the trooper's fallen brothers and their
# supply caches. Written with the long ladders' gear (GEAR_SET=prizes). Each stands on y 0 and faces +z; what is taken or
# opened is a gear of its own, so it can lift away or swing open. The helmets, the planted rifle and the frozen jetpack are
# the heroes' own models, set in place by the game. The keepsakes at the end are what one of them left beside the stones.
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix
from kit import Gear, box, lathe, prism, torus, cut, place, bevel, _obj
from prizes import sweep, ball

def rock(w, h, d, pos, rot=(0, 0, 0), seed=0, n=15, bev=0.012):
    """a split field stone: the hull of a few points thrown on a squashed ball, its edges knocked off"""
    R = random.Random(seed); bm = bmesh.new()
    for i in range(n):
        y = 1 - 2 * (i + 0.5) / n; a = i * 2.39996 + R.uniform(-0.35, 0.35); r = math.sqrt(1 - y * y); k = R.uniform(0.86, 1.08)
        bm.verts.new((math.cos(a) * r * w / 2 * k, max(-0.40, min(0.40, y * 0.62)) * h * R.uniform(0.94, 1.04) / 0.8, math.sin(a) * r * d / 2 * k))
    res = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=0.16, verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _obj(bm, 'rock'); bevel(ob, bev, 1, angle=24)
    return place(ob, pos, rot)

def cairn():
    """fourteen stones, laid by somebody who took their time: broad at the foot, a flat one on top for the helmet"""
    g = Gear('find-cairn'); R = random.Random(7)
    for i in range(7):
        a = i / 7 * math.tau + 0.2; r = 0.36
        g(rock(0.36 + R.uniform(-.03, .05), 0.22 + R.uniform(-.02, .04), 0.29, (math.sin(a) * r, 0.085, math.cos(a) * r), (R.uniform(-.10, .10), a + R.uniform(-.3, .3), R.uniform(-.10, .10)), 20 + i), 'stone' if i % 3 else 'stone2')
    for i in range(5):
        a = i / 5 * math.tau + 0.75; r = 0.205
        g(rock(0.30 + R.uniform(-.02, .04), 0.19, 0.25, (math.sin(a) * r, 0.245, math.cos(a) * r), (R.uniform(-.12, .12), a, R.uniform(-.12, .12)), 40 + i), 'stone2' if i % 2 else 'stone')
    g(rock(0.30, 0.20, 0.30, (0, 0.300, 0), seed=61), 'stone')
    for i in range(3):
        a = i / 3 * math.tau + 0.3; r = 0.105
        g(rock(0.25, 0.145, 0.21, (math.sin(a) * r, 0.400, math.cos(a) * r), (0.05, a, -0.06), 70 + i), 'stone' if i else 'stone2')
    g(rock(0.40, 0.085, 0.34, (0, 0.492, 0.005), (0.02, 0.5, 0.03), 83, bev=0.010), 'stone')
    # a few small ones that have rolled off since
    for x, z, s in ((0.58, 0.28, .12), (-0.55, 0.40, .10), (-0.62, -0.18, .13), (0.30, 0.62, .08)): g(rock(s * 1.3, s * .8, s, (x, s * .26, z), (0, x * 9, 0), int(abs(x) * 99)), 'stone2')

def bar(w=0.190, h=0.046, d=0.078):
    """an ingot: a bar with sloped sides, the smith's cut across its face"""
    bm = bmesh.new(); ring = lambda k, y: [bm.verts.new((sx * (w / 2 - k), y, sz * (d / 2 - k))) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    a, b = ring(0, 0), ring(0.013, h)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(4): j = (i + 1) % 4; bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bevel(_obj(bm, 'bar'), 0.0045, 1, angle=30)

def ingots():
    """three bars of beskar at the foot of the stones: two side by side, one laid across"""
    g = Gear('find-ingots')
    for pos, ry in (((-0.030, 0.0, 0.0), 0.08), ((0.012, 0.0, 0.094), -0.04), ((0.0, 0.0475, 0.046), 1.12)):
        M = lambda ob: place(ob, pos, (0, ry, 0))
        g(M(bar()), 'beskar')
        # the clan's stamp: a ring, and the wave a fold leaves in the metal
        g(M(place(torus(0.0125, 0.0022, n=12, m=4), (0, 0.0465, 0), (math.pi / 2, 0, 0))), 'beskar2', False)
        for k in (-1, 1):
            for q in (0.040, 0.054, 0.066): g(M(box(0.0032, 0.0022, 0.040, pos=(k * q, 0.0465, 0))), 'beskar2', False)

def lockbox():
    """a smuggler's strongbox: ribbed steel, bound corners, a round lock in the front with a light still in it"""
    g = Gear('find-lockbox'); W, H, D = 0.62, 0.300, 0.40
    g(box(W, H, D, pos=(0, H / 2 + 0.030, 0), bev=0.020, segs=2), 'beskar2')
    for x in (-1, 1):
        for z in (-1, 1):
            g(box(0.085, H + 0.016, 0.085, pos=(x * (W / 2 - 0.034), H / 2 + 0.030, z * (D / 2 - 0.034)), bev=0.014), 'beskar')       # the corner posts
            g(lathe([(0.036, 0), (0.042, 0.006), (0.042, 0.026), (0.034, 0.034)], n=10, pos=(x * (W / 2 - 0.055), 0, z * (D / 2 - 0.055))), 'suit')    # its feet
        g(prism([(-0.10, -0.012), (0.10, -0.012), (0.085, 0.055), (-0.085, 0.055)], 0.012, pos=(x * (W / 2 + 0.006), 0.150, 0), bev=0.003), 'suit', False)
        g(sweep([(x * (W / 2 + 0.008), 0.196, -0.085), (x * (W / 2 + 0.050), 0.188, -0.070), (x * (W / 2 + 0.050), 0.188, 0.070), (x * (W / 2 + 0.008), 0.196, 0.085)], 0.0115, m=6), 'strap')      # a handle each end
    for x in (-0.150, 0.150): g(box(0.110, 0.180, 0.012, pos=(x, 0.180, D / 2 + 0.002), bev=0.006), 'suit', False)
    for x in (-0.150, 0.150):
        for i in range(4): g(box(0.086, 0.012, 0.012, pos=(x, 0.120 + i * 0.040, D / 2 + 0.008), bev=0.003), 'beskar2', False)
    g(box(W + 0.010, 0.026, D + 0.010, pos=(0, H + 0.030, 0), bev=0.006), 'beskar')          # the rim
    g(box(W - 0.070, 0.010, D - 0.070, pos=(0, H + 0.036, 0)), 'suit', False)         # (its floor, once the lid is up)

def lockbox_load():
    """what's in it: bars of credits, a stack of pucks and a cell"""
    g = Gear('find-lockbox-load'); H = 0.300
    for i, x in enumerate((-0.200, -0.120, -0.040)): g(box(0.052, 0.034, 0.220, pos=(x, H + 0.054, 0.010), rot=(0, 0.10 * (i - 1), 0), bev=0.005), 'gold', False)
    for i in range(3): g(lathe([(0.030, 0), (0.034, 0.005), (0.034, 0.020), (0.030, 0.025)], n=12, pos=(0.110, H + 0.046 + i * 0.024, -0.060)), 'gold' if i % 2 else 'accent', False)
    g(lathe([(0.020, 0), (0.024, 0.004), (0.024, 0.140), (0.016, 0.152), (0.010, 0.152)], n=10, pos=(0.060, H + 0.066, 0.095), rot=(0, 0, -math.pi / 2)), 'glow', False)

def lockbox_lid():
    """its lid: a low barrel vault, hinged along the back (the origin is the hinge)"""
    g = Gear('find-lockbox-lid'); W, D = 0.62, 0.40
    prof = [(0.0, 0.0), (D, 0.0), (D + 0.002, 0.040), (D - 0.045, 0.098), (D - 0.130, 0.128), (0.130, 0.128), (0.045, 0.098), (-0.002, 0.040)]
    g(prism(prof, W - 0.010, bev=0.010), 'beskar2')
    for x in (-0.235, 0.0, 0.235):
        g(prism([(-0.006, 0.0), (D + 0.006, 0.0), (D + 0.010, 0.043), (D - 0.042, 0.106), (D - 0.128, 0.137), (0.128, 0.137), (0.042, 0.106), (-0.010, 0.043)], 0.062 if x else 0.110, pos=(x, 0, 0), bev=0.005), 'beskar')
    # the lock: a round plate with three bolts drawn in to the light
    g(lathe([(0.066, 0), (0.074, 0.006), (0.074, 0.020), (0.060, 0.028), (0.044, 0.028)], n=20, pos=(0, 0.004, D + 0.004), rot=(math.pi / 2, 0, 0)), 'suit')
    g(lathe([(0.030, 0.0), (0.030, 0.034), (0.020, 0.040)], n=16, pos=(0, 0.004, D + 0.004), rot=(math.pi / 2, 0, 0)), 'lamp', False)
    for i in range(3):
        a = i / 3 * math.tau + math.pi / 2; g(box(0.013, 0.034, 0.014, pos=(math.cos(a) * 0.050, 0.004 + math.sin(a) * 0.050, D + 0.032), rot=(0, 0, a - math.pi / 2), bev=0.003), 'beskar', False)

def cache():
    """the army's own field crate: white plastoid in a grey frame, the company's stripe and its stencil, two carry bars"""
    g = Gear('find-cache'); W, H, D = 0.92, 0.360, 0.50
    g(box(W, H, D, pos=(0, H / 2 + 0.045, 0), bev=0.030, segs=2), 'plate')
    for x in (-W / 2 + 0.050, W / 2 - 0.050):
        g(box(0.070, H + 0.022, D + 0.022, pos=(x, H / 2 + 0.045, 0), bev=0.018), 'grey')
        for z in (-0.17, 0.17): g(box(0.110, 0.050, 0.090, pos=(x, 0.025, z), bev=0.012), 'grey')            # the skids
    for x in (-1, 1): g(sweep([(x * (W / 2 + 0.004), 0.250, -0.120), (x * (W / 2 + 0.060), 0.240, -0.105), (x * (W / 2 + 0.060), 0.240, 0.105), (x * (W / 2 + 0.004), 0.250, 0.120)], 0.0135, m=6), 'grey')
    g(box(W - 0.170, 0.070, 0.010, pos=(0, 0.130, D / 2 + 0.002), bev=0.003), 'mark', False)
    # the stencil: the wheel of the old Republic's stores, and the bars of its count
    g(place(torus(0.050, 0.0075, n=20, m=4), (-0.235, 0.272, D / 2 + 0.004)), 'grey', False)
    for i in range(8):
        a = i / 8 * math.tau; g(box(0.010, 0.030, 0.006, pos=(-0.235 + math.sin(a) * 0.032, 0.272 + math.cos(a) * 0.032, D / 2 + 0.004), rot=(0, 0, -a)), 'grey', False)
    for i, w in enumerate((0.200, 0.145, 0.175)): g(box(w, 0.016, 0.006, pos=(0.110 + w / 2 - 0.1, 0.304 - i * 0.032, D / 2 + 0.003)), 'grey', False)
    g(box(W + 0.012, 0.030, D + 0.012, pos=(0, H + 0.045, 0), bev=0.007), 'grey')              # the seal
    g(box(W - 0.110, 0.010, D - 0.090, pos=(0, H + 0.054, 0)), 'suit', False)

def cache_load():
    """its load: cells in two rows, three grenades, a folded dressing"""
    g = Gear('find-cache-load'); H = 0.360
    for i in range(6):
        for z in (-0.095, 0.035):
            x = -0.330 + i * 0.078; g(lathe([(0.026, 0), (0.030, 0.004), (0.030, 0.030)], n=10, pos=(x, H + 0.060, z)), 'grey', False); g(lathe([(0.0265, 0.030), (0.0265, 0.052), (0.020, 0.058)], n=10, pos=(x, H + 0.060, z)), 'glow', False)
    for x, z in ((0.190, -0.085), (0.275, -0.085), (0.232, -0.010)): g(ball(0.040, (x, H + 0.088, z), n=10, k=6), 'grey', False); g(lathe([(0.012, 0), (0.012, 0.022)], n=8, pos=(x, H + 0.124, z)), 'mark', False)
    g(box(0.150, 0.040, 0.090, pos=(0.250, H + 0.076, 0.105), rot=(0, 0.12, 0), bev=0.012), 'cloth', False)

def cache_lid():
    """its lid, hinged along the back (the origin is the hinge)"""
    g = Gear('find-cache-lid'); W, D = 0.92, 0.50
    prof = [(0.0, 0.0), (D, 0.0), (D, 0.060), (D - 0.040, 0.100), (0.040, 0.100), (0.0, 0.060)]
    g(prism(prof, W, bev=0.014, segs=2), 'plate')
    for x in (-W / 2 + 0.050, W / 2 - 0.050): g(prism([(-0.008, 0.0), (D + 0.010, 0.0), (D + 0.010, 0.064), (D - 0.036, 0.110), (0.036, 0.110), (-0.008, 0.064)], 0.070, pos=(x, 0, 0), bev=0.010), 'grey')
    g(box(0.400, 0.014, D - 0.170, pos=(0, 0.101, D / 2), bev=0.006), 'grey', False)
    g(box(0.340, 0.010, 0.060, pos=(0, 0.110, D / 2), bev=0.003), 'mark', False)
    for x in (-0.230, 0.230):       # two clamps over the front edge, a light in each
        g(box(0.090, 0.090, 0.030, pos=(x, 0.018, D + 0.014), bev=0.008), 'grey'); g(box(0.044, 0.020, 0.010, pos=(x, 0.030, D + 0.032), bev=0.003), 'lamp', False)

def grave():
    """turned earth and a ring of stones, where his brothers had a minute to spare"""
    g = Gear('find-grave'); R = random.Random(3)
    bm = bmesh.new(); n, rows = 16, [(0.47, 0.0), (0.42, 0.055), (0.30, 0.105), (0.14, 0.135)]; rings = []
    for r, y in rows: rings.append([bm.verts.new((math.sin(i / n * math.tau) * r * R.uniform(.94, 1.06), y * R.uniform(.88, 1.10), math.cos(i / n * math.tau) * r * 0.86 * R.uniform(.94, 1.06))) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rings[-1]); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    g(_obj(bm, 'earth'), 'earth')
    for i in range(9):
        a = i / 9 * math.tau + 0.15; s = R.uniform(.85, 1.15)
        g(rock(0.20 * s, 0.150 * s, 0.17 * s, (math.sin(a) * 0.47, 0.045, math.cos(a) * 0.41), (R.uniform(-.2, .2), a, R.uniform(-.2, .2)), 100 + i, n=13), 'stone' if i % 3 else 'stone2')
    for x, z, s in ((0.62, 0.34, .10), (-0.66, 0.10, .12)): g(rock(s * 1.3, s * .8, s, (x, s * .26, z), (0, x * 9, 0), int(abs(x) * 99)), 'stone2')

def tags():
    """his tags, on the cord they came on (the origin is where the cord hangs from)"""
    g = Gear('find-tags')
    loop = [(math.sin(t) * 0.046 * (0.35 + 0.65 * math.sin(math.pi * min(1, k * 1.1))), -0.085 * (1 - math.cos(t)) , 0.0) for k, t in [(i / 16, i / 16 * math.tau) for i in range(17)]]
    g(sweep(loop, 0.0036, m=5), 'strap')
    for i, (x, rz, z) in enumerate(((-0.010, 0.16, 0.004), (0.016, -0.20, -0.004))):
        M = lambda ob: place(ob, (x, -0.170, z), (0, 0.10 * (1 - 2 * i), rz))
        pl = box(0.044, 0.078, 0.0055, pos=(0, -0.040, 0), bev=0.0026); g(M(pl), 'gunMetal')
        g(M(place(torus(0.0072, 0.0020, n=10, m=4), (0, -0.007, 0))), 'strap', False)
        for j, w in enumerate((0.030, 0.022, 0.026)): g(M(box(w, 0.0042, 0.0072, pos=(-(0.030 - w) / 2, -0.026 - j * 0.013, 0))), 'grey', False)

def hollow():
    """a hollow under seven boulders, its mouth to +z and a slab for a roof: where the kyber grows, and where a box is hidden.
    The game's own colliders for it (find-props.js HOLLOW) are these seven places and sizes"""
    g = Gear('find-hollow')
    for i in range(7):
        a = math.pi * (0.32 + i * 0.226); r = 0.95 + (i % 3) * 0.18; h = 1.0 if i in (0, 6) else 1.6 + ((i * 7) % 5) * 0.28
        g(rock(2.05 * r, 1.25 * h, 1.95 * r, (math.sin(a) * 2.5, h * 0.42, math.cos(a) * 2.5), (0.10 * math.sin(i * 2.1), i * 1.3, 0.12 * math.cos(i * 1.7)), 200 + i, n=22, bev=0.045), 'rock' if i % 2 else 'rock2')
    g(rock(3.9, 0.62, 2.35, (0, 2.22, -1.40), (0.05, 0.10, 0.12), 231, n=24, bev=0.045), 'rock')
    for x, z, s in ((1.55, 1.75, .34), (-1.75, 1.50, .42), (-0.95, -1.05, .30), (1.15, -0.90, .36), (2.6, 2.1, .26)): g(rock(s * 1.3, s * .9, s, (x, s * .28, z), (0, x * 5, 0), int(abs(x) * 99), bev=0.02), 'rock2')

def shard(w, h, m=6, tip=0.34, lean=0.0):
    """one kyber crystal: a six-sided spar, thicker above its foot, with a slanted point"""
    bm = bmesh.new(); rows = []
    for y, k in ((0.0, 0.78), (h * 0.30, 1.0), (h * (1 - tip), 0.90)): rows.append([bm.verts.new((math.sin(i / m * math.tau) * w / 2 * k, y + (math.sin(i / m * math.tau) * w * 0.35 if y > h * 0.5 else 0), math.cos(i / m * math.tau) * w / 2 * k)) for i in range(m)])
    top = bm.verts.new((w * 0.10, h, 0)); bm.faces.new(rows[0][::-1])
    for a, b in zip(rows, rows[1:]):
        for i in range(m): j = (i + 1) % m; bm.faces.new((a[i], a[j], b[j], b[i]))
    for i in range(m): bm.faces.new((rows[-1][i], rows[-1][(i + 1) % m], top))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bevel(_obj(bm, 'shard'), w * 0.05, 1, angle=20)

def crystals():
    """a stand of kyber in the rock: the young ones, leaning away from the tall one in the middle (spar)"""
    g = Gear('find-crystals')
    for i, (a, r, w, h, t) in enumerate(((0.3, .30, .20, .92, .34), (1.35, .34, .16, .62, .55), (2.3, .28, .22, 1.02, .30), (3.35, .36, .15, .55, .62), (4.2, .30, .19, .80, .42), (5.3, .35, .17, .66, .50), (0.9, .52, .10, .30, .70), (2.9, .54, .11, .34, .66), (4.75, .55, .10, .28, .75))):
        g(place(shard(w, h), (math.sin(a) * r, 0.0, math.cos(a) * r), (math.cos(a) * t, a, -math.sin(a) * t)), 'kyber' if i % 3 else 'kyber2')
    for i in range(8): a = i / 8 * math.tau; g(rock(0.42, 0.26, 0.36, (math.sin(a) * 0.52, 0.03, math.cos(a) * 0.52), (0, a, 0), 260 + i, n=13, bev=0.015), 'rock2' if i % 2 else 'rock')

def spar():
    """the tall one, ready to be cut"""
    g = Gear('find-spar'); g(place(shard(0.30, 1.42), (0, 0.02, 0), (0.05, 0.4, -0.06)), 'kyber')

def plinth():
    """the stand a holocron was left on: old temple stone, seven-sided, chipped, a gold line under its cap"""
    g = Gear('find-plinth'); n = 7
    g(lathe([(0.47, 0.0), (0.48, 0.07), (0.41, 0.115), (0.37, 0.135)], n=n, bev=0.010), 'stone2')
    g(cut(lathe([(0.345, 0.130), (0.300, 0.420), (0.300, 0.760), (0.335, 0.830)], n=n, bev=0.008), *[box(0.16, 0.36, 0.05, pos=(math.sin((i + .5) / n * math.tau) * 0.292, 0.540, math.cos((i + .5) / n * math.tau) * 0.292), rot=(0, (i + .5) / n * math.tau, 0)) for i in range(n)]), 'stone')
    g(lathe([(0.338, 0.826), (0.346, 0.836), (0.346, 0.858), (0.338, 0.868)], n=n), 'gold', False)
    g(cut(lathe([(0.355, 0.862), (0.425, 0.905), (0.430, 0.975), (0.390, 1.000)], n=n, bev=0.010), box(0.30, 0.12, 0.16, pos=(0.40, 0.985, 0.16), rot=(0.4, 0.7, 0.5))), 'stone2')
    for x, z, s in ((0.52, 0.30, .14), (-0.50, 0.38, .10), (0.24, 0.60, .08)): g(rock(s * 1.3, s * .8, s, (x, s * .28, z), (0, x * 9, 0), int(abs(x) * 99)), 'stone')

def holocron():
    """a Jedi holocron: a cube of blue light in a gold cage, its corners shod, a ring in every face"""
    g = Gear('find-holocron'); s = 0.150
    g(box(2 * s - 0.03, 2 * s - 0.03, 2 * s - 0.03, bev=0.004), 'kyber', False)
    for a in range(3):
        for u in (-1, 1):
            for v in (-1, 1):
                p = [0, 0, 0]; d = [0.026, 0.026, 0.026]; d[a] = 2 * s - 0.05; p[(a + 1) % 3] = u * (s - 0.010); p[(a + 2) % 3] = v * (s - 0.010); g(box(*d, pos=p, bev=0.005), 'gold')
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1): g(box(0.062, 0.062, 0.062, pos=(x * (s - 0.016), y * (s - 0.016), z * (s - 0.016)), bev=0.016), 'gold')
    for rot, pos in (((0, 0, 0), (0, 1, 0)), ((0, 0, 0), (0, -1, 0)), ((math.pi / 2, 0, 0), (0, 0, 1)), ((math.pi / 2, 0, 0), (0, 0, -1)), ((0, 0, math.pi / 2), (1, 0, 0)), ((0, 0, math.pi / 2), (-1, 0, 0))):
        at = [q * (s - 0.010) for q in pos]; face = (math.pi / 2, 0, 0) if pos[1] else (0, 0, 0) if pos[2] else (0, math.pi / 2, 0)
        g(place(torus(0.068, 0.0065, n=16, m=4), at, face), 'gold', False); g(place(torus(0.036, 0.0045, n=12, m=4), at, face), 'gold', False)
        for k in range(4):
            a = k * math.pi / 2 + math.pi / 4; q = Vector((math.cos(a) * 0.094, math.sin(a) * 0.094, 0)); M = Matrix.Rotation(face[0], 3, 'X') if face[0] else Matrix.Rotation(face[1], 3, 'Y'); g(place(place(box(0.050, 0.0085, 0.0085), q, (0, 0, a)), at, face), 'gold', False)

def sith():
    """the other kind: a black pyramid with something red moving in it"""
    g = Gear('find-sith'); r, h = 0.235, 0.330; c = [Vector((math.sin(a) * r, -h * 0.42, math.cos(a) * r)) for a in (i * math.pi / 2 + math.pi / 4 for i in range(4))]; t = Vector((0, h * 0.58, 0))
    bm = bmesh.new(); V = [bm.verts.new(p * 0.90) for p in c]; T = bm.verts.new(t * 0.90); bm.faces.new(V[::-1])
    for i in range(4): bm.faces.new((V[i], V[(i + 1) % 4], T))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); g(_obj(bm, 'core'), 'kyber', False)
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]; g(sweep([a, a.lerp(t, 0.5), t], 0.0165, m=4), 'dark'); g(sweep([a, a.lerp(b, 0.5), b], 0.0185, m=4), 'dark')
        mid = (a + b + t) / 3; up = (t - (a + b) / 2).normalized(); side = (b - a).normalized(); n_ = side.cross(up); n_ = n_ if n_.dot(mid) > 0 else -n_
        for k, w in ((0.30, 0.150), (0.52, 0.095)): p = ((a + b) / 2).lerp(t, k) + n_ * -0.004; g(sweep([p - side * w / 2, p + up * 0.022, p + side * w / 2], 0.0075, m=4), 'dark', False)
    g(ball(0.026, t, n=8, k=5), 'dark')

# ---- the keepsakes
def lamp():
    """an oil lamp somebody still fills"""
    g = Gear('find-lamp')
    g(lathe([(0.070, 0.0), (0.078, 0.010), (0.078, 0.034), (0.052, 0.050)], n=10, bev=0.004), 'gold')
    g(lathe([(0.046, 0.050), (0.056, 0.085), (0.052, 0.130), (0.040, 0.150)], n=10), 'glow', False)
    g(lathe([(0.056, 0.148), (0.060, 0.156), (0.036, 0.186), (0.014, 0.196), (0.014, 0.206)], n=10, bev=0.003), 'gold')
    for i in range(3): a = i / 3 * math.tau; g(sweep([(math.sin(a) * 0.066, 0.040, math.cos(a) * 0.066), (math.sin(a) * 0.070, 0.095, math.cos(a) * 0.070), (math.sin(a) * 0.054, 0.156, math.cos(a) * 0.054)], 0.0050, m=5), 'gold')
    g(sweep([(math.sin(t) * 0.062, 0.196 + 0.075 * (1 - math.cos(t)) , 0) for t in [(-0.98 + i / 10 * 1.96) * math.pi for i in range(11)]], 0.0050, m=5), 'gold')

def wrench():
    """a fitter's wrench, stood in the stones (its foot at the origin)"""
    g = Gear('find-wrench')
    g(box(0.036, 0.46, 0.020, pos=(0, 0.23, 0), bev=0.005), 'gunMetal')
    g(cut(place(lathe([(0.070, 0), (0.070, 0.030)], n=14, bev=0.004), (0, 0.500, -0.015), (math.pi / 2, 0, 0)), box(0.052, 0.110, 0.060, pos=(0.006, 0.560, 0), rot=(0, 0, -0.26))), 'gunMetal')
    g(box(0.044, 0.150, 0.028, pos=(0, 0.170, 0), bev=0.008), 'strap')

def spear():
    """the half of a war spear that came home: a wrapped shaft with a splintered end, and its head laid at the foot"""
    g = Gear('find-spear')
    g(lathe([(0.0165, -0.10), (0.0165, 1.180)], n=8), 'dark')
    for i, (a, h) in enumerate(((0.4, 0.110), (2.2, 0.165), (4.1, 0.075), (5.3, 0.130))): g(place(box(0.0085, h, 0.0065), (math.sin(a) * 0.0080, 1.180 + h / 2 - 0.012, math.cos(a) * 0.0080), (math.cos(a) * 0.10, a, -math.sin(a) * 0.10)), 'dark')
    for y in (0.62, 0.66, 0.70, 0.74, 0.78): g(lathe([(0.0175, 0), (0.0215, 0.006), (0.0215, 0.026), (0.0175, 0.032)], n=8, pos=(0, y, 0)), 'strap')
    for y in (0.56, 0.84): g(lathe([(0.018, 0), (0.0245, 0.006), (0.0245, 0.022), (0.018, 0.028)], n=8, pos=(0, y, 0)), 'beskar')

def spearhead():
    """the other half: the leaf of it, and the stump of the shaft"""
    g = Gear('find-spearhead')
    g(prism([(0, 0.20), (0.034, 0.080), (0.026, 0.0), (0.012, -0.020), (-0.012, -0.020), (-0.026, 0.0), (-0.034, 0.080)], 0.016, bev=0.005), 'beskar')
    g(box(0.006, 0.190, 0.022, pos=(0, 0.090, 0), bev=0.002), 'beskar2', False)
    g(lathe([(0.020, -0.090), (0.020, -0.014), (0.014, 0.0)], n=8), 'beskar2'); g(lathe([(0.0160, -0.170), (0.0160, -0.088)], n=8), 'dark')

def kettle():
    """a trench kettle, black with use"""
    g = Gear('find-kettle')
    g(lathe([(0.082, 0.0), (0.096, 0.012), (0.098, 0.060), (0.080, 0.115), (0.052, 0.134)], n=14, bev=0.004), 'gunMetal')
    g(lathe([(0.054, 0.132), (0.056, 0.140), (0.030, 0.156), (0.012, 0.160), (0.014, 0.176), (0.004, 0.182)], n=12), 'gunDark')
    g(sweep([(0.082, 0.040, 0), (0.128, 0.068, 0), (0.150, 0.120, 0), (0.166, 0.132, 0)], 0.0140, m=7), 'gunMetal')
    g(sweep([(-0.070, 0.112, 0), (-0.064, 0.190, 0), (0.0, 0.228, 0), (0.064, 0.190, 0), (0.070, 0.112, 0)], 0.0070, m=6), 'gunDark')

def rope():
    """a coil of climbing rope, its end cut clean"""
    g = Gear('find-rope'); pts = []
    for i in range(58): t = i / 57; a = t * math.tau * 4.4; r = 0.128 + 0.012 * math.sin(a * 0.73) - 0.018 * t; pts.append((math.sin(a) * r, 0.017 + 0.100 * t, math.cos(a) * r))
    pts += [(0.10, 0.115, 0.17), (0.17, 0.045, 0.22), (0.27, 0.017, 0.21), (0.34, 0.017, 0.15)]
    g(sweep(pts, 0.0165, m=6), 'cloth')
    for a in (0.6, 3.4): g(place(torus(0.062, 0.010, n=12, m=5), (math.sin(a) * 0.122, 0.065, math.cos(a) * 0.122), (0, a, 0)), 'mark')

def books():
    """four books, carried out in the wrong order"""
    g = Gear('find-books'); y = 0.0
    for i, (w, h, d, ry, role) in enumerate(((0.250, 0.046, 0.190, 0.10, 'mark'), (0.220, 0.034, 0.170, -0.22, 'strap'), (0.235, 0.052, 0.160, 0.34, 'grey'), (0.180, 0.028, 0.140, -0.05, 'mark'))):
        M = lambda ob: place(ob, (0.010 * (i % 2), y, 0), (0, ry, 0))
        for e in (0.004, h - 0.004): g(M(box(w, 0.008, d, pos=(0, e, 0), bev=0.0025)), role)
        g(M(box(0.010, h, d, pos=(-w / 2 + 0.005, h / 2, 0), bev=0.003)), role); g(M(box(w - 0.018, h - 0.012, d - 0.016, pos=(0.002, h / 2, 0))), 'plate', False); y += h

def bowl():
    """a soup bowl, and the spoon still in it"""
    g = Gear('find-bowl')
    g(lathe([(0.040, 0.0), (0.044, 0.010), (0.078, 0.036), (0.096, 0.074), (0.089, 0.076), (0.070, 0.044), (0.020, 0.028)], n=14), 'clay')
    g(sweep([(-0.020, 0.036, 0.010), (0.050, 0.074, 0.030), (0.128, 0.122, 0.052)], 0.0065, m=6), 'gunMetal')

def radio():
    """a field set with its key tied down"""
    g = Gear('find-radio')
    g(box(0.240, 0.170, 0.120, pos=(0, 0.095, 0), bev=0.012), 'grey'); g(box(0.250, 0.022, 0.130, pos=(0, 0.150, 0), bev=0.006), 'plate')
    for x, y, r in ((-0.066, 0.092, 0.026), (0.000, 0.106, 0.014), (0.000, 0.064, 0.014)): g(lathe([(r, 0), (r + 0.003, 0.004), (r, 0.014)], n=12, pos=(x, y, 0.060), rot=(math.pi / 2, 0, 0)), 'plate', False)
    g(box(0.070, 0.050, 0.006, pos=(0.066, 0.086, 0.060)), 'glow', False)
    g(sweep([(0.100, 0.150, -0.040), (0.104, 0.360, -0.050), (0.118, 0.560, -0.070)], 0.0042, m=5), 'gunMetal')
    g(box(0.070, 0.022, 0.110, pos=(-0.030, 0.011, 0.150), bev=0.005), 'grey'); g(box(0.022, 0.012, 0.075, pos=(-0.030, 0.034, 0.148), bev=0.003), 'gunMetal'); g(box(0.044, 0.030, 0.020, pos=(-0.030, 0.026, 0.160), bev=0.006), 'mark', False)

ALL = [hollow, crystals, spar, plinth, holocron, sith, lamp, wrench, spear, spearhead, kettle, rope, books, bowl, radio, lockbox_load, cache_load, cairn, ingots, lockbox, lockbox_lid, cache, cache_lid, grave, tags]
