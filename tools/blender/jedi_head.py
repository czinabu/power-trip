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
MOUTHW = 0.027
EYE = Vector((0.0405, 2.1275, 0.1115)); EYE_R = 0.0205      # the eyeball
TOP, LOW = 2.1302, 2.1228      # the lids' edges on the raw head
def seg(q, a, b):
    """how far q is from the line a-b, and how far along it (0..1)"""
    d = b - a; t = clamp((q - a).dot(d) / d.length_squared); return (q - a - d * t).length, t
def on_body(x, y, z):      # (the bare body's own skin near a point)
    return BODY_BVH.find_nearest(Vector((x, y, z)))[0]
# the neck: the strap of muscle from behind the ear to the notch of the collarbones, and the collarbones running out from it
STRAP_ = [on_body(0.077, 2.035, -0.012), on_body(0.066, 1.965, 0.022), on_body(0.04, 1.9, 0.055), on_body(0.016, 1.85, 0.07)]
CLAV = [on_body(0.02, 1.836, 0.075), on_body(0.06, 1.846, 0.085), on_body(0.11, 1.868, 0.075), on_body(0.17, 1.885, 0.05)]
def neck_form(q):
    """metres out along the skin, for a point (x is |x|) of the neck or the top of the chest"""
    if q.y > 2.06 or q.y < 1.66 or q.z < -0.06: return 0.0
    d, t = min(((lambda r: (r[0], (i + r[1]) / 3))(seg(q, STRAP_[i], STRAP_[i + 1])) for i in range(3)), key=lambda r: r[0])
    h = 0.008 * bump(d, 0, 0.011) * smooth(0, 0.18, t)
    c = min(seg(q, CLAV[i], CLAV[i + 1])[0] for i in range(3)); h += 0.0085 * bump(c, 0, 0.0085)
    h -= 0.006 * ball(q, (0, 1.845, 0.068), (0.017, 0.02, 0.03))      # the notch between the collarbones
    h -= 0.0075 * ball(q, (0.075, 1.885, 0.06), (0.04, 0.02, 0.05))      # the hollow over each
    h += 0.004 * ball(q, (0, 1.925, 0.071), (0.012, 0.019, 0.03))      # the apple of the throat
    h -= 0.004 * smooth(0.012, 0.0, q.x) * smooth(1.70, 1.74, q.y) * smooth(1.82, 1.79, q.y) * (q.z > 0)      # the furrow of the breastbone
    return h
