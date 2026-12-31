"""The clay studio: every body gets this light, this lens and this height.
python -I studio.py <body.blend> <outdir> <name> [--views front,back,...] [--mask] [--normal picture.png] [--wire] [--w 620] [--h 1100] [--samples 40]

A body file holds meshes that stand on z = 0, face -Y and are HEIGHT tall. A mesh whose name starts with "shorts" is drawn darker.
--mask draws plain white shapes on black, for silhouettes and measuring (a second pass "arms" is not needed: the pose keeps them clear)."""
import bpy, sys, math, argparse
from mathutils import Vector

HEIGHT = 1.85
# name: turn in degrees, centre height, picture height in metres, sideways shift
FULL = dict(front=0, back=180, left=90, right=270, front34=45, back34=135)
CLOSE = dict(thighs=(0, .72, .60, 0), thighs_back=(180, .72, .60, 0), thighs_side=(90, .72, .60, 0), arm_up=(0, 1.27, .52, .28), arm_low=(0, 1.02, .52, .29), arm_up_back=(180, 1.27, .52, -.28), arm_low_back=(180, 1.02, .52, -.29), head_front=(0, 1.60, .62, 0), head_side=(90, 1.60, .62, 0), head_back=(180, 1.60, .62, 0), head_34=(40, 1.60, .62, 0),
             chest=(0, 1.24, .74, 0), chest_34=(40, 1.24, .74, 0), backup=(180, 1.32, .74, 0), backlow=(180, 1.06, .56, 0),
             arm_front=(0, 1.10, .92, .33), arm_side=(90, 1.10, .92, 0), hand_side=(90, .86, .32, 0), hand_front=(0, .86, .32, .36), arm_back=(180, 1.10, .92, -.33),
             pelvis=(0, .86, .62, 0), pelvis_side=(90, .86, .62, 0), pelvis_back=(180, .86, .62, 0),
             lowleg=(0, .32, .68, 0), lowleg_side=(90, .32, .68, 0), lowleg_back=(180, .32, .68, 0))

def lamp(loc, energy, size, target, parent):
    l = bpy.data.lights.new('lamp', 'AREA'); l.energy = energy; l.size = size
    o = bpy.data.objects.new('lamp', l); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o); o.parent = parent

def clay(name, grey):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (grey, grey, grey, 1); p.inputs['Roughness'].default_value = .62
    p.inputs['Specular IOR Level'].default_value = .3
    return m

def carved(m, png):
    """The fine skin written down in a picture (light.py), read back by the light mesh."""
    n = m.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(png); t.image.colorspace_settings.name = 'Non-Color'
    k = n.nodes.new('ShaderNodeNormalMap'); k.uv_map = 'UVMap'; n.links.new(t.outputs[0], k.inputs['Color']); n.links.new(k.outputs[0], n.nodes['Principled BSDF'].inputs['Normal'])

def wired(m):
    """Its triangles drawn on it, as lines half a millimetre wide."""
    n = m.node_tree; w = n.nodes.new('ShaderNodeWireframe'); w.inputs[0].default_value = .0005; x = n.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; p = n.nodes['Principled BSDF']; c = tuple(p.inputs['Base Color'].default_value)
    x.inputs[6].default_value = c; x.inputs[7].default_value = (.012, .02, .05, 1); n.links.new(w.outputs[0], x.inputs[0]); n.links.new(x.outputs[2], p.inputs['Base Color'])

def flat(v):
    m = bpy.data.materials.new('mask'); m.use_nodes = True; n = m.node_tree
    e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (v, v, v, 1)
    n.links.new(e.outputs[0], n.nodes['Material Output'].inputs['Surface']); return m

