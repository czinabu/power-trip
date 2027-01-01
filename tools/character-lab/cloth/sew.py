"""SEWN ON: the sash and the collar, the parts that sit still on him or on the shirt; and everything he wears put together.
Metres, z up, facing -y, modelling pose."""
from outfit import *
from tailor import neckline, CROSS, SLOPE, NAPE
class Out:
    """the outside of the form the tunic was cut on"""
    def __init__(s, cut): s.V, s.lo, s.c = cut['V'], cut['lo'], float(cut['cell'])
    def d(s, P): return map_coordinates(s.V, ((P - s.lo) / s.c).T, order=1, mode='nearest')
    def n(s, P): return unit(np.stack([s.d(P + e) - s.d(P - e) for e in np.eye(3) * s.c * 1.2], 1))
    def onto(s, P, lift=0., rounds=6):
        P = P.copy()
        for _ in range(rounds): P -= s.n(P) * ((s.d(P) - lift) * .9)[:, None] if np.ndim(lift) == 0 else s.n(P) * ((s.d(P) - lift) * .9)[:, None]
        return P
    def front(s, x, z):
        """the front of him at (x, z)"""
        y = np.arange(-.29, .05, .002); return np.array([y[np.argmax(s.d(np.c_[np.full(len(y), a), y, np.full(len(y), b)]) < 0)] for a, b in zip(x, z)])
def along(C, step):
    """a line laid out evenly"""
    a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.linspace(0, a[-1], max(int(round(a[-1] / step)), 2) + 1); return np.stack([np.interp(t, a, C[:, k]) for k in range(3)], 1)
def grid_quads(R, C, loop=False): i = np.arange(R * C).reshape(R, C); i = np.c_[i, i[:, :1]] if loop else i; return np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
def facing(P, Q, N): n = look.normals(P, np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); return Q if (n * N).sum() > 0 else Q[:, ::-1]
BAND = np.array([(-.0006, .0000), (.0000, .0030), (.0028, .0040), (.0065, .0042), (.0210, .0044), (.0355, .0042), (.0398, .0036), (.0420, .0000)]) * [her(1, .84), 1]          # the collar cut across: a flat band, how far across and how far it stands off the shirt
def neck_path(o, side, end, cross=CROSS, nape=NAPE, slope=SLOPE, step=.012):
    """the neckline on form o: from the middle of his back round one side of his neck, then straight down across his chest to height `end` (side: 1 his left)"""
    v = lambda z: (z - cross) / slope; z = np.arange(Hz(1.545), end, -.004); x = v(z); front = np.c_[x * side, o.front(x * side, z), z]; a1 = np.arctan2(abs(front[0, 0]), -(front[0, 1] - .01)); L = []
    for a in np.linspace(np.pi, a1 + .06, 40):          # round his neck: the first place met coming in from outside
        r = np.arange(.20, .03, -.002); q = np.c_[r * np.sin(a) * side, .01 - r * np.cos(a), np.zeros(len(r))]; q[:, 2] = np.minimum(cross + slope * np.abs(q[:, 0]) + 9 * smoothstep(np.degrees(a), 78, 100), nape + .010 * smoothstep(np.degrees(a), 90, 150)); d = o.d(q); i = int(np.argmax(d < 0)); t = d[i - 1] / (d[i - 1] - d[i]); L.append(q[i - 1] + (q[i] - q[i - 1]) * t)
    L = along(np.r_[np.array(L), front], .004); pad = np.r_[2 * L[:1] - L[12:0:-1], L, 2 * L[-1:] - L[-2:-14:-1]]; pad[:12] = (L[12:0:-1] * [-1, 1, 1]); L = np.stack([gaussian_filter1d(pad[:, k], 4) for k in range(3)], 1)[12:-12]; L[0, 0] = 0; return along(o.onto(L), step)
