# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE OUTFITS, cut from the hero body (run by body.py, which hands over body, rig, G, B, TH and scene).
# Every armour plate and cloth layer is a patch of the body's own surface: picked by which joint carries it and where
# it sits, its edge drawn clean (onto a ring round the bone, or onto an outline seen from the front), lifted off the
# skin, given thickness and a bevelled rim. It keeps the body's skin weights, so it fits every curve and bends with
# him. Each piece is exported as  hero__material__piece__slot-variant+variant  and model/index.js swaps it in for the
# code-built slot (the variants named) it stands for; a variant with no pieces here (the Commando's) stays code-built.
import bpy, bmesh, math
from mathutils import Vector

GROUPS = [g.name for g in body.vertex_groups]
_top = []   # each body vertex's heaviest joint
for v in body.data.vertices:
    gs = sorted(((g.weight, GROUPS[g.group]) for g in v.groups), reverse=True)
    _top.append(gs[0][1] if gs else 'hips')
_P = [TH(v.co) for v in body.data.vertices]

def bone_frame(a, b, out):
    """a limb bone's frame: its axis, and the way 'front' (+z) and 'out' (away from the body's middle) lie round it"""
    A, Bv = G[a], G[b]; ax = (Bv - A).normalized()
    fr = Vector((0, 0, 1)); fr = (fr - ax * fr.dot(ax)).normalized()
    side = ax.cross(fr) * (1 if out > 0 else -1)
    return A, Bv, ax, fr, side

def ring_coords(p, frame):
    A, Bv, ax, fr, side = frame
    d = p - A; t = d.dot(ax) / (Bv - A).length
    r = d - ax * d.dot(ax)
    ang = math.atan2(r.dot(side), r.dot(fr))   # 0 at the front, + toward the outside, ±π behind
    return t, ang

def cut(name, keep, snap=None, lift=0.01, thick=0.012, bevel=0.003, smooth=2, relax=1, post=None):
    """a piece: the body faces whose every corner passes keep(i, p), its open edge snapped by snap(p) -> p,
       lifted `lift` off the skin and `thick` thick"""
    ok = [keep(i, p) for i, p in enumerate(_P)]
    ob = body.copy(); ob.data = body.data.copy(); ob.name = name; scene.collection.objects.link(ob)
    for m in list(ob.modifiers): ob.modifiers.remove(m)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    gone = [f for f in bm.faces if not all(ok[v.index] for v in f.verts)]
    bmesh.ops.delete(bm, geom=gone, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    if not bm.faces: print('GEAR empty', name); bm.free(); bpy.data.objects.remove(ob); return None
    # the open edge: drawn onto its line, then evened along itself so it reads as a cut, not as the body's quads
    rim = [v for v in bm.verts if v.is_boundary]
    for _ in range(smooth):
        if snap:
            for v in rim: v.co = B(snap(TH(v.co)))
        bmesh.ops.smooth_vert(bm, verts=rim, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    if snap:
        for v in rim: v.co = B(snap(TH(v.co)))
    # a little smoothing over the whole patch: armour is pressed plate, not skin with every muscle
    for _ in range(relax): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=0.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    # (snapping can pile rim points onto each other: merge them, or the thickness spikes out of the folds they leave)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    bmesh.ops.dissolve_degenerate(bm, dist=0.001, edges=bm.edges)
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * (lift(TH(v.co)) if callable(lift) else lift)   # (a lift can vary over the piece)
    if post: post(bm)   # (more shaping of the lifted patch before it is given thickness: long hair's fall)
    bm.to_mesh(ob.data); bm.free()
    sol = ob.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = thick; sol.offset = 1; sol.use_rim = True; sol.use_even_offset = False
    sol.thickness_clamp = 1.0   # (even offset spikes out where the patch folds sharply: clamp it to the edges' length)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='sol')
    if bevel:
        bv = ob.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 2; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(50)
        bpy.ops.object.modifier_apply(modifier='bev')
    arm = ob.modifiers.new('rig', 'ARMATURE'); arm.object = rig; ob.parent = rig
    return ob

def box(name, centre, size, bone, round_=0.006):
    """a pouch or a buckle: a bevelled box hung on one joint"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[2], v.co.z * size[1]))   # (x, y up, z depth) in Blender axes
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    bv = ob.modifiers.new('bev', 'BEVEL'); bv.width = round_; bv.segments = 2
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='bev')
    for v in ob.data.vertices: v.co += B(centre)
    vg = ob.vertex_groups.new(name=bone); vg.add(list(range(len(ob.data.vertices))), 1.0, 'REPLACE')
    arm = ob.modifiers.new('rig', 'ARMATURE'); arm.object = rig; ob.parent = rig
    return ob

# ---- picking helpers ----
def on(*bones):
    s = set(bones); return lambda i: _top[i] in s
def inside(poly, x, y):
    c = False; n = len(poly)
    for k in range(n):
        (x1, y1), (x2, y2) = poly[k], poly[(k + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def to_outline(poly):
    """snap: the nearest point of the outline's edge (seen from the front), the depth kept"""
    def f(p):
        best, bd = None, 9
        for k in range(len(poly)):
            (x1, y1), (x2, y2) = poly[k], poly[(k + 1) % len(poly)]
            dx, dy = x2 - x1, y2 - y1; t = max(0, min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy)))
            qx, qy = x1 + dx * t, y1 + dy * t; d = (qx - p.x) ** 2 + (qy - p.y) ** 2
            if d < bd: bd, best = d, (qx, qy)
        return Vector((best[0], best[1], p.z))
    return f