BN_ = normals(BP, BF)
def sculpt(p, n=None):
    if n is not None and p.y < 2.06: p = p + n * neck_form(Vector((abs(p.x), p.y, p.z)))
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
    # the temples pressed in between the brow and the hair
    d += Vector((-0.0045, 0, -0.001)) * ball(q, (0.09, 2.165, 0.075), (0.03, 0.034, 0.045))
    # cheekbones out, the cheek hollow under them
    d += Vector((0.0085, 0.001, 0.007)) * ball(q, (0.07, 2.098, 0.1), (0.035, 0.022, 0.05))
    d += Vector((-0.005, 0, -0.003)) * ball(q, (0.066, 2.052, 0.09), (0.045, 0.05, 0.065))
    # the jaw: a corner under the ear, a run to a rounded, forward chin
    d += Vector((0.008, -0.004, 0)) * ball(q, (0.075, 2.015, 0.035), (0.04, 0.035, 0.05))
    d += Vector((0.0055, -0.003, 0.003)) * ball(q, (0.048, 1.985, 0.095), (0.035, 0.03, 0.045))
    d += Vector((0.002, -0.001, 0.007)) * ball(q, (0.014, 1.985, 0.138), (0.034, 0.03, 0.04))
    d.z -= 0.004 * ball(q, (0.0, 2.01, 0.148), (0.03, 0.01, 0.03))      # the dip under the lower lip
    # the nose: a straight bridge, a full tip that stands off the face, wings either side of it
    n = ball(q, (0.0, 2.085, 0.15), (0.05, 0.034, 0.05)); d.x -= q.x * 0.04 * n
    d.z += 0.005 * ball(q, (0.0, 2.115, 0.15), (0.014, 0.035, 0.03)) + 0.005 * ball(q, (0.0, 2.08, 0.165), (0.02, 0.022, 0.03))
    d.x += 0.0022 * ball(q, (0.017, 2.072, 0.148), (0.012, 0.012, 0.02))
    d.y += 0.004 * ball(q, (0.0, 2.074, 0.162), (0.024, 0.02, 0.03))
    d.z -= 0.003 * ball(q, (0.0, 2.075, 0.17), (0.016, 0.014, 0.014))
    # the mouth: narrower, the lips a little fuller
    m = ball(q, (0.0, 2.035, 0.14), (0.055, 0.03, 0.05)); d.x -= q.x * 0.1 * m
    d.z += 0.0045 * ball(q, (0.0, 2.024, 0.155), (0.028, 0.0105, 0.024)) + 0.003 * ball(q, (0.0, 2.043, 0.158), (0.027, 0.009, 0.024))
    # ears: smaller, laid back against the head
    e = smooth(0.09, 0.1, q.x) * bump(q.y, 2.11, 0.05) * smooth(-0.06, -0.02, q.z) * (1 - smooth(0.05, 0.07, q.z)); d.x -= (q.x - 0.092) * 0.38 * e; d.y -= (q.y - 2.11) * 0.12 * e
    # the eyes: opened up. The two lids part from the line between them, wider at the outer corner, then ride the eyeball
    ex, ey = q.x - EYE.x, q.y
    k = smooth(0.031, 0.012, abs(ex)) * smooth(0.02, 0.05, q.z) * smooth(0.075, 0.1, q.z)
    if k > 0:
        up = ey > 2.1265
        if up: d.y += k * 0.0046 * smooth(2.1265, 2.1296, ey) * smooth(2.152, 2.136, ey) * (1 + 0.12 * ex / 0.02)
        else: d.y -= k * 0.0010 * smooth(2.1265, 2.1236, ey) * smooth(2.103, 2.118, ey)
    d.x += 0.002 * smooth(0.012, 0.02, ex) * ball(q, (0.06, 2.127, 0.12), (0.02, 0.014, 0.03))
    q += d
    # and the whole lower face drawn in below the cheekbones, to the chin, the neck a little with it
    t = smooth(2.105, 1.99, q.y) * smooth(1.93, 1.96, q.y); q.x *= 1 - 0.1 * t * smooth(-0.05, 0.04, q.z) - 0.03 * t; q.y += 0.005 * smooth(2.02, 1.975, q.y) * smooth(1.94, 1.965, q.y) * smooth(0.02, 0.09, q.z)
    # no lid under the ball's surface
    r = q - EYE
    if q.z > 0.118 and r.length < EYE_R + 0.0012 and abs(q.x - EYE.x) < 0.024: q = EYE + r.normalized() * (EYE_R + 0.0012)
    return Vector((q.x * x, q.y, q.z))

F_ = [f for f in SKF if all(skin_keep(i, BP[i]) for i in f)]
# (the inside of the mouth and the backs of the eye sockets are never seen: left out)
inside = lambda p: p.y > 2.0 and p.z > 0.05 and ((abs(p.x) < 0.045 and 2.0 < p.y < 2.065 and p.z < 0.128 - abs(p.x) * 0.35) or (Vector((abs(p.x), p.y, p.z)) - Vector((0.0405, 2.129, 0.112))).length < 0.0235 and p.z < 0.119 and not abs(p.x) > 0.058)
F_ = [f for f in F_ if not all(inside(BP[i]) for i in f)]
# (and the last of the mouth's own walls just behind the lips: 2 on the wall, 1 on a lip's own edge, 0 his face. What is seen behind them is `maw`, below)
def wall(p):
    x, y, z = abs(p.x) * 0.94, p.y - 2.03, p.z + 0.0015 - (0.15 - 13.5 * (p.x * 0.94) ** 2)
    return 0 if x > 0.0335 or y < -0.006 or y > 0.028 or z < -0.05 else 2 if z < -0.0022 else 1 if z < 0.0012 and abs(p.y - 2.0345) < 0.003 else 0
