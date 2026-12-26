# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE JEDI'S OUTFIT (Blender): writes src/player/model/hero-jedi.glb.   blender -b -P tools/blender/jedi.py   (or: python tools/blender/jedi.py)
#
# How he is built, inside to out (docs/player-models.md has the why):
#   his own skin (head, neck, the V of the chest, hands), a tunic and trousers GROWN from the smoothed body in one
#   surface each, so there is no seam at the shoulder for the ink to break up on, their cut edges always hidden under
#   something laid over them (collar bands, obi, bracers, boots); then straps and bands swept over that cloth.
# Folds are written as functions of where they are pulled from (elbow, cuff, belt, knee), never noise.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
import kitlib as K

# ---------- cloth grown from the body ----------
def normals(P, F):
    N = [Vector() for _ in P]
    for f in F:
        n = Vector()
        for i in range(len(f)):
            a, b = P[f[i]], P[f[(i + 1) % len(f)]]; n += a.cross(b)
        for i in f: N[i] += n
    return [n.normalized() if n.length > 1e-12 else Vector((0, 1, 0)) for n in N]

def grown(keep, relax=14, ease=0.012, fold=None, sub=1, src=None, tone=None, cavity=9.0, snap=None):
    """a garment grown from the body: the faces whose corners all pass keep(i, p), the body smoothed `relax` times (no
       muscles through the cloth) and let out by `ease`; subdivided; then fold(p, n) metres out along the normal.
       The folds' valleys are painted darker and their crests lighter (cavity). Returns (Mesh, weights)"""
    P = src or relaxed(BP, BF, relax)
    N = normals(P, BF)
    ok = [keep(i, BP[i]) for i in range(len(BP))]
    F = [f for f in BF if all(ok[i] for i in f)]
    ids = sorted({i for f in F for i in f}); at = {o: n for n, o in enumerate(ids)}
    e = ease if callable(ease) else (lambda p, w: ease)
    armed = lambda w: sum(x for n, x in w.items() if n.startswith('arm'))      # (how much the arm carries it, told from the flank it hangs beside)
    V = [P[i] + N[i] * e(BP[i], armed(BW[i])) for i in ids]
    if snap:      # (an edge that shows: drawn onto its line, snap(p, its place on the bare body) -> p, and evened along itself)
        ec = {}
        for f in F:
            for i in range(len(f)): k = tuple(sorted((at[f[i]], at[f[(i + 1) % len(f)]]))); ec[k] = ec.get(k, 0) + 1
        ring = {}
        for (a, b), c in ec.items():
            if c == 1: ring.setdefault(a, []).append(b); ring.setdefault(b, []).append(a)
        for _ in range(3):
            for i in ring: V[i] = snap(V[i], BP[ids[i]])
            V2 = {i: V[i].lerp((V[r[0]] + V[r[1]]) / 2, 0.5) for i, r in ring.items() if len(r) == 2}
            for i, q in V2.items(): V[i] = q
        for i in ring: V[i] = snap(V[i], BP[ids[i]])
    me = bpy.data.meshes.new('g'); me.from_pydata([tuple(p) for p in V], [], [[at[i] for i in f] for f in F])
    ob = bpy.data.objects.new('g', me); scene.collection.objects.link(ob)
    groups = {}
    for n, o in enumerate(ids):
        for j, w in BW[o].items():
            if j not in groups: groups[j] = ob.vertex_groups.new(name=j)
            groups[j].add([n], w, 'REPLACE')
    if sub:
        m = ob.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = sub; m.boundary_smooth = 'ALL'
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh()
    M = Mesh(); names = [g.name for g in ob.vertex_groups]
    M.v = [v.co.copy() for v in em.vertices]; M.f = [tuple(p.vertices) for p in em.polygons]; M.s = [1.0] * len(M.v)
    W = [top4({names[g.group]: g.weight for g in v.groups if g.weight > 1e-4} or {'hips': 1}) for v in em.vertices]
    ev.to_mesh_clear(); bpy.data.objects.remove(ob)
    if fold:
        n = normals(M.v, M.f); h = [fold(p, q, armed(w)) for p, q, w in zip(M.v, n, W)]
        # the valley-and-crest paint: each point's height against its neighbours'
        nb = [set() for _ in M.v]
        for f in M.f:
            for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; nb[a].add(b); nb[b].add(a)
        avg = h[:]
        for _ in range(5): avg = [(sum(avg[j] for j in nb[i]) / len(nb[i]) + avg[i]) / 2 if nb[i] else avg[i] for i in range(len(avg))]
        M.v = [p + q * x for p, q, x in zip(M.v, n, h)]
        M.s = [clamp(1 + (x - a) * cavity * 10, 0.62, 1.16) for x, a in zip(h, avg)]
    if tone: M.s = [s * tone(p) for s, p in zip(M.s, M.v)]
    return M, W

