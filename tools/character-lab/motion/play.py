"""The game's own moves (game/record.mjs) put on the lab's body: every limb points where the hero's pointed, his feet land where the hero's landed,
all at this man's size. The hero is drawn in world units and is 2.65 of them tall, so K is about .7: his 8.3 units a second is 5.9 metres a second for a man of 1.85 m."""
import json
from man import *
from capture import frame, tilted
C = np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]])        # y up, facing +z  ->  z up, facing -y

class Take:
    def __init__(s, file, move):
        d = json.load(open(file))[move]; s.j = {n: i for i, n in enumerate(d['joints'])}; F = d['frames']; m = np.array([f['m'] for f in F]).reshape(len(F), len(s.j), 4, 3); g = np.array([f['g'] for f in F])
        A = np.moveaxis(m[:, :, :3], -1, -2); A = A / np.linalg.norm(A, axis=-2, keepdims=True); A = A * np.array([-1., 1, 1])               # the hero is drawn mirrored: his own turns, the mirror taken off
        s.R = qfrom(C @ A @ C.T); s.R = s.R * np.where(np.cumprod(np.concatenate([np.ones((1, len(s.j))), np.where((s.R[1:] * s.R[:-1]).sum(-1) < 0, -1, 1)]), 0) < 0, -1, 1)[..., None]
        s.X = (m[:, :, 3] - g[:, None]) @ C.T; s.g = g @ C.T; s.v = np.array([f['v'] for f in F]); s.ids = [f['id'] for f in F]; s.lock = np.array([f['lock'] or [0, 0] for f in F]); s.n = len(F); s.up = np.array([f['up'] for f in F])
        s.blades = [[(b['s'], (np.array(b['a']) - f['g']) @ C.T, (np.array(b['b']) - f['g']) @ C.T) for b in f['blades']] for f in F]
    def turn(s, n): return s.R[:, s.j[n]]
    def at(s, n): return s.X[:, s.j[n]]

def hanging(r):
    """How each of his bones must turn from the modelling pose to stand as the hero does with every joint at zero: straight up, limbs hanging, toes ahead."""
    T, down = {}, np.array([0., 0, -1])
    for S, m in (('.L', 1), ('.R', -1)):
        k = r.knee(S); x = np.array([1., 0, 0]); e, f0 = r.elbow(S); f = r.tail['foot' + S] - r.head['foot' + S]; f = np.array([f[0], f[1], 0]); up = np.array([0, 0, 1.])
        for n in ('thigh', 'shin'): T[n + S] = frame(down, x) @ frame(r.axis(n + S), k).T
        for n, a in (('upperarm', r.axis('upperarm' + S)), ('forearm', f0)): T[n + S] = frame(down, -x) @ frame(a, e).T
        T['foot' + S] = T['toes' + S] = frame(np.array([0, -1., 0]), up) @ frame(f, up).T; T['hand' + S] = tilted(down, T['forearm' + S] @ r.axis('forearm' + S)) @ frame(down, np.array([0, 1., 0])) @ frame(r.axis('hand' + S), r.head['pinky1' + S] - r.head['index1' + S]).T
    return r.apart({n: qfrom(M) for n, M in T.items()}, [0, -1., 0])

SIDE = {'.L': 'L', '.R': 'R'}
GIRDLE = .26743                                         # the hero's collarbone in the game's units: a shorter one turns as far as his, and does not swing her shoulders about
def slerp(a, b, k): return qmul(a, qpow(qmul(qinv(a), b), k))
def onto(r, t, hold_l='easy', hold_r='grip'):
    """A take on him: joint turns, hips' path (his body stays over the origin), K, and where the blades are."""
    T = hanging(r); n = t.n; one = lambda q: np.broadcast_to(q, (n, 4)); R = {'hips': t.turn('hips'), 'chest': t.turn('chest'), 'head': t.turn('head')}; R['spine'] = slerp(R['hips'], R['chest'], .5); R['neck'] = slerp(R['chest'], R['head'], .5)
    for S, s in SIDE.items():
        for b, j in (('upperarm', 'sh'), ('forearm', 'el'), ('hand', 'wr'), ('thigh', 'hip'), ('shin', 'knee'), ('foot', 'ank')): R[b + S] = qmul(t.turn(j + s), one(T[b + S]))
        R['toes' + S] = R['foot' + S]
        for g in FINGERS:
            for i in (1, 2, 3): R[f'{g}{i}{S}'] = R['hand' + S]
    leg = lambda a, b, c: np.linalg.norm(a - b, axis=-1) + np.linalg.norm(b - c, axis=-1); K = leg(r.head['thigh.L'], r.head['shin.L'], r.head['foot.L']) / leg(t.at('hipL'), t.at('kneeL'), t.at('ankL')).mean()
    # shoulders: the girdle moves the hero's shoulder joints about on his chest; his collarbones turn to follow
    for S, s in SIDE.items():
        at = qrot(qinv(t.turn('chest')), t.at('sh' + s) - t.at('chest')); rest = np.array([.288 * 1.18 * (1 if S == '.L' else -1), 0, .32 * 1.18]); d = r.head['upperarm' + S] - r.head['clavicle' + S]; to = d + (at - rest) * np.linalg.norm(d) / GIRDLE; R['clavicle' + S] = qmul(R['chest'], between(np.broadcast_to(unit(d), to.shape), unit(to)))
    # the hips as high as the hero's for legs of this length, then the feet put exactly where his were
    mid = (t.at('hipL') + t.at('hipR')) / 2 * K; foot = r.head['foot.L'][2] - r.P[:, 2].min(); mid = mid + np.array([0, 0, foot - .1 * 1.18 * K]); root = mid + qrot(R['hips'], r.head['hips'] - (r.head['thigh.L'] + r.head['thigh.R']) / 2)
    return R, root, K
