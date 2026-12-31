"""WHERE A PATTERN ALONG A HEM LIES: for every drawn point of a skirt, a hanging strip or a robe, measured on the cloth itself, how far it is along the hem (from the middle of his back, or of the strip; to the right as
one looks at the cloth from outside), how far up from the hem, and on a robe also how far in from its open front and how far up along that. The game's woven patterns (its src/player/model/trim.js) are laid on by these.
packed(F, P, k, {a cloth's material: (triangles of its outside, kind)}): that for all the drawn points of a set of clothes, as its file holds it, in units of the game (k: how long one is, m).
hem(P, T, kind): P the points in the modelling pose (metres, z up, he faces -y), T the triangles of the outside alone, kind 'skirt', 'strips' or 'robe'. Returns (n, 2) or, for a robe, (n, 4), and half the hem's length for each piece."""
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve; from scipy.sparse.csgraph import connected_components
STEP = 2.5e-4; UP, IN, FAR = 0.56, 0.24, 0.6          # (no pattern reaches higher up from the hem, nor further in from an open front; and what is said of the rest)
def packed(F, P, k, cloths):
    P = np.asarray(P, float); by = max(4 if kind == 'robe' else 2 for _, kind in cloths.values()); at = np.full((len(P), by), FAR); at[:, 0] = 0; half = {}
    for mat, (T, kind) in cloths.items():
        if kind == 'skirt': part = connected_components(coo_matrix((np.ones(2 * len(T)), (np.r_[T[:, 0], T[:, 0]], np.r_[T[:, 1], T[:, 2]])), (len(P),) * 2), False)[1]; low = T.ravel()[P[T.ravel(), 2].argmin()]; T = T[part[T[:, 0]] == part[low]]          # (the tunic above the sash is a cloth of its own)
        o, h, _ = hem(P, T, kind); u = np.unique(T); at[u] = o[u]; half[mat] = [round(float(x) / k, 4) for x in ([max(h[:1])] + ([min(h[1:])] if kind == 'robe' else []))]
    return dict(at=F.put(np.round(at / k / STEP), 'i2', STEP), by=by, half=half)
def loops(T):
    """the open edges, each a ring of points with the cloth on its left as seen from outside"""
    e = np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]; u, i, c = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True); nxt = dict(e[i[c == 1]].tolist()); out = []
    while nxt:
        a, b = nxt.popitem(); L = [a]
        while b != a: L.append(b); b = nxt.pop(b)
        out.append(np.array(L))
    return out
def sides(X, w=0.02, sharp=35):
    """a ring's straight stretches: where it turns by more than so many degrees within w before and after is a corner. Lists of places in the ring, corners in both"""
    n = len(X); s = np.r_[0, np.cumsum(np.linalg.norm(np.roll(X, -1, 0) - X, axis=1))]; at = lambda t: np.stack([np.interp(t % s[-1], s, np.r_[X[:, c], X[:1, c]]) for c in range(3)], -1)
    a, b = X - at(s[:-1] - w), at(s[:-1] + w) - X; t = np.degrees(np.arccos(np.clip((a * b).sum(1) / np.linalg.norm(a, axis=1) / np.linalg.norm(b, axis=1), -1, 1)))
    c = [i for i in np.flatnonzero(t > sharp) if t[i] >= t[(i + np.arange(-3, 4)) % n].max() and not any(t[(i - k) % n] == t[i] for k in (1, 2, 3))]; return [np.arange(p, q + (n if q <= p else 0) + 1) % n for p, q in zip(c, c[1:] + c[:1])]
def away(P, T, d):
    """how far every point is from where d is a number already, over the cloth"""
    c, a, b = np.r_[T[:, 0], T[:, 1], T[:, 2]], np.r_[T[:, 1], T[:, 2], T[:, 0]], np.r_[T[:, 2], T[:, 0], T[:, 1]]; e, f = P[b] - P[a], P[c] - P[a]; l, m, o = np.linalg.norm(e, axis=1), np.linalg.norm(f, axis=1), np.linalg.norm(P[c] - P[b], axis=1)
    x = (e * f).sum(1) / l; y = np.sqrt(np.maximum(m * m - x * x, 0)); d = d.copy()
    for _ in range(2000):
        da, db = d[a], d[b]
        with np.errstate(all='ignore'): g = (db - da) / l; h = np.sqrt(1 - g * g); foot = x - g / h * y; new = np.where((np.abs(g) < 1) & (foot >= 0) & (foot <= l), da + g * x + h * y, np.minimum(da + m, db + o))
        was = d.copy(); np.minimum.at(d, c, np.where(np.isfinite(new), new, np.inf))
        new = np.isfinite(d) & ~np.isfinite(was); old = np.isfinite(was)
        if not new.any() and np.max(was[old] - d[old]) < 1e-6: break
    return d
