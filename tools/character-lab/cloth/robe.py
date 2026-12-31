"""THE OUTER ROBE: heavy wool over everything else he wears, cut as a monk's robe is: straight from the shoulders to the ankles and wider all the way down, open in front, wide sleeves that
hang from the arm, and a hood that is one with it. It is cut on him with his arms held out, so that sleeves and body are one cloth with a clean armpit, and hangs as it will once they come down.
python robe.py <body-light.npz> <worn.npz: what lies under it (over.py)> <cut.npz> [up: the hood up]"""
from shell import *
from tailor import support, taut, weave, edges
ARMS, CLAV = 42., 6.                     # how far his arms are raised to the side for the cutting (degrees), and his shoulders with them
HEM, TOP = .115, 1.575                   # the hem over the floor, and how high it stands at his nape (metres, modelling pose)
EASE = dict(yoke=.010, chest=.024, sleeve=.016)       # room between what he wears and the robe
FLARE = dict(side=.105, back=.150, front=.075)        # how much further out it is cut for every metre down from the breast
FALL = 1.33                              # from here down it falls straight
GAP = ([.10, .90, 1.10, 1.35, 1.50, 1.60], [.200, .150, .135, .112, .096, .088])         # the front stands open: half as wide as the opening is, by height
SLEEVE = dict(top=.020, deep=[.150, .175, .290], round=[.092, .088, .080], end=1.03)      # the cloth above the arm; how far below it the sleeve hangs at the shoulder, the elbow and the wrist, half its depth front to back there; where it ends along the forearm (its share)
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
    F = Field((-.92, -.46, HEM - .05), (.92, .50, 1.96 if up else 1.74), cell); Q = F.grid(); x, y, z = Q.T; at = {n: J[1][i] for i, n in enumerate(r.names)}; arm = g[:, 1:3].max(1); S = soften(P, T, 24); near = off_skin(S, T, Q) + 9 * smoothstep(z, 1.56, 1.60)          # (over his neck it is the hood's business)
    A = np.radians(np.arange(0, 360, 5.)); zs = F.ax[2]; body_ = (arm < .5) & (P[:, 2] < 1.70); H = support(P[body_], zs, A, half=.016); H = np.array([np.interp(zs, zs[~np.isnan(h)], h[~np.isnan(h)]) for h in H.T]).T; H = gaussian_filter1d(gaussian_filter1d(H, 1.5, axis=0, mode='nearest'), 1.2, axis=1, mode='wrap')
    fr = np.array([FLARE['side'] * np.sin(a) ** 2 + (FLARE['front'] if np.cos(a) > 0 else FLARE['back']) * np.cos(a) ** 2 for a in A]); H2 = np.maximum.accumulate(H[::-1], 0)[::-1]; k = smoothstep(zs, 1.46, 1.38)[:, None]; H2 = H * (1 - k) + H2 * k          # (from the breast and the shoulder blades it falls straight, and never comes in again)
    H2 = H2 + EASE['chest'] + np.maximum(FALL - zs, 0)[:, None] * fr[None]; H2 = gaussian_filter1d(H2, 2.5, axis=0, mode='nearest'); i = np.clip(((z - zs[0]) / cell).round().astype(int), 0, len(zs) - 1); bar = np.full(len(Q), -9.)
    for j, a in enumerate(A): bar = np.maximum(bar, x * np.sin(a) - y * np.cos(a) - H2[i, j])
    bar = np.maximum(bar + .02 * (np.maximum(z - 1.44, 0) / .05) ** 2, z - 1.60); d = blend(np.maximum(near - EASE['yoke'], HEM - .08 - z), bar, .05)
    F.of = dict(trunk=bar.reshape(F.n).astype('f4'))
    for S_ in ('.L', '.R'):
        a, b, c = at['upperarm' + S_], at['forearm' + S_], at['hand' + S_]; u = unit(b - a); c2 = c + unit(c - b) * .05; q = plate(Q, a - u * .03, b, c2, np.array([0, 0, -1.]), None, SLEEVE['deep'], SLEEVE['round'], SLEEVE['top'] + .055); F.of[S_] = q.reshape(F.n).astype('f4'); d = blend(d, q, .045)
    if up: q = hood(Q); F.of['hood'] = q.reshape(F.n).astype('f4'); d = blend(d, q, .06)
    V = d.reshape(F.n); return F, gaussian_filter(V, 1.2)
