"""One clean stride out of recordings: from one landing of the left foot to its next, several of them averaged, both sides alike, facing -Y and running on the spot."""
from capture import *
from scipy.ndimage import gaussian_filter1d as smooth

def landings(z):
    """when a foot was furthest ahead, in frames and parts of a frame"""
    t = [i for i in range(1, len(z) - 1) if z[i] > z[i - 1] and z[i] >= z[i + 1] and z[i] > .08]; return [i + .5 * (z[i - 1] - z[i + 1]) / (z[i - 1] - 2 * z[i] + z[i + 1]) for i in t]
def sample(a, t):
    """a smooth curve through the frames, read at times t"""
    i = np.clip(np.floor(t).astype(int), 0, len(a) - 2); k = (t - i).reshape((-1,) + (1,) * (a.ndim - 1)); f = lambda j: a[np.clip(j, 0, len(a) - 1)]
    return .5 * (2 * f(i) + (f(i + 1) - f(i - 1)) * k + (2 * f(i - 1) - 5 * f(i) + 4 * f(i + 1) - f(i + 2)) * k ** 2 + (3 * f(i) - f(i - 1) - 3 * f(i + 1) + f(i + 2)) * k ** 3)
FLIP = np.array([1., 1, -1, -1])               # a turn seen in the mirror (left for right)
def swap(n): return n[1:] if False else ('r' + n[1:] if n[0] == 'l' and 'r' + n[1:] in AT else 'l' + n[1:] if n[0] == 'r' and 'l' + n[1:] in AT and n != 'root' else n)

def strides(s, clips, N=64, land=.048, steady=.10, want=None):
    """Every steady stride in the clips: turns (N, parts, 4), places about the hips' own line (N, parts, 3), m/s, seconds. A right one is mirrored into a left one."""
    out = []; mir = [s.i[swap(n)] for n in s.names]
    for c in clips:
        D, B = s.clip(c); D = D * np.where(np.cumprod(np.concatenate([np.ones((1, D.shape[1])), np.where((D[1:] * D[:-1]).sum(-1) < 0, -1, 1)]), 0) < 0, -1, 1)[..., None]
        p = B[:, 0]; v = np.gradient(smooth(p[:, :2], 4, axis=0, mode='nearest'), axis=0); d = unit(smooth(v, 6, axis=0, mode='nearest'))
        for side, foot in (('L', 'lfoot'), ('R', 'rfoot')):
            T = landings(smooth(((B[:, s.i[foot], :2] - p[:, :2]) * d).sum(1), .8))
            for a, b in zip(T, T[1:]):
                if not 12 < b - a < 60 or a < 1 or b > len(p) - 2: continue
                P = sample(p, np.array([a, (a + b) / 2, b])); go = P[2, :2] - P[0, :2]; sp = np.linalg.norm(go) / (b - a) / DT; half = np.linalg.norm(P[1, :2] - P[0, :2]) / (b - a) * 2 / DT
                if abs(half / sp - 1) > steady or (want and not want[0] <= sp <= want[1]): continue
                t = a + (b - a) * ((np.arange(N) / N + land) % 1); turn = qaxis([0, 0, 1], -np.arctan2(go[0], -go[1])); q = qmul(turn, unit(sample(D, t))); X = qrot(turn, sample(B, t)); line = np.zeros((N, 3)); f = ((np.arange(N) / N + land) % 1)[:, None]
                q1 = qmul(turn, unit(sample(D, np.array([a, b])))); P0 = qrot(turn, np.r_[P[0], ])      # what did not come round to where it began is let go little by little
                gap = qmul(q1[0], qinv(q1[1])); q = qmul(qpow(gap[None], f[:, None]), q); line[:, :2] = (qrot(turn, P[2] - P[0]) * f)[:, :2]; X = X - line[:, None]; X -= (X[:, :1].mean(0) * [1, 1, 0])
                rise = sample(B, np.array([a, b]))[:, 0, 2]; X[..., 2] -= (rise[1] - rise[0]) * f
                if side == 'R': q = q[:, mir] * FLIP; X = X[:, mir] * [-1, 1, 1]
                out.append((q, X, sp, (b - a) * DT, c + side))
    return out
