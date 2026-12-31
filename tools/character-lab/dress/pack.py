"""HIM, HIS CLOTHES AND THE MOVES AS ONE FILE for the stage (stage.js), in the game's own units: rig units, y up, +z ahead, his own left at +x. Both heroes get the same moves.
python pack.py <jedi.json> <body-light.npz> <fit.npz> <folder of takes (record.mjs ... all)> <him.json> [snug, hang]"""
from dress import *
import copy
SUNK = .017                        # the skirt's top edge sits this far inside the sash's face (metres), so that it comes out from under its lower edge and never through it
ROWS, FIRST = int(os.environ.get('ROWS', 9)), float(os.environ.get('FIRST', .125)); WEAVE = np.r_[0, np.linspace(FIRST, 1, ROWS - 1)]      # the skirt's rows down its length: the first gap can be wider than the rest
FLARE = float(os.environ.get('FLARE', .55))      # the skirt widens on its way down, as today's does, or his hips look like the widest part of him
ARMOUR = .012                      # cloth is kept this far off what he wears (rig units), as bodyshape.js does
Yq = lambda q: np.stack([q[..., 0], q[..., 1], q[..., 3], -q[..., 2]], -1)      # w x y z, z up facing -y -> y up facing +z
Yv = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)
f4 = lambda a: dict(t='f4', n=list(np.shape(a)), b=base64.b64encode(np.ascontiguousarray(a, 'f4').tobytes()).decode()); u4 = lambda a: dict(t='u4', n=list(np.shape(a)), b=base64.b64encode(np.ascontiguousarray(a, 'u4').tobytes()).decode())
def cone(P, a, b, rings=4):
    """how thick a limb is with its clothes on: the middle radius at four places along it, and the straight taper through them"""
    d = unit(b - a); L = np.linalg.norm(b - a); t = (P - a) @ d / L; r = np.linalg.norm(P - a - np.outer(t * L, d), axis=1); g = [(i + .5) / rings for i in range(rings)]; m = [np.quantile(r[np.abs(t - x) < .5 / rings], .6) if (np.abs(t - x) < .5 / rings).any() else np.nan for x in g]; g, m = np.array(g), np.array(m); ok = ~np.isnan(m); k, c = np.polyfit(g[ok], m[ok], 1) if ok.sum() > 1 else (0, m[ok].mean()); return max(c, .02), max(c + k, .02)
