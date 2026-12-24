# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# ARMOUR KIT: how the trooper's plates are modelled. Every plate is a patch drawn on a smooth guide surface (a Tube round
# a limb, the trunk or the head): an outline, optional holes, pressed detail, a real rim and a rounded edge. The same
# surface then carries what lies on the plate: panel lines, painted markings and raised fittings.
#
# Everything is drawn at the STANDARD build, in the rig's own frame (y up, facing +z, his right hand at +x), which is what
# the player sees. The game takes a hero in from its broadest build (src/player/model/body.js fitBody), so finish()
# undoes that fit before the export, joint by joint.
#
# The vertex colour is not a colour: red is a painted shade (0.5 leaves the plate as it is, lower is darker), green is how
# heavy the ink outline is there (0.5 is the game's own line). So the customizer's paints still own every colour.
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.geometry import delaunay_2d_cdt
from mathutils.bvhtree import BVHTree

V3 = lambda *a: np.array(a, dtype=float)
unit = lambda v: v / np.linalg.norm(v)

# ---- the rig at rest (src/player/model/rig.js DIM) ----
J = {'hips': V3(0, 1.12, 0), 'torso': V3(0, 1.25, 0), 'chest': V3(0, 1.55, 0), 'head': V3(0, 2.03, 0)}
for s, x in (('R', 1), ('L', -1)):
    sh = V3(0.258 * x, 1.87, 0); a = -0.12; d = V3(math.sin(a) * x, -math.cos(a), 0)
    J.update({f'arm{s}.sh': sh, f'arm{s}.el': sh + d * 0.34, f'arm{s}.wr': sh + d * 0.64,
              f'leg{s}.hip': V3(0.105 * x, 1.06, 0), f'leg{s}.knee': V3(0.105 * x, 0.57, 0), f'leg{s}.ank': V3(0.105 * x, 0.12, 0)})
FIT = dict(limb=1 - 0.12 * 1.8, wide=1 - 0.08 * 1.6, deep=1 - 0.12 * 1.1)   # the standard build against the broadest (index.js)

def _fit_matrices():
    M = {n: np.eye(4) for n in list(J)}
    for n in ('hips', 'torso', 'chest'): M[n] = np.diag([FIT['wide'], 1, FIT['deep'], 1.0])
    for s in 'LR':
        for key, a, b, helpers in ((f'arm{s}.sh', f'arm{s}.sh', f'arm{s}.el', ('up1', 'up2', 'shm')), (f'arm{s}.el', f'arm{s}.el', f'arm{s}.wr', ('tw1', 'tw2', 'elm')),
                                   (f'leg{s}.hip', f'leg{s}.hip', f'leg{s}.knee', ('hpm',)), (f'leg{s}.knee', f'leg{s}.knee', f'leg{s}.ank', ('knm',))):
            ax = unit(J[b] - J[a]); R = np.eye(3) * FIT['limb'] + np.outer(ax, ax) * (1 - FIT['limb'])
            m = np.eye(4); m[:3, :3] = R; m[:3, 3] = J[a] - R @ J[a]
            for n in (key, *(key[:4] + '.' + h for h in helpers)): M[n] = m
    return M
FITM = _fit_matrices()

# ---- guide surfaces ----
def _interp(xs, ys, x):
    """a smooth curve through the rows (monotone cubic: no overshoot between two sections)"""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    h = np.diff(xs); d = np.diff(ys) / h; m = np.zeros_like(ys); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1):
        if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    x = np.clip(x, xs[0], xs[-1]); i = np.clip(np.searchsorted(xs, x) - 1, 0, len(h) - 1); t = (x - xs[i]) / h[i]
    return (2*t**3 - 3*t**2 + 1) * ys[i] + (t**3 - 2*t**2 + t) * h[i] * m[i] + (-2*t**3 + 3*t**2) * ys[i + 1] + (t**3 - t**2) * h[i] * m[i + 1]

