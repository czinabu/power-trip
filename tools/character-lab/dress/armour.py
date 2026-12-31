"""THE CLONE WARS ARMOURS on him: today's plates, set on him as they are, so that each stays the clean curve it was drawn as. A breast, back or belly plate goes from the front of today's trunk to the front of the form his
tunic was cut on; a shoulder's plates move with his shoulder; what is on his arms and shins goes as the bracers and boots beneath it went. The leather lies on his tunic, and rivets, grooves and paint keep their
place on what they are on.
armour.py <folder of wardrobe.mjs's <which>.json, and <which>-robed.json with the outer robe on> <body-light.npz> <fit.npz> <dressed.npz.pkl> <cut.npz> <out.pkl> [which,...]: {which: pieces as dress.py makes them, in the modelling pose, each with `when` it is worn}"""
import sys, os, re, pickle; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'cloth')]
from carry import *
from dress import Under, short, tie, turned
from sizes import Hz, her
from fit import finer
from sew import Out
from shell import smoothstep
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, maximum_filter
from scipy.interpolate import RBFInterpolator
from scipy.spatial import ConvexHull
from scipy.sparse.csgraph import connected_components; import scipy.sparse as sp
WHICH = ('general', 'clone', 'siege', 'half'); FLAT = .3        # how much a plate faces straight ahead, whatever lies beneath it (kitlib.py face_map)
BARE = tuple(w + g + S for w in ('clone', 'siege') for g in ('girth',) for S in 'LR')          # straps with no stitching
FAR = her(dict(girthL=(27, 13), girthR=(27, 13), halfstrapa=(13, 8), halfstrapb=(13, 8)), dict({w + S: e for w, e in dict(girth=(43, 27), clonegirth=(26, 18), siegegirth=(26, 25)).items() for S in 'LR'}, halfstrapa=(13, 8), halfstrapb=(13, 18)))          # how much further round him (degrees) a side strap's two ends run than today's did, so that both stay out of sight beneath a plate
RISE = her({}, dict(halfstrapb=.012))          # and how much higher such a strap begins in front (m): her plates are smaller, and the half plate's lower strap came out along its lower edge
SINK = her((.115, .165, .045), (.084, .122, .038))         # under the robe a breastplate sinks into his shirt between so far and so far from his middle, by that much in the end
BEHIND = her((.085, .150), (.062, .108)), Hz([1.345, 1.385]), Hz([1.385, 1.430]), her(.045, .038), her((.105, .135, .030), (.076, .098, .022))          # and so a back plate does beneath a hood worn by itself: from so far out and from so high up (from there down it may show beneath the cloth), and all of it from that height; and its corners, that far out, from so much further down
GONE = .028                        # what has sunk so far is well beneath his shirt, and left out: moving, he could still push it out through the cloth over it
GUARDED = '!guard-battle', ('siegethroat', 'halfstrapa', 'halfstrapb', 'halfbucklea', 'halfbuckleb')          # what gives way to the battlemaster's shoulder guard (guard.py), as today: whatever is on his left shoulder and upper arm, and these
SCARFED = '!neck-scarf'            # what a scarf wound round his neck has no room for: a siege armour's throat guard, with what is on that
HOODED = '!head-hood'              # what a raised hood would lie on: left off under one, as today (and the fins on a siege shoulder, which its cloth would hang on like a tent)
WIDE_DIP = dict(girth=38, clonegirth=52, siegegirth=52)          # how far round (degrees) such a strap takes to dip beneath his arm
CLEAR = .0075                     # a plate's inside, off the form of his tunic
OLD, NEW = her((1.199, 1.610), (1.212, 1.628)), Hz([1.198, 1.585])          # the sash's upper edge and the top of his shoulders, today's hero's and his: heights between go over evenly
WIDE = her(.97, .72)                        # his chest between the arms is narrower than today's
SOFT = 7.                         # today's trunk is taken without its muscles (that wide a blur, in half centimetres): what the plates have of those stays on them
THIN = dict(chest=her(.66, .58), belly=her(.62, .54), back=her(.66, .58))          # his chest is deeper than today's: as proud of it as those are, the plates would make a barrel of him
DOME = (np.array([.241 - .044 * .8379, 0, 1.529 - .004 * .8379]) * her(1, 1.0111), np.array(her([.197, .007, 1.474], [.136, .004, 1.389])))          # the middle of the dome a shoulder's plates are drawn on, today's hero's left and his (fitted over his shoulder, 24 mm clear of the skin)
ROUND, LONG, BAND, DEEP = her(1, .72), her(1, .80), her(1, .80), her(1, .75)          # and how large hers are beside his: a shoulder's plates about that middle, those down her upper arm along it, straps with their buckles and stitches, and how thick those are
NECK = her(None, (np.array([0, .029, 1.537]), np.array([0, .016, 1.446]), np.array([.72, .72, .86])))          # the guard round his neck: the middle of its lower edge on him, on her, and how large hers is
OPEN = her(None, (.012, 11))          # so much further out stand its two front ends (m), and over how many of its 36 columns that fades: her collar came through them
HUG = her(0, .012)                 # so much nearer than the form her shirt was cut on do her side straps go round her, where it hangs closer (m)
PROUD = her(0, .009)               # and so much further out just behind her arm, where the shirt goes with the arm and lay over them in ragged bits (m)
KIND = dict(pec='chest', ribs='belly', ribsin='belly', blade='back', spine='back', clonechest='chest', cloneaba='belly', cloneabb='belly', cloneabina='belly', cloneabinb='belly', cloneback='back', siegechesta='chest', siegechestb='chest', siegechestc='chest',
            siegebacka='back', siegebackb='back', halfchest='chest', halfback='back', siegethroat='throat', harnessbuckle='buckle', halfbucklea='buckle', halfbuckleb='buckle', harness='yoke', girth='girth', halfstrapa='girth', halfstrapb='girth', guard='fore')
