"""WEARING THEM: the game's recorded moves on him with the new clothes falling as they will, and all of it packed for the stage (dress/stage.js).
python wear.py <cut.npz> <body-light.npz> <dressed.npz.pkl> <him.json: the man in the old copies> <folder of takes> <out.json> [idle,run,cuts]"""
from lap import *
from strap import strap, fittings
import copy, time, json, base64, pack
from pack import f4, u4, Yv
MOVES = dict(idle=('hands', 'idle', False, 'easy', 'hands idle'), run=('hands', 'run', False, 'run', 'hands run'), cuts=('djemso', 'cuts', True, 'grip', 'djemso cuts'), ready=('djemso', 'ready', True, 'grip', 'djemso ready'))
OLD = ('tunic', 'tabL', 'tabR', 'obi', 'bandL', 'bandR', 'innerL', 'innerR', 'fine0film', 'fine1film', 'fine2film', 'fine3film')      # what the new clothes take the place of
def raw(q): return np.frombuffer(base64.b64decode(q['b']), 'f4' if q['t'] == 'f4' else 'u4').reshape(q['n']).copy()
def u1(a): return dict(t='u1', n=list(a.shape), b=base64.b64encode(np.ascontiguousarray(a, 'u1').tobytes()).decode())
def i2(a, unit_): return dict(t='i2', u=unit_, n=list(a.shape), b=base64.b64encode(np.round(a / unit_).astype('<i2').tobytes()).decode())
LEE = .3             # with nothing to hold it down, his shirt would stand off his back like a sail at a speeder's pace: it takes so much of the air's push (its sleeves take all)
CALM = 1.            # how soon a swing dies away (a share a second), as his hips see it
class Wardrobe:
    def __init__(s, cut, body, dressed, style='strips'):
        """style: what goes over the tunic: the two `strips`, or for the `plain` one a leather strap over one shoulder; `ends`: the strips from the belt down (armour goes on above it); `bare`: nothing"""
        s.style = style; s.body = Body(body, dressed); s.cut = np.load(cut); r = s.r = s.body.r; trunk = s.body.G[:, 1:3].sum(1) < .3; s.rnd = Round(s.body.P[trunk], Hz(.96), Hz(1.30))
        s.tunic = tunic(s.body, s.cut, s.rnd); e = edges(s.cut['Q']); s.mesh = float(np.linalg.norm(s.cut['P'][e[:, 1]] - s.cut['P'][e[:, 0]], axis=1).mean()); fine = len(s.cut['Q']) > 5000; s.strips = [strip(s.body, s.cut, s.rnd, k, size=SIZE if fine else s.mesh, cols=COLS if fine else 5) for k in (1, -1)] if style in ('strips', 'ends') else [strap(s.body, s.cut, s.rnd)] if style == 'plain' else []; s.strips = [q for h, p in enumerate(s.strips) for q in ends(p, h)] if style == 'ends' else s.strips;          # (mesh: how wide its squares are)
        if style != 'strips': s.tunic['air'] = np.where(~s.tunic['sleeve'] & (s.tunic['P'][:, 2] > OBI[0]), LEE, 1.)
        s.pieces = [s.tunic, *s.strips]; s.layers = [(i + 1, 0, .0075) for i in range(len(s.strips))]; s.lay()
        home = np.concatenate([p['home'][(np.abs(p['home'][:, 2] - Hz(1.12)) < .10) & ~p.get('sleeve', np.zeros(len(p['P']), bool))] for p in s.pieces]); home = home[np.hypot(home[:, 0], home[:, 1]) < .22]; P, Q, R = sash(s.body, s.rnd, home, room=SNUG[2] - SNUG[1]); s.sash = dict(name='sash', P=P, Q=Q, W=tied(P, s.body.skin, soft=.05), R=R)
        s.on = [s.sash]
        for k in (1, -1): P, Q, _ = undershirt(s.cut, s.body, k); s.on.append(dict(name='under' + ('L' if k > 0 else 'R'), P=P, Q=Q, W=tied(P, s.body.skin, soft=.02), mat='tunic'))
        s.M, s.F = {}, {}
        for p in s.pieces: M = rounder(p['P'], p['Q'])[0]; s.M[p['name']] = M[:len(p['P'])]; s.F[p['name']] = p['Q']
        ft = s.M['tunic'] @ s.tunic['P']; T = tris(s.F['tunic']); s.sewn = []
        for k in (1, -1): P, Q, _ = collar(s.cut, k, bare=style != 'strips'); s.sewn.append(dict(name='collar' + ('L' if k > 0 else 'R'), P=P, T=tris(Q), Q=Q, mat='tunic', to='tunic', on=Sewn(P, ft, T)))
        d = cKDTree(np.concatenate([c['P'] for c in s.sewn])).query(s.tunic['P'])[0]; rim = np.unique(np.concatenate(rims4(s.tunic['Q']))); rim = rim[s.tunic['P'][rim, 2] < Hz(1.02)]; h = cKDTree(s.tunic['P'][rim]).query(s.tunic['P'])[0]; s.tunic['firm'] = 1 + 24 * (1 - smoothstep(d, .008, .020)) + 14 * (1 - smoothstep(h, .008, .024)); s.seams()          # (under the collar and along its hems it is sewn double)
    def lay(s):
        """the front of the skirt goes with his thighs, and cloth of some weight does not crumple (lap.py)"""
        t = s.tunic; half, share = halves(t['P'], t['Q']); s.apart(half, share); part = np.where(share > .5, half, 2); H, S_ = [half], [share]; E, L = struts(t['P'], t['P'][:, 2] < OBI[0] - .004, part); s.brace(t, E, L)
        for p in s.strips:
            if p.get('hangs') is False: H.append(np.zeros(len(p['P']), int)); S_.append(np.zeros(len(p['P'])))          # (a strap ends at the belt)
        for h, p in ((p.get('half', i), p) for i, p in enumerate(p for p in s.strips if p.get('hangs', True))):          # (the strips are lined: they neither fold up nor roll in from their edges)
            R, C = p['shape']; P = p['P']; H.append(np.full(len(P), h)); S_.append((P[:, 1] < 0) * (P[:, 2] < OBI[0]) * 1.); i = np.arange(R * C).reshape(R, C); m = C // 2; u = max(int(round(.10 / np.linalg.norm(np.diff(P.reshape(R, C, 3)[:, m], axis=0), axis=1).mean())), 2)
            for a, b, k in ((i[:-u], i[u:], .86), (i[:, 0], i[:, -1], .95), (i[:, 0], i[:, m], .95), (i[:, m], i[:, -1], .95), (i[:-u, 0], i[u:, -1], .93), (i[:-u, -1], i[u:, 0], .93)): E = np.stack([a, b], -1).reshape(-1, 2); q = P[E]; E = E[(q[..., 2] < OBI[0] + .02).all(1) & (np.sign(q[..., 1]).sum(1) != 0)]; s.brace(p, E, -k * np.linalg.norm(P[E[:, 1]] - P[E[:, 0]], axis=1))
        for p, g in zip(s.pieces, S_): p['leash'] = np.where(p['P'][:, 2] < OBI[0] - .01, nearness(p['P'], g, p is not t), p['leash'])
        s.lap = Lap(s.body, Out(s.cut)); s.lap.take(np.concatenate([p['P'] for p in s.pieces]), np.concatenate(H), np.concatenate(S_), np.concatenate([np.maximum(OBI[0] - p['P'][:, 2], 0) * (LEAN if p is not t else 0) for p in s.pieces]))
    def apart(s, half, share):
        """Each half of the skirt's front feels its own thigh and not the other. (Hers are close together: at every step the one that rose caught the other half by its edge and turned it back)"""
        if HER: t = s.tunic['thick']; [t.__setitem__((np.flatnonzero((share > .5) & (half == h)), 4 - h), -1.) for h in (0, 1)]
    def brace(s, p, E, L): p['E'], p['L'], p['EA'] = np.r_[p['E'], E], np.r_[p['L'], L], np.r_[p['EA'], np.full(len(E), 1e-4)]
    def seams(s):
        """stitches: along the collar, the hem, the slit and the edges of the strips"""
        todo = []; add = lambda name, to, mat, parts: s.sewn.append(dict(name=name, to=to, mat=mat, stitch=True, P=np.concatenate([p for p, _ in parts]), T=np.concatenate([t + sum(len(q) for q, _ in parts[:i]) for i, (_, t) in enumerate(parts)])))
        for c in s.sewn[:2]:          # (on the collar's outer edge none where the band turns under the strip)
            G = c['P'].reshape(-1, len(BAND), 3); N = look.normals(c['P'], c['T']).reshape(G.shape); e = G[:, 5]; nape = np.flatnonzero((e[:, 1] > .03) & (np.abs(e[:, 0]) < Wx(.085))); chest = np.flatnonzero((e[:, 1] < 0) & (e[:, 2] < Hz(1.525)))[:-1]; nape, chest = (nape, chest) if s.style == 'strips' else (np.arange(len(e) - 1), [])
            todo.append((c['name'], [dashes(G[:-1, 3], N[:-1, 3]), *[dashes(G[i, 5], N[i, 5]) for i in (nape, chest) if len(i) > 2]]))
        for n, o in todo: add('stitch ' + n, n, 'tunic', o)
        F = s.M['tunic'] @ s.tunic['P']; T = tris(s.F['tunic']); N = look.normals(F, T); par = []
        for q, n, w, L in edge_line(F, s.F['tunic'], N, 0, lambda q: q[:, 2].min() < .8 and np.ptp(q[:, 0]) > .2):
            hem = np.abs(w[:, 2]) > .5; k = np.flatnonzero(~hem & np.roll(hem, 1)); w = np.stack([gaussian_filter1d(w[:, i], 1, mode='wrap') for i in range(3)], 1); lo = q[:, 2] < q[:, 2].min() + .025; st = int(np.flatnonzero(lo & ~np.roll(lo, 1))[0]) if (lo & ~np.roll(lo, 1)).any() else 0; o = np.roll(np.arange(len(q)), -st); m = lo[o]; i = o[:int(np.argmin(m)) if not m.all() else len(o)]; line = q[i] + unit(w[i]) * .013; par.append(dashes(line, n[i]))
        add('stitch hem', 'tunic', 'tunic', par)
        for p in s.strips:
            if p.get('hangs') is False: s.fitted(p); continue
            R, C = p['shape']; G = (s.M[p['name']] @ p['P']).reshape(R, C, 3); N = look.normals(G.reshape(-1, 3), tris(p['Q'])).reshape(R, C, 3); u = lambda a, b, k: a + (b - a) * k; par = []
            for j, j2 in ((0, 1), (C - 1, C - 2)): w = np.linalg.norm(G[:, j2] - G[:, j], axis=1, keepdims=True); par.append(dashes(u(G[:, j], G[:, j2], .009 / w)[1:-1], N[1:-1, j]))
            for i, i2_ in ((0, 1), (R - 1, R - 2)): w = np.linalg.norm(G[i2_] - G[i], axis=1, keepdims=True); par.append(dashes(u(G[i], G[i2_], .012 / w), N[i]))
            add('stitch ' + p['name'], p['name'], 'tabard', par)
        for q in s.sewn[2:]:
            c = next((c for c in s.sewn[:2] if c['name'] == q['to']), None); q['on'] = Sewn(q['P'], c['P'], c['T'], K=12) if c else Sewn(q['P'], s.M[q['to']] @ next(p for p in s.pieces if p['name'] == q['to'])['P'], tris(s.F[q['to']]), K=12)
    def fitted(s, p):
        """a strap's stitches along both edges, and what is on it"""
        R, C = p['shape']; G = (s.M[p['name']] @ p['P']).reshape(R, C, 3); N = look.normals(G.reshape(-1, 3), tris(p['Q'])).reshape(R, C, 3); par = []
        for j, j2 in ((0, 1), (C - 1, C - 2)): w = np.linalg.norm(G[:, j2] - G[:, j], axis=1, keepdims=True); par.append(dashes((G[:, j] + (G[:, j2] - G[:, j]) * .0042 / w)[1:-1], N[1:-1, j], long=.0055, gap=.0045, wide=.0013))
        s.sewn.append(dict(name='stitch ' + p['name'], to=p['name'], mat='tunic', stitch=True, P=np.concatenate([a for a, _ in par]), T=np.concatenate([t + sum(len(a) for a, _ in par[:i]) for i, (_, t) in enumerate(par)])))
        s.sewn += [dict(q, to=p['name']) for q in fittings(dict(p, P=G.reshape(-1, 3)), None)]
    def fall(s, takes, key, loops=1, subs=int(os.environ.get('SUBS', 16)), settle=(35, 70, 60), most=int(os.environ.get('FRAMES', 0)), plan=None):
        """one move, the clothes settled first: what the solver holds at every frame, his place on the ground taken off again"""
        f, name, armed, how, _ = MOVES[key]; t, L, root, r2 = pack.move(s.r, f'{takes}/{f}.json', name, armed, how); L = {n: L[n] for n in s.r.names if n in L}; K = pack.onto(s.r, t)[2]; g = (t.g - t.g[0]) * K * [1, 1, 0]
        sim = s.sim = Sim(s.body, s.pieces, s.layers, damp=4., lap=s.lap); sim.self = (.004, max(.013, .8 * s.mesh), .003, .030); H0 = np.concatenate([p['P'] for p in s.pieces]); H1 = sim.H; a, b, c = settle; J = between_poses(s.body, L, root, 0.)
        for i in range(a): k = float(smoothstep(np.array(i / (a - 5.)), 0, 1)); sim.frame(J, H=H0 + (H1 - H0) * k, subs=subs)
        for i in range(b): sim.frame(between_poses(s.body, L, root, float(smoothstep(np.array(i / (b - 5.)), 0, 1))), subs=subs)
        sim.k['damp'] = 1.5; Js = []
        for i in range(t.n): one = {n: L[n][i:i + 1] for n in L}; W, X = s.r.worlds(one, root[i:i + 1]); Js.append((np.stack([W[n][0] for n in s.r.names]), np.stack([X[n][0] for n in s.r.names]), np.stack([s.r.at(n) for n in s.r.names])))
        for i in range(c): sim.frame(Js[0], subs=subs)
        sim.k['damp'] = CALM; out = []; step = g[-1] - g[-2] if t.n > 1 else 0 * g[0]; lap = g[-1] + step;
        for l in range(loops):
            for i in plan or range(min(most or t.n, t.n)):
                at = g[i] + lap * l; W, X, B = Js[i]; x = sim.frame((W, X + at, B), subs=subs)
                if l == loops - 1: out.append(x - at)
        return np.array(out), Js, t
    def shown(s, X, Js):
        """every piece as it is drawn, frame by frame: name -> (frames, points, 3)"""
        out = {}; o = np.cumsum([0] + [len(p['P']) for p in s.pieces])
        for i, p in enumerate(s.pieces): out[p['name']] = np.stack([s.M[p['name']] @ calm(x[o[i]:o[i + 1]], p['Q'], s.mesh) for x in X])
        i = under_strips(s); over = lambda k: ([out[p['name']][k] for p in s.strips], [p['Q'] for p in s.strips]); [out['tunic'].__setitem__((k, i), beneath(F[i], *over(k))) for k, F in enumerate(out['tunic']) if len(i)]
        N = {n: [look.normals(F, tris(s.F[n])) for F in out[n]] for n in s.F}
        for c in s.sewn:
            if c['to'] not in N: t = next(q for q in s.sewn if q['name'] == c['to']); N[c['to']] = [look.normals(F, t['T']) for F in out[c['to']]]
            out[c['name']] = np.stack([c['on'].at(F, M) for F, M in zip(out[c['to']], N[c['to']])])
            if c['name'].startswith('collar'): out[c['name']] = np.stack([beneath(P, *over(k)) for k, P in enumerate(out[c['name']])])
        
        for q in s.on: out[q['name']] = np.stack([skin_to(q['P'], q['W'], *J) for J in Js[:len(X)]])
        return out
    def drawn(s):
        """what is drawn: name, material, its triangles, how thick, its rest places"""
        return [*[dict(name=p['name'], mat=m, T=tris(p['Q']), Q=p['Q'], thick=t, rest=p['P']) for p, m, t in ((p, 'tunic' if p is s.tunic else p.get('mat', 'tabard'), .0022 if p is s.tunic else p.get('solid', .0030)) for p in s.pieces)], *[dict(name=q['name'], mat=q.get('mat', 'tabard'), T=tris(q['Q']), Q=q['Q'], thick=0, rest=q['P']) for q in s.on], *[dict(name=c['name'], mat=c['mat'], T=c['T'], Q=c.get('Q'), thick=0, rest=c['P'], stitch=c.get('stitch')) for c in s.sewn]]
