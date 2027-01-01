"""THE PLAIN TUNIC: worn without the strips. Over it goes a leather strap from his left shoulder to his right hip, behind him too, with its buckle and its loose end on his chest.
The strap is a net of its own, narrow and hard to bend, pulled taut: it lies straight across every hollow, and the shirt gives way beneath it as it does beneath the strips.
Metres, z up, facing -y, modelling pose."""
from sew import *
LEATHER = dict(rho=1.5, stiff=5e-3, thread=2e-5, shear=.004)
WIDE, THICK, LIFT = her(.038, .034), .0030, .0045          # how wide and thick it is, and how far off the form its middle lies
OVER, UNDER_ = her(((.128, 1.60), (-.112, 1.115)), ((.136, 1.493), (-.0745, 1.110)))          # it lies in one upright plane, through his left shoulder and the belt over his right hip: (x, z) of two places on it (on her it passes between the breasts, as one wears it)
BUCKLE, TONGUE = Hz(1.405), her(.088, .080)                    # how high on his chest the buckle sits, and how far the loose end runs on past it
def way_round(o, step=.0145):
    """the strap's middle: the form cut along that plane, its hollows bridged, from the belt in front over his shoulder to the belt behind; and which way is out there"""
    from skimage.measure import find_contours; a, b = np.array([OVER[0], 0, OVER[1]]), np.array([UNDER_[0], 0, UNDER_[1]]); up = unit(a - b); far = np.linalg.norm(a - b); s, y = np.arange(-.16, far + .14, .004), np.arange(-.29, .28, .004)
    G = b + s[:, None, None] * up + y[None, :, None] * np.array([0, 1., 0]); d = o.d(G.reshape(-1, 3)).reshape(len(s), len(y)); neck = (G[..., 2] > Hz(1.52)) & (G[..., 0] > OVER[0] + .035); d = np.where(neck, np.maximum(d, .02), d)          # (past his shoulder the plane runs into the open: nothing there)
    L = max(find_contours(d, 0.), key=len); Q = np.stack([s[0] + L[:, 0] * .004, y[0] + L[:, 1] * .004], 1); Q = Q[Q[:, 0] > -.09]; H = Q[ConvexHull(Q).vertices]; H = np.roll(H, -int(np.lexsort((H[:, 0], H[:, 1]))[0]), 0)          # (a taut band: only what stands out touches it)
    a_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[H, H[:1]], axis=0), axis=1))]; t = np.arange(0, a_[-1], .002); C = np.stack([np.interp(t, a_, np.r_[H[:, k], H[:1, k]]) for k in (0, 1)], 1); C = np.stack([gaussian_filter1d(C[:, k], 5, mode='wrap') for k in (0, 1)], 1)
    top = int(C[:, 0].argmax()); C = np.roll(C, -top, 0); low = np.flatnonzero(C[:, 0] < 0); C = np.r_[C[low[-1] + 1:], C[:low[0]]]; P = b + C[:, :1] * up + C[:, 1:] * np.array([0, 1., 0]); P = P if P[0, 1] < 0 else P[::-1]; return along(P, step)
