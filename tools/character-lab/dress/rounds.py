"""THE SOLIDS HIS SKIRT LIES ON, fitted to his legs as he moves: two rounded solids a thigh (it is deeper than it is wide), one a shin. Each rides on one joint, so a bent knee doesn't pull it off the thigh.
Fitted to his trousers and boots over a spread of poses, so that next to nothing of them stands out and as little room as may be is left."""
import base64, os, numpy as np
from scipy.optimize import least_squares
dec = lambda q: np.frombuffer(base64.b64decode(q['b']), '<f4' if q['t'] == 'f4' else '<u4').reshape(q['n'])
def qm(a, b): w1, x1, y1, z1 = np.moveaxis(a, -1, 0); w2, x2, y2, z2 = np.moveaxis(b, -1, 0); return np.stack([w1*w2-x1*x2-y1*y2-z1*z2, w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2], -1)
def qr(q, v): u = q[..., 1:]; t = 2 * np.cross(u, v); return v + q[..., :1] * t + np.cross(u, t)
class Man:
    """the packed man (him.json): his joints and clothes in any frame of his moves"""
    def __init__(m, D): m.D = D; m.names = [j['n'] for j in D['joints']]; m.par = [j['p'] for j in D['joints']]; m.T = np.array([j['t'] for j in D['joints']], float); m.rest = np.zeros_like(m.T); [m.rest.__setitem__(i, m.T[i] + (m.rest[m.par[i]] if m.par[i] >= 0 else 0)) for i in range(len(m.T))]; m.q = {c: {n: dec(q).astype(float) for n, q in v['q'].items()} for c, v in D['clips'].items()}; m.root = {c: dec(v['root']).astype(float) for c, v in D['clips'].items()}
    def at(m, clip, k):
        Q = np.zeros((len(m.T), 4)); Q[:, 0] = 1; P = np.zeros((len(m.T), 3))
        for i, n in enumerate(m.names):
            l = m.q[clip][n][k] if n in m.q[clip] else np.array([1., 0, 0, 0])
            if m.par[i] < 0: Q[i] = l; P[i] = m.root[clip][k]
            else: Q[i] = qm(Q[m.par[i]], l); P[i] = P[m.par[i]] + qr(Q[m.par[i]], m.T[i])
        return Q, P
    def piece(m, *kinds):
        P, I, W, n = [], [], [], 0
        for p in m.D['pieces']:
            if p['name'].split('__')[2] in kinds: P.append(dec(p['P']).astype(float)); I.append(dec(p['i'])); W.append(dec(p['w']).astype(float))
        return np.concatenate(P), np.concatenate(I), np.concatenate(W)
    def skin(m, V, I, W, Q, P):
        X = np.zeros_like(V)
        for s in range(4): X += W[:, s:s+1] * (P[I[:, s]] + qr(Q[I[:, s]], V - m.rest[I[:, s]]))
        return X
