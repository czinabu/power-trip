"""SHE AS ONE FILE FOR THE GAME (its src/player/model/newwoman/bin/her.bin, opened as his are: src/player/model/newman/file.js): her joints and how they answer the hero's, as his (../../game/pack_game.py), with those of her face
and of the tail of her hair; what stays still on her (belt, sash, boots, bracers, wraps, trousers); her own head, hair, neck and hands; her veil; and the pictures of her skin and hair. Her clothes are files of their own (../dress/make.sh files).
pack_her.py <figure.json> <dress.json> <veil.json> <body-light.npz> <out.bin>
All of it in one rest, the one her clothes were cut in, her arms held further out than she was modelled with (../../dress/closet.py lifted), in the game's units: y up, facing +z, her left at +x."""
import sys, os, json, base64, io; os.environ['WEARER'] = 'her'; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '../..', d)) for d in ('motion', 'dress', 'cloth', 'game')]
figure, dress, veil, body, out = sys.argv[1:6]; sys.argv = sys.argv[:1]
from man import *; from play import hanging, fist
from pack import Yq, Yv
from closet import lifted, LIFT; from sizes import Hz, Wx; from tailor import neckline
from arrays import File, shares; from PIL import Image
import numpy as np
D, d, VEIL = (json.load(open(f)) for f in (figure, dress, veil)); r = Rig(body); lifted(r); k = d['unit']; J = list(r.names); F = File(once=True); put, whole, real = F.put, F.whole, F.real
KIND = dict(f4='<f4', u2='<u2', u4='<u4', u1='u1', i2='<i2'); raw = lambda q: np.frombuffer(base64.b64decode(q['b']), KIND[q.get('k') or q.get('t')])

# her joints, and what laying the hero's pose on them takes
one = lambda v: [round(float(x), 7) for x in np.ravel(v)]; turn = lambda q: one(Yq(np.asarray(q))); way = lambda v: one(Yv(np.asarray(v))); put_ = lambda v: one(Yv(np.asarray(v)) / k); T = hanging(r); floor = r.P[:, 2].min()
HOLD.update(open=dict(index=(2, 4, 2), middle=(2, 4, 2), ring=(3, 5, 3), pinky=(4, 6, 3), splay=(9, 1, -6, -13), thumb=(-6, 0, 0)), fist=dict(index=(78, 96, 52), middle=(80, 98, 54), ring=(82, 98, 54), pinky=(84, 98, 54), splay=(1, 0, -1, -2), thumb=(40, 34, 42)))
# the joints of her face and of her tail, as the figure has them: each from the one it hangs on
B = D['bones']; theirs = lambda n: n.replace('~', '_twist').replace('^', '_bend'); own = {theirs(n): n for n in J}; num = {n: i for i, n in enumerate(J)}; extra = [b for b in B if b['n'] not in own and b['n'] != 'saber']
for b in extra: num[b['n']] = len(num)
face = dict(joints=[dict(n=b['n'], p=num[own.get(B[b['p']]['n'], B[b['p']]['n'])], t=[round(float(x) / k, 7) for x in b['t']]) for b in extra], tail=[[num[B[i]['n']] for i in row] for row in D['tail']], shut=D['shut'], size=D['K'] / k)
rig = dict(joints=[dict(n=n, p=J.index(r.parent(n)) if r.parent(n) else -1, t=put_(r.at(n) - (r.at(r.parent(n)) if r.parent(n) else 0 * r.at(n)))) for n in J], hang={n: turn(q) for n, q in T.items()},
           helpers=[dict(n=J.index(n), kind=t, of=J.index(b), by=f) for n, (t, b, f) in r.of.items()], axis={n: way(r.axis(n)) for n in r.main if n[:-2] in ('upperarm', 'forearm', 'thigh', 'shin', 'hand', 'foot', 'clavicle')},
           palm={S[1]: dict(along=way(palm(r, S)[0]), across=way(palm(r, S)[1]), out=way(palm(r, S)[2]), fist=put_(fist(r, S))) for S in ('.L', '.R')},
           hold={h: {n: turn(q) for S in ('.L', '.R') for n, q in hold(r, S, h).items()} for h in HOLD}, sole=dict(ankle=float((r.head['foot.L'][2] - floor) / k), ball=float((r.head['toes.L'][2] - floor) / k)), face=face)

