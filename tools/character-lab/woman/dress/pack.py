"""HER IN THE JEDI'S CLOTHES, FOR HER LIVE PAGE (page/): what is hers (head, hair, neck and hands, as her head round made them), what stays still on her (belt, sash, boots, bracers, trousers, the edge of the shirt
underneath) and how she moves. The cloth itself comes in files as the game reads them (../../game/pack_over.py) and is moved by the game's own code: nothing of it is worked out beforehand.
pack.py <cut.npz> <body-light.npz> <dressed.npz.pkl> <takes> <figure.json> <out folder> <wraps.pkl> <veil.json>          (wraps.pkl: her wrapped forearms, ../../dress/wraps.py; they take the bracers' place. veil.json: veil.py's; it goes on her own figure)
Two rests: her own arms hang as she was modelled, her clothes were cut with the arms held further out (closet.py lifted). `lift` in dress.json is the turn from the one to the other; the page lays both on the same pose."""
import os, sys; os.environ['WEARER'] = 'her'; cut, body, dressed, takes, figure, out, wraps, veil = sys.argv[1:9]; sys.argv = sys.argv[:1]; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../../cloth'))
from live import *; from pack import Yq; import pickle, subprocess, tempfile
w = made(cut, body, dressed); r = w.r; K = .71; k = K * 1.18; os.makedirs(out, exist_ok=True);
# the moves: every joint's own turn at every 60th of a second, where her hips are and how far she has come (metres, the clothes' rest)
moves, names = {}, None
for key, name in (('stand', 'idle'), ('run', 'run'), ('fight', 'cuts')):
    f, m, armed, how, _ = MOVES[name]; t, L, root, r2 = pack.move(r, f'{takes}/{f}.json', m, armed, how); Kl = pack.onto(r, t)[2]; moves[key] = dict(n=t.n, armed=armed, L={n: np.broadcast_to(q, (t.n, 4)) for n, q in L.items()}, root=root[:t.n], g=(t.g - t.g[0]) * Kl * [1, 1, 0])
names = r2.names; up = {n: r2.parent(n) for n in names}; arm = lambda n: 'R' if n == 'saber' else n.split('.')[1][0] if '.' in n and n.split('.')[0].rstrip('123') in ('upperarm', 'forearm', 'hand', *FINGERS) else None
D = json.load(open(figure)); num = {b['n']: i for i, b in enumerate(D['bones'])}; theirs = lambda n: n.replace('~', '_twist').replace('^', '_bend'); at = {}
for b in D['bones']: at[b['n']] = np.array(b['t'], float) + (at[D['bones'][b['p']]['n']] if b['p'] >= 0 else 0)
lab = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1); own = {n: lab(at[n]) for n in at}; lift = {}
for S_, m in (('L', 1), ('R', -1)): lift[S_] = qaxis(np.array([0, 1., 0]), -np.radians(LIFT) * m); a, b = own[f'upperarm.{S_}'], own[f'hand.{S_}']; assert np.linalg.norm(a + qrot(lift[S_], b - a) - r.at(f'hand.{S_}')) < 2e-4, 'the two rests do not agree'
one = np.array([1., 0, 0, 0]); turn = lambda n: one if n is None or arm(n) is None else qpow(lift[arm(n)], .5) if n.startswith('upperarm') and '^' in n else lift[arm(n)]
# her walk: from her head round, recorded from real people; taken over to the clothes' rest, and how fast she goes told by the foot she stands on
raw_ = lambda q: np.frombuffer(base64.b64decode(q['b']), '<f4'); T = {(c['n'], c['path']): (raw_(c['t']), raw_(c['v'])) for c in D['moves']['walk']}; end = T['hips', 'translation'][0][-1]; one_ = int(round(end * 60)); n = 3 * one_ + 1; ts = np.arange(n) / one_ * end; L = {}
def sampled(t, v):
    u = ts % end; i = np.clip(np.searchsorted(t, u, 'right') - 1, 0, max(len(t) - 2, 0)); j = np.minimum(i + 1, len(t) - 1); f = np.clip((u - t[i]) / np.maximum(t[j] - t[i], 1e-9), 0, 1)[:, None]; a, b = v[i], v[j]; b = b * np.where((a * b).sum(1, keepdims=True) < 0, -1, 1) if v.shape[1] == 4 else b; q = a * (1 - f) + b * f; return q / np.linalg.norm(q, axis=1, keepdims=True) if v.shape[1] == 4 else q
