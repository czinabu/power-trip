"""THE CUT: new clothes for him, of today's design but made to his own size: the wrap tunic with its sleeves and skirt in one, and the two long strips that go over his shoulders.
Every piece is cut wide and plain, as a tailor would cut it, and has no crease of its own: what creases it gets come from how it falls (solver.c).
python tailor.py <body-light.npz> <cut.npz>"""
from shell import *
from sizes import Hz, Wx, her, HER
HEM, SLIT, VENT, CUFF, LONG = Hz(.665), Hz(1.035), Hz(.960), .47, .68          # the skirt's hem, the tops of its slit and of the openings at his sides, as a martial arts jacket has them (heights in metres), and where a sleeve ends along the forearm (its share)
EASE = dict(chest=.014, belt=.003, hip=.022, hem=.052)  # room between him and the cloth, all the way round (metres)
SASH = (Hz(1.036), Hz(1.198))                  # the wide cloth belt holds it between these heights
SLEEVE = her([.085, .079, .067, .053], [.061, .057, .050, .041])      # half as wide as the sleeve is, from the shoulder to the bracer
CROSS, SLOPE, NAPE = Hz(1.396), 2.50, Hz(1.590)      # the neckline: where its two sides cross on his chest, how steeply they rise from there (height by width, straight as seen from the front), and how high it stands round his neck
def taut(z, h, a, b):
    """h by height, its hollows between a and b bridged as a cloth pulled taut from one to the other bridges them"""
    k = np.flatnonzero((z >= a) & (z <= b)); up = []
    for i in k:
        while len(up) > 1 and (h[up[-1]] - h[up[-2]]) * (z[i] - z[up[-2]]) <= (h[i] - h[up[-2]]) * (z[up[-1]] - z[up[-2]]): up.pop()
        up.append(i)
    o = h.copy(); o[k] = np.interp(z[k], z[up], h[up]); return o
def support(P, zs, A, half=.012):
    """how far he reaches each way (angles A) at each height"""
    H = np.full((len(zs), len(A)), np.nan); D_ = np.stack([np.sin(A), -np.cos(A)], 1)
    for i, z in enumerate(zs):
        q = P[np.abs(P[:, 2] - z) < half]
        if len(q) > 8: H[i] = (q[:, :2] @ D_.T).max(0)
    return H
def neckline(P):
    """above nothing: outside the neckline, where there is no cloth"""
    a = np.degrees(np.arctan2(np.abs(P[:, 0]), -(P[:, 1] - .01))); v = CROSS + SLOPE * np.abs(P[:, 0]) + 9 * smoothstep(a, 78, 100); h = NAPE + .010 * smoothstep(a, 90, 150); k = .022; return P[:, 2] - (np.minimum(v, h) - np.maximum(k - np.abs(v - h), 0) ** 2 / (4 * k))
def form(r, P, T, g, cell=.008):
    """the shape the tunic is cut on: straight from his chest to the belt and from his hips down, his shoulders as they are, the sleeves plain tubes"""
    F = Field((-.56, -.30, HEM - .05), (.56, .28, Hz(1.66)), cell); Q = F.grid(); arm = g[:, 1:3].sum(1); S = soften(P, T, 30); skin = off_skin(S, T, Q)
    A = np.radians(np.arange(0, 360, 5.)); zs = F.ax[2]; H = support(P[(arm < .3) | ((arm < .7) & (np.abs(P[:, 0]) < Wx(.215)) )], zs, A)      # (his chest reaches a little way onto his arms)
    H = np.array([np.interp(zs, zs[~np.isnan(h)], h[~np.isnan(h)]) for h in H.T]).T
    H = gaussian_filter1d(gaussian_filter1d(H, 1.5, axis=0, mode='nearest'), 1, axis=1, mode='wrap'); H2 = np.stack([taut(zs, taut(zs, h, SASH[1] - .012, Hz(1.50)), HEM + .10, SASH[0] + .012) for h in H.T], 1) + np.interp(zs, [HEM, Hz(.88), SASH[0] - .01, SASH[0], SASH[1], Hz(1.30)], [EASE['hem'], EASE['hip'], .012, EASE['belt'], EASE['belt'], EASE['chest']])[:, None]
    low_ = zs < SASH[0]; H2[low_] = np.maximum.accumulate(H2[low_][::-1], 0)[::-1]          # (from the chest it runs straight to the belt, from the hips straight down)
    H2 = gaussian_filter1d(H2, 1.5, axis=0, mode='nearest'); x, y, z = Q.T; k = np.clip(((z - zs[0]) / cell).round().astype(int), 0, len(zs) - 1); bar = np.full(len(Q), -9.)
    for j, a in enumerate(A): bar = np.maximum(bar, x * np.sin(a) - y * np.cos(a) - H2[k, j])
    bar = np.maximum(bar + .025 * (np.maximum(z - Hz(1.45), 0) / .05) ** 2, z - Hz(1.58)); top = smoothstep(z, Hz(1.38), Hz(1.46)); d = blend(np.maximum(skin - .003 - .006 * top, HEM - .06 - z), bar, .006 + .044 * top)
    for S_ in ('.L', '.R'):
        a, b, c = r.head['upperarm' + S_], r.head['forearm' + S_], r.head['hand' + S_]; q = P[(g[:, 1 if S_ == '.L' else 2] > .7)]; u = unit(b - a); mid = a + u * .16; ring_ = q[np.abs((q - mid) @ u) < .02]; o = ring_.mean(0) - mid; o -= u * (o @ u)
        d = blend(d, limb(Q, [a + u * .03 + o * .6, a + u * .16 + o, b + unit(c - b) * .02 + o * .5, b + (c - b) * .78], SLEEVE), her(.055, .040))
    V = d.reshape(F.n); return F, gaussian_filter(V, 1.1)
