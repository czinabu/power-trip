# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE BODY'S HELPER JOINTS (Blender): smooth bends and twists for the hero body and the outfits cut from it.
#
# The game's rig has one joint per limb segment, and a skinned body blends its joints linearly. So a forearm turned
# 120-180 degrees at the wrist (a blaster held level, a reverse grip) wrung the wrist thin like a sweet wrapper, a
# shoulder rolled in its socket caved in, and a deep elbow or knee bend pinched flat. This adds the helper joints a
# game rig uses for that, and re-weights every skinned mesh onto them:
#   arm<S>.tw1 / tw2   on the elbow: a third and two thirds of the wrist's turn, spread up the forearm
#   arm<S>.up1 / up2   on the chest at the shoulder: the upper arm's swing with none / half of its roll, so the
#                      roll spreads down the upper arm instead of wringing the shoulder
#   arm<S>.shm         on the chest: half the upper arm's swing (keeps the shoulder round when the arm is raised)
#   arm<S>.elm         on the upper arm at the elbow: half the elbow's bend (keeps the elbow's volume)
#   leg<S>.knm         on the thigh at the knee: half the knee's bend
#   leg<S>.hpm         on the hips at the hip joint: half the hip's turn (the crease at the top of the thigh)
# The game drives each one from its joint every frame (src/player/model/body.js bodyHelpers), so the code-posed
# animations need nothing new. Hard pieces (armour, bracers, boots) twist as one: the whole piece takes its own share
# of the turn, so a vambrace turns with the hand instead of shearing.
#
# body.py runs this before it exports. On its own it re-weights an exported body in place:
#   python tools/blender/deform.py -- [src/player/model/hero-body.glb] [out.glb]
import bpy, sys, os
from mathutils import Vector

HARD = ('plate', 'grey', 'mark', 'beskar', 'beskar2', 'accent', 'trim', 'leather', 'boot')

def tri(u):
    """a weight u (0: all parent, 1: all child) shared over parent, half-way helper, child"""
    return max(0.0, 1 - 2 * u), 1 - abs(2 * u - 1), max(0.0, 2 * u - 1)

def along(p, a, b):
    d = b - a
    return max(0.0, min(1.0, (p - a).dot(d) / d.length_squared))

