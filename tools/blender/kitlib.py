# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# OUTFIT KIT: what a hero's own outfit script (mando.py) is built from. It opens the shipped hero body (hero-body.glb),
# and gives clean ways to model on it: pressed plates drawn as an outline and laid over the body, lofted sleeves and
# shells, cloth with real folds. Every piece carries
#   - the body's own skin weights (or one set of them, for a plate that must not bend), so the game's rig drives it;
#   - a painted SHADE per vertex (contact shadow baked by ray, light on the edges, dark in the seams), which the game
#     multiplies into the piece's palette colour (model/merge.js), so every customizer colour keeps working.
# Everything here is in the rig's frame: x to the armR side, y up, z to the front, metres.
import bpy, bmesh, json, math, os, struct, sys
import numpy as np
from mathutils import Vector, geometry, noise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(HERE, '../../src/player/model')
B = lambda p: Vector((p[0], -p[2], p[1]))     # rig -> Blender
TH = lambda v: Vector((v.x, v.z, -v.y))       # Blender -> rig
SIDES = (('R', 1), ('L', -1))
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
def smooth(a, b, x):
    u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u)
def lerp(a, b, t): return a + (b - a) * t
def bump(x, c, s): return math.exp(-((x - c) / s) ** 2)
def interp(t, x):
    for (a, p), (b, q) in zip(t, t[1:]):
        if x <= b: return lerp(p, q, clamp((x - a) / (b - a)))
    return t[-1][1]

# ---------- the body ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(MODEL, 'hero-body.glb'))
scene = bpy.context.scene
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = bpy.data.objects['body']
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not body: bpy.data.objects.remove(o)
JOINT = {b.name: TH(rig.matrix_world @ b.head_local) for b in rig.data.bones}
VG = [g.name for g in body.vertex_groups]
_mw = body.matrix_world
BP = [TH(_mw @ v.co) for v in body.data.vertices]
BW = [{VG[g.group]: g.weight for g in v.groups if g.weight > 1e-4} for v in body.data.vertices]
BF = [tuple(p.vertices) for p in body.data.polygons]
BODY_BVH = BVHTree.FromPolygons(BP, BF)

def region(name):
    """which part of the body a joint name belongs to"""
    if name.startswith('arm'):
        k = name[5:]
        return 'hand' + name[3] if k in ('wr',) or k.startswith('f') else ('fore' if k in ('el', 'tw1', 'tw2', 'elm') else 'upper') + name[3]
    if name.startswith('leg'): return {'hip': 'thigh', 'hpm': 'thigh', 'knee': 'shin', 'knm': 'shin', 'ank': 'foot'}[name[5:]] + name[3]
    return name
BR = []
for w in BW:
    acc = {}
    for n, x in w.items(): acc[region(n)] = acc.get(region(n), 0) + x
    BR.append(max(acc, key=acc.get))

def relaxed(points, faces, n, k=0.5):
    """the points smoothed n times along the mesh (muscle and skin detail gone: what cloth and pressed plate lie on)"""
    nb = [set() for _ in points]
    for f in faces:
        for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; nb[a].add(b); nb[b].add(a)
    P = [p.copy() for p in points]
    for _ in range(n):
        P = [p.lerp(sum((P[j] for j in nb[i]), Vector()) / len(nb[i]), k) if nb[i] else p for i, p in enumerate(P)]
    return P
SP = relaxed(BP, BF, 10)

