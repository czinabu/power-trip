# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE BEASTS: the wild animals that wander into a fight (src/data/beasts.js), as src/beasts/beasts.glb.
#   python3 tools/blender/beasts.py [hound|horn|longarm]      (needs the bpy module; about half a minute)
# Each is sculpted out of soft blobs along its own bones (blob: a tapered limb, lump: an egg), melted together into one
# skin, and dressed with hard parts of its own (horns, scutes, claws, teeth). A blob names the bone it rides, and the
# skin bends by whichever blobs are nearest. Filed as set__colour key__piece__base, like npc.glb, each set on a rig of
# its own: the game reads the bones' places from the file (src/beasts/model.js), so they are written down only here.
# Metres, y up, facing +z. A person stands 2.1 tall.
import bpy, bmesh, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from packglb import pack
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/beasts/beasts.glb')
V = lambda *p: np.array(p, float)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hashed(i): i = i.astype(np.int64); n = (i[..., 0] * 374761393 + i[..., 1] * 668265263 + i[..., 2] * 2147483647) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.0
def noise(p):
    i = np.floor(p); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): r = r + hashed(i + V(dx, dy, dz)) * abs(1 - dx - f[..., 0]) * abs(1 - dy - f[..., 1]) * abs(1 - dz - f[..., 2])
    return r * 2 - 1