def thicken(M, W, t, tone=0.5):
    """an open sheet given a back `t` inside it, darker, and a rim: cloth whose inside shows (a bell sleeve, a hood)"""
    n = normals(M.v, M.f); k = len(M.v); O = Mesh(); O.v = M.v + [p - q * t for p, q in zip(M.v, n)]; O.s = M.s + [s * tone for s in M.s]
    O.f = list(M.f) + [tuple(i + k for i in reversed(f)) for f in M.f]; ec = {}
    for f in M.f:
        for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; ec[(a, b)] = 1
    for (a, b) in ec:
        if (b, a) not in ec: O.f.append((b, a, a + k, b + k)); O.s[a] *= 1.2
    return O, (W + W if W else None)

def file(name, M, W=None, **kw):
    """file a piece; W: weights already worked out, one set per point"""
    piece(name, M, weight={'hips': 1} if W is not None else kw.pop('weight', 'body'), **kw)
    if W is not None: PIECES[-1]['W'] = W
    return M

TRUNKF = [f for f in BF if all(BR[i] in ('hips', 'torso', 'chest', 'thighR', 'thighL') for i in f)]
TRUNKV = BVHTree.FromPolygons(BP, TRUNKF)
ARMF = {s: [f for f in BF if all(BR[i] in ('fore' + s, 'hand' + s, 'upper' + s) for i in f)] for s in 'RL'}
ARMV = {s: BVHTree.FromPolygons(BP, ARMF[s]) for s in 'RL'}
def armw(p):
    """the weights of the arm under a point, never those of the hip it hangs beside"""
    s = 'R' if p.x > 0 else 'L'; hit, _, i, _ = ARMV[s].find_nearest(p); acc = {}
    for j in ARMF[s][i]:
        k = 1 / (0.004 + (BP[j] - hit).length)
        for n, y in BW[j].items():
            if n.startswith('arm' + s): acc[n] = acc.get(n, 0) + y * k
    return top4(acc)
def waistw(p):
    """the weights of the trunk under a point, never those of an arm hanging beside it"""
    hit, _, i, _ = TRUNKV.find_nearest(p); acc = {}
    for j in TRUNKF[i]:
        k = 1 / (0.01 + (BP[j] - hit).length)
        for n, y in BW[j].items():
            if not n.startswith('arm'): acc[n] = acc.get(n, 0) + y * k
    return top4(acc)

class Skin:
    """a finished piece as something to lay straps and bands on"""
    def __init__(self, *Ms):
        self.v, self.f = [], []
        for M in Ms: k = len(self.v); self.v += M.v; self.f += [tuple(i + k for i in f) for f in M.f]
        self.n = normals(self.v, self.f); self.bvh = BVHTree.FromPolygons(self.v, self.f)
    def near(self, p):
        hit, n, i, _ = self.bvh.find_nearest(p); f = self.f[i]
        m = sum((self.n[j] for j in f), Vector()).normalized(); return hit, m

def curve(pts, ds=0.02):
    """a smooth line through the points, evenly stepped"""
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(12):
            t = k / 12; out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-2]); L = [0]
    for a, b in zip(out, out[1:]): L.append(L[-1] + (b - a).length)
    n = max(2, round(L[-1] / ds)); res = []; k = 0
    for i in range(n + 1):
        s = L[-1] * i / n
        while k < len(L) - 2 and L[k + 1] < s: k += 1
        res.append(out[k].lerp(out[k + 1], (s - L[k]) / max(1e-9, L[k + 1] - L[k])))
    return res

