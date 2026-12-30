"""Plain compression shorts, made from the body's own surface: the skin between a waistband and two hems, let out by the cloth's
thickness and drawn tight, so it bridges the cleft and the groin the way stretch cloth does and hides nothing else. A waistband and two
hems are laid over the edges as strips of their own, so every edge is a clean line whatever the skin's points do under it."""
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

THICK = .0035
# the waistband's top edge around him, 0 = navel, 180 = spine, % of his height; and how wide the band is there
BAND = dict(at=(0, 35, 60, 90, 120, 150, 180), top=(56.2, 55.9, 56.2, 56.7, 56.2, 55.2, 54.7), wide=(1.05, 1.05, 1.1, 1.25, 1.35, 1.4, 1.4))
HEM = dict(at=.452, out=.20, back=-.25, wide=.0105)      # the leg openings: higher outside than inside, lower behind than in front

def round_him(v, turn):
    """A value of BAND at any turn (degrees, either way round), as a smooth wave."""
    a = np.radians(BAND['at']); W = lambda t: np.stack([np.cos(k * t) for k in range(5)], -1); return W(np.radians(turn)) @ np.linalg.lstsq(W(a), np.array(BAND[v], float), rcond=None)[0]

def strip(name, tree, mid, top, wide, raise_, thick, steps=180, rows=5):
    """A band laid on a surface around an axis. mid: (x, y) of the axis. top(turn, hit) and wide(turn) in metres."""
    V, F = [], []
    for i in range(steps):
        t = 360 * i / steps; d = Vector((np.sin(np.radians(t)), -np.cos(np.radians(t)), 0)); hit = Vector((*mid, 0)); zt = top(t, hit)
        for r in range(rows):
            for _ in range(5):
                z = zt - wide(t) * r / (rows - 1); p, n, _, _ = tree.ray_cast(Vector((*mid, z)) + d * .6, -d)
                if p is None: raise SystemExit(f'{name}: nothing there at {t:.0f} degrees')
                zt = top(t, p)
            n = Vector((n.x, n.y, n.z * .3)).normalized(); V.append(p + (n if n.dot(d) > 0 else d) * raise_)
    A = np.array(V).reshape(steps, rows, 3)
    for _ in range(3): A = .5 * A + .25 * (np.roll(A, 1, 0) + np.roll(A, -1, 0))
    F = [(i * rows + r, i * rows + r + 1, (i + 1) % steps * rows + r + 1, (i + 1) % steps * rows + r) for i in range(steps) for r in range(rows - 1)]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in A.reshape(-1, 3)], [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); so = o.modifiers.new('edge', 'SOLIDIFY'); so.thickness = thick; so.offset = 0; b = o.modifiers.new('soft', 'BEVEL'); b.width = thick * .4; b.segments = 2; b.limit_method = 'ANGLE'
    return o

def make(P, F, keep, H, hip_x, rounds=40):
    """P, F: the standing body. keep: bool per face, False on arms and hands. H: his height. hip_x: how far out his hip joints are."""
    P = np.asarray(P, float); C = np.array([P[list(f)].mean(0) for f in F]); F = [f for f, k in zip(F, keep) if k]; C = C[keep]; belt = C[abs(C[:, 2] - .555 * H) < .01]; mid = (0., float((belt[:, 1].min() + belt[:, 1].max()) / 2))
    top = lambda x, y: round_him('top', np.degrees(np.arctan2(np.abs(x), -(y - mid[1])))) * H / 100
    leg = lambda x, y, s: HEM['at'] * H + HEM['out'] * (x * s - hip_x) + HEM['back'] * y
    T = top(C[:, 0], C[:, 1]); s = np.where(C[:, 0] > 0, 1, -1); ok = (C[:, 2] < T - .004) & (C[:, 2] > leg(C[:, 0], C[:, 1], s) + .002)
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]
    for f, k in zip(F, ok):
        if k: bm.faces.new([vs[i] for i in f])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    left, parts = set(bm.verts), []      # only the biggest piece
    while left:
        todo, part = [left.pop()], []
        while todo:
            v = todo.pop(); part.append(v)
            for e in v.link_edges:
                w = e.other_vert(v)
                if w in left: left.remove(w); todo.append(w)
        parts.append(part)
    parts.sort(key=len); bmesh.ops.delete(bm, geom=[v for p in parts[:-1] for v in p], context='VERTS')
    tree = BVHTree.FromPolygons([Vector(p) for p in P], F); bm.normal_update()
    snug = {v: THICK * (.35 + .65 * min(1, max(0, (top(v.co.x, v.co.y) - v.co.z) / .03))) for v in bm.verts}      # the band holds the cloth against him
    for v in bm.verts: v.co += v.normal * snug[v]
    rim = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in bm.verts if v.is_boundary}
    for r in range(rounds):                      # draw tight, then back out of the body wherever that went under the cloth's thickness
        new = {}
        for v in bm.verts:
            ring = rim.get(v) or [e.other_vert(v) for e in v.link_edges]
            if ring: new[v] = v.co.lerp(sum((w.co for w in ring), Vector()) / len(ring), .5)
        for v, c in new.items(): v.co = c
        for v in bm.verts:
            c, n, i, d = tree.find_nearest(v.co); out = (v.co - c).dot(n)
            if out < snug[v]: v.co += n * (snug[v] - out)
    bm.normal_update(); me = bpy.data.meshes.new('shorts'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('shorts', me); bpy.context.scene.collection.objects.link(o)
    pts = [v.co.copy() for v in me.vertices]; polys = [tuple(f.vertices) for f in me.polygons]; out = [o]
    class Worn:      # the cloth where there is some, the skin just past its edge; never the far side of him, seen through an opening
        def __init__(z, cloth, skin): z.cloth, z.skin = cloth, skin
        def ray_cast(z, a, d):
            p, q = z.cloth.ray_cast(a, d), z.skin.ray_cast(a, d)
            return p if q[0] is None or (p[0] is not None and (p[0] - a).length < (q[0] - a).length + .02) else (q[0] + q[1] * .002, *q[1:])
    half = lambda t: t if t <= 180 else 360 - t
    out.append(strip('shorts band', Worn(BVHTree.FromPolygons(pts, polys), tree), mid, lambda t, p: round_him('top', half(t)) * H / 100, lambda t: round_him('wide', half(t)) * H / 100, .0010, .0022))
    for s in (1, -1):
        ring = np.array(pts); ring = ring[(ring[:, 0] * s > .004) & (abs(ring[:, 2] - leg(ring[:, 0], ring[:, 1], s)) < .012)]; m = tuple((ring[:, :2].min(0) + ring[:, :2].max(0)) / 2)
        one = BVHTree.FromPolygons(pts, [f for f in polys if all(pts[i].x * s > -.002 for i in f)]); own = BVHTree.FromPolygons([Vector(p) for p in P], [f for f, x in zip(F, C[:, 0]) if x * s > 0])
        out.append(strip(f'shorts hem {"L" if s > 0 else "R"}', Worn(one, own), m, lambda t, p, s=s: leg(p.x, p.y, s) + HEM['wide'], lambda t: HEM['wide'], .0006, .0016))
    return out
