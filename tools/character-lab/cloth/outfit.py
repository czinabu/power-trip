"""THE JEDI'S CLOTHES, new cut: which cloth each piece is, how wide it is cut, and where it is held."""
from garment import *
LINEN, WOOL = dict(rho=.30, stiff=1.6e-4, thread=5e-5, shear=.02), dict(rho=.50, stiff=1.1e-3, thread=5e-5, shear=.008)       # weight (kg to a square metre), what a bend costs (N m), how much threads and squares give (m/N)
GATHER = .022                     # how soon above and below the sash the cloth has its full width again (metres): soon makes gathers, late makes darts
SNUG = (.002, .0045, .0085)      # how far off his waist the shirt, the strips and the sash lie under the belt (metres)
FULL = .20                        # how much wider the skirt's two halves in front are at the hem
TUCK = .022                       # how far the sleeve goes into the bracer
def tied(P, skin, soft=.02, K=32):
    """whose joints carry a piece of cloth: those of his skin round about it"""
    S, _, W = skin; r, i = cKDTree(S).query(P, K); d0 = r[:, :1]; w = np.exp(-(r ** 2 - d0 ** 2) / (2 * (soft + .5 * d0) ** 2)); w /= w.sum(1, keepdims=True); return np.einsum('nk,nkj->nj', w, W[i])
class Round:
    """his waist and hips as a taut band sees them: how far out it runs each way at each height, hollows bridged"""
    def __init__(s, P, z0, z1, step=.01):
        s.A = np.radians(np.arange(-180, 180, 4.)); s.z = np.arange(z0, z1 + 1e-6, step); D_ = np.stack([np.sin(s.A), -np.cos(s.A)], 1); H = np.array([(P[np.abs(P[:, 2] - z) < .014][:, :2] @ D_.T).max(0) for z in s.z]); H = gaussian_filter1d(gaussian_filter1d(H, 1.5, axis=0, mode='nearest'), 1, axis=1, mode='wrap'); d = np.cos(s.A[:, None] - s.A[None]); s.R = np.array([np.where(d > .05, h[:, None] / np.maximum(d, .05), 9).min(0) for h in H])
    def __call__(s, P): a = np.arctan2(P[:, 0], -P[:, 1]); return map_coordinates(np.c_[s.R, s.R[:, :1]], [np.clip((P[:, 2] - s.z[0]) / (s.z[1] - s.z[0]), 0, len(s.z) - 1), ((a + np.pi) / np.radians(4)) % len(s.A)], order=1)
    def girth(s, z, off=0.): i = int(round((z - s.z[0]) / (s.z[1] - s.z[0]))); q = (s.R[i] + off)[:, None] * np.stack([np.sin(s.A), -np.cos(s.A)], 1); return np.linalg.norm(q - np.roll(q, 1, 0), axis=1).sum()
def to_waist(P, rnd, off, k): R = np.hypot(P[:, 0], P[:, 1]); q = R + (rnd(P) + off - R) * k; o = P.copy(); o[:, :2] *= (q / np.maximum(R, 1e-6))[:, None]; return o
def held(z, soft=.05):
    """1 where the sash holds the cloth, falling to 0 over `soft` above and below it"""
    a, b = OBI[0] + .002, OBI[1] - .002; return np.where(z > b, 1 - smoothstep(z, b, b + soft), np.where(z < a, 1 - smoothstep(z, a, a - soft), 1.))
def close(z):
    """how near each other two layers may lie: tight under the sash"""
    return np.where((z > OBI[0] - .004) & (z < OBI[1] + .004), .30, np.minimum(1., .30 + np.maximum(OBI[0] - .004 - z, z - OBI[1] - .004) / .03))
REACH = .55                       # how far the skirt and the ends of the strips may swing out behind him for every metre below the sash (in front lap.py says it)
def loose(P): z = P[:, 2]; return .0015 + np.maximum(WAIST[0] - z, 0) * .03 + np.maximum(OBI[0] - z, 0) * REACH
def leash_at(z, far):
    """how far the cloth may be from where he would carry it: nothing under the belt, a little under the sash, freely beyond"""
    d = np.maximum(np.maximum(z - WAIST[1], WAIST[0] - z), 0); o = np.maximum(np.maximum(z - OBI[1], OBI[0] - z), 0); return np.where(d <= 0, 0, np.minimum(.0015 + d * .03 + o * 1.2, far))
