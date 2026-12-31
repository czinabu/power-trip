"""TODAY'S BODY LAID OVER HIM, point by point, both standing as the game's hero stands at rest. Where a point of the old skin goes says where a piece of clothing over it goes.
python fit.py <jedi.json (wardrobe.mjs)> <body-light.npz> <fit.npz>"""
from closet import *
import scipy.sparse as sp, scipy.sparse.linalg as la
from scipy.spatial import cKDTree
import look
from sizes import her
GROUPS = ('trunk', 'arm.L', 'arm.R', 'leg.L', 'leg.R', 'head')
def group_new(n):
    b = n.split('~')[0].split('^')[0]; s = b[-2:] if b[-2:] in ('.L', '.R') else ''; b = b[:-2] if s else b
    return 'head' if b == 'head' else 'trunk' if b in ('hips', 'spine', 'chest', 'neck', 'clavicle') else ('leg' if b in ('thigh', 'shin', 'foot', 'toes') else 'arm') + s
def group_old(n):
    if n.startswith(('arm', 'leg')): return f'{n[:3]}.{n[3]}'
    return 'trunk' if n in ('hips', 'torso', 'chest') else 'head'
def shares(W, names, of): G = np.zeros((len(W), len(GROUPS))); [G.__setitem__((slice(None), GROUPS.index(of(n))), G[:, GROUPS.index(of(n))] + W[:, i]) for i, n in enumerate(names)]; return G
def similar(A, B, w=None, scale=True):
    """the turn, size and shift that lay A on B"""
    w = np.ones(len(A)) if w is None else w; w = w / w.sum(); a, b = w @ A, w @ B; U, S, V = np.linalg.svd(((A - a) * w[:, None]).T @ (B - b)); g = np.diag([1, 1, np.sign(np.linalg.det(V.T @ U.T))]); R = V.T @ g @ U.T; s = (S * np.diag(g)).sum() / (w @ ((A - a) ** 2).sum(1)) if scale else 1.
    return lambda p: (p - a) @ R.T * s + b, s, R
def upright(A, B, za, zb):
    """the same, turned about the upright only and set down flat: za, zb the floor under each"""
    a, b = A[:, :2].mean(0), B[:, :2].mean(0); C = (A[:, :2] - a).T @ (B[:, :2] - b); t = np.arctan2(C[0, 1] - C[1, 0], C[0, 0] + C[1, 1]); R = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]); s = np.trace(R @ C) / ((A[:, :2] - a) ** 2).sum(); return lambda p: np.c_[(p[:, :2] - a) @ R.T * s + b, (p[:, 2] - za) * s + zb], s, t
def finer(P, T, *also):
    e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); u, i = np.unique(e, axis=0, return_inverse=True); m = i.ravel().reshape(3, -1).T + len(P); f = lambda A: np.r_[A, (A[u[:, 0]] + A[u[:, 1]]) / 2]
    return f(P), np.r_[np.c_[T[:, 0], m[:, 0], m[:, 2]], np.c_[m[:, 0], T[:, 1], m[:, 1]], np.c_[m[:, 2], m[:, 1], T[:, 2]], m], *[f(a) for a in also]