for n_ in names:
    if (theirs(n_), 'rotation') not in T: continue
    t, v = T[theirs(n_), 'rotation']; q = sampled(t, v.reshape(-1, 4)); q = np.stack([q[:, 3], q[:, 0], -q[:, 2], q[:, 1]], 1); L[n_] = qmul(qmul(np.broadcast_to(turn(up[n_]), q.shape), q), np.broadcast_to(qinv(turn(n_)), q.shape))
root = lab(sampled(T['hips', 'translation'][0], T['hips', 'translation'][1].reshape(-1, 3))); full = {n_: L.get(n_, np.tile(one, (n, 1))) for n_ in names}; X = r2.worlds(full, root)[1]; F = np.stack([X['toes.L'], X['toes.R']]); v = np.gradient(F[..., 1], ts, axis=1); low = F[..., 2] < F[..., 2].min() + .012; speed = float(np.median(v[low])); print('she walks at', round(speed, 2), 'm/s; a round', round(end, 2), 's')
moves['walk'] = dict(n=n, armed=False, L=full, root=root, g=np.c_[0 * ts, -speed * ts, 0 * ts], lap=one_)
def back(c, over=20):
    """how many frames before its end a move stands as it does at its end, so that it can go round without a stumble (cloth/page/pack_page.py)"""
    q = np.stack([c['L'][n_] for n_ in names if n_ in c['L']], 1); x = c['root']; e = c['n'] - 1 - over; f = np.arange(over); cost = np.array([(1 - (q[e + f] * q[s + f]).sum(-1) ** 2).sum(-1).mean() + 40 * ((x[e + f] - x[s + f]) ** 2).sum(-1).mean() for s in range(0, e - 30)]); s = int(np.argmax(cost < 1.25 * cost.min())); return e - s
moves['run']['lap'] = back(moves['run']); print('the run goes round after', moves['run']['lap'], 'frames')
said = {key: dict(n=c['n'], armed=c['armed'], lap=c.get('lap', 0), root=f4(Yv(c['root']) / k), g=f4(Yv(c['g']) / K), q={n_: f4(Yq(c['L'][n_])) for n_ in names if n_ in c['L'] and np.abs(c['L'][n_] - one).max() > 1e-6}) for key, c in moves.items()}
# what stays still on her: today's pieces as they were carried over (dress.py), the belt taken in to the new sash (wear.py him), the sash and the undershirt
joints = [dict(n=n_, p=names.index(up[n_]) if up[n_] else -1, t=(Yv(r2.at(n_) - (r2.at(up[n_]) if up[n_] else 0)) / k).round(6).tolist()) for n_ in names]; pieces = []
for p in pickle.load(open(dressed, 'rb')):
    if p['mat'] in (None, 'skin', 'eyes', 'sclera', 'hair'): 
        if p['name'].split('__')[2] != 'body': continue
    use, T_ = np.unique(p['T'], return_inverse=True); W = p['W'][use]; i = np.argsort(-W, 1)[:, :4]; s = np.take_along_axis(W, i, 1); get = lambda key: None if p[key] is None else f4(np.asarray(p[key])[use]); pieces.append(dict(name=p['name'], mat=p['mat'], over=p['over'], basic=p['basic'], ink=bool(p['hull']), P=f4(Yv(p['P'][use]) / k), T=u4(T_.reshape(-1, 3)), N=None if p['N'] is None else f4(Yv(p['N'][use])), i=u4(i), w=f4(s / s.sum(1, keepdims=True)), color=get('color'), inkWide=get('inkWide'), inkBias=get('inkBias')))
pieces.append(dict(next(p for p in pieces if p['name'].split('__')[2] == 'body'), name='jedi__skin__hands__arms'))          # (him() looks for hands; hers, and the rest of her skin, come from her head round below)
tmp = tempfile.mkdtemp(); json.dump(dict(unit=k, joints=joints, pieces=pieces, clips={}, today={}), open(f'{tmp}/a.json', 'w')); him(w, f'{tmp}/a.json', {}, f'{tmp}/b.json'); d = json.load(open(f'{tmp}/b.json')); pieces = [p for p in d['pieces'] if p['name'].split('__')[2] not in ('body', 'hands')]; ix = np.array([names.index(n_) for n_ in r.names])
for q in w.on:
    P, T_ = q['P'], tris(q['Q']); W = four(np.asarray(q['W'])); o = np.argsort(-W, 1)[:, :4]; s = np.take_along_axis(W, o, 1); c = np.repeat(valleys(P[None], q['Q'], **(dict(near=1, far=3, a=(.0001, .0011, .34), b=(.0003, .0020, .16)) if q['name'] == 'sash' else {}))[0][:, None], 3, 1)
    c = c * np.stack([np.ones(len(P)), np.minimum(c[:, 0], 1) ** .35, np.minimum(c[:, 0], 1) ** .9], 1); mat = q.get('mat', 'tabard'); pieces.append(dict(name=f"jedi__{mat}__{q['name']}__torso", mat=mat, ink=True, P=f4(Yv(P) / k), T=u4(T_), i=u4(ix[o]), w=f4(s / s.sum(1, keepdims=True)), color=f4(c)))
