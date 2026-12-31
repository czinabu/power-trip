"""THE CLOTHES AS HE MOVES: everything live.c needs, in one bundle: the net and what holds it together, his outside, his lap, and what is drawn and sewn on.
Live(wardrobe).frame(joints) plays it here; .keep(folder) writes the bundle for a browser (live.mjs times it there, page/ shows it).
python live.py <cut.npz> <body-light.npz> <dressed.npz.pkl> <takes> <out folder> [small steps] [what goes over the tunic: strips, plain, ends, bare]"""
from wear import *
from garment import _Cloth
sys.path.insert(0, os.path.join(H_, '..', 'motion')); from rig_c import four
F_, I_ = C_.POINTER(C_.c_float), C_.POINTER(C_.c_int32)
class _Live(C_.Structure):
    f, i = C_.c_float, C_.c_int32
    _fields_ = [('nj', i), ('jw', F_), ('jx', F_), ('jb', F_), ('ns', i), ('sp', F_), ('sj', I_), ('sw', F_), ('nst', i), ('st', I_), ('at', I_), ('hp', F_), ('hj', I_), ('hw', F_), ('lr', i), ('lc', i), ('lg', F_), ('lj', I_), ('lw', F_), ('ll', F_), ('lk', F_), ('way', f), ('nl', i), ('li', I_), ('lh', I_), ('ls', I_), ('lu', F_), ('lf', F_), ('ld', F_), ('leg', I_), ('own', I_), ('p0', F_), ('n0', F_), ('beside', f), ('most', i), ('reg', I_), ('under', i), ('tops', i), ('top', I_), ('feel', f * 4),
                ('nd', i), ('mf', I_), ('mi', I_), ('mw', F_), ('ndq', i), ('dq', I_), ('da', I_), ('dn', I_), ('r0', i), ('r1', i), ('fold', f * 6), ('nw', i), ('nw1', i), ('wt', I_), ('wb', F_), ('wd', F_), ('nwq', i), ('wq', I_), ('nd1', i), ('nq1', i), ('nu', i), ('nu1', i), ('uw', I_), ('ub', I_), ('um', I_), ('under_', f * 3), ('spike', f * 2), ('nv', i), ('vs', I_), ('vt', F_), ('vk', F_), ('vp', F_), ('vn', F_), ('vc', F_), ('to', f * 4), ('now', F_), ('space', F_), ('skin', i), ('dj', I_), ('dw', F_), ('vq', I_), ('nt', i), ('tw', I_), ('tb', I_), ('rm', I_), ('tuck_', f * 4), ('apart', i), ('npl', i), ('pl', F_), ('pd', F_), ('bent', f * 2), ('lift', f), ('back', f * 2), ('flow', f * 4), ('no', i), ('ox', F_), ('om', F_)]
def build(name, *more):
    """a C file here, built for this machine the first time it is needed (-Bsymbolic: the C library has a `step` of its own)"""
    import subprocess, tempfile; src = [os.path.join(H_, f) for f in (name, *more)]; so = os.path.join(tempfile.gettempdir(), f'cloth-{name[:-2]}-{int(max(map(os.path.getmtime, src)))}.so')
    if not os.path.exists(so): new = f'{so}.{os.getpid()}'; subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-Wl,-Bsymbolic', '-w', '-o', new, src[0], '-lm'], check=True); os.replace(new, so)
    return C_.CDLL(so)
def joints4(W): W = four(np.asarray(W)); j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); return j, w / w.sum(1, keepdims=True)
def unseen(w):
    """the shirt under the strips and the sash: which points are not worked out but laid on his skin and go with that, which of them lie under a strip, and which are not drawn either. A strip slides about by 2 to 3 cm, so near its edges the shirt under it is drawn (all of it for her, whose strips are narrower: there was a slit beside one)"""
    t = w.tunic; P = t['P']; z = P[:, 2]; m = (z > OBI[0] + .012) & (z < OBI[1] - .012) & ~t['sleeve']; sash_ = m.copy(); gone = m.copy()
    for p in (p for p in w.strips if p.get('hangs', True) and not p.get('low')): R, C = p['shape']; d, i = cKDTree(p['P']).query(P); c = i % C; on = (d < .03) & (z > OBI[0]); m |= on & (c > 0) & (c < C - 1); gone |= on & (c > 1) & (c < C - 2) & (not HER)
    m &= cKDTree(np.concatenate([c['P'] for c in w.sewn[:2]])).query(P)[0] > .03          # (the collar is sewn to it)
    return m, m & ~sash_, m & gone
