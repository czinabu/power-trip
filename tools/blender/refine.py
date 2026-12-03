# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# HERO PARTS REFINE (step 2 of the Blender pass, see README.md): reads the parts capture.mjs wrote, refines each
# one in Blender and writes src/player/model/hero-refine.glb, one mesh per part, named by its shape key.
#   blender -b -P tools/blender/refine.py -- [parts.json] [out.glb]      (or: python -m with the bpy module)
#
# The refine, per part:
#   1. weld: the code builds some parts as loose triangles (extruded plates); welded, they subdivide as one surface
#   2. quads: the lofts are rings of quads split in two; joined back, they subdivide evenly (no pinched fans)
#   3. hold the hard edges: every edge sharper than the part's angle is creased, so armour keeps its chiselled
#      planes and bevels (the Ink look) while the curves between them get smooth. Soft parts (skin, cloth, hair)
#      crease only their sharpest folds, hard parts (beskar, plastoid) most of their edges
#   4. subdivide once (Catmull-Clark): rounder silhouettes, smoother bends, cleaner cel bands
#   5. hold the volume: subdividing shrinks a shape toward its cage, so each part is pushed back out to its
#      procedural size, keeping joints, hitboxes and how parts sit on one another
# Tiny parts (rivets, eyes, slits) are left as they are: at the camera's distance there is nothing to gain.
import bpy, bmesh, json, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
src = argv[0] if len(argv) > 0 else 'tools/blender/out/parts.json'
dst = argv[1] if len(argv) > 1 else 'src/player/model/hero-refine.glb'

# how sharp (degrees) an edge has to be before it is held hard, by material
HARD = {'beskar', 'beskar2', 'plate', 'grey', 'visor', 'mark', 'accent', 'trim', 'boot', 'eyes'}
SOFT_ANGLE, HARD_ANGLE = 62.0, 38.0
MIN_SIZE = 0.09    # metres: smaller parts are left alone
import os
SMOOTH = os.environ.get('REFINE_PROFILE') == 'smooth'   # experiment: a soft, dense, realistic surface
if SMOOTH: SOFT_ANGLE, HARD_ANGLE, MIN_SIZE = 85.0, 70.0, 0.03
HOLD = 0.2 if SMOOTH else 0.55        # how far back toward the procedural surface a subdivided vertex is drawn (0 smooth, 1 as it was)

# ---- hand sculpts for the headpieces, run after the refine (three.js axes: x across, y up, z forward) ----
def T(v): return v.x, v.z, -v.y            # Blender -> three
def B(x, y, z): return Vector((x, -z, y))  # three -> Blender
def smooth(a, b, x):
    u = min(1.0, max(0.0, (x - a) / (b - a))); return u * u * (3 - 2 * u)
def bump(c, r, x): return max(0.0, 1 - ((x - c) / r) ** 2) ** 2

def mando_bucket(ob, lo, hi):
    # a Mandalorian bucket: the face a flat plate (the T-visor set into it), a crisp turn onto the cheeks, the rim
    # flaring out over the jaw and the back of the neck
    for v in ob.data.vertices:
        x, y, z = T(v.co)
        if z > 0.0:   # the face: everything ahead of the face plane, from the chin to the brow, pressed flat
            k = smooth(0.0, 0.05, y) * (1 - smooth(0.27, 0.33, y)) * (1 - smooth(0.075, 0.105, abs(x)))
            z = z + (min(z, 0.114) - z) * k
        f = 1 - smooth(0.0, 0.085, y)   # the flared rim
        x *= 1 + 0.09 * f; z = z * (1 + 0.07 * f) if z < 0 else z * (1 + 0.03 * f)
        v.co = B(x, y, z)

def trooper_shell(ob, lo, hi):
    # the Phase II shell: a deeper flare over the ears and the nape, a soft keel over the crown
    for v in ob.data.vertices:
        x, y, z = T(v.co)
        f = 1 - smooth(-0.005, 0.07, y)
        s = 1 + 0.08 * f * (0.4 if z > 0.06 else 1.0)
        x *= s; z = z * s if z < 0.06 else z
        y += 0.006 * bump(0.0, 0.03, x) * smooth(0.25, 0.39, y) * (1 if z < 0.05 else 0.4)   # the keel
        v.co = B(x, y, z)

def jedi_skull(ob, lo, hi):
    # the bare head: a stronger jaw and cheekbones, temples drawn in, the back of the skull rounder
    for v in ob.data.vertices:
        x, y, z = T(v.co)
        ax = abs(x); sx = 1 if x >= 0 else -1
        x += sx * 0.006 * bump(0.11, 0.05, y) * smooth(0.0, 0.06, z)               # cheekbones, under the eyes
        x -= sx * 0.004 * bump(0.24, 0.045, y) * smooth(-0.02, 0.05, z)            # temples
        x += sx * 0.005 * bump(0.05, 0.04, y) * smooth(-0.06, 0.0, z) * (1 - smooth(0.04, 0.09, z))   # the jaw's corner
        z -= 0.006 * bump(0.2, 0.12, y) * smooth(0.02, 0.09, -z)                     # the back of the skull, fuller
        z -= -0.004 * bump(0.22, 0.1, y) * smooth(0.04, 0.1, -z)
        v.co = B(x, y, z)


