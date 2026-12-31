"""What her clothes cover is made plain, as on a shop-window figure: the finest relief of the breasts and between the legs is taken off the model itself, first of all,
so that no later file or picture has it. The general form stays."""
import numpy as np
import scipy.sparse as sp, scipy.sparse.linalg as la
from scipy.spatial import cKDTree
from her import Skin, quads, ramp

def plain(P, Q, U=None):
    """P, Q: a level of her, modelling pose; U: the same points on the untouched body (1.75 m), which say where the places are. -> the same points, made plain where her clothes are"""
    Q = quads(Q); U = P if U is None else U; x, y, z = np.abs(U[:, 0]), U[:, 1], U[:, 2]
    bust = ramp(z, 1.175, 1.215) * ramp(-z, -1.335, -1.295) * ramp(-y, .02, .06) * ramp(-x, -.150, -.128); lap = ramp(-z, -.955, -.915) * ramp(z, .760, .800) * ramp(-x, -.062, -.036) * ramp(-y, -.085, -.045)
    out = P.copy()
    for m, r, n in ((bust, .013, 3), (lap, .015, 4)):
        near = np.zeros(len(P), bool); lo, hi = U[m > 0].min(0) - .04, U[m > 0].max(0) + .04; near = ((U > lo) & (U < hi)).all(1) & (x < .19); q = Q[near[Q].all(1)]; u = np.unique(q); to = np.full(len(P), -1); to[u] = np.arange(len(u)); S = Skin(P[u], to[q]); X = P[u].copy()      # only the skin round about
        for _ in range(n): B = S.blur(X, r); X = B + (B - S.blur(B, r)) * .8
        out[u] += (X - P[u]) * m[u, None]
    return out, bust, lap

FORK = .8112            # how high the legs part on the untouched body, m
def parting(U, up=.0115):
    """The legs part a little higher than the smooth change of the fit alone can bring them: how far each point is pushed up, most in the middle, running out over the inner thighs and upwards. U: the untouched points of any level."""
    x, z = np.abs(U[:, 0]), U[:, 2] - FORK; return up * (1 - ramp(x, .018, .070)) * ramp(z, -.060, -.012) * (1 - ramp(z, .005, .085))

def closed(P, Q, inside):
    """The points inside are laid in the smoothest skin that joins on to what is round them (a thin plate), as if the hollow or bump there had never been."""
    Q = quads(Q); inside = inside.copy(); near = inside.copy()
    for _ in range(3): near[np.unique(Q[near[Q].any(1)])] = True
    q = Q[near[Q].all(1)]; u = np.unique(q); to = np.full(len(P), -1); to[u] = np.arange(len(u)); S = Skin(P[u], to[q]); B = (S.L @ sp.diags(1 / S.area) @ S.L).tocsr(); a, b = np.flatnonzero(inside[u]), np.flatnonzero(~inside[u]); out = P.copy()
    out[u[a]] = la.spsolve(B[a][:, a].tocsc(), -(B[a][:, b] @ P[u[b]])); return out

def navel(P, Q, U, r=.024):
    """Her own navel is a long slit seen through a coarse net: closed here, and drawn again small and round with the rest of the stomach."""
    c = np.array([0, U[(np.abs(U[:, 0]) < .004) & (U[:, 1] < 0) & (np.abs(U[:, 2] - 1.054) < .003), 1].mean(), 1.050]); return closed(P, Q, np.linalg.norm((U - c) / [1, 1.5, 1.15], axis=1) < r)

def relief(P, Q, r=.02):
    """How far each point stands off its own smooth surroundings, in metres."""
    S = Skin(P, quads(Q)); B = S.blur(P, r); N = S.normals(B); d = ((P - B) * N).sum(1); return d - S.blur(d, r * 1.6)
def eased(P, Q, w, r, n=1, keep=.8):
    """The skin P smoothed over r metres where w is above 0, w as the share; n: how often. keep: how much of the shrinking is made good."""
    near = cKDTree(P[w > .01][::7]).query(P, distance_upper_bound=3.2 * r + .004)[0] < 9; q = quads(Q); q = q[near[q].all(1)]; u = np.unique(q); to = np.full(len(P), -1); to[u] = np.arange(len(u)); S = Skin(P[u], to[q]); X = P[u]
    for _ in range(n): B = S.blur(X, r); X = B + (B - S.blur(B, r)) * keep if keep else B
    out = P.copy(); out[u] += (X - P[u]) * w[u, None]; return out

def heels(P, Q, U, ankle, r=.006):
    """The scan's fine folds round the heels and the back of the ankles taken off: from behind they read as faults, and boots cover them later. ankle: (back to front, up) of the joint, untouched."""
    return eased(P, Q, ramp(U[:, 1], ankle[0] - .035, ankle[0] + .005) * (1 - ramp(U[:, 2], ankle[1] - .005, ankle[1] + .05)), r, keep=0)

def insteps(P, Q, U, ankle, r=.010):
    """The skin fold over the front of the ankle, as the scan stood, makes a corner in her outline: smoothed away, the curve from shin to foot stays."""
    return eased(P, Q, ramp(U[:, 2], ankle[1] - .022, ankle[1] + .004) * (1 - ramp(U[:, 2], ankle[1] + .080, ankle[1] + .120)) * (1 - ramp(U[:, 1], ankle[0] - .032, ankle[0] - .004)) * (np.abs(U[:, 0]) < .30), r, 2)