def solids(r, z, pieces, k, ch):
    """his limbs and hips as rounded solids for the cloth to lie on: [joint, place], [joint, place], radius at each (rig units)"""
    X, at = z['X'], lambda n: z['X'][r.names.index(n)]; P = np.concatenate([p['rest'][np.unique(p['T'])] for p in pieces if p['mat'] not in ('skin', None, 'eyes', 'sclera', 'hair') and not p['name'].split('__')[2].endswith('film')]); W = np.concatenate([p['W'][np.unique(p['T'])] for p in pieces if p['mat'] not in ('skin', None, 'eyes', 'sclera', 'hair') and not p['name'].split('__')[2].endswith('film')]); G = shares(W, r.names, group_new); S = {}
    for s, i in (('L', 3), ('R', 4)):
        m = G[:, i] > .6
        for n, a, b in (('thigh', 'thigh', 'shin'), ('shin', 'shin', 'foot')): S[n + s] = [[a + '.' + s, None], [b + '.' + s, None], *cone(P[m], at(f'{a}.{s}'), at(f'{b}.{s}'))]
        # what a skirt lies on must follow the outside of him closely, or it stands off his hips like a shelf. A thigh is deeper than it is wide: two solids, one before the other
        for n, a, b, far in (('thigh', 'thigh', 'shin', (.2, .4, .6, .8, .97)), ('shin', 'shin', 'foot', (.05, .3, .55, .8))):
            A, B = at(f'{a}.{s}'), at(f'{b}.{s}'); C = []
            for t in far:
                o = A + (B - A) * t; q = P[(np.abs(P[:, 2] - o[2]) < .014) & (G[:, 1:3].sum(1) < .3) & (P[:, 0] * o[0] > 0) & (G[:, i] > .3)]; x0, x1 = np.quantile(q[:, 0], [.01, .99]); y0, y1 = np.quantile(q[:, 1], [.01, .99]); w, d = (x1 - x0) / 2, (y1 - y0) / 2; C.append([t, (x0 + x1) / 2 - o[0], (y0 + y1) / 2 - o[1], w, d])
            C = np.array(C); f = lambda y: np.polyval(np.polyfit(C[:, 0], y, 1), (far[0], 1.)); cx, cy, w, d = [f(C[:, j]) for j in (1, 2, 3, 4)]; Qa, Qb = [z['Q'][r.names.index(f'{x}.{s}')] for x in (a, b)]; rr = np.minimum(w, d) if n == 'thigh' else (w + d) / 2; ex = np.maximum(d - rr, 0) if n == 'thigh' else np.zeros(2)
            for k2, m2 in (('front', -1), ('back', 1)) if n == 'thigh' else (('front', 0),): S[f'{k2} {n}{s}'] = [[f'{a}.{s}', qrot(qinv(Qa), np.array([cx[0], cy[0] + m2 * ex[0], 0]) + (B - A) * far[0])], [f'{b}.{s}', qrot(qinv(Qb), np.array([cx[1], cy[1] + m2 * ex[1], 0]))], rr[0], rr[1]]
            print(' ', n + s, 'half wide', (C[:, 3] * 100).round(1).tolist(), 'half deep', (C[:, 4] * 100).round(1).tolist(), 'cm')
        m = G[:, i - 2] > .6
        for n, a, b in (('upper', 'upperarm', 'forearm'), ('fore', 'forearm', 'hand')): S[n + s] = [[a + '.' + s, None], [b + '.' + s, None], *cone(P[m], at(f'{a}.{s}'), at(f'{b}.{s}'))]
        S['hand' + s] = [['hand.' + s, None], ['hand.' + s, r.axis('hand.' + s) * .11], .038, .038]; f = unit((r.tail['foot.' + s] - r.head['foot.' + s]) * [1, 1, 0]); S['foot' + s] = [['foot.' + s, np.array([0, 0, -.045]) - f * .03], ['foot.' + s, np.array([0, 0, -.055]) + f * .12], .05, .045]
    # his hips: six upright solids, each with a thickness of its own at the bottom and the top, that follow the outside of him from the fork to the sash
    from scipy.optimize import least_squares; from rounds import gap
    zz = np.arange(.89, 1.061, .017); an = np.radians(np.arange(-180, 180, 7.5)); h = at('hips'); E = np.concatenate([np.c_[np.sin(an) * q, -np.cos(an) * q, np.full(len(an), t)] for t in zz for q in [ch.read(ch.R, np.c_[np.sin(an), -np.cos(an), np.full(len(an), t)]) + .006]])
    start = np.array([[.05, -.03, .13], [-.05, -.03, .13], [.10, -.01, .09], [-.10, -.01, .09], [.06, .04, .11], [-.06, .04, .11]]); ends = lambda x: [(np.array([q[0], q[1], .90]), np.array([q[2], q[3], q[6]]), q[4], q[5]) for q in x.reshape(6, 7)]
    def err(x): g = np.min([gap(E, *e) for e in ends(x)], 0); return np.r_[np.where(g > 0, 3, 1) * g, .02 * (x - x0)]
    x0 = np.concatenate([np.r_[c[:2], c[:2], c[2], c[2] * .8, .97] for c in start]); x = least_squares(err, x0, loss='soft_l1', f_scale=.02).x; g = np.min([gap(E, *e) for e in ends(x)], 0) * 100
    for j, (A, B, ra, rb) in enumerate(ends(x)): S[f'hip {j}'] = [['hips', A - h], ['hips', B - h], float(ra), float(rb)]
    print('  hips: his outline stands', np.round(np.quantile(g, [.02, .1, .5, .9, .98]), 1), 'cm out of the six solids (2, 10, 50, 90, 98%)')
    return S