def kind(n):
    """what a piece is, from its name (kitlib.py's, less the side); 'on': what lies on others"""
    if re.fullmatch(r'(plate|clone|siege|half|legion)\d+(film)?', n): return 'on'
    q = re.sub(r'[LR]\d?$', '', n)
    for a, b in (('bell', 'shoulder'), ('lame', 'shoulder'), ('fin', 'shoulder'), ('bicep', 'upper'), ('arm', 'fore'), ('shin', 'shin'), ('buckled', 'shin'), ('yoke', 'yoke'), ('girth', 'girth')):
        if q not in KIND and a in q: return b
    return KIND[q]
def side(n): m = re.search(r'([LR])\d?$', n); return m.group(1) if m else 'L'
class Front:
    """the front (side -1) or the back (1) of a trunk as seen from there: how far out it is, and which way it faces, at every place (x, z)"""
    X, Z = np.arange(-.30, .3001, .005), np.arange(1.10, 1.70, .005)
    def __init__(s, side, D, soft=2.): s.side = side; s.D = gaussian_filter(D, soft, mode='nearest') if soft else D; gz, gx = np.gradient(s.D, .005); n = np.stack([-gx, np.ones_like(gx), -gz], -1) * side; s.N = unit(unit(n) * (1 - FLAT) + np.array([0, side, 0]) * FLAT)
    def read(s, M, u, v): return map_coordinates(M, [(v - s.Z[0]) / .005, (u - s.X[0]) / .005], order=1, mode='nearest')
    def y(s, u, v): return s.read(s.D, u, v)
    def n(s, u, v): return unit(np.stack([s.read(s.N[..., k], u, v) for k in range(3)], -1))
    def at(s, u, v, h): return np.stack([u, s.y(u, v), v], -1) + s.n(u, v) * h[:, None]
    def find(s, P, rounds=40):
        """a place in space -> (u, v, how far out from there), and what is left over"""
        u, v, h = P[:, 0].copy(), P[:, 2].copy(), np.zeros(len(P))
        for _ in range(rounds): n = s.n(u, v); q = P - n * h[:, None]; h = h + .8 * (q[:, 1] - s.y(q[:, 0], q[:, 2])) / n[:, 1]; q = P - n * h[:, None]; u, v = u + .8 * (q[:, 0] - u), v + .8 * (q[:, 2] - v)
        return u, v, h, np.linalg.norm(s.at(u, v, h) - P, axis=1)
def seen_from(P, side):
    """the outermost of these points in every square, gaps filled from round about"""
    X, Z = Front.X, Front.Z; i, j = np.round((P[:, 2] - Z[0]) / .005).astype(int), np.round((P[:, 0] - X[0]) / .005).astype(int); ok = (i >= 0) & (i < len(Z)) & (j >= 0) & (j < len(X)); D = np.full((len(Z), len(X)), -9.); np.maximum.at(D, (i[ok], j[ok]), P[ok, 1] * side); have = D > -.02
    g = np.argwhere(have); t = cKDTree(g); a = np.argwhere(~have); D[~have] = D[have][t.query(a)[1]]; return D * side
def taut(D, side, soft):
    """a smooth shell over it that it nowhere comes through"""
    D = D * side; S = gaussian_filter(D, soft, mode='nearest')
    for _ in range(4): S = S + gaussian_filter(maximum_filter(np.maximum(D - S, 0), 11), 4., mode='nearest')
    return S * side
