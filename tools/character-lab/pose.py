"""One simple set of joints and one relaxed stance for every candidate.
The stance is written as directions in space, not as turns from a rest pose, so bodies modelled with their arms out differently end up
standing the same way. The modelling pose is never lost: the armature's Rest Position is it.
Frames: metres, z up, facing -Y; .L is the man's own left, +x."""
import bpy, math
import numpy as np
from mathutils import Matrix, Vector, Quaternion

D = math.radians
# where each bone points in the stance: (outwards, backwards, up); found by laying outlines over the reference's (fit_stance.py), one stance between the best for A and the best for C
STANCE = dict(upperarm=(.28, .06, -1), forearm=(.10, -.34, -1), hand=(-.02, -.20, -1), thigh=(.09, -.035, -1), shin=(-.01, .118, -1))
LEAN = dict(hips=5.5, spine=5.5, chest=5.5, neck=2.5, head=0)      # degrees each part of the trunk is tipped back, in space
CLAVICLE_DROP = 3        # degrees, shoulders let down
THUMB_IN = 14            # degrees
TOES_OUT = 20            # degrees
CURL = dict(index=(14, 24, 14), middle=(20, 28, 16), ring=(26, 32, 18), pinky=(30, 34, 20))   # flexion at each knuckle
SPLAY = dict(index=3, middle=0, ring=-3, pinky=-7)
FINGERS = list(CURL)

def bones(J):
    """J: joint name -> point, for the left side and the middle. Gives (name, head, tail, parent) for the whole body."""
    B = [('hips', J['hips'], J['spine'], None), ('spine', J['spine'], J['chest'], 'hips'), ('chest', J['chest'], J['neck'], 'spine'),
         ('neck', J['neck'], J['head'], 'chest'), ('head', J['head'], J['crown'], 'neck')]
    for s, m in (('.L', 1), ('.R', -1)):
        f = lambda n: np.array(J[n]) * [m, 1, 1]
        B += [('clavicle' + s, f('clavicle'), f('shoulder'), 'chest'), ('upperarm' + s, f('shoulder'), f('elbow'), 'clavicle' + s),
              ('forearm' + s, f('elbow'), f('wrist'), 'upperarm' + s), ('hand' + s, f('wrist'), f('middle1'), 'forearm' + s),
              ('thigh' + s, f('hip'), f('knee'), 'hips'), ('shin' + s, f('knee'), f('ankle'), 'thigh' + s),
              ('foot' + s, f('ankle'), f('ball'), 'shin' + s), ('toes' + s, f('ball'), f('toe'), 'foot' + s)]
        for g in FINGERS + ['thumb']:
            for i in (1, 2, 3): B.append((f'{g}{i}{s}', f(f'{g}{i}'), f(f'{g}{i + 1}'), f'{g}{i - 1}{s}' if i > 1 else 'hand' + s))
    return B

def build(J):
    arm = bpy.data.armatures.new('skeleton'); o = bpy.data.objects.new('skeleton', arm)
    bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    for n, h, t, p in bones(J):
        b = arm.edit_bones.new(n); b.head, b.tail = Vector(h), Vector(t); b.parent = arm.edit_bones[p] if p else None
    bpy.ops.object.mode_set(mode='OBJECT'); o.show_in_front = True
    return o

def skin(body, rig):
    """Blender's own heat weights, from the bones."""
    for x in bpy.context.selected_objects: x.select_set(False)
    body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    bare = [v.index for v in body.data.vertices if not v.groups]
    at = [x.type for x in body.modifiers].index('ARMATURE')
    body.modifiers.move(at, 0)                    # the joints move the cage; the sculpted detail rides on it
    return bare

