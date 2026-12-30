"""The light body for moving pictures: the same joints and weights as the round he was made from, with his light skin, its picture and his light shorts.
python dump_light.py <body.npz of that round (dump_c.py)> <folder light.py wrote> <out.npz>"""
import bpy, json, sys
import numpy as np
src, d, out = sys.argv[1:4]; z = dict(np.load(src, allow_pickle=True)); m, s = np.load(f'{d}/mesh.npz'), np.load(f'{d}/sheet.npz')
bpy.context.preferences.filepaths.use_scripts_auto_execute = False; bpy.ops.wm.open_mainfile(filepath=f'{d}/light.blend', use_scripts=False); S, F, at = [], [], 0
for o in sorted((o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('shorts')), key=lambda o: o.name):
    n = len(o.data.vertices); P = np.empty(n * 3); o.data.vertices.foreach_get('co', P); w = np.array(o.matrix_world); S.append(P.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]); F += [[v + at for v in f.vertices] for f in o.data.polygons]; at += n
    if o.name == 'shorts': z['cloth'] = sum(len(f) - 2 for f in F)      # the triangles after these are the bands
z['shorts'], z['shortsF'] = np.concatenate(S), np.array(json.dumps(F))
bpy.data.objects['skeleton'].data.pose_position = 'REST'; bpy.context.view_layer.update()
z['eyes'] = np.array(json.dumps([(n, *(lambda m, w: ([(np.array(w) @ np.r_[np.array(v.co), 1])[:3].tolist() for v in m.vertices], [list(f.vertices) for f in m.polygons]))(bpy.data.objects[n].data, bpy.data.objects[n].matrix_world)) for n, _, _ in json.loads(str(z['eyes']))]))
# one point for each place on the sheet, so that a point on a seam is there twice
T = s['T']; V = m['F'][T]; uv = s['uv'][T]; key = np.c_[V.ravel(), np.round(uv.reshape(-1, 2) * 65536).astype(int), s['S'].ravel() > 0]; _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True); back = back.ravel(); mean = lambda A: (lambda B: B / np.linalg.norm(B, axis=1, keepdims=True))(np.stack([np.bincount(back, A.reshape(-1, 3)[:, i]) for i in range(3)], 1))
for k in ('light', 'lightT', 'N2'): z.pop(k)
z |= dict(skin=m['X'][V.ravel()[first]].astype('f4'), skinN=mean(s['N']).astype('f4'), skinT=back.reshape(-1, 3).astype('i4'), skinUV=uv.reshape(-1, 2)[first].astype('f4'), skinTan=np.c_[mean(s['Tan']), s['S'].ravel()[first]].astype('f4'), skinOne=m['one'][V.ravel()[first]].astype('i4'), picture=np.frombuffer(open(f'{d}/light-normal.png', 'rb').read(), 'u1'))
np.savez_compressed(out, **z); import os; print(out, os.path.getsize(out) // 1024, 'KB;', len(first), 'points,', len(T), 'triangles; shorts', len(z['shorts']), 'points,', sum(len(f) - 2 for f in F), 'triangles')