def calm(X, Q, mesh, a=.35, b=.75):
    """spikes taken down: a point that stands out of its neighbours by more than a fold of this cloth can (a share of its squares) goes back towards them"""
    n = len(X); e = edges(Q); e = np.r_[e, e[:, ::-1]]; s_ = np.zeros((n, 3)); np.add.at(s_, e[:, 0], X[e[:, 1]]); d = ((s_ + X) / (np.bincount(e[:, 0], minlength=n) + 1.)[:, None] - X); N = look.normals(X, tris(Q)); d = (d * N).sum(1); return X + N * (d * smoothstep(np.abs(d), a * mesh, b * mesh))[:, None]
def beneath(P, S, Q, lay=.0015, rise=.8, reach=.035):
    """the shirt and its collar where a strip lies over them: pressed in under it, and beyond the strip's edge no higher than cloth can rise from there"""
    S_, N_, I_ = [], [], []
    for s, q in zip(S, Q): r = np.unique(np.concatenate(rims4(q))); e = edges(q); e = np.r_[e, e[:, ::-1]]; m = np.zeros_like(s); np.add.at(m, e[:, 0], s[e[:, 1]]); m = m / np.bincount(e[:, 0], minlength=len(s))[:, None] - s; n = look.normals(s, tris(q)); m = unit(m - n * (m * n).sum(1, keepdims=True)); w = np.zeros(len(s)); w[r] = 1; S_.append(s); N_.append(n); I_.append(m * w[:, None])
    S_, N_, I_ = map(np.concatenate, (S_, N_, I_)); d, b = cKDTree(S_).query(P); D = P - S_[b]; h = (D * N_[b]).sum(1); most = -lay + rise * np.maximum(-(D * I_[b]).sum(1), 0); return P - N_[b] * (np.maximum(h - most, 0) * (d < reach))[:, None]
