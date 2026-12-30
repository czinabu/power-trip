"""Finds how far to push MakeHuman's own sliders so that the standing body measures like the reference. Small pushes are preferred: a
slider only moves when the measurements ask for it. python -I fit_a.py <mh folder> <reference.json> <out.json>"""
import bpy, sys, os, json, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
src, refj, out = sys.argv[1:4]; sys.argv = [sys.argv[0], src, out]
import candidate_a as A, pose, measure
R = json.load(open(refj)); avg = lambda a, b: {k: (np.nanmean([R[a][k], R[b][k]]), abs(R[a][k] - R[b][k]) / 2 + .003) for k in R[a]}
ref = avg('front', 'back') | avg('side_l', 'side_r'); [ref.pop(k) for k in ('waist height', 'armpit gap opens at')]; ref['leg length'] = (.463, .008); keys = list(ref)
# slider: (least, most). A signed slider uses MakeHuman's -incr target above nought and its -decr target below
S = {'weight': (.5, .9), 'ideal': (0, 1), 'torso/torso-scale-depth': (-1, 1), 'torso/torso-scale-horiz': (-1, 1), 'torso/torso-scale-vert': (-1, 1), 'torso/torso-vshape': (-1, 1), 'torso/torso-muscle-pectoral': (0, 1),
     'torso/torso-muscle-dorsi': (0, 1), 'hip/hip-scale-depth': (-1, 1), 'hip/hip-scale-horiz': (-1, 1), 'buttocks/buttocks-volume': (-1, 1), 'measure/measure-waist-circ': (-1, 1), 'measure/measure-neck-circ': (-1, 1),
     'armslegs/l-upperarm-shoulder-muscle': (0, 1), 'armslegs/l-upperarm-muscle': (0, 1), 'armslegs/l-lowerarm-muscle': (0, 1), 'armslegs/l-upperleg-muscle': (0, 1), 'armslegs/l-lowerleg-muscle': (0, 1),
     'measure/measure-knee-circ': (-1, 1), 'measure/measure-ankle-circ': (-1, 1), 'measure/measure-wrist-circ': (-1, 1), 'armslegs/upperlegs-height': (-1, 1)}
names = list(S); lo, hi = np.array(list(S.values())).T
def picks(x):
    p = {'muscle': 1.0}
    for n, v in zip(names, x): p.update({n: v} if '/' not in n else {n + ('-incr' if v > 0 else '-decr'): abs(v)})
    return p
bpy.ops.wm.read_factory_settings(use_empty=True); body = rig = None
def stand(x):
    global body, rig
    V, F, G, nm, uv, fuv, M = A.man(picks(x)); sk = F[G == nm.index('body')]; J = A.joints(V, sk, M)
    if body is None: body = A.piece('body', V, sk); rig = pose.build(J); pose.skin(body, rig)
    else:
        body.data.vertices.foreach_set('co', V[np.unique(sk)].reshape(-1)); body.data.update(); bpy.context.view_layer.objects.active = rig
        for b in rig.pose.bones: b.matrix_basis.identity()
        bpy.ops.object.mode_set(mode='EDIT')
        for n, h, t, _ in pose.bones(J): e = rig.data.edit_bones[n]; e.head, e.tail = h, t
        bpy.ops.object.mode_set(mode='OBJECT')
    pose.stand(rig); P, F = pose.baked(body)
    m = measure.front(measure.silhouette(P, F, 'front', 800)) | measure.side(measure.silhouette(P, F, 'side_l', 800)); m['leg length'] = (J['crotch'][2] - P[:, 2].min()) / np.ptp(P[:, 2]); return np.array([m[k] for k in keys])
want, err = np.array([ref[k] for k in keys]).T; soft = .35                # how much a full push of a slider has to be worth, in error bars
x = np.where(np.array(names) == 'weight', .5, 0.); t0 = time.time(); r = lambda m: np.nan_to_num((m - want) / err)
m = stand(x); print('start', round(float(np.sqrt((r(m) ** 2).mean())), 2), 'error bars off on average,', round(time.time() - t0, 1), 's')
K = np.stack([(stand(x + np.eye(len(x))[i] * .4) - m) / .4 / err for i in range(len(x))], 1); K = np.nan_to_num(K); best = (1e9, x)
for it in range(5):
    free, y = np.ones(len(x), bool), x.copy()                       # damped least squares, a slider at its end is held there
    for _ in range(12):
        Kf = K[:, free]; b = -r(m) + K @ x - K[:, ~free] @ y[~free]; y[free] = np.linalg.solve(Kf.T @ Kf + soft * np.eye(free.sum()), Kf.T @ b); out_ = free & ((y < lo) | (y > hi)); y = np.clip(y, lo, hi)
        if not out_.any(): break
        free &= ~out_
    d = y - x; n = stand(y); K += np.outer((n - m) / err - K @ d, d) / max(d @ d, 1e-9); K = np.nan_to_num(K); x, m = y, n
    s = float(np.sqrt((r(m) ** 2).mean())); print('round', it + 1, round(s, 2)); best = min(best, (s, x.copy()), key=lambda q: q[0])
p = {k: round(float(v), 3) for k, v in picks(best[1]).items() if abs(v) > .02}; print(json.dumps(p, indent=0)); json.dump(p, open(out, 'w'), indent=1)
print(round(time.time() - t0, 1), 's')
