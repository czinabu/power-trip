"""HER BODY FITTED TO THE PICTURE. The grey sculpt is seen three times (three quarter, front, back). What is solved for, all at once, is the camera, her stance, the lengths of
her parts and a smooth change of shape, the same on both sides, until her outline lies on the outline in the picture in all three views. Nothing is picked by feel.
The coloured picture, for her depth from the side, pulls on the shape too, more weakly.
WOMAN_WORK=<folder> fit.py        her_base.npz, man_base.npz, man_joints.json, outlines.npz -> fit.npz"""
import json, os, sys, time
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi, sparse as sp
from scipy.sparse import linalg as la
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import her
from her import D, unit
from work import at

# ---- the picture
class View:
    """One figure of the picture: its outline as points with the way out of the body at each, and what was read off it."""
    def __init__(s, name, mask, x0, disc=None, spots=(), step=3., keep=None):
        from skimage import measure
        s.name, s.mask, s.x0, s.disc, s.spots = name, mask, x0, disc, list(spots); a = ndi.gaussian_filter(np.pad(mask, 4).astype(float), 1.0); C, N = [], []
        gy, gx = np.gradient(ndi.gaussian_filter(a, 1.5))
        for c in measure.find_contours(a, .5):
            if len(c) < 60: continue
            c = c[:-1]; c = np.stack([ndi.gaussian_filter1d(c[:, i], 3, mode='wrap') for i in (0, 1)], 1); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[c, c[:1]], axis=0), axis=1))]; t = np.arange(0, d[-1], step); q = np.stack([np.interp(t, d, np.r_[c[:, i], c[:1, i]]) for i in (0, 1)], 1)
            n = -np.stack([ndi.map_coordinates(g, q.T, order=1) for g in (gx, gy)], 1); C.append(q[:, ::-1] - 4 + [x0, 0]); N.append(unit(n))
        s.C, s.N = np.concatenate(C), np.concatenate(N)
        if keep is not None: k = keep(s.C); s.C, s.N = s.C[k], s.N[k]