class Surface:
    """part of the smoothed body, as something to lay plates on"""
    def __init__(self, regions):
        self.f = [f for f in BF if all(BR[i] in regions for i in f)]
        self.bvh = BVHTree.FromPolygons(SP, self.f)
        N = {}
        for f in self.f:
            n = (SP[f[1]] - SP[f[0]]).cross(SP[f[2]] - SP[f[0]])
            for i in f: N[i] = N.get(i, Vector()) + n
        self.N = {i: n.normalized() for i, n in N.items()}
    def at(self, hit, i):
        f = self.f[i]; w = geometry.barycentric_transform(hit, *[SP[j] for j in f], Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
        return hit, (self.N[f[0]] * w[0] + self.N[f[1]] * w[1] + self.N[f[2]] * w[2]).normalized()
    def cast(self, o, d):
        hit, _, i, _ = self.bvh.ray_cast(o, d)
        if hit is None: hit, _, i, _ = self.bvh.find_nearest(o + d * 0.35)
        return self.at(hit, i)
TRUNK = Surface({'hips', 'torso', 'chest', 'upperL', 'upperR', 'thighL', 'thighR'})

def face_map(face=1, flat=0.35):
    """a plate drawn as seen from the front (1) or the back (-1): (x, y) -> the body there"""
    def f(u, v):
        p, n = TRUNK.cast(Vector((u, v, 0.6 * face)), Vector((0, 0, -face)))
        return p, (n * (1 - flat) + Vector((0, 0, face)) * flat).normalized()
    return f

class Limb:
    """a limb's own frame: t along the bone (0..1), ang round it (0 the front, + toward the outside)"""
    def __init__(self, a, b, regions, out):
        self.a, self.b = JOINT[a], JOINT[b]; self.L = (self.b - self.a).length; self.ax = (self.b - self.a).normalized()
        self.fr = (Vector((0, 0, 1)) - self.ax * self.ax.z).normalized(); self.side = Vector((out, 0, 0)); self.side = (self.side - self.ax * self.side.dot(self.ax)).normalized()
        self.surf = Surface(regions); self.out = out
    def dir(self, ang): return self.fr * math.cos(ang) + self.side * math.sin(ang)
    def point(self, t, ang, r): return self.a + self.ax * (t * self.L) + self.dir(ang) * r
    def radius(self, t, ang):
        o = self.point(t, ang, 0.4); p, _ = self.surf.cast(o, -self.dir(ang)); d = p - self.a
        return (d - self.ax * d.dot(self.ax)).length
    def coords(self, p):
        d = p - self.a; t = d.dot(self.ax); r = d - self.ax * t
        return t / self.L, math.atan2(r.dot(self.side), r.dot(self.fr)), r.length
    def map(self, centre=0.0, R=0.08, even=None):
        """(metres round from `centre`, metres down the bone) -> surface. even: a fixed radius fn(t) in place of the body's"""
        def f(u, v):
            ang = centre + u / R; t = v / self.L; r = even(t, ang) if even else self.radius(t, ang)
            return self.point(t, ang, r), self.dir(ang)
        return f
ARM = {s: Limb(f'arm{s}.el', f'arm{s}.wr', {f'fore{s}', f'hand{s}', f'upper{s}'}, x) for s, x in SIDES}
UPPER = {s: Limb(f'arm{s}.sh', f'arm{s}.el', {f'upper{s}', f'fore{s}', 'chest'}, x) for s, x in SIDES}
THIGH = {s: Limb(f'leg{s}.hip', f'leg{s}.knee', {f'thigh{s}', f'shin{s}', 'hips'}, x) for s, x in SIDES}
SHIN = {s: Limb(f'leg{s}.knee', f'leg{s}.ank', {f'shin{s}', f'thigh{s}', f'foot{s}'}, x) for s, x in SIDES}

# ---------- meshes in the making ----------
class Mesh:
    def __init__(self): self.v, self.f, self.s = [], [], []   # points, faces, painted shade
    def vert(self, p, s=1.0): self.v.append(Vector(p)); self.s.append(s); return len(self.v) - 1
    def ring(self, pts, s=1.0): return [self.vert(p, s) for p in pts]
    def bridge(self, a, b, closed=True):
        n = len(a)
        for i in range(n if closed else n - 1): j = (i + 1) % n; self.f.append((a[i], a[j], b[j], b[i]))
    def cap(self, r, flip=False): self.f.append(tuple(reversed(r)) if flip else tuple(r))
    def join(self, o):
        k = len(self.v); self.v += o.v; self.s += o.s; self.f += [tuple(i + k for i in f) for f in o.f]; return self
    def moved(self, fn): self.v = [fn(p) for p in self.v]; return self
    def outward(self):
        """every shell wound to face out"""
        bm = self.bm(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); self.f = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return self
    def bm(self):
        bm = bmesh.new(); vs = [bm.verts.new(p) for p in self.v]; bm.verts.index_update()
        for f in self.f:
            if len(set(f)) > 2:
                try: bm.faces.new([vs[i] for i in f])
                except ValueError: pass
        return bm

def rounded(poly, r=0.012, n=3):
    """an outline with its corners rounded"""
    out = []; N = len(poly)
    for i in range(N):
        p = Vector(poly[i][:2]); a = Vector(poly[i - 1][:2]); b = Vector(poly[(i + 1) % N][:2])
        rr = poly[i][2] if len(poly[i]) > 2 else r
        da, db = a - p, b - p; k = min(rr, da.length * 0.45, db.length * 0.45)
        A, C = p + da.normalized() * k, p + db.normalized() * k
        for j in range(n + 1): t = j / n; out.append(A.lerp(p, t).lerp(p.lerp(C, t), t))
    return out
def resample(poly, ds):
    out = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]; L = (b - a).length
        if L < 1e-5: continue
        k = max(1, math.ceil(L / ds))
        out += [a.lerp(b, j / k) for j in range(k)]
    return out
