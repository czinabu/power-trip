"""THE MODEL: her finished skin, given to the net itself. A cage of 10,582 points with her joints and their shares, the fine shape kept in the net's own three finer levels,
standing in the lab's stance, in shorts and top, which go with her joints. The modelling pose is never lost: the armature's Rest Position is it.
WOMAN_WORK=<folder> python -I model.py        w_source.blend, her.npz, her_joints.json, finished.npz, dressed.npz -> her-round-1.blend (the recipe's name)
finished.npz: P her skin at the finest level in the modelling pose, W the cage's shares, names the joints they belong to, under: how far inside her clothes each point of the cage lies, m"""
import bpy, bmesh, json, os, sys, time
import numpy as np
from mathutils import Matrix
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]
import her, pose, define_c
from work import NAME, STANCE, at, read
BODY = 'GEO-body_female_realistic'

def mesh(name, P, F):
    me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], [tuple(int(v) for v in f if v >= 0) for f in F]); me.shade_smooth(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def clay(name, g):
    m = bpy.data.materials.new(name); m.diffuse_color = (g, g, g, 1); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (g, g, g, 1); p.inputs['Roughness'].default_value = .65; return m

def lighter(o, keep=.2):
    """The clothes in fewer triangles, their borders left as they are so that no seam opens."""
    b = bmesh.new(); b.from_mesh(o.data); inner = [v.index for v in b.verts if not v.is_boundary]; b.free()
    if len(inner) < 100: return
    o.vertex_groups.new(name='inner').add(inner, 1, 'REPLACE'); m = o.modifiers.new('lighter', 'DECIMATE'); m.ratio = keep; m.vertex_group = 'inner'; m.vertex_group_factor = 1000; bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; o.vertex_groups.clear(); me.shade_smooth()

def follow(o, rig, V, W, names):
    """Lets a piece of clothing go with the joints. It is cut for the stance, so its points are first taken back to the modelling pose; in the stance it lies exactly as it was cut."""
    M = np.array([rig.pose.bones[n].matrix @ rig.pose.bones[n].bone.matrix_local.inverted() for n in names]); at = lambda W, V: np.einsum('ij,jkl,il->ik', W, M[:, :3], np.c_[V, np.ones(len(V))]); S = at(W, V)
    P = np.empty((len(o.data.vertices), 3)); o.data.vertices.foreach_get('co', P.ravel()); P = P - np.array(rig.location); w = np.zeros((len(P), len(names))); arm = W[:, [n.split('.')[0].rstrip('123') in ('upperarm', 'forearm', 'hand', 'thumb', *pose.FINGERS) for n in names]].sum(1)
    for side in (-1, 1):                        # a leg of the shorts never listens to the other leg, and nothing listens to an arm that hangs beside it
        i = np.flatnonzero(P[:, 0] * side >= 0 if side > 0 else P[:, 0] < 0); own = np.flatnonzero((S[:, 0] * side > -.004) & (arm < .35)); d, k = cKDTree(S[own]).query(P[i], 8); q = 1 / (d ** 2 + 1e-6); w[i] = np.einsum('ij,ijk->ik', q / q.sum(1, keepdims=True), W[own[k]])
    w[w < .004] = 0; w /= w.sum(1, keepdims=True); A = np.einsum('ij,jkl->ikl', w, M[:, :3]); rest = np.linalg.solve(A[:, :, :3], (P - A[:, :, 3])[..., None])[..., 0]; o.data.vertices.foreach_set('co', rest.ravel()); o.data.update()
    for j, n in enumerate(names):
        on = np.flatnonzero(w[:, j]); g = o.vertex_groups.new(name=n) if len(on) else None; [g.add([int(v)], float(w[v, j]), 'REPLACE') for v in on]
    o.parent = rig; a = o.modifiers.new('Armature', 'ARMATURE'); a.object = rig; bpy.context.view_layer.update(); return off(pose.baked(o)[0], P + np.array(rig.location))

def off(A, B): d = np.linalg.norm(A - B, axis=1); return f'{1000 * np.sqrt((d ** 2).mean()):.2f} mm typical, {1000 * np.quantile(d, .999):.2f} mm at the worst thousandth, {1000 * d.max():.1f} most'

if __name__ == '__main__':
    t = time.time(); out = at(NAME + '.blend'); bpy.context.preferences.filepaths.use_scripts_auto_execute = False; bpy.ops.wm.open_mainfile(filepath=at('w_source.blend'), use_scripts=False)
    body = bpy.data.objects[BODY]; eyes = [bpy.data.objects[f'{BODY}.eye.{s}'] for s in 'LR']; Z, G, C = (np.load(at(n + '.npz')) for n in ('her', 'finished', 'dressed')); J = {n: np.array(p) for n, p in read('her_joints.json').items()}; st = read(STANCE); I = Matrix.Identity(4)
    for o in [body, *eyes]: o.parent = None; o.matrix_world = I
    det = next(m for m in body.modifiers if m.type == 'MULTIRES'); det.name = 'Multires'; V = body.data.vertices; assert len(V) == len(Z['V']); V.foreach_set('co', Z['V'].ravel()); body.data.update()
    for e, s in zip(eyes, 'LR'):
        for m in list(e.modifiers): e.modifiers.remove(m)
        n = e.name; me = e.data; new = mesh(n + '.new', Z['eye' + s], Z['eyeQ' + s]); bpy.data.objects.remove(e); new.name = n
    eyes = [bpy.data.objects[f'{BODY}.eye.{s}'] for s in 'LR']
    P = G['P']; det.levels = det.sculpt_levels = det.render_levels = 3; define_c.write_back(body, P); print('written into the net:', off(define_c.fine(body, 3)[0], P), round(time.time() - t, 1), 's')
    # joints and shares: the ones that were measured, not Blender's guess
    B = pose.bones(J); rig = pose.build(J); W, names = G['W'], json.loads(str(G['names'])); body.vertex_groups.clear()
    for j, n in enumerate(names):
        g = body.vertex_groups.new(name=n); on = np.flatnonzero(W[:, j] > 1e-4); [g.add([int(v)], float(W[v, j]), 'REPLACE') for v in on]
    body.vertex_groups.new(name='under clothes').add(np.flatnonzero(G['under'] > .012).tolist(), 1, 'REPLACE')          # no joint: the skin that no picture or preview needs
    body.parent = rig; arm = body.modifiers.new('Armature', 'ARMATURE'); arm.object = rig; body.modifiers.move(len(body.modifiers) - 1, 0)
    for e in eyes: g = e.vertex_groups.new(name='head'); g.add(list(range(len(e.data.vertices))), 1, 'REPLACE'); e.parent = rig; a = e.modifiers.new('Armature', 'ARMATURE'); a.object = rig
    R, X = her.stand(B, st); bpy.context.view_layer.update()
    for n, h, tl, p in B:                       # parents first, as pose.bones gives them
        b = rig.pose.bones[n]; b.matrix = Matrix.Translation(X[n].tolist()) @ (Matrix(R[n].tolist()) @ b.bone.matrix_local.to_3x3()).to_4x4(); bpy.context.view_layer.update()
    S, F = pose.baked(body); lo = S[:, 2].min(); rig.location.z = -lo; bpy.context.view_layer.update(); S, F = pose.baked(body); print('stands', round(float(np.ptp(S[:, 2])), 4), 'm; against the pictures\' own points:', off(S, C['P0']))
    skin, cloth, band = clay('clay', .3), clay('cloth', .06), clay('band', .035)
    for o in [body, *eyes]: o.data.materials.clear(); o.data.materials.append(skin)
    parts = json.loads(str(C['parts']))
    for i, n in enumerate(parts):
        if n.startswith('shorts'): o = mesh(n, C[f'P{i}'], C[f'F{i}']); was = len(o.data.polygons); lighter(o); o.data.materials.append(band if ' band' in n else cloth); print(n, was, '->', len(o.data.polygons), 'faces; goes with the joints, in the stance off by', follow(o, rig, Z['V'], W, names))
    note = bpy.data.texts.new('READ ME'); note.write("Blender Studio Human Base Meshes 1.4.1, 'Body Female - Realistic', Dan Ulrich, CC0, changed in every size and given her muscles by the scripts in tools/character-lab/woman.\nThe joints are the man's, carried over point for point. Rest Position is the modelling pose. The shorts and the top are cut for the stance she stands in and go with her joints.\n")
    det.levels = 2; det.render_levels = 3; bpy.ops.wm.save_as_mainfile(filepath=out, compress=True); print(os.path.getsize(out) // 1000, 'kB', round(time.time() - t, 1), 's')
