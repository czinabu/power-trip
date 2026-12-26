# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE FINE WORK ON THE MANDALORIAN (detail.py says how each kind is drawn): pressed borders, bolts and old scars on the
# beskar; seams, quilted pads and a pocket on the flight suit; stitching on the leather; treads and buckles on the boots.
# mando.py runs it last, on the finished pieces, so nothing is fitted over a bolt.
from detail import *

def bordered(on, outline, at, d=0.016, r=0.012, w=0.0042, **kw): groove(on, border(outline, at, d, r), closed=True, w=w, **kw)
def all_of(M_):
    globals().update({k: v for k, v in vars(M_).items() if k in ('barrel', 'pad_map', 'waist', 'on_belt', 'T', 'LG', 'ARMS')} if not isinstance(M_, dict) else {k: M_[k] for k in ('barrel', 'pad_map', 'T', 'LG', 'ARMS')})

def cuirass():
    F, B = face_map(1, 0.3), face_map(-1, 0.3)
    pec = [(0.021, 1.862, 0.006), (0.060, 1.876, 0.02), (0.146, 1.888, 0.012), (0.182, 1.812, 0.03), (0.200, 1.716, 0.02), (0.190, 1.630, 0.012), (0.152, 1.586, 0.012), (0.021, 1.578, 0.006)]
    for s, x in SIDES:
        P = Lay(f'pec{s}'); p = P.front(1); o = pec if x > 0 else mirror(pec); bordered(P, o, barrel, 0.017)
        for u, v in ((0.034, 1.6), (0.147, 1.606), (0.182, 1.65), (0.186, 1.72)): rivet(P, p(u * x, v), r=0.0056)
        groove(P, draw(p, (0.04 * x, 1.668), (0.11 * x, 1.652), (0.178 * x, 1.69)), w=0.0045)
        L_ = Lay(f'lip{s}'); l_ = L_.front(1)
        for u, v in ((0.083, 1.851), (0.142, 1.86)): rivet(L_, l_(u * x, v), r=0.005, h=0.003, slot=True)
    P = Lay('pecR'); p = P.front(1); nicks(P, [(p(0.12, 1.74), (1, 1.2, 0), 0.05), (p(0.128, 1.73), (1, 1.1, 0), 0.03), (p(0.07, 1.63), (1, -0.4, 0), 0.028)])
    P = Lay('pecL'); p = P.front(1); nicks(P, [(p(-0.1, 1.8), (1, -1.3, 0), 0.045), (p(-0.15, 1.7), (1, 0.7, 0), 0.03)])
    S = Lay('spine', tag='torso'); q = S.front(1)
    for v in (1.852, 1.83, 1.608): rivet(S, q(0, v), r=0.0046)
    H = Lay('heart'); h = H.front(1); groove(H, [h(u, v) for u, v in ((0, 1.778), (0.0095, 1.74), (0.0068, 1.692), (0, 1.67), (-0.0068, 1.692), (-0.0095, 1.74))], closed=True, w=0.0026, ds=0.006)
    G = Lay('belly'); g = G.front(1); bordered(G, [(-0.128, 1.592), (0.128, 1.592), (0.142, 1.52), (0.108, 1.385, 0.03), (-0.108, 1.385, 0.03), (-0.142, 1.52)], F, 0.017)
    for z in (-1, 1):
        for k in range(3): groove(G, line(g, (0.07 * z, 1.535 - k * 0.032), (0.112 * z, 1.543 - k * 0.032), 5), w=0.0052, tone=0.28)      # (cooling slots)
        for u, v in ((0.095, 1.565), (0.092, 1.41)): rivet(G, g(u * z, v), r=0.0055)
    N = Lay('panel'); n = N.front(1); bordered(N, [(-0.052, 1.555), (0.052, 1.555), (0.040, 1.415), (-0.040, 1.415)], F, 0.012, w=0.0036)
    for u, v in ((-0.033, 1.538), (0.033, 1.538), (-0.026, 1.432), (0.026, 1.432)): rivet(N, n(u, v), r=0.0042, n=6)
    groove(N, line(n, (-0.018, 1.485), (0.018, 1.485), 4), w=0.004, mat='accent', tone=1.1, lip=0); groove(N, line(n, (-0.018, 1.495), (0.018, 1.495), 4), w=0.004, mat='accent', tone=1.1, lip=0)
    K_ = Lay('back', tag='torso'); k = K_.front(-1); bordered(K_, [(-0.155, 1.885), (0.155, 1.885), (0.2, 1.79), (0.19, 1.66), (0.12, 1.575), (-0.12, 1.575), (-0.19, 1.66), (-0.2, 1.79)], B, 0.018)
    groove(K_, line(k, (0, 1.6), (0, 1.86), 12), w=0.0045)
    for z in (-1, 1):
        groove(K_, draw(k, (0.02 * z, 1.7), (0.09 * z, 1.71), (0.165 * z, 1.75)), w=0.0045)
        for u, v in ((0.13, 1.868), (0.177, 1.785), (0.17, 1.67), (0.108, 1.598)): rivet(K_, k(u * z, v), r=0.0056)
    nicks(K_, [(k(0.1, 1.66), (1, 1, 0), 0.05), (k(0.11, 1.652), (1, 0.9, 0), 0.03), (k(-0.12, 1.8), (1, -0.8, 0), 0.04)])
    Y = Lay('kidney', tag='torso'); y = Y.front(-1); bordered(Y, [(-0.115, 1.475), (0.115, 1.475), (0.145, 1.335), (-0.145, 1.335)], B, 0.015)
    for z in (-1, 1):
        for u, v in ((0.095, 1.455), (0.118, 1.355)): rivet(Y, y(u * z, v), r=0.0054)
        for q_ in range(3): groove(Y, line(y, (0.03 * z, 1.44 - q_ * 0.028), (0.085 * z, 1.44 - q_ * 0.028), 6), w=0.0055, tone=0.28)