def gap(X, A, B, r, q): ab = B - A; t = np.clip(((X - A) @ ab) / (ab @ ab + 1e-9), 0, 1); return np.linalg.norm(X - A - t[:, None] * ab, axis=1) - (r + (q - r) * t)
INWARD = float(os.environ.get('INWARD', .022))      # the top of each thigh's solids sits this much nearer to the middle: room for the cloth in front of a raised thigh, none at his side, where it would widen his hips
POSES = [('hands idle', 0)] + [('hands run', k) for k in range(30, 72, 4)] + [('djemso ready', 0)] + [('djemso cuts', k) for k in range(10, 250, 24)]
def fit(D, out=4., still=.05, start=.30):
    """out: how much worse a point outside a solid is than one inside
    still: how much the front of a thigh that hangs counts, by the hip. It stands 3 cm further out there than a raised one, whose flesh goes into the crease: a solid
    made for the hanging thigh pushes the skirt up over the belt when the knee comes up, and a hanging one has the hips' own solids before it
    start: where along the thigh the front one begins"""
    m = Man(D); kinds = [p['name'].split('__')[2] for p in D['pieces']]; boots = [k for k in kinds if k[:-1] in ('shaft', 'band')]; V, I, W = m.piece('trousers', *boots); U = 1 / D['unit']; S = {}; rng = np.random.default_rng(1)
    share = lambda *ns: sum(W[:, s] * np.isin(I[:, s], [i for i, n in enumerate(m.names) if any(n.startswith(x) for x in ns)]) for s in range(4)); poses = [m.at(c, k) for c, k in POSES]; Y = [m.skin(V, I, W, Q, P) for Q, P in poses]; side = V[:, 0] > 0
    for s in 'LR':
        mine = side == (m.rest[m.names.index('thigh.' + s)][0] > 0); th, sh = m.names.index('thigh.' + s), m.names.index('shin.' + s); L = np.linalg.norm(m.T[sh]); foot = m.names.index('foot.' + s); d = m.T[sh] / L; ds = m.T[foot] / np.linalg.norm(m.T[foot])
        def cloud(j, pick, n=400): i = np.flatnonzero(pick); i = rng.choice(i, min(n, len(i)), replace=False); return np.concatenate([qr(Q[j] * [1, -1, -1, -1], y[i] - P[j]) for (Q, P), y in zip(poses, Y)])
        lift = [np.degrees(np.arccos(-e[1] / np.linalg.norm(e))) for e in (P[sh] - P[th] for Q, P in poses)]
        along = (V - m.rest[th]) @ d; X = cloud(th, mine & (share('thigh', 'Thigh') > .5) & (along > .06 * L) & (along < 1.02 * L)); far = 1 + (out - 1) * np.clip((X @ d / L - .15) / .35, 0, 1)      # (by the hip a solid too big shows at once: it widens his hips)
        hangs = np.repeat(np.array(lift) < 30, len(X) // len(poses)); some = np.where(hangs & (X[:, 2] > .03) & (X @ d < .5 * L), still, 1) * np.where((X[:, 2] > .03) & (X @ d < start * L), .1, 1)
        A0, A2, B0 = d * L * start, d * L * .16, d * L * .97
        def ends(x): return [(A0 + [x[0], 0, x[1]], B0 + [x[2], 0, x[3]], x[4], x[5]), (A2 + [x[6], 0, x[7]], B0 + [x[8], 0, x[9]], x[10], x[11])]
        def err(x): g = np.minimum(*[gap(X, *e) for e in ends(x)]); return np.r_[np.where(g > 0, far, 1) * some * g, .3 * (x[4] - x[10]), .3 * (x[5] - x[11])]
        x = least_squares(err, [0, .05, 0, .01, .12, .08, 0, -.05, 0, -.01, .12, .08], loss='soft_l1', f_scale=.02).x; g = np.minimum(*[gap(X, *e) for e in ends(x)]) / U * 100; f, b = ends(x); f, b = (f, b) if f[0][2] > b[0][2] else (b, f)
        for n, e in (('front', f), ('back', b)): S[f'{n} thigh{s}'] = [['thigh.' + s, (e[0] - np.array([INWARD * np.sign(m.rest[th][0]), 0, 0])).tolist()], ['thigh.' + s, e[1].tolist()], float(e[2]), float(e[3])]
        ls = np.linalg.norm(m.T[foot]); al = (V - m.rest[sh]) @ ds; Z = cloud(sh, mine & (share('shin', 'Shin') > .5) & (al > 0) & (al < .9 * ls)); A1, B1 = ds * ls * .08, ds * ls * .85
        def one(x): return A1 + [x[0], 0, x[1]], B1 + [x[2], 0, x[3]], x[4], x[5]
        def err1(x): h = gap(Z, *one(x)); return np.where(h > 0, out / 2, 1) * h
        y = least_squares(err1, [0, 0, 0, 0, .1, .06], loss='soft_l1', f_scale=.02).x; h = gap(Z, *one(y)) / U * 100; e = one(y); S['front shin' + s] = [['shin.' + s, e[0].tolist()], ['shin.' + s, e[1].tolist()], float(e[2]), float(e[3])]
        print(f'  {s}: thigh stands out of its solids by', np.round(np.quantile(g, [.5, .9, .99]), 1), 'cm (middle, 90%, 99%); shin', np.round(np.quantile(h, [.5, .9, .99]), 1), 'cm; radii', np.round(np.array([f[2], f[3], b[2], b[3], e[2], e[3]]) / U * 100, 1))
    seat(m, D, V, I, W, poses, Y, S); return S
def seat(m, D, V, I, W, poses, Y, S):
    """His seat and hips under the skirt: the six upright solids on his hips, fitted again to the furthest his trousers come out behind him in any of the poses (a leg that
    goes back pushes them out there), and in front and at his sides to where they are when he stands: more there would widen his hips."""
    h, U = m.names.index('hips'), 1 / D['unit']; tall = V[:, 1] - m.rest[h][1]; use = (V[:, 1] > .87 * U) & (V[:, 1] < 1.055 * U); an = np.radians(np.arange(-180, 180, 15)); ys = np.arange(.885, 1.05, .02) * U - m.rest[h][1]; far = np.full((len(ys), len(an)), np.nan)
    for (clip, k), (Q, P), y in zip(POSES, poses, Y):
        X = qr(Q[h] * [1, -1, -1, -1], y[use] - P[h]); a = np.arctan2(X[:, 0], X[:, 2]); r = np.hypot(X[:, 0], X[:, 2])
        for i, t in enumerate(ys):
            for j, b in enumerate(an):
                if abs(b) < np.radians(float(os.environ.get('SEAT', 125))) and clip != 'hands idle': continue
                g = (np.abs(X[:, 1] - t) < .012 * U) & (np.abs((a - b + np.pi) % (2 * np.pi) - np.pi) < .14)
                if g.sum() > 3: far[i, j] = np.nanmax([far[i, j], np.quantile(r[g], .95)])
    yy, aa = np.meshgrid(ys, an, indexing='ij'); ok = ~np.isnan(far); E = np.stack([np.sin(aa) * far, yy, np.cos(aa) * far], -1)[ok]; was = [S.get(f'hip {j}') or D['solids'][f'hip {j}'] for j in range(6)]
    x0 = np.concatenate([np.r_[q[0][1][0], q[0][1][2], q[1][1][0], q[1][1][2], q[2], q[3]] for q in was]); lo, hi = [np.array([q[i][1][1] for q in was]) for i in (0, 1)]
    ends = lambda x: [(np.array([q[0], lo[j], q[1]]), np.array([q[2], hi[j], q[3]]), q[4], q[5]) for j, q in enumerate(x.reshape(6, 6))]
    def err(x): g = np.min([gap(E, *e) for e in ends(x)], 0); return np.r_[np.where(g > 0, 3, 1) * g, .05 * (x - x0)]
    before = np.min([gap(E, *e) for e in ends(x0)], 0); x = least_squares(err, x0, loss='soft_l1', f_scale=.02).x; g = np.min([gap(E, *e) for e in ends(x)], 0)
    for j, (A, B, ra, rb) in enumerate(ends(x)): S[f'hip {j}'] = [['hips', A.tolist()], ['hips', B.tolist()], float(ra), float(rb)]
    print('  hips and seat, in all the poses, stand out of their solids by', np.round(np.quantile(g, [.05, .5, .95]) / U * 100, 1), 'cm (5, 50, 95%); before', np.round(np.quantile(before, [.05, .5, .95]) / U * 100, 1))
