"""Shapes for cutting cloth from: a smooth form round him (a field of distances), its surface as triangles of one size, and scissors.
Metres, z up, facing -y, in his modelling pose (arms a little out)."""
import os, sys
import numpy as np
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H_, '..', 'dress'), os.path.join(H_, '..', 'motion')]
from closet import *
from fit import shares, group_new, finer
from scipy.spatial import cKDTree, ConvexHull
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
import scipy.sparse as sp
import look
def smoothstep(x, a, b): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def ring(T, n):
    e = np.unique(np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1), axis=0); M = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); return e, M
def soften(P, T, rounds, k=.5):
    """his skin with the muscle smoothed off it, and no thinner for it (Taubin)"""
    _, M = ring(T, len(P)); D = sp.diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M; Q = P.copy()
    for _ in range(rounds): Q = Q + k * (D @ Q - Q); Q = Q - (k + .03) * (D @ Q - Q)
    return Q
class Field:
    """distances on a grid of cells, inside below nothing"""
    def __init__(s, lo, hi, cell): s.lo, s.cell = np.array(lo, float), cell; s.n = np.ceil((np.array(hi) - lo) / cell).astype(int) + 1; s.ax = [s.lo[i] + np.arange(s.n[i]) * cell for i in range(3)]
    def grid(s): return np.stack(np.meshgrid(*s.ax, indexing='ij'), -1).reshape(-1, 3)
    def read(s, V, P): return map_coordinates(V, ((P - s.lo) / s.cell).T, order=1, mode='nearest')
    def surface(s, V, at=0.):
        from skimage.measure import marching_cubes; P, T, *_ = marching_cubes(V, at, spacing=(s.cell,) * 3); P = P + s.lo; n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); g = np.stack([s.read(V, P + d) - s.read(V, P - d) for d in np.eye(3) * s.cell], 1); return P.astype(float), (T if (n * g[T[:, 0]]).sum() > 0 else T[:, ::-1]).astype(int)
def off_skin(N, T, Q, far=.12):
    """how far each place is from his skin, inside below nothing"""
    F, FT = finer(N, T); n = look.normals(F, FT); t = cKDTree(F); d, i = t.query(Q, distance_upper_bound=far, workers=4); ok = np.isfinite(d); out = np.full(len(Q), far); v = Q[ok] - F[i[ok]]; s = (v * n[i[ok]]).sum(1); out[ok] = np.where(np.abs(s) > .5 * d[ok], np.sign(s) * d[ok], s); return out
def blend(a, b, k):
    """both together, the hollow where they meet filled to a round of about k"""
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def limb(Q, pts, rad):
    """distance from a bent tube through these points, its thickness given at each"""
    out = np.full(len(Q), 9.)
    for a, b, ra, rb in zip(pts[:-1], pts[1:], rad[:-1], rad[1:]): d = b - a; t = np.clip((Q - a) @ d / (d @ d), 0, 1); out = np.minimum(out, np.linalg.norm(Q - a - np.outer(t, d), axis=1) - (ra + (rb - ra) * t))
    return out
def clip(P, T, f, *also):
    """the cloth where f is below nothing, cut clean along the line (also: values carried along with the points)"""
    P, T, f = P.copy(), T.copy(), f.copy(); f[np.abs(f) < 1e-6] = -1e-6; s = f[T] > 0; n = s.sum(1); keep = T[n == 0]; new, Pn, An, k = {}, [], [[] for _ in also], len(P); out = [keep]
    def mid(i, j):
        key = (min(i, j), max(i, j))
        if key not in new: t = f[i] / (f[i] - f[j]); new[key] = k + len(Pn); Pn.append(P[i] + (P[j] - P[i]) * t); [A.append(q[i] + (q[j] - q[i]) * t) for A, q in zip(An, also)]
        return new[key]
    add = []
    for t, u in zip(T[(n > 0) & (n < 3)], s[(n > 0) & (n < 3)]):
        if u.sum() == 1: r = int(np.argmax(u)); a, b, c = t[r], t[(r + 1) % 3], t[(r + 2) % 3]; ab, ac = mid(a, b), mid(a, c); add += [[ab, b, c], [ab, c, ac]]
        else: r = int(np.argmin(u)); a, b, c = t[r], t[(r + 1) % 3], t[(r + 2) % 3]; add += [[a, mid(a, b), mid(a, c)]]
    T = np.concatenate([keep, np.array(add, int).reshape(-1, 3)]); P = np.r_[P, np.array(Pn).reshape(-1, 3)]; use, T = np.unique(T, return_inverse=True); T = T.reshape(-1, 3); more = [np.concatenate([q, np.array(A).reshape((-1,) + q.shape[1:])])[use] for q, A in zip(also, An)]; return (P[use], T, *more)
def largest(P, T):
    from scipy.sparse.csgraph import connected_components; _, M = ring(T, len(P)); _, l = connected_components(M, False); b = np.bincount(l[T[:, 0]]).argmax(); T = T[l[T[:, 0]] == b]; use, T = np.unique(T, return_inverse=True); return P[use], T.reshape(-1, 3)
def even(P, T, size, rounds=12, keep=True):
    """the same surface in triangles of about one size, its edges left where they are"""
    import pymeshlab as ml; m = ml.MeshSet(verbose=False); m.add_mesh(ml.Mesh(P, T)); m.meshing_isotropic_explicit_remeshing(iterations=rounds, targetlen=ml.PureValue(size), featuredeg=50, checksurfdist=True, maxsurfdist=ml.PureValue(size * .3), adaptive=False); q = m.current_mesh(); return q.vertex_matrix().copy(), q.face_matrix().astype(int).copy()
def rims(T):
    """the open edges, as loops of points in order"""
    e = np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]; k = {(a, b) for a, b in e.tolist()}; nxt = {a: b for a, b in k if (b, a) not in k}; out = []
    while nxt:
        a, b = nxt.popitem(); L = [a]
        while b in nxt: L.append(b); b = nxt.pop(b)
        out.append(np.array(L))
    return sorted(out, key=len, reverse=True)
