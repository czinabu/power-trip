# (part of jedi.py) THE FINE WORK ON HIS CLOTHES (detail.py says how each kind is drawn): the seams and thread of the tunic,
# the tabards and the bands, the tooling on belt, bracers and boots, and the borders, rivets, straps and marks of the plate.
# It comes last, so nothing before it is fitted over a stitch.
from detail import *
TOP = '__!robe-outer'      # (what the outer robe hides, and would have to stand out over)
YOKE = '__!robe-outer&!head-hood'      # (and a raised hood's cowl lies on the shoulder blades)
TAGT = 'torso-tunic+plain+armour'

# ---------- the tunic ----------
TU = Lay('tunic'); fr, bk = TU.front(1), TU.front(-1)
for s, x in SIDES:
    AR = Lay('tunic', limb='arm' + s); U, A = K.UPPER[s], K.ARM[s]; rd = AR.round(U)
    # the sleeve is set in with a felled seam: a cord, and thread on the arm's side of it
    hole = [rd(a, 0.17 + 0.05 * math.cos(a) ** 2) for a in [lerp(-0.62, math.pi + 0.62, i / 30) for i in range(31)]]
    cord(AR, hole, r=0.0042, tone=0.95, up=0.001, tag=TAGT + TOP)
    stitch(AR, [rd(a, 0.215 + 0.05 * math.cos(a) ** 2) for a in [lerp(-0.6, math.pi + 0.6, i / 30) for i in range(31)]], tone=0.6, up=0.0025, tag=TAGT + TOP)
    # a seam down the back of the arm to the cuff
    groove(AR, line(rd, (2.5, 0.24), (2.5, 0.95), 20), w=0.004, up=0.002, tone=0.5, lip=1.2, tag=TAGT + TOP)
    # the side seam, and a yoke across the shoulder blades
    TK_ = Lay('tunic', limb='trunk'); groove(TK_, [TK_.near((0.2 * x, y, -0.012))[0] for y in [lerp(1.4, 1.66, i / 10) for i in range(11)]], w=0.004, up=0.002, tone=0.5, lip=1.2, tag=TAGT + TOP)
yoke = [bk(u, 1.775 - 0.02 * math.cos(u / 0.17 * math.pi / 2)) for u in [lerp(-0.17, 0.17, i / 24) for i in range(25)]]
cord(TU, yoke, r=0.004, tone=0.95, tag=TAGT + YOKE); stitch(TU, [p + Vector((0, -0.011, 0)) for p in yoke], tone=0.6, up=0.0025, tag=TAGT + YOKE)

def strap_edges(q, cols, inset_=0.18):
    """the two lines just inside the long edges of a strap()'s top face, from how strap() files its points"""
    M = q['M']; n = 0; step = cols + 3      # (a row: cols + 1 over the top, two down the sides)
    while (n + 1) * step <= len(M.v): n += 1
    rows = [M.v[i * step:i * step + cols + 1] for i in range(n)]
    return [[r[0].lerp(r[-1], k) for r in rows] for k in (inset_, 1 - inset_)]
def edged(name, cols, tag=None, ins=0.18, tone=0.6, trim=(1, 1), **kw):
    q = next(p for p in PIECES if f'__{name}__' in p['name'] and (tag is None or tag in p['name'])); L = Lay(own=[q])
    for e in strap_edges(q, cols, ins): stitch(L, e[trim[0]:-trim[1]], tone=tone, **kw)
    return L
for s in 'RL':
    edged(f'band{s}', 5, ins=0.17); edged(f'inner{s}', 4, ins=0.2, w=0.0026, long=0.008, gap=0.014)
    q = next(p for p in PIECES if f'__tab{s}__' in p['name']); T = Lay(own=[q])
    for e in strap_edges(q, 9, 0.1): stitch(T, e[1:-1], tone=1.75)
    for e in strap_edges(q, 9, 0.17): groove(T, e[1:-1], w=0.0034, tone=0.6, lip=1.25, up=0.0014)