def area(p): return sum(p[i].x * p[(i + 1) % len(p)].y - p[(i + 1) % len(p)].x * p[i].y for i in range(len(p))) / 2
def inset(poly, d):
    out = []; n = len(poly)
    for i in range(n):
        e1 = (poly[i] - poly[i - 1]).normalized(); e2 = (poly[(i + 1) % n] - poly[i]).normalized()
        n1, n2 = Vector((-e1.y, e1.x)), Vector((-e2.y, e2.x)); m = (n1 + n2); m = m.normalized() if m.length > 1e-6 else n1
        out.append(poly[i] + m * d / max(0.55, m.dot(n1)))
    return out
def edge_dist(poly, p):
    best = 9.0
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]; d = b - a; t = clamp((p - a).dot(d) / max(d.length_squared, 1e-12))
        best = min(best, (a + d * t - p).length)
    return best
def in_poly(poly, p):
    c = False
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        if (a.y > p.y) != (b.y > p.y) and p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x: c = not c
    return c
mirror = lambda poly: [(-p[0], *p[1:]) for p in poly]

def plate(outline, at, lift=0.006, thick=0.012, bevel=0.007, crown=0.004, ds=0.022, r=0.012, back=False, height=None, tone=1.0, edge=1.32, skirt=0.012):
    """a pressed plate: `outline` (its corners rounded by r, or by a corner's own third number) laid on at(u, v) -> point,
       normal. It stands lift + thick off the surface with a bevelled rim that catches the light, swells by `crown` to its
       middle, and height(u, v) can shape it more. back: closed behind (a plate that hangs free of the body)"""
    P = resample(rounded(outline, r), ds)
    if area(P) < 0: P.reverse()
    M = Mesh()
    def lay(q, h):
        p, n = at(q.x, q.y); return p + n * h
    extra = height or (lambda u, v: 0.0)
    top = lift + thick
    inner = inset(P, bevel); inner2 = inset(P, bevel * 1.9)
    reach = max((edge_dist(inner2, Vector(c)) for c in [sum(inner2, Vector((0, 0))) / len(inner2)]), default=0.03) or 0.03
    swell = lambda q: crown * smooth(0, 1, edge_dist(P, q) / max(reach, 0.012))
    rows = [M.ring([lay(q, lift - skirt) for q in P], tone * 0.62), M.ring([lay(q, lift + thick * 0.45) for q in P], tone * 0.86),
            M.ring([lay(q, top + extra(*q)) for q in inner], tone * edge), M.ring([lay(q, top + swell(q) + extra(*q)) for q in inner2], tone)]
    for a, b in zip(rows, rows[1:]): M.bridge(a, b)
    # the face: an even net of points inside the rim
    lo = Vector((min(p.x for p in inner2), min(p.y for p in inner2))); hi = Vector((max(p.x for p in inner2), max(p.y for p in inner2)))
    pts = [q.copy() for q in inner2]; n = len(pts); y, k = lo.y + ds * 0.5, 0
    while y < hi.y:
        x = lo.x + (0.25 if k % 2 else 0.75) * ds
        while x < hi.x:
            q = Vector((x, y))
            if in_poly(inner2, q) and edge_dist(inner2, q) > ds * 0.55: pts.append(q)
            x += ds
        y += ds * 0.87; k += 1
    V2, _, F2, OV, _, _ = geometry.delaunay_2d_cdt(pts, [(i, (i + 1) % n) for i in range(n)], [], 1, 1e-6)
    ids = []
    for q, ov in zip(V2, OV):
        ids.append(rows[3][ov[0]] if ov and ov[0] < n else M.vert(lay(q, top + swell(q) + extra(*q)), tone))
    for f in F2:
        c = sum((V2[i] for i in f), Vector((0, 0))) / len(f)
        if in_poly(inner2, c): M.f.append(tuple(ids[i] for i in f))
    if back:
        b0 = M.ring([lay(q, lift - skirt) for q in inner2], tone * 0.5); M.bridge(b0, rows[0])
        ids = [b0[ov[0]] if ov and ov[0] < n else M.vert(lay(q, lift - skirt + swell(q) * 0.8), tone * 0.5) for q, ov in zip(V2, OV)]
        for f in F2:
            c = sum((V2[i] for i in f), Vector((0, 0))) / len(f)
            if in_poly(inner2, c): M.f.append(tuple(reversed([ids[i] for i in f])))
    return M