def tunic(body, cut, rnd, full_=1.):
    """full_: how much wider than the form the cloth is cut (1: as the form)"""
    r = body.r; P, Q = cut['P'], cut['Q']; n = len(P); W = tied(P, body.skin); part = shares(W, r.names, group_new); arm = part[:, 1:3]; a = area(P, Q); z = P[:, 2]; torso = (arm.max(1) < .45) | (np.abs(P[:, 0]) < Wx(.17))
    # the belt gathers it, the bracers gather the sleeves: there the cloth is cut (or pleated) to what it goes round
    home = P.copy(); k = np.where(torso, held(z), 0); home = to_waist(home, rnd, SNUG[0], k); gather = np.ones((n, 3)); axis = np.tile([0, 0, 1.], (n, 1)); ring_ = np.ones(n); cuffs = np.zeros(n, bool); near_cuff = np.zeros(n)
    zs = np.arange(Hz(1.0), Hz(1.28), .01); girth0 = []
    for h in zs: q = P[torso & (np.abs(z - h) < .016)][:, :2]; H = ConvexHull(q); v = q[H.vertices]; girth0.append(np.linalg.norm(v - np.roll(v, 1, 0), axis=1).sum())
    want = np.array([rnd.girth(h, SNUG[0]) for h in zs]); q = np.interp(z, zs, gaussian_filter1d(want / np.array(girth0), 2)); ring_ = np.where(torso, full_ + (q - full_) * held(z, GATHER), 1.)
    ring_ = ring_ * (1 + FULL * smoothstep(z, Hz(1.0), Hz(.72)) * (1 - smoothstep(np.abs(P[:, 0]), Wx(.10, .9), Wx(.17, .9))) * (P[:, 1] < 0))          # (the two halves in front are cut wider towards the hem, so that they meet)
    for S_ in ('.L', '.R'):          # inside the bracers it lies flat on their inner side, and comes out of them full
        b, c = r.head['forearm' + S_], r.head['hand' + S_]; u = unit(c - b); m = ~torso & (P[:, 0] * (1 if S_ == '.L' else -1) > 0); t = (P - b) @ u; end = CUFF * np.linalg.norm(c - b); near = m * (1 - smoothstep(end - t, TUCK, TUCK + .022)); axis[m] = u
        B_ = body.bracers[S_]; tb = (B_ - b) @ u; mm = np.abs(tb - end) < .025; ob = B_[mm] - b - np.outer(tb[mm], u); mid = ob.mean(0); e1 = unit(np.cross(u, [0, 1, 0])); e2 = np.cross(u, e1); an = lambda q: np.arctan2(q @ e2, q @ e1); ga = np.radians(np.arange(-180, 180, 15)); rb, ab = np.linalg.norm(ob - mid, axis=1), an(ob - mid); inner = np.array([np.quantile(rb[np.abs((ab - g + np.pi) % (2 * np.pi) - np.pi) < .30], .05) for g in ga]) - .0015; inner = gaussian_filter1d(inner, 1, mode='wrap')
        o2 = P - b - np.outer(t, u) - mid; R2 = np.linalg.norm(o2, axis=1); th = np.interp(an(o2), ga, inner, period=2 * np.pi); home = np.where(m[:, None], home + (unit(o2) * (th - R2)[:, None]) * near[:, None], home); ring_ = np.where(m, 1 + (inner.mean() / np.maximum(R2, .03) - 1) * m * (1 - smoothstep(end - t, TUCK, TUCK + .012)), ring_); cuffs |= m & (end - t < TUCK - .001)
    def lengths(E): d = P[E[:, 1]] - P[E[:, 0]]; u = unit(axis[E[:, 0]] + axis[E[:, 1]]); al = (d * u).sum(1); ac = np.linalg.norm(d - al[:, None] * u, axis=1); return np.sqrt(al ** 2 + (ac * ring_[E].mean(1)) ** 2)
    E1 = np.unique(np.sort(edges(Q), 1), axis=0); E2 = np.r_[Q[:, [0, 2]], Q[:, [1, 3]]]; B = bends(P, Q, None); rim = np.array(sorted(set(np.concatenate(rims4(Q))))); neck = np.array([i for i in rim if P[i, 2] > Hz(1.36)]); far = cKDTree(P[neck]).query(P)[0]
    leash = np.where(torso, leash_at(z, .09), her(.09, .065)); leash = np.where(z < OBI[0] - .01, loose(P), leash); leash = np.minimum(leash, np.where(z > Hz(1.3), .002 + np.minimum(far, .045) * .10 + np.maximum(far - .045, 0) * .8, 9)); leash = np.where(leash > 1, -1, leash); leash[cuffs] = 0
    leash = her(leash, np.minimum(leash, .02 + np.maximum(np.min([np.linalg.norm(P - r.at('upperarm' + S_), axis=1) for S_ in ('.L', '.R')], 0) - .13, 0) * .8))          # (close to her at the shoulders: with an arm brought across her it folded over on itself there and looked torn)
    th = np.full((n, 5), -1.); sleeve = arm.max(1) > .55; L = arm[:, 0] > arm[:, 1]; low = z < Hz(1.02)
    th[:, 0] = np.where(sleeve, .012, .005); th[:, 1] = np.where(arm[:, 0] > .15, .005, .012); th[:, 2] = np.where(arm[:, 1] > .15, .005, .012); th[sleeve & L, 2] = -1; th[sleeve & ~L, 1] = -1; th[:, 3] = np.where(z < Hz(1.08), np.interp(z, [Hz(.95), Hz(1.04)], [.010, .005]), -1); th[:, 4] = th[:, 3]
    # a sleeve feels only the arm, the shirt's body only his trunk, but for a hand's breadth round the armhole. (Where he presses an arm to his chest there is no room between them: cloth that felt both was torn to and fro there, and the crease was ragged)
    for k in (0, 1): th[(arm[:, k] < .15) & ~low, 1 + k] = -1
    th[sleeve & (part[:, 0] < .15), 0] = -1
    # close: how near the strips it may lie. (Below 0: nothing to do with them. Her sleeves from the armpit down: an arm brought across her chest goes over a strip, and its sleeve would be pressed in behind it)
    return dict(name='tunic', P=P, Q=Q, area=a, rho=LINEN['rho'], stiff=LINEN['stiff'], E=np.r_[E1, E2], L=np.r_[lengths(E1), lengths(E2)], EA=np.r_[np.full(len(E1), LINEN['thread']), np.full(len(E2), LINEN['shear'])], B=B, BL=np.c_[lengths(B[:, :2]), lengths(B[:, 1:])], home=home, leash=leash, W=W, thick=th, sleeve=sleeve, ring=ring_, close=np.where(her(False, sleeve & (z < Hz(1.40))), -9., close(z)), own=np.where(arm[:, 0] > .5, 1, np.where(arm[:, 1] > .5, 2, np.where(low, 0, -1))))