# the hood when it is up: rounds one above the other, from his shoulders to over his crown: height, half its width, how far ahead of and behind the upright through his ears (y = 0)
HOOD = np.array([(1.46, .185, .150, .185), (1.52, .174, .132, .182), (1.58, .154, .128, .176), (1.64, .140, .134, .166), (1.70, .131, .150, .156), (1.76, .122, .164, .143), (1.81, .107, .167, .124), (1.845, .084, .158, .096), (1.868, .052, .134, .056), (1.880, .020, .100, .020)])
def hood(Q):
    x, y, z = Q.T; w, f, b = [np.interp(z, HOOD[:, 0], HOOD[:, k]) for k in (1, 2, 3)]; m = (b - f) / 2; h = (b + f) / 2; q = np.sqrt((x / w) ** 2 + ((y - m) / h) ** 2); return np.maximum((q - 1) * np.minimum(w, h), np.maximum(z - HOOD[-1, 0], HOOD[0, 0] - z))
# where the hood's edge runs beside his face: how far ahead it reaches, by height
BRIM = ([1.50, 1.56, 1.62, 1.68, 1.75, 1.82, 1.90], [-.066, -.078, -.086, -.097, -.122, -.150, -.160])
def opening(P, up):
    """above nothing: the opening, where there is no cloth"""
    x, y, z = P.T; f = np.where(y < .0, np.interp(z, *GAP) - np.abs(x), -1.)
    if not up: return np.maximum(f, np.where(z > 1.46, .09 * (1 - np.hypot(x / .094, (y - .012) / .082)), -1.))          # (a ring round his neck)
    face = np.interp(z, *BRIM) - y; k = smoothstep(z, 1.52, 1.60); return f * (1 - k) + face * k
def cut(r, P, T, g, J, up, squares):
    F, V = form(r, P, T, g, J, up); A, B = F.surface(V); at = {n: J[1][i] for i, n in enumerate(r.names)}; A, B = clip(A, B, HEM - A[:, 2]); A, B = clip(A, B, opening(A, up))
    for S_ in ('.L', '.R'): b, c = at['forearm' + S_], at['hand' + S_]; u = unit(c - b); m = A[:, 0] * (1 if S_ == '.L' else -1); A, B = clip(A, B, np.where((m > .40) & (A[:, 2] > .72), (A - b) @ u - SLEEVE['end'] * np.linalg.norm(c - b), -1.))
    A, B = largest(A, B); return F, V, A, B

