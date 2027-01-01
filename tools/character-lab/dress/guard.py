"""THE BATTLEMASTER'S SHOULDER GUARD on him: today's three plates of boiled leather over his left shoulder, and the strap that holds them, across his chest, under his other arm and up his back. It goes on last, over whatever
he wears, a robe or a hood as well, whose cloth gives way beneath it (cloth/held.py). The plates keep their own shape, drawn as today round the arm's joint, and stand as far off his sleeve as they did off today's; the strap
is laid anew, taut over what lies beneath it. Each plate goes with one joint: the cap half as far as his arm (its inner edge stays on the shoulder), the lowest plate all the way.
guard.py <today's hero with it on, wardrobe.mjs's .json> <body-light.npz> <fit.npz> <dressed.npz.pkl> <cut.npz> <armour.py's set.pkl> <robe, hood down.pkl> <hood up.pkl> <hood alone.pkl> <kit: tunic> <kit: plain> <kit: beneath armour> <out.pkl>:
dict(pieces: its pieces as armour.py writes them, holds: {clothes (a kind of armour by its own name): {open | down | up | hood: dict(held: what is new for the shirt, seen: which of its drawn points may still be seen, and with a robe
or a hood over: the same for that, robe and robe_seen, and lay: how much further out it lies over plates)}})"""
import bpy          # (first: Blender's own mathutils)
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'cloth')]
from armour import *
from sizes import her
from mathutils import Vector; from mathutils.bvhtree import BVHTree
UP = .120                         # today's plates go up over the shoulder on a round of that (units of the rig, tools/blender/prizes_jedi.py way)
TOP = 1.95                        # and so far round (radians)
OFF_ = .003                       # how far a plate's inside keeps off what is beneath it (m)
SLIM = .86                        # how far round his arm a plate reaches, beside today's: his chest begins sooner
PLANE = her(dict(open=(1.402, .82), down=(1.402, .82), up=(1.392, .60), hood=(1.392, .60)), dict(open=(1.335, .95), down=(1.315, 1.00), up=(1.305, .95), hood=(1.326, .73)))          # the strap's own plane: how high it crosses his breastbone, and how much it rises toward his left shoulder; beside a raised hood the cap is lower down
# (hers lies on the upper slope of her breast and passes right beneath the other sleeve; over a robe it goes round lower down, where that sleeve's own fold covers it: further up it ended on flat cloth)
ENDS = 26, 26                     # where its two ends are, ahead and behind: so far round the arm (degrees), beneath the cap
THIN_ = .55                      # the strap's thickness, beside today's
BROAD = her(1.2, 1.05)            # and how wide it is
SAG = .004                        # it spans the hollows it crosses, but lies no further than that off him (m)
WOOL = .006                       # a robe beneath the strap takes up at least so much (m)
LOW = her(None, (1.135, 1.170))   # a robe beneath the strap is let go of between these heights (m), so that it comes down over her belt
UNDER = .015, .030                # a lowered hood lies over it: beneath so much of that (m) nothing of it is made, but for so long an end
class Arm:
    """the frame today's plates were drawn in: v down the arm from its joint (below 0 up over the shoulder), x the angle round to his front, r how far out"""
    def __init__(s, J, E, k): s.J, s.up = np.asarray(J, float), UP * k; a = np.asarray(E, float) - s.J; s.ax = unit(a); s.side = unit(np.array([1., 0, 0]) - s.ax * s.ax[0]); f = np.cross(s.ax, s.side); s.fr = f if f[1] < 0 else -f
    def way(s, v, x): v, x = np.broadcast_arrays(np.asarray(v, float), np.asarray(x, float)); p = np.minimum(TOP, np.maximum(0, -v) / s.up)[..., None]; e = s.side * np.cos(p) - s.ax * np.sin(p); return s.J + s.ax * np.maximum(0, v)[..., None], e * np.cos(x)[..., None] + s.fr * np.sin(x)[..., None]
    def find(s, P): q = P - s.J; a, e, f = q @ s.ax, q @ s.side, q @ s.fr; low = a > 0; r = np.where(low, np.hypot(e, f), np.linalg.norm(q, axis=1)); return np.where(low, a, -s.up * np.arctan2(-a, e)), np.where(low, np.arctan2(f, e), np.arcsin(np.clip(f / r, -1, 1))), r
    def at(s, v, x, r): o, d = s.way(v, x); return o + d * np.asarray(r)[..., None]
