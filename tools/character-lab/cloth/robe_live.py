"""THE ROBE AS HE MOVES: one garment by itself for live.c (the outer robe, a hood alone), which falls over him dressed. What he wears beneath stays a set of clothes of its own (live.py) and is pressed in under it (tuck).
Lone(body, piece, ...).frame(joints), .draw(), .keep(folder, moves, start) as Live"""
from live import *
import garment, robe as RB
from garment import _Cloth
from live import _Live
from robe import PARTS
from sew import rounder, tris
from outfit import rims4
class Lone(Live):
    def __init__(s, body, q, mat, thick=.0045, subs=8, own=(.006, .026, .003, .040), damp=1., beneath=None, tuck=(.0045, .8, .045, .0045), wide=1., feel=(1.5, .35, 1.5, 4.), back=(60., .4), flow=(.0110, .50, 1.15, .15), bent=(.0012, .0045), shade=(.0008, .0050, .26, .0020, .0130, .40), lift=.40):
        """beneath: dict(P: the other clothes' drawn points in the modelling pose, whose: 1, 2 his arms', 3 his trunk's, 0 anyone's, may: which of them could lie beneath this one and still be drawn, low: which have another of those clothes on them)"""
        back, damp = q.get('fall', {}).get('back', back), q.get('fall', {}).get('damp', damp); garment.REGIONS = PARTS; s.subs, s.lib = subs, build('live.c', 'solver.c'); sim = s.sim = Sim(body, [q], (), damp=damp); sim.self = own; c, l = s.c, s.l = dict(sim.a), {}; n = s.n = sim.n; nr = len(PARTS); r = s.r = body.r; names = r.names; rest = np.stack([r.at(k) for k in names]); s.q, s.mat, s.thick = q, mat, thick
        c.update(h0=np.zeros((n, 3)), h1=np.zeros((n, 3)), q0=np.zeros((body.n + 1, 3)), q1=np.zeros((body.n + 1, 3)), m0=np.zeros((body.n, 3)), m1=np.zeros((body.n, 3)), s=np.zeros((6000, 3), 'i4')); P0 = body.P[body.at]; near = np.zeros((n, nr), 'i4')
        for k in range(nr): i = np.flatnonzero(body.reg == k); near[:, k] = i[cKDTree(P0[i]).query(sim.H)[1]]
        s.near0 = np.where(c['thick'] >= 0, near, -1); c['near'] = s.near0.copy(); s.c0 = np.zeros(0, 'i4'); none = np.zeros(1)
        l.update(jw=np.zeros((len(names), 4)), jx=np.zeros((len(names), 3)), jb=rest, sp=body.P, st=body.T, at=body.at, hp=sim.H, own=sim.own, p0=sim.P0, n0=sim.N0, reg=body.reg, top=np.full(n, -1), leg=[names.index(k) for k in ('hips', *(a + S for S in ('.L', '.R') for a in q.get('limbs', ('thigh', 'shin'))))], now=np.zeros(15), **{k: none for k in 'lg lj lw ll lk li lh ls lu lf ld wt wb wd wq uw ub um ox om'.split()}, pl=q['folds'], pd=q['light']); l['sj'], l['sw'] = joints4(body.W); l['hj'], l['hw'] = joints4(sim.W)
        s.draws(q, l); mesh = np.linalg.norm(q['P'][q['Q'][:, 0]] - q['P'][q['Q'][:, 1]], axis=1).mean()
        if beneath is None: l.update(tw=none, tb=none, rm=np.zeros(len(l['mf']) - 1)); nt = 0
        else:
            G = s.M @ q['home']; j = cKDTree(G); tb = np.full(len(beneath['P']), -1); tb[:] = j.query(beneath['P'])[1]; rim = np.zeros(len(G), bool); rim[np.unique(np.concatenate([np.asarray(L) for L in rims4(s.FQ)]))] = True; rim[np.unique(s.FQ[rim[s.FQ].any(1)])] = True; may = np.flatnonzero(beneath['may'] & (np.linalg.norm(beneath['P'] - G[tb], axis=1) < .30) & ~(rim[tb] & (beneath['P'][:, 2] > 1.43)));      # (a collar inside the neck of a robe, or a hood's, isn't beneath it)
            l['tb'] = np.where(beneath['may'], tb, -1); l['tw'] = may * 8 + beneath['whose'][may] + 4 * beneath['low'][may]; nt = len(may)
        edge = np.zeros(s.M.shape[0], 'i4'); edge[np.unique(np.concatenate([np.asarray(L) for L in rims4(s.FQ)]))] = 1; arm = np.asarray(s.M @ q['arm']); right = np.asarray(s.M @ q['home'])[:, 0] < 0; whose = np.where(arm > .9, np.where(right, 2, 1), np.where(arm < .1, 3, 0)); l['rm'] = whose * 2 + edge; s.whose = whose
        s.C, s.L = _Cloth(), _Live(); size = roomy(c, n, body.n, nr); c['room'] = aligned(size); nd = len(l['mf']) - 1; l['space'] = aligned(max(16 * len(names) + 8 * len(body.P) + 32769 + 4 * max(n, body.n), 17 * nd + 4 * n + 4) + 64); s.sizes = dict(room=size, space=len(l['space']))
        g = (.0075 / (mesh / 2)) ** 2; s.nums = dict(C=dict(n=n, ne=len(c['e']), nb=len(c['b']), nq=body.n, nr=nr, nc=0, ns=0, self=sim.self, wind=(0., 0, 0), wide=wide, **sim.k), L=dict(nj=len(names), ns=len(body.P), nst=len(body.T), lr=0, lc=0, way=1., nl=0, beside=sim.near, most=6000, under=0, tops=0, feel=feel, nd=nd, ndq=len(l['dq']), nw=0, nw1=0, nwq=0, nv=len(l['vs']), nd1=nd, nq1=len(l['dq']), nu=0, nu1=0, under_=(0., 0, 0), spike=(.35 * mesh, .75 * mesh),
            r0=max(int(round(2 * g)), 1), r1=max(int(round(9 * g)), 3), fold=shade, lift=lift, nt=nt, tuck_=tuck, apart=1, npl=n, bent=bent, back=back, flow=flow))
        for S_, D_, N_ in ((s.C, c, s.nums['C']), (s.L, l, s.nums['L'])):
            for k, t in S_._fields_:
                if t in (F_, I_): D_[k] = D_[k] if k in ('room', 'space') else held16(D_[k], 'f4' if t is F_ else 'i4'); setattr(S_, k, D_[k].ctypes.data_as(t))
                elif k in N_: v = N_[k]; setattr(S_, k, t(*v) if hasattr(t, '_length_') else t(v))
    def draws(s, q, l):
        """what is drawn: the net rounded, whose both sides are drawn from the same points, and along every edge a rim as wide as the cloth is thick"""
        M, Q = rounder(q['P'], q['Q']); s.M, s.FQ = M, Q; l['mf'], l['mi'], l['mw'] = M.indptr, M.indices, M.data; nd = M.shape[0]; l['dq'] = Q; l['da'], l['dn'] = lists(edges(Q), nd); t = tris(Q); rims = [np.array(L) for L in rims4(Q)]; i, o = [t], nd
        for L in rims: a = o + np.arange(len(L)); L2, a2 = np.roll(L, -1), np.roll(a, -1); i += [np.stack([L2, L, a], 1), np.stack([L2, a, a2], 1)]; o += len(L)
        i, ring = np.concatenate(i), np.concatenate(rims); l['vs'], l['vt'], l['vk'] = np.r_[np.arange(nd), ring], np.r_[np.zeros(nd), np.full(len(ring), s.thick)], np.ones(o); s.mesh = {s.mat: dict(first=0, count=o, idx=i, ink=i, sheet=len(t))}
        F = M @ q['P']; s.rest = F[l['vs']]; nv = o; l['vp'], l['vn'], l['vc'] = [np.zeros((nv, 3)) for _ in range(3)]; l['vq'] = np.zeros((nv, 2), 'i4')
        e = edges(q['Q']); e = np.r_[e, e[:, ::-1]]; A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (s.n, s.n)).tocsr(); A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; W = np.asarray(s.sim.W, float)
        for _ in range(30): W = (W + A @ W) / 2
        l['dj'], l['dw'] = joints4(np.asarray(M @ W))
    def shaped(s):
        """the drawn points now, and which way they face (after draw or shape)"""
        nd = s.nums['L']['nd']; a = s.l['space'].reshape(-1); return a[:nd * 4].reshape(-1, 4)[:, :3].copy(), a[nd * 4:nd * 8].reshape(-1, 4)[:, :3].copy()
