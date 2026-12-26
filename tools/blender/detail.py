# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# FINE DETAIL for the outfits built on kitlib.py (jedi_detail.py, mando_detail.py): what is drawn ON a finished piece and
# moves exactly as it does. A Lay is the piece (or several) to draw on: every point laid on it takes the weights of the
# very spot it lies on, so nothing slides or lifts as he bends.
#   groove   a cut line with a lit lower lip: panel lines, the borders of plates
#   stitch   a run of thread            cord    piping, a raised seam, a lace
#   rivet    a domed stud               band    a flat strap, a taped seam
#   patch    a panel standing proud     nicks   the bare marks of old blows
# It is all drawn a little larger than life, to be read from the game's own camera. Everything of one material and slot is
# filed as one piece (flush()), and takes that material's colour, so the customizer still owns every colour.
from kitlib import *
import kitlib as K

class Lay:
    """finished pieces to draw on, by name (the third part of a piece's name; a trailing * takes any ending)"""
    def __init__(self, *names, tag=None, own=None, limb=None, by=0.12):
        self.v, self.f, self.w = [], [], []
        hit = own or [q for q in PIECES if any(q['name'].split('__')[2] == n or (n[-1] == '*' and q['name'].split('__')[2].startswith(n[:-1])) for n in names) and (tag is None or tag in q['name'])]
        if not hit: raise KeyError(names)
        self.name = hit[0]['name']
        for q in hit:
            k = len(self.v); self.v += q['M'].v; self.w += q['W']
            for f in q['M'].f:
                for i in range(1, len(f) - 1): self.f.append((f[0] + k, f[i] + k, f[i + 1] + k))
        if limb:      # (only what follows that limb, 'armR', 'legL'; or 'trunk', what follows no arm: they hang close by each other)
            share = [sum(x for n, x in w.items() if n.startswith('arm' if limb == 'trunk' else limb)) for w in self.w]
            self.f = [f for f in self.f if all((share[i] < 0.45 if limb == 'trunk' else share[i] > by) for i in f)]
        self.f = [f for f in self.f if len(set(f)) == 3 and (self.v[f[1]] - self.v[f[0]]).cross(self.v[f[2]] - self.v[f[0]]).length > 1e-10]
        self.n = [Vector() for _ in self.v]
        for a, b, c in self.f:
            n = (self.v[b] - self.v[a]).cross(self.v[c] - self.v[a])
            for i in (a, b, c): self.n[i] += n
        self.n = [n.normalized() if n.length > 1e-14 else Vector((0, 1, 0)) for n in self.n]
        self.bvh = BVHTree.FromPolygons(self.v, self.f)
    def _at(self, hit, i, face=None):
        f = self.f[i]; b = geometry.barycentric_transform(hit, *[self.v[j] for j in f], Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
        b = [max(0, x) for x in b]; n = sum((self.n[j] * x for j, x in zip(f, b)), Vector()).normalized(); w = {}
        for j, x in zip(f, b):
            for k, y in self.w[j].items(): w[k] = w.get(k, 0) + x * y
        return hit, n, w
    def near(self, p): h, _, i, _ = self.bvh.find_nearest(Vector(p)); return self._at(h, i)
    def cast(self, o, d, reach=1.0):
        h, _, i, _ = self.bvh.ray_cast(Vector(o), Vector(d).normalized(), reach); return self._at(h, i) if h is not None else None
    # ways to draw on it: each gives fn(u, v) -> a point just over it, for the paths below
    def front(self, face=1, z=0.6):
        """as seen from the front (1) or behind (-1): u across, v the height"""
        def f(u, v): h = self.cast((u, v, z * face), (0, 0, -face)); return (h or self.near((u, v, 0.15 * face)))[0]
        return f
    def round(self, limb, reach=0.22):
        """round a limb: u the angle (0 the front, + outward), v how far down the bone (0..1)"""
        def f(u, v): o = limb.point(v, u, reach); h = self.cast(o, -limb.dir(u), reach); return (h or self.near(limb.point(v, u, 0.08)))[0]
        return f
    def waist(self, reach=0.6):
        def f(a, y): d = Vector((math.sin(a), 0, math.cos(a))); h = self.cast(d * reach + Vector((0, y, 0)), -d, reach); return (h or self.near(d * 0.17 + Vector((0, y, 0))))[0]
        return f
    def map(self, fn):
        """for plate(): (u, v) -> point, normal"""
        return lambda u, v: self.near(fn(u, v))[:2]

def even(P, ds, closed=False):
    """a path stepped evenly"""
    P = [Vector(p) for p in P]; P = P + [P[0]] if closed else P; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    n = max(2, round(L[-1] / ds)); out = []; k = 0
    for i in range(n if closed else n + 1):
        s = L[-1] * i / n
        while k < len(L) - 2 and L[k + 1] < s: k += 1
        out.append(P[k].lerp(P[k + 1], (s - L[k]) / max(1e-9, L[k + 1] - L[k])))
    return out
def line(fn, a, b, n=24): return [fn(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)) for i in range(n + 1)]
def draw(fn, *pts, n=10, soft=True):
    """a path through points drawn on a surface, curved (soft) or straight from one to the next"""
    if not soft: return [p for a, b in zip(pts, pts[1:]) for p in line(fn, a, b, n)]
    Q = [Vector(p) for p in pts]; Q = [Q[0] * 2 - Q[1]] + Q + [Q[-1] * 2 - Q[-2]]; out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for k in range(n):
            t = k / n; q = 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); out.append(fn(q.x, q.y))
    out.append(fn(Q[-2].x, Q[-2].y)); return out
