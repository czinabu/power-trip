"""THE NEW MAN AS ONE FILE FOR THE GAME (its public/newman/): his joints and how they answer the hero's, his pieces, and his clothes with the program that moves them.
pack_game.py <man.json from cloth/page/pack_page.py> <folder with live.json, live.bin, live.wasm> <body-light.npz> <jedi.json> <dressed.npz.pkl> <out.bin> [<more pieces.pkl> ...]
A piece whose name ends in a part of his look and one of its picks (`arms-wraps`; the game's own tags) is worn with that pick only (`when`), and what else there is for his arms without it. More pieces: dress/wraps.py.
What the file looks like: arrays.py."""
import sys, os, json, base64; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'dress', 'cloth')]
from man import *; from play import hanging, fist
from pack import Yq, Yv
from closet import Closet; from fit import above_jaw, JAW; from scipy.spatial import cKDTree; import pickle
man, kit, body, jedi, dressed, out = sys.argv[1:7]; d = json.load(open(man)); r = Rig(body); k = d['unit']; J = [j['n'] for j in d['joints'] if j['n'] != 'saber']; assert J == r.names, 'his joints'
from arrays import File, shares; F = File(once=False); put, whole, real = F.put, F.whole, F.real
raw = lambda q: np.frombuffer(base64.b64decode(q['b']), {'f4': '<f4', 'u4': '<u4', 'i2': '<i2', 'u1': 'u1'}[q['t']]).reshape(q['n'])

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
    if p['name'].endswith('__arms') and p['name'].split('__')[1] != 'skin': q['when'] = '!arms-wraps'
    pieces.append(q)
for p in (p for f in sys.argv[7:] for p in pickle.load(open(f, 'rb'))):
    W = four(p['W']); i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); s = float(p['color'].max()) / 255; assert p['W'].shape[1] == len(J)
    pieces.append(dict(name=p['name'].split('__')[2], mat=p['mat'], ink=p['ink'], P=real(Yv(p['P']) / k, 4e-5), T=whole(p['T']), i=whole(np.where(w > 0, i, 0)), w=put(shares(w), 'u2', 1 / 65535), color=put(np.round(p['color'] / s), 'u1', s), inkWide=real(p['inkWide']), inkBias=real(p['inkBias'], 1e-4), when=p['name'].split('__')[3]))
# his clothes: what live.c needs, and the program itself (suit.py)
from suit import suit
clothes = suit(F, kit, k, J); clothes['code'] = put(np.frombuffer(open(f'{kit}/live.wasm', 'rb').read(), 'u1'), 'u1')
size = F.write(out, dict(unit=k, rig=rig, pieces=pieces, clothes=clothes))
arm = lambda S: [float(np.linalg.norm(r.head[b + S] - r.head[a + S]) / k) for a, b in (('upperarm', 'forearm'), ('forearm', 'hand'), ('thigh', 'shin'), ('shin', 'foot'))]
print(f'{out}: {size[0] // 1024} KB (opened {size[1] // 1024} KB, header {size[2] // 1024} KB); arm and leg in rig units', np.round(arm('.L'), 3), 'shoulders', np.round(Yv(r.head['upperarm.L'] - r.head['chest']) / k, 3), 'fist', rig['palm']['R']['fist'], 'sole', rig['sole'])