def sleeved(P, b, u, S_, far):
    """what is sleeve and not skirt. (Her forearms hang nearer her than his do him, so there it goes by how near the forearm it is)"""
    return np.linalg.norm(np.cross(P - b, u), axis=1) < .085 if her(0, 1) else P[:, 0] * (1 if S_ == '.L' else -1) > far
def tunic(r, F, V):
    A, B = F.surface(V); A, B = clip(A, B, neckline(A)); A, B = clip(A, B, HEM - A[:, 2])
    for S_ in ('.L', '.R'): b, c = r.head['forearm' + S_], r.head['hand' + S_]; u = unit(c - b); f = (A - b) @ u - LONG * np.linalg.norm(c - b); A, B = clip(A, B, np.where(sleeved(A, b, u, S_, .285), f, -1.))
    return largest(A, B)
def edges(Q): return np.concatenate([Q[:, [k, (k + 1) % 4]] for k in range(4)])
def joined(P, T, near=.0007):
    """without slivers: points that all but touch made one (QuadriFlow takes no cloth with an edge shorter than a tenth of a millimetre)"""
    to = np.arange(len(P)); [to.__setitem__(to == to[b], to[a]) for a, b in cKDTree(P).query_pairs(near)]; T = to[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; use, T = np.unique(T, return_inverse=True); return P[use], T.reshape(-1, 3)
def weave(P, T, squares, seed=0):
    """the same surface in squares that run up and down and round about (quads.py), the sleeves cut to length and the slit opened along a thread"""
    import subprocess, tempfile, pathlib; d = pathlib.Path(tempfile.mkdtemp()); A, B = joined(*even(P, T, .009, 6)); np.savez(d / 'a.npz', P=A, T=B); print(subprocess.run([sys.executable, os.path.join(H_, 'quads.py'), str(d / 'a.npz'), str(d / 'b.npz'), str(squares), str(seed)], capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1]); z = np.load(d / 'b.npz'); assert len(z['Q']) < len(B) / 3, 'it could not be woven'; return z['P'], z['Q']
def trim(P, Q, r):
    P = P.copy()
    for S_ in ('.L', '.R'):
        b, c = r.head['forearm' + S_], r.head['hand' + S_]; u = unit(c - b); m = sleeved(P, b, u, S_, .28); f = np.where(m, (P - b) @ u - CUFF * np.linalg.norm(c - b), -1.); Q = Q[(f[Q] <= .013).all(1)]; e = edges(Q); k = {(x, y) for x, y in e.tolist()}; rim = np.array(sorted({x for x, y in k if (y, x) not in k and m[x] and f[x] > -.03})); P[rim] -= np.outer(f[rim], u)
    use, Q = np.unique(Q, return_inverse=True); return P[use], Q.reshape(-1, 4)
SLITS = dict(front=(0, -1), back=(0, 1), left=(1, 0), right=(-1, 0))       # which way from his middle each one lies
def unzip(P, Q, top, way):
    """a slit: opened along the threads that lie nearest the middle of the front (or back, or a side), from the hem up"""
    out = np.array(SLITS[way], float); over = np.array([-out[1], out[0]]); u, v = P[:, :2] @ out, P[:, :2] @ over; e = edges(Q); k = {(x, y) for x, y in e.tolist()}; nb = {}; [nb.setdefault(x, set()).add(y) for x, y in e.tolist()]; [nb.setdefault(y, set()).add(x) for x, y in e.tolist()]
    rim = np.array(sorted({x for x, y in k if (y, x) not in k})); rim = rim[(P[rim, 2] < P[:, 2].min() + .02) & (u[rim] > .03)]; at = int(rim[np.abs(v[rim]).argmin()]); path = [at]
    while P[path[-1], 2] < top: a = path[-1]; path.append(max((b for b in nb[a] if b not in path), key=lambda b: (P[b, 2] - P[a, 2]) / np.linalg.norm(P[b] - P[a]) - .5 * abs(v[b])))
    line = np.array(path); order = np.argsort(P[line, 2]); C = P[Q].mean(1); near = C[:, :2] @ out > .02; side = near & (C[:, :2] @ over > np.interp(C[:, 2], P[line[order], 2], v[line[order]])); twin = {a: len(P) + n for n, a in enumerate(path[:-1])}; P = np.r_[P, P[path[:-1]]]; Q = Q.copy()
    for q, s_ in zip(Q, side):
        if s_: q[:] = [twin.get(a, a) for a in q]
    return P, Q, line
if __name__ == '__main__':
    import time; t0 = time.time(); body, out = sys.argv[1:3]; r, P, T, W = full(body); g = shares(W, r.names, group_new); F, V = form(r, P, T, g); A, B = tunic(r, F, V); X, Q = weave(A, B, int(os.environ.get('SQUARES', 2700))); X, Q = trim(X, Q, r); X0, Q0 = X, Q; X, Q, line = unzip(X, Q, SLIT, 'front'); X, Q, _ = unzip(X, Q, VENT, 'left'); X, Q, _ = unzip(X, Q, VENT, 'right')
    np.savez_compressed(out, P=X, Q=Q, V=V.astype('f4'), lo=F.lo, cell=F.cell, line=line, P0=X0, Q0=Q0); print('tunic', len(X), 'points', len(Q), 'squares', round(time.time() - t0, 1), 's')