for p in pieces:
    if p['name'].endswith('__arms'): p['when'] = '!arms-wraps'          # (the game's own tags: which pick of her look a piece goes with)
for p in pickle.load(open(wraps, 'rb')):
    W = four(np.asarray(p['W'])); o = np.argsort(-W, 1)[:, :4]; s = np.take_along_axis(W, o, 1); pieces.append(dict(name=p['name'], mat=p['mat'], ink=p['ink'], P=f4(Yv(p['P']) / k), T=u4(p['T']), i=u4(ix[o]), w=f4(s / s.sum(1, keepdims=True)), when='arms-wraps', **{n: f4(p[n]) for n in ('color', 'inkWide', 'inkBias')}))
# how far her clothes stand off her back, for her hair to hang on: height, how far back, how wide (stage.js BACK)
Y = np.concatenate([w.sewn[i]['P'] for i in (0, 1)] + [w.tunic['P'], *[p['P'] for p in w.strips]]); behind = []
for z_, bare, wide in ((1.50, .037, 0), (1.47, .053, .044), (1.44, .068, .075), (1.40, .079, .085), (1.36, .082, .085), (1.32, .078, .08), (1.27, .062, .075), (1.23, .052, .06)): m = (np.abs(Y[:, 2] - z_) < .012) & (np.abs(Y[:, 0]) < .03); behind.append([z_, round(float(Y[m, 1].max()), 4) if m.any() else bare, wide])
print('her back, dressed', behind)
VEIL = json.load(open(veil)); xyzw = lambda q: np.roll(Yq(np.asarray(q)), -1).round(7).tolist(); json.dump(dict(unit=k, joints=[dict(j, own=theirs(n_), rest=xyzw(turn(n_))) for j, n_ in zip(joints, names)], pieces=pieces, solids={f'{q}{s}': [['hips', None], ['hips', None], 0, 0] for q in ('front thigh', 'back thigh', 'front shin') for s in 'LR'}, skirt=[0, 0, 0], cloth=[], moves=said, back=behind, veil={n: dict(q, under=(np.array(q['under']) / k).round(5).tolist()) for n, q in VEIL['knot'].items()}), open(f'{out}/dress.json', 'w'))
# her own skin where it shows: head, neck and chest inside the neckline, hands from inside the bracers on
def cut_to(p, keep):
    kinds = dict(f4='<f4', u2='<u2', u4='<u4', u1='u1'); T_ = np.frombuffer(base64.b64decode(p['T']['b']), kinds[p['T']['k']]).reshape(-1, 3).astype(int); T_ = T_[keep[T_].all(1)]; use, t = np.unique(T_, return_inverse=True); n = len(keep)
    for key in ('P', 'N', 'C', 'uv', 'uv1', 'ink', 'wi', 'w'):
        if p.get(key): a = np.frombuffer(base64.b64decode(p[key]['b']), kinds[p[key]['k']]).reshape(n, -1)[use]; p[key] = dict(p[key], b=base64.b64encode(np.ascontiguousarray(a).tobytes()).decode())
    p['T'] = dict(p['T'], b=base64.b64encode(t.astype(kinds[p['T']['k']]).tobytes()).decode()); return len(T_)
parts = [p for p in D['parts'] if not p['name'].startswith('shorts')]; b = next(p for p in parts if p['name'] == 'body'); P = lab(raw_(b['P']).reshape(-1, 3)); keep = (neckline(P) > -.045) & (P[:, 2] > Hz(1.30)) & (np.abs(P[:, 0]) < Wx(.2))
for S_, m in (('L', 1), ('R', -1)): a, c = own[f'forearm.{S_}'], own[f'hand.{S_}']; u = unit(c - a); keep |= ((P - a) @ u > .88 * np.linalg.norm(c - a)) & (P[:, 0] * m > .2)
print('of her body', cut_to(b, keep), 'triangles show'); D['parts'] = parts + VEIL['parts']; D['moves'] = {}; json.dump(D, open(f'{tmp}/figure.json', 'w')); subprocess.run([sys.executable, os.path.join(HERE, '../head/page/pack.py'), f'{tmp}/figure.json', out], check=True); print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in ('dress.json', 'her.json')}, 'KB')
