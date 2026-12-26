# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE FINE WORK ON THE TROOPER (../detail.py says how each kind is drawn): panel lines, bolts, clasps and vents on the
# plates, treads and caps on the boots, and a ribbed bodysuit where it shows: the neck, the elbows, the flanks, the knees.
# Drawn on the finished plates, whichever kit they belong to, before the buckets are fitted.
import numpy as np
import detail as D
from detail import *
import kit

LINE = dict(tone=0.42, lip=0)
def on(*names, limb=None):
    """a finished plate as something to draw on"""
    own = []
    for p in kit.PIECES:
        if p.name.split('__')[2] in names and not p.film:
            M = Mesh(); M.v = [Vector(v) for v in p.v]; M.f = [tuple(f) for f in p.f]; M.s = [1.0] * len(M.v); own.append(dict(name=p.name, M=M, W=p.weight(p.v)))
    if not own: raise KeyError(names)
    return Lay(own=own, limb=limb)
def flush_kit(label):
    k = 0; tris = 0
    for (hero, mat, tags, kind, ink), (M, W) in D.STORE.items():
        if kind == 'part': M.outward()
        p = kit.Piece(); p.name, p.film, p.line = f'{hero}__{mat}__{label}{k}__{tags}', kind == 'film', ink
        p.v = np.array([v[:] for v in M.v]); p.f = [list(f) for f in M.f]; N = np.zeros((len(M.v), 3))
        for f in p.f: N[f] += np.cross(p.v[f[1]] - p.v[f[0]], p.v[f[2]] - p.v[f[0]])
        p.n = N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]; p.shade = np.array(M.s) * 0.5; p.weight = lambda P, W=W: W
        kit.PIECES.append(p); k += 1; tris += sum(len(f) - 2 for f in p.f)
    D.STORE.clear(); print('DETAIL', k, 'pieces,', tris, 'triangles')
def arc(f, a0, a1, t, n=16, dip=0.0): return [f(lerp(a0, a1, i / n), t + dip * math.sin(math.pi * i / n)) for i in range(n + 1)]
def hoop(f, t, n=30): return [f(i / n * math.tau, t) for i in range(n)]
def slots(P, f, u, v, n, w, dv, **kw):
    for i in range(n): groove(P, line(f, (u - w / 2, v - i * dv), (u + w / 2, v - i * dv), 5), w=0.0058, tone=0.3, lip=0, **kw)