def strap(on, path, half, thick=0.012, lift=0.004, cols=8, ds=0.022, ease=6, wave=None, tone=1.0, edge=1.22, ends=(True, True), round_=0.35):
    """a band of cloth or leather swept along `path` over a Skin: half(t) its half-width; it bridges the hollows under it
       (ease passes), stands `thick` proud with a rounded lip, and wave(u -1..1, t) ripples it"""
    pts = curve(path, ds); n = len(pts); half_ = half if callable(half) else (lambda t: half)
    G, NN = [], []
    for i, p in enumerate(pts):
        t = i / (n - 1); c, nn = on.near(p); d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        side = d.cross(nn).normalized(); row = []; nrow = []
        for j in range(cols + 1):
            u = j / cols * 2 - 1; q = c + side * (u * half_(t)); h, m = on.near(q + nn * 0.012); row.append(h); nrow.append((m + nn).normalized())
        G.append(row); NN.append(nrow)
    base = [[q.copy() for q in r] for r in G]
    for _ in range(ease):   # smoothed as a net, never let fall under the cloth it lies on
        H = [[q.copy() for q in r] for r in G]
        for i in range(n):
            for j in range(cols + 1):
                nb = [G[a][b] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a < n and 0 <= b <= cols]
                if len(nb) < 4:   # an edge keeps its line, smoothed only along itself
                    nb = [G[a][j] for a in (i - 1, i + 1) if 0 <= a < n] if 0 < i < n - 1 else []
                if not nb: continue
                q = G[i][j].lerp(sum(nb, Vector()) / len(nb), 0.5); under = (q - base[i][j]).dot(NN[i][j])
                H[i][j] = q - NN[i][j] * under if under < 0 else q
        G = H
    M = Mesh(); top = []; rim = []
    def lay(i, j, h): return G[i][j] + NN[i][j] * h
    for i in range(n):
        t = i / (n - 1); r = []
        for j in range(cols + 1):
            u = j / cols * 2 - 1; e = 1 if 0 < j < cols else 1 - round_
            w = wave(u, t) if wave else 0
            r.append(M.vert(lay(i, j, lift + thick * e + w), tone * (edge if j in (0, cols) else 1.0) * clamp(1 + w * 40, 0.7, 1.15)))
        top.append(r); rim.append((M.vert(lay(i, 0, -0.004), tone * 0.6), M.vert(lay(i, cols, -0.004), tone * 0.6)))
    for i in range(n - 1):
        for j in range(cols): M.f.append((top[i][j], top[i][j + 1], top[i + 1][j + 1], top[i + 1][j]))
        M.f.append((rim[i][0], top[i][0], top[i + 1][0], rim[i + 1][0])); M.f.append((top[i][cols], rim[i][1], rim[i + 1][1], top[i + 1][cols]))
    for i, on_ in ((0, ends[0]), (n - 1, ends[1])):
        if not on_: continue
        low = [rim[i][0]] + [M.vert(lay(i, j, -0.004), tone * 0.6) for j in range(1, cols)] + [rim[i][1]]
        for j in range(cols): M.f.append((low[j], low[j + 1], top[i][j + 1], top[i][j]) if i == 0 else (top[i][j], top[i][j + 1], low[j + 1], low[j]))
    M.outward()
    return M

def girdle(on, rows, n=44, axis=(0, 0), hull=True, wave=None, tones=None, close=0.0):
    """a band all round the trunk: rows [(y, lift)], each ring cast out from the axis onto a Skin and made convex (a belt
       spans the hollow of the back, it doesn't follow it), wave(a, k) rippling row k"""
    M = Mesh(); R = []
    for k, (y, lift) in enumerate(rows):
        rad = []
        for i in range(n):      # (cast from the axis outward: the first cloth met is the trunk's, never a sleeve hanging beside it)
            a = i / n * math.tau; d = Vector((math.sin(a), 0, math.cos(a))); o = Vector((axis[0], y, axis[1])); r, q = 0.0, o + d * 0.06
            for _ in range(8):
                hit = on.bvh.ray_cast(q, d, 0.3)[0]
                if hit is None or (r and (hit - o).length - r > 0.045): break
                r = (hit - o).length; q = hit + d * 0.0005
            rad.append(r or 0.15)
        if hull:
            pts = [Vector((math.sin(i / n * math.tau) * r, math.cos(i / n * math.tau) * r)) for i, r in enumerate(rad)]
            for _ in range(3): rad = [max(rad[i], (rad[i - 2] + rad[(i + 2) % n]) / 2 * 1.0) for i in range(n)]
            for _ in range(3): rad = [(rad[i - 1] + rad[i] * 2 + rad[(i + 1) % n]) / 4 for i in range(n)]
        ring = []
        for i in range(n):
            a = i / n * math.tau; w = wave(a, k) if wave else 0; r = rad[i] + lift + w
            ring.append(M.vert((axis[0] + math.sin(a) * r, y, axis[1] + math.cos(a) * r), (tones[k] if tones else 1.0) * clamp(1 + w * 22, 0.72, 1.14)))
        R.append(ring)
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    return M.outward()

def sleeve(limb, rows, n=26, wave=None, tones=None, cap0=False, cap1=False, even=None, turn=0.0):
    """a shell round a limb: rows [(t, lift)] down the bone, wave(ang, t) rippling it. even: one radius all round"""
    M = Mesh(); R = []
    for k, (t, lift) in enumerate(rows):
        rad = [limb.radius(clamp(t, 0.02, 0.98), i / n * math.tau) for i in range(n)]
        for _ in range(4): rad = [(rad[i - 1] + rad[i] * 2 + rad[(i + 1) % n]) / 4 for i in range(n)]
        if even is not None: m = max(rad); rad = [lerp(r, m, even) for r in rad]
        ring = []
        for i in range(n):
            a = i / n * math.tau; w = wave(a, t) if wave else 0
            ring.append(M.vert(limb.point(t, a, rad[i] + lift + w), (tones[k] if tones else 1.0) * clamp(1 + w * 22, 0.7, 1.15)))
        R.append(ring)
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    if cap0: M.cap(R[0])
    if cap1: M.cap(R[-1])
    return M.outward()