def solve(r, t, R, root, K):
    """The balls of his feet put where the hero's were: on the floor while they bear weight."""
    lo = r.head['toes.L'][2] - r.P[:, 2].min(); X = r.worlds(r.local(R) | {h: np.tile([1., 0, 0, 0], (t.n, 1)) for h in r.of}, root)[1]; want = {}; BALL = np.array([0, -.115, -.1]) * 1.18
    for S, s in SIDE.items():
        q = t.turn('ank' + s); b = t.at('ank' + s) + qrot(q, np.broadcast_to(BALL, (t.n, 3))); w = X['thigh' + S] + (b - t.at('hip' + s)) * K; w[:, 2] = np.maximum(b[:, 2] * K, 0) + lo; out = r.head['toes' + S] - r.head['foot' + S]; out = np.array([0, -np.hypot(out[0], out[1]) + .115 * 1.18 * K, 0]); want[S] = w + qrot(np.broadcast_to(np.array([1., 0, 0, 0]), (t.n, 4)), np.broadcast_to(out, (t.n, 3)))
    return ground(r, R, root, want, {S: np.ones(t.n) for S in SIDE})

# THE SABER. In the game the hilt turns freely in the hero's fist; a real hand goes with it, so his hand is turned to hold the hilt, as far as a
# wrist can go, and the blade follows the hand
FIST = dict(along=.092, palm=.037, hand=.1085)          # the middle of a closed hand, from the wrist (metres), in a hand this long to its middle knuckle
HILT, BLADE = (-.19, .11), 1.08                         # the hilt's two ends from the middle of his right fist, and the blade's length
def fist(r, S): a, c, p = palm(r, S); return (a * FIST['along'] + p * FIST['palm']) * np.linalg.norm(r.head['middle1' + S] - r.head['hand' + S]) / FIST['hand']
def soft(x, most): return np.sign(x) * np.where(np.abs(x) < most * .6, np.abs(x), most * (.6 + .4 * np.tanh((np.abs(x) - most * .6) / (most * .4))))
def wrist(r, R, S, flex=62, side=(28, 42)):
    """The hand brought back to where a wrist can hold it: bent to the palm or back, to the thumb or to the little finger; its roll goes into the forearm."""
    h, f = 'hand' + S, 'forearm' + S; a, c, p = palm(r, S); L = qmul(qinv(R[f]), R[h]); sw, tw = swing_twist(L, r.axis(f)); ax = r.axis(f); d = qrot(sw, np.broadcast_to(ax, sw[..., 1:].shape))
    e1 = unit(p - ax * (p @ ax)); e2 = np.cross(ax, e1); e2 = e2 * np.sign(e2 @ c); q0 = r.axis(h); rot = lambda v: qrot(qmul(R[f], np.broadcast_to(np.array([1., 0, 0, 0]), R[f].shape)), v)
    # measured in the frame of the twisted forearm, where the palm really is
    P1, C1 = qrot(L, np.broadcast_to(e1, d.shape)), qrot(L, np.broadcast_to(e2, d.shape)); H = qrot(L, np.broadcast_to(q0, d.shape)); fx = np.arctan2(-(P1 @ ax), (H @ ax)); sd = np.arctan2(-(C1 @ ax), (H @ ax))
    fx2, sd2 = soft(fx, D(flex)), np.where(sd > 0, soft(sd, D(side[1])), soft(sd, D(side[0]))); back = qmul(qaxis(np.broadcast_to(np.cross(e1, q0), d.shape), fx - fx2), qaxis(np.broadcast_to(np.cross(e2, q0), d.shape), sd - sd2))
    R[h] = qmul(R[h], back); return np.degrees(fx), np.degrees(sd)
