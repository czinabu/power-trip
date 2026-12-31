"""THE NEW MAN AS ONE FILE FOR THE GAME (its public/newman/): his joints and how they answer the hero's, his pieces, and his clothes with the program that moves them.
pack_game.py <man.json from cloth/page/pack_page.py> <folder with live.json, live.bin, live.wasm> <body-light.npz> <jedi.json> <dressed.npz.pkl> <out.bin>
The file is gzip: 'NMAN', the header's length (u32), the header (JSON), the arrays. An array in the header is {"a": [type, where, how many, step, table, by]}: with a step each number is that many steps, with a table it is the place of a number in it; `by`: see put()."""
import sys, os, json, gzip, zlib, base64, struct; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'dress', 'cloth')]
from man import *; from play import hanging, fist
from pack import Yq, Yv
from closet import Closet; from fit import above_jaw, JAW; from scipy.spatial import cKDTree; import pickle
man, kit, body, jedi, dressed, out = sys.argv[1:7]; d = json.load(open(man)); r = Rig(body); k = d['unit']; J = [j['n'] for j in d['joints'] if j['n'] != 'saber']; assert J == r.names, 'his joints'
TYPES = dict(u1='u1', u2='<u2', u4='<u4', i1='i1', i2='<i2', i4='<i4', f4='<f4'); blob = bytearray(); small = lambda b: len(zlib.compress(bytes(b), 6))
def put(a, t, step=None, table=None):
    """the bytes as they are, or (whichever is smaller once packed) laid out in planes, first bytes first, with each number the difference from the one so many places before it (0: itself)"""
    a = np.ascontiguousarray(a, TYPES[t]).ravel(); w = a.itemsize; ways = {None: a.tobytes()}; planes = lambda x: x.view('u1').reshape(-1, w).T.tobytes()
    if w > 1: ways[0] = planes(a)
    if t != 'f4':
        for by in (1, 3, 4): d = a.astype('i8'); d[by:] -= a[:-by].astype('i8'); m = 1 << 8 * w; d = (d + m // 2) % m - m // 2; ways[by] = planes(np.where(d < 0, -2 * d - 1, 2 * d).astype(f'<u{w}'))
    how = min(ways, key=lambda k: small(ways[k])); blob.extend(bytes(-len(blob) % 4)); o = len(blob); blob.extend(ways[how]); q = [t, o, int(a.size), step, table and [float(x) for x in table] if not isinstance(table, np.ndarray) else [float(x) for x in table], how]
    while q[-1] is None: q.pop()
    return dict(a=q)
def whole(a): a = np.asarray(a); lo, hi = int(a.min()), int(a.max()); return put(a, 'u1' if lo >= 0 and hi < 256 else 'u2' if lo >= 0 and hi < 65536 else 'i2' if lo >= -32768 and hi < 32768 else 'i4')
def real(a, near=None):
    """near: how far off a number may be (None: not at all, unless there are few enough different ones)"""
    a = np.asarray(a, 'f4').ravel(); u = np.unique(a)
    if len(u) <= 256: return put(np.searchsorted(u, a), 'u1', table=u)
    if near: s = float(np.abs(a).max()) / 32767; assert s / 2 <= near, (s, near); return put(np.round(a / s), 'i2', s)
    return put(a, 'f4')
raw = lambda q: np.frombuffer(base64.b64decode(q['b']), {'f4': '<f4', 'u4': '<u4', 'i2': '<i2', 'u1': 'u1'}[q['t']]).reshape(q['n'])
def shares(w): w = np.asarray(w, float); w = np.round(w / w.sum(1, keepdims=True) * 65535); w[np.arange(len(w)), w.argmax(1)] += 65535 - w.sum(1); return w          # (sixteen bits each, and they add up)

# his joints, and what laying the hero's pose on him takes (the game's src/player/model/newman/pose.js reads it): rig units, y up, facing +z, his left at +x; turns are w, x, y, z
one = lambda v: [round(float(x), 7) for x in np.ravel(v)]; turn = lambda q: one(Yq(np.asarray(q))); way = lambda v: one(Yv(np.asarray(v))); put_ = lambda v: one(Yv(np.asarray(v)) / k); T = hanging(r); floor = r.P[:, 2].min()
HOLD.update(open=dict(index=(2, 4, 2), middle=(2, 4, 2), ring=(3, 5, 3), pinky=(4, 6, 3), splay=(9, 1, -6, -13), thumb=(-6, 0, 0)), fist=dict(index=(78, 96, 52), middle=(80, 98, 54), ring=(82, 98, 54), pinky=(84, 98, 54), splay=(1, 0, -1, -2), thumb=(40, 34, 42)))
rig = dict(joints=[dict(n=n, p=J.index(r.parent(n)) if r.parent(n) else -1, t=put_(r.at(n) - (r.at(r.parent(n)) if r.parent(n) else 0 * r.at(n)))) for n in J], hang={n: turn(q) for n, q in T.items()},
           helpers=[dict(n=J.index(n), kind=t, of=J.index(b), by=f) for n, (t, b, f) in r.of.items()], axis={n: way(r.axis(n)) for n in r.main if n[:-2] in ('upperarm', 'forearm', 'thigh', 'shin', 'hand', 'foot', 'clavicle')},
           palm={S[1]: dict(along=way(palm(r, S)[0]), across=way(palm(r, S)[1]), out=way(palm(r, S)[2]), fist=put_(fist(r, S))) for S in ('.L', '.R')},
           hold={h: {n: turn(q) for S in ('.L', '.R') for n, q in hold(r, S, h).items()} for h in HOLD}, sole=dict(ankle=float((r.head['foot.L'][2] - floor) / k), ball=float((r.head['toes.L'][2] - floor) / k)))
# his head is today's, laid on him whole down to the jaw (dress/fit.py). What the game needs to hang today's face, hair and beards on it (its newman/head.js): where a place of today's head is on him,
# how far the skin of his throat and nape lies from there, and today's face joints for the skin he shares with today's hero. What only lies on that skin stays today's, and is not packed
SKIN, THEIRS = 'jedi__skin__body__', ('irisL', 'irisR', 'eyeL', 'eyeR', 'glintL', 'glintR', 'lidL', 'lidR', 'browL', 'browR', 'maw'); FACE = ['jaw'] + [n + s for n in ('brow', 'lid', 'eye', 'low', 'cor', 'chk') for s in 'LR'] + ['lipU', 'lipD']
c = Closet(jedi, k); old = next(p for p in c.parts if p['name'] == SKIN); mine = next(p for p in pickle.load(open(dressed, 'rb')) if p['name'] == SKIN); his = raw(next(p for p in d['pieces'] if p['name'] == SKIN)['P']).astype(float); off, of = cKDTree(Yv(mine['P']) / k).query(his); assert off.max() < 1e-5, 'his skin is not the one that was dressed'
was = np.stack([-old['P'][of][:, 0], old['P'][of][:, 2], -old['P'][of][:, 1]], 1) / k; up = above_jaw(old['P'][of]); one1 = np.c_[was, np.ones(len(was))]; whole_ = up > .9999; laid = np.linalg.lstsq(one1[whole_], his[whole_], rcond=None)[0]; shift = his - one1 @ laid; print('today\'s head on him: off by at most', np.abs(shift[whole_]).max(), 'size', np.cbrt(-np.linalg.det(laid[:3]))); shift[whole_] = 0
muscle = old['W'][of][:, [c.names.index(n) for n in FACE]] * up[:, None]
rig['face'] = dict(joints=FACE, laid=[round(float(x), 7) for x in laid.T.ravel()], jaw=[JAW['under'] / k, JAW['rise'], JAW['chin'] / k, JAW['ease'] / k])
# his pieces
pieces = []
for p in d['pieces']:
    if p['name'].split('__')[2] in THEIRS: continue
    i, w = raw(p['i']), raw(p['w'])
    if p['name'] == SKIN:
        W = np.zeros((len(i), len(J) + len(FACE))); np.add.at(W, (np.arange(len(i))[:, None], i), w); W[:, J.index('head')] -= muscle.sum(1); W[:, len(J):] = muscle; print('a share of the head too small for his face by', W.min()); W = four(np.clip(W, 0, None)); i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1)
    q = dict(name=p['name'].split('__')[2], mat=p['name'].split('__')[1], ink=bool(p['ink']), P=real(raw(p['P']), 4e-5), T=whole(raw(p['T'])), i=whole(np.where(w > 0, i, 0)), w=put(shares(w), 'u2', 1 / 65535)); assert max(i.ravel()[w.ravel() > 0]) < len(J) + (len(FACE) if p['name'] == SKIN else 0)
    if p['name'] == SKIN: s = float(np.abs(shift).max()) / 32767; q['shift'] = put(np.round(shift / s), 'i2', s)
    if p.get('N'): q['N'] = put(np.round(raw(p['N']) * 32767), 'i2', 1 / 32767)
    if p.get('color'): c = raw(p['color']); s = float(c.max()) / 255; q['color'] = put(np.round(c / s), 'u1', s)
    if p.get('inkWide'): q['inkWide'] = real(raw(p['inkWide']))
    if p.get('inkBias'): q['inkBias'] = real(raw(p['inkBias']), 1e-4)
    pieces.append(q)
