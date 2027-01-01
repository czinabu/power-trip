"""THE TRAVELLER'S SCARF on him: soft wool wound twice round his neck and knotted behind his left shoulder. It lies on what he has on there, his collar, the slopes of his shoulders and the plates of an armour: each turn is
a band laid along that shape in the half planes round his neck, so it can't sink in. Its two ends are cloth of the game's own (src/player/model/newman), let down from beneath the knot.
scarf.py <body-light.npz> <fit.npz> <dressed.npz.pkl> <cut.npz> <his head as the game has it, head-pts.json; for her her own figure.json, woman/head> <armour.py's set.pkl> <kit: tunic> <kit: plain> <kit: beneath armour> <out.pkl>: dict(pieces: as armour.py writes them, knot: where the ends begin)"""
import bpy          # (first: Blender's own mathutils)
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'cloth')]
from armour import *
from sizes import HER, her
from outfit import tied; import json; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from scipy.ndimage import gaussian_filter1d
UNIT = .837896689736497           # a unit of the game's, in metres
AXIS = her(((.029, 1.521), -.28), ((.010, 1.446), -.29))          # his neck's own line at rest: how far back it is at that height, and how it leans
Z, A = np.arange(*her((1.38, 1.680), (1.32, 1.592)), .003), np.radians(np.arange(0, 360, 3.))          # heights (m), and ways round (0 ahead, 90 his left, 180 behind)
KNOT = 151.                       # which way the knot is
wrap = lambda d: (d + 180) % 360 - 180; ease = lambda x: x * x * (3 - 2 * x); ridge = lambda x, p=1.6: (.5 + .5 * np.cos(x)) ** p
# each turn: how high the middle of the upper one lies (ahead, at his left, behind, at his right), and how far down along him from there the lower one's; half as wide, ahead and behind; how thick it is at its middle there and there, and at its edges; how light; its folds: so many, how deep;
# a number to draw them by; how much of it goes with his head
UP = her((1.535, 1.620, 1.626, 1.620), (1.458, 1.537, 1.543, 1.537)); SIZE = her(1, .82)          # (SIZE: her neck is thinner, and all of it with that)
TURNS = [dict(down=her((.052, .040, .038, .040), (.068, .046, .038, .046)), wide=her((.040, .028), (.045, .029)), thick=(.017, .011, .005), tone=.98, folds=(3.1, .0060), seed=1., soft=.0),
         dict(down=(0, 0, 0, 0), wide=(.034, .025), thick=(.016, .013, .005), tone=1.08, folds=(2.7, .0056), seed=4., soft=.28)]
TURNS = [dict(t, **{n: tuple(x * SIZE for x in t[n]) for n in ('down', 'wide', 'thick')}, folds=(t['folds'][0], t['folds'][1] * SIZE)) for t in TURNS]
BAND = 17., (.012 * SIZE, .004 * SIZE), 1.03, (3., .0050 * SIZE)          # the knot, the scarf's end drawn once over both turns: half as wide (degrees), how thick, how light, its folds
def round_him(v): deg = np.degrees(A); return gaussian_filter1d(np.interp(deg, [0, 90, 180, 270, 360], [*v, v[0]]), 9, mode='wrap')
def solid(*meshes): return BVHTree.FromPolygons([Vector(p) for P, T in meshes for p in P], [tuple(int(i) + o for i in t) for (P, T), o in zip(meshes, np.cumsum([0] + [len(P) for P, T in meshes])) for t in T])
def ways(a): return np.stack([np.sin(a), -np.cos(a), 0 * a], -1)
def line(z): return np.stack([0 * z, AXIS[0][0] + (z - AXIS[0][1]) * AXIS[1], z], -1)
def round_(tree, most=.30):
    """how far out from his neck's line the outermost of it is, at each height each way"""
    D = ways(A); R = np.zeros((len(Z), len(A)))
    for i, o in enumerate(line(Z)):
        for j, d in enumerate(D): h = tree.ray_cast(Vector(o + d * most), Vector(-d), most - .01)[0]; R[i, j] = 0 if h is None else np.linalg.norm(np.array(h) - o)
    return R
