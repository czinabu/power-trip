# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE NPCS' OUTFITS: the heroes' own armour (hero-trooper.glb, hero-mando.glb) cut down for a crowd and refitted onto the
# trooper body every NPC is built on (src/enemies/mesh.js), as src/enemies/npc.glb.
#   python3 tools/blender/npc.py        (needs the bpy module; about twenty seconds)
# For each SET below it takes the pieces named, thins them (`keep`: the share of triangles kept, the flattest go first),
# lays the paint films back on the thinned plates, drops the bodysuit nobody can see under the armour, moves everything
# from the hero rig's joints to the NPC's, and files it as set__colour key__piece__part.
#   colour key   a material of the NPC kit (src/enemies/kit.js NPC_MATERIALS: armor and armor2 are the unit's own colours)
#   part         what the game asks for by name (src/enemies/outfit.js): 'base' always, the rest are options
# Rerun it after changing a hero's outfit that is listed here.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
OUT = os.path.join(HERE, '../../src/enemies/npc.glb')

# ---------- the NPC's joints, arms hanging straight (src/enemies/mesh.js LEG_E, WAIST; the widths: outfit.js) ----------
SHX, HIPX = 0.29, 0.125
NPC = {'body': (0, 0, 0), 'chest': (0, 1.06, 0), 'head': (0, 1.96, 0)}
for s, x in SIDES:
    NPC.update({f'thigh{s}': (x * HIPX, 0.94, 0), f'shin{s}': (x * HIPX, 0.46, 0), f'foot{s}': (x * HIPX, 0.10, 0),
                f'arm{s}': (x * SHX, 1.74, 0), f'fore{s}': (x * SHX, 1.33, 0), f'hand{s}': (x * SHX, 0.95, 0)})
NPC = {k: Vector(v) for k, v in NPC.items()}
GIRTH = {'arm': 1.1, 'fore': 1.1, 'hand': 1.1, 'thigh': 0.93, 'shin': 0.93, 'foot': 1.0}      # (the legs under the trunk's scale: at it, the plates read bulky)
LEGS = {'clone': 0.92}                # a set's legs, times that again (the clones' thigh and shin plates are deep shells)
TRIM = [1.0]
WIDE, DEEP = 1.12, 1.08          # the trunk, across and front to back
HEAD = 1.0

# each hero joint: the NPC joints that carry it, and by how much (the helper joints share a bend: deform.py)
def carriers(j):
    if j in ('hips', 'torso'): return {'body': 1} if j == 'hips' else {'chest': 1}
    if j in ('chest', 'head'): return {j: 1}
    if j in ('jaw', 'browL', 'browR', 'lidL', 'lidR'): return {'head': 1}
    s, k = j[3], j[4:].lstrip('.')
    if j.startswith('leg'): return {'hip': {f'thigh{s}': 1}, 'hpm': {f'thigh{s}': .5, 'body': .5}, 'knee': {f'shin{s}': 1}, 'knm': {f'thigh{s}': .5, f'shin{s}': .5}, 'ank': {f'foot{s}': 1}}[k]
    if k in ('sh', 'up1', 'up2'): return {f'arm{s}': 1}
    if k == 'shm': return {'chest': .5, f'arm{s}': .5}
    if k == 'elm': return {f'arm{s}': .5, f'fore{s}': .5}
    if k in ('el', 'tw1', 'tw2'): return {f'fore{s}': 1}
    return {f'hand{s}': 1}

def fitter(n):
    """where NPC joint n puts a point of the hero at rest"""
    J = lambda a: JOINT[a] if a in JOINT else JOINT[a.replace('.', '')]
    if n in ('body', 'chest'):
        def trunk(p):       # (one map for both, so the waist never steps: hips 1.06 -> 0.94, shoulders 1.87 -> 1.74, neck 2.03 -> 1.96)
            y = p.y - 0.12 if p.y < 1.25 else lerp(1.13, 1.74, (p.y - 1.25) / 0.62) if p.y < 1.87 else 1.74 + (p.y - 1.87) * 1.3
            return Vector((p.x * WIDE, y, p.z * DEEP))
        return trunk
    if n == 'head': return lambda p: NPC['head'] + (p - J('head')) * HEAD + Vector((0, -0.02, 0))
    part, s = n[:-1], n[-1]
    a, b = {'thigh': ('hip', 'knee'), 'shin': ('knee', 'ank'), 'foot': ('ank', None), 'arm': ('sh', 'el'), 'fore': ('el', 'wr'), 'hand': ('wr', None)}[part]
    limb = 'leg' if part in ('thigh', 'shin', 'foot') else 'arm'
    A = J(f'{limb}{s}.{a}')
    nxt = {'thigh': 'shin', 'shin': 'foot', 'arm': 'fore', 'fore': 'hand'}.get(part)
    d = (J(f'{limb}{s}.{b}') - A) if b else (J(f'arm{s}.wr') - J(f'arm{s}.el') if part == 'hand' else Vector((0, -1, 0)))
    turn = d.normalized().rotation_difference(Vector((0, -1, 0))).to_matrix()
    along = (NPC[n] - NPC[nxt + s]).length / d.length if nxt else (NPC[n].y / A.y if part == 'foot' else 1.1)
    def f(p):
        q = turn @ (p - A); g = GIRTH[part] * (TRIM[0] if part in ('thigh', 'shin') else 1)
        return NPC[n] + Vector((q.x * g, q.y * along, q.z * g))
    return f