# ---- ANATOMY: limbs and torsos reshaped like a body (ANAT=<strength>, 0 off, 1 the default) ----
# Profiles along the limb, t in metres from its first joint (arm: shoulder 0, elbow 0.34, wrist 0.64; leg: hip 0,
# knee 0.49, ankle 0.94; torso: hips 0, waist 0.13, chest 0.43). wx scales the width, zf the front, zb the back.
ANAT = float(os.environ.get('ANAT', '1'))
PROF = {
  'arm':   {'t':  [-0.06, 0.0, 0.08, 0.17, 0.27, 0.34, 0.40, 0.46, 0.56, 0.64],
            'wx': [1.0, 1.1, 1.06, 1.0, 0.93, 0.84, 1.0, 1.05, 0.86, 0.78],
            'zf': [1.0, 1.0, 1.0, 1.14, 1.02, 0.86, 1.02, 1.05, 0.86, 0.7],
            'zb': [1.0, 1.06, 1.14, 1.08, 0.96, 0.95, 1.0, 1.02, 0.86, 0.7]},
  'leg':   {'t':  [-0.06, 0.05, 0.2, 0.36, 0.45, 0.5, 0.56, 0.64, 0.74, 0.86, 0.94],
            'wx': [1.0, 1.05, 1.03, 0.9, 0.82, 0.86, 0.94, 1.06, 0.92, 0.74, 0.78],
            'zf': [1.0, 1.06, 1.12, 1.0, 0.9, 1.02, 0.92, 0.9, 0.86, 0.8, 0.85],
            'zb': [1.06, 1.04, 1.0, 0.94, 0.86, 0.86, 1.14, 1.28, 1.02, 0.78, 0.85]},
  'torso': {'t':  [-0.12, -0.04, 0.08, 0.2, 0.32, 0.45, 0.56, 0.66, 0.76, 0.85],
            'wx': [0.98, 1.0, 0.94, 0.88, 0.94, 1.04, 1.07, 1.04, 0.95, 0.9],
            'zf': [1.0, 1.0, 0.97, 0.94, 0.98, 1.04, 1.07, 1.0, 0.95, 0.95],
            'zb': [1.06, 1.12, 1.0, 0.94, 0.98, 1.03, 1.06, 1.05, 1.0, 1.0]},
}
def lerp_prof(P, key, t):
    ts, vs = P['t'], P[key]
    if t <= ts[0]: return vs[0]
    for i in range(len(ts) - 1):
        if t <= ts[i + 1]:
            u = (t - ts[i]) / (ts[i + 1] - ts[i]); u = u * u * (3 - 2 * u)
            return vs[i] + (vs[i + 1] - vs[i]) * u
    return vs[-1]
# part key -> (profile, how t is read: 'down' t = off - y, 'up' t = y + off, strength, roundness)
ANATOMY = {
  'p386_1g3ky2h4vcl5x':  ('arm', 'down', 0.0, 1.0, 0.7),    # the flight suit's sleeves (Mando, trooper)
  'p394_1752karjf0g9x':  ('leg', 'down', 0.0, 1.0, 0.7),    # the flight suit's legs
  'p738_12qn5zfp1dlm7':  ('torso', 'up', 0.0, 1.0, 0.25),   # the flight suit's body
  'p386_jcgs7p12jh0as':  ('arm', 'down', 0.0, 0.5, 0.4),    # the Jedi's sleeves (loose cloth: half)
  'p386_12t393w1urhpeq': ('arm', 'down', 0.0, 0.5, 0.4),
  'p254_1yuqjcy1yr3gow': ('leg', 'down', 0.0, 0.8, 0.6),    # the Jedi's trousers
  'p1260_1dkxvgf71zgso': ('arm', 'down', 0.0, 0.6, 0.3),    # the outer robe's sleeves
  'p482_1x3k0z6ifccnp':  ('torso', 'up', 0.0, 0.7, 0.2),    # the Jedi's tunic
  'p130_k0wwagfjoy3f':   ('leg', 'down', 0.07, 1.0, 0.6),   # trooper thigh shell
  'p130_ihpx8a1wb2xtp':  ('leg', 'down', 0.565, 1.0, 0.6),  # trooper greave
  'p98_vil215vqypuu':    ('arm', 'down', 0.095, 1.0, 0.6),  # trooper bicep shell
  'p98_18xizxj9hrteb':   ('arm', 'down', 0.385, 1.0, 0.6),  # trooper bracer
  'p44_174lenl1e1gp1q':  ('leg', 'down', 0.57, 0.8, 0.5),   # Mando greave
  'p44_1ktxzn810c04xx':  ('arm', 'down', 0.38, 0.8, 0.5),   # Mando bracer
}
def anatomy(ob, spec):
    prof, way, off, k, rnd = spec
    P = PROF[prof]; k *= ANAT; rnd = min(1.0, rnd * ANAT)
    vs = ob.data.vertices
    pts = [T(v.co) for v in vs]
    # each ring's half extents (rings share a height), to round a squared section toward an ellipse
    rings = {}
    for (x, y, z) in pts:
        r = rings.setdefault(round(y, 4), [1e-6, 1e-6, 0.0, 0.0])
        r[0] = max(r[0], abs(x)); r[1] = max(r[1], abs(z))
    for v, (x, y, z) in zip(vs, pts):
        t = off - y if way == 'down' else y + off
        if rnd > 0:
            a, b = rings[round(y, 4)][:2]
            e = math.sqrt((x / a) ** 2 + (z / b) ** 2)
            if e > 1e-6:
                f = 1 + rnd * (1 / e - 1) * 0.6 * min(1.0, e)   # toward the ellipse through the ring's extents
                x *= f; z *= f
        x *= 1 + k * (lerp_prof(P, 'wx', t) - 1)
        z *= 1 + k * (lerp_prof(P, 'zf' if z > 0 else 'zb', t) - 1)
        v.co = B(x, y, z)

