"""HER SHORTS AND SPORTS TOP. She never stands in a picture or a file without them. Both are cut on her own skin and drawn tight over it the way stretch
cloth lies: over every hollow in a straight line, never into it, and nothing of the skin underneath shows through. Where the edges run is written down
once, on the untouched body in the modelling pose, point by point; so they stay at the same places on her whatever her build or stance."""
import multiprocessing as mp
import numpy as np
from scipy import sparse as sp
from scipy.sparse import linalg as la
from scipy.spatial import cKDTree
from her import Skin, quads, ramp, unit
from plain import FORK, parting
THICK = .0016
LOW = [0, 40, 90, 140, 180], [1.154, 1.157, 1.164, 1.170, 1.172]              # the lower edge of the top round her ribs, degrees from the front and height
BELT = [0, 35, 90, 140, 180], [1.000, 1.004, 1.022, 1.026, 1.020]             # the upper edge of the shorts

def fields(P, W, i):
    """How far inside each garment every point lies, in metres (below 0: bare skin). P: the untouched body, 1.75 m, modelling pose; W, i: its shares and the joints' numbers."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; arm = sum(W[:, i[n + s]] for s in ('.L', '.R') for n in ('upperarm', 'forearm', 'hand')); far = sum(W[:, i[n + s]] for s in ('.L', '.R') for n in ('forearm', 'hand')); mid = np.interp(z, [.9, 1.0, 1.1, 1.25, 1.4], [.01, -.02, -.05, -.045, .0]); phi = np.degrees(np.arctan2(x, -(y - mid)))
    front = ramp(-(y - np.interp(z, [1.2, 1.3, 1.4, 1.46], [-.045, -.03, .0, .02])), -.012, .012)
    # the top: a band round her ribs, a round neck in front, a lower one behind, straps on the middle of her shoulders
    # over the shoulder the straps make up for how her skin draws in there, so that they run straight; millimetres, by how far front to back
    over = np.interp(y, [-.085, -.065, -.055, -.045, -.035, -.025, -.015, .015, .035, .065], [0, 1.9, 2.6, 5, 8.4, 8.2, 5.8, 4.9, 3, 1.4]) * .001 * ramp(z, 1.36, 1.40); out = np.interp(y, [-.085, -.065, -.045, -.025, .065], [0, 1, 4, 5, 5]) * .001 * ramp(z, 1.36, 1.40)
    def neck(z0, z1, wide): t = np.clip((z1 - z) / (z1 - z0), 0, 1); wide = wide + over; hole = np.where(z > z0, wide * np.sqrt(np.clip(1 - t ** 2.2, 0, 1)), 0); return np.where(z > z0, x - hole, np.hypot(z0 - z, 0) + 0 * x)
    f_neck = front * neck(1.314, 1.40, .082) + (1 - front) * neck(1.288, 1.40, .082)
    t = np.clip((1.40 - z) / .152, 0, 1.2); side = .117 + .018 * t ** 2 + .15 * t ** 8 + out; low = np.interp(np.clip(phi, 0, 180), *LOW)
    top = np.minimum(np.minimum(z - low, f_neck), np.minimum(side - x, np.where(z > 1.40, 1, (.45 - arm) * .05))); top = np.where((far > .02) | (z < 1.0) | (z > 1.50), -.05, top)
    # the shorts: a waistband below the navel, legs that end on the upper thigh
    belt = np.interp(np.clip(phi, 0, 180), *BELT); leg = .452 * 1.75 + .20 * (x - .09) - .25 * y; shorts = np.minimum(belt - z, z + parting(P) - leg); shorts = np.where(arm + far > .3, -.05, shorts)
    return top, shorts

def cut(P, Q, f, *more):
    """The part of the net where f > 0, cut clean along f = 0. more: values at the points that go along. -> points, triangles, the edge as pairs of points, values"""
    T = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; T = T[(T[:, 0] != T[:, 2]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 1])]; f = np.where(abs(f) < 1e-7, 1e-7, f); on = f > 0; k = on[T].sum(1); whole = T[k == 3]; new, pts, tri, rim = {}, [], [list(t) for t in whole], []
    def at(a, b):
        e = (min(a, b), max(a, b))
        if e not in new: t = f[e[0]] / (f[e[0]] - f[e[1]]); new[e] = len(P) + len(pts); pts.append((e[0], e[1], t))
        return new[e]
    for t, n in zip(T[(k == 1) | (k == 2)], k[(k == 1) | (k == 2)]):
        j = int(np.flatnonzero(on[t] == (n == 1))[0]); a, b, c = t[j], t[(j + 1) % 3], t[(j + 2) % 3]; p, q = at(a, b), at(a, c)
        if n == 1: tri.append([a, p, q]); rim.append((p, q))
        else: tri += [[p, b, c], [p, c, q]]; rim.append((q, p))
    I = np.array([[a, b] for a, b, _ in pts]); t = np.array([t for *_, t in pts])[:, None]; join = lambda A: np.concatenate([A, A[I[:, 0]] * (1 - (t if A.ndim > 1 else t[:, 0])) + A[I[:, 1]] * (t if A.ndim > 1 else t[:, 0])]); tri = np.array(tri); A = [join(np.asarray(a, float)) for a in (P,) + more]
    use = np.unique(tri); to = np.full(len(A[0]), -1); to[use] = np.arange(len(use)); return (A[0][use], to[tri], to[np.array(rim)]) + tuple(a[use] for a in A[1:])

def biggest(n, T):
    g = sp.coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (n, n)); _, lab = sp.csgraph.connected_components(g, directed=False); return lab == np.bincount(lab).argmax()

def flow(P, T):
    """The mesh's own smoothing (cotangent weights) and the skin each point has."""
    n = len(P); I, J, W, A = [], [], [], np.zeros(n)
    for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
        i, j, k = T[:, a], T[:, b], T[:, c]; u, v = P[i] - P[k], P[j] - P[k]; cr = np.linalg.norm(np.cross(u, v), axis=1); w = np.clip(.5 * (u * v).sum(1) / np.maximum(cr, 1e-12), .02, 4); I += [i, j]; J += [j, i]; W += [w, w]; A += np.bincount(k, cr / 6, n)
    W = sp.coo_matrix((np.concatenate(W), (np.concatenate(I), np.concatenate(J))), (n, n)).tocsr(); return sp.diags(np.asarray(W.sum(1)).ravel()) - W, np.maximum(A, 1e-9)

