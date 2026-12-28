# (part of jedi.py) HIS HAIR AND BEARDS. A style is a close cap over the scalp, cut to a clean hairline, with chunky
# tapered locks laid over it in the way it is combed, each its own tone: strands would shimmer at the game's distance, and
# clumps give the ink something to draw. Places on the head are (az, y, lift): degrees round from the brow (+ to armR),
# height, metres off the scalp.
import random
_ear = [i for i, p in enumerate(SKIN.v) if abs(p.x) > 0.084 and 2.05 < p.y < 2.165 and -0.05 < p.z < 0.045]
_P = [p.copy() for p in SKIN.v]; _nb = [set() for _ in _P]
for f in SKIN.f:
    for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; _nb[a].add(b); _nb[b].add(a)
for _ in range(120):      # (the scalp as if he had no ears)
    for i in _ear: _P[i] = sum((_P[j] for j in _nb[i]), Vector()) / len(_nb[i])
SCALP = BVHTree.FromPolygons(_P, SKIN.f); HC = Vector((0, 2.15, 0.0))
def scalp(az, y, lift=0.0):
    """the point on the head at an azimuth and height (above the crown it closes on the top)"""
    a = math.radians(az); d = Vector((math.sin(a), 0, math.cos(a))); top = 2.274
    if y <= 2.2: o = Vector((0, y, 0)); n = d; hit = SCALP.ray_cast(o + d * 0.4, -d)[0]
    else:      # over the crown the height bends round into an angle, so rows stay even
        el = smooth(0, 1, 0.5) * 0 + (y - 2.2) / (top - 2.2) * math.pi / 2; o = Vector((0, 2.2, 0)); n = (d * math.cos(el) + Vector((0, 1, 0)) * math.sin(el)).normalized(); hit = SCALP.ray_cast(o + n * 0.4, -n)[0]
    return (hit or o + n * 0.1) + n * lift
def through(pairs, x):
    """a smooth curve through (x, y) pairs"""
    if x <= pairs[0][0]: return pairs[0][1]
    for (a, b), (c, d) in zip(pairs, pairs[1:]):
        if x <= c: return lerp(b, d, smooth(a, c, x))
    return pairs[-1][1]
LINE = [(0, 2.203), (20, 2.206), (38, 2.198), (54, 2.174), (64, 2.14), (69, 2.108), (76, 2.106), (81, 2.15), (90, 2.158), (102, 2.152), (113, 2.115), (122, 2.06), (140, 2.036), (180, 2.034)]
hairline = lambda az, line=LINE: through(line, abs((az + 180) % 360 - 180))
def cap(lift, line=LINE, n=60, rows=9, tone=1.0, thick=0.002, comb=None, edge=0.8):
    """the close cap: lift(az, t) off the scalp, t 0 at the hairline and 1 at the crown"""
    M = Mesh(); R = []
    for k in range(-1, rows):
        t = max(0, k) / rows; ring = []
        for i in range(n):
            az = i / n * 360; y = lerp(hairline(az, line), 2.274, t ** 1.1 if t else 0); h = -0.002 if k < 0 else lift(az, t)
            ring.append(M.vert(scalp(az, y, h), tone * (edge if k <= 0 else 1.0) * (comb(az, t) if comb else 1)))
        R.append(ring)
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    c = M.vert(scalp(0, 2.274, lift(0, 1)), tone)
    for i in range(n): M.f.append((R[-1][i], R[-1][(i + 1) % n], c))
    return M.outward()
def lock(pts, w, th, tone=1.0, seg=8, tip=0.12, belly=0.35, out=None, root=0.55):
    """one lock: a lens-shaped tapered tube through points; w its half-width where fullest (at belly), th its thickness"""
    P = curve(pts, 0.004); P = [P[round(i / seg * (len(P) - 1))] for i in range(seg + 1)]; M = Mesh(); R = []
    for i, p in enumerate(P):
        t = i / seg; d = (P[min(seg, i + 1)] - P[max(0, i - 1)]).normalized(); o = (out(p) if out else (p - Vector((0, min(p.y, 2.2), 0)))).normalized(); s = d.cross(o).normalized(); o = s.cross(d).normalized()
        k = lerp(root, 1, smooth(0, belly, t)) * lerp(1, tip, smooth(belly, 1, t) ** 1.3)
        c = tone * lerp(0.72, 1.12, smooth(0, 0.6, t))
        R.append([M.vert(p + s * (w * k * u) + o * (th * k * v), c * e) for u, v, e in ((-1, -0.25, 0.7), (-0.5, 0.62, 1.0), (0.12, 1.0, 1.22), (0.68, 0.5, 1.0), (1, -0.25, 0.7))])
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    M.cap(R[0]); M.cap(R[-1]); return M.outward()
def style(name, variants, M, W=None, ink=0.5, mat='hair', **kw):
    file(f'jedi__{mat}__{name}__hair-{variants}', M, W, **({} if W else {'weight': {'head': 1}}), ink=ink, occlude=False, ao=0.6, **kw)