def mean(S, both=True, s=None):
    """The average stride, the right half made the mirror of the left."""
    q0 = S[0][0]; q = unit(sum(np.where((a[0] * q0).sum(-1, keepdims=True) < 0, -a[0], a[0]) for a in S)); X = sum(a[1] for a in S) / len(S); n = len(q)
    if both:
        mir = [s.i[swap(m)] for m in s.names]; q2 = np.roll(q, n // 2, 0)[:, mir] * FLIP; q = unit(q + np.where((q * q2).sum(-1, keepdims=True) < 0, -q2, q2)); X = (X + np.roll(X, n // 2, 0)[:, mir] * [-1, 1, 1]) / 2
    return q, X, np.mean([a[2] for a in S]), np.mean([a[3] for a in S])
def soften(a, K):
    """only the first K harmonics of a loop"""
    F = np.fft.rfft(a, axis=0); F[K + 1:] = 0; return np.fft.irfft(F, len(a), axis=0)

def plant(r, R, root, v, T, start=.02):
    """A stride run on the spot made to stand on a floor that passes under him at v m/s: while a foot bears weight its ball goes straight back with the floor, neither
    through it nor over it. R, root: one closed cycle (last frame = first). Gives when each foot is down as well."""
    from man import ground
    from gaitcheck import sole
    n = len(root) - 1; dt = T / n; lo = r.P[:, 2].min(); one = np.tile([1., 0, 0, 0], (n + 1, 1)); want, on, down = {}, {}, {}
    def look(S):
        X = r.worlds(r.local(R) | {h: one for h in r.of}, root)[1]; f = 'foot' + S; q = lambda k: X[f] + qrot(R[f], np.broadcast_to(sole(r, S)[k][1] - r.head[f], (n + 1, 3))); return X, q('heel'), q('ball')
    for go in range(3):                      # his height: with the foot flat under him it is on the floor
        up = []
        for S in ('.L', '.R'): X, h, b = look(S); low = np.minimum(h[:, 2], b[:, 2]) - lo; vy = np.gradient(b[:, 1], dt); flat = np.argsort(low)[:n // 6]; up.append(np.median(low[flat]))
        root = root - [0, 0, np.mean(up) - .004]
    for S in ('.L', '.R'):
        X, h, b = look(S); low = np.minimum(h[:, 2], b[:, 2]) - lo; vy = np.gradient(b[:, 1], dt); ok = (low < start + .01) & (np.abs(vy - v) < .42 * v); ok = ok[:n]; best = (0, 0); i = 0
        while i < n:                          # the longest run of frames on the floor, round the seam too
            j = 0
            while j < n and ok[(i + j) % n]: j += 1
            if j > best[1]: best = (i, j)
            i += max(j, 1)
        a, m = best; down[S] = (a / n, m / n); t = ((np.arange(n + 1) - a) % n).astype(float); e = max(3., n * .05); w = np.clip(np.minimum((t + e) / e, (m - 1 + e - t) / e), 0, 1); back = np.where(t > n - e, (t - n + e) / e, 0); w = np.maximum(np.where(t < m + e, w, 0), back); w = w * w * (3 - 2 * w)
        k = (np.arange(m) + a) % n; y0 = np.mean(b[k, 1] - v * dt * np.arange(m)); t2 = np.where(t > n - e - 1, t - n, t); z = b[:, 2] - np.minimum(h[:, 2] - lo, b[:, 2] - lo); want[S] = np.stack([np.full(n + 1, b[k, 0].mean()) * w + b[:, 0] * (1 - w), y0 + v * dt * t2, z + r.head['toes' + S][2] - lo], 1); on[S] = w
    return ground(r, R, root, want, on), root, down

def still(r, R, root):
    """Standing: each foot stays exactly where it was on the whole, flat on the floor; the legs are solved to it."""
    from man import ground
    n = len(root); one = np.tile([1., 0, 0, 0], (n, 1)); lo = r.P[:, 2].min(); X = r.worlds(r.local(R) | {h: one for h in r.of}, root)[1]; want = {}
    for S in ('.L', '.R'):
        f = 'foot' + S; q = R[f] * np.sign((R[f] * R[f][:1]).sum(1, keepdims=True)); q = unit(q.mean(0)); d = qrot(q, unit((r.head['toes' + S] - r.head[f]) * [1, 1, 0])); d0 = unit((r.head['toes' + S] - r.head[f]) * [1, 1, 0]); yaw = np.arctan2(d[1], d[0]) - np.arctan2(d0[1], d0[0]); R[f] = np.tile(qaxis([0, 0, 1], yaw), (n, 1)); R['toes' + S] = R[f].copy()
        b = X[f].mean(0) + qrot(R[f][0], r.head['toes' + S] - r.head[f]); b[2] = r.head['toes' + S][2]; want[S] = np.tile(b, (n, 1))
    root = root + [0, 0, np.mean([r.head['foot' + S][2] - X['foot' + S][:, 2].mean() for S in ('.L', '.R')])]
    return ground(r, R, root, want, {S: np.ones(n) for S in want}), root
def seamless(a, n, quat=False):
    """The end of a piece of `n` + m frames eased into its beginning, so it can go round."""
    m = len(a) - n; k = np.linspace(0, 1, m); k = (k * k * (3 - 2 * k)).reshape((-1,) + (1,) * (a.ndim - 1)); b = a[:n].copy(); t = a[n:]
    if quat: t = np.where((t * b[:m]).sum(-1, keepdims=True) < 0, -t, t)
    b[:m] = b[:m] * k + t * (1 - k); return unit(b) if quat else b
def evenly(r, R):
    """The recordings hold every man's right arm out further than his left (his markers, not him): both arms brought to the middle of the two, their own motion kept."""
    c = R['chest']; M = np.array([-1., 1, 1])
    for b, more in (('upperarm', ('forearm', 'hand')), ('forearm', ('hand',))):
        d = {S: unit(qrot(qinv(c), qrot(R[b + S], np.broadcast_to(r.axis(b + S), c[:, 1:].shape))).mean(0)) for S in ('.L', '.R')}; mid = unit(d['.L'] + d['.R'] * M)
        for S, m in (('.L', np.ones(3)), ('.R', M)):
            q = qmul(qmul(c, np.broadcast_to(between1(d[S], mid * m), c.shape)), qinv(c))
            for n in (b, *more): R[n + S] = qmul(q, R[n + S])
            for g in FINGERS:
                for i in (1, 2, 3): R[f'{g}{i}{S}'] = R['hand' + S]
    return R
def between1(a, b): return unit(np.r_[1 + a @ b, np.cross(a, b)])