ridge = lambda x, k=1.8: (0.5 + 0.5 * math.cos(x)) ** k      # 0..1: a narrow crest, a broad valley
def on_arm(p):
    """where a point is on the arm: (side, metres down from the shoulder, angle round it, on the forearm?)"""
    s = 'R' if p.x > 0 else 'L'
    t, a, _ = K.UPPER[s].coords(p)
    if t <= 1: return s, t * K.UPPER[s].L, a
    t2, a2, _ = K.ARM[s].coords(p); return s, K.UPPER[s].L + max(0, t2) * K.ARM[s].L, a2
UL, FL = K.UPPER['R'].L, K.ARM['R'].L      # the upper arm's length, the forearm's
print('arm', round(UL, 3), round(FL, 3))
SM = relaxed(BP, BF, 16, 0.6)
TRUNKB = ('chest', 'torso', 'hips')
is_arm = lambda i: BR[i][:5] in ('upper', 'foreR', 'foreL') or BR[i][:4] == 'fore'

# ================= HIS SKIN =================
for part in ('jedi_head.py', 'jedi_hair.py'): exec(open(os.path.join(HERE, part)).read())

# ================= THE TUNIC =================
VEE = 1.7      # the bottom of the V
vee = lambda p, m=0.0: p.z > 0 and p.y > VEE and abs(p.x) < (p.y - VEE) * 0.43 - m
CUFF = 0.46    # how far down the forearm the sleeve goes (its end is inside the bracer)
def tunic_keep(i, p):
    r = BR[i]
    if r.startswith('upper'): return True
    if r.startswith('fore'): return K.ARM[r[-1]].coords(p)[0] < CUFF + 0.12
    return r in TRUNKB + ('thighR', 'thighL') and 1.12 < p.y < 1.975 and not vee(p, 0.012)
def tunic_ease(p, arm):
    s, d, a = on_arm(p)
    return lerp(0.016 + 0.012 * bump(p.y, 1.4, 0.08), 0.02 + 0.016 * smooth(0.08, UL, d) + 0.012 * smooth(UL, UL + 0.1, d), smooth(0.3, 0.8, arm))      # (the trunk: bloused a little over the obi)
def tunic_fold(p, n, arm):
    s, d, a = on_arm(p); x = 1 if s == 'R' else -1; h = 0.0
    arm = smooth(0.35, 0.9, arm)
    if arm:
        inner = 0.5 + 0.5 * math.cos(a)                                     # 1 at the front, where the elbow closes
        # the elbow: cloth crushed into the crook, the folds fanning out and dying round the back
        e = d - UL
        h += arm * 0.017 * ridge(e * 78 + 0.9 * math.sin(a) + 0.3) * bump(e, 0, 0.07) * (0.35 + 0.65 * inner)
        # stacked above the bracer: two uneven rolls, the lower the fuller, skewed so they never read as rings
        c = d - (UL + FL * (CUFF - 0.08)); h += arm * 0.02 * ridge(c * 95 - 1.1 * math.cos(a - 0.7)) * smooth(-0.1, -0.02, c)
        h -= arm * 0.05 * smooth(-0.012, 0.022, d - (UL + FL * 0.405))      # and drawn in under the bracer's rim
        # a long twist down the upper arm from the point of the shoulder
        h += arm * 0.012 * ridge(a * 1.0 + d * 13 * x - 0.6, 2.6) * smooth(0.05, 0.12, d) * (1 - smooth(UL - 0.09, UL - 0.02, d))
        h += arm * 0.009 * ridge(a * 2.0 - d * 17 * x + 1.4, 3) * smooth(0.1, 0.18, d) * (1 - smooth(UL - 0.06, UL, d))
    body_ = 1 - arm
    if body_ > 0:
        # pulled across from the shoulder to the opposite hip under the wrap, front and back
        q = abs(p.x) * 0.8 + p.y
        side = smooth(0.1, 0.17, abs(p.x))
        h += body_ * 0.012 * ridge((p.y - 1.6) * 46 + abs(p.x) * 34 + (0.8 if p.z > 0 else 0)) * side * bump(p.y, 1.55, 0.16)
        # gathered where the obi cinches it
        ang = math.atan2(p.x, p.z)
        h += body_ * 0.011 * ridge(ang * 9 + 1.3 * math.sin(ang * 3), 1.5) * bump(p.y, 1.385, 0.05)
    return h * 1.0