# (by slot and material, and the shell's vertex count, so only the shell itself is sculpted, not the parts on it)
SCULPT = {'mando/helmet:beskar': (282, mando_bucket), 'trooper/helmet:plate': (362, trooper_shell), 'jedi/head:skin': (282, jedi_skull)}

parts = json.load(open(src))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def build(part):
    p = part['p']
    verts = [(p[i], -p[i + 2], p[i + 1]) for i in range(0, len(p), 3)]   # three's y-up -> Blender's z-up (the glTF exporter turns it back)
    idx = part['idx'] if part['idx'] is not None else list(range(len(verts)))
    faces = [tuple(idx[i:i + 3]) for i in range(0, len(idx), 3)]
    me = bpy.data.meshes.new(part['key'])
    me.from_pydata(verts, [], faces)
    me.validate(clean_customdata=False)
    ob = bpy.data.objects.new(part['key'], me)
    scene.collection.objects.link(ob)
    return ob

def extent(ob):
    vs = [v.co for v in ob.data.vertices]
    lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    return lo, hi

stats = {'sculpted': 0, 'refined': 0, 'kept': 0, 'tris_in': 0, 'tris_out': 0}
for part in parts:
    ob = build(part)
    me = ob.data
    stats['tris_in'] += len(me.polygons)
    lo, hi = extent(ob)
    if max(hi - lo) < MIN_SIZE or len(me.vertices) < 12:
        stats['kept'] += 1; stats['tris_out'] += len(me.polygons)
        continue
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.join_triangles(bm, faces=bm.faces, angle_face_threshold=math.radians(30), angle_shape_threshold=math.radians(50))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # crease the hard edges (and every open border, so a hem keeps its line)
    limit = math.radians(HARD_ANGLE if part['mat'] in HARD else SOFT_ANGLE)
    cl = bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
    for e in bm.edges:
        if not e.is_manifold: e[cl] = 1.0
        elif e.calc_face_angle(0) > limit: e[cl] = 1.0
    bm.to_mesh(me); bm.free()
    cage = me.copy()
    mod = ob.modifiers.new('sub', 'SUBSURF')
    mod.levels = mod.render_levels = 2 if SMOOTH else 1
    mod.use_creases = True
    mod.boundary_smooth = 'PRESERVE_CORNERS'
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='sub')
    ob.select_set(False)
    # hold the volume: subdividing pulls a shape in toward its cage, so every vertex is drawn back toward the
    # procedural surface by HOLD (a shrinkwrap to the original part): rounder, but the size, the joints and every small
    # detail sitting on the surface (visor slits, vents, studs) stay where they were
    keep = bpy.data.objects.new(ob.name + '_cage', cage); scene.collection.objects.link(keep)
    vg = ob.vertex_groups.new(name='hold'); vg.add(list(range(len(ob.data.vertices))), HOLD, 'REPLACE')
    sw = ob.modifiers.new('hold', 'SHRINKWRAP'); sw.target = keep; sw.wrap_method = 'NEAREST_SURFACEPOINT'; sw.vertex_group = 'hold'
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='hold'); ob.select_set(False)
    if ob.vertex_groups.get('hold'): ob.vertex_groups.remove(ob.vertex_groups['hold'])
    bpy.data.objects.remove(keep)
    sculpt = SCULPT.get('/'.join((part.get('slot') or '//').split('/')[:2]) + ':' + part['mat'])
    if sculpt and sculpt[0] == len(part['p']) // 3: sculpt[1](ob, lo, hi); stats['sculpted'] += 1
    if part['key'] in ANATOMY and ANAT > 0: anatomy(ob, ANATOMY[part['key']]); stats['anatomy'] = stats.get('anatomy', 0) + 1
    stats['refined'] += 1
    stats['tris_out'] += sum(len(pl.vertices) - 2 for pl in ob.data.polygons)

bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_normals=False, export_texcoords=False, export_vertex_color='NONE',
                          export_materials='NONE', export_apply=True, export_yup=True)
print('REFINE', json.dumps(stats), '->', dst)
