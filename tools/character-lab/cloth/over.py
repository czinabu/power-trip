"""WHAT LIES UNDER A ROBE: how much further out than his skin he reaches at each spot, dressed in his tunic, sash, belt, boots and bracers, as they hang on him at rest. robe.py cuts the robe over that.
python over.py <body-light.npz> <a folder of live.py: his clothes> <man.json> <out.npz>"""
from worn import *
import base64, re
def solid(man):
    """what he wears that is no cloth, as (points, whose joints they have), out of the page's own file"""
    d = json.load(open(man)); raw = lambda q: np.frombuffer(base64.b64decode(q['b']), {'f4': '<f4', 'u4': '<u4', 'i2': '<i2', 'u1': 'u1'}[q['t']]).reshape(q['n']); names = [j['n'] for j in d['joints'] if j['n'] != 'saber']; out = []
    for p in d['pieces']:
        name = p['name'].split('__')[2]
        if name.endswith('film') or name in ('body', 'hands', 'maw') or re.fullmatch(r'(iris|brow|eye|glint|lid|wrap)[LR]', name): continue          # (nor her wraps: the bracers, whose place they take, stand further out)
        P = raw(p['P']).astype(float); P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1) * d['unit']; i, w = raw(p['i']).astype(int), raw(p['w']).astype(float); W = np.zeros((len(P), len(names))); [np.add.at(W, (np.arange(len(P)), i[:, q]), w[:, q]) for q in range(4)]; out.append((P, W / W.sum(1, keepdims=True)))
    return map(np.concatenate, zip(*out))
def thickness(body, folder, man):
    r, P, T, W = full(body); K = Kit(folder); Wq, X, _ = K.moves['idle']; K.begin()
    for i in range(40): K.frame(Wq[i], X[i])
    K.lib.draw(*K.refs); m = K.a['Lvt'] == 0; D = K.a['Lvp'].reshape(-1, 3)[m]; q = K.a['Lvs'][m]; j, w = K.a['Ldj'].reshape(-1, 4)[q], K.a['Ldw'].reshape(-1, 4)[q]; Wd = np.zeros((len(D), len(K.joints))); [np.add.at(Wd, (np.arange(len(D)), j[:, k]), w[:, k]) for k in range(4)]
    Ps, Ws = solid(man); Q, WQ = np.concatenate([skin_to(D, Wd, Wq[39], X[39], K.a['Ljb'].reshape(-1, 3), back=True), Ps]), np.concatenate([Wd, Ws]); g, gq = (shares(M, r.names, group_new)[:, 1:3].max(1) > .5 for M in (W, WQ))          # (all of it in the modelling pose; arms and trunk apart)
    S = soften(P, T, 8); N = look.normals(S, T); out = np.zeros(len(P))
    for k, L in enumerate(cKDTree(Q).query_ball_point(S, .10, workers=4)):
        L = np.array(L, int); L = L[gq[L] == g[k]]
        if not len(L): continue
        d = Q[L] - S[k]; h = d @ N[k]; m = (np.linalg.norm(d - h[:, None] * N[k], axis=1) < .018 + .10 * h) & (h > 0) & (h < .09); out[k] = h[m].max() if m.any() else 0
    M = ring(T, len(P))[1]; M = sp.diags(1 / np.asarray(M.sum(1)).ravel()) @ M
    for _ in range(14): out = np.maximum(.5 * out + .5 * (M @ out), 0)
    return out
if __name__ == '__main__': np.savez(sys.argv[4], thick=thickness(*sys.argv[1:4]))