def strap(body, cut, rnd, cols=4):
    """the net, as outfit.strip makes one of a strip"""
    o = Out(cut); L = way_round(o); t = unit(np.gradient(L, axis=0)); N = o.n(L); N = unit(N - t * (N * t).sum(1, keepdims=True)); N = unit(np.stack([gaussian_filter1d(N[:, k], 3, mode='nearest') for k in range(3)], 1)); N = unit(N - t * (N * t).sum(1, keepdims=True)); w = np.cross(N, t); u = np.linspace(-.5, .5, cols) * WIDE; R = len(L)
    P = L[:, None] + w[:, None] * u[None, :, None] + N[:, None] * LIFT; F = P.reshape(-1, 3)
    for _ in range(12): d = o.d(F); F = F + np.repeat(N, cols, 0) * np.maximum(LIFT * .8 - d, 0)[:, None]; G = F.reshape(R, cols, 3); G = np.stack([gaussian_filter1d(G[..., k], 1.0, axis=0, mode='nearest') for k in range(3)], -1); F = G.reshape(-1, 3)          # (it lies on him with its whole width, and no edge of it digs in)
    P = F; Q = facing(P, grid_quads(R, cols), np.repeat(N, cols, 0)); z = P[:, 2]; idx = np.arange(R * cols).reshape(R, cols); W = tied(P, body.skin, soft=.035); home = to_waist(P, rnd, SNUG[1] + .001, held(z)); leash = np.minimum(leash_at(z, .014), .0015 + np.maximum(z - OBI[1], 0) * .10)
    E1 = np.unique(np.sort(edges(Q), 1), axis=0); E2 = np.r_[Q[:, [0, 2]], Q[:, [1, 3]]]; B = np.r_[np.stack([idx[:-2], idx[1:-1], idx[2:]], -1).reshape(-1, 3), np.stack([idx[:, :-2], idx[:, 1:-1], idx[:, 2:]], -1).reshape(-1, 3)]; ln = lambda E: np.linalg.norm(P[E[:, 1]] - P[E[:, 0]], axis=1); th = np.full((len(P), 5), -1.); th[:, 0] = .0085; th[:, 1] = .012
    return dict(name='strap', mat='leather', solid=THICK, hangs=False, P=P, Q=Q, area=area(P, Q), rho=LEATHER['rho'], stiff=LEATHER['stiff'], E=np.r_[E1, E2], L=np.r_[ln(E1), ln(E2)] * .995, EA=np.r_[np.full(len(E1), LEATHER['thread']), np.full(len(E2), LEATHER['shear'])], B=B, BL=np.c_[ln(B[:, :2]), ln(B[:, 1:])], home=home, leash=leash, W=W, thick=th, shape=(R, cols), close=close(z), own=np.zeros(len(P), int))
def rod(C, r, n=6, loop=False):
    """a round bar along C: points and squares"""
    C = np.asarray(C, float); m = len(C); t = np.roll(C, -1, 0) - np.roll(C, 1, 0) if loop else np.gradient(C, axis=0); t = unit(t); up = np.array([0, 0, 1.]); e = unit(np.cross(t, up)); f = np.cross(e, t); a = np.arange(n) * 2 * np.pi / n; P = C[:, None] + r * (np.cos(a)[None, :, None] * e[:, None] + np.sin(a)[None, :, None] * f[:, None])
    i = np.arange(m * n).reshape(m, n); j = np.r_[i, i[:1]] if loop else i; j = np.c_[j, j[:, :1]]; return P.reshape(-1, 3), np.stack([j[:-1, :-1], j[:-1, 1:], j[1:, 1:], j[1:, :-1]], -1).reshape(-1, 4)
def slab(W_, H_1, thick, z, bow=0.):
    """a small plate with its sides: across x along, from z up"""
    x, y = np.linspace(-.5, .5, W_[1]) * W_[0], np.linspace(H_1[0], H_1[1], H_1[2]); X, Y = np.meshgrid(x, y); top = np.stack([X, Y, z + thick - bow * (2 * X / W_[0]) ** 2], -1); return top
