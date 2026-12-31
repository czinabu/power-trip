"""Plain numbers -> a file studio.py can film: her skin, her eyes, what she wears.
python -I show.py <in.npz> <out.blend>      in: 'parts' (json list of names), and for each part i: P<i>, F<i> (triangles or squares)"""
import bpy, json, sys
import numpy as np
src, out = sys.argv[1:3]; z = np.load(src); bpy.ops.wm.read_factory_settings(use_empty=True)
for i, n in enumerate(json.loads(str(z['parts']))):
    P, F = z[f'P{i}'].astype('f4'), z[f'F{i}']; me = bpy.data.meshes.new(n); k = F.shape[1]; good = np.ones(len(F), bool) if k == 3 or (F >= 0).all() else (F >= 0).all(1); G = F[good]; T = F[~good][:, :3]
    loops = np.r_[G.ravel(), T.ravel()]; start = np.r_[np.arange(len(G)) * k, len(G) * k + np.arange(len(T)) * 3]; me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops.astype('i4')); me.polygons.add(len(start)); me.polygons.foreach_set('loop_start', start.astype('i4')); me.update(calc_edges=True); me.validate(); me.shade_smooth()
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(n, me))
bpy.ops.wm.save_as_mainfile(filepath=out, compress=False)