def leather():
    BL = Lay('belt', tag='torso'); w = BL.waist()
    for v in (1.2045, 1.2595): stitch(BL, [w(i / 64 * math.tau, v) for i in range(64)], closed=True, tone=1.9)
    for i in range(9): a = 0.3 + i * 0.075; rivet(BL, w(a if i < 4 else a + 0.75, 1.232), r=0.004, h=0.001, tone=0.25, n=6)
    S = Lay('sling', tag='torso'); w2 = S.waist()
    for d in (-0.0135, 0.0135): stitch(S, [w2(i / 64 * math.tau, 1.158 - 0.048 * math.sin(i / 64 * math.tau) + d) for i in range(64)], closed=True, tone=1.9)
    A = Lay('apron'); f = A.front(1); stitch(A, draw(f, (-0.045, 1.18), (-0.037, 1.065), (-0.03, 1.056), (0.03, 1.056), (0.037, 1.065), (0.045, 1.18), soft=False), tone=1.9)
    B = Lay('buckle', tag='torso'); b = B.front(1); groove(B, [b(u, v) for u, v in ((-0.036, 1.21), (0.036, 1.21), (0.036, 1.254), (-0.036, 1.254))], closed=True, w=0.003, ds=0.007)
    for u in (-0.036, 0.036):
        for v in (1.21, 1.254): rivet(B, b(u, v), r=0.0036, h=0.0024, n=6)
    B2 = Lay('buckle2', tag='torso'); b2 = B2.front(1); paint(B2, [(0, 1.246), (0.006, 1.236), (0.0045, 1.224), (0, 1.217), (-0.0045, 1.224), (-0.006, 1.236)], b2, tone=0.35)
    for k in range(5):
        for n in ('flap', 'pouch'):
            P = Lay(f'{n}{k}', tag='torso'); c = sum(P.v, Vector()) / len(P.v); d = Vector((c.x, 0, c.z)).normalized(); r = Vector((0, 1, 0)).cross(d); lo, hi = min(p.y for p in P.v), max(p.y for p in P.v); hw = max(abs((p - c).dot(r)) for p in P.v) - 0.008
            at = lambda u, y: (P.cast(c + d * 0.2 + r * u + Vector((0, y - c.y, 0)), -d, 0.3) or P.near(c + r * u))[0]
            path = [at(-hw, lo + 0.03), at(-hw, lo + 0.009), at(0, lo + 0.008), at(hw, lo + 0.009), at(hw, lo + 0.03)] if n == 'pouch' else [at(lerp(-hw, hw, i / 6), lo + 0.007) for i in range(7)]
            stitch(P, path, tone=2.0, gap=0.0125, long=0.0078, w=0.0026)
    for s, x in SIDES:
        Q = Lay(f'shoulder{s}', tag='torso')
        for u in (0.099, 0.131): stitch(Q, [Q.near((u * x, 1.8 + 0.17 * math.sin(a), 0.17 * math.cos(a)))[0] for a in [lerp(0.5, 2.6, i / 14) for i in range(15)]], tone=1.9)
    H = Lay('holster', 'holsterlip'); h = H.round(THIGH['R'])
    stitch(H, draw(h, (1.22, 0.27), (1.3, 0.5), (1.62, 0.525), (1.92, 0.5), (2.0, 0.27), soft=False), tone=1.9); rivet(H, h(1.62, 0.225), r=0.0062, h=0.004, mat='beskar', tone=1.1)

