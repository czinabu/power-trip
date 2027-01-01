"""THE SHADOW'S VEIL on her: a dark cloth drawn over her nose and tied behind her head. The man wears today's; hers is cut to her own face, and lies on it as cloth does: taut from the bridge of her nose over her cheekbones to the knot, so that it
spans what is hollow, and loose below her chin, with the folds that pull gives it. It goes with her own face joints, so it moves as she talks. Its two ties are cloth of the game's own (src/player/model/newman/ends.js), let down from the knot.
veil.py <figure.json> <out.json>: { parts: as those of her figure (../head/figure.py), knot: where the ties begin }. Two of it: `over` lies on hair that is swept back, `under` on her skin, beneath a bob or curls."""
import bpy          # (first: Blender's own mathutils)
import base64, json, os, sys; import numpy as np; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '../..', d)) for d in ('motion', 'cloth', 'dress')]; os.environ['WEARER'] = 'her'
from mathutils import Vector; from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates; from scipy.spatial import ConvexHull, cKDTree
from scarf import solid, ways, woven, outward, shade, ridge, ease, wrap; import look
MID = -.050                       # what it is laid round: the middle of her head, so far back (m)
A = np.radians(np.arange(0, 360, 3.)); Z = np.arange(1.455, 1.665, .0025)          # ways round (0 ahead, 90 her left, 180 behind) and heights
WAY = [0, 12, 35, 60, 95, 125, 150, 180]          # its two edges, so far round to either side
TOP = [1.632, 1.627, 1.616, 1.611, 1.596, 1.601, 1.606, 1.608]
LOW = [1.481, 1.488, 1.511, 1.538, 1.557, 1.569, 1.580, 1.584]
CHIN, HANG = 1.548, .22           # from there down it hangs, and leans in so much
GAP, SAG, CLOTH = .0022, .003, .0018          # how far off her it lies, how far it gives into a hollow it spans, how thick it is (m)
ROOM = ((.0062, 0, 21, 1.576, .017), (.0034, 40, 19, 1.586, .021))          # and room for what moves beneath it, her lips and the cheeks beside them: so much (m), so far round and over how far (degrees), at which height and over how much
KNOT = 160.                       # which way the knot is: beside her tail
raw = lambda q: np.frombuffer(base64.b64decode(q['b']), dict(f4='<f4', u2='<u2', u4='<u4', u1='u1')[q['k']]); lab = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1); back = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)
f4 = lambda a: dict(k='f4', b=base64.b64encode(np.ascontiguousarray(a, '<f4').tobytes()).decode()); u4 = lambda a: dict(k='u4', b=base64.b64encode(np.ascontiguousarray(a, '<u4').tobytes()).decode()); u2 = lambda a: dict(k='u2', b=base64.b64encode(np.ascontiguousarray(a, '<u2').tobytes()).decode())
place = lambda a, z, r: np.stack([np.sin(a) * r, MID - np.cos(a) * r, z + 0 * a * r], -1)
def round_(tree, most=.24):
    """how far out from the middle the outermost of it is, at each height each way"""
    D = ways(A); R = np.zeros((len(Z), len(A)))
    for i, z in enumerate(Z):
        for j, d in enumerate(D): o = np.array([0, MID, z]); h = tree.ray_cast(Vector(o + d * most), Vector(-d), most - .005)[0]; R[i, j] = 0 if h is None else np.linalg.norm(np.array(h) - o)
    return R
def taut(R, top):
    """a cloth drawn tight over that: straight across what is hollow, round her and down to her chin; from there it hangs"""
    R = R.copy(); chin = int(np.argmin(np.abs(Z - CHIN)))
    for j in range(len(A)): i = int(np.searchsorted(Z, top[j])) - 1; R[i:, j] = R[i, j]          # (what is above its edge, an ear, is not beneath it)
    q = R.copy()
    for _ in range(3):
        for i in range(len(Z)):
            P = np.c_[np.sin(A) * q[i], -np.cos(A) * q[i]]; h = P[ConvexHull(P).vertices]; h = np.r_[h, h[:1]]; f = np.linspace(0, 1, 40)[:, None]; L = np.concatenate([h[k] * (1 - f) + h[k + 1] * f for k in range(len(h) - 1)]); a = np.arctan2(L[:, 0], -L[:, 1]) % (2 * np.pi); o = np.argsort(a); q[i] = np.maximum(q[i], np.interp(A, a[o], np.hypot(*L[o].T), period=2 * np.pi) - SAG / 3)
        for j in range(len(A)):
            i1 = int(np.searchsorted(Z, top[j])); x, y = Z[chin:i1 + 1], q[chin:i1 + 1, j]; h = [0]
            for k in range(1, len(x)):
                while len(h) > 1 and (y[h[-1]] - y[h[-2]]) * (x[k] - x[h[-2]]) <= (y[k] - y[h[-2]]) * (x[h[-1]] - x[h[-2]]): h.pop()
                h.append(k)
            q[chin:i1 + 1, j] = np.maximum(y, np.interp(x, x[h], y[h]) - SAG / 3)
        q = np.maximum(gaussian_filter(q, (1.2, .8), mode=('nearest', 'wrap')), R)
    front = np.clip((np.cos(A) - .30) / .5, 0, 1); front = ease(front)
    for i in range(chin - 1, -1, -1): q[i] = np.maximum(q[i], (q[chin] - HANG * (Z[chin] - Z[i])) * front)
    return gaussian_filter(q, (1.6, 1.2), mode=('nearest', 'wrap'))