TUNIC, W_ = grown(tunic_keep, ease=tunic_ease, fold=tunic_fold, src=SM)
TW = W_; file('jedi__tunic__tunic__torso-tunic+plain+armour__!robe-outer', TUNIC, W_)
# (and under the outer robe: only what its open front, its neck and its wide cuffs show. The rest would come through the wool
#  as his arms lift)
def unseen(i):
    p = TUNIC.v[i]
    if sum(w for n, w in TW[i].items() if n.startswith('arm')) > 0.4: return on_arm(p)[1] < UL + 0.07
    return p.y < 1.93 and (p.z < 0.03 or abs(p.x) > 0.2)
_f = [f for f in TUNIC.f if not any(unseen(i) for i in f)]; _u = sorted({i for f in _f for i in f}); _at = {i: k for k, i in enumerate(_u)}
_M = Mesh(); _M.v = [TUNIC.v[i] for i in _u]; _M.f = [tuple(_at[i] for i in f) for f in _f]
for _k in ('s', 'shade', 'tone'):
    if len(getattr(TUNIC, _k, None) or []) == len(TUNIC.v): setattr(_M, _k, [getattr(TUNIC, _k)[i] for i in _u])
file('jedi__tunic__tunicin__torso-tunic+plain+armour__robe-outer', _M, [W_[i] for i in _u])
TS = Skin(TUNIC)

# the collar bands: the inner tunic's thin one in the V, and the outer tunic's broad one wrapped left over right down
# to the obi (the hero is mirrored in the game, so his left is the rig's -x)
def band_path(x, low, tuck=0.0):
    return [(0.0, 1.995, -0.09), (0.06 * x, 1.985, -0.07), ((0.1 - tuck) * x, 1.96, 0.0), ((0.088 - tuck) * x, 1.895, 0.1), ((0.045 - tuck * 0.6) * x, 1.8, 0.16), (0, VEE, 0.18)] + low
for s, x in SIDES:
    file(f'jedi__tunic__inner{s}__torso-tunic+plain+armour', strap(TS, band_path(x, [(-0.02 * x, 1.655, 0.19)], 0.016), 0.02, thick=0.011, lift=0.002 if x > 0 else 0.005, cols=4, tone=1.14), ink=0.6)
for s, x in SIDES:
    top = x < 0; low = [(-0.05 * x, 1.6, 0.185), (-0.085 * x, 1.48, 0.17), (-0.1 * x, 1.33, 0.14)] if top else [(-0.03 * x, 1.645, 0.19)]
    file(f'jedi__tunic__band{s}__torso-tunic+plain+armour', strap(TS, band_path(x, low), lambda t: 0.034, thick=0.017, lift=0.012 if top else 0.007, cols=5, tone=0.9, edge=1.24), ink=0.75)

# ================= THE TABARDS: broad strips from the belt over the shoulder and down the back, closing to a Y =================
for s, x in SIDES:
    path = [(0.083 * x, 1.24, 0.15), (0.092 * x, 1.4, 0.16), (0.118 * x, 1.62, 0.19), (0.162 * x, 1.82, 0.13), (0.19 * x, 1.93, 0.0),
            (0.162 * x, 1.83, -0.13), (0.112 * x, 1.62, -0.17), (0.078 * x, 1.4, -0.14), (0.068 * x, 1.24, -0.12)]
    half = lambda t: lerp(0.062, 0.079, smooth(0, 0.5, t) * (1 - smooth(0.5, 1, t)))
    wave = lambda u, t, x=x: 0.006 * ridge(u * 3.4 * x + 0.8 + t * 3, 2.2) * (1 - 0.8 * bump(t, 0.5, 0.12))
    file(f'jedi__tabard__tab{s}__torso-tunic', strap(TS, path, half, thick=0.017, lift=0.014, cols=9, ds=0.026, ease=14, wave=wave), ink=1.0, ao=0.35)      # (clear of the collar at the neck; its own contact shadow kept faint, or it reads as dirt)
TRUNK_ = Mesh(); TRUNK_.v = TUNIC.v; TRUNK_.f = [f for f in TUNIC.f if all(sum(w for n, w in TW[i].items() if n.startswith('arm')) < 0.4 for i in f)]
UNDER = Skin(TRUNK_, *[q['M'] for q in PIECES if '__tab' in q['name'] or '__band' in q['name']])