def across(P, T, d, at, val, reach, even=0.):
    """a number that goes along the edge which d is counted from, kept the same straight in from it. at, val: the edge's points and what it is there; even: how much is asked of it to run on evenly to the right besides"""
    T = T[(d[T] < reach).any(1)]; e1, e2 = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; N = np.cross(e1, e2); A2 = np.linalg.norm(N, axis=1); ok = A2 > 1e-10; T, N, A2 = T[ok], N[ok] / A2[ok, None], A2[ok]; m, n = len(T), len(P)
    G = np.stack([np.cross(N, P[T[:, (k + 2) % 3]] - P[T[:, (k + 1) % 3]]) / A2[:, None] for k in range(3)], 1); U = np.einsum('tkc,tk->tc', G, d[T]); U /= np.linalg.norm(U, axis=1)[:, None] + 1e-12; V = np.cross(U, N); w = np.sqrt(A2 / 2)          # (in over the cloth, and to the right of that seen from outside)
    row = lambda D, w: coo_matrix((np.einsum('tkc,tc->tk', G, D).ravel() * np.repeat(w, 3), (np.repeat(np.arange(m), 3), T.ravel())), (m, n)).tocsr(); A, B = row(U, w), row(V, w * (even or 0.05)); H = (A.T @ A + B.T @ B).tocsr(); r = B.T @ (w * even)
    free = np.zeros(n, bool); free[T.ravel()] = True; free[at] = False; out = np.zeros(n); out[at] = val; i = np.flatnonzero(free); out[i] = spsolve((H[i][:, i] + diags(np.full(len(i), 1e-12))).tocsc(), r[i] - H[i][:, at] @ out[at]); return out
def hem(P, T, kind):
    P = np.asarray(P, float); n = len(P); used = np.unique(T); out = np.full((n, 4 if kind == 'robe' else 2), FAR); out[:, 0] = 0; long = lambda X: np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; hems, fronts = [], []
    for L in loops(T):
        X = P[L]
        if len(L) < 40: continue
        for s in sides(X):
            S = L[s]; Y = P[S]; d = np.abs(np.diff(Y, axis=0)).sum(0); flat = d[2] < 0.35 * (d[0] + d[1]); low = Y[:, 2].max() < (0.4 if kind == 'robe' else 0.8)
            if flat and low and len(s) > 3: hems.append(S)
            elif kind == 'robe' and len(s) > 40 and Y[:, 2].min() < 0.4: fronts.append(S)
    a = np.full(n, np.inf); val = np.zeros(n)          # (a ring goes with the cloth on its left: along a hem that is to the right, seen from outside)
    mid = lambda S: long(P[S]) - long(P[S])[-1] / 2
    if kind == 'skirt':
        back = max(hems, key=lambda S: P[S, 1].mean()); v = mid(back); val[back] = v; half = v[-1]; rest = [S for S in hems if S is not back]
        for S in rest: l = long(P[S]); val[S] = half + l if P[S, 0].mean() < 0 else -half - (l[-1] - l)          # (round his right side to the front, and round his left)
        half = [max(np.abs(val[S]).max() for S in hems)]
    else:
        half = []
        for S in hems: val[S] = mid(S); half.append(val[S].max())
    whole = T
    if kind == 'skirt':          # (above its slit in front the two halves are one cloth, and there the hem's two ends meet: left out)
        E = np.unique(np.concatenate([L for L in loops(T) if P[L, 2].min() < 0.8])); E = E[(np.abs(P[E, 0]) < 0.03) & (P[E, 1] < 0)]; x = P[E, 0].mean(); top = P[E, 2].max(); X, Z = P[T, 0], P[T, 2].max(1); whole = T[~((P[T, 1].mean(1) < 0) & (Z > top - 1e-4) & (np.abs(X - x).min(1) < 0.02))]
    H = np.unique(np.concatenate(hems)); a[H] = 0; up = away(P, T, a); al = across(P, whole, up, H, val[H], UP, 0.12); near = np.isfinite(up) & (up < FAR); out[near, 1] = up[near]; inside = np.zeros(n, bool); inside[T[(up[T] < UP).any(1)].ravel()] = True; out[inside, 0] = al[inside]
    if kind == 'robe':
        f = np.full(n, np.inf); run = np.zeros(n); F = []
        for S in fronts:
            l = long(P[S]); first = P[S[0], 2] < 0.4 and P[S[-1], 2] < 0.4; way = np.minimum(l, l[-1] - l) if first else l if P[S[0], 2] < P[S[-1], 2] else l[-1] - l; run[S] = way; F.append(S); half.append(l[-1] / (2 if first else 1))
        F = np.unique(np.concatenate(F)); f[F] = 0; in_ = away(P, T, f); ru = across(P, T, in_, F, run[F], IN); near = in_ < FAR; out[near, 2] = in_[near]; w = np.zeros(n, bool); w[T[(in_[T] < IN).any(1)].ravel()] = True; out[:, 3] = 0; out[w, 3] = ru[w]
    return out, half, dict(hems=hems, fronts=fronts)