def sheet(outline, at, off=0.001, ds=0.018, r=0.004, tone=1.0):
    """paint: an outline laid on a surface with no thickness, `off` proud of it"""
    P = resample(rounded(outline, r, 2), ds); M = Mesh(); n = len(P)
    if area(P) < 0: P.reverse()
    lo = Vector((min(p.x for p in P), min(p.y for p in P))); hi = Vector((max(p.x for p in P), max(p.y for p in P))); pts = list(P); y = lo.y + ds * 0.5
    while y < hi.y:
        x = lo.x + ds * 0.5
        while x < hi.x:
            q = Vector((x, y))
            if in_poly(P, q) and edge_dist(P, q) > ds * 0.45: pts.append(q)
            x += ds
        y += ds
    V2, _, F2, _, _, _ = geometry.delaunay_2d_cdt(pts, [(i, (i + 1) % n) for i in range(n)], [], 1, 1e-6)
    for q in V2: p, nn = at(q.x, q.y); M.vert(p + nn * off, tone)
    M.f = [tuple(f) for f in F2 if in_poly(P, sum((V2[i] for i in f), Vector((0, 0))) / len(f))]
    return M

def loft(rings, tones=None, cap0=True, cap1=True):
    M = Mesh(); R = [M.ring(r, tones[i] if tones else 1.0) for i, r in enumerate(rings)]
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    if cap0: M.cap(R[0], True)
    if cap1: M.cap(R[-1])
    return M.outward()
def oval(cx, cz, w, d, n=24, e=2.4, dback=None):
    """a rounded-square section in the ground plane: half-width w, half-depth d (dback behind), squareness e"""
    out = []
    for i in range(n):
        a = i / n * math.tau; c, s = math.cos(a), math.sin(a); dd = d if c >= 0 or dback is None else dback
        out.append((cx + math.copysign(abs(s) ** (2 / e), s) * w, cz + math.copysign(abs(c) ** (2 / e), c) * dd))
    return out