def stand(rig, stance=None):
    S = {**STANCE, **(stance or {})}; L = {**LEAN, **S.get('lean', {})}
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='POSE')
    pb = rig.pose.bones; rest = {b.name: b.bone.matrix_local.copy() for b in pb}
    d0 = {n: (b.bone.tail_local - b.bone.head_local).normalized() for n, b in pb.items()}
    turn = {}                                    # how far each bone is turned in space from its rest
    def put(n, q):
        turn[n] = q; b = pb[n]; p = b.parent
        head = (p.matrix @ rest[p.name].inverted() @ rest[n]).translation if p else rest[n].translation
        b.matrix = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ rest[n].to_3x3().to_4x4()
        bpy.context.view_layer.update()
    for n in ('hips', 'spine', 'chest', 'neck', 'head'): put(n, Quaternion((1, 0, 0), -D(L[n])))
    for s, m in (('.L', 1), ('.R', -1)):
        way = lambda k: Vector((S[k][0] * m, S[k][1], S[k][2])).normalized()
        put('clavicle' + s, Quaternion((0, 1, 0), D(CLAVICLE_DROP) * m) @ turn['chest'])
        for n in ('upperarm', 'forearm', 'hand'):      # each turns with the one above, then the shortest way to its own direction
            q = turn[pb[n + s].parent.name]; now = q @ d0[n + s]; put(n + s, now.rotation_difference(way(n)) @ q)
        # the palm: across the knuckles and along the hand
        h = turn['hand' + s]; along = h @ d0['hand' + s]
        across = h @ (pb['pinky1' + s].bone.head_local - pb['index1' + s].bone.head_local); across = (across - along * across.dot(along)).normalized()
        for g in FINGERS:
            curl = 0
            for i, c in enumerate(CURL[g]):
                curl += c; n = f'{g}{i + 1}{s}'; q = turn[pb[n].parent.name]
                fwd = Quaternion(across.cross(along), D(SPLAY[g]) * (1 if across.cross(along).cross(along).dot(across) < 0 else -1)) @ along
                # curling is towards the palm, which faces the thigh
                inward = Vector((-m, 0, 0)); palm = (inward - along * inward.dot(along)); palm = (palm - across * palm.dot(across)).normalized()
                to = fwd * math.cos(D(curl)) + palm * math.sin(D(curl)); put(n, (q @ d0[n]).rotation_difference(to) @ q)
        t = h @ d0['thumb1' + s]; put('thumb1' + s, Quaternion(t.cross(along).normalized(), D(THUMB_IN)) @ h)        # the thumb hangs in beside the hand
        for n in ('thumb2', 'thumb3'): put(n + s, turn[pb[n + s].parent.name])
        for n in ('thigh', 'shin'):
            q = turn[pb[n + s].parent.name]; put(n + s, (q @ d0[n + s]).rotation_difference(way(n)) @ q)
        f = d0['foot' + s]; yaw = math.atan2(f.x * m, -f.y)      # the sole stays flat: feet only turn about the upright
        q = Quaternion((0, 0, 1), (D(TOES_OUT) - yaw) * m); put('foot' + s, q); put('toes' + s, q)
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.context.view_layer.update()

def baked(o):
    """The object's points and faces as they stand now, modifiers and all, in world space."""
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m = e.to_mesh()
    P = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', P); M = np.array(o.matrix_world)
    P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; F = [tuple(p.vertices) for p in m.polygons]; e.to_mesh_clear()
    return P, F

def dress(body, rig, H):
    """New shorts on him as he stands now. -> his points and faces"""
    import shorts
    for o in [o for o in bpy.data.objects if o.name.startswith('shorts')]: bpy.data.objects.remove(o)
    arms = {g.index for g in body.vertex_groups if g.name.split('.')[0].rstrip('123') in ('forearm', 'hand', 'thumb', *FINGERS)}      # the shorts never pick these up
    near = np.array([sum(g.weight for g in v.groups if g.group in arms) for v in body.data.vertices]); det = next(m for m in body.modifiers if m.type in ('MULTIRES', 'SUBSURF'))
    P, F = baked(body); cage = [near[list(f.vertices)].mean() < .3 for f in body.data.polygons]; keep = np.repeat(cage, [len(f.vertices) * 4 ** (det.levels - 1) for f in body.data.polygons]); assert len(keep) == len(F), (len(keep), len(F))      # finer faces come in blocks, one per face of the cage
    hip = rig.matrix_world @ rig.pose.bones['thigh.L'].head
    print('shorts', [(o.name, len(o.data.vertices)) for o in shorts.make(P, F, keep, H, hip.x)]); return P, F

def finish(body, eyes, J, out, H, stance=None, note=''):
    """Joints, stance, exact height, shorts, saved. body: the cage with its detail modifier; eyes: meshes that follow the head."""
    rig = build(J); bare = skin(body, rig); print('points with no weight:', len(bare))
    for e in eyes:
        w = e.matrix_world.copy(); e.parent = rig; e.parent_type = 'BONE'; e.parent_bone = 'head'; bpy.context.view_layer.update(); e.matrix_world = w
    stand(rig)
    P, _ = baked(body); lo, hi = P[:, 2].min(), P[:, 2].max(); k = H / (hi - lo)
    rig.scale = (k, k, k); rig.location = (0, 0, -lo * k); bpy.context.view_layer.update()
    P, F = dress(body, rig, H)
    where = {b.name: [round(float(c), 4) for c in rig.matrix_world @ b.head] for b in rig.pose.bones}
    where |= {b.name + '>': [round(float(c), 4) for c in rig.matrix_world @ b.tail] for b in rig.pose.bones}
    import json; json.dump(where, open(out.replace('.blend', '-joints.json'), 'w'))
    for k, b in dict(chin='head', pit='chest', crotch='hips').items():      # marks for measuring, carried by the bone they sit on
        b = rig.pose.bones[b]; where[k] = [round(float(c), 4) for c in rig.matrix_world @ (b.matrix @ (b.bone.matrix_local.inverted() @ Vector(J[k])))]
    np.savez_compressed(out.replace('.blend', '.npz'), P=P, F=np.array(F, dtype=object), J=json.dumps(where))
    if note: bpy.data.texts.new('READ ME').write(note)
    bpy.ops.wm.save_as_mainfile(filepath=out)
