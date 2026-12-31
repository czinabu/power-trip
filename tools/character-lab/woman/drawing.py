"""THE FINE FORM, DRAWN ON HER. Collarbones, neck, navel, spine, shoulder blades, elbows, knees, heel cords: each is a shape of our own, set down where the sculpt has its like and laid on her
skin through the picture's own camera, on both sides of her. Nothing is taken from the sculpt but where a thing is and how strong it may be. The shapes stand in the recipe ("shapes"):
  pic    the figure it is drawn on (gfront | g34 | gback), pts in the picture's pixels, mm how far out of the skin (below 0: in), soft how wide it fades out, mm along the skin
  line   r: half width of its flat part, mm; taper: which part of either end fades; lop: so many times softer on the left and on the right of the line as it is drawn
  area   a closed outline, edge: how softly it rises at each of its points; spot: one point; plain: here her own relief gives way first (a knee drawn over the scan's knee would be two)
  both   false: in the middle of her, not to be mirrored
Two things that were learned: the picture's light comes from beside the lens, the studio's from high up and harder, so look at every shape in both; and a bone under the skin is a broad round bar,
drawn narrow it reads as a scratch.
WOMAN_WORK=<folder> drawing.py        settled.npz and the recipe -> own.npy (metres out of the skin), bare.npy (where her own relief gives way)"""
import os, sys, time
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body, clay, her
import anatomy                                       # the man's: her.py knows where
from clay import GREY, TALL
from her import ramp
from work import at
FINE = 2                                             # the picture is drawn twice as fine as it is to find the skin under a pixel

class Drawing:
    def __init__(s, h):
        s.h = h; see = h.seen(h.P1); s.v = {}; s.near = cKDTree(h.P1); s.across = cKDTree(h.U).query(h.U * [-1, 1, 1], workers=4)[1]
        for v in h.views: X = see(v); I = clay.drawn(X, h.Q, (v.x0 / GREY, (v.x0 + v.mask.shape[1]) / GREY, 0, TALL / GREY), GREY * FINE)[1]; s.v[v.name] = np.stack([X[:, 0] * GREY, TALL - X[:, 2] * GREY], 1), I, v.x0, ramp(-her.Skin(X, h.Q).normals(X)[:, 1], .02, .30)
    def on(s, pic, pts):
        """Pixels of the picture -> places on her skin; where a pixel misses her, the nearest skin that is seen."""
        uv, I, x0, _ = s.v[pic]; Q, P = s.h.Q, s.h.P1; H, W = I.shape; out = []
        for u, v in pts:
            a, b = int((u - x0) * FINE), int(v * FINE); f = I[min(max(b, 0), H - 1), min(max(a, 0), W - 1)]
            if not f: y, x = max(b - 24, 0), max(a - 24, 0); w = np.argwhere(I[y:b + 24, x:a + 24]); w = w[(((w + [y, x] - [b, a]) ** 2).sum(1)).argmin()] + [y, x]; f = I[w[0], w[1]]
            k = 1 / (1e-3 + ((uv[Q[f - 1]] - [u, v]) ** 2).sum(1)); out.append((P[Q[f - 1]] * k[:, None]).sum(0) / k.sum())
        return np.array(out)
    def area(s, q):
        """-> the points it touches, how much each has of it"""
        P = s.h.P1; g = anatomy.curve(np.array(q['pts'], float), np.array(q.get('edge', [q['soft']] * len(q['pts'])), float) / 1000, True); e, g = g[:, 2], g[:, :2]; B = s.on(q['pic'], g); far = e.max() * 2; near = np.flatnonzero(((P > B.min(0) - far) & (P < B.max(0) + far)).all(1)); d, j = cKDTree(B).query(P[near]); uv, _, _, faces = s.v[q['pic']]
        return near, anatomy.full(np.where(anatomy.inside(g, uv[near]), 1, -1) * d / e[j]) * faces[near]
    def line(s, q):
        P = s.h.P1; p = np.array(q['pts'], float); soft, r, lop = q['soft'] / 1000, q.get('r', 0) / 1000, q.get('lop', [1, 1]); g = p if len(p) == 1 else dense(anatomy.curve(p, np.zeros(len(p)), False)[:, :2]); B = even(s.on(q['pic'], g)); near = np.unique(np.concatenate(s.near.query_ball_point(B[::3] if len(B) > 9 else B, r + 3.2 * soft * max(lop)))).astype(int); d, j = cKDTree(B).query(P[near]); w = soft
        if 'lop' in q and len(g) > 1: e = np.gradient(g, axis=0); e /= np.linalg.norm(e, axis=1)[:, None]; uv = s.v[q['pic']][0][near]; w = soft * np.where(e[j, 0] * (uv[:, 1] - g[j, 1]) - e[j, 1] * (uv[:, 0] - g[j, 0]) < 0, *lop)
        k = np.exp(-.5 * (np.maximum(d - r, 0) / w) ** 2)
        if len(B) > 1:
            f = j / (len(B) - 1); least = min(.5, 1.1 * soft * sum(lop) / np.linalg.norm(np.diff(B, axis=0), axis=1).sum())                 # no end is cut off shorter than the line is soft
            for t, a in zip((f, 1 - f), q.get('taper', [.25, .25])): k = k * ramp(t, -.02, max(a, least)) if a else k
        return near, k
    def draw(s, shapes):
        """-> how far the skin moves out, where her own relief gives way"""
        out, bare = np.zeros(len(s.h.P1)), np.zeros(len(s.h.P1))
        for q in shapes:
            near, k = (s.area if q['kind'] == 'area' else s.line)(q); t = np.zeros(len(out)); t[near] = k; t = np.maximum(t, t[s.across]) if q.get('both', True) else t
            if q['kind'] == 'plain': bare = np.maximum(bare, t)
            else: out += t * q['mm'] / 1000
        return out, bare

def dense(g, step=.35):
    """The same line with a point every third of a pixel."""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))]; t = np.linspace(0, d[-1], max(4, int(d[-1] / step))); return np.stack([np.interp(t, d, g[:, i]) for i in (0, 1)], 1)

def even(B, reach=.003):
    """The line on the skin without the small steps of the net."""
    if len(B) < 4: return B
    w = reach / max(1e-6, np.median(np.linalg.norm(np.diff(B, axis=0), axis=1))); t = np.linspace(0, 1, len(B))[:, None]; line = B[0] * (1 - t) + B[-1] * t; return line + gaussian_filter1d(B - line, min(w, len(B) / 6), axis=0, mode='nearest')

if __name__ == '__main__':
    t = time.time(); h = body.Body(settled=True); own, bare = Drawing(h).draw(h.r['shapes']); own = her.Skin(h.P1, h.Q).blur(own, .002, 1); np.save(at('own.npy'), own); np.save(at('bare.npy'), bare); print(len(h.r['shapes']), 'shapes, from', round(1000 * own.min(), 1), 'to', round(1000 * own.max(), 1), 'mm', round(time.time() - t, 1), 's')
