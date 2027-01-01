"""WRAPPED FOREARMS: a strip of cloth wound round each forearm from the wrist up to beneath the sleeve, each turn laid over the last. They take the bracers' place, so beneath the sleeve, which hangs over
their upper edge, they are as big as those; from there down they lie on his arm. A strip has an edge with an underside, so that the ink finds each turn.
wraps.py <body-light.npz> <dressed.npz.pkl> <out.pkl>: a list of pieces as dress.py makes them"""
import sys, os, pickle, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'cloth')]
from man import Rig; from closet import lifted; from sizes import HER, her; from outfit import tied; from scipy.ndimage import gaussian_filter, map_coordinates; from scipy.spatial import ConvexHull
LONG = her(1, .966)                                     # her forearm beside his
WRIST, TOP, PITCH = .241 * LONG, .113 * LONG, .0213 * LONG       # how far down his forearm (from the elbow, m) the first turn's edge lies, and the last one's; what each turn climbs
THICK, LAP = .0017, .0019                               # the cloth, and what it lies on where it laps over the turn before
STEP = np.radians(11.25)                                # a point each so many degrees round
A = np.radians(np.arange(-180, 180, 6.)); Z = np.arange(.05, .262, .004) * LONG
def arm(r, side='.L'):
    e, w = r.at('forearm' + side), r.at('hand' + side); ax = (w - e) / np.linalg.norm(w - e); u = np.cross(ax, [0, 0, 1.]); u /= np.linalg.norm(u); return e, ax, u, np.cross(ax, u)
def about(P, fr): q = P - fr[0]; x, y = q @ fr[2], q @ fr[3]; return q @ fr[1], np.arctan2(y, x), np.hypot(x, y)
def sown(P, T, n=14): t = P[T]; i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1)); m = i + j <= n; a, b = i[m] / n, j[m] / n; return (t[:, None, 0] * (1 - a - b)[:, None] + t[:, None, 1] * a[:, None] + t[:, None, 2] * b[:, None]).reshape(-1, 3)
def form(h, a, d, taut):
    """how far out it runs each way at each height; taut: hollows bridged"""
    R = np.full((len(Z), len(A)), np.nan)
    for k, z in enumerate(Z):
        m = np.abs(h - z) < .005
        if m.sum() < 12: continue
        X = np.stack([np.cos(a[m]), np.sin(a[m])], 1) * d[m][:, None]; X = X[ConvexHull(X).vertices] if taut else X; D = np.stack([np.cos(A), np.sin(A)], 1)
        if taut:          # (the hull along each ray)
            Y = np.roll(X, -1, 0); E = Y - X; c = D[:, None, 0] * E[None, :, 1] - D[:, None, 1] * E[None, :, 0]; t = (X[None, :, 0] * E[None, :, 1] - X[None, :, 1] * E[None, :, 0]) / np.where(np.abs(c) < 1e-9, 1e-9, c); s = (X[None, :, 0] * D[:, None, 1] - X[None, :, 1] * D[:, None, 0]) / np.where(np.abs(c) < 1e-9, 1e-9, c); R[k] = np.where((t > 0) & (s >= -1e-6) & (s <= 1 + 1e-6), t, 0).max(1)
        else:
            i = np.round((np.degrees(np.arctan2(X[:, 1], X[:, 0])) + 180) / 6).astype(int) % len(A); np.maximum.at(R[k], i, d[m]) if not np.isnan(R[k]).any() else None; g = np.zeros(len(A)); np.maximum.at(g, i, d[m]); R[k] = np.where(g > 0, g, np.nan)
    ok = np.isfinite(R).all(1); k = np.flatnonzero(ok); R = np.stack([np.interp(np.arange(len(Z)), k, R[k, j]) for j in range(len(A))], 1); return gaussian_filter(R, (2.0, 1.2), mode=('nearest', 'wrap'))
