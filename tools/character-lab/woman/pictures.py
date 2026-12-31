"""THE TWO PICTURES, READ. sculpt.png is a grey sculpt seen three times (three quarter, front, back; 625 pixels a metre), coloured.png a coloured figure seen three times, used for its side view
(580 pixels a metre). Cut out here: the outline of each figure; and written down here, by eye and in the pictures' own pixels: spots of the body, the middle line, where the legs part.
Both are other artists' work, so the pictures and everything cut out of them stay in the work folder.
WOMAN_WORK=<folder> pictures.py        -> outlines.npz"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from work import at
GREY = dict(g34=(0, 560), gfront=(560, 1160), gback=(1160, 1780)); BACK = 47          # where each figure stands, and the grey behind it
WINDOW = dict(g34=(300, 625., 1169), gfront=(300, 625., 1169), gback=(310, 625., 1169), cside=(135, 580., 1080))          # the views she is shown and measured in: the middle of each in its own pixels, pixels a metre, height
COLOURED = dict(c34=(100, 760), cback=(800, 1340), cside=(1400, 1720))
# name, x, y, how far off it may be
SPOTS = dict(
    g34=[('eye.R', 311, 80, 3), ('eye.L', 344, 81, 3), ('nose', 342, 98, 4), ('ear top.R', 250, 73, 5), ('ear lobe.R', 262, 106, 5), ('notch', 303, 209, 2), ('navel', 331, 427, 2), ('knee.R', 212, 772, 4), ('knee.L', 345, 776, 4),
         ('index tip.R', 92, 590, 4), ('middle tip.R', 84, 596, 4), ('pinky tip.R', 65, 573, 5), ('thumb tip.R', 121, 564, 4), ('index tip.L', 541, 588, 4), ('thumb tip.L', 519, 562, 4)],
    gfront=[('eye.R', 831, 87, 3), ('eye.L', 870, 87, 3), ('nose', 847, 104, 4), ('ear top.L', 919, 82, 4), ('ear lobe.L', 907, 114, 4), ('notch', 862, 217, 2), ('navel', 849, 434, 2), ('knee.R', 792, 780, 4), ('knee.L', 954, 780, 4),
            ('index tip.R', 583, 594, 4), ('thumb tip.R', 611, 570, 4), ('index tip.L', 1130, 600, 4), ('thumb tip.L', 1098, 573, 4)],
    gback=[('ear top.L', 1392, 93, 4), ('ear lobe.L', 1407, 123, 4), ('ear top.R', 1495, 89, 5), ('ear lobe.R', 1487, 121, 5), ('knee back.L', 1350, 795, 10), ('knee back.R', 1510, 797, 10)])
YAW = dict(g34=36, gfront=-15, gback=163)                                              # about how far she is turned in each
# the middle of the body: breastbone, the line down the stomach, the spine. Without it the smooth change slides sideways on the trunk
MIDDLE = dict(gfront=[(847, 338), (848, 360), (849, 385), (850, 405), (849, 434), (847, 470), (863.5, 213)], g34=[(331, 350), (330, 375), (330, 392), (329, 428), (331, 455), (302, 207)],
              gback=[(1430, 188), (1427, 205), (1425, 225), (1424, 250), (1425, 275), (1427, 300), (1430, 330), (1431.5, 350), (1434, 375), (1436, 400), (1436, 420), (1434, 440)])
FORK = dict(gfront=(858, 567), gback=(1206, 571))                                      # where the legs part
# the coloured figure: middle, turn, and what of its outline says nothing about her body (hair, clothes, hands in front of a leg)
SIDE = dict(c34=dict(mid=408, yaw=23, leave=[(0, 2000, 0, 175), (340, 500, 190, 335), (330, 480, 440, 560), (200, 232, 325, 370), (640, 760, 420, 540), (340, 380, 1000, 1060), (490, 560, 985, 1060)]),
            cback=dict(mid=1010, yaw=140, leave=[(0, 2000, 0, 175), (915, 1030, 300, 520), (840, 925, 430, 530), (1115, 1160, 1000, 1060)]),
            cside=dict(mid=1535, yaw=89, leave=[(0, 2000, 0, 165), (1470, 1500, 170, 210), (1555, 1600, 195, 285), (1575, 1650, 985, 1055), (1590, 1720, 415, 540)]))

def grey(im):
    """The three figures of the sculpt without the disc they stand on. -> {name: mask}, {name: the disc's top: middle and half axes}"""
    H, W, _ = im.shape; out, D = {}, {}
    for n, (a, b) in GREY.items():
        g = im[:, a:b]; bg = np.abs(g - BACK).max(2) <= 5; lo = g[1085:1112].reshape(-1, 3); v, c = np.unique(lo, axis=0, return_counts=True); o = np.argsort(-c); col = v[o[0]] if abs(v[o[0]] - BACK).max() > 8 else v[o[1]]
        disc = (np.abs(g - col).max(2) <= 2) & (np.arange(H)[:, None] > 1040); disc = ndi.binary_opening(disc, iterations=1); ys, xs = np.nonzero(disc); rows = [(y, xs[ys == y].min(), xs[ys == y].max()) for y in range(1040, 1165) if (ys == y).sum() > 12]
        pts = np.array([(l, y) for y, l, r in rows] + [(r, y) for y, l, r in rows], float); m0, s0 = pts.mean(0), pts.std(0); u = (pts - m0) / s0; k = np.ones(len(u), bool)       # an ellipse through the ends of the disc's rows
        for _ in range(6): q = np.linalg.lstsq(np.c_[u[k, 0] ** 2, u[k, 1] ** 2, u[k]], np.ones(k.sum()), rcond=None)[0]; e = np.c_[u[:, 0] ** 2, u[:, 1] ** 2, u] @ q - 1; k = abs(e) < max(.02, 1.5 * np.median(abs(e)))
        A, B, C, E = q; cx, cy = -C / 2 / A, -E / 2 / B; r = 1 + A * cx * cx + B * cy * cy; rx, ry = np.sqrt(r / A) * s0[0], np.sqrt(r / B) * s0[1]; cx, cy = cx * s0[0] + m0[0], cy * s0[1] + m0[1]; D[n] = (cx + a, cy, rx, ry)
        yy, xx = np.mgrid[0:H, 0:b - a]; ell = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2; fg = ~bg; near = (np.abs(g - col).max(2) <= 4) & (yy > 1040); fg &= ~near; fg &= ~((yy > cy) & (ell > .97)); fg &= ~((yy <= cy) & (ell < 1.03) & (ell > .90) & (abs(xx - cx) > rx * .62))     # the disc's rim and its far edge
        fg &= ~((yy > cy - ry - 2.5) & (yy < cy - ry + 3) & (ndi.uniform_filter((~bg & ~near).astype(float), (9, 1)) < .72))
        fg = ndi.binary_closing(ndi.binary_opening(fg, iterations=1), iterations=1); out[n] = filled(fg, 120); y, x = np.nonzero(out[n]); print(n, 'x', x.min() + a, x.max() + a, 'y', y.min(), y.max(), 'disc', np.round(D[n], 1))
    return out, D

def filled(m, small):
    """The biggest piece, its small holes closed."""
    l, n = ndi.label(m); m = l == 1 + np.argmax(ndi.sum(m, l, range(1, n + 1))); h, n = ndi.label(ndi.binary_fill_holes(m) & ~m)
    for i in range(1, n + 1):
        if (h == i).sum() < small: m = m | (h == i)
    return m

def coloured(im):
    """The three coloured figures on white. Their clothes are white too: there only the faint edge tells them from the paper."""
    d = 255 - im.min(2); H, W = d.shape; skin, soft = d > 50, ndi.gaussian_filter(d, 1.0) > 9; yy, xx = np.mgrid[0:H, 0:W]; box = np.zeros((H, W), bool)
    for x0, x1, y0, y1 in ((318, 500, 250, 335), (300, 510, 425, 560), (918, 1090, 295, 345), (910, 1105, 428, 565), (1468, 1615, 255, 335), (1465, 1605, 425, 520)): box |= (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
    m = ndi.binary_closing(skin | (soft & box), iterations=2); return {n: ndi.binary_opening(filled(m[:, a:b], 400), iterations=1) for n, (a, b) in COLOURED.items()}

if __name__ == '__main__':
    M, D = grey(np.asarray(Image.open(at('sculpt.png')).convert('RGB')).astype(int)); M |= coloured(np.asarray(Image.open(at('coloured.png')).convert('RGB')).astype(float))
    notes = dict(views=[dict(name=n, x0=a, disc=list(map(float, D[n])), spots=SPOTS[n], yaw=YAW[n], middle=MIDDLE[n], fork=FORK.get(n)) for n, (a, _) in GREY.items()], side=[dict(name=n, x0=COLOURED[n][0], **q) for n, q in SIDE.items()])
    np.savez(at('outlines.npz'), notes=json.dumps(notes), **M)