def tones(r): return r.choice((0.86, 0.95, 1.0, 1.08, 1.2))
def fall_w(lo, hi):
    """long hair: with the head above `hi`, half given to the chest by `lo`, so it lies on his shoulders when he turns"""
    return lambda p: {'head': 1 - 0.55 * smooth(hi, lo, p.y), 'chest': 0.55 * smooth(hi, lo, p.y) + 1e-5}

# ---- buzz, and the Padawan's crop: a film of short growth, its edge a clean line
style('capfilm', 'buzz', cap(lambda az, t: 0.0022 + 0.003 * smooth(0, 0.3, t), n=84, rows=16, tone=1.25, edge=1.0), ink=0)

# ---- short: cropped sides, the top combed forward from the crown and off to one side
def crop(seed, top, sweep, full=1.0):
    r = random.Random(seed); M = cap(lambda az, t: 0.003 + 0.0115 * full * smooth(0.05, 0.6, t), tone=0.8)
    def go(az0, y0, az1, y1, l0, l1, w): 
        k = [(lerp(az0, az1, t), lerp(y0, y1, t), lerp(l0, l1, t) + 0.006 * math.sin(math.pi * t)) for t in (0, 0.33, 0.67, 1)]
        M.join(lock([scalp(*q) for q in k], w, 0.0085, tones(r), seg=7, belly=0.55, root=0.7, tip=0.2))
    for y, y1, l, a0, n, w in ((2.264, 2.2, 0.0155, 58, 19, 0.0165), (2.232, 2.128, 0.0165, 66, 21, 0.018), (2.17, 2.075, 0.0125, 106, 13, 0.0175), (2.11, 2.036, 0.008, 124, 11, 0.0155)):      # round the back and the sides, falling with the growth
        for i in range(n):
            az = a0 + (i + 0.5) / n * (360 - 2 * a0) + r.uniform(-3, 3); go(az, y, az + r.uniform(-8, 8), max(y1, hairline(az) + 0.003) - r.uniform(-0.012, 0.008), l * full, l * full * 0.6, w)
    for i in range(7):      # the sides, close
        for sg in (1, -1):
            az = sg * (62 + i * 7.2); h = hairline(az); go(az, h + 0.045 + r.uniform(0, 0.02), az + sg * r.uniform(1, 7), h + r.uniform(0.0, 0.006), 0.007, 0.0025, 0.0115)
    for i in range(14):      # the fringe: off the brow, over to his left
        u = i / 13; az = lerp(58, -58, u) + r.uniform(-3, 3); a1 = az - sweep * r.uniform(0.7, 1.2); lo = hairline(a1) + r.uniform(-0.004, 0.006)
        P = [scalp(az * 0.7, 2.262, 0.012), scalp(az, 2.244, top), scalp(lerp(az, a1, 0.6), 2.228, top * 1.15), scalp(a1, lo + 0.004, top * 0.62)]
        M.join(lock(P, 0.0165, 0.011, tones(r), seg=8, belly=0.5))
    return M
style('crop', 'short', crop(3, 0.021, 22))
style('crop2', 'braid', crop(8, 0.013, 8, 0.55))

# ---- drawn back: every lock runs from the hairline over the crown to where it is tied
def drawn(seed, tie, lift, sides=True, rows=1.0):
    r = random.Random(seed); M = cap(lambda az, t: 0.004 + lift * smooth(0, 0.5, t), tone=0.8); az1, y1 = tie; T = scalp(az1, y1, lift + 0.006)
    n = 34
    for i in range(n):
        az = -180 + (i + 0.5) / n * 360 + r.uniform(-3, 3)
        if abs(az) > 168: continue
        h = hairline(az) + 0.002; A = scalp(az, h, 0.003); B = scalp(az, h + 0.022, 0.007); D = (A + T) / 2; d = (D - Vector((0, 2.19, -0.01))); q = Vector((0, 2.19, -0.01)); hit = SCALP.ray_cast(q + d.normalized() * 0.4, -d.normalized())[0] or D
        M.join(lock([A, B, hit + d.normalized() * (lift + 0.009), T + (hit - T) * 0.12], 0.0135, 0.0075, tones(r), seg=8, belly=0.35, tip=0.45, root=0.4))
    return M, T