# ---- lengths: what each does to a point, as a straight-line change (so its share of any change is known without trying)
def lengths(P, W, B, J, i):
    """name -> (change of every point, change of every joint) for a change by one whole."""
    kids = {b[0]: [] for b in B}; [kids[b[3]].append(b[0]) for b in B if b[3]]; H = {b[0]: np.array(b[1], float) for b in B}; T = {b[0]: np.array(b[2], float) for b in B}
    under = lambda n: [q for k in kids[n] for q in [k] + under(k)]; own = {n: h for n, h in H.items()}; out = {}
    def field(parts):
        """parts: (bones, function of points) -> the change, shared out by the skin's shares; and the same for the joints, each a point of its own bone's parent."""
        dP = np.zeros_like(P); dJ = {k: np.zeros(3) for k in J}
        for names, f in parts:
            w = W[:, [i[n] for n in names]].sum(1); on = w > 1e-6; dP[on] += w[on, None] * f(P[on])
        return dP
    def joints(move): return {k: np.asarray(move(k, np.array(J[k], float)), float) for k in J}
    arm = ['shoulder', 'elbow', 'wrist'] + [f'{g}{q}' for g in her.FINGERS + ('thumb',) for q in (1, 2, 3, 4)]; leg = ['hip', 'knee', 'ankle', 'ball', 'toe']; top = ['neck', 'head', 'crown', 'chin', 'pit', 'clavicle'] + arm
    def stretch(bone, first, last, after):
        """longer from one joint to the next, what hangs on it goes along; `after`: the joints past it"""
        parts = []
        for s, m in ((('.L', 1), ('.R', -1)) if bone + '.L' in H else (('', 1),)):
            n = bone + s; h, L = H[n], T[n] - H[n]; d = unit(L); parts += [([n], lambda X, h=h, d=d: ((X - h) @ d)[:, None] * d), (under(n), lambda X, L=L: np.repeat(L[None], len(X), 0))] if under(n) else [([n], lambda X, h=h, d=d: ((X - h) @ d)[:, None] * d)]
        L = T[bone + '.L'] - H[bone + '.L'] if bone + '.L' in H else T[bone] - H[bone]; return field(parts), joints(lambda k, p: L if k in after else 0 * p)
    out['waist'] = stretch('spine', 'spine', 'chest', ['chest'] + top); out['chest'] = stretch('chest', 'chest', 'neck', top); out['neck'] = stretch('neck', 'neck', 'head', ['head', 'crown', 'chin'])
    out['upper arm'] = stretch('upperarm', 0, 0, arm[1:]); out['forearm'] = stretch('forearm', 0, 0, arm[2:]); out['thigh'] = stretch('thigh', 0, 0, leg[1:]); out['shin'] = stretch('shin', 0, 0, leg[2:])
    c = H['head']; out['head'] = field([(['head'], lambda X: X - c)]), joints(lambda k, p: p - c if k in ('crown', 'chin') else 0 * p)
    e = lambda m: np.array([m, 1, 1.]); hand = [([q for q in ['hand' + s] + under('hand' + s)], lambda X, m=m: X - H['wristL'] * e(m)) for s, m in (('.L', 1), ('.R', -1))] if 0 else [(['hand' + s] + under('hand' + s), lambda X, h=H['hand' + s]: X - h) for s in ('.L', '.R')]
    out['hand'] = field(hand), joints(lambda k, p: p - J['wrist'] if k in arm[3:] else 0 * p)
    out['foot'] = field([(['foot' + s, 'toes' + s], lambda X, h=H['foot' + s], d=unit((T['toes' + s] - H['foot' + s]) * [1, 1, 0]): ((X - h) @ d)[:, None] * d) for s in ('.L', '.R')]), joints(lambda k, p: ((p - J['ankle']) @ (f := unit((np.array(J['toe']) - J['ankle']) * [1, 1, 0]))) * f if k in ('ball', 'toe') else 0 * p)
    w = lambda m: np.array([m, 0, 0.])                                       # shoulders and hips further apart, by one metre
    cl = J['clavicle'][0]; sh = J['shoulder'][0]; out['shoulders'] = field([([f'clavicle{s}'], lambda X, m=m: np.clip((X[:, [0]] * m - cl) / (sh - cl), 0, 1.3) * w(m)) for s, m in (('.L', 1), ('.R', -1))] + [(under(f'clavicle{s}'), lambda X, m=m: np.repeat(w(m)[None], len(X), 0)) for s, m in (('.L', 1), ('.R', -1))]), joints(lambda k, p: w(1) if k in arm else 0 * p)
    hx = J['hip'][0]; out['hips'] = field([(['hips'], lambda X: X * [1 / hx, 0, 0])] + [(['thigh' + s] + under('thigh' + s), lambda X, m=m: np.repeat(w(m)[None], len(X), 0)) for s, m in (('.L', 1), ('.R', -1))]), joints(lambda k, p: w(1) if k in leg else 0 * p)
    return out

# ---- what is solved for besides the smooth change: name, start, how far it may well be from it, step for trying
POSE = [('upperarm x', .72, .3, .01), ('upperarm y', .10, .25, .01), ('forearm x', .55, .35, .01), ('forearm y', -.35, .35, .01), ('hand x', .30, .35, .01), ('hand y', -.40, .35, .01),
        ('arm roll', 0, 25, 1), ('hand roll', 0, 25, 1), ('clavicle', 3, 6, .5), ('clavicle back', 0, 6, .5), ('thigh x', .09, .1, .005), ('thigh y', 0, .1, .005), ('shin x', .05, .1, .005), ('shin y', .08, .1, .005), ('leg roll', 0, 10, 1), ('toes', 20, 12, 1),
        ('hips', 0, 5, .5), ('spine', 0, 5, .5), ('chest', 0, 5, .5), ('neck', 0, 6, .5), ('head', 0, 6, .5), ('look', -10, 15, 1), ('curl 1', 1, .8, .1), ('curl 2', 1, .8, .1), ('thumb', 14, 15, 2)]
LONG = [('waist', .06), ('chest', .06), ('neck', .12), ('upper arm', .06), ('forearm', .06), ('thigh', .06), ('shin', .06), ('head', .05), ('hand', .06), ('foot', .06), ('shoulders', .015), ('hips', .010)]
CAMERA = [('yaw', 8, .5), ('pitch', 4, .2), ('scale', 60, 2), ('x', 60, 1), ('z', 60, 1)]

def stance(v):
    import pose
    c = {g: (a * v['curl 1'], b * v['curl 2'], d * v['curl 2']) for g, (a, b, d) in pose.CURL.items()}
    return dict(upperarm=(v['upperarm x'], v['upperarm y'], -1), forearm=(v['forearm x'], v['forearm y'], -1), hand=(v['hand x'], v['hand y'], -1), thigh=(v['thigh x'], v['thigh y'], -1), shin=(v['shin x'], v['shin y'], -1), lean={k: v[k] for k in ('hips', 'spine', 'chest', 'neck', 'head')},
        clavicle=v['clavicle'], toes=v['toes'], curl=c, thumb=v['thumb'], look=v['look'], **{k: v[k] for k in ('clavicle back', 'arm roll', 'hand roll', 'leg roll')})

