"""HOW CLOSE SHE IS. Her outline and the pictures', both through the pictures' own cameras in the pictures' own stance: how much of the area agrees, and the same 27 sizes the man was measured by,
as shares of the height. Sizes are taken from her skin alone, as numbers.
WOMAN_WORK=<folder> sizes.py <measurements.md>        settled.npz, as-*.npz -> overlap.npz (both outlines, for the sheets) and the table"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body, drawing, fit, her
import measure                                       # the man's
from pictures import WINDOW
from scipy import ndimage as ndi
from work import NAME, at

def filled(name, w, h, only=None):
    """Her shape on the picture's own pixels. only: the parts it is made of (all but the eyes without it)"""
    half, ppm, _ = WINDOW[name]; z = np.load(at(f'as-{name}.npz')); k = 3; a = np.zeros((h * k, w * k), 'uint8')
    for i, n in enumerate(json.loads(str(z['parts']))):
        if n.startswith('eye') or only and n not in only: continue
        P, F = z[f'P{i}'], z[f'F{i}'].astype(int); q = np.stack([(P[:, 0] * ppm + half + .5) * k - .5, (h / 2 - (P[:, 2] - .945) * ppm + .5) * k - .5], 1); C = q[F if F.shape[1] == 3 else her.quads(F)]; im = Image.fromarray(a); d = ImageDraw.Draw(im)
        [d.polygon(c, fill=255) for c in C[np.abs(np.diff(C, axis=1)).max((1, 2)) > .3].reshape(-1, C.shape[1] * 2).tolist()]; a = np.asarray(im).copy(); u = np.clip(np.round(q).astype(int), 0, [w * k - 1, h * k - 1]); a[u[:, 1], u[:, 0]] = 255
    return (a > 127).reshape(h, k, w, k).mean((1, 3)) > .5

def across(m, c, d, reach):
    """Width of a limb through c, across the way d it runs: steps out both ways until daylight."""
    d = np.array(d, float) / np.hypot(*d); n = np.array([-d[1], d[0]]); out = 0
    for s in (1, -1): q = np.array(c) + s * n * np.arange(0, reach, .25)[:, None]; on = m[np.clip(q[:, 1].round().astype(int), 0, m.shape[0] - 1), np.clip(q[:, 0].round().astype(int), 0, m.shape[1] - 1)]; out += np.argmin(on) * .25 if not on.all() else reach
    return out

def piece(m): l, _ = ndi.label(m); s = np.bincount(l.ravel()); s[0] = 0; return l == s.argmax()
def ends(m): y = np.flatnonzero(m.any(1)); return y[0], y[-1] + 1

class Seen:
    """One view: the picture's outline and hers, and where her joints lie in it."""
    def __init__(s, h, P, x, views, name):
        i = [v.name for v in views].index(name); v = views[i]; R, X = her.stand(h.B, h.stance(x)); lo = np.array([0, 0, her.moved(P, h.W, h.B, R, X)[:, 2].min()]); px = lambda p: fit.seen(np.atleast_2d(p - lo), x[i * 5:i * 5 + 5], x[5 * len(views)], v.mid)[0] - [v.x0, 0]
        s.both = piece(v.mask), piece(filled(name, v.mask.shape[1], v.mask.shape[0], ['skin'])); s.J = {n: px(np.array(X[n])) for n in X}; s.T = {n: px(R[n] @ (np.array(t, float) - np.array(b, float)) + X[n]) for n, b, t, _ in h.B}

def front(v):
    """The sizes seen from the front or the back: name -> (picture, her)"""
    (r, o), J, T = v.both, v.J, v.T; top, floor = ends(r); H = floor - top; sides = ('.L', '.R'); a, b = (measure.front(measure.Shape(m, top, floor)) for m in (r, o)); res = {k: (a[k], b[k]) for k in ('armpit gap opens at', 'neck width', 'shoulder width', 'chest width', 'waist width', 'waist height', 'hip width')}
    def limb(bone, lo, hi, how, reach): return tuple(float(np.mean([how([across(m, J[bone + s] + (T[bone + s] - J[bone + s]) * t, T[bone + s] - J[bone + s], reach) for t in np.arange(lo, hi + .001, .025)]) for s in sides])) / H for m in (r, o))
    for n, q in {'upper arm': ('upperarm', .5, .8, np.mean, 60), 'forearm': ('forearm', .12, .45, np.max, 60), 'wrist': ('forearm', .86, 1., np.min, 40), 'thigh': ('thigh', .42, .62, np.mean, 90), 'knee': ('shin', -.04, .08, np.min, 70), 'calf': ('shin', .15, .5, np.max, 70), 'ankle': ('shin', .78, .95, np.min, 50)}.items(): res[n + ' thickness'] = limb(*q)
    def fork(m): x = int(round(np.mean([J['thigh.L'][0], J['thigh.R'][0]]))); y = int(top + .35 * H); return (floor - y - np.flatnonzero((~m[y:int(top + .62 * H), x - 45:x + 45]).sum(1) >= 3)[0]) / H
    def tip(m, s): a = J['hand' + s]; d = (T['middle3' + s] - a) / np.linalg.norm(T['middle3' + s] - a); p = np.argwhere(m)[:, ::-1] - a; u = p @ d; return u[(abs(p @ np.array([-d[1], d[0]])) < 30) & (u < 130) & (u > 0)].max()          # from the wrist on to the last of the hand
    arm = lambda s: np.linalg.norm(J['forearm' + s] - J['upperarm' + s]) + np.linalg.norm(J['hand' + s] - J['forearm' + s]); res['leg length'] = fork(r), fork(o); res['hand length'] = tuple(np.mean([tip(m, s) for s in sides]) / H for m in (r, o)); res['arm length'] = tuple(np.mean([arm(s) + tip(m, s) for s in sides]) / H for m in (r, o)); return res

