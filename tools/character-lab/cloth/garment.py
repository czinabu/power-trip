"""THE MAKING UP: the cut (tailor.py) as nets of points for solver.c, held where a tailor would hold them, on a body that moves.
Garments(cut, body, dressed): .pose(...) puts him somewhere, .run(...) lets the clothes follow. Metres, z up, facing -y."""
from shell import *
import ctypes as C_, pickle
from tailor import CUFF, SLIT, edges, Hz, Wx, her, HER
WAIST = (Hz(1.080), Hz(1.166))              # the belt holds the cloth between these heights (metres, modelling pose)
OBI = (Hz(1.036), Hz(1.198))                # and the sash keeps it close between these
FEEL = (2., .5, 1.5, 5.)            # the most the cloth feels of what his hips do: pushed along the ground, dropped, thrown up (in g), and turned (a second). The game's cuts go at ten g: worn as they are, every skirt would fly up to the belt
REGIONS = ('trunk', 'arm.L', 'arm.R', 'leg.L', 'leg.R')
class Net:
    """points and what holds them together; several pieces in one"""
    def __init__(s): s.X, s.Q, s.names, s.start, s.rho = [], [], [], [0], []; s.E, s.L, s.A, s.B, s.K, s.BA = [], [], [], [], [], []; s.of = {}
def bends(P, Q, rest):
    """three points in a row along a thread: (before, at, after) and their shares; rest(i, j): how long the thread between two points is"""
    n = len(P); nb = [set() for _ in range(n)]; [(nb[a].add(b), nb[b].add(a)) for a, b in edges(Q).tolist()]; face = [set() for _ in range(n)]; [face[a].add(k) for k, q in enumerate(Q.tolist()) for a in q]; out = []
    for c in range(n):
        L = list(nb[c]); done = set()
        for a in L:
            if a in done: continue
            ua = unit(P[a] - P[c]); best = min((b for b in L if b != a and b not in done), key=lambda b: ua @ unit(P[b] - P[c]), default=None)      # the thread runs on in the direction most nearly straight ahead
            if best is None or ua @ unit(P[best] - P[c]) > -.75: continue
            if face[a] & face[best]: continue
            done |= {a, best}; out.append((a, c, best))
    return np.array(out)
def area(P, Q): f = np.linalg.norm(np.cross(P[Q[:, 2]] - P[Q[:, 0]], P[Q[:, 3]] - P[Q[:, 1]]), axis=1) / 2; a = np.zeros(len(P)); [np.add.at(a, Q[:, k], f / 4) for k in range(4)]; return a
def lists(pairs, n):
    """neighbours as (from, list)"""
    p = np.unique(np.r_[pairs, pairs[:, ::-1]], axis=0); s = np.zeros(n + 1, 'i4'); np.add.at(s, p[:, 0] + 1, 1); return np.cumsum(s).astype('i4'), p[:, 1].astype('i4')
