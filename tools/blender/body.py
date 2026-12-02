# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE HERO BODY (Blender): a real human body for the heroes, built from MakeHuman's CC0 base mesh, shaped into an
# athletic man, fitted joint for joint onto the game's rig (model/rig.js DIM) and skinned to its joints, so every
# animation the game already has drives it. Writes src/player/model/hero-body.glb.
#   python tools/blender/body.py -- <makehuman base.obj> <makehuman targets.npz> [out.glb] [muscle 0..1]
# (see README.md for where the two MakeHuman files come from)
import bpy, bmesh, sys, math, json, os
import numpy as np
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OBJ, NPZ = argv[0], argv[1]
OUT = argv[2] if len(argv) > 2 else 'src/player/model/hero-body.glb'
MUSCLE = float(argv[3]) if len(argv) > 3 else 0.8
WEIGHT = float(argv[4]) if len(argv) > 4 else 0.45
# how thick each part of the body is round its bone, against MakeHuman's man fitted to the rig (1: as he is): the
# outfits' armour and robes were cut for the old, slimmer code body, so the new one sits a little inside them
THICK = {'pelvis': 0.95, 'spine': 0.95, 'chest': 0.97, 'neck': 0.95, 'head': 0.93, 'thigh': 0.97, 'shin': 0.97, 'foot': 1.0,
         'clav': 1.0, 'upper': 1.0, 'fore': 1.0, 'hand': 1.0}
BUILD = float(argv[6]) if len(argv) > 6 else 1.0   # how athletic (0: MakeHuman's average man)
SUBDIV = int(argv[5]) if len(argv) > 5 else 0   # extra smoothing (MakeHuman's cage is already ~13k quads)

# ---------- 1. the MakeHuman base mesh and its joint markers ----------
verts, faces, groups = [], [], {}
cur = None
for line in open(OBJ):
    if line.startswith('v '): verts.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('g '): cur = line.split()[1]
    elif line.startswith('f '):
        f = [int(t.split('/')[0]) - 1 for t in line.split()[1:]]
        groups.setdefault(cur, []).append(f)
V = np.array(verts, dtype=np.float64)

# ---------- 2. shape it: a young man, athletic (MakeHuman's macro targets, blended as MakeHuman does) ----------
T = np.load(NPZ)
def target(name, w):
    if w <= 0: return
    idx, vec = T[f'targets/macrodetails/{name}.index'], T[f'targets/macrodetails/{name}.vector'].astype(np.float64) / 1000.0
    V[idx] += vec * w
for race in ('african', 'asian', 'caucasian'): target(f'{race}-male-young', 1 / 3)
mu = [max(0, 1 - 2 * MUSCLE), 1 - abs(2 * MUSCLE - 1), max(0, 2 * MUSCLE - 1)]   # min / average / max muscle
wt = [max(0, 1 - 2 * WEIGHT), 1 - abs(2 * WEIGHT - 1), max(0, 2 * WEIGHT - 1)]
for i, m in enumerate(('minmuscle', 'averagemuscle', 'maxmuscle')):
    for j, w in enumerate(('minweight', 'averageweight', 'maxweight')):
        target(f'universal-male-young-{m}-{w}', mu[i] * wt[j])

# ...then the hero's build on top: a V-shaped torso, a fuller chest and back, narrower hips, stronger shoulders and arms
def detail(path, w):
    idx, vec = T[f'targets/{path}.index'], T[f'targets/{path}.vector'].astype(np.float64) / 1000.0
    V[idx] += vec * w
ATHLETIC = {'torso/torso-vshape-incr': 0.9, 'torso/torso-muscle-pectoral-incr': 0.7, 'torso/torso-muscle-dorsi-incr': 0.7,
            'hip/hip-scale-horiz-decr': 0.5, 'stomach/stomach-pregnant-decr': 0.4, 'neck/neck-scale-horiz-incr': 0.3,
            'armslegs/l-upperarm-shoulder-muscle-incr': 0.7, 'armslegs/r-upperarm-shoulder-muscle-incr': 0.7,
            'armslegs/l-upperarm-muscle-incr': 0.5, 'armslegs/r-upperarm-muscle-incr': 0.5,
            'armslegs/l-lowerarm-muscle-incr': 0.4, 'armslegs/r-lowerarm-muscle-incr': 0.4}
