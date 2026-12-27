# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE JEDI'S OTHER CLONE WARS ARMOURS (the first, the general's, is jedi_extras.py's). Writes hero-armour-jedi.glb, which
# model/body.js loads beside hero-jedi.glb.
#   python tools/blender/armour_jedi.py        (about 30 seconds; ONLY=siege for one of them; see README.md)
#
#   clone  the troopers' own pattern: a one-piece breastplate, two belly plates, close round shoulders, gauntlets, greaves
#   siege  for a breach: a throat guard, a breast of three lapped plates, great shoulders with a raised guard, greaves
#   half   for a duel: one plate over the heart, one shoulder and one forearm, a strap to hold them; the sword arm free
#
# A piece is tagged torso-armour, plate-<which> (look.jedi.parts: OUTFIT in data/customize.js sets the two together). Plate is
# `clonewar` (ARMOUR COLOUR) and what is painted on it `cwmark` (ARMOUR PAINT; unpainted, the game draws it as plate).
# Under the outer robe only a breast stays, no wider or prouder than the general's, which the robe was fitted over.
# The Battlemaster's guard sits on his left shoulder: what is there comes off for it, and prizes_jedi.py lays it on the rest.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jedi import *
import jedi

ROBE, OPEN, BARE = '&robe-outer', '&!robe-outer', '&!robe-outer&!guard-battle'
CLOTH = [q for q in PIECES if q['name'].split('__')[2] in ('tunic', 'innerR', 'innerL', 'bandR', 'bandL', 'obi', 'bracerR', 'bracerL', 'shaftR', 'shaftL', 'trousers')]
cloth = lambda *n: Skin(*[q['M'] for q in CLOTH if q['name'].split('__')[2] in n])
CHEST = cloth('tunic', 'innerR', 'innerL', 'bandR', 'bandL')
tag = lambda which, when='': f'torso-armour__plate-{which}{when}'
def pl(which, name, M, when='', mat='clonewar', **kw): return file(f'jedi__{mat}__{which}{name}__{tag(which, when)}', M, **kw)
def mine(*names): return [q['M'] for q in PIECES if q['name'].split('__')[2] in names]
flip = lambda o, x: o if x > 0 else mirror(o)

def over(limb, on, ts, centre=math.pi / 2, R=0.07, wide=1.3, least=0.055):
    """round a limb over what he wears there: (metres round from `centre`, metres down the bone) -> place, way out. One radius
       at each height, the most the cloth reaches inside `wide`, eased along the bone, so a plate on it is a clean curve"""
    N = 24; rad = []
    for i in range(N + 1):
        t = lerp(ts[0], ts[1], i / N); best = least
        for k in range(15):
            a = centre + lerp(-wide, wide, k / 14); o = limb.point(t, a, 0.17); h = on.bvh.ray_cast(o, -limb.dir(a), 0.16)[0]
            if h is not None: best = max(best, (h - limb.point(t, a, 0)).length)
        rad.append(best)
    need = rad[:]
    for _ in range(6): rad = [max(need[i], (rad[max(0, i - 1)] + rad[i] + rad[min(N, i + 1)]) / 3) for i in range(N + 1)]
    for _ in range(3): rad = [(rad[max(0, i - 1)] + 2 * rad[i] + rad[min(N, i + 1)]) / 4 for i in range(N + 1)]
    def f(u, v):
        t = v / limb.L; k = clamp((t - ts[0]) / (ts[1] - ts[0]), 0, 0.9999) * N; i = int(k); a = centre + u / R
        return limb.point(t, a, lerp(rad[i], rad[i + 1], k - i)), limb.dir(a)
    return f
# what lies over his ribs: the tunic's trunk and the bands wrapped over it, with each point's weights
WRAP = [q for q in CLOTH if q['name'].split('__')[2] in ('innerR', 'innerL', 'bandR', 'bandL')]
RIBCAGE = Skin(TRUNK_, *[q['M'] for q in WRAP]); RIBW = list(jedi.TW) + [w for q in WRAP for w in q['W']]
def clothw(p):
    """the weights of the cloth under a point: a strap across the ribs has to move with what it lies on, or it sinks into it"""
    hit, _, i, _ = RIBCAGE.bvh.find_nearest(p); acc = {}
    for j in RIBCAGE.f[i]:
        k = 1 / (0.002 + (RIBCAGE.v[j] - hit).length)
        for n, y in RIBW[j].items(): acc[n] = acc.get(n, 0) + y * k
    return top4(acc)
