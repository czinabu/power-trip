"""THE FIT -> HER: the lengths and the smooth change found by fit.py laid on every level of the net, her joints carried along, her soles levelled, and her height made exact in her stance.
WOMAN_WORK=<folder> shape.py        her_base.npz, man_base.npz, man_joints.json, fit.npz -> her.npz, her_joints.json"""
import json, os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import her, fit, plain
from work import STANCE, at, read

def alike(A, B):
    """The turn, size and move that lay points A on points B best."""
    a, b = A.mean(0), B.mean(0); X, Y = A - a, B - b; u, s, vt = np.linalg.svd(Y.T @ X); d = np.diag([1, 1, np.sign(np.linalg.det(u @ vt))]); R = u @ d @ vt; k = (s * np.diag(d)).sum() / (X * X).sum(); return lambda P: (P - a) @ (k * R).T + b

def built(w, x, u, levels=(1, 2, 3), soften=.005):
    """Every level of the net after the change, and her eyes and joints."""
    f = fit.lengths(w.P, w.W, w.B, w.J, w.i); a = dict(zip([n for n, _ in fit.LONG], x[-len(fit.LONG):])); d1 = fit.spread(w.F, w.Q, 1, w.P, w.V) @ u + sum(a[n] * f[n][0] for n in a); z, out = w.z, {}
    for l in levels:
        P, Q = z[f'P{l}'], z[f'Q{l}']; d = d1 if l == 1 else her.finer(w.F, w.Q, 1, Q, l, d1, P, w.P); out[f'P{l}'] = P + (her.Skin(P, her.quads(Q)).blur(d, soften, 1) if l > 1 else d)
    n = len(w.V); out['V'] = w.V + d1[:n]
    for s in 'LR': E = z['eye' + s]; near = np.argsort(np.linalg.norm(w.V - E.mean(0), axis=1))[:220]; out['eye' + s] = alike(w.V[near], out['V'][near])(E)
    J = her.carry(w.J, w.V, out['V']); return out, J

def sized(w, out, J, stance=None, H=her.H):
    """Everything made so much larger or smaller that she stands H tall in her stance."""
    import pose
    P = out['P1']; B = pose.bones(J); R, X = her.stand(B, stance); S = her.moved(P, w.W, B, R, X); k = H / np.ptp(S[:, 2]); return {n: v * k for n, v in out.items()}, {n: v * k for n, v in J.items()}, k

def planted(out, J, U, high=.095):
    """The net's own foot stands as if on a low heel, and the picture's feet are blocks. Heel, ball and toes are laid on the floor here: the under side is levelled from end to end, less and less up to the ankle.
    U: the untouched points of the finest level, which say where the foot is."""
    from scipy.ndimage import gaussian_filter1d as soft
    P = out['P3']; on = (U[:, 2] < .10); lo = P[on, 2].min(); y = P[on, 1]; edge = np.arange(y.min() - .012, y.max() + .013, .003); k = np.digitize(y, edge); low = np.array([(P[on, 2][k == i].min() if (k == i).any() else np.nan) for i in range(len(edge) + 1)]) - lo
    low = low[1:len(edge)]; mid = (edge[1:] + edge[:-1]) / 2; good = np.isfinite(low); end = np.flatnonzero(good)[[3, -5]]; low[:end[0]] = low[end[0]]; low[end[1]:] = low[end[1]]; low = np.interp(mid, mid[np.isfinite(low)], low[np.isfinite(low)]); low = soft(low, 3, mode='nearest')      # the rounded ends of toe and heel stay round
    down = lambda Q: np.interp(Q[:, 1], mid, low) * (1 - her.ramp(Q[:, 2] - lo, .025, high)) * (Q[:, 2] - lo < high)
    for n in ('P1', 'P2', 'P3', 'V'): out[n][:, 2] -= down(out[n])
    return out, {n: p - [0, 0, down(np.array([p]))[0]] if n in ('ankle', 'ball', 'toe') else p for n, p in J.items()}, 1000 * low.max()

if __name__ == '__main__':
    t = time.time(); w = her.Woman(at('her_base.npz'), at('man_base.npz'), at('man_joints.json')); q = np.load(at('fit.npz')); st = read(STANCE); out, J = built(w, q['x'], q['u']); out, J, k = sized(w, out, J, st); out, J, was = planted(out, J, w.z['P3'])
    for n, u in dict(P1=w.z['P1'], P2=w.z['P2'], P3=w.z['P3'], V=w.V).items(): out[n][:, 2] += plain.parting(u)
    out, J, k1 = sized(w, out, J, st); k *= k1; z = dict(w.z); z.update({'U' + n[1:]: v for n, v in w.z.items() if n in ('P1', 'P2', 'P3')}); z['UV'] = w.V; z.update(out); z['H'] = her.H; z['k'] = k; np.savez(at('her.npz'), **z)          # U1, U2, U3, UV: the same points on the untouched body, which say where a place is
    json.dump({n: v.tolist() for n, v in J.items()}, open(at('her_joints.json'), 'w')); print('soles levelled by up to', round(was, 1), 'mm, made', round(k, 4), 'times as large', round(time.time() - t, 1), 's')
