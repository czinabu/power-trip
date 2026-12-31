"""Take the realistic male out of Blender Studio's Human Base Meshes (CC0) into a file of its own, or the realistic female.
python -I extract_c.py <bundle.blend> <out.blend> [male]"""
import bpy, sys
src, out = sys.argv[1:3]; who = sys.argv[3] if len(sys.argv) > 3 else 'male'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.use_scripts_auto_execute = False
want = [f'GEO-body_{who}_realistic' + e for e in ('', '.eye.L', '.eye.R')]
with bpy.data.libraries.load(src, link=False) as (a, b):
    b.objects = [n for n in a.objects if n in want]
for o in b.objects:
    bpy.context.scene.collection.objects.link(o)
    o.animation_data_clear()
root = bpy.data.objects[want[0]]
root.location = (0, 0, 0)
bpy.context.view_layer.update()
for o in b.objects:
    print(o.name, len(o.data.vertices), [round(v, 3) for v in o.location], [round(v, 3) for v in o.scale], [tuple(round(c, 3) for c in o.matrix_world @ __import__('mathutils').Vector(k)) for k in (o.bound_box[0], o.bound_box[6])])
    print('  groups', [g.name for g in o.vertex_groups][:20], 'keys', o.data.shape_keys and len(o.data.shape_keys.key_blocks), 'attrs', [x.name for x in o.data.attributes][:12], 'mods', [(m.type, m.name) for m in o.modifiers])
bpy.ops.wm.save_as_mainfile(filepath=out)