_cv = BVHTree.FromPolygons(BP, F_)
def hidden(f):      # (and whatever else of the mouth's inside has his face in front of it)
    c = sum((BP[i] for i in f), Vector()) / len(f)
    return abs(c.x) < 0.05 and 1.998 < c.y < 2.06 and c.z > 0.04 and _cv.ray_cast(c + Vector((0, 0, 0.003)), Vector((0, 0, 1)))[0] is not None
F_ = [f for f in F_ if not hidden(f)]
def jaw_share(raw):
    """how much the jaw carries a point: the lower lip, the chin and the jaw's line, fading up the cheek"""
    if raw.y > 2.06 or raw.y < 1.94 or raw.z < 0.02: return 0.0
    q = Vector((abs(raw.x), raw.y, raw.z)); mid = smooth(0.05, 0.032, q.x) * smooth(0.09, 0.12, q.z)
    line = (1.0 if q.y < 2.0345 else 0.0)
    return lerp(smooth(2.06, 2.0, q.y), line, mid) * smooth(0.02, 0.075, q.z) * smooth(1.945, 1.972, q.y + max(0, q.z - 0.1) * 0.6)
def tucked(f):      # (and what turns in between the lips, once it is out of sight with them shut)
    c = sum((BP[i] for i in f), Vector()) / len(f)
    if abs(c.x) > 0.026 or abs(c.y - 2.0345) > 0.009 or c.z < 0.08: return False
    js = [jaw_share(BP[i]) for i in f]
    if max(js) - min(js) > 0.5: return True      # (from one lip to the other: it would stretch across the open mouth)
    h = [_cv.ray_cast(Vector((c.x, y, 0.3)), Vector((0, 0, -1)))[0].z for y in (2.0425, 2.0265)]; return c.z < min(h) - 0.0035
F_ = [f for f in F_ if not tucked(f)]
F_ = [f for f in F_ if not (min(wall(BP[i]) for i in f) and sum(wall(BP[i]) for i in f) > len(f))]
ids = sorted({i for f in F_ for i in f}); at_ = {o: n for n, o in enumerate(ids)}
SKIN = Mesh(); SKIN.v = [hand_sculpt(i) if BR[i].startswith('hand') else sculpt(BP[i], BN_[i]) for i in ids]; SKIN.f = [tuple(at_[i] for i in f) for f in F_]; SKIN.s = [1.0] * len(ids)

# ---- the lines of a face, cut into the finer skin (`finer`, below) and painted a little darker: drawn from the front as (x, y)
CREASE = [      # (depth, half width, line): the fold from the wing of the nose past the mouth, the wing itself, the lid's crease, the hollow under the eye
    (0.0010, 0.0040, [(0.0215, 2.0805), (0.0285, 2.0665), (0.0365, 2.052), (0.0405, 2.036)]),
    (0.0014, 0.0017, [(0.0165, 2.0865), (0.0205, 2.0800), (0.0205, 2.0720), (0.0165, 2.0675)]),
    (0.0011, 0.0013, [(0.0225, 2.1335), (0.031, 2.1385), (0.042, 2.1398), (0.053, 2.1372), (0.0615, 2.1310)]),
    (0.0008, 0.0036, [(0.0215, 2.1190), (0.030, 2.1115), (0.042, 2.1085), (0.054, 2.1115)]),
    (0.0007, 0.0014, [(0.026, 2.1175), (0.037, 2.1148), (0.049, 2.1160)]),
]
def crease(raw):
    """0..1 how deep in a line of the face a point lies, and how far in (metres) that puts it"""
    if raw.z < 0.085 or not 1.985 < raw.y < 2.17: return 0.0, 0.0
    q = Vector((abs(raw.x), raw.y, 0)); k = h = 0.0
    for depth, wide, line in CREASE:
        L = [Vector((x, y, 0)) for x, y in line]; n = len(L) - 1
        d, t = min(((lambda r: (r[0], (i + r[1]) / n))(seg(q, L[i], L[i + 1])) for i in range(n)), key=lambda r: r[0])
        e = bump(d, 0, wide) * smooth(-0.02, 0.22, t) * smooth(1.02, 0.7, t); h = max(h, depth * e); k = max(k, e * min(1, depth / 0.0015))
    gutter = bump(q.x, 0, 0.0028) * smooth(2.046, 2.051, q.y) * smooth(2.068, 2.061, q.y); h = max(h, 0.0012 * gutter); k = max(k, 0.7 * gutter)      # (from the nose to the lip)
    return k, h

