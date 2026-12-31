"""WHAT HE WEARS OVER HIS CLOTHES, as a file for the game (its public/newman/robe.bin): the outer robe with its hood up and with it down, and for each set of clothes beneath what keeps those in under it. With them the program
that moves all of his clothes (live.c): it takes the place of the one in jedi.bin, which knows nothing of robes.
pack_over.py <the robe with its hood down, as it was cut.pkl> <with its hood up.pkl> <a hood without the robe.pkl> <man.json> <live.wasm> <out.bin> <name of the clothes beneath>=<folder of live.py> ..."""
import sys, os, json, pickle; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'dress', 'cloth')]
DOWN, UP, HOOD_, MAN, WASM, OUT, *BENEATH = sys.argv[1:]; sys.argv = sys.argv[:1]
import robe as RB, garment; garment.REGIONS = RB.PARTS
from robe import *; from worn import *; from garment import _Cloth; from live import _Live; from pack import Yv; from arrays import File, shares as in16
F = File(); put, whole, real = F.put, F.whole, F.real; k = json.load(open(MAN))['unit']; CUT = {t: pickle.load(open(f, 'rb')) for t, f in (('down', DOWN), ('up', UP), ('hood', HOOD_))}; body = CUT['up']['body']
EMPTY = 'Cp Cv Ch0 Ch1 Cq0 Cq1 Cm0 Cm1 Cs Cm Croom Lspace Lvp Lvn Lvc Lvq Lnow Ljw Ljx'.split(); SOFT = dict(Cx=4e-5, Cel=4e-6, Cbk=2e-5, Cleash=2e-5, Lsp=4e-5, Lhp=4e-5, Lp0=4e-5, Ln0=2e-5, Lsw=2e-5, Lhw=2e-5, Cqr=2e-6)
kind = lambda t: 'p' if t in (F_, I_) else 'i' if t is C_.c_int32 else 'f' if t is C_.c_float else f'f{t._length_}'; fields = {g: [(n, kind(t)) for n, t in S_._fields_] for g, S_ in (('C', _Cloth), ('L', _Live))}; REAL = {g + n for g, S_ in (('C', _Cloth), ('L', _Live)) for n, t in S_._fields_ if t is F_}
def soft(n, a): far = SOFT.get(n); return real(a, far if far and np.size(a) and float(np.abs(a).max()) / 65534 <= far else None)          # (too large for such small steps: as it is)
num = lambda v: [float(x) for x in v] if np.ndim(v) else v.item() if hasattr(v, 'item') else v; numbers = lambda q: {g: {n: num(v) for n, v in x.items()} for g, x in q.items()}
arrays = lambda q: {n: put(in16(np.reshape(a, (-1, 4))), 'u2', 1 / 65535) if n == 'Ldw' else soft(n, a) if n in REAL else whole(a) for n, a in q.items()}
def kit(two, x):
    """the robe by itself, as jedi.bin has his clothes"""
    R, q = two.R, two.q; at, blank = {}, {}
    for g, S_, d in (('C', _Cloth, R.c), ('L', _Live, R.l)):
        for n, t in S_._fields_:
            if t not in (F_, I_): continue
            a = {'Cx': x, 'Cnear': R.near0}.get(g + n, d[n])
            if g + n in EMPTY: blank[g + n] = int(d[n].size) if n not in ('vn', 'vc') else 4
            elif n not in ('tw', 'tb'): at[g + n] = a
    nums = numbers(R.nums); nums['L'].update(skin=1, to=[1 / k, 0, 0, 0]); nums['C'].update(ground=[0, 0], g=[0, 0, -9.81]); m = R.mesh[R.mat]; still = (R.M @ q['P'])
    return dict(nums=nums, blank=blank, at=arrays(at), joints=body.r.names, steps=R.subs, still=real(Yv(still) / k, 4e-5), mesh=[dict(mat=R.mat, first=m['first'], count=m['count'], idx=whole(m['idx']), ink=int(m['ink'].size), sheet=m['sheet'] * 3)])
kits, under = {}, {}
for tag, D in CUT.items():
    q = piece(body.r, D['F'], D['X'], D['Q'], body, D['J'], folds=RB.SHORT if tag == 'hood' else RB.FOLDS)
    for name, folder in (b.split('=') for b in BENEATH):
        two = Two(Kit(folder), body, q, alone=tag == 'hood'); go = settled(two, body); X, x = two.off(); print(tag, 'over', name + ': kept in', two.new['kept'], 'points, may still be seen', int(two.seen['may'].sum()), 'of', len(two.seen['may']), '; hangs, moving', round(go, 3), 'm/s', flush=True)
        if tag not in kits: kits[tag] = kit(two, x)
        l = two.R.l; new = two.new; under.setdefault(name, {})[tag] = dict(at=arrays({**new['at'], 'Cx': X}), blank=new['blank'], nums=numbers(new['nums']), seen=put(two.seen['may'].astype('u1'), 'u1'), over=dict(at=arrays(dict(Ltw=l['tw'], Ltb=l['tb'])), nums=dict(nt=int(two.R.nums['L']['nt']))))
size = F.write(OUT, dict(fields=fields, code=put(np.frombuffer(open(WASM, 'rb').read(), 'u1'), 'u1'), robe=kits, beneath=under)); print(f'{OUT}: {size[0] // 1024} KB (opened {size[1] // 1024} KB, header {size[2] // 1024} KB); robe', {t: (q['nums']['C']['n'], q['nums']['L']['nd'], q['nums']['L']['nv']) for t, q in kits.items()})
