"""The moves he is shown in, one GLB each: idle, walk and run from recordings of real people, the saber forms from the game.
    python moves.py <body.npz> <cmu.h5> <humanoid_CMU_V2020.xml> <folder of takes> <out folder> [names]"""
import sys
from cycle import *; from man import *; import play, glb
body, h5, xml, takes, out, *only = sys.argv[1:]; r = Rig(body); src = None
def real():
    global src; src = src or Source(h5, xml); return src
def save(name, L, root, fps, extra=[]): r.helpers(L); glb.write(f'{out}/{name}.glb', r, meshes(r) + extra, {name: (L, root)}, fps=fps)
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
SET = dict(idle=lambda: idle(), walk=lambda: go('walk', [f'035_{i:02d}' for i in range(1, 17)] + ['007_06', '007_07'], (1.1, 1.7), 9, 'easy', 4), jog=lambda: go('jog', [f'035_{i}' for i in range(17, 27)] + [f'009_{i:02d}' for i in range(1, 12)], (3.0, 4.2), 10, 'run', 3),
           djemso=lambda: game('djemso', 'djemso', 'cuts'), ataru=lambda: game('ataru', 'ataru', 'cuts'), niman=lambda: game('niman', 'niman', 'cuts'), today=lambda: game('today', 'hands', 'run', False, how='run'))
for n in only or SET: SET[n]()