def loose(r, z, pieces, c, k, ch):
    """The tunic's skirt and the tabards' four tails cut to his waist and hips: today's cut, with his girth in place of the old one. Grids in the frame of a joint `skirt` on his hips."""
    by = {p['name'].split('__')[2]: p for p in pieces}; sash, belt = by['obi']['rest'], by['belt']['rest']; low = sash[:, 2].min(); hips = z['X'][r.names.index('hips')]; top = low + .012; joint = np.array([hips[0], hips[1], top + .002]); U = 1 / k; out = []
    def girth(P, zz, h=.012):
        m = np.abs(P[:, 2] - zz) < h; a = np.arctan2(P[m, 0], -P[m, 1]); R = np.hypot(P[m, 0], P[m, 1]); g = np.radians(np.arange(-180, 180, 7.5)); v = np.array([np.quantile(R[np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < .12], .75) if (np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < .12).any() else np.nan for t in g]); ok = ~np.isnan(v); v = np.interp(g, g[ok], v[ok], period=2 * np.pi); v = np.convolve(np.r_[v[-3:], v, v[:3]], [.06, .12, .2, .24, .2, .12, .06], 'valid'); return lambda t: np.interp(t, g, v, period=2 * np.pi)
    trous = by['trousers']['rest']; under, over = girth(sash, top), girth(belt, belt[:, 2].min() + .01, .02); pipe = lambda a: .5 + .5 * np.cos(a * 11)
    grids = [np.array(q['local'], float).reshape(q['H'], q['W'], 3) * k for q in c.cloth]; g = grids[0]; v = WEAVE * (g.shape[0] - 1); i = np.minimum(v.astype(int), g.shape[0] - 2); grids[0] = g[i] * (1 - (v - i))[:, None, None] + g[i + 1] * (v - i)[:, None, None]      # (a finer weave down the skirt than today's: his hips are rounder)
    sk = grids[0]; H, W = sk.shape[:2]; a = np.arctan2(sk[..., 0], sk[..., 2]); rad = np.hypot(sk[..., 0], sk[..., 2]); r0 = rad[:1]; a = -a                      # (the rig is drawn mirrored)
    grow = rad - np.hypot(*(np.sin(a[:1]) * .172 * k, np.cos(a[:1]) * .142 * k)); R = under(a[:1]) - SUNK + grow
    for i in range(1, H):          # over his hips, which stand out further than the sash
        zz = joint[2] + sk[i, :, 1].mean(); R[i] = np.maximum(R[i], ch.read(ch.R, np.c_[np.sin(a[i]), -np.cos(a[i]), np.full(W, max(zz, .905))]) + .014 + (R[i] - under(a[0]) + SUNK) * (.30 + FLARE * i / (H - 1)))
    # the straight threads between two rows keep clear of his trousers too, and the top row stays inside the sash
    Z = joint[2] + sk[..., 1]; most = under(a[0]) - .004
    for n in range(3):
        for i in range(4):
            for t in (0, .25, .5, .75, 1):
                zz = Z[i] * (1 - t) + Z[i + 1] * t; need = np.array([girth(trous, z1, .015)(b) for z1, b in zip(zz, a[i] * (1 - t) + a[i + 1] * t)]) + .006 - (R[i] * (1 - t) + R[i + 1] * t); need = np.maximum(need, 0)
                R[i + 1] += need * min(1, .4 + t); R[i] = np.minimum(R[i] + need * (1 - t), most) if i == 0 else R[i] + need * (1 - t)
    out.append(dict(P=np.stack([np.sin(a) * R, -np.cos(a) * R, sk[..., 1]], -1), q=c.cloth[0]))
    for g, q in zip(grids[1:], c.cloth[1:]):
        front = g[0, 0, 2] > 0; x = -g[..., 0]; tab = by['tabL' if x.mean() > 0 else 'tabR']['rest']; m = (tab[:, 1] < 0) == front; e = tab[m]; e = e[e[:, 2] < e[:, 2].min() + .03]; lo, hi = np.quantile(e[:, 0], [.02, .98]); x0, x1 = x[0].min(), x[0].max(); X = (lo + hi) / 2 * (1 + .06 * np.linspace(0, 1, len(x))[:, None]) + (x - x.mean(1, keepdims=True)); ang = np.arctan2(X, np.full(X.shape, .15 if front else -.15)); d = np.abs(g[..., 2]) - np.abs(g[:1, :, 2])
        Y = np.zeros(X.shape)
        for i in range(g.shape[0]): t = np.arctan2(X[i], (1 if front else -1) * np.sqrt(np.maximum(over(ang[0]) ** 2 - X[0] ** 2, 1e-4))); s = np.sqrt(np.maximum(over(t) ** 2 - X[i] ** 2, 1e-4)) + .002; Y[i] = s + d[i]
        out.append(dict(P=np.stack([X, (-1 if front else 1) * Y, g[..., 1] + (belt[:, 2].min() + .012 - joint[2]) - g[0, 0, 1]], -1), q=q))
    return joint, out
