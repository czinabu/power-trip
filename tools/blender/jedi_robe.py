# (part of jedi.py) THE OUTER ROBE AND THE HOOD: heavy wool, a size out from everything under it. The robe's skirts are
# real cloth in the game (jedi.js outerRobe); its body, bell sleeves, cowl and hood are these.
# Cut as the films' robes are: it hangs straight from the shoulders with no waist, in long folds that run on into the
# skirts; the sleeves widen all the way to an open bell, longest underneath; the hood is one with the robe, a big soft bag
# that falls from the crown onto the shoulders when it is up, and to the middle of the back when it is down.
gap = lambda y: 0.118 + max(0, 1.9 - y) * 0.075     # the front stands open in a long V that widens to the hem
WRIST = 0.97
HEMY = 1.23       # the body's hem, just under the belt: from here down it is the skirts, pinned to this very edge (jedi.js outerRobe reads it), so the two are one robe
def laid(p, on, off, reach=0.09):
    """p, let out of the cloth under it"""
    hit, n = on.near(p); d = (p - hit).dot(n); return p + n * (off - d) if d < off and (p - hit).length < reach else p
# On the rig his arms hang in against his sides, so the robe is cut on him with his arms held out and folded down at the end:
# that way the sleeves and the body are one cloth with a clean armpit
OUT = math.radians(58)
def turned(p, s, a):
    o = K.UPPER[s].a; a = a if s == 'R' else -a; x, y = p.x - o.x, p.y - o.y; return Vector((o.x + x * math.cos(a) - y * math.sin(a), o.y + x * math.sin(a) + y * math.cos(a), p.z))
def armed(w): return sum(x for n, x in w.items() if n.startswith('armR')), sum(x for n, x in w.items() if n.startswith('armL'))
def swing(p, w, a):
    r, l = armed(w); return p * (1 - r - l) + (turned(p, 'R', a) * r if r else Vector()) + (turned(p, 'L', a) * l if l else Vector())
opened = lambda V, W: [swing(p, w, OUT) for p, w in zip(V, W)]
_v, _f = [], []
for q in PIECES:      # what lies under it, and must not come through
    last = (q['name'].split('__') + [''])[3]
    if last in ('torso-tunic', 'torso-tunic+plain+armour', 'arms-sleeves') and '__pouch' not in q['name'] and '__capsule' not in q['name'] or '__pec' in q['name'] or '__ribsin' in q['name']:
        k = len(_v); _v += opened(q['M'].v, q['W']); _f += [tuple(i + k for i in f) for f in q['M'].f]
UNDER_ = BVHTree.FromPolygons(_v, _f)
BO, BO_ = opened(BP, BW), None; BO_ = BVHTree.FromPolygons(BO, BF)
def bodyw(p):
    """the weights of the body under a point; a sleeve turns with the elbow, never with the wrist"""
    hit, _, i, _ = BO_.find_nearest(p); acc = {}
    for j in BF[i]:
        k = 1 / (0.01 + (BO[j] - hit).length)
        for n, x in BW[j].items():
            n = n.split('.')[0] + '.el' if n.startswith('arm') and n.split('.')[1][:2] in ('wr', 'tw', 'f1', 'f2', 'f3', 'f4', 'f5') else n; acc[n] = acc.get(n, 0) + x * k
    t = sum(acc.values()); return {n: x / t for n, x in acc.items()}
def bell(d, a):
    """the sleeve's half-width, d metres down from the shoulder, a the angle round the arm: slim on the side toward him, hanging long behind and below"""
    along = clamp((d - 0.10) / (UL + FL - 0.10)); b = smooth(0.25, 1.0, along); inn = 0.5 - 0.5 * math.sin(a); out = (0.5 + 0.5 * math.cos(a - 2.55)) ** 1.4
    return lerp(interp([(-0.075, 0.0), (-0.06, 0.035), (-0.03, 0.068), (0.02, 0.090), (0.10, 0.102)], d), 0.098 - 0.024 * inn + 0.018 * b * (1 - inn) + 0.115 * out * b ** 1.5, smooth(0.02, 0.1, d)) + 0.030 * math.cos(a) ** 2 * smooth(-0.03, 0.10, d) * smooth(0.34, 0.2, d)      # (room for the shoulder's own depth)