S_ = edged('sash', 4, ins=0.16, tone=0.5, mat='tunic')

# ---------- the obi and the belt ----------
OB = Lay('obi'); wa = OB.waist()
BL = Lay('belt'); wb = BL.waist(); ST = Lay('strap', tag='torso'); ws = ST.waist()
for y in (1.2175, 1.2745): stitch(BL, [wb(a, y) for a in [i / 60 * math.tau for i in range(60)]], tone=0.5, mat='tunic', closed=True, w=0.0028)
# the strap's punched holes either side of the buckle, its keeper loops, and the tongue hanging free past it
for a in (-0.3, 0.3, 0.38, 0.95, 1.03, -0.95, -1.03): rivet(ST, ws(a, 1.245), r=0.0042, h=0.0012, tone=0.25, n=6)
for a in (0.68, -0.9, 2.55, -2.55): band(ST, [ws(a, y) for y in (1.224, 1.234, 1.245, 1.256, 1.266)], half=0.007, thick=0.004, tone=1.9)
BU = Lay('buckle'); bf = BU.front(1)
groove(BU, [bf(u, v) for u, v in ((-0.034, 1.216), (0.034, 1.216), (0.034, 1.274), (-0.034, 1.274))], closed=True, w=0.003, ds=0.006)
for u in (-0.036, 0.036):
    for v in (1.214, 1.276): rivet(BU, bf(u, v), r=0.0036, h=0.0022, n=6)
B2 = Lay('buckle2'); b2 = B2.front(1)      # the Order's sunburst, tooled in the leather of the buckle's face
for k in range(8): a = k * math.pi / 4; groove(B2, [b2(math.cos(a) * r * 1.1, 1.245 + math.sin(a) * r) for r in (0.004, 0.009, 0.014)], w=0.0024, tone=2.2, lip=0, mat='trim', ds=0.004, taper=lambda t: 1.2 - t)
for k in range(3):
    C = Lay(f'capsule{k}'); c = sum(C.v, Vector()) / len(C.v)
    for y in (0.02, 0.0135, -0.024): d = Vector((c.x, 0, c.z)).normalized(); r = Vector((0, 1, 0)).cross(d); groove(C, [c + d * 0.02 * math.cos(t) + r * 0.02 * math.sin(t) + Vector((0, y, 0)) for t in (-1.4, -0.9, -0.45, 0, 0.45, 0.9, 1.4)], w=0.0026, ds=0.005, tone=0.3)
for n in ('pouchL', 'pouchB', 'pouchB2'):
    P = Lay(n); c = sum(P.v, Vector()) / len(P.v); d = Vector((c.x, 0, c.z)).normalized(); r = Vector((0, 1, 0)).cross(d); lo, hi = min(p.y for p in P.v), max(p.y for p in P.v); hw = max(abs((p - c).dot(r)) for p in P.v)
    at = lambda u, y: (P.cast(c + d * 0.2 + r * u + Vector((0, y - c.y, 0)), -d, 0.3) or P.near(c + r * u))[0]
    stitch(P, [at(u, lo + 0.052 + 0.0) for u in [lerp(-hw * 0.8, hw * 0.8, i / 8) for i in range(9)]], tone=0.5, mat='tunic', gap=0.012, long=0.0075, w=0.0024)      # (along the flap's edge)
    stitch(P, [at(-hw * 0.78, lo + 0.04), at(-hw * 0.78, lo + 0.012), at(0, lo + 0.01), at(hw * 0.78, lo + 0.012), at(hw * 0.78, lo + 0.04)], tone=0.5, mat='tunic', gap=0.012, long=0.0075, w=0.0024)