def shade(q):
    """the light and shadow painted on today's cloth, for a weave of any number of rows"""
    c = np.array(q['q']['color']).reshape(2, q['q']['H'], q['q']['W'], 3)[..., 0].max(0); v = (WEAVE if q['P'].shape[1] > 9 else np.linspace(0, 1, q['P'].shape[0])) * (len(c) - 1); i = np.minimum(v.astype(int), len(c) - 2); return (c[i] * (1 - (v - i))[:, None] + c[i + 1] * (v - i)[:, None]).round(4).ravel().tolist()
def forward(r, R, most=float(os.environ.get('FORWARD', 28))):
    """A shoulder goes forward with an arm that reaches across the chest (the blade slides round the ribs). The game's hero does not do it, and an upper arm is driven into the chest there, with the shirt between the two. Only on her: his clothes were made without it."""
    n = len(R['chest']); ease = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    for S, m in (('.L', 1), ('.R', -1)):
        u = qrot(qmul(qinv(R['chest']), R['upperarm' + S]), np.broadcast_to(r.axis('upperarm' + S), (n, 3))); far = ease(-u[:, 0] * m, -.05, .55) * ease(-u[:, 1], -.1, .3)          # (how far across, and only in front of the chest)
        R['clavicle' + S] = qmul(qmul(R['chest'], qaxis(np.broadcast_to(np.array([0., 0, 1]), (n, 3)), -m * np.radians(most) * far)), qmul(qinv(R['chest']), R['clavicle' + S]))
def move(r0, take, name, armed, how):
    """one of the game's moves on him: every joint's own turn, his hips' path; and his joints with the one he holds the saber by"""
    r = copy.deepcopy(r0); t = Take(take, name); R, root, K = onto(r, t); her(lambda *_: 0, forward)(r, R); R = solve(r, t, R, root, K); H = {'.L': how, '.R': how}
    arms = {S: clear(r, t, R, root, S, 1) for S in (('.L',) if armed else ('.L', '.R'))}; print('  arms out by', {S: [round(float(v.min()), 1), round(float(v.max()), 1)] for S, v in arms.items()})
    if armed: w = wield(r, t, R, root, K, true=True); H = {'.R': 'grip', '.L': [('easy', 1 - w), ('grip', w)]}
    elif 'saber' not in r.names: r.add('saber', 'hand.R', r.head['hand.R'] + fist(r, '.R'), r.head['hand.R'] + fist(r, '.R') + np.array([0, 0, .1]))
    if not armed: R['saber'] = R['hand.R']
    L = r.local(R); fingers(r, L, H, t.n); r.helpers(L); return t, L, root, r
