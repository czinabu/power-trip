"""ONE THING WORN OVER ANOTHER: a robe or a hood (robe_live.py Lone) over the clothes he has on already (a folder of live.py keep). Which of those may still be seen, what keeps them in under it,
and both run side by side as the game runs them: the robe goes first in every frame, and the sleeves beneath it stay within its own (live.c no, ox, om). All else beneath hangs by itself and is pressed in under the robe as the two are drawn (tuck).
    K = Kit(folder); R = over(K, body, piece); two = Two(K, R); two.begin(); two.frame(turns, places); two.shape()"""
from robe_live import *
from robe import *
from garment import _Cloth; from live import _Live
import json, ctypes as C_
from scipy.sparse.csgraph import connected_components
class Kit:
    """a packed set of clothes, run here as the game would run it"""
    def __init__(s, folder):
        L = s.J = json.load(open(f'{folder}/live.json')); B = open(f'{folder}/live.bin', 'rb').read(); s.lib = build('live.c', 'solver.c'); s.C, s.L, s.a = _Cloth(), _Live(), {}
        for f in ('frame', 'draw', 'shape', 'tuck', 'give', 'off', 'begin'): getattr(s.lib, f).restype = None
        for g, S_, st in (('C', _Cloth, s.C), ('L', _Live, s.L)):
            for n, t in S_._fields_:
                k = g + n
                if t in (F_, I_): kind = 'f4' if t is F_ else 'i4'; a = held16(np.frombuffer(B, '<' + kind, L['at'][k][1], L['at'][k][0]), kind) if k in L['at'] else aligned(L['blank'].get(k, 4), kind); a.flags.writeable = True; s.a[k] = a; setattr(st, n, a.ctypes.data_as(t))
                elif n in L['nums'][g]: v = L['nums'][g][n]; setattr(st, n, t(*v) if hasattr(t, '_length_') else t(v))
        s.kept = {k: s.a[k].copy() for k in ('Cx', 'Cnear', 'Cc')}; s.joints = L['joints']; part = s.part = lambda q, t='f4': np.frombuffer(B, '<' + t, q[1], q[0]); s.moves = {n: (part(m['turns']).reshape(m['frames'], -1, 4), part(m['places']).reshape(m['frames'], -1, 3), np.array(m['step'])) for n, m in L['moves'].items()}
        s.T = {n: part(m['idx'], 'i4').reshape(-1, 3) for n, m in L['mesh'].items()}; s.first = {n: (m['first'], m['count']) for n, m in L['mesh'].items()}; s.steps = L['steps']; s.refs = C_.byref(s.C), C_.byref(s.L)
    def begin(s): [s.a[k].__setitem__(slice(None), v) for k, v in s.kept.items()]; s.a['Lnow'][:] = 0; s.a['Cv'][:] = 0; s.a['Cp'][:] = s.a['Cx']
    def frame(s, W, X, dt=1 / 60, subs=None): s.a['Ljw'][:] = W.ravel(); s.a['Ljx'][:] = X.ravel(); s.lib.frame(*s.refs, C_.c_float(dt), C_.c_int32(subs or s.steps)); return s.a['Cx'].reshape(-1, 3)
    def spots(s): """its drawn points in the modelling pose"""; L = s.J['nums']['L']; P = np.zeros((L['nd'] + L['nw'], 3)); P[s.a['Lvs']] = s.part(s.J['rest']).reshape(-1, 3); return P
WINGS = 51.                       # so far round from his front (degrees) the skirt is drawn beneath a robe
BEND = her(.115, .100)                       # so near his elbow nothing of a sleeve under the robe is drawn (m)
def whose(K):
    """whose each drawn point is: 1, 2 his arms', 3 his trunk's, 0 neither clearly"""
    j, w = K.a['Ldj'].reshape(-1, 4), K.a['Ldw'].reshape(-1, 4); arm = np.stack([(w * np.array([n.split('~')[0].split('^')[0] in ('upperarm' + S_, 'forearm' + S_, 'hand' + S_) for n in K.joints])[j]).sum(1) for S_ in ('.L', '.R')], 1); return np.where(arm[:, 0] > .8, 1, np.where(arm[:, 1] > .8, 2, np.where(arm.max(1) < .2, 3, 0)))