def deform(rig, meshes):
    arm = rig.data
    M = rig.matrix_world
    head = {b.name: M @ b.head_local for b in arm.bones}
    tail = {b.name: M @ b.tail_local for b in arm.bones}
    if 'armR.tw1' in head:
        print('DEFORM: helpers already there, nothing to do'); return
    # the helper bones (their place matters only here: the game hangs them on its own joints)
    bpy.context.view_layer.objects.active = rig
    for o in bpy.context.selected_objects: o.select_set(False)
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.edit_bones
    inv = M.inverted()
    def bone(name, parent, h, t):
        b = eb.new(name); b.head = inv @ h; b.tail = inv @ t; b.parent = eb[parent]; b.use_deform = True
    for s in ('L', 'R'):
        sh, el, wr = head[f'arm{s}.sh'], head[f'arm{s}.el'], head[f'arm{s}.wr']
        bone(f'arm{s}.tw1', f'arm{s}.el', el, el.lerp(wr, 0.5))
        bone(f'arm{s}.tw2', f'arm{s}.el', el, el.lerp(wr, 0.8))
        bone(f'arm{s}.up1', 'chest', sh, sh.lerp(el, 0.4))
        bone(f'arm{s}.up2', 'chest', sh, sh.lerp(el, 0.7))
        bone(f'arm{s}.shm', 'chest', sh, sh.lerp(el, 0.2))
        bone(f'arm{s}.elm', f'arm{s}.sh', el, el.lerp(wr, 0.2))
        hp, kn, an = head[f'leg{s}.hip'], head[f'leg{s}.knee'], head[f'leg{s}.ank']
        bone(f'leg{s}.knm', f'leg{s}.hip', kn, kn.lerp(an, 0.2))
        bone(f'leg{s}.hpm', 'hips', hp, hp.lerp(kn, 0.2))
    bpy.ops.object.mode_set(mode='OBJECT')

    for ob in meshes:
        hard = ob.name.split('__')[1] in HARD if '__' in ob.name else False
        G = {g.name: g for g in ob.vertex_groups}
        for s in ('L', 'R'):
            for n in (f'arm{s}.tw1', f'arm{s}.tw2', f'arm{s}.up1', f'arm{s}.up2', f'arm{s}.shm', f'arm{s}.elm', f'leg{s}.knm', f'leg{s}.hpm'):
                if n not in G: G[n] = ob.vertex_groups.new(name=n)
        names = {g.index: g.name for g in ob.vertex_groups}
        mw = ob.matrix_world
        verts = ob.data.vertices
        # each vertex's weights, by joint name
        W = [{names[g.group]: g.weight for g in v.groups if g.weight > 1e-5} for v in verts]
        P = [mw @ v.co for v in verts]
        # a hard piece turns as one: its share of each limb's twist, from where the piece sits along the limb
        rigid = {}
        if hard:
            for s in ('L', 'R'):
                for key, a, b in ((f'arm{s}.el', head[f'arm{s}.el'], head[f'arm{s}.wr']), (f'arm{s}.sh', head[f'arm{s}.sh'], head[f'arm{s}.el'])):
                    ts = [along(p, a, b) for p, w in zip(P, W) if w.get(key, 0) > 0.3]
                    if ts: rigid[key] = sum(ts) / len(ts)
        for i, w in enumerate(W):
            if not w: continue
            p = P[i]
            out = {}
            add = lambda n, x: out.__setitem__(n, out.get(n, 0) + x) if x > 1e-6 else None
            rest = dict(w)
            for s in ('L', 'R'):
                sh, el, wr = f'arm{s}.sh', f'arm{s}.el', f'arm{s}.wr'
                hip, knee = f'leg{s}.hip', f'leg{s}.knee'
                # the shoulder: chest against the upper arm, through half the swing
                c, a = rest.get('chest', 0), rest.get(sh, 0)
                if c > 0 and a > 0 and (p - head[sh]).length < (head[el] - head[sh]).length * 0.6:
                    tot = c + a; pc, pm, pa = tri(a / tot)
                    rest['chest'] = tot * pc; rest[sh] = tot * pa; add(f'arm{s}.shm', tot * pm)
                # the elbow: upper arm against forearm, through half the bend
                a, f = rest.get(sh, 0), rest.get(el, 0)
                if a > 0 and f > 0:
                    tot = a + f; pa, pm, pf = tri(f / tot)
                    rest[sh] = tot * pa; rest[el] = tot * pf; add(f'arm{s}.elm', tot * pm)
                # the knee
                a, f = rest.get(hip, 0), rest.get(knee, 0)
                if a > 0 and f > 0:
                    tot = a + f; pa, pm, pf = tri(f / tot)
                    rest[hip] = tot * pa; rest[knee] = tot * pf; add(f'leg{s}.knm', tot * pm)
                # the top of the thigh
                a, f = rest.get('hips', 0), rest.get(hip, 0)
                if a > 0 and f > 0 and (p - head[hip]).length < (head[knee] - head[hip]).length * 0.5:
                    tot = a + f; pa, pm, pf = tri(f / tot)
                    rest['hips'] = tot * pa; rest[hip] = tot * pf; add(f'leg{s}.hpm', tot * pm)
                # the forearm's twist: el (none) → tw1 (a third) → tw2 (two thirds) toward the wrist
                f = rest.pop(el, 0)
                if f > 0:
                    tau = min(2.0, rigid.get(el, along(p, head[el], head[wr])) * 2)   # 0..2 over [el, tw1, tw2]
                    k = int(min(1, tau)); u = tau - k
                    ch = [el, f'arm{s}.tw1', f'arm{s}.tw2']
                    add(ch[k], f * (1 - u)); add(ch[k + 1], f * u)
                # the upper arm's roll: up1 (none) at the shoulder → up2 (half) → sh (all) by the elbow
                a = rest.pop(sh, 0)
                if a > 0:
                    x = rigid.get(sh, along(p, head[sh], head[el]))
                    tau = min(2.0, max(0.0, (x - 0.1) / 0.6 * 2))
                    k = int(min(1, tau)); u = tau - k
                    ch = [f'arm{s}.up1', f'arm{s}.up2', sh]
                    add(ch[k], a * (1 - u)); add(ch[k + 1], a * u)
            for n, x in rest.items(): add(n, x)
            top = sorted(out.items(), key=lambda kv: -kv[1])[:4]
            tot = sum(x for _, x in top)
            for g in w: ob.vertex_groups[g].remove([i])
            for n, x in top: G[n].add([i], x / tot, 'REPLACE')
    print('DEFORM: helpers and weights for', len(meshes), 'meshes')

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    src = argv[0] if argv else 'src/player/model/hero-body.glb'
    out = argv[1] if len(argv) > 1 else src
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    meshes = [o for o in bpy.data.objects if o.type == 'MESH' and o.vertex_groups and o.find_armature() == rig]
    deform(rig, meshes)
    for o in bpy.data.objects: o.select_set(o in meshes or o == rig)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False,
                              export_vertex_color='NONE', export_materials='NONE', export_skins=True, export_animations=False, export_yup=True)
    print('DEFORM ->', out)