def band(o, side, end, section, cross=CROSS, nape=NAPE, slope=SLOPE, step=.010, under=None):
    """a flat band along the neckline. under: how far this half goes on beneath the other one where they cross (it is cut off along the other's edge)"""
    L = neck_path(o, side, end, cross, nape, slope, step); t = unit(np.gradient(L, axis=0)); t[0] = [side, 0, 0]; N = o.n(L); N[0, 0] = 0; N = unit(np.stack([gaussian_filter1d(N[:, k], 1.5, mode='nearest') for k in range(3)], 1)); w = unit(np.cross(N, t)) * side; u, up = section.T; R, C = len(L), len(u); P = o.onto((L[:, None] + w[:, None] * u[None, :, None]).reshape(-1, 3)).reshape(R, C, 3); m = np.arange(R) * step
    if under is not None:
        s_ = (P[..., 0] * -side - (P[..., 2] - cross) / slope) * slope / np.hypot(1, slope); G = P.copy()          # (how far beneath the other half each place is; the other's edge is this line mirrored)
        for j in range(C): k = np.flatnonzero((s_[:, j] > under) & (P[:, j, 2] < cross + .06)); k = k[0] if len(k) else R - 1; f = (under - s_[k - 1, j]) / max(s_[k, j] - s_[k - 1, j], 1e-9); stop = (k - 1 + np.clip(f, 0, 1)) * step; g = smoothstep(m, m[-1] - .16, m[-1]); at = m * (1 - g) + (m * stop / m[-1]) * g; at = np.maximum.accumulate(np.minimum(at, stop)); G[:, j] = np.stack([np.interp(at, m, P[:, j, i]) for i in range(3)], 1)
        P = o.onto(G.reshape(-1, 3)).reshape(R, C, 3)
    P = P.reshape(-1, 3); return P, o.n(P), np.broadcast_to(up, (R, C)).ravel().copy(), facing(P, grid_quads(R, C), o.n(P)), (R, C)
def collar(cut, side, bare=False):
    """one half of the collar: the left one laps over the right and runs down under the belt, the right one ends beneath it (bare: no strips lie over it)"""
    o = Out(cut); P, N, up, Q, shape = band(o, side, Hz(1.186) if side > 0 else CROSS - her(.13, .10), BAND, under=None if side > 0 else .018); s_ = (P[:, 0] - (P[:, 2] - CROSS) / SLOPE) * SLOPE / np.hypot(1, SLOPE); f = P[:, 1] < 0
    if side < 0: up *= np.where(f, 1 - .80 * smoothstep(s_, -.004, .003), 1)
    inner = np.where(P[:, 1] < .02, np.interp(P[:, 2], FRONT['z'], FRONT['inner']), np.interp(P[:, 2], BACK['z'], BACK['inner'])); up *= (1 - (0 if bare else .82) * smoothstep(np.abs(P[:, 0]) - inner, -.016, .000)) * (1 - .8 * smoothstep(P[:, 2], her(1.215, Hz(1.198) + .017), her(1.200, Hz(1.198) + .002))); return P + N * (up + .0010)[:, None], Q, shape          # (flat where the strips or the sash lie over it)
def skin_form(body, cell=.006):
    """his own neck and chest as a form, for what lies right on them"""
    P, T, _ = body.skin; S = soften(P, T, 6); F = Field((-.15, -.25, Hz(1.24)), (.15, .17, Hz(1.69)), cell); m = (S[:, 2] > Hz(1.18)) & (S[:, 2] < Hz(1.75)) & (np.abs(S[:, 0]) < Wx(.26)); k = m[T].all(1); use, t = np.unique(T[k], return_inverse=True); return Out(dict(V=gaussian_filter(off_skin(S[use], t.reshape(-1, 3), F.grid()).reshape(F.n), .8), lo=F.lo, cell=cell))
