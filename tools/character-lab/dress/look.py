"""Quick looks while fitting: shapes drawn flat on, by scattering points over their triangles into a depth picture. Not for judging him (studio.py and the game's own page do that)."""
import numpy as np
from PIL import Image
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def normals(P, T):
    n = np.zeros_like(P); c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, k], c) for k in range(3)]; return unit(n)
def draw(meshes, turn=0., h=900, w=520, at=(0, 0, .93), high=1.95, tilt=0., both=True):
    """meshes: [(points (metres, z up, facing -y), triangles, colour 0..1)]; turn: degrees he is turned about the upright (0: seen from ahead, 90: his left side)"""
    a, b = np.radians(turn), np.radians(tilt); R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]).T; X = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]]); M = X @ R; k = h / high
    Z = np.full(h * w, np.inf); C = np.zeros((h * w, 3)); C[:] = (.16, .17, .19); L = unit(np.array([-.45, -.75, .6]))
    for P, T, col, *_ in meshes:
        P = (np.asarray(P) - np.asarray(at)) @ M.T; N = normals(P, T) @ np.eye(3); q = np.c_[P[:, 0] * k + w / 2, h / 2 - P[:, 2] * k]; A, B, D = q[T[:, 0]], q[T[:, 1]], q[T[:, 2]]; ar = np.abs((B[:, 0] - A[:, 0]) * (D[:, 1] - A[:, 1]) - (B[:, 1] - A[:, 1]) * (D[:, 0] - A[:, 0])) / 2
        m = np.maximum(np.ceil(np.sqrt(np.maximum(ar, 1e-9) * 6)).astype(int), 1).clip(1, 60)
        for n in np.unique(m):
            t = T[m == n]; g = np.array([(i, j) for i in range(n) for j in range(n - i)], float); u = (g + 1 / 3) / n; g2 = np.array([(i, j) for i in range(n - 1) for j in range(n - 1 - i)], float).reshape(-1, 2); u = np.r_[u, (g2 + 2 / 3) / n]; W = np.c_[1 - u.sum(1), u]
            p = np.einsum('sk,tkc->tsc', W, P[t]).reshape(-1, 3); nn = unit(np.einsum('sk,tkc->tsc', W, N[t]).reshape(-1, 3)); x = (p[:, 0] * k + w / 2).astype(int); y = (h / 2 - p[:, 2] * k).astype(int); ok = (x >= 0) & (x < w) & (y >= 0) & (y < h); i = y[ok] * w + x[ok]; d = p[ok, 1]; nn = nn[ok]
            o = np.argsort(-d, kind='stable'); i, d, nn = i[o], d[o], nn[o]; j, first = np.unique(i[::-1], return_index=True); first = len(i) - 1 - first; near = d[first] < Z[j]; j, f = j[near], first[near]; Z[j] = d[f]
            back = nn[f][:, 1] > 0; s = nn[f] * np.where(back, -1, 1)[:, None] if both else nn[f]; li = .32 + .68 * np.clip(s @ L, 0, 1); C[j] = np.asarray(col if np.ndim(col) == 1 else col) * li[:, None]
    return Image.fromarray((np.clip(C, 0, 1).reshape(h, w, 3) ** (1 / 1.6) * 255).astype('u1'))
def row(ims, out, gap=6):
    h = max(i.height for i in ims); o = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) - 1), h), (20, 20, 22)); x = 0
    for i in ims: o.paste(i, (x, 0)); x += i.width + gap
    o.save(out, quality=90) if str(out).endswith('jpg') else o.save(out); return o