def seen(X, cam, far, mid):
    """Points in space -> points in the picture. She is turned by yaw, the camera looks down by pitch from `far` metres away, `mid`: the middle of the figure in the picture."""
    yaw, pitch, k, tx, tz = cam; c, s = np.cos(D(yaw)), np.sin(D(yaw)); x, y, z = X[:, 0] * c - X[:, 1] * s, X[:, 0] * s + X[:, 1] * c, X[:, 2] - .9; c, s = np.cos(D(pitch)), np.sin(D(pitch)); y, z = c * y - s * z, s * y + c * z; f = k * far / (far + y); return np.stack([mid[0] + tx + f * x, mid[1] + tz - f * z], 1)
def eye(cam, far):
    """Where the camera is, in her own space."""
    yaw, pitch = D(cam[0]), D(cam[1]); y, z = -far * np.cos(pitch), far * np.sin(pitch); return np.array([y * np.sin(yaw), y * np.cos(yaw), z + .9])

# ---- the smooth change of shape: known at the points of the cage, the same on both sides
def spread(F, Q, l, P, V):
    """Matrix: values at the cage's points -> values at the points of level l, straight across each face."""
    _, G = her.blocks(F, Q, l); k = G.shape[1] - 1; t = np.arange(k + 1) / k; c = [G[:, 0, 0], G[:, 0, k], G[:, k, 0], G[:, k, k]]; assert max(x.max() for x in c) < len(V)
    I, C, X = [], [], []; done = np.zeros(len(P), bool)
    for y in range(k + 1):
        for x in range(k + 1):
            i, first = np.unique(G[:, y, x], return_index=True); new = ~done[i]; i, first = i[new], first[new]; done[i] = True
            for w, q in zip(((1 - t[y]) * (1 - t[x]), (1 - t[y]) * t[x], t[y] * (1 - t[x]), t[y] * t[x]), c):
                if w > 0: I.append(i); C.append(q[first]); X.append(np.full(len(i), w))
    lost = np.flatnonzero(~done)
    if len(lost): d, j = cKDTree(V).query(P[lost], 3); w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True); [(I.append(lost), C.append(j[:, a]), X.append(w[:, a])) for a in range(3)]
    return sp.coo_matrix((np.concatenate(X), (np.concatenate(I), np.concatenate(C))), (len(P), len(V))).tocsr()