def proud(M, least=0.016, reach=0.03):
    """a strap round the ribs stood off the cloth wherever its face comes nearer than `least`, eased along it"""
    push = []
    for p, n in zip(M.v, normals(M.v, M.f)):
        o = Vector((0, p.y, -0.01)); d = p - o; r = d.length; d.normalize(); h = RIBCAGE.bvh.ray_cast(o + d * (r + 0.05), -d, 0.09)[0]
        push.append(max(0, (h - o).length + least - r) if h is not None and n.dot(d) > 0.5 else 0)
    push = [max(b for q, b in zip(M.v, push) if (q - p).length < reach) for p in M.v]
    push = [sum(c) / len(c) for p in M.v for c in [[b for q, b in zip(M.v, push) if (q - p).length < reach]]]
    M.v = [p + Vector((p.x, 0, p.z + 0.01)).normalized() * b for p, b in zip(M.v, push)]
    return M
def greave(which, s, x, outline, fin=0.0):
    """a shin plate over the boot"""
    S = K.SHIN[s]; m = over(S, cloth('shaft' + s), (0.2, 0.9), centre=0.12 * x, R=0.075, wide=1.1)
    ridge_ = lambda u, v: fin * bump(u, 0, 0.013)
    pl(which, 'shin' + s, shell(outline, m, lift=0.005, thick=0.014, bevel=0.007, crown=0.004, ds=0.018, r=0.014, height=ridge_), weight='plate', ink=0.8)
    L = Lay(which + 'shin' + s); return L, m, lambda u, v: L.near(m(u, v)[0] + m(u, v)[1] * 0.024)[0]
def straps(which, s, ts, when=''):
    """the leather that holds a greave or a gauntlet on"""
    S = K.SHIN[s]
    for k, t in enumerate(ts):
        ring = [S.point(t, i / 12 * math.tau - math.pi, 0.12) for i in range(13)]
        file(f'jedi__leather__{which}buckled{s}{k}__{tag(which, when)}', strap(cloth('shaft' + s), ring, 0.011, thick=0.007, lift=0.002, cols=2, tone=1.6, ends=(False, False), ease=2), ink=0.35)
def girths(which, y, half=0.017, when=OPEN):
    """breast to back, round under each arm"""
    for s, x in SIDES:
        side = [(0.12 * x, y, 0.14), (0.172 * x, y, 0.075), (0.19 * x, y, 0.0), (0.172 * x, y, -0.07), (0.11 * x, y + 0.01, -0.125)]
        file(f'jedi__leather__{which}girth{s}__{tag(which, when)}', proud(strap(Skin(TRUNK_), side, half, thick=0.009, lift=0.008, cols=4, tone=1.4, ease=8)), weight=clothw, ink=0.6)
def yokes(which, when=OPEN):
    """breast to back, over each shoulder"""
    for s, x in SIDES:
        path = [(0.118 * x, 1.86, 0.13), (0.128 * x, 1.93, 0.075), (0.132 * x, 1.965, 0.0), (0.128 * x, 1.94, -0.07), (0.115 * x, 1.86, -0.13)]
        file(f'jedi__leather__{which}yoke{s}__{tag(which, when)}', strap(CHEST, path, 0.026, thick=0.011, lift=0.004, cols=4, tone=1.4, ease=8), ink=0.6)
        Y = Lay(own=[PIECES[-1]])
        for e in strap_edges(PIECES[-1], 4, 0.16): stitch(Y, e, tone=0.5, mat='tunic', w=0.0028)
def dome(which, s, x, name, outline, r=(0.120, 0.102, 0.122), off=(-0.044, -0.004), lift=0.004, thick=0.017, when=OPEN, weight=None, **kw):
    """a plate over the point of the shoulder"""
    m = shoulder_map(s, x, *r, *off); pl(which, name + s, shell(outline, m, lift=lift, thick=thick, bevel=kw.pop('bevel', 0.008), crown=kw.pop('crown', 0.003), ds=0.019, **kw), when, weight=weight or {f'arm{s}.up1': 0.4, f'arm{s}.shm': 0.6}, ink=0.9)
    L = Lay(which + name + s); return L, m, lambda u, v: L.near(m(u, v)[0] + m(u, v)[1] * (lift + thick))[0]
def gauntlet(which, s, x, outline, name='arm', lift=0.008, when=OPEN, **kw):
    A = K.ARM[s]; m = A.map(centre=math.pi / 2, R=0.07, even=lambda t, a: 0.066 - 0.012 * t)
    pl(which, name + s, shell(outline, m, lift=lift, thick=0.014, bevel=0.007, crown=0.003, ds=0.018, r=0.012, **kw), when, weight='plate', ink=0.8)
    L = Lay(which + name + s); return L, m, lambda u, v: L.near(m(u, v)[0] + m(u, v)[1] * (lift + 0.014))[0]