FIT = {n: fitter(n) for n in NPC}
def refit(p, w):
    acc = {}
    for j, x in w.items():
        for n, k in carriers(j).items(): acc[n] = acc.get(n, 0) + x * k
    acc = top4(acc)
    return sum((FIT[n](p) * x for n, x in acc.items()), Vector()), acc

# ---------- the sets ----------
# (piece name, colour key, share kept[, part]) : a name ending in * takes L and R. film: a mark laid on the plates
SETS = {
    'clone': ('hero-trooper.glb', 'phase2', [
        ('shell', 'armor', .19, 'helmet'), ('brow', 'armor', .4, 'helmet'), ('breathers', 'armor', .5, 'helmet'), ('earcaps', 'black', .45, 'helmet'),
        ('fin', 'cloth', 1, 'helmet'), ('visorrimfilm', 'black', .8, 'helmet'), ('frownfilm', 'black', 1, 'helmet'), ('teethfilm', 'armor', 1, 'helmet'), ('jawslotsfilm', 'black', .6, 'helmet'), ('breathercoresfilm', 'black', .5, 'helmet'),
        ('chest', 'armor', .32), ('back', 'armor', .28), ('belly', 'armor', .3), ('belt', 'armor', .34), ('cod', 'armor', .3), ('seat', 'armor', .3), ('kidney', 'armor', .3),
        ('backpanel', 'armor', .4), ('strap', 'armor', .4), ('hipbox', 'armor2', 1), ('detonator', 'armor2', .6), ('chestlinesfilm', 'black', 1), ('bellylinesfilm', 'black', .6),
        ('bell*', 'cloth', .3), ('bicep*', 'armor', .3), ('gauntlet*', 'armor', .3),
        ('thigh*', 'armor', .28), ('knee*', 'armor', .32), ('greave*', 'armor', .28), ('shaft*', 'armor', .3), ('instep*', 'armor', .4), ('shoe*', 'armor', .32), ('sole*', 'black', .5),
        # the options: a sergeant's or captain's pauldron, a veteran's stripes, a comms pack
        ('pauldron@arms-captain', 'cloth', .4, 'pauldron'), ('stripesfilm', 'cloth', .7, 'stripes'), ('armbands*film', 'cloth', .6, 'stripes'), ('jaigfilm', 'cloth', 1, 'veteran'), ('browpaintfilm', 'cloth', 1, 'veteran'),
        ('rbox', 'armor2', 1, 'radio'), ('rface', 'black', 1, 'radio'), ('rwhip', 'metal', 1, 'radio'), ('rband', 'cloth', 1, 'radio'), ('rtip', 'cloth', .6, 'radio'),
        ('crest', 'cloth', .8, 'crest'), ('finder', 'black', 1, 'finder'), ('stalk', 'metal', 1, 'finder'), ('hinge', 'black', 1, 'finder'), ('chevronsfilm', 'cloth', 1, 'chevrons'),
        ('lensfilm', 'visor', .5, 'helmet'),
    ], .11),
    'mando': ('hero-mando.glb', 'tvisor', [
        ('bucket', 'armor', .36, 'helmet'), ('ear*', 'armor2', .5, 'helmet'), ('nape', 'armor2', .5, 'helmet'), ('stalk', 'metal', .4, 'helmet'), ('stalkjoint', 'armor2', .4, 'helmet'), ('glass', 'visor', .6, 'helmet'), ('keel', 'armor2', .5, 'helmet'),
        ('pec*', 'armor', .5), ('back', 'armor', .4), ('belly', 'armor2', .5), ('kidney', 'armor2', .4), ('panel', 'armor2', .5), ('heart', 'cloth', .5), ('lip*', 'armor2', .8), ('spine', 'armor2', .4),
        ('belt', 'leather', .4), ('buckle', 'metal', .4), ('sling', 'leather', .35), ('apron', 'leather', .6), ('pouch0', 'leather', .5), ('pouch1', 'leather', .5), ('pouch2', 'leather', .5), ('pouch3', 'leather', .5), ('pouch4', 'leather', .5),
        ('bell*', 'armor', .32), ('bellrim*', 'armor2', .6), ('gauntlet*', 'armor2', .4), ('gplate*', 'armor', .7), ('knuckle*', 'armor', .5), ('screen', 'cloth', .4), ('tube1', 'metal', .5), ('tube-1', 'metal', .5),
        ('cuisse*', 'armor', .5), ('cuisseridge*', 'armor2', .5), ('cop*', 'armor', .5), ('greave*', 'armor2', .4), ('boot*', 'boot', .5), ('toe*', 'metal', 1), ('sole*', 'black', .6), ('instep*', 'boot', .5), ('tieL0', 'leather', .4), ('tieR0', 'leather', .4), ('holster', 'leather', .5), ('drop', 'leather', .5),
        ('mando:body', 'suit', .16), ('neck', 'suit', .5),
    ], 0),
}
SLOT_OK = {'phase2': ('phase2',), 'tvisor': ('tvisor', 'pauldrons', 'cuirass', 'armored', 'standard')}