TK, TK_T = drawn(5, (180, 2.243), 0.007); style('drawn', 'topknot', TK)

# ---- long: parted down the middle of the crown, over the ears' tops and behind them, down to the shoulders
def long_(seed, reach, part=6, wave=0.004, w=0.024, body=1.0, front=20, tuck=True):
    r = random.Random(seed); M = cap(lambda az, t: 0.004 + 0.012 * body * smooth(0, 0.5, t), tone=0.72)
    # what fills in behind the locks: a dark sheet from the nape to just short of their ends
    rows = []; e0 = reach + 0.03
    for y in [lerp(2.17, e0, k / 7) for k in range(8)]:
        ring = []
        for i in range(17):
            az = lerp(100, 260, i / 16); b = scalp(az, max(y, 2.07), 0.006 * body); d = Vector((b.x, 0, b.z)).normalized(); ring.append(M.vert(Vector((b.x, y, b.z)) + d * 0.014 * smooth(2.07, 1.92, y), 0.62))
        rows.append(ring)
    for a, b in zip(rows, rows[1:]): M.bridge(a, b, closed=False); M.bridge(b[::-1], a[::-1], closed=False)
    for layer, (drop, out, n) in enumerate(((0.0, 0.0, 19), (0.03, 0.006, 16))):
        for i in range(n):
            u = (i + 0.5 * layer) / (n - 1); sg = 1 if u < 0.5 else -1; az = sg * lerp(178, front + 8 * layer, abs(u - 0.5) * 2) + r.uniform(-3, 3); k = abs(az); lf = 0.013 * body + out; near = smooth(front, 100, k)
            top = scalp(part + sg * 5, lerp(2.212, 2.272, near ** 0.7), 0.007 + out); a2 = az if k > 95 else sg * lerp(86, 112, smooth(front, 95, k))
            P = [top]
            if k < 95: P += [scalp(sg * lerp(8, k, 0.75), lerp(2.222, 2.255, near), lf), scalp(sg * lerp(k, 74, 0.5), lerp(2.195, 2.225, near), lf), scalp(sg * lerp(k, 92, 0.85), 2.168, lf + 0.003)]
            else: P += [scalp(az, 2.255, lf), scalp(az, 2.21, lf), scalp(az, 2.15, lf)]
            base = scalp(a2, 2.09, 0.0); dr = Vector((base.x, 0, base.z)).normalized()
            for y, o in ((2.09, 0.01), (2.02, 0.014), (1.955, 0.022)):
                if y > reach - drop + 0.02: P.append(Vector((base.x, y, base.z)) + dr * (o * body + out + wave * math.sin(y * 62 + i * 1.7)))
            P.append(Vector((base.x, reach + drop * 0.6 + r.uniform(-0.012, 0.012), base.z)) + dr * (0.026 + out + r.uniform(-0.006, 0.01)))
            M.join(lock(P, w * r.uniform(0.8, 1.15), 0.0115, tones(r), seg=14, belly=0.5, tip=0.3))
    return M
LG = long_(11, 1.9); style('long', 'long', LG, [top4(fall_w(1.9, 2.06)(p)) for p in LG.v])
# ---- to the collar, loose and wavy
WV = long_(23, 1.985, part=-9, wave=0.009, w=0.027, body=1.35, front=26); style('waves', 'waves', WV, [top4(fall_w(1.95, 2.05)(p)) for p in WV.v])
# ---- swept back from a clean line, down to the nape
def swept(seed=9, lift=0.012):
    r = random.Random(seed); M = cap(lambda az, t: 0.004 + lift * smooth(0, 0.4, t), tone=0.78)
    for i in range(12):      # the back, down to the nape
        az = 180 + (i - 5.5) * 12 + r.uniform(-3, 3); M.join(lock([scalp(az, 2.235, lift), scalp(az, 2.18, lift + 0.003), scalp(az, 2.11, lift * 0.9), scalp(az, max(2.045, hairline(az) + 0.004) + r.uniform(0, 0.012), 0.004)], 0.018, 0.009, tones(r), seg=8, belly=0.5, tip=0.25))
    for i in range(25):      # from the brow and temples, back over the crown and round above the ears
        u = (i + 0.5) / 25 * 2 - 1; sg = 1 if u > 0 else -1; k = abs(u) * 78; q = k / 78; h = hairline(k)
        M.join(lock([scalp(sg * k, h + 0.001, 0.002), scalp(sg * lerp(k, 100, 0.12), h + 0.022, lift * 0.9), scalp(sg * lerp(k, 150, 0.45), lerp(2.262, 2.205, q), lift + 0.004), scalp(sg * lerp(k, 172, 0.78), lerp(2.236, 2.17, q), lift + 0.003), scalp(sg * lerp(176, 126, q) + r.uniform(-4, 4), lerp(2.17, 2.08, q) + r.uniform(-0.01, 0.01), 0.007)], 0.0165, 0.0095, tones(r), seg=10, belly=0.4, tip=0.3, root=0.55))
    return M