# ---------- bracers and boots ----------
for s, x in SIDES:
    A, S = K.ARM[s], K.SHIN[s]; W = Lay(f'bracer{s}'); w = W.round(A); circ = lambda t, n=30, f=w: [f(i / n * math.tau, t) for i in range(n)]
    for t in (0.443, 0.927): stitch(W, circ(t), closed=True, tone=0.5, mat='tunic', gap=0.0135, long=0.0085, w=0.0026)
    # laced up the inside of the arm: two rows of eyelets and the cord crossing between them
    a0 = -math.pi / 2; rows = [lerp(0.5, 0.89, i / 6) for i in range(7)]
    groove(W, line(w, (a0, 0.47), (a0, 0.92)), w=0.006, tone=0.3, lip=0)
    for i, t in enumerate(rows):
        for g in (-0.26, 0.26): rivet(W, w(a0 + g, t), r=0.0042, h=0.0026, n=6, mat='trim', tone=1.0)
        if i: band(W, line(w, (a0 - 0.26, rows[i - 1]), (a0 + 0.26, t), 5), half=0.0024, thick=0.0032, tone=0.46, mat='tunic', ink=0, ds=0.008); band(W, line(w, (a0 + 0.26, rows[i - 1]), (a0 - 0.26, t), 5), half=0.0024, thick=0.0042, tone=0.46, mat='tunic', ink=0, ds=0.008)
    # a second skin of leather down the outside, stitched on
    o = math.pi / 2; pn = [(o + 0.62, 0.62), (o + 0.62, 0.74), (o, 0.775), (o - 0.62, 0.74), (o - 0.62, 0.62), (o, 0.585)]
    groove(W, draw(w, *pn, pn[0], soft=False, n=5), w=0.0034, tone=0.4, lip=1.5); stitch(W, draw(w, *[(o + (a - o) * 0.84, 0.68 + (t - 0.68) * 0.82) for a, t in pn + pn[:1]], soft=False, n=5), tone=0.5, mat='tunic', gap=0.0125, long=0.008, w=0.0026)
    # the boot: seams down the shaft fore and aft, thread round its cuff, a toe cap, a heel counter, a lace-up tongue at the ankle
    H = Lay(f'shaft{s}'); h = H.round(S); ring_ = lambda t, n=36: [h(i / n * math.tau, t) for i in range(n)]
    for t in (0.187, 0.262): stitch(H, ring_(t), closed=True, tone=0.5, mat='tunic')
    for a in (math.pi, math.pi / 2): cord(H, line(h, (a, 0.3), (a, 0.9)), r=0.0036, tone=1.1); stitch(H, line(h, (a + 0.13, 0.31), (a + 0.13, 0.88)), tone=0.5, mat='tunic'); stitch(H, line(h, (a - 0.13, 0.31), (a - 0.13, 0.88)), tone=0.5, mat='tunic')
    ey = [lerp(0.5, 0.69, i / 4) for i in range(5)]
    groove(H, line(h, (0, 0.46), (0, 0.7)), w=0.006, tone=0.35, lip=0)
    for i, t in enumerate(ey):
        for g in (-0.27, 0.27): rivet(H, h(g, t), r=0.0045, h=0.0026, n=6, mat='trim', tone=1.0)
        if i: band(H, line(h, (-0.27, ey[i - 1]), (0.27, t), 5), half=0.0028, thick=0.0035, tone=0.46, mat='tunic', ink=0, ds=0.009); band(H, line(h, (0.27, ey[i - 1]), (-0.27, t), 5), half=0.0028, thick=0.0046, tone=0.46, mat='tunic', ink=0, ds=0.009)
    F_T = Lay(f'foot{s}'); cx = 0.117 * x
    over = lambda z, n=16, lo=0.066: [(F_T.cast(Vector((cx + math.cos(a) * 0.2, 0.06 + math.sin(a) * 0.3, z)), Vector((-math.cos(a) * 0.2, -math.sin(a) * 0.3, 0)), 0.5) or F_T.near((cx, 0.1, z)))[0] for a in [lerp(0.04, math.pi - 0.04, i / n) for i in range(n + 1)]]
    cap_ = [p + Vector((0, 0, 0.028 * math.sin(i / 16 * math.pi))) for i, p in enumerate(over(0.165))]
    groove(F_T, cap_, w=0.0045, tone=0.4, lip=1.5); stitch(F_T, [p + Vector((0, 0, 0.012)) for p in cap_], tone=0.5, mat='tunic'); stitch(F_T, [p + Vector((0, 0, -0.011)) for p in cap_], tone=0.5, mat='tunic')
    heel = [p + Vector((0, 0, -0.03 * math.sin(i / 16 * math.pi))) for i, p in enumerate(over(-0.035))]
    groove(F_T, heel, w=0.0045, tone=0.4, lip=1.5); stitch(F_T, [p + Vector((0, 0, -0.012)) for p in heel], tone=0.5, mat='tunic')
