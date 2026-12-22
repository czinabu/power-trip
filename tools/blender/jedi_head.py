# (part of jedi.py) HIS SKIN AND FACE: the body's own head, neck, chest V and hands, the face sculpted over it, then eyes.
# Everything is drawn mirrored on one side (x is |x|), in the rig's frame: brow 2.16, eyes 2.128, nose tip 2.08, mouth
# 2.035, chin 1.967. The face moves on five extra bones of its own (jaw, a brow and an upper lid each side), which the
# game turns in model/life.js.
exec(open(os.path.join(HERE, 'jedi_hands.py')).read())
def skin_keep(i, p):
    r = BR[i]
    if r.startswith('hand'): return True
    if r.startswith('fore'): return K.ARM[r[-1]].coords(p)[0] > 0.86
    return r == 'head' or p.y > 2.02 or (r == 'chest' and p.y > 1.67 and abs(p.x) < (max(0.03, (p.y - 1.7) * 0.43 + 0.03) if p.z > 0 else 0.1) and (p.z > 0 or p.y > 1.86))

def ball(p, c, r):
    """how near p is to c, 1 at it and 0 by r (a number, or one for each axis), eased"""
    r = r if isinstance(r, tuple) else (r, r, r); d = math.sqrt(sum(((p[k] - c[k]) / r[k]) ** 2 for k in range(3))); return smooth(1, 0, d) if d < 1 else 0.0
EYE = Vector((0.0405, 2.1275, 0.1115)); EYE_R = 0.0205      # the eyeball
TOP, LOW = 2.1302, 2.1228      # the lids' edges on the raw head
def sculpt(p):
    if p.y < 1.93: return p.copy()
    x = 1 if p.x >= 0 else -1; q = Vector((abs(p.x), p.y, p.z)); d = Vector()
    front = smooth(0.02, 0.09, q.z)
    # the skull: broader over the temples, a flatter crown and a fuller back
    d.y -= 0.013 * smooth(2.17, 2.29, q.y)
    d.x += 0.003 * smooth(2.17, 2.24, q.y) * smooth(0.02, 0.08, q.x)
    d.z -= 0.008 * ball(q, (0.0, 2.17, -0.12), (0.1, 0.09, 0.08))
    # a brow that shelters the eyes, level, heaviest at its inner third
    d += Vector((0, -0.003, 0.0075)) * ball(q, (0.03, 2.153, 0.143), (0.036, 0.016, 0.035)) + Vector((0.002, 0, 0.005)) * ball(q, (0.062, 2.155, 0.125), (0.03, 0.016, 0.04))
    d.z -= 0.004 * ball(q, (0.0, 2.146, 0.147), (0.012, 0.014, 0.03))      # the notch at the root of the nose
    # cheekbones out, the cheek hollow under them
    d += Vector((0.006, 0.001, 0.005)) * ball(q, (0.07, 2.098, 0.1), (0.035, 0.022, 0.05))
    d += Vector((-0.007, 0, -0.004)) * ball(q, (0.068, 2.05, 0.09), (0.035, 0.03, 0.055))
    # the jaw: a square corner under the ear, a straight run to a broad, forward chin
    d += Vector((0.0085, -0.004, 0)) * ball(q, (0.075, 2.015, 0.035), (0.04, 0.035, 0.05))
    d += Vector((0.006, -0.002, 0.002)) * ball(q, (0.045, 1.985, 0.095), (0.035, 0.03, 0.045))
    d += Vector((0.0055, -0.004, 0.008)) * ball(q, (0.014, 1.985, 0.138), (0.034, 0.03, 0.04))
    d.z -= 0.004 * ball(q, (0.0, 2.01, 0.148), (0.03, 0.01, 0.03))      # the dip under the lower lip
    # the nose: a straight bridge, lifted at the tip, the wings drawn in
    n = ball(q, (0.0, 2.085, 0.15), (0.05, 0.034, 0.05)); d.x -= q.x * 0.2 * n
    d.z += 0.005 * ball(q, (0.0, 2.115, 0.15), (0.012, 0.035, 0.03))
    d.y += 0.006 * ball(q, (0.0, 2.074, 0.162), (0.024, 0.02, 0.03))
    d.z -= 0.003 * ball(q, (0.0, 2.075, 0.17), (0.016, 0.014, 0.014))
    # the mouth: narrower, the lips a little fuller
    m = ball(q, (0.0, 2.035, 0.14), (0.055, 0.03, 0.05)); d.x -= q.x * 0.06 * m
    d.z += 0.0025 * ball(q, (0.0, 2.024, 0.155), (0.026, 0.009, 0.02)) + 0.0015 * ball(q, (0.0, 2.044, 0.158), (0.024, 0.007, 0.02))
    # ears: smaller, laid back against the head
    e = smooth(0.09, 0.1, q.x) * bump(q.y, 2.11, 0.05) * smooth(-0.06, -0.02, q.z) * (1 - smooth(0.05, 0.07, q.z)); d.x -= (q.x - 0.092) * 0.38 * e; d.y -= (q.y - 2.11) * 0.12 * e
    # the eyes: opened up. The two lids part from the line between them, wider at the outer corner, then ride the eyeball
    ex, ey = q.x - EYE.x, q.y
    k = smooth(0.031, 0.012, abs(ex)) * smooth(0.02, 0.05, q.z) * smooth(0.075, 0.1, q.z)
    if k > 0:
        up = ey > 2.1265
        if up: d.y += k * 0.0068 * smooth(2.1265, 2.1296, ey) * smooth(2.152, 2.136, ey) * (1 + 0.12 * ex / 0.02)
        else: d.y -= k * 0.0034 * smooth(2.1265, 2.1236, ey) * smooth(2.103, 2.118, ey)
    d.x += 0.002 * smooth(0.012, 0.02, ex) * ball(q, (0.06, 2.127, 0.12), (0.02, 0.014, 0.03))
    q += d
    # no lid under the ball's surface
    r = q - EYE
    if q.z > 0.118 and r.length < EYE_R + 0.0012 and abs(q.x - EYE.x) < 0.024: q = EYE + r.normalized() * (EYE_R + 0.0012)
    return Vector((q.x * x, q.y, q.z))