class Fit:
    def __init__(s, w, views, marks, still=None, far=8.):
        """w: her.Woman; views: list of View; marks: name -> index of a point (or a place in her, fixed to the head); still: how firmly each point of the cage is held to its shape."""
        s.w, s.views = w, views; V, F = w.V, w.F; s.P0 = w.P.copy(); ex = [k for k, v in marks.items() if np.ndim(v)]; s.P0 = np.r_[s.P0, np.array([marks[k] for k in ex]).reshape(-1, 3)]; hd = np.zeros((len(ex), len(w.names))); hd[:, w.i['head']] = 1; s.W0 = np.r_[w.W, hd]
        s.at = {k: (len(w.P) + ex.index(k) if k in ex else int(v)) for k, v in marks.items()}; s.T = sp.vstack([spread(F, w.Q, 1, w.P, V), sp.csr_matrix((len(ex), len(V)))]).tocsr()
        s.J0 = {k: np.array(v, float) for k, v in w.J.items()}; s.Lk = [n for n, _ in LONG]; f = lengths(s.P0, s.W0, w.B, s.J0, w.i); s.DP = np.stack([f[n][0] for n in s.Lk]); s.DJ = {k: np.stack([f[n][1][k] for n in s.Lk]) for k in s.J0}
        s.u = np.zeros((len(V), 3)); s.m = her.mirror(V); own = s.m == np.arange(len(V)); s.half = np.flatnonzero((V[:, 0] > 0) & ~own | own); s.col = np.full(len(V), -1); s.col[s.half] = np.arange(len(s.half)); s.sign = np.ones(len(V)); o = s.col < 0; s.sign[o] = -1; s.col[o] = s.col[s.m[o]]; assert (s.col >= 0).all(); s.own = own[s.half]
        S = her.Skin(V, her.quads(F)); s.S0 = S; Mi = sp.diags(1 / S.area); s.bend = (S.L @ Mi @ S.L).tocsr(); s.area = S.area; s.still = np.ones(len(V)) if still is None else still
        s.names = [f'{v.name} {c[0]}' for v in views for c in CAMERA] + ['far', 'disc x', 'disc y', 'disc r'] + [p[0] for p in POSE] + ['L ' + n for n in s.Lk]
        s.start = np.r_[np.concatenate([v.cam for v in views]), far, 0, 0, .4, [p[1] for p in POSE], np.zeros(len(LONG))].astype(float); s.sd = np.r_[np.tile([c[1] for c in CAMERA], len(views)), 4, .1, .1, .1, [p[2] for p in POSE], [q for _, q in LONG]].astype(float)
        s.h = np.r_[np.tile([c[2] for c in CAMERA], len(views)), .3, .01, .01, .01, [p[3] for p in POSE], np.full(len(LONG), .01)].astype(float); s.x = s.start.copy(); s.nc = len(CAMERA) * len(views); s.np = s.nc + 4; s.nl = s.np + len(POSE); s.idx = {n: k for k, n in enumerate(s.names)}
        q = w.Q; e = np.sort(np.r_[q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]], 1); s.E = np.unique(e, axis=0)
    # her, for a setting x of everything but the smooth change
    def shape(s, x, pick=None):
        a = x[s.nl:]; P = s.P0 if pick is None else s.P0[pick]; T = s.T if pick is None else s.T[pick]; d = s.DP if pick is None else s.DP[:, pick]; return P + T @ s.u + np.tensordot(a, d, 1)
    def bones(s, x):
        import pose
        a = x[s.nl:]; U = s.uJ if hasattr(s, 'uJ') else {}; J = {k: s.J0[k] + a @ s.DJ[k] + U.get(k, 0) for k in s.J0}; return pose.bones(J)
    def pose(s, x): return {p[0]: x[s.np + k] for k, p in enumerate(POSE)}
    def place(s, x, pick=None, turns=False):
        """Where her points stand in space (the soles on the floor)."""
        B = s.bones(x); R, X = her.stand(B, stance(s.pose(x))); W = s.W0 if pick is None else s.W0[pick]; Q = her.moved(s.shape(x, pick), W, B, R, X); f = her.moved(s.shape(x, s.sole), s.W0[s.sole], B, R, X); lo = -.004 * np.log(np.exp(-f[:, 2] / .004).sum()) if 0 else f[:, 2].min(); Q[:, 2] -= lo
        if not turns: return Q
        M = np.einsum('pb,bij->pij', W, np.stack([R[n] for n in s.w.names])); return Q, M, B, R, X, lo
    def cam(s, x, k): return x[k * len(CAMERA):(k + 1) * len(CAMERA)]
    def look(s, x, k, X): return seen(X, s.cam(x, k), x[s.nc], s.views[k].mid)
    def outline(s, x, k, X, N):
        """Her own outline in view k: points on edges where the skin turns away from the camera, kept where nothing of her lies beyond them. -> edge ends a, b, share t, place, way out"""
        v = s.views[k]; e = eye(s.cam(x, k), x[s.nc]); g = (N * (X - e)).sum(1); a, b = s.E[:, 0], s.E[:, 1]; on = (g[a] < 0) != (g[b] < 0); a, b = a[on], b[on]; t = g[a] / (g[a] - g[b]); uv = s.look(x, k, X); p = uv[a] * (1 - t)[:, None] + uv[b] * t[:, None]
        n = N[a] * (1 - t)[:, None] + N[b] * t[:, None]; q = X[a] * (1 - t)[:, None] + X[b] * t[:, None]; m = unit(s.look(x, k, q + unit(n) * .002) - s.look(x, k, q))
        face = g[s.w.Q].mean(1) < 0; o = np.array([v.x0 - 40, -40.]); im = Image.new('L', (v.mask.shape[1] + 80, v.mask.shape[0] + 80)); dr = ImageDraw.Draw(im); C = (uv - o)[s.w.Q[face]]; [dr.polygon(c, fill=255) for c in C.reshape(len(C), 8).tolist()]
        M = np.asarray(im) > 0; s.mask = M; at = lambda z: M[np.clip(np.round(z[:, 1] - o[1]).astype(int), 0, M.shape[0] - 1), np.clip(np.round(z[:, 0] - o[0]).astype(int), 0, M.shape[1] - 1)]
        k = ~at(p + 2.5 * m) & ~at(p + 5 * m) & at(p - 2 * m); return a[k], b[k], t[k], p[k], m[k], M[40:-40, 40:-40]
    def rows(s, x, near, robust, both=True):
        """What to pull where: every sample of the picture's outline to the closest piece of hers with the same way out, and the other way round."""
        X, M, B, R, H, lo = s.place(x, turns=True); s.X = X; N = her.Skin.normals(type('q', (), {'Q': s.w.Q}), X[:len(s.w.P)]); N = np.r_[N, np.zeros((len(X) - len(N), 3))]; rows = []; s.report = []
        for k, v in enumerate(s.views):
            a, b, t, p, m, mask = s.outline(x, k, X, N); K = 18.; got = []
            A = np.c_[p, m * K]; C = np.c_[v.C, v.N * K]; d, i = cKDTree(A).query(C); r = ((p[i] - v.C) * v.N).sum(1); e = np.linalg.norm(p[i] - v.C, axis=1); ok = (e < near) & ((m[i] * v.N).sum(1) > .5); got.append((a[i[ok]], b[i[ok]], t[i[ok]], v.C[ok], v.N[ok], r[ok], np.full(ok.sum(), 1.)))
            s.report.append((v.name, np.sqrt(np.mean(np.minimum(np.abs(r), 40) ** 2)), np.median(np.abs(r)), ok.mean(), (mask & s.whole(v)).sum() / (mask | s.whole(v)).sum()))
            if both:
                d, i = cKDTree(C).query(A); r = ((p - v.C[i]) * v.N[i]).sum(1); e = np.linalg.norm(p - v.C[i], axis=1); ok = (e < near) & ((m * v.N[i]).sum(1) > .5); got.append((a[ok], b[ok], t[ok], v.C[i[ok]], v.N[i[ok]], r[ok], np.full(ok.sum(), .5 * len(C) / max(len(A), 1))))
            a, b, t, c, n, r, w = [np.concatenate(z) for z in zip(*got)]; w = w * ((1 - t) * s.ease[a] + t * s.ease[b]) / (1 + (r / robust) ** 2) ** 2; rows.append((k, a, b, t, c, n, r, w))
        return rows, X, M
    def whole(s, v): return v.mask
    def step(s, lam, hold, near, robust, sigma=2., shape=True, free=None, prior=1., both=True, others=(), even=0.):
        """One round of Gauss-Newton over everything at once. lam: how stiff the smooth change is; hold: how firmly it stays near nothing; even: how little it may stretch her as a whole (that is for the lengths)."""
        x = s.x; rows, X, M = s.rows(x, near, robust, both); pick = np.unique(np.concatenate([np.r_[r[1], r[2]] for r in rows] + [[s.at[n] for v in s.views for n, *_ in v.spots]])).astype(int); back = np.full(len(X), -1); back[pick] = np.arange(len(pick)); npar = len(x); free = np.ones(npar, bool) if free is None else free
        # residuals of a setting, at the points now matched
        def res(y, Q):
            out = []
            for k, a, b, t, c, n, r, w in rows: uv = s.look(y, k, Q); p = uv[back[a]] * (1 - t)[:, None] + uv[back[b]] * t[:, None]; out.append(((p - c) * n).sum(1) * np.sqrt(w) / sigma)
            for k, v in enumerate(s.views):
                if v.spots: uv = s.look(y, k, Q); out.append(np.concatenate([(uv[back[s.at[n]]] - [px, py]) / np.array(sd) for n, px, py, sd in v.spots]))
                if v.disc is not None:
                    cx, cy, rx, ry = v.disc; g = np.linspace(0, 2 * np.pi, 48, endpoint=False); q = s.look(y, k, np.stack([y[s.nc + 1] + y[s.nc + 3] * np.cos(g), y[s.nc + 2] + y[s.nc + 3] * np.sin(g), 0 * g], 1)); out.append(np.array([q[:, 0].max() - cx - rx, q[:, 0].min() - cx + rx, q[:, 1].max() - cy - ry, q[:, 1].min() - cy + ry]) / 1.5)
            return np.concatenate(out)
        Q0 = s.place(x, pick); r0 = res(x, Q0); Jt = np.zeros((len(r0), npar))
        for j in np.flatnonzero(free): y = x.copy(); y[j] += s.h[j]; Jt[:, j] = (res(y, Q0 if j < s.np else s.place(y, pick)) - r0) / s.h[j]
        A = Jt.T @ Jt + np.diag(prior / s.sd ** 2); g = Jt.T @ r0 + prior * (x - s.start) / s.sd ** 2; A[~free] = 0; A[:, ~free] = 0; A[~free, ~free] = 1; g[~free] = 0
        s.cost = (r0 ** 2).sum()
        if not shape: s.x = x - np.linalg.solve(A, g); return s.report
        Ju = s.answers(x, rows, X, M, sigma)
        if not hasattr(s, 'Sy'):
            n = len(s.u); n3 = 3 * len(s.half); r = np.arange(3 * n); s.Sy = sp.coo_matrix((np.where(r % 3 == 0, np.repeat(s.sign, 3), 1.), (r, 3 * np.repeat(s.col, 3) + r % 3)), (3 * n, n3)).tocsr(); s.K = s.Sy.T @ sp.kron(s.bend, sp.eye(3)) @ s.Sy; s.Kh = s.Sy.T @ sp.kron(sp.diags(s.area * s.still), sp.eye(3)) @ s.Sy; s.Km = s.Sy.T @ sp.kron(s.S0.L, sp.eye(3)) @ s.Sy; q = np.zeros(n3); q[3 * np.flatnonzero(s.own)] = 1e12; s.Kc = sp.diags(q)
        G = lam * s.K + hold * s.Kh + even * s.Km; U = Ju.T @ Ju + G + s.Kc; v0 = s.u[s.half].ravel(); gu = Ju.T @ r0 + G @ v0
        for o, weight in others:                                              # another figure pulls on the shape alone, its own stance and camera are solved apart
            J2, r2 = o.pull(near, robust, sigma, both); U = U + weight * J2.T @ J2; gu = gu + weight * J2.T @ r2
        U = U.tocsc(); Z_ = Ju.T @ Jt; Z_[:, ~free] = 0
        lu = la.splu(U, permc_spec='MMD_AT_PLUS_A', options=dict(SymmetricMode=True, DiagPivotThresh=0.)); Y = lu.solve(np.c_[Z_, gu]); dx = np.linalg.solve(A - Z_.T @ Y[:, :-1], -(g - Z_.T @ Y[:, -1])); dv = -Y[:, -1] - Y[:, :-1] @ dx
        s.x = x + dx; V = (v0 + dv).reshape(-1, 3)[s.col].copy(); V[:, 0] *= s.sign; s.u = V; return s.report
    def answers(s, x, rows, X, M, sigma):
        """How each residual answers to a move of each point of the cage, in her modelling pose, both sides together."""
        I, C, Z = [], [], []; o = 0
        def add(row, idx, g3):
            T = s.T[idx].tocoo(); q = np.einsum('pi,pij->pj', g3[T.row], M[idx[T.row]]) * T.data[:, None]; q[:, 0] *= s.sign[T.col]; c = s.col[T.col]
            for e in range(3): I.append(row[T.row]); C.append(3 * c + e); Z.append(q[:, e])
        def grad(k, Y): f = s.look(x, k, Y); return np.stack([(s.look(x, k, Y + 1e-4 * np.eye(3)[e]) - f) / 1e-4 for e in range(3)], 2)     # (points, uv, xyz)
        for k, a, b, t, c, n, r, w in rows:
            for q, f in ((a, 1 - t), (b, t)): add(o + np.arange(len(q)), q, np.einsum('pu,pui->pi', n, grad(k, X[q])) * (f * np.sqrt(w) / sigma)[:, None])
            o += len(a)
        for k, v in enumerate(s.views):
            if v.spots:
                q = np.array([s.at[n] for n, *_ in v.spots]); G = grad(k, X[q]); sd = np.array([np.ones(2) * z for *_, z in v.spots])
                for u in (0, 1): add(o + 2 * np.arange(len(q)) + u, q, G[:, u] / sd[:, [u]])
                o += 2 * len(q)
            if v.disc is not None: o += 4
        return sp.coo_matrix((np.concatenate(Z), (np.concatenate(I), np.concatenate(C))), (o, 3 * len(s.half))).tocsr()
    def pull(s, near, robust, sigma, both=True):
        rows, X, M = s.rows(s.x, near, robust, both); return s.answers(s.x, rows, X, M, sigma), np.concatenate([r * np.sqrt(w) / sigma for *_, r, w in rows])

