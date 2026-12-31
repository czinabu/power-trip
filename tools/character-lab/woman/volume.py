"""WHAT AN OUTLINE CANNOT TELL. Between her outlines the picture's light says which way the skin faces; this finds the smoothest swelling, the same on both sides, that turns her skin the way the
sculpt's faces. Broad volumes only, about 4 cm across and more: "stiff" keeps finer things out, "held" keeps it small. Head, hands, feet and what the bra and briefs cover are left alone.
WOMAN_WORK=<folder> volume.py        fit.npz, muscle.npz -> volume.npz"""
import os, sys, time
import numpy as np
import scipy.sparse as sp, scipy.sparse.linalg as la
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body, clay, her
from clay import GREY, TALL, basis
from work import at

def bare(g, mask):
    """Where the picture shows skin: her outline without the bra and the briefs. g: the picture, grey"""
    y = np.arange(len(g))[:, None]; band = ((y > 185) & (y < 352)) | ((y > 438) & (y < 655)); d = ndi.binary_opening((g < 64) & band & mask, iterations=1); d = ndi.binary_fill_holes(ndi.binary_closing(np.pad(d, 20), iterations=14)[20:-20, 20:-20]); return mask & ~ndi.binary_dilation(d, iterations=2)

def swelling(h, stiff, held, rounds=4):
    light = h.light.mean(1); grey = h.picture.mean(2); Q = her.quads(h.Z['Q1']); i1 = cKDTree(h.P1).query(h.Z['P1'], workers=4)[1]; P = h.P1[i1]; n = len(P)
    # the same on both sides: one unknown for each pair of points
    m = cKDTree(h.Z['U1']).query(h.Z['U1'] * [-1, 1, 1], workers=4)[1]; half = np.flatnonzero(h.Z['U1'][:, 0] >= -1e-6); col = np.full(n, -1); col[half] = np.arange(len(half)); o = col < 0; col[o] = col[m[o]]; lost = col < 0; T = sp.csr_matrix((np.where(lost, 0, 1.), (np.arange(n), np.where(lost, 0, col))), (n, len(half)))
    still = sum(h.A[a][i1] for a in ('hand', 'head', 'foot')).clip(0, 1); S = her.Skin(P, Q); see = h.seen(h.P1); V = []
    slope = lambda f, e=1e-4: np.stack([(basis(her.unit(f + e * np.eye(3)[k])) @ light - basis(f) @ light) / e for k in range(3)], -1)
    for v in h.views:
        x0, x1 = v.x0, v.x0 + v.mask.shape[1]; X3 = see(v); I = clay.drawn(X3, h.Q, (x0 / GREY, x1 / GREY, 0, TALL / GREY), GREY)[1]; X = X3[i1]; ok = ndi.binary_erosion(bare(grey[:, x0:x1], v.mask), iterations=7) & ndi.binary_erosion(I > 0, iterations=7); g = ndi.gaussian_filter(np.where(ok, grey[:, x0:x1], 0), 2.2) / (ndi.gaussian_filter(ok.astype(float), 2.2) + 1e-3)
        c = X[Q].mean(1); u, w = (c[:, 0] * GREY - x0).astype(int), (TALL - c[:, 2] * GREY).astype(int); there = (u >= 0) & (u < ok.shape[1]) & (w >= 0) & (w < TALL); u, w = u.clip(0, ok.shape[1] - 1), w.clip(0, TALL - 1); f = I[w, u] - 1
        V.append((X, her.Skin(X, Q).normals(X), g[w, u], there & (f >= 0) & (abs(X3[h.Q[np.maximum(f, 0)]].mean(1)[:, 1] - c[:, 1]) < .012) & ok[w, u] & (still[Q].max(1) < .05)))
    edge = np.max([np.exp(-(vn[:, 1] / .12) ** 2) for _, vn, _, _ in V], 0); K = T.T @ (stiff * (S.L @ sp.diags(1 / S.area) @ S.L) + sp.diags(S.area * (held + 3e9 * still + 2e9 * edge))) @ T; d = np.zeros(n)          # her outlines stay where the fit laid them
    for r in range(rounds):
        H, y, off, count = K.copy(), -(K @ d[half]), 0, 0
        for X, vn, g, seen in V:
            Y = X + vn * d[:, None]; q = Q[seen]; a, b = Y[q[:, 2]] - Y[q[:, 0]], Y[q[:, 3]] - Y[q[:, 1]]; w = np.cross(a, b); L = np.linalg.norm(w, axis=1); f = w / L[:, None]; face = -f[:, 1]; e = g[seen] - basis(f) @ light; e = e - np.median(e[face > .3]); G = slope(f); G = G - (G * f).sum(1)[:, None] * f
            J = np.stack([(G * np.cross(-vn[q[:, 0]], b)).sum(1), (G * np.cross(a, -vn[q[:, 1]])).sum(1), (G * np.cross(vn[q[:, 2]], b)).sum(1), (G * np.cross(a, vn[q[:, 3]])).sum(1)], 1) / L[:, None]; k = (face > .3) * np.clip((face - .3) / .25, 0, 1) / (1 + (e / 14) ** 2) ** 2 / 36
            A = sp.csr_matrix((J.ravel(), (np.repeat(np.arange(len(q)), 4), q.ravel())), (len(q), n)) @ T; H = H + A.T @ sp.diags(k) @ A; y = y + A.T @ (k * e); off += (k * e ** 2).sum(); count += k.sum()
        d = T @ (d[half] + la.splu((H + sp.identity(len(half)) * 1e-9).tocsc(), permc_spec='MMD_AT_PLUS_A', options=dict(SymmetricMode=True, DiagPivotThresh=0.)).solve(y)); a = 1000 * abs(d[still < .1]); print(f'round {r + 1}: the light is off by {np.sqrt(off / count):.2f}, moved {np.median(a):.2f} mm typically, {a.max():.1f} most', flush=True)
    return her.Skin(h.P1, h.Q).blur(her.finer(h.Z['F'], h.Z['Q1'], 1, h.Z['Q3'], 3, d, h.P1, P), .009, 1)

if __name__ == '__main__': t = time.time(); h = body.Body(); np.savez(at('volume.npz'), D=swelling(h, h.r['stiff'], h.r['held'])); print(round(time.time() - t, 1), 's')