def slab(rings):
    M = Mesh(); R = [M.ring(r) for r in rings]
    for p, q in zip(R, R[1:]): M.bridge(p, q)
    M.cap(R[0], True); M.cap(R[-1]); return M.outward()
# the trunk's sections: height, half-width, how far out in front, how far behind. A column from the breast down, clear of the belt and its pouches, ending just over the skirts (jedi.js outerRobe)
YOKE = [(1.02, 0.270, 0.268, 0.270), (1.28, 0.262, 0.262, 0.260), (1.42, 0.268, 0.256, 0.254), (1.55, 0.262, 0.254, 0.246), (1.68, 0.244, 0.252, 0.230), (1.75, 0.228, 0.240, 0.208), (1.81, 0.232, 0.222, 0.192), (1.87, 0.226, 0.190, 0.174), (1.92, 0.196, 0.156, 0.154), (1.955, 0.158, 0.128, 0.134), (1.99, 0.122, 0.108, 0.120), (2.03, 0.108, 0.100, 0.110)]
yoke = lambda y: tuple(interp([(q[0], q[k]) for q in YOKE], y) for k in (1, 2, 3))
SQ = 2 / 2.8      # (a little squarer than an ellipse, as a chest is)
def ringat(y, n=64):
    out = []; rx, zf, zb = yoke(y)
    for i in range(n): b = -i / n * math.tau; c, q = math.cos(b), math.sin(b); out.append((math.copysign(abs(q) ** SQ, q) * rx, y, -math.copysign(abs(c) ** SQ, c) * (zf if c < 0 else zb)))
    return out
def armring(s, d, n=40):
    A = K.UPPER[s] if d <= UL else K.ARM[s]; c = A.a + A.ax * (d if d <= UL else d - UL); return [turned(c + A.dir(i / n * math.tau) * max(0.004, bell(d, i / n * math.tau)), s, OUT) for i in range(n)]
_solid = [slab([ringat(1.02 + 0.02 * i) for i in range(51)])] + [slab([armring(s, -0.074 + 0.02 * i) for i in range(int((UL + FL * WRIST + 0.18) / 0.02))]) for s in 'RL']
_solid += [slab([[(x * 0.205 + math.sin(i / 24 * math.tau) * 0.100 * math.cos(e), 1.825 + 0.100 * math.sin(e), math.cos(i / 24 * math.tau) * 0.165 * math.cos(e)) for i in range(24)] for e in [math.radians(-85 + 17 * k) for k in range(11)]]) for x in (1, -1)]      # (and the slope of the shoulder between them)
def one_skin(Ms, size):
    """solids that run into each other, made one"""
    V, F = [], []
    for M in Ms: k = len(V); V += [tuple(p) for p in M.v]; F += [tuple(i + k for i in f) for f in M.f]
    me = bpy.data.meshes.new('r'); me.from_pydata(V, [], F); ob = bpy.data.objects.new('r', me); scene.collection.objects.link(ob)
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = size
    em = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); out = [v.co.copy() for v in em.vertices], [tuple(p.vertices) for p in em.polygons]; bpy.data.objects.remove(ob); return out
ROBE = Mesh(); ROBE.v, ROBE.f = one_skin(_solid, 0.012); _nb = [set() for _ in ROBE.v]
for f in ROBE.f:
    for i in range(len(f)): _nb[f[i]].add(f[i - 1]); _nb[f[i - 1]].add(f[i])
def spread(X, n, k=0.5):
    for _ in range(n): X = [x * (1 - k) + sum((X[j] for j in nb), X[0] * 0) * (k / len(nb)) for x, nb in zip(X, _nb)]
    return X
def let_out(clear, soft=True):
    """wherever something under it stands prouder"""
    n = normals(ROBE.v, ROBE.f); out = []
    for p, m in zip(ROBE.v, n): hit = UNDER_.ray_cast(p + m * 0.07, -m, 0.14)[0]; out.append(max(0.0, clear - (p - hit).dot(m)) if hit else 0.0)
    out = [1.3 * o for o in spread(out, 4)] if soft else [max(o, sum(out[j] for j in nb) / len(nb)) for o, nb in zip(out, _nb)]
    ROBE.v = [p + m * min(o, 0.03) for p, m, o in zip(ROBE.v, n, out)]