class Smith:
    def __init__(s, body, fitf, dressed, cut):
        s.z = z = np.load(fitf, allow_pickle=True); s.k = float(z['k']); s.r, s.S, s.ST, s.SW = full(body); s.o = Out(np.load(cut)); A, T2, G = finer(z['old'], z['tri'], z['go']); m = (G[:, 1:3].sum(1) < .5) & (A[:, 2] < 1.66)
        s.old = {e: Front(e, seen_from(A[m], e), SOFT) for e in (-1, 1)}; s.new = {e: Front(e, taut(s.form(e), e, 5.), 0) for e in (-1, 1)}; s.has = {short(p): p for p in pickle.load(open(dressed, 'rb'))}; s.one = {n: np.eye(len(s.r.names))[i] for i, n in enumerate(s.r.names)}
    def form(s, side):
        """the form of his tunic from ahead or from behind"""
        X, Z = Front.X, Front.Z; y = np.arange(.30, -.06, -.002); g = np.stack(np.meshgrid(Z, X, indexing='ij'), -1).reshape(-1, 2)
        P = np.stack([np.repeat(g[:, 1], len(y)), np.tile(y * side, len(g)), np.repeat(g[:, 0], len(y))], 1); d = s.o.d(P).reshape(len(g), len(y)) < 0; i = d.argmax(1); D = np.where(d.any(1), y[i], np.nan).reshape(len(Z), len(X)); have = np.isfinite(D); q = np.argwhere(have); a = np.argwhere(~have); D[~have] = D[have][cKDTree(q).query(a)[1]]; return D * side
    def home(s, Q, W): return skin_to(Q, W, s.z['Q'], s.z['X'], s.z['H'], back=True)
    def with_(s, n, c, over=-9.):
        """as that piece went: the even stretch that comes nearest to it"""
        p = next(p for p in c.parts if p['name'] and short(p) == n); a, b = p['P'], s.has[n]['rest']; m = a[:, 2] > over; M = np.linalg.lstsq(np.c_[a[m], np.ones(m.sum())], b[m], rcond=None)[0]; return lambda P: np.c_[P, np.ones(len(P))] @ M
    def plain(s, ps, e):
        """breast, belly or back plates as they were drawn: (u, v, h) of each, with the bumps of today's trunk beneath them taken out. What faces him is even all over, and what is over it stands as far from that as it did"""
        got = [s.old[e].find(p['P']) for p in ps]; assert max(g[3].max() for g in got) < 2e-4, [(short(p), g[3].max()) for p, g in zip(ps, got)]; U, V, H_, I = [], [], [], []
        for i, (p, (u, v, h, _)) in enumerate(zip(ps, got)): m = (look.normals(p['P'], p['T']) * s.old[e].n(u, v)).sum(1) < -.5; U.append(u[m]); V.append(v[m]); H_.append(h[m]); I.append(np.full(m.sum(), i))
        U, V, H_, I = map(np.concatenate, (U, V, H_, I)); c0 = np.array([0, V.mean()]); f = lambda u, v: (lambda x, y: np.stack([x ** 2, y, y ** 2, x ** 2 * y, x ** 4, y ** 3], 1))(np.abs(u) / .1, (v - c0[1]) / .1); one = np.eye(len(ps))[I]; ok = np.ones(len(U), bool)
        for _ in range(3): k = np.linalg.lstsq(np.r_[np.c_[one, f(U, V)][ok], np.c_[np.zeros((6, len(ps))), .4 * np.eye(6)]], np.r_[H_[ok], np.zeros(6)], rcond=None)[0]; left = H_ - np.c_[one, f(U, V)] @ k; ok = np.abs(left) < max(.004, 3.5 * np.median(np.abs(left)))          # (a corner of the rim that faces in is not his side of the plate)
        U, V, left, one = U[ok], V[ok], left[ok], one[ok]; q = np.unique(np.round(np.c_[U, V] / .004).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.bincount(q); av = lambda a: np.bincount(q, a) / n; bump = RBFInterpolator(np.c_[av(U), av(V)], av(left), neighbors=60, smoothing=1e-5, kernel='thin_plate_spline'); low = (np.c_[one, f(U, V)] @ k).min(); print('   ', [short(p) for p in ps], 'bumps of', np.round(np.quantile(left, [0, .05, .95, 1]) * 1000, 1), 'mm taken out')
        return {short(p): (*s.trim(u, v, e), h - bump(np.c_[u, v]) - low) for p, (u, v, h, _) in zip(ps, got)}
    def trim(s, u, v, e):
        """a breastplate's edge runs evenly past his arm (today's has a notch there, which is filled); its points begin with that edge, going round"""
        q = np.c_[u, v]; m = int(np.argmax(np.linalg.norm(q - q[0], axis=1)[8:] < .005)) + 8; R = q[:m]; P = R[ConvexHull(R).vertices]; E = np.roll(P, -1, 0) - P; t = np.clip(((R[:, None] - P) * E).sum(2) / (E ** 2).sum(1), 0, 1); on = P + t[..., None] * E; i = np.linalg.norm(on - R[:, None], axis=2).argmin(1); d = on[np.arange(m), i] - R
        k = np.clip((np.abs(R[:, 0]) - .125) / .03, 0, 1); d = d * (k * k * (3 - 2 * k) * (e < 0))[:, None]; d = np.stack([gaussian_filter1d(d[:, k], 1., mode='wrap') for k in (0, 1)], 1); r, i = cKDTree(R).query(q, 6); w = np.exp(-(r / .009) ** 2) + 1e-9; q = q + (d[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True) * np.exp(-(r[:, :1] / .022) ** 2); return q[:, 0], q[:, 1]
    def stitches(s, p, straps):
        """the stitching down both edges of each strap, sewn anew: as many as there were, evenly, each like the one of middling size"""
        n = len(p['P']); l = connected_components(sp.coo_matrix((np.ones(len(p['T']) * 2), (np.r_[p['T'][:, 0], p['T'][:, 1]], np.r_[p['T'][:, 1], p['T'][:, 2]])), (n, n)), False)[1]; ids = [np.flatnonzero(l == k) for k in range(l.max() + 1)]; at = np.array([p['P'][i].mean(0) for i in ids]); long = np.array([np.ptp(p['P'][i], axis=0).max() for i in ids]); Q = np.zeros((n, 3)); W = np.zeros((n, len(s.r.names)))
        own = np.array([cKDTree(m['P']).query(at)[0] for m in straps]).argmin(0); size = np.array([len(i) for i in ids]); usual = int(np.bincount(size).argmax()); pick = [k for k in range(len(ids)) if size[k] == usual]; k0 = pick[int(np.argsort(long[pick])[len(pick) // 2])]
        X = p['P'][ids[k0]] - at[k0]; U, S_, V = np.linalg.svd(X - X.mean(0)); X = (X - X.mean(0)) @ V.T; X = X * (1 if S_[0] > S_[1] else 1)          # (along it, across it, and through it)
        for j, m in enumerate(straps):
            mid, C, G, top = m['frame']; mine = np.flatnonzero(own == j); left = np.linalg.norm(at[mine][:, None] - G[None, :, 0], axis=2).min(1) < np.linalg.norm(at[mine][:, None] - G[None, :, 4], axis=2).min(1); a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
            for side, u in ((left, .17), (~left, .83)):
                k_ = mine[side]; order = k_[np.argsort([np.linalg.norm(mid - at[k], axis=1).argmin() + 1e-3 * i for i, k in enumerate(k_)])]
                for i, k in enumerate(order):
                    if size[k] != usual: W[ids[k]] = m['W2'][0]; Q[ids[k]] = C[0]; continue
                    f = np.interp((i + .5) / len(order) * a[-1], a, np.arange(len(C))); r = min(int(f), len(C) - 2); f -= r; row = top[r] * (1 - f) + top[r + 1] * f; t = unit(top[r + 1].mean(0) - top[r].mean(0)); w = unit(row[4] - row[0]); up = unit(np.cross(w, t)); up = up if up @ (row[2] - (C[r] * (1 - f) + C[r + 1] * f)) > 0 else -up; w = np.cross(up, t); x = u * 4; c = int(x); c = row[c] * (1 - (x - c)) + row[c + 1] * (x - c); Q[ids[k]] = c + up * .0015 + X * BAND @ np.stack([t, w, up]); W[ids[k]] = m['W2'][r * 7 + int(round(u * 4))]
        T = p['T']; nrm = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]); j = cKDTree(np.concatenate([m['frame'][3].reshape(-1, 3) for m in straps])).query(Q[T].mean(1))[1]; mids = np.concatenate([np.repeat(m['frame'][1], 5, 0) for m in straps])[j]; tops = np.concatenate([m['frame'][3].reshape(-1, 3) for m in straps])[j]; bad = (nrm * s.o.n(tops)).sum(1) < 0; p['T'] = np.where(bad[:, None], T[:, ::-1], T); return Q, four(W)
    def way(s, n, C):
        """the line a strap takes on him, from where it went on today's hero (its middle, from ahead to behind): over his shoulder, or round his ribs just above the sash, beneath the cloth that hangs from his sleeves"""
        x = 1 if C[len(C) // 2, 0] > 0 else -1; t = np.linspace(0, 1, 160); at = lambda k: np.interp(t, np.linspace(0, 1, len(C)), C[:, k]); up = lambda z: NEW[0] + (z - OLD[0]) * (NEW[1] - NEW[0]) / (OLD[1] - OLD[0])
        if kind(n) == 'yoke':
            a = np.radians(np.interp(t, [0, 1], [-78, 62])); X = np.interp(t, [0, .25, .5, .75, 1], her([.108, .120, .1275, .118, .096], [.076, .084, .089, .083, .068])); O = np.stack([X * x, np.full(160, her(.010, 0)), np.full(160, Hz(1.47))], 1); D = np.stack([0 * a, np.sin(a), np.cos(a)], 1)
        else:
            f = np.unwrap(np.arctan2(at(0) * x, -at(1))); g = lambda q: np.radians(q); e = FAR.get(n, (13, 13)); f = np.interp(t, np.r_[0, .12, .88, 1], [f[0] - g(e[0]), f[19], f[-20], f[-1] + g(e[1])]); z = up(at(2)); low = Hz(dict(halfstrapb=1.19).get(n, 1.236)); dip = np.exp(-((np.degrees(f) - 95) / WIDE_DIP.get(n[:-1], 33)) ** 2); z = z - np.maximum(z[np.abs(np.degrees(f) - 95).argmin()] - low, 0) * dip + RISE.get(n, 0) * np.clip(1 - t / .3, 0, 1); O = np.stack([0 * z, 0 * z, z], 1); D = np.stack([np.sin(f) * x, -np.cos(f), 0 * z], 1)
        r = np.arange(.36, .02, -.001) if kind(n) == 'yoke' else np.arange(.04, .30, .001); L = []
        for o, d in zip(O, D): v = s.o.d(o + r[:, None] * d); i = int(np.argmax(v < 0)) if kind(n) == 'yoke' else int(np.argmax(v > 0)); L.append(o + r[i] * d)
        L = np.array(L); L = np.stack([gaussian_filter1d(L[:, k], 5, mode='nearest') for k in range(3)], 1); L = s.o.onto(L); return L if kind(n) == 'yoke' or not HUG else L - s.o.n(L) * s.hug(L)[:, None]
    def hug(s, P): f = np.degrees(np.arctan2(np.abs(P[:, 0]), -P[:, 1])); return HUG * np.exp(-((f - 80) / 34) ** 2) - PROUD * np.exp(-((f - 118) / 15) ** 2)
    def strap(s, p, thin=.8, cols=4):
        """a leather strap, laid anew along its way: rows of so many points across the top and one down each side (tools/blender/jedi.py strap), three more at each end"""
        P = p['P']; w = cols + 3; R = (len(P) - 6) // w; G = P[:R * w].reshape(R, w, 3); mid = G[:, cols // 2]; back = mid[0, 1] > mid[-1, 1]; half = np.linalg.norm(G[:, cols] - G[:, 0], axis=1).mean() / 2 * BAND; high = np.linalg.norm(G[:, 0] - G[:, cols + 1], axis=1).mean() * thin * DEEP
        a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))]; a = a / a[-1]; L = s.way(short(p), mid[::-1] if back else mid); L = L[::-1] if back else L; b = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; C = np.stack([np.interp(a * b[-1], b, L[:, k]) for k in range(3)], 1)
        t = unit(np.gradient(C, axis=0)); N = s.o.n(C); N = unit(np.stack([gaussian_filter1d(N[:, k], 1.2, mode='nearest') for k in range(3)], 1)); N = unit(N - t * (N * t).sum(1, keepdims=True)); W = np.cross(N, t); W = W if ((G[:, cols] - G[:, 0]) * W).sum() > 0 else -W; u = np.linspace(-1, 1, cols + 1)
        lay = lambda i, u_, h: (lambda q: q + N[i] * np.asarray(h)[..., None])(C[i] + W[i] * (u_ * half)[:, None]); base = C[:, None] + W[:, None] * (u * half)[None, :, None]; d = s.o.d(base.reshape(-1, 3)).reshape(R, cols + 1); d = d + s.hug(base.reshape(-1, 3)).reshape(d.shape) if HUG and kind(short(p)) != 'yoke' else d; lift = gaussian_filter1d(np.maximum((-d).max(1), 0), 1.5, mode='nearest') + .0012          # (it lies on him with its whole width, and no edge of it digs in)
        prof = high * np.array([.72] + [1.] * (cols - 1) + [.72]); top = base + N[:, None] * (lift[:, None] + prof)[..., None]; rim = np.stack([base[:, 0] - N * .003, base[:, -1] - N * .003], 1); body = np.concatenate([top, rim], 1).reshape(-1, 3); ends = np.concatenate([base[0, 1:-1] - N[0] * .003, base[-1, 1:-1] - N[-1] * .003]); p['frame'] = (mid, C, G, top); return np.r_[body, ends]
    def outward(s, p):
        """its triangles so that a strap's top faces away from him, whichever way round it was laid"""
        Q, T = p['Q2'], p['T']; n = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]); return T if (n * s.o.n(Q[T].mean(1))).sum() > 0 else T[:, ::-1].copy()
    def on_strap(s, p, m):
        """a buckle: as it lay on the strap"""
        mid, C, G, top = m['frame']; i = int(np.linalg.norm(mid - p['P'].mean(0), axis=1).argmin()); i = min(max(i, 1), len(mid) - 2); f = lambda G: (lambda t, w: np.stack([unit(t), unit(np.cross(unit(w), unit(t))), unit(np.cross(unit(np.cross(unit(w), unit(t))), unit(t)))]))(G[i + 1, 2] - G[i - 1, 2], G[i, 4] - G[i, 0]); A, B = f(G), f(top); return top[i, 2] + (p['P'] - G[i, 2]) * BAND @ A.T @ B
    def throat(s, p, n=36, m=7):
        """the guard round his neck: today's ring, its dents smoothed out, standing on his shoulders and the straps over them"""
        G = p['P'][:(n + 1) * m].reshape(n + 1, m, 3); G = (G + G[::-1] * [-1, 1, 1]) / 2; G = G if G[0, 0, 0] > 0 else G * 1; pad = np.concatenate([2 * G[:1] - G[6:0:-1], G, 2 * G[-1:] - G[-2:-8:-1]]); G = gaussian_filter1d(pad, 2.2, axis=0)[6:-6]
        Q = (G - [0, .015, 0]) * [.93, .95, .96] + [0, .030, .036]; Q = Q if NECK is None else (Q - NECK[0]) * NECK[2] + NECK[1]; F = p['T'][(p['T'] < (n + 1) * m).all(1)]
        if OPEN: o = look.normals(Q.reshape(-1, 3), F).reshape(Q.shape).mean(1) * [1, 1, 0]; far = np.minimum(np.arange(n + 1), n - np.arange(n + 1)); o = np.stack([gaussian_filter1d(unit(o)[:, k], 1.5, mode='nearest') for k in range(3)], 1); Q = Q + (o * (OPEN[0] * (1 - smoothstep(far, 0, OPEN[1])))[:, None])[:, None]
        N = look.normals(Q.reshape(-1, 3), F); return np.r_[Q.reshape(-1, 3), Q.reshape(-1, 3) - N * .0075]
    def set(s, p, c):
        """one piece: where it is in the modelling pose, and which joints carry it"""
        n = short(p); q = kind(n); P = p['P']; S = side(n); x = 1 if S == 'L' else -1; o = s.one
        if q in ('chest', 'back', 'belly'):
            e = 1 if q == 'back' else -1; u, v, h = s.drawn[n]; v = NEW[0] + (v - OLD[0]) * (NEW[1] - NEW[0]) / (OLD[1] - OLD[0]); Q = s.new[e].at(u * WIDE, v, CLEAR + h * THIN[q])
            W = o['chest'] if q != 'belly' else tie(Q.mean(0)[None], s.z, s.SW)[0]; return Q, np.tile(W, (len(P), 1))
        if q in ('shoulder', 'upper'):
            Q = P * [x, 1, 1] + DOME[1] - DOME[0] if ROUND == 1 else (P * [x, 1, 1] - DOME[0]) * [ROUND, ROUND, ROUND if q == 'shoulder' else LONG] + DOME[1]; j = f'upperarm.{S}'; w = p['W'].mean(0); half = float(w[[i for i, m in enumerate(c.names) if m.endswith('shm')]].sum()); W = o[j + '^1'] * half + o[j + '~0'] * (1 - half) if q == 'shoulder' else o[j + '~1']; W = np.tile(W, (len(P), 1)); return s.home(Q * [x, 1, 1], W), W
        if q in ('fore', 'shin'):
            m = ('bracer' if q == 'fore' else 'shaft') + S; Q = s.with_(m, c, -9 if q == 'fore' else .16)(P); i = cKDTree(s.has[m]['rest']).query(Q.mean(0), 24)[1]; W = np.tile(s.has[m]['W'][i].mean(0), (len(P), 1)) if 'buckled' not in n else s.has[m]['W'][cKDTree(s.has[m]['rest']).query(Q, 4)[1]].mean(1); W = four(W); return s.home(Q, W), W
        if q == 'throat': return s.throat(p), np.tile(o['chest'], (len(P), 1))
        Q = s.strap(p); g = np.zeros((len(P), 6)); g[:, 0] = 1; return Q, four(tie(Q, s.z, s.SW, g))
    def sunk(s, P, m, e, u, v, h, by):
        """some of its points, so much deeper, and which of all of them are gone"""
        Q = P.copy(); Q[m] = s.new[e].at(u, v, h - by); gone = np.zeros(len(P), bool); gone[m] = by > GONE; return Q, gone
    def under_robe(s, p):
        """a breastplate, and what is on it, as it is worn under the outer robe: its outer rounds sink into his shirt, where nobody sees them. When an arm comes across his chest the robe lies against that arm, and they would stand through it. None: nothing on it is there"""
        P, W = p['Q2'], p['W2']; names = s.r.names; m = (W[:, [n.split('.')[0].split('~')[0].split('^')[0] in ('chest', 'spine') for n in names]].sum(1) > .5) & (P[:, 1] < 0) & (P[:, 2] > Hz(1.15))
        if not (m & (np.abs(P[:, 0]) > SINK[0])).any(): return None
        u, v, h, off = s.new[-1].find(P[m]); assert off.max() < 1e-3, (short(p), off.max()); t = np.clip((np.abs(u) - SINK[0]) / (SINK[1] - SINK[0]), 0, 1); return s.sunk(P, m, -1, u, v, h, SINK[2] * t * t * (3 - 2 * t))
    def under_hood(s, p):
        """a back plate, and what is on it, as it is worn under a hood by itself: when he turns in a lunge his arm takes the cloth away over its outer edge"""
        n = short(p); P, W = p['Q2'], p['W2']; (x0, x1), (z0, z1), (z2, z3), by, (x2, x3, low) = BEHIND
        if kind(n) != 'back' and (kind(n) != 'on' or p['mat'] == 'tunic'): return None
        m = (W[:, [q.split('.')[0].split('~')[0].split('^')[0] in ('chest', 'spine') for q in s.r.names]].sum(1) > .5) & (P[:, 1] > her(.05, .03)) & (P[:, 2] > Hz(1.28))
        if not (m & ((np.abs(P[:, 0]) > x0) & (P[:, 2] > z0 - low) | (P[:, 2] > z2))).any(): return None
        u, v, h, off = s.new[1].find(P[m]); assert off.max() < 1e-3, (n, off.max()); f = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1)); return s.sunk(P, m, 1, u, v, h, by * f((v - z0 + low * f((np.abs(u) - x2) / (x3 - x2))) / (z1 - z0)) * np.maximum(f((np.abs(u) - x0) / (x1 - x0)), f((v - z2) / (z3 - z2))))
    def suit(s, c):
        mine = [p for p in c.parts if p['name'] and (p['mat'] in ('clonewar', 'cwmark') or re.match(r'(plate|legion|harness|girth|clone|siege|half)', short(p)))]; by = {}; out = []; s.drawn = {}
        for q, e in (('chest', -1), ('belly', -1), ('back', 1)): ps = [p for p in mine if kind(short(p)) == q]; s.drawn.update(s.plain(ps, e) if ps else {})
        for p in sorted(mine, key=lambda p: (kind(short(p)) == 'on', kind(short(p)) == 'buckle')):
            n = short(p); q = kind(n); p['T0'] = p['T']
            if q == 'on' and p['mat'] == 'tunic': p['Q2'], p['W2'] = s.stitches(p, [m for m in by.values() if kind(short(m)) in ('yoke', 'girth') and short(m) not in BARE])
            elif q == 'on': p['Q2'] = u.find(p['P'], p['T']).place(.0006); p['W2'] = four(u.share('W2')); i = np.searchsorted(np.cumsum([len(h['P']) for h in hard]), u.t[:, 0], 'right'); m = np.bincount(i, minlength=len(hard)); p['on'] = short(hard[m.argmax()]) if m.max() > .9 * len(i) else None; p['host'] = [short(hard[k]) for k in i]          # (which one it lies on, if it is one)
            elif q == 'buckle':
                m = by[min(by, key=lambda m: cKDTree(by[m]['P']).query(p['P'].mean(0))[0] if kind(m) in ('yoke', 'girth') else 9)]; i = cKDTree(m['P']).query(p['P'].mean(0), 24)[1]; p['Q2'] = s.on_strap(p, m); p['W2'] = np.tile(four(m['W2'][i].mean(0)[None]), (len(p['P']), 1))
                if n == 'harnessbuckleR': twin = next(v for v in out if short(v) == 'harnessbuckleL'); p['Q2'], p['T'] = twin['Q2'] * [-1, 1, 1], twin['T'][:, ::-1].copy(); p['T0'] = p['T']          # (today's right one stands on edge)
            else: p['Q2'], p['W2'] = s.set(p, c); by[n] = p; p['T'] = s.outward(p) if q in ('yoke', 'girth') else p['T']; p['T0'] = p['T'] if q not in ('yoke', 'girth') else p['T'][(p['T'] % 7 < 5).all(1) & (p['T'] < len(p['P']) - 6).all(1)]
            if q != 'on': hard = [v for v in by.values()] + [v for v in out if kind(short(v)) == 'buckle'] + ([p] if q == 'buckle' else []); u = Under(hard)
            out.append(p)
        return out
