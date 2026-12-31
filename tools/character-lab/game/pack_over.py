"""WHAT HE WEARS OVER HIS CLOTHES, as a file for the game (its public/newman/robe.bin): the outer robe with its hood up and with it down, and for each set of clothes beneath what keeps those in under it. With them the program
that moves all of his clothes (live.c): it takes the place of the one in jedi.bin, which knows nothing of robes.
pack_over.py <the robe with its hood down, as it was cut.pkl> <with its hood up.pkl> <a hood without the robe.pkl> <man.json> <live.wasm> <out.bin> <name of the clothes beneath>=<folder of live.py>[:<file of its own>[:<armour.pkl>:<body-light.npz>:<fit.npz>]] ...
Clothes with a file of their own (all but the first, which are in jedi.bin) are packed whole into that, with what keeps them in under each robe. With armour over them (dress/armour.py) its plates go in too, and for each kind of them, with nothing over
it and with each robe (`open`, `down`, `up`, `hood`): what of the shirt they hold and how, how much of it may still be seen (cloth/held.py), and how much further out the robe or the hood lies. Of an array only what is new is written: {which: points, their numbers}."""
import sys, os, json, pickle; H = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, os.path.join(H, '..', d)) for d in ('motion', 'dress', 'cloth')]
DOWN, UP, HOOD_, MAN, WASM, OUT, *BENEATH = sys_ = sys.argv[1:]; sys.argv = sys.argv[:1]
import robe as RB, garment; garment.REGIONS = RB.PARTS
from robe import *; from worn import *; from garment import _Cloth; from live import _Live; from pack import Yv; from arrays import File, shares as in16
from suit import suit, hard
from held import Held, Over
F = File(); k = json.load(open(MAN))['unit']; CUT = {t: pickle.load(open(f, 'rb')) for t, f in (('down', DOWN), ('up', UP), ('hood', HOOD_))}; body = CUT['up']['body']; HIS = [j['n'] for j in json.load(open(MAN))['joints'] if j['n'] != 'saber']
EMPTY = 'Cp Cv Ch0 Ch1 Cq0 Cq1 Cm0 Cm1 Cs Cm Croom Lspace Lvp Lvn Lvc Lvq Lnow Ljw Ljx'.split(); SOFT = dict(Cx=4e-5, Cel=4e-6, Cbk=2e-5, Cleash=2e-5, Lsp=4e-5, Lhp=4e-5, Lp0=4e-5, Ln0=2e-5, Lsw=2e-5, Lhw=2e-5, Cqr=2e-6)
kind = lambda t: 'p' if t in (F_, I_) else 'i' if t is C_.c_int32 else 'f' if t is C_.c_float else f'f{t._length_}'; fields = {g: [(n, kind(t)) for n, t in S_._fields_] for g, S_ in (('C', _Cloth), ('L', _Live))}; REAL = {g + n for g, S_ in (('C', _Cloth), ('L', _Live)) for n, t in S_._fields_ if t is F_}
def soft(F, n, a): far = SOFT.get(n); return F.real(a, far if far and np.size(a) and float(np.abs(a).max()) / 65534 <= far else None)          # (too large for such small steps: as it is)
num = lambda v: [float(x) for x in v] if np.ndim(v) else v.item() if hasattr(v, 'item') else v; numbers = lambda q: {g: {n: num(v) for n, v in x.items()} for g, x in q.items()}
arrays = lambda F, q: {n: F.put(in16(np.reshape(a, (-1, 4))), 'u2', 1 / 65535) if n == 'Ldw' else soft(F, n, a) if n in REAL else F.whole(a) for n, a in q.items()}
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
    return dict(nums=nums, blank=blank, at=arrays(F, at), joints=body.r.names, steps=R.subs, still=F.real(Yv(still) / k, 4e-5), mesh=[dict(mat=R.mat, first=m['first'], count=m['count'], idx=F.whole(m['idx']), ink=int(m['ink'].size), sheet=m['sheet'] * 3)])