ROBE.v = spread(ROBE.v, 12)
for _ in range(6): let_out(0.028); ROBE.v = spread(ROBE.v, 2)
# its folds
pleat = lambda b: math.cos(8 * b + 0.9 * math.sin(2 * b))      # the long ones down his back, b the angle from the middle of it: the skirts fall in the same ones
def fold(p, n, arm):
    """(how far out, how it is painted)"""
    u = smooth(0.35, 0.85, arm); h = tone = 0.0
    if u < 1:
        rx, zf, zb = yoke(p.y); w = pleat(math.atan2(p.x / rx, -p.z / (zf if p.z > 0 else zb))) * smooth(1.86, 1.35, p.y); h += (1 - u) * w * lerp(0.006, 0.018, smooth(1.75, 1.1, p.y)); tone += 0.24 * w * (1 - u)
    if u > 0:
        s, d, a = on_arm(turned(p, 'R' if p.x > 0 else 'L', -OUT)); x = 1 if s == 'R' else -1
        w = (ridge(a * 3 + d * 5 * x + 0.8, 1.5) - 0.35) * smooth(0.10, 0.35, d)      # long folds down to the cuff
        w2 = ridge((d - UL) * 46 + 1.2 * math.sin(a) + 0.3) * bump(d, UL, 0.09) * (0.4 + 0.6 * (0.5 + 0.5 * math.cos(a)))      # crushed at the elbow
        h += u * (0.020 * max(w, -0.2) * smooth(0.1, 0.5, d) + 0.010 * w2); tone += u * (0.30 * w + 0.2 * w2)
    return h, 0.92 * (1 + tone)
W_ = [bodyw(p) for p in ROBE.v]; _jn = sorted({n for w in W_ for n in w}); _wv = {n: spread([w.get(n, 0.0) for w in W_], 14) for n in _jn}; W_ = [{n: _wv[n][i] for n in _jn if _wv[n][i] > 1e-3} for i in range(len(ROBE.v))]
def belted(p, w):
    """his hips alone carry its hem, as they do the skirts: no thigh or twist of the back can part the two"""
    u = smooth(1.50, 1.30, p.y) * (1 - smooth(0.2, 0.5, sum(armed(w)))); o = {n: x * (1 - u) for n, x in w.items()}; o['hips'] = o.get('hips', 0) + u * sum(w.values()); return o
W_ = [belted(p, w) for p, w in zip(ROBE.v, W_)]; _jn = sorted(set(_jn) | {'hips'})
_h = [fold(p, n, sum(armed(w))) for p, n, w in zip(ROBE.v, normals(ROBE.v, ROBE.f), W_)]; ROBE.v = [p + n * h for p, n, (h, _) in zip(ROBE.v, normals(ROBE.v, ROBE.f), _h)]; ROBE.s = [clamp(t, 0.6, 1.3) for _, t in _h]
let_out(0.022, False); ROBE.v = spread(ROBE.v, 1, 0.3)
# cut open: the hem, the neck, the cuffs, and the front along the line of the V
_bm = bmesh.new(); _la = {n: _bm.verts.layers.float.new(n) for n in _jn}; _ls = _bm.verts.layers.float.new('shade'); _vs = [_bm.verts.new(p) for p in ROBE.v]
for v, w, t in zip(_vs, W_, ROBE.s):
    v[_ls] = t
    for n, x in w.items(): v[_la[n]] = x
for f in ROBE.f: _bm.faces.new([_vs[i] for i in f])
def cut(co, no, on, clear=True):
    fs = [f for f in _bm.faces if on(f.calc_center_median())]
    bmesh.ops.bisect_plane(_bm, geom=list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs, dist=1e-4, plane_co=co, plane_no=no, clear_outer=clear)