def front_plate(name, poly, bones, face, zmin=0.0, **kw):
    """a plate seen from the front (face +1) or the back (-1): the body inside the outline on that side"""
    pick = on(*bones)
    return cut(name, lambda i, p: pick(i) and p.z * face > zmin and inside(poly, p.x, p.y), to_outline(poly), **kw)
def mirrored(poly): return [(-x, y) for x, y in reversed(poly)]
def band(name, a, b, out, bones, t0, t1, ang=None, **kw):
    """a limb plate: the ring of the bone a->b from t0 to t1 (0 at a, 1 at b), all round or over ang=(lo, hi)
       (0 the front, + the outside); its rims snapped onto the rings"""
    fr = bone_frame(a, b, out); A, Bv, ax, *_ = fr; L = (Bv - A).length; pick = on(*bones)
    def keep(i, p):
        if not pick(i): return False
        t, g = ring_coords(p, fr)
        return t0 <= t <= t1 and (ang is None or ang[0] <= g <= ang[1])
    def snap(p):
        t, g = ring_coords(p, fr)
        if ang is not None:
            # the nearer of its own edges: a ring end, or a long side
            ends = min(abs(t - t0), abs(t - t1)) * L; r = (p - A - ax * (p - A).dot(ax)).length
            sides = min(abs(g - ang[0]), abs(g - ang[1])) * r
            if sides < ends: return p
        tt = t0 if abs(t - t0) < abs(t - t1) else t1
        return p + ax * (tt - t) * L
    return cut(name, keep, snap, **kw)

def crop(name, bones, rules, **kw):
    """a piece cut square from the surface: the faces on `bones` inside every rule (axis, '>' or '<', value), each edge
       snapped onto the rule it lies nearest, so a crop over a rounded shoulder has a clean rim all round, not one
       that follows the body's quads or the seam between two joints' weights"""
    ax = {'x': 0, 'y': 1, 'z': 2}; pick = on(*bones)
    inside_ = lambda p: all((p[ax[a]] > v) if op == '>' else (p[ax[a]] < v) for a, op, v in rules)
    def snap(p):
        a, op, v = min(rules, key=lambda r: abs(p[ax[r[0]]] - r[2]))
        q = p.copy(); q[ax[a]] = v; return q
    return cut(name, lambda i, p: pick(i) and inside_(p), snap, **kw)

GEAR = []
def add(o):
    if o: GEAR.append(o)
SIDES = (('R', 1), ('L', -1))