def clear(r, t, R, root, side, k, rad=.262, low=.60, high=1.02):
    """An arm that hangs beside him is held as far out as his hips and skirt need: turned at the shoulder, every joint below it with it"""
    from scipy.ndimage import maximum_filter1d, gaussian_filter1d
    X = r.worlds(r.local(R) | {h: np.tile([1., 0, 0, 0], (t.n, 1)) for h in r.of}, root)[1]; m = 1 if side == '.L' else -1; hip = qinv(R['hips']); far = np.zeros(t.n)
    for n, along, thick in (('hand', .085, .045), ('hand', .0, .040)):
        p = qrot(hip, X[n + side] + qrot(R[n + side], np.broadcast_to(r.axis(n + side) * along, (t.n, 3))) - X['hips']); z = p[:, 2] + r.head['hips'][2]; share = np.clip((z - low) / .08, 0, 1) * np.clip((high + .06 - z) / .08, 0, 1); need = np.interp(z, [low, high], [rad, .205]) + thick; have = np.hypot(p[:, 0], p[:, 1] * .8); far = np.maximum(far, np.maximum(need - have, 0) * share * (p[:, 0] * m > 0))
    a = gaussian_filter1d(maximum_filter1d(far, 9, mode='wrap' if t.v.max() > 1 else 'nearest'), 5, mode='wrap' if t.v.max() > 1 else 'nearest') / .60; ax = qrot(R['chest'], np.broadcast_to(np.array([0., -1, 0]), (t.n, 3))); q = qaxis(ax, a * m)
    for n in ['upperarm', 'forearm', 'hand'] + [f'{g}{i}' for g in FINGERS for i in (1, 2, 3)]: R[n + side] = qmul(q, R[n + side])
    return np.degrees(a)
def seat(d, e, l):
    """where the hero's whole figure stands and how it is turned against his place on the ground: his hips' world matrix with the hips' own taken off"""
    from scipy.spatial.transform import Rotation as Ro
    out = []; j = e.index('hips'); h = d['joints'].index('hips')
    for f, q in zip(d['frames'], l[:, j]):
        M = np.eye(4); M[:3, :] = np.array(f['m'][h * 12:h * 12 + 12] if np.ndim(f['m'][0]) == 0 else f['m'][h]).reshape(4, 3).T; M[:3, 3] -= f['g']; B = np.eye(4); B[:3, :3] = Ro.from_quat(q[3:7]).as_matrix() * q[7:10]; B[:3, 3] = q[:3]; out.append((M @ np.linalg.inv(B)).T.ravel())
    return np.array(out)