def feature(p):
    q = Vector((abs(p.x), p.y, p.z))
    return max(ball(q, (0.0, 2.095, 0.155), (0.034, 0.05, 0.05)), ball(q, (0.04, 2.13, 0.125), (0.034, 0.024, 0.04)), ball(q, (0.0, 2.0365, 0.15), (0.04, 0.0155, 0.05)), smooth(0.088, 0.096, q.x) * (1 if q.y > 2.05 else 0), smooth(1.965, 1.945, q.y),
        0.55 * ball(q, (0.06, 1.99, 0.07), (0.05, 0.035, 0.09)), 0.5 * ball(q, (0.066, 2.08, 0.1), (0.045, 0.06, 0.06)), 0.6 * ball(q, (0.02, 2.0, 0.14), (0.05, 0.03, 0.05)))      # (and the jaw's line, the cheekbone and the chin, in part)
# (the body's own little folds round the mouth and under the jaw smoothed out of him, his features left as they are)
SKIN.v = [p.lerp(q, smooth(1.955, 1.98, p.y) * smooth(2.15, 2.1, p.y) * smooth(0.0, 0.05, p.z) * (1 - min(1, feature(p) * 2.2))) for p, q in zip(SKIN.v, relaxed(SKIN.v, SKIN.f, 12))]
# ---- the shading normals: a calmer face than its surface. Broad planes from a smoothed copy, the true ones kept at the features
_calm = normals(relaxed(SKIN.v, SKIN.f, 12), SKIN.f)
def even(N, F, times):      # (and evened out among neighbours, so a band of shadow has a clean edge)
    near_ = [set() for _ in N]
    for f in F:
        for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; near_[a].add(b); near_[b].add(a)
    for _ in range(times): N = [(n + sum((N[j] for j in o), Vector())).normalized() for n, o in zip(N, near_)]
    return N
_calm = even(_calm, SKIN.f, 7); _true = normals(SKIN.v, SKIN.f); _soft = even(_true, SKIN.f, 2)
SKN = [a.lerp(b, 0.12 + 0.88 * min(1, feature(p) * 1.3)).normalized() for a, b, p in zip(_calm, _soft, SKIN.v)]