def trunk():
    P = on('chest'); f = P.front(1)
    for x in (1, -1):
        groove(P, draw(f, (0.055 * x, 1.862), (0.075 * x, 1.83), (0.13 * x, 1.815), (0.172 * x, 1.79)), **LINE)
        for u, v in ((0.092, 1.6), (0.14, 1.6), (0.168, 1.66), (0.176, 1.74)): rivet(P, f(u * x, v), r=0.0055, tone=0.85)
        groove(P, draw(f, (0.02 * x, 1.63), (0.066 * x, 1.63), (0.08 * x, 1.6), soft=False), **LINE)
    m = lambda u, v: f(-0.105 + u, 1.745 + v)      # (a socket on his left breast, where the med pack plugs in)
    patch(P, [(-0.028, -0.016), (0.028, -0.016), (0.028, 0.016), (-0.028, 0.016)], m, thick=0.005, r=0.005, ds=0.012, ink=0.25)
    for u in (-0.014, 0.0, 0.014): q = m(u, 0); rivet(P, q, r=0.0042, h=0.0075, mat='grey', tone=1.3)
    K = on('back'); b = K.front(-1)
    for x in (1, -1):
        groove(K, draw(b, (0.1 * x, 1.9), (0.105 * x, 1.79), (0.105 * x, 1.66), (0.06 * x, 1.6), soft=False), **LINE); groove(K, draw(b, (0.105 * x, 1.74), (0.178 * x, 1.74)), **LINE)
        for u, v in ((0.13, 1.88), (0.165, 1.79), (0.17, 1.7), (0.14, 1.6)): rivet(K, b(u * x, v), r=0.0055, tone=0.85)
        slots(K, b, 0.14 * x, 1.715, 3, 0.036, 0.016)
    G = on('belly'); g = G.front(1)
    for x in (1, -1):
        for u, v in ((0.062, 1.572), (0.12, 1.54), (0.126, 1.48), (0.106, 1.36)): rivet(G, g(u * x, v), r=0.005, tone=0.85)
        slots(G, g, 0.088 * x, 1.462, 3, 0.03, 0.013)
    patch(G, [(-0.03, 1.36), (0.03, 1.36), (0.034, 1.44), (-0.034, 1.44)], g, thick=0.0045, r=0.006, ds=0.014, ink=0.25)
    Y = on('kidney'); y = Y.front(-1)
    for x in (1, -1):
        for u, v in ((0.105, 1.515), (0.13, 1.45), (0.112, 1.362)): rivet(Y, y(u * x, v), r=0.005, tone=0.85)
        slots(Y, y, 0.06 * x, 1.405, 3, 0.05, 0.015)
    B = on('belt'); w = B.waist()
    for d in range(-150, 181, 30):
        for v in (1.217, 1.281): rivet(B, w(math.radians(d), v), r=0.0042, h=0.0026, tone=0.85, n=6)
    patch(B, [(-0.036, 1.216), (0.036, 1.216), (0.036, 1.282), (-0.036, 1.282)], B.front(1), thick=0.007, r=0.007, ds=0.014, ink=0.35)
    q = B.front(1); groove(B, [q(u, v) for u, v in ((-0.024, 1.229), (0.024, 1.229), (0.024, 1.269), (-0.024, 1.269))], closed=True, w=0.0036, up=0.009, ds=0.008, **LINE); rivet(B, q(0, 1.249), r=0.009, h=0.013, mat='grey', tone=1.2)
    H = on('hipbox')
    for x in (1, -1):
        s_ = lambda z, v: (H.cast((0.6 * x, v, z), (-x, 0, 0), 0.8) or H.near((0.17 * x, v, z)))[0]
        for z in (-0.026, 0.026):
            for v in (1.195, 1.275): rivet(H, s_(z, v), r=0.0042, h=0.0026, n=6, tone=0.85)
        groove(H, line(s_, (-0.03, 1.213), (0.03, 1.213), 5), **LINE)
    C = on('cod'); c = C.front(1); groove(C, draw(c, (-0.072, 1.17), (-0.066, 1.12), (-0.036, 1.05), (-0.018, 1.0), (0.018, 1.0), (0.036, 1.05), (0.066, 1.12), (0.072, 1.17), soft=False), **LINE)
    for u, v in ((-0.082, 1.178), (0.082, 1.178), (0, 0.988)): rivet(C, c(u, v), r=0.0048, tone=0.85)
    S = on('seat'); s = S.front(-1); groove(S, line(s, (0, 1.02), (0, 1.18), 10), **LINE)
    for x in (1, -1): groove(S, draw(s, (0.02 * x, 1.05), (0.07 * x, 1.06), (0.12 * x, 1.12)), **LINE); rivet(S, s(0.115 * x, 1.165), r=0.005, tone=0.85); rivet(S, s(0.055 * x, 1.022), r=0.005, tone=0.85)