# the turn that takes each joint from her own rest to the clothes': a turn of the arms about her shoulders
at, full = {}, {}
for b in B: at[b['n']] = np.array(b['t'], float) + (at[B[b['p']]['n']] if b['p'] >= 0 else 0)
arm = lambda n: 'R' if n == 'saber' else n.split('.')[1][0] if '.' in n and n.split('.')[0].rstrip('123') in ('upperarm', 'forearm', 'hand', *FINGERS) else None
lift = {S: qaxis(np.array([0, 1., 0]), -np.radians(LIFT) * m) for S, m in (('L', 1), ('R', -1))}; rest = lambda n: np.array([1., 0, 0, 0]) if arm(n) is None else qpow(lift[arm(n)], .5) if n.startswith('upperarm') and '^' in n else lift[arm(n)]
lab = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1); mine = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1); M = np.zeros((len(B), 3, 4))
for i, b in enumerate(B): n = own.get(b['n'], b['n']); R_ = qmat(rest(n)[None])[0]; a = lab(at[b['n']]); to = r.at(n) if n in J else a; M[i] = np.c_[R_, to - R_ @ a]
def laid(P, N, i, w):
    """points and the ways they face, hers, in the clothes' rest"""
    A = np.einsum('nj,njab->nab', w, M[i]); P2 = np.einsum('nab,nb->na', A[..., :3], lab(P)) + A[..., 3]; N2 = np.einsum('nab,nb->na', A[..., :3], lab(N)); return mine(P2), mine(N2 / np.maximum(np.linalg.norm(N2, axis=1, keepdims=True), 1e-9))
def part(p):
    """one of her figure's pieces: places, ways, triangles, shares, and what is painted on it"""
    P, N, Tr = raw(p['P']).reshape(-1, 3).astype(float), raw(p['N']).reshape(-1, 3).astype(float), raw(p['T']).reshape(-1, 3).astype(int); n = len(P); i = raw(p['wi']).reshape(-1, 4).astype(int); w = raw(p['w']).reshape(-1, 4).astype(float); w = w / w.sum(1, keepdims=True); P, N = laid(P, N, i, w)
    to = np.array([num[own.get(b['n'], b['n'])] if b['n'] != 'saber' else 0 for b in B]); q = dict(name=p['name'], mat=p['mat'], P=P / k, N=N, T=Tr, i=np.where(w > 0, to[i], 0), w=w); get = lambda key, m: raw(p[key]).reshape(n, m).astype(float) if p.get(key) else None
    q.update(C=get('C', 3), uv=get('uv', 2), uv1=get('uv1', 2), ink=None if p.get('ink') is None else raw(p['ink']).astype(float) / k, over={a: v for a, v in p.get('over', {}).items()}, still=p.get('shadow') is False, when=p.get('when')); return q          # (ink: the game draws its line in its own units, and she was looked at in metres)
def kept(q, tri):
    """with these triangles only"""
    T_ = q['T'][tri]; use, t = np.unique(T_, return_inverse=True); q = {**q, 'T': t.reshape(-1, 3)}
    for key in ('P', 'N', 'i', 'w', 'C', 'uv', 'uv1', 'ink'):
        if q.get(key) is not None: q[key] = q[key][use]
    return q
def joined(qs):
    o = np.cumsum([0] + [len(q['P']) for q in qs]); a = {key: np.concatenate([q[key] for q in qs]) for key in ('P', 'N', 'i', 'w', 'C', 'uv', 'uv1', 'ink') if all(q.get(key) is not None for q in qs)}; return dict(a, T=np.concatenate([q['T'] + b for q, b in zip(qs, o)]), from_=[int(3 * sum(len(q['T']) for q in qs[:i])) for i in range(len(qs) + 1)])
def packed(q, **more):
    u = lambda a, near: real(a, near); c = q.get('C'); a = dict(P=u(q['P'], 4e-5), N=put(np.round(np.clip(q['N'], -1, 1) * 32767), 'i2', 1 / 32767), T=whole(q['T']), i=whole(q['i']), w=put(shares(q['w']), 'u2', 1 / 65535)); assert q['i'].max() < len(num)
    if c is not None and np.abs(c - 1).max() > 1e-6: grey = np.abs(c - c[:, :1]).max() < 1e-6; c = c[:, :1] if grey else c; s = float(c.max()) / 255; a['grey' if grey else 'color'] = put(np.round(c / s), 'u1', s)
    for key, t in (('uv', 'uv'), ('uv1', 'uv1')):
        if q.get(key) is not None: lo = np.abs(q[key]).max(); a[t] = put(np.round(q[key] / lo * 32767), 'i2', lo / 32767)
    if q.get('ink') is not None: s = max(float(q['ink'].max()), 1e-6) / 255; a['inkWide'] = put(np.round(q['ink'] / s), 'u1', s)
    return dict(a, **more)