def marks(w):
    """The spots of the picture on her net: a point of the first finer level, or a place that goes with her head."""
    P, z = w.P, w.z; m = her.mirror(P); mid = np.flatnonzero(m == np.arange(len(P))); near = lambda q, on=None: int((np.arange(len(P)) if on is None else on)[np.linalg.norm(P[np.arange(len(P)) if on is None else on] - np.array(q), axis=1).argmin()]); front = mid[P[mid, 1] < 0]; out = {}
    head = front[P[front, 2] > w.J['chin'][2]]; out['nose'] = int(head[P[head, 1].argmin()]); belly = front[np.abs(P[front, 2] - 1.055) < .03]; out['navel'] = int(belly[P[belly, 1].argmax()]); out['notch'] = near(w.J['pit'], front)
    ear = np.flatnonzero((P[:, 0] > .083) & (P[:, 1] < -.03) & (P[:, 2] < w.J['head'][2] + .08)); out['ear top.L'] = int(ear[P[ear, 2].argmax()]); ear = np.flatnonzero((np.abs(P[:, 0] - .076) < .003) & (P[:, 2] < w.J['head'][2] + .03) & (P[:, 2] > w.J['head'][2]) & (P[:, 1] > -.066) & (P[:, 1] < -.05)); out['ear lobe.L'] = int(ear[P[ear, 2].argmin()])
    k = w.J['knee']; ring = np.flatnonzero((np.abs(P[:, 2] - k[2] - .012) < .012) & (np.abs(P[:, 0] - k[0]) < .012)); out['knee.L'] = int(ring[P[ring, 1].argmin()]); ring = np.flatnonzero((np.abs(P[:, 2] - k[2] + .005) < .012) & (np.abs(P[:, 0] - k[0]) < .012)); out['knee back.L'] = int(ring[P[ring, 1].argmax()])
    for g in ('index', 'middle', 'pinky', 'thumb'): on = np.flatnonzero(w.W[:, w.i[g + '3.L']] > .5); out[g + ' tip.L'] = int(on[(P[on] @ unit(np.array(w.J[g + '4']) - w.J[g + '3'])).argmax()])
    for n in list(out):
        if n.endswith('.L'): out[n[:-1] + 'R'] = int(m[out[n]])
    for s in 'LR': E = z['eye' + s]; c = E.mean(0); out['eye.' + s] = c + [0, -np.ptp(E[:, 1]) / 2, 0]
    return out