def border(outline, at, d, r=0.012, ds=0.012):
    """the line that runs inside a plate's own outline, d in from it (give plate()'s outline, map and corner radius)"""
    P = resample(rounded(outline, r), ds)
    if area(P) < 0: P.reverse()
    I = inset(P, d); I = [p for p in I if in_poly(P, p) and edge_dist(P, p) > d * 0.93]
    return [at(p.x, p.y)[0] + at(p.x, p.y)[1] * 0.03 for p in I]

STORE = {}
def _store(on, mat, kind, ink, tag):
    h, m, _, *rest = on.name.split('__'); key = (h, mat or m, '__'.join([tag] if tag else rest), kind, ink)
    return STORE.setdefault(key, (Mesh(), []))
def _frame(on, P, i, closed):
    n_ = len(P); a, b = (P[i - 1], P[(i + 1) % n_]) if closed else (P[max(0, i - 1)], P[min(n_ - 1, i + 1)])
    p, n, w = on.near(P[i]); d = b - a; d = (d - n * d.dot(n)).normalized(); return p, n, w, d, d.cross(n).normalized()
def _sweep(on, path, prof, tones, store, ds, closed, taper=None, hold=True):
    """a section [(across, up)] swept along a path, each point set on the surface under it"""
    M, W = store; P = even(path, ds, closed); R = []
    for i in range(len(P)):
        p, n, w, d, s = _frame(on, P, i, closed); k = taper(i / max(1, len(P) - 1)) if taper else 1; r = []
        for (a, u), t in zip(prof, tones):
            q, m, w2 = on.near(p + s * a * k) if hold else (p + s * a * k, n, w)
            if (q - (p + s * a * k)).length > 0.01: q, m, w2 = p + s * a * k, n, w      # (off the piece's edge: carried straight on)
            r.append(M.vert(q + (m + n).normalized() * u, t)); W.append(top4(w2))
        R.append(r)
    for i in range(len(R) if closed else len(R) - 1):
        a, b = R[i], R[(i + 1) % len(R)]
        for j in range(len(prof) - 1): M.f.append((a[j], a[j + 1], b[j + 1], b[j]))
def groove(on, path, w=0.0042, up=0.0012, tone=0.34, lip=1.4, mat=None, closed=False, ds=0.011, tag=None, taper=None, flip=False):
    """a line cut in the piece, its lower lip catching the light (flip: the other side)"""
    h = w / 2
    _sweep(on, path, [(-h, up), (h, up)], [tone, tone], _store(on, mat, 'film', 0, tag), ds, closed, taper)
    if lip: _sweep(on, path, [(h, up), (h + w * 0.5, up)] if not flip else [(-h - w * 0.5, up), (-h, up)], [lip, lip], _store(on, mat, 'film', 0, tag), ds, closed, taper)
def cord(on, path, r=0.004, tone=1.15, mat=None, closed=False, ds=0.012, tag=None, up=0.0, taper=None):
    _sweep(on, path, [(-r * 1.15, up - 0.001), (-r * 0.6, up + r * 0.95), (r * 0.6, up + r * 0.95), (r * 1.15, up - 0.001)], [tone * 0.55, tone * 1.1, tone * 1.1, tone * 0.55], _store(on, mat, 'film', 0, tag), ds, closed, taper)
def band(on, path, half=0.01, thick=0.005, tone=1.0, edge=1.3, mat=None, closed=False, ds=0.015, tag=None, ink=0.35, up=0.0):
    _sweep(on, path, [(-half, up - 0.003), (-half, up + thick * 0.7), (-half * 0.8, up + thick), (half * 0.8, up + thick), (half, up + thick * 0.7), (half, up - 0.003)], [tone * 0.55, tone * edge, tone * edge, tone * edge, tone * edge, tone * 0.55], _store(on, mat, 'part', ink, tag), ds, closed)