class Live:
    def __init__(s, w, subs=8):
        s.w, s.subs, s.lib = w, subs, build('live.c', 'solver.c'); b = w.body; t = w.tunic
        if 'unseen' not in t: m, flat, gone = unseen(w); S_, T_, _ = b.skin; d, i = cKDTree(S_).query(t['home'], 6); N_ = look.normals(S_, T_); t['home'] = np.where(flat[:, None], S_[i].mean(1) + unit(N_[i].mean(1)) * .003, t['home']); t['leash'] = np.where(m, 0, t['leash']); t['unseen'] = gone
        sim = s.sim = Sim(b, w.pieces, w.layers, damp=CALM, lap=w.lap); sim.self = (.004, max(.013, .8 * w.mesh), .003, .030); c, l = s.c, s.l = dict(sim.a), {}; n = s.n = sim.n; o = sim.off; nr = len(REGIONS); r = w.r; rest = np.stack([r.at(k) for k in r.names]); names = r.names
        c.update(h0=np.zeros((n, 3)), h1=np.zeros((n, 3)), q0=np.zeros((b.n + 1, 3)), q1=np.zeros((b.n + 1, 3)), m0=np.zeros((b.n, 3)), m1=np.zeros((b.n, 3)), s=np.zeros((9000, 3), 'i4')); P0 = b.P[b.at]; near = np.zeros((n, nr), 'i4')
        for k in range(nr): i = np.flatnonzero(b.reg == k); near[:, k] = i[cKDTree(P0[i]).query(sim.H)[1]]
        s.near0 = np.where(c['thick'] >= 0, near, -1); c['near'] = s.near0.copy(); H = sim.H; top = np.full(n, -1); assert all(un == 0 for _, un, _ in w.layers); s.c0 = c['c'][:, 1].copy(); under = o[1]
        for k, (y, _, _) in enumerate(w.layers): top[o[y]:o[y + 1]] = k; s.c0[k * under:(k + 1) * under] = o[y] + cKDTree(H[o[y]:o[y + 1]]).query(H[:under])[1]
        c['c'][:, 1] = s.c0; l['reg'], l['top'] = b.reg, top
        l.update(jw=np.zeros((len(names), 4)), jx=np.zeros((len(names), 3)), jb=rest, sp=b.P, st=b.T, at=b.at, hp=H, own=sim.own, p0=sim.P0, n0=sim.N0, leg=w.lap.j, now=np.zeros(12)); l['sj'], l['sw'] = joints4(b.W); l['hj'], l['hw'] = joints4(sim.W)
        q = w.lap; G = q.G.reshape(-1, 3); l['lj'], l['lw'] = joints4(q.W); l['lg'] = G; l['ll'] = q.L; k = np.exp(-np.arange(13) ** 2 / 18.); l['lk'] = k / (k[0] + 2 * k[1:].sum()); l['li'], l['lh'], l['lf'], l['ld'] = q.i, q.h, q.f[:, 0], q.d[:, 0]; ls, lu = np.zeros((len(q.i), 2), 'i4'), np.zeros((len(q.i), 2, 2)); R, K = q.G.shape[1:3]; p = sim.P0[q.i]; side = np.where(q.h == 0, 1, -1)
        for e in (0, 1): at = p + np.outer(side * q.lean * e, [1, 0, 0]); v = ((q.top - at[:, 2]) / q.step).clip(0, R - 1.001); u = ((np.degrees(np.arctan2(at[:, 0] * side, -at[:, 1])) - q.a[0]) / (q.a[1] - q.a[0])).clip(0, K - 1.001); ls[:, e] = (q.h * R + v.astype(int)) * K + u.astype(int); lu[:, e] = np.stack([u % 1, v % 1], 1)
        l['ls'], l['lu'] = ls, lu; s.draws(w, l); l.update(tw=np.zeros(1), tb=np.zeros(1), rm=np.zeros(1), ox=np.zeros(1), om=np.zeros(1), pl=np.zeros(1), pd=np.zeros(1))
        s.C, s.L = _Cloth(), _Live(); size = roomy(c, n, b.n, nr); c['room'] = aligned(size); nd, nw = len(l['mf']) - 1, len(l['wt']); l['space'] = aligned(max(16 * len(names) + 8 * len(b.P) + 24 * R * K + 32769 + 4 * max(n, b.n), 17 * (nd + nw) + 4 * n + 4) + 64); s.sizes = dict(room=size, space=len(l['space']))
        s.nums = dict(C=dict(n=n, ne=len(c['e']), nb=len(c['b']), nq=b.n, nr=nr, nc=len(c['c']), ns=0, self=sim.self, wind=(0., 0, 0), **sim.k), L=dict(nj=len(names), ns=len(b.P), nst=len(b.T), lr=R, lc=K, way=float(q.way.ravel()[0]), nl=len(q.i), beside=sim.near, most=9000, under=int(under), tops=len(w.layers), feel=sim.feel, nd=nd, ndq=len(l['dq']), nw=nw, nw1=s.nw1, nwq=len(l['wq']), nv=len(l['vs']), **s.cover, **s.fold))
        for S_, D_, N_ in ((s.C, c, s.nums['C']), (s.L, l, s.nums['L'])):
            for k, t in S_._fields_:
                if t in (F_, I_): D_[k] = D_[k] if k in ('room', 'space') else held16(D_[k], 'f4' if t is F_ else 'i4'); setattr(S_, k, D_[k].ctypes.data_as(t))
                elif k in N_: v = N_[k]; setattr(S_, k, t(*v) if hasattr(t, '_length_') else t(v))
    def draws(s, w, l):
        """what is drawn, all of it in one list of points: the net rounded, then the collar, then the stitches"""
        full = [rounder(p['P'], p['Q']) for p in w.pieces]
        M = sp.block_diag([m for m, _ in full]).tocsr(); l['mf'], l['mi'], l['mw'] = M.indptr, M.indices, M.data; at, Q, k = {}, [], 0
        for p, (m, q) in zip(w.pieces, full): at[p['name']] = k; Q.append(q + k); k += m.shape[0]
        nd = k; Q = np.concatenate(Q); l['dq'] = Q; l['da'], l['dn'] = lists(edges(Q), nd); F = M @ np.concatenate([p['P'] for p in w.pieces]); mesh = np.linalg.norm(F[Q[:, 0]] - F[Q[:, 1]], axis=1).mean(); g = (.0075 / mesh) ** 2; s.fold = dict(r0=max(int(round(2 * g)), 1), r1=max(int(round(9 * g)), 2), fold=(.0005, .0035, .20, .0015, .0100, .20)); collars = [q for q in w.sewn if not q.get('stitch') and q['to'] == 'tunic']; seams = [q for q in w.sewn if q.get('stitch') or q['to'] != 'tunic']
        for q in collars + seams: at[q['name']] = k; k += len(q['P'])
        s.nw1 = sum(len(q['P']) for q in collars); T = []; names = {p['name']: i for i, p in enumerate(w.pieces)}; T1, B1, D1 = [], [], []; N = look.normals(F, tris(Q))
        for q in collars + seams:          # (each sewn point: the triangle under it, found on what is really drawn now)
            if q['to'] in names: i = names[q['to']]; m, qq = full[i]; a = at[q['to']]; f_ = F[a:a + m.shape[0]]; on = Sewn(q['P'], f_, tris(qq), K=24, hard=q.get('hard', False))
            else: c = next(c for c in collars if c['name'] == q['to']); a = at[c['name']]; on = Sewn(q['P'], c['P'], c['T'], K=12)
            T1.append(on.T + a); B1.append(on.b); D1.append(on.d)
        l['wt'], l['wb'], l['wd'] = map(np.concatenate, (T1, B1, D1)); l['wq'] = np.concatenate([c['Q'] + at[c['name']] for c in collars])
        # what lies beneath the strips: the shirt there above the sash, and the collar
        m1 = full[0][0].shape[0]; S_ = np.arange(m1, nd if any(not p.get('low') for p in w.strips) else m1); um = np.zeros(nd, 'i4'); um[np.unique(np.concatenate(rims4(Q[len(full[0][1]):]) or [[]])).astype(int)] = 1; t = w.tunic; k_ = np.zeros(len(t['P'])); k_[under_strips(w)] = 1; part = np.abs(np.asarray(full[0][0] @ k_)); u1 = np.flatnonzero(part > .5); u2 = nd + np.arange(s.nw1); rest = np.concatenate([F, *[q['P'] for q in collars]]); uw = np.r_[u1, u2] if len(S_) else np.zeros(0, int); u1 = u1 if len(S_) else uw; l['uw'], l['ub'], l['um'] = (uw, S_[cKDTree(F[S_]).query(rest[uw])[1]], um) if len(S_) else (np.zeros(1), np.zeros(1), um)
        s.cover = dict(nd1=m1, nq1=len(full[0][1]), nu=len(uw), nu1=len(u1), under_=(.0015, .8, .035), spike=(.35 * w.mesh, .75 * w.mesh))
        # for the graphics card: one mesh to a cloth: outsides, insides, closed edges, what is sewn on; the ink goes round all but the stitches
        vs, vt, vk, s.mesh = [], [], [], {}; n = 0; rest = np.concatenate([F, *[q['P'] for q in collars + seams]])
        of = lambda p: 'tunic' if p['name'] == 'tunic' else p.get('mat', 'tabard')
        for mat in dict.fromkeys([of(p) for p in w.pieces] + [q['mat'] for q in collars + seams]):
            idx, ink, first = [], [], n; mine = [(p, q) for p, q in zip(w.pieces, full) if of(p) == mat]
            for p, (m, q) in mine:
                c, a, thick = m.shape[0], at[p['name']], .0022 if mat == 'tunic' else p.get('solid', .0030); t = tris(q if 'unseen' not in p else q[~p['unseen'][p['Q']].all(1).repeat(4)]); vs += [np.arange(c) + a] * 2; vt += [np.zeros(c), np.full(c, thick)]; vk += [np.ones(c), np.full(c, .6)]; i = [t + n, t[:, [0, 2, 1]] + n + c]
                for L in rims4(q): L = np.array(L); L2 = np.roll(L, -1); i += [np.stack([L2, L, L + c], 1) + n, np.stack([L2, L + c, L2 + c], 1) + n]
                idx += i; ink += i; n += 2 * c
            for q in collars + seams:
                if q['mat'] != mat: continue
                c = len(q['P']); vs.append(np.arange(c) + at[q['name']]); vt.append(np.zeros(c)); vk.append(np.full(c, .42 if q.get('stitch') else 1.)); i = [q['T'] + n]; idx += i; ink += [] if q.get('stitch') else i; n += c
            s.mesh[mat] = dict(first=first, count=n - first, idx=np.concatenate(idx) - first, ink=np.concatenate(ink) - first)
        l['dj'], l['dw'] = joints4(s.shares(M, l))
        l['vs'], l['vt'], l['vk'] = map(np.concatenate, (vs, vt, vk)); s.rest = rest[l['vs']]; nv = len(l['vs']); l['vp'], l['vn'], l['vc'] = [np.zeros((nv, 3)) for _ in range(3)]; l['vq'] = np.zeros((nv, 2), 'i4')
    def shares(s, M, l, rounds=40):
        """for a game (live.c, skin): how much each of his joints has of every drawn point, so that the cloth of one frame can go along with his next pose: as he would carry it, evened out over the cloth, or two spots side by side would part"""
        n = s.n; e = np.concatenate([edges(p['Q']) + o for p, o in zip(s.w.pieces, s.sim.off)]); e = np.r_[e, e[:, ::-1]]; A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; W = np.asarray(s.sim.W, float)
        for _ in range(rounds): W = (W + A @ W) / 2
        W = np.asarray(M @ W); f, b = l['wt'], l['wb']
        for i in (slice(0, s.nw1), slice(s.nw1, len(f))): W = np.r_[W, (W[f[i]] * b[i][..., None]).sum(1)]
        return W
    def begin(s, x=None, v=None, J=None):
        """start again, from cloth that lies as in (x, v), or as it was cut"""
        s.l['now'][:] = 0; s.c['x'][:] = s.sim.P0 if x is None else x; s.c['p'][:] = s.c['x']; s.c['v'][:] = 0 if v is None else v; s.c['near'][:] = s.near0; s.c['c'][:, 1] = s.c0
    def frame(s, J, dt=1 / 60, subs=None): s.l['jw'][:] = J[0]; s.l['jx'][:] = J[1]; s.lib.frame(C_.byref(s.C), C_.byref(s.L), C_.c_float(dt), C_.c_int32(subs or s.subs)); return s.c['x']
    def draw(s): s.lib.draw(C_.byref(s.C), C_.byref(s.L)); return s.l['vp'], s.l['vn'], s.l['vc']
    def keep(s, out, moves, start):
        """the bundle for a browser: live.json says what is where in live.bin. moves: name -> [(joint turns, joint places) at every frame]; start: the cloth as it hangs at the first frame of the first of them"""
        os.makedirs(out, exist_ok=True); blob, at, blank = bytearray(), {}, {}; empty = 'Cp Cv Ch0 Ch1 Cq0 Cq1 Cm0 Cm1 Cs Cm Croom Lspace Lvp Lvn Lvc Lvq Lnow Ljw Ljx'.split()
        def put(a, kind): a = np.ascontiguousarray(a, kind); o = len(blob); blob.extend(a.tobytes()); blob.extend(bytes(-len(blob) % 16)); return [o, int(a.size)]
        kind = lambda t: 'p' if t in (F_, I_) else 'i' if t is C_.c_int32 else 'f' if t is C_.c_float else f'f{t._length_}'; fields = {}
        for g, S_, D_ in (('C', _Cloth, s.c), ('L', _Live, s.l)):
            fields[g] = [(n, kind(t)) for n, t in S_._fields_]
            for n, t in S_._fields_:
                if t not in (F_, I_): continue
                a = {'x': start, 'near': s.near0}.get(n, D_[n]) if g == 'C' else D_[n]
                if g + n in empty: blank[g + n] = int(D_[n].size)
                else: at[g + n] = put(a, 'f4' if t is F_ else 'i4')
        num = lambda v: [float(q) for q in v] if np.ndim(v) else v.item() if hasattr(v, 'item') else v; mv = {n: dict(frames=len(J), turns=put(np.stack([w for w, _ in J]), 'f4'), places=put(np.stack([x for _, x in J]), 'f4'), step=[float(q) for q in g]) for n, (J, g) in moves.items()}
        mesh = {k: dict(first=int(m['first']), count=int(m['count']), idx=put(m['idx'], 'i4'), ink=put(m['ink'], 'i4')) for k, m in s.mesh.items()}
        json.dump(dict(fields=fields, nums={g: {k: num(v) for k, v in N_.items()} for g, N_ in s.nums.items()}, at=at, blank=blank, mesh=mesh, rest=put(s.rest, 'f4'), moves=mv, joints=list(getattr(s, 'r', None).names if hasattr(s, 'r') else s.w.r.names), steps=s.subs), open(f'{out}/live.json', 'w')); open(f'{out}/live.bin', 'wb').write(blob); print(out, len(blob) // 1024, 'KB')
def played(w, takes, key, loops=1):
    """a move's joints at every frame, in the lab's axes, moving over the ground as he does; and how far one round takes him"""
    f, name, armed, how, _ = MOVES[key]; t, L, root, r2 = pack.move(w.r, f'{takes}/{f}.json', name, armed, how); L = {n: L[n] for n in w.r.names if n in L}; K = pack.onto(w.r, t)[2]; g = (t.g - t.g[0]) * K * [1, 1, 0]; step = g[-1] - g[-2] if t.n > 1 else 0 * g[0]; out = []
    W, X = w.r.worlds(L, root[:t.n]); W, X = (np.stack([q[n] for n in w.r.names], 1) for q in (W, X)); return [(W[i], X[i] + g[i]) for i in range(t.n)], g[-1] + step
if __name__ == '__main__':
    cut, body, dressed, takes, out = sys.argv[1:6]; subs = int(sys.argv[6]) if len(sys.argv) > 6 else 8; w = made(cut, body, dressed, sys.argv[7] if len(sys.argv) > 7 else 'strips'); X, Js, t = w.fall(takes, 'idle', subs=subs, settle=(30, 70, 50), plan=[0]); L = Live(w, subs); moves = {k: played(w, takes, k) for k in ('idle', 'run', 'cuts')}; L.keep(out, moves, X[-1])
    print('points', L.n, 'threads', len(L.c['e']), 'his outside', len(w.body.P), 'drawn', L.nums['L']['nd'], 'sewn', L.nums['L']['nw'], 'to the card', L.nums['L']['nv'], {k: len(m['idx']) for k, m in L.mesh.items()}, {k: (len(m[0]), np.round(m[1], 2).tolist()) for k, m in moves.items()})