def normals(P, T):
    n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, i], f) for i in range(3)]; return unit(n)

def tight(P, N, C, T, rim, held, snug, go=0, rounds=26, reach=.022):
    """Cloth on the skin P (facing N), drawn tight. C: its points on the skin, held: those that stay there (edges, bands). snug: how far off the skin each lies, go: where else it is pulled."""
    L, A = flow(C, T); tree = cKDTree(P); fix = held.copy(); fix[np.unique(rim)] = True; free = ~fix; i = tree.query(C)[1]; X = C + N[i] * snug[:, None] + go
    def solver(r): K = (sp.diags(A) + r ** 2 / 2 * L).tocsr(); return la.splu(K[free][:, free].tocsc()), K[free][:, fix]
    for k in range(rounds):
        if k in (0, rounds - 6): S, B = solver(reach if k == 0 else reach / 4)
        X[free] = S.solve(A[free, None] * X[free] - B @ X[fix])
        d, i = tree.query(X, 4); o = ((X[:, None] - P[i]) * N[i]).sum(-1); near = np.where(d < d[:, :1] + .004, o, np.inf).min(1); j = np.where(d < d[:, :1] + .004, o, np.inf).argmin(1); push = free & (near < snug); X[push] += N[i[np.arange(len(X)), j]][push] * (snug - near)[push, None]
    return X