class Lies:
    """a shape as so far out from his neck's line; a band is laid along it"""
    def __init__(s, R, soft=(4., 1.5)):
        s.R = R; q = R.copy()
        for _ in range(4): q = np.maximum(gaussian_filter1d(gaussian_filter1d(q, soft[0], axis=0, mode='nearest'), soft[1], axis=1, mode='wrap'), R)          # (wool bridges what is hollow)
        s.S = gaussian_filter1d(gaussian_filter1d(q, 1.5, axis=0, mode='nearest'), 1., axis=1, mode='wrap')
    def read(s, M, z, a): return map_coordinates(np.c_[M, M[:, :1]], [np.clip((z - Z[0]) / (Z[1] - Z[0]), 0, len(Z) - 1), (np.asarray(a) % (2 * np.pi)) / (A[1] - A[0])], order=1)
    def path(s, a):
        """his shape there from low to high: how far along (m), height, how far out, and which way is out (up, away)"""
        zs = np.arange(*her((1.385, 1.675), (1.325, 1.587)), .0015); r = gaussian_filter1d(s.read(s.S, zs, np.full(len(zs), a)), 3, mode='nearest'); q = np.stack([zs, r], 1); L = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; at = np.arange(0, L[-1], .001); q = np.stack([np.interp(at, L, q[:, 0]), np.interp(at, L, q[:, 1])], 1); g = np.gradient(gaussian_filter1d(q, 5, axis=0, mode='nearest'), axis=0); return at, q, unit(np.stack([-g[:, 1], g[:, 0]], 1))
def place(z, r, a): return line(z) + ways(a) * r[..., None]
def folded(u, along, k, deep, seed):
    """the folds of soft wool gathered lengthwise: across it (-1 to 1), along it (a number that goes round)"""
    way = 2 * np.pi * (u * k / 2 + .35 * np.sin(along * 2 + seed) + .22 * np.sin(along * 3 - 1.7 * seed) + .16 * u * np.sin(along + 2 * seed)); f = deep * (ridge(way) * (1 - .35 * ridge(along * 2.5 + seed + u * 2, 2)) + .38 * ridge(way * 1.9 + 2.1 * np.sin(along * 2.2 + seed), 1.4) - .30); return f + .0011 * np.sin(along * 13 + u * 6 + seed) * np.sin(along * 5 + 2 * seed)
def lit(tone, f): return tone * np.clip(.80 + f * 40, .60, 1.16)
def woven(rings, closed):
    """corners between rings of points, one after another"""
    c, w = rings; i, j = np.meshgrid(np.arange(c if closed else c - 1), np.arange(w), indexing='ij'); a, b, d, e = (i * w + j).ravel(), (((i + 1) % c) * w + j).ravel(), (i * w + (j + 1) % w).ravel(), (((i + 1) % c) * w + (j + 1) % w).ravel(); return np.r_[np.stack([a, b, e], 1), np.stack([a, e, d], 1)]