class Tube:
    """a surface round an axis. rows: (s, front, out, back, in) half-extents at the distance s along it; a point on it is
       (degrees, s): 0 the front, 90 the outside, 180 behind. at: [(s, along)] if s isn't the distance itself (domes).
       n: how square its section is (2 an ellipse). press: detail(deg, s) -> metres, pressed in or out of it"""
    def __init__(self, origin, axis, front, side, rows, n=2.3, press=None, at=None):
        self.o, self.ax, self.fr = np.array(origin, float), unit(np.array(axis, float)), np.array(front, float)
        self.fr = unit(self.fr - self.ax * self.fr.dot(self.ax)); sd = np.cross(self.ax, self.fr)
        self.sd = sd * (1 if sd.dot(np.array(side, float)) > 0 else -1)
        self.rows, self.n, self.press, self.at = np.array(rows, float), n, press, at
        self.R = float(np.mean(self.rows[:, 1:])); self.flat = False
    def with_(self, **kw):
        import copy; c = copy.copy(self)
        for k, v in kw.items(): setattr(c, k, v)
        return c
    def raw(self, uv):
        g, s = np.radians(uv[:, 0]), uv[:, 1]
        f, o, b, i = (_interp(self.rows[:, 0], self.rows[:, k], s) for k in (1, 2, 3, 4))
        n = self.n(s) if callable(self.n) else self.n
        c, q = np.cos(g), np.sin(g)
        z = np.where(c >= 0, f, b) * np.sign(c) * np.abs(c) ** (2 / n); x = np.where(q >= 0, o, i) * np.sign(q) * np.abs(q) ** (2 / n)
        y = s if self.at is None else _interp([a for a, _ in self.at], [b for _, b in self.at], s)
        return self.o + np.outer(y, self.ax) + np.outer(z, self.fr) + np.outer(x, self.sd)
    def metric(self): return np.array([math.radians(1) * self.R, 1.0])
    def _nrm(self, uv, P):
        e = np.array([1.0, 0.002]); a = P(uv + [e[0], 0]) - P(uv - [e[0], 0]); b = P(uv + [0, e[1]]) - P(uv - [0, e[1]])
        n = np.cross(a, b); L = np.linalg.norm(n, axis=1); bad = L < 1e-9; n[~bad] /= L[~bad][:, None]
        out = P(uv) - (self.o + np.outer((P(uv) - self.o) @ self.ax, self.ax)); n[bad] = -self.ax if self.at else 0
        flip = np.einsum('ij,ij->i', n, out) < 0; n[flip & ~bad] *= -1
        return n
    def __call__(self, uv, lift=0.0):
        uv = np.atleast_2d(np.asarray(uv, float)); p = self.raw(uv); n = self._nrm(uv, self.raw)
        d = np.full(len(uv), lift, float) if np.isscalar(lift) else np.asarray(lift, float)
        if self.press is not None: d = d + self.press(uv[:, 0], uv[:, 1])
        return p + n * d[:, None]
    def normal(self, uv): uv = np.atleast_2d(np.asarray(uv, float)); return self._nrm(uv, self.__call__)

class Face(Tube):
    """a Tube seen straight on: a point is (x, s) with x across the front (back=True: across the back), so chest, belly and
       back plates are drawn the way you'd sketch them"""
    def __init__(self, tube, back=False):
        self.__dict__.update(tube.__dict__); self.back = back; self.press = None
    def metric(self): return np.array([1.0, 1.0])
    def raw(self, uv):
        x, s = uv[:, 0], uv[:, 1]
        f, o, b, i = (_interp(self.rows[:, 0], self.rows[:, k], s) for k in (1, 2, 3, 4)); d = b if self.back else f
        n = self.n(s) if callable(self.n) else self.n
        z = d * np.clip(1 - np.abs(np.clip(x / o, -0.985, 0.985)) ** n, 0, 1) ** (1 / n) * (-1 if self.back else 1)
        return self.o + np.outer(s, self.ax) + np.outer(z, self.fr) + np.outer(x, self.sd)
    def _nrm(self, uv, P):
        e = 0.002; n = np.cross(P(uv + [e, 0]) - P(uv - [e, 0]), P(uv + [0, e]) - P(uv - [0, e]))
        n /= np.linalg.norm(n, axis=1)[:, None]; w = self.fr * (-1 if self.back else 1)
        n[n @ w < 0] *= -1
        return n

