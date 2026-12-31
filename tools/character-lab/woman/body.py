"""HER, PUT TOGETHER: the smooth body the fit gave her, the muscles, the volumes read from the light, the shapes drawn on her. And a look at her beside the sculpt, through the picture's own
camera and in its own light, always in shorts and top.
WOMAN_WORK=<folder> body.py <out.jpg> [x0 y0 x1 y1 zoom]        that part of the sculpt's picture (all three figures without it), the picture beside or above, her beside or below"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import her, fit, plain, clay, sportswear
from her import D
from work import at, read, recipe
from clay import GREY, TALL

class Body:
    """Her at the finest level (677 thousand points), in the modelling pose. x: a setting of fit.py, which says how the pictures' cameras stand and how she does."""
    def __init__(s, settled=False):
        import pose
        G, Z = np.load(at('muscle.npz')), np.load(at('her.npz')); J = {n: np.array(p) for n, p in read(at('her_joints.json')).items()}; s.r = recipe(); s.Z, s.Q, s.U, s.J = Z, her.quads(Z['Q3']), Z['U3'], J
        s.P1, s.N, s.R, s.his, s.W, s.A = G['P1'], G['N'], G['R'], G['his'], G['W'].astype(float), dict(zip(json.loads(str(G['names'])), G['A']))
        y, z = J['ankle'][1:]; foot = s.A['foot'] * np.clip((Z['P3'][:, 1] - y + .065) / .04, 0, 1); up = her.ramp(Z['P3'][:, 2], z - .035, z - .005); s.A |= dict(heel=foot * (1 - up), ankle=foot * up)          # two areas he has no use for
        s.B = pose.bones(J); s.i = {b[0]: n for n, b in enumerate(s.B)}; s.top, s.shorts = sportswear.fields(s.U, s.W, s.i); far = s.W[:, [j for n, j in s.i.items() if n.split('.')[0].rstrip('123') in ('head', 'neck', 'forearm', 'hand', 'thumb') + her.FINGERS]].sum(1) > .5
        s.under = np.where(far, -.05, np.maximum(s.top, s.shorts)); s.cloth = ((s.under > 0)[s.Q].mean(1) > .5).astype(float); s.light = np.array(s.r['light']); s.picture = np.asarray(Image.open(at('sculpt.png')).convert('RGB')).astype(float); s.views, s.side = fit.load(); s.v = {v.name: (k, v) for k, v in enumerate(s.views)}
        z = np.load(at('settled.npz' if settled else 'fit.npz')); s.k = 1. if settled else float(Z['k']); s.set(z['x']); s.gx = z['gx']            # k: she was made this much larger after the fit, to be 1.75 m; the settled cameras know that already
    def set(s, x): s.x = x; s.st = s.stance(x)
    def stance(s, x): k = 5 * len(s.views) + 4; return fit.stance(dict(zip([p[0] for p in fit.POSE], x[k:k + len(fit.POSE)])))
    def skin(s):
        """The finished skin, still in the modelling pose, and how far it lies off the smooth body."""
        r = s.r; share = sum(s.A[a] * v for a, v in r['share'].items()); swell = sum(m * t for m, t in zip(r['mix'], s.his)) * share + sum(s.R[j] * sum(s.A[a] * v[j] for a, v in r['own'].items()) for j in range(3))
        own, bare = [np.load(at(n)) if os.path.exists(at(n)) else np.zeros(len(s.P1)) for n in ('own.npy', 'bare.npy')]; swell = swell * (1 - bare) - bare * sum(s.R) + np.load(at('volume.npz'))['D']; P = s.P1 + s.N * swell[:, None]
        if bare.any(): P = plain.eased(P, s.Q, bare, .008, 1)
        return P + s.N * own[:, None], swell + own
    def stood(s, P, st=None): S = her.moved(P, s.W, s.B, *her.stand(s.B, st or s.st)); S[:, 2] -= S[:, 2].min(); return S / s.k
    def seen(s, P):
        """P as the pictures' cameras see it: v -> x across and z up in metres of the sculpt's picture, y away from the lens"""
        S = s.stood(P)
        def one(v): cam = s.x[s.v[v.name][0] * 5:][:5]; uv = fit.seen(S, cam, s.x[5 * len(s.views)], v.mid); return np.stack([uv[:, 0] / GREY, S[:, 0] * np.sin(D(cam[0])) + S[:, 1] * np.cos(D(cam[0])), (TALL - uv[:, 1]) / GREY], 1)
        return one
    def like(s, P, box=None, zoom=1.):
        """Her where the sculpt stands in its picture. box: a part of it, in its pixels"""
        see = s.seen(P); out = Image.new('RGB', (1780, TALL), (47, 47, 47))
        for v in s.views:
            x0, x1 = v.x0, v.x0 + v.mask.shape[1]; a = box or (x0, 0, x1, TALL)
            if box and not x0 - 20 <= box[0] < x1: continue
            X = see(v); e = X[s.Q[:, 0]][:, [0, 2]] * GREY; near = (e[:, 0] > a[0] - 20) & (e[:, 0] < a[2] + 20) & (TALL - e[:, 1] > a[1] - 20) & (TALL - e[:, 1] < a[3] + 20); N, I = clay.drawn(X, s.Q[near], (a[0] / GREY, a[2] / GREY, (TALL - a[3]) / GREY, (TALL - a[1]) / GREY), GREY * zoom); q = Image.fromarray(clay.shaded(N, I, s.light, s.cloth[near]))
            if box: return q
            out.paste(q, (x0, 0))
        return out

if __name__ == '__main__':
    out, box = sys.argv[1], tuple(map(int, sys.argv[2:6])); h = Body(); a = h.like(h.skin()[0], box or None, float(sys.argv[6]) if box else 1.); r = Image.open(at('sculpt.png')).convert('RGB'); r = r.crop(box).resize(a.size, Image.LANCZOS) if box else r
    s = Image.new('RGB', (a.width * 2 + 6, a.height) if box else (a.width, a.height * 2), (120, 120, 120)); s.paste(r, (0, 0)); s.paste(a, (a.width + 6, 0) if box else (0, a.height)); s.save(out, quality=92)
