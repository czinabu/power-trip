# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE MANDALORIAN'S OUTFIT, modelled piece by piece in Blender on the hero body (kitlib.py). Writes hero-mando.glb.
#   python tools/blender/mando.py        (Blender's bpy module; see README.md)
#
# How it is drawn, so later pieces match:
#   - BIG shapes first: a broad bucket, a square cuirass, the cowl and the pauldrons make the silhouette; the arms and
#     thighs are left plain between them. Detail gathers at the visor, the belt and the wrists, nowhere else.
#   - The player sees his back nearly all the time, so the back of the helmet, the cowl and the back plate are finished.
#   - Armour is pressed plate over a padded flight suit: a bevelled rim that catches light, a dark gap round it.
#   - Colour is the customizer's: beskar (main plate), beskar2 (second plate), accent, suit, strap (leather), cloth
#     (cape), visor. A piece only paints light and shadow over it.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *

HELMS = 'helmet-tvisor+clean+crest'; ARMS = 'arms-pauldrons+heavy+bare'; T = 'torso-cuirass'; LG = 'legs-armored'; HELM = HELMS + '+owl'
fold = lambda x: abs(math.sin(x))          # a run of folds: round backs, sharp valleys
def wob(p, s, k=1.0): return noise.noise(Vector(p) * s) * k

# ================= THE HELMET =================
# Drawn as rows (bottom to top) and columns (round from the middle of the face to the back) that bend to follow the
# visor's own edges, so the T is cut clean with no stepping. th: 0 the front, pi the back.
H = JOINT['head']; Y0, YT = 1.972, 2.432
def visor_of(kind):
    """the visor's edges for a kind of helmet. YB, YA: the bar's lower and upper edge; STEM: the stem's half-width
       (radians); CHEEK: below the bar, the hard line the cheek is pressed in to"""
    global YB, YA, STEM, CHEEK, BAR
    if kind == 'owl':      # the Nite Owls': the brow drawn down to the middle, the bar swept round the cheekbones
        BAR = 1.06
        YB = lambda th: 2.150 - 0.022 * bump(th, 0.52, 0.26) + 0.044 * smooth(0.55, 1.1, th)
        YA = lambda th: 2.200 + 0.034 * smooth(0.02, 0.95, th)
        STEM = lambda y: lerp(0.21, 0.13, smooth(1.97, 2.15, y))
        CHEEK = lambda y: lerp(0.52, BAR, smooth(1.965, 2.15, y) ** 1.3)
    else:                  # the old T: a level bar that lifts toward the ears, a stem that opens upward
        BAR = 0.98
        YB = lambda th: 2.166 + 0.016 * smooth(0.25, 1.1, th)
        YA = lambda th: 2.226 + 0.004 * math.cos(th)
        STEM = lambda y: lerp(0.105, 0.2, smooth(1.97, 2.17, y))
        CHEEK = lambda y: lerp(0.60, BAR, smooth(1.965, 2.165, y))
visor_of('t')
def bottom(th): return Y0 + 0.018 * smooth(0.5, 1.3, th) - 0.012 * smooth(2.0, 2.9, th) + 0.01 * (1 - smooth(0.0, 0.3, th))
def helmet_r(th, y):
    """the bucket's own surface: how far out it stands at angle th, height y"""
    w, df, db = 0.152, 0.180, 0.170
    c, s = math.cos(th), abs(math.sin(th)); d = df if c > 0 else db; e = 2.55
    r = ((s / w) ** e + (abs(c) / d) ** e) ** (-1 / e)
    # the profile: a jaw drawn in a little, walls near upright, a round crown
    r *= lerp(0.925, 1.0, smooth(1.97, 2.2, y)) if c > 0 else lerp(0.985, 1.0, smooth(1.97, 2.1, y)) + 0.05 * (1 - smooth(1.965, 2.03, y))
    if y > 2.245: r *= max(0.0, 1 - ((y - 2.245) / (YT - 2.245)) ** 2.25) ** (1 / 2.25)
    # the brow: a band standing proud over the visor, the dome set back behind it
    r += 0.0085 * smooth(YA(min(th, 1.1)) - 0.007, YA(min(th, 1.1)) - 0.001, y) * (1 - smooth(2.262, 2.268, y)) * (1 - 0.55 * smooth(1.3, 1.9, th))
    # the cheeks: pressed in below the bar, from beside the stem to a hard line that sweeps back to the jaw
    c1 = CHEEK(y); r -= 0.016 * smooth(STEM(y) + 0.055, STEM(y) + 0.095, th) * (1 - smooth(c1 - 0.05, c1, th)) * (1 - smooth(YB(th) - 0.026, YB(th) - 0.016, y))
    # the ear's sunk panel, and a step round the nape
    r -= 0.004 * smooth(1.8, 1.84, th) * smooth(2.075, 2.08, y) * (1 - smooth(2.262, 2.268, y)) * (1 - smooth(2.6, 2.64, th))
    return r
def hp(th, y, sgn, off=0.0):
    r = helmet_r(th, y) + off; return Vector((math.sin(th) * r * sgn, y, math.cos(th) * r - 0.002))

def bucket(HELM):
    # columns (key angle at a height), rows (key height at an angle): the visor's cells fall exactly between them
    us = [('s', k / 3) for k in range(4)] + [('i', 0.055), ('i', 0.095)] + [('b', k / 7) for k in range(1, 7)] + [('e', 0.05), ('e', 0.0)] + [('r', k / 17) for k in range(1, 18)]
    def th_of(u, y):
        k, x = u; st = STEM(min(y, 2.226)); c1 = CHEEK(y)
        return st * x if k == 's' else st + x if k == 'i' else c1 - x if k == 'e' else lerp(st + 0.095, c1 - 0.05, x) if k == 'b' else lerp(c1, math.pi, x)
    rows = [('l', k / 7) for k in range(7)] + [('u', 0.026), ('u', 0.016), ('u', 0.0)] + [('v', k / 3) for k in range(1, 4)] + [('w', k / 3) for k in range(1, 4)] + [('d', k / 13) for k in range(1, 13)]
    def y_of(v, th):
        k, x = v; a, b = YA(min(th, 1.1)), YB(min(th, 1.1)); brow = 2.2655
        return lerp(bottom(th), b - 0.026, x) if k == 'l' else b - x if k == 'u' else lerp(b, a, x) if k == 'v' else lerp(a, brow, x) if k == 'w' else brow + (YT - brow) * math.sin(x * math.pi / 2) ** 0.93
    M, G = Mesh(), Mesh(); nu, nv = len(us), len(rows)
    ids = {}
    def shade(th, y, v, u):
        s = 1.0
        if v[0] == 'w': s = 1.12
        if v[0] == 'd' and v[1] < 0.1: s = 0.86
        if v[0] in 'lu' and v[1] != 0.0 or v[0] == 'l':
            if u[0] == 'b' or (u[0] in 'ie' and u[1] in (0.095, 0.05)): s = 0.80 if v != ('u', 0.016) else 1.0   # the pressed cheek sits in shadow
            if u in (('e', 0.0), ('s', 1.0), ('i', 0.055)): s = 1.28                    # and its edge catches the light
        return s
    for sgn in (1, -1):
        for i, u in enumerate(us):
            for j, v in enumerate(rows):
                y = y_of(v, 0.5); th = th_of(u, y)
                for _ in range(3): y = y_of(v, th); th = th_of(u, y)
                if (i == 0 or i == nu - 1) and sgn < 0: ids[(sgn, i, j)] = ids[(1, i, j)]; continue
                ids[(sgn, i, j)] = M.vert(hp(th, y, sgn), shade(th, y, v, u))
    col = lambda i: us[i][0]
    visor = lambda i, j: (j + 1 <= 9 + 3 and us[i + 1][0] == 's') or (9 <= j < 12 and us[i + 1][0] in 'ibe')
    top = M.vert((0, YT + 0.001, -0.002)); rim = {}
    IN = 0.02
    def sunk(k):   # the visor's edge taken straight in, behind the plate
        if k not in rim:
            p = M.v[k]; d = Vector((p.x, 0, p.z)).normalized(); rim[k] = M.vert(p - d * IN, 0.45)
        return rim[k]
    for sgn in (1, -1):
        A = lambda i, j: ids[(sgn, i, j)]
        for i in range(nu - 1):
            for j in range(nv - 1):
                q = (A(i, j), A(i + 1, j), A(i + 1, j + 1), A(i, j + 1))
                if not visor(i, j): M.f.append(q); continue
                pv = [M.v[k] for k in q]
                g = [G.vert(p - Vector((p.x, 0, p.z)).normalized() * (IN - 0.003)) for p in pv]; G.f.append(tuple(g))
                for (a, b, ni, nj) in ((A(i, j), A(i + 1, j), i, j - 1), (A(i + 1, j), A(i + 1, j + 1), i + 1, j), (A(i + 1, j + 1), A(i, j + 1), i, j + 1), (A(i, j + 1), A(i, j), i - 1, j)):
                    if ni < 0 or nj < 0 or not visor(ni, nj) if (0 <= ni < nu - 1) else ni >= 0:
                        if ni < 0: continue
                        M.f.append((a, b, sunk(b), sunk(a)))
            M.f.append((A(i, nv - 1), A(i + 1, nv - 1), top))
    # the rim at the bottom, turned in under itself so the bucket has an edge and a dark inside
    for sgn in (1, -1):
        lo = [ids[(sgn, i, 0)] for i in range(nu)]
        r1 = [M.vert(M.v[k] * 1.0 + Vector((-M.v[k].x * 0.10, -0.004, -M.v[k].z * 0.10)), 0.6) for k in lo]
        r2 = [M.vert(Vector((M.v[k].x * 0.72, M.v[k].y + 0.05, M.v[k].z * 0.72)), 0.3) for k in lo]
        for i in range(nu - 1): M.f.append((lo[i], r1[i], r1[i + 1], lo[i + 1])); M.f.append((r1[i], r2[i], r2[i + 1], r1[i + 1]))
    weld(G); M.outward(); face_out(G)
    HD = {'head': 1.0}
    # the plate's own rim lights: nothing here bends, so it all rides the head
    piece(f'mando__beskar__bucket__{HELM}', M, HD, ink=0.8, ao=0.8)
    piece(f'mando__visor__glass__{HELM}', G, HD, ink=0, occlude=False, ao=0)