# ---- the paint: the lash line, the lips and the line between them, the nostrils
def face_paint(raw):
    """raw: the point on the plain body. Lines first, then the soft shade that gives a face its form: the sockets, under the nose and lip, the temples"""
    q = Vector((abs(raw.x), raw.y, raw.z)); s = 1.0
    if q.z > 0.1 and q.y > 2.0:
        ex = q.x - EYE.x; ax = abs(ex)
        if ax < 0.024 and q.z < 0.1375:      # (the lashes: a line that thins to nothing at both corners, longer outside)
            w = smooth(0.0235 if ex > 0 else 0.019, 0.012, ax); arc = 1.6 * max(0, ax - 0.008) ** 1.5
            if q.y > 2.1262: s *= lerp(1, 0.16, smooth(0.0008 + 0.0016 * w, 0.0006, abs(q.y - (TOP + 0.0003 - arc))) * w)
            else: s *= lerp(1, 0.62, smooth(0.0016, 0.0004, abs(q.y - LOW)) * w)
        if q.x < 0.036 and 2.01 < q.y < 2.054:
            s *= lerp(1, 0.2, smooth(0.003, 0.0008, abs(q.y - 2.0345)) * smooth(0.034, 0.025, q.x))
            top = 2.0478 - 0.0016 * smooth(0.005, 0.0, q.x) - 0.0125 * smooth(0.007, 0.033, q.x); low = 2.0172 + 0.0165 * smooth(0.008, 0.033, q.x) ** 1.4
            if q.y >= 2.0345: s *= lerp(1, 0.84, smooth(top + 0.0007, top - 0.0007, q.y))
            else: s *= lerp(1, 0.94, smooth(low - 0.0007, low + 0.0007, q.y))
    soft = 0.13 * ball(q, (0.026, 2.137, 0.13), (0.026, 0.017, 0.05)) + 0.1 * ball(q, (0.043, 2.145, 0.13), (0.034, 0.012, 0.05)) + 0.14 * ball(q, (0.0, 2.058, 0.15), (0.024, 0.012, 0.04)) \
        + 0.12 * ball(q, (0.0, 2.008, 0.145), (0.026, 0.01, 0.04)) + 0.12 * ball(q, (0.0235, 2.074, 0.135), (0.008, 0.014, 0.03)) + 0.05 * ball(q, (0.075, 2.055, 0.07), (0.05, 0.055, 0.08))
    soft += 0.2 * crease(raw)[0]
    soft += 0.07 * ball(q, (0.072, 2.056, 0.08), (0.05, 0.05, 0.08)) + 0.08 * ball(q, (0.09, 2.165, 0.07), (0.028, 0.035, 0.05)) + 0.09 * ball(q, (0.0175, 2.105, 0.14), (0.009, 0.026, 0.03))      # (under the cheekbone, the temple, the sides of the nose)
    light = 0.09 * ball(q, (0.0, 2.108, 0.155), (0.007, 0.032, 0.04)) + 0.1 * ball(q, (0.0, 2.083, 0.17), (0.009, 0.009, 0.02)) + 0.1 * ball(q, (0.066, 2.1, 0.115), (0.026, 0.012, 0.05)) \
        + 0.06 * ball(q, (0.03, 2.168, 0.14), (0.035, 0.014, 0.05)) + 0.09 * ball(q, (0.0, 2.0245, 0.155), (0.014, 0.004, 0.03)) + 0.07 * ball(q, (0.0, 1.987, 0.145), (0.017, 0.013, 0.04))      # (what stands out catches it: the bridge and tip of the nose, the cheekbones, the brow, the lower lip, the chin)
    if q.y < 2.05: h = neck_form(q) / 0.0065; soft += 0.34 * max(0, -h); light += 0.13 * max(0, h)
    return s * (1 - soft) * (1 + light)
SKIN.s = [hand_paint(o) if BR[o].startswith('hand') else face_paint(BP[o]) for o in ids]
for n, o in enumerate(ids):      # (looking up the nose)
    if BP[o].z > 0.115 and 2.055 < BP[o].y < 2.09 and 0.003 < abs(BP[o].x) < 0.03 and _true[n].y < -0.75: SKIN.s[n] *= 0.45

def face_ink(p):
    """the ink round him: full on the skull, jaw and ears, thin down the profile, none where the lids, nostrils and lips fold"""
    q = Vector((abs(p.x), p.y, p.z))
    if q.y < 1.95: return lerp(0.55, 0.75, smooth(1.1, 1.24, q.y))      # (finer on the fingers)
    quiet = max(ball(q, (0.041, 2.128, 0.12), (0.045, 0.034, 0.05)), ball(q, (0.016, 2.073, 0.145), (0.04, 0.032, 0.05)), ball(q, (0.0, 2.034, 0.145), (0.068, 0.034, 0.08)), 0.8 * smooth(0.094, 0.099, q.x) * smooth(2.05, 2.07, q.y) * smooth(0.0, 0.02, q.z))
    return lerp(1.0, 0.5, smooth(0.07, 0.12, q.z)) * (1 - smooth(0.0, 0.45, quiet))

# ---- the face's own bones
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
FACE_BONES = {'jaw': (0, 2.09, 0.03)}
for s, x in SIDES: FACE_BONES['brow' + s] = (0.043 * x, 2.158, 0.142); FACE_BONES['lid' + s] = (EYE.x * x, EYE.y, EYE.z)
for n, p in FACE_BONES.items():
    b = rig.data.edit_bones.new(n); w2l = rig.matrix_world.inverted(); b.head = w2l @ B(p); b.tail = b.head + Vector((0, 0, 0.02)); b.parent = rig.data.edit_bones['head']; b.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