def arms():
    for s, x in SIDES:
        U_ = Lay('body', limb='arm' + s)
        U, A = UPPER[s], ARM[s]; W = f'arms-pauldrons'; at = pad_map(s, x)
        G = Lay(f'bell{s}'); g = lambda u, v: G.near(at(u, v)[0] + at(u, v)[1] * 0.02)[0]
        bordered(G, [(-0.118, -0.098, 0.03), (0.118, -0.098, 0.03), (0.150, 0.01, 0.04), (0.128, 0.152, 0.04), (-0.128, 0.152, 0.04), (-0.150, 0.01, 0.04)], at, 0.018)
        for u, v in ((-0.118, -0.045), (0.118, -0.045), (-0.126, 0.03), (0.126, 0.03), (-0.1, 0.12), (0.1, 0.12)): rivet(G, g(u, v), r=0.006)
        nicks(G, [(g(0.06, 0.05), (0, 1, 0.8), 0.045), (g(0.068, 0.045), (0, 1, 0.7), 0.026)] if x > 0 else [(g(-0.05, 0.02), (0, 1, -0.9), 0.045)])
        C = Lay(f'cap{s}'); big = pad_map(s, x, 0.132, 0.108, 0.136, 0.0); c = lambda u, v: C.near(big(u, v)[0] + big(u, v)[1] * 0.025)[0]
        bordered(C, [(-0.108, -0.045, 0.02), (0.108, -0.045, 0.02), (0.126, 0.05, 0.03), (0.100, 0.160, 0.03), (-0.100, 0.160, 0.03), (-0.126, 0.05, 0.03)], big, 0.018)
        for u, v in ((-0.1, 0.03), (0.1, 0.03), (-0.085, 0.12), (0.085, 0.12)): rivet(C, c(u, v), r=0.006)
        for k in range(2):
            N = Lay(f'lame{s}{k}'); m = pad_map(s, x, (0.12, 0.108)[k], 0.1, (0.116, 0.104)[k], -0.006); lo = (-0.1, -0.15)[k]; n = lambda u, v: N.near(m(u, v)[0] + m(u, v)[1] * 0.016)[0]
            groove(N, draw(n, (-0.088, lo + 0.015), (0, lo + 0.015), (0.088, lo + 0.015)), w=0.0042)
            for u in (-0.08, 0.08): rivet(N, n(u, lo + 0.03), r=0.005)
        P = Lay(f'pad{s}'); pm = pad_map(s, x, 0.112, 0.084, 0.104, -0.012); p = lambda u, v: P.near(pm(u, v)[0] + pm(u, v)[1] * 0.012)[0]
        for k in (-0.035, 0.0, 0.035): stitch(P, draw(p, (k, -0.04), (k, 0.075)), tone=1.8)
        for v in (-0.01, 0.04): stitch(P, draw(p, (-0.062, v), (0.062, v)), tone=1.8)
        # the sleeve: a taped seam down the outside, a ribbed panel at the elbow, a strap round the arm with its buckle
        r = U_.round(U); f = U_.round(A)
        for a in (math.pi / 2 - 0.16, math.pi / 2 + 0.16): stitch(U_, line(r, (a, 0.42), (a, 0.98), 16), tone=1.7, up=0.003)
        cord(U_, line(r, (math.pi / 2, 0.4), (math.pi / 2, 1.0), 16), r=0.004, tone=0.75, up=0.002)
        for k in range(6): t = 0.8 + k * 0.045; band(U_, line(r, (math.pi - 0.85, t), (math.pi + 0.85, t), 10), half=0.0052, thick=0.0062, tone=0.85, edge=1.2, ink=0, ds=0.014)
        band(U_, [r(i / 22 * math.tau, 0.6) for i in range(22)], half=0.0105, thick=0.006, mat='strap', closed=True, tone=1.0)
        b = box((0, 0, 0), (0.026, 0.03, 0.008), 0.003, 1.1); q, nn, w_ = U_.near(r(1.0, 0.6)); u = nn.cross(U.ax).normalized(); piece(f'mando__beskar__armbuckle{s}__', b.moved(lambda p: q + nn * (0.009 + p.z) + U.ax * p.y + u * p.x), top4(w_), ink=0.35)
        # the gauntlet: bolts round both cuffs, a border on its plate
        T_ = Lay(f'gauntlet{s}'); t_ = T_.round(A)
        for i in range(8): rivet(T_, t_(i / 8 * math.tau + 0.3, 0.29 - 0.03 * math.cos(i / 8 * math.tau + 0.3 - 2.6)), r=0.0046, n=6)
        for i in range(8): rivet(T_, t_(i / 8 * math.tau + 0.3, 0.925), r=0.0042, n=6)
        for a in (-2.2, -1.2): groove(T_, line(t_, (a, 0.38), (a, 0.8)), w=0.0042)
        for t in (0.46, 0.6, 0.74): groove(T_, line(t_, (-2.2, t), (-1.2, t), 8), w=0.0036)
        K_ = Lay(f'knuckle{s}'); c = sum(K_.v, Vector()) / len(K_.v)
        for u, v in ((-0.018, 0.02), (0.018, 0.02), (-0.018, -0.02), (0.018, -0.02)): rivet(K_, K_.near(c + Vector((0.03 * x, v, u)))[0], r=0.0036, h=0.002, n=6)