def rims4(Q):
    e = edges(Q); k = {(a, b) for a, b in e.tolist()}; nx = {a: b for a, b in k if (b, a) not in k}; out = []
    while nx:
        a, b = nx.popitem(); L = [a]
        while b in nx: L.append(b); b = nx.pop(b)
        out.append(L)
    return out
def ease_in(L, s, one):
    """a pose part of the way from the modelling pose (s = 0) to the first of a move (1)"""
    return {n: slerp1(one, q[:1], s) for n, q in L.items()}
def slerp1(a, b, k): b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); d = np.clip((a * b).sum(-1, keepdims=True), -1, 1); t = np.arccos(d); s = np.sin(t); return np.where(s < 1e-5, b * k + a * (1 - k), (np.sin((1 - k) * t) * a + np.sin(k * t) * b) / np.maximum(s, 1e-9))
def between_poses(body, L, root, k):
    """his joints on the way from the modelling pose to frame 0 of a move"""
    one = np.array([[1., 0, 0, 0]]); r = body.r; q = ease_in(L, k, one); rt = r.head['hips'] * (1 - k) + root[0] * k; W, X = r.worlds(q, rt[None]); return np.stack([W[n][0] for n in r.names]), np.stack([X[n][0] for n in r.names]), np.stack([r.at(n) for n in r.names])