# his clothes: what live.c needs. They start as they hang on him in the modelling pose, so that he can put them on in whatever pose he is (begin)
L = json.load(open(f'{kit}/live.json')); B = open(f'{kit}/live.bin', 'rb').read(); kind = {g + n: t for g in 'CL' for n, t in L['fields'][g]}; f4_ = lambda n, t='f4': np.frombuffer(B, '<' + t, L['at'][n][1], L['at'][n][0]); part = lambda q, t: np.frombuffer(B, '<' + t, q[1], q[0])
x, W, X, b = f4_('Cx').reshape(-1, 3), part(L['moves']['idle']['turns'], 'f4').reshape(-1, len(J), 4)[0], part(L['moves']['idle']['places'], 'f4').reshape(-1, len(J), 3)[0], f4_('Ljb').reshape(-1, 3); j, w = f4_('Lhj', 'i4').reshape(-1, 4), f4_('Lhw').reshape(-1, 4); M = qmat(W); A = np.einsum('nk,nkab->nab', w, M[j]); t = (w[..., None] * (X[j] - np.einsum('nkab,nkb->nka', M[j], b[j]))).sum(1); start = np.linalg.solve(A, (x - t)[..., None])[..., 0]
import ctypes; from garment import _Cloth; from live import _Live, F_, I_
real_ = {g + n for g, S in (('C', _Cloth), ('L', _Live)) for n, t in S._fields_ if t is F_}; SOFT = dict(Cx=4e-5, Lsp=4e-5, Lhp=4e-5, Lp0=4e-5, Llg=4e-5, Lll=4e-5, Lwd=1e-6, Ln0=2e-5, Lsw=2e-5, Lhw=2e-5, Llw=2e-5, Lwb=2e-5, Llu=2e-5, Llf=2e-5, Lcleash=4e-6)
at = {}
for n in L['at']:
    if n == 'Ldw': at[n] = put(shares(f4_(n).reshape(-1, 4)), 'u2', 1 / 65535); continue          # (the very shares his skin is drawn with: what the one takes off the other puts on)
    at[n] = real(start if n == 'Cx' else f4_(n), SOFT.get(n)) if n in real_ else whole(f4_(n, 'i4'))