if __name__ == '__main__':
    src, body, fitf, takes, out, *how = sys.argv[1:]; r, z, pieces, (S, ST, SW), c = dress(src, body, fitf, *map(float, how)); k = float(z['k']); U = 1 / k; ch = Chart(z['his'], z['hisT'], z['gn']); names0 = list(r.names)
    # his own hands, from under the bracers on; the head, neck and chest are the ones the game draws, its hands left out
    N0 = np.load(body, allow_pickle=True)['skinN'].astype(float); arm = shares(SW, names0, group_new)[:, 1:3].sum(1); keep = np.zeros(len(S), bool)
    for s in ('.L', '.R'): a = r.axis('forearm' + s); L = np.linalg.norm(r.tail['forearm' + s] - r.head['forearm' + s]); keep |= (((S - r.head['forearm' + s]) @ a) > .80 * L) & (arm > .9) & (S[:, 0] * (1 if s == '.L' else -1) > 0)
    T = ST[keep[ST].all(1)]; i, T = np.unique(T, return_inverse=True); T = T.reshape(-1, 3); hands = dict(name='jedi__skin__hands__arms', mat='skin', over={}, hull=True, basic=None, P=S[i], T=T, N=N0[i], W=SW[i], color=None, inkWide=None, inkBias=None, rest=z['his'][i])
    b = next(p for p in pieces if p['name'] == 'jedi__skin__body__'); armb = shares(b['W'], names0, group_new)[:, 1:3].sum(1); b['T'] = b['T'][~(armb[b['T']] > .5).any(1)]; pieces.append(hands)
    solid = solids(r, z, pieces, k, ch); joint, cloth = loose(r, z, pieces, c, k, ch)
    clips, today = {}, {}
    for f, ms in dict(hands=(('idle', False, 'easy'), ('run', False, 'run')), djemso=(('ready', True, 'grip'), ('cuts', True, 'grip'), ('idle', True, 'grip'))).items():
        d = json.load(open(f'{takes}/{f}.json'))
        for m, armed, h in ms:
            t, L, root, r2 = move(r, f'{takes}/{f}.json', m, armed, h); n = f'{f} {m}'; e = d[m]['every']; l = np.array([q['l'] for q in d[m]['frames']]).reshape(t.n, len(e), 10); sk = l[:, e.index('skirt')]
            clips[n] = dict(n=t.n, armed=armed, root=f4(Yv(root) * U), q={j: f4(Yq(L[j])) for j in r2.names if j in L and np.abs(L[j] - [1, 0, 0, 0]).max() > 1e-6}, skirt=f4(sk[:, 3:]), v=f4(t.v)); today[n] = dict(every=e, l=f4(l), vis=f4(seat(d[m], e, l)), g=f4([q['g'] for q in d[m]['frames']]), blade=f4([next(([*b['a'], *b['b']] for b in q['blades'] if b['s'] == 'R'), [0] * 6) for q in d[m]['frames']]))
            print(n, t.n, 'frames', round(float(t.v.max()), 2))
    r = r2; order = r.names; J = [dict(n=n, p=(order.index(r.parent(n)) if r.parent(n) else -1), t=(Yv(r.at(n) - (r.at(r.parent(n)) if r.parent(n) else 0)) * U).round(6).tolist()) for n in order]
    def pack(p):
        W = np.c_[p['W'], np.zeros((len(p['W']), len(order) - p['W'].shape[1]))]; use, T = np.unique(p['T'], return_inverse=True); W = W[use]; i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); get = lambda key: None if p[key] is None else f4(np.asarray(p[key])[use])
        return dict(name=p['name'], mat=p['mat'], over=p['over'], basic=p['basic'], ink=bool(p['hull']), P=f4(Yv(p['P'][use]) * U), T=u4(T.reshape(-1, 3)), N=None if p['N'] is None else f4(Yv(p['N'][use])), i=u4(i), w=f4(w), color=get('color'), inkWide=get('inkWide'), inkBias=get('inkBias'))
    hipsat = z['X'][names0.index('hips')]; mark = lambda q: [q[0], None if q[1] is None else (Yv(np.asarray(q[1], float)) * U).tolist()]
    o = dict(unit=k, joints=J, pieces=[pack(p) for p in pieces], clips=clips, today=today, solids={n: [mark(q[0]), mark(q[1]), q[2] * U, q[3] * U] for n, q in solid.items()}, skirt=(Yv(joint - hipsat) * U).tolist(), todayParts=[[(q['piece'] or '____').split('__')[2], q['count']] for q in c.d['parts']],
             cloth=[dict(P=f4(Yv(q['P']) * U), W=q['P'].shape[1], H=q['P'].shape[0], mat=q['q']['mat'], thick=q['q']['thick'], pull=q['q']['pull'], passes=q['q']['passes'], part=q['q']['part'], over=q['q']['over'], color=shade(q)) for q in cloth])
    import rounds; o['solids'].update(rounds.fit(o, **{k: float(os.environ[k.upper()]) for k in ('still', 'start') if k.upper() in os.environ})); [o['solids'].pop(n) for n in ('thighL', 'thighR', 'shinL', 'shinR')]
    json.dump(o, open(out, 'w')); print(out, os.path.getsize(out) // 1024, 'KB'); print('skirt joint', joint.round(3), 'top row', np.hypot(cloth[0]['P'][0, :, 0], cloth[0]['P'][0, :, 1]).round(3)[::3], 'low', np.hypot(cloth[0]['P'][-1, :, 0], cloth[0]['P'][-1, :, 1]).round(3)[::3])
