"""Smoothing in real sizes on a mesh of quads."""
import numpy as np
from scipy import sparse as sp
from scipy.sparse import linalg as la

class Skin:
    """A fine quad mesh and real-size smoothing on it (cotangent weights, so point spacing does not matter)."""
    def __init__(s, P, Q):
        s.P, s.Q = P, Q; T = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; n = len(P); I, J, W, A = [], [], [], np.zeros(n)
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
            i, j, k = T[:, a], T[:, b], T[:, c]; u, v = P[i] - P[k], P[j] - P[k]; cr = np.linalg.norm(np.cross(u, v), axis=1)
            w = np.clip(.5 * (u * v).sum(1) / np.maximum(cr, 1e-12), .01, 5); I += [i, j]; J += [j, i]; W += [w, w]; A += np.bincount(k, cr / 6, n)
        W = sp.coo_matrix((np.concatenate(W), (np.concatenate(I), np.concatenate(J))), (n, n)).tocsr(); s.L = sp.diags(np.asarray(W.sum(1)).ravel()) - W; s.M = sp.diags(A); s.area = A
    def blur(s, X, sigma, steps=2):
        S = (s.M + sigma ** 2 / 2 / steps * s.L).tocsc(); D = sp.diags(1 / S.diagonal()); X = np.asarray(X, float); one = X.ndim == 1; X = X[:, None] if one else X
        for _ in range(steps): B = s.M @ X; X = np.stack([la.cg(S, B[:, c], x0=X[:, c], rtol=1e-5, maxiter=300, M=D)[0] for c in range(X.shape[1])], 1)
        return X[:, 0] if one else X
    def normals(s, X):
        n = np.zeros_like(X); f = np.cross(X[s.Q[:, 2]] - X[s.Q[:, 0]], X[s.Q[:, 3]] - X[s.Q[:, 1]])
        for i in range(4): np.add.at(n, s.Q[:, i], f)
        return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