F_ = [f for f in SKF if all(skin_keep(i, BP[i]) for i in f)]
# (the inside of the mouth and the backs of the eye sockets are never seen: left out)
inside = lambda p: p.y > 2.0 and p.z > 0.05 and ((abs(p.x) < 0.045 and 2.0 < p.y < 2.065 and p.z < 0.128 - abs(p.x) * 0.35) or (Vector((abs(p.x), p.y, p.z)) - Vector((0.0405, 2.129, 0.112))).length < 0.0235 and p.z < 0.119 and not abs(p.x) > 0.058)
F_ = [f for f in F_ if not all(inside(BP[i]) for i in f)]
ids = sorted({i for f in F_ for i in f}); at_ = {o: n for n, o in enumerate(ids)}
SKIN = Mesh(); SKIN.v = [hand_sculpt(i) if BR[i].startswith('hand') else sculpt(BP[i]) for i in ids]; SKIN.f = [tuple(at_[i] for i in f) for f in F_]; SKIN.s = [1.0] * len(ids)

# ---- the shading normals: a calmer face than its surface. Broad planes from a smoothed copy, the true ones kept at the features
_calm = normals(relaxed(SKIN.v, SKIN.f, 9), SKIN.f); _true = normals(SKIN.v, SKIN.f)
def feature(p):
    q = Vector((abs(p.x), p.y, p.z))
    return max(ball(q, (0.0, 2.095, 0.155), (0.034, 0.05, 0.05)), ball(q, (0.04, 2.13, 0.125), (0.034, 0.024, 0.04)), ball(q, (0.0, 2.033, 0.15), (0.045, 0.02, 0.05)), smooth(0.088, 0.096, q.x) * (1 if q.y > 2.05 else 0), 1 if q.y < 1.9 else 0)
SKN = [a.lerp(b, 0.25 + 0.75 * min(1, feature(p) * 1.3)).normalized() for a, b, p in zip(_calm, _true, SKIN.v)]