def helmet():
    HD = {'head': 1.0}
    visor_of('owl'); bucket('helmet-owl'); owl(); visor_of('t'); bucket(HELMS)
    on_shell = lambda sgn, off=0.0: (lambda u, v: (hp(u, v, sgn, off), (hp(u, v, sgn, 0.01) - hp(u, v, sgn)).normalized()))
    at = lambda sgn, mid: (lambda u, v: on_shell(sgn)(mid + u / 0.165, v))
    for s, x in SIDES:
        # the ear: a tall cap with a sunk middle, the rangefinder's mount on one side
        add_plate(f'mando__beskar2__ear{s}__{HELM}', [(-0.03, 2.275), (0.03, 2.275), (0.034, 2.12), (0.02, 2.075), (-0.02, 2.075), (-0.034, 2.12)], at(x, 1.56), HD, lift=0.0, thick=0.022, bevel=0.007, crown=0, ink=0.55)
        add_plate(f'mando__suit__earpit{s}__{HELM}', [(-0.014, 2.25), (0.014, 2.25), (0.014, 2.17), (-0.014, 2.17)], at(x, 1.56), HD, lift=0.012, thick=0.013, bevel=0.003, crown=0, r=0.006, ink=0, tone=0.8)
        # two short slots in the jaw behind the cheek
        for k in range(2):
            add_plate(f'mando__suit__slot{s}{k}__{HELM}', [(-0.004, 2.075 - k * 0.026), (0.022, 2.079 - k * 0.026), (0.022, 2.067 - k * 0.026), (-0.004, 2.063 - k * 0.026)], at(x, 1.2), HD, lift=0, thick=0.0025, bevel=0.0015, crown=0, r=0.004, ink=0, tone=0.55)
    # the back of the bucket: what the player looks at. A raised keel over the crown, a slatted vent, a nape plate
    def keel(u, v):   # u across, v: distance back along the crown from the brow
        a = v; y = 2.2655 + (YT - 2.2655) * math.sin(clamp(a) * math.pi / 2) if a <= 1 else 2.2655 + (YT - 2.2655) * math.sin(clamp(2 - a) * math.pi / 2)
        r = helmet_r(0.0 if a <= 1 else math.pi, y) - 0.0; z = (r if a <= 1 else -r) - 0.002; n = Vector((u * 2, y - 2.24, z)).normalized(); return Vector((u, y, z)), n
    K = Mesh(); R = []
    for k in range(23):
        v = lerp(0.42, 1.93, k / 22); e = smooth(0, 0.12, k / 22) * smooth(0, 0.06, 1 - k / 22); w = lerp(0.010, 0.019, e); h = lerp(0.001, 0.010, e)
        R.append(K.ring([keel(u, v)[0] + keel(0, v)[1] * q for u, q in ((-w, -0.004), (-w * 0.8, h * 0.8), (-w * 0.45, h), (w * 0.45, h), (w * 0.8, h * 0.8), (w, -0.004))], 1.0))
        for i, s in zip(R[-1], (0.6, 1.25, 1.05, 1.05, 1.25, 0.6)): K.s[i] = s
    for a, b in zip(R, R[1:]): K.bridge(a, b, closed=False)
    face_out(K); piece('mando__beskar__keel__helmet-tvisor+clean', K, HD, ink=0.4)
    piece('mando__accent__keelcrest__helmet-crest', crest(), HD, ink=0.8)
    rear = lambda u, v: on_shell(1 if u >= 0 else -1)(math.pi - abs(u) / 0.178, v)
    add_plate(f'mando__beskar2__nape__{HELM}', [(-0.085, 2.225), (0.085, 2.225), (0.098, 2.11), (0.075, 2.035), (-0.075, 2.035), (-0.098, 2.11)], rear, HD, lift=0, thick=0.009, bevel=0.006, crown=0, ink=0.5)
    for k in range(5):
        add_plate(f'mando__suit__vent{k}__{HELM}', [(-0.03, 2.205 - k * 0.019), (0.03, 2.205 - k * 0.019), (0.03, 2.196 - k * 0.019), (-0.03, 2.196 - k * 0.019)], rear, HD, lift=0.006, thick=0.0055, bevel=0.002, crown=0, r=0.003, ink=0, tone=0.55)
    # the hunter's rangefinder: a stalk off the ear with a lens
    fx = lambda y: hp(1.56, y, -1, 0.026)
    p0 = fx(2.2); piece('mando__suit__stalk__helmet-tvisor', box((p0.x, 2.33, p0.z), (0.014, 0.24, 0.022), 0.004, 1.2), HD, ink=0.55)
    piece('mando__beskar2__stalkjoint__helmet-tvisor', box((p0.x, 2.225, p0.z), (0.024, 0.05, 0.04), 0.007), HD, ink=0.5)
    piece('mando__accent__lens__helmet-tvisor', box((p0.x, 2.452, p0.z + 0.012), (0.024, 0.036, 0.052), 0.007), HD, ink=0.55)
    # the crested helmet's swept cheek plates
    for s, x in SIDES:
        add_plate(f'mando__beskar2__cheek{s}__helmet-crest', [(-0.05, 2.15), (0.035, 2.158), (0.06, 2.08), (0.03, 1.995), (-0.035, 2.0), (-0.075, 2.06)], at(x, 1.02), HD, lift=0.002, thick=0.012, bevel=0.005, crown=0.002, ink=0.6)

def shell(u, v):
    """the bucket drawn on as a sheet: u the angle from the middle of the face (+ his right), v the height"""
    g = 1 if u >= 0 else -1; p = hp(abs(u), v, g); return p, (hp(abs(u), v, g, 0.01) - p).normalized()
def owl():
    """the Nite Owls' helmet: swept brow wings that run back past the ears, and the owl's beak between them"""
    HD = {'head': 1.0}
    for s, x in SIDES:
        wing = [(0.05, 2.214), (0.10, 2.262), (0.55, 2.300), (1.10, 2.342), (1.95, 2.372), (1.62, 2.312), (1.12, 2.262), (0.55, 2.236)]
        add_plate(f'mando__beskar2__wing{s}__helmet-owl', [(a * 0.165 * x, y, 0.004) for a, y in wing], lambda u, v: shell(u / 0.165, v), HD, lift=0.007, thick=0.010, bevel=0.005, crown=0, ds=0.018, ink=0.5)
    add_plate('mando__accent__beak__helmet-owl', [(0, 2.350), (0.020, 2.282), (0.007, 2.212), (-0.007, 2.212), (-0.020, 2.282)], lambda u, v: shell(u / 0.165, v), HD, lift=0.006, thick=0.010, bevel=0.004, crown=0.001, r=0.003, ds=0.014, ink=0.4)

def crest():
    """the raised fin from brow to nape, tallest behind the crown"""
    K = Mesh(); R = []
    for k in range(25):
        u = k / 24; v = lerp(0.12, 1.9, u); a = min(v, 2 - v); y = 2.2655 + (YT - 2.2655) * math.sin(clamp(a) * math.pi / 2)
        r = helmet_r(0.0 if v <= 1 else math.pi, y); z = (r if v <= 1 else -r) - 0.002; n = Vector((0, y - 2.24, z)).normalized(); p = Vector((0, y, z))
        h = 0.012 + 0.058 * smooth(0, 0.62, u) * (1 - smooth(0.7, 1.0, u)); w = 0.02
        R.append(K.ring([p + Vector((q * w, 0, 0)) + n * t for q, t in ((-1, -0.006), (-0.85, h * 0.5), (-0.35, h), (0.35, h), (0.85, h * 0.5), (1, -0.006))]))
        for i, s in zip(R[-1], (0.6, 0.95, 1.3, 1.3, 0.95, 0.6)): K.s[i] = s
    for a, b in zip(R, R[1:]): K.bridge(a, b, closed=False)
    K.cap(R[0], True); K.cap(R[-1]); return K.outward()

def weld(M, d=1e-5):
    seen, to = {}, []
    v, s = [], []
    for p, x in zip(M.v, M.s):
        k = tuple(round(c / d) for c in p)
        if k not in seen: seen[k] = len(v); v.append(p); s.append(x)
        to.append(seen[k])
    M.v, M.s, M.f = v, s, [tuple(to[i] for i in f) for f in M.f]; return M
def face_out(M, c=None):
    """an open sheet wound to face away from the middle of the figure it lies on"""
    out = []
    for f in M.f:
        P = [M.v[i] for i in f]; n = sum(((P[i] - P[0]).cross(P[i + 1] - P[0]) for i in range(1, len(P) - 1)), Vector()); m = sum(P, Vector()) / len(P)
        q = Vector(c) if c else Vector((0, min(m.y, 2.24), 0)); out.append(f if n.dot(m - q) > 0 else tuple(reversed(f)))
    M.f = out; return M
def add_plate(name, outline, at, weight='plate', ink=0.8, shade=None, occlude=True, ao=1.0, **kw):
    M = plate(outline, at, **kw); face_out_plate(M, at, outline); return piece(name, M, weight, ink, shade, occlude, ao)
def face_out_plate(M, at, outline):
    c = Vector((sum(p[0] for p in outline) / len(outline), sum(p[1] for p in outline) / len(outline))); p, n = at(c.x, c.y)
    # the face's biggest triangle near the middle tells which way the whole plate is wound
    near = lambda f: sum((M.v[i] for i in f), Vector()) / len(f) - p
    best = max((f for f in M.f if (near(f) - n * near(f).dot(n)).length < 0.022) , key=lambda f: near(f).dot(n), default=M.f[0])
    a, b, d = (M.v[best[k]] for k in (0, 1, 2))
    if (b - a).cross(d - a).dot(n) < 0: M.f = [tuple(reversed(f)) for f in M.f]

# ================= THE CUIRASS: beskar over a padded vest =================
def barrel(u, v):
    z = lambda x, y: 0.007 + interp(((1.56, 0.163), (1.64, 0.166), (1.70, 0.160), (1.75, 0.146), (1.80, 0.122), (1.85, 0.094), (1.90, 0.066)), y) - 0.045 * (abs(x) / 0.2) ** 5
    e = 0.004; p = Vector((u, v, z(u, v))); n = Vector((z(u - e, v) - z(u + e, v), z(u, v - e) - z(u, v + e), 2 * e)).normalized()
    return p, (n + Vector((0, 0, 0.35))).normalized()