flush('fine')

# ---------- the Clone Wars plate ----------
ARMT, TOPG = 'torso-armour', '__plate-general&!robe-outer'
def bordered(on, outline, at, d=0.02, r=0.012, **kw): groove(on, border(outline, at, d, r), closed=True, w=0.0045, **kw)
for s, x in SIDES:
    flip = (lambda o: o) if x > 0 else mirror
    P = Lay(f'pec{s}'); p = P.front(1); bordered(P, flip(PEC), FM, 0.021, 0.016)
    # a raised collar along its top edge, a hard line under the breast, and the rivets that hold the harness to it
    patch(P, flip([(0.062, 1.823, 0.004), (0.116, 1.866, 0.006), (0.158, 1.858, 0.008), (0.17, 1.815, 0.006), (0.118, 1.818, 0.006)]), p, thick=0.005, ds=0.014, tone=1.05)
    groove(P, draw(p, (0.03 * x, 1.682), (0.09 * x, 1.664), (0.168 * x, 1.7)), w=0.0045, taper=lambda t: 0.4 + 0.6 * math.sin(math.pi * clamp(t, 0.05, 0.95)))
    for u, v in ((0.018, 1.775), (0.018, 1.632), (0.09, 1.612), (0.158, 1.63), (0.182, 1.7), (0.18, 1.79)): rivet(P, p(u * x, v), r=0.0058)
    for u, v in ((0.098, 1.84), (0.15, 1.838)): rivet(P, p(u * x, v), r=0.0062, h=0.0045, mat='trim', tone=1.1, slot=True)
    D = Lay(f'blade{s}'); q = D.front(-1); bordered(D, flip(BLADE), BM, 0.021, 0.018)
    for u, v in ((0.036, 1.884), (0.036, 1.7), (0.13, 1.662), (0.17, 1.72), (0.165, 1.81), (0.122, 1.888)): rivet(D, q(u * x, v), r=0.0058)
    for k in range(3): groove(D, line(q, (0.07 * x, 1.81 - k * 0.022), (0.14 * x, 1.822 - k * 0.022), 6), w=0.006, tone=0.28)      # (vents)
    # the leather that joins breast to back: over the shoulder, and round under the arm
    SH_ = Skin(TUNIC, *[z['M'] for z in PIECES if '__band' in z['name']]); LTH = Lay('tunic', 'band*')
    path = [(0.118 * x, 1.86, 0.13), (0.128 * x, 1.93, 0.075), (0.132 * x, 1.965, 0.0), (0.128 * x, 1.94, -0.07), (0.115 * x, 1.86, -0.13)]
    file(f'jedi__leather__harness{s}__{ARMT}{TOPG}', strap(SH_, path, 0.024, thick=0.01, lift=0.004, cols=4, tone=1.4, ease=8), ink=0.6)
    HS_ = Lay(own=[PIECES[-1]])
    for e in strap_edges(PIECES[-1], 4, 0.16): stitch(HS_, e, tone=0.5, mat='tunic', w=0.0028)
    c, n, _ = HS_.near((0.13 * x, 1.955, 0.045)); d = Vector((0, -0.45, 0.9)); d = (d - n * d.dot(n)).normalized(); u = d.cross(n)
    fr_ = Mesh()
    for a, b, wd in ((-1, 0, 0.007), (1, 0, 0.007), (0, -1, 0.007), (0, 1, 0.007)): fr_.join(box((a * 0.029, b * 0.017, 0), (0.007 if a else 0.058, 0.007 if b else 0.034, 0.008), 0.002))
    fr_.join(box((0, 0.0, 0.001), (0.006, 0.036, 0.006), 0.002, 1.2))
    file(f'jedi__trim__harnessbuckle{s}__{ARMT}{TOPG}&!head-hood', fr_.moved(lambda p: c + n * (0.006 + p.z) + u * p.x + d * p.y), weight='plate', ink=0.35)
    side = [(0.14 * x, 1.555, 0.13), (0.185 * x, 1.555, 0.06), (0.196 * x, 1.555, 0.0), (0.18 * x, 1.56, -0.06), (0.12 * x, 1.575, -0.12)]
    file(f'jedi__leather__girth{s}__{ARMT}{TOPG}', strap(Skin(TRUNK_), side, 0.017, thick=0.009, lift=0.008, cols=4, tone=1.4, ease=8), weight=waistw, ink=0.6)
    GS = Lay(own=[PIECES[-1]])
    for e in strap_edges(PIECES[-1], 4, 0.18): stitch(GS, e, tone=0.5, mat='tunic', w=0.0026)
    # the shoulder: a rolled border, a painted band, rivets; a border on each lame; the forearm guard's keel and bolts
    G = Lay(f'bell{s}'); m = shoulder_map(s, x); g = lambda u, v: G.near(m(u, v)[0] + m(u, v)[1] * 0.02)[0]
    bordered(G, BELL, m, 0.019, 0.012); groove(G, draw(g, (-0.112, 0.028), (0, 0.012), (0.112, 0.028)), w=0.0045)
    patch(G, [(-0.017, -0.05), (0.017, -0.05), (0.024, 0.1), (-0.024, 0.1)], g, thick=0.006, ds=0.016, tone=1.05)
    for u, v in ((-0.1, -0.045), (0.1, -0.045), (-0.118, 0.055), (0.118, 0.055), (-0.055, -0.056), (0.055, -0.056)): rivet(G, g(u, v), r=0.006)
    for k, o in enumerate(LAMES):
        gg = (0.116, 0.112)[k]; N_ = Lay(f'lame{s}{k or ""}'); m2 = shoulder_map(s, x, gg, 0.1, gg + 0.004, -0.03); f2 = lambda u, v: N_.near(m2(u, v)[0] + m2(u, v)[1] * 0.015)[0]; lo = o[0][1] + 0.017
        groove(N_, draw(f2, (o[0][0] * 0.93, lo), (0, lo - 0.019), (-o[0][0] * 0.93, lo)), w=0.0042)
        for u in (-0.082, 0.082): rivet(N_, f2(u * (1 - 0.12 * k), lo + 0.017), r=0.0052)
    A = K.ARM[s]; V_ = Lay(f'guard{s}'); am = A.map(centre=math.pi / 2, R=0.07, even=lambda t, a: 0.066 - 0.012 * t); v_ = lambda u, v: V_.near(am(u, v)[0] + am(u, v)[1] * 0.024)[0]
    bordered(V_, GUARD, am, 0.013, 0.012); patch(V_, [(-0.009, 0.135), (0.009, 0.135), (0.006, 0.255), (-0.006, 0.255)], v_, thick=0.006, ds=0.012, r=0.004)
    for u, v in ((-0.036, 0.15), (0.036, 0.15), (-0.031, 0.247), (0.031, 0.247)): rivet(V_, v_(u, v), r=0.0045, n=6)
    # worn: a few old cuts
    if x > 0: nicks(P, [(p(0.12, 1.75), (1, 1.4, 0), 0.05), (p(0.13, 1.742), (1, 1.3, 0), 0.03), (p(0.06, 1.65), (1, -0.5, 0), 0.03)]); nicks(G, [(g(0.06, 0.06), (0, 1, 0.8), 0.04), (g(0.05, 0.05), (0, 1, 0.7), 0.024)])
    else: nicks(P, [(p(-0.15, 1.66), (1, 0.8, 0), 0.04)]); nicks(D, [(q(-0.09, 1.72), (1, 1.2, 0), 0.055), (q(-0.075, 1.72), (1, 1.1, 0), 0.03)])
