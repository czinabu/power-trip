"""Proportions read off a front and a side silhouette, the same way for the reference and for every candidate.
Heights are shares of the man's height, measured up from the floor; sizes are shares of his height too."""
import warnings
import numpy as np
warnings.filterwarnings('ignore', 'Mean of empty slice')
from PIL import Image

def runs(row, least=3):
    e = np.flatnonzero(np.diff(np.r_[0, row.astype(int), 0])); return [(a, b) for a, b in zip(e[::2], e[1::2]) if b - a >= least]

class Shape:
    def __init__(s, mask, top=None, floor=None, mid=None):
        s.m = mask; ys = np.flatnonzero(mask.any(1)); s.top = ys[0] if top is None else top; s.floor = ys[-1] + 1 if floor is None else floor
        s.H = s.floor - s.top; s.mid = mid if mid is not None else s.centre()
    def centre(s):
        r = [np.mean(runs(s.m[int(s.floor - h * s.H)])[0]) for h in (.93, .95, .97)]; return float(np.mean(r))
    def at(s, h): return runs(s.m[int(round(s.floor - h * s.H))])
    def whole(s, h): r = s.at(h); return (r[-1][1] - r[0][0]) / s.H
    def trunk(s, h):
        for a, b in s.at(h):
            if a <= s.mid <= b: return (b - a) / s.H
        return np.nan
    def limb(s, h, k):                      # k: 'arm' the outermost runs, 'leg' the runs either side of the middle; both sides averaged
        r = s.at(h)
        if k == 'arm': r = [r[0], r[-1]] if len(r) >= 3 else []
        else:                               # the nearest thing as wide as a leg on either side; a hand beside the thigh is neither
            r = [x for x in r if x[1] - x[0] > .025 * s.H]; r = [min(q, key=lambda x: abs(np.mean(x) - s.mid)) for q in ([x for x in r if x[1] <= s.mid], [x for x in r if x[0] >= s.mid]) if q]
        return (np.mean([(b - a) for a, b in r]) / s.H, np.mean([abs((a + b) / 2 - s.mid) for a, b in r]) / s.H) if r else (np.nan, np.nan)

def front(s):
    hs = np.arange(.03, .99, .0025); T = np.array([s.trunk(h) for h in hs]); W = np.array([s.whole(h) if s.at(h) else np.nan for h in hs]); n = np.array([len(s.at(h)) for h in hs])
    A = np.array([s.limb(h, 'arm') for h in hs]); L = np.array([s.limb(h, 'leg') for h in hs]); band = lambda a, b: (hs >= a) & (hs <= b); o = {}
    split = hs[band(.55, .80) & (n >= 3)].max(); o['armpit gap opens at'] = split          # highest place where daylight shows between arm and side
    o['neck width'] = np.nanmin(T[band(.82, .90)])
    o['shoulder width'] = np.nanmax(W[band(.765, .80)])                                    # across the deltoids
    o['chest width'] = T[band(.50, .80) & (hs <= split - .01)][-1]                         # just under the armpits
    w = band(.54, .68); i = np.nanargmin(np.where(w, T, np.nan)); o['waist width'], o['waist height'] = T[i], hs[i]
    o['hip width'] = np.nanmax(T[band(.47, .54)])
    tilt = lambda b: np.cos(np.arctan(np.polyfit(hs[b & ~np.isnan(A[:, 1])], A[b & ~np.isnan(A[:, 1]), 1], 1)[0])) if (b & ~np.isnan(A[:, 1])).sum() > 3 else np.nan
    up, fo = band(.64, .72), band(.52, .62); o['upper arm thickness'] = np.nanmean(A[up, 0]) * tilt(up); o['forearm thickness'] = np.nanmax(A[fo, 0]) * tilt(fo)
    o['wrist thickness'] = np.nanmin(A[band(.47, .54), 0])
    o['thigh thickness'] = np.nanmean(L[band(.38, .42), 0]); o['knee thickness'] = np.nanmin(L[band(.26, .33), 0]); o['calf thickness'] = np.nanmax(L[band(.16, .26), 0]); o['ankle thickness'] = np.nanmin(L[band(.045, .12), 0])
    s.lines = dict(arm=[(round(h, 3), round(A[np.argmin(abs(hs - h)), 1], 3)) for h in (.72, .68, .64, .60, .56, .52, .48, .44)], leg=[(round(h, 3), round(L[np.argmin(abs(hs - h)), 1], 3)) for h in (.42, .36, .30, .24, .18, .12, .08)])
    return o

