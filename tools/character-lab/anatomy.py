"""A MAP OF THE MUSCLES. Each muscle is an outline drawn on one of the studio's straight-on views (% of his height, across from his middle
and up from the floor). It is laid on his skin, and the skin inside swells: steeply just inside the outline, then nearly flat, the way a
muscle fills its sheath. Two muscles side by side leave the crease between them by themselves, so creases are never drawn.
A shape: {"n": name, "view": front|back|left|right, "pts": [[across, up], ...], "mm": how full, "edge": how far in the swell takes, % of
height, one number or one per point (a wide edge is a soft one), "on": trunk|arm|leg, "both": the other side of him too, "clear": how much
of his own relief of 1 to 4 cm the map takes the place of there (0..1)}. With "r" instead of a closed outline, pts are a line and r the
half width of a band along it. "add": on top of the others."""
import numpy as np
from scipy.spatial import cKDTree
TURN = dict(front=0, back=180, left=90, right=270); OTHER = dict(front='front', back='back', left='right', right='left')
ramp = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def curve(p, e, closed, n=10):
    """A smooth line through the points (Catmull-Rom), with the edge widths carried along."""
    q = np.c_[p, e]; k = len(q); at = (lambda i: q[i % k]) if closed else (lambda i: q[min(max(i, 0), k - 1)]); out = []
    for i in range(k if closed else k - 1):
        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for t in np.arange(n) / n: out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out = np.array(out + [out[0] if closed else q[-1]]); far = np.r_[0, np.cumsum(np.hypot(*np.diff(out[:, :2], axis=0).T))]; t = np.linspace(0, far[-1], max(4, int(far[-1] / .15)) + 1)      # evenly spaced, about 3 mm apart, or the swell shows a row of stitches
    out = np.c_[tuple(np.interp(t, far, c) for c in out.T)]; return out[:-1] if closed else out

def inside(poly, X):
    """Even-odd test for many points."""
    r = np.zeros(len(X), bool); a, b = poly, np.roll(poly, -1, 0)
    for (x0, y0), (x1, y1) in zip(a, b):
        if y0 == y1: continue
        r ^= ((X[:, 1] >= y0) != (X[:, 1] >= y1)) & (X[:, 0] < (x1 - x0) * (X[:, 1] - y0) / (y1 - y0) + x0)
    return r

class Views:
    """What each studio view sees of one part of him, standing, as if the other parts were not there (his hand hides his thigh)."""
    def __init__(s, P, N, part): s.P, s.N, s.H, s.z0, s.part, s.k = P, N, np.ptp(P[:, 2]), P[:, 2].min(), part, {}
    def __call__(s, v, on):
        if (v, on) not in s.k:
            own = np.ones(len(s.P), bool) if not on else s.part[on] > .02
            a = np.radians(TURN[v]); U = np.c_[s.P @ [np.cos(a), np.sin(a), 0], s.P[:, 2] - s.z0]; d = s.P @ [-np.sin(a), np.cos(a), 0]; f = -(s.N @ [-np.sin(a), np.cos(a), 0])
            c = np.floor(U / .004).astype(int); c -= c.min(0) - 1; w = c.max(0) + 2; Z = np.full(w, 9.); np.minimum.at(Z, (c[own, 0], c[own, 1]), d[own]); Z = np.minimum.reduce([np.roll(Z, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)])
            seen = own & (d < Z[c[:, 0], c[:, 1]] + .022) & (f > -.35); i = np.flatnonzero(seen); s.k[v, on] = U * 100 / s.H, i, f, cKDTree(U[i] * 100 / s.H)
        return s.k[v, on]

def full(t):
    """How full a muscle is, t = 0 at its outline, 1 where it is fullest: a round-bottomed crease, then a belly."""
    x = np.clip((t + .12) / 1.12, 0, 1); return .55 * x * x * (3 - 2 * x) + .45 * (1 - (1 - x) ** 2)

def swell(views, shapes):
    """-> (how far each point swells in metres, how much of his own relief gives way). Each point goes by the view that faces it best, so a
    muscle drawn from the side cannot fill in a crease drawn from the front."""
    n = len(views.P); M, C = {v: np.zeros(n) for v in TURN}, {v: np.zeros(n) for v in TURN}; X = np.zeros(n)
    for q in shapes:
        line = 'r' in q; p = np.array(q['pts'], float); e = np.broadcast_to(np.array(q.get('edge', 2), float), len(p)); g = curve(p, e, not line); on = q.get('on')
        for m in ((1, -1) if q.get('both', True) else (1,)):
            v = q['view'] if m > 0 else OTHER[q['view']]; U, seen, face, tree = views(v, on); b = g[:, :2] * [m, 1]
            d, i = tree.query(b); ok = d < .45; B = views.P[seen[i[ok]]]; w = g[ok][:, 2]
            if not len(B): print('!! nothing under', q.get('n'), v); continue
            if line:
                D, j = cKDTree(B).query(views.P[seen], distance_upper_bound=(q['r'] + .2 * w.max()) * views.H / 100); k = np.isfinite(D); near, D, j = seen[k], D[k], j[k]; t = (q['r'] - D * 100 / views.H) / w[j]
                f = j / max(1, len(B) - 1); k = 1 if not q.get('taper', .2) else .1 + .9 * ramp(np.minimum(f, 1 - f), 0, q.get('taper', .2))
            else:
                r = .13 * w.max(); S = U[seen]; near = seen[((S > b.min(0) - r) & (S < b.max(0) + r)).all(1)]; D, j = cKDTree(B).query(views.P[near]); t = D * 100 / views.H / w[j] * np.where(inside(b, U[near]), 1, -1); k = 1
            h = q['mm'] * .001 * full(t) * k * (views.part[on][near] if on else 1)
            if q.get('add'): X[near] += h * ramp(face[near], .02, .34)      # lies over the others instead of beside them
            else: M[v][near] = np.maximum(M[v][near], h)
            C[v][near] = np.maximum(C[v][near], q.get('clear', 0) * ramp(t, -.1, .5))
    limb = (views.part['arm'] + views.part['leg']).clip(0, 1); own = [(None, limb < .5), ('arm', (views.part['arm'] >= views.part['leg']) & (limb >= .5)), ('leg', (views.part['leg'] > views.part['arm']) & (limb >= .5))]; W = {}
    for v in TURN:
        w = np.zeros(n)
        for on, mine in own: _, seen, face, _ = views(v, on); i = seen[mine[seen]]; w[i] = np.clip((face[i] + .36) / 1.36, 1e-3, 1) ** 5
        W[v] = w * (limb if v in ('left', 'right') else 1)
    T = np.maximum(sum(W.values()), 1e-12); mix = lambda A: sum(W[v] * A[v] for v in TURN) / T
    return mix(M) + X, mix(C)