def under_strips(w): t = w.tunic; return np.zeros(0, int) if not w.strips else np.flatnonzero(~t['sleeve'] & (t['P'][:, 2] > OBI[1]) & (cKDTree(np.concatenate([p['P'] for p in w.strips])).query(t['P'])[0] < .035))          # (the shirt that was put on beneath the strips, above the sash)
def valleys(X, Q, near=2, far=9, a=(.0005, .0035, .20), b=(.0015, .0100, .20)):
    """the shade in the folds, worked out from the folds themselves at every frame: how far each spot lies below what is round about it"""
    n = X.shape[1]; e = np.unique(np.sort(edges(Q), 1), axis=0); A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr() + sp.identity(n); D_ = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; T = tris(Q); out = []
    for P in X:
        N = look.normals(P, T); q = P; d = []
        for i in range(far):
            q = D_ @ q
            if i + 1 in (near, far): d.append(((q - P) * N).sum(1))
        out.append(np.clip(1 - a[2] * smoothstep(d[0], *a[:2]) - b[2] * smoothstep(d[1], *b[:2]) + .05 * smoothstep(-d[0], .0004, .003), .3, 1.1))
    return np.array(out)
def made(cut, body, dressed, style='strips'):
    """the clothes made up, kept beside the cut until the cut or one of these scripts changes"""
    import pickle; kept = cut + ('.made' if style == 'strips' else f'.{style}.made'); src = [cut] + [os.path.join(H_, f) for f in ('wear.py', 'sew.py', 'outfit.py', 'garment.py', 'shell.py', 'tailor.py', 'lap.py', *(['strap.py'] if style == 'plain' else []))]
    if os.path.exists(kept) and os.path.getmtime(kept) > max(map(os.path.getmtime, src)): return pickle.load(open(kept, 'rb'))
    w = Wardrobe(cut, body, dressed, style); w.cut = dict(w.cut); pickle.dump(w, open(kept, 'wb')); return w