cut((0, HEMY, 0), (0, -1, 0), lambda p: abs(p.x) < 0.33 and p.y < 1.3); cut((0, 1.975, 0), (0, 1, 0), lambda p: abs(p.x) < 0.3 and p.y > 1.9)
for s in 'RL':      # (the cuff slants: longest behind)
    A = K.ARM[s]; e = A.a + A.ax * (WRIST * A.L); c = turned(e, s, OUT); cut(c, (turned(e + A.ax + Vector((0, 0, 0.28)), s, OUT) - c).normalized(), lambda p: (p - c).length < 0.35)
for x in (1, -1):      # (the cloth is slid over till the line stands straight, cut, and slid back)
    for v in _bm.verts: v.co.x -= x * gap(v.co.y)
    cut((0, 0, 0), (1, 0, 0), lambda p: p.z > 0 and abs(p.x) < 0.1, False)
    for v in _bm.verts: v.co.x += x * gap(v.co.y)
bmesh.ops.delete(_bm, geom=[f for f in _bm.faces if (lambda p: p.z > 0 and abs(p.x) < gap(p.y))(f.calc_center_median())], context='FACES')
bmesh.ops.delete(_bm, geom=[v for v in _bm.verts if not v.link_faces], context='VERTS'); _bm.verts.index_update()
ROBE.v = [v.co.copy() for v in _bm.verts]; ROBE.f = [tuple(v.index for v in f.verts) for f in _bm.faces]; ROBE.s = [v[_ls] for v in _bm.verts]
W_ = [top4({n: v[l] for n, l in _la.items() if v[l] > 1e-3}) for v in _bm.verts]; _bm.free()
OPEN_ = Mesh(); OPEN_.v, OPEN_.f, OPEN_.s = ROBE.v, ROBE.f, ROBE.s
ROBE.v = [swing(p, w, -OUT) for p, w in zip(ROBE.v, W_)]      # and his arms let down
# with them down, the creases that makes at the armpits and over the shoulders are drawn smooth, clear of the shoulders under them
_nb = [set() for _ in ROBE.v]; _rim = {}
for f in ROBE.f:
    for i in range(len(f)): _nb[f[i]].add(f[i - 1]); _nb[f[i - 1]].add(f[i]); k = tuple(sorted((f[i], f[i - 1]))); _rim[k] = _rim.get(k, 0) + 1
_rim = {i for k, c in _rim.items() if c == 1 for i in k}; DOWN_ = Skin(*[q['M'] for q in PIECES if '__tunic__torso-tunic' in q['name'] or '__tab' in q['name'] or '__pec' in q['name']])
_soft = [0 if i in _rim else max(bump(sum(armed(w)), 0.5, 0.33) * smooth(1.50, 1.62, p.y), smooth(1.76, 1.84, p.y) * smooth(0.12, 0.17, abs(p.x))) for i, (p, w) in enumerate(zip(ROBE.v, W_))]
for k in range(16):
    ROBE.v = [p.lerp(sum((ROBE.v[j] for j in nb), Vector()) / len(nb), 0.6 * x) if x > 0.02 else p for p, x, nb in zip(ROBE.v, _soft, _nb)]
    if k % 4 == 3: ROBE.v = [laid(p, DOWN_, 0.020, 0.05) if x > 0.02 and p.y > 1.78 else p for p, x in zip(ROBE.v, _soft)]
RSK_M = ROBE; RSK = Skin(ROBE); R2, W2 = thicken(ROBE, W_, 0.007, 0.45); _core = [sum(x for n, x in w.items() if n.startswith('arm')) < 0.5 for w in W2]
_hem = {i for i, p in enumerate(ROBE.v) if _core[i] and p.y < HEMY + 0.004}; _k = len(ROBE.v)      # (its hem is not an edge: no wall there, and no worn light on it, or a pale line ran round him where the skirts go on)
R2.f = [f for f in R2.f if not (min(f) < _k <= max(f) and all(i % _k in _hem for i in f))]
for i in _hem: R2.s[i] = ROBE.s[i]
# (nor in the creases under his arms and inside his elbows: cloth folds into itself there as he bends them, and the ink came through in black shards)
def crease(p, w):
    a = sum(armed(w)); s, d, b = on_arm(p) if a > 0.5 else ('R', 0, 0)
    return max(smooth(0.05, 0.2, a) * smooth(0.98, 0.85, a) * smooth(1.84, 1.76, p.y), smooth(0.13, 0.07, abs(d - UL)) * smooth(-0.02, 0.03, p.z - K.ARM[s].a.z) if a > 0.5 else 0.0)
