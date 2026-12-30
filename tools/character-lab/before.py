"""THE BODY WE ARE REPLACING: PR 1186's, taken out of its game file and stood in the same clay, light and stance, for comparison only.
Its own joints and weights carry it there, helper joints included, so nothing here can make it look worse than it is. That file has no
head (the game puts the Jedi's on), so the Jedi's bald head is set on it, sized and placed as the game does (model/proportion.js).
python -I before.py <hero-body-new.glb> <hero-jedi.glb> <out.blend>"""
import bpy, sys, os, json
import numpy as np
from mathutils import Vector, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pose
bodyf, headf, out = sys.argv[1:4]; H = 1.85
bpy.ops.wm.read_factory_settings(use_empty=True)
def pts(o): return np.array([o.matrix_world @ v.co for v in o.data.vertices])
def mesh(name, P, F):
    m = bpy.data.meshes.new(name); m.from_pydata(P.tolist(), [], F); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    import bmesh; b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); b.to_mesh(m); b.free(); m.shade_smooth(); return o
# his head
bpy.ops.import_scene.gltf(filepath=headf); parts = []
for o in [o for o in bpy.data.objects if o.name in ('jedi__skin__body', 'jedi__sclera__eyeL', 'jedi__sclera__eyeR', 'jedi__skin__lidL', 'jedi__skin__lidR', 'jedi__skin__maw')]:
    P = pts(o); P = np.stack([P[:, 0] * .97, P[:, 1] * .97, 1.99 + (P[:, 2] - 1.99) * .97 - .02], 1); F = [tuple(p.vertices) for p in o.data.polygons]
    P[:, 1] -= .030 * np.clip((1.985 - P[:, 2]) / .06, 0, 1)          # his neck is led onto the body's, which leans further forward (the game hides the step)
    if o.name == 'jedi__skin__body': F = [f for f in F if min(P[i][2] for i in f) > 1.87]; skull = P[np.unique([i for f in F for i in f])]
    parts.append((P, F))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
# his body, on its own rig
bpy.ops.import_scene.gltf(filepath=bodyf); rig = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
h = {b.name.replace('.001', ''): Vector(rig.matrix_world @ b.bone.head_local) for b in rig.pose.bones}
R, T = {n: Quaternion() for n in h}, {n: h[n].copy() for n in h}; S = pose.STANCE; half = lambda a, b: a.slerp(b, .5)
way = lambda k, m: Vector((S[k][0] * m, S[k][1], S[k][2])).normalized()
at = lambda n, p: T[p] + R[p] @ (h[n] - h[p])
for n, p, k in (('hips', None, 'hips'), ('torso', 'hips', 'spine'), ('chest', 'torso', 'chest'), ('head', 'chest', 'head'), ('wsm', 'hips', 'hips'), ('spm', 'hips', 'spine'), ('chm', 'torso', 'chest'), ('nkm', 'chest', 'neck')):
    R[n] = Quaternion((1, 0, 0), -pose.D(pose.LEAN[k])); T[n] = at(n, p) if p else h[n]
