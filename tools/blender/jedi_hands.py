# (part of jedi.py, run by jedi_head.py) HIS HANDS: the body's own, cut finer where it shows (the knuckles, the finger
# joints, the nails), then knuckles, tendons and nails sculpted and painted on. Drawn once in the right wrist's frame and
# mirrored. The finger joints stay where the body has them, so the poses (src/player/model/jedi.js curlBodyHand) still fit.
_WR = JOINT['armR.wr']
def _hj(f, k): return JOINT[f'armR.f{f}.{k}'] - _WR if k < 4 else _hj(f, 3) + (_hj(f, 3) - _hj(f, 2)) * (0.8 if f > 1 else 0.95)
_down = _hj(3, 1).normalized(); PALM = (_hj(5, 1) - _hj(2, 1)).normalized().cross(_down).normalized()
if PALM.x > 0: PALM = -PALM
class Bone:
    """one finger bone: where it starts, which way it runs, and which way is its back"""
    def __init__(self, f, k):
        self.f, self.k, self.a, b = f, k, _hj(f, k), _hj(f, k + 1); self.L = (b - self.a).length; self.d = (b - self.a).normalized()
        t = ((_hj(3, 1) - self.a).normalized() + PALM).normalized() if f == 1 else PALM      # (the way it folds)
        self.back = -(t - self.d * t.dot(self.d)).normalized(); self.side = self.d.cross(self.back)
    def at(self, p):
        """(along it, across it, how far to its back)"""
        q = p - self.a; return q.dot(self.d), q.dot(self.side), q.dot(self.back)
BONES = [Bone(f, k) for f in range(1, 6) for k in (1, 2, 3)]
BONE = {(b.f, b.k): b for b in BONES}
SIZE = {1: 1.15, 2: 1.0, 3: 1.05, 4: 0.98, 5: 0.82}
def bone_of(w):
    """the finger bone that carries a point most (None: the palm)"""
    n, x = max(w.items(), key=lambda a: a[1]); return BONE[int(n[6]), int(n[8])] if len(n) == 9 and n[4:6] == '.f' else None
def hand_at(p): return Vector((abs(p.x) - _WR.x, p.y - _WR.y, p.z - _WR.z))
def nail(b, q):
    """(how much a point is on the nail, how much on its rim)"""
    if not b or b.k != 3: return 0.0, 0.0
    t, w, h = b.at(q); s = SIZE[b.f]; L = b.L * (1.08 if b.f > 1 else 1.0)
    if h < 0.001: return 0.0, 0.0
    e = math.hypot((t - L * 0.72) / (0.0125 * s), w / (0.0078 * s)); e = max(e, 0) ; return smooth(1.0, 0.82, e), smooth(1.3, 1.08, e) * smooth(0.84, 1.0, e)
KNUCKLE = [BONE[f, 1].a + BONE[f, 1].back * 0.014 for f in range(2, 6)]
TENDON = [(k, Vector((0.012 + 0.004 * i, -0.035, 0.012 - 0.008 * i)) - PALM * 0.012) for i, k in enumerate(KNUCKLE)]
def fine(q, b, n):
    """where the hand is cut finer"""
    return any((q - k).length < 0.021 for k in KNUCKLE) or (b and b.at(q)[2] > -0.002 and (b.k == 3 and b.at(q)[0] > b.L * 0.3 or abs(b.at(q)[0]) < 0.009 and b.k > 1))

# ---- cut finer: new points are added to the body's own lists, past the ones every other piece knows
_bn = normals(BP, BF)
def _refine():
    hand = [i for i, r in enumerate(BR) if r.startswith('hand')]; hs = set(hand); bone = {i: bone_of(BW[i]) for i in hand}
    mark, mid = set(), {}
    for f in BF:
        if all(i in hs for i in f):
            c = hand_at(sum((BP[i] for i in f), Vector()) / 3)
            if fine(c, bone[f[0]], None): mark |= {tuple(sorted((f[k], f[(k + 1) % 3]))) for k in range(3)}
    for a, b in sorted(mark):
        m = (BP[a] + BP[b]) / 2; m -= (_bn[a] * (m - BP[a]).dot(_bn[a]) + _bn[b] * (m - BP[b]).dot(_bn[b])) * 0.5      # (off the flat of the face, onto the curve its corners lie on)
        w = {}
        for i in (a, b):
            for n, x in BW[i].items(): w[n] = w.get(n, 0) + x / 2
        mid[a, b] = len(BP); BP.append(m); BW.append(w); BR.append(BR[a]); _bn.append((_bn[a] + _bn[b]).normalized())
    out = []
    for f in BF:
        M = [mid.get(tuple(sorted((f[k], f[(k + 1) % 3])))) for k in range(3)] if len(f) == 3 else [None]; c = sum(m is not None for m in M)
        if not c: out.append(f); continue
        if c == 3: a, b, d = f; x, y, z = M; out += [(a, x, z), (x, b, y), (z, y, d), (x, y, z)]; continue
        k = next(k for k in range(3) if M[k] is not None and (c == 1 or M[(k + 1) % 3] is not None)); a, b, d = f[k], f[(k + 1) % 3], f[(k + 2) % 3]; x, y = M[k], M[(k + 1) % 3]
        out += [(a, x, d), (x, b, d)] if c == 1 else [(x, b, y), (a, x, y), (a, y, d)]
    return out
