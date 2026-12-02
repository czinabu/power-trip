# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# GEAR KIT: the small modelling vocabulary the weapon scripts are written in. Everything is built in the GAME's own
# frame (x right, y up, z forward to the muzzle; the export keeps Blender's axes as they are, export_yup=False), in
# metres, with each gear's origin on its grip point (weapons.js FIST), so a model drops into the mount it replaces.
#
# A part is tagged with the game material it takes (a styles.js key such as 'gunDark', or a role the build resolves,
# such as a hilt's 'metal' / 'dark' / 'band') and whether it gets the ink outline. finish() welds every part of one
# gear that shares a tag into one mesh named  <gear id>~<material>~<outline 1|0>, which model/gear.js reads.
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def _obj(bm, name='part'):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

# THE INK HULL OF A CARVED PART: the game wraps each part in an outline pushed out along its smoothed normals, and the
# walls of a groove cut a few millimetres deep would push that outline out through the face as dark streaks. So a part
# that cut() carves keeps a copy of its shape from before the first cut, and that uncarved shell is what draws its outline
# (exported as <gear id>~hull~1; the part itself is tagged outline 2: rim light yes, its own hull no).
HULL = {}

def place(ob, pos=(0, 0, 0), rot=(0, 0, 0), scale=None):
    """move a part (rot: XYZ euler, radians, as three.js's rotation.set)"""
    if ob.name in HULL: place(HULL[ob.name], pos, rot, scale)
    m = Matrix.Translation(Vector(pos)) @ Euler(rot, 'XYZ').to_matrix().to_4x4()
    if scale is not None:
        s = scale if isinstance(scale, (tuple, list)) else (scale, scale, scale)
        m = m @ Matrix.Diagonal((*s, 1))
    ob.data.transform(m)
    ob.data.update()
    return ob

def bevel(ob, width, segs=1, angle=40, clamp=True):
    """chamfer the hard edges (those sharper than `angle` degrees) so the cel bands and the rim light catch them"""
    if width <= 0: return ob
    md = ob.modifiers.new('bev', 'BEVEL')
    md.width = width; md.segments = segs; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(angle)
    md.use_clamp_overlap = clamp; md.harden_normals = False
    return apply(ob)