BENEATH = [(name, *(rest.split(':') + [None])[:2]) for name, rest in (b.split('=') for b in BENEATH)]; ARMOUR = {b.split('=')[0]: b.split(':')[2:] for b in sys_ if b.count(':') > 1}; kits, under, robed = {}, {}, {}; own = {name: File() for name, _, f in BENEATH if f}
for tag, D in CUT.items():
    q = piece(body.r, D['F'], D['X'], D['Q'], body, D['J'], folds=RB.SHORT if tag == 'hood' else RB.FOLDS)
    robed[tag] = q
    for name, folder, _ in BENEATH:
        two = Two(Kit(folder), body, q, alone=tag == 'hood'); go = settled(two, body); X, x = two.off(); print(tag, 'over', name + ': kept in', two.new['kept'], 'points, may still be seen', int(two.seen['may'].sum()), 'of', len(two.seen['may']), '; hangs, moving', round(go, 3), 'm/s', flush=True)
        if tag not in kits: kits[tag] = kit(two, x)
        l = two.R.l; new = two.new; G = own.get(name, F); under.setdefault(name, {})[tag] = dict(at=arrays(G, {**new['at'], 'Cx': X}), blank=new['blank'], nums=numbers(new['nums']), seen=G.put(two.seen['may'].astype('u1'), 'u1'), over=dict(at=arrays(G, dict(Ltw=l['tw'], Ltb=l['tb'])), nums=dict(nt=int(two.R.nums['L']['nt']))))
def worn(when, tags): return all((t[1:] not in tags) if t[0] == '!' else t in tags or t.startswith('plate-') for t in when.split('&'))
def armour(G, folder, name, pkl, skin, fitf):
    """the plates over a set of clothes, and what each kind of them does to those and to what goes over it"""
    from armour import kind
    A = pickle.load(open(pkl, 'rb')); K = Kit(folder); h = Held(K, skin, fitf); short = lambda p: kind(p['name'].split('__')[2]); out = {}; was = {n: K.a[n].copy() for n in ('Cleash', 'Lhp', 'Lhj', 'Lhw')}; n = K.J['nums']['C']['n']
    def new(q, was, n):          # (only the points that are not as they were)
        differ = np.flatnonzero(np.any([np.any(np.reshape(a, (n, -1)) != np.reshape(was[x], (n, -1)).astype(np.asarray(a).dtype), 1) for x, a in q.items()], 0)); return dict(which=G.whole(differ), at=arrays(G, {x: np.reshape(a, (n, -1))[differ] for x, a in q.items()})), len(differ)
    for w, pieces in A.items():
        out[w] = {}
        for tag, tags in dict(open=(), down=('robe-outer',), up=('robe-outer', 'head-hood'), hood=('head-hood',)).items():
            on = [p for p in pieces if worn(p['when'], tags)]; of = lambda *q: [p for p in on if short(p) in q]; got = h.under(of('chest', 'belly', 'back', 'throat'), of('yoke', 'girth'), of('shoulder', 'upper')); held, m = new({x: np.asarray(a, was[x].dtype) for x, a in got['at'].items()}, was, n); o = out[w][tag] = dict(held=[held], seen=G.put(got['seen'].astype('u1'), 'u1')); say = f'{m} points held of {n}'
            if tag != 'open':
                q = robed[tag]; o['over'] = []
                for x, a in Over(body, q, fitf).lay([p for p in on if short(p) != 'shin' and p['mat'] in ('clonewar', 'leather', 'trim')])[0].items(): size = body.n if x == 'Cqr' else len(q['P']); v, m = new({x: a.astype('f4')}, {'Cqr': np.zeros(body.n, 'f4'), 'Lhp': np.asarray(q['home'], 'f4')}, size); o['over'].append(v); say += f', {x} of the robe {m}'
            print(w, tag, len(on), 'pieces;', say, flush=True)
    return dict(plates=out, pieces=[hard(G, p, k, HIS, f'torso-{name}&' + p['when']) for pieces in A.values() for p in pieces])
for name, folder, f in BENEATH:
    if f: G = own[name]; c = suit(G, folder, k, HIS); c.pop('fields'); size = G.write(f, dict(clothes=c, beneath=under.pop(name)) | (armour(G, folder, name, *ARMOUR[name]) if name in ARMOUR else {})); print(f'{f}: {size[0] // 1024} KB (opened {size[1] // 1024} KB, header {size[2] // 1024} KB); {c["nums"]["C"]["n"]} points, drawn {c["nums"]["L"]["nv"]}')
size = F.write(OUT, dict(fields=fields, code=F.put(np.frombuffer(open(WASM, 'rb').read(), 'u1'), 'u1'), robe=kits, beneath=under)); print(f'{OUT}: {size[0] // 1024} KB (opened {size[1] // 1024} KB, header {size[2] // 1024} KB); robe', {t: (q['nums']['C']['n'], q['nums']['L']['nd'], q['nums']['L']['nv']) for t, q in kits.items()})