def finer(X, T, *more):
    """Every triangle in four."""
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, j = np.unique(E, axis=0, return_inverse=True); j = j.ravel() + len(X); a, b, c = np.split(j, 3); mid = lambda A: np.concatenate([A, (A[u[:, 0]] + A[u[:, 1]]) / 2])
    return (mid(X), np.concatenate([np.stack(t, 1) for t in ((T[:, 0], a, c), (a, T[:, 1], b), (c, b, T[:, 2]), (a, b, c))])) + tuple(mid(m) for m in more)

def from_edge(B, rim):
    """How far each point is from the garment's edge, the edge taken as a line and not as its points."""
    return cKDTree(np.concatenate([B[rim[:, 0]] * (1 - t) + B[rim[:, 1]] * t for t in np.arange(0, 1, .125)])).query(B)[0]

def taut(C, rim, B, low=1.335):
    """The straps carry weight: their edges run straight from one high place to the next and do not dip into the hollow between them. -> how far each point of the rim moves.
    C: the garment's points, B: the same on the untouched body. A strap runs from front to back over the shoulder, so seen from her side its edge is the shortest way round her."""
    from scipy.ndimage import gaussian_filter1d
    from scipy.spatial import ConvexHull
    after = dict(rim.tolist()); out = np.zeros_like(C); left = set(after)
    while left:
        a = left.pop(); loop = [a]
        while (b := after.get(loop[-1])) is not None and b != a and b in left: left.discard(b); loop.append(b)
        i = np.array(loop); on = B[i, 2] > low
        if len(i) < 40 or on.all() or not on.any(): continue
        i = np.roll(i, -int(np.flatnonzero(~on)[0])); on = B[i, 2] > low; e = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0]))
        for f, g in zip(e[::2], e[1::2]):
            j = i[f:g]
            if len(j) < 40: continue
            q = C[j]; v = np.sort(ConvexHull(np.r_[q[:, 1:], [[q[:, 1].mean(), q[:, 2].min() - .5]]]).vertices); v = np.unique(np.r_[0, v[v < len(j)], len(j) - 1]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
            t = np.arange(0, s[-1], .001); way = np.stack([np.interp(s, t, gaussian_filter1d(np.interp(t, s, q[:, 0]), 14, mode='nearest'))] + [np.interp(s, s[v], q[v, k]) for k in (1, 2)], 1); way = np.stack([np.convolve(np.r_[np.full(9, way[0, k]), way[:, k], np.full(9, way[-1, k])], np.hanning(21)[1:-1] / np.hanning(21)[1:-1].sum(), 'valid') for k in range(3)], 1); out[j] = (way - q) * ramp(np.minimum(s, s[-1] - s), 0, .03)[:, None]
    return out

def sew(P, Q, N, over, f, base, name, bands, hem=.0085, strap=False, hold=None):
    """One garment on the skin P, Q as she stands. N: which way it faces; over: how deep the hollows are, edges run straight across them too; f: how far inside the garment each point lies; base: the skin in the modelling pose, along which widths are measured. bands: [(field of distance from an edge, how wide)], elastic that holds to the skin. hold: above 0 where the cloth is cut to lie on the skin and does not span the hollow.
    -> [(name, points, triangles)]: cloth, elastic, and the turned edge that closes them against the skin"""
    C, T, rim, B, over, near, *D = cut(P, Q, f, base, over, np.full(len(P), -1.) if hold is None else hold, *[d for d, _ in bands]); keep = biggest(len(C), T); to = np.cumsum(keep) - 1; T = to[T[keep[T].all(1)]]; rim = to[rim[keep[rim].all(1)]]; C, B, over, near, D = C[keep], B[keep], over[keep], near[keep], [d[keep] for d in D]
    far = from_edge(B, rim); tape = near > 0
    for d, (_, wide) in zip(D, bands): tape |= d < wide
    snug = THICK * (.45 + .55 * ramp(far, 0, .004)) + over; go = np.zeros_like(C)
    if strap: r = np.unique(rim); d, j = cKDTree(C[r]).query(C); go = taut(C, rim, B)[r][j] * (1 - ramp(d, .005, .03))[:, None]
    X = tight(P, N, C, T, rim, tape | (far < .004), snug, go)
    for _ in range(1): X, T, B, *D = finer(X, T, B, *D)
    count = np.bincount(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1) @ [1, len(X)] if False else np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0, return_inverse=True)[1].ravel()); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); one = count[np.unique(np.sort(E, 1), axis=0, return_inverse=True)[1].ravel()] == 1; rim = E[one]
    far = from_edge(B, rim); L, A = flow(X, T); inner = np.ones(len(X), bool); inner[np.unique(rim)] = False; K = (sp.diags(A) + .003 ** 2 / 2 * L).tocsr(); S = la.splu(K[inner][:, inner].tocsc()); X[inner] = S.solve(A[inner, None] * X[inner] - K[inner][:, ~inner] @ X[~inner]); n = normals(X, T)
    wide = np.full(len(X), -1.); [np.maximum(wide, w - d, out=wide) for d, (_, w) in zip(D, bands)]; rise = np.where(wide > -.5, .0009 * ramp(wide, -.0006, .0010), 0); rise = np.maximum(rise, .0007 * ramp(hem - far, -.0014, .0024)); rise *= 1 - .6 * ramp(.0016 - far, 0, .0016); X = X + n * rise[:, None]
    # the edge is turned in against the skin
    r = np.unique(rim); back = np.full(len(X), -1); back[r] = np.arange(len(r)); i = cKDTree(P).query(X[r])[1]; low = X[r] - N[i] * np.minimum(((X[r] - P[i]) * N[i]).sum(1) + .0012, .0030)[:, None]; V = np.concatenate([X[r], low]); k = len(r); a, b = back[rim[:, 0]], back[rim[:, 1]]; turn = np.concatenate([np.c_[b, a, a + k], np.c_[b, a + k, b + k]])
    out = []
    for nme, f in ((name, -wide), (name + ' band', wide)):          # the seam between cloth and elastic is cut clean too
        if (f > 0).any(): c, t, _, m = cut(X, T[:, [0, 1, 2, 2]], f, n); out.append((nme, c, t, unit(m)))
    return out + [(name + ' edge', V, turn, None)]

