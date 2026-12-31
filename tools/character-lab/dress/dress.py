"""HIM IN THE CLOTHES: what carry.py lays round him is made to hang as cloth does, tied to his own joints, and brought home to his modelling pose, where his rig binds.
python dress.py <jedi.json> <body-light.npz> <fit.npz> <dressed.npz> [picture.jpg]"""
from carry import *
from fit import finer, upright
from sizes import Hz, her
import scipy.sparse as sp, scipy.sparse.linalg as la, scipy.sparse.csgraph
short = lambda p: p['name'].split('__')[2]
def lap(T, n):
    e = np.unique(np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1), axis=0); M = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); return sp.identity(n) - sp.diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M
def weld(P, T, tol=1e-5):
    """points that lie in one place as one, so that a seam moves as one"""
    _, a, b = np.unique(np.round(P / tol).astype(np.int64), axis=0, return_index=True, return_inverse=True); b = b.ravel(); return a, b, b[T]
class Chart:
    """How far out he stands at every height and every way round, arms left out: z by angle (0 ahead, + to his left)."""
    Z, A = np.arange(.90, 1.561, .01), np.radians(np.arange(-180, 180, 5.))
    def __init__(s, N, T, g):
        P, T2, G = finer(N, T, g); m = (G[:, 1:3].sum(1) < .35) & (G[:, 5] < .3); P = P[m]; r = np.hypot(P[:, 0], P[:, 1]); a = np.arctan2(P[:, 0], -P[:, 1]); i = np.round((P[:, 2] - s.Z[0]) / .01).astype(int); j = np.round((a + np.pi) / np.radians(5)).astype(int) % len(s.A); ok = (i >= 0) & (i < len(s.Z)); R = np.zeros((len(s.Z), len(s.A))); np.maximum.at(R, (i[ok], j[ok]), r[ok])
        s.seen = R > .03; x = np.r_[-1:len(s.A) + 1]
        for k in range(len(R)):          # a gap (where an arm grows out of him) is bridged from its two sides
            q = np.flatnonzero(s.seen[k]); R[k] = np.interp(np.arange(len(s.A)), np.r_[q - len(s.A), q, q + len(s.A)], np.tile(R[k][q], 3)) if len(q) else 0
        s.R = s.soft(R, 1.2, 1.2)
    @staticmethod
    def soft(R, a, b):
        from scipy.ndimage import gaussian_filter1d as g; return g(g(R, a, axis=0, mode='nearest'), b, axis=1, mode='wrap')
    def read(s, M, P):
        from scipy.ndimage import map_coordinates; a = np.arctan2(P[:, 0], -P[:, 1]); return map_coordinates(np.c_[M, M[:, :1]], [np.clip((P[:, 2] - s.Z[0]) / .01, 0, len(s.Z) - 1), ((a + np.pi) / np.radians(5)) % len(s.A)], order=1)
    def hang(s, lo, hi):
        """what cloth held at the belt (lo) and over the shoulders bridges: the hollow under the breast and the small of the back"""
        D = np.zeros_like(s.R); i = np.flatnonzero((s.Z >= lo) & (s.Z <= hi))
        for j in range(len(s.A)):
            z, r = s.Z[i], s.R[i, j]; H = []
            for q in zip(z, r):
                while len(H) > 1 and (H[-1][1] - H[-2][1]) * (q[0] - H[-2][0]) <= (q[1] - H[-2][1]) * (H[-1][0] - H[-2][0]): H.pop()
                H.append(q)
            H = np.array(H); D[i, j] = np.interp(z, H[:, 0], H[:, 1]) - r
        return s.soft(D, 1.5, 1.6)
smooth = lambda x, a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
def out_from(P): d = P * [1, 1, 0]; return unit(d)
def onto_skin(X, T, want, N, NT, g, G, stiff=3., rounds=6):
    """a close-fitting piece laid at the distance `want` from his skin, smoothly"""
    a, b, F = weld(X, T); P0 = X[a]; w, G = want[a], G[a]; L = lap(F, len(a)); LL = (L.T @ L).tocsc(); S, ST, Sg = finer(N, NT, g); Sn = look.normals(S, ST); Y = P0.copy(); lu = la.splu((sp.identity(len(a)) + stiff * LL).tocsc())
    trees = [(k, np.flatnonzero(m)) for k, m in ((3, Sg[:, 3] > .3), (4, Sg[:, 4] > .3), (0, Sg[:, 1:3].sum(1) < .5))]; trees = [(k, i, cKDTree(np.c_[S[i], Sn[i] * .04])) for k, i in trees]
    for _ in range(rounds):
        n = look.normals(Y, F); y = Y.copy(); left = np.ones(len(Y), bool)
        for k, i, t in trees:
            m = left & ((G[:, k] > .6) if k else True); left[m] = False
            if m.any(): j = i[t.query(np.c_[Y[m], n[m] * .04])[1]]; y[m] = Y[m] - Sn[j] * (((Y[m] - S[j]) * Sn[j]).sum(1) - w[m])[:, None]
        Y = P0 + lu.solve(y - P0)
    return Y[b]