def load(file):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(MODEL, file)); got = {}
    for o in set(bpy.data.objects) - before:
        if o.type != 'MESH' or '__' not in o.name: continue
        n = o.name.split('__'); g = [v.name for v in o.vertex_groups]; c = o.data.color_attributes[0].data if o.data.color_attributes else None
        shade = [1.0] * len(o.data.vertices)
        if c:
            if len(c) == len(shade): shade = [x.color[0] * 2 for x in c]
            else:
                for l, x in zip(o.data.loops, c): shade[l.vertex_index] = x.color[0] * 2
        got.setdefault(n[2], []).append(dict(tag=n[3] if len(n) > 3 else '', v=[TH(o.matrix_world @ v.co) for v in o.data.vertices], f=[tuple(p.vertices) for p in o.data.polygons],
            w=[{g[x.group]: x.weight for x in v.groups if x.weight > 1e-4} for v in o.data.vertices], s=shade))
    for o in set(bpy.data.objects) - before: bpy.data.objects.remove(o)
    return got

def thin(q, keep):
    """fewer triangles, the weights and the paint carried along"""
    me = bpy.data.meshes.new('t'); me.from_pydata([B(p) for p in q['v']], [], q['f']); ob = bpy.data.objects.new('t', me); scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me)
    lay = bm.verts.layers.float_color.new('shade')
    bm.verts.ensure_lookup_table()
    for v, s in zip(bm.verts, q['s']): v[lay] = (s / 2, 0, 0, 1)
    bm.to_mesh(me); bm.free(); G = {}
    for i, w in enumerate(q['w']):
        for n, x in w.items():
            if n not in G: G[n] = ob.vertex_groups.new(name=n)
            G[n].add([i], x, 'REPLACE')
    # (welded first: the file keeps a vertex for every seam of the paint, and a seam would tear as it thins)
    m = ob.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-4
    if keep < 1: d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = keep; d.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); names = [g.name for g in ob.vertex_groups]
    c = em.color_attributes['shade'].data
    r = dict(tag=q['tag'], v=[TH(v.co) for v in em.vertices], f=[tuple(p.vertices) for p in em.polygons], s=[x.color[0] * 2 for x in c],
             w=[top4({names[x.group]: x.weight for x in v.groups if x.weight > 1e-4} or {'chest': 1}) for v in em.vertices])
    ev.to_mesh_clear(); bpy.data.objects.remove(ob); return r

def seen(q, plates):
    """the bodysuit's faces that show past the armour (and a margin round them, for when he bends)"""
    bvh = BVHTree.FromPolygons(*plates); P = q['v']; N = [Vector() for _ in P]
    for f in q['f']:
        n = (P[f[1]] - P[f[0]]).cross(P[f[2]] - P[f[0]])
        for i in f: N[i] += n
    show = {i for i, p in enumerate(P) if bvh.ray_cast(p - N[i].normalized() * 0.004, N[i].normalized(), 0.05)[0] is None}
    for _ in range(3): show |= {i for f in q['f'] if any(j in show for j in f) for i in f}
    f = [t for t in q['f'] if all(i in show for i in t)]; used = sorted({i for t in f for i in t}); at = {i: k for k, i in enumerate(used)}
    return dict(tag='', v=[P[i] for i in used], f=[tuple(at[i] for i in t) for t in f], w=[q['w'][i] for i in used], s=[q['s'][i] for i in used])