class Body:
    """his outside as the cloth feels it: skin above the belt, trousers below, in points about 2 cm apart, carried by his joints"""
    def __init__(s, body, dressed, size=her(.021, .018)):
        s.r, P, T, W = full(body); s.skin = (P, T, W); g = shares(W, s.r.names, group_new); pk = pickle.load(open(dressed, 'rb')); tr = next(p for p in pk if '__trousers__' in p['name']); s.bracers = {'.' + k: next(p['P'] for p in pk if f'__bracer{k}__' in p['name']) for k in 'LR'}; F, FT = finer(tr['P'], tr['T']); S = soften(P, T, 8); N = look.normals(S, T)
        low = P[:, 2] < Hz(1.06); t = cKDTree(F); d, i = t.query(S, 6); h = np.einsum('nkc,nc->nk', F[i] - S[:, None], N); lat = np.linalg.norm((F[i] - S[:, None]) - h[..., None] * N[:, None], axis=2); h = np.where((lat < .02) & (h > -.01) & (h < .05), h, np.nan); out = np.nan_to_num(np.nanmedian(np.where(np.isnan(h).all(1, keepdims=True), 0, h), axis=1)).clip(0, .03) * low * smoothstep(P[:, 2], Hz(.44), Hz(.50)); _, M = ring(T, len(P)); D_ = sp.diags(1 / np.asarray(M.sum(1)).ravel()) @ M
        for _ in range(12): out = .5 * out + .5 * (D_ @ out)
        keep = (P[:, 2] > Hz(.40)) & (P[:, 2] < Hz(1.62)); use, T2 = np.unique(T[keep[T].all(1)], return_inverse=True); A, B = even((S + N * out[:, None])[use], T2.reshape(-1, 3), size, 8); s.P, s.T = A, B; j = cKDTree(S + N * out[:, None]).query(A, 6); w = 1 / (j[0] + .004); w /= w.sum(1, keepdims=True); s.W = np.einsum('nk,nkj->nj', w, W[j[1]]); G = np.einsum('nk,nkj->nj', w, g[j[1]]); s.G = G
        # patches: his trunk, each arm, each leg, each running a little way onto the next
        s.at, s.pT, s.edge, s.reg = [], [], [], []; n = 0
        for k, name in enumerate(REGIONS):
            m = G[:, k] > .12; t_ = B[m[B].all(1)]; use, t2 = np.unique(t_, return_inverse=True); t2 = t2.reshape(-1, 3); e = np.r_[t2[:, [0, 1]], t2[:, [1, 2]], t2[:, [2, 0]]]; have = {(a, b) for a, b in e.tolist()}; rim = np.zeros(len(use), 'i4'); [rim.__setitem__([a, b], 1) for a, b in have if (b, a) not in have]; s.at.append(use); s.pT.append(t2 + n); s.edge.append(rim); s.reg.append(np.full(len(use), k)); n += len(use)
        s.at, s.pT, s.edge, s.reg = map(np.concatenate, (s.at, s.pT, s.edge, s.reg)); s.start, s.list = lists(np.r_[s.pT[:, [0, 1]], s.pT[:, [1, 2]], s.pT[:, [2, 0]]], n); s.n = n
    def carry(s, P, W, Q, X, H): return skin_to(P, W, Q, X, H)
    def worlds(s, L, root, k):
        """joint turns and places at frame k of a move"""
        one = {n: L[n][k:k + 1] for n in L}; W, X = s.r.worlds(one, root[k:k + 1]); return np.stack([W[n][0] for n in s.r.names]), np.stack([X[n][0] for n in s.r.names]), np.stack([s.r.at(n) for n in s.r.names])
    def solid(s, J):
        P = skin_to(s.P, s.W, *J); N = look.normals(P, s.T); return P[s.at], N[s.at]
class _Cloth(C_.Structure):
    f, i, F, I = C_.c_float, C_.c_int32, C_.POINTER(C_.c_float), C_.POINTER(C_.c_int32)
    _fields_ = [('n', i), ('x', F), ('p', F), ('v', F), ('w', F), ('ne', i), ('e', I), ('el', F), ('ea', F), ('nb', i), ('b', I), ('bk', F), ('ba', F), ('h0', F), ('h1', F), ('leash', F), ('nq', i), ('q0', F), ('q1', F), ('m0', F), ('m1', F), ('qr', F), ('qa', I), ('qn', I), ('qe', I), ('nr', i), ('near', I), ('thick', F), ('nc', i), ('c', I), ('ct', F), ('va', I), ('vn', I), ('ta', I), ('tn', I), ('t', I), ('ns', i), ('s', I), ('self', f * 4), ('m', F), ('air', F), ('room', F), ('g', f * 3), ('wind', f * 3), ('drag', f), ('damp', f), ('mu', f), ('muc', f), ('relax', f), ('vmax', f), ('hip', f * 3), ('by', f * 3), ('turn', f * 9), ('ground', f * 2), ('wide', f), ('fast', f * 8), ('legs', i), ('leg', f * 60), ('kick', f * 6)]
def solver():
    """solver.c, built for this machine the first time it is needed"""
    import subprocess, tempfile; src = os.path.join(H_, 'solver.c'); so = os.path.join(tempfile.gettempdir(), f'cloth-solver-{int(os.path.getmtime(src))}.so')
    if not os.path.exists(so): new = f'{so}.{os.getpid()}'; subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', new, src, '-lm'], check=True); os.replace(new, so)
    d = C_.CDLL(so); d.step.argtypes = [C_.POINTER(_Cloth), C_.c_float, C_.c_int32]; d.step.restype = None; return d