def main():
    a = argparse.ArgumentParser(); a.add_argument('blend'); a.add_argument('out'); a.add_argument('name')
    a.add_argument('--views', default=','.join(FULL)); a.add_argument('--mask', action='store_true'); a.add_argument('--normal'); a.add_argument('--wire', action='store_true')
    a.add_argument('--w', type=int, default=620); a.add_argument('--h', type=int, default=1100); a.add_argument('--samples', type=int, default=40)
    a = a.parse_args(sys.argv[1:])
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False
    bpy.ops.wm.open_mainfile(filepath=a.blend, use_scripts=False)
    sc = bpy.context.scene
    for o in list(bpy.data.objects):
        if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)
        elif o.name.startswith('rest'): o.hide_render = True
    skin, cloth, belt = (flat(1),) * 3 if a.mask else (clay('skin', .27), clay('shorts', .055), clay('band', .03))
    light = clay('light', .27) if a.normal and not a.mask else skin
    if a.normal and not a.mask: carved(light, a.normal)
    if a.wire and not a.mask: [wired(m) for m in {skin, cloth, belt, light}]
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.hide_render:
            o.data.materials.clear(); o.data.materials.append(belt if o.name.startswith('shorts') and ' band' in o.name else cloth if o.name.startswith('shorts') else light if o.name.startswith('light') else skin)
            o.data.shade_smooth()
    w = bpy.data.worlds.new('studio'); sc.world = w; w.use_nodes = True
    n = w.node_tree; bg = n.nodes['Background']
    if a.mask: bg.inputs[1].default_value = 0
    else:   # soft fill for the body, one plain light grey behind it
        bg.inputs[0].default_value = (.8, .8, .82, 1); bg.inputs[1].default_value = .17
        seen = n.nodes.new('ShaderNodeBackground'); seen.inputs[0].default_value = (.78, .78, .79, 1)
        lp = n.nodes.new('ShaderNodeLightPath'); mx = n.nodes.new('ShaderNodeMixShader')
        n.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); n.links.new(bg.outputs[0], mx.inputs[1])
        n.links.new(seen.outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], n.nodes['World Output'].inputs[0])
    piv = bpy.data.objects.new('turn', None); sc.collection.objects.link(piv)   # light and lens turn together
    c = bpy.data.cameras.new('lens'); c.type = 'ORTHO'; cam = bpy.data.objects.new('lens', c)
    sc.collection.objects.link(cam); sc.camera = cam; cam.parent = piv; cam.rotation_euler = (math.pi / 2, 0, 0)
    if not a.mask:
        # from above and in front, far away, so it falls evenly from his head to his feet and every muscle leaves a shade under it; a weak fill; a rim behind
        for q in (((-1.55, -4.75, 8.0), 1130, 1.35, (0, 0, .98)), ((2.4, -7.6, 2.0), 125, 5.2, (0, 0, .8)), ((2.0, 5.6, 5.4), 180, 3.6, (0, 0, 1.1))): lamp(*q, piv)
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4 if a.mask else a.samples
    sc.cycles.use_denoising = not a.mask; sc.cycles.max_bounces = 3
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    for v in a.views.split(','):
        whole = v in FULL or v.startswith('turn')       # turn40: from 40 degrees round; at40_1.2_.6_0: close up, from 40 degrees round, 1.2 m up, .6 m tall, no sideways shift
        turn, z, tall, side = (FULL[v] if v in FULL else float(v[4:]), .945, 2.0, 0) if whole else CLOSE[v] if v in CLOSE else map(float, v[2:].split('_'))
        sc.render.resolution_x, sc.render.resolution_y = (a.w, a.h) if whole else (a.h * 3 // 4, a.h * 3 // 4)
        c.ortho_scale = tall * max(1, sc.render.resolution_x / sc.render.resolution_y)
        piv.rotation_euler = (0, 0, math.radians(turn)); cam.location = (side, -6, z)
        sc.render.filepath = f"{a.out}/{a.name}-{v}{'-mask' if a.mask else ''}.png"
        bpy.ops.render.render(write_still=True)
if __name__ == '__main__': main()