for path, w in ATHLETIC.items(): detail(path, w * BUILD)

def joint(name):
    ids = sorted({i for f in groups['joint-' + name] for i in f})
    return V[ids].mean(axis=0)
J = {n: joint(n) for n in ['pelvis', 'spine-3', 'spine-1', 'neck', 'head', 'head-2',
                           'l-upper-leg', 'l-knee', 'l-ankle', 'l-foot-2', 'r-upper-leg', 'r-knee', 'r-ankle', 'r-foot-2',
                           'l-clavicle', 'l-shoulder', 'l-elbow', 'l-hand', 'l-finger-3-4', 'r-clavicle', 'r-shoulder', 'r-elbow', 'r-hand', 'r-finger-3-4']
                       + [f'{l}-finger-{f}-{k}' for l in 'lr' for f in range(1, 6) for k in range(1, 5)]}
ground = V[sorted({i for f in groups['body'] for i in f})][:, 1].min()

# ---------- 3. the game's joints (model/rig.js), in the rig's frame: y up, facing +z, armR/legR at +x ----------
DIM = dict(hipY=1.12, hipX=0.105, thigh=0.49, shin=0.45, torsoY=0.13, chestY=0.3, headY=0.48, shX=0.258, shY=0.32, upper=0.34, fore=0.3)
hips = Vector((0, DIM['hipY'], 0)); torso = hips + Vector((0, DIM['torsoY'], 0)); chest = torso + Vector((0, DIM['chestY'], 0))
head = chest + Vector((0, DIM['headY'], 0))
G = {'hips': hips, 'torso': torso, 'chest': chest, 'head': head}
for s, side in ((1, 'R'), (-1, 'L')):
    hip = hips + Vector((DIM['hipX'] * s, -0.06, 0)); knee = hip - Vector((0, DIM['thigh'], 0)); ank = knee - Vector((0, DIM['shin'], 0))
    sh = chest + Vector((DIM['shX'] * s, DIM['shY'], 0))
    a = -0.12   # the rig's rest: shoulder z-rotation 0.12 brings each arm 0.12 rad in toward the body
    el = sh + Vector((math.sin(a) * DIM['upper'] * s, -math.cos(a) * DIM['upper'], 0))
    wr = el + Vector((math.sin(a) * DIM['fore'] * s, -math.cos(a) * DIM['fore'], 0))
    G.update({f'hip{side}': hip, f'knee{side}': knee, f'ank{side}': ank, f'sh{side}': sh, f'el{side}': el, f'wr{side}': wr})

# MakeHuman units are decimetres, its +x the body's left: the same side as the rig's armR (+x). Scale the man so his
# ankle-to-crown height matches the hero's (the crown: about 0.42 over the head joint, the helmets' height)
mh = lambda n: Vector(J[n])
mh_h = (J['head-2'][1] + (J['head-2'][1] - J['head'][1]) * 0.0) - ground
S = (G['head'].y + 0.4) / (V[:, 1].max() - ground) if False else (G['head'].y + 0.42) / (V[sorted({i for f in groups['body'] for i in f})][:, 1].max() - ground)
V = (V - np.array([0, ground, 0])) * S
J = {k: (v - np.array([0, ground, 0])) * S for k, v in J.items()}

# MakeHuman's spine joints run near the back; the rig's sit in the middle of the body. Each torso joint is moved
# to the middle of the body's slice at its height, so the man stands centred on the rig (not leaning out in front)
BV = V[sorted({i for f in groups['body'] for i in f})]
def centred(n):
    j = J[n].copy(); sl = BV[(np.abs(BV[:, 1] - j[1]) < 0.02) & (np.abs(BV[:, 0]) < 0.12)]
    if len(sl): j[2] = (sl[:, 2].max() + sl[:, 2].min()) / 2
    return j
for n in ('pelvis', 'spine-3', 'spine-1', 'neck'): J[n] = centred(n)