def legs():
    for s, x in SIDES:
        U_ = Lay('body', limb='leg' + s)
        Q, L = THIGH[s], SHIN[s]; at = Q.map(0.32, 0.092)
        cu = [(-0.072, 0.085, 0.02), (0.078, 0.070, 0.02), (0.088, 0.185, 0.03), (0.062, 0.318, 0.03), (0.0, 0.338, 0.03), (-0.058, 0.318, 0.03), (-0.080, 0.19, 0.03)]
        C = Lay(f'cuisse{s}'); c = lambda u, v: C.near(at(u, v)[0] + at(u, v)[1] * 0.03)[0]; bordered(C, cu, at, 0.017)
        for u, v in ((-0.055, 0.105), (0.06, 0.092), (-0.063, 0.19), (0.07, 0.185), (-0.045, 0.3), (0.048, 0.3)): rivet(C, c(u, v), r=0.0056)
        nicks(C, [(c(0.045, 0.2), (0.6, 1, 0), 0.045)] if x > 0 else [(c(-0.045, 0.15), (0.7, 1, 0), 0.04), (c(-0.04, 0.142), (0.7, 1, 0), 0.024)])
        kn = L.map(0.0, 0.072); K_ = Lay(f'cop{s}'); k = lambda u, v: K_.near(kn(u, v)[0] + kn(u, v)[1] * 0.04)[0]
        bordered(K_, [(-0.052, -0.062, 0.02), (0.052, -0.062, 0.02), (0.062, 0.0, 0.02), (0.036, 0.062, 0.02), (-0.036, 0.062, 0.02), (-0.062, 0.0, 0.02)], kn, 0.013, w=0.0038)
        for u in (-0.042, 0.042): rivet(K_, k(u, 0.0), r=0.0056)
        # the greave: a second plate down the shin, bolts round its rims, two clasps on the outside
        G = Lay(f'greave{s}'); g = G.round(L); R = 0.072
        o = [(-0.034, 0.27, 0.01), (0.034, 0.27, 0.01), (0.04, 0.42, 0.02), (0.022, 0.76, 0.012), (-0.022, 0.76, 0.012), (-0.04, 0.42, 0.02)]; f = lambda u, v: g(u / R, v / L.L)
        o = [(u, v * L.L, r) for u, v, r in o]; patch(G, o, f, thick=0.007, bevel=0.004, ds=0.018, mat='beskar', ink=0.5)
        for u, v in ((-0.024, 0.31), (0.024, 0.31), (0, 0.72)): q, n, w = G.near(f(u, v * L.L)); rivet(G, q, r=0.0052, h=0.011, mat='beskar')
        for a in (-0.045, 0.045): groove(G, line(g, (a / R * 1.35, 0.3), (a / R * 1.0, 0.74)), w=0.004)
        for i in range(7): rivet(G, g(1.1 + i * 0.68, 0.2 + 0.0), r=0.0046, n=6)
        for t in (0.42, 0.62):
            band(G, line(g, (1.05, t), (2.5, t), 10), half=0.009, thick=0.005, mat='strap', tone=1.05, ds=0.014); rivet(G, g(1.05, t), r=0.006, h=0.008, mat='beskar'); rivet(G, g(2.5, t), r=0.006, h=0.008, mat='beskar')
        # the suit's legs: a seam down the outside, a quilted pad inside the thigh, a pocket on his off side
        t_ = U_.round(Q)
        stitch(U_, line(t_, (math.pi - 0.2, 0.1), (math.pi - 0.2, 0.86), 20), tone=1.7, up=0.003); stitch(U_, line(t_, (math.pi + 0.2, 0.1), (math.pi + 0.2, 0.86), 20), tone=1.7, up=0.003); cord(U_, line(t_, (math.pi, 0.08), (math.pi, 0.88), 20), r=0.004, tone=0.75, up=0.002)
        for i in range(5): groove(U_, line(t_, (-1.9, 0.28 + i * 0.075), (-0.85, 0.28 + i * 0.075 - 0.03), 8), w=0.0045, tone=0.45, up=0.0025)
        if x < 0:
            m = lambda u, v: t_(math.pi / 2 + 0.28 + u / 0.09, v / Q.L)
            patch(U_, [(-0.042, 0.18), (0.042, 0.18), (0.04, 0.31), (-0.04, 0.31)], m, lift=0.004, thick=0.012, bevel=0.005, crown=0.006, tone=0.92, ink=0.5)
            patch(U_, [(-0.046, 0.17), (0.046, 0.17), (0.046, 0.215), (0, 0.23), (-0.046, 0.215)], m, lift=0.014, thick=0.007, bevel=0.003, tone=1.1, ink=0.45, r=0.006)
            q, n, _ = U_.near(m(0, 0.212)); rivet(U_, q, r=0.0062, h=0.027, mat='beskar')
        boot(s, x)