def turn(bare, lies, t):
    """one turn of it, laid on `lies`; how far down along him it goes is told on `bare`: points (round him, across), the light in its folds, corners"""
    front = .5 + .5 * np.cos(A); near = np.exp(-(wrap(np.degrees(A) - KNOT) / 24) ** 2); up, down = round_him(UP), round_him(t['down']); wide = (t['wide'][1] + (t['wide'][0] - t['wide'][1]) * front ** 1.5) * (1 - .26 * near); n, m = 27, 7; u = np.linspace(-1, 1, n); P, light = [], []; z0 = []
    for j, a in enumerate(A): at, q, _ = bare.path(a); z0.append(np.interp(np.interp(up[j], q[:, 0], at) - down[j], at, q[:, 0]))
    z0 = gaussian_filter1d(np.array(z0), 3, mode='wrap')
    for j, a in enumerate(A):
        h = wide[j]; at, q, N = lies.path(a); mid = np.interp(z0[j], q[:, 0], at); read = lambda s_: [np.interp(mid + s_, at, c) for c in (q[:, 0], q[:, 1], N[:, 0], N[:, 1])]; z, r, nz, nr = read(u * h * (1 + .05 * np.sin(3 * a + t['seed']))); f = folded(u, a, *t['folds'], t['seed']); edge = np.clip((1 - np.abs(u)) / .16, 0, 1)
        tf, tb, te = t['thick']; high = te + (tb + (tf - tb) * front[j] - te) * np.sqrt(np.maximum(1 - np.abs(u) ** 2.6, 0)) * (1 - .25 * near[j]) + f * ease(edge); zl, rl, ml, mr = read(np.linspace(1, -1, m)[1:-1] * h * .97); P.append(place(np.r_[z + nz * high, zl + ml * .0012], np.r_[r + nr * high, rl + mr * .0012], np.full(n + m - 2, a))); light.append(np.r_[lit(t['tone'], f), np.full(m - 2, .5)])
    P = np.stack(P); T = woven(P.shape[:2], True); return P.reshape(-1, 3), np.concatenate(light), outward(P.reshape(-1, 3), T)
