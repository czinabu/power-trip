"""THE LIGHT VERSION ON THE STAGE: the moves of wear.py worked out by live.c, as a browser would, and packed for dress/stage.mjs and dress/film.mjs.
live_film.py <cut.npz> <body-light.npz> <dressed.npz.pkl> <him.json> <takes> <out.json> <moves> [small steps]"""
import sys; cut, body, dressed, src, takes, out, keys, subs = [*sys.argv[1:8], int((sys.argv[8:] or [8])[0])]; sys.argv = sys.argv[:1]
from live import *; import wear
w = made(cut, body, dressed); runs = {}; S0 = wear.Sim
for key in keys.split(','):
    kept = []
    class Keep(S0):          # (settled by the lab's own solver, the state it begins the move in handed on)
        def frame(s, J, H=None, **k):
            s.count = getattr(s, 'count', 0) + 1
            if s.count == 151: kept.append((s.a['x'].copy(), s.a['v'].copy()))
            return S0.frame(s, J, H, **k)
    wear.Sim = Keep; w.fall(takes, key, subs=subs, settle=(30, 70, 50), plan=[0]); wear.Sim = S0
    L = Live(w, subs); L.begin(*kept[0]); M, lap = played(w, takes, key); B = np.stack([w.r.at(n) for n in w.r.names]); f, name, armed, how, clip = MOVES[key]
    t = pack.move(w.r, f'{takes}/{f}.json', name, armed, how)[0]; K = pack.onto(w.r, t)[2]; g = (t.g - t.g[0]) * K * [1, 1, 0]; ms = []
    for go in range(2 if key == 'run' else 1):          # (a run is on its second round when it is filmed)
        X, Js = [], []
        for i, (W, Y) in enumerate(M): t0 = time.perf_counter(); x = L.frame((W, Y + lap * go)); ms.append(time.perf_counter() - t0); X.append(x - (g[i] + lap * go)); Js.append((W, Y - g[i], B))
    print(key, len(X), 'frames,', round(np.median(ms) * 1000, 2), 'ms each here'); runs[clip] = w.shown(np.array(X), Js)
D = w.drawn          # (what lies hidden under the strips is not drawn)
def drawn(): q = D(); q[0] = dict(q[0], T=tris(w.tunic['Q'][~w.tunic['unseen'][w.tunic['Q']].all(1)])); return q
w.drawn = drawn; him(w, src, runs, out)