# ---- outlines ----
def mirror(half):
    """the right half of an outline, from its point on the middle line round to the other: the whole outline"""
    return list(half) + [(-x, y) for x, y in reversed(half) if abs(x) > 1e-6]
def ring(top, bottom):
    """a plate all the way round a Tube: its two rims as [(deg, s)] from 0 to 180, the same on both sides, or -180..180"""
    f = lambda r: sorted(r) if min(d for d, _ in r) < 0 else sorted({(-d, s) for d, s in r} | set(r))
    return f(top) + f(bottom)[::-1]
def rounded(poly, r, k=4, m=(1, 1)):
    """an outline with its corners rounded by r metres"""
    out, P = [], [np.array(p, float) * m for p in poly]
    for i, p in enumerate(P):
        a, b = P[i - 1] - p, P[(i + 1) % len(P)] - p; la, lb = np.linalg.norm(a), np.linalg.norm(b); q = min(r, la * 0.45, lb * 0.45)
        A, Bv = p + a / la * q, p + b / lb * q
        for j in range(k + 1): t = j / k; out.append(tuple(((1 - t) ** 2 * A + 2 * t * (1 - t) * p + t * t * Bv) / m))
    return out
def inside(poly, P):
    x, y = P[:, 0], P[:, 1]; c = np.zeros(len(P), bool); n = len(poly)
    for k in range(n):
        (x1, y1), (x2, y2) = poly[k], poly[(k + 1) % n]
        if y1 != y2: c ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
    return c
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
bump = lambda x, w: np.exp(-(x / w) ** 2)

def _mesh2d(S, poly, holes, step):
    """triangles filling the outline (less its holes), its edges kept and a grid of points inside, so it bends smoothly"""
    m = S.metric(); loops = [poly, *holes]; vs, es = [], []
    for L in loops:
        L = [np.array(p, float) for p in L]; first = len(vs)
        for i, p in enumerate(L):
            q = L[(i + 1) % len(L)]; k = max(1, int(math.ceil(np.linalg.norm((q - p) * m) / step)))
            vs += [tuple((p + (q - p) * j / k) * m) for j in range(k)]
        es += [(first + i, first + (i + 1) % (len(vs) - first)) for i in range(len(vs) - first)]
    B = np.array(vs); lo, hi = B.min(0), B.max(0)
    gx, gy = np.meshgrid(np.arange(lo[0] + step / 2, hi[0], step), np.arange(lo[1] + step / 2, hi[1], step)); G = np.stack([gx.ravel(), gy.ravel()], 1)
    sc = [[(np.array(p) * m) for p in L] for L in loops]; ok = inside(sc[0], G)
    for h in sc[1:]: ok &= ~inside(h, G)
    a = np.array([vs[e[0]] for e in es]); b = np.array([vs[e[1]] for e in es]); d = b - a; ll = (d * d).sum(1)
    if len(G):
        t = np.clip(((G[:, None] - a) * d).sum(2) / np.maximum(ll, 1e-12), 0, 1); near = np.sqrt((((a + t[..., None] * d) - G[:, None]) ** 2).sum(2)).min(1); ok &= near > step * 0.4
    vs += [tuple(p) for p in G[ok]]
    ov, oe, of, *_ = delaunay_2d_cdt([Vector(v) for v in vs], es, [], 0, 1e-6)
    P = np.array([tuple(v) for v in ov]); T = np.array([f for f in of if len(f) == 3]); C = P[T].mean(1)
    keep = inside(sc[0], C)
    for h in sc[1:]: keep &= ~inside(h, C)
    return P / m, T[keep]