# ================= THE CLONE TROOPER: Phase II plastoid over the black bodysuit =================
def trooper():
    # (the Commando's Katarn kit wears the same plates but for its own heavier chest, shoulders, gauntlets and knees)
    T = 'torso-arc+phase2+commando'; A = 'arms-arc+phase2+captain'; Lg = 'legs-arc+phase2+commando'
    C = ('chest', 'torso')
    # the cuirass: a broad chest plate shaped to the pecs, its lower edge stepping up to the sternum
    chest = [(-0.2, 1.9), (0.2, 1.9), (0.235, 1.78), (0.225, 1.64), (0.15, 1.57), (0.05, 1.555), (0, 1.565), (-0.05, 1.555), (-0.15, 1.57), (-0.225, 1.64), (-0.235, 1.78)]
    add(front_plate(f'trooper__plate__chest__torso-arc+phase2', chest, C, 1, lift=0.012, thick=0.016, relax=4))
    # the Commando's Katarn cuirass: deeper, squarer, standing well proud of the suit, with a grey keel down its middle
    katarn = [(-0.215, 1.93), (0.215, 1.93), (0.25, 1.8), (0.245, 1.6), (0.18, 1.53), (-0.18, 1.53), (-0.245, 1.6), (-0.25, 1.8)]
    add(front_plate('trooper__plate__katarn__torso-commando', katarn, C, 1, lift=0.024, thick=0.022, relax=4))
    add(front_plate('trooper__grey__keel__torso-commando', [(-0.022, 1.86), (0.022, 1.86), (0.022, 1.62), (-0.022, 1.62)], C, 1, lift=0.048, thick=0.006, bevel=0.001))
    # the abdomen: two banded plates over the stomach, a dark gap between
    add(front_plate(f'trooper__plate__abs1__{T}', [(-0.12, 1.535), (0.12, 1.535), (0.125, 1.45), (-0.125, 1.45)], C + ('hips',), 1, lift=0.01, thick=0.013))
    add(front_plate(f'trooper__plate__abs2__{T}', [(-0.125, 1.43), (0.125, 1.43), (0.13, 1.34), (-0.13, 1.34)], C + ('hips',), 1, lift=0.01, thick=0.013))
    # the back plate, and the kidney plate under it
    add(front_plate(f'trooper__plate__back__{T}', [(-0.2, 1.9), (0.2, 1.9), (0.225, 1.62), (0.16, 1.52), (-0.16, 1.52), (-0.225, 1.62)], C, -1, lift=0.012, thick=0.016, relax=4))
    add(front_plate(f'trooper__plate__kidney__{T}', [(-0.17, 1.5), (0.17, 1.5), (0.17, 1.33), (-0.17, 1.33)], C + ('hips',), -1, lift=0.01, thick=0.013))
    # the belt: a white band all round the waist (over the body's hips and waist, not the arms hanging by it)
    add(cut(f'trooper__plate__belt__{T}', lambda i, p: _top[i] in ('hips', 'torso') and 1.19 <= p.y <= 1.29,
            lambda p: Vector((p.x, 1.19 if abs(p.y - 1.19) < abs(p.y - 1.29) else 1.29, p.z)), lift=0.018, thick=0.012))
    for k, x in enumerate((-0.17, -0.09, 0.09, 0.17)):   # its pouches
        add(box(f'trooper__plate__pouch{k}__{T}', (x, 1.235, 0.135 if abs(x) < 0.1 else 0.105), (0.06, 0.07, 0.04), 'hips'))
    add(box(f'trooper__grey__buckle__{T}', (0, 1.235, 0.15), (0.075, 0.06, 0.03), 'hips', 0.008))
    # the codpiece and the butt plate
    add(front_plate(f'trooper__plate__cod__{T}', [(-0.08, 1.18), (0.08, 1.18), (0.05, 1.02), (0, 0.99), (-0.05, 1.02)], ('hips', 'legL.hip', 'legR.hip'), 1, lift=0.012, thick=0.014))
    add(front_plate(f'trooper__plate__butt__{T}', [(-0.15, 1.18), (0.15, 1.18), (0.12, 1.02), (-0.12, 1.02)], ('hips', 'legL.hip', 'legR.hip'), -1, lift=0.012, thick=0.014))
    # THE ARC'S GEAR: the black collar yoke over the top of the cuirass with its ammo pouches, and the pauldron on the left
    # shoulder in the legion colour (a captain's is smaller)
    add(front_plate('trooper__grey__yoke__torso-arc', [(-0.16, 1.95), (0.16, 1.95), (0.2, 1.86), (0.12, 1.79), (-0.12, 1.79), (-0.2, 1.86)], C, 1, zmin=0.04, lift=0.03, thick=0.01))
    for k, x in enumerate((-0.11, -0.05, 0.05, 0.11)):
        add(box(f'trooper__grey__ammo{k}__torso-arc', (x, 1.83, 0.19), (0.045, 0.055, 0.03), 'chest', 0.005))
    for tag, lo in (('arms-arc', 1.6), ('arms-captain', 1.68)):
        add(crop(f'trooper__mark__pauldron__{tag}', ('armL.sh', 'chest'), [('x', '<', -0.2), ('y', '>', lo), ('z', '>', -0.2), ('z', '<', 0.2)],
                 lift=0.035, thick=0.012, smooth=3, relax=2))
    for s, x in SIDES:
        a, e, w = f'sh{s}', f'el{s}', f'wr{s}'
        # the shoulder bell: the cap over the deltoid, its rim flaring a little at the bottom
        add(crop(f'trooper__plate__bell{s}__{A}', (f'arm{s}.sh', 'chest'), [('x', '>' if x > 0 else '<', 0.22 * x), ('y', '>', 1.72), ('z', '>', -0.16), ('z', '<', 0.16)],
                 lift=0.016, thick=0.016, smooth=4, relax=3))
        # the bicep plate and the forearm gauntlet, each a ring round the limb
        add(band(f'trooper__plate__bicep{s}__{A}+commando', a, e, x, (f'arm{s}.sh',), 0.42, 0.82, lift=0.01, thick=0.012))
        # the Commando's: a broad two-deep shoulder shell over the bell and the top of the arm, and a heavy gauntlet
        add(crop(f'trooper__plate__kbell{s}__arms-commando', (f'arm{s}.sh', 'chest'), [('x', '>' if x > 0 else '<', 0.2 * x), ('y', '>', 1.68), ('z', '>', -0.18), ('z', '<', 0.18)],
                 lift=0.04, thick=0.022, smooth=4, relax=3))
        add(band(f'trooper__plate__klame{s}__arms-commando', a, e, x, (f'arm{s}.sh',), 0.12, 0.36, ang=(-1.8, 2.4), lift=0.03, thick=0.016))
        add(band(f'trooper__plate__kfore{s}__arms-commando', e, w, x, (f'arm{s}.el',), 0.16, 0.9, lift=0.022, thick=0.018, relax=2))
        add(band(f'trooper__grey__kcuff{s}__arms-commando', e, w, x, (f'arm{s}.el',), 0.68, 0.8, lift=0.042, thick=0.004, bevel=0.001))
        add(band(f'trooper__plate__fore{s}__{A}', e, w, x, (f'arm{s}.el',), 0.18, 0.88, lift=0.01, thick=0.013))
        # the thigh: a shell over the front and the outside of the thigh, open down the inside
        h, kn, an = f'hip{s}', f'knee{s}', f'ank{s}'
        add(band(f'trooper__plate__thigh{s}__{Lg}', h, kn, x, (f'leg{s}.hip',), 0.2, 0.8, ang=(-1.2, 2.6), lift=0.012, thick=0.014))
        # the knee cop and the greave (the shin plate wraps round to the calf)
        for mat, tag in (('plate', 'legs-phase2'), ('mark', 'legs-arc')):   # (an ARC's in the legion colour)
            add(band(f'trooper__{mat}__knee{s}__{tag}', h, kn, x, (f'leg{s}.hip', f'leg{s}.knee'), 0.9, 1.08, ang=(-0.9, 0.9), lift=0.016, thick=0.014))
        # the Commando's: a big square knee guard standing off the joint
        add(band(f'trooper__plate__kknee{s}__legs-commando', h, kn, x, (f'leg{s}.hip', f'leg{s}.knee'), 0.86, 1.12, ang=(-1.1, 1.1), lift=0.03, thick=0.018))
        # an ARC's legion bands round the forearm gauntlets
        add(band(f'trooper__mark__band{s}__arms-arc+captain', e, w, x, (f'arm{s}.el',), 0.44, 0.62, lift=0.024, thick=0.006, bevel=0.002))
        add(band(f'trooper__plate__shin{s}__{Lg}', kn, an, x, (f'leg{s}.knee',), 0.14, 0.84, lift=0.012, thick=0.014))