# ================= OBI AND BELT =================
def scrunch(a, k, n):
    v = k / (n - 1); pinch = 0.55 + 0.45 * abs(math.cos(a))      # (its folds run together at the sides)
    return 0.013 * ridge(v * math.pi * 5.6 / pinch * 0.75 + 0.9 * math.sin(a * 2 + 0.5) + 0.35 * math.sin(a * 5), 1.5) * smooth(0, 0.12, v) * (1 - smooth(0.88, 1, v))
OY = [lerp(1.142, 1.345, k / 17) for k in range(18)]
file('jedi__tabard__obi__torso-tunic+plain+armour', girdle(UNDER, [(y, 0.002 if k in (0, 17) else 0.011) for k, y in enumerate(OY)], n=56, wave=lambda a, k: scrunch(a, k, 18), tones=[0.86] * 18), weight=waistw)
OBI = Skin(PIECES[-1]['M']); print('waist', max(p.x for p in OBI.v), max(p.z for p in OBI.v), min(p.z for p in OBI.v))
def beltline(y0, y1, lift, th, tone=1.0): return [(y0, lift - 0.006), (y0 + 0.004, lift + th * 0.8), (y0 + 0.011, lift + th), (y1 - 0.011, lift + th), (y1 - 0.004, lift + th * 0.8), (y1, lift - 0.006)]
BT = [0.7, 1.25, 1.0, 1.0, 1.3, 0.7]
file('jedi__leather__belt__torso-tunic+plain+armour', girdle(OBI, beltline(1.2, 1.29, 0.002, 0.014), n=48, tones=BT), weight=waistw, ink=0.8)
BELT = Skin(PIECES[-1]['M'])
file('jedi__leather__strap__torso-tunic+plain+armour', girdle(BELT, beltline(1.23, 1.26, 0.0, 0.008), n=48, tones=[1.2, 1.7, 1.45, 1.45, 1.7, 1.2]), weight=waistw, ink=0.35)
def hang(name, mat, M, ang, y, lift, ink=0.5, **kw):
    """set a block on the belt at an angle round the waist (0 the front, + toward armR)"""
    d = Vector((math.sin(ang), 0, math.cos(ang))); hit = BELT.bvh.ray_cast(Vector((0, y, 0)) + d * 0.6, -d)[0]; r = d.cross(Vector((0, 1, 0))) * -1
    file(name, M.moved(lambda p: hit + d * (lift + p.z) + Vector((0, p.y, 0)) + r * p.x), weight={'hips': 0.75, 'torso': 0.25}, ink=ink)
# the buckle, food capsules in twos, a pouch each side of the hips and a broad one across the back
hang('jedi__trim__buckle__torso-tunic+plain+armour', 'trim', box((0, 0, 0), (0.088, 0.078, 0.022), 0.008), 0, 1.245, 0.008)
hang('jedi__leather__buckle2__torso-tunic+plain+armour', 'leather', box((0, 0, 0), (0.05, 0.042, 0.02), 0.005, 0.8), 0, 1.245, 0.018, 0.25)
for k, a in enumerate((-0.52, -0.74, 0.52)):
    hang(f'jedi__trim__capsule{k}__torso-tunic+plain+armour', 'trim', loft([[(math.cos(i / 10 * math.tau) * r, y, math.sin(i / 10 * math.tau) * r) for i in range(10)] for y, r in ((-0.036, 0.011), (-0.031, 0.016), (0.031, 0.016), (0.036, 0.011))], [0.8, 1.1, 1.1, 1.3]), a, 1.245, 0.018, 0.4)
def pouch(w, h, d):
    M = box((0, 0, 0), (w, h, d), 0.011, 1.25); M.join(box((0, h * 0.24, d * 0.12), (w * 1.07, h * 0.52, d * 1.02), 0.009, 1.5)); M.join(box((0, h * 0.02, d * 0.62), (0.018, 0.022, 0.01), 0.003, 2.0)); return M
# (off under the outer robe, which would have to stand out over them)
hang('jedi__leather__pouchL__torso-tunic+plain+armour__!robe-outer', 'leather', pouch(0.092, 0.105, 0.046), -1.12, 1.232, 0.02, 0.6)
hang('jedi__leather__pouchB__torso-tunic+plain+armour__!robe-outer', 'leather', pouch(0.15, 0.088, 0.046), math.pi, 1.24, 0.02, 0.6)
hang('jedi__leather__pouchB2__torso-tunic+plain+armour__!robe-outer', 'leather', pouch(0.066, 0.088, 0.04), math.pi - 0.78, 1.24, 0.018, 0.6)

