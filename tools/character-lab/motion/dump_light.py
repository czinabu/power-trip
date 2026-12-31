"""The light body for moving pictures: the same joints and weights as the round he was made from, with his light skin, its picture and his light shorts.
python dump_light.py <body.npz of that round (dump_c.py)> <folder light.py wrote> <out.npz>"""
import bpy, json, sys
import numpy as np
src, d, out = sys.argv[1:4]; z = dict(np.load(src, allow_pickle=True)); m, s = np.load(f'{d}/mesh.npz'), np.load(f'{d}/sheet.npz')
bpy.context.preferences.filepaths.use_scripts_auto_execute = False; bpy.ops.wm.open_mainfile(filepath=f'{d}/light.blend', use_scripts=False); S, F, SN, HEM, at = [], [], [], [], 0; plain = lambda o: not any(k in o.name for k in ('band', 'hem', 'edge'))
for o in sorted((o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('shorts')), key=lambda o: (not plain(o), o.name)):
    n = len(o.data.vertices); P = np.empty(n * 3); o.data.vertices.foreach_get('co', P); w = np.array(o.matrix_world); S.append(P.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]); F += [[v + at for v in f.vertices] for f in o.data.polygons]; at += n
    if plain(o): z['cloth'] = sum(len(f) - 2 for f in F)      # the triangles after these are the bands
    if o.find_armature(): q = np.array([c.vector[:] for c in o.data.corner_normals]); v = np.array([l.vertex_index for l in o.data.loops]); SN.append(np.stack([np.bincount(v, q[:, i], n) for i in range(3)], 1) @ w[:3, :3].T)      # hers go with her joints and lie in the modelling pose already
    if SN and 'edge' in o.name: e = np.array([tuple(k.vertices) for k in o.data.edges]); HEM += [S[-1][e[:, 0]] * (1 - k) + S[-1][e[:, 1]] * k for k in np.arange(0, 1, .1)]
if SN: z['shortsN'] = np.concatenate(SN); z['shortsN'] /= np.linalg.norm(z['shortsN'], axis=1, keepdims=True)
z['shorts'], z['shortsF'] = np.concatenate(S), np.array(json.dumps(F))
bpy.data.objects['skeleton'].data.pose_position = 'REST'; bpy.context.view_layer.update()
z['eyes'] = np.array(json.dumps([(n, *(lambda m, w: ([(np.array(w) @ np.r_[np.array(v.co), 1])[:3].tolist() for v in m.vertices], [list(f.vertices) for f in m.polygons]))(bpy.data.objects[n].data, bpy.data.objects[n].matrix_world)) for n, _, _ in json.loads(str(z['eyes']))]))
# one point for each place on the sheet, so that a point on a seam is there twice
T = s['T']; V = m['F'][T]; uv = s['uv'][T]; key = np.c_[V.ravel(), np.round(uv.reshape(-1, 2) * 65536).astype(int), s['S'].ravel() > 0]; _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True); back = back.ravel(); mean = lambda A: (lambda B: B / np.linalg.norm(B, axis=1, keepdims=True))(np.stack([np.bincount(back, A.reshape(-1, 3)[:, i]) for i in range(3)], 1))
for k in ('light', 'lightT', 'N2'): z.pop(k)
z |= dict(skin=m['X'][V.ravel()[first]].astype('f4'), skinN=mean(s['N']).astype('f4'), skinT=back.reshape(-1, 3).astype('i4'), skinUV=uv.reshape(-1, 2)[first].astype('f4'), skinTan=np.c_[mean(s['Tan']), s['S'].ravel()[first]].astype('f4'), skinOne=m['one'][V.ravel()[first]].astype('i4'), picture=np.frombuffer(open(f'{d}/light-normal.png', 'rb').read(), 'u1'))
if SN:      # her skin under the clothes: triangles that lie beneath them whole are left out, but for a strip along each border, wider where the cloth stands off and one can look in beneath it (the straps over her collarbones); near a border the skin sinks in a little, so that it stays beneath when she moves
    from scipy.spatial import cKDTree
    C, f, X, t = z['shorts'], np.array([(q[0], q[k], q[k + 1]) for q in F for k in range(1, len(q) - 1)]), z['skin'].astype(float), z['skinT']; a, b = np.meshgrid(np.arange(9), np.arange(9)); on = a + b <= 8; bary = np.stack([a[on], b[on], 8 - a[on] - b[on]], 1) / 8
    dots, way = (np.einsum('kc,tcx->ktx', bary, A[f]).reshape(-1, 3) for A in (C, z['shortsN'])); near, rim = cKDTree(dots), cKDTree(np.concatenate(HEM))
    def inside(P, look=0): d, j = near.query(P); off = ((dots[j] - P) * way[j]).sum(1); return np.where((d < .02) & (off > 0), rim.query(P)[0] - look * off * (P[:, 2] > 1.2), 0)      # how far in from the garment's border, 0 outside it. look: less by so many times what the straps stand off there (not between her legs, where nobody looks in and the skin would come through)
    x = X[t]; z['skinShow'] = (inside(np.concatenate([x[:, 0], x[:, 1], x[:, 2], x.mean(1), (x[:, 0] + x[:, 1]) / 2, (x[:, 1] + x[:, 2]) / 2, (x[:, 2] + x[:, 0]) / 2]), 5).reshape(7, -1) < .004).any(0); k = np.clip((inside(X) - .001) / .008, 0, 1); z['skin'] = (X - z['skinN'] * (.003 * k * k * (3 - 2 * k))[:, None]).astype('f4'); print('skin left out beneath the clothes', (~z['skinShow']).sum(), 'triangles')
np.savez_compressed(out, **z); import os; print(out, os.path.getsize(out) // 1024, 'KB;', len(first), 'points,', len(T), 'triangles; shorts', len(z['shorts']), 'points,', sum(len(f) - 2 for f in F), 'triangles')
