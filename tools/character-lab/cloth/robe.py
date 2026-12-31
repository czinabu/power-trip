"""THE OUTER ROBE: heavy wool over everything else he wears, cut as a monk's robe is: straight from the shoulders to the ankles and wider all the way down, open in front, wide sleeves that
hang from the arm, and a hood that is one with it. It is cut on him with his arms held out, so that sleeves and body are one cloth with a clean armpit, and hangs as it will once they come down.
python robe.py <body-light.npz> <over.npz: what lies under it (over.py)> <out.pkl> [how many squares] [up: with the hood up, alone: only the hood, as a mantle]"""
from shell import *
from tailor import support, taut, weave, edges
import cowl; from sizes import Hz, Wx, her, HER
high = lambda q, by=1.: ([float(Hz(z)) for z in q[0]], [her(w, w * by) for w in q[1]])          # (a line given by height, on whoever it is for: hers so much narrower)
ARMS, CLAV = 42., 6.                     # how far his arms are raised to the side for the cutting (degrees), and his shoulders with them
HEM = Hz(.115)                            # the hem over the floor (metres, modelling pose)
EASE = dict(yoke=.010, chest=.024, sleeve=.016)       # room between what he wears and the robe
FLARE = dict(side=.105, back=.150, front=.075)        # how much further out it is cut for every metre down from the breast
FALL = Hz(1.33)                              # from here down it falls straight
GAP = high(([.10, .90, 1.10, 1.35, 1.50, 1.60], [.200, .150, .135, .112, .096, .088]), .76)         # the front stands open: half as wide as the opening is, by height
SLEEVE = dict(top=her(.020, .017), deep=her([.150, .175, .290], [.122, .146, .245]), round=her([.092, .088, .080], [.071, .069, .065]), end=1.03)      # the cloth above the arm; how far below it the sleeve hangs at the shoulder, the elbow and the wrist, half its depth front to back there; where it ends along the forearm (its share)
one = lambda n=1: np.tile([1., 0, 0, 0], (n, 1))
def armsout(r, up=ARMS, clav=CLAV):
    """his joints with the arms held out so far (turns, places, rest)"""
    L = {n: one() for n in r.main}; D = np.radians
    for S, m in (('.L', 1), ('.R', -1)): a = np.array([[0, -1. * m, 0]]); L['clavicle' + S] = qaxis(a, np.array([D(clav)])); L['upperarm' + S] = qaxis(a, np.array([D(up - clav)]))
    W, X = r.worlds(r.helpers(L), r.head['hips'][None]); return np.stack([W[n][0] for n in r.names]), np.stack([X[n][0] for n in r.names]), np.stack([r.at(n) for n in r.names])
def plate(Q, a, b, c, e, front, deep, rad, top):
    """distance from a sleeve: a flat piece that hangs from the arm a-b-c along e, as deep as it says at each of the three, and so thick front to back (front: that way)"""
    out = np.full(len(Q), 9.); l1 = np.linalg.norm(b - a); l2 = np.linalg.norm(c - b)
    for p, q, d0, d1, r0, r1 in ((a, b, deep[0], deep[1], rad[0], rad[1]), (b, c, deep[1], deep[2], rad[1], rad[2])):
        u = q - p; l = np.linalg.norm(u); u = u / l; v = e - u * (e @ u); v /= np.linalg.norm(v); w = np.cross(u, v); X = Q - p; s = X @ u; t = np.clip(s / l, 0, 1); dp, ra = d0 + (d1 - d0) * t, r0 + (r1 - r0) * t; h = X @ v; f = X @ w; lo, hi = ra - top, dp - ra * .72          # (the middle line of the plate runs from just under the arm's top to near its lower edge)
        hh = h - np.clip(h, lo, np.maximum(hi, lo)); out = np.minimum(out, np.sqrt(hh ** 2 + f ** 2 + (s - np.clip(s, 0, l)) ** 2) - ra)
    return out
