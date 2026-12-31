"""A body as it stands, in clay, as one plain GLB to look at in any viewer. No joints, no textures: a preview, not a game file.
Skin that lies under her clothes (vertex group 'under clothes', her model has it) is left out.
python -I export_glb.py <body.blend> <out.glb> [detail level, 1]"""
import bpy, bmesh, sys
src, out = sys.argv[1:3]; lv = int(sys.argv[3]) if len(sys.argv) > 3 else 1
bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
for o in bpy.data.objects:
    for m in getattr(o, 'modifiers', []):
        if m.type in ('MULTIRES', 'SUBSURF'): m.levels = min(lv, getattr(m, 'total_levels', lv))
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); new = []
def clay(n, g):
    m = bpy.data.materials.new(n); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (g, g, g, 1); p.inputs['Roughness'].default_value = .65; return m
skin, cloth, belt = clay('clay', .3), clay('cloth', .06), clay('band', .035)
def bare(o, me):
    """Finer faces come in blocks, one per face of the cage: the blocks whose corners all lie under cloth go."""
    g = o.vertex_groups.get('under clothes')
    if not g: return
    under = {v.index for v in o.data.vertices if any(q.group == g.index and q.weight > .5 for q in v.groups)}; l = next(m.levels for m in o.modifiers if m.type == 'MULTIRES'); at, gone = 0, set()
    for p in o.data.polygons:
        n = len(p.vertices) * 4 ** (l - 1) if l else 1
        if all(v in under for v in p.vertices): gone.update(range(at, at + n))
        at += n
    b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[i] for i in gone], context='FACES'); b.to_mesh(me); b.free()
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bare(o, me); me.transform(o.matrix_world); me.materials.clear(); me.materials.append(belt if o.name.startswith('shorts band') else cloth if o.name.startswith('shorts') else skin); me.shade_smooth(); new.append((o.name, me))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for n, me in new: bpy.context.scene.collection.objects.link(bpy.data.objects.new(n, me))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True)
print('triangles', sum(sum(len(p.vertices) - 2 for p in me.polygons) for _, me in new))