def wield(r, t, R, root, K, true=False):
    """His right hand on the hilt, his left where the hero's was on it, and the blade: a joint of its own, `saber`, in his right fist, its z along the hilt.
    true: the blade goes exactly where the hero's went, and where that is past what a wrist can do the hilt turns in his fist (else the blade stops with the wrist)"""
    n = t.n; T = hanging(r); wide = lambda v: np.broadcast_to(v, (n, 3)); pick = lambda i, k: np.array([[b for b in bl if b[0] == 'R'][0][k] if any(b[0] == 'R' for b in bl) else [0, 0, k] for bl in t.blades]); a0, b0 = pick(0, 1), pick(0, 2); way = unit(b0 - a0)
    S = '.R'; a, c, p = palm(r, S)
    def held(h, S, way):
        """the least turn of the hand that lines its grip up with the hilt; a hilt may lie across the palm at a slant"""
        a, c, p = palm(r, S); d = qrot(qinv(R[h]), way); phi = np.clip(np.arctan2(d @ a, -(d @ c)), D(4), D(38)); g = -c * np.cos(phi)[:, None] + a * np.sin(phi)[:, None]; R[h] = qmul(R[h], between(g, d)); return g
    g = held('hand.R', S, way); wrist(r, R, S); r.add('saber', 'hand.R', r.head['hand.R'] + fist(r, S), r.head['hand.R'] + fist(r, S) + np.array([0, 0, .1])); R['saber'] = qmul(R['hand.R'], between(wide(np.array([0, 0, 1.])), g)); hilt = qrot(R['saber'], wide(np.array([0, 0, 1.])))
    if true: R['saber'] = qmul(between(hilt, way), R['saber']); hilt = way
    # the left hand on it, as much as the hero's was
    q = t.turn('wrL'); f = t.at('wrL') + qrot(q, wide(np.array([-.054, 0, -.142]) * 1.18)); u = way; h = ((f - a0) * u).sum(1); off = np.linalg.norm(f - a0 - u * h[:, None], axis=1); w = np.clip((.17 - off) / .11, 0, 1) * np.clip((-.24 - h) / .06, 0, 1) * np.clip((h + .72) / .1, 0, 1); w = w * w * (3 - 2 * w)
    X = r.worlds(r.local(R) | {k: np.tile([1., 0, 0, 0], (n, 1)) for k in r.of}, root)[1]; Lh = R['hand.L'].copy(); held('hand.L', '.L', hilt); R['hand.L'] = slerp(Lh, R['hand.L'], w[:, None]); at = X['saber'] - hilt * .098 - qrot(R['hand.L'], wide(fist(r, '.L'))); at = X['hand.L'] + (at - X['hand.L']) * w[:, None]
    reach(r, R, X, 'upperarm.L', 'forearm.L', 'hand.L', at); wrist(r, R, '.L'); return w
def tube(at, z0, z1, rad, n=20, cap=True):
    """a round bar along z through `at`; rad: [(share of the length, radius)...]"""
    P, T = [], []; ks = [(z0 + (z1 - z0) * k, x) for k, x in rad]
    for z, x in ks: P += [[at[0] + x * np.cos(2 * np.pi * i / n), at[1] + x * np.sin(2 * np.pi * i / n), at[2] + z] for i in range(n)]
    for j in range(len(ks) - 1): T += [t for i in range(n) for t in ([j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n], [j * n + i, (j + 1) * n + (i + 1) % n, (j + 1) * n + i])]
    return np.array(P), np.array(T)
def saber(r):
    """Its meshes: a plain hilt and the blade."""
    at = r.head['saber']; one = lambda n: np.eye(len(r.names))[[r.names.index('saber')] * n]; out = []
    for name, (P, T), col in (('hilt', tube(at, HILT[0], HILT[1], [(0, .001), (0, .017), (.04, .019), (.05, .016), (.30, .016), (.31, .0185), (.35, .0185), (.36, .016), (.66, .016), (.67, .019), (.74, .019), (.76, .0155), (.9, .0155), (.92, .0205), (1, .0205), (1, .001)]), (.30, .31, .33)), ('blade', tube(at, HILT[1] - .005, HILT[1] + BLADE, [(0, .013), (.9, .0125), (.97, .010), (.99, .006), (1, .001)]), (1, 1, 1))): out.append((name, P, normals(P, T), T, one(len(P)), col))
    return out