# ---- building ----
PIECES = []   # {name, bm verts/faces as arrays, weight, shade, line}
class Piece: pass
def _emit(name, bm, weight, shade, line, film=False, tag=None):
    bm.normal_update(); bm.verts.index_update(); bm.verts.ensure_lookup_table(); p = Piece(); p.name, p.film = name, film
    p.v = np.array([v.co[:] for v in bm.verts]); p.f = [[v.index for v in f.verts] for f in bm.faces]; p.n = np.array([v.normal[:] for v in bm.verts])
    p.weight, p.line = weight, line
    lay = bm.verts.layers.float.get('shade'); p.shade = np.array([v[lay] for v in bm.verts]) if lay else np.full(len(p.v), 0.5)
    if shade is not None: p.shade = p.shade * shade(p.v) if callable(shade) else p.shade * shade
    bm.free(); PIECES.append(p); return p

def plate(name, S, poly, weight, holes=(), lift=0.012, thick=0.012, bevel=0.0035, step=0.02, line=0.32, shade=None, edge=1.25, closed=False):
    """a pressed plate on S, `lift` off it and `thick` deep, with a rounded lip. closed: it runs all round and meets itself"""
    uv, T = _mesh2d(S, poly, holes, step); top = lift + thick; co = S(uv, top); nr = S.normal(uv)
    bm = bmesh.new(); lay = bm.verts.layers.float.new('shade'); vs = [bm.verts.new(c) for c in co]
    for v in vs: v[lay] = 0.5
    for t in T:
        a, b, c = (co[i] for i in t); w = np.cross(b - a, c - a) @ nr[t].sum(0)
        if len(set(t)) == 3 and np.linalg.norm(np.cross(b - a, c - a)) > 1e-10: bm.faces.new([vs[i] for i in (t if w > 0 else t[::-1])])
    if closed: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0012)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    rim = [e for e in bm.edges if e.is_boundary]
    if thick:
        got = bmesh.ops.extrude_edge_only(bm, edges=rim)['geom']; low = [g for g in got if isinstance(g, bmesh.types.BMVert)]
        up = {}
        for e in bm.edges:
            for a, b in (tuple(e.verts), tuple(e.verts)[::-1]):
                if a in low and b not in low: up.setdefault(a, b)
        low = set(low)
        for v in low: n = up[v].normal.copy() if v in up else Vector((0, 0, 0)); v.co -= n * thick; v[lay] = 0.36
        bm.normal_update()
        if bevel:
            r = [e for e in rim if e.is_valid]
            res = bmesh.ops.bevel(bm, geom=r, offset=bevel, offset_type='OFFSET', segments=2, profile=0.5, affect='EDGES', clamp_overlap=True)
            for v in res['verts']: v[lay] = 0.5 * edge
    return _emit(name, bm, weight, shade, line)

def film(name, S, poly, weight, holes=(), lift=0.026, step=0.02, shade=None, closed=False):
    """paint, or a panel line: a skin lying on a plate, with no ink outline of its own"""
    uv, T = _mesh2d(S, poly, holes, step); co = S(uv, lift); nr = S.normal(uv); bm = bmesh.new(); vs = [bm.verts.new(c) for c in co]
    for t in T:
        a, b, c = (co[i] for i in t); w = np.cross(b - a, c - a) @ nr[t].sum(0)
        if np.linalg.norm(np.cross(b - a, c - a)) > 1e-11: bm.faces.new([vs[i] for i in (t if w > 0 else t[::-1])])
    if closed: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0008)
    return _emit(name, bm, weight, shade, 0, film=True)

