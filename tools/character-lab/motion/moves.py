"""The moves he is shown in, one GLB each: idle, walk and run from recordings of real people, the saber forms from the game.
    python moves.py <body.npz> <cmu.h5> <humanoid_CMU_V2020.xml> <folder of takes> <out folder, or one .glb for all of them together> [names]"""
import json, os, sys
from cycle import *; from man import *; import play, glb
body, h5, xml, takes, out, *only = sys.argv[1:]; r = Rig(body); src = None; together, held = {}, []
def real():
    global src; src = src or Source(h5, xml); return src
def save(name, L, root, fps, extra=[]):
    r.helpers(L)
    if out.endswith('.glb'): together[name] = (L, root, fps); held.extend(extra)
    else: glb.write(f'{out}/{name}.glb', r, meshes(r) + extra, {name: (L, root)}, fps=fps)
def hands(R):
    for S in ('.L', '.R'):
        for g in FINGERS:
            for i in (1, 2, 3): R[f'{g}{i}{S}'] = R['hand' + S]
    return R
def nod(R, a):
    """the head up by that many degrees, half of it in the neck"""
    x = qrot(R['chest'], np.array([1., 0, 0])); R['neck'] = qmul(qaxis(x, np.full(len(x), -D(a / 2))), R['neck']); R['head'] = qmul(qaxis(x, np.full(len(x), -D(a))), R['head'])
def go(name, clips, want, K, how, up=0):
    s = real(); A = strides(s, clips, want=want); q, X, sp, T = mean(A, s=s); q = unit(soften(q, K)); X = soften(X, K); q = np.concatenate([q, q[:1]]); X = np.concatenate([X, X[:1]]); R, root, k = onto(r, s, q, X); hands(R); nod(R, up); R, root, down = plant(r, R, root, sp * k, T)
    print(name, len(A), 'strides of real people,', round(sp * k, 2), 'm/s,', round(T, 3), 's'); save(name, fingers(r, r.local(R), {'.L': how, '.R': how}, len(q)), root, 64 / T)
def idle(name='idle', clip='077_02', a=0, b=400, m=40, up=20):
    s = real(); Q, X = s.clip(clip); Q, X = Q[a:b], X[a:b]; Q = Q * np.where(np.cumprod(np.concatenate([np.ones((1, Q.shape[1])), np.where((Q[1:] * Q[:-1]).sum(-1) < 0, -1, 1)]), 0) < 0, -1, 1)[..., None]; Q = unit(smooth(Q, 2.2, axis=0, mode='nearest')); X = smooth(X, 2.2, axis=0, mode='nearest')
    f = qrot(Q[:, 0], np.array([0, -1., 0])).mean(0); turn = qaxis([0, 0, 1], -np.arctan2(f[0], -f[1])); Q = qmul(turn, Q); X = qrot(turn, X - X[:1, :1] * [1, 1, 0]); Q = seamless(Q, len(Q) - m, True); X = seamless(X, len(X) - m); Q = np.concatenate([Q, Q[:1]]); X = np.concatenate([X, X[:1]])
    R, root, k = onto(r, s, Q, X); R = evenly(r, hands(R)); nod(R, up); R, root = still(r, R, root); print(name, round(len(Q) * DT, 1), 's'); save(name, fingers(r, r.local(R), {'.L': 'easy', '.R': 'easy'}, len(Q)), root, 1 / DT)
def game(name, file, move, armed=True, a=0, b=None, how='easy'):
    t = play.Take(f'{takes}/{file}.json', move); R, root, K = play.onto(r, t); R = play.solve(r, t, R, root, K); extra = []; H = {'.L': how, '.R': how}
    if armed: w = play.wield(r, t, R, root, K); extra = play.saber(r); H = {'.R': 'grip', '.L': [('easy', 1 - w), ('grip', w)]}
    L = r.local(R); fingers(r, L, H, t.n); print(name, 'from the game,', round(t.v.max() * K, 2), 'm/s'); save(name, {k: v[a:b] for k, v in L.items()}, root[a:b], 60, extra)
def back(L, root, m):
    """The last m frames eased into the first one, so that a move can go round and round."""
    k = np.linspace(0, 1, m); k = (k * k * (3 - 2 * k))[:, None]; root = root.copy(); root[-m:] = root[-m:] * (1 - k) + root[0] * k
    for n, q in L.items(): q = q.copy(); a = np.broadcast_to(q[0], (m, 4)); t = q[-m:] * np.where((q[-m:] * a).sum(1, keepdims=True) < 0, -1, 1); q[-m:] = unit(t * (1 - k) + a * k); L[n] = q
    return L, root
def stand(name='stand'):
    """the stance he was approved in (stood.py wrote it down)"""
    st = json.load(open(f'{takes}/stance.json')); save(name, r.local(r.apart({n: np.array([st[n][0]] * 2) for n in r.main if n in st}, [0, -1., 0], True)), np.array([st['hips'][1]] * 2), 1)
def stride(name, file, move, a=60, least=20):
    """one stride of the game's, from landing to landing, as a loop: the number of frames after which every joint is back where it was"""
    t = play.Take(f'{takes}/{file}.json', move); q = np.concatenate(list(np.moveaxis(t.R, 1, 0)), 1); off = [np.median(np.abs(q[k:] - q[:-k]).max(1)) for k in range(least, 90)]; k = least + int(np.argmax(np.array(off) < 1.6 * min(off))); R, root, K = play.onto(r, t); R = play.solve(r, t, R, root, K); L = fingers(r, r.local(R), {'.L': 'run', '.R': 'run'}, t.n)
    print(name, k, 'frames a stride,', round(off[k - least], 4), 'off at the seam,', round(t.v.max() * K, 2), 'm/s'); L, root = {n: np.concatenate([v[a:a + k], v[a:a + 1]]) for n, v in L.items()}, np.concatenate([root[a:a + k], root[a:a + 1]]); save(name, L, root, 60)
def combo(name, file, move, a=0, b=None, m=22):
    """a saber form's cuts, coming back to where they began"""
    t = play.Take(f'{takes}/{file}.json', move); R, root, K = play.onto(r, t); R = play.solve(r, t, R, root, K); w = play.wield(r, t, R, root, K); extra = play.saber(r); L = r.local(R); fingers(r, L, {'.R': 'grip', '.L': [('easy', 1 - w), ('grip', w)]}, t.n); L, root = back({k: v[a:b] for k, v in L.items()}, root[a:b], m); print(name, len(root), 'frames'); save(name, L, root, 60, extra)
SET = dict(stand=stand, run=lambda: stride('run', 'run', 'run'), combo=lambda: combo('djem so', 'djemso', 'cuts'), idle=lambda: idle(), walk=lambda: go('walk', [f'035_{i:02d}' for i in range(1, 17)] + ['007_06', '007_07'], (1.1, 1.7), 9, 'easy', 4), jog=lambda: go('jog', [f'035_{i}' for i in range(17, 27)] + [f'009_{i:02d}' for i in range(1, 12)], (3.0, 4.2), 10, 'run', 3),
           djemso=lambda: game('djemso', 'djemso', 'cuts'), ataru=lambda: game('ataru', 'ataru', 'cuts'), niman=lambda: game('niman', 'niman', 'cuts'), today=lambda: game('today', 'hands', 'run', False, how='run'))
for n in only or [n for n in SET if n not in ('stand', 'run', 'combo')]: SET[n]()
if together: glb.write(out, r, meshes(r) + held, together); print(out, os.path.getsize(out) // 1024, 'KB')