# ================= THE TROUSERS =================
def trouser_fold(p, n, arm):
    s = 'R' if p.x > 0 else 'L'; x = 1 if p.x > 0 else -1; t, a, _ = K.THIGH[s].coords(p); d = t * K.THIGH[s].L; k = d - K.THIGH[s].L
    back = 0.5 - 0.5 * math.cos(a)
    h = 0.015 * ridge(k * 66 + 0.8 * math.sin(a)) * bump(k, 0.01, 0.075) * (0.3 + 0.7 * back)      # crushed behind the knee
    h += 0.012 * ridge(a * 1.0 + d * 12 * x + 0.4, 2.6) * smooth(0.08, 0.2, d) * (1 - smooth(0.36, 0.46, d))      # a twist down the thigh
    h += 0.022 * ridge((p.y - 0.47) * 85 + 0.9 * math.cos(a + 0.6), 1.4) * bump(p.y, 0.5, 0.045)      # spilling over the boot top
    return h
TROUSERS, W_ = grown(lambda i, p: BR[i] in ('hips', 'torso', 'chest', 'thighR', 'thighL', 'shinR', 'shinL') and 0.36 < p.y < 1.27, src=SM,
                     ease=lambda p, w: 0.012 + 0.016 * smooth(1.0, 0.75, p.y) if p.y > 0.75 else 0.028 + 0.006 * bump(p.y, 0.52, 0.06), fold=trouser_fold)
file('jedi__robe__trousers__legs-boots', TROUSERS, W_)