def fittings(p, M, end=BUCKLE):
    """what is on the strap: a buckle (a round frame and its prong), the keeper beside it, and the loose end lying on the strap beyond it. Each piece: name, material, points, triangles, and whether it is one hard thing"""
    R, C = p['shape']; G = p['P'].reshape(R, C, 3); mid = G.mean(1); front = np.flatnonzero((mid[:, 1] < 0) & (mid[:, 2] > OBI[1])); at = front[np.abs(mid[front, 2] - end).argmin()]; N = look.normals(p['P'], tris(p['Q'])).reshape(R, C, 3).mean(1); t = unit(np.gradient(mid, axis=0)); t = t if t[at, 2] > 0 else -t; up = 1 if mid[min(at + 1, R - 1), 2] > mid[at, 2] else -1
    def on(k): q = np.clip(at + up * k, 0, R - 1); i = int(np.floor(q)); f = q - i; j = min(i + 1, R - 1); c = mid[i] * (1 - f) + mid[j] * f; n = unit(N[i] * (1 - f) + N[j] * f); e = unit(t[i] * (1 - f) + t[j] * f); e = unit(e - n * (e * n).sum()); return c, np.stack([np.cross(e, n), e, n])
    row = np.linalg.norm(np.diff(mid, axis=0), axis=1).mean(); out = []; T = THICK / 2
    # the frame: a rounded oblong of round bar, a little wider than the strap; a bar across its middle that the prong turns on; the prong lies on the frame's far side
    c, A = on(0); a, b, r = WIDE / 2 + .0052, .0148, .0021; k = np.linspace(0, 2 * np.pi, 28, endpoint=False); sq = lambda v: np.sign(v) * np.abs(v) ** .45; ring_ = np.stack([a * sq(np.cos(k)), b * sq(np.sin(k)), np.full(28, T + .0030)], 1); F1 = rod(ring_, r, 6, True); F2 = rod(np.stack([np.linspace(-a, a, 5), np.full(5, -b * .15), np.full(5, T + .0016)], 1), r * .8, 6); F3 = rod(np.stack([np.zeros(6), np.linspace(-b * .15, b * 1.08, 6), T + np.array([.0036, .0052, .0056, .0058, .0062, .0056])], 1), r * .72, 6)
    n = 0; P, Q = [], []
    for X, Y in (F1, F2, F3): P.append(X); Q.append(Y + n); n += len(X)
    P = np.concatenate(P); Q = np.concatenate(Q); out.append(dict(name='buckle', mat='trim', P=c + P @ A, T=tris(turned(P, Q)), hard=True))
    # the loose end, thinner than the strap, cut to a point, with its holes left to the stitches; and the keeper round both
    s = np.linspace(-.004, TONGUE, 12); half = (WIDE / 2 - .0026) * np.where(s > TONGUE - .016, np.sqrt(np.clip(1 - ((s - TONGUE + .016) / .0165) ** 2, .02, 1)), 1); u = np.linspace(-1, 1, 5); lift = T + .0030 + np.where(s < .012, (.012 - s) * .10, 0); P = []
    for sk, h, l in zip(s, half, lift): c, A = on(sk / row); P.append(c + np.stack([u * h, 0 * u, np.where(np.abs(u) > .99, l - .0024, l)], 1) @ A)
    P = np.array(P).reshape(-1, 3); Q = facing(P, grid_quads(12, 5), np.repeat(N[at][None], 60, 0)); out.append(dict(name='tongue', mat='leather', P=P, T=tris(Q)))
    c, A = on(.036 / row); s = np.linspace(-.0045, .0045, 4); x = np.array([-1.10, -1.06, -.5, 0, .5, 1.06, 1.10]) * WIDE / 2; h = np.array([-T, T + .0040, T + .0052, T + .0055, T + .0052, T + .0040, -T]); P = np.stack([np.tile(x, 4), np.repeat(s, 7), np.tile(h, 4)], 1); out.append(dict(name='keeper', mat='leather', P=c + P @ A, T=tris(turned(P, grid_quads(4, 7), flat=True)), hard=True))
    return out
def turned(P, Q, flat=False):
    """squares that all face outwards (flat: upwards)"""
    if flat: n = np.cross(P[Q[:, 2]] - P[Q[:, 0]], P[Q[:, 3]] - P[Q[:, 1]]); return Q if n[:, 2].sum() > 0 else Q[:, ::-1]
    from scipy.sparse.csgraph import connected_components; e = edges(Q); l = connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(P), len(P))), False)[1]; Q = Q.copy()
    for k in np.unique(l): m = l[Q[:, 0]] == k; q = Q[m]; vol = np.einsum('ij,ij->i', P[q[:, 0]] - P[l == k].mean(0), np.cross(P[q[:, 2]] - P[q[:, 0]], P[q[:, 3]] - P[q[:, 1]])).sum(); Q[m] = q if vol > 0 else q[:, ::-1]
    return Q
