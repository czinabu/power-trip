"""A SET OF CLOTHES (a folder of cloth/live.py) as the game's files hold it: what live.c needs, where its points are drawn, and how they hang on him in the modelling pose, so that he can put them on in
whatever pose he is (live.c begin). F: the file it goes into (arrays.py); k: how long a unit of the game is (m); J: his joints, as the file has them.
And what does not hang on him but goes with his joints whole, plates and leather: hard()."""
import os, sys, json, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'dress', 'cloth')]
from arrays import shares
from pack import Yv
from rig_c import four
from hems import packed
SOFT = dict(Cx=4e-5, Lsp=4e-5, Lhp=4e-5, Lp0=4e-5, Llg=4e-5, Lll=4e-5, Lwd=1e-6, Ln0=2e-5, Lsw=2e-5, Lhw=2e-5, Llw=2e-5, Lwb=2e-5, Llu=2e-5, Llf=2e-5, Lcleash=4e-6)
def turned(q): w, x, y, z = np.moveaxis(np.asarray(q, float), -1, 0); return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], -1).reshape(*np.shape(q)[:-1], 3, 3)
def suit(F, folder, k, J):
    from garment import _Cloth; from live import _Live, F_
    L = json.load(open(f'{folder}/live.json')); B = open(f'{folder}/live.bin', 'rb').read(); f4_ = lambda n, t='f4': np.frombuffer(B, '<' + t, L['at'][n][1], L['at'][n][0]); part = lambda q, t: np.frombuffer(B, '<' + t, q[1], q[0]); assert L['joints'] == J, 'his joints'
    x, W, X, b = f4_('Cx').reshape(-1, 3), part(L['moves']['idle']['turns'], 'f4').reshape(-1, len(J), 4)[0], part(L['moves']['idle']['places'], 'f4').reshape(-1, len(J), 3)[0], f4_('Ljb').reshape(-1, 3); j, w = f4_('Lhj', 'i4').reshape(-1, 4), f4_('Lhw').reshape(-1, 4)
    M = turned(W); A = np.einsum('nk,nkab->nab', w, M[j]); t = (w[..., None] * (X[j] - np.einsum('nkab,nkb->nka', M[j], b[j]))).sum(1); start = np.linalg.solve(A, (x - t)[..., None])[..., 0]; real_ = {g + n for g, S in (('C', _Cloth), ('L', _Live)) for n, t in S._fields_ if t is F_}; at = {}
    for n in L['at']:
        if n == 'Ldw': at[n] = F.put(shares(f4_(n).reshape(-1, 4)), 'u2', 1 / 65535); continue          # (the very shares his skin is drawn with: what the one takes off the other puts on)
        at[n] = F.real(start if n == 'Cx' else f4_(n), SOFT.get(n)) if n in real_ else F.whole(f4_(n, 'i4'))
    nums = L['nums']; nums['L'].update(skin=1, to=[1 / k, 0, 0, 0]); nums['C'].update(ground=[0, 0]); vs = f4_('Lvs', 'i4'); rest = part(L['rest'], 'f4').reshape(-1, 3); spots = np.zeros((nums['L']['nd'] + nums['L']['nw'], 3)); spots[vs] = rest
    assert all((part(q['idx'], 'i4')[:q['ink'][1]] == part(q['ink'], 'i4')).all() for q in L['mesh'].values()), 'the ink goes round the first so many of a cloth\'s corners: all but its stitches'
    outside = lambda q: (lambda I: vs[I[(f4_('Lvt')[I] == 0).all(1)]])(part(q['ink'], 'i4').reshape(-1, 3) + q['first'])
    hems = packed(F, spots, k, {m: (outside(q), dict(tunic='skirt', tabard='strips')[m]) for m, q in L['mesh'].items() if m in ('tunic', 'tabard')})
    return dict(fields=L['fields'], hems=hems, nums=nums, blank={n: v for n, v in L['blank'].items() if n not in ('Lvn', 'Lvc')} | dict(Lvn=4, Lvc=4), at=at, joints=L['joints'], steps=L['steps'], still=F.real(Yv(spots) / k, 4e-5),
                mesh=[dict(mat=m, first=q['first'], count=q['count'], idx=F.whole(part(q['idx'], 'i4') + q['first']), ink=q['ink'][1]) for m, q in L['mesh'].items()])
def hard(F, p, k, J, when):
    """one such piece (P: in the modelling pose, T, W, color, inkWide, inkBias). when: with which picks of his look it is worn (the game's own tags: slot-pick, !slot-pick, joined by &)"""
    W = four(p['W']); i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); s = float(p['color'].max()) / 255; assert p['W'].shape[1] == len(J)
    return dict(name=p['name'].split('__')[2], mat=p['mat'], ink=bool(p['ink'] if 'ink' in p else p['hull']), P=F.real(Yv(p['P']) / k, 4e-5), T=F.whole(p['T']), i=F.whole(np.where(w > 0, i, 0)), w=F.put(shares(w), 'u2', 1 / 65535), color=F.put(np.round(p['color'] / s), 'u1', s), inkWide=F.real(p['inkWide']), inkBias=F.real(p['inkBias'], 1e-4), when=when)