_crease = {(round(p.x, 5), round(p.y, 5), round(p.z, 5)): 1 - crease(p, w) for p, w in zip(R2.v, W2)}
R2.s = [max(t, 0.9 * min(1, 2 * crease(p, w))) for t, p, w in zip(R2.s, R2.v, W2)]      # (and there its inside is no darker than its outside)
file('jedi__robe__robe__robe-outer', R2, W2, occlude=False, ao=0.3)
_low = {(round(p.x, 5), round(p.y, 5), round(p.z, 5)) for p, c in zip(R2.v, _core) if c and p.y < HEMY + 0.035}      # no line and no lit edge where the body runs on into the skirts
PIECES[-1]['ink'] = lambda p: (lambda q: 0.0 if q in _low else _crease.get(q, 1.0))((round(p.x, 5), round(p.y, 5), round(p.z, 5)))
# ---- the cowl: cloth lying on the shoulders, laid out by rays from a point inside the chest
CO = Vector((0, 1.80, -0.02))
def cowlw(p, share=0.45):
    """on the chest, the shoulders under it giving it only part (`share`) of their swing"""
    w = weights_at(p); arm = {n: x * share for n, x in w.items() if n.startswith('arm')}; r = sum(arm.values()); out = {n: x for n, x in arm.items()}; out['chest'] = out.get('chest', 0) + (1 - r); return out
behind = lambda az: 0.5 - 0.5 * math.cos(math.radians(az))      # 0 at the throat, 1 behind
shirt = Skin(TRUNK_, *[q['M'] for q in PIECES if '__tab' in q['name'] or '__band' in q['name'] or '__blade' in q['name'] or '__pec' in q['name']], TUNIC)
# ---- the hood: one bag of cloth sewn to the robe's front edges at the collarbones, up or down. Its folds all leave from
#      those two corners, so it is laid out as a fan of arches hinged there
HX, HY, HZ = 0.116, 1.885, 0.108      # the corner of the neckline, his right one (the hood is hinged there)
def even(M, R, times):
    """a net of cloth drawn smooth (its edges only along themselves)"""
    for _ in range(times):
        q = {}
        for i in range(len(R)):
            for j in range(len(R[0])):
                nb = [R[a][b] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a < len(R) and 0 <= b < len(R[0])]
                if len(nb) < 4: nb = [R[i][b] for b in (j - 1, j + 1)] if 0 < j < len(R[0]) - 1 else [R[a][j] for a in (i - 1, i + 1)] if 0 < i < len(R) - 1 else [R[i][j]]
                q[R[i][j]] = M.v[R[i][j]].lerp(sum((M.v[k] for k in nb), Vector()) / len(nb), 0.4)
        for k, p in q.items(): M.v[k] = p
# up: each arch by the angle its plane leans from upright (forward +): how far its top stands from the hinge, its half-width.
# It is a heavy bag that RESTS on the crown of his head, and only stands clear of him in front, behind and at the sides
FAN = [(15, 0.374, 0.120), (13, 0.385, 0.128), (6, 0.394, 0.136), (-4, 0.404, 0.143), (-15, 0.422, 0.148), (-27, 0.432, 0.156), (-39, 0.414, 0.166), (-50, 0.394, 0.178),
       (-60, 0.376, 0.192), (-69, 0.363, 0.207), (-77, 0.356, 0.222), (-85, 0.354, 0.236), (-92, 0.352, 0.246), (-98, 0.346, 0.250)]
def fan(x, k):
    i = min(len(FAN) - 2, int(x)); f = x - i; P = [FAN[max(0, i - 1)][k], FAN[i][k], FAN[i + 1][k], FAN[min(len(FAN) - 1, i + 2)][k]]
    return 0.5 * ((2 * P[1]) + (P[2] - P[0]) * f + (2 * P[0] - 5 * P[1] + 4 * P[2] - P[3]) * f * f + (3 * P[1] - P[0] - 3 * P[2] + P[3]) * f ** 3)
