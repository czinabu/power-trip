"""THE LAP: where the two halves of the skirt lie in front of him as he moves: taut from the belt over the crease of his hip and on along the
thigh, each half with its own leg, and as long as it is cut. His skin can't say that by itself: it folds up in the crease when a thigh rises,
and cloth that is kept near it crumples there. The solver keeps the front of the skirt (and the strips that hang over it) near this."""
from sew import *
LEAN = .19                         # how far outwards the end of a strip comes to lie on a thigh that rises, for every metre below the sash
NEAR, HELD = (.09, .16, .30), (.05, .06, .0)        # how far from there the front may be for every metre below the sash, and for its square; and how much more in the middle, where the halves meet: the shirt, and the strips
class Lap:
    def __init__(s, body, form, step=.02, rows=31, columns=np.arange(-12., 109., 6.)):
        """form: what the skirt is cut on (sew.Out)"""
        s.body = body; s.top, s.step, s.a = OBI[0], step, columns; z = s.top - np.arange(rows) * step; low = float(form.lo[2]) + .02; a = np.radians(columns); r = np.arange(.04, .40, .002); G = np.zeros((2, rows, len(a), 3))
        for h, k in enumerate((1, -1)):
            zz, aa = np.maximum(z, low)[:, None, None], a[None, :, None]; q = np.stack(np.broadcast_arrays(r * np.sin(aa) * k, -r * np.cos(aa), zz), -1); d = form.d(q.reshape(-1, 3)).reshape(q.shape[:3]); i = np.argmax(d >= 0, 2).clip(1); d1, d0 = np.take_along_axis(d, i[..., None], 2)[..., 0], np.take_along_axis(d, i[..., None] - 1, 2)[..., 0]; R = r[i - 1] + .002 * d0 / np.minimum(d0 - d1, -1e-6)          # (from inside out: his arms hang beside him)
            u, v = int((s.top - Hz(.80)) / step), int((s.top - low) / step); slope = (R[v] - R[u]) / ((v - u) * step); R = np.where(z[:, None] < low, R[v] + slope * (z[v] - z[:, None]), R); G[h] = np.stack([R * np.sin(a) * k, -R * np.cos(a), np.repeat(z[:, None], len(a), 1)], -1)
        s.G = G; S, T, W = body.skin; g = shares(W, body.r.names, group_new); W_ = []
        for h in (0, 1): own = (g[:, 4 - h] < .03) & (g[:, 1:3].sum(1) < .03) & (S[:, 2] < Hz(1.3)); w = tied(G[h].reshape(-1, 3), (S[own], None, W[own]), soft=.03).reshape(rows, len(a), -1); w = gaussian_filter1d(gaussian_filter1d(w, 1.2, axis=0, mode='nearest'), 1.2, axis=1, mode='nearest'); W_.append(w / w.sum(-1, keepdims=True))          # (each half goes with its own leg)
        s.W = np.stack(W_).reshape(-1, W.shape[1]); s.L = s.lengths(G); s.way = np.array([1., -1.])[:, None, None, None]; s.way = s.way * np.sign((s.out(G) * (G * [1, 1, 0])).sum()); s.M = None
    def lengths(s, X): return np.concatenate([np.zeros_like(X[:, :1, :, 0]), np.cumsum(np.linalg.norm(np.diff(X, axis=1), axis=-1), 1)], 1)
    def out(s, X): return unit(np.cross(np.gradient(X, axis=2), np.gradient(X, axis=1))) * s.way
    def lie(s, J, rounds=70):
        """both halves as he stands now: (places, which way is out), as grids"""
        X = skin_to(s.G.reshape(-1, 3), s.W, *J).reshape(s.G.shape); n = unit(gaussian_filter1d(s.out(X), 3, axis=1, mode='nearest')); m = n[:, 1:-1]
        for _ in range(rounds): d = ((.5 * (X[:, :-2] + X[:, 2:]) - X[:, 1:-1]) * m).sum(-1, keepdims=True); X[:, 1:-1] += m * np.maximum(d, 0)          # (hollows bridged)
        a = s.lengths(X); Y = X.copy()
        for h in (0, 1):
            for c in range(X.shape[2]):
                over = np.maximum(s.L[h, :, c] - a[h, -1, c], 0)[:, None] * unit(X[h, -1, c] - X[h, -2, c]); Y[h, :, c] = np.stack([np.interp(s.L[h, :, c], a[h, :, c], X[h, :, c, k]) for k in range(3)], -1) + over          # (as long as they are cut)
        return Y, s.out(Y)
    def take(s, P, half, share, lean):
        """the points it has to do with: where they are when he stands as they were cut, whose half they are on (0 his left, 1 his right), how far they go by it, and how far outwards each comes to lie when that thigh rises"""
        s.i = np.flatnonzero(share > 0); s.lean = lean[s.i]; s.f, s.h, p = share[s.i][:, None], half[s.i], P[s.i]; k = np.where(s.h == 0, 1, -1); s.M = [s.spots(p + np.outer(k * lean[s.i] * q, [1, 0, 0]), s.h) for q in (0, 1)]; G = s.G.reshape(-1, 3); s.d = ((p - s.M[0] @ G) * unit(s.M[0] @ s.out(s.G).reshape(-1, 3))).sum(1, keepdims=True); names = s.body.r.names; s.j = [names.index(n) for n in ('hips', 'thigh.L', 'shin.L', 'thigh.R', 'shin.R')]
    def spots(s, p, h):
        """places on the grids for points as they were cut"""
        R, C = s.G.shape[1:3]; v = ((s.top - p[:, 2]) / s.step).clip(0, R - 1.001); u = ((np.degrees(np.arctan2(p[:, 0] * np.where(h == 0, 1, -1), -p[:, 1])) - s.a[0]) / (s.a[1] - s.a[0])).clip(0, C - 1.001); r, c = v.astype(int), u.astype(int); fv, fu = v - r, u - c; at = (h * R + r) * C + c; k = np.arange(len(p))
        return sp.csr_matrix((np.concatenate([(1 - fv) * (1 - fu), (1 - fv) * fu, fv * (1 - fu), fv * fu]), (np.tile(k, 4), np.concatenate([at, at + 1, at + C, at + C + 1]))), (len(p), 2 * R * C))
    def raised(s, J):
        """how far each thigh is raised before him: 0 hanging, 1 well up"""
        W, X, _ = J; down = [qrot(W[s.j[0]] * [1, -1, -1, -1], X[s.j[k + 1]] - X[s.j[k]]) for k in (1, 3)]; return np.array([smoothstep(np.degrees(np.arctan2(-q[1], -q[2])), 12., 55.) for q in down])
    def carry(s, J, H):
        """where the cloth would be: his skin's word for it (H), but for the lap"""
        X, N = s.lie(J); X, N = X.reshape(-1, 3), N.reshape(-1, 3); k = s.raised(J)[s.h][:, None]; a, b = [M @ X + unit(M @ N) * s.d for M in s.M]; H = H.copy(); H[s.i] += (a + (b - a) * k - H[s.i]) * s.f; return H