def side(s):
    o = {}; d = lambda h: s.whole(h)
    o['chest depth'] = max(d(h) for h in np.arange(.70, .76, .005)); o['waist depth'] = min(d(h) for h in np.arange(.58, .64, .005))
    o['hip depth'] = max(d(h) for h in np.arange(.48, .53, .005)); o['thigh depth'] = d(.40); o['knee depth'] = d(.285); o['calf depth'] = max(d(h) for h in np.arange(.16, .26, .005)); o['ankle depth'] = min(d(h) for h in np.arange(.06, .12, .005))
    return o

FRONT = dict(shoulders=(.80, .785, .77, .75, .73, .71), neck=(.87, .855, .84, .825), trunk=(.675, .65, .62, .59, .565, .54, .51, .485), arm=(.68, .67, .66, .64, .62, .60, .58, .56, .54, .53, .52, .51), leg=(.42, .39, .36, .33, .30, .28, .25, .22, .19, .16, .13, .10, .08))
SIDE = (.82, .80, .77, .74, .71, .56, .53, .50, .47, .44, .40, .36, .32, .285, .25, .22, .19, .16, .12, .09)      # not .59 to .68: there the reference's far elbow shows behind his back
AHEAD = (.80, .77, .74, .72, .70, .68, .66, .64, .62, .60, .58, .56, .44, .42, .40, .38, .36, .34, .32, .30, .28, .26, .24, .22, .20, .18, .16, .14, .12, .10)
def outline(f, d, faces=-1):
    """The outline as many widths and depths, for solving: f a front (or back) shape, d a side one that faces left (-1) or right (1)."""
    o = {}
    for k in ('shoulders', 'neck'): o |= {f'{k} {h}': f.whole(h) for h in FRONT[k]}
    o |= {f'trunk {h}': f.trunk(h) for h in FRONT['trunk']}; o |= {f'leg {h}': f.limb(h, 'leg')[0] for h in FRONT['leg']}; o |= {f'legs apart {h}': f.limb(h, 'leg')[1] for h in (.39, .36, .33, .30)}
    a = np.array([f.limb(h, 'arm') for h in FRONT['arm']]); t = np.cos(np.arctan(np.gradient(a[:, 1], FRONT['arm']))); o |= {f'arm {h}': w * c for h, w, c in zip(FRONT['arm'], a[:, 0], t)}
    c = np.mean([(q[0][0] + q[-1][1]) / 2 for q in (d.at(h) for h in (.50, .52, .54))])          # how far his front stands before the middle of his hips
    o |= {f'front {h}': (c - d.at(h)[0][0] if faces < 0 else d.at(h)[-1][1] - c) / d.H for h in AHEAD}
    return o | {f'depth {h}': d.whole(h) for h in SIDE}

def load(png): return np.asarray(Image.open(png).convert('L')) > 127

def silhouette(P, F, view, px=1000, H=None):
    """A body's shape seen straight on, without a render. view: front, back, side_l (his left side), side_r. Returns a Shape."""
    from PIL import ImageDraw
    H = H or np.ptp(P[:, 2]); k = px / H; u = dict(front=P[:, 0], back=-P[:, 0], side_l=P[:, 1], side_r=-P[:, 1])[view] * k + 500
    v = (P[:, 2].max() - P[:, 2]) * k; im = Image.new('L', (1000, px + 2)); d = ImageDraw.Draw(im); q = np.stack([u, v], 1)
    for f in F: d.polygon([tuple(q[i]) for i in f], fill=255, outline=255)
    return Shape(np.asarray(im) > 127)
