"""THE FINISHED BODY LAID INTO THE PICTURES ONCE MORE. Only the cameras and her stance are solved for, nothing of her shape: for drawing on her, for measuring her, and for pictures beside the pictures.
WOMAN_WORK=<folder> settle.py        fit.npz and all of her -> settled.npz"""
import os, sys, time
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body, fit, her
from work import at

def ready(h, w, m, P, near, views, x, kept):
    """The fit's own frame with the finished skin and her own joints in it, and no change of shape or length left."""
    f = fit.Fit(w, views, m); n = len(w.P); d = P[near] - w.P; spots = [k for k, v in m.items() if np.ndim(v)]
    for e, k in enumerate(spots): f.P0[n + e] += d[np.argsort(np.linalg.norm(w.P - m[k], axis=1))[:40]].mean(0)
    f.P0[:n] = P[near]; f.W0[:n] = h.W[near]; f.J0 = h.J; f.DP = f.DP * 0; f.DJ = {k: v * 0 for k, v in f.DJ.items()}; f.sole = np.flatnonzero(f.P0[:n, 2] < f.P0[:n, 2].min() + .02); f.ease = fit.loose(w, len(spots), .5)[0]
    f.x[:] = x; f.x[f.nl:] = 0
    for i in range(len(views)): f.x[i * 5 + 2] /= h.k
    f.start = f.x.copy(); f.start[f.np:f.nl] = [p[1] for p in fit.POSE]; return f, fit.solve_for(f, *['L ' + n for n in f.Lk], *kept)

if __name__ == '__main__':
    t = time.time(); h = body.Body(); P = h.skin()[0]; w = her.Woman(at('her_base.npz'), at('man_base.npz'), at('man_joints.json')); m = fit.marks(w); near = cKDTree(h.Z['P3']).query(h.Z['P1'])[1]
    f, free = ready(h, w, m, P, near, h.views, h.x, ['gfront scale'])
    for i in range(8): f.step(0, 0, 30 if i < 2 else 18, 10 if i < 2 else 6, shape=False, free=free, prior=.3)
    g, free = ready(h, w, m, P, near, h.side, h.gx, ['disc x', 'disc y', 'disc r', 'neck', 'head', 'look']); g.ease[:len(w.P)] *= 1 - .999 * w.W[:, w.i['head']]
    for i in range(6): g.step(0, 0, 25, 8, shape=False, free=free, prior=.3)
    for q in (f, g): q.rows(q.x, 18, 6); print(' '.join(f'{n}: {med:.2f} px off, {iou:.3f} agree;' for n, _, med, _, iou in q.report))
    np.savez(at('settled.npz'), x=f.x, gx=g.x); print(round(time.time() - t, 1), 's')
