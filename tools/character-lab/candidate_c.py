"""CANDIDATE C, as it comes: Blender Studio's realistic male (Human Base Meshes 1.4.1, by Dan Ulrich, CC0). Nothing about his shape is
changed: he is scaled to the studio's height, given joints and stood in the shared stance.
python -I candidate_c.py <c_source.blend> <out.blend>"""
import bpy, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pose
from mathutils import Matrix
H = 1.85

def man(src):
    """Him, scaled, with his eyes and where his joints are."""
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False
    bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
    body = bpy.data.objects['GEO-body_male_realistic']; eyes = [o for o in bpy.data.objects if '.eye.' in o.name]
    body.modifiers[0].levels = body.modifiers[0].render_levels = 2
    P, _ = pose.baked(body); lo, hi = P[:, 2].min(), P[:, 2].max(); k = H / (hi - lo)
    T = Matrix.Scale(k, 4) @ Matrix.Translation((0, 0, -lo))
    for o in [body] + eyes:
        M = T @ o.matrix_world; o.parent = None; o.data.transform(M); o.matrix_world = Matrix(); o.data.update()
    # his parts are marked by face sets: where two meet is a joint
    me = body.data; V = np.array([v.co[:] for v in me.vertices]); fs = [a.value for a in me.attributes['.sculpt_face_set'].data]; on = {}
    for f, s in zip(me.polygons, fs): on.setdefault(s, set()).update(f.vertices)
    mid = lambda a, b: V[list(on[a] & on[b])].mean(0)
    tip = lambda s: V[list(on[s])].mean(0)
    c = lambda p: np.array([0, p[1], p[2]])
    sh, el, wr, hipcut, kn, an = mid(1, 21), mid(12, 21), mid(9, 12), mid(18, 24), mid(15, 24), mid(14, 15)
    J = dict(hips=[0, -.005, .98], spine=c(mid(18, 19)) + [0, .02, 0], chest=c(mid(1, 19)) + [0, .035, .05], neck=c(mid(1, 17)) + [0, .045, -.03], head=[0, -.01, 1.655], crown=[0, -.02, 1.85],
             clavicle=[.025, -.03, 1.505], shoulder=sh + [.012, .012, .012], elbow=el, wrist=wr, hip=[.092, -.005, .955], knee=kn, ankle=an + [0, -.005, .012], ball=mid(14, 25) + [-.004, 0, 0], toe=[.262, -.128, .015])
    J.update(chin=[0, -.12, 1.622], pit=[0, -.04, 1.515], crotch=[0, 0, .862])
    for g, (a, b, d, e, z) in dict(index=(9, 76, 77, 78, 79), middle=(9, 72, 73, 74, 75), ring=(9, 68, 69, 70, 71), pinky=(9, 64, 65, 66, 67)).items():
        k1, k2, k3, end = mid(a, b), mid(b, d), mid(d, e), tip(z)
        J.update({g + '1': k1 + (k1 - k2) * .55, g + '2': k2, g + '3': k3, g + '4': end})      # the marked line is the web of the fingers; the knuckle is further back
    t1, t2, t3 = mid(9, 80), mid(80, 81), mid(81, 82); J.update(thumb1=t1 + (t1 - t2) * .9, thumb2=t2, thumb3=t3, thumb4=tip(83))
    return body, eyes, J

if __name__ == '__main__':
    src, out = sys.argv[-2:]; body, eyes, J = man(src)
    pose.finish(body, eyes, J, out, H, note="Blender Studio Human Base Meshes 1.4.1, 'Body Male - Realistic', Dan Ulrich, CC0. Shape unchanged. Modelling pose: set the skeleton to Rest Position.")