UNDER = np.array([(-.0005, .0005), (.0000, .0026), (.0025, .0034), (.0140, .0034), (.0300, .0020), (.0380, .0008)]) * [her(1, .84), 1]
def undershirt(cut, body, side):
    """the edge of the shirt he wears underneath, a finger's breadth inside the collar"""
    k, t = skin_form(body), Out(cut); g = np.stack(np.meshgrid(*[k.lo[i] + np.arange(k.V.shape[i]) * k.c for i in range(3)], indexing='ij'), -1).reshape(-1, 3); k.V = .45 * k.V + .55 * (t.d(g).reshape(k.V.shape) + .003)          # (it lies between his skin and the shirt over it)
    P, N, up, Q, shape = band(k, side, CROSS - .03, UNDER, cross=CROSS + .034, nape=NAPE + .009, under=None if side > 0 else .012, step=.012); s_ = (P[:, 0] - (P[:, 2] - CROSS - .034) / SLOPE) * SLOPE / np.hypot(1, SLOPE)
    if side < 0: up *= np.where(P[:, 1] < 0, 1 - .75 * smoothstep(s_, -.004, .003), 1)
    return P + N * (up + .0015)[:, None], Q, shape
def sash(body, rnd, over, z0=her(1.034, Hz(1.036) - .002), z1=Hz(1.198), rows=25, turns=96, room=.004):
    """the wide cloth belt: taut round the shirt and the strips, its edges turned in"""
    a = np.radians(np.arange(turns) * 360. / turns - 180); D_ = np.stack([np.sin(a), -np.cos(a)], 1); u = np.linspace(0, 1, rows); z = z0 + (z1 - z0) * u; R = np.array([(over[np.abs(over[:, 2] - h) < .02][:, :2] @ D_.T).max(0) for h in z]); d = np.cos(a[:, None] - a[None]); R = np.array([np.where(d > .05, h[:, None] / np.maximum(d, .05), 9).min(0) for h in R]); R = gaussian_filter1d(gaussian_filter1d(R, 4, axis=0, mode='nearest'), 2.5, axis=1, mode='wrap') + room; R0 = R
    tuck = np.interp(u, [0, .035, .965, 1], [.010, 0, 0, .010]); w = (z[:, None] - z0) / her(.0415, .0330) + .22 * np.sin(a)[None] + .10 * np.sin(2 * a + 1)[None]; lap = w - np.floor(w); R = R - tuck[:, None] + .0030 * (np.where(lap < .86, 1 - lap / .86, (lap - .86) / .14) - .5);      # (wound round him four times, each turn lying a little over the one below)
    P = np.stack([R * np.sin(a), -R * np.cos(a), np.repeat(z[:, None], turns, 1)], -1).reshape(-1, 3); Q = facing(P, grid_quads(rows, turns, True), P * [1, 1, 0]); return P, Q, R0
def rounder(P, Q):
    """the same net with every square cut into four and its corners rounded (Catmull and Clark): (matrix, squares); the finer points are matrix @ points, wherever they are"""
    n = len(P); F = [list(dict.fromkeys(q)) for q in Q.tolist()]; e = {}; fe = []
    for k, f in enumerate(F):
        for a, b in zip(f, f[1:] + f[:1]): e.setdefault((min(a, b), max(a, b)), []).append(k)
    E = list(e); at = {q: n + len(F) + i for i, q in enumerate(E)}; I, J, V = [], [], []
    def put(i, js, vs): I.extend([i] * len(js)); J.extend(js); V.extend(vs)
    of, oe, rim = [[] for _ in range(n)], [[] for _ in range(n)], [[] for _ in range(n)]
    for k, f in enumerate(F): put(n + k, f, [1 / len(f)] * len(f)); [of[a].append(k) for a in f]
    for (a, b), ks in e.items():
        oe[a].append(b); oe[b].append(a)
        if len(ks) == 2: put(at[(a, b)], [a, b], [.25, .25]); [put(at[(a, b)], F[k], [.25 / len(F[k])] * len(F[k])) for k in ks]
        else: put(at[(a, b)], [a, b], [.5, .5]); rim[a].append(b); rim[b].append(a)
    for a in range(n):
        if len(rim[a]) >= 2: put(a, [a, rim[a][0], rim[a][1]], [.75, .125, .125])
        elif rim[a] or not of[a]: put(a, [a], [1.])
        else:
            m = len(oe[a]); put(a, [a], [(m - 3) / m + 1 / m]); put(a, oe[a], [1 / m / m] * m); [put(a, F[k], [1 / m / len(of[a]) / len(F[k])] * len(F[k])) for k in of[a]]
    Q2 = [[a, at[(min(a, b), max(a, b))], n + k, at[(min(a, c), max(a, c))]] for k, f in enumerate(F) for c, a, b in zip(f[-1:] + f[:-1], f, f[1:] + f[:1])]
    return sp.csr_matrix((V, (I, J)), (n + len(F) + len(E), n)), np.array(Q2)
