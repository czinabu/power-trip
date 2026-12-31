"""HER AS NUMBERS: joints carried over from the man (the two are the same net), the shares of the skin each joint has, and standing her in any stance.
Frames: metres, z up, facing -Y; .L is her own left, +x. Every turn is measured from the modelling pose, in which all joints are at rest."""
import json, os, sys
import numpy as np
from scipy import sparse as sp
from scipy.sparse import linalg as la
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'motion'))
from skin import Skin
H = 1.75; D = np.radians
FINGERS = ('index', 'middle', 'ring', 'pinky')
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
ramp = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def carry(J, Vm, Vw):
    """Points in or on him -> the same places in her: round each point the skin of the one is laid over the skin of the other, and the point goes along."""
    out = {}
    for k, p in J.items():
        p = np.array(p, float); r = .012 if any(str(k).startswith(g) for g in FINGERS + ('thumb',)) else .05
        d = np.linalg.norm(Vm - p, axis=1); w = np.exp(-(np.maximum(d - d.min(), 0) / r) ** 2); w /= w.sum()
        a, b = (Vm * w[:, None]).sum(0), (Vw * w[:, None]).sum(0); X, Y = Vm - a, Vw - b; C = (X * w[:, None]).T @ X; e = np.trace(C) / 3
        u, s, vt = np.linalg.svd((Y * w[:, None]).T @ X); R = u @ np.diag([1, 1, np.sign(np.linalg.det(u @ vt))]) @ vt; k0 = ((Y @ R) * X * w[:, None]).sum() / ((X * X) * w[:, None]).sum()
        A = np.linalg.solve(C + .3 * e * np.eye(3), ((Y * w[:, None]).T @ X + .3 * e * k0 * R).T).T; out[k] = b + A @ (p - a)
        if abs(p[0]) < 1e-9: out[k][0] = 0
    return out

def blocks(F, Q, l):
    """The points of level l under each four-sided face of the cage, as a square: finer faces come in blocks, one per face of the cage. -> faces, (faces, 2^l + 1, 2^l + 1)"""
    n = np.where(F[:, 3] < 0, 3, 4); at = np.r_[0, np.cumsum(n * 4 ** (l - 1))[:-1]]; quad = np.flatnonzero(n == 4); k = 2 ** l; q = Q[at[quad[0]]:at[quad[0]] + 4 ** l]; R, U = {}, {}
    for e in q.tolist(): R[e[0]] = e[1]; R[e[3]] = e[2]; U[e[0]] = e[3]; U[e[1]] = e[2]
    g = np.zeros((k + 1, k + 1), int); g[0, 0] = F[quad[0], 0]
    for y in range(k + 1):
        if y: g[y, 0] = U[g[y - 1, 0]]
        for x in range(k): g[y, x + 1] = R[g[y, x]]
    flat = q.ravel(); way = np.array([[int(np.flatnonzero(flat == v)[0]) for v in row] for row in g]); return quad, Q.ravel()[at[quad][:, None, None] * 4 + way]

def finer(F, Qa, a, Qb, b, A, Pb, Pa):
    """Values known at the points of level a -> the points of the finer level b, straight across each square; in the few three-sided faces from the nearest point."""
    _, Ga = blocks(F, Qa, a); _, Gb = blocks(F, Qb, b); s = 2 ** (b - a); m = Ga.shape[1] - 1; A = np.asarray(A, float); out = np.full((len(Pb),) + A.shape[1:], np.nan); t = np.arange(m * s + 1) / s; i = np.minimum(t.astype(int), m - 1); f = t - i
    fy, fx = (f[:, None], f[None, :]); w = lambda q: q.reshape(q.shape + (1,) * (A.ndim - 1)); X = A[Ga]
    V = X[:, i][:, :, i] * w((1 - fy) * (1 - fx)) + X[:, i][:, :, i + 1] * w((1 - fy) * fx) + X[:, i + 1][:, :, i] * w(fy * (1 - fx)) + X[:, i + 1][:, :, i + 1] * w(fy * fx); out[Gb] = V
    lost = np.isnan(out.reshape(len(out), -1)[:, 0]); out[lost] = A[cKDTree(Pa).query(Pb[lost])[1]]; return out