def form(r, P, T, g, J, up, cell=.010):
    """the shape it is cut on, his arms held out. P: the outside of what he wears, posed; g: whose each point is (shares: trunk, arms, legs)"""
    top = Hz((1.56, 1.60) if up else (1.60, 1.64)); room = {**EASE, **(MANTLE['ease'] if up == 'alone' else {})}; F = Field((-.92, -.46, HEM - .05), (.92, .50, 1.96 if up else 1.74), cell); Q = F.grid(); x, y, z = Q.T; at = {n: J[1][i] for i, n in enumerate(r.names)}; arm = g[:, 1:3].max(1); S = soften(P, T, 24); near = off_skin(S, T, Q) + 9 * smoothstep(z, *top)          # (over his neck it is the hood's business)
    A = np.radians(np.arange(0, 360, 5.)); zs = F.ax[2]; body_ = (arm < .5) & (P[:, 2] < her(1.70, 1.50)); H = support(P[body_], zs, A, half=.016); H = np.array([np.interp(zs, zs[~np.isnan(h)], h[~np.isnan(h)]) for h in H.T]).T; H = gaussian_filter1d(gaussian_filter1d(H, 1.5, axis=0, mode='nearest'), 1.2, axis=1, mode='wrap')
    fr = np.array([FLARE['side'] * np.sin(a) ** 2 + (FLARE['front'] if np.cos(a) > 0 else FLARE['back']) * np.cos(a) ** 2 for a in A]); H2 = np.maximum.accumulate(H[::-1], 0)[::-1]; k = smoothstep(zs, Hz(1.46), Hz(1.38))[:, None]; H2 = H * (1 - k) + H2 * k          # (from the breast and the shoulder blades it falls straight, and never comes in again)
    H2 = H2 + room['chest'] + np.maximum(FALL - zs, 0)[:, None] * fr[None]; H2 = gaussian_filter1d(H2, 2.5, axis=0, mode='nearest'); i = np.clip(((z - zs[0]) / cell).round().astype(int), 0, len(zs) - 1); bar = np.full(len(Q), -9.)
    for j, a in enumerate(A): bar = np.maximum(bar, x * np.sin(a) - y * np.cos(a) - H2[i, j])
    bar = np.maximum(bar + .02 * (np.maximum(z - Hz(1.44), 0) / .05) ** 2, z - Hz(1.60)); d = blend(np.maximum(near - room['yoke'], HEM - .08 - z), bar, .05)
    F.of = dict(trunk=bar.reshape(F.n).astype('f4'))
    for S_ in ('.L', '.R'):
        a, b, c = at['upperarm' + S_], at['forearm' + S_], at['hand' + S_]; u = unit(b - a); c2 = c + unit(c - b) * .05; sl = MANTLE['arm'] if up == 'alone' else SLEEVE; q = plate(Q, a - u * .03, b, c2, np.array([0, 0, -1.]), None, sl['deep'], sl['round'], sl['top'] + .055); F.of[S_] = q.reshape(F.n).astype('f4'); d = blend(d, q, .045)
    if up: q = hood(Q); d = blend(d, q, .05 + .05 * smoothstep(z, Hz(1.46), Hz(1.56)))
    else: V = d.reshape(F.n); F.of['yoke'] = V.astype('f4'); q, F.ring = cowl.lying(Q, lambda P: F.read(V, P), blend); d = blend(d, q, .008)
    F.of['hood'] = q.reshape(F.n).astype('f4')
    V = d.reshape(F.n); return F, gaussian_filter(V, 1.2 if up else .9)
# the hood when it is up: wool hung over his crown, wider all the way down to his shoulders, that comes forward over his brow. By height: half its width, how far behind the upright y0 its back is, how far ahead of his ears (y = 0) it reaches; where the arch over his head begins,
# how high it is at his crown, how much lower for every metre further ahead, how much narrower at its edge
HOOD = dict(z=Hz([1.30, 1.38, 1.44, 1.50, 1.56, 1.62, 1.68, 1.74, 1.90]), w=her([.130, .180, .202, .194, .170, .154, .145, .137, .128], [.091, .127, .143, .138, .127, .130, .130, .124, .117]), b=her([.130, .188, .208, .206, .193, .180, .172, .166, .155], [.096, .138, .154, .160, .160, .158, .154, .149, .140]), reach=her([.040, .060, .085, .105, .150, .200, .240, .260, .260], [.034, .050, .070, .090, .134, .184, .222, .240, .240]), y0=-.02, arch=Hz(1.72), top=her(1.866, 1.770), dip=.11, narrow=.08)
def hood(Q):
    x, y, z = Q.T; h = HOOD; w, b, far = [np.interp(z, h['z'], h[k]) for k in ('w', 'b', 'reach')]; w = w * (1 - h['narrow'] * smoothstep(-y, .04, .20)); top = h['top'] - h['dip'] * np.maximum(-y - .06, 0); up = np.maximum(z - h['arch'], 0) / (top - h['arch']); back = np.maximum(y - h['y0'], 0) / b; ahead = np.maximum(-y - far + .06, 0) / .06
    q = (np.abs(x / w) ** 2.15 + up ** 2.15 + back ** 2.1 + ahead ** 2) ** (1 / 2.1); return np.maximum((q - 1) * .125, h['z'][0] - z)
