# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE LONG LADDERS' GEAR: the rigid prizes past each mode's first steps (data/saber-parts.js, beskar-forge.js,
# trooper-locker.js): the Jedi's hilts, emitters and pommels, the Mando's packs, the trooper's stocks. Written to a file of
# its own (gear-prizes.glb), so adding one never touches the first weapons' models. Frames and roles are hilts.py's,
# gadgets.py's and rifles.py's.
import math
import bpy, bmesh
from mathutils import Vector, Matrix
from kit import Gear, HULL, box, lathe, prism, torus, cut, place, _obj
from hilts import LO, HI, EMIT, N, spin, activator

def sweep(pts, radii, m=6, flat=1.0, tip=False, up=(0, 0, 1)):
    """a tube along a line of points, a radius for each: horns, claws, cords, snakes. flat < 1 squashes its section"""
    P = [Vector(p) for p in pts]; bm = bmesh.new(); rings = []; side = Vector(up)
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        side = (side - t * side.dot(t)); side = side.normalized() if side.length > 1e-6 else t.orthogonal().normalized()
        b = t.cross(side); r = radii[i] if isinstance(radii, (list, tuple)) else radii
        rings.append([bm.verts.new(p + (side * math.cos(k * 2 * math.pi / m) + b * math.sin(k * 2 * math.pi / m) * flat) * r) for k in range(m)])
    for A, B in zip(rings, rings[1:]):
        for k in range(m):
            j = (k + 1) % m; bm.faces.new((A[k], A[j], B[j], B[k]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'sweep')

def arc(p0, p1, p2, n=8):
    """points along a curve from p0 to p2, pulled toward p1"""
    a, b, c = Vector(p0), Vector(p1), Vector(p2)
    return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in [i / (n - 1) for i in range(n)]]

def turn(p, a):
    """a point turned about the hilt's own axis"""
    x, y, z = p; return (x * math.cos(a) + z * math.sin(a), y, z * math.cos(a) - x * math.sin(a))