# the middle of the front, measured on both (metres over the floor of each): the crotch, the navel, the fold under the breast, the pit of the neck
JAW = dict(under=1.628, rise=.36, chin=-.11, ease=.05)      # today's body: a slanting plane from under the chin to the base of the skull; above it his face and skull are laid on whole
def above_jaw(P): k = np.clip((P[:, 2] - JAW['under'] - JAW['rise'] * (P[:, 1] - JAW['chin'])) / JAW['ease'] + 1, 0, 1); return k * k * (3 - 2 * k)
MARKS = her([(.935, .846, 0), (1.128, 1.15, 1), (1.31, 1.316, 1), (1.50, 1.502, 1)], [(.935, .876, 0), (1.128, 1.118, 1), (1.31, 1.215, 1), (1.50, 1.432, 1)])
def fit(c, body, show=None):
    r, P, T, W = full(body); R = rest_pose(r); Q, X, H = stand(r, R, r.head['hips']); N = skin_to(P, W, Q, X, H); at = lambda n: X[r.names.index(n)]; B, BT = c.B, c.BT
    # feet on the same floor
    go, gn = shares(c.BW, c.names, group_old), shares(W, r.names, group_new); jo = c.j; V = B.copy(); foot = {}
    # 1. joint to joint: along each limb by its length, round it by its thickness; the trunk by the marks
    pw = lambda x, a, b: np.interp(x, a, b) + np.where(x < a[0], x - a[0], 0) + np.where(x > a[-1], x - a[-1], 0)
    zs = np.array([(jo['legL.hip'][2] - .1, at('thigh.L')[2] - .1)] + [m[:2] for m in MARKS] + [(jo['head'][2], at('head')[2])]); zs = zs[np.argsort(zs[:, 0])]; trunk = np.c_[B[:, 0], B[:, 1], pw(B[:, 2], zs[:, 0], zs[:, 1])]
    main = {'hips': 'trunk', 'torso': 'trunk', 'chest': 'trunk'}; A = {}
    for S in 'LR':
        for a, b, na, nb in (('arm%s.sh', 'arm%s.el', 'upperarm', 'forearm'), ('arm%s.el', 'arm%s.wr', 'forearm', 'hand'), ('leg%s.hip', 'leg%s.knee', 'thigh', 'shin'), ('leg%s.knee', 'leg%s.ank', 'shin', 'foot')):
            p0, p1, q0, q1 = jo[a % S], jo[b % S], at(f'{na}.{S}'), at(f'{nb}.{S}'); u, v = unit(p1 - p0), unit(q1 - q0); f = B - p0; t = f @ u; k = np.linalg.norm(q1 - q0) / np.linalg.norm(p1 - p0); q = turn_to(u, v); A[a % S] = q0 + np.outer(t * k, v) + qrot(q[None], f - np.outer(t, u))
        A[f'arm{S}.wr'] = B + at(f'hand.{S}') - jo[f'arm{S}.wr']; A[f'leg{S}.ank'] = B + at(f'foot.{S}') - jo[f'leg{S}.ank']
    A['head'] = B + at('head') - jo['head']
    def of(n):
        if n in main: return trunk
        m = {'tw1': 'el', 'tw2': 'el', 'elm': 'el', 'up1': 'sh', 'up2': 'sh', 'shm': 'sh', 'knm': 'knee', 'hpm': 'hip'}; k = n[4:].lstrip('.')
        return A['head'] if group_old(n) == 'head' else A[f'{n[:4]}.{m.get(k, k if k in ("sh", "el", "wr", "hip", "knee", "ank") else "wr")}']
    V = sum(c.BW[:, i:i + 1] * of(n) for i, n in enumerate(c.names) if c.BW[:, i].any()); V1 = V.copy()
    # 2. the head and the feet keep their own shape: laid on whole, turned and sized
    F, FT, Fg = finer(N, T, gn); Fn = look.normals(F, FT); Fg = np.clip(Fg, 0, 1); one = {}
    fine = lambda i, g: (Fg[:, GROUPS.index(g)] > .9) & (F[:, 2] > i) if g == 'head' else (Fg[:, GROUPS.index(g)] > .9) & (F[:, 2] < i)
    hold = np.zeros(len(B)); to = V.copy()
    for g, key, z0, zn in (('head', 'head', jo['head'][2] + .03, at('head')[2] - .02), *[(f'leg.{S}', f'leg{S}.ank', None, .075) for S in 'LR']):
        i = np.flatnonzero(above_jaw(B) > .99) if g == 'head' else np.flatnonzero(c.BW[:, c.names.index(key.replace('.', '') if key.replace('.', '') in c.names else key)] > .9); tgt = fine(zn, g); tr = cKDTree(F[tgt]); a = V[i]
        back = cKDTree(a)
        for _ in range(40):
            d, j = tr.query(a); y = F[tgt][j]; lim = np.quantile(d, .8); m = d < lim; f, s, _ = similar(B[i][m], y[m]) if g == 'head' else upright(B[i][m], y[m], B[i, 2].min(), N[:, 2].min()); a = f(B[i])
        if her(0, 1) and g == 'leg.R': left, s = one['leg.L']; f = lambda p, left=left: left(p * [-1, 1, 1]) * [-1, 1, 1]          # (hers alike: found one by one, one boot came out a centimetre longer)
        one[g] = f, s; w = above_jaw(B) if g == 'head' else np.clip((c.BW[:, [k for k, n in enumerate(c.names) if n.replace('.', '') == key.replace('.', '')]].sum(1) - .5) / .45, 0, 1); to = to * (1 - w[:, None]) + f(B) * w[:, None]; hold = np.maximum(hold, w); print(g, 'size', round(float(s), 4), 'lies', round(float(np.median(d) * 1000), 1), 'mm off in the middle')
    V = to
    # 3. the rest of the skin drawn onto his, stiff at first and then softer
    e = np.unique(np.sort(np.r_[BT[:, [0, 1]], BT[:, [1, 2]], BT[:, [2, 0]]], 1), axis=0); n = len(B); M = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); deg = np.asarray(M.sum(1)).ravel(); L = sp.identity(n) - sp.diags(1 / np.maximum(deg, 1)) @ M; LL = (L.T @ L).tocsc()
    hand = np.zeros(n); [np.add(hand, c.BW[:, i], out=hand) for i, nm in enumerate(c.names) if nm.startswith('arm') and (nm.endswith('wr') or 'f' in nm[4:])]; free = 1 - np.clip(hand * 2, 0, 1); GN = .05
    # (at rest his hands sink into his hips, so an arm only looks for an arm, a left leg for a left leg; where shares are mixed, at the shoulder and the hip, everything near will do)
    arm = lambda g: g[:, 1:3].sum(1); sets = []
    for S in (1, 2): sets.append((go[:, S] > .6, Fg[:, S] > .3)); sets.append((go[:, S + 2] > .6, Fg[:, S + 2] > .3))
    sets.append(((arm(go) <= .3) & (go[:, 3:5].max(1) <= .6), arm(Fg) < .6)); sets.append((np.maximum(arm(go), go[:, 3:5].max(1)) <= .6, np.ones(len(F), bool))); trees = [(m, np.flatnonzero(t), cKDTree(np.c_[F, Fn * GN][t])) for m, t in sets]
    def nearest(P, Vn):
        d, j = np.full(len(P), np.inf), np.zeros(len(P), int); done = np.zeros(len(P), bool)
        for m, t, tr in trees:
            i = np.flatnonzero(m & ~done); done[i] = True
            if len(i): d[i], k = tr.query(np.c_[P[i], Vn[i] * GN]); j[i] = t[k]
        return d, j
    mid = np.abs(B[:, 0]) < .012; lm = np.zeros(n); lt = V.copy()
    for zo, zn, front in MARKS:
        m = mid & (np.abs(B[:, 2] - zo) < .012) & ((B[:, 1] < -.03) if front else np.ones(n, bool)) & (go[:, 0] > .3 if front else True); lm[m] = 1; q = F[(np.abs(F[:, 0]) < .004) & (np.abs(F[:, 2] - zn) < .006) & ((F[:, 1] < -.03) if front else True)]; lt[m] = np.c_[B[m][:, 0], np.full(m.sum(), np.median(q[:, 1])) if front else V[m][:, 1], B[m][:, 2] - zo + zn]
    V0 = V.copy(); X0 = V.copy(); lam = np.geomspace(4000, 5, 28)
    for it, l in enumerate(lam):
        Vn = look.normals(X0, BT); d, j = nearest(X0, Vn); q, nn = F[j], Fn[j]; y = X0 - nn * ((X0 - q) * nn).sum(1, keepdims=True); off = np.linalg.norm(y - q, axis=1); y = np.where((off < .012)[:, None], y, q); dist = np.linalg.norm(y - X0, axis=1); ok = ((nn * Vn).sum(1) > .3) & (dist < max(.09 * (1 - it / len(lam)), .02))
        C = ok * free * (1 - hold); S = (sp.diags(C + 50 * hold + 8 * lm * (it < 22) + 1e-4) + l * LL).tocsc(); lu = la.splu(S); D = lu.solve((C[:, None] * (y - V0) + (50 * hold)[:, None] * (to - V0) + (8 * lm * (it < 22))[:, None] * (lt - V0))); X0 = V0 + D
    Vn = look.normals(X0, BT); d, j = nearest(X0, Vn); dist = np.abs(((X0 - F[j]) * Fn[j]).sum(1)); m = (free > .9) & (hold < .1); err = dist * (m); print('the old skin on his:', 'typical', round(float(np.median(dist[m]) * 1000), 2), 'mm, 95% within', round(float(np.quantile(dist[m], .95) * 1000), 1), 'mm; points that found no place', int((~ok & m).sum()), 'of', int(m.sum()))
    return dict(headS=one['head'][1], old=B, tri=BT, new=X0, first=V1, his=N, hisT=T, go=go, gn=gn, err=dist, Q=Q, X=X, H=H, hold=hold)
if __name__ == '__main__':
    src, body, out = sys.argv[1:4]; r = Rig(body); leg = lambda a, b, c: np.linalg.norm(a - b) + np.linalg.norm(b - c); K = leg(r.head['thigh.L'], r.head['shin.L'], r.head['foot.L']); d = json.load(open(src))['DIM']; k = K / (d['thigh'] + d['shin']); c = Closet(src, k); f = fit(c, body); np.savez_compressed(out, k=k, **f)
