"""FROM HIM TO HER, POINT FOR POINT. Both bodies come from one pack and are built on one net, so whatever is known at a point of him is known at the same place of her.
Only some faces begin at another corner in her file, which turns the finer points inside them; that is put right here."""
import numpy as np
import her

def across(Fm, Qm, Fw, Qw, l, nm, nw):
    """For every point of her level l, the same point of his level l (-1 where there is none: inside the few three-sided faces)."""
    im, Gm = her.blocks(Fm, Qm, l); iw, Gw = her.blocks(Fw, Qw, l); assert (im == iw).all(); k = Gm.shape[1] - 1; C = lambda G: np.stack([G[:, 0, 0], G[:, 0, k], G[:, k, k], G[:, k, 0]], 1); cm, cw = C(Gm), C(Gw); out = np.full(nw, -1); left = np.ones(len(cm), bool)
    for r in range(4):                                                      # how many quarter turns bring his square onto hers
        for flip in (0, 1):
            G = Gm.transpose(0, 2, 1) if flip else Gm; G = np.rot90(G, r, (1, 2)); on = left & (C(G) == cw).all(1); out[Gw[on]] = G[on]; left &= ~on
    assert not left.any(), left.sum(); return out

def lent(at, A, Pw, fill=None):
    """His values at her points; the few points without a partner take the nearest one's."""
    from scipy.spatial import cKDTree
    B = np.asarray(A)[np.maximum(at, 0)].copy(); lost = np.flatnonzero(at < 0)
    if len(lost): have = np.flatnonzero(at >= 0); B[lost] = B[have[cKDTree(Pw[have]).query(Pw[lost])[1]]]
    return B