SKF = _refine()      # (the skin's faces: BF with the hands cut finer)

def _line(p, a, b):
    t = clamp((p - a).dot(b - a) / (b - a).length_squared); return t, (p - a.lerp(b, t)).length
def hand_sculpt(i):
    p = BP[i]; x = 1 if p.x > 0 else -1; q = hand_at(p); n = Vector((_bn[i].x * x, _bn[i].y, _bn[i].z)); b = bone_of(BW[i]); d = Vector()
    dorsal = smooth(0.0, 0.5, -n.dot(PALM))
    # the knuckles stand up, the skin sinks between them; a tendon runs back from each toward the wrist
    for k, c in enumerate(KNUCKLE):
        d -= PALM * dorsal * 0.0042 * bump((q - c).length, 0, 0.0105 if k < 3 else 0.009)
        if k: d += PALM * dorsal * 0.0032 * bump((q - (c + KNUCKLE[k - 1]) / 2).length, 0, 0.0075)
    if not b:
        for a, e in TENDON[:4]:
            t, r = _line(q, a, e); d -= PALM * dorsal * 0.0024 * bump(r, 0, 0.0055) * smooth(0.0, 0.15, t) * smooth(1.0, 0.6, t)
    else:
        t, w, h = b.at(q); s = SIZE[b.f]; u = t / b.L; back = smooth(0.0, 0.7, n.dot(b.back))
        if b.k > 1: d += b.back * back * 0.0022 * s * bump(t, 0, 0.0065)                         # the joint at its root
        if b.k < 3:
            e = BONE[b.f, b.k + 1]; d += e.back * back * 0.0022 * s * bump((q - e.a).dot(e.d), 0, 0.0065)      # and at its end
            r = n - b.d * n.dot(b.d); d -= r * 0.0011 * s * bump(u, 0.52, 0.22) * (1 if b.f > 1 or b.k > 1 else 0)      # slimmer between them
        else:
            on, rim = nail(b, q); d += b.back * (0.0006 * on - 0.0009 * rim); d -= b.side * w * 0.14 * smooth(0.5, 1.2, u)
    q += d; return Vector(((q.x + _WR.x) * x, q.y + _WR.y, q.z + _WR.z))
def hand_paint(i):
    p = BP[i]; x = 1 if p.x > 0 else -1; q = hand_at(p); n = Vector((_bn[i].x * x, _bn[i].y, _bn[i].z)); b = bone_of(BW[i]); s = 1.0
    s *= lerp(1, 1.1, smooth(0.2, 0.7, n.dot(PALM)) * smooth(-0.02, -0.05, q.y))          # the palm is paler
    for k in range(1, 4): s *= 1 - 0.16 * bump((q - (KNUCKLE[k] + KNUCKLE[k - 1]) / 2).length, 0, 0.007)
    if not b:      # the hollows between the tendons
        for (a, e), (c, g) in zip(TENDON, TENDON[1:]):
            t, r = _line(q, (a + c) / 2, (e + g) / 2); s *= 1 - 0.15 * smooth(0.2, 0.6, -n.dot(PALM)) * bump(r, 0, 0.0055) * smooth(0.95, 0.5, t)
    if b:
        on, rim = nail(b, q); s *= lerp(lerp(1, 0.62, rim), 1.38, on)
        for e in ([b] if b.k > 1 else []) + ([BONE[b.f, b.k + 1]] if b.k < 3 else []):
            t = (q - e.a).dot(e.d); s *= 1 - (0.24 if abs(n.dot(e.back)) > 0.5 else 0) * bump(t, 0, 0.0022)      # the creases at each joint
    return s
