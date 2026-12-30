"""The same surface in squares that run up and down and round about, as a weave does (Blender's own QuadriFlow).
python quads.py <in.npz: P, T> <out.npz: P, Q> <how many squares> [seed]"""
import sys, numpy as np, bpy
src, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); z = np.load(src); bpy.ops.wm.read_factory_settings(use_empty=True)
m = bpy.data.meshes.new('a'); m.from_pydata(z['P'].tolist(), [], z['T'].tolist()); m.update(); o = bpy.data.objects.new('a', m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
print(bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=False, use_preserve_sharp=False, use_preserve_boundary=True, smooth_normals=False, mode='FACES', target_faces=n, seed=int(sys.argv[4]) if len(sys.argv) > 4 else 0))
m = o.data; P = np.array([v.co[:] for v in m.vertices]); F = [list(f.vertices) for f in m.polygons]; Q = np.array([f if len(f) == 4 else f + [f[-1]] for f in F]); print(len(P), 'points', len(Q), 'squares', sum(len(f) != 4 for f in F), 'of them not square'); np.savez_compressed(out, P=P, Q=Q)