# ---- the paint: the lash line, the lips and the line between them, the nostrils
def face_paint(i, raw, p):
    q = Vector((abs(raw.x), raw.y, raw.z)); s = 1.0
    if q.z > 0.1 and q.y > 2.0:
        ex = abs(q.x - EYE.x)
        if ex < 0.027 and q.z < 0.1375:
            up = smooth(0.0014, 0.0004, abs(q.y - (TOP + 0.0003 - 1.6 * max(0, ex - 0.008) ** 1.5))); s *= lerp(1, 0.14, up) if q.y > 2.1262 else 1
            if q.y < 2.1262: s *= lerp(1, 0.55, smooth(0.0016, 0.0004, abs(q.y - LOW)))
        if q.x < 0.034 and 2.014 < q.y < 2.052:
            seam = smooth(0.0035, 0.0008, abs(q.y - 2.0345)) * smooth(0.036, 0.03, q.x); s *= lerp(1, 0.2, seam)
            lip = smooth(0.031, 0.024, q.x) * (smooth(2.0165, 2.0195, q.y) * (1 if q.y < 2.0345 else 0) * 0.13 + smooth(2.049, 2.0455, q.y) * (1 if q.y >= 2.0345 else 0) * 0.2); s *= 1 - lip
    return s
SKIN.s = [hand_paint(o) if BR[o].startswith('hand') else face_paint(i, BP[o], p) for (i, o), p in zip(enumerate(ids), SKIN.v)]
for n, o in enumerate(ids):      # (looking up the nose)
    if BP[o].z > 0.115 and 2.055 < BP[o].y < 2.09 and 0.003 < abs(BP[o].x) < 0.03 and _true[n].y < -0.75: SKIN.s[n] *= 0.45

def face_ink(p):
    """the ink round him: full on the skull, jaw and ears, thin down the profile, none where the lids, nostrils and lips fold"""
    q = Vector((abs(p.x), p.y, p.z))
    if q.y < 1.95: return lerp(0.55, 0.75, smooth(1.1, 1.24, q.y))      # (finer on the fingers)
    quiet = max(ball(q, (0.041, 2.128, 0.12), (0.045, 0.034, 0.05)), ball(q, (0.016, 2.073, 0.145), (0.04, 0.032, 0.05)), ball(q, (0.0, 2.034, 0.145), (0.062, 0.028, 0.06)), 0.8 * smooth(0.094, 0.099, q.x) * smooth(2.05, 2.07, q.y) * smooth(0.0, 0.02, q.z))
    return lerp(1.0, 0.5, smooth(0.07, 0.12, q.z)) * (1 - smooth(0.0, 0.45, quiet))

# ---- the face's own bones
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
FACE_BONES = {'jaw': (0, 2.09, 0.03)}
for s, x in SIDES: FACE_BONES['brow' + s] = (0.043 * x, 2.158, 0.142); FACE_BONES['lid' + s] = (EYE.x * x, EYE.y, EYE.z)
for n, p in FACE_BONES.items():
    b = rig.data.edit_bones.new(n); w2l = rig.matrix_world.inverted(); b.head = w2l @ B(p); b.tail = b.head + Vector((0, 0, 0.02)); b.parent = rig.data.edit_bones['head']; b.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
def jaw_share(raw):
    """how much the jaw carries a point: the lower lip, the chin and the jaw's line, fading up the cheek"""
    if raw.y > 2.06 or raw.y < 1.94 or raw.z < 0.02: return 0.0
    q = Vector((abs(raw.x), raw.y, raw.z)); mid = smooth(0.05, 0.032, q.x) * smooth(0.09, 0.12, q.z)
    line = (1.0 if q.y < 2.0345 else 0.0)
    return lerp(smooth(2.06, 2.0, q.y), line, mid) * smooth(0.02, 0.075, q.z) * smooth(1.945, 1.972, q.y + max(0, q.z - 0.1) * 0.6)