# ================= THE MANDALORIAN: beskar plate strapped over the flight suit =================
def mando():
    T = 'torso-cuirass'; Lg = 'legs-armored'
    C = ('chest', 'torso')
    # the pecs: two broad plates meeting down the sternum, a notch at the top of the seam for the keystone, their lower
    # edges sweeping down and in to a point over the ribs
    pec = [(0.045, 1.865), (0.17, 1.875), (0.228, 1.78), (0.215, 1.645), (0.11, 1.56), (0.008, 1.6), (0.008, 1.685), (0.045, 1.695)]
    add(front_plate(f'mando__beskar__pecR__{T}', pec, C, 1, zmin=0.085, lift=0.014, thick=0.02, relax=4))
    add(front_plate(f'mando__beskar__pecL__{T}', mirrored(pec), C, 1, zmin=0.085, lift=0.014, thick=0.02, relax=4))
    # the keystone set into the notch between them, standing a little proud
    add(front_plate(f'mando__accent__keystone__{T}', [(-0.026, 1.855), (0.026, 1.855), (0.036, 1.82), (0.036, 1.735), (0.026, 1.7), (-0.026, 1.7), (-0.036, 1.735), (-0.036, 1.82)], C, 1, lift=0.022, thick=0.018))
    # the one broad abdomen plate under them, its top edge following theirs
    add(front_plate(f'mando__beskar__abs__{T}', [(-0.1, 1.54), (0, 1.585), (0.1, 1.54), (0.14, 1.47), (0.125, 1.36), (-0.125, 1.36), (-0.14, 1.47)], C + ('hips',), 1, lift=0.012, thick=0.016, relax=3))
    # the back plate
    add(front_plate(f'mando__beskar2__back__{T}', [(-0.17, 1.86), (0.17, 1.86), (0.19, 1.7), (0.15, 1.6), (-0.15, 1.6), (-0.19, 1.7)], C, -1, lift=0.012, thick=0.018, relax=4))
    # the leather: the belt round the waist, and the harness straps over the shoulders at the back
    add(cut(f'mando__strap__belt__{T}', lambda i, p: _top[i] in ('hips', 'torso') and 1.18 <= p.y <= 1.28,
            lambda p: Vector((p.x, 1.18 if abs(p.y - 1.18) < abs(p.y - 1.28) else 1.28, p.z)), lift=0.02, thick=0.012))
    add(box(f'mando__beskar__buckle__{T}', (0, 1.23, 0.16), (0.06, 0.055, 0.025), 'hips', 0.008))
    for s, x in SIDES:
        st = [(0.115 * x, 1.93), (0.155 * x, 1.93), (0.165 * x, 1.56), (0.125 * x, 1.56)]
        st = st if x > 0 else mirrored([(-a, b) for a, b in st])
        add(front_plate(f'mando__strap__strapB{s}__{T}', st, C, -1, lift=0.034, thick=0.008, bevel=0.002))
    for s, x in SIDES:
        h, kn, an = f'hip{s}', f'knee{s}', f'ank{s}'
        # the thigh plate on the front of the thigh, the knee cop, the greave wrapping the shin
        add(band(f'mando__beskar2__thigh{s}__{Lg}', h, kn, x, (f'leg{s}.hip',), 0.18, 0.66, ang=(-0.85, 0.95), lift=0.012, thick=0.016, relax=2))
        add(band(f'mando__beskar__knee{s}__{Lg}', h, kn, x, (f'leg{s}.hip', f'leg{s}.knee'), 0.92, 1.07, ang=(-0.8, 0.8), lift=0.018, thick=0.016))
        add(band(f'mando__beskar2__shin{s}__{Lg}', kn, an, x, (f'leg{s}.knee',), 0.12, 0.8, ang=(-1.5, 1.6), lift=0.012, thick=0.016, relax=2))
    # the holster on the right thigh
    add(box(f'mando__strap__holster__{Lg}', (0.19, 0.8, 0.02), (0.05, 0.17, 0.08), 'legR.hip', 0.01))
    for s, x in SIDES:
        a, e, w = f'sh{s}', f'el{s}', f'wr{s}'
        # the pauldron (the right one in the accent colour), and the heavy pair: a broad cap with a lame under it
        add(crop(f'mando__{"accent" if x > 0 else "beskar"}__pauldron{s}__arms-pauldrons', (f'arm{s}.sh', 'chest'), [('x', '>' if x > 0 else '<', 0.22 * x), ('y', '>', 1.74), ('z', '>', -0.15), ('z', '<', 0.15)],
                 lift=0.026, thick=0.018, smooth=4, relax=3))
        add(crop(f'mando__accent__cap{s}__arms-heavy', (f'arm{s}.sh', 'chest'), [('x', '>' if x > 0 else '<', 0.2 * x), ('y', '>', 1.76), ('z', '>', -0.17), ('z', '<', 0.17)],
                 lift=0.04, thick=0.02, smooth=4, relax=3))
        add(band(f'mando__beskar__lame{s}__arms-heavy', a, e, x, (f'arm{s}.sh',), 0.2, 0.36, ang=(-1.6, 2.2), lift=0.028, thick=0.014))
        # the gauntlet: a beskar sleeve over the forearm, for every arm
        for tag in ('arms-pauldrons', 'arms-heavy', 'arms-bare'):
            add(band(f'mando__beskar2__fore{s}{tag[5:]}__{tag}', e, w, x, (f'arm{s}.el',), 0.42, 0.92, lift=0.01, thick=0.016, relax=2))

