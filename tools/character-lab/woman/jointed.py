"""HER JOINTS FOR MOVING PICTURES, and for a game one day. Beside what motion/dump_light.py wrote of her, motion/rig_c.py has to know where the things that were set by hand on him lie in her:
the lines that carry the skin, the plane above which all goes with the head, and the axes her elbows and knees fold about. All of it is carried over by the net the two share.
One thing is not carried over: the balls of her shoulders. The net puts them where they lie in him, two centimetres too deep and too close together in shoulders without his muscle, and her
forearms swung through her hips. They are put where they lie in a woman, by how far they are from her skin.
With that in the file it goes wherever his body-light.npz goes.
WOMAN_WORK=<folder> jointed.py <body.npz (dump_light.py)>        her.npz, her_joints.json, man_base.npz, man_joints.json -> written into that file"""
import json, os, sys
import numpy as np
from scipy.optimize import minimize
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import her, pose
from rig_c import KNEE_OUT
from work import at, read
APART = 6., -3., 3.          # degrees outward: her upper arms, her forearms and hands in a move, and those in the plain stance (rig_c.py, apart). The least at which nothing touches while she stands, walks and runs
BALL = (([0, 0, 1], .045), ([1, 0, 0], .047), ([0, -1, 0], .052), ([0, 1, 0], .052))          # from the ball of a woman's shoulder to the skin above it, beside, before and behind, in metres: a ball of 24 mm, 7 mm to the bone above it, 27 to its outer knob, then muscle and skin
def ball(X, T, j):
    """Where the ball of the left shoulder lies, sought from near j. X, T: her skin in the modelling pose, arms a little out"""
    A = X[T]; A = A[np.linalg.norm(A.mean(1) - j, axis=1) < .16]; a, u, v = A[:, 0], A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]
    def skin(o, d): h = np.cross(d, v); f = (u * h).sum(1); f = 1 / np.where(abs(f) < 1e-12, 1e-12, f); s = o - a; x = f * (s * h).sum(1); q = np.cross(s, u); y = f * (q @ np.array(d, float)); t = f * (v * q).sum(1); t = t[(x >= 0) & (y >= 0) & (x + y <= 1) & (t > 0)]; return t.min() if len(t) else .3
    b = min((minimize(lambda d: sum((skin(j + d, w) - t) ** 2 for w, t in BALL) * 1e4, x, method='Nelder-Mead', options=dict(xatol=1e-4, fatol=1e-6)) for x in ([0, 0, 0], [.01, -.005, .01])), key=lambda q: q.fun); return j + b.x, [skin(j + b.x, w) for w, _ in BALL]
body = sys.argv[1]; z = dict(np.load(body, allow_pickle=True)); M = z['rigworld']; Vm, Vw = np.load(at('man_base.npz'))['V'], np.load(at('her.npz'))['V']; joints = lambda n: pose.bones({k: np.array(p) for k, p in read(n).items()})
B = joints('her_joints.json'); there = {b[0]: b[2] for b in json.loads(str(z['bones']))}; off = max(np.abs(np.array(h) - there[n]).max() for n, h, _, _ in B); assert off < 1e-4, off          # the same joints as in the model
k = her.skull(Vm, Vw); k['under'] += float(M[2, 3]); place = lambda p: (np.asarray(p) @ M[:3, :3].T + M[:3, 3]).tolist()
# the balls of her shoulders: both sides alike
X, T = z['skin'].astype(float), z['skinT']; i = {b[0]: b for b in B}; one = [ball((X - [0, 0, M[2, 3]]) * [m, 1, 1], T, np.array(i['upperarm' + S][1], float) * [m, 1, 1]) for S, m in (('.L', 1), ('.R', -1))]; to = (one[0][0] + one[1][0]) / 2; print('balls of her shoulders', np.round((to - np.array(i['upperarm.L'][1])) * 100, 1), 'cm out, back and up from where the net has them;', np.round(np.array(one[0][1]) * 100, 1), 'cm to the skin above, beside, before, behind')
at_ = {S: to * [m, 1, 1] for S, m in (('.L', 1), ('.R', -1))}; B = [(n, at_[n[-2:]] if n[:-2] == 'upperarm' else h, at_[n[-2:]] if n[:-2] == 'clavicle' else t, p) for n, h, t, p in B]; z['bones'] = np.array(json.dumps([[n, p, list(map(float, h)), list(map(float, t))] for n, h, t, p in B]))
# the axes: his at his elbow and his knee, seen as two points beside the joint that go along with the skin
his = {n: (np.array(h, float), her.unit(np.array(t, float) - h)) for n, h, t, _ in joints('man_joints.json')}; hinge = {}
for S, m in (('.L', 1), ('.R', -1)):
    for j, b, e in (('elbow', 'forearm', her.unit(np.cross(his['upperarm' + S][1], his['forearm' + S][1]))), ('knee', 'shin', np.array([np.cos(her.D(KNEE_OUT)), np.sin(her.D(KNEE_OUT)) * m, 0]))):
        p = his[b + S][0]; a = her.carry({0: p - .03 * e, 1: p + .03 * e}, Vm, Vw); hinge[j + S] = her.unit(a[1] - a[0]).tolist()
z['carries'] = np.array(json.dumps(dict(lines={b[0]: [[place(p), place(q)] for p, q in L] for b, L in zip(B, her.lines(B, Vm, Vw))}, skull={n: float(v) for n, v in k.items()}, hinge=hinge, apart=APART)))
np.savez_compressed(body, **z); print(body, os.path.getsize(body) // 1024, 'KB; head from', {n: round(float(v), 3) for n, v in k.items()}, 'axes', {n: np.round(v, 2).tolist() for n, v in hinge.items()})