# where the edge of a hood that is up runs: how far ahead it reaches, by height; and how wide the opening is there (half), which comes in under his jaw and goes on as the front of the robe
BRIM = high(([1.44, 1.48, 1.53, 1.58, 1.64, 1.72, 1.80, 1.90], [-.005, -.040, -.080, -.108, -.136, -.166, -.184, -.190]), .94)
WIDE = high(([.10, .90, 1.10, 1.35, 1.48, 1.54, 1.60, 1.66, 1.72], her([.200, .150, .135, .112, .098, .104, .122, .160, .300], [.152, .114, .103, .085, .077, .088, .110, .146, .300])))
# a hood worn without the robe: the same, but it ends as a short mantle that lies over his shoulders and closes to a V on his breast. How far out over his shoulders it reaches from the middle, how far down in front and at his back, from what height that is counted, how far his arms are raised for the cutting (hanging, nearly: cut on raised ones its hem stands off his shoulders like wings once they come down), its room, and how the cloth goes over his arms (as SLEEVE); and how wide it stands open
MANTLE = dict(out=her(.365, .272), front=Hz(1.32), back=Hz(1.31), top=Hz(1.50), arms=(8., 1.), ease=dict(yoke=.008, chest=.012), arm=dict(top=-.004, deep=her([.100, .110, .120], [.078, .086, .094]), round=her([.064, .058, .052], [.050, .046, .042]))); CLOSED = high(([1.30, 1.36, 1.42, 1.48, 1.54, 1.60, 1.66, 1.72], her([.008, .016, .044, .076, .102, .122, .160, .300], [.007, .013, .035, .060, .086, .110, .146, .300])))
def opening(P, up, ring=None):
    """above nothing: the opening, where there is no cloth (ring: the uppermost round of a hood that is down, cowl.py)"""
    x, y, z = P.T
    if up: return blend(np.interp(z, *BRIM) - y, np.interp(z, *(CLOSED if up == 'alone' else WIDE)) - np.abs(x), .05)
    f = np.where(y < .0, np.interp(z, *GAP) - np.abs(x), -1.); return -blend(-f - .022 * smoothstep(-y, .005, .055) * smoothstep(z, Hz(1.47), Hz(1.56)), -cowl.inside(P, ring), .03)
def mantle(P):
    """above nothing: past the hem of a hood that is worn without the robe"""
    x, y, z = P.T; m = MANTLE; low = m['back'] + (m['front'] - m['back']) * smoothstep(-y, -.04, .08); return (np.hypot(x / m['out'], np.maximum(m['top'] - z, 0) / (m['top'] - low)) - 1) * .2
def cut(r, P, T, g, J, up):
    F, V = form(r, P, T, g, J, up, .010 if up else .008); A, B = F.surface(V); at = {n: J[1][i] for i, n in enumerate(r.names)}; A, B = clip(A, B, HEM - A[:, 2]); A, B = clip(A, B, opening(A, up, getattr(F, 'ring', None)))
    if up == 'alone': A, B = clip(A, B, mantle(A)); A, B = largest(A, B); return F, V, A, B
    for S_ in ('.L', '.R'): b, c = at['forearm' + S_], at['hand' + S_]; u = unit(c - b); m = A[:, 0] * (1 if S_ == '.L' else -1); A, B = clip(A, B, np.where((m > her(.40, .31)) & (A[:, 2] > .72), (A - b) @ u - SLEEVE['end'] * np.linalg.norm(c - b), -1.))
    A, B = largest(A, B); return F, V, A, B
