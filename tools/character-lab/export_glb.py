"""A body as it stands, in clay, as one plain GLB to look at in any viewer. No joints, no textures: a preview, not a game file.
python -I export_glb.py <body.blend> <out.glb> [detail level, 1]"""
import bpy, sys
src, out = sys.argv[1:3]; lv = int(sys.argv[3]) if len(sys.argv) > 3 else 1
bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
for o in bpy.data.objects:
    for m in getattr(o, 'modifiers', []):
        if m.type in ('MULTIRES', 'SUBSURF'): m.levels = min(lv, getattr(m, 'total_levels', lv))
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); new = []
def clay(n, g):
    m = bpy.data.materials.new(n); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (g, g, g, 1); p.inputs['Roughness'].default_value = .65; return m
skin, cloth, belt = clay('clay', .3), clay('cloth', .06), clay('band', .035)
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); me.materials.clear(); me.materials.append(belt if o.name.startswith('shorts band') else cloth if o.name.startswith('shorts') else skin); me.shade_smooth(); new.append((o.name, me))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for n, me in new: bpy.context.scene.collection.objects.link(bpy.data.objects.new(n, me))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True)
print('triangles', sum(sum(len(p.vertices) - 2 for p in me.polygons) for _, me in new))