def box(c, size, r=0.006, tone=1.0, turn=0.0, taper=1.0, seg=2):
    """a bevelled block; turn: about the upright"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        k = taper if v.co.y < 0 else 1.0
        v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1], v.co.z * size[2]))
    bmesh.ops.bevel(bm, geom=bm.edges[:] , offset=r, segments=seg, profile=0.6, affect='EDGES')
    M = Mesh(); ca, sa = math.cos(turn), math.sin(turn); hy = size[1] / 2
    for v in bm.verts:
        p = v.co; M.vert((c[0] + p.x * ca + p.z * sa, c[1] + p.y, c[2] - p.x * sa + p.z * ca), tone * (1.18 if p.y > hy - r * 0.6 else 1.0))
    bm.verts.index_update(); M.f = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return M
def tube(path, r, n=8, tone=1.0, rx=None):
    """a round (or flat: rx across) bar along a path of points"""
    M = Mesh(); R = []
    for i, p in enumerate(path):
        p = Vector(p); d = (Vector(path[min(i + 1, len(path) - 1)]) - Vector(path[max(i - 1, 0)])).normalized()
        a = d.orthogonal() if abs(d.y) > 0.95 else d.cross(Vector((0, 1, 0))); a.normalize(); b = d.cross(a)
        rr = r[i] if isinstance(r, (list, tuple)) else r
        R.append(M.ring([p + a * math.cos(k / n * math.tau) * (rx or rr) + b * math.sin(k / n * math.tau) * rr for k in range(n)], tone))
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    M.cap(R[0], True); M.cap(R[-1]); return M.outward()
def place(M, limb, t, ang, lift, r=None):
    """a block modelled at the origin (x round the limb, y up it, z out of it) set on a limb"""
    o = limb.point(t, ang, (r if r is not None else limb.radius(t, ang)) + lift); z = limb.dir(ang); y = -limb.ax; x = y.cross(z)
    return M.moved(lambda p: o + x * p.x + y * p.y + z * p.z)

# ---------- finished pieces ----------
PIECES = []
def weights_at(p):
    hit, _, i, _ = BODY_BVH.find_nearest(p); f = BF[i]
    w = geometry.barycentric_transform(hit, *[BP[j] for j in f], Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
    acc = {}
    for j, x in zip(f, w):
        for n, y in BW[j].items(): acc[n] = acc.get(n, 0) + max(0, x) * y
    return top4(acc)
def top4(acc):
    t = sorted(acc.items(), key=lambda kv: -kv[1])[:4]; s = sum(x for _, x in t) or 1; return {n: x / s for n, x in t}

def piece(name, M, weight='body', ink=1.0, shade=None, occlude=True, ao=1.0, bias=None, normals=None, keep=1.0):
    """file a finished piece as hero__material__piece__slot-variant+variant. weight: 'body' (bends as the body under it),
       'plate' (one set of weights for the whole piece: it never bends), a {joint: weight}, or fn(p) -> one of those.
       ink: the width of its outline against the game's; shade(p) paints more on; occlude: it shadows what is round it.
       ink and bias (a shadow bias, 0 none, below it falls into shadow sooner) may be fn(p); normals: its own, one a point,
       for shading calmer than the surface (a face), which the game then keeps;
       keep: the share of its triangles kept on the way out (the flattest go first)"""
    if weight == 'plate':
        acc = {}
        for p in M.v:
            for n, x in weights_at(p).items(): acc[n] = acc.get(n, 0) + x
        # (a plate on the trunk rides the trunk alone: the arms' share would lift it off when he raises them)
        core = {n: x for n, x in acc.items() if n in ('hips', 'torso', 'chest')}
        w = top4(core if sum(core.values()) > 0.5 * sum(acc.values()) else acc); W = [w] * len(M.v)
    elif isinstance(weight, dict): W = [weight] * len(M.v)
    elif callable(weight): W = [top4(weight(p)) for p in M.v]
    else: W = [weights_at(p) for p in M.v]
    if shade: M.s = [s * shade(p) for s, p in zip(M.s, M.v)]
    PIECES.append(dict(name=name, M=M, W=W, ink=ink, occlude=occlude, ao=ao, bias=bias, normals=normals, keep=keep))
    return M

def bake_shadow(reach=0.10, rays=26, floor=0.5, only=None):
    """the contact shadow: how much of the sky each point sees within `reach`, painted into its shade (only: of these
       pieces alone; the rest still stand in the light)"""
    V, F = [], []
    for q in PIECES:
        if not q['occlude']: continue
        k = len(V); V += q['M'].v; F += [tuple(i + k for i in f) for f in q['M'].f]
    bvh = BVHTree.FromPolygons(V, F); dirs = []
    for i in range(rays):
        y = 1 - 2 * (i + 0.5) / rays; r = math.sqrt(1 - y * y); a = i * 2.399963; dirs.append(Vector((math.cos(a) * r, y, math.sin(a) * r)))
    for q in only or PIECES:
        M = q['M']; N = [Vector() for _ in M.v]
        for f in M.f:
            a, b, c = (M.v[f[0]], M.v[f[1]], M.v[f[2]]); n = (b - a).cross(c - a)
            for i in f: N[i] += n
        for i, p in enumerate(M.v):
            n = N[i].normalized() if N[i].length > 1e-12 else Vector((0, 1, 0)); o = p + n * 0.004; hit = tot = 0.0
            for d in dirs:
                c = n.dot(d)
                if c < 0.12: continue
                w = c * (1.25 if d.y > 0 else 0.75); tot += w; _, _, k, dist = bvh.ray_cast(o, d, reach)
                if k is not None: hit += w * (1 - 0.55 * dist / reach)
            see = 1 - hit / max(tot, 1e-6)
            M.s[i] *= lerp(1.0, lerp(floor, 1.0, smooth(0.0, 0.85, see)), q['ao'])

def pack(path):
    """the exported file made small: weights and paint as bytes instead of floats, nothing else touched"""
    import json, struct, numpy as np
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + n]); data = raw[28 + n:]; out = bytearray(); views = []
    byte = {}; place = {}
    for m in J['meshes']:
        for p in m['primitives']:
            for k, i in p['attributes'].items():
                if k in ('WEIGHTS_0', 'COLOR_0'): byte[i] = k
                if k in ('POSITION', '_NRM'): place[i] = 8192 if k == 'POSITION' else 256
    kinds = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    for i, a in enumerate(J['accessors']):
        v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); t = kinds[a['componentType']]; w = width[a['type']]
        x = np.frombuffer(data, t, a['count'] * w, o).reshape(-1, w)
        if i in byte and t is not np.uint8:
            f = x.astype(np.float64) / (1 if t is np.float32 else np.iinfo(t).max); q = np.round(np.clip(f, 0, 1) * 255)
            if byte[i] == 'WEIGHTS_0': r = np.arange(len(q)); q[r, q.argmax(1)] += 255 - q.sum(1)      # (they still sum to one)
            else: q[np.abs(f - 0.5) < 0.004] = 128
            x = q.astype(np.uint8); a['componentType'] = 5121; a['normalized'] = True
        if i in place: x = (np.round(x.astype(np.float64) * place[i]) / place[i]).astype(np.float32)      # (an eighth of a millimetre: finer digits only make the file harder to compress)
        b = x.tobytes(); view = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b)}
        if 'target' in v: view['target'] = v['target']
        views.append(view); out += b + bytes(-len(b) % 4); a['bufferView'] = i; a.pop('byteOffset', None)
    J['bufferViews'] = views; J['buffers'] = [{'byteLength': len(out)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))

def export(path):
    objs = []; count = 0
    for q in PIECES:
        M = q['M']; me = bpy.data.meshes.new(q['name']); bm = M.bm()
        lay = bm.verts.layers.float_color.new('shade')
        nl = bm.verts.layers.float_vector.new('_NRM') if q.get('normals') else None
        ink = q['ink'] if callable(q['ink']) else (lambda p, i=q['ink']: i); bias = q.get('bias') or (lambda p: 0.0)
        for k, (v, s) in enumerate(zip(bm.verts, M.s)):
            if nl: v[nl] = q['normals'][k]      # (in the rig's frame, as the game wants it: model/body.js)
            c = clamp(s / 2); v[lay] = (c, clamp(ink(v.co) / 2), clamp(0.5 + bias(v.co)), 1); v.co = B(v.co)   # (red: the shade, 0.5 unchanged; green: ink width, 0.5 the usual; blue: shadow bias, 0.5 none)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(q['name'], me); scene.collection.objects.link(ob)
        G = {}
        for i, w in enumerate(q['W']):
            for n, x in w.items():
                if n not in G: G[n] = ob.vertex_groups.new(name=n)
                G[n].add([i], x, 'REPLACE')
        if q.get('keep', 1) < 1:
            bpy.context.view_layer.objects.active = ob; d = ob.modifiers.new('fewer', 'DECIMATE'); d.ratio = q['keep']; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='fewer')
        count += len(me.polygons)
        ob.parent = rig; m = ob.modifiers.new('rig', 'ARMATURE'); m.object = rig; objs.append(ob)
    for o in scene.objects: o.select_set(o in objs or o is rig)
    body.select_set(False)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False,
                              export_vertex_color='ACTIVE', export_materials='NONE', export_skins=True, export_animations=False, export_yup=True, export_attributes=True)
    pack(path)
    print('KIT', len(objs), 'pieces,', sum(len(o.data.vertices) for o in objs), 'verts,', count, 'triangles ->', path, os.path.getsize(path) // 1024, 'KB')