def band(lies, turns):
    """the knot: the scarf's end drawn once over both turns and pulled tight, from inside the upper one's rim to beneath the lower one's; where it comes out below, both ends hang. And for those: the line beneath its middle from near the rim down to there, which way is his left there, and which way is out"""
    half, thick, tone, folds = BAND; a0 = np.radians(KNOT); to = np.radians(np.linspace(-half * 1.5, half * 1.5, 31)); j = int(round(KNOT / 3)); rim = [t.reshape(len(A), -1, 3)[j] for t in turns]; n, m = 23, 7; u = np.linspace(-1, 1, n); rows = np.r_[-.16, -.11, -.06, -.02, np.linspace(.02, 1, 25)]; G_ = []
    for d in to:
        at, q, N = lies.path(a0 + d); jj = (a0 + d) / (A[1] - A[0]); i = int(jj) % len(A); top, low = turns[1].reshape(len(A), -1, 3)[i][:27, 2].max(), turns[0].reshape(len(A), -1, 3)[i][:27, 2].min(); s0, s1 = np.interp(top - .001, q[:, 0], at), np.interp(low - .001, q[:, 0], at) - .006; s_ = s0 + (s1 - s0) * np.maximum(rows, 0); G_.append([np.interp(s_, at, c) for c in (q[:, 0], q[:, 1], N[:, 0], N[:, 1])])
    G_ = np.array(G_); G_ = gaussian_filter1d(G_, 2, axis=0, mode='nearest'); P, light = [], []
    for k, t in enumerate(rows):
        pull = 1 - .24 * np.sin(np.pi * t) ** 2 + .10 * (t > .9) * (t - .9) / .1; read = lambda w: [np.interp(w * half * pull, np.degrees(to), G_[:, c, k]) for c in range(4)]; f = folded(u, t * 2.2 + .6, *folds, 2.5) * np.sin(np.pi * np.clip(t * .92 + .04, 0, 1)) ** .4; edge = np.clip((1 - np.abs(u)) / .16, 0, 1); z, r, nz, nr = read(u); high = thick[1] + (thick[0] - thick[1]) * np.sqrt(np.maximum(1 - np.abs(u) ** 2.6, 0)) + f * ease(edge); w = np.linspace(1, -1, m)[1:-1] * .97; zl, rl, ml, mr = read(w); dip = max(-t, 0) / .16; z, zl, r, rl = z - .022 * SIZE * dip ** 1.4, zl - .022 * SIZE * dip ** 1.4, r - .020 * SIZE * np.sin(np.pi / 2 * min(dip * 1.4, 1)), rl - .020 * SIZE * np.sin(np.pi / 2 * min(dip * 1.4, 1)); high = high * (1 - .5 * dip); lean = .10 * (t - .5)
        P.append(place(np.r_[z + nz * high, zl + ml * .001], np.r_[r + nr * high, rl + mr * .001], a0 + lean + np.radians(np.r_[u, w] * half * pull))); light.append(np.r_[lit(tone, f), np.full(m - 2, .5)])
    P = np.stack(P); T = woven(P.shape[:2], False); w = P.shape[1]; e = len(P) * w; P2 = np.r_[P.reshape(-1, 3), P[0].mean(0)[None], P[-1].mean(0)[None]]; l = np.arange(w); T = np.r_[T, np.stack([np.full(w, e), (l + 1) % w, l], 1), np.stack([np.full(w, e + 1), e - w + l, e - w + (l + 1) % w], 1)]; c = np.cross(P2[T[:, 1]] - P2[T[:, 0]], P2[T[:, 2]] - P2[T[:, 0]]); T = T if np.einsum('ij,ij->', P2[T[:, 0]] - P2.mean(0), c) > 0 else T[:, ::-1]; end = P[-1][:n]; side = unit(end[-1] - end[0]); t = np.linspace(.2, 1, 9); z, r, nz, nr = (np.interp(t, rows, G_[15, c]) for c in range(4)); return P2, np.r_[np.concatenate(light), .5, .5], T, dict(under=place(z + nz * .004, r + nr * .004, a0 + .10 * (t - .5)), side=side, out=unit(np.r_[end[n // 2][:2] - line(end[n // 2][2:])[0][:2], 0]))
def outward(P, T): c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); return T if (c * P[T].mean(1)).sum() > 0 and np.einsum('ij,ij->', P[T[:, 0]] - P.mean(0), c) > 0 else T[:, ::-1]
def shade(P, N, tree, rays=40, far=.09):
    """how much of the sky each point sees past everything there"""
    g = np.arange(rays) + .5; ph, th = np.arccos(1 - g / rays), np.pi * (1 + 5 ** .5) * g; D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1); out = np.zeros(len(P))
    for i, (p, n) in enumerate(zip(P, N)): t = unit(np.cross(n, [1., 0, 0] if abs(n[0]) < .8 else [0, 1., 0])); b = np.cross(n, t); o = Vector(p + n * .0015); d = D[:, :1] * t + D[:, 1:2] * b + D[:, 2:] * n; out[i] = sum(D[k, 2] * (tree.ray_cast(o, Vector(d[k]), far)[0] is None) for k in range(rays)) / D[:, 2].sum()
    return out
def head_of(file):
    """the head it goes round, at rest: points, corners, and which of those are his neck's"""
    if HER:
        import base64; raw = lambda q: np.frombuffer(base64.b64decode(q['b']), dict(f4='<f4', u2='<u2', u4='<u4')[q['k']]); P, T, n = [], [], 0
        for p in json.load(open(file))['parts']:
            if p['name'] in ('skin', 'body'): v = raw(p['P']).reshape(-1, 3).astype(float); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); t = raw(p['T']).reshape(-1, 3).astype(int); t = t[((v[t][:, :, 2] > 1.40) & (np.abs(v[t][:, :, 0]) < .10)).all(1)]; P.append(v); T.append(t + n); n += len(v)
        P, T = np.concatenate(P), np.concatenate(T); return P, T, P[T].mean(1)[:, 2] < 1.497
    q = json.load(open(file))[13]; P = np.array(q['P']).reshape(-1, 3) * UNIT; HP = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); HT = np.array(q['I']).reshape(-1, 3); return HP, HT, HP[HT].mean(1)[:, 2] < 1.56