# ---------- 4. Blender: the body mesh, and an armature on MakeHuman's own joints ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
B = lambda p: Vector((p[0], -p[2], p[1]))     # rig (three) -> Blender
TH = lambda v: Vector((v.x, v.z, -v.y))       # Blender -> rig
body_faces = groups['body']
used = sorted({i for f in body_faces for i in f}); remap = {o: n for n, o in enumerate(used)}
me = bpy.data.meshes.new('body')
me.from_pydata([B(V[i]) for i in used], [], [[remap[i] for i in f] for f in body_faces])
me.validate()
body = bpy.data.objects.new('body', me); scene.collection.objects.link(body)

def armature(name, bones):
    """bones: [(name, head(rig), tail(rig), parent)] -> armature object"""
    ad = bpy.data.armatures.new(name); ob = bpy.data.objects.new(name, ad); scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    for n, h, t, p in bones:
        e = ad.edit_bones.new(n); e.head = B(h); e.tail = B(t)
        if p: e.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob

def auto_weights(mesh_ob, arm_ob):
    for o in scene.objects: o.select_set(False)
    mesh_ob.select_set(True); arm_ob.select_set(True); bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')

# MakeHuman's joints, paired with where each must land on the game's rig
mid = lambda a, b: (np.array(a) + np.array(b)) / 2
up = np.array([0, 1, 0])
HEAD_LEN = float(np.linalg.norm(J['head-2'] - J['head'])) * 0.97   # MakeHuman's skull, joint to crown, at the man's scale
FIT = [   # (bone, mh head, mh tail, game head, game tail, parent)
    ('pelvis', J['pelvis'], J['spine-3'], G['hips'], G['torso'], None),
    ('spine', J['spine-3'], J['spine-1'], G['torso'], G['chest'], 'pelvis'),
    ('chest', J['spine-1'], J['neck'], G['chest'], G['head'] - Vector((0, 0.09, 0.01)), 'spine'),
    ('neck', J['neck'], J['head'], G['head'] - Vector((0, 0.09, 0.01)), G['head'] + Vector((0, 0.05, 0.01)), 'chest'),   # the neck's own length, not stretched
    ('head', J['head'], J['head-2'], G['head'] + Vector((0, 0.05, 0.01)), G['head'] + Vector((0, 0.05 + HEAD_LEN, 0.01)), 'neck'),   # the skull at its own length (stretched to the helmets' height it read too long)
]
for s, l, side in ((1, 'l', 'R'), (-1, 'r', 'L')):   # MakeHuman's left (+x) is the rig's R side
    FIT += [
        (f'thigh{side}', J[f'{l}-upper-leg'], J[f'{l}-knee'], G[f'hip{side}'], G[f'knee{side}'], 'pelvis'),
        (f'shin{side}', J[f'{l}-knee'], J[f'{l}-ankle'], G[f'knee{side}'], G[f'ank{side}'], f'thigh{side}'),
        (f'foot{side}', J[f'{l}-ankle'], J[f'{l}-foot-2'], G[f'ank{side}'], None, f'shin{side}'),
        (f'clav{side}', J[f'{l}-clavicle'], J[f'{l}-shoulder'], None, G[f'sh{side}'] - Vector((0, 0.035, 0)), 'chest'),
        (f'upper{side}', J[f'{l}-shoulder'], J[f'{l}-elbow'], G[f'sh{side}'] - Vector((0, 0.035, 0)), G[f'el{side}'], f'clav{side}'),
        (f'fore{side}', J[f'{l}-elbow'], J[f'{l}-hand'], G[f'el{side}'], G[f'wr{side}'], f'upper{side}'),
        (f'hand{side}', J[f'{l}-hand'], J[f'{l}-finger-3-4'], G[f'wr{side}'], None, f'fore{side}'),
    ]
mh_arm = armature('mh', [(n, Vector(h), Vector(t), p) for n, h, t, gh, gt, p in FIT])
auto_weights(body, mh_arm)

