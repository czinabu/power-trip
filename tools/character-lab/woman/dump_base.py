"""The man and the woman as Blender Studio made them, as plain numbers, each scaled to a height: points and squares of every level of detail,
the marked parts, the eyes. The two are the same net point for point, so whatever is known of him (joints, shares, cuts) can be carried to her.
python -I dump_base.py <source.blend> <male|female> <height in metres> <out.npz>"""
import bpy, sys
import numpy as np
src, who, H, out = sys.argv[1:5]; H = float(H)
bpy.context.preferences.filepaths.use_scripts_auto_execute = False; bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
o = bpy.data.objects[f'GEO-body_{who}_realistic']; m = o.modifiers[0]; R = {}
def points(o):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); W = np.array(o.matrix_world); P = P.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]
    Q = np.array([tuple(p.vertices) if len(p.vertices) == 4 else (*p.vertices, -1) for p in me.polygons]); e.to_mesh_clear(); return P, Q
me = o.data; W = np.array(o.matrix_world); V = np.array([v.co[:] for v in me.vertices]) @ W[:3, :3].T + W[:3, 3]; F = np.array([tuple(p.vertices) if len(p.vertices) == 4 else (*p.vertices, -1) for p in me.polygons]); fs = np.array([a.value for a in me.attributes['.sculpt_face_set'].data])
uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv)
for l in (1, 2, 3): m.show_viewport = True; m.levels = l; bpy.context.view_layer.update(); R[f'P{l}'], R[f'Q{l}'] = points(o)
lo, hi = R['P3'][:, 2].min(), R['P3'][:, 2].max(); k = H / (hi - lo); fit = lambda P: (P - [0, 0, lo]) * k
R |= {f'P{l}': fit(R[f'P{l}']) for l in (1, 2, 3)}; R |= dict(V=fit(V), F=F, sets=fs, uv=uv.reshape(-1, 2), H=H, scale=k)
for s in 'LR': P, Q = points(bpy.data.objects[f'{o.name}.eye.{s}']); R[f'eye{s}'], R[f'eyeQ{s}'] = fit(P), Q
np.savez(out, **R); print(who, 'scaled by', round(k, 4), {k: v.shape for k, v in R.items() if hasattr(v, 'shape')})