if __name__ == '__main__':
    folder, body, fitf, dressed, cut, to, *only = sys.argv[1:]; s = Smith(body, fitf, dressed, cut); got = {}
    out = lambda p, when: dict(name=p['name'], mat=p['name'].split('__')[1], over=p['over'], hull=bool(p['hull']), basic=p['basic'], P=p['Q2'], T=p['T'], N=turned(p['N'], p['P'], p['Q2'], p['T']) if p['own'] else None, W=p['W2'], color=p['color'], inkWide=p['inkWide'], inkBias=p['inkBias'], when=when)
    def less(p, when, Q, gone):
        """the same without what has sunk out of sight. None: nothing of it is left"""
        q = out(p | dict(Q2=Q), when); T = q['T'][~gone[q['T']].all(1)]; use, i = np.unique(T, return_inverse=True); return q | dict(T=i.reshape(-1, 3), **{k: q[k][use] for k in ('P', 'N', 'W', 'color', 'inkWide', 'inkBias') if q[k] is not None}) if len(T) else None
    def guarded(p):
        """which of a piece's points give way to the shoulder guard"""
        gives = lambda n: kind(n) in ('shoulder', 'upper') and side(n) == 'L' or n in GUARDED[1]; n = short(p); return np.array([gives(h) for h in p['host']]) if 'host' in p else np.full(len(p['Q2']), n == 'half5film' or gives(n))          # (the half plate's stitches are those of its side straps)
    def add(to, p, q, tags):
        """a piece as it is worn, and what of it is left beside the shoulder guard"""
        if q is None: return
        g = guarded(p) if len(q['P']) == len(p['Q2']) else np.zeros(len(q['P']), bool); to.append(q | dict(when=tags(GUARDED[0]) if g.any() else tags()))
        if g.any() and not g.all(): to.append(less(p, tags(GUARDED[0][1:]), p['Q2'], g))
    for w in (only[0].split(',') if only else WHICH):
        a, b = (s.suit(Closet(f'{folder}/{w}{t}.json', s.k)) for t in ('', '-robed')); A, B = ({short(p) for p in q} for q in (a, b)); hood = lambda p: HOODED if (lambda n: n.startswith(('harnessbuckle', 'siegefin')) or n == 'siegethroat' or kind(n) == 'on' and p['mat'] != 'tunic' and p['on'] == 'siegethroat')(short(p)) else ''; got[w] = []
        for p in a:
            tags = lambda *t: '&'.join(x for x in (f'plate-{w}', *t) if x); both = short(p) in B; Q = s.under_robe(p) if both else None; H = None if both else s.under_hood(p); add(got[w], p, out(p, ''), lambda *g: tags('' if both and Q is None else '!robe-outer', HOODED if H is not None else hood(p), SCARFED if 'siegethroat' in (short(p), p.get('on')) else '', *g))
            if H is not None: got[w].append(less(p, tags('!robe-outer', 'head-hood'), *H))
            if Q is not None: got[w].append(less(p, tags('robe-outer'), *Q))
        for p in b:
            if short(p) not in A: Q = s.under_robe(p); got[w].append(out(p, tags('robe-outer')) if Q is None else less(p, tags('robe-outer'), *Q))
        got[w] = [q for q in got[w] if q]
        print(w, len(got[w]), 'pieces', sum(len(p['T']) for p in got[w]), 'triangles', {t: [short(p) for p in got[w] if p['when'].replace(f'plate-{w}', '') == t] for t in dict.fromkeys(p['when'].replace(f'plate-{w}', '') for p in got[w])}, flush=True)
    pickle.dump(got, open(to, 'wb'))