def seen(K, G, edge, robes):
    """which of the drawn points may still be seen under a robe whose own are G (modelling pose; edge: those on an edge; robes: whose they are): sleeves from the wrist to short of the elbow (a bent sleeve of the robe folds deep there, and what lies in the fold, or just above it, would come through), the chest where the robe is open, but not beneath his arms, the front of the skirt to where the robe hangs beside his thighs, of the back nothing. (He moves on before what he wears is drawn, his thigh by a hand's breadth in a cut, and a robe hangs on his hips: what lies far beneath it would come through.)"""
    P, his = K.spots(), whose(K); x, y, z = P.T; vs = K.a['Lvs']; n = len(P); t = np.concatenate([vs[T + K.first[k][0]] for k, T in K.T.items()]); dc = np.min([cKDTree(G[edge & (robes == k)]).query(P)[0] for k in (1, 2)], axis=0)
    low = t[(z[t] < .90).all(1)]; e = np.r_[low[:, :2], low[:, 1:]]; lab = connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]; use = np.unique(low); mid = {c: y[use[lab[use] == c]].mean() for c in np.unique(lab[use])}; front = np.array([mid[c] < 0 for c in lab[use]])[cKDTree(P[use]).query(P)[1]]
    open_ = (np.abs(x) < np.interp(z, GAP[0], GAP[1]) + her(.06, .045)) & (y < np.interp(z, Hz([1.08, 1.16, 1.34, 1.40]), her([.02, -.11, -.11, .02], [.005, -.10, -.09, .005]))); before = np.arctan2(np.abs(x) / her(.26, .21), -y / her(.19, .165)) < np.radians(WINGS); neck = (z > Hz(1.43)) & (np.hypot(x, y - her(.02, .006)) < her(.172, .134)); sleeve = np.isin(his, (1, 2)) | ((his == 0) & (np.abs(x) > her(.25, .18))); at = lambda n: K.a['Ljb'].reshape(-1, 3)[K.joints.index(n)]; bend = np.min([np.linalg.norm(P - at('forearm' + S_), axis=1) for S_ in ('.L', '.R')], axis=0); fore = np.any([(P - at('forearm' + S_)) @ unit(at('hand' + S_) - at('forearm' + S_)) > (P - at('forearm' + S_)) @ unit(at('upperarm' + S_) - at('forearm' + S_)) for S_ in ('.L', '.R')], axis=0) & (his > 0); low = np.zeros(n, 'i4'); a, b = K.first['tunic']; low[vs[a:a + b]] = 1; [low.__setitem__(vs[a:a + b], 0) for k, (a, b) in K.first.items() if k != 'tunic']; arms = (dc < .40) & (bend > BEND) & fore; return dict(P=P, whose=his, low=low, may=np.where(sleeve, arms, np.where(z > Hz(1.035), (open_ & (before | (z > Hz(1.10)))) | neck, front & before)))
def robes(q):
    """a robe's own drawn points in the modelling pose, which of them lie on an edge, and whose they are"""
    G, Q = rounder(q['P'], q['Q']); g = G @ q['home']; edge = np.zeros(len(g), bool); edge[np.unique(np.concatenate([np.asarray(L) for L in rims4(Q)]))] = True; arm = G @ q['arm']; return g, edge, np.where(arm > .9, np.where(g[:, 0] < 0, 2, 1), np.where(arm < .1, 3, 0))