# ---------- the soft body ----------
class Flesh:
    """blobs melted together; k: how softly they run into each other"""
    def __init__(self, k): self.k = k; self.b = []
    def blob(self, bone, a, b, ra, rb, flat=1.0, k=None, cut=False):
        """a tapered limb from a to b; flat: narrower across (x) than it is deep; cut: carved out instead"""
        self.b.append(('c', bone, V(*a), V(*b), ra, rb, flat, k or self.k, cut)); return self
    def lump(self, bone, c, r, k=None, cut=False, tilt=0.0):
        self.b.append(('e', bone, V(*c), V(*r), tilt, 0, 1, k or self.k, cut)); return self
    def pair(self, kind, bone, *a, **kw):
        """the same on both sides: bone's '#' is L (+x) and R (-x)"""
        for s, x in (('L', 1), ('R', -1)):
            m = [(p[0] * x, p[1], p[2]) if isinstance(p, tuple) and i < (2 if kind == 'blob' else 1) else p for i, p in enumerate(a)]
            getattr(self, kind)(bone.replace('#', s), *m, **kw)
        return self
    def dist(self, b, p):
        if b[0] == 'c':
            _, _, A, B, ra, rb, flat, _, _ = b
            q = p - A; ab = B - A; mx = A[0]
            if flat != 1.0: t0 = np.clip((q @ ab) / (ab @ ab), 0, 1); q = q.copy(); q[..., 0] = q[..., 0] / flat + (ab[0] * t0) * (1 - 1 / flat)
            t = np.clip((q @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(q - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
            return d * (min(flat, 1.0) if flat != 1.0 else 1.0)
        _, _, C, R, tilt, *_ = b
        q = p - C
        if tilt: c, s = math.cos(tilt), math.sin(tilt); q = np.stack([q[..., 0], q[..., 1] * c + q[..., 2] * s, q[..., 2] * c - q[..., 1] * s], -1)
        k0 = np.linalg.norm(q / R, axis=-1); k1 = np.linalg.norm(q / (R * R), axis=-1) + 1e-9
        return np.where(k0 < 1e-6, -R.min(), k0 * (k0 - 1) / k1)
    def field(self, p):
        d = None
        for b in self.b:
            e = self.dist(b, p); k = b[7]
            if d is None: d = e; continue
            if b[8]: h = np.clip(0.5 - 0.5 * (d + e) / k, 0, 1); d = d * (1 - h) - e * h + k * h * (1 - h)
            else: h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1); d = d * (1 - h) + e * h - k * h * (1 - h)
        return d
    def weights(self, P, soft):
        solid = [b for b in self.b if not b[8]]; D = np.stack([self.dist(b, P) for b in solid], 1); W = np.exp(-(D - D.min(1, keepdims=True)) / soft)
        out = []
        for row in W:
            acc = {}
            for b, w in zip(solid, row): acc[b[1]] = max(acc.get(b[1], 0), w)
            t = sorted(acc.items(), key=lambda kv: -kv[1])[:4]; s = sum(x for _, x in t); out.append({n: x / s for n, x in t if x / s > .01})
        return out
    def skin(self, step, rough=None):
        """the surface as points and faces (surface nets: one point a cell, so the triangles come out even)"""
        lo = np.min([np.minimum(b[2], b[3]) - max(b[4], b[5]) if b[0] == 'c' else b[2] - b[3].max() for b in self.b if not b[8]], 0) - step * 3
        hi = np.max([np.maximum(b[2], b[3]) + max(b[4], b[5]) if b[0] == 'c' else b[2] + b[3].max() for b in self.b if not b[8]], 0) + step * 3
        n = np.ceil((hi - lo) / step).astype(int) + 1
        g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1)
        F = self.field(g) + (rough(g) if rough else 0); S = F < 0
        acc = np.zeros((*(n - 1), 3)); cnt = np.zeros(n - 1)
        corner = [(x, y, z) for x in (0, 1) for y in (0, 1) for z in (0, 1)]
        sl = lambda c: tuple(slice(c[i], n[i] - 1 + c[i]) for i in range(3))
        for a in corner:
            for ax in range(3):
                if a[ax]: continue
                b = tuple(1 if i == ax else a[i] for i in range(3)); fa, fb = F[sl(a)], F[sl(b)]; x = (fa < 0) != (fb < 0)
                t = np.where(x, fa / np.where(x, fa - fb, 1), 0)
                for i in range(3): acc[..., i] += np.where(x, a[i] + (t if i == ax else 0), 0)
                cnt += x
        cells = np.argwhere(cnt > 0); idx = -np.ones(n - 1, int); idx[tuple(cells.T)] = np.arange(len(cells))
        P = lo + (cells + acc[tuple(cells.T)] / cnt[tuple(cells.T)][:, None]) * step; faces = []
        for ax in range(3):
            u, v = (ax + 1) % 3, (ax + 2) % 3; s0 = [slice(1, m - 1) for m in n]; s0[ax] = slice(0, n[ax] - 1); s1 = list(s0); s1[ax] = slice(1, n[ax])
            A, B = S[tuple(s0)], S[tuple(s1)]
            for e, out in ((np.argwhere(A & ~B), True), (np.argwhere(~A & B), False)):
                off = np.array([0 if i == ax else 1 for i in range(3)]); e = e + off; du = np.eye(3, dtype=int)[u]; dv = np.eye(3, dtype=int)[v]
                q = [idx[tuple((e - a * du - b * dv).T)] for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]; q = np.stack(q if out else q[::-1], 1); faces += [tuple(r) for r in q]
        return P, faces

# ---------- hard parts ----------
def horn(path, r0, n=8, tip=0.0, rings=None, flat=1.0, ridges=0, full=.8):
    """a horn, tooth or claw along a bent path: thick at the root, to a point; full: under .8 it stays thick for longer (a hank of hair)"""
    P = np.array(path, float); m = rings or max(5, len(P) * 3); t = np.linspace(0, len(P) - 1, m); C = []
    for x in t:
        i = min(int(x), len(P) - 2); f = x - i; p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        C.append(0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3))
    pts, faces, up = [], [], V(0, 1, 0)
    for i, c in enumerate(C):
        d = C[min(i + 1, m - 1)] - C[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, up if abs(d @ up) < .95 else V(1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(d, a); u = i / (m - 1)
        r = r0 * ((1 - u) ** full * (1 - tip) + tip) * (1 + (.09 if i % 2 else -.03) * (ridges > 0) * (u < .8)); r = max(r, r0 * .03)
        pts += [c + (a * math.cos(j / n * math.tau) * flat + b * math.sin(j / n * math.tau)) * r for j in range(n)]
    for i in range(m - 1): faces += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    faces += [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]; return np.array(pts), faces
def egg(c, r, n=10, m=6, tilt=0.0):
    pts, faces = [], []
    for i in range(m + 1):
        a = math.pi * i / m
        for j in range(n): b = j / n * math.tau; y, z = r[1] * math.cos(a), r[2] * math.sin(a) * math.sin(b); pts.append((c[0] + r[0] * math.sin(a) * math.cos(b), c[1] + y * math.cos(tilt) - z * math.sin(tilt), c[2] + z * math.cos(tilt) + y * math.sin(tilt)))
    for i in range(m): faces += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    return np.array(pts), faces
def scute(c, size, lean=0.0, turn=0.0, n=6):
    """a horny plate standing out of the hide: a low roof on a six-sided foot"""
    w, h, l = size; ring = [(math.cos(i / n * math.tau) * w, math.sin(i / n * math.tau) * l) for i in range(n)]
    pts = [(x, -h * .5, z) for x, z in ring] + [(x * .82, h * .25, z * .86) for x, z in ring] + [(0, h, -l * .55), (0, h * .8, l * .25)]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    f += [(n + i, n + (i + 1) % n, 2 * n + (0 if math.sin((i + .5) / n * math.tau) < .0 else 1)) for i in range(n)] + [(n, 2 * n + 1, 2 * n), (n + n // 2, 2 * n, 2 * n + 1)]
    out = []
    for x, y, z in pts:
        y, z = y * math.cos(lean) - z * math.sin(lean), z * math.cos(lean) + y * math.sin(lean); x, y = x * math.cos(turn) - y * math.sin(turn), y * math.cos(turn) + x * math.sin(turn); out.append((c[0] + x, c[1] + y, c[2] + z))
    return np.array(out), f
mirror = lambda M: (M[0] * V(-1, 1, 1), [f[::-1] for f in M[1]])

# ---------- a beast put together ----------
class Beast:
    def __init__(self, name): self.name = name; self.bones = {}; self.parts = []
    def bone(self, name, at, parent=None): self.bones[name] = (V(*at), parent); return self
    def pair(self, name, at, parent):
        for s, x in (('L', 1), ('R', -1)): self.bone(name.replace('#', s), (at[0] * x, at[1], at[2]), parent.replace('#', s))
        return self
    def leg(self, name, *at):
        """a leg's three joints and its toe, on whichever trunk bone at[0] names"""
        up = at[0]
        for part, p in zip(('up', 'mid', 'low', 'toe'), at[1:]): self.pair(f'{name}#{part}', p, up); up = f'{name}#{part}'
        return self
    def soft(self, key, name, flesh, step, keep, soft, rough=None, shade=None):
        P, F = flesh.skin(step, rough); self.parts.append([key, name, P, F, flesh.weights(P, soft), keep, shade]); return self
    def hard(self, key, name, M, bone, shade=None, both=False):
        W = bone if isinstance(bone, dict) else None
        self.parts.append([key, name + ('L' if both else ''), *M, [W or {bone.replace('#', 'L'): 1}] * len(M[0]), 1, shade])
        if both: M = mirror(M); self.parts.append([key, name + 'R', *M, [W or {bone.replace('#', 'R'): 1}] * len(M[0]), 1, shade])
        return self
    def on(self, x, z, y=9, d=(0, -1, 0)):
        """where the hide is, straight down (or along d) from there"""
        if not hasattr(self, 'bvh'): self.bvh = BVHTree.FromPolygons([Vector(p) for q in self.parts for p in q[2]], [tuple(int(i) + sum(len(r[2]) for r in self.parts[:k]) for i in f) for k, q in enumerate(self.parts) for f in q[3]])
        h = self.bvh.ray_cast(Vector((x, y, z)), Vector(d)); return h[0], h[1]

def build():
    scene = bpy.context.scene; bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); objs = []; B = lambda p: Vector((p[0], -p[2], p[1]))
    for b in BEASTS:
        if len(sys.argv) > 1 and b.name not in sys.argv[1:] : continue
        arm = bpy.data.armatures.new(b.name); rig = bpy.data.objects.new(b.name + '_rig', arm); scene.collection.objects.link(rig)
        bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
        for n, (at, up) in b.bones.items():
            e = arm.edit_bones.new(f'{b.name}_{n}'); e.head = B(at); e.tail = B(at) + Vector((0, 0, .1))
            if up: e.parent = arm.edit_bones[f'{b.name}_{up}']
        bpy.ops.object.mode_set(mode='OBJECT'); tris = 0
        whole = BVHTree.FromPolygons([Vector(p) for q in b.parts for p in q[2]], [tuple(int(i) + sum(len(r[2]) for r in b.parts[:k]) for i in f) for k, q in enumerate(b.parts) for f in q[3]])
        size = max(at[1] for at, _ in b.bones.values())
        for key, name, P, F, W, keep, shade in b.parts:
            me = bpy.data.meshes.new(f'{b.name}__{key}__{name}__base'); me.from_pydata([B(p) for p in P], [], [tuple(int(i) for i in f) for f in F]); me.update()
            ob = bpy.data.objects.new(me.name, me); scene.collection.objects.link(ob); rig_mod = None
            for i, w in enumerate(W):
                for n, x in w.items(): (ob.vertex_groups.get(f'{b.name}_{n}') or ob.vertex_groups.new(name=f'{b.name}_{n}')).add([i], x, 'REPLACE')
            bpy.context.view_layer.objects.active = ob
            if keep < 1: d = ob.modifiers.new('fewer', 'DECIMATE'); d.ratio = keep; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='fewer')
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lay = bm.verts.layers.float_color.new('shade'); bm.normal_update()
            dirs = [Vector((math.cos(i * 2.4) * math.sqrt(1 - y * y), y, math.sin(i * 2.4) * math.sqrt(1 - y * y))) for i in range(24) for y in [1 - 2 * (i + .5) / 24]]
            for v in bm.verts:
                p = Vector((v.co.x, v.co.z, -v.co.y)); n = Vector((v.normal.x, v.normal.z, -v.normal.y)); hit = tot = 0
                for d in dirs:      # (how much sky it sees: folds and the inside of a thigh fall dark)
                    c = n.dot(d)
                    if c < .12: continue
                    c *= 1.25 if d.y > 0 else .75; tot += c; h = whole.ray_cast(p + n * size * .006, d, size * .22)
                    if h[0] is not None: hit += c * (1 - .55 * h[3] / (size * .22))
                s = .55 + .45 * float(smooth(0, .85, 1 - hit / max(tot, 1e-6)))
                if shade: s *= float(shade(np.array(p), np.array(n)))
                v[lay] = (min(max(s / 2, 0), 1), .5, .5, 1)
            bm.to_mesh(me); bm.free(); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0; tris += len(me.polygons)
            ob.parent = rig; m = ob.modifiers.new('rig', 'ARMATURE'); m.object = rig; objs.append(ob)
        objs.append(rig); print(b.name, tris, 'triangles', {k: sum(1 for q in b.parts if q[0] == k) for k in {q[0] for q in b.parts}})
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False, export_vertex_color='ACTIVE',
                              export_materials='NONE', export_skins=True, export_animations=False, export_yup=True, export_def_bones=False)
    pack(OUT); print(OUT, os.path.getsize(OUT) // 1024, 'KB')

BEASTS = []
def beast(name): b = Beast(name); BEASTS.append(b); return b
stripes = lambda p, f, w: float(smooth(-.15, .25, math.sin(p[2] * f + 1.4 * float(noise(p * 3))) + w))

# ---------- THE RIDGEBACK: a pack hunter, all chest, neck and jaw, with a row of spines ----------
def hound():
    b = beast('hound')
    b.bone('hips', (0, 1.12, -.62)).bone('chest', (0, 1.16, .05), 'hips').bone('neck', (0, 1.30, .56), 'chest').bone('head', (0, 1.52, .98), 'neck').bone('jaw', (0, 1.44, 1.06), 'head')
    b.bone('tail1', (0, 1.18, -.88), 'hips').bone('tail2', (0, 1.06, -1.28), 'tail1').bone('tail3', (0, .98, -1.66), 'tail2')
    b.pair('eye#', (.118, 1.60, 1.20), 'head').pair('ear#', (.13, 1.68, 1.00), 'head')
    b.leg('f', 'chest', (.24, 1.06, .42), (.27, .66, .26), (.27, .24, .40), (.27, .07, .46)).leg('h', 'hips', (.20, 1.06, -.66), (.26, .68, -.44), (.25, .36, -.86), (.25, .07, -.74))
    F = Flesh(.10)
    F.lump('chest', (0, 1.12, .30), (.30, .37, .42)).lump('chest', (0, 1.20, -.02), (.25, .27, .36)).blob('hips', (0, 1.17, -.20), (0, 1.16, -.60), .215, .20, .9).lump('hips', (0, 1.14, -.66), (.22, .23, .27))
    F.lump('chest', (0, 1.40, .30), (.13, .16, .30)).lump('chest', (0, .93, .46), (.15, .17, .22))                                        # withers, keel
    F.blob('neck', (0, 1.28, .52), (0, 1.52, .96), .21, .135, .85).blob('neck', (0, 1.14, .62), (0, 1.40, 1.00), .10, .08)                       # neck, throat
    F.lump('head', (0, 1.56, 1.06), (.155, .125, .19), k=.06).blob('head', (0, 1.545, 1.14), (0, 1.50, 1.50), .105, .070, 1.05, k=.05).lump('head', (0, 1.535, 1.52), (.068, .052, .06), k=.03)
    F.pair('lump', 'head', (.095, 1.625, 1.17), (.050, .035, .11), k=.03, tilt=.12).pair('lump', 'head', (.115, 1.50, 1.05), (.065, .085, .10), k=.05)               # brow, cheek
    F.pair('lump', 'head', (.135, 1.592, 1.215), (.028, .024, .05), k=.02, cut=True)                                                           # eye sockets
    F.pair('blob', 'ear#', (.10, 1.64, 1.00), (.165, 1.70, .90), .055, .040, k=.03)
    F.blob('tail1', (0, 1.17, -.84), (0, 1.05, -1.28), .125, .085).blob('tail2', (0, 1.05, -1.28), (0, .97, -1.66), .085, .055).blob('tail3', (0, .97, -1.66), (0, .98, -2.02), .055, .018)
    F.pair('lump', 'f#up', (.235, 1.06, .36), (.11, .25, .20)).pair('blob', 'f#up', (.25, .96, .36), (.265, .68, .28), .125, .080).pair('blob', 'f#mid', (.27, .68, .27), (.27, .27, .39), .080, .048, k=.05)
    F.pair('blob', 'f#low', (.27, .26, .39), (.27, .10, .45), .050, .052, k=.04).pair('lump', 'f#toe', (.27, .058, .52), (.088, .055, .125), k=.03)
    F.pair('lump', 'h#up', (.185, .98, -.60), (.125, .28, .25)).pair('blob', 'h#up', (.21, .92, -.56), (.25, .68, -.46), .135, .088).pair('blob', 'h#mid', (.26, .69, -.45), (.25, .38, -.83), .088, .046, k=.05)
    F.pair('blob', 'h#low', (.25, .39, -.85), (.25, .10, -.76), .048, .048, k=.04).pair('lump', 'h#toe', (.25, .058, -.69), (.082, .055, .12), k=.03)
    F.lump('head', (0, 1.385, 1.36), (.09, .055, .30), k=.02, cut=True)
    hide = lambda p, n: (1.16 - .56 * float(smooth(1.12, 1.40, p[1] + .06 * float(noise(p * 6)))) * float(smooth(1.0, .75, p[2])) - .42 * stripes(p, 15, -.55) * float(smooth(.75, 1.0, p[1])) * (p[2] < .55)) * (1 - .50 * float(smooth(.52, .20, p[1]))) * (1 + .22 * float(smooth(-.2, -.8, n[1])))
    face = lambda p: 1 - .62 * float(smooth(.105, .045, math.dist((abs(p[0]) * .8 + .02, p[1], p[2]), (.114, 1.60, 1.20)))) - .25 * float(smooth(1.60, 1.68, p[1]) * (p[2] > .95))      # (dark round the eyes and over the skull)
    b.soft('armor', 'hide', F, .026, .26, .035, rough=lambda p: .006 * noise(p * 9), shade=lambda p, n: hide(p, n) * face(p))
    b.hard('horn', 'crest', horn([(.150, 1.66, .97), (.225, 1.72, .84), (.245, 1.86, .66), (.215, 1.98, .56)], .046, 7, rings=6, flat=.7), 'ear#', both=True).hard('horn', 'barb', horn([(.135, 1.50, .98), (.215, 1.47, .88), (.25, 1.50, .74)], .032, 6, rings=4), 'head', both=True)
    J = Flesh(.03).blob('jaw', (0, 1.41, 1.08), (0, 1.385, 1.46), .080, .048, 1.15).pair('lump', 'jaw', (.085, 1.425, 1.08), (.045, .06, .085)).lump('jaw', (0, 1.478, 1.32), (.085, .045, .24), k=.012, cut=True)
    b.soft('armor', 'jaw', J, .02, .4, .03, shade=lambda p, n: 1.0)
    b.hard('gum', 'maw', egg((0, 1.445, 1.20), (.062, .026, .17)), 'jaw').hard('gum', 'tongue', egg((0, 1.437, 1.36), (.036, .014, .13), tilt=.05), 'jaw').hard('gum', 'roof', egg((0, 1.478, 1.26), (.075, .028, .22)), 'head')
    b.hard('black', 'nose', egg((0, 1.556, 1.565), (.038, .026, .022)), 'head')
    for i, (z, h) in enumerate(((1.50, .075), (1.43, .040), (1.37, .045), (1.31, .036), (1.25, .036))): b.hard('tooth', f'fang{i}', horn([(.050 + i * .008, 1.475, z), (.052 + i * .008, 1.475 - h * .6, z + .006), (.050 + i * .008, 1.475 - h, z - .004)], .0135 if i else .017, 5, rings=4), 'head', both=True)
    for i, (z, h) in enumerate(((1.455, .070), (1.39, .034), (1.33, .034), (1.27, .030))): b.hard('tooth', f'tooth{i}', horn([(.043 + i * .009, 1.425, z), (.046 + i * .009, 1.425 + h * .6, z + .004), (.045 + i * .009, 1.425 + h, z)], .012 if i else .015, 5, rings=4), 'jaw', both=True)
    for i in range(11):      # the ridge: spines that lean back, tallest over the shoulders
        z = .92 - i * .165; bone = 'neck' if z > .56 else 'chest' if z > -.30 else 'hips' if z > -.86 else 'tail1'; h = .10 + .15 * math.exp(-((z - .25) / .5) ** 2); at, _ = b.on(0, z); y = at.y - .03
        b.hard('horn', f'spine{i}', horn([(0, y, z), (0, y + h * .62, z - h * .28), (0, y + h, z - h * .85)], .042, 6, rings=5, flat=.55), bone, shade=lambda p, n, y=y, h=h: .62 + .5 * float(smooth(y, y + h, p[1])))
    for leg, z, x in (('f#toe', .60, .27), ('h#toe', -.61, .25)):
        for i, dx in enumerate((-.05, 0, .05)): b.hard('horn', f'claw{leg[0]}{i}', horn([(x + dx, .066, z - .02), (x + dx * 1.15, .062, z + .055 - abs(dx) * .3), (x + dx * 1.2, .012, z + .10 - abs(dx) * .3)], .021, 5, rings=4), leg, both=True)
hound()

# ---------- THE GREATHORN: a grazer the size of a wagon, all shoulder, its head hung low behind two horns ----------
def greathorn():
    b = beast('horn')
    b.bone('hips', (0, 1.98, -1.25)).bone('chest', (0, 2.05, .10), 'hips').bone('neck', (0, 1.98, 1.10), 'chest').bone('head', (0, 1.72, 1.72), 'neck').bone('jaw', (0, 1.44, 1.90), 'head')
    b.bone('tail1', (0, 2.12, -1.86), 'hips').bone('tail2', (0, 1.72, -2.12), 'tail1').bone('tail3', (0, 1.30, -2.20), 'tail2')
    b.pair('eye#', (.315, 1.70, 2.10), 'head').pair('ear#', (.36, 1.86, 1.72), 'head')
    b.leg('f', 'chest', (.52, 1.72, .72), (.58, 1.02, .58), (.58, .42, .70), (.58, .14, .78)).leg('h', 'hips', (.46, 1.74, -1.30), (.52, 1.10, -1.02), (.52, .58, -1.42), (.52, .14, -1.34))
    F = Flesh(.24)
    F.lump('chest', (0, 1.90, .42), (.74, .86, .86)).lump('chest', (0, 2.42, .38), (.36, .56, .66)).lump('chest', (0, 1.72, -.30), (.70, .74, .90)).lump('hips', (0, 1.84, -1.18), (.60, .62, .74))
    F.blob('neck', (0, 2.06, 1.00), (0, 1.78, 1.66), .56, .36, .85).lump('neck', (0, 1.52, 1.16), (.24, .36, .40))
    F.lump('head', (0, 1.74, 1.86), (.34, .32, .40), k=.14).blob('head', (0, 1.66, 2.02), (0, 1.48, 2.52), .27, .185, 1.05, k=.12).lump('head', (0, 1.44, 2.60), (.19, .15, .15), k=.07).pair('lump', 'head', (.27, 1.80, 2.05), (.10, .08, .20), k=.06, tilt=.3)
    F.pair('lump', 'head', (.33, 1.695, 2.115), (.045, .055, .08), k=.03, cut=True).pair('lump', 'head', (.10, 1.47, 2.73), (.035, .035, .03), k=.02, cut=True).lump('head', (0, 1.30, 2.36), (.17, .06, .34), k=.03, cut=True)
    F.pair('blob', 'ear#', (.32, 1.86, 1.72), (.60, 1.80, 1.60), .07, .02, .6, k=.05)
    F.blob('tail1', (0, 2.12, -1.80), (0, 1.72, -2.10), .13, .075, k=.12).blob('tail2', (0, 1.72, -2.10), (0, 1.30, -2.18), .075, .05).lump('tail3', (0, 1.12, -2.18), (.09, .24, .09), k=.06)
    F.pair('lump', 'f#up', (.50, 1.62, .66), (.27, .52, .40)).pair('blob', 'f#up', (.55, 1.46, .64), (.58, 1.04, .58), .27, .19).pair('blob', 'f#mid', (.58, 1.02, .58), (.58, .44, .69), .19, .135, k=.1).pair('blob', 'f#low', (.58, .44, .69), (.58, .18, .75), .135, .18, k=.08)
    F.pair('lump', 'f#toe', (.58, .12, .80), (.20, .13, .22), k=.05)
    F.pair('lump', 'h#up', (.42, 1.62, -1.20), (.28, .56, .52)).pair('blob', 'h#up', (.48, 1.42, -1.12), (.52, 1.12, -1.04), .27, .20).pair('blob', 'h#mid', (.52, 1.10, -1.04), (.52, .60, -1.40), .20, .125, k=.1).pair('blob', 'h#low', (.52, .60, -1.41), (.52, .18, -1.35), .125, .155, k=.08)
    F.pair('lump', 'h#toe', (.52, .12, -1.30), (.18, .13, .20), k=.05)
    folds = lambda p: .012 * noise(p * 3.5) + .010 * np.sin(p[..., 2] * 17 + p[..., 1] * 5) * smooth(2.2, 1.6, p[..., 1]) * smooth(.9, 1.2, p[..., 1])
    hide = lambda p, n: (1.14 - .52 * float(smooth(1.9, 2.6, p[1] + .12 * float(noise(p * 3)))) + .10 * float(noise(p * 5))) * (1 - .45 * float(smooth(.95, .3, p[1]))) * (1 - .55 * float(smooth(.24, .12, math.dist((abs(p[0]), p[1], p[2]), (.32, 1.70, 2.10)))))
    b.soft('armor', 'hide', F, .062, .30, .09, rough=folds, shade=hide)
    J = Flesh(.06).blob('jaw', (0, 1.38, 1.92), (0, 1.26, 2.42), .19, .13, 1.1).lump('jaw', (0, 1.24, 2.50), (.14, .08, .12)).lump('jaw', (0, 1.43, 2.34), (.18, .07, .40), k=.03, cut=True)
    b.soft('armor', 'jaw', J, .045, .4, .06, shade=lambda p, n: .95).hard('gum', 'maw', egg((0, 1.36, 2.22), (.13, .05, .34)), 'jaw').hard('gum', 'tongue', egg((0, 1.36, 2.42), (.08, .03, .18)), 'jaw')
    lit = lambda a, c: lambda p, n: .55 + .55 * float(smooth(0, 1, (p[2] - a) / (c - a)))
    b.hard('horn', 'horn', horn([(.22, 1.92, 1.92), (.62, 1.98, 1.92), (.98, 1.84, 2.26), (1.00, 1.92, 2.78), (.86, 2.22, 3.12)], .165, 10, rings=15, ridges=1), 'head', both=True, shade=lit(1.95, 2.9))
    b.hard('horn', 'nose', horn([(0, 1.58, 2.46), (0, 1.78, 2.64), (0, 2.02, 2.70)], .11, 8, rings=6), 'head', shade=lit(2.4, 2.75)).hard('horn', 'brow', scute((0, 1.97, 1.98), (.27, .10, .34), lean=.42), 'head', shade=lambda p, n: .8)
    for i, (z, w) in enumerate(((1.02, .24), (.62, .30), (.20, .30), (-.22, .26), (-.62, .24), (-1.00, .24), (-1.36, .20))):      # the plates down its back, and a smaller row either side
        bone = 'neck' if z > 1 else 'chest' if z > -.5 else 'hips'; at, nn = b.on(0, z); lean = math.atan2(-nn.z, nn.y)
        b.hard('mane', f'plate{i}', scute((0, at.y, z), (w, .17, w * .9), lean=-lean), bone, shade=lambda p, n: 1.5)
        if i % 2 == 0 or z < .3:
            x = .38; h = b.on(x, z - .2); b.hard('mane', f'side{i}', scute((x, h[0].y, z - .2), (w * .55, .09, w * .6), lean=math.atan2(h[1].z, h[1].y), turn=-math.atan2(h[1].x, h[1].y)), 'chest' if z > -.4 else 'hips', both=True, shade=lambda p, n: 1.3)
    for i in range(22):      # a beard of hanks under the neck and a fringe along the shoulders
        a = (i / 21 - .5) * 2; z = 1.36 - .55 * abs(a) ** 1.3; x = a * .56; y = 1.44 + .62 * abs(a) ** 1.6; l = .46 - .12 * abs(a) + .08 * (i % 3)
        b.hard('mane', f'hank{i}', horn([(x, y, z), (x * 1.10, y - l * .55, z + .05), (x * 1.02, y - l, z - .05)], .105, 5, rings=4, flat=.6), 'neck' if abs(a) < .7 else {'neck': .5, 'chest': .5}, shade=lambda p, n, i=i: .8 + .25 * (i % 2))
    b.hard('mane', 'tuft', horn([(0, 1.24, -2.18), (0, .98, -2.22), (0, .78, -2.18)], .10, 6, rings=4), 'tail3')
    for leg, z, x in (('f#toe', .93, .58), ('h#toe', -1.17, .52)):
        for i, dx in enumerate((-.11, 0, .11)): b.hard('black', f'hoof{leg[0]}{i}', egg((x + dx, .075, z - abs(dx) * .5), (.066, .080, .085), 7, 4), leg, both=True)
greathorn()

# ---------- THE LONGARM: it walks on its knuckles and stands up to throw you ----------
def longarm():
    b = beast('longarm')
    b.bone('hips', (0, 1.32, -.62)).bone('chest', (0, 1.86, .10), 'hips').bone('neck', (0, 2.22, .52), 'chest').bone('head', (0, 2.34, .84), 'neck').bone('jaw', (0, 2.18, .92), 'head')
    b.bone('tail1', (0, 1.30, -.92), 'hips').bone('tail2', (0, 1.12, -1.06), 'tail1').bone('tail3', (0, .94, -1.10), 'tail2')
    b.pair('eye#', (.118, 2.37, 1.135), 'head').pair('ear#', (.25, 2.40, .82), 'head')
    b.leg('f', 'chest', (.62, 2.02, .32), (.88, 1.18, .26), (.80, .30, .62), (.80, .10, .72)).leg('h', 'hips', (.30, 1.18, -.62), (.44, .70, -.34), (.42, .20, -.66), (.44, .08, -.44))
    F = Flesh(.17)
    F.lump('chest', (0, 1.94, .16), (.62, .56, .52)).lump('chest', (0, 2.12, -.06), (.50, .42, .46)).blob('hips', (0, 1.66, -.24), (0, 1.34, -.64), .46, .38, 1.02).lump('hips', (0, 1.24, -.70), (.40, .36, .36)).lump('chest', (0, 1.62, .22), (.42, .34, .34))
    F.pair('lump', 'chest', (.24, 1.88, .52), (.28, .24, .20)).blob('neck', (0, 2.18, .40), (0, 2.32, .80), .34, .25)
    F.lump('head', (0, 2.42, .88), (.23, .22, .27), k=.09).lump('head', (0, 2.30, 1.08), (.165, .125, .16), k=.07).lump('head', (0, 2.44, 1.08), (.205, .055, .10), k=.05).pair('lump', 'head', (.105, 2.375, 1.155), (.055, .036, .05), k=.03, cut=True).pair('lump', 'head', (.045, 2.30, 1.245), (.02, .024, .02), k=.015, cut=True)
    F.pair('lump', 'f#up', (.62, 2.00, .30), (.30, .34, .32)).pair('blob', 'f#up', (.68, 1.86, .30), (.86, 1.22, .26), .26, .185).pair('blob', 'f#mid', (.87, 1.18, .27), (.81, .40, .58), .195, .175, k=.1).pair('lump', 'f#mid', (.87, .90, .38), (.225, .36, .235)).pair('blob', 'f#low', (.80, .34, .60), (.80, .20, .68), .145, .150, k=.06)
    F.pair('lump', 'f#toe', (.80, .13, .74), (.20, .15, .19), k=.05)
    for i, dx in enumerate((-.115, -.038, .038, .115)): F.pair('blob', 'f#toe', (.80 + dx, .15, .82), (.80 + dx, .055, .84), .056, .050, k=.02)
    F.pair('blob', 'f#toe', (.68, .20, .72), (.62, .13, .82), .05, .04, k=.03)
    F.pair('lump', 'h#up', (.32, 1.06, -.58), (.25, .36, .32)).pair('blob', 'h#up', (.36, .96, -.50), (.44, .72, -.36), .22, .165).pair('blob', 'h#mid', (.44, .70, -.36), (.42, .24, -.64), .16, .105, k=.09).pair('blob', 'h#low', (.42, .22, -.65), (.44, .12, -.50), .105, .10, k=.06).pair('lump', 'h#toe', (.445, .075, -.36), (.145, .075, .24), k=.05)
    bare = lambda p: max(float(smooth(.34, .25, math.dist(p * V(.95, .85, 1), (0, 2.34 * .85, 1.22)))), float(smooth(.34, .22, p[1])) * .9, float(smooth(.40, .26, math.dist(p * V(.8, 1, 1), (0, 1.88, .74)))) * .8)      # bare dark skin: face, hands, breast
    hide = lambda p, n: (1.04 + .13 * float(noise(p * V(5, 2.2, 5))) - .20 * float(smooth(1.0, .4, p[1]))) * (1 - .74 * bare(p))
    b.soft('armor', 'hide', F, .046, .26, .06, rough=lambda p: .020 * noise(p * V(9, 3.2, 9)), shade=hide)
    J = Flesh(.04).blob('jaw', (0, 2.18, .96), (0, 2.155, 1.17), .150, .115, 1.15).lump('jaw', (0, 2.255, 1.16), (.13, .045, .14), k=.02, cut=True)
    b.soft('armor', 'jaw', J, .03, .5, .05, shade=lambda p, n: .55).hard('gum', 'maw', egg((0, 2.225, 1.08), (.10, .035, .15)), 'jaw').hard('gum', 'roof', egg((0, 2.245, 1.08), (.11, .035, .14)), 'head')
    b.hard('tooth', 'tusk', horn([(.095, 2.19, 1.20), (.135, 2.27, 1.28), (.140, 2.40, 1.29)], .030, 6, rings=5), 'jaw', both=True)
    for i, x in enumerate((.055, .018)): b.hard('tooth', f'low{i}', horn([(x, 2.21, 1.255), (x, 2.262, 1.265)], .017, 5, rings=3), 'jaw', both=True)
    b.hard('tooth', 'fang', horn([(.066, 2.235, 1.215), (.069, 2.17, 1.23)], .020, 5, rings=3), 'head', both=True)
    b.hard('horn', 'horn', horn([(.17, 2.52, .86), (.32, 2.60, .78), (.42, 2.52, .66), (.40, 2.38, .64)], .070, 8, rings=8, ridges=1), 'head', both=True, shade=lambda p, n: .9)
    n = 0      # the shag: hanks of hair lying down off the shoulders, back, arms and hips
    def hank(x, z, l, r, bone, y0=9, out=0.0, both=True, bend=.0):
        nonlocal n; h = b.on(x, z, y0); at, nn = h[0], h[1]; y = at.y - .03
        b.hard('mane', f'hank{n}', horn([(x, y, z), (x + (nn.x * .5 + out) * l, y - l * .42, z - l * (.45 + bend)), (x + (nn.x * .6 + out) * l, y - l, z - l * (.62 + bend))], r * 1.2, 6, rings=5, flat=.62, full=.62), bone, both=both, shade=lambda p, m, i=n: .78 + .12 * (i % 3)); n += 1
    for z, r in ((.34, .12), (.08, .15), (-.18, .16), (-.44, .15), (-.68, .13)): hank(0, z, .42, r, 'chest' if z > -.3 else 'hips', both=False)
    for x, z in ((.24, .30), (.26, .02), (.27, -.26), (.24, -.54), (.46, .16), (.44, -.10)): hank(x, z, .44, .13, 'chest' if z > -.3 else 'hips')
    for x, z in ((.66, .40), (.70, .22), (.66, .06), (.80, .30)): hank(x, z, .46, .115, 'f#up', out=.25)
    for (x, y, z), bone in (((.92, 1.44, .16), 'f#up'), ((.96, 1.12, .20), 'f#mid'), ((.95, .86, .30), 'f#mid'), ((.90, .64, .40), 'f#mid'), ((.80, 1.30, .10), 'f#up'), ((.83, .96, .16), 'f#mid')):
        b.hard('mane', f'arm{n}', horn([(x, y, z), (x + .07, y - .20, z - .09), (x + .05, y - .42, z - .10)], .11, 6, rings=5, flat=.62, full=.62), bone, both=True, shade=lambda p, m, i=n: .74 + .14 * (i % 3)); n += 1
    for (x, y, z) in ((.42, 1.12, -.76), (.48, 1.02, -.56), (.34, 1.02, -.90)): b.hard('mane', f'hip{n}', horn([(x, y, z), (x + .05, y - .20, z - .06), (x + .03, y - .40, z - .05)], .13, 6, rings=5, flat=.62, full=.62), 'h#up', both=True, shade=lambda p, m, i=n: .74 + .14 * (i % 3)); n += 1
    b.hard('mane', 'rump', horn([(0, 1.36, -.94), (0, 1.12, -1.10), (0, .88, -1.10)], .13, 6, rings=5), 'tail1')
longarm()
build()