def skin_w(o):
    w = dict(BW[o]); p = BP[o]
    up = p.y + max(0, p.z - 0.05)
    if up > 1.99:      # (the body's own weights leave the tip of his nose, and his whole chin, partly to the chest: it creased beside the mouth on every build but Blender's)
        k = max(smooth(1.99, 2.03, up) if p.z > -0.03 else 0, w.get('head', 0)); r = 1 - w.get('head', 0); w = {n: x * (1 - k) / max(1e-6, r) for n, x in w.items() if n != 'head'}; w['head'] = k
    j = jaw_share(p)
    if j > 0.01 and w.get('head'): w['jaw'] = w['head'] * j; w['head'] *= 1 - j
    return top4({n: x for n, x in w.items() if x > 1e-4})

# ---- drawn finer where the features are, so the lash line, the lips and the nostrils are lines and not steps between points:
# every edge there is cut in two (its middle lifted onto the curve its ends' normals make), and the paint asked again
def finer(P, F, N, NT, raw, W, S, where, line):
    P, N, NT, raw, W, S, mid, out = list(P), list(N), list(NT), list(raw), list(W), list(S), {}, []
    def half(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid:
            if not (where(raw[a]) and where(raw[b])): mid[k] = None; return None
            m = (P[a] + P[b]) / 2; m = m + ((P[a] - m).dot(NT[a]) * NT[a] + (P[b] - m).dot(NT[b]) * NT[b]) * 0.375
            mid[k] = len(P); P.append(m); N.append((N[a] + N[b]).normalized()); NT.append((NT[a] + NT[b]).normalized()); raw.append((raw[a] + raw[b]) / 2)
            w = {}
            for q in (W[a], W[b]):
                for n, x in q.items(): w[n] = w.get(n, 0) + x / 2
            W.append(top4(w)); S.append(line(raw[-1], NT[-1]))
        return mid[k]
    for f in F:
        for t in ([f] if len(f) == 3 else [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]):
            m = [half(t[i], t[(i + 1) % 3]) for i in range(3)]; n = sum(x is not None for x in m)
            if n == 0: out.append(t)
            elif n == 3: out += [(t[0], m[0], m[2]), (m[0], t[1], m[1]), (m[2], m[1], t[2]), (m[0], m[1], m[2])]
            else:
                i = next(i for i in range(3) if (m[i] is not None and n == 1) or (n == 2 and m[i] is None)); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
                if n == 1: out += [(a, m[i], c), (m[i], b, c)]
                else: x, y = m[(i + 1) % 3], m[(i + 2) % 3]; out += [(a, b, x), (a, x, y), (y, x, c)]
    return P, out, N, NT, raw, W, S
def fine(p): q = Vector((abs(p.x), p.y, p.z)); return (1.7 < p.y <= 1.97 and p.z > -0.03 and abs(p.x) < 0.2) or (p.y > 1.97 and not (q.x > 0.086 and 2.05 < p.y < 2.165)) or max(ball(q, (0.041, 2.128, 0.125), (0.036, 0.024, 0.05)), ball(q, (0.0, 2.034, 0.145), (0.05, 0.03, 0.06)), ball(q, (0.012, 2.072, 0.15), (0.03, 0.022, 0.05))) > 0
_f = (SKIN.v, SKIN.f, SKN, _true, [BP[o] for o in ids], [skin_w(o) for o in ids], SKIN.s)
nose = lambda p, n: 0.45 if p.z > 0.115 and 2.055 < p.y < 2.09 and 0.003 < abs(p.x) < 0.03 and n.y < -0.75 else 1
_f = finer(*_f, where=fine, line=lambda p, n: face_paint(p) * nose(p, n))
# (the creases go in now, on the finer skin, and the light is asked how they turn)
_k = [crease(p) for p in _f[4]]; _v = [p - n * h for p, n, (_, h) in zip(_f[0], _f[3], _k)]
_t = normals(_v, _f[1]); _cut = [min(1, 1.5 * k) for k, _ in _k]
# (and what is under the jaw lies in its shadow, so the chin stands clear of the neck)
_under = [smooth(-0.25, -0.75, n.y) * smooth(2.03, 1.99, p.y) * smooth(1.9, 1.94, p.y) * smooth(-0.02, 0.03, p.z) for p, n in zip(_v, even(_t, _f[1], 3))]
_s = [x * (1 - 0.26 * u) for x, u in zip(_f[6], _under)]
_f = (_v, _f[1], [a.lerp(b, c).normalized() for a, b, c in zip(_f[2], _t, _cut)], _t, *_f[4:6], _s)
_n = even(_f[2], _f[1], 3); _f = (*_f[:2], [b.lerp(a, max(1 if p.y < 1.95 else 0, max(c, min(1, feature(p) * 1.3)))).normalized() for a, b, p, c in zip(_f[2], _n, _f[0], _cut)], *_f[3:])
FINE = Mesh(); FINE.v, FINE.f, FINE.s = _f[0], _f[1], _f[6]
print('FACE', len(SKIN.f), '->', len(FINE.f))
file('jedi__skin__body', FINE, _f[5], ink=face_ink, normals=_f[2])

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
def shade(M, c):      # (the lid's shadow on the top of the ball)
    M.s = [t * lerp(1, 0.55, smooth(0.0, 0.008, p.y - c.y)) for t, p in zip(M.s, M.v)]; return M
for s, x in SIDES:
    c = Vector((EYE.x * x, EYE.y, EYE.z)); look = Vector((0.03 * x, -0.02, 1)); hw = {'head': 1}
    file(f'jedi__sclera__eye{s}', shade(dome(c, EYE_R - 0.0006, look, 1.25, 9, 24, lambda k: lerp(0.86, 0.5, smooth(0.45, 0.95, k))), c), weight=hw, ink=0, occlude=False)
    file(f'jedi__eyes__iris{s}', shade(dome(c, EYE_R + 0.0001, look, 0.44, 8, 24, lambda k: 0.12 if k < 0.42 else (1.45 if k < 0.85 else 0.4)), c), weight=hw, ink=0, occlude=False, ao=0)
    file(f'jedi__sclera__glint{s}', dome(c, EYE_R + 0.0006, look + Vector((-0.15, 0.15, 0)), 0.085, 1, 8, lambda k: 1.5), weight=hw, ink=0, occlude=False, ao=0)
    # the lid: a shell just over the ball, up inside the brow when open (turned back by the game), its edge a dark lash line
    LR = EYE_R + 0.0009; L = Mesh(); rows = []
    for j, el in enumerate((1.5, 1.2, 0.9, 0.6, 0.35, 0.16, 0.06, -0.02)):
        rows.append([L.vert(c + Vector((math.sin(a) * math.cos(el), math.sin(el), math.cos(a) * math.cos(el))) * LR, (0.94, 0.94, 0.94, 0.92, 0.86, 0.7, 0.1, 0.07)[j]) for a in [lerp(-1.15, 1.15, i / 12) for i in range(13)]])
    for a, b in zip(rows, rows[1:]): L.bridge(a, b, closed=False)
    lip_ = [L.vert(c + Vector((math.sin(a) * 0.999, -0.055, math.cos(a))) * (LR + 0.0021 * smooth(1.15, 0.7, abs(a))), 0.06) for a in [lerp(-1.15, 1.15, i / 12) for i in range(13)]]; L.bridge(rows[-1], lip_, closed=False)      # (its own thickness, which the lashes darken)
    if (L.v[L.f[60][1]] - L.v[L.f[60][0]]).cross(L.v[L.f[60][2]] - L.v[L.f[60][0]]).dot(L.v[L.f[60][0]] - c) < 0: L.f = [tuple(reversed(f)) for f in L.f]
    file(f'jedi__skin__lid{s}', L, weight={'lid' + s: 1}, ink=0, occlude=False, ao=0)
    # the brow: a tapered sweep of hair laid on the ridge, thick at the nose end, thinning past its arch
    HS = Skin(SKIN); path = [(0.0135, 2.1475), (0.025, 2.1496), (0.04, 2.1526), (0.054, 2.1528), (0.069, 2.1455)]
    pts = [HS.bvh.ray_cast(Vector((a * x, b, 0.3)), Vector((0, 0, -1)))[0] for a, b in path]
    BROW = strap(HS, pts, lambda t: lerp(0.0062, 0.001, smooth(0.35, 1, t)) * lerp(0.55, 1, smooth(0, 0.2, t)), thick=0.0018, lift=0.0004, cols=4, ds=0.005, ease=1, round_=0.8, edge=1.0)
    # and hairs over it, each a sliver that leans out and up at the nose and lies down along the tail, so its edge is never one clean cut
    way = curve(pts, 0.004); m_ = len(way) - 1
    for k in range(4 * m_):
        t = (k + 0.5) / (4 * m_); a = way[int(t * m_)]; b = way[min(m_, int(t * m_) + 1)]; along = (b - a).normalized(); hi = k % 2
        half = lerp(0.0062, 0.0012, smooth(0.35, 1, t)); lean = (lerp(0.8, -0.1, smooth(0, 0.45, t)) if hi else lerp(0.5, 0.12, smooth(0, 0.5, t))) + 0.22 * math.sin(k * 2.4)
        go = (along * math.cos(lean) + Vector((0, 1, 0)) * math.sin(lean)).normalized(); foot = a + Vector((0, half * (0.35 if hi else -0.8), 0)); n_ = lerp(0.0075, 0.006, t); ps = []
        for u, w in ((0, 0.0009), (0.55, 0.0007), (1, 0.0)):
            c_, nn = HS.near(foot + go * (n_ * u)); side = go.cross(nn).normalized(); up = c_ + nn * (0.0021 + 0.0006 * math.sin(u * 3))
            ps += [up - side * w, up + side * w] if w else [up]
        i0 = [BROW.vert(q, 0.86 + 0.28 * (k * 0.618 % 1)) for q in ps]; F__ = [(i0[0], i0[1], i0[3], i0[2]), (i0[2], i0[3], i0[4])]
        nn = (ps[1] - ps[0]).cross(ps[2] - ps[0]); BROW.f += F__ if nn.z > 0 else [tuple(reversed(f)) for f in F__]
    file(f'jedi__hair-matte__brow{s}', BROW, weight={'brow' + s: 1}, ink=0, occlude=False, ao=0)
HEADV = Skin(SKIN)
# ---- what is behind his lips: a dark pocket hung from the backs of both, which goes wherever they do (it takes the same share of the
# mouth's joints as the skin beside it: model/face.js), so it can never come out through a cheek
_lx = np.linspace(0, 0.026, 14); _lz = {y: np.polyfit(_lx ** 2, [HEADV.bvh.ray_cast(Vector((x, y, 0.3)), Vector((0, 0, -1)))[0].z for x in _lx], 2) for y in (2.041, 2.028)}
lipz = lambda x, y: float(np.polyval(_lz[2.041 if y > 2.0345 else 2.028], x * x))
print('LIPS', [(x, round(lipz(x, 2.04), 4), round(lipz(x, 2.03), 4)) for x in (0, .01, .02, .027)])
MAW = Mesh(); rows = [[], [], [], [], []]; W_ = []
for i in range(-7, 8):
    x = i / 7 * MOUTHW; e = 1 - (i / 7) ** 2; up, lo = lipz(x, 2.0385), lipz(x, 2.0305)
    for r_, y, z, w in ((0, 2.0345 + 0.0015 + 0.0035 * e, up - 0.004, 'head'), (1, 2.0345 + 0.002 + 0.016 * e, min(up, lo) - 0.007 - 0.02 * e, 'head'), (2, 2.0345, min(up, lo) - 0.007 - 0.03 * e, 'jaw'), (3, 2.0345 - 0.002 - 0.018 * e, min(up, lo) - 0.006 - 0.02 * e, 'jaw'), (4, 2.0345 - 0.0015 - 0.0035 * e, lo - 0.004, 'jaw')):
        rows[r_].append(MAW.vert(Vector((x, y, z)))); W_.append({w: 1})
for a, b in zip(rows, rows[1:]): MAW.bridge(a, b, closed=False)
if sum((MAW.v[f[1]] - MAW.v[f[0]]).cross(MAW.v[f[2]] - MAW.v[f[0]]).z for f in MAW.f) < 0: MAW.f = [tuple(reversed(f)) for f in MAW.f]      # (it faces out)
file('jedi__skin__maw', MAW, W_, ink=0, occlude=False, ao=0)