for s, m in (('R', 1), ('L', -1)):
    a, l = f'arm{s}.', f'leg{s}.'; c = Quaternion((0, 1, 0), pose.D(pose.CLAVICLE_DROP) * m) @ R['chest']; T[a + 'clv'] = at(a + 'clv', 'chest'); R[a + 'clv'] = c; T[a + 'sh'] = at(a + 'sh', a + 'clv')
    for n, k, nx, q in ((a + 'sh', 'upperarm', a + 'el', c), (a + 'el', 'forearm', a + 'wr', None), (a + 'wr', 'hand', a + 'f3.1', None)):
        q = q or R[prev]; R[n] = (q @ (h[nx] - h[n])).rotation_difference(way(k, m)) @ q; prev = n
        if k != 'hand': T[nx] = at(nx, n)
    for n in h:
        if n.startswith(a + 'f'): R[n] = R[a + 'wr']; T[n] = at(n, a + 'wr')      # his hand is modelled half closed already
    for n in ('up1', 'up2', 'shm'): T[a + n] = T[a + 'sh']; R[a + n] = R[a + 'sh'] if n != 'shm' else half(R['chest'], R[a + 'sh'])
    for n in ('tw1', 'tw2'): T[a + n] = T[a + 'el']; R[a + n] = R[a + 'el']
    T[a + 'elm'] = T[a + 'el']; R[a + 'elm'] = half(R[a + 'sh'], R[a + 'el'])
    for n, k, nx in ((l + 'hip', 'thigh', l + 'knee'), (l + 'knee', 'shin', l + 'ank')):
        q = R['hips'] if k == 'thigh' else R[l + 'hip']; T[l + 'hip'] = at(l + 'hip', 'hips'); R[n] = (q @ (h[nx] - h[n])).rotation_difference(way(k, m)) @ q; T[nx] = at(nx, n)
    d = h[l + 'toe'] - h[l + 'ank']; R[l + 'ank'] = R[l + 'toe'] = Quaternion((0, 0, 1), (pose.D(pose.TOES_OUT) - np.arctan2(d.x * m, -d.y)) * m); T[l + 'toe'] = at(l + 'toe', l + 'ank')
    T[l + 'knm'] = T[l + 'knee']; R[l + 'knm'] = half(R[l + 'hip'], R[l + 'knee']); R[l + 'hpm'] = half(R['hips'], R[l + 'hip'])
fr = skull[(abs(skull[:, 0]) < .02) & (skull[:, 1] < -.08) & (skull[:, 2] < 2.05) & (skull[:, 2] > 1.955)]; chin = fr[np.argmin(fr[:, 2] + fr[:, 1] * .8)]
go = np.array(T['head'] - h['head']); parts = [(P + go, F) for P, F in parts]; skull = skull + go      # his head stays level and goes where his neck takes it
done = {}
for o in [o for o in bpy.data.objects if o.name.startswith('new__')]:
    P = pts(o); names = [g.name for g in o.vertex_groups]; X = np.zeros_like(P); W = np.zeros(len(P))
    for i, v in enumerate(o.data.vertices):
        for g in v.groups:
            n = names[g.group]; X[i] += g.weight * np.array(T[n] + R[n] @ (Vector(P[i]) - h[n])); W[i] += g.weight
    done[o.name] = (X / W[:, None], [tuple(p.vertices) for p in o.data.polygons])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
allP = np.concatenate([p for p, _ in done.values()] + [p[np.unique([i for f in F for i in f])] for p, F in parts]); lo, k = allP[:, 2].min(), H / np.ptp(allP[:, 2]); fit = lambda P: (P - [0, 0, lo]) * k
body = mesh('body', fit(done['new__skin'][0]), done['new__skin'][1]); shorts = mesh('shorts', fit(done['new__shorts'][0]), done['new__shorts'][1])
import bmesh
for i, (P, F) in enumerate(parts):
    o = mesh(f'head.{i}', fit(P), F); bm = bmesh.new(); bm.from_mesh(o.data); cut = fit(np.array([0, 0, 1.935]) + go)[2]       # a clean edge to his neck
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_inner=True); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth()
bpy.context.view_layer.update(); PP, FF, n = [], [], 0
for o in bpy.data.objects: P = pts(o); PP.append(P); FF += [tuple(i + n for i in p.vertices) for p in o.data.polygons]; n += len(P)
f = lambda v: [round(float(c), 4) for c in fit(np.array(v))]
J = {'upperarm.L': f(T['armR.sh']), 'hand.L': f(T['armR.wr']), 'shin.L>': f(T['legR.ank']), 'toes.L>': f(T['legR.toe'])}
tips = done['new__skin'][0]; tip = tips[(tips[:, 0] > .2) & (tips[:, 2] < 1.1) & (tips[:, 2] > .8)]; tip = f(tip[np.argmin(tip[:, 2])]); J.update({'middle3.L>': tip, 'ring3.L>': tip})
J['chin'] = f(chin + go); J['crotch'] = [float('nan')] * 3; J['pit'] = f(T['chest'] + R['chest'] @ (Vector((0, 0, 1.835)) - h['chest']))
np.savez_compressed(out.replace('.blend', '.npz'), P=np.concatenate(PP), F=np.array(FF, dtype=object), J=json.dumps(J)); bpy.ops.wm.save_as_mainfile(filepath=out); print(J)