def woven(P, T, squares, up, mid=her((0, .11, 1.47), (0, .078, 1.392)), more=2.1, r=her(.14, .115)):
    """the cut as squares (tailor.py), and where the hood lies on his back smaller ones: that part is blown up for the weaving and let down again"""
    if up: return weave(P, T, squares)
    mid = np.array(mid); far = lambda a: a + (more - 1) * r * np.tanh(a / r); d = np.linalg.norm(P - mid, axis=1); big = lambda A: np.linalg.norm(np.cross(A[T[:, 1]] - A[T[:, 0]], A[T[:, 2]] - A[T[:, 0]]), axis=1).sum(); B = mid + (P - mid) * (far(d) / np.maximum(d, 1e-9))[:, None]; X, Q = weave(B, T, int(squares * big(B) / big(P)))
    a = np.linspace(0, 2.5, 5001); d = np.linalg.norm(X - mid, axis=1); X = mid + (X - mid) * (np.interp(d, far(a), a) / np.maximum(d, 1e-9))[:, None]
    line = np.concatenate([along3(np.r_[P[L], P[L[:1]]], .002) for L in map(np.asarray, rims(T))]); e = edges(Q); e = np.r_[e, e[:, ::-1]]; M = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(X),) * 2).tocsr(); rim = np.unique(np.concatenate([np.asarray(L) for L in rims4(Q)])); D = np.zeros_like(X); D[rim] = line[cKDTree(line).query(X[rim])[1]] - X[rim]; have = np.zeros(len(X), bool); have[rim] = True
    for k in (.6, .5, .4): n = np.asarray(M @ have).ravel(); new = (n > 0) & ~have; D[new] = np.asarray(M @ (D * have[:, None]))[new] / n[new, None] * k; have |= new          # (its edges where they were cut: the weaver lets them slip a little)
    X = X + D; G = rounder(X, Q)[0][:len(X)]; Y = X.copy()
    for _ in range(4): Y += .7 * (X - G @ Y)          # (its corners are rounded off when it is drawn: the net goes as much further out)
    return Y, Q