def tie(P, z, W, G=None, soft=.022, K=40):
    """whose joints carry a point: those of his skin round about it"""
    N, g = z['his'], z['gn']; t = cKDTree(N if G is None else np.c_[N, g * .10]); i = t.query(P if G is None else np.c_[P, G * .10], K)[1]; r = np.linalg.norm(N[i] - P[:, None], axis=2); d0 = r.min(1, keepdims=True); w = np.exp(-(r ** 2 - d0 ** 2) / (2 * (soft + .5 * d0) ** 2)); w /= w.sum(1, keepdims=True); return np.einsum('nk,nkj->nj', w, W[i])
def closest(p, A, B, C):
    """the nearest place on each triangle: its shares of the corners"""
    ab, ac, ap = B - A, C - A, p - A; d1, d2 = (ab * ap).sum(-1), (ac * ap).sum(-1); d00, d01, d11 = (ab * ab).sum(-1), (ab * ac).sum(-1), (ac * ac).sum(-1); q = np.maximum(d00 * d11 - d01 * d01, 1e-18); v, w = (d11 * d1 - d01 * d2) / q, (d00 * d2 - d01 * d1) / q; u = 1 - v - w; best = np.stack([u, v, w], -1); inside = (best >= 0).all(-1)
    def edge(a, b, i, j): e = b - a; t = np.clip(((p - a) * e).sum(-1) / np.maximum((e * e).sum(-1), 1e-18), 0, 1); s = np.zeros(best.shape); s[..., i], s[..., j] = 1 - t, t; return s
    E = np.stack([edge(A, B, 0, 1), edge(B, C, 1, 2), edge(A, C, 0, 2)], 0); at = lambda s: s[..., :1] * A + s[..., 1:2] * B + s[..., 2:] * C; d = np.stack([((at(e) - p) ** 2).sum(-1) for e in E], 0); k = d.argmin(0); out = np.take_along_axis(E, k[None, ..., None], 0)[0]; return np.where(inside[..., None], best, out)
class Under:
    """What stitches and studs lie on: each keeps its place on the piece under it, and its height over that."""
    def __init__(s, pieces):
        s.A = np.concatenate([p['P'] for p in pieces]); s.B = np.concatenate([p['Q2'] for p in pieces]); n = np.cumsum([0] + [len(p['P']) for p in pieces]); s.T = np.concatenate([p['T0'] + k for p, k in zip(pieces, n)]); s.W = lambda key: np.concatenate([p[key] for p in pieces]); s.tree = cKDTree(s.A[s.T].mean(1)); s.of = np.concatenate([np.full(len(p['T0']), k) for k, p in enumerate(pieces)])
    def find(s, P, T0, K=48):
        """each stitch as a whole lies on one piece only: the nearest to all of it"""
        i = s.tree.query(P, K)[1]; T = s.T[i]; b = closest(P[:, None], s.A[T[..., 0]], s.A[T[..., 1]], s.A[T[..., 2]]); at = (s.A[T] * b[..., None]).sum(2); d = np.sqrt(((at - P[:, None]) ** 2).sum(-1)); _, one = sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(T0) * 2), (np.r_[T0[:, 0], T0[:, 1]], np.r_[T0[:, 1], T0[:, 2]])), (len(P), len(P))), False); M = s.of.max() + 1; near = np.full((len(P), M), .03); np.minimum.at(near, (np.arange(len(P))[:, None], s.of[i]), d); tot = np.zeros((one.max() + 1, M)); np.add.at(tot, one, near); d = d + (s.of[i] != tot.argmin(1)[one][:, None]) * 1.; j = d.argmin(1); r = np.arange(len(P)); s.t, s.b = T[r, j], b[r, j]; n = unit(np.cross(s.A[s.t[:, 1]] - s.A[s.t[:, 0]], s.A[s.t[:, 2]] - s.A[s.t[:, 0]])); s.h = ((P - at[r, j]) * n).sum(1); s.off = np.sqrt(((at[r, j] - P) ** 2).sum(1)); return s
    def place(s, least=.0008): n = unit(np.cross(s.B[s.t[:, 1]] - s.B[s.t[:, 0]], s.B[s.t[:, 2]] - s.B[s.t[:, 0]])); return (s.B[s.t] * s.b[..., None]).sum(1) + n * np.maximum(s.h, least)[:, None]
    def share(s, key): return (s.W(key)[s.t] * s.b[..., None]).sum(1)