nums = L['nums']; nums['L'].update(skin=1, to=[1 / k, 0, 0, 0]); nums['C'].update(ground=[0, 0]); vs = f4_('Lvs', 'i4'); rest = part(L['rest'], 'f4').reshape(-1, 3); spots = np.zeros((nums['L']['nd'] + nums['L']['nw'], 3)); spots[vs] = rest
clothes = dict(fields=L['fields'], nums=nums, blank={n: v for n, v in L['blank'].items() if n not in ('Lvn', 'Lvc')} | dict(Lvn=4, Lvc=4), at=at, joints=L['joints'], steps=L['steps'], still=real(Yv(spots) / k, 4e-5), code=put(np.frombuffer(open(f'{kit}/live.wasm', 'rb').read(), 'u1'), 'u1'),
               mesh=[dict(mat=m, first=q['first'], count=q['count'], idx=whole(part(q['idx'], 'i4') + q['first']), ink=q['ink'][1]) for m, q in L['mesh'].items()]); assert L['joints'] == J and all((part(q['idx'], 'i4')[:q['ink'][1]] == part(q['ink'], 'i4')).all() for q in L['mesh'].values())      # (the ink goes round the first so many of a cloth's corners: all but its stitches)
head = json.dumps(dict(unit=k, rig=rig, pieces=pieces, clothes=clothes), separators=(',', ':')).encode(); head += b' ' * (-(8 + len(head)) % 4); all_ = b'NMAN' + struct.pack('<I', len(head)) + head + bytes(blob); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); z = gzip.compress(all_, 9, mtime=0); open(out, 'wb').write(z)
arm = lambda S: [float(np.linalg.norm(r.head[b + S] - r.head[a + S]) / k) for a, b in (('upperarm', 'forearm'), ('forearm', 'hand'), ('thigh', 'shin'), ('shin', 'foot'))]
print(f'{out}: {len(z) // 1024} KB (opened {len(all_) // 1024} KB, header {len(head) // 1024} KB); arm and leg in rig units', np.round(arm('.L'), 3), 'shoulders', np.round(Yv(r.head['upperarm.L'] - r.head['chest']) / k, 3), 'fist', rig['palm']['R']['fist'], 'sole', rig['sole'])