MK = dict(mat='cwmark', off=0.0024, ds=0.013, r=0.003)
def cog(on, fn, cx, cy, r, **kw):
    """the Republic's wheel: a rim of eight teeth round a hub of eight spokes"""
    ring_ = [(cx + math.cos(a) * q * r, cy + math.sin(a) * q * r) for i in range(16) for a, q in ((i * math.pi / 8 - 0.13, 1.0 if i % 2 else 0.8), (i * math.pi / 8 + 0.13, 1.0 if i % 2 else 0.8))]
    P = {**MK, 'r': 0.0006, 'ds': 0.012, **kw}
    for i in range(16):      # (cut in sixteen, so the middle can stay open)
        a0, a1 = i * math.pi / 8 - 0.197, i * math.pi / 8 + 0.197; q = 1.0 if i % 2 else 0.82
        paint(on, [(cx + math.cos(a) * k * r, cy + math.sin(a) * k * r) for a, k in ((a0, 0.6), (a1, 0.6), (a1, 0.82), (a1 - 0.06, q), (a0 + 0.06, q), (a0, 0.82))], fn, **P)
    for i in range(4):
        a = i * math.pi / 4; c, n = math.cos(a) * r * 0.62, math.sin(a) * r * 0.62; w = 0.075 * r
        paint(on, [(cx + c - math.sin(a) * w, cy + n + math.cos(a) * w), (cx - c - math.sin(a) * w, cy - n + math.cos(a) * w), (cx - c + math.sin(a) * w, cy - n - math.cos(a) * w), (cx + c + math.sin(a) * w, cy + n - math.cos(a) * w)], fn, **{**P, 'off': 0.0024 + i * 0.0003})