def cuirass():
    F, K = face_map(1, 0.3), face_map(-1, 0.3)
    # two square breastplates either side of a narrow sunk spine. They hang straight from the breast to a level lower
    # edge (plate, not muscle), so they lie on a barrel of their own and not on the body
    pec = [(0.021, 1.862, 0.006), (0.060, 1.876, 0.02), (0.146, 1.888, 0.012), (0.182, 1.812, 0.03), (0.200, 1.716, 0.02), (0.190, 1.630, 0.012), (0.152, 1.586, 0.012), (0.021, 1.578, 0.006)]
    for s, x in SIDES:
        add_plate(f'mando__beskar__pec{s}__{T}', pec if x > 0 else mirror(pec), barrel, lift=0.012, thick=0.018, bevel=0.008, crown=0.002, ds=0.016, shade=lambda p: lerp(0.84, 1.05, smooth(1.58, 1.74, p.y)))
        # a pressed border along the top, where the straps run in under it
        top = [(0.070 * x, 1.862), (0.142 * x, 1.874), (0.156 * x, 1.848), (0.074 * x, 1.838)]
        add_plate(f'mando__beskar2__lip{s}__{T}', top, barrel, lift=0.029, thick=0.008, bevel=0.004, crown=0, r=0.005, ink=0.35)
    add_plate(f'mando__beskar2__spine__{T}', [(-0.03, 1.872), (0.03, 1.872), (0.03, 1.588), (-0.03, 1.588)], barrel, lift=0.007, thick=0.010, bevel=0.004, crown=0, ink=0.4, tone=0.85)
    # the iron heart: the long diamond every Mandalorian wears there, in the accent colour
    add_plate(f'mando__accent__heart__{T}', [(0, 1.80), (0.0185, 1.742), (0.0135, 1.68), (0, 1.645), (-0.0135, 1.68), (-0.0185, 1.742)], barrel, lift=0.015, thick=0.014, bevel=0.004, crown=0.003, r=0.003, ds=0.014, ink=0.45)
    # the belly plate tucks up under the breastplates; a raised panel down its middle
    add_plate(f'mando__beskar2__belly__{T}', [(-0.128, 1.592), (0.128, 1.592), (0.142, 1.52), (0.108, 1.385, 0.03), (-0.108, 1.385, 0.03), (-0.142, 1.52)], F, lift=0.016, thick=0.014, bevel=0.007, crown=0.006)
    add_plate(f'mando__beskar__panel__{T}', [(-0.052, 1.555), (0.052, 1.555), (0.040, 1.415), (-0.040, 1.415)], F, lift=0.031, thick=0.009, bevel=0.005, crown=0.002, ink=0.45)
    # the back: a broad yoke plate, and a kidney plate over the belt
    add_plate(f'mando__beskar__back__{T}', [(-0.155, 1.885), (0.155, 1.885), (0.2, 1.79), (0.19, 1.66), (0.12, 1.575), (-0.12, 1.575), (-0.19, 1.66), (-0.2, 1.79)], K, lift=0.022, thick=0.016, bevel=0.008, crown=0.003)
    add_plate(f'mando__beskar2__kidney__{T}', [(-0.115, 1.475), (0.115, 1.475), (0.145, 1.335), (-0.145, 1.335)], K, lift=0.021, thick=0.014, bevel=0.007, crown=0.004)
    add_plate(f'mando__beskar2__lumbar__{T}', [(-0.05, 1.555), (0.05, 1.555), (0.05, 1.49), (-0.05, 1.49)], K, lift=0.020, thick=0.010, bevel=0.005, ink=0.5)
    # leather straps over the shoulders hold front to back
    for s, x in SIDES:
        path = []
        for k in range(9):
            a = lerp(0.35, 2.75, k / 8); o = Vector((0.115 * x, 1.80, 0)); d = Vector((0, math.sin(a), math.cos(a)))
            hit, n = TRUNK.cast(o + d * 0.5, -d); path.append(hit + d * 0.016)
        piece(f'mando__strap__shoulder{s}__{T}', tube(path, 0.006, 8, 1.0, rx=0.021), 'body', ink=0.5)
    belt()

def waist(y, lift, n=48, half=0.045, thick=0.012):
    """a band round the hips: y(a) its height at angle a, half its half-height, a rounded section"""
    M = Mesh(); R = [[] for _ in range(8)]
    for i in range(n):
        a = i / n * math.tau; d = Vector((math.sin(a), 0, math.cos(a))); yy = y(a)
        rr = [(TRUNK.cast(Vector((0, yy + q, 0)) + d * 0.6, -d)[0] * 1.0) for q in (-half, half)]; r = max(Vector((p.x, 0, p.z)).length for p in rr) + lift
        for j, (q, o, s) in enumerate(((-half, 0, 0.6), (-half, thick * 0.7, 0.9), (-half * 0.86, thick, 1.2), (-half * 0.6, thick, 1.0), (half * 0.6, thick, 1.0), (half * 0.86, thick, 1.2), (half, thick * 0.7, 0.9), (half, 0, 0.6))):
            R[j].append(M.vert(d * (r + o) + Vector((0, yy + q, 0)), s))
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    return face_out(M)
def on_belt(a, y, lift): d = Vector((math.sin(a), 0, math.cos(a))); p = TRUNK.cast(Vector((0, y, 0)) + d * 0.6, -d)[0]; return Vector((p.x, y, p.z)) + d * lift

def belt():
    HP = {'hips': 1.0}
    piece(f'mando__strap__belt__{T}', waist(lambda a: 1.232, 0.013, half=0.036), HP, ink=0.7)
    # the gun belt slung low under it, dropping to the holster on his weapon side
    piece(f'mando__strap__sling__{T}', waist(lambda a: 1.158 - 0.048 * math.sin(a), 0.016, half=0.022, thick=0.009), HP, ink=0.55, shade=lambda p: 0.8)
    p = on_belt(0, 1.232, 0.034); piece(f'mando__beskar__buckle__{T}', box(p, (0.088, 0.062, 0.018), 0.008), HP, ink=0.6)
    piece(f'mando__beskar2__buckle2__{T}', box(p + Vector((0, 0, 0.010)), (0.044, 0.034, 0.012), 0.005, 0.8), HP, ink=0.35)
    # what hangs on it: ammo cells across the front on his off side, pouches round the back
    for k in range(4):
        a = -0.42 - k * 0.14; q = on_belt(a, 1.232, 0.034)
        piece(f'mando__beskar2__cell{k}__{T}', loft([[(q.x + x, q.y + y, q.z + z) for x, z in oval(0, 0, r, r, 8, 2)] for y, r in ((-0.036, 0.008), (-0.031, 0.0115), (0.026, 0.0115), (0.034, 0.007))], (0.8, 1, 1, 1.3)), HP, ink=0.4)
    for k, (a, w, h) in enumerate(((0.62, 0.062, 0.075), (2.5, 0.075, 0.08), (-2.5, 0.075, 0.08), (3.14, 0.09, 0.06), (1.9, 0.05, 0.085))):
        q = on_belt(a, 1.215, 0.034)
        piece(f'mando__strap__pouch{k}__{T}', box(q, (w, h, 0.042), 0.010, 1.1, turn=a), HP, ink=0.6)
        d = Vector((math.sin(a), 0, math.cos(a)))
        piece(f'mando__strap__flap{k}__{T}', box(q + d * 0.006 + Vector((0, h * 0.3, 0)), (w * 1.08, h * 0.45, 0.04), 0.008, 0.8, turn=a), HP, ink=0.4)
        piece(f'mando__beskar__stud{k}__{T}', box(q + d * 0.028 + Vector((0, h * 0.14, 0)), (0.012, 0.012, 0.006), 0.003, 1.2, turn=a), HP, ink=0)
    # a short leather apron under the buckle
    add_plate(f'mando__strap__apron__{T}', [(-0.055, 1.19), (0.055, 1.19), (0.043, 1.045, 0.02), (-0.043, 1.045, 0.02)], face_map(1, 0.6), HP, lift=0.010, thick=0.010, bevel=0.005, ink=0.6)

# ================= THE ARMS =================
def pad_map(s, x, rx=0.110, ry=0.092, rz=0.116, dy=-0.006, dx=-0.034):
    c = JOINT[f'arm{s}.sh'] + Vector((dx * x, dy, 0)); R = 0.112
    def f(u, v):   # u round the shoulder (0 straight out), v up over it
        a, e = u / R, v / R; d = Vector((math.cos(a) * math.cos(e) * x, math.sin(e), math.sin(a) * math.cos(e)))
        if e < 0: d = Vector((math.cos(a) * x * (1 - 0.10 * e * e), e * 0.98, math.sin(a) * (1 - 0.10 * e * e)))   # (below the joint it hangs, rather than curling in)
        p = c + Vector((d.x * rx, d.y * ry, d.z * rz)); n = Vector((d.x / rx, max(0, d.y) / ry, d.z / rz)).normalized(); return p, n
    return f
def pauldrons():
    for s, x in SIDES:
        W = {f'arm{s}.up1': 0.62, f'arm{s}.shm': 0.38}
        mat = 'accent' if x > 0 else 'beskar'; at = pad_map(s, x)
        bell = [(-0.118, -0.098, 0.03), (0.118, -0.098, 0.03), (0.150, 0.01, 0.04), (0.128, 0.152, 0.04), (-0.128, 0.152, 0.04), (-0.150, 0.01, 0.04)]
        add_plate(f'mando__{mat}__bell{s}__arms-pauldrons', bell, at, W, lift=0.0, thick=0.017, bevel=0.009, crown=0.002, back=True, ds=0.021)
        # a raised keel down its middle and a border along the lower edge
        if x > 0: add_plate(f'mando__beskar__bellkeel{s}__arms-pauldrons', [(-0.012, -0.052), (0.012, -0.052), (0.017, 0.125), (-0.017, 0.125)], at, W, lift=0.014, thick=0.011, bevel=0.005, crown=0, ink=0.4)
        add_plate(f'mando__beskar2__bellrim{s}__arms-pauldrons', [(-0.107, -0.088), (0.107, -0.088), (0.113, -0.066), (-0.113, -0.066)], at, W, lift=0.014, thick=0.008, bevel=0.003, crown=0, r=0.006, ink=0.35)
        # the heavy pair: a broad cap over the whole shoulder with two lames under it
        big = pad_map(s, x, 0.132, 0.108, 0.136, 0.0)
        cap = [(-0.108, -0.045, 0.02), (0.108, -0.045, 0.02), (0.126, 0.05, 0.03), (0.100, 0.160, 0.03), (-0.100, 0.160, 0.03), (-0.126, 0.05, 0.03)]
        add_plate(f'mando__accent__cap{s}__arms-heavy', cap, big, W, lift=0.0, thick=0.022, bevel=0.010, crown=0.004, back=True, ds=0.022)
        add_plate(f'mando__beskar__capridge{s}__arms-heavy', [(-0.10, -0.040), (0.10, -0.040), (0.105, -0.015), (-0.105, -0.015)], big, W, lift=0.019, thick=0.010, bevel=0.004, crown=0, r=0.008, ink=0.4)
        for k, (lo, hi, g) in enumerate(((-0.100, -0.03, 0.120), (-0.150, -0.084, 0.108))):
            add_plate(f'mando__{"beskar" if k == 0 else "beskar2"}__lame{s}{k}__arms-heavy', [(-0.096, lo, 0.02), (0.096, lo, 0.02), (0.104, hi), (-0.104, hi)], pad_map(s, x, g, 0.1, g - 0.004, -0.006), W, lift=0.0, thick=0.014, bevel=0.007, crown=0.001, back=True)
        # the scout's: a quilted pad and a strap, no plate
        add_plate(f'mando__strap__pad{s}__arms-bare', [(-0.07, -0.05, 0.03), (0.07, -0.05, 0.03), (0.075, 0.085, 0.03), (-0.075, 0.085, 0.03)], pad_map(s, x, 0.112, 0.084, 0.104, -0.012), W, lift=0.0, thick=0.010, bevel=0.007, crown=0.004, back=True, ink=0.6)