def loops_of(Q):
    """the open edges in order"""
    return [np.array(l) for l in rims4(Q)]
def him(ward, src, runs, out):
    """the man for the stage: what he wore, less what the new clothes take the place of, the belt let out or taken in to the new sash"""
    d = json.load(open(src)); k = d['unit']; by = {p['name'].split('__')[2]: p for p in d['pieces']}; lab = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1) * k; ob = lab(raw(by['obi']['P'])); a = np.radians(np.arange(ward.sash['R'].shape[1]) * 360. / ward.sash['R'].shape[1] - 180); th = np.arctan2(ob[:, 0], -ob[:, 1]); R = np.hypot(ob[:, 0], ob[:, 1]); near = np.abs(ob[:, 2] - Hz(1.12)) < her(.045, .035)
    old = np.array([np.quantile(R[near & (np.abs((th - t + np.pi) % (2 * np.pi) - np.pi) < .12)], .9) for t in a]); new = ward.sash['R'][len(ward.sash['R']) // 4:-len(ward.sash['R']) // 4].max(0); by_ = gaussian_filter1d(new - old, 2, mode='wrap'); print('belt let out by (mm)', (by_ * 1000).round(1)[::9])
    for n in ('belt', 'strap', 'buckle', 'buckle2', 'capsule0', 'capsule1', 'capsule2', 'pouchB', 'pouchB2', 'pouchL', 'fine5film', 'fine6', 'fine7film'):
        P = lab(raw(by[n]['P'])); t = np.arctan2(P[:, 0], -P[:, 1]); whole = n not in ('belt', 'strap', 'fine5film', 'fine7film'); m = np.interp(np.arctan2(P[:, 0].mean(), -P[:, 1].mean()) if whole else t, a, by_, period=2 * np.pi); u = unit(P[:, :2].mean(0)) if whole else unit(P[:, :2]); P[:, :2] += u * (m if whole else m[:, None]); by[n]['P'] = f4(Yv(P) / k)
        near = cKDTree(ward.sash['P']).query(lab(raw(by[n]['P'])))[1]; near = np.full(len(P), cKDTree(ward.sash['P']).query(lab(raw(by[n]['P'])).mean(0))[1]) if whole else near; w_ = ward.sash['W'][near]; o_ = np.argsort(-w_, 1)[:, :4]; q_ = np.take_along_axis(w_, o_, 1); J_ = [j['n'] for j in d['joints']]; by[n]['i'], by[n]['w'] = u4(np.array([J_.index(m) for m in ward.r.names])[o_]), f4(q_ / q_.sum(1, keepdims=True))          # (and it goes with the sash under it)
    b = by['body']; P, T = lab(raw(b['P'])), raw(b['T']).astype(int); T = T[(neckline(P)[T] > -.045).any(1)]; b['T'] = u4(T); d['pieces'] = [p for p in d['pieces'] if p['name'].split('__')[2] not in OLD]; d['cloth'] = []
    h = by['hands']; P, T = lab(raw(h['P'])), raw(h['T']).astype(int); r = ward.r; keep = np.zeros(len(P), bool)
    for S_ in ('.L', '.R'): b_, c_ = r.head['forearm' + S_], r.head['hand' + S_]; u = unit(c_ - b_); keep |= ((P - b_) @ u > .905 * np.linalg.norm(c_ - b_)) & (P[:, 0] * (1 if S_ == '.L' else -1) > 0)
    h['T'] = u4(T[keep[T].all(1)]); d['worn'] = []      # (his skin ends inside the bracers)
    for q in ward.drawn():
        n = q['name']; clips = {}
        for c, X in runs.items():
            clips[c] = dict(i2(Yv(X[n]) / k, .0001 / k))
            if q['Q'] is not None: clips[c]['paint'] = u1(np.round(valleys(X[n], q['Q'], **(dict(near=1, far=3, a=(.0001, .0011, .34), b=(.0003, .0020, .16)) if n == 'sash' else {})) * 200))
        d['worn'].append(dict(name=n, mat=q['mat'], thick=q['thick'] / k, T=u4(q['T']), rest=f4(Yv(q['rest']) / k), rims=[l.tolist() for l in loops_of(q['Q'])] if q['thick'] else [], ink=not q.get('stitch'), shade=.42 if q.get('stitch') else 1., clips=clips))
    d['clips'] = {c: q for c, q in d['clips'].items() if c in runs}; d['today'] = {c: q for c, q in d['today'].items() if c in runs}; json.dump(d, open(out, 'w')); print(out, os.path.getsize(out) // 1024, 'KB')
if __name__ == '__main__':
    cut, body, dressed, src, takes, out = sys.argv[1:7]; keys = (sys.argv[7] if len(sys.argv) > 7 else 'idle').split(','); t0 = time.time(); w = made(cut, body, dressed); print('made up', round(time.time() - t0, 1), 's'); runs = {}
    for q in keys:          # (REUSE=1: the fall worked out last time, for a change in what is sewn on or drawn)
        t0 = time.time(); kept = f'{out}.{q}.npz'
        if os.environ.get('REUSE') and os.path.exists(kept): z = np.load(kept); X, Js = z['X'], list(zip(z['W'], z['Y'], z['B'])); print(q, len(X), 'frames as they were')
        else:
            X, Js, t = w.fall(takes, q, loops=3 if q == 'run' else 1); print(q, len(X), 'frames', round(time.time() - t0, 1), 's; still moving', round(float(np.linalg.norm(w.sim.a['v'], axis=1).mean()), 3), 'm/s'); W_, Y_, B_ = map(np.stack, zip(*Js)); np.savez(kept, X=X.astype('f4'), W=W_, Y=Y_, B=B_)
        runs[MOVES[q][4]] = w.shown(X, Js)
    him(w, src, runs, out)