def wound(base):
    """the strip: (rows, columns, 3) as how far down the arm, which way and how far out, its corners, and how light each point is"""
    turns = 1.06 + (WRIST - TOP) / PITCH; U = np.arange(0, turns * 2 * np.pi + 1e-6, STEP); n = U / (2 * np.pi); low = WRIST - PITCH * np.clip(n - 1.06, 0, None) + .0011 * np.sin(2.3 * U / 6.3 + 1.) * np.clip(n - 1, 0, 1) + .0007 * np.sin(U * 1.7) * np.clip(n - 1, 0, 1)      # (wound by hand: never quite even)
    #      up the arm from its lower edge, how far off what it lies on, how light
    rows = [(.0045, LAP - .0002, .45), (.0003, LAP, .5), (0., LAP + THICK * .8, .92), (.0012, LAP + THICK * 1.12, 1.03), (.008, LAP + THICK * .75, 1.02), (PITCH - .0065, THICK * 1.12, 1.), (PITCH - .0012, THICK, .74), (PITCH + .003, THICK * .75, .55)]
    at = np.array([[low - s, U, o + base(low - s, U)] for s, o, _ in rows]).transpose(0, 2, 1); light = np.repeat(np.array([l for *_, l in rows])[:, None], len(U), 1)
    C, R = len(U), len(rows); i, j = np.meshgrid(np.arange(C - 1), np.arange(R - 1)); a = (j * C + i).ravel(); T = np.concatenate([np.stack([a, a + 1, a + C + 1], 1), np.stack([a, a + C + 1, a + C], 1)]); return at, T, light
if __name__ == '__main__':
    body, dressed, out = sys.argv[1:4]; r = Rig(body); HER and lifted(r); D = {p['name'].split('__')[2]: p for p in pickle.load(open(dressed, 'rb'))}; fr = arm(r); B = D['bracerL']
    S = r.P[r.P[:, 0] > her(.25, .20)]; h, a, d = about(S, fr); m = d < .09; skin = form(h[m], a[m], d[m], True); q = sown(B['P'], B['T']); h, a, d = about(q, fr); m = (h > .104 * LONG) & (h < .232 * LONG); hard = form(h[m], a[m], d[m], False)
    k = np.clip((Z / LONG - .150) / .06, 0, 1)[:, None]; k = k * k * (3 - 2 * k); R = np.minimum(skin, hard + .001) * (1 - k) + skin * k; R = gaussian_filter(R, (1.5, 1.), mode=('nearest', 'wrap')) + .0004
    base = lambda h, a: map_coordinates(np.c_[R, R[:, :1]], [np.clip((h - Z[0]) / (Z[1] - Z[0]), 0, len(Z) - 1), ((a + np.pi) % (2 * np.pi)) / np.radians(6)], order=1); at, T, light = wound(base)
    x, y, w = at[..., 0].ravel(), at[..., 1].ravel(), at[..., 2].ravel(); P = fr[0] + x[:, None] * fr[1] + (w * np.cos(y))[:, None] * fr[2] + (w * np.sin(y))[:, None] * fr[3]
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); c = P[T].mean(1); o = c - fr[0] - ((c - fr[0]) @ fr[1])[:, None] * fr[1]; T = T if (n * o).sum(1).mean() > 0 else T[:, ::-1]; W = tied(P, (r.P, None, r.W), soft=.012); pieces = []
    for s, x_ in (('L', 1), ('R', -1)):
        W_ = W if x_ > 0 else W[:, [r.names.index(n.replace('.L', '.#').replace('.R', '.L').replace('.#', '.R')) for n in r.names]]
        pieces.append(dict(name=f'jedi__tabard__wrap{s}__arms-wraps', mat='tabard', P=P * [x_, 1, 1], T=T if x_ > 0 else T[:, ::-1], W=W_, color=np.repeat(light.ravel()[:, None], 3, 1), ink=True, inkWide=np.full(len(P), .55), inkBias=np.full(len(P), .5)))
    pickle.dump(pieces, open(out, 'wb')); print('points', len(P), 'triangles', len(T), 'turns', at.shape[1] * STEP / 2 / np.pi, 'radius at the wrist %.3f to %.3f, at the top %.3f to %.3f' % (R[-6].min(), R[-6].max(), R[15].min(), R[15].max()))