def gauntlets():
    for s, x in SIDES:
        L = ARM[s]; n = 26; W = {f'arm{s}.tw2': 0.5, f'arm{s}.tw1': 0.5}
        rad = lambda t, a: max(L.radius(clamp(t, 0.1, 0.9), a) + 0.009, lerp(0.074, 0.060, smooth(0.25, 0.95, t)) * (abs(math.cos(a)) ** 3.2 + abs(math.sin(a)) ** 3.2) ** (-1 / 3.2) * 0.95)
        M = Mesh(); R = []
        for t, o, sh in ((0.255, -0.010, 0.4), (0.25, 0.002, 0.8), (0.262, 0.008, 1.3), (0.30, 0.008, 1.05), (0.335, 0.006, 1.2), (0.345, 0.0, 0.7), (0.45, 0.0, 1), (0.6, 0.0, 1), (0.74, 0.0, 1), (0.82, 0.0, 0.75), (0.83, 0.006, 1.25), (0.90, 0.007, 1.05), (0.955, 0.006, 1.3), (0.97, 0.0, 0.8), (0.965, -0.012, 0.4)):
            R.append(M.ring([L.point(t - 0.05 * math.cos(k / n * math.tau - 2.6) * (1 - smooth(0.25, 0.5, t)), k / n * math.tau, rad(t, k / n * math.tau) + o) for k in range(n)], sh))
        for a, b in zip(R, R[1:]): M.bridge(a, b)
        c = L.point(0.6, 0, 0); face_limb(M, L); piece(f'mando__beskar2__gauntlet{s}__{ARMS}', M, W, ink=0.75)
        at = L.map(1.45, 0.066, rad)
        # the plate on the outside of the arm
        add_plate(f'mando__beskar__gplate{s}__{ARMS}', [(-0.036, 0.112), (0.036, 0.112), (0.032, 0.235), (-0.032, 0.235)], at, W, lift=0.0, thick=0.013, bevel=0.005, crown=0.001, ink=0.5)
        V = 'vambrace-standard+flame+darts' if x < 0 else 'vambrace-standard+whistler+grapple+shield'   # (his own bits stay on the arm a gadget leaves free: prizes_mando.py)
        forge_vambrace(s, x, L, at, rad, W)
        if x < 0:   # his left: the keypad and the launcher's twin tubes
            for i in range(3):
                for j in range(2): piece(f'mando__accent__key{i}{j}__{V}', place(box((0, 0, 0), (0.012, 0.012, 0.008), 0.0025, 1.1), L, 0.50 + i * 0.075, 1.45 + (j - 0.5) * 0.36, 0.015, rad(0.5, 1.45)), W, ink=0, occlude=False)
            for j in (-1, 1):
                piece(f'mando__beskar__tube{j}__{V}', place(loft([[(px + j * 0.013, y, pz + 0.004) for px, pz in oval(0, 0, r, r, 10, 2)] for y, r in ((-0.075, 0.007), (-0.074, 0.0125), (-0.05, 0.0125), (-0.048, 0.0105), (0.04, 0.0105), (0.05, 0.005))], (0.3, 1.2, 1, 0.7, 1, 1.1)), L, 0.62, 0.25, 0.010, rad(0.6, 0.25)), W, ink=0.45)
        else:       # his right: a lit readout and the flame projector's nozzle
            piece(f'mando__beskar__read__{V}', place(box((0, 0, 0), (0.044, 0.052, 0.012), 0.004), L, 0.50, 1.45, 0.014, rad(0.5, 1.45)), W, ink=0.35)
            piece(f'mando__accent__screen__{V}', place(box((0, 0, 0.006), (0.030, 0.036, 0.006), 0.002, 1.35), L, 0.50, 1.45, 0.015, rad(0.5, 1.45)), W, ink=0, occlude=False)
            piece(f'mando__beskar__nozzle__{V}', place(loft([[(px, y, pz + 0.004) for px, pz in oval(0, 0, r, r, 10, 2)] for y, r in ((-0.085, 0.006), (-0.084, 0.0135), (-0.066, 0.0135), (-0.06, 0.009), (0.02, 0.012), (0.05, 0.012), (0.06, 0.006))], (0.3, 1.2, 1, 0.7, 1, 1, 1.1)), L, 0.62, 0.25, 0.010, rad(0.6, 0.25)), W, ink=0.45)
        gloves(s, x)

def face_limb(M, L):
    out = []
    for f in M.f:
        P = [M.v[i] for i in f]; n = sum(((P[i] - P[0]).cross(P[i + 1] - P[0]) for i in range(1, len(P) - 1)), Vector()); m = sum(P, Vector()) / len(P); d = m - L.a; d -= L.ax * d.dot(L.ax)
        out.append(f if n.dot(d) >= 0 else tuple(reversed(f)))
    M.f = out; return M

def gloves(s, x):
    L = ARM[s]
    M = Mesh(); keep = [f for f in BF if all(BR[i] == f'hand{s}' or (BR[i] == f'fore{s}' and L.coords(BP[i])[0] > 0.86) for i in f)]
    ids = {}; N = {}
    for f in keep:
        n = (BP[f[1]] - BP[f[0]]).cross(BP[f[2]] - BP[f[0]])
        for i in f: N[i] = N.get(i, Vector()) + n
    half = relaxed(BP, BF, 2, 0.4)
    for i in N:
        t = L.coords(BP[i])[0]; tip = max((w for n, w in BW[i].items() if n.startswith(f'arm{s}.f')), default=0)
        ids[i] = M.vert(half[i] + N[i].normalized() * lerp(0.0065, 0.0035, tip), lerp(0.92, 1.45, smooth(0.4, 0.9, tip)))   # (the worn, paler fingers)
    M.f = [tuple(ids[i] for i in f) for f in keep]
    piece(f'mando__strap__glove{s}__{ARMS}', M, 'body', ink=0.6, keep=0.75); PIECES[-1]['W'] = [BW[i] for i in N]   # (the hand's own weights: at rest it hangs against the thigh)
    # the plate on the back of the hand
    hand = Surface({f'hand{s}', f'fore{s}'}); w = JOINT[f'arm{s}.wr']
    def back(u, v):
        p, n = hand.cast(Vector((w.x + 0.3 * x, v, u)), Vector((-x, 0, 0))); return p, (n + Vector((x, 0, 0)) * 1.5).normalized()
    y = w.y; add_plate(f'mando__beskar__knuckle{s}__{ARMS}', [(-0.026, y - 0.032), (0.026, y - 0.032), (0.034, y - 0.058), (0.028, y - 0.088), (-0.028, y - 0.088), (-0.034, y - 0.058)], back, {f'arm{s}.wr': 1.0}, lift=0.006, thick=0.009, bevel=0.004, crown=0.003, ds=0.016, r=0.005, ink=0.45)

# ================= THE LEGS =================
def greave_rad(L):
    def rad(t, a):
        c = math.cos(a); base = lerp(0.080, 0.060, smooth(0.1, 0.85, t)) + 0.010 * bump(t, 0.32, 0.2) * (1 - c) * 0.5
        return max(L.radius(clamp(t, 0.12, 0.8), a) + 0.010, base) + 0.007 * bump((a + math.pi) % math.tau - math.pi, 0, 0.22)   # (a keel down the shin)
    return rad
def legs():
    for s, x in SIDES:
        Q, L = THIGH[s], SHIN[s]
        W = {f'leg{s}.hip': 1.0}
        at = Q.map(0.32, 0.092)
        cu = [(-0.072, 0.085, 0.02), (0.078, 0.070, 0.02), (0.088, 0.185, 0.03), (0.062, 0.318, 0.03), (0.0, 0.338, 0.03), (-0.058, 0.318, 0.03), (-0.080, 0.19, 0.03)]
        add_plate(f'mando__beskar2__cuisse{s}__{LG}', cu, at, W, lift=0.010, thick=0.016, bevel=0.008, crown=0.004)
        add_plate(f'mando__beskar__cuisseridge{s}__{LG}', [(-0.017, 0.105), (0.019, 0.102), (0.012, 0.300), (-0.010, 0.300)], at, W, lift=0.026, thick=0.009, bevel=0.005, crown=0, ink=0.45)
        # leather straps hold it round the back of the thigh
        for k, t in enumerate((0.30, 0.56)):
            piece(f'mando__strap__tie{s}{k}__{LG}', hoop(Q, t, 0.009, 0.012), W, ink=0.45)
        # the knee: a cop riding half the bend, and the greave closed right round the shin, its top rising in front
        kn = L.map(0.0, 0.072)
        add_plate(f'mando__beskar__cop{s}__{LG}', [(-0.052, -0.062, 0.02), (0.052, -0.062, 0.02), (0.062, 0.0, 0.02), (0.036, 0.062, 0.02), (-0.036, 0.062, 0.02), (-0.062, 0.0, 0.02)], kn, {f'leg{s}.knm': 1.0}, lift=0.020, thick=0.016, bevel=0.008, crown=0.010, back=True)
        n = 26; G = Mesh(); R = []
        rad = greave_rad(L)
        for t, o, sh in ((0.155, -0.012, 0.4), (0.15, 0.0, 0.8), (0.165, 0.007, 1.3), (0.20, 0.007, 1.05), (0.225, 0.006, 1.2), (0.235, 0.0, 0.7), (0.34, 0, 1), (0.46, 0, 1), (0.58, 0, 1), (0.70, 0, 0.98), (0.80, 0.001, 0.75), (0.81, 0.007, 1.25), (0.87, 0.008, 1.05), (0.90, 0.007, 1.25), (0.91, 0.0, 0.7), (0.905, -0.014, 0.4)):
            rise = lambda a: 0.055 * math.cos(a) * (1 - smooth(0.15, 0.4, t)) + 0.02 * math.cos(a) * smooth(0.75, 0.9, t)
            R.append(G.ring([L.point(t - rise(k / n * math.tau), k / n * math.tau, rad(t, k / n * math.tau) + o) for k in range(n)], sh))
        for a, b in zip(R, R[1:]): G.bridge(a, b)
        face_limb(G, L); piece(f'mando__beskar2__greave{s}__{LG}', G, {f'leg{s}.knee': 1.0}, ink=0.8)
        boot(s, x)
    # his weapon side carries a row of charges strapped round the shin; the holster hangs from the sling
    L = SHIN['R']
    piece(f'mando__strap__bando__{LG}', hoop(L, 0.42, 0.022, 0.017, 0.020), {'legR.knee': 1.0}, ink=0.45)
    for k in range(5):
        a = -0.75 + k * 0.42
        piece(f'mando__beskar__charge{k}__{LG}', place(loft([[(px, y, pz) for px, pz in oval(0, 0, r, r, 8, 2)] for y, r in ((-0.034, 0.007), (-0.03, 0.0105), (0.024, 0.0105), (0.03, 0.006))], (0.8, 1, 1, 1.3)), L, 0.42, a, 0.026), {'legR.knee': 1.0}, ink=0.4)
    Q = THIGH['R']; W = {'legR.hip': 1.0}
    piece(f'mando__strap__holster__{LG}', place(box((0, 0, 0), (0.088, 0.17, 0.044), 0.014, 1.0, taper=0.7), Q, 0.36, 1.62, 0.030), W, ink=0.7)
    piece(f'mando__strap__holsterlip__{LG}', place(box((0, 0.068, 0.002), (0.094, 0.034, 0.050), 0.009, 0.78), Q, 0.36, 1.62, 0.030), W, ink=0.45)
    piece(f'mando__strap__drop__{LG}', place(box((0, 0.13, -0.014), (0.036, 0.15, 0.012), 0.004, 0.9), Q, 0.36, 1.62, 0.030), {'legR.hip': 0.6, 'hips': 0.4}, ink=0.45)