def stitch(on, path, gap=0.0175, long=0.0105, w=0.0032, up=0.002, tone=1.5, mat=None, closed=False, tag=None):
    """a run of thread: each stitch a little roof of its own"""
    M, W = _store(on, mat, 'film', 0, tag); P = even(path, gap, closed)
    for i in range(len(P) if closed else len(P) - 1):
        a = P[i]; b = P[(i + 1) % len(P)]; m = (a + b) / 2; p, n, w_, = on.near(m); d = b - a; d = (d - n * d.dot(n)).normalized(); s = d.cross(n); h = long / 2; w4 = top4(w_)
        k = [M.vert(p + d * x * h + s * y * w / 2 + n * (up * 0.35), tone * 0.8) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [M.vert(p + d * x * h * 0.55 + n * (up + 0.0012), tone * 1.15) for x in (-1, 1)]
        W += [w4] * 6; M.f += [(k[4], k[5], k[1], k[0]), (k[5], k[4], k[3], k[2]), (k[5], k[2], k[1]), (k[4], k[0], k[3])]
def rivet(on, p, r=0.0062, h=0.0036, n=8, tone=1.25, mat=None, tag=None, slot=False):
    M, W = _store(on, mat, 'film', 0, tag); c, nn, w = on.near(p); u = nn.orthogonal().normalized(); v = nn.cross(u); w = top4(w); k0 = len(M.v); R = []
    for q, y, t in ((1.35, 0.0011, 0.35), (1.0, 0.0012, 0.5), (0.85, h * 0.75, tone), (0.45, h, tone * 1.1)): R.append(M.ring([c + (u * math.cos(i / n * math.tau) + v * math.sin(i / n * math.tau)) * r * q + nn * y for i in range(n)], t))
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    M.cap(R[-1])
    if slot: a = R[-1]; M.s[a[0]] = M.s[a[n // 2]] = 0.3
    W += [w] * (len(M.v) - k0)
def rivets(on, path, n, **kw):
    P = even(path, sum((b - a).length for a, b in zip(path, path[1:])) / max(1, n - 1) * 0.9999)
    for p in P[:n]: rivet(on, p, **kw)
def patch(on, outline, fn, lift=0.0, thick=0.004, bevel=0.0025, ds=0.016, r=0.012, mat=None, tag=None, ink=0.4, tone=1.0, edge=1.25, height=None, crown=0.0015):
    """a panel standing proud of the piece: outline in fn's (u, v)"""
    k = 1.0; at = on.map(fn); M2 = plate(outline, at, lift=lift, thick=thick, bevel=bevel, ds=ds, r=r, tone=tone, edge=edge, skirt=0.005, height=height, crown=crown)
    M, W = _store(on, mat, 'part', ink, tag); W += [top4(on.near(p)[2]) for p in M2.v]; M.join(M2); return M2
def nicks(on, spots, mat=None, tag=None, tone=1.6):
    """old blows: [(where, which way, how long)], a bright scratch with a dark edge"""
    for p, d, L in spots:
        q, n, _ = on.near(p); d = Vector(d); d = (d - n * d.dot(n)).normalized(); path = [q + d * L * t for t in (-0.5, -0.2, 0.1, 0.5)]
        groove(on, path, w=0.0028, tone=tone, lip=0.45, mat=mat, tag=tag, ds=0.009, taper=lambda t: 0.15 + 0.85 * math.sin(math.pi * clamp(t, 0.03, 0.97)))

def paint(on, outline, fn, off=0.002, tone=1.0, mat=None, tag=None, ds=0.012, r=0.002):
    """a flat shape inlaid in the piece: outline in fn's (u, v)"""
    S = sheet(outline, on.map(fn), off=off, ds=ds, r=r, tone=tone); f = max(S.f, key=lambda f: (S.v[f[1]] - S.v[f[0]]).cross(S.v[f[2]] - S.v[f[0]]).length)
    if (S.v[f[1]] - S.v[f[0]]).cross(S.v[f[2]] - S.v[f[0]]).dot(on.near(S.v[f[0]])[1]) < 0: S.f = [tuple(reversed(f)) for f in S.f]
    M, W = _store(on, mat, 'film', 0, tag); W += [top4(on.near(p)[2]) for p in S.v]; M.join(S)

def flush(label='det'):
    """file all that was drawn"""
    k = 0; tris = 0
    for (hero, mat, tags, kind, ink), (M, W) in STORE.items():
        if kind == 'part': M.outward()
        piece(f'{hero}__{mat}__{label}{k}{"film" if kind == "film" else ""}__{tags}', M, {'hips': 1}, ink=ink, occlude=False); PIECES[-1]['W'] = W; k += 1; tris += sum(len(f) - 2 for f in M.f)
    STORE.clear(); print('DETAIL', k, 'pieces,', tris, 'triangles')