def stroke(S, pts, width, taper=True):
    """the outline of a drawn line through pts: thicker in the middle and fine at its ends, like a pen's"""
    m = S.metric(); P = [np.array(p, float) * m for p in pts]; Q = []
    for a, b in zip(P, P[1:]): k = max(1, int(np.linalg.norm(b - a) / 0.012)); Q += [a + (b - a) * j / k for j in range(k)]
    Q.append(P[-1]); L, R = [], []
    for i, q in enumerate(Q):
        d = Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]; d = d / max(np.linalg.norm(d), 1e-9); t = i / (len(Q) - 1)
        w = width / 2 * (0.35 + 0.65 * math.sin(math.pi * t) ** 0.5 if taper else 1); n = np.array([-d[1], d[0]]) * w; L.append(tuple((q + n) / m)); R.append(tuple((q - n) / m))
    return L + R[::-1]

def solid(name, bm, M, weight, line=0.25, shade=None, bevel=0.003):
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.6], offset=bevel, offset_type='OFFSET', segments=2, profile=0.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    M4 = Matrix([[*r] for r in M]); bmesh.ops.transform(bm, matrix=M4, verts=bm.verts)
    if M4.determinant() < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return _emit(name, bm, weight, shade, line)
def frame(o, x, y, z):
    M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, z, o; return M
def seat(S, u, v, lift=0.0, spin=0.0):
    """a frame standing on S at (u, v): x across, y along it (up the plate), z out of the face"""
    p = S([[u, v]], lift)[0]; z = S.normal([[u, v]])[0]; y = -S.ax if S.ax[1] < 0 else S.ax; y = unit(y - z * y.dot(z)); x = np.cross(y, z)
    c, s = math.cos(spin), math.sin(spin); return frame(p, x * c + y * s, y * c - x * s, z)
def shift(M, x=0, y=0, z=0): N = M.copy(); N[:3, 3] = (M @ V3(x, y, z, 1))[:3]; return N
def box(name, M, size, weight, top=1.0, bevel=0.004, **kw):
    """a box w × h × d standing on its frame's z = 0; top: how much its outer face shrinks"""
    w, h, d = size; bm = bmesh.new(); vs = [bm.verts.new((x * w / 2 * k, y * h / 2 * k, z)) for z, k in ((0, 1), (d, top)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([vs[i] for i in f])
    return solid(name, bm, M, weight, bevel=bevel, **kw)
def disc(name, M, prof, weight, seg=18, bevel=0, **kw):
    """a turned fitting on its frame's z: prof [(radius, z)] from its foot to its top"""
    bm = bmesh.new(); rows = [[bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)] for r, z in prof]
    for a, b in zip(rows, rows[1:]):
        for i in range(seg): j = (i + 1) % seg; bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rows[-1]); return solid(name, bm, M, weight, bevel=bevel, **kw)
def slab(name, M, poly, depth, weight, bevel=0.003, **kw):
    """an outline in its frame's x, y, given depth (centred on z = 0)"""
    bm = bmesh.new(); n = len(poly); a = [bm.verts.new((x, y, -depth / 2)) for x, y in poly]; b = [bm.verts.new((x, y, depth / 2)) for x, y in poly]
    if sum(poly[i - 1][0] * poly[i][1] - poly[i][0] * poly[i - 1][1] for i in range(n)) < 0: a.reverse(); b.reverse()
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    return solid(name, bm, M, weight, bevel=bevel, **kw)
def band(name, path, width, thick, weight, across, **kw):
    """a strap swept along a path of points, `width` wide in the direction `across`"""
    P = [np.array(p, float) for p in path]; bm = bmesh.new(); rows = []; ac = unit(np.array(across, float))
    for i, p in enumerate(P):
        d = unit(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); n = unit(np.cross(d, ac)); w = np.cross(n, d) * width / 2
        rows.append([bm.verts.new(p + q) for q in (-w, w, w + n * thick, -w + n * thick)])
    for a, b in zip(rows, rows[1:]):
        for i in range(4): j = (i + 1) % 4; bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return solid(name, bm, np.eye(4), weight, **kw)