def hoop(L, t, half, lift, thick=0.007, n=26):
    M = Mesh(); R = [[] for _ in range(6)]
    for k in range(n):
        a = k / n * math.tau; r = max(L.radius(t + q, a) for q in (-half / L.L, 0, half / L.L)) + lift
        for j, (q, o, s) in enumerate(((-half, -0.006, 0.5), (-half, thick * 0.7, 0.9), (-half * 0.7, thick, 1.12), (half * 0.7, thick, 1.12), (half, thick * 0.7, 0.9), (half, -0.006, 0.5))): R[j].append(M.vert(L.point(t + q / L.L, a, r + o), s))
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    return face_limb(M, L)

def boot(s, x):
    A = JOINT[f'leg{s}.ank']; n = 26
    def sole(front, back, w, y, waistk=0.0):
        """the foot from above at one height: a rounded toe, narrower at the instep, a round heel"""
        out = []
        for k in range(n):
            a = k / n * math.tau; c, sn = math.cos(a), math.sin(a); z = (front if c > 0 else back) * math.copysign(abs(c) ** 0.86, c)
            u = clamp((z + back) / (front + back)); ww = w * (1 - 0.13 * bump(u, 0.42, 0.17)) * (1 + 0.10 * bump(u, 0.74, 0.18))
            out.append((A.x + math.copysign(abs(sn) ** 0.86, sn) * ww + x * 0.016 * u, y, z))
        return out
    W = {f'leg{s}.ank': 1.0}
    piece(f'mando__suit__sole{s}__{LG}', loft([sole(0.274, 0.098, 0.056, 0.012), sole(0.282, 0.104, 0.060, 0.018), sole(0.282, 0.104, 0.060, 0.034), sole(0.276, 0.100, 0.057, 0.040)], (0.6, 0.75, 0.8, 0.9)), W, ink=0.8)
    up = [(0.270, 0.096, 0.055, 0.038, 0.75), (0.270, 0.097, 0.056, 0.055, 1.0), (0.258, 0.096, 0.056, 0.074, 1.05), (0.232, 0.095, 0.0555, 0.090, 1.05), (0.196, 0.094, 0.055, 0.105, 1.0), (0.158, 0.092, 0.054, 0.122, 1.0), (0.126, 0.090, 0.054, 0.142, 0.95), (0.104, 0.088, 0.054, 0.165, 1.0), (0.094, 0.086, 0.054, 0.19, 0.85), (0.090, 0.084, 0.054, 0.225, 0.8)]
    piece(f'mando__strap__boot{s}__{LG}', loft([sole(f, b, w, y) for f, b, w, y, _ in up], [q[4] for q in up]), lambda p: {f'leg{s}.ank': 1 - smooth(0.14, 0.22, p.y), f'leg{s}.knee': smooth(0.14, 0.22, p.y)}, ink=0.8)
    # a stitched toe cap and a strap over the instep
    piece(f'mando__strap__toe{s}__{LG}', toe(sole, up), W, ink=0.4, shade=lambda p: 0.82)
    path = []
    for k in range(13):
        a = lerp(-1.75, 1.75, k / 12); path.append(Vector((A.x + math.sin(a) * 0.064 + x * 0.008, lerp(0.062, 0.140, math.cos(a * 0.9) ** 2 if abs(a) < 1.74 else 0), 0.078 + 0.055 * math.cos(a))))
    piece(f'mando__suit__instep{s}__{LG}', tube(path, 0.0055, 8, 1.1, rx=0.015), W, ink=0.4)
def toe(sole, up):
    rows = [sole(f + 0.005, b, w + 0.004, y + (0.004 if i else 0)) for i, (f, b, w, y, _) in enumerate(up[:5])]; M = Mesh(); R = []
    for r in rows:
        front = [p for p in r if p[2] > 0.165]; front.sort(key=lambda p: p[0])
        if len(front) < 3: break
        m = 11; seq = []
        for k in range(m):
            f = k / (m - 1) * (len(front) - 1); i = min(int(f), len(front) - 2); seq.append(Vector(front[i]).lerp(Vector(front[i + 1]), f - i))
        R.append(M.ring(seq, 1.0))
    for a, b in zip(R, R[1:]): M.bridge(a, b, closed=False)
    return face_out(M, (sum(p.x for p in M.v) / len(M.v), 0.05, 0.16))

