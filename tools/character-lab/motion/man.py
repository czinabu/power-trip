"""The man as he is filmed: skin, shorts and eyes on the rig, hands that hold something or nothing, and feet that stay on the ground."""
from rig_c import *
CLAY, CLOTH, BAND = (.43, .42, .41), (.075, .078, .085), (.045, .047, .052)
D = np.radians

def normals(P, T):
    n = np.zeros_like(P); c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, k], c) for k in range(3)]; return unit(n)
def tris(F): return np.array([t for f in F for t in ([[f[0], f[1], f[2]], [f[0], f[2], f[3]]] if len(f) == 4 else [f])])
def own(P, N, T, W): i, t = np.unique(T, return_inverse=True); return P[i], N[i], t.reshape(-1, 3), W[i]      # only the points these triangles use
def meshes(r):
    out = [('skin', r.skin, r.skinN, r.skinT, r.skinW, CLAY, *([dict(uv=r.skinUV, tan=r.skinTan, png=r.picture)] if hasattr(r, 'picture') else [])), *[(n, *own(r.shorts, normals(r.shorts, r.shortsT) if r.shortsN is None else r.shortsN, t, r.shortsW), c) for n, t, c in (('shorts', r.shortsT[:r.cloth], CLOTH), ('shorts band', r.shortsT[r.cloth or len(r.shortsT):], BAND)) if len(t)]]; h = np.zeros(len(r.names)); h[r.names.index('head')] = 1
    for n, P, F in r.eyes: P = np.asarray(P); T = tris(F); out.append(('eye' + n, P, normals(P, T), T, np.tile(h, (len(P), 1)), CLAY))
    return out

# how far each knuckle folds, in degrees from straight, and how far the finger leans to the side
HOLD = dict(
    easy=dict(index=(16, 26, 14), middle=(23, 32, 17), ring=(29, 36, 19), pinky=(33, 38, 21), splay=(3, 0, -3, -6), thumb=(14, 0, 0)),
    run=dict(index=(34, 48, 26), middle=(40, 54, 29), ring=(46, 58, 31), pinky=(50, 60, 32), splay=(2, 0, -2, -4), thumb=(26, 12, 14)),
    grip=dict(index=(62, 84, 40), middle=(66, 88, 43), ring=(70, 90, 45), pinky=(74, 90, 46), splay=(1, 0, -1, -2), thumb=(38, 26, 30)))
def palm(r, S):
    """along the hand, across it from the forefinger to the little one, and out of the palm, all in the modelling pose"""
    a = r.axis('hand' + S); c = r.head['pinky1' + S] - r.head['index1' + S]; c = unit(c - a * (c @ a)); return a, c, np.cross(a, c) * (-1 if S == '.L' else 1)
def turn_to(a, b): c = np.cross(a, b); return unit(np.r_[1 + a @ b, c])
def hold(r, S, kind):
    """Each finger joint's own turn for a hand held like that."""
    k = HOLD[kind]; a, c, p = palm(r, S); out = {}; before = {}
    for g, sp in zip(('index', 'middle', 'ring', 'pinky'), k['splay']):
        fwd = a * np.cos(D(sp)) - c * np.sin(D(sp)); q0 = np.array([1., 0, 0, 0]); f = 0
        for i in (1, 2, 3):
            f += k[g][i - 1]; n = f'{g}{i}{S}'; q = qmul(turn_to(r.axis(n), fwd), np.array([1., 0, 0, 0])); to = fwd * np.cos(D(f)) + p * np.sin(D(f)); q = turn_to(r.axis(n), to); out[n] = qmul(qinv(q0), q); q0 = q
    # the thumb closes across the palm, toward the fingers
    t = [r.axis(f'thumb{i}{S}') for i in (1, 2, 3)]; ax = unit(np.cross(t[0], unit(a * .75 + p * .65))); q0 = np.array([1., 0, 0, 0]); f = 0
    for i in (1, 2, 3): f += k['thumb'][i - 1]; q = qaxis(ax, D(f)); out[f'thumb{i}{S}'] = qmul(qinv(q0), q); q0 = q
    return out