def solid(*meshes): return BVHTree.FromPolygons([Vector(p) for P, T in meshes for p in P], [tuple(int(i) + o for i in t) for (P, T), o in zip(meshes, np.cumsum([0] + [len(P) for P, T in meshes])) for t in T])
def reach(tree, O, D, far=.26):
    """how far out from O along D the outermost of it is (0: nothing there)"""
    G = np.zeros(O.shape[:-1])
    for i in np.ndindex(G.shape): h = tree.ray_cast(Vector(O[i] + D[i] * far), Vector(-D[i]), far - .02)[0]; G[i] = 0 if h is None else np.linalg.norm(np.array(h) - O[i])
    return G
ROUND_ = her(.26, .15)            # what is further than this from the arm's joint is not beneath the plates (her neck is near)
LIFT = dict(cop=.014, mid=.008, low=.002)          # how far each of today's plates was set off what is beneath it (units of the rig): they lie over one another like tiles
THICK = her(.80, .66)             # and how much of their thickness they keep: he is not as wide as today's hero, nor she as he
plate = lambda n: 'cop' if n.startswith(('cop', 'star')) else n[:3]          # which of the three a piece is, or is on
class Guard(Smith):
    def __init__(s, body, fitf, dressed, cut, today):
        """today: what wardrobe.mjs took of today's hero with the guard over his tunic"""
        super().__init__(body, fitf, dressed, cut); s.c = c = Closet(today, s.k); s.was = Arm(c.j['armL.sh'], c.j['armL.el'], s.k); at = lambda n: s.z['X'][s.r.names.index(n)]; s.now = Arm(at('upperarm.L'), at('forearm.L'), s.k)
        s.p = {short(p)[:-1]: p for p in c.parts if p['name'] and p['name'].endswith('__guard')}; s.long = np.linalg.norm(at('forearm.L') - s.now.J) / np.linalg.norm(c.j['armL.el'] - c.j['armL.sh']); far = s.far = np.linalg.norm(c.j['armL.sh'] - c.j['armL.sh']); V = []
        for n, up in LIFT.items():          # (their insides, all on one surface: what each of their points stands over)
            p = s.p[n]; v, x, r = s.was.find(p['P']); m = (look.normals(p['P'], p['T']) * s.was.way(v, x)[1]).sum(1) < -.6; V.append(np.c_[v, x * .08, r - up * s.k * .82][m])
        V = np.concatenate(V); q = np.unique(np.round(V[:, :2] / .006).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.bincount(q); av = [np.bincount(q, V[:, i]) / n for i in range(3)]; s.inside = RBFInterpolator(np.c_[av[0], av[1]], av[2], smoothing=2e-3, kernel='thin_plate_spline')
    def spots(s, n):
        """where a piece of today's lies, and how far out from their insides"""
        v, x, r = s.was.find(s.p[n]['P']); return v * np.where(v > 0, s.long, 1), x * SLIM, (r - s.inside(np.c_[v, x * .08])) * THICK
    V, X = np.arange(-.225, .275, .01), np.radians(np.arange(-90, 91, 6))
    def shell(s, inner, outer, press=.012, soft=2.2):
        """how far out from his joint the plates' insides stand: a smooth dome over what is beneath, which nowhere comes through. outer: with the robe or the hood he has on, which the plates press in to so far from the rest"""
        way = s.now.way(s.V[:, None], s.X[None]); a, b = reach(inner, *way, ROUND_), reach(outer, *way, ROUND_); s.need = need = np.maximum(a, np.minimum(b, a + press)) + OFF_; D = gaussian_filter(need, soft, mode='nearest')
        for _ in range(5): D = D + gaussian_filter(maximum_filter(np.maximum(need - D, 0), 3), soft, mode='nearest')
        return D
    def off(s, D, v, x): return map_coordinates(D, [(v - s.V[0]) / .01, (x - s.X[0]) / (s.X[1] - s.X[0])], order=1, mode='nearest')
    def carried(s, n, v):
        """whose the piece is: the cap goes half as far as his arm, and at its inner edge with his collarbone; the lowest plate all the way"""
        o = s.one; k = dict(cop=0., mid=.5, low=1.)[plate(n)]; half, all_ = o['upperarm.L^1'], o['upperarm.L~0']; t = np.clip((v + .15) / .15, 0, 1); t = (t * t * (3 - 2 * t))[:, None] if plate(n) == 'cop' else np.ones((len(v), 1)); return four(o['clavicle.L'] * (1 - t) + (half * (1 - k) + all_ * k) * t)
    def plates(s, D, short=1.):
        """all but the strap, at rest: {name: points, weights}. short: how far up over his shoulder the cap goes, beside today's (a raised hood begins there)"""
        out = {}
        for n in s.p:
            if n in ('gstrap', 'gbuckle'): continue
            v, x, h = s.spots(n); v = np.where(v < 0, v * short, v); out[n] = s.now.at(v, x, s.off(D, v, x) + h), s.carried(n, v / np.where(v < 0, short, 1))
        return out
    def loop(s, inner, outer, u, press=.022, plane=PLANE['open'], hood=None):
        """the strap's way in one plane, so far (u, m) beside its own: from the cap's front edge across his chest, under his other arm and up his back: taut over what is there, a robe pressed in to so far from the rest. hood: one that hangs down his back over the strap: how deep beneath it that is comes back too"""
        z0, rise = plane; e = unit(np.array([1., 0, rise])); up = np.array([-rise, 0, 1.]) / np.hypot(1, rise); o = np.array([0, her(.010, .002), z0]) + up * u; a = np.radians(np.linspace(2, 358, 357))          # (0: toward his left shoulder; it goes round by his front)
        D = e * np.cos(a)[:, None] + np.array([0, -1., 0]) * np.sin(a)[:, None]; O = np.repeat(o[None], len(a), 0)
        def far(tree): r = reach(tree, O, D, .34); ok = r > 0; return gaussian_filter1d(np.interp(a, a[ok], r[ok]), 1.5, mode='nearest')
        r = far(inner); lies = np.zeros(len(a)) if hood is None else np.where(a > np.pi, reach(hood, O, D, .34), 0); o_ = far(outer); o_ = np.maximum(r, np.where(lies > o_ - .001, r, o_)); least = np.minimum(o_, r + WOOL); r = np.minimum(o_, r + press); P = np.c_[r * np.cos(a), r * np.sin(a)]; h = ConvexHull(np.r_[P, [[0, 0]]]); H = P[np.sort(h.vertices[h.vertices < len(P)])]; f = np.linspace(0, 1, 60)[:, None]; L = np.concatenate([H[i] * (1 - f) + H[i + 1] * f for i in range(len(H) - 1)]); taut = np.interp(a, np.unwrap(np.arctan2(L[:, 1], L[:, 0])), np.hypot(L[:, 0], L[:, 1]))
        r = np.maximum(gaussian_filter1d(np.maximum(r, taut - SAG), 6, mode='nearest'), least); return o + D * r[:, None], lies - r
    def lay_strap(s, inner, outer, press=.022, plane=PLANE['open'], hood=None):
        """the strap over all this, at rest: its points as today's are numbered, and what its buckle needs"""
        P = s.p['gstrap']['P']; w = 7; R = (len(P) - 6) // w; G = P[:R * w].reshape(R, w, 3); mid = G[:, 2]; half = np.linalg.norm(G[:, 4] - G[:, 0], axis=1).mean() / 2 * BROAD; high = np.linalg.norm(G[:, 0] - G[:, 5], axis=1).mean() * THIN_
        L, deep = zip(*[s.loop(inner, outer, u, press, plane, hood) for u in np.linspace(-1, 1, 5) * half]); L = np.stack(L, 1); c = L[:, 2]; x = np.degrees(s.now.find(c)[1]); near = np.linalg.norm(c - s.now.J, axis=1) < her(.19, .15); a = np.arange(len(c)); front, behind = a[(a < 180) & near & (x > ENDS[0])], a[(a > 180) & near & (x < -ENDS[1])]; last = behind[-1]
        if hood is not None: out = a[(a > 180) & (np.min(deep, 0) < UNDER[0])]; last = min(last, out[-1] + int(np.searchsorted(np.cumsum(np.linalg.norm(np.diff(c[out[-1]:], axis=0), axis=1)), UNDER[1])))
        L = L[front[0]:last + 1]; c = L[:, 2]
        b = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; m = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))]; m = m / m[-1] * b[-1]; m = b[-1] - m if mid[0, 1] > mid[-1, 1] else m          # (today's may begin behind)
        B = np.stack([np.stack([np.interp(m, b, L[:, j, q]) for q in range(3)], 1) for j in range(5)], 1); t = unit(np.gradient(B[:, 2], axis=0)); N = np.cross(unit(B[:, 4] - B[:, 0]), t); N = N if (N * (B[:, 2] - [0, .01, 0]) * [1, 1, 0]).sum() > 0 else -N; N = unit(np.stack([gaussian_filter1d(N[:, q], 1.2, mode='nearest') for q in range(3)], 1)); B = B if ((G[:, 4] - G[:, 0]) * (B[:, 4] - B[:, 0])).sum() > 0 else B[:, ::-1]
        top = B + N[:, None] * (high * np.array([.72, 1, 1, 1, .72]) + .0015)[..., None]; rim = np.stack([B[:, 0] - N * .002, B[:, 4] - N * .002], 1); return np.r_[np.concatenate([top, rim], 1).reshape(-1, 3), B[0, 1:-1] - N[0] * .002, B[-1, 1:-1] - N[-1] * .002], (mid, B[:, 2], G, top)