# ================= CLOTH: the flight suit, the neck seal, the cowl =================
def flightsuit():
    """the suit under it all, in one skin: the hero body with its muscle smoothed off, padded, and folded where cloth
       folds (inside the elbow, the armpit, over the greave, the groin, the waist). The padded vest is the same skin
       standing a little proud, quilted, over the trunk."""
    keep = [f for f in BF if all(not BR[i].startswith(('hand', 'foot', 'head')) for i in f) and all(BP[i].y < 1.97 for i in f)]
    keep = [f for f in keep if not all((BR[i][:4] == 'fore' and ARM[BR[i][4]].coords(BP[i])[0] > 0.42) or (BR[i][:4] == 'shin' and SHIN[BR[i][4]].coords(BP[i])[0] > 0.34) for i in f)]
    base = relaxed(BP, BF, 5, 0.45); mid, V, F, W = {}, [], [], []
    ix = {}
    def v0(i):
        if i not in ix: ix[i] = len(V); V.append(base[i].copy()); W.append(BW[i])
        return ix[i]
    def m(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid:
            mid[k] = len(V); V.append((base[a] + base[b]) / 2); acc = {}
            for w in (BW[a], BW[b]):
                for n, q in w.items(): acc[n] = acc.get(n, 0) + q / 2
            W.append(top4(acc))
        return mid[k]
    for a, b, c in keep:
        A, B_, C, x, y, z = v0(a), v0(b), v0(c), m(a, b), m(b, c), m(c, a); F += [(A, x, z), (x, B_, y), (z, y, C), (x, y, z)]
    V = relaxed(V, F, 2, 0.4); N = [Vector() for _ in V]
    for f in F:
        n = (V[f[1]] - V[f[0]]).cross(V[f[2]] - V[f[0]])
        for i in f: N[i] += n
    M = Mesh()
    for i, p in enumerate(V):
        n = N[i].normalized() if N[i].length > 0 else Vector((0, 1, 0)); acc = {}
        for k, q in W[i].items(): r = region(k); acc[r] = acc.get(r, 0) + q
        arm = sum(q for k, q in acc.items() if k[:5] == 'upper' or k[:4] == 'fore'); leg = sum(q for k, q in acc.items() if k[:5] == 'thigh' or k[:4] == 'shin')
        sd = 'R' if p.x > 0 else 'L'; h, amp = 0.0, 0.0; w1 = wob(p, 9, 0.9)
        if arm > 0.05:
            t, a, _ = UPPER[sd].coords(p); inner = 0.5 + 0.5 * math.cos(a - 0.5)
            e = bump(t, 1.0, 0.24) * lerp(0.45, 1, inner) + 0.7 * bump(t, 0.28, 0.17) * (0.5 - 0.5 * math.cos(a)) + 0.55 * bump(t, 1.28, 0.13)
            h += arm * e * fold(t * 23 + 1.5 * math.sin(a + 0.6) + w1 * 2.2); amp = max(amp, arm * e)
        if leg > 0.05:
            t, a, _ = THIGH[sd].coords(p); back = 0.5 - 0.5 * math.cos(a)
            e = bump(t, 0.96, 0.17) * lerp(0.75, 1.15, back) + 0.8 * bump(t, 0.02, 0.14) + 0.35 * bump(t, 0.5, 0.2) * back
            h += leg * e * fold(t * 25 + 1.7 * math.sin(a * 1.0 + (0.8 if p.x > 0 else -0.8)) + w1 * 2.4); amp = max(amp, leg * e)
        trunk = clamp(1 - arm * 1.6 - leg)
        vest = trunk * smooth(1.315, 1.328, p.y) * (1 - smooth(1.905, 1.93, p.y))
        waistf = trunk * bump(p.y, 1.295, 0.035)
        h += waistf * 0.8 * fold(p.y * 190 + 0.6 * math.sin(4 * p.x / 0.2)); amp = max(amp, waistf * 0.8)
        # quilting: stitched channels down the vest
        q = abs(((p.x / 0.034) + 0.5) % 1 - 0.5) * 2; quilt = vest * (1 - q ** 6)
        off = 0.0065 + 0.0115 * (h - 0.35 * amp) + 0.011 * vest + 0.004 * quilt * vest + 0.006 * leg * bump(p.y, 0.62, 0.1)
        s = lerp(1.0, lerp(0.58, 1.18, clamp(h / max(amp, 0.05))), clamp(amp * 1.4)) * lerp(1.0, 0.82 + 0.5 * (1 - q ** 5), vest)
        # (tucked in under the greave and the gauntlet)
        if leg > 0.3 and p.y < 0.6: t, a, _ = SHIN[sd].coords(p); off = lerp(off, -0.004, smooth(0.13, 0.19, t - 0.055 * (1 - math.cos(a)) * 0.5))
        if arm > 0.3: off = lerp(off, -0.003, smooth(0.27, 0.32, ARM[sd].coords(p)[0]))
        M.vert(p + n * off, s)
    M.f = F; P = piece('mando__suit__body__', M, 'body', ink=0.9, keep=0.55); PIECES[-1]['W'] = W
    return PIECES[-1]

def neck():
    rows = []; tones = []
    for k in range(15):
        y = lerp(1.90, 2.075, k / 14); r = 0.083 + 0.006 * fold(k * math.pi / 3.5) + 0.022 * (1 - smooth(1.90, 1.95, y)); tones.append(0.62 + 0.5 * fold(k * math.pi / 3.5))
        rows.append([(px, y, pz) for px, pz in oval(0, 0.002, r, r * 1.05, 22, 2.0)])
    piece('mando__suit__neck__', loft(rows, tones, cap0=False), lambda p: {'chest': 1 - smooth(1.93, 2.04, p.y), 'head': smooth(1.93, 2.04, p.y)}, ink=0.5)

def cowl():
    """the cape's own cloth wound round the neck, its end crossing the front to the off shoulder"""
    n, m = 56, 14; M = Mesh()
    # three turns of it, each a soft flat roll at its own tilt: (radius, height, thickness, depth, tilt, which way it dips)
    for big, cy, rr, rh, tilt, way, k in ((0.128, 1.912, 0.034, 0.038, 0.030, 0.35, 0), (0.114, 1.936, 0.031, 0.036, 0.017, -0.75, 1), (0.100, 1.962, 0.026, 0.028, 0.010, 2.2, 2)):
        R = []
        for i in range(n):
            a = i / n * math.tau; d = Vector((math.sin(a), 0, math.cos(a))); ring = []; dip = math.cos(a - way)
            fat = 1 + 0.22 * math.sin(2 * a + k * 2.1)
            for j in range(m):
                b = j / m * math.tau; f = fold(1.5 * b + a + k * 1.3 + 0.35 * math.sin(2 * a + k)); g = 0.90 + 0.15 * f
                ring.append(M.vert(d * (big * (1 + 0.05 * abs(math.sin(a))) + math.cos(b) * rr * g * fat) + Vector((0, cy - tilt * dip + math.sin(b) * rh * g * fat, 0.004)),
                                   lerp(0.66, 1.16, f) * lerp(0.62, 1.05, smooth(-0.9, 0.5, math.sin(b) * 0.6 + math.cos(b)))))
            R.append(ring)
        for i in range(n): M.bridge(R[i], R[(i + 1) % n])
    M.outward()
    piece('mando__cloth__cowl__cape-half+full', M, {'chest': 0.9, 'head': 0.1}, ink=0.7, keep=0.5)

# ================= THE FORGE: what the Armorer adds (data/beskar-forge.js) =================
TR2 = Surface({'hips', 'torso', 'chest'})
def trunk_w(p):
    w = {n: x for n, x in weights_at(p).items() if n in ('hips', 'torso', 'chest')}
    return w or {'chest': smooth(1.45, 1.6, p.y), 'torso': 1 - smooth(1.45, 1.6, p.y)}
def sling(hi, lo, lift, n=64):
    """a loop slung over one shoulder and under the other arm, pulled tight over everything worn there: returns
       path(a) -> (point, out, along). hi, lo: where it crosses over the shoulder and round the far hip"""
    hi, lo = Vector(hi), Vector(lo); c = (hi + lo) / 2; e1 = (hi - lo).normalized(); e2 = Vector((0, 0, 1)); V, F = [], []
    for q in PIECES:
        if q['name'].split('__')[3] == T: k = len(V); V += q['M'].v; F += [tuple(i + k for i in f) for f in q['M'].f]
    bvh = BVHTree.FromPolygons(V, F); R = []
    for i in range(n):
        a = i / n * math.tau; d = e1 * math.cos(a) + e2 * math.sin(a); best = 0.0
        for off in (-0.03, 0.0, 0.03):
            o = c + d * 0.7 + e1.cross(e2) * off; h = bvh.ray_cast(o, -d, 0.7)[0]
            if h is not None: best = max(best, (h - c).dot(d))
            h, _, _, _ = TR2.bvh.ray_cast(o, -d, 0.7)
            if h is not None: best = max(best, (h - c).dot(d) + 0.024)
        R.append(best)
    P = [c + (e1 * math.cos(i / n * math.tau) + e2 * math.sin(i / n * math.tau)) * r for i, r in enumerate(R)]
    # pulled tight: any point that lies inside the line between its neighbours is drawn out to it
    for _ in range(60):
        for i in range(n):
            m = (P[i - 1] + P[(i + 1) % n]) / 2; d = (P[i] - c).normalized()
            if (m - c).dot(d) > (P[i] - c).dot(d): P[i] = c + d * (m - c).dot(d)
    def path(a):
        f = (a / math.tau % 1) * n; i = int(f) % n; t = f - int(f); p = P[i].lerp(P[(i + 1) % n], t); al = (P[(i + 1) % n].lerp(P[(i + 2) % n], t) - P[i - 1].lerp(P[i], t)).normalized()
        out = al.cross(e1.cross(e2)).normalized(); out = out if out.dot(p - c) > 0 else -out; return p + out * lift, out, al
    return path, e1.cross(e2).normalized()
def band(path, wide, half, thick, n=64, folds=0.0):
    M = Mesh(); m = 9 if folds else 5; R = []
    for i in range(n):
        p, o, al = path(i / n * math.tau); ring = []
        for j in range(m):
            q = j / (m - 1) * 2 - 1; f = fold(q * 4.2 + 0.7 * math.sin(i / n * math.tau * 2)) if folds else 1 - abs(q) ** 6
            ring.append(M.vert(p + wide * q * half + o * (thick * (1 - 0.5 * q * q if folds else 1) + folds * f), lerp(0.66, 1.14, f) if folds else (1.2 if abs(q) == 0.5 else 0.9)))
        ring += [M.vert(p + wide * q * half - o * 0.006, 0.5) for q in (1, -1)]; R.append(ring)
    for a, b in zip(R, R[1:] + R[:1]): M.bridge(a, b)
    return M.outward()
def seat(M, p, o, al):
    """a block modelled at the origin (y along the strap, z out of it) set on the strap"""
    x = al.cross(o); return M.moved(lambda q: p + x * q.x + al * q.y + o * q.z)
def chest_kits():
    path, w = sling((-0.115, 1.905, 0), (0.165, 1.330, 0), 0.004)
    piece('mando__strap__bandolier__chest-bandolier', band(path, w, 0.026, 0.009), trunk_w, ink=0.6)
    for i in range(18):   # power cells, all the way round: he is mostly seen from behind
        a = i / 18 * math.tau; p, o, al = path(a)
        if abs(math.cos(a)) > 0.93: continue
        c = loft([[(px, y, pz + 0.014) for px, pz in oval(0, 0, rr, rr, 8, 2)] for y, rr in ((-0.026, 0.007), (-0.022, 0.0125), (0.016, 0.0125), (0.024, 0.008))], (0.8, 1, 1, 1.35))
        # (across the strap, as cartridges sit)
        c.moved(lambda q: Vector((q.y, q.x, q.z))); W = trunk_w(p)
        piece(f'mando__beskar2__shell{i}__chest-bandolier', seat(c, p, o, al).outward(), W, ink=0.45)
    path, w = sling((0.120, 1.905, 0), (-0.170, 1.290, 0), 0.004)
    piece('mando__cloth__sash__chest-sash', band(path, w, 0.052, 0.008, folds=0.010), trunk_w, ink=0.7)
    p, o, al = path(math.pi * 0.86)
    piece('mando__strap__knot__chest-sash', seat(box((0, 0, 0.018), (0.112, 0.034, 0.026), 0.009, 1.1), p, o, al), {'hips': 0.5, 'torso': 0.5}, ink=0.5)
    # the gorget: three lames stepped up the throat, standing round the cowl
    for k, (y0, y1, w0, d0, w1, d1, mt) in enumerate(((1.868, 1.915, 0.196, 0.182, 0.176, 0.170, 'beskar'), (1.905, 1.942, 0.178, 0.170, 0.162, 0.160, 'beskar2'), (1.934, 1.962, 0.164, 0.160, 0.156, 0.156, 'beskar'))):
        dip = lambda px, pz, y: y - 0.030 * max(0, pz / 0.18) + 0.020 * (px / 0.19) ** 2
        G = Mesh(); R = []
        for y, w, d, sh in ((y0, w0 - 0.012, d0 - 0.012, 0.4), (y0, w0, d0, 0.9), (y0 + 0.007, w0 + 0.003, d0 + 0.003, 1.3), (y1 - 0.006, w1 + 0.002, d1 + 0.002, 1.0), (y1, w1 - 0.002, d1 - 0.002, 1.3), (y1 - 0.004, w1 - 0.016, d1 - 0.016, 0.5)):
            R.append(G.ring([(px, dip(px, pz, y), pz + 0.004) for px, pz in oval(0, 0, w - 0.012 * k, d + 0.012 - 0.008 * k, 40, 2.2, d - 0.010 * k)], sh))
        for a, b in zip(R, R[1:]): G.bridge(a, b)
        piece(f'mando__{mt}__gorget{k}__chest-gorget', face_out(G, (0, 1.9, 0)), {'chest': 1.0}, ink=0.6)
    # the war mantle: a broad collar of plate over both shoulders, banded in the accent colour, lower before and behind
    low = lambda px, pz: 0.062 * (abs(px) / 0.30) ** 2
    def ring(M, y, w, d, sh, rise=1.0): return M.ring([(px, y + low(px, pz) * rise, pz * (1.0 if pz > 0 else 0.93)) for px, pz in oval(0, 0, w, d, 48, 2.5)], sh)
    for nm, mt, rows, ink in (('mantle', 'beskar2', ((1.796, 0.292, 0.192, 0.4, 1), (1.796, 0.304, 0.204, 0.85, 1), (1.804, 0.307, 0.207, 1.3, 1), (1.835, 0.298, 0.202, 1.0, 1), (1.872, 0.262, 0.186, 1.0, 0.7), (1.905, 0.214, 0.170, 1.0, 0.3), (1.925, 0.176, 0.160, 1.25, 0), (1.918, 0.160, 0.146, 0.5, 0)), 0.8),
                              ('mantleband', 'accent', ((1.812, 0.302, 0.202, 0.5, 1), (1.812, 0.311, 0.211, 1.0, 1), (1.816, 0.3125, 0.2125, 1.25, 1), (1.832, 0.309, 0.2095, 1.0, 1), (1.836, 0.306, 0.207, 1.2, 1), (1.836, 0.296, 0.198, 0.5, 1)), 0.4),
                              ('mantlecollar', 'beskar', ((1.916, 0.178, 0.162, 0.5, 0), (1.916, 0.186, 0.168, 1.0, 0), (1.922, 0.188, 0.170, 1.3, 0), (1.950, 0.172, 0.164, 1.0, 0), (1.955, 0.166, 0.160, 1.3, 0), (1.950, 0.154, 0.150, 0.5, 0)), 0.5)):
        M = Mesh(); R = [ring(M, *q) for q in rows]
        for a, b in zip(R, R[1:]): M.bridge(a, b)
        piece(f'mando__{mt}__{nm}__chest-mantle', face_out(M, (0, 1.80, 0)), {'chest': 1.0}, ink=ink)

def forge_vambrace(s, x, L, at, rad, W):
    """what goes on over the gauntlet: overlapping plate on both arms, whistling birds on his left, the flame projector
       on his right"""
    for k in range(3):   # the plates lap like shingles, the top one outermost
        v = 0.185 - k * 0.052
        add_plate(f'mando__{"beskar" if k != 1 else "beskar2"}__lap{s}{k}__vambrace-plated', [(-0.058, v), (0.058, v), (0.062, v + 0.066, 0.02), (0, v + 0.080), (-0.062, v + 0.066, 0.02)], at, W, lift=0.012 + k * 0.007, thick=0.013, bevel=0.005, crown=0.002, skirt=0.02, ink=0.6)
    if x < 0:
        V = 'vambrace-whistler'; r0 = rad(0.55, 1.45)
        piece(f'mando__beskar2__rack__{V}', place(box((0, 0, 0.012), (0.062, 0.135, 0.040), 0.007), L, 0.56, 1.45, 0.012, r0), W, ink=0.65)
        piece(f'mando__accent__rackband__{V}', place(box((0, 0.040, 0.012), (0.066, 0.018, 0.044), 0.004), L, 0.56, 1.45, 0.012, r0), W, ink=0.35)
        for i in range(4):   # the birds in their tubes: noses out of the rack toward the wrist
            for j in range(2):
                bird = loft([[(px + (i - 1.5) * 0.0145, y - 0.066, pz + 0.004 + j * 0.0155) for px, pz in oval(0, 0, r, r, 8, 2)] for y, r in ((-0.022, 0.0008), (-0.010, 0.0045), (0.004, 0.0052))], (1.35, 1.1, 0.8))
                piece(f'mando__accent__bird{i}{j}__{V}', place(bird, L, 0.56, 1.45, 0.012, r0), W, ink=0.2)
    else:
        V = 'vambrace-flame'; a = 1.45; r0 = rad(0.5, a)
        tank = loft([[(px, y, pz + 0.014) for px, pz in oval(0, 0, r, r, 12, 2)] for y, r in ((-0.060, 0.010), (-0.054, 0.020), (0.046, 0.021), (0.056, 0.012), (0.062, 0.006))], (0.8, 1.1, 1, 1.2, 1))
        piece(f'mando__beskar2__tank__{V}', place(tank, L, 0.45, a, 0.012, r0), W, ink=0.6)
        for k, y in enumerate((-0.032, 0.026)): piece(f'mando__strap__tankband{k}__{V}', place(box((0, y, 0.012), (0.052, 0.014, 0.050), 0.005), L, 0.45, a, 0.012, r0), W, ink=0.35)
        noz = loft([[(px, y, pz + 0.014) for px, pz in oval(0, 0, r, r, 12, 2)] for y, r in ((-0.112, 0.008), (-0.113, 0.016), (-0.092, 0.0165), (-0.086, 0.009), (-0.058, 0.009))], (0.25, 1.2, 1, 0.7, 0.9))
        piece(f'mando__accent__muzzle__{V}', place(noz, L, 0.45, a, 0.012, r0), W, ink=0.5)

def helmet_mods():
    HD = {'head': 1.0}
    for s, x in SIDES:
        # swept fins off the back of the dome: thin blades that lean out
        o = Vector((0.092 * x, 2.335, -0.040)); u = Vector((0.16 * x, 0.42, -0.90)).normalized(); v = Vector((0.30 * x, 0.90, 0.30)); v = (v - u * v.dot(u)).normalized(); n = u.cross(v).normalized() * x
        add_plate(f'mando__beskar2__fin{s}__helmod-fins', [(-0.055, -0.03), (0.055, -0.035), (0.205, 0.060, 0.004), (0.165, 0.080, 0.006), (0.02, 0.055, 0.02)], lambda a, b, o=o, u=u, v=v, n=n: (o + u * a + v * b, n), HD, lift=-0.007, thick=0.014, bevel=0.005, crown=0.001, back=True, skirt=0.0, ink=0.6)
        # horns: out from the temples, then up and back to a point, ringed at the root
        path, rr = [], []
        for k in range(13):
            t = k / 12; path.append((x * (0.122 + 0.085 * math.sin(t * 1.9)), 2.300 + 0.185 * t ** 1.35, 0.018 - 0.085 * t ** 1.6)); rr.append(lerp(0.027, 0.003, t ** 1.15) + (0.004 if k in (2, 4) else 0))
        H_ = tube(path, rr, 12); H_.s = [lerp(0.8, 1.2, i // 12 / 12) * (0.72 if i // 12 in (3, 5) else 1) for i in range(len(H_.v))]
        piece(f'mando__beskar2__horn{s}__helmod-horns', H_, HD, ink=0.7)
        piece(f'mando__beskar__root{s}__helmod-horns', tube([(x * 0.112, 2.292, 0.022), (x * 0.136, 2.306, 0.017)], [0.036, 0.033], 14, 1.05), HD, ink=0.5)
    # the plume: a brush of cloth from brow to nape, combed in tufts
    K = Mesh(); R = []
    for k in range(49):
        u = k / 48; v = lerp(0.30, 1.78, u); a = min(v, 2 - v); y = 2.2655 + (YT - 2.2655) * math.sin(clamp(a) * math.pi / 2)
        r = helmet_r(0.0 if v <= 1 else math.pi, y); z = (r if v <= 1 else -r) - 0.002; n = Vector((0, y - 2.24, z)).normalized(); p = Vector((0, y, z)); f = fold(k * math.pi / 5 + 0.4)
        h = 0.020 + 0.088 * smooth(0, 0.35, u) * (1 - 0.55 * smooth(0.65, 1.0, u)) + 0.012 * f; w = 0.020 + 0.006 * f; lean = Vector((0, 0, -1)) * 0.035 * smooth(0, 0.5, u)
        R.append(K.ring([p + Vector((q * w, 0, 0)) + n * t + lean * (t / 0.1) for q, t in ((-0.7, -0.006), (-1.0, h * 0.35), (-1.05, h * 0.75), (-0.5, h), (0.5, h), (1.05, h * 0.75), (1.0, h * 0.35), (0.7, -0.006))]))
        for i, q in zip(R[-1], (0.5, 0.75, 1.0, 1.25, 1.25, 1.0, 0.75, 0.5)): K.s[i] = q * lerp(0.7, 1.12, f)
    for a, b in zip(R, R[1:]): K.bridge(a, b, closed=False)
    K.cap(R[0], True); K.cap(R[-1]); piece('mando__cloth__plume__helmod-plume', K.outward(), HD, ink=0.7)
    # the crown: a band round the dome with blades standing off it, tallest at the brow, all the way round
    C = Mesh(); R = []
    for y, o, sh in ((2.292, -0.004, 0.5), (2.292, 0.008, 0.9), (2.296, 0.011, 1.3), (2.312, 0.011, 1.0), (2.316, 0.008, 1.3), (2.318, -0.006, 0.6)):
        R.append(C.ring([shell(((i / 40 * 2 + 1) % 2 - 1) * math.pi, y)[0] + shell(((i / 40 * 2 + 1) % 2 - 1) * math.pi, y)[1] * o for i in range(40)], sh))
    for a, b in zip(R, R[1:]): C.bridge(a, b)
    piece('mando__beskar__circlet__helmod-crown', face_out(C), HD, ink=0.5)
    for i in range(13):
        a = (i - 6) / 13 * math.tau; h = lerp(0.052, 0.105, (0.5 + 0.5 * math.cos(a)) ** 1.5) * (1 if i % 2 == 0 else 0.72); p, n = shell(clamp(a, -math.pi, math.pi), 2.304); f = Vector((n.x, 0, n.z)).normalized(); side = Vector((f.z, 0, -f.x)); up = Vector((0, 1, 0)) + f * 0.10
        add_plate(f'mando__beskar2__blade{i}__helmod-crown', [(-0.016, -0.008, 0.003), (0.016, -0.008, 0.003), (0.012, h * 0.55, 0.006), (0, h, 0.002), (-0.012, h * 0.55, 0.006)], lambda a_, b_, p=p, f=f, side=side, up=up: (p + f * 0.010 + side * a_ + up * b_, f), HD, lift=-0.004, thick=0.009, bevel=0.003, crown=0.001, r=0.003, ds=0.016, back=True, skirt=0.0, ink=0.45)

# ---------- paint: the clan's signet and the markings, in the accent colour ----------
def decal(name, outline, at, W, off, ds=0.018, r=0.003, tone=1.05):
    M = sheet(outline, at, off + 0.0022, ds, r, tone); c = [sum(q[k] for q in outline) / len(outline) for k in (0, 1)]; n = Vector()
    for f in M.f: n += (M.v[f[1]] - M.v[f[0]]).cross(M.v[f[2]] - M.v[f[0]])
    if n.dot(at(*c)[1]) < 0: M.f = [tuple(reversed(f)) for f in M.f]
    piece(name, M, W, ink=0, occlude=False, ao=0.5)
def _star(n, r1, r0): return [(math.cos(math.pi / 2 + i * math.pi / n) * (r0 if i % 2 else r1), math.sin(math.pi / 2 + i * math.pi / n) * (r0 if i % 2 else r1)) for i in range(2 * n)]
def _arc(a, r): return (math.cos(a) * r, math.sin(a) * r)
SHAPES = dict(BROKEN_WARD=[_arc(0.9 + i / 12 * 4.6, 0.06) for i in range(13)] + [_arc(5.5 - i / 12 * 4.6, 0.036) for i in range(13)], STAR5=_star(5, 0.066, 0.026), SUN8=_star(8, 0.068, 0.036),
    MUDHORN=[(0, 0.078), (0.013, 0.032), (0.03, 0.034), (0.062, 0.058), (0.054, 0.016), (0.036, -0.004), (0.03, -0.036), (0.014, -0.06), (0, -0.052), (-0.014, -0.06), (-0.03, -0.036), (-0.036, -0.004), (-0.054, 0.016), (-0.062, 0.058), (-0.03, 0.034), (-0.013, 0.032)],
    MYTHOSAUR=[(0,0.045),(0.03,0.04),(0.05,0.06),(0.07,0.045),(0.045,0.02),(0.03,-0.015),(0.012,-0.05),(0,-0.04),(-0.012,-0.05),(-0.03,-0.015),(-0.045,0.02),(-0.07,0.045),(-0.05,0.06),(-0.03,0.04)],
    MANDALORE=[(0,0.03),(0.022,0.035),(0.028,0.072),(0.04,0.05),(0.055,0.075),(0.058,0.04),(0.075,0.035),(0.05,0.012),(0.032,-0.02),(0.014,-0.055),(0,-0.045),(-0.014,-0.055),(-0.032,-0.02),(-0.05,0.012),(-0.075,0.035),(-0.058,0.04),(-0.055,0.075),(-0.04,0.05),(-0.028,0.072),(-0.022,0.035)],
    GATEFALL=[(0,0.07),(0.012,0.025),(0.05,0.03),(0.022,0.004),(0.06,-0.045),(0.005,-0.02),(-0.035,-0.06),(-0.018,-0.012),(-0.06,0.01),(-0.014,0.022)],
    OWL=[(0,0.03),(0.02,0.045),(0.07,0.03),(0.05,0.0),(0.028,-0.005),(0.012,-0.05),(0,-0.035),(-0.012,-0.05),(-0.028,-0.005),(-0.05,0.0),(-0.07,0.03),(-0.02,0.045)],
)   # (as in model/mando.js, which draws them when this file is missing)
# the face of whichever left shoulder he wears: its arms, the map over it, how proud the paint lies, how high and how large
SEATS = (('pauldrons', pad_map('L', -1), 0.0175, 0.028, 1.15), ('heavy', pad_map('L', -1, 0.132, 0.108, 0.136, 0.0), 0.0245, 0.058, 1.15), ('bare', pad_map('L', -1, 0.112, 0.084, 0.104, -0.012), 0.013, 0.016, 0.85))
SEAT_W = {'armL.up1': 0.62, 'armL.shm': 0.38}
def signets():
    """each mark laid on the face of whichever left shoulder he wears"""
    W = SEAT_W
    for arms, at, off, dy, k in SEATS:
        for name, key in (('mudhorn', 'MUDHORN'), ('mythosaur', 'MYTHOSAUR'), ('owl', 'OWL'), ('mandalore', 'MANDALORE'), ('brokenward', 'BROKEN_WARD'), ('gatefall', 'GATEFALL'), ('honourstar', 'STAR5'), ('sunburst', 'SUN8')):
            P = SHAPES[key]; decal(f'mando__accent__sig{arms}__signet-{name}&arms-{arms}', [(u * k, v * k + dy, 0.0015) for u, v in P], at, W, off + 0.002, ds=0.016)
    for s, x in SIDES:   # the jaig eyes: swept marks over the visor
        eye = [(0.03, 2.262), (0.16, 2.300), (0.50, 2.312), (0.80, 2.292), (0.90, 2.258), (0.84, 2.254), (0.70, 2.280), (0.46, 2.293), (0.20, 2.282), (0.06, 2.250)]
        for tag, dy in (('tvisor+clean+crest', 0.012), ('owl', 0.055)): decal(f'mando__accent__jaig{s}__signet-jaig&helmet-{tag}', [(a * 0.165 * x, y + dy, 0.002) for a, y in eye], lambda u, v: shell(u / 0.165, v), {'head': 1.0}, 0.0005)

def markings():
    HD = {'head': 1.0}; hs = lambda u, v: shell(u / 0.165, v); CH = {'chest': 1.0}; L = SHIN['L']
    shin = lambda sd: SHIN[sd].map(0.0, 0.075, greave_rad(SHIN[sd]))
    pec = lambda u, v: barrel(u, v)
    # RACING STRIPES: a pair back over the dome, one down each breastplate's outer third, a band round each greave
    for s, x in SIDES:
        def over(u, v, x=x):   # v: 0 the brow to 2 the nape, over the crown
            a = min(v, 2 - v); y = 2.2655 + (YT - 2.2655) * math.sin(clamp(a) * math.pi / 2); r = helmet_r(0.0 if v <= 1 else math.pi, y); z = (r if v <= 1 else -r) - 0.002
            q = Vector((u, 0, 0)); dz = math.sqrt(max(0.0, 1 - (abs(u) / 0.16) ** 2.4)); c = Vector((u, 2.24 + (y - 2.24) * dz ** 0.55, z * dz ** 0.55)); n = Vector((u * 1.2, y - 2.24, z)).normalized(); return c, n
        S_ = Mesh(); R = []
        for k in range(33):
            v = lerp(0.10, 1.9, k / 32); R.append(S_.ring([over(x * q, v)[0] + over(x * q, v)[1] * 0.0032 for q in (0.030, 0.037, 0.044, 0.051)]))
        for a, b in zip(R, R[1:]): S_.bridge(a, b, closed=False)
        piece(f'mando__accent__domestripe{s}__paint-stripes', face_out(S_), HD, ink=0, occlude=False, ao=0.5)
        decal(f'mando__accent__pecstripe{s}__paint-stripes', [(0.098 * x, 1.868), (0.122 * x, 1.872), (0.122 * x, 1.594), (0.098 * x, 1.592)], pec, CH, 0.0330)
        decal(f'mando__accent__shinstripe{s}__paint-stripes', [(-0.075, 0.185), (0.075, 0.185), (0.075, 0.205), (-0.075, 0.205)], shin(s), {f'leg{s}.knee': 1.0}, 0.0005)
        # CHEVRONS: down the breastplates to the heart, on the greaves, and between the eyes
        for k in range(2): decal(f'mando__accent__pecchev{s}{k}__paint-chevrons', [(0.030 * x, 1.690 - k * 0.042), (0.165 * x, 1.760 - k * 0.042), (0.165 * x, 1.738 - k * 0.042), (0.030 * x, 1.668 - k * 0.042)], pec, CH, 0.0330)
        for k in range(3): decal(f'mando__accent__shinchev{s}{k}__paint-chevrons', [(-0.05, 0.135 + k * 0.032), (0, 0.160 + k * 0.032), (0.05, 0.135 + k * 0.032), (0.05, 0.149 + k * 0.032), (0, 0.174 + k * 0.032), (-0.05, 0.149 + k * 0.032)], shin(s), {f'leg{s}.knee': 1.0}, 0.0005)
    for k in range(2): decal(f'mando__accent__nape{k}__paint-chevrons', [(-0.075, 2.305 + k * 0.026), (0, 2.275 + k * 0.026), (0.075, 2.305 + k * 0.026), (0.075, 2.318 + k * 0.026), (0, 2.288 + k * 0.026), (-0.075, 2.318 + k * 0.026)], lambda u, v: shell(math.copysign(math.pi - abs(u) / 0.16, u if u else 1), v), HD, 0.0012)
    # CLAW MARKS: three slashes raked over the side of the helmet, the breast and the thigh
    slash = lambda x0, y0, w, h, t: [(x0, y0, 0.001), (x0 + w * 0.5 + t, y0 - h * 0.45, 0.004), (x0 + w, y0 - h, 0.001), (x0 + w * 0.5 - t, y0 - h * 0.55, 0.004)]
    for k in range(3):
        decal(f'mando__accent__clawhead{k}__paint-claws', slash(-0.175 + k * 0.030, 2.385 - 0.010 * abs(k - 1), 0.075, 0.105, 0.0075), hs, HD, 0.0015)
        decal(f'mando__accent__clawback{k}__paint-claws', [(math.copysign(u, 1), v, r) for u, v, r in slash(0.030 + k * 0.030, 2.385 - 0.010 * abs(k - 1), 0.055, 0.110, 0.0075)], lambda u, v: shell(math.pi - abs(u) / 0.16, v), HD, 0.0015)
        decal(f'mando__accent__clawpec{k}__paint-claws', slash(0.060 + k * 0.032, 1.850 - 0.012 * abs(k - 1), 0.045, 0.190, 0.0085), pec, CH, 0.0330)
        decal(f'mando__accent__clawthigh{k}__paint-claws', slash(-0.055 + k * 0.024, 0.130 + 0.13, 0.030, 0.120, 0.006), THIGH['L'].map(0.32, 0.092), {'legL.hip': 1.0}, 0.0275)

# the bucket's fit, with everything that rides on it: how wide, tall and deep it is against the shape drawn above
FIT = Vector((0.86, 0.955, 0.90))
def fit_head():
    for q in PIECES:
        if all(w == {'head': 1.0} for w in q['W']): q['M'].moved(lambda p: Vector((p.x * FIT.x, 2.05 + (p.y - 2.05) * FIT.y, p.z * FIT.z)))

def tidy(q):
    """skin that can never be seen (sealed under plate that is always worn) is left out"""
    solid = [p for p in PIECES if p['name'].split('__')[3] in (T, LG, ARMS) and p['name'].split('__')[1].startswith('beskar')]
    V, F, own = [], [], []
    for m, p in enumerate(solid): k = len(V); V += p['M'].v; F += [tuple(i + k for i in f) for f in p['M'].f]; own += [m] * len(p['M'].f)
    bvh = BVHTree.FromPolygons(V, F); M = q['M']; N = [Vector() for _ in M.v]
    for f in M.f:
        n = (M.v[f[1]] - M.v[f[0]]).cross(M.v[f[2]] - M.v[f[0]])
        for i in f: N[i] += n
    # (looking well to the side too: his chest plates stand off him, and from under the arm you see in behind them)
    dirs = [Vector((math.cos(a) * k, math.sin(a) * k, 1)).normalized() for k in (1.6, 4.5) for a in (i * math.tau / 8 for i in range(8))]
    BVE = lambda p: 1.55 < p.y < 1.9 and abs(p.x) > 0.115      # (the vest beside his chest plates)
    def sealed(i):
        if BVE(M.v[i]): return False
        n = N[i].normalized(); a = n.orthogonal().normalized(); b = n.cross(a); o = M.v[i] - n * 0.004
        # (all under the one plate, well in from its edges: two plates part when he bends, and show what is between them)
        hit = {own[h[2]] if h[0] is not None else -1 for h in (bvh.ray_cast(o, a * d.x + b * d.y + n * d.z, 0.09) for d in dirs)}
        return len(hit) == 1 and -1 not in hit
    hid = [sealed(i) for i in range(len(M.v))]; F2 = [f for f in M.f if not all(hid[i] for i in f)]
    used = sorted({i for f in F2 for i in f}); to = {o: k for k, o in enumerate(used)}
    print('SUIT', len(M.f), '->', len(F2), 'triangles'); M.v = [M.v[i] for i in used]; M.s = [M.s[i] for i in used]; q['W'] = [q['W'][i] for i in used]; M.f = [tuple(to[i] for i in f) for f in F2]
# ================= ALL OF HIM =================
# (only when this file is the one run: prizes_mando.py borrows the shapes above)
if __name__ == '__main__':
    helmet(); cuirass(); pauldrons(); gauntlets(); legs(); suit = flightsuit(); neck(); cowl()
    chest_kits(); helmet_mods(); signets(); markings()
    fit_head()
    import mando_detail; mando_detail.detail(globals())

    # the unearned and heavier pieces cast no baked shadow: they are not on every Mando
    BASE = {'torso', 'legs', 'cape', ''}
    for q in PIECES:
        tag = q['name'].split('__')[3]
        if tag not in (ARMS, HELM, HELMS) and tag.split('-')[0] not in BASE: q['occlude'] = False
    bake_shadow()
    tidy(suit)
    export(os.path.abspath(sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(MODEL, 'hero-mando.glb')))