def kept_in(K, R, q, may, thick=.004):
    """the robe's inside becomes three more patches (its body, its two sleeves), and the sleeves of what lies beneath stay within theirs. (Not the skirt: it hangs on his thighs and the robe on his hips, and in a fast cut the robe crushed it. What is drawn of it is pressed in, tuck.) K is changed in place; returns the arrays, the room and the numbers that are new"""
    a, J = K.a, K.J['nums']; n, nq, nr = J['C']['n'], J['C']['nq'], J['C']['nr']; m = R.n; G, arm = q['home'], q['arm']; part = np.where(arm > .5, np.where(G[:, 0] > 0, 1, 2), 0); e = np.unique(np.concatenate([np.asarray(L) for L in rims4(q['Q'])])); qe = np.zeros(m, 'i4'); qe[e] = 1; va, vn = R.c['va'].ravel(), R.c['vn'].ravel()
    M = sp.csr_matrix((a['Lmw'][:a['Lmf'][-1]], a['Lmi'][:a['Lmf'][-1]], a['Lmf']), (len(a['Lmf']) - 1, n)); used = np.asarray(M[may[:M.shape[0]]].sum(0)).ravel() > 0; H = a['Lhp'].reshape(-1, 3); own = a['Lown']; side = np.where(own == 1, 1, np.where(own == 2, 2, 0)); on = used & (a['Cleash'] != 0) & (side > 0); near = np.full((n, 3), -1, 'i4'); th = np.full((n, 3), -1., 'f4')
    for k in (1, 2): i = np.flatnonzero(part == k); w = np.flatnonzero(on & (side == k)); near[w, k] = nq + i[cKDTree(G[i]).query(H[w])[1]]; th[w, k] = thick
    N = nq + m; qa = a['Cqa']; new = dict(Cqr=np.r_[a['Cqr'][:nq], np.zeros(m)], Cqa=np.r_[qa[:nq + 1], qa[nq] + va[1:m + 1]], Cqn=np.r_[a['Cqn'][:qa[nq]], vn[:va[m]] + nq], Cqe=np.r_[a['Cqe'][:nq], qe], Cnear=np.c_[K.kept['Cnear'].reshape(n, nr), near], Cthick=np.c_[a['Cthick'].reshape(n, nr), th], Lreg=np.r_[a['Lreg'][:nq], nr + part])
    ne, nb, nc = J['C']['ne'], J['C']['nb'], J['C']['nc']; nr += 3; blank = {k: N * 3 for k in ('Cq0', 'Cq1', 'Cm0', 'Cm1')} | dict(Croom=18 * n + 20 * N + nb * 3 + 5 * n * nr + nc * 3 + 2 * ne * 2 + 64, Lspace=len(a['Lspace']) + 8 * N); kinds = {g + k: t for g, S_ in (('C', _Cloth), ('L', _Live)) for k, t in S_._fields_}
    for name, v in {**new, **{k: np.zeros(v) for k, v in blank.items()}}.items(): v = a[name] = held16(np.ravel(v), 'f4' if kinds[name] is F_ else 'i4'); setattr(K.C if name[0] == 'C' else K.L, name[1:], v.ctypes.data_as(kinds[name]))
    K.kept['Cnear'] = a['Cnear'].copy(); K.C.nq, K.C.nr, K.L.no = N, nr, m; K.L.ox, K.L.om = R.c['x'].ctypes.data_as(F_), R.c['m'].ctypes.data_as(F_); K.over = R; return dict(at={k: a[k] for k in new}, blank=blank, nums=dict(C=dict(nq=N, nr=nr), L=dict(no=m)), kept=int(on.sum()))
class Two:
    """what he has on (Kit), and a robe over it (body, q: robe.py piece)"""
    def __init__(s, K, body, q, alone=False, **k):          # (alone: only a hood: nothing he wears is hidden under it, and nothing has to be kept in)
        s.K, s.q = K, q; s.seen = seen(K, *robes(q)); s.seen['may'] = s.seen['may'] | alone; s.R = R = Lone(body, q, 'robe', beneath=s.seen, **k); s.new = dict(at={}, blank={}, nums={}, kept=0) if alone else kept_in(K, R, q, s.seen['may']); [setattr(getattr(R.lib, f), 'restype', None) for f in ('frame', 'draw', 'shape', 'tuck', 'give', 'off', 'begin')]; s.refs = C_.byref(R.C), C_.byref(R.L); vs = K.a['Lvs']; s.T = {n: t[s.seen['may'][vs[t + K.first[n][0]]].any(1)] for n, t in K.T.items()}
    def begin(s, x=None): s.K.begin(); s.R.begin(x)
    def frame(s, W, X, subs=None): s.R.frame((W, X), subs=subs); s.K.frame(W, X, subs=subs)
    def shape(s): """everything drawn as it is now, ready in both (Kit.a, Lone.l: vp, vn)"""; K, R = s.K, s.R; K.lib.shape(*K.refs); R.lib.shape(*s.refs); R.lib.tuck(K.refs[1], s.refs[1]); K.lib.give(*K.refs); R.lib.give(*s.refs)
    def off(s): """both as they would hang on him in the modelling pose"""; s.K.lib.off(*s.K.refs); s.R.lib.off(*s.refs); return s.K.a['Cx'].reshape(-1, 3).copy(), s.R.c['x'].reshape(-1, 3).copy()
def settled(two, body, moves=(60, 80), subs=12):
    """put on in the modelling pose and carried into the first moment of his idle, until it hangs still"""
    from outfit import slerp1
    r = body.r; W, X, _ = two.K.moves['idle']; B0 = np.stack([r.at(n) for n in r.names]); two.begin(two.q['home']); two.R.c['x'][:] = two.q['home']
    for i in range(moves[0]): t = float(smoothstep(np.array(i / 50.), 0, 1)); two.frame(slerp1(one(len(r.names)), W[0], t), B0 * (1 - t) + X[0] * t, subs)
    for i in range(moves[1]): two.frame(W[0], X[0], subs)
    return float(np.linalg.norm(two.R.c['v'].reshape(-1, 3), axis=1).mean())