style('swept', 'swept', swept())
# ---- coils: a close, round head of tight curls with a sharp hairline
def coils():
    r = random.Random(4); C = []
    for i in range(330):
        y = 1 - 2 * (i + 0.5) / 330; a = i * 2.399963; C.append(Vector((math.cos(a) * math.sqrt(1 - y * y), y, math.sin(a) * math.sqrt(1 - y * y))))
    def near(az, t):
        p = (scalp(az, lerp(hairline(az, L), 2.274, t)) - Vector((0, 2.17, 0))).normalized(); return max(p.dot(c) for c in C)
    L = [(0, 2.2), (30, 2.2), (46, 2.198), (52, 2.172), (60, 2.166), (67, 2.12), (77, 2.12), (81, 2.15), (90, 2.158), (102, 2.152), (113, 2.115), (122, 2.06), (140, 2.036), (180, 2.034)]
    return cap(lambda az, t: 0.003 + 0.019 * smooth(0, 0.25, t) + 0.007 * smooth(0.99, 0.9992, near(az, t)), line=L, n=104, rows=26, comb=lambda az, t: lerp(0.6, 1.3, smooth(0.99, 0.9985, near(az, t))))
style('coils', 'coils', coils(), ink=0.6)
# ---- locs: ropes drawn back off the face, falling behind the ears to the shoulders
def locs(seed=6):
    r = random.Random(seed); M = cap(lambda az, t: 0.003 + 0.004 * smooth(0, 0.2, t), n=72, rows=14, tone=0.75)
    for row, (y, l, n, drop) in enumerate(((2.262, 0.022, 11, 1.915), (2.235, 0.017, 15, 1.9), (2.2, 0.013, 17, 1.925), (2.155, 0.011, 11, 1.945))):
        for i in range(n):
            az = -168 + (i + 0.5) / n * 336 + r.uniform(-4, 4)
            if y < 2.17: az = 180 + (az / 168) * 72
            k = abs((az + 180) % 360 - 180); sg = 1 if (az + 180) % 360 - 180 > 0 else -1; a2 = sg * max(k, lerp(98, 176, smooth(0, 168, k))); y0 = max(y, hairline(az) + 0.004)
            P = [scalp(az, y0, 0.002), scalp(lerp(sg * k, a2, 0.35), min(2.268, y0 + 0.014), l), scalp(lerp(sg * k, a2, 0.75), lerp(y0, 2.2, 0.4), l + 0.004), scalp(a2, 2.14, l + 0.003)]
            b = scalp(a2, 2.08); d = Vector((b.x, 0, b.z)).normalized(); P += [Vector((b.x, 2.04, b.z)) + d * (l + 0.004), Vector((b.x, 1.97, b.z)) + d * (l + 0.014), Vector((b.x, drop + r.uniform(-0.015, 0.015), b.z)) + d * (l + 0.02 + r.uniform(-0.004, 0.006))]
            Q = curve(P, 0.017); tn = tones(r); T = tube(Q, [0.0078 * (0.92 + 0.16 * (j % 2)) * (0.6 if j in (0, len(Q) - 1) else 1) for j in range(len(Q))], n=5, tone=tn)
            T.s = [c * (0.85 if (j // 5) % 2 else 1.12) for j, c in enumerate(T.s)]; M.join(T)
    return M
LC = locs(); style('locs', 'locs', LC, [top4(fall_w(1.9, 2.05)(p)) for p in LC.v])

# ================= BEARDS: grown on the jaw, one solid shape with a clean top line =================
_ids = [i for i in range(len(ids)) if BP[ids[i]].z > -0.06 and 1.9 < BP[ids[i]].y < 2.16]; _in = set(_ids)
JV, JQ, JN, JW, JF, _mid = [], [], [], [], [], {}
_at = {}
for i in _ids: _at[i] = len(JV); JV.append(SKIN.v[i]); JQ.append(BP[ids[i]].copy()); JN.append(_calm[i]); JW.append(skin_w(ids[i]))
def _half(a, b):
    k = (min(a, b), max(a, b))
    if k not in _mid:
        _mid[k] = len(JV); JV.append((JV[a] + JV[b]) / 2); JQ.append((JQ[a] + JQ[b]) / 2); JN.append((JN[a] + JN[b]).normalized())
        JW.append(top4({n: (JW[a].get(n, 0) + JW[b].get(n, 0)) / 2 for n in {*JW[a], *JW[b]}}))
    return _mid[k]
for f in SKIN.f:      # (each face cut in four, for a finer edge)
    if not all(i in _in for i in f): continue
    a, b, c = [_at[i] for i in f]; x, y, z = _half(a, b), _half(b, c), _half(c, a); JF += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
JQ = [Vector((abs(q.x), q.y, q.z)) for q in JQ]
def beard(name, variants, field, depth, mat='hair-matte', ink=0.0, clump=0.0, tone=1.0):
    """field(q) metres inside its edge (q: the raw head, |x|); depth(q) its body, built up over the first centimetre"""
    F = [field(q) for q in JQ]; keep = [f for f in JF if max(F[i] for i in f) > -0.0005]; id_ = sorted({i for f in keep for i in f}); at = {o: n for n, o in enumerate(id_)}; M = Mesh()
    for i in id_:
        q = JQ[i]; g = F[i]; k = smooth(-0.0005, 0.009, g); st = math.sin(q.x * 300 + q.y * 110 + 2 * math.sin(q.y * 160)); h = lerp(-0.0022, 0.0012, smooth(-0.0012, 0.0004, g)) + depth(q) * k + clump * k * st
        M.vert(JV[i] + JN[i] * h, tone * lerp(0.8, 1.0 + (0.14 * st if clump else 0), k))
    M.f = [tuple(at[i] for i in f) for f in keep]
    file(f'jedi__{mat}__{name}__beard-{variants}', M, [JW[i] for i in id_], ink=ink, occlude=False, ao=0.4)
ell = lambda q, cy, a, b: (math.hypot(q.x / a, (q.y - cy) / b) - 1) * min(a, b)      # metres outside an ellipse on the face, about
NOSEW = lambda q: q.z - 0.09
CHEEK = [(0.028, 2.142), (0.044, 2.124), (0.062, 2.082), (0.085, 2.052), (0.108, 2.036), (0.125, 2.03)]
def f_full(q):
# (the cheek line: down from the sideburn, where it meets the hair, in a hollow curve to the corner of the mouth)
    top = through(CHEEK, q.z); neck = lerp(1.972, 1.99, smooth(0.0, 0.07, q.x)) - 0.028 * smooth(0.035, 0.1, q.z)
    return min(top - q.y, ell(q, 2.0335, 0.036, 0.0175) if q.z > 0.1 else 1, q.y - neck, (q.z - 0.018) * 0.7 + max(0, 2.0 - q.y) * 0.0, 0.0905 + 1.0 * max(0, q.z - 0.035) + 0.5 * max(0, 2.07 - q.y) - q.x)
f_lip = lambda q: min(q.y - 2.0458 + 0.35 * max(0, q.x - 0.018), 2.0645 - q.x * 0.3 - q.y, 0.0405 - q.x - 0.9 * max(0, q.y - 2.047), q.z - 0.1)
f_chin = lambda q: min(2.0165 + 0.12 * q.x - q.y, 0.03 - q.x, q.y - 1.962 + 0.0, q.z - 0.085)
f_ring = lambda q: min(ell(q, 2.034, 0.0325, 0.0125), -ell(q, 2.026, 0.0445, 0.0365), q.z - 0.09)
beard('full', 'full', lambda q: max(f_full(q), f_lip(q)), lambda q: 0.0025 + 0.0095 * smooth(2.05, 1.985, q.y) * smooth(0.02, 0.07, q.z) + 0.004 * smooth(0.05, 0.0, q.x) * smooth(2.02, 1.98, q.y), clump=0.0011, ink=0.35)
# (short growth past its edge, see-through, so it thins out over the cheek and doesn't end like a sheet)
beard('shadefilm', 'full', lambda q: f_full(q) + 0.0055, lambda q: 0.0004, mat='stubble')
beard('goatee', 'goatee', lambda q: max(f_chin(q), f_lip(q), f_ring(q)), lambda q: 0.003 + 0.0085 * smooth(2.015, 1.985, q.y) * smooth(0.036, 0.01, q.x), clump=0.0008)
beard('lip', 'moustache', f_lip, lambda q: 0.0045, clump=0.0006)
beard('stubblefilm', 'stubble', lambda q: max(f_full(q), f_lip(q), f_chin(q)), lambda q: 0.0004, mat='stubble')