# ================= THE CLONE PATTERN =================
def clone():
    W = 'clone'
    CH = [(0.0, 1.806), (0.045, 1.816), (0.078, 1.853), (0.112, 1.892), (0.168, 1.88), (0.192, 1.8), (0.196, 1.69), (0.176, 1.612), (0.13, 1.58), (0.0, 1.566)]
    pecs = lambda u, v: 0.008 * bump(abs(u), 0.095, 0.062) * smooth(1.6, 1.68, v) * smooth(1.86, 1.76, v) - 0.005 * bump(u, 0, 0.011)
    pl(W, 'chest', shell(sym(CH), FM, lift=0.03, thick=0.022, bevel=0.01, crown=0.008, ds=0.02, r=0.018, height=pecs), ink=0.95)
    P = Lay('clonechest'); p = P.front(1); bordered(P, sym(CH), FM, 0.02, 0.018)
    groove(P, draw(p, (-0.172, 1.70), (-0.095, 1.652), (0, 1.672), (0.095, 1.652), (0.172, 1.70)), w=0.0055)
    groove(P, line(p, (0, 1.79), (0, 1.678), 10), w=0.0045)
    for z in (-1, 1):
        for u, v in ((0.165, 1.862), (0.176, 1.72), (0.15, 1.612), (0.04, 1.59)): rivet(P, p(u * z, v), r=0.0058)
        paint(P, flip([(0.103, 1.876), (0.14, 1.872), (0.132, 1.678), (0.108, 1.667)], z), p, **MK)      # a bar down each breast
    paint(P, sym([(0.0, 1.638), (0.05, 1.632), (0.10, 1.63), (0.125, 1.64), (0.12, 1.6), (0.0, 1.588)]), p, **MK)
    # the belly: two plates, one lapped under the other
    for k, (y0, y1, w) in enumerate(((1.556, 1.462, 0.142), (1.468, 1.372, 0.128))):
        for when, sc in ((OPEN, 1), (ROBE, 0.62)):
            o = sym([(0.0, y0), (w * 0.9 * sc, y0 + 0.004), (w * sc, y0 - 0.02), (w * 0.93 * sc, y1 + 0.012), (0.0, y1)]); nm = f'ab{"in" if sc < 1 else ""}{"ab"[k]}'
            pl(W, nm, shell(o, FM, lift=0.05, thick=0.016, skirt=0.03, bevel=0.007, crown=0.004, ds=0.02, r=0.012), when, weight=waistw, ink=0.85)
            A = Lay(W + nm); a = A.front(1); bordered(A, o, FM, 0.013, 0.012)
            for z in (-1, 1): groove(A, line(a, (0.055 * sc * z, y0 - 0.014), (0.05 * sc * z, y1 + 0.014), 6), w=0.0042)
    # the back: one plate, a raised spine down it, and the wheel between the shoulders
    BK = [(0.0, 1.905), (0.12, 1.905), (0.178, 1.83), (0.19, 1.70), (0.165, 1.6), (0.10, 1.545), (0.0, 1.535)]
    pl(W, 'back', shell(sym(BK), BM, lift=0.03, thick=0.02, bevel=0.01, crown=0.012, ds=0.022, r=0.02), OPEN, ink=0.95)
    D = Lay('cloneback'); q = D.front(-1); bordered(D, sym(BK), BM, 0.02, 0.02)
    patch(D, sym([(0.0, 1.69), (0.045, 1.69), (0.062, 1.665), (0.05, 1.565), (0.0, 1.56)]), q, thick=0.009, bevel=0.004, tone=1.04)
    for k in range(3): groove(D, line(q, (-0.032, 1.655 - k * 0.026), (0.032, 1.655 - k * 0.026), 5), w=0.006, tone=0.28)
    cog(D, q, 0, 1.79, 0.062)
    for z in (-1, 1):
        for u, v in ((0.115, 1.884), (0.168, 1.80), (0.172, 1.69), (0.09, 1.57)): rivet(D, q(u * z, v), r=0.0058)
        paint(D, flip([(0.092, 1.735), (0.166, 1.75), (0.168, 1.718), (0.092, 1.702)], z), q, **MK)
    yokes(W); girths(W, 1.625)
    BL_ = [(-0.118, -0.075, 0.04), (0.0, -0.1, 0.07), (0.118, -0.075, 0.04), (0.142, 0.02, 0.05), (0.104, 0.13, 0.06), (-0.104, 0.13, 0.06), (-0.142, 0.02, 0.05)]
    for s, x in SIDES:
        off = BARE if s == 'L' else OPEN
        G, m, g = dome(W, s, x, 'bell', BL_, when=off, crown=0.005); bordered(G, BL_, m, 0.017, 0.03)
        paint(G, [(-0.118, -0.03), (0, -0.05), (0.118, -0.03), (0.122, 0.006), (0, -0.012), (-0.122, 0.006)], g, **MK)
        for u, v in ((-0.104, -0.055), (0.104, -0.055), (-0.055, -0.076), (0.055, -0.076)): rivet(G, g(u, v), r=0.0055)
        # the upper arm's own plate, under the bell
        U = K.UPPER[s]; um = over(U, Skin(TUNIC), (0.35, 0.95), R=0.085, wide=1.0); o = [(-0.075, 0.172), (0.0, 0.16), (0.075, 0.172), (0.07, 0.262), (0.0, 0.276), (-0.07, 0.262)]
        pl(W, 'bicep' + s, shell(o, um, lift=0.004, thick=0.014, bevel=0.007, crown=0.003, ds=0.019, r=0.014), off, weight={f'arm{s}.up2': 0.5, f'arm{s}.sh': 0.5}, ink=0.8)
        B_ = Lay(f'clonebicep{s}'); b = lambda u, v: B_.near(um(u, v)[0] + um(u, v)[1] * 0.018)[0]; bordered(B_, o, um, 0.012, 0.014)
        paint(B_, [(-0.066, 0.226), (0.066, 0.226), (0.065, 0.244), (-0.065, 0.244)], b, **MK)
        o = [(-0.088, 0.118), (0.0, 0.106), (0.088, 0.118), (0.074, 0.262), (0.0, 0.28), (-0.074, 0.262)]
        V, vm, v_ = gauntlet(W, s, x, o); bordered(V, o, vm, 0.012, 0.012); patch(V, [(-0.022, 0.14), (0.022, 0.14), (0.018, 0.205), (-0.018, 0.205)], v_, thick=0.006, ds=0.012, r=0.005)
        for k in range(3): groove(V, line(v_, (-0.012, 0.155 + k * 0.016), (0.012, 0.155 + k * 0.016), 4), w=0.004, tone=0.28)
        paint(V, [(-0.074, 0.224), (0.074, 0.224), (0.071, 0.244), (-0.071, 0.244)], v_, **MK)
        o = [(-0.072, 0.105), (0.0, 0.088), (0.072, 0.105), (0.076, 0.2), (0.056, 0.345), (0.0, 0.365), (-0.056, 0.345), (-0.076, 0.2)]
        S_, sm, sf = greave(W, s, x, o, 0.004); bordered(S_, o, sm, 0.013, 0.014); paint(S_, [(-0.064, 0.128), (0.064, 0.128), (0.065, 0.15), (-0.065, 0.15)], sf, **MK)
        for u, v in ((-0.058, 0.2), (0.058, 0.2), (-0.045, 0.325), (0.045, 0.325)): rivet(S_, sf(u, v), r=0.005)
        straps(W, s, (0.36, 0.68))