# ---------- 5. pose MakeHuman's skeleton onto the game's joints, and bake that in as the new rest shape ----------
bpy.context.view_layer.objects.active = mh_arm
bpy.ops.object.mode_set(mode='POSE')
for n, h, t, gh, gt, p in FIT:
    pb = mh_arm.pose.bones[n]
    rh, rt = B(h), B(t)
    side = 1 if n.endswith('R') else -1
    # pinned ends land on the game's joints; the rest (the collarbone's root, the feet, the hands) keep their own
    # length and lie the way MakeHuman's do relative to the limb they hang from
    nh = B(gh) if gh is not None else B(G['head'] + Vector((0.035 * side, -0.17, 0.03)))
    if gt is not None: nt = B(gt)
    elif n.startswith('foot'): nt = nh + (rt - rh)
    else: nt = nh + B(G['wr' + n[-1]] - G['el' + n[-1]]).normalized() * (rt - rh).length
    rd, nd = (rt - rh), (nt - nh)
    q = rd.normalized().rotation_difference(nd.normalized())
    k = nd.length / rd.length
    rest = pb.bone.matrix_local.to_3x3().to_4x4()
    t = THICK.get(n.rstrip('LR'), 1.0)   # thinner round the bone, so the body fits inside the outfits' armour
    pb.matrix = Matrix.Translation(nh) @ q.to_matrix().to_4x4() @ rest @ Matrix.Diagonal((t, k, t, 1))
    bpy.context.view_layer.update()
# the finger joints ride with the hand: where the posed hand bone carries MakeHuman's own (the rig's frame)
FINGER = {}
for l, side in (('l', 'R'), ('r', 'L')):
    pb = mh_arm.pose.bones[f'hand{side}']
    D = pb.matrix @ pb.bone.matrix_local.inverted()
    for f in range(1, 6):
        for k in range(1, 5): FINGER[(side, f, k)] = TH(D @ B(J[f'{l}-finger-{f}-{k}']))
bpy.ops.object.mode_set(mode='OBJECT')
bpy.context.view_layer.objects.active = body
for m in body.modifiers:
    if m.type == 'ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
body.parent = None
for vg in list(body.vertex_groups): body.vertex_groups.remove(vg)
bpy.data.objects.remove(mh_arm)

# ---------- 6. the game's skeleton, its bones named after the rig's joints, and the body skinned to it ----------
GB = [('hips', G['hips'], G['torso'], None), ('torso', G['torso'], G['chest'], 'hips'), ('chest', G['chest'], G['head'], 'torso'),
      ('head', G['head'], G['head'] + Vector((0, 0.36, 0)), 'chest')]
for side in ('L', 'R'):
    GB += [(f'leg{side}.hip', G[f'hip{side}'], G[f'knee{side}'], 'hips'), (f'leg{side}.knee', G[f'knee{side}'], G[f'ank{side}'], f'leg{side}.hip'),
           (f'leg{side}.ank', G[f'ank{side}'], G[f'ank{side}'] + Vector((0, -0.08, 0.2)), f'leg{side}.knee'),
           (f'arm{side}.sh', G[f'sh{side}'], G[f'el{side}'], 'chest'), (f'arm{side}.el', G[f'el{side}'], G[f'wr{side}'], f'arm{side}.sh'),
           (f'arm{side}.wr', G[f'wr{side}'], G[f'wr{side}'] + (G[f'wr{side}'] - G[f'el{side}']).normalized() * 0.18, f'arm{side}.el')]
    # the fingers, three bones each (1 the thumb), off the wrist: arm<side>.f<finger>.<bone> ('armRf21' once loaded)
    for f in range(1, 6):
        for k in range(1, 4):
            GB += [(f'arm{side}.f{f}.{k}', FINGER[(side, f, k)], FINGER[(side, f, k + 1)], f'arm{side}.wr' if k == 1 else f'arm{side}.f{f}.{k - 1}')]