# ---- made up: what it lies on, where it is held, and how it falls
import garment, ctypes
from garment import Body, Sim, bends, area, lists
from outfit import tied, rims4
from fit import GROUPS
from sew import rounder
PARTS = ('trunk', 'arm.L', 'arm.R', 'leg.L', 'leg.R', 'head'); assert tuple(GROUPS) == PARTS, GROUPS
FELT = dict(rho=.52, stiff=1.5e-3, thread=5e-5, shear=.012)      # the cloth: weight (kg to a square metre), what a bend costs, how much threads and squares give
def welded(P, T, *also):
    """his skin comes in sheets: the same without its seams"""
    _, first, inv = np.unique(np.round(P, 6), axis=0, return_index=True, return_inverse=True); T = inv.ravel()[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; return P[first], T, *[a[first] for a in also]
def grown(S, T, k, cell=.009, round_=1.6):
    """a body made thicker by so much at each point, as one smooth skin: taken from the distances all round it. Pushed outward point by point it would fold over itself wherever it is hollow (between his breasts, at the armpits, the toes), and a fold's inside faces the wrong way: cloth that touches it is thrown about"""
    O = S + look.normals(S, T) * k[:, None]; F = Field(O.min(0) - .03, O.max(0) + .03, cell); Q = F.grid(); d, i = cKDTree(S).query(Q, 6, distance_upper_bound=.14, workers=4); w = np.where(np.isfinite(d), 1 / (d + .004), 0); thick = (w * k[np.minimum(i, len(k) - 1)]).sum(1) / np.maximum(w.sum(1), 1e-9)
    return largest(*F.surface(gaussian_filter((off_skin(S, T, Q) - thick).reshape(F.n), round_)))
class Dressed(Body):
    """his outside as the robe feels it: everything he wears under it, head and hands and all"""
    def __init__(s, body, over, size=.027, hair=her(.006, .012)):
        s.r, P, T, W = full(body); s.over = np.load(over)['thick']; P, T, W, k = welded(P, T, W, s.over); s.skin = (P, T, W); g = shares(W, s.r.names, group_new); arm = g[:, 1:3].max(1); S = soften(P, T, 8); N = look.normals(S, T); k = np.minimum(k, .07 + (.016 - .07) * smoothstep(arm, .2, .6)); k = np.maximum(k, hair * (g[:, 5] > .6) * smoothstep(P[:, 2], Hz(1.72), Hz(1.78))); k = k + .022 * smoothstep(P[:, 2], .17, .09);          # (heels and toes: evening out rounds them off, and a heel is what the hem meets hardest)
        s.O = S + N * k[:, None]; s.g = g
        A, B = even(*grown(S, T, k), size, 8); s.P, s.T = A, B; j = cKDTree(s.O).query(A, 6); w = 1 / (j[0] + .004); w /= w.sum(1, keepdims=True); s.W = np.einsum('nk,nkj->nj', w, W[j[1]]); s.G = G = np.einsum('nk,nkj->nj', w, g[j[1]]); s.at, s.pT, s.edge, s.reg = [], [], [], []; n = 0
        for k in range(len(PARTS)):
            m = G[:, k] > .12; t_ = B[m[B].all(1)]; use, t2 = np.unique(t_, return_inverse=True); t2 = t2.reshape(-1, 3); e = np.r_[t2[:, [0, 1]], t2[:, [1, 2]], t2[:, [2, 0]]]; have = {(a, b) for a, b in e.tolist()}; rim = np.zeros(len(use), 'i4'); [rim.__setitem__([a, b], 1) for a, b in have if (b, a) not in have]; s.at.append(use); s.pT.append(t2 + n); s.edge.append(rim); s.reg.append(np.full(len(use), k)); n += len(use)
        s.at, s.pT, s.edge, s.reg = map(np.concatenate, (s.at, s.pT, s.edge, s.reg)); s.start, s.list = lists(np.r_[s.pT[:, [0, 1]], s.pT[:, [1, 2]], s.pT[:, [2, 0]]], n); s.n = n
def sides(F, P):
    """how far each point is of a sleeve (his left, his right), and of the hood"""
    d = {k: F.read(v, P) for k, v in F.of.items()}; x, _, z = P.T; hd = smoothstep(d['yoke'] - d['hood'], 0, .012) if 'yoke' in d else smoothstep(z - np.interp(np.abs(x), her([0, .08, .13], [0, .062, .10]), Hz([1.525, 1.545, 1.582])), 0, .05) * (np.abs(x) < her(.2, .16)); l, r_ = [smoothstep(d['trunk'] - d[S_], -.015, .055) * smoothstep(x * m, *her((.12, .21), (.085, .150))) * (1 - hd) for S_, m in (('.L', 1), ('.R', -1))]; return l, r_, hd
def carried(r, P, body, J, l, rr, down=None):
    """whose joints carry each point of the robe (as it was cut, pose J): above the belt his skin's round about it, a sleeve its arm's and never the hand's, and below it his hips. down: the hood that lies on his back, which goes with his chest and shoulders and never with his head"""
    W, g = body.skin[2], body.g; Q = skin_to(body.O, W, *J); names = r.names; V = W.copy()
    for i, n in enumerate(names):          # (the hand's shares go to the forearm)
        b = n.split('~')[0].split('^')[0]; S_ = b[-2:]
        if S_ in ('.L', '.R') and b[:-2] not in ('clavicle', 'upperarm', 'forearm', 'thigh', 'shin', 'foot', 'toes'): V[:, names.index('forearm' + S_)] += V[:, i]; V[:, i] = 0
    out = np.zeros((len(P), W.shape[1]))
    for m, w in (((g[:, 0] + g[:, 5]) > .5, 1 - l - rr), (g[:, 1] > .4, l), (g[:, 2] > .4, rr)): i = np.flatnonzero(m); k = np.flatnonzero(w > 0); out[k] += tied(P[k], (Q[i], None, V[i]), soft=.035) * w[k][:, None]
    if down is not None:
        t = (g[:, 0] > .5) & (g[:, 5] < .3); U = V[t].copy(); chest = names.index('chest')
        for n in ('neck', 'head'): U[:, chest] += U[:, names.index(n)]; U[:, names.index(n)] = 0
        k = np.flatnonzero(down > 0); out[k] = out[k] * (1 - down[k, None]) + tied(P[k], (Q[t], None, U), soft=.06) * down[k, None]
    k = (smoothstep(P[:, 2], Hz(1.16), Hz(1.0)) * (1 - l - rr))[:, None]; hips = np.zeros(W.shape[1]); hips[names.index('hips')] = 1; out = out * (1 - k) + hips * k; return out / out.sum(1, keepdims=True)
def seg_far(P, a, b): d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)
CROWN = np.array(her([0, -.055, 1.865], [0, -.045, 1.768]))          # where a hood rests on his head
REST = np.array([(-.21, .02), (-.185, .02), (-.16, .02), (-.13, .022), (-.105, .03), (-.085, .048), (-.05, .066), (0, .072), (.05, .066), (.085, .048), (.105, .03), (.13, .022), (.16, .02), (.185, .02), (.21, .02)]) * her(1., (.80, .78)) - her(0., (0, .011))          # where it rests on him: over his shoulders and round the back of his neck (x, y)
# the long folds it hangs in: how many round him, how deep at the hem (metres), where they begin and where they are deepest (heights)
FOLDS = dict(count=10, deep=her(.062, .054), top=Hz(1.42), full=.55, dark=.40, light=.30)
SHORT = dict(count=9, deep=her(.026, .021), top=Hz(1.52), full=Hz(1.30), dark=.60, light=.58, arms=1, loose=3. if HER else 1., fall=dict(back=(500., .15), damp=6.) if HER else {})          # (those of a hood worn alone, which run out over his shoulders too. loose: how much further than a robe its cloth may leave where he would carry it. Hers is let go, and drawn back and calmed instead (fall: robe_live.py): an arm swung across her chest goes past that place, and a cape held to it was caught beneath the arm in 109 of 740 pictures of the cuts, now in one)
def folded(F, P, f):
    """how far each point stands out of the plain cut in the folds a heavy robe falls into from the shoulders (at the back from the crown, when its hood is up): never inward. They are drawn, not worked out: the net itself hangs plain (shape() in live.c), which leaves it calm in a fight"""
    l, rr, hd = sides(F, P); x, y, z = P.T; a = np.arctan2(x, -(y - .02)); turn = f['count'] * a + .55 * np.sin(2 * a + .9) + .45 * np.sin(3 * a + 2.1) + 1.1 * (z - 1.) * np.sin(a * 2 + .4)          # (no two alike, and they lean apart)
    edge = np.where(y < .1, np.maximum(np.abs(x) - np.interp(z, *GAP), 0), 9.); top = f['top'] + (0 if 'yoke' in F.of else .28) * smoothstep(y, -.02, .08); A = f['deep'] * smoothstep(z, top, f['full']) * (1 if f.get('arms') else 1 - smoothstep(l + rr, .15, .5)) * (1 - hd * (1 if 'yoke' in F.of else smoothstep(z, Hz(1.60), Hz(1.70)))) * (.25 + .75 * smoothstep(edge, .02, .14)) * (.78 + .22 * np.sin(a * 3 + .5))
    c = .39 + .5 * np.cos(turn) + .11 * np.cos(2 * turn); return A * c, smoothstep(A, .002, .024) * np.where(c > .39, (c - .39) / .61 * f['light'], (c - .39) / .39 * f['dark'])          # (and how much lighter or darker the cloth is there: in flat light a wide soft fold hardly shows by which way it faces)