parts = [part(p) for p in D['parts'] if not p['name'].startswith('shorts')] + [part(p) for p in VEIL['parts']]; named = lambda n, when=None: next(q for q in parts if q['name'] == n and (when is None or q['when'] == when))

# HER SKIN, one piece: her head, her neck and chest as far as any neckline shows them, and her hands from inside the bracers on. One picture goes with her face (uv), where the rest of her takes a spot with nothing on it; the fine shape of all of it is another (uv1),
# of which only what shows is kept, closer together
skin, rest_ = named('skin'), named('body'); P = lab(raw(next(p for p in D['parts'] if p['name'] == 'body')['P']).reshape(-1, 3).astype(float)); keep = (neckline(P) > -.045) & (P[:, 2] > Hz(1.30)) & (np.abs(P[:, 0]) < Wx(.2))
for S, m in (('L', 1), ('R', -1)): a, c = lab(at['forearm.' + S]), lab(at['hand.' + S]); u = unit(c - a); keep |= ((P - a) @ u > .88 * np.linalg.norm(c - a)) & (P[:, 0] * m > .2)
rest_ = kept(rest_, keep[rest_['T']].all(1)); picture = lambda n: np.array(Image.open(io.BytesIO(base64.b64decode(D['pics'][n].split(',')[1]))).convert('RGB')); face_, fold = picture('face'), picture('fold'); S_ = len(face_)
from scipy import ndimage as nd
bare = (np.abs(face_.astype(int) - [128, 128, 0]).max(-1) <= 1) & (np.abs(np.array(Image.fromarray(fold).resize((S_, S_), 0)).astype(int) - 128).max(-1) <= 1); bare[[0, -1]] = bare[:, [0, -1]] = False; far = nd.distance_transform_edt(bare); y, x = np.unravel_index(far.argmax(), far.shape); print('a bare spot on the picture of her face:', x, y, 'so far from anything', round(float(far.max()), 1), 'px;', face_[y, x]); assert far.max() > 6
rest_['uv1'], rest_['uv'] = rest_['uv'], np.tile([(x + .5) / S_, 1 - (y + .5) / S_], (len(rest_['P']), 1)); SK = joined([skin, rest_])
# the fine shape: each island of triangles that shows, a little margin round it, laid out anew. Only moved and made smaller, never turned: how it is lit goes by which way the picture runs
NORMAL = picture('normal'); N_ = len(NORMAL); SIZE, GAP = 1024, 6; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
def islands(uv, T):
    _, g = np.unique(uv.round(6), axis=0, return_inverse=True); g = g.ravel(); e = np.r_[g[T[:, [0, 1]]], g[T[:, [1, 2]]]]; m = g.max() + 1; return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)), directed=False)[1][g]
L = islands(SK['uv1'], SK['T']); boxes = []
for i in range(L.max() + 1): q = SK['uv1'][L == i]; boxes.append((q[:, 0].min() * N_, (1 - q[:, 1].max()) * N_, q[:, 0].max() * N_, (1 - q[:, 1].min()) * N_))
def shelves(scale):
    """tallest first, in rows"""
    spots, x, y, row = {}, 0, 0, 0
    for i in sorted(range(len(boxes)), key=lambda i: boxes[i][1] - boxes[i][3]):
        w, h = (int(np.ceil((boxes[i][a + 2] - boxes[i][a]) * scale)) + 2 * GAP for a in (0, 1))
        if x + w > SIZE: x, y, row = 0, y + row, 0
        if x + w > SIZE or y + h > SIZE: return None
        spots[i] = (x, y, w, h); x += w; row = max(row, h)
    return spots