def halves(P, Q):
    """of a tunic: whose half each point of the skirt is on (0 his left, 1 his right), and how far it belongs to the front (1) or the back (0)"""
    from scipy.sparse.csgraph import connected_components; from tailor import VENT; n = len(P); a = np.degrees(np.arctan2(np.abs(P[:, 0]), -P[:, 1])); z = P[:, 2]; e = edges(Q)
    def parts(m): k = m[e].all(1); l = connected_components(sp.coo_matrix((np.ones(k.sum()), e[k].T), (n, n)), False)[1]; return [np.flatnonzero((l == q) & m) for q in np.unique(l[m])]
    half = (P[:, 0] < 0).astype(int); share = 1 - smoothstep(a, 66, 100)
    for q in parts((z < SLIT - .001) & (a < 50)):
        if len(q) > 20: half[q] = int(P[q, 0].mean() < 0)
    for q in parts(z < VENT - .001):
        if len(q) < 60: continue
        back = P[q, 1].mean() > 0; k = smoothstep(z[q], VENT, VENT - .07); share[q] = share[q] * (1 - k) + (0 if back else 1) * k; half[q] = half[q] if back else int(P[q, 0].mean() < 0)
    return half, share * (z < OBI[0])
def nearness(P, share, strip=False):
    """how far each point of the skirt and of the strips' ends may be from where he would carry it"""
    z = P[:, 2]; d = np.maximum(OBI[0] - z, 0); a = np.degrees(np.arctan2(np.abs(P[:, 0]), -P[:, 1])); n = HELD if strip else NEAR; front = d * (n[0] + n[2] * (1 - smoothstep(a, 4, 34))) + d * d * n[1]; return .0015 + np.maximum(WAIST[0] - z, 0) * .03 + d * REACH * (.65 if strip else 1) * (1 - share) + front * share
def struts(P, use, part, far=.10, least=.80):
    """pairs a hand's breadth apart that may not come nearer each other than so much of it: cloth of some weight bends in rounds, and does not crumple. (use: which points; part: only pairs within one part)"""
    i = np.flatnonzero(use); t = cKDTree(P[i]); a = np.arctan2(P[i, 0], -P[i, 1]); side = np.stack([np.cos(a), np.sin(a), 0 * a], 1); down = np.tile([0, 0, -1.], (len(i), 1)); out = []
    for q in (down, side, unit(down + side), unit(down - side)): d, j = t.query(P[i] + q * far); m = (d < .014) & (part[i] == part[i[j.clip(0, len(i) - 1)]]); out.append(np.c_[i[m], i[j[m]]])
    E = np.unique(np.sort(np.concatenate(out), 1), axis=0); return E, -least * np.linalg.norm(P[E[:, 1]] - P[E[:, 0]], axis=1)