def skin_w(o):
    w = dict(BW[o]); p = BP[o]
    if p.y > 1.99:      # (the body's own weights leave the tip of his nose to the chest)
        k = max(smooth(1.99, 2.03, p.y) if p.z > -0.03 else 0, w.get('head', 0)); r = 1 - w.get('head', 0); w = {n: x * (1 - k) / max(1e-6, r) for n, x in w.items() if n != 'head'}; w['head'] = k
    j = jaw_share(p)
    if j > 0.01 and w.get('head'): w['jaw'] = w['head'] * j; w['head'] *= 1 - j
    return top4({n: x for n, x in w.items() if x > 1e-4})
file('jedi__skin__body', SKIN, [skin_w(i) for i in ids], ink=face_ink, normals=SKN)

# ---- the eyes: a white, a big iris with its pupil, one hard highlight; and an upper lid that rolls down over it
def dome(c, r, axis, half, rings, n, tones, squash=1.0):
    """a cap of a sphere about an axis, `half` its angle"""
    ax = axis.normalized(); u = ax.orthogonal().normalized(); v = ax.cross(u); M = Mesh(); R = []
    top = M.vert(c + ax * r, tones(0))
    for k in range(1, rings + 1):
        a = half * k / rings; R.append(M.ring([c + (ax * math.cos(a) + (u * math.cos(t / n * math.tau) + v * math.sin(t / n * math.tau)) * math.sin(a)) * r for t in range(n)], tones(k / rings)))
    for i in range(n): M.f.append((top, R[0][i], R[0][(i + 1) % n]))
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    return M.outward()
for s, x in SIDES:
    c = Vector((EYE.x * x, EYE.y, EYE.z)); look = Vector((0.03 * x, -0.02, 1)); hw = {'head': 1}
    file(f'jedi__sclera__eye{s}', dome(c, EYE_R - 0.0006, look, 1.25, 7, 18, lambda k: lerp(1.0, 0.6, smooth(0.45, 0.95, k))), weight=hw, ink=0, occlude=False)
    file(f'jedi__eyes__iris{s}', dome(c, EYE_R + 0.0001, look, 0.46, 6, 18, lambda k: 0.12 if k < 0.42 else (1.9 if k < 0.8 else 0.5)), weight=hw, ink=0, occlude=False, ao=0)
    file(f'jedi__sclera__glint{s}', dome(c, EYE_R + 0.0006, look + Vector((-0.17, 0.2, 0)), 0.12, 1, 8, lambda k: 1.6), weight=hw, ink=0, occlude=False, ao=0)
    # the lid: a shell just over the ball, up inside the brow when open (turned back by the game), its edge a dark lash line
    LR = EYE_R + 0.0009; L = Mesh(); rows = []
    for j in range(8):
        el = lerp(1.5, -0.02, j / 7); rows.append([L.vert(c + Vector((math.sin(a) * math.cos(el), math.sin(el), math.cos(a) * math.cos(el))) * LR, 0.16 if j == 7 else 0.94) for a in [lerp(-1.15, 1.15, i / 12) for i in range(13)]])
    for a, b in zip(rows, rows[1:]): L.bridge(a, b, closed=False)
    if (L.v[L.f[60][1]] - L.v[L.f[60][0]]).cross(L.v[L.f[60][2]] - L.v[L.f[60][0]]).dot(L.v[L.f[60][0]] - c) < 0: L.f = [tuple(reversed(f)) for f in L.f]
    file(f'jedi__skin__lid{s}', L, weight={'lid' + s: 1}, ink=0, occlude=False, ao=0)
    # the brow: a tapered sweep of hair laid on the ridge, thick at the nose end, thinning past its arch
    HS = Skin(SKIN); path = [(0.0125, 2.1475), (0.025, 2.1505), (0.04, 2.1535), (0.055, 2.1545), (0.069, 2.148)]
    pts = [HS.bvh.ray_cast(Vector((a * x, b, 0.3)), Vector((0, 0, -1)))[0] for a, b in path]
    file(f'jedi__hair-matte__brow{s}', strap(HS, pts, lambda t: lerp(0.0064, 0.0012, smooth(0.3, 1, t)) * lerp(0.55, 1, smooth(0, 0.18, t)), thick=0.0032, lift=0.0004, cols=4, ds=0.005, ease=1, round_=0.8, edge=1.0), weight={'brow' + s: 1}, ink=0, occlude=False, ao=0)
HEADV = Skin(SKIN)