def fingers(r, L, how, n):
    """how: side -> [(kind, share per frame or 1)], blended"""
    for S, ks in how.items():
        ks = [(ks, 1.)] if isinstance(ks, str) else ks; H = [hold(r, S, k) for k, _ in ks]
        for j in H[0]:
            q = sum(np.broadcast_to(np.asarray(w, float), (n,))[:, None] * (h[j] if h[j] @ H[0][j] > 0 else -h[j]) for h, (_, w) in zip(H, ks)); L[j] = unit(q)
    return L

def bend(a, b, c, want, pole):
    """Two bones a-b-c: the turns that bring c to `want`, the joint between kept on the side of `pole`. Frames first."""
    l1, l2 = np.linalg.norm(b - a, axis=-1), np.linalg.norm(c - b, axis=-1); d = want - a; D0 = np.linalg.norm(d, axis=-1); far = np.minimum(D0, (l1 + l2) * .9995); u = unit(d); x = (far ** 2 + l1 ** 2 - l2 ** 2) / (2 * far); y = np.sqrt(np.maximum(l1 ** 2 - x ** 2, 0))
    p = pole - a; p = unit(p - u * (p * u).sum(-1, keepdims=True)); return a + u * x[..., None] + p * y[..., None], a + u * far[..., None]
def between(a, b): c = np.cross(a, b); return unit(np.concatenate([1 + (a * b).sum(-1, keepdims=True), c], -1))
def reach(r, R, X, up, low, end, want, turn=None):
    """R, X: the world. The two bones up and low solved so the joint `end` lies at want; what hangs from `end` keeps its own turn."""
    a, b, c = X[up], X[low], X[end]; nb, nc = bend(a, b, c, want, b); q1 = between(unit(b - a), unit(nb - a)); R[up] = qmul(q1, R[up]); c1 = nb + qrot(q1, c - b); R[low] = qmul(between(unit(c1 - nb), unit(nc - nb)), qmul(q1, R[low])); return R

def ground(r, R, root, want, on, loops=False, flat=1.):
    """Feet that stay where they are put. want: side -> (ball of the foot's place on the floor per frame (n, 3)), on: side -> how much of it holds (0..1 per frame).
    The leg is solved so the ball is there with the foot tipped as it was; the toes stay flat on the floor while the heel comes up."""
    lo = r.P[:, 2].min(); n = len(root)
    for S in ('.L', '.R'):
        X = r.worlds(r.local(R) | {h: np.tile([1., 0, 0, 0], (n, 1)) for h in r.of}, root)[1]; f, t = 'foot' + S, 'toes' + S; to = r.head[t] - r.head[f]; ball = X[f] + qrot(R[f], np.broadcast_to(to, (n, 3))); w = np.asarray(on[S])[:, None]
        ball = ball + (want[S] - ball) * w; reach(r, R, X, 'thigh' + S, 'shin' + S, f, ball - qrot(R[f], np.broadcast_to(to, (n, 3)))); toes(r, R, ball[:, 2], S, flat)
    return R
def toes(r, R, z, S, flat=1.):
    """The toes laid along the floor as long as the ball of the foot (z high) is on it and the heel is up; never bent back past 60 degrees."""
    f, t = 'foot' + S, 'toes' + S; ax = unit(np.cross(np.array([0, 0, 1.]), r.head[t] - r.head[f])); along = unit((r.head[t] - r.head[f]) * [1, 1, 0]); d = qrot(R[f], np.broadcast_to(along, (len(z), 3))); pitch = np.arctan2(-d[:, 2], np.hypot(d[:, 0], d[:, 1])); lo = r.head[t][2] - r.P[:, 2].min(); near = np.clip((lo + .075 - z) / .06, 0, 1); near = near * near * (3 - 2 * near)
    a = np.clip(pitch, 0, D(60)) * near * flat; R[t] = qmul(R[f], qaxis(np.broadcast_to(ax, (len(z), 3)), -a)); return R