THIN = 0.7   # every keep share below 1, off the helmet, times this: the whole set's budget in one number
DONE = []
for name, (file, look, wanted, suit) in SETS.items():
    src = load(file); made = []; ok = SLOT_OK[look]; TRIM[0] = LEGS.get(name, 1.0)
    def pick(n):
        n, _, want = n.partition('@'); c = src.get(n.split(':')[-1])
        if not c: raise SystemExit(f'{file} has no piece {n}')
        if want: return next(q for q in c if want in q['tag'])
        return next((q for q in c if any(v in q['tag'] for v in ok)), c[0])
    for n, key, keep, *part in wanted:
        for s in ('L', 'R') if '*' in n else ('',):
            made.append((n.replace('*', s).split('@')[0].split(':')[-1], key, (part or ['base'])[0], thin(pick(n.replace('*', s)), keep * (THIN if keep < 1 and not part else 1))))
    solid = [q for m, k, p, q in made if 'film' not in m and k != 'suit' and p in ('base', 'helmet')]
    V, F = [], []
    for q in solid: k = len(V); V += q['v']; F += [tuple(i + k for i in f) for f in q['f']]
    if suit:      # the shared body under a set that has no suit of its own: no head, hands or feet
        keepv = [r[:4] not in ('hand', 'foot') and r != 'head' for r in BR]
        b = dict(tag='', v=[p.copy() for p in BP], f=[f for f in BF if all(keepv[i] for i in f)], w=BW, s=[1.0] * len(BP))
        made.append(('suit', 'suit', 'base', thin(seen(b, (V, F)), suit * 2)))
    made = [(m, k, p, thin(seen(q, (V, F)), 1)) if m == 'body' else (m, k, p, q) for m, k, p, q in made]
    bvh = BVHTree.FromPolygons(V, F)
    for m, key, part, q in made:
        if 'film' in m or m == 'glass':   # (paint: back onto the thinned plate, a little proud of it)
            for i, p in enumerate(q['v']):
                hit, nn, _, d = bvh.find_nearest(p)
                if hit is not None and d < 0.02:
                    o = p - hit; nn = nn if nn.dot(o) >= 0 or d < 0.004 else -nn
                    lift = max((p - hit).dot(nn), 0.0035 if key != 'visor' else 0.003); q['v'][i] = p + nn * (lift - (p - hit).dot(nn))
        fitted = [refit(p, w) for p, w in zip(q['v'], q['w'])]
        DONE.append((f'{name}__{key}__{m}__{part}', [p for p, _ in fitted], q['f'], [w for _, w in fitted], q['s']))
    n = {}
    for (nm, v, f, w, s) in DONE:
        if nm.startswith(name + '__'): k = nm.split('__')[3]; n[k] = n.get(k, 0) + sum(len(x) - 2 for x in f)
    print('SET', name, n)

# ---------- out ----------
arm = bpy.data.armatures.new('npc'); ao = bpy.data.objects.new('npc', arm); scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
for n, p in NPC.items(): b = arm.edit_bones.new(n); b.head = B(p); b.tail = B(p + Vector((0, 0.05, 0)))
bpy.ops.object.mode_set(mode='OBJECT'); objs = []
for nm, v, f, w, s in DONE:
    me = bpy.data.meshes.new(nm); me.from_pydata([B(p) for p in v], [], f)
    c = me.color_attributes.new('shade', 'FLOAT_COLOR', 'POINT')
    for x, k in zip(c.data, s): x.color = (clamp(k / 2), 0.5, 0.5, 1)
    me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    ob = bpy.data.objects.new(nm, me); scene.collection.objects.link(ob); G = {}
    for i, ww in enumerate(w):
        for n, x in ww.items():
            if n not in G: G[n] = ob.vertex_groups.new(name=n)
            G[n].add([i], x, 'REPLACE')
    ob.parent = ao; ob.modifiers.new('rig', 'ARMATURE').object = ao; objs.append(ob)
for o in scene.objects: o.select_set(o in objs or o is ao)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False, export_vertex_color='ACTIVE',
                          export_materials='NONE', export_skins=True, export_animations=False, export_yup=True)
pack(OUT)
print('NPC', len(objs), 'pieces', sum(len(x[2]) for x in DONE), 'faces ->', os.path.getsize(OUT) // 1024, 'KB')