# ================= THE SIEGE PLATE =================
def siege():
    W = 'siege'
    # the breast: three plates lapped like shingles, each drawn to a point, the highest the proudest
    T = [([(0.0, 1.812), (0.05, 1.83), (0.105, 1.89), (0.168, 1.88), (0.194, 1.8), (0.192, 1.752), (0.1, 1.728), (0.0, 1.69)], 0.038, 0.018),
         ([(0.0, 1.735), (0.1, 1.765), (0.192, 1.775), (0.194, 1.672), (0.1, 1.644), (0.0, 1.606)], 0.033, 0.018),
         ([(0.0, 1.65), (0.1, 1.68), (0.186, 1.69), (0.18, 1.6), (0.1, 1.566), (0.0, 1.53)], 0.030, 0.016)]
    for k, (o, lift, th) in enumerate(T):
        n = f'chest{"abc"[k]}'; pl(W, n, shell(sym(o), FM, lift=lift, thick=th, bevel=0.008, crown=0.006 if k else 0.008, ds=0.021, r=0.01, height=lambda u, v: 0.007 * bump(u, 0, 0.012)), ink=0.95)
        P = Lay(W + n); p = P.front(1); low = o[-3:]
        e = [(-low[0][0] * 0.95, low[0][1] + 0.016), (-low[1][0], low[1][1] + 0.015), (0, low[2][1] + 0.019), (low[1][0], low[1][1] + 0.015), (low[0][0] * 0.95, low[0][1] + 0.016)]
        groove(P, draw(p, *e, soft=False), w=0.0045)
        for z in (-1, 1): rivet(P, p(low[0][0] * 0.88 * z, low[0][1] + 0.034), r=0.0062); rivet(P, p(low[1][0] * z, low[1][1] + 0.03), r=0.0052)
        if k == 0:
            for z in (-1, 1): paint(P, flip([(0.03, 1.735), (0.1, 1.762), (0.178, 1.785), (0.178, 1.812), (0.1, 1.79), (0.03, 1.762)], z), p, **MK)
            star = [(0, 0.03), (0.0045, 0.006), (0.017, 0), (0.0045, -0.006), (0, -0.03), (-0.0045, -0.006), (-0.017, 0), (-0.0045, 0.006)]
            paint(P, [(u, v + 1.763) for u, v in star], p, off=0.0026, ds=0.01, r=0.001, tone=1.15, mat='trim')
    # the throat: a collar of plate, low before the chin and high behind, clear of the neck as it turns
    n, m = 36, 7; M = Mesh(); R = []
    for i in range(n + 1):
        a = lerp(0.62, math.tau - 0.62, i / n); f = 0.5 - 0.5 * math.cos(a); d = Vector((math.sin(a), 0, math.cos(a))); row = []
        lo, hi = lerp(1.90, 1.945, f), lerp(1.945, 2.035, smooth(0.05, 0.8, f)); rx, rz = 0.137, 0.128
        for k in range(m):
            v = k / (m - 1); r = 1.14 - 0.14 * smooth(0.15, 0.9, v) + 0.09 * smooth(0.75, 1, v)
            row.append(M.vert((d.x * rx * r, lerp(lo, hi, v), d.z * rz * r - 0.018), (0.8, 0.95, 1, 1, 1, 1.12, 1.3)[k]))
        R.append(row)
    for a, b in zip(R, R[1:]): M.bridge(a, b, closed=False)
    push = []      # (stood off the tunic's own collar, wherever that comes further out)
    for p in M.v:
        o = Vector((0, p.y, -0.018)); d = p - o; r = d.length; d.normalize(); h = CHEST.bvh.ray_cast(o + d * (r + 0.035), -d, 0.05)[0]; push.append(max(0, (h - o).length + 0.012 - r) if h is not None else 0)
    push = [max(b for q, b in zip(M.v, push) if (q - p).length < 0.035) for p in M.v]; push = [sum(c) / len(c) for p in M.v for c in [[b for q, b in zip(M.v, push) if (q - p).length < 0.03]]]
    M.v = [p + Vector((p.x, 0, p.z + 0.018)).normalized() * b for p, b in zip(M.v, push)]
    c = M.f[(n // 2) * (m - 1) + 2]
    if (M.v[c[1]] - M.v[c[0]]).cross(M.v[c[2]] - M.v[c[0]]).z > 0: M.f = [tuple(reversed(f)) for f in M.f]
    O, WT = thicken(M, [{'chest': 1}] * len(M.v), 0.009, 0.5); collar_ = BARE + '&!head-hood&!neck-scarf+veil'
    pl(W, 'throat', O, collar_, W=WT, ink=0.8); C = Lay('siegethroat')
    edge = [C.near(M.v[r[5]] + Vector((M.v[r[5]].x, 0, M.v[r[5]].z)).normalized() * 0.01)[0] for r in R[1:-1]]; groove(C, edge, w=0.004)
    # the back, in two, and a guard down the spine
    BT = [([(0.0, 1.9), (0.125, 1.905), (0.182, 1.82), (0.19, 1.73), (0.1, 1.7), (0.0, 1.665)], 0.034, 0.02), ([(0.0, 1.71), (0.1, 1.74), (0.19, 1.755), (0.18, 1.61), (0.1, 1.57), (0.0, 1.53)], 0.026, 0.018)]
    for k, (o, lift, th) in enumerate(BT):
        n = f'back{"ab"[k]}'; pl(W, n, shell(sym(o), BM, lift=lift, thick=th, bevel=0.009, crown=0.008, ds=0.023, r=0.014), OPEN, ink=0.95); D = Lay(W + n); q = D.front(-1); bordered(D, sym(o), BM, 0.017, 0.014)
        ys = (1.875, 1.70) if k == 0 else (1.655, 1.56); patch(D, sym([(0, ys[0]), (0.022, ys[0]), (0.03, (ys[0] + ys[1]) / 2), (0.02, ys[1]), (0, ys[1] - 0.012)]), q, thick=0.012, bevel=0.005, tone=1.05)
        for z in (-1, 1):
            if k == 0:
                paint(D, flip([(0.045, 1.74), (0.1, 1.757), (0.17, 1.772), (0.17, 1.80), (0.1, 1.785), (0.045, 1.768)], z), q, **MK)
                for j in range(3): groove(D, line(q, (0.07 * z, 1.865 - j * 0.02), (0.13 * z, 1.87 - j * 0.02), 6), w=0.006, tone=0.28)
            rivet(D, q(0.165 * z, 1.75 if k == 0 else 1.64), r=0.006)
    yokes(W); girths(W, 1.62, 0.02)
    TOPS = [(-0.128, -0.05, 0.03), (0.0, -0.068, 0.06), (0.128, -0.05, 0.03), (0.152, 0.03, 0.04), (0.112, 0.15, 0.04), (-0.112, 0.15, 0.04), (-0.152, 0.03, 0.04)]
    LM = [[(-0.12, -0.112, 0.02), (0.0, -0.132, 0.05), (0.12, -0.112, 0.02), (0.126, -0.03), (-0.126, -0.03)], [(-0.106, -0.17, 0.02), (0.0, -0.188, 0.05), (0.106, -0.17, 0.02), (0.112, -0.095), (-0.112, -0.095)], [(-0.092, -0.224, 0.02), (0.0, -0.24, 0.05), (0.092, -0.224, 0.02), (0.098, -0.155), (-0.098, -0.155)]]
    for s, x in SIDES:
        off = BARE if s == 'L' else OPEN; big = (0.132, 0.112, 0.134)
        G, m1, g = dome(W, s, x, 'bell', TOPS, r=big, when=off, crown=0.006, thick=0.02, bevel=0.01); bordered(G, TOPS, m1, 0.02, 0.02)
        paint(G, [(-0.02, -0.046), (0.02, -0.046), (0.026, 0.125), (-0.026, 0.125)], g, **MK)
        for u, v in ((-0.116, -0.03), (0.116, -0.03), (-0.13, 0.05), (0.13, 0.05), (-0.06, -0.04), (0.06, -0.04)): rivet(G, g(u, v), r=0.0064)
        # the raised guard: a fin standing along the bell's inner edge, against a cut at the neck
        fin = Mesh(); rows = []
        for i in range(19):
            u = lerp(-0.098, 0.098, i / 18); q, nn = m1(u, 0.118); base_ = Vector(q) + Vector(nn) * 0.016; up = (Vector((0.35 * x, 1, 0))).normalized(); h = 0.036 * smooth(0, 0.3, 1 - abs(u) / 0.1) + 0.003; out = Vector((x, 0, 0))
            rows.append(fin.ring([base_ - out * 0.006, base_ - out * 0.006 + up * h, base_ + up * (h + 0.004), base_ + out * 0.006 + up * h, base_ + out * 0.007], 1.0)); fin.s[rows[-1][2]] = 1.35
        for a, b in zip(rows, rows[1:]): fin.bridge(a, b)
        fin.cap(rows[0], True); fin.cap(rows[-1]); pl(W, 'fin' + s, fin.outward(), off, weight={f'arm{s}.up1': 0.4, f'arm{s}.shm': 0.6}, ink=0.8)
        for k, o in enumerate(LM):
            gg = (0.129, 0.124, 0.119)[k]; w = {f'arm{s}.up1': 0.62 + 0.12 * k, f'arm{s}.shm': 0.38 - 0.12 * k}
            N_, m2, f2 = dome(W, s, x, f'lame{"abc"[k]}', o, r=(gg, 0.1, gg + 0.004), off=(-0.036, -0.004), lift=0.0, thick=0.014, bevel=0.006, crown=0.001, when=off, weight=w); lo = o[0][1] + 0.017
            groove(N_, draw(f2, (o[0][0] * 0.92, lo), (0, lo - 0.018), (-o[0][0] * 0.92, lo)), w=0.0042)
            for u in (-0.095, 0.095): rivet(N_, f2(u * (1 - 0.12 * k), lo + 0.018), r=0.0052)
        for nm, o, lift in (('arma', [(-0.082, 0.112), (0.0, 0.088), (0.082, 0.112), (0.078, 0.2), (0.0, 0.216), (-0.078, 0.2)], 0.012), ('armb', [(-0.074, 0.186), (0.074, 0.186), (0.066, 0.264), (0.0, 0.282), (-0.066, 0.264)], 0.004)):
            V, vm, v_ = gauntlet(W, s, x, o, nm, lift, height=lambda u, v: 0.006 * bump(u, 0, 0.01)); bordered(V, o, vm, 0.012, 0.012)
            if nm == 'arma': paint(V, [(-0.066, 0.126), (0.0, 0.108), (0.066, 0.126), (0.066, 0.146), (0.0, 0.128), (-0.066, 0.146)], v_, **MK)
            for u in (-0.05, 0.05): rivet(V, v_(u, 0.18 if nm == 'arma' else 0.245), r=0.0048)
        o = [(-0.074, 0.11), (-0.03, 0.09), (0.0, 0.07), (0.03, 0.09), (0.074, 0.11), (0.078, 0.2), (0.058, 0.35), (0.0, 0.375), (-0.058, 0.35), (-0.078, 0.2)]
        S_, sm, sf = greave(W, s, x, o, 0.011); bordered(S_, o, sm, 0.013, 0.014)
        for z in (-1, 1): paint(S_, flip([(0.018, 0.12), (0.062, 0.135), (0.063, 0.158), (0.018, 0.143)], z), sf, **MK)
        for u, v in ((-0.06, 0.2), (0.06, 0.2), (-0.047, 0.33), (0.047, 0.33)): rivet(S_, sf(u, v), r=0.0055)
        straps(W, s, (0.36, 0.68))

# ================= THE HALF PLATE =================
def half():
    W = 'half'
    # over the heart (his left, the rig's -x), its edge running on a slant to his right side
    HP = [(-0.004, 1.795), (-0.055, 1.835), (-0.115, 1.888), (-0.165, 1.876), (-0.192, 1.8), (-0.196, 1.69), (-0.176, 1.61), (-0.11, 1.572), (-0.03, 1.59), (0.04, 1.645), (0.082, 1.715), (0.06, 1.765)]
    pl(W, 'chest', shell(HP, FM, lift=0.03, thick=0.022, bevel=0.01, crown=0.014, ds=0.021, r=0.02), ink=0.95)
    P = Lay('halfchest'); p = P.front(1); bordered(P, HP, FM, 0.02, 0.02)
    paint(P, [(-0.166, 1.70), (-0.148, 1.65), (0.044, 1.752), (0.03, 1.768), (0.0, 1.775)], p, **MK)      # a sash of paint on the slant
    paint(P, [(-0.142, 1.632), (-0.118, 1.61), (0.055, 1.703), (0.052, 1.728)], p, **MK)
    for u, v in ((-0.115, 1.866), (-0.172, 1.80), (-0.174, 1.69), (-0.11, 1.594), (0.02, 1.655), (0.058, 1.71)): rivet(P, p(u, v), r=0.0058)
    CC = Vector((-0.112, 1.79))
    for o in (star, wing, mirror(wing)): paint(P, [(a + CC.x, b + CC.y) for a, b in o], p, off=0.0026, ds=0.01, r=0.0012, tone=1.15, mat='trim')
    HB = [(-0.02, 1.895), (-0.13, 1.905), (-0.18, 1.82), (-0.188, 1.7), (-0.15, 1.61), (-0.07, 1.585), (0.0, 1.65), (0.02, 1.75)]
    pl(W, 'back', shell(HB, BM, lift=0.03, thick=0.02, bevel=0.01, crown=0.013, ds=0.023, r=0.02), OPEN, ink=0.95)
    D = Lay('halfback'); q = D.front(-1); bordered(D, HB, BM, 0.02, 0.02)
    for k in range(3): groove(D, line(q, (-0.07, 1.855 - k * 0.022), (-0.14, 1.862 - k * 0.022), 6), w=0.006, tone=0.28)
    paint(D, [(-0.168, 1.745), (-0.162, 1.70), (-0.01, 1.735), (-0.002, 1.772)], q, **MK)
    for u, v in ((-0.04, 1.876), (-0.165, 1.81), (-0.168, 1.69), (-0.075, 1.608)): rivet(D, q(u, v), r=0.0058)
    # the straps: over his left shoulder, and from the plate round his right side to the back
    s, x = 'L', -1
    file(f'jedi__leather__halfyoke__{tag(W, OPEN)}', strap(CHEST, [(0.118 * x, 1.86, 0.13), (0.128 * x, 1.93, 0.075), (0.132 * x, 1.965, 0.0), (0.128 * x, 1.94, -0.07), (0.115 * x, 1.86, -0.13)], 0.028, thick=0.011, lift=0.004, cols=4, tone=1.4, ease=8), ink=0.6)
    for k, path in enumerate(([(0.045, 1.71, 0.19), (0.1, 1.655, 0.16), (0.165, 1.585, 0.09), (0.19, 1.555, 0.0), (0.165, 1.57, -0.08), (0.09, 1.62, -0.14), (-0.01, 1.69, -0.15)], [(-0.02, 1.61, 0.19), (0.08, 1.5, 0.15), (0.15, 1.43, 0.07), (0.17, 1.41, 0.0), (0.145, 1.43, -0.07), (0.07, 1.52, -0.12), (-0.04, 1.62, -0.14)])):
        file(f'jedi__leather__halfstrap{"ab"[k]}__{tag(W, BARE)}', proud(strap(RIBCAGE, path, 0.019, thick=0.011, lift=0.008, cols=4, tone=1.45, ease=14)), weight=clothw, ink=0.6); H = Lay(own=[PIECES[-1]])
        for e in strap_edges(PIECES[-1], 4, 0.17): stitch(H, e, tone=0.5, mat='tunic', w=0.0026)
        e0, e1 = strap_edges(PIECES[-1], 4, 0.17); i = 5; c, nn, _ = H.near((e0[i] + e1[i]) / 2 + Vector((0.01, 0, 0.02))); d = (e0[i + 1] + e1[i + 1] - e0[i - 1] - e1[i - 1]); d = (d - nn * d.dot(nn)).normalized(); u = d.cross(nn)
        file(f'jedi__trim__halfbuckle{"ab"[k]}__{tag(W, BARE)}', box((0, 0, 0), (0.05, 0.034, 0.011), 0.004, 1.1).moved(lambda p: c + nn * (0.005 + p.z) + u * p.x + d * p.y), weight=clothw(c), ink=0.35)
    # the one shoulder: a deep bell and two lames, the bell's rim in the paint
    BL_ = [(-0.122, -0.06, 0.03), (0.0, -0.086, 0.05), (0.122, -0.06, 0.03), (0.15, 0.03, 0.04), (0.116, 0.148, 0.05), (-0.116, 0.148, 0.05), (-0.15, 0.03, 0.04)]
    G, m1, g = dome(W, s, x, 'bell', BL_, r=(0.127, 0.108, 0.129), when=BARE, crown=0.005, thick=0.019); bordered(G, BL_, m1, 0.02, 0.02)
    paint(G, [(-0.112, -0.02), (0, -0.044), (0.112, -0.02), (0.126, 0.02), (0, -0.004), (-0.126, 0.02)], g, **MK); cog(G, g, 0, 0.065, 0.036)
    for u, v in ((-0.108, -0.042), (0.108, -0.042), (-0.055, -0.062), (0.055, -0.062)): rivet(G, g(u, v), r=0.006)
    for k, o in enumerate([[(-0.114, -0.122, 0.02), (0.0, -0.145, 0.05), (0.114, -0.122, 0.02), (0.12, -0.045), (-0.12, -0.045)], [(-0.1, -0.18, 0.02), (0.0, -0.2, 0.05), (0.1, -0.18, 0.02), (0.106, -0.108), (-0.106, -0.108)]]):
        gg = (0.123, 0.118)[k]; N_, m2, f2 = dome(W, s, x, f'lame{"ab"[k]}', o, r=(gg, 0.1, gg + 0.004), off=(-0.036, -0.004), lift=0.0, thick=0.013, bevel=0.006, crown=0.001, when=BARE, weight={'armL.up1': 0.66 + 0.1 * k, 'armL.shm': 0.34 - 0.1 * k}); lo = o[0][1] + 0.017
        groove(N_, draw(f2, (o[0][0] * 0.92, lo), (0, lo - 0.02), (-o[0][0] * 0.92, lo)), w=0.0042)
        for u in (-0.09, 0.09): rivet(N_, f2(u * (1 - 0.12 * k), lo + 0.018), r=0.0052)
    o = [(-0.084, 0.116), (0.0, 0.098), (0.084, 0.116), (0.072, 0.262), (0.0, 0.282), (-0.072, 0.262)]
    V, vm, v_ = gauntlet(W, s, x, o, height=lambda u, v: 0.005 * bump(u, 0, 0.01)); bordered(V, o, vm, 0.012, 0.012)
    paint(V, [(-0.07, 0.146), (0.0, 0.13), (0.07, 0.146), (0.069, 0.168), (0.0, 0.152), (-0.069, 0.168)], v_, **MK)
    for u, v in ((-0.056, 0.2), (0.056, 0.2), (-0.05, 0.246), (0.05, 0.246)): rivet(V, v_(u, v), r=0.0048)

SETS_ = {'clone': clone, 'siege': siege, 'half': half}
def build(only=''):
    """model them; {which: its pieces}"""
    got = {}
    for n, fn in SETS_.items():
        if only and n not in only.split(','): continue
        k = len(PIECES); fn(); flush(n); got[n] = PIECES[k:]
    return got

if __name__ == '__main__':
    GOT = build(os.environ.get('ONLY', '')); NEW = [q for g in GOT.values() for q in g]
    for g in GOT.values(): PIECES[:] = CLOTH + g; bake_shadow(reach=0.08, rays=22, floor=0.58, only=g)      # (each in its own light: only one is worn)
    PIECES[:] = NEW
    export(os.environ.get('OUT') or os.path.join(MODEL, 'hero-armour-jedi.glb'))