def arms():
    for s, x in SIDES:
        U, A = UPPER[s], ARM[s]; o = math.pi / 2
        B = on(f'bell{s}'); c = JOINT[f'arm{s}.sh']
        def f(a, v): d = Vector((math.sin(a) * x, 0, math.cos(a))); p = Vector((c.x, v, 0)); h = B.cast(p + d * 0.4, -d, 0.4); return (h or B.near(p + d * 0.1))[0]
        for a in (0.35, 1.05, 2.1, 2.8): rivet(B, f(a, 1.79 - 0.018 * math.sin(a)), r=0.0055, tone=0.85)
        groove(B, [f(a, 1.915 - 0.004 * math.sin(a)) for a in [lerp(-0.2, math.pi + 0.2, i / 24) for i in range(25)]], **LINE)
        for a in (0.62, math.pi - 0.62): groove(B, line(f, (a, 1.825), (a, 1.91), 8), **LINE)
        # the upper arm: a band round each rim, a clasp behind
        P = on(f'bicep{s}'); r = P.round(U)
        for t in (0.52, 0.74): groove(P, hoop(r, t), closed=True, w=0.004, **LINE)
        for a in (0.5, 2.6, -1.2): rivet(P, r(a, 0.495), r=0.0046, n=6, tone=0.85); rivet(P, r(a, 0.765), r=0.0046, n=6, tone=0.85)
        patch(P, [(-0.016, 0.56 * U.L), (0.016, 0.56 * U.L), (0.016, 0.7 * U.L), (-0.016, 0.7 * U.L)], lambda u, v: r(math.pi + u / 0.075, v / U.L), thick=0.006, r=0.004, ds=0.012, ink=0.25); groove(P, line(lambda u, v: r(math.pi + u / 0.075, v), (-0.011, 0.63), (0.011, 0.63), 3), up=0.008, w=0.005, **LINE)
        G = on(f'gauntlet{s}'); g = G.round(A)
        for a in (0.45, 1.0, 2.9, -2.4): rivet(G, g(a, 0.9), r=0.0046, n=6, tone=0.85)
        for a in (-0.7, math.pi): groove(G, line(g, (a, 0.3), (a, 0.8)), **LINE)
        for i in range(4): groove(G, line(g, (-1.75, 0.42 + i * 0.05), (-1.1, 0.42 + i * 0.05), 6), w=0.0055, tone=0.3, lip=0)
        for a in (-0.35, -2.6): rivet(G, g(a, 0.34), r=0.005, tone=0.85)
        H = on(f'hand{s}'); c2 = sum(H.v, Vector()) / len(H.v)
        for z in (-0.024, 0.024):
            for v in (-0.028, 0.024): rivet(H, H.near(c2 + Vector((0.03 * x, v, z)))[0], r=0.0036, h=0.002, n=6, tone=0.85)
        for n_, t0, t1 in ((f'kgauntlet{s}', 0.3, 0.74),):
            Q = on(n_); q = Q.round(A)
            for a in (-0.6, math.pi): groove(Q, line(q, (a, t0), (a, t1)), **LINE)
            for a in (0.35, 2.8, -0.9, -2.3): rivet(Q, q(a, 0.77), r=0.005, tone=0.85)
        Q = on(f'kforeplate{s}'); q = Q.round(A)
        for a, t in ((1.1, 0.27), (2.05, 0.25), (1.12, 0.7), (2.0, 0.7)): rivet(Q, q(a, t), r=0.005, tone=0.85)
    P = on('pauldron'); c = JOINT['armL.sh']
    for k in range(7):
        a = lerp(-0.1, math.pi + 0.1, k / 6); d = Vector((-math.sin(a), 0, math.cos(a))); q = P.cast(Vector((c.x, 1.93, 0)) + d * 0.4, -d, 0.4)
        if q: rivet(P, q[0], r=0.006, tone=1.2)

