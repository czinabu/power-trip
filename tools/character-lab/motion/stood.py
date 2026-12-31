"""The jointed body in the approved stance, held by his own joints and weights, put back into a studio file: what a game would show, in the light he was approved in.
python stood.py <body.npz (dump_light.py)> <light.blend> <out.blend> [stance.json to write: every joint's turn in space from the modelling pose]"""
import bpy, json, sys
from rig_c import *
body, src, out, *js = sys.argv[1:]; bpy.context.preferences.filepaths.use_scripts_auto_execute = False; bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False); rig = bpy.data.objects['skeleton']; bpy.context.view_layer.update(); M = np.array(rig.matrix_world)
r = Rig(body); st = {b.name: [list((b.matrix.to_3x3() @ b.bone.matrix_local.to_3x3().inverted()).to_quaternion()), (M @ np.r_[np.array(b.head), 1])[:3].tolist()] for b in rig.pose.bones}
if js: json.dump(st, open(js[0], 'w'))
L = r.local({n: np.array([st[n][0]]) for n in r.main}); r.helpers(L); R, X = r.worlds(L, np.array([st['hips'][1]]))
def posed(P, W, N=False):
    k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= w.sum(1, keepdims=True); Q = np.stack([R[n][0] for n in r.names]); T = np.stack([X[n][0] for n in r.names]); H = np.stack([r.at(n) for n in r.names])      # four joints a point, as in a game
    return sum(w[:, i:i + 1] * (qrot(Q[k[:, i]], P - H[k[:, i]]) + T[k[:, i]]) for i in range(4))
def put(name, P, F, uv=None, mat=None):
    me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], np.asarray(F).tolist()); me.shade_smooth(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if uv is not None: u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', uv[np.asarray(F).ravel()].ravel().astype('f4')); me.materials.append(mat)
    return o
old = bpy.data.objects['light body']; mat = old.data.materials[0]; z = np.load(body, allow_pickle=True); i = z['skinOne']; keep = r.skin; P = posed(r.skin, r.skinW)
# points on a seam are there twice: one point again, so that he is smooth across it; the sheet stays split
_, a, b = np.unique(np.round(r.skin * 1e6).astype(int), axis=0, return_index=True, return_inverse=True); b = b.ravel(); F = b[r.skinT]; me = bpy.data.meshes.new('light body'); me.from_pydata(P[a].tolist(), [], F.tolist()); me.shade_smooth(); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', r.skinUV[r.skinT.ravel()].ravel().astype('f4')); me.materials.append(mat); bpy.data.objects.remove(old); o = bpy.data.objects.new('light body', me); bpy.context.scene.collection.objects.link(o)
at = 0; S = posed(r.shorts, r.shortsW); W0 = np.array(json.loads(str(z['shortsF'])), dtype=object)
for q in sorted((o for o in bpy.data.objects if o.name.startswith('shorts')), key=lambda o: (any(k in o.name for k in ('band', 'hem', 'edge')), o.name)):
    q.modifiers.clear(); n = len(q.data.vertices); w = np.linalg.inv(np.array(q.matrix_world)); q.data.vertices.foreach_set('co', (S[at:at + n] @ w[:3, :3].T + w[:3, 3]).ravel()); q.data.update(); at += n
bpy.ops.wm.save_as_mainfile(filepath=out); print(out, len(a), 'points of skin,', len(F), 'triangles; what the shorts cover is left out')