for nm, tag_ in (('ribs', RIBS), ('ribsin', [(a * 0.66, b) for a, b in RIBS])):
    R_ = Lay(nm); r_ = R_.front(1); o = sym(tag_); bordered(R_, o, FM, 0.014, 0.012); k = 0.66 if nm == 'ribsin' else 1
    for u in (0.045, 0.09): 
        for z in (-1, 1): groove(R_, line(r_, (u * k * z, 1.572), (u * k * z, 1.514), 5), w=0.004)
    for z in (-1, 1): rivet(R_, r_(0.128 * k * z, 1.562), r=0.0055)
SPN = Lay('spine'); sp = SPN.front(-1); bordered(SPN, sym(SPINE), BM, 0.014, 0.012)
for k in range(3): groove(SPN, line(sp, (-0.03, 1.62 - k * 0.026), (0.03, 1.62 - k * 0.026), 5), w=0.006, tone=0.28)
# the Order's crest on his left breast: a blade of light between two wings, inlaid in the trim's metal
CR = Lay('pecL'); cf = CR.front(1); C0 = Vector((-0.098, 1.752))
star = [(0, 0.036), (0.0035, 0.007), (0.011, 0.003), (0.0035, -0.001), (0, -0.026), (-0.0035, -0.001), (-0.011, 0.003), (-0.0035, 0.007)]
wing = [(0.005, -0.03), (0.018, -0.026), (0.031, -0.012), (0.035, 0.006), (0.031, 0.027), (0.0265, 0.013), (0.024, 0.02), (0.02, 0.005), (0.0165, 0.01), (0.0145, -0.005), (0.008, -0.013)]
for o in (star, wing, mirror(wing)): paint(CR, [(a + C0.x, b + C0.y) for a, b in o], cf, off=0.0022, ds=0.01, r=0.0012, tone=1.15, mat='trim')
flush('plate')
# ...and what can be painted on it (`cwmark`: the ARMOUR PAINT row; unpainted, the game draws it in the plate's own colour)
CWP = dict(mat='cwmark', off=0.0062, ds=0.013, r=0.003)
for s, x in SIDES:
    flip = (lambda o: o) if x > 0 else mirror
    G = Lay(f'bell{s}'); m = shoulder_map(s, x); g = lambda u, v: G.near(m(u, v)[0] + m(u, v)[1] * 0.02)[0]
    paint(G, [(-0.0145, -0.044), (0.0145, -0.044), (0.021, 0.094), (-0.021, 0.094)], g, **{**CWP, 'off': 0.0085})
    for a, b in ((-0.108, -0.032), (0.032, 0.108)): paint(G, [(a, 0.036), (b, 0.036), (b, 0.056), (a, 0.056)], g, **{**CWP, 'off': 0.0022})
    P = Lay(f'pec{s}'); p = P.front(1); paint(P, flip([(0.03, 1.66), (0.09, 1.642), (0.17, 1.676), (0.166, 1.654), (0.09, 1.62), (0.03, 1.64)]), p, **{**CWP, 'off': 0.0022})
    D = Lay(f'blade{s}'); q = D.front(-1); paint(D, flip([(0.045, 1.725), (0.165, 1.752), (0.166, 1.724), (0.045, 1.697)]), q, **{**CWP, 'off': 0.0022})
    A = K.ARM[s]; V_ = Lay(f'guard{s}'); am = A.map(centre=math.pi / 2, R=0.07, even=lambda t, a: 0.066 - 0.012 * t); v_ = lambda u, v: V_.near(am(u, v)[0] + am(u, v)[1] * 0.024)[0]
    for a, b in ((-0.036, -0.012), (0.012, 0.036)): paint(V_, [(a, 0.175), (b, 0.175), (b, 0.195), (a, 0.195)], v_, **{**CWP, 'off': 0.0022})
flush('legion')