collar = Skin(RSK_M)
def hoodw(p):
    u = smooth(1.97, 2.13, p.y); w = {k: x * (1 - u) for k, x in cowlw(p).items()}; w['head'] = w.get('head', 0) + u; return top4(w)
def raised(name, hair, crown=Skin(SKIN)):
    """the raised hood, resting on his scalp, or as far over it as his hair is deep (evenly: laid on the locks themselves it went lumpy)"""
    H_ = Mesh(); RR = []; n = 36; m = 34
    for j in range(m + 1):
        x = j / m * (len(FAN) - 1); ang, R_, w_ = fan(x, 0), fan(x, 1), fan(x, 2); row = []
        R_ += hair * smooth(-75, -35, ang); w_ += 0.4 * hair * smooth(-75, -35, ang)
        back = smooth(-34, -62, ang); hem = smooth(11.6, 13, x)
        for i in range(n + 1):
            a = i / n * math.pi; c, q = math.cos(a), math.sin(a) ** 0.88; sd = 1 if c > 0 else -1; side = abs(c)
            # swags: cloth slumped behind the neck in deep curves from shoulder to shoulder, fine pulls toward the corners in front
            sw = math.cos((ang + 7 * math.sin(a * 2 + 0.5)) * 0.262 + 0.6) * back * (1 - hem) * smooth(0.05, 0.4, q)
            pu = ridge(ang * 0.21 + 2.2 * q + sd * 0.4, 1.7) * smooth(0.95, 0.4, q) * smooth(0.04, 0.2, q) * smooth(1, 4, x) * (1 - back)
            lean = math.radians(ang + 2.5 * math.sin(a * 2) * smooth(5, 0, x)); r = R_ * q + 0.013 * sw + 0.010 * pu * q
            X = sd * lerp(HX, w_, smooth(0, 0.42, q)) * side ** 0.70 * (1 + 0.05 * sw + 0.07 * pu)
            p = Vector((X, HY + r * math.cos(lean), HZ + r * math.sin(lean)))
            if x > 9:      # its lower edge lies down on the shoulders, then turns under
                hit, nn = collar.near(p); d = (p - hit).dot(nn); most = lerp(0.06, 0.003, smooth(9, 13, x)); p = p - nn * max(0, d - most) * smooth(8, 12, x)
            p = laid(p, collar, 0.012 - 0.010 * hem)
            row.append(H_.vert(p, clamp(0.94 + 0.24 * sw + 0.26 * pu, 0.62, 1.3) * (1.35 if j == 1 else 1.0) * lerp(1, 0.8, hem)))
        RR.append(row)
    even(H_, RR, 3)
    for _ in range(3):      # (0.014 of cloth, and a hair's breadth)
        H_.v = [laid(p, crown, 0.018 + hair, 0.09) if p.y > 2.12 else p for p in H_.v]; even(H_, RR, 1)
    H_.v = [laid(p, crown, 0.017 + hair, 0.09) if p.y > 2.12 else p for p in H_.v]
    for a, b in zip(RR, RR[1:]): H_.bridge(a, b, closed=False)
    f = H_.f[(m // 4) * n + n // 2]
    if (H_.v[f[1]] - H_.v[f[0]]).cross(H_.v[f[2]] - H_.v[f[0]]).y < 0: H_.f = [tuple(reversed(q)) for q in H_.f]
    H2, _ = thicken(H_, None, 0.014, 0.30)
    file(name, H2, [hoodw(p) for p in H2.v], occlude=False, ao=0); return [H_.v[k] for k in RR[round(0.86 * m)]]      # (a line just above its hem)
raised('jedi__robe__hood__head-hood__!hair-bald+buzz', 0.032)
LINE = raised('jedi__robe__hoodb__head-hood__hair-bald+buzz', 0.0)
# Without the outer robe the raised hood falls into this: a short mantle over the shoulders. Its front edges leave from the
# hood's two corners and fall together to a V at the breastbone, so the brim and the mantle are one line; nothing of it may stand
# higher than those corners in front, or it is a collar folded up at his jaw. Behind, it ends inside the hood, whose hem is the only one there
_l = [(p - CO) for p in LINE if p.x >= 0]; _l = sorted((math.degrees(math.atan2(d.x, d.z)), math.degrees(math.asin(d.y / d.length)), d.length) for d in _l)
CAZ = _l[0][0]; under = lambda f, k: interp([(q[0], q[k]) for q in _l], f)      # the hood's own line round him: (azimuth, elevation, how far from CO)
STRAP = [(-0.200, 1.915, 0.078), (-0.165, 1.880, 0.100), (-0.105, 1.800, 0.165), (0.0, 1.690, 0.200)]      # (the Battlemaster's strap, prizes_jedi.py `path`: over his left breast)
STRAP = [(Vector(a).lerp(Vector(b), i / 6) - CO).normalized() for a, b in zip(STRAP, STRAP[1:]) for i in range(7)]
def mantle(on, off, over=0, rows=14, n=72):
    """off: how far out it lies on his breast; over: how much further where it crosses the strap"""
    M = Mesh(); P = []
    for k in range(rows + 1):
        t = k / rows; row = []; open_ = lerp(CAZ + 1, 5, t ** 0.8)
        for i in range(n + 1):
            az = lerp(open_, 360 - open_, i / n); f = min(az, 360 - az)
            top = under(f, 1); hem = min(top - 4, lerp(-17, 14, smooth(8, 70, f)) + 14 * smooth(95, 130, f))
            a, el = math.radians(az), math.radians(lerp(top, hem, t)); d = Vector((math.sin(a) * math.cos(el), math.sin(el), math.cos(a) * math.cos(el)))
            hit = on.bvh.ray_cast(CO + d * 0.6, -d)[0]; r = min((hit - CO).length if hit else 0.2, 0.125 / max(0.2, math.cos(el)) if el > 0.75 else 1)
            r = lerp(r + lerp(0.028, off, smooth(75, 40, f)), under(f, 2) - 0.011, smooth(0.45, 0, t))      # (it leaves from just inside the hood)
            sw = ridge(t * 9 - 2.2 * smooth(20, 90, f) + 0.5 * math.sin(a * 3), 1.6) * smooth(0, 0.2, t) * smooth(1, 0.8, t)      # soft swags from shoulder to breast
            r += over * smooth(0.30, 0.14, min(d.angle(q) for q in STRAP)) * smooth(0, 0.2, t) if over else 0
            row.append(M.vert(CO + d * (r + 0.007 * sw), clamp(0.9 + 0.2 * sw, 0.7, 1.2)))
        P.append(row)
    even(M, P, 5); M.v = [laid(p, on, 0.016, 0.06) for p in M.v]; even(M, P, 2); M.v = [laid(p, on, 0.016, 0.06) for p in M.v]
    for a, b in zip(P, P[1:]): M.bridge(a, b, closed=False)
    f = M.f[len(M.f) // 2]; c = (M.v[f[1]] - M.v[f[0]]).cross(M.v[f[2]] - M.v[f[0]])
    if c.dot(M.v[f[0]] - CO) < 0: M.f = [tuple(reversed(q)) for q in M.f]
    return M
for nm, off, over, when in (('cowl', 0.020, 0, '!torso-armour&!guard-battle'), ('cowlplate', 0.040, 0, 'torso-armour&!guard-battle'),      # (over breastplates, proud of the thickest)
                            ('cowlstrap', 0.020, 0.026, '!torso-armour&guard-battle'), ('cowlplatestrap', 0.040, 0.034, 'torso-armour&guard-battle')):      # (the outer robe needs none: its own shoulders are there)
    C = mantle(shirt, off, over); n = len(C.v) - 1
    W = [top4(cowlw(p, 0.45 if off > 0.03 else lerp(0.45, 1, smooth(0.1, 0.6, i / n)))) for i, p in enumerate(C.v)]      # (from the hood to its hem it goes over from the hood's own swing to the tabards', or they come through it as an arm crosses him)
    C2, W2 = thicken(C, W, 0.012, 0.5); file(f'jedi__robe__{nm}__head-hood__!robe-outer&{when}', C2, W2, occlude=False)
# down: the same bag emptied, rolled round the back of the neck, spread to the points of the shoulders and hanging to the
# middle of the back. Stations round him from the corner to the spine: (azimuth, its section, out from the neck: (radius, height))
LIE = [(45, [(0.186, 1.785), (0.188, 1.790), (0.190, 1.792), (0.193, 1.790), (0.196, 1.785), (0.198, 1.780), (0.198, 1.776)]),
       (62, [(0.122, 1.905), (0.130, 1.932), (0.148, 1.938), (0.172, 1.922), (0.196, 1.895), (0.212, 1.870), (0.218, 1.852)]),
       (90, [(0.094, 1.950), (0.106, 1.978), (0.134, 1.980), (0.178, 1.960), (0.226, 1.922), (0.264, 1.880), (0.276, 1.862)]),
       (130, [(0.090, 1.975), (0.108, 2.018), (0.150, 2.010), (0.206, 1.955), (0.250, 1.890), (0.268, 1.790), (0.264, 1.765)]),
       (154, [(0.090, 1.982), (0.109, 2.027), (0.156, 2.018), (0.220, 1.940), (0.264, 1.825), (0.264, 1.665), (0.250, 1.640)]),
       (180, [(0.090, 1.985), (0.110, 2.030), (0.158, 2.020), (0.224, 1.930), (0.266, 1.795), (0.252, 1.590), (0.222, 1.575)])]
def cat(P, x):
    i = min(len(P) - 2, int(x)); f = x - i; a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
    return tuple(0.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f ** 3) for p, q, r, s in zip(a, b, c, d))
def station(az):
    k = next(i for i in range(len(LIE) - 1) if az <= LIE[i + 1][0] + 1e-6); return k + (az - LIE[k][0]) / (LIE[k + 1][0] - LIE[k][0])
D = Mesh(); RR = []; n = 60; m = 26
for i in range(n + 1):
    az = lerp(LIE[0][0], 360 - LIE[0][0], i / n); fold = 360 - az if az > 180 else az; sd = -1 if az > 180 else 1; k = station(fold); row = []
    sec = [cat([S[1][j] for S in LIE], k) for j in range(7)]; b = behind(fold)
    for j in range(m + 1):
        t = j / m; r, y = cat(sec, t * 6); a = math.radians(az)
        sw = math.cos(t * 32 - 3.0 * (1 - b) + 0.35 * sd * math.sin(a * 2) + 0.4) * smooth(0.10, 0.26, t) * smooth(0.98, 0.84, t) * smooth(45, 75, fold)
        r += sw * lerp(0.010, 0.022, b); y += sw * 0.005
        p = Vector((math.sin(a) * r, y, math.cos(a) * r - 0.005))
        if t > 0.7: hit, nn = collar.near(p); e = (p - hit).dot(nn); p = p - nn * min(0.035, max(0, e - lerp(0.07, 0.004, smooth(0.72, 1, t))) * smooth(0.7, 0.9, t))      # its edge lies down on the robe
        p = laid(p, collar, 0.012 if 0 < j < m else 0.003)
        row.append(D.vert(p, clamp(0.94 + 0.34 * sw, 0.6, 1.3) * lerp(0.55, 1, smooth(0, 0.14, t)) * lerp(1, 0.7, smooth(0.93, 1, t))))
    RR.append(row)
even(D, RR, 7)
for a, b in zip(RR, RR[1:]): D.bridge(a, b, closed=False)
f = D.f[(n // 2) * m + m // 2]
if (D.v[f[1]] - D.v[f[0]]).cross(D.v[f[2]] - D.v[f[0]]).z > 0: D.f = [tuple(reversed(q)) for q in D.f]
W = [top4(cowlw(p)) for p in D.v]; D2, W2 = thicken(D, W, 0.012, 0.5); file('jedi__robe__lying__robe-outer__!head-hood', D2, W2, occlude=False)