def quads(Q): return Q if (Q[:, 3] >= 0).all() else np.where(Q == -1, Q[:, [2]], Q)

def mirror(P):
    """The point across from each point."""
    return cKDTree(P).query(P * [-1, 1, 1])[1]

def lines(B, Vm, Vw):
    """The lines that carry his skin (BONES in rig_c.py), where they lie in her: for every bone a list of pairs of points. Vm, Vw: his cage and hers"""
    import rig_c; out = []
    for n, h, t, _ in B:
        b, side = (n[:-2], [1 if n[-1] == 'L' else -1, 1, 1]) if n[-2:] in ('.L', '.R') else (n, None); L = []; h, t = np.array(h, float), np.array(t, float)
        for q in rig_c.BONES.get(b, [(0, 1)]):
            if np.ndim(q) == 1: L.append((h + (t - h) * q[0], h + (t - h) * q[1]))
            else: a = carry({0: q[0], 1: q[1]}, Vm, Vw); L += [(a[0] * e, a[1] * e) for e in ([side] if side else [[1, 1, 1], [-1, 1, 1]])]
        out.append(L)
    return out
def skull(Vm, Vw):
    """The slanting plane from under her chin to the base of her skull: above it all goes with the head alone, so a turned head never pulls her face about (SKULL in rig_c.py)."""
    a = carry({'under': [0, -.15, 1.602], 'nape': [0, .02, 1.602 + .36 * .17]}, Vm, Vw); u, n = a['under'], a['nape']; return dict(under=u[2], rise=(n[2] - u[2]) / (n[1] - u[1]), chin=u[1], ease=.034)

class Woman:
    """Her at the first finer level (42 thousand points), jointed."""
    def __init__(s, base, man, joints, heat=1., own=None):
        """base: her numbers (dump_base.py, or shape.py after the fit); man, joints: his, from which her joints are carried over; own: her own joints, once she has them."""
        import pose, rig_c
        z, m = np.load(base), np.load(man); s.z = z; s.V, s.F, s.P, s.Q = z['V'], z['F'], z['P1'], z['Q1']; s.Jm = {k: np.array(v) for k, v in (json.load(open(joints)) if isinstance(joints, str) else joints).items()}
        s.J = carry(s.Jm, m['V'], z['V']) if own is None else {k: np.array(v) for k, v in json.load(open(own)).items()}; s.B = pose.bones(s.J); s.names = [b[0] for b in s.B]; s.up = {b[0]: b[3] for b in s.B}; s.i = {n: i for i, n in enumerate(s.names)}
        s.S = Skin(s.P, s.Q); W = rig_c.carried(s.S, lines(s.B, m['V'], z['V']), heat); i = mirror(s.P); other = [s.i[n[:-1] + ('R' if n[-1] == 'L' else 'L')] if n[-2:] in ('.L', '.R') else j for j, n in enumerate(s.names)]; W = rig_c.with_head(s.P, (W + W[i][:, other]) / 2, s.i['head'], skull(m['V'], z['V']))
        W = np.clip(W - .02, 0, None); s.W = W / W.sum(1, keepdims=True)
    def weights(s, l):
        return s.W if l == 1 else finer(s.F, s.Q, 1, s.z[f'Q{l}'], l, s.W, s.z[f'P{l}'], s.P)

def turned(q, to):
    """The shortest turn that takes direction q to direction to, as a matrix."""
    a, b = unit(np.asarray(q, float)), unit(np.asarray(to, float)); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / max(1 + c, 1e-9)
def about(axis, a):
    x = unit(np.asarray(axis, float)); K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K