# what goes over his clothes: which picks that is, and what of them the armour's own tags may name; how far a cap goes up over his shoulder beside today's (a raised hood begins there); how near to what is beneath the plates and the strap press a robe
OVER = dict(open=('!robe-outer&!head-hood', (), 1., 0, 0), down=('robe-outer&!head-hood', ('robe-outer',), 1., .020, .018), up=('robe-outer&head-hood', ('robe-outer', 'head-hood'), .66, .020, .018), hood=('!robe-outer&head-hood', ('head-hood',), .66, .014, .016))
SUIT = dict(tunic='torso-tunic+plain', general='torso-armour&plate-general', clone='torso-armour&plate-clone', siege='torso-armour&plate-siege', half='torso-armour&plate-half')
part = lambda n: n.split('.')[0].split('~')[0].split('^')[0]
def worn(when, tags): return all((t[1:] not in tags) if t[0] == '!' else t in tags or t.startswith('plate-') for t in when.split('&'))
def rests(G, tag, files):
    """for each set of clothes, with this over it: how all of it hangs still at rest (without the guard), and the nets it hangs by"""
    import robe as RB, garment; garment.REGIONS = RB.PARTS
    from robe import piece; from worn import Kit, Two, settled; from held import Held, Over, normals; from outfit import slerp1
    _, body_, fitf, _, _, set_, down, up, alone, tunic, plain, armour = files; z, r = G.z, G.r; A = pickle.load(open(set_, 'rb')); cut = pickle.load(open(dict(open=up, down=down, up=up, hood=alone)[tag], 'rb')); body = cut['body'] if tag != 'down' else pickle.load(open(up, 'rb'))['body']; trunk = G.SW[:, [part(n) in ('chest', 'spine', 'clavicle', 'hips') for n in r.names]].sum(1)
    for suit in ('tunic', 'plain', *WHICH):
        on = [p for p in A.get(suit, []) if worn(p['when'], (*OVER[tag][1], 'guard-battle'))]; of = lambda *q: [p for p in on if kind(short(p)) in q]; K = Kit(dict(tunic=tunic, plain=plain).get(suit, armour)); h = Held(K, body_, fitf); h.base = {n: K.a[n].copy() for n in ('Cleash', 'Lhp', 'Lhj', 'Lhw')}; h.on = of('chest', 'belly', 'back', 'throat'), of('yoke', 'girth'), of('shoulder', 'upper')
        for p in on: p['at'] = skin_to(p['P'], p['W'], z['Q'], z['X'], z['H'])
        vs = K.a['Lvs']; P = h.P; T = np.concatenate([vs[t + K.first[n][0]] for n, t in K.T.items()]); two = lay = None
        if tag != 'open':
            q = piece(body.r, cut['F'], cut['X'], cut['Q'], body, cut['J'], folds=RB.SHORT if tag == 'hood' else RB.FOLDS)
            if on: h.put(h.under(*h.on)['at'])
            two = Two(K, body, q, alone=tag == 'hood')
            if on:
                lay = Over(body, q, fitf).lay([p for p in on if kind(short(p)) != 'shin' and p['mat'] in ('clonewar', 'leather', 'trim')])[0]; two.R.c['qr'][:len(lay['Cqr'])] = lay['Cqr']; two.R.l['hp'].reshape(-1)[:] = lay['Lhp']
            settled(two, body); W0, X0, _ = K.moves['idle']; ix = [r.names.index(n) for n in K.joints]; Q, X = np.asarray(z['Q'], float)[ix], np.asarray(z['X'], float)[ix]
            for i in range(140): t = min((i + 1) / 50., 1); t = t * t * (3 - 2 * t); two.frame(slerp1(W0[0].astype(float), Q, t).astype('f4'), (X0[0] * (1 - t) + X * t).astype('f4'), 12)
            two.shape(); P = np.zeros_like(h.P); P[vs] = K.a['Lvp'].reshape(-1, 3); T = np.concatenate([vs[t + K.first[n][0]] for n, t in two.T.items()])
        far = lambda P, arm, t: t[~((arm[t] > .5) & (P[t][:, :, 0] < 0)).any(1)]          # (all but his right sleeve: the strap goes under that arm)
        inner = [(P, far(P, h.Parm, T)), (h.skin, G.ST[(trunk[G.ST] > .6).all(1)])] + [(p['at'], p['T']) for p in of('chest', 'belly', 'back', 'yoke', 'girth', 'buckle')]; yield suit, h, two, lay, body, inner, P, T, far