# ---- made up: what it lies on, where it is held, and how it falls
import garment, ctypes
from garment import Body, Sim, bends, area, lists
from outfit import tied, rims4
from fit import GROUPS
PARTS = ('trunk', 'arm.L', 'arm.R', 'leg.L', 'leg.R', 'head'); assert tuple(GROUPS) == PARTS, GROUPS
FELT = dict(rho=.52, stiff=1.5e-3, thread=5e-5, shear=.012)      # the cloth: weight (kg to a square metre), what a bend costs, how much threads and squares give
def welded(P, T, *also):
    """his skin comes in sheets: the same without its seams"""
    _, first, inv = np.unique(np.round(P, 6), axis=0, return_index=True, return_inverse=True); T = inv.ravel()[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; return P[first], T, *[a[first] for a in also]
class Dressed(Body):
    """his outside as the robe feels it: everything he wears under it, head and hands and all"""
    def __init__(s, body, over, size=.027, hair=.006):
        s.r, P, T, W = full(body); s.over = np.load(over)['thick']; P, T, W, k = welded(P, T, W, s.over); s.skin = (P, T, W); g = shares(W, s.r.names, group_new); arm = g[:, 1:3].max(1); S = soften(P, T, 8); N = look.normals(S, T); k = np.minimum(k, .07 + (.016 - .07) * smoothstep(arm, .2, .6)); k = np.maximum(k, hair * (g[:, 5] > .6) * smoothstep(P[:, 2], 1.72, 1.78)); s.O = S + N * k[:, None]; s.g = g
        keep = P[:, 2] > -1; use, T2 = np.unique(T[keep[T].all(1)], return_inverse=True); A, B = even(s.O[use], T2.reshape(-1, 3), size, 8); s.P, s.T = A, B; j = cKDTree(s.O).query(A, 6); w = 1 / (j[0] + .004); w /= w.sum(1, keepdims=True); s.W = np.einsum('nk,nkj->nj', w, W[j[1]]); s.G = G = np.einsum('nk,nkj->nj', w, g[j[1]]); s.at, s.pT, s.edge, s.reg = [], [], [], []; n = 0
        for k in range(len(PARTS)):
            m = G[:, k] > .12; t_ = B[m[B].all(1)]; use, t2 = np.unique(t_, return_inverse=True); t2 = t2.reshape(-1, 3); e = np.r_[t2[:, [0, 1]], t2[:, [1, 2]], t2[:, [2, 0]]]; have = {(a, b) for a, b in e.tolist()}; rim = np.zeros(len(use), 'i4'); [rim.__setitem__([a, b], 1) for a, b in have if (b, a) not in have]; s.at.append(use); s.pT.append(t2 + n); s.edge.append(rim); s.reg.append(np.full(len(use), k)); n += len(use)
        s.at, s.pT, s.edge, s.reg = map(np.concatenate, (s.at, s.pT, s.edge, s.reg)); s.start, s.list = lists(np.r_[s.pT[:, [0, 1]], s.pT[:, [1, 2]], s.pT[:, [2, 0]]], n); s.n = n
def sides(F, P):
    """how far each point is of a sleeve (his left, his right), and of the hood"""
    d = {k: F.read(v, P) for k, v in F.of.items()}; x, _, z = P.T; hd = smoothstep(z - np.interp(np.abs(x), [0, .08, .13], [1.525, 1.545, 1.582]), 0, .05) * (np.abs(x) < .2) if 'hood' in d else 0 * z; l, r_ = [smoothstep(d['trunk'] - d[S_], -.015, .055) * smoothstep(x * m, .12, .21) * (1 - hd) for S_, m in (('.L', 1), ('.R', -1))]; return l, r_, hd
def carried(r, P, body, J, l, rr):
    """whose joints carry each point of the robe (as it was cut, pose J): above the belt his skin's round about it, a sleeve its arm's and never the hand's, and below it his hips"""
    W, g = body.skin[2], body.g; Q = skin_to(body.O, W, *J); names = r.names; V = W.copy()
    for i, n in enumerate(names):          # (the hand's shares go to the forearm)
        b = n.split('~')[0].split('^')[0]; S_ = b[-2:]
        if S_ in ('.L', '.R') and b[:-2] not in ('clavicle', 'upperarm', 'forearm', 'thigh', 'shin', 'foot', 'toes'): V[:, names.index('forearm' + S_)] += V[:, i]; V[:, i] = 0
    out = np.zeros((len(P), W.shape[1]))
    for m, w in (((g[:, 0] + g[:, 5]) > .5, 1 - l - rr), (g[:, 1] > .4, l), (g[:, 2] > .4, rr)): i = np.flatnonzero(m); k = np.flatnonzero(w > 0); out[k] += tied(P[k], (Q[i], None, V[i]), soft=.035) * w[k][:, None]
    k = (smoothstep(P[:, 2], 1.16, 1.0) * (1 - l - rr))[:, None]; hips = np.zeros(W.shape[1]); hips[names.index('hips')] = 1; out = out * (1 - k) + hips * k; return out / out.sum(1, keepdims=True)
def seg_far(P, a, b): d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)
CROWN = np.array([0, -.055, 1.865])          # where a hood rests on his head
REST = np.array([(-.21, .02), (-.185, .02), (-.16, .02), (-.13, .022), (-.105, .03), (-.085, .048), (-.05, .066), (0, .072), (.05, .066), (.085, .048), (.105, .03), (.13, .022), (.16, .02), (.185, .02), (.21, .02)])          # where it rests on him: over his shoulders and round the back of his neck (x, y)
def piece(r, F, P, Q, body, J, cloth=FELT, brace=(.10, .88, .78), fallen=None, tie=(.06, 1.2, .08), hang=.6):
    """the robe as a net for solver.c. P: as it was cut (pose J); fallen: how it lies with the hood let down (modelling pose, let_down())"""
    n = len(P); l, rr, hd = sides(F, P); W = carried(r, P, body, J, l, rr); home = skin_to(P, W, *J, back=True); a = area(P, Q); arm = l + rr; z = P[:, 2]; ln = lambda E: np.linalg.norm(P[E[:, 1]] - P[E[:, 0]], axis=1); E1 = np.unique(np.sort(edges(Q), 1), axis=0); E2 = np.r_[Q[:, [0, 2]], Q[:, [1, 3]]]; B = bends(P, Q, None)
    line = along2(REST, .01); m = np.flatnonzero((z > 1.40) & (z < 1.60) & (np.abs(P[:, 0]) < .23) & (np.abs(P[:, 1]) < .14) & (hd < .5)); near = [m[np.hypot(*(P[m, :2] - q).T) < .025] for q in line]; ridge = np.array([[*q, P[i, 2].max()] for q, i in zip(line, near) if len(i)]); d = cKDTree(ridge).query(P)[0]; still = np.unique(cKDTree(np.where(hd[:, None] < .4, P, 9)).query(ridge)[1]); d[still] = 0          # (the points nearest that line are held)
    leash = np.where(d < .010, 0, .002 + np.minimum(d, .10) * .10 + np.maximum(d - .10, 0) * .55); bone = np.min([seg_far(P, J[1][r.names.index(a_ + S_)], J[1][r.names.index(b_ + S_)]) for S_ in ('.L', '.R') for a_, b_ in (('upperarm', 'forearm'), ('forearm', 'hand'))], axis=0); leash = np.where(arm > .02, np.minimum(leash, .10) * (1 - arm) + (tie[0] + tie[1] * np.maximum(bone - tie[2], 0)) * arm, np.maximum(leash, np.where(z < 1.08, .10 + hang * (1.08 - z), 0)))          # (it only keeps the cloth from flying off: as far as it can hang or swing round his arm, and be thrown up from his belt. A shorter one drags it through him)
    over = np.linalg.norm(P - CROWN, axis=1); leash = np.where(hd > 0, np.minimum(leash, leash * (1 - hd) + hd * np.clip(.008 + (over - .05) * .16, .008, .040)), leash)          # (a hood that is up lies on his crown and stays there: its sides fall as they like)
    th = np.full((n, len(PARTS)), -1.); low = z < 1.14
    th[:, 0] = np.where(arm < .85, .006, -1); th[:, 5] = np.where(z > 1.45, .006, -1); up_ = (z > 1.25) & (hd < .5); th[:, 1] = np.where((l > .15) | (up_ & (rr < .5)), .006, -1); th[:, 2] = np.where((rr > .15) | (up_ & (l < .5)), .006, -1); th[:, 3] = th[:, 4] = np.where(low & (arm < .5), .007, -1)
    from lap import struts; half = np.where(arm > .5, 3, 0); E3, L3 = struts(P, z < 9, half, far=brace[0], least=1.); m3 = arm[E3].mean(1); L3 = L3 * (brace[1] + (brace[2] - brace[1]) * m3)          # (heavy wool bends in wide rounds and does not crumple: two spots a hand's breadth apart never come nearer than so much of it)
    if fallen is not None:          # (the hood lies on his back: it goes with his shoulders, not with his head, and keeps the folds it fell into)
        m = hd > 0; g = body.g; t = (g[:, 0] > .5) & (g[:, 5] < .3); V = body.skin[2].copy(); names = r.names; up = names.index('head'); V[:, names.index('chest')] += V[:, up]; V[:, up] = 0; W2 = tied(fallen[m], (body.O[t], None, V[t]), soft=.06); W[m] = W[m] * (1 - hd[m, None]) + W2 * hd[m, None]; home[m] = fallen[m]; leash = np.where(m, np.clip(.004 + cKDTree(home[~m]).query(home)[0] * .10, .004, .016), leash); th[m, 5] = -1; th[m, 0] = -1; k = ~((hd[E3] > 0).any(1)); E3, L3 = E3[k], L3[k]
    own = np.where(l > .5, 1, np.where(rr > .5, 2, np.where((z < 1.36) & (z > 1.0), 0, -1)))          # (below the belt a sleeve may pass through it: caught on one, the whole skirt of the robe would hang from his wrist)
    return dict(name='robe', P=P, Q=Q, area=a, rho=cloth['rho'], stiff=cloth['stiff'], E=np.r_[E1, E2, E3], L=np.r_[ln(E1), ln(E2), L3], EA=np.r_[np.full(len(E1), cloth['thread']), np.full(len(E2), cloth['shear']), np.full(len(E3), 1e-4)], B=B, BL=np.c_[ln(B[:, :2]), ln(B[:, 1:])], home=home, leash=leash, W=W, thick=th, own=own, sleeve=arm > .5, arm=arm, hood=hd, firm=np.where((hd > 0) & (fallen is not None), .5, 1.))
def along2(C, step): a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.arange(0, a[-1], step); return np.stack([np.interp(t, a, C[:, k]) for k in range(2)], 1)