def folds(a, v, z, r):
    """what the pull and its own weight do to it: folds that fan out from beneath her ears, crescents below her chin, gathers toward the knot"""
    d = wrap(np.degrees(a)); s = np.abs(d); m = np.sign(d); x = .132 - np.radians(s) * .078; y = 1.606 - z; far = np.hypot(x, y); th = np.arctan2(y, np.maximum(x, 1e-4)); hung = ease(np.clip(v / .30, 0, 1)); side = ease(np.clip((s - 8) / 26, 0, 1)) * ease(np.clip((112 - s) / 24, 0, 1))
    fan = ridge(th * 7.2 + .9 * np.sin(far * 46 + m * 1.3) + m * .8, 1.7) * np.clip(far / .045, 0, 1) * (1.15 - .35 * np.sin(th * 3 + m)); low = np.clip((CHIN + .004 - z) / .016, 0, 1) * ease(np.clip((62 - s) / 40, 0, 1)); moon = ridge((CHIN - z) / .0185 * 2 * np.pi - (s / 38) ** 2 * 2.6 + .9 * np.sin(d / 17), 1.5)
    tied = ease(np.clip((s - 104) / 30, 0, 1)); pull = ridge(v * 2 * np.pi * 2.3 + .7 * np.sin(d / 13) + m, 1.5); return .0044 * (fan - .34) * hung * side * (1 - .55 * low) + .0034 * (moon - .36) * low + .0021 * (pull - .36) * tied + .0005 * np.sin(d * .31 + v * 9) * np.sin(v * 13 + d * .11) * hung
def made(tree, hides, S, SW, names):
    d = np.abs(wrap(np.degrees(A))); top, low = (gaussian_filter1d(np.interp(d, WAY, e), 1.3, mode='wrap') for e in (TOP, LOW)); R = round_(tree); room = sum(m * np.exp(-((np.abs(wrap(np.degrees(A)))[None] - a) / w) ** 2 - ((Z[:, None] - z) / h) ** 2) for m, a, w, z, h in ROOM); R = R + room; B = taut(R, top); read = lambda M, z, a: map_coordinates(np.c_[M, M[:, :1]], [np.clip((z - Z[0]) / (Z[1] - Z[0]), 0, len(Z) - 1), (a % (2 * np.pi)) / (A[1] - A[0])], order=1)
    n, m = 30, 11; v = np.linspace(0, 1, n) ** .92; aa, vv = np.meshgrid(A, v, indexing='ij'); zz = top[:, None] + (low - top)[:, None] * vv; f = folds(aa, vv, zz, None); hem = np.exp(-((np.minimum(vv, 1 - vv) * (top - low)[:, None]) / .0030) ** 2) * .0009; ro = read(B, zz, aa) + GAP + CLOTH + f + hem; ro = np.maximum(ro, read(R, zz, aa) + CLOTH + .0008)
    vi = np.linspace(1, 0, m + 2)[1:-1]; ai, vj = np.meshgrid(A, vi, indexing='ij'); zi = top[:, None] + (low - top)[:, None] * vj; ri = np.stack([np.interp(vi, v, ro[j]) for j in range(len(A))]) - CLOTH; P = np.concatenate([place(aa, zz, ro), place(ai, zi, ri)], 1); light = np.concatenate([np.clip(1.04 + f * 165 + hem * 170, .5, 1.75), np.full(ri.shape, .5)], 1); T = woven(P.shape[:2], True); P = P.reshape(-1, 3); T = outward(P, T); out = [('veil', P, T, light.ravel())]
    # the knot: a small thing of cloth drawn once round itself
    a0 = np.radians(KNOT); j = int(round(KNOT / 3)); zk = (top[j] + low[j]) / 2; o = place(np.array([a0]), zk, np.array([float(read(B, np.array([zk]), np.array([a0]))[0]) + .0085]))[0]; e, side = ways(np.array([a0]))[0], np.array([np.cos(a0), np.sin(a0), 0.]); side = side if side[0] > 0 else -side; th, ph = np.meshgrid(np.linspace(0, 2 * np.pi, 24, endpoint=False), np.linspace(.02, np.pi - .02, 15), indexing='ij')
    w = 1 + .10 * (ridge(ph * 5 + .8 * np.sin(th), 1.4) - .4) - .13 * np.exp(-((ph - np.pi / 2) / .28) ** 2) * (np.sin(th) > -.2); K = o + side * (np.cos(ph) * .0165 * w)[..., None] + np.array([0, 0, 1.]) * (np.sin(ph) * np.cos(th) * .0125 * w)[..., None] + e * (np.sin(ph) * np.sin(th) * .0095 * w)[..., None]; KT = woven(K.shape[:2], True); KT = KT[((KT % 15).max(1) - (KT % 15).min(1)) < 14]; K = K.reshape(-1, 3); c = np.cross(K[KT[:, 1]] - K[KT[:, 0]], K[KT[:, 2]] - K[KT[:, 0]]); KT = KT if ((K[KT].mean(1) - o) * c).sum() > 0 else KT[:, ::-1]; out.append(('veil knot', K, KT, np.clip(.45 + w.ravel() * .60, .5, 1.5)))
    all_ = solid(hides, *[(q[1], q[2]) for q in out]); seen = lambda n_: names.index(n_); got = []; tree_ = cKDTree(S)
    for name, P, T, li in out:
        N = look.normals(P, T); ao = shade(P, N, all_); W = np.zeros((len(P), len(names)))
        if name == 'veil':          # (it goes with the face beneath it, taken together over a wide patch: a cloth doesn't follow a lip)
            q = P.copy(); q[:, 2] = np.maximum(q[:, 2], CHIN - .004); far, near = tree_.query(q, 160); g = np.exp(-.5 * ((far - far[:, :1]) / .013) ** 2); W = np.einsum('nk,nkj->nj', g / g.sum(1, keepdims=True), SW[near]); go = {'lowL': 'head', 'lowR': 'head', 'lidL': 'head', 'lidR': 'head', 'eyeL': 'head', 'eyeR': 'head', 'browL': 'head', 'browR': 'head', 'neck': 'head', 'chest': 'head', 'clavicle.L': 'head', 'clavicle.R': 'head'}
            for x, y in go.items(): W[:, seen(y)] += W[:, seen(x)]; W[:, seen(x)] = 0
            for x in ('chkL', 'chkR'): W[:, seen('head')] += W[:, seen(x)] * .5; W[:, seen(x)] *= .5
            rows = n + m; G = gaussian_filter(W.reshape(len(A), rows, -1)[:, :n], (1.5, 1.5, 0), mode=('wrap', 'nearest', 'nearest')); inner = np.stack([np.stack([np.interp(vi, v, G[j, :, k]) for k in range(G.shape[2])], 1) for j in range(len(A))]); W = np.concatenate([G, inner], 1).reshape(len(P), -1)
        else: W[:, seen('head')] = 1
        i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); c = li * (.40 + .60 * ao ** .8); got.append((name, P, N, T, np.repeat(c[:, None], 3, 1), i, w))
    return got, dict(at=o, side=side, out=e, low=o[2] - .0125), top, low
