"""WHAT SHE TAKES OVER FROM HIM: where his joints are, and how far each muscle of his approved map (recipes/c-round-3.json) swells, at every fine point of the net the two share.
WOMAN_WORK=<folder> python -I him.py        c_source.blend, man.blend (his approved round 3) -> man_joints.json, man_map.npz"""
import bpy, json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); UP = os.path.dirname(HERE); sys.path[:0] = [HERE, UP]
import anatomy, candidate_c, define_c, pose
from skin import Skin
from work import at
J = candidate_c.man(at('c_source.blend'))[2]; json.dump({k: [float(x) for x in v] for k, v in J.items()}, open(at('man_joints.json'), 'w'))
bpy.ops.wm.open_mainfile(filepath=at('man.blend'), use_scripts=False); body, rig = bpy.data.objects[define_c.BODY], bpy.data.objects['skeleton']; rig.data.pose_position = 'REST'; P, Q = define_c.fine(body, 3); A = define_c.areas(P, rig)
rig.data.pose_position = 'POSE'; bpy.context.view_layer.update(); stood = pose.baked(body)[0]; low = (A['hand'] + A['forearm'] + A['upper arm']).clip(0, 1); part = dict(arm=(low + A['shoulder']).clip(0, 1), trunk=1 - low, leg=(A['thigh'] + A['knee'] + A['calf'] + A['foot'] + A['seat']).clip(0, 1))
T = anatomy.swell(anatomy.Views(stood, Skin(P, Q).normals(stood), part), json.load(open(os.path.join(UP, 'recipes', 'c-round-3.json')))['map'])[0]; np.savez(at('man_map.npz'), T=T, areas=np.stack(list(A.values())), names=json.dumps(list(A))); print(len(P), 'points,', len(A), 'areas, fullest', round(1000 * T.max(), 1), 'mm')
