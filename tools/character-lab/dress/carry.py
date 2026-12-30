"""THE CLOTHES CARRIED OVER: every point of every piece goes where the skin round about it went (fit.py), as far from him as it was from today's body.
python carry.py <jedi.json> <body-light.npz> <fit.npz> <dressed.npz>"""
from closet import *
from fit import shares, group_old, group_new, above_jaw, similar
from scipy.spatial import cKDTree
import look
def field(z, soft=.018, grow=.5, K=90, BG=.10):
    """a place near today's body -> the place near him. soft: how wide a patch of skin has a say (metres), and grow: how much wider the further off the piece lies"""
    A, B, go = z['old'], z['new'], z['go']; tree = cKDTree(np.c_[A, go * BG]); head = similar(A[above_jaw(A) > .99], B[above_jaw(A) > .99])[0]
    def move(P, G):
        i = tree.query(np.c_[P, G * BG], K)[1]; r = np.linalg.norm(A[i] - P[:, None], axis=2); same = np.clip((np.minimum(go[i], G[:, None]).sum(2) - .3) / .3, 0, 1); r1 = np.where(same > .5, r, np.inf); d0 = np.minimum(r1.min(1), 9)[:, None]; d0 = np.where(d0 > 8, r.min(1, keepdims=True), d0)
        s = soft + grow * d0; w = np.exp(-np.maximum(r ** 2 - d0 ** 2, 0) / (2 * s ** 2)) * np.maximum(same, 1e-6); w /= w.sum(1, keepdims=True); a, b = A[i], B[i]; a0, b0 = np.einsum('nk,nkc->nc', w, a), np.einsum('nk,nkc->nc', w, b)
        C = np.einsum('nk,nka,nkb->nab', w, a - a0[:, None], b - b0[:, None]); U, S, V = np.linalg.svd(C); g = np.ones((len(P), 3)); g[:, 2] = np.sign(np.linalg.det(np.einsum('nab,nbc->nac', U, V))); R = np.einsum('nba,nb,ncb->nac', V, g, U); return b0 + np.einsum('nab,nb->na', R, P - a0), d0[:, 0]
    def go_(P, G): k = above_jaw(P)[:, None]; Q, d = move(P, G); return Q * (1 - k) + head(P) * k, d
    return go_
def carry(src, body, fitf):
    z = np.load(fitf); c = Closet(src, float(z['k'])); f = field(z); out = []
    for p in c.parts:
        if p['name'] is None: continue
        G = shares(p['W'], c.names, group_old); Q, d = f(p['P'], G); out.append(p | dict(Q=Q, G=G, off=d))
    return c, z, out
if __name__ == '__main__':
    c, z, out = carry(*sys.argv[1:4]); COL = dict(tunic=(.83, .78, .64), tabard=(.45, .32, .2), robe=(.27, .2, .15), leather=(.2, .16, .13), boot=(.17, .14, .12), skin=(.4, .25, .17), trim=(.7, .55, .3))
    ims = [look.draw([(p[k], p['T'], COL.get(p['mat'], (.6, .6, .6))) for p in out], t, 1100, 520) for t in (0, 90, 180) for k in 'PQ']; look.row(ims, sys.argv[4])