def turned(own, P, Q, T): a, b = look.normals(P, T), look.normals(Q, T); q = np.concatenate([1 + (a * b).sum(-1, keepdims=True), np.cross(a, b)], -1); return unit(qrot(unit(q), own))
def fitted(A, B, size=her(1, .86)):
    """where a hard piece goes: turned and set down whole; hers are smaller, about the middle of them"""
    f = similar(A, B, scale=False)[0]; b = f(A).mean(0); return f if size == 1 else lambda p: (f(p) - b) * size + b
BELT = ('belt', 'strap', 'obi', 'buckle', 'buckle2', 'capsule0', 'capsule1', 'capsule2', 'pouchB', 'pouchB2', 'pouchL', 'fine5film', 'fine6', 'fine7film')      # all that goes round his waist
def dress(src, body, fitf, snug=.5, hang=.6, level=.8, heavy=.95):
    c, z, out = carry(src, body, fitf); r, S, ST, SW = full(body); ch = Chart(z['his'], z['hisT'], z['gn']); D = ch.hang(Hz(1.14), Hz(1.50)); A, AT = z['old'], z['tri']; pieces = []; told = cKDTree(A); An = look.normals(A, AT)
    for p in out:
        Q = p['Q'].copy(); n = short(p); G = p['G']; trunk = np.clip((G[:, 0] - .35) / .5, 0, 1)
        if n == 'trousers': j = told.query(p['P'])[1]; far = np.abs(((p['P'] - A[j]) * An[j]).sum(1)); Q = onto_skin(Q, p['T'], np.clip(far, .004, .03) * (1 - .7 * smooth(Q[:, 2], Hz(.94), Hz(1.0))), z['his'], z['hisT'], z['gn'], G)
        if p['mat'] != 'skin' and '__legs' not in p['name'] and '__arms' not in p['name']:
            u = out_from(Q); R = np.hypot(Q[:, 0], Q[:, 1]); skin = ch.read(ch.R, Q); k = 1 - (1 - snug) * smooth(Q[:, 2], Hz(1.0), Hz(1.05)) * smooth(Q[:, 2], Hz(1.47), Hz(1.34)) * trunk; R2 = skin + (R - skin) * k + ch.read(D, Q) * (heavy if p['mat'] == 'tabard' else hang) * trunk; Q = Q + u * (R2 - R)[:, None]
        p['Q2'] = Q; p['T0'] = p['T']
    # his belt runs level, as today's does: the small of his back would lift it behind
    by = {short(p): p for p in out}; b = by['belt']['Q2']; tilt = np.linalg.lstsq(np.c_[b[:, 1], np.ones(len(b))], b[:, 2], rcond=None)[0][0]; [p['Q2'].__setitem__((slice(None), 2), p['Q2'][:, 2] - level * tilt * p['Q2'][:, 1]) for n, p in by.items() if n in BELT and p['mat'] != 'skin']
    # and is no taller than today's: the stretch of his longer trunk would make a cummerbund of the sash. Each height keeps its distance from him
    was = lambda n: (by[n]['P'][:, 2].min(), by[n]['P'][:, 2].max()); now = lambda n: (by[n]['Q2'][:, 2].min(), by[n]['Q2'][:, 2].max()); (b0, b1), (s0, s1), (a0, a1) = was('belt'), was('obi'), now('belt'); low_ = her(1, .84); mid = her((a0 + a1) / 2, Hz(1.127)); h = (b1 - b0) / 2 * low_; src_, to = [now('obi')[0], a0, a1, now('obi')[1]], [mid - h - (b0 - s0) * low_, mid - h, mid + h, mid + h + (s1 - b1) * low_]
    for n, p in by.items():
        if n not in BELT or p['mat'] == 'skin': continue
        Q = p['Q2']; Q1 = Q.copy(); Q1[:, 2] = np.interp(Q[:, 2], src_, to) + np.minimum(Q[:, 2] - src_[0], 0) + np.maximum(Q[:, 2] - src_[-1], 0); R = np.hypot(Q[:, 0], Q[:, 1]) + ch.read(ch.R, Q1) - ch.read(ch.R, Q)
        if n == 'obi': R += np.maximum(ch.read(ch.R, Q1) + .023 - R, 0) * smooth(Q1[:, 2], mid - h, mid - h - .035)      # room under its lower edge for the tunic's skirt
        Q1[:, :2] = out_from(Q)[:, :2] * R[:, None]; p['Q2'] = Q1
    # what lies wholly under something else is left out, so none of it can come through when he moves
    sash = by['obi']['Q2'][:, 2]; low, high = sash.min(), sash.max(); cuff = min(by[f'shaft{S}']['Q2'][:, 2].max() for S in 'LR'); hide = dict(trousers=lambda P: (P[:, 2] < cuff - .035) | (P[:, 2] > low + .05), tunic=lambda P: (P[:, 2] < low + .06) & (by['tunic']['G'][:, 1:3].sum(1) < .5))
    for n, f in hide.items(): p = by[n]; gone = f(p['Q2']); p['T'] = p['T'][~gone[p['T']].all(1)]; print(n, 'keeps', len(p['T']), 'triangles')
    print('belt', np.round([by['belt']['Q2'][:, 2].min(), by['belt']['Q2'][:, 2].max()], 3), 'sash', np.round([low, high], 3), 'cuff', round(float(cuff), 3), 'tilt', round(float(np.degrees(np.arctan(tilt))), 1))
    # a hard piece keeps its shape, and hangs whole from the joints under its middle; stitches and studs go with what they lie on
    HARD = ('buckle', 'capsule0', 'capsule1', 'capsule2', 'pouchB', 'pouchB2', 'pouchL', 'lbuckleL', 'lbuckleR', 'bbuckleL0', 'bbuckleL1', 'bbuckleR0', 'bbuckleR1'); WITH = dict(buckle2='buckle', pouchB2='pouchB')
    for n in HARD: p = by[n]; p['go'] = fitted(p['P'], p['Q2']); p['Q2'] = p['go'](p['P'])
    for n, m in WITH.items(): by[n]['Q2'] = by[m]['go'](by[n]['P'])
    film = [p for p in out if short(p).endswith('film')]; under = Under([p for p in out if p not in film and p['mat'] not in ('skin', None)])
    for p in film: u = under.find(p['P'], p['T0']); p['Q2'] = u.place(); print(short(p), 'lies', round(float(u.off.max() * 1000), 1), 'mm off what it is on at most')
    head = r.names.index('head'); one = np.eye(len(r.names))[head]
    for p in sorted(out, key=lambda p: p in film):
        n = short(p); Q = p['Q2']; m = by[WITH.get(n, n)]
        if n in HARD or n in WITH: W = np.tile(tie(m['Q2'].mean(0)[None], z, SW, m['G'].mean(0)[None]), (len(Q), 1))
        elif p in film: under.find(p['P'], p['T0']); W = under.share('W2')
        else: W = tie(Q, z, SW, p['G'])
        if '__' == p['name'][-2:]: k = above_jaw(p['P'])[:, None]; W = W * (1 - k) + one * k
        p['W2'] = four(np.clip(W, 0, None)); N = turned(p['N'], p['P'], Q, p['T']) if p['own'] else None; H = skin_to(Q, p['W2'], z['Q'], z['X'], z['H'], back=True)
        if N is not None: N = turned(N, Q, H, p['T'])
        pieces.append(dict(name=p['name'], mat=p['mat'], over=p['over'], hull=bool(p['hull']), basic=p['basic'], P=H, T=p['T'], N=N, W=p['W2'], color=p['color'], inkWide=p['inkWide'], inkBias=p['inkBias'], rest=Q))
    return r, z, pieces, (S, ST, SW), c
def save(out, r, z, pieces, him):
    meta = [dict(name=p['name'], mat=p['mat'], over=p['over'], hull=p['hull'], basic=p['basic']) for p in pieces]; d = dict(meta=json.dumps(meta), joints=r.names)
    for i, p in enumerate(pieces):
        for k in ('P', 'T', 'N', 'W', 'color', 'inkWide', 'inkBias'):
            if p[k] is not None: d[f'{i}_{k}'] = np.asarray(p[k], 'i4' if k == 'T' else 'f4')
    np.savez_compressed(out, **d)
if __name__ == '__main__':
    r, z, pieces, him, c = dress(*sys.argv[1:4]); save(sys.argv[4], r, z, pieces, him); print(len(pieces), 'pieces,', sum(len(p['T']) for p in pieces), 'triangles'); import pickle; pickle.dump(pieces, open(sys.argv[4] + '.pkl', 'wb'))