def boot(s, x):
    A = JOINT[f'leg{s}.ank']; B = Lay(f'boot{s}', tag='legs'); S = Lay(f'sole{s}', tag='legs'); cx = A.x + 0.008 * x
    ring_ = lambda on, y, n=40, z=0.085: [(on.cast(Vector((cx, y, z)) + Vector((math.sin(a) * 0.4, 0, math.cos(a) * 0.4)), Vector((-math.sin(a), 0, -math.cos(a))), 0.6) or on.near((cx, y, z)))[0] for a in [i / n * math.tau for i in range(n)]]
    over = lambda z, n=16: [(B.cast(Vector((cx + math.cos(a) * 0.2, 0.05 + math.sin(a) * 0.3, z)), Vector((-math.cos(a) * 0.2, -math.sin(a) * 0.3, 0)), 0.5) or B.near((cx, 0.1, z)))[0] for a in [lerp(0.06, math.pi - 0.06, i / n) for i in range(n + 1)]]
    # the sole's lugs, and thread all round the welt above it
    for p in even(ring_(S, 0.024, 60), 0.021, True): groove(S, [p + Vector((0, 0.009, 0)), p - Vector((0, 0.009, 0))], w=0.006, tone=0.3, lip=0, ds=0.008)
    stitch(B, ring_(B, 0.05, 60), closed=True, tone=1.9)
    # the heel's counter, a seam up the back, two rows of thread behind the toe cap
    h = [p + Vector((0, 0, -0.03 * math.sin(i / 16 * math.pi))) for i, p in enumerate(over(-0.02))]; groove(B, h, w=0.0045, tone=0.42, lip=1.4); stitch(B, [p + Vector((0, 0, 0.011)) for p in h], tone=1.9)
    t = [p + Vector((0, 0, 0.02 * math.sin(i / 16 * math.pi))) for i, p in enumerate(over(0.145))]; stitch(B, t, tone=1.9); stitch(B, [p + Vector((0, 0, -0.012)) for p in t], tone=1.9)
    # the ankle's strap and its buckle
    a = [(B.cast(Vector((A.x + math.sin(q) * 0.3, 0.182 - 0.012 * math.cos(q), math.cos(q) * 0.3)), Vector((-math.sin(q), 0, -math.cos(q))), 0.4) or B.near((A.x, 0.18, 0)))[0] for q in [i / 28 * math.tau for i in range(28)]]
    band(B, a, half=0.0115, thick=0.007, closed=True, tone=0.72); c, n, w = B.near(a[4]); up = Vector((0, 1, 0)); u = up.cross(n).normalized(); up = n.cross(u)
    piece(f'mando__beskar__bootbuckle{s}__{LG}', box((0, 0, 0), (0.028, 0.032, 0.009), 0.003, 1.1).moved(lambda p: c + n * (0.010 + p.z) + up * p.y + u * p.x), top4(w), ink=0.35)