rig = armature('rig', GB)
# the skin weights: MakeHuman's own hand-painted weights for its default skeleton (CC0, default_weights.mhw beside
# the base mesh), each of its bones folded into the rig joint that moves that part of the body. They bend the shoulders
# and hips far better than automatic weights. (Without the file: Blender's automatic weights.)
MHW = os.path.join(os.path.dirname(OBJ), 'default_weights.mhw')
def fold(b):
    side = 'R' if b.endswith('.L') else 'L' if b.endswith('.R') else ''   # MakeHuman's .L (+x) is the rig's R side
    n = b.split('.')[0]
    if n in ('root', 'pelvis', 'spine05'): return [('hips', 1)]
    if n in ('spine04', 'spine03'): return [('torso', 1)]
    if n in ('spine02', 'spine01', 'breast', 'clavicle', 'levator05', 'levator06'): return [('chest', 1)]
    if n == 'shoulder01': return [('chest', 0.35), (f'arm{side}.sh', 0.65)]
    if n == 'neck01': return [('chest', 0.5), ('head', 0.5)]
    if n.startswith('upperarm'): return [(f'arm{side}.sh', 1)]
    if n.startswith('lowerarm'): return [(f'arm{side}.el', 1)]
    if n.startswith('finger'): f, k = n[6:].split('-'); return [(f'arm{side}.f{f}.{k}', 1)]
    if n.startswith(('wrist', 'metacarpal')): return [(f'arm{side}.wr', 1)]
    if n.startswith('upperleg'): return [(f'leg{side}.hip', 1)]
    if n.startswith('lowerleg'): return [(f'leg{side}.knee', 1)]
    if n.startswith(('foot', 'toe')): return [(f'leg{side}.ank', 1)]
    return [('head', 1)]   # neck02/03, head, jaw, eyes, the face's bones
if os.path.exists(MHW):
    acc = {}
    for b, lst in json.load(open(MHW))['weights'].items():
        for g, f in fold(b):
            for i, w in lst:
                if i in remap: acc.setdefault(remap[i], {}).setdefault(g, 0.0); acc[remap[i]][g] += w * f
    vg = {n: body.vertex_groups.new(name=n) for n, *_ in GB}
    for i, ws in acc.items():
        top = sorted(ws.items(), key=lambda x: -x[1])[:4]; tot = sum(w for _, w in top)
        for g, w in top: vg[g].add([i], w / tot, 'REPLACE')
    am = body.modifiers.new('rig', 'ARMATURE'); am.object = rig; body.parent = rig
    print('WEIGHTS: MakeHuman', len(acc), 'of', len(body.data.vertices))
else:
    auto_weights(body, rig)

# smooth it once more (MakeHuman's base is a quad cage), keeping the weights
if SUBDIV:
    sub = body.modifiers.new('sub', 'SUBSURF'); sub.levels = SUBDIV
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_move_to_index(modifier='sub', index=0)
    bpy.ops.object.modifier_apply(modifier='sub')


# ---------- 7. ARMOUR cut from the body itself: each plate is a patch of the body's surface (picked by where it is
# on the rig), lifted off it and given thickness, and keeps the body's skin weights, so it fits and moves with him ----------
def region(pred):
    """faces of the body whose every vertex passes pred(p, n) (p, n in the rig's frame)"""
    me = body.data
    ok = [pred(TH(v.co), TH(v.normal)) for v in me.vertices]
    return [f.index for f in me.polygons if all(ok[i] for i in f.vertices)]
J3 = {k: (v.x, v.y, v.z) for k, v in G.items()}
def near(p, j, r): q = G[j]; return (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2 < r * r
def along(p, a, b):   # how far p lies along the bone a -> b (0 at a, 1 at b) and how far off its line
    A, Bv = G[a], G[b]; d = Bv - A; t = (p - A).dot(d) / d.length_squared
    return t, (p - (A + d * t)).length
_shell = {}
def shell(lift, thick):
    """the whole body lifted off its skin by `lift` and given `thick`ness: what every plate is cut out of"""
    k = (lift, thick)
    if k in _shell: return _shell[k]
    ob = body.copy(); ob.data = body.data.copy(); ob.name = f'shell{lift}'; scene.collection.objects.link(ob)
    for m in list(ob.modifiers): ob.modifiers.remove(m)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
    for v in bm.verts: v.co += v.normal * lift
    bm.to_mesh(ob.data); bm.free()
    sol = ob.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = thick; sol.offset = 1; sol.use_rim = True
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='sol')
    ob.hide_set(True); _shell[k] = ob
    return ob