def main(body, fitf, dressed, cut, head, set_, kits, out):
    from worn import Kit; from held import Held
    G = Smith(body, fitf, dressed, cut); z, r = G.z, G.r; HP, HT, low = head_of(head); on = pickle.load(open(set_, 'rb'))
    shirts = {}
    for n, f in kits.items(): h = Held(Kit(f), body, fitf); vs = h.K.a['Lvs']; shirts[n] = h.P, np.concatenate([vs[t + h.K.first[k][0]] for k, t in h.K.T.items()]); skin = h.skin
    plates = [(skin_to(p['P'], p['W'], z['Q'], z['X'], z['H']), p['T']) for ps in on.values() for p in ps if kind(short(p)) in ('chest', 'back', 'yoke') and 'robe-outer' not in p['when'].replace('!robe-outer', '') and 'head-hood' not in p['when'].replace('!head-hood', '')]; pieces, spots = [], {}
    for when, meshes in (('torso-tunic+plain', [shirts['tunic'], shirts['plain']]), ('torso-armour', [shirts['armour'], *plates])):
        R = round_(solid((skin, G.ST), *meshes, (HP, HT[low]))); bare = lies = Lies(R); made = []
        for i, t in enumerate(TURNS): made.append((f'loop{i}', *turn(bare, lies, t), t['soft'])); lies = Lies(np.maximum(R, round_(solid(*[(m[1], m[3]) for m in made]))), (3., 1.5) if i + 1 < len(TURNS) else (1.5, .7))          # (the next lies on this one)
        P, light, T, spots[when] = band(lies, [m[1] for m in made]); made.append(('knot', P, light, T, 0)); all_ = solid((skin, G.ST), *meshes, (HP, HT), *[(m[1], m[3]) for m in made])
        for n, P, light, T, up in made:
            W = tied(P, (skin, None, G.SW), soft=.05); arm = [r.names.index(k) for k in r.names if k.split('.')[0].split('^')[0].split('~')[0] in ('upperarm', 'forearm', 'hand')]
            for i in arm: W[:, r.names.index('chest')] += W[:, i]; W[:, i] = 0
            for s_ in ('clavicle.L', 'clavicle.R'): i = r.names.index(s_); W[:, r.names.index('chest')] += W[:, i] * .5; W[:, i] *= .5
            if n == 'knot': W = np.repeat(W.mean(0)[None], len(W), 0)
            if up: W *= 1 - up; W[:, r.names.index('head')] += up
            ao = shade(P, look.normals(P, T), all_); W = four(W); pieces.append(dict(name=f'jedi__tabard__{n}__neck-scarf', mat='tabard', over=0, hull=False, basic=False, P=G.home(P, W), T=T, N=None, W=W, color=np.repeat((light * (.42 + .58 * ao ** .8))[:, None], 3, 1), inkWide=np.full(len(P), .8), inkBias=np.full(len(P), .5), when=f'neck-scarf&{when}', at=P)); print(when, n, len(P), 'points', len(T), 'triangles; light', np.round(np.quantile(light * (.42 + .58 * ao ** .8), [0, .1, .5, .9, 1]), 2), flush=True)
    chest = np.eye(len(r.names))[r.names.index('chest')][None]; home = lambda v: G.home(np.atleast_2d(v), np.repeat(chest, len(np.atleast_2d(v)), 0))
    for q in spots.values(): at = q['under'][-1]; q.update({n: unit(home(at + .1 * q[n]) - home(at))[0] for n in ('side', 'out')}, under=home(q['under']))          # (as he was modelled, and as his chest carries it)
    pickle.dump(dict(pieces=pieces, knot=spots, under=dict(skin=(skin, G.ST), head=(HP, HT), shirts=shirts, plates=plates)), open(out, 'wb'))
if __name__ == '__main__': b, f, d, c, h, s, t, p, a, o = sys.argv[1:]; main(b, f, d, c, h, s, dict(tunic=t, plain=p, armour=a), o)