def apply(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    for md in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    return ob

def box(w, h, d, pos=(0, 0, 0), rot=(0, 0, 0), bev=0.0, segs=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
    ob = _obj(bm, 'box')
    bevel(ob, bev, segs, angle=30)
    return place(ob, pos, rot)

def lathe(profile, n=12, pos=(0, 0, 0), rot=(0, 0, 0), axis='y', phase=0.0, caps=True, bev=0.0, sx=1.0):
    """a turned part: profile [(radius, along), ...] from one end to the other, spun `n` ways round the y axis
    (axis 'z' lays it along the barrel: z forward). sx squashes it sideways (an oval section)"""
    bm = bmesh.new(); rings = []
    for (r, y) in profile:
        ring = []
        for i in range(n):
            a = phase + i * 2 * math.pi / n
            ring.append(bm.verts.new((math.sin(a) * r * sx, y, math.cos(a) * r)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if caps:
        if profile[0][0] > 1e-5: bm.faces.new(list(reversed(rings[0])))
        if profile[-1][0] > 1e-5: bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _obj(bm, 'lathe')
    bevel(ob, bev, 1, angle=50)
    if axis == 'z': rot = (rot[0] + math.pi / 2, rot[1], rot[2])
    return place(ob, pos, rot)

def prism(pts, width, pos=(0, 0, 0), rot=(0, 0, 0), bev=0.0, segs=1, axis='x', taper=1.0):
    """a side profile (pts: [(z, y), ...] drawn as the gun is seen from its right side) pushed `width` through x
    (axis 'y': a top profile [(x, z)] pushed up through y; axis 'z': a front profile [(x, y)] pushed through z).
    taper < 1 narrows the far face (+y for axis 'y'), a draft for a chiselled top"""
    bm = bmesh.new()
    def mk(p, s):
        if axis == 'x': return (s, p[1], p[0])
        if axis == 'y': return (p[0], s, p[1])
        return (p[0], p[1], s)
    lo = [bm.verts.new(mk(p, -width / 2)) for p in pts]
    hi = [bm.verts.new(mk(p, width / 2)) for p in pts]
    if taper != 1.0:
        c = Vector((0, 0, 0))
        for v in hi: c += v.co
        c /= len(hi)
        for v in hi:
            d = v.co - c
            if axis == 'x': d.x = 0
            elif axis == 'y': d.y = 0
            else: d.z = 0
            v.co = v.co - d * (1 - taper)
    bm.faces.new(lo); bm.faces.new(list(reversed(hi)))
    k = len(pts)
    for i in range(k):
        j = (i + 1) % k
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _obj(bm, 'prism')
    bevel(ob, bev, segs, angle=30)
    return place(ob, pos, rot)

def torus(R, r, n=16, m=6, pos=(0, 0, 0), rot=(0, 0, 0), arc=2 * math.pi):
    """a ring round the y axis (major radius R, tube r); arc < 2π leaves it open"""
    bm = bmesh.new(); rings = []
    full = arc >= 2 * math.pi - 1e-6
    cnt = n if full else n + 1
    for i in range(cnt):
        a = i * arc / n
        c = Vector((math.sin(a) * R, 0, math.cos(a) * R)); out = c.normalized()
        ring = []
        for j in range(m):
            b = j * 2 * math.pi / m
            ring.append(bm.verts.new(c + out * math.cos(b) * r + Vector((0, math.sin(b) * r, 0))))
        rings.append(ring)
    pairs = list(zip(rings, rings[1:] + ([rings[0]] if full else [])))
    for A, B in pairs:
        for j in range(m):
            k = (j + 1) % m
            bm.faces.new((A[j], A[k], B[k], B[j]))
    if not full:
        bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return place(_obj(bm, 'torus'), pos, rot)

def cut(target, *cutters, union=False):
    """carve the cutters out of the target (a boolean), then throw them away"""
    if not union and target.name not in HULL:
        shell = bpy.data.objects.new(target.name + '_hull', target.data.copy())
        bpy.context.scene.collection.objects.link(shell)
        HULL[target.name] = shell
    for c in cutters:
        md = target.modifiers.new('cut', 'BOOLEAN')
        md.operation = 'UNION' if union else 'DIFFERENCE'; md.solver = 'EXACT'; md.object = c
        apply(target)
        bpy.data.objects.remove(c, do_unlink=True)
    return target

def merge(*obs):
    """join parts into the first (same material)"""
    obs = [o for o in obs if o]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    return obs[0]

def mirror_x(ob):
    """a copy mirrored across the gun's centre plane"""
    me = ob.data.copy(); o2 = bpy.data.objects.new(ob.name + '_m', me)
    bpy.context.scene.collection.objects.link(o2)
    me.transform(Matrix.Diagonal((-1, 1, 1, 1))); me.flip_normals(); me.update()
    return o2

class Gear:
    """the parts of one gear id, each tagged (material, outline)"""
    ALL = []
    def __init__(self, gid):
        self.id = gid; self.parts = []
        Gear.ALL.append(self)
    def __call__(self, ob, mat, outline=True):
        shell = HULL.pop(ob.name, None)
        ob['gmat'] = mat; ob['gol'] = (2 if shell else 1) if outline else 0
        self.parts.append(ob)
        if shell and outline:
            shell['gmat'] = 'hull'; shell['gol'] = 1
            self.parts.append(shell)
        return ob

def finish():
    """weld each gear's parts per tag into one triangulated mesh, named for model/gear.js, and drop the rest"""
    keep = []
    for g in Gear.ALL:
        tags = {}
        for ob in g.parts: tags.setdefault((ob['gmat'], ob['gol']), []).append(ob)
        for (mat, ol), obs in tags.items():
            o = merge(*obs) if len(obs) > 1 else obs[0]
            # weld the booleans' seams, drop their zero-length edges, and triangulate evenly (model/gear.js drops what
            # slivers are left: the game's crease pass would give one a wrong normal, a dark streak across a flat face)
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
            bmesh.ops.dissolve_degenerate(bm, dist=2e-5, edges=bm.edges)
            bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='BEAUTY', ngon_method='BEAUTY')
            bm.to_mesh(o.data); bm.free()
            name = f'{g.id}~{mat}~{ol}'
            o.name = name; o.data.name = name
            keep.append(o)
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
    return keep

def export(path):
    tris = sum(len(o.data.polygons) for o in bpy.data.objects)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=False, export_normals=False,
                              export_texcoords=False, export_materials='NONE', export_apply=True,
                              export_attributes=False, export_extras=False)
    return tris