def gem(w, h, pos, n=6, waist=0.0):
    """a cut crystal: two points and a belt"""
    bm = bmesh.new(); top = bm.verts.new((0, h / 2, 0)); low = bm.verts.new((0, -h / 2, 0))
    ring = [bm.verts.new((math.sin(i * 2 * math.pi / n) * w / 2, waist, math.cos(i * 2 * math.pi / n) * w / 2)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((ring[i], ring[j], top)); bm.faces.new((ring[j], ring[i], low))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return place(_obj(bm, 'gem'), pos)

def flip(ob):
    """a part turned into its other-hand twin (its uncarved ink shell too)"""
    for o in (ob, HULL.get(ob.name)):
        if o: o.data.transform(Matrix.Diagonal((-1, 1, 1, 1))); o.data.flip_normals(); o.data.update()
    return ob

def own_ink(ob):
    """a cut that changes a part's outline (a slanted mouth, a thumbhole): it wears its own ink, not its uncut shell's"""
    h = HULL.pop(ob.name, None)
    if h: bpy.data.objects.remove(h, do_unlink=True)
    return ob

def ball(r, pos, n=8, k=5, sy=1.0):
    prof = [(max(1e-6, math.sin(i * math.pi / k) * r), -math.cos(i * math.pi / k) * r * sy) for i in range(k + 1)]
    return lathe(prof, n=n, pos=pos)

def petal(w, h, curl, cup, t=0.0045, nu=5, nv=7):
    """a leaf-shaped blade standing on y 0, its tip curling out (+z) and its sides cupped round the blade"""
    bm = bmesh.new(); grid = []
    for j in range(nv):
        v = j / (nv - 1); half = w / 2 * (math.sin(math.pi * min(1, 0.22 + v * 0.80)) ** 0.8) * (1 if v < 0.999 else 0.02)
        row = []
        for i in range(nu):
            u = i / (nu - 1) * 2 - 1
            row.append((u * half, v * h * (1 - 0.12 * curl * v), curl * h * v * v * 0.55 - cup * w * u * u * 0.5))
        grid.append(row)
    for z in (0, 1):
        for row in grid:
            for i, p in enumerate(row): row[i] = p
    lo = [[bm.verts.new((p[0], p[1], p[2] - t / 2)) for p in row] for row in grid]
    hi = [[bm.verts.new((p[0], p[1], p[2] + t / 2)) for p in row] for row in grid]
    for j in range(nv - 1):
        for i in range(nu - 1):
            bm.faces.new((lo[j][i], lo[j + 1][i], lo[j + 1][i + 1], lo[j][i + 1]))
            bm.faces.new((hi[j][i], hi[j][i + 1], hi[j + 1][i + 1], hi[j + 1][i]))
    rim = [(j, 0) for j in range(nv)] + [(nv - 1, i) for i in range(1, nu)] + [(j, nu - 1) for j in range(nv - 2, -1, -1)] + [(0, i) for i in range(nu - 2, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]): bm.faces.new((lo[a[0]][a[1]], lo[b[0]][b[1]], hi[b[0]][b[1]], hi[a[0]][a[1]]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'petal')

# ================= THE JEDI's HILTS =================
def body_frame():
    """two solid ends and three rails between them: the lit chamber shows through"""
    g = Gear('hilt-body-frame')
    g(lathe([(0.035, LO), (0.037, LO + 0.005), (0.037, LO + 0.03), (0.029, LO + 0.038)], n=12), 'metal')
    g(lathe([(0.029, HI - 0.05), (0.037, HI - 0.042), (0.037, HI - 0.005), (0.036, HI)], n=12), 'metal')
    mid, tall = (LO + HI) / 2 - 0.004, HI - LO - 0.06
    spin(3, lambda a: g(box(0.015, tall, 0.009, pos=(math.sin(a) * 0.0315, mid, math.cos(a) * 0.0315), rot=(0, a, 0), bev=0.003), 'metal'), math.pi / 3)
    for y in (-0.105, -0.05, 0.005): g(torus(0.0305, 0.0032, n=12, m=5, pos=(0, y, 0)), 'dark', False)
    g(lathe([(0.010, LO + 0.03), (0.018, LO + 0.05), (0.018, HI - 0.066), (0.010, HI - 0.045)], n=8), 'band', False)
    activator(g, y=HI - 0.026, r=0.036)

def body_warden():
    """six-sided blue enamel, bound and studded in brass"""
    g = Gear('hilt-body-warden')
    g(lathe([(0.037, LO), (0.0355, -0.05), (0.038, HI)], n=6, phase=math.pi / 6, bev=0.002), 'metal')
    for y, h in ((LO, 0.02), (-0.062, 0.012), (HI - 0.03, 0.03)):
        g(lathe([(0.0385, y), (0.0405, y + 0.003), (0.0405, y + h - 0.003), (0.0385, y + h)], n=6, phase=math.pi / 6), 'dark')
    for y in (-0.105, -0.02):
        spin(6, lambda a: g(ball(0.0055, (math.sin(a) * 0.0325, y, math.cos(a) * 0.0325), n=6, k=4), 'dark', False))
    g(place(prism([(-0.011, 0), (0, 0.018), (0.011, 0), (0, -0.018)], 0.01, axis='z', bev=0.002), (0, HI - 0.015, 0.037)), 'band', False)

def body_pilgrim():
    """pale carved wood, a leaf cut round it twice, bound at each end in cord with a bead hung off it"""
    g = Gear('hilt-body-pilgrim')
    t = lathe([(0.0365, LO), (0.0335, -0.125), (0.0355, -0.05), (0.0335, 0.02), (0.038, HI)], n=14)
    for y, off in ((-0.095, 0.0), (-0.015, math.pi / 5)):
        for i in range(5):
            a = off + i * 2 * math.pi / 5
            for s in (-1, 1):
                cut(t, place(box(0.005, 0.045, 0.016), (math.sin(a + s * 0.16) * 0.036, y, math.cos(a + s * 0.16) * 0.036), (0, a + s * 0.16, 0.36 * s)))
    g(t, 'metal')
    for y0, c in ((LO + 0.006, 5), (HI - 0.036, 4)):
        for i in range(c): g(torus(0.0362, 0.0044, n=12, m=5, pos=(0, y0 + i * 0.0082, 0), rot=(0.05, 0, 0.04)), 'dark', False)
    g(sweep(arc((0.02, HI - 0.012, 0.034), (0.028, HI - 0.05, 0.046), (0.023, HI - 0.068, 0.040), 6), 0.0026, m=4), 'dark', False)
    g(ball(0.0085, (0.023, HI - 0.074, 0.040), n=7, k=5), 'band')

def body_serpent():
    """two snakes wound up a black grip, one jade and one gold, their heads laid against the emitter"""
    g = Gear('hilt-body-serpent')
    g(lathe([(0.030, LO), (0.0265, LO + 0.02), (0.0265, HI - 0.02), (0.031, HI)], n=12), 'gunDark')
    turns, n = 2.35, 44
    for s, mat in ((0, 'metal'), (1, 'dark')):
        pts, rad = [], []
        for i in range(n + 1):
            t = i / n; a = s * math.pi + t * turns * 2 * math.pi; y = LO + 0.008 + t * (HI - LO - 0.03)
            R = 0.0288 + 0.005 * max(0, (t - 0.9) / 0.1)
            pts.append((math.sin(a) * R, y, math.cos(a) * R)); rad.append(0.0082 * min(1, 0.28 + t * 6))
        g(sweep(pts, rad, m=6, up=(0, 1, 0)), mat)
        a = s * math.pi + turns * 2 * math.pi + 0.24; y = HI - 0.012
        head = prism([(-0.006, -0.004), (0.006, -0.004), (0.0105, 0.008), (0.006, 0.024), (0, 0.028), (-0.006, 0.024), (-0.0105, 0.008)], 0.011, axis='z', bev=0.003)
        g(place(head, (math.sin(a) * 0.0385, y, math.cos(a) * 0.0385), (0, a, -0.45)), mat)
        for e in (-1, 1):
            b = a + e * 0.17; g(ball(0.0026, (math.sin(b) * 0.044, y + 0.012 - e * 0.004, math.cos(b) * 0.044), n=5, k=3), 'band', False)

def body_ancient():
    """a hilt older than the Order: worn stone, broken at its edges, held in old gold, its script still lit"""
    g = Gear('hilt-body-ancient')
    t = lathe([(0.036, LO), (0.036, LO + 0.03), (0.034, -0.06), (0.0345, 0.0), (0.037, HI)], n=9)
    import random
    R = random.Random(7)
    for v in t.data.vertices:
        k = 1 - R.random() * 0.075; v.co.x *= k; v.co.z *= k
    cut(t, place(box(0.03, 0.02, 0.02), (0.030, LO, 0.022), (0.5, 0.7, 0.4)), place(box(0.02, 0.03, 0.02), (-0.034, 0.052, 0.014), (0.3, 0.2, 0.6)))
    g(t, 'metal')
    for y, h in ((LO + 0.036, 0.011), (HI - 0.042, 0.013)):
        g(lathe([(0.0372, y), (0.0388, y + 0.003), (0.0388, y + h - 0.003), (0.0372, y + h)], n=9), 'dark')
    # the script: three columns of short strokes
    marks = [(0, 0.010, 0.0), (0.004, 0.007, 0.7), (-0.003, 0.009, -0.6), (0, 0.006, 1.2), (0.003, 0.010, 0.2), (-0.004, 0.007, 0.9), (0.002, 0.009, -0.9)]
    for c in range(3):
        a = c * 2 * math.pi / 3 + 0.35
        for i, (dx, h, r) in enumerate(marks[c:] + marks[:c]):
            y = -0.112 + i * 0.0195
            if y > HI - 0.05: continue
            g(place(box(0.0034, h * 1.5, 0.004), (math.sin(a + dx * 28) * 0.0345, y, math.cos(a + dx * 28) * 0.0345), (0, a, r)), 'band', False)

# ================= THE EMITTERS =================
def mouth(g, y=EMIT):
    g(lathe([(0.02, y - 0.012), (0.02, y + 0.001)], n=12), 'dark', False)

def emitter_fang():
    """two long fangs curving in on the blade"""
    g = Gear('hilt-emitter-fang')
    g(lathe([(0.038, HI), (0.046, 0.098), (0.046, 0.12), (0.036, 0.14), (0.031, EMIT), (0.022, EMIT)], n=N, bev=0.001), 'metal')
    g(lathe([(0.0475, 0.106), (0.0475, 0.113)], n=N), 'dark', False)
    for s in (-1, 1):
        g(sweep(arc((0.040 * s, 0.098, 0), (0.074 * s, 0.165, 0), (0.033 * s, 0.252, 0), 9), [0.0125, 0.0135, 0.0135, 0.0125, 0.011, 0.009, 0.0068, 0.0042, 0.0008], m=8, flat=0.62), 'metal')
        g(ball(0.0058, (0.047 * s, 0.108, 0), n=6, k=4), 'band', False)
    mouth(g)

def emitter_swept():
    """a tall tube cut on a long slant"""
    g = Gear('hilt-emitter-swept')
    t = lathe([(0.037, HI), (0.043, 0.092), (0.043, 0.24)], n=20)
    cut(t, lathe([(0.0345, 0.15), (0.0345, 0.26)], n=20), place(box(0.2, 0.2, 0.2), (0, 0.268, 0.075), (0.92, 0, 0)))
    g(own_ink(t), 'metal')
    for y in (0.098, 0.112): g(lathe([(0.0445, y), (0.0445, y + 0.006)], n=20), 'dark', False)
    g(lathe([(0.033, 0.150), (0.033, 0.152), (0.0, 0.152)], n=16), 'dark', False)
    g(box(0.012, 0.05, 0.006, pos=(0, 0.165, -0.0435), bev=0.002), 'band', False)
    mouth(g)

def emitter_lotus():
    """a flower open round the blade: six broad petals over six narrow ones"""
    g = Gear('hilt-emitter-lotus')
    g(lathe([(0.038, HI), (0.043, 0.096), (0.035, 0.112), (0.033, 0.15), (0.029, EMIT - 0.004), (0.022, EMIT - 0.004)], n=N), 'metal')
    def ring(count, w, h, r, y, lean, curl, mat, off):
        for i in range(count):
            a = off + i * 2 * math.pi / count
            p = petal(w, h, curl, 0.42)
            m = Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation(Vector((0, y, r))) @ Matrix.Rotation(lean, 4, 'X')
            p.data.transform(m); p.data.update(); g(p, mat)
    ring(6, 0.038, 0.098, 0.030, 0.104, 0.10, 0.45, 'metal', 0.0)
    ring(6, 0.036, 0.074, 0.035, 0.094, 0.42, 0.95, 'dark', math.pi / 6)
    g(lathe([(0.030, 0.150), (0.030, 0.156)], n=N), 'band', False)
    mouth(g)

def emitter_halo():
    """a lit ring that stands clear of the hilt, held on three fine arms"""
    g = Gear('hilt-emitter-halo')
    g(lathe([(0.038, HI), (0.044, 0.096), (0.044, 0.112), (0.034, 0.126), (0.031, EMIT), (0.022, EMIT)], n=N, bev=0.001), 'metal')
    g(torus(0.066, 0.0062, n=28, m=6, pos=(0, 0.205, 0)), 'band')
    g(torus(0.0755, 0.0036, n=28, m=5, pos=(0, 0.205, 0)), 'metal')
    for i in range(3):
        a = i * 2 * math.pi / 3
        g(sweep([turn(p, a) for p in arc((0, 0.104, 0.040), (0, 0.120, 0.078), (0, 0.205, 0.072), 8)], [0.0075, 0.0072, 0.0066, 0.006, 0.0056, 0.0052, 0.005, 0.005], m=6), 'metal')
    mouth(g)

def emitter_crossguard():
    """two vents set crosswise below the blade, each with a mouth of its own"""
    g = Gear('hilt-emitter-crossguard')
    b = lathe([(0.039, HI), (0.047, 0.094), (0.047, 0.148), (0.036, 0.16), (0.032, EMIT), (0.022, EMIT)], n=8, phase=math.pi / 8, bev=0.002)
    g(b, 'metal')
    for s in (-1, 1):
        q = lathe([(0.0235, 0.03), (0.0235, 0.062), (0.0195, 0.068), (0.0195, 0.094), (0.0225, 0.099), (0.0225, 0.108), (0.013, 0.108)], n=10, pos=(0, 0.121, 0), rot=(0, 0, -math.pi / 2 * s), bev=0.001)
        for z in (-1, 1): cut(q, box(0.022, 0.010, 0.012, pos=(0.081 * s, 0.121, 0.019 * z)))
        g(q, 'metal')
        g(lathe([(0.0145, 0.1), (0.0145, 0.1085)], n=10, pos=(0, 0.121, 0), rot=(0, 0, -math.pi / 2 * s)), 'band', False)
        g(lathe([(0.0165, 0.07), (0.0165, 0.092)], n=10, pos=(0, 0.121, 0), rot=(0, 0, -math.pi / 2 * s)), 'gunDark', False)
    for y in (0.099, 0.139): g(lathe([(0.0485, y), (0.0485, y + 0.004)], n=8, phase=math.pi / 8), 'dark', False)
    mouth(g)

# ================= THE POMMELS (hilt.js draws them 1.3 wide and 1.5 long) =================
def neck_of(g, r=0.030, y=-0.196):
    g(lathe([(0.037, LO), (0.039, LO - 0.006), (r, y)], n=N), 'metal')

def pommel_tassel():
    g = Gear('hilt-pommel-tassel')
    g(lathe([(0.037, LO), (0.041, -0.192), (0.030, -0.207), (0.0, -0.208)], n=N, bev=0.001), 'metal')
    g(place(torus(0.0125, 0.0036, n=12, m=5), (0, -0.215, 0), (0, 0, math.pi / 2)), 'dark')
    g(ball(0.0125, (0, -0.2345, 0), n=8, k=5, sy=0.8), 'silk')
    g(lathe([(0.0095, -0.242), (0.0125, -0.244), (0.0125, -0.250), (0.0095, -0.252)], n=10), 'dark', False)
    # the skirt of threads: a fluted bell, hung a little to one side
    bm = bmesh.new(); rings = []; n = 22
    for (y, r, f) in ((-0.250, 0.010, 0.1), (-0.268, 0.0185, 0.16), (-0.296, 0.0215, 0.2), (-0.318, 0.0205, 0.24), (-0.322, 0.012, 0.1)):
        rings.append([bm.verts.new((math.sin(i * 2 * math.pi / n) * r * (1 + (f if i % 2 else -f)) + (-0.250 - y) * 0.05, y - (0.004 if i % 2 else 0) * (y < -0.31), math.cos(i * 2 * math.pi / n) * r * (1 + (f if i % 2 else -f)))) for i in range(n)])
    for A, B in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((A[i], A[j], B[j], B[i]))
    bm.faces.new(rings[-1]); bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    g(_obj(bm, 'tassel'), 'silk')

def pommel_lantern():
    g = Gear('hilt-pommel-lantern')
    neck_of(g, 0.026, -0.190)
    g(lathe([(0.026, -0.188), (0.039, -0.202), (0.039, -0.208), (0.026, -0.209)], n=6, phase=math.pi / 6), 'metal')
    g(lathe([(0.026, -0.258), (0.039, -0.259), (0.039, -0.266), (0.020, -0.278), (0.0, -0.284)], n=6, phase=math.pi / 6), 'metal')
    spin(6, lambda a: g(box(0.0055, 0.052, 0.0055, pos=(math.sin(a) * 0.0355, -0.2335, math.cos(a) * 0.0355), rot=(0, a, 0)), 'dark'), math.pi / 6)
    g(lathe([(0.010, -0.212), (0.021, -0.224), (0.022, -0.240), (0.010, -0.256)], n=8), 'band', False)

def pommel_coronet():
    """a crown worn upside down below the hand, a stone on every point"""
    g = Gear('hilt-pommel-coronet')
    neck_of(g, 0.024, -0.198)
    c = lathe([(0.026, -0.192), (0.040, -0.200), (0.043, -0.222), (0.039, -0.222), (0.034, -0.204)], n=16, caps=False)
    g(lathe([(0.026, -0.192), (0.041, -0.200), (0.044, -0.222), (0.0, -0.222)], n=16), 'metal')
    for i in range(8):
        a = i * math.pi / 4; big = i % 2 == 0; h = 0.044 if big else 0.026
        pt = prism([(-0.0125, 0), (0.0125, 0), (0.004, -h * 0.72), (0, -h), (-0.004, -h * 0.72)], 0.007, axis='z', bev=0.0015)
        g(place(pt, (math.sin(a) * 0.0405, -0.218, math.cos(a) * 0.0405), (0.12 * 0, a, 0)), 'metal')
        g(ball(0.0062 if big else 0.0045, (math.sin(a) * 0.0405, -0.220 - h, math.cos(a) * 0.0405), n=6, k=4), 'band', False)
    bpy.data.objects.remove(c, do_unlink=True)
    g(lathe([(0.0445, -0.205), (0.046, -0.208), (0.046, -0.214), (0.0445, -0.217)], n=16), 'dark', False)
    g(gem(0.034, 0.052, (0, -0.236, 0), n=6), 'band')

def pommel_codex():
    """a Jedi holocron, a true cube, caged in gold"""
    g = Gear('hilt-pommel-codex')
    neck_of(g, 0.022, -0.200)
    w, h, y = 0.060, 0.052, -0.236
    g(box(w * 0.86, h * 0.86, w * 0.86, pos=(0, y, 0)), 'band', False)
    e = 0.0085
    for a in (-1, 1):
        for b in (-1, 1):
            g(box(e, h, e, pos=(a * w / 2, y, b * w / 2), bev=0.0015), 'dark')
            g(box(w, e * 0.87, e, pos=(0, y + a * h / 2, b * w / 2), bev=0.0015), 'dark')
            g(box(e, e * 0.87, w, pos=(b * w / 2, y + a * h / 2, 0), bev=0.0015), 'dark')
    for a in (-1, 1):
        for b in (-1, 1):
            for c in (-1, 1): g(box(0.0165, 0.0145, 0.0165, pos=(a * w / 2, y + b * h / 2, c * w / 2), bev=0.003), 'metal')
    # a ring on each face, the seal of its keeper
    for a in range(4):
        r = a * math.pi / 2
        g(place(torus(0.0125, 0.0022, n=12, m=4), (math.sin(r) * w * 0.44, y, math.cos(r) * w * 0.44), (math.pi / 2, 0, -r) if a % 2 == 0 else (0, 0, math.pi / 2)), 'dark', False)

def pommel_talon():
    """three claws shut on a splinter of kyber"""
    g = Gear('hilt-pommel-talon')
    neck_of(g, 0.027, -0.198)
    g(lathe([(0.034, -0.190), (0.034, -0.200), (0.022, -0.206), (0.0, -0.206)], n=12), 'dark')
    for i in range(3):
        a = i * 2 * math.pi / 3
        g(sweep([turn(p, a) for p in arc((0, -0.186, 0.024), (0, -0.232, 0.066), (0, -0.284, 0.010), 9)], [0.0085, 0.0098, 0.0100, 0.0094, 0.0084, 0.0072, 0.0056, 0.0036, 0.0008], m=6, flat=0.8), 'metal')
        g(ball(0.0062, turn((0, -0.205, 0.0405), a), n=6, k=4), 'dark', False)   # the knuckle
    g(gem(0.046, 0.078, (0, -0.236, 0), n=6, waist=0.004), 'band')

# ================= THE MANDO's PACKS (over jetpack-standard, in the back joint's frame: its tanks at x ±0.19, z -0.205) =================
def pack_racer():
    """podracer trim: an open intake over each tank, tail fins at the nozzles, a chequer down the core"""
    g = Gear('jetpack-racer')
    for s in (-1, 1):
        x = 0.19 * s
        cowl = lathe([(0.044, 0.165), (0.062, 0.205), (0.070, 0.265), (0.076, 0.330), (0.070, 0.336), (0.062, 0.325), (0.050, 0.235)], n=16, pos=(x, 0, -0.205), caps=False)
        g(cowl, 'beskar')
        g(lathe([(0.0775, 0.300), (0.0790, 0.316), (0.0775, 0.330)], n=16, pos=(x, 0, -0.205), caps=False), 'accent', False)
        g(lathe([(0.0, 0.262), (0.053, 0.262)], n=16, pos=(x, 0, -0.205), caps=False), 'suit', False)
        g(lathe([(0.018, 0.262), (0.016, 0.300), (0.0, 0.322)], n=10, pos=(x, 0, -0.205)), 'accent')
        for i in range(7):
            a = i * 2 * math.pi / 7
            g(place(box(0.006, 0.006, 0.040), (x + math.sin(a) * 0.036, 0.288, -0.205 + math.cos(a) * 0.036), (0, a, 0.5)), 'beskar2', False)
        # tail fins: one raked out and back, one straight back
        fin = prism([(0, 0.075), (0.012, 0.075), (0.105, -0.085), (0.098, -0.125), (0, -0.035)], 0.012, axis='z', bev=0.003)
        g(place(fin, (x + 0.046 * s, -0.155, -0.205), (0, 0 if s > 0 else math.pi, 0)), 'beskar')
        back = prism([(0, 0.075), (0.012, 0.075), (0.085, -0.085), (0.078, -0.120), (0, -0.035)], 0.012, axis='z', bev=0.003)
        g(place(back, (x, -0.155, -0.251), (0, math.pi / 2, 0)), 'accent')
    # the chequered plate over the core
    g(box(0.094, 0.215, 0.010, pos=(0, 0.015, -0.279), bev=0.003), 'beskar')
    for r in range(7):
        for c in range(3):
            if (r + c) % 2 == 0: g(box(0.0265, 0.0265, 0.004, pos=((c - 1) * 0.0275, 0.0975 - r * 0.0275, -0.2845)), 'suit', False)

def pack_falcon():
    """a falcon's wings, folded: five long beskar feathers a side, each laid over the next"""
    g = Gear('jetpack-falcon')
    def feather(L, w):
        k = [(0, 0.36), (0.10, 0.50), (0.45, 0.50), (0.80, 0.40), (1.0, 0.0), (0.86, -0.34), (0.45, -0.46), (0.10, -0.42), (0, -0.30)]
        f = prism([(L * u, w * v) for u, v in k], 0.012, axis='z', bev=0.003)
        for i in range(4):   # barbs cut into its trailing edge
            cut(f, place(box(0.05, 0.004, 0.03), (L * (0.34 + i * 0.15), -w * 0.34, 0), (0, 0, 0.62)))
        return f
    for s in (-1, 1):
        for i, (ang, L) in enumerate(((-0.62, 0.30), (-0.86, 0.38), (-1.08, 0.44), (-1.28, 0.47), (-1.46, 0.45))):
            f = feather(L, 0.086 - i * 0.004)
            at = Vector((0.225 + 0.004 * i, 0.215 - i * 0.030, -0.262 + i * 0.0135))
            place(f, (0, 0, 0), (0.0, -0.16, ang))
            place(f, at)
            if s < 0: flip(f)
            g(f, 'beskar' if i % 2 == 0 else 'beskar2')
        # the shoulder each wing folds on
        g(prism([(0.150 * s, 0.150), (0.240 * s, 0.140), (0.285 * s, 0.205), (0.235 * s, 0.262), (0.160 * s, 0.232)], 0.040, axis='z', pos=(0, 0, -0.262), bev=0.008), 'beskar')
        g(lathe([(0.024, -0.026), (0.024, 0.026)], n=10, pos=(0.222 * s, 0.200, -0.262), rot=(math.pi / 2, 0, 0), bev=0.003), 'accent')

def pack_gate():
    """a ring broken off the gate, its stones bolted over the pack (its light is the build's own: mando.js)"""
    g = Gear('jetpack-gate')
    import random
    R = random.Random(11); C = Vector((0, 0.050, -0.318)); n = 9
    for i in range(n):
        if i == 2: continue   # (the stone that was never found)
        a0 = i * 2 * math.pi / n + 0.03; a1 = (i + 1) * 2 * math.pi / n - 0.03
        r0, r1 = 0.262, 0.322 + (0.020 if i % 3 == 0 else 0.0)
        pts = [(math.sin(a0 + (a1 - a0) * t) * r1, math.cos(a0 + (a1 - a0) * t) * r1) for t in (0, 0.33, 0.67, 1)] + [(math.sin(a0 + (a1 - a0) * t) * r0, math.cos(a0 + (a1 - a0) * t) * r0) for t in (1, 0.5, 0)]
        st = prism(pts, 0.046, axis='z', bev=0.006)
        for v in st.data.vertices: v.co += Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * 0.0028
        am = (a0 + a1) / 2; off = 0.026 if i in (1, 3) else 0.0
        g(place(st, C + Vector((math.sin(am) * off, math.cos(am) * off, -off * 0.4)), (0, 0, -0.10 if i == 3 else 0.08 if i == 1 else 0)), 'suit')
        if i % 3 == 0: g(place(box(0.030, 0.052, 0.012, bev=0.003), C + Vector((math.sin(am) * 0.302, math.cos(am) * 0.302, -0.026)), (0, 0, -am)), 'accent', False)
    # four beskar arms from the pack out to it
    for sx, sy in ((-1, 1), (1, 1), (-1, -1), (1, -1)):
        g(sweep([(0.085 * sx, 0.04 + 0.085 * sy, -0.262), (0.140 * sx, 0.045 + 0.140 * sy, -0.300), (0.198 * sx, 0.050 + 0.198 * sy, -0.312)], [0.014, 0.012, 0.012], m=6), 'beskar')

def pack_cargo():
    """a long road's load: a bedroll down one side, a strongbox down the other, a crate on the back"""
    g = Gear('jetpack-cargo')
    # the bedroll, stood on end, in two straps
    roll = lathe([(0.030, -0.232), (0.056, -0.236), (0.060, -0.215), (0.057, -0.075), (0.061, 0.03), (0.057, 0.165), (0.060, 0.215), (0.056, 0.232), (0.030, 0.228)], n=14, pos=(0.312, -0.010, -0.190))
    g(roll, 'cloth')
    for y in (-0.12, 0.10): g(lathe([(0.0635, y - 0.013), (0.0635, y + 0.013)], n=14, pos=(0.312, -0.010, -0.190)), 'strap', False)
    g(sweep([(0.312 + math.sin(a) * 0.012 * a / 3, 0.221, -0.190 + math.cos(a) * 0.012 * a / 3) for a in [i * 0.8 for i in range(4, 15)]], 0.0035, m=4), 'strap', False)   # the coil of its end
    # the strongbox: a ribbed can with a lid and a handle
    can = lathe([(0.050, -0.150), (0.058, -0.145), (0.058, 0.080), (0.050, 0.092)], n=14, pos=(-0.312, 0.0, -0.190), bev=0.003)
    g(can, 'beskar2')
    for y in (-0.105, -0.055, -0.005, 0.045): g(lathe([(0.0590, y - 0.006), (0.0625, y), (0.0590, y + 0.006)], n=14, pos=(-0.312, 0.0, -0.190)), 'beskar', False)
    g(lathe([(0.052, 0.090), (0.060, 0.096), (0.060, 0.112), (0.040, 0.130), (0.0, 0.132)], n=14, pos=(-0.312, 0.0, -0.190)), 'beskar')
    g(place(torus(0.034, 0.006, n=10, m=5, arc=math.pi), (-0.312, 0.126, -0.190), (math.pi / 2, math.pi / 2, math.pi / 2)), 'strap')
    g(box(0.024, 0.030, 0.012, pos=(-0.312, 0.045, -0.252), bev=0.003), 'accent', False)
    for y in (-0.100, 0.060): g(box(0.13, 0.020, 0.090, pos=(-0.262, y, -0.190), bev=0.004), 'strap', False)
    for y in (-0.120, 0.100): g(box(0.11, 0.022, 0.080, pos=(0.258, y - 0.010, -0.190), bev=0.004), 'strap', False)
    # the crate on the core, in crossed straps
    g(box(0.170, 0.190, 0.090, pos=(0, -0.015, -0.312), bev=0.008), 'strap')
    for x in (-0.052, 0.052): g(box(0.020, 0.196, 0.096, pos=(x, -0.015, -0.312), bev=0.003), 'suit', False)
    for x in (-0.052, 0.052): g(box(0.028, 0.024, 0.010, pos=(x, 0.026, -0.361), bev=0.003), 'beskar', False)
    g(box(0.176, 0.014, 0.096, pos=(0, 0.050, -0.312), bev=0.003), 'suit', False)

# ================= THE TROOPER's STOCKS (rifles.py's frame: behind the receiver, down -z) =================
def stock_marksman():
    """a heavy stock with a thumbhole, its cheek piece raised on two posts and three rounds in the side"""
    g = Gear('dc15-stock-cheek')
    b = prism([(-0.350, -0.022), (-0.225, 0.012), (-0.150, 0.022), (-0.070, 0.056), (-0.070, 0.138), (-0.350, 0.128), (-0.362, 0.055)], 0.050, bev=0.007, taper=0.92)
    cut(b, prism([(-0.205, 0.040), (-0.115, 0.056), (-0.110, 0.092), (-0.200, 0.092), (-0.222, 0.066)], 0.2, bev=0.01))
    g(own_ink(b), 'gunDark')
    for z in (-0.275, -0.185): g(lathe([(0.0075, 0.118), (0.0075, 0.160)], n=8, pos=(0, 0, z)), 'gunMetal', False)
    g(prism([(-0.318, 0.150), (-0.140, 0.150), (-0.128, 0.160), (-0.148, 0.180), (-0.305, 0.184), (-0.325, 0.168)], 0.046, bev=0.008), 'gunMetal')
    g(prism([(-0.386, -0.030), (-0.360, -0.026), (-0.364, 0.132), (-0.388, 0.136), (-0.380, 0.055)], 0.052, bev=0.006), 'gunMetal')
    for i in range(3): g(lathe([(0.0085, -0.018), (0.0085, 0.020), (0.0045, 0.030)], n=8, pos=(0.030, 0.108, -0.255 + i * 0.022)), 'accent', False)
    g(box(0.008, 0.016, 0.078, pos=(0.030, 0.106, -0.233), bev=0.002), 'gunMetal', False)

def stock_carved():
    """a dark wooden stock, worn and oiled, a wing cut into its side and a notch for every duellist"""
    g = Gear('dc15-stock-carved')
    b = prism([(-0.352, 0.002), (-0.270, 0.020), (-0.190, 0.040), (-0.105, 0.040), (-0.070, 0.056), (-0.070, 0.132), (-0.140, 0.136), (-0.205, 0.122), (-0.345, 0.128), (-0.352, 0.120)], 0.052, bev=0.010, segs=2, taper=0.92)
    for i in range(10): cut(b, place(box(0.06, 0.010, 0.0045), (0.0, 0.1255, -0.216 - i * 0.0125), (0.0, 0, 0)))
    for s in (-1, 1):
        for i in range(4):   # the wing: four long strokes fanned from one root
            cut(b, place(box(0.007, 0.0062, 0.088 - i * 0.014), (0.0262 * s, 0.092 - i * 0.0155, -0.265 + i * 0.008), (0.10 + i * 0.10, 0, 0)))
    g(b, 'wood')
    g(prism([(-0.372, -0.002), (-0.350, -0.002), (-0.350, 0.128), (-0.372, 0.132)], 0.054, bev=0.005), 'steel')
    g(box(0.056, 0.092, 0.018, pos=(0, 0.095, -0.078), bev=0.004), 'steel')
    for s in (-1, 1): g(lathe([(0.0075, -0.003), (0.0075, 0.003)], n=8, pos=(0.0265 * s, 0.082, -0.105), rot=(0, 0, math.pi / 2)), 'steel', False)

# ================= THE TROOPER's FINISHES (rifles.py's frame: laid over the receiver's flanks, x ±0.035, and the shroud, a tube of radius 0.032 about y 0.11) =================
BARREL_Y = 0.11
def wrap(rows, r=0.0338, t=0.0016, cols=6):
    """paint laid round the shroud: rows of (z, from, to), the angles measured from straight up towards +x; one shell"""
    bm = bmesh.new(); lo, hi = [], []
    for (z, a0, a1) in rows:
        for lst, R in ((lo, r - t), (hi, r)):
            lst.append([bm.verts.new((math.sin(a0 + (a1 - a0) * i / cols) * R, BARREL_Y + math.cos(a0 + (a1 - a0) * i / cols) * R, z)) for i in range(cols + 1)])
    n = len(rows)
    for j in range(n - 1):
        for i in range(cols):
            bm.faces.new((hi[j][i], hi[j][i + 1], hi[j + 1][i + 1], hi[j + 1][i])); bm.faces.new((lo[j][i], lo[j + 1][i], lo[j + 1][i + 1], lo[j][i + 1]))
    rim = [(j, 0) for j in range(n)] + [(n - 1, i) for i in range(1, cols + 1)] + [(j, cols) for j in range(n - 2, -1, -1)] + [(0, i) for i in range(cols - 1, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]): bm.faces.new((lo[a[0]][a[1]], lo[b[0]][b[1]], hi[b[0]][b[1]], hi[a[0]][a[1]]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'wrap')

def flank(pts, s, t=0.003):
    """a flat piece on the receiver's side (s: 1 right, -1 left), drawn as (z, y)"""
    return prism(pts, t, pos=(0.0355 * s, 0, 0))

def finish_shark():
    """a shark's head painted round the shroud: slate over a pale belly, a red mouth full of teeth, an eye each side"""
    g = Gear('dc15-finish-shark')
    P = math.pi
    g(wrap([(0.280, -1.75, 1.75), (0.665, -1.75, 1.75)], cols=14), 'skin', False)
    g(wrap([(0.280, 1.75, 2 * P - 1.75), (0.665, 1.75, 2 * P - 1.75)], cols=12), 'belly', False)
    g(lathe([(0.0368, 0.664), (0.0372, 0.668), (0.0372, 0.688), (0.030, 0.693)], n=14, pos=(0, BARREL_Y, 0), axis='z'), 'skin')
    for s in (-1, 1):
        # the mouth: open at the nose, closing back to a corner
        top = lambda z: 1.34 + (0.662 - z) * 1.4; low = lambda z: 2.52 - (0.662 - z) * 3.6
        zs = [0.662 - i * 0.022 for i in range(11)]
        rows = [(z, s * top(z), s * max(low(z), top(z) + 0.04)) for z in zs]
        g(wrap(rows, r=0.0350, cols=5), 'mouth', False)
        for i in range(8):   # teeth, above and below
            z0, z1 = zs[i], zs[i + 1]; zm = (z0 + z1) / 2; gap = max(low(zm), top(zm) + 0.04) - top(zm)
            g(wrap([(z0, s * (top(z0) - 0.02), s * (top(z0) + 0.05)), (zm, s * (top(zm) - 0.02), s * (top(zm) + 0.05 + gap * 0.42)), (z1, s * (top(z1) - 0.02), s * (top(z1) + 0.05))], r=0.0360, cols=2), 'teeth', False)
            if gap > 0.25: g(wrap([(z0, s * (low(z0) + 0.02), s * (low(z0) - 0.05)), (zm, s * (low(zm) + 0.02), s * (low(zm) - 0.05 - gap * 0.36)), (z1, s * (low(z1) + 0.02), s * (low(z1) - 0.05))], r=0.0360, cols=2), 'teeth', False)
        g(wrap([(0.595, s * 0.86, s * 0.90), (0.585, s * 0.70, s * 1.06), (0.565, s * 0.62, s * 1.10), (0.545, s * 0.72, s * 1.02), (0.535, s * 0.84, s * 0.90)], r=0.0352, cols=3), 'teeth', False)
        g(wrap([(0.583, s * 0.86, s * 0.94), (0.570, s * 0.78, s * 1.02), (0.558, s * 0.84, s * 0.96)], r=0.0362, cols=2), 'eye', False)
        for i in range(3): g(wrap([(0.405 - i * 0.026, s * 1.05, s * 1.12), (0.395 - i * 0.026, s * 1.30, s * 1.40), (0.400 - i * 0.026, s * 1.66, s * 1.70)], r=0.0350, cols=2), 'eye', False)   # the gills

def finish_scorched():
    """fired until the steel turned: blue at the muzzle, then violet, bronze and straw back to the grip"""
    g = Gear('dc15-finish-scorched')
    cuts = [0.690, 0.625, 0.560, 0.490, 0.415, 0.335, 0.276]
    for i, (z1, z0) in enumerate(zip(cuts, cuts[1:])):
        g(lathe([(0.0332, z0), (0.0336, z0 + 0.004), (0.0336, z1 - 0.004), (0.0332, z1)], n=14, pos=(0, BARREL_Y, 0), axis='z'), 'h%d' % i, False)
    g(lathe([(0.0372, 0.664), (0.0374, 0.668), (0.0374, 0.688), (0.030, 0.692)], n=14, pos=(0, BARREL_Y, 0), axis='z'), 'h0')
    g(lathe([(0.0174, 0.692), (0.0166, 0.900)], n=10, pos=(0, BARREL_Y, 0), axis='z'), 'h0', False)
    g(lathe([(0.0232, 0.900), (0.0250, 0.916), (0.0250, 0.954), (0.0190, 0.961)], n=10, pos=(0, BARREL_Y, 0), axis='z'), 'h1')
    for s in (-1, 1):   # tongues of colour licked back over the receiver
        for i in range(4):
            y = 0.066 + i * 0.022; L = (0.13, 0.19, 0.16, 0.10)[i]
            g(flank([(0.252, y - 0.008), (0.252, y + 0.008), (0.252 - L * 0.55, y + 0.006), (0.252 - L, y + 0.001), (0.252 - L * 0.5, y - 0.007)], s), 'h%d' % (3 + i % 3), False)

def finish_gate():
    """black stone let into the steel, cut with the gate's own script; the cuts are still lit"""
    g = Gear('dc15-finish-gate')
    g(lathe([(0.0345, 0.290), (0.0352, 0.296), (0.0352, 0.650), (0.0345, 0.656)], n=9, pos=(0, BARREL_Y, 0), axis='z'), 'stone')
    for k in range(9):
        a = (k + 0.5) * 2 * math.pi / 9
        for i in range(5):
            if (i * 3 + k * 2) % 4 == 0: continue
            z = 0.330 + i * 0.066 + (k % 3) * 0.010; h = 0.020 + ((i + k) % 3) * 0.011
            g(place(box(0.0036, 0.0030, h), (math.sin(a) * 0.0336, BARREL_Y + math.cos(a) * 0.0336, z), (0, 0, -a)), 'lit', False)
            if (i + k) % 2: g(place(box(0.0125, 0.0030, 0.0036), (math.sin(a) * 0.0336, BARREL_Y + math.cos(a) * 0.0336, z + h / 2), (0, 0, -a)), 'lit', False)
    for s in (-1, 1):
        g(flank([(-0.066, 0.060), (0.226, 0.060), (0.236, 0.076), (0.226, 0.138), (-0.058, 0.138), (-0.074, 0.120)], s, 0.0075), 'stone', False)
        c = (0.178 if s < 0 else 0.032, 0.100)
        if s > 0:
            for i in range(7):   # the broken ring, on the side the pack leaves free
                a = i * 2 * math.pi / 8 + 0.4
                g(place(box(0.0064, 0.0044, 0.0205), (0.0372 * s, c[1] + math.cos(a) * 0.029, c[0] + math.sin(a) * 0.029), (a, 0, 0)), 'lit', False)
            for z in (0.105, 0.135, 0.165, 0.200): g(place(box(0.0064, 0.030 if z != 0.135 else 0.046, 0.0040), (0.0372 * s, 0.100, z)), 'lit', False)
        else:
            for z in (0.205, 0.222): g(place(box(0.0064, 0.040, 0.0040), (0.0372 * s, 0.100, z)), 'lit', False)

def finish_scavenged():
    """kept going with whatever the caches held: tape, a loader's hazard plate, the breastplate of a droid"""
    g = Gear('dc15-finish-scavenged')
    for i in range(6):   # tape wound on the slant round the shroud
        g(place(lathe([(0.0342, -0.0125), (0.0352, -0.010), (0.0352, 0.010), (0.0342, 0.0125)], n=12), (0, BARREL_Y, 0.300 + i * 0.0205), (math.pi / 2 + (0.10 if i % 2 else -0.07), 0, 0.12 * (i % 3 - 1))), 'tape', False)
    g(sweep([(0.030, 0.090, 0.415), (0.040, 0.070, 0.428), (0.036, 0.048, 0.436)], [0.0065, 0.0058, 0.004], m=4, flat=0.3), 'tape', False)   # its loose end
    pl = lathe([(0.0352, 0.470), (0.0362, 0.474), (0.0362, 0.606), (0.0352, 0.610)], n=8, pos=(0, BARREL_Y, 0), axis='z', phase=math.pi / 8)
    g(pl, 'hazard')
    for i in range(4): g(place(lathe([(0.0370, -0.0075), (0.0370, 0.0075)], n=8, phase=math.pi / 8), (0, BARREL_Y, 0.490 + i * 0.034), (math.pi / 2 + 0.42, 0, 0)), 'black', False)
    # the droid's plate on the right flank, a patch riveted on the left
    dp = prism([(-0.055, 0.060), (0.085, 0.056), (0.100, 0.074), (0.094, 0.136), (0.020, 0.146), (-0.050, 0.132)], 0.008, pos=(0.0355, 0, 0), bev=0.002)
    g(dp, 'droid')
    g(flank([(-0.030, 0.076), (0.040, 0.074), (0.044, 0.092), (-0.028, 0.094)], 1, 0.0165), 'red', False)
    for z, y in ((-0.040, 0.070), (0.082, 0.068), (0.080, 0.128), (-0.040, 0.124)): g(lathe([(0.0045, 0.0), (0.0045, 0.003)], n=6, pos=(0.0395, y, z), rot=(0, 0, -math.pi / 2)), 'gunMetal', False)
    g(flank([(0.186, 0.058), (0.246, 0.062), (0.240, 0.140), (0.190, 0.136)], -1, 0.006), 'droid', False)
    # a spare cell strapped under the front of the shroud
    g(box(0.030, 0.026, 0.074, pos=(0, 0.064, 0.352), bev=0.004), 'gunMetal')
    for z in (0.330, 0.374): g(box(0.036, 0.034, 0.010, pos=(0, 0.066, z), bev=0.002), 'tape', False)

ALL = [body_frame, body_warden, body_pilgrim, body_serpent, body_ancient,
       emitter_fang, emitter_swept, emitter_lotus, emitter_halo, emitter_crossguard,
       pommel_tassel, pommel_lantern, pommel_coronet, pommel_codex, pommel_talon,
       pack_racer, pack_falcon, pack_gate, pack_cargo, stock_marksman, stock_carved,
       finish_shark, finish_scorched, finish_gate, finish_scavenged]
