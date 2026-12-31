"""THE HOOD WHEN IT IS DOWN: heavy wool that lies round his neck and on his back in rounds, each hung from one shoulder to the other. Cut as a shape that is one with the robe (robe.py):
a real hood tipped back and left to fall ends up scrunched between his shoulders."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
from sizes import Hz, her
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
MID = np.array([0, her(.02, .006), Hz(1.40)])          # inside his chest: from here his yoke is seen all round, once each way
# s: how far down the yoke it lies, behind him and over his shoulders (metres); w, e: half as wide and half as thick as it is there; h: how far it stands off, up: and is raised; lean: how much lower it hangs on his left; end: where it runs out in front;
# part: from where to where it goes (degrees, 0 behind him, towards his left); swell, at: how much fuller it is here than there
def sized(q, k): return {n: v if n in ('part', 'swell', 'at') else tuple(a * k for a in v) if isinstance(v, tuple) else v * k for n, v in q.items()}
ROUNDS = [sized(q, her(1., .80)) for q in (dict(s=(.030, .020), w=(.036, .024), e=(.016, .013), h=(.022, .012), up=(.026, .010), end=.02, lean=.006),
          dict(s=(.098, .060), w=(.034, .026), e=(.030, .020), h=(.020, .012), lean=.030, swell=.3, at=1.),
          dict(s=(.150, .080), w=(.024, .020), e=(.028, .018), h=(.028, .014), lean=-.016, part=(-140, 40)),
          dict(s=(.200, .122), w=(.048, .032), e=(.040, .022), h=(.022, .012), lean=-.020, swell=.2))]
def yoke(read, step=2.5):
    """how his yoke runs from his neck outward: which way (0 behind him, towards his left), how far down it, the places. read(P): distance from it, inside below nothing"""
    th = np.radians(np.arange(-170, 170.1, step)); el = np.radians(np.arange(62, -44.1, -1.)); rr = np.arange(her(.10, .07), .36, .002); d = np.stack([np.sin(th)[:, None] * np.cos(el), np.cos(th)[:, None] * np.cos(el), np.broadcast_to(np.sin(el), (len(th), len(el)))], -1)
    v = read((MID + d[:, :, None] * rr[:, None]).reshape(-1, 3)).reshape(len(th), len(el), len(rr)); go = (v[..., 1:] > 0) & (v[..., :-1] <= 0); i = np.where(go.any(-1), go.argmax(-1), 0); at = tuple(np.indices(i.shape)) + (i,); a, b = v[..., :-1][at], v[..., 1:][at]; R = np.where(go.any(-1), rr[i] - .002 * a / np.where(b > a, b - a, 1), np.nan)
    for q in R: ok = ~np.isnan(q) & (np.abs(np.gradient(np.nan_to_num(q, nan=9))) < .03); q[:] = np.interp(np.arange(len(el)), np.flatnonzero(ok), q[ok])
    R = gaussian_filter1d(gaussian_filter1d(R, 1.5, axis=0, mode='nearest'), 2., axis=1, mode='nearest'); X = MID + d * R[..., None]; return th, np.c_[np.zeros(len(th)), np.cumsum(np.linalg.norm(np.diff(X, axis=1), axis=2), 1)], X
def rounds(th, s, X, K=ROUNDS):
    """each round as a line of places, which way is across it (down the yoke) and out of it, half its width and its thickness there, and the places on the yoke beneath it"""
    deg = np.degrees(th); t = np.abs(deg); back = np.exp(-(t / 62) ** 2.2); fade = 1 - np.clip((t - 95) / 62, 0, 1) ** 1.3; out = []; mix = lambda v: v[1] + (v[0] - v[1]) * back; on = lambda a: np.stack([[np.interp(q, s[k], X[k, :, c]) for c in range(3)] for k, q in enumerate(a)])
    for q in K:
        at = (mix(q['s']) + q.get('lean', 0) * np.sin(th) * np.exp(-(t / 80) ** 2)) * fade + q.get('end', .03) * (1 - fade); C = on(at); D = unit(gaussian_filter1d(on(at + .012) - on(np.maximum(at - .012, 0)), 1.5, axis=0)); A = unit(np.gradient(gaussian_filter1d(C, 1.5, axis=0), axis=0)); N = unit(np.cross(A, D)); N *= np.sign((N * (C - MID)).sum(1))[:, None]; D2 = unit(np.cross(N, A)); D = D2 * np.sign((D2 * D).sum(1))[:, None]
        a, b = q.get('part', (-999, 999)); part = np.clip((deg - a) / 45, 0, 1) * np.clip((b - deg) / 45, 0, 1); part = part * part * (3 - 2 * part); g = (.25 + .75 * fade) * (.12 + .88 * part) * (1 + q.get('swell', 0) * np.sin(th * 1.5 + q.get('at', 0)))
        foot = C; C = C + N * (mix(q['h']) * g - .010 * (1 - part))[:, None] + np.array([0, 0, 1.]) * (mix(q.get('up', (0, 0))) * fade)[:, None]; out.append((gaussian_filter1d(C, 1., axis=0), D, N, mix(q['w']) * (.5 + .5 * fade), mix(q['e']) * g, foot))
    return out
def finely(a, n=6): i = np.arange(len(a)); f = np.linspace(0, len(a) - 1, (len(a) - 1) * n + 1); return np.stack([np.interp(f, i, a[:, k]) for k in range(a.shape[1])], 1) if a.ndim > 1 else np.interp(f, i, a)
def lying(Q, read, blend, K=ROUNDS, soft=.008, web=.006):
    """how far each place is from the lowered hood, and its uppermost round"""
    R = rounds(*yoke(read), K); out = np.full(len(Q), 9.); near = np.flatnonzero((np.linalg.norm(Q - MID, axis=1) < .42) & (Q[:, 2] > Hz(1.2))); q = Q[near]; d = None
    for C, D, N, w, e, _ in R: C, D, N, w, e = map(finely, (C, D, N, w, e)); j = cKDTree(C).query(q, workers=4)[1]; v = q - C[j]; k = (np.hypot((v * N[j]).sum(1) / e[j], (v * D[j]).sum(1) / w[j]) - 1) * np.minimum(w, e)[j]; d = k if d is None else blend(d, k, soft)
    whole = [r for r, k in zip(R, K) if 'part' not in k]; sheet = lambda A, B, thick: cKDTree(np.concatenate([finely(A, 4) + (finely(B, 4) - finely(A, 4)) * t for t in np.linspace(0, 1, 16)])).query(q, workers=4)[0] - thick
    for a, b in zip(whole[:-1], whole[1:]): A, B = [r[0] - r[2] * (r[4] * .15)[:, None] for r in (a, b)]; d = blend(d, sheet(A, B, web), soft)          # (from one round to the next the cloth goes on, so that no crease between them is too deep to be sewn)
    for r in whole: d = blend(d, sheet(r[0], r[5] - r[2] * .01, .010), soft)          # (and beneath each of them there is no hollow)
    out[near] = d; C, D, N, w, e, foot = R[0]; top = C[:, 2] + np.hypot(w * D[:, 2], e * N[:, 2]); way = np.arctan2(C[:, 0], C[:, 1] - MID[1]); i = np.argsort(way); return out, np.stack([way, np.hypot(C[:, 0], C[:, 1] - MID[1]), top, np.minimum(.6 * (top - foot[:, 2]), .024)])[:, i]
def inside(P, ring):
    """above nothing: where there is no cloth. It goes over the uppermost round and ends a little way down inside it. ring: which way, how far that round is from his neck's middle, how high it stands, how far down inside it the cloth goes"""
    a = np.arctan2(P[:, 0], P[:, 1] - MID[1]); rho, top, deep = [np.interp(a, ring[0], r) for r in ring[1:]]; return np.where(P[:, 2] > Hz(1.44), np.minimum(rho - np.hypot(P[:, 0], P[:, 1] - MID[1]), top - deep - P[:, 2]), -1.)