def aligned(n, kind='f4'): b = np.zeros(int(n) * 4 + 16, 'u1'); o = -b.ctypes.data % 16; return b[o:o + int(n) * 4].view(kind)
def held16(a, kind): a = np.ascontiguousarray(a, kind); o = aligned(a.size, kind).reshape(a.shape); o[...] = a; return o          # (a copy that begins on a multiple of 16 bytes)
def roomy(a, n, nq, nr): return 18 * n + 20 * nq + len(a['b']) + 5 * n * nr + len(a['c']) + 2 * len(a['e']) + 16
def fours(E, still, n, seed=1):
    """an order for the threads in which no point is in two of the same four; what is left over is filled up with threads between points that are held (still)"""
    rg = np.random.default_rng(seed); todo = [int(k) for k in rg.permutation(len(E))]; out = []; wait = []; e = E.tolist(); last = np.full(n, -1); open_ = [[]]
    from collections import deque; q = deque(todo); g = 0; now = []; used = set(); skipped = deque()
    while q or skipped:
        src = skipped if skipped and (len(now) == 0 or not q) else q; k = src.popleft(); a, b = e[k]
        if a in used or b in used:
            skipped.append(k)
            if not q and all(e[j][0] in used or e[j][1] in used for j in skipped): out += now + [-1] * (4 - len(now)); now, used = [], set()
            continue
        now.append(k); used |= {a, b}
        if len(now) == 4: out += now; now, used = [], set()
    if now: out += now + [-1] * (4 - len(now))
    return np.array(out)