def plate(name, outline, z=(-1, 1), lift=0.012, thick=0.016, mirror=False):
    """a plate: the body's shell cut by a prism, `outline` [(x, y)] in the rig's frame (front view), from z[0] to z[1]"""
    if mirror: outline = [(-x, y) for x, y in reversed(outline)]
    src = shell(lift, thick)
    ob = src.copy(); ob.data = src.data.copy(); ob.name = name; scene.collection.objects.link(ob); ob.hide_set(False)
    # the cutter
    cm = bpy.data.meshes.new(name + '_cut'); bm = bmesh.new()
    lo = [bm.verts.new(B(Vector((x, y, z[0])))) for x, y in outline]; hi = [bm.verts.new(B(Vector((x, y, z[1])))) for x, y in outline]
    n = len(outline)
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for i in range(n): bm.faces.new([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(cm); bm.free()
    cut = bpy.data.objects.new(name + '_cut', cm); scene.collection.objects.link(cut)
    # (the shell crosses itself where limbs touch: the exact solver with self-intersection handles that; the fast
    # one is the fallback)
    keep = ob.data.copy()
    for solver in ('EXACT', 'FLOAT'):
        bo = ob.modifiers.new('cut', 'BOOLEAN'); bo.operation = 'INTERSECT'; bo.object = cut; bo.solver = solver
        if solver == 'EXACT': bo.use_self = True
        bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='cut')
        if ob.data.polygons: break
        ob.data = keep.copy()
    bpy.data.objects.remove(cut)
    if not ob.data.polygons: print('GEAR empty', name); bpy.data.objects.remove(ob); return None
    arm = ob.modifiers.new('rig', 'ARMATURE'); arm.object = rig; ob.parent = rig
    return ob

GEAR = []
def both(fn):
    for side, m in (('R', False), ('L', True)): GEAR.append(fn(side, m))
def mando_gear():
    ch, sh = G['chest'].y, G['shR']
    # the pecs: two shaped plates over the upper chest, a gap down the sternum
    both(lambda s, m: plate(f'mando__beskar__pec{s}', [(0.02, ch + 0.08), (0.17, ch + 0.1), (0.2, ch + 0.22), (0.15, ch + 0.32), (0.02, ch + 0.3)], (0.0, 0.4), mirror=m))
    both(lambda s, m: plate(f'mando__{"accent" if s == "R" else "beskar"}__pauldron{s}', [(0.17, sh.y - 0.08), (0.36, sh.y - 0.1), (0.36, sh.y + 0.15), (0.2, sh.y + 0.15)], (-0.3, 0.3), 0.02, 0.02, m))
    both(lambda s, m: plate(f'mando__beskar2__thigh{s}', [(0.04, 1.0), (0.2, 1.0), (0.2, 0.78), (0.12, 0.7), (0.04, 0.78)], (0.0, 0.4), mirror=m))
    both(lambda s, m: plate(f'mando__beskar__knee{s}', [(0.04, 0.64), (0.18, 0.64), (0.18, 0.56), (0.11, 0.5), (0.04, 0.56)], (0.02, 0.4), 0.016, 0.016, m))
    both(lambda s, m: plate(f'mando__beskar2__shin{s}', [(0.02, 0.47), (0.22, 0.47), (0.2, 0.2), (0.03, 0.2)], (-0.4, 0.4), mirror=m))
    both(lambda s, m: plate(f'mando__beskar2__bracer{s}', [(0.18, 1.5), (0.45, 1.5), (0.45, 1.28), (0.18, 1.28)], (-0.4, 0.4), mirror=m))
    GEAR.append(plate('mando__beskar2__abs', [(-0.1, 1.38), (0.1, 1.38), (0.11, 1.56), (-0.11, 1.56)], (0.02, 0.4)))
    GEAR.append(plate('mando__beskar2__back', [(-0.15, 1.6), (0.15, 1.6), (0.13, 1.86), (-0.13, 1.86)], (-0.4, -0.02)))
    GEAR.append(plate('mando__strap__belt', [(-0.3, 1.17), (0.3, 1.17), (0.3, 1.25), (-0.3, 1.25)], (-0.4, 0.4), 0.008, 0.02))
import os
if os.environ.get('GEAR'): mando_gear()   # (outfits come later: off for now)
GEAR = [g for g in GEAR if g]
for o in _shell.values(): bpy.data.objects.remove(o)

print('BODY', len(body.data.vertices), 'verts', len(body.data.polygons), 'faces; scale', round(S, 4))
for o in scene.objects: o.select_set(o in [body, rig] + GEAR)
print('GEAR', [g.name for g in GEAR])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False,
                          export_vertex_color='NONE', export_materials='NONE', export_skins=True, export_animations=False, export_yup=True)
print('BODY ->', OUT)