def stand(B, S=None):
    """pose.stand() without Blender: every bone's turn in space from the modelling pose, and where its head comes to lie. S: what differs from pose.STANCE;
    'lean', 'clavicle', 'toes', 'curl', 'look' too, and 'root' to move her."""
    import pose
    S = S or {}; T = {**pose.STANCE, **S}; L = {**pose.LEAN, **S.get('lean', {})}; head = {n: np.array(h, float) for n, h, t, p in B}; tail = {n: np.array(t, float) for n, h, t, p in B}; up = {n: p for n, h, t, p in B}; d0 = {n: unit(tail[n] - head[n]) for n in head}; R, X = {}, {}
    def put(n, q): p = up[n]; R[n] = q; X[n] = X[p] + R[p] @ (head[n] - head[p]) if p else head[n] + np.array(S.get('root', [0, 0, 0]), float)
    look = lambda n: about([0, 0, 1], D(S.get('look', 0)) * dict(neck=.4, head=1).get(n, 0))             # degrees her head is turned to her left, the neck goes part of the way
    for n in ('hips', 'spine', 'chest', 'neck', 'head'): put(n, look(n) @ about([1, 0, 0], -D(L[n])))
    for s, m in (('.L', 1), ('.R', -1)):
        way = lambda k: unit(np.array([T[k][0] * m, T[k][1], T[k][2]], float)); put('clavicle' + s, about([0, 1, 0], D(S.get('clavicle', pose.CLAVICLE_DROP)) * m) @ about([0, 0, 1], D(S.get('clavicle back', 0)) * m) @ R['chest'])
        for n in ('upperarm', 'forearm', 'hand'):
            q = R[up[n + s]]; now = q @ d0[n + s]; r = turned(now, way(n)) @ q
            if n == 'upperarm' and S.get('arm roll'): r = about(way(n), D(S['arm roll']) * m) @ r
            if n == 'hand' and S.get('hand roll'): r = about(way(n), D(S['hand roll']) * m) @ r
            put(n + s, r)
        h = R['hand' + s]; along = h @ d0['hand' + s]; across = h @ (head['pinky1' + s] - head['index1' + s]); across = unit(across - along * (across @ along)); curls = S.get('curl', pose.CURL)
        for g in pose.FINGERS:
            c0 = 0
            for i, c in enumerate(curls[g]):
                c0 += c; n = f'{g}{i + 1}{s}'; q = R[up[n]]; e = np.cross(across, along); fwd = about(e, D(pose.SPLAY[g]) * (1 if np.cross(e, along) @ across < 0 else -1)) @ along
                palm = unit(np.cross(across, along)) * m; to = fwd * np.cos(D(c0)) + palm * np.sin(D(c0)); put(n, turned(q @ d0[n], to) @ q)
        t = h @ d0['thumb1' + s]; put('thumb1' + s, about(np.cross(t, along), D(S.get('thumb', pose.THUMB_IN))) @ h)
        for n in ('thumb2', 'thumb3'): put(n + s, R[up[n + s]])
        for n in ('thigh', 'shin'):
            q = R[up[n + s]]; r = turned(q @ d0[n + s], way(n)) @ q
            if n == 'thigh' and S.get('leg roll'): r = about(way(n), D(S['leg roll']) * m) @ r
            put(n + s, r)
        f = d0['foot' + s]; yaw = np.arctan2(f[0] * m, -f[1]); q = about([0, 0, 1], (D(S.get('toes', pose.TOES_OUT)) - yaw) * m); put('foot' + s, q); put('toes' + s, q)
    return R, X

def moved(P, W, B, R, X):
    """Points carried by their joints."""
    out = np.zeros_like(P)
    for i, (n, h, _, _) in enumerate(B): w = W[:, i]; on = w > 1e-6; out[on] += w[on, None] * ((P[on] - np.array(h, float)) @ R[n].T + X[n])
    return out