def load(path=None, step=3.):
    """The figures of the two pictures (pictures.py): the sculpt's three, and the coloured one's."""
    Z = np.load(path or at('outlines.npz')); note = json.loads(str(Z['notes'])); V, W = [], []
    for v in note['views']:
        q = View(v['name'], Z[v['name']], v['x0'], v['disc'], [tuple(p) for p in v['spots']], step); q.mid = np.array([v['disc'][0], 560.]); q.cam = np.array([v['yaw'], 5, 625, 0, 0.]); q.middle, q.fork = v['middle'], v['fork']; V.append(q)
    for v in note['side']:
        there = lambda C, L=v['leave']: ~np.any([(C[:, 0] > a) & (C[:, 0] < b) & (C[:, 1] > c) & (C[:, 1] < d) for a, b, c, d in L], 0); q = View(v['name'], Z[v['name']], v['x0'], None, (), step, there); q.mid = np.array([v['mid'], 540.]); q.cam = np.array([v['yaw'], 0, 580, 0, -28.]); W.append(q)
    return V, W

def loose(w, extra, fingers=.85):
    """Where her outline is let alone: the face, the ears, the fingers. -> how much each point listens to the picture, the three places"""
    P = w.P; hd = w.W[:, w.i['head']]; fing = sum(w.W[:, w.i[f'{g}{i}.{s}']] for g in her.FINGERS + ('thumb',) for i in (1, 2, 3) for s in 'LR'); face = np.clip((-.085 - P[:, 1]) / .02, 0, 1) * (hd > .5) * (P[:, 2] < 1.69); ear = ((np.abs(P[:, 0]) > .078) & (P[:, 2] < 1.65) & (P[:, 2] > 1.57)).astype(float)
    return np.r_[1 - .95 * np.clip(face + ear + fingers * fing, 0, 1), np.ones(extra)], face + ear, fing