def tris(Q): return np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]
class Sewn:
    """points that go wherever the cloth under them goes"""
    def __init__(s, P, F, T, K=24, hard=False):          # (hard: one stiff thing, which goes with the spot under its middle)
        c = F[T].mean(1); _, near = cKDTree(c).query(P, K); best = np.full(len(P), 9.); s.t = np.zeros(len(P), int); s.b = np.zeros((len(P), 3))
        for j in range(K):
            A, B, D = [F[T[near[:, j], i]] for i in range(3)]; u, v, w = B - A, D - A, P - A; uu, uv, vv, wu, wv = [(x * y).sum(1) for x, y in ((u, u), (u, v), (v, v), (w, u), (w, v))]; k = np.maximum(uu * vv - uv * uv, 1e-18); g, h = (vv * wu - uv * wv) / k, (uu * wv - uv * wu) / k; b = np.clip(np.stack([1 - g - h, g, h], 1), 0, 1); b /= b.sum(1, keepdims=True); d = np.linalg.norm(P - (b[..., None] * F[T[near[:, j]]]).sum(1), axis=1); m = d < best; best[m] = d[m]; s.t[m] = near[m, j]; s.b[m] = b[m]
        if hard: k = int(np.linalg.norm(P - P.mean(0), axis=1).argmin()); s.t[:], s.b[:] = s.t[k], s.b[k]
        s.T = T[s.t]; s.d = None; o, R = s.frame(F, look.normals(F, T)); s.d = np.einsum('nji,nj->ni', R, P - o)
    def frame(s, F, N): o = (s.b[..., None] * F[s.T]).sum(1); n = unit((s.b[..., None] * N[s.T]).sum(1)); e = F[s.T[:, 1]] - F[s.T[:, 0]]; e = unit(e - n * (e * n).sum(1, keepdims=True)); return o, np.stack([e, np.cross(n, e), n], -1)
    def at(s, F, N): o, R = s.frame(F, N); return o + np.einsum('nij,nj->ni', R, s.d)

def dashes(L, N, long=.0075, gap=.0055, wide=.0016, lift=.0009):
    """a line of stitches along L (N: which way is out): four points and two triangles to each"""
    L = np.asarray(L, float); a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; m = max(int((a[-1] - gap) / (long + gap)), 1); st = gap / 2 + (a[-1] - gap / 2) * np.arange(m) / m; at = lambda t: np.stack([np.interp(t, a, L[:, k]) for k in range(3)], 1); n = unit(np.stack([np.interp(st + long / 2, a, N[:, k]) for k in range(3)], 1)); A, B = at(st), at(st + long); w = unit(np.cross(n, B - A)) * wide / 2; P = np.stack([A - w, B - w, B + w, A + w], 1) + n[:, None] * lift; i = np.arange(m)[:, None] * 4; return P.reshape(-1, 3), np.concatenate([i + [0, 1, 2], i + [0, 2, 3]])
def edge_line(P, Q, N, inn, choose=lambda q: True):
    """lines that run beside the open edges, so far in from them"""
    out = []
    for L in rims4(Q):
        L = np.array(L); q = P[L]
        if not choose(q): continue
        t = unit(np.roll(q, -1, 0) - np.roll(q, 1, 0)); n = N[L]; w = np.cross(n, t); out.append((q, n, w, L))
    return out