def legs():
    for s, x in SIDES:
        Q, L = THIGH[s], SHIN[s]; o = math.pi / 2
        T = on(f'thigh{s}'); t = T.round(Q)
        groove(T, draw(t, (-0.42, 0.7), (-0.42, 0.34), (0.0, 0.2), (0.7, 0.16)), **LINE)
        for a, v in ((-0.7, 0.24), (0.9, 0.14), (2.35, 0.24), (2.4, 0.7), (1.2, 0.79), (-0.6, 0.77)): rivet(T, t(a, v), r=0.0055, tone=0.85)
        # a hard case on the outside of the thigh, its lid and two clasps
        m = lambda u, v: t(o + 0.16 + u / 0.095, v / Q.L)
        patch(T, [(-0.03, 0.17), (0.03, 0.17), (0.028, 0.285), (-0.028, 0.285)], m, thick=0.014, bevel=0.005, r=0.008, ds=0.016, ink=0.4); groove(T, line(m, (-0.024, 0.205), (0.024, 0.205), 5), up=0.0162, **LINE)
        for u in (-0.013, 0.013): patch(T, [(u - 0.005, 0.196), (u + 0.005, 0.196), (u + 0.005, 0.217), (u - 0.005, 0.217)], m, lift=0.0145, thick=0.004, bevel=0.0015, r=0.002, ds=0.01, mat='grey', ink=0, tone=1.2)
        for n in (f'knee{s}',):
            for own in ([p for p in kit.PIECES if p.name.split('__')[2] == n]):
                M = Mesh(); M.v = [Vector(v) for v in own.v]; M.f = [tuple(z) for z in own.f]; M.s = [1.0] * len(M.v); K_ = Lay(own=[dict(name=own.name, M=M, W=own.weight(own.v))]); c = JOINT[f'leg{s}.knee']
                k = lambda a, v: (K_.cast(c + Vector((math.sin(a) * 0.4 * x, v, math.cos(a) * 0.4)), Vector((-math.sin(a) * x, 0, -math.cos(a))), 0.4) or K_.near(c + Vector((0, v, 0.1))))[0]
                for a in (-0.85, 0.85): rivet(K_, k(a, 0.0), r=0.0058, tone=0.85)
                groove(K_, draw(k, (-0.45, 0.052), (0, 0.06), (0.45, 0.052)), **LINE)
        G = on(f'greave{s}'); g = G.round(L)
        for a in (-0.62, -o): groove(G, line(g, (a, 0.24), (a, 0.86)), **LINE)
        groove(G, hoop(g, 0.855), closed=True, w=0.004, **LINE)
        for a in (0.4, 1.4, 2.5, -2.5, -1.2, -0.35): rivet(G, g(a, 0.878), r=0.0046, n=6, tone=0.85)
        for v in (0.3, 0.68):      # (the clasps that shut it, on the inside of the calf)
            patch(G, [(-0.02, v * L.L - 0.013), (0.02, v * L.L - 0.013), (0.02, v * L.L + 0.013), (-0.02, v * L.L + 0.013)], lambda u, w, a=-o: g(a + u / 0.075, w / L.L), thick=0.006, r=0.004, ds=0.012, ink=0.25); rivet(G, g(-o, v), r=0.0045, h=0.0095, mat='grey', tone=1.3)
        for i in range(3): groove(G, line(g, (math.pi - 0.3, 0.6 + i * 0.045), (math.pi + 0.3, 0.6 + i * 0.045), 6), w=0.0055, tone=0.3, lip=0)
        B = on(f'shoe{s}'); cx = JOINT[f'leg{s}.ank'].x + 0.004 * x
        over = lambda z, n=16, lo=0.12: [(B.cast(Vector((cx + math.cos(a) * 0.2, 0.046 + math.sin(a) * 0.3, z)), Vector((-math.cos(a) * 0.2, -math.sin(a) * 0.3, 0)), 0.5) or B.near((cx, 0.08, z)))[0] for a in [lerp(lo, math.pi - lo, i / n) for i in range(n + 1)]]
        groove(B, [p + Vector((0, 0, 0.022 * math.sin(i / 16 * math.pi))) for i, p in enumerate(over(0.13))], **LINE); groove(B, [p + Vector((0, 0, -0.02 * math.sin(i / 16 * math.pi))) for i, p in enumerate(over(-0.045))], **LINE)
        side = lambda z, v, q: (B.cast((cx + 0.3 * q, v, z), (-q, 0, 0), 0.4) or B.near((cx + 0.05 * q, v, z)))[0]
        for q in (1, -1):
            for i in range(3): groove(B, [side(0.075 + i * 0.013, v, q) for v in (0.05, 0.058, 0.066)], w=0.0052, tone=0.3, lip=0, ds=0.008)
        F = on(f'shaft{s}'); f = lambda a, y: (F.cast(Vector((JOINT[f'leg{s}.ank'].x + math.sin(a) * 0.3 * x, y, math.cos(a) * 0.3)), Vector((-math.sin(a) * x, 0, -math.cos(a))), 0.4) or F.near((cx, y, 0.05)))[0]
        for y in (0.152, 0.128): groove(F, [f(i / 26 * math.tau, y) for i in range(26)], closed=True, w=0.004, **LINE)
        P = on(f'kshin{s}'); p = P.round(L)
        for a, v in ((-0.5, 0.34), (0.5, 0.34), (-0.45, 0.72), (0.45, 0.72)): rivet(P, p(a, v), r=0.0052, tone=0.85)
        groove(P, draw(p, (-0.5, 0.55), (0, 0.6), (0.5, 0.55)), **LINE)
        P = on(f'kthigh{s}'); p = P.round(Q)
        for a, v in ((0.6, 0.23), (1.9, 0.17), (1.95, 0.58), (0.62, 0.55)): rivet(P, p(a, v), r=0.0055, tone=0.85)
        groove(P, draw(p, (0.55, 0.32), (1.95, 0.27)), **LINE)