# the strips over his shoulders: how far out from the middle their inner and outer edges run, by height; the same before and behind but for the belt
worn = lambda **k: {n: [Hz(q) if n == 'z' else Wx(q, .70 if i > 2 else .75) for i, q in enumerate(v)] for n, v in k.items()}
FRONT = worn(z=[.40, 1.12, 1.19, 1.56, 1.60], inner=[.018, .018, .022, .105, .110], outer=[.124, .124, .128, .225, .230])
BACK = worn(z=[.40, 1.12, 1.19, 1.56, 1.60], inner=[.010, .010, .014, .103, .108], outer=[.114, .114, .118, .225, .230])
ENDS = (Hz(.605), Hz(.505))              # their hems: before and behind (metres)
def contours(cut, side):
    """the form cut through at every centimetre from the middle: the line over his shoulder, by its length from the top (before: below 0)"""
    from skimage.measure import find_contours; V, lo, c = cut['V'], cut['lo'], float(cut['cell']); out = []; xs = np.arange(.01, her(.246, .176), .01)
    for x in xs:
        i = (side * x - lo[0]) / c; j = int(i); S = V[j] + (V[j + 1] - V[j]) * (i - j); S = np.maximum(S, lo[2] + np.arange(S.shape[1])[None] * c - Hz(1.60)); L = max(find_contours(S, 0.), key=lambda q: (q[:, 1].max(), len(q))) * c + lo[1:]      # (his neck cut off)
        if np.linalg.norm(L[0] - L[-1]) < 1e-6: k = L[:-1, 1].argmin(); L = np.roll(L[:-1], -k, 0)      # (a closed ring round the arm: opened at the bottom)
        if L[len(L) // 4, 0] > L[-len(L) // 4, 0]: L = L[::-1]
        a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; a -= a[np.where(L[:, 1] > Hz(1.42), np.abs(L[:, 0] - her(.02, .005)), 9).argmin()]; out.append((a, L))
    A = np.arange(-1.2, 1.3, .01); Y = np.zeros((len(xs), len(A), 2))
    for i, (a, L) in enumerate(out): Y[i] = np.stack([np.interp(A, a, L[:, 0]), np.interp(A, a, L[:, 1]) - np.maximum(a[0] - A, 0) - np.maximum(A - a[-1], 0)], 1)
    def at(x, a): i, j = (np.clip(x, xs[0], xs[-1]) - xs[0]) / .01, (a - A[0]) / .01; return np.stack([map_coordinates(Y[..., k], [i, j], order=1, mode='nearest') for k in (0, 1)], -1)
    return at
SIZE, COLS = .0165, 9          # the strips' squares, along and across
def strip(body, cut, rnd, side, size=SIZE, cols=COLS, off=.011):
    r = body.r; at = contours(cut, side); a = np.arange(-1.1, 1.25, size)
    tab = lambda key, z: np.where(a < 0, np.interp(z, FRONT['z'], FRONT[key]), np.interp(z, BACK['z'], BACK[key])); xm = np.full(len(a), .1)
    for _ in range(30): mid = at(xm, a)[:, 1]; xm = .5 * xm + .25 * (tab('inner', mid) + tab('outer', mid))
    lev = smoothstep(mid, Hz(1.42), Hz(1.28))          # (from the chest down a row lies level, and is as wide as its own height says)
    def edge(key):
        x = xm.copy()
        for _ in range(30): x = .5 * x + .5 * tab(key, mid * lev + at(x, a)[:, 1] * (1 - lev))
        return gaussian_filter1d(x, 1.5, mode='nearest')
    e0, e1 = edge('inner'), edge('outer'); u = np.linspace(0, 1, cols); X = e0[:, None] + (e1 - e0)[:, None] * u; AA = np.repeat(a[:, None], cols, 1)
    for j in range(cols):          # its rows lie level from the chest down, so its hems are cut straight
        for i in range(len(a)):
            q = a[i] + np.linspace(-.12, .12, 97); zz = at(np.full(97, X[i, j]), q)[:, 1]; AA[i, j] += (q[np.abs(zz - mid[i]).argmin()] - a[i]) * float(smoothstep(np.array(mid[i]), Hz(1.42), Hz(1.28))) if mid[i] < Hz(1.42) else 0
    AA = gaussian_filter1d(AA, 1, axis=0, mode='nearest'); yz = at(X.ravel(), AA.ravel()).reshape(len(a), cols, 2); G = np.stack([side * X, yz[..., 0], yz[..., 1]], -1); mid = G[:, cols // 2]; keep = np.where(a < 0, mid[:, 2] >= ENDS[0] - .01, mid[:, 2] >= ENDS[1] - .01); G = G[keep]; G[2:-2] = np.stack([gaussian_filter1d(G[..., k], 1.2, axis=0, mode='nearest') for k in range(3)], -1)[2:-2]
    R_, C = G.shape[:2]; P0 = G.reshape(-1, 3); idx = np.arange(R_ * C).reshape(R_, C); Q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); n = look.normals(P0, np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); front = np.arange(R_ * C) < R_ * C // 3
    if (n[front, 1].mean() > 0): Q = Q[:, ::-1]; n = -n
    P = P0 + n * off; z = P[:, 2]; W = tied(P, body.skin, soft=.03); a_ = area(P0, Q); home = to_waist(P, rnd, SNUG[1], held(z)); leash = np.where(z < OBI[0] - .01, loose(P), leash_at(z, .025))
    E1 = np.unique(np.sort(edges(Q), 1), axis=0); E2 = np.r_[Q[:, [0, 2]], Q[:, [1, 3]]]; B = np.r_[np.stack([idx[:-2], idx[1:-1], idx[2:]], -1).reshape(-1, 3), np.stack([idx[:, :-2], idx[:, 1:-1], idx[:, 2:]], -1).reshape(-1, 3)]; ln = lambda E: np.linalg.norm(P0[E[:, 1]] - P0[E[:, 0]], axis=1)
    th = np.full((len(P), 5), -1.); th[:, 0] = off; th[:, 1 if side > 0 else 2] = .013; th[z < Hz(1.08), 3:] = .016
    if HER: th[z < Hz(1.40), 1:3] = -1          # (below the armpit they are not lifted by an arm: brought across, hers presses deep into her side and came out of the strip as out of a slit)
    return dict(name='strip' + ('L' if side > 0 else 'R'), P=P, Q=Q, area=a_, rho=WOOL['rho'], stiff=WOOL['stiff'], E=np.r_[E1, E2], L=np.r_[ln(E1), ln(E2)], EA=np.r_[np.full(len(E1), WOOL['thread']), np.full(len(E2), WOOL['shear'])], B=B, BL=np.c_[ln(B[:, :2]), ln(B[:, 1:])], home=home, leash=leash, W=W, thick=th, shape=(R_, C), close=close(z), own=np.zeros(len(P), int))
def ends(p, half, top=Hz(1.15)):
    """a strip from the belt down, as it is worn under armour: what hangs before him and what hangs behind, each a piece by itself whose upper end is under the sash"""
    R, C = p['shape']; G = p['P'].reshape(R, C, 3); out = []
    for name, on in (('Before', G[..., 1].mean(1) < 0), ('Behind', G[..., 1].mean(1) >= 0)):
        rows = np.flatnonzero(on & (G[..., 2].max(1) < top)); assert (np.diff(rows) == 1).all(); keep = (rows[:, None] * C + np.arange(C)).ravel(); new = np.full(R * C, -1); new[keep] = np.arange(len(keep)); E, B, Q = ((new[p[k]] >= 0).all(1) for k in 'EBQ')
        out.append(dict(p, name=p['name'] + name, low=True, half=half, shape=(len(rows), C), Q=new[p['Q'][Q]], E=new[p['E'][E]], L=p['L'][E], EA=p['EA'][E], B=new[p['B'][B]], BL=p['BL'][B], **{k: p[k][keep] for k in ('P', 'area', 'home', 'leash', 'W', 'thick', 'close', 'own')}))
    return out
