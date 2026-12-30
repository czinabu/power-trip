"""Plain compression shorts, made from the body's own surface: the skin between a waistband and two hems, let out by the cloth's
thickness and drawn tight, so it bridges the cleft and the groin the way stretch cloth does and hides nothing else."""
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

THICK = .0035

def make(P, F, keep, waist, hem, hip_x, rounds=40):
    """P, F: the standing body. keep: bool per point, False on arms and hands. waist: height of the band in front. hem: height at the inside of the thigh."""
    # the three cuts, each a point and the way out through it: the band, and a hem on each thigh (higher outside than inside, a little lower behind)
    CUT = [(Vector((0, 0, waist)), Vector((0, .06, 1)))] + [(Vector((hip_x * s, 0, hem)), Vector((.28 * s, -.08, -1))) for s in (1, -1)]
    out_of = lambda c, k: (c - CUT[k][0]).dot(CUT[k][1])
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]
    for f in F:
        c = sum((Vector(P[i]) for i in f), Vector()) / len(f)
        if all(keep[i] for i in f) and out_of(c, 0) < 0 and out_of(c, 1 if c.x > 0 else 2) < 0: bm.faces.new([vs[i] for i in f])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    # only the biggest piece
    left, parts = set(bm.verts), []
    while left:
        todo, part = [left.pop()], []
        while todo:
            v = todo.pop(); part.append(v)
            for e in v.link_edges:
                w = e.other_vert(v)
                if w in left: left.remove(w); todo.append(w)
        parts.append(part)
    parts.sort(key=len); bmesh.ops.delete(bm, geom=[v for p in parts[:-1] for v in p], context='VERTS')
    tree = BVHTree.FromPolygons([Vector(p) for p in P], F)
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * THICK
    edge = {v: min(range(3), key=lambda k: abs(out_of(v.co, k)) + (9 if k and (v.co.x > 0) != (k == 1) else 0)) for v in bm.verts if v.is_boundary}      # which cut it lies on
    for r in range(rounds):                      # draw tight, then back out of the body wherever that went under the cloth's thickness
        new = {}
        for v in bm.verts:
            ring = [e.other_vert(v) for e in v.link_edges if v not in edge or e.is_boundary]
            if ring: new[v] = v.co.lerp(sum((w.co for w in ring), Vector()) / len(ring), .5)
        for v, c in new.items(): v.co = c
        for v in bm.verts:
            c, n, i, d = tree.find_nearest(v.co)
            out = (v.co - c).dot(n)
            if out < THICK: v.co += n * (THICK - out)
        for v, k in edge.items(): n = CUT[k][1]; v.co -= n * (out_of(v.co, k) / n.length_squared)      # the edges are clean lines, not the skin's own steps
    bm.normal_update(); me = bpy.data.meshes.new('shorts'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('shorts', me); bpy.context.scene.collection.objects.link(o)
    so = o.modifiers.new('edge', 'SOLIDIFY'); so.thickness = .0025; so.offset = 1
    return o