class Sim:
    """arrays for the solver; pieces: [dict(P, Q, E (pairs), L, EA, B (triples), BL (lengths), stiff, rho, home, leash, W, thick (n x regions, below 0: never))]"""
    def __init__(s, body, pieces, layers=(), mu=.15, muc=.2, drag=1., damp=1.2, relax=.02, vmax=25., seed=1, lap=None):
        s.body, s.pieces, s.lap = body, pieces, lap; s.d = solver(); s.off = np.cumsum([0] + [len(p['P']) for p in pieces]); n = s.off[-1]; f4 = lambda a: held16(a, 'f4'); i4 = lambda a: held16(a, 'i4'); rg = np.random.default_rng(seed); a = s.a = {}
        m = np.concatenate([p['area'] * p['rho'] for p in pieces]); a['w'] = f4(1 / m); a['air'] = f4(np.concatenate([np.full(len(p['P']), .78 / p['rho']) * p.get('air', 1.) for p in pieces])); a['x'] = f4(np.concatenate([p['P'] for p in pieces])); a['p'] = a['x'].copy(); a['v'] = np.zeros_like(a['x'])
        E = np.concatenate([p['E'] + o for p, o in zip(pieces, s.off)]); L = np.concatenate([p['L'] for p in pieces]); EA = np.concatenate([p['EA'] for p in pieces]); still = np.resize(np.flatnonzero(np.concatenate([p['leash'] for p in pieces]) == 0), 8); o = fours(E, still, n, seed); no = o < 0; e_ = E[o]; e_[no] = still.reshape(4, 2)[np.flatnonzero(no) % 4]; L, EA = L[o], EA[o]; L[no], EA[no] = 1., 1.; a['e'], a['el'], a['ea'] = i4(e_), f4(L), f4(EA)          # (what is left over in the last fours: threads between points that are held)
        B, K, BA = [], [], []
        for p, o in zip(pieces, s.off):
            l1, l2 = p['BL'][:, 0], p['BL'][:, 1]; q = 2 / (l1 + l2); B.append(p['B'] + o); K.append(np.c_[q / l1, -q / l1 - q / l2, q / l2]); BA.append(1 / (p['stiff'] * p['area'][p['B'][:, 1]] * p.get('firm', np.ones(len(p['P'])))[p['B'][:, 1]]))      # (firm: how many times stiffer, as under the collar)
           
        B, K, BA = map(np.concatenate, (B, K, BA)); o = rg.permutation(len(B)); a['b'], a['bk'], a['ba'] = i4(B[o]), f4(K[o]), f4(BA[o])
        a['leash'] = f4(np.concatenate([p['leash'] for p in pieces])); a['thick'] = f4(np.concatenate([p['thick'] for p in pieces])); a['near'] = np.full((n, len(REGIONS)), -1, 'i4'); s.H, s.W = np.concatenate([p['home'] for p in pieces]), np.concatenate([p['W'] for p in pieces])
        Q = np.concatenate([p['Q'] + o for p, o in zip(pieces, s.off)]); T = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; a['t'] = i4(T); a['va'], a['vn'] = lists(edges(Q), n); inc = np.c_[T.ravel(), np.repeat(np.arange(len(T)), 3)]; inc = inc[np.argsort(inc[:, 0], kind='stable')]; st = np.zeros(n + 1, 'i4'); np.add.at(st, inc[:, 0] + 1, 1); a['ta'], a['tn'] = i4(np.cumsum(st)), i4(inc[:, 1]); s.Q, s.T = Q, T
        a['qa'], a['qn'], a['qe'] = i4(body.start), i4(body.list), i4(body.edge); a['qr'] = np.zeros(body.n, 'f4'); s.layers = layers; c = []; ct = []
        for up, un, th in layers:          # (piece over, piece under, how far apart): what lies underneath gives way to what lies over it, never the other way round. (Both giving way tore the edges of the strips in a fight)
            for x, y, sg in ((un, up, -2),): k = np.arange(s.off[x], s.off[x + 1]); c.append(np.c_[k, np.full(len(k), s.off[y]), np.full(len(k), sg)]); ct.append(np.full(len(k), th) * pieces[x].get('close', np.ones(len(k))))      # (close: nearer each other under the belt)
        a['c'] = i4(np.concatenate(c)) if c else np.zeros((0, 3), 'i4'); a['ct'] = f4(np.concatenate(ct)) if ct else np.zeros(0, 'f4')
        s.n = n; s.k = dict(mu=mu, muc=muc, drag=drag, damp=damp, relax=relax, vmax=vmax); s.J = None; s.wind = np.zeros(3); s.g = np.array([0, 0, -9.81]); a['m'] = np.zeros((n, 3), 'f4'); s.meet(pieces); s.feel = FEEL; s.was = None; s.went = np.zeros(3)
    def home(s, J, H=None): h = skin_to(s.H if H is None else H, s.W, *J); return h if s.lap is None else s.lap.carry(J, h)
    def meet(s, pieces, near=.045):
        """what of the cloth may touch itself. Kept: each point's place and facing as it was cut, and what part of him it is round"""
        s.P0 = np.concatenate([p['P'] for p in pieces]); s.N0 = np.concatenate([look.normals(p['P'], np.r_[p['Q'][:, [0, 1, 2]], p['Q'][:, [0, 2, 3]]]) for p in pieces]); s.own = np.concatenate([p.get('own', np.full(len(p['P']), -1)) for p in pieces]); s.near = near; s.self = (.004, .013, .003, .030)
    def between(s, a, b):
        """two spots that face each other: how far the cloth between them stands out from him (m). Above 0 it is a ridge, and their insides meet; below 0 a crease, and their outsides do. (Taken for a crease, a ridge is pushed through itself, and shows its inside)"""
        if getattr(s, 'nb', None) is None: va, vn = s.a['va'], s.a['vn']; w = np.diff(va).max(); s.nb = np.stack([np.r_[k, vn[va[k]:va[k + 1]], np.full(w - (va[k + 1] - va[k]), k)] for k in range(s.n)])
        go = (s.P0[a] + s.P0[b]) / 2; c = a.copy(); r = np.arange(len(a))
        for _ in range(8): k = s.nb[c]; c = k[r, ((s.P0[k] - go[:, None]) ** 2).sum(-1).argmin(1)]
        x, near = s.a['x'], s.a['near'][c]; d = np.where(near >= 0, ((x[c][:, None] - s.a['q0'][near.clip(0)]) ** 2).sum(-1), 9.); k = near[r, d.argmin(1)]; return np.where(k < 0, -1., ((x[c] - (x[a] + x[b]) / 2) * s.a['m0'][k.clip(0)]).sum(1))
    def pairs(s):
        """the pairs that may meet in the next picture's time, and which of their sides: the two sides of a tube inside to inside, all else as the cloth goes between them"""
        i = np.flatnonzero(s.own >= 0); x = s.a['x'][i]; q = cKDTree(x).query_pairs(s.near, output_type='ndarray')
        if len(q) == 0: return np.zeros((0, 3), 'i4')
        a, b = i[q[:, 0]], i[q[:, 1]]; k = (s.a['m'][a] * s.a['m'][b]).sum(1) <= .2; a, b = a[k], b[k]; D = s.P0[a] - s.P0[b]; far = np.linalg.norm(D, axis=1); k = far > .05; a, b, D, far = a[k], b[k], D[k], far[k]
        if len(a) == 0: return np.zeros((0, 3), 'i4')
        n = (s.N0[a] * s.N0[b]).sum(1); u = ((D / far[:, None]) * unit(s.N0[b] - s.N0[a])).sum(1); same = s.own[a] == s.own[b]; arm = same & (s.own[a] > 0); inside = arm & (n < -.2) & (u < -.3); h = s.between(a, b); k = inside | (((~same) | (arm & (n > .2))) & (np.abs(h) > .003)); return np.c_[a, b, np.where(inside | (h > 0), -1, 1)][k].astype('i4')
    def find(s):
        """the nearest place on every patch, looked for afresh"""
        a = s.a; body = s.body; q = a['q0']
        for k in range(len(REGIONS)):
            i = np.flatnonzero(body.reg == k); j = cKDTree(q[i]).query(a['x'])[1]; on = a['thick'][:, k] >= 0; a['near'][:, k] = np.where(on, i[j], -1)
        s.over()
    def over(s):
        """the same for the layers"""
        a = s.a
        for y in {up for up, _, _ in s.layers}:
            m = (a['c'][:, 1] >= s.off[y]) & (a['c'][:, 1] < s.off[y + 1])
            if m.any(): a['c'][m, 1] = s.off[y] + cKDTree(a['x'][s.off[y]:s.off[y + 1]]).query(a['x'][a['c'][m, 0]])[1]
    def frame(s, J, H=None, subs=12, dt=1 / 60):
        """one picture's time: his body goes on to J, the cloth follows"""
        a = s.a; f4 = lambda q: np.ascontiguousarray(q, 'f4').copy(); P, N = s.body.solid(J); h = s.home(J, H); first = 'q1' not in a; a['q0'], a['m0'], a['h0'] = (f4(P), f4(N), f4(h)) if first else (a['q1'], a['m1'], a['h1']); a['q1'], a['m1'], a['h1'] = f4(P), f4(N), f4(h)
        s.find(); a['s'] = np.ascontiguousarray(s.pairs()); nr = len(REGIONS); s.room = aligned(roomy(a, s.n, s.body.n, nr)) if getattr(s, 'room', None) is None else s.room; c = _Cloth(); c.room = s.room.ctypes.data_as(C_.POINTER(C_.c_float)); F, I = C_.POINTER(C_.c_float), C_.POINTER(C_.c_int32); c.n, c.ne, c.nb, c.nq, c.nr, c.nc = s.n, len(a['e']), len(a['b']), s.body.n, len(REGIONS), len(a['c']); c.ns = len(a['s']); c.self = (C_.c_float * 4)(*s.self)
        for k, t in _Cloth._fields_:
            if k in a: setattr(c, k, a[k].ctypes.data_as(t))
        # the cloth is worked out as seen from his hips, and feels their pushes: all of them while he moves as a man does, and never more than so much of the game's wildest moves
        h1, W1 = J[1][0], J[0][0]; h0, W0 = s.was or (h1, W1); s.was = (h1.copy(), W1.copy()); by = h1 - h0; go = by / dt; a_ = (go - s.went) / dt; s.went = go; most = lambda x, L: 1 / (1 + (abs(x) / L) ** 3) ** (1 / 3); G = 9.81
        push = a_ * [*[most(np.hypot(a_[0], a_[1]), s.feel[0] * G)] * 2, most(a_[2], s.feel[1 if a_[2] < 0 else 2] * G)]; q = qmul(W1, W0 * [1, -1, -1, -1]); q = q * (1 if q[0] >= 0 else -1); w = q[1:] * 2; w = w * (1 - most(np.linalg.norm(w) / dt, s.feel[3])) / subs; R = np.linalg.svd(np.eye(3) + np.array([[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]])); R = R[0] @ R[2]
        c.hip, c.by, c.turn, c.g = (C_.c_float * 3)(*h0), (C_.c_float * 3)(*by), (C_.c_float * 9)(*R.ravel()), (C_.c_float * 3)(*(s.g - push)); c.wind = (C_.c_float * 3)(*s.wind); [setattr(c, k, v) for k, v in s.k.items()]
        s.d.step(C_.byref(c), dt, subs); return a['x']
    def part(s, i, x=None): x = s.a['x'] if x is None else x; return x[s.off[i]:s.off[i + 1]]