def main(file, out):
    D = json.load(open(file)); names = [b['n'] for b in D['bones']]; part = lambda n, w=None: next(p for p in D['parts'] if p['name'] == n and p.get('when') == w); mesh = lambda p: (lab(raw(p['P']).reshape(-1, 3).astype(float)), raw(p['T']).reshape(-1, 3).astype(int)); face, body = part('skin'), part('body'); S, ST = mesh(face); BP, BT = mesh(body); BT = BT[((BP[BT][:, :, 2] > 1.40) & (np.abs(BP[BT][:, :, 0]) < .12)).all(1)]
    SW = np.zeros((len(S), len(names))); np.add.at(SW, (np.arange(len(S))[:, None].repeat(4, 1), raw(face['wi']).reshape(-1, 4).astype(int)), raw(face['w']).reshape(-1, 4)); hair = mesh(part('swept', 'hair=tied')); parts, knots = [], {}
    keep = S[:, 2] > 1.525
    for kind, more in (('over', [hair]), ('under', [])):
        got, knot, top, low = made(solid((S, ST), (BP, BT), *more), (S, ST), S[keep], SW[keep], names); at = back(knot['at']); knots[kind] = dict(under=[at.round(5).tolist(), [at[0].round(5), round(knot['low'], 5), at[2].round(5)]], side=back(knot['side']).round(5).tolist(), out=back(knot['out']).round(5).tolist())
        for name, P, N, T, C, i, w in got: parts.append(dict(name=name, mat='robe', over=dict(noRim=1), P=f4(back(P)), N=f4(back(N)), T=u4(T), C=f4(C), ink=f4(np.full(len(P), .8)), wi=u2(i), w=f4(w), when=f'veil={kind}' + (',knot=yes' if name != 'veil' else ''))); print(kind, name, len(P), 'points', len(T), 'triangles; light', np.round(np.quantile(C[:, 0], [0, .1, .5, .9, 1]), 2), 'goes with', {names[k]: round(float(s), 2) for k, s in enumerate(np.bincount(i.ravel(), w.ravel(), len(names)) / len(P)) if s > .004})
    json.dump(dict(parts=parts, knot=knots), open(out, 'w'))
if __name__ == '__main__': main(*sys.argv[1:3])