def suit():
    """the vest and the trunk of the suit: a yoke over each shoulder, ribbed flanks, a seam down the side"""
    TR = Lay('body', limb='trunk')
    for s, x in SIDES:
        U_ = Lay('body', limb='arm' + s); r = U_.round(UPPER[s])
        hole = [r(a, 0.2 + 0.05 * math.cos(a) ** 2) for a in [lerp(-0.7, math.pi + 0.7, i / 30) for i in range(31)]]; cord(U_, hole, r=0.0042, tone=0.8, up=0.002)
        stitch(U_, [r(a, 0.25 + 0.05 * math.cos(a) ** 2) for a in [lerp(-0.7, math.pi + 0.7, i / 30) for i in range(31)]], tone=1.7, up=0.003)
        for k in range(6):      # (the flank under the arm: ribbed, so it gives as he turns)
            y = 1.36 + k * 0.024; band(TR, [(TR.cast(Vector((math.sin(a) * 0.6 * x, y, math.cos(a) * 0.6)), Vector((-math.sin(a) * x, 0, -math.cos(a))), 0.6) or TR.near((0.15 * x, y, 0)))[0] for a in [lerp(0.95, 2.3, i / 10) for i in range(11)]], half=0.0058, thick=0.006, tone=0.8, edge=1.15, ink=0, ds=0.016)

def helmet():
    B = Lay('bucket', tag='tvisor'); c = Vector((0, 2.16, 0))
    dome = lambda a, y: (B.cast(Vector((math.sin(a) * 0.5, y, math.cos(a) * 0.5)), Vector((-math.sin(a), 0, -math.cos(a))), 0.6) or B.near((math.sin(a) * 0.13, y, math.cos(a) * 0.13)))[0]
    for x in (1, -1):
        groove(B, [dome(a * x, 2.262) for a in [lerp(1.75, 2.55, i / 10) for i in range(11)]], w=0.004); groove(B, [dome(1.95 * x, y) for y in [lerp(2.0, 2.09, i / 6) for i in range(7)]], w=0.004)
        for a, y in ((0.75, 2.247), (1.2, 2.25), (1.9, 2.025), (1.9, 2.075)): rivet(B, dome(a * x, y), r=0.0042, h=0.0024, n=6)
    nicks(B, [(dome(0.55, 2.31), (1, 1.0, 0), 0.04), (dome(0.62, 2.302), (1, 0.9, 0), 0.024), (dome(-1.0, 2.06), (0.4, 1, 0.6), 0.03)])

def detail(M_):
    all_of(M_); cuirass(); leather(); arms(); legs(); suit(); helmet(); flush('fine')