# ================= BRACERS AND BOOTS =================
for s, x in SIDES:
    A = K.ARM[s]
    # the bracer: a cuff of stiff leather, its two rims rolled, a plate laid along the outside and two straps with buckles
    rows = [(0.4, 0.004), (0.405, 0.022), (0.425, 0.026), (0.45, 0.02), (0.47, 0.017), (0.6, 0.015), (0.75, 0.014), (0.9, 0.0135), (0.92, 0.016), (0.945, 0.021), (0.965, 0.018), (0.97, 0.002)]
    file(f'jedi__leather__bracer{s}__arms-sleeves', sleeve(A, rows, n=24, even=0.35, tones=[0.7, 1.5, 1.6, 1.3, 1.1, 1.15, 1.15, 1.1, 1.3, 1.6, 1.4, 0.7]), weight=armw, ink=0.8)
    BR_ = Skin(PIECES[-1]['M'])
    at = lambda t, a: A.point(t, a, 0.09)
    for k, t in enumerate((0.55, 0.8)):
        ring = [at(t, i / 12 * math.tau - math.pi) for i in range(13)]
        file(f'jedi__leather__bstrap{s}{k}__arms-sleeves', strap(BR_, ring, 0.011, thick=0.006, lift=0.002, cols=2, tone=2.0, ends=(False, False), ease=2), weight=armw, ink=0.35)
        b = box((0, 0, 0), (0.026, 0.03, 0.01), 0.003, 1.0); c, n = BR_.near(at(t, math.pi / 2 - 0.5)); u = n.cross(A.ax).normalized()
        file(f'jedi__trim__bbuckle{s}{k}__arms-sleeves', b.moved(lambda p: c + n * (0.009 + p.z) + A.ax * p.y + u * p.x), weight='plate', ink=0.3)

    # the boot: a shaft to under the knee with a turned-down cuff, creased at the ankle, over a real foot: heel, arch, toe
    S = K.SHIN[s]
    crease = lambda a, t: 0.012 * ridge((t - 0.86) * 62 + 0.8 * math.cos(a), 1.6) * bump(t, 0.86, 0.085)
    rows = [(0.17, 0.004), (0.172, 0.03), (0.19, 0.036), (0.25, 0.035), (0.272, 0.034), (0.28, 0.028), (0.282, 0.018), (0.36, 0.016), (0.46, 0.016), (0.56, 0.016), (0.64, 0.017), (0.7, 0.018),
            (0.75, 0.019), (0.79, 0.02), (0.83, 0.021), (0.87, 0.021), (0.91, 0.02), (0.95, 0.018), (1.02, 0.012)]
    tn = [0.7, 1.6, 1.7, 1.5, 1.6, 0.9, 0.7] + [1.15] * 12
    file(f'jedi__boot__shaft{s}__legs-boots', sleeve(S, rows, n=26, even=0.25, wave=crease, tones=tn))
    cx = 0.105 * x + 0.012 * x
    def foot(z, hw, top, bot, dx=0.0, e=2.6, n=20):
        out = []
        for i in range(n):
            a = i / n * math.tau; c, q = math.cos(a), math.sin(a); hy = (top - bot) / 2
            px = math.copysign(abs(c) ** (2 / e), c) * hw; py = math.copysign(abs(q) ** (2 / (e if q < 0 else 2.0)), q) * hy
            out.append((cx + dx * x + px * (1 - 0.16 * max(0, q)), bot + hy + py, z))
        return out
    F = [(-0.108, 0.03, 0.11, 0.06), (-0.1, 0.05, 0.15, 0.055), (-0.07, 0.062, 0.2, 0.054), (-0.02, 0.066, 0.215, 0.054), (0.03, 0.066, 0.205, 0.054), (0.075, 0.067, 0.17, 0.052),
         (0.12, 0.071, 0.14, 0.052), (0.17, 0.075, 0.122, 0.052), (0.215, 0.073, 0.112, 0.052), (0.255, 0.062, 0.1, 0.052), (0.28, 0.044, 0.085, 0.053), (0.29, 0.02, 0.072, 0.056)]
    file(f'jedi__boot__foot{s}__legs-boots', loft([foot(z, w, t, b, 0.01 * smooth(0, 0.2, z)) for z, w, t, b in F], [1.0] * 7 + [1.1, 1.2, 1.25, 1.2, 1.0]), weight={f'leg{s}.ank' if f'leg{s}.ank' in JOINT else f'leg{s}ank': 1})
    # the sole: a welt all round, a stacked heel, the arch lifted between them
    def sole(y0, y1, grow, zs, tone):
        o = []
        for z, w, dx in zs: o.append((cx + (dx + w + grow) * x, z))
        for z, w, dx in reversed(zs): o.append((cx + (dx - w - grow) * x, z))
        return loft([[(a, y0, b) for a, b in o], [(a, y0 + 0.004, b) for a, b in o], [(a, y1 - 0.003, b) for a, b in o], [(a * 0.98 + cx * 0.02, y1, b) for a, b in o]], [0.7, tone, tone * 1.2, tone])
    prof = [(-0.112, 0.028, 0), (-0.1, 0.05, 0), (-0.06, 0.062, 0), (0.0, 0.06, 0), (0.06, 0.058, 0.003), (0.12, 0.068, 0.007), (0.18, 0.076, 0.01), (0.23, 0.071, 0.01), (0.27, 0.053, 0.01), (0.294, 0.024, 0.01)]
    an = {f'leg{s}.ank' if f'leg{s}.ank' in JOINT else f'leg{s}ank': 1}
    file(f'jedi__leather__welt{s}__legs-boots', sole(0.045, 0.061, 0.007, prof, 1.35), weight=an, ink=0.5)
    file(f'jedi__leather__heel{s}__legs-boots', sole(0.024, 0.048, 0.004, prof[:4], 0.9), weight=an, ink=0.6)
    file(f'jedi__leather__tread{s}__legs-boots', sole(0.026, 0.047, 0.004, prof[5:], 0.9), weight=an, ink=0.6)
    # straps: one under the cuff, two crossing the ankle
    BS = Skin(PIECES[-5]['M'], PIECES[-4]['M'])
    for k, (t, w) in enumerate(((0.4, 0.013), (0.72, 0.014))):
        ring = [S.point(t, i / 12 * math.tau - math.pi, 0.12) for i in range(13)]
        file(f'jedi__leather__lstrap{s}{k}__legs-boots', strap(BS, ring, w, thick=0.007, lift=0.002, cols=2, tone=1.9, ends=(False, False), ease=2), ink=0.35)
    c, n = BS.near(S.point(0.4, 1.2, 0.12)); u = n.cross(S.ax).normalized()
    file(f'jedi__trim__lbuckle{s}__legs-boots', box((0, 0, 0), (0.03, 0.036, 0.01), 0.003).moved(lambda p: c + n * (0.01 + p.z) + S.ax * p.y + u * p.x), weight='plate', ink=0.3)

for part in ('jedi_extras.py', 'jedi_robe.py', 'jedi_detail.py'): exec(open(os.path.join(HERE, part)).read())

if __name__ == '__main__':      # (prizes_jedi.py borrows everything above)
    bake_shadow(reach=0.09, rays=22, floor=0.56)
    # (cloth is modelled finer than the game needs, so its folds are true, then thinned)
    KEEP = {'tunic': 0.42, 'tunicin': 0.42, 'robe': 0.2, 'hood': 0.5, 'hoodb': 0.5, 'lying': 0.5, 'trousers': 0.36, 'locs': 0.6, 'full': 0.55, 'stubblefilm': 0.35, 'goatee': 0.6, 'lip': 0.6, 'coils': 0.8, 'obi': 0.7, 'capfilm': 0.6, 'crop': 0.7, 'crop2': 0.7, 'clawsfilm': 0.16, 'zabrakfilm': 0.2, 'scarfilm': 0.25, 'mirialanfilm': 0.6}
    for q in PIECES: q['keep'] = KEEP.get(q['name'].split('__')[2], 1)
    export(os.environ.get('OUT') or os.path.join(MODEL, 'hero-jedi.glb'))