def solve_for(f, *kept):
    """Which numbers of a setting are solved for: all but the ones named here."""
    r = np.ones(len(f.x), bool); r[[f.idx[k] for k in kept]] = False; return r

def middle(f):
    """The middle line of her trunk is held where the pictures show it: at each height read off the picture, the point of her middle that lies there now."""
    w = f.w; n = len(w.P); X, *_ = f.place(f.x, turns=True); X = X[:n]; N = her.Skin.normals(type('q', (), {'Q': w.Q}), X); line = np.flatnonzero(her.mirror(w.P) == np.arange(n)); k = 0
    for i, v in enumerate(f.views):
        uv = f.look(f.x, i, X); seen_ = (N * (X - eye(f.cam(f.x, i), f.x[f.nc]))).sum(1) < 0; on = line[seen_[line] & (w.P[line, 2] > .85) & (w.P[line, 2] < 1.5)]; v.spots = [q for q in v.spots if q[0] != 'navel' and q[0][:3] != 'mid']
        for x, y in v.middle: f.at[f'mid{k}'] = int(on[abs(uv[on, 1] - y).argmin()]); v.spots.append((f'mid{k}', x, y, (.5, 25))); k += 1

if __name__ == '__main__':
    t0 = time.time(); w = her.Woman(at('her_base.npz'), at('man_base.npz'), at('man_joints.json')); V, V2 = load(); m = marks(w); n0 = len(w.V)
    f = Fit(w, V, m); f.sole = np.flatnonzero(w.P[:, 2] < .03); f.ease, firm, fing = loose(w, len(f.P0) - len(w.P)); foot = sum(w.W[:, w.i[n + s]] for n in ('foot', 'toes') for s in ('.L', '.R'))
    f.still = (1 + 2000 * np.clip(firm, 0, 1) + 300 * np.clip(fing, 0, 1) + 30 * np.clip(foot, 0, 1))[:n0]; free = solve_for(f, 'gfront scale')          # one camera gives the scale, or her size could run off
    # the coloured figure is another woman in another stance: only its pull on the shape counts, a third as much, and nothing of its head
    g = Fit(w, V2, m); g.sole, g.still = f.sole, f.still; g.ease = f.ease.copy(); g.ease[:len(w.P)] *= 1 - .999 * w.W[:, w.i['head']]; there = solve_for(g, *['L ' + n for n in g.Lk], 'disc x', 'disc y', 'disc r', 'neck', 'head', 'look')
    def say(tag): print(f'{tag:12s}{time.time() - t0:6.0f} s  most moved {1000 * np.linalg.norm(f.u, axis=1).max():.1f} mm ', ' '.join(f'{n} {med:.1f} px off, {iou:.3f} agree;' for q in (f, g) for n, _, med, _, iou in getattr(q, 'report', [])), flush=True)
    def along(rounds, near=30, robust=8):
        for _ in range(rounds): g.u = f.u; g.x[g.nl:] = g.start[g.nl:] = f.x[f.nl:]; g.step(0, 0, near, robust, shape=False, free=there)
    for i in range(5): f.step(0, 0, 80 if i < 3 else 40, 25 if i < 3 else 12, shape=False, free=free)
    for near, robust in ((90, 30), (90, 30), (60, 20), (40, 12), (30, 10), (30, 8), (25, 8), (25, 8), (25, 8)): along(1, near, robust)
    say('stance')
    for i, (lam, hold, near, robust) in enumerate(((3000, 3e4, 30, 8), (1000, 1e4, 25, 8), (1000, 1e4, 25, 6), (400, 5e3, 20, 6), (200, 5e3, 20, 5), (100, 3e3, 15, 4), (100, 3e3, 15, 4), (100, 3e3, 15, 4))):
        along(2 if i < 4 else 1, robust=8 if i > 2 else 12); f.step(lam, hold, near, robust, others=[(g, .3)], even=160 * lam, free=free); say(f'shape {i + 1}')
    last = lambda: (along(1), f.step(100, 3e3, 15, 4, others=[(g, .3)], even=16000, free=free)); middle(f); [last() for _ in range(4)]; say('middle line'); middle(f)
    line = np.flatnonzero(her.mirror(w.P) == np.arange(len(w.P))); low = line[(w.P[line, 2] > .7) & (w.P[line, 2] < .95)]; f.at['fork'] = int(low[w.P[low, 2].argmin()])
    for v in V:                                          # where the legs part is a point of its own: the outline alone leaves it 2 cm too low
        if v.fork: v.spots.append(('fork', *v.fork, (400, 1.)))
    [last() for _ in range(5)]; f.rows(f.x, 20, 6); say('legs part'); np.savez(at('fit.npz'), x=f.x, u=f.u, gx=g.x, names=json.dumps(f.names)); print({n: round(float(q), 3) for n, q in zip(f.names, f.x)})