def dress(P, Q, base, f_top, f_shorts):
    """P, Q: her skin as she stands; base: the same points on the untouched body in the modelling pose. -> all parts of what she wears"""
    x, z = np.abs(base[:, 0]), base[:, 2]
    low = np.where((z < 1.25) & (x < .2), z - np.interp(np.clip(np.degrees(np.arctan2(x, -(base[:, 1] + .045))), 0, 180), *LOW), 1.)
    belt = np.where((z > .93) & (x < .2), np.interp(np.clip(np.degrees(np.arctan2(x, -(base[:, 1] + .02))), 0, 180), *BELT) - z, 1.)
    gusset = np.minimum(.012 - x, FORK + .020 - z); near = ramp(-x, -.034, -.014) * ramp(-z, -FORK - .045, -FORK - .020)          # the piece between the legs is cut to lie on her: stretched cloth would hang there like a hammock
    global _S; Q = quads(Q); _S = Skin(P, Q), Skin(base, Q); N = _S[0].normals(P)
    with mp.get_context('fork').Pool(3) as pool: top, shorts, flat = pool.starmap(_blur, [(1, np.clip(f_top, -.02, .02), .007), (1, np.clip(f_shorts, -.02, .02), .007), (0, P, .016)])
    over = _blur(0, ((flat - P) * N).sum(1).clip(0, .008), .005) * (1 - near)
    with mp.get_context('fork').Pool(2) as pool: return sum(pool.starmap(sew, [(P, Q, N, over, top, base, 'shorts top', [(low, .026)], .0085, True), (P, Q, N, over, shorts, base, 'shorts', [(belt, .024)], .0085, False, gusset)]), [])

def _blur(k, v, r): return _S[k].blur(v, r)