def piece(r, F, P, Q, body, J, cloth=FELT, brace=(.10, .88, .78), tie=(.06, 1.2, .08), hang=.6, folds=FOLDS):
    """the robe as a net for solver.c. P: as it was cut (pose J)"""
    n = len(P); fold, light = folded(F, P, folds); l, rr, hd = sides(F, P); down = 'yoke' in F.of; W = carried(r, P, body, J, l, rr, hd if down else None); home = skin_to(P, W, *J, back=True); a = area(P, Q); arm = l + rr; z = P[:, 2]
    ln = lambda E: np.linalg.norm(P[E[:, 1]] - P[E[:, 0]], axis=1)
    E1 = np.unique(np.sort(edges(Q), 1), axis=0); E2 = np.r_[Q[:, [0, 2]], Q[:, [1, 3]]]; B = bends(P, Q, None)
    line = along2(REST, .01); m = np.flatnonzero((z > Hz(1.40)) & (z < Hz(1.60)) & (np.abs(P[:, 0]) < her(.23, .185)) & (np.abs(P[:, 1]) < .14) & (hd < .5)); near = [m[np.hypot(*(P[m, :2] - q).T) < .025] for q in line]; ridge = np.array([[*q, P[i, 2].max()] for q, i in zip(line, near) if len(i)]); ridge = np.r_[ridge.reshape(-1, 3), P[hd > .5]] if down else ridge; d = cKDTree(ridge).query(P)[0]; d[np.unique(cKDTree(np.where(hd[:, None] < .4, P, 9)).query(ridge)[1])] = 0          # (the points nearest that line are held)
    leash = np.where(d < .010, 0, .002 + np.minimum(d, .10) * .10 + np.maximum(d - .10, 0) * .55); bone = np.min([seg_far(P, J[1][r.names.index(a_ + S_)], J[1][r.names.index(b_ + S_)]) for S_ in ('.L', '.R') for a_, b_ in (('upperarm', 'forearm'), ('forearm', 'hand'))], axis=0); leash = np.where(arm > .02, np.minimum(leash, .10) * (1 - arm) + (tie[0] + tie[1] * np.maximum(bone - tie[2], 0)) * arm, np.maximum(leash, np.where(z < Hz(1.08), .10 + hang * (Hz(1.08) - z), 0)))          # (it only keeps the cloth from flying off: as far as it can hang or swing round his arm, and be thrown up from his belt. A shorter one drags it through him)
    if down: leash = np.where(hd > 0, leash * (1 - hd) + hd * np.clip(.002 + F.read(F.of['yoke'], P) * .25, .002, .014), leash)          # (a hood that is down stays where it lies, its outer rounds a little loose)
    else: over = np.linalg.norm(P - CROWN, axis=1); leash = np.where(hd > 0, np.minimum(leash, leash * (1 - hd) + hd * np.clip(.008 + (over - .05) * .16, .008, .040)), leash)          # (a hood that is up lies on his crown and stays there: its sides fall as they like)
    leash = leash * (1 + (folds.get('loose', 1.) - 1) * (1 - hd))          # (only the cape: the hood keeps its place on the head)
    th = np.full((n, len(PARTS)), -1.); low = z < Hz(1.14)
    th[:, 0] = np.where(arm < .85, .006, -1); th[:, 5] = np.where(z > Hz(1.45), .006, -1); up_ = (z > Hz(1.25)) & (hd < .5); th[:, 1] = np.where((l > .15) | (up_ & (rr < .5)), .006, -1); th[:, 2] = np.where((rr > .15) | (up_ & (l < .5)), .006, -1); th[:, 3] = th[:, 4] = np.where(low & (arm < .5), .007, -1)
    from lap import struts; half = np.where(arm > .5, 3, 0); E3, L3 = struts(P, z < 9, half, far=brace[0], least=1.); m3 = arm[E3].mean(1); L3 = L3 * (brace[1] + (brace[2] - brace[1]) * m3)          # (heavy wool bends in wide rounds and does not crumple: two spots a hand's breadth apart never come nearer than so much of it)
    own = np.where(l > .5, 1, np.where(rr > .5, 2, np.where((z < Hz(1.36)) & (z > Hz(1.0)), 0, -1)))          # (below the belt a sleeve may pass through it: caught on one, the whole skirt of the robe would hang from his wrist)
    return dict(name='robe', P=P, Q=Q, area=a, rho=cloth['rho'], stiff=cloth['stiff'], E=np.r_[E1, E2, E3], L=np.r_[ln(E1), ln(E2), L3], EA=np.r_[np.full(len(E1), cloth['thread']), np.full(len(E2), cloth['shear']), np.full(len(E3), 1e-4)], B=B, BL=np.c_[ln(B[:, :2]), ln(B[:, 1:])], home=home, leash=leash, W=W, thick=th, own=own, sleeve=arm > .5, arm=arm, hood=hd, folds=fold, light=light, firm=np.ones(n), fall=folds.get('fall', {}))
def along3(C, step): a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.arange(0, a[-1], step); return np.stack([np.interp(t, a, C[:, k]) for k in range(3)], 1)
def along2(C, step): a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.arange(0, a[-1], step); return np.stack([np.interp(t, a, C[:, k]) for k in range(2)], 1)
def made(BODY, OVER, to, *more):
    import pickle; garment.REGIONS = PARTS; up = 'alone' if 'alone' in more else 'up' in more; squares = next((int(q) for q in more if q.isdigit()), 1250 if up == 'alone' else 3900 if up else 3000)
    body = Dressed(BODY, OVER); J = armsout(body.r, *(MANTLE['arms'] if up == 'alone' else ())); F, V, A, B = cut(body.r, skin_to(body.O, body.skin[2], *J), body.skin[1], body.g, J, up); X, Q = woven(A, B, squares, up)
    pickle.dump(dict(F=F, V=V, A=A, B=B, X=X, Q=Q, body=body, J=J), open(to, 'wb')); print(len(X), 'points', len(Q), 'squares')
if __name__ == '__main__': import robe; robe.made(*sys.argv[1:])          # (by its own name, or nobody else can read what it wrote)