def suit(E):
    """the bodysuit's ribbed joints, drawn on the bare body the plates are worn over"""
    V, F_ = E['BODY']; W = E['_bodyW']
    vs = lambda slot: '+'.join(sorted({v for p in kit.PIECES for t in [p.name.split('__')[3].split('&')[0]] if t.startswith(slot + '-') for v in t.split('-')[1].split('+')}))
    M = Mesh(); M.v = [Vector(v) for v in V]; M.f = [tuple(f) for f in F_]; M.s = [1.0] * len(M.v)
    B = lambda slot, limb: Lay(own=[dict(name=f'trooper__suit__body__{slot}-{vs(slot)}', M=M, W=W)], limb=limb, by=0.5)
    rib = lambda P, path, closed=False, half=0.0056, thick=0.0055: band(P, path, half=half, thick=thick, tone=1.35, edge=1.3, ink=0, closed=closed, ds=0.014)
    for s, x in SIDES:
        U, A, Q, L = UPPER[s], ARM[s], THIGH[s], SHIN[s]
        P = B('arms', 'arm' + s); u, a = P.round(U), P.round(A)
        for t in (0.3, 0.345, 0.39): rib(P, arc(u, -0.35, math.pi + 0.35, t, 16))      # (open at the armpit, which belongs to the trunk too)
        for i in range(8):      # (the elbow: closed rings but for the crook, which has to fold)
            t = 0.83 + i * 0.043; f, v = (u, t) if t < 1 else (a, (t - 1) * U.L / A.L); rib(P, arc(f, 0.75, math.tau - 0.75, v, 18))
        P = B('legs', 'leg' + s); q, l = P.round(Q), P.round(L)
        for i in range(7): t = 0.86 + i * 0.036; f, v = (q, t) if t < 1 else (l, (t - 1) * Q.L / L.L); rib(P, arc(f, 1.0, math.tau - 1.0, v, 16))
    P = B('torso', 'trunk')
    for x in (1, -1):
        for i in range(9):
            y = 1.33 + i * 0.024; rib(P, [(P.cast((math.sin(a) * 0.6 * x, y, math.cos(a) * 0.6), (-math.sin(a) * x, 0, -math.cos(a)), 0.6) or P.near((0.15 * x, y, 0)))[0] for a in [lerp(0.8, 2.4, k / 10) for k in range(11)]])

def draw_all(E): trunk(); arms(); legs(); suit(E); flush_kit('fine')