# ---- skinning ----
def rigid(*pairs): return lambda P: [dict(pairs)] * len(P)
def limb_share(limb, x):
    """a hard piece's share of its limb's roll, by where it sits along it (0..1), as deform.py gives the body's own pieces"""
    s = limb[:4]
    if limb.endswith('.el'): tau = min(2, x * 2); ch = [limb, s + '.tw1', s + '.tw2']
    elif limb.endswith('.sh'): tau = min(2, max(0, (x - 0.1) / 0.6 * 2)); ch = [s + '.up1', s + '.up2', limb]
    else: return rigid((limb, 1.0))
    k = int(min(1, tau)); u = tau - k
    return rigid(*[(n, w) for n, w in ((ch[k], 1 - u), (ch[k + 1], u)) if w > 1e-4])

# ---- finishing ----
def occlude(groups, body, rays=20, reach=0.07, deep=0.62):
    """painted shade in the creases: how much of the sky each vertex sees past the plates worn with it. groups: [(pieces to
       shade, pieces that shade them)]"""
    rng = np.random.default_rng(7); D = rng.normal(size=(rays, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
    for mine, over in groups:
        vs, fs = [tuple(v) for v in body[0]], [tuple(f) for f in body[1]]
        for p in over:
            if p.film: continue
            k = len(vs); vs += [tuple(v) for v in p.v]; fs += [tuple(i + k for i in f) for f in p.f]
        tree = BVHTree.FromPolygons(vs, fs)
        for p in mine:
            for i, (v, n) in enumerate(zip(p.v, p.n)):
                o = Vector(v + n * 0.004); hit = 0
                for d in D:
                    if d @ n < 0: d = -d
                    h = tree.ray_cast(o, Vector(d), reach)
                    if h[0] is not None: hit += 1 - h[3] / reach * 0.5
                p.shade[i] *= 1 - deep * min(1, hit / rays * 1.35)

def finish(rig, out):
    """undo the standard build's fit, hang every piece on the rig and write the file (each name: hero__material__piece__slot-variant)"""
    sc = bpy.context.scene; obs = []; merged = {}
    for p in PIECES:   # (what has no ink line of its own is named ...film: the game draws no hull for it)
        h, mat, piece, tag = p.name.split('__', 3); merged.setdefault(p.name if p.line else f'{h}__{mat}__{piece}film__{tag}', []).append(p)
    for name, ps in merged.items():
        vs, fs, ws, col = [], [], [], []
        for p in ps:
            W = p.weight(p.v); k = len(vs)
            for v, w, sh in zip(p.v, W, p.shade):
                M = sum(FITM[n] * x for n, x in w.items()); q = np.linalg.solve(M, np.append(v, 1))[:3]
                vs.append((q[0], -q[2], q[1])); ws.append(w); col.append((min(1, sh), p.line, 0.5, 1))   # (blue: the shadow bias, left alone)
            fs += [[i + k for i in f] for f in p.f]
        me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
        ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.array(col).ravel()); me.color_attributes.active_color = ca
        gs = {}
        for i, w in enumerate(ws):
            for n, x in w.items():
                if n not in gs: gs[n] = ob.vertex_groups.new(name=n)
                gs[n].add([i], x, 'REPLACE')
        ob.modifiers.new('rig', 'ARMATURE').object = rig; ob.parent = rig; obs.append(ob)
    for o in sc.objects: o.select_set(o is rig or o in obs)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False, export_vertex_color='ACTIVE',
                              export_materials='NONE', export_skins=True, export_animations=False, export_yup=True)
    tris = {n: sum(len(f) - 2 for p in ps for f in p.f) for n, ps in merged.items()}
    print('TROOPER ->', out, len(merged), 'meshes', sum(tris.values()), 'triangles'); return tris