scale = next(s for s in np.arange(1, .2, -.01) if shelves(s)); spots = shelves(scale); print('her fine shape:', len(boxes), 'islands at', round(float(scale), 2), 'of their size on', SIZE); atlas = np.tile(np.array([128, 128, 255], 'u1'), (SIZE, SIZE, 1)); uv1 = SK['uv1'].copy(); src = Image.fromarray(NORMAL)
for i, (x0, y0, w, h) in spots.items():
    bx, by = boxes[i][0] - GAP / scale, boxes[i][1] - GAP / scale; atlas[y0:y0 + h, x0:x0 + w] = np.array(src.resize((w, h), Image.LANCZOS, box=tuple(np.clip((bx, by, bx + w / scale, by + h / scale), 0, N_)))); m = L == i; uv1[m, 0] = ((SK['uv1'][m, 0] * N_ - bx) * scale + x0) / SIZE; uv1[m, 1] = 1 - (((1 - SK['uv1'][m, 1]) * N_ - by) * scale + y0) / SIZE
v = atlas.astype(float) / 127.5 - 1; v /= np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6); atlas = np.round((v + 1) * 127.5).astype('u1'); SK['uv1'] = uv1
print('her skin', len(SK['P']), 'points', len(SK['T']), 'triangles:', {n: len(q['T']) for n, q in (('head', skin), ('neck, chest and hands', rest_))})

# HER HAIR, one piece a style: what is drawn by the strands of its picture. The tail comes last, for it goes under a raised hood; the tight curls' cap has a picture of its own, and the ribbon, the fine short hairs and the rest of a head go with her clothes' surface
STYLES = dict(tied=('swept', 'loose', 'tail'), bob=('bob', 'ends', 'inner', 'over'), curls=('curls',)); hair, small = [], []
for style, names in STYLES.items():
    q = joined([named(n, 'hair=' + style) for n in names]); hair.append(packed(q, name=style, look='strand', when=style, two=style != 'tied', **(dict(bare=q['from_'][2]) if style == 'tied' else {}))); print('hair', style, len(q['P']), 'points', len(q['T']), 'triangles')
hair.append(packed(named('dome', 'hair=curls') | dict(uv=None), name='dome', look='curl', when='curls'))
for q in parts:
    if q['name'] in ('skin', 'body') or q['name'] in sum(STYLES.values(), ()) + ('dome',): continue
    small.append(packed(q, name=q['name'], mat=q['mat'], **({'over': q['over']} if q['over'] else {}), **(dict(still=True) if q['still'] else {}), **(dict(when=q['when']) if q['when'] else {})))

# what stays still on her, as his
pieces = []; lab_ = [j['n'] for j in d['joints']]; to = np.array([J.index(n) if n in J else 0 for n in lab_])
for p in d['pieces']:
    i, w = raw(p['i']).reshape(-1, 4), raw(p['w']).reshape(-1, 4); assert all(lab_[x] in J for x in np.unique(i[w > 0]))
    q = dict(name=p['name'].split('__')[2], mat=p['mat'], ink=bool(p['ink']), P=real(raw(p['P']), 4e-5), T=whole(raw(p['T'])), i=whole(np.where(w > 0, to[i.astype(int)], 0)), w=put(shares(w), 'u2', 1 / 65535))
    if p.get('color'): c = raw(p['color']); s = float(c.max()) / 255; q['color'] = put(np.round(c / s), 'u1', s)
    if p.get('inkWide'): q['inkWide'] = real(raw(p['inkWide']))
    if p.get('inkBias'): q['inkBias'] = real(raw(p['inkBias']), 1e-4)
    if p.get('when'): q['when'] = p['when']
    pieces.append(q)
def shot(a):
    """a picture as it is kept: without loss, its first row the lowest (so the game need not turn it over)"""
    b = io.BytesIO(); Image.fromarray(np.ascontiguousarray(a[::-1])).save(b, 'WEBP', lossless=True, quality=100, method=6); return put(np.frombuffer(b.getvalue(), 'u1'), 'u1')
pics = dict(face=shot(face_), fold=shot(fold), normal=shot(atlas), strand=shot(picture('strand')), curl=shot(picture('curl'))); print('pictures', {n: q['a'][2] >> 10 for n, q in pics.items()}, 'KB')
size = F.write(out, dict(unit=k, rig=rig, pieces=pieces, skin=packed(SK), hair=hair, head=small, veil={n: dict(under=[one(np.array(p) / k) for p in q['under']], side=q['side'], out=q['out'], on='head') for n, q in VEIL['knot'].items()}, pics=pics))
print(f'{out}: {size[0] >> 10} KB (opened {size[1] >> 10} KB, header {size[2] >> 10} KB)', 'sole', rig['sole'], 'face', {a: v for a, v in face.items() if a != 'joints'})