def main(files, tags):
    from held import Robed, normals
    G = Guard(files[1], files[2], files[3], files[4], files[0]); got = dict(pieces=[], holds={})
    def of(n, P, W, when): p = G.p[n]; q = dict(name=p['name'].replace(short(p), n), mat=p['mat'], over=p['over'], hull=bool(p['hull']), basic=p['basic'], P=G.home(P, W), T=p['T'], N=None, W=W, color=p['color'], inkWide=p['inkWide'], inkBias=p['inkBias'], when=when); got['pieces'].append(q); return q
    for tag in tags:
        picks, _, high, press, tight = OVER[tag]; all_ = list(rests(G, tag, files)); two_ = lambda e: e[2]; robe = {}
        for suit, h, two, *_ in all_:
            if two: RP = np.zeros((two.R.nums['L']['nd'], 3)); RP[two.R.l['vs']] = np.asarray(two.R.l['vp'], float).reshape(-1, 3); m = two.R.mesh[two.R.mat]; robe[suit] = RP, two.R.l['vs'][np.asarray(m['idx']).reshape(-1, 3)[:m['sheet']]], np.asarray(two.R.M @ two.q['arm']), np.asarray(two.R.M @ two.q['hood'])
        shirts = [(P, T) for *_, P, T, far in all_[:3]] + [(all_[0][1].skin, her(G.ST, G.ST[(G.SW[:, [part(n) in ('neck', 'head') for n in G.r.names]].sum(1)[G.ST] < .5).all(1)]))]; D = G.shell(solid(*shirts), solid(*shirts, *[robe[e[0]][:2] for e in all_[:3] if robe]), press); caps = [of(n, P, W, f'guard-battle&{picks}') for n, (P, W) in G.plates(D, high).items()]; plates = [p for p in caps if short(p) in ('cop', 'mid', 'low')]; strap = None
        for suit, h, two, lay, body, inner, P, T, far in all_:
            if suit != 'plain':          # (one strap for both his tunics)
                a = [m for e in (all_[:2] if suit == 'tunic' else [(suit, h, two, lay, body, inner)]) for m in e[5]]; b = [(R[0], far(R[0], R[2], R[1])) for R in [robe[suit]]] if two else []; bag = [(R[0], R[1][(R[3][R[1]] > .2).all(1)]) for R in [robe[suit]]] if tag == 'down' else []; S, frame = G.lay_strap(solid(*a), solid(*a, *b), tight, PLANE[tag], solid(*bag) if bag else None); G.p['gstrap']['frame'] = frame; g = np.zeros((len(S), 6)); g[:, 0] = 1; W = four(tie(S, G.z, G.SW, g)); B = G.on_strap(G.p['gbuckle'], G.p['gstrap']); when = f'guard-battle&{SUIT[suit]}&{picks}'
                strap = of('gstrap', S, W, when); of('gbuckle', B, np.tile(four(W[cKDTree(S).query(B.mean(0), 16)[1]].mean(0)[None]), (len(B), 1)), when)
            q = h.under(h.on[0], (*h.on[1], strap), (*h.on[2], *([] if two else plates))); o = got['holds'].setdefault(suit, {})[tag] = dict(held=q['at'], seen=q['seen'])
            if two: n = [normals(P, T), normals(h.skin, G.ST)]; use = np.unique(T); r = Robed(two, body, files[2], (np.r_[P[use], h.skin], np.r_[n[0][use], n[1]]), (h.skin, n[1])); r.low, r.bag = LOW, her(None, np.asarray(two.q['hood'], float) if tag == 'down' else None); r = r.under((), (strap,), plates); o.update(robe=r['at'] | ({} if lay is None else dict(Cqr=lay['Cqr'])), robe_seen=r['seen'])
            print(tag, suit, 'shirt', int((o['held']['Cleash'] != h.base['Cleash']).sum()), 'points held', '' if not two else f"robe {int((o['robe']['Cleash'] != np.asarray(two.R.c['leash']).ravel()).sum())}, not drawn {int((~o['robe_seen']).sum())}", flush=True)
    return got
if __name__ == '__main__':
    import subprocess; from concurrent.futures import ThreadPoolExecutor; files, out, one_ = sys.argv[1:13], sys.argv[13], sys.argv[14:]
    if one_: pickle.dump(main(files, one_), open(f'{out}.{one_[0]}', 'wb')); sys.exit()          # (one of the four, in a process of its own)
    with ThreadPoolExecutor(3) as pool: assert not any(pool.map(lambda t: subprocess.run([sys.executable, __file__, *files, out, t]).returncode, OVER))
    parts = [pickle.load(open(f'{out}.{t}', 'rb')) for t in OVER]; [os.remove(f'{out}.{t}') for t in OVER]; got = dict(pieces=[p for q in parts for p in q['pieces']], holds={s: {t: v for q in parts for t, v in q['holds'][s].items()} for s in parts[0]['holds']}); pickle.dump(got, open(out, 'wb')); print(len(got['pieces']), 'pieces,', sum(len(p['T']) for p in got['pieces']), 'triangles')