# ================= THE JEDI: a wrapped tunic and tabards over trousers and tall boots =================
def jedi():
    T = 'torso-tunic'; A = 'arms-sleeves'; Lg = 'legs-boots'
    BODYB = ('chest', 'torso', 'hips')
    ARM = lambda i: _top[i].startswith('arm')
    # the under-tunic: the whole torso from the hips to a round collar at the base of the neck, and the upper arms (so no
    # skin shows at the seam where the over-tunic meets the sleeves)
    add(cut(f'jedi__tunic__under__{T}', lambda i, p: (_top[i] in BODYB or _top[i] in ('armR.sh', 'armL.sh')) and 1.06 <= p.y <= 1.93,
            lambda p: Vector((p.x, min(p.y, 1.93) if p.y > 1.5 else max(p.y, 1.06), p.z)), lift=0.01, thick=0.006, relax=2))
    # the over-tunic: the same, wrapped over it with a deep V at the front, down to the sternum
    vee = lambda p: p.z > 0 and p.y > 1.6 and abs(p.x) < (p.y - 1.6) * 0.42
    def neckline(p):   # the V's two sides, the collar at the back, the hem; the armholes stay where they are
        if p.z > 0 and 1.6 < p.y and abs(p.x) < 0.13: return Vector((math.copysign((p.y - 1.6) * 0.42, p.x), p.y, p.z))
        if p.y > 1.85 and abs(p.x) < 0.13: return Vector((p.x, 1.91, p.z))
        if p.y < 1.1: return Vector((p.x, 1.04, p.z))
        return p
    add(cut(f'jedi__tunic__over__{T}', lambda i, p: _top[i] in BODYB and 1.04 <= p.y <= 1.91 and not ARM(i) and not vee(p),
            neckline, lift=0.018, thick=0.008, relax=2, smooth=3))
    # the tabards: one strip each side, from the belt at the front up over the shoulder and down the back to the belt
    for s, x in SIDES:
        add(cut(f'jedi__tabard__tab{s}__{T}', lambda i, p, x=x: _top[i] in BODYB and not ARM(i) and 0.06 <= p.x * x <= 0.135 and p.y >= 1.12,
                lambda p, x=x: Vector((x * (0.06 if p.x * x < 0.0975 else 0.135), p.y, p.z)) if p.y > 1.14 else Vector((p.x, 1.12, p.z)),
                lift=0.03, thick=0.007, bevel=0.002, relax=2))
    # the obi: a wide sash round the waist, the leather belt cinched over it, a metal buckle
    def ring_cut(name, lo, hi, lift, thick):
        return cut(name, lambda i, p: _top[i] in ('hips', 'torso') and lo <= p.y <= hi and not ARM(i),
                   lambda p: Vector((p.x, lo if abs(p.y - lo) < abs(p.y - hi) else hi, p.z)), lift=lift, thick=thick)
    add(ring_cut(f'jedi__tabard__obi__{T}', 1.15, 1.31, 0.04, 0.01))
    add(ring_cut(f'jedi__leather__belt__{T}', 1.2, 1.26, 0.052, 0.008))
    add(box(f'jedi__trim__buckle__{T}', (0, 1.23, 0.175), (0.07, 0.065, 0.02), 'hips', 0.008))
    for s, x in SIDES:
        a, e, w = f'sh{s}', f'el{s}', f'wr{s}'
        # the sleeve: the tunic over shoulder and upper arm to most of the way down the forearm, and the leather bracer
        fr = bone_frame(e, w, x); L = (G[w] - G[e]).length; CUFF = 0.55
        def sleeve_keep(i, p, s=s, fr=fr):
            return _top[i] == f'arm{s}.sh' or (_top[i] == f'arm{s}.el' and ring_coords(p, fr)[0] <= CUFF)
        def cuff(p, fr=fr, L=L):   # (only the cuff: the seam at the shoulder, up by the armpit, stays where it is)
            return p if p.y > 1.4 else p + fr[2] * (CUFF - ring_coords(p, fr)[0]) * L
        add(cut(f'jedi__tunic__sleeve{s}__{A}', sleeve_keep, cuff, lift=0.018, thick=0.008, relax=2))
        add(band(f'jedi__leather__bracer{s}__{A}', e, w, x, (f'arm{s}.el',), 0.5, 0.94, lift=0.012, thick=0.01))
        # the trousers from the waist to the ankle, and the tall boot over the shin to the knee
        h, kn, an = f'hip{s}', f'knee{s}', f'ank{s}'
        add(cut(f'jedi__robe__trousers{s}__{Lg}', lambda i, p, s=s, x=x: (_top[i] in (f'leg{s}.hip', f'leg{s}.knee') or (_top[i] == 'hips' and p.x * x >= 0 and p.y < 1.14)) and p.y > 0.14,
                lambda p: Vector((p.x, 0.14, p.z)) if p.y < 0.6 else p, lift=0.006, thick=0.006, relax=2))
        add(band(f'jedi__boot__boot{s}__{Lg}', kn, an, x, (f'leg{s}.knee', f'leg{s}.ank'), -0.02, 1.0, lift=0.016, thick=0.012, relax=2))
        add(band(f'jedi__boot__cuff{s}__{Lg}', kn, an, x, (f'leg{s}.knee',), -0.04, 0.08, lift=0.026, thick=0.01))

    # THE OUTER ROBE (the customizer's): its body over the tunic, open down the front, and roomy sleeves to the wrist,
    # a size out from everything under them (its skirts, collar and hood stay code-built: the skirts are real cloth)
    R_ = 'robe-outer'
    # open down the front in a long V that widens toward the hem, so the tunic, tabards and belt show between its edges
    gap = lambda y: 0.11 + max(0, 1.9 - y) * 0.12
    opened = lambda p: p.z > 0 and abs(p.x) < gap(p.y)
    add(cut(f'jedi__robe__robe__{R_}', lambda i, p: (_top[i] in ('chest', 'torso') or _top[i] in ('armR.sh', 'armL.sh') and p.y > 1.7) and 1.1 <= p.y <= 1.95 and not opened(p),
            lambda p: Vector((math.copysign(gap(p.y), p.x), p.y, p.z)) if p.z > 0.04 and abs(p.x) < gap(p.y) + 0.06 else (Vector((p.x, 1.95, p.z)) if p.y > 1.9 and abs(p.x) < 0.14 else p),
            lift=0.05, thick=0.012, relax=3, smooth=3, bevel=0))
    for s, x in SIDES:
        e, w = f'el{s}', f'wr{s}'
        fr = bone_frame(e, w, x); L = (G[w] - G[e]).length
        # the sleeve: roomy from the shoulder, belling out wide over the forearm to a deep cuff at the wrist
        bell = lambda p, fr=fr: 0.05 + 0.1 * max(0.0, min(1.0, (ring_coords(p, fr)[0] - 0.1) / 0.8)) if p.y < 1.56 else 0.05
        add(cut(f'jedi__robe__rsleeve{s}__{R_}', lambda i, p, s=s, fr=fr: _top[i] == f'arm{s}.sh' or (_top[i] == f'arm{s}.el' and ring_coords(p, fr)[0] <= 0.9),
                lambda p, fr=fr, L=L: p if p.y > 1.4 else p + fr[2] * (0.9 - ring_coords(p, fr)[0]) * L, lift=bell, thick=0.012, relax=3))

    # THE HAIR AND BEARDS (the customizer's): grown from the new head's own scalp and jaw, so they fit it exactly. A cap
    # swells from a thin hairline to its fullest at the crown; the beard hugs the jaw and chin, the mouth left clear. The
    # knot, the fall of long hair and the Padawan braid hang off these from code (jedi.js, k.keep)
    HC = 0.02   # (the head's middle, front to back: the face is at z ~0.16, the back of the skull at ~-0.12)
    def hairline(p):   # 2.195 at the brow, 2.14 over the ears, down behind them to a broad, level nape (2.0)
        a = abs(math.atan2(p.x, p.z - HC))
        if a < math.pi / 2: return 2.195 - a / (math.pi / 2) * 0.055
        return 2.14 - min(1.0, (a - math.pi / 2) / 0.55) * 0.14
    ear = lambda p: abs(p.x) > 0.095 and p.y < 2.15 and abs(p.z - HC) < 0.07
    scalp = lambda i, p: _top[i] == 'head' and p.y >= hairline(p) and not ear(p)
    to_line = lambda p: Vector((p.x, hairline(p), p.z))
    full_at = lambda p: max(0.0, min(1.0, (p.y - hairline(p)) / 0.06))   # 0 at the hairline, 1 a little above it
    for v, top, th in (('short', 0.016, 0.006), ('topknot', 0.009, 0.004)):
        add(cut(f'jedi__hair__cap__hair-{v}', scalp, to_line, lift=lambda p, top=top: 0.003 + top * full_at(p), thick=th, bevel=0.002, relax=2))
    # long: the same cap, fuller, and from behind the ears it falls on down past the nape to the shoulders, flaring out
    def fall(bm):
        behind = lambda v: abs(math.atan2(TH(v.co).x, TH(v.co).z - HC)) > 1.95
        edges = [e for e in bm.edges if e.is_boundary and all(behind(v) for v in e.verts)]
        for level, out in ((1.93, 0.012), (1.86, 0.024), (1.8, 0.032)):   # (each row level, so it ends in a straight hem)
            got = bmesh.ops.extrude_edge_only(bm, edges=edges)
            new = [g for g in got['geom'] if isinstance(g, bmesh.types.BMVert)]
            for v in new:
                p = TH(v.co); r = Vector((p.x, 0, p.z - HC)); r = r.normalized() if r.length > 1e-6 else Vector((0, 0, -1))
                v.co = B(Vector((p.x, level, p.z)) + r * out)
            edges = [g for g in got['geom'] if isinstance(g, bmesh.types.BMEdge) and all(v in new for v in g.verts)]
        bm.normal_update()
    add(cut('jedi__hair__cap__hair-long', scalp, to_line, lift=lambda p: 0.004 + 0.02 * full_at(p), thick=0.007, bevel=0.002, relax=2, post=fall))
    # buzz and the Padawan's crop: a film just off the scalp, no ink line (a piece named ...film is drawn without one)
    add(cut(f'jedi__hair__capfilm__hair-buzz+braid', scalp, to_line, lift=0.0025, thick=0.002, bevel=0, relax=1))
    # beards: the jaw and chin below the lips, up the cheeks to the sideburns; the moustache over the upper lip
    jaw = lambda i, p: _top[i] == 'head' and p.z > -0.03 and p.y > 1.93 and (p.y < 2.016 or (abs(p.x) > 0.058 and p.y < 2.1)) and not ear(p)
    chin = lambda i, p: _top[i] == 'head' and p.z > 0.1 and 1.968 < p.y < 2.016 and abs(p.x) < 0.04
    lip = lambda i, p: _top[i] == 'head' and p.z > 0.11 and 2.034 < p.y < 2.058 and abs(p.x) < 0.048
    add(cut('jedi__hair-matte__beard__beard-full', jaw, None, lift=lambda p: 0.002 + 0.009 * max(0.0, min(1.0, (2.07 - p.y) / 0.09)), thick=0.004, bevel=0.002, relax=2))
    add(cut('jedi__hair-matte__chin__beard-goatee', chin, None, lift=0.004, thick=0.016, bevel=0.002, relax=1))
    add(cut('jedi__hair-matte__lip__beard-full+goatee+moustache', lip, None, lift=0.003, thick=0.008, bevel=0.002, relax=1))
    add(cut('jedi__stubble__stubblefilm__beard-stubble', lambda i, p: jaw(i, p) or lip(i, p), None, lift=0.0015, thick=0.001, bevel=0, relax=1))

if 'trooper' in OUTFITS: trooper()
if 'mando' in OUTFITS: mando()
if 'jedi' in OUTFITS: jedi()