def side(v):
    (r, o), J = v.both, v.J; top, floor = ends(o); H = floor - top; S = [measure.Shape(m, top, floor) for m in (r, o)]; knee = (floor - J['shin.L'][1]) / H; at_ = lambda a, b, how: tuple(how([q.whole(k) for k in np.arange(a, b, .0025)]) for q in S)          # the picture's hair hides the top of its head, so hers says how tall it is
    res = {n + ' depth': at_(*q) for n, q in dict(chest=(.725, .755, np.max), waist=(.645, .69, np.min), hip=(.47, .505, np.max), thigh=(.39, .41, np.mean), knee=(knee - .01, knee + .01, np.mean), calf=(.18, .25, np.max), ankle=(.08, .13, np.min)).items()}
    res['foot length'] = tuple(np.ptp(np.flatnonzero(m[int(floor - .055 * H):floor].any(0))) / H for m in (r, o)); return res

def places(h, P, v):
    """Heights of single places read off the sculpt, and where the same spots of her skin lie when she stands under it; and the head, down to the jaw's corner in the three quarter view."""
    top, floor = ends(v['gfront'].both[0]); H = floor - top; d = drawing.Drawing(h); see = h.seen(P)(h.v['gfront'][1]); out = {}
    for n, p in dict(pit=(863.6, 213), navel=(849, 434), knee=(794, 780)).items(): i = d.near.query(d.on('gfront', [p]))[1][0]; out[n] = (floor - p[1]) / H, (floor - (1169 - see[i, 2] * 625)) / H
    def head(m): e = np.array([np.flatnonzero(m[y, :360])[-1] for y in range(100, 175)]); t, f = ends(m); return (103 + int(np.argmin(np.convolve(e, [1, 1, 1, 0, -1, -1, -1], 'valid'))) - t) / (f - t)
    out['head height'] = tuple(head(m) for m in (h.v['g34'][1].mask, v['g34'].both[1])); return out

if __name__ == '__main__':
    h = body.Body(settled=True); P = h.skin()[0]; both = {}
    for v in h.views + h.side:
        if v.name in WINDOW: r, o = v.mask, filled(v.name, v.mask.shape[1], v.mask.shape[0]); both |= {v.name + '_r': r, v.name + '_o': o}; print(v.name, 'agrees', round((r & o).sum() / (r | o).sum(), 4))
    np.savez(at('overlap.npz'), **both); V = {n: Seen(h, P, *((h.gx, h.side) if n == 'cside' else (h.x, h.views)), n) for n in WINDOW}; f, b, s, p = front(V['gfront']), front(V['gback']), side(V['cside']), places(h, P, V); R = []
    def pair(n): R.append((n, 50 * (f[n][0] + b[n][0]), 50 * abs(f[n][0] - b[n][0]) + .3, 50 * (f[n][1] + b[n][1])))          # front and back averaged; how far they differ is how well a picture can be read
    def one(n, q, e): R.append((n, 100 * q[0], e, 100 * q[1]))
    for n in ('armpit gap opens at', 'neck width', 'shoulder width', 'chest width', 'waist width', 'waist height', 'hip width', 'upper arm thickness', 'forearm thickness', 'wrist thickness', 'thigh thickness', 'knee thickness', 'calf thickness', 'ankle thickness'): pair(n)
    for n in ('chest', 'waist', 'hip', 'thigh', 'knee', 'calf', 'ankle'): one(n + ' depth', s[n + ' depth'], .5)
    one('head height', p['head height'], .4); pair('arm length'); pair('leg length'); one('torso length', [p['pit'][i] - (f['leg length'][i] + b['leg length'][i]) / 2 for i in (0, 1)], .4); pair('hand length'); one('foot length', s['foot length'], .5)
    print(len(R), 'sizes; further off than a picture can be read:', ', '.join(f'{n} {x - a:+.2f} % ({10 * h.Z["H"] * (x - a):+.0f} mm)' for n, a, e, x in R if abs(x - a) > e + .05) or 'none')
    L = [f'| Share of height, % | Your pictures | Her, {NAME.replace("her-", "").replace("-", " ")} |', '|---|---|---|'] + [f'| {n} | {a:.1f} ± {e:.1f} | {x:.1f} ({x - a:+.1f}) |' for n, a, e, x in R]
    L += ['', 'Widths and lengths are read from your grey sculpt, front and back, and averaged. Depths and the foot come from the side view of your coloured picture, which is one picture of another figure, so they are less sure.', '', 'Heights of single places, share of her height:', '', '| Place | Your sculpt | Her |', '|---|---|---|'] + [f'| {n} | {100 * p[k][0]:.1f} | {100 * p[k][1]:.1f} |' for n, k in (('Pit of the neck', 'pit'), ('Navel', 'navel'), ('Kneecap', 'knee'))]
    open(sys.argv[1], 'w').write('\n'.join(L) + '\n')
